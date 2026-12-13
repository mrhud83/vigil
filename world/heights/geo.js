// world/heights/geo.js — shared numbers and small geometry helpers of the HEIGHTS zone.
import { V, rng } from '../kit.js';
import { MAT } from '../defs.js';
const { sub, add, mul, cross, dot, norm, len } = V;

// ---- the zone's own numbers (all derived from world/plan.js)
export const PZ = [-48, -40, -32, -24, -16, -8];          // arcade pier centres (z)
export const GY = 11.0, GS = 10.2, RW = 21.0;               // gallery floor, split plane, roof-walk floor
export const VS = 24, VC = 30;                              // vault spring / crown (intrados)
export const VR = (64 + 36) / 12, VCY = VC - VR;            // intrados circle: radius 8.333, centre y 21.667
export const VTH = Math.asin(8 / VR);                       // spring angle from vertical (73.7 deg)
export const VT = 1.0;                                      // vault shell thickness
export const ROOF = { ridge: 33.0, slope: 4.9 / 10.6, t: 0.45, eave: 11.0 };
export const roofTop = (x) => ROOF.ridge - ROOF.slope * Math.abs(x);
export const intrados = (x) => VCY + Math.sqrt(Math.max(0, VR * VR - x * x));
export const arcP = (th, r) => [r * Math.sin(th), VCY + r * Math.cos(th)];
export const CLER_TOP = (x) => roofTop(x) - ROOF.t + 0.06;  // the clerestory wall runs into the roof slab
export const SUN = norm([-0.0702, -0.293, 0.9975]);         // direction the light travels

// ---- orientation-safe faces: the winding is flipped if the face does not look along `want`
export function Q(b, a, c, d, e, want, uv = null) {
  const n = cross(sub(c, a), sub(d, a));
  if (dot(n, want) < 0) b.quad(a, e, d, c, uv && [uv[0], uv[3], uv[2], uv[1]]); else b.quad(a, c, d, e, uv);
}
export function T(b, a, c, d, want) {
  const n = cross(sub(c, a), sub(d, a));
  if (dot(n, want) < 0) b.tri(a, d, c); else b.tri(a, c, d);
}
export function P(b, pts, want) {
  const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  b.poly(dot(n, want) < 0 ? pts.slice().reverse() : pts);
}
// prism: planar convex polygon pts (3D) extruded by vector e; all faces outward
export function prism(b, pts, e, skipCaps = '') {
  const n = pts.length, c = mul(pts.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / n);
  if (!skipCaps.includes('a')) P(b, pts, mul(e, -1));
  if (!skipCaps.includes('b')) P(b, pts.map((p) => add(p, e)), e);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], m = mul(add(p, q), 0.5), out = sub(m, c);
    const en = norm(e), w = sub(out, mul(en, dot(out, en)));
    Q(b, p, q, add(q, e), add(p, e), w);
  }
}
// box from two corners in any order
export function bx(b, x0, y0, z0, x1, y1, z1, skip = '') { b.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), skip); }
// oriented box: centre c, half-axes u, v, w (vectors)
export function obox(b, c, u, v, w) {
  const p = (i, j, k) => add(add(add(c, mul(u, i)), mul(v, j)), mul(w, k));
  const F = [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], u], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], mul(u, -1)],
    [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1], v], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], mul(v, -1)],
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], w], [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1], mul(w, -1)]];
  for (const f of F) Q(b, p(...f[0]), p(...f[1]), p(...f[2]), p(...f[3]), f[4]);
}
// a bar between two points with a cross-section w (along side) x h (along up)
export function bar(b, p0, p1, w, h, up = [0, 1, 0]) {
  const d = sub(p1, p0), L = len(d), t = norm(d);
  let s = cross(t, up); if (len(s) < 1e-4) s = cross(t, [1, 0, 0]); s = norm(s); const u = norm(cross(s, t));
  obox(b, mul(add(p0, p1), 0.5), mul(t, L / 2), mul(u, h / 2), mul(s, w / 2));
}
// rusted rebar: a bent rod out of a broken face, drooping
export function rebar(b, p, dir, L, R, o = {}) {
  const pts = [p]; let q = p, d = norm(dir); const n = 4, droop = o.droop ?? 0.35;
  for (let i = 1; i <= n; i++) { d = norm(add(d, [(R() - 0.5) * 0.25, -droop * (i / n) * (0.5 + R()), (R() - 0.5) * 0.25])); q = add(q, mul(d, L / n)); pts.push(q); }
  b.push().mat(MAT.RUST_STEEL).tint(1, 0.95, 0.9).tube(pts, o.r ?? 0.011, { segs: 4 }); b.pop();
  return q;
}
export { rng, V };
// jagged edge teeth along a straight broken edge: chunks of slab hanging on past the break line.
//  a, c: ends of the break line (y = top of slab), out: horizontal unit vector into the void, t: slab thickness
export function teeth(b, a, c, out, t, R, o = {}) {
  const L = len(sub(c, a)), along = norm(sub(c, a)); let s = 0;
  while (s < L - 0.05) {
    const w = Math.min(L - s, 0.25 + R() * (o.w ?? 0.7)), dep = (o.d ?? 0.55) * R() * R() + 0.04, sag = R() < 0.25 ? R() * 0.12 : 0;
    if (R() > (o.gap ?? 0.15)) {
      const p0 = add(a, mul(along, s + w / 2)), tt = t * (0.55 + 0.45 * R());
      const cc = add(add(p0, mul(out, dep / 2 - 0.02)), [0, -tt / 2 - sag, 0]);
      obox(b, cc, mul(along, w / 2 * 0.96), [0, tt / 2, 0], mul(out, dep / 2 + 0.02));
      if (o.rebar && R() < o.rebar) {
        const k = 1 + Math.floor(R() * 2);
        for (let i = 0; i < k; i++) rebar(b, add(add(p0, mul(along, (R() - 0.5) * w * 0.8)), [0, -t * (0.2 + 0.6 * R()), 0]), add(out, [0, -0.2, 0]), 0.25 + R() * (o.rl ?? 0.9), R);
      }
    }
    s += w;
  }
}
