// world/props.js — set dressing for "Hollow Sun": collapse, ring, lamps, braziers, banners, camp,
// scaffold, vegetation, decals, misc. Pure code, deterministic (rng only). Metres, Y up.
import { GROUP, FLAG, rng, V } from './kit.js';
import { MAT, DECAL, DECAL_ATLAS, L, groundY, SUN_DIR } from './defs.js';
import { CUTOUT_ATLAS } from './cutout-layout.js';
import { DECALS } from './decals.js';
import { G, cellGone } from './hall.js';
import { P } from './plan.js';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rr = (R, a, b) => a + (b - a) * R();
const pick = (R, arr) => arr[Math.min(arr.length - 1, Math.floor(R() * arr.length))];
const gauss = (R) => (R() + R() + R() + R() - 2) * 1.6;
const PX = (i) => -27 + 6 * i;              // pier centre x
const SLOT_X = (i) => -28.5 + 3 * i;        // slot centre x, i = 0..19
const FIN_X = (i) => -30 + 3 * i;

export const STAT = {};
const count = (k, n = 1) => { STAT[k] = (STAT[k] || 0) + n; };

// ---------------------------------------------------------------- state / noise
let BASEF = 0;   // flags OR-ed into every st() (NOTESS for parts of small props)
function st(b, o = {}) {
  b.mat(o.mat ?? 0).tint(...(o.tint || [1, 1, 1])).group(o.group ?? GROUP.OPAQUE).flags((o.flags ?? 0) | BASEF).uvLocal(!!o.local).uvScale(o.uvs ?? 1);
  return b;
}
const hash2 = (ix, iz, s) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function vn(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(ix, iz, seed), hash2(ix + 1, iz, seed), u), lerp(hash2(ix, iz + 1, seed), hash2(ix + 1, iz + 1, seed), u), v);
}
function fbm(seed, oct = 3) {
  return (x, z) => { let s = 0, a = 1, f = 1, t = 0; for (let o = 0; o < oct; o++) { s += a * vn(x * f + o * 17.3, z * f - o * 9.1, seed + o); t += a; a *= 0.5; f *= 2.03; } return s / t; };
}


// ---------------------------------------------------------------- walkable surface model (floor + rubble)
const nM2 = fbm(57, 3);
export const M2 = { x: 7.0, z: 1.7, rx: 2.9, rz: 1.65 };
const mh = (M, amp, nz) => (x, z) => {
  const dx = (x - M.x) / M.rx, dz = (z - M.z) / M.rz, r2 = dx * dx + dz * dz;
  if (r2 >= 1) return 0;
  return amp * Math.pow(1 - r2, 0.7) * (0.55 + 0.9 * nz(x * 0.8, z * 0.8));
};
const h2 = mh(M2, 1.2, nM2);
const gmx = (x, z) => Math.max(groundY(x, z), groundY(x + 0.12, z), groundY(x - 0.12, z), groundY(x, z + 0.12), groundY(x, z - 0.12));
const mY = (h, x, z) => { const v = h(x, z); return v > 0 ? gmx(x, z) - 0.02 + v : -1e9; };
let EXTRA = [];   // extra walkable surfaces (rubble piles from the dressing library)
/** walkable/rest surface of the nave floor including the rubble */
export function surfY(x, z) { let y = Math.max(groundY(x, z), mY(h2, x, z)); for (const f of EXTRA) y = Math.max(y, f(x, z)); return y; }
const gnd = (x, z) => groundY(x, z);

// ---------------------------------------------------------------- generic geometry helpers
const FACES = [
  [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
];
/** 8-corner hexahedron. C[i][j][k] = point; faces in box() order (+x -x +y -y +z -z). mats: per-face mat ids. */
function hexbox(b, C, mats) {
  for (let f = 0; f < 6; f++) {
    if (mats && mats[f] != null) b.mat(mats[f]);
    const q = FACES[f].map(([i, j, k]) => C[i][j][k]);
    b.quad(q[0], q[1], q[2], q[3]);
  }
}
/** oriented box between p0 and p1 (long axis), width w (side), height h (up-ish). */
function obox(b, p0, p1, w, h, up = [0, 1, 0], mats) {
  const d = V.norm(V.sub(p1, p0));
  let s = V.cross(d, up); if (V.len(s) < 1e-4) s = V.cross(d, [1, 0, 0]);
  s = V.norm(s); const u = V.cross(s, d);
  const C = [[[], []], [[], []]];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    C[i][j][k] = V.add(V.add(i ? p1 : p0, V.mul(u, (j ? 0.5 : -0.5) * h)), V.mul(s, (k ? 0.5 : -0.5) * w));
  }
  hexbox(b, C, mats);
}
/** tube without tessellation (thin things never need it) */
/** Tube along a polyline with smooth normals and OUTWARD-facing winding (kit.tube() emits its quads inside-out), never tessellated. r: number or fn(t). */
function tubeN(b, pts, r, o = {}) {
  const segs = o.segs || 6, n = pts.length, rings = [];
  let prevT = null, nrm0 = null, vlen = 0;
  for (let i = 0; i < n; i++) {
    const t = V.norm(V.sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]));
    if (!nrm0) { const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; nrm0 = V.norm(V.cross(V.cross(t, up), t)); }
    else {
      const ax = V.cross(prevT, t), sn = V.len(ax);
      if (sn > 1e-6) { const a = Math.asin(Math.min(1, sn)), k = V.norm(ax), c = Math.cos(a), s2 = Math.sin(a); nrm0 = V.norm(V.add(V.add(V.mul(nrm0, c), V.mul(V.cross(k, nrm0), s2)), V.mul(k, V.dot(k, nrm0) * (1 - c)))); }
      nrm0 = V.norm(V.sub(nrm0, V.mul(t, V.dot(nrm0, t))));
    }
    const bin = V.cross(t, nrm0), rr0 = typeof r === "function" ? r(i / (n - 1)) : r, ring = [];
    if (i > 0) vlen += V.len(V.sub(pts[i], pts[i - 1]));
    for (let j = 0; j <= segs; j++) { const a = (j / segs) * TAU, d = V.add(V.mul(nrm0, Math.cos(a)), V.mul(bin, Math.sin(a))); ring.push({ p: V.add(pts[i], V.mul(d, rr0)), n: d, t: [a * rr0, vlen] }); }
    rings.push(ring); prevT = t;
  }
  b.push(); b.flags(b._flags | FLAG.NOTESS);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) {
    const a = rings[i][j], bb = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j];
    b.quad(a.p, bb.p, c.p, d.p, [a.t, bb.t, c.t, d.t], [a.n, bb.n, c.n, d.n]);
  }
  b.pop();
}
function thin(b, fn) { b.push(); b.flags(b._flags | FLAG.NOTESS); fn(); b.pop(); }
function rod(b, p0, p1, r, segs = 6) { tubeN(b, [p0, p1], r, { segs }); }

/** parametric surface fn(s,t)->[x,y,z] s,t in 0..1. Front normal = du x dv (flip: dv x du). */
function psurf(b, nu, nv, fn, o = {}) {
  const e = 1e-3, sg = o.flip ? -1 : 1, g = [];
  for (let i = 0; i <= nu; i++) {
    const row = []; g.push(row);
    for (let j = 0; j <= nv; j++) {
      const s = i / nu, t = j / nv, p = fn(s, t);
      const s0 = o.wrap ? s - e : Math.max(0, s - e), s1 = o.wrap ? s + e : Math.min(1, s + e), t0 = o.wrap ? t - e : Math.max(0, t - e), t1 = o.wrap ? t + e : Math.min(1, t + e);
      const du = V.sub(fn(s1, t), fn(s0, t)), dv = V.sub(fn(s, t1), fn(s, t0));
      row.push({ p, n: V.mul(V.norm(V.cross(du, dv)), sg) });
    }
  }
  for (let j = 0; j < nv; j++) {
    if (o.tintFn) b.tint(...o.tintFn((j + 0.5) / nv));
    for (let i = 0; i < nu; i++) {
      const A = g[i][j], B = g[i + 1][j], C = g[i + 1][j + 1], D = g[i][j + 1];
      if (!o.flip) b.quad(A.p, B.p, C.p, D.p, null, [A.n, B.n, C.n, D.n]); else b.quad(A.p, D.p, C.p, B.p, null, [A.n, D.n, C.n, B.n]);
      if (o.two) {
        const m = (n) => V.mul(n, -1);
        if (!o.flip) b.quad(A.p, D.p, C.p, B.p, null, [m(A.n), m(D.n), m(C.n), m(B.n)]); else b.quad(A.p, B.p, C.p, D.p, null, [m(A.n), m(B.n), m(C.n), m(D.n)]);
      }
    }
  }
}
/** height field restricted to cells where keep(x,z) is true at any corner. Smooth normals, up-facing. */
function hfield(b, x0, z0, x1, z1, nx, nz, fn, keep) {
  const P = [], N = [], e = 0.03;
  for (let i = 0; i <= nx; i++) { P.push([]); N.push([]); for (let k = 0; k <= nz; k++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * k / nz;
    P[i].push([x, fn(x, z), z]); N[i].push(V.norm([fn(x - e, z) - fn(x + e, z), 2 * e, fn(x, z - e) - fn(x, z + e)]));
  } }
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const a = P[i][k], bb = P[i][k + 1], c = P[i + 1][k + 1], d = P[i + 1][k];
    if (keep && !(keep(a[0], a[2]) || keep(bb[0], bb[2]) || keep(c[0], c[2]) || keep(d[0], d[2]))) continue;
    b.quad(a, bb, c, d, null, [N[i][k], N[i][k + 1], N[i + 1][k + 1], N[i + 1][k]]);
  }
}
/** pose: pushes a transform (caller pops) so the object rests on surf(). az = world azimuth the plane rises toward. */
function pose(b, o, pts, surf = surfY) {
  b.push();
  b.translate(o.x, o.y ?? 0, o.z); b.rotY(-(o.az ?? 0)); b.rotZ(o.tilt ?? 0); b.rotY(o.spin ?? 0);
  let need = -1e9;
  for (const p of pts) { const w = b.xf(p); need = Math.max(need, surf(w[0], w[2]) - w[1]); }
  b.m[10] += need - (o.sink ?? 0.02);
  if (o.leanZ != null) { let mz = -1e9; for (const p of pts) mz = Math.max(mz, b.xf(p)[2]); b.m[11] += o.leanZ - mz; }
}

// ---------------------------------------------------------------- rebar, chunks, pebbles
/** one bent rebar from (x,y,z) heading dir for len metres, bending sideways by o.bend */
export function rebar(b, x, y, z, dir, len, o = {}) {
  const R = rng(o.seed ?? 1), d = V.norm(dir);
  const s1 = V.norm(V.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), s2 = V.cross(d, s1);
  const a = R() * TAU, bd = V.add(V.mul(s1, Math.cos(a)), V.mul(s2, Math.sin(a)));
  const bend = o.bend ?? rr(R, 0.1, 0.5), r = o.r ?? rr(R, 0.012, 0.02), n = 8, pts = [];
  for (let k = 0; k <= n; k++) { const t = k / n, bb = bend * t * t; pts.push([x + d[0] * len * t + bd[0] * bb, y + d[1] * len * t + bd[1] * bb, z + d[2] * len * t + bd[2] * bb]); }
  b.push(); st(b, { mat: MAT.RUST_STEEL, tint: [0.75 + 0.5 * R(), 0.7 + 0.4 * R(), 0.65 + 0.3 * R()] });
  tubeN(b, pts, r, { segs: 5 }); b.pop(); count('rebar');
}
/** lumpy concrete/rubble chunk, centre (x,y,z), radius r */
export function chunk(b, x, y, z, r, seed = 1, o = {}) {
  const R = rng(seed * 7919 + 13);
  b.push(); st(b, { mat: o.mat ?? (R() < 0.6 ? MAT.CONCRETE_ROUGH : MAT.RUBBLE), tint: o.tint || [0.8 + 0.3 * R(), 0.8 + 0.3 * R(), 0.8 + 0.3 * R()], local: true });
  b.translate(x, y, z); b.rotY(R() * TAU); b.rotX((R() - 0.5) * 1.2); b.rotZ((R() - 0.5) * 1.2);
  b.blob(0, 0, 0, r * rr(R, 0.8, 1.3), r * rr(R, 0.5, 0.9), r * rr(R, 0.7, 1.2), { segs: o.segs || (r > 0.15 ? 8 : 6), jitter: o.jitter ?? 0.28, seed: seed + 3 });
  b.pop(); count('chunks');
}
function pebble(b, R, x, z, surf = surfY) {
  const r = rr(R, 0.02, 0.08);
  b.push(); st(b, { mat: R() < 0.5 ? MAT.CONCRETE_ROUGH : MAT.RUBBLE, tint: [0.7 + 0.5 * R(), 0.7 + 0.5 * R(), 0.7 + 0.5 * R()], local: true });
  b.translate(x, surf(x, z) + r * 0.25, z); b.rotY(R() * TAU);
  b.blob(0, 0, 0, r * rr(R, 0.9, 1.5), r * rr(R, 0.35, 0.6), r * rr(R, 0.8, 1.3), { segs: 5, jitter: 0.3, seed: (R() * 1e6) | 0 });
  b.pop(); count('pebbles');
}

// ---------------------------------------------------------------- broken slabs / beams
/** box with jagged fracture at one/both ends. centred at origin. o.breakPlus / o.breakMinus */
export function brokenBox(b, sx, sy, sz, seed = 1, o = {}) {
  const R = rng(seed), C = [[[], []], [[], []]];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    let x = (i ? 0.5 : -0.5) * sx, y = (j ? 0.5 : -0.5) * sy, z = (k ? 0.5 : -0.5) * sz;
    if ((i && o.breakPlus) || (!i && o.breakMinus)) {
      const sgn = i ? -1 : 1;
      x += sgn * ((j ? 0.35 : 0.05) * R() * 0.7 + R() * 0.15); y += (R() - 0.5) * 0.14; z += (R() - 0.5) * 0.14;
    }
    C[i][j][k] = [x, y, z];
  }
  const S = MAT.CONCRETE_SMOOTH, Ro = MAT.CONCRETE_ROUGH;
  hexbox(b, C, [o.breakPlus ? Ro : S, o.breakMinus ? Ro : S, o.topMat ?? S, Ro, o.sideMat ?? MAT.CONCRETE_BOARD, o.sideMat ?? MAT.CONCRETE_BOARD]);
}
/** big fallen coffer slab: irregular jagged polygon prism, top smooth / sides+bottom rough.
 *  (x,z) centre; y ignored (rests on surf). o: rx rz th tilt az spin seed rebars leanZ collide */
