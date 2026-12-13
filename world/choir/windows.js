// world/choir/windows.js — concrete lattices in the openings: the great sun-facing transept windows (grid of fins and bars with a
// ring, a few surviving panes of coloured glass, ivy grown through the east one), the end windows, aisle, gallery and niche windows.
import { MAT } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import * as G from './geo.js';
import { C } from './shell.js';

const GLASS_TINTS = [[1.3, 0.85, 0.35], [0.45, 0.7, 1.2], [0.5, 1.0, 0.55], [1.2, 0.45, 0.3], [1.0, 0.95, 0.7]];

function pane(b, R, x0, y0, x1, y1, z, axis = 'x') {
  const t = GLASS_TINTS[Math.floor(R() * GLASS_TINTS.length)];
  b.push().group(GROUP.GLASS).flags(FLAG.NOCAST).tint(...t).mat(0);
  if (axis === 'x') b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); else b.quad([z, y0, x1], [z, y0, x0], [z, y1, x0], [z, y1, x1]);
  b.pop();
}

export function buildWindows(b, lib, S) {
  const R = rng(515), F = lib.flora;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  S.panesBroken = [];
  for (const s of [1, -1]) {
    // ---------------- great south window of the transept (x 20.5..32.5, y 1.4..19.6, wall z -0.75..0.75)
    const W = { x0: 20.5, x1: 32.5, y0: 1.4, y1: 19.6 };
    b.push(); if (s < 0) b.scale(-1, 1, 1);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.88).lm(6);
    const fins = []; for (let x = W.x0 + 1.5; x < W.x1 - 0.1; x += 1.5) fins.push(x);
    for (const x of fins) b.box(x - 0.11, W.y0 - 0.02, -0.55, x + 0.11, W.y1 + 0.02, 0.45);
    const bars = []; for (let y = W.y0 + 2.2; y < W.y1 - 0.3; y += 2.2) bars.push(y);
    for (const y of bars) b.box(W.x0 - 0.02, y - 0.09, -0.45, W.x1 + 0.02, y + 0.09, 0.35);
    // a ring across the grid (centre 26.5, 11.3), 24 chord blocks
    { const cx = 26.5, cy = 11.3, r0 = 3.15, r1 = 3.5, n = 28;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
        const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        const [i0, o0, o1, i1] = [p(r0, a0), p(r1, a0), p(r1, a1), p(r0, a1)];
        // in the x-y plane, extruded along z: use hexa with explicit corners
        G.hexa(b, [[i0[0], i0[1], -0.5], [o0[0], o0[1], -0.5], [o0[0], o0[1], 0.4], [i0[0], i0[1], 0.4], [i1[0], i1[1], -0.5], [o1[0], o1[1], -0.5], [o1[0], o1[1], 0.4], [i1[0], i1[1], 0.4]].map((q) => q), '');
      } }
    // inner reveal of the opening: a bronze frame strip
    b.mat(MAT.BRONZE).tint(0.6, 0.55, 0.45).lm(0);
    b.box(W.x0, W.y0 - 0.06, -0.3, W.x1, W.y0 + 0.02, 0.3);
    // surviving panes (most are gone: their glass and lead lie on the floor below)
    const xs = [W.x0, ...fins, W.x1], ys = [W.y0, ...bars, W.y1];
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < ys.length - 1; k++) {
      const keep = R() < (k > 4 ? 0.4 : 0.14);
      if (keep) pane(b, R, xs[i] + 0.11, ys[k] + 0.09, xs[i + 1] - 0.11, ys[k + 1] - 0.09, -0.2);
      else S.panesBroken.push([s * (xs[i] + xs[i + 1]) / 2, (ys[k] + ys[k + 1]) / 2]);
    }
    b.pop();
    // ivy grown in through the lower part of the east window: a mat over the lattice, outside face, casting leaf shadows inside
    if (s > 0 && F) {
      F.ivyOnWall(b, { origin: [W.x1 + 0.6, -0.6, -0.8], right: [-1, 0, 0], up: [0, 1, 0], width: 6.8, height: 11.5, seed: 41, density: 0.9, coverage: 0.75, leafSize: 1.3, maxCards: 1600 });
      F.ivyOnWall(b, { origin: [W.x0 - 1.4, -0.6, 0.77], right: [1, 0, 0], up: [0, 1, 0], width: 3.4, height: 9, seed: 43, density: 0.8, coverage: 0.6, leafSize: 1.1, maxCards: 700 });
    }
    if (s < 0 && F) F.ivyOnWall(b, { origin: [-W.x0 - 0.2, -0.6, -0.8], right: [-1, 0, 0], up: [0, 1, 0], width: 4.5, height: 7, seed: 47, density: 0.7, coverage: 0.6, leafSize: 1.2, maxCards: 700 });

    // ---------------- transept end window (x 34..35.5, z 5.5..12.25, y 6..21)
    b.push(); if (s < 0) b.scale(-1, 1, 1);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.92, 0.9, 0.86).lm(6);
    for (let z = 5.5 + 1.35; z < 12.2; z += 1.35) b.box(34.2, 5.98, z - 0.1, 35.3, 21.02, z + 0.1);
    for (let y = 7.5; y < 20.9; y += 1.5) b.box(34.35, y - 0.08, 5.48, 35.15, y + 0.08, 12.27);
    for (let z = 5.5; z < 12.2; z += 1.35) for (let y = 6; y < 20.9; y += 1.5) if (R() < 0.12) pane(b, R, z + 0.1, y + 0.08, Math.min(12.25, z + 1.35) - 0.1, y + 1.42, 34.8, 'z');
    // ---------------- choir aisle windows (x 17..18.5), ground and gallery
    for (const zc of [27.1, 34.4]) for (const [y0, y1] of [[1.5, 7.2], [13.0, 18.6]]) {
      b.box(17.55, y0 - 0.01, zc - 0.09, 18.05, y1 + 0.01, zc + 0.09);
      for (let y = y0 + 1.4; y < y1 - 0.2; y += 1.4) b.box(17.6, y - 0.07, zc - 1.41, 18.0, y + 0.07, zc + 1.41);
      if (R() < 0.6) pane(b, R, zc - 1.4, y0, zc - 0.09, Math.min(y1, y0 + 1.33), 17.8, 'z');
    }
    b.pop();
  }
  // ---------------- gallery windows over the niches (polygon walls), two mullions and three transoms each
  for (let k = 0; k < 5; k++) {
    const am = (C.ANG[k] + C.ANG[k + 1]) / 2;
    G.frame(b, C.AC[0], C.AC[1], am);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.84).lm(0);
    const x0 = C.WALL_APO_IN + 0.5, x1 = C.WALL_APO_OUT - 0.5;
    for (const t of [-0.55, 0.55]) b.box(x0, 12.99, t - 0.09, x1, 18.61, t + 0.09);
    for (const y of [14.4, 15.8, 17.2]) b.box(x0 + 0.05, y - 0.07, -C.NICHE_W, x1 - 0.05, y + 0.07, C.NICHE_W);
    b.pop();
  }
  b.pop();
}
