// world/dressing.js — what lies on the floor and stands about: blown sand, stones, ground equipment, lamps.
import { beam, rod } from './lib.js';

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
  const stone = (x, y, z, s) => { const t = 0.75 + 0.5 * R(); b.mat(MAT.ROCK2).tint(t, t * 0.97, t * 0.9).blob(x, y + s * 0.22, z, s * (0.6 + R() * 0.6), s * (0.35 + R() * 0.3), s * (0.6 + R() * 0.6), { segs: s > 0.12 ? 7 : 5, jitter: 0.3, seed: (R() * 1e6) | 0 }); };
  const floorY = (x, z) => { const r = Math.hypot(x, z); return r < H.STEPS[0][0] ? 0 : r < H.STEPS[1][0] ? H.STEPS[1][1] : r < H.STEPS[2][0] ? H.STEPS[2][1] : YF; };
  b.flags(FLAG.NOCAST * 0);
  for (const [x, z, len, wid, rot] of drifts) {
    const n = Math.round(10 + len * wid * 1.6);
    for (let i = 0; i < n; i++) {
      const u = (R() + R() - 1) * 1.5, v = (R() + R() - 1) * 1.5, px = x + (u * len * Math.cos(rot) - v * wid * Math.sin(rot)), pz = z + (u * len * Math.sin(rot) + v * wid * Math.cos(rot));
      if (Math.hypot(px, pz) > H.R_HALL - 1.2) continue;
      const k = R(), s = k < 0.06 ? 0.14 + R() * 0.16 : k < 0.35 ? 0.05 + R() * 0.06 : 0.015 + R() * 0.025;
      stone(px, floorY(px, pz) - 0.01, pz, s);
    }
  }
  for (let i = 0; i < 900; i++) { const a = R() * TAU, r = Math.sqrt(R()) * (H.R_HALL - 1.5), px = Math.cos(a) * r, pz = Math.sin(a) * r; stone(px, floorY(px, pz), pz, R() < 0.12 ? 0.04 + R() * 0.07 : 0.012 + R() * 0.02); }
  for (let i = 0; i < 420; i++) { const a = R() * TAU, r = H.R_HALL - 0.9 - R() * R() * 5, px = Math.cos(a) * r, pz = Math.sin(a) * r; stone(px, YF, pz, R() < 0.2 ? 0.07 + R() * 0.14 : 0.02 + R() * 0.03); }
  b.flags(0);

  // ---- inlaid guide lines on the disc: brass strips radiating from the centre, and tie-down plates ----
  b.mat(MAT.BRASS).tint(1);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.1; b.push().rotY(-a); b.box(9, 0.0, -0.035, 27.6, 0.004, 0.035, '-y'); b.pop(); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.49, r = 12; b.mat(MAT.MACH).tint(1.4).cyl(Math.cos(a) * r, 0, Math.sin(a) * r, 0.22, 0.012, { segs: 12 }); b.mat(MAT.BRASS).tint(1); rod(b, [Math.cos(a) * r - 0.1, 0.012, Math.sin(a) * r], [Math.cos(a) * r + 0.1, 0.012, Math.sin(a) * r], 0.014, 6); }

  // ---- ground equipment by the flyer: cases, a fuel cart with its hose, wheel chocks ----
  const crate = (x, z, w, h, d, rot, tone, y = 0) => {
    b.push().translate(x, y, z).rotY(rot);
    b.mat(MAT.HULL).tint(tone, tone * 0.96, tone * 0.86).box(-w / 2, 0.02, -d / 2, w / 2, h, d / 2);
    b.mat(MAT.MACH).tint(1.2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.boxC(sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03), 0.09, h + 0.03, 0.09);
    b.boxC(0, h * 0.62, d / 2 + 0.01, w * 0.5, 0.05, 0.03); b.boxC(0, h * 0.62, -d / 2 - 0.01, w * 0.5, 0.05, 0.03);
    b.pop(); b.collide(x - Math.max(w, d) * 0.55, y, z - Math.max(w, d) * 0.55, x + Math.max(w, d) * 0.55, y + h, z + Math.max(w, d) * 0.55);
  };
  crate(-9.5, 6.2, 1.5, 0.72, 0.8, 0.3, 0.9); crate(-9.9, 7.4, 1.2, 0.6, 0.8, -0.2, 0.7); crate(-9.6, 6.3, 0.9, 0.5, 0.6, 0.5, 1.05, 0.72); crate(-11.4, 5.6, 1.9, 1.05, 1.0, 1.2, 0.8);
  crate(-8.2, 8.6, 0.7, 0.42, 0.5, 0.9, 1.1);
  // cart: a tank on a low frame with four small wheels, hose running to the flyer's flank
  b.push().translate(-7.4, 0, -6.2).rotY(0.5);
  b.mat(MAT.MACH).tint(1.1).box(-1.1, 0.28, -0.55, 1.1, 0.36, 0.55);
  b.mat(MAT.HULL).tint(0.75, 0.72, 0.6); b.push(); b.translate(-0.95, 0.86, 0).rotZ(-Math.PI / 2); b.cyl(0, 0, 0, 0.5, 1.9, { segs: 16 }); b.pop();
  b.mat(MAT.BLACK).tint(1.6); for (const sx of [-0.8, 0.8]) for (const sz of [-0.6, 0.6]) { b.push().translate(sx, 0.16, sz).rotX(Math.PI / 2); b.cyl(0, -0.06, 0, 0.16, 0.12, { segs: 10 }); b.pop(); }
  b.mat(MAT.MACH).tint(1.3); beam(b, [1.1, 0.34, 0], [1.9, 0.75, 0], 0.05, 0.05); b.boxC(0.3, 1.45, 0, 0.3, 0.2, 0.3);
  b.pop(); b.collide(-8.7, 0, -7.4, -6.1, 1.4, -5.0);
  { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push([-7.0 + t * 3.2 + Math.sin(t * 9) * 0.45, 0.03 + Math.max(0, Math.sin(t * Math.PI)) * 0.0 + (t > 0.9 ? (t - 0.9) * 9 : 0) + (t < 0.08 ? (0.08 - t) * 14 : 0), -5.6 + t * 4.4 + Math.cos(t * 7) * 0.5]); } b.mat(MAT.BLACK).tint(1.8).tube(pts, 0.03, { segs: 6 }); }

  // ---- in the bays: stacked cargo left in the dark, and a line of small lamps along the back wall ----
  for (let q = 0; q < 4; q++) {
    const a = q * TAU / 4;
    b.push().rotY(-a);
    for (let i = 0; i < 7; i++) {
      const z = -9.6 + i * 3.2;
      b.mat(MAT.MACH).tint(0.8).boxC(75.42, 3.1, z, 0.14, 0.5, 0.28);
      b.mat(MAT.GLOW).tint(2, 1.26, 0.62).boxC(75.33, 3.1, z, 0.04, 0.34, 0.14);
    }
    if (q !== 2) for (let i = 0; i < 5; i++) { const w = 2.2 + R() * 1.6, h = 1.4 + R() * 1.6, x = 71 + R() * 2.4 - w / 2, z = -9.5 + i * 4.2 + R(); b.mat(MAT.HULL).tint(0.5 + R() * 0.3).box(x, YF, z, x + w, YF + h, z + 2 + R() * 1.4); if (R() < 0.6) b.tint(0.45 + R() * 0.3).box(x + 0.2, YF + h, z + 0.2, x + w - 0.3, YF + h + 1 + R(), z + 1.8); }
    b.pop();
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    if (q !== 2) { const x0 = c ? c * 68.4 : -10, x1 = c ? c * 73.6 : 10.8, z0 = s ? s * 68.4 : -10, z1 = s ? s * 73.6 : 10.8; b.collide(Math.min(x0, x1), YF, Math.min(z0, z1), Math.max(x0, x1), 4, Math.max(z0, z1)); }
  }
}
