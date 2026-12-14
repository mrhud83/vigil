// tools/bake.mjs — offline diffuse GI baker (pure JS, worker_threads + SharedArrayBuffer).
//
//   import { bake } from './bake.mjs';
//   const out = await bake(input);   // input/output contract summary:
//   out.irr  Float32Array(3n)  indirect light as irradiance/PI (sky + all bounces, no direct sun)
//   out.dir  Float32Array(3n)  luminance-weighted mean incoming direction (length <= 1)
//   out.probes Float32Array(4 * nProbes) | null   rgb = mean radiance over sphere, a = validity
//   out.stats { uniqueSamples, rays, seconds, invalidSamples, bvhSeconds, mraysPerSec }
//
// Pipeline: BVH (binned SAH, main thread) -> dedupe samples -> tabulate sky -> workers path-trace
// unique samples + probes (bake-worker.mjs) -> denoise -> fill invalid -> expand duplicates.
// The sky callback cannot cross a thread boundary, so it is tabulated here into a 512x512
// octahedral radiance map (nearest lookup, ~0.3 deg texels) that the workers sample.
import { Worker } from 'node:worker_threads';
import os from 'node:os';

const SKYN = 512;

export async function bake(input) {
  const t0 = performance.now();
  const {
    pos, idx, triAlbedo, triFlags, samplePos, sampleNrm,
    sunDir = [0, 1, 0], sunE = [0, 0, 0], sunAngularRadius = 0.02, sky,
    samples = 768, bounces = 4, probes = null, threads = 10, denoiseRadius = 0.18,
    onProgress = null, backfaceInvalid = 0.5, fill = true,
  } = input;

  // ---- BVH ------------------------------------------------------------------------------
  const bvh = buildBVH(pos, idx, triAlbedo, triFlags);
  const tBvh = (performance.now() - t0) / 1000;

  // ---- dedupe sample points --------------------------------------------------------------
  const D = dedupe(samplePos, sampleNrm);
  const nU = D.nU;

  // ---- sky table (octahedral, y-up) -------------------------------------------------------
  const skyBuf = new SharedArrayBuffer(SKYN * SKYN * 3 * 4), skyT = new Float32Array(skyBuf);
  { const d = [0, 0, 0], o = [0, 0, 0];
    for (let j = 0; j < SKYN; j++) for (let i = 0; i < SKYN; i++) {
      const u = (i + 0.5) / SKYN * 2 - 1, v = (j + 0.5) / SKYN * 2 - 1;
      let x = u, z = v; const y = 1 - Math.abs(u) - Math.abs(v);
      if (y < 0) { x = (1 - Math.abs(v)) * Math.sign(u); z = (1 - Math.abs(u)) * Math.sign(v); }
      const l = Math.hypot(x, y, z); d[0] = x / l; d[1] = y / l; d[2] = z / l;
      o[0] = o[1] = o[2] = 0;
      const r = sky ? (sky(d, o) || o) : o;
      const k = (j * SKYN + i) * 3; skyT[k] = r[0]; skyT[k + 1] = r[1]; skyT[k + 2] = r[2];
    } }

  // ---- shared outputs ----------------------------------------------------------------------
  const sab = (n) => new SharedArrayBuffer(Math.max(4, n));
  const uIrr = sab(nU * 12), uDir = sab(nU * 12), uEff = sab(nU * 12), uInv = sab(nU);
  const nProbes = probes ? probes.dims[0] * probes.dims[1] * probes.dims[2] : 0;
  const probeOut = nProbes ? sab(nProbes * 16) : null;
  const counter = sab(16), ctr = new Int32Array(counter);
  const sl = Math.hypot(...sunDir) || 1;
  const nThreads = Math.max(1, Math.min(threads | 0 || 1, os.availableParallelism?.() ?? os.cpus().length, Math.max(1, Math.ceil((nU + nProbes) / 8))));
  const chunk = Math.max(1, Math.min(64, Math.floor(nU / (nThreads * 64)) || 1));

  const wd = {
    tri: bvh.tri, alb: bvh.alb, flags: bvh.flags, nodes: bvh.nodes,
    sky: skyBuf, skyN: SKYN, counter,
    uPos: D.pos, uNrm: D.nrm, uSeed: D.seed, uIrr, uDir, uEff, uInv, probeOut,
    nU, spp: Math.max(1, samples | 0), bounces: Math.max(0, bounces | 0), chunk,
    sunDir: sunDir.map((c) => c / sl), sunE: [...sunE], sunRadius: sunAngularRadius,
    backfaceInvalid,
    probes: probes ? { min: [...probes.min], max: [...probes.max], dims: [...probes.dims] } : null,
    probeSpp: probes ? Math.max(1, probes.samples | 0 || 256) : 0, nProbes,
  };

  // ---- run workers -------------------------------------------------------------------------
  const totalWork = nU * wd.spp + nProbes * wd.probeSpp;
  let rays = 0;
  const tTrace0 = performance.now();
  await new Promise((resolve, reject) => {
    const workers = [];
    let left = nThreads, failed = false, timer = null;
    const finish = (err) => {
      if (timer) clearInterval(timer);
      if (err) { if (failed) return; failed = true; for (const w of workers) w.terminate(); reject(err); }
      else resolve();
    };
    if (onProgress) timer = setInterval(() => {
      const done = Atomics.load(ctr, 2) * wd.spp + Atomics.load(ctr, 3) * wd.probeSpp;
      try { onProgress(totalWork ? Math.min(1, done / totalWork) : 1); } catch { /* ignore */ }
    }, 250);
    for (let t = 0; t < nThreads; t++) {
      const w = new Worker(new URL('./bake-worker.mjs', import.meta.url), { workerData: wd });
      workers.push(w);
      w.on('message', (m) => { rays += m.rays; });
      w.on('error', (e) => finish(e));
      w.on('exit', (code) => {
        if (failed) return;
        if (code !== 0) return finish(new Error(`bake worker exited with code ${code}`));
        if (--left === 0) finish(null);
      });
    }
  });
  const tTrace = (performance.now() - tTrace0) / 1000;

  // ---- post: denoise valid samples, then fill invalid ones from valid neighbours ------------
  let irrU = new Float32Array(uIrr, 0, nU * 3), dirU = new Float32Array(uDir, 0, nU * 3);
  const eff = new Float32Array(uEff, 0, nU * 3), inv = new Uint8Array(uInv, 0, nU), nrm = new Float32Array(D.nrm);
  let invalid = 0; for (let i = 0; i < nU; i++) invalid += inv[i];
  if (denoiseRadius > 0 && nU > 1) ({ irr: irrU, dir: dirU } = denoise(eff, nrm, inv, irrU, dirU, denoiseRadius));
  if (invalid > 0 && fill) fillInvalid(eff, nrm, inv, irrU, dirU);

  // ---- expand to all samples ------------------------------------------------------------
  const nS = samplePos.length / 3, map = D.map;
  const irr = new Float32Array(nS * 3), dir = new Float32Array(nS * 3), invOut = new Uint8Array(nS);
  for (let s = 0; s < nS; s++) {
    const u = map[s] * 3, o = s * 3; invOut[s] = inv[map[s]];
    irr[o] = irrU[u]; irr[o + 1] = irrU[u + 1]; irr[o + 2] = irrU[u + 2];
    dir[o] = dirU[u]; dir[o + 1] = dirU[u + 1]; dir[o + 2] = dirU[u + 2];
  }
  if (onProgress) try { onProgress(1); } catch { /* ignore */ }
  const seconds = (performance.now() - t0) / 1000;
  return {
    irr, dir, inv: invOut,
    probes: nProbes ? new Float32Array(probeOut).slice() : null,
    stats: { uniqueSamples: nU, rays, seconds, invalidSamples: invalid, bvhSeconds: tBvh,
      traceSeconds: tTrace, mraysPerSec: rays / tTrace / 1e6, triangles: bvh.nTri, threads: nThreads },
  };
}

