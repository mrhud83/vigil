// world/flora.js — procedural vegetation on a kit.js Builder. Pure JS, deterministic from seeds,
// runs in Node (bake) and in the browser (tools/floraview.html).
//
// Conventions (renderer contract):
//   * leaves / grass / litter are cards in GROUP.CUTOUT with FLAG.FOLIAGE (litter adds FLAG.NOCAST),
//     ONE quad per card (renderer draws cutouts double-sided), UVs into CUTOUT_ATLAS.
//   * the per-vertex `mat` byte of CUTOUT vertices is a WIND WEIGHT 0..255
//     (0 = rigid at the attachment, up to 255 at free tips; grass 0 at the root → ~200 at the tip).
//   * card normals are "puffy": blend of the card normal and the direction out of the local
//     cluster (canopy ellipsoid, ivy mat), so clumps shade as volumes; cards are wound so that their
//     front face looks out of the cluster.
//   * tint (≈1,1,1) carries per-card colour variation and a cheap canopy-depth darkening.
//   * woody parts are tubes in GROUP.OPAQUE with MAT.BARK (UVs in metres), moss blobs MAT.MOSS.
//   * every generator works in the Builder's current local space and restores b's state (push/pop).
// Per-call statistics accumulate in FLORA_STATS[name] = { calls, cards, quads, tris } (opaque tris).
import { GROUP, FLAG, rng, V } from './kit.js';
import { MAT } from './defs.js';
import { CUTOUT_ATLAS as ATLAS } from './cutout-layout.js';

const { add, sub, mul, cross, dot, len, norm } = V;
const TAU = Math.PI * 2, PI = Math.PI, UP = [0, 1, 0];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rr = (R, a, b) => a + (b - a) * R();
const gauss = (R) => (R() + R() + R() - 1.5) * 1.15;
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
const randDir = (R) => { const z = R() * 2 - 1, p = R() * TAU, s = Math.sqrt(1 - z * z); return [s * Math.cos(p), z, s * Math.sin(p)]; };
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };
const perp = (d) => norm(Math.abs(d[1]) < 0.9 ? cross(d, UP) : cross(d, [1, 0, 0]));
const variants = (prefix) => Object.keys(ATLAS).filter((k) => k.startsWith(prefix) && /^\d+$/.test(k.slice(prefix.length))).sort();
const VAR = {};
const names = (p) => VAR[p] || (VAR[p] = variants(p));
const toArr = (x, d) => (x == null ? d : Array.isArray(x) ? x : [x, x]);

export const FLORA_STATS = {};
let CUR = null;
function begin(b, name) { b.push(); CUR = { name, cards: 0, quads: 0, o0: b.groups[GROUP.OPAQUE].f.length }; }
function end(b) {
  const s = FLORA_STATS[CUR.name] || (FLORA_STATS[CUR.name] = { calls: 0, cards: 0, quads: 0, tris: 0 });
  s.calls++; s.cards += CUR.cards; s.quads += CUR.quads; s.tris += b.groups[GROUP.OPAQUE].f.length - CUR.o0;
  s.last = { cards: CUR.cards, quads: CUR.quads, tris: b.groups[GROUP.OPAQUE].f.length - CUR.o0 };
  b.pop(); CUR = null;
}
const leafState = (b, flags = FLAG.FOLIAGE) => { b.group(GROUP.CUTOUT).flags(flags).mat(0); };
const barkState = (b, tint = [1, 1, 1]) => { b.group(GROUP.OPAQUE).flags(0).mat(MAT.BARK).tint(...tint); };

// ---------------------------------------------------------------- low-level emission
// triangle with per-vertex wind byte (kit's tri() only has one mat per call)
function tri3(b, P, N, T, W) {
  const g = b.groups[b._group], ord = b._flip() ? [0, 2, 1] : [0, 1, 2], t = b._tint;
  for (const i of ord) { const p = b.xf(P[i]), n = b._nrm(N[i]); g.v.push(p[0], p[1], p[2], n[0], n[1], n[2], T[i][0], T[i][1], clamp(Math.round(W[i]), 0, 255), t[0], t[1], t[2]); }
  g.f.push(b._flags); g.t.push(b._tess); g.z.push(b._zone ?? 0); g.c.push(-1);
}
/**
 * card(b, name, base, axis, nHint, length, o)
 *   base: attachment point (bottom centre of the atlas region; top centre with o.hang)
 *   axis: direction base → tip; nHint: desired facing; length: metres along the axis.
 *   o.width   width in metres (default from the region aspect × o.wscale)
 *   o.segs    quads along the length (bending), o.bend radians total, o.bendTo vector the tip curls toward
 *   o.wind    [w0, w1] wind weight at base / tip
 *   o.puff    { c: centre | fn(p)→dir, k: 0..1 }  puffy normals; also flips the card to face out
 *   o.hang    region is top-anchored (roots, vines)
 */
function card(b, name, base, axis, nHint, length, o = {}) {
  const A = ATLAS[name]; if (!A) throw new Error('flora: no atlas region ' + name);
  let u = norm(axis), n = sub(nHint, mul(u, dot(nHint, u)));
  if (len(n) < 1e-4) n = perp(u); n = norm(n);
  const puff = o.puff, outAt = puff ? (typeof puff.c === 'function' ? (p) => puff.c(p) : (p) => norm(sub(p, puff.c))) : null;
  if (puff && dot(n, outAt(base)) < 0) n = mul(n, -1);
  const r = norm(cross(u, n)), hw = (o.width ?? length * (A.w / A.h) * (o.wscale ?? 1)) / 2;
  const segs = o.segs || 1, bend = o.bend || 0, sgn = o.bendTo ? (dot(o.bendTo, n) >= 0 ? 1 : -1) : 1;
  const [u0, v0, u1, v1] = A.uv, w = o.wind || [0, 160], k = puff ? puff.k ?? 0.6 : 0;
  const spine = [base], dirs = [u]; let p = base;
  for (let i = 1; i <= segs; i++) { const d = bend ? rot(u, r, sgn * bend * (i - 0.5) / segs) : u; p = add(p, mul(d, length / segs)); spine.push(p); dirs.push(bend ? rot(u, r, sgn * bend * i / segs) : u); }
  const ring = spine.map((sp, i) => {
    const cn = norm(cross(r, dirs[i])), t = i / segs, vv = o.hang ? lerp(v0, v1, t) : lerp(v1, v0, t), ww = lerp(w[0], w[1], t);
    const L = sub(sp, mul(r, hw)), R2 = add(sp, mul(r, hw));
    const nn = (q) => (k ? norm(add(mul(cn, 1 - k), mul(outAt(q), k))) : cn);
    return { L, R: R2, nL: nn(L), nR: nn(R2), v: vv, w: ww };
  });
  for (let i = 0; i < segs; i++) {
    const a = ring[i], c = ring[i + 1];
    // a.L, a.R, c.R, c.L  (CCW seen from the front: r × u = n)
    tri3(b, [a.L, a.R, c.R], [a.nL, a.nR, c.nR], [[u0, a.v], [u1, a.v], [u1, c.v]], [a.w, a.w, c.w]);
    tri3(b, [a.L, c.R, c.L], [a.nL, c.nR, c.nL], [[u0, a.v], [u1, c.v], [u0, c.v]], [a.w, c.w, c.w]);
  }
  if (CUR) { CUR.cards++; CUR.quads += segs; }
  return spine[spine.length - 1];
}
// thin tube along points with radius fn(t)
function tube(b, pts, rfn, segs) { if (pts.length >= 2) b.tube(pts, rfn, { segs }); }
// resample a polyline to roughly `step` spacing (keeps ends)
function resample(pts, step) {
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) { acc += len(sub(pts[i], pts[i - 1])); if (acc >= step) { out.push(pts[i]); acc = 0; } }
  if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
  return out;
}
const polyLen = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += len(sub(pts[i], pts[i - 1])); return s; };
function along(pts, t) { // point + tangent at normalised arc length t
  const L = polyLen(pts) * clamp(t, 0, 1); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const s = len(sub(pts[i], pts[i - 1])); if (acc + s >= L || i === pts.length - 1) { const k = s > 0 ? clamp((L - acc) / s, 0, 1) : 0; return [lerp3(pts[i - 1], pts[i], k), norm(sub(pts[i], pts[i - 1]))]; } acc += s; }
  return [pts[0], [0, 1, 0]];
}
const tintJ = (b, R, base = [1, 1, 1], j = 0.08, v = 1) => { const m = v * rr(R, 1 - j, 1 + j); b.tint(clamp(base[0] * m * rr(R, 0.96, 1.04), 0, 2), clamp(base[1] * m, 0, 2), clamp(base[2] * m * rr(R, 0.93, 1.05), 0, 2)); };

