// world/heights/dress.js — what lives up here: statues in the gallery arcades (all facing north; several gone over the edge, their
// plinths and scars left), the mason's workshop with its shear legs and the chain hanging into the nave, crated statues never
// installed, the hermit's cell with its tally walls, a swept room, the watcher's chair, pigeons on every ledge, weather on the roof
// walks (moss, ferns, saplings, peeled lead), the fallen roof on the vault, offerings on the tower stair, the silent disc's ring.
import { MAT, DECAL } from '../defs.js';
import { GROUP, FLAG } from '../kit.js';
import { PZ, GY, RW, VR, VCY, VT, roofTop, Q, bx, obox, bar, rebar, rng, V } from './geo.js';
import { ROUTE } from './routes.js';
const { add, mul, sub, norm } = V;
const PI = Math.PI;

export const STATS = {}; let BB = null;
const safeQ = (fn) => { try { return fn(); } catch (e) { console.warn("heights dress: " + e.message); return null; } };
const tc = () => BB ? [BB.groups[0].f.length, BB.groups[2].f.length] : [0, 0];
const safe = (name, fn) => { const t0 = tc(); try { return fn(); } catch (e) { console.warn('heights dress: ' + name + ' failed: ' + e.message); return null; } finally { const t1 = tc(); const e = STATS[name] || (STATS[name] = [0, 0, 0]); e[0] += t1[0] - t0[0]; e[1] += t1[1] - t0[1]; e[2]++; } };

// a pigeons' nest: a loose ring of sticks, droppings, sometimes eggs, feathers
function nest(b, R, x, y, z, s = 1) {
  b.push().mat(MAT.WOOD).lm(0);
  const n = 9 + Math.floor(R() * 6);
  for (let i = 0; i < n; i++) {
    const a = R() * PI * 2, r = (0.06 + R() * 0.1) * s, L = (0.12 + R() * 0.22) * s, t = a + PI / 2 + (R() - 0.5) * 0.9;
    const c = [x + Math.cos(a) * r, y + 0.012 + R() * 0.05 * s, z + Math.sin(a) * r], d = [Math.cos(t) * L / 2, (R() - 0.5) * 0.05, Math.sin(t) * L / 2];
    b.tint(0.55 + R() * 0.35, 0.45 + R() * 0.25, 0.32 + R() * 0.15);
    bar(b, sub(c, d), add(c, d), 0.008 + R() * 0.006, 0.008 + R() * 0.006);
  }
  b.mat(MAT.PAPER).tint(1.55, 1.52, 1.42);
  for (let i = 0; i < 3; i++) { const r = R() * 0.32 * s, a = R() * PI * 2, q = 0.012 + R() * 0.018; b.blob(x + Math.cos(a) * r, y + q * 0.3, z + Math.sin(a) * r, q, q * 0.45, q, { seed: i + 3, segs: 5 }); }
  if (R() < 0.4) { b.tint(1.5, 1.45, 1.3); for (let i = 0; i < 2; i++) b.blob(x + (R() - 0.5) * 0.05, y + 0.04, z + (R() - 0.5) * 0.05, 0.022, 0.017, 0.022, { seed: 9 + i, segs: 6, jitter: 0.02 }); }
  if (R() < 0.6) { b.tint(0.85, 0.85, 0.9); for (let i = 0; i < 3; i++) { const a = R() * 6.28, c = [x + Math.cos(a) * 0.3 * s, y + 0.006, z + Math.sin(a) * 0.3 * s]; obox(b, c, [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04], [0, 0.002, 0], [-Math.sin(a) * 0.012, 0, Math.cos(a) * 0.012]); } }
  b.pop();
}
// plain concrete plinth (with a collider)
function plinth(b, R, x, z, w, d, h, y = GY) {
  b.push().mat(MAT.CONCRETE_SMOOTH).tint(0.9 + R() * 0.05, 0.88, 0.84).lm(8);
  bx(b, x - w / 2, y - 0.02, z - d / 2, x + w / 2, y + h, z + d / 2);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.8).lm(0);
  bx(b, x - w / 2 - 0.04, y + h - 0.08, z - d / 2 - 0.04, x + w / 2 + 0.04, y + h, z + d / 2 + 0.04);
  b.pop(); b.collide(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2);
  return y + h;
}
// a timber crate of planks (closed, or open on its north face)
function crate(b, R, x, y, z, w, d, h, o = {}) {
  b.push().translate(x, y, z).rotY(o.rot || 0).mat(MAT.WOOD).lm(0);
  const t = 0.03, wood = () => b.tint(0.62 + R() * 0.2, 0.52 + R() * 0.12, 0.38 + R() * 0.08);
  const boards = (n, fn) => { for (let i = 0; i < n; i++) if (!(o.missing && R() < o.missing)) { wood(); fn(i, n); } };
  // frame posts
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { wood(); bx(b, sx * w / 2 - (sx > 0 ? 0.07 : 0), 0, sz * d / 2 - (sz > 0 ? 0.07 : 0), sx * w / 2 + (sx < 0 ? 0.07 : 0), h, sz * d / 2 + (sz < 0 ? 0.07 : 0)); }
  const nb = Math.max(3, Math.round(h / 0.22));
  boards(nb, (i) => bx(b, -w / 2, i * h / nb + 0.01, -d / 2, w / 2, (i + 1) * h / nb - 0.01, -d / 2 + t));       // south
  if (!o.open) boards(nb, (i) => bx(b, -w / 2, i * h / nb + 0.01, d / 2 - t, w / 2, (i + 1) * h / nb - 0.01, d / 2));
  for (const sx of [-1, 1]) boards(nb, (i) => bx(b, sx * w / 2 - (sx > 0 ? t : 0), i * h / nb + 0.01, -d / 2, sx * w / 2 + (sx < 0 ? t : 0), (i + 1) * h / nb - 0.01, d / 2));
  if (!o.open) { const nt = Math.max(3, Math.round(w / 0.25)); boards(nt, (i) => bx(b, -w / 2 + i * w / nt + 0.01, h - t, -d / 2, -w / 2 + (i + 1) * w / nt - 0.01, h, d / 2)); }
  b.pop();
  if (o.collide !== false) { const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), hx = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, hz = Math.abs(s) * w / 2 + Math.abs(c) * d / 2; b.collide(x - hx, y, z - hz, x + hx, y + h, z + hz); }
}
// a chain of alternating links between two points (sagging slightly if not vertical)
function chain(b, p0, p1, link = 0.09) {
  const d = sub(p1, p0), L = Math.hypot(...d), n = Math.round(L / (link * 0.78)), t = norm(d);
  let s = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : norm(V.cross(t, [0, 1, 0])); const u = norm(V.cross(t, s));
  b.push().mat(MAT.RUST_STEEL).tint(0.85, 0.75, 0.65).lm(0);
  for (let i = 0; i < n; i++) {
    const c = add(p0, mul(d, (i + 0.5) / n)), side = i % 2 ? s : u;
    obox(b, c, mul(t, link / 2), mul(side, 0.026), mul(V.cross(t, side), 0.008));
  }
  b.pop();
}

