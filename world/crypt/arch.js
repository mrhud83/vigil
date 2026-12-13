// world/crypt/arch.js — the built shell of the crypt: walls, vaults, ceilings, floors, stairs and the walkable patches.
import { F, TOP, BASE, FC, HOLE, SP, CELLS, UC, UC_COLS_X, UC_COLS_Z, FOUND, GRATE, POOL, RS_DOOR, RS, STAIR, WINDOWS, WIN_HW, AW_DOOR, AW, BRICKED,
  AW_POOL, COR, COR_W, BR, RC, SH } from './layout.js';
import { slabMinus, wallX, wallZ, prism, hexa, tileFloor, fbm, sstep, clamp } from './util.js';

const PI = Math.PI, D2R = PI / 180;

// arch strips: the region between an elliptical arch (half width hw, springing at `spring`, rise) and `top`, extruded along an axis.
// axis 'z': the arch spans x around c, extruded z a0..a1. axis 'x': spans z around c, extruded x a0..a1.
export function archStrips(b, axis, c, hw, spring, rise, top, a0, a1, segs = 12) {
  const Y = (u) => spring + rise * Math.sqrt(Math.max(0, 1 - (u / hw) ** 2));
  for (let i = 0; i < segs; i++) {
    const u0 = -hw + (2 * hw * i) / segs, u1 = -hw + (2 * hw * (i + 1)) / segs;
    prism(b, axis, [[c + u0, Y(u0)], [c + u1, Y(u1)], [c + u1, top], [c + u0, top]], a0, a1);
  }
}
export const archY = (u, hw, spring, rise) => spring + rise * Math.sqrt(Math.max(0, 1 - (u / hw) ** 2));

// rubble slope of the fall: height of the walkable/visible surface
export function slopeY(x, z) {
  const t = z - HOLE.z0;                                   // metres north of the hole's south lip
  let y = F * sstep(-0.3, 13.6, t);
  const wall = Math.max(sstep(FC.x0 + 1.4, FC.x0, x), sstep(FC.x1 - 1.4, FC.x1, x));   // heaped against the side walls
  y += wall * 0.9 * (1 - sstep(10, 15, t)) * (t > 0 ? 1 : 0);
  y += (fbm(x * 0.55, z * 0.55, 21) - 0.5) * 0.7 * sstep(0.5, 3, t) + (fbm(x * 2.1, z * 2.1, 22) - 0.5) * 0.16;
  y += 0.35 * Math.exp(-((x + 3.6) ** 2 + (z + 23.5) ** 2) / 2.2) + 0.25 * Math.exp(-((x - 1.8) ** 2 + (z + 20.4) ** 2) / 1.4);   // lumps where slabs lie
  y = Math.min(y, t < 9 ? 0.02 : FC.ceil - 0.4);
  return Math.max(F, y);
}

