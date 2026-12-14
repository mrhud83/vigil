// tools/bake-worker.mjs — path-tracing kernel for tools/bake.mjs (one per thread).
// Everything here is monomorphic, allocation-free in the hot path, and reads flat typed arrays
// that live in SharedArrayBuffers built by the main thread:
//   T   Float32 9/tri  : v0.xyz, e1.xyz (v1-v0), e2.xyz (v2-v0)   (BVH order)
//   AL  Float32 3/tri  : albedo     FL Uint8 1/tri : flags (bit1 = FOLIAGE)
//   NB/NC one buffer, 32 words (128 B) per 4-wide node: [i*6 .. i*6+5] AABB of child i
//         (min.xyz, max.xyz; NaN = empty slot), [24+i] child i code (Int32): >= 0 node index,
//         < 0 leaf ~((start << 2) | (count - 1)); [28..31] pad
//   SKY Float32 3/texel: octahedral sky-radiance table (SKYN x SKYN), y-up octahedron
import { workerData, parentPort } from 'node:worker_threads';

const W = workerData;
const T = new Float32Array(W.tri), AL = new Float32Array(W.alb), FL = new Uint8Array(W.flags);
const NB = new Float32Array(W.nodes), NC = new Int32Array(W.nodes); // same buffer
const SKY = new Float32Array(W.sky), SKYN = W.skyN;
const CTR = new Int32Array(W.counter);          // [0] next sample chunk, [1] next probe, [2] samples done, [3] probes done
const SPOS = new Float32Array(W.uPos), SNRM = new Float32Array(W.uNrm), SSEED = new Uint32Array(W.uSeed);
const OIRR = new Float32Array(W.uIrr), ODIR = new Float32Array(W.uDir), OEFF = new Float32Array(W.uEff);
const OINV = new Uint8Array(W.uInv);
const OPRB = W.probeOut ? new Float32Array(W.probeOut) : null;
const NU = W.nU, SPP = W.spp, BOUNCES = W.bounces, CHUNK = W.chunk;
const SX = W.sunDir[0], SY = W.sunDir[1], SZ = W.sunDir[2];
const SER = W.sunE[0], SEG = W.sunE[1], SEB = W.sunE[2];
const SUN_ON = SER + SEG + SEB > 0;
const TAN_R = Math.tan(W.sunRadius);
const BACK_ANY = W.backfaceInvalid;
const INV_PI = 1 / Math.PI, TWO_PI = 2 * Math.PI, U32 = 1 / 4294967296;
const EPS = 2e-4, TMIN = 1e-6, BIG = 1e30;
const CLAMP_LUM = 60;
const BEPS = 2e-5; // barycentric slack: triangles overlap a hair so float cracks between adjacent triangles do not leak

// sun cone frame (for jittering shadow rays inside the solar disc)
let S1x, S1y, S1z, S2x, S2y, S2z;
{ const s = SZ >= 0 ? 1 : -1, a = -1 / (s + SZ), b = SX * SY * a;
  S1x = 1 + s * SX * SX * a; S1y = s * b; S1z = -s * SX; S2x = b; S2y = s + SY * SY * a; S2z = -SY; }

// ---- Sobol (dims 0,1) for the first segment, random-digit scrambled per sample point ----------
function sobolTable(n) {
  const V = new Uint32Array(32); V[0] = 0x80000000;
  for (let k = 1; k < 32; k++) V[k] = V[k - 1] ^ (V[k - 1] >>> 1);
  const a = new Uint32Array(n), b = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0;
    for (let k = 0; k < 32 && (i >>> k); k++) if ((i >>> k) & 1) { x ^= 0x80000000 >>> k; y ^= V[k]; }
    a[i] = x >>> 0; b[i] = y >>> 0;
  }
  return [a, b];
}
const [SA, SB] = sobolTable(SPP);
const [PA, PB] = W.probeSpp ? sobolTable(W.probeSpp) : [null, null];

