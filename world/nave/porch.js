// world/nave/porch.js — the porch terrace on its plinth (x -10.5..10.5, z -66..-57.5), parapet, ruined steps down to the park,
// broken lamp standards, the terrace tree whose leaves throw shadow through the portal, and the grass apron around the building (z < 0).
import { GROUP, FLAG } from '../kit.js';
import { MAT } from '../defs.js';
import { P } from '../plan.js';
import { rng, rr, gauss, clamp, lerp, ss, fbm, prism, splitPoly, polyArea, centroid, shrink, tiltedPiece, rebar, hash, PI, TAU } from './util.js';
import { prismX, FT, TOP } from './shell.js';
import { grid } from './floor.js';
import { lite } from './mdl.js';

export const PORCH = P.PORCH;
export const STEPS = { x0: -3.5, x1: 3.5, n: 12, rise: 0.2, run: 0.42 };
export const TREE = { x: 3.4, z: -63.4, h: 9.5 };
const ZS = PORCH.z0;   // -66: outer edge of the terrace
const stepBottomZ = ZS - STEPS.n * STEPS.run;
export function terrainY(x, z) {
  const ax = Math.abs(x);
  let y = P.APRON_Y + (fbm(x * 0.15, z * 0.15, 3) - 0.5) * 0.25;
  const d = ss(-66, -71.5, z) * (1 - ss(11, 21, ax));
  y -= 1.28 * d;
  y += 0.25 * ss(-72, -82, z) * (1 - ss(11, 21, ax));
  // near the walls: a shallow drip trench and the foundation course
  return y;
}
const treeRoot = (x, z) => { const d = Math.hypot(x - TREE.x, z - TREE.z); return 0.16 * Math.exp(-d * d / 2.2) + 0.05 * Math.exp(-d / 2.8) * (0.5 + fbm(x * 2, z * 2, 9)); };

export function buildPorch(b, lib) {
  const R = rng(5150);
  b.push().group(GROUP.OPAQUE).flags(0).tess(3);
  // ---- plinth: structural mass, coping band, the front face in board-marked concrete with a projecting base
  b.mat(MAT.CONCRETE_ROUGH).tint(0.75).lm(2);
  b.box(PORCH.x0, -2.8, ZS, PORCH.x1, FT, P.FRONT.z0, '-y+z');
  b.mat(MAT.CONCRETE_BOARD).tint(0.92, 0.9, 0.86).lm(5);
  b.box(PORCH.x0, -2.8, ZS - 0.3, STEPS.x0 - 0.6, -0.28, ZS, '-y+z');
  b.box(STEPS.x1 + 0.6, -2.8, ZS - 0.3, PORCH.x1, -0.28, ZS, '-y+z');
  b.mat(MAT.TRAVERTINE).tint(0.85, 0.82, 0.75).lm(5);
  b.box(PORCH.x0, -0.28, ZS - 0.38, STEPS.x0 - 0.6, FT + 0.01, ZS + 0.25, '-y');
  b.box(STEPS.x1 + 0.6, -0.28, ZS - 0.38, PORCH.x1, FT + 0.01, ZS + 0.25, '-y');
  paving(b, R);
  parapet(b, R, lib);
  steps(b, R, lib);
  lamps(b, R, lib);
  terrain(b, R, lib);
  b.pop();
}