// =============================================================================================
// BVH: binned SAH (16 bins, all 3 axes), leaves <= 4 triangles, child boxes stored in the parent;
// built binary, then collapsed to 4-wide nodes for traversal (see below).
// =============================================================================================
export function buildBVH(pos, idx, triAlbedo, triFlags) {
  const nAll = idx.length / 3;
  let n = 0;
  for (let t = 0; t < nAll; t++) if (!(triFlags && (triFlags[t] & 1))) n++;
  const src = new Uint32Array(n);
  const bmin = new Float32Array(n * 3), bmax = new Float32Array(n * 3), cen = new Float32Array(n * 3);
  for (let t = 0, m = 0; t < nAll; t++) {
    if (triFlags && (triFlags[t] & 1)) continue;
    src[m] = t;
    for (let a = 0; a < 3; a++) {
      const x0 = pos[idx[t * 3] * 3 + a], x1 = pos[idx[t * 3 + 1] * 3 + a], x2 = pos[idx[t * 3 + 2] * 3 + a];
      const lo = Math.min(x0, x1, x2), hi = Math.max(x0, x1, x2);
      bmin[m * 3 + a] = lo; bmax[m * 3 + a] = hi; cen[m * 3 + a] = (lo + hi) * 0.5;
    }
    m++;
  }
  const order = new Uint32Array(n); for (let i = 0; i < n; i++) order[i] = i;
  const maxNodes = Math.max(1, n);
  const NBUF = new ArrayBuffer(maxNodes * 64), NB = new Float32Array(NBUF), NC = new Int32Array(NBUF); // 16 words/node
  let nNodes = 0;

  const NBIN = 16;
  const binCnt = new Int32Array(NBIN), binB = new Float64Array(NBIN * 6);
  const rCnt = new Int32Array(NBIN), rArea = new Float64Array(NBIN);
  const bb = new Float64Array(6);

  function rangeBounds(s, e, out, o) {
    let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity;
    for (let i = s; i < e; i++) {
      const t = order[i] * 3;
      if (bmin[t] < a0) a0 = bmin[t]; if (bmin[t + 1] < a1) a1 = bmin[t + 1]; if (bmin[t + 2] < a2) a2 = bmin[t + 2];
      if (bmax[t] > b0) b0 = bmax[t]; if (bmax[t + 1] > b1) b1 = bmax[t + 1]; if (bmax[t + 2] > b2) b2 = bmax[t + 2];
    }
    out[o] = a0; out[o + 1] = a1; out[o + 2] = a2; out[o + 3] = b0; out[o + 4] = b1; out[o + 5] = b2;
  }
  const area = (x0, y0, z0, x1, y1, z1) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0; return dx < 0 ? 0 : dx * dy + dy * dz + dz * dx; };

  // returns split index in (s,e); partitions order[s..e) in place
  function split(s, e) {
    let c0 = Infinity, c1 = Infinity, c2 = Infinity, d0 = -Infinity, d1 = -Infinity, d2 = -Infinity;
    for (let i = s; i < e; i++) {
      const t = order[i] * 3, x = cen[t], y = cen[t + 1], z = cen[t + 2];
      if (x < c0) c0 = x; if (x > d0) d0 = x; if (y < c1) c1 = y; if (y > d1) d1 = y; if (z < c2) c2 = z; if (z > d2) d2 = z;
    }
    const cmin = [c0, c1, c2], ext = [d0 - c0, d1 - c1, d2 - c2];
    let bestCost = Infinity, bestAxis = -1, bestBin = -1;
    for (let ax = 0; ax < 3; ax++) {
      if (!(ext[ax] > 1e-9)) continue;
      const k = NBIN / ext[ax] * (1 - 1e-6), cm = cmin[ax];
      binCnt.fill(0);
      for (let b = 0; b < NBIN; b++) { binB[b * 6] = binB[b * 6 + 1] = binB[b * 6 + 2] = Infinity; binB[b * 6 + 3] = binB[b * 6 + 4] = binB[b * 6 + 5] = -Infinity; }
      for (let i = s; i < e; i++) {
        const t = order[i] * 3, b = ((cen[t + ax] - cm) * k) | 0, o = b * 6;
        binCnt[b]++;
        if (bmin[t] < binB[o]) binB[o] = bmin[t]; if (bmin[t + 1] < binB[o + 1]) binB[o + 1] = bmin[t + 1]; if (bmin[t + 2] < binB[o + 2]) binB[o + 2] = bmin[t + 2];
        if (bmax[t] > binB[o + 3]) binB[o + 3] = bmax[t]; if (bmax[t + 1] > binB[o + 4]) binB[o + 4] = bmax[t + 1]; if (bmax[t + 2] > binB[o + 5]) binB[o + 5] = bmax[t + 2];
      }
      // sweep from the right
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, cnt = 0;
      for (let b = NBIN - 1; b > 0; b--) {
        const o = b * 6;
        x0 = Math.min(x0, binB[o]); y0 = Math.min(y0, binB[o + 1]); z0 = Math.min(z0, binB[o + 2]);
        x1 = Math.max(x1, binB[o + 3]); y1 = Math.max(y1, binB[o + 4]); z1 = Math.max(z1, binB[o + 5]);
        cnt += binCnt[b]; rCnt[b] = cnt; rArea[b] = cnt ? area(x0, y0, z0, x1, y1, z1) : 0;
      }
      x0 = y0 = z0 = Infinity; x1 = y1 = z1 = -Infinity; cnt = 0;
      for (let b = 0; b < NBIN - 1; b++) {
        const o = b * 6;
        x0 = Math.min(x0, binB[o]); y0 = Math.min(y0, binB[o + 1]); z0 = Math.min(z0, binB[o + 2]);
        x1 = Math.max(x1, binB[o + 3]); y1 = Math.max(y1, binB[o + 4]); z1 = Math.max(z1, binB[o + 5]);
        cnt += binCnt[b];
        if (cnt === 0 || rCnt[b + 1] === 0) continue;
        const cost = area(x0, y0, z0, x1, y1, z1) * cnt + rArea[b + 1] * rCnt[b + 1];
        if (cost < bestCost) { bestCost = cost; bestAxis = ax; bestBin = b; }
      }
    }
    if (bestAxis < 0) return (s + e) >> 1; // all centroids coincide: arbitrary halving
    const k = NBIN / ext[bestAxis] * (1 - 1e-6), cm = cmin[bestAxis];
    let i = s, j = e - 1;
    while (i <= j) {
      if ((((cen[order[i] * 3 + bestAxis] - cm) * k) | 0) <= bestBin) i++;
      else { const tmp = order[i]; order[i] = order[j]; order[j] = tmp; j--; }
    }
    return (i === s || i === e) ? (s + e) >> 1 : i;
  }

  function build(s, e, node) { // node already allocated; fills its two children
    const m = split(s, e);
    rangeBounds(s, m, NB, node * 16);
    rangeBounds(m, e, NB, node * 16 + 6);
    for (let side = 0; side < 2; side++) {
      const a = side ? m : s, b = side ? e : m;
      if (b - a <= 4) NC[node * 16 + 12 + side] = ~((a << 2) | (b - a - 1));
      else { const c = nNodes++; NC[node * 16 + 12 + side] = c; build(a, b, c); }
    }
  }

  nNodes = 1;
  if (n > 4) build(0, n, 0);
  else { // root holds a single leaf (or nothing) on the left; right child is an empty box
    if (n > 0) { rangeBounds(0, n, NB, 0); NC[12] = ~((0 << 2) | (n - 1)); }
    else { NB.fill(Infinity, 0, 3); NB.fill(-Infinity, 3, 6); NC[12] = ~0; }
    NB.fill(Infinity, 6, 9); NB.fill(-Infinity, 9, 12); NC[13] = NC[12];
    if (n === 0) { NC[12] = NC[13] = ~0; }
  }

  // reorder triangles into leaf order with precomputed edges
  const triB = new SharedArrayBuffer(Math.max(4, n * 36)), albB = new SharedArrayBuffer(Math.max(4, n * 12)), flB = new SharedArrayBuffer(Math.max(4, n));
  const T = new Float32Array(triB), A = new Float32Array(albB), F = new Uint8Array(flB);
  for (let i = 0; i < n; i++) {
    const t = src[order[i]], a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3, q = i * 9;
    T[q] = pos[a]; T[q + 1] = pos[a + 1]; T[q + 2] = pos[a + 2];
    T[q + 3] = pos[b] - pos[a]; T[q + 4] = pos[b + 1] - pos[a + 1]; T[q + 5] = pos[b + 2] - pos[a + 2];
    T[q + 6] = pos[c] - pos[a]; T[q + 7] = pos[c + 1] - pos[a + 1]; T[q + 8] = pos[c + 2] - pos[a + 2];
    A[i * 3] = triAlbedo[t * 3]; A[i * 3 + 1] = triAlbedo[t * 3 + 1]; A[i * 3 + 2] = triAlbedo[t * 3 + 2];
    F[i] = triFlags ? triFlags[t] : 0;
  }
  // Collapse the binary tree into a 4-wide one (halves the depth; on incoherent rays the traversal
  // is bound by dependent loads and branch mispredicts per visited node, not by box arithmetic).
  // Node = 32 words (128 B = one M1 cache line): [i*6 .. i*6+5] child i AABB (Float32),
  // [24+i] child i code (Int32, same encoding as above), [28..31] pad. Empty slots get NaN boxes,
  // which fail every slab comparison.
  const nodes = new SharedArrayBuffer(Math.max(1, nNodes) * 128);
  const F4 = new Float32Array(nodes), I4 = new Int32Array(nodes);
  let n4 = 1;
  const entry = (n2, side) => ({ c: NC[n2 * 16 + 12 + side], o: n2 * 16 + side * 6 });
  const boxArea = (o) => area(NB[o], NB[o + 1], NB[o + 2], NB[o + 3], NB[o + 4], NB[o + 5]);
  function collapse(n2, n4i) {
    const E = [entry(n2, 0), entry(n2, 1)];
    while (E.length < 4) { // open the internal child with the largest surface area
      let bi = -1, ba = -1;
      for (let i = 0; i < E.length; i++) if (E[i].c >= 0) { const a = boxArea(E[i].o); if (a > ba) { ba = a; bi = i; } }
      if (bi < 0) break;
      const c = E[bi].c; E.splice(bi, 1, entry(c, 0), entry(c, 1));
    }
    const b = n4i * 32;
    for (let i = 0; i < 4; i++) {
      const e = E[i];
      if (!e || !(NB[e.o] <= NB[e.o + 3])) { F4.fill(NaN, b + i * 6, b + i * 6 + 6); I4[b + 24 + i] = ~0; continue; }
      for (let k = 0; k < 6; k++) F4[b + i * 6 + k] = NB[e.o + k];
      if (e.c >= 0) { const c = n4++; I4[b + 24 + i] = c; collapse(e.c, c); } else I4[b + 24 + i] = e.c;
    }
  }
  collapse(0, 0);
  return { tri: triB, alb: albB, flags: flB, nodes, nTri: n, nNodes: n4 };
}