export function slab(b, x, y, z, ry, o = {}) {
  const O = Object.assign({ rx: 1.6, rz: 1.3, th: 0.35, tilt: 0.4, az: 0, spin: ry || 0, seed: 1, n: 16, rebars: 5, collide: true, surf: surfY }, o);
  const R = rng(O.seed), n = O.n, p = 3.2, rim = [], tops = [], bots = [], th = O.th;
  for (let i = 0; i < n; i++) {
    const a = TAU * (i + 0.5 * (R() - 0.5)) / n, k = Math.pow(Math.pow(Math.abs(Math.cos(a)), p) + Math.pow(Math.abs(Math.sin(a)), p), -1 / p);
    const jag = (i & 1) ? 0.84 + 0.1 * R() : 0.97 + 0.06 * R();
    rim.push([Math.cos(a) * O.rx * k * jag, Math.sin(a) * O.rz * k * jag]); tops.push(th / 2 - R() * 0.09); bots.push(-th / 2 + R() * 0.07);
  }
  const Pt = (i, yy) => [rim[i][0], yy, rim[i][1]], pts = [];
  for (let i = 0; i < n; i++) { pts.push(Pt(i, tops[i]), Pt(i, bots[i])); }
  pose(b, { x, z, az: O.az, tilt: O.tilt, spin: O.spin, leanZ: O.leanZ }, pts, O.surf);
  b.uvLocal(true);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.mat(MAT.CONCRETE_SMOOTH).tint(1, 1, 1); b.tri([0, th / 2, 0], Pt(j, tops[j]), Pt(i, tops[i]));
    b.mat(MAT.CONCRETE_ROUGH).tint(0.9, 0.9, 0.9); b.tri([0, -th / 2, 0], Pt(i, bots[i]), Pt(j, bots[j]));
    b.quad(Pt(i, bots[i]), Pt(i, tops[i]), Pt(j, tops[j]), Pt(j, bots[j]));
  }
  for (let m = 0; m < O.rebars; m++) {
    const i = Math.floor(R() * n), q = rim[i], l = Math.hypot(q[0], q[1]) || 1, up = rr(R, -0.2, 0.5);
    rebar(b, q[0] * 0.8, rr(R, -th * 0.2, th * 0.3), q[1] * 0.8, [q[0] / l, up, q[1] / l], rr(R, 0.5, 1.2), { seed: O.seed * 31 + m });
  }
  if (O.collide) b.collide(-O.rx * 0.72, -th / 2, -O.rz * 0.72, O.rx * 0.72, th / 2, O.rz * 0.72);
  b.pop(); count('slabs');
}
/** one half of the cracked fallen beam (1.0 w x 1.2 h x len), broken at the +x or -x end */
export function beamPiece(b, x, z, az, tilt, len, seed, brk = 'plus') {
  const pts = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) pts.push([i * len / 2, j * 0.6, k * 0.5]);
  pose(b, { x, z, az, tilt, spin: 0 }, pts, surfY);
  b.uvLocal(true);
  brokenBox(b, len, 1.2, 1.0, seed, { breakPlus: brk === 'plus', breakMinus: brk === 'minus' });
  const R = rng(seed + 5), sg = brk === 'plus' ? 1 : -1;
  for (let m = 0; m < 6; m++) rebar(b, sg * (len / 2 - 0.15), rr(R, -0.45, 0.45), rr(R, -0.38, 0.38), [sg, rr(R, -0.3, 0.4), rr(R, -0.3, 0.3)], rr(R, 0.4, 1.0), { seed: seed * 17 + m, r: 0.02 });
  b.collide(-len / 2 * 0.92, -0.55, -0.45, len / 2 * 0.92, 0.55, 0.45);
  b.pop(); count('beams');
}

// ---------------------------------------------------------------- cards (cutout / decal)
function cardFrame(n, upHint, roll = 0) {
  n = V.norm(n);
  let u = V.sub(upHint, V.mul(n, V.dot(upHint, n)));
  if (V.len(u) < 1e-3) u = V.sub([1, 0, 0], V.mul(n, n[0]));
  u = V.norm(u); let r = V.cross(u, n);
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const r2 = V.add(V.mul(r, c), V.mul(u, s)), u2 = V.add(V.mul(u, -s), V.mul(r, c)); r = r2; u = u2; }
  return [r, u];   // r x u = n  (visible face normal of b.card)
}
const cutState = (b, t = [1, 1, 1]) => st(b, { group: GROUP.CUTOUT, mat: 0, flags: FLAG.FOLIAGE, tint: t });
/** cutout card: name in CUTOUT_ATLAS, centre c, facing n, height h (width from atlas aspect). Two-sided. */
function cut(b, name, c, n, h, o = {}) {
  const A = CUTOUT_ATLAS[name], asp = A.w / A.h, [r, u] = cardFrame(n, o.up || [0, 1, 0], o.roll || 0);
  b.card(A.uv, c, V.mul(r, h * asp / 2), V.mul(u, h / 2), true); count('cards');
}
/** decal card 8 mm off the surface; n = outward surface normal; up = direction of the image top */
function decal(b, name, c, n, up, w, h, kind = DECAL.PAINT) {
  const [r, u] = cardFrame(n, up, 0), nn = V.norm(n);
  b.push(); st(b, { group: GROUP.DECAL, mat: kind, flags: FLAG.NOCAST });
  b.card(DECAL_ATLAS[name].uv, V.add(c, V.mul(nn, 0.008)), V.mul(r, w / 2), V.mul(u, h / 2), false); b.pop(); count('decals');
}

// ---------------------------------------------------------------- 2. the ring
/** monumental bronze ring hung from two surviving cables. Works in the local frame at (x,y,z) (ry should be 0 for world-space coil target). */
export function hangingRing(b, x, y, z, ry = 0, o = {}) {
  const Rr = o.R ?? 3.2, tr = o.tube ?? 0.22, th = o.tilt ?? (50 * PI / 180), ceil = (o.ceilY ?? 14.8) - y, R = rng(2002);
  b.push(); b.translate(x, y, z); b.rotY(ry);
  b.push(); st(b, { mat: MAT.BRONZE }); b.rotZ(th);
  psurf(b, 64, 12, (s, t) => {
    const u = s * TAU, v = t * TAU, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
    return [(Rr + tr * cv) * cu, tr * sv, (Rr + tr * cv) * su];
  }, { flip: true, wrap: true });
  b.pop();
  const att = (a) => [Rr * Math.cos(a) * Math.cos(th), Rr * Math.cos(a) * Math.sin(th), Rr * Math.sin(a)];
  const steel = () => st(b, { mat: MAT.RUST_STEEL, tint: [1.5, 1.5, 1.55] });
  const A0 = att(0), A1 = att(PI / 2), cr = 0.016;
  steel();
  rod(b, A0, [A0[0] - 0.5, ceil, 0.2], cr, 5); rod(b, A1, [0.8, ceil, 1.5], cr, 5);
  for (const A of [A0, A1]) { st(b, { mat: MAT.BRONZE }); b.blob(A[0], A[1], A[2], 0.1, 0.1, 0.1, { segs: 6, jitter: 0.08, seed: 4, flat: false }); steel(); }
  // snapped cable 1: long, trails to the basin steps and coils there
  const tgt = o.coilWorld || [-8.4, -0.3, -3.72], C = [tgt[0] - x, tgt[1] - y, tgt[2] - z], an = [-1.6, ceil, -1.6], pts = [];
  for (let k = 0; k <= 26; k++) { const t = k / 26; pts.push([an[0] + (C[0] - an[0]) * t * t - 0.12 * Math.sin(t * 9), an[1] + (C[1] - an[1]) * t, an[2] + (C[2] - an[2]) * Math.pow(t, 1.8) + 0.1 * Math.sin(t * 7)]); }
  for (let k = 1; k <= 48; k++) { const a = k / 48 * 3 * TAU, f = 1 - k / 48 * 0.25; pts.push([C[0] + Math.cos(a) * 0.46 * f, C[1] + 0.025 + k * 0.0008, C[2] + Math.sin(a) * 0.17 * f]); }
  tubeN(b, pts, cr, { segs: 5 });
  // snapped cable 2: dangles, frayed
  const an2 = [-0.9, ceil, 1.6], e2 = [-1.0, 4.1, 1.95], p2 = [];
  for (let k = 0; k <= 16; k++) { const t = k / 16; p2.push([an2[0] + (e2[0] - an2[0]) * t + 0.15 * Math.sin(t * 5), an2[1] + (e2[1] - an2[1]) * t, an2[2] + (e2[2] - an2[2]) * t]); }
  tubeN(b, p2, cr, { segs: 5 });
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + R(); tubeN(b, [e2, [e2[0] + Math.cos(a) * 0.15, e2[1] - 0.2, e2[2] + Math.sin(a) * 0.15], [e2[0] + Math.cos(a) * 0.3, e2[1] - 0.38, e2[2] + Math.sin(a) * 0.3]], 0.006, { segs: 4 }); }
  b.pop(); count('ring');
}

// ---------------------------------------------------------------- 3. pendant lamps
const SHADE = [[0.32, 0], [0.35, 0], [0.35, 0.8], [0.04, 0.8], [0.04, 0.72], [0.32, 0.72], [0.32, 0]];
/** lamp shade only (origin = centre of lip, axis +Y) */
function shade(b, o = {}) { st(b, { mat: MAT.RUST_STEEL, tint: [0.42, 0.4, 0.38], local: true }); b.lathe(SHADE, { segs: 14 }); st(b, { mat: MAT.BLACK, local: true }); b.cyl(0, 0.3, 0, 0.05, 0.42, { segs: 6, r2: 0.03 }); }
/** pendant lamp; (x,y,z) = attachment point on the beam underside. o.kind: 'ok' | 'stub' | 'askew' */
export function pendantLamp(b, x, y, z, ry = 0, o = {}) {
  const kind = o.kind || 'ok', rod0 = o.rod ?? 5;
  b.push(); b.translate(x, y, z); b.rotY(ry); st(b, { mat: MAT.RUST_STEEL, tint: [0.42, 0.4, 0.38], local: true });
  b.cyl(0, -0.05, 0, 0.11, 0.05, { segs: 8 });
  if (kind === 'stub') { b.cyl(0, -0.65, 0, 0.012, 0.6, { segs: 5, caps: false }); }
  else if (kind === 'askew') {
    thin(b, () => b.cyl(0, -1.2, 0, 0.012, 1.15, { segs: 5, caps: false }));
    const e = [0.9, -rod0, 0.25]; tubeN(b, [[0, -1.2, 0], [0.25, -2.4, 0.05], [0.6, -3.7, 0.15], e], 0.008, { segs: 4 });
    b.push(); b.translate(e[0], e[1], e[2]); b.rotZ(-0.62); b.rotX(0.2); b.translate(0, -0.8, 0); shade(b); b.pop();
  } else { thin(b, () => b.cyl(0, -rod0, 0, 0.012, rod0, { segs: 5, caps: false })); b.push(); b.translate(0, -rod0 - 0.8, 0); shade(b); b.pop(); }
  b.pop(); count('lamps');
}
/** lamp shade lying dented on the floor/rubble */
export function fallenLamp(b, x, z, az, o = {}) {
  const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; pts.push([Math.cos(a) * 0.35, -0.4, Math.sin(a) * 0.28], [Math.cos(a) * 0.35, 0.4, Math.sin(a) * 0.28]); }
  pose(b, { x, z, az, tilt: o.tilt ?? 1.45, spin: 0, sink: 0.03 }, pts, surfY);
  b.translate(0, -0.4, 0); b.scale(1, 1, 0.8); b.rotX(0.07); shade(b);
  thin(b, () => b.cyl(0, 0.8, 0, 0.012, 0.35, { segs: 5, caps: false }));
  b.pop(); count('lamps');
}
function buildLamps(b) {
  const missing = new Set(['-27|-5.5', '-15|-5.5', '9|-5.5', '18|5.5', '-12|5.5']);
  let fall = 0;
  for (const zr of [-5.5, 5.5]) for (let i = 0; i < 10; i++) {
    const x = zr < 0 ? PX(i) : PX(i) - 3; if (x > 27.5 || x < -27.5) continue;
    if (zr > 0 && x > 2 && x < 11.5) continue;                                 // ceiling gone under the breach
    const key = x + '|' + zr;
    if (missing.has(key)) pendantLamp(b, x, 14.8, zr, 0, { kind: 'stub' });
    else if (key === '-6|5.5') pendantLamp(b, x, 14.8, zr, 0.4, { kind: 'askew' });
    else pendantLamp(b, x, 14.8, zr, rr(rng(i * 7 + 3), 0, 1), { kind: 'ok' });
  }
  fallenLamp(b, -14.2, -5.0, 0.8); fallenLamp(b, 4.4, 6.9, 2.4, { tilt: 1.3 }); fall = 2; return fall;
}

// ---------------------------------------------------------------- 4. braziers
const BOWL = [[0, 0], [0.12, 0.01], [0.28, 0.06], [0.43, 0.16], [0.52, 0.27], [0.55, 0.34], [0.53, 0.35], [0.5, 0.32], [0.4, 0.2], [0.27, 0.11], [0.12, 0.07], [0, 0.06]];
function bowl(b, seg = 18) { st(b, { mat: MAT.BRONZE, local: true }); b.lathe(BOWL, { segs: seg }); }
/** bronze bowl brazier. o.kind 'drum'|'tripod'; o.toppled; o.ashes */
export function brazier(b, x, y, z, ry = 0, o = {}) {
  const R = rng(o.seed ?? 5), drum = (o.kind || 'drum') === 'drum';
  const stand = () => {
    if (drum) { st(b, { mat: MAT.CONCRETE_SMOOTH, tint: [0.9, 0.88, 0.85], local: true }); b.cyl(0, 0, 0, 0.34, 0.9, { r2: 0.3, segs: 14 }); }
    else { st(b, { mat: MAT.BRONZE, local: true }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4; tubeN(b, [[Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3], [Math.cos(a) * 0.17, 0.9, Math.sin(a) * 0.17]], 0.028, { segs: 6 }); }
      tubeN(b, Array.from({ length: 13 }, (_, k) => [Math.cos(k / 12 * TAU) * 0.33, 0.4 + 0.0, Math.sin(k / 12 * TAU) * 0.33]), 0.014, { segs: 5 }); }
  };
  if (!o.toppled) {
    b.push(); b.translate(x, y, z); b.rotY(ry); stand(); b.collide(-0.32, 0, -0.32, 0.32, 1.2, 0.32); b.translate(0, 0.9, 0); bowl(b);
    if (o.ashes) { st(b, { mat: MAT.RUBBLE, tint: [0.28, 0.27, 0.26], local: true }); b.blob(0, 0.14, 0, 0.42, 0.06, 0.42, { segs: 8, jitter: 0.2, seed: 77 }); }
    b.pop();
  } else {
    // stand lying on its side
    const sp = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; sp.push([Math.cos(a) * (drum ? 0.34 : 0.5), 0, Math.sin(a) * (drum ? 0.34 : 0.5)], [Math.cos(a) * 0.34, 0.9, Math.sin(a) * 0.34]); }
    pose(b, { x, z, az: ry, tilt: PI / 2, sink: 0.03, y: 0 }, sp, gnd); stand(); b.pop();
    // bowl rolled away, resting on its rim, ashes spilled
    const bx = x + Math.cos(ry + 0.9) * 1.9, bz = z + Math.sin(ry + 0.9) * 1.9, bp = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; bp.push([Math.cos(a) * 0.55, 0.34, Math.sin(a) * 0.55]); } bp.push([0, 0, 0]);
    pose(b, { x: bx, z: bz, az: ry + 2, tilt: 1.2, sink: 0.02 }, bp, gnd); bowl(b); b.pop();
    st(b, { mat: MAT.RUBBLE, tint: [0.25, 0.24, 0.23], local: true }); b.blob(bx + 0.5, gnd(bx, bz) + 0.015, bz - 0.2, 0.5, 0.03, 0.35, { segs: 8, jitter: 0.3, seed: 9 });
  }
  count('braziers');
}
function buildBraziers(b) {
  const list = [[-21, 4.9, 'drum', 0, 1], [-12.5, 4.9, 'tripod', 1, 0], [-3.5, 4.9, 'drum', 0, 1], [14, 4.9, 'tripod', 0, 0],
    [-17, -4.9, 'tripod', 0, 1], [-8, -4.9, 'drum', 0, 0], [1.5, -4.9, 'tripod', 0, 1], [11, -4.9, 'drum', 1, 1]];
  list.forEach(([x, z, kind, top, ash], i) => brazier(b, x, gnd(x, z), z, i * 1.3, { kind, toppled: !!top, ashes: !!ash, seed: i + 1 }));
}

