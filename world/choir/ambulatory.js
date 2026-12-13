// world/choir/ambulatory.js — the walk behind the colossus: low screen walls between the apse columns (broken through at the back
// bay, where the HOLE_SECRET opens half under a fallen slab and a mat of roots), ivy and roots coming down through the breach in the
// half-dome onto the plinth, and the five radiating niches, each holding something different that nobody explains:
//   0 (south-east) a bed frame with a sheet over a shape, candles burnt down round it
//   1 (east)       bricked up, a hole knocked through at chest height; inside, one chair and a bowl
//   2 (north)      roof fallen in: a young tree, ferns and roots in the light
//   3 (west)       a chair turned to face a wall covered in charcoal tallies
//   4 (south-west) a horse's head set on a broken column, a spiral of stones and chalk round it
import { MAT, DECAL } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';
import { C } from './shell.js';
import { COL } from './colossus.js';

const rr = (R, a, b) => a + (b - a) * R();

// local (u radial, t tangential) of the frame at angle am about the apse centre -> world [x, z]
const Wp = (am, u, t) => [C.AC[0] + u * Math.cos(am) - t * Math.sin(am), C.AC[1] + u * Math.sin(am) + t * Math.cos(am)];
function collideLocal(b, am, u0, t0, u1, t1, y0, y1) {
  const P4 = [Wp(am, u0, t0), Wp(am, u1, t0), Wp(am, u1, t1), Wp(am, u0, t1)];
  b.collide(Math.min(...P4.map((p) => p[0])), y0, Math.min(...P4.map((p) => p[1])), Math.max(...P4.map((p) => p[0])), y1, Math.max(...P4.map((p) => p[1])));
}

