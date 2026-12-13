// world/crypt/garden.js — (5) THE AREAWAY: a sunken garden nobody tends. Soil beds gone to nettles and fern, a path of stones from the
// reserve door, a square basin of black water with a fallen figure in it, a young tree that has nearly reached daylight, ivy pouring
// down the retaining walls, and on the west a door that was bricked up from the inside — the bricks are on this side of the reveal.
import { F, TOP, AW, AW_POOL, AW_DOOR, BRICKED, WINDOWS, WIN_HW } from './layout.js';
import { decimated, fbm, sstep } from './util.js';

const PI = Math.PI;

export function dressGarden(b, lib) {
  const { MAT, DECAL, dress, flora, models: M, rng, decalX, decalZ, decalFloor } = lib, R = rng(3131);
  const rr = (a, c) => a + (c - a) * R();
  const { x0, x1, z0, z1, parapet } = AW, Q = AW_POOL, cp = 0.32;
  const inBasin = (x, z, m = 0) => x > Q.x0 - cp - m && x < Q.x1 + cp + m && z > Q.z0 - cp - m && z < Q.z1 + cp + m;
  b.push();

  // ---- ground: a soil skin (slightly mounded in the beds), the basin, a path of stones
  const soilY = () => F - 0.02;
  b.lm(8).mat(MAT.SOIL).tint(0.85, 0.82, 0.78);
  {
    const N = 2;   // 2 m cells, quads skipped inside the basin hole
    for (let x = x0; x < x1 - 1e-6; x += N) for (let z = z0; z < z1 - 1e-6; z += N) {
      const xa = x, xb = Math.min(x + N, x1), za = z, zb = Math.min(z + N, z1);
      const hole = [Q.x0 - cp, Q.z0 - cp, Q.x1 + cp, Q.z1 + cp];
      if (xb <= hole[0] || xa >= hole[2] || zb <= hole[1] || za >= hole[3]) b.box(xa, F - 0.12, za, xb, F - 0.02, zb, '-y');
      else {
        // split this cell around the hole
        const parts = [[xa, za, Math.min(xb, hole[0]), zb], [Math.max(xa, hole[2]), za, xb, zb], [Math.max(xa, hole[0]), za, Math.min(xb, hole[2]), Math.min(zb, hole[1])], [Math.max(xa, hole[0]), Math.max(za, hole[3]), Math.min(xb, hole[2]), zb]];
        for (const [a, c, d, e] of parts) if (d - a > 0.02 && e - c > 0.02) b.box(a, F - 0.12, c, d, F - 0.02, e, '-y');
      }
    }
  }
  // basin: lining walls, coping, a silted bottom, the water
  b.lm(10).mat(MAT.BASIN_STONE).tint(0.78, 0.76, 0.72);
  b.box(Q.x0 - cp, Q.y - 1.0, Q.z0 - cp, Q.x1 + cp, F + 0.28, Q.z0, '+y').box(Q.x0 - cp, Q.y - 1.0, Q.z1, Q.x1 + cp, F + 0.28, Q.z1 + cp, '+y')
    .box(Q.x0 - cp, Q.y - 1.0, Q.z0, Q.x0, F + 0.28, Q.z1, '+y').box(Q.x1, Q.y - 1.0, Q.z0, Q.x1 + cp, F + 0.28, Q.z1, '+y');
  b.mat(MAT.TRAVERTINE).tint(0.82, 0.8, 0.74);
  for (const [a, c, d, e] of [[Q.x0 - cp - 0.04, Q.z0 - cp - 0.04, Q.x1 + cp + 0.04, Q.z0], [Q.x0 - cp - 0.04, Q.z1, Q.x1 + cp + 0.04, Q.z1 + cp + 0.04], [Q.x0 - cp - 0.04, Q.z0, Q.x0, Q.z1], [Q.x1, Q.z0, Q.x1 + cp + 0.04, Q.z1]]) b.box(a, F + 0.28, c, d, F + 0.36, e);
  b.collide(Q.x0 - cp, F, Q.z0 - cp, Q.x1 + cp, F + 0.36, Q.z1 + cp);
  b.mat(MAT.SOIL).tint(0.35, 0.33, 0.3).box(Q.x0, Q.y - 1.0, Q.z0, Q.x1, Q.y - 0.88, Q.z1);
  b.water(Q.x0, Q.z0, Q.x1, Q.z1, Q.y, { kind: 'pool', tint: [0.8, 0.95, 0.8] });
  // the fallen figure in the basin: face up under the water, one knee and the face breaking the surface
  if (M) M.place(b, decimated(M, 'greek_slave', 5000), { at: [Q.x0 + 2.6, Q.y - 0.9, (Q.z0 + Q.z1) / 2 + 0.2], rest: 'back', yaw: 0.25, height: 1.65, pitch: 0.1 });
  if (dress) dress.scatterDebris(b, { x0: Q.x0 + 0.05, z0: Q.z0 + 0.05, x1: Q.x1 - 0.05, z1: Q.z1 - 0.05, y: Q.y - 0.88, density: 6, seed: 5, kinds: { twig: 3, pebble: 2, chip: 1, glass: 0.3 } });
  if (flora) flora.leafLitter(b, { x0: Q.x0, z0: Q.z0, x1: Q.x1, z1: Q.z1, y: Q.y - 0.88, density: 0.6, seed: 9 });

  // the path of stones from the reserve door to the bricked door
  const path = [[AW_DOOR.x0 + 0.6, z1 - 0.1], [AW_DOOR.x0 + 0.5, -2.4], [29.5, -2.5], [24.5, -2.55], [20.4, -2.9], [19.2, -4.0], [x0 + 0.3, (BRICKED.z0 + BRICKED.z1) / 2]];
  const stones = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [cx, cz] = path[i + 1], L = Math.hypot(cx - ax, cz - az), n = Math.max(1, Math.round(L / 0.62));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; stones.push([ax + (cx - ax) * t, az + (cz - az) * t, Math.atan2(cz - az, cx - ax)]); }
  }
  b.lm(10);
  stones.forEach(([x, z, a], i) => {
    if (R() < 0.08) return;
    const w = rr(0.48, 0.62), d = rr(0.4, 0.55), v = rr(0.75, 1.0);
    b.push().translate(x + rr(-0.05, 0.05), F, z + rr(-0.05, 0.05)).rotY(-a + rr(-0.15, 0.15));
    b.mat(MAT.FLOOR_STONE).tint(v, v * 0.98, v * 0.94).box(-w / 2, -0.06, -d / 2, w / 2, rr(0.01, 0.03), d / 2, '-y');
    b.pop();
  });
  const nearPath = (x, z) => stones.some(([sx, sz]) => Math.abs(sx - x) < 0.45 && Math.abs(sz - z) < 0.45);

  // ---- the lunettes seen from outside: iron bars, a sill of drifted leaves
  b.mat(MAT.RUST_STEEL).tint(0.8);
  for (const w of WINDOWS) for (let k = 1; k < 4; k++) b.box(w - WIN_HW + k * WIN_HW / 2 - 0.015, -1.5, z1 + 0.15, w - WIN_HW + k * WIN_HW / 2 + 0.015, TOP + 0.02, z1 + 0.18);

  // ---- the bricked door: limewashed mark, mortar squeezed out of the joints (the bricklayer was on the far side), a door taken off
  decalX(b, DECAL.PAINT, 'ccrypt_mark', x0 - 0.118, (F + BRICKED.top) / 2 + 0.2, (BRICKED.z0 + BRICKED.z1) / 2, 1.1, 1.1, 1);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.9, 0.88, 0.82);
  for (let k = 0; k < 26; k++) {
    const y = F + 0.08 + Math.floor(R() * 14) * 0.17, z = rr(BRICKED.z0 + 0.05, BRICKED.z1 - 0.05);
    b.blob(x0 - 0.1, y, z, 0.03, 0.018, rr(0.05, 0.12), { segs: 4, jitter: 0.3, seed: k });
  }
  {
    b.push().translate(x0 + 0.12, F, BRICKED.z0 - 1.5).rotY(PI / 2 + 0.05).translate(0, 0, 0).rotX(-0.18);
    b.mat(MAT.IRON_PAINTED).tint(0.45, 0.5, 0.48).box(-0.62, 0.02, 0, 0.62, 2.25, 0.05);
    b.mat(MAT.RUST_STEEL).box(-0.55, 1.0, -0.02, -0.4, 1.12, 0.0).box(-0.62, 0.3, 0.05, 0.62, 0.38, 0.07).box(-0.62, 1.85, 0.05, 0.62, 1.93, 0.07);
    b.pop();
    b.collide(x0, F, BRICKED.z0 - 2.15, x0 + 0.55, F + 2.2, BRICKED.z0 - 0.85);
  }

  // ---- planting: the tree, ferns and nettles in the beds, moss along the wall feet, grass and weeds, ivy down the walls
  if (flora) {
    flora.tree(b, { x: 31.6, y: soilY(31.6, -7.6), z: -7.6, height: 5.5, seed: 21, species: 'birch', lean: [-0.08, 0.1], yMax: TOP - 0.1, leafDensity: 0.55, maxTris: 2600 });
    b.collide(31.45, F, -7.75, 31.75, F + 3, -7.45);
    flora.sapling && flora.sapling(b, { x: 20.2, y: F, z: -8.6, height: 1.6, seed: 22 });
    const bed = (x, z) => !inBasin(x, z, 0.15) && !nearPath(x, z);
    flora.grassPatch(b, { x0: x0 + 0.1, z0: z0 + 0.1, x1: x1 - 0.1, z1: z1 - 0.1, yFn: soilY, density: 0.3, seed: 23, mask: (x, z) => (bed(x, z) ? 0.3 + 0.7 * fbm(x * 0.4, z * 0.4, 7) : 0), clumpiness: 0.6 });
    flora.weeds(b, { x0: x0 + 0.1, z0: z0 + 0.1, x1: x1 - 0.1, z1: z1 - 0.1, yFn: soilY, density: 0.35, seed: 24, mask: (x, z) => (bed(x, z) ? 1 : 0) });
    for (let i = 0; i < 9; i++) { const x = rr(x0 + 0.5, x1 - 0.5), z = R() < 0.6 ? rr(z0 + 0.4, z0 + 2.2) : rr(z0 + 2, z1 - 0.4); if (bed(x, z)) flora.fern(b, { x, y: soilY(x, z), z, seed: 30 + i, size: rr(0.8, 1.3) }); }
    flora.mossClumps(b, { x0: x0 + 0.05, z0: z0 + 0.05, x1: x1 - 0.05, z1: z1 - 0.05, yFn: soilY, density: 0.18, seed: 25,
      mask: (x, z) => Math.max(0, 1 - Math.min(x - x0, x1 - x, z - z0) / 0.7) + (inBasin(x, z, 0.35) && !inBasin(x, z, 0) ? 0.8 : 0) });
    flora.leafLitter(b, { x0: x0 + 0.05, z0: z0 + 0.05, x1: x1 - 0.05, z1: z1 - 0.05, yFn: (x, z) => soilY(x, z) + (nearPath(x, z) ? 0.03 : 0), density: 0.28, seed: 26, mask: (x, z) => (inBasin(x, z) ? 0 : 1) });
    // ivy pouring over the parapets, climbing the west wall
    const south = []; for (let x = x0 + 0.3; x < x1; x += 1.0) south.push([x, parapet + 0.14, z0 - 0.06]);
    flora.ivyCascade(b, { from: south, out: [0, 0, 1], length: [2.0, 6.5], density: 0.7, seed: 27, wall: true, maxCards: 2200 });
    const east = []; for (let z = z0 + 0.3; z < 0.4; z += 1.0) east.push([x1 + 0.06, parapet + 0.14, z]);
    flora.ivyCascade(b, { from: east, out: [-1, 0, 0], length: [1.5, 5.5], density: 0.6, seed: 28, wall: true, maxCards: 1500 });
    flora.ivyOnWall(b, { origin: [x0 + 0.002, F, z0], right: [0, 0, 1], up: [0, 1, 0], width: BRICKED.z0 - 2.4 - z0, height: 5.5, seed: 29, density: 0.6, coverage: 0.7, maxCards: 900 });
  }
  if (M) {
    const nets = decimated(M, 'nettle_tall_a', 450), net2 = decimated(M, 'nettle_tall_b', 450), dand = decimated(M, 'dandelion_b', 500), fernS = decimated(M, 'fern_02_b', 900);
    M.scatter(b, [[nets, 3], [net2, 3], [dand, 1]], { region: [x0 + 0.3, z0 + 0.3, x1 - 0.3, z1 - 0.3], count: 26, y: soilY, scale: [2.4, 3.4], spacing: 0.25, seed: 41,
      avoid: (x, z) => inBasin(x, z, 0.2) || nearPath(x, z) || (x > 30.8 && z < -6.6) });
    M.scatter(b, [fernS], { region: [x0 + 0.4, z0 + 0.3, x1 - 0.4, z0 + 2.4], count: 6, y: soilY, scale: [0.9, 1.3], spacing: 1.0, seed: 42, avoid: (x, z) => nearPath(x, z) });
  }
  // a bench, a bucket, a rake: the last gardener
  if (dress) {
    dress.clutter(b, 'bench', { x: 28.8, y: F, z: -8.5, rot: 0.04, seed: 50, state: 'stand' });
    b.collide(27.9, F, -8.75, 29.7, F + 0.5, -8.25);
    dress.clutter(b, 'bucket', { x: 21.6, y: F, z: -1.6, seed: 51, state: 'lying' });
    dress.clutter(b, 'plank', { x: 34.3, y: F, z: -4.0, rot: PI / 2 + 0.1, seed: 52, l: 1.6 });
  }
  b.pop();
}