// =============================================================================================
// Sample dedupe: position quantised to 1 mm, normal to 0.02. Open-addressing hash on 6 ints.
// =============================================================================================
function mix6(a, b, c, d, e, f) {
  let h = 0x811c9dc5;
  h = Math.imul(h ^ a, 0x01000193); h = Math.imul(h ^ b, 0x01000193); h = Math.imul(h ^ c, 0x01000193);
  h = Math.imul(h ^ d, 0x01000193); h = Math.imul(h ^ e, 0x01000193); h = Math.imul(h ^ f, 0x01000193);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
function dedupe(P, N) {
  const nS = P.length / 3;
  let cap = 1; while (cap < nS * 2) cap <<= 1;
  const mask = cap - 1, table = new Int32Array(cap).fill(-1);
  const keys = new Int32Array(nS * 6), map = new Uint32Array(nS), first = new Uint32Array(nS), hs = new Uint32Array(nS);
  let nU = 0;
  for (let s = 0; s < nS; s++) {
    let nx = N[s * 3], ny = N[s * 3 + 1], nz = N[s * 3 + 2];
    const l = Math.hypot(nx, ny, nz); if (l > 1e-12) { nx /= l; ny /= l; nz /= l; } else { nx = 0; ny = 1; nz = 0; }
    const a = Math.round(P[s * 3] * 1000), b = Math.round(P[s * 3 + 1] * 1000), c = Math.round(P[s * 3 + 2] * 1000);
    const d = Math.round(nx * 50), e = Math.round(ny * 50), f = Math.round(nz * 50);
    const h = mix6(a, b, c, d, e, f);
    let slot = h & mask, u;
    for (;;) {
      u = table[slot];
      if (u < 0) {
        u = nU++; table[slot] = u; first[u] = s; hs[u] = h;
        const k = u * 6; keys[k] = a; keys[k + 1] = b; keys[k + 2] = c; keys[k + 3] = d; keys[k + 4] = e; keys[k + 5] = f;
        break;
      }
      const k = u * 6;
      if (keys[k] === a && keys[k + 1] === b && keys[k + 2] === c && keys[k + 3] === d && keys[k + 4] === e && keys[k + 5] === f) break;
      slot = (slot + 1) & mask;
    }
    map[s] = u;
  }
  const pos = new SharedArrayBuffer(Math.max(4, nU * 12)), nrm = new SharedArrayBuffer(Math.max(4, nU * 12)), seed = new SharedArrayBuffer(Math.max(4, nU * 4));
  const p = new Float32Array(pos), n = new Float32Array(nrm), sd = new Uint32Array(seed);
  for (let u = 0; u < nU; u++) {
    const s = first[u];
    let nx = N[s * 3], ny = N[s * 3 + 1], nz = N[s * 3 + 2];
    const l = Math.hypot(nx, ny, nz); if (l > 1e-12) { nx /= l; ny /= l; nz /= l; } else { nx = 0; ny = 1; nz = 0; }
    p[u * 3] = P[s * 3]; p[u * 3 + 1] = P[s * 3 + 1]; p[u * 3 + 2] = P[s * 3 + 2];
    n[u * 3] = nx; n[u * 3 + 1] = ny; n[u * 3 + 2] = nz;
    sd[u] = hs[u];
  }
  return { nU, map, pos, nrm, seed };
}

// =============================================================================================
// Spatial hash grid over a subset of points (chained buckets; collisions are harmless because
// callers test real distances, and bucket ids are de-duplicated where double counting matters).
// =============================================================================================
function makeGrid(P, use, cell) {
  const n = P.length / 3;
  let cap = 1; while (cap < n * 2) cap <<= 1;
  const mask = cap - 1, head = new Int32Array(cap).fill(-1), next = new Int32Array(n).fill(-1), inv = 1 / cell;
  const bucket = (ix, iy, iz) => ((Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791)) >>> 0) & mask;
  for (let i = 0; i < n; i++) {
    if (!use(i)) continue;
    const b = bucket(Math.floor(P[i * 3] * inv), Math.floor(P[i * 3 + 1] * inv), Math.floor(P[i * 3 + 2] * inv));
    next[i] = head[b]; head[b] = i;
  }
  return { head, next, inv, bucket };
}

