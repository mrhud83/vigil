// world/nave/statues.js — the sculpture of the nave. Every figure faces north (yaw 0: fronts to +z), towards the colossus in the apse:
// the visitor entering from the portal walks behind them and sees their faces only on turning back. Pier niches (north faces) hold
// figures, busts and heads, most broken, one veiled, one bricked up; three heroic figures stand / lie in the nave; a colossus has fallen
// across the rim of the flooded bowl.
import { GROUP, FLAG } from '../kit.js';
import { MAT, DECAL } from '../defs.js';
import { rng, rr, gauss, hash, PI, TAU } from './util.js';
import { PIERS, NICHE } from './shell.js';
import { floorY } from './floor.js';
import { lite } from './mdl.js';

const N = 0;   // yaw: front to +z (north)
export const COLOSSUS = { x: 4.9, z: -3.6, scale: 2.6, plinth: [2.8, -5.8, 7.0, -1.4, 1.0] };
export const FIGS = [{ x: -3.4, z: -46.2 }, { x: 4.2, z: -46.6 }];

export function buildStatues(b, lib) {
  const M = lib.models, dr = lib.dress; if (!M) return;
  const R = rng(4242);
  b.push().group(GROUP.OPAQUE).flags(0).tess(10);
  const plinth = (x0, z0, x1, z1, h, o = {}) => {
    b.mat(o.mat ?? MAT.TRAVERTINE).tint(...(o.tint ?? [0.9, 0.87, 0.8])).lm(8);
    b.box(x0, -0.05, z0, x1, h - 0.08, z1, '-y');
    b.mat(MAT.TRAVERTINE).tint(0.95, 0.92, 0.85); b.box(x0 - 0.06, h - 0.08, z0 - 0.06, x1 + 0.06, h, z1 + 0.06);
    b.collide(x0 - 0.06, 0, z0 - 0.06, x1 + 0.06, h, z1 + 0.06);
  };
  const dec = (kind, name, x, y, z, w, h, s) => { try { lib.decalZ(b, kind, name, x, y, z, w, h, s); } catch (e) { /* */ } };
  const niche = (s, i) => ({ x: s * 9, y: NICHE.y0, z: PIERS[i] + 1 - NICHE.d / 2 - 0.02 });

  // ---------------------------------------------------------------- pier niches
  const slave = lite('greek_slave', 4200), bust = lite('marble_bust_01', 2500), gothic = lite('gothic_statue', 6500);
  // W0: bust on a block, nose and curls knocked off
  { const n = niche(-1, 0); b.mat(MAT.CONCRETE_SMOOTH).tint(0.85).lm(0); b.box(n.x - 0.22, n.y - 0.02, n.z - 0.2, n.x + 0.22, n.y + 0.85, n.z + 0.2);
    const e = M.erode(bust, { spots: [{ front: 0.66, r: 0.024 }], count: 3, size: 0.02, seed: 2 }); M.place(b, e, { at: [n.x, n.y + 0.85, n.z], yaw: N, scale: 1.25 }); }
  // W1: lion head on a block
  { const n = niche(-1, 1); b.mat(MAT.TRAVERTINE).tint(0.8).lm(0); b.box(n.x - 0.22, n.y - 0.02, n.z - 0.2, n.x + 0.22, n.y + 0.95, n.z + 0.2);
    M.place(b, lite('lion_head', 2500), { at: [n.x, n.y + 0.95, n.z], yaw: N, scale: 1.3 }); }
  // W2: the veiled figure — a sheet dropped over her, still in her niche
  { const n = niche(-1, 2);
    if (dr) dr.clothDrop(b, { x: n.x, z: n.z + 0.05, floor: n.y, w: 1.25, l: 1.9, rot: 0.1, mode: 'lay', seed: 12, tint: [0.62, 0.6, 0.55], pattern: 'plain', stiffness: 0.3, quality: 26,
      colliders: [{ type: 'capsule', a: [n.x, n.y + 0.1, n.z], b: [n.x, n.y + 1.45, n.z], r: 0.2 }, { type: 'sphere', c: [n.x, n.y + 1.55, n.z + 0.02], r: 0.12 },
        { type: 'box', c: [n.x, n.y + 1.5, n.z - 0.28], h: [0.7, 1.6, 0.02] }] }); }
  // W3: only the feet and the socle remain
  { const n = niche(-1, 3); const p = M.fracture(slave, { planes: [{ p: [0, 0.2, 0], n: [0.15, 1, -0.2], jag: 0.015 }], seed: 4 }).sort((a, c) => a.centre[1] - c.centre[1]);
    M.place(b, p[0], { at: [n.x, n.y, n.z], yaw: N }); M.scatterChips(b, slave, { at: [n.x, n.y + 0.01, n.z], radius: 0.25, count: 8, size: 0.03, seed: 9 }); }
  // W4: a plaster forearm laid on the sill, candles round it (recent wax)
  { const n = niche(-1, 4); M.place(b, lite('forearm_hand', 1500), { at: [n.x + 0.05, n.y, n.z], yaw: PI / 2 + 0.2, collide: false });
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; M.place(b, k % 2 ? lite('wooden_candlestick', 300) : lite('candlestick_brass', 300), { at: [n.x + Math.cos(a) * 0.38, n.y, n.z + Math.sin(a) * 0.18], yaw: a }); } }
  // W5: bronze horse head, on a stub column
  { const n = niche(-1, 5); b.mat(MAT.MARBLE_BLACK).tint(1.3).lm(0); b.cyl(n.x, n.y - 0.02, n.z, 0.18, 1.0, { segs: 12 }); M.place(b, lite('horse_head', 2500), { at: [n.x, n.y + 0.98, n.z], yaw: N, scale: 1.3 }); }
  // E0: broken at the knees: legs on the socle, torso fallen on its face below the niche, head rolled off
  {
    const n = niche(1, 0);
    const p = M.fracture(M.erode(slave, { count: 3, size: 0.03, seed: 7 }), { planes: [{ p: [0, 0.48, 0], n: [0.1, 1, -0.3], jag: 0.02 }, { p: [0, 1.43, 0], n: [0, 1, 0.2], jag: 0.012 }], seed: 9 }).sort((a, c) => a.centre[1] - c.centre[1]);
    M.place(b, p[0], { at: [n.x, n.y, n.z], yaw: N });
    const torso = p.find((q) => q.centre[1] > 0.6 && q.centre[1] < 1.4 && q.tris > 1000), head = p.find((q) => q.centre[1] > 1.4 && q.tris > 150);
    if (torso) M.place(b, torso, { at: [8.7, floorY(8.7, -46.0), -45.9], rest: 'front', yaw: 1.2, collide: true });
    if (head) M.place(b, head, { at: [7.4, floorY(7.4, -45.0), -44.9], rest: 'left', yaw: 0.1 });   // even the head has rolled to face north
    M.scatterChips(b, slave, { at: [8.3, 0, -45.6], radius: 1.1, count: 18, size: 0.04, seed: 3 });
  }
  // E1: bricked up from the inside, a fist-sized hole knocked through at eye height (a candle stub glimpsed behind)
  {
    const c = PIERS[1], z1 = c + 1, x0 = 9 - NICHE.w / 2, x1 = 9 + NICHE.w / 2;
    b.lm(0);
    for (let row = 0, y = NICHE.y0; y < 4.1 - 0.01; row++, y += 0.11) {
      for (let x = x0 - (row % 2 ? 0.15 : 0); x < x1 - 0.01; x += 0.3) {
        const xa = Math.max(x, x0) + 0.004, xb = Math.min(x + 0.3, x1) - 0.004;
        if (y > 1.5 && y < 1.75 && xa > 8.9 && xb < 9.25) continue;   // the knocked hole
        b.mat(MAT.BRICK).tint(0.85 + 0.2 * hash(row, x * 10), 0.8, 0.75);
        b.box(xa, y + 0.006, z1 - 0.12, xb, y + 0.104, z1 - 0.02 - 0.012 * hash(x * 10, row), '-z');
      }
    }
    b.mat(MAT.CONCRETE_ROUGH).tint(0.7); b.box(x0, NICHE.y0, z1 - 0.3, x1, 4.1, z1 - 0.12);   // mortar backing
    M.place(b, lite('candlestick_brass', 300), { at: [9.05, 1.55, z1 - 0.2], yaw: 0 });
  }
  // E2: bull head
  { const n = niche(1, 2); b.mat(MAT.TRAVERTINE).tint(0.82).lm(0); b.box(n.x - 0.22, n.y - 0.02, n.z - 0.2, n.x + 0.22, n.y + 0.92, n.z + 0.2); M.place(b, lite('bull_head', 2500), { at: [n.x, n.y + 0.92, n.z], yaw: N, scale: 1.3 }); }
  // E3: bust with the face chiselled away
  { const n = niche(1, 3); b.mat(MAT.CONCRETE_SMOOTH).tint(0.8).lm(0); b.box(n.x - 0.22, n.y - 0.02, n.z - 0.2, n.x + 0.22, n.y + 0.85, n.z + 0.2);
    const e = M.erode(bust, { spots: [{ front: 0.66, r: 0.06 }, { front: 0.58, r: 0.05, dx: 0.02 }, { front: 0.74, r: 0.045, dx: -0.02 }], seed: 5 }); M.place(b, e, { at: [n.x, n.y + 0.85, n.z], yaw: N, scale: 1.25 }); }
  // E4: headless; the head set down neatly at her feet, facing north
  {
    const n = niche(1, 4);
    const p = M.fracture(slave, { planes: [{ p: [0, 1.43, 0], n: [0.05, 1, 0.15], jag: 0.01 }], seed: 2 }).sort((a, c) => a.centre[1] - c.centre[1]);
    M.place(b, p[0], { at: [n.x, n.y, n.z], yaw: N });
    if (p[1]) M.place(b, p[1], { at: [n.x + 0.33, n.y, n.z + 0.08], rest: 'cap', yaw: N });
  }
  // E5: empty niche: folded paper slips and an enamel jug
  { const n = niche(1, 5); M.place(b, lite('metal_jug', 500), { at: [n.x - 0.25, n.y, n.z], yaw: 0.4 });
    if (dr) for (let k = 0; k < 14; k++) dr.clutter(b, 'paperSheet', { x: n.x + rr(R, -0.45, 0.45), y: n.y + 0.002 + k * 0.001, z: n.z + rr(R, -0.18, 0.2), rot: R() * TAU, seed: 300 + k, w: rr(R, 0.06, 0.1), d: rr(R, 0.08, 0.12), tint: [0.72, 0.66, 0.5] }); }
  // plinth inscriptions and chevrons on the piers' south faces (all pointing north)
  PIERS.forEach((c, i) => { for (const s of [-1, 1]) { dec(DECAL.ENGRAVED, 'cnave_arrow', s * 9, 1.75, c - 1.0 - 0.001, 0.32, 0.32, -1); dec(DECAL.PAINT, i % 2 ? 'cnave_verd1' : 'cnave_verd2', s * 9 + 0.3, 3.95, c - 1.0, 0.25, 1.2, -1); dec(DECAL.PAINT, i % 2 ? 'cnave_verd2' : 'cnave_verd1', s * 9 - 0.4, 7.35, c - 1.0, 0.22, 1.1, -1); } });

  // the portal frieze (outer lintel, facing the porch), the bronze glyph row inlaid across the threshold, a damp stain under the root breach
  dec(DECAL.ENGRAVED, 'cnave_frieze', 0, 9.975, -58.4, 5.6, 0.42, -1);
  try { lib.decalFloor(b, DECAL.BRONZE, 'cnave_glyphrow', 0, floorY(0, -55.5), -55.5, 5.4, 0.5, PI); } catch (e) { /* */ }
  try { lib.decalFloor(b, DECAL.PAINT, 'cnave_tide', -14.2, floorY(-14.2, -44.8), -44.8, 3.2, 3.2, 0.6); } catch (e) { /* */ }
  // ---------------------------------------------------------------- heroic figures in the nave
  // F1: the Greek Slave at 1.5x on a high plinth in the portal light, hands worn away — her back to the door
  {
    const f = FIGS[0]; plinth(f.x - 0.55, f.z - 0.55, f.x + 0.55, f.z + 0.55, 1.15);
    const e = M.erode(lite('greek_slave', 5000), { count: 5, size: 0.03, seed: 11 });
    M.place(b, e, { at: [f.x, 1.15, f.z], yaw: N, scale: 1.5, collide: true });
    try { lib.decalZ(b, DECAL.ENGRAVED, 'cnave_plinth1', f.x, 0.62, f.z + 0.551, 0.9, 0.45, 1); } catch (e2) { /* */ }
  }
  // F2: the veiled crowned figure at 1.6x: headless, the crowned head lying face-up on the floor in front of her (north)
  {
    const f = FIGS[1]; plinth(f.x - 1.2, f.z - 1.25, f.x + 1.2, f.z + 1.25, 0.75);
    const p = M.fracture(gothic, { planes: [{ p: [0, 1.38, 0], n: [0.1, 1, 0.2], jag: 0.03 }], seed: 6 }).sort((a, c) => a.centre[1] - c.centre[1]);
    M.place(b, p[0], { at: [f.x, 0.75, f.z], yaw: N, scale: 1.6, collide: true });
    const head = p.find((q) => q !== p[0] && q.tris > 300);
    if (head) M.place(b, head, { at: [f.x + 0.4, floorY(f.x + 0.4, f.z + 2.1), f.z + 2.1], rest: 'back', yaw: 0.3, scale: 1.6, collide: true });
    M.scatterChips(b, gothic, { at: [f.x + 0.2, 0, f.z + 1.7], radius: 1.2, count: 24, size: 0.06, seed: 12 });
    try { lib.decalZ(b, DECAL.ENGRAVED, 'cnave_plinth2', f.x, 0.4, f.z + 1.251, 1.0, 0.5, 1); } catch (e2) { /* */ }
  }
  // ---------------------------------------------------------------- the fallen colossus: base still on its plinth, the body down across the bowl's rim
  {
    const C = COLOSSUS, [px0, pz0, px1, pz1, ph] = C.plinth;
    plinth(px0, pz0, px1, pz1, ph, { tint: [0.85, 0.82, 0.76] });
    const big = lite('gothic_statue', 7000);
    const p = M.fracture(big, { planes: [{ p: [0, 0.52, 0], n: [0.2, 1, -0.15], jag: 0.05 }, { p: [0, 1.36, 0], n: [-0.1, 1, 0.25], jag: 0.035 }], seed: 21 }).sort((a, c) => a.centre[1] - c.centre[1]);
    M.place(b, p[0], { at: [C.x, ph, C.z], yaw: N, scale: C.scale, collide: true });
    const body = p.find((q) => q.centre[1] > 0.5 && q.centre[1] < 1.4 && q.tris > 2000), head = p.find((q) => q.centre[1] > 1.3 && q.tris > 500 && q !== body);
    if (body) M.place(b, body, { at: [1.5, floorY(1.5, -8.2) - 0.05, -8.2], rest: 'back', yaw: 2.35, scale: C.scale, sink: 0.12, collide: true });
    if (head) M.place(b, head, { at: [-1.6, floorY(-1.6, -12.3) - 0.04, -12.3], rest: 'left', yaw: -0.4, scale: C.scale, sink: 0.1, collide: true });
    for (const q of p) if (q !== p[0] && q !== body && q !== head && q.tris > 120) M.place(b, q, { at: [rr(R, -0.5, 3.5), 0, rr(R, -9, -5)].map((v, i) => (i === 1 ? floorY(1, -7) : v)), rest: 'cap', yaw: R() * TAU, scale: C.scale });
    M.scatterChips(b, big, { at: [2.6, 0, -6.4], radius: 3.2, count: 36, size: 0.12, seed: 13 });
    M.scatterChips(b, big, { at: [C.x, ph, C.z], radius: 1.2, count: 18, size: 0.07, seed: 14 });
    try { lib.decalZ(b, DECAL.ENGRAVED, 'cnave_plinth3', (px0 + px1) / 2, 0.6, pz1 + 0.061, 1.6, 0.8, 1); } catch (e2) { /* */ }
  }
  b.pop();
}
