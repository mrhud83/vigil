// world/hall.js — the temple shell (v2): nave, fin wall with exterior facade, piers, aisle, gallery structure,
// coffered roof with the breach, stepped basin, dais + monolith, the Sign wall with its oculus, the west wall
// with its three openings. Everything is closed solid: walls/slabs are boxes, the under-floor void and the
// void over the gallery ceiling are sealed, so the bake sees no leaks.
import { GROUP, FLAG, rng, V } from './kit.js';
import { MAT, DECAL, L } from './defs.js';
import { P } from './plan.js';
import { decalX, decalZ, decalFloor, decalCard } from './lib.js';

// ---------------------------------------------------------------- shared numbers
export const G = {
  X0: L.X0, X1: L.X1, ZW: L.ZW, ZP: L.ZP, ZA: L.ZA, H: L.H,
  WX: P.WEST, EX: 31.2, SZ: -11.4, NZ: 15.5, FY: -1.6, RT: 16.6,
  AY: 7.0,                 // aisle ceiling (underside of the gallery slab)
  GY: P.GALLERY_Y,         // gallery floor
  GC: 12.2,                // gallery ceiling (underside)
  GT: 12.7,                // top of gallery ceiling slab / lintel
  ZS: 9.15,                // spandrel / balustrade front plane
  ZU: 9.25,                // upper nave wall plane
  PIER: (i) => -27 + 6 * i,
  BAYS: [[-30, -28], ...Array.from({ length: 9 }, (_, i) => [-26 + 6 * i, -22 + 6 * i]), [28, 30]],
};
const { X0, X1, ZW, ZP, ZA, H, WX, EX, SZ, NZ, FY, RT } = G;

// ---------------------------------------------------------------- tiny geometry helpers (world space, auto-oriented)
const sub = V.sub, cross = V.cross, dot = V.dot;
/** quad a,b,c,d, flipped if needed so that it faces n */
export function qn(b, a, c, d, e, n, uv = null) {
  const f = cross(sub(c, a), sub(d, a));
  if (dot(f, n) >= 0) b.quad(a, c, d, e, uv); else b.quad(a, e, d, c, uv && [uv[0], uv[3], uv[2], uv[1]]);
}
export function polyN(b, pts, n) {
  const f = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  b.poly(dot(f, n) >= 0 ? pts : pts.slice().reverse());
}
export const up = (b, x0, z0, x1, z1, y) => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
export const down = (b, x0, z0, x1, z1, y) => b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
export const faceZ = (b, x0, y0, x1, y1, z, s) => s > 0 ? b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]) : b.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]);
export const faceX = (b, z0, y0, z1, y1, x, s) => s > 0 ? b.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]) : b.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]);

/**
 * vertical prism with chamfered vertical edges. c: number or [c0,c1,c2,c3] for corners (x0,z0),(x1,z0),(x1,z1),(x0,z1).
 * o.cm: per-corner material for the chamfer face; o.skip: '+y' / '-y'; o.mat side material
 */
export function cbox(b, x0, y0, z0, x1, y1, z1, c = 0.05, o = {}) {
  const cc = Array.isArray(c) ? c : [c, c, c, c], skip = o.skip || '';
  const pts = [[x0 + cc[0], z0, -1], [x1 - cc[1], z0, 1], [x1, z0 + cc[1], -1], [x1, z1 - cc[2], 2], [x1 - cc[2], z1, -1], [x0 + cc[3], z1, 3], [x0, z1 - cc[3], -1], [x0, z0 + cc[0], 0]];
  // pts[k][2]: index of the corner whose chamfer face starts at this point (>=0), or -1
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, base = b._mat;
  const ring = [];
  for (const p of pts) { const l = ring[ring.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-6) ring.push(p); }
  if (Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) ring.pop();
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, ex = q[0] - p[0], ez = q[1] - p[1];
    let n = [ez, 0, -ex]; if (n[0] * (mx - cx) + n[2] * (mz - cz) < 0) n = [-ez, 0, ex];
    const diag = Math.abs(ex) > 1e-6 && Math.abs(ez) > 1e-6;
    if (diag && o.cm) { const k = mx < cx ? (mz < cz ? 0 : 3) : (mz < cz ? 1 : 2); if (o.cm[k] != null) b.mat(o.cm[k]); }
    qn(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n);
    b.mat(base);
  }
  if (!skip.includes('+y')) { if (o.topMat != null) b.mat(o.topMat); polyN(b, ring.map((p) => [p[0], y1, p[1]]), [0, 1, 0]); b.mat(base); }
  if (!skip.includes('-y')) polyN(b, ring.map((p) => [p[0], y0, p[1]]), [0, -1, 0]);
  return b;
}

/**
 * Wall slab with rectangular openings / recesses, emitted without internal faces.
 * o: axis 'x' (wall runs along x, thickness along z) | 'z'; f front plane; n +1/-1 (direction the front faces, along the thickness axis);
 *    t thickness; u0,u1,y0,y1 extent; holes [{u0,u1,y0,y1, depth (recess depth; omit = through)}];
 *    skip: string of 'u0 u1 top bottom back front'; mats {front, back, reveal, niche, edge}
 */