export function buildArch(b, lib) {
  const { MAT, FLAG } = lib, R = lib.rng(9001);
  const conc = (t = 1, m = MAT.CONCRETE_BOARD) => b.mat(m).tint(t * 1.0, t * 0.98, t * 0.95);
  b.push();

  // =========================================================================================== (1) THE FALL
  {
    const { x0, x1, z0, z1, ceil } = FC;
    b.lm(10); conc(0.95);
    b.box(x0 - 1, BASE, z0 - 1, x0, TOP, z1 + 1);            // west
    b.box(x1, BASE, z0 - 1, x1 + 1, TOP, z1 + 1);            // east
    b.box(x0, BASE, z0 - 1, x1, TOP, z0);                    // south
    // north wall with the spine's arched mouth
    wallX(b, x0, x1, z1, z1 + 1, BASE, TOP, [{ a0: SP.x0, a1: SP.x1, y0: F, y1: SP.spring }]);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.92);
    archStrips(b, 'z', 0, 2.5, SP.spring, SP.crown - SP.spring, TOP, z1, z1 + 1, 10);
    // ceiling slab with the fallen hole; beams under it (snapped where the floor went)
    b.lm(8).mat(MAT.CONCRETE_SMOOTH).tint(0.88, 0.87, 0.85);
    slabMinus(b, x0 - 1, z0 - 1, x1 + 1, z1 + 1, ceil, TOP, [[HOLE.x0, HOLE.z0, HOLE.x1, HOLE.z1]]);
    b.mat(MAT.CONCRETE_BOARD).tint(0.9);
    for (const z of [-32.4, -19.0]) b.box(x0, ceil - 0.65, z - 0.25, x1, ceil + 0.05, z + 0.25);
    for (const x of [-4.5, 0.5]) { b.box(x - 0.25, ceil - 0.65, z0, x + 0.25, ceil + 0.05, HOLE.z0 - 0.02); b.box(x - 0.25, ceil - 0.65, HOLE.z1 + 0.02, x + 0.25, ceil + 0.05, z1); }
    // base slab + floor (mostly under rubble)
    b.mat(MAT.RUBBLE).tint(0.8).box(x0, BASE, z0, x1, F - 0.02, z1, '-y');
    // the slope surface (vertex lit, fine)
    b.push().flags(FLAG.VLIT).mat(MAT.RUBBLE).tint(0.95, 0.92, 0.88);
    b.field(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.4, 46, 63, (x, z) => slopeY(x, z));
    b.pop();
    // walkable: base floor + height grid
    b.floor(x0 + 0.05, z0 + 0.05, x1 - 0.05, z1 + 0.1, F, { surf: 'rubble' });
    const d = 0.25, nx = Math.round((x1 - x0) / d) + 1, nz = Math.round((z1 + 0.5 - z0) / d) + 1, data = [];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) data.push(+slopeY(x0 + i * d, z0 + k * d).toFixed(3));
    b.heights({ x0, z0, d, nx, nz, data, surf: 'rubble' });
  }

  // =========================================================================================== (2) THE SPINE
  {
    const { x0, x1, z0, z1, spring, crown } = SP;
    const doors = CELLS.map((c) => ({ a0: c - 0.6, a1: c + 0.6, y0: F, y1: -4.4 }));
    b.lm(10); conc(0.93);
    wallZ(b, z0, z1, x0 - 1, x0, BASE, TOP, doors);
    wallZ(b, z0, z1, x1, x1 + 1, BASE, TOP, doors);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.89, 0.86).lm(8);
    archStrips(b, 'z', 0, 2.5, spring, crown - spring, TOP, z0, z1, 12);
    // transverse ribs and pilasters between the cells
    b.mat(MAT.CONCRETE_BOARD).tint(0.86);
    for (const z of [-16.4, -11.5, -6.5, -1.6]) {
      archStrips(b, 'z', 0, 2.2, spring, crown - spring - 0.32, crown + 0.2, z - 0.25, z + 0.25, 10);
      b.box(x0, F, z - 0.25, x0 + 0.3, spring + 0.02, z + 0.25); b.box(x1 - 0.3, F, z - 0.25, x1, spring + 0.02, z + 0.25);
    }
    // floor: worn tiles with a gutter down the middle
    b.mat(MAT.RUBBLE).box(x0 - 1, BASE, z0, x1 + 1, F - 0.12, z1, '-y');
    tileFloor(b, R, x0, z0, -0.25, z1, F, { s: 0.6, mat: MAT.TILE_FLOOR, tint: [0.95, 0.9, 0.84], tj: 0.12, hj: 0.008, stagger: true, t: 0.05,
      missing: (x, z) => 0.02 + 0.25 * Math.exp(-((z + 15.5) ** 2) / 3) });
    tileFloor(b, R, 0.25, z0, x1, z1, F, { s: 0.6, mat: MAT.TILE_FLOOR, tint: [0.95, 0.9, 0.84], tj: 0.12, hj: 0.008, stagger: true, t: 0.05,
      missing: (x, z) => 0.02 + 0.25 * Math.exp(-((z + 15.5) ** 2) / 3) });
    b.push().flags(FLAG.NOTESS);
    b.mat(MAT.BASIN_STONE).tint(0.8).box(-0.15, F - 0.2, z0, 0.15, F - 0.1, z1, '-y');        // gutter
    b.mat(MAT.FLOOR_STONE).tint(1.1).box(-0.25, F - 0.1, z0, -0.15, F, z1, '-y').box(0.15, F - 0.1, z0, 0.25, F, z1, '-y');
    b.pop();
    b.floor(x0 + 0.05, z0 - 1.1, x1 - 0.05, z1 + 1.1, F, { surf: 'stone' });
    // the cells
    CELLS.forEach((c, ci) => {
      for (const side of [-1, 1]) {
        const deep = side > 0 && ci === 1;                    // E2: the stair that goes down further than it should
        const xa = side < 0 ? -6.5 : 3.5, xb = side < 0 ? -3.5 : 6.5, za = c - 1.3, zb = c + 1.3, ce = -3.6;
        conc(0.9 + 0.05 * ci);
        if (!deep) {
          b.box(side < 0 ? xa - 1 : xb, BASE, za - 1, side < 0 ? xa : xb + 1, TOP, zb + 1);
          b.box(Math.min(xa, xb) - (side < 0 ? 1 : 0), BASE, za - 1, Math.max(xa, xb) + (side > 0 ? 1 : 0), TOP, za);
          b.box(Math.min(xa, xb) - (side < 0 ? 1 : 0), BASE, zb, Math.max(xa, xb) + (side > 0 ? 1 : 0), TOP, zb + 1);
          b.mat(MAT.CONCRETE_ROUGH).tint(0.85).box(xa - (side < 0 ? 1 : 0), ce, za - 1, xb + (side > 0 ? 1 : 0), TOP, zb + 1);
          b.mat(MAT.RUBBLE).box(xa, BASE, za, xb, F - 0.06, zb, '-y');
          tileFloor(b, R, xa, za, xb, zb, F, { s: 0.6, mat: MAT.TILE_FLOOR, tint: [0.85, 0.8, 0.74], tj: 0.15, t: 0.05, missing: 0.06 });
          b.floor(xa + 0.05, za + 0.05, xb - 0.05, zb - 0.05, F, { surf: 'stone' });
          b.floor(side < 0 ? x0 - 1.1 : x1 - 0.1, c - 0.55, side < 0 ? x0 + 0.1 : x1 + 1.1, c + 0.55, F, { surf: 'stone' });   // through the door
        }
      }
    });
    buildDeepCell(b, lib, R);
  }

  // =========================================================================================== (3) THE UNDERCROFT
  {
    const { x0, x1, z0, z1, slab, rib } = UC;
    b.lm(10); conc(0.92);
    wallX(b, x0 - 1, x1 + 1.5, z0 - 1, z0, BASE, TOP, [{ a0: -2.0, a1: 2.0, y0: F, y1: -3.6 }]);
    wallX(b, x0 - 1, x1 + 1.5, z1, z1 + 1, BASE, TOP, [{ a0: COR.x0, a1: COR.x1, y0: F, y1: COR.top }, { a0: -0.15, a1: 0.15, y0: F + 1.45, y1: F + 1.75 }]);
    nicheWall(b, lib, R, -1);
    nicheWall(b, lib, R, +1);
    // ceiling, ribs, foundations, columns
    b.lm(6).mat(MAT.CONCRETE_SMOOTH).tint(0.86, 0.85, 0.83);
    slabMinus(b, x0 - 1, z0 - 1, x1 + 1.5, z1 + 1, slab, TOP, [[GRATE.x0, GRATE.z0, GRATE.x1, GRATE.z1]]);
    b.lm(6).mat(MAT.CONCRETE_BOARD).tint(0.84);
    for (const z of UC_COLS_Z) {
      const segs = (z - 0.25 < GRATE.z1 && z + 0.25 > GRATE.z0) ? [[x0, GRATE.x0], [GRATE.x1, x1]] : [[x0, x1]];
      for (const [a, c] of segs) b.box(a, rib, z - 0.25, c, slab + 0.05, z + 0.25);
    }
    for (const x of UC_COLS_X) {
      // the x-ribs meet the z-ribs: split around the crossings to avoid coplanar overlaps
      let za = z0;
      for (const z of UC_COLS_Z) { b.box(x - 0.25, rib, za, x + 0.25, slab + 0.05, z - 0.25); za = z + 0.25; }
      b.box(x - 0.25, rib, za, x + 0.25, slab + 0.05, z1);
    }
    b.lm(8).mat(MAT.CONCRETE_BOARD).tint(0.8, 0.79, 0.77);
    for (const [fx, fz] of FOUND) {
      b.box(fx - 1.8, F - 0.05, fz - 1.8, fx + 1.8, slab + 0.05, fz + 1.8);
      b.mat(MAT.CONCRETE_ROUGH).tint(0.75).box(fx - 2.0, F - 0.05, fz - 2.0, fx + 2.0, F + 0.45, fz + 2.0).mat(MAT.CONCRETE_BOARD).tint(0.8, 0.79, 0.77);
      b.collide(fx - 2.0, F, fz - 2.0, fx + 2.0, slab, fz + 2.0);
    }
    const cols = [];
    for (const x of UC_COLS_X) for (const z of UC_COLS_Z) {
      if (Math.abs(x) < 3 && z > 5 && z < 13) continue;                                      // the grate's four corners stay open
      if (FOUND.some(([fx, fz]) => Math.abs(x - fx) < 3 && Math.abs(z - fz) < 3.2)) continue;
      cols.push([x, z]);
    }
    for (const [x, z] of cols) column(b, lib, x, z, R);
    b.columns = cols;
    // floor and pool
    const P = POOL, pi = [P.x0 + P.band, P.z0 + P.band, P.x1 - P.band, P.z1 - P.band];
    b.mat(MAT.RUBBLE).tint(0.8);
    slabMinus(b, x0, z0, x1, z1, BASE, F - 0.08, [[P.x0, P.z0, P.x1, P.z1]], '-y');
    b.box(P.x0, BASE, P.z0, P.x1, P.bottom - 0.08, P.z1, '-y');
    b.mat(MAT.FLOOR_STONE).tint(0.85, 0.83, 0.8);
    slabMinus(b, P.x0, P.z0, P.x1, P.z1, P.bottom - 0.09, P.step, [pi], '-y');
    tileFloor(b, R, x0, z0, x1, z1, F, { s: 1.5, mat: MAT.TRAVERTINE, tint: [0.72, 0.7, 0.66], tj: 0.1, hj: 0.01, t: 0.08,
      skip: (x, z) => x > P.x0 - 0.02 && x < P.x1 + 0.02 && z > P.z0 - 0.02 && z < P.z1 + 0.02,
      tilt: (x, z) => (fbm(x * 0.3, z * 0.3, 5) > 0.66 ? 0.03 : 0), missing: (x, z) => (fbm(x * 0.25, z * 0.25, 6) > 0.7 ? 0.25 : 0.015) });
    tileFloor(b, R, pi[0], pi[1], pi[2], pi[3], P.bottom, { s: 1.5, mat: MAT.FLOOR_STONE, tint: [0.6, 0.58, 0.52], tj: 0.15, hj: 0.02, t: 0.08, missing: 0.12, bed: MAT.SOIL });
    b.water(P.x0, P.z0, P.x1, P.z1, P.y, { kind: 'pool', tint: [1.0, 0.95, 0.85] });
    // walkable
    b.floor(x0 + 0.05, z0 + 0.05, x1 - 0.05, P.z0, F); b.floor(x0 + 0.05, P.z1, x1 - 0.05, z1 - 0.05, F);
    b.floor(x0 + 0.05, P.z0 - 0.02, P.x0, P.z1 + 0.02, F); b.floor(P.x1, P.z0 - 0.02, x1 - 0.05, P.z1 + 0.02, F);
    b.floor(P.x0 - 0.02, P.z0 - 0.02, P.x1 + 0.02, P.z1 + 0.02, P.step, { surf: 'water' });
    b.floor(pi[0] - 0.02, pi[1] - 0.02, pi[2] + 0.02, pi[3] + 0.02, P.bottom, { surf: 'water' });
    b.floor(-2.0 + 0.05, z0 - 1.1, 2.0 - 0.05, z0 + 0.1, F);                         // spine door
    b.floor(x1 - 0.1, RS_DOOR.z0 + 0.05, x1 + 1.6, RS_DOOR.z1 - 0.05, F);            // reserve door
    b.floor(COR.x0 + 0.05, z1 - 0.1, COR.x1 - 0.05, z1 + 1.1, F);                     // corridor door
  }

  // =========================================================================================== (4) THE RESERVE
  {
    const { x0, x1, z0, z1, ceil } = RS;
    b.lm(10); conc(0.95);
    wallX(b, 17, 35.5, z1, z1 + 1, BASE, TOP);
    wallZ(b, -0.75, z1 + 1, x1, x1 + 1.5, BASE, TOP);
    // the south wall (the areaway's north wall) with the lunettes and the door
    const ops = WINDOWS.map((w) => ({ a0: w - WIN_HW, a1: w + WIN_HW, y0: BASE, y1: TOP })).concat([{ a0: AW_DOOR.x0, a1: AW_DOOR.x1, y0: F, y1: AW_DOOR.top }]);
    b.lm(14);
    wallX(b, 17, x1, -0.75, z0, BASE, TOP, ops);
    for (const w of WINDOWS) {
      prism(b, 'x', [[-0.75, BASE], [z0, BASE], [z0, -1.96], [-0.75, -1.45]], w - WIN_HW, w + WIN_HW);
      prism(b, 'x', [[-0.75, -0.75], [z0, -1.26], [z0, TOP], [-0.75, TOP]], w - WIN_HW, w + WIN_HW);
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.92);
      prism(b, 'x', [[z0, -1.26], [2.9, -1.8], [2.9, TOP], [z0, TOP]], w - WIN_HW, w + WIN_HW);
      conc(0.95);
    }
    // ceiling
    b.lm(6).mat(MAT.CONCRETE_SMOOTH).tint(0.88);
    slabMinus(b, 17, z0, x1 + 1.5, z1 + 1, ceil, TOP, [[STAIR.x0, STAIR.z0, STAIR.x1, STAIR.z1], ...WINDOWS.map((w) => [w - WIN_HW, z0, w + WIN_HW, 2.9])]);
    // north-south beams between the light lanes (never across them)
    b.mat(MAT.CONCRETE_BOARD).tint(0.86);
    const lanes = [18.5, ...WINDOWS.slice(0, -1).map((w, i) => (w + WINDOWS[i + 1]) / 2), (WINDOWS[5] + 34) / 2];
    for (const x of lanes.slice(1)) {
      if (x > STAIR.x0 - 0.3 && x < STAIR.x1 + 0.3) { b.box(x - 0.22, ceil - 0.55, z0, x + 0.22, ceil + 0.05, STAIR.z0); b.box(x - 0.22, ceil - 0.55, STAIR.z1, x + 0.22, ceil + 0.05, z1); }
      else b.box(x - 0.22, ceil - 0.55, z0, x + 0.22, ceil + 0.05, z1);
    }
    // floor
    b.mat(MAT.RUBBLE).box(x0, BASE, z0, x1, F - 0.08, z1, '-y');
    tileFloor(b, R, x0, z0, x1, z1, F, { s: 2.0, sizeZ: 2.0, mat: MAT.CONCRETE_SMOOTH, tint: [0.98, 0.96, 0.92], tj: 0.06, hj: 0.004, t: 0.08, joint: 0.01,
      skip: (x, z) => x > STAIR.x0 && x < STAIR.x1 && z > STAIR.z0 && z < STAIR.z1 });
    // the stair from the transept (HOLE_STAIR): solid flight with side walls
    const n = 32, run = (STAIR.x1 - STAIR.x0) / n, rise = -F / n;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9);
    for (let i = 0; i < n; i++) {
      const xa = STAIR.x0 + i * run, ya = F + (i + 1) * rise;
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.9).box(xa, F, STAIR.z0 + 0.25, xa + run, ya - 0.04, STAIR.z1 - 0.25, '-y');
      b.mat(MAT.TRAVERTINE).tint(0.8 + R() * 0.1, 0.78, 0.72).box(xa - 0.02, ya - 0.04, STAIR.z0 + 0.25, xa + run, ya, STAIR.z1 - 0.25, '-y');   // nosing slab
    }
    b.mat(MAT.CONCRETE_BOARD).tint(0.88).lm(10);
    for (const [za, zb] of [[STAIR.z0, STAIR.z0 + 0.25], [STAIR.z1 - 0.25, STAIR.z1]]) prism(b, 'z', [[STAIR.x0 - 0.3, F], [STAIR.x1, F], [STAIR.x1, 0.95], [STAIR.x0 - 0.3, F + 0.75]], za, zb);
    b.collide(STAIR.x0 - 0.3, F, STAIR.z0, STAIR.x1, 1, STAIR.z0 + 0.25).collide(STAIR.x0 - 0.3, F, STAIR.z1 - 0.25, STAIR.x1, 1, STAIR.z1);
    // walkable
    b.floor(x0 + 0.05, z0 + 0.05, x1 - 0.05, STAIR.z0, F); b.floor(x0 + 0.05, STAIR.z1, x1 - 0.05, z1 - 0.05, F);
    b.floor(x0 + 0.05, STAIR.z0 - 0.02, STAIR.x0 + 0.02, STAIR.z1 + 0.02, F); b.floor(STAIR.x1 - 0.02, STAIR.z0 - 0.02, x1 - 0.05, STAIR.z1 + 0.02, F);
    b.ramp(STAIR.x0 - 0.05, STAIR.z0 + 0.3, STAIR.x1, STAIR.z1 - 0.3, F, 0, 'x', { surf: 'stone' });
    b.floor(AW_DOOR.x0 + 0.05, -0.85, AW_DOOR.x1 - 0.05, z0 + 0.1, F);
  }

  // =========================================================================================== (5) THE AREAWAY
  {
    const { x0, x1, z0, z1, parapet } = AW;
    b.lm(10); conc(1.0);
    wallZ(b, z0 - 1, z1, 17, x0, BASE, TOP, [{ a0: BRICKED.z0, a1: BRICKED.z1, y0: F, y1: BRICKED.top }]);
    b.lm(8);
    b.box(17, BASE, z0 - 1, x1 + 1, parapet, z0);
    b.box(x1, BASE, z0, x1 + 1, parapet, 0.75);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95).box(16.9, parapet, z0 - 1.08, x1 + 1.08, parapet + 0.14, z0 + 0.06).box(x1 - 0.06, parapet, z0, x1 + 1.08, parapet + 0.14, 0.75);
    // the bricked door: deep reveal and a heavy lintel, brick infill flush with the inside (the reserve never sees it: it is solid)
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9).box(x0, BRICKED.top, BRICKED.z0 - 0.3, x0 + 0.18, BRICKED.top + 0.45, BRICKED.z1 + 0.3);
    b.box(x0, F, BRICKED.z0 - 0.3, x0 + 0.14, BRICKED.top, BRICKED.z0).box(x0, F, BRICKED.z1, x0 + 0.14, BRICKED.top, BRICKED.z1 + 0.3);
    b.mat(MAT.BRICK).tint(0.9, 0.85, 0.82).box(x0 - 0.3, F, BRICKED.z0, x0 - 0.12, BRICKED.top, BRICKED.z1);
    b.mat(MAT.CONCRETE_ROUGH).box(x0 - 0.6, BASE, BRICKED.z0, x0 - 0.3, BRICKED.top, BRICKED.z1);
    // floor base (ground is dressed in garden.js)
    // floor base with the sunken basin (ground and basin lining are dressed in garden.js); walkable all round the basin's coping
    const Q = AW_POOL, cp = 0.32;
    b.mat(MAT.SOIL).tint(0.9);
    slabMinus(b, 17, z0 - 1, x1 + 1, z1, BASE, F - 0.1, [[Q.x0 - cp, Q.z0 - cp, Q.x1 + cp, Q.z1 + cp]], '-y');
    b.mat(MAT.BASIN_STONE).tint(0.7).box(Q.x0 - cp, BASE, Q.z0 - cp, Q.x1 + cp, Q.y - 1.0, Q.z1 + cp, '-y');
    b.floor(x0 + 0.05, z0 + 0.05, x1 - 0.05, Q.z0 - cp, F, { surf: 'soil' }); b.floor(x0 + 0.05, Q.z1 + cp, x1 - 0.05, z1 - 0.05, F, { surf: 'soil' });
    b.floor(x0 + 0.05, Q.z0 - cp - 0.02, Q.x0 - cp, Q.z1 + cp + 0.02, F, { surf: 'soil' }); b.floor(Q.x1 + cp, Q.z0 - cp - 0.02, x1 - 0.05, Q.z1 + cp + 0.02, F, { surf: 'soil' });
  }

  // =========================================================================================== (6) BELOW THE COLOSSUS
  buildDeep(b, lib, R);
  b.pop();
}

