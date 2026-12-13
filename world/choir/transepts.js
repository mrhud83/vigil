// world/choir/transepts.js — EAST: a hall of lesser statues (scans) on plinths, all facing north toward the colossus; one rank has gone over like
// dominoes. The stair to the crypt (HOLE_STAIR) is roped off with iron posts and a rope that sagged long ago; the rope at the top
// end lies on the floor. WEST: a great instrument — a wall of bronze pipes, an armillary of rings, gear wheels — half dismantled,
// its parts stacked and labelled, and a later camp in its shelter. The west turret's ground door was bricked up from this side.
import { MAT, DECAL } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';
import { decimate, CAP } from './scan.js';

const rr = (R, a, b) => a + (b - a) * R();

function plinth(b, x, z, w, h, o = {}) {
  b.mat(o.mat ?? MAT.CONCRETE_BOARD).tint(...(o.tint ?? [0.88, 0.86, 0.82])).lm(12);
  b.box(x - w / 2, -0.05, z - w / 2, x + w / 2, h - 0.08, z + w / 2);
  b.mat(MAT.MARBLE_BLACK).tint(1.5).lm(0); b.box(x - w / 2 - 0.05, h - 0.08, z - w / 2 - 0.05, x + w / 2 + 0.05, h, z + w / 2 + 0.05);
  b.box(x - w / 2 - 0.04, -0.02, z - w / 2 - 0.04, x + w / 2 + 0.04, 0.12, z + w / 2 + 0.04);
  b.collide(x - w / 2 - 0.05, 0, z - w / 2 - 0.05, x + w / 2 + 0.05, h, z + w / 2 + 0.05);
}

