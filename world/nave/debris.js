// world/nave/debris.js — what fell from the vault: broken ribs, coffer slabs, the great bronze lamp ring, rubble mounds graded from
// boulders to dust, and the floor-wide scatter of chips, grit, glass and lead from the windows (swept thin along the processional line).
import { GROUP, FLAG } from '../kit.js';
import { MAT } from '../defs.js';
import { rng, rr, gauss, clamp, lerp, ss, fbm, prism, rebar, hash, PI, TAU } from './util.js';
import { prismX, PIERS, H, FT } from './shell.js';
import { floorY, holeDist, floodDepth, grid, FLOOD } from './floor.js';
import { lumps } from './falls.js';

export const RING = { x: 3.1, z: -41.2, r: 2.7 };
export const PILES = [
  { x: 5.6, z: -33.2, rx: 2.4, rz: 1.9, h: 0.85, seed: 3 },
  { x: -5.2, z: -5.4, rx: 2.0, rz: 1.5, h: 0.65, seed: 4 },
  { x: 6.2, z: -21.0, rx: 1.3, rz: 1.0, h: 0.45, seed: 5 },
  { x: -6.6, z: -36.0, rx: 1.1, rz: 1.3, h: 0.4, seed: 6 },
];
// footprints other modules keep clear (statues, stories)
export const KEEP = [];

/** a broken vault rib from a=[x,z] to c=[x,z]; ya/yc = bottom heights at the ends; section w x h; rebar out of broken ends */
export function rib(b, R, a, c, ya, yc, o = {}) {
  const w = o.w ?? 0.55, h = o.h ?? 0.85, L = Math.hypot(c[0] - a[0], c[1] - a[1]), ang = Math.atan2(c[1] - a[1], c[0] - a[0]);
  const pitch = Math.atan2(yc - ya, L), roll = o.roll ?? gauss(R) * 0.08;
  b.push().translate(a[0], ya, a[1]).rotY(-ang).rotZ(pitch).rotX(roll);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.92, 0.9, 0.86).lm(9);
  const sec = [[-w / 2, 0], [w / 2, 0], [w / 2, h - 0.12], [w / 2 - 0.12, h], [-w / 2 + 0.12, h], [-w / 2, h - 0.12]];
  // body (inset at the ends, where the broken ends are)
  const L2 = Math.hypot(L, yc - ya);
  prismX(b, sec.map(([z, y]) => [z, y]), 0.12, L2 - 0.12, '');
  // broken ends: rough chunks + rebar
  b.mat(MAT.CONCRETE_SPALLED).tint(0.85).lm(0);
  for (const xe of [0.12, L2 - 0.12]) {
    const s = xe < 1 ? -1 : 1;
    for (let k = 0; k < 4; k++) { const zz = rr(R, -w / 2 + 0.08, w / 2 - 0.08), yy = rr(R, 0.1, h - 0.15), rs = rr(R, 0.08, 0.16); b.blob(xe + s * rs * 0.3, yy, zz, rs, rs * 0.9, rs * 0.9, { segs: 5, jitter: 0.25, seed: k + Math.floor(R() * 99) }); }
    for (let k = 0; k < 4; k++) rebar(b, R, [xe, rr(R, 0.1, 0.3) + (k > 1 ? h - 0.4 : 0), (k % 2 ? -1 : 1) * (w / 2 - 0.07)], [s, rr(R, -0.4, 0.3), rr(R, -0.3, 0.3)], rr(R, 0.2, 0.6), 0.011, MAT.RUST_STEEL);
    b.mat(MAT.CONCRETE_SPALLED);
  }
  b.pop();
  // collider: boxes along it
  const n = Math.max(1, Math.round(L / 0.8));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(a[0], c[0], t), z = lerp(a[1], c[1], t), y = lerp(ya, yc, t); b.collide(x - w * 0.5, y, z - w * 0.5, x + w * 0.5, y + h, z + w * 0.5); }
}