// ---- undercroft column: plinth, octagonal shaft, flared square capital
function column(b, lib, x, z, R) {
  const { MAT } = lib, top = UC.rib, cap0 = -3.95;
  const wet = POOL.x0 < x && x < POOL.x1 && POOL.z0 < z && z < POOL.z1, y0 = wet ? POOL.bottom - 0.1 : F - 0.05;
  b.push().lm(8);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.78, 0.77, 0.74).box(x - 0.62, y0, z - 0.62, x + 0.62, F + 0.32, z + 0.62);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.8, 0.79, 0.76).box(x - 0.56, F + 0.32, z - 0.56, x + 0.56, F + 0.4, z + 0.56);
  b.mat(MAT.CONCRETE_BOARD).tint(0.9 + R() * 0.08, 0.88, 0.84);
  prism(b, 'y', Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * PI / 4; return [x + Math.cos(a) * 0.46, z + Math.sin(a) * 0.46]; }), F + 0.38, cap0 + 0.02);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.86).box(x - 0.47, cap0, z - 0.47, x + 0.47, cap0 + 0.16, z + 0.47);
  hexa(b, [[x - 0.47, cap0 + 0.16, z - 0.47], [x - 0.47, cap0 + 0.16, z + 0.47], [x + 0.47, cap0 + 0.16, z + 0.47], [x + 0.47, cap0 + 0.16, z - 0.47],
    [x - 1.05, top - 0.12, z - 1.05], [x - 1.05, top - 0.12, z + 1.05], [x + 1.05, top - 0.12, z + 1.05], [x + 1.05, top - 0.12, z - 1.05]]);
  b.box(x - 1.1, top - 0.12, z - 1.1, x + 1.1, top + 0.02, z + 1.1);
  b.pop();
  b.collide(x - 0.62, F - 1, z - 0.62, x + 0.62, -2.5, z + 0.62);
}

