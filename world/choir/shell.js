// world/choir/shell.js — the architecture of the CHOIR zone: floor slab, walls, piers, arcades, galleries, vaults, roofs,
// the lantern tower and the two stair turrets. Everything is a closed solid. East half is built and mirrored where symmetric.
import { MAT } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';

const { D2R, arch, range, frame, profileSolid, quadPrism, prism, rectMinus, polar } = G;

// ---- key dimensions -------------------------------------------------------------------------------------------------
export const C = {
  AC: [0, 38],                 // apse centre
  COL_R: 9,                    // apse column centres
  ANG: [0, 36, 72, 108, 144, 180].map((a) => a * D2R),
  WALL_RIN: 17,                // ambulatory outer wall: inner vertex radius (vertex at angle 0 = (17, 38))
  WALL_T: 1.5,
  GAL_Y: 11, GAL_SLAB: 10.2, GAL_ROOF: 20.2, GAL_TOP: 21,
  BEAM_Y0: 8.5, PARAPET_Y1: 12.1, UPPER_Y0: 19, SLOT_Y0: 21.1, SLOT_Y1: 23.9, WALL_TOP: 31.5,
  CHOIR_PIERS_Z: [23.5, 30.75],
  T_SPRING: 20, T_CROWN: 26, T_WALL_TOP: 27.4, T_RIDGE: 29.5,
  V_SPRING: 24, V_CROWN: 30, ROOF_RIDGE: 33.5, ROOF_EAVE: 31.5, ROOF_W: 10.37,
  LAN_SILL_S: 30.3, LAN_SILL_N: 34.2, LAN_SILL_EW: 31.0, LAN_HEAD: 42, LAN_CEIL: 44.5, LAN_TOP: 46,
  BREACH_V: [-6, 23.5, 3.5, 32.5],   // fallen bay of the choir vault (x0, z0, x1, z1)
  BREACH_L: [-5.6, 8.2, 0.8, 14.2],  // hole in the lantern roof
  POOL: [-5, 20.6, 5, 29.6], POOL_IN: [-4.3, 21.3, 4.3, 28.9], POOL_Y: -0.4, POOL_STEP: -0.2, WATER_Y: -0.13,
  TURRET: [18.5, 18.5, 24.5, 24.5],
  APSE_BREACH: { seg: 2, rows: [2, 8] },
  NICHE_W: 1.6, NICHE_H: 5.4, NICHE_D: 3.0,
};
const cos18 = Math.cos(18 * D2R);
C.WALL_APO_IN = C.WALL_RIN * cos18;                     // 16.168
C.WALL_APO_OUT = C.WALL_APO_IN + C.WALL_T;              // 17.668
C.WALL_ROUT = C.WALL_APO_OUT / cos18;                   // 18.577
C.COL_APO = C.COL_R * cos18;                            // 8.56 chord line of the apse arcade
C.APSE_APO_IN = C.COL_APO - 1;                          // 7.56 inner face of the apse arcade walls
C.APSE_APO_OUT = C.COL_APO + 1;                         // 9.56
// polygon vertex helpers (half-decagon around the apse centre)
export const apV = (r, a) => polar(C.AC[0], C.AC[1], r, a);
export const halfDecagon = (apothem) => { const r = apothem / cos18; return C.ANG.map((a) => apV(r, a)); };

const vaultLo = (x) => arch(x, 7.95, C.V_SPRING, C.V_CROWN - C.V_SPRING);
const roofHi = (x) => C.ROOF_RIDGE - 2 * Math.abs(x) / C.ROOF_W;
const tVaultLo = (z) => arch(z - 8.875, 8.125, C.T_SPRING, C.T_CROWN - C.T_SPRING);
const tRoofHi = (z) => C.T_RIDGE - 2.5 * Math.abs(z - 8.875) / 9.625;
export const shapes = { vaultLo, roofHi, tVaultLo, tRoofHi };

// wall in a plane: rect [u0,v0,u1,v1] minus openings [[u0,v0,u1,v1],...] → boxes; axis 'x' (u = x, depth along z) or 'z' (u = z, depth along x)
function wallPlane(b, axis, d0, d1, rect, holes = []) {
  for (const [u0, v0, u1, v1] of rectMinus(rect, holes)) {
    if (axis === 'x') b.box(u0, v0, d0, u1, v1, d1); else b.box(d0, v0, u0, d1, v1, u1);
  }
}

