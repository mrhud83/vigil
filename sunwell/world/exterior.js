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
  b.tess(60);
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
      const big = billow(wx * 0.024, wh * 0.026, seed, 3, 0.42);                              // domes 25-30 m across
      const med = billow(wx * 0.105, wh * 0.062, seed + 5, 2, 0.45);                            // lobes, flatter than wide: the beds
      const fine = billow(wx * 0.33, wh * 0.52, seed + 9, 2, 0.5);
      const bed = wy / 6.5 + 0.6 * fbm(sx * 0.02, seed + 4, 1, 2), bf = bed - Math.floor(bed), shelf = Math.min(1, bf * 7) * (1 - bf);   // beds: each overhangs a little, then weathers back
      const flute = billow(sx * 0.55, h * 0.03, seed + 2, 2) * Math.min(1, Math.max(0, (t - 0.35) * 2.2));   // rain grooves on the upper face
      const foot = Math.pow(Math.max(0, 1 - h / 9), 1.6);                                     // scree and blown sand banked at the foot
      const crown = Math.pow(t, 3);                                                           // the top rounds away
      const r = R0c + 6 * u * u + h * lean + crown * 9 - 15 * (big - 0.55) - 2.6 * (med - 0.55) - 0.35 * (fine - 0.55) - 1.1 * shelf - 0.9 * flute - foot * 7;
      const crease = Math.min(1, Math.max(0, (0.34 - med) * 2.2) + Math.max(0, (0.34 - big) * 2.6) + Math.max(0, 0.12 - bf) * 3.5);
      return { p: P(r, a, y), c: crease, sx, h, foot };
    };
    const G = []; for (let j = 0; j <= NV; j++) { G.push([]); for (let i = 0; i <= NA; i++) G[j].push(S(i, j)); }
    const Nn = (i, j) => { const a = G[j][Math.max(0, i - 1)].p, c = G[j][Math.min(NA, i + 1)].p, d = G[Math.max(0, j - 1)][i].p, e = G[Math.min(NV, j + 1)][i].p; return V.norm(V.cross(V.sub(c, a), V.sub(e, d))); };
    const NR = []; for (let j = 0; j <= NV; j++) { NR.push([]); for (let i = 0; i <= NA; i++) NR[j].push(Nn(i, j)); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
      const p = G[j][i], q = G[j][i + 1], r = G[j + 1][i + 1], s = G[j + 1][i];
      const cr = (p.c + q.c + r.c + s.c) / 4, band = 0.94 + 0.12 * fbm(3.1, (p.h + 6 * fbm(p.sx * 0.01, 1, seed, 2)) * 0.16, seed, 2), ft = Math.max(p.foot, r.foot);
      const tn = tone * band * (1 - 0.34 * cr) * (1 + 0.1 * ft);
      b.mat(MAT.ROCK).tint(tn, tn * (0.985 - 0.02 * cr), tn * (0.955 - 0.05 * cr));
      b.quad(p.p, q.p, r.p, s.p, [[p.sx, p.h], [q.sx, q.h], [r.sx, r.h], [s.sx, s.h]], [NR[j][i], NR[j][i + 1], NR[j + 1][i + 1], NR[j + 1][i]]);
    }
    // the ground behind its crest
    b.mat(MAT.ROCK).tint(tone * 0.92);
    for (let i = 0; i < NA; i++) { const p = G[NV][i].p, q = G[NV][i + 1].p, k = 1.8, po = [p[0] * k, p[1] + 3, p[2] * k], qo = [q[0] * k, q[1] + 3, q[2] * k]; b.quad(p, q, qo, po, null, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); }
  };
  // The near rock is real: photogrammetry of weathered desert cliffs and boulders (world/models.js), set at many times
  // their scanned size. Each keeps its own photographed surface, so nothing repeats as a pattern; no two stand at the same
  // size, turn or height.
  {
    b.tess(1);
    const M = lib.models, Rr = lib.rng(31), TINT = [1.0, 0.9, 0.72];
    const face = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));                                  // turn a model's front (+z) to the centre
    const set = (id, a, r, y, sc, turn = 0, tone = 1) => M.place(b, id, { at: P(r, a, y), yaw: face(a) + turn, scale: sc, tint: TINT.map((v) => Math.min(2, v * tone)), collide: false });
    // The canyon wall is one real cliff: a sea cliff scanned in an 87 m strip, set nine and more times larger and stepped
    // back in three benches so that it stands 250 m over the opening. Each bench is slid along its length and turned end
    // for end, so no feature stands above itself. Lower strips of a second scan close the canyon round to either side.
    const tang = (a, r, s) => { const p = P(r, a, 0); return [p[0] - Math.sin(a) * s, p[2] + Math.cos(a) * s]; };
    // A sheer wall, as in the reference: the scanned cliff strip is drawn out tall (three times more in height than in
    // length), which turns its bedding and joints into the long vertical flutes and stains of a big sandstone face, and is
    // kept shallow so the face stays near vertical. Two lifts make 330 m; wings carry it round to either side.
    const slab = (id, a, rFace, y, sx, sy, sz, slide, flip, tone = 1) => { const depth = (id === 'coastal_cliff_04' ? 24.2 : 10.9) * sz, [x, z] = tang(a, rFace + depth / 2, slide);
      M.place(b, id, { at: [x, y, z], yaw: face(a), scale: [sx * (flip ? -1 : 1), sy, sz], tint: TINT.map((v) => Math.min(2, v * tone)), collide: false }); };
    slab('coastal_cliff_01', mid, 100, YT - 12, 5.5, 17, 4, 30, false, 1.25);
    slab('coastal_cliff_01', mid + 0.04, 116, YT + 150, 6.5, 18, 5, -110, true, 1.3);
    slab('coastal_cliff_01', mid - 0.1, 138, YT + 90, 9, 24, 5, 60, false, 1.3);                // a further face behind, so no sky shows between the lifts
    for (const s of [1, -1]) { slab('coastal_cliff_01', mid + 1.5 * s, 100, YT - 12, 5, 17, 4, -150 * s, s > 0, 1.25);
      slab('coastal_cliff_01', mid + 1.5 * s, 118, YT + 150, 6, 18, 5, -90 * s, s < 0, 1.3); }
    // rounded, bedded rock banked against its foot on one side
    slab('coastal_cliff_04', mid - 0.8, 78, YT - 6, 2.6, 5.5, 2.6, 0, false, 1.03);
    M.place(b, 'namaqualand_cliff_01', { at: P(84, mid - 0.42, YT - 4), yaw: face(mid - 0.42) + 0.3, scale: [5.5, 6.5, 5.5], tint: TINT, collide: false });
    // boulders shed onto the ground above the rim
    for (let i = 0; i < 12; i++) { const a = mid + (Rr() - 0.5) * 3.2, r = R0 + 12 + Rr() * 30, big = Rr() < 0.25, id = i % 3 === 0 ? 'namaqualand_boulder_06' : i % 3 === 1 ? 'namaqualand_boulder_03' : 'namaqualand_boulder_02';
      M.place(b, id, { at: P(r, a, YT - 0.3), yaw: Rr() * TAU, scale: (big ? 4.5 : 1.6) + Rr() * 2.2, tint: TINT, sink: 0.2, collide: false }); }
  }
  b.tess(1);
}
