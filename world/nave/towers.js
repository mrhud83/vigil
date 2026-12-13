// world/nave/towers.js — the two tower bases (x ±10.5..18.5, z -66..-57.5) below y 10.2: 1.3 m walls with sun slits, the door from the
// aisle, and the lower flights of the newel stairs: 60 winders of 0.17 m round a 0.45 m newel, three turns from the floor to the landing at
// exactly y 10.2 in the tower's north-east (east tower; mirrored in the west). The east stair is climbable to the landing; the west one is
// choked by a fallen upper landing slab and masonry wedged across the well at about y 4.5.
import { GROUP, FLAG } from '../kit.js';
import { MAT } from '../defs.js';
import { P } from '../plan.js';
import { rng, rr, gauss, clamp, prism, splitPoly, polyArea, centroid, shrink, rebar, hash, PI, TAU } from './util.js';
import { TOP, FT } from './shell.js';

export const STAIR = { n: 60, rise: 0.17, step: 18, start: 82, newel: 0.45, thick: 0.42 };
const D2R = PI / 180;

// wall slab along one axis with rectangular holes. axis 'x': runs a0..a1 in x, thickness t0..t1 in z; holes [{a0,a1,y0,y1}]
export function holedWall(b, axis, a0, a1, t0, t1, y0, y1, holes = []) {
  const cuts = [...new Set([a0, a1, ...holes.flatMap((h) => [h.a0, h.a1])])].sort((p, q) => p - q);
  for (let i = 0; i < cuts.length - 1; i++) {
    const ca = cuts[i], cb = cuts[i + 1]; if (cb - ca < 1e-4) continue;
    const hs = holes.filter((h) => h.a0 < cb - 1e-4 && h.a1 > ca + 1e-4).sort((p, q) => p.y0 - q.y0);
    let y = y0;
    const put = (ya, yb) => { if (yb - ya < 1e-4) return; if (axis === 'x') b.box(ca, ya, t0, cb, yb, t1); else b.box(t0, ya, ca, t1, yb, cb); };
    for (const h of hs) { put(y, h.y0); y = h.y1; }
    put(y, y1);
  }
}

export function buildTowers(b, lib) {
  b.push().group(GROUP.OPAQUE).flags(0).tess(3);
  for (const s of [-1, 1]) tower(b, s, lib);
  b.pop();
}