// =================================================================== IVY
// A surface maps (u, v, off) → { p, n, tu (direction of +v), tr (direction of +u) }; u ∈ [0, W], v ∈ [0, H].
export function wallSurface(origin, right, up, width, height) {
  const r = norm(right), u = norm(up), n = norm(cross(r, u));
  return { W: width, H: height, periodic: false, map: (a, v, off = 0) => ({ p: add(add(add(origin, mul(r, a)), mul(u, v)), mul(n, off)), n, tu: u, tr: r }) };
}
export function columnSurface(x, y, z, radius, height) {
  const C = TAU * radius;
  return { W: C, H: height, periodic: true, map: (a, v, off = 0) => { const t = a / radius, n = [Math.cos(t), 0, Math.sin(t)]; return { p: [x + n[0] * (radius + off), y + v, z + n[2] * (radius + off)], n, tu: UP, tr: [-Math.sin(t), 0, Math.cos(t)] }; } };
}
export function boxColumnSurface(x, y, z, sx, sz, height, cr = 0.04) {
  // perimeter of an sx × sz rectangle (rounded corners radius cr), counter-clockwise seen from above
  const hx = sx / 2 - cr, hz = sz / 2 - cr, segs = [];
  const E = (len0, f) => segs.push({ len: len0, f });
  E(2 * hx, (s) => ({ p: [x - hx + s, z + sz / 2], n: [0, 0, 1] }));
  E(cr * PI / 2, (s) => { const a = s / cr; return { p: [x + hx + Math.sin(a) * cr, z + hz + Math.cos(a) * cr], n: [Math.sin(a), 0, Math.cos(a)] }; });
  E(2 * hz, (s) => ({ p: [x + sx / 2, z + hz - s], n: [1, 0, 0] }));
  E(cr * PI / 2, (s) => { const a = s / cr; return { p: [x + hx + Math.cos(a) * cr, z - hz - Math.sin(a) * cr], n: [Math.cos(a), 0, -Math.sin(a)] }; });
  E(2 * hx, (s) => ({ p: [x + hx - s, z - sz / 2], n: [0, 0, -1] }));
  E(cr * PI / 2, (s) => { const a = s / cr; return { p: [x - hx - Math.sin(a) * cr, z - hz - Math.cos(a) * cr], n: [-Math.sin(a), 0, -Math.cos(a)] }; });
  E(2 * hz, (s) => ({ p: [x - sx / 2, z - hz + s], n: [-1, 0, 0] }));
  E(cr * PI / 2, (s) => { const a = s / cr; return { p: [x - hx - Math.cos(a) * cr, z + hz + Math.sin(a) * cr], n: [-Math.cos(a), 0, Math.sin(a)] }; });
  const W = segs.reduce((s, e) => s + e.len, 0);
  return { W, H: height, periodic: true, map: (a, v, off = 0) => {
    a = ((a % W) + W) % W; let k = 0; while (k < segs.length - 1 && a > segs[k].len) { a -= segs[k].len; k++; }
    const q = segs[k].f(Math.min(a, segs[k].len)), n = q.n, tr = [n[2], 0, -n[0]].map((c) => -c);
    return { p: [q.p[0] + n[0] * off, y + v, q.p[1] + n[2] * off], n, tu: UP, tr: norm([-n[2], 0, n[0]]) };
  } };
}

// ivy single leaves: 1-6 green (5,6 adult heart-shaped), 7 young, 8 yellowing (rare)
const ivySingle = (R, young) => { const k = R(); return young ? (k < 0.6 ? 'ivyleaf7' : 'ivyleaf' + (1 + Math.floor(R() * 4))) : k < 0.04 ? 'ivyleaf8' : 'ivyleaf' + (1 + Math.floor(R() * 6)); };
// 1-D value noise (ragged coverage limits)
function noise1(R, n = 16) { const L = Array.from({ length: n + 1 }, () => R()); return (t) => { const f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, s = k * k * (3 - 2 * k); return lerp(L[i], L[i + 1], s); }; }

/** grow ivy stems over a surface. returns [{ pts:[{u,v,th}], gen, free:bool (tip leaves the wall) }] */
function growStems(R, S, o) {
  const W = S.W, H = S.H, descend = o.mode === 'descend', ds = 0.05, cov = o.coverage ?? 0.8, dens = o.density ?? 1;
  const ragged = noise1(R, 12), cell = 0.1, gw = Math.ceil(W / cell) + 1, gh = Math.ceil(H / cell) + 1, occ = new Uint8Array(gw * gh);
  const limit = (u) => H * clamp(cov * (0.62 + 0.55 * ragged(u / W)), 0.05, 1);           // ivy reach at u
  const occAt = (u, v) => { u = S.periodic ? ((u % W) + W) % W : u; const i = Math.floor(u / cell), j = Math.floor((descend ? H - v : v) / cell); return i < 0 || j < 0 || i >= gw || j >= gh ? 255 : occ[j * gw + i]; };
  const mark = (u, v) => { u = S.periodic ? ((u % W) + W) % W : u; const i = Math.floor(u / cell), j = Math.floor((descend ? H - v : v) / cell); if (i >= 0 && j >= 0 && i < gw && j < gh && occ[j * gw + i] < 250) occ[j * gw + i]++; };
  let budget = Math.round((o.stemLength ?? W * H * cov * 4.5 * dens) / ds);
  const nRoots = o.roots ?? Math.max(1, Math.round(W * 0.9 * Math.sqrt(dens)));
  const queue = [], stems = [];
  for (let k = 0; k < nRoots; k++) { const u = o.starts ? o.starts[k % o.starts.length] : W * (k + 0.2 + 0.6 * R()) / nRoots; queue.push({ u, v: descend ? H : 0, th: gauss(R) * 0.25, gen: 0, max: 1e9 }); }
  const dirV = descend ? -1 : 1;
  while (queue.length && budget > 0) {
    const s = queue.shift(), pts = [{ u: s.u, v: s.v, th: s.th }];
    let { u, v, th } = s, steps = 0, free = false; const maxSteps = Math.min(s.max / ds, 4000);
    while (steps < maxSteps && budget-- > 0) {
      // look-ahead: prefer less crowded directions (ivy spreads to fill a wall)
      let best = th, bestC = 1e9;
      for (const dth of [-0.45, 0, 0.45]) { const t2 = th + dth, c = occAt(u + Math.sin(t2) * 0.15, v + dirV * Math.cos(t2) * 0.15) + Math.abs(dth) * 1.2 + R() * 1.5; if (c < bestC) { bestC = c; best = t2; } }
      th = lerp(th, best, 0.35) + gauss(R) * 0.16;
      th -= th * (s.gen === 0 ? 0.06 : 0.025);           // tropism: climb (or fall) along v
      th = clamp(th, -1.7, 1.7);
      u += Math.sin(th) * ds; v += dirV * Math.cos(th) * ds;
      if (!S.periodic && (u < 0.03 * W || u > 0.97 * W)) { th = -th * 0.8; u = clamp(u, 0.03 * W, 0.97 * W); }
      const lim = limit(u);
      if (descend ? H - v > lim : v > lim) { free = R() < 0.6; break; }
      if (v < 0.02 || v > H - 0.02) { if (!descend && v > H - 0.02) free = true; break; }
      if (occAt(u, v) >= 4 && steps > 3) break;
      mark(u, v); pts.push({ u, v, th }); steps++;
      // branching
      const pb = [0.1, 0.09, 0.06, 0][Math.min(3, s.gen)] * Math.sqrt(dens);
      if (R() < pb && steps > 4) queue.push({ u, v, th: th + (R() < 0.5 ? -1 : 1) * rr(R, 0.8, 1.4), gen: s.gen + 1, max: s.gen === 0 ? rr(R, 0.6, 2.5) : s.gen === 1 ? rr(R, 0.3, 1.4) : rr(R, 0.2, 0.7) });
    }
    if (pts.length > 2) stems.push({ pts, gen: s.gen, free });
  }
  return stems;
}

/**
 * ivy(b, o) — generic ivy on a surface (see wallSurface / columnSurface / boxColumnSurface)
 *   o.surface   surface object (required here; the convenience forms build it)
 *   o.mode      'climb' (from the bottom, default) | 'descend' (from the top edge down the face)
 *   o.seed, o.density (1), o.coverage (0.8 fraction of the height reached, ragged), o.leafSize (1 = ~7 cm leaves)
 *   o.roots     number of starting stems; o.starts [u...] their positions; o.stemLength total metres of stem
 *   o.maxCards  hard cap on leaf cards (default 900 × density); o.offset gap to the surface (0.01)
 *   o.tendrils  probability that a stem reaching the coverage limit grows a free tip (0.6 built in) / hanging tendrils for 'descend'
 *   o.stems     emit woody stem tubes (true)
 */
