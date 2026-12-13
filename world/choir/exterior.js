// world/choir/exterior.js — outside, z > 0: the grass apron at APRON_Y running 14 m out from the walls (plan), gently uneven;
// real planting close to the windows (shrubs and saplings in the angles, long grass and weeds at the wall feet, a few trees out on
// the apron that throw leaf shadows on the transept end windows), ivy climbing the exterior faces.
import { MAT } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';
import { C, halfDecagon } from './shell.js';

const rr = (R, a, b) => a + (b - a) * R();

export function buildExterior(b, lib, S) {
  const R = rng(2024), F = lib.flora, Y = P.APRON_Y ?? -1.2, OUT = 14;
  const hY = (x, z) => Y + 0.12 * Math.sin(x * 0.31 + z * 0.17) + 0.08 * Math.sin(x * 0.11 - z * 0.37) - 0.02;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS | FLAG.VLIT).mat(MAT.GROUND_EXT).tint(0.9, 0.95, 0.85).lm(0);
  // ground rects around the footprint (the walls reach down to -1.3, so the ground runs under their feet)
  const X1 = 35.5 + OUT, ZT = 18.5, ZA = 38 + C.WALL_ROUT + OUT;
  const rects = [];
  for (const s of [1, -1]) {
    rects.push([s > 0 ? 35.4 : -X1, 0, s > 0 ? X1 : -35.4, ZA]);     // beyond the transept ends
    rects.push([s > 0 ? 18.4 : -35.4, ZT - 0.1, s > 0 ? 35.4 : -18.4, ZA]);   // north of the transepts, beside the choir and apse
  }
  const field = (x0, z0, x1, z1) => { const nx = Math.max(1, Math.round((x1 - x0) / 2.5)), nz = Math.max(1, Math.round((z1 - z0) / 2.5)); b.field(x0, z0, x1, z1, nx, nz, hY); };
  for (const r of rects) field(...r);
  // behind the apse: strips outside the apse polygon (wall ring + niches), between x -18.4..18.4
  const apse = halfDecagon(C.WALL_APO_OUT - 0.1);
  for (let z = 38.5; z < ZA - 0.01; z += 1.0) {
    const z1 = Math.min(z + 1, ZA), sa = G.spanAt(apse, z), sb = G.spanAt(apse, z1);
    if (!sa && !sb) { field(-18.4, z, 18.4, z1); continue; }
    const lo = Math.max(sa ? sa[0] : 0, sb ? sb[0] : 0), hi = Math.min(sa ? sa[1] : 0, sb ? sb[1] : 0);
    if (lo > -18.4) field(-18.4, z, Math.min(lo + 0.2, 0), z1);
    if (hi < 18.4) field(Math.max(hi - 0.2, 0), z, 18.4, z1);
  }
  b.pop();
  if (!F) return;
  // long grass and weeds in a 3 m band at the wall feet and in the angles, thinner further out
  const bands = [];
  for (const s of [1, -1]) {
    bands.push([s > 0 ? 35.5 : -39, 0.2, s > 0 ? 39 : -35.5, 18.4]);
    bands.push([s > 0 ? 18.5 : -35.5, 18.5, s > 0 ? 35.5 : -18.5, 22]);
    bands.push([s > 0 ? 18.5 : -22, 22, s > 0 ? 22 : -18.5, 42]);
  }
  bands.push([-12, 55, 12, 60.5]);
  bands.forEach((r, i) => {
    F.grassPatch(b, { x0: r[0], z0: r[1], x1: r[2], z1: r[3], yFn: hY, density: 0.15, seed: 300 + i, dry: 0.3 });
    F.weeds(b, { x0: r[0], z0: r[1], x1: r[2], z1: r[3], yFn: hY, density: 0.18, seed: 320 + i });
  });
  // shrubs and saplings close to the windows and in the angles
  const spots = [[37.2, 4.5], [37.0, 14.0], [21.0, 20.4], [33.0, 20.0], [19.9, 30.2], [19.6, 36.0], [8.0, 57.8], [-8.6, 57.4], [-37.4, 6.5], [-37.1, 15.6], [-22.0, 20.2], [-31.5, 20.6], [-20.0, 32.0]];
  spots.forEach(([x, z], i) => { if (i % 3 === 1) F.sapling(b, { x, y: hY(x, z), z, height: rr(R, 3, 5), seed: 400 + i }); else F.shrub(b, { x, y: hY(x, z), z, height: rr(R, 1.1, 2.0), radius: rr(R, 0.8, 1.4), seed: 420 + i }); });
  // trees out on the apron: east and west of the transept ends (shadows on the end windows), and north-east / north-west
  const trees = [[43.5, 8.5, 12, 'broadleaf'], [-44.0, 10.5, 13, 'oak'], [-29.0, 33.0, 11, 'broadleaf']];
  trees.forEach(([x, z, h, sp], i) => F.tree(b, { x, y: hY(x, z), z, height: h, species: sp, seed: 500 + i, leafDensity: 0.5 }));
  // ivy on the exterior faces: transept ends, the turret angles, two apse wall segments
  F.ivyOnWall(b, { origin: [35.52, Y, 16.0], right: [0, 0, -1], up: [0, 1, 0], width: 9, height: 12, seed: 601, density: 0.6, coverage: 0.6, leafSize: 1.2, maxCards: 405 });
  F.ivyOnWall(b, { origin: [-35.52, Y, 2.0], right: [0, 0, 1], up: [0, 1, 0], width: 7, height: 9, seed: 602, density: 0.6, coverage: 0.55, leafSize: 1.2, maxCards: 315 });
  F.ivyOnWall(b, { origin: [24.6, Y, 18.52], right: [1, 0, 0], up: [0, 1, 0], width: 7, height: 15, seed: 603, density: 0.6, coverage: 0.6, leafSize: 1.2, maxCards: 405 });
  F.ivyOnWall(b, { origin: [-18.52, Y, 25.0], right: [0, 0, 1], up: [0, 1, 0], width: 10, height: 10, seed: 604, density: 0.6, coverage: 0.5, leafSize: 1.2, maxCards: 360 });
}