function tower(b, s, lib) {
  const R = rng(s > 0 ? 311 : 313);
  const X = (a, c) => (s < 0 ? [-c, -a] : [a, c]);
  const TD = P.TOWER_DOOR, yb = -2.8;
  const [ox0, ox1] = X(10.5, 18.5), [ix0, ix1] = X(11.8, 17.2);
  const zS0 = -66, zS1 = -64.7, zN0 = -58.8, zN1 = -57.5;
  b.mat(MAT.CONCRETE_BOARD).tint(s < 0 ? 0.9 : 0.95, s < 0 ? 0.89 : 0.93, s < 0 ? 0.87 : 0.9).lm(6);
  // south wall with two slits (the sun comes through these, north across the stair)
  const slitX = s < 0 ? [[-16.15, -15.9], [-12.85, -12.6]] : [[12.6, 12.85], [15.9, 16.15]];
  holedWall(b, 'x', ox0, ox1, zS0, zS1, yb, TOP, slitX.flatMap(([a, c]) => [{ a0: a, a1: c, y0: 1.6, y1: 4.3 }, { a0: a, a1: c, y0: 5.6, y1: 8.8 }]));
  // north wall (against the front wall) with the door from the aisle
  const [d0, d1] = X(TD.x0, TD.x1);
  holedWall(b, 'x', ox0, ox1, zN0, zN1, -0.6, TOP, [{ a0: d0, a1: d1, y0: -0.6, y1: TD.h }]);
  // outer side wall (east for the east tower): two slits; porch-side wall: one high slit
  const outerX = s < 0 ? [ox0, ix0] : [ix1, ox1], innerX = s < 0 ? [ix1, ox1] : [ox0, ix0];
  holedWall(b, 'z', zS1, zN0, outerX[0], outerX[1], yb, TOP, [{ a0: -62.3, a1: -62.05, y0: 3.0, y1: 6.2 }, { a0: -60.3, a1: -60.05, y0: 6.8, y1: 9.6 }]);
  holedWall(b, 'z', zS1, zN0, innerX[0], innerX[1], -2.6, TOP, [{ a0: -62.0, a1: -61.75, y0: 4.2, y1: 7.4 }]);
  // slit reveals: splayed sills (travertine) so the slits read from inside
  b.mat(MAT.TRAVERTINE).tint(0.8).lm(0);
  for (const [a, c] of slitX) for (const y of [1.6, 5.6]) b.box(a - 0.08, y - 0.06, zS1 - 0.02, c + 0.08, y, zS1 + 0.18);
  // floor of the tower: concrete slab and a worn travertine paving
  b.mat(MAT.CONCRETE_ROUGH).tint(0.75).lm(2);
  b.box(ix0, -0.6, zS1, ix1, FT, zN0, '-y');
  pavingTower(b, s, ix0, ix1, zS1, zN0, R);
  b.floor(d0 + 0.02, zN0 - 0.05, d1 - 0.02, -55.95, 0, { surf: 'stone' });   // through the door
  stair(b, s, R, lib);
  // pigeons' tower: sticks, feathers-ish chips, droppings (light debris) on the floor and treads
  const dr = lib.dress;
  if (dr) {
    dr.scatterDebris(b, { x0: ix0 + 0.1, z0: zS1 + 0.1, x1: ix1 - 0.1, z1: zN0 - 0.1, y: 0.0, density: 45, seed: s > 0 ? 71 : 72,
      kinds: { twig: 4, crumb: 3, chip: 2, pebble: 1.5, plaster: 1.5, splinter: 1, stoneChip: 0.5 },
      drift: { walls: [[ix0, zS1, ix1, zS1], [ix0, zN0, ix1, zN0], [ix0, zS1, ix0, zN0], [ix1, zS1, ix1, zN0]], width: 0.4, amp: 3 },
      mask: (x, z) => (onStairFoot(s, x, z) ? 0 : 1) });
  }
}

function pavingTower(b, s, x0, x1, z0, z1, R) {
  for (let x = x0; x < x1 - 1e-6; x += 0.9) for (let z = z0; z < z1 - 1e-6; z += 0.9) {
    const xa = x + 0.004, xb = Math.min(x + 0.9, x1) - 0.004, za = z + 0.004, zb = Math.min(z + 0.9, z1) - 0.004;
    if (hash(Math.round(x * 10), Math.round(z * 10), s + 5) < 0.15) continue;
    b.mat(MAT.TRAVERTINE).tint(0.78 + 0.1 * R(), 0.76 + 0.08 * R(), 0.7).lm(8);
    b.push().translate((xa + xb) / 2, 0, (za + zb) / 2).rotX(gauss(R) * 0.006).rotZ(gauss(R) * 0.006);
    b.box(xa - (xa + xb) / 2, FT - 0.02 - (xa + xb) / 2 * 0, za - (za + zb) / 2, xb - (xa + xb) / 2, 0, zb - (za + zb) / 2, '-y'); b.pop();
  }
}