// ---------------------------------------------------------------- 6. camp + small things
const BONE = [0.85, 0.8, 0.66];
/** candle stub with wax puddle */
export function candle(b, R, x, y, z) {
  const h = rr(R, 0.02, 0.08), r = rr(R, 0.014, 0.022);
  b.push(); st(b, { mat: MAT.PLASTIC, tint: [BONE[0] * rr(R, 0.85, 1.05), BONE[1] * rr(R, 0.85, 1.05), BONE[2] * rr(R, 0.8, 1.05)], local: true });
  b.cyl(x, y - 0.004, z, r, h, { segs: 6 });
  b.blob(x, y + 0.002, z, r * rr(R, 2, 3.2), 0.006, r * rr(R, 2, 3.2), { segs: 6, jitter: 0.25, seed: (R() * 1e5) | 0 });
  b.pop(); count('candles');
}
const BOTTLE = [[0, 0], [0.033, 0], [0.036, 0.02], [0.036, 0.16], [0.03, 0.2], [0.014, 0.24], [0.014, 0.29], [0.016, 0.29], [0.016, 0.285], [0, 0.285]];
/** PET/glass bottle; o.lying */
export function bottle(b, x, z, ry, o = {}) {
  const R = rng(o.seed ?? 1), cols = [[0.1, 0.35, 0.14], [0.4, 0.22, 0.08], [0.08, 0.3, 0.12], [0.75, 0.78, 0.7]];
  b.push(); st(b, { mat: MAT.PLASTIC, tint: pick(R, cols), local: true });
  const gy = o.y ?? surfY(x, z);
  if (o.lying) { b.translate(x, gy + 0.034, z); b.rotY(ry); b.rotZ(PI / 2); b.lathe(BOTTLE, { segs: 8, y: -0.145 }); }
  else { b.translate(x, gy - 0.003, z); b.lathe(BOTTLE, { segs: 8 }); }
  b.pop(); count('bottles');
}
function can(b, R, x, z, y0) {
  b.push(); st(b, { mat: MAT.RUST_STEEL, tint: [1.4 + 0.4 * R(), 1.3 + 0.3 * R(), 1.3], local: true });
  if (R() < 0.5) b.cyl(x, y0 - 0.003, z, 0.033, 0.1, { segs: 8 });
  else { b.translate(x, y0 + 0.033, z); b.rotY(R() * TAU); b.rotZ(PI / 2); b.cyl(0, -0.05, 0, 0.033, 0.1, { segs: 8 }); }
  b.pop(); count('cans');
}
const BUCKET = [[0, 0], [0.115, 0], [0.12, 0.01], [0.155, 0.28], [0.162, 0.29], [0.15, 0.29], [0.113, 0.02], [0, 0.02]];
export function bucket(b, x, z, tint, o = {}) {
  b.push(); st(b, { mat: MAT.PLASTIC, tint, local: true }); b.translate(x, o.y ?? surfY(x, z), z);
  if (o.tipped) { b.rotY(o.ry || 0); b.translate(0, 0.14, 0); b.rotZ(PI / 2 - 0.15); b.translate(0, -0.14, 0); }
  b.lathe(BUCKET, { segs: 12 }); tubeN(b, Array.from({ length: 9 }, (_, k) => { const a = k / 8 * PI; return [Math.cos(a) * 0.16, 0.27 + Math.sin(a) * 0.14, 0]; }), 0.005, { segs: 4 });
  b.pop(); count('buckets');
}
export function jerrycan(b, x, z, ry, tint, o = {}) {
  b.push(); st(b, { mat: MAT.PLASTIC, tint, local: true }); b.translate(x, o.y ?? surfY(x, z), z); b.rotY(ry);
  if (o.tipped) { b.rotZ(PI / 2); b.translate(0, 0.0, 0); b.translate(-0.225, 0, 0); }
  b.box(-0.17, 0, -0.08, 0.17, 0.4, 0.08); b.box(-0.15, 0.4, -0.07, 0.15, 0.45, 0.07);
  b.cyl(0.1, 0.45, 0, 0.025, 0.04, { segs: 8 }); b.box(-0.1, 0.45, -0.025, 0.04, 0.5, 0.025, '-y');
  b.pop(); count('jerrycans');
}
export function crate(b, x, z, ry, s = 0.5, o = {}) {
  const R = rng(o.seed ?? 1), h = s * 0.7, y0 = o.y ?? surfY(x, z) - 0.01, a = s / 2, t = 0.018;
  b.push(); st(b, { mat: MAT.WOOD, tint: [0.7 + 0.3 * R(), 0.7 + 0.3 * R(), 0.7 + 0.3 * R()], local: true }); b.translate(x, y0, z); b.rotY(ry);
  b.box(-a + 0.02, 0.02, -a + 0.02, a - 0.02, h - 0.02, a - 0.02);
  for (const [cx, cz] of [[-a, -a], [a - 0.04, -a], [-a, a - 0.04], [a - 0.04, a - 0.04]]) b.box(cx, 0, cz, cx + 0.04, h, cz + 0.04);
  for (let k = 0; k < 3; k++) { const y = 0.03 + k * h / 3, hh = h / 3 - 0.04;
    b.box(-a + 0.04, y, -a - t, a - 0.04, y + hh, -a); b.box(-a + 0.04, y, a, a - 0.04, y + hh, a + t);
    b.box(-a - t, y, -a + 0.04, -a, y + hh, a - 0.04); b.box(a, y, -a + 0.04, a + t, y + hh, a - 0.04); }
  for (let k = 0; k < 3; k++) b.box(-a + 0.01 + k * (s / 3), h - 0.02, -a, -a + 0.01 + k * (s / 3) + s / 3 - 0.03, h, a);
  b.collide(-a, 0, -a, a, h, a); b.pop(); count('crates');
}
export function pallet(b, x, z, ry, o = {}) {
  if (o.lean) { const pts = []; for (const i of [-1, 1]) for (const j of [-0.022, 0.122]) for (const k of [-1, 1]) pts.push([i * 0.6, j, k * 0.4]); pose(b, { x, z, az: o.az ?? PI / 2, tilt: o.lean, spin: PI / 2, leanZ: o.leanZ, sink: 0.01 }, pts, gnd); st(b, { mat: MAT.WOOD, tint: [0.8, 0.75, 0.7], local: true }); }
  else { b.push(); st(b, { mat: MAT.WOOD, tint: [0.8, 0.75, 0.7], local: true }); b.translate(x, o.y ?? surfY(x, z), z); b.rotY(ry); }
  for (let k = -1; k <= 1; k++) b.box(-0.6, 0, k * 0.36 - 0.045, 0.6, 0.1, k * 0.36 + 0.045);
  for (let k = 0; k < 5; k++) b.box(-0.6, 0.1, -0.4 + k * 0.2, 0.6, 0.122, -0.4 + k * 0.2 + 0.12);
  for (let k = 0; k < 3; k++) b.box(-0.6, -0.022, -0.4 + k * 0.34, 0.6, 0, -0.4 + k * 0.34 + 0.1);
  b.pop(); count('pallets');
}
function foldingChair(b, x, z, ry) {
  b.push(); st(b, { mat: MAT.RUST_STEEL, tint: [1.3, 1.3, 1.35], local: true }); b.translate(x, surfY(x, z), z); b.rotY(ry); b.rotX(0.0); b.rotZ(0.0);
  for (const sx of [-0.2, 0.2]) { tubeN(b, [[sx, 0, -0.2], [sx, 0.45, 0.2]], 0.011, { segs: 5 }); tubeN(b, [[sx, 0, 0.2], [sx, 0.45, -0.2]], 0.011, { segs: 5 }); tubeN(b, [[sx, 0.45, 0.2], [sx, 0.85, 0.22]], 0.011, { segs: 5 }); }
  tubeN(b, [[-0.2, 0.45, 0.2], [0.2, 0.45, 0.2]], 0.011, { segs: 5 }); tubeN(b, [[-0.2, 0.45, -0.2], [0.2, 0.45, -0.2]], 0.011, { segs: 5 }); tubeN(b, [[-0.2, 0.85, 0.22], [0.2, 0.85, 0.22]], 0.011, { segs: 5 });
  st(b, { mat: MAT.FABRIC, tint: [0.25, 0.3, 0.45], local: true }); b.box(-0.21, 0.455, -0.2, 0.21, 0.475, 0.2); b.box(-0.2, 0.55, 0.21, 0.2, 0.8, 0.225);
  b.pop(); count('chairs');
}
function plankBench(b, x, z, ry) {
  b.push(); b.translate(x, surfY(x, z), z); b.rotY(ry); st(b, { mat: MAT.CONCRETE_ROUGH, tint: [0.9, 0.88, 0.85], local: true });
  for (const sx of [-0.65, 0.65]) b.box(sx - 0.2, 0, -0.1, sx + 0.2, 0.2, 0.1);
  st(b, { mat: MAT.WOOD, tint: [0.85, 0.8, 0.75], local: true }); b.box(-0.85, 0.2, -0.13, 0.85, 0.24, 0.13); b.collide(-0.85, 0, -0.13, 0.85, 0.24, 0.13); b.pop();
}
// ---------------------------------------------------------------- 7. scaffold + ladder
/** rusty tube-and-clamp scaffold, 2 bays x 3 lifts; (x0,z0) = back-left standard (z0 nearest the wall). */
export function scaffold(b, x0, z0, o = {}) {
  const R = rng(o.seed ?? 71), bw = 2, bd = 1.2, ys = [0.25, 2.25, 4.25, 6.25], r = 0.024, X = (i) => x0 + bw * i;
  b.push(); st(b, { mat: MAT.RUST_STEEL, tint: [0.95, 0.85, 0.8] });
  for (let i = 0; i <= 2; i++) for (let k = 0; k < 2; k++) {
    rod(b, [X(i), 0.04, z0 + k * bd], [X(i), 6.5, z0 + k * bd], r); b.cyl(X(i), 0, z0 + k * bd, 0.09, 0.012, { segs: 8 });
  }
  for (const y of ys) {
    for (let k = 0; k < 2; k++) rod(b, [x0 - 0.1, y, z0 + k * bd], [x0 + 4.1, y, z0 + k * bd], r);
    for (let i = 0; i <= 2; i++) rod(b, [X(i), y + 0.05, z0 - 0.1], [X(i), y + 0.05, z0 + bd + 0.1], r);
    for (let i = 0; i <= 2; i++) for (let k = 0; k < 2; k++) b.box(X(i) - 0.04, y - 0.04, z0 + k * bd - 0.04, X(i) + 0.04, y + 0.09, z0 + k * bd + 0.04);
  }
  const zo = z0 + bd;                                              // outer face
  rod(b, [X(0), ys[0], zo + 0.03], [X(1), ys[1], zo + 0.03], r); rod(b, [X(2), ys[1], zo + 0.03], [X(1), ys[2], zo + 0.03], r); rod(b, [X(0), ys[2], zo + 0.03], [X(1), ys[3], zo + 0.03], r);
  rod(b, [X(0), ys[0], z0], [X(0), ys[1], zo], r * 0.9); rod(b, [X(2), ys[1], z0], [X(2), ys[2], zo], r * 0.9);
  // decks: two levels of planks
  st(b, { mat: MAT.WOOD, tint: [0.8, 0.75, 0.7], local: true });
  for (const li of [1, 2]) for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) {
    if (li === 1 && i === 1 && j === 1) continue;                  // this one fell
    const z = z0 + 0.08 + j * 0.25 + rr(R, -0.01, 0.01), xo = rr(R, -0.04, 0.04);
    obox(b, [X(i) - 0.03 + xo, ys[li] + 0.1, z], [X(i) + bw + 0.03 + xo, ys[li] + 0.1, z], 0.225, 0.038);
  }
  obox(b, [X(1) + 0.3, 2.35, z0 + 1.25], [X(1) + 0.9, 0.05, z0 + 1.95], 0.225, 0.038, [0, 1, 0]);   // fallen plank leaning off the deck
  b.collide(x0, 0, z0, x0 + 4, 6.4, z0 + bd);
  b.pop(); count('scaffold');
}
export function ladder(b, base, top, w = 0.42, rungs = 9) {
  const d = V.norm(V.sub(top, base)), s = [w / 2, 0, 0];
  b.push(); st(b, { mat: MAT.WOOD, tint: [0.75, 0.7, 0.65], local: true });
  for (const sg of [-1, 1]) obox(b, V.add(base, V.mul(s, sg)), V.add(top, V.mul(s, sg)), 0.05, 0.035, [0, 0, 1]);
  for (let k = 0; k < rungs; k++) { const t = (k + 0.7) / (rungs + 0.4), p = V.add(base, V.mul(V.sub(top, base), t)); obox(b, V.sub(p, s), V.add(p, s), 0.03, 0.03, [0, 0, 1]); }
  b.pop(); count('ladder');
}
// ---------------------------------------------------------------- 10. benches, cables, cladding, dais
/** concrete bench on two blocks. o.state: 'ok' | 'cracked' | 'toppled' */
export function bench(b, x, z, ry, o = {}) {
  const st0 = o.state || 'ok', R = rng(o.seed ?? 4);
  b.push(); b.translate(x, 0, z); b.rotY(ry); st(b, { mat: MAT.CONCRETE_SMOOTH, local: true });
  if (st0 === 'ok') { for (const sx of [-0.8, 0.8]) b.box(sx - 0.2, 0, -0.2, sx + 0.2, 0.27, 0.2); b.box(-1.2, 0.27, -0.225, 1.2, 0.45, 0.225); b.collide(-1.2, 0, -0.22, 1.2, 0.45, 0.22); }
  else if (st0 === 'cracked') {
    for (const sx of [-0.8, 0.8]) b.box(sx - 0.2, 0, -0.2, sx + 0.2, 0.27, 0.2);
    b.push(); b.translate(-0.62, 0.36, 0); b.rotZ(-0.05); brokenBox(b, 1.15, 0.18, 0.45, 41, { breakPlus: true }); b.pop();
    b.push(); b.translate(0.62, 0.35, 0.03); b.rotY(0.08); b.rotZ(0.03); brokenBox(b, 1.15, 0.18, 0.45, 42, { breakMinus: true }); b.pop();
    b.collide(-1.2, 0, -0.22, 1.2, 0.45, 0.22);
  } else {
    b.box(-1.0, 0, -0.2, -0.6, 0.27, 0.2);                           // one block still stands
    b.push(); b.translate(0.9, 0.2, 0.7); b.rotY(0.6); b.rotX(PI / 2); b.box(-0.2, -0.2, -0.2, 0.2, 0.2, 0.2); b.pop();  // one knocked over
    b.push(); b.translate(0.1, 0.22, 0.3); b.rotZ(-0.15); b.rotY(0.1); brokenBox(b, 2.4, 0.18, 0.45, 43, { breakPlus: true }); b.pop();
    b.collide(-1.2, 0, -0.3, 1.2, 0.45, 0.8);
  }
  b.pop(); count('benches');
}
/** leaning thin concrete cladding plate against a pier face (z = 9 plane) */
export function claddingPlate(b, x, ry = 0) {
  const lean = 0.2, top = [x, 1.5 * Math.cos(lean), 8.97], base = [x + ry, 0.03, 8.97 - 1.5 * Math.sin(lean)];
  b.push(); st(b, { mat: MAT.CONCRETE_SMOOTH, tint: [1.05, 1.02, 0.98], local: true }); obox(b, base, top, 1.0, 0.06, [0, 1, 0]); b.pop(); count('plates');
}