// ---------------------------------------------------------------- terrace paving: 1.4 x 1.2 travertine slabs, soil joints, heaved round the tree
function paving(b, R) {
  const x0 = PORCH.x0, x1 = PORCH.x1, z0 = ZS + 0.25, z1 = P.FRONT.z0;
  for (let x = x0; x < x1 - 1e-6; x += 1.4) for (let z = z0; z < z1 - 1e-6; z += 1.2) {
    const xa = x + 0.012, xb = Math.min(x + 1.4, x1) - 0.012, za = z + 0.012, zb = Math.min(z + 1.2, z1) - 0.012, cx = (xa + xb) / 2, cz = (za + zb) / 2;
    if (Math.hypot(cx - TREE.x, cz - TREE.z) < 0.9) continue;          // the tree's pit
    const hv = treeRoot(cx, cz), h = hash(Math.round(cx * 10), Math.round(cz * 10), 61);
    if (h < 0.1 + hv * 0.8) continue;                                     // missing: soil + weeds
    const e = 0.3, gx = (treeRoot(cx + e, cz) - treeRoot(cx - e, cz)) / (2 * e) * 1.5 + gauss(R) * 0.01, gz = (treeRoot(cx, cz + e) - treeRoot(cx, cz - e)) / (2 * e) * 1.5 + gauss(R) * 0.01;
    b.mat(MAT.TRAVERTINE).tint(0.86 + 0.14 * R(), 0.83 + 0.1 * R(), 0.72 + 0.08 * R()).lm(9);
    let pieces = [[[xa, za], [xb, za], [xb, zb], [xa, zb]]];
    if (h > 0.75 || hv > 0.06) { const c = [cx + gauss(R) * 0.2, cz + gauss(R) * 0.2], a = R() * PI; const [l, r] = splitPoly(pieces[0], c, [Math.cos(a), Math.sin(a)]); pieces = [l, r].filter(Boolean).map((p) => shrink(p, 0.006)); }
    for (const pc of pieces) tiltedPiece(b, pc, hv + gauss(R) * 0.004, hv + 0.16, -Math.atan(gz + gauss(R) * 0.01), Math.atan(gx + gauss(R) * 0.01), { skip: '-y' });
  }
  // soil in the joints and missing slabs (one sheet just below the slab tops)
  b.mat(MAT.SOIL).tint(0.9, 0.85, 0.75).lm(6);
  b.box(x0, FT - 0.04, z0, x1, -0.035, z1, '-y');
  // walkable: the terrace (+ a height grid over the heaved slabs)
  b.floor(x0 + 0.05, ZS + 0.05, x1 - 0.05, P.FRONT.z0 + 0.02, 0, { surf: 'stone' });
  grid(b, TREE.x - 3, TREE.z - 2.5, Math.min(TREE.x + 3, x1 - 0.1), Math.min(TREE.z + 4, P.FRONT.z0), 0.25, (x, z) => treeRoot(x, z), 'stone');
  b.collide(TREE.x - 0.35, 0, TREE.z - 0.35, TREE.x + 0.35, 6, TREE.z + 0.35);
}

// ---------------------------------------------------------------- parapet on the south edge, broken; lion heads on the step pedestals facing the doors
function parapet(b, R, lib) {
  const z0 = ZS, z1 = ZS + 0.55;
  const runs = [[PORCH.x0, STEPS.x0 - 0.6], [STEPS.x1 + 0.6, PORCH.x1]];
  for (const [xa, xb] of runs) {
    for (let x = xa; x < xb - 1e-6; x += 1.5) {
      const a = x, c = Math.min(x + 1.5, xb), hsh = hash(Math.round(x * 10), 3, 71);
      if (hsh < 0.16) {   // a section knocked out: stubs and rebar
        b.mat(MAT.CONCRETE_SPALLED).tint(0.85).lm(0);
        b.box(a, 0, z0, c, rr(R, 0.15, 0.35), z1);
        for (let k = 0; k < 4; k++) rebar(b, R, [rr(R, a, c), 0.25, rr(R, z0 + 0.1, z1 - 0.1)], [rr(R, -0.3, 0.3), 1, rr(R, -0.6, 0.1)], rr(R, 0.3, 0.7), 0.008, MAT.RUST_STEEL);
        continue;
      }
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.88).lm(7);
      b.box(a, -0.02, z0, c, 0.95, z1, '-y');
      if (hsh > 0.85) continue;   // coping gone
      b.mat(MAT.TRAVERTINE).tint(0.9, 0.87, 0.8);
      b.push().translate((a + c) / 2, 0.95, (z0 + z1) / 2).rotY(gauss(R) * 0.01).rotZ(gauss(R) * 0.01);
      b.box(-(c - a) / 2 + 0.004, 0, -0.36, (c - a) / 2 - 0.004, 0.12, 0.36); b.pop();
    }
    b.collide(xa, 0, z0, xb, 1.1, z1);
  }
  // pedestals either side of the steps, each with a colossal lion head turned to face the doors (north)
  for (const s of [-1, 1]) {
    const x = s * (STEPS.x1 + 0.3);
    b.mat(MAT.TRAVERTINE).tint(0.88, 0.85, 0.78).lm(8);
    b.box(x - 0.55, -0.02, z0 - 0.15, x + 0.55, 1.2, z0 + 0.95, '-y');
    b.box(x - 0.62, 1.2, z0 - 0.22, x + 0.62, 1.32, z0 + 1.02);
    b.collide(x - 0.62, 0, z0 - 0.22, x + 0.62, 1.32, z0 + 1.02);
    const M = lib.models;
    if (M) {
      if (s < 0) M.place(b, lite('lion_head', 5000), { at: [x, 1.32, z0 + 0.4], yaw: 0.08, height: 1.25, collide: false });
      else {   // the east lion has been knocked off: it lies on the terrace, face down, chips round it
        const pcs = M.fracture(lite('lion_head', 5000), { planes: [{ p: [0, 0.1, 0], n: [0.1, 1, 0.2], jag: 0.012 }], seed: 3 }).sort((p, q) => p.centre[1] - q.centre[1]);
        M.place(b, pcs[0], { at: [x, 1.32, z0 + 0.4], yaw: 0.05, scale: 1.25 / 0.44 });
        if (pcs[1]) M.place(b, pcs[1], { at: [x - 1.2, 0, z0 + 2.1], rest: 'front', yaw: 2.4, scale: 1.25 / 0.44, collide: true });
        M.scatterChips(b, lite('lion_head', 5000), { at: [x - 1.0, 0, z0 + 1.8], radius: 1.2, count: 30, size: 0.06, seed: 5 });
      }
    }
  }
}