/** a chunk of the coffered vault: slab with a grid of deep ribs; o.flip lays it ribs-up */
export function cofferChunk(b, R, x, z, o = {}) {
  const S = o.size ?? 2.6, n = 3, t = 0.22, d = 0.55, rw = 0.2, y = o.y ?? 0;
  b.push().translate(x, y, z).rotY(o.rot ?? 0).rotX(o.tiltX ?? 0).rotZ(o.tiltZ ?? 0);
  if (o.flip) b.translate(0, t + d, 0).rotZ(PI);
  b.mat(MAT.CONCRETE_BOARD).tint(0.85, 0.83, 0.8).lm(8);
  // slab (top in local frame = y d..d+t) with one corner broken off
  const half = S / 2, cut = rr(R, 0.5, 1.1);
  prism(b, [[-half, -half], [half, -half], [half, half - cut], [half - cut * 0.8, half], [-half, half]], d, d + t, { side: MAT.CONCRETE_SPALLED });
  // ribs below
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.9).lm(0);
  for (let i = 0; i <= n; i++) {
    const c = -half + i * S / n;
    const ci = clamp(c, -half + rw / 2, half - rw / 2);
    b.box(ci - rw / 2, 0, -half, ci + rw / 2, d + 0.01, i === n ? half - cut : half);
    b.box(-half, 0.02, ci - rw / 2, i === n ? half - cut : half, d + 0.01, ci + rw / 2);
  }
  for (let k = 0; k < 6; k++) rebar(b, R, [half - cut * rr(R, 0.1, 0.9), d + t * 0.5, half - cut * rr(R, 0.1, 0.9)], [1, rr(R, -0.3, 0.3), 1], rr(R, 0.2, 0.5), 0.009, MAT.RUST_STEEL);
  b.pop();
  b.collide(x - half * 0.9, y, z - half * 0.9, x + half * 0.9, y + (o.top ?? 0.8), z + half * 0.9);
}

/** the great bronze lamp ring, crashed: three arcs, spokes, a split hub, lamp cups, chains snaking away */
function lampRing(b, R, lib) {
  const { x, z, r } = RING, rt = 0.11;
  const arcs = [[0.15, 2.05, 0], [2.25, 4.15, 0.32], [4.35, 6.05, 0]];
  b.mat(MAT.BRONZE).tint(0.85, 0.82, 0.62).lm(0);
  for (const [a0, a1, lift] of arcs) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = lerp(a0, a1, i / 24), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const ly = lift * Math.sin(PI * i / 24) + (i < 3 && lift ? 0 : 0);   // the middle arc rides up over rubble
      pts.push([px, floorY(px, pz) + rt + ly, pz]);
    }
    b.tube(pts, rt, { segs: 8 });
    // flanges / lamp cups every ~15 deg
    for (let i = 1; i < 24; i += 2) {
      const p = pts[i]; b.push().translate(p[0], p[1] + rt * 0.6, p[2]);
      if (hash(i, a0 * 10, 3) < 0.3) b.rotZ(rr(R, 0.5, 1.4));   // knocked over
      b.lathe([[0.02, 0], [0.07, 0.03], [0.09, 0.09], [0.085, 0.11], [0.05, 0.08], [0, 0.08]], { segs: 7 }); b.pop();
    }
  }
  // hub (split in two) and spokes, bent
  b.push().translate(x - 0.2, floorY(x, z), z + 0.15).rotY(0.4);
  b.cyl(0, 0, 0, 0.45, 0.16, { segs: 14 }); b.translate(0.7, 0, 0.3).rotZ(0.25).rotX(0.1); b.cyl(0, 0.05, 0, 0.3, 0.12, { segs: 12 });
  b.pop();
  for (let k = 0; k < 6; k++) {
    if (k === 2) continue;
    const a = k / 6 * TAU + 0.3, inner = [x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5], outer = [x + Math.cos(a) * (r - 0.1), z + Math.sin(a) * (r - 0.1)];
    const mid = [lerp(inner[0], outer[0], 0.5) + gauss(R) * 0.15, lerp(inner[1], outer[1], 0.5) + gauss(R) * 0.15];
    b.tube([[inner[0], 0.14, inner[1]], [mid[0], 0.1 + R() * 0.25, mid[1]], [outer[0], 0.12, outer[1]]].map((p) => [p[0], p[1] + floorY(p[0], p[2]), p[2]]), 0.045, { segs: 6 });
  }
  // suspension chains: links as a dark rope snaking over the floor towards where it hung (north) and the snapped ends
  const dr = lib.dress;
  if (dr) for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU + 0.8, s = [x + Math.cos(a) * r, z + Math.sin(a) * r], e = [s[0] + rr(R, -2, 2), s[1] + rr(R, 2.5, 5.5)];
    const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, px = lerp(s[0], e[0], t) + Math.sin(t * 9 + k) * 0.35, pz = lerp(s[1], e[1], t); pts.push([px, floorY(px, pz) + 0.03, pz]); }
    b.mat(MAT.RUST_STEEL).tint(0.75); b.tube(pts, 0.03, { segs: 5 });
    for (let i = 0; i < pts.length; i += 1) { const p = pts[i]; b.push().translate(p[0], p[1] + 0.005, p[2]).rotY(i * 0.7).rotZ(PI / 2); b.cyl(0, -0.05, 0, 0.035, 0.1, { segs: 5, caps: false }); b.pop(); }
  }
  b.collide(x - r - 0.2, 0, z - r - 0.2, x - r + 0.25, 0.3, z + r + 0.2);
  // glass from the lamp cups
  if (dr) dr.scatterDebris(b, { x0: x - r - 1, z0: z - r - 1, x1: x + r + 1, z1: z + r + 1, yFn: (px, pz) => floorY(px, pz), density: 10, seed: 91, kinds: { glass: 4 },
    mask: (px, pz) => { const d = Math.abs(Math.hypot(px - x, pz - z) - r); return Math.exp(-d / 0.5); } });
}