// ---- RNG: integer hash for seeding, xorshift32 stream for secondary dimensions -------------
function hash32(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d); x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
let rs = 1;
function rnd() { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) * U32; }
function rndU() { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return rs; }

// ---- sky lookup (nearest texel of the octahedral table); returns index into SKY ------------
function skyIdx(x, y, z) {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z);
  let u = x / l, v = z / l;
  if (y < 0) { const au = Math.abs(u), av = Math.abs(v); u = (1 - av) * (u >= 0 ? 1 : -1); v = (1 - au) * (v >= 0 ? 1 : -1); }
  let i = ((u * 0.5 + 0.5) * SKYN) | 0, j = ((v * 0.5 + 0.5) * SKYN) | 0;
  if (i >= SKYN) i = SKYN - 1; if (j >= SKYN) j = SKYN - 1;
  return (j * SKYN + i) * 3;
}

let nRays = 0;
let hitT = 0;
const STK = new Int32Array(512), STT = new Float64Array(512);

// foliage pass-through decision: deterministic per (ray seed, triangle), P(pass) = 0.45
function foliagePass(seed, tri) {
  let h = Math.imul(seed ^ Math.imul(tri, 0x9E3779B1), 0x85EBCA6B);
  h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
  return (h >>> 0) < 1932735283; // 0.45 * 2^32
}

// 4-wide BVH traversal. Ray/AABB slabs use Math.min/max (compiled to branch-free fmin/fmax) and
// the triangle test folds all its conditions into one bitwise AND: on incoherent rays branch
// mispredictions and dependent loads, not arithmetic, dominate; this form measured ~2x faster
// than early-out code. A degenerate triangle (det = 0) gives inv = Inf -> NaN barycentrics ->
// every comparison false -> no hit; NaN (empty-slot) boxes likewise never hit.
// Module-level arrays are aliased to locals so the loop does not reload them from the context.

// Closest hit. Returns triangle index (BVH order) or -1; distance in hitT.
// Every hit child goes on the stack, insertion-sorted so the nearest is on top; entries whose
// entry distance is beyond the current closest hit are skipped when popped.
function traceClosest(ox, oy, oz, dx, dy, dz, tmax, seed) {
  if (dx > -1e-12 && dx < 1e-12) dx = dx < 0 ? -1e-12 : 1e-12;
  if (dy > -1e-12 && dy < 1e-12) dy = dy < 0 ? -1e-12 : 1e-12;
  if (dz > -1e-12 && dz < 1e-12) dz = dz < 0 ? -1e-12 : 1e-12;
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, oxi = ox * ix, oyi = oy * iy, ozi = oz * iz;
  const nb = NB, nc = NC, tt = T, fl = FL, stk = STK, stt = STT;
  let best = tmax, bestTri = -1, code = 0, sp = 0;
  for (;;) {
    if (code >= 0) {
      const b = code << 5, sp0 = sp;
      for (let i = 0; i < 4; i++) {
        const o = b + i * 6;
        const a0 = nb[o] * ix - oxi, a1 = nb[o + 3] * ix - oxi;
        const b0 = nb[o + 1] * iy - oyi, b1 = nb[o + 4] * iy - oyi;
        const c0 = nb[o + 2] * iz - ozi, c1 = nb[o + 5] * iz - ozi;
        const tn = Math.max(Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1), 0);
        if (tn <= Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1), best)) {
          let j = sp++;
          while (j > sp0 && stt[j - 1] < tn) { stt[j] = stt[j - 1]; stk[j] = stk[j - 1]; j--; }
          stt[j] = tn; stk[j] = nc[b + 24 + i];
        }
      }
    } else {
      const v = ~code, end = (v >>> 2) + (v & 3) + 1;
      for (let k = v >>> 2; k < end; k++) {
        const q = k * 9;
        const e1x = tt[q + 3], e1y = tt[q + 4], e1z = tt[q + 5], e2x = tt[q + 6], e2y = tt[q + 7], e2z = tt[q + 8];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const inv = 1 / (e1x * px + e1y * py + e1z * pz);
        const tx = ox - tt[q], ty = oy - tt[q + 1], tz = oz - tt[q + 2];
        const u = (tx * px + ty * py + tz * pz) * inv;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const w = (dx * qx + dy * qy + dz * qz) * inv;
        const th = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (((u >= -BEPS) & (w >= -BEPS) & (u + w <= 1 + BEPS) & (th > TMIN) & (th < best)) !== 0) {
          if ((fl[k] & 2) !== 0 && foliagePass(seed, k)) continue;
          best = th; bestTri = k;
        }
      }
    }
    for (;;) { // pop the nearest pending entry that can still beat the current closest hit
      if (sp === 0) { hitT = best; return bestTri; }
      sp--;
      if (stt[sp] < best) { code = stk[sp]; break; }
    }
  }
}

