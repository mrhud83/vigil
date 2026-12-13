// world/nave/floor.js — the processional floor of the nave and the aisle floors.
// Black-marble processional band, veined borders, travertine fields in running bond, black transverse bands at every pier line with
// bronze strips (many prised out) and bronze count medallions; tiles heaved by roots, sunk into one flooded bowl, broken back from the
// hole into the crypt (whose edges, hanging slab fragments and rebar are built here). Also: the walkable patches of the whole floor.
import { GROUP, FLAG } from '../kit.js';
import { MAT, DECAL } from '../defs.js';
import { P } from '../plan.js';
import { rng, rr, pick, gauss, clamp, lerp, ss, fbm, hash, prism, splitPoly, polyArea, centroid, shrink, tiltedPiece, rebar, qn, PI, TAU } from './util.js';
import { FT, PIERS, H, FLOOD } from "./shell.js";

export { FLOOD };
export const WATER_Y = -0.075;
// roots: polylines [x, z] entering from a breach at the foot of the west aisle wall and from the porch tree's side
export const ROOTS = [
  { w: 0.9, amp: 0.16, pts: [[-17.2, -45.3], [-14.5, -44.6], [-11.6, -43.1], [-9.6, -43.9], [-7.2, -44.8], [-5.0, -46.2], [-3.4, -47.4]] },
  { w: 0.6, amp: 0.1, pts: [[-14.5, -44.6], [-13.4, -47.5], [-12.1, -50.2], [-11.3, -52.6]] },
  { w: 0.55, amp: 0.09, pts: [[-11.6, -43.1], [-12.4, -40.2], [-11.0, -37.2]] },
  { w: 0.5, amp: 0.08, pts: [[-7.2, -44.8], [-6.0, -42.0], [-5.2, -39.6], [-5.6, -37.0]] },
];
const segD = (x, z, a, c) => { const dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const rootDist = (x, z, r) => { let d = 1e9; for (let i = 0; i < r.pts.length - 1; i++) d = Math.min(d, segD(x, z, r.pts[i], r.pts[i + 1])); return d; };
export function heave(x, z) { let h = 0; for (const r of ROOTS) { const d = rootDist(x, z, r); h += r.amp * Math.exp(-(d * d) / (r.w * r.w)) * (0.75 + 0.5 * fbm(x * 0.8, z * 0.8, 31)); } return h; }
export function floodDepth(x, z) {
  const F = FLOOD, u = Math.hypot((x - F.cx) / F.rx, (z - F.cz) / F.rz) * (0.88 + 0.24 * fbm(x * 0.35, z * 0.35, 17));
  return u >= 1 ? 0 : F.depth * Math.pow(1 - u * u, 1.3);
}
// convex parts of a convex polygon that lie outside the rectangle r = [x0, z0, x1, z1]
export function subtractRect(pts, r) {
  const out = []; let rest = pts, l, q;
  [l, q] = splitPoly(rest, [r[0], 0], [0, 1]); if (q) out.push(q); rest = l; if (!rest) return out;
  [l, q] = splitPoly(rest, [r[2], 0], [0, 1]); if (l) out.push(l); rest = q; if (!rest) return out;
  [l, q] = splitPoly(rest, [0, r[1]], [1, 0]); if (l) out.push(l); rest = q; if (!rest) return out;
  [l, q] = splitPoly(rest, [0, r[3]], [1, 0]); if (q) out.push(q);
  return out.filter((p) => polyArea(p) > 1e-4);
}
export const holeDist = (x, z) => Math.hypot(Math.max(H.x0 - x, 0, x - H.x1), Math.max(H.z0 - z, 0, z - H.z1));
const inHole = (x, z) => x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1;

// spatial index of emitted tile tops for floorY()
const CELL = 0.5, TOPS = new Map();
const key = (i, j) => i * 100003 + j;
function indexTop(pts, f) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); if (!TOPS.has(k)) TOPS.set(k, []); TOPS.get(k).push({ pts, f }); }
}
const inside = (pts, x, z) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length], cr = (c[0] - a[0]) * (z - a[1]) - (c[1] - a[1]) * (x - a[0]); if (cr > 1e-9) s |= 1; else if (cr < -1e-9) s |= 2; if (s === 3) return false; } return true; };
/** height of the floor surface (top of a tile, or the bed where tiles are missing) at (x, z) */
export function floorY(x, z) {
  const l = TOPS.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  let y = null; if (l) for (const t of l) if (inside(t.pts, x, z)) { const v = t.f(x, z); if (y === null || v > y) y = v; }
  if (y !== null) return y;
  if (inHole(x, z)) return -0.6;
  return Math.max(FT, -floodDepth(x, z) - 0.03);
}