function denoise(P, N, inv, irr, dir, R) {
  const n = P.length / 3, G = makeGrid(P, (i) => !inv[i], R);
  const oI = new Float32Array(irr), oD = new Float32Array(dir);
  const R2 = R * R, s2 = 2 * (R / 2) * (R / 2), seen = new Int32Array(27);
  for (let i = 0; i < n; i++) {
    if (inv[i]) continue;
    const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
    const cx = Math.floor(px * G.inv), cy = Math.floor(py * G.inv), cz = Math.floor(pz * G.inv);
    let ns = 0, w = 0, r = 0, g = 0, b = 0, dx = 0, dy = 0, dz = 0;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let e = -1; e <= 1; e++) {
      const bk = G.bucket(cx + a, cy + c, cz + e);
      let dup = false; for (let q = 0; q < ns; q++) if (seen[q] === bk) { dup = true; break; }
      if (dup) continue; seen[ns++] = bk;
      for (let j = G.head[bk]; j >= 0; j = G.next[j]) {
        const qx = P[j * 3] - px, qy = P[j * 3 + 1] - py, qz = P[j * 3 + 2] - pz;
        const d2 = qx * qx + qy * qy + qz * qz;
        if (d2 > R2) continue;
        if (nx * N[j * 3] + ny * N[j * 3 + 1] + nz * N[j * 3 + 2] < 0.85) continue;
        if (Math.abs(nx * qx + ny * qy + nz * qz) > 0.04) continue; // off our tangent plane
        const wt = Math.exp(-d2 / s2);
        w += wt; r += wt * irr[j * 3]; g += wt * irr[j * 3 + 1]; b += wt * irr[j * 3 + 2];
        dx += wt * dir[j * 3]; dy += wt * dir[j * 3 + 1]; dz += wt * dir[j * 3 + 2];
      }
    }
    if (w > 0) { const k = 1 / w; oI[i * 3] = r * k; oI[i * 3 + 1] = g * k; oI[i * 3 + 2] = b * k; oD[i * 3] = dx * k; oD[i * 3 + 1] = dy * k; oD[i * 3 + 2] = dz * k; }
  }
  return { irr: oI, dir: oD };
}