// =====================================================================================================
// v2 COMPOSITION — the nave and the gallery dressed with the flora / dressing libraries
// =====================================================================================================
const BRK = L.BREACH;
const PAINT = DECAL.PAINT, ENGR = DECAL.ENGRAVED;
/** run one named part; a failure is reported and the builder stack restored, the rest still builds */
function part(b, name, fn, notess = false) {
  BASEF = notess ? FLAG.NOTESS : 0; b.flags(BASEF);
  const d0 = b.stack.length, n0 = b.groups.map((g) => g.f.length);
  try { fn(); } catch (e) { console.warn('[nave dressing] part "' + name + '" failed:', e && e.stack || e); }
  while (b.stack.length > d0) b.pop();
  BASEF = 0;
  if (globalThis.process?.env?.HS_PARTS) console.log("  part", name.padEnd(10), b.groups.map((g, k) => g.f.length - n0[k]).slice(0, 3).join(" "), "est final", estTess(b, n0[0]));
  b.group(GROUP.OPAQUE).flags(0).mat(0).tint(1).uvLocal(false).uvScale(1);
}
export function estTess(b, from, to) {
  const g = b.groups[0], v = g.v; let n = 0; to = to ?? g.f.length;
  const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  for (let t = from; t < to; t++) {
    if ((g.f[t] & FLAG.NOTESS) || (g.c[t] ?? -1) >= 0) { n++; continue; }
    const L2 = (0.5 * g.t[t]) ** 2, o = t * 36, st = [[0, 12, 24].map((k) => [v[o + k], v[o + k + 1], v[o + k + 2]])];
    while (st.length) { const [p, q, r] = st.pop(); const ab = d2(p, q) > L2, bc = d2(q, r) > L2, ca = d2(r, p) > L2, k = ab + bc + ca;
      if (!k) { n++; continue; }
      if (k === 3) { const m1 = mid(p, q), m2 = mid(q, r), m3 = mid(r, p); st.push([p, m1, m3], [m1, q, m2], [m3, m2, r], [m1, m2, m3]); continue; }
      let A = p, B = q, C = r;
      if (k === 1) { if (bc) { A = q; B = r; C = p; } else if (ca) { A = r; B = p; C = q; } const m = mid(A, B); st.push([A, m, C], [m, B, C]); continue; }
      if (ab && ca) { A = r; B = p; C = q; } else if (bc && ca) { A = q; B = r; C = p; }
      const m1 = mid(A, B), m2 = mid(B, C); st.push([m1, B, m2], [A, m1, m2], [A, m2, C]);
    }
  }
  return n;
}
const dk = (name) => DECALS[name] ? DECAL.PAINT + 8 * DECALS[name].page : 0;

// ---------------------------------------------------------------- breach edges (from the roof cells)
function breachEdges() {
  const out = [], X0 = L.X0, ZW = L.ZW, BW = 0.3, RT = G.RT;
  for (let ix = 0; ix < 20; ix++) for (let iz = 0; iz < 6; iz++) {
    if (!cellGone(ix, iz)) continue;
    const x = X0 + ix * 3, z = ZW + iz * 3;
    if (!cellGone(ix - 1, iz)) out.push({ a: [x + BW, RT, z], c: [x + BW, RT, z + 3], out: [1, 0, 0], side: 'w' });
    if (!cellGone(ix + 1, iz)) out.push({ a: [x + 3 - BW, RT, z], c: [x + 3 - BW, RT, z + 3], out: [-1, 0, 0], side: 'e' });
    if (!cellGone(ix, iz - 1)) out.push({ a: [x, RT, z + BW], c: [x + 3, RT, z + BW], out: [0, 0, 1], side: 's' });
    if (!cellGone(ix, iz + 1)) out.push({ a: [x, RT, z + 3 - BW], c: [x + 3, RT, z + 3 - BW], out: [0, 0, -1], side: 'n' });
  }
  return out;
}

// ---------------------------------------------------------------- the collapse under the breach
let PILE = null;
function nvCollapse(b, lib) {
  const R = rng(1001), D = lib.dress;
  // the big mound on the north walk, from the dressing library (walkable height)
  PILE = D.rubblePile(b, { x: 6.6, z: 7.1, rx: 3.3, rz: 1.75, h: 1.25, seed: 5, slabs: 3, density: 55, quality: 0.6 });
  EXTRA.push((x, z) => { const y = PILE.heightAt(x, z); return y > 0.004 ? y : -1e9; });
  // the mound that fell into the basin: rises out of the water
  st(b, { mat: MAT.RUBBLE, tint: [0.95, 0.92, 0.88] });
  hfield(b, M2.x - M2.rx - 0.4, M2.z - M2.rz - 0.4, M2.x + M2.rx + 0.4, M2.z + M2.rz + 0.4, 34, 22, (x, z) => gmx(x, z) - 0.02 + h2(x, z), (x, z) => h2(x, z) > 0);
  for (let i = 0; i < 30; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 1.1, x = M2.x + Math.cos(a) * d * M2.rx, z = M2.z + Math.sin(a) * d * M2.rz, r = (0.05 + 0.32 * Math.pow(R(), 2.2)) + 0.02;
    chunk(b, x, surfY(x, z) + r * 0.3, z, r, 500 + i);
  }
  for (let i = 0; i < 10; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 0.8, x = M2.x + Math.cos(a) * d * M2.rx, z = M2.z + Math.sin(a) * d * M2.rz; rebar(b, x, surfY(x, z) - 0.08, z, [rr(R, -0.5, 0.5), 1, rr(R, -0.5, 0.5)], rr(R, 0.3, 0.9), { seed: 950 + i }); }
  D.scatterDebris(b, { x0: M2.x - M2.rx, z0: M2.z - M2.rz, x1: M2.x + M2.rx, z1: M2.z + M2.rz, yFn: (x, z) => surfY(x, z) + 0.004, density: 30, seed: 77,
    mask: (x, z) => (h2(x, z) > 0.02 ? 1 : 0), kinds: { crumb: 4, chip: 4, pebble: 2, plaster: 1.2, tileShard: 0.6, stoneChip: 0.6 }, quality: 0.85 });
  // big fallen coffer slabs and the cracked beam
  slab(b, 7.9, 0, 7.4, 0.3, { rx: 1.75, rz: 1.35, th: 0.35, tilt: 0.5, az: 0.9, seed: 11, rebars: 6 });
  slab(b, 3.7, 0, 1.4, 0.2, { rx: 1.5, rz: 1.6, th: 0.35, tilt: 0.42, az: PI / 2, seed: 12, rebars: 5, collide: false });
  slab(b, 3.0, 0, 8.0, 0, { rx: 1.0, rz: 1.5, th: 0.33, tilt: 1.36, az: PI / 2, spin: PI / 2, seed: 13, rebars: 4, leanZ: 8.74 });
  slab(b, 0.6, 0, 5.9, 0.6, { rx: 1.45, rz: 1.15, th: 0.32, tilt: 0.2, az: 2.0, seed: 14, rebars: 5 });
  slab(b, 10.6, 0, 1.0, 1.1, { rx: 1.2, rz: 0.9, th: 0.3, tilt: 0.7, az: 2.6, seed: 15, rebars: 4, collide: false });
  beamPiece(b, 11.9, 4.95, 0.12, 0.05, 2.5, 21, 'plus');
  beamPiece(b, 14.6, 4.75, 0.3, -0.04, 2.4, 22, 'minus');
  // a broken coffer rim lying on the south walk, thrown clear
  D.fallenSlab(b, { x: 5.2, z: -6.6, w: 0.9, l: 1.6, t: 0.2, rot: 0.6, tilt: 0.12, seed: 31 });
  D.fallenSlab(b, { x: 9.8, z: -7.4, w: 0.6, l: 1.1, t: 0.18, rot: 2.1, tilt: 0.0, seed: 32 });
  // rebar curtains and clinging lumps along the broken roof edges
  const E = breachEdges();
  E.forEach((e, k) => {
    const n = 4 + Math.floor(R() * 5);
    for (let j = 0; j < n; j++) {
      const t = rr(R, 0.05, 0.95), x = lerp(e.a[0], e.c[0], t) - e.out[0] * rr(R, 0, 0.25), z = lerp(e.a[2], e.c[2], t) - e.out[2] * rr(R, 0, 0.25), ln = rr(R, 0.6, 2.8);
      rebar(b, x, G.H - 0.25, z, [e.out[0] * rr(R, 0.1, 0.5) + rr(R, -0.15, 0.15), -1, e.out[2] * rr(R, 0.1, 0.5) + rr(R, -0.15, 0.15)], ln, { seed: 1200 + k * 10 + j, bend: rr(R, 0.15, 0.7), r: rr(R, 0.012, 0.02) });
      if (j === 1 && k % 2 === 0) { b.push(); st(b, { mat: MAT.CONCRETE_SPALLED, tint: [0.85, 0.83, 0.8], local: true }); b.blob(x + e.out[0] * 0.1, G.H - 0.3 - rr(R, 0.2, 0.6), z + e.out[2] * 0.1, rr(R, 0.1, 0.2), rr(R, 0.12, 0.25), rr(R, 0.1, 0.2), { segs: 7, jitter: 0.3, seed: 1300 + k }); b.pop(); }
    }
    // bent bars at the top of the broken face, sticking out over the hole
    for (let j = 0; j < 5; j++) { const t = rr(R, 0.05, 0.95), x = lerp(e.a[0], e.c[0], t), z = lerp(e.a[2], e.c[2], t); rebar(b, x, G.RT - rr(R, 0.1, 0.45), z, [e.out[0] + rr(R, -0.2, 0.2), rr(R, -0.4, 0.5), e.out[2] + rr(R, -0.2, 0.2)], rr(R, 0.3, 0.9), { seed: 1500 + k * 7 + j }); }
  });
}

// ---------------------------------------------------------------- banners in the nave (simulated cloth)
const BANNER_TINTS = { red: [0.55, 0.09, 0.07], ochre: [0.72, 0.46, 0.14], black: [0.07, 0.065, 0.06], cream: [0.86, 0.78, 0.6], blue: [0.12, 0.16, 0.32] };
function hangBanner(b, lib, o) {
  const D = lib.dress, y = o.y, x = o.x, z = o.z, w = o.w ?? 1.5;
  const pins = o.drop ? [[x - w / 2, y, z], [x + w / 2 - 0.15, y - o.drop, z + 0.05]] : [[x - w / 2, y, z], [x, y + 0.01, z], [x + w / 2, y, z]];
  const res = D.clothHang(b, { pins, w, h: o.len, seed: o.seed, tint: o.tint, tear: o.tear ?? 0, quality: o.quality ?? 30, stiffness: 0.5, thickness: 0.006, colliders: o.colliders || [], floor: o.floor ?? 0, wind: o.wind });
  if (o.emblem && res && res.decal) { const d = DECALS[o.emblem]; if (d) res.decal(b, d.uv, { kind: PAINT + 8 * d.page, u0: w * 0.15, v0: 0.6, u1: w * 0.85, v1: 0.6 + w * 0.7, offset: 0.002, twoSided: true }); }
  // rod + hangers
  b.push(); st(b, { mat: MAT.BRONZE, tint: [0.8, 0.72, 0.58] });
  if (o.drop) tubeN(b, [[x - w / 2 - 0.1, y + 0.02, z], [x + w / 2, y - o.drop + 0.02, z + 0.05]], 0.03, { segs: 8 });
  else tubeN(b, [[x - w / 2 - 0.12, y + 0.02, z], [x + w / 2 + 0.12, y + 0.02, z]], 0.03, { segs: 8 });
  for (const s of [-1, 1]) b.blob(x + s * (w / 2 + 0.12), y + 0.02 - (o.drop && s > 0 ? o.drop : 0), z + (o.drop && s > 0 ? 0.05 : 0), 0.05, 0.05, 0.05, { segs: 6, jitter: 0.05, seed: 3, flat: false });
  if (o.hangTo != null) {
    st(b, { mat: MAT.RUST_STEEL, tint: [1.2, 1.2, 1.25] });
    rod(b, [x - w / 2, y + 0.02, z], [x - w / 2, o.hangTo, z], 0.006, 4);
    if (o.drop) { const e = [x + w / 2 + 0.05, o.hangTo - rr(rng(o.seed), 0.6, 1.6), z + 0.08]; tubeN(b, [[x + w / 2, o.hangTo, z], [x + w / 2 + 0.03, (o.hangTo + e[1]) / 2, z + 0.04], e], 0.006, { segs: 4 }); }
    else rod(b, [x + w / 2, y + 0.02, z], [x + w / 2, o.hangTo, z], 0.006, 4);
  }
  b.pop(); count('banners');
  return res;
}
function nvBanners(b, lib) {
  const T = BANNER_TINTS, Y = G.H - 1.2 - 0.4, top = G.H - 1.2;
  hangBanner(b, lib, { x: -21, z: 6.0, y: Y, len: 9.4, tint: T.red, seed: 31, hangTo: top, emblem: 'glyph5', quality: 34 });
  hangBanner(b, lib, { x: -9, z: 6.0, y: Y, len: 8.2, tint: T.cream, seed: 32, tear: 0.55, hangTo: top, emblem: 'glyph12' });
  hangBanner(b, lib, { x: 15, z: 6.0, y: Y, len: 8.6, tint: T.ochre, seed: 33, drop: 1.1, hangTo: top, quality: 32 });
  hangBanner(b, lib, { x: 24, z: 6.0, y: Y, len: 9.6, tint: T.black, seed: 34, hangTo: top, emblem: 'glyph9' });
  hangBanner(b, lib, { x: -15, z: -6.0, y: Y, len: 7.2, tint: T.red, seed: 35, tear: 0.8, hangTo: top });
  hangBanner(b, lib, { x: -3, z: -6.0, y: Y, len: 9.0, tint: T.blue, seed: 36, hangTo: top, emblem: 'glyph3' });
  // the one that came down: heap on the floor, its rod, the cables it hung from
  lib.dress.clothDrop(b, { x: -18.4, z: 7.3, w: 1.5, l: 3.4, crumple: 0.55, seed: 37, tint: T.red, mode: 'heap', quality: 30 });
  b.push(); st(b, { mat: MAT.BRONZE, tint: [0.8, 0.72, 0.58] }); tubeN(b, [[-19.6, 0.03, 8.2], [-17.6, 0.05, 8.55]], 0.03, { segs: 8 });
  st(b, { mat: MAT.RUST_STEEL, tint: [1.2, 1.2, 1.25] }); for (const sx of [-0.75, 0.75]) tubeN(b, [[-18 + sx, top, 6.0], [-18 + sx + 0.05, top - 1.3, 6.04], [-18 + sx + 0.1, top - 2.2 - sx, 6.1]], 0.006, { segs: 4 }); b.pop();
}