// ---------------------------------------------------------------- the ruined steps down to the park
function steps(b, R, lib) {
  const S = STEPS, w = S.x1 - S.x0;
  for (let i = 0; i < S.n; i++) {
    const yT = -S.rise * (i + 1) + S.rise, za = ZS - S.run * (i + 1), zb = ZS - S.run * i;
    // the step body down to the ground
    const ground = Math.min(terrainY(0, za), yT - 0.3) - 0.3;
    b.mat(MAT.CONCRETE_ROUGH).tint(0.78).lm(4);
    b.box(S.x0, ground, za, S.x1, yT - S.rise - 0.06 + S.rise, zb, '');
    // tread slabs: 3 per step, some missing, some sunk or cracked
    for (let k = 0; k < 3; k++) {
      const xa = S.x0 + w * k / 3 + 0.01, xb = S.x0 + w * (k + 1) / 3 - 0.01, h = hash(i, k, 81);
      if (h < 0.12 && i > 1) continue;
      b.mat(MAT.TRAVERTINE).tint(0.85 + 0.12 * R(), 0.82 + 0.1 * R(), 0.72).lm(8);
      const sink = h > 0.85 ? rr(R, 0.03, 0.09) : 0;
      tiltedPiece(b, [[xa, za - 0.03], [xb, za - 0.03], [xb, zb - 0.01], [xa, zb - 0.01]], yT + 0.0 - sink, 0.1, gauss(R) * 0.02 + (sink ? 0.06 : 0), gauss(R) * 0.02, { skip: '-y' });
    }
  }
  // cheek walls following the slope
  for (const s of [-1, 1]) {
    const xa = s < 0 ? S.x0 - 0.6 : S.x1, xb = s < 0 ? S.x0 : S.x1 + 0.6;
    b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(6);
    prismX(b, [[ZS + 0.3, -2.8], [ZS + 0.3, 0.55], [stepBottomZ + 0.6, -S.rise * S.n + 0.55], [stepBottomZ, -S.rise * S.n + 0.3], [stepBottomZ, -2.8]], xa, xb);
    b.collide(xa, -2.6, stepBottomZ, xb, 0.6, ZS + 0.3);
  }
  // walkable: the flight as one ramp + a lawn below it
  b.ramp(S.x0 + 0.05, stepBottomZ, S.x1 - 0.05, ZS + 0.05, -S.rise * (S.n - 1), 0, 'z', { surf: 'stone' });
  const gx0 = -7, gx1 = 7, gz0 = -78, gz1 = stepBottomZ + 0.05;
  b.floor(gx0, gz0, gx1, gz1, -2.7, { surf: 'grass' });
  grid(b, gx0, gz0, gx1, gz1, 0.5, (x, z) => terrainY(x, z), 'grass');
}

