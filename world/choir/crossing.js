// world/choir/crossing.js — the crossing floor: an inlaid bronze diagram (four rings, thirteen spokes, bodies at their phases,
// counted glyphs) round the iron grate over the crypt shaft; fallen roof concrete from the lantern breach on its north-west quarter.
import { MAT, DECAL } from '../defs.js';
import { GROUP, FLAG, rng } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';

export const DIAG = { cx: 0, cz: 9, rings: [3.0, 4.2, 5.4, 6.6], spokes: 13 };

export function buildCrossing(b, lib, S) {
  const R = rng(1313), g = P.GRATE;
  b.push().group(GROUP.OPAQUE).flags(FLAG.NOTESS);
  // ---- the iron grate: angle frame, bars along z with gaps, cross bars
  b.mat(MAT.IRON_PAINTED).tint(0.9, 0.85, 0.8).lm(0);
  const fx0 = g.x0 - 0.12, fx1 = g.x1 + 0.12, fz0 = g.z0 - 0.12, fz1 = g.z1 + 0.12;
  b.box(fx0, -0.08, fz0, fx1, 0.0, g.z0).box(fx0, -0.08, g.z1, fx1, 0.0, fz1).box(fx0, -0.08, g.z0, g.x0, 0.0, g.z1).box(g.x1, -0.08, g.z0, fx1, 0.0, g.z1);
  b.mat(MAT.RUST_STEEL).tint(0.8, 0.75, 0.7);
  for (let x = g.x0 + 0.06; x < g.x1 - 0.02; x += 0.115) b.box(x - 0.014, -0.12, g.z0 - 0.02, x + 0.014, -0.004, g.z1 + 0.02);
  for (let z = g.z0 + 0.5; z < g.z1 - 0.2; z += 1.0) b.box(g.x0 - 0.02, -0.16, z - 0.02, g.x1 + 0.02, -0.03, z + 0.02);
  // a bent bar and a missing one near the middle; rivet heads on the frame
  b.push().translate(0.35, -0.02, 9.6).rotZ(0.08).rotX(0.05); b.box(-0.014, -0.1, -0.9, 0.014, 0.0, 0.9); b.pop();
  b.mat(MAT.IRON_PAINTED).tint(0.7, 0.66, 0.6);
  for (let i = 0; i < 28; i++) { const t = i / 28, per = 2 * (fx1 - fx0 + fz1 - fz0), d = t * per; let x, z; const w = fx1 - fx0, h = fz1 - fz0; if (d < w) { x = fx0 + d; z = fz0 + 0.06; } else if (d < w + h) { x = fx1 - 0.06; z = fz0 + d - w; } else if (d < 2 * w + h) { x = fx1 - (d - w - h); z = fz1 - 0.06; } else { x = fx0 + 0.06; z = fz1 - (d - 2 * w - h); } b.cyl(x, 0, z, 0.018, 0.012, { segs: 6 }); }
  b.floor(g.x0 - 0.1, g.z0 - 0.1, g.x1 + 0.1, g.z1 + 0.1, 0.001, { surf: 'metal' });
  // ---- bronze rings, spokes and bodies of the diagram, 4 mm proud of the marble
  b.mat(MAT.BRONZE).tint(1.05, 0.95, 0.7).lm(0);
  const { cx, cz } = DIAG, n = 72;
  for (const [ri, r] of DIAG.rings.entries()) {
    const w = ri === 3 ? 0.09 : 0.05;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      if (S.diagramGap && S.diagramGap(cx + r * Math.cos(a0), cz + r * Math.sin(a0))) continue;   // prised out by looters / under rubble
      G.quadPrism(b, G.polar(cx, cz, r - w / 2, a0), G.polar(cx, cz, r + w / 2, a0), G.polar(cx, cz, r + w / 2, a1), G.polar(cx, cz, r - w / 2, a1), -0.004, 0.004);
    }
  }
  for (let k = 0; k < DIAG.spokes; k++) {
    const a = (k / DIAG.spokes) * Math.PI * 2 + 0.11, ca = Math.cos(a), sa = Math.sin(a);
    const r0 = DIAG.rings[0], r1 = DIAG.rings[3] + (k % 3 === 0 ? 0.6 : 0.2);
    G.frame(b, cx, cz, a); b.box(r0, -0.004, -0.018, r1, 0.004, 0.018); b.pop();
    void ca; void sa;
  }
  // bodies: discs on the rings at their phases (counts 1, 3, 4, 7 — read as one, three, four, seven)
  const counts = [1, 3, 4, 7];
  DIAG.rings.forEach((r, ri) => {
    for (let j = 0; j < counts[ri]; j++) {
      const a = j / counts[ri] * Math.PI * 2 + ri * 0.7 + 0.3, [x, z] = G.polar(cx, cz, r, a), rad = 0.09 + 0.05 * (3 - ri) + (j === 0 ? 0.05 : 0);
      b.cyl(x, -0.004, z, rad, 0.01, { segs: 18 });
      if (j === 0) { b.mat(MAT.MARBLE_BLACK).tint(1.4); b.cyl(x, 0.0, z, rad * 0.55, 0.0105, { segs: 14 }); b.mat(MAT.BRONZE).tint(1.05, 0.95, 0.7); }
    }
  });
  b.pop();
  // the engraved/bronze detail of the diagram (decal), with a clear square over the grate
  if (lib.DECALS.cchoir_orrery) lib.decalFloor(b, DECAL.BRONZE, 'cchoir_orrery', cx, 0.001, cz, 14.2, 14.2, 0);
}