// ---------------------------------------------------------------- the squatters' camp in the aisle
function nvCamp(b, lib) {
  const D = lib.dress, R = rng(3003);
  D.campsite(b, { x: -12.3, z: 12.7, rot: 0.08, seed: 3, fire: 'drum', extras: 0.7, quality: 22 });
  D.tarpLeanTo(b, { x: -15.2, z: 13.4, rot: PI, w: 2.4, depth: 1.4, h: 1.25, seed: 5, tint: [0.18, 0.3, 0.52] });
  // blanket thrown over two crates (a table)
  D.clutter(b, 'crate', { x: -9.6, z: 13.7, rot: 0.1, seed: 6 }); D.clutter(b, 'crate', { x: -9.0, z: 13.0, rot: 0.6, seed: 7 });
  D.clothDrop(b, { x: -9.35, z: 13.35, w: 1.4, l: 1.6, seed: 8, pattern: 'check', mode: 'lay', quality: 30,
    colliders: [{ type: 'box', c: [-9.6, 0.2, 13.7], h: [0.25, 0.2, 0.22], rot: 0.1, round: 0.02 }, { type: 'box', c: [-9.0, 0.2, 13.0], h: [0.25, 0.2, 0.22], rot: 0.6, round: 0.02 }] });
  D.sack(b, { x: -10.6, z: 14.1, seed: 9 }); D.sack(b, { x: -10.2, z: 14.2, seed: 10, H: 0.55 });
  D.duffel(b, { x: -16.3, z: 12.4, rot: 0.4, seed: 11 });
  D.clutter(b, 'drum', { x: -8.6, z: 14.1, seed: 13, state: 'stand' });
  D.clutter(b, 'chair', { x: -11.0, z: 11.6, rot: 2.4, seed: 14 });
  D.clutter(b, 'stool', { x: -13.4, z: 11.5, seed: 15 });
  for (let k = 0; k < 4; k++) D.clutter(b, 'bottle', { x: -12 + k * 0.08, y: 0.6, z: 14.62 + 0.1 * (k % 2), seed: 20 + k, state: 'stand' });   // on the niche sill
  for (let k = 0; k < 6; k++) candle(b, R, -12.5 + k * 0.18, 0.76, 14.75);
  D.clutter(b, 'books', { x: -11.6, y: 0.76, z: 14.8, seed: 40, state: 'stack' });
  // a line strung between the pier backs with washing, and bunting
  D.rope(b, { a: [-14.0, 2.3, 11.25], c: [-10.0, 2.25, 11.25], sag: 0.25 });
  D.clothHang(b, { pins: [[-13.6, 2.18, 11.25], [-12.9, 2.14, 11.25]], w: 0.7, h: 0.9, seed: 41, tint: [0.62, 0.56, 0.38], quality: 16 });
  D.clothHang(b, { pins: [[-12.4, 2.12, 11.25], [-11.5, 2.12, 11.25]], w: 0.9, h: 1.2, seed: 42, tint: [0.55, 0.2, 0.14], pattern: 'stripes', quality: 18 });
  D.bunting(b, { a: [-14.0, 3.4, 11.05], c: [-10.0, 3.3, 11.05], sag: 0.4, seed: 43 });
  // fire barrel smoke-blackened the beam above: soot decal; cooking bits
  lib.decalCard(b, PAINT, 'blot2', [-11.1, G.AY - 0.007, 12.7], [0.9, 0, 0], [0, 0, 0.9]);
  D.cable(b, { a: [-9.0, 6.7, 11.1], c: [-14.6, 0.01, 14.3], sag: 0.6, floor: 0 });
}

// ---------------------------------------------------------------- the abandoned restoration works (south wall, east)
function nvWorks(b, lib) {
  const D = lib.dress, R = rng(7007);
  D.workSite(b, { x: 17.6, z: -6.9, rot: PI / 2, seed: 7, amount: 0.7, scaffold: false });
  scaffold(b, 21.6, -8.75, { seed: 72 });
  ladder(b, [26.2, 0.02, -7.55], [26.0, 4.3, -8.75]);
  // dust sheet hung off the scaffold, catching the slot light
  D.clothHang(b, { rail: { a: [21.65, 6.35, -7.4], c: [25.55, 6.35, -7.4], hooks: 12, depth: 0.06 }, w: 4.6, h: 6.1, seed: 73, tint: [0.8, 0.74, 0.6], tear: 0.35, quality: 26, colliders: [{ type: 'box', c: [23.6, 3.2, -8.12], h: [2.0, 3.2, 0.55], round: 0.02 }] });
  // stacked new cladding on a pallet, with a sheet over half of it
  pallet(b, 14.0, -8.2, 0.05, { y: 0 });
  b.push(); st(b, { mat: MAT.TRAVERTINE, tint: [1.05, 1.02, 0.96], local: true });
  for (let k = 0; k < 9; k++) { b.push(); b.translate(14.0 + rr(R, -0.03, 0.03), 0.122 + k * 0.035, -8.2 + rr(R, -0.03, 0.03)); b.rotY(0.05 + rr(R, -0.04, 0.04)); b.box(-0.55, 0, -0.32, 0.55, 0.03, 0.32); b.pop(); }
  b.pop();
  D.clothDrop(b, { x: 13.8, z: -8.0, w: 1.6, l: 1.4, seed: 74, tint: [0.42, 0.4, 0.32], mode: 'lay', quality: 28, colliders: [{ type: 'box', c: [14.0, 0.22, -8.2], h: [0.6, 0.22, 0.4], rot: 0.05, round: 0.02 }] });
  // leaning cladding plates and loose tubes/planks
  b.push(); st(b, { mat: MAT.MARBLE_VEINED, tint: [1, 1, 1], local: true });
  for (let k = 0; k < 4; k++) { const x = 12.0 + k * 0.08, top = [x, 1.3, -8.97], base = [x + 0.02, 0.02, -8.97 + 0.35 + k * 0.05]; obox(b, base, top, 0.9, 0.03, [0, 1, 0]); }
  b.pop();
  b.push(); st(b, { mat: MAT.RUST_STEEL, tint: [0.95, 0.85, 0.8] });
  for (let i = 0; i < 5; i++) { const x = rr(R, 19.5, 24), z = rr(R, -6.6, -5.7), a = rr(R, -0.4, 0.4), l = rr(R, 1.4, 2.6); rod(b, [x, 0.026, z], [x + Math.cos(a) * l, 0.026, z + Math.sin(a) * l], 0.024); }
  b.pop();
  D.sandbag(b, { x: 20.9, z: -8.5, seed: 75 }); D.sandbag(b, { x: 21.0, z: -8.1, seed: 76 });
  D.clutter(b, 'bucket', { x: 25.4, z: -6.4, seed: 77, state: 'lying' });
}

// ---------------------------------------------------------------- offerings at the monolith
function nvShrine(b, lib) {
  const D = lib.dress, R = rng(1111), Dd = L.DAIS;
  D.shrineOfferings(b, { x: 15.75, z: 0.0, y: Dd.y, rot: -PI / 2, stele: false, seed: 9, amount: 0.85 });
  for (let i = 0; i < 31; i++) {
    const a = i / 31 * TAU + rr(R, -0.08, 0.08), rx = 1.7 + rr(R, -0.12, 0.12), rz = 1.85 + rr(R, -0.1, 0.1);
    if (i % 9 === 4) continue;
    const x = 17.5 + Math.cos(a) * rx * 0.75, z = Math.sin(a) * rz;
    if (Math.abs(z) > 2.1 || x > 19.9 || x < 14.6) continue;
    candle(b, R, x, Dd.y, z);
  }
  for (const [x, z, n] of [[13.6, 3.72, 7], [14.5, 3.72, 5], [13.9, -3.72, 7], [12.8, -3.72, 4]]) for (let k = 0; k < n; k++) candle(b, R, x + gauss(R) * 0.22, -0.3, z + rr(R, -0.12, 0.12));
  // ribbons / cloth strips tied round the monolith's foot: a rope with rags
  D.rope(b, { a: [17.2, Dd.y + 0.45, -0.74], c: [17.8, Dd.y + 0.42, -0.74], sag: 0.02 });
  for (let k = 0; k < 3; k++) D.clothHang(b, { pins: [[17.25 + k * 0.2, Dd.y + 0.44, -0.75], [17.35 + k * 0.2, Dd.y + 0.43, -0.75]], w: 0.1, h: 0.35, seed: 90 + k, tint: pick(R, [[0.7, 0.1, 0.08], [0.8, 0.7, 0.4], [0.2, 0.3, 0.6]]), quality: 8, floor: Dd.y + 0.28 });
}

// ---------------------------------------------------------------- misc: benches, braziers, lamps, cables, gate
function nvMisc(b, lib) {
  const D = lib.dress, R = rng(1010);
  [-26, -20, -14, -8, -2, 4, 10].forEach((x, i) => bench(b, x, -8.55, 0.0 + (i === 5 ? 0.15 : 0), { state: i === 2 ? 'cracked' : i === 5 ? 'toppled' : 'ok', seed: i + 4 }));
  const list = [[-21, 4.9, 'drum', 0, 1], [-12.5, -4.9, 'tripod', 1, 0], [-3.5, 4.9, 'drum', 0, 1], [13.6, -4.9, 'tripod', 0, 0], [-8, -4.9, 'drum', 0, 0]];
  list.forEach(([x, z, kind, top, ash], i) => brazier(b, x, gnd(x, z), z, i * 1.3, { kind, toppled: !!top, ashes: !!ash, seed: i + 1 }));
  buildLamps(b);
  // lamps under the gallery (aisle) and their cable runs
  [-24, -18, -6, 0, 6, 12, 18, 24].forEach((x, i) => pendantLamp(b, x, G.AY, 12.8, i * 0.7, { kind: i === 3 ? 'stub' : i === 5 ? 'askew' : 'ok', rod: i === 5 ? 3.2 : 0.7 }));
  b.push(); st(b, { mat: MAT.BLACK, tint: [1, 1, 1] });
  const run = (z, y0, xa, xb, sag, r, endDrop) => {
    const pts = [], n = Math.round((xb - xa) / 0.75);
    for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * k / n, f = ((x + 30) / 3) % 1; pts.push([x, y0 - sag * 4 * f * (1 - f), z + 0.04 * Math.sin(x * 0.7)]); }
    if (endDrop) { const e = pts[pts.length - 1]; for (let k = 1; k <= 10; k++) { const t = k / 10; pts.push([e[0] + 0.45 * t + 0.1 * Math.sin(t * 6), e[1] - endDrop * t * (1 - 0.15 * t), e[2] + 0.2 * t]); } }
    tubeN(b, pts, r, { segs: 5 });
  };
  run(12.6, G.AY - 0.12, -29, 21.5, 0.12, 0.022, 0); run(12.9, G.AY - 0.1, -29, -5, 0.14, 0.03, 3.6); run(13.2, G.AY - 0.14, -20, 21, 0.1, 0.018, 0); run(13.5, G.AY - 0.1, 2, 14, 0.15, 0.025, 6.4);
  st(b, { mat: MAT.IRON_PAINTED, tint: [1, 1, 1] });
  tubeN(b, [[-29, G.AY - 0.1, 14.3], [29, G.AY - 0.1, 14.3]], 0.04, { segs: 6 });
  for (let x = -28.5; x < 29; x += 3) b.box(x - 0.04, G.AY - 0.12, 14.25, x + 0.04, G.AY, 14.5);
  b.pop();
  // the fallen gate leaf, lying where it crashed into the nave; the other leaf hangs open on one hinge
  b.push(); st(b, { mat: MAT.BRONZE, tint: [0.75, 0.68, 0.55] });
  b.translate(-27.6, 0.04, -1.6); b.rotY(0.35); b.rotX(-PI / 2 + 0.025);   // lying flat, bars along local y
  for (let i = 0; i <= 12; i++) { const z = -1.2 + i * 0.2; b.box(-0.04, 0, z - 0.03, 0.04, 9.6 - (i % 3) * 0.06, z + 0.03); }
  for (const y of [0.3, 3.1, 6.3, 9.4]) b.box(-0.06, y, -1.28, 0.06, y + 0.12, 1.28);
  b.pop();
  b.push(); st(b, { mat: MAT.BRONZE, tint: [0.75, 0.68, 0.55] });
  b.translate(-30.0 - 0.62, 0, 2.38); b.rotY(-1.15); b.rotX(0.06);
  for (let i = 0; i <= 12; i++) { const z = -i * 0.2; b.box(-0.04, 0.02, z - 0.03, 0.04, 10.4, z + 0.03); }
  for (const y of [0.35, 3.2, 6.4, 9.6]) b.box(-0.06, y, -2.45, 0.06, y + 0.12, 0.05);
  b.collide(-0.15, 0, -2.5, 0.15, 10.5, 0.1);
  b.pop();
  // the chain that held them, coiled on the threshold
  b.push(); st(b, { mat: MAT.RUST_STEEL, tint: [0.9, 0.8, 0.7] });
  const cp = []; for (let k = 0; k < 60; k++) { const a = k * 0.42, r = 0.15 + k * 0.006; cp.push([-30.4 + Math.cos(a) * r, 0.03 + (k % 7) * 0.004, -0.2 + Math.sin(a) * r * 0.8]); }
  tubeN(b, cp, 0.018, { segs: 5 });
  b.pop();
  // a travertine cap that fell from the broken gallery rail
  D.fallenSlab(b, { x: -18.2, z: 7.9, w: 0.4, l: 1.3, t: 0.1, rot: 1.4, seed: 81, mat: MAT.TRAVERTINE, rebar: false });
}

