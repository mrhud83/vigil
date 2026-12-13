// tools/simplify.mjs — quadric-error mesh simplification (Garland & Heckbert) with half-edge collapses that keep
// attribute seams (UV / normal / material splits) and open borders intact. Node, no deps.
//
//   simplify({ pos, nrm, uv, idx, tmat }, targetTris, { borderWeight, seamWeight }) -> same shape, fewer triangles
//     pos Float32Array(3n), nrm Float32Array(3n) | null, uv Float32Array(2n) | null, idx Uint32Array(3t), tmat Uint8Array(t)
//   Vertices are "wedges" (one per distinct attribute set); wedges sharing a position are welded for the topology.
//   Collapse rules (per position vertex): interior vertices may move onto any neighbour; border vertices only along
//   the border; vertices with several wedges (seams) only along the seam, with every wedge mapped consistently;
//   non-manifold vertices never move. Collapses that would flip or squash a triangle are refused.

export function simplify(mesh, target, o = {}) {
  const { pos, nrm, uv, idx, tmat } = mesh, nw = pos.length / 3, nt0 = idx.length / 3;
  if (nt0 <= target) return mesh;
  const BW = o.borderWeight ?? 8, SW = o.seamWeight ?? 2;
  // ---- weld positions
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < nw; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i * 3 + k]); mx[k] = Math.max(mx[k], pos[i * 3 + k]); }
  const diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1, q = 1 / (diag * 2e-6);
  const pmap = new Map(), wpos = new Int32Array(nw); const P = [];
  for (let i = 0; i < nw; i++) {
    const key = Math.round(pos[i * 3] * q) + ',' + Math.round(pos[i * 3 + 1] * q) + ',' + Math.round(pos[i * 3 + 2] * q);
    let p = pmap.get(key); if (p === undefined) { p = P.length / 3; pmap.set(key, p); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); }
    wpos[i] = p;
  }
  const np = P.length / 3, PX = Float64Array.from(P);
  const T = Int32Array.from(idx), alive = new Uint8Array(nt0).fill(1);
  // incident triangles per position
  const inc = Array.from({ length: np }, () => []);
  for (let t = 0; t < nt0; t++) {
    const a = wpos[T[t * 3]], b = wpos[T[t * 3 + 1]], c = wpos[T[t * 3 + 2]];
    if (a === b || b === c || c === a) { alive[t] = 0; continue; }
    inc[a].push(t); inc[b].push(t); inc[c].push(t);
  }
  // ---- quadrics
  const Q = new Float64Array(np * 10);
  const addQ = (p, a, b, c, d, w) => { const o = p * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const evalQ = (o1, o2, x, y, z) => {
    let s = 0;
    for (const o of [o1, o2]) { if (o < 0) continue; s += Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; }
    return Math.max(0, s);
  };
  const fnorm = (a, b, c) => {
    const ux = PX[b * 3] - PX[a * 3], uy = PX[b * 3 + 1] - PX[a * 3 + 1], uz = PX[b * 3 + 2] - PX[a * 3 + 2];
    const vx = PX[c * 3] - PX[a * 3], vy = PX[c * 3 + 1] - PX[a * 3 + 1], vz = PX[c * 3 + 2] - PX[a * 3 + 2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  for (let t = 0; t < nt0; t++) {
    if (!alive[t]) continue;
    const a = wpos[T[t * 3]], b = wpos[T[t * 3 + 1]], c = wpos[T[t * 3 + 2]], n = fnorm(a, b, c), l = Math.hypot(...n);
    if (l < 1e-20) continue; const nx = n[0] / l, ny = n[1] / l, nz = n[2] / l, d = -(nx * PX[a * 3] + ny * PX[a * 3 + 1] + nz * PX[a * 3 + 2]), area = l / 2;
    for (const p of [a, b, c]) addQ(p, nx, ny, nz, d, area);
  }
  // ---- edges: border / seam / non-manifold
  const ekey = (a, b) => (a < b ? a * np + b : b * np + a);
  const E = new Map();   // key -> { n, w0a, w0b, seam }
  for (let t = 0; t < nt0; t++) {
    if (!alive[t]) continue;
    for (let k = 0; k < 3; k++) {
      const wa = T[t * 3 + k], wb = T[t * 3 + (k + 1) % 3], a = wpos[wa], b = wpos[wb], key = ekey(a, b);
      const e = E.get(key);
      if (!e) E.set(key, { n: 1, t, wa: a < b ? wa : wb, wb: a < b ? wb : wa, seam: false });
      else { e.n++; const xa = a < b ? wa : wb, xb = a < b ? wb : wa; if (xa !== e.wa || xb !== e.wb) e.seam = true; }
    }
  }
  const kind = new Uint8Array(np);   // bit0 border, bit1 seam, bit2 locked
  for (const [key, e] of E) {
    const a = Math.floor(key / np), b = key - a * np;
    if (e.n > 2) { kind[a] |= 4; kind[b] |= 4; continue; }
    if (e.n === 1 || e.seam) {
      kind[a] |= e.n === 1 ? 1 : 2; kind[b] |= e.n === 1 ? 1 : 2;
      const t = e.t, fn = fnorm(wpos[T[t * 3]], wpos[T[t * 3 + 1]], wpos[T[t * 3 + 2]]), fl = Math.hypot(...fn) || 1;
      const ex = PX[b * 3] - PX[a * 3], ey = PX[b * 3 + 1] - PX[a * 3 + 1], ez = PX[b * 3 + 2] - PX[a * 3 + 2], el2 = ex * ex + ey * ey + ez * ez;
      let cx = ey * fn[2] - ez * fn[1], cy = ez * fn[0] - ex * fn[2], cz = ex * fn[1] - ey * fn[0]; const cl = Math.hypot(cx, cy, cz);
      if (cl < 1e-20 || fl < 1e-20) continue; cx /= cl; cy /= cl; cz /= cl;
      const d = -(cx * PX[a * 3] + cy * PX[a * 3 + 1] + cz * PX[a * 3 + 2]), w = (e.n === 1 ? BW : SW) * el2;
      addQ(a, cx, cy, cz, d, w); addQ(b, cx, cy, cz, d, w);
    }
  }
  // wedges per position: a position with more than one wedge is a seam vertex even if no seam edge was found
  {
    const first = new Int32Array(np).fill(-1);
    for (let w = 0; w < nw; w++) { const p = wpos[w]; if (first[p] < 0) first[p] = w; }
    // (wedges never referenced by a triangle do not count)
    const used = new Uint8Array(nw); for (let t = 0; t < nt0; t++) if (alive[t]) for (let k = 0; k < 3; k++) used[T[t * 3 + k]] = 1;
    const seen = new Int32Array(np).fill(-1);
    for (let w = 0; w < nw; w++) { if (!used[w]) continue; const p = wpos[w]; if (seen[p] >= 0 && seen[p] !== w) kind[p] |= 2; seen[p] = w; }
  }
  // ---- heap
  let cap = 1 << 16, hn = 0, hc = new Float64Array(cap), hu = new Int32Array(cap), hv = new Int32Array(cap), hvu = new Int32Array(cap), hvv = new Int32Array(cap);
  const ver = new Int32Array(np), dead = new Uint8Array(np);
  const swap = (i, j) => { let x = hc[i]; hc[i] = hc[j]; hc[j] = x; x = hu[i]; hu[i] = hu[j]; hu[j] = x; x = hv[i]; hv[i] = hv[j]; hv[j] = x; x = hvu[i]; hvu[i] = hvu[j]; hvu[j] = x; x = hvv[i]; hvv[i] = hvv[j]; hvv[j] = x; };
  const push = (c, u, v) => {
    if (hn === cap) { cap *= 2; const g = (A, C) => { const n = new C(cap); n.set(A); return n; }; hc = g(hc, Float64Array); hu = g(hu, Int32Array); hv = g(hv, Int32Array); hvu = g(hvu, Int32Array); hvv = g(hvv, Int32Array); }
    let i = hn++; hc[i] = c; hu[i] = u; hv[i] = v; hvu[i] = ver[u]; hvv[i] = ver[v];
    while (i > 0) { const p = (i - 1) >> 1; if (hc[p] <= hc[i]) break; swap(i, p); i = p; }
  };
  const pop = () => {
    swap(0, --hn); let i = 0;
    for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < hn && hc[l] < hc[m]) m = l; if (r < hn && hc[r] < hc[m]) m = r; if (m === i) break; swap(i, m); i = m; }
  };
  const cost = (u, v) => evalQ(u * 10, v * 10, PX[v * 3], PX[v * 3 + 1], PX[v * 3 + 2]);
  const neighbours = (p) => { const s = new Set(); for (const t of inc[p]) { if (!alive[t]) continue; for (let k = 0; k < 3; k++) { const x = wpos[T[t * 3 + k]]; if (x !== p) s.add(x); } } return s; };
  const pushAround = (p) => { for (const n of neighbours(p)) { if (!(kind[p] & 4)) push(cost(p, n), p, n); if (!(kind[n] & 4)) push(cost(n, p), n, p); } };
  for (const key of E.keys()) { const a = Math.floor(key / np), b = key - a * np; if (!(kind[a] & 4)) push(cost(a, b), a, b); if (!(kind[b] & 4)) push(cost(b, a), b, a); }

  let live = 0; for (let t = 0; t < nt0; t++) live += alive[t];
  const wmap = new Map();
  function tryCollapse(u, v) {
    const tu = inc[u].filter((t) => alive[t]); inc[u] = tu;
    const shared = [], other = [];
    for (const t of tu) { let hasV = false; for (let k = 0; k < 3; k++) if (wpos[T[t * 3 + k]] === v) hasV = true; (hasV ? shared : other).push(t); }
    if (!shared.length || shared.length > 2) return false;
    if ((kind[u] & 1) && shared.length !== 1) return false;            // border vertices slide along the border only
    if (!(kind[u] & 1) && shared.length !== 2) return false;           // an interior edge has two triangles
    // link condition: the only common neighbours are the opposite corners of the shared triangles
    const nu = neighbours(u), nv = neighbours(v); let common = 0; for (const x of nu) if (nv.has(x)) common++;
    if (common !== shared.length) return false;
    // wedge mapping
    wmap.clear();
    for (const t of shared) { let wu = -1, wv = -1; for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (wpos[w] === u) wu = w; else if (wpos[w] === v) wv = w; } const m = wmap.get(wu); if (m !== undefined && m !== wv) return false; wmap.set(wu, wv); }
    for (const t of other) for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (wpos[w] === u && !wmap.has(w)) return false; }
    // geometric validity
    for (const t of other) {
      const a = wpos[T[t * 3]], b = wpos[T[t * 3 + 1]], c = wpos[T[t * 3 + 2]], n0 = fnorm(a, b, c), n1 = fnorm(a === u ? v : a, b === u ? v : b, c === u ? v : c);
      const l0 = Math.hypot(...n0), l1 = Math.hypot(...n1); if (l1 < l0 * 0.02 + 1e-24) return false;
      if ((n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]) < 0.3 * l0 * l1) return false;
    }
    // apply
    for (const t of shared) { alive[t] = 0; live--; }
    for (const t of other) for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (wpos[w] === u) T[t * 3 + k] = wmap.get(w); }
    for (const t of other) inc[v].push(t);
    inc[v] = inc[v].filter((t) => alive[t]); inc[u] = [];
    for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k];
    kind[v] |= kind[u] & 3; dead[u] = 1; ver[v]++; ver[u]++;
    return true;
  }
  while (live > target && hn > 0) {
    const u = hu[0], v = hv[0], vu = hvu[0], vv = hvv[0]; pop();
    if (dead[u] || dead[v] || vu !== ver[u] || vv !== ver[v] || (kind[u] & 4)) continue;
    if (tryCollapse(u, v)) pushAround(v);
  }
  // ---- compact
  const remap = new Int32Array(nw).fill(-1), oi = [], om = []; let n = 0;
  for (let t = 0; t < nt0; t++) { if (!alive[t]) continue; for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (remap[w] < 0) remap[w] = n++; oi.push(remap[w]); } om.push(tmat ? tmat[t] : 0); }
  const opos = new Float32Array(n * 3), onrm = nrm ? new Float32Array(n * 3) : null, ouv = uv ? new Float32Array(n * 2) : null;
  for (let w = 0; w < nw; w++) { const r = remap[w]; if (r < 0) continue; for (let k = 0; k < 3; k++) { opos[r * 3 + k] = pos[w * 3 + k]; if (onrm) onrm[r * 3 + k] = nrm[w * 3 + k]; } if (ouv) { ouv[r * 2] = uv[w * 2]; ouv[r * 2 + 1] = uv[w * 2 + 1]; } }
  return { pos: opos, nrm: onrm, uv: ouv, idx: Uint32Array.from(oi), tmat: Uint8Array.from(om) };
}