// ---- the niche walls of the undercroft (side -1 = west, +1 = east)
const TIERS = [[0.55, 1.2], [1.45, 2.1], [2.35, 3.0]];
export const NICHES = [];
function nicheWall(b, lib, R, side) {
  const { MAT } = lib, { z0, z1 } = UC, face = side * 17, back = face + side * 0.42, outer = face + side * (side > 0 ? 1.5 : 1);
  const xa = Math.min(back, outer), xb = Math.max(back, outer), fa = Math.min(face, back), fb = Math.max(face, back);
  b.push().lm(10).mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.85);
  // solid back wall (the east one has the reserve door)
  if (side > 0) wallZ(b, z0 - 1, z1 + 1, xa, xb, BASE, TOP, [{ a0: RS_DOOR.z0, a1: RS_DOOR.z1, y0: F, y1: RS_DOOR.top }]);
  else b.box(xa, BASE, z0 - 1, xb, TOP, z1 + 1);
  // the lining: bands across, mullions between niches
  const skipZ = side > 0 ? [RS_DOOR.z0 - 0.5, RS_DOOR.z1 + 0.5] : null;
  const runs = skipZ ? [[z0, skipZ[0]], [skipZ[1], z1]] : [[z0, z1]];
  const bands = [[F - 0.05, F + TIERS[0][0]], [F + TIERS[0][1], F + TIERS[1][0]], [F + TIERS[1][1], F + TIERS[2][0]], [F + TIERS[2][1], UC.slab + 0.05]];
  if (side > 0) {   // door reveal in the lining
    b.box(fa, F - 0.05, skipZ[0], fb, UC.slab + 0.05, RS_DOOR.z0, '').box(fa, F - 0.05, RS_DOOR.z1, fb, UC.slab + 0.05, skipZ[1]);
    b.box(fa, RS_DOOR.top, RS_DOOR.z0, fb, UC.slab + 0.05, RS_DOOR.z1);
  }
  for (const [ra, rb] of runs) {
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.84, 0.83, 0.8);
    for (const [ya, yb] of bands) b.box(fa, ya, ra, fb, yb, rb);
    const n = Math.floor((rb - ra) / 1.0), pitch = (rb - ra) / n, w = 0.7;
    b.mat(MAT.CONCRETE_BOARD).tint(0.88, 0.86, 0.83);
    for (const [ta, tb] of TIERS) {
      for (let i = 0; i <= n; i++) {
        const zc = ra + i * pitch, m0 = i === 0 ? ra : zc - (pitch - w) / 2, m1 = i === n ? rb : zc + (pitch - w) / 2;
        b.box(fa, F + ta, m0, fb, F + tb, m1);
      }
      for (let i = 0; i < n; i++) NICHES.push({ side, x: face, z: ra + (i + 0.5) * pitch, y0: F + ta, y1: F + tb, w, d: 0.42 });
    }
  }
  b.pop();
}

