// world/choir/colossus.js — the colossus in the apse: the veiled, chain-crowned figure (scan `gothic_statue`, its draped base cut away)
// at ×10 on a stepped black-marble plinth 8 m high. The die is cracked through and has lost a corner; the figure is split by a crack
// from the shoulder down and has lost its forearm with the book, which lies shattered on the choir floor in front. HOLE_SECRET opens
// in the back steps, half covered by a fallen slab. The lantern's last blade of sun lands on the crown.
import { MAT } from '../defs.js';
import { rng, FLAG, GROUP } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';
import { C, halfDecagon } from './shell.js';

export const COL = { S: 10, CUT: 0.2, OX: -1.3, OZ: 39.8, PT: 8.2, STEP: 0.4, NSTEP: 4, DIE: [-4.3, 35.0, 4.3, 43.0] };

// polygon of step k: rectangle clipped by the apse half-decagon (apothem shrinking with k)
function stepPoly(k) {
  const w = 6.3 - 0.5 * k, z0 = 32.6 + 0.6 * k, z1 = 45 - 0.5 * k, apo = 7.2 - 0.45 * k;
  let p = [[-w, z0], [w, z0], [w, z1], [-w, z1]];
  for (let s = 0; s < 5; s++) { const a = (C.ANG[s] + C.ANG[s + 1]) / 2, nx = Math.cos(a), nz = Math.sin(a); p = G.clipPoly(p, nx, nz, nx * C.AC[0] + nz * C.AC[1] + apo); }
  return p;
}

