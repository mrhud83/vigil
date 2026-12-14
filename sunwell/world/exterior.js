// world/exterior.js — what is seen through the opening: the ground above, and the cliff that stands over it.
export function exterior(b, lib) {
  const { MAT, H, fbm, V } = lib, TAU = Math.PI * 2, YT = H.Y_TOP, R0 = H.TIERS[H.TIERS.length - 1][0] + 1.3;
  b.lm(0).tess(60);
  const P = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
  // the rim and the ground above: sand over rock, out to where it cannot be seen from below
  { const N = 96; b.mat(MAT.SAND).tint(0.95);
    for (let i = 0; i < N; i++) { const p = i / N * TAU, q = (i + 1) / N * TAU; for (const [r0, r1] of [[R0, 40], [40, 70], [70, 170]]) b.quad(P(r0, p, YT), P(r0, q, YT), P(r1, q, YT), P(r1, p, YT), null, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); } }
  // a kerb of cast blocks round the rim
  b.mat(MAT.CAST).tint(1).tess(8);
  { const N = 144; for (let i = 0; i < N; i++) { const p = i / N * TAU, q = (i + 1) / N * TAU, r0 = R0 + 0.02, r1 = R0 + 1.1, y1 = YT + 0.7;
    b.quad(P(r0, p, YT), P(r0, q, YT), P(r0, q, y1), P(r0, p, y1)); b.quad(P(r0, p, y1), P(r0, q, y1), P(r1, q, y1), P(r1, p, y1)); b.quad(P(r1, q, YT), P(r1, p, YT), P(r1, p, y1), P(r1, q, y1)); } }

  // the cliff: a wall of bedded rock on the side the sun strikes, 75 m at its highest, falling away to either hand
  b.tess(60);
  const mid = Math.atan2(-lib.SUN_DIR[2], -lib.SUN_DIR[0]), span = 2.75;       // centred where the light is heading
  const NA = 220, NV = 40;
  const hgt = (u) => 5 + 72 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 1.6)), 1.3) * (0.80 + 0.40 * fbm(u * 3.1, 7.7, 0, 3));
  const S = (i, j) => {
    const u = (i / NA) * 2 - 1, a = mid + u * span, t = j / NV, Hc = hgt(u), y = YT + t * Hc;
    const rb = 38 + 7 * fbm(u * 2.2, 1.3, 0, 3) + 10 * u * u;
    const beds = (fbm(a * 5, y * 0.055, 4.1, 3) - 0.5) * 7.5 - (y - YT) * 0.105;                                                                // great rounded masses       // strata step back as they rise
    const but = 5.5 * Math.pow(Math.max(0, Math.sin(a * 6.5 + fbm(a * 2, y * 0.03, 9, 2) * 3)), 3);                                          // buttresses and gullies
    const flute = (fbm(a * 46, y * 0.035, 6, 3) - 0.5) * 3.4 + (fbm(a * 120, y * 0.06, 2, 2) - 0.5) * 1.1;        // water-cut flutes running down the face
    const r = rb + (y - YT) * 0.30 + beds - but * (0.4 + 0.6 * t) + flute;
    return P(r, a, y);
  };
  const G = []; for (let j = 0; j <= NV; j++) { G.push([]); for (let i = 0; i <= NA; i++) G[j].push(S(i, j)); }
  const Nn = (i, j) => { const a = G[j][Math.max(0, i - 1)], c = G[j][Math.min(NA, i + 1)], d = G[Math.max(0, j - 1)][i], e = G[Math.min(NV, j + 1)][i]; return V.norm(V.cross(V.sub(c, a), V.sub(e, d))); };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
    const p = G[j][i], q = G[j][i + 1], r = G[j + 1][i + 1], s = G[j + 1][i];
    const tn = 0.90 + 0.20 * fbm(i * 0.04, j * 0.35, 3, 3), warm = 0.9 + 0.2 * fbm(i * 0.03, j * 0.5, 8, 2);
    b.mat(MAT.ROCK).tint(tn, tn * (0.97 + 0.03 * warm), tn * (0.90 + 0.08 * warm));
    const uv = (pt, ii, jj) => [((ii / NA) * 2 - 1) * span * 42, pt[1]];
    b.quad(p, q, r, s, [uv(p, i, j), uv(q, i + 1, j), uv(r, i + 1, j + 1), uv(s, i, j + 1)], [Nn(i, j), Nn(i + 1, j), Nn(i + 1, j + 1), Nn(i, j + 1)]);
  }
  // the plateau behind its crest
  b.mat(MAT.ROCK2).tint(0.9);
  for (let i = 0; i < NA; i++) { const p = G[NV][i], q = G[NV][i + 1], k = 3.2, po = [p[0] * k, p[1] + 6, p[2] * k], qo = [q[0] * k, q[1] + 6, q[2] * k]; b.quad(p, q, qo, po, null, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); }
  // fallen blocks on the ground above, near the rim on the cliff side
  const Rr = lib.rng(31);
  for (let i = 0; i < 40; i++) { const a = mid + (Rr() - 0.5) * 3.2, r = 33.5 + Rr() * 5, s = 0.4 + Rr() * Rr() * 2.2; b.mat(MAT.ROCK2).tint(0.8 + Rr() * 0.3).blob(Math.cos(a) * r, YT + s * 0.3, Math.sin(a) * r, s, s * 0.6, s * 0.8, { segs: 8, jitter: 0.35, seed: i + 5 }); }
  b.tess(1);
}
