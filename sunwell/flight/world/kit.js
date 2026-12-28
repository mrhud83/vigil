// world/kit.js — tiny procedural geometry kit. Pure JS (no deps), runs in Node at bake time.
// Conventions: metres, Y up, CCW triangles face outward. UVs are in METRES unless the
// group is DECAL/CUTOUT, where UVs are normalised atlas coordinates (v measured from top).

export const GROUP = { OPAQUE: 0, DECAL: 1, CUTOUT: 2, GLASS: 3, WATER: 4 };
export const FLAG = { NOCAST: 1, FOLIAGE: 2, NOTESS: 4, VLIT: 8 };   // VLIT: force per-vertex baked light (no light-map chart)
const STRIDE = 12; // px py pz nx ny nz u v mat tr tg tb

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const V = { sub, add, mul, cross, dot, len, norm };

export class Builder {
  constructor() {
    this.groups = [0, 1, 2, 3, 4].map(() => ({ v: [], f: [], t: [], c: [], z: [] }));   // c: chart id per tri (-1 = vertex lit), z: zone id per tri
    this.charts = [];            // light-map charts: { o, u, v, n, w, h, d } (world space; d = texels per metre)
    this._lm = 10; this._lmMin = 0.3; this._chart = -1; this._zone = 0;
    this.floors = []; this.grids = []; this.waters = []; this.places = [];
    this._tess = 1;
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; // columns X,Y,Z then translation
    this.stack = [];
    this._mat = 0; this._tint = [1, 1, 1]; this._group = 0; this._flags = 0;
    this._uvLocal = false; this._uvS = 1; this._uvFlow = false; this._pn = null;
    this.colliders = []; // [x0,z0,x1,z1,y0,y1]
  }
  // ---- state -------------------------------------------------------------
  mat(id) { this._mat = id; return this; }
  tint(r, g = r, b = g) { this._tint = [r, g, b]; return this; }      // multiplies albedo, 0..2
  group(g) { this._group = g; return this; }
  flags(f) { this._flags = f; return this; }
  uvLocal(on = true) { this._uvLocal = on; return this; }              // box-project UVs in local space
  uvScale(s) { this._uvS = s; return this; }
  // Planar UVs per polygon in its own plane, running along local Z: a sloped panel is no longer split down its
  // diagonal by two triangles choosing different world axes, and the grain follows the fuselage.
  uvFlow(on = true) { this._uvFlow = on; return this; }
  lm(d) { this._lm = d; return this; }                                  // light-map density (texels per metre) for following flat quads; 0 = vertex lit
  zone(i) { this._zone = i; return this; }
  // ---- walkable world (all in WORLD coordinates, the transform stack is ignored) ----
  // flat floor patch. o.surf: 'stone' | 'tile' | 'water' | 'rubble' | 'grass' | 'gravel' | 'wood' | 'metal'
  floor(x0, z0, x1, z1, y, o = {}) { this.floors.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), ya: y, yb: y, ax: 0, surf: o.surf || 'stone' }); return this; }
  // ramp / staircase: height ya at the low end of 'axis' ('x' or 'z'), yb at the high end
  ramp(x0, z0, x1, z1, ya, yb, axis = 'x', o = {}) { this.floors.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), ya, yb, ax: axis === 'x' ? 1 : 2, surf: o.surf || 'stone' }); return this; }
  // height grid (mounds, terrain): { x0, z0, d, nx, nz, data: [nz rows of nx], surf }
  heights(grid) { this.grids.push({ surf: 'rubble', ...grid }); return this; }
  // body of water: surface at y over the rectangle; kind 'pool' (deep, own reflection) or 'sheet' (film on a floor)
  water(x0, z0, x1, z1, y, o = {}) { this.waters.push({ x0, z0, x1, z1, y, kind: o.kind || 'pool', tint: o.tint || [1.55, 0.80, 1.15], zone: this._zone }); return this; }
  // named start location: stand at (x,z), look at (tx,ty,tz)
  place(name, x, z, tx, ty, tz, y = 0.3) { this.places.push({ name, at: [x, z], y, look: [tx, ty, tz], zone: this._zone }); return this; }   // y: a height just above the floor to stand on (upper levels)
  tess(m) { this._tess = m; return this; }                              // multiplies finalize()'s maxEdge for following triangles (bake density)
  push() { this.stack.push([this.m.slice(), this._mat, this._tint.slice(), this._group, this._flags, this._uvLocal, this._uvS, this._tess, this._uvFlow]); return this; }
  pop() { [this.m, this._mat, this._tint, this._group, this._flags, this._uvLocal, this._uvS, this._tess, this._uvFlow] = this.stack.pop(); return this; }
  translate(x, y, z) { const m = this.m; m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z; return this; }
  rotY(a) { const m = this.m, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const x = m[i], z = m[6 + i]; m[i] = x * c - z * s; m[6 + i] = x * s + z * c; } return this; }
  rotX(a) { const m = this.m, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const y = m[3 + i], z = m[6 + i]; m[3 + i] = y * c + z * s; m[6 + i] = -y * s + z * c; } return this; }
  rotZ(a) { const m = this.m, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const x = m[i], y = m[3 + i]; m[i] = x * c + y * s; m[3 + i] = -x * s + y * c; } return this; }
  scale(x, y = x, z = y) { const m = this.m; for (let i = 0; i < 3; i++) { m[i] *= x; m[3 + i] *= y; m[6 + i] *= z; } return this; }
  xf(p) { const m = this.m; return [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]]; }
  _nrm(n) {
    const m = this.m, c0 = [m[0], m[1], m[2]], c1 = [m[3], m[4], m[5]], c2 = [m[6], m[7], m[8]];
    const a = cross(c1, c2), b = cross(c2, c0), c = cross(c0, c1), s = dot(c0, a) < 0 ? -1 : 1;
    return norm([(a[0] * n[0] + b[0] * n[1] + c[0] * n[2]) * s, (a[1] * n[0] + b[1] * n[1] + c[1] * n[2]) * s, (a[2] * n[0] + b[2] * n[1] + c[2] * n[2]) * s]);
  }
  _flip() { const m = this.m; return dot([m[0], m[1], m[2]], cross([m[3], m[4], m[5]], [m[6], m[7], m[8]])) < 0; }
  _auto(p, n) { const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]), s = this._uvS; return ay >= ax && ay >= az ? [p[0] * s, p[2] * s] : ax >= az ? [p[2] * s, p[1] * s] : [p[0] * s, p[1] * s]; }

  _flowUV(p, n) {
    const s = this._uvS, ax = Math.abs(n[2]) < 0.96 ? [0, 0, 1] : [1, 0, 0];
    const u = norm(sub(ax, mul(n, dot(ax, n)))), v = cross(n, u);
    return [dot(p, u) * s, dot(p, v) * s];
  }
  // polygon normal (Newell), shared by every triangle of one quad or fan
  _polyN(pts) { let x = 0, y = 0, z = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(x, y, z); return l > 1e-9 ? [x / l, y / l, z / l] : null; }

  // ---- low level ---------------------------------------------------------
  // tri(p0,p1,p2, n?, t?) — p: local points; n: null (flat) or [n0,n1,n2]; t: null (auto) or [t0,t1,t2]
  tri(p0, p1, p2, n = null, t = null) {
    const g = this.groups[this._group];
    let P = [p0, p1, p2], N = n, T = t;
    const fn = n ? null : norm(cross(sub(p1, p0), sub(p2, p0)));
    if (this._flip()) { P = [p0, p2, p1]; if (N) N = [n[0], n[2], n[1]]; if (T) T = [t[0], t[2], t[1]]; }
    for (let i = 0; i < 3; i++) {
      const ln = N ? N[i] : fn, wp = this.xf(P[i]), wn = this._nrm(ln);
      const uv = T ? T[i] : this._uvFlow ? this._flowUV(P[i], this._pn || fn || norm(cross(sub(p1, p0), sub(p2, p0)))) : (this._uvLocal ? this._auto(P[i], ln) : this._auto(wp, wn));
      g.v.push(wp[0], wp[1], wp[2], wn[0], wn[1], wn[2], uv[0], uv[1], this._mat, this._tint[0], this._tint[1], this._tint[2]);
    }
    g.f.push(this._flags); g.t.push(this._tess); g.z.push(this._zone);
    let ch = this._chart;
    if (ch === -2) ch = -1;
    else if (ch < 0 && !n) ch = this._newChart([this.xf(p0), this.xf(p1), this.xf(p2)], 1.0);   // big lone flat triangles get their own chart
    g.c.push(ch);
    return this;
  }
  // allocate a light-map chart for a planar polygon given by WORLD points; returns chart id or -1
  _newChart(P, minSize = this._lmMin) {
    if (this._group !== GROUP.OPAQUE || (this._flags & FLAG.VLIT) || !(this._lm > 0)) return -1;
    let u = null; for (let i = 1; i < P.length && !u; i++) { const e = sub(P[i], P[0]); if (len(e) > 1e-5) u = norm(e); }
    if (!u) return -1;
    let n = null; for (let i = 2; i < P.length && !n; i++) { const c = cross(u, sub(P[i], P[0])); if (len(c) > 1e-7) n = norm(c); }
    if (!n) return -1;
    if (this._flip()) n = mul(n, -1);
    // prefer world-aligned axes so neighbouring charts line up
    if (Math.abs(n[1]) > 0.999) u = [1, 0, 0]; else if (Math.abs(n[1]) < 0.02) u = norm(cross([0, 1, 0], n));
    const v = cross(n, u);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const p of P) { const a = dot(p, u), c = dot(p, v); u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, c); v1 = Math.max(v1, c); }
    const w = u1 - u0, h = v1 - v0; if (Math.min(w, h) < minSize) return -1;
    const k = dot(P[0], n);
    this.charts.push({ o: add(add(mul(u, u0), mul(v, v0)), mul(n, k)), u, v, n, w, h, d: this._lm, pts: P.length <= 4 ? P.map((p) => [dot(p, u) - u0, dot(p, v) - v0]) : null });
    return this.charts.length - 1;
  }
  // convex planar polygon (CCW seen from outside), one light-map chart for the whole fan
  poly(pts, uv = null) {
    const keep = this._chart; this._chart = this._newChart(pts.map((p) => this.xf(p))); if (this._chart < 0) this._chart = -2;
    const kp = this._pn; if (this._uvFlow && !uv) this._pn = this._polyN(pts);
    for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], null, uv && [uv[0], uv[i], uv[i + 1]]);
    this._pn = kp; this._chart = keep; return this;
  }
  // quad a,b,c,d CCW seen from outside. uv: null (auto) or [ta,tb,tc,td]; n: null or [na..nd]
  quad(a, b, c, d, uv = null, n = null) {
    const keep = this._chart;
    if (keep === -1) { this._chart = n ? -2 : this._newChart([this.xf(a), this.xf(b), this.xf(c), this.xf(d)]); if (this._chart < 0) this._chart = -2; }
    const kp = this._pn; if (this._uvFlow && !uv) this._pn = this._polyN([a, b, c, d]);
    this.tri(a, b, c, n && [n[0], n[1], n[2]], uv && [uv[0], uv[1], uv[2]]);
    this.tri(a, c, d, n && [n[0], n[2], n[3]], uv && [uv[0], uv[2], uv[3]]);
    this._pn = kp; this._chart = keep;
    return this;
  }
  // ---- primitives --------------------------------------------------------
  // box by min/max. skip: string of faces to omit, e.g. '-y+z'
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    const s = (f) => skip.includes(f);
    if (!s('+x')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!s('-x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!s('+y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!s('-y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    if (!s('+z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!s('-z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    return this;
  }
  boxC(cx, cy, cz, sx, sy, sz, skip = '') { return this.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, skip); }
  // cylinder/cone along +Y from (x,y,z), radius r (bottom) r2 (top), height h
  cyl(x, y, z, r, h, o = {}) {
    const segs = o.segs || 12, r2 = o.r2 ?? r, caps = o.caps ?? true, sl = (r - r2) / h;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const n0 = norm([c0, sl, s0]), n1 = norm([c1, sl, s1]), u0 = a0 * r, u1 = a1 * r;
      this.quad([x + c1 * r, y, z + s1 * r], [x + c0 * r, y, z + s0 * r], [x + c0 * r2, y + h, z + s0 * r2], [x + c1 * r2, y + h, z + s1 * r2],
        [[u1, 0], [u0, 0], [u0, h], [u1, h]], [n1, n0, n0, n1]);
      if (caps) {
        if (r2 > 1e-4) this.tri([x, y + h, z], [x + c1 * r2, y + h, z + s1 * r2], [x + c0 * r2, y + h, z + s0 * r2]);
        this.tri([x, y, z], [x + c0 * r, y, z + s0 * r], [x + c1 * r, y, z + s1 * r]);
      }
    }
    return this;
  }
  // tube along a polyline of points (smooth normals). r: number or fn(t 0..1)
  tube(pts, r, o = {}) {
    const segs = o.segs || 6, n = pts.length, rings = [];
    let up = [0, 1, 0], prevT = null, nrm0 = null, vlen = 0;
    for (let i = 0; i < n; i++) {
      const t = norm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]));
      if (!nrm0) { if (Math.abs(t[1]) > 0.9) up = [1, 0, 0]; nrm0 = norm(cross(cross(t, up), t)); }
      else { const ax = cross(prevT, t), s = len(ax); if (s > 1e-6) { const a = Math.asin(Math.min(1, s)), k = norm(ax), c = Math.cos(a), sn = Math.sin(a); nrm0 = norm(add(add(mul(nrm0, c), mul(cross(k, nrm0), sn)), mul(k, dot(k, nrm0) * (1 - c)))); } nrm0 = norm(sub(nrm0, mul(t, dot(nrm0, t)))); }
      const bin = cross(t, nrm0), rr = typeof r === 'function' ? r(i / (n - 1)) : r, ring = [];
      if (i > 0) vlen += len(sub(pts[i], pts[i - 1]));
      for (let j = 0; j <= segs; j++) { const a = (j / segs) * Math.PI * 2, d = add(mul(nrm0, Math.cos(a)), mul(bin, Math.sin(a))); ring.push({ p: add(pts[i], mul(d, rr)), n: d, t: [a * rr, vlen] }); }
      rings.push(ring); prevT = t;
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) {
      const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j];
      this.quad(a.p, b.p, c.p, d.p, [a.t, b.t, c.t, d.t], [a.n, b.n, c.n, d.n]);
    }
    return this;
  }
  // surface of revolution around Y. profile: [[r,y],...] bottom→top
  lathe(profile, o = {}) {
    const segs = o.segs || 16, x = o.x || 0, y = o.y || 0, z = o.z || 0, pn = [];
    for (let i = 0; i < profile.length; i++) { const a = profile[Math.max(i - 1, 0)], b = profile[Math.min(i + 1, profile.length - 1)]; pn.push(norm([b[1] - a[1], -(b[0] - a[0]), 0])); }
    let vl = [0]; for (let i = 1; i < profile.length; i++) vl.push(vl[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    for (let j = 0; j < segs; j++) {
      const a0 = (j / segs) * Math.PI * 2, a1 = ((j + 1) / segs) * Math.PI * 2;
      const P = (i, a) => [x + Math.cos(a) * profile[i][0], y + profile[i][1], z + Math.sin(a) * profile[i][0]];
      const N = (i, a) => [Math.cos(a) * pn[i][0], pn[i][1], Math.sin(a) * pn[i][0]];
      for (let i = 0; i < profile.length - 1; i++) {
        const ra = Math.max(profile[i][0], profile[i + 1][0]);
        this.quad(P(i, a1), P(i, a0), P(i + 1, a0), P(i + 1, a1), [[a1 * ra, vl[i]], [a0 * ra, vl[i]], [a0 * ra, vl[i + 1]], [a1 * ra, vl[i + 1]]], [N(i, a1), N(i, a0), N(i + 1, a0), N(i + 1, a1)]);
      }
    }
    return this;
  }
  // lumpy ellipsoid (rocks, bags, rubble chunks). jitter 0..0.5, seed int
  blob(x, y, z, rx, ry, rz, o = {}) {
    const su = o.segs || 8, sv = Math.max(4, su >> 1), j = o.jitter ?? 0.25, R = rng(o.seed ?? 1), off = [];
    for (let i = 0; i <= sv; i++) { off.push([]); for (let k = 0; k < su; k++) off[i].push(1 + (R() - 0.5) * 2 * j); off[i].push(off[i][0]); }
    const P = (i, k) => { const th = (i / sv) * Math.PI, ph = (k / su) * Math.PI * 2, s = (i === 0 || i === sv) ? 1 : off[i][k]; return [x + Math.sin(th) * Math.cos(ph) * rx * s, y + Math.cos(th) * ry * s, z + Math.sin(th) * Math.sin(ph) * rz * s]; };
    for (let i = 0; i < sv; i++) for (let k = 0; k < su; k++) {
      const a = P(i, k), b = P(i, k + 1), c = P(i + 1, k + 1), d = P(i + 1, k);
      if (o.flat === false) { const N = (p) => norm([(p[0] - x) / (rx * rx), (p[1] - y) / (ry * ry), (p[2] - z) / (rz * rz)]); if (i > 0) this.tri(a, b, c, [N(a), N(b), N(c)]); if (i < sv - 1) this.tri(a, c, d, [N(a), N(c), N(d)]); }
      else { if (i > 0) this.tri(a, b, c); if (i < sv - 1) this.tri(a, c, d); }
    }
    return this;
  }
  // height field over [x0,x1]x[z0,z1]; fn(x,z) -> y (local). smooth normals.
  field(x0, z0, x1, z1, nx, nz, fn) {
    const P = (i, k) => { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * k / nz; return [x, fn(x, z), z]; };
    const e = 0.02, N = (p) => norm([fn(p[0] - e, p[2]) - fn(p[0] + e, p[2]), 2 * e, fn(p[0], p[2] - e) - fn(p[0], p[2] + e)]);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = P(i, k), b = P(i, k + 1), c = P(i + 1, k + 1), d = P(i + 1, k); this.quad(a, b, c, d, null, [N(a), N(b), N(c), N(d)]); }
    return this;
  }
  // textured card for DECAL / CUTOUT groups. rect = [u0,v0,u1,v1] (atlas). centre c, half-axes right r and up u (vectors).
  card(rect, c, r, u, twoSided = false) {
    const a = sub(sub(c, r), u), b = sub(add(c, r), u), cc = add(add(c, r), u), d = add(sub(c, r), u);
    const t = [[rect[0], rect[3]], [rect[2], rect[3]], [rect[2], rect[1]], [rect[0], rect[1]]];
    this.quad(a, b, cc, d, t);
    if (twoSided) this.quad(b, a, d, cc, [t[1], t[0], t[3], t[2]]);
    return this;
  }
  // solid collider (world AABB of a local box under current transform)
  collide(x0, y0, z0, x1, y1, z1) {
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) { const p = this.xf([i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } }
    this.colliders.push([mn[0], mn[2], mx[0], mx[2], mn[1], mx[1]]);
    return this;
  }

  // ---- finalize: tessellate long edges + weld ---------------------------
  finalize(maxEdge = 0.5) {
    return this.groups.map((g, gi) => {
      const tess = gi === GROUP.OPAQUE || gi === GROUP.DECAL;
      const src = g.v, out = [], outF = [], outC = [], outZ = [];
      const stack = [];
      const vert = (o) => src.slice(o, o + STRIDE);
      const mid = (a, b) => { const m = new Array(STRIDE); for (let i = 0; i < STRIDE; i++) m[i] = (a[i] + b[i]) * 0.5; const l = Math.hypot(m[3], m[4], m[5]) || 1; m[3] /= l; m[4] /= l; m[5] /= l; m[8] = a[8]; return m; };
      const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      for (let t = 0; t < g.f.length; t++) {
        const f = g.f[t], L2 = (maxEdge * g.t[t]) ** 2, ch = g.c[t] ?? -1, zn = g.z[t] ?? 0, noT = !tess || (f & FLAG.NOTESS) || ch >= 0;
        stack.push([vert(t * 36), vert(t * 36 + 12), vert(t * 36 + 24)]);
        while (stack.length) {
          const [a, b, c] = stack.pop();
          const ab = !noT && d2(a, b) > L2, bc = !noT && d2(b, c) > L2, ca = !noT && d2(c, a) > L2;
          const n = ab + bc + ca;
          if (n === 0) { out.push(a, b, c); outF.push(f); outC.push(ch); outZ.push(zn); continue; }
          if (n === 3) { const m1 = mid(a, b), m2 = mid(b, c), m3 = mid(c, a); stack.push([a, m1, m3], [m1, b, m2], [m3, m2, c], [m1, m2, m3]); continue; }
          // rotate so that the pattern is canonical
          let A = a, B = b, C = c, AB = ab, BC = bc;
          if (n === 1) { if (bc) { A = b; B = c; C = a; } else if (ca) { A = c; B = a; C = b; } const m = mid(A, B); stack.push([A, m, C], [m, B, C]); continue; }
          // n === 2: find the vertex shared by the two long edges -> call it B
          if (ab && ca) { A = c; B = a; C = b; } else if (bc && ca) { A = b; B = c; C = a; }
          const m1 = mid(A, B), m2 = mid(B, C);
          stack.push([m1, B, m2], [A, m1, m2], [A, m2, C]);
        }
      }
      // weld
      const map = new Map(), pos = [], nrm = [], uv = [], mat = [], tint = [], idx = [], vchart = [];
      for (let vi = 0; vi < out.length; vi++) { const v = out[vi], vc = outC[(vi / 3) | 0];
        const tr = Math.max(0, Math.min(255, Math.round(v[9] * 127.5))), tg = Math.max(0, Math.min(255, Math.round(v[10] * 127.5))), tb = Math.max(0, Math.min(255, Math.round(v[11] * 127.5)));
        const key = `${Math.round(v[0] * 2e3)},${Math.round(v[1] * 2e3)},${Math.round(v[2] * 2e3)},${Math.round(v[3] * 50)},${Math.round(v[4] * 50)},${Math.round(v[5] * 50)},${Math.round(v[6] * 500)},${Math.round(v[7] * 500)},${v[8]},${tr},${tg},${tb},${vc}`;
        let i = map.get(key);
        if (i === undefined) { i = pos.length / 3; map.set(key, i); pos.push(v[0], v[1], v[2]); nrm.push(v[3], v[4], v[5]); uv.push(v[6], v[7]); mat.push(v[8]); tint.push(tr, tg, tb); vchart.push(vc); }
        idx.push(i);
      }
      return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), mat: new Uint8Array(mat), tint: new Uint8Array(tint), idx: new Uint32Array(idx), triFlags: new Uint8Array(outF), triZone: new Uint8Array(outZ), chart: new Int32Array(vchart) };
    });
  }
}