// ---------------------------------------------------------------- vegetation
function nvFlora(b, lib) {
  const F = lib.flora; if (!F) return;
  const R = rng(4040), RT = G.RT, S0 = L.SLOT_Y0;
  // 1. ivy pouring over the broken roof edges into the hall, roots from the plants growing on the roof
  const lens = { n: [3, 9.5], w: [1.5, 6.5], e: [1.0, 5.0], s: [0.6, 2.6] }, dens = { n: 1.1, w: 0.8, e: 0.6, s: 0.4 };
  breachEdges().forEach((e, k) => {
    F.ivyCascade(b, { from: [e.a, e.c], out: e.out, length: lens[e.side], seed: 60 + k, density: dens[e.side], strandsPerM: 3.6, lip: 0.8, wall: false, sway: 0.3, leafSize: 1.1 });
    if (e.side === 'n' || e.side === 'w') F.hangingRoots(b, { from: [[e.a[0] + e.out[0] * 0.05, RT - 0.7, e.a[2] + e.out[2] * 0.05], [e.c[0] + e.out[0] * 0.05, RT - 0.7, e.c[2] + e.out[2] * 0.05]], length: [1.2, 4.5], perM: 1.4, seed: 90 + k });
  });
  // the roof garden that feeds it: saplings and scrub at the lip, seen against the sky
  F.sapling(b, { x: 2.1, y: RT, z: 6.9, height: 2.6, seed: 5, species: 'birch' });
  F.sapling(b, { x: 12.8, y: RT, z: 4.2, height: 1.9, seed: 6 });
  F.shrub(b, { x: 10.2, y: RT, z: 6.8, height: 1.3, radius: 0.9, seed: 7 });
  F.shrub(b, { x: 1.7, y: RT, z: -3.8, height: 1.0, radius: 0.8, seed: 8 });
  const nearHole = (x, z) => { const ix = Math.floor((x + 30) / 3), iz = Math.floor((z + 9) / 3); if (iz >= 0 && iz < 6 && cellGone(ix, iz)) return 0; const d = Math.max(0, Math.max(2.4 - x, x - 12.6, -3.6 - z, z - 6.6)); return Math.exp(-d * 1.5); };
  F.weeds(b, { x0: 1.2, z0: -4.8, x1: 13.8, z1: 7.8, y: RT, density: 0.7, seed: 9, mask: nearHole });
  F.grassPatch(b, { x0: 1.2, z0: -4.8, x1: 13.8, z1: 7.8, y: RT, density: 0.5, seed: 10, mask: nearHole, dry: 0.35 });
  // 2. ivy coming in through the window slots: climbing the outside, over the sill, down the inside, up the fins
  for (const i of [3, 4, 11, 12, 17]) {
    const c = -28.5 + 3 * i, sd = 200 + i * 7;
    F.ivyOnWall(b, { origin: [c + 1.5, -0.9, -11.43], right: [-1, 0, 0], up: [0, 1, 0], width: 3.0, height: 1.25, seed: sd, density: 0.9, coverage: 1, mode: 'climb' });
    F.ivyOnWall(b, { origin: [c + 1.5 + 0.25, -0.9, -11.43], right: [-1, 0, 0], up: [0, 1, 0], width: 0.5, height: 4 + (i % 3) * 2.5, seed: sd + 9, density: 1, coverage: 0.8, mode: 'climb' });   // up the fin
    F.ivyCascade(b, { from: [[c - 1.15, S0 + 0.01, -11.38], [c + 1.15, S0 + 0.01, -11.38]], out: [0, 0, -1], length: [0.8, 2.4], seed: sd + 1, density: 0.8, lip: 1.0, wall: true });
    F.ivyCascade(b, { from: [[c - 1.1, S0 + 0.02, -8.94], [c + 1.1, S0 + 0.02, -8.94]], out: [0, 0, 1], length: [0.5, i === 11 ? 2.5 : 1.8], seed: sd + 2, density: 0.9, lip: 1.3, wall: true });
    if (i % 2) F.ivyOnWall(b, { origin: [c - 1.15, S0, -9.02], right: [0, 0, -1], up: [0, 1, 0], width: 2.3, height: 6, seed: sd + 3, density: 0.8, coverage: 0.55, mode: 'climb' });
    else F.ivyOnWall(b, { origin: [c + 1.15, S0, -11.38], right: [0, 0, 1], up: [0, 1, 0], width: 2.3, height: 5, seed: sd + 4, density: 0.8, coverage: 0.5, mode: 'climb' });
  }
  // 3. ivy climbing the piers that stand in the rubble
  F.ivyOnColumn(b, { x: 3, y: 0.46, z: 10, sx: 2.02, sz: 2.02, height: 14, seed: 301, density: 0.9, coverage: 0.5 });
  F.ivyOnColumn(b, { x: 9, y: 0.46, z: 10, sx: 2.02, sz: 2.02, height: 14, seed: 302, density: 0.7, coverage: 0.3 });
  // 4. saplings, ferns, weeds, moss in the rubble and on the damp basin steps
  const pY = (x, z) => surfY(x, z);
  F.sapling(b, { x: 6.1, y: pY(6.1, 7.4) - 0.05, z: 7.4, height: 3.1, seed: 11, species: 'birch' });
  F.sapling(b, { x: 8.7, y: pY(8.7, 6.4) - 0.05, z: 6.4, height: 1.6, seed: 12 });
  F.sapling(b, { x: 7.2, y: pY(7.2, 1.9) - 0.05, z: 1.9, height: 2.0, seed: 13 });
  for (const [x, z, s] of [[4.3, 3.72, 1], [10.6, 3.7, 0.8], [5.4, 8.6, 1.2], [9.6, 8.55, 0.9], [2.2, 4.7, 0.7], [11.6, -3.72, 0.7], [-0.6, 3.7, 0.6]]) F.fern(b, { x, y: pY(x, z), z, seed: (x * 31 + z * 7) | 0, size: s });
  F.weeds(b, { centre: [6.6, 0, 7.1], radius: 3.2, yFn: pY, density: 0.6, seed: 14, mask: (x, z) => (PILE && PILE.heightAt(x, z) > 0.05 ? 1 : 0.15) });
  F.grassPatch(b, { centre: [6.8, 0, 7.6], radius: 2.2, yFn: pY, density: 0.5, seed: 15, dry: 0.3 });
  F.weeds(b, { centre: [M2.x, 0, M2.z], radius: 2.4, yFn: pY, density: 0.5, seed: 16, mask: (x, z) => (h2(x, z) > 0.35 ? 1 : 0) });
  F.mossClumps(b, { x0: 1, z0: 3.45, x1: 13, z1: 4.0, y: -0.3, density: 0.9, seed: 17 });
  F.mossClumps(b, { x0: 1, z0: -4.0, x1: 13, z1: -3.45, y: -0.3, density: 0.6, seed: 18 });
  F.mossClumps(b, { x0: -29.6, z0: -8.98, x1: 29.6, z1: -8.5, y: 0, density: 0.25, seed: 19, mask: (x) => (Math.abs(((x + 28.5) % 3 + 3) % 3 - 1.5) < 0.9 ? 1 : 0.1) });
  // 5. dead leaves: blown in through the slots, drifted along the south wall; under the breach; floating on the pool
  const nz = fbm(919, 3);
  F.leafLitter(b, { x0: -29.6, z0: -8.98, x1: 29.6, z1: -7.6, y: 0.003, density: 0.75, seed: 20, mask: (x, z) => Math.max(0, 1 - (z + 9) / 1.4) * (0.35 + nz(x * 0.4, z) * 1.1) });
  F.leafLitter(b, { centre: [6.6, 0, 6.8], radius: 5, yFn: (x, z) => surfY(x, z) + 0.004, density: 0.4, seed: 21, mask: (x, z) => (Math.abs(z) < 4.05 && Math.abs(x - 1) < 19 && surfY(x, z) < -0.3 ? 0 : 1) });
  F.leafLitter(b, { x0: 1.5, z0: -3.6, x1: 13, z1: 3.6, y: L.WATER_Y + 0.004, density: 0.22, seed: 22, size: 1.05, mask: (x, z) => (surfY(x, z) > L.WATER_Y - 0.05 ? 0 : 0.5 + nz(x * 0.6, z * 0.6)) });
  F.leafLitter(b, { x0: -29.6, z0: 12.8, x1: -26.5, z1: 14.45, y: 0.003, density: 0.6, seed: 23 });
  F.leafLitter(b, { x0: 26.5, z0: 13.0, x1: 29.95, z1: 14.45, y: 0.003, density: 0.5, seed: 24 });
  F.leafLitter(b, { x0: -31.55, z0: -2.45, x1: -27, z1: 2.45, y: 0.003, density: 0.35, seed: 25 });
}

// ---------------------------------------------------------------- floor debris
function nvDebris(b, lib) {
  const D = lib.dress, B = L.BASIN;
  const piers = Array.from({ length: 10 }, (_, i) => [-28.25 + 6 * i, 8.78, -25.75 + 6 * i, 11.22]);
  D.scatterDebris(b, { x0: -29.95, z0: -8.98, x1: 29.95, z1: 14.45, yFn: (x, z) => surfY(x, z) + 0.002, density: 1.25, seed: 61,
    avoid: [[B.x0 - 0.36, B.z0 - 0.36, B.x1 + 0.36, B.z1 + 0.36], ...piers, [-30, -2.5, -27, 2.5]],
    drift: { walls: [[-30, -8.98, 30, -8.98], [-29.98, -9, -29.98, 14.5], [-30, 14.48, 30, 14.48], [29.98, -9, 29.98, 14.5], ...piers.map((p) => [p[0], p[1], p[2], p[1]])], width: 0.55, amp: 5, big: 0.6 },
    lanes: [[[-29, 0.5], [-19, 0.5]], [[-26, -7.0], [26, -7.0]], [[-26, 7.2], [26, 7.2]], [[-29, 12.6], [28, 12.6]], [[-29, 11.8], [-29.9, 11.8]]], laneWidth: 0.9, laneFactor: 0.15, quality: 0.6 });
  D.scatterDebris(b, { x0: B.x0, z0: B.z0, x1: B.x1, z1: B.z1, yFn: (x, z) => groundY(x, z) + 0.002, density: 1.4, seed: 62,
    kinds: { tileShard: 3, chip: 2, pebble: 2, plaster: 1, glass: 0.4, twig: 0.6, stoneChip: 0.6 }, avoid: [[L.DAIS.x0, L.DAIS.z0, L.DAIS.x1, L.DAIS.z1]], quality: 0.8 });
}

// ---------------------------------------------------------------- decals: stains, cracks, signs
function nvDecals(b, lib) {
  const R = rng(5150), { decalX, decalZ, decalFloor } = lib, ZP = L.ZP, ZW = L.ZW, ZA = L.ZA, X0 = L.X0, X1 = L.X1;
  // rust runs under the pier bands and the conduit boxes
  for (let i = 0; i < 10; i++) { const c = -27 + 6 * i; for (const bx of [-0.7, 0.25]) decalZ(b, PAINT, 'streak' + (1 + (i + (bx > 0)) % 4), c + bx, 2.25, ZP, 0.22, 1.3, -1); decalZ(b, PAINT, 'streak' + (1 + i % 4), c + 0.62, 0.55, ZP - 0.09, 0.18, 0.8, -1); }
  // water came in at every slot: streaks down the parapet, green damp at its foot
  for (let i = 0; i < 20; i++) { const x = -28.5 + 3 * i; if (R() < 0.75) decalZ(b, PAINT, 'streak' + (1 + i % 4), x + rr(R, -0.6, 0.6), 1.3, ZW, rr(R, 0.4, 0.8), 2.4, 1); if (R() < 0.5) decalZ(b, PAINT, 'mosspatch' + (1 + i % 2), x, 0.25, ZW, 1.4, 0.5, 1); }
  // outside: streaks under the sill on the parapet and down the fins, rust under the pipe brackets
  for (let i = 0; i < 20; i++) { const x = -28.5 + 3 * i; decalZ(b, PAINT, 'streak' + (1 + (i * 3) % 4), x, 1.4, G.SZ + 0.15, rr(R, 0.8, 1.6), 2.2, -1); }
  for (let i = 0; i < 21; i += 2) { const x = -30 + 3 * i; if (x <= -30 || x >= 30) continue; decalZ(b, PAINT, 'streak' + (1 + i % 4), x, 8.5 + rr(R, -2, 2), G.SZ, 0.5, 4.5, -1); }
  for (const x of [-21, -3, 15]) for (let y = 0.9; y < 16; y += 2.2) decalZ(b, PAINT, 'streak' + (1 + ((y * 3) | 0) % 4), x, y - 0.6, G.SZ, 0.25, 1.1, -1);
  decalZ(b, PAINT, 'streak2', -3, 3.0, G.SZ, 0.9, 5.5, -1);    // the broken pipe soaked the facade
  // floor: stains under the breach, a soot ring at the braziers, damp at the basin
  for (let i = 0; i < 26; i++) { const t = R(); let x, z;
    if (t < 0.35) { x = rr(R, 2, 12); z = rr(R, 4.6, 8.6); } else if (t < 0.6) { x = rr(R, -28, 28); z = rr(R, -8.6, -5.7); } else if (t < 0.8) { x = rr(R, -28, 28); z = rr(R, 5.7, 8.6); } else { x = rr(R, -28, 28); z = rr(R, 9.2, 14.2); }
    if (x > -28 && x < -21 && Math.abs(z) < 3) continue;
    decalFloor(b, PAINT, 'blot' + (1 + i % 4), x, surfY(x, z) > 0.05 ? -10 : 0, z, rr(R, 1.2, 3.2), rr(R, 1.2, 3.2), R() * TAU);
  }
  for (const [x, z] of [[-21, 4.9], [-3.5, 4.9], [-8, -4.9]]) decalFloor(b, PAINT, 'blot3', x, 0, z, 1.6, 1.6, R() * TAU);
  for (let i = 0; i < 12; i++) { const x = rr(R, -27, 27), z = R() < 0.5 ? rr(R, -8.5, -5.8) : rr(R, 5.8, 8.5); decalFloor(b, ENGR, 'crack' + (1 + i % 3), x, 0, z, rr(R, 1.4, 2.6), rr(R, 0.7, 1.3), R() * TAU); }
  for (let i = 0; i < 6; i++) decalFloor(b, ENGR, 'crack' + (1 + i % 3), rr(R, -16, 18), -0.3, (i % 2 ? 1 : -1) * 3.72, 1.6, 0.5, rr(R, -0.2, 0.2));
  // cracks on the piers and walls
  for (let i = 0; i < 10; i++) { const c = -27 + 6 * i; if (R() < 0.6) decalZ(b, ENGR, 'crack' + (1 + i % 3), c + rr(R, -0.4, 0.4), rr(R, 5.5, 12), ZP, 1.6, 0.8, -1); }
  decalX(b, ENGR, 'crack1', X0, 8.8, -1.8, 2.4, 1.2, 1); decalX(b, ENGR, 'crack2', X0, 1.4, 6.8, 1.8, 0.9, 1);
  // squatters' paint
  decalZ(b, PAINT, 'graf1', -12, 2.4, ZA, 2.2, 1.1, -1);
  decalZ(b, PAINT, 'graf3', 3.0, 1.6, ZA, 1.9, 0.95, -1);
  decalZ(b, PAINT, 'graf2', -15, 1.4, ZP + 2, 1.6, 0.8, 1);
  decalZ(b, PAINT, 'nave_mark2', -9, 1.5, ZP + 2, 1.15, 0.77, 1);
  decalZ(b, PAINT, 'nave_mark3', -6, 1.25, ZW, 1.4, 0.93, 1);
  decalZ(b, PAINT, 'nave_count2', -14.9, 1.9, ZA, 1.3, 0.97, -1);
  // the nine hours: glazed tile panels over the niches
  for (let i = 0; i < 9; i++) { const c = -24 + i * 6; decalZ(b, PAINT, 'nave_hour' + (i + 1), c, 5.2, ZA, 1.75, 1.5, -1); }
  // doors: enamel wayfinding plaques
  decalX(b, PAINT, 'nave_plaque1', X0 + 0.22, 12.25, 0, 1.6, 0.8, 1);
  decalX(b, PAINT, 'nave_plaque2', X0 + 0.14, 4.25, (P.AISLE_DOOR.z0 + P.AISLE_DOOR.z1) / 2, 0.84, 0.42, 1);
  decalX(b, PAINT, 'nave_plaque3', X0 + 0.14, 11.62, (P.GALLERY_DOOR.z0 + P.GALLERY_DOOR.z1) / 2, 0.76, 0.38, 1);
  // rule tablets, the counting table, pasted notices
  decalX(b, PAINT, 'nave_rules2', X0, 1.75, -7.4, 0.8, 1.28, 1);
  decalX(b, PAINT, 'nave_count1', X0, 1.7, 6.2, 1.2, 0.9, 1);
  decalX(b, PAINT, 'nave_notice3', X0, 1.55, 9.6, 0.5, 0.66, 1);
  decalZ(b, PAINT, 'nave_notice1', -15.3, 1.6, ZP, 0.5, 0.66, -1);
  decalZ(b, PAINT, 'nave_notice2', -14.75, 1.45, ZP, 0.48, 0.64, -1);
  decalZ(b, PAINT, 'nave_notice4', 19.2, 1.3, ZW, 0.52, 0.69, 1);
  decalZ(b, PAINT, 'nave_notice1', 15.3, 1.7, ZP, 0.5, 0.66, -1);
  // the water gauge on the dais
  decalX(b, PAINT, 'nave_gauge', L.DAIS.x0, -0.55, 1.5, 0.25, 1.0, -1);
  // moss patches round the breach-fed pool edge
  for (let i = 0; i < 8; i++) decalFloor(b, PAINT, 'mosspatch' + (1 + i % 2), rr(R, 2, 12), 0, (i % 2 ? 1 : -1) * rr(R, 4.7, 5.3), rr(R, 0.8, 1.6), rr(R, 0.6, 1.2), R() * TAU);
}

