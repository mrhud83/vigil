// world/heights/arch.js — piers above 10.2, aisle galleries, clerestory, roof walks, the south front wall and the great window.
import { MAT } from '../defs.js';
import { GROUP } from '../kit.js';
import { PZ, GY, GS, RW, VS, VR, VCY, ROOF, roofTop, intrados, CLER_TOP, Q, P, prism, bx, obox, bar, rebar, teeth, rng, V } from './geo.js';
const { add, mul, sub, norm } = V;

// wall along z (thickness in x) or along x (thickness in z) with rectangular holes, as boxes
export function wallZ(b, x0, x1, za, zb, y0, y1, holes = []) {
  const zs = [za, zb]; for (const h of holes) { if (h.z0 > za && h.z0 < zb) zs.push(h.z0); if (h.z1 > za && h.z1 < zb) zs.push(h.z1); }
  zs.sort((p, q) => p - q);
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], c = zs[i + 1]; if (c - a < 1e-4) continue; const m = (a + c) / 2;
    const cut = holes.filter((h) => h.z0 < m && h.z1 > m).map((h) => [Math.max(y0, h.y0), Math.min(y1, h.y1)]).filter((r) => r[1] > r[0]).sort((p, q) => p[0] - q[0]);
    let y = y0; for (const [h0, h1] of cut) { if (h0 > y + 1e-4) bx(b, x0, y, a, x1, h0, c); y = Math.max(y, h1); } if (y1 > y + 1e-4) bx(b, x0, y, a, x1, y1, c);
  }
}
export function wallX(b, z0, z1, xa, xb, y0, y1, holes = []) {
  const xs = [xa, xb]; for (const h of holes) { if (h.x0 > xa && h.x0 < xb) xs.push(h.x0); if (h.x1 > xa && h.x1 < xb) xs.push(h.x1); }
  xs.sort((p, q) => p - q);
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], c = xs[i + 1]; if (c - a < 1e-4) continue; const m = (a + c) / 2;
    const cut = holes.filter((h) => h.x0 < m && h.x1 > m).map((h) => [Math.max(y0, h.y0), Math.min(y1, h.y1)]).filter((r) => r[1] > r[0]).sort((p, q) => p[0] - q[0]);
    let y = y0; for (const [h0, h1] of cut) { if (h0 > y + 1e-4) bx(b, a, y, z0, c, h0, z1); y = Math.max(y, h1); } if (y1 > y + 1e-4) bx(b, a, y, z0, c, y1, z1);
  }
}
// horizontal slab with rectangular holes (holes in x/z), as boxes
export function slabH(b, x0, x1, z0, z1, y0, y1, holes = [], skip = '') {
  const zs = [z0, z1]; for (const h of holes) { if (h.z0 > z0 && h.z0 < z1) zs.push(h.z0); if (h.z1 > z0 && h.z1 < z1) zs.push(h.z1); }
  zs.sort((p, q) => p - q);
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], c = zs[i + 1]; if (c - a < 1e-4) continue; const m = (a + c) / 2;
    const cut = holes.filter((h) => h.z0 < m && h.z1 > m).map((h) => [Math.max(x0, h.x0), Math.min(x1, h.x1)]).filter((r) => r[1] > r[0]).sort((p, q) => p[0] - q[0]);
    let x = x0; for (const [h0, h1] of cut) { if (h0 > x + 1e-4) bx(b, x, y0, a, h0, y1, c, skip); x = Math.max(x, h1); } if (x1 > x + 1e-4) bx(b, x, y0, a, x1, y1, c, skip);
  }
}
const mir = (s, h) => (s > 0 ? h : { ...h, x0: -h.x1, x1: -h.x0 });

// ---------------------------------------------------------------------------------------------------------------
// per-side data, shared with the dressing (world/heights/dress.js)
export const SIDE = {
  // gallery floor holes (positive-x frame; mirrored for west)
  collapse: { z0: -31, z1: -25 },                 // west gallery: the fallen bay
  stairHole: { x0: 13.4, x1: 14.8, z0: -12, z1: -4.5 },    // east gallery roof: the secondary stair comes up here
  hermitHole: { x0: 15.5, x1: 16.9, z0: -48.3, z1: -44.0 }, // west gallery roof: the hermit's ladder
  beamHole: { x0: 12.8, x1: 14.2, z0: -21.3, z1: -13.0 },   // west gallery roof: the fallen beam
  breachWin: { e: [[-40, -32], [-16, -8]], w: [[-48, -40], [-24, -16]] },   // clerestory windows broken down to the roof walk
};
export const bays = () => { const L = [-56, ...PZ, 0]; const out = []; for (let i = 0; i < L.length - 1; i++) out.push([L[i], L[i + 1]]); return out; };

