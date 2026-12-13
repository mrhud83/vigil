// world/dressing.js — "set dressing" geometry library for Hollow Sun.
// Cloth (position-based solver run at build time), debris scatter, rubble, clutter props.
// Pure JS, no deps, deterministic from seeds. Runs in Node (bake) and in the browser (tools/dressview.html).
// Conventions follow world/kit.js: metres, Y up, CCW = outward, UVs in metres for material layers.
// Every exported generator restores the Builder state (push/pop) before returning.
//
// QUICK API (see each function's comment for every option):
//   Cloth core:   simulateCloth(spec) -> sim       emitCloth(b, sim, o)
//   Cloth items:  clothDrop  clothHang  bedroll  duffel  sandbag  sack  ragPile  bunting  rope  cable  tarpLeanTo
//   Debris:       scatterDebris  debrisPiece  rubblePile  fallenSlab  brokenColumnDrum
//   Clutter:      clutter(b, kind, o)  CLUTTER_KINDS  campsite  shrineOfferings  workSite
//   Misc:         DSTAT (triangle / timing counters per generator), resetStats()
import { GROUP, FLAG, rng, V } from './kit.js';
import { MAT, MATS } from './defs.js';

// ------------------------------------------------------------------------------------------------
// helpers
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rr = (R, a, b) => a + (b - a) * R();
const pick = (R, arr) => arr[Math.min(arr.length - 1, Math.floor(R() * arr.length))];
const gauss = (R) => (R() + R() + R() + R() - 2) * 1.73;
const { sub, add, mul, cross, dot, len, norm } = V;
const hash2 = (ix, iz, s) => { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function vnoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(ix, iz, seed), hash2(ix + 1, iz, seed), u), lerp(hash2(ix, iz + 1, seed), hash2(ix + 1, iz + 1, seed), u), v);
}
function fbm(x, z, seed, oct = 3) { let s = 0, a = 1, f = 1, t = 0; for (let o = 0; o < oct; o++) { s += a * vnoise(x * f + o * 17.3, z * f - o * 9.1, seed + o * 101); t += a; a *= 0.5; f *= 2.03; } return s / t; }
const seedOf = (s, k = 0) => ((s ?? 1) * 7919 + k * 104729 + 13) >>> 0;

/** Material lookup that works before and after the extra layers exist. */
const M = (name, fb) => (MAT[name] ?? MAT[fb] ?? 0);
const MT = {
  get FABRIC() { return M('FABRIC', 'PLASTIC'); }, get PLASTIC() { return M('PLASTIC', 'FABRIC'); },
  get PAPER() { return M('PAPER', 'FABRIC'); }, get WOOD() { return M('WOOD', 'BARK'); }, get BARK() { return M('BARK', 'WOOD'); },
  get RUST() { return M('RUST_STEEL', 'BLACK'); }, get IRON() { return M('IRON_PAINTED', 'RUST_STEEL'); }, get BRONZE() { return M('BRONZE', 'RUST_STEEL'); },
  get RUBBLE() { return M('RUBBLE', 'CONCRETE_ROUGH'); }, get GRAVEL() { return M('GRAVEL', 'RUBBLE'); }, get SOIL() { return M('SOIL', 'RUBBLE'); },
  get CONC() { return M('CONCRETE_ROUGH', 'RUBBLE'); }, get CONC_SM() { return M('CONCRETE_SMOOTH', 'CONCRETE_ROUGH'); }, get SPALL() { return M('CONCRETE_SPALLED', 'CONCRETE_ROUGH'); },
  get BRICK() { return M('BRICK', 'RUBBLE'); }, get TILE() { return M('TILE_GLAZED', 'TRAVERTINE'); }, get TILE_FLOOR() { return M('TILE_FLOOR', 'FLOOR_STONE'); },
  get PLASTER() { return M('PLASTER_PEEL', 'CONCRETE_SMOOTH'); }, get TRAV() { return M('TRAVERTINE', 'CONCRETE_SMOOTH'); }, get MARBLE() { return M('MARBLE_VEINED', 'TRAVERTINE'); },
  get STONE() { return M('FLOOR_STONE', 'CONCRETE_SMOOTH'); }, get BLACK() { return M('BLACK', 'MARBLE_BLACK'); }, get GLASS() { return M('GLASS', 'PLASTIC'); },
  get MOSS() { return M('MOSS', 'GROUND_EXT'); }, get TERRAZZO() { return M('TERRAZZO', 'FLOOR_STONE'); },
};
export { MT as DRESS_MATS };

export const DSTAT = {};
export function resetStats() { for (const k in DSTAT) delete DSTAT[k]; }
const triCount = (b) => b.groups.reduce((s, g) => s + g.f.length, 0);
/** wraps a generator: push/pop, triangle + timing stats */
function wrap(name, fn) {
  return function (b, ...args) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now()), n0 = triCount(b), depth = b.stack.length;
    b.push();
    let r;
    try { r = fn(b, ...args); } finally { while (b.stack.length > depth + 1) b.pop(); b.pop(); }
    const s = DSTAT[name] || (DSTAT[name] = { calls: 0, tris: 0, ms: 0 });
    s.calls++; s.tris += triCount(b) - n0; s.ms += (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return r;
  };
}
const setT = (b, t) => (Array.isArray(t) ? b.tint(t[0], t[1], t[2]) : b.tint(t ?? 1));
const shade = (t, k) => [t[0] * k, t[1] * k, t[2] * k];
const jitT = (R, t, a = 0.08) => { const k = 1 + (R() - 0.5) * 2 * a; return [t[0] * k * (1 + (R() - 0.5) * a * 0.5), t[1] * k, t[2] * k * (1 + (R() - 0.5) * a * 0.5)]; };

// rotate vector around unit axis k by angle a
function rotAx(v, k, a) { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v); const cr = cross(k, v); return [v[0] * c + cr[0] * s + k[0] * d * (1 - c), v[1] * c + cr[1] * s + k[1] * d * (1 - c), v[2] * c + cr[2] * s + k[2] * d * (1 - c)]; }
const rotYv = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };

// ------------------------------------------------------------------------------------------------
// mesh helpers
/** Polygon prism: outline [[x,z],...] CCW seen from +y, from y0 to y1. topMat/sideMat optional. Flat normals. */
function prism(b, pts, y0, y1, o = {}) {
  let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; ar += a[0] * c[1] - c[0] * a[1]; }
  if (ar < 0) pts = pts.slice().reverse();
  const n = pts.length;
  if (o.topMat != null) b.mat(o.topMat);
  for (let i = 1; i < n - 1; i++) b.tri([pts[0][0], y1, pts[0][1]], [pts[i + 1][0], y1, pts[i + 1][1]], [pts[i][0], y1, pts[i][1]]);
  if (o.sideMat != null) b.mat(o.sideMat);
  if (!o.noBottom) for (let i = 1; i < n - 1; i++) b.tri([pts[0][0], y0, pts[0][1]], [pts[i][0], y0, pts[i][1]], [pts[i + 1][0], y0, pts[i + 1][1]]);
  for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; b.quad([c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]]); }
}
/** generic convex-ish hull from two rings (bottom & top), each [[x,y,z],...] same count, CCW from above. Flat. */
function loft2(b, lo, hi, capLo = true, capHi = true) {
  const n = lo.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.quad(lo[j], lo[i], hi[i], hi[j]); }
  if (capHi) for (let i = 1; i < n - 1; i++) b.tri(hi[0], hi[i + 1], hi[i]);
  if (capLo) for (let i = 1; i < n - 1; i++) b.tri(lo[0], lo[i], lo[i + 1]);
}
/** irregular polygon outline, n points, radius r with jitter, elongation ex */
function jagPoly(R, n, r, jit = 0.35, ex = 1) {
  const out = [], a0 = R() * TAU;
  for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - 0.5) * 0.6) / n * TAU, rad = r * (1 - jit + R() * jit * 1.6); out.push([Math.cos(a) * rad * ex, Math.sin(a) * rad]); }
  return out;
}
/** lathe that also writes the INNER wall (wall thickness), profile [[r,y]...] outer bottom->top; th thickness; inner goes back down to floorY */
function latheShell(b, prof, th, o = {}) {
  const segs = o.segs || 16, top = prof[prof.length - 1];
  const inner = [];
  for (let i = prof.length - 1; i >= 0; i--) { const [r, y] = prof[i]; if (y < (o.floorY ?? prof[0][1] + th)) break; inner.push([Math.max(0.001, r - th), y]); }
  const lip = [[top[0] - th * 0.5, top[1] + th * 0.35]];
  const full = prof.concat(lip, inner);
  if (o.bottom !== false) full.unshift([0.0001, prof[0][1]]);
  const lastIn = inner[inner.length - 1];
  if (lastIn && o.floor !== false) full.push([0.0001, lastIn[1]]);
  b.lathe(full, { segs, x: o.x || 0, y: o.y || 0, z: o.z || 0 });
}
/** closed lathe (solid): adds axis points at both ends */
function latheSolid(b, prof, o = {}) {
  const p = prof.slice();
  if (p[0][0] > 0.0005) p.unshift([0.0001, p[0][1]]);
  if (p[p.length - 1][0] > 0.0005) p.push([0.0001, p[p.length - 1][1]]);
  b.lathe(p, o);
}
/** torus-ish ring of tube (handle loops etc.) in plane spanned by u,v around centre c */
function ringPts(c, u, v, r, n = 12, a0 = 0, a1 = TAU) { const out = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push(add(c, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); } return out; }
/** catenary-ish curve between a and c with mid sag, n points */
function catenary(a, c, sag, n = 16, k = 1.4) {
  const out = [], ck = Math.cosh(k);
  for (let i = 0; i <= n; i++) { const t = i / n, f = (Math.cosh(k * (2 * t - 1)) - ck) / (ck - 1); out.push([lerp(a[0], c[0], t), lerp(a[1], c[1], t) + f * sag, lerp(a[2], c[2], t)]); }
  return out;
}
/** smooth closed-ish grid surface: P[i][j] positions, emits quads with averaged normals. uvFn(i,j)->[u,v] */
function gridSurf(b, P, uvFn, flip = false) {
  const ni = P.length, nj = P[0].length, N = [];
  for (let i = 0; i < ni; i++) { N.push([]); for (let j = 0; j < nj; j++) { const a = P[Math.min(i + 1, ni - 1)][j], c = P[Math.max(i - 1, 0)][j], d = P[i][Math.min(j + 1, nj - 1)], e = P[i][Math.max(j - 1, 0)]; let n = norm(cross(sub(a, c), sub(d, e))); if (flip) n = mul(n, -1); N[i].push(n); } }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const pts = q.map(([a, c]) => P[a][c]), ns = q.map(([a, c]) => N[a][c]), uv = uvFn ? q.map(([a, c]) => uvFn(a, c)) : null;
    if (flip) b.quad(pts[0], pts[3], pts[2], pts[1], uv && [uv[0], uv[3], uv[2], uv[1]], [ns[0], ns[3], ns[2], ns[1]]);
    else b.quad(pts[0], pts[1], pts[2], pts[3], uv, ns);
  }
}

// ================================================================================================
// CLOTH SOLVER — position-based dynamics (Verlet integration + Gauss-Seidel distance constraints)
// ================================================================================================
// A ClothSim holds any number of particle grids ("patches") plus optional closed "balloon" meshes.
// Constraints: structural (stretch), shear (diagonals), bend (skip-one distance), optional volume.
// Collisions: ground plane or height function, spheres, capsules, rounded oriented boxes, pins.
// Friction is applied once per step from the contact normal. Self-collision ("self-thickness")
// uses a spatial hash on particles and ignores pairs that are close in rest space.
//
// Collider specs (world space):
//   { type:'sphere', c:[x,y,z], r }
//   { type:'capsule', a:[x,y,z], b:[x,y,z], r }
//   { type:'box', c:[x,y,z], h:[hx,hy,hz], rot (yaw, rad), round (edge radius, m) }
//   { type:'plane', y }                         (extra floor, e.g. a step or a table top: infinite)
export class ClothSim {
  constructor() {
    this.n = 0; this._p = []; this._w = []; this._u = []; this._pid = [];
    this._c = []; this.patches = []; this.balloons = [];
  }
  addParticle(p, w = 1, u = [0, 0], pid = -1) { this._p.push(p[0], p[1], p[2]); this._w.push(w); this._u.push(u[0], u[1]); this._pid.push(pid); return this.n++; }
  link(i, j, k = 1, rest = null) {
    if (i < 0 || j < 0) return;
    const R = rest ?? Math.hypot(this._u[i * 2] - this._u[j * 2], this._u[i * 2 + 1] - this._u[j * 2 + 1]);
    this._c.push(i, j, R, k);
  }
  /** grid patch. nx,ny = particle counts; du,dv rest spacing (m); pos(i,j) -> initial [x,y,z]; alive(i,j) -> bool */
  addGrid(o) {
    const { nx, ny, du, dv } = o, pid = this.patches.length, idx = new Int32Array(nx * ny).fill(-1);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (o.alive && !o.alive(i, j)) continue;
      idx[j * nx + i] = this.addParticle(o.pos(i, j), o.mass ? 1 / o.mass : 1, [i * du, j * dv], pid);
    }
    const I = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1 : idx[j * nx + i]);
    const ks = o.stretch ?? 1, kh = o.shear ?? 0.9, kb = o.bend ?? 0.25;
    const pass = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = I(i, j); if (a < 0) continue; pass.push([a, I(i + 1, j), ks], [a, I(i, j + 1), ks]); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = I(i, j); if (a < 0) continue; pass.push([a, I(i + 1, j + 1), kh], [I(i + 1, j), I(i, j + 1), kh]); }
    if (kb > 0) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = I(i, j); if (a < 0) continue; pass.push([a, I(i + 2, j), kb], [a, I(i, j + 2), kb]); }
    const Pp = this._p, dI = (a, c) => Math.hypot(Pp[a * 3] - Pp[c * 3], Pp[a * 3 + 1] - Pp[c * 3 + 1], Pp[a * 3 + 2] - Pp[c * 3 + 2]);
    for (const [a, c, k] of pass) if (a >= 0 && c >= 0) this.link(a, c, k, o.restFromPos ? dI(a, c) : null);
    const patch = { pid, nx, ny, du, dv, idx, I, o };
    this.patches.push(patch);
    return patch;
  }
  /** closed balloon from a lat-long parametrisation: pos(i,j) for i in 0..ni-1 (around), j in 0..nj-1 (pole to pole, inclusive poles). */
  addBalloon(o) {
    const { ni, nj } = o, pid = -2 - this.balloons.length, idx = [];
    const p0 = this.addParticle(o.pos(0, 0), 1, [0, 0], pid);
    for (let j = 1; j < nj - 1; j++) { const row = []; for (let i = 0; i < ni; i++) row.push(this.addParticle(o.pos(i, j), 1, [0, 0], pid)); idx.push(row); }
    const p1 = this.addParticle(o.pos(0, nj - 1), 1, [0, 0], pid);
    const P = this._p, D = (a, c) => Math.hypot(P[a * 3] - P[c * 3], P[a * 3 + 1] - P[c * 3 + 1], P[a * 3 + 2] - P[c * 3 + 2]);
    const L = (a, c, k) => this.link(a, c, k, D(a, c) * (o.slack ?? 1));
    const rows = idx.length, ks = o.stretch ?? 1, kb = o.bend ?? 0.15;
    for (let r = 0; r < rows; r++) for (let i = 0; i < ni; i++) {
      const a = idx[r][i], e = idx[r][(i + 1) % ni];
      L(a, e, ks); if (kb > 0) L(a, idx[r][(i + 2) % ni], kb);
      if (r + 1 < rows) { L(a, idx[r + 1][i], ks); L(a, idx[r + 1][(i + 1) % ni], ks * 0.9); L(e, idx[r + 1][i], ks * 0.9); if (kb > 0 && r + 2 < rows) L(a, idx[r + 2][i], kb); }
    }
    for (let i = 0; i < ni; i++) { L(p0, idx[0][i], ks); L(p1, idx[rows - 1][i], ks); }
    // triangle list for volume
    const T = [];
    for (let i = 0; i < ni; i++) { const i1 = (i + 1) % ni; T.push(p0, idx[0][i1], idx[0][i]); T.push(p1, idx[rows - 1][i], idx[rows - 1][i1]); }
    for (let r = 0; r < rows - 1; r++) for (let i = 0; i < ni; i++) { const i1 = (i + 1) % ni; const a = idx[r][i], c = idx[r][i1], d = idx[r + 1][i1], e = idx[r + 1][i]; T.push(a, c, d, a, d, e); }
    const bl = { pid, ni, nj, idx, p0, p1, tris: new Int32Array(T), vol0: 0, target: o.volume ?? 1, k: o.pressure ?? 1 };
    this.balloons.push(bl);
    return bl;
  }
  pin(i, p = null) { if (i < 0) return; this._w[i] = 0; if (p) { this._p[i * 3] = p[0]; this._p[i * 3 + 1] = p[1]; this._p[i * 3 + 2] = p[2]; } }

  _volume(bl, P) { const T = bl.tris; let v = 0; for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); } return v / 6; }

  /**
   * run(o): steps (default 300), iters (5), dt (1/90 s), gravity (-9.81), damping (0.985), friction (0..1, 0.7),
   * thickness (collision offset, m), self (self-collision radius m, 0 = off), selfEvery (steps, 2), colliders [],
   * ground (y, default 0, null = none), groundFn(x,z)->y, drag (0..1 per-step loss of normal velocity: air resistance), wind [x,y,z] (m/s² equivalent, aerodynamic), gust (0..1),
   * force(i, P, step) -> [fx,fy,fz] | null extra accel, onStep(step), maxMove (clamp per step), sleep (stop when settled)
   */
  run(o = {}) {
    const n = this.n, P = this.P = Float64Array.from(this._p), O = Float64Array.from(this._p), W = Float64Array.from(this._w), U = Float64Array.from(this._u), PID = Int32Array.from(this._pid);
    const C = this._c, mC = C.length / 4, CI = new Int32Array(mC * 2), CR = new Float64Array(mC), CK = new Float64Array(mC);
    for (let k = 0; k < mC; k++) { CI[k * 2] = C[k * 4]; CI[k * 2 + 1] = C[k * 4 + 1]; CR[k] = C[k * 4 + 2]; CK[k] = C[k * 4 + 3]; }
    const steps = o.steps ?? 300, iters = o.iters ?? 5, dt = o.dt ?? 1 / 90, g = (o.gravity ?? -9.81) * dt * dt, damp = o.damping ?? 0.985;
    const fr = o.friction ?? 0.7, th = o.thickness ?? 0.006, gy = o.ground === undefined ? 0 : o.ground, gFn = o.groundFn || null;
    const maxMove = o.maxMove ?? 0.05;
    const cols = (o.colliders || []).map((c) => {
      if (c.type === 'box') return { ...c, cs: Math.cos(c.rot || 0), sn: Math.sin(c.rot || 0), round: c.round || 0 };
      if (c.type === 'capsule') { const d = sub(c.b, c.a); return { ...c, d, dd: dot(d, d) || 1e-9 }; }
      return c;
    });
    const CN = new Float32Array(n * 3), contact = new Uint8Array(n);
    for (const bl of this.balloons) bl.vol0 = this._volume(bl, P);
    // wind: a number means strength along +z (callers usually pass a vector)
    if (typeof o.wind === 'number') o = { ...o, wind: o.wind ? [0, 0, o.wind] : null };
    // wind normals
    const NRM = (o.wind || o.drag) ? new Float32Array(n * 3) : null, drag = o.drag || 0;
    const computeNormals = () => {
      NRM.fill(0);
      for (const pt of this.patches) { const { nx, ny, I } = pt; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = I(i, j); if (a < 0) continue;
        let r = I(i + 1, j), l = I(i - 1, j), u = I(i, j + 1), d = I(i, j - 1); if (r < 0) r = a; if (l < 0) l = a; if (u < 0) u = a; if (d < 0) d = a;
        const ex = P[r * 3] - P[l * 3], ey = P[r * 3 + 1] - P[l * 3 + 1], ez = P[r * 3 + 2] - P[l * 3 + 2], fx = P[u * 3] - P[d * 3], fy = P[u * 3 + 1] - P[d * 3 + 1], fz = P[u * 3 + 2] - P[d * 3 + 2];
        let cx = ey * fz - ez * fy, cy = ez * fx - ex * fz, cz = ex * fy - ey * fx; const L = Math.hypot(cx, cy, cz) || 1; NRM[a * 3] = cx / L; NRM[a * 3 + 1] = cy / L; NRM[a * 3 + 2] = cz / L;
      } }
    };
    // spatial hash for self collision
    const sr = o.self || 0, selfEvery = o.selfEvery ?? 2, HS = 1 << 15, cellStart = new Int32Array(HS + 1), cellEnt = new Int32Array(n);
    const hcell = (x, y, z) => ((Math.imul(x, 92837111) ^ Math.imul(y, 689287499) ^ Math.imul(z, 283923481)) >>> 0) & (HS - 1);
    const selfCollide = () => {
      const inv = 1 / sr; cellStart.fill(0);
      for (let i = 0; i < n; i++) cellStart[hcell(Math.floor(P[i * 3] * inv), Math.floor(P[i * 3 + 1] * inv), Math.floor(P[i * 3 + 2] * inv))]++;
      let s = 0; for (let h = 0; h < HS; h++) { s += cellStart[h]; cellStart[h] = s; } cellStart[HS] = s;
      for (let i = 0; i < n; i++) { const h = hcell(Math.floor(P[i * 3] * inv), Math.floor(P[i * 3 + 1] * inv), Math.floor(P[i * 3 + 2] * inv)); cellEnt[--cellStart[h]] = i; }
      const r2 = sr * sr, excl2 = (sr * 2.2) ** 2;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], cx = Math.floor(x * inv), cy = Math.floor(y * inv), cz = Math.floor(z * inv);
        for (let ax = -1; ax <= 1; ax++) for (let ay = -1; ay <= 1; ay++) for (let az = -1; az <= 1; az++) {
          const h = hcell(cx + ax, cy + ay, cz + az);
          for (let e = cellStart[h], e1 = cellStart[h + 1]; e < e1; e++) {
            const j = cellEnt[e]; if (j <= i) continue;
            const dx = P[j * 3] - x, dy = P[j * 3 + 1] - y, dz = P[j * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= r2 || d2 < 1e-12) continue;
            if (PID[i] === PID[j] && PID[i] >= 0) { const du = U[i * 2] - U[j * 2], dv = U[i * 2 + 1] - U[j * 2 + 1]; if (du * du + dv * dv < excl2) continue; }
            if (PID[i] === PID[j] && PID[i] < -1) continue;
            const wi = W[i], wj = W[j], ws = wi + wj; if (ws === 0) continue;
            const d = Math.sqrt(d2), c = (sr - d) / d / ws;
            P[i * 3] -= dx * c * wi; P[i * 3 + 1] -= dy * c * wi; P[i * 3 + 2] -= dz * c * wi;
            P[j * 3] += dx * c * wj; P[j * 3 + 1] += dy * c * wj; P[j * 3 + 2] += dz * c * wj;
            // self friction: damp relative tangential motion a little
            for (let k = 0; k < 3; k++) { const vi = P[i * 3 + k] - O[i * 3 + k], vj = P[j * 3 + k] - O[j * 3 + k], m = (vi + vj) * 0.5; P[i * 3 + k] -= (vi - m) * 0.25 * (wi > 0); P[j * 3 + k] -= (vj - m) * 0.25 * (wj > 0); }
          }
        }
      }
    };
    const collide = (i) => {
      if (W[i] === 0) return;
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const floor = gFn ? gFn(x, z) : gy;
      if (floor !== null && y < floor + th) { y = floor + th; contact[i] = 1; CN[i * 3] = 0; CN[i * 3 + 1] = 1; CN[i * 3 + 2] = 0; }
      for (let k = 0; k < cols.length; k++) {
        const c = cols[k];
        if (c.type === 'sphere') {
          const dx = x - c.c[0], dy = y - c.c[1], dz = z - c.c[2], d = Math.hypot(dx, dy, dz), R = c.r + th;
          if (d < R && d > 1e-9) { const s = R / d; x = c.c[0] + dx * s; y = c.c[1] + dy * s; z = c.c[2] + dz * s; contact[i] = 1; CN[i * 3] = dx / d; CN[i * 3 + 1] = dy / d; CN[i * 3 + 2] = dz / d; }
        } else if (c.type === 'capsule') {
          let t = ((x - c.a[0]) * c.d[0] + (y - c.a[1]) * c.d[1] + (z - c.a[2]) * c.d[2]) / c.dd; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = c.a[0] + c.d[0] * t, qy = c.a[1] + c.d[1] * t, qz = c.a[2] + c.d[2] * t, dx = x - qx, dy = y - qy, dz = z - qz, d = Math.hypot(dx, dy, dz), R = c.r + th;
          if (d < R && d > 1e-9) { const s = R / d; x = qx + dx * s; y = qy + dy * s; z = qz + dz * s; contact[i] = 1; CN[i * 3] = dx / d; CN[i * 3 + 1] = dy / d; CN[i * 3 + 2] = dz / d; }
        } else if (c.type === 'box') {
          const rx = x - c.c[0], ry = y - c.c[1], rz = z - c.c[2];
          const lx = rx * c.cs - rz * c.sn, lz = rx * c.sn + rz * c.cs, ly = ry; // into box frame (rotY(-rot))
          const hx = c.h[0] - c.round, hy = c.h[1] - c.round, hz = c.h[2] - c.round, R = c.round + th;
          const qx = clamp(lx, -hx, hx), qy = clamp(ly, -hy, hy), qz = clamp(lz, -hz, hz);
          let dx = lx - qx, dy = ly - qy, dz = lz - qz, d = Math.hypot(dx, dy, dz), nlx, nly, nlz, ox, oy, oz;
          if (d > 1e-9) { if (d >= R) continue; const s = R / d; ox = qx + dx * s; oy = qy + dy * s; oz = qz + dz * s; nlx = dx / d; nly = dy / d; nlz = dz / d; }
          else { // inside core box: push out along least penetration
            const px = hx - Math.abs(lx), py = hy - Math.abs(ly), pz = hz - Math.abs(lz);
            ox = lx; oy = ly; oz = lz; nlx = nly = nlz = 0;
            if (py <= px && py <= pz) { oy = Math.sign(ly || 1) * (hy + R); nly = Math.sign(ly || 1); }
            else if (px <= pz) { ox = Math.sign(lx || 1) * (hx + R); nlx = Math.sign(lx || 1); }
            else { oz = Math.sign(lz || 1) * (hz + R); nlz = Math.sign(lz || 1); }
          }
          x = c.c[0] + ox * c.cs + oz * c.sn; z = c.c[2] - ox * c.sn + oz * c.cs; y = c.c[1] + oy;
          contact[i] = 1; CN[i * 3] = nlx * c.cs + nlz * c.sn; CN[i * 3 + 1] = nly; CN[i * 3 + 2] = -nlx * c.sn + nlz * c.cs;
        } else if (c.type === 'plane') {
          if (y < c.y + th && (!c.rect || (x > c.rect[0] && x < c.rect[2] && z > c.rect[1] && z < c.rect[3]))) { y = c.y + th; contact[i] = 1; CN[i * 3] = 0; CN[i * 3 + 1] = 1; CN[i * 3 + 2] = 0; }
        }
      }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    };
    let quiet = 0, lastStep = 0;
    const gust = o.gust ?? 0.5;
    for (let s = 0; s < steps; s++) {
      lastStep = s;
      if (o.onStep) o.onStep(s, P, W, O);
      if (NRM && s % 3 === 0) computeNormals();
      const wt = o.wind ? 1 + gust * (Math.sin(s * 0.071) * 0.6 + Math.sin(s * 0.177 + 1.3) * 0.4) : 0;
      let maxD = 0;
      for (let i = 0; i < n; i++) {
        if (W[i] === 0) { O[i * 3] = P[i * 3]; O[i * 3 + 1] = P[i * 3 + 1]; O[i * 3 + 2] = P[i * 3 + 2]; continue; }
        let vx = (P[i * 3] - O[i * 3]) * damp, vy = (P[i * 3 + 1] - O[i * 3 + 1]) * damp, vz = (P[i * 3 + 2] - O[i * 3 + 2]) * damp;
        vy += g;
        if (drag > 0) { const nx = NRM[i * 3], ny = NRM[i * 3 + 1], nz = NRM[i * 3 + 2], vn = (vx * nx + vy * ny + vz * nz) * drag; vx -= nx * vn; vy -= ny * vn; vz -= nz * vn; }
        if (o.wind) {
          const nx = NRM[i * 3], ny = NRM[i * 3 + 1], nz = NRM[i * 3 + 2], w = o.wind, loc = 0.6 + 0.8 * vnoise(U[i * 2] * 2 + s * 0.02, U[i * 2 + 1] * 2, 77);
          const dn = (w[0] * nx + w[1] * ny + w[2] * nz) * wt * loc * dt * dt;
          vx += nx * dn + w[0] * 0.15 * dt * dt * wt; vy += ny * dn; vz += nz * dn + w[2] * 0.15 * dt * dt * wt;
        }
        if (o.force) { const f = o.force(i, P, s); if (f) { vx += f[0] * dt * dt; vy += f[1] * dt * dt; vz += f[2] * dt * dt; } }
        const m = Math.hypot(vx, vy, vz); if (m > maxMove) { const k = maxMove / m; vx *= k; vy *= k; vz *= k; }
        if (m > maxD) maxD = m;
        O[i * 3] = P[i * 3]; O[i * 3 + 1] = P[i * 3 + 1]; O[i * 3 + 2] = P[i * 3 + 2];
        P[i * 3] += vx; P[i * 3 + 1] += vy; P[i * 3 + 2] += vz;
      }
      contact.fill(0);
      for (let it = 0; it < iters; it++) {
        const fwd = (it & 1) === 0, q0 = fwd ? 0 : mC - 1, q1 = fwd ? mC : -1, dq = fwd ? 1 : -1;
        for (let k = q0; k !== q1; k += dq) {
          const a = CI[k * 2] * 3, c = CI[k * 2 + 1] * 3, wa = W[a / 3], wc = W[c / 3], ws = wa + wc;
          if (ws === 0) continue;
          const dx = P[c] - P[a], dy = P[c + 1] - P[a + 1], dz = P[c + 2] - P[a + 2], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 1e-24) continue;
          const d = Math.sqrt(d2), e = (d - CR[k]) / (d * ws) * CK[k], ea = e * wa, ec = e * wc;
          P[a] += dx * ea; P[a + 1] += dy * ea; P[a + 2] += dz * ea;
          P[c] -= dx * ec; P[c + 1] -= dy * ec; P[c + 2] -= dz * ec;
        }
        for (const bl of this.balloons) { // volume constraint (pressure)
          const T = bl.tris, V0 = bl.vol0 * bl.target, Vc = this._volume(bl, P); const G = new Float64Array(n * 3); let gg = 0;
          for (let t = 0; t < T.length; t += 3) { const a = T[t], b2 = T[t + 1], c = T[t + 2];
            const ex = P[b2 * 3] - P[a * 3], ey = P[b2 * 3 + 1] - P[a * 3 + 1], ez = P[b2 * 3 + 2] - P[a * 3 + 2], fx = P[c * 3] - P[a * 3], fy = P[c * 3 + 1] - P[a * 3 + 1], fz = P[c * 3 + 2] - P[a * 3 + 2];
            const nx = (ey * fz - ez * fy) / 6, ny = (ez * fx - ex * fz) / 6, nz = (ex * fy - ey * fx) / 6;
            for (const v of [a, b2, c]) { G[v * 3] += nx; G[v * 3 + 1] += ny; G[v * 3 + 2] += nz; } }
          for (let i = 0; i < n; i++) gg += W[i] * (G[i * 3] ** 2 + G[i * 3 + 1] ** 2 + G[i * 3 + 2] ** 2);
          if (gg > 1e-14) { const lam = -(Vc - V0) / gg * bl.k; for (let i = 0; i < n; i++) if (W[i] > 0 && (G[i * 3] || G[i * 3 + 1] || G[i * 3 + 2])) { P[i * 3] += lam * W[i] * G[i * 3]; P[i * 3 + 1] += lam * W[i] * G[i * 3 + 1]; P[i * 3 + 2] += lam * W[i] * G[i * 3 + 2]; } }
        }
        if ((it & 1) === 1 || it === iters - 1) for (let i = 0; i < n; i++) collide(i);
      }
      if (sr > 0 && s % selfEvery === 0) { selfCollide(); for (let i = 0; i < n; i++) collide(i); }
      // friction
      if (fr > 0) for (let i = 0; i < n; i++) {
        if (!contact[i]) continue;
        const nx = CN[i * 3], ny = CN[i * 3 + 1], nz = CN[i * 3 + 2];
        const dx = P[i * 3] - O[i * 3], dy = P[i * 3 + 1] - O[i * 3 + 1], dz = P[i * 3 + 2] - O[i * 3 + 2], dn = dx * nx + dy * ny + dz * nz;
        const tx = dx - nx * dn, ty = dy - ny * dn, tz = dz - nz * dn, f = (o.frictionFn ? o.frictionFn(s) : fr);
        P[i * 3] -= tx * f; P[i * 3 + 1] -= ty * f; P[i * 3 + 2] -= tz * f;
      }
      if (o.sleep !== false && s > (o.minSteps ?? 120)) { if (maxD < (o.sleepEps ?? 2e-5)) { if (++quiet > 15) break; } else quiet = 0; }
    }
    this.stepsRun = lastStep + 1;
    return this;
  }
  pos(i) { const P = this.P || this._p; return [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; }
}

