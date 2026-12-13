// world/choir/choirdress.js — the choir: rain pooled in the sunken floor under the fallen vault bay (rubble island, a fallen coffer
// rib, the fallen lamp ring), concrete-and-oak stalls behind low screens (broken, burnt in places), two hanging lamp rings on chains,
// ranks of iron pricket stands before the plinth, and a table of offerings that look recent.
import { MAT, DECAL } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import * as G from './geo.js';
import { C } from './shell.js';

const rr = (R, a, b) => a + (b - a) * R();

// iron ring of lamps: ring at (x, y, z), radius r; chains to the vault at yTop. o.fallen: lying tilted at floor height
function lampRing(b, lib, R, x, y, z, r, yTop, o = {}) {
  const M = lib.models, D = lib.dress;
  b.push().translate(x, y, z);
  if (o.fallen) b.rotX(o.tiltX ?? 0.35).rotZ(o.tiltZ ?? -0.2);
  b.mat(MAT.IRON_PAINTED).tint(0.6, 0.55, 0.5).flags(FLAG.NOTESS);
  const n = 40, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.cos(a) * r, 0, Math.sin(a) * r]); }
  b.tube(pts, 0.04, { segs: 6 });
  const pts2 = pts.map(([px, , pz]) => [px * 0.92, -0.12, pz * 0.92]); b.tube(pts2, 0.022, { segs: 5 });
  for (let k = 0; k < 12; k++) {   // cups with candle stubs
    const a = k / 12 * Math.PI * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    b.mat(MAT.IRON_PAINTED).tint(0.55, 0.5, 0.45); b.cyl(cx, 0.03, cz, 0.06, 0.05, { segs: 8 });
    if (R() < 0.7) { b.mat(MAT.PLASTIC).tint(0.95, 0.9, 0.75); b.cyl(cx, 0.08, cz, 0.022, rr(R, 0.03, 0.14), { segs: 6 }); }
    b.mat(MAT.IRON_PAINTED).tint(0.6, 0.55, 0.5); b.box(cx * 0.92 - 0.01, -0.12, cz * 0.92 - 0.01, cx + 0.01, 0.0, cz + 0.01);
  }
  b.flags(FLAG.NOTESS);
  if (!o.fallen) {
    // four chains to a crown point, one chain to the vault
    const top = [0, 3.4, 0];
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; b.mat(MAT.RUST_STEEL).tint(0.8); b.tube([[Math.cos(a) * r, 0, Math.sin(a) * r], top], 0.018, { segs: 4 }); }
    b.mat(MAT.IRON_PAINTED).tint(0.5); b.cyl(0, 3.3, 0, 0.12, 0.25, { segs: 8 });
    b.mat(MAT.RUST_STEEL).tint(0.75); b.tube([[0, 3.5, 0], [0, yTop - y, 0]], 0.03, { segs: 4 });
    // lanterns hanging under the ring
    for (let k = 0; k < 1; k++) { const a = 0.2; M.place(b, 'lantern_chandelier_01', { at: [Math.cos(a) * r * 0.7, -1.25, Math.sin(a) * r * 0.7], yaw: a, scale: 0.9 }); b.mat(MAT.RUST_STEEL).tint(0.8); b.tube([[Math.cos(a) * r * 0.92, -0.12, Math.sin(a) * r * 0.92], [Math.cos(a) * r * 0.7, -1.25 + 0.88 * 0.9, Math.sin(a) * r * 0.7]], 0.008, { segs: 3 }); }
  } else {
    M.place(b, 'lantern_chandelier_01', { at: [r * 0.5, 0.0, -0.3], rest: 'side', yaw: 0.6, scale: 0.9 });
  }
  b.pop();
  if (o.fallen && D) D.rope(b, { a: [x + 0.2, y + 0.1, z + 0.3], c: [x + 2.6, 0.0, z - 1.2], sag: 0.3, r: 0.03, mat: MAT.RUST_STEEL, tint: [0.75, 0.7, 0.65], floor: y - 0.2, n: 18 });
}

