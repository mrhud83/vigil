// world/exterior.js — what is seen through the opening: the ground above, and the cliff that stands over it.
export function exterior(b, lib) {
  const { MAT, H, fbm, V } = lib, TAU = Math.PI * 2, YT = H.Y_TOP, R0 = H.R_GROUND;
  b.lm(0).tess(60);
  const P = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
  // the rim and the ground above: sand over rock, out to where it cannot be seen from below
  { const N = 96; b.mat(MAT.SAND).tint(0.95);
    for (let i = 0; i < N; i++) { const p = i / N * TAU, q = (i + 1) / N * TAU; for (const [r0, r1] of [[R0, 60], [60, 110], [110, 320]]) b.quad(P(r0, p, YT), P(r0, q, YT), P(r1, q, YT), P(r1, p, YT), null, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); } }
  // a kerb of cast blocks round the rim
  b.mat(MAT.CAST).tint(1).tess(8);
  { const N = 144; for (let i = 0; i < N; i++) { const p = i / N * TAU, q = (i + 1) / N * TAU, r0 = R0 + 0.02, r1 = R0 + 1.1, y1 = YT + 0.7;
    b.quad(P(r0, p, YT), P(r0, q, YT), P(r0, q, y1), P(r0, p, y1)); b.quad(P(r0, p, y1), P(r0, q, y1), P(r1, q, y1), P(r1, p, y1)); b.quad(P(r1, q, YT), P(r1, p, YT), P(r1, p, y1), P(r1, q, y1)); } }

  // the rock above: weathered sandstone, pale, in great rounded lobes with creases between them; bedded low down, water-streaked higher up.
  // Two walls: the near cliff on the side the sun strikes, and a higher, hazier one behind it.
  // It was laid out for a 52 m opening; here everything about it is set larger by the same factor as the opening, so it
  // stands over the hall exactly as it did.
  b.tess(60);
  const K = H.R_OC / 26, PK = (r, a, h) => [K * r * Math.cos(a), YT + K * h, K * r * Math.sin(a)];
  const mid = Math.atan2(-lib.SUN_DIR[2], -lib.SUN_DIR[0]);       // centred where the light is heading
  const n3 = lib.noise3;
  // billow: rounded swellings with sharp creases between them (folded noise), summed over octaves; low values are the creases
  const billow = (x, y, z, oct, gain = 0.5) => { let v = 0, a = 1, t = 0; for (let o = 0; o < oct; o++) { v += a * Math.min(1, Math.abs(2 * n3(x, y, z) - 1) * 1.9); t += a; a *= gain; x = x * 2.07 + 11.3; y = y * 2.07 + 4.1; z = z * 2.07 + 7.9; } return v / t; };
  const wall = (o) => {
    const { NA, NV, span, R0c, Hmax, seed, lean, tone } = o;
    const hgt = (u) => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.9); return 4 + Hmax * e * (0.62 + 0.38 * billow(u * 2.3 + seed, 3.3, seed, 3)); };
    const S = (i, j) => {
      const u = (i / NA) * 2 - 1, a = mid + u * span, t = j / NV, Hc = hgt(u), h = t * Hc, y = YT + h;
      const sx = a * R0c, wy = h + 9 * (fbm(sx * 0.012, seed, 2, 2) - 0.5);               // bedding planes wander gently
      // domain warp so the lobes do not line up
      const wx = sx + 7 * (fbm(sx * 0.03, h * 0.03, seed + 3, 2) - 0.5), wh = wy + 5 * (fbm(sx * 0.04, h * 0.04, seed + 8, 2) - 0.5);
      const big = billow(wx * 0.030, wh * 0.040, seed, 3, 0.45);                              // domes 25-30 m across
      const med = billow(wx * 0.095, wh * 0.16, seed + 5, 3, 0.5);                            // lobes, flatter than wide: the beds
      const fine = billow(wx * 0.33, wh * 0.52, seed + 9, 2, 0.5);
      const flute = billow(sx * 0.55, h * 0.03, seed + 2, 2) * Math.min(1, Math.max(0, (t - 0.35) * 2.2));   // rain grooves on the upper face
      const foot = Math.pow(Math.max(0, 1 - h / 9), 1.6);                                     // scree and blown sand banked at the foot
      const crown = Math.pow(t, 3);                                                           // the top rounds away
      const r = R0c + 6 * u * u + h * lean + crown * 9 - 11 * (big - 0.55) - 3.4 * (med - 0.55) - 0.9 * (fine - 0.55) - 0.7 * flute - foot * 7;
      const crease = Math.min(1, Math.max(0, (0.38 - med) * 2.6) + Math.max(0, (0.34 - big) * 2.4));
      return { p: PK(r, a, h), c: crease, sx, h, foot };
    };
    const G = []; for (let j = 0; j <= NV; j++) { G.push([]); for (let i = 0; i <= NA; i++) G[j].push(S(i, j)); }
    const Nn = (i, j) => { const a = G[j][Math.max(0, i - 1)].p, c = G[j][Math.min(NA, i + 1)].p, d = G[Math.max(0, j - 1)][i].p, e = G[Math.min(NV, j + 1)][i].p; return V.norm(V.cross(V.sub(c, a), V.sub(e, d))); };
    const NR = []; for (let j = 0; j <= NV; j++) { NR.push([]); for (let i = 0; i <= NA; i++) NR[j].push(Nn(i, j)); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
      const p = G[j][i], q = G[j][i + 1], r = G[j + 1][i + 1], s = G[j + 1][i];
      const cr = (p.c + q.c + r.c + s.c) / 4, band = 0.94 + 0.12 * fbm(3.1, (p.h + 6 * fbm(p.sx * 0.01, 1, seed, 2)) * 0.16, seed, 2), ft = Math.max(p.foot, r.foot);
      const tn = tone * band * (1 - 0.34 * cr) * (1 + 0.1 * ft);
      b.mat(MAT.ROCK).tint(tn, tn * (0.985 - 0.02 * cr), tn * (0.955 - 0.05 * cr));
      b.quad(p.p, q.p, r.p, s.p, [[p.sx * K, p.h * K], [q.sx * K, q.h * K], [r.sx * K, r.h * K], [s.sx * K, s.h * K]], [NR[j][i], NR[j][i + 1], NR[j + 1][i + 1], NR[j + 1][i]]);
    }
    // the ground behind its crest
    b.mat(MAT.ROCK).tint(tone * 0.92);
    for (let i = 0; i < NA; i++) { const p = G[NV][i].p, q = G[NV][i + 1].p, k = 1.8, po = [p[0] * k, p[1] + 3, p[2] * k], qo = [q[0] * k, q[1] + 3, q[2] * k]; b.quad(p, q, qo, po, null, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); }
  };
  wall({ NA: 420, NV: 120, span: 2.6, R0c: 47, Hmax: 74, seed: 3.7, lean: 0.26, tone: 1.0 });
  wall({ NA: 220, NV: 50, span: 2.9, R0c: 118, Hmax: 150, seed: 21.4, lean: 0.35, tone: 1.04 });
  // boulders shed onto the ground above, half buried, rounded like the wall they came from
  const Rr = lib.rng(31);
  for (let i = 0; i < 46; i++) { const a = mid + (Rr() - 0.5) * 3.6, r = (33.5 + Rr() * 7) * K, s = (0.5 + Rr() * Rr() * 2.6) * 1.25, t = 0.92 + Rr() * 0.16; b.mat(MAT.ROCK).tint(t, t * 0.98, t * 0.94).blob(Math.cos(a) * r, YT + s * 0.18, Math.sin(a) * r, s, s * 0.62, s * 0.85, { segs: 16, jitter: 0.16, flat: false, seed: i + 5 }); }
  b.tess(1);
}