// ---------------------------------------------------------------- layout: list of tiles { pts, mat, tint, kind }
function layout() {
  const T = [], R = rng(7);
  const rect = (x0, z0, x1, z1, mat, tint, kind) => T.push({ x0, z0, x1, z1, mat, tint, kind });
  const bandsZ = PIERS.map((c) => [c - 0.7, c + 0.7]);
  const inBand = (z0, z1) => bandsZ.some(([a, c]) => z1 > a + 1e-6 && z0 < c - 1e-6);
  // transverse black bands at the pier lines, across nave + arcade (x -10..10)
  for (const [a, c] of bandsZ) for (let x = -10; x < 10 - 1e-6; x += 1.25) rect(x, a, Math.min(x + 1.25, 10), c, MAT.MARBLE_BLACK, [1.25, 1.25, 1.3], 'band');
  // threshold band
  for (let x = -8; x < 8 - 1e-6; x += 2) rect(x, -56, x + 2, -55.0, MAT.MARBLE_BLACK, [1.2, 1.2, 1.25], 'band');
  // longitudinal courses between the bands
  const zs = [-55.0, ...bandsZ.flat(), 0];
  for (let k = 0; k < zs.length - 1; k += 2) {
    const za = zs[k], zb = zs[k + 1];
    // central black band: 1.8 x 1.2 slabs, two across
    for (let z = za; z < zb - 1e-6; z += 1.2) for (const [x0, x1] of [[-1.8, 0], [0, 1.8]]) rect(x0, z, x1, Math.min(z + 1.2, zb), MAT.MARBLE_BLACK, [1.1 + 0.15 * R(), 1.1, 1.15], 'centre');
    // veined borders 0.6 x 1.0
    for (const [x0, x1] of [[-2.46, -1.86], [1.86, 2.46]]) for (let z = za; z < zb - 1e-6; z += 1.0) rect(x0, z, x1, Math.min(z + 1.0, zb), MAT.MARBLE_VEINED, [0.95, 1.0, 0.95], 'border');
    // travertine fields 1.37 x 0.9 running bond
    for (const s of [-1, 1]) {
      const xa = s < 0 ? -8 : 2.52, xb = s < 0 ? -2.52 : 8, w = (xb - xa) / 4;
      let row = 0;
      for (let z = za; z < zb - 1e-6; z += 0.9, row++) {
        const off = row % 2 ? w / 2 : 0, z1 = Math.min(z + 0.9, zb);
        const xsArr = [xa]; for (let x = xa + (off || w); x < xb - 1e-6; x += w) xsArr.push(x); xsArr.push(xb);
        for (let i = 0; i < xsArr.length - 1; i++) if (xsArr[i + 1] - xsArr[i] > 0.05) rect(xsArr[i], z, xsArr[i + 1], z1, MAT.TRAVERTINE, [0.92 + 0.16 * R(), 0.9 + 0.12 * R(), 0.82 + 0.1 * R()], 'field');
      }
    }
    // arcade strips between piers x 8..10: big travertine slabs
    for (const s of [-1, 1]) for (let z = za; z < zb - 1e-6; z += 1.5) rect(s < 0 ? -10 : 8, z, s < 0 ? -8 : 10, Math.min(z + 1.5, zb), MAT.TRAVERTINE, [0.85, 0.83, 0.76], 'arcade');
  }
  // arcade strip before the first band (front)
  for (const s of [-1, 1]) for (let z = -56; z < bandsZ[0][0] - 1e-6; z += 1.5) if (!(z < -55 && false)) rect(s < 0 ? -10 : 8, z, s < 0 ? -8 : 10, Math.min(z + 1.5, bandsZ[0][0]), MAT.TRAVERTINE, [0.85, 0.83, 0.76], 'arcade');
  // aisles: terrazzo panels 1.2 m, brass strip joints (the material draws its own)
  for (const s of [-1, 1]) for (let z = -56; z < -1e-6; z += 1.2) for (let x = 10; x < 17 - 1e-6; x += 1.4) {
    const x0 = s < 0 ? -Math.min(x + 1.4, 17) : x, x1 = s < 0 ? -x : Math.min(x + 1.4, 17);
    rect(x0, z, x1, Math.min(z + 1.2, 0), MAT.TERRAZZO, s < 0 ? [0.85, 0.83, 0.8] : [0.92, 0.88, 0.82], 'aisle');
  }
  return T;
}

