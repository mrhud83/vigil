// world/nave/falls.js — what came down from the galleries (HEIGHTS): the gallery statues that went over the balustrade and smashed on
// the nave floor below their empty plinths, the west gallery's fallen bay (z -31..-25) lying in the west aisle under the hole it tore
// in the aisle ceiling, the stone that dropped from the mason's chain at z -44, and mid-size rubble (fist to boulder) where things broke.
import { GROUP } from '../kit.js';
import { MAT, DECAL } from '../defs.js';
import { rng, rr, gauss, hash, rebar, prism, PI, TAU } from './util.js';
import { floorY, grid } from './floor.js';
import { lite } from './mdl.js';

export const COLL = { x0: -17.0, x1: -9.9, z0: -31, z1: -25 };      // the west gallery's fallen bay (also the hole in the aisle ceiling)
// fallen gallery statues: plinth (sx * 9.15, z) on the gallery at y 11; 'to' = where the main piece came to rest on the nave floor
export const FALLS = [
  { sx: -1, z: -36, id: 'gothic_statue', to: [-5.2, -36.4], yaw: 1.9, seed: 1 },
  { sx: -1, z: -20, id: 'greek_slave', to: [-5.5, -18.8], yaw: 1.2, seed: 2 },
  { sx: -1, z: -12, id: 'gothic_statue', to: [-4.9, -12.0], yaw: 2.6, seed: 3 },
  { sx: -1, z: -3.5, id: 'greek_slave', to: [-5.3, -2.0], yaw: 1.7, seed: 4 },
  { sx: 1, z: -28, id: 'greek_slave', to: [6.0, -28.8], yaw: -1.4, seed: 5 },
  { sx: 1, z: -12, id: 'gothic_statue', to: [6.9, -14.3], yaw: -2.2, seed: 6 },
];

/** mid-size fragments (5–30 cm): angular lumps of concrete / travertine / marble, more and bigger near the centre */
export function lumps(b, R, cx, cz, r, n, o = {}) {
  const mats = o.mats || [MAT.CONCRETE_SPALLED, MAT.CONCRETE_ROUGH, MAT.TRAVERTINE];
  const yFn = o.yFn || floorY, smax = o.size ?? 0.28;
  b.lm(0);
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = r * Math.pow(R(), 0.7), x = cx + Math.cos(a) * d * (o.sx ?? 1), z = cz + Math.sin(a) * d * (o.sz ?? 1);
    if (o.avoid && o.avoid(x, z)) continue;
    const s = Math.max(0.05, smax * (1 - 0.75 * d / r) * rr(R, 0.3, 1));
    const m = mats[Math.floor(R() * mats.length)];
    b.mat(m).tint(rr(R, 0.78, 1.0), rr(R, 0.76, 0.95), rr(R, 0.72, 0.9));
    b.push().translate(x, yFn(x, z) + s * 0.22, z).rotY(R() * TAU).rotX(gauss(R) * 0.35).rotZ(gauss(R) * 0.35);
    if (R() < 0.45) b.box(-s * 0.5, -s * 0.25, -s * 0.35, s * 0.5, s * 0.25, s * 0.35, '-y');
    else prism(b, [[-s * 0.5, -s * 0.3], [s * 0.45, -s * 0.4], [s * 0.3, s * 0.35], [-s * 0.2, s * 0.45]], -s * 0.22, s * 0.22, { skip: '-y' });
    b.pop();
  }
}

