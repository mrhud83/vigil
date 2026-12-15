// world/canyon.js — the canyon the hall is sunk into: sandstone that rises on every side of the opening in rounded
// buttresses, each a tall convex rib with a domed head, parted from the next by a deep cleft, stepped back at two benches
// and banked with fallen sand at its foot. It stands highest where the sun strikes it, lower on the sun's own side (so the
// light still reaches the floor), and drops to a saddle on either hand where the canyon runs on and the sky comes down.
// The shape is laid out here; the fine horizontal bedding and the stains are drawn on it by the surface shader.
// Used by the hall (world/exterior.js) and by the flight scene (src/flight.js), so both show the same rock.
export const CANYON = { NA: 640, NV: 150, W: 50 };

// radius and height of the rock face at angle a (radians) and t (0 at its foot, 1 at its crown)
// the height the rock may reach in direction a (the same curve the flight scene raises its ground by)
export function canyonEnv(a, mid) {
  const c = Math.cos(a - mid); let h = 150 + 120 * Math.pow(Math.max(0, c), 0.8) - 55 * Math.pow(Math.max(0, -c), 0.7);
  for (const [at, wd, dp] of [[mid + 1.72, 0.30, 0.74], [mid - 1.45, 0.24, 0.66]]) { let d = a - at; d = Math.atan2(Math.sin(d), Math.cos(d)); h *= 1 - dp * Math.exp(-d * d / (wd * wd)); }
  return h;
}
export function canyonSurface(lib) {
  const REP = lib.MATS[lib.MAT.CLIFF].rep, { H, fbm, SUN_DIR } = lib, TAU = Math.PI * 2, YT = H.Y_TOP, mid = Math.atan2(-SUN_DIR[2], -SUN_DIR[0]);
  const hsh = (k, s) => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ARC = 100, NC = Math.round(TAU * ARC / CANYON.W), W = TAU * ARC / NC;            // whole number of buttresses round the ring
  const centre = (k) => (k + 0.5 + 0.9 * (hsh(((k % NC) + NC) % NC, 1) - 0.5)) * W;
  const cell = (k) => ((k % NC) + NC) % NC;
  // how high the rock may stand in each direction
  const env = (a) => canyonEnv(a, mid);
  return (a, t) => {
    const s0 = ((a % TAU) + TAU) % TAU * ARC;
    // the clefts between buttresses lean and wander a little as they climb
    const L = TAU * ARC, wp = s0 / L, per = (f) => f(s0) * (1 - wp) + f(s0 - L) * wp;               // noise that meets itself round the ring
    const hApprox = t * 200, s = s0 + 34 * (per((x) => fbm(x * 0.009, hApprox * 0.006, 3.3, 2)) - 0.5) + 10 * (per((x) => fbm(x * 0.03, hApprox * 0.02, 8.3, 2)) - 0.5);
    const k0 = Math.floor(s / W); let d1 = 1e9, d2 = 1e9, k1 = k0, k2 = k0;
    for (let k = k0 - 1; k <= k0 + 1; k++) { const d = Math.abs(s - centre(k)); if (d < d1) { d2 = d1; k2 = k1; d1 = d; k1 = k; } else if (d < d2) { d2 = d; k2 = k; } }
    const e = (d2 - d1) / 2;                                                            // distance to the cleft
    const c1 = cell(k1), c2 = cell(k2), wgt = 0.5 + 0.5 * ss(0, 16, e);
    const Hc = (c) => env((c + 0.5) / NC * TAU) * (0.55 + 0.6 * hsh(c, 2));
    const Hh = Hc(c1) * wgt + Hc(c2) * (1 - wgt) - 14 * (1 - ss(0, 10, e));               // the cleft's head sits lower than the domes
    const h = t * Hh, y = YT - 9 + h;
    const depth = (11 + 12 * hsh(c1, 3)) * (0.7 + 0.3 * ss(0, 0.25, t));
    const bulge = Math.pow(ss(0, 13 + 12 * hsh(c1, 8), e), 0.62);                                           // a rounded rib: steep into the cleft, full across its front
    const dome = 8 * t + 62 * Math.pow(t, 3.4);                                           // it leans back as it climbs and rolls over at the top
    const b1 = 0.36 + 0.10 * hsh(c1, 4), b2 = 0.66 + 0.08 * hsh(c1, 5);
    const bench = (8 + 8 * hsh(c1, 9)) * ss(b1 - 0.03, b1 + 0.03, t) + (5 + 7 * hsh(c1, 10)) * ss(b2 - 0.025, b2 + 0.025, t);  // two shelves where harder beds stand out
    const talus = 17 * Math.pow(Math.max(0, 1 - h / 30), 2.2);                            // sand and scree banked at the foot
    const ds = s - s0, lump = 6 * (per((x) => fbm((x + ds) * 0.022, h * 0.018, 9.1, 3)) - 0.5) + 4 * (per((x) => fbm((x + ds) * 0.09, h * 0.05, 4.2, 2)) - 0.5);
    // ledges: the beds weather back in steps, each lip rounded, their height wandering along the face
    const lw = (h + 5 * (per((x) => fbm((x + ds) * 0.02, 0.4, 6.6, 2)) - 0.5)) / 10.5, lf = lw - Math.floor(lw), ledge = 1.9 * (ss(0.0, 0.22, lf) - lf) * (0.4 + 0.6 * hsh(Math.floor(lw) + c1 * 13, 11));
    const R0 = 99 - 9 * Math.cos(a - mid) + 7 * (per((x) => fbm(x * 0.008, 1.7, 5.5, 2)) - 0.5);
    // the real cliff's relief, at the size its photograph is laid on: its flutes and clefts are cut into the rock itself
    const dv = lib.cliffDisp ? (lib.cliffDisp(s0 / REP, h / REP) - 0.5) * 3.4 + (lib.cliffDisp(s0 / REP / 3 + 0.31, h / REP / 3 + 0.17) - 0.5) * 6.5 : 0;
    const r = R0 + dome + bench - bulge * depth - talus + lump - ledge * 0.8 - dv;
    return { r, y, h, e, c1, s: s0, tone: 0.93 + 0.14 * hsh(c1, 6) };
  };
}