// ---- E2: a cell whose stair goes down under the floor, under its own back wall, to an iron door
function buildDeepCell(b, lib, R) {
  const { MAT } = lib, c = CELLS[1], za = c - 1.3, zb = c + 1.3, ce = -3.6;
  const tz0 = c - 0.6, tz1 = c + 0.6, sx0 = 4.6, n = 15, run = 0.3, rise = 0.2, sx1 = sx0 + n * run, yb = F - n * rise;   // stair 4.6 → 9.1, F → -9.4
  b.push().lm(10).mat(MAT.CONCRETE_BOARD).tint(0.86, 0.85, 0.82);
  // cell shell (back wall at x 6.5..7.5 has the tunnel mouth under it)
  b.box(2.5, BASE, za - 1, 7.5, TOP, za); b.box(2.5, BASE, zb, 7.5, TOP, zb + 1);
  b.box(6.5, F, za, 7.5, TOP, tz0); b.box(6.5, F, tz1, 7.5, TOP, zb); b.box(6.5, F + 0.9, tz0, 7.5, TOP, tz1);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.82).box(3.5, ce, za, 6.5, TOP, zb);
  // floor of the cell: ledges either side of the trench
  b.mat(MAT.RUBBLE).box(3.5, BASE, za, 4.6, F - 0.06, zb, '-y');
  tileFloor(b, R, 3.5, za, 4.6, zb, F, { s: 0.6, mat: MAT.TILE_FLOOR, tint: [0.85, 0.8, 0.74], t: 0.05 });
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.8).box(4.6, -10.6, za, 6.5, F, tz0).box(4.6, -10.6, tz1, 6.5, F, zb);
  b.floor(3.55, za + 0.05, 4.65, zb - 0.05, F); b.floor(2.4, c - 0.55, 3.6, c + 0.55, F);
  b.floor(4.6, za + 0.05, 6.45, tz0, F); b.floor(4.6, tz1, 6.45, zb - 0.05, F);
  // the trench and the tunnel
  b.mat(MAT.CONCRETE_BOARD).tint(0.78);
  b.box(4.6, -10.6, tz0 - 1, 6.5, F + 0.01, tz0); b.box(4.6, -10.6, tz1, 6.5, F + 0.01, tz1 + 1);
  b.box(6.5, -10.6, tz0 - 1, 10.6, F + 1.2, tz0); b.box(6.5, -10.6, tz1, 10.6, F + 1.2, tz1 + 1);
  for (let i = 0; i < n; i++) {
    const xa = sx0 + i * run, y = F - (i + 1) * rise;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.75 - i * 0.012).box(xa, -10.6, tz0, xa + run, y, tz1, '-y');
    // tunnel ceiling steps down with the stair beyond the back wall
    if (xa >= 7.5) b.mat(MAT.CONCRETE_ROUGH).tint(0.7).box(xa, y + 2.25, tz0 - 0.05, xa + run + 0.01, F + 1.2, tz1 + 0.05);
  }
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.6).box(sx1, -10.6, tz0, 10.0, yb, tz1, '-y');
  b.mat(MAT.CONCRETE_ROUGH).tint(0.7).box(sx1, yb + 2.25, tz0 - 0.05, 10.6, F + 1.2, tz1 + 0.05);
  b.mat(MAT.CONCRETE_BOARD).tint(0.7).box(10.0, -10.6, tz0 - 0.5, 10.8, F + 1.2, tz1 + 0.5);
  // the iron door at the bottom
  b.mat(MAT.IRON_PAINTED).tint(0.9).box(9.94, yb, tz0 + 0.12, 10.0, yb + 2.0, tz1 - 0.12);
  b.mat(MAT.RUST_STEEL).box(9.9, yb + 0.95, tz0 + 0.25, 9.94, yb + 1.05, tz0 + 0.5);
  for (const y of [yb + 0.3, yb + 1.7]) b.mat(MAT.RUST_STEEL).box(9.92, y, tz0 + 0.12, 9.96, y + 0.08, tz1 - 0.12);
  b.ramp(sx0 - 0.02, tz0 + 0.05, sx1, tz1 - 0.05, F, yb, 'x');
  b.floor(sx1 - 0.02, tz0 + 0.05, 9.95, tz1 - 0.05, yb);
  b.pop();
  b.deepCell = { tz0, tz1, sx0, sx1, yb };
}

