// world/choir/debris.js — the ground: grit, chips, plaster and fallen concrete everywhere visitors walk, drifted against walls,
// piers and plinths, swept thin along the desire paths (nave → crossing → choir aisles → ambulatory, the camp's path, the route to
// the stair), heaped under the lantern breach and the fallen vault bay; glass and lead cames under the broken windows; leaves
// blown in at the south windows and the turret doors; pigeon sticks under the lantern ledges; candle stubs near the stands.
import { MAT } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';
import { C, halfDecagon } from './shell.js';

const rr = (R, a, b) => a + (b - a) * R();

export function buildDebris(b, lib, S) {
  const D = lib.dress, F = lib.flora, R = rng(31337);
  if (!D) return;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  const g = P.GRATE, hs = P.HOLE_STAIR, sc = P.HOLE_SECRET;
  const holes = [[g.x0 - 0.15, g.z0 - 0.15, g.x1 + 0.15, g.z1 + 0.15], [hs.x0 - 0.3, hs.z0 - 0.3, hs.x1, hs.z1 + 0.3], [sc.x0, sc.z0, sc.x1, sc.z1],
    [C.POOL[0] - 0.3, C.POOL[1] - 0.3, C.POOL[2] + 0.3, C.POOL[3] + 0.3], S.plinthRect, [-34, 1.2, -32.4, 16.6]];
  const lanes = [
    [[0, 0], [0, 6], [-2.6, 9], [0, 12], [0, 17]],                     // nave → crossing round the grate → choir
    [[-10, 9], [10, 9]], [[10, 9], [29, 7.5], [31, 5]],               // to the stair top
    [[-10, 9], [-26, 8.4], [-28.5, 9]],                                // to the camp
    [[12.5, 0], [12.5, 17], [12.5, 38], [11, 44], [5, 50], [0, 51], [-5, 50], [-11, 44], [-12.5, 38], [-12.5, 17], [-12.5, 0]],   // aisles + ambulatory
    [[0, 17], [0, 20.3]], [[5.5, 20.3], [5.5, 33.8], [2.9, 33.8]],     // choir, to the table
  ];
  const walls = [
    [-34, 0.8, 34, 0.8], [-34, 16.95, -18.5, 16.95], [18.5, 16.95, 34, 16.95], [34, 0.8, 34, 16.9], [-34, 0.8, -34, 16.9],
    [17, 17, 17, 38.5], [-17, 17, -17, 38.5], [8.1, 18, 8.1, 33.2], [-8.1, 18, -8.1, 33.2],
  ];
  const kinds = { stoneChip: 3, brick: 0.5, tileShard: 0.6, plaster: 2.5, splinter: 0.4, scrap: 0.15, glass: 0.2 };   // fine grit (< 3 cm) is added by world/grit.js
  const area = (x0, z0, x1, z1, density, seed, extra = {}) => D.scatterDebris(b, { x0, z0, x1, z1, y: 0.002, density, seed, kinds, avoid: holes, lanes, laneWidth: 0.9, laneFactor: 0.15,
    drift: { walls, width: 0.7, amp: 5, big: 0.5 }, quality: 0.55, patchiness: 0.55, clump: 0.35, sizeScale: 1.7, ...extra });
  // transept band (in three parts), crossing, choir and aisles, apse/ambulatory
  area(10, 0.8, 34, 16.95, 1.1, 1);
  area(-34, 0.8, -10, 16.95, 1.1, 2);
  area(-10, 0, 10, 17, 1.1, 3, { mask: (x, z) => 1 + 2.5 * Math.exp(-(((x + 2.4) / 2.6) ** 2 + ((z - 11.2) / 2.6) ** 2)) });   // under the lantern breach
  area(-17, 17, 17, 38, 1.0, 4, { mask: (x, z) => (Math.abs(x) < 8 ? 1 + 1.5 * Math.exp(-((x / 4) ** 2 + ((z - 27) / 3.5) ** 2)) : 1) });
  const ring = halfDecagon(C.WALL_APO_IN);
  area(-17, 38, 17, 55, 1.1, 5, { mask: (x, z) => (G.inPoly(ring, x, z) ? 1 : 0) });
  // graded corner piles (hand- to head-sized chunks on top and at the edge, fines fanning out) where walls meet and under breaches
  const corners = [[33.2, 1.6, 0.9], [33.2, 16.2, 1.1], [18.2, 16.2, 0.8], [-18.2, 16.2, 0.9], [-31.6, 1.6, 0.8], [16.2, 37.5, 1.0], [-16.2, 18.0, 0.8], [16.2, 18.0, 0.7], [-16.2, 37.4, 0.9], [11.8, 0.9, 0.6], [-11.6, 16.3, 0.7]];
  corners.forEach(([x, z, r], i) => {
    const pl = D.rubblePile(b, { x, z, y: 0, rx: r, rz: r * 0.8, h: r * 0.38, seed: 700 + i, slabs: 1, density: 10, quality: 0.4, rebar: i % 3 === 0 });
    const dd = 0.2, n = Math.ceil(r * 2.6 / dd), x0 = x - r * 1.3, z0 = z - r * 1.3, data = [];
    for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) data.push(pl.heightAt(x0 + j * dd, z0 + k * dd));
    b.heights({ x0, z0, d: dd, nx: n, nz: n, data, surf: 'rubble' });
  });
  // loose hand-sized pieces: brick ends, plaster slabs, concrete lumps, dropped near walls and damaged things
  for (let i = 0; i < 260; i++) {
    const w = walls[i % walls.length], t = R(), x = w[0] + (w[2] - w[0]) * t + rr(R, -1.2, 1.2), z = w[1] + (w[3] - w[1]) * t + rr(R, -1.2, 1.2);
    if (holes.some((h) => x > h[0] - 0.2 && x < h[2] + 0.2 && z > h[1] - 0.2 && z < h[3] + 0.2) || Math.abs(x) > 33.8 || z < 0.9) continue;
    D.debrisPiece(b, ['brick', 'stoneChip', 'plaster', 'tileShard'][i % 4], { x, y: 0, z, seed: 1000 + i, size: rr(R, 0.08, 0.28) });
  }
  // glass and lead under the south windows (transept great windows) and the end windows
  const glassKinds = { glass: 6 };
  for (const s of [1, -1]) {
    D.scatterDebris(b, { x0: s > 0 ? 20.5 : -32.5, z0: 0.8, x1: s > 0 ? 32.5 : -20.5, z1: 4.5, y: 0.002, density: 4, seed: 50 + s, kinds: glassKinds, avoid: holes, mask: (x, z) => Math.exp(-(z - 0.8) / 1.4), sizeScale: 1.5 });
    D.scatterDebris(b, { x0: s > 0 ? 31 : -34, z0: 5.5, x1: s > 0 ? 34 : -31, z1: 12.25, y: 0.002, density: 3, seed: 60 + s, kinds: glassKinds, avoid: holes, mask: (x) => Math.exp(-(34 - Math.abs(x)) / 1.2), sizeScale: 1.5 });
    // lead cames: thin bent dark strips
    for (let i = 0; i < 26; i++) {
      const x = s * rr(R, 21, 32), z = 0.9 + Math.pow(R(), 2) * 3, L = rr(R, 0.15, 0.6);
      if (s > 0 && z > hs.z0 - 0.4 && x > hs.x0 - 0.4 && x < hs.x1 + 0.1) continue;
      b.mat(MAT.RUST_STEEL).tint(0.35, 0.35, 0.38);
      const a = R() * 6.28, pts = []; for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push([x + Math.cos(a) * L * t + Math.sin(t * 5 + i) * 0.03, 0.006 + 0.01 * Math.sin(t * 3.1), z + Math.sin(a) * L * t]); }
      b.tube(pts, 0.006, { segs: 3 });
    }
  }
  // rubble heap under the lantern breach (west of the grate) and fallen lantern-roof lumps
  const pile = D.rubblePile(b, { x: -4.6, z: 12.6, y: 0, rx: 1.6, rz: 1.3, h: 0.55, seed: 21, slabs: 2, density: 26, quality: 0.5 });
  { const d = 0.25, x0 = -6.6, z0 = 10.9, nx = 17, nz = 14, data = []; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) data.push(pile.heightAt(x0 + i * d, z0 + k * d)); b.heights({ x0, z0, d, nx, nz, data, surf: 'rubble' }); }
  D.fallenSlab(b, { x: -3.9, z: 14.6, y: 0, w: 1.0, l: 1.4, t: 0.35, rot: 0.9, tilt: 0.12, seed: 22, rebar: true, mat: MAT.CONCRETE_SMOOTH });
  // pigeon sticks under the lantern's inner ledges (along the crossing piers' inner faces)
  D.scatterDebris(b, { x0: -8, z0: 0.5, x1: 8, z1: 17.5, y: 0.002, density: 1.2, seed: 70, kinds: { twig: 5, splinter: 1 }, mask: (x, z) => (Math.abs(Math.abs(x) - 8) < 1.2 || Math.abs(z - 0.5) < 1 || Math.abs(z - 17.5) < 1 ? 1 : 0), avoid: holes });
  // leaves blown in at the great windows and the turret doors
  if (F) for (const s of [1, -1]) {
    F.leafLitter(b, { x0: s > 0 ? 18 : -34, z0: 0.8, x1: s > 0 ? 34 : -18, z1: 6, y: 0.004, density: 0.5, seed: 80 + s, mask: (x, z) => (s > 0 && x > hs.x0 - 0.4 && x < hs.x1 && z > hs.z0 - 0.4 && z < hs.z1 + 0.4 ? 0 : Math.exp(-(z - 0.8) / 2)) });
    F.leafLitter(b, { x0: s * 19.7 - 1.5, z0: 14.2, x1: s * 19.7 + 1.5, z1: 16.95, y: 0.004, density: 0.8, seed: 90 + s });
  }
  b.pop();
}