export function buildDebris(b, lib) {
  const R = rng(777), dr = lib.dress;
  b.push().group(GROUP.OPAQUE).flags(0).tess(10);
  // ---- ribs
  rib(b, R, [7.2, -37.2], [2.6, -31.6], 0.05, 0.22);                          // lying over the edge of the fall
  rib(b, R, [3.25, -31.0], [1.6, -28.2], 0.15, -1.6, { w: 0.5 });              // its other half tipping into the hole
  rib(b, R, [-6.5, -38.4], [-8.0, -33.5], 0.05, 3.0);                         // foot on the floor, head leaning on the west pier
  rib(b, R, [-7.0, -4.2], [-1.4, -6.6], 0.0, 0.3, { roll: 0.3 });              // north of the flood
  rib(b, R, [5.5, -12.5], [7.6, -6.2], 0.02, 0.02, { w: 0.5, h: 0.8 });
  // ---- coffer chunks
  cofferChunk(b, R, 6.0, -25.6, { rot: 0.5, tiltX: 0.08, tiltZ: -0.18, y: 0.05, top: 1.0 });
  cofferChunk(b, R, -3.9, -9.4, { rot: -0.3, flip: true, size: 2.2, y: floorY(-3.9, -9.4), top: 0.85 });
  cofferChunk(b, R, 4.6, -16.6, { rot: 1.2, tiltX: -0.25, tiltZ: 0.1, size: 1.8, y: 0.0, top: 0.9 });
  lampRing(b, R, lib);
  // ---- rubble mounds (walkable), boulders on top
  if (dr) for (const p of PILES) {
    const pile = dr.rubblePile(b, { x: p.x, z: p.z, y: 0, rx: p.rx, rz: p.rz, h: p.h, seed: p.seed, density: 11, res: 0.2, slabs: 2, chunks: Math.round(p.rx * p.rz * 5) });
    grid(b, p.x - p.rx * 1.3, p.z - p.rz * 1.3, p.x + p.rx * 1.3, p.z + p.rz * 1.3, 0.2, (x, z) => pile.heightAt(x, z), 'rubble');
    // boulders: lumps of vault concrete with board marks, half buried
    for (let k = 0; k < Math.round(p.rx * 2); k++) {
      const a = R() * TAU, d = Math.sqrt(R()) * 0.8, bx = p.x + Math.cos(a) * d * p.rx, bz = p.z + Math.sin(a) * d * p.rz, s = rr(R, 0.25, 0.6) * (1 - d * 0.4);
      b.mat(R() < 0.7 ? MAT.CONCRETE_BOARD : MAT.CONCRETE_SPALLED).tint(rr(R, 0.8, 1.0)).lm(0);
      b.push().translate(bx, pile.heightAt(bx, bz) + s * 0.25, bz).rotY(R() * TAU).rotX(gauss(R) * 0.3);
      b.box(-s, -s * 0.5, -s * 0.7, s, s * 0.5, s * 0.7); b.pop();
      if (s > 0.38) b.collide(bx - s * 0.8, 0, bz - s * 0.8, bx + s * 0.8, pile.heightAt(bx, bz) + s * 0.7, bz + s * 0.8);
    }
  }
  // ---- the floor-wide scatter, nave: dense at pier feet, front wall, piles and the hole; thin along the processional line
  if (dr) {
    const walls = [];
    for (const c of PIERS) for (const s of [-1, 1]) { const x0 = s < 0 ? -10.25 : 7.75, x1 = s < 0 ? -7.75 : 10.25; walls.push([x0, c - 1.25, x1, c - 1.25], [x0, c + 1.25, x1, c + 1.25], [s < 0 ? x1 : x0, c - 1.25, s < 0 ? x1 : x0, c + 1.25]); }
    walls.push([-8, -55.9, 8, -55.9]);
    const lanes = [[[0.4, -55], [0.2, -40], [-0.4, -32.5], [4.4, -26.5], [4.6, -21], [0.4, -8], [0, 0]], [[-12.5, -55], [-12.8, -30], [-12.5, 0]], [[13.5, -55], [13.0, -20], [13.4, 0]]];
    const mask = (x, z) => {
      if (x > H.x0 - 0.05 && x < H.x1 + 0.05 && z > H.z0 - 0.05 && z < H.z1 + 0.05) return 0;
      if (floodDepth(x, z) > 0.07) return 0.15;                          // silted under the water: few
      let m = 1 + 2.4 * Math.exp(-holeDist(x, z) / 1.1);
      for (const p of PILES) { const d = Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz); m += 1.6 * Math.exp(-Math.max(0, d - 1) * 2.2); }
      m += 1.2 * Math.exp(-Math.hypot(x - RING.x, z - RING.z) / 3);
      return m;
    };
    const kinds = { plaster: 1.0, tileShard: 0.3, twig: 0.25, splinter: 0.15, scrap: 0.08, brick: 0.1 };
    // nave in four strips (keeps sampling local)
    const strips = [[-8, -56, 8, -42], [-8, -42, 8, -28], [-8, -28, 8, -14], [-8, -14, 8, 0]];
    strips.forEach(([x0, z0, x1, z1], i) => dr.scatterDebris(b, { x0, z0, x1, z1, yFn: (x, z) => floorY(x, z) + 0.002, density: 0.35, seed: 200 + i, kinds, mask,
      drift: { walls, width: 0.55, amp: 3.5, big: 0.5 }, lanes, laneWidth: 0.9, laneFactor: 0.15, patchiness: 0.5, clump: 0.35 }));
    // arcade strips between the piers
    for (const s of [-1, 1]) dr.scatterDebris(b, { x0: s < 0 ? -10 : 8, z0: -56, x1: s < 0 ? -8 : 10, z1: 0, yFn: (x, z) => floorY(x, z) + 0.002, density: 0.5, seed: 230 + s, kinds, drift: { walls, width: 0.5, amp: 3 } });
    // mid-size fragments (fist to forearm size) where things broke: round the mounds, along the hole's lip, at the pier feet, the rib ends
    const notHole = (x, z) => x > H.x0 - 0.1 && x < H.x1 + 0.1 && z > H.z0 - 0.1 && z < H.z1 + 0.1;
    for (const p of PILES) lumps(b, R, p.x, p.z, Math.max(p.rx, p.rz) * 1.6, Math.round(p.rx * p.rz * 9), { avoid: notHole });
    for (let k = 0; k < 14; k++) { const side = k % 4, t = R(), x = side === 0 || side === 2 ? lerp(H.x0, H.x1, t) : side === 1 ? H.x1 + 0.5 : H.x0 - 0.5, z = side === 1 || side === 3 ? lerp(H.z0, H.z1, t) : side === 0 ? H.z0 - 0.5 : H.z1 + 0.5; lumps(b, R, x, z, 0.9, 9, { avoid: notHole, size: 0.22 }); }
    for (const c of PIERS) for (const sx of [-1, 1]) if (R() < 0.6) lumps(b, R, sx * 7.55, c + gauss(R) * 0.8, 0.6, 7, { size: 0.16, sx: 0.5 });
    for (const [x, z] of [[2.6, -31.6], [-8.0, -33.5], [-1.4, -6.6], [7.6, -6.2], [RING.x, RING.z]]) lumps(b, R, x, z, 1.0, 10, { avoid: notHole, size: 0.2 });
  }
  b.pop();
}