// ---------------------------------------------------------------- build
export function buildFloor(b, lib) {
  const R = rng(1234);
  b.push().group(GROUP.OPAQUE).flags(0).tess(4);
  const tiles = layout();
  const plinths = []; for (const c of PIERS) for (const sx of [-1, 1]) plinths.push(sx < 0 ? [-10.25, c - 1.25, -7.75, c + 1.25] : [7.75, c - 1.25, 10.25, c + 1.25]);
  plinths.push([-10.0, -56.1, -7.95, -55.05], [7.95, -56.1, 10.0, -55.05]);   // front responds
  for (const c of PIERS) for (const sx of [-1, 1]) plinths.push(sx < 0 ? [-17.1, c - 0.75, -16.3, c + 0.75] : [16.3, c - 0.75, 17.1, c + 0.75]);   // wall pilasters
  const HR = [H.x0, H.z0, H.x1, H.z1];
  const beds = [], dropped = [];
  const damage = (x, z, kind) => {
    let d = 0.03 + 0.1 * ss(0.55, 0.85, fbm(x * 0.45, z * 0.45, 5));
    if (kind === "aisle") d += 0.08 + 0.14 * ss(0.5, 0.8, fbm(x * 0.6, z * 0.6, 8));
    d += 0.5 * Math.exp(-holeDist(x, z) / 0.9);
    if (Math.abs(x) > 15.8) d += 0.12;
    d += 0.25 * ss(0.03, 0.12, heave(x, z));
    d += 0.18 * Math.exp(-(((x - 4) / 4) ** 2 + ((z + 34) / 5) ** 2));
    return d;
  };
  const sunPath = (x, z) => z < -26 && z > -56 && x > -4.5 + (z + 56) * -0.06 && x < 2.5 + (z + 56) * -0.06;
  let nT = 0;
  const work = [];
  for (const t of tiles) {
    let parts = [[[t.x0 + 0.003, t.z0 + 0.003], [t.x1 - 0.003, t.z0 + 0.003], [t.x1 - 0.003, t.z1 - 0.003], [t.x0 + 0.003, t.z1 - 0.003]]];
    for (const r of plinths) if (t.x1 > r[0] && t.x0 < r[2] && t.z1 > r[1] && t.z0 < r[3]) parts = parts.flatMap((p) => subtractRect(p, r));
    let edge = false;
    if (t.x1 > H.x0 - 0.01 && t.x0 < H.x1 + 0.01 && t.z1 > H.z0 - 0.01 && t.z0 < H.z1 + 0.01) { parts = parts.flatMap((p) => subtractRect(p, HR)); edge = true; }
    for (const p of parts) if (polyArea(p) > 0.015) work.push({ t, pts: p, edge });
  }
  for (const { t, pts, edge } of work) {
    const [cx, cz] = centroid(pts), sd = Math.round(cx * 97 + cz * 31);
    const hd = holeDist(cx, cz), hv = heave(cx, cz), fd = floodDepth(cx, cz);
    let dmg = damage(cx, cz, t.kind); if (sunPath(cx, cz)) dmg *= 0.55;
    const r1 = hash(sd, 1, 3), r2 = hash(sd, 2, 3), r3 = hash(sd, 3, 3);
    let yTop = 0, gx = 0, gz = 0;
    if (fd > 0.004) { const e = 0.3; yTop = -fd; gx = -(floodDepth(cx + e, cz) - floodDepth(cx - e, cz)) / (2 * e); gz = -(floodDepth(cx, cz + e) - floodDepth(cx, cz - e)) / (2 * e); }
    if (hv > 0.012) { const e = 0.25; yTop += hv * 0.9; gx += (heave(cx + e, cz) - heave(cx - e, cz)) / (2 * e) * 1.3 + gauss(R) * 0.02; gz += (heave(cx, cz + e) - heave(cx, cz - e)) / (2 * e) * 1.3 + gauss(R) * 0.02; }
    if (edge || hd < 0.7) { // broken back towards the hole: tilt down into it
      const dx = cx < H.x0 ? 1 : cx > H.x1 ? -1 : 0, dz = cz < H.z0 ? 1 : cz > H.z1 ? -1 : 0;
      const k = edge ? rr(R, 0.06, 0.2) : rr(R, 0.0, 0.06); gx -= dx * k; gz -= dz * k; yTop -= edge ? rr(R, 0.01, 0.05) : 0;
    }
    const missing = r1 < dmg * (edge ? 0.6 : 1) && !(t.kind === 'band' && r1 > dmg * 0.6);
    if (missing) { beds.push({ pts, y: Math.max(FT + 0.012, yTop - 0.07), kind: t.kind, cx, cz }); if (r2 < 0.35 && !edge) dropped.push({ t, pts, cx, cz }); indexTop(pts, () => Math.max(FT + 0.012, yTop - 0.07)); continue; }
    const crack = r2 < dmg * 1.6 + 0.05 || edge;
    const tint = t.tint.map((v) => v * (0.94 + 0.12 * r3));
    b.mat(t.mat).tint(...tint).lm(t.kind === 'aisle' ? 11 : 17);
    const base = FT - 0.02;
    const emitPiece = (pp, y, ggx, ggz) => {
      const c = centroid(pp), T0 = Math.max(0.06, y - base);
      tiltedPiece(b, pp, y, T0, -Math.atan(ggz), Math.atan(ggx), { skip: '-y' });
      indexTop(pp, (x, z) => y + (x - c[0]) * ggx + (z - c[1]) * ggz);
      nT++;
    };
    const jit = (a) => (hv > 0.012 || fd > 0.004 || edge ? 0 : a);
    if (!crack) { emitPiece(pts, yTop + jit(gauss(R) * 0.0015), gx + jit(gauss(R) * 0.0025), gz + jit(gauss(R) * 0.0025)); continue; }
    // crack into 2..4 pieces along random lines, each settling a little differently
    let pieces = [pts];
    const nCut = edge ? 3 : 1 + Math.floor(r3 * 2.2);
    for (let k = 0; k < nCut; k++) {
      pieces.sort((a, c) => polyArea(c) - polyArea(a));
      const big = pieces.shift(), c = centroid(big), a = R() * PI;
      const [l, r] = splitPoly(big, [c[0] + gauss(R) * 0.12, c[1] + gauss(R) * 0.12], [Math.cos(a), Math.sin(a)]);
      if (l) pieces.push(l); if (r) pieces.push(r); if (!l && !r) pieces.push(big);
    }
    for (const pc of pieces) {
      const sp = shrink(pc, 0.004), lost = edge && R() < 0.25;
      if (lost || polyArea(sp) < 0.004) continue;
      emitPiece(sp, yTop - rr(R, 0, edge ? 0.04 : 0.008), gx + gauss(R) * (edge ? 0.06 : 0.012), gz + gauss(R) * (edge ? 0.06 : 0.012));
    }
  }
  // ---- beds of missing tiles: mortar with grit (vertex lit if small)
  for (const bd of beds) {
    b.mat(bd.kind === 'aisle' ? MAT.SOIL : MAT.RUBBLE).tint(...(bd.kind === 'aisle' ? [1.1, 1.05, 1] : [0.8, 0.77, 0.72])).lm(10);
    prism(b, bd.pts, FT - 0.02, bd.y, { skip: '-y' });
  }
  // ---- prised-up slabs: some missing tiles lie broken nearby, leaning on their neighbours
  for (const d of dropped.slice(0, 60)) {
    const t = d.t, w = t.x1 - t.x0, l = t.z1 - t.z0, ang = R() * TAU, dist = rr(R, 0.4, 1.0);
    const x = d.cx + Math.cos(ang) * dist, z = d.cz + Math.sin(ang) * dist;
    if (inHole(x, z) || floodDepth(x, z) > 0) continue;
    const half = [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]], [p1, p2] = splitPoly(half, [gauss(R) * 0.1, gauss(R) * 0.1], [Math.cos(R() * PI), Math.sin(R() * PI)]);
    b.mat(t.mat).tint(...t.tint);
    for (const pc of [p1, p2]) if (pc && R() < 0.8) {
      const rot = R() * TAU, ox = gauss(R) * 0.2, oz = gauss(R) * 0.2;
      b.push().translate(x + ox, floorY(x + ox, z + oz) + 0.02, z + oz).rotY(rot).rotX(rr(R, -0.12, 0.12)).rotZ(rr(R, -0.12, 0.12));
      prism(b, pc, -0.02, 0.055, {}); b.pop();
    }
  }
  // ---- slab under the flood bowl is lower (tiles there are sunk below the regular slab top)
  // (the regular slab is built by the shell; here we only add the bowl's bed: mud between the sunk tiles)
  b.mat(MAT.SOIL).tint(0.7, 0.68, 0.6).lm(8);
  b.field(FLOOD.x0, FLOOD.z0, FLOOD.x1, FLOOD.z1, 26, 24, (x, z) => -floodDepth(x, z) - 0.075);
  // ---- bronze strips: longitudinal and transverse, ~40 % prised out, none where heaved / sunk / over the hole
  bronzeStrips(b, R);
  holeEdge(b, R);
  medallions(b, lib);
  roots(b, lib, R);
  walk(b);
  b.pop();
  return { tiles: nT, beds: beds.length };
}