// ---- corridor, round chamber, secret stair
function buildDeep(b, lib, R) {
  const { MAT } = lib;
  b.push().lm(10).mat(MAT.CONCRETE_BOARD).tint(0.86, 0.85, 0.83);
  // corridor (north leg) and its west leg to the stair
  b.box(COR.x1, BASE, UC.z1 + 0.5, COR.x1 + 1, TOP, COR.z1 + 1);
  wallZ(b, UC.z1 + 1, COR_W.z0, COR.x0 - 1, COR.x0, BASE, TOP, [{ a0: BR.z0, a1: BR.z1, y0: F, y1: -4.2 }]);
  b.box(1.05, BASE, COR.z1, COR.x1 + 0.5, TOP, COR.z1 + 1);
  b.box(1.05, BASE, COR_W.z0 - 1, COR.x0, TOP, COR_W.z0);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.8);
  b.box(COR.x0 - 0.05, COR.top, UC.z1 + 0.9, COR.x1 + 0.05, TOP, COR.z1 + 0.05);
  b.box(1.25, COR.top, COR_W.z0 - 0.05, COR.x0 + 0.01, TOP, COR_W.z1 + 0.05);
  // branch to the round chamber
  b.mat(MAT.CONCRETE_BOARD).tint(0.84).box(BR.x0, BASE, BR.z0 - 1, BR.x1, TOP, BR.z0).box(BR.x0, BASE, BR.z1, BR.x1, TOP, BR.z1 + 1);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.8).box(BR.x0, -4.2, BR.z0 - 0.05, BR.x1 + 0.01, TOP, BR.z1 + 0.05);
  // floors
  b.mat(MAT.RUBBLE).box(COR.x0, BASE, UC.z1 + 1, COR.x1, F - 0.06, COR.z1, '-y').box(1.0, BASE, COR_W.z0, COR.x0, F - 0.06, COR_W.z1, '-y').box(BR.x0, BASE, BR.z0, BR.x1, F - 0.06, BR.z1, '-y');
  tileFloor(b, R, COR.x0, UC.z1 + 1, COR.x1, COR.z1, F, { s: 0.5, sizeZ: 0.75, mat: MAT.FLOOR_STONE, tint: [1.1, 1.05, 1.0], t: 0.05, tj: 0.12 });
  tileFloor(b, R, 1.0, COR_W.z0, COR.x0, COR_W.z1, F, { s: 0.75, sizeZ: 0.6, mat: MAT.FLOOR_STONE, tint: [1.1, 1.05, 1.0], t: 0.05, tj: 0.12 });
  tileFloor(b, R, BR.x0, BR.z0, BR.x1, BR.z1, F, { s: 0.75, sizeZ: 0.6, mat: MAT.FLOOR_STONE, tint: [1.1, 1.05, 1.0], t: 0.05, tj: 0.12 });
  b.floor(COR.x0 + 0.05, UC.z1 + 0.9, COR.x1 - 0.05, COR.z1 - 0.05, F);
  b.floor(COR_W.x0, COR_W.z0 + 0.05, COR.x0 + 0.1, COR_W.z1 - 0.05, F);
  b.floor(BR.x0 - 0.4, BR.z0 + 0.05, BR.x1 + 0.1, BR.z1 - 0.05, F);

  // ---- the round chamber: 16 facets, dome of flat rings, rings of stone in the floor
  const { cx, cz, r } = RC, N = 16, ap = r, half = ap * Math.tan(PI / N) + 0.06;
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9).lm(12);
  for (let k = 0; k < N; k++) {
    const th = (k * 2 * PI) / N;   // outward normal angle (0 = +x)
    b.push().translate(cx + Math.cos(th) * ap, 0, cz + Math.sin(th) * ap).rotY(-th);
    // local frame: +x = outward, z = along the facet
    if (k === 0) {        // the door (east)
      b.box(0, BASE, -half, 0.6, RC.wall, -0.62).box(0, BASE, 0.62, 0.6, RC.wall, half).box(0, -4.2, -0.62, 0.6, RC.wall, 0.62);
      b.mat(MAT.BRONZE).tint(0.8).box(-0.03, -4.25, -0.66, 0.02, -4.2, 0.66).mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9);
    } else if (k === 4) { // north: the slot from the stair's light well
      b.box(0, BASE, -half, 0.4, RC.wall, -0.32).box(0, BASE, 0.32, 0.4, RC.wall, half).box(0, BASE, -0.32, 0.4, F + 0.04, 0.32);
    } else if (k === 12) { // south: the peep slot from the undercroft
      b.box(0, BASE, -half, 0.6, RC.wall, -0.15).box(0, BASE, 0.15, 0.6, RC.wall, half).box(0, BASE, -0.15, 0.6, F + 1.45, 0.15).box(0, F + 1.75, -0.15, 0.6, RC.wall, 0.15);
    } else b.box(0, BASE, -half, 0.6, RC.wall, half);
    b.pop();
  }
  // peep tube through the void to the undercroft wall
  b.mat(MAT.CONCRETE_ROUGH).tint(0.7).box(-0.4, F + 1.3, UC.z1 + 0.95, -0.15, F + 1.9, cz - r - 0.1).box(0.15, F + 1.3, UC.z1 + 0.95, 0.4, F + 1.9, cz - r - 0.1)
    .box(-0.15, F + 1.3, UC.z1 + 0.95, 0.15, F + 1.45, cz - r - 0.1).box(-0.15, F + 1.75, UC.z1 + 0.95, 0.15, F + 1.9, cz - r - 0.1);
  // dome: rings of flat facets from the wall top to the crown
  b.mat(MAT.CONCRETE_SMOOTH).tint(1.0, 0.98, 0.94).lm(8);
  const rings = [[r, RC.wall], [r * 0.88, RC.wall + 0.55], [r * 0.7, RC.wall + 1.0], [r * 0.46, RC.wall + 1.38], [r * 0.2, RC.crown - 0.04], [0.0, RC.crown]];
  const vtx = (rr, k) => { const a = ((k + 0.5) * 2 * PI) / N, s = rr / Math.cos(PI / N); return [cx + Math.cos(a) * s, 0, cz + Math.sin(a) * s]; };
  for (let i = 0; i < rings.length - 1; i++) {
    const [r0, y0] = rings[i], [r1, y1] = rings[i + 1];
    for (let k = 0; k < N; k++) {
      const a = vtx(r0, k - 1), c = vtx(r0, k), d = vtx(r1, k), e = vtx(r1, k - 1);
      // facing down/in: winding so the normal points into the room
      if (r1 > 0) b.quad([d[0], y1, d[2]], [e[0], y1, e[2]], [a[0], y0, a[2]], [c[0], y0, c[2]]);
      else b.tri([a[0], y0, a[2]], [c[0], y0, c[2]], [cx, y1, cz]);
    }
  }
  b.mat(MAT.CONCRETE_ROUGH).tint(0.8).box(cx - 6.2, RC.crown - 0.02, cz - 6.2, cx + 6.2, TOP, SH.cz - SH.r - 0.05);
  // the floor rings
  b.mat(MAT.CONCRETE_ROUGH).box(cx - 5.9, BASE, cz - 5.9, cx + 5.9, F - 0.015, cz + 5.9, '-y');
  const fr = [[0, 0.95, MAT.MARBLE_BLACK, [1.2, 1.2, 1.2], 0], [0.95, 1.05, MAT.BRONZE, [1.3, 1.15, 0.9], 0.004], [1.05, 2.5, MAT.TRAVERTINE, [1.15, 1.12, 1.05], 0],
    [2.5, 2.58, MAT.BRONZE, [1.2, 1.1, 0.9], 0.004], [2.58, 3.9, MAT.MARBLE_BLACK, [1.1, 1.1, 1.1], 0], [3.9, 3.96, MAT.BRONZE, [1.2, 1.1, 0.9], 0.004], [3.96, r + 0.35, MAT.TRAVERTINE, [1.1, 1.07, 1.0], 0]];
  const M = 32;
  for (const [ra, rb, m, t, lift] of fr) {
    b.mat(m).tint(...t).lm(ra < 1 ? 16 : 10);
    for (let k = 0; k < M; k++) {
      const a0 = (k * 2 * PI) / M, a1 = ((k + 1) * 2 * PI) / M, y = F + lift;
      const p = (rr, a) => [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr];
      if (ra === 0) b.tri(p(rb, a1), p(rb, a0), [cx, y, cz]);
      else b.quad(p(ra, a1), p(rb, a1), p(rb, a0), p(ra, a0));
    }
  }
  for (const [a, c] of [[4.9, 1.6], [4.4, 2.7], [3.65, 3.65], [2.7, 4.4], [1.6, 4.9]]) b.floor(cx - a, cz - c, cx + a, cz + c, F);
  b.floor(cx + r - 0.6, BR.z0 + 0.05, BR.x0 + 0.2, BR.z1 - 0.05, F);

  // ---- the secret stair: a 12-sided shaft, an open eye down the middle (the light well), a spiral of treads
  const S = SH, NS = 12, sh = S.r * Math.tan(PI / NS) + 0.09;
  b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.85).lm(10);
  for (let k = 0; k < NS; k++) {
    const th = (k * 2 * PI) / NS, deg = Math.round(th / D2R);
    b.push().translate(S.cx + Math.cos(th) * S.r, 0, S.cz + Math.sin(th) * S.r).rotY(-th);
    if (deg === 0 || deg === 30 || deg === 330) b.box(0, COR.top, -sh, 0.4, TOP, sh);              // the corridor comes in from the east
    else if (deg === 270) b.box(0, RC.wall, -sh, 0.4, TOP, sh);                                        // below: the chamber's north facet (with the slot)
    else b.box(0, BASE, -sh, 0.4, TOP, sh);
    b.pop();
  }
  b.mat(MAT.TRAVERTINE).tint(1.25, 1.22, 1.15).box(S.cx - 1.5, BASE, S.cz - 1.5, S.cx + 1.5, F, S.cz + 1.5, '-y');
  const stepY = -F / S.treads, ang = (i) => (S.start + i * S.deg) * D2R;
  b.mat(MAT.CONCRETE_SMOOTH).lm(0);
  for (let i = 0; i < S.treads; i++) {
    const a0 = ang(i) - 2 * D2R, a1 = ang(i + 1) + 2 * D2R, y = F + (i + 1) * stepY, ri = S.eye, ro = S.r + 0.04;
    const P = (rr, a, yy) => [S.cx + Math.cos(a) * rr, yy, S.cz + Math.sin(a) * rr];
    b.tint(0.82 + 0.1 * Math.sin(i * 1.7), 0.8, 0.76);
    // bottom ring CCW seen from above: (ri,a0) → (ri,a1) → (ro,a1) → (ro,a0) ... z = sin: angle increasing is CCW seen from below, so reverse
    hexa(b, [P(ri, a0, y - 0.12), P(ri, a1, y - 0.12), P(ro, a1, y - 0.12), P(ro, a0, y - 0.12), P(ri, a0, y), P(ri, a1, y), P(ro, a1, y), P(ro, a0, y)]);   // thin treads: light filters between them
  }
  b.lm(10);
  // a bronze handrail spiralling round the eye
  const rail = []; for (let t = 0; t <= S.treads * S.deg; t += 6) { const a = (S.start + t) * D2R, y = F + (t / S.deg) * stepY + 0.92; rail.push([S.cx + Math.cos(a) * (S.eye + 0.03), y, S.cz + Math.sin(a) * (S.eye + 0.03)]); }
  b.mat(MAT.BRONZE).tint(0.9, 0.8, 0.6).tube(rail, 0.025, { segs: 6 });
  for (let i = 1; i < S.treads; i += 2) { const a = ang(i + 0.5), y = F + (i + 1) * stepY; b.tube([[S.cx + Math.cos(a) * (S.eye + 0.03), y, S.cz + Math.sin(a) * (S.eye + 0.03)], [S.cx + Math.cos(a) * (S.eye + 0.03), y + 0.92, S.cz + Math.sin(a) * (S.eye + 0.03)]], 0.012, { segs: 5 }); }
  // walkable: the landing + half-turn height grids (one value per cell: no overlap inside each window)
  b.floor(S.cx - S.r + 0.05, S.cz - S.r + 0.05, S.cx + S.r - 0.05, S.cz + S.r - 0.05, F);
  b.floor(S.cx + S.r - 0.1, COR_W.z0 + 0.05, COR_W.x0 + 0.3, COR_W.z1 - 0.05, F);
  const total = S.treads * S.deg, d = 0.08, n = Math.ceil((2 * S.r) / d) + 1, gx0 = S.cx - S.r, gz0 = S.cz - S.r;
  for (let j = 0; j * 180 < total + 30; j++) {
    const data = [];
    for (let kz = 0; kz < n; kz++) for (let kx = 0; kx < n; kx++) {
      const x = gx0 + kx * d - S.cx, z = gz0 + kz * d - S.cz, rr = Math.hypot(x, z);
      let v = -100;
      if (rr > S.eye - 0.02 && rr < S.r - 0.22) {
        const th = ((Math.atan2(z, x) / D2R - S.start) % 360 + 360) % 360;
        for (let k = -1; k <= 3; k++) {
          const phi = th + 360 * k;
          if (phi >= 180 * j - 30 && phi < 180 * j + 210 && phi >= 0 && phi < total + 12) { v = F + (Math.min(S.treads - 1, Math.floor(phi / S.deg)) + 1) * stepY; break; }   // the top tread runs on one tread's width (no -100 edge at the exit)
        }
      }
      data.push(+v.toFixed(3));
    }
    b.heights({ x0: gx0, z0: gz0, d, nx: n, nz: n, data, surf: 'stone' });
  }
  b.collide(S.cx - 0.2, F + 0.3, S.cz - 0.2, S.cx + 0.2, 0.5, S.cz + 0.2);   // nobody walks down the eye
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.collide(Math.min(S.cx + sx * 0.86, S.cx + sx * 1.3), F - 0.1, Math.min(S.cz + sz * 0.86, S.cz + sz * 1.3), Math.max(S.cx + sx * 0.86, S.cx + sx * 1.3), 0.3, Math.max(S.cz + sz * 0.86, S.cz + sz * 1.3));
  b.collide(S.cx + 1.05, F - 0.1, S.cz - 1.3, S.cx + 1.6, COR.top, S.cz - 0.45).collide(S.cx + 1.05, F - 0.1, S.cz + 0.45, S.cx + 1.6, COR.top, S.cz + 1.3);
  b.pop();
}