export function ivy(b, o) {
  if (!o.surface) { if (o.from || o.points) return ivyCascade(b, o); if (o.radius || o.sx) return ivyOnColumn(b, o); return ivyOnWall(b, o); }
  begin(b, o.statName || 'ivy');
  const R = rng((o.seed ?? 1) * 7919 + 13), S = o.surface, dens = o.density ?? 1, ls = o.leafSize ?? 1, off0 = o.offset ?? 0.01;
  const stems = growStems(R, S, o);
  // ---- woody stems
  if (o.stems !== false) {
    barkState(b, [0.85, 0.8, 0.75]);
    for (const st of stems) {
      if (st.gen > 1 && st.pts.length < 14) continue;
      const pts = [], n = st.pts.length, r0 = st.gen === 0 ? 0.011 : st.gen === 1 ? 0.006 : 0.0035, step = st.gen === 0 ? 3 : 4;
      for (let i = 0; i < n; i += step) { const q = st.pts[i], t = i / (n - 1); const lift = st.free ? Math.pow(smooth(0.85, 1, t), 1.5) * 0.12 : 0; pts.push(S.map(q.u, q.v, r0 + 0.002 + lift).p); }
      if ((n - 1) % step) { const q = st.pts[n - 1]; pts.push(S.map(q.u, q.v, r0 + 0.002 + (st.free ? 0.12 : 0)).p); }
      tube(b, pts, (t) => Math.max(0.0025, r0 * (1 - 0.7 * t)), st.gen === 0 ? 4 : 3);
    }
  }
  // ---- leaves
  leafState(b);
  const sprigs = names('ivysprig'), singles = names('ivyleaf'), tips = names('ivytip');
  const maxCards = o.maxCards ?? Math.round(950 * dens), cell = 0.085, occ = new Map();
  const sites = [];
  for (const st of stems) {
    const n = st.pts.length; let acc = R() * 0.1, side = R() < 0.5 ? 1 : -1;
    const total = (n - 1) * 0.05;
    for (let i = 1; i < n; i++) {
      acc += 0.05; const fromTip = total - i * 0.05, young = fromTip < 0.35;
      const spacing = (young ? 0.06 : 0.12) / Math.sqrt(dens);
      if (acc < spacing) continue; acc = 0; side = -side;
      sites.push({ st, i, young, fromTip, side, pri: young ? 1 + R() : R() * 1.5 });
    }
    // runner tip card
    if (n > 6) sites.push({ st, i: n - 1, tip: true, pri: 3 });
  }
  sites.sort((a, b2) => b2.pri - a.pri);
  let count = 0;
  const CC = 0.2, cov = new Map(), near = new Map(), ck = (u, v) => `${Math.floor((S.periodic ? ((u % S.W) + S.W) % S.W : u) / CC)},${Math.floor(v / CC)}`;
  for (const st of stems) for (let i = 0; i < st.pts.length; i += 2) { const q = st.pts[i]; for (let du = -2; du <= 2; du++) for (let dv = -2; dv <= 2; dv++) { if (du * du + dv * dv > 5) continue; const k = ck(q.u + du * CC, q.v + dv * CC); if (!near.has(k)) near.set(k, { q, st, i }); } }
  const fillCap = Math.round(maxCards * 0.3), mainCap = maxCards - fillCap;
  const cMat = (q, S2) => S2.map(q.u, q.v, -0.35).p;   // centre behind the surface → normals out of the ivy mat
  for (const s of sites) {
    if (count >= mainCap) break;
    const q = s.st.pts[s.i], key = `${Math.floor(q.u / cell)},${Math.floor(q.v / cell)}`, c = occ.get(key) || 0;
    if (!s.tip && c >= (s.young ? 3 : 2)) continue; occ.set(key, c + 1); { const k2 = ck(q.u, q.v); cov.set(k2, (cov.get(k2) || 0) + 1); }
    const t = s.i / (s.st.pts.length - 1), lift = s.st.free ? Math.pow(smooth(0.85, 1, t), 1.5) * 0.12 : 0;
    const M = S.map(q.u, q.v, off0 + lift + rr(R, 0, 0.025)), stemDir = norm(add(mul(M.tu, Math.cos(q.th) * (o.mode === 'descend' ? -1 : 1)), mul(M.tr, Math.sin(q.th))));
    const puff = { c: () => M.n, k: 0.45 };
    const shade = 0.82 + 0.3 * R();
    if (s.tip) {
      tintJ(b, R, [1, 1, 0.95], 0.06, 1.02);
      card(b, pick(R, tips), M.p, norm(add(stemDir, mul(M.n, rr(R, 0.2, 0.7)))), add(M.n, mul(randDir(R), 0.3)), ls * rr(R, 0.18, 0.28), { wind: [60, 230], puff, segs: 2, bend: rr(R, 0.2, 0.6), bendTo: mul(M.n, 1) });
    } else if (s.young || R() < 0.22) {
      // single leaf held out on its petiole; blades hang down / sideways, facing out and a bit up
      const inPlane = norm(add(mul(M.tu, -Math.cos(gauss(R) * 1.3)), mul(M.tr, Math.sin(gauss(R) * 1.3) + s.side * 0.4)));
      const axis = norm(add(inPlane, mul(M.n, rr(R, 0.25, 0.8))));
      const nh = norm(add(add(M.n, mul(M.tu, 0.35)), mul(randDir(R), 0.35)));
      const sz = ls * (s.young ? rr(R, 0.06, 0.09) : rr(R, 0.09, 0.14));
      tintJ(b, R, s.young ? [1.05, 1.08, 0.9] : [1, 1, 1], 0.08, shade);
      card(b, ivySingle(R, s.young), M.p, axis, nh, sz, { wind: [40, s.young ? 200 : 170], puff });
    } else {
      // sprig: a short side shoot with 5..8 leaves, tip lifted off the wall
      const ang = s.side * rr(R, 0.35, 1.2), inPlane = norm(add(mul(stemDir, Math.cos(ang)), mul(norm(cross(M.n, stemDir)), Math.sin(ang))));
      const axis = norm(add(inPlane, mul(M.n, rr(R, 0.12, 0.45))));
      const nh = norm(add(M.n, mul(randDir(R), 0.3)));
      tintJ(b, R, [1, 1, 1], 0.07, shade * lerp(0.85, 1, clamp(lift * 8 + 0.5, 0, 1)));
      card(b, pick(R, sprigs), M.p, axis, nh, ls * rr(R, 0.28, 0.42), { wind: [30, 150], puff });
    }
    count++;
  }
  // ---- fill pass: established ivy is a continuous mat — plug holes near stems with sprigs
  const holes = [...near.entries()].filter(([k]) => !cov.get(k)).sort((a, c) => (a[0] < c[0] ? -1 : 1));
  for (let i = holes.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [holes[i], holes[j]] = [holes[j], holes[i]]; }
  for (const [k, nb] of holes) {
    if (count >= maxCards) break;
    const [cu, cv] = k.split(',').map(Number), u = (cu + R()) * CC, v = (cv + R()) * CC;
    if (v < 0.03 || v > S.H - 0.03 || (!S.periodic && (u < 0.02 || u > S.W - 0.02))) continue;
    const M = S.map(u, v, off0 + rr(R, 0, 0.02)), dn = norm(add(mul(M.tu, -1), mul(M.tr, gauss(R) * 0.9)));
    const axis = norm(add(dn, mul(M.n, rr(R, 0.1, 0.35))));
    tintJ(b, R, [1, 1, 1], 0.07, rr(R, 0.78, 0.98));
    card(b, pick(R, sprigs), M.p, axis, norm(add(M.n, mul(randDir(R), 0.3))), ls * rr(R, 0.28, 0.4), { wind: [30, 150], puff: { c: () => M.n, k: 0.45 } });
    count++;
  }
  // ---- hanging tendrils for 'descend' (from the lowest free tips)
  if (o.mode === 'descend' && (o.tendrils ?? 0.5) > 0) {
    for (const st of stems) {
      if (!st.free || R() > (o.tendrils ?? 0.5) || count >= maxCards) continue;
      const q = st.pts[st.pts.length - 1], M = S.map(q.u, q.v, off0 + 0.02);
      tintJ(b, R, [1, 1, 1], 0.08);
      card(b, pick(R, names('vine')), M.p, [0, -1, 0], add(M.n, mul(randDir(R), 0.3)), rr(R, 0.6, 1.4) * ls, { hang: true, wind: [40, 255], segs: 3, bend: 0.25, bendTo: M.n, puff: { c: () => M.n, k: 0.3 } });
      count++;
    }
  }
  end(b);
}

/** ivyOnWall(b, { origin, right, up, width, height, seed, density, coverage, leafSize, mode, roots, starts, maxCards, offset })
 *  origin = bottom-left corner of the face; right/up span it; the ivy grows on the side cross(right, up) faces. */
export function ivyOnWall(b, o) {
  const S = wallSurface(o.origin, o.right || [1, 0, 0], o.up || [0, 1, 0], o.width, o.height);
  ivy(b, { ...o, surface: S, statName: 'ivyOnWall' });
}
/** ivyOnColumn(b, { x, y, z, radius | sx+sz (rectangular pier), height, seed, density, coverage, leafSize, ... }) */
export function ivyOnColumn(b, o) {
  const S = o.sx ? boxColumnSurface(o.x, o.y ?? 0, o.z, o.sx, o.sz ?? o.sx, o.height, o.corner ?? 0.04) : columnSurface(o.x, o.y ?? 0, o.z, o.radius, o.height);
  ivy(b, { roots: Math.max(2, Math.round(S.W * 0.9 * Math.sqrt(o.density ?? 1))), ...o, surface: S, statName: 'ivyOnColumn' });
}