function bronzeStrips(b, R) {
  const lines = [];
  for (const x of [-2.49, -1.83, 1.83, 2.49]) lines.push({ ax: 'z', c: x, a: -55.0, d: 0 });
  for (const c of PIERS) for (const z of [c - 0.7, c + 0.7]) lines.push({ ax: 'x', c: z, a: -10, d: 10 });
  lines.push({ ax: 'x', c: -55.0, a: -8, d: 8 });
  b.mat(MAT.BRONZE).tint(0.95, 0.9, 0.7).lm(0);
  for (const L of lines) {
    for (let s = L.a; s < L.d - 1e-6; s += 1.0) {
      const e = Math.min(s + 1.0, L.d), m = (s + e) / 2, x = L.ax === 'z' ? L.c : m, z = L.ax === 'z' ? m : L.c;
      if (inHole(x, z) || holeDist(x, z) < 0.3 || heave(x, z) > 0.02 || floodDepth(x, z) > 0.002) continue;
      if (L.ax === 'x' && Math.abs(x) > 7.9 && PIERS.some((c) => Math.abs(z - c) < 1.3)) continue;
      const h = hash(Math.round(x * 13), Math.round(z * 13), 41);
      if (h < 0.38) continue;           // looted: an empty channel
      if (h < 0.46) {                   // prised up: a bent length lifted out of the channel
        b.push().translate(x, 0.004, z).rotY(L.ax === 'z' ? PI / 2 : 0).rotZ(rr(R, 0.05, 0.25) * (R() < 0.5 ? -1 : 1));
        b.box(-0.5, 0, -0.025, 0.1, 0.006, 0.025); b.pop(); continue;
      }
      if (L.ax === 'z') b.box(L.c - 0.03, -0.03, s + 0.004, L.c + 0.03, 0.004, e - 0.004, '-y');
      else b.box(s + 0.004, -0.03, L.c - 0.03, e - 0.004, 0.004, L.c + 0.03, '-y');
    }
  }
}

