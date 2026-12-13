// world/crypt/fall.js — (1) THE FALL: the broken edge of the nave floor, rebar, roots, the slope of rubble with the floor's
// own travertine and black-marble slabs in it, the nave's veiled statue that came down with it, and what it carried.
import { F, TOP, FC, HOLE, SP } from './layout.js';
import { slopeY } from './arch.js';
import { decimated, fbm, sstep } from './util.js';

const PI = Math.PI;

export function dressFall(b, lib) {
  const { MAT, flora, dress, models: M, rng } = lib, R = rng(4411);
  const rr = (a, c) => a + (c - a) * R();
  b.push();

  // ---- the broken lip of the hole: lumps hanging from the slab edge, rebar sticking out and bent down
  const edge = [];   // points along the hole perimeter on the underside (y = ceil)
  const per = [[HOLE.x0, HOLE.z0, HOLE.x1, HOLE.z0, [0, 0, 1]], [HOLE.x1, HOLE.z0, HOLE.x1, HOLE.z1, [-1, 0, 0]], [HOLE.x1, HOLE.z1, HOLE.x0, HOLE.z1, [0, 0, -1]], [HOLE.x0, HOLE.z1, HOLE.x0, HOLE.z0, [1, 0, 0]]];
  for (const [ax, az, cx, cz, n] of per) {
    const L = Math.hypot(cx - ax, cz - az), k = Math.round(L / 0.35);
    for (let i = 0; i <= k; i++) {
      const t = i / k, x = ax + (cx - ax) * t, z = az + (cz - az) * t;
      edge.push([x, z, n]);
      // spalled lumps clinging to the edge face (on the inner side of the hole, below the slab top)
      if (R() < 0.7) {
        const s = rr(0.12, 0.32), y = rr(FC.ceil + 0.1, TOP - 0.1);
        b.mat(R() < 0.5 ? MAT.CONCRETE_SPALLED : MAT.CONCRETE_ROUGH).tint(rr(0.85, 1.05));
        b.blob(x + n[0] * s * 0.3, y, z + n[2] * s * 0.3, s * rr(0.8, 1.4), s * rr(0.5, 0.9), s * rr(0.8, 1.4), { segs: 6, jitter: 0.35, seed: i * 7 + 3 });
      }
      // rebar out of the broken edge, the long ones sagging into the hole
      if (R() < 0.55) {
        const y = rr(FC.ceil + 0.15, -0.75), L2 = rr(0.25, 1.4), sag = rr(0.2, 1.0) * L2;
        const p0 = [x - n[0] * 0.15, y, z - n[2] * 0.15], pts = [p0];
        for (let s = 1; s <= 6; s++) { const f = s / 6; pts.push([x + n[0] * L2 * f + (R() - 0.5) * 0.04, y - sag * f * f, z + n[2] * L2 * f + (R() - 0.5) * 0.04]); }
        b.mat(MAT.RUST_STEEL).tint(rr(0.8, 1.15)); b.tube(pts, 0.008, { segs: 4 });
      }
    }
  }
  // a slab that did not quite fall: hanging from the north edge by its rebar, tilted down into the hole
  {
    b.push().translate(-1.4, TOP - 0.15, HOLE.z1 - 0.05).rotX(-1.05);
    b.mat(MAT.TRAVERTINE).tint(0.85, 0.82, 0.76).box(-1.1, -0.04, -1.7, 1.1, 0.0, 0);
    b.mat(MAT.CONCRETE_SPALLED).tint(0.9).box(-1.05, -0.48, -1.65, 1.05, -0.04, 0);
    for (let i = 0; i < 9; i++) { const xx = -1 + i * 0.25; b.mat(MAT.RUST_STEEL).tube([[xx, -0.3, -0.02], [xx + 0.02, -0.25, 0.12], [xx, -0.2, 0.3]], 0.009, { segs: 4 }); }
    b.pop();
  }
  // snapped beam ends at the hole
  for (const x of [-4.5, 0.5]) for (const [z, dz] of [[HOLE.z0, 1], [HOLE.z1, -1]]) {
    b.mat(MAT.CONCRETE_SPALLED).tint(0.9);
    b.blob(x, FC.ceil - 0.3, z + dz * 0.08, 0.3, 0.33, 0.16, { segs: 6, jitter: 0.3, seed: Math.round(x * 10 + z) });
    for (let k = 0; k < 4; k++) b.mat(MAT.RUST_STEEL).tube([[x - 0.18 + k * 0.12, FC.ceil - 0.55 + (k % 2) * 0.4, z], [x - 0.18 + k * 0.12, FC.ceil - 0.6 + (k % 2) * 0.4 - 0.1, z + dz * 0.4], [x - 0.15 + k * 0.12, FC.ceil - 0.9 + (k % 2) * 0.3, z + dz * 0.6]], 0.01, { segs: 4 });
  }

  // ---- roots hanging through: from the hole edge where the floor above was undermined
  if (flora) {
    const from = edge.filter(() => R() < 0.4).map(([x, z, n]) => [x + n[0] * 0.05, TOP - 0.1, z + n[2] * 0.05]);
    flora.hangingRoots(b, { from, length: [0.8, 3.6], perM: 2.2, seed: 77 });
    // a mat of fine roots through the joints of the slab underside near the hole
    const pts = []; for (let i = 0; i < 26; i++) pts.push([rr(HOLE.x0 - 0.8, HOLE.x1 + 0.8), FC.ceil - 0.01, R() < 0.5 ? rr(HOLE.z1, HOLE.z1 + 2.5) : rr(HOLE.z0 - 1.6, HOLE.z0)]);
    flora.hangingRoots(b, { from: pts, length: [0.3, 1.6], count: 26, seed: 78 });
  }

  // ---- the slope: slabs of the nave floor (travertine and black marble faces), big lumps, then thousands of pieces
  const slopeAt = (x, z) => slopeY(x, z);
  const grad = (x, z) => [(slopeAt(x + 0.2, z) - slopeAt(x - 0.2, z)) / 0.4, (slopeAt(x, z + 0.2) - slopeAt(x, z - 0.2)) / 0.4];
  if (dress) {
    const slabs = [[-3.8, -24.2, 1.5, 1.9, MAT.TRAVERTINE], [0.6, -26.0, 1.2, 1.4, MAT.MARBLE_BLACK], [-5.4, -27.4, 1.0, 1.6, MAT.TRAVERTINE], [1.9, -20.5, 1.6, 1.2, MAT.TRAVERTINE],
      [-1.6, -21.0, 0.9, 1.1, MAT.MARBLE_BLACK], [2.6, -28.6, 0.8, 1.0, MAT.TRAVERTINE], [-2.4, -29.5, 1.3, 1.0, MAT.TRAVERTINE], [-5.9, -21.3, 1.1, 0.9, MAT.CONCRETE_SMOOTH]];
    slabs.forEach(([x, z, w, l, m], i) => {
      const [, gz] = grad(x, z), tilt = Math.max(0, Math.atan(-gz) * 0.9 + rr(-0.1, 0.15));
      dress.fallenSlab(b, { x, z: z, y: slopeAt(x, z + l / 2) - 0.08, w, l, t: rr(0.14, 0.22), rot: PI + rr(-0.5, 0.5), tilt, seed: 300 + i, mat: m, rebar: m !== MAT.MARBLE_BLACK });
    });
    // large broken lumps of the slab: half buried
    for (let i = 0; i < 26; i++) {
      const x = rr(FC.x0 + 0.4, FC.x1 - 0.4), z = rr(HOLE.z0 + 0.5, FC.z1 - 1), s = rr(0.18, 0.5) * (1 + 0.6 * sstep(-24, -19, z));
      b.mat(R() < 0.3 ? MAT.CONCRETE_SPALLED : MAT.CONCRETE_ROUGH).tint(rr(0.8, 1.05));
      b.blob(x, slopeAt(x, z) + s * 0.2, z, s * rr(0.9, 1.5), s * rr(0.45, 0.8), s * rr(0.9, 1.4), { segs: 6, jitter: 0.32, seed: 500 + i });
    }
    // the scree: coarse at the foot and along the walls, fines high up; travertine and marble shards from the floor finish
    const kinds = { pebble: 1.5, chip: 3.5, crumb: 3, stoneChip: 1.4, brick: 0.05, tileShard: 1.3, plaster: 0.5, glass: 0.06, twig: 0.25, splinter: 0.2, nail: 0.05, scrap: 0.04 };
    dress.scatterDebris(b, { x0: FC.x0 + 0.05, z0: HOLE.z0 - 0.1, x1: FC.x1 - 0.05, z1: FC.z1 + 0.2, yFn: slopeAt, density: 4.5, seed: 61, kinds,
      mats: { tileShard: MAT.TRAVERTINE }, patchiness: 0.55, clump: 0.4,
      drift: { walls: [[FC.x0, HOLE.z0, FC.x0, FC.z1], [FC.x1, HOLE.z0, FC.x1, FC.z1], [FC.x0, FC.z1, SP.x0, FC.z1], [SP.x1, FC.z1, FC.x1, FC.z1]], width: 0.7, amp: 2.5, big: 0.6 },
      mask: (x, z) => 0.55 + 0.9 * sstep(-26, -19, z), lanes: [[[-1.2, -30.8], [-0.6, -26], [0, -21], [0, -17.5]]], laneWidth: 0.7, laneFactor: 0.35 });
    dress.scatterDebris(b, { x0: FC.x0 + 0.05, z0: HOLE.z0 - 0.1, x1: FC.x1 - 0.05, z1: FC.z1 + 0.2, yFn: slopeAt, density: 2.5, seed: 62,
      kinds: { tileShard: 1 }, mats: { tileShard: MAT.MARBLE_BLACK }, patchiness: 0.7, clump: 0.6 });
    // the spill of fines onto the spine floor
    dress.scatterDebris(b, { x0: SP.x0 + 0.05, z0: SP.z0, x1: SP.x1 - 0.05, z1: SP.z0 + 3.5, y: F, density: 30, seed: 63, kinds: { crumb: 4, chip: 2, pebble: 1, stoneChip: 0.6, tileShard: 0.4 },
      mask: (x, z) => 1 - sstep(SP.z0, SP.z0 + 3.5, z), mats: { tileShard: MAT.TRAVERTINE } });
  }

  // ---- the veiled statue of the nave, carried down with the floor: base wedged upright near the top, the body face down
  //      on the slope, the crowned head rolled to the foot.
  if (M) {
    const src = decimated(M, 'gothic_statue', 7000);
    const parts = M.fracture(src, { planes: [{ p: [0, 0.55, 0], n: [0.2, 1, -0.25], jag: 0.05 }, { p: [0, 1.38, 0], n: [-0.15, 1, 0.1], jag: 0.03 }], seed: 12 })
      .sort((a, c) => a.centre[1] - c.centre[1]);
    const S = 1.55;
    const base = parts[0], body = parts.find((p) => p.centre[1] > 0.6 && p.centre[1] < 1.35 && p.tris > 1500), head = parts.find((p) => p.centre[1] > 1.3 && p.tris > 300);
    M.place(b, base, { at: [-3.4, slopeAt(-3.4, -28.2) - 0.35, -28.2], yaw: PI + 0.5, pitch: 0.22, scale: S, collide: true });
    if (body) M.place(b, body, { at: [-1.9, slopeAt(-1.9, -24.6) - 0.15, -24.6], rest: 'front', yaw: 2.6, scale: S, collide: true });
    if (head) M.place(b, head, { at: [1.1, F + 0.02, -18.9], rest: 'left', yaw: -0.9, scale: S, collide: 'box' });
    for (const p of parts) if (p !== base && p !== body && p !== head && p.tris > 60) { const x = rr(-2.5, 0.5), z = rr(-23, -20); M.place(b, p, { at: [x, slopeAt(x, z) - 0.03, z], rest: 'cap', scale: S, yaw: R() * 6 }); }
    M.scatterChips(b, base, { at: [-2.6, slopeAt(-2.6, -25.5), -25.5], radius: 2.2, count: 60, size: 0.08, seed: 9 });
    M.scatterChips(b, base, { at: [0.8, F, -19.4], radius: 0.9, count: 25, size: 0.05, seed: 10 });
    // what came down with it: the bronze lantern from the nave, crushed, and a candelabrum
    M.place(b, decimated(M, 'lantern_chandelier_01', 1400), { at: [-4.6, slopeAt(-4.6, -20.6) - 0.05, -20.6], rest: 'side', yaw: 0.7, scale: 1.4 });
    M.place(b, decimated(M, 'candelabrum', 1200), { at: [2.6, F, -18.7], rest: 'side', yaw: 2.1 });
  }
  if (dress) {
    // hymn-board tablets and the frame they hung in, a broken bench, sheets of paper blown down
    for (let i = 0; i < 4; i++) { const x = rr(-5, 2.5), z = rr(-23, -18.6); dress.clutter(b, 'tablet', { x, y: slopeAt(x, z), z, rot: R() * 6, seed: 40 + i, state: 'lying' }); }
    dress.clutter(b, 'bench', { x: 2.5, y: slopeAt(2.5, -23.4) - 0.1, z: -23.4, rot: 0.9, seed: 7, state: 'broken' });
    for (let i = 0; i < 10; i++) { const x = rr(-6, 3.5), z = rr(-30, -18); dress.clutter(b, 'paperSheet', { x, y: slopeAt(x, z) + 0.02, z, seed: 90 + i }); }
  }
  // leaves blown in, a few weeds where the sun falls on the lip
  if (flora) {
    flora.leafLitter(b, { x0: HOLE.x0, z0: HOLE.z0 - 0.3, x1: HOLE.x1, z1: HOLE.z0 + 5, yFn: slopeAt, density: 0.45, seed: 5, mask: (x, z) => 1 - sstep(HOLE.z0 + 1, HOLE.z0 + 5, z) });
    flora.leafLitter(b, { x0: FC.x0, z0: FC.z1 - 3, x1: FC.x1, z1: FC.z1 + 1, yFn: (x, z) => Math.max(F, slopeAt(x, z)), density: 0.2, seed: 6 });
    flora.weeds(b, { x0: HOLE.x0 + 0.3, z0: HOLE.z0, x1: HOLE.x1 - 0.3, z1: HOLE.z0 + 1.6, yFn: slopeAt, density: 0.5, seed: 8 });
    if (M) M.scatter(b, [[decimated(M, 'nettle_tall_a', 500), 2], decimated(M, 'dandelion_b', 600), decimated(M, 'weed_02_a', 500)], { region: [HOLE.x0 + 0.3, HOLE.z0 + 0.1, HOLE.x1 - 0.3, HOLE.z0 + 2.2], count: 5, y: slopeAt, scale: [0.8, 1.3], seed: 31 });
  }
  b.pop();
}