// Any hit within tmax (shadow rays), no ordering. Foliage blocks with probability 0.55.
function traceAny(ox, oy, oz, dx, dy, dz, tmax, seed) {
  if (dx > -1e-12 && dx < 1e-12) dx = dx < 0 ? -1e-12 : 1e-12;
  if (dy > -1e-12 && dy < 1e-12) dy = dy < 0 ? -1e-12 : 1e-12;
  if (dz > -1e-12 && dz < 1e-12) dz = dz < 0 ? -1e-12 : 1e-12;
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, oxi = ox * ix, oyi = oy * iy, ozi = oz * iz;
  const nb = NB, nc = NC, tt = T, fl = FL, stk = STK;
  let code = 0, sp = 0;
  for (;;) {
    if (code >= 0) {
      const b = code << 5;
      for (let i = 0; i < 4; i++) {
        const o = b + i * 6;
        const a0 = nb[o] * ix - oxi, a1 = nb[o + 3] * ix - oxi;
        const b0 = nb[o + 1] * iy - oyi, b1 = nb[o + 4] * iy - oyi;
        const c0 = nb[o + 2] * iz - ozi, c1 = nb[o + 5] * iz - ozi;
        if (Math.max(Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1), 0) <= Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1), tmax)) stk[sp++] = nc[b + 24 + i];
      }
    } else {
      const v = ~code, end = (v >>> 2) + (v & 3) + 1;
      for (let k = v >>> 2; k < end; k++) {
        const q = k * 9;
        const e1x = tt[q + 3], e1y = tt[q + 4], e1z = tt[q + 5], e2x = tt[q + 6], e2y = tt[q + 7], e2z = tt[q + 8];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const inv = 1 / (e1x * px + e1y * py + e1z * pz);
        const tx = ox - tt[q], ty = oy - tt[q + 1], tz = oz - tt[q + 2];
        const u = (tx * px + ty * py + tz * pz) * inv;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const w = (dx * qx + dy * qy + dz * qz) * inv;
        const th = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (((u >= -BEPS) & (w >= -BEPS) & (u + w <= 1 + BEPS) & (th > TMIN) & (th < tmax)) !== 0) {
          if ((fl[k] & 2) !== 0 && foliagePass(seed, k)) continue;
          return true;
        }
      }
    }
    if (sp === 0) return false;
    code = stk[--sp];
  }
}