export function buildDress(b, lib, sides) {
  BB = b; const M = lib.models, D = lib.dress, F = lib.flora, R = rng(2024);
  b.push();
  // ================================================================ statues in the arcade openings — all face north
  const SX = 9.15, PL = 0.85;
  const statue = (id, sx, z, o) => { const top = plinth(b, R, sx * SX, z, 1.0, 1.0, PL); return safe(id, () => M.place(b, o.src || id, { at: [sx * SX, top, z], yaw: 0, collide: true, ...o.p })); };
  const empty = (sx, z, seed) => {   // the statue went over: plinth, scar, broken dowels, chips, a toe
    const top = plinth(b, R, sx * SX, z, 1.0, 1.0, PL);
    lib.decalFloor(b, DECAL.PAINT, 'cheights_scar', sx * SX, top, z, 0.95, 0.95, R());
    b.push().mat(MAT.RUST_STEEL).lm(0); for (const dz of [-0.18, 0.2]) b.tube([[sx * SX + dz * 0.5, top, z + dz], [sx * SX + dz * 0.5 - sx * 0.08, top + 0.14, z + dz + 0.03]], 0.014, { segs: 4 }); b.pop();
    if (M) safe('chips', () => M.scatterChips(b, 'gothic_statue', { at: [sx * (SX - 0.4), GY, z], radius: 0.9, count: 12, size: 0.06, seed, mat: MAT.TRAVERTINE, tint: [0.95, 0.92, 0.86] }));
    // the broken balustrade it took with it lies in pieces at the edge
    b.push().mat(MAT.CONCRETE_SPALLED).tint(0.9).lm(0);
    for (let i = 0; i < 5; i++) { const zz = z + (R() - 0.5) * 1.6; b.push().translate(sx * (8.5 + R() * 0.7), GY + 0.07, zz).rotY(R() * 3).rotZ(R() < 0.5 ? PI / 2 : 0); bx(b, -0.07, -0.07, -0.07, 0.07, 0.07 + R() * 0.4, 0.07); b.pop(); }
    b.pop();
  };
  if (M) {
    // east: the veiled-and-chained figure, the headless marble, two empty plinths
    statue('gothic_statue', 1, -36, { p: { height: 2.25 } });
    safe('greek', () => { const gs = safeQ(() => M.fracture(M.erode('greek_slave', { count: 5, size: 0.03, seed: 3 }), { planes: [{ p: [0, 1.43, 0], n: [0.05, 1, 0.25], jag: 0.012 }], seed: 4 }));
    if (gs) {
      gs.sort((a, c) => a.centre[1] - c.centre[1]);
      const top = plinth(b, R, SX, -20, 1.0, 1.0, PL);
      M.place(b, gs[0], { at: [SX, top, -20], yaw: 0, scale: 1.25, collide: true });
      const head = gs.find((p) => p.centre[1] > 1.4 && p.tris > 300);
      if (head) M.place(b, head, { at: [SX + 0.9, GY, -18.6], rest: 'left', yaw: 2.4, scale: 1.25 });
      M.scatterChips(b, 'greek_slave', { at: [SX + 0.6, GY, -19.2], radius: 0.8, count: 12, size: 0.04, seed: 5 });
    }
    });
    empty(1, -28, 11); empty(1, -12, 12);
    // west: the rearing horse cast in pale marble, the veiled bust (below), three empty plinths
    empty(-1, -12, 16);
    empty(-1, -36, 13); empty(-1, -20, 14); empty(-1, -3.5, 15);
  }
  // ================================================================ EAST GALLERY
  // -- arrival bay: enamel plate by the door, crates of statues never installed, one opened
  lib.decalZ(b, DECAL.PAINT, 'cheights_plate', 15.75, 12.9, -56, 0.6, 0.4, 1);
  lib.decalZ(b, DECAL.PAINT, 'cheights_plate', -15.75, 12.9, -56, 0.6, 0.4, 1);
  crate(b, R, 16.1, GY, -54.6, 1.5, 1.4, 2.3, {});
  crate(b, R, 16.2, GY, -52.0, 1.3, 2.6, 1.15, { rot: 0 });
  crate(b, R, 16.15, GY + 1.15, -52.3, 1.1, 1.7, 1.0, { rot: 0.06, collide: false });
  crate(b, R, 16.0, GY, -49.6, 1.4, 1.2, 1.6, { missing: 0.2 });
  for (const [x, y, z, s] of [[16.85, GY + 1.6, -54.6, 1], [16.2, 13.0, -49.6, 1]]) lib.decalX(b, DECAL.PAINT, 'cheights_crate', 15.33, y + 0.2, z, 0.7, 0.7, -1);
  lib.decalZ(b, DECAL.PAINT, 'cheights_crate', 16.1, 12.4, -55.33, 0.8, 0.8, -1);
  crate(b, R, 11.6, GY, -52.6, 1.6, 2.2, 2.25, { open: true, missing: 0.12 });
  if (M) safe('horse crate', () => M.place(b, 'horse_statue_01', { at: [11.6, GY + 0.08, -52.7], yaw: 0, height: 1.95, mat: MAT.TRAVERTINE, tint: [1.0, 0.97, 0.9], collide: false }));
  // the front panel that was prised off lies on the floor, nails up; straw spilled
  b.push().mat(MAT.WOOD).tint(0.7, 0.6, 0.45).lm(0); b.push().translate(11.9, GY + 0.04, -50.6).rotY(0.2); for (let i = 0; i < 7; i++) bx(b, -0.8, 0, -1.1 + i * 0.31, 0.8, 0.03, -0.82 + i * 0.31); bx(b, -0.7, 0.03, -1.1, -0.6, 0.06, 1.0); bx(b, 0.6, 0.03, -1.1, 0.7, 0.06, 1.0); b.pop(); b.pop();
  if (D) safe('straw', () => D.scatterDebris(b, { x0: 10.4, z0: -54, x1: 13.6, z1: -49.5, y: GY, density: 40, seed: 31, kinds: { twig: 6, splinter: 2, nail: 0.3 }, mats: { twig: MAT.PAPER }, patchiness: 0.6, clump: 0.5 }));
  // -- the mason's workshop: shear legs over the arcade opening, the chain hanging into the nave, half-carved blocks, bench and tools
  {
    const z = -44, apex = [8.35, 18.6, z];
    b.mat(MAT.WOOD).tint(0.55, 0.45, 0.33).lm(0);
    for (const dz of [-2.4, 2.4]) bar(b, [10.9, GY, z + dz], add(apex, [0.1, 0.25, dz * 0.04]), 0.22, 0.22);
    bar(b, [10.75, 13.2, z - 1.9], [10.75, 13.2, z + 1.9], 0.12, 0.12);
    b.mat(MAT.RUST_STEEL).tint(0.7);
    b.push().translate(...apex); bx(b, -0.12, -0.5, -0.09, 0.12, 0.05, 0.09); b.pop();
    b.push().translate(apex[0], apex[1] - 0.25, z).rotZ(PI / 2); b.cyl(0, -0.06, 0, 0.17, 0.12, { segs: 12 }); b.pop();
    chain(b, add(apex, [-0.05, -0.5, 0.04]), [8.3, 6.4, z + 0.04]);
    chain(b, add(apex, [0.05, -0.5, -0.04]), [8.42, 6.6, z - 0.04]);
    // the lower block (sheave) and a hook with a lewis still in its stone: hangs at mid-height in the nave, turning
    b.mat(MAT.RUST_STEEL).tint(0.7); b.push().translate(8.36, 6.2, z); bx(b, -0.11, -0.45, -0.08, 0.11, 0.05, 0.08); b.pop();
    b.push().tube([[8.36, 5.75, z], [8.36, 5.45, z], [8.45, 5.3, z], [8.55, 5.4, z]], 0.035, { segs: 6 }); b.pop();
    chain(b, [8.36, 5.3, z], [8.36, 4.6, z], 0.07);
    b.mat(MAT.TRAVERTINE).tint(0.95, 0.92, 0.85); b.push().translate(8.36, 4.25, z).rotY(0.4); bx(b, -0.45, -0.35, -0.3, 0.45, 0.35, 0.3); b.pop();
    // a coil of spare chain and a rope fall tied off to the diaphragm
    for (let k = 0; k < 5; k++) { const r = 0.32 - k * 0.025, pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2; pts.push([15.4 + Math.cos(a) * r, GY + 0.03 + k * 0.04, -47.6 + Math.sin(a) * r]); } b.push().mat(MAT.RUST_STEEL).tint(0.7).tube(pts, 0.022, { segs: 4 }); b.pop(); }
    if (D) safe('rope', () => D.rope(b, { a: add(apex, [0.1, 0.1, 0]), c: [16.0, 15.0, -40.3], sag: 0.4, r: 0.016 }));
    // half-carved blocks: a lion coming out of its travertine, rough blocks with drill holes, a split one
    b.mat(MAT.TRAVERTINE).tint(0.98, 0.95, 0.88).lm(6);
    bx(b, 11.5, GY, -46.2, 12.7, GY + 0.95, -45.0); b.collide(11.5, GY, -46.2, 12.7, GY + 0.95, -45.0);
    safe('roughout', () => { b.push().translate(12.1, GY + 0.95, -45.6).rotY(0.3).mat(MAT.TRAVERTINE).tint(1.0, 0.97, 0.9).lm(0); b.blob(0, 0.32, 0.05, 0.42, 0.36, 0.38, { segs: 9, jitter: 0.12, seed: 5 }); b.blob(0, 0.3, 0.42, 0.2, 0.17, 0.16, { segs: 7, jitter: 0.15, seed: 6 }); for (const sx of [-1, 1]) b.blob(sx * 0.3, 0.6, 0.0, 0.11, 0.12, 0.1, { segs: 6, jitter: 0.2, seed: 7 + sx }); bx(b, -0.5, 0, -0.45, 0.5, 0.06, 0.45); b.pop(); });
    for (const [x, zz, w, h, d, rot] of [[11.9, -48.0, 1.0, 0.8, 0.9, 0.2], [12.0, -41.8, 1.3, 0.9, 0.8, -0.1], [15.6, -40.9, 0.8, 0.6, 0.7, 0.5]]) {
      b.push().translate(x, GY, zz).rotY(rot).mat(MAT.TRAVERTINE).tint(0.9 + R() * 0.1, 0.88, 0.8).lm(5);
      bx(b, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      b.mat(MAT.BLACK).lm(0); for (let i = 0; i < 4; i++) b.cyl(-w / 2 + 0.15 + i * (w - 0.3) / 3, h - 0.002, 0, 0.018, 0.004, { segs: 6 });
      b.pop(); b.collide(x - w * 0.6, GY, zz - d * 0.6, x + w * 0.6, GY + h, zz + d * 0.6);
    }
    // bench: trestles + planks, tools, a lantern
    if (D) {
      for (const zz of [-46.3, -43.3]) safe('trestle', () => D.clutter(b, 'trestle', { x: 16.1, y: GY, z: zz, rot: PI / 2, seed: zz | 0, h: 0.85 }));
      for (let i = 0; i < 3; i++) safe('plank', () => D.clutter(b, 'plank', { x: 15.9 + i * 0.24, y: GY + 0.85, z: -44.8, rot: PI / 2, seed: 70 + i, l: 3.6, w: 0.23 }));
      safe('lantern', () => D.clutter(b, 'lantern', { x: 16.3, y: GY + 0.88, z: -46.0, seed: 3 }));
      safe('bucket', () => D.clutter(b, 'bucket', { x: 15.3, y: GY, z: -45.2, seed: 4 }));
      safe('sack', () => D.clutter(b, 'sack', { x: 16.4, y: GY, z: -42.4, seed: 5 }));
      safe('sack2', () => D.clutter(b, 'sack', { x: 16.1, y: GY, z: -41.8, seed: 6 }));
    }
    b.mat(MAT.RUST_STEEL).tint(0.8).lm(0);
    for (let i = 0; i < 7; i++) { const zz = -45.9 + i * 0.28, x = 15.95 + (R() - 0.5) * 0.3; bar(b, [x - 0.12, GY + 0.885, zz], [x + 0.12, GY + 0.885, zz + (R() - 0.5) * 0.1], 0.016, 0.016); }
    b.mat(MAT.WOOD).tint(0.6, 0.48, 0.35); for (const zz of [-44.0, -43.6]) { b.push().translate(15.8, GY + 0.95, zz).rotZ(PI / 2); b.cyl(0, -0.09, 0, 0.065, 0.18, { segs: 8 }); b.pop(); bar(b, [15.8, GY + 0.95, zz], [16.15, GY + 0.95, zz + 0.05], 0.025, 0.025); }
    if (D) safe('dust', () => D.scatterDebris(b, { x0: 10.4, z0: -47.4, x1: 16.9, z1: -40.6, y: GY, density: 18, seed: 41, kinds: { stoneChip: 4, crumb: 3, chip: 2, pebble: 1 }, mats: { stoneChip: MAT.TRAVERTINE, crumb: MAT.TRAVERTINE, chip: MAT.TRAVERTINE }, patchiness: 0.4, clump: 0.5 }));
    lib.decalZ(b, DECAL.PAINT, 'cheights_mason', 13.6, 18.9, -40.3, 4.2, 2.6, -1);
    lib.decalFloor(b, DECAL.PAINT, 'blot2', 12.0, GY, -44.5, 2.2, 2.2, 0.4);
  }
  // -- the watcher's chair at the north end, turned to the crossing; candles burnt down at its foot
  if (M) safe('chair', () => M.place(b, 'WoodenChair_01', { at: [11.3, GY, -2.6], yaw: 0.15, height: 1.6, collide: 'box' }));
  if (M) for (const [dx, dz] of [[0.6, 0.3], [0.75, -0.1], [-0.55, 0.4]]) safe('candle', () => M.place(b, 'wooden_candlestick', { at: [11.3 + dx, GY, -2.6 + dz], yaw: R() * 6 }));
  // ================================================================ WEST GALLERY
  // -- the swept room by the bricked door: not a speck on the floor; the sweepings in one neat heap; a broom; collected bottles by colour
  {
    b.mat(MAT.WOOD).tint(0.6, 0.5, 0.36).lm(0);
    bar(b, [-16.85, GY, -49.0], [-16.95, GY + 1.45, -48.75], 0.03, 0.03);
    b.mat(MAT.FABRIC).tint(0.45, 0.4, 0.3); b.push().translate(-16.84, GY + 0.16, -49.02).rotX(0.15); bx(b, -0.03, -0.16, -0.17, 0.03, 0.16, 0.17); b.pop();
    if (D) {
      safe('sweepings', () => D.scatterDebris(b, { x0: -16.7, z0: -50.0, x1: -16.0, z1: -49.3, y: GY, density: 900, seed: 51, kinds: { crumb: 4, chip: 2, twig: 1, glass: 0.3 } }));
      const cols = [[0.04, 0.12, 0.05], [0.04, 0.12, 0.05], [0.12, 0.06, 0.02], [0.03, 0.06, 0.14], [0.32, 0.35, 0.34]];
      for (let i = 0; i < 12; i++) safe('bottle', () => D.clutter(b, 'bottle', { x: -16.75, y: GY, z: -55.6 + i * 0.3, seed: 300 + i, rot: 0, state: 'stand', glass: cols[Math.floor(i / 5) % cols.length] }));
      for (let i = 0; i < 9; i++) { b.mat(MAT.CONCRETE_ROUGH).tint(0.8 + R() * 0.2); const s = 0.06 + i * 0.012; b.blob(-15.9, GY + 0.05 + (8 - i) * 0.09, -55.2, s * 1.4, 0.045, s, { seed: i, segs: 7 }); }
    }
  }
  // -- the hermit's cell: iron bed, bedroll, curtain, candles, tally walls, a veiled bust at the arcade with offerings
  {
    if (M) safe('bed', () => M.place(b, 'old_bed_frame', { at: [-12.9, GY, -45.6], yaw: 0, collide: 'box' }));
    if (D) {
      safe('bedroll', () => D.bedroll(b, { x: -12.9, z: -45.6, y: GY + 0.42, rot: 0, seed: 8, blanketTint: [0.35, 0.18, 0.12] }));
      safe('rags', () => D.ragPile(b, { x: -14.4, z: -46.9, y: GY, count: 2, seed: 9, quality: 18 }));
      safe('curtain', () => D.clothHang(b, { pins: [[-16.15, 14.6, -40.0], [-14.8, 14.45, -40.0], [-13.5, 14.55, -40.0], [-12.2, 14.5, -40.0], [-10.85, 14.6, -40.0]], w: 5.4, h: 3.4, seed: 12, tint: [0.32, 0.28, 0.22], tear: 0.5, floor: GY, quality: 30 }));
      safe('rope2', () => D.rope(b, { a: [-16.2, 14.62, -40.0], c: [-10.8, 14.62, -40.0], sag: 0.2, r: 0.01 }));
      safe('stove', () => D.clutter(b, 'stove', { x: -11.4, y: GY, z: -42.4, seed: 21 }));
      safe('pot', () => D.clutter(b, 'pot', { x: -11.1, y: GY, z: -42.0, seed: 22 }));
      safe('books', () => D.clutter(b, 'books', { x: -14.2, y: GY, z: -44.1, seed: 23, state: 'stack' }));
      safe('books2', () => D.clutter(b, 'books', { x: -14.5, y: GY, z: -43.7, seed: 24 }));
      safe('papers', () => D.clutter(b, 'papers', { x: -13.6, y: GY, z: -43.2, seed: 25 }));
      safe('crate', () => D.clutter(b, 'crate', { x: -11.2, y: GY, z: -47.0, seed: 26, w: 0.6, d: 0.45, h: 0.5, state: 'stand' }));
      for (let i = 0; i < 3; i++) safe('candle', () => D.clutter(b, 'candle', { x: -11.2 + (R() - 0.5) * 0.4, y: GY + 0.5, z: -47.0 + (R() - 0.5) * 0.3, seed: 40 + i }));
      for (let i = 0; i < 6; i++) safe('candle', () => D.clutter(b, 'candle', { x: -10.4 - R() * 1.2, y: GY, z: -48.0 + R() * 1.0, seed: 60 + i }));
      safe('jar', () => D.clutter(b, 'jar', { x: -14.9, y: GY, z: -42.6, seed: 27 }));
      safe('bowl', () => D.clutter(b, 'bowl', { x: -14.6, y: GY, z: -42.3, seed: 28 }));
      safe('mug', () => D.clutter(b, 'mug', { x: -11.6, y: GY, z: -41.8, seed: 29 }));
      safe('offer', () => D.shrineOfferings(b, { x: -10.6, y: GY, z: -44.0, rot: -PI / 2, seed: 33, stele: false, amount: 0.5 }));
    }
    if (M) {
      safe('jug', () => M.place(b, 'metal_jug', { at: [-11.9, GY, -41.7], yaw: 1 }));
      safe('candelabrum', () => M.place(b, 'candelabrum', { at: [-11.2, GY + 0.5, -46.9], yaw: 0.5 }));
      
      
      // the veiled bust on its plinth in the arcade, looking north under its sheet
      const top = plinth(b, R, -SX, -44, 0.7, 0.7, 1.15);
      b.push().mat(MAT.MARBLE_VEINED).tint(0.9).lm(0); b.blob(-SX, top + 0.62, -43.98, 0.2, 0.25, 0.22, { segs: 8 }); b.blob(-SX, top + 0.22, -44, 0.3, 0.24, 0.2, { segs: 8 }); b.pop();
      if (D) safe('veil', () => D.clothDrop(b, { x: -SX, z: -44, y0: top + 1.05, w: 1.3, l: 1.4, mode: 'lay', seed: 17, tint: [0.62, 0.6, 0.55], floor: top, colliders: [{ type: 'sphere', c: [-SX, top + 0.62, -43.98], r: 0.24 }, { type: 'box', c: [-SX, top + 0.25, -44], h: [0.26, 0.25, 0.2], round: 0.06 }, { type: 'plane', y: top }], quality: 26 }));
    }
    // tally walls on the piers' gallery faces, soot above the candles
    lib.decalX(b, DECAL.PAINT, 'cheights_tally', -10.0, 13.1, -48.0, 1.95, 0.98, -1);
    lib.decalX(b, DECAL.PAINT, 'cheights_tally2', -10.0, 13.3, -40.0, 1.9, 1.27, -1);
    lib.decalX(b, DECAL.PAINT, 'cheights_tally', -10.0, 14.5, -40.0, 1.9, 0.95, -1);
    lib.decalX(b, DECAL.PAINT, 'cheights_tally2', -10.0, 15.6, -48.0, 1.9, 1.27, -1);
    lib.decalZ(b, DECAL.PAINT, 'cheights_tally', -13.5, 18.9, -47.7, 4.8, 2.4, 1);
    lib.decalX(b, DECAL.PAINT, 'cheights_soot', -10.0, 12.4, -47.3, 1.3, 0.9, -1);
    lib.decalFloor(b, DECAL.PAINT, 'blot3', -12.4, GY, -44.4, 3.2, 3.2, 1.2);
  }
  // ================================================================ debris on the gallery floors (dense at walls, piers, under breaches; swept on the walk)
  if (D) {
    const walls = (sx) => [[sx * 17, -56, sx * 17, 0], ...PZ.map((c) => [sx * 10, c - 1, sx * 17, c - 1]), ...PZ.map((c) => [sx * 10, c + 1, sx * 17, c + 1])];
    const ex = (sx) => [[Math.min(sx * 15.5, sx * 17), -56, Math.max(sx * 15.5, sx * 17), -48.6], [Math.min(sx * 10.4, sx * 13.6), -54.2, Math.max(sx * 10.4, sx * 13.6), -50.0]];
    safe('debrisE', () => D.scatterDebris(b, { x0: 8.1, z0: -55.9, x1: 16.95, z1: -0.85, y: GY, density: 1.2, seed: 61, quality: 0.6, drift: { walls: walls(1), width: 0.6, amp: 4, big: 0.6 }, lanes: [[[14, -56], [13.6, -30], [13.8, -13], [16.3, -12]]], laneWidth: 0.9, laneFactor: 0.15, patchiness: 0.5, avoid: [...ex(1), [15.75, -12.1, 17, -0.8], [10.4, -47.4, 16.9, -40.6]] }));
    safe('debrisWS', () => D.scatterDebris(b, { x0: -16.95, z0: -48.0, x1: -8.1, z1: -31.1, y: GY, density: 1.6, seed: 62, quality: 0.6, drift: { walls: [...walls(-1), [-17, -31.1, -8, -31.1]], width: 0.7, amp: 4, big: 0.8 }, patchiness: 0.5, avoid: [[-16.9, -47.7, -15.5, -40.4]] }));
    safe('debrisWN', () => D.scatterDebris(b, { x0: -16.95, z0: -24.9, x1: -8.1, z1: -0.85, y: GY, density: 1.4, seed: 63, quality: 0.6, drift: { walls: [...walls(-1), [-17, -24.9, -8, -24.9]], width: 0.7, amp: 4, big: 0.8 }, patchiness: 0.5 }));
    // rubble mounds at the collapse rims (walkable)
    for (const [z, s] of [[-32.6, 1], [-23.5, 2]]) {
      const rp = safe('rubble', () => D.rubblePile(b, { x: -13.5, z, y: GY, rx: 3.2, rz: 1.3, h: 0.55, seed: 70 + s, slabs: 1, rebar: true, density: 12 }));
      if (rp && rp.heightAt) { const d = 0.25, nx = 30, nz = 13, x0 = -13.5 - 3.75, z0 = s === 2 ? -24.9 : z - 1.6, data = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) data.push(rp.heightAt(x0 + i * d, z0 + j * d)); b.heights({ x0, z0, d, nx, nz, data, surf: 'rubble' }); }
    }
    // pigeon droppings: on the floor below the ledges, down the walls under the windows
    for (const [x, z] of [[16.3, -12.3], [16.4, -10.2], [10.6, -9.6], [16.5, -19.8], [-16.4, -11.8], [-16.2, -27.6 + 6], [-10.7, -15.4], [12.6, -26.0], [-16.4, -3.6]]) lib.decalFloor(b, DECAL.PAINT, 'cheights_dropfloor', x, GY, z, 1.3, 1.3, R() * 6);
  }
  // ================================================================ pigeons on every ledge
  {
    const pts = [];
    for (const sx of [1, -1]) for (const w of sides[sx > 0 ? 'e' : 'w'].wins) { if (R() < 0.75) pts.push([sx * 18.68, 12.6, w.m + (R() - 0.5) * 3]); if (R() < 0.45) pts.push([sx * 16.93, 12.6, w.m + (R() - 0.5) * 3]); }
    for (const sx of [1, -1]) for (const w of sides[sx > 0 ? 'e' : 'w'].cw) if (!w.breach && R() < 0.7) pts.push([sx * 10.16, 21.5, (w.z0 + w.z1) / 2 + (R() - 0.5) * 3]);
    for (const sx of [1, -1]) for (let i = 0; i < 8; i++) pts.push([sx * 7.86, 24.0, -54 + i * 7 + R() * 3]);
    for (const sx of [1, -1]) for (const c of PZ) if (R() < 0.6) pts.push([sx * 7.5, 24.3, c + (R() - 0.5) * 0.8]);
    safe("nests", () => { for (const p of pts) nest(b, R, p[0], p[1], p[2], 0.8 + R() * 0.4); });
    // droppings running down the outer walls under the window sills
    for (const sx of [1, -1]) for (const w of sides[sx > 0 ? 'e' : 'w'].wins) if (R() < 0.7) lib.decalX(b, DECAL.PAINT, R() < 0.5 ? 'cheights_drop1' : 'cheights_drop2', sx * 18.5, 11.7, w.m + (R() - 0.5) * 2.5, 0.5, 1.4, sx);
    for (const sx of [1, -1]) for (let i = 0; i < 7; i++) lib.decalX(b, DECAL.PAINT, i % 2 ? 'cheights_drop1' : 'cheights_drop2', sx * 8.0, 22.9, -52 + i * 7.5 + R() * 2, 0.45, 1.6, -sx);
  }
  // ================================================================ ROOF WALKS: weather
  if (F) {
    for (const sx of [1, -1]) {
      const X = (x) => sx * x, sunny = sx < 0 ? (z) => z > -34 : (z) => z > -24;
      // moss along the parapet foot and the clerestory foot
      safe('moss', () => F.mossClumps(b, { x0: Math.min(X(17.2), X(17.88)), z0: -55.5, x1: Math.max(X(17.2), X(17.88)), z1: -1, y: RW, density: 0.3, seed: 80 + sx }));
      safe('moss2', () => F.mossClumps(b, { x0: Math.min(X(10.05), X(10.6)), z0: -55.5, x1: Math.max(X(10.05), X(10.6)), z1: -1, y: RW, density: 0.2, seed: 82 + sx }));
      safe('litter', () => F.leafLitter(b, { x0: Math.min(X(10.1), X(17.8)), z0: -30, x1: Math.max(X(10.1), X(17.8)), z1: -1, y: RW, density: 0.12, seed: 84 + sx, mask: (x, z) => Math.min(1, Math.abs(Math.abs(x) - 14) / 3.5) }));
      safe('weeds', () => F.weeds(b, { x0: Math.min(X(16.9), X(17.85)), z0: -40, x1: Math.max(X(16.9), X(17.85)), z1: -1, y: RW, density: 0.45, seed: 86 + sx, mask: (x, z) => (sunny(z) ? 1 : 0.25) }));
      safe('grass', () => F.grassPatch(b, { x0: Math.min(X(16.6), X(17.85)), z0: sx < 0 ? -24 : -16, x1: Math.max(X(16.6), X(17.85)), z1: -1, y: RW, density: 0.45, seed: 88 + sx }));
      for (const [x, z, h] of (sx > 0 ? [[17.4, -6.2, 1.9], [17.45, -18.4, 1.3]] : [[-17.35, -10.4, 3.1], [-17.4, -21.6, 2.2], [-10.5, -27.3, 1.6], [-17.3, -33.8, 1.4]])) safe('sapling', () => F.sapling(b, { x, y: RW, z, height: h, seed: Math.round(z * 7) }));
    }
    // ivy pouring over the west collapse rims into the gallery
    safe('ivy1', () => F.ivyCascade(b, { from: [[-17.0, RW, -31.05], [-13.5, RW, -31.05], [-10.2, RW, -31.05]], out: [0, 0, 1], length: [2, 6.5], seed: 91, density: 0.8, lip: 0.5 }));
    safe('ivy2', () => F.ivyCascade(b, { from: [[-17.0, GY, -31.4], [-11.0, GY, -31.4]], out: [0, 0, 1], length: [1.5, 5], seed: 92, density: 0.6, lip: 0.3 }));
  }
  if (M) {
    safe('ferns', () => M.scatter(b, [['fern_02_a', 2], ['fern_02_b', 3], ['fern_02_c', 2], 'fern_02_d'], { region: [-17.85, -25, -17.1, -1], count: 5, y: RW, scale: [0.8, 1.4], spacing: 0.5, seed: 93 }));
    safe('ferns2', () => M.scatter(b, [['fern_02_b', 2], 'fern_02_c'], { region: [17.1, -18, 17.85, -1], count: 3, y: RW, scale: [0.8, 1.3], spacing: 0.6, seed: 94 }));
    safe('weeds', () => M.scatter(b, [['nettle_small_b', 2], 'dandelion_b', 'weed_02_a', 'weed_02_c'], { region: [-17.85, -44, -10.2, -1], count: 6, y: RW, scale: [0.9, 1.6], spacing: 0.6, seed: 95, avoid: [[-14.5, -31.2, -9, -24.6]] }));
  }
  // peeled lead flashing on the roof walks, damp stains, gravel and shards
  for (const sx of [1, -1]) for (let i = 0; i < 6; i++) {
    const z = -52 + i * 9 + R() * 4; b.push().mat(MAT.CONCRETE_SMOOTH).tint(0.56, 0.6, 0.63).lm(0);
    const base = [sx * 10.08, RW + 0.02, z], w = 0.6 + R() * 0.6, pts = [];
    for (let s = 0; s <= 6; s++) { const a = s / 6 * (1.4 + R() * 1.5); pts.push(add(base, [sx * (Math.sin(a) * 0.4 + s * 0.05), (1 - Math.cos(a)) * 0.3 + 0.35 * (1 - s / 6) * 0, 0])); }
    for (let s = 0; s < 6; s++) { const p = pts[s], q = pts[s + 1]; Q(b, add(p, [0, 0, -w / 2]), add(q, [0, 0, -w / 2]), add(q, [0, 0, w / 2]), add(p, [0, 0, w / 2]), [0, 1, 0]); Q(b, add(p, [0, 0, -w / 2]), add(q, [0, 0, -w / 2]), add(q, [0, 0, w / 2]), add(p, [0, 0, w / 2]), [0, -1, 0]); }
    b.pop();
    lib.decalFloor(b, DECAL.PAINT, 'blot' + (1 + (i % 4)), sx * (12.5 + R() * 4), RW, -50 + i * 8.5, 2.5 + R() * 2, 2.5 + R() * 2, R() * 6);
  }
  if (D) for (const sx of [1, -1]) safe('roof debris', () => D.scatterDebris(b, { x0: Math.min(sx * 10.1, sx * 17.85), z0: -55.8, x1: Math.max(sx * 10.1, sx * 17.85), z1: -0.85, y: RW, density: 0.7, quality: 0.6, seed: 97 + sx, kinds: { pebble: 3, chip: 3, crumb: 2, twig: 1.2, tileShard: 0.4, glass: 0.2 }, drift: { walls: [[sx * 17.9, -56, sx * 17.9, 0], [sx * 10, -56, sx * 10, 0]], width: 0.6, amp: 5 }, lanes: [[[sx * 13.8, -56], [sx * 13.8, -1]]], laneFactor: 0.3, avoid: sx > 0 ? [[13.3, -12.1, 14.9, -4.4]] : [[-17, -31.1, -9.9, -24.9], [-17, -47.7, -15.4, -43.9], [-14.3, -21.4, -12.7, -12.9]] }));
  // ================================================================ the fallen roof on the vault (seen from the plank bridge), sun on rubble and ferns
  {
    const ext = (x) => VCY + Math.sqrt(Math.max(0, (VR + VT) ** 2 - x * x));
    if (D) {
      for (const [x, z, w, l, rot, tilt] of [[4.2, -30.6, 3.2, 2.4, 0.3, 0.25], [1.4, -41.2, 2.6, 2.0, -0.2, 0.15], [7.6, -42.6, 2.0, 1.4, 0.8, 0.4]]) safe('slab', () => D.fallenSlab(b, { x, z, y: ext(x) - 0.05, w, l, t: 0.45, rot, tilt, seed: Math.round(x * 13), rebar: true, collide: false }));
      safe('roofscree', () => D.scatterDebris(b, { x0: 0.2, z0: -47.5, x1: 9.0, z1: -26.0, yFn: (x, z) => ext(x), density: 2.5, seed: 101, kinds: { chip: 3, crumb: 3, pebble: 2, tileShard: 0.6, brick: 0.2, twig: 0.5 }, avoid: [[1.4, -39.3, 8.6, -33.2]] }));
    }
    if (M) safe('vaultferns', () => M.scatter(b, [['fern_02_a', 2], 'fern_02_c', 'nettle_tall_a', 'nettle_med_b'], { region: [0.8, -31.5, 7.5, -27], count: 3, y: (x) => ext(x), scale: [0.9, 1.5], spacing: 0.4, seed: 103 }));
    if (F) safe('vaultsapling', () => F.sapling(b, { x: 2.6, y: ext(2.6), z: -29.2, height: 2.4, seed: 104 }));
    if (F) safe('vaultmoss', () => F.mossClumps(b, { x0: 0.5, z0: -32.0, x1: 8.0, z1: -25.0, yFn: (x) => ext(x), density: 0.35, seed: 105 }));
  }
  // ================================================================ towers: offerings on the stair (recent: the wax still soft), feathers, the disc's engraving, a cairn on top
  if (D) {
    for (const [x, y, z, s] of [[12.4, GY + 1.755, -64.1, 1], [16.6, GY + 1.755 + 1.49, -64.1, 2], [12.3, 21, -59.5, 3], [16.6, 26 + 1.755 + 1.49, -64.0, 4]]) safe('votives', () => D.clutter(b, 'votives', { x, y, z, seed: 500 + s, count: 5, rot: R() * 6 }));
    safe('cairn', () => { b.push().mat(MAT.CONCRETE_ROUGH).lm(0); for (let i = 0; i < 9; i++) { const s = 0.24 - i * 0.022; b.tint(0.8 + R() * 0.3, 0.8, 0.75); b.blob(17.3 + (R() - 0.5) * 0.04, 36.4 + 0.04 + i * 0.075, -58.9 + (R() - 0.5) * 0.04, s, 0.045, s * 0.85, { seed: i + 30, segs: 7 }); } b.pop(); });
    safe('tower debris', () => D.scatterDebris(b, { x0: 11.85, z0: -60.1, x1: 17.15, z1: -58.85, y: 16, density: 30, seed: 111, kinds: { crumb: 3, chip: 2, twig: 2, plaster: 1 } }));
    safe('belfry debris', () => D.scatterDebris(b, { x0: 11.85, z0: -60.1, x1: 17.15, z1: -58.85, y: 31, density: 30, seed: 112, kinds: { crumb: 2, twig: 3, chip: 1 } }));
  }
  for (const [x, y, z] of [[14.5, 31, -58.2], [11.2, 31, -61.7], [14.5, 31, -65.3], [17.8, 31, -61.6], [17.9, 38.12, -58.0], [11.0, 38.12, -65.4]]) nest(b, R, x, y, z, 1.1);
  lib.decalFloor(b, DECAL.PAINT, 'cheights_dropfloor', 14.6, 31, -59.4, 1.4, 1.4, 0.5);
  lib.decalFloor(b, DECAL.PAINT, 'cheights_dropfloor', 12.4, 16, -59.5, 1.2, 1.2, 1.5);
  // the disc's engraved rings, both faces
  for (const s of [1, -1]) lib.decalCard(b, DECAL.ENGRAVED, 'cheights_disc', [14.5 + s * 0.097, 33.0, -61.75], [0, 0, s * 1.18], [0, 1.18, 0]);
  // the west tower: weeds on its broken crown and on the damp landings
  if (M) safe('wtweeds', () => M.scatter(b, [['nettle_med_a', 2], 'weed_02_b', 'dandelion_c', ['fern_02_b', 2]], { region: [-17.15, -60.1, -11.85, -58.85], count: 2, y: 16, scale: [0.9, 1.5], spacing: 0.3, seed: 120 }));
  if (F) safe('wtmoss', () => F.mossClumps(b, { x0: -14.5, z0: -60.1, x1: -11.85, z1: -58.85, y: GY, density: 0.8, seed: 121 }));
  // frieze over the great window (porch face)
  lib.decalZ(b, DECAL.ENGRAVED, 'cheights_frieze', 0, 29.6, -57.5, 8.4, 0.66, -1);
  b.pop();
}