export function wall(b, o) {
  const { f, n, t } = o, ax = o.axis, skip = o.skip || '', mats = o.mats || {}, base = b._mat;
  const holes = o.holes || [];
  const P3 = (u, y, w) => (ax === 'x' ? [u, y, f - n * w] : [f - n * w, y, u]);
  const NF = ax === 'x' ? [0, 0, n] : [n, 0, 0], NB = NF.map((c) => -c), NU = (s) => (ax === 'x' ? [s, 0, 0] : [0, 0, s]);
  const us = [...new Set([o.u0, o.u1, ...holes.flatMap((h) => [h.u0, h.u1])])].filter((u) => u >= o.u0 && u <= o.u1).sort((a, c) => a - c);
  const ys = [...new Set([o.y0, o.y1, ...holes.flatMap((h) => [h.y0, h.y1])])].filter((y) => y >= o.y0 && y <= o.y1).sort((a, c) => a - c);
  const NI = us.length - 1, NJ = ys.length - 1;
  // cell state: 0 solid, 1 through hole, 2 recess (depth d)
  const S = [], D = [];
  for (let i = 0; i < NI; i++) { S.push([]); D.push([]); for (let j = 0; j < NJ; j++) {
    const um = (us[i] + us[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2; let s = 0, d = 0;
    for (const h of holes) if (um > h.u0 && um < h.u1 && ym > h.y0 && ym < h.y1) { s = h.depth == null ? 1 : 2; d = h.depth ?? t; }
    S[i].push(s); D[i].push(d);
  } }
  const st = (i, j) => (i < 0 || j < 0 || i >= NI || j >= NJ ? -1 : S[i][j]);
  const M = (k) => { if (mats[k] != null) b.mat(mats[k]); else b.mat(base); };
  // front & back faces: horizontal runs per row
  for (let j = 0; j < NJ; j++) {
    for (const side of ['front', 'back']) {
      if (skip.includes(side)) continue;
      let i = 0;
      while (i < NI) {
        const ok = side === 'front' ? S[i][j] === 0 : S[i][j] !== 1;
        if (!ok) { i++; continue; }
        let k = i; while (k + 1 < NI && (side === 'front' ? S[k + 1][j] === 0 : S[k + 1][j] !== 1)) k++;
        const w = side === 'front' ? 0 : t, nn = side === 'front' ? NF : NB;
        M(side); qn(b, P3(us[i], ys[j], w), P3(us[k + 1], ys[j], w), P3(us[k + 1], ys[j + 1], w), P3(us[i], ys[j + 1], w), nn);
        i = k + 1;
      }
    }
  }
  // recess backs
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) if (S[i][j] === 2) { M('niche'); qn(b, P3(us[i], ys[j], D[i][j]), P3(us[i + 1], ys[j], D[i][j]), P3(us[i + 1], ys[j + 1], D[i][j]), P3(us[i], ys[j + 1], D[i][j]), NF); }
  // reveals and edges
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    const s = S[i][j]; if (s === 1) continue;
    const w0 = s === 2 ? D[i][j] : 0;              // a recess cell is solid only behind its back
    for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const ns = st(i + di, j + dj);
      let a = null, bb = null;                     // depth range to emit
      if (ns === -1) {
        const key = di < 0 ? 'u0' : di > 0 ? 'u1' : dj < 0 ? 'bottom' : 'top';
        if (skip.includes(key)) continue; a = w0; bb = t;
      } else if (ns === 1) { a = w0; bb = t; }
      else if (ns === 2) { const dn = D[i + di][j + dj]; if (s === 0) { a = 0; bb = dn; } else if (dn > w0) { a = w0; bb = dn; } else continue; }
      else if (ns === 0) { if (s === 2) continue; else continue; }
      if (a == null || bb - a < 1e-6) continue;
      M(ns === -1 ? 'edge' : 'reveal');
      if (di !== 0) { const u = di < 0 ? us[i] : us[i + 1]; qn(b, P3(u, ys[j], a), P3(u, ys[j], bb), P3(u, ys[j + 1], bb), P3(u, ys[j + 1], a), NU(di)); }
      else { const y = dj < 0 ? ys[j] : ys[j + 1]; qn(b, P3(us[i], y, a), P3(us[i + 1], y, a), P3(us[i + 1], y, bb), P3(us[i], y, bb), [0, dj, 0]); }
    }
  }
  // a recess cell next to a solid cell: the solid cell's reveal was emitted above (s===0, ns===2). nothing else.
  b.mat(base);
  return b;
}

// rust-ish bolt head / fixing
export function bolt(b, x, y, z, n, r = 0.025) {
  b.push(); b.mat(MAT.BRONZE).tint(0.8, 0.75, 0.7).flags(FLAG.NOTESS);
  const c = [x + n[0] * 0.012, y + n[1] * 0.012, z + n[2] * 0.012];
  b.blob(c[0], c[1], c[2], n[0] ? 0.014 : r, n[1] ? 0.014 : r, n[2] ? 0.014 : r, { segs: 6, jitter: 0.05, seed: 3, flat: false });
  b.pop();
}

// ---------------------------------------------------------------- the hall
export function buildHall(b, lib) {
  const R = rng(7), B = L.BASIN, D = L.DAIS;
  b.group(GROUP.OPAQUE).flags(0).tint(1).lm(10);

  // ================= foundation + floors =================
  b.mat(MAT.CONCRETE_ROUGH).lm(3).box(WX, FY - 0.4, SZ, EX, FY, NZ, '+y');   // only its underside + edges matter
  b.lm(4).mat(MAT.CONCRETE_ROUGH); up(b, WX, SZ, EX, NZ, FY);                 // floor of the sealed under-floor void
  buildFloors(b, R);
  buildBasin(b, R);

  // ================= south facade: plinth, parapet, fins, lintel, cornice =================
  buildSouth(b, R);
  // ================= west wall with its three openings =================
  buildWest(b, R);
  // ================= piers, aisle, spandrels, upper wall =================
  buildPiers(b, R);
  buildAisle(b, R);
  // ================= north wall (aisle level + above the gallery) =================
  buildNorth(b, R);
  // ================= east: the Sign wall =================
  buildSign(b, R);
  // ================= coffered ceiling, roof slab and breach =================
  buildRoof(b, R);
  // ================= decals that belong to the architecture =================
  buildArchDecals(b, lib);
  b.flags(0).mat(0).tess(1).tint(1).lm(10);
}