// ---- one path: incoming radiance along (o,d). Result in Lr/Lg/Lb. -------------------------
// isSample: reject (status=1) first-segment hits on a non-foliage BACK face closer than 0.05 m
// and flag (backHit=1) any first-segment back-face hit. firstT = first hit distance (Infinity on miss).
let Lr = 0, Lg = 0, Lb = 0, status = 0, backHit = 0, firstT = 0;
function pathLi(ox, oy, oz, dx, dy, dz, isSample) {
  let tr = 1, tg = 1, tb = 1, lr = 0, lg = 0, lb = 0;
  status = 0; backHit = 0; firstT = Infinity;
  for (let depth = 0; ; depth++) {
    const tri = traceClosest(ox, oy, oz, dx, dy, dz, BIG, rndU());
    nRays++;
    if (tri < 0) { const k = skyIdx(dx, dy, dz); lr += tr * SKY[k]; lg += tg * SKY[k + 1]; lb += tb * SKY[k + 2]; break; }
    const t = hitT, q = tri * 9;
    const e1x = T[q + 3], e1y = T[q + 4], e1z = T[q + 5], e2x = T[q + 6], e2y = T[q + 7], e2z = T[q + 8];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= il; ny *= il; nz *= il;
    const facing = dx * nx + dy * ny + dz * nz;
    if (depth === 0) {
      firstT = t;
      if (isSample && facing > 0 && (FL[tri] & 2) === 0) { backHit = 1; if (t < 0.05) { status = 1; break; } }
    }
    if (facing > 0) { nx = -nx; ny = -ny; nz = -nz; } // two-sided diffuse: normal faces the incoming ray
    // hit point backed up 0.1 mm along the incoming ray: a hit exactly on a concave edge (wall/wall
    // seam) then lies strictly inside both planes, so the next segment cannot slip out through the seam
    const tk = t > 2e-4 ? t - 1e-4 : t * 0.5;
    const hx = ox + dx * tk, hy = oy + dy * tk, hz = oz + dz * tk;
    const a = tri * 3, ar = AL[a], ag = AL[a + 1], ab = AL[a + 2];
    if (ar >= 2) { lr += tr * (ar - 2); lg += tg * (ag - 2); lb += tb * (ab - 2); break; }   // a glowing surface: emits, reflects nothing
    tr *= ar; tg *= ag; tb *= ab;
    if (tr + tg + tb < 1e-6) break;
    const sx = hx + nx * EPS, sy = hy + ny * EPS, sz = hz + nz * EPS;
    if (SUN_ON) {
      const cs = nx * SX + ny * SY + nz * SZ;
      if (cs > 0) {
        const r = TAN_R * Math.sqrt(rnd()), ph = TWO_PI * rnd(), c1 = r * Math.cos(ph), c2 = r * Math.sin(ph);
        let ldx = SX + c1 * S1x + c2 * S2x, ldy = SY + c1 * S1y + c2 * S2y, ldz = SZ + c1 * S1z + c2 * S2z;
        const ll = 1 / Math.sqrt(ldx * ldx + ldy * ldy + ldz * ldz); ldx *= ll; ldy *= ll; ldz *= ll;
        nRays++;
        if (!traceAny(sx, sy, sz, ldx, ldy, ldz, BIG, rndU())) {
          const f = cs * INV_PI; lr += tr * SER * f; lg += tg * SEG * f; lb += tb * SEB * f;
        }
      }
    }
    if (depth >= BOUNCES) break;
    if (depth >= 2) { // Russian roulette
      let p = ar > ag ? ar : ag; if (ab > p) p = ab;
      if (p < 0.05) p = 0.05; else if (p > 0.95) p = 0.95;
      if (rnd() >= p) break;
      const ip = 1 / p; tr *= ip; tg *= ip; tb *= ip;
    }
    // cosine-weighted bounce direction around n
    const u1 = rnd(), ph = TWO_PI * rnd(), rr = Math.sqrt(u1);
    const lx = rr * Math.cos(ph), ly = rr * Math.sin(ph), lz = Math.sqrt(1 - u1);
    const s = nz >= 0 ? 1 : -1, ia = -1 / (s + nz), bb = nx * ny * ia;
    dx = (1 + s * nx * nx * ia) * lx + bb * ly + nx * lz;
    dy = s * bb * lx + (s + ny * ny * ia) * ly + ny * lz;
    dz = -s * nx * lx - ny * ly + nz * lz;
    ox = sx; oy = sy; oz = sz;
  }
  const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  if (lum > CLAMP_LUM) { const k = CLAMP_LUM / lum; lr *= k; lg *= k; lb *= k; }
  Lr = lr; Lg = lg; Lb = lb;
}

