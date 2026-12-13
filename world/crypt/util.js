// world/crypt/util.js — geometry helpers for the CRYPT zone (solid boxes with holes, prisms, slab floors, noise,
// decimated scanned models). Pure functions over a kit.js Builder.
import { simplify } from '../../tools/simplify.mjs';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- noise ---------------------------------------------------------------------------------
const h2 = (ix, iz, s) => { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export function vnoise(x, z, s = 1) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(h2(ix, iz, s), h2(ix + 1, iz, s), u), lerp(h2(ix, iz + 1, s), h2(ix + 1, iz + 1, s), u), v);
}
export function fbm(x, z, s = 1, oct = 4) { let a = 0, f = 1, w = 0.5, t = 0; for (let o = 0; o < oct; o++) { a += w * vnoise(x * f + o * 13.1, z * f - o * 7.7, s + o * 31); t += w; f *= 2.03; w *= 0.5; } return a / t; }

// ---- solids --------------------------------------------------------------------------------
// box minus rectangular holes in plan (x,z). holes: [[x0,z0,x1,z1], ...]. Emits boxes covering the rest.
export function slabMinus(b, x0, z0, x1, z1, y0, y1, holes = [], skip = '') {
  const xs = new Set([x0, x1]);
  for (const h of holes) { if (h[0] > x0 && h[0] < x1) xs.add(h[0]); if (h[2] > x0 && h[2] < x1) xs.add(h[2]); }
  const X = [...xs].sort((a, c) => a - c);
  for (let i = 0; i < X.length - 1; i++) {
    const xa = X[i], xb = X[i + 1], xm = (xa + xb) / 2;
    const cut = holes.filter((h) => h[0] < xm && h[2] > xm).map((h) => [Math.max(z0, h[1]), Math.min(z1, h[3])]).filter((c) => c[1] > c[0]).sort((a, c) => a[0] - c[0]);
    let z = z0;
    for (const [ca, cb] of cut) { if (ca > z + 1e-4) b.box(xa, y0, z, xb, y1, ca, skip); z = Math.max(z, cb); }
    if (z1 > z + 1e-4) b.box(xa, y0, z, xb, y1, z1, skip);
  }
}
// wall along X (thickness z0..z1) from xa..xb, y0..y1, with rectangular openings [{a0,a1,y0,y1}] (a = x)
export function wallX(b, xa, xb, z0, z1, y0, y1, ops = []) { wallGen(b, 'x', xa, xb, z0, z1, y0, y1, ops); }
// wall along Z (thickness x0..x1) from za..zb, with openings (a = z)
export function wallZ(b, za, zb, x0, x1, y0, y1, ops = []) { wallGen(b, 'z', za, zb, x0, x1, y0, y1, ops); }
function wallGen(b, ax, a0, a1, t0, t1, y0, y1, ops) {
  const bx = (p0, p1, q0, q1) => { if (p1 - p0 < 1e-4 || q1 - q0 < 1e-4) return; ax === 'x' ? b.box(p0, q0, t0, p1, q1, t1) : b.box(t0, q0, p0, t1, q1, p1); };
  const O = ops.map((o) => ({ ...o, a0: Math.max(a0, o.a0), a1: Math.min(a1, o.a1) })).filter((o) => o.a1 > o.a0).sort((p, q) => p.a0 - q.a0);
  let a = a0;
  for (const o of O) {
    bx(a, o.a0, y0, y1);
    bx(o.a0, o.a1, y0, Math.max(y0, o.y0));
    bx(o.a0, o.a1, Math.min(y1, o.y1), y1);
    a = o.a1;
  }
  bx(a, a1, y0, y1);
}
// closed prism: 2D polygon (CCW in the (u,v) plane) extruded along an axis.
// axis 'x': poly points are [z, y], extruded x0..x1. axis 'z': points [x, y], extruded z0..z1. axis 'y': points [x, z], extruded y0..y1.
export function prism(b, axis, poly, a0, a1) {
  const P = (p, a) => (axis === 'x' ? [a, p[1], p[0]] : axis === 'z' ? [p[0], p[1], a] : [p[0], a, p[1]]);
  const n = poly.length;
  // orientation so that faces point out: compute signed area in the (u,v) plane
  let A = 0; for (let i = 0; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
  // handedness of (u, v, axis): x-axis: (z, y, x) is left-handed; z-axis: (x, y, z) right-handed; y-axis: (x, z, y) left-handed
  const rh = axis === 'z' ? 1 : -1, s = Math.sign(A) * rh;   // s > 0: CCW seen from +axis
  const cap0 = poly.map((p) => P(p, a0)), cap1 = poly.map((p) => P(p, a1));
  if (s > 0) { b.poly(cap1); b.poly(cap0.slice().reverse()); } else { b.poly(cap1.slice().reverse()); b.poly(cap0); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (s > 0) b.quad(cap0[i], cap0[j], cap1[j], cap1[i]); else b.quad(cap0[j], cap0[i], cap1[i], cap1[j]);
  }
}
// hexahedron from 8 corners: bottom ring p0..p3 (CCW seen from above), top ring p4..p7 above them
export function hexa(b, p) {
  b.quad(p[3], p[2], p[1], p[0]);   // bottom (facing down)
  b.quad(p[4], p[5], p[6], p[7]);   // top
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(p[i], p[j], p[j + 4], p[i + 4]); }
}
// thin chamfered box (bevelled edges by a 3-box cross) for small architectural trims
export function trim(b, x0, y0, z0, x1, y1, z1) { b.box(x0, y0, z0, x1, y1, z1); }

