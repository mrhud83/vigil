// world/crypt/undercroft.js — (3) THE UNDERCROFT: a forest of squat columns standing in black water under the crossing grate,
// the sealed niches with their counts (some opened, one row being opened), a row of chairs facing the water, the registrar's
// table by the reserve door, a chain and bucket let down through the grate.
import { F, TOP, UC, GRATE, POOL, FOUND, RS_DOOR, COR } from './layout.js';
import { NICHES } from './arch.js';
import { decimated, sstep } from './util.js';

const PI = Math.PI;

export function dressUndercroft(b, lib) {
  const { MAT, DECAL, dress, flora, models: M, rng, decalX, decalZ, decalFloor, decalCard } = lib, R = rng(7272);
  const rr = (a, c) => a + (c - a) * R();
  b.push();

  // ---- the niches: plates with their glyph counts; a few open, broken, or prised and left
  const fallenPlates = [];
  NICHES.forEach((n, i) => {
    const s = n.side, fx = n.x + s * 0.08, w = n.w - 0.04, h = n.y1 - n.y0 - 0.04, zc = n.z, yc = (n.y0 + n.y1) / 2, r = R();
    const looted = n.side < 0 && n.z > 18 && n.z < 24;                 // the row being opened, west wall
    const open = looted ? r < 0.6 : r < 0.07, cracked = !open && r < 0.13;
    const pm = R() < 0.25 ? MAT.MARBLE_VEINED : MAT.TRAVERTINE, pt = rr(0.82, 1.08);
    if (!open) {
      b.mat(pm).tint(pt, pt * 0.98, pt * 0.93).lm(12);
      const xa = Math.min(fx, fx + s * 0.05), xb = Math.max(fx, fx + s * 0.05);
      if (cracked) {
        b.box(xa, n.y0 + 0.02, zc - w / 2, xb, yc + 0.05, zc + w / 2);
        b.push().translate(fx, yc + 0.06, zc).rotZ(s * 0.07).box(Math.min(0, s * 0.05), 0, -w / 2 + 0.03, Math.max(0, s * 0.05), h / 2 - 0.1, w / 2 - 0.05).pop();
      } else b.box(xa, n.y0 + 0.02, zc - w / 2, xb, n.y1 - 0.02, zc + w / 2);
      decalX(b, DECAL.ENGRAVED, 'ccrypt_plate' + (1 + (i * 7) % 12), fx, yc, zc, w * 0.96, h * 0.96, s * -1 > 0 ? 1 : -1);
    } else {
      fallenPlates.push([n.x - s * rr(0.4, 1.2), zc + rr(-0.4, 0.4), pm]);
      if (R() < 0.35 && dress) dress.clutter(b, 'candle', { x: n.x + s * 0.2, y: n.y0, z: zc, seed: 900 + i, count: 1 });
    }
  });
  b.lm(10);
  // plates on the floor under the open niches: whole, split, one propped against the wall
  fallenPlates.forEach(([x, z, m], i) => {
    b.push().translate(x, F, z).rotY(R() * PI);
    b.mat(m).tint(rr(0.8, 1.0));
    if (i % 3 === 0) { b.box(-0.33, 0, -0.3, 0.33, 0.05, 0.3); decalFloor(b, DECAL.ENGRAVED, 'ccrypt_plate' + (1 + i % 12), 0, 0.05, 0, 0.62, 0.55, 0); }
    else { b.push().rotY(0.2).box(-0.33, 0, -0.3, 0.02, 0.05, 0.3).pop(); b.push().translate(0.12, 0, 0.05).rotY(-0.3).rotZ(0.1).box(0, 0, -0.28, 0.3, 0.05, 0.26).pop(); }
    b.pop();
  });
  // the looters' tools at the row being opened: a ladder, a bar, a sack for whatever was inside
  if (dress) {
    dress.clutter(b, 'ladder', { x: -UC.x1 + 0.55, y: F, z: 21.2, rot: PI / 2, seed: 51, state: 'lean' });
    dress.sack(b, { x: -15.6, y: F, z: 19.4, seed: 52, H: 0.55, fill: 0.4 });
    b.mat(MAT.RUST_STEEL).tube([[-15.2, F + 0.02, 22.4], [-14.2, F + 0.03, 22.9]], 0.014, { segs: 5 });
    dress.scatterDebris(b, { x0: -UC.x1 + 0.05, z0: 17, x1: -13.5, z1: 25, y: F, density: 12, seed: 53, kinds: { stoneChip: 3, crumb: 3, chip: 2, plaster: 1.5 }, mats: { stoneChip: MAT.TRAVERTINE } });
  }

  // ---- the water: under the grate, columns standing in it; things sunk in it
  if (dress) {
    dress.scatterDebris(b, { x0: POOL.x0 + 0.7, z0: POOL.z0 + 0.7, x1: POOL.x1 - 0.7, z1: POOL.z1 - 0.7, y: POOL.bottom, density: 3, seed: 54, kinds: { pebble: 2, chip: 2, tileShard: 1, twig: 1.5, scrap: 0.3, glass: 0.4 }, mats: { tileShard: MAT.TRAVERTINE } });
    dress.clutter(b, 'chair', { x: 4.6, y: POOL.bottom, z: 10.2, seed: 55, state: 'toppled' });
    dress.clutter(b, 'bucket', { x: -0.4, y: POOL.bottom, z: 9.4, seed: 56, state: 'lying' });
    for (let i = 0; i < 6; i++) dress.clutter(b, 'tablet', { x: rr(-6, 6), y: POOL.bottom, z: rr(5, 13), seed: 57 + i, state: 'flat' });
  }
  // a chain let down through the grate, a bucket hanging just above the water
  {
    const pts = []; for (let y = TOP; y > POOL.y + 0.5; y -= 0.25) pts.push([0.4 + Math.sin(y * 3) * 0.01, y, 9.2]);
    b.mat(MAT.RUST_STEEL).tint(0.8).tube(pts, 0.018, { segs: 4 });
    for (let y = TOP - 0.1; y > POOL.y + 0.55; y -= 0.12) b.box(0.38, y - 0.04, 9.19, 0.42, y, 9.21);
    if (dress) dress.clutter(b, 'bucket', { x: 0.4, y: POOL.y + 0.28, z: 9.2, seed: 61, state: 'stand' });
  }
  // the shaft's lining: rust and lime streaks, roots through the grating's frame
  decalX(b, DECAL.PAINT, 'streak1', GRATE.x0, -1.3, 8.2, 0.3, 1.4, 1);
  decalX(b, DECAL.PAINT, 'streak4', GRATE.x1, -1.3, 9.6, 0.3, 1.4, -1);
  decalZ(b, DECAL.PAINT, 'streak2', -0.8, -1.3, GRATE.z0, 0.3, 1.4, 1);
  decalZ(b, DECAL.PAINT, 'streak3', 1.0, -1.3, GRATE.z1, 0.3, 1.4, -1);
  if (flora) {
    const from = []; for (let i = 0; i < 14; i++) { const t = R(); from.push(R() < 0.5 ? [GRATE.x0 + 0.04 + t * 3.9, TOP - 0.05, R() < 0.5 ? GRATE.z0 + 0.04 : GRATE.z1 - 0.04] : [R() < 0.5 ? GRATE.x0 + 0.04 : GRATE.x1 - 0.04, TOP - 0.05, GRATE.z0 + 0.04 + t * 3.9]); }
    flora.hangingRoots(b, { from, length: [0.6, 2.8], count: 14, seed: 62 });
    flora.ivyCascade(b, { from: [[GRATE.x0 + 0.3, TOP, GRATE.z1 - 0.02], [GRATE.x0 + 2.2, TOP, GRATE.z1 - 0.02]], out: [0, 0, -1], length: [0.6, 1.7], density: 0.5, lip: 0, wall: true, seed: 63, maxCards: 220 });
  }

  // ---- watchers: a row of chairs facing the water and the light that falls into it
  if (dress) {
    for (let i = 0; i < 7; i++) dress.clutter(b, 'chair', { x: -4.5 + i * 1.5 + rr(-0.1, 0.1), y: F, z: POOL.z1 + 1.35 + rr(-0.08, 0.08), rot: PI + rr(-0.08, 0.08), seed: 70 + i, state: i === 5 ? 'toppled' : 'stand' });
    dress.clutter(b, 'candle', { x: -0.2, y: F, z: POOL.z1 + 0.45, seed: 79, count: 3 });
  }
  // ---- the registrar's table by the reserve door: an open ledger of counts, a lamp, paper tags in a dish
  if (dress) {
    const tx = 14.2, tz = 12.6;
    dress.clutter(b, 'trestle', { x: tx, y: F, z: tz, rot: PI / 2, seed: 80 });
    b.mat(MAT.WOOD).tint(0.8, 0.7, 0.6).box(tx - 0.5, F + 0.78, tz - 1.1, tx + 0.5, F + 0.81, tz + 1.1);
    b.collide(tx - 0.5, F, tz - 1.1, tx + 0.5, F + 0.81, tz + 1.1);
    dress.clutter(b, 'books', { x: tx, y: F + 0.81, z: tz - 0.3, seed: 81, state: 'open' });
    dress.clutter(b, 'lantern', { x: tx + 0.2, y: F + 0.81, z: tz + 0.6, seed: 82, state: 'stand' });
    dress.clutter(b, 'papers', { x: tx - 0.1, y: F + 0.81, z: tz + 0.2, seed: 83, count: 5 });
    dress.clutter(b, 'bowl', { x: tx - 0.25, y: F + 0.81, z: tz + 0.75, seed: 84 });
    dress.clutter(b, 'chair', { x: tx - 0.85, y: F, z: tz - 0.2, rot: PI / 2, seed: 85, state: 'stand' });
    for (let i = 0; i < 3; i++) decalFloor(b, DECAL.PAINT, 'ccrypt_label' + (1 + i), tx + rr(-0.4, 0.4), F + 0.81, tz + rr(-0.9, 0.9), 0.16, 0.096, R() * 6);
  }
  // ---- an emergency repair: one capital cracked, shored with steel props and a timber pad
  {
    const cx = 6.25, cz = 24.75;
    b.mat(MAT.CONCRETE_SPALLED).tint(0.9).blob(cx + 0.7, UC.rib - 0.55, cz - 0.7, 0.35, 0.25, 0.3, { segs: 6, jitter: 0.3, seed: 3 });
    for (const [dx, dz] of [[0.95, 0.95], [-0.95, 0.95], [0.95, -0.95], [-0.95, -0.95]]) {
      b.mat(MAT.RUST_STEEL).tint(0.9).cyl(cx + dx, F, cz + dz, 0.035, UC.rib - 0.15 - F, { segs: 6 });
      b.mat(MAT.WOOD).tint(0.6, 0.5, 0.4).box(cx + dx - 0.15, UC.rib - 0.15, cz + dz - 0.15, cx + dx + 0.15, UC.rib - 0.1, cz + dz + 0.15);
      b.mat(MAT.RUST_STEEL).box(cx + dx - 0.1, F, cz + dz - 0.1, cx + dx + 0.1, F + 0.02, cz + dz + 0.1);
      b.collide(cx + dx - 0.05, F, cz + dz - 0.05, cx + dx + 0.05, UC.rib, cz + dz + 0.05);
    }
    if (dress) dress.scatterDebris(b, { x0: cx - 1.6, z0: cz - 1.6, x1: cx + 1.6, z1: cz + 1.6, y: F, density: 40, seed: 86, kinds: { chip: 3, crumb: 3, plaster: 1, pebble: 1 }, mask: (x, z) => Math.max(0, 1 - Math.hypot(x - cx - 0.6, z - cz + 0.6) / 1.4) });
  }
  // ---- a fall of render from one coffer: a low heap
  if (dress) {
    const pile = dress.rubblePile(b, { x: -10.6, z: 26.6, y: F, rx: 1.3, rz: 1.0, h: 0.45, seed: 87, slabs: 1, density: 40 });
    b.mat(MAT.CONCRETE_ROUGH).tint(0.6).box(-12.25 + 0.02, UC.slab - 0.02, 25.0, -10.5, UC.slab + 0.002, 27.0);   // the bare coffer it came from (darker)
  }

  // ---- the floor: grit drifted round the column bases and along the walls, a worn path from the spine door to the reserve door
  if (dress) {
    const walls = [[-UC.x1, UC.z0, -UC.x1, UC.z1], [UC.x1, UC.z0, UC.x1, UC.z1], [-UC.x1, UC.z1, UC.x1, UC.z1], [-UC.x1, UC.z0, UC.x1, UC.z0]];
    for (const [x, z] of b.columns || []) walls.push([x - 0.62, z - 0.62, x + 0.62, z - 0.62], [x - 0.62, z + 0.62, x + 0.62, z + 0.62]);
    const inPool = (x, z) => x > POOL.x0 - 0.05 && x < POOL.x1 + 0.05 && z > POOL.z0 - 0.05 && z < POOL.z1 + 0.05;
    dress.scatterDebris(b, { x0: UC.x0 + 0.05, z0: UC.z0 + 0.05, x1: UC.x1 - 0.05, z1: UC.z1 - 0.05, y: F, density: 0.6, seed: 88,
      kinds: { crumb: 3, chip: 2.5, pebble: 1, plaster: 1.5, stoneChip: 0.8, tileShard: 0.3, twig: 0.15, splinter: 0.2, nail: 0.05 },
      drift: { walls, width: 0.25, amp: 5, big: 0.5 }, mask: (x, z) => (inPool(x, z) ? 0 : 1),
      lanes: [[[0, UC.z0], [-2.5, 3], [-9, 6], [-12, 12], [-9, 20], [10, 24.5], [10.25, UC.z1]], [[3, 2], [9, 5], [16.5, 9]]], laneWidth: 0.8, laneFactor: 0.1, mats: { tileShard: MAT.TRAVERTINE } });
  }
  // ---- marks: engraved counts on the four foundations, chalk on a few columns, a tide line on the end walls
  FOUND.forEach(([fx, fz], i) => {
    decalZ(b, DECAL.ENGRAVED, 'stele' + (1 + i), fx, -4.2, fz - 1.8, 0.7, 1.4, -1);
    decalZ(b, DECAL.ENGRAVED, 'glyph' + (3 + i * 2), fx, -4.0, fz + 1.8, 0.5, 0.5, 1);
  });
  for (const [x, z, k] of [[-10.25, 6.75, 1], [-2.25, 20.25, 2], [10.25, 20.25, 1], [6.25, 2.25, 2]]) decalZ(b, DECAL.PAINT, 'ccrypt_arrow' + k, x, -4.7, z - 0.47, 0.5, 0.25, -1);
  for (let x = -16; x < 16; x += 3.9) { decalZ(b, DECAL.PAINT, 'ccrypt_tide', x + 1.95, F + 0.75, UC.z0 + 0.008, 3.9, 0.5, 1); if (Math.abs(x + 1.95 - COR.x0 - 0.75) > 2.4 && Math.abs(x + 1.95) > 2.1) decalZ(b, DECAL.PAINT, 'ccrypt_tide', x + 1.95, F + 0.75, UC.z1 - 0.008, 3.9, 0.5, -1); }
  b.pop();
}
