// world/dressing.js — what lies on the floor: blown sand, grit, and the lamps in the bays.

export function dressing(b, lib) {
  const { MAT, H, rng, fbm, FLAG } = lib, R = rng(9021), YF = H.Y_FLOOR, TAU = Math.PI * 2;
  const wind = [0.86, 0.5];                       // the way the sand travels across the floor (from under the opening towards +x +z)
  b.lm(0);

  // ---- sand drifts: low dunes with a soft windward slope and a sharper lee, sunk a little so their edges feather into the floor ----
  const drifts = [];
  const drift = (x, z, len, wid, hgt, rot, base) => {
    const c = Math.cos(rot), s = Math.sin(rot), ext = Math.max(len, wid) * 1.15, d = 0.4, n = Math.ceil(ext * 2 / d);
    const fn = (lx, lz) => {
      const wx = x + lx, wz = z + lz, u = (lx * c + lz * s) / len, v = (-lx * s + lz * c) / wid;
      const prof = u < 0 ? Math.exp(-u * u * 2.2) : Math.exp(-u * u * 7.5);            // long tail upwind, short slip face
      const h = hgt * prof * Math.exp(-v * v * 2.6) * (0.75 + 0.5 * fbm(wx * 0.35, 0, wz * 0.35, 3)) + 0.012 * Math.sin((lx * c + lz * s) * 9 + fbm(wx * 0.6, 3, wz * 0.6, 2) * 6) * prof;
      return base - 0.02 + h;
    };
    b.push().translate(x, 0, z).mat(MAT.SAND).tint(1).field(-ext, -ext, ext, ext, n, n, fn).pop();
    drifts.push([x, z, len, wid, rot]);
    // walkable height
    const g = { x0: x - ext, z0: z - ext, d, nx: n + 1, nz: n + 1, data: [], surf: 'gravel' };
    for (let k = 0; k <= n; k++) for (let i = 0; i <= n; i++) g.data.push(Math.max(base, +fn(-ext + i * d, -ext + k * d).toFixed(3)));
    b.heights(g);
  };
  const wrot = Math.atan2(wind[1], wind[0]);
  // against the foot of the wall, downwind
  for (let i = 0; i < 9; i++) { const a = wrot + (i - 4) * 0.2 + (R() - 0.5) * 0.08, r = H.R_HALL - 3.2 - R() * 1.6; drift(Math.cos(a) * r, Math.sin(a) * r, 5 + R() * 3, 3.5 + R() * 3, 0.34 + R() * 0.3, a, YF); }
  // caught in the lee of the steps round the disc
  for (let i = 0; i < 7; i++) { const a = wrot + (i - 3) * 0.3 + (R() - 0.5) * 0.1, r = H.STEPS[2][0] + 1.6 + R(); drift(Math.cos(a) * r, Math.sin(a) * r, 3.2 + R() * 2, 2.6 + R() * 2.4, 0.2 + R() * 0.14, a, YF); }
  // across the open floor, long thin tongues
  for (let i = 0; i < 12; i++) { const a = R() * TAU, r = 35 + R() * 19; drift(Math.cos(a) * r, Math.sin(a) * r, 4 + R() * 5, 1.6 + R() * 2.2, 0.09 + R() * 0.12, wrot + (R() - 0.5) * 0.5, YF); }
  // on the disc itself, thin, where the light falls
  for (let i = 0; i < 9; i++) { const a = R() * TAU, r = 6 + R() * 20; drift(Math.cos(a) * r, Math.sin(a) * r, 3 + R() * 4, 1.4 + R() * 2, 0.05 + R() * 0.07, wrot + (R() - 0.5) * 0.6, 0); }

  // ---- stones and grit: three sizes, small thrown widest, gathered at the drifts and along the wall ----
  const stone = (x, y, z, s) => { const t = 0.75 + 0.5 * R(); b.mat(MAT.ROCK).tint(t, t * 0.97, t * 0.9).blob(x, y + s * 0.22, z, s * (0.6 + R() * 0.6), s * (0.35 + R() * 0.3), s * (0.6 + R() * 0.6), { segs: s > 0.06 ? 9 : 6, jitter: 0.22, flat: false, seed: (R() * 1e6) | 0 }); };
  const floorY = (x, z) => { const r = Math.hypot(x, z); return r < H.STEPS[0][0] ? 0 : r < H.STEPS[1][0] ? H.STEPS[1][1] : r < H.STEPS[2][0] ? H.STEPS[2][1] : YF; };
  b.flags(FLAG.NOCAST * 0);
  for (const [x, z, len, wid, rot] of drifts) {
    const n = Math.round(10 + len * wid * 1.6);
    for (let i = 0; i < n; i++) {
      const u = (R() + R() - 1) * 1.5, v = (R() + R() - 1) * 1.5, px = x + (u * len * Math.cos(rot) - v * wid * Math.sin(rot)), pz = z + (u * len * Math.sin(rot) + v * wid * Math.cos(rot));
      if (Math.hypot(px, pz) > H.R_HALL - 1.2) continue;
      const k = R(), s = k < 0.03 ? 0.07 + R() * 0.06 : k < 0.3 ? 0.03 + R() * 0.04 : 0.012 + R() * 0.02;
      stone(px, floorY(px, pz) - 0.01, pz, s);
    }
  }
  for (let i = 0; i < 900; i++) { const a = R() * TAU, r = Math.sqrt(R()) * (H.R_HALL - 1.5), px = Math.cos(a) * r, pz = Math.sin(a) * r; stone(px, floorY(px, pz), pz, R() < 0.12 ? 0.04 + R() * 0.07 : 0.012 + R() * 0.02); }
  for (let i = 0; i < 420; i++) { const a = R() * TAU, r = H.R_HALL - 0.9 - R() * R() * 5, px = Math.cos(a) * r, pz = Math.sin(a) * r; stone(px, YF, pz, R() < 0.15 ? 0.05 + R() * 0.07 : 0.02 + R() * 0.03); }
  b.flags(0);

  // ---- in the bays: a line of small lamps along the back wall ----
  for (let q = 0; q < 4; q++) {
    const a = q * TAU / 4;
    b.push().rotY(-a);
    for (let i = 0; i < 7; i++) {
      const z = -9.6 + i * 3.2;
      b.mat(MAT.MACH).tint(0.8).boxC(75.42, 3.1, z, 0.14, 0.5, 0.28);
      b.mat(MAT.GLOW).tint(2, 1.26, 0.62).boxC(75.33, 3.1, z, 0.04, 0.34, 0.14);
    }
    b.pop();
  }
}