// ---------------------------------------------------------------- floors
function buildFloors(b, R) {
  const B = L.BASIN, RIM = 1.5, bx0 = B.x0 - RIM, bx1 = B.x1 + RIM, bz0 = B.z0 - RIM, bz1 = B.z1 + RIM;
  b.tess(1.5).lm(12);
  // west entry field: terrazzo framed by black marble
  b.mat(MAT.TERRAZZO).tint(1.04, 1.0, 0.95); up(b, X0, ZW + 0.5, bx0 - 0.5, ZP - 0.5, 0);
  b.mat(MAT.MARBLE_BLACK).tint(1);
  up(b, X0, ZW, bx0, ZW + 0.5, 0); up(b, X0, ZP - 0.5, bx0, ZP, 0); up(b, bx0 - 0.5, ZW + 0.5, bx0, ZP - 0.5, 0);
  // east sanctuary field: pale veined marble, framed
  b.mat(MAT.MARBLE_VEINED).tint(1.02, 1.0, 0.97); up(b, bx1 + 0.5, ZW + 0.5, X1, ZP - 0.5, 0);
  b.mat(MAT.MARBLE_BLACK).tint(1);
  up(b, bx1, ZW, X1, ZW + 0.5, 0); up(b, bx1, ZP - 0.5, X1, ZP, 0); up(b, bx1, ZW + 0.5, bx1 + 0.5, ZP - 0.5, 0);
  // the two long walks: honed dark stone with black marble cross bands at each pier line
  const bands = [-15, -9, -3, 3, 9, 15].map((c) => [c - 0.3, c + 0.3]);
  for (const [z0, z1] of [[ZW, bz0], [bz1, ZP]]) {
    let x = bx0;
    for (const [a, c] of bands) { b.mat(MAT.FLOOR_STONE).tint(0.98 + 0.06 * R(), 0.98, 0.96); up(b, x, z0, a, z1, 0); b.mat(MAT.MARBLE_BLACK).tint(1); up(b, a, z0, c, z1, 0); x = c; }
    b.mat(MAT.FLOOR_STONE).tint(1); up(b, x, z0, bx1, z1, 0);
  }
  // basin surround: travertine with an overflow channel on the long sides, black outer band
  const CH0 = 0.62, CH1 = 0.5;   // channel from 0.50 to 0.62 m outside the coping edge (coping 0.35 wide)
  b.mat(MAT.MARBLE_BLACK).tint(1);
  up(b, bx0, bz0, bx1, bz0 + 0.3, 0); up(b, bx0, bz1 - 0.3, bx1, bz1, 0); up(b, bx0, bz0 + 0.3, bx0 + 0.3, bz1 - 0.3, 0); up(b, bx1 - 0.3, bz0 + 0.3, bx1, bz1 - 0.3, 0);
  b.mat(MAT.TRAVERTINE).tint(1.0, 0.97, 0.92);
  const ix0 = bx0 + 0.3, ix1 = bx1 - 0.3, iz0 = bz0 + 0.3, iz1 = bz1 - 0.3;      // inner edge of the black band
  const cx0 = B.x0 - 0.35, cx1 = B.x1 + 0.35, cz0 = B.z0 - 0.35, cz1 = B.z1 + 0.35; // outer edge of coping
  // ends (full depth, no channel)
  up(b, ix0, iz0, cx0, iz1, 0); up(b, cx1, iz0, ix1, iz1, 0);
  // long sides: outer strip, channel, inner strip
  for (const s of [-1, 1]) {
    const zc = s < 0 ? B.z0 : B.z1, zOut = s < 0 ? iz0 : iz1, zC0 = zc + s * CH0, zC1 = zc + s * CH1, zCop = s < 0 ? cz0 : cz1;
    b.mat(MAT.TRAVERTINE).tint(1.0, 0.97, 0.92);
    up(b, cx0, Math.min(zOut, zC0), cx1, Math.max(zOut, zC0), 0);
    up(b, cx0, Math.min(zC1, zCop), cx1, Math.max(zC1, zCop), 0);
    // channel: sides + bottom
    b.mat(MAT.CONCRETE_ROUGH).tint(0.5, 0.48, 0.45);
    const za = Math.min(zC0, zC1), zb = Math.max(zC0, zC1);
    up(b, cx0, za, cx1, zb, -0.16);
    faceZ(b, cx0, -0.16, cx1, 0, za, 1); faceZ(b, cx0, -0.16, cx1, 0, zb, -1);
    faceX(b, za, -0.16, zb, 0, cx0, 1); faceX(b, za, -0.16, zb, 0, cx1, -1);
    // bronze grate segments (2 m), a few lost
    b.mat(MAT.BRONZE).tint(0.75, 0.7, 0.62).flags(FLAG.NOTESS);
    for (let x = cx0 + 0.02, k = 0; x < cx1 - 1; x += 2.0, k++) {
      if ((k * 7 + (s > 0 ? 3 : 0)) % 9 === 4) continue;
      const xe = Math.min(cx1 - 0.02, x + 1.98);
      b.box(x, -0.012, za + 0.004, xe, 0.0, za + 0.016, '-y'); b.box(x, -0.012, zb - 0.016, xe, 0.0, zb - 0.004, '-y');
      for (let xx = x + 0.06; xx < xe - 0.03; xx += 0.11) b.box(xx, -0.018, za + 0.016, xx + 0.022, -0.002, zb - 0.016, '-y');
    }
    b.flags(0);
  }
  // aisle (incl. between and behind the piers): unglazed floor tile, warm
  b.mat(MAT.TILE_FLOOR).tint(1.0, 0.95, 0.88).lm(10);
  up(b, X0, ZP, X1, ZA, 0);
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- the basin
function buildBasin(b, R) {
  const B = L.BASIN, D = L.DAIS;
  b.tess(1.2).lm(12);
  const riserMat = [MAT.TRAVERTINE, MAT.TILE_GLAZED, MAT.MOSAIC, MAT.MOSAIC], riserTint = [[0.95, 0.92, 0.86], [0.9, 1.05, 1.0], [0.9, 0.95, 1.0], [0.85, 0.9, 0.95]];
  for (let k = 0; k < B.steps; k++) {
    const a = k * B.run, yt = k === 0 ? -0.06 : -B.step * k, yb = -B.step * (k + 1);
    const x0 = B.x0 + a, x1 = B.x1 - a, z0 = B.z0 + a, z1 = B.z1 - a;
    b.mat(riserMat[k]).tint(...riserTint[k]);
    faceZ(b, x0, yb, x1, yt, z0, 1); faceZ(b, x0, yb, x1, yt, z1, -1); faceX(b, z0, yb, z1, yt, x0, 1); faceX(b, z0, yb, z1, yt, x1, -1);
    b.mat(k < B.steps - 1 ? MAT.BASIN_STONE : MAT.MOSAIC).tint(...(k < B.steps - 1 ? [1, 1, 1] : [0.85, 0.95, 1.0]));
    if (k < B.steps - 1) {
      up(b, x0, z0, x1, z0 + B.run, yb); up(b, x0, z1 - B.run, x1, z1, yb);
      up(b, x0, z0 + B.run, x0 + B.run, z1 - B.run, yb); up(b, x1 - B.run, z0 + B.run, x1, z1 - B.run, yb);
    } else up(b, x0, z0, x1, z1, yb);
  }
  // coping: travertine blocks with real joints over a rough bed; a few blocks lost
  const cx0 = B.x0 - 0.35, cx1 = B.x1 + 0.35, cz0 = B.z0 - 0.35, cz1 = B.z1 + 0.35;
  b.mat(MAT.CONCRETE_ROUGH).tint(0.55, 0.52, 0.5).lm(6);
  // bed (visible in joints and where blocks are missing): ring at y -0.06
  up(b, cx0, cz0, cx1, B.z0, -0.06); up(b, cx0, B.z1, cx1, cz1, -0.06); up(b, cx0, B.z0, B.x0, B.z1, -0.06); up(b, B.x1, B.z0, cx1, B.z1, -0.06);
  b.lm(12);
  const lost = new Set([5, 19, 33, 47, 71]); let k = 0;
  const block = (x0, z0, x1, z1) => {
    const kk = k++; if (lost.has(kk)) return;
    const hgt = 0.02 + (R() < 0.15 ? -0.012 : 0), t = 0.93 + 0.12 * R();
    b.mat(MAT.TRAVERTINE).tint(t, t * 0.97, t * 0.92);
    cbox(b, x0 + 0.004, -0.06, z0 + 0.004, x1 - 0.004, hgt, z1 - 0.004, 0.012, { skip: '-y' });
  };
  for (let x = cx0; x < cx1 - 0.01; x += 1.2) { const xe = Math.min(cx1, x + 1.2); block(x, cz0, xe, B.z0 + 0.04); block(x, B.z1 - 0.04, xe, cz1); }
  for (let z = B.z0 + 0.04; z < B.z1 - 0.05; z += 1.32) { const ze = Math.min(B.z1 - 0.04, z + 1.32); block(cx0, z, B.x0 + 0.04, ze); block(B.x1 - 0.04, z, cx1, ze); }
  // drains in the basin floor + outlet pipes in the deepest riser
  b.mat(MAT.BRONZE).tint(0.7, 0.66, 0.58).flags(FLAG.NOTESS);
  for (const x of [-12, -2, 9.5]) { b.cyl(x, -1.2, 0, 0.34, 0.015, { segs: 18 }); for (let i = -3; i <= 3; i++) b.box(x - 0.3 * Math.sqrt(1 - (i / 3.6) ** 2), -1.2, i * 0.08 - 0.015, x + 0.3 * Math.sqrt(1 - (i / 3.6) ** 2), -1.175, i * 0.08 + 0.015, '-y'); }
  b.mat(MAT.RUST_STEEL).tint(0.8, 0.6, 0.45);
  for (const [x, z, s] of [[-17.94, 1.2, 1], [-17.94, -1.4, 1]]) { b.push(); b.translate(x - 0.06 + 1.65, -1.0, z); b.rotZ(Math.PI / 2); b.cyl(0, -0.12, 0, 0.09, 0.14, { segs: 10, caps: false }); b.pop(); }
  b.flags(0);
  // dais island + plinth + monolith
  b.lm(12).tess(1.2);
  b.mat(MAT.TRAVERTINE).tint(1);
  b.box(D.x0, -1.2, D.z0, D.x1, D.y - 0.04, D.z1, '-y+x'); faceX(b, D.z0, 0, D.z1, D.y - 0.04, D.x1, 1);
  b.mat(MAT.MARBLE_BLACK); cbox(b, D.x0 - 0.04, D.y - 0.04, D.z0 - 0.04, D.x1 + 0.04, D.y, D.z1 + 0.04, 0.02, { skip: '-y' });
  b.mat(MAT.TRAVERTINE).tint(0.95, 0.92, 0.86);
  cbox(b, 16.6, D.y, -1.25, 18.4, D.y + 0.16, 1.25, 0.03, { skip: '-y' });
  cbox(b, 16.75, D.y + 0.16, -1.1, 18.25, D.y + 0.28, 1.1, 0.03, { skip: '-y' });
  b.mat(MAT.MARBLE_BLACK).tint(1);
  cbox(b, 17.22, D.y + 0.28, -0.72, 17.78, D.y + 6.4, 0.72, 0.02, { skip: '-y' });
  b.collide(17.1, 0, -0.85, 17.9, 7, 0.85);
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- south facade
function buildSouth(b, R) {
  const z0 = SZ, z1 = ZW, S0 = L.SLOT_Y0, S1 = L.SLOT_Y1;
  b.tess(1.4).lm(8);
  // plinth (down to -1.6, outside face seen from the garden) and parapet set back 0.15 above a weathered water table
  b.mat(MAT.CONCRETE_ROUGH).tint(0.92, 0.9, 0.86);
  b.box(WX, FY, z0, EX, 0.3, z1, '-y');
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9);
  b.tess(5); qn(b, [WX, 0.3, z0], [EX, 0.3, z0], [EX, 0.45, z0 + 0.15], [WX, 0.45, z0 + 0.15], [0, 0.7, -0.7]); b.tess(1.4);     // sloped water table
  b.lm(10).mat(MAT.CONCRETE_BOARD).tint(1);
  b.box(WX, 0.45, z0 + 0.15, EX, S0 - 0.08, z1, '-y-x+x+y');
  // sill: bronze-capped, sloping out
  b.mat(MAT.CONCRETE_SMOOTH).lm(12);
  b.tess(5); b.box(X0, S0 - 0.08, z0, X1, S0, z1, '-x+x');
  b.mat(MAT.BRONZE).tint(0.7, 0.62, 0.5); b.box(X0, S0 - 0.1, z1, X1, S0 + 0.012, z1 + 0.05, '-y-x+x');      // interior bronze nosing
  b.tint(1).tess(1.4);
  // end blocks (the corners of the building)
  b.mat(MAT.CONCRETE_BOARD).lm(8);
  b.box(WX, 0.3, z0, X0, H, z1, '-y+y'); b.box(X1, 0.3, z0, EX, H, z1, '-y+y');
  // fins: chamfered, proud of the parapet, cast panels with joints
  b.lm(10);
  for (let i = 0; i <= 20; i++) {
    const c = X0 + i * L.FIN_STEP, t = L.FIN_T / 2, xa = Math.max(X0, c - t), xb = Math.min(X1, c + t);
    if (xb - xa < 0.05) continue;
    const cc = [xa > c - t + 1e-6 ? 0 : 0.05, xb < c + t - 1e-6 ? 0 : 0.05, xb < c + t - 1e-6 ? 0 : 0.06, xa > c - t + 1e-6 ? 0 : 0.06];
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.97 + 0.06 * R(), 0.97, 0.95);
    const yj = [S0, 6.4, 10.3, S1];
    for (let k = 0; k < 3; k++) {
      const ya = yj[k] + (k ? 0.015 : 0), yb = yj[k + 1] - 0.015 * (k < 2 ? 1 : 0);
      cbox(b, xa, ya, z0, xb, yb, z1, cc, { skip: (k === 0 ? '-y' : '-y') + (k === 2 ? '+y' : '') });
      if (k < 2) { b.mat(MAT.CONCRETE_ROUGH).tint(0.6); b.box(xa + 0.02, yb, z0 + 0.02, xb - 0.02, yj[k + 1] + 0.015, z1 - 0.02, '-y+y'); b.mat(MAT.CONCRETE_SMOOTH).tint(1); }
    }
  }
  // lintel over the slots, cornice and roof parapet
  b.mat(MAT.CONCRETE_BOARD).lm(8);
  b.box(X0, S1, z0, X1, H, z1, '+y-x+x');
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.95).tess(5);
  b.box(WX, H, z0 - 0.6, EX, H + 0.75, z0, '');                     // cornice slab projecting over the facade
  b.mat(MAT.CONCRETE_ROUGH).tint(0.9);
  b.box(WX, H + 0.75, z0 - 0.6, EX, H + 1.35, z0 - 0.2, '-y');       // roof parapet upstand
  b.mat(MAT.BRONZE).tint(0.55, 0.5, 0.42); b.box(WX, H + 1.35, z0 - 0.64, EX, H + 1.39, z0 - 0.16, '-y');   // copper coping, oxidised
  // drip groove line under the cornice
  b.mat(MAT.BLACK); b.box(WX, H - 0.01, z0 - 0.56, EX, H, z0 - 0.52, '+y');
  // cast-iron rainwater pipes down three fins, one broken
  b.mat(MAT.IRON_PAINTED).tint(1);
  for (const [x, brk] of [[-21, 0], [-3, 1], [15, 0]]) {
    const zz = z0 - 0.13, yTop = H + 0.05, yBot = brk ? 5.2 : -0.85;
    b.push(); b.flags(FLAG.NOTESS);
    b.cyl(x, yBot, zz, 0.075, yTop - yBot, { segs: 10, caps: true });
    for (let y = yBot + 0.6; y < yTop; y += 2.2) { b.cyl(x, y, zz, 0.092, 0.07, { segs: 10 }); b.box(x - 0.03, y, zz, x + 0.03, y + 0.06, z0, '');}
    b.cyl(x, yTop - 0.05, zz, 0.15, 0.32, { segs: 10, r2: 0.09 });   // hopper head
    if (!brk) { b.push(); b.translate(x, -0.75, zz); b.rotX(-0.9); b.cyl(0, 0, 0, 0.075, 0.45, { segs: 10 }); b.pop(); }
    else { b.push(); b.translate(x + 0.4, -0.86, zz - 0.9); b.rotY(0.6); b.rotZ(Math.PI / 2 - 0.1); b.cyl(0, -0.8, 0, 0.075, 1.6, { segs: 10 }); b.pop(); }
    b.pop();
  }
  b.flags(0).tess(1).tint(1);
}

