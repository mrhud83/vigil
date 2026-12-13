// world/nave/green.js — the park getting in: the porch tree whose crown dapples the sun carpet, saplings in the nave's sunlit
// joints, ivy pouring through the aisle windows and climbing the west wall where the roots broke in, ferns and moss at the damp
// flood rim and the hole, weeds in the porch joints, and outside: trees, shrubs and long grass right up to the windows.
import { GROUP, FLAG } from '../kit.js';
import { MAT } from '../defs.js';
import { rng, rr, hash, PI, TAU, fbm } from './util.js';
import { BAYS, WIN, PIERS, H } from './shell.js';
import { floorY, floodDepth, holeDist, FLOOD } from './floor.js';
import { lite } from './mdl.js';
import { TREE, terrainY, PORCH, STEPS } from './porch.js';

export function buildGreen(b, lib) {
  const F = lib.flora; if (!F) return;
  const R = rng(5150);
  b.push().flags(0).tess(8);
  // ---------------------------------------------------------------- porch tree (in the heaved paving east of the steps)
  F.tree(b, { x: TREE.x, y: 0, z: TREE.z, height: TREE.h, seed: 7, species: 'broadleaf', leafDensity: 0.55, lean: [-0.06, 0.05], crown: 0.9, maxTris: 2600 });
  F.leafLitter(b, { centre: [TREE.x, -61.5], radius: 5.5, y: 0.004, density: 0.15, seed: 8, mask: (x, z) => (Math.abs(x) < 10.3 && z < -57.7 ? 1 : 0) });
  F.leafLitter(b, { x0: -3, z0: -55.8, x1: 4, z1: -47, yFn: (x, z) => floorY(x, z) + 0.004, density: 0.06, seed: 9 });   // blown in through the portal
  // weeds in the porch paving joints and along the parapet foot
  F.weeds(b, { x0: -10.2, z0: -65.8, x1: 10.2, z1: -57.7, y: 0.0, density: 0.12, seed: 10, height: 0.8,
    mask: (x, z) => { const jx = Math.abs(((x + 10.5) % 1.4) - 0.7) < 0.05 || Math.abs(((z + 66) % 1.2) - 0.6) < 0.05; const edge = Math.abs(x) > 9.6 || z < -65.2; return (jx ? 0.8 : 0.1) + (edge ? 1 : 0); } });
  F.grassPatch(b, { x0: -10.2, z0: -65.8, x1: 10.2, z1: -63.5, y: 0.0, density: 0.08, seed: 11, heightRange: [0.15, 0.4], dry: 0.4, mask: (x, z) => (Math.abs(x) > 3.2 ? 1 : 0) });
  F.mossClumps(b, { x0: -10.2, z0: -65.8, x1: 10.2, z1: -57.7, y: 0.0, density: 0.06, seed: 12, mask: (x, z) => (Math.hypot(x - TREE.x, z - TREE.z) < 4 ? 1 : 0.2) });
  // ---------------------------------------------------------------- inside: saplings in the sun carpet, ferns at the damp places
  F.sapling(b, { x: -4.6, y: floorY(-4.6, -48.6), z: -48.6, height: 2.6, seed: 13, species: 'birch' });
  F.sapling(b, { x: -6.9, y: floorY(-6.9, -44.6), z: -44.6, height: 1.6, seed: 14 });          // at the head of the west roots
  // scanned plants (true size), in clumps where water and light are: hole lip, flood rim, under the west aisle's open bay, sills, wall joints
  const M = lib.models;
  const PL = { fern: ['fern_02_a', 'fern_02_b', 'fern_02_c', 'fern_02_d'].map((id) => lite(id, 400)), small: ['nettle_med_a', 'nettle_small_a', 'nettle_tall_a', 'dandelion_a', 'dandelion_c', 'weed_02_a', 'weed_02_c'].map((id) => lite(id, 180)) };
  const DIM = [0.62, 0.64, 0.52];
  const clump = (cx, cz, r, n, o = {}) => {
    if (!M) return; const Rc = rng(Math.round(cx * 31 + cz * 17 + 999)), yF = o.y != null ? () => o.y : floorY;
    for (let i = 0; i < n; i++) {
      const a = Rc() * TAU, d = r * Math.sqrt(Rc()), x = cx + Math.cos(a) * d * (o.sx ?? 1), z = cz + Math.sin(a) * d * (o.sz ?? 1);
      if (o.avoid && o.avoid(x, z)) continue;
      const fern = Rc() < (o.ferns ?? 0.35), src = fern ? PL.fern[Math.floor(Rc() * 4)] : PL.small[Math.floor(Rc() * PL.small.length)];
      M.place(b, src, { at: [x, yF(x, z), z], yaw: Rc() * TAU, scale: fern ? rr(Rc, 0.7, 1.2) : rr(Rc, 0.9, 1.8), tint: DIM.map((v) => v * rr(Rc, 0.85, 1.1)), collide: false });
    }
    if (!o.noLitter) F.leafLitter(b, { centre: [cx, 0, cz], radius: r * 1.3, yFn: (x, z) => yF(x, z) + 0.003, density: 0.3, seed: Math.round(cx * 7 - cz), mask: o.avoid ? (x, z) => (o.avoid(x, z) ? 0 : 1) : undefined });
  };
  const inHole = (x, z) => x > H.x0 - 0.15 && x < H.x1 + 0.15 && z > H.z0 - 0.15 && z < H.z1 + 0.15;
  const wet = (x, z) => inHole(x, z) || floodDepth(x, z) > 0.04;
  for (const [x, z] of [[-6.5, -29.5], [-6.4, -23.2], [3.5, -23.0], [-2.0, -21.5], [1.2, -31.6], [-4.5, -31.5]]) clump(x, z, 0.7, 6, { avoid: inHole, ferns: 0.5 });
  for (const [x, z] of [[-6.9, -16.5], [-6.8, -10.5], [6.6, -18.8], [6.5, -9.0], [-3.0, -8.2], [2.0, -20.6]]) clump(x, z, 0.8, 6, { avoid: wet, ferns: 0.45 });
  for (const [x, z] of [[-15.6, -29.6], [-11.2, -27.0], [-14.0, -25.8]]) clump(x, z, 0.9, 7, { ferns: 0.3 });
  for (const [x, z] of [[-15.8, -45.4], [-12.6, -44.6]]) clump(x, z, 0.8, 6, { ferns: 0.6 });
  for (const bc of [-44, -20, -12]) clump(-17.12, bc + 0.3, 0.5, 3, { y: WIN.y0 + 0.04, sz: 2, sx: 0.25, ferns: 0, noLitter: true });
  for (const bc of [-52, -36]) clump(17.12, bc - 0.4, 0.5, 3, { y: WIN.y0 + 0.04, sz: 2, sx: 0.25, ferns: 0, noLitter: true });
  for (const [x, z] of [[-16.75, -38.2], [-16.75, -14.6], [16.75, -46.5], [16.75, -30.2], [-7.6, -27.4], [-7.6, -21.0], [16.75, -6.5]]) clump(x, z, 0.35, 3, { sx: 0.4, ferns: 0.2 });
  // the flood rim: moss and ferns
  F.mossClumps(b, { x0: FLOOD.x0 - 1, z0: FLOOD.z0 - 1, x1: FLOOD.x1 + 1, z1: FLOOD.z1 + 1, yFn: (x, z) => floorY(x, z), density: 0.06, seed: 18,
    mask: (x, z) => { const d = floodDepth(x, z); return d > 0.06 ? 0 : d > 0 ? 1 : Math.max(0, 1 - Math.hypot((x - FLOOD.cx) / FLOOD.rx, (z - FLOOD.cz) / FLOOD.rz) + 0.25); } });
  // moss round the hole lip
  F.mossClumps(b, { x0: H.x0 - 1.2, z0: H.z0 - 1.2, x1: H.x1 + 1.2, z1: H.z1 + 1.2, yFn: (x, z) => floorY(x, z), density: 0.08, seed: 19, mask: (x, z) => { const d = holeDist(x, z); return d <= 0.05 ? 0 : Math.exp(-d / 0.5); } });
  // moss on the west aisle floor where the roots broke in (damp)
  F.mossClumps(b, { x0: -17, z0: -50, x1: -10, z1: -38, yFn: (x, z) => floorY(x, z), density: 0.1, seed: 20 });
  // ---------------------------------------------------------------- the aisle windows: ivy pouring in over the sills, ivy outside on the wall
  BAYS.forEach((bc, i) => {
    for (const s of [-1, 1]) {
      if (s > 0) continue;                                      // east (sun side): windows kept clear                          // east: the areaway is someone else's
      const k = hash(i, s, 77);
      if (k < 0.55) F.ivyCascade(b, { from: [[s * 17.05, WIN.y0 + 0.08, bc - 1.1 + k], [s * 17.05, WIN.y0 + 0.1, bc + 0.2 + k]], out: [-s, 0, 0], length: [0.4, 0.9 + 1.2 * k], seed: i * 7 + s + 30, density: 1.0, wall: true, lip: 0.35, strandsPerM: 6 });
      if (k > 0.3) F.ivyOnWall(b, { origin: s < 0 ? [-18.52, -1.2, bc + WIN.w / 2 + 0.05] : [18.52, -1.2, bc - WIN.w / 2 - 3.5], right: [0, 0, s < 0 ? 1 : 1], up: [0, 1, 0],
        width: 3.4, height: 7 + 2 * k, seed: i * 11 + s + 40, density: 0.25, coverage: 0.7 });
      // hanging strands at the window head where a lattice broke
      if (k > 0.7) F.hangingVines(b, { from: [[s * 17.1, WIN.y1 - 0.05, bc - 1.0], [s * 17.1, WIN.y1 - 0.05, bc + 0.9]], length: [0.8, 2.6], perM: 2, seed: i + 50 + s, face: [-s, 0, 0] });
    }
  });
  // the west wall breach: roots and ivy pushing in around bay -44
  F.ivyOnWall(b, { origin: [-16.98, 0, -46.9], right: [0, 0, 1], up: [0, 1, 0], width: 3.2, height: 3.5, seed: 61, density: 0.5, coverage: 0.8, roots: 4 });
  F.hangingRoots(b, { from: [[-16.95, 8.8, -45.6], [-14.5, 8.98, -45.4], [-12.0, 8.98, -44.9]], length: [0.6, 2.2], perM: 2.5, seed: 62 });
  // ---------------------------------------------------------------- outside: planting up to the windows (the apron, y -1.2)
  const outside = [
    [-24.5, -50.5, 11, 'broadleaf'], [-27.5, -37.0, 13, 'oak'], [-22.6, -27.5, 8.5, 'birch'], [-25.8, -13.2, 12, 'broadleaf'], [-22.4, -3.6, 7.5, 'birch'],
    [29.5, -44.0, 12, 'oak'],   // east: kept clear of the sun-side windows
    [-14.5, -74.0, 10, 'broadleaf'], [15.8, -75.5, 11, 'oak'],
  ];
  for (const [x, z, h, sp] of outside) F.tree(b, { x, y: terrainY(x, z) - 0.05, z, height: h, seed: Math.round(x * 3 - z), species: sp, leafDensity: 0.4, maxTris: 1600 });
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -29 : 18.6, x1 = s < 0 ? -18.6 : 29, z1 = s < 0 ? -0.5 : -10.8;
    F.grassPatch(b, { x0, z0: -66, x1, z1, yFn: terrainY, density: 0.05, seed: 70 + s, heightRange: [0.25, 0.6], dry: 0.2, clumpiness: 0.5,
      mask: (x, z) => Math.min(1, 0.35 + 0.65 * Math.exp(-(Math.abs(x) - 18.5) / 3)) });
    for (let k = 0; k < 3; k++) { const z = rr(R, -64, z1 - 1), x = s * rr(R, 19.3, 21.5); F.shrub(b, { x, y: terrainY(x, z), z, height: rr(R, 0.9, 1.8), radius: rr(R, 0.6, 1.1), seed: 80 + k + s * 10 }); }
    F.leafLitter(b, { x0, z0: -66, x1, z1, yFn: terrainY, density: 0.05, seed: 90 + s });
  }
  // in front of the porch (lawn below the ruined steps)
  F.grassPatch(b, { x0: -18, z0: -82, x1: 18, z1: -66.4, yFn: terrainY, density: 0.06, seed: 95, heightRange: [0.2, 0.55], dry: 0.25,
    mask: (x, z) => (Math.abs(x) < STEPS.x1 + 0.3 && z > -71.2 ? 0 : Math.abs(x) < 10.7 && z > -66.6 ? 0 : 1) });
  for (const [x, z] of [[-9.0, -68.6], [8.2, -69.4], [-12.2, -70.6]]) F.shrub(b, { x, y: terrainY(x, z), z, height: rr(R, 1.0, 1.9), radius: rr(R, 0.7, 1.2), seed: Math.round(x * 7 + z) });
  b.pop();
}