// ======================================================================================================================== EAST
// Every figure is a scan (decimated to ~2.5-3k tris), varied by scale, material and damage; all face north, toward the colossus.
function buildEast(b, lib, S) {
  const R = rng(9001), D = lib.dress, M = lib.models, cap = CAP(lib);
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  S.plinths = [];
  const fig = (id, n = 4500) => decimate(M, id, n);
  // rank A (north, z 14.2): five standing on plinths of different heights
  const A = [
    { id: 'greek_slave', s: 1.4, mat: MAT.TRAVERTINE, tint: [0.95, 0.9, 0.82], h: 1.0 },
    { id: 'gothic_statue', s: 1.25, mat: MAT.MARBLE_VEINED, tint: [0.9, 0.9, 0.88], h: 1.0, erode: 5 },
    { id: 'marble_bust_01', s: 2.5, mat: MAT.BRONZE, tint: [0.75, 0.7, 0.55], h: 1.75, w: 0.7 },
    { id: 'gothic_statue', s: 1.7, mat: MAT.MARBLE_BLACK, tint: [1.5, 1.5, 1.5], h: 1.1 },
    { id: 'greek_slave', s: 1.15, mat: MAT.CONCRETE_SMOOTH, tint: [0.85, 0.84, 0.8], h: 1.25, erode: 7, veil: true },
  ];
  A.forEach((f, i) => {
    const x = 20.2 + i * 3.1, z = 14.2;
    plinth(b, x, z, f.w ?? 1.05, f.h); S.plinths.push([x, z, f.h]);
    let src = fig(f.id);
    if (f.erode) src = M.erode(src, { count: f.erode, seed: 10 + i, ...cap });
    const r = M.place(b, src, { at: [x, f.h, z], yaw: rr(R, -0.08, 0.08), scale: f.s, mat: f.mat, tint: f.tint, ...cap });
    if (f.veil && D) D.clothDrop(b, { x, z, y0: 0.3, w: 1.1, l: 1.3, mode: 'lay', seed: 44, tint: [0.42, 0.4, 0.36], quality: 22,
      colliders: [{ type: 'box', c: [x, (f.h + r.bounds[4]) / 2, z], h: [0.2, (r.bounds[4] - f.h) / 2, 0.2], round: 0.08 }, { type: 'box', c: [x, f.h - 0.5, z], h: [0.6, 0.5, 0.6] }], floor: 0 });
  });
  // rank B (z 10.4): the dominoes, pushed over from the east end, falling west along the rank (sideways: they all still face north).
  //   0, 1 lean on their neighbours; 2 went off its plinth and lies broken on the floor; 3's plinth was knocked over and its figure
  //   lies in three pieces; 4 stands, cracked through, its upper half shifted; 5 stands, worn.
  const xs = [33.0, 30.6, 28.2, 25.8, 23.4, 21.0], zb = 10.4, hb = 0.9, s = 1.3, slave = fig('greek_slave');
  xs.forEach((x, i) => { if (i !== 3) { plinth(b, x, zb, 0.95, hb); S.plinths.push([x, zb, hb]); } });
  b.push().translate(25.8, 0.47, zb + 0.4).rotY(0.3).rotZ(Math.PI / 2 - 0.02); b.mat(MAT.CONCRETE_BOARD).tint(0.85, 0.83, 0.8).lm(0); b.box(-0.45, -0.47, -0.47, 0.45, 0.47, 0.47); b.pop();
  b.collide(25.2, 0, zb - 0.2, 26.4, 0.95, zb + 1.0);
  const stone = [[MAT.MARBLE_VEINED, [0.95, 0.94, 0.9]], [MAT.TRAVERTINE, [0.9, 0.86, 0.8]], [MAT.MARBLE_VEINED, [0.8, 0.8, 0.78]], [MAT.CONCRETE_SMOOTH, [0.85, 0.84, 0.8]], [MAT.TRAVERTINE, [0.85, 0.8, 0.74]], [MAT.MARBLE_VEINED, [0.9, 0.9, 0.86]]];
  for (const i of [0, 1]) { const th = 0.62; M.place(b, slave, { at: [xs[i] - 0.12, hb + 0.25 * s * Math.sin(th) - 0.05, zb], roll: th, scale: s, mat: stone[i][0], tint: stone[i][1], ...cap }); }
  // 2: off its plinth, lying on its side across the floor, broken at the knees and the neck
  { const pcs = M.fracture(slave, { planes: [{ p: [0, 0.55, 0], n: [0.1, 1, 0.15], jag: 0.03 }, { p: [0, 1.36, 0], n: [0, 1, -0.2], jag: 0.02 }], ...cap });
    const spots = [[27.3, zb + 0.15, -Math.PI / 2], [26.35, zb - 0.1, -Math.PI / 2 + 0.25], [25.0, zb - 0.9, 1.3]];
    pcs.forEach((p, k) => M.place(b, p, { at: [spots[k % 3][0], 0, spots[k % 3][1]], rest: k === 0 ? 'side' : 'cap', yaw: spots[k % 3][2], scale: s, sink: 0.04, mat: stone[2][0], tint: stone[2][1], collide: true, ...cap })); }
  // 3: gothic figure down in three pieces beside its overturned plinth
  { const pcs = M.fracture(fig('gothic_statue'), { seed: 7, pieces: 3, ...cap });
    const spots = [[23.9, zb + 1.5, 0.5, 'front'], [22.6, zb + 0.9, 2.2, 'cap'], [24.9, zb + 2.1, 4.1, 'side']];
    pcs.forEach((p, k) => M.place(b, p, { at: [spots[k % 3][0], 0, spots[k % 3][1]], rest: spots[k % 3][3], yaw: spots[k % 3][2], scale: 1.2, sink: 0.05, mat: stone[3][0], tint: stone[3][1], collide: true, ...cap })); }
  // 4: standing, cracked through the waist; the upper half slid a hand's width west
  { const pcs = M.fracture(slave, { planes: [{ p: [0, 0.95, 0], n: [0.35, 1, 0.1], jag: 0.025 }], ...cap });
    pcs.forEach((p, k) => M.place(b, p, { at: [xs[4] - (p.centre[1] > 0.95 ? 0.07 : 0), hb - (p.centre[1] > 0.95 ? 0.02 : 0), zb], roll: p.centre[1] > 0.95 ? 0.05 : 0, scale: s, mat: stone[4][0], tint: stone[4][1], ...cap })); }
  // 5: standing, worn
  M.place(b, M.erode(slave, { count: 6, seed: 21, ...cap }), { at: [xs[5], hb, zb], scale: s * 0.95, mat: stone[5][0], tint: stone[5][1], ...cap });
  // heads and hands that came off older figures, set in a row along the north wall like finds
  const finds = [['lion_head', 2.0, MAT.BRONZE, [0.7, 0.62, 0.45]], ['forearm_hand', 3.5, MAT.MARBLE_VEINED, [0.9, 0.9, 0.86]], ['bull_head', 1.8, MAT.TRAVERTINE, [0.88, 0.84, 0.78]], ['marble_bust_01', 1.4, MAT.MARBLE_VEINED, [0.92, 0.9, 0.86]]];
  finds.forEach(([id, sc, m, t], i) => M.place(b, fig(id, 2200), { at: [19.4 + i * 4.2, 0, 16.3], yaw: rr(R, -0.2, 0.2), scale: sc, mat: m, tint: t, rest: id === 'forearm_hand' ? 'side' : 'up', collide: true, ...cap }));
  if (D) {
    for (let i = 0; i < 4; i++) D.clutter(b, 'stele', { x: 21.5 + i * 4.2, z: 16.55, rot: Math.PI, seed: 70 + i });
    D.brokenColumnDrum(b, { x: 31.8, z: 12.3, r: 0.38, h: 0.7, lying: true, rot: 0.5, seed: 4, mat: MAT.MARBLE_VEINED });
    D.brokenColumnDrum(b, { x: 19.0, z: 8.2, r: 0.38, h: 0.6, seed: 5, mat: MAT.MARBLE_VEINED });
    M.scatterChips(b, slave, { at: [25.6, 0, zb + 0.6], radius: 2.6, count: 70, size: 0.14, seed: 8, mat: MAT.MARBLE_VEINED, tint: [0.8, 0.8, 0.78] });
    for (let i = 0; i < 14; i++) D.debrisPiece(b, 'stoneChip', { x: rr(R, 22, 28), y: 0, z: zb + rr(R, -1, 2.4), seed: 900 + i, size: rr(R, 0.08, 0.22), mats: { stoneChip: MAT.MARBLE_VEINED } });
  }

  // ------------------------------------------------------------ the roped-off stair (HOLE_STAIR x 20..30, z 3.5..6.5)
  const h = P.HOLE_STAIR, post = (x, z, tilt = 0, dir = 0) => {
    b.push().translate(x, 0, z).rotY(dir).rotZ(tilt);
    b.mat(MAT.IRON_PAINTED).tint(0.35, 0.32, 0.3).lm(0);
    b.cyl(0, 0, 0, 0.16, 0.06, { segs: 10 }); b.cyl(0, 0.06, 0, 0.03, 0.92, { segs: 6 }); b.blob(0, 1.0, 0, 0.05, 0.05, 0.05, { segs: 6, jitter: 0 });
    b.pop();
  };
  const ps = [];
  for (let x = h.x0 + 0.1; x <= h.x1 + 0.6; x += 2.0) { ps.push([x, h.z0 - 0.35]); ps.push([x, h.z1 + 0.35]); }
  for (const [x, z] of ps) post(b ? x : 0, z);
  b.mat(MAT.WOOD).tint(0.5, 0.4, 0.3);
  if (D) {
    const ropeT = [0.55, 0.12, 0.1];
    for (const z of [h.z0 - 0.35, h.z1 + 0.35]) for (let x = h.x0 + 0.1; x < h.x1 - 1; x += 2.0) {
      if (z > 5 && x > 25 && x < 27) continue;   // one span gone on the north side
      D.rope(b, { a: [x, 0.98, z], c: [x + 2.0, 0.98, z], sag: 0.35, r: 0.016, tint: ropeT, floor: 0 });
    }
    // the rope that closed the top end lies on the floor, one end still tied to its post
    D.rope(b, { a: [h.x1 + 0.7, 0.98, h.z1 + 0.35], c: [h.x1 + 1.4, 0.0, h.z0 - 0.6], sag: 0.6, r: 0.016, tint: ropeT, floor: 0, n: 30 });
    // the sign that hung on it, fallen face up
    b.push().translate(h.x1 + 1.3, 0.012, 4.9).rotY(0.4); b.mat(MAT.WOOD).tint(0.55, 0.45, 0.35); b.box(-0.35, -0.012, -0.22, 0.35, 0.012, 0.22); b.pop();
    if (lib.DECALS.cchoir_ropesign) lib.decalFloor(b, DECAL.PAINT, 'cchoir_ropesign', h.x1 + 1.3, 0.026, 4.9, 0.66, 0.4, 0.4);
    // one post knocked over, lying across the top step
    post(h.x1 + 1.2, h.z0 - 0.1, Math.PI / 2 - 0.04, 1.2);
  }
  // a low parapet on the two long sides of the stair well where it gets deep (x 20..26), toe-high kerb elsewhere
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.82, 0.8, 0.77).lm(8);
  b.box(h.x0 - 0.25, -0.05, h.z0 - 0.25, h.x1, 0.12, h.z0); b.box(h.x0 - 0.25, -0.05, h.z1, h.x1, 0.12, h.z1 + 0.25);
  b.box(h.x0 - 0.25, -0.05, h.z0 - 0.25, h.x0, 0.12, h.z1 + 0.25);
  b.floor(h.x0 - 0.25, h.z0 - 0.25, h.x1, h.z0, 0.12, { surf: 'stone' });
  b.floor(h.x0 - 0.25, h.z1, h.x1, h.z1 + 0.25, 0.12, { surf: 'stone' });
  b.floor(h.x0 - 0.25, h.z0, h.x0, h.z1, 0.12, { surf: 'stone' });
  b.pop();
}

