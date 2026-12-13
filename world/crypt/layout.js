// world/crypt/layout.js — the numbers of the CRYPT zone (all world coordinates, metres). See world/plan.js for the shared ones.
export const F = -6.4;          // crypt floor (P.CRYPT_Y)
export const TOP = -0.6;        // top of every crypt ceiling mass (P.UNDER)
export const BASE = -7.4;       // underside of the crypt base slab

// (1) the fall: chamber under HOLE_NAVE, rubble slope from the hole's south lip (y 0) down northwards
export const FC = { x0: -7, x1: 4, z0: -33, z1: -18, ceil: -1.6 };
export const HOLE = { x0: -6, x1: 3, z0: -31, z1: -22 };
// (2) the spine passage, barrel vault, cells either side
export const SP = { x0: -2.5, x1: 2.5, z0: -17, z1: -1, spring: -3.9, crown: -1.9 };
export const CELLS = [-14, -9, -4];
// (3) undercroft under crossing and choir
export const UC = { x0: -17, x1: 17, z0: 0, z1: 31, slab: -2.0, rib: -2.5 };
export const UC_COLS_X = [-14.25, -10.25, -6.25, -2.25, 2.25, 6.25, 10.25, 14.25];
export const UC_COLS_Z = [2.25, 6.75, 11.25, 15.75, 20.25, 24.75, 29.25];
export const FOUND = [[-9.5, 1.5], [9.5, 1.5], [-9.5, 16.5], [9.5, 16.5]];   // under the crossing piers
export const GRATE = { x0: -2, x1: 2, z0: 7, z1: 11 };
export const POOL = { x0: -8.25, x1: 8.25, z0: 4.0, z1: 14.0, y: -6.42, step: -6.68, bottom: -6.95, band: 0.6 };
export const RS_DOOR = { z0: 8.2, z1: 9.8, top: -4.0 };
// (4) reserve of statues under the east transept
export const RS = { x0: 18.5, x1: 34, z0: 1, z1: 17, ceil: -1.8 };
export const STAIR = { x0: 20, x1: 30, z0: 3.5, z1: 6.5 };
export const WINDOWS = [19.9, 22.3, 24.6, 26.9, 29.0, 31.3];        // lunette centres (x) in the areaway's north wall
export const WIN_HW = 0.55;
export const AW_DOOR = { x0: 32.6, x1: 33.8, top: -4.2 };
// (5) the areaway
export const AW = { x0: 18.5, x1: 35.5, z0: -9.5, z1: -0.75, parapet: 1.1 };
export const BRICKED = { z0: -5.6, z1: -4.2, top: -4.0 };
export const AW_POOL = { x0: 22.5, x1: 27.9, z0: -6.9, z1: -3.6, y: -6.52 };
// (6) below the colossus: corridor, round chamber, secret stair
export const COR = { x0: 9.5, x1: 11, z0: 32, z1: 45.8, top: -4.0 };
export const COR_W = { x0: 1.0, z0: 44.6, z1: 45.8 };
export const BR = { x0: 5.25, x1: 9.5, z0: 37.8, z1: 39.0 };
export const RC = { cx: 0, cz: 38.4, r: 5.2, wall: -3.2, crown: -1.5 };
export const SH = { cx: 0, cz: 45.2, r: 1.2, eye: 0.45, treads: 31, deg: 24, start: 78 };