/**
 * ivyCascade(b, o) — ivy pouring over an edge / out of an opening and hanging down.
 *   o.from      polyline of edge points [[x,y,z], ...] (≥ 2)
 *   o.out       horizontal direction away from the supporting mass (the side the ivy hangs on)
 *   o.length    [min, max] strand length in metres (or a number)
 *   o.seed, o.density (1), o.strandsPerM (5), o.leafSize (1)
 *   o.lip       depth (m) of the leafy mat lying on top behind the edge (0.6); 0 = none
 *   o.wall      true: strands lie against a vertical face below the edge (facing o.out); false: hang free
 *   o.sway      lateral wander amplitude (0.25)
 *   o.maxCards  cap (default 750 × density)
 */
export function ivyCascade(b, o) {
  begin(b, 'ivyCascade');
  const R = rng((o.seed ?? 1) * 104729 + 7), dens = o.density ?? 1, ls = o.leafSize ?? 1, pts0 = o.from || o.points;
  const out = norm([o.out[0], 0, o.out[2]]), Lr = toArr(o.length, [1.5, 4]), wall = !!o.wall, sway = o.sway ?? 0.25;
  const edgeLen = polyLen(pts0), nStr = Math.max(1, Math.round(edgeLen * (o.strandsPerM ?? 5) * dens));
  const maxCards = o.maxCards ?? Math.round(750 * dens);
  const sprigs = names('ivysprig'), singles = names('ivyleaf'), tips = names('ivytip');
  const strands = [];
  let bundle = null;
  for (let k = 0; k < nStr; k++) {
    if (!bundle || bundle.left-- <= 0) bundle = { s: (k + 0.5 + R() * 2) / nStr, left: Math.floor(rr(R, 1, 4)), L: lerp(Lr[0], Lr[1], Math.pow(R(), 1.4)) };
    const [P, T] = along(pts0, clamp(bundle.s + gauss(R) * 0.06 / edgeLen, 0, 1)), side = norm(cross(UP, out)), sAlong = dot(T, side) >= 0 ? T : mul(T, -1);
    const L = clamp(bundle.L * rr(R, 0.6, 1.1), Lr[0] * 0.5, Lr[1]), n = Math.max(4, Math.round(L / 0.08)), ph = R() * TAU, f = rr(R, 1.2, 2.6), drape = wall ? rr(R, 0.02, 0.05) : rr(R, 0.06, 0.22);
    const top = add(add(P, mul(out, rr(R, -0.03, 0.04))), [0, 0.015, 0]), pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, d = t * L;
      const o1 = wall ? drape + 0.02 * Math.sin(d * 3 + ph) : drape * smooth(0, 0.12, d) + 0.08 * Math.sin(d * 1.3 + ph) * t + 0.05 * t * t;
      const s1 = sway * Math.sin(d * f / L * PI + ph) * smooth(0, 0.5, d) * (wall ? 0.6 : 1);
      pts.push(add(add(add(top, mul(out, o1)), mul(sAlong, s1)), [0, -d * (1 - 0.06 * smooth(0, 0.2, d)), 0]));
    }
    strands.push({ pts, L });
  }
  // stems
  barkState(b, [0.85, 0.8, 0.75]);
  for (const s of strands) tube(b, resample(s.pts, 0.22), (t) => lerp(0.006, 0.0025, t), 3);
  // thick runners along the lip
  for (let k = 0; k < Math.max(1, Math.round(edgeLen / 2.5)); k++) {
    const rp = []; for (let i = 0; i <= 12; i++) { const [P] = along(pts0, clamp((k + i / 12) / Math.max(1, Math.round(edgeLen / 2.5)), 0, 1)); rp.push(add(add(P, mul(out, -rr(R, 0.05, 0.25))), [0, 0.012, 0])); }
    tube(b, rp, (t) => 0.012 + 0.004 * Math.sin(t * 9), 4);
  }
  leafState(b);
  let count = 0;
  const centreOf = (p) => (wall ? out : norm(add(mul(out, 0.6), [p[0] - p[0], 0, 0])));
  // ---- lip mat on top of the edge
  const lip = o.lip ?? 0.6;
  if (lip > 0) {
    const nLip = Math.round(edgeLen * lip * 26 * dens);
    for (let k = 0; k < nLip && count < maxCards; k++) {
      const [P, T] = along(pts0, R()), back = rr(R, 0, lip) * Math.pow(R(), 0.5);
      const base = add(add(P, mul(out, -back)), [0, rr(R, 0.005, 0.03), 0]);
      const ax = norm(add(add(mul(out, rr(R, 0.4, 1)), mul(T, gauss(R) * 0.8)), [0, rr(R, 0.05, 0.3), 0]));
      tintJ(b, R, [1, 1, 1], 0.08, lerp(0.8, 1.05, 1 - back / lip));
      const isSp = R() < 0.8;
      card(b, isSp ? pick(R, sprigs) : ivySingle(R, false), base, ax, add(UP, mul(randDir(R), 0.4)), ls * (isSp ? rr(R, 0.3, 0.44) : rr(R, 0.09, 0.13)), { wind: [20, 120], puff: { c: () => UP, k: 0.5 } });
      count++;
    }
  }
  // ---- leaves along the strands: dense at the top, thinning to bare tendril tips
  const per = strands.map((s) => ({ s, acc: R() * 0.1, side: R() < 0.5 ? 1 : -1 }));
  const sites = [];
  for (const q of per) {
    const n = q.s.pts.length;
    for (let i = 1; i < n; i++) {
      const d = i * q.s.L / (n - 1), t = d / q.s.L, spacing = (t < 0.35 ? 0.07 : t < 0.8 ? 0.11 : 0.08) / Math.sqrt(dens);
      q.acc += q.s.L / (n - 1); if (q.acc < spacing) continue; q.acc = 0; q.side = -q.side;
      sites.push({ q, i, t, pri: (1 - t) + R() * 0.6 + (t > 0.88 ? 1 : 0) });
    }
    sites.push({ q, i: n - 1, t: 1, tip: true, pri: 5 });
  }
  sites.sort((a, c) => c.pri - a.pri);
  for (const s of sites) {
    if (count >= maxCards) break;
    const pts = s.q.s.pts, p = pts[s.i], tdir = norm(sub(pts[s.i], pts[s.i - 1]));
    const face = wall ? out : norm(rot(out, UP, gauss(R) * 1.3));
    const puff = { c: () => (wall ? out : norm(add(out, mul(face, 0.5)))), k: 0.45 };
    if (s.tip) {
      tintJ(b, R, [1.02, 1.04, 0.92], 0.06);
      card(b, pick(R, tips), p, norm(add(tdir, mul(face, 0.3))), face, ls * rr(R, 0.18, 0.28), { wind: [180, 255], puff, segs: 2, bend: rr(R, 0.3, 0.8), bendTo: face });
    } else if (s.t > 0.75 || R() < 0.25) {
      const axis = norm(add(add(mul(tdir, rr(R, 0.3, 0.9)), mul(norm(cross(face, UP)), s.q.side * rr(R, 0.2, 0.9))), mul(face, rr(R, 0.2, 0.7))));
      tintJ(b, R, s.t > 0.75 ? [1.04, 1.06, 0.92] : [1, 1, 1], 0.08);
      card(b, ivySingle(R, s.t > 0.8), add(p, mul(face, 0.01)), axis, add(face, [0, 0.3, 0]), ls * (s.t > 0.8 ? rr(R, 0.06, 0.09) : rr(R, 0.09, 0.13)), { wind: [lerp(60, 200, s.t), lerp(140, 255, s.t)], puff });
    } else {
      // hanging sprig: tip pointing down-and-sideways, held a little off the strand
      const sideV = norm(cross(face, UP)), axis = norm(add(add([0, -1, 0], mul(sideV, s.q.side * rr(R, 0.3, 1.1))), mul(face, rr(R, 0.1, 0.5))));
      tintJ(b, R, [1, 1, 1], 0.07, lerp(0.85, 1.05, R()));
      card(b, pick(R, sprigs), add(p, mul(face, 0.012)), axis, add(face, mul(randDir(R), 0.35)), ls * rr(R, 0.3, 0.45) * lerp(1.1, 0.8, s.t), { wind: [lerp(40, 190, s.t), lerp(140, 255, s.t)], puff });
    }
    count++;
  }
  end(b);
}

// =================================================================== TREES
const SPECIES = {
  broadleaf: { crownBase: 0.36, leaders: [2, 3], leaderTilt: [0.25, 0.5], limbAngle: [0.6, 1.0], tropism: 0.16, gravity: 0.04, wander: 0.2, kids: [8, 5, 5], lenRatio: [0.6, 0.5, 0.55], spray: 'spraybeech', sprayLen: [0.3, 0.45], r0: 0.024, bark: [1, 1, 1], twigUp: 0.25, crownW: 0.42 },
  oak: { crownBase: 0.3, leaders: [3, 4], leaderTilt: [0.6, 1.0], limbAngle: [0.8, 1.25], tropism: 0.08, gravity: 0.045, wander: 0.36, kids: [6, 5, 4], lenRatio: [0.72, 0.55, 0.55], spray: 'sprayoak', sprayLen: [0.3, 0.45], r0: 0.03, bark: [0.85, 0.82, 0.8], twigUp: 0.2, crownW: 0.55 },
  birch: { crownBase: 0.22, leaders: [1, 1], leaderTilt: [0.03, 0.08], limbAngle: [0.7, 1.1], tropism: 0.08, gravity: 0.3, wander: 0.15, kids: [14, 5, 5], lenRatio: [0.4, 0.55, 0.6], spray: 'spraybirch', sprayLen: [0.28, 0.4], r0: 0.016, bark: [1.95, 1.9, 1.8], twigUp: -0.35, crownW: 0.26, excurrent: true },
};

