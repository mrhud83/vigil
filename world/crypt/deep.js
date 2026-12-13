// world/crypt/deep.js — (6) BELOW THE COLOSSUS. The corridor north out of the undercroft, chalked by whoever came before; the branch
// with its bronze threshold; the round chamber, perfectly swept, where a pale sphere hangs a hand's breadth above a black disc with
// nothing holding it, lit only through the slot from the secret stair's light well. A broom by the door, the sweepings in a neat cone.
import { F, TOP, UC, COR, COR_W, BR, RC, SH } from './layout.js';

const PI = Math.PI;

export function dressDeep(b, lib) {
  const { MAT, DECAL, dress, flora, rng, decalX, decalZ, decalFloor } = lib, R = rng(6161);
  const rr = (a, c) => a + (c - a) * R();
  const { cx, cz, r } = RC;
  b.push();

  // ---- the corridor: chalk arrows, candle stubs set along the east wall every few metres, a lamp on a hook, light grit
  decalX(b, DECAL.PAINT, 'ccrypt_arrow1', COR.x1, -5.0, 34.5, 0.5, 0.25, -1);
  decalX(b, DECAL.PAINT, 'ccrypt_arrow2', COR.x0, -5.1, 40.5, 0.5, 0.25, 1);
  decalX(b, DECAL.PAINT, 'ccrypt_tally', COR.x1, -4.9, 43.2, 1.0, 0.5, -1);
  decalZ(b, DECAL.PAINT, 'ccrypt_arrow1', 7.0, -5.0, COR_W.z1, 0.5, 0.25, -1);
  if (dress) {
    for (let z = 33.2; z < 45; z += 2.4) dress.clutter(b, 'candle', { x: COR.x1 - 0.12, y: F, z, seed: Math.round(z * 3), count: 1 });
    dress.clutter(b, 'lantern', { x: COR.x0 + 0.2, y: F, z: 36.5, seed: 7, state: 'stand' });
    dress.scatterDebris(b, { x0: COR.x0 + 0.03, z0: UC.z1 + 1, x1: COR.x1 - 0.03, z1: COR.z1 - 0.03, y: F, density: 6, seed: 8, kinds: { crumb: 3, chip: 2, plaster: 1, pebble: 0.5 },
      drift: { walls: [[COR.x0, UC.z1 + 1, COR.x0, COR.z1], [COR.x1, UC.z1 + 1, COR.x1, COR.z1]], width: 0.2, amp: 4 }, lanes: [[[10.25, UC.z1], [10.25, COR.z1]]], laneWidth: 0.5, laneFactor: 0.2 });
    dress.scatterDebris(b, { x0: 1.2, z0: COR_W.z0 + 0.03, x1: COR.x0, z1: COR_W.z1 - 0.03, y: F, density: 6, seed: 9, kinds: { crumb: 3, chip: 2, twig: 1, pebble: 0.5 } });
  }
  // the branch: the swept zone begins at the bronze strip; outside it, dust stops in a straight line
  if (dress) dress.scatterDebris(b, { x0: BR.x0 + 0.35, z0: BR.z0 + 0.03, x1: BR.x1, z1: BR.z1 - 0.03, y: F, density: 10, seed: 10, kinds: { crumb: 4, chip: 1 } });

  // ---- the object: a pale sphere, 1.5 m, its underside 0.45 m above the disc. Nothing holds it.
  const sr = 0.75, sy = F + 0.45 + sr;
  b.push().lm(0).mat(MAT.PAPER).tint(2, 1.86, 1.62);   // it gives its own faint light (GLOW, see world/defs.js)
  b.blob(cx, sy, cz, sr, sr, sr, { segs: 32, jitter: 0, flat: false });
  b.pop();
  b.collide(cx - sr, F + 0.4, cz - sr, cx + sr, sy + sr, cz + sr);

  // ---- the floor: the ring of glyphs on the inner travertine band, sweep marks on the outer band
  decalFloor(b, DECAL.ENGRAVED, 'ccrypt_ring', cx, F + 0.001, cz, 4.9, 4.9, 0);
  for (let k = 0; k < 5; k++) { const a = PI * 0.2 + k * 1.21, rad = rr(4.3, 4.7); decalFloor(b, DECAL.PAINT, 'ccrypt_sweep', cx + Math.cos(a) * rad, F + 0.001, cz + Math.sin(a) * rad, 1.8, 1.8, a + PI / 2); }
  // the broom against the wall by the door, a dustpan, the sweepings in a neat cone outside the door's reveal
  {
    const bx = cx + r - 0.12, bz = cz - 1.25;
    b.push().translate(bx, F, bz).rotZ(0.22);
    b.mat(MAT.WOOD).tint(0.7, 0.6, 0.45).cyl(0, 0.22, 0, 0.014, 1.15, { segs: 6 });
    b.mat(MAT.WOOD).tint(0.5, 0.42, 0.3).box(-0.04, 0.12, -0.16, 0.04, 0.22, 0.16);
    b.mat(MAT.FABRIC).tint(0.55, 0.48, 0.35);
    for (let k = 0; k < 9; k++) { const z = -0.14 + k * 0.035; b.box(-0.035, 0.0, z - 0.008, 0.035, 0.12, z + 0.008); }
    b.pop();
    b.mat(MAT.IRON_PAINTED).tint(0.4, 0.42, 0.4);
    b.push().translate(cx + r - 0.5, F, cz + 1.15).rotY(0.4).box(-0.13, 0, -0.12, 0.13, 0.008, 0.12).box(-0.13, 0, -0.13, 0.13, 0.06, -0.12).box(-0.015, 0.03, 0.12, 0.015, 0.05, 0.3).pop();
    // the cone of sweepings in the branch, just outside the strip
    b.mat(MAT.RUBBLE).tint(0.7, 0.67, 0.62).lm(0);
    b.lathe([[0.32, 0], [0.26, 0.04], [0.16, 0.085], [0.06, 0.11], [0.0, 0.115]], { x: BR.x0 + 0.55, y: F, z: BR.z0 + 0.35, segs: 14 });
    b.lm(10);
  }
  // nothing else in the chamber. One thing on the bronze strip of the threshold: a candle, unlit, standing exactly on the line
  if (dress) dress.clutter(b, 'candle', { x: cx + r + 0.03, y: F, z: cz + 0.4, seed: 77, count: 1 });

  // ---- the shaft: leaves that have come down the eye, moss on the lowest treads, a damp stain under the eye
  if (flora) {
    flora.leafLitter(b, { centre: [SH.cx, F, SH.cz], radius: SH.r - 0.05, y: F, density: 0.5, seed: 11 });
  }
    b.pop();
}