/**
 * emitCloth(b, sim, patch, o) — writes a cloth patch as a two-sided sheet with thickness.
 * o: thickness (m, 0.008), tint [r,g,b] or tintFn(u,v,p,n)->[r,g,b], mat, subdiv (1|2, Catmull-Rom upsample),
 *    hem: array of edges among 'top','bottom','left','right' (or true = all) -> rolled hem tube, hemR,
 *    edgeStrips (true: close open edges with a thin strip), uvOff [u,v], dirt (0..1: darken near floor, default 0.25), floorY,
 *    group, uvRect {atlas rect, u0,v0,u1,v1 in rest metres} for DECAL emission.
 * Returns { tris }.
 */
export function emitCloth(b, sim, patch, o = {}) {
  const P = sim.P || sim._p, { nx, ny, du, dv, I } = patch, s = o.subdiv || 1;
  const th = (o.thickness ?? 0.008) * 0.5, floorY = o.floorY ?? 0, dirt = o.dirt ?? 0.25;
  const W = (nx - 1) * s + 1, H = (ny - 1) * s + 1;
  // upsample
  const pos = new Float64Array(W * H * 3), alive = new Uint8Array(W * H);
  const gp = (i, j, ci, cj) => { i = clamp(i, 0, nx - 1); j = clamp(j, 0, ny - 1); let k = I(i, j); if (k < 0) k = I(ci, cj); if (k < 0) { for (const [a, c] of [[ci + 1, cj], [ci, cj + 1], [ci + 1, cj + 1]]) { k = I(a, c); if (k >= 0) break; } } return k; };
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
  for (let J = 0; J < H; J++) for (let Ii = 0; Ii < W; Ii++) {
    const ci = Math.min(nx - 2, Math.floor(Ii / s)), cj = Math.min(ny - 2, Math.floor(J / s)), fi = Ii / s - ci, fj = J / s - cj;
    const corner = (fi === 0 || fi === 1) && (fj === 0 || fj === 1);
    if (s === 1 || corner) { const i = ci + Math.round(fi), j = cj + Math.round(fj), k = I(i, j); if (k < 0) continue; alive[J * W + Ii] = 1; pos.set([P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], (J * W + Ii) * 3); continue; }
    if (I(ci, cj) < 0 || I(ci + 1, cj) < 0 || I(ci, cj + 1) < 0 || I(ci + 1, cj + 1) < 0) continue;
    alive[J * W + Ii] = 1;
    for (let c = 0; c < 3; c++) {
      const rows = [];
      for (let b2 = -1; b2 <= 2; b2++) { const v = []; for (let a = -1; a <= 2; a++) v.push(P[gp(ci + a, cj + b2, ci, cj) * 3 + c]); rows.push(cr(v[0], v[1], v[2], v[3], fi)); }
      pos[(J * W + Ii) * 3 + c] = cr(rows[0], rows[1], rows[2], rows[3], fj);
    }
  }
  const A = (i, j) => i >= 0 && j >= 0 && i < W && j < H && alive[j * W + i];
  const G = (i, j) => [pos[(j * W + i) * 3], pos[(j * W + i) * 3 + 1], pos[(j * W + i) * 3 + 2]];
  const NR = new Float64Array(W * H * 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!A(i, j)) continue;
    const r = A(i + 1, j) ? G(i + 1, j) : G(i, j), l = A(i - 1, j) ? G(i - 1, j) : G(i, j), u = A(i, j + 1) ? G(i, j + 1) : G(i, j), d = A(i, j - 1) ? G(i, j - 1) : G(i, j);
    const n = norm(cross(sub(r, l), sub(u, d)));
    NR.set(n, (j * W + i) * 3);
  }
  const Nn = (i, j) => [NR[(j * W + i) * 3], NR[(j * W + i) * 3 + 1], NR[(j * W + i) * 3 + 2]];
  const uo = o.uvOff || [0, 0], UV = (i, j) => [uo[0] + i / s * du, uo[1] + j / s * dv];
  const Pt = (i, j, side) => { const p = G(i, j), n = Nn(i, j); return [p[0] + n[0] * th * side, p[1] + n[1] * th * side, p[2] + n[2] * th * side]; };
  const base = o.tint || [1, 1, 1];
  if (o.mat != null) b.mat(o.mat); else b.mat(MT.FABRIC);
  if (o.group != null) b.group(o.group);
  const decal = o.uvRect;
  let tris = 0;
  const cellN = (i, j) => (i < 0 || j < 0 || i >= W - 1 || j >= H - 1 ? 0 : A(i, j) + A(i + 1, j) + A(i + 1, j + 1) + A(i, j + 1));
  const off = decal ? (decal.offset ?? 0.002) : 0;
  const R4flip = (d, u) => (d.mirrorBack ? d.rect[0] + d.rect[2] - u : u);
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const cn = cellN(i, j);
    if (cn < 3) continue;
    // corners CCW; for a 3-corner cell keep the alive ones (marching-squares diagonal cut -> ragged tears instead of stair steps)
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].filter(([a, c]) => A(a, c));
    const uvq = q.map(([a, c]) => UV(a, c));
    const cu = uvq.reduce((s, t) => s + t[0], 0) / q.length, cv = uvq.reduce((s, t) => s + t[1], 0) / q.length;
    if (decal && (cu < decal.u0 || cu > decal.u1 || cv < decal.v0 || cv > decal.v1)) continue;
    const pc = G(q[0][0], q[0][1]), ncen = Nn(q[0][0], q[0][1]);
    let t = o.tintFn ? o.tintFn(cu, cv, pc, ncen) : base;
    if (dirt > 0 && !decal) { const h = pc[1] - floorY; const k = 1 - dirt * (1 - ss(0.0, 0.08, h)); t = [t[0] * k, t[1] * k * 0.98, t[2] * k * 0.95]; }
    b.tint(t[0], t[1], t[2]);
    let uvA = uvq;
    if (decal) { const R4 = decal.rect, map = ([u, v]) => [lerp(R4[0], R4[2], (u - decal.u0) / (decal.u1 - decal.u0)), lerp(R4[1], R4[3], 1 - (v - decal.v0) / (decal.v1 - decal.v0))]; uvA = uvq.map(map); }
    const top = q.map(([a, c]) => add(Pt(a, c, 1), mul(Nn(a, c), off))), nt = q.map(([a, c]) => Nn(a, c));
    if (q.length === 4) b.quad(top[0], top[1], top[2], top[3], uvA, nt); else b.tri(top[0], top[1], top[2], nt, uvA);
    if (!decal || decal.twoSided !== false) {
      const bot = q.map(([a, c]) => sub(Pt(a, c, -1), mul(Nn(a, c), off))), nb = nt.map((n) => mul(n, -1));
      const uvb = decal ? uvA.map(([u, v]) => [R4flip(decal, u), v]) : uvA;
      if (q.length === 4) b.quad(bot[0], bot[3], bot[2], bot[1], [uvb[0], uvb[3], uvb[2], uvb[1]], [nb[0], nb[3], nb[2], nb[1]]);
      else b.tri(bot[0], bot[2], bot[1], [nb[0], nb[2], nb[1]], [uvb[0], uvb[2], uvb[1]]);
    }
    tris += q.length === 4 ? 4 : 2;
  }
  if (decal) return { tris };
  // open-edge strips (torn edges, holes, outer border under the hems)
  if (o.edgeStrips !== false) {
    const strip = (i0, j0, i1, j1, cen) => {
      const a1 = Pt(i0, j0, 1), a0 = Pt(i0, j0, -1), c1 = Pt(i1, j1, 1), c0 = Pt(i1, j1, -1);
      const pa = G(i0, j0), pb = G(i1, j1), mid = mul(add(pa, pb), 0.5);
      const e = norm(sub(pb, pa)); let n = norm(cross(e, Nn(i0, j0)));
      const outw = sub(mid, cen); if (dot(n, outw) < 0) n = mul(n, -1);
      const gn = cross(sub(c0, a0), sub(a1, a0));
      if (dot(gn, n) >= 0) b.quad(a0, c0, c1, a1, null, [n, n, n, n]); else b.quad(a0, a1, c1, c0, null, [n, n, n, n]);
      tris += 2;
    };
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
      const cn = cellN(i, j); if (cn < 3) continue;
      // pick an interior reference vertex of this cell for the outward direction
      const al = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].filter(([a, c]) => A(a, c));
      const cen = mul(al.reduce((s2, [a, c]) => add(s2, G(a, c)), [0, 0, 0]), 1 / al.length);
      const edges = [[i, j, i + 1, j, i, j - 1], [i + 1, j, i + 1, j + 1, i + 1, j], [i + 1, j + 1, i, j + 1, i, j + 1], [i, j + 1, i, j, i - 1, j]];
      for (const [a0, b0, a1, b1, ni, nj] of edges) {
        if (!A(a0, b0) || !A(a1, b1)) continue;
        if (cellN(ni, nj) >= 3) continue;
        strip(a0, b0, a1, b1, cen);
      }
      if (cn === 3) { // diagonal cut edge joins the two neighbours of the missing corner
        const cs4 = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], k = cs4.findIndex(([a, c]) => !A(a, c)), p = cs4[(k + 3) % 4], n2 = cs4[(k + 1) % 4];
        strip(p[0], p[1], n2[0], n2[1], cen);
      }
    }
  }
  // hems: rolled edge tube following the boundary rows of the full grid
  if (o.hem) {
    const edges = o.hem === true ? ['bottom', 'right', 'top', 'left'] : o.hem, hr = o.hemR ?? th * 2.2;
    const lines = { bottom: [], top: [], left: [], right: [] };
    for (let i = 0; i < W; i++) { lines.bottom.push([i, 0]); lines.top.push([i, H - 1]); }
    for (let j = 0; j < H; j++) { lines.left.push([0, j]); lines.right.push([W - 1, j]); }
    b.tint(...(o.hemTint || shade(base, 0.85)));
    for (const e of edges) {
      let run = [];
      const flush = () => { if (run.length > 2) { b.tube(run, hr, { segs: 5 }); tris += (run.length - 1) * 10; } run = []; };
      for (const [i, j] of lines[e]) { if (!A(i, j)) { flush(); continue; } const p = G(i, j), n = Nn(i, j); run.push(p); }
      flush();
    }
  }
  return { tris };
}

// ================================================================================================
// CLOTH ITEMS
// ================================================================================================
/** Fabric palettes (linear tint multipliers for MAT.FABRIC, which is neutral grey 0.6). */
export const FABRIC_TINTS = {
  wool: [[0.62, 0.22, 0.16], [0.30, 0.34, 0.22], [0.55, 0.42, 0.24], [0.26, 0.28, 0.40], [0.58, 0.50, 0.40], [0.42, 0.18, 0.20]],
  canvas: [[0.80, 0.70, 0.50], [0.52, 0.50, 0.34], [0.42, 0.40, 0.30], [0.70, 0.62, 0.46]],
  tarp: [[0.18, 0.30, 0.52], [0.30, 0.38, 0.22], [0.66, 0.44, 0.18], [0.40, 0.40, 0.38]],
  rag: [[0.80, 0.76, 0.66], [0.55, 0.20, 0.14], [0.22, 0.28, 0.42], [0.62, 0.56, 0.38], [0.36, 0.40, 0.30], [0.72, 0.52, 0.30]],
  bunting: [[1.15, 0.30, 0.16], [1.20, 0.86, 0.26], [0.22, 0.48, 0.80], [0.30, 0.66, 0.34], [1.1, 1.0, 0.86], [0.85, 0.36, 0.62]],
};
const noiseTint = (t, u, v, seed, a = 0.06) => { const k = 1 + (fbm(u * 3.1, v * 3.1, seed, 2) - 0.5) * 2 * a; return [t[0] * k, t[1] * k, t[2] * k]; };

/** pattern(u,v) tint functions. kind: 'plain' | 'blanket' | 'stripes' | 'check' | 'ticking' ; w,l = rest size */
export function fabricPattern(kind, base, w, l, seed = 1, accent = null) {
  const R = rng(seedOf(seed, 3)), acc = accent || pick(R, FABRIC_TINTS.wool.filter((t) => t !== base)), acc2 = [1.0, 0.95, 0.82];
  if (typeof kind === 'function') return kind;
  if (kind === 'blanket') {
    const b0 = rr(R, 0.06, 0.12), bw = rr(R, 0.03, 0.06), gap = rr(R, 0.015, 0.03);
    return (u, v) => {
      const e = Math.min(v, l - v), e2 = Math.min(u, w - u);
      let t = base;
      if (e > b0 && e < b0 + bw) t = acc; else if (e > b0 + bw + gap && e < b0 + bw * 1.4 + gap) t = acc2; else if (e > b0 - gap * 1.2 && e < b0 - gap * 0.4) t = acc2;
      if (e2 < 0.035) t = shade(t, 0.82);
      return noiseTint(t, u, v, seed);
    };
  }
  if (kind === 'stripes') { const p = rr(R, 0.06, 0.16); return (u, v) => noiseTint(((u / p) | 0) % 2 ? base : acc, u, v, seed); }
  if (kind === 'ticking') { return (u) => noiseTint((u % 0.05) < 0.012 ? shade(acc, 0.7) : base, u, 0, seed, 0.03); }
  if (kind === 'check') {
    const p = rr(R, 0.10, 0.22);
    return (u, v) => { const a = ((u / p) | 0) % 2, c = ((v / p) | 0) % 2, k = a && c ? 0 : a || c ? 0.5 : 1; return noiseTint([lerp(acc[0], base[0], k), lerp(acc[1], base[1], k), lerp(acc[2], base[2], k)], u, v, seed); };
  }
  return (u, v) => noiseTint(base, u, v, seed);
}
const gridRes = (w, l, q) => { const sp = Math.max(w, l) / q; return [Math.max(4, Math.round(w / sp) + 1), Math.max(4, Math.round(l / sp) + 1), w / Math.max(3, Math.round(w / sp)), l / Math.max(3, Math.round(l / sp))]; };

/**
 * clothDrop(b, o) — a blanket / tarp / sheet dropped over objects or kicked into a heap.
 * o: x, z (centre), y0 (drop height above floor, default 0.35 + tallest collider), w, l (m), rot (yaw),
 *    colliders [...] (see ClothSim), floor (y, 0) or floorFn(x,z), seed, tint, pattern ('plain'|'blanket'|'stripes'|'check'|fn(u,v)->tint),
 *    mode 'lay' (held by two corners of one end, the rest falls over the colliders, hands lower and let go) | 'heap' (held from 1-2 points,
 *    lowered into a pile with a circling motion, dropped) | 'flat' (pre-wrinkled sheet dropped flat); default heap if crumple >= 0.3 else lay,
 *    holds (heap: number of held points), wrinkle 0..1 (pre-wrinkle amplitude), drag (air resistance, 0.05),
 *    stiffness 0..1 (bend; heavy wool ~0.35, tarp ~0.6), crumple 0..1 (heap: height it is lowered from),
 *    fold 0..0.5 (fraction folded back over itself before the drop, e.g. a turned-down blanket), slide [vx,vz] m/s,
 *    tilt (rad), quality (particles along the longest side, 44), subdiv (1|2), thickness (0.01), hem (true), mat,
 *    pool 0..1 (skirt that reaches the floor is pushed inwards while settling -> pooled folds; 1.1 for lay, 0 for heap/flat),
 *    collide (true: add a knee-high-or-lower AABB collider? default false — cloth is walk-over).
 * Returns { sim, patch, bounds:[x0,z0,x1,z1], topY, tris }.
 */
export const clothDrop = wrap('clothDrop', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 11)), w = o.w ?? 1.6, l = o.l ?? 2.0, q = o.quality ?? 44;
  const [nx, ny, du, dv] = gridRes(w, l, q);
  const floor = o.floor ?? 0, cols = o.colliders || [];
  let top = floor;
  for (const c of cols) top = Math.max(top, c.type === 'box' ? c.c[1] + c.h[1] : c.type === 'sphere' ? c.c[1] + c.r : c.type === 'capsule' ? Math.max(c.a[1], c.b[1]) + c.r : c.y ?? floor);
  const crumple = o.crumple ?? 0, fold = o.fold ?? 0, mode = o.mode ?? (crumple >= 0.3 ? 'heap' : 'lay');
  const rot = o.rot ?? 0, cs = Math.cos(rot), sn = Math.sin(rot), ns = seedOf(o.seed, 5);
  const Wl = (u, y, v) => [o.x + u * cs + v * sn, y, o.z - u * sn + v * cs];
  const W2 = w / 2, L2 = l / 2, foldV = l * (1 - fold);
  const hs = o.y0 ?? (mode === 'heap' ? floor + Math.max(w, l) * lerp(0.45, 0.75, crumple) : top + 0.3);
  const tilt = o.tilt ?? rr(R, 0.05, 0.2), tdir = R() * TAU, wr = o.wrinkle ?? (mode === 'flat' ? 1 : 0.5);
  const sim = new ClothSim();
  const patch = sim.addGrid({
    nx, ny, du, dv, bend: lerp(0.03, 0.5, o.stiffness ?? 0.35), shear: 0.8,
    pos: (i, j) => {
      let u = i * du - W2, v = j * dv - L2, y = 0;
      if (fold > 0 && j * dv > foldV) { v = foldV - L2 - (j * dv - foldV); y = 0.03 + (j * dv - foldV) * 0.02; }
      // pre-wrinkle: long soft undulations (the sheet as it leaves the hands), footprint shrunk to match
      y += ((fbm(i * du * 1.6, j * dv * 1.6, ns, 2) - 0.5) * 0.22 + (fbm(i * du * 4, j * dv * 4, ns + 3, 2) - 0.5) * 0.06) * wr;
      u += (fbm(i * du * 1.2 + 5, j * dv * 1.2, ns + 7, 2) - 0.5) * 0.075 * wr * w;
      v += (fbm(i * du * 1.2, j * dv * 1.2 + 5, ns + 9, 2) - 0.5) * 0.075 * wr * l;
      const sq = 1 - 0.08 * wr; u *= sq; v *= sq;
      y += (Math.cos(tdir) * u + Math.sin(tdir) * v) * Math.tan(tilt);
      return Wl(u, hs + y, v);
    },
  });
  // ---- choreography: held points that are moved, then released
  const holds = [];
  let tA = 0, tB = 0, tRel = 0;
  if (mode === 'lay') {
    // held by two corners of the head end, the rest falls and drapes; hands lower and draw back a little, then let go
    const jj = fold > 0 ? Math.round(foldV / dv) : ny - 1, gap = rr(R, 0.72, 0.9), pull = rr(R, 0.04, 0.12) * l, side = rr(R, -0.08, 0.08);
    for (const [ii, sx] of [[0, -1], [nx - 1, 1]]) {
      const id = patch.I(ii, jj), p0 = Wl(sx * W2 * gap + side, hs + 0.08, (jj * dv - L2) * 0.92), p1 = Wl(sx * W2 * gap * rr(R, 0.9, 1.0) + side * 2, top + rr(R, 0.02, 0.08), (jj * dv - L2) * 0.92 + pull);
      holds.push({ id, p0, p1 });
    }
    tA = 100; tB = 200; tRel = 200;
  } else if (mode === 'heap') {
    // held from one or two points, lowered into a pile with a small circling motion, then dropped
    const nh = o.holds ?? (R() < 0.6 ? 1 : 2);
    for (let k = 0; k < nh; k++) {
      const ii = Math.round(rr(R, 0.1, 0.9) * (nx - 1)), jj = Math.round((R() < 0.5 ? rr(R, 0, 0.25) : rr(R, 0.75, 1)) * (ny - 1));
      const off = k === 0 ? [0, 0] : [rr(R, -0.25, 0.25), rr(R, -0.25, 0.25)];
      holds.push({ id: patch.I(ii, jj), p0: Wl(off[0], hs, off[1]), p1: Wl(off[0] * 0.5 + rr(R, -0.15, 0.15), floor + rr(R, 0.08, 0.2), off[1] * 0.5 + rr(R, -0.15, 0.15)), circ: rr(R, 0.05, 0.2) * (1 - 0.5 * k), ph: R() * TAU });
    }
    tA = 120; tB = 270; tRel = 270;
  }
  for (const h of holds) sim.pin(h.id, h.p0);
  const pool = o.pool ?? (mode === 'heap' ? 0 : 1.1), steps = o.steps ?? (mode === 'heap' ? 500 : mode === 'lay' ? 440 : 400);
  const pA = mode === 'flat' ? 110 : tRel + 20, pB = Math.round(lerp(pA, steps, 0.55));
  const PN = new Float32Array(sim.n); for (let k = 0; k < sim.n; k++) PN[k] = 0.35 + 1.3 * fbm(sim._u[k * 2] * 1.7, sim._u[k * 2 + 1] * 1.7, ns + 21, 2);
  const cx = o.x + rr(R, -0.1, 0.1) * w, cz = o.z + rr(R, -0.1, 0.1) * l, U = sim._u;
  const slide = o.slide || [rr(R, -0.4, 0.4), rr(R, -0.4, 0.4)];
  const holdAt = (h, s) => {
    if (s <= tA) return h.p0;
    const t = ss(0, 1, Math.min(1, (s - tA) / Math.max(1, tB - tA))), c = h.circ ? [Math.cos(h.ph + t * 5) * h.circ * t, 0, Math.sin(h.ph + t * 5) * h.circ * t] : [0, 0, 0];
    return [lerp(h.p0[0], h.p1[0], t) + c[0], lerp(h.p0[1], h.p1[1], t), lerp(h.p0[2], h.p1[2], t) + c[2]];
  };
  const run = sim.run({
    onStep: (s, P, Wt, O) => {
      for (const h of holds) {
        if (s < tRel) { const p = holdAt(h, s); P[h.id * 3] = p[0]; P[h.id * 3 + 1] = p[1]; P[h.id * 3 + 2] = p[2]; }
        else if (s === tRel) { const a = holdAt(h, s - 1), p = holdAt(h, s); Wt[h.id] = 1; O[h.id * 3] = a[0]; O[h.id * 3 + 1] = a[1]; O[h.id * 3 + 2] = a[2]; P[h.id * 3] = p[0]; P[h.id * 3 + 1] = p[1]; P[h.id * 3 + 2] = p[2]; }
      }
      if (pool > 0 && s > pA && s < pB) {
        const k0 = pool * 0.0035 * Math.sin(PI * (s - pA) / (pB - pA));
        for (let i = 0; i < sim.n; i++) { if (Wt[i] === 0 || P[i * 3 + 1] > floor + 0.15) continue; const k = k0 * PN[i], dx = (cx - P[i * 3]) * k, dz = (cz - P[i * 3 + 2]) * k; P[i * 3] += dx; P[i * 3 + 2] += dz; O[i * 3] += dx; O[i * 3 + 2] += dz; }
      }
    },
    steps, iters: o.iters ?? 5, dt: 1 / 90, friction: o.friction ?? 0.75, thickness: (o.thickness ?? 0.01) * 0.6 + 0.004,
    self: Math.min(du, dv) * 0.9, selfEvery: 2, colliders: cols, ground: o.floorFn ? undefined : floor, groundFn: o.floorFn, damping: 0.99, drag: o.drag ?? 0.05, sleep: true, minSteps: tRel + 120,
    frictionFn: (s) => (pool > 0 && s > pA && s < pB ? 0.2 : s < tRel ? 0.5 : (o.friction ?? 0.75)),
    force: (i, P, s) => {
      let fx = 0, fz = 0;
      if (mode === 'flat' && s < 25) { fx += slide[0] * 6; fz += slide[1] * 6; }
      if (pool > 0 && s > pA && s < pB && P[i * 3 + 1] < floor + 0.12) { // skirt pushed in towards the middle -> pooled folds
        const dx = cx - P[i * 3], dz = cz - P[i * 3 + 2], d = Math.hypot(dx, dz) || 1, k = pool * 4.5 * PN[i] * Math.sin(PI * (s - pA) / (pB - pA));
        fx += dx / d * k; fz += dz / d * k;
        const rg = Math.abs(fbm(U[i * 2] * 2.2, U[i * 2 + 1] * 2.2, ns + 33, 2) - 0.5); // ridge lines
        if (rg < 0.07) return [fx, pool * 26 * (1 - rg / 0.07) * PN[i], fz];
      }
      return fx || fz ? [fx, 0, fz] : null;
    },
  });
  const tint = o.tint || pick(R, FABRIC_TINTS.wool);
  const tf = fabricPattern(o.pattern ?? 'plain', tint, w, l, o.seed);
  const em = emitCloth(b, sim, patch, { thickness: o.thickness ?? 0.01, tintFn: tf, tint, subdiv: o.subdiv ?? 1, hem: o.hem ?? true, hemR: o.hemR, floorY: floor, dirt: o.dirt ?? 0.12, mat: o.mat, hemTint: o.hemTint });
  let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9, ty = -1e9;
  for (let i = 0; i < sim.n; i++) { const p = sim.pos(i); bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[2]); bz1 = Math.max(bz1, p[2]); ty = Math.max(ty, p[1]); }
  if (o.collide && ty - floor > 0.45) b.collide(bx0, floor, bz0, bx1, ty, bz1);
  return { sim: run, patch, bounds: [bx0, bz0, bx1, bz1], topY: ty, tris: em.tris, steps: sim.stepsRun };
});