export function buildShell(b, lib, S) {
  const R = rng(4242);
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);

  // ===================================================================================== FLOOR SLAB (y -0.6 .. -0.08)
  // the pavement (tiles, 0.08 thick) is laid on top by pave.js; holes: HOLE_STAIR, GRATE, HOLE_SECRET; the pool is sunk
  const SLAB_TOP = -0.08;
  b.mat(MAT.RUBBLE).tint(0.55, 0.52, 0.5).lm(6);
  const holesT = [[P.GRATE.x0, P.GRATE.z0, P.GRATE.x1, P.GRATE.z1], [P.HOLE_STAIR.x0, P.HOLE_STAIR.z0, P.HOLE_STAIR.x1, P.HOLE_STAIR.z1]];
  for (const r of rectMinus([-34.05, 0, 34.05, 17.05], holesT)) b.box(r[0], P.UNDER, r[1], r[2], SLAB_TOP, r[3]);
  for (const r of rectMinus([-17.05, 17.05, 17.05, 38], [C.POOL])) b.box(r[0], P.UNDER, r[1], r[2], SLAB_TOP, r[3]);
  // the pool: green-black basin stone, one step down then the bottom
  b.mat(MAT.BASIN_STONE).tint(0.9, 0.95, 0.9).lm(10);
  for (const r of rectMinus(C.POOL, [C.POOL_IN])) b.box(r[0], P.UNDER, r[1], r[2], C.POOL_STEP, r[3]);
  b.box(C.POOL_IN[0], P.UNDER, C.POOL_IN[1], C.POOL_IN[2], C.POOL_Y, C.POOL_IN[3]);
  // apse half-decagon (minus the secret hole)
  b.mat(MAT.RUBBLE).tint(0.55, 0.52, 0.5).lm(6);
  const apseFloor = [[17.05, 38], ...halfDecagon(17.05 * cos18).slice(1, 5), [-17.05, 38]];
  const hs = P.HOLE_SECRET;
  for (const piece of G.polyMinusRect(apseFloor, [hs.x0, hs.z0, hs.x1, hs.z1])) prism(b, piece, P.UNDER, SLAB_TOP);

  // ===================================================================================== WALKABLE FLOOR (y 0)
  // crossing + transept band: the nave side (z = 0) is open for |x| < 17
  const stair = P.HOLE_STAIR;
  for (const r of rectMinus([-16.95, 0, 16.95, 17.2], [C.POOL])) b.floor(r[0], r[1], r[2], r[3], 0);
  for (const s of [1, -1]) {
    const tr = rectMinus([17, 0.8, 33.95, 16.95], [[stair.x0, stair.z0, stair.x1, stair.z1]]).map((r) => (s > 0 ? r : [-r[2], r[1], -r[0], r[3]]));
    for (const r of tr) b.floor(r[0], r[1], r[2], r[3], 0);
  }
  // the west mirror of the stair hole is NOT a hole: floor it
  b.floor(-stair.x1, stair.z0, -stair.x0, stair.z1, 0);
  // choir + aisles (the pool area is replaced by its steps and bottom)
  for (const r of rectMinus([-16.95, 17.05, 16.95, 38.2], [C.POOL])) b.floor(r[0], r[1], r[2], r[3], 0);
  for (const r of rectMinus(C.POOL, [C.POOL_IN])) b.floor(r[0], r[1], r[2], r[3], C.POOL_STEP, { surf: 'water' });
  b.floor(C.POOL_IN[0], C.POOL_IN[1], C.POOL_IN[2], C.POOL_IN[3], C.POOL_Y, { surf: 'water' });
  // apse & ambulatory
  G.floorPolyHoles(b, [[16.95, 38], ...halfDecagon(C.WALL_APO_IN - 0.05).slice(1, 5), [-16.95, 38]], 0, [[hs.x0, hs.z0, hs.x1, hs.z1]], { surf: 'stone' });

  // ===================================================================================== OUTER WALLS
  const wallMat = () => b.mat(MAT.CONCRETE_BOARD).tint(0.95 + R() * 0.08, 0.93 + R() * 0.06, 0.9 + R() * 0.05);
  for (const s of [1, -1]) {
    b.push(); if (s < 0) b.scale(-1, 1, 1);
    wallMat(); b.lm(8);
    // transept south wall with the great sun window
    const W = S.TWIN = { x0: 20.5, x1: 32.5, y0: 1.4, y1: 19.6 };
    wallPlane(b, 'x', -0.75, 0.75, [18.5, -0.6, 35.5, C.T_WALL_TOP], [[W.x0, W.y0, W.x1, W.y1]]);
    b.box(17, -0.6, 0, 18.5, 19.05, 0.75);                          // stub beside the aisle opening
    b.box(10, 19, -0.75, 18.5, C.T_WALL_TOP, 0.75);                 // spandrel over the aisle gallery
    b.box(10, 9, -0.75, 17, 10.2, 0.75);                            // spandrel over the aisle
    // transept east end wall with the tall end window
    const E = { z0: 5.5, z1: 12.25, y0: 6, y1: 21 };
    wallPlane(b, 'z', 34, 35.5, [-0.75, -1.3, 18.5, C.T_WALL_TOP], [[E.z0, E.y0, E.z1, E.y1]]);
    // gable over the end wall (up to the roof line)
    frame(b, 0, 0, Math.PI / 2);
    { const U = range(-0.75, 18.5, 12); profileSolid(b, U, U.map(() => C.T_WALL_TOP - 0.05), U.map((z) => tRoofHi(z) + 0.45), -35.5, -34); }
    b.pop();
    // transept north wall: tall slit windows (sky), the turret door at ground
    const slots = [[22.6, 3.5, 23.6, 15.5], [26.6, 3.5, 27.6, 15.5], [30.6, 3.5, 31.6, 15.5]];
    wallPlane(b, 'x', 17, 18.5, [17, -1.3, 35.5, C.T_WALL_TOP], [...slots, [19.05, 0, 20.35, 2.6]]);
    b.box(10, C.GAL_ROOF, 17, 17, C.T_WALL_TOP, 18.5);              // spandrel over the choir gallery opening
    // choir aisle outer wall: ground and gallery windows in bays B and C, turret door at gallery level
    const bays = [27.1, 34.4], ow = [];
    for (const zc of bays) { ow.push([zc - 1.4, 1.5, zc + 1.4, 7.2]); ow.push([zc - 1.4, 13.0, zc + 1.4, 18.6]); }
    ow.push([22.15, C.GAL_Y, 23.75, C.GAL_Y + 2.6]);
    wallPlane(b, 'z', 17, 18.5, [18.5, -1.3, 38.6, C.GAL_TOP], ow);
    b.pop();
  }
  // ambulatory outer wall: 5 straight segments with a niche opening and a gallery window in the middle of each
  for (let k = 0; k < 5; k++) buildOuterSegment(b, k, wallMat);

  // ===================================================================================== PIERS, ARCADES, GALLERIES
  const pierMat = () => b.mat(MAT.CONCRETE_BOARD).tint(1.02 + R() * 0.06, 1.0 + R() * 0.05, 0.96 + R() * 0.05);
  for (const s of [1, -1]) {
    b.push(); if (s < 0) b.scale(-1, 1, 1);
    // crossing piers 3 x 3, floor to lantern top
    pierMat(); b.lm(6);
    for (const [px, pz] of [[9.5, 1.5], [9.5, 16.5]]) { b.box(px - 1.5, -0.6, pz - 1.5, px + 1.5, C.LAN_TOP, pz + 1.5); b.collide(px - 1.5, 0, pz - 1.5, px + 1.5, 4, pz + 1.5); }
    // choir arcade piers 2 x 2 (x 8..10), to the top of the clerestory wall
    for (const pz of C.CHOIR_PIERS_Z) { pierMat(); b.box(8, -0.6, pz - 1, 10, C.WALL_TOP, pz + 1); b.collide(8, 0, pz - 1, 10, 4, pz + 1); }
    // beam + gallery parapet over the choir arcade, upper wall with the clerestory slots
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9).lm(8);
    b.box(8, C.BEAM_Y0, 17.9, 10, C.PARAPET_Y1, 38);
    b.mat(MAT.CONCRETE_BOARD).tint(0.92, 0.9, 0.87).lm(6);
    b.box(8, C.UPPER_Y0, 17.9, 10, C.SLOT_Y0, 38);
    b.box(8, C.SLOT_Y1, 17.9, 10, C.WALL_TOP, 38);
    for (let z = 18.3; z < 37.8; z += 1.5) b.box(8, C.SLOT_Y0, z, 10, C.SLOT_Y1, Math.min(38, z + 0.3));
    // transept balcony (continues the nave aisle gallery to the choir gallery): slab, edge beam, pier, parapets
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.93, 0.91, 0.88).lm(8);
    b.box(11, C.GAL_SLAB, 0, 17, C.GAL_Y, 17.05);
    b.box(16.2, 8.6, 0.75, 17.4, C.GAL_SLAB + 0.02, 17.05);
    pierMat(); b.box(16.2, -0.6, 8.1, 17.4, 8.65, 9.65); b.collide(16.2, 0, 8.1, 17.4, 4, 9.65);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.85).lm(8);
    b.box(16.7, C.GAL_Y - 0.02, 0.75, 17.0, C.GAL_Y + 1.1, 17.05);    // parapet towards the transept
    b.box(11.0, C.GAL_Y - 0.02, 3, 11.3, C.GAL_Y + 1.1, 15);          // parapet towards the crossing
    b.collide(16.7, C.GAL_Y, 0.75, 17.0, C.GAL_Y + 1.1, 17.05).collide(11.0, C.GAL_Y, 3, 11.3, C.GAL_Y + 1.1, 15);
    // choir gallery slab and roof
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.85).lm(8);
    b.box(9.95, C.GAL_SLAB, 17.0, 17.05, C.GAL_Y, 38);
    b.mat(MAT.CONCRETE_ROUGH).tint(0.85, 0.83, 0.8).lm(5);
    b.box(9.95, C.GAL_ROOF, 17.0, 18.6, C.GAL_TOP, 38);
    b.pop();
  }
  // walkable galleries
  for (const s of [1, -1]) {
    const F = (x0, z0, x1, z1, y) => b.floor(s > 0 ? x0 : -x1, z0, s > 0 ? x1 : -x0, z1, y);
    F(11.35, 0, 16.65, 17.1, C.GAL_Y);
    F(10.05, 17.0, 16.95, 38.2, C.GAL_Y);
  }
  // apse columns (radial 2 x 2), chord beams/parapets and upper walls between them
  for (let k = 0; k < C.ANG.length; k++) {
    const a = C.ANG[k], [cx, cz] = apV(C.COL_R, a);
    if (k > 0 && k < 5) {
      pierMat(); b.lm(6); frame(b, cx, cz, a); b.box(-1, -0.6, -1, 1, C.WALL_TOP, 1); b.pop();
      const ext = 1.42; b.collide(cx - ext * 0.75, 0, cz - ext * 0.75, cx + ext * 0.75, 4, cz + ext * 0.75);
    } else { pierMat(); b.lm(6); b.box(Math.sign(cx) > 0 ? 8 : -10, -0.6, 37, Math.sign(cx) > 0 ? 10 : -8, C.WALL_TOP, 39); b.collide(cx - 1, 0, 37, cx + 1, 4, 39); }
  }
  for (let k = 0; k < 5; k++) {
    const am = (C.ANG[k] + C.ANG[k + 1]) / 2, half = C.COL_R * Math.sin(18 * D2R);
    frame(b, C.AC[0], C.AC[1], am);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9).lm(8);
    b.box(C.APSE_APO_IN, C.BEAM_Y0, -half, C.APSE_APO_OUT, C.PARAPET_Y1, half);
    b.mat(MAT.CONCRETE_BOARD).tint(0.92, 0.9, 0.87).lm(6);
    if (k === 2) {   // the axial bay: one tall slit of sky behind her head (she is seen against it from the whole length of the nave)
      const sw = 1.15, y0 = 19.5, y1 = 29.6;
      b.box(C.APSE_APO_IN, C.UPPER_Y0, -half, C.APSE_APO_OUT, y0, half);
      b.box(C.APSE_APO_IN, y1, -half, C.APSE_APO_OUT, C.WALL_TOP, half);
      b.box(C.APSE_APO_IN, y0, -half, C.APSE_APO_OUT, y1, -sw);
      b.box(C.APSE_APO_IN, y0, sw, C.APSE_APO_OUT, y1, half);
      b.mat(MAT.IRON_PAINTED).tint(0.8, 0.8, 0.8);
      for (let y = y0 + 2.5; y < y1 - 1; y += 2.5) b.box(C.APSE_APO_IN + 0.9, y, -sw, C.APSE_APO_IN + 0.98, y + 0.07, sw);
    } else {
      b.box(C.APSE_APO_IN, C.UPPER_Y0, -half, C.APSE_APO_OUT, C.SLOT_Y0, half);
      b.box(C.APSE_APO_IN, C.SLOT_Y1, -half, C.APSE_APO_OUT, C.WALL_TOP, half);
      for (let t = -half + 0.4; t < half - 0.3; t += 1.5) b.box(C.APSE_APO_IN, C.SLOT_Y0, t, C.APSE_APO_OUT, C.SLOT_Y1, Math.min(half, t + 0.3));
    }
    // gallery slab and roof over the ambulatory segment (trapezoids between the arcade and the outer wall)
    b.pop();
    const a0 = C.ANG[k], a1 = C.ANG[k + 1];
    const ri = (apo) => apo / cos18;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.85).lm(6);
    quadPrism(b, apV(ri(C.APSE_APO_OUT - 0.05), a0), apV(ri(C.WALL_APO_IN + 0.05), a0), apV(ri(C.WALL_APO_IN + 0.05), a1), apV(ri(C.APSE_APO_OUT - 0.05), a1), C.GAL_SLAB, C.GAL_Y);
    b.mat(MAT.CONCRETE_ROUGH).tint(0.85, 0.83, 0.8).lm(4);
    quadPrism(b, apV(ri(C.APSE_APO_OUT - 0.05), a0), apV(ri(C.WALL_APO_OUT + 0.1), a0), apV(ri(C.WALL_APO_OUT + 0.1), a1), apV(ri(C.APSE_APO_OUT - 0.05), a1), C.GAL_ROOF, C.GAL_TOP);
  }
  G.floorRing(b, [[16.95, 38], ...halfDecagon(C.WALL_APO_IN - 0.05).slice(1, 5), [-16.95, 38]], [[10.05, 38], ...halfDecagon(C.APSE_APO_OUT + 0.05).slice(1, 5), [-10.05, 38]], C.GAL_Y);

  // ===================================================================================== VAULTS AND ROOFS
  buildVaults(b, S);
  // ===================================================================================== LANTERN
  buildLantern(b, S);
  // ===================================================================================== TURRETS
  buildTurret(b, S, 1); buildTurret(b, S, -1);
  b.pop();
}