/** Dress the nave. Returns the walkable rubble grid. */
export function dressNave(b, lib) {
  for (const k of Object.keys(STAT)) delete STAT[k];
  EXTRA = []; PILE = null;
  const depth = b.stack.length;
  b.push();
  part(b, 'collapse', () => nvCollapse(b, lib));
  part(b, 'ring', () => hangingRing(b, -6, 1.9, 0, 0));
  part(b, 'banners', () => nvBanners(b, lib));
  part(b, 'camp', () => nvCamp(b, lib));
  part(b, 'works', () => nvWorks(b, lib), true);
  part(b, 'shrine', () => nvShrine(b, lib));
  part(b, 'misc', () => nvMisc(b, lib), true);
  part(b, 'flora', () => nvFlora(b, lib));
  part(b, 'debris', () => nvDebris(b, lib));
  part(b, 'decals', () => nvDecals(b, lib));
  b.pop();
  if (b.stack.length !== depth) throw new Error('props: builder stack imbalance ' + (b.stack.length - depth));
  // walkable height grid over the rubble
  const x0 = 2.6, z0 = -0.2, d = 0.125, nx = 69, nz = 77, data = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) data.push(+surfY(x0 + i * d, z0 + j * d).toFixed(3));
  return { grid: { x0, z0, d, nx, nz, data, surf: 'rubble' }, stat: { ...STAT } };
}

// =====================================================================================================
// THE GALLERY
// =====================================================================================================
const GYF = () => G.GY;
function pew(b, x, z, ry, len, o = {}) {
  const R = rng(o.seed ?? 1), y = o.y ?? G.GY;
  b.push(); b.translate(x, y, z); b.rotY(ry); st(b, { mat: MAT.WOOD, tint: [0.72 + 0.1 * R(), 0.62, 0.52], local: true });
  if (o.fallen) { b.translate(0, 0.22, 0.25); b.rotX(-PI / 2 + 0.08); b.translate(0, -0.22, 0); }
  b.box(-len / 2, 0.42, -0.2, len / 2, 0.47, 0.2);                         // seat
  b.box(-len / 2, 0.5, 0.17, len / 2, 0.92, 0.2);                           // back
  for (const sx of [-len / 2 + 0.06, 0, len / 2 - 0.06]) { b.box(sx - 0.03, 0, -0.18, sx + 0.03, 0.42, -0.12); b.box(sx - 0.03, 0, 0.12, sx + 0.03, 0.92, 0.2); }
  b.box(-len / 2, 0.08, -0.16, len / 2, 0.11, 0.16);                        // stretcher / hymn shelf
  if (!o.fallen) b.collide(-len / 2, 0, -0.2, len / 2, 0.92, 0.2);
  b.pop(); count('pews');
}
function musicStand(b, x, z, ry, o = {}) {
  const y = G.GY; b.push(); b.translate(x, y, z); b.rotY(ry); st(b, { mat: MAT.IRON_PAINTED, tint: [1, 1, 1] });
  if (o.fallen) { b.rotZ(PI / 2 - 0.1); b.translate(0.02, 0, 0); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; rod(b, [0, 0.35, 0], [Math.cos(a) * 0.28, 0.01, Math.sin(a) * 0.28], 0.008, 4); }
  rod(b, [0, 0.3, 0], [0, 1.08, 0], 0.01, 5);
  b.push(); b.translate(0, 1.1, 0); b.rotX(-0.35); b.box(-0.24, 0, -0.008, 0.24, 0.34, 0.004); b.box(-0.24, -0.02, -0.06, 0.24, 0.0, 0.004); b.pop();
  b.pop(); count('stands');
}
function tabletStack(b, x, z, ry, n, o = {}) {
  const R = rng(o.seed ?? 3), y0 = o.y ?? G.GY;
  b.push(); st(b, { mat: MAT.TRAVERTINE, tint: [0.98, 0.95, 0.9], local: true });
  let y = y0;
  for (let k = 0; k < n; k++) {
    const t = rr(R, 0.035, 0.06), w = rr(R, 0.42, 0.55), d = rr(R, 0.3, 0.4);
    b.push(); b.translate(x + rr(R, -0.03, 0.03), y, z + rr(R, -0.03, 0.03)); b.rotY(ry + rr(R, -0.08, 0.08)); b.box(-w / 2, 0, -d / 2, w / 2, t, d / 2); b.pop(); y += t;
  }
  if (y - y0 > 0.42) b.collide(x - 0.3, y0, z - 0.25, x + 0.3, y, z + 0.25);
  b.pop(); count('tablets', n); return y;
}
function armillary(b, x, z, y0) {
  b.push(); b.translate(x, y0, z);
  st(b, { mat: MAT.TRAVERTINE, tint: [0.95, 0.92, 0.86] }); b.cyl(0, 0, 0, 0.32, 0.12, { segs: 16 }); b.cyl(0, 0.12, 0, 0.18, 0.8, { segs: 14, r2: 0.14 }); b.cyl(0, 0.92, 0, 0.26, 0.08, { segs: 16 });
  st(b, { mat: MAT.BRONZE, tint: [0.85, 0.75, 0.55] });
  const ring = (rad, rx, rz, tub = 0.016) => { const pts = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU; let p = [Math.cos(a) * rad, Math.sin(a) * rad, 0]; let c = Math.cos(rx), s = Math.sin(rx); p = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; c = Math.cos(rz); s = Math.sin(rz); p = [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; pts.push([p[0], 1.55 + p[1], p[2]]); } tubeN(b, pts, tub, { segs: 5 }); };
  ring(0.58, 0, 0, 0.022); ring(0.58, PI / 2, 0, 0.022); ring(0.55, PI / 2, 0.41); ring(0.5, 0.41, 0.2); ring(0.46, 1.1, -0.6);
  rod(b, [0, 1.0, 0], [0, 1.55 - 0.58, 0], 0.02, 6); rod(b, [-0.62 * Math.sin(0.41), 1.55 - 0.62 * Math.cos(0.41), 0], [0.62 * Math.sin(0.41), 1.55 + 0.62 * Math.cos(0.41), 0], 0.008, 4);
  b.blob(0, 1.55, 0, 0.09, 0.09, 0.09, { segs: 10, jitter: 0, seed: 1, flat: false });
  b.collide(-0.6, 0, -0.6, 0.6, 2.2, 0.6);
  b.pop(); count('instruments');
}
function sightingTube(b, x, z, ry, pitch) {
  b.push(); b.translate(x, G.GY, z); b.rotY(ry); st(b, { mat: MAT.BRONZE, tint: [0.7, 0.62, 0.48] });
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; rod(b, [0, 1.25, 0], [Math.cos(a) * 0.45, 0.01, Math.sin(a) * 0.45], 0.014, 5); }
  b.translate(0, 1.32, 0); b.rotX(pitch); b.cyl(0, -0.55, 0, 0.07, 1.4, { segs: 12, r2: 0.05 }); b.cyl(0, 0.85, 0, 0.085, 0.08, { segs: 12 });
  b.pop(); count('instruments');
}

function gaFurniture(b, lib) {
  const D = lib.dress, R = rng(8080), GY = G.GY, ZS = G.ZS, ZA = L.ZA;
  // ---- west end: stacked tablets and an archive alcove
  for (const [x, z, n] of [[-25.4, 13.9, 12], [-24.8, 13.95, 9], [-24.1, 13.85, 14], [-23.0, 12.3, 6], [-27.1, 13.9, 7], [-29.2, 13.9, 10]]) tabletStack(b, x, z, rr(R, -0.2, 0.2), n, { seed: (x * 10) | 0 });
  for (let k = 0; k < 5; k++) D.clutter(b, 'tablet', { x: -26.5 + k * 0.5, y: GY, z: 11.6 + rr(R, -0.3, 0.3), rot: R() * TAU, seed: 300 + k, state: 'flat' });
  for (let k = 0; k < 4; k++) D.clutter(b, 'tablet', { x: -28.6 + k * 0.55, y: GY, z: 14.25, rot: 0, seed: 310 + k, state: 'lean' });
  // alcove A: shelves of tablets
  const A0 = -25.5, A1 = -21.5;
  b.push(); st(b, { mat: MAT.WOOD, tint: [0.7, 0.6, 0.5] });
  for (const xs of [A0 + 0.02, A1 - 0.32]) for (let k = 0; k < 4; k++) { const y = GY + 0.4 + k * 0.62; b.box(xs, y, 15.6, xs + 0.3, y + 0.035, 17.9); }
  b.pop();
  for (const xs of [A0 + 0.17, A1 - 0.17]) for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) if (R() < 0.75) tabletStack(b, xs, 15.95 + j * 0.55, PI / 2, 1 + Math.floor(R() * 4), { y: GY + 0.435 + k * 0.62, seed: 400 + k * 10 + j });
  for (let k = 0; k < 6; k++) D.clutter(b, 'tablet', { x: rr(R, A0 + 0.6, A1 - 0.6), y: GY, z: rr(R, 15.7, 17.6), rot: R() * TAU, seed: 330 + k, state: R() < 0.5 ? 'broken' : 'flat' });
  D.clutter(b, 'crate', { x: -23.5, y: GY, z: 17.4, rot: 0.2, seed: 340 });
  // ---- the choir: tiers of pews facing the nave, music stands, the conductor's lectern at the rail
  for (const bx of [-12, -6]) {
    for (let r = 0; r < 2; r++) pew(b, bx + rr(R, -0.05, 0.05), 10.45 + r * 0.9, rr(R, -0.02, 0.02), 3.4, { seed: bx * 3 + r, fallen: bx === -6 && r === 1 });
    for (let k = 0; k < 3; k++) musicStand(b, bx - 1.1 + k * 1.1, 9.8, rr(R, -0.2, 0.2), { fallen: R() < 0.25 });
  }
  pew(b, -1.2, 13.95, 0.05, 2.2, { seed: 77, fallen: false });   // one pew dragged to the mural wall
  D.clutter(b, 'lectern', { x: -9.0, y: GY, z: 9.75, rot: PI, seed: 350 });
  for (let k = 0; k < 14; k++) D.clutter(b, 'paperSheet', { x: rr(R, -14, -4), y: GY, z: rr(R, 9.6, 13.6), seed: 360 + k, tint: [0.75, 0.7, 0.58] });
  for (let k = 0; k < 6; k++) lib.decalFloor(b, PAINT, 'nave_sheet', rr(R, -14, -4), GY, rr(R, 9.7, 13.5), 0.28, 0.28, R() * TAU);
  // ---- the mural bay: one chair placed to look at it; candle stubs along the wall
  D.clutter(b, 'chair', { x: 1.4, y: GY, z: 13.5, rot: PI + 0.15, seed: 370 });
  for (let k = 0; k < 18; k++) candle(b, R, rr(R, -5, 5), GY, 14.3 + rr(R, -0.12, 0.1));
  // ---- the breach bay: a sighting tube on its tripod aimed up at the hole in the roof
  sightingTube(b, 6.2, 10.4, PI + 0.3, -1.05);
  D.clutter(b, 'stool', { x: 6.9, y: GY, z: 11.1, seed: 371 });
  // ---- the instrument alcove: armillary, the counting table on the wall, a desk of tablets
  armillary(b, 12.5, 16.6, GY);
  D.clutter(b, 'trestle', { x: 11.2, y: GY, z: 17.4, rot: 0, seed: 380 }); D.clutter(b, 'trestle', { x: 13.8, y: GY, z: 17.4, rot: 0, seed: 381 });
  D.clutter(b, 'plank', { x: 12.5, y: GY + 0.8, z: 17.4, rot: 0, seed: 382, l: 3.2 }); D.clutter(b, 'plank', { x: 12.5, y: GY + 0.8, z: 17.65, rot: 0.01, seed: 383, l: 3.2 });
  tabletStack(b, 11.3, 17.5, 0.1, 5, { y: GY + 0.83, seed: 384 }); D.clutter(b, 'books', { x: 13.6, y: GY + 0.83, z: 17.5, seed: 385, state: 'stack' }); D.clutter(b, 'lantern', { x: 12.8, y: GY + 0.83, z: 17.55, seed: 386, state: 'stand' });
  // ---- the work table of the observers (bays 10..20)
  D.clutter(b, 'trestle', { x: 15.6, y: GY, z: 13.95, rot: 0, seed: 390 }); D.clutter(b, 'trestle', { x: 18.4, y: GY, z: 13.95, rot: 0, seed: 391 });
  for (let k = 0; k < 3; k++) D.clutter(b, 'plank', { x: 17, y: GY + 0.8 + k * 0.001, z: 13.7 + k * 0.24, rot: 0, seed: 392 + k, l: 3.6 });
  D.clutter(b, 'papers', { x: 16.4, y: GY + 0.83, z: 13.85, seed: 396 }); tabletStack(b, 17.6, 13.85, 0.2, 4, { y: GY + 0.83, seed: 397 }); D.clutter(b, 'lantern', { x: 18.2, y: GY + 0.83, z: 14.1, seed: 398, state: 'stand' });
  D.clutter(b, 'chair', { x: 16.8, y: GY, z: 13.55, rot: PI + 0.1, seed: 399 }); D.clutter(b, 'chair', { x: 19.2, y: GY, z: 11.0, rot: 2.0, seed: 400, state: 'toppled' });
  for (let k = 0; k < 3; k++) D.clutter(b, 'crate', { x: 20.6 + k * 0.1, y: GY + k * 0.42, z: 14.1, rot: rr(R, -0.2, 0.2), seed: 401 + k });
  D.clutter(b, 'drum', { x: 28.9, y: GY, z: 13.9, seed: 404, state: 'stand' });
  for (let k = 0; k < 3; k++) D.clutter(b, 'bucket', { x: 28.6 + rr(R, -0.4, 0.4), y: GY, z: 12.8 + k * 0.4, seed: 405 + k });
}