// ---- one unique sample point ---------------------------------------------------------------
function bakeSample(i) {
  const px = SPOS[i * 3], py = SPOS[i * 3 + 1], pz = SPOS[i * 3 + 2];
  const nx = SNRM[i * 3], ny = SNRM[i * 3 + 1], nz = SNRM[i * 3 + 2];
  const seed = SSEED[i];
  rs = hash32(seed ^ 0x5bd1e995) | 1;
  // tangent frame (Duff et al. 2017)
  const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a;
  const tx = 1 + s * nx * nx * a, ty = s * b, tz = -s * nx;
  const bx = b, by = s + ny * ny * a, bz = -ny;
  let ox = px + nx * 0.004, oy = py + ny * 0.004, oz = pz + nz * 0.004;

  // push-out (lightmapper style), up to 3 passes. Each pass shoots 8 rays in the tangent plane
  // + 4 at 50 deg elevation, 0.12 m long, starting BACK_UP behind the origin so that faces passing
  // exactly through the origin (samples on concave seams: wall/wall, floor/wall corner vertices)
  // are still seen. Closest non-foliage BACK face => we are inside/behind a solid: hop through it.
  // Otherwise a FRONT face touching the origin (< 1 mm) => step 3 mm off it so that no path can
  // start exactly on a surface plane and slip behind it.
  const BACK_UP = 0.002;
  for (let pass = 0; pass < 3; pass++) {
    let bestT = 0.12 + BACK_UP, mx = 0, my = 0, mz = 0, moved = false, touch = false, fx = 0, fy = 0, fz = 0;
    for (let k = 0; k < 12; k++) {
      let ca, sa, el;
      if (k < 8) { const ang = k * (Math.PI / 4); ca = Math.cos(ang); sa = Math.sin(ang); el = 0; }
      else { const ang = (k - 8) * (Math.PI / 2) + Math.PI / 4; ca = Math.cos(ang) * 0.6428; sa = Math.sin(ang) * 0.6428; el = 0.7660; }
      const dx = tx * ca + bx * sa + nx * el, dy = ty * ca + by * sa + ny * el, dz = tz * ca + bz * sa + nz * el;
      const rx = ox - dx * BACK_UP, ry = oy - dy * BACK_UP, rz = oz - dz * BACK_UP;
      const tri = traceClosest(rx, ry, rz, dx, dy, dz, bestT, rndU());
      nRays++;
      if (tri < 0 || (FL[tri] & 2) !== 0) continue;
      const q = tri * 9;
      const e1x = T[q + 3], e1y = T[q + 4], e1z = T[q + 5], e2x = T[q + 6], e2y = T[q + 7], e2z = T[q + 8];
      let gx = e1y * e2z - e1z * e2y, gy = e1z * e2x - e1x * e2z, gz = e1x * e2y - e1y * e2x;
      const il = 1 / Math.sqrt(gx * gx + gy * gy + gz * gz); gx *= il; gy *= il; gz *= il;
      if (dx * gx + dy * gy + dz * gz > 0) {
        bestT = hitT; moved = true;
        mx = rx + dx * hitT + gx * 0.006; my = ry + dy * hitT + gy * 0.006; mz = rz + dz * hitT + gz * 0.006;
      } else if (!touch && hitT < BACK_UP + 0.001) { touch = true; fx = gx; fy = gy; fz = gz; }
    }
    if (moved) { ox = mx; oy = my; oz = mz; }
    else if (touch) { ox += fx * 0.003; oy += fy * 0.003; oz += fz * 0.003; }
    else break;
  }

  const sc0 = hash32(seed ^ 0x68e31da4), sc1 = hash32(seed ^ 0xb5297a4d);
  let sr = 0, sg = 0, sb = 0, wx = 0, wy = 0, wz = 0, wl = 0, nNear = 0, nBack = 0, nUsed = 0;
  for (let k = 0; k < SPP; k++) {
    const u1 = ((SA[k] ^ sc0) >>> 0) * U32, u2 = ((SB[k] ^ sc1) >>> 0) * U32;
    const r = Math.sqrt(u1), ph = TWO_PI * u2;
    const lx = r * Math.cos(ph), ly = r * Math.sin(ph), lz = Math.sqrt(1 - u1);
    const dx = tx * lx + bx * ly + nx * lz, dy = ty * lx + by * ly + ny * lz, dz = tz * lx + bz * ly + nz * lz;
    pathLi(ox, oy, oz, dx, dy, dz, true);
    nBack += backHit;
    if (status === 1) { nNear++; continue; } // ray starts inside a solid: excluded, counts as invalid evidence
    nUsed++;
    sr += Lr; sg += Lg; sb += Lb;
    const l = 0.2126 * Lr + 0.7152 * Lg + 0.0722 * Lb;
    wx += dx * l; wy += dy * l; wz += dz * l; wl += l;
  }
  const inv = nUsed > 0 ? 1 / nUsed : 0;
  OIRR[i * 3] = sr * inv; OIRR[i * 3 + 1] = sg * inv; OIRR[i * 3 + 2] = sb * inv;
  const iw = wl > 0 ? 1 / wl : 0;
  ODIR[i * 3] = wx * iw; ODIR[i * 3 + 1] = wy * iw; ODIR[i * 3 + 2] = wz * iw;
  // effective surface position (origin minus the normal offset) for denoise / fill queries
  OEFF[i * 3] = ox - nx * 0.004; OEFF[i * 3 + 1] = oy - ny * 0.004; OEFF[i * 3 + 2] = oz - nz * 0.004;
  OINV[i] = (nNear * 2 > SPP || nBack > BACK_ANY * SPP) ? 1 : 0;
}