// ======================================================================================================================== WEST
function gear(b, x, y, z, r, teeth, th, o = {}) {
  b.push().translate(x, y, z); if (o.rotX) b.rotX(o.rotX); if (o.rotZ) b.rotZ(o.rotZ); if (o.rotY) b.rotY(o.rotY);
  b.mat(MAT.BRONZE).tint(...(o.tint ?? [0.85, 0.75, 0.55])).lm(0);
  // rim as a ring of blocks, spokes, hub — axis along local y
  const n = teeth;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const p = (rad, a) => [Math.cos(a) * rad, Math.sin(a) * rad];
    const [i0, o0, o1, i1] = [p(r * 0.86, a0), p(r, a0), p(r, a1), p(r * 0.86, a1)];
    G.quadPrism(b, i0, o0, o1, i1, -th / 2, th / 2);
    const am = (a0 + a1) / 2, tw = Math.PI / n * 0.5;
    if (i % 1 === 0) G.quadPrism(b, p(r - 0.01, am - tw), p(r + r * 0.07 + 0.03, am - tw * 0.6), p(r + r * 0.07 + 0.03, am + tw * 0.6), p(r - 0.01, am + tw), -th / 2, th / 2);
  }
  for (let k = 0; k < 6; k++) { b.push().rotY(-k * Math.PI / 3); b.box(0, -th * 0.3, -r * 0.05, r * 0.88, th * 0.3, r * 0.05); b.pop(); }
  b.cyl(0, -th * 0.8, 0, r * 0.16, th * 1.6, { segs: 12 });
  b.pop();
}