/**
 * clothHang(b, o) — curtain / banner / sheet hung from points or a rail.
 * o: pins [[x,y,z],...] (top edge attachment points, spread evenly along the top edge) OR rail {a:[x,y,z], c:[x,y,z], hooks (count), depth (pleat depth m)},
 *    w, h (rest size m; with a rail, w > rail length gathers the cloth into pleats), seed, tint, pattern, tear 0..1 (ragged bottom + holes),
 *    holes (count, default round(tear*4)), wind [x,y,z] (accel, e.g. [0,0,1.5]), floor (y, 0), colliders, quality (40), thickness (0.006),
 *    stiffness (0..1), subdiv (1|2), hemTop (true), mat.
 * Returns { sim, patch, w, h, quad:[tl,tr,br,bl] (rest rectangle in world as hung, for reference),
 *           decal(b, atlasRect, {u0,v0,u1,v1, kind, offset, twoSided, mirrorBack}) }
 *   decal(): re-emits the DEFORMED cloth surface inside the rest-space window [u0,u1]x[v0,v1] (metres from the top-left
 *   corner, v downwards) into GROUP.DECAL with normalised atlas UVs from atlasRect (e.g. DECAL_ATLAS.graf1.uv), offset
 *   slightly along the normal so the decal follows every fold. kind = DECAL.PAINT (0) by default (written into the mat slot).
 */
export const clothHang = wrap('clothHang', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 21)), w = o.w ?? 1.2, h = o.h ?? 2.2, q = o.quality ?? 40, tear = o.tear ?? 0;
  const [nx, ny, du, dv] = gridRes(w, h, q);
  const ns = seedOf(o.seed, 9);
  // tear mask: ragged bottom & holes (j=0 is the TOP row)
  const cut = (i) => { if (tear <= 0) return 0; const u = i * du; return tear * h * (0.04 + 0.32 * fbm(u * 2.2, 0.5, ns, 3) + 0.12 * Math.pow(fbm(u * 11, 3.5, ns + 1, 2), 2.5) + 0.05 * hash2(i, 7, ns)); };
  const holes = []; const nh = o.holes ?? Math.round(tear * 4);
  for (let k = 0; k < nh; k++) holes.push([rr(R, 0.15, 0.85) * w, rr(R, 0.35, 0.85) * h, rr(R, 0.04, 0.12) * (0.5 + tear), R() * 100]);
  const alive = (i, j) => {
    const u = i * du, v = j * dv;
    if (v > h - cut(i)) return false;
    for (const [hu, hv, hr, s] of holes) { const d = Math.hypot(u - hu, (v - hv) * 0.8), a = Math.atan2(v - hv, u - hu); if (d < hr * (0.7 + 0.6 * vnoise(Math.cos(a) * 2 + s, Math.sin(a) * 2, ns))) return false; }
    return true;
  };
  let A, C;
  if (o.rail) { A = o.rail.a; C = o.rail.c; }
  else { const p = o.pins; A = p[0]; C = p[p.length - 1]; }
  const span = sub(C, A), sl = len(span) || 1, dir = mul(span, 1 / sl), side = norm(cross(dir, [0, 1, 0]));
  const gather = o.rail ? Math.min(1, sl / w) : 1, hooks = o.rail?.hooks ?? Math.max(3, Math.round(sl / 0.14)), depth = o.rail?.depth ?? 0.05;
  const topAt = (i) => {
    const t = i / (nx - 1);
    if (o.rail) { const ph = t * (hooks - 1) * PI, kk = Math.floor(t * (hooks - 1) + 0.5), dj = 0.55 + 0.9 * hash2(kk, 3, ns); return add(add(A, mul(dir, t * sl)), mul(side, Math.sin(ph) * depth * dj * (1 - gather) * 3)); }
    // pins: piecewise linear between pins
    const p = o.pins, f = t * (p.length - 1), k = Math.min(p.length - 2, Math.floor(f)); const a = p[k], c = p[k + 1], ft = f - k;
    return [lerp(a[0], c[0], ft), lerp(a[1], c[1], ft), lerp(a[2], c[2], ft)];
  };
  const sim = new ClothSim();
  const patch = sim.addGrid({
    nx, ny, du, dv, bend: lerp(0.05, 0.6, o.stiffness ?? 0.3), alive,
    pos: (i, j) => { const t = topAt(i); const s = (fbm(i * du * 2, j * dv * 0.6, ns, 2) - 0.5) * 0.06; return [t[0] + side[0] * s, t[1] - j * dv * 0.98, t[2] + side[2] * s]; },
  });
  // pins
  if (o.rail) { for (let k = 0; k < hooks; k++) { const i = Math.round(k / (hooks - 1) * (nx - 1)); sim.pin(patch.I(i, 0), topAt(i)); } }
  else { const p = o.pins; for (let k = 0; k < p.length; k++) { const i = Math.round(k / (p.length - 1) * (nx - 1)); sim.pin(patch.I(i, 0), p[k]); } }
  const floor = o.floor ?? 0;
  if (typeof o.wind === 'number') o = { ...o, wind: o.wind ? mul(side, o.wind * 2) : null }; // scalar = strength through the cloth
  sim.run({ steps: o.steps ?? 360, iters: o.iters ?? 6, dt: 1 / 90, friction: 0.6, thickness: 0.006, self: Math.min(du, dv) * 0.7, selfEvery: 3, colliders: o.colliders || [], ground: floor, wind: o.wind, gust: o.gust ?? 0.5, damping: 0.985, sleep: !o.wind, minSteps: 220 });
  const tint = o.tint || pick(R, FABRIC_TINTS.canvas);
  const tf = fabricPattern(o.pattern ?? 'plain', tint, w, h, o.seed, o.accent);
  // weathering: sun-faded top, darker grimy bottom
  const tf2 = (u, v, p, n) => { const t = tf(u, v); const k = lerp(1.08, 0.82, ss(0.2, 1, v / h)); return [t[0] * k, t[1] * k, t[2] * k]; };
  const em = emitCloth(b, sim, patch, { thickness: o.thickness ?? 0.006, tintFn: tf2, tint, subdiv: o.subdiv ?? 1, hem: o.hemTop === false ? null : ['bottom'], floorY: floor, mat: o.mat });
  if (o.rail && o.railTube !== false) { b.mat(MT.RUST).tint(0.9); b.tube([add(A, [0, 0.015, 0]), add(C, [0, 0.015, 0])], 0.012, { segs: 6 }); }
  const tl = A, tr = add(A, mul(dir, Math.min(sl, w))), br = add(tr, [0, -h, 0]), bl = add(tl, [0, -h, 0]);
  return {
    sim, patch, w, h, quad: [tl, tr, br, bl], tris: em.tris,
    decal: (b2, rect, d = {}) => { b2.push(); b2.group(GROUP.DECAL).mat(d.kind ?? 0).tint(1, 1, 1); emitCloth(b2, sim, patch, { thickness: o.thickness ?? 0.006, uvRect: { rect, u0: d.u0 ?? 0, v0: d.v0 ?? 0, u1: d.u1 ?? w, v1: d.v1 ?? h, offset: d.offset ?? 0.0015, twoSided: d.twoSided ?? false, mirrorBack: d.mirrorBack }, dirt: 0, mat: d.kind ?? 0, group: GROUP.DECAL }); b2.pop(); },
  };
});

// ------------------------------------------------------------------------------------------------
// stuffed closed cloth forms (pillow, duffel, sandbag, sack) — balloon sim with reduced volume => slump + wrinkles
/**
 * stuffed(b, o): o.shape 'duffel'|'sandbag'|'pillow'|'sack', x, z, y (floor), rot, L (length), r (radius / half-height), W (half width),
 * fill 0..1 (volume kept, lower = more slump & wrinkles), seed, tint, colliders, steps, res (around-segments)
 * Returns { sim, topY, pts(i,j) }.
 */
function stuffedCore(b, o) {
  const R = rng(seedOf(o.seed, 31)), shape = o.shape || 'duffel', L = o.L ?? 0.7, r = o.r ?? 0.17, Wd = o.W ?? r, y0 = o.y ?? 0;
  const ni = o.res ?? 20, nj = o.resL ?? 22, rot = o.rot ?? 0;
  const spow = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
  // superquadric: theta along length (pole to pole), phi around
  const e1 = shape === 'pillow' ? 0.45 : shape === 'sandbag' ? 0.35 : shape === 'sack' ? 0.3 : 0.25, e2 = shape === 'sandbag' ? 0.55 : shape === 'pillow' ? 0.6 : 1;
  const tiltUp = shape === 'sack';
  const local = (i, j) => {
    const th = j / (nj - 1) * PI, ph = i / ni * TAU;
    let ax = (L / 2) * spow(Math.cos(th), e1), sr = spow(Math.sin(th), e1);
    let y = Wd === r ? r * sr * spow(Math.sin(ph), e2) : r * sr * spow(Math.sin(ph), e2), z = Wd * sr * spow(Math.cos(ph), e2);
    if (shape === 'sack') { const t = (ax / (L / 2) + 1) / 2; const neck = t > 0.82 ? lerp(1, 0.25, ss(0.82, 1, t)) : 1; y *= neck; z *= neck; return [y, ax + L / 2 + 0.01, z]; }
    return [ax, y + r + 0.01, z];
  };
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const W = (p) => [o.x + p[0] * cs + p[2] * sn, y0 + p[1], o.z - p[0] * sn + p[2] * cs];
  const sim = new ClothSim();
  const bl = sim.addBalloon({ ni, nj, pos: (i, j) => W(local(i, j)), stretch: 1, bend: o.bend ?? 0.12, volume: o.fill ?? 0.78, pressure: o.pressure ?? 0.25 });
  if (o.tiedEnd && shape !== 'sack') { /* gathered tied ear: pull the end pole outward a bit */ }
  sim.run({ steps: o.steps ?? 260, iters: o.iters ?? 8, dt: 1 / 90, friction: 0.85, thickness: 0.004, ground: y0, colliders: o.colliders || [], damping: 0.98, sleep: true, minSteps: 150,
    force: tiltUp ? (i, P, s) => null : null });
  // emit smooth closed mesh
  const P = sim.P, rows = bl.idx.length, pt = (i, j) => { if (j === 0) return bl.p0; if (j === nj - 1) return bl.p1; return bl.idx[j - 1][((i % ni) + ni) % ni]; };
  const nrm = new Float64Array(sim.n * 3), T = bl.tris;
  for (let t = 0; t < T.length; t += 3) { const a = sim.pos(T[t]), c = sim.pos(T[t + 1]), d = sim.pos(T[t + 2]), n = cross(sub(c, a), sub(d, a)); for (const v of [T[t], T[t + 1], T[t + 2]]) { nrm[v * 3] += n[0]; nrm[v * 3 + 1] += n[1]; nrm[v * 3 + 2] += n[2]; } }
  let cx0 = 0, cy0 = 0, cz0 = 0; for (let k = 0; k < sim.n; k++) { cx0 += sim.P[k * 3]; cy0 += sim.P[k * 3 + 1]; cz0 += sim.P[k * 3 + 2]; } cx0 /= sim.n; cy0 /= sim.n; cz0 /= sim.n;
  let sgn = 0; for (let k = 0; k < sim.n; k++) sgn += nrm[k * 3] * (sim.P[k * 3] - cx0) + nrm[k * 3 + 1] * (sim.P[k * 3 + 1] - cy0) + nrm[k * 3 + 2] * (sim.P[k * 3 + 2] - cz0);
  const nsg = sgn < 0 ? -1 : 1;
  const N = (k) => mul(norm([nrm[k * 3], nrm[k * 3 + 1], nrm[k * 3 + 2]]), nsg);
  const circ = TAU * Math.max(r, Wd), ulen = L + r;
  const tint = o.tint || pick(R, FABRIC_TINTS.canvas);
  b.mat(o.mat ?? MT.FABRIC);
  for (let j = 0; j < nj - 1; j++) for (let i = 0; i < ni; i++) {
    const ks = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
    const uv = [[i / ni * circ, j / (nj - 1) * ulen], [(i + 1) / ni * circ, j / (nj - 1) * ulen], [(i + 1) / ni * circ, (j + 1) / (nj - 1) * ulen], [i / ni * circ, (j + 1) / (nj - 1) * ulen]];
    const pc = sim.pos(ks[0]);
    let t = o.tintFn ? o.tintFn(i / ni, j / (nj - 1)) : tint;
    const dk = 1 - 0.22 * (1 - ss(0, 0.05, pc[1] - y0));
    t = noiseTint(shade(t, dk), i / ni * 3, j / nj * 3, seedOf(o.seed, 2), 0.05);
    b.tint(t[0], t[1], t[2]);
    const p = ks.map((k) => sim.pos(k)), n = ks.map(N);
    // winding that agrees with the outward normals
    const ref = j === 0 ? 3 : 1, fwd = dot(cross(sub(p[j === 0 ? 2 : 1], p[0]), sub(p[3], p[0])), add(n[0], n[ref])) > 0;
    if (j === 0) { if (fwd) b.tri(p[0], p[2], p[3], [n[0], n[2], n[3]], [uv[0], uv[2], uv[3]]); else b.tri(p[0], p[3], p[2], [n[0], n[3], n[2]], [uv[0], uv[3], uv[2]]); }
    else if (j === nj - 2) { if (fwd) b.tri(p[0], p[1], p[3], [n[0], n[1], n[3]], [uv[0], uv[1], uv[3]]); else b.tri(p[0], p[3], p[1], [n[0], n[3], n[1]], [uv[0], uv[3], uv[1]]); }
    else if (fwd) b.quad(p[0], p[1], p[2], p[3], uv, n); else b.quad(p[0], p[3], p[2], p[1], [uv[0], uv[3], uv[2], uv[1]], [n[0], n[3], n[2], n[1]]);
  }
  let topY = -1e9; for (let k = 0; k < sim.n; k++) topY = Math.max(topY, sim.P[k * 3 + 1]);
  return { sim, bl, pt: (i, j) => sim.pos(pt(i, j)), N: (i, j) => N(pt(i, j)), ni, nj, topY, tint };
}
const topMeridian = (s) => { let best = 0, by = -1e9; for (let i = 0; i < s.ni; i++) { let y = 0; for (let j = 2; j < s.nj - 2; j++) y += s.pt(i, j)[1]; if (y > by) { by = y; best = i; } } return best; };

/** duffel(b, {x,z,y,rot,L(0.75),r(0.19),fill(0.7),seed,tint,strapTint}) — slumped holdall with zip seam, end panels, two handles. */
export const duffel = wrap('duffel', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 41)), tint = o.tint || pick(R, FABRIC_TINTS.tarp), endT = shade(tint, 0.7);
  const s = stuffedCore(b, { shape: 'duffel', L: o.L ?? 0.75, r: o.r ?? 0.19, fill: o.fill ?? 0.62, ...o, tint, tintFn: (u, v) => (v < 0.09 || v > 0.91 ? endT : tint), bend: 0.08 });
  const im = topMeridian(s), seam = [];
  for (let j = 2; j < s.nj - 2; j++) { const p = s.pt(im, j), n = s.N(im, j); seam.push(add(p, mul(n, 0.004))); }
  b.mat(MT.PLASTIC).tint(0.12, 0.12, 0.12); b.tube(seam, 0.007, { segs: 4 });
  // handles: loops between two points either side of the seam near the middle
  b.mat(MT.FABRIC).tint(...(o.strapTint || shade(tint, 0.55)));
  for (const side of [-1, 1]) {
    const j0 = Math.round(s.nj * 0.36), j1 = Math.round(s.nj * 0.64), ii = im + side * 2;
    const a = s.pt(ii, j0), c = s.pt(ii, j1), up = norm(add(s.N(ii, j0), s.N(ii, j1)));
    const flop = norm(add(up, mul(s.N(im + side * 5, Math.round(s.nj / 2)), 1.4 + R()))); // handles flop to the side
    const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8, bump = Math.sin(t * PI) * 0.11; pts.push(add(add(mul(a, 1 - t), mul(c, t)), mul(flop, bump + 0.006))); }
    b.tube(pts, 0.011, { segs: 4 });
  }
  // strap seams around the ends
  b.tint(...shade(tint, 0.5));
  for (const j of [2, s.nj - 3]) { const ring = []; for (let i = 0; i <= s.ni; i++) ring.push(add(s.pt(i, j), mul(s.N(i, j), 0.003))); b.tube(ring, 0.006, { segs: 3 }); }
  if (o.collide !== false && s.topY - (o.y ?? 0) > 0.45) b.collide(o.x - 0.4, o.y ?? 0, o.z - 0.4, o.x + 0.4, s.topY, o.z + 0.4);
  return { topY: s.topY };
});

/** sandbag(b, {x,z,y,rot,L(0.55),r(0.07),W(0.17),fill(0.85),seed,tint}) — hessian sandbag, slumped, tied ear at one end. */
export const sandbag = wrap('sandbag', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 43)), tint = o.tint || jitT(R, [0.78, 0.64, 0.42], 0.1);
  const s = stuffedCore(b, { shape: 'sandbag', L: o.L ?? 0.5, r: o.r ?? 0.075, W: o.W ?? 0.17, fill: o.fill ?? 0.8, ...o, tint, bend: 0.05, res: 18, resL: 18 });
  // tied ear: small gathered cone at the j=nj-1 end
  const tip = s.pt(0, s.nj - 1), n = s.N(0, s.nj - 1);
  const a = add(tip, mul(n, 0.005)), c = add(tip, add(mul(n, 0.07), [0, 0.02, 0]));
  b.tint(...shade(tint, 0.9));
  b.tube([sub(a, mul(n, 0.02)), a, c], (t) => lerp(0.035, 0.012, t), { segs: 6 });
  b.mat(MT.FABRIC).tint(0.5, 0.42, 0.3); b.tube(ringPts(add(a, mul(n, 0.012)), norm(cross(n, [0, 1, 0])), [0, 1, 0], 0.02, 8), 0.004, { segs: 3 });
  return { topY: s.topY };
});

/** sack(b, {x,z,y,rot,H(0.7),r(0.2),fill(0.75),seed,tint,lean}) — upright grain sack, slumped, gathered neck tied with twine. */
export const sack = wrap('sack', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 47)), tint = o.tint || jitT(R, [0.74, 0.62, 0.42], 0.12), H = o.H ?? 0.7, r = o.r ?? 0.2;
  const s = stuffedCore(b, { shape: 'sack', L: H, r, W: r * 0.85, fill: o.fill ?? 0.97, pressure: 1, ...o, tint, bend: 0.3, res: 20, resL: 22 });
  const tip = s.pt(0, s.nj - 1);
  b.mat(MT.FABRIC).tint(...shade(tint, 0.95));
  const ear = []; for (let k = 0; k < 4; k++) ear.push(add(tip, [rr(R, -0.02, 0.02) + k * 0.01, k * 0.03, rr(R, -0.02, 0.02)]));
  b.tube(ear, (t) => lerp(0.035, 0.05, t), { segs: 7 });
  b.tint(0.45, 0.38, 0.26); b.tube(ringPts(add(tip, [0, 0.01, 0]), [1, 0, 0], [0, 0, 1], 0.028, 8), 0.005, { segs: 3 });
  if (s.topY - (o.y ?? 0) > 0.45 && o.collide !== false) b.collide(o.x - r, o.y ?? 0, o.z - r, o.x + r, s.topY, o.z + r);
  return { topY: s.topY };
});

/** pillow(b, {x,z,y,rot,L(0.55),W(0.2),r(0.07),fill,seed,tint}) */
export const pillow = wrap('pillow', (b, o = {}) => { const s = stuffedCore(b, { shape: 'pillow', L: o.L ?? 0.55, r: o.r ?? 0.07, W: o.W ?? 0.2, fill: o.fill ?? 0.8, ...o, bend: 0.04, res: 18, resL: 18 }); return { topY: s.topY }; });

// ------------------------------------------------------------------------------------------------
/** bevelled box (chamfer c) centred on x/z, from y0 to y1 — 26 tris. */
function bevelBox(b, x0, y0, z0, x1, y1, z1, c = 0.01) {
  c = Math.min(c, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3);
  const lo = [[x0 + c, y0, z0 + c], [x1 - c, y0, z0 + c], [x1 - c, y0, z1 - c], [x0 + c, y0, z1 - c]];
  const m0 = [[x0, y0 + c, z0], [x1, y0 + c, z0], [x1, y0 + c, z1], [x0, y0 + c, z1]];
  const m1 = [[x0, y1 - c, z0], [x1, y1 - c, z0], [x1, y1 - c, z1], [x0, y1 - c, z1]];
  const hi = [[x0 + c, y1, z0 + c], [x1 - c, y1, z0 + c], [x1 - c, y1, z1 - c], [x0 + c, y1, z1 - c]];
  // rings are CW from above (x0z0 -> x1z0 -> x1z1 -> x0z1 is CW seen from +y) -> reverse
  const rv = (a) => [a[0], a[3], a[2], a[1]];
  const L0 = lo, M0 = m0, M1 = m1, H1 = hi;
  loft2(b, L0, M0, true, false); loft2(b, M0, M1, false, false); loft2(b, M1, H1, false, true);
}

/**
 * bedroll(b, o) — canvas-over-foam sleeping mat with its foot end still rolled, a slumped pillow, and a wool blanket
 * dropped over it with a turned-down top and a striped woven border, draping over the sides onto the floor.
 * o: x, z, y (floor 0), rot, seed, len (1.9), wid (0.66), padTint, blanketTint, pattern ('blanket'), blanketW (1.5), blanketL (1.9),
 *    pillow (true), blanket (true), quality (40), subdiv (1)
 */
export const bedroll = wrap('bedroll', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 51)), y = o.y ?? 0, Ln = o.len ?? 1.9, Wd = o.wid ?? 0.66, rot = o.rot ?? 0, padT = o.padTint || jitT(R, [0.48, 0.47, 0.32], 0.1), th = 0.045;
  const roll = 0.28; // rolled foot length consumed
  b.translate(o.x, y, o.z).rotY(rot);
  b.mat(MT.FABRIC).tint(...padT);
  const z0 = -Ln / 2 + roll, z1 = Ln / 2;
  bevelBox(b, -Wd / 2, 0, z0, Wd / 2, th, z1, 0.018);
  // rolled foot: spiral of the mat seen at the ends
  const rc = 0.11;
  b.push().translate(0, rc, -Ln / 2 + roll - rc * 0.4).rotZ(PI / 2);
  b.cyl(0, -Wd / 2, 0, rc, Wd, { segs: 16, caps: false });
  b.tint(...shade(padT, 0.75));
  for (const sgn of [-1, 1]) { const sp = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU * 2.6, rad = rc - 0.012 - (k / 40) * (rc - 0.03); sp.push([Math.cos(a) * rad, sgn * (Wd / 2 - 0.004), Math.sin(a) * rad]); } b.tube(sp, 0.012, { segs: 4 }); b.tint(...shade(padT, 0.75)); b.cyl(0, sgn > 0 ? Wd / 2 - 0.01 : -Wd / 2, 0, rc - 0.004, 0.01, { segs: 16 }); }
  b.pop();
  // straps on the roll
  b.mat(MT.FABRIC).tint(0.2, 0.17, 0.12);
  for (const sx of [-0.18, 0.18]) b.tube(ringPts([sx, rc, -Ln / 2 + roll - rc * 0.4], [0, 0, 1], [0, 1, 0], rc + 0.006, 14), 0.008, { segs: 3 });
  // world-space transform helpers for colliders
  const cs = Math.cos(rot), sn = Math.sin(rot), Wp = (lx, ly, lz) => [o.x + lx * cs + lz * sn, y + ly, o.z - lx * sn + lz * cs];
  const cols = [
    { type: 'box', c: Wp(0, th / 2, (z0 + z1) / 2), h: [Wd / 2, th / 2, (z1 - z0) / 2], rot, round: 0.015 },
    { type: 'capsule', a: Wp(-Wd / 2, rc, -Ln / 2 + roll - rc * 0.4), b: Wp(Wd / 2, rc, -Ln / 2 + roll - rc * 0.4), r: rc },
  ];
  b.pop(); b.push();
  if (o.pillow !== false) {
    const pz = Ln / 2 - 0.22, pp = Wp(rr(R, -0.06, 0.06), th, pz);
    const pr = pillow(b, { x: pp[0], z: pp[2], y: y + th, rot: rot + PI / 2 + rr(R, -0.25, 0.25), L: 0.52, W: 0.17, r: 0.075, seed: o.seed, tint: o.pillowTint || jitT(R, [0.82, 0.78, 0.68], 0.08) });
    cols.push({ type: 'capsule', a: Wp(-0.2, th + 0.06, pz), b: Wp(0.2, th + 0.06, pz), r: 0.07 });
  }
  if (o.blanket !== false) {
    const bw = o.blanketW ?? 1.45, bl = o.blanketL ?? 1.75, fd = o.fold ?? rr(R, 0.18, 0.3), off = Wp(rr(R, -0.08, 0.08), 0, (Ln / 2 - 0.45) - bl * (0.5 - fd) + rr(R, -0.05, 0.05));
    clothDrop(b, { x: off[0], z: off[2], floor: y, w: bw, l: bl, rot: rot + rr(R, -0.18, 0.18), colliders: cols, seed: o.seed, tint: o.blanketTint || pick(R, FABRIC_TINTS.wool), pattern: o.pattern ?? 'blanket',
      stiffness: 0.3, fold: fd, crumple: o.crumple ?? 0.08, quality: o.quality ?? 40, subdiv: o.subdiv ?? 1, thickness: 0.012, y0: y + 0.3, tilt: rr(R, 0.05, 0.15), slide: [rr(R, -0.3, 0.3), rr(R, -0.3, 0.3)] });
  }
  return {};
});

