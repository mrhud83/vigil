// Building records -> geometry. Runs in the worker and (for surfaceAt / hit) on the main thread. No three.js here.
// Record layout and roof rules: docs/GEO.md. x east, y up, z south; metres.
export const EAVE = 0, GABLE = 1, PARTY = 2, GUTTER = 3;
export const KINDS = ['house', 'palazzo', 'church', 'convent', 'tower', 'farm', 'villa', 'barn', 'shed', 'dovecote', 'loggia'];
export function rnd(seed, k) { let h = (Math.imul(seed + 0x9E37, 0x9E3779B1) ^ Math.imul(k + 0x7F4B, 0x85EBCA6B)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297A2D39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }

// ---- decode one tile (already unzipped)
export function parse(buf, ox, oz) {
  const v = new DataView(buf), n = v.getUint32(0, true), hl = v.getUint32(4, true), np = v.getUint32(8, true), na = v.getUint32(12, true); let p = 20, q = 20 + hl, a = q + np * 4, c = a + na; const u = new Uint8Array(buf), xs = q, zs = q + np * 2; let i = 0, px = 0, pz = 0;
  const pt = () => { let d = (u[xs + i] | (u[xs + np + i] << 8)) << 16 >> 16; px = (px + d) << 16 >> 16; d = (u[zs + i] | (u[zs + np + i] << 8)) << 16 >> 16; pz = (pz + d) << 16 >> 16; i++; return { x: ox + px / 50, z: oz + pz / 50 }; };
  const out = [];
  for (let k = 0; k < n; k++) {
    const r = { id: v.getUint32(p, true), seed: v.getUint16(p + 4, true), y: v.getUint16(p + 6, true) / 50, H: v.getUint16(p + 8, true) / 100, pitch: u[p + 10] / 400, F: u[p + 11], style: u[p + 12], pal: u[p + 13], kind: u[p + 14], src: u[p + 15] & 15, flat: !!(u[p + 15] & 16), rings: [], cells: [] };
    const nr = u[p + 16], nc = u[p + 17]; p += 18; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let j = 0; j < nr; j++) { const m = u[p++], R = []; for (let e = 0; e < m; e++) { const w = pt(); w.g = (u[a++] - 128) / 8; const h = u[a++]; w.nh = h ? (h - 1) / 4 : null; R.push(w); if (w.x < x0) x0 = w.x; if (w.x > x1) x1 = w.x; if (w.z < z0) z0 = w.z; if (w.z > z1) z1 = w.z; } r.rings.push(R); }
    for (let j = 0; j < nc; j++) { const m = u[p++], C = []; for (let e = 0; e < m; e++) { const w = pt(); w.t = u[c++]; C.push(w); } if (C.length > 2) r.cells.push(prep(C)); }
    r.box = [x0, z0, x1, z1]; r.cx = (x0 + x1) / 2; r.cz = (z0 + z1) / 2; out.push(r);
  }
  return out;
}
// per edge: unit direction, inward normal
function prep(C) { const n = C.length; for (let j = 0; j < n; j++) { const a = C[j], b = C[(j + 1) % n], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1e-6; a.dx = dx / L; a.dz = dz / L; a.L = L; a.mx = -a.dz; a.mz = a.dx; } return C; }
const dist = (e, x, z) => (x - e.x) * e.mx + (z - e.z) * e.mz;
export function cellHeight(r, C, x, z) { let h = 1e9; for (const e of C) if (e.t === EAVE || e.t === GUTTER) { const d = r.H + r.pitch * dist(e, x, z); if (d < h) h = d; } return h > 1e8 ? r.H : h; }
export function inCell(C, x, z, pad = 0) { for (const e of C) if (dist(e, x, z) < -(e.t === EAVE ? 0.6 : 0) - pad) return false; return true; }