// Invalid samples copy the nearest valid sample with a similar normal (dot > 0.7), growing the
// search shell by shell; if none within ~6 m, the nearest valid sample regardless of normal.
function fillInvalid(P, N, inv, irr, dir) {
  const n = P.length / 3, cell = 0.25, G = makeGrid(P, (i) => !inv[i], cell), MAXR = 24;
  for (let i = 0; i < n; i++) {
    if (!inv[i]) continue;
    const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
    const cx = Math.floor(px * G.inv), cy = Math.floor(py * G.inv), cz = Math.floor(pz * G.inv);
    let best = -1;
    for (let pass = 0; pass < 2 && best < 0; pass++) {
      const minDot = pass ? -2 : 0.7;
      let bd = Infinity;
      for (let r = 0; r <= MAXR; r++) {
        for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) {
          const step = (a === r || a === -r || c === r || c === -r || r === 0) ? 1 : 2 * r; // shell cells only
          for (let e = -r; e <= r; e += step) for (let j = G.head[G.bucket(cx + a, cy + c, cz + e)]; j >= 0; j = G.next[j]) {
            const qx = P[j * 3] - px, qy = P[j * 3 + 1] - py, qz = P[j * 3 + 2] - pz, d2 = qx * qx + qy * qy + qz * qz;
            if (d2 >= bd) continue;
            if (nx * N[j * 3] + ny * N[j * 3 + 1] + nz * N[j * 3 + 2] <= minDot) continue;
            bd = d2; best = j;
          }
        }
        if (best >= 0 && Math.sqrt(bd) <= r * cell) break; // nothing in later shells can be closer
      }
    }
    if (best >= 0) for (let k = 0; k < 3; k++) { irr[i * 3 + k] = irr[best * 3 + k]; dir[i * 3 + k] = dir[best * 3 + k]; }
    else for (let k = 0; k < 3; k++) { irr[i * 3 + k] = 0; dir[i * 3 + k] = 0; }
  }
}