export function buildSide(b, lib, sx) {
  const R = rng(sx > 0 ? 11 : 23), X = (x) => sx * x, E = sx > 0, west = !E;
  const B = (x0, y0, z0, x1, y1, z1, skip) => bx(b, X(x0), y0, z0, X(x1), y1, z1, skip);
  b.push();
  // ---- piers from the split plane to the clerestory, pilasters to the vault ribs
  for (const c of PZ) {
    b.mat(MAT.CONCRETE_BOARD).tint(0.96 + R() * 0.06, 0.95, 0.92).lm(8);
    B(8, GS, c - 1, 10, 18, c + 1);
    // corbel + pilaster carrying the transverse rib
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95).lm(6);
    B(7.62, 16.6, c - 0.55, 8.0, 17.3, c + 0.55); B(7.25, 17.3, c - 0.7, 8.0, 18.0, c + 0.7);
    b.mat(MAT.CONCRETE_BOARD).tint(0.98, 0.96, 0.93);
    B(7.25, 18.0, c - 0.7, 8.0, 24.3, c + 0.7);
    b.collide(Math.min(X(8), X(10)), GS, c - 1, Math.max(X(8), X(10)), 18, c + 1);
  }
  // ---- gallery floor slab + sills (y 10.2..10.9) and terrazzo tiles (10.9..11.0)
  const fl = west ? [[-56.05, -31], [-25, -0.75]] : [[-56.05, -0.75]];
  b.mat(MAT.CONCRETE_ROUGH).tint(0.78, 0.76, 0.72).lm(8);
  for (const [za, zb] of fl) { B(9.95, GS, za, 17.05, 10.9, zb); }
  // sills between piers
  const openings = [];
  { const L = [-56, ...PZ.flatMap((c) => [c - 1, c + 1]), 0]; for (let i = 0; i < L.length; i += 2) openings.push([L[i], L[i + 1]]); }
  for (const [za, zb] of openings) for (const [fa, fb] of fl) { const a = Math.max(za, fa), c = Math.min(zb, fb); if (c > a) B(8.0, GS, a, 9.95, 10.9, c); }
  // tiles
  b.lm(12);
  for (const [fa, fb] of fl) {
    for (let z = fa; z < fb - 0.05; z += 1.2) {
      const z1 = Math.min(fb, z + 1.2);
      for (let k = 0; k < 7; k++) {
        const xa = k === 0 ? 8.0 : 10 + (k - 1) * (7 / 6), xc = k === 0 ? 10 : 10 + k * (7 / 6);
        if (k === 0 && !openings.some(([a, c]) => z >= a - 0.01 && z1 <= c + 0.01)) {   // under a pier: no sill tile
          const part = openings.find(([a, c]) => c > z && a < z1); if (!part) continue;
          const a = Math.max(z, part[0]), c = Math.min(z1, part[1]); if (c - a < 0.1) continue;
          b.mat(MAT.TERRAZZO).tint(0.9, 0.88, 0.84); B(xa + 0.003, 10.9, a + 0.003, xc - 0.003, 11.0, c - 0.003, '-y'); continue;
        }
        const r = R();
        if (r < 0.05) continue;                                    // missing tile: the screed shows
        b.mat(MAT.TERRAZZO).tint(0.92 + R() * 0.12, 0.9 + R() * 0.08, 0.84 + R() * 0.08);
        if (r < 0.1) {   // lifted / cracked tile
          const dy = 0.01 + R() * 0.05, t = (R() - 0.5) * 0.06;
          b.push().translate(X((xa + xc) / 2), 10.95 + dy, (z + z1) / 2).rotZ(t).rotX((R() - 0.5) * 0.05);
          bx(b, -(xc - xa) / 2 + 0.01, -0.05, -(z1 - z) / 2 + 0.01, (xc - xa) / 2 - 0.01, 0.05, (z1 - z) / 2 - 0.01); b.pop();
        } else B(xa + 0.003, 10.9, z + 0.003, xc - 0.003, 11.0, z1 - 0.003, '-y');
      }
    }
  }
  // collapse rims (west): torn slab edge, rebar hanging into the aisle
  if (west) {
    b.mat(MAT.CONCRETE_SPALLED).tint(0.86).lm(0);
    teeth(b, [X(8.0), 10.9, -31], [X(17), 10.9, -31], [0, 0, 1], 0.7, R, { rebar: 0.6, rl: 1.4, d: 0.9 });
    teeth(b, [X(8.0), 10.9, -25], [X(17), 10.9, -25], [0, 0, -1], 0.7, R, { rebar: 0.6, rl: 1.4, d: 0.9 });
  }
  // ---- balustrade along the nave edge of each opening (precast posts, rail), with missing runs
  const gaps = E ? [[-37.5, -35.2], [-13.6, -12.4], [-52.5, -51.4]] : [[-46, -43], [-22.6, -18.2], [-6.3, -4.6], [-54, -53.2]];
  for (const [za, zb] of openings) {
    for (const [fa, fb] of fl) {
      const a = Math.max(za, fa) + 0.02, c = Math.min(zb, fb) - 0.02; if (c - a < 0.3) continue;
      // runs between gaps
      let runs = [[a, c]];
      for (const [ga, gb] of gaps) runs = runs.flatMap(([p, q]) => (gb <= p || ga >= q ? [[p, q]] : [[p, ga], [gb, q]].filter(([u, v]) => v - u > 0.2)));
      for (const [p, q] of runs) {
        b.mat(MAT.CONCRETE_SMOOTH).tint(0.93, 0.92, 0.89).lm(0).tess(3);
        B(8.0, 11.0, p, 8.36, 11.16, q);                           // plinth
        B(7.96, 11.86, p, 8.4, 12.06, q);                          // rail
        for (let z = p + 0.12; z < q - 0.05; z += 0.3) if (R() > 0.04) B(8.11, 11.16, z - 0.065, 8.25, 11.86, z + 0.065);
        b.tess(1);
        b.collide(Math.min(X(7.96), X(8.4)), 11, p, Math.max(X(7.96), X(8.4)), 12.06, q);
        // broken ends: a snapped post and the rail's stub
        b.mat(MAT.CONCRETE_SPALLED).tint(0.9);
        if (gaps.some(([ga]) => Math.abs(ga - q) < 0.25)) { B(8.11, 11.16, q + 0.05, 8.25, 11.16 + 0.2 + R() * 0.3, q + 0.17); rebar(b, [X(8.18), 11.96, q], [0, -0.3, 1], 0.25, R); }
        if (gaps.some(([, gb]) => Math.abs(gb - p) < 0.25)) { B(8.11, 11.16, p - 0.17, 8.25, 11.16 + 0.15 + R() * 0.3, p - 0.05); rebar(b, [X(8.18), 11.96, p], [0, -0.3, -1], 0.3, R); }
      }
    }
  }
  // ---- transverse diaphragms at the pier lines (portal openings), outer wall with windows, gallery roof
  b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.89, 0.86).lm(7);
  for (const c of PZ) {
    if (west && (c === -32 || c === -24)) { /* the collapse bay is bounded by these: they stand, cracked */ }
    const holes = [{ x0: 10.8, x1: E && c === -8 ? 17.1 : 16.2, y0: 10, y1: 17.6 }];
    if (E && c === -8) holes.push({ x0: 13.35, x1: 14.85, y0: 17.5, y1: 21 });
    if (west && c === -16) holes.push({ x0: 12.7, x1: 14.3, y0: 17.5, y1: 21 });
    const H = holes.map((h) => mir(sx, h));
    wallX(b, c - 0.3, c + 0.3, Math.min(X(9.95), X(17.05)), Math.max(X(9.95), X(17.05)), 10.9, 20.25, H);
    b.collide(Math.min(X(9.95), X(10.8)), 11, c - 0.3, Math.max(X(9.95), X(10.8)), 17.6, c + 0.3);
    if (!(E && c === -8)) b.collide(Math.min(X(16.2), X(17.05)), 11, c - 0.3, Math.max(X(16.2), X(17.05)), 17.6, c + 0.3);
    // chamfered soffit strip on the portal
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.85);
    B(10.8, 17.45, c - 0.34, E && c === -8 ? 13.35 : 16.2, 17.6, c + 0.34);
    if (E && c === -8) B(14.85, 17.45, c - 0.34, 17.0, 17.6, c + 0.34);
    if (west && c === -16) { B(10.8, 17.45, c - 0.34, 12.7, 17.6, c + 0.34); }
    b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.89, 0.86);
  }
  // outer wall: one window per bay
  const wins = [];
  for (const [a, c] of bays()) {
    const za = a === -56 ? -56 : a + 0.3, zb = c === 0 ? -0.75 : c - 0.3, m = (za + zb) / 2, hw = c === 0 ? 1.7 : 2.0;
    wins.push({ z0: m - hw, z1: m + hw, y0: 12.6, y1: 17.8, m });
  }
  b.mat(MAT.CONCRETE_BOARD).tint(0.92, 0.9, 0.86).lm(6);
  wallZ(b, Math.min(X(17), X(18.5)), Math.max(X(17), X(18.5)), -56.05, -0.75, GS, RW, wins);
  b.lm(0);
  for (const w of wins) {
    // reveal liner, sill ledge outside, lattice of fins, remnants of glass
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.82);
    B(18.5, 12.45, w.z0 - 0.15, 18.85, 12.6, w.z1 + 0.15);            // drip sill outside (a ledge for the birds)
    B(16.85, 12.5, w.z0, 17.0, 12.6, w.z1);                            // inner sill lip
    const broken = R();
    for (let q = 1; q <= 2; q++) { const z = w.z0 + (w.z1 - w.z0) * q / 3; if (broken < 0.25 && q === 1) { B(17.3, 12.6, z - 0.08, 18.2, 13.4 + R(), z + 0.08); continue; } B(17.3, 12.6, z - 0.08, 18.2, 17.8, z + 0.08); }
    if (broken > 0.15) B(17.3, 15.6, w.z0, 18.2, 15.76, w.z1);
    b.group(GROUP.GLASS).mat(0);
    for (let q = 0; q < 3; q++) for (let r = 0; r < 2; r++) {
      if (R() < 0.6) continue;
      const za = w.z0 + (w.z1 - w.z0) * q / 3 + 0.08, zb = w.z0 + (w.z1 - w.z0) * (q + 1) / 3 - 0.08, ya = r ? 15.76 : 12.6, yb = r ? 17.8 : 15.6;
      b.tint(0.8 + R() * 0.3, 0.85 + R() * 0.2, 0.75 + R() * 0.2);
      const yc = ya + (yb - ya) * (0.3 + R() * 0.7);
      Q(b, [X(17.75), ya, za], [X(17.75), ya, zb], [X(17.75), Math.min(yb, yc + (R() - 0.5)), zb], [X(17.75), yc, za], [sx, 0, 0]);
    }
    b.group(GROUP.OPAQUE);
  }
  // parapet of the roof walk with gaps, coping
  {
    let runs = [[-56.05, -0.75]];
    const pg = E ? [[-44.2, -42.6], [-19.0, -18.1]] : [[-50.2, -48.7], [-29.5, -26.6], [-11.0, -9.4]];
    for (const [ga, gb] of pg) runs = runs.flatMap(([p, q]) => (gb <= p || ga >= q ? [[p, q]] : [[p, ga], [gb, q]]));
    for (const [p, q] of runs) {
      b.mat(MAT.CONCRETE_BOARD).tint(0.86, 0.85, 0.8).lm(5); B(17.9, RW, p, 18.5, 22.15, q);
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.8).lm(0).tess(4); B(17.84, 22.15, p, 18.56, 22.3, q); b.tess(1);
      b.collide(Math.min(X(17.84), X(18.56)), RW, p, Math.max(X(17.84), X(18.56)), 22.3, q);
    }
    b.mat(MAT.CONCRETE_SPALLED).tint(0.85);
    for (const [ga, gb] of pg) { B(17.9, RW, ga, 18.5, RW + 0.25 + R() * 0.4, ga + 0.3); B(17.9, RW, gb - 0.3, 18.5, RW + 0.2 + R() * 0.3, gb); }
  }
  // gallery roof slab = the roof walk (paving on top)
  {
    const holes = [];
    if (E) holes.push(SIDE.stairHole);
    else { holes.push({ x0: 9.9, x1: 17.1, z0: SIDE.collapse.z0, z1: SIDE.collapse.z1 }, SIDE.hermitHole, SIDE.beamHole); }
    b.mat(MAT.PAVING_EXT).tint(0.86, 0.85, 0.8).lm(6);
    slabH(b, Math.min(X(9.95), X(17.05)), Math.max(X(9.95), X(17.05)), -56.05, -0.75, 20.2, RW, holes.map((h) => mir(sx, h)));
    // the outer wall's top between slab and parapet
    b.mat(MAT.CONCRETE_ROUGH).tint(0.75).lm(4); B(17.05, 20.2, -56.05, 17.9, RW, -0.75);
    // ceiling beams of the gallery between the diaphragms
    b.mat(MAT.CONCRETE_BOARD).tint(0.82).lm(0).tess(3);
    for (const [a, c] of bays()) for (const t of [1 / 3, 2 / 3]) {
      const z = a + (c - a) * t; if (c === 0 && t > 0.5) continue;
      if (west && z > SIDE.collapse.z0 - 0.3 && z < SIDE.collapse.z1 + 0.3) continue;
      if (E && z > SIDE.stairHole.z0 - 0.3 && z < SIDE.stairHole.z1 + 0.3) { B(10, 19.7, z - 0.15, 13.4, 20.25, z + 0.15); B(14.8, 19.7, z - 0.15, 17, 20.25, z + 0.15); continue; }
      if (west && z > SIDE.beamHole.z0 - 0.3 && z < SIDE.beamHole.z1 + 0.3) { B(10, 19.7, z - 0.15, 12.8, 20.25, z + 0.15); B(14.2, 19.7, z - 0.15, 17, 20.25, z + 0.15); continue; }
      B(10, 19.7, z - 0.15, 17, 20.25, z + 0.15);
    }
    b.tess(1);
    // jagged rims of the roof holes (west collapse, hermit hatch, beam hole)
    b.mat(MAT.CONCRETE_SPALLED).tint(0.85).lm(0);
    if (west) {
      teeth(b, [X(10), RW, SIDE.collapse.z0], [X(17.05), RW, SIDE.collapse.z0], [0, 0, 1], 0.8, R, { rebar: 0.5, rl: 1.1 });
      teeth(b, [X(10), RW, SIDE.collapse.z1], [X(17.05), RW, SIDE.collapse.z1], [0, 0, -1], 0.8, R, { rebar: 0.5, rl: 1.1 });
      const bh = SIDE.beamHole;
      teeth(b, [X(bh.x0), RW, bh.z0], [X(bh.x0), RW, bh.z1], [sx, 0, 0], 0.8, R, { rebar: 0.4, d: 0.3 });
      teeth(b, [X(bh.x1), RW, bh.z0], [X(bh.x1), RW, bh.z1], [-sx, 0, 0], 0.8, R, { rebar: 0.4, d: 0.3 });
    }
  }
  // ---- clerestory wall x 8..10, y 18..roof, with a window per bay
  const cw = [];
  {
    const L = [-56, ...PZ, 0];
    for (let i = 0; i < L.length - 1; i++) { const za = i === 0 ? -55.1 : L[i] + 1.3, zb = i === L.length - 2 ? -1.5 : L[i + 1] - 1.3; cw.push({ z0: za, z1: zb, bay: [L[i], L[i + 1]] }); }
  }
  const breach = (E ? SIDE.breachWin.e : SIDE.breachWin.w);
  const isBreach = (w) => breach.some(([a, c]) => a === w.bay[0] && c === w.bay[1]);
  b.mat(MAT.CONCRETE_BOARD).tint(0.93, 0.91, 0.87).lm(6);
  // lower band (arcade lintel) 18..21.5 except breached windows (to 21.0), jambs and over-head with the wedge to the roof
  const segs = [];  // solid full-height segments between windows
  { let z = -56.05; for (const w of cw) { segs.push([z, w.z0]); z = w.z1; } segs.push([z, 0]); }
  const topPrism = (za, zb, y0) => prism(b, [[X(8), y0, za], [X(10), y0, za], [X(10), CLER_TOP(10), za], [X(8), CLER_TOP(8), za]], [0, 0, zb - za]);
  for (const [za, zb] of segs) { B(8, 18, za, 10, 24, zb); topPrism(za, zb, 24); }
  for (const w of cw) {
    const yb = isBreach(w) ? RW - 0.02 : 21.5;
    B(8, 18, w.z0, 10, yb, w.z1);
    topPrism(w.z0, w.z1, 24);
    // mullions + glass, or the breach
    if (!isBreach(w)) {
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.88).lm(0);
      const n = 4; for (let q = 1; q < n; q++) { const z = w.z0 + (w.z1 - w.z0) * q / n; if (R() < 0.15) { B(8.4, 21.5, z - 0.09, 9.6, 21.5 + R() * 1.2, z + 0.09); continue; } B(8.4, 21.5, z - 0.09, 9.6, 24, z + 0.09); }
      B(8.2, 22.75, w.z0, 9.8, 22.87, w.z1);
      b.group(GROUP.GLASS).mat(0);
      for (let q = 0; q < n; q++) for (let r = 0; r < 2; r++) {
        if (R() < 0.55) continue;
        const za = w.z0 + (w.z1 - w.z0) * q / n + 0.09, zb = w.z0 + (w.z1 - w.z0) * (q + 1) / n - 0.09, ya = r ? 22.87 : 21.5, yb = r ? 24 : 22.75;
        b.tint(0.75 + R() * 0.3, 0.8 + R() * 0.2, 0.85 + R() * 0.3);
        Q(b, [X(9.0), ya, za], [X(9.0), ya, zb], [X(9.0), yb - R() * 0.6, zb], [X(9.0), yb, za], [sx, 0, 0]);
      }
      b.group(GROUP.OPAQUE);
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.8); B(10, 21.38, w.z0 - 0.1, 10.3, 21.5, w.z1 + 0.1);   // outer sill ledge
    } else {
      b.mat(MAT.CONCRETE_SPALLED).tint(0.86).lm(0);
      teeth(b, [X(10), RW, w.z0], [X(10), RW, w.z1], [-sx, 0, 0], 0.5, R, { d: 0.25, gap: 0.5 });
      // stubs of the mullions and the broken jamb faces
      for (let q = 1; q < 4; q++) { const z = w.z0 + (w.z1 - w.z0) * q / 4; if (R() < 0.6) B(8.4, RW - 0.02, z - 0.09, 9.6, RW + 0.1 + R() * 0.5, z + 0.09); }
      for (let k = 0; k < 6; k++) rebar(b, [X(8.1 + R() * 1.8), 23.95, w.z0 + R() * (w.z1 - w.z0)], [0, -1, 0], 0.2 + R() * 0.5, R, { droop: 0.1 });
      b.mat(MAT.CONCRETE_BOARD);
    }
    b.mat(MAT.CONCRETE_BOARD).tint(0.93, 0.91, 0.87).lm(6);
  }
  // nave face: spring cornice and the lintel's string course
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.9).lm(0).tess(4);
  { const L = [-56.05, ...PZ.flatMap((c) => [c - 0.7, c + 0.7]), 0]; for (let i = 0; i < L.length; i += 2) { B(7.72, 23.62, L[i], 8.0, 24.0, L[i + 1]); B(7.84, 17.86, L[i], 8.0, 18.0, L[i + 1]); B(7.9, 10.9, L[i], 8.0, 11.0, L[i + 1]); } }
  b.tess(1);
  // buttress fins on the roof walk at each pier line
  b.mat(MAT.CONCRETE_BOARD).tint(0.88, 0.86, 0.82).lm(4);
  for (const c of PZ) {
    if (west && c >= SIDE.collapse.z0 - 1 && c <= SIDE.collapse.z1 + 1) { prism(b, [[X(10), RW - 0.05, c - 0.35], [X(11.6), RW - 0.05, c - 0.35], [X(11.6), 22.2, c - 0.35], [X(10), 26.2, c - 0.35]], [0, 0, 0.7]); continue; }
    prism(b, [[X(10), RW - 0.05, c - 0.35], [X(11.6), RW - 0.05, c - 0.35], [X(11.6), 22.2, c - 0.35], [X(10), 26.2, c - 0.35]], [0, 0, 0.7]);
    b.collide(Math.min(X(10), X(11.6)), RW, c - 0.35, Math.max(X(10), X(11.6)), 26, c + 0.35);
  }
  // flashing / upstand where the roof walk meets the clerestory
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.55, 0.6, 0.63).lm(0).tess(4);
  for (const w of [{ z0: -56.05, z1: 0 }]) { const holes = cw.filter(isBreach); let runs = [[w.z0, -0.75]]; for (const h of holes) runs = runs.flatMap(([p, q]) => (h.z1 <= p || h.z0 >= q ? [[p, q]] : [[p, h.z0], [h.z1, q]])); for (const [p, q] of runs) B(10, RW, p, 10.08, RW + 0.35, q); }
  b.tess(1);
  b.pop();
  return { openings, cw: cw.map((w) => ({ ...w, breach: isBreach(w) })), wins };
}

