// world/nave/stories.js — who was here. WEST aisle: six cells behind bronze grilles, each holding an apparatus of the order and offerings
// (an armillary, a lens aimed at the window, a balance, a pendulum over an engraved disc, a cell bricked up, a veiled shape on an iron
// bed). EAST aisle: the later occupation — a camp by the tower door, an abandoned restoration job (scaffold, plaster casts, a marble
// figure on timber cradles, the survey sheet), a second camp with a fire drum, and the looters' hoard of prised bronze.
// Nave: the swept tower floor, offerings at the colossus' head.
import { GROUP, FLAG } from '../kit.js';
import { MAT, DECAL } from '../defs.js';
import { rng, rr, gauss, lerp, hash, prism, qn, PI, TAU } from './util.js';
import { BAYS, PIERS, WIN } from './shell.js';
import { floorY } from './floor.js';
import { lite } from './mdl.js';

const CELL = { x0: -17.0, x1: -13.0, h: 2.9, t: 0.22 };

export function buildStories(b, lib) {
  const R = rng(9090), M = lib.models, dr = lib.dress;
  b.push().group(GROUP.OPAQUE).flags(0).tess(10);
  const dZ = (kind, name, x, y, z, w, h, s) => { try { lib.decalZ(b, kind, name, x, y, z, w, h, s); } catch (e) { /* */ } };
  const dX = (kind, name, x, y, z, w, h, s) => { try { lib.decalX(b, kind, name, x, y, z, w, h, s); } catch (e) { /* */ } };
  const dF = (kind, name, x, y, z, w, h, r) => { try { lib.decalFloor(b, kind, name, x, y, z, w, h, r); } catch (e) { /* */ } };

  // ================================================================ WEST AISLE: the cells
  const cellBays = BAYS.slice(1, 7);   // bay -52 stays clear: the west tower door opens into it
  cellBays.forEach((bc, i) => {
    if (bc === -28) return;   // crushed by the gallery's fallen bay (world/nave/falls.js)
    const za = bc - 2.45, zb = bc + 2.45, cx = (CELL.x0 + CELL.x1) / 2;
    // screen walls with a coping, the cell plate on the front end
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.84).lm(8);
    for (const z of [za, zb]) {
      b.box(CELL.x0 - 0.02, -0.05, z - CELL.t / 2, CELL.x1, CELL.h, z + CELL.t / 2, '-y');
      b.mat(MAT.TRAVERTINE).tint(0.85); b.box(CELL.x0 - 0.02, CELL.h, z - CELL.t / 2 - 0.04, CELL.x1 + 0.04, CELL.h + 0.08, z + CELL.t / 2 + 0.04); b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.84);
      b.collide(CELL.x0, 0, z - CELL.t / 2, CELL.x1, CELL.h, z + CELL.t / 2);
    }
    dX(DECAL.PAINT, 'cnave_cell' + (i + 1), CELL.x1 + 0.001, 1.85, za, 0.2, 0.1, 1);
    // bronze grille gates (two leaves): most hang open, one cell's gate is chained shut
    const open = i !== 2;
    b.mat(MAT.BRONZE).tint(0.6, 0.62, 0.52).lm(0);
    for (const side of [0, 1]) {
      const hz = side ? zb - CELL.t / 2 : za + CELL.t / 2, dir = side ? -1 : 1, W = (zb - za - CELL.t) / 2 - 0.02;
      const ang = open ? dir * (side ? -1 : 1) * rr(R, 0.9, 1.6) : 0;
      b.push().translate(CELL.x1 + 0.05, 0.03, hz).rotY(open ? (side ? 1 : -1) * rr(R, 0.9, 1.5) : 0);
      // local: leaf runs along +z*dir from the hinge
      const zz = (t) => dir * t;
      b.box(-0.02, 0.05, Math.min(0, zz(W)), 0.02, 0.1, Math.max(0, zz(W)));
      b.box(-0.02, 2.2, Math.min(0, zz(W)), 0.02, 2.26, Math.max(0, zz(W)));
      b.box(-0.02, 1.1, Math.min(0, zz(W)), 0.02, 1.14, Math.max(0, zz(W)));
      for (let t = 0.06; t < W; t += 0.13) { if (hash(i, side * 50 + t * 100, 9) < 0.08) continue; b.push().translate(0, 0.05, zz(t)); b.cyl(0, 0, 0, 0.012, 2.3, { segs: 5, caps: false }); b.pop(); }
      b.pop();
    }
    if (!open) { b.mat(MAT.RUST_STEEL).tint(1); for (let k = 0; k < 9; k++) { const z = bc - 0.15 + k * 0.035; b.push().translate(CELL.x1 + 0.08, 1.12 - Math.abs(k - 4) * 0.03, z).rotZ(PI / 2).rotY(k % 2 ? 0 : PI / 2); b.cyl(0, -0.025, 0, 0.018, 0.05, { segs: 5, caps: false }); b.pop(); } b.collide(CELL.x1, 0, za, CELL.x1 + 0.1, 2.3, zb); }
    // contents
    [armillary, lens, balance, pendulum, bricked, bed][i](b, R, lib, cx, bc, za, zb);
    // the floor of each cell: dust, wax, pigeon sticks — more under the window
    if (dr && i !== 4) dr.scatterDebris(b, { x0: CELL.x0 + 0.08, z0: za + 0.15, x1: CELL.x1 - 0.05, z1: zb - 0.15, yFn: (x, z) => floorY(x, z) + 0.002, density: 4, seed: 600 + i,
      kinds: { plaster: 1.5, twig: 1.2, scrap: 0.4, splinter: 0.3 },
      drift: { walls: [[CELL.x0, za, CELL.x0, zb], [CELL.x0, za, CELL.x1, za], [CELL.x0, zb, CELL.x1, zb]], width: 0.35, amp: 3 } });
  });

  // ================================================================ EAST AISLE: the occupation and the restoration
  if (dr) {
    // camp by the tower door, under a tarp lean-to against the outer wall
    dr.campsite(b, { x: 14.6, z: -51.6, rot: PI / 2 + 0.1, seed: 5, tarp: false, fire: 'ring', extras: 0.25, quality: 22 });
    dZ(DECAL.PAINT, 'cnave_squat', 16.99, 2.0, -50.0, 1.6, 0.8, 1); // (on the outer wall face, x = 17: use decalX)
  }
  if (dr) {
    dX(DECAL.PAINT, 'cnave_squat', 16.995, 2.1, -50.2, 1.7, 0.85, -1);
    dX(DECAL.PAINT, 'cnave_notice1', 16.995, 1.6, -53.1, 0.4, 0.56, -1);
    dX(DECAL.PAINT, 'cnave_notice2', 16.995, 1.55, -52.5, 0.4, 0.56, -1);
    // the restorers' work site with its scaffold tower against the aisle wall
    dr.workSite(b, { x: 13.6, z: -43.8, rot: -PI / 2, seed: 8, scaffold: true, amount: 0.2 });
  }
  // plaster casts on trestles (bay -36): heads, hands, a full-size cast of the figure half under a tarp
  if (M && dr) {
    const tz = -36.6, tx = 13.4;
    dr.clutter(b, 'trestle', { x: tx - 0.9, z: tz, rot: 0, seed: 20 }); dr.clutter(b, 'trestle', { x: tx + 0.9, z: tz, rot: 0, seed: 21 });
    for (let k = 0; k < 3; k++) dr.clutter(b, 'plank', { x: tx, y: 0.8 + k * 0.031, z: tz - 0.25 + k * 0.22, rot: PI / 2 + gauss(R) * 0.02, seed: 22 + k, l: 2.6 });
    const plaster = [1.55, 1.52, 1.45], top = 0.8 + 3 * 0.031;
    const castBust = lite('marble_bust_01', 1500);
    for (let k = 0; k < 2; k++) M.place(b, castBust, { at: [tx - 1.0 + k * 0.62, top, tz + gauss(R) * 0.08], yaw: N0(k), mat: MAT.CONCRETE_SMOOTH, tint: plaster, scale: rr(R, 0.95, 1.1) });
    M.place(b, lite('forearm_hand', 1000), { at: [tx + 1.1, top, tz + 0.3], yaw: 1.2, mat: MAT.CONCRETE_SMOOTH, tint: plaster });
    M.place(b, lite('forearm_hand', 1000), { at: [tx + 0.85, top, tz - 0.25], yaw: 2.0, mat: MAT.CONCRETE_SMOOTH, tint: plaster });
    M.place(b, lite('forearm_hand', 1000), { at: [tx - 1.6, 0, tz + 0.8], yaw: 0.4, mat: MAT.CONCRETE_SMOOTH, tint: plaster });
    // the full cast stands facing north like the rest, a tarp thrown over its shoulders
    const cx = 15.6, cz = -38.6;
    M.place(b, lite('greek_slave', 3000), { at: [cx, 0, cz], yaw: 0, mat: MAT.CONCRETE_SMOOTH, tint: plaster, collide: true });
    dr.clothDrop(b, { x: cx, z: cz, floor: 0, w: 1.6, l: 2.2, rot: 0.4, mode: 'lay', seed: 31, tint: [0.25, 0.32, 0.42], pattern: 'plain', stiffness: 0.55, quality: 18,
      colliders: [{ type: 'capsule', a: [cx, 0.1, cz], b: [cx, 1.42, cz], r: 0.2 }, { type: 'sphere', c: [cx, 1.55, cz], r: 0.12 }] });
    for (let k = 0; k < 2; k++) dr.sack(b, { x: 11.2 + k * 0.5, z: -34.6 + gauss(R) * 0.2, seed: 40 + k, tint: [0.75, 0.72, 0.62] });
    dr.clutter(b, 'bucket', { x: 12.0, z: -35.4, seed: 44, state: 'stand' }); dr.clutter(b, 'bucket', { x: 14.8, z: -35.0, seed: 45, state: 'lying' });
    // plaster splashes on the floor
    for (let k = 0; k < 6; k++) dF(DECAL.PAINT, 'blot' + (1 + k % 4), 12 + R() * 4, floorY(13, -36) + 0.002, -37.5 + R() * 3, rr(R, 0.4, 0.9), rr(R, 0.4, 0.9), R() * TAU);
  }
  // the real figure on timber cradles (bay -28): her broken arm pinned with steel, survey sheet on a board against the pier
  if (M && dr) {
    const fx = 13.4, fz = -28.2;
    for (const dz of [-0.6, 0.55]) { for (let k = 0; k < 2; k++) dr.sandbag(b, { x: fx + (k - 0.5) * 0.5, z: fz + dz, y: 0, rot: PI / 2, seed: 50 + k + dz * 10 }); dr.clutter(b, 'plank', { x: fx, y: 0.12, z: fz + dz, rot: 0, seed: 55, l: 1.4 }); }
    const p = M.fracture(lite('greek_slave', 2800), { planes: [{ p: [0.18, 1.12, 0], n: [-1, 0.6, 0.2], jag: 0.01 }], seed: 33 }).sort((a, c) => c.tris - a.tris);
    M.place(b, p[0], { at: [fx, 0.16, fz], rest: 'back', yaw: 0, collide: true });     // lying on her back, head to the north
    if (p[1]) M.place(b, p[1], { at: [fx + 1.0, 0.04, fz + 0.9], rest: 'cap', yaw: 0.6 });
    b.mat(MAT.RUST_STEEL).tint(1); for (let k = 0; k < 3; k++) b.tube([[fx + 0.9 + k * 0.05, 0.2, fz + 0.8], [fx + 0.9 + k * 0.05, 0.38, fz + 0.8 + 0.02 * k]], 0.006, { segs: 4 });
    // drawing board leaning on the pier (aisle face x = 10)
    b.mat(MAT.WOOD).tint(0.9, 0.85, 0.75).lm(0);
    b.push().translate(10.5, 0, -24.0).rotZ(0.18); b.box(-0.03, 0, -0.5, 0.0, 1.3, 0.5); b.pop();
    { const t = 0.18, sn = Math.sin(t), cs = Math.cos(t); try { lib.decalCard(b, DECAL.PAINT, 'cnave_survey', [10.5 - 0.68 * sn + 0.008 * cs, 0.68 * cs + 0.008 * sn, -24.0], [0, 0, -0.4], [-0.5 * sn, 0.5 * cs, 0]); } catch (e) { /* */ } }
    dr.clutter(b, 'stool', { x: 12.2, z: -27.2, seed: 60 }); dr.clutter(b, 'lantern', { x: 12.3, y: 0, z: -29.3, seed: 61, state: 'stand' });
    dr.clutter(b, 'books', { x: 11.4, z: -29.6, seed: 62, state: 'stack' });
    // scaffold against the arcade pier with a tarp hung to hide the niche
    dr.clutter(b, 'scaffoldTower', { x: 12.3, z: -22.3, rot: 0, seed: 63 });
    dr.clothHang(b, { pins: [[10.05, 4.3, -22.95], [10.6, 4.4, -22.95], [11.1, 4.4, -22.95], [11.6, 4.35, -22.95]], w: 1.8, h: 2.0, seed: 64, tint: [0.32, 0.4, 0.3], tear: 0.4, wind: [0.4, 0, 0.6], quality: 24 });
  }
  // second camp (bay -20): two bedrolls, a fire drum, bunting from the scaffold to the pier
  if (dr) {
    dr.clutter(b, 'pillow', { x: 15.4, z: -20.4, rot: 0.1, seed: 70 }); dr.clutter(b, 'sack', { x: 15.9, z: -19.2, rot: 1.1, seed: 69 }); 
    dr.clutter(b, 'drum', { x: 13.0, z: -18.2, seed: 72, state: 'fire' });
    for (const [k, x, z] of [['bottle', 13.6, -17.2], ['can', 12.6, -18.9], ['mug', 13.4, -19.2], ['pot', 12.5, -17.7], ['crate', 16.3, -21.6], ['stove', 14.0, -16.4]]) dr.clutter(b, k, { x, z, seed: 74 + x * 10 });
    dr.bunting(b, { a: [11.6, 3.6, -22.2], c: [10.1, 3.1, -16.9], sag: 0.5, seed: 80 });
    dX(DECAL.PAINT, 'cnave_soot', 10.007, 3.2, -18.2, 1.6, 2.4, 1);
    dX(DECAL.PAINT, 'cnave_squat', 16.995, 2.0, -12.5, 1.4, 0.7, -1);
    dr.scatterDebris(b, { x0: 11.0, z0: -22.5, x1: 16.9, z1: -14.0, yFn: (x, z) => floorY(x, z) + 0.002, density: 5, seed: 81, kinds: { butt: 3, cap: 1, scrap: 2, splinter: 1.5, twig: 1 } });
  }
  // the looters' hoard (bay -12): bundled bronze strips, crates, a drum, bricks
  if (dr) {
    b.mat(MAT.BRONZE).tint(0.9, 0.85, 0.66).lm(0);
    for (let k = 0; k < 5; k++) {
      const bx = 15.2 + (k % 2) * 0.45, bz = -12.6 + k * 0.35, by = k > 2 ? 0.14 : 0;
      b.push().translate(bx, by, bz).rotY(0.05 * k);
      for (let j = 0; j < 7; j++) b.box(-0.04 + (j % 3) * 0.028, (j / 3 | 0) * 0.012, -0.9, -0.02 + (j % 3) * 0.028, 0.01 + (j / 3 | 0) * 0.012, 0.9);
      b.pop();
      dr.rope(b, { a: [bx - 0.1, by + 0.05, bz - 0.4], c: [bx + 0.1, by + 0.05, bz - 0.4], sag: 0.02, r: 0.006 });
    }
    b.collide(15.1, 0, -13.6, 15.8, 0.3, -10.6);
    for (const [k, x, z, st] of [['crate', 12.4, -11.3, 'stand'], ['crate', 12.5, -10.6, 'stand'], ['drum', 11.6, -13.0, 'stand'], ['tyre', 13.0, -13.4, 'lying'], ['brickStack', 14.0, -10.4, 'stand'], ['cardboardBox', 16.0, -9.5, 'stand']]) dr.clutter(b, k, { x, z, seed: 90 + x * 7, state: st });
  }
  // ================================================================ offerings at the colossus' head (recent: clean wax, fresh slips)
  if (dr) dr.shrineOfferings(b, { x: -1.6, z: -10.0, rot: PI, seed: 95, stele: false, amount: 0.3 });
  b.pop();
}
const N0 = (k) => 0;   // the casts face north too