/**
 * tree(b, o) — recursive tree: tapered curved trunk + limbs + branches as BARK tubes, canopy of leaf-spray cards.
 *   o.x, o.y, o.z    base (ground) position; o.height (10); o.seed
 *   o.species        'broadleaf' (beech/elm-like, default) | 'oak' (wide, crooked) | 'birch' (slender, pendulous, pale bark)
 *   o.leafDensity    (1) scales the number of spray cards; o.cards overrides the target count
 *   o.leafSize       (1) scales spray cards
 *   o.dead           bare tree: no sprays, bare-twig cards at branch tips, some broken limbs
 *   o.autumn         0..1 fraction of yellowing sprays
 *   o.lean           [x, z] trunk lean (fraction of height), o.crown (1) crown width multiplier
 *   o.yMin / o.yMax  clamp canopy cards vertically (e.g. stay below a roof line)
 *   o.segs           trunk tube segments (8); o.maxTris bark triangle budget (3900)
 * Typical: H=11 → ~2500 cards, ~3k–3.8k bark triangles.
 */
export function tree(b, o) {
  begin(b, o.statName || 'tree');
  const R = rng((o.seed ?? 1) * 2654435 + 101), sp = { ...SPECIES[o.species || 'broadleaf'] || SPECIES.broadleaf, ...(o.speciesParams || {}) };
  const H = o.height ?? 10, base = [o.x ?? 0, o.y ?? 0, o.z ?? 0], dead = !!o.dead, crownMul = o.crown ?? 1;
  const levels = o.levels ?? 3, lean = o.lean || [gauss(R) * 0.05, gauss(R) * 0.05];
  const r0 = (o.radius ?? sp.r0 * H) * rr(R, 0.9, 1.1);
  const segsT = o.segs ?? 8, segsL = [segsT, Math.max(4, segsT - 3), 3, 3];
  const twigs = [], limbs = [], jobs = [];   // tube jobs are emitted at the end, within the triangle budget
  barkState(b, sp.bark);
  // ---- branch recursion
  const grow = (level, P0, d0, L, rb, limbId, opts = {}) => {
    const nseg = Math.max(3, Math.round(L / [0.9, 0.6, 0.45, 0.25][level])), pts = [P0];
    let d = d0, p = P0;
    for (let i = 1; i <= nseg; i++) {
      const t = i / nseg;
      d = norm(add(add(d, mul(randDir(R), sp.wander * (level ? 1 : 0.4))), [0, sp.tropism * (1 - level * 0.25) - sp.gravity * level * t, 0]));
      if (level > 0 && opts.outward) d = norm(add(d, mul(opts.outward, 0.06)));
      if (p[1] < base[1] + 0.6 && d[1] < 0.1) d = norm([d[0], 0.15, d[2]]);
      p = add(p, mul(d, L / nseg)); pts.push(p);
    }
    const tipR = level === 0 ? 0.42 : 0.3, rf = (t) => Math.max(0.004, rb * lerp(1, tipR, t) * (level === 0 ? 1 + 0.55 * Math.exp(-t * nseg * 1.6) : 1));
    if (level <= 2 && rb > 0.007) jobs.push({ pts, rf, level, rb });
    if (level >= levels) { twigs.push({ pts, limbId, rb }); return; }
    twigs.push({ pts: pts.slice(Math.floor(pts.length * 0.65)), limbId, rb, end: true });   // branch ends carry leaves too
    // children (lateral branches); shorter toward the tip → ovate crowns
    const nk = Math.max(1, Math.round(sp.kids[level] * (opts.kidMul ?? 1) * clamp(L / (level === 0 ? H * 0.6 : level === 1 ? 3 : 1.4), 0.5, 1.6)));
    const tMin = opts.tMin ?? (level === 0 ? 0.3 : 0.2);
    let az = R() * TAU;
    for (let k = 0; k < nk; k++) {
      const t = lerp(tMin, 0.97, (k + R() * 0.8) / nk);
      if (dead && level >= 1 && R() < 0.25) continue;
      const f = t * nseg, i = Math.min(nseg - 1, Math.floor(f)), pc = lerp3(pts[i], pts[i + 1], f - i), pd = norm(sub(pts[i + 1], pts[i]));
      az += 2.39996 + gauss(R) * 0.3;
      const e1 = perp(pd), e2 = cross(pd, e1), radial = norm(add(mul(e1, Math.cos(az)), mul(e2, Math.sin(az))));
      const ang = rr(R, sp.limbAngle[0], sp.limbAngle[1]) * (level >= 1 ? 0.85 : 1);
      let cd = norm(add(mul(pd, Math.cos(ang)), mul(radial, Math.sin(ang))));
      const horiz = norm([radial[0], 0, radial[2]]);
      if (level === 0) cd = norm(add(cd, mul(horiz, 0.25 * crownMul)));
      let cl = L * sp.lenRatio[level] * lerp(1.15, 0.45, Math.pow(t, 1.3)) * rr(R, 0.8, 1.15) * (level === 0 ? crownMul : 1);
      if (dead && R() < 0.15) cl *= 0.35;
      const cr = Math.min(rf(t) * 0.82, rf(t) * rr(R, 0.5, 0.72));
      grow(level + 1, add(pc, mul(cd, -rf(t) * 0.3)), cd, cl, cr, level === 0 ? limbs.length + k : limbId, { outward: horiz });
    }
  };
  // ---- trunk + leaders
  const excurrent = !!sp.excurrent, hs = excurrent ? H * 0.97 : H * sp.crownBase * rr(R, 0.9, 1.15);
  const tp = [base]; const nT = Math.max(6, Math.round(hs / 0.6)), ph = R() * TAU;
  for (let i = 1; i <= nT; i++) { const t = i / nT; tp.push([base[0] + lean[0] * H * t * t + 0.06 * H * 0.02 * Math.sin(t * 5 + ph), base[1] + hs * t, base[2] + lean[1] * H * t * t + 0.06 * H * 0.02 * Math.cos(t * 4 + ph)]); }
  const trunkR = (t) => r0 * lerp(1, excurrent ? 0.12 : 0.72, t) * (1 + 0.6 * Math.exp(-t * hs * 3));
  tube(b, tp, trunkR, segsT);
  // root flare buttresses
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + R() * 0.8, dd = [Math.cos(a), 0, Math.sin(a)]; tube(b, [add(base, add(mul(dd, r0 * 0.5), [0, r0 * 1.4, 0])), add(base, add(mul(dd, r0 * 1.2), [0, r0 * 0.3, 0])), add(base, add(mul(dd, r0 * 2.0), [0, -0.05, 0]))], (t) => r0 * lerp(0.5, 0.18, t), 4); }
  const top = tp[tp.length - 1], topR = trunkR(1);
  if (excurrent) {
    // single stem: laterals straight off the trunk polyline
    const trunkPts = tp;
    let az = R() * TAU; const nk = Math.round(sp.kids[0] * clamp(H / 10, 0.6, 1.5));
    for (let k = 0; k < nk; k++) {
      const t = lerp(sp.crownBase / 0.97, 0.98, (k + R() * 0.7) / nk), f = t * nT, i = Math.min(nT - 1, Math.floor(f)), pc = lerp3(trunkPts[i], trunkPts[i + 1], f - i);
      az += 2.39996; const horiz = [Math.cos(az), 0, Math.sin(az)], ang = rr(R, sp.limbAngle[0], sp.limbAngle[1]);
      const cd = norm(add(mul(UP, Math.cos(ang)), mul(horiz, Math.sin(ang))));
      const cl = H * sp.crownW * 1.25 * lerp(1.1, 0.25, Math.pow((t - sp.crownBase) / (1 - sp.crownBase), 1.2)) * rr(R, 0.8, 1.2) * crownMul;
      limbs.push(k); grow(1, pc, cd, cl, Math.max(0.008, trunkR(t) * 0.45), k, { outward: horiz });
    }
  } else {
    const nl = Math.round(rr(R, sp.leaders[0], sp.leaders[1] + 0.99)), az0 = R() * TAU;
    for (let k = 0; k < nl; k++) {
      const az = az0 + k * TAU / nl + gauss(R) * 0.4, tilt = rr(R, sp.leaderTilt[0], sp.leaderTilt[1]) * crownMul, horiz = [Math.cos(az), 0, Math.sin(az)];
      const d = norm(add(mul(UP, Math.cos(tilt)), mul(horiz, Math.sin(tilt))));
      limbs.push(k); grow(0, add(top, [0, -topR * 0.4, 0]), d, (H - hs) * rr(R, 0.85, 1.0), topR * (nl > 1 ? 0.78 : 0.95), k, { tMin: 0.15, kidMul: 1 / Math.sqrt(nl) * 1.2 });
    }
    // a few low limbs on the trunk below the fork
    const nLow = Math.round(rr(R, 1, 3));
    for (let k = 0; k < nLow; k++) {
      const t = rr(R, 0.55, 0.95), f = t * nT, i = Math.min(nT - 1, Math.floor(f)), pc = lerp3(tp[i], tp[i + 1], f - i), az = R() * TAU, horiz = [Math.cos(az), 0, Math.sin(az)];
      const cd = norm(add(mul(UP, 0.55), mul(horiz, 0.85)));
      grow(1, pc, cd, H * sp.crownW * rr(R, 0.6, 0.9) * crownMul, trunkR(t) * 0.45, 100 + k, { outward: horiz });
    }
  }
  // ---- bark within budget: drop the thinnest level-2 branches first, then coarsen level-1 rings
  {
    const maxTris = o.maxTris ?? 3900, cost = (j) => (j.pts.length - 1) * segsL[j.level] * 2;
    let total = b.groups[GROUP.OPAQUE].f.length - CUR.o0 + jobs.reduce((a, j) => a + cost(j), 0);
    const thin = jobs.filter((j) => j.level === 2).sort((a, c2) => a.rb - c2.rb);
    for (const j of thin) { if (total <= maxTris) break; total -= cost(j); j.skip = true; }
    if (total > maxTris) segsL[1] = 4;
    for (const j of jobs) if (!j.skip) tube(b, j.pts, j.rf, segsL[j.level]);
  }
  // ---- canopy
  leafState(b);
  const all = twigs.flatMap((t) => t.pts);
  let c = [0, 0, 0]; for (const p of all) c = add(c, p); c = mul(c, 1 / Math.max(1, all.length));
  let ex = [0.3, 0.3, 0.3]; for (const p of all) for (let k = 0; k < 3; k++) ex[k] = Math.max(ex[k], Math.abs(p[k] - c[k]));
  ex = ex.map((e) => e * 1.05);
  const ell = (p) => norm([(p[0] - c[0]) / (ex[0] * ex[0]), (p[1] - c[1]) / (ex[1] * ex[1]), (p[2] - c[2]) / (ex[2] * ex[2])]);
  const depth = (p) => Math.hypot((p[0] - c[0]) / ex[0], (p[1] - c[1]) / ex[1], (p[2] - c[2]) / ex[2]);
  const limbTint = new Map(); const tintOf = (id) => { if (!limbTint.has(id)) limbTint.set(id, [rr(R, 0.92, 1.06), rr(R, 0.95, 1.07), rr(R, 0.85, 1.0)]); return limbTint.get(id); };
  if (dead) {
    const bare = names('bare');
    for (const tw of twigs) {
      const n = tw.pts.length, e = tw.pts[n - 1], d = norm(sub(e, tw.pts[Math.max(0, n - 3)]));
      for (let k = 0; k < (R() < 0.5 ? 3 : 2); k++) {
        b.tint(rr(R, 0.75, 0.9), rr(R, 0.72, 0.85), rr(R, 0.7, 0.8));
        const s = along(tw.pts, rr(R, 0.2, 0.7));
        card(b, pick(R, bare), k ? s[0] : tw.pts[0], k ? norm(add(s[1], mul(randDir(R), 0.6))) : d, randDir(R), polyLen(tw.pts) * rr(R, 0.8, 1.2) + 0.2, { wind: [70, 220], puff: { c, k: 0.3 } });
      }
    }
    end(b); return;
  }
  const target = o.cards ?? Math.round(2500 * (o.leafDensity ?? 1) * clamp(Math.pow(H / 11, 1.3), 0.2, 1.2));
  const sites = [];
  for (const tw of twigs) {
    const L = polyLen(tw.pts), n = Math.max(1, Math.round(L / 0.16));
    for (let k = 0; k < n; k++) sites.push({ tw, t: k === n - 1 ? 1 : 1 - 0.75 * Math.pow(R(), 1.6), tip: k === n - 1 });
  }
  // deterministic subsample / supersample to hit the target
  for (let i = sites.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [sites[i], sites[j]] = [sites[j], sites[i]]; }
  const chosen = []; for (let i = 0; i < target && sites.length; i++) chosen.push(i < sites.length ? sites[i] : { ...sites[i % sites.length], t: R(), tip: false });
  const yMin = o.yMin ?? base[1] + (excurrent ? H * sp.crownBase * 0.8 : hs * 0.75);
  const sprays = names(sp.spray), autumn = o.autumn ?? 0, sl = sp.sprayLen, ls = o.leafSize ?? 1, sScale = clamp(Math.sqrt(H / 6), 0.7, 1.6);
  for (const s of chosen) {
    const [p0, td] = along(s.tw.pts, s.t), p = s.tip ? p0 : add(p0, mul(randDir(R), 0.22 * sScale * R()));   // leafy clumps around twig ends
    if (p[1] < yMin) continue; if (o.yMax != null && p[1] > o.yMax) continue;
    const outw = ell(p), dn = clamp(depth(p), 0, 1.3);
    const axis = s.tip ? norm(add(td, mul(randDir(R), 0.25))) : norm(add(add(mul(td, 0.55), mul(randDir(R), 0.75)), [0, sp.twigUp, 0]));
    const nh = norm(add(add(mul(UP, 0.6), mul(outw, 0.8)), mul(randDir(R), 0.7)));
    const ao = lerp(0.58, 1.08, smooth(0.25, 1.0, dn)) * (p[1] < c[1] - ex[1] * 0.5 ? 0.88 : 1);
    const isAut = R() < autumn, lt = tintOf(s.tw.limbId);
    tintJ(b, R, isAut ? [1.1, 1.0, 0.75] : lt, 0.07, ao);
    const w0 = clamp(50 + 120 * smooth(0.3, 1.1, dn), 0, 200);
    card(b, isAut ? pick(R, names('sprayautumn')) : pick(R, sprays), p, axis, nh, ls * sScale * rr(R, sl[0], sl[1]), { wind: [w0, Math.min(255, w0 + 90)], puff: { c: (q) => ell(q), k: 0.6 } });
  }
  end(b);
}
/** deadTree(b, o) = tree(b, { ...o, dead: true }) */
export function deadTree(b, o) { tree(b, { ...o, dead: true, statName: 'deadTree' }); }

