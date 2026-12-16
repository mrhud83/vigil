// world/zones/hall.js — the hangar: a round hall cut into rock under a 52 m opening.
// Everything is in metres. Angles: a point at angle a and radius r is (r cos a, y, r sin a).
import { thopter } from '../thopter.js';
import { dressing } from '../dressing.js';
import { exterior } from '../exterior.js';

import { K } from '../defs.js';
export const zone = { name: 'hall', bounds: [-77 * K, -0.45 * K, -77 * K, 77 * K, 23.8 * K, 77 * K], probe: [3, 4.2, 9], fog: 1 };

const TAU = Math.PI * 2;
const P = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];

// inward-facing strip of a cylinder (facets are flat: each gets its own light-map chart)
export function ringWall(b, r, y0, y1, a0, a1, n, inward = true) {
  for (let i = 0; i < n; i++) {
    const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, u0 = p * r, u1 = q * r;
    if (inward) b.quad(P(r, p, y0), P(r, q, y0), P(r, q, y1), P(r, p, y1), [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    else b.quad(P(r, q, y0), P(r, p, y0), P(r, p, y1), P(r, q, y1), [[u1, y0], [u0, y0], [u0, y1], [u1, y1]]);
  }
}
// flat ring sector, facing up or down
export function annulus(b, r0, r1, y, a0, a1, n, up = true) {
  for (let i = 0; i < n; i++) {
    const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n;
    if (up) b.quad(P(r0, p, y), P(r0, q, y), P(r1, q, y), P(r1, p, y));
    else b.quad(P(r0, q, y), P(r0, p, y), P(r1, p, y), P(r1, q, y));
  }
}

export function build(b, lib0) {
  // drawn at its first size and set K times larger; the ground above, the loose sand and the flyer are built at true size
  const lib = { ...lib0, H: lib0.HB }, f0 = b.floors.length, p0 = b.places.length; b.push().scale(K);
  const { MAT, H, rng } = lib, R = rng(4411);
  const RH = H.R_HALL, YF = H.Y_FLOOR, NB = H.BAYS, NF = NB * 4, da = TAU / NF;
  const axisBay = (i) => { const k = ((i % NF) + NF) % NF, m = k % (NF / 4); return m < 4 || m >= NF / 4 - 4; };   // facets inside one of the four dark bays

  // ---- floor ---------------------------------------------------------------------------------
  b.mat(MAT.FLOOR).lm(6).quad([-77, YF, -77], [-77, YF, 77], [77, YF, 77], [77, YF, -77]);
  b.floors.push({ disc: true, x0: 0, z0: 0, x1: RH - 0.95, z1: 0, ya: YF, yb: YF, ax: 3, surf: 'stone' });
  // the landing disc and its three low rings
  {
    const N = 128, top = [];
    for (let i = 0; i < N; i++) top.push(P(H.R_PAD, -i / N * TAU, 0));     // clockwise seen from below = counter-clockwise from above
    b.mat(MAT.PAD).lm(9).poly(top);
    let rPrev = H.R_PAD, yPrev = 0;
    H.STEPS.forEach(([r, y], k) => {
      if (k > 0) { b.mat(MAT.PAD).lm(7); annulus(b, rPrev, r, y, 0, TAU, N, true); }
      b.floors.push({ disc: true, x0: 0, z0: 0, x1: r, z1: 0, ya: y, yb: y, ax: 3, surf: 'stone' });
      const yNext = k + 1 < H.STEPS.length ? H.STEPS[k + 1][1] : YF;
      b.mat(MAT.PAD).lm(0); ringWall(b, r, yNext, y, 0, TAU, N, false); b.lm(7);
      rPrev = r; yPrev = y;
    });
    void yPrev;
  }

  // ---- the drum wall -------------------------------------------------------------------------
  // plinth, main face, a projecting string course, upper face; the four axes are left open below the lintel
  const LINT = H.BAY.h;
  for (let i = 0; i < NF; i++) {
    const a0 = i * da, a1 = a0 + da, open = axisBay(i);
    b.mat(MAT.BLOCK).lm(5);
    if (!open) { ringWall(b, RH - 0.6, YF, 1.6, a0, a1, 1); annulus(b, RH - 0.6, RH, 1.6, a0, a1, 1, true); }
    b.mat(MAT.WALL);
    ringWall(b, RH, open ? LINT : 1.6, 12.6, a0, a1, 1);
    b.mat(MAT.CAST); annulus(b, RH - 0.5, RH, 12.6, a0, a1, 1, false); ringWall(b, RH - 0.5, 12.6, 13.5, a0, a1, 1); annulus(b, RH - 0.5, RH, 13.5, a0, a1, 1, true);
    b.mat(MAT.WALL); ringWall(b, RH, 13.5, H.Y_T2, a0, a1, 1);
  }
  // pilasters on every bay line, each carrying a ceiling rib
  for (let k = 0; k < NB; k++) {
    const a = k * TAU / NB, axis = k % (NB / 4) === 0, jamb = (k % (NB / 4) === 1) || (k % (NB / 4) === NB / 4 - 1);
    b.push().rotY(-a);
    b.mat(MAT.BLOCK).lm(5);
    const deep = axis || jamb ? 62.2 : RH + 0.4;
    b.box(RH - 1.15, YF, -0.95, deep, H.Y_T1, 0.95, '-y+y');
    b.box(RH - 1.35, YF, -1.15, RH + 0.4, 0.75, 1.15, '-y');                // base block
    b.mat(MAT.CAST).box(RH - 1.5, H.Y_T1 - 0.7, -1.2, RH + 0.4, H.Y_T1, 1.2, '+y');   // capital
    b.mat(MAT.CAST).lm(4).box(H.R_T2 - 0.2, H.Y_T1, -0.7, RH + 0.4, H.Y_T2 + 0.1, 0.7, '+y');   // rib
    b.pop();
    b.collide(Math.cos(a) * (RH - 0.35) - 1.2, YF, Math.sin(a) * (RH - 0.35) - 1.2, Math.cos(a) * (RH - 0.35) + 1.2, 8, Math.sin(a) * (RH - 0.35) + 1.2);
  }

  // ---- the four bays (dark side halls on the axes) ---------------------------------------------
  const BW = H.BAY.w, BD = H.BAY.d, X0 = 61.0, X1 = X0 + BD, YC = LINT + 1.4;
  for (let q = 0; q < 4; q++) {
    const a = q * TAU / 4;
    b.push().rotY(-a);
    b.mat(MAT.BLOCK).lm(4);
    // reveals through the thickness of the wall: jambs and lintel soffit
    for (const s of [-1, 1]) {
      const xa = Math.sqrt(RH * RH - BW * BW);
      if (s > 0) b.quad([X0, YF, BW], [xa, YF, BW], [xa, LINT, BW], [X0, LINT, BW]); else b.quad([xa, YF, -BW], [X0, YF, -BW], [X0, LINT, -BW], [xa, LINT, -BW]);
    }
    for (let i = -4; i < 4; i++) {
      const p = i * da, qq = p + da, z0 = Math.max(-BW, Math.min(BW, RH * Math.sin(p))), z1 = Math.max(-BW, Math.min(BW, RH * Math.sin(qq)));
      b.quad([RH * Math.cos(p), LINT, RH * Math.sin(p)], [X0, LINT, z0], [X0, LINT, z1], [RH * Math.cos(qq), LINT, RH * Math.sin(qq)]);
    }
    // the room: five slabs, faces seen from inside only
    b.quad([X0, LINT, BW], [X0, LINT, -BW], [X0, YC, -BW], [X0, YC, BW]);                    // above the lintel, facing in
    b.quad([X1, YF, -BW], [X1, YF, BW], [X1, YC, BW], [X1, YC, -BW]);                          // back
    b.quad([X1, YF, BW], [X0, YF, BW], [X0, YC, BW], [X1, YC, BW]);                             // +z side (faces -z)
    b.quad([X0, YF, -BW], [X1, YF, -BW], [X1, YC, -BW], [X0, YC, -BW]);                        // -z side
    b.mat(MAT.CAST).quad([X0, YC, BW], [X0, YC, -BW], [X1, YC, -BW], [X1, YC, BW]);            // ceiling
    // deep cross beams under the ceiling and a low dado: something for the dim light to catch
    for (let x = X0 + 3; x < X1 - 1; x += 3.6) b.mat(MAT.CAST).box(x, YC - 1.0, -BW, x + 0.9, YC, BW, '+y-z+z');
    b.mat(MAT.BLOCK).box(X1 - 0.5, YF, -BW, X1, 1.4, BW, '-y+x-z+z');
    b.pop();
    // walkable: the room and the passage through the wall
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    const rx0 = c ? Math.min(c * 58, c * (X1 - 0.6)) : -BW + 0.1, rx1 = c ? Math.max(c * 58, c * (X1 - 0.6)) : BW - 0.1, rz0 = s ? Math.min(s * 58, s * (X1 - 0.6)) : -BW + 0.1, rz1 = s ? Math.max(s * 58, s * (X1 - 0.6)) : BW - 0.1;
    b.floor(rx0, rz0, rx1, rz1, YF, { surf: 'stone' });
    // the central pier
    const px = c * 60.6, pz = s * 60.6; b.collide(px - (c ? 1.7 : 1.0), YF, pz - (s ? 1.7 : 1.0), px + (c ? 1.7 : 1.0), 8, pz + (s ? 1.7 : 1.0));
  }

  // ---- ceiling ---------------------------------------------------------------------------------
  b.mat(MAT.CAST).lm(4);
  annulus(b, H.R_T2, RH, H.Y_T2, 0, TAU, NF, false);                         // outer tier, between the ribs
  ringWall(b, H.R_T2, H.Y_T1, H.Y_T2, 0, TAU, NF, false);                    // ring beam, outer face
  annulus(b, H.R_T1, H.R_T2, H.Y_T1, 0, TAU, NF, false);                     // first tier
  ringWall(b, H.R_T1, H.Y_LIP, H.Y_T1, 0, TAU, NF, false);                   // collar, outer face

  // ---- the shaft of the opening: courses stepping outwards as they rise, each broken into blocks ----
  const ND = 144, dd = TAU / ND;
  let lipR = null;
  H.TIERS.forEach(([r, y0, y1], k) => {
    // block layout of this course: runs of facets, each run set forward by 0, 0.38 or 0.76 m
    const off = new Float32Array(ND); let i = Math.floor(R() * 5);
    const first = i; let n = 0;
    while (n < ND) { const run = 3 + Math.floor(R() * 7), o = [0, 0, 0.38, 0.38, 0.76][Math.floor(R() * 5)] * (k === 0 ? 0.8 : 1); for (let j = 0; j < run && n < ND; j++, n++) off[(first + n) % ND] = o; }
    void i;
    const rNext = k + 1 < H.TIERS.length ? H.TIERS[k + 1][0] : r + 1.3;
    for (let f = 0; f < ND; f++) {
      const a0 = f * dd, a1 = a0 + dd, rr = r - off[f], prev = r - off[(f + ND - 1) % ND];
      b.mat(MAT.CAST).lm(5); ringWall(b, rr, y0, y1, a0, a1, 1);
      // split course line: a shallow reveal two thirds of the way up the taller courses
      b.lm(4); b.quad(P(rr, a0, y1), P(rr, a1, y1), P(rNext + 0.05, a1, y1), P(rNext + 0.05, a0, y1));           // ledge on top
      if (r - rr > 0.01) b.quad(P(rr, a0, y0), P(r + 0.05, a0, y0), P(r + 0.05, a1, y0), P(rr, a1, y0));          // underside of a block set forward
      if (Math.abs(prev - rr) > 0.01) {        // return face between two blocks
        const lo = Math.min(prev, rr), hi = Math.max(prev, rr);
        b.lm(5);
        if (prev > rr) b.quad(P(hi, a0, y0), P(lo, a0, y0), P(lo, a0, y1), P(hi, a0, y1)); else b.quad(P(lo, a0, y0), P(hi, a0, y0), P(hi, a0, y1), P(lo, a0, y1));
      }
    }
    if (k === 0) lipR = off;
  });
  // collar soffit: from the lip (following the blocks of the first course) out to the first tier
  b.mat(MAT.CAST).lm(5);
  for (let f = 0; f < ND; f++) { const a0 = f * dd, a1 = a0 + dd, rr = H.R_OC - lipR[f]; b.quad(P(rr, a1, H.Y_LIP), P(rr, a0, H.Y_LIP), P(H.R_T1, a0, H.Y_LIP), P(H.R_T1, a1, H.Y_LIP)); }

  // ---- what stands in it ------------------------------------------------------------------------
  b.pop();
  for (const f of b.floors.slice(f0)) for (const k of ['x0', 'z0', 'x1', 'z1', 'ya', 'yb']) f[k] *= K;
  exterior(b, lib0);
  dressing(b, lib0);
  thopter(b, lib0);

  // ---- places -------------------------------------------------------------------------------------
  b.place('The floor', -38, 30, 0, 3.0, 0, YF + 0.3);
  b.place('Under the opening', 13, -15, -2, 2.2, 3, 0.3);
  b.place('West bay', -63, 4, 0, 6, 0, YF + 0.3);
  b.place('By the wall', 22, 52, -6, 9, -10, YF + 0.3);
  for (const p of b.places.slice(p0)) { p.at = p.at.map((v) => v * K); p.look = p.look.map((v) => v * K); if (p.y > 0.31 || p.y < 0.29) p.y = (p.y - 0.3) * K + 0.3; }
}