/**
 * ragPile(b, {x,z,y,count(4),size(0.75),seed,tints,crumple(0.8),quality(26)}) — several rags/clothes heaped together
 * (one simulation, self-colliding, so the layers rest on each other).
 */
export const ragPile = wrap('ragPile', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 61)), n = o.count ?? 4, sz = o.size ?? 0.75, y = o.y ?? 0, sim = new ClothSim(), pats = [];
  for (let k = 0; k < n; k++) {
    const w = sz * rr(R, 0.55, 1.15), l = sz * rr(R, 0.6, 1.3), [nx, ny, du, dv] = gridRes(w, l, o.quality ?? 26), a = R() * TAU, cs = Math.cos(a), sn = Math.sin(a);
    const ox = o.x + rr(R, -0.15, 0.15) * sz, oz = o.z + rr(R, -0.15, 0.15) * sz, h = y + 0.15 + k * 0.12, ns = seedOf(o.seed, 70 + k);
    const p = sim.addGrid({ nx, ny, du, dv, bend: 0.12, pos: (i, j) => { const u = (i * du - w / 2) * 0.75, v = (j * dv - l / 2) * 0.75; return [ox + u * cs + v * sn, h + (fbm(i * 0.3, j * 0.3, ns, 2) - 0.5) * 0.25, oz - u * sn + v * cs]; } });
    pats.push([p, w, l]);
  }
  const cr = o.crumple ?? 0.8, T = 260;
  sim.run({ steps: o.steps ?? 340, iters: o.iters ?? 5, friction: 0.7, thickness: 0.006, self: 0.022, selfEvery: 2, ground: y, damping: 0.99, minSteps: 240, colliders: o.colliders || [],
    frictionFn: (s) => (s < T ? 0.3 : 0.8), force: (i, P, s) => (s < T ? [(o.x - P[i * 3]) * cr * 10 * (1 - s / T), 0, (o.z - P[i * 3 + 2]) * cr * 10 * (1 - s / T)] : null) });
  const tints = o.tints || FABRIC_TINTS.rag;
  pats.forEach(([p, w, l], k) => { const t = jitT(R, pick(R, tints), 0.1); emitCloth(b, sim, p, { thickness: 0.006, tintFn: fabricPattern(R() < 0.3 ? pick(R, ['stripes', 'check']) : 'plain', t, w, l, (o.seed ?? 1) + k), tint: t, hem: R() < 0.5, floorY: y }); });
  return {};
});

/**
 * rope(b, {a, c, sag (m, 0.2), r (0.008), segs (around, 5), n (points, 24), strands (0|3), floor (y|null: the rope lies on it where it would pass below),
 *           mat, tint}) — catenary tube. cable(b, same) = smooth dark cable defaults.
 * Returns the polyline points.
 */
export const rope = wrap('rope', (b, o = {}) => {
  const r = o.r ?? 0.008, pts = catenary(o.a, o.c, o.sag ?? 0.2, o.n ?? 24, o.k ?? 1.4);
  if (o.floor != null) for (const p of pts) p[1] = Math.max(p[1], o.floor + r);
  b.mat(o.mat ?? MT.FABRIC); setT(b, o.tint || [0.62, 0.52, 0.36]);
  if (o.strands) {
    // three twisted strands around the centreline
    const n = pts.length, sub2 = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const t = k / 4; sub2.push(add(mul(pts[i], 1 - t), mul(pts[i + 1], t))); } sub2.push(pts[n - 1]);
    let along = 0; const T = sub2.map((p, i) => { if (i) along += len(sub(p, sub2[i - 1])); return along; });
    for (let s = 0; s < o.strands; s++) {
      const line = sub2.map((p, i) => { const tg = norm(sub(sub2[Math.min(i + 1, sub2.length - 1)], sub2[Math.max(i - 1, 0)])), u = norm(cross(tg, Math.abs(tg[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(tg, u), a = T[i] / (r * 9) * TAU + s * TAU / o.strands; return add(p, add(mul(u, Math.cos(a) * r * 0.45), mul(v, Math.sin(a) * r * 0.45))); });
      b.tube(line, r * 0.58, { segs: o.segs ?? 4 });
    }
  } else b.tube(pts, r, { segs: o.segs ?? 5 });
  return pts;
});
export const cable = (b, o = {}) => rope(b, { r: 0.006, mat: MT.PLASTIC, tint: [0.08, 0.08, 0.08], segs: 5, ...o });

/**
 * bunting(b, {a, c, sag (0.25), count (auto ~ 1 per 0.3 m), seed, size (0.2 width), drop (0.26 length), tints, wind ([0,0,0.8]), quality (7)})
 * — cord + triangular pennants, each simulated (so they hang, twist slightly and ripple).
 */
export const bunting = wrap('bunting', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 81)), a = o.a, c = o.c, span = len(sub(c, a)), count = o.count ?? Math.max(2, Math.round(span / 0.3));
  const pw = o.size ?? 0.2, ph = o.drop ?? 0.26, sag = o.sag ?? 0.25;
  const cord = catenary(a, c, sag, 48), cAt = (t) => { const f = clamp(t, 0, 1) * 48, k = Math.min(47, Math.floor(f)), u = f - k; return add(mul(cord[k], 1 - u), mul(cord[k + 1], u)); };
  b.mat(MT.FABRIC).tint(0.8, 0.76, 0.66); b.tube(cord, 0.0035, { segs: 4 });
  const sim = new ClothSim(), pats = [], nq = o.quality ?? 7, nyq = Math.round(nq * ph / pw * 0.9) + 1, du = pw / (nq - 1), dv = ph / (nyq - 1);
  const spacing = 1 / count;
  for (let k = 0; k < count; k++) {
    const tc = (k + 0.5) * spacing, half = (pw / 2) / span;
    const p0 = cAt(tc - half), p1 = cAt(tc + half), tw = rr(R, -0.35, 0.35);
    const along = norm(sub(p1, p0)), side = norm(cross(along, [0, 1, 0]));
    // trapezoid-mapped grid: columns converge towards the tip, rest lengths taken from this shape
    const patch = sim.addGrid({ nx: nq, ny: nyq, du, dv, bend: 0.05, restFromPos: true, pos: (i, j) => { const f = j / (nyq - 1), t = 0.5 + (i / (nq - 1) - 0.5) * lerp(1, 0.04, f); const top = add(mul(p0, 1 - t), mul(p1, t)); return add(top, add([0, -j * dv, 0], mul(side, j * dv * tw))); } });
    for (let i = 0; i < nq; i++) { const t = i / (nq - 1); sim.pin(patch.I(i, 0), add(mul(p0, 1 - t), mul(p1, t))); }
    pats.push(patch);
  }
  const wind = o.wind ?? [rr(R, -0.5, 0.5), 0, rr(R, 0.4, 1.0)];
  sim.run({ steps: 260, iters: 5, friction: 0.5, ground: o.floor ?? -1e3, wind, gust: 0.8, damping: 0.97, sleep: false });
  const tints = o.tints || FABRIC_TINTS.bunting, off = Math.floor(R() * tints.length);
  pats.forEach((p, k) => { const t = jitT(R, tints[(k + off) % tints.length], 0.06); emitCloth(b, sim, p, { thickness: 0.002, tint: shade(t, rr(R, 0.75, 1.0)), dirt: 0, edgeStrips: false, hem: ['bottom'], hemR: 0.003 }); });
  return { cord };
});

/**
 * tarpLeanTo(b, {x,z,y,rot,w (2.4),depth (1.6),h (1.3),seed,tint,quality (34),stones (true)}) — two poles with a ridge line,
 * a tarp hung from the line and staked/weighed at the back, sagging between ties. Adds pole colliders.
 */
export const tarpLeanTo = wrap('tarpLeanTo', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 91)), y = o.y ?? 0, w = o.w ?? 2.4, dp = o.depth ?? 1.6, h = o.h ?? 1.3, rot = o.rot ?? 0;
  const cs = Math.cos(rot), sn = Math.sin(rot), Wp = (lx, ly, lz) => [o.x + lx * cs + lz * sn, y + ly, o.z - lx * sn + lz * cs];
  const poleA = Wp(-w / 2, 0, 0), poleC = Wp(w / 2, 0, 0);
  // poles
  b.mat(MT.WOOD).tint(0.95);
  for (const p of [poleA, poleC]) { b.push().translate(p[0], p[1], p[2]).rotZ(rr(R, -0.05, 0.05)); b.cyl(0, 0, 0, 0.028, h + 0.12, { segs: 7, r2: 0.022 }); b.pop(); b.collide(p[0] - 0.05, y, p[2] - 0.05, p[0] + 0.05, y + h + 0.1, p[2] + 0.05); }
  const ridge = catenary(Wp(-w / 2, h, 0), Wp(w / 2, h, 0), 0.06, 32);
  rope(b, { a: Wp(-w / 2, h, 0), c: Wp(w / 2, h, 0), sag: 0.06, r: 0.005 });
  // guy lines
  for (const [sx, lp] of [[-1, poleA], [1, poleC]]) { const st = Wp(sx * (w / 2 + 0.7), 0, rr(R, 0.3, 0.5)); rope(b, { a: add(lp, [0, h, 0]), c: st, sag: 0.03, r: 0.004 }); b.mat(MT.WOOD).tint(0.8); b.push().translate(st[0], y, st[2]).rotZ(0.3 * sx); b.cyl(0, -0.05, 0, 0.012, 0.2, { segs: 5, r2: 0.008 }); b.pop(); }
  const tw = w * 0.95, tl = Math.hypot(h, dp) + 0.45, [nx, ny, du, dv] = gridRes(tw, tl, o.quality ?? 34);
  const sim = new ClothSim(), ns = seedOf(o.seed, 3);
  const slope = Math.atan2(h, dp), dirD = [0, -Math.sin(slope), -Math.cos(slope)];
  const patch = sim.addGrid({ nx, ny, du, dv, bend: 0.3, pos: (i, j) => { const lx = i * du - tw / 2, d = j * dv; const p = [lx, h + dirD[1] * d, dirD[2] * d]; if (p[1] < 0.02) { p[2] -= (0.02 - p[1]) * 0.3; p[1] = 0.02 + (fbm(i * 0.3, j * 0.3, ns) - 0.5) * 0.04; } return Wp(p[0], p[1], p[2]); } });
  // tie points along the ridge
  const ties = 5; for (let k = 0; k < ties; k++) { const i = Math.round(k / (ties - 1) * (nx - 1)), t = i / (nx - 1); const f = t * 32, kk = Math.min(31, Math.floor(f)), u = f - kk; sim.pin(patch.I(i, 0), add(add(mul(ridge[kk], 1 - u), mul(ridge[kk + 1], u)), [0, -0.012, 0])); }
  const backJ = Math.round((Math.hypot(h, dp) + 0.05) / dv); const pinsB = [];
  for (const i of [0, nx - 1]) { const id = patch.I(i, Math.min(ny - 1, backJ)); const p = sim.pos(id); sim.pin(id, [p[0], y + 0.01, p[2]]); pinsB.push(p); }
  sim.run({ steps: 320, iters: 6, friction: 0.8, thickness: 0.006, ground: y, damping: 0.985, minSteps: 200, wind: o.wind });
  const tint = o.tint || pick(R, FABRIC_TINTS.tarp);
  emitCloth(b, sim, patch, { thickness: 0.004, tint, tintFn: (u, v) => noiseTint(tint, u, v, ns, 0.1), hem: true, hemR: 0.006, floorY: y });
  // stones weighing the back edge
  if (o.stones !== false) { b.mat(MT.CONC); for (let k = 0; k < 3; k++) { const i = Math.round((k + 0.5) / 3 * (nx - 1)), p = sim.pos(patch.I(i, ny - 2)); setT(b, jitT(R, [1, 0.95, 0.9], 0.15)); b.blob(p[0], p[1] + 0.05, p[2], rr(R, 0.08, 0.13), rr(R, 0.05, 0.08), rr(R, 0.08, 0.12), { seed: (o.seed ?? 1) + k, jitter: 0.25, segs: 7 }); } }
  return { sim, patch };
});

// ================================================================================================
// DEBRIS — tiny convex pieces (<= 20 tris), scatter with drifts/lanes/clumps, rubble piles, slabs, drums
// ================================================================================================
// A piece is built in a local frame as { v: [[x,y,z]...], f: [[a,b,c,slot]...], smooth } (slot 0 = body material,
// slot 1 = face material e.g. glaze / paint), then oriented, rested on the surface and emitted.
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { v, f };
})();
const OCT = { v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[2, 4, 0], [2, 1, 4], [2, 5, 1], [2, 0, 5], [3, 0, 4], [3, 4, 1], [3, 1, 5], [3, 5, 0]] };
// cube corner order: index = x | y<<1 | z<<2
const HEXF = [[1, 3, 7], [1, 7, 5], [0, 4, 6], [0, 6, 2], [2, 6, 7], [2, 7, 3], [0, 1, 5], [0, 5, 4], [4, 5, 7], [4, 7, 6], [0, 2, 3], [0, 3, 1]];
function prismPiece(poly, y0, y1, topSlot = 0, sideSlot = 0, lift = null) {
  const n = poly.length, v = [], f = [];
  for (const [x, z] of poly) v.push([x, y0 + (lift ? lift(x, z) : 0), z]);
  for (const [x, z] of poly) v.push([x, y1 + (lift ? lift(x, z) : 0), z]);
  for (let i = 1; i < n - 1; i++) { f.push([n, n + i + 1, n + i, topSlot]); f.push([0, i, i + 1, sideSlot]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([j, i, n + i, sideSlot], [j, n + i, n + j, sideSlot]); }
  return { v, f };
}
function tubePiece(pts, r, sides = 3, capA = false) {
  const v = [], f = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const tg = norm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])), u = norm(cross(tg, Math.abs(tg[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(tg, u);
    const rr2 = typeof r === 'function' ? r(i / (n - 1)) : r;
    for (let s = 0; s < sides; s++) { const a = s / sides * TAU; v.push(add(pts[i], add(mul(u, Math.cos(a) * rr2), mul(w, Math.sin(a) * rr2)))); }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) { const a = i * sides + s, c = i * sides + (s + 1) % sides; f.push([a, c, c + sides, 0], [a, c + sides, a + sides, 0]); }
  if (capA) for (let s = 1; s < sides - 1; s++) f.push([0, s + 1, s, 0]);
  return { v, f };
}

/** list of debris kinds understood by debrisPiece / scatterDebris */
export const DEBRIS_KINDS = ['pebble', 'chip', 'crumb', 'brick', 'tileShard', 'plaster', 'glass', 'twig', 'splinter', 'nail', 'scrap', 'butt', 'cap', 'stoneChip'];
// size ranges [min,max] in metres (longest dimension), materials (getter names on MT), tint palettes
const DK = { // t: wanted linear albedo colours (converted to tints for whatever material is in use)
  pebble: { s: [0.008, 0.045], m: ['GRAVEL', 'CONC'], t: [[0.36, 0.34, 0.31], [0.26, 0.25, 0.23], [0.44, 0.40, 0.35], [0.19, 0.19, 0.19], [0.33, 0.28, 0.23], [0.5, 0.48, 0.45]] },
  chip: { s: [0.012, 0.07], m: ['CONC', 'SPALL', 'CONC_SM'], t: [[0.38, 0.36, 0.33], [0.46, 0.44, 0.41], [0.31, 0.30, 0.28]] },
  stoneChip: { s: [0.015, 0.08], m: ['TRAV', 'MARBLE', 'STONE'], t: [[0.55, 0.50, 0.42], [0.6, 0.58, 0.54], [0.2, 0.19, 0.18]] },
  crumb: { s: [0.004, 0.014], m: ['RUBBLE', 'CONC'], t: [[0.32, 0.30, 0.27], [0.42, 0.40, 0.36], [0.24, 0.23, 0.21]] },
  brick: { s: [0.04, 0.12], m: ['BRICK'], t: [[0.42, 0.17, 0.09], [0.38, 0.20, 0.12], [0.30, 0.13, 0.08], [0.45, 0.24, 0.14]] },
  tileShard: { s: [0.025, 0.09], m: ['TILE'], t: [[0.75, 0.75, 0.70], [0.15, 0.45, 0.42], [0.65, 0.45, 0.15], [0.12, 0.22, 0.50], [0.72, 0.67, 0.52]] },
  plaster: { s: [0.02, 0.11], m: ['PLASTER'], t: [[0.70, 0.66, 0.58], [0.60, 0.62, 0.55], [0.52, 0.64, 0.62], [0.72, 0.60, 0.42]] },
  glass: { s: [0.015, 0.07], m: ['GLASS'], t: [[0.05, 0.13, 0.06], [0.13, 0.07, 0.025], [0.35, 0.38, 0.38], [0.04, 0.09, 0.06]] },
  twig: { s: [0.04, 0.2], m: ['BARK'], t: [[0.14, 0.10, 0.07], [0.2, 0.16, 0.12], [0.1, 0.08, 0.06]] },
  splinter: { s: [0.03, 0.14], m: ['WOOD'], t: [[0.30, 0.22, 0.15], [0.38, 0.30, 0.2], [0.2, 0.15, 0.1]] },
  nail: { s: [0.03, 0.08], m: ['RUST'], t: [[0.2, 0.11, 0.06], [0.25, 0.14, 0.08]] },
  scrap: { s: [0.04, 0.12], m: ['PAPER'], t: [[0.75, 0.72, 0.62], [0.60, 0.55, 0.45], [0.70, 0.68, 0.66], [0.55, 0.42, 0.28]] },
  butt: { s: [0.02, 0.035], m: ['PAPER'], t: [[0.85, 0.82, 0.75]] },
  cap: { s: [0.026, 0.03], m: ['IRON'], t: [[0.5, 0.08, 0.05], [0.1, 0.2, 0.45], [0.55, 0.55, 0.5], [0.6, 0.45, 0.1]] },
};
const ALB = (m) => (MATS[m] ? MATS[m].albedo : [0.5, 0.5, 0.5]);
/** tint that turns material m into the wanted linear albedo c (clamped to the 0..2 tint range) */
export function tintFor(m, c) { const a = ALB(m); return [clamp(c[0] / a[0], 0.05, 2), clamp(c[1] / a[1], 0.05, 2), clamp(c[2] / a[2], 0.05, 2)]; }
const hasMat = () => true;
/** build a local piece of the given kind; returns {v, f, smooth, slot1Mat, flat (true for things that lie flat)} */
function makePiece(kind, R, s) {
  switch (kind) {
    case 'pebble': {
      const sx = 1, sy = rr(R, 0.45, 0.8), sz = rr(R, 0.6, 1), j = rr(R, 0.08, 0.2);
      return { v: ICO.v.map((p) => { const k = 1 + (R() - 0.5) * 2 * j; return [p[0] * sx * k * s * 0.5, p[1] * sy * k * s * 0.5, p[2] * sz * k * s * 0.5]; }), f: ICO.f.map((t) => [t[0], t[1], t[2], 0]), smooth: true };
    }
    case 'crumb': return { v: OCT.v.map((p) => [p[0] * s * rr(R, 0.3, 0.6), p[1] * s * rr(R, 0.2, 0.45), p[2] * s * rr(R, 0.3, 0.6)]), f: OCT.f.map((t) => [t[0], t[1], t[2], 0]) };
    case 'chip': case 'stoneChip': {
      if (R() < 0.35) { // wedge: triangular prism
        const p = jagPoly(R, 3, s * 0.5, 0.3, rr(R, 1, 1.6)), h = s * rr(R, 0.18, 0.45);
        return prismPiece(p, 0, h, 0, 0, (x, z) => (x * rr(R, -0.3, 0.3)));
      }
      const hx = s * 0.5, hy = s * rr(R, 0.15, 0.45), hz = s * rr(R, 0.25, 0.5), v = [];
      if (R() < 0.6) return bigChunk(R, hx, hy * 0.5, hz);
      for (let k = 0; k < 8; k++) v.push([(k & 1 ? hx : -hx) * rr(R, 0.55, 1.1), (k & 2 ? hy : 0) * rr(R, 0.5, 1.2), (k & 4 ? hz : -hz) * rr(R, 0.55, 1.1)]);
      const c = (R() * 4 | 0) | 2; v[c] = [v[c][0] * 0.45, v[c][1] * 0.35, v[c][2] * 0.45]; // knocked-off top corner
      return { v, f: HEXF.map((t) => [t[0], t[1], t[2], 0]) };
    }
    case 'brick': {
      const L = s, W = 0.09 * rr(R, 0.9, 1.05), H = 0.055 * rr(R, 0.9, 1.1), v = [];
      for (let k = 0; k < 8; k++) v.push([k & 1 ? L / 2 : -L / 2, k & 2 ? H : 0, k & 4 ? W / 2 : -W / 2]);
      // fracture end (+x): replace +x face with a 4-tri fan around an offset bulge
      const bx = L / 2 + rr(R, -0.03, 0.025), by = H * rr(R, 0.3, 0.7), bz = W * rr(R, -0.25, 0.25);
      for (const k of [1, 3, 5, 7]) { v[k][0] += rr(R, -0.025, 0.02); }
      v.push([bx, by, bz]); // 8
      if (R() < 0.5) { v[6][1] -= H * rr(R, 0.1, 0.4); v[6][0] += 0.01; } // chipped arris
      const f = HEXF.slice(2).map((t) => [t[0], t[1], t[2], 0]);
      f.push([1, 3, 8, 1], [3, 7, 8, 1], [7, 5, 8, 1], [5, 1, 8, 1]);
      return { v, f, slot1: 'fracture' };
    }
    case 'tileShard': {
      const p = jagPoly(R, R() < 0.5 ? 4 : 5, s * 0.5, 0.45, rr(R, 1, 1.5)), t = rr(R, 0.006, 0.011);
      // one straight factory edge: snap two consecutive points onto a line
      if (R() < 0.6) { p[1][1] = p[0][1]; }
      return { ...prismPiece(p, 0, t, 1, 0), flat: true, slot1: 'glaze' };
    }
    case 'plaster': {
      const n = 5, p = jagPoly(R, n, s * 0.5, 0.4, rr(R, 1, 1.6)), t = rr(R, 0.003, 0.008), curl = rr(R, 0.15, 0.9) / Math.max(0.01, s), ax = R() * TAU, ca = Math.cos(ax), sa = Math.sin(ax);
      const lift = (x, z) => { const d = x * ca + z * sa; return d * d * curl * 0.5; };
      const v = [], f = [];
      v.push([0, t, 0]); for (const [x, z] of p) v.push([x, t + lift(x, z), z]);
      v.push([0, 0, 0]); for (const [x, z] of p) v.push([x, lift(x, z), z]);
      const o = n + 1;
      for (let i = 0; i < n; i++) { const a = 1 + i, c = 1 + (i + 1) % n; f.push([0, c, a, 1], [o, o + a, o + c, 0], [c, o + c, o + a, 0], [c, o + a, a, 0]); }
      return { v, f, flat: true, slot1: 'paint' };
    }
    case 'glass': {
      const p = jagPoly(R, R() < 0.6 ? 3 : 4, s * 0.5, 0.5, rr(R, 1.2, 2.4)), t = 0.003;
      const lift = R() < 0.4 ? ((x, z) => (x * x + z * z) * rr(R, 2, 6)) : null; // bottle-wall curvature
      return { ...prismPiece(p, 0, t, 0, 0, lift), flat: true };
    }
    case 'twig': {
      const L = s, n = 4, pts = []; let dir = [1, 0, 0], p = [-L / 2, 0, 0];
      for (let i = 0; i < n; i++) { pts.push(p.slice()); dir = norm(rotYv(add(dir, [0, rr(R, -0.15, 0.25), 0]), rr(R, -0.5, 0.5))); p = add(p, mul(dir, L / (n - 1))); }
      const r0 = rr(R, 0.0015, 0.004) * (0.7 + L * 2);
      return { ...tubePiece(pts, (t) => r0 * (1 - t * 0.5), 3), flat: true };
    }
    case 'splinter': {
      const w = s * rr(R, 0.08, 0.2), h = w * rr(R, 0.3, 0.6);
      const p = [[-s / 2, -w * 0.2], [s / 2, -w * 0.5], [s / 2 - w, w * 0.5], [-s / 2 + w * 0.3, w * 0.4]];
      return { ...prismPiece(p, 0, h, 0, 0), flat: true };
    }
    case 'nail': {
      const L = s, bend = R() < 0.5 ? rr(R, 0.2, 1.2) : 0, r = 0.0018 + L * 0.012;
      const pts = [[-L / 2, r, 0], [L * (0.1 - bend * 0.1), r + bend * L * 0.12, 0], [L / 2 - bend * L * 0.25, r + bend * L * 0.35, 0]];
      const tp = tubePiece(pts, (t) => r * (1 - t * 0.5), 3);
      const hv = tp.v.length, hr = r * 2.4; // head
      tp.v.push([-L / 2, r, 0]); for (let s2 = 0; s2 < 3; s2++) { const a = s2 / 3 * TAU; tp.v.push([-L / 2 - 0.0015, r + Math.cos(a) * hr, Math.sin(a) * hr]); }
      tp.f.push([hv + 1, hv + 3, hv + 2, 0]);
      return { ...tp, flat: true };
    }
    case 'scrap': {
      const w = s, d = s * rr(R, 0.5, 0.9), curl = rr(R, 0.2, 1.2), v = [], f = [];
      for (let i = 0; i <= 3; i++) { const u = i / 3 - 0.5, y = (u * u) * curl * w * 0.8 + (i === 0 ? rr(R, 0, 0.01) : 0); v.push([u * w, y, -d / 2 + rr(R, -0.01, 0.01)], [u * w, y, d / 2 + rr(R, -0.01, 0.01)]); }
      for (let i = 0; i < 3; i++) { const a = i * 2; f.push([a, a + 1, a + 3, 0], [a, a + 3, a + 2, 0], [a, a + 3, a + 1, 1], [a, a + 2, a + 3, 1]); }
      return { v, f, flat: true, slot1: 'same', twoSidedPaper: true };
    }
    case 'butt': {
      const L = s, r = 0.0035, pts = [[-L / 2, r, 0], [L / 2, r * 1.05, rr(R, -0.002, 0.002)]];
      const tp = tubePiece(pts, r, 4, true); tp.f.forEach((t, i) => { if (i < 4) t[3] = 1; }); // filter half
      return { ...tp, flat: true, slot1: 'filter' };
    }
    case 'cap': {
      const r = s / 2, h = 0.006, v = [[0, h, 0]], f = [], n = 7;
      for (let i = 0; i < n; i++) { const a = i / n * TAU; v.push([Math.cos(a) * r * 0.9, h, Math.sin(a) * r * 0.9]); }
      for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; v.push([Math.cos(a) * r * (R() < 0.3 ? 0.85 : 1.05), 0.0005, Math.sin(a) * r * (R() < 0.3 ? 0.85 : 1.05)]); }
      for (let i = 0; i < n; i++) { const a = 1 + i, c = 1 + (i + 1) % n, m = 1 + n + i; f.push([0, c, a, 0], [a, c, m, 0]); f.push([a, m, m, 0]); }
      return { v, f: f.filter((t) => t[1] !== t[2]), flat: true, smoothTop: true };
    }
  }
  return makePiece('chip', R, s);
}

// rotation matrix helpers (row-major 3x3)
const mYaw = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const mAxis = (k, a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = k; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
const mMul = (A, B) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return r; };
const mApp = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];