// one straight segment k (0..4) of the ambulatory outer wall, with its niche chapel and gallery window
function buildOuterSegment(b, k, wallMat) {
  const a0 = C.ANG[k], a1 = C.ANG[k + 1], am = (a0 + a1) / 2;
  const half = C.WALL_RIN * Math.sin(18 * D2R) + 0.02;                // tangential half length at the inner face
  const halfO = C.WALL_ROUT * Math.sin(18 * D2R) + 0.02;
  frame(b, C.AC[0], C.AC[1], am);
  wallMat(); b.lm(7);
  const xi = C.WALL_APO_IN, xo = C.WALL_APO_OUT, w = C.NICHE_W, H = C.NICHE_H;
  // trapezoid pieces (the segment's ends are radial): split tangentially at ±w around the opening
  const piece = (t0, t1, y0, y1) => {
    const ti0 = Math.max(t0, -half), ti1 = Math.min(t1, half), to0 = t0 <= -half + 1e-6 ? -halfO : t0, to1 = t1 >= half - 1e-6 ? halfO : t1;
    quadPrism(b, [xi, ti0], [xo, to0], [xo, to1], [xi, ti1], y0, y1);
  };
  piece(-half, -w, -1.3, C.GAL_TOP);
  piece(w, half, -1.3, C.GAL_TOP);
  piece(-w, w, H, 13.0);
  piece(-w, w, 18.6, C.GAL_TOP);
  piece(-w, w, -1.3, 0.0);                                             // sill under the niche opening (walked over: the floor runs in)
  // the niche chapel behind
  const d = C.NICHE_D, cw = 0.8;
  b.mat(MAT.CONCRETE_BOARD).tint(0.88, 0.86, 0.82).lm(8);
  b.box(xo - 0.1, -1.3, -w - cw, xo + d + cw, H + 0.8, -w);           // side walls
  b.box(xo - 0.1, -1.3, w, xo + d + cw, H + 0.8, w + cw);
  b.box(xo + d, -1.3, -w, xo + d + cw, H + 0.8, w);                   // back wall
  b.mat(MAT.CONCRETE_ROUGH).tint(0.8, 0.78, 0.75).lm(6);
  if (k !== 2) b.box(xo - 0.1, H, -w, xo + d, H + 0.8, w);            // roof (the north niche has a broken roof: built in ambulatory.js)
  b.mat(MAT.RUBBLE).tint(0.5, 0.48, 0.45).lm(6);
  b.box(xi - 0.05, -0.6, -w, xo + d + 0.02, -0.08, w);                // floor slab
  b.pop();
}