// ---------------------------------------------------------------- west wall
function buildWest(b, R) {
  const PT = P.PORTAL, AD = P.AISLE_DOOR, GD = P.GALLERY_DOOR;
  b.tess(1.4).lm(8).mat(MAT.CONCRETE_BOARD).tint(1);
  wall(b, {
    axis: 'z', f: X0, n: 1, t: X0 - WX, u0: ZW, u1: NZ, y0: FY, y1: H,
    holes: [{ u0: PT.z0, u1: PT.z1, y0: 0, y1: PT.y1 }, { u0: AD.z0, u1: AD.z1, y0: 0, y1: AD.y1 }, { u0: GD.z0, u1: GD.z1, y0: GD.y0, y1: GD.y1 }],
    skip: 'u0 top bottom', mats: { front: MAT.CONCRETE_BOARD, back: MAT.CONCRETE_BOARD, reveal: MAT.CONCRETE_SMOOTH, edge: MAT.CONCRETE_BOARD },
  });
  // thresholds: worn black marble in the portal, travertine sills in the doors (tops at the floor levels)
  b.lm(12).mat(MAT.MARBLE_BLACK).tint(1);
  up(b, WX, PT.z0, X0, PT.z1, 0.0);
  b.mat(MAT.TRAVERTINE).tint(0.9, 0.86, 0.8);
  up(b, WX, AD.z0, X0, AD.z1, 0.0); up(b, WX, GD.z0, X0, GD.z1, GD.y0);
  // portal surround on the nave face: travertine architrave, bronze inner lining
  b.mat(MAT.TRAVERTINE).tint(0.98, 0.95, 0.9).lm(10);
  cbox(b, X0, 0, PT.z0 - 0.55, X0 + 0.22, PT.y1 + 0.55, PT.z0, [0, 0.03, 0.03, 0], { skip: '-y' });
  cbox(b, X0, 0, PT.z1, X0 + 0.22, PT.y1 + 0.55, PT.z1 + 0.55, [0, 0.03, 0.03, 0], { skip: '-y' });
  cbox(b, X0, PT.y1, PT.z0, X0 + 0.22, PT.y1 + 0.55, PT.z1, [0, 0.03, 0.03, 0], {});
  b.mat(MAT.BRONZE).tint(0.75, 0.68, 0.55);
  b.box(WX + 0.2, 0, PT.z0, X0 + 0.02, PT.y1, PT.z0 + 0.05, '-y'); b.box(WX + 0.2, 0, PT.z1 - 0.05, X0 + 0.02, PT.y1, PT.z1, '-y');
  b.box(WX + 0.2, PT.y1 - 0.05, PT.z0, X0 + 0.02, PT.y1, PT.z1, '');
  // hinge pins (the gate is gone or fallen)
  for (const z of [PT.z0 + 0.12, PT.z1 - 0.12]) for (const y of [1.2, 5.5, 9.8]) b.cyl(X0 - 0.62, y - 0.2, z, 0.06, 0.4, { segs: 8 });
  // door frames: travertine with bronze lining
  for (const d of [{ ...AD, y0: 0 }, GD]) {
    b.mat(MAT.TRAVERTINE).tint(0.96, 0.93, 0.88);
    cbox(b, X0, d.y0, d.z0 - 0.32, X0 + 0.14, d.y1 + 0.32, d.z0, [0, 0.025, 0.025, 0], { skip: '-y' });
    cbox(b, X0, d.y0, d.z1, X0 + 0.14, d.y1 + 0.32, d.z1 + 0.32, [0, 0.025, 0.025, 0], { skip: '-y' });
    cbox(b, X0, d.y1, d.z0, X0 + 0.14, d.y1 + 0.32, d.z1, [0, 0.025, 0.025, 0], {});
    b.mat(MAT.BRONZE).tint(0.7, 0.64, 0.52);
    b.box(WX + 0.1, d.y0, d.z0, X0, d.y1, d.z0 + 0.035, '-y'); b.box(WX + 0.1, d.y0, d.z1 - 0.035, X0, d.y1, d.z1, '-y'); b.box(WX + 0.1, d.y1 - 0.035, d.z0, X0, d.y1, d.z1, '');
  }
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- piers
function buildPiers(b, R) {
  b.tess(1.3).lm(10);
  const spallAt = { 2: [3.4, 5.4, 3], 4: [0.6, 2.4, 0], 6: [8.6, 10.6, 2], 7: [12.0, 13.8, 1], 8: [1.2, 2.6, 3] };
  for (let i = 0; i < 10; i++) {
    const c = G.PIER(i), x0 = c - 1, x1 = c + 1, z0 = ZP, z1 = ZP + 2, tn = 0.96 + 0.08 * R();
    // base: travertine plinth with chamfer
    b.mat(MAT.TRAVERTINE).tint(0.92 * tn, 0.9 * tn, 0.85 * tn);
    cbox(b, x0 - 0.2, 0, z0 - 0.2, x1 + 0.2, 0.34, z1 + 0.2, 0.04, { skip: '-y+y' });
    qn(b, [x0 - 0.2, 0.34, z0 - 0.2], [x1 + 0.2, 0.34, z0 - 0.2], [x1, 0.46, z0], [x0, 0.46, z0], [0, 0.6, -0.8]);
    qn(b, [x1 + 0.2, 0.34, z0 - 0.2], [x1 + 0.2, 0.34, z1 + 0.2], [x1, 0.46, z1], [x1, 0.46, z0], [0.8, 0.6, 0]);
    qn(b, [x0 - 0.2, 0.34, z1 + 0.2], [x0 - 0.2, 0.34, z0 - 0.2], [x0, 0.46, z0], [x0, 0.46, z1], [-0.8, 0.6, 0]);
    qn(b, [x1 + 0.2, 0.34, z1 + 0.2], [x0 - 0.2, 0.34, z1 + 0.2], [x0, 0.46, z1], [x1, 0.46, z1], [0, 0.6, 0.8]);
    b.collide(x0 - 0.2, 0, z0 - 0.2, x1 + 0.2, 16, z1 + 0.2);
    // shaft in cast lifts with recessed joints; the slabs (gallery floor + ceiling) bear on it
    const lifts = [0.46, 2.9, 3.12, 5.0, 6.5, 8.6, 10.6, 12.0, 13.8, 15.1];
    const sp = spallAt[i];
    for (let k = 0; k < lifts.length - 1; k++) {
      const ya = lifts[k], yb = lifts[k + 1];
      if (k === 1) {   // bronze band with bolts
        b.mat(MAT.BRONZE).tint(0.78, 0.7, 0.56);
        cbox(b, x0 - 0.03, ya, z0 - 0.03, x1 + 0.03, yb, z1 + 0.03, 0.08, {});
        for (const bx of [-0.7, -0.25, 0.25, 0.7]) bolt(b, c + bx, (ya + yb) / 2, z0 - 0.03, [0, 0, -1], 0.02);
        continue;
      }
      const cc = [0.07, 0.07, 0.07, 0.07], cm = [null, null, null, null];
      let spall = false;
      if (sp && Math.abs((ya + yb) / 2 - (sp[0] + sp[1]) / 2) < 1.2) { cc[sp[2]] = 0.26; cm[sp[2]] = MAT.CONCRETE_SPALLED; spall = true; }
      b.mat(MAT.CONCRETE_SMOOTH).tint(tn, tn * 0.99, tn * 0.97);
      cbox(b, x0, ya + (k ? 0.012 : 0), z0, x1, yb - 0.012, z1, cc, { cm, skip: k ? '' : '-y' });
      // joint (recessed 1.5 cm)
      b.mat(MAT.CONCRETE_ROUGH).tint(0.55);
      if (k + 1 < lifts.length - 1 && k !== 0) b.box(x0 + 0.015, yb - 0.012, z0 + 0.015, x1 - 0.015, yb + 0.012, z1 - 0.015, '-y+y');
      if (k === 0) b.box(x0 + 0.015, yb - 0.012, z0 + 0.015, x1 - 0.015, yb, z1 - 0.015, '-y+y');
      if (spall) {   // exposed rebar in the spalled corner
        const k2 = sp[2], cxp = k2 === 0 || k2 === 3 ? x0 : x1, czp = k2 === 0 || k2 === 1 ? z0 : z1, sx = cxp === x0 ? 1 : -1, sz = czp === z0 ? 1 : -1;
        b.push(); b.mat(MAT.RUST_STEEL).tint(0.9, 0.75, 0.6).flags(FLAG.NOTESS);
        for (const [ox, oz] of [[0.07, 0.11], [0.11, 0.07]]) b.cyl(cxp + sx * ox, ya + 0.05, czp + sz * oz, 0.012, yb - ya - 0.1, { segs: 5, caps: false });
        for (let y = ya + 0.25; y < yb - 0.1; y += 0.3) { b.tube([[cxp + sx * 0.05, y, czp + sz * 0.16], [cxp + sx * 0.06, y, czp + sz * 0.06], [cxp + sx * 0.16, y, czp + sz * 0.05]], 0.006, { segs: 4 }); }
        b.pop();
      }
    }
    // capital: stepped corbel under the ceiling beams
    b.mat(MAT.CONCRETE_SMOOTH).tint(tn);
    cbox(b, x0 - 0.08, 15.1, z0 - 0.08, x1 + 0.08, 15.45, z1 + 0.08, 0.04, {});
    cbox(b, x0 - 0.18, 15.45, z0 - 0.18, x1 + 0.18, H, z1 + 0.18, 0.04, { skip: '+y' });
    // cable conduit + junction box on the nave face, lamp bracket
    b.push(); b.mat(MAT.IRON_PAINTED).tint(1).flags(FLAG.NOTESS);
    const cxx = c + 0.62;
    b.box(cxx - 0.025, 1.1, z0 - 0.05, cxx + 0.025, 15.1, z0, '');
    b.box(cxx - 0.11, 1.0, z0 - 0.09, cxx + 0.11, 1.32, z0, '');
    for (let y = 1.6; y < 15; y += 1.4) b.box(cxx - 0.045, y, z0 - 0.06, cxx + 0.045, y + 0.03, z0, '');
    b.pop();
  }
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- aisle + gallery structure (nave side)
function buildAisle(b, R) {
  const AY = G.AY, GY = G.GY, GC = G.GC, GT = G.GT, ZS = G.ZS, ZU = G.ZU;
  b.tess(1.6).lm(8);
  // gallery slab (its top face is the gallery floor, built by the gallery zone) — underside = aisle ceiling
  b.mat(MAT.CONCRETE_ROUGH).tint(0.95, 0.93, 0.9);
  const slab = (xa, xb, za, zb) => { b.box(xa, AY, za, xb, GY, zb, '+y'); };
  for (const [xa, xb] of G.BAYS) slab(xa, xb, ZS + 0.6, ZA);
  for (let i = 0; i < 10; i++) { const c = G.PIER(i); slab(c - 1, c + 1, ZP + 2, ZA); }
  // spandrel beams between piers (front face on the nave), with a moulded string course
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.98, 0.96, 0.93).lm(10);
  for (const [xa, xb] of G.BAYS) {
    b.box(xa, AY - 0.9, ZS, xb, GY, ZS + 0.6, '+y');
    b.mat(MAT.TRAVERTINE).tint(0.92, 0.89, 0.83);
    b.box(xa, GY - 0.32, ZS - 0.12, xb, GY - 0.1, ZS, '+z');
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.98, 0.96, 0.93);
  }
  // transverse beams under the gallery at each pier
  b.mat(MAT.CONCRETE_BOARD).tint(1);
  for (let i = 0; i < 10; i++) { const c = G.PIER(i); b.box(c - 0.45, AY - 0.7, ZP + 2, c + 0.45, AY, ZA, '+y-z+z'); }
  // lintel over the gallery arcade + upper nave wall + ceiling of the gallery (its underside is gallery-side but
  // the slab is one piece; the gallery zone adds its underside detail)
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.97);
  for (const [xa, xb] of G.BAYS) {
    b.box(xa, GC - 0.4, ZS, xb, GT, ZU + 0.6, '+y');
    b.mat(MAT.TRAVERTINE).tint(0.92, 0.89, 0.83); b.box(xa, GT - 0.05, ZS - 0.1, xb, GT + 0.12, ZU, '-x+x'); b.mat(MAT.CONCRETE_SMOOTH).tint(0.97);
  }
  b.mat(MAT.CONCRETE_BOARD).tint(1);
  for (const [xa, xb] of G.BAYS) b.box(xa, GT, ZU, xb, H, ZU + 0.6, '-y+y');        // clerestory wall between the piers
  b.mat(MAT.CONCRETE_ROUGH).tint(0.9).lm(5);
  for (const [xa, xb] of G.BAYS) b.box(xa, GC, ZU + 0.6, xb, GT, ZA, '+y-z');          // gallery ceiling slab
  for (let i = 0; i < 10; i++) { const c = G.PIER(i); b.box(c - 1, GC, ZP + 2, c + 1, GT, ZA, '+y'); }
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- north wall
function buildNorth(b, R) {
  b.tess(1.6).lm(8).mat(MAT.CONCRETE_BOARD).tint(1);
  // aisle level, with nine niches for the steles
  const NW = 0.9, NY0 = 0.6, NY1 = 4.1, ND = 0.55;
  const holes = []; for (let i = 0; i < 9; i++) { const c = -24 + i * 6; holes.push({ u0: c - NW, u1: c + NW, y0: NY0, y1: NY1, depth: ND }); }
  wall(b, { axis: 'x', f: ZA, n: -1, t: NZ - ZA, u0: X0, u1: X1, y0: FY, y1: G.AY, holes, skip: 'u0 u1 top', mats: { niche: MAT.CONCRETE_SMOOTH, reveal: MAT.CONCRETE_SMOOTH } });
  // gallery level: alcoves are built by the gallery zone; here the wall above the gallery ceiling
  b.lm(3); b.box(WX, G.GT, ZA, EX, H, NZ, '-y-x+x');
  // ends of the north wall (x outside the nave) at aisle/gallery level
  b.lm(5); b.box(X1, FY, ZA, EX, G.GT, NZ, '+y');
  // steles in the niches
  b.lm(10);
  for (let i = 0; i < 9; i++) {
    const c = -24 + i * 6;
    b.mat(MAT.TRAVERTINE).tint(0.95 + 0.05 * R(), 0.93, 0.88);
    cbox(b, c - 0.62, NY0, ZA + 0.14, c + 0.62, NY0 + 2.75, ZA + 0.36, 0.02, { skip: '-y' });
    cbox(b, c - 0.72, NY0, ZA + 0.06, c + 0.72, NY0 + 0.16, ZA + 0.44, 0.02, { skip: '-y' });
  }
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- east: the Sign wall
function buildSign(b, R) {
  b.tess(1.3).lm(9);
  const CY = 8.5, CR = 5.5, RD = 0.7, wz0 = ZW, wz1 = ZA, wy0 = 0, wy1 = H, OC = L.OCULUS;
  // ray shift per +x metre (towards the sun): the exterior mouth of the oculus is offset so the beam passes clean
  const sh = (dx) => [dx * 0.40 / 0.36, -dx * 0.86 / 0.36];     // [dy, dz]
  const fan = (x, cy, cz, r, z0, z1, y0, y1, nx, mat, n = 72) => {
    const angs = [];
    for (let i = 0; i < n; i++) angs.push((i / n) * Math.PI * 2);
    for (const [z, y] of [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]) angs.push((Math.atan2(y - cy, z - cz) + Math.PI * 2) % (Math.PI * 2));
    angs.sort((a, c) => a - c);
    const edge = (a) => { const dz = Math.cos(a), dy = Math.sin(a); let t = 1e9; if (dz > 1e-9) t = Math.min(t, (z1 - cz) / dz); if (dz < -1e-9) t = Math.min(t, (z0 - cz) / dz); if (dy > 1e-9) t = Math.min(t, (y1 - cy) / dy); if (dy < -1e-9) t = Math.min(t, (y0 - cy) / dy); return [cz + dz * t, cy + dy * t]; };
    b.mat(mat);
    for (let i = 0; i < angs.length; i++) {
      const a0 = angs[i], a1 = angs[(i + 1) % angs.length] + (i === angs.length - 1 ? Math.PI * 2 : 0);
      if (a1 - a0 < 1e-6) continue;
      const c0 = [cz + Math.cos(a0) * r, cy + Math.sin(a0) * r], c1 = [cz + Math.cos(a1) * r, cy + Math.sin(a1) * r], e0 = edge(a0), e1 = edge(a1);
      qn(b, [x, c1[1], c1[0]], [x, c0[1], c0[0]], [x, e0[1], e0[0]], [x, e1[1], e1[0]], [nx, 0, 0]);
    }
  };
  // front face around the great recess
  fan(X1, CY, 0, CR, wz0, wz1, wy0, wy1, -1, MAT.CONCRETE_BOARD);
  // recess cylinder + back plate pierced by the oculus
  const N = 72;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const c0 = [Math.cos(a0) * CR, CY + Math.sin(a0) * CR], c1 = [Math.cos(a1) * CR, CY + Math.sin(a1) * CR];
    const n0 = [0, -Math.sin(a0), -Math.cos(a0)], n1 = [0, -Math.sin(a1), -Math.cos(a1)];
    b.mat(MAT.CONCRETE_SMOOTH).quad([X1, c0[1], c0[0]], [X1, c1[1], c1[0]], [X1 + RD, c1[1], c1[0]], [X1 + RD, c0[1], c0[0]], null, [n0, n1, n1, n0]);
    const h0 = [OC.z + Math.cos(a0) * OC.r, OC.y + Math.sin(a0) * OC.r], h1 = [OC.z + Math.cos(a1) * OC.r, OC.y + Math.sin(a1) * OC.r];
    qn(b, [X1 + RD, h0[1], h0[0]], [X1 + RD, c0[1], c0[0]], [X1 + RD, c1[1], c1[0]], [X1 + RD, h1[1], h1[0]], [-1, 0, 0]);
    b.mat(MAT.BRONZE).quad([X1 + RD, h0[1], h0[0]], [X1 + RD, h1[1], h1[0]], [X1 + RD + OC.d, h1[1], h1[0]], [X1 + RD + OC.d, h0[1], h0[0]], null, [n0, n1, n1, n0]);
    // sheared throat from the bronze ring to the outer face, following the sun
    const xa = X1 + RD + OC.d, xb = EX, [dy, dz] = sh(xb - xa);
    b.mat(MAT.CONCRETE_ROUGH).quad([xa, h0[1], h0[0]], [xa, h1[1], h1[0]], [xb, h1[1] + dy, h1[0] + dz], [xb, h0[1] + dy, h0[0] + dz], null, [n0, n1, n1, n0]);
  }
  // exterior face (never seen, but closes the wall) with the oculus mouth
  { const [dy, dz] = sh(EX - (X1 + RD + OC.d)); b.lm(3); fan(EX, OC.y + dy, OC.z + dz, OC.r, wz0, wz1, FY, H, 1, MAT.CONCRETE_ROUGH, 48); }
  // close the void between the Sign and the outer face (top + bottom strips)
  b.mat(MAT.CONCRETE_ROUGH); down(b, X1, wz0, EX, wz1, H);
  b.lm(9);
  // pilasters
  b.mat(MAT.CONCRETE_SMOOTH);
  for (const z of [-7.6, 7.6]) cbox(b, X1 - 0.45, 0, z - 0.5, X1, H, z + 0.5, [0.04, 0, 0, 0.04], { skip: '-y+y' });
  b.tess(1).tint(1);
}