// ---------------------------------------------------------------- the newel stair
const centreOf = (s) => [s * 14.5, -61.75];
const WALL = (s) => (s < 0 ? { x0: -17.2, x1: -11.8 } : { x0: 11.8, x1: 17.2 });
// point where the ray from the centre at angle th (world: x = cx + s cos th, z = cz + sin th) meets the well walls
function wallHit(s, th) {
  const [cx, cz] = centreOf(s), dx = s * Math.cos(th), dz = Math.sin(th), W = WALL(s), zs0 = -64.7, zs1 = -58.8;
  let t = 1e9;
  if (dx > 1e-9) t = Math.min(t, (W.x1 - cx) / dx); else if (dx < -1e-9) t = Math.min(t, (W.x0 - cx) / dx);
  if (dz > 1e-9) t = Math.min(t, (zs1 - cz) / dz); else if (dz < -1e-9) t = Math.min(t, (zs0 - cz) / dz);
  return t;
}
const pt = (s, th, r) => { const [cx, cz] = centreOf(s); return [cx + s * Math.cos(th) * r, cz + Math.sin(th) * r]; };
/** outline of the region of the well between angles tha, thb (radians, tha > thb) and radii r0..r1 (r1 = Infinity: to the wall) */
function sector(s, tha, thb, r0, r1 = Infinity) {
  const out = [], steps = 6;
  for (let i = 0; i <= steps; i++) { const th = tha + (thb - tha) * i / steps; out.push(pt(s, th, Math.min(r1, wallHit(s, th)))); }
  // corners of the well inside the sector (when going to the wall)
  if (r1 === Infinity) {
    const [cx, cz] = centreOf(s), W = WALL(s);
    const corners = [[W.x0, -64.7], [W.x1, -64.7], [W.x1, -58.8], [W.x0, -58.8]];
    for (const c of corners) {
      let th = Math.atan2(c[1] - cz, s * (c[0] - cx)); while (th > tha) th -= TAU; while (th < thb) th += TAU;
      if (th < tha && th > thb) out.push([c[0], c[1], th]);
    }
  }
  out.push(pt(s, thb, r0), pt(s, tha, r0));
  // convex hull in angular order around the centroid
  const c = centroid(out.map((p) => [p[0], p[1]]));
  const uniq = []; for (const p of out) if (!uniq.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-4)) uniq.push([p[0], p[1]]);
  return hull(uniq);
}
function hull(pts) {
  const p = pts.slice().sort((a, c) => a[0] - c[0] || a[1] - c[1]), cr = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-12) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-12) up.pop(); up.push(q); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const CAP_Z = -60.45;
const thOf = (k) => (STAIR.start - STAIR.step * k) * D2R;   // tread k spans thOf(k) .. thOf(k+1)
function onStairFoot(s, x, z) {   // floor area covered by the solid lower treads (not the open NW part under the upper flight)
  const [cx, cz] = centreOf(s); let th = Math.atan2(z - cz, s * (x - cx)) / D2R; if (th < 0) th += 360;
  return !(th > 82 && th < 190);
}