// ---- slab floor ----------------------------------------------------------------------------
// tiles of size s laid over [x0,x1]x[z0,z1] with joints; top at y. o: mat, tint [r,g,b], tj (tint jitter), hj (height jitter),
// tilt, missing (prob), skip(x,z)->bool (no tile), seed, t (thickness), joint, bed (material of the bed seen in gaps), sizeZ
export function tileFloor(b, R, x0, z0, x1, z1, y, o = {}) {
  const s = o.s ?? 1.2, sz = o.sizeZ ?? s, t = o.t ?? 0.08, j = o.joint ?? 0.012, tj = o.tj ?? 0.08, hj = o.hj ?? 0.006;
  const nx = Math.max(1, Math.round((x1 - x0) / s)), nz = Math.max(1, Math.round((z1 - z0) / sz)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  const tint = o.tint || [1, 1, 1];
  // bed under the joints: vertex-lit + NOTESS and dark (a big light-map chart that is almost all hidden would be filled by
  // dilation from whatever few texels are visible — sunlit ones included — and glow through every missing tile)
  b.push().flags(12).mat(o.bed ?? 8).tint(0.22, 0.2, 0.18).box(x0, y - t - 0.12, z0, x1, y - t * 0.6, z1, '-y').pop();
  b.push().flags(4).mat(o.mat ?? 3);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const off = o.stagger && (k % 2) ? dx / 2 : 0;
    let xa = x0 + i * dx + off + j / 2, xb = xa + dx - j; if (xb > x1) xb = x1 - j / 2; if (xa >= xb - 0.05) continue;
    const za = z0 + k * dz + j / 2, zb = za + dz - j, cx = (xa + xb) / 2, cz = (za + zb) / 2;
    if (o.skip && o.skip(cx, cz)) continue;
    if (o.missing && R() < (typeof o.missing === 'function' ? o.missing(cx, cz) : o.missing)) {   // the hole: its own small charted bottom of grit
      b.push().flags(0).mat(o.bed ?? 8).tint(0.62, 0.58, 0.52).box(xa - j / 2, y - t * 0.6, za - j / 2, xb + j / 2, y - t * 0.6 + 0.012, zb + j / 2, '-y').pop();
      continue;
    }
    const v = 1 + (R() - 0.5) * 2 * tj, dy = (R() - 0.5) * 2 * hj + (o.dy ? o.dy(cx, cz) : 0);
    b.tint(tint[0] * v, tint[1] * v, tint[2] * v);
    const tl = o.tilt ? o.tilt(cx, cz) : 0;
    if (tl) {   // heaved slab: a tilted hexahedron
      const a = R() * Math.PI * 2, gx = Math.cos(a) * tl, gz = Math.sin(a) * tl, Y = (x, z) => y + dy + (x - cx) * gx + (z - cz) * gz;
      hexa(b, [[xa, y - t, za], [xa, y - t, zb], [xb, y - t, zb], [xb, y - t, za], [xa, Y(xa, za), za], [xa, Y(xa, zb), zb], [xb, Y(xb, zb), zb], [xb, Y(xb, za), za]]);
    } else b.box(xa, y - t, za, xb, y + dy, zb, '-y');
  }
  b.pop();
}

// ---- decimated scanned models ----------------------------------------------------------------
const DEC = new Map();
// a piece-like object usable with models.place / fracture / erode, simplified to about `target` triangles
export function decimated(M, id, target) {
  const key = id + ':' + target;
  if (DEC.has(key)) return DEC.get(key);
  const e = M.info(id);
  // load the original through a zero-effect erode? models exposes no loader: decode the file ourselves via fracture-free path
  const src = M.erode(id, { spots: [] });   // clone of the model as a piece (no spots → unchanged)
  const m = src.mesh, nt = m.idx.length / 3;
  let out = src;
  if (nt > target) {
    const s = simplify({ pos: m.pos, nrm: m.nrm, uv: m.uv, idx: m.idx, tmat: m.tslot }, target, { borderWeight: 10, seamWeight: 3 });
    const mesh = { pos: s.pos, nrm: s.nrm, uv: s.uv, idx: s.idx, tslot: s.tmat };
    out = { ...src, mesh, tris: s.idx.length / 3 };
  }
  DEC.set(key, out);
  return out;
}