// clip a convex polygon [{x,z,l}] (l = label of the edge that starts at the vertex) by f(x,z) = A x + B z + D >= 0
function clip(P, A, B, D, lab) {
  const out = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], fa = A * a.x + B * a.z + D, fb = A * b.x + B * b.z + D, ia = fa >= -1e-6, ib = fb >= -1e-6;
    if (ia) { if (ib) out.push(a); else { out.push(a); const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, l: lab }); } } else if (ib) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, l: a.l }); } }
  // drop doubled points
  const r = []; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 2e-3) r.push(a); } return r;
}
// roof planes of one cell. returns { hull, faces:[{ e, poly }] }
export function roofFaces(r, C, over, verge) {
  const n = C.length; let P = [{ x: r.cx - 400, z: r.cz - 400, l: -1 }, { x: r.cx + 400, z: r.cz - 400, l: -1 }, { x: r.cx + 400, z: r.cz + 400, l: -1 }, { x: r.cx - 400, z: r.cz + 400, l: -1 }];
  const off = C.map((e) => e.t === EAVE ? over : e.t === GABLE ? verge : 0);
  for (let j = 0; j < n; j++) { const e = C[j]; P = clip(P, e.mx, e.mz, off[j] - e.x * e.mx - e.z * e.mz, j); if (P.length < 3) return { hull: [], faces: [], off }; }
  const pl = []; for (let j = 0; j < n; j++) if (C[j].t === EAVE || C[j].t === GUTTER) pl.push(j); const faces = [];
  if (!pl.length || r.pitch === 0) { faces.push({ e: 0, poly: P, flat: true }); return { hull: P, faces, off }; }
  for (const j of pl) { let Q = P; const a = C[j]; for (const k of pl) { if (k === j) continue; const b = C[k]; Q = clip(Q, b.mx - a.mx, b.mz - a.mz, -(b.x * b.mx + b.z * b.mz) + (a.x * a.mx + a.z * a.mz), 100 + k); if (Q.length < 3) break; } if (Q.length > 2) faces.push({ e: j, poly: Q }); }
  return { hull: P, faces, off };
}