/**
 * emitPiece: orient + rest a local piece on a surface point (x,y,z) with surface normal sn (default up).
 * opts: yaw, tilt (rad), sink (fraction of height pushed into the ground), mat0, mat1, tint0, tint1
 */
function emitPiece(b, pc, x, y, z, o) {
  let M = mYaw(o.yaw || 0);
  if (o.tilt) M = mMul(mAxis(norm([Math.cos(o.tiltDir || 0), 0, Math.sin(o.tiltDir || 0)]), o.tilt), M);
  if (o.sn && o.sn[1] < 0.9999) { const k = cross([0, 1, 0], o.sn), sl = len(k); if (sl > 1e-5) M = mMul(mAxis(mul(k, 1 / sl), Math.asin(Math.min(1, sl))), M); }
  const V2 = pc.v.map((p) => mApp(M, p));
  let mn = 1e9, mx = -1e9; for (const p of V2) { if (p[1] < mn) mn = p[1]; if (p[1] > mx) mx = p[1]; }
  const dy = y - mn - (mx - mn) * (o.sink ?? 0.1);
  for (const p of V2) { p[0] += x; p[1] += dy; p[2] += z; }
  let NV = null;
  if (pc.smooth) { NV = V2.map(() => [0, 0, 0]); for (const [a, c, d] of pc.f) { const n = cross(sub(V2[c], V2[a]), sub(V2[d], V2[a])); for (const k of [a, c, d]) { NV[k][0] += n[0]; NV[k][1] += n[1]; NV[k][2] += n[2]; } } NV = NV.map(norm); }
  let cur = -1;
  for (const [a, c, d, slot] of pc.f) {
    if (slot !== cur) { cur = slot; b.mat(slot ? o.mat1 : o.mat0); const t = slot ? o.tint1 : o.tint0; b.tint(t[0], t[1], t[2]); }
    b.tri(V2[a], V2[c], V2[d], NV ? [NV[a], NV[c], NV[d]] : null);
  }
  return pc.f.length;
}
function kindMats(kind, R, mats) {
  const d = DK[kind] || DK.chip, mname = pick(R, d.m), mat0 = mats?.[kind] ?? MT[mname] ?? MT.CONC;
  const c = jitT(R, pick(R, d.t), 0.12);
  if (kind === 'brick') { const body = R() < 0.25 ? [0.5, 0.48, 0.44] : c; return { mat0, mat1: mat0, tint0: tintFor(mat0, body), tint1: tintFor(mat0, shade(c, 0.9)) }; }
  if (kind === 'tileShard') { const mb = mats?.tileBody ?? MT.BRICK, mg = mats?.tileGlaze ?? MT.TILE; return { mat0: mb, mat1: mg, tint0: tintFor(mb, [0.55, 0.36, 0.24]), tint1: tintFor(mg, c) }; }
  if (kind === 'plaster') { const mb = MT.CONC_SM; return { mat0: mb, mat1: mat0, tint0: tintFor(mb, [0.5, 0.48, 0.44]), tint1: tintFor(mat0, c) }; }
  if (kind === 'butt') return { mat0, mat1: mat0, tint0: tintFor(mat0, c), tint1: tintFor(mat0, [0.75, 0.45, 0.18]) };
  if (kind === 'scrap') return { mat0, mat1: mat0, tint0: tintFor(mat0, c), tint1: tintFor(mat0, shade(c, 0.85)) };
  const t = tintFor(mat0, c); return { mat0, mat1: mat0, tint0: t, tint1: t };
}
/**
 * debrisPiece(b, kind, {x, y, z, seed, size (m, longest dim; default random in the kind's range), sizeScale, yaw, tilt, sn (surface normal), mats, sink})
 * Emits one piece (6-20 tris) resting on y. Returns triangle count.
 */
export function debrisPiece(b, kind, o = {}) {
  const R = rng(seedOf(o.seed, 101)), d = DK[kind] || DK.chip;
  const s = (o.size != null && o.size !== 1 ? o.size : d.s[0] * Math.pow(d.s[1] / d.s[0], Math.pow(R(), 2.2))) * (o.sizeScale ?? 1);
  const pc = makePiece(kind, R, s), m = kindMats(kind, R, o.mats);
  b.push();
  const n = emitPiece(b, pc, o.x ?? 0, o.y ?? 0, o.z ?? 0, { yaw: o.yaw ?? R() * TAU, tilt: o.tilt ?? (pc.flat ? rr(R, 0, 0.12) : rr(R, 0, 0.3)), tiltDir: R() * TAU, sn: o.sn, sink: o.sink ?? (pc.flat ? 0.0 : kind === 'pebble' ? 0.25 : 0.12), ...m });
  b.pop();
  return n;
}

const segDist = (x, z, s) => { const [ax, az, cx, cz] = s, dx = cx - ax, dz = cz - az, L2 = dx * dx + dz * dz || 1e-9; const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const polyDist = (x, z, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, z, [pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]])); return d; };
export const DEFAULT_DEBRIS_KINDS = { pebble: 3, chip: 3.5, crumb: 3, stoneChip: 0.6, brick: 0.12, tileShard: 0.3, plaster: 0.8, glass: 0.25, twig: 0.35, splinter: 0.4, nail: 0.12, scrap: 0.12, butt: 0.08, cap: 0.04 };

/**
 * scatterDebris(b, o) — thousands of small pieces resting on a surface, clustered naturally.
 * o: x0, z0, x1, z1 (region), y (constant) or yFn(x,z) (surface height; tilts pieces to its slope), density (items per m², mean before modulation; 80),
 *    seed, kinds {kind: weight} (DEFAULT_DEBRIS_KINDS), mask(x,z) -> 0..1, avoid [[x0,z0,x1,z1],...],
 *    drift {walls: [[x0,z0,x1,z1],...] segments, width (m, 0.6), amp (extra multiple at the wall foot, 4), big (size boost at walls, 0.6), wallKinds {kind: extra weight}},
 *    lanes [[[x,z],[x,z],...], ...] (walked paths: sparse), laneWidth (0.6), laneFactor (0.12),
 *    patchiness 0..1 (low-frequency density noise, 0.45), clump 0..1 (fraction placed in tight clusters, 0.3), sizeScale (1), mats {kind: MAT},
 *    maxItems (60000), quality (0..1: < 1 drops the smallest pieces first).
 * Returns { count, tris }. No colliders are added (pieces are small).
 */
export const scatterDebris = wrap('scatterDebris', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 111)), { x0, z0, x1, z1 } = o, area = (x1 - x0) * (z1 - z0), ns = seedOf(o.seed, 7);
  const dens = o.density ?? 80, kinds = o.kinds || DEFAULT_DEBRIS_KINDS, dr = o.drift || null, patch = o.patchiness ?? 0.45;
  const yAt = o.yFn || (() => o.y ?? 0);
  const walls = dr?.walls || [], dw = dr?.width ?? 0.6, damp = dr?.amp ?? 4;
  const wallF = (x, z) => { let f = 0; for (const w of walls) { const d = segDist(x, z, w); f += Math.exp(-d / dw) + 0.5 * Math.exp(-d / (dw * 0.25)); } return Math.min(f, 2.2); };
  const lanes = o.lanes || [], lw = o.laneWidth ?? 0.6, lf = o.laneFactor ?? 0.12;
  const field = (x, z) => {
    if (o.avoid) for (const a of o.avoid) if (x > a[0] && x < a[2] && z > a[1] && z < a[3]) return 0;
    let f = o.mask ? o.mask(x, z) : 1; if (f <= 0) return 0;
    f *= (1 - patch) + patch * 2 * ss(0.25, 0.75, fbm(x * 0.7, z * 0.7, ns, 3)) * (0.6 + 0.8 * fbm(x * 3.1, z * 3.1, ns + 5, 2));
    if (walls.length) f *= 1 + damp * wallF(x, z);
    if (lanes.length) { let d = 1e9; for (const L of lanes) d = Math.min(d, polyDist(x, z, L)); f *= lerp(lf, 1, ss(lw * 0.5, lw * 1.3, d)); }
    return f;
  };
  // estimate integral & max of the field
  let fs = 0, fmax = 1e-6; const NS = 3000;
  for (let i = 0; i < NS; i++) { const f = field(lerp(x0, x1, R()), lerp(z0, z1, R())); fs += f; fmax = Math.max(fmax, f); }
  fmax *= 1.15;
  let N = Math.min(o.maxItems ?? 60000, Math.round(dens * area * fs / NS));
  const kl = Object.keys(kinds).filter((k) => kinds[k] > 0), kwBase = kl.map((k) => kinds[k]);
  const wk = dr?.wallKinds || { plaster: 1.5, chip: 1.0, brick: 0.6, tileShard: 0.3, crumb: 2 };
  const pickKind = (wf) => { let tot = 0; const w = kl.map((k, i) => { const v = kwBase[i] * (1 + (wk[k] || 0) * wf); tot += v; return v; }); let r = R() * tot; for (let i = 0; i < kl.length; i++) { r -= w[i]; if (r <= 0) return kl[i]; } return kl[kl.length - 1]; };
  const sample = () => { for (let t = 0; t < 60; t++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); if (R() * fmax < field(x, z)) return [x, z]; } return null; };
  const qual = o.quality ?? 1, sScale = o.sizeScale ?? 1, clumpF = o.clump ?? 0.3;
  let count = 0, tris = 0;
  b.push();
  const place = (x, z, sizeMul, kindHint) => {
    if (x < x0 || x > x1 || z < z0 || z > z1 || field(x, z) <= 0) return;
    const wf = walls.length ? wallF(x, z) : 0, kind = kindHint || pickKind(wf), d = DK[kind] || DK.chip;
    const r = R(); if (qual < 1 && r > qual && kind === 'crumb') return;
    const s = d.s[0] * Math.pow(d.s[1] / d.s[0], Math.pow(R(), 1.7)) * sScale * sizeMul * (1 + (dr?.big ?? 0.25) * Math.min(1, wf));
    const y = yAt(x, z);
    let sn = null; if (o.yFn) { const e = 0.05; sn = norm([yAt(x - e, z) - yAt(x + e, z), 2 * e, yAt(x, z - e) - yAt(x, z + e)]); }
    const pc = makePiece(kind, R, s), m = kindMats(kind, R, o.mats);
    tris += emitPiece(b, pc, x, y, z, { yaw: R() * TAU, tilt: pc.flat ? rr(R, 0, 0.1) : rr(R, 0, 0.35), tiltDir: R() * TAU, sn, sink: pc.flat ? 0 : kind === 'pebble' ? rr(R, 0.15, 0.35) : rr(R, 0.05, 0.2), ...m });
    count++;
  };
  const nClump = Math.round(N * clumpF), nFree = N - nClump;
  for (let i = 0; i < nFree; i++) { const p = sample(); if (p) place(p[0], p[1], 1); }
  // clusters: a broken thing and its bits, or a little drift of grit
  for (let c = 0; c < nClump;) {
    const p = sample(); if (!p) break;
    const k = 4 + Math.floor(R() * 14), rad = rr(R, 0.06, 0.28), main = R() < 0.4 ? pickKind(0) : null;
    for (let i = 0; i < k && c < nClump; i++, c++) { const a = R() * TAU, d = rad * Math.sqrt(-Math.log(1 - R() * 0.95)) * 0.6; place(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, rr(R, 0.5, 1), main && R() < 0.6 ? main : null); }
  }
  b.pop();
  return { count, tris };
});

// ------------------------------------------------------------------------------------------------
/** jittered hexahedron chunk (flat shaded, 12 tris) centred at origin, half sizes h, chipped */
function chunkPiece(R, hx, hy, hz) {
  const v = []; for (let k = 0; k < 8; k++) v.push([(k & 1 ? hx : -hx) * rr(R, 0.6, 1.15), (k & 2 ? hy : -hy) * rr(R, 0.6, 1.15), (k & 4 ? hz : -hz) * rr(R, 0.6, 1.15)]);
  return { v, f: HEXF.map((t) => [t[0], t[1], t[2], 0]) };
}
/** concrete chunk with more facets: hexahedron with 2 corners cut (20 tris) */
function bigChunk(R, hx, hy, hz) {
  const pc = chunkPiece(R, hx, hy, hz);
  // cut a top corner: replace vertex c with 3 vertices along its edges
  const c = 2 + (R() < 0.5 ? 0 : 1) + (R() < 0.5 ? 0 : 4), v = pc.v, nb = [c ^ 1, c ^ 2, c ^ 4], t = rr(R, 0.25, 0.5);
  const cut = nb.map((n) => add(mul(v[c], 1 - t), mul(v[n], t)));
  const base = v.length; v.push(...cut);
  const f = [];
  for (const [a, b2, d] of pc.f) {
    const tri = [a, b2, d];
    if (!tri.includes(c)) { f.push([a, b2, d, 0]); continue; }
    // replace c by the cut points on the two edges of this triangle that touch c
    const k = tri.indexOf(c), p = tri[(k + 1) % 3], q = tri[(k + 2) % 3];
    const cp = nb.indexOf(p) >= 0 ? base + nb.indexOf(p) : -1, cq = nb.indexOf(q) >= 0 ? base + nb.indexOf(q) : -1;
    if (cp >= 0 && cq >= 0) f.push([cp, p, q, 0], [cp, q, cq, 0]);
    else if (cp >= 0) f.push([cp, p, q, 0]);
    else if (cq >= 0) f.push([cq, p, q, 0]);
  }
  f.push([base, base + 2, base + 1, 1]); // fresh fracture facet
  // fix orientation of the new facet
  const n = cross(sub(v[base + 2], v[base]), sub(v[base + 1], v[base])); if (dot(n, v[c]) < 0) { const l = f[f.length - 1]; [l[1], l[2]] = [l[2], l[1]]; }
  return { v, f };
}
/** rebar: bent rusty bar from p along dir */
function rebarTube(b, R, p, dir, L, r = 0.007) {
  const pts = [p]; let d = norm(dir), q = p;
  const bendAt = rr(R, 0.25, 0.6), bendAx = norm(cross(d, [rr(R, -1, 1), rr(R, -0.2, 1), rr(R, -1, 1)])), bendA = rr(R, 0.3, 1.4);
  for (let i = 1; i <= 5; i++) { if (i / 5 > bendAt) d = norm(rotAx(d, bendAx, bendA / 3)); q = add(q, mul(d, L / 5)); pts.push(q); }
  b.mat(MT.RUST).tint(...jitT(R, [1, 1, 1], 0.15)); b.tube(pts, r, { segs: 5 });
}
/**
 * rubblePile(b, o) — walkable mound of broken concrete/plaster.
 * o: x, z, y (floor 0), rx, rz (radii, m), h (height), seed, slabs (count of broken slab pieces, 2), rebar (true), chunks (count, auto),
 *    density (scree items per m², 140), mats {surface, chunk, slab}, kinds (scree kinds), quality.
 * Returns { heightAt(x,z) -> y (floor where off the pile), rx, rz }.
 */
export const rubblePile = wrap('rubblePile', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 121)), cx = o.x ?? 0, cz = o.z ?? 0, y0 = o.y ?? 0, rx = o.rx ?? 2, rz = o.rz ?? 1.5, H = o.h ?? 1, ns = seedOf(o.seed, 13);
  const ang = R() * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
  const rad = (x, z) => { const dx = x - cx, dz = z - cz, lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca; const a = Math.atan2(lz / rz, lx / rx); const r = Math.hypot(lx / rx, lz / rz); return r / (0.85 + 0.3 * fbm(Math.cos(a) * 1.5 + 3, Math.sin(a) * 1.5, ns, 2)); };
  const peak = [rr(R, -0.25, 0.25), rr(R, -0.25, 0.25)];
  const hRaw = (x, z) => {
    const r = rad(x, z); if (r >= 1) return 0;
    const dx = (x - cx) / rx - peak[0] * (1 - r), dz = (z - cz) / rz - peak[1] * (1 - r), r2 = Math.min(1, Math.hypot(dx, dz) * 0.5 + r * 0.5);
    const base = Math.pow(1 - r2 * r2, 1.6) * H;
    return Math.max(0, base * (0.85 + 0.3 * fbm(x * 1.7, z * 1.7, ns + 4, 3)) + (fbm(x * 5, z * 5, ns + 8, 2) - 0.5) * 0.08 * (1 - r));
  };
  const heightAt = (x, z) => y0 + hRaw(x, z);
  // surface
  const step = o.res ?? 0.14, X0 = cx - rx * 1.25, X1 = cx + rx * 1.25, Z0 = cz - rz * 1.25, Z1 = cz + rz * 1.25, nx = Math.ceil((X1 - X0) / step), nz = Math.ceil((Z1 - Z0) / step);
  const surfY = (x, z) => { const h = hRaw(x, z); return y0 + h - 0.02 * (1 - ss(0, 0.06, h)); };
  b.mat(o.mats?.surface ?? MT.GRAVEL);
  const e = 0.03, Nf = (x, z) => norm([surfY(x - e, z) - surfY(x + e, z), 2 * e, surfY(x, z - e) - surfY(x, z + e)]);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const xa = X0 + i * step, xb = xa + step, za = Z0 + k * step, zb = za + step;
    if (hRaw(xa, za) + hRaw(xb, za) + hRaw(xa, zb) + hRaw(xb, zb) + hRaw((xa + xb) / 2, (za + zb) / 2) <= 0) continue;
    const P = [[xa, za], [xa, zb], [xb, zb], [xb, za]].map(([x, z]) => [x, surfY(x, z), z]);
    const t = 0.85 + 0.3 * fbm(xa * 2, za * 2, ns + 9, 2); b.tint(t * 1.05, t, t * 0.94);
    b.quad(P[0], P[1], P[2], P[3], null, P.map(([x, , z]) => Nf(x, z)));
  }
  // chunks resting on the mound (bigger towards the top, half buried)
  const nCh = o.chunks ?? Math.round(rx * rz * 9);
  for (let c = 0; c < nCh; c++) {
    const a = R() * TAU, r = Math.sqrt(R()) * 0.95, x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz, hr = hRaw(x, z);
    const s = rr(R, 0.035, 0.11) * (1 + hr / H * 0.5) * (R() < 0.08 ? 1.8 : 1);
    const pc = R() < 0.5 ? bigChunk(R, s, s * rr(R, 0.4, 0.8), s * rr(R, 0.6, 1)) : chunkPiece(R, s, s * rr(R, 0.4, 0.8), s * rr(R, 0.6, 1));
    const sn = Nf(x, z), mat = o.mats?.chunk ?? pick(R, [MT.CONC, MT.SPALL, MT.CONC_SM, MT.CONC]);
    if (R() < 0.12) { debrisPiece(b, 'brick', { x, y: surfY(x, z), z, sn, seed: (o.seed ?? 1) * 1000 + c }); continue; }
    const t = tintFor(mat, jitT(R, [0.4, 0.38, 0.35], 0.15));
    emitPiece(b, pc, x, surfY(x, z), z, { yaw: R() * TAU, tilt: rr(R, 0, 0.5), tiltDir: R() * TAU, sn, sink: rr(R, 0.2, 0.45), mat0: mat, mat1: MT.SPALL, tint0: t, tint1: shade(t, 1.1) });
  }
  // broken slabs leaning into the pile, rebar out of the fracture edges
  const nS = o.slabs ?? 2;
  for (let s = 0; s < nS; s++) {
    const a = R() * TAU, r = rr(R, 0.15, 0.6), x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz;
    const sl = rr(R, 0.6, 1.2); let ylo = 1e9; for (let k = -2; k <= 2; k++) for (let m = -2; m <= 2; m++) ylo = Math.min(ylo, surfY(x + k * sl * 0.2, z + m * sl * 0.2));
    fallenSlab(b, { x, z, y: ylo - 0.06, w: rr(R, 0.45, 0.9), l: sl, t: rr(R, 0.1, 0.16), rot: a + PI / 2 + rr(R, -0.4, 0.4), tilt: rr(R, 0.12, 0.4), seed: (o.seed ?? 1) * 13 + s, rebar: o.rebar !== false, collide: false });
  }
  // fine scree on the mound and spilling past its foot
  const dens = o.density ?? 140;
  scatterDebris(b, { x0: X0 - 0.4, z0: Z0 - 0.4, x1: X1 + 0.4, z1: Z1 + 0.4, density: dens, seed: (o.seed ?? 1) * 7 + 3, yFn: (x, z) => surfY(x, z) + 0.004, quality: o.quality,
    kinds: o.kinds || { crumb: 5, chip: 4, pebble: 2, plaster: 1, brick: 0.3, stoneChip: 0.5, nail: 0.1 },
    mask: (x, z) => { const r = rad(x, z); return r < 1 ? 0.35 + 0.65 * r : Math.exp(-(r - 1) * 6) * 1.2; }, patchiness: 0.3, clump: 0.25 });
  return { heightAt, rx, rz, x: cx, z: cz };
});

/**
 * fallenSlab(b, {x, z, y (bottom contact, floor 0), w, l, t (thickness), rot, tilt (rad, lifts the +l edge), seed, rebar (true), broken (edges count 1-3),
 *               mat, collide (true -> collider if it rises above 0.45 m)}) — broken reinforced concrete slab.
 */
export const fallenSlab = wrap('fallenSlab', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 131)), w = o.w ?? 1.2, l = o.l ?? 1.8, t = o.t ?? 0.18, tilt = o.tilt ?? 0, y = o.y ?? 0;
  // outline: rectangle with jagged broken edges (+z end always broken, others by chance)
  const nb = o.broken ?? (1 + Math.floor(R() * 2)), pts = [], brokenEdge = [];
  const edges = [[[-w / 2, -l / 2], [w / 2, -l / 2]], [[w / 2, -l / 2], [w / 2, l / 2]], [[w / 2, l / 2], [-w / 2, l / 2]], [[-w / 2, l / 2], [-w / 2, -l / 2]]];
  const brk = [false, nb >= 3, true, nb >= 2];
  edges.forEach(([a, c], e) => {
    const n = brk[e] ? 7 : 1;
    for (let k = 0; k < n; k++) {
      const f = k / n; let p = [lerp(a[0], c[0], f), lerp(a[1], c[1], f)];
      if (brk[e] && k > 0) { const nrm2 = norm([c[1] - a[1], 0, -(c[0] - a[0])]); const d = rr(R, -0.06, 0.12) * Math.min(w, l); p = [p[0] + nrm2[0] * d * -1 - (e === 2 ? 0 : 0), p[1] + nrm2[2] * d * -1]; }
      pts.push(p); brokenEdge.push(brk[e] && k > 0);
    }
  });
  b.translate(o.x, y, o.z).rotY(o.rot ?? 0);
  // tilt: rotate about local x through the -l edge, so that edge rests on the floor
  b.translate(0, 0, -l / 2).rotX(-tilt).translate(0, 0, l / 2);
  b.mat(o.mat ?? MT.CONC_SM).tint(...jitT(R, [1, 0.98, 0.95], 0.08));
  prism(b, pts, 0, t, { topMat: o.mat ?? MT.CONC_SM, sideMat: MT.SPALL });
  // spalled underside strip & exposed aggregate on broken faces handled by SPALL material; rebar out of broken edges
  if (o.rebar !== false) {
    pts.forEach((p, i) => {
      if (!brokenEdge[i] || R() < 0.45) return;
      const q = pts[(i + 1) % pts.length], ed = norm([q[0] - p[0], 0, q[1] - p[1]]), out = [ed[2], 0, -ed[0]];
      rebarTube(b, R, [p[0] - out[0] * 0.05, t * rr(R, 0.3, 0.7), p[1] - out[2] * 0.05], add(out, [0, rr(R, -0.3, 0.2), 0]), rr(R, 0.12, 0.45));
    });
  }
  const top = y + Math.sin(tilt) * l + t;
  if (o.collide !== false && top > 0.45) { b.push(); b.collide(-w / 2, 0, -l / 2, w / 2, t, l / 2); b.pop(); }
  return { top };
});

/**
 * brokenColumnDrum(b, {x, z, y, r (0.45), h (0.8), seed, flutes (16|0), lying (false), rot, mat, collide (true)}) —
 * fluted drum whose top is a jagged fracture with chipped arrises; lying=true rolls it onto its side.
 */
export const brokenColumnDrum = wrap('brokenColumnDrum', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 141)), r = o.r ?? 0.45, h = o.h ?? 0.8, segs = 32, fl = o.flutes ?? 16, ns = seedOf(o.seed, 17);
  const rAt = (a) => r * (1 - (fl ? 0.035 * Math.pow(Math.abs(Math.cos(a * fl / 2)), 0.6) : 0));
  const topAt = (a, f) => h * (0.78 + 0.22 * fbm(Math.cos(a) * 1.3 * f + 7, Math.sin(a) * 1.3 * f, ns, 3)) - (f > 0.95 && R() < 0.25 ? rr(R, 0.02, 0.08) : 0);
  b.translate(o.x, o.y ?? 0, o.z).rotY(o.rot ?? 0);
  if (o.lying) b.translate(0, r * 0.98, 0).rotZ(PI / 2).translate(0, -h / 2, 0);
  b.mat(o.mat ?? MT.TRAV).tint(...jitT(R, [1, 0.97, 0.92], 0.06));
  const ringTop = [], base = [];
  for (let i = 0; i <= segs; i++) { const a = i / segs * TAU, rr2 = rAt(a), chip = R() < 0.18 ? rr(R, 0.82, 0.95) : 1; base.push([Math.cos(a) * rr2, 0, Math.sin(a) * rr2]); ringTop.push([Math.cos(a) * rr2 * chip, topAt(a, 1), Math.sin(a) * rr2 * chip]); }
  ringTop[segs] = ringTop[0];
  // side wall with a mid ring so the chipped top flares
  for (let i = 0; i < segs; i++) {
    const a0 = base[i], a1 = base[i + 1], t0 = ringTop[i], t1 = ringTop[i + 1], m0 = [a0[0], Math.min(t0[1], t1[1]) - 0.06, a0[2]], m1 = [a1[0], Math.min(t0[1], t1[1]) - 0.06, a1[2]];
    const n0 = norm([a0[0], 0, a0[2]]), n1 = norm([a1[0], 0, a1[2]]);
    b.quad(a1, a0, m0, m1, null, [n1, n0, n0, n1]);
    b.mat(MT.SPALL); b.quad(m1, m0, t0, t1); b.mat(o.mat ?? MT.TRAV);
    b.tri([0, 0, 0], a1, a0);
  }
  // fractured top: two inner rings with noisy heights
  b.mat(MT.SPALL);
  const rings = [ringTop, [], []];
  for (let k = 1; k <= 2; k++) for (let i = 0; i <= segs; i++) { const a = i / segs * TAU, f = 1 - k * 0.33; rings[k].push([Math.cos(a) * r * f, topAt(a, f) + rr(R, -0.03, 0.03), Math.sin(a) * r * f]); }
  rings[1][segs] = rings[1][0]; rings[2][segs] = rings[2][0];
  const ctr = [rr(R, -0.1, 0.1) * r, h * rr(R, 0.8, 1.0), rr(R, -0.1, 0.1) * r];
  for (let k = 0; k < 2; k++) for (let i = 0; i < segs; i++) b.quad(rings[k][i], rings[k + 1][i], rings[k + 1][i + 1], rings[k][i + 1]);
  for (let i = 0; i < segs; i++) b.tri(rings[2][i], ctr, rings[2][i + 1]);
  if (o.collide !== false) b.collide(-r, 0, -r, r, h, r);
  return {};
});