function stair(b, s, R, lib) {
  const [cx, cz] = centreOf(s), S = STAIR, choke = s < 0;
  // newel
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.85).lm(0);
  b.cyl(cx, -0.1, cz, S.newel + 0.02, TOP + 0.1, { segs: 16, caps: false });
  b.collide(cx - S.newel, 0, cz - S.newel, cx + S.newel, TOP, cz + S.newel);
  // treads
  for (let k = 0; k < S.n; k++) {
    const tha = thOf(k), thb = thOf(k + 1), yTop = S.rise * (k + 1);
    const capped = k >= 49;   // under the HEIGHTS landing / steps (solid from 10.2 north of z -60.4): the top half-turn keeps clear of them
    const cap = (pp) => (capped && pp ? (splitPoly(pp, [0, CAP_Z], [1, 0])[0] || null) : pp);
    const poly = cap(sector(s, tha, thb, S.newel - 0.02));
    if (!poly || poly.length < 3) continue;
    const solid = k <= 13, y0 = solid ? -0.05 : yTop - S.thick;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.88 + 0.06 * hash(k, s), 0.86, 0.82).lm(8).tess(3);
    prism(b, poly, y0, yTop - 0.04, { skip: solid ? '-y' : '' });
    // travertine tread slab with a nosing, worn in the middle of the walking line
    const nose = cap(sector(s, tha + 0.6 * D2R, thb, S.newel + 0.01, Infinity));
    if (!nose || nose.length < 3) { b.tess(3); continue; }
    b.mat(MAT.TRAVERTINE).tint(0.85 + 0.1 * hash(s, k), 0.83, 0.76);
    prism(b, shrink(nose, 0.01), yTop - 0.05, yTop, { skip: '-y' });
    b.tess(3);
  }
  // landing slab at y 10.2 in the NE quadrant (plan), clipped clear of the last tread
  {
    const [lx0, lx1] = s < 0 ? [-17.2, -14.5] : [14.5, 17.2];
    let land = [[lx0, -61], [lx1, -61], [lx1, -58.8], [lx0, -58.8]];
    const th = thOf(S.n - 1 + 1) /* = start */, dir = [s * Math.cos(th), Math.sin(th)];
    const [l, r] = splitPoly(land, [cx, cz], dir); land = (s > 0 ? l : r) || land;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.88).lm(4); prism(b, land, TOP - 0.4, TOP - 0.05, { skip: '' });
    b.mat(MAT.TRAVERTINE).tint(0.85).lm(6); prism(b, land, TOP - 0.05, TOP, { skip: '-y' });
    b.floor(Math.min(lx0, lx1) + (s < 0 ? 0.05 : 0), -61, Math.max(lx0, lx1) - (s > 0 ? 0.05 : 0), -58.85, TOP, { surf: 'stone' });
  }
  // walkable: the open floor under the upper flight (NW), then sub-sectors of every tread (small boxes, so neighbours only overlap by one tread)
  {
    const [a, c] = s < 0 ? [-14.5, -11.85] : [11.85, 14.5];
    b.floor(a, -61.75, c, -58.85, 0, { surf: 'stone' });
    const [a2, c2] = s < 0 ? [-14.95, -14.5] : [14.5, 14.95]; b.floor(a2, -61.3, c2, -58.85, 0, { surf: 'stone' });   // up to the first tread (whose floors overlap it, higher)
  }
  const last = choke ? 21 : S.n - 1;
  for (let k = 0; k <= last; k++) {
    const tha = thOf(k), thb = thOf(k + 1), yTop = S.rise * (k + 1);
    for (let h = 0; h < 2; h++) {
      const ta = tha + (thb - tha) * h / 2, tb = tha + (thb - tha) * (h + 1) / 2;
      for (let r0 = S.newel; r0 < 4.1; r0 += 0.45) {
        const pp = sector(s, ta, tb, r0, r0 + 0.45);
        if (!pp || pp.length < 3 || polyArea(pp) < 0.004) continue;
        // drop parts beyond the walls
        const W = WALL(s); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
        for (const p of pp) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
        x0 = Math.max(x0, W.x0 + 0.05); x1 = Math.min(x1, W.x1 - 0.05); z0 = Math.max(z0, -64.65); z1 = Math.min(z1, k >= 49 ? CAP_Z : -58.85);
        if (x1 - x0 < 0.02 || z1 - z0 < 0.02) continue;
        b.floor(x0, z0, x1, z1, yTop, { surf: 'stone' });
      }
    }
  }
  // wear: a hollow worn into the treads along the walking line — drawn as darker travertine strips is enough; plus a bronze handrail on the wall
  b.mat(MAT.BRONZE).tint(0.6, 0.62, 0.55).lm(0);
  const rail = [];
  for (let k = 0; k <= S.n; k += 0.5) { const th = thOf(k) - 0.5 * S.step * D2R, r = wallHit(s, th) - 0.07; const p = pt(s, th, r); rail.push([p[0], S.rise * (k + 1) + 0.92, p[1]]); }
  for (let i = 0; i < rail.length - 1; i += 2) {
    const seg = rail.slice(i, i + 3); if (seg.length < 2) break;
    if (choke && i > 46 && i < 70) continue;               // torn away in the collapse
    if (hash(i, s, 9) < 0.12) continue;                    // lengths prised off
    if (seg.some((p) => p[1] > 9.3 && p[2] > CAP_Z - 0.2)) continue;   // under the HEIGHTS landing
    b.tube(seg, 0.022, { segs: 6 });
  }
  if (choke) chokeWest(b, s, R, lib);
}

