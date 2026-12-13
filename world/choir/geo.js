// world/choir/geo.js — geometry helpers for the CHOIR zone (closed solids, polygons, walkable strips).
// All solids are closed (the bake needs closed volumes); winding follows kit.js box().

export const D2R = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// elliptical arch / vault profile: spring + rise * sqrt(1 - (u/half)^2)
export const arch = (u, half, spring, rise) => spring + rise * Math.sqrt(Math.max(0, 1 - (u / half) * (u / half)));
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// local frame: origin (cx, y, cz), local +x points along world angle theta (radians, measured from +x towards +z)
export function frame(b, cx, cz, theta, y = 0) { b.push().translate(cx, y, cz).rotY(-theta); return b; }

// closed solid between lo(u) and hi(u) over u samples (local x = u, y = height), extruded along local z from w0 to w1.
// skip: string containing 'u0' 'u1' 'w0' 'w1' to omit those end faces.
export function profileSolid(b, U, LO, HI, w0, w1, skip = '') {
  const n = U.length, s = (k) => skip.includes(k);
  for (let i = 0; i < n - 1; i++) {
    const a = U[i], c = U[i + 1], la = LO[i], lc = LO[i + 1], ha = HI[i], hc = HI[i + 1];
    b.quad([a, la, w0], [c, lc, w0], [c, lc, w1], [a, la, w1]);
    b.quad([a, ha, w1], [c, hc, w1], [c, hc, w0], [a, ha, w0]);
    if (ha - la > 1e-4 || hc - lc > 1e-4) {
      if (!s('w1')) quadOrTri(b, [a, la, w1], [c, lc, w1], [c, hc, w1], [a, ha, w1]);
      if (!s('w0')) quadOrTri(b, [c, lc, w0], [a, la, w0], [a, ha, w0], [c, hc, w0]);
    }
  }
  if (!s('u0') && HI[0] - LO[0] > 1e-4) b.quad([U[0], LO[0], w0], [U[0], LO[0], w1], [U[0], HI[0], w1], [U[0], HI[0], w0]);
  if (!s('u1') && HI[n - 1] - LO[n - 1] > 1e-4) b.quad([U[n - 1], LO[n - 1], w1], [U[n - 1], LO[n - 1], w0], [U[n - 1], HI[n - 1], w0], [U[n - 1], HI[n - 1], w1]);
}
function quadOrTri(b, p0, p1, p2, p3) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  if (d(p0, p3) < 1e-4) b.tri(p0, p1, p2); else if (d(p1, p2) < 1e-4) b.tri(p0, p1, p3); else b.quad(p0, p1, p2, p3);
}

// hexahedron from 8 corners ordered like box(): bottom b0(x0z0) b1(x1z0) b2(x1z1) b3(x0z1), then top t0..t3 the same way.
export function hexa(b, P, skip = '') {
  const [b0, b1, b2, b3, t0, t1, t2, t3] = P, s = (f) => skip.includes(f);
  if (!s('+x')) b.quad(b2, b1, t1, t2);
  if (!s('-x')) b.quad(b0, b3, t3, t0);
  if (!s('+y')) b.quad(t3, t2, t1, t0);
  if (!s('-y')) b.quad(b0, b1, b2, b3);
  if (!s('+z')) b.quad(b3, b2, t2, t3);
  if (!s('-z')) b.quad(b1, b0, t0, t1);
}
// annular / polygonal segment: inner points (a0, a1) and outer points on the plan, y0..y1. a = [x,z]
// i0, i1: inner corners at the two ends, o0, o1: outer corners (ordered so that i0->o0 is "x" and i0->i1 is "z" in a right-handed sense)
export function quadPrism(b, i0, o0, o1, i1, y0, y1, skip = '') {
  const cy = (o0[1] - i0[1]) * (i1[0] - i0[0]) - (o0[0] - i0[0]) * (i1[1] - i0[1]);
  if (cy > 0) { [i0, i1] = [i1, i0]; [o0, o1] = [o1, o0]; skip = skip.replace('+z', '#').replace('-z', '+z').replace('#', '-z'); }
  hexa(b, [[i0[0], y0, i0[1]], [o0[0], y0, o0[1]], [o1[0], y0, o1[1]], [i1[0], y0, i1[1]], [i0[0], y1, i0[1]], [o0[0], y1, o0[1]], [o1[0], y1, o1[1]], [i1[0], y1, i1[1]]], skip);
}