export function buildAmbulatory(b, lib, S) {
  const R = rng(777), D = lib.dress, F = lib.flora, M = lib.models;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  const ams = C.ANG.slice(0, 5).map((a, k) => (a + C.ANG[k + 1]) / 2);

  // ------------------------------------------------------------------ screen walls in the apse arcade (between the columns)
  for (let k = 0; k < 5; k++) {
    const am = ams[k], half = C.COL_R * Math.sin(18 * G.D2R) - 0.95;
    G.frame(b, C.AC[0], C.AC[1], am);
    b.mat(MAT.CONCRETE_BOARD).tint(0.86, 0.84, 0.8).lm(10);
    const u0 = C.COL_APO - 0.3, u1 = C.COL_APO + 0.15, H = 1.15;
    if (k !== 2) {
      b.box(u0, -0.05, -half, u1, H, half);
      b.mat(MAT.MARBLE_BLACK).tint(1.4).lm(0); b.box(u0 - 0.04, H, -half, u1 + 0.04, H + 0.08, half);
      if (lib.DECALS.cchoir_frieze) lib.decalCard(b, DECAL.ENGRAVED, 'cchoir_frieze', [u0 - 0.007, 0.75, 0], [0, 0, half * 0.92], [0, 0.11, 0]);
      b.pop();
      collideLocal(b, am, u0, -half, u1, half, 0, H + 0.08);
    } else {
      // the back bay is broken through: two stubs with ragged tops, the rest lies about in pieces
      b.box(u0, -0.05, -half, u1, H, -half + 0.55); b.box(u0, -0.05, -half + 0.55, u1, 0.7, -half + 0.85);
      b.box(u0, -0.05, half - 0.4, u1, 0.9, half);
      b.pop();
      collideLocal(b, am, u0, -half, u1, -half + 0.85, 0, H); collideLocal(b, am, u0, half - 0.4, u1, half, 0, 0.9);
      if (D) for (let i = 0; i < 4; i++) { const [x, z] = Wp(am, u0 + 0.6 + i * 0.3, rr(R, -1, 1)); D.debrisPiece(b, 'brick', { x, z, y: 0, seed: 40 + i, size: 0.45 }); }
    }
  }

  // ------------------------------------------------------------------ HOLE_SECRET: half covered by a slab that slid off the plinth
  const hs = P.HOLE_SECRET;
  // the lip between the hole and the ambulatory floor: paved and walkable right up to the edge
  b.mat(MAT.FLOOR_STONE).tint(0.72, 0.7, 0.66).lm(14); b.box(hs.x0 - 0.1, -0.08, hs.z1, hs.x1 + 0.1, 0, hs.z1 + 0.42);
  b.floor(hs.x0 - 0.1, hs.z1, hs.x1 + 0.1, hs.z1 + 0.42, 0, { surf: 'stone' });
  b.floor(-0.75, hs.z1 - 0.34, 0.75, hs.z1 + 0.02, 0, { surf: 'stone' });   // the step from the stair's top tread onto the lip
  b.mat(MAT.MARBLE_BLACK).tint(1.3).lm(0);
  b.push().translate(hs.x0 - 0.82, 0.16, hs.z0 + 0.9).rotY(0.18).rotZ(0.1).rotX(-0.06);
  b.box(-0.9, -0.16, -0.75, 0.9, 0.16, 0.75);
  b.pop();
  b.collide(hs.x0 - 1.8, 0, hs.z0, hs.x0 - 0.02, 0.36, hs.z0 + 1.75);   // clear of the stair below: a head coming up the spiral must not meet it
  if (M) M.place(b, 'root_cluster_01', { at: [0.6, 0.0, hs.z1 + 0.6], yaw: 2.6, scale: 0.85, mat: MAT.BARK, tint: [0.75, 0.7, 0.62] });
  // ------------------------------------------------------------------ the breach above the colossus: ivy hanging, roots down the plinth
  if (F && S.apseBreach) {
    const { edgeA, edgeB } = S.apseBreach;
    F.hangingVines(b, { from: edgeA, length: [3, 9], perM: 4, seed: 31, kind: 'vine' });
    F.hangingVines(b, { from: edgeB, length: [1.5, 5], perM: 3, seed: 32, kind: 'roots' });
    F.ivyCascade(b, { from: edgeA.map((p) => [p[0], p[1] + 0.05, p[2]]), out: [-Math.cos(S.apseBreach.am), 0, -Math.sin(S.apseBreach.am)], length: [3, 8], seed: 33, density: 0.6, lip: 0.5 });
  }
  if (F) {
    // ivy up the back of the die and over the steps on the north-east corner
    const [dx0, dz0, dx1, dz1] = COL.DIE;
    F.ivyOnWall(b, { origin: [dx1 - 3.2, 1.6, dz1 + 0.05], right: [1, 0, 0], up: [0, 1, 0], width: 3.4, height: 6.5, seed: 61, density: 0.7, coverage: 0.7, leafSize: 1.0, maxCards: 900 });
    F.ivyOnWall(b, { origin: [dx1 + 0.05, 1.6, dz1 - 0.2], right: [0, 0, -1], up: [0, 1, 0], width: 3.6, height: 4.5, seed: 62, density: 0.6, coverage: 0.55, leafSize: 1.0, maxCards: 700 });
    F.mossClumps(b, { x0: 2.5, z0: 43.0, x1: 6.0, z1: 45.4, y: 0.42, density: 0.5, seed: 63 });
    F.fern(b, { x: 4.6, y: 0.0, z: 45.6, seed: 64 }); F.fern(b, { x: -0.2, y: 0.0, z: 47.3, seed: 65 });
    void dx0; void dz0;
  }

  // ------------------------------------------------------------------ niches
  const xo = C.WALL_APO_OUT, d = C.NICHE_D, w = C.NICHE_W;
  for (let k = 0; k < 5; k++) {
    const am = ams[k];
    // pavement slab and walkable floor from the inner wall face to the back of the niche
    const corners = [Wp(am, C.WALL_APO_IN - 1.5, -w), Wp(am, xo + d, -w), Wp(am, xo + d, w), Wp(am, C.WALL_APO_IN - 1.5, w)];
    G.floorPoly(b, corners, 0, { surf: 'stone' });
    G.frame(b, C.AC[0], C.AC[1], am);
    b.mat(MAT.FLOOR_STONE).tint(0.78 + 0.05 * k, 0.76, 0.72).lm(14);
    for (let u = xo - 0.4; u < xo + d - 0.01; u += 0.75) b.box(u + 0.003, -0.08, -w, Math.min(u + 0.75, xo + d) - 0.003, 0, w);
    b.box(C.WALL_APO_IN - 0.02, -0.08, -w, xo - 0.4, 0, w);
    const cx = xo + d / 2;   // centre of the niche (local u)
    if (k === 0) {
      // bed frame, a sheet over something the size of a sleeper, candles round it, all burnt out
      if (M) M.place(b, 'old_bed_frame', { at: [cx + 0.1, 0, 0], yaw: 0, scale: 1.0, collide: true });
      b.mat(MAT.FABRIC).tint(0.55, 0.52, 0.48).lm(0);
      b.blob(cx + 0.1, 0.62, -0.4, 0.22, 0.14, 0.2, { seed: 3, segs: 10, jitter: 0.1 }); b.blob(cx + 0.1, 0.6, 0.25, 0.3, 0.15, 0.62, { seed: 4, segs: 12, jitter: 0.08 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, ru = 1.15, rt = 1.45; b.mat(MAT.PLASTIC).tint(0.92, 0.88, 0.75); b.cyl(cx + Math.cos(a) * ru * 0.9, 0, Math.sin(a) * rt, 0.03, rr(R, 0.02, 0.09), { segs: 6 }); b.cyl(cx + Math.cos(a) * ru * 0.9, 0, Math.sin(a) * rt, 0.07, 0.006, { segs: 8 }); }
    } else if (k === 1) {
      // bricked up flush with the outer wall face; a hole knocked through at chest height
      b.mat(MAT.BRICK).tint(0.8, 0.68, 0.6).lm(10);
      const bu0 = xo + 0.05, bu1 = xo + 0.4;
      b.box(bu0, -0.05, -w - 0.02, bu1, 1.15, w + 0.02);
      b.box(bu0, 1.15, -w - 0.02, bu1, 1.95, -0.35); b.box(bu0, 1.15, 0.45, bu1, 1.95, w + 0.02);
      b.box(bu0, 1.95, -w - 0.02, bu1, C.NICHE_H + 0.02, w + 0.02);
      b.mat(MAT.BRICK).tint(0.7, 0.6, 0.55);
      for (let i = 0; i < 6; i++) b.box(bu0 + 0.06, 1.15 - 0.002, -0.35 + i * 0.13, bu1 - 0.03, 1.21, -0.25 + i * 0.13);   // ragged sill
      // inside: a chair and a bowl, dust
      b.pop();
      collideLocal(b, am, bu0, -w, bu1, w, 0, C.NICHE_H);
      G.frame(b, C.AC[0], C.AC[1], am);
      if (D) {
        b.push().translate(cx + 0.7, 0, 0.3).rotY(0.4); D.clutter(b, 'chair', { x: 0, z: 0, seed: 91, state: 'stand' }); b.pop();
        D.clutter(b, 'bowl', { x: cx + 0.2, z: -0.5, seed: 92 });
      }
      // a heap of the knocked-out bricks on the ambulatory side
      if (D) for (let i = 0; i < 10; i++) D.debrisPiece(b, 'brick', { x: xo - 0.55 - R() * 0.9, z: rr(R, -0.7, 0.6), y: 0, seed: 100 + i, size: 0.24 });
    } else if (k === 2) {
      // roof fallen in: the front 1.6 m of roof is still there, the back is open to the sky; slabs of it on the floor
      b.mat(MAT.CONCRETE_ROUGH).tint(0.8, 0.78, 0.75).lm(6);
      b.box(xo - 0.1, C.NICHE_H, -w, xo + 1.2, C.NICHE_H + 0.8, w);
      b.box(xo + 1.2, C.NICHE_H + 0.15, -w, xo + 1.6, C.NICHE_H + 0.8, -0.3);
      b.box(xo + 1.2, C.NICHE_H + 0.3, 0.5, xo + 1.45, C.NICHE_H + 0.8, w);
      b.pop();
      if (D) {
        const [x, z] = Wp(am, xo + 2.2, 0.6); D.fallenSlab(b, { x, z, y: 0, w: 1.2, l: 1.6, t: 0.4, rot: am + 0.4, tilt: 0.5, seed: 9, rebar: true, mat: MAT.CONCRETE_ROUGH });
        const [x2, z2] = Wp(am, xo + 1.6, -0.9); D.rubblePile(b, { x: x2, z: z2, y: 0, rx: 0.9, rz: 0.7, h: 0.4, seed: 10, slabs: 1, density: 30, quality: 0.5 });
      }
      if (F) {
        const [tx, tz] = Wp(am, xo + 2.3, -0.6);
        F.sapling(b, { x: tx, y: 0, z: tz, height: 4.2, seed: 71 });
        for (let i = 0; i < 4; i++) { const [fx, fz] = Wp(am, xo + rr(R, 0.6, 2.8), rr(R, -1.3, 1.3)); F.fern(b, { x: fx, y: 0, z: fz, seed: 72 + i, size: rr(R, 0.8, 1.3) }); }
        const [l0x, l0z] = Wp(am, xo + 1.6, -w), [l1x, l1z] = Wp(am, xo + 1.6, w);
        F.hangingVines(b, { from: [[l0x, C.NICHE_H + 0.1, l0z], [l1x, C.NICHE_H + 0.1, l1z]], length: [1, 3.5], perM: 5, seed: 75, kind: 'roots' });
        const [g0x, g0z] = Wp(am, xo + 0.2, -w), [g1x, g1z] = Wp(am, xo + d, w);
        F.weeds(b, { x0: Math.min(g0x, g1x), z0: Math.min(g0z, g1z), x1: Math.max(g0x, g1x), z1: Math.max(g0z, g1z), y: 0, density: 1.2, seed: 76 });
        F.leafLitter(b, { x0: Math.min(g0x, g1x), z0: Math.min(g0z, g1z), x1: Math.max(g0x, g1x), z1: Math.max(g0z, g1z), y: 0.002, density: 1.4, seed: 77 });
      }
      G.frame(b, C.AC[0], C.AC[1], am);
    } else if (k === 3) {
      // a chair set square to the back wall, a metre from it; the wall covered in charcoal tallies
      if (D) { b.push().translate(cx - 0.3, 0, 0).rotY(Math.PI / 2); D.clutter(b, 'chair', { x: 0, z: 0, seed: 93, state: 'stand' }); b.pop(); }
      if (lib.DECALS.cchoir_tally) lib.decalCard(b, DECAL.PAINT, 'cchoir_tally', [xo + d - 0.008, 1.9, 0], [0, 0, -1.5], [0, 1.12, 0]);
      if (D) for (let i = 0; i < 5; i++) D.debrisPiece(b, 'crumb', { x: xo + d - 0.15 - R() * 0.3, z: rr(R, -1.2, 1.2), y: 0, seed: 200 + i, size: 0.04 });
    } else if (k === 4) {
      // the horse head on a broken column, a spiral of stones round it, the same spiral in chalk
      b.pop();
      { const [x, z] = Wp(am, cx, 0); if (D) { D.brokenColumnDrum(b, { x, z, r: 0.3, h: 1.05, seed: 13, mat: MAT.MARBLE_VEINED }); } if (M) M.place(b, 'horse_head', { at: [x, 1.0, z], yaw: -am + Math.PI, scale: 2.6 });
        if (lib.DECALS.cchoir_spiral) lib.decalFloor(b, DECAL.PAINT, 'cchoir_spiral', x, 0.001, z, 2.8, 2.8, am);
        for (let i = 0; i < 40; i++) { const tt = i / 40, a = tt * Math.PI * 2 * 3 + 0.4, rad = 0.55 + 1.05 * tt; b.mat(MAT.MARBLE_VEINED).tint(0.55 + R() * 0.5); b.blob(x + Math.cos(a) * rad, 0.03, z + Math.sin(a) * rad, 0.05 + R() * 0.03, 0.04, 0.05, { seed: i, segs: 6, jitter: 0.3 }); } }
      G.frame(b, C.AC[0], C.AC[1], am);
    }
    b.pop();
  }
  b.pop();
}