// ---------------------------------------------------------------- the hole: jagged slab edge, hanging fragments, rebar
function holeEdge(b, R) {
  const edges = [
    { a: [H.x0, H.z0], c: [H.x1, H.z0], inn: [0, 1] }, { a: [H.x1, H.z0], c: [H.x1, H.z1], inn: [-1, 0] },
    { a: [H.x1, H.z1], c: [H.x0, H.z1], inn: [0, -1] }, { a: [H.x0, H.z1], c: [H.x0, H.z0], inn: [1, 0] },
  ];
  for (const E of edges) {
    const L = Math.hypot(E.c[0] - E.a[0], E.c[1] - E.a[1]), dir = [(E.c[0] - E.a[0]) / L, (E.c[1] - E.a[1]) / L];
    let s = 0, dPrev = rr(R, 0.05, 0.3);
    while (s < L - 0.05) {
      const st = Math.min(L - s, rr(R, 0.35, 0.8)), dNext = s + st >= L - 0.05 ? 0.02 : rr(R, 0.02, 0.42);
      const P0 = [E.a[0] + dir[0] * s, E.a[1] + dir[1] * s], P1 = [E.a[0] + dir[0] * (s + st), E.a[1] + dir[1] * (s + st)];
      const q = [P0, P1, [P1[0] + E.inn[0] * dNext, P1[1] + E.inn[1] * dNext], [P0[0] + E.inn[0] * dPrev, P0[1] + E.inn[1] * dPrev]];
      // slab fragment: rough concrete, the top lip broken lower in places
      b.mat(MAT.CONCRETE_SPALLED).tint(0.85, 0.8, 0.75).lm(0);
      const lip = FT - rr(R, 0, 0.06);
      prism(b, q, P.UNDER, lip, { skip: '-y' });
      // rebar out of the broken face, bent down
      b.mat(MAT.RUST_STEEL).tint(1);
      for (let k = 0; k < 3; k++) {
        if (R() < 0.35) continue;
        const t = R(), y = rr(R, -0.5, -0.15), p0 = [lerp(q[3][0], q[2][0], t), y, lerp(q[3][1], q[2][1], t)];
        rebar(b, R, [p0[0] - E.inn[0] * 0.05, y, p0[2] - E.inn[1] * 0.05], [E.inn[0], rr(R, -0.9, 0.1), E.inn[1]], rr(R, 0.2, 0.9), 0.009);
      }
      s += st; dPrev = dNext;
    }
    // hanging slab fragments: hinged on rebar at the edge, swung down into the hole
    for (let k = 0; k < 2; k++) {
      const t = rr(R, 0.15, 0.85), p = [E.a[0] + dir[0] * L * t, E.a[1] + dir[1] * L * t], w = rr(R, 0.7, 1.5), d = rr(R, 0.6, 1.2), swing = rr(R, 0.9, 1.35);
      // local frame: x along the edge, z into the hole, rotate about the edge line
      const yaw = Math.atan2(E.inn[0], E.inn[1]);
      b.push().translate(p[0] + E.inn[0] * 0.3, FT - 0.05, p[1] + E.inn[1] * 0.3).rotY(yaw).rotX(swing);
      b.mat(MAT.CONCRETE_ROUGH).tint(0.8).lm(0);
      prism(b, [[-w / 2, 0], [w / 2, 0.05], [w / 2 - 0.15, d], [-w / 2 + 0.2, d * 0.8]], -0.45, 0, { top: MAT.TRAVERTINE });
      b.mat(MAT.RUST_STEEL);
      for (let j = 0; j < 4; j++) { const xx = -w / 2 + (j + 0.5) * w / 4; b.tube([[xx, -0.25, 0], [xx, -0.25 + rr(R, -0.05, 0.05), -0.18], [xx + rr(R, -0.05, 0.05), -0.2, -0.32]], 0.008, { segs: 4 }); }
      b.pop();
    }
  }
  // rebar mesh exposed along the edges at the bottom of the slab (lower mat) — a few long hanging bars
  b.mat(MAT.RUST_STEEL).tint(0.9);
  for (let k = 0; k < 22; k++) {
    const side = Math.floor(R() * 4), t = R();
    const p = side === 0 ? [lerp(H.x0, H.x1, t), H.z0] : side === 1 ? [H.x1, lerp(H.z0, H.z1, t)] : side === 2 ? [lerp(H.x0, H.x1, t), H.z1] : [H.x0, lerp(H.z0, H.z1, t)];
    const inn = [[0, 1], [-1, 0], [0, -1], [1, 0]][side], L = rr(R, 0.6, 2.2), sag = rr(R, 0.3, 1.0);
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([p[0] + inn[0] * (0.2 + u * L * 0.6), -0.52 - sag * u * u * 1.4 - u * 0.2, p[1] + inn[1] * (0.2 + u * L * 0.6)]); }
    b.tube(pts, 0.007, { segs: 4 });
  }
}

