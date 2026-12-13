// world/nave/util.js — small geometry + noise helpers shared by the NAVE zone modules (world space, auto-oriented faces).
import { V, rng } from '../kit.js';

export const TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rr = (R, a, b) => a + (b - a) * R();
export const pick = (R, arr) => arr[Math.min(arr.length - 1, Math.floor(R() * arr.length))];
export const gauss = (R) => (R() + R() + R() - 1.5) * 1.15;
export { rng };

// ---- value noise (2D) and fbm, deterministic
const h2 = (ix, iz, s) => { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export function vnoise(x, z, s = 1) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(h2(ix, iz, s), h2(ix + 1, iz, s), u), lerp(h2(ix, iz + 1, s), h2(ix + 1, iz + 1, s), u), v);
}
export function fbm(x, z, s = 1, oct = 3) { let a = 0, t = 0, amp = 1, f = 1; for (let o = 0; o < oct; o++) { a += amp * vnoise(x * f + o * 17.3, z * f - o * 9.1, s + o * 101); t += amp; amp *= 0.5; f *= 2.03; } return a / t; }
export const hash = (a, b = 0, c = 0) => h2(a * 7 + c * 131, b * 13 - c * 71, 99991);

// ---- faces
const { sub, cross, dot, norm } = V;
/** quad a,b,c,d (any winding), flipped if needed so it faces n */
export function qn(b, a, c, d, e, n, uv = null) {
  const f = cross(sub(c, a), sub(d, a));
  if (dot(f, n) >= 0) b.quad(a, c, d, e, uv); else b.quad(a, e, d, c, uv && [uv[0], uv[3], uv[2], uv[1]]);
}
export function polyN(b, pts, n) { const f = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); b.poly(dot(f, n) >= 0 ? pts : pts.slice().reverse()); }
export function triN(b, a, c, d, n) { const f = cross(sub(c, a), sub(d, a)); if (dot(f, n) >= 0) b.tri(a, c, d); else b.tri(a, d, c); }

/**
 * vertical prism over a CONVEX 2D outline pts [[x,z],...] from y0 to y1. o.skip: '+y' '-y' 's' (sides); o.top / o.side / o.bot materials;
 * o.topY(x,z) optional per-vertex top heights (tilted / broken tops).
 */
export function prism(b, pts, y0, y1, o = {}) {
  const skip = o.skip || '', base = b._mat, n = pts.length;
  let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= n; cz /= n;
  const ty = (p) => (o.topY ? o.topY(p[0], p[1]) : y1);
  if (!skip.includes('+y')) { if (o.top != null) b.mat(o.top); polyN(b, pts.map((p) => [p[0], ty(p), p[1]]), [0, 1, 0]); b.mat(base); }
  if (!skip.includes('-y')) { if (o.bot != null) b.mat(o.bot); polyN(b, pts.map((p) => [p[0], y0, p[1]]), [0, -1, 0]); b.mat(base); }
  if (!skip.includes('s')) {
    if (o.side != null) b.mat(o.side);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1];
      if (Math.hypot(ex, ez) < 1e-6) continue;
      let nn = [ez, 0, -ex]; if (nn[0] * ((p[0] + q[0]) / 2 - cx) + nn[2] * ((p[1] + q[1]) / 2 - cz) < 0) nn = [-ez, 0, ex];
      qn(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], ty(q), q[1]], [p[0], ty(p), p[1]], nn);
    }
    b.mat(base);
  }
  return b;
}
/** chamfered rectangle outline (c: chamfer size or per-corner [x0z0, x1z0, x1z1, x0z1]) */
export function chamferRect(x0, z0, x1, z1, c) {
  const k = Array.isArray(c) ? c : [c, c, c, c], out = [];
  const push = (p) => { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-6) out.push(p); };
  push([x0 + k[0], z0]); push([x1 - k[1], z0]); push([x1, z0 + k[1]]); push([x1, z1 - k[2]]); push([x1 - k[2], z1]); push([x0 + k[3], z1]); push([x0, z1 - k[3]]); push([x0, z0 + k[0]]);
  if (Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-6) out.pop();
  return out;
}
export const cbox = (b, x0, y0, z0, x1, y1, z1, c, o = {}) => prism(b, chamferRect(x0, z0, x1, z1, c), y0, y1, o);

/** split a convex polygon by the line through p with direction d → [left, right] (either may be null) */
export function splitPoly(pts, p, d) {
  const L = [], Rr = [], s = (q) => (q[0] - p[0]) * d[1] - (q[1] - p[1]) * d[0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length], sa = s(a), sc = s(c);
    if (sa >= 0) L.push(a); if (sa <= 0) Rr.push(a);
    if ((sa > 0 && sc < 0) || (sa < 0 && sc > 0)) { const t = sa / (sa - sc), q = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; L.push(q); Rr.push(q); }
  }
  return [L.length >= 3 ? L : null, Rr.length >= 3 ? Rr : null];
}
export const polyArea = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
export const centroid = (pts) => { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } return [x / pts.length, z / pts.length]; };
/** shrink a convex polygon towards its centroid by d metres (approx) */
export const shrink = (pts, d) => { const c = centroid(pts); return pts.map((p) => { const dx = p[0] - c[0], dz = p[1] - c[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dx / l * d, p[1] - dz / l * d]; }); };

/** a tilted slab piece: convex outline (world xz) extruded thickness t, its top surface lifted by lift and tilted by small angles (ax about x, az about z) around its centroid */
export function tiltedPiece(b, pts, yTop, t, ax = 0, az = 0, o = {}) {
  const c = centroid(pts);
  b.push().translate(c[0], yTop, c[1]).rotX(ax).rotZ(az);
  prism(b, pts.map((p) => [p[0] - c[0], p[1] - c[1]]), -t, 0, o);
  b.pop();
}

/** rusty rebar polyline from p along dir with a bend */
export function rebar(b, R, p, dir, L, r = 0.008, mat) {
  const pts = [p]; let d = norm(dir), q = p;
  const ax = norm(cross(d, [R() - 0.5, R() * 0.6 - 0.1, R() - 0.5])), bendAt = rr(R, 0.2, 0.6), bend = rr(R, 0.2, 1.3);
  for (let i = 1; i <= 5; i++) {
    if (i / 5 > bendAt) { const c = Math.cos(bend / 3), s = Math.sin(bend / 3); d = norm(V.add(V.add(V.mul(d, c), V.mul(cross(ax, d), s)), V.mul(ax, dot(ax, d) * (1 - c)))); }
    q = V.add(q, V.mul(d, L / 5)); pts.push(q);
  }
  if (mat != null) b.mat(mat);
  b.tube(pts, r, { segs: 4 });
}