export function buildFalls(b, lib) {
  const M = lib.models, dr = lib.dress, R = rng(31337);
  b.push().group(GROUP.OPAQUE).flags(0).tess(10);
  // ---------------------------------------------------------------- the gallery statues
  if (M) for (const f of FALLS) {
    const Rf = rng(500 + f.seed), src = lite(f.id, 2800), sc = f.id === 'gothic_statue' ? 1.28 : 1.25;
    let ps; try { ps = M.fracture(M.erode(src, { count: 4, size: 0.03, seed: f.seed }), { pieces: 5, seed: f.seed * 7 }); } catch (e) { ps = [src]; }
    ps.sort((a, c) => c.tris - a.tris);
    const dir = [-f.sx, 0.15 * gauss(Rf)];      // the fall carried the pieces away from the arcade, towards the nave's centre
    const [tx, tz] = f.to;
    ps.forEach((p, k) => {
      if (p.tris < 60) return;
      const d = k === 0 ? 0 : rr(Rf, 0.6, 2.2), sd = gauss(Rf) * 0.7;
      const x = tx + dir[0] * d + sd * 0.3, z = tz + dir[1] * d + sd;
      const rest = k === 0 ? (Rf() < 0.5 ? 'side' : 'back') : ['cap', 'front', 'left', 'side'][k % 4];
      M.place(b, p, { at: [x, floorY(x, z), z], rest, yaw: f.yaw + gauss(Rf) * 0.8, scale: sc, sink: 0.02, collide: k === 0 });
    });
    M.scatterChips(b, src, { at: [tx - f.sx * 0.6, floorY(tx, tz), tz], radius: 1.6, count: 22, size: 0.07, seed: f.seed + 40 });
    // the impact: a star of cracks, a broken slab, and pieces of the gallery balustrade it took with it
    try { lib.decalFloor(b, DECAL.PAINT, 'crack' + (1 + f.seed % 3), tx + f.sx * 0.5, floorY(tx + f.sx * 0.5, tz), tz, 1.6, 1.6, Rf() * TAU); } catch (e) { /* */ }
    b.mat(MAT.CONCRETE_SPALLED).tint(0.88).lm(0);
    for (let i = 0; i < 4; i++) {
      const x = tx + f.sx * rr(Rf, 0.2, 1.4), z = tz + gauss(Rf) * 1.1, L = rr(Rf, 0.25, 0.7);
      b.push().translate(x, floorY(x, z) + 0.07, z).rotY(Rf() * TAU).rotZ(gauss(Rf) * 0.1);
      b.box(-L / 2, -0.07, -0.07, L / 2, 0.07, 0.07, '-y'); b.pop();
    }
    lumps(b, Rf, tx, tz, 1.5, 14, { mats: [MAT.TRAVERTINE, MAT.CONCRETE_SPALLED, MAT.MARBLE_WHITE ?? MAT.TRAVERTINE], size: 0.2 });
  }

  // ---------------------------------------------------------------- the west gallery's fallen bay, in the west aisle
  {
    const { x0, x1, z0, z1 } = COLL, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    let pile = null;
    if (dr) {
      pile = dr.rubblePile(b, { x: -13.9, z: -28.0, y: 0, rx: 2.9, rz: 2.2, h: 1.05, seed: 77, density: 11, res: 0.2, slabs: 2, chunks: 12 });
      grid(b, -17.0, -31.4, -10.2, -24.6, 0.2, (x, z) => Math.max(0, pile.heightAt(x, z)), 'rubble');
    }
    const hy = (x, z) => (pile ? Math.max(0, pile.heightAt(x, z)) : 0);
    // slabs of the gallery floor (concrete 0.8 thick, travertine paving on top), broken and leaning on the pile
    const slabs = [[-15.2, -29.6, 2.4, 1.6, 0.4, 0.35, -0.1], [-12.0, -26.4, 2.0, 1.4, -0.8, -0.25, 0.3], [-16.0, -26.4, 1.6, 1.1, 1.2, 0.2, -0.35]];
    for (const [x, z, w, l, rot, ax, az] of slabs) {
      const y = hy(x, z) + 0.2;
      b.push().translate(x, y, z).rotY(rot).rotX(ax).rotZ(az);
      b.mat(MAT.CONCRETE_BOARD).tint(0.8).lm(0);
      prism(b, [[-w / 2, -l / 2], [w / 2 - 0.2, -l / 2], [w / 2, l / 2 - 0.4], [w / 2 - 0.5, l / 2], [-w / 2 + 0.1, l / 2]], -0.55, 0, { skip: '' });
      b.mat(MAT.TRAVERTINE).tint(0.88, 0.85, 0.78);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { if (hash(i, j, x) < 0.25) continue; b.box(-w / 2 + i * w / 3 + 0.01, 0, -l / 2 + j * l / 2 + 0.01, -w / 2 + (i + 1) * w / 3 - 0.01, 0.05, -l / 2 + (j + 1) * l / 2 - 0.01); }
      b.mat(MAT.RUST_STEEL); for (let k = 0; k < 6; k++) rebar(b, R, [w / 2 - 0.1, -0.3, -l / 2 + k * l / 6], [1, rr(R, -0.4, 0.3), rr(R, -0.3, 0.3)], rr(R, 0.3, 0.9), 0.009);
      b.pop();
      b.collide(x - w * 0.35, 0, z - l * 0.35, x + w * 0.35, y + 0.5, z + l * 0.35);
    }
    // the cell under it: walls snapped off low, its grille crushed flat
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.88, 0.86, 0.82).lm(0);
    for (const z of [-30.45, -25.55]) {
      for (let x = -17.0; x < -13.0 - 0.01; x += 0.5) { const h = 0.5 + 1.2 * hash(x * 3, z, 5); b.box(x, -0.05, z - 0.11, Math.min(x + 0.5, -13.0), h, z + 0.11, '-y'); }
      b.collide(-17.0, 0, z - 0.11, -13.0, 1.1, z + 0.11);
    }
    b.mat(MAT.BRONZE).tint(0.55, 0.58, 0.48);
    b.push().translate(-12.6, hy(-12.6, -27.0) + 0.05, -27.0).rotY(0.3).rotZ(0.12);
    b.box(-0.02, 0, -1.1, 0.02, 0.05, 1.1); b.box(1.7, 0, -1.1, 1.74, 0.05, 1.1);
    for (let t = -1.05; t < 1.1; t += 0.14) b.box(0, 0.01, t - 0.012, 1.72, 0.035, t + 0.012);
    b.pop();
    lumps(b, R, cx, cz, 4.0, 90, { yFn: hy, size: 0.32 });
    // dust and plaster at the foot of the fall
    if (dr) dr.scatterDebris(b, { x0: -17, z0: -33, x1: -10.2, z1: -23, yFn: (x, z) => hy(x, z) + 0.002, density: 3, seed: 78, kinds: { plaster: 3, brick: 0.5, tileShard: 0.5, splinter: 0.4 } });
  }

  // ---------------------------------------------------------------- under the mason's chain (8.36, -44): the stone that fell first
  {
    const x = 8.3, z = -44.1, y = floorY(x, z);
    b.mat(MAT.TRAVERTINE).tint(0.95, 0.92, 0.85).lm(0);
    // split in two along a bed, the halves fallen apart
    b.push().translate(x - 0.25, y, z + 0.1).rotY(0.5).rotZ(-0.12); b.box(-0.45, 0, -0.3, 0.0, 0.62, 0.3, '-y'); b.pop();
    b.push().translate(x + 0.35, y, z - 0.15).rotY(0.62).rotZ(0.25); b.box(0.0, 0, -0.3, 0.42, 0.58, 0.3, '-y'); b.pop();
    // the lewis (three iron leaves and a pin) torn out of it, a snapped link
    b.mat(MAT.RUST_STEEL).tint(0.8);
    b.push().translate(x + 0.9, y + 0.02, z + 0.5).rotY(1.2); b.box(-0.03, 0, -0.1, 0.03, 0.04, 0.1); b.box(0.05, 0, -0.1, 0.1, 0.04, 0.1); b.cyl(0.02, 0.04, 0, 0.02, 0.18, { segs: 6 }); b.pop();
    b.tube([[x - 0.9, y + 0.02, z - 0.5], [x - 0.8, y + 0.05, z - 0.45], [x - 0.72, y + 0.02, z - 0.55]], 0.016, { segs: 5 });
    b.collide(x - 0.75, 0, z - 0.5, x + 0.8, 0.62, z + 0.5);
    // the cracked paving under it and a smashed trestle
    try { lib.decalFloor(b, DECAL.PAINT, 'crack2', x, y, z, 1.8, 1.8, 0.4); } catch (e) { /* */ }
    if (dr) { dr.clutter(b, 'plank', { x: x - 1.0, y: 0.02, z: z + 0.9, rot: 0.9, seed: 3, l: 1.6 }); dr.clutter(b, 'trestle', { x: x + 1.0, z: z + 1.3, rot: 2.1, seed: 4, state: 'toppled' }); }
    if (M) M.scatterChips(b, lite('marble_bust_01', 1500), { at: [x, y, z], radius: 1.3, count: 30, size: 0.06, seed: 9, mat: MAT.TRAVERTINE, tint: [0.95, 0.92, 0.85] });
    lumps(b, R, x, z, 1.4, 18, { mats: [MAT.TRAVERTINE], size: 0.18 });
  }
  b.pop();
}