function buildVaults(b, S) {
  const n = 28, U = range(-8.05, 8.05, n), LO = U.map(vaultLo), HI = U.map(roofHi);
  const [bx0, bz0, bx1, bz1] = C.BREACH_V;
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.78, 0.76, 0.73).lm(5);
  // choir barrel vault, in three lengths: the middle one has the fallen bay
  profileSolid(b, U, LO, HI, 17.0, bz0, 'w1');
  { const iL = U.filter((u) => u < bx0).concat([bx0]), iR = [bx1].concat(U.filter((u) => u > bx1));
    profileSolid(b, iL, iL.map(vaultLo), iL.map(roofHi), bz0 - 0.001, bz1 + 0.001, 'w0w1');
    profileSolid(b, iR, iR.map(vaultLo), iR.map(roofHi), bz0 - 0.001, bz1 + 0.001, 'w0w1'); }
  profileSolid(b, U, LO, HI, bz1, 38, 'w0w1');
  // the broken end faces at the breach (only over the hole)
  { const iM = [bx0].concat(U.filter((u) => u > bx0 && u < bx1)).concat([bx1]);
    b.mat(MAT.CONCRETE_SPALLED).tint(0.9, 0.86, 0.8);
    for (let i = 0; i < iM.length - 1; i++) {
      const a = iM[i], c = iM[i + 1];
      b.quad([a, vaultLo(a), bz0], [c, vaultLo(c), bz0], [c, roofHi(c), bz0], [a, roofHi(a), bz0]);
      b.quad([c, vaultLo(c), bz1], [a, vaultLo(a), bz1], [a, roofHi(a), bz1], [c, roofHi(c), bz1]);
    } }
  // eaves over the clerestory walls
  b.mat(MAT.CONCRETE_ROUGH).tint(0.7, 0.68, 0.65).lm(4);
  for (const s of [1, -1]) { b.push(); if (s < 0) b.scale(-1, 1, 1); const Ue = range(8.0, C.ROOF_W, 3); profileSolid(b, Ue, Ue.map(() => C.WALL_TOP - 0.5), Ue.map(roofHi), 17.0, 38, 'w1'); b.pop(); }
  // transverse ribs (coffers) under the barrel; longitudinal ribs between them
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.85, 0.83, 0.8).lm(4);
  const Ur = range(-7.98, 7.98, n);
  for (let z = 19.2; z < 37.5; z += 3.6) {
    if (z > bz0 - 0.3 && z < bz1 + 0.3) {   // broken rib: two stubs
      const iL = Ur.filter((u) => u < bx0 - 0.4), iR = Ur.filter((u) => u > bx1 + 0.6);
      if (iL.length > 1) profileSolid(b, iL, iL.map((u) => vaultLo(u) - 0.65), iL.map((u) => vaultLo(u) + 0.05), z - 0.3, z + 0.3);
      if (iR.length > 1) profileSolid(b, iR, iR.map((u) => vaultLo(u) - 0.65), iR.map((u) => vaultLo(u) + 0.05), z - 0.3, z + 0.3);
      continue;
    }
    profileSolid(b, Ur, Ur.map((u) => vaultLo(u) - 0.65), Ur.map((u) => vaultLo(u) + 0.05), z - 0.3, z + 0.3);
  }
  for (const xr of [-5.4, -2.7, 0, 2.7, 5.4]) {
    const xa = xr - 0.2, xb = xr + 0.2, ylo = Math.min(vaultLo(xa), vaultLo(xb)) - 0.45, yhi = Math.max(vaultLo(xa), vaultLo(xb)) + 0.05;
    const runs = xr > bx0 - 0.3 && xr < bx1 + 0.3 ? [[17.6, bz0 - 0.2], [bz1 + 0.4, 38]] : [[17.6, 38]];
    for (const [z0, z1] of runs) b.box(xa, ylo, z0, xb, yhi, z1);
  }

  // apse: faceted (cloister) half-dome over the half-decagon, with a low faceted roof
  const nd = 10;
  for (let k = 0; k < 5; k++) {
    const am = (C.ANG[k] + C.ANG[k + 1]) / 2, t18 = Math.tan(18 * D2R);
    frame(b, C.AC[0], C.AC[1], am);
    const di = C.APSE_APO_IN, dout = C.APSE_APO_OUT + 0.3;
    const lo = (d) => arch(d, di, C.V_SPRING, C.V_CROWN - C.V_SPRING), hi = (d) => C.ROOF_RIDGE - 2 * d / dout;
    const dd = (i) => di * Math.cos((i / nd) * Math.PI / 2), ee = (i) => dd(i) * dout / di;
    const br = k === C.APSE_BREACH.seg ? C.APSE_BREACH.rows : [-1, -1];   // rows [i0, i1) removed: the fallen part of the half-dome
    for (let i = 0; i < nd; i++) {
      if (i >= br[0] && i < br[1]) continue;
      const d0 = dd(i), d1 = dd(i + 1), y0 = lo(d0), y1 = lo(d1), e0 = ee(i), e1 = ee(i + 1);
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.78, 0.76, 0.73).lm(5);
      b.quad([d0, y0, -d0 * t18], [d0, y0, d0 * t18], [d1, y1, d1 * t18], [d1, y1, -d1 * t18]);
      b.mat(MAT.CONCRETE_ROUGH).tint(0.7, 0.68, 0.65).lm(3);
      b.quad([e1, hi(e1), -e1 * t18], [e1, hi(e1), e1 * t18], [e0, hi(e0), e0 * t18], [e0, hi(e0), -e0 * t18]);
    }
    if (br[0] >= 0) {
      // close the hole: faces across the segment at both ends, faces on the two hip planes
      b.mat(MAT.CONCRETE_SPALLED).tint(0.85, 0.8, 0.74).lm(4);
      const da = dd(br[0]), db = dd(br[1]), ea = ee(br[0]), eb = ee(br[1]);
      b.quad([ea, hi(ea), ea * t18], [ea, hi(ea), -ea * t18], [da, lo(da), -da * t18], [da, lo(da), da * t18]);
      b.quad([eb, hi(eb), -eb * t18], [eb, hi(eb), eb * t18], [db, lo(db), db * t18], [db, lo(db), -db * t18]);
      for (let i = br[0]; i < br[1]; i++) for (const sg of [1, -1]) {
        const d0 = dd(i), d1 = dd(i + 1), e0 = ee(i), e1 = ee(i + 1);
        const q = [[d0, lo(d0), sg * d0 * t18], [d1, lo(d1), sg * d1 * t18], [e1, hi(e1), sg * e1 * t18], [e0, hi(e0), sg * e0 * t18]];
        if (sg > 0) b.quad(q[0], q[1], q[2], q[3]); else b.quad(q[3], q[2], q[1], q[0]);
      }
      const W = (u, y, t) => [C.AC[0] + u * Math.cos(am) - t * Math.sin(am), y, C.AC[1] + u * Math.sin(am) + t * Math.cos(am)];
      S.apseBreach = { am, da, db, t18, edgeA: [-0.9, -0.5, -0.1, 0.3, 0.7, 0.95].map((f) => W(da, lo(da) - 0.05, f * da * t18)), edgeB: [-0.9, -0.4, 0.1, 0.6, 0.9].map((f) => W(db, lo(db) - 0.05, f * db * t18)) };
    }
    // base ring face (from the springing up to the eave)
    b.mat(MAT.CONCRETE_ROUGH).tint(0.7, 0.68, 0.65).lm(3);
    b.quad([di, lo(di), di * t18], [di, lo(di), -di * t18], [dout, hi(dout), -dout * t18], [dout, hi(dout), dout * t18]);
    // ribs on the hips and the middle of each facet
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.85, 0.83, 0.8).lm(4);
    for (const tt of [0]) {
      for (let i = 0; i < nd; i++) {
        const d0 = di * Math.cos((i / nd) * Math.PI / 2) - 0.02, d1 = di * Math.cos(((i + 1) / nd) * Math.PI / 2);
        if (d0 - d1 < 0.05) continue;
        if (k === C.APSE_BREACH.seg && i >= C.APSE_BREACH.rows[0] - 1 && i < C.APSE_BREACH.rows[1]) continue;
        b.box(d1, Math.min(lo(d0), lo(d1)) - 0.5, tt - 0.22, d0, Math.max(lo(d0), lo(d1)) + 0.05, tt + 0.22);
      }
    }
    b.pop();
  }

  // transept barrel vaults (along x), ribs, roofs
  for (const s of [1, -1]) {
    const Uz = range(0.7, 17.05, 26);
    frame(b, 0, 0, Math.PI / 2);   // local x -> world +z, local z -> world -x
    const w0 = s > 0 ? -34.05 : 9.5, w1 = s > 0 ? -9.5 : 34.05;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.8, 0.78, 0.75).lm(5);
    profileSolid(b, Uz, Uz.map(tVaultLo), Uz.map(tRoofHi), w0, w1);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.86, 0.84, 0.8).lm(4);
    const Ur = range(0.78, 16.97, 22);
    for (let x = 13.5; x < 33.5; x += 3.4) { const w = s > 0 ? -x : x; profileSolid(b, Ur, Ur.map((z) => tVaultLo(z) - 0.6), Ur.map((z) => tVaultLo(z) + 0.05), w - 0.28, w + 0.28); }
    b.pop();
    // eave slabs over the long walls
    b.mat(MAT.CONCRETE_ROUGH).tint(0.7, 0.68, 0.65).lm(3);
    const xa = s > 0 ? 10 : -35.9, xb = s > 0 ? 35.9 : -10;
    b.box(xa, C.T_WALL_TOP - 0.02, -0.75, xb, C.T_WALL_TOP + 0.35, 0.75);
    b.box(s > 0 ? 17 : -35.9, C.T_WALL_TOP - 0.02, 17.0, s > 0 ? 35.9 : -17, C.T_WALL_TOP + 0.35, 18.9);
  }
}