/** sapling(b, { x, y, z, height (2.2), seed, species, leafDensity, leafSize, dead }) — thin single stem, 2 branch levels, ~150–350 cards */
export function sapling(b, o) {
  const H = o.height ?? 2.2;
  tree(b, { cards: Math.round(260 * (o.leafDensity ?? 1) * clamp(H / 2.2, 0.5, 1.8)), radius: 0.012 * H + 0.008, levels: 2, segs: 5, leafSize: 0.85, ...o, height: H, statName: 'sapling',
    speciesParams: { crownBase: 0.3, leaders: [1, 2], kids: [6, 5, 4], lenRatio: [0.6, 0.55, 0.5], crownW: 0.3, ...(o.speciesParams || {}) } });
}

/**
 * shrub(b, { x, y, z, height (1.4), radius (1), seed, stems (5..8), leafDensity, leafSize, species, dead })
 * multi-stemmed bush: woody stems fan out of the ground, dense spray cards. ~400–700 cards.
 */
export function shrub(b, o) {
  begin(b, 'shrub');
  const R = rng((o.seed ?? 1) * 7331 + 3), H = o.height ?? 1.4, rad = o.radius ?? 1, base = [o.x ?? 0, o.y ?? 0, o.z ?? 0];
  const sp = SPECIES[o.species || 'broadleaf'] || SPECIES.broadleaf, ns = o.stems ?? Math.round(rr(R, 5, 8)), twigs = [];
  barkState(b, sp.bark);
  for (let k = 0; k < ns; k++) {
    const az = k * TAU / ns + gauss(R) * 0.4, tilt = rr(R, 0.25, 0.75), d0 = norm([Math.cos(az) * Math.sin(tilt) * rad, Math.cos(tilt) * H * 0.8, Math.sin(az) * Math.sin(tilt) * rad]);
    const L = Math.hypot(H, rad * 0.8) * rr(R, 0.75, 1.05), pts = [add(base, [Math.cos(az) * 0.05, 0, Math.sin(az) * 0.05])];
    let d = d0; for (let i = 1; i <= 5; i++) { d = norm(add(add(d, mul(randDir(R), 0.15)), [0, -0.05 * i / 5, 0])); pts.push(add(pts[i - 1], mul(d, L / 5))); }
    tube(b, pts, (t) => lerp(0.018, 0.006, t), 4);
    twigs.push({ pts, limbId: k });
    for (let j = 0; j < 3; j++) { const [p, td] = along(pts, rr(R, 0.3, 0.9)), cd = norm(add(add(td, mul(randDir(R), 0.9)), [0, 0.2, 0])), q = [p]; for (let i = 1; i <= 3; i++) q.push(add(q[i - 1], mul(norm(add(cd, mul(randDir(R), 0.2))), L * 0.15))); tube(b, q, (t) => lerp(0.007, 0.004, t), 3); twigs.push({ pts: q, limbId: k }); }
  }
  leafState(b);
  const all = twigs.flatMap((t) => t.pts); let c = [0, 0, 0]; for (const p of all) c = add(c, p); c = mul(c, 1 / all.length); c[1] = Math.max(c[1], base[1] + H * 0.35);
  const ex = [rad, H * 0.55, rad];
  const ell = (p) => norm([(p[0] - c[0]) / ex[0], (p[1] - c[1]) / ex[1], (p[2] - c[2]) / ex[2]]);
  const target = o.dead ? 0 : Math.round((o.cards ?? 520) * (o.leafDensity ?? 1));
  for (let i = 0; i < target; i++) {
    const tw = twigs[Math.floor(R() * twigs.length)], [p0, td] = along(tw.pts, Math.pow(R(), 0.6) * 0.9 + 0.1), p = add(p0, mul(randDir(R), 0.08));
    const dn = Math.hypot((p[0] - c[0]) / ex[0], (p[1] - c[1]) / ex[1], (p[2] - c[2]) / ex[2]);
    tintJ(b, R, [1, 1, 1], 0.08, lerp(0.6, 1.06, smooth(0.2, 1, dn)));
    card(b, pick(R, names(sp.spray)), p, norm(add(add(mul(td, 0.5), mul(randDir(R), 0.8)), [0, 0.25, 0])), norm(add(add(UP, ell(p)), mul(randDir(R), 0.6))), (o.leafSize ?? 1) * rr(R, 0.22, 0.34), { wind: [40, 200], puff: { c: (q) => ell(q), k: 0.6 } });
  }
  if (o.dead) for (const tw of twigs) { b.tint(0.8, 0.78, 0.75); card(b, pick(R, names('bare')), tw.pts[tw.pts.length - 2], norm(sub(tw.pts[tw.pts.length - 1], tw.pts[tw.pts.length - 2])), randDir(R), rr(R, 0.4, 0.7), { wind: [60, 200] }); }
  end(b);
}

