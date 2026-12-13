// world/crypt/reserve.js — (4) THE RESERVE OF STATUES under the east transept. Two long steel racks of heads, hands, busts and
// architectural fragments; a standing company of figures under dust sheets along the north wall. The lunette blades skim the rack
// tops and land on the north row: exactly where the blades land, two sheets have been pulled off, recently, and lie heaped at the
// feet of what they covered. Paper tags on everything; stencilled numbers on the wall.
import { F, RS, STAIR, WINDOWS, AW_DOOR, RS_DOOR } from './layout.js';
import { decimated } from './util.js';

const PI = Math.PI;
// where the blade from window wx falls at depth z (sun travels -0.07 in x per 0.96 in z)
const bladeX = (wx, z) => wx - 0.073 * (z - RS.z0);

export function dressReserve(b, lib) {
  const { MAT, DECAL, dress, models: M, rng, decalX, decalZ, decalFloor } = lib, R = rng(9090);
  const rr = (a, c) => a + (c - a) * R();
  b.push();

  // ---- racks: E-W, two bays each side of a cross aisle; heavy grey steel, shelves of timber boards
  const RACKS = [];
  for (const z of [10.4, 13.6]) for (const [xa, xc] of [[20.0, 25.6], [27.4, 31.8]]) RACKS.push({ xa, xc, za: z, zc: z + 0.62 });
  const LEV = [F + 0.12, F + 0.85, F + 1.58, F + 2.3];
  const heads = M ? [decimated(M, 'lion_head', 800), decimated(M, 'bull_head', 800), decimated(M, 'horse_head', 700), decimated(M, 'marble_bust_01', 1100),
    decimated(M, 'forearm_hand', 400), decimated(M, 'antique_ceramic_vase_01', 450)] : [];
  let tag = 0;
  RACKS.forEach((r, ri) => {
    b.mat(MAT.IRON_PAINTED).tint(0.55, 0.57, 0.58);
    const posts = Math.round((r.xc - r.xa) / 1.4);
    for (let i = 0; i <= posts; i++) { const x = r.xa + (r.xc - r.xa) * i / posts; for (const z of [r.za, r.zc - 0.05]) b.box(x - 0.03, F, z, x + 0.03, LEV[3] + 0.05, z + 0.05); }
    for (const y of LEV) {
      b.mat(MAT.IRON_PAINTED).tint(0.5, 0.52, 0.53).box(r.xa - 0.03, y - 0.06, r.za, r.xc + 0.03, y, r.za + 0.04).box(r.xa - 0.03, y - 0.06, r.zc - 0.04, r.xc + 0.03, y, r.zc);
      b.mat(MAT.WOOD).tint(0.85, 0.78, 0.68).box(r.xa, y, r.za + 0.01, r.xc, y + 0.025, r.zc - 0.01);
    }
    b.collide(r.xa - 0.05, F, r.za - 0.02, r.xc + 0.05, LEV[3] + 0.1, r.zc + 0.02);
    // what is on the shelves
    for (let li = 0; li < 4; li++) {
      const y = LEV[li] + 0.025;
      for (let x = r.xa + 0.35; x < r.xc - 0.3; x += rr(0.55, 0.95)) {
        const k = R(), zc = (r.za + r.zc) / 2 + rr(-0.06, 0.06);
        if (k < 0.3 && heads.length) {
          const p = heads[Math.floor(R() * heads.length)];
          const big = p === heads[3];
          M.place(b, p, { at: [x, y, zc], yaw: (ri < 2 ? 0 : PI) + rr(-0.6, 0.6), scale: big ? rr(0.8, 1.0) : rr(0.75, 1.1), rest: p === heads[4] ? 'side' : 'up' });
        } else if (k < 0.62) {          // a carved block: a capital or a fragment of moulding
          b.mat(R() < 0.5 ? MAT.TRAVERTINE : MAT.MARBLE_VEINED).tint(rr(0.85, 1.05));
          const w = rr(0.18, 0.4), h = rr(0.12, 0.3), d = rr(0.18, 0.4);
          b.push().translate(x, y, zc).rotY(rr(-0.3, 0.3)).box(-w / 2, 0, -d / 2, w / 2, h * 0.7, d / 2).box(-w / 2 - 0.03, h * 0.7, -d / 2 - 0.03, w / 2 + 0.03, h, d / 2 + 0.03).pop();
        } else if (k < 0.72 && dress) {
          dress.clutter(b, 'crate', { x, y, z: zc, rot: rr(-0.1, 0.1), seed: 400 + tag, h: rr(0.2, 0.35), w: 0.4, d: 0.4 });
        } else if (k < 0.8 && dress) {
          dress.clutter(b, 'books', { x, y, z: zc, seed: 450 + tag, state: 'stack' });
        } else continue;
        // a paper tag on the shelf edge in front of each thing (both faces of the rack)
        const face = (tag & 1) ? r.za : r.zc;
        if (tag % 3 !== 2) decalZ(b, DECAL.PAINT, 'ccrypt_label' + (1 + tag % 6), x, y - 0.035, face + ((tag & 1) ? -0.004 : 0.004), 0.1, 0.06, (tag & 1) ? -1 : 1);
        tag++;
      }
    }
  });

  // ---- the standing company along the north wall, under sheets; two uncovered in the blades
  const north = RS.z1 - 0.95;
  const blades = [bladeX(WINDOWS[2], north), bladeX(WINDOWS[4], north)];
  const slots = [];
  for (let x = 19.6; x < 33.6; x += 1.3) slots.push(x);
  slots.forEach((x, i) => {
    const bare = blades.findIndex((bx) => Math.abs(bx - x) < 0.65);
    const z = north + rr(-0.12, 0.12), h = rr(1.55, 1.9), plinth = rr(0.25, 0.45);
    // plinth
    b.mat(R() < 0.5 ? MAT.TRAVERTINE : MAT.CONCRETE_SMOOTH).tint(rr(0.85, 1.0)).box(x - 0.32, F, z - 0.32, x + 0.32, F + plinth, z + 0.32);
    b.collide(x - 0.34, F, z - 0.34, x + 0.34, F + plinth + h, z + 0.34);
    if (bare >= 0 && M) {
      M.place(b, decimated(M, 'greek_slave', 5000), { at: [x, F + plinth, z], yaw: PI + (bare ? 0.35 : -0.3), height: h });
      if (dress) dress.clothDrop(b, { x: x + (bare ? 0.75 : -0.8), z: z - 0.55, floor: F, w: 2.2, l: 2.6, crumple: 0.55, mode: 'heap', holds: 2, seed: 600 + i, tint: [0.86, 0.84, 0.78], quality: 20 });
      decalFloor(b, DECAL.PAINT, 'blot2', x, F + 0.002, z - 0.9, 1.6, 1.2, rr(0, 3));
    } else if (dress) {
      const cols = [{ type: 'box', c: [x, F + plinth / 2, z], h: [0.32, plinth / 2, 0.32], round: 0.02 },
        { type: 'capsule', a: [x + rr(-0.05, 0.05), F + plinth + 0.25, z], b: [x, F + plinth + h - 0.35, z + rr(-0.06, 0.06)], r: rr(0.2, 0.27) },
        { type: 'sphere', c: [x + rr(-0.05, 0.05), F + plinth + h - 0.14, z], r: 0.14 }];
      if (R() < 0.5) cols.push({ type: 'capsule', a: [x - 0.2, F + plinth + h - 0.5, z], b: [x - 0.42, F + plinth + h - 0.15 + rr(-0.3, 0.3), z - 0.15], r: 0.07 });   // a raised arm
      dress.clothDrop(b, { x, z, floor: F, w: 2.0, l: 2.4, colliders: cols, mode: 'lay', seed: 620 + i, tint: [rr(0.74, 0.84), rr(0.72, 0.8), rr(0.64, 0.72)], quality: 16, pool: 1.1, wrinkle: 0.4 });
    }
    decalX(b, DECAL.PAINT, 'ccrypt_label' + (1 + i % 6), x + 0.321, F + plinth * 0.5, z, 0.12, 0.072, 1);
  });

  // ---- the horse: too big for the racks, standing on its own in the north-east, under a tarp that is too small
  if (M && dress) {
    const hx = 32.6, hz = 12.6;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.85).box(hx - 0.8, F, hz - 1.15, hx + 0.8, F + 0.22, hz + 1.15);
    b.collide(hx - 0.8, F, hz - 1.15, hx + 0.8, F + 2.4, hz + 1.15);
    M.place(b, decimated(M, 'horse_statue_01', 4500), { at: [hx, F + 0.22, hz], yaw: PI / 2, height: 2.05 });
    dress.clothDrop(b, { x: hx, z: hz + 0.3, floor: F + 0.22, w: 1.6, l: 2.0, mode: 'lay', seed: 640, tint: [0.42, 0.44, 0.36], quality: 20, stiffness: 0.6,
      colliders: [{ type: 'box', c: [hx, F + 1.25, hz + 0.1], h: [0.28, 0.25, 0.75], round: 0.1 }, { type: 'capsule', a: [hx, F + 1.5, hz - 0.6], b: [hx, F + 2.15, hz - 0.95], r: 0.15 }] });
  }

  // ---- the south strip under the lunettes: things laid out on pallets, in the light
  if (M && dress) {
    const zz = RS.z0 + 1.25;
    for (const [x, id, rest, yaw, s] of [[19.4, 'greek_slave', 'back', 0.08, 1.0], [24.0, 'marble_bust_01', 'back', 2.4, 1.4], [27.0, 'bull_head', 'left', 0.5, 1.3]]) {
      b.mat(MAT.WOOD).tint(0.75, 0.68, 0.55);
      const L = id === 'greek_slave' ? 1.9 : 1.1;
      for (let k = 0; k < 5; k++) b.box(x - L / 2 + k * (L - 0.1) / 4, F + 0.02, zz - 0.5, x - L / 2 + k * (L - 0.1) / 4 + 0.1, F + 0.14, zz + 0.5);
      b.box(x - L / 2, F, zz - 0.48, x + L / 2, F + 0.02, zz - 0.4).box(x - L / 2, F, zz + 0.4, x + L / 2, F + 0.02, zz + 0.48);
      b.collide(x - L / 2, F, zz - 0.5, x + L / 2, F + 0.5, zz + 0.5);
      const p = decimated(M, id, id === 'greek_slave' ? 5000 : 1100);
      if (id === 'greek_slave') M.place(b, p, { at: [x, F + 0.14, zz], rest, yaw: PI / 2 + yaw, height: 1.62 });
      else M.place(b, p, { at: [x, F + 0.14, zz], rest, yaw, scale: s });
      decalFloor(b, DECAL.PAINT, 'ccrypt_label' + (1 + Math.round(x) % 6), x + L / 2 - 0.15, F + 0.142, zz + 0.3, 0.12, 0.072, rr(0, 1));
    }
    // a sheet laid out flat on the floor, ready
    dress.clothDrop(b, { x: 22.1, z: RS.z0 + 1.2, floor: F, w: 1.4, l: 2.2, mode: 'flat', fold: 0.3, seed: 650, tint: [0.85, 0.83, 0.77], quality: 16, rot: PI / 2 });
  }
  // ---- the corridor from the undercroft door to the areaway door: a trolley, crates, a trail in the dust
  if (dress) {
    for (const [x, z, h, rot] of [[33.2, 9.0, 0.6, 0.1], [33.3, 9.75, 0.45, -0.05], [33.1, 9.4, 0.3, 0.3]]) dress.clutter(b, 'crate', { x, y: F + (h === 0.3 ? 0.6 : 0), z, rot, seed: Math.round(z * 10), h, w: 0.6, d: 0.6 });
    b.collide(32.85, F, 8.65, 33.65, F + 0.62, 10.1);
    dress.clutter(b, 'ladder', { x: RS.x1 - 0.15, y: F, z: 15.5, rot: -PI / 2, seed: 660, state: 'lean' });
    const ox = 29.0, oz = 2.3;         // a flat trolley with a sheeted bundle
    b.mat(MAT.IRON_PAINTED).tint(0.35, 0.36, 0.36).box(ox - 0.75, F + 0.18, oz - 0.4, ox + 0.75, F + 0.24, oz + 0.4);
    for (const [dx, dz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) b.mat(MAT.BLACK).cyl(ox + dx, F + 0.09, oz + dz - 0.03, 0.09, 0.06, { segs: 8, axis: 'z' });
    b.mat(MAT.IRON_PAINTED).tube([[ox + 0.75, F + 0.24, oz - 0.35], [ox + 1.0, F + 0.95, oz - 0.35], [ox + 1.0, F + 0.95, oz + 0.35], [ox + 0.75, F + 0.24, oz + 0.35]], 0.015, { segs: 5 });
    b.collide(ox - 0.75, F, oz - 0.4, ox + 1.0, F + 0.9, oz + 0.4);
    dress.clothDrop(b, { x: ox, z: oz, floor: F + 0.24, w: 1.3, l: 1.5, mode: 'lay', seed: 661, tint: [0.8, 0.78, 0.72], quality: 16,
      colliders: [{ type: 'box', c: [ox - 0.1, F + 0.42, oz], h: [0.5, 0.18, 0.22], round: 0.05 }, { type: 'sphere', c: [ox + 0.45, F + 0.45, oz], r: 0.16 }] });
    // dust: heavy along the walls and under the racks, a clean trail between the doors and to the north row
    dress.scatterDebris(b, { x0: RS.x0 + 0.05, z0: RS.z0 + 0.05, x1: RS.x1 - 0.05, z1: RS.z1 - 0.05, y: F, density: 2.2, seed: 670,
      kinds: { crumb: 3, chip: 2, plaster: 2, stoneChip: 1.2, pebble: 0.6, splinter: 0.4, nail: 0.15, scrap: 0.2 }, mats: { stoneChip: MAT.MARBLE_VEINED },
      mask: (x, z) => (x > STAIR.x0 - 0.1 && x < STAIR.x1 + 0.1 && z > STAIR.z0 - 0.1 && z < STAIR.z1 + 0.1 ? 0 : 1),
      drift: { walls: [[RS.x0, RS.z1, RS.x1, RS.z1], [RS.x1, RS.z0, RS.x1, RS.z1], [RS.x0, RS.z0, RS.x0, RS.z1]], width: 0.3, amp: 4 },
      lanes: [[[RS.x0, 9.0], [26, 8.8], [31.2, 8.4], [33.2, 6.0], [33.2, RS.z0]], [[26.5, 9], [26.5, 15.0]], [[RS.x0, 9.0], [19.2, 5]]], laneWidth: 0.9, laneFactor: 0.1 });
  }
  decalFloor(b, DECAL.PAINT, 'blot4', 26.5, F + 0.002, 12.0, 1.4, 2.6, 0);
  decalZ(b, DECAL.PAINT, 'ccrypt_stencil', 21.0, -3.2, RS.z1 - 0.006, 1.6, 0.5, -1);
  decalZ(b, DECAL.PAINT, 'ccrypt_stencil', 30.6, -3.2, RS.z1 - 0.006, 1.6, 0.5, -1);
  decalX(b, DECAL.PAINT, 'ccrypt_mark', RS.x1 - 0.006, -4.1, 6.0, 1.0, 1.0, -1);
  b.pop();
}