export function buildColossus(b, lib, S) {
  const M = lib.models, R = rng(31337), hs = P.HOLE_SECRET, hole = [hs.x0 - 0.1, hs.z0 - 0.1, hs.x1 + 0.1, 47.2];
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  S.plinthRect = [-6.4, 32.5, 6.4, 45.2];
  // ---- the stepped base: black marble, with the hole cut out of the back
  for (let k = 0; k < COL.NSTEP; k++) {
    const y0 = k === 0 ? -0.08 : k * COL.STEP - 0.02, y1 = (k + 1) * COL.STEP, poly = stepPoly(k);
    b.mat(MAT.MARBLE_BLACK).tint(1.7 - k * 0.05, 1.65, 1.6).lm(12);
    for (const piece of G.polyMinusRect(poly, hole)) {
      G.prism(b, piece, y0, y1);
      G.floorPolyHoles(b, piece, y1, [], { inset: 0.04, dz: 0.25 });
    }
    // bronze nosing strip along the front edge of each step
    const front = poly.reduce((m, p) => Math.min(m, p[1]), 1e9), wx = poly.reduce((m, p) => Math.max(m, p[0]), -1e9);
    b.mat(MAT.BRONZE).tint(0.9, 0.85, 0.7).lm(0);
    b.box(-wx + 0.3, y1 - 0.06, front - 0.015, wx - 0.3, y1 + 0.004, front + 0.05);
  }
  // ---- the die: cracked through on a diagonal, the front-left corner broken off
  const [dx0, dz0, dx1, dz1] = COL.DIE, y0 = COL.NSTEP * COL.STEP - 0.02, PT = COL.PT;
  let die = [[dx0, dz0], [dx1, dz0], [dx1, dz1], [dx0, dz1]];
  // corner break plane: removes the front-left corner (x < -2.2 and z < 37.2 region, slanted)
  const cutN = [-0.62, -0.78], cutD = cutN[0] * -2.6 + cutN[1] * 36.4;
  const dieMain = G.clipPoly(die, -cutN[0], -cutN[1], -cutD);   // keep the part behind the cut
  // crack: a vertical plane through the die from front to back, the east half settled 3 cm and leaning
  const crN = [0.96, -0.28], crD = crN[0] * 0.8 + crN[1] * 39;
  const west = G.clipPoly(dieMain, crN[0], crN[1], crD - 0.025), east = G.clipPoly(dieMain, -crN[0], -crN[1], -crD - 0.025);
  b.mat(MAT.MARBLE_BLACK).tint(1.45, 1.42, 1.4).lm(10);
  G.prism(b, west, y0, PT);
  b.push().translate(2.5, y0, 39).rotZ(-0.006).rotX(0.004).translate(-2.5, -y0 - 0.03, -39);
  G.prism(b, east, y0, PT - 0.0);
  b.pop();
  b.collide(dx0, y0, dz0, dx1, PT, dz1);
  // the broken corner: a lump on the steps in front, its fracture faces rough
  {
    const corner = G.clipPoly(die, cutN[0], cutN[1], cutD);
    b.push().translate(-4.6, 0.82, 33.4).rotY(0.5).rotZ(-1.25).rotX(0.2);
    const cx = corner.reduce((s, p) => s + p[0], 0) / corner.length, cz = corner.reduce((s, p) => s + p[1], 0) / corner.length;
    b.mat(MAT.MARBLE_BLACK).tint(1.45, 1.42, 1.4).lm(0);
    G.prism(b, corner.map(([x, z]) => [x - cx, z - cz]), -1.3, 1.3);
    b.pop();
    b.collide(-6.8, 0, 31.4, -2.8, 1.9, 35.4);
    // rough cap on the die where the corner left
    b.mat(MAT.CONCRETE_SPALLED).tint(0.32, 0.3, 0.3).lm(8);
  }
  // cornice: a bronze band round the top and a black overhang
  b.mat(MAT.BRONZE).tint(0.85, 0.8, 0.65).lm(0);
  b.box(dx0 - 0.06, PT - 0.75, dz0 - 0.06, dx1 + 0.06, PT - 0.55, dz1 + 0.06);
  b.mat(MAT.MARBLE_BLACK).tint(1.5, 1.45, 1.4).lm(8);
  b.box(dx0 - 0.25, PT - 0.05, dz0 - 0.25, dx1 + 0.25, PT + 0.25, dz1 + 0.25);
  S.dieTop = PT + 0.25;

  // ---- the figure
  const s = COL.S, base = PT + 0.25 - COL.CUT * s;
  const cutBase = M.fracture('gothic_statue', { planes: [{ p: [0, COL.CUT, 0], n: [0, 1, 0], jag: 0.004 }], minPiece: 0.01 });
  const fig = cutBase.filter((p) => p.centre[1] > COL.CUT).sort((a, c) => c.tris - a.tris)[0];
  // the forearm with the book breaks away forward
  const armCut = M.fracture(fig, { planes: [{ p: [0.06, 1.0, 0.56], n: [0.2, 0.15, 1], jag: 0.02 }], minPiece: 0.002 });
  armCut.sort((a, c) => c.tris - a.tris);
  const body = armCut[0], arm = armCut.filter((p) => p !== body && p.centre[2] > 0.45).sort((a, c) => c.tris - a.tris)[0];
  // a crack from the shoulder down: the two halves stay, one settled a little
  const halves = M.fracture(body, { planes: [{ p: [0.04, 1.0, 0.3], n: [1, 0.18, 0.2], jag: 0.012, freq: 9 }], minPiece: 0.003 }).sort((a, c) => c.tris - a.tris);
  const at = [COL.OX, base, COL.OZ];
  const cap = { capMat: MAT.CONCRETE_ROUGH, capTint: [0.34, 0.32, 0.3], tint: [1.7, 1.62, 1.52] };
  M.place(b, halves[0], { at, yaw: Math.PI, scale: s, ...cap });
  if (halves[1]) M.place(b, halves[1], { at: [at[0] - 0.05, at[1] - 0.04, at[2] + 0.03], yaw: Math.PI, roll: 0.004, scale: s, ...cap });
  for (const p of halves.slice(2)) if (p.tris > 40) M.place(b, p, { at, yaw: Math.PI, scale: s, ...cap });
  S.figureBounds = [at[0] - 4, base, at[2] - 7, at[0] + 4, base + 15.5, at[2] + 3];

  // ---- the arm, shattered on the choir floor in front of the plinth
  if (arm) {
    const shards = M.fracture(arm, { seed: 12, pieces: 6, minPiece: 0.01 }).sort((a, c) => c.tris - a.tris);
    const spots = [[-1.9, 31.3, 0.4, 'cap', 0], [-4.1, 30.9, 2.1, 'side', 0], [-2.9, 28.4, 4.0, 'front', -0.4], [-0.2, 30.6, 1.0, 'cap', 0], [0.6, 28.8, 5.2, 'back', -0.4], [-4.6, 32.2, 2.8, 'left', 0]];
    shards.forEach((p, i) => {
      const sp = spots[i % spots.length], r = M.place(b, p, { at: [sp[0], sp[4], sp[1]], yaw: sp[2], rest: sp[3], scale: s * (i === 0 ? 1 : 1), sink: 0.05, collide: true, ...cap });
      S.shards = S.shards || []; S.shards.push(r.bounds);
    });
    M.scatterChips(b, arm, { at: [-2.2, 0, 31.2], radius: 3.6, count: 150, size: 0.32, seed: 5, mat: MAT.CONCRETE_ROUGH, tint: [0.42, 0.42, 0.36] });
    M.scatterChips(b, arm, { at: [-2.0, 0, 31.4], radius: 2.4, count: 220, size: 0.1, seed: 6, mat: MAT.CONCRETE_ROUGH, tint: [0.45, 0.45, 0.4] });
  }
  b.pop();
}