// ---------------------------------------------------------------- roof: coffers, beams, breach, slab
export const cellGone = (ix, iz) => { const x = X0 + ix * 3, z = ZW + iz * 3; return (x >= 3 && x < 9 && z >= -3 && z < 6) || (x >= 9 && x < 12 && z >= 0 && z < 3); };
function buildRoof(b, R) {
  const NXc = 20, NZc = 6, BD = 1.2, BW = 0.3;
  b.tess(2.4).lm(5);
  for (let ix = 0; ix < NXc; ix++) for (let iz = 0; iz < NZc; iz++) {
    const x = X0 + ix * 3, z = ZW + iz * 3;
    if (!cellGone(ix, iz)) {
      // coffer: stepped soffit (outer ring + deeper inner panel)
      b.mat(MAT.CONCRETE_ROUGH).tint(0.95);
      const i0 = 0.45;
      down(b, x + BW, z + BW, x + 3 - BW, z + i0, H - 0.18); down(b, x + BW, z + 3 - i0, x + 3 - BW, z + 3 - BW, H - 0.18);
      down(b, x + BW, z + i0, x + i0, z + 3 - i0, H - 0.18); down(b, x + 3 - i0, z + i0, x + 3 - BW, z + 3 - i0, H - 0.18);
      faceZ(b, x + i0, H - 0.18, x + 3 - i0, H, z + i0, 1); faceZ(b, x + i0, H - 0.18, x + 3 - i0, H, z + 3 - i0, -1);
      faceX(b, z + i0, H - 0.18, z + 3 - i0, H, x + i0, 1); faceX(b, z + i0, H - 0.18, z + 3 - i0, H, x + 3 - i0, -1);
      b.mat(MAT.CONCRETE_BOARD); down(b, x + i0, z + i0, x + 3 - i0, z + 3 - i0, H);
      continue;
    }
    b.mat(MAT.CONCRETE_SPALLED).tint(0.9);
    if (!cellGone(ix - 1, iz)) faceX(b, z, H - 0.18, z + 3, RT, x + BW, 1);
    if (!cellGone(ix + 1, iz)) faceX(b, z, H - 0.18, z + 3, RT, x + 3 - BW, -1);
    if (!cellGone(ix, iz - 1)) faceZ(b, x, H - 0.18, x + 3, RT, z + BW, 1);
    if (!cellGone(ix, iz + 1)) faceZ(b, x, H - 0.18, x + 3, RT, z + 3 - BW, -1);
  }
  // strip between the coffers and the upper nave wall
  b.mat(MAT.CONCRETE_ROUGH); down(b, X0, ZP, X1, G.ZU, H);
  // beams
  const nodeGone = (ix, iz) => cellGone(ix, iz) && cellGone(ix - 1, iz) && cellGone(ix, iz - 1) && cellGone(ix - 1, iz - 1);
  const beam = (x0, z0, x1, z1, brk) => { b.mat(brk ? MAT.CONCRETE_SPALLED : MAT.CONCRETE_BOARD).tint(1); b.box(x0, H - BD, z0, x1, H, z1, '+y'); };
  for (let ix = 0; ix <= NXc; ix++) for (let iz = 0; iz <= NZc; iz++) {
    const x = X0 + ix * 3, z = ZW + iz * 3;
    if (ix < NXc && iz > 0 && iz < NZc) {
      const gone = cellGone(ix, iz) && cellGone(ix, iz - 1);
      if (!gone) beam(x, z - BW, x + 3, z + BW);
      else { if (!nodeGone(ix, iz)) { const l = 0.4 + R() * 0.9; beam(x, z - BW, x + l, z + BW, 1); } if (!nodeGone(ix + 1, iz)) { const l = 0.4 + R() * 0.9; beam(x + 3 - l, z - BW, x + 3, z + BW, 1); } }
    }
    if (iz < NZc && ix > 0 && ix < NXc) {
      const gone = cellGone(ix, iz) && cellGone(ix - 1, iz);
      if (!gone) beam(x - BW, z, x + BW, z + 3);
      else { if (!nodeGone(ix, iz)) { const l = 0.4 + R() * 0.9; beam(x - BW, z, x + BW, z + l, 1); } if (!nodeGone(ix, iz + 1)) { const l = 0.4 + R() * 0.9; beam(x - BW, z + 3 - l, x + BW, z + 3, 1); } }
    }
  }
  // perimeter beams against the walls (half beams)
  b.mat(MAT.CONCRETE_BOARD);
  b.box(X0, H - BD, ZW, X1, H, ZW + BW, '+y-x+x'); b.box(X0, H - BD, ZW + BW, X0 + BW, H, ZP - BW, '+y-z+z');
  b.box(X1 - BW, H - BD, ZW + BW, X1, H, ZP - BW, '+y-z+z'); b.box(X0, H - BD, ZP - BW, X1, H, ZP, '+y-x+x');
  // roof slab top (+ its perimeter edge), open over the breach
  b.mat(MAT.CONCRETE_ROUGH).tint(0.85).flags(FLAG.NOTESS).lm(3);
  for (let ix = 0; ix < NXc; ix++) for (let iz = 0; iz < 8; iz++) if (!(iz < NZc && cellGone(ix, iz))) up(b, X0 + ix * 3, ZW + iz * 3, X0 + ix * 3 + 3, ZW + iz * 3 + 3, RT);
  up(b, WX, SZ, EX, ZW, RT); up(b, WX, ZW, X0, NZ, RT); up(b, X1, ZW, EX, NZ, RT); up(b, X0, ZW + 24, X1, NZ, RT);
  b.mat(MAT.CONCRETE_ROUGH);
  faceX(b, SZ, H, NZ, RT, WX, -1); faceX(b, SZ, H, NZ, RT, EX, 1); faceZ(b, WX, H, EX, RT, NZ, 1);
  // breach: broken slab edges + bent rebar ends are added by the dressing
  b.flags(0).tess(1).tint(1).lm(10);
}