// ---------------------------------------------------------------------------------------------------------------
// the south front above 10.2 and the GREAT WINDOW
export const GW = { x0: -6.5, x1: 6.5, y0: 11.5, y1: 27.5, cx: 0, cy: 19.0 };
export const headY = (x) => Math.min(GW.y1, intrados(Math.min(8, Math.abs(x))) - 0.45);
const gableY = (x) => roofTop(Math.min(Math.abs(x), 10.6)) + 1.1;

export function buildFront(b, lib) {
  const R = rng(5150), Z0 = -57.5, Z1 = -56;
  b.push();
  // behind the towers / over the galleries: doors at 11 (gallery) and 21 (roof walk)
  for (const sx of [1, -1]) {
    const X = (x) => sx * x;
    b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(5);
    const holes = [{ x0: 13.2, x1: 14.8, y0: GY, y1: 13.7 }, { x0: 13.2, x1: 14.8, y0: RW, y1: 23 }, { x0: 15.4, x1: 16.4, y0: 16.4, y1: 17.6 }].map((h) => mir(sx, h));
    wallX(b, Z0, Z1, Math.min(X(10.6), X(18.5)), Math.max(X(10.6), X(18.5)), GS, 22.15, holes);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.8).lm(0);
    bx(b, X(13.2), 13.7, Z1, X(14.8), 13.95, Z1 + 0.12);          // door hood inside the gallery
    if (sx < 0) {   // the west gallery door: bricked up, from the tower side
      b.mat(MAT.BRICK).tint(0.85, 0.8, 0.78).lm(8);
      bx(b, X(13.2), GY, Z0 + 0.15, X(14.8), 13.7, Z0 + 0.5);
      b.mat(MAT.CONCRETE_ROUGH).tint(0.6); bx(b, X(13.2), GY, Z0 + 0.5, X(14.8), GY + 0.05, Z1);
    }
    b.collide(Math.min(X(10.6), X(13.2)), GY, Z0, Math.max(X(10.6), X(13.2)), 22.15, Z1);
    b.collide(Math.min(X(14.8), X(18.5)), GY, Z0, Math.max(X(14.8), X(18.5)), 22.15, Z1);
  }
  b.mat(MAT.CONCRETE_BOARD).tint(0.95, 0.93, 0.88).lm(6);
  bx(b, -10.6, GS, Z0, 10.6, GW.y0, Z1);
  for (const sx of [1, -1]) prism(b, [[sx * 6.5, GW.y0, Z0], [sx * 10.6, GW.y0, Z0], [sx * 10.6, gableY(10.6), Z0], [sx * 6.5, gableY(6.5), Z0]], [0, 0, Z1 - Z0]);
  for (let x = -6.5; x < 6.5 - 1e-6; x += 0.5) {
    const xa = x, xc = x + 0.5, h = headY(Math.abs(xa) > Math.abs(xc) ? xa : xc);
    prism(b, [[xa, h, Z0], [xc, h, Z0], [xc, gableY(xc), Z0], [xa, gableY(xa), Z0]], [0, 0, Z1 - Z0]);
  }
  // coping of the gable
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.85).lm(0).tess(3);
  for (const sx of [1, -1]) bar(b, [sx * 10.75, gableY(10.6) + 0.12, (Z0 + Z1) / 2], [0, gableY(0) + 0.12, (Z0 + Z1) / 2], 1.8, 0.26);
  // porch face: string course, deep stepped frame round the window, sill
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.92, 0.9, 0.86).lm(0);
  bx(b, -10.5, GS, Z0 - 0.35, 10.5, 10.55, Z0);
  bx(b, -7.3, 10.85, Z0 - 0.75, 7.3, GW.y0, Z0);
  for (const sx of [1, -1]) { bx(b, sx * 6.5, GW.y0, Z0 - 0.6, sx * 7.3, headY(6.5) + 0.7, Z0); bx(b, sx * 7.3, GW.y0, Z0 - 0.3, sx * 7.9, headY(6.5) + 1.2, Z0); }
  for (let x = -6.5; x < 6.5 - 1e-6; x += 0.5) { const xa = x, xc = x + 0.5, h = headY(Math.abs(xa) > Math.abs(xc) ? xa : xc); bx(b, xa, h, Z0 - 0.6, xc, h + 0.7, Z0); }
  bx(b, -7.9, headY(6.5) + 0.7, Z0 - 0.3, 7.9, headY(0) + 1.2, Z0);
  // inner frame (nave side)
  bx(b, -7.1, GY, Z1, 7.1, GW.y0, Z1 + 0.45);
  for (const sx of [1, -1]) bx(b, sx * 6.5, GW.y0, Z1, sx * 7.1, headY(6.5), Z1 + 0.4);
  buildLattice(b, lib);
  b.pop();
}