function ringTube(b, cx, cy, cz, r, rad, axis, n = 40) {
  // ring in the plane normal to `axis` ('x' | 'y' | 'z' or a rotation done by the caller)
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; pts.push(axis === 'y' ? [cx + c, cy, cz + s] : axis === 'x' ? [cx, cy + c, cz + s] : [cx + c, cy + s, cz]); }
  b.tube(pts, rad, { segs: 6 });
}

function buildWest(b, lib, S) {
  const R = rng(4242), D = lib.dress, M = lib.models;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  // ---------------- the pipe wall against the end wall (x -34): bronze pipes on a concrete console, two tiers
  const X = -34.0;
  b.mat(MAT.CONCRETE_BOARD).tint(0.86, 0.84, 0.8).lm(10);
  b.box(X - 0.1, -0.05, 1.2, X + 1.6, 2.2, 16.6);                    // console
  b.collide(X - 0.1, 0, 1.2, X + 1.6, 2.2, 16.6); b.floor(X, 1.2, X + 1.6, 16.6, 2.2, { surf: 'stone' });
  b.box(X - 0.1, 8.5, 1.2, X + 1.1, 9.0, 16.6);                      // upper tier shelf
  b.mat(MAT.MARBLE_BLACK).tint(1.4).lm(0); b.box(X + 1.55, 1.9, 1.2, X + 1.75, 2.25, 16.6);
  S.pipes = [];
  for (let i = 0; i < 34; i++) {
    const z = 1.6 + i * 0.44, mid = Math.abs(z - 8.9), len = 3.4 + 8.6 * Math.pow(1 - mid / 8, 1.3) + rr(R, -0.4, 0.4), r = 0.09 + 0.1 * (1 - mid / 8);
    const gone = (i > 13 && i < 21) || (i % 7 === 3);
    if (gone) { b.mat(MAT.BRONZE).tint(0.5, 0.4, 0.3); b.cyl(X + 0.75, 2.2, z, r + 0.03, 0.12, { segs: 10 }); continue; }   // empty socket
    const lean = i === 22 ? 0.12 : i === 12 ? -0.06 : 0;
    b.push().translate(X + 0.75, 2.2, z).rotX(lean);
    b.mat(MAT.BRONZE).tint(...(i % 5 === 0 ? [0.55, 0.7, 0.6] : [0.9, 0.78, 0.55])).lm(0);
    b.lathe([[0, 0], [0.04, 0.05], [r * 0.4, 0.4], [r, 0.7], [r, len], [r * 1.08, len + 0.04], [r * 0.85, len + 0.05], [r * 0.85, len - 0.2], [0, len - 0.2]], { segs: 10 });
    b.mat(MAT.MARBLE_BLACK).tint(1.2); b.box(-r - 0.005, 0.85, -r * 0.45, -r + 0.01, 0.95, r * 0.45);   // mouth
    b.pop();
  }
  // removed pipes, stacked on trestles and lying on the floor, each with a tag (decal)
  b.mat(MAT.BRONZE).tint(0.85, 0.72, 0.5);
  for (let k = 0; k < 7; k++) {
    const len = 3 + k * 0.9, r = 0.1 + k * 0.012, z = 3.0 + k * 0.42, y = k < 4 ? 0.9 + r : r;
    b.push().translate(-30.5 + (k % 2) * 0.4, y, z).rotZ(Math.PI / 2).rotX(rr(R, -0.04, 0.04));
    b.lathe([[r, -len / 2], [r, len / 2], [r * 0.85, len / 2], [r * 0.85, -len / 2], [r, -len / 2]], { segs: 10 });
    b.pop();
  }
  b.collide(-33.2, 0, 2.6, -27.3, 1.25, 4.8);
  if (D) {
    D.clutter(b, 'trestle', { x: -31.9, z: 3.5, rot: Math.PI / 2, seed: 81 });
    D.clutter(b, 'trestle', { x: -28.9, z: 3.5, rot: Math.PI / 2, seed: 82 });
  }

  // ---------------- the armillary: three nested rings on a pier, one ring lowered to the floor and propped
  const ax = -25.2, az = 9.6;
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.8, 0.78, 0.74).lm(10); b.box(ax - 0.7, -0.05, az - 0.7, ax + 0.7, 1.1, az + 0.7); b.collide(ax - 0.7, 0, az - 0.7, ax + 0.7, 1.1, az + 0.7);
  b.mat(MAT.BRONZE).tint(0.85, 0.72, 0.5).lm(0);
  b.cyl(ax, 1.1, az, 0.12, 2.3, { segs: 8 });
  b.push().translate(ax, 4.6, az).rotX(0.4);
  ringTube(b, 0, 0, 0, 2.6, 0.07, 'z', 48); ringTube(b, 0, 0, 0, 2.6, 0.05, 'x', 48);
  b.push().rotY(0.9); ringTube(b, 0, 0, 0, 2.2, 0.05, 'x', 44); b.pop();
  b.cyl(0, -2.6, 0, 0.04, 5.2, { segs: 6 });   // axis
  b.blob(0, 0, 0, 0.32, 0.32, 0.32, { segs: 12, jitter: 0.02, seed: 3 });
  b.pop();
  // the third (outer, graduated) ring is down: lying on the floor, leaning on a crate at one side
  b.push().translate(-22.2, 0.5, 13.0).rotY(0.3).rotX(Math.PI / 2 - 0.14);
  ringTube(b, 0, 0, 0, 2.9, 0.08, 'z', 52);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; b.box(Math.cos(a) * 2.9 - 0.02, Math.sin(a) * 2.9 - 0.02, -0.12, Math.cos(a) * 2.9 + 0.02, Math.sin(a) * 2.9 + 0.02, 0.12); }
  b.pop();
  // ---------------- gear wheels: one large wheel leaning on the north wall, two small ones on the floor, one on the console
  gear(b, -29.5, 2.6, 16.6, 2.4, 48, 0.18, { rotX: Math.PI / 2 + 0.08 });
  b.collide(-31.9, 0, 16.2, -27.1, 5.0, 17.0);
  gear(b, -27.2, 0.06, 6.2, 0.8, 24, 0.12, { rotZ: 0.06 });
  gear(b, -26.3, 0.16, 6.9, 0.45, 16, 0.1, { rotZ: 0.12, rotX: 0.05 });
  gear(b, -33.0, 2.25 + 0.06, 13.6, 0.6, 20, 0.12, {});
  // a dial (decal) on a bronze drum standing on the floor
  b.mat(MAT.BRONZE).tint(0.75, 0.62, 0.42); b.cyl(-28.6, 0, 11.7, 0.75, 1.1, { segs: 20 });
  b.collide(-29.35, 0, 10.95, -27.85, 1.1, 12.45);
  if (lib.DECALS.cchoir_dial) lib.decalFloor(b, DECAL.BRONZE, 'cchoir_dial', -28.6, 1.103, 11.7, 1.4, 1.4, 0.3);
  // counters: a frame of numbered drums (tally wheels) under the window
  b.mat(MAT.IRON_PAINTED).tint(0.4, 0.38, 0.36); b.box(-33.9, 2.2, 5.0, -33.5, 4.2, 7.6);
  b.mat(MAT.BRONZE).tint(0.85, 0.75, 0.55);
  for (let i = 0; i < 6; i++) { b.push().translate(-33.4, 3.2, 5.25 + i * 0.42).rotZ(Math.PI / 2); b.cyl(0, -0.04, 0, 0.19, 0.24, { segs: 14 }); b.pop(); }
  if (lib.DECALS.cchoir_counters) lib.decalX(b, DECAL.BRONZE, 'cchoir_counters', -33.15, 3.2, 6.3, 2.6, 0.42, 1);

  // ---------------- the camp: in the lee of the console, between it and the armillary (fire in a drum, tarp lean-to, bedding)
  if (D) {
    D.tarpLeanTo(b, { x: -30.6, z: 8.5, rot: Math.PI / 2, w: 2.6, depth: 1.6, h: 1.35, seed: 12, tint: [0.25, 0.32, 0.22], quality: 22 });
    D.clutter(b, 'duffel', { x: -30.2, z: 7.1, seed: 13 });
    D.ragPile(b, { x: -31.2, z: 9.6, seed: 14, quality: 16 });
    D.clutter(b, 'drum', { x: -28.4, z: 8.6, seed: 15, state: 'stand' });
    D.clutter(b, 'pot', { x: -28.0, z: 9.2, seed: 16 });
    D.clutter(b, 'crate', { x: -27.4, z: 7.9, seed: 17 });
    D.clutter(b, 'lantern', { x: -27.4, z: 7.9, y: 0.4, seed: 18, state: 'stand' });
    D.clutter(b, 'mug', { x: -27.6, z: 8.1, y: 0.4, seed: 19 });
    D.clutter(b, 'books', { x: -29.6, z: 10.2, seed: 20 });
    D.clutter(b, 'papers', { x: -29.3, z: 10.6, seed: 21 });
    D.clutter(b, 'stool', { x: -27.9, z: 10.1, seed: 22, state: 'stand' });
    D.clutter(b, 'bucket', { x: -31.6, z: 11.6, seed: 23 });
    D.clutter(b, 'can', { x: -28.9, z: 7.4, seed: 24 });
    D.clutter(b, 'bottle', { x: -29.1, z: 7.6, seed: 25 });
    D.clutter(b, 'jar', { x: -31.6, z: 6.0, seed: 26 });
    D.clutter(b, 'ladder', { x: -32.2, z: 14.6, rot: 0.2, seed: 27 });
    D.clutter(b, 'cardboardBox', { x: -31.5, z: 12.8, seed: 28 });
    // a ledger of the parts: notebook on the drum
    D.clutter(b, 'paperSheet', { x: -28.4, z: 11.7, y: 1.1, seed: 29, w: 0.21, d: 0.3 });
    // a line strung from a pipe socket to the armillary pier with cloth drying on it
    D.rope(b, { a: [-33.3, 2.6, 9.0], c: [-25.9, 1.05, 9.3], sag: 0.5, r: 0.008, tint: [0.6, 0.58, 0.5] });
  }
  // ---------------- the bricked turret door (west turret ground door: x -20.35..-19.05, at the transept north wall z 17..18.5)
  b.mat(MAT.BRICK).tint(0.85, 0.75, 0.68).lm(10);
  b.box(-20.4, -0.05, 18.05, -19.0, 2.62, 18.45);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.85, 0.82, 0.75).lm(0);
  for (let i = 0; i < 14; i++) b.blob(-20.3 + R() * 1.2, 0.1 + i * 0.18, 18.04, 0.06, 0.03, 0.02, { segs: 6, seed: i });   // squeezed mortar on this face
  b.pop();
}

export function buildTransepts(b, lib, S) {
  buildEast(b, lib, S);
  buildWest(b, lib, S);
}