// polygon orientation in plan (x,z): >0 means CCW seen from +y (i.e. the normal of the top face computed kit-style is +y)
const orient = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; s += a[1] * c[0] - a[0] * c[1]; } return s; };
// prism over a convex polygon [[x,z],...] from y0 to y1 (any winding)
export function prism(b, poly, y0, y1, skip = '') {
  let P = poly.slice(); if (orient(P) < 0) P.reverse();
  const n = P.length; if (n < 3) return;
  if (!skip.includes('+y')) b.poly(P.map(([x, z]) => [x, y1, z]));
  if (!skip.includes('-y')) b.poly(P.slice().reverse().map(([x, z]) => [x, y0, z]));
  if (!skip.includes('s')) for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n]; b.quad([c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]]); }
}
// keep the part of a convex polygon with nx*x + nz*z <= d
export function clipPoly(P, nx, nz, d) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], c = P[(i + 1) % P.length], fa = nx * a[0] + nz * a[1] - d, fc = nx * c[0] + nz * c[1] - d;
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fc > 0) || (fa > 0 && fc < 0)) { const t = fa / (fa - fc); out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); }
  }
  return out;
}
// convex polygon minus an axis-aligned rectangle hole -> up to 4 convex pieces
export function polyMinusRect(P, h) {
  const [x0, z0, x1, z1] = h, out = [];
  const L = clipPoly(P, 1, 0, x0); if (L.length > 2) out.push(L);
  const R = clipPoly(P, -1, 0, -x1); if (R.length > 2) out.push(R);
  let M = clipPoly(clipPoly(P, -1, 0, -x0), 1, 0, x1);
  const S = clipPoly(M, 0, 1, z0); if (S.length > 2) out.push(S);
  const N = clipPoly(M, 0, -1, -z1); if (N.length > 2) out.push(N);
  return out;
}
// rectangle [x0,z0,x1,z1] minus rectangle holes -> list of rectangles (grid split)
export function rectMinus(r, holes) {
  const xs = new Set([r[0], r[2]]), zs = new Set([r[1], r[3]]);
  for (const h of holes) { if (h[2] <= r[0] || h[0] >= r[2] || h[3] <= r[1] || h[1] >= r[3]) continue; xs.add(Math.max(r[0], h[0])); xs.add(Math.min(r[2], h[2])); zs.add(Math.max(r[1], h[1])); zs.add(Math.min(r[3], h[3])); }
  const X = [...xs].sort((a, c) => a - c), Z = [...zs].sort((a, c) => a - c), out = [];
  for (let i = 0; i < X.length - 1; i++) for (let k = 0; k < Z.length - 1; k++) {
    const cx = (X[i] + X[i + 1]) / 2, cz = (Z[k] + Z[k + 1]) / 2;
    if (holes.some((h) => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3])) continue;
    out.push([X[i], Z[k], X[i + 1], Z[k + 1]]);
  }
  // merge along z where possible (fewer boxes)
  out.sort((a, c) => a[0] - c[0] || a[2] - c[2] || a[1] - c[1]);
  const m = [];
  for (const q of out) { const p = m[m.length - 1]; if (p && p[0] === q[0] && p[2] === q[2] && Math.abs(p[3] - q[1]) < 1e-9) p[3] = q[3]; else m.push(q.slice()); }
  return m;
}
export const inPoly = (P, x, z) => { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], c = P[j]; if ((a[1] > z) !== (c[1] > z) && x < (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) + a[0]) ins = !ins; } return ins; };
// x-extent of a convex polygon at height z (null if none)
export function spanAt(P, z) {
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if ((a[1] - z) * (c[1] - z) > 0) continue; if (Math.abs(c[1] - a[1]) < 1e-9) { lo = Math.min(lo, a[0], c[0]); hi = Math.max(hi, a[0], c[0]); continue; } const t = (z - a[1]) / (c[1] - a[1]); const x = a[0] + (c[0] - a[0]) * t; lo = Math.min(lo, x); hi = Math.max(hi, x); }
  return lo <= hi ? [lo, hi] : null;
}
// walkable floor over a convex polygon as horizontal strips (each strip fully inside the polygon), y flat
export function floorPoly(b, P, y, o = {}) {
  const dz = o.dz ?? 0.3, inset = o.inset ?? 0.05; let z0 = 1e9, z1 = -1e9; for (const p of P) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let z = z0 + inset; z < z1 - inset - 1e-6; z += dz) {
    const za = z, zb = Math.min(z + dz, z1 - inset), A = spanAt(P, za), B = spanAt(P, zb); if (!A || !B) continue;
    const xa = Math.max(A[0], B[0]) + inset, xb = Math.min(A[1], B[1]) - inset; if (xb - xa < 0.1) continue;
    b.floor(xa, za - 0.01, xb, zb + 0.01, y, { surf: o.surf || 'stone' });
  }
}
// rotate a plan point about (cx, cz)
export const rot2 = (x, z, cx, cz, a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dz = z - cz; return [cx + dx * c - dz * s, cz + dx * s + dz * c]; };
export const polar = (cx, cz, r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)];