// ================================================================================================
// CLUTTER — small props. Each generator works in a local frame (origin = base centre on the floor, +y up)
// and is placed by clutter(b, kind, {x,y,z,rot,seed,tint,scale,variant,...}).
// ================================================================================================
/** lathe with smooth normals and an optional radial modulation rmod(angle, y, i) -> multiplier (dents, flutes). */
function latheM(b, prof, o = {}) {
  const segs = o.segs || 16, P = [];
  for (let i = 0; i < prof.length; i++) {
    const row = [];
    for (let j = 0; j <= segs; j++) { const a = (j % segs) / segs * TAU, m = o.rmod ? o.rmod(a, prof[i][1], i) : 1, r = prof[i][0] * m; row.push([Math.cos(a) * r, prof[i][1] * (o.ymod ? o.ymod(a, prof[i][1]) : 1), Math.sin(a) * r]); }
    P.push(row);
  }
  let vl = [0]; for (let i = 1; i < prof.length; i++) vl.push(vl[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const rmax = Math.max(...prof.map((p) => p[0]));
  gridSurfN(b, P, (i, j) => [j / segs * TAU * rmax, vl[i]], !!o.flip, o.creases, true);
}
/** like gridSurf but rows listed in `creases` get one-sided normals (crisp rims/lips) */
function gridSurfN(b, P, uvFn, flip = false, creases = null, wrap = false) {
  const ni = P.length, nj = P[0].length, N = [];
  const cz = new Set(creases || []);
  for (let i = 0; i < ni; i++) {
    N.push([]);
    for (let j = 0; j < nj; j++) {
      const jp = j + 1 < nj ? j + 1 : wrap ? 1 : nj - 1, jm = j - 1 >= 0 ? j - 1 : wrap ? nj - 2 : 0; // wrap (last column == first) for lathes
      const up = P[Math.min(i + 1, ni - 1)][j], dn = P[Math.max(i - 1, 0)][j];
      let ti = sub(up, dn);
      if (cz.has(i)) ti = sub(P[i][j], dn);
      if (len(ti) < 1e-9) ti = sub(P[Math.min(i + 1, ni - 1)][j], P[i][j]);
      let n = norm(cross(ti, sub(P[i][jp], P[i][jm])));
      if (len(n) < 0.5 || !Number.isFinite(n[0])) n = [0, i === 0 ? -1 : 1, 0];
      if (flip) n = mul(n, -1);
      N[i].push(n);
    }
  }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const pts = q.map(([a, c]) => P[a][c]), ns = q.map(([a, c]) => N[a][c]), uv = uvFn ? q.map(([a, c]) => uvFn(a, c)) : null;
    if (len(sub(pts[0], pts[3])) < 1e-7 && len(sub(pts[1], pts[2])) < 1e-7) continue;
    if (!flip) b.quad(pts[0], pts[1], pts[2], pts[3], uv, ns);
    else b.quad(pts[0], pts[3], pts[2], pts[1], uv && [uv[0], uv[3], uv[2], uv[1]], [ns[0], ns[3], ns[2], ns[1]]);
  }
}
/** profile helpers: closed solid (axis at both ends), open shell (outer up, lip, inner down to floorY) */
const solidProf = (p) => { const q = p.slice(); if (q[0][0] > 1e-4) q.unshift([0.0001, q[0][1]]); if (q[q.length - 1][0] > 1e-4) q.push([0.0001, q[q.length - 1][1]]); return q; };
function shellProf(p, th, floorY = null) {
  const top = p[p.length - 1], out = [[0.0001, p[0][1]], ...p, [top[0] - th * 0.5, top[1] + th * 0.4]];
  const fy = floorY ?? p[0][1] + th;
  for (let i = p.length - 1; i >= 0; i--) { const [r, y] = p[i]; if (y < fy) break; out.push([Math.max(0.0005, r - th), y]); }
  const last = out[out.length - 1]; out.push([0.0001, Math.max(fy, last[1] - 0.0001)]);
  return out;
}
const dentMod = (R, n, amp) => { const d = []; for (let k = 0; k < n; k++) d.push([R() * TAU, R(), rr(R, 0.3, 0.8), amp * rr(R, 0.4, 1)]); return (a, yN) => { let m = 1; for (const [da, dy, w, am] of d) { const x = Math.atan2(Math.sin(a - da), Math.cos(a - da)) / w, y = (yN - dy) / (w * 0.5); m -= am * Math.exp(-(x * x + y * y) * 3); } return m; }; };
const T = (m, c) => tintFor(m, c);
const mtint = (b, m, c) => { b.mat(m); const t = T(m, c); b.tint(t[0], t[1], t[2]); };

// glass / paint palettes (wanted albedo)
const GLASS_C = { green: [0.04, 0.12, 0.05], brown: [0.12, 0.06, 0.02], clear: [0.32, 0.35, 0.34], blue: [0.03, 0.06, 0.14] };
const PAINT_C = [[0.45, 0.08, 0.05], [0.08, 0.18, 0.35], [0.12, 0.25, 0.12], [0.55, 0.45, 0.12], [0.5, 0.5, 0.48], [0.06, 0.06, 0.06]];

/** jagged crown of glass teeth on a broken rim (radius r at height y, thickness th) */
function brokenRim(b, R, r, y, th, n = 9, hmax = 0.03) {
  for (let k = 0; k < n; k++) {
    const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, am = (a0 + a1) / 2 + rr(R, -0.2, 0.2), h = hmax * Math.pow(R(), 1.5);
    const p0 = [Math.cos(a0) * r, y, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, y, Math.sin(a1) * r], pt = [Math.cos(am) * r, y + h, Math.sin(am) * r];
    const i0 = [Math.cos(a0) * (r - th), y, Math.sin(a0) * (r - th)], i1 = [Math.cos(a1) * (r - th), y, Math.sin(a1) * (r - th)], it = [Math.cos(am) * (r - th), y + h, Math.sin(am) * (r - th)];
    b.tri(p0, pt, p1); b.tri(i1, it, i0); b.quad(p1, pt, it, i1); b.quad(pt, p0, i0, it);
  }
}

// ------------------------------------------------------------------------------------------------ vessels
const BOTTLES = {
  wine: [[0.036, 0], [0.037, 0.006], [0.037, 0.2], [0.034, 0.222], [0.021, 0.25], [0.0145, 0.272], [0.0145, 0.298], [0.0165, 0.302], [0.0165, 0.31]],
  beer: [[0.03, 0], [0.031, 0.005], [0.031, 0.13], [0.028, 0.15], [0.016, 0.185], [0.0125, 0.205], [0.0125, 0.215], [0.0142, 0.218], [0.0142, 0.226]],
  flask: [[0.028, 0], [0.04, 0.004], [0.042, 0.04], [0.04, 0.13], [0.022, 0.16], [0.013, 0.175], [0.013, 0.2], [0.015, 0.205]],
  spirit: [[0.04, 0], [0.046, 0.006], [0.046, 0.17], [0.03, 0.2], [0.013, 0.21], [0.013, 0.24], [0.015, 0.245]],
};
function bottle(b, R, o) {
  const kinds = Object.keys(BOTTLES), k = o.shape || kinds[(o.variant ?? Math.floor(R() * 8)) % kinds.length], prof = BOTTLES[k].map(([r, y]) => [r, y]);
  const col = o.glass || pick(R, [GLASS_C.green, GLASS_C.green, GLASS_C.brown, GLASS_C.clear, GLASS_C.blue]);
  const state = o.state || pick(R, ['stand', 'lying', 'lying', 'broken']);
  const rmax = Math.max(...prof.map((p) => p[0])), segs = k === 'spirit' ? 4 : 14;
  b.push();
  if (state === 'lying') { b.translate(0, rmax, 0).rotZ(PI / 2 + rr(R, -0.05, 0.05)).translate(0, -0.12, 0); }
  mtint(b, MT.GLASS, col);
  if (state === 'broken') {
    const yb = rr(R, 0.06, 0.15), p2 = prof.filter((p) => p[1] < yb); p2.push([p2[p2.length - 1][0], yb]);
    latheM(b, shellProf(p2, 0.003, 0.012), { segs, rmod: segs === 4 ? null : null, creases: [p2.length + 1] });
    brokenRim(b, R, p2[p2.length - 1][0], yb, 0.003, 8, 0.04);
    b.pop();
    for (let s = 0; s < 5; s++) debrisPiece(b, 'glass', { x: rr(R, -0.15, 0.15), z: rr(R, -0.15, 0.15), seed: (o.seed ?? 1) * 7 + s, mats: { glass: MT.GLASS } });
    return { h: yb };
  }
  if (segs === 4) b.rotY(PI / 4);
  latheM(b, shellProf(prof, 0.003, prof[prof.length - 1][1] - 0.05), { segs, creases: [prof.length + 1] });
  // paper label band (blank, sun-faded) on some
  if (R() < 0.5 && k !== 'flask') { const y0 = prof[1][1] + 0.04, y1 = y0 + 0.06; mtint(b, MT.PAPER, jitT(R, [0.62, 0.58, 0.48], 0.15)); b.cyl(0, y0, 0, rmax * 1.012 * (segs === 4 ? 1.05 : 1), y1 - y0, { segs, caps: false }); }
  if (R() < 0.3) { mtint(b, MT.IRON, pick(R, PAINT_C)); const top = prof[prof.length - 1]; b.cyl(0, top[1] - 0.012, 0, top[0] + 0.001, 0.014, { segs: 10 }); }
  b.pop();
  return { h: prof[prof.length - 1][1] };
}
function can(b, R, o) {
  const h = 0.115, r = 0.033, state = o.state || pick(R, ['stand', 'lying', 'crushed', 'open', 'lying']);
  const col = o.paint || pick(R, PAINT_C), dent = dentMod(R, state === 'crushed' ? 5 : 2, state === 'crushed' ? 0.35 : 0.12);
  const prof = [[0.0001, 0.003], [0.027, 0.003], [0.029, 0], [0.032, 0.004], [r, 0.012], [r, h - 0.01], [0.03, h - 0.002], [0.029, h], [0.0275, h - 0.004]];
  b.push();
  const sq = state === 'crushed' ? rr(R, 0.35, 0.6) : 1;
  if (state === 'lying' || state === 'crushed') b.translate(0, r * (state === 'crushed' ? 0.8 : 1), 0).rotZ(PI / 2).translate(0, -h / 2 * sq, 0);
  b.scale(1, sq, 1);
  mtint(b, R() < 0.4 ? MT.RUST : MT.IRON, col);
  latheM(b, prof, { segs: 14, rmod: (a, y) => dent(a, y / h) });
  // lid: open = bent-back flap, else flat
  mtint(b, MT.IRON, [0.5, 0.5, 0.48]);
  if (state === 'open' || R() < 0.4) {
    b.push().translate(0.0, h - 0.004, 0); b.mat(MT.BLACK).tint(1); b.cyl(0, 0.0005, 0, 0.026, 0.0005, { segs: 12 });
    mtint(b, MT.IRON, [0.5, 0.5, 0.48]); b.translate(-0.026, 0, 0).rotZ(-rr(R, 0.6, 1.9)); b.cyl(0.026, 0, 0, 0.026, 0.001, { segs: 12 }); b.pop();
  } else b.cyl(0, h - 0.005, 0, 0.0275, 0.001, { segs: 12 });
  b.pop();
  return { h };
}
function jar(b, R, o) {
  const prof = [[0.035, 0], [0.04, 0.006], [0.042, 0.02], [0.042, 0.1], [0.036, 0.118], [0.032, 0.12], [0.032, 0.135]];
  const state = o.state || pick(R, ['stand', 'stand', 'lying']);
  b.push(); if (state === 'lying') b.translate(0, 0.042, 0).rotZ(PI / 2).translate(0, -0.07, 0);
  mtint(b, MT.GLASS, GLASS_C.clear); latheM(b, shellProf(prof, 0.003, 0.03), { segs: 14, creases: [prof.length + 1] });
  if (R() < 0.6) { mtint(b, R() < 0.5 ? MT.RUST : MT.IRON, pick(R, PAINT_C)); b.cyl(0, 0.12, 0, 0.034, 0.016, { segs: 14 }); }
  // something dried inside
  if (R() < 0.5) { mtint(b, MT.SOIL, [0.18, 0.12, 0.07]); b.cyl(0, 0.004, 0, 0.037, rr(R, 0.01, 0.05), { segs: 12 }); }
  b.pop(); return { h: 0.135 };
}
function mug(b, R, o) {
  const prof = [[0.037, 0], [0.04, 0.004], [0.041, 0.09]], white = o.tint ? o.tint : pick(R, [[0.75, 0.74, 0.7], [0.2, 0.3, 0.55], [0.6, 0.12, 0.08], [0.25, 0.4, 0.3]]);
  b.push();
  if (o.state === 'lying' || R() < 0.35) b.translate(0, 0.041, 0).rotZ(PI / 2).translate(0, -0.045, 0);
  mtint(b, MT.PLASTIC, white); latheM(b, shellProf(prof, 0.0025, 0.006), { segs: 16, creases: [prof.length + 1] });
  mtint(b, MT.PLASTIC, [0.03, 0.05, 0.12]); b.tube(ringPts([0, 0.09, 0], [1, 0, 0], [0, 0, 1], 0.0405, 16), 0.0022, { segs: 4 });
  mtint(b, MT.PLASTIC, white); b.tube(ringPts([0.052, 0.05, 0], [1, 0, 0], [0, 1, 0], 0.026, 10, -PI / 2 - 0.3, PI / 2 + 0.3).map((p) => [Math.max(0.038, p[0]), p[1], p[2]]), 0.004, { segs: 5 });
  // enamel chips: dark spots
  mtint(b, MT.BLACK, [0.02, 0.02, 0.02]); for (let k = 0; k < 3; k++) { const a = R() * TAU, y = rr(R, 0.01, 0.085); b.push().translate(Math.cos(a) * 0.0415, y, Math.sin(a) * 0.0415).rotY(-a).rotZ(-PI / 2); b.cyl(0, 0, 0, rr(R, 0.002, 0.005), 0.0006, { segs: 5 }); b.pop(); }
  b.pop(); return { h: 0.09 };
}
function pot(b, R, o) {
  const r = 0.11, h = 0.12, prof = [[0.1, 0], [0.108, 0.008], [r, 0.02], [r, h]], dent = dentMod(R, 2, 0.06);
  const m = R() < 0.5 ? MT.RUST : MT.IRON, c = o.tint || pick(R, [[0.08, 0.08, 0.08], [0.25, 0.25, 0.24], [0.4, 0.1, 0.06]]);
  b.push(); if (o.state === 'lying' || R() < 0.25) b.translate(0, r, 0).rotZ(PI / 2 - 0.1).translate(0, -h / 2, 0);
  mtint(b, m, c); latheM(b, shellProf(prof, 0.003, 0.006), { segs: 18, rmod: (a, y) => dent(a, y / h), creases: [prof.length + 1] });
  b.tube(ringPts([0, h, 0], [1, 0, 0], [0, 0, 1], r + 0.002, 18), 0.003, { segs: 4 });
  for (const s of [-1, 1]) b.tube(ringPts([s * (r + 0.012), h - 0.02, 0], [0, 1, 0], [s, 0, 0], 0.014, 8, -0.2, PI + 0.2).map((p) => [p[0], p[1], p[2] * 1.6]), 0.004, { segs: 4 });
  // soot on the bottom, burnt residue inside
  mtint(b, MT.BLACK, [0.02, 0.02, 0.02]); b.cyl(0, -0.0005, 0, 0.101, 0.001, { segs: 14 });
  if (R() < 0.6) { mtint(b, MT.SOIL, [0.08, 0.05, 0.03]); b.cyl(0, 0.004, 0, r - 0.004, 0.012, { segs: 14, caps: true }); }
  b.pop();
  if (o.lid ?? R() < 0.4) { b.push().translate(rr(R, 0.15, 0.25), 0, rr(R, -0.1, 0.1)).rotZ(rr(R, 0, 0.3)); mtint(b, m, c); latheM(b, solidProf([[r + 0.004, 0], [r - 0.01, 0.012], [0.03, 0.02], [0.012, 0.022], [0.014, 0.036]]), { segs: 18 }); b.pop(); }
  return { h };
}
function stove(b, R, o) {
  // gas canister + screw-on burner with three folding pot supports
  mtint(b, MT.IRON, pick(R, [[0.5, 0.08, 0.04], [0.1, 0.18, 0.4], [0.5, 0.45, 0.1]]));
  latheM(b, solidProf([[0.05, 0], [0.053, 0.004], [0.053, 0.08], [0.045, 0.1], [0.02, 0.108], [0.018, 0.115]]), { segs: 16 });
  mtint(b, MT.IRON, [0.45, 0.45, 0.44]); b.cyl(0, 0.115, 0, 0.012, 0.03, { segs: 8 });
  latheM(b, solidProf([[0.016, 0.145], [0.035, 0.155], [0.035, 0.162], [0.03, 0.165]]), { segs: 12 });
  mtint(b, MT.BLACK, [0.03, 0.03, 0.03]); b.cyl(0, 0.165, 0, 0.026, 0.002, { segs: 10 });
  mtint(b, MT.IRON, [0.4, 0.4, 0.4]);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3, d = [Math.cos(a), 0, Math.sin(a)]; b.tube([add(mul(d, 0.03), [0, 0.15, 0]), add(mul(d, 0.075), [0, 0.165, 0]), add(mul(d, 0.075), [0, 0.18, 0]), add(mul(d, 0.04), [0, 0.18, 0])], 0.002, { segs: 3 }); }
  b.push().translate(0.02, 0.125, 0).rotZ(-PI / 2); mtint(b, MT.IRON, [0.08, 0.08, 0.08]); b.cyl(0, 0, 0, 0.005, 0.045, { segs: 6 }); b.pop();
  return { h: 0.18 };
}
function lantern(b, R, o) {
  const lying = o.state === 'lying' || R() < 0.3;
  b.push(); if (lying) b.translate(0, 0.07, 0).rotZ(PI / 2 + 0.1).translate(0, -0.13, 0);
  const paint = pick(R, [[0.45, 0.07, 0.04], [0.1, 0.22, 0.12], [0.3, 0.3, 0.28]]);
  mtint(b, MT.IRON, paint); latheM(b, solidProf([[0.07, 0], [0.072, 0.004], [0.072, 0.06], [0.05, 0.075], [0.045, 0.085]]), { segs: 16 });
  mtint(b, MT.GLASS, [0.4, 0.4, 0.36]); latheM(b, shellProf([[0.042, 0.085], [0.055, 0.12], [0.056, 0.16], [0.044, 0.2]], 0.002, 0.18), { segs: 16 });
  mtint(b, MT.BLACK, [0.03, 0.03, 0.03]); b.cyl(0, 0.085, 0, 0.006, 0.03, { segs: 5 });
  mtint(b, MT.IRON, paint);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; b.tube([[Math.cos(a) * 0.048, 0.08, Math.sin(a) * 0.048], [Math.cos(a) * 0.06, 0.14, Math.sin(a) * 0.06], [Math.cos(a) * 0.047, 0.205, Math.sin(a) * 0.047]], 0.002, { segs: 3 }); }
  latheM(b, solidProf([[0.05, 0.2], [0.052, 0.205], [0.035, 0.23], [0.012, 0.24], [0.01, 0.25]]), { segs: 14 });
  const ba = lying ? 0.6 : rr(R, -0.8, 0.8);
  b.tube(ringPts([0, 0.22, 0], [Math.cos(ba), 0, Math.sin(ba)], [0, 1, 0], 0.07, 12, 0, PI), 0.0018, { segs: 3 });
  b.pop(); return { h: 0.25 };
}
function candleAt(b, R, x, z, h, r, o = {}) {
  const wax = o.wax || jitT(R, [0.75, 0.7, 0.58], 0.08), pool = o.pool ?? true;
  b.push().translate(x, o.y ?? 0, z);
  mtint(b, MT.PLASTIC, wax);
  const top = h * rr(R, 0.92, 1), melt = rr(R, 0.004, 0.012);
  latheM(b, solidProf([[r, 0], [r, top - melt], [r * 0.92, top - melt * 0.3], [r * 0.6, top - melt * 0.7], [r * 0.3, top - melt]]), { segs: 10, rmod: (a, y) => (y > top - melt * 1.2 ? 1 + 0.08 * Math.sin(a * 3 + x * 50) : 1) });
  if (pool) latheM(b, solidProf([[r * rr(R, 1.8, 3.2), 0.0005], [r * 1.5, 0.003], [r * 1.02, 0.006]]), { segs: 10, rmod: (a) => 1 + 0.25 * Math.sin(a * 2 + R() * 6) + 0.1 * Math.sin(a * 5) });
  const nd = Math.floor(rr(R, 0, 4));
  for (let k = 0; k < nd; k++) { const a = R() * TAU, y0 = top - rr(R, 0, melt), y1 = Math.max(0.002, y0 - rr(R, 0.01, h * 0.6)); b.tube([[Math.cos(a) * r * 1.02, y0, Math.sin(a) * r * 1.02], [Math.cos(a) * r * 1.08, (y0 + y1) / 2, Math.sin(a) * r * 1.08], [Math.cos(a) * r * 1.1, y1, Math.sin(a) * r * 1.1]], (t) => lerp(0.0025, 0.0035, t), { segs: 4 }); }
  mtint(b, MT.BLACK, [0.02, 0.02, 0.02]); b.tube([[0, top - melt, 0], [0.001, top - melt + 0.008, 0], [0.003, top - melt + 0.012, 0]], 0.0008, { segs: 3 });
  b.pop();
}
function candle(b, R, o) { const n = o.count ?? (R() < 0.5 ? 1 : Math.floor(rr(R, 2, 5))); for (let k = 0; k < n; k++) candleAt(b, R, k ? rr(R, -0.08, 0.08) : 0, k ? rr(R, -0.08, 0.08) : 0, rr(R, 0.04, 0.18), rr(R, 0.009, 0.022)); return { h: 0.18 }; }
function bowl(b, R, o) {
  const r = (o.r ?? rr(R, 0.06, 0.1)), prof = [[r * 0.4, 0], [r * 0.42, 0.006], [r * 0.38, 0.008], [r * 0.7, 0.02], [r * 0.95, 0.045], [r, 0.055]];
  const m = o.mat ?? (R() < 0.5 ? MT.PLASTIC : MT.BRONZE), c = o.tint || (m === MT.BRONZE ? [0.3, 0.24, 0.13] : pick(R, [[0.6, 0.55, 0.45], [0.35, 0.18, 0.1], [0.2, 0.3, 0.35]]));
  b.push(); if (o.state === 'tipped' || R() < 0.25) b.translate(0, r * 0.6, 0).rotZ(rr(R, 1.2, 1.9)).translate(0, -0.03, 0);
  mtint(b, m, c); latheM(b, shellProf(prof, 0.004, 0.012), { segs: 18, creases: [1, prof.length + 1] });
  b.pop(); return { h: 0.055 };
}
function bucket(b, R, o) {
  const h = 0.27, prof = [[0.115, 0], [0.12, 0.006], [0.122, 0.02], [0.15, h]], dent = dentMod(R, 3, 0.08);
  const m = o.mat ?? pick(R, [MT.RUST, MT.IRON, MT.PLASTIC]), c = o.tint || (m === MT.RUST ? [0.22, 0.12, 0.06] : pick(R, [[0.45, 0.45, 0.43], [0.1, 0.25, 0.45], [0.5, 0.45, 0.1], [0.06, 0.06, 0.06]]));
  const state = o.state || pick(R, ['stand', 'stand', 'lying']);
  b.push(); if (state === 'lying') b.translate(0, 0.14, 0).rotZ(PI / 2 - 0.08).translate(0, -h / 2, 0);
  mtint(b, m, c); latheM(b, shellProf(prof, 0.002, 0.006), { segs: 20, rmod: (a, y) => dent(a, y / h), creases: [prof.length + 1] });
  b.tube(ringPts([0, h, 0], [1, 0, 0], [0, 0, 1], 0.152, 20), 0.004, { segs: 4 });
  for (const s of [-1, 1]) b.boxC(s * 0.15, h - 0.025, 0, 0.006, 0.02, 0.02);
  mtint(b, MT.RUST, [0.2, 0.11, 0.06]); const ha = rr(R, -1.2, 1.2);
  b.tube(ringPts([0, h - 0.02, 0], [1, 0, 0], [0, Math.cos(ha), Math.sin(ha)], 0.155, 14, 0, PI), 0.0025, { segs: 3 });
  if (state === 'stand' && R() < 0.5) { mtint(b, MT.SOIL, [0.1, 0.08, 0.06]); b.cyl(0, 0.004, 0, 0.12, rr(R, 0.02, 0.1), { segs: 16 }); }
  b.pop(); return { h };
}
// ------------------------------------------------------------------------------------------------ wood / paper
function crate(b, R, o) {
  const W = o.w ?? 0.5, D = o.d ?? 0.34, H = o.h ?? 0.32, pt = 0.012, rows = 3, gap = 0.015, broken = o.state === 'broken' || R() < 0.3;
  const wood = () => { mtint(b, MT.WOOD, jitT(R, [0.36, 0.28, 0.18], 0.12)); };
  const ph = (H - gap * (rows - 1)) / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * (ph + gap), y1 = y0 + ph;
    for (const s of [-1, 1]) {
      if (!(broken && r === rows - 1 && s === 1)) { wood(); b.box(-W / 2, y0, s > 0 ? D / 2 - pt : -D / 2, W / 2, y1, s > 0 ? D / 2 : -D / 2 + pt); }
      else { wood(); b.push().translate(-W / 2, y0, D / 2).rotY(rr(R, -0.3, -0.1)).rotZ(-0.15); b.box(0, 0, -pt, W * 0.55, ph, 0); b.pop(); }
      wood(); b.box(s > 0 ? W / 2 - pt : -W / 2, y0, -D / 2 + pt, s > 0 ? W / 2 : -W / 2 + pt, y1, D / 2 - pt);
    }
  }
  wood(); b.box(-W / 2 + pt, 0, -D / 2 + pt, W / 2 - pt, pt, D / 2 - pt);
  mtint(b, MT.WOOD, [0.3, 0.22, 0.14]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * W / 2 - (sx > 0 ? 0.03 : -0.03) - 0.015, 0, sz * D / 2 - (sz > 0 ? pt + 0.03 : -pt - 0.03) - 0.015, sx * W / 2 - (sx > 0 ? 0.03 : -0.03) + 0.015, H, sz * D / 2 - (sz > 0 ? pt + 0.03 : -pt - 0.03) + 0.015);
  // contents: straw / a few bottles
  if (R() < 0.5) { mtint(b, MT.FABRIC, [0.6, 0.5, 0.3]); b.blob(0, H * 0.55, 0, W * 0.4, H * 0.2, D * 0.35, { seed: (o.seed ?? 1), jitter: 0.3, segs: 8 }); }
  if (H > 0.44) b.collide(-W / 2, 0, -D / 2, W / 2, H, D / 2);
  return { h: H };
}
function cardboardBox(b, R, o) {
  const W = o.w ?? rr(R, 0.3, 0.5), D = o.d ?? rr(R, 0.25, 0.4), H = o.h ?? rr(R, 0.2, 0.35), t = 0.004, sag = rr(R, 0.008, 0.025);
  const c = jitT(R, [0.42, 0.3, 0.18], 0.1), m = MT.PAPER;
  mtint(b, m, c);
  // walls with a slight bulge / sag at the top centre
  const wall = (p0, p1, out) => { // p0,p1 bottom corners; out = outward normal
    const N = 4, P = [];
    for (let i = 0; i <= N; i++) { const row = []; const t2 = i / N; for (let j = 0; j <= 1; j++) { const y = j * H, base = add(mul(p0, 1 - t2), mul(p1, t2)); const bul = Math.sin(t2 * PI) * (j ? sag : sag * 0.3); row.push(add(add(base, [0, y - (j ? Math.sin(t2 * PI) * sag * 0.6 : 0), 0]), mul(out, bul))); } P.push(row); }
    gridSurfN(b, P, null, false); gridSurfN(b, P.map((row) => row.map((p) => sub(p, mul(out, t)))), null, true);
    return P;
  };
  const corners = [[-W / 2, 0, -D / 2], [W / 2, 0, -D / 2], [W / 2, 0, D / 2], [-W / 2, 0, D / 2]], outs = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  const tops = [];
  for (let k = 0; k < 4; k++) { const P = wall(corners[k], corners[(k + 1) % 4], outs[k]); tops.push(P.map((row) => row[1])); }
  b.box(-W / 2, 0, -D / 2, W / 2, t, D / 2);
  // flaps: hinge along the top edge, hang outwards & down with a bend in the middle
  for (let k = 0; k < 4; k++) {
    if (R() < 0.2) continue; // torn off
    const edge = tops[k], fl = (k % 2 ? D : W) * 0.5 * rr(R, 0.85, 1), ang = rr(R, 1.25, 2.5), bend = rr(R, 0.1, 0.6), out = outs[k];
    const dir = (a) => add(mul([0, 1, 0], Math.cos(a)), mul(out, Math.sin(a)));
    const P = [];
    for (let i = 0; i <= 2; i++) { const row = []; for (const p of edge) { const q = i === 0 ? p : i === 1 ? add(p, mul(dir(ang), fl * 0.5)) : add(add(p, mul(dir(ang), fl * 0.5)), mul(dir(ang + bend), fl * 0.5)); row.push(q); } P.push(row); }
    mtint(b, m, shade(c, rr(R, 0.85, 1.05))); gridSurfN(b, P, null, false); gridSurfN(b, P, null, true);
  }
  if (H > 0.44) b.collide(-W / 2, 0, -D / 2, W / 2, H, D / 2);
  return { h: H };
}
function book(b, R, w, d, th, c) {
  // cover + page block (inset on three sides), spine on -x
  mtint(b, MT.FABRIC, c); b.box(-w / 2, 0, -d / 2, w / 2, 0.0025, d / 2); b.box(-w / 2, th - 0.0025, -d / 2, w / 2, th, d / 2); b.box(-w / 2, 0, -d / 2, -w / 2 + 0.003, th, d / 2);
  mtint(b, MT.PAPER, [0.68, 0.64, 0.52]); b.box(-w / 2 + 0.003, 0.0025, -d / 2 + 0.003, w / 2 - 0.003, th - 0.0025, d / 2 - 0.003);
}
const BOOK_C = [[0.35, 0.08, 0.06], [0.1, 0.16, 0.28], [0.15, 0.22, 0.12], [0.45, 0.35, 0.2], [0.12, 0.1, 0.08], [0.5, 0.45, 0.35]];
function books(b, R, o) {
  const n = o.count ?? Math.floor(rr(R, 2, 7)), state = o.state || pick(R, ['stack', 'fallen', 'fallen']);
  let y = 0;
  for (let k = 0; k < n; k++) {
    const w = rr(R, 0.13, 0.2), d = w * rr(R, 1.25, 1.5), th = rr(R, 0.015, 0.045), c = jitT(R, pick(R, BOOK_C), 0.15);
    b.push();
    if (state === 'stack') { b.translate(rr(R, -0.01, 0.01), y, rr(R, -0.01, 0.01)).rotY(rr(R, -0.15, 0.15)); y += th; }
    else { const a = R() * TAU, r = rr(R, 0, 0.25); b.translate(Math.cos(a) * r, R() < 0.3 ? 0.02 : 0, Math.sin(a) * r).rotY(R() * TAU); if (R() < 0.3) { b.translate(0, d / 2 * 0.0, 0).rotX(rr(R, 0.05, 0.25)); } }
    book(b, R, w, d, th, c); b.pop();
  }
  if (state !== 'stack' && R() < 0.6) { // one open book face-down / face-up with fanned pages
    const w = rr(R, 0.13, 0.18), d = w * 1.4, c = jitT(R, pick(R, BOOK_C), 0.15); b.push().translate(rr(R, -0.2, 0.2), 0, rr(R, -0.2, 0.2)).rotY(R() * TAU);
    mtint(b, MT.FABRIC, c); for (const s of [-1, 1]) { b.push().rotZ(s * 0.12).translate(s * w / 2, 0.012, 0); b.box(-w / 2, 0, -d / 2, w / 2, 0.003, d / 2); b.pop(); }
    mtint(b, MT.PAPER, [0.7, 0.66, 0.55]);
    for (let p = 0; p < 6; p++) { const s = p < 3 ? -1 : 1, a = s * (0.15 + (p % 3) * 0.25), P = []; for (let i = 0; i <= 4; i++) { const u = i / 4, x = s * w * u, y = 0.03 + Math.sin(u * PI) * 0.012 * (1 + (p % 3)) + Math.abs(x) * Math.tan(Math.abs(a)) * 0.2; P.push([[x, y, -d / 2 + 0.004], [x, y, d / 2 - 0.004]]); } gridSurfN(b, P, null, s < 0); gridSurfN(b, P, null, s > 0); }
    b.pop();
  }
  return { h: y };
}
/** single sheet of paper, curled / crumpled; A4 by default */
function paperSheet(b, R, o = {}) {
  const w = o.w ?? 0.21, d = o.d ?? 0.297, N = 4, curl = rr(R, 0.02, 0.09), crum = o.crumple ?? rr(R, 0, 0.3), ax = R() < 0.5;
  const P = [];
  for (let i = 0; i <= N; i++) { const row = []; for (let j = 0; j <= N; j++) { const u = i / N - 0.5, v = j / N - 0.5, c = ax ? u : v; const y = 0.002 + c * c * curl * 4 * Math.max(0, Math.sign(c) * (o.side ?? 1) + 0.6) + (hash2(i, j, o.seed ?? 1) - 0.5) * crum * 0.03 + Math.max(0, (Math.abs(u) + Math.abs(v)) - 0.6) * crum * 0.08; row.push([u * w, Math.max(0.001, y), v * d]); } P.push(row); }
  mtint(b, MT.PAPER, o.tint || jitT(R, [0.74, 0.71, 0.62], 0.08));
  gridSurfN(b, P, (i, j) => [i / N * w, j / N * d], true); gridSurfN(b, P.map((r) => r.map((p) => [p[0], p[1] - 0.0008, p[2]])), (i, j) => [i / N * w, j / N * d], false);
}
function papers(b, R, o) {
  const n = o.count ?? Math.floor(rr(R, 2, 7));
  for (let k = 0; k < n; k++) { b.push().translate(rr(R, -0.3, 0.3), k * 0.0015, rr(R, -0.3, 0.3)).rotY(R() * TAU); paperSheet(b, R, { seed: (o.seed ?? 1) * 31 + k, tint: R() < 0.2 ? [0.55, 0.5, 0.4] : null }); b.pop(); }
  return { h: 0.02 };
}
function newspapers(b, R, o) {
  const n = o.count ?? Math.floor(rr(R, 4, 12)); let y = 0;
  for (let k = 0; k < n; k++) {
    const th = rr(R, 0.006, 0.014), w = 0.3, d = 0.42; b.push().translate(rr(R, -0.02, 0.02), y, rr(R, -0.02, 0.02)).rotY(rr(R, -0.2, 0.2) + (k % 3 === 0 ? PI / 2 : 0));
    mtint(b, MT.PAPER, jitT(R, [0.55, 0.52, 0.44], 0.1)); bevelBox(b, -w / 2, 0, -d / 2, w / 2, th, d / 2, 0.003); b.pop(); y += th;
  }
  if (R() < 0.6) { mtint(b, MT.FABRIC, [0.55, 0.45, 0.3]); b.tube(ringPts([0, y / 2, 0], [0, 1, 0], [1, 0, 0], 0.0, 4).map(() => [0, 0, 0]).slice(0, 0).concat([[-0.155, 0, 0], [-0.155, y + 0.003, 0], [0.155, y + 0.003, 0], [0.155, 0, 0]]), 0.002, { segs: 3 }); }
  for (let k = 0; k < 3; k++) { b.push().translate(rr(R, -0.4, 0.4), y * (k === 0 ? 1 : 0), rr(R, -0.4, 0.4)).rotY(R() * TAU); paperSheet(b, R, { w: 0.3, d: 0.42, seed: (o.seed ?? 1) * 17 + k, tint: [0.56, 0.53, 0.45] }); b.pop(); }
  return { h: y };
}
// ------------------------------------------------------------------------------------------------ furniture
function chair(b, R, o) {
  const state = o.state || pick(R, ['stand', 'stand', 'broken', 'toppled']);
  const sw = 0.42, sd = 0.4, sh = 0.45, lt = 0.035, c = o.tint || jitT(R, [0.3, 0.2, 0.12], 0.15);
  b.push();
  if (state === 'toppled' || state === 'broken') { b.translate(0, sw / 2 + 0.02, 0).rotZ(PI / 2 * (R() < 0.5 ? 1 : -1)).rotX(rr(R, -0.1, 0.1)).translate(0, 0, 0); }
  mtint(b, MT.WOOD, c);
  const L = [[-sw / 2 + lt / 2, -sd / 2 + lt / 2], [sw / 2 - lt / 2, -sd / 2 + lt / 2], [sw / 2 - lt / 2, sd / 2 - lt / 2], [-sw / 2 + lt / 2, sd / 2 - lt / 2]];
  const snap = state === 'broken' ? sh * rr(R, 0.35, 0.7) : 0; // the first front leg is snapped off
  L.forEach(([x, z], k) => { const back = z > 0; bevelBox(b, x - lt / 2, k === 0 ? snap : 0, z - lt / 2, x + lt / 2, back ? sh + 0.45 : sh, z + lt / 2, 0.004); });
  bevelBox(b, -sw / 2, sh - 0.03, -sd / 2, sw / 2, sh, sd / 2, 0.006); // seat
  for (const y of [0.12, 0.28]) { b.box(-sw / 2 + lt, sh + y, sd / 2 - lt * 0.8, sw / 2 - lt, sh + y + 0.06, sd / 2 - lt * 0.2); } // back slats
  b.box(-sw / 2 + lt, 0.15, -sd / 2 + lt * 0.3, sw / 2 - lt, 0.17, -sd / 2 + lt * 0.7); b.box(-sw / 2 + lt * 0.3, 0.15, -sd / 2 + lt, -sw / 2 + lt * 0.7, 0.17, sd / 2 - lt);
  
  if (state === 'stand') b.collide(-sw / 2, 0, -sd / 2, sw / 2, sh + 0.45, sd / 2);
  b.pop();
  if (state === 'broken') { mtint(b, MT.WOOD, c); b.push().translate(rr(R, 0.3, 0.5), 0, rr(R, -0.4, 0.4)).rotY(R() * TAU); bevelBox(b, -snap / 2, 0, -lt / 2, snap / 2, lt, lt / 2, 0.004); b.pop(); }
  if (state !== 'stand') b.collide(-0.5, 0, -0.3, 0.05, 0.45, 0.3);
  return { h: sh };
}
function stool(b, R, o) {
  const state = o.state || pick(R, ['stand', 'stand', 'broken']), h = 0.45, c = o.tint || jitT(R, [0.32, 0.22, 0.13], 0.15);
  b.push(); if (state === 'broken') b.translate(0, 0.17, 0).rotZ(PI / 2 - 0.25);
  mtint(b, MT.WOOD, c); latheM(b, solidProf([[0.15, h - 0.035], [0.16, h - 0.02], [0.155, h], [0.0001, h]]), { segs: 16 });
  const nl = state === 'broken' ? 2 : 3;
  for (let k = 0; k < nl; k++) { const a = k / 3 * TAU; b.tube([[Math.cos(a) * 0.1, h - 0.03, Math.sin(a) * 0.1], [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17]], 0.014, { segs: 5 }); }
  b.pop();
  if (state === 'broken') { mtint(b, MT.WOOD, c); b.push().translate(rr(R, 0.3, 0.5), 0.014, rr(R, -0.2, 0.2)).rotY(R() * TAU).rotZ(PI / 2); b.cyl(0, -0.22, 0, 0.014, 0.4, { segs: 5 }); b.pop(); }
  else b.collide(-0.16, 0, -0.16, 0.16, h, 0.16);
  return { h };
}
function bench(b, R, o) {
  const L = o.l ?? 1.4, h = 0.44, c = o.tint || jitT(R, [0.3, 0.21, 0.13], 0.12);
  mtint(b, MT.WOOD, c);
  for (let k = 0; k < 2; k++) { const z = -0.12 + k * 0.13; b.push().translate(0, 0, z).rotX(rr(R, -0.01, 0.01)); bevelBox(b, -L / 2, h - 0.035, 0, L / 2, h, 0.11, 0.005); b.pop(); }
  for (const sx of [-1, 1]) { const x = sx * (L / 2 - 0.15); for (const sz of [-1, 1]) b.tube([[x, h - 0.03, sz * 0.08], [x + sx * 0.03, 0, sz * 0.15]], 0.02, { segs: 5 }); b.box(x - 0.02, h - 0.08, -0.13, x + 0.02, h - 0.035, 0.13); }
  b.box(-L / 2 + 0.15, 0.15, -0.015, L / 2 - 0.15, 0.19, 0.015);
  b.collide(-L / 2, 0, -0.16, L / 2, h, 0.16);
  return { h };
}
function ladder(b, R, o) {
  const L = o.l ?? 2.4, w = 0.42, n = Math.round(L / 0.28), state = o.state || pick(R, ['lean', 'lying']);
  b.push();
  if (state === 'lean') b.rotX(-(o.angle ?? 0.28)); else b.translate(0, 0.03, 0).rotX(-PI / 2).rotY(rr(R, -0.1, 0.1));
  mtint(b, MT.WOOD, o.tint || jitT(R, [0.38, 0.3, 0.2], 0.1));
  for (const s of [-1, 1]) bevelBox(b, s * w / 2 - 0.022, 0, -0.03, s * w / 2 + 0.022, L, 0.03, 0.005);
  const missing = Math.floor(R() * n);
  for (let k = 1; k < n; k++) { if (k === missing && R() < 0.5) continue; b.push().translate(0, k * L / n, 0).rotZ(PI / 2); b.cyl(0, -w / 2, 0, 0.014, w, { segs: 6, caps: false }); b.pop(); }
  if (state === 'lean') b.collide(-w / 2, 0, -0.05, w / 2, L, 0.05);
  b.pop();
  return { h: L };
}
function tyre(b, R, o) {
  const R0 = 0.24, rt = 0.09, state = o.state || pick(R, ['flat', 'flat', 'lean']), prof = [];
  for (let k = 0; k <= 20; k++) { const a = -PI / 2 + k / 20 * TAU, tread = (Math.abs(Math.cos(a)) > 0.7 && k % 2) ? 0.006 : 0; prof.push([R0 + Math.cos(a) * (rt + tread) * 0.9, rt * 0.75 * (1 + Math.sin(a))]); }
  b.push(); if (state === 'lean') b.translate(0, R0 + rt, 0).rotX(PI / 2 - 0.25).translate(0, -rt * 0.75, 0);
  mtint(b, MT.PLASTIC, [0.035, 0.035, 0.035]); latheM(b, prof, { segs: 28, rmod: (a) => 1 + 0.01 * Math.sin(a * 3) });
  b.pop(); return { h: rt * 1.5 };
}
function drum(b, R, o) {
  const r = 0.29, h = 0.88, state = o.state || pick(R, ['fire', 'fire', 'stand', 'lying']), dent = dentMod(R, 3, 0.05), m = MT.RUST;
  const c = o.tint || pick(R, [[0.2, 0.1, 0.05], [0.25, 0.08, 0.05], [0.08, 0.15, 0.25]]);
  const prof = [[r - 0.01, 0], [r, 0.012], [r, 0.29], [r + 0.008, 0.3], [r, 0.31], [r, 0.57], [r + 0.008, 0.58], [r, 0.59], [r, h - 0.012], [r - 0.004, h]];
  b.push(); if (state === 'lying') b.translate(0, r, 0).rotZ(PI / 2).translate(0, -h / 2, 0);
  mtint(b, m, c);
  latheM(b, state === 'stand' ? solidProf(prof) : shellProf(prof, 0.004, 0.02), { segs: 24, rmod: (a, y) => dent(a, y / h), creases: [prof.length + 1] });
  if (state === 'fire') {
    // soot inside, punched air holes near the base, ash & charred ends inside
    mtint(b, MT.BLACK, [0.02, 0.02, 0.02]); b.cyl(0, h - 0.25, 0, r - 0.0045, 0.24, { segs: 20, caps: false, r2: r - 0.0045 });
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + R() * 0.3, y = rr(R, 0.08, 0.2); b.push().translate(Math.cos(a) * (r + 0.001), y, Math.sin(a) * (r + 0.001)).rotY(-a).rotZ(-PI / 2); b.cyl(0, 0, 0, rr(R, 0.015, 0.025), 0.0015, { segs: 6 }); b.pop(); }
    mtint(b, MT.RUBBLE, [0.25, 0.24, 0.23]); b.blob(0, h - 0.35, 0, r * 0.9, 0.06, r * 0.9, { seed: (o.seed ?? 1), jitter: 0.2, segs: 10 });
    mtint(b, MT.BLACK, [0.03, 0.025, 0.02]);
    for (let k = 0; k < 5; k++) { const a = R() * TAU; b.push().translate(Math.cos(a) * 0.1, h - 0.3, Math.sin(a) * 0.1).rotY(R() * TAU).rotZ(rr(R, 0.6, 1.2)); b.cyl(0, -0.1, 0, rr(R, 0.015, 0.03), rr(R, 0.25, 0.4), { segs: 5 }); b.pop(); }
  }
  b.pop();
  if (state === 'lying') b.collide(-h / 2, 0, -r, h / 2, 2 * r, r); else b.collide(-r, 0, -r, r, h, r);
  return { h };
}
// ------------------------------------------------------------------------------------------------ temple pieces
function bronzeBowl(b, R, o) { return bowl(b, R, { ...o, mat: MT.BRONZE, tint: o.tint || jitT(R, [0.3, 0.24, 0.13], 0.1), r: o.r ?? rr(R, 0.08, 0.16) }); }
function censer(b, R, o) {
  const c = o.tint || [0.3, 0.24, 0.13]; mtint(b, MT.BRONZE, c);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; b.tube([[Math.cos(a) * 0.06, 0.05, Math.sin(a) * 0.06], [Math.cos(a) * 0.085, 0.02, Math.sin(a) * 0.085], [Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09]], 0.006, { segs: 4 }); }
  latheM(b, shellProf([[0.03, 0.04], [0.07, 0.05], [0.09, 0.08], [0.092, 0.1]], 0.004, 0.06), { segs: 18, creases: [5] });
  const lidOn = R() < 0.6;
  b.push(); if (!lidOn) b.translate(rr(R, 0.15, 0.22), -0.1, rr(R, -0.1, 0.1)).rotZ(rr(R, 0.2, 0.5));
  latheM(b, solidProf([[0.094, 0.1], [0.09, 0.11], [0.07, 0.14], [0.035, 0.16], [0.012, 0.17], [0.018, 0.19], [0.0, 0.2]]), { segs: 18 });
  mtint(b, MT.BLACK, [0.02, 0.02, 0.02]);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, p = [Math.cos(a) * 0.075, 0.137, Math.sin(a) * 0.075]; b.push().translate(...p).rotY(-a).rotZ(-0.9); b.cyl(0, 0, 0, 0.008, 0.0012, { segs: 5 }); b.pop(); }
  b.pop();
  if (R() < 0.5) { mtint(b, MT.RUBBLE, [0.3, 0.29, 0.27]); for (let k = 0; k < 2; k++) debrisPiece(b, 'crumb', { x: rr(R, -0.15, 0.15), z: rr(R, -0.15, 0.15), seed: (o.seed ?? 1) + k }); }
  return { h: 0.2 };
}
function tablet(b, R, o) {
  const w = o.w ?? rr(R, 0.3, 0.55), h = o.h ?? rr(R, 0.4, 0.75), t = o.t ?? rr(R, 0.06, 0.1), state = o.state || pick(R, ['lean', 'flat', 'lean']);
  const m = o.mat ?? pick(R, [MT.TRAV, MT.MARBLE, MT.STONE]), c = jitT(R, m === MT.STONE ? [0.2, 0.19, 0.18] : [0.55, 0.5, 0.42], 0.08);
  b.push();
  if (state === 'lean') b.translate(0, 0, -t).rotX(-rr(R, 0.08, 0.22)); else b.translate(0, t, 0).rotX(PI / 2).translate(0, -h / 2, 0);
  // outline with one broken corner
  const br = R() < 0.6, pts = br ? [[-w / 2, 0], [w / 2, 0], [w / 2, h * rr(R, 0.55, 0.8)], [w * rr(R, 0.0, 0.3), h * rr(R, 0.85, 1)], [-w / 2, h]] : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
  mtint(b, m, c);
  b.push().rotX(PI / 2); prism(b, pts.map(([x, y]) => [x, -y]), -t / 2, t / 2, { sideMat: MT.SPALL }); b.pop();
  // carved recessed frame (blank panels, no script): four thin strips standing proud of a sunken field
  mtint(b, m, shade(c, 0.85)); const fz = t / 2, mg = 0.035;
  b.box(-w / 2 + mg, mg, fz, w / 2 - mg, mg + 0.012, fz + 0.004); b.box(-w / 2 + mg, mg, fz, -w / 2 + mg + 0.012, h * 0.7, fz + 0.004); b.box(w / 2 - mg - 0.012, mg, fz, w / 2 - mg, h * 0.55, fz + 0.004);
  for (let k = 0; k < 4; k++) b.box(-w / 2 + mg * 1.8, mg * 1.8 + k * 0.05, fz, -w / 2 + mg * 1.8 + rr(R, 0.1, w - mg * 4), mg * 1.8 + k * 0.05 + 0.006, fz + 0.002);
  b.pop();
  if (state === 'lean' && h > 0.45) b.collide(-w / 2, 0, -t * 2, w / 2, h, t);
  return { h };
}
function stele(b, R, o) {
  const w = o.w ?? rr(R, 0.45, 0.7), h = o.h ?? rr(R, 0.8, 1.6), t = o.t ?? rr(R, 0.16, 0.25), m = o.mat ?? MT.TRAV, c = jitT(R, [0.55, 0.5, 0.42], 0.08);
  const lying = o.state === 'lying' || R() < 0.3;
  b.push(); if (lying) b.translate(0, t / 2, 0).rotX(PI / 2).translate(0, -h / 2, 0).rotY(0);
  // jagged broken top
  const pts = [[-w / 2, 0], [w / 2, 0]]; const nT = 6; for (let k = 0; k <= nT; k++) { const x = w / 2 - k / nT * w; pts.push([x, h * (0.75 + 0.25 * fbm(x * 4 + 3, 0.5, seedOf(o.seed, 3), 2)) + rr(R, -0.03, 0.03)]); }
  mtint(b, m, c); b.push().rotX(PI / 2); prism(b, pts.map(([x, y]) => [x, -y]), -t / 2, t / 2, { sideMat: MT.SPALL }); b.pop();
  // plinth band and carved horizontal bands (blank)
  mtint(b, m, shade(c, 0.9)); bevelBox(b, -w / 2 - 0.03, 0, -t / 2 - 0.03, w / 2 + 0.03, 0.1, t / 2 + 0.03, 0.01);
  for (let k = 0; k < 3; k++) { const y = 0.25 + k * h * 0.18; if (y > h * 0.7) break; b.box(-w / 2 + 0.04, y, t / 2, w / 2 - 0.04, y + 0.02, t / 2 + 0.006); }
  b.pop();
  if (lying) b.collide(-w / 2 - 0.03, 0, -h, w / 2 + 0.03, t, 0); else b.collide(-w / 2, 0, -t / 2, w / 2, h, t / 2);
  return { h };
}
function votives(b, R, o) {
  // rows of small candles in glass cups on a low stone step
  const n = o.count ?? Math.floor(rr(R, 8, 18)), rows = 2, L = n / rows * 0.075 + 0.1, step = o.step ?? true;
  let y0 = 0;
  if (step) { mtint(b, MT.TRAV, [0.5, 0.46, 0.4]); bevelBox(b, -L / 2, 0, -0.1, L / 2, 0.12, 0.1, 0.01); y0 = 0.12; mtint(b, MT.PLASTIC, [0.7, 0.66, 0.55]); b.blob(rr(R, -L / 3, L / 3), y0 + 0.002, 0, 0.12, 0.004, 0.06, { seed: (o.seed ?? 1), jitter: 0.3, segs: 8 }); }
  for (let k = 0; k < n; k++) {
    const row = k % rows, i = Math.floor(k / rows), x = -L / 2 + 0.06 + i * 0.075 + (row ? 0.035 : 0) + rr(R, -0.008, 0.008), z = (row ? 0.04 : -0.04) + rr(R, -0.008, 0.008);
    if (R() < 0.15) continue;
    const cup = R() < 0.7, r = 0.022;
    if (cup) { b.push().translate(x, y0, z); mtint(b, MT.GLASS, pick(R, [[0.35, 0.05, 0.04], [0.35, 0.35, 0.33], [0.3, 0.2, 0.05]])); latheM(b, shellProf([[r * 0.9, 0], [r, 0.004], [r * 1.1, 0.055]], 0.0018, 0.006), { segs: 10, creases: [4] }); b.pop(); }
    candleAt(b, R, x, z, rr(R, 0.012, cup ? 0.045 : 0.09), cup ? 0.018 : 0.014, { y: y0, pool: !cup });
  }
  return { h: y0 + 0.06 };
}
function offeringDish(b, R, o) {
  const r = o.r ?? rr(R, 0.12, 0.2), m = o.mat ?? (R() < 0.6 ? MT.BRONZE : MT.TRAV), c = m === MT.BRONZE ? [0.3, 0.24, 0.13] : [0.55, 0.5, 0.42];
  mtint(b, m, c); latheM(b, shellProf([[r * 0.35, 0], [r * 0.4, 0.02], [r * 0.3, 0.025], [r * 0.8, 0.035], [r, 0.05]], 0.006, 0.028), { segs: 22, creases: [3, 6] });
  // offerings: pebbles, discs, dried flower heads, small dried fruit
  const n = Math.floor(rr(R, 4, 10)), y = 0.03;
  for (let k = 0; k < n; k++) {
    const a = R() * TAU, d = Math.sqrt(R()) * r * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d, t = R();
    if (t < 0.35) debrisPiece(b, 'pebble', { x, y, z, seed: (o.seed ?? 1) * 50 + k, size: rr(R, 0.015, 0.03) });
    else if (t < 0.55) { mtint(b, MT.BRONZE, [0.3, 0.22, 0.1]); b.push().translate(x, y + 0.001, z).rotX(rr(R, -0.2, 0.2)); b.cyl(0, 0, 0, 0.011, 0.002, { segs: 8 }); b.pop(); }
    else if (t < 0.8) { mtint(b, MT.FABRIC, pick(R, [[0.4, 0.12, 0.05], [0.5, 0.35, 0.08], [0.3, 0.25, 0.2]])); b.blob(x, y + 0.008, z, 0.014, 0.008, 0.014, { seed: k, jitter: 0.35, segs: 7 }); }
    else { mtint(b, MT.SOIL, [0.2, 0.08, 0.04]); b.blob(x, y + 0.012, z, 0.016, 0.012, 0.015, { seed: k + 9, jitter: 0.15, segs: 8, flat: false }); }
  }
  return { h: 0.05 };
}
const AMPHORA = [[0.0001, 0], [0.02, 0.0], [0.03, 0.04], [0.09, 0.15], [0.14, 0.3], [0.15, 0.4], [0.13, 0.5], [0.07, 0.56], [0.045, 0.6], [0.042, 0.7], [0.05, 0.71], [0.05, 0.73]];
const URN = [[0.07, 0], [0.075, 0.015], [0.06, 0.03], [0.13, 0.12], [0.17, 0.25], [0.16, 0.36], [0.11, 0.42], [0.1, 0.45], [0.12, 0.47]];
function vessel(b, R, o, prof, handles) {
  const state = o.state || pick(R, ['stand', 'lying', 'smashed']);
  const c = o.tint || jitT(R, pick(R, [[0.5, 0.28, 0.16], [0.45, 0.32, 0.2], [0.55, 0.45, 0.33]]), 0.08), m = MT.BRICK, top = prof[prof.length - 1][1], rmax = Math.max(...prof.map((p) => p[0]));
  if (state === 'smashed') {
    const yb = top * rr(R, 0.2, 0.4), p2 = prof.filter((p) => p[1] < yb && p[0] > 0.001); p2.push([p2[p2.length - 1][0], yb]);
    mtint(b, m, c); b.push().rotZ(rr(R, 0, 0.15)); latheM(b, shellProf(p2, 0.01, 0.02), { segs: 18, creases: [p2.length + 1] }); brokenRim(b, R, p2[p2.length - 1][0], yb, 0.01, 9, 0.06); b.pop();
    // curved shards from the rest of the body
    const n = o.shards ?? 14;
    for (let k = 0; k < n; k++) {
      const yA = lerp(yb, top, R()), i = prof.findIndex((p) => p[1] >= yA), rA = prof[Math.max(1, i)][0], a0 = R() * TAU, da = rr(R, 0.25, 0.7) * (0.08 / rA), dy = rr(R, 0.04, 0.1);
      const P = []; for (let s = 0; s <= 2; s++) { const row = []; for (let q = 0; q <= 2; q++) { const a = a0 + da * q / 2, yy = dy * s / 2; row.push([Math.cos(a) * rA - Math.cos(a0) * rA, yy * 0.9 + (q === 1 && s === 1 ? 0 : rr(R, -0.006, 0.006)), Math.sin(a) * rA - Math.sin(a0) * rA]); } P.push(row); }
      const dist = rr(R, 0.1, 0.5), ang = R() * TAU, outside = R() < 0.5;
      b.push().translate(Math.cos(ang) * dist, 0.005, Math.sin(ang) * dist).rotY(R() * TAU).rotX(outside ? -PI / 2 + rr(R, -0.15, 0.15) : PI / 2 + rr(R, -0.15, 0.15)).translate(0, -dy / 2, 0);
      mtint(b, m, c); gridSurfN(b, P, null, false); mtint(b, m, shade(c, 0.8)); gridSurfN(b, P.map((r) => r.map((p) => [p[0] * 0.92, p[1], p[2] * 0.92])), null, true);
      b.pop();
    }
    return { h: yb };
  }
  b.push();
  if (state === 'lying') b.translate(0, rmax * 0.97, 0).rotZ(PI / 2 + rr(R, -0.1, 0.1)).translate(0, -top * 0.45, 0);
  mtint(b, m, c); latheM(b, shellProf(prof.filter((p) => p[0] > 0.001 || p === prof[0]), 0.008, top - 0.08), { segs: 20, creases: [prof.length + 1] });
  if (handles) for (const s of [-1, 1]) { const yA = top - 0.03, yB = top - 0.2; b.tube([[s * 0.045, yA, 0], [s * 0.1, yA + 0.01, 0], [s * 0.12, yA - 0.05, 0], [s * 0.11, yB, 0]], 0.012, { segs: 5 }); }
  // grime band on the lower half
  b.pop();
  if (state === 'stand' && top > 0.44) b.collide(-rmax, 0, -rmax, rmax, top, rmax);
  return { h: top };
}
function amphora(b, R, o) { const st = o.state || pick(R, ['lying', 'smashed', 'lean']); if (st === 'lean') { b.push().translate(0, 0, 0).rotZ(0.35).translate(0.05, 0, 0); const r = vessel(b, R, { ...o, state: 'stand' }, AMPHORA, true); b.pop(); return r; } return vessel(b, R, { ...o, state: st }, AMPHORA, true); }
function urn(b, R, o) { return vessel(b, R, o, URN, false); }
function lectern(b, R, o) {
  const state = o.state || 'toppled', c = o.tint || jitT(R, [0.28, 0.19, 0.11], 0.1);
  b.push(); if (state === 'toppled') b.translate(0, 0.2, 0).rotZ(PI / 2 - 0.05);
  mtint(b, MT.WOOD, c);
  bevelBox(b, -0.25, 0, -0.2, 0.25, 0.06, 0.2, 0.01); bevelBox(b, -0.06, 0.06, -0.06, 0.06, 1.05, 0.06, 0.008);
  b.push().translate(0, 1.08, 0).rotX(-0.45); bevelBox(b, -0.3, -0.02, -0.22, 0.3, 0.02, 0.22, 0.006); b.box(-0.3, 0.02, -0.22, 0.3, 0.04, -0.2); b.pop();
  b.pop();
  if (state === 'toppled') b.collide(-1.1, 0, -0.25, 0.1, 0.45, 0.25); else b.collide(-0.25, 0, -0.25, 0.25, 1.2, 0.25);
  return { h: 1.2 };
}
function brazier(b, R, o) {
  const m = o.mat ?? (R() < 0.5 ? MT.BRONZE : MT.RUST), c = m === MT.BRONZE ? [0.3, 0.24, 0.13] : [0.2, 0.11, 0.06], h = o.h ?? 0.75, r = 0.26;
  mtint(b, m, c);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4; b.tube([[Math.cos(a) * r * 0.5, h - 0.08, Math.sin(a) * r * 0.5], [Math.cos(a) * r * 0.75, h * 0.5, Math.sin(a) * r * 0.75], [Math.cos(a) * r * 0.9, 0.04, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 1.05, 0, Math.sin(a) * r * 1.05]], 0.016, { segs: 5 }); }
  b.tube(ringPts([0, h * 0.35, 0], [1, 0, 0], [0, 0, 1], r * 0.72, 18), 0.008, { segs: 4 });
  latheM(b, shellProf([[0.06, h - 0.12], [0.18, h - 0.06], [r, h], [r + 0.01, h + 0.03]], 0.008, h - 0.08), { segs: 20, creases: [5] });
  mtint(b, MT.RUBBLE, [0.22, 0.21, 0.2]); latheM(b, solidProf([[r * 0.92, h - 0.01], [r * 0.6, h + 0.015], [0.0, h + 0.03]]), { segs: 14, rmod: (a) => 1 + 0.05 * Math.sin(a * 5) });
  mtint(b, MT.BLACK, [0.025, 0.02, 0.018]); for (let k = 0; k < 9; k++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.7; b.blob(Math.cos(a) * d, h + 0.025, Math.sin(a) * d, rr(R, 0.015, 0.035), rr(R, 0.012, 0.02), rr(R, 0.015, 0.03), { seed: k + (o.seed ?? 1), segs: 6, jitter: 0.3 }); }
  b.collide(-r, 0, -r, r, h + 0.03, r);
  return { h };
}
// ------------------------------------------------------------------------------------------------ work site pieces
function plank(b, R, o) { const L = o.l ?? rr(R, 1.5, 3), w = o.w ?? rr(R, 0.15, 0.25), t = 0.03; mtint(b, MT.WOOD, o.tint || jitT(R, [0.42, 0.33, 0.22], 0.12)); bevelBox(b, -L / 2, 0, -w / 2, L / 2, t, w / 2, 0.004); return { h: t }; }
function trestle(b, R, o) {
  const h = o.h ?? 0.8, L = 0.9, c = jitT(R, [0.4, 0.31, 0.2], 0.1); mtint(b, MT.WOOD, c);
  bevelBox(b, -L / 2, h - 0.08, -0.04, L / 2, h, 0.04, 0.005);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.tube([[sx * (L / 2 - 0.08), h - 0.04, sz * 0.03], [sx * (L / 2 - 0.02), 0, sz * 0.25]], 0.022, { segs: 4 });
  for (const sx of [-1, 1]) b.box(sx * (L / 2 - 0.06) - 0.012, h * 0.35, -0.16, sx * (L / 2 - 0.06) + 0.012, h * 0.35 + 0.05, 0.16);
  b.collide(-L / 2, 0, -0.27, L / 2, h, 0.27);
  return { h };
}
function scaffoldTower(b, R, o) {
  const w = o.w ?? 1.3, d = o.d ?? 1.3, lifts = o.lifts ?? 2, lh = 1.9, r = 0.024, H = lifts * lh;
  mtint(b, MT.IRON, [0.35, 0.35, 0.33]);
  const P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  for (const [x, z] of P) { b.cyl(x, 0, z, r, H + 0.9, { segs: 6, caps: false }); b.box(x - 0.08, 0, z - 0.08, x + 0.08, 0.01, z + 0.08); }
  for (let l = 0; l <= lifts; l++) {
    const y = 0.15 + l * lh;
    for (let k = 0; k < 4; k++) { const a = P[k], c = P[(k + 1) % 4]; if (l === lifts && k === 0) continue; b.tube([[a[0], y, a[1]], [c[0], y, c[1]]], r, { segs: 6 }); }
    if (l < lifts) for (const k of [0, 2]) { const a = P[k], c = P[(k + 1) % 4], up = (l + k / 2) % 2; b.tube([[a[0], y + (up ? 0 : lh), a[1]], [c[0], y + (up ? lh : 0), c[1]]], r * 0.8, { segs: 5 }); }
    // couplers
    mtint(b, MT.RUST, [0.2, 0.11, 0.06]); for (const [x, z] of P) b.boxC(x, y, z, 0.07, 0.07, 0.07); mtint(b, MT.IRON, [0.35, 0.35, 0.33]);
  }
  // guard rail at top & boards
  b.tube([[P[0][0], H + 0.15 + 0.9, P[0][1]], [P[1][0], H + 0.15 + 0.9, P[1][1]], [P[2][0], H + 0.15 + 0.9, P[2][1]], [P[3][0], H + 0.15 + 0.9, P[3][1]]], r, { segs: 6 });
  for (let k = 0; k < 5; k++) { const z = -d / 2 + 0.05 + k * (d - 0.1) / 5; mtint(b, MT.WOOD, jitT(R, [0.42, 0.33, 0.22], 0.12)); if (R() < 0.15) continue; b.box(-w / 2 - 0.1, H + 0.15 + r, z, w / 2 + 0.1, H + 0.15 + r + 0.035, z + (d - 0.1) / 5 - 0.012); }
  mtint(b, MT.WOOD, [0.4, 0.31, 0.2]); b.box(-w / 2, H + 0.15, d / 2 - 0.03, w / 2, H + 0.3, d / 2);
  b.collide(-w / 2 - 0.05, 0, -d / 2 - 0.05, w / 2 + 0.05, H + 1.05, d / 2 + 0.05);
  return { h: H };
}
function brickStack(b, R, o) {
  const n = o.count ?? Math.floor(rr(R, 2, 5)), c = [0.42, 0.18, 0.1];
  for (let l = 0; l < n; l++) for (let k = 0; k < 4; k++) {
    if (l === n - 1 && R() < 0.4) continue;
    const alt = l % 2, x = alt ? (k % 2) * 0.1 - 0.05 : (k - 1.5) * 0.105, z = alt ? Math.floor(k / 2) * 0.22 - 0.11 : 0;
    b.push().translate(x + rr(R, -0.005, 0.005), l * 0.067, z).rotY((alt ? 0 : PI / 2) + rr(R, -0.04, 0.04)); mtint(b, MT.BRICK, jitT(R, c, 0.12)); bevelBox(b, -0.11, 0, -0.05, 0.11, 0.065, 0.05, 0.004); b.pop();
  }
  return { h: n * 0.067 };
}

