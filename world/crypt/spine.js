// world/crypt/spine.js — (2) THE SPINE and its cells. The blade of sun that comes all the way from the nave's broken floor lies on
// the floor between z -9 and -5.6: the best things are put there. Cells: W1 bricked to knee height with one chair facing the wall,
// E1 offerings that look recent, W2 the tablet store, E2 the stair that goes down further than it should, W3 an old camp,
// E3 an abandoned repair.
import { F, TOP, SP, CELLS } from './layout.js';
import { decimated, sstep } from './util.js';

const PI = Math.PI;

export function dressSpine(b, lib) {
  const { MAT, DECAL, dress, flora, models: M, rng, decalX, decalZ, decalFloor } = lib, R = rng(5150);
  const rr = (a, c) => a + (c - a) * R();
  const { x0, x1, z0, z1, spring } = SP;
  b.push();

  // ---- services along the vault: a conduit on brackets, old lamp housings on the ribs, a sagging cable
  b.mat(MAT.RUST_STEEL).tint(0.9);
  b.tube([[x1 - 0.12, spring - 0.25, z0 + 0.2], [x1 - 0.12, spring - 0.25, z1 - 0.2]], 0.035, { segs: 6 });
  for (let z = z0 + 0.8; z < z1; z += 1.6) b.mat(MAT.IRON_PAINTED).box(x1 - 0.2, spring - 0.32, z - 0.03, x1, spring - 0.18, z + 0.03);
  for (const z of [-16.4, -11.5, -6.5, -1.6]) {
    b.mat(MAT.IRON_PAINTED).tint(0.8).box(-0.16, SP.crown - 0.55, z - 0.16, 0.16, SP.crown - 0.35, z + 0.16);
    b.mat(MAT.RUST_STEEL).box(-0.11, SP.crown - 0.6, z - 0.11, 0.11, SP.crown - 0.55, z + 0.11);
  }
  if (dress) dress.cable(b, { a: [-0.05, SP.crown - 0.5, -16.4], c: [-0.05, SP.crown - 0.5, -6.5], sag: 0.6 });
  if (dress) dress.cable(b, { a: [-0.05, SP.crown - 0.5, -6.5], c: [0.6, F, -4.6], sag: 0.2, floor: F });   // one span has come down

  // ---- signs: the enamel plaque at the south end, chalk way-marks pointing north, charcoal counts
  b.mat(MAT.IRON_PAINTED).box(-1.15, -3.25, z0 + 0.0, 1.15, -2.1, z0 + 0.03);
  decalZ(b, DECAL.PAINT, 'ccrypt_board', 0, -2.68, z0 + 0.03, 2.25, 1.12, 1);
  decalX(b, DECAL.PAINT, 'ccrypt_arrow1', x0, -4.9, -12.0, 0.7, 0.35, 1);
  decalX(b, DECAL.PAINT, 'ccrypt_arrow2', x1, -5.0, -7.2, 0.7, 0.35, -1);
  decalX(b, DECAL.PAINT, 'ccrypt_arrow1', x0, -5.1, -2.6, 0.6, 0.3, 1);
  decalZ(b, DECAL.PAINT, 'streak1', -1.6, -4.4, z0 + 0.01, 0.35, 1.6, 1);
  decalX(b, DECAL.PAINT, 'streak2', x1, -4.4, -12.6, 0.3, 1.5, -1);
  decalX(b, DECAL.PAINT, 'streak3', x0, -4.1, -6.0, 0.3, 1.6, 1);

  // ---- the floor: drifts against the walls, a worn path, the fall of light between z -9 and -5.6
  if (dress) {
    dress.scatterDebris(b, { x0: x0 + 0.03, z0: z0 + 3.2, x1: x1 - 0.03, z1: z1 - 0.1, y: F, density: 4.5, seed: 71,
      kinds: { crumb: 3, chip: 3, pebble: 1.5, plaster: 1.6, stoneChip: 0.6, tileShard: 0.6, glass: 0.15, twig: 0.3, splinter: 0.3, nail: 0.1, scrap: 0.1, butt: 0.05 },
      drift: { walls: [[x0, z0, x0, z1], [x1, z0, x1, z1]], width: 0.35, amp: 6, big: 0.7 }, lanes: [[[0, z0], [0.2, -9], [-0.2, z1]]], laneWidth: 0.9, laneFactor: 0.08,
      mats: { tileShard: MAT.TILE_FLOOR }, patchiness: 0.5 });
    // under the blade of light: shards of the window glass and a hand-sized drift of leaves and grit
    dress.scatterDebris(b, { x0: x0 + 0.1, z0: -9.4, x1: x1 - 0.1, z1: -5.2, y: F, density: 10, seed: 72, kinds: { glass: 2, crumb: 3, chip: 1.4, pebble: 0.6, twig: 0.8, tileShard: 0.4 }, patchiness: 0.6, clump: 0.5,
      mats: { tileShard: MAT.TRAVERTINE } });
  }
  if (flora) flora.leafLitter(b, { x0: x0 + 0.05, z0: -10, x1: x1 - 0.05, z1: -4.8, y: F, density: 0.5, seed: 12, mask: (x, z) => 0.3 + 0.7 * sstep(1.2, 2.4, Math.abs(x)) });
  if (dress) {
    // a fallen enamel plaque lies face up in the light, the twin of the one on the south wall
    b.push().translate(0.7, F + 0.012, -7.4).rotY(0.35);
    b.mat(MAT.IRON_PAINTED).box(-0.55, -0.012, -0.28, 0.55, 0.0, 0.28);
    b.pop();
    decalFloor(b, DECAL.PAINT, 'ccrypt_board', 0.7, F + 0.003, -7.4, 1.1, 0.55, -0.35);
    // a brass candlestick standing upright in the sun, its stub burned down to nothing
    if (M) M.place(b, decimated(M, 'candlestick_brass', 900), { at: [-0.6, F, -6.7], yaw: 0.4 });
    for (let i = 0; i < 6; i++) dress.clutter(b, 'paperSheet', { x: rr(-2, 2), y: F, z: rr(-10, -4), seed: 140 + i });
  }

  // ---- the cells
  const cell = (ci, side) => { const c = CELLS[ci], xa = side < 0 ? -6.5 : 3.5, xb = side < 0 ? -3.5 : 6.5; return { c, xa, xb, za: c - 1.3, zb: c + 1.3, xm: (xa + xb) / 2 }; };
  // W1: bricked to knee height, the top courses pushed in; inside, one tall chair faces the back wall; the walls are covered in counts
  {
    const { c, xa, xb, za, zb, xm } = cell(0, -1);
    b.mat(MAT.BRICK).tint(0.95, 0.88, 0.84);
    for (let k = 0; k < 6; k++) { const y = F + k * 0.17; b.box(x0 - 0.75, y, c - 0.6, x0 - 0.5, y + 0.165, c + 0.6); }
    for (let k = 0; k < 7; k++) { const zz = c - 0.55 + k * 0.17; b.box(x0 - 0.75, F + 1.02, zz, x0 - 0.5, F + 1.02 + 0.08 + R() * 0.12, zz + 0.16); }
    b.collide(x0 - 0.8, F, c - 0.6, x0 - 0.45, F + 1.1, c + 0.6);
    for (let i = 0; i < 18; i++) {   // bricks fallen out into the spine and in
      const out = R() < 0.6, x = out ? rr(x0 + 0.1, x0 + 1.1) : rr(x0 - 1.6, x0 - 0.9), z = c + rr(-0.8, 0.8);
      b.push().translate(x, F + 0.035, z).rotY(R() * PI).rotX(R() < 0.3 ? PI / 2 : 0);
      b.mat(MAT.BRICK).tint(rr(0.8, 1.05), 0.85, 0.8).box(-0.11, -0.035, -0.05, 0.11, 0.035, 0.05); b.pop();
    }
    if (M) M.place(b, decimated(M, 'WoodenChair_01', 1800), { at: [xa + 0.9, F, c], yaw: -PI / 2, height: 1.9 });
    decalZ(b, DECAL.PAINT, 'ccrypt_tally', xm, -4.9, za + 0.002, 2.6, 1.3, 1);
    decalZ(b, DECAL.PAINT, 'ccrypt_tally', xm, -4.6, zb - 0.002, 2.6, 1.3, -1);
    decalX(b, DECAL.PAINT, 'ccrypt_tally', xa, -4.8, c, 2.4, 1.2, 1);
    if (dress) dress.scatterDebris(b, { x0: xa + 0.05, z0: za + 0.05, x1: xb - 0.4, z1: zb - 0.05, y: F, density: 6, seed: 73, kinds: { crumb: 3, plaster: 2, chip: 1 }, drift: { walls: [[xa, za, xa, zb]], width: 0.3, amp: 6 } });
  }
  // E1: the offering place — candles that look recent, paper slips, the soot climbing the wall
  {
    const { c, xa, xb, za, zb } = cell(0, 1);
    if (dress) dress.shrineOfferings(b, { x: xb - 0.75, y: F, z: c, rot: -PI / 2, seed: 17, amount: 0.35 });
    decalX(b, DECAL.PAINT, 'ccrypt_soot', xb, -4.6, c, 1.8, 1.8, -1);
    decalX(b, DECAL.PAINT, 'ccrypt_tally', xb, -5.3, c - 0.2, 1.4, 0.7, -1);
    if (dress) dress.scatterDebris(b, { x0: xa + 0.05, z0: za + 0.05, x1: xb - 0.05, z1: zb - 0.05, y: F, density: 5, seed: 74, kinds: { crumb: 3, chip: 1 } });
  }
  // W2: the tablet store — plank shelves on iron brackets, tablets stacked and leaning, a few fallen
  {
    const { c, xa, xb, za, zb } = cell(1, -1);
    for (const [zw, s] of [[za, 1], [zb, -1]]) for (const y of [F + 0.45, F + 1.15, F + 1.85]) {
      b.mat(MAT.WOOD).tint(0.9, 0.8, 0.7).box(xa + 0.05, y, s > 0 ? zw : zw - 0.42, xb - 0.15, y + 0.035, s > 0 ? zw + 0.42 : zw);
      for (const x of [xa + 0.4, xb - 0.6]) b.mat(MAT.RUST_STEEL).box(x, y - 0.22, s > 0 ? zw : zw - 0.3, x + 0.03, y, s > 0 ? zw + 0.3 : zw);
      if (dress) for (let k = 0; k < 4; k++) {
        const x = xa + 0.35 + k * 0.62 + rr(-0.1, 0.1);
        b.push().translate(x, y + 0.035, zw + s * 0.2).rotY(s > 0 ? PI : 0);
        dress.clutter(b, 'tablet', { x: 0, z: 0, rot: rr(-0.1, 0.1), seed: 200 + k + Math.round(y * 10), state: R() < 0.7 ? 'lean' : 'flat', w: rr(0.25, 0.4), h: rr(0.3, 0.55) });
        b.pop();
      }
    }
    if (dress) for (let k = 0; k < 4; k++) dress.clutter(b, 'tablet', { x: rr(xa + 0.6, xb - 0.6), y: F, z: c + rr(-0.5, 0.5), rot: R() * 6, seed: 260 + k, state: 'flat' });
    b.collide(xa, F, za, xb - 0.1, F + 2.2, za + 0.45).collide(xa, F, zb - 0.45, xb - 0.1, F + 2.2, zb);
    decalX(b, DECAL.PAINT, 'ccrypt_stencil', xa, -4.3, c, 1.3, 0.4, 1);
  }
  // E2: the deep stair — chalk marks going down, candle stubs on every third step, a rope run down to the iron door
  {
    const dc = b.deepCell || { tz0: -9.6, tz1: -8.4, sx0: 4.6, sx1: 9.1, yb: -9.4 };
    decalX(b, DECAL.PAINT, 'ccrypt_arrow2', 6.5, -5.2, CELLS[1] - 0.85, 0.5, 0.25, -1);
    if (dress) {
      for (let i = 2; i < 15; i += 3) dress.clutter(b, 'candle', { x: dc.sx0 + i * 0.3 + 0.15, y: F - (i + 1) * 0.2, z: dc.tz0 + 0.18, seed: 300 + i, count: 1 });
      dress.rope(b, { a: [dc.sx0 - 0.4, F + 0.02, dc.tz1 - 0.1], c: [dc.sx1 + 0.4, dc.yb + 0.9, dc.tz1 - 0.08], sag: 0.05, floor: null, r: 0.012 });
    }
    decalX(b, DECAL.ENGRAVED, 'glyph7', 9.93, dc.yb + 1.5, (dc.tz0 + dc.tz1) / 2, 0.3, 0.3, -1);
  }
  // W3: a camp, decades cold
  {
    const { c, xa, xb } = cell(2, -1);
    if (dress) {
      const cx = (xa + xb) / 2 - 0.4;
      dress.bedroll(b, { x: cx, y: F, z: c, rot: 0.08, seed: 23, quality: 20, pillow: false });
      dress.clutter(b, 'crate', { x: cx + 1.0, y: F, z: c + 0.75, rot: 0.2, seed: 24, h: 0.32 });
      dress.clutter(b, 'lantern', { x: cx + 1.0, y: F + 0.32, z: c + 0.75, seed: 25, state: 'stand' });
      dress.clutter(b, 'pot', { x: cx + 1.2, y: F, z: c - 0.6, seed: 26, state: 'stand' });
      for (let k = 0; k < 4; k++) dress.clutter(b, 'bottle', { x: cx + rr(-0.6, 1.4), y: F, z: c + rr(-1.1, 1.1), seed: 27 + k });
      dress.clutter(b, 'books', { x: cx - 0.6, y: F, z: c - 0.9, seed: 32, state: 'fallen' });
      dress.clutter(b, 'newspapers', { x: cx + 1.3, y: F, z: c + 0.1, seed: 33 });
      dress.scatterDebris(b, { x0: xa + 0.05, z0: c - 1.25, x1: xb - 0.05, z1: c + 1.25, y: F, density: 14, seed: 34, kinds: { scrap: 2, butt: 2.5, cap: 1, glass: 1.5, crumb: 2, splinter: 1.5, chip: 1 }, avoid: [[cx - 0.4, c - 1.0, cx + 0.4, c + 1.0]] });
    }
  }
  // E3: an abandoned repair: trestles, sacks of render, a half-mixed tub gone hard, tools
  {
    const { c, xa, xb } = cell(2, 1);
    if (dress) {
      dress.clutter(b, 'trestle', { x: (xa + xb) / 2 + 0.3, y: F, z: c + 0.6, rot: 0, seed: 31 });
      dress.clutter(b, 'plank', { x: (xa + xb) / 2 + 0.3, y: F + 0.8, z: c + 0.6, rot: 0.03, seed: 32, l: 2.2 });
      dress.clutter(b, 'bucket', { x: (xa + xb) / 2 - 0.2, y: F + 0.83, z: c + 0.62, seed: 33, state: 'stand' });
      for (let k = 0; k < 3; k++) dress.sack(b, { x: xb - 0.35, y: F, z: c - 1.0 + k * 0.45, rot: R() * 3, seed: 34 + k, H: 0.6, lean: R() * 0.2 });
      dress.clutter(b, 'brickStack', { x: xa + 0.6, y: F, z: c - 0.8, rot: 0.1, seed: 38 });
      dress.clutter(b, 'ladder', { x: xa + 0.15, y: F, z: c + 0.5, rot: PI / 2, seed: 39, state: 'lean' });
      dress.scatterDebris(b, { x0: xa + 0.05, z0: c - 1.25, x1: xb - 0.05, z1: c + 1.25, y: F, density: 18, seed: 40, kinds: { crumb: 3, plaster: 2, brick: 0.4, chip: 2, splinter: 1, nail: 0.5, butt: 0.3 } });
    }
  }
  b.pop();
}