// the shattered sun-lattice: rings, spokes and rays of deep concrete, much of it fallen, scraps of coloured glass
export const LATTICE = { rings: [[0.95, 0.34, 1.9], [2.7, 0.26, 1.5], [4.7, 0.4, 2.1], [6.25, 0.24, 1.3]] };
function buildLattice(b, lib) {
  const R = rng(1919), C = [GW.cx, GW.cy];
  const inside = (x, y, m = 0) => Math.abs(x) < 6.5 - m && y > GW.y0 + m && y < headY(x) - m;
  const pol = (x, y) => { let a = Math.atan2(y - C[1], x - C[0]) * 180 / Math.PI; if (a < 0) a += 360; return [a, Math.hypot(x - C[0], y - C[1])]; };
  const gone = (x, y, kind) => {
    const [a, r] = pol(x, y);
    if (a > 188 && a < 282 && r > 1.1) return R() < 0.93;                    // the great gap, lower left
    if (r < 2.0 && (a > 200 || a < 20)) return R() < 0.85;                    // the hub, smashed
    if (a > 22 && a < 58 && r > 3.3) return R() < 0.75;                       // a second gap, upper right
    if (a > 300 && a < 335 && r > 4.9) return R() < 0.6;                      // torn rays low right
    return R() < (kind === 'ray' ? 0.16 : 0.1);
  };
  const members = [];
  const add2 = (p0, p1, w, d, kind) => members.push({ p0, p1, w, d, kind });
  for (const [r, w, d] of LATTICE.rings) {
    const n = Math.max(10, Math.ceil(2 * Math.PI * r / 0.55));
    for (let k = 0; k < n; k++) {
      const a0 = k / n * 2 * Math.PI, a1 = (k + 1) / n * 2 * Math.PI;
      const p0 = [C[0] + Math.cos(a0) * r, C[1] + Math.sin(a0) * r], p1 = [C[0] + Math.cos(a1) * r, C[1] + Math.sin(a1) * r];
      if (!inside(p0[0], p0[1], 0.1) || !inside(p1[0], p1[1], 0.1)) continue;
      add2(p0, p1, w, d, 'ring');
    }
  }
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; add2([C[0] + Math.cos(a) * 0.95, C[1] + Math.sin(a) * 0.95], [C[0] + Math.cos(a) * 4.7, C[1] + Math.sin(a) * 4.7], 0.24, 1.6, 'spoke'); }
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) * Math.PI / 6; add2([C[0] + Math.cos(a) * 2.7, C[1] + Math.sin(a) * 2.7], [C[0] + Math.cos(a) * 4.7, C[1] + Math.sin(a) * 4.7], 0.18, 1.2, 'spoke'); }
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12; let r1 = 4.7; const dx = Math.cos(a), dy = Math.sin(a);
    while (inside(C[0] + dx * (r1 + 0.05), C[1] + dy * (r1 + 0.05))) r1 += 0.05;
    if (r1 - 4.7 < 0.3) continue;
    // rays are split at the outer ring so each half can fall on its own
    const rm = Math.min(6.25, r1);
    add2([C[0] + dx * 4.7, C[1] + dy * 4.7], [C[0] + dx * rm, C[1] + dy * rm], 0.2, 1.1, 'ray');
    if (r1 > 6.4) add2([C[0] + dx * 6.25, C[1] + dy * 6.25], [C[0] + dx * r1, C[1] + dy * r1], 0.2, 1.1, 'ray');
  }
  // predella band at the foot: a transom and short posts
  add2([-6.5, 12.95], [6.5, 12.95], 0.24, 1.5, 'frame');
  for (let x = -5.2; x <= 5.21; x += 1.3) add2([x, GW.y0], [x, 12.95], 0.2, 1.3, 'frame');
  const zMid = -56.75;
  const kept = [];
  for (const m of members) {
    const mx = (m.p0[0] + m.p1[0]) / 2, my = (m.p0[1] + m.p1[1]) / 2;
    let p0 = m.p0, p1 = m.p1;
    if (m.kind === 'frame' ? (mx < -1.5 && my < 13 && R() < 0.7) : gone(mx, my, m.kind)) {
      if (R() < 0.4 && m.kind !== 'ring') {   // a stub still standing out of its joint
        const t = 0.15 + R() * 0.3, fromStart = R() < 0.5; const a = fromStart ? m.p0 : m.p1, c = fromStart ? m.p1 : m.p0;
        p0 = a; p1 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
        m.stub = true;
      } else continue;
    }
    const d = sub([p1[0], p1[1], 0], [p0[0], p0[1], 0]), L = Math.hypot(d[0], d[1]), t = [d[0] / L, d[1] / L, 0], s = [-t[1], t[0], 0];
    const ext = m.kind === 'ring' ? m.w * 0.5 : 0.02;
    const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, zMid + (m.d > 1.7 ? 0.25 : 0)];
    b.mat(m.stub ? MAT.CONCRETE_SPALLED : MAT.CONCRETE_SMOOTH).tint(m.kind === 'ring' ? 0.98 : 0.92, m.kind === 'ring' ? 0.95 : 0.9, 0.86).lm(0).tess(2);
    obox(b, c, mul(t, L / 2 + ext), mul(s, m.w / 2), [0, 0, m.d / 2]);
    if (m.stub) { b.tess(1); for (let q = 0; q < 2; q++) rebar(b, [p1[0] + s[0] * (q - 0.5) * m.w * 0.5, p1[1] + s[1] * (q - 0.5) * m.w * 0.5, c[2] + (R() - 0.5) * m.d * 0.6], [t[0], t[1] - 0.3, (R() - 0.5) * 0.4], 0.2 + R() * 0.5, R, { droop: 0.4 }); }
    kept.push({ ...m, p0, p1 });
  }
  b.tess(1);
  // the hub boss: half of it hangs on
  b.mat(MAT.BRONZE).tint(0.8, 0.75, 0.6).lm(0);
  b.push().translate(C[0], C[1], zMid - 0.35).rotX(Math.PI / 2); b.cyl(0, -0.35, 0, 0.62, 0.35, { segs: 14 }); b.cyl(0, 0, 0, 0.42, 0.25, { segs: 12 }); b.pop();
  // glass: cells of the two outer bands where their frame survives
  const cols = { amber: [1.95, 1.05, 0.28], red: [1.6, 0.18, 0.14], blue: [0.7, 1.0, 1.45], pale: [1.5, 1.35, 0.9] };
  b.group(GROUP.GLASS).mat(0);
  const bands = [[0.95, 2.7, 12, 0], [2.7, 4.7, 24, 0], [4.7, 6.25, 24, 0.5]];
  for (const [r1, r2, n, off] of bands) for (let k = 0; k < n; k++) {
    const a0 = (k + off) / n * 2 * Math.PI, a1 = (k + 1 + off) / n * 2 * Math.PI, am = (a0 + a1) / 2, rm = (r1 + r2) / 2;
    const cx = C[0] + Math.cos(am) * rm, cy = C[1] + Math.sin(am) * rm; if (!inside(cx, cy, 0.4)) continue;
    const deg = am * 180 / Math.PI;
    if ((deg > 185 && deg < 285) || (deg > 20 && deg < 60 && rm > 3.3)) { if (R() < 0.9) continue; }
    if (R() < 0.4) continue;
    const col = deg > 60 && deg < 140 ? (R() < 0.7 ? cols.red : cols.amber) : deg > 285 && deg < 360 ? (R() < 0.7 ? cols.blue : cols.pale) : R() < 0.15 ? cols.blue : R() < 0.2 ? cols.red : cols.amber;
    b.tint(...col.map((c) => c * (0.85 + R() * 0.25)));
    const pt = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, zMid + 0.02];
    const ra = r1 + 0.16, rb = r2 - 0.16, d = 0.12 / rm, A0 = a0 + d, A1 = a1 - d;
    if (R() < 0.55) {   // whole pane (3 facets along the arc)
      for (let q = 0; q < 3; q++) { const u0 = A0 + (A1 - A0) * q / 3, u1 = A0 + (A1 - A0) * (q + 1) / 3; Q(b, pt(ra, u0), pt(rb, u0), pt(rb, u1), pt(ra, u1), [0, 0, 1]); }
    } else {          // shattered: shards still in the cames
      const ce = pt(ra + (rb - ra) * (0.3 + R() * 0.4), A0 + (A1 - A0) * (0.3 + R() * 0.4)); const ns = 2 + Math.floor(R() * 3);
      for (let q = 0; q < ns; q++) { const u = A0 + (A1 - A0) * R(), w = (A1 - A0) * (0.15 + R() * 0.3), rr = R() < 0.5 ? ra : rb; b.tri(pt(rr, u), pt(rr, Math.min(A1, u + w)), ce); }
    }
  }
  b.group(GROUP.OPAQUE);
}