function gaCamp(b, lib) {
  const D = lib.dress, R = rng(9090), GY = G.GY;
  // the watcher's camp: the best view in the temple, over the basin to the Sign and its beam
  D.campsite(b, { x: 24.2, z: 11.6, y: GY, rot: -0.12, seed: 21, fire: 'ring', extras: 0.55, quality: 22 });
  D.clutter(b, 'chair', { x: 23.4, y: GY, z: 9.8, rot: PI + 0.5, seed: 22 });
  D.clutter(b, 'bottle', { x: 22.9, y: GY, z: 9.65, seed: 23, state: 'stand' });
  for (let k = 0; k < 7; k++) candle(b, R, 22.4 + k * 0.5, GY + 1.06, 9.3 + rr(R, -0.04, 0.04));   // on the rail cap
  D.bunting(b, { a: [22.05, GY + 1.6, 9.35], c: [25.95, GY + 1.5, 9.35], sag: 0.45, seed: 24 });
  D.clothHang(b, { rail: { a: [22.2, GY + 1.9, 13.9], c: [25.6, GY + 1.9, 13.9], hooks: 9 }, w: 3.8, h: 1.9, seed: 26, tint: [0.62, 0.22, 0.16], pattern: 'blanket', quality: 30, floor: GY });
  D.rope(b, { a: [22.1, GY + 1.9, 13.9], c: [22.0, GY + 2.6, 14.45], sag: 0.05 });
  D.rope(b, { a: [25.7, GY + 1.9, 13.9], c: [26.0, GY + 2.6, 14.45], sag: 0.05 });
  D.duffel(b, { x: 27.3, z: 12.6, y: GY, rot: 1.2, seed: 28 });
}

let GPILE = null;
function gaRail(b, lib) {
  const R = rng(6060), GY = G.GY, ZS = G.ZS, D = lib.dress;
  const z0 = ZS, z1 = ZS + 0.3;
  const railRun = (xa, xb, capOn = true) => {
    st(b, { mat: MAT.BRONZE, tint: [0.8, 0.72, 0.56] });
    b.box(xa, GY + 0.16, z0 + 0.1, xb, GY + 0.2, z0 + 0.2, '-y');
    for (let x = xa + 0.08; x < xb - 0.04; x += 0.14) b.box(x - 0.014, GY + 0.2, z0 + 0.136, x + 0.014, GY + 0.92, z0 + 0.164, '-y+y');
    b.box(xa, GY + 0.92, z0 + 0.1, xb, GY + 0.96, z0 + 0.2, '');
    if (capOn) { st(b, { mat: MAT.TRAVERTINE, tint: [0.97, 0.94, 0.88] }); b.box(xa, GY + 0.96, z0 - 0.03, xb, GY + 1.06, z1 + 0.03, ""); }
  };
  for (const [xa, xb] of G.BAYS) {
    st(b, { mat: MAT.CONCRETE_SMOOTH, tint: [0.95, 0.93, 0.9] }); b.box(xa, GY, z0, xb, GY + 0.16, z1, '-y');
    b.collide(xa, GY, z0 - 0.05, xb, GY + 1.1, z1 + 0.05);
    if (xa === -20) {   // the broken bay
      railRun(xa, -19.25); railRun(-17.35, xb);
      st(b, { mat: MAT.BRONZE, tint: [0.8, 0.72, 0.56] });
      for (let k = 0; k < 6; k++) { const x = -19.1 + k * 0.3 + rr(R, -0.05, 0.05), lean = rr(R, 0.3, 1.3); tubeN(b, [[x, GY + 0.16, z0 + 0.15], [x + rr(R, -0.1, 0.1), GY + 0.5, z0 + 0.15 - 0.25 * lean], [x + rr(R, -0.15, 0.15), GY + 0.6 - 0.3 * lean, z0 - 0.5 * lean]], 0.014, { segs: 4 }); }
      tubeN(b, [[-19.25, GY + 0.94, z0 + 0.15], [-18.6, GY + 0.7, z0 - 0.3], [-18.0, GY + 0.1, z0 - 0.55], [-17.8, GY - 0.6, z0 - 0.5]], 0.02, { segs: 5 });
      // the barricade: rubble, a pew on its side, planks, a rope with rags
      GPILE = D.rubblePile(b, { x: -18.3, z: 9.95, y: GY, rx: 1.15, rz: 0.55, h: 0.55, seed: 41, slabs: 1, density: 90 });
      pew(b, -18.4, 10.9, 0.1, 2.4, { seed: 42, fallen: true });
      D.clutter(b, 'plank', { x: -18.3, y: GY + 0.35, z: 9.8, rot: 0.15, seed: 43, l: 2.6 });
      D.rope(b, { a: [-20.0, GY + 1.0, 9.6], c: [-16.0, GY + 1.0, 9.6], sag: 0.15 });
      for (let k = 0; k < 4; k++) D.clothHang(b, { pins: [[-19.2 + k * 0.6, GY + 0.92, 9.6], [-19.12 + k * 0.6, GY + 0.92, 9.6]], w: 0.08, h: 0.4, seed: 44 + k, tint: [0.75, 0.15, 0.1], quality: 8, floor: GY });
      continue;
    }
    railRun(xa, xb);
  }
}

function gaBanners(b, lib) {
  const T = BANNER_TINTS, GY = G.GY, ZS = G.ZS, y = GY + 1.02, z = ZS - 0.18;
  const col = (x) => [{ type: 'box', c: [x, GY - 0.4, ZS + 0.3], h: [2.0, 1.5, 0.32], round: 0.01 }, { type: 'box', c: [x, GY - 0.21, ZS - 0.06], h: [2.0, 0.12, 0.08], round: 0.01 }];
  hangBanner(b, lib, { x: 0, z, y, w: 1.6, len: 5.6, tint: T.red, seed: 51, colliders: col(0), emblem: 'glyph14', floor: 0 });
  hangBanner(b, lib, { x: 6, z, y, w: 1.4, len: 4.6, tint: T.cream, seed: 52, tear: 0.7, colliders: col(6), floor: 0 });
  hangBanner(b, lib, { x: 12, z, y, w: 1.6, len: 6.0, tint: T.blue, seed: 53, colliders: col(12), emblem: 'glyph7', floor: 0 });
  hangBanner(b, lib, { x: 18, z, y, w: 1.5, len: 5.2, tint: T.ochre, seed: 54, tear: 0.45, drop: 0.5, colliders: col(18), floor: 0 });
  hangBanner(b, lib, { x: -24, z, y, w: 1.5, len: 5.8, tint: T.black, seed: 55, colliders: col(-24), emblem: 'glyph1', floor: 0 });
}

function gaLamps(b) {
  const GC = G.GC;
  [-27, -21, -15, -9, -3, 3, 9, 15, 21, 27].forEach((x, i) => pendantLamp(b, x, GC - 0.45, 12.8, i * 0.9, { kind: i === 4 ? 'stub' : i === 7 ? 'askew' : 'ok', rod: i === 7 ? 1.6 : 0.6 }));
  b.push(); st(b, { mat: MAT.IRON_PAINTED, tint: [1, 1, 1] });
  tubeN(b, [[-29.9, GC - 0.06, 14.2], [29.9, GC - 0.06, 14.2]], 0.035, { segs: 6 });
  for (let x = -28.5; x < 29; x += 3) b.box(x - 0.04, GC - 0.1, 14.15, x + 0.04, GC, 14.5);
  b.pop();
}

function gaFlora(b, lib) {
  const F = lib.flora; if (!F) return;
  const GY = G.GY;
  // leaves blown up from the breach and drifted against the rail and the back wall
  F.leafLitter(b, { x0: -1, z0: 9.5, x1: 16, z1: 14.45, y: GY + 0.003, density: 0.45, seed: 71, mask: (x, z) => Math.max(Math.max(0, 1 - (z - 9.5) / 1.2), Math.max(0, 1 - (14.45 - z) / 0.8)) * Math.exp(-Math.abs(x - 7) / 6) });
  F.leafLitter(b, { x0: -29.95, z0: 13.6, x1: -26, z1: 14.45, y: GY + 0.003, density: 0.5, seed: 72 });
  F.mossClumps(b, { x0: 3.0, z0: 9.5, x1: 9.0, z1: 10.0, y: GY, density: 0.4, seed: 73 });
  F.fern(b, { x: 4.4, y: GY + 0.16, z: 9.3, seed: 74, size: 0.6 });
  F.weeds(b, { x0: 4.0, z0: 9.5, x1: 8.0, z1: 9.9, y: GY, density: 0.4, seed: 75 });
}

function gaDecals(b, lib) {
  const R = rng(7171), { decalX, decalZ, decalFloor } = lib, GY = G.GY, ZA = L.ZA;
  decalZ(b, PAINT, 'nave_mural', 0, GY + 1.55, ZA, 8.0, 2.0, -1);
  decalZ(b, PAINT, 'nave_hymn', -9, GY + 2.2, L.ZP + 2, 0.6, 0.9, 1);
  decalZ(b, PAINT, 'nave_rules1', 17.0, GY + 1.75, ZA, 0.8, 1.28, -1);
  decalZ(b, PAINT, 'nave_count1', 12.5, GY + 1.7, 18.0, 1.2, 0.9, -1);
  decalZ(b, PAINT, 'nave_mark1', 24.6, GY + 2.0, ZA, 1.5, 1.0, -1);
  decalZ(b, PAINT, 'nave_plaque4', -18.0, GY + 2.2, L.ZP + 2 - 0.001, 0.6, 0.3, 1);
  decalZ(b, PAINT, 'nave_plaque4', -18.0, GY + 1.5, ZA, 0.6, 0.3, -1);
  decalZ(b, PAINT, 'nave_notice2', -21.2, GY + 1.5, ZA, 0.48, 0.64, -1);
  decalZ(b, PAINT, 'nave_notice3', 9.0, GY + 1.6, L.ZP + 2, 0.5, 0.66, 1);
  decalZ(b, PAINT, 'nave_notice4', 19.5, GY + 1.55, ZA, 0.5, 0.66, -1);
  decalZ(b, PAINT, 'graf4', -1, GY + 0.8, L.ZP + 2, 1.6, 0.8, 1);
  decalZ(b, PAINT, 'nave_count2', 27.5, GY + 1.6, ZA, 1.0, 0.75, -1);
  for (let i = 0; i < 14; i++) decalZ(b, PAINT, 'streak' + (1 + i % 4), rr(R, -29, 29), GY + 3.3, ZA, rr(R, 0.3, 0.9), rr(R, 2.4, 3.6), -1);
  for (let i = 0; i < 10; i++) decalFloor(b, PAINT, 'blot' + (1 + i % 4), rr(R, -28, 28), GY, rr(R, 11.3, 14.1), rr(R, 1, 2.4), rr(R, 1, 2.4), R() * TAU);
  for (let i = 0; i < 8; i++) decalFloor(b, ENGR, 'crack' + (1 + i % 3), rr(R, -28, 28), GY, rr(R, 11.3, 14.1), rr(R, 1.2, 2.2), rr(R, 0.6, 1.1), R() * TAU);
  decalFloor(b, PAINT, 'blot2', 24.6, GY, 11.6, 1.6, 1.6, 0.4);
}

/** Dress the gallery. */
export function dressGallery(b, lib) {
  const depth = b.stack.length; b.push();
  part(b, 'rail', () => gaRail(b, lib), true);
  part(b, 'furniture', () => gaFurniture(b, lib), true);
  part(b, 'camp', () => gaCamp(b, lib));
  part(b, 'banners', () => gaBanners(b, lib));
  part(b, 'lamps', () => gaLamps(b), true);
  part(b, 'flora', () => gaFlora(b, lib));
  part(b, 'decals', () => gaDecals(b, lib));
  part(b, 'debris', () => lib.dress.scatterDebris(b, { x0: -29.95, z0: 9.5, x1: 29.95, z1: 14.45, y: G.GY + 0.002, density: 3, seed: 81, avoid: Array.from({ length: 10 }, (_, i) => [-28.05 + 6 * i, 8.9, -25.95 + 6 * i, 11.05]),
    drift: { walls: [[-30, 14.48, 30, 14.48], [-30, 9.48, 30, 9.48]], width: 0.5, amp: 4 }, lanes: [[[-29.9, 12.4], [29.9, 12.4]]], laneWidth: 0.8, quality: 0.8 }));
  b.pop();
  if (b.stack.length !== depth) throw new Error('props: builder stack imbalance (gallery)');
  if (!GPILE) return { grid: null };
  const x0 = -19.8, z0 = 9.3, d = 0.1, nx = 32, nz = 18, data = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) data.push(+Math.max(G.GY, GPILE.heightAt(x0 + i * d, z0 + j * d)).toFixed(3));
  return { grid: { x0, z0, d, nx, nz, data, surf: 'rubble' } };
}