// iron pricket stand: tripod, rod, tray with candles
function pricket(b, R, x, z, h, o = {}) {
  b.push().translate(x, o.y || 0, z).rotY(R() * 6.28);
  if (o.toppled) b.translate(0, 0.08, 0).rotZ(1.45);
  b.flags(FLAG.NOTESS).mat(MAT.IRON_PAINTED).tint(0.55, 0.5, 0.45);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; b.tube([[0, 0.25, 0], [Math.cos(a) * 0.28, 0.0, Math.sin(a) * 0.28]], 0.012, { segs: 4 }); }
  b.cyl(0, 0.0, 0, 0.018, h, { segs: 6 });
  b.cyl(0, h, 0, 0.26, 0.02, { segs: 12 });
  b.mat(MAT.PLASTIC).tint(0.95, 0.9, 0.78);
  const n = o.candles ?? Math.floor(rr(R, 2, 9));
  for (let k = 0; k < n; k++) { const a = R() * 6.28, rr0 = rr(R, 0.05, 0.2); b.cyl(Math.cos(a) * rr0, h + 0.02, Math.sin(a) * rr0, rr(R, 0.012, 0.02), rr(R, 0.02, 0.22), { segs: 6 }); }
  // wax spilled on the tray and the floor
  b.mat(MAT.PLASTIC).tint(0.85, 0.8, 0.68); b.cyl(0, h + 0.019, 0, 0.2, 0.004, { segs: 10 });
  b.flags(FLAG.NOTESS); b.pop();
  if (!o.toppled) b.collide(x - 0.2, o.y || 0, z - 0.2, x + 0.2, (o.y || 0) + h, z + 0.2);
}