function buildLantern(b, S) {
  const [lx0, lz0, lx1, lz1] = C.BREACH_L;
  // north & south crossing arches + lantern walls (local u = x, depth = z)
  const Ua = range(-8.05, 8.05, 24), soffit = (u) => arch(u, 8, 23.5, 6.1);
  const slotsX = [[-7.4, -5.4], [-4.2, -2.2], [-1, 1], [2.2, 4.2], [5.4, 7.4]];
  for (const [z0, z1, sill] of [[0, 3, C.LAN_SILL_S], [15, 18, C.LAN_SILL_N]]) {
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.92, 0.9, 0.86).lm(5);
    profileSolid(b, Ua, Ua.map(soffit), Ua.map(() => sill), z0, z1);
    b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(4);
    let x = -8.05; for (const [s0, s1] of slotsX) { b.box(x, sill - 0.01, z0, s0, C.LAN_HEAD + 0.01, z1); x = s1; } b.box(x, sill - 0.01, z0, 8.05, C.LAN_HEAD + 0.01, z1);
    b.box(-8.05, C.LAN_HEAD, z0, 8.05, C.LAN_CEIL + 0.02, z1);
    // lattice bars across the slots
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.85, 0.83, 0.8);
    for (const [s0, s1] of slotsX) for (const yb of [sill + 3.2, sill + 6.4]) b.box(s0 - 0.01, yb, z0 + 1.1, s1 + 0.01, yb + 0.16, z0 + 1.9);
  }
  // east & west transept arches + lantern walls (local u = z)
  const Ub = range(2.95, 15.05, 20), soffitT = (z) => arch(z - 9, 6.05, 19.5, 6);
  const slotsZ = [[4.2, 6.2], [8, 10], [11.8, 13.8]];
  for (const s of [1, -1]) {
    frame(b, 0, 0, Math.PI / 2);
    const w0 = s > 0 ? -11 : 8, w1 = s > 0 ? -8 : 11;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.92, 0.9, 0.86).lm(5);
    profileSolid(b, Ub, Ub.map(soffitT), Ub.map(() => C.LAN_SILL_EW), w0, w1);
    b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(4);
    let u = 2.95; for (const [s0, s1] of slotsZ) { b.box(u, C.LAN_SILL_EW - 0.01, w0, s0, C.LAN_HEAD + 0.01, w1); u = s1; } b.box(u, C.LAN_SILL_EW - 0.01, w0, 15.05, C.LAN_HEAD + 0.01, w1);
    b.box(2.95, C.LAN_HEAD, w0, 15.05, C.LAN_CEIL + 0.02, w1);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.85, 0.83, 0.8);
    for (const [s0, s1] of slotsZ) for (const yb of [C.LAN_SILL_EW + 3.6, C.LAN_SILL_EW + 7.2]) b.box(s0 - 0.01, yb, (w0 + w1) / 2 - 0.4, s1 + 0.01, yb + 0.16, (w0 + w1) / 2 + 0.4);
    b.pop();
  }
  // roof slab with its breach, coffer beams under it
  b.mat(MAT.CONCRETE_ROUGH).tint(0.75, 0.73, 0.7).lm(4);
  for (const r of rectMinus([-11, 0, 11, 18], [C.BREACH_L])) b.box(r[0], C.LAN_CEIL, r[1], r[2], C.LAN_TOP, r[3]);
  const R = rng(77);
  b.mat(MAT.CONCRETE_SPALLED).tint(0.8, 0.76, 0.7);
  for (let i = 0; i < 26; i++) {   // ragged lip of the breach
    const side = i % 4, t = R();
    let x, z; if (side === 0) { x = G.lerp(lx0, lx1, t); z = lz0; } else if (side === 1) { x = G.lerp(lx0, lx1, t); z = lz1; } else if (side === 2) { x = lx0; z = G.lerp(lz0, lz1, t); } else { x = lx1; z = G.lerp(lz0, lz1, t); }
    const sx = 0.4 + R() * 1.1, sz = 0.4 + R() * 1.1, dx = side === 2 ? 1 : side === 3 ? -1 : 0, dz = side === 0 ? 1 : side === 1 ? -1 : 0;
    const cx = x + dx * sx * 0.35, cz = z + dz * sz * 0.35;
    b.box(cx - sx / 2, C.LAN_CEIL + R() * 0.5, cz - sz / 2, cx + sx / 2, C.LAN_TOP - R() * 0.4, cz + sz / 2);
  }
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.8, 0.78, 0.74).lm(3);
  for (const xb of [-4, 0, 4]) for (const [z0, z1] of [[3, lz0 - 0.3], [lz1 + 0.3, 15]]) { if (xb > lx0 - 0.3 && xb < lx1 + 0.3) b.box(xb - 0.3, C.LAN_CEIL - 0.7, z0, xb + 0.3, C.LAN_CEIL + 0.02, z1); else b.box(xb - 0.3, C.LAN_CEIL - 0.7, 3, xb + 0.3, C.LAN_CEIL + 0.02, 15); }
  for (const zb of [6, 9, 12]) b.box(-8, C.LAN_CEIL - 0.7, zb - 0.3, zb > lz0 && zb < lz1 ? lx0 - 0.2 : 8, C.LAN_CEIL + 0.02, zb + 0.3);
  for (const zb of [6, 9, 12]) if (zb > lz0 && zb < lz1) b.box(lx1 + 0.2, C.LAN_CEIL - 0.7, zb - 0.3, 8, C.LAN_CEIL + 0.02, zb + 0.3);
}