// a collapsed upper landing slab and its masonry, wedged across the west well at about y 4..6 (deliberate, impassable)
function chokeWest(b, s, R, lib) {
  const [cx, cz] = centreOf(s);
  // the slab: a 4.6 x 2.4 x 0.4 slab jammed diagonally between the walls, its broken edge hanging
  b.push().translate(cx + 0.3 * s, 5.0, cz + 0.2).rotY(0.62).rotZ(0.32).rotX(-0.12);
  b.mat(MAT.CONCRETE_ROUGH).tint(0.82).lm(0);
  prism(b, [[-2.6, -1.25], [2.5, -1.2], [2.3, 1.1], [0.5, 1.3], [-2.4, 1.2]], -0.2, 0.2, { top: MAT.TRAVERTINE, side: MAT.CONCRETE_SPALLED });
  for (let k = 0; k < 10; k++) rebar(b, R, [rr(R, -2.4, 2.3), rr(R, -0.15, 0.15), 1.15], [rr(R, -0.3, 0.3), rr(R, -1, -0.2), 1], rr(R, 0.2, 0.7), 0.009, MAT.RUST_STEEL);
  b.pop();
  // masonry blocks heaped on the treads below it (treads 22..32) and spilling down
  b.mat(MAT.CONCRETE_ROUGH);
  for (let k = 0; k < 46; k++) {
    const kk = 21.5 + R() * 11, th = thOf(kk), r = rr(R, 0.7, 2.6), p = pt(s, th, Math.min(r, wallHit(s, th) - 0.25)), y = STAIR.rise * (Math.floor(kk) + 1);
    const sz = rr(R, 0.18, 0.55);
    b.mat(R() < 0.3 ? MAT.TRAVERTINE : MAT.CONCRETE_ROUGH).tint(rr(R, 0.7, 0.95));
    b.push().translate(p[0], y + sz * 0.4, p[1]).rotY(R() * TAU).rotX(gauss(R) * 0.4).rotZ(gauss(R) * 0.4);
    b.blob(0, 0, 0, sz, sz * rr(R, 0.5, 0.9), sz * rr(R, 0.6, 1.0), { segs: 6, jitter: 0.18, seed: k + 50 });
    b.pop();
  }
  // a broken length of the handrail and a hanging rebar curtain from the slab edge
  b.mat(MAT.RUST_STEEL);
  for (let k = 0; k < 14; k++) { const x = cx + s * rr(R, -1.8, 1.8), z = cz + rr(R, -1.5, 1.6); b.tube([[x, 5.0, z], [x + rr(R, -0.1, 0.1), 4.2, z + rr(R, -0.1, 0.1)], [x + rr(R, -0.2, 0.2), rr(R, 3.0, 3.8), z + rr(R, -0.2, 0.2)]], 0.007, { segs: 4 }); }
  // collider sealing the stair above tread 21
  const th = thOf(22.5), p = pt(s, th, 1.6); b.collide(p[0] - 1.2, 3.8, p[1] - 1.2, p[0] + 1.2, 6.0, p[1] + 1.2);
  if (lib.dress) lib.dress.scatterDebris(b, { x0: cx - 2.6, z0: cz - 2.9, x1: cx + 2.6, z1: cz + 2.9, y: 0, density: 30, seed: 77, kinds: { chip: 4, crumb: 4, plaster: 2, brick: 0.3, pebble: 1 },
    mask: (x, z) => (onStairFoot(s, x, z) ? 0 : 1) });
}