// ---------------------------------------------------------------- carved / inlaid decals of the architecture
function buildArchDecals(b, lib) {
  const B = L.BASIN, D = L.DAIS;
  for (let i = 0; i < 5; i++) decalX(b, DECAL.BRONZE, 'glyph' + (1 + (i * 5) % 16), 17.22, D.y + 5.4 - i * 1.0, 0, 0.72, 0.72, -1);
  for (let i = 0; i < 10; i++) {
    const c = G.PIER(i);
    if (i === 9) decalZ(b, DECAL.ENGRAVED, 'glyph' + (1 + (i * 7 + 2) % 16), 26.72, 4.75, ZP, 1.25, 1.25, -1);   // the mark the oculus beam finds
    else decalZ(b, DECAL.ENGRAVED, 'glyph' + (1 + (i * 7 + 2) % 16), c, 4.55, ZP, 1.25, 1.25, -1);
  }
  for (let i = 0; i < 9; i++) { const c = -24 + i * 6; decalZ(b, DECAL.ENGRAVED, 'stele' + (1 + i % 4), c, 0.6 + 1.5, ZA + 0.14, 1.06, 2.12, -1); }
  decalX(b, DECAL.ENGRAVED, 'sigil', X1 + 0.7, 8.5, 0, 10.4, 10.4, -1);
  decalX(b, DECAL.ENGRAVED, 'diagram1', X0, 5.2, -5.9, 4.6, 4.6, 1);
  decalX(b, DECAL.ENGRAVED, 'diagram2', X0, 5.2, 5.9, 4.6, 4.6, 1);
  decalX(b, DECAL.ENGRAVED, 'frieze1', X0 + 0.22, 11.28, 0, 5.6, 0.5, 1);                       // over the portal, on the architrave
  decalFloor(b, DECAL.BRONZE, 'medallion', -24.6, 0, 0, 5.6, 5.6, Math.PI / 2);
  for (let x = B.x0 - 0.3; x < B.x1; x += 3.9) { const w = Math.min(3.9, B.x1 + 0.3 - x); if (w < 3.8) break; for (const z of [B.z0 - 0.9, B.z1 + 0.9]) decalFloor(b, DECAL.BRONZE, 'inlayband', x + 1.95, 0, z, 3.9, 0.22, 0); }
  // friezes on the clerestory wall above the gallery, and on the spandrels
  for (let i = 0; i < 9; i++) { const c = -24 + i * 6; decalZ(b, DECAL.ENGRAVED, 'frieze' + (1 + i % 3), c, 14.4, G.ZU, 3.9, 0.38, -1); }
  for (let i = 0; i < 9; i++) { const c = -24 + i * 6; decalZ(b, DECAL.ENGRAVED, 'frieze' + (1 + (i + 1) % 3), c, 6.62, G.ZS, 3.9, 0.36, -1); }
  for (let i = 0; i < 20; i++) if (i % 2 === 0) decalZ(b, DECAL.BRONZE, 'glyph' + (1 + (i * 3) % 16), X0 + 1.5 + i * 3, 1.75, ZW, 0.5, 0.5, 1);
  decalZ(b, DECAL.ENGRAVED, 'diagram3', 27, 3.6, ZA, 3.0, 3.0, -1);
  // basin floor: the great diagram under the water
  decalFloor(b, DECAL.ENGRAVED, 'diagram1', 1.0, -1.2, 0, 4.2, 4.2, 0);
  decalFloor(b, DECAL.ENGRAVED, 'diagram2', -9.0, -1.2, 0, 4.2, 4.2, 0.3);
}
