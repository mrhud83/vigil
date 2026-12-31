// Nibbio craft: mesh builder. Everything on the machine is made of lofted sections: hewn poles, planks with worn edges, forged bands, twisted rope.
// One vertex layout for all solids:
//   position  vec3   rest position (body frame), or a small offset when the vertex rides on the cloth or on a stretched rope
//   normal    vec3   (int8)         aT  vec4 (int8): xyz = direction of the grain, w = texture layer / 127
//   uv        vec2   texture tiles  color vec4 (uint8): rgb = tint / 2, a = ambient occlusion
//   aA        vec4   mode, index, p, q     (see shader.js)
export const LAYER = { timber: 0, pilot: 1, iron: 2, leather: 3, rope: 4, linen: 5 };
const TILE = [[0.5, 2.0], [0.5, 1.0], [0.5, 0.5], [0.4, 0.4], [0.06, 0.06], [0.27, 0.27]];      // metres of one texture tile, across x along the grain
export const MODE = { bone: 0, wing: 1, skin: 2, tail: 3, rope: 5 };

export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z = 0) {                                            // smooth value noise, -1..1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
  const L = (dk) => mix(mix(hash(i, j, k + dk), hash(i + 1, j, k + dk), u), mix(hash(i, j + 1, k + dk), hash(i + 1, j + 1, k + dk), u), v); return mix(L(0), L(1), w) * 2 - 1;
}
/** Resample a polyline of points to even spacing. */
export function resample(pts, step, min = 2) {
  const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + V.len(V.sub(pts[i], pts[i - 1]))); const L = acc[acc.length - 1], n = Math.max(min, Math.ceil(L / step) + 1), out = []; let k = 0;
  for (let i = 0; i < n; i++) { const s = L * i / (n - 1); while (k < pts.length - 2 && s > acc[k + 1]) k++; out.push(V.lerp(pts[k], pts[k + 1], (s - acc[k]) / (acc[k + 1] - acc[k] || 1))); } out.L = L; return out;
}
export function spline(pts, n) {                                                 // Catmull-Rom through pts, n samples
  const out = [], m = pts.length - 1; for (let i = 0; i < n; i++) { const x = m * i / (n - 1), k = Math.min(Math.floor(x), m - 1), t = x - k, a = pts[Math.max(k - 1, 0)], b = pts[k], c = pts[k + 1], d = pts[Math.min(k + 2, m)];
    out.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } return out;
}
export const table = (arr, t) => { const f = clamp(t, 0, 1) * (arr.length - 1), i = Math.min(Math.floor(f), arr.length - 2); return mix(arr[i], arr[i + 1], f - i); };
export const smoothTable = (arr, t) => { const f = clamp(t, 0, 1) * (arr.length - 1), i = Math.min(Math.floor(f), arr.length - 2), u = f - i, a = arr[Math.max(i - 1, 0)], b = arr[i], c = arr[i + 1], d = arr[Math.min(i + 2, arr.length - 1)]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); };