// ---- growing typed buffers, positions as int16 steps of 1 cm around the tile centre
class Buf {
  constructor(attrs) { this.at = attrs; this.n = 0; this.cap = 4096; this.ix = new Uint32Array(8192); this.ni = 0; this.d = {}; for (const k in attrs) this.d[k] = new attrs[k][0](this.cap * attrs[k][1]); }
  room(m) { if (this.n + m > this.cap) { while (this.n + m > this.cap) this.cap *= 2; for (const k in this.at) { const o = this.d[k]; this.d[k] = new this.at[k][0](this.cap * this.at[k][1]); this.d[k].set(o); } } }
  idx(...a) { if (this.ni + a.length > this.ix.length) { const o = this.ix; this.ix = new Uint32Array(o.length * 2); this.ix.set(o); } for (const v of a) this.ix[this.ni++] = v; }
  done() { const o = { n: this.n, index: this.n < 65536 ? new Uint16Array(this.ix.subarray(0, this.ni)) : this.ix.slice(0, this.ni) }; for (const k in this.at) o[k] = this.d[k].slice(0, this.n * this.at[k][1]); return o; }
}
const F = Float32Array, U8 = Uint8Array, I16 = Int16Array;
export function newBatch(ox, oy, oz) {
  const pos = { position: [F, 3], normal: [Int8Array, 4], uv: [F, 2] };
  return { ox, oy, oz, roof: new Buf({ ...pos, aRoof: [U8, 4], aEdge: [F, 4] }), wall: new Buf({ ...pos, aWall: [F, 4], aStyle: [U8, 4] }), wood: new Buf({ ...pos, color: [U8, 4] }), facades: [], planes: [] };
}
function vert(B, b, x, y, z, nx, ny, nz, u, v) { const i = b.n++, d = b.d; d.position[i * 3] = x - B.ox; d.position[i * 3 + 1] = y - B.oy; d.position[i * 3 + 2] = z - B.oz; d.normal[i * 4] = Math.round(nx * 127); d.normal[i * 4 + 1] = Math.round(ny * 127); d.normal[i * 4 + 2] = Math.round(nz * 127); d.uv[i * 2] = u; d.uv[i * 2 + 1] = v; return i; }
// wall polygon: pts [{x,y,z,u,v}] in order, seen from outside counter clockwise
function wallPoly(B, pts, nx, nz, L, H, fl, near, seed, style, pal) {
  const b = B.wall, k = b.n; b.room(pts.length); for (const p of pts) { const i = vert(B, b, p.x, p.y, p.z, nx, p.ny || 0, nz, p.u, p.v); b.d.aWall[i * 4] = L; b.d.aWall[i * 4 + 1] = H; b.d.aWall[i * 4 + 2] = fl; b.d.aWall[i * 4 + 3] = near; b.d.aStyle[i * 4] = seed & 255; b.d.aStyle[i * 4 + 1] = seed >> 8 & 255; b.d.aStyle[i * 4 + 2] = style; b.d.aStyle[i * 4 + 3] = pal; }
  for (let i = 1; i < pts.length - 1; i++) b.idx(k, k + i, k + i + 1);
}
function woodPoly(B, pts, nx, ny, nz, t, ao) { const b = B.wood, k = b.n; b.room(pts.length); for (const p of pts) { const i = vert(B, b, p[0], p[1], p[2], nx, ny, nz, p[3], p[4]); b.d.color[i * 4] = b.d.color[i * 4 + 1] = b.d.color[i * 4 + 2] = Math.min(255, 127 * t); b.d.color[i * 4 + 3] = 255 * ao; } for (let i = 1; i < pts.length - 1; i++) b.idx(k, k + i, k + i + 1); }
// upright box with its own axes. faces: 4 sides (+ top), walls of style 0
function box(B, cx, cz, ax, az, hx, hz, y0, y1, seed, pal, top = true) {
  const c = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]].map(([a, b]) => [cx + ax * a - az * b, cz + az * a + ax * b]);
  for (let j = 0; j < 4; j++) { const a = c[j], b = c[(j + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = (b[0] - a[0]) / L, rz = (b[1] - a[1]) / L; wallPoly(B, [{ x: a[0], y: y0, z: a[1], u: 0, v: 0 }, { x: b[0], y: y0, z: b[1], u: L, v: 0 }, { x: b[0], y: y1, z: b[1], u: L, v: y1 - y0 }, { x: a[0], y: y1, z: a[1], u: 0, v: y1 - y0 }], -rz, rx, L, y1 - y0, 1, 0, seed, 0, pal); }
  if (top) { const w = c.map((p, i) => ({ x: p[0], y: y1, z: p[1], u: i % 3 ? 2 * hx : 0, v: i < 2 ? 0 : 2 * hz, ny: 1 })); wallPoly(B, w, 0, 0, 2 * hx, 1, 1, 0, seed, 0, pal); }
}

// one roof cell -> roof triangles. detail: 0 near (planes handed out, eave underside), 1 mid, 2 far
function roofCell(B, r, C, detail, over, verge) {
  const { hull, faces, off } = roofFaces(r, C, over, verge), y = r.y, k = Math.sqrt(1 + r.pitch * r.pitch), lo = r.seed & 255, hi = r.seed >> 8, age = 70 + Math.floor(rnd(r.seed, 31) * 185);
  for (const f of faces) {
    const e = C[f.e], P = f.poly, b = B.roof, base = b.n, ex = e.x + e.dx * e.L, ez = e.z + e.dz * e.L, o = f.flat ? 0 : off[f.e]; b.room(P.length);
    let ny = 1 / k, nx = -e.mx * r.pitch / k, nz = -e.mz * r.pitch / k; if (f.flat) { nx = nz = 0; ny = 1; } const uv = P.map((p) => [-((p.x - ex) * e.dx + (p.z - ez) * e.dz), f.flat ? dist(e, p.x, p.z) : (dist(e, p.x, p.z) + o) * k]);
    let um = 0; for (const w of uv) um += w[0]; um /= uv.length;
    const E = [null, null, null, null], n = P.length;                                    // ridge, hip left, hip right, verge: the longest border of each sort
    for (let i = 0; i < n; i++) { const l = P[i].l, a = uv[i], c = uv[(i + 1) % n], len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (len < 0.05) continue; let s = -1;
      if (l >= 100) { const q = C[l - 100]; s = q.mx * e.mx + q.mz * e.mz < -0.7 ? 0 : (a[0] + c[0]) / 2 < um ? 1 : 2; } else if (l >= 0 && l !== f.e && C[l].t === GABLE) s = 3; if (s >= 0 && (!E[s] || len > E[s][4])) E[s] = [a[0], a[1], (c[0] - a[0]) / len, (c[1] - a[1]) / len, len]; }
    for (let i = 0; i < n; i++) { const p = P[i], d = dist(e, p.x, p.z), v = vert(B, b, p.x, y + r.H + (f.flat ? 0 : r.pitch * d), p.z, nx, ny, nz, uv[i][0], uv[i][1]); b.d.aRoof[v * 4] = lo; b.d.aRoof[v * 4 + 1] = hi; b.d.aRoof[v * 4 + 2] = f.flat ? 5 : 0; b.d.aRoof[v * 4 + 3] = age;
      for (let s = 0; s < 4; s++) { const w = E[s]; b.d.aEdge[v * 4 + s] = w ? Math.min(60, Math.abs((uv[i][0] - w[0]) * w[3] - (uv[i][1] - w[1]) * w[2])) : 60; } }
    for (let i = 1; i < n - 1; i++) b.idx(base, base + i + 1, base + i);                    // counter clockwise from above: x right, z down flips the order
    if (B.wantPlanes && !f.flat && detail === 0) B.planes.push({ cx: r.cx, cz: r.cz, pts: P.map((p) => [p.x, y + r.H + r.pitch * dist(e, p.x, p.z), p.z]), uv, seed: r.seed, kind: 0, age: age / 255, eave: e.t === EAVE });
  }
  if (detail === 0 && r.pitch > 0) for (let i = 0; i < hull.length; i++) {                   // boards under the eaves and the edge board
    const l = hull[i].l, e = C[l]; if (l < 0 || !e || !(e.t === EAVE || e.t === GABLE)) continue; const a = hull[i], c = hull[(i + 1) % hull.length], th = 0.13, ha = y + r.H - th + (e.t === EAVE ? -r.pitch * over : cellHeight(r, C, a.x, a.z) - r.H), hc = y + r.H - th + (e.t === EAVE ? -r.pitch * over : cellHeight(r, C, c.x, c.z) - r.H);
    const o = off[l] + 0.02, ia = [a.x + e.mx * o, a.z + e.mz * o], ic = [c.x + e.mx * o, c.z + e.mz * o], len = Math.hypot(c.x - a.x, c.z - a.z), t = 0.55 + 0.5 * rnd(r.seed, 33); if (len < 0.05) continue;
    const up = e.t === EAVE ? r.pitch * o : 0; woodPoly(B, [[a.x, ha, a.z, 0, 0], [ia[0], ha + up, ia[1], 0, o], [ic[0], hc + up, ic[1], len, o], [c.x, hc, c.z, len, 0]].reverse(), e.mx * r.pitch / k, -1 / k, e.mz * r.pitch / k, t, 0.55);
    woodPoly(B, [[c.x, hc, c.z, 0, 0], [a.x, ha, a.z, len, 0], [a.x, ha + th, a.z, len, th], [c.x, hc + th, c.z, 0, th]], -e.mx, 0, -e.mz, t * 1.1, 0.95);
  }
}
// upright triangles and strips between the eaves level and the roof along gable, party and cut edges
function gables(B, r, C, detail) {
  if (r.pitch === 0) return; const n = C.length, pl = C.filter((e) => e.t === EAVE || e.t === GUTTER);
  for (let j = 0; j < n; j++) {
    const e = C[j]; if (e.t === EAVE || e.t === GUTTER || e.L < 0.4) continue; const at = (t) => { let h = 1e9; for (const q of pl) h = Math.min(h, r.pitch * dist(q, e.x + e.dx * t, e.z + e.dz * t)); return Math.max(0, h); };
    const T = [0, e.L]; for (let a = 0; a < pl.length; a++) for (let b = a + 1; b < pl.length; b++) { const f = (t) => dist(pl[a], e.x + e.dx * t, e.z + e.dz * t) - dist(pl[b], e.x + e.dx * t, e.z + e.dz * t), f0 = f(0), f1 = f(e.L); if (f0 * f1 < 0) T.push(e.L * f0 / (f0 - f1)); }
    T.sort((a, b) => b - a); const S = T.map((t) => [t, at(t)]); let mx = 0; for (const s of S) mx = Math.max(mx, s[1]); if (mx < (detail > 1 ? 0.7 : 0.12)) continue;
    const P = (t, h) => ({ x: e.x + e.dx * t, y: r.y + r.H + h, z: e.z + e.dz * t, u: e.L - t, v: r.H + h }), pts = [P(e.L, 0), P(0, 0)]; for (let i = S.length - 1; i >= 0; i--) if (S[i][1] > 0.01) pts.push(P(S[i][0], S[i][1])); if (pts.length < 3) continue;
    wallPoly(B, pts, -e.mx, -e.mz, e.L, r.H, r.F, 0, (r.seed + 977) & 65535, e.t === GABLE ? r.style : 0, r.pal);
  }
}
const mini = (r, cx, cz, ax, az, hx, hz, H, pitch, t = EAVE) => ({ ...r, cx, cz, H, pitch, flat: false, cells: [prep([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => ({ x: cx + ax * a - az * b, z: cz + az * a + ax * b, t })))] });

export function addBuilding(B, r, detail) {
  const kind = KINDS[r.kind], y = r.y, far = detail > 1, over = r.flat ? 0 : kind === 'tower' ? 0.45 : kind === 'palazzo' ? 1.15 + 0.5 * rnd(r.seed, 2) : kind === 'shed' || kind === 'barn' ? 0.35 : 0.5 + 0.45 * rnd(r.seed, 2), verge = 0.22;
  const par = r.flat ? 1.1 : 0;                                                        // parapet of a flat tower
  if (kind !== 'loggia') r.rings.forEach((R, k) => { const n = R.length; for (let j = 0; j < n; j++) {
    const a = R[j], b = R[(j + 1) % n], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 0.12) continue; const nx = dz / L, nz = -dx / L, top = r.H + par;
    if (a.nh === null) { const g0 = Math.min(a.g, b.g), h = r.H - g0, st = L > 1.7 ? r.style : 0, seed = (r.seed + j * 131 + k * 1009) & 65535, near = detail === 0 && B.wantFacades && st ? 1 : 0;
      wallPoly(B, [{ x: b.x, y: y + g0 - 0.8, z: b.z, u: 0, v: -0.8 }, { x: a.x, y: y + g0 - 0.8, z: a.z, u: L, v: -0.8 }, { x: a.x, y: y + top, z: a.z, u: L, v: top - g0 }, { x: b.x, y: y + top, z: b.z, u: 0, v: top - g0 }], nx, nz, L, h, r.F, near, seed, st, r.pal);
      if (near) B.facades.push({ cx: r.cx, cz: r.cz, over, slope: r.pitch, kind: r.kind, vi: B.wall.n - 4, x: b.x, y: y + g0, z: b.z, rx: -dx / L, rz: -dz / L, nx, nz, L, H: h, floors: r.F, seed, style: st, palette: r.pal });
    } else { const h0 = Math.max(a.nh - 0.6, -1); if (h0 < top - (far ? 1.6 : 0.15)) wallPoly(B, [{ x: b.x, y: y + h0, z: b.z, u: 0, v: h0 }, { x: a.x, y: y + h0, z: a.z, u: L, v: h0 }, { x: a.x, y: y + top, z: a.z, u: L, v: top }, { x: b.x, y: y + top, z: b.z, u: 0, v: top }], nx, nz, L, r.H, r.F, 0, (r.seed + j * 131) & 65535, 0, r.pal); }
    if (par && !far) wallPoly(B, [{ x: a.x, y: y + r.H - 0.1, z: a.z, u: 0, v: 0 }, { x: b.x, y: y + r.H - 0.1, z: b.z, u: L, v: 0 }, { x: b.x, y: y + top, z: b.z, u: L, v: par }, { x: a.x, y: y + top, z: a.z, u: 0, v: par }], -nx, -nz, L, par, 1, 0, r.seed, 0, r.pal);
  } });
  for (const C of r.cells) { roofCell(B, r, C, detail, over, verge); gables(B, r, C, detail); }
  let best = null, ba = 0; for (const C of r.cells) { let s = 0; for (let j = 1; j < C.length - 1; j++) s += Math.abs((C[j].x - C[0].x) * (C[j + 1].z - C[0].z) - (C[j + 1].x - C[0].x) * (C[j].z - C[0].z)); if (s > ba) { ba = s; best = C; } } ba /= 2;
  if (!best) return; let mx = 0, mz = 0; for (const p of best) { mx += p.x; mz += p.z; } mx /= best.length; mz /= best.length; let ax = 1, az = 0, al = 0; for (const e of best) if (e.L > al) { al = e.L; ax = e.dx; az = e.dz; }
  if (kind === 'loggia') { const c = r.cells[0]; for (const p of c) box(B, p.x + (mx - p.x) * 0.05, p.z + (mz - p.z) * 0.05, ax, az, 0.35, 0.35, y - 0.5, y + r.H, r.seed, 7, false); return; }
  const lived = kind === 'house' || kind === 'palazzo' || kind === 'farm' || kind === 'villa' || kind === 'convent';
  // altana: a small covered loggia riding on the roof
  const alt = (kind === 'house' && r.F > 2 && ba > 55 && rnd(r.seed, 41) < 0.075) || (kind === 'palazzo' && rnd(r.seed, 41) < 0.16);
  if (alt) { const hx = 1.9 + 1.3 * rnd(r.seed, 42), hz = 1.5 + 0.7 * rnd(r.seed, 43), ry = cellHeight(r, best, mx, mz), h0 = r.H - 0.2, top = ry + 2.35; box(B, mx, mz, ax, az, hx, hz, y + h0, y + ry + 0.75, r.seed, r.pal, true);
    if (far) box(B, mx, mz, ax, az, hx * 0.96, hz * 0.96, y + ry + 0.7, y + top, r.seed, 3, false);
    else { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]]) { const a1 = a * (hx - 0.17), b1 = b * (hz - 0.17); box(B, mx + ax * a1 - az * b1, mz + az * a1 + ax * b1, ax, az, 0.16, 0.16, y + ry + 0.7, y + top, r.seed, r.pal, false); } }
    const q = mini(r, mx, mz, ax, az, hx, hz, top, 0.34); roofCell(B, q, q.cells[0], detail, 0.5, 0); }
  // few chimneys, tall ones
  const nc = far || !lived ? 0 : (rnd(r.seed, 51) < 0.62 ? 1 : 0) + (ba > 90 && rnd(r.seed, 52) < 0.45 ? 1 : 0) + (kind === 'palazzo' ? 1 : 0);
  for (let i = 0; i < nc; i++) { const t = (rnd(r.seed, 53 + i) - 0.5) * al * 0.62, w = (rnd(r.seed, 57 + i) - 0.5) * 2.4, x = mx + ax * t - az * w, z = mz + az * t + ax * w; if (!inCell(best, x, z, -0.6)) continue; const ry = cellHeight(r, best, x, z), h = 1.1 + 1.1 * rnd(r.seed, 61 + i), s = 0.27 + 0.14 * rnd(r.seed, 65 + i);
    box(B, x, z, ax, az, s, s * 1.35, y + ry - 0.6, y + ry + h, r.seed, rnd(r.seed, 69 + i) < 0.4 ? 12 : r.pal, false); const q = mini(r, x, z, ax, az, s + 0.02, s * 1.35 + 0.02, ry + h + 0.18, 0.5); if (detail === 0) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(B, x + ax * a * s * 0.72 - az * b * s, z + az * a * s * 0.72 + ax * b * s, ax, az, 0.06, 0.06, y + ry + h - 0.02, y + ry + h + 0.2, r.seed, 12, false); } else q.H = ry + h; roofCell(B, q, q.cells[0], 1, 0.07, 0); }
}
export function buildBatch(recs, detail, ox, oy, oz, { drop, dropAt, facades = false, planes = false } = {}) {
  const B = newBatch(ox, oy, oz); B.wantFacades = facades; B.wantPlanes = planes; let n = 0;
  for (const r of recs) { if ((r.id && drop && drop.has(r.id)) || (dropAt && dropAt(r.cx, r.cz))) continue; addBuilding(B, r, detail); n++; }
  return { count: n, roof: B.roof.done(), wall: B.wall.done(), wood: B.wood.done(), facades: B.facades, planes: B.planes };
}