export function buildChoir(b, lib, S) {
  const R = rng(2468), M = lib.models, D = lib.dress, F = lib.flora;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);

  // ===================================== the pool and the fallen vault bay
  b.water(C.POOL[0] + 0.02, C.POOL[1] + 0.02, C.POOL[2] - 0.02, C.POOL[3] - 0.02, C.WATER_Y, { kind: 'pool' });
  // travertine coping round the pool
  b.mat(MAT.TRAVERTINE).tint(0.85, 0.82, 0.76).lm(10).flags(FLAG.NOTESS);
  const [px0, pz0, px1, pz1] = C.POOL;
  b.box(px0 - 0.3, -0.08, pz0 - 0.3, px1 + 0.3, 0.02, pz0).box(px0 - 0.3, -0.08, pz1, px1 + 0.3, 0.02, pz1 + 0.3).box(px0 - 0.3, -0.08, pz0, px0, 0.02, pz1).box(px1, -0.08, pz0, px1 + 0.3, 0.02, pz1);
  b.flags(FLAG.NOTESS);
  if (D) {
    const pile = D.rubblePile(b, { x: -1.4, z: 26.4, y: C.POOL_Y, rx: 3.4, rz: 2.7, h: 1.7, seed: 77, slabs: 5, density: 10, quality: 0.6 });
    const d = 0.25, x0 = -5.2, z0 = 23.4, nx = Math.ceil(8 / d), nz = Math.ceil(6.4 / d), data = [];
    for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) data.push(Math.max(-0.45, pile.heightAt(x0 + i * d, z0 + k * d)));
    b.heights({ x0, z0, d, nx: nx + 1, nz: nz + 1, data, surf: 'rubble' });
    // big pieces of the fallen bay: slabs of vault shell with rebar, a broken coffer rib across the rim
    D.fallenSlab(b, { x: 1.6, z: 25.6, y: C.POOL_Y, w: 1.6, l: 2.6, t: 0.45, rot: 0.7, tilt: 0.35, seed: 3, rebar: true, mat: MAT.CONCRETE_SMOOTH });
    D.fallenSlab(b, { x: -3.6, z: 28.3, y: C.POOL_Y, w: 1.3, l: 2.0, t: 0.4, rot: -0.4, tilt: 0.55, seed: 4, rebar: true, mat: MAT.CONCRETE_SMOOTH });
    D.fallenSlab(b, { x: 1.4, z: 28.6, y: C.POOL_Y, w: 1.1, l: 1.5, t: 0.35, rot: 2.2, tilt: 0.2, seed: 5, rebar: true, mat: MAT.CONCRETE_SMOOTH });
  }
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.85, 0.83, 0.8).lm(0);
  b.push().translate(3.6, 0.32, 24.2).rotY(0.42).rotZ(0.18).rotX(-0.06); b.box(-0.3, -0.33, -2.1, 0.3, 0.33, 2.1); b.pop();
  b.collide(2.3, -0.4, 22.3, 4.9, 0.7, 26.1);
  lampRing(b, lib, R, -2.2, 0.45, 25.6, 1.5, 0, { fallen: true, tiltX: 0.42, tiltZ: -0.28 });

  // ===================================== choir screens and stalls (both sides)
  for (const s of [1, -1]) {
    b.push(); if (s < 0) b.scale(-1, 1, 1);
    // low screen walls in the arcade bays behind the stalls, with a door in the middle bay
    b.mat(MAT.CONCRETE_BOARD).tint(0.92, 0.9, 0.86).lm(10);
    for (const [z0, z1] of [[18, 22.55], [24.45, 26.0], [27.3, 29.8], [31.7, 33.2]]) { b.box(7.95, -0.05, z0, 8.4, 2.9, z1); b.collide(7.95, 0, z0, 8.4, 2.9, z1); }
    b.mat(MAT.MARBLE_BLACK).tint(1.5).lm(0); b.box(7.88, 2.9, 18, 8.47, 3.02, 33.2);
    // stalls: back row on a platform, front row with book desks
    for (const [za, zb] of [[18.5, 25.9], [27.4, 32.8]]) {
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.85, 0.83, 0.8).lm(10); b.box(6.55, -0.05, za, 7.95, 0.42, zb);
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.8, 0.78, 0.75); b.box(5.55, -0.05, za, 6.4, 0.42, zb);
      b.collide(6.7, 0.42, za, 7.95, 2.6, zb); b.collide(5.25, 0, za, 5.7, 1.0, zb);
      for (let z = za; z < zb - 0.3; z += 0.72) {
        const burnt = z > 28 && z < 31 && s > 0, wt = burnt ? [0.18, 0.16, 0.15] : [0.95 + R() * 0.15, 0.9, 0.85];
        b.mat(MAT.WOOD).tint(...wt).lm(0).flags(FLAG.NOTESS);
        const z1 = Math.min(z + 0.72, zb);
        // divider wing with arm rest
        b.box(6.75, 0.42, z - 0.025, 7.8, 1.25, z + 0.025); b.box(6.7, 1.18, z - 0.05, 7.5, 1.24, z + 0.05);
        // seat (tip-up board), back panel, canopy
        if (R() > 0.2) { if (R() < 0.15) { b.push().translate(6.8, 0.87, z + 0.36).rotZ(-0.9); b.box(0, -0.02, -0.32, 0.55, 0.02, 0.32); b.pop(); } else b.box(6.8, 0.85, z + 0.04, 7.45, 0.89, z1 - 0.04); }
        if (!(s > 0 && z > 19.5 && z < 22)) b.box(7.78, 0.42, z, 7.86, 3.0, z1);
        else { b.push().translate(6.0, 0.03, z + 0.3).rotZ(Math.PI / 2 - 0.12).rotY(0.1); b.box(0, -0.04, -0.33, 2.5, 0.0, 0.33); b.pop(); }
        if (!(s < 0 && z > 28 && z < 31.5)) b.box(7.0, 3.0, z, 7.9, 3.08, z1);
        // front row: seat board, desk
        b.mat(MAT.WOOD).tint(...wt.map((c) => c * 0.9));
        if (R() > 0.25) b.box(5.6, 0.42, z + 0.03, 6.35, 0.46, z1 - 0.03);
        b.box(5.33, 0.0, z, 5.4, 0.98, z1); if (R() > 0.15) { b.push().translate(5.45, 0.98, (z + z1) / 2).rotZ(0.25); b.box(-0.18, -0.015, -(z1 - z) / 2 + 0.01, 0.18, 0.015, (z1 - z) / 2 - 0.01); b.pop(); }
        b.flags(FLAG.NOTESS);
      }
      // canopy cornice beam
      b.mat(MAT.WOOD).tint(0.55, 0.45, 0.35).flags(FLAG.NOTESS); b.box(6.95, 3.08, za, 7.1, 3.3, zb); b.flags(FLAG.NOTESS);
    }
    b.pop();
  }
  // hymn books, a hassock, a fallen canopy section on the west side
  if (D) {
    D.clutter(b, 'books', { x: 6.0, z: 20.7, y: 0.46, seed: 5, state: 'fallen' });
    D.clutter(b, 'books', { x: -5.0, z: 28.4, seed: 7, state: 'fallen' });
    D.clutter(b, 'papers', { x: 4.9, z: 23.5, seed: 8 });
    D.clutter(b, 'pillow', { x: -6.0, z: 19.6, y: 0.46, seed: 9 });
  }
  b.mat(MAT.WOOD).tint(0.6, 0.5, 0.4).flags(FLAG.NOTESS);
  b.push().translate(-6.5, 0.6, 29.6).rotZ(-0.35).rotX(0.06); b.box(-0.45, -0.04, -1.6, 0.45, 0.04, 1.6); b.pop();
  b.flags(FLAG.NOTESS);

  // ===================================== hanging lamp rings
  lampRing(b, lib, R, 0, 5.2, 21.2, 1.5, 29.5);
  lampRing(b, lib, R, 0.4, 6.0, 35.6, 1.3, 29.5);

  // ===================================== pricket stands before the plinth and on its steps, offering table
  for (let i = 0; i < 9; i++) { const x = -5.6 + i * 1.4; if (x > -3.8 && x < 0.2) continue; pricket(b, R, x, 31.9 + (i % 2) * 0.35, rr(R, 1.05, 1.35), { toppled: i === 2 }); }
  for (let i = 0; i < 6; i++) pricket(b, R, -4.2 + i * 1.7, 33.6, rr(R, 0.9, 1.1), { y: 0.4, candles: 3 + i });
  // the table: a travertine slab on two black blocks; the offerings on it look recent
  const tx = 2.9, tz = 31.1;
  b.mat(MAT.MARBLE_BLACK).tint(1.5).lm(10); b.box(tx - 1.4, -0.05, tz - 0.3, tx - 1.0, 0.78, tz + 0.3); b.box(tx + 1.0, -0.05, tz - 0.3, tx + 1.4, 0.78, tz + 0.3);
  b.mat(MAT.TRAVERTINE).tint(0.95, 0.9, 0.82).lm(12); b.box(tx - 1.7, 0.78, tz - 0.45, tx + 1.7, 0.88, tz + 0.45);
  b.collide(tx - 1.7, 0, tz - 0.45, tx + 1.7, 0.88, tz + 0.45);
  S.tableTop = [tx, 0.88, tz];
  if (D) {
    b.push().translate(tx, 0.88, tz);
    D.clutter(b, 'votives', { x: -0.9, z: -0.1, rot: 0, seed: 21, count: 16, step: false });
    D.clutter(b, 'offeringDish', { x: 0.1, z: 0.1, seed: 22 });
    D.clutter(b, 'offeringDish', { x: 0.75, z: -0.12, seed: 23, mat: MAT.TRAVERTINE });
    D.clutter(b, 'bronzeBowl', { x: -0.35, z: 0.22, seed: 24 });
    D.clutter(b, 'censer', { x: 1.25, z: 0.18, seed: 25 });
    for (let k = 0; k < 5; k++) D.clutter(b, 'candle', { x: rr(R, -1.5, 1.5), z: rr(R, -0.35, 0.35), seed: 30 + k });
    D.clutter(b, 'paperSheet', { x: 0.45, z: 0.25, seed: 41, w: 0.12, d: 0.16 });
    D.clutter(b, 'paperSheet', { x: -1.2, z: 0.28, seed: 42, w: 0.1, d: 0.14 });
    b.pop();
    // a posy of dandelions in a jug, still fresh; a folded cloth; the vase
    M.place(b, 'metal_jug', { at: [tx - 0.45, 0.88, tz - 0.15], yaw: 0.4 });
    M.scatter(b, ['dandelion_c'], { points: [[tx - 0.45, tz - 0.15]], y: 0.88 + 0.2, scale: [0.9, 1.1], tilt: 0.3, seed: 2 });
    M.place(b, 'antique_ceramic_vase_01', { at: [tx + 1.45, 0.88, tz - 0.25], yaw: 2.0 });
    M.place(b, 'candelabrum', { at: [tx - 1.45, 0.88, tz + 0.05], yaw: Math.PI });
    D.clothDrop(b, { x: tx + 0.3, z: tz - 0.3, floor: 0.88, w: 0.5, l: 0.4, mode: 'flat', seed: 6, tint: [0.55, 0.12, 0.1], quality: 18 });
    // offerings on the bottom steps too: candle stubs in their wax, small stones in a line, a bowl of water
    D.clutter(b, 'votives', { x: 2.2, z: 32.9, y: 0.4, rot: 0, seed: 51, count: 14, step: false });
    D.clutter(b, 'votives', { x: -2.6, z: 32.9, y: 0.4, rot: 0, seed: 52, count: 12, step: false });
    D.clutter(b, 'bowl', { x: 0.8, z: 33.0, y: 0.4, seed: 53 });
    M.place(b, 'candlestick_brass', { at: [1.6, 0.8, 33.55], yaw: 0.3 });
    M.place(b, 'candlestick_brass', { at: [-1.3, 0.8, 33.5], yaw: 1.3 });
    M.place(b, 'candleholder_double', { at: [3.6, 0.4, 33.0], yaw: 2.4 });
    M.place(b, 'wooden_candlestick', { at: [-3.4, 0.4, 32.95], yaw: 1 });
    M.place(b, 'wooden_candlestick', { at: [0.3, 0.4, 32.92], yaw: 2 });
    for (let k = 0; k < 13; k++) { b.mat(MAT.MARBLE_VEINED).tint(0.7 + R() * 0.4).flags(FLAG.NOTESS); b.blob(-1.1 + k * 0.17, 0.83, 34.25, 0.05, 0.035, 0.045, { seed: k + 3, jitter: 0.25, segs: 6 }); }
    b.flags(FLAG.NOTESS);
  }
  b.pop();
}