export class Builder {
  constructor(D = 1, seed = 1505) {
    this.D = D; this.cap = 65536; this.nv = 0; this.ni = 0; this.P = new Float32Array(this.cap * 3); this.N = new Int8Array(this.cap * 3); this.T = new Int8Array(this.cap * 4); this.U = new Float32Array(this.cap * 2); this.C = new Uint8Array(this.cap * 4); this.A = new Float32Array(this.cap * 4);
    this.icap = 262144; this.I = new Uint32Array(this.icap); this.rnd = rng(seed); this.count = {}; this.tag = 'other';
    this.mode = 0; this.index = 0; this.layer = 0; this.tint = [1, 1, 1]; this.ao = 1; this.anchor = null;
  }
  grow(nv, ni) {
    if (this.nv + nv > this.cap) { while (this.nv + nv > this.cap) this.cap *= 2; for (const [k, n] of [['P', 3], ['N', 3], ['T', 4], ['U', 2], ['C', 4], ['A', 4]]) { const a = new this[k].constructor(this.cap * n); a.set(this[k]); this[k] = a; } }
    if (this.ni + ni > this.icap) { while (this.ni + ni > this.icap) this.icap *= 2; const a = new Uint32Array(this.icap); a.set(this.I); this.I = a; }
  }
  /** set(mode, index, layer, tint, ao): state for the parts that follow */
  set(o) { Object.assign(this, o); return this; }
  vert(p, n, t, u, v, tint = this.tint, ao = this.ao, a = 0, b = 0) {
    const i = this.nv++, { P, N, T, U, C, A } = this; P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; for (let k = 0; k < 3; k++) { N[i * 3 + k] = Math.round(clamp(n[k], -1, 1) * 127); T[i * 4 + k] = Math.round(clamp(t[k], -1, 1) * 127); C[i * 4 + k] = Math.round(clamp(tint[k] * .5, 0, 1) * 255); }
    T[i * 4 + 3] = this.layer; U[i * 2] = u; U[i * 2 + 1] = v; C[i * 4 + 3] = Math.round(clamp(ao, 0, 1) * 255); A[i * 4] = this.mode; A[i * 4 + 1] = this.index; A[i * 4 + 2] = a; A[i * 4 + 3] = b; return i;
  }
  tri(a, b, c) { this.I[this.ni++] = a; this.I[this.ni++] = b; this.I[this.ni++] = c; this.count[this.tag] = (this.count[this.tag] || 0) + 1; }
  /**
   * The one modelling tool. rings: [{c, X, Y, T, s, a, b, ao}] with X x Y = T (along the grain); sec(i, theta, j) -> [x, y] in the ring plane.
   * o: m sides, cap [start, end], bevel (m) of worn ends, twist: grain helix {pitch}, tint(i, th), uv offset, closed (ring of rings), angles (list of theta for uneven sections), polar end grain.
   */
  loft(rings, sec, o = {}) {
    const n = rings.length, ang = o.angles || Array.from({ length: o.m + 1 }, (_, j) => 2 * Math.PI * j / o.m), m = ang.length - 1, [tu, tv] = TILE[this.layer], uo = o.uo ?? this.rnd(), vo = o.vo ?? this.rnd(), R = this.rnd;
    const G = rings.map((r, i) => ang.map((th, j) => { const q = sec(i, j === m ? ang[0] : th, j === m ? 0 : j); return [r.c[0] + r.X[0] * q[0] + r.Y[0] * q[1], r.c[1] + r.X[1] * q[0] + r.Y[1] * q[1], r.c[2] + r.X[2] * q[0] + r.Y[2] * q[1]]; }));
    const caps = o.cap || [false, false]; this.grow((n + 12) * (m + 1) + 8, ((n - 1) * m * 2 + 12 * m) * 3);
    const base = this.nv, arcs = [], sub = (p, r) => r.sub ? V.sub(p, r.sub) : p; let s = 0;
    // arc length round the mean section
    { const mid = G[n >> 1]; let a = 0; arcs.push(0); for (let j = 1; j <= m; j++) { a += V.len(V.sub(mid[j], mid[j - 1])); arcs.push(a); } if (o.wrap) { const k = Math.max(1, Math.round(a / tu)) * tu / a; for (let j = 0; j <= m; j++) arcs[j] *= k; } }
    const nor = (i, j) => { const a = G[i][j === 0 ? m - 1 : j - 1], b = G[i][j === m ? 1 : j + 1], c = o.closed ? G[(i - 1 + n - 1) % (n - 1)][j] : G[Math.max(i - 1, 0)][j], d = o.closed ? G[(i + 1) % (n - 1)][j] : G[Math.min(i + 1, n - 1)][j]; return V.norm(V.cross(V.sub(b, a), V.sub(d, c))); };
    const anchored = rings[0].a !== undefined;
    for (let i = 0; i < n; i++) {
      const r = rings[i]; if (i) s += r.ds ?? V.len(V.sub(r.c, rings[i - 1].c)); const sv = r.s ?? s;
      for (let j = 0; j <= m; j++) {
        let N = nor(i, j); if (o.flip) N = V.mul(N, -1); let T = r.T, u = arcs[j], v = sv;
        if (o.twist) { const k = 2 * Math.PI * sv / o.twist, rr = o.r; u = (ang[j] - k) / (2 * Math.PI) * tu; const B = V.cross(N, r.T); T = V.norm(V.mad(r.T, B, -2 * Math.PI * rr / o.twist * -1)); }     // fibres follow the strands
        const tn = o.tint ? o.tint(i, ang[j], j) : this.tint, ao = (r.ao ?? 1) * (o.shade ? o.shade(i, ang[j], j) : 1) * this.ao;
        if (o.cross) this.vert(sub(G[i][j], r), N, V.norm(V.cross(N, r.T)), v / tu + uo, u / tv + vo, tn, ao, r.a ?? 0, r.b ?? 0); else this.vert(sub(G[i][j], r), N, T, u / tu + (o.twist ? 0 : uo), v / tv + vo, tn, ao, r.a ?? 0, r.b ?? 0);
      }
      if (i) for (let j = 0; j < m; j++) { const a = base + (i - 1) * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; if (o.flip) { this.tri(a, c, b); this.tri(b, c, d); } else { this.tri(a, b, c); this.tri(b, d, c); } }
    }
    for (const e of [0, 1]) if (caps[e]) this.end(rings[e ? n - 1 : 0], G[e ? n - 1 : 0], e ? 1 : -1, o, uo, vo, m, ang);
    return G;
  }
  /** Sawn or hewn end: a worn bevel, then end grain. Growth rings come from the same photograph, wrapped round the heart. */
  end(r, ring, dir, o, uo, vo, m, ang) {
    const [tu, tv] = TILE[this.layer], c = r.c, T = V.mul(r.T, dir), rad = ring.reduce((a, p) => a + V.len(V.sub(p, c)), 0) / ring.length, bev = o.bevel ?? rad * .10, tint = o.endTint || this.tint, ao = (r.ao ?? 1) * this.ao, R = this.rnd, ecc = [(R() - .5) * rad * .5, (R() - .5) * rad * .5];
    const loops = [[0, 0], [bev, bev * .75], [bev * 1.6, bev * .98], [rad * .5, bev * 1.02], [rad * .97, bev * .95]], st = []; if (o.dome) loops.splice(0, 5, [0, 0], [rad * .25, o.dome * .55], [rad * .55, o.dome * .88], [rad * .985, o.dome]);
    for (let l = 0; l < loops.length; l++) {
      const [ins, up] = loops[l], row = [];
      for (let j = 0; j <= m; j++) { const p = ring[j === m ? 0 : j], d = V.sub(p, c), L = V.len(d) || 1e-6, k = Math.max(0, 1 - ins / rad), q = V.mad(V.mad(c, d, k), T, up + (l > 1 && !o.dome ? noise(d[0] * 160 * k, d[1] * 160 * k + d[2] * 90 * k, uo * 90) * bev * .12 : 0));
        const out = V.mul(d, 1 / L), w = o.dome ? [.85, .55, .25, 0][l] : l === 0 ? .8 : l === 1 ? .25 : 0, N = V.norm(V.add(V.mul(out, w), V.mul(T, 1 - w * .6))), tan = V.norm(V.cross(T, out)), th = ang[j], flat = !!o.angles, px = V.dot(d, r.X) * k, py = V.dot(d, r.Y) * k, ex = (flat ? 0 : L * k * Math.cos(th)) - ecc[0], ey = L * k * Math.sin(th) - ecc[1], rr = Math.hypot(ex, ey), eu = flat ? py * 1.15 + px * .22 : rr, ev = flat ? px * .30 : Math.atan2(ey, ex) * .012;
        row.push(this.vert(r.sub ? V.sub(q, r.sub) : q, N, flat ? r.X : tan, eu / tu + uo + .31, ev / tv + vo, l === 0 && !o.dome ? this.tint : tint, ao * (l > 0 ? 1 : .95), r.a ?? 0, r.b ?? 0)); }
      st.push(row); if (l) for (let j = 0; j < m; j++) { const a = st[l - 1][j], b = st[l - 1][j + 1], cc = row[j], d = row[j + 1]; if (dir > 0 !== !!o.flip) { this.tri(a, b, cc); this.tri(b, d, cc); } else { this.tri(a, cc, b); this.tri(b, cc, d); } }
    }
  }
  /** Rings along a polyline with a rotation-free frame. up: optional fixed direction for the section's Y axis. */
  frames(pts, up, closed) {
    const n = pts.length, out = []; let X = null;
    for (let i = 0; i < n; i++) {
      const a = closed ? pts[(i - 1 + n - 1) % (n - 1)] : pts[Math.max(i - 1, 0)], b = closed ? pts[(i + 1) % (n - 1)] : pts[Math.min(i + 1, n - 1)], T = V.norm(V.sub(b, a)); let Y;
      const u = typeof up === 'function' ? up(i, pts[i]) : up;
      if (u) { Y = V.norm(V.mad(u, T, -V.dot(u, T))); X = V.cross(Y, T); } else { if (!X) X = Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; X = V.norm(V.mad(X, T, -V.dot(X, T))); Y = V.cross(T, X); }
      out.push({ c: pts[i], X, Y, T });
    }
    return out;
  }
  sides(n) { return Math.max(3, Math.round(n * Math.sqrt(this.D))); }
  /** Hewn pole along pts. radius: number, table or function(t). */
  pole(pts, radius, o = {}) {
    const R = this.rnd, sd = Math.floor(R() * 1e4), step = (o.step ?? .055) / Math.sqrt(this.D), P = o.raw ? pts : resample(pts, step, 4), fr = this.frames(P), n = P.length, L = P.L ?? pts.L ?? 1, rad = typeof radius === 'function' ? radius : Array.isArray(radius) ? t => table(radius, t) : () => radius, m = this.sides(o.m ?? 14), rough = o.rough ?? 1;
    const facets = 5 + Math.floor(R() * 4), knots = Array.from({ length: o.knots ?? Math.round(L * 1.6) }, () => [R(), R() * 6.283, .10 + R() * .16]), jt = V.mul([1, 1, 1], 1);
    const sec = (i, th) => {
      const t = i / (n - 1), s = t * L, r = rad(t); let k = 1 + rough * (.045 * noise(s * 5, Math.cos(th) * 1.3 + 9, Math.sin(th) * 1.3 + sd) + .022 * noise(s * 26, Math.cos(th) * 2.6, Math.sin(th) * 2.6 + sd) + .016 * Math.cos(th * facets + noise(s * 3, sd) * 3));
      for (const q of knots) { const ds = (s - q[0] * L) / (r * 1.0), a = Math.atan2(Math.sin(th - q[1]), Math.cos(th - q[1])), d = ds * ds + a * a * 1.7; k += q[2] * rough * Math.exp(-d * 2.2); }
      if (o.blunt) k *= 1; return [Math.cos(th) * r * k + noise(s * 2.2, sd + 5) * r * .10 * rough, Math.sin(th) * r * k + noise(s * 2.2, sd + 55) * r * .10 * rough];
    };
    return this.loft(fr.map((f, i) => ({ ...f, ...(o.ring ? o.ring(i / (n - 1), i) : {}) })), sec, { m, cap: o.cap ?? [true, true], bevel: o.bevel, endTint: o.endTint, ...o.loft });
  }
  /** Plank or block from a to b (grain along it), width along `side`, worn and dented edges. */
  plank(a, b, side, w, h, o = {}) {
    const T = V.norm(V.sub(b, a)), L = V.len(V.sub(b, a)), X = V.norm(V.mad(side, T, -V.dot(side, T))), Y = V.cross(T, X), e = Math.min(o.edge ?? .006, Math.min(w, h) * .3), sd = this.rnd() * 1e3, fine = Math.sqrt(this.D), n = Math.max(3, Math.round(L / (.07 / fine)) + 1), nw = Math.max(1, Math.round(w / (.05 / fine))), nh = Math.max(1, Math.round(h / (.05 / fine))), pts = [], hw = w / 2, hh = h / 2, q = Math.max(2, Math.round(2 * fine));
    const corner = (cx, cy, a0) => { for (let k = 0; k <= q; k++) { const t = a0 + k / q * Math.PI / 2; pts.push([cx + Math.cos(t) * e, cy + Math.sin(t) * e, 1]); } }, side2 = (x0, y0, x1, y1, k) => { for (let i = 1; i < k; i++) pts.push([mix(x0, x1, i / k), mix(y0, y1, i / k), 0]); };
    corner(hw - e, -hh + e, -Math.PI / 2); side2(hw, -hh + e, hw, hh - e, nh); corner(hw - e, hh - e, 0); side2(hw - e, hh, -hw + e, hh, nw); corner(-hw + e, hh - e, Math.PI / 2); side2(-hw, hh - e, -hw, -hh + e, nh); corner(-hw + e, -hh + e, Math.PI); side2(-hw + e, -hh, hw - e, -hh, nw); pts.push(pts[0]);
    const zs = [0, e * .35, e, ...Array.from({ length: n - 2 }, (_, i) => L * (i + 1) / (n - 1)), L - e, L - e * .35, L], ins = [e, e * .3, 0, ...Array(n - 2).fill(0), 0, e * .3, e], rg = o.rough ?? 1, bow = o.bow ?? 0;
    const rings = zs.map(z => ({ c: V.mad(V.mad(a, T, z), Y, bow * Math.sin(Math.PI * z / L)), X, Y, T, ...(o.ring ? o.ring(z / L) : {}) }));
    const sec = (i, th, j) => { const p = pts[j], z = zs[i], dent = p[2] ? Math.max(0, noise(z * 22, p[0] * 9 + sd, p[1] * 9) - .25) * e * 1.5 * rg : 0, wv = rg * .0016 * noise(z * 6, p[0] * 12 + sd, p[1] * 12), f = (x, l) => { const s = Math.sign(x), v = Math.abs(x) - ins[i] - dent + wv; return s * Math.max(v, 0); }; return o.shape ? o.shape(z / L, f(p[0]), f(p[1]), p) : [f(p[0]), f(p[1])]; };
    return this.loft(rings, sec, { angles: pts.map((_, j) => j / (pts.length - 1) * Math.PI * 2), m: pts.length - 1, cap: [true, true], bevel: .0006, ...o.loft });
  }
  /** Forged flat band along pts: width along `across`, thickness along the path normal. */
  band(pts, across, w, t, o = {}) {
    const P = o.raw ? pts : resample(pts, (o.step ?? .02) / Math.sqrt(this.D), 3), n = P.length, sd = this.rnd() * 1e3, e = Math.min(t * .38, .003), fr = this.frames(P, null, o.closed).map((f, i) => { const A = typeof across === 'function' ? across(i / (n - 1), P[i]) : across, X = V.norm(V.mad(A, f.T, -V.dot(A, f.T))); return { ...f, X, Y: V.cross(f.T, X), ...(o.ring ? o.ring(i / (n - 1)) : {}) }; });
    const k = Math.max(1, Math.round((w / .02) * Math.sqrt(this.D) * .7)), S = [], hw = w / 2, hh = t / 2, c = (x, y, a0) => { for (let q = 0; q <= 2; q++) S.push([x + Math.cos(a0 + q * Math.PI / 4) * e, y + Math.sin(a0 + q * Math.PI / 4) * e]); }, l = (x0, y0, x1, y1, m) => { for (let q = 1; q < m; q++) S.push([mix(x0, x1, q / m), mix(y0, y1, q / m)]); };
    c(hw - e, -hh + e, -Math.PI / 2); c(hw - e, hh - e, 0); l(hw - e, hh, -hw + e, hh, k); c(-hw + e, hh - e, Math.PI / 2); c(-hw + e, -hh + e, Math.PI); l(-hw + e, -hh, hw - e, -hh, k); S.push(S[0]);
    const rough = o.rough ?? 1, L = P.L ?? 1, width = o.width || (() => 1);
    return this.loft(fr, (i, th, j) => { const s = i / (n - 1), p = S[j], z = s * L, b = rough * (.0010 * noise(z * 55, p[0] * 55 + sd, p[1] > 0 ? 3 : 9) + .0012 * noise(z * 14, p[0] * 20 + sd, 1)), edge = Math.abs(p[0]) > hw - e * 1.01 ? rough * .0014 * noise(z * 40, sd + (p[0] > 0 ? 7 : 1), 2) : 0; return [(p[0] + Math.sign(p[0]) * edge) * width(s), p[1] + b * (p[1] > 0 ? 1 : .4)]; }, { angles: S.map((_, j) => j / (S.length - 1) * 6.283185), m: S.length - 1, cap: o.closed ? [false, false] : [true, true], bevel: .0006, closed: o.closed, ...o.loft });
  }
  /** Turned part: profile [[distance along, radius], ...] on an axis from a towards b. */
  lathe(a, axis, prof, o = {}) {
    const T = V.norm(axis), f = this.frames([a, V.add(a, T)])[0], m = this.sides(o.m ?? 16), sq = o.sec || (() => 1);
    return this.loft(prof.map(p => ({ c: V.mad(a, T, p[0]), X: f.X, Y: f.Y, T, ds: undefined, ...(o.ring || {}) })), (i, th) => { const r = prof[i][1] * sq(i, th); return [Math.cos(th) * r, Math.sin(th) * r]; }, { m, cap: [true, true], bevel: o.bevel ?? .0008, ...o.loft });
  }
  /** Three-strand laid rope. */
  rope(pts, r, o = {}) {
    const pitch = o.pitch ?? r * 7.2, det = Math.sqrt(this.D), cine = this.D > 4, m = o.m ?? (cine ? (r > .0036 ? 26 : 18) : clamp(Math.round((r > .0045 ? 8 : 5.6) * det), 4, 10)), step = o.step ?? (cine ? Math.max(pitch / 16, .0016) : clamp(r * 2.7, .0070, .016) / det), P = o.raw ? pts : resample(pts, step, 3), fr = this.frames(P, null), n = P.length, L = P.L ?? 1, sd = this.rnd() * 99; let acc = 0; const S = P.map((p, i) => i ? (acc += V.len(V.sub(p, P[i - 1]))) : 0), lobes = cine ? .24 : 0;
    const save = this.layer; this.layer = LAYER.rope;
    const g = this.loft(fr.map((f, i) => ({ ...f, s: S[i], ...(o.ring ? o.ring(S[i] / acc, i) : {}) })), (i, th) => { const phi = th - 2 * Math.PI * S[i] / pitch, c = Math.abs(Math.cos(1.5 * phi)), k = (1 - lobes) + lobes * Math.pow(c, .62), t = S[i] / acc, fat = (o.taper ? o.taper(t) : 1) * (1 + .05 * noise(S[i] * 30, sd)); const rr = r * 1.06 * k * fat; return [Math.cos(th) * rr, Math.sin(th) * rr]; },
      { m, cap: o.cap ?? [true, true], bevel: r * .2, twist: pitch, r, shade: cine ? (i, th) => { const phi = th - 2 * Math.PI * S[i] / pitch; return .52 + .48 * Math.pow(Math.abs(Math.cos(1.5 * phi)), .5); } : null, tint: o.tintAt ? (i, th) => o.tintAt(S[i] / acc, th) : null, ...o.loft });
    if (cine && o.hairs !== 0 && !o.noHair) this.hairs(P, r, acc, o); this.layer = save; return g;
  }
  hairs(P, r, L, o) {                                                             // stray fibres for the close-up version
    const n = Math.round(L * (o.hairs ?? 420)), R = this.rnd; if (this.mode === MODE.rope) return;
    for (let k = 0; k < n; k++) { const i = 1 + Math.floor(R() * (P.length - 3)), T = V.norm(V.sub(P[i + 1], P[i - 1])), a = R() * 6.283, X = V.norm(V.cross(T, Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), Y = V.cross(T, X), d = V.add(V.mul(X, Math.cos(a)), V.mul(Y, Math.sin(a))), l = r * (.6 + R() * 1.5), p0 = V.mad(P[i], d, r * .85), b = V.add(V.mul(T, (R() - .5) * 1.8), V.mul(d, .35 + R() * .7)), p1 = V.mad(p0, b, l * .5), p2 = V.mad(V.mad(p1, b, l * .45), [R() - .5, R() - .5, R() - .5], l * .6);
      const ring = o.ring ? o.ring(i / (P.length - 1), i) : {}; this.strand([p0, p1, p2], r * .028, ring); }
  }
  strand(pts, r, ring = {}) { const f = this.frames(pts), n = pts.length; this.loft(f.map(x => ({ ...x, ...ring })), (i, th) => { const k = r * (1 - .7 * i / (n - 1)); return [Math.cos(th) * k, Math.sin(th) * k]; }, { m: 3, cap: [false, false] }); }
  /** Unlaid rope end: a small brush of fibres. */
  fray(p, dir, r, o = {}) {
    const R = this.rnd, k = Math.round((o.n ?? 9) * Math.sqrt(this.D) * (this.D > 4 ? 3 : 1)), save = this.layer; this.layer = LAYER.rope; const T = V.norm(dir), X = V.norm(V.cross(T, [.3, .8, .5])), Y = V.cross(T, X);
    for (let i = 0; i < k; i++) { const a = R() * 6.283, q = Math.sqrt(R()), d = V.add(V.mul(X, Math.cos(a) * q), V.mul(Y, Math.sin(a) * q)), l = (o.len ?? .03) * (.5 + .7 * R()), p0 = V.mad(p, d, r * .7), p1 = V.mad(V.mad(p0, T, l * .5), d, l * .18), p2 = V.mad(V.mad(V.mad(p1, T, l * .45), d, l * (.25 + .3 * R())), [R() - .5, R() - .7, R() - .5], l * .35); this.strand([p0, p1, p2], r * (this.D > 4 ? .10 : .22), o.ring || {}); }
    this.layer = save;
  }
  /** Rope wound round a bundle. circles(s): [[x, y, r], ...] in the plane of the axis frame at distance s; frame(s) -> {c, X, Y, T}. */
  lash(frame, circles, from, to, r, o = {}) {
    const turns = o.turns ?? Math.max(1, Math.round(Math.abs(to - from) / (r * 2.06))), N = Math.max(14, Math.round(30 * Math.sqrt(Math.min(this.D, 3)))), pts = [], R = this.rnd, ph = (o.phase ?? R()) * 6.283, sg = o.reverse ? -1 : 1, jit = Array.from({ length: turns + 2 }, () => (R() - .5) * r * .5);
    const add = (s, th, lift) => { const f = frame(s), d = [Math.cos(th), Math.sin(th)], cs = circles(s); let best = -1e9, B = cs[0]; for (const c of cs) { const h = c[0] * d[0] + c[1] * d[1] + c[2]; if (h > best) { best = h; B = c; } } const x = B[0] + d[0] * (B[2] + r * .9 + lift), y = B[1] + d[1] * (B[2] + r * .9 + lift); pts.push(V.mad(V.mad(f.c, f.X, x), f.Y, y)); };
    const tail = o.tail ?? .10, n = Math.round(turns * N);
    for (let i = 0; i <= n; i++) { const t = i / n, k = t * turns, j = Math.floor(k), s = mix(from, to, t) + mix(jit[j], jit[j + 1] ?? 0, k - j), up = o.over ? r * 1.7 * o.over(t) : 0; add(s, ph + sg * k * 6.283185, up + r * .10 * noise(k * 5, ph * 9)); }
    if (tail) { const f = frame(to), p = pts[pts.length - 1], q = pts[pts.length - 2], d = V.norm(V.sub(p, q)), g = o.down || [0, -1, 0]; let c = p, v = d; for (let i = 0; i < 7; i++) { v = V.norm(V.add(V.mad(v, g, .30), V.mul(f.T, .12 * (R() - .3)))); c = V.mad(c, v, tail / 7); pts.push(c); } }
    const P = pts; this.rope(P, r, { ...o.rope }); if (tail) { const a = P[P.length - 1], b = P[P.length - 2]; this.fray(a, V.sub(a, b), r, { len: r * 5, n: 10 }); } return P;
  }
  /** Overhand knot, compact. */
  knot(c, axis, r, o = {}) { const T = V.norm(axis), X = V.norm(V.cross(T, Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), Y = V.cross(T, X), n = Math.max(16, Math.round(26 * Math.sqrt(this.D))), k = r * 1.05, pts = []; for (let i = 0; i <= n; i++) { const t = i / n * 6.283185, a = k * (2 + Math.cos(3 * t)); pts.push(V.add(c, V.add(V.add(V.mul(X, a * .62 * Math.cos(2 * t)), V.mul(Y, a * .62 * Math.sin(2 * t))), V.mul(T, k * 1.1 * Math.sin(3 * t))))); } this.rope(pts, r, { cap: [false, false], ...o }); }
  /** Forged nail: domed square-ish head on a surface at p with normal n. */
  nail(p, n, r = .005, o = {}) { const save = this.layer; this.layer = o.layer ?? LAYER.iron; const a = this.rnd() * 6.28, sq = th => 1 / Math.pow(Math.pow(Math.abs(Math.cos(th + a)), 3.2) + Math.pow(Math.abs(Math.sin(th + a)), 3.2), 1 / 3.2) * .93; this.lathe(V.mad(p, n, -r * .3), n, [[0, r * .96], [r * .42, r], [r * .55, r * .93], [r * .78, r * .62], [r * .88, r * .25]], { m: 8, sec: (i, th) => mix(1, sq(th), .75), loft: { cap: [false, true], bevel: r * .05 } }); this.layer = save; }
  /** Pale-ended dowel through things, from p along axis. */
  dowel(p, axis, L, r, o = {}) { const T = V.norm(axis); this.pole([V.mad(p, T, -L / 2), p, V.mad(p, T, L / 2)], r, { rough: .35, knots: 0, m: 11, step: L / 4, bevel: r * .22, endTint: o.endTint ?? [2.0, 1.9, 1.85], ...o }); }
  /** Iron eye with shank, at p pointing along d; ring plane contains q. */
  eye(p, d, q, R = .012, r = .0028) { const save = this.layer; this.layer = LAYER.iron; const D3 = V.norm(d), Q = V.norm(V.mad(q, D3, -V.dot(q, D3))), c = V.mad(p, D3, R + .006), k = Math.max(9, Math.round(14 * Math.sqrt(this.D))), pts = Array.from({ length: k + 1 }, (_, i) => { const t = i / k * 5.9 - 1.57 + .19; return V.add(c, V.add(V.mul(D3, Math.sin(t) * R), V.mul(Q, Math.cos(t) * R))); }); pts.unshift(V.mad(p, D3, -.01)); this.pole(pts, r, { raw: true, rough: .5, knots: 0, m: 7 }); this.layer = save; }
  finish(THREE) {
    const g = new THREE.BufferGeometry(), n = this.nv, a = (A, k, norm) => new THREE.BufferAttribute(A.slice(0, n * k), k, norm);
    g.setAttribute('position', a(this.P, 3)); g.setAttribute('normal', a(this.N, 3, true)); g.setAttribute('aT', a(this.T, 4, false)); g.setAttribute('uv', a(this.U, 2)); g.setAttribute('aC', a(this.C, 4, true)); g.setAttribute('aA', a(this.A, 4)); g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, .3), 5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-4, -1, -2), new THREE.Vector3(4, 2, 3)); return g;
  }
}