// ---------------------------------------------------------------- bronze count medallions on the transverse bands (counting towards the apse)
function medallions(b, lib) {
  const { decalFloor } = lib;
  PIERS.forEach((c, i) => {
    const x = 0, z = c;
    if (holeDist(x, z) < 1 || floodDepth(x, z) > 0) return;
    try { decalFloor(b, DECAL.BRONZE, 'cnave_count' + (i + 1), x, floorY(x, z), z, 1.15, 1.15, PI); } catch (e) { /* set not ready */ }
  });
}

// ---------------------------------------------------------------- roots: bark tubes in the joints under the heaved slabs
function roots(b, lib, R) {
  b.mat(MAT.BARK).tint(0.8, 0.72, 0.62).lm(0);
  for (const r of ROOTS) {
    const pts = [];
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], c = r.pts[i + 1], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.25);
      for (let k = 0; k < n; k++) { const t = k / n, x = lerp(a[0], c[0], t) + gauss(R) * 0.04, z = lerp(a[1], c[1], t) + gauss(R) * 0.04; pts.push([x, Math.max(-0.02, heave(x, z) * 0.6 - 0.03), z]); }
    }
    const last = r.pts[r.pts.length - 1]; pts.push([last[0], -0.05, last[1]]);
    b.tube(pts, (t) => r.w * 0.16 * (1 - t * 0.75), { segs: 7 });
    // feeder roots
    for (let k = 0; k < pts.length; k += 3) {
      if (R() < 0.4) continue;
      const p = pts[k], a = R() * TAU, L = rr(R, 0.4, 1.4), q = [p];
      for (let j = 1; j <= 4; j++) q.push([p[0] + Math.cos(a + gauss(R) * 0.3) * L * j / 4, Math.max(-0.03, p[1] - 0.02 * j), p[2] + Math.sin(a + gauss(R) * 0.3) * L * j / 4]);
      b.tube(q, (t) => 0.025 * (1 - t * 0.8), { segs: 4 });
    }
  }
}