// ---------------------------------------------------------------- lamp standards: bronze posts with lantern heads; one snapped across the terrace
function lamps(b, R, lib) {
  const M = lib.models, posts = [[-9.3, -65.2, 'stand'], [-4.5, -64.6, 'lean'], [4.5, -64.6, 'headless'], [9.3, -65.2, 'fallen']];
  for (const [x, z, st] of posts) {
    b.push();
    b.mat(MAT.TRAVERTINE).tint(0.8).lm(0);
    b.box(x - 0.32, -0.02, z - 0.32, x + 0.32, 0.45, z + 0.32, '-y');
    b.collide(x - 0.32, 0, z - 0.32, x + 0.32, 0.45, z + 0.32);
    b.mat(MAT.BRONZE).tint(0.7, 0.72, 0.6);
    if (st === 'fallen') {
      // stump with torn bronze, the shaft lying north-west across the paving, its lantern burst open
      b.cyl(x, 0.45, z, 0.09, 0.4, { segs: 10 });
      const a = 2.2, L = 4.2;
      b.push().translate(x, 0.12, z).rotY(a).rotZ(-PI / 2 + 0.03); b.cyl(0, 0.3, 0, 0.085, L, { segs: 10, r2: 0.06 }); b.pop();
      const ex = x + Math.cos(a) * (L + 0.3), ez = z - Math.sin(a) * (L + 0.3);
      if (M) M.place(b, lite('lantern_chandelier_01', 900), { at: [ex, 0, ez], rest: 'side', yaw: 0.7, height: 0.85 });
      b.collide(Math.min(x, ex) - 0.1, 0, Math.min(z, ez) - 0.1, Math.max(x, ex) + 0.1, 0.3, Math.max(z, ez) + 0.1);
    } else {
      const lean = st === 'lean' ? 0.12 : 0;
      b.push().translate(x, 0.45, z).rotZ(lean).rotX(lean * 0.5);
      b.cyl(0, 0, 0, 0.1, 0.25, { segs: 10 }); b.cyl(0, 0.25, 0, 0.085, 3.4, { segs: 10, r2: 0.06 });
      b.cyl(0, 3.65, 0, 0.12, 0.08, { segs: 10 });
      if (st !== 'headless' && M) { b.pop(); const hx = x + Math.sin(lean) * -3.75, hz = z; M.place(b, lite('lantern_chandelier_01', 900), { at: [x - 3.75 * Math.sin(lean), 0.45 + 3.73 * Math.cos(lean), z + 3.75 * Math.sin(lean * 0.5)], yaw: 0.3 + x, height: 0.85, roll: lean }); b.push(); }
      else { b.translate(0, 3.73, 0); for (let k = 0; k < 4; k++) { b.push().rotY(k * PI / 2 + 0.3).rotZ(0.5 + 0.3 * R()); b.box(-0.01, 0, -0.008, 0.01, 0.3, 0.008); b.pop(); } }
      b.pop();
      b.collide(x - 0.12, 0, z - 0.12, x + 0.12, 4, z + 0.12);
    }
    b.pop();
  }
}

// ---------------------------------------------------------------- the grass apron (y -1.2) around the building, z < 0, falling away in front of the porch
function terrain(b, R, lib) {
  b.push().mat(MAT.GROUND_EXT).tint(1, 1, 1).flags(FLAG.VLIT).tess(3).lm(0);
  const AW = P.AREAWAY, E = 33;
  const strips = [
    [-E, -82, -18.5, 0], [18.5, -82, E, AW.z0 - 1.0], [-18.5, -82, 18.5, -66],
  ];
  for (const [x0, z0, x1, z1] of strips) b.field(x0, z0, x1, z1, Math.max(2, Math.round((x1 - x0) / 1.1)), Math.max(2, Math.round((z1 - z0) / 1.1)), terrainY);
  b.pop();
}