// ---- one light probe -----------------------------------------------------------------------
function bakeProbe(j) {
  const P = W.probes, nxp = P.dims[0], nyp = P.dims[1];
  const ii = j % nxp, jj = ((j / nxp) | 0) % nyp, kk = (j / (nxp * nyp)) | 0;
  const ox = P.min[0] + (ii + 0.5) / P.dims[0] * (P.max[0] - P.min[0]);
  const oy = P.min[1] + (jj + 0.5) / P.dims[1] * (P.max[1] - P.min[1]);
  const oz = P.min[2] + (kk + 0.5) / P.dims[2] * (P.max[2] - P.min[2]);
  const seed = hash32(j * 0x9E3779B1 + 0x1234567);
  rs = hash32(seed ^ 0x5bd1e995) | 1;
  const sc0 = hash32(seed ^ 0x68e31da4), sc1 = hash32(seed ^ 0xb5297a4d);
  const n = W.probeSpp;
  let sr = 0, sg = 0, sb = 0, nFree = 0;
  for (let k = 0; k < n; k++) {
    const u1 = ((PA[k] ^ sc0) >>> 0) * U32, u2 = ((PB[k] ^ sc1) >>> 0) * U32;
    const z = 1 - 2 * u1, r = Math.sqrt(Math.max(0, 1 - z * z)), ph = TWO_PI * u2;
    pathLi(ox, oy, oz, r * Math.cos(ph), z, r * Math.sin(ph), false);
    sr += Lr; sg += Lg; sb += Lb;
    if (firstT >= 0.3) nFree++;
  }
  OPRB[j * 4] = sr / n; OPRB[j * 4 + 1] = sg / n; OPRB[j * 4 + 2] = sb / n; OPRB[j * 4 + 3] = nFree / n;
}

// ---- work loop: pull chunks from the shared atomic counter --------------------------------
for (;;) {
  const start = Atomics.add(CTR, 0, 1) * CHUNK;
  if (start >= NU) break;
  const end = Math.min(NU, start + CHUNK);
  for (let i = start; i < end; i++) bakeSample(i);
  Atomics.add(CTR, 2, end - start);
}
if (OPRB) {
  const np = W.nProbes;
  for (;;) {
    const j = Atomics.add(CTR, 1, 1);
    if (j >= np) break;
    bakeProbe(j);
    Atomics.add(CTR, 3, 1);
  }
}
parentPort.postMessage({ rays: nRays });