// =================================================================== GROUND COVER
// region helpers: { centre:[x,y,z], radius } or { x0, z0, x1, z1 } ; height y or yFn(x, z); mask(x, z) → 0..1
function regionSampler(o, R) {
  if (o.centre) { const [cx, cy, cz] = o.centre, rad = o.radius ?? 1; return { area: PI * rad * rad, y0: cy, sample: () => { const a = R() * TAU, d = Math.sqrt(R()) * rad; return { x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, edge: d / rad }; } }; }
  const { x0, z0, x1, z1 } = o; return { area: Math.abs((x1 - x0) * (z1 - z0)), y0: o.y ?? 0, sample: () => { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); return { x, z, edge: Math.max(Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2)), Math.abs((z - (z0 + z1) / 2) / ((z1 - z0) / 2))) }; } };
}
const groundY = (o, reg, x, z) => (typeof o.yFn === 'function' ? o.yFn(x, z) : typeof o.y === 'function' ? o.y(x, z) : o.y ?? reg.y0);
// clumped placement: a few seeds, children around them
function clumped(R, reg, n, o) {
  const out = [], clump = o.clumpiness ?? 0.6, seeds = Array.from({ length: Math.max(1, Math.round(n / 9)) }, () => reg.sample());
  let tries = 0;
  while (out.length < n && tries++ < n * 6) {
    let s;
    if (R() < clump) { const c = pick(R, seeds); s = { x: c.x + gauss(R) * (o.clumpR ?? 0.25), z: c.z + gauss(R) * (o.clumpR ?? 0.25), edge: c.edge }; }
    else s = reg.sample();
    if (o.centre && Math.hypot(s.x - o.centre[0], s.z - o.centre[2]) > (o.radius ?? 1)) continue;
    if (o.x0 != null && (s.x < Math.min(o.x0, o.x1) || s.x > Math.max(o.x0, o.x1) || s.z < Math.min(o.z0, o.z1) || s.z > Math.max(o.z0, o.z1))) continue;
    if (o.mask && R() > o.mask(s.x, s.z)) continue;
    out.push(s);
  }
  return out;
}
function tuftCards(b, R, name, x, y, z, h, nCards, o = {}) {
  const th = R() * PI, lean = [gauss(R) * (o.lean ?? 0.18), 1, gauss(R) * (o.lean ?? 0.18)];
  for (let k = 0; k < nCards; k++) {
    const a = th + k * PI / nCards + rr(R, -0.35, 0.35), n = [Math.cos(a), 0, Math.sin(a)];
    card(b, name, [x, y - 0.015, z], norm(add(lean, mul(n, gauss(R) * 0.15))), n, h, { segs: o.segs ?? 2, bend: o.bend ?? rr(R, 0.1, 0.35), bendTo: n, wind: [0, o.windTip ?? 200], puff: { c: () => norm(add(mul(n, 0.4), UP)), k: 0.35 } });
  }
}
/**
 * grassPatch(b, { centre+radius | x0,z0,x1,z1, y | yFn, density (1), seed, heightRange [0.22,0.55], dry (0.15), mask, clumpiness })
 * tufts of 2 crossed bent cards + loose single blades. ~14 tufts/m² × density → ≈ 60 quads/m².
 */
export function grassPatch(b, o) {
  begin(b, 'grassPatch'); leafState(b);
  const R = rng((o.seed ?? 1) * 4099 + 17), reg = regionSampler(o, R), dens = o.density ?? 1, hr = toArr(o.heightRange, [0.22, 0.55]), dry = o.dry ?? 0.15;
  const grass = names('grass'), blades = names('blade'), n = Math.round(reg.area * 14 * dens);
  for (const s of clumped(R, reg, n, o)) {
    const y = groundY(o, reg, s.x, s.z), fall = o.centre ? 1 - 0.55 * smooth(0.5, 1, s.edge) : 1, h = lerp(hr[0], hr[1], R()) * fall;
    const isDry = R() < dry, name = isDry ? (R() < 0.6 ? 'grass3' : 'grass2') : pick(R, ['grass1', 'grass1', 'grass2', 'grass4']).replace(/\d$/, (d) => (grass.includes('grass' + d) ? d : '1'));
    tintJ(b, R, isDry ? [1.05, 1.0, 0.85] : [1, 1.02, 0.95], 0.1);
    tuftCards(b, R, name, s.x, y, s.z, h, 2);
    if (R() < 0.45) { const a = R() * TAU, nn = [Math.cos(a), 0, Math.sin(a)]; tintJ(b, R, [1, 1, 1], 0.1); card(b, pick(R, blades), [s.x + gauss(R) * 0.05, y - 0.01, s.z + gauss(R) * 0.05], norm([gauss(R) * 0.3, 1, gauss(R) * 0.3]), nn, h * rr(R, 0.9, 1.4), { width: rr(R, 0.012, 0.02) * 3, segs: 3, bend: rr(R, 0.6, 1.4), bendTo: nn, wind: [0, 210] }); }
  }
  end(b);
}
/**
 * weeds(b, { centre+radius | x0..z1, y | yFn, density (1), seed, mask, height (1) })
 * mixed ruderal weeds: broad-leaf rosettes (dock/plantain), seed stalks, tufts, a few blades. ~25 cards/m² × density.
 */