// subtract intervals from [a, b]
function cut(a, b, holes) {
  let segs = [[a, b]];
  for (const [h0, h1] of holes) { const n = []; for (const [s0, s1] of segs) { if (h1 <= s0 || h0 >= s1) { n.push([s0, s1]); continue; } if (h0 > s0) n.push([s0, h0]); if (h1 < s1) n.push([h1, s1]); } segs = n; }
  return segs;
}
// x extent of a convex polygon over a z band [za, zb] (max extent)
function bandExtent(P, za, zb) {
  let lo = 1e9, hi = -1e9; const add = (s) => { if (s) { lo = Math.min(lo, s[0]); hi = Math.max(hi, s[1]); } };
  add(spanAt(P, za)); add(spanAt(P, zb)); for (const p of P) if (p[1] > za && p[1] < zb) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
  return lo <= hi ? [lo, hi] : null;
}
// walkable strips over a convex polygon minus rectangle holes [x0,z0,x1,z1]
export function floorPolyHoles(b, P, y, holes = [], o = {}) {
  const dz = o.dz ?? 0.3, inset = o.inset ?? 0.05; let z0 = 1e9, z1 = -1e9; for (const p of P) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let z = z0 + inset; z < z1 - inset - 1e-6; z += dz) {
    const za = z, zb = Math.min(z + dz, z1 - inset), A = spanAt(P, za), B = spanAt(P, zb); if (!A || !B) continue;
    const xa = Math.max(A[0], B[0]) + inset, xb = Math.min(A[1], B[1]) - inset; if (xb - xa < 0.1) continue;
    const hs = holes.filter((h) => h[3] > za - inset && h[1] < zb + inset).map((h) => [h[0] - inset, h[2] + inset]);
    for (const [s0, s1] of cut(xa, xb, hs)) if (s1 - s0 > 0.1) b.floor(s0, za - 0.01, s1, zb + 0.01, y, { surf: o.surf || 'stone' });
  }
}
// walkable strips over a convex polygon minus a convex inner polygon (ring)
export function floorRing(b, Pout, Pin, y, o = {}) {
  const dz = o.dz ?? 0.3, inset = o.inset ?? 0.05; let z0 = 1e9, z1 = -1e9; for (const p of Pout) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let z = z0 + inset; z < z1 - inset - 1e-6; z += dz) {
    const za = z, zb = Math.min(z + dz, z1 - inset), A = spanAt(Pout, za), B = spanAt(Pout, zb); if (!A || !B) continue;
    const xa = Math.max(A[0], B[0]) + inset, xb = Math.min(A[1], B[1]) - inset; if (xb - xa < 0.1) continue;
    const I = bandExtent(Pin, za, zb), hs = I ? [[I[0] - inset, I[1] + inset]] : [];
    for (const [s0, s1] of cut(xa, xb, hs)) if (s1 - s0 > 0.1) b.floor(s0, za - 0.01, s1, zb + 0.01, y, { surf: o.surf || 'stone' });
  }
}