// square-spiral stair turret in the angle between the transept north wall and the choir aisle wall (s = +1 east, -1 west)
function buildTurret(b, S, s) {
  const [x0, z0, x1, z1] = C.TURRET, t = 0.6, core = [20.4, 20.4, 22.0, 22.0];
  const X = (x) => s * x;
  b.push(); if (s < 0) b.scale(-1, 1, 1);
  b.mat(MAT.CONCRETE_BOARD).tint(0.86, 0.84, 0.8).lm(6);
  // outer walls with slit windows (east wall x1-t..x1, north wall z1-t..z1)
  const slitsE = [], slitsN = [];
  for (let y = 1.2; y < 12; y += 2.3) { slitsE.push([20.9, y, 21.5, y + 1.1]); slitsN.push([21.0, y + 1.1, 21.4, y + 2.0]); }
  wallPlane(b, 'z', x1 - t, x1, [z0 - 0.05, -1.3, z1, 14.6], slitsE);
  wallPlane(b, 'x', z1 - t, z1, [x0 - 0.05, -1.3, x1 - t + 0.01, 14.6], slitsN);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.72, 0.7, 0.66).lm(4);
  b.box(x0 - 0.1, 14.0, z0 - 0.1, x1, 14.6, z1);
  b.mat(MAT.RUBBLE).tint(0.5, 0.48, 0.45).lm(6);
  b.box(x0 - 0.05, -0.6, z0 - 0.05, x1 - t + 0.02, -0.0, z1 - t + 0.02);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.84).lm(6);
  b.box(core[0], -0.05, core[1], core[2], 14.05, core[3]);
  // flights and landings
  const nF = 19, rise = C.GAL_Y / nF;
  const corners = { SW: [x0, z0, core[0], core[1]], SE: [core[2], z0, x1 - t, core[1]], NE: [core[2], core[3], x1 - t, z1 - t], NW: [x0, core[3], core[0], z1 - t] };
  const flights = [
    { r: [core[0], z0, core[2], core[1]], ax: 'x', dir: 1, end: 'SE' }, { r: [core[2], core[1], x1 - t, core[3]], ax: 'z', dir: 1, end: 'NE' },
    { r: [core[0], core[3], core[2], z1 - t], ax: 'x', dir: -1, end: 'NW' }, { r: [x0, core[1], core[0], core[3]], ax: 'z', dir: -1, end: 'SW' },
  ];
  const wx = (r) => (s > 0 ? [r[0], r[1], r[2], r[3]] : [-r[2], r[1], -r[0], r[3]]);
  b.mat(MAT.TRAVERTINE).tint(0.85, 0.82, 0.76).lm(8);
  // ground landing
  { const c = corners.SW; b.floor(...wx([c[0] - 0.05, c[1] - 0.05, c[2] + 0.05, c[3] + 0.05]), 0); }
  for (let i = 0; i < nF; i++) {
    const f = flights[i % 4], h0 = i * rise, h1 = (i + 1) * rise, [rx0, rz0, rx1, rz1] = f.r, nS = 4;
    for (let k = 0; k < nS; k++) {
      const ty = h0 + (k + 1) * rise / nS, a = k / nS, c = (k + 1) / nS;
      let bx0, bz0, bx1, bz1;
      if (f.ax === 'x') { const xa = f.dir > 0 ? G.lerp(rx0, rx1, a) : G.lerp(rx1, rx0, c), xb = f.dir > 0 ? G.lerp(rx0, rx1, c) : G.lerp(rx1, rx0, a); bx0 = xa; bx1 = xb; bz0 = rz0; bz1 = rz1; }
      else { const za = f.dir > 0 ? G.lerp(rz0, rz1, a) : G.lerp(rz1, rz0, c), zb = f.dir > 0 ? G.lerp(rz0, rz1, c) : G.lerp(rz1, rz0, a); bz0 = za; bz1 = zb; bx0 = rx0; bx1 = rx1; }
      b.box(bx0, ty - 0.32, bz0, bx1, ty, bz1);
    }
    const wr = wx(f.r);
    if (f.ax === 'x') b.ramp(wr[0], wr[1] + 0.03, wr[2], wr[3] - 0.03, (f.dir * s) > 0 ? h0 : h1, (f.dir * s) > 0 ? h1 : h0, 'x');
    else b.ramp(wr[0] + 0.03, wr[1], wr[2] - 0.03, wr[3], f.dir > 0 ? h0 : h1, f.dir > 0 ? h1 : h0, 'z');
    const c = corners[f.end]; b.box(c[0], h1 - 0.3, c[1], c[2], h1, c[3]);
    b.floor(...wx([c[0] - 0.05, c[1] - 0.05, c[2] + 0.05, c[3] + 0.05]), h1);
  }
  b.pop();
  // doors: ground (east only — the west one is bricked from the inside, see dressing) and gallery
  if (s > 0) b.floor(19.05, 16.9, 20.35, 18.6, 0);
  b.floor(...(s > 0 ? [16.9, 22.2, 18.6, 23.7] : [-18.6, 22.2, -16.9, 23.7]), C.GAL_Y);
}