/** all clutter kinds understood by clutter() */
const CLUTTER = {
  bottle, can, jar, mug, pot, stove, lantern, candle, bowl, bucket, crate, cardboardBox, books, papers, newspapers, chair, stool, bench, ladder, tyre, drum,
  bronzeBowl, censer, tablet, stele, votives, offeringDish, amphora, urn, lectern, brazier, plank, trestle, scaffoldTower, brickStack,
};
export const CLUTTER_KINDS = Object.keys(CLUTTER).concat(['duffel', 'sandbag', 'sack', 'pillow', 'ragPile', 'paperSheet']);
/**
 * clutter(b, kind, {x, y (0), z, rot (yaw, random if omitted), seed, tint (wanted albedo colour where meaningful), scale (1), variant (int),
 *                   state (per kind: 'stand'|'lying'|'broken'|'smashed'|'open'|'crushed'|'fire'|'toppled'|'lean'|'flat'|'stack'|'fallen'...), plus per-kind sizes})
 * Returns { h } (approximate height). Colliders are added only for knee-high-or-taller solid things.
 */
export const clutter = wrap('clutter', (b, kind, o = {}) => {
  const R = rng(seedOf(o.seed, 151 + kind.length * 7));
  if (kind === 'duffel' || kind === 'sandbag' || kind === 'sack' || kind === 'pillow' || kind === 'ragPile') {
    b.pop(); b.push(); const fn = { duffel, sandbag, sack, pillow, ragPile }[kind];
    return fn(b, { x: o.x ?? 0, z: o.z ?? 0, y: o.y ?? 0, rot: o.rot ?? R() * TAU, seed: o.seed, tint: o.tint });
  }
  b.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0).rotY(o.rot ?? R() * TAU);
  if (o.scale && o.scale !== 1) b.scale(o.scale);
  if (kind === 'paperSheet') { paperSheet(b, R, o); return { h: 0.01 }; }
  const fn = CLUTTER[kind];
  if (!fn) throw new Error('clutter: unknown kind ' + kind);
  return fn(b, R, o) || {};
});