// ---------------------------------------------------------------- walkable patches (whole interior minus hole and flood bowl) + grids
function walk(b) {
  const X0 = -16.95, X1 = 16.95, Z0 = -55.95, Z1 = 0, F = FLOOD;
  const rects = [];
  const zs = [Z0, H.z0, H.z1, F.z0, F.z1, Z1].sort((a, c) => a - c);
  for (let k = 0; k < zs.length - 1; k++) {
    const za = zs[k], zb = zs[k + 1], zm = (za + zb) / 2;
    const cuts = [];
    if (zm > H.z0 && zm < H.z1) cuts.push([H.x0, H.x1]);
    if (zm > F.z0 && zm < F.z1) cuts.push([F.x0, F.x1]);
    let x = X0; for (const [a, c] of cuts.sort((p, q) => p[0] - q[0])) { if (a > x) rects.push([x, za, a, zb]); x = Math.max(x, c); }
    if (x < X1) rects.push([x, za, X1, zb]);
  }
  for (const r of rects) b.floor(r[0], r[1], r[2], r[3], 0, { surf: 'stone' });
  // through the portal (threshold stone, front wall thickness)
  b.floor(P.PORTAL.x0 + 0.02, P.FRONT.z0 - 0.1, P.PORTAL.x1 - 0.02, Z0 + 0.05, 0, { surf: 'stone' });
  // flood bowl: low patch + height grid following the sunk slabs (water sheet over it)
  b.floor(F.x0, F.z0, F.x1, F.z1, -F.depth - 0.02, { surf: 'stone' });
  grid(b, F.x0, F.z0, F.x1, F.z1, 0.25, (x, z) => floorY(x, z), 'stone');
  b.water(F.x0, F.z0, F.x1, F.z1, WATER_Y, { kind: 'sheet' });
  // heaved slabs over the roots
  for (const [x0, z0, x1, z1] of [[-16.9, -54, -2.5, -36]]) grid(b, x0, z0, x1, z1, 0.25, (x, z) => (heave(x, z) > 0.02 ? floorY(x, z) : 0), 'stone');
}
export function grid(b, x0, z0, x1, z1, d, f, surf) {
  const nx = Math.round((x1 - x0) / d) + 1, nz = Math.round((z1 - z0) / d) + 1, data = new Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) data[j * nx + i] = Math.round(f(x0 + i * d, z0 + j * d) * 1000) / 1000;
  b.heights({ x0, z0, d, nx, nz, data, surf });
}