// ---------------------------------------------------------------- the apparatus of the six cells (cell centre cx, cz)
function armillary(b, R, lib, cx, cz) {
  b.mat(MAT.MARBLE_BLACK).tint(1.3).lm(0);
  b.cyl(cx, -0.02, cz, 0.42, 0.18, { segs: 16 }); b.cyl(cx, 0.16, cz, 0.28, 0.85, { segs: 14, r2: 0.22 });
  b.collide(cx - 0.42, 0, cz - 0.42, cx + 0.42, 1.0, cz + 0.42);
  b.mat(MAT.BRONZE).tint(0.85, 0.8, 0.6);
  const c = [cx, 1.65, cz];
  const ring = (r, ax, rz) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; let p = [Math.cos(a) * r, Math.sin(a) * r, 0]; let y = p[1] * Math.cos(ax) - p[2] * Math.sin(ax), z = p[1] * Math.sin(ax) + p[2] * Math.cos(ax); p = [p[0], y, z]; const x2 = p[0] * Math.cos(rz) - p[2] * Math.sin(rz), z2 = p[0] * Math.sin(rz) + p[2] * Math.cos(rz); pts.push([c[0] + x2, c[1] + p[1], c[2] + z2]); } b.tube(pts, 0.022, { segs: 6 }); };
  ring(0.68, 0, 0); ring(0.6, PI / 2, 0.4); ring(0.52, 1.1, -0.6); ring(0.44, 0.3, 1.3);
  b.blob(c[0], c[1], c[2], 0.11, 0.11, 0.11, { segs: 10, jitter: 0.05, seed: 3, flat: false });
  // the pointer rod, aimed north and up
  b.tube([[cx, 1.65 - 0.8 * 0.5, cz - 0.8 * 0.86], [cx, 1.65 + 0.8 * 0.5, cz + 0.8 * 0.86]], 0.012, { segs: 5 });
  b.push().translate(cx, 1.65 + 0.4, cz + 0.69).rotX(PI / 2 - 0.52); b.cyl(0, 0, 0, 0.04, 0.12, { segs: 6, r2: 0 }); b.pop();
  b.tube([[cx, 1.0, cz], [cx, 1.0 + 0.6, cz]], 0.03, { segs: 6 });
  // weights on chains to the floor
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, wx = cx + Math.cos(a) * 1.0, wz = cz + Math.sin(a) * 1.0; b.mat(MAT.RUST_STEEL).tint(0.8); b.tube([[cx + Math.cos(a) * 0.6, 1.65, cz + Math.sin(a) * 0.6], [wx, 0.8, wz], [wx, 0.25, wz]], 0.008, { segs: 4 }); b.mat(MAT.IRON_PAINTED).tint(1); b.cyl(wx, 0, wz, 0.1, 0.25, { segs: 10 }); }
  if (lib.dress) { lib.dress.clutter(b, 'votives', { x: cx + 0.3, z: cz + 1.5, rot: PI, seed: 101, count: 7 }); lib.dress.clutter(b, 'bronzeBowl', { x: cx - 0.5, z: cz + 1.3, seed: 102 }); }
}
function lens(b, R, lib, cx, cz) {
  // tripod, tilted by the heaved floor, holding a bronze-ringed glass disc aimed at the window
  const top = [cx - 0.2, 1.55, cz + 0.1];
  b.mat(MAT.BRONZE).tint(0.7, 0.7, 0.58).lm(0);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; b.tube([top, [cx + Math.cos(a) * 0.7, 0.02 + (k === 0 ? 0.12 : 0), cz + Math.sin(a) * 0.7]], 0.025, { segs: 5 }); }
  b.collide(cx - 0.6, 0, cz - 0.6, cx + 0.5, 1.7, cz + 0.7);
  b.push().translate(top[0], top[1] + 0.35, top[2]).rotY(-PI / 2).rotX(-0.25);   // facing -x (the window), tipped up
  const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; pts.push([Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0]); } b.tube(pts, 0.05, { segs: 7 });
  b.group(GROUP.GLASS).tint(1); const rg = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, a2 = (i + 1) / 24 * TAU; b.tri([0, 0, 0.015], [Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0], [Math.cos(a2) * 0.43, Math.sin(a2) * 0.43, 0]); b.tri([0, 0, -0.015], [Math.cos(a2) * 0.43, Math.sin(a2) * 0.43, 0], [Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0]); }
  b.group(GROUP.OPAQUE).flags(0); b.pop();
  if (lib.dress) { lib.dress.clutter(b, 'stele', { x: cx + 0.9, z: cz - 1.4, rot: 0, seed: 110, state: 'stand', h: 1.3 }); lib.dress.clutter(b, 'votives', { x: cx + 0.9, z: cz - 1.0, rot: 0, seed: 111, count: 9 }); }
}
function balance(b, R, lib, cx, cz) {
  b.mat(MAT.IRON_PAINTED).tint(1).lm(0);
  b.cyl(cx, -0.02, cz, 0.3, 0.08, { segs: 12 }); b.cyl(cx, 0.06, cz, 0.05, 1.7, { segs: 8 });
  b.collide(cx - 0.3, 0, cz - 0.3, cx + 0.3, 1.8, cz + 0.3);
  const tilt = 0.14, L = 1.0, y = 1.78;
  const ends = [[cx, y + Math.sin(tilt) * L, cz - Math.cos(tilt) * L], [cx, y - Math.sin(tilt) * L, cz + Math.cos(tilt) * L]];
  b.mat(MAT.BRONZE).tint(0.8, 0.76, 0.6); b.tube([ends[0], [cx, y, cz], ends[1]], 0.03, { segs: 6 });
  ends.forEach((e, k) => {
    const py = e[1] - 1.0 + (k ? -0.05 : 0.25);
    for (let j = 0; j < 3; j++) { const a = j / 3 * TAU; b.tube([e, [e[0] + Math.cos(a) * 0.22, py + 0.03, e[2] + Math.sin(a) * 0.22]], 0.004, { segs: 3 }); }
    b.push().translate(e[0], py, e[2]); b.lathe([[0.001, 0], [0.18, 0.01], [0.24, 0.05], [0.25, 0.07], [0.23, 0.065], [0.17, 0.02], [0, 0.015]], { segs: 14 }); b.pop();
    // north pan (heavier, lower): small stones; south pan: folded slips
    if (k) { b.mat(MAT.CONCRETE_ROUGH).tint(0.7); for (let s = 0; s < 9; s++) b.blob(e[0] + gauss(R) * 0.08, py + 0.05 + s * 0.006, e[2] + gauss(R) * 0.08, 0.035, 0.025, 0.03, { segs: 5, jitter: 0.2, seed: s }); b.mat(MAT.BRONZE).tint(0.8, 0.76, 0.6); }
    else if (lib.dress) for (let s = 0; s < 6; s++) lib.dress.clutter(b, 'paperSheet', { x: e[0] + gauss(R) * 0.06, y: py + 0.02 + s * 0.002, z: e[2] + gauss(R) * 0.06, rot: R() * TAU, seed: 120 + s, w: 0.06, d: 0.09, tint: [0.75, 0.7, 0.55] });
  });
  if (lib.dress) lib.dress.shrineOfferings(b, { x: cx + 0.4, z: cz + 1.7, rot: PI, seed: 125, stele: true, amount: 0.3 });
}
function pendulum(b, R, lib, cx, cz) {
  const top = [cx, 2.75, cz];
  b.mat(MAT.IRON_PAINTED).tint(1).lm(0);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.2; b.tube([top, [cx + Math.cos(a) * 1.2, 0.0, cz + Math.sin(a) * 1.2]], 0.03, { segs: 5 }); b.collide(cx + Math.cos(a) * 1.2 - 0.1, 0, cz + Math.sin(a) * 1.2 - 0.1, cx + Math.cos(a) * 1.2 + 0.1, 1.5, cz + Math.sin(a) * 1.2 + 0.1); }
  // the bob hangs off-centre, frozen mid-swing towards the north
  const bob = [cx + 0.05, 0.22, cz + 0.42];
  b.mat(MAT.RUST_STEEL).tint(0.9); b.tube([top, bob], 0.004, { segs: 3 });
  b.mat(MAT.BRONZE).tint(0.85, 0.78, 0.55); b.push().translate(bob[0], bob[1] - 0.12, bob[2]); b.lathe([[0, 0], [0.04, 0.03], [0.12, 0.12], [0.1, 0.2], [0.03, 0.26], [0, 0.27]], { segs: 12 }); b.pop();
  // engraved black disc on the floor, a ring of sand pushed aside
  b.mat(MAT.MARBLE_BLACK).tint(1.25).lm(10); b.cyl(cx, -0.02, cz, 0.85, 0.05, { segs: 28 });
  try { lib.decalFloor(b, DECAL.ENGRAVED, 'diagram2', cx, 0.03, cz, 1.6, 1.6, 0); } catch (e) { /* */ }
  b.mat(MAT.GRAVEL).tint(1.2, 1.1, 0.95); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, r = 0.95 + gauss(R) * 0.04; b.blob(cx + Math.cos(a) * r, 0.0, cz + Math.sin(a) * r, 0.09, 0.025, 0.06, { segs: 5, jitter: 0.2, seed: k }); }
}
function bricked(b, R, lib, cx, cz, za, zb) {
  // the cell's front walled up with bricks: from the INSIDE (the struck, tidy joints face into the cell; the rough side faces the aisle)
  const x0 = -13.08, z0 = za + 0.11, z1 = zb - 0.11;
  for (let row = 0, y = 0; y < 2.9 - 0.01; row++, y += 0.2) {
    for (let z = z0 - (row % 2 ? 0.2 : 0); z < z1 - 0.01; z += 0.4) {
      const a = Math.max(z, z0) + 0.004, c = Math.min(z + 0.4, z1) - 0.004;
      if (y > 1.45 && y < 1.7 && a > cz - 0.2 && c < cz + 0.15) continue;   // knocked hole
      b.mat(MAT.CONCRETE_ROUGH).tint(0.72 + 0.2 * hash(row, z * 10), 0.7, 0.66).lm(0);
      b.box(x0 - 0.18 - 0.015 * hash(z * 10, row), y + 0.008, a, x0 + 0.01, y + 0.192, c, '-y');
    }
    // mortar squeezed out on the aisle side
    b.mat(MAT.CONCRETE_ROUGH).tint(0.95); b.box(x0 - 0.2, y + 0.001, z0, x0 - 0.16, y + 0.01, z1);
  }
  b.collide(x0 - 0.2, 0, z0, x0 + 0.02, 2.9, z1);
  // a trowel and a mortar board left outside, a candle visible through the hole
  b.mat(MAT.WOOD).tint(0.8).lm(0); b.box(-12.4, 0, cz + 0.5, -12.0, 0.025, cz + 0.9);
  b.mat(MAT.RUST_STEEL).tint(1); b.push().translate(-12.2, 0.03, cz + 0.7).rotY(0.6); b.box(-0.06, 0, -0.1, 0.06, 0.004, 0.1); b.pop();
  if (lib.models) lib.models.place(b, lite('candlestick_brass', 300), { at: [-13.5, 1.0, cz], yaw: 0 });
  b.mat(MAT.CONCRETE_ROUGH).tint(0.7); b.box(-13.7, -0.02, cz - 0.15, -13.3, 1.0, cz + 0.15);
}
function bed(b, R, lib, cx, cz) {
  const M = lib.models, dr = lib.dress;
  if (M) M.place(b, lite('old_bed_frame', 1500), { at: [cx - 0.2, 0, cz], yaw: 0, collide: 'box' });
  // a long shape under a sheet, head to the north
  if (dr) dr.clothDrop(b, { x: cx - 0.2, z: cz, floor: 0.0, w: 1.5, l: 2.3, rot: 0, mode: 'lay', seed: 130, tint: [0.7, 0.68, 0.62], stiffness: 0.25, quality: 26,
    colliders: [{ type: 'box', c: [cx - 0.2, 0.42, cz], h: [0.45, 0.04, 1.0] }, { type: 'capsule', a: [cx - 0.2, 0.58, cz - 0.75], b: [cx - 0.2, 0.6, cz + 0.55], r: 0.16 }, { type: 'sphere', c: [cx - 0.2, 0.6, cz + 0.78], r: 0.12 }] });
  if (dr) {
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; dr.clutter(b, 'candle', { x: cx - 0.2 + Math.cos(a) * 0.9, z: cz + Math.sin(a) * 1.35, seed: 140 + k }); }
    dr.clutter(b, 'votives', { x: cx - 0.2, z: cz + 1.6, rot: PI, seed: 150, count: 6 });
  }
}