export function canyon(b, lib) {
  const { MAT, V } = lib, TAU = Math.PI * 2, { NA, NV } = CANYON, S = canyonSurface(lib);
  const tt = (j) => { const u = j / NV; return u < 0.9 ? u / 0.9 * 0.93 : 0.93 + (u - 0.9) / 0.1 * 0.07; };   // rows crowd a little towards the crown
  const G = []; for (let j = 0; j <= NV; j++) { const row = []; for (let i = 0; i < NA; i++) { const a = i / NA * TAU, q = S(a, tt(j)); q.p = [q.r * Math.cos(a), q.y, q.r * Math.sin(a)]; row.push(q); } G.push(row); }
  const at = (i, j) => G[Math.max(0, Math.min(NV, j))][((i % NA) + NA) % NA];
  const nrm = (i, j) => V.norm(V.cross(V.sub(at(i + 1, j).p, at(i - 1, j).p), V.sub(at(i, j + 1).p, at(i, j - 1).p)));
  const N = []; for (let j = 0; j <= NV; j++) { const row = []; for (let i = 0; i < NA; i++) row.push(nrm(i, j)); N.push(row); }
  b.lm(0).tess(60);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
    const i1 = (i + 1) % NA, p = G[j][i], q = G[j][i1], r = G[j + 1][i1], s = G[j + 1][i];
    const cleft = 1 - Math.min(1, (p.e + q.e) / 2 / 7), tn = p.tone * (1 - 0.16 * cleft);
    b.mat(MAT.CLIFF).tint(tn, tn * 0.99, tn * 0.965);
    const u0 = p.s, u1 = i1 === 0 ? p.s + TAU * 100 / NA : q.s;
    b.quad(p.p, q.p, r.p, s.p, [[u0, p.h], [u1, q.h], [u1, r.h], [u0, s.h]], [N[j][i], N[j][i1], N[j + 1][i1], N[j + 1][i]]);
  }
  // behind each crown the rock runs back as high ground
  b.mat(MAT.CLIFF).tint(0.95);
  for (let i = 0; i < NA; i++) { const i1 = (i + 1) % NA, p = G[NV][i], q = G[NV][i1], k = 1.7; b.quad(p.p, q.p, [q.p[0] * k, q.p[1] + 4, q.p[2] * k], [p.p[0] * k, p.p[1] + 4, p.p[2] * k], null, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    // and falls away again on its far side (seen only from the air)
    const k2 = 2.15, yb = lib.H.Y_TOP - 30, po = [p.p[0] * k, p.p[1] + 4, p.p[2] * k], qo = [q.p[0] * k, q.p[1] + 4, q.p[2] * k];
    b.quad(po, qo, [q.p[0] * k2, yb, q.p[2] * k2], [p.p[0] * k2, yb, p.p[2] * k2]); }
}