export function weeds(b, o) {
  begin(b, 'weeds'); leafState(b);
  const R = rng((o.seed ?? 1) * 6007 + 29), reg = regionSampler(o, R), dens = o.density ?? 1, hs = o.height ?? 1;
  const n = Math.max(1, Math.round(reg.area * 3.2 * dens));
  for (const s of clumped(R, reg, n, { clumpR: 0.35, ...o })) {
    const y = groundY(o, reg, s.x, s.z), kind = R();
    if (kind < 0.4) { // rosette of broad leaves arching out
      const nl = Math.round(rr(R, 5, 8)), a0 = R() * TAU, sz = rr(R, 0.16, 0.32) * hs;
      for (let k = 0; k < nl; k++) {
        const a = a0 + k * TAU / nl + gauss(R) * 0.2, h = [Math.cos(a), 0, Math.sin(a)], el = rr(R, 0.35, 0.9);
        tintJ(b, R, [1, 1, 1], 0.1);
        card(b, pick(R, names('weedleaf')), [s.x, y + 0.005, s.z], norm(add(mul(h, Math.cos(el)), [0, Math.sin(el), 0])), norm(add(UP, mul(h, -0.3))), sz, { segs: 2, bend: rr(R, 0.3, 0.7), bendTo: [0, -1, 0], wind: [0, 140], puff: { c: () => UP, k: 0.4 } });
      }
      if (R() < 0.6) { tintJ(b, R, [1, 1, 1], 0.1); tuftCards(b, R, pick(R, names('seedhead')), s.x, y, s.z, rr(R, 0.45, 0.9) * hs, 2, { bend: 0.15, windTip: 230 }); }
    } else if (kind < 0.7) {
      tintJ(b, R, [1, 1, 0.95], 0.1); tuftCards(b, R, pick(R, ['weed1', 'weed2', 'weed3']), s.x, y, s.z, rr(R, 0.3, 0.6) * hs, 2);
    } else if (kind < 0.85) {
      tintJ(b, R, [1.05, 1, 0.85], 0.1); tuftCards(b, R, pick(R, names('seedhead')), s.x, y, s.z, rr(R, 0.5, 1.0) * hs, 2, { bend: 0.2, windTip: 240 });
      tuftCards(b, R, 'grass4', s.x, y, s.z, rr(R, 0.25, 0.4) * hs, 2);
    } else { tintJ(b, R, [1, 1, 1], 0.1); tuftCards(b, R, pick(R, names('grass')), s.x, y, s.z, rr(R, 0.25, 0.5) * hs, 2); }
  }
  end(b);
}
/** fern(b, { x, y, z, seed, size (1), fronds [7, 12] }) — arching bent fronds radiating from a crown. ~8–12 cards × 4 quads. */
export function fern(b, o) {
  begin(b, 'fern'); leafState(b);
  const R = rng((o.seed ?? 1) * 9001 + 5), size = o.size ?? 1, nf = Math.round(rr(R, ...toArr(o.fronds, [7, 12]))), base = [o.x ?? 0, o.y ?? 0, o.z ?? 0], a0 = R() * TAU;
  for (let k = 0; k < nf; k++) {
    const a = a0 + k * TAU / nf + gauss(R) * 0.25, h = [Math.cos(a), 0, Math.sin(a)], el = rr(R, 0.55, 1.15), old = R() < 0.15;
    const axis = norm(add(mul(h, Math.cos(el)), [0, Math.sin(el), 0])), side = norm(cross(UP, h)), nrm = norm(cross(side, axis));
    tintJ(b, R, old ? [1.15, 1.0, 0.65] : [1, 1, 1], 0.08);
    card(b, old ? 'frond3' : pick(R, ['frond1', 'frond2']), add(base, mul(h, 0.04)), axis, nrm, size * rr(R, 0.55, 0.95), { segs: 4, bend: rr(R, 0.5, 1.1), bendTo: [0, -1, 0], wind: [0, 220], puff: { c: () => UP, k: 0.3 } });
  }
  end(b);
}
/**
 * hangingVines(b, { from: [[x,y,z],...] (polyline or points), length [min,max], count | perM (3), seed, face (dir the strands face), kind 'vine'|'roots' })
 * top-anchored strand strips (chained when longer than ~1.4 m), swaying, wind 0 at the anchor → 255 at the end.
 */
export function hangingVines(b, o) {
  begin(b, o.statName || 'hangingVines'); leafState(b);
  const R = rng((o.seed ?? 1) * 3301 + 11), pts0 = o.from, Lr = toArr(o.length, [1, 3]), kind = o.kind || 'vine';
  const n = o.count ?? Math.max(1, Math.round(polyLen(pts0.length > 1 ? pts0 : [pts0[0], pts0[0]]) * (o.perM ?? 3)));
  for (let k = 0; k < n; k++) {
    const P = pts0.length > 1 ? along(pts0, (k + R()) / n)[0] : pts0[0], L = lerp(Lr[0], Lr[1], R()), face = o.face ? norm(rot(o.face, UP, gauss(R) * 0.6)) : [Math.cos(R() * TAU), 0, Math.sin(R() * TAU)];
    const pieces = Math.max(1, Math.ceil(L / (kind === 'roots' ? 1.6 : 1.4))), pl = L / pieces;
    let p = P, wb = 0;
    tintJ(b, R, [1, 1, 1], 0.1);
    for (let i = 0; i < pieces; i++) {
      const ax = norm([gauss(R) * 0.12, -1, gauss(R) * 0.12]), w1 = Math.min(255, wb + 255 / pieces);
      p = card(b, pick(R, ATLAS[kind] ? [kind] : names(kind)), p, ax, face, pl * 1.02, { hang: true, segs: 3, bend: rr(R, -0.15, 0.15), bendTo: face, wind: [wb, w1], puff: { c: () => face, k: 0.25 } });
      p = add(p, [0, pl * 0.02, 0]); wb = w1;
    }
  }
  end(b);
}
/** hangingRoots(b, o) = hangingVines with the 'roots' strands */
export function hangingRoots(b, o) { hangingVines(b, { ...o, kind: 'roots', statName: 'hangingRoots' }); }

/**
 * leafLitter(b, { x0, z0, x1, z1 | centre+radius, y | yFn(x,z), density (1), seed, mask(x,z)→0..1, twigs (0.05), clusters (0.06), size (1) })
 * flat, slightly tilted single dead leaves (some cupped), fallen twigs and a few multi-leaf scatter cards.
 * FLAG.NOCAST | FLAG.FOLIAGE. ~55 cards/m² × density.
 */
export function leafLitter(b, o) {
  begin(b, 'leafLitter'); leafState(b, FLAG.NOCAST | FLAG.FOLIAGE);
  const R = rng((o.seed ?? 1) * 1597 + 31), reg = regionSampler(o, R), dens = o.density ?? 1, sz = o.size ?? 1;
  const n = Math.round(reg.area * 55 * dens), leaves = names('deadleaf'), twigs = names('twig');
  for (const s of clumped(R, reg, n, { clumpiness: 0.45, clumpR: 0.3, ...o })) {
    const y = groundY(o, reg, s.x, s.z), k = R();
    const tilt = rr(R, 0, 0.35), az = R() * TAU, nrm = norm([Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az)]);
    const dir = norm(cross(nrm, [Math.cos(R() * TAU), 0, Math.sin(R() * TAU)]));
    const damp = rr(R, 0.75, 1.12);
    if (k < (o.twigs ?? 0.05)) {
      // twig regions are horizontal: the card axis runs across the twig
      const L = rr(R, 0.15, 0.5) * sz, ax = norm(cross(nrm, dir)), hh = L * 128 / 512; b.tint(damp, damp * 0.97, damp * 0.92);
      card(b, pick(R, twigs), [s.x - ax[0] * hh / 2, y + 0.008, s.z - ax[2] * hh / 2], ax, nrm, hh, { width: L, wind: [0, 0] });
    } else if (k < (o.twigs ?? 0.05) + (o.clusters ?? 0.06)) {
      const L = rr(R, 0.35, 0.6) * sz; b.tint(damp, damp, damp * 0.95);
      card(b, pick(R, ['litter1', 'litter2']), [s.x - dir[0] * L / 2, y + 0.006, s.z - dir[2] * L / 2], dir, UP, L, { wind: [0, 0] });
    } else {
      const L = rr(R, 0.07, 0.15) * sz, cup = R() < 0.3;
      b.tint(damp * rr(R, 0.92, 1.08), damp, damp * rr(R, 0.85, 1));
      const lift = Math.sin(tilt) * L * 0.5 + 0.004;
      card(b, pick(R, leaves), [s.x - dir[0] * L / 2, y + lift, s.z - dir[2] * L / 2], dir, nrm, L, cup ? { segs: 2, bend: rr(R, 0.4, 0.9), bendTo: nrm, wind: [0, 25] } : { wind: [0, 20] });
    }
  }
  end(b);
}
/**
 * mossClumps(b, { x0..z1 | centre+radius, y | yFn, density (1), seed, mask, size (1) })
 * low lumpy MAT.MOSS cushions (opaque, ~30 tris each) fringed with edge-on moss-tuft cards.
 */
export function mossClumps(b, o) {
  begin(b, 'mossClumps');
  const R = rng((o.seed ?? 1) * 7717 + 41), reg = regionSampler(o, R), dens = o.density ?? 1, sz = o.size ?? 1, n = Math.max(1, Math.round(reg.area * 9 * dens));
  const pts = clumped(R, reg, n, { clumpiness: 0.7, clumpR: 0.12, ...o });
  b.group(GROUP.OPAQUE).flags(0).mat(MAT.MOSS);
  for (const s of pts) { const y = groundY(o, reg, s.x, s.z), rx = rr(R, 0.05, 0.16) * sz, rz = rx * rr(R, 0.6, 1.3), ry = rr(R, 0.025, 0.055) * sz; b.tint(rr(R, 0.85, 1.15), rr(R, 0.9, 1.15), rr(R, 0.8, 1.0)); b.blob(s.x, y - ry * 0.35, s.z, rx, ry, rz, { segs: 6, jitter: 0.22, seed: Math.floor(R() * 1e6), flat: false }); s.rx = rx; s.rz = rz; s.ry = ry; s.y = y; }
  leafState(b);
  for (const s of pts) for (let k = 0; k < 2; k++) {
    const a = R() * TAU, nn = [Math.cos(a), 0, Math.sin(a)], side = [-nn[2], 0, nn[0]];
    b.tint(rr(R, 0.85, 1.1), rr(R, 0.9, 1.1), rr(R, 0.8, 1));
    card(b, pick(R, names('mosstuft')), [s.x + nn[0] * s.rx * 0.75 - side[0] * 0.0, s.y - 0.01, s.z + nn[2] * s.rz * 0.75], UP, nn, s.ry * 1.4 + 0.012, { width: Math.max(s.rx, s.rz) * 1.3, wind: [0, 25], puff: { c: () => norm(add(nn, UP)), k: 0.4 } });
  }
  end(b);
}

/** list of atlas names with a prefix, e.g. atlasNames('ivyleaf') → ['ivyleaf1', ...] */
export const atlasNames = names;