// ================================================================================================
// COMPOSED SETS (local layouts; everything is placed through the builder transform)
// ================================================================================================
/** ring of fire stones around an ash bed with charred sticks */
function fireRing(b, R, x, z, r = 0.32) {
  b.push().translate(x, 0, z);
  mtint(b, MT.RUBBLE, [0.2, 0.19, 0.18]); latheM(b, solidProf([[r * 0.95, 0.0], [r * 0.6, 0.012], [0, 0.018]]), { segs: 14, rmod: (a) => 1 + 0.08 * Math.sin(a * 3) });
  const n = 9;
  for (let k = 0; k < n; k++) { const a = k / n * TAU + rr(R, -0.15, 0.15), s = rr(R, 0.07, 0.11); mtint(b, MT.CONC, jitT(R, [0.32, 0.3, 0.27], 0.15)); b.blob(Math.cos(a) * r, s * 0.45, Math.sin(a) * r, s, s * 0.7, s * 0.85, { seed: k * 13 + 1, jitter: 0.22, segs: 7 }); }
  mtint(b, MT.BLACK, [0.025, 0.02, 0.018]);
  for (let k = 0; k < 6; k++) { const a = R() * TAU; b.push().translate(Math.cos(a) * 0.05, 0.03, Math.sin(a) * 0.05).rotY(R() * TAU).rotZ(PI / 2 - rr(R, 0, 0.4)); b.cyl(0, -0.16, 0, rr(R, 0.012, 0.025), rr(R, 0.22, 0.36), { segs: 5 }); b.pop(); }
  b.pop();
}
/**
 * campsite(b, {x, z, y (0), rot, seed, tarp (false), fire ('ring'|'drum'|false), extras (1: 0..1 amount of small clutter), debris (true)})
 * Bedroll with blanket, duffel at the head, fire ring with a pot, crate used as a table (lantern, bottle, candle), mugs, cans,
 * bottles, stove, books, papers, rag pile, bucket, and squatters' litter scattered round.
 */
export const campsite = wrap('campsite', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 201)), s = o.seed ?? 1, ex = o.extras ?? 1;
  b.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0).rotY(o.rot ?? 0);
  bedroll(b, { x: 0, z: 0, rot: rr(R, -0.15, 0.15), seed: s, quality: o.quality });
  duffel(b, { x: rr(R, 0.78, 0.9), z: 0.7, rot: rr(R, 1.2, 1.9), seed: s + 1 });
  if (o.tarp) tarpLeanTo(b, { x: 0.1, z: -0.4, rot: PI, w: 2.6, depth: 1.5, h: 1.25, seed: s + 2 });
  const fx = rr(R, 1.25, 1.5), fz = rr(R, -0.5, 0.1);
  if (o.fire !== false) {
    if (o.fire === 'drum') clutter(b, 'drum', { x: fx, z: fz, seed: s, state: 'fire' });
    else { fireRing(b, R, fx, fz); clutter(b, 'pot', { x: fx + 0.02, z: fz, y: 0.06, seed: s + 3, state: 'stand', lid: false }); }
  }
  // crate as a table
  const cx = -0.75, cz = 0.75, cr = rr(R, -0.3, 0.3);
  clutter(b, 'crate', { x: cx, z: cz, rot: cr, seed: s + 4, h: 0.32 });
  b.push().translate(cx, 0.32, cz).rotY(cr);
  clutter(b, 'lantern', { x: 0.1, z: 0.0, seed: s + 5, state: 'stand' });
  clutter(b, 'bottle', { x: -0.14, z: 0.05, seed: s + 6, state: 'stand' });
  clutter(b, 'candle', { x: -0.05, z: -0.08, seed: s + 7, count: 1 });
  b.pop();
  const ring = (k) => { const a = rr(R, -1.2, 1.2) + (k % 2 ? PI : 0); return [fx + Math.cos(a) * rr(R, 0.5, 0.8), fz + Math.sin(a) * rr(R, 0.45, 0.8)]; };
  let p;
  p = ring(0); clutter(b, 'stove', { x: p[0], z: p[1], seed: s + 8 });
  p = ring(1); clutter(b, 'mug', { x: p[0], z: p[1], seed: s + 9 });
  for (let k = 0; k < Math.round(3 * ex); k++) { p = ring(k); clutter(b, 'can', { x: p[0] + rr(R, -0.3, 0.3), z: p[1] + rr(R, -0.3, 0.3), seed: s + 10 + k }); }
  for (let k = 0; k < Math.round(4 * ex); k++) clutter(b, 'bottle', { x: rr(R, -1.2, 2.0), z: rr(R, -1.4, 1.5), seed: s + 20 + k });
  clutter(b, 'books', { x: -0.55, z: -0.35, seed: s + 30, state: 'fallen' });
  clutter(b, 'papers', { x: 0.2, z: -1.2, seed: s + 31 });
  clutter(b, 'bucket', { x: -1.0, z: -0.6, seed: s + 32 });
  clutter(b, 'bowl', { x: fx - 0.45, z: fz - 0.45, seed: s + 33 });
  ragPile(b, { x: -1.1, z: 0.0, seed: s + 34, count: 3, size: 0.6 });
  if (ex > 0.5) { clutter(b, 'cardboardBox', { x: -1.25, z: 1.25, seed: s + 35 }); clutter(b, 'newspapers', { x: 0.9, z: 1.3, seed: s + 36 }); }
  // litter
  if (o.debris !== false) scatterDebris(b, { x0: -2, z0: -2, x1: 2.6, z1: 2, density: 35 * ex, seed: s + 40, kinds: { scrap: 2, butt: 2.5, cap: 1, glass: 1.5, crumb: 2, splinter: 1.5, twig: 1, chip: 1, pebble: 1, nail: 0.3 },
    mask: (x, z) => Math.max(0, 1 - Math.hypot((x - 0.3) / 2.3, z / 2.0)), avoid: [[-0.45, -1.0, 0.45, 1.0]], patchiness: 0.4, clump: 0.4 });
  return {};
});

/**
 * shrineOfferings(b, {x, z, y, rot, seed, stele (true), amount (1)}) — a stele / tablet with a step of votive candles in front,
 * offering dishes, bronze bowls, a censer, candle clusters in their wax, a whole and a smashed amphora, folded paper slips,
 * stone chips & wax crumbs.
 */
export const shrineOfferings = wrap('shrineOfferings', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 211)), s = o.seed ?? 1, am = o.amount ?? 1;
  b.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0).rotY(o.rot ?? 0);
  if (o.stele !== false) clutter(b, 'stele', { x: 0, z: -0.45, rot: rr(R, -0.08, 0.08), seed: s, state: 'stand', h: rr(R, 1.0, 1.5) });
  clutter(b, 'tablet', { x: rr(R, 0.55, 0.75), z: -0.4, rot: rr(R, -0.4, -0.1), seed: s + 1, state: 'lean' });
  clutter(b, 'votives', { x: 0, z: -0.1, rot: 0, seed: s + 2, count: Math.round(14 * am) });
  clutter(b, 'offeringDish', { x: rr(R, -0.35, -0.2), z: 0.25, seed: s + 3 });
  clutter(b, 'offeringDish', { x: rr(R, 0.2, 0.35), z: 0.3, seed: s + 4, mat: MT.TRAV });
  clutter(b, 'bronzeBowl', { x: -0.6, z: 0.05, seed: s + 5 });
  clutter(b, 'bronzeBowl', { x: 0.62, z: 0.12, seed: s + 6, state: 'tipped' });
  clutter(b, 'censer', { x: 0.05, z: 0.45, seed: s + 7 });
  for (let k = 0; k < Math.round(4 * am); k++) clutter(b, 'candle', { x: rr(R, -0.9, 0.9), z: rr(R, 0.0, 0.8), seed: s + 10 + k });
  clutter(b, 'amphora', { x: -1.05, z: -0.2, rot: rr(R, 0.3, 0.9), seed: s + 20, state: 'lying' });
  clutter(b, 'amphora', { x: 1.1, z: 0.3, seed: s + 21, state: 'smashed' });
  clutter(b, 'urn', { x: -0.9, z: 0.55, seed: s + 22, state: 'stand' });
  // folded paper slips (blank)
  for (let k = 0; k < Math.round(7 * am); k++) { b.push().translate(rr(R, -0.8, 0.8), 0.001, rr(R, 0, 0.8)).rotY(R() * TAU); paperSheet(b, R, { w: rr(R, 0.05, 0.09), d: rr(R, 0.08, 0.12), seed: s * 9 + k, tint: jitT(R, [0.72, 0.66, 0.5], 0.08) }); b.pop(); }
  scatterDebris(b, { x0: -1.4, z0: -0.7, x1: 1.4, z1: 1.2, density: 60 * am, seed: s + 30, kinds: { stoneChip: 3, crumb: 3, chip: 1, plaster: 0.5, pebble: 1, scrap: 0.4 }, patchiness: 0.3,
    mask: (x, z) => Math.max(0, 1 - Math.hypot(x / 1.5, (z - 0.2) / 1.1)), avoid: [[-0.45, -0.25, 0.45, 0.05]] });
  return {};
});

/**
 * workSite(b, {x, z, y, rot, seed, scaffold (true), amount (1)}) — trestles with planks, a scaffold tower with a ladder,
 * sacks, a sandbag stack, buckets, bricks, loose planks, boxes, a cable run and construction litter.
 */
export const workSite = wrap('workSite', (b, o = {}) => {
  const R = rng(seedOf(o.seed, 221)), s = o.seed ?? 1, am = o.amount ?? 1;
  b.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0).rotY(o.rot ?? 0);
  // trestle table with planks
  clutter(b, 'trestle', { x: -1.2, z: 1.2, rot: PI / 2 + rr(R, -0.05, 0.05), seed: s });
  clutter(b, 'trestle', { x: 0.4, z: 1.25, rot: PI / 2 + rr(R, -0.05, 0.05), seed: s + 1 });
  for (let k = 0; k < 3; k++) clutter(b, 'plank', { x: -0.4 + rr(R, -0.05, 0.05), y: 0.8 + k * 0.031, z: 1.1 + k * 0.08 + rr(R, -0.02, 0.02), rot: rr(R, -0.04, 0.04), seed: s + 2 + k, l: 2.4 });
  clutter(b, 'bucket', { x: -0.9, y: 0.83 + 0.06, z: 1.2, seed: s + 5, state: 'stand' });
  clutter(b, 'can', { x: 0.1, y: 0.89, z: 1.05, seed: s + 6, state: 'stand' });
  if (o.scaffold !== false) {
    clutter(b, 'scaffoldTower', { x: 1.5, z: -1.0, rot: rr(R, -0.05, 0.05), seed: s + 7 });
    clutter(b, 'ladder', { x: 0.65, z: -0.2, rot: PI / 2, seed: s + 8, state: 'lean', l: 2.6, angle: 0.3 });
  }
  sack(b, { x: -1.6, z: -0.5, seed: s + 9 }); sack(b, { x: -1.25, z: -0.75, seed: s + 10, H: 0.6 });
  for (let k = 0; k < 5; k++) { const lay = k < 3 ? 0 : 1; sandbag(b, { x: -0.6 + (k % 3) * 0.48 + lay * 0.24, z: -1.4, y: lay * 0.12, rot: rr(R, -0.08, 0.08), seed: s + 11 + k }); }
  clutter(b, 'brickStack', { x: 0.0, z: 0.1, seed: s + 20, rot: rr(R, -0.3, 0.3) });
  clutter(b, 'bucket', { x: -0.3, z: -0.4, seed: s + 21 });
  clutter(b, 'bucket', { x: 0.5, z: 0.6, seed: s + 22, state: 'lying' });
  for (let k = 0; k < 3; k++) clutter(b, 'plank', { x: rr(R, -1.5, 0.5), y: k * 0.031, z: rr(R, 2.0, 2.4), rot: rr(R, -0.3, 0.3), seed: s + 23 + k });
  clutter(b, 'cardboardBox', { x: -1.7, z: 0.6, seed: s + 30 });
  clutter(b, 'drum', { x: 1.4, z: 1.4, seed: s + 31, state: 'stand' });
  cable(b, { a: [-1.8, 0.01, 2.6], c: [1.9, 0.01, -0.1], sag: -0.0, floor: 0, n: 30 });
  scatterDebris(b, { x0: -2.2, z0: -2.2, x1: 2.4, z1: 2.8, density: 70 * am, seed: s + 40, kinds: { splinter: 2, nail: 1, brick: 1.2, chip: 3, crumb: 4, pebble: 1, plaster: 1, scrap: 0.4, cap: 0.2, butt: 0.3 }, patchiness: 0.5, clump: 0.35,
    avoid: [[0.8, -1.7, 2.2, -0.3]] });
  return {};
});
