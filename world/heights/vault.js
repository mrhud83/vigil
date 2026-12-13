// world/heights/vault.js — the nave high vault (coffered segmental barrel, springing 24, crown 30) with its breaches,
// the attic above it and the lead-covered pitched roof.
import { MAT } from '../defs.js';
import { GROUP } from '../kit.js';
import { PZ, VR, VCY, VTH, VT, ROOF, roofTop, arcP, Q, bx, obox, bar, rebar, teeth, rng, V } from './geo.js';
const { add, mul, sub, norm } = V;

const NCOL = 12, DTH = (2 * VTH) / NCOL, RE = VR + VT;
const thOf = (i) => -VTH + i * DTH;
// z rows: ribs at the front wall, every pier and the crossing; three coffer rows per bay
export const VROWS = (() => {
  const ribs = [[-56.05, -55.2, 1], ...PZ.map((c) => [c - 0.7, c + 0.7, 0]), [-1.4, 0, 2]], rows = [];
  for (let k = 0; k < ribs.length; k++) {
    rows.push({ z0: ribs[k][0], z1: ribs[k][1], rib: true, end: ribs[k][2] });
    if (k < ribs.length - 1) { const a = ribs[k][1], c = ribs[k + 1][0]; for (let j = 0; j < 3; j++) rows.push({ z0: a + (c - a) * j / 3, z1: a + (c - a) * (j + 1) / 3, rib: false }); }
  }
  return rows;
})();
// breach B1: the fallen bay (east of the crown, between the piers at z -40 and -32)
const rowIdx = (z) => VROWS.findIndex((r) => z >= r.z0 && z < r.z1);
const B1 = new Set();
{
  const k0 = rowIdx(-39.0), cols = [[7, 10], [6, 11], [7, 10]];
  for (let j = 0; j < 3; j++) for (let i = cols[j][0]; i <= cols[j][1]; i++) B1.add((k0 + j) * 100 + i);
  B1.delete((k0 + 0) * 100 + 10); B1.add((k0 + 2) * 100 + 6);
}
export const B1ROWS = [rowIdx(-39.0), rowIdx(-39.0) + 2];
// breach B3: the last bay before the crossing, east of the crown. The low sun comes through it, crosses the whole crossing and choir,
// and lays one blade of light across the colossus's face (y ~17..19 at z 36).
{
  const k0 = rowIdx(-7.0), cols = [[6, 8], [6, 9], [7, 9]];
  for (let j = 0; j < 3; j++) for (let i = cols[j][0]; i <= cols[j][1]; i++) B1.add((k0 + j) * 100 + i);
}
// breach B2: the split along the rib at z -16 (gap on its north side), columns 2..9
const B2K = rowIdx(-15.2), B2W = [0, 0, 0.22, 0.38, 0.5, 0.62, 0.55, 0.7, 0.48, 0.3, 0, 0];
export const ROOF_HOLES = [{ x0: 0.5, x1: 9.2, z0: -48, z1: -32 }, { x0: -6.2, x1: 6.2, z0: -24.6, z1: -19.4 }, { x0: -0.3, x1: 8.8, z0: -17.5, z1: -4.5 }];

const P3 = (th, r, z) => { const p = arcP(th, r); return [p[0], p[1], z]; };
const inward = (th) => [-Math.sin(th), -Math.cos(th), 0];

export function buildVault(b, lib) {
  const R = rng(4242);
  const missing = (k, i) => i < 0 || i >= NCOL ? false : B1.has(k * 100 + i);
  b.push();
  // ---- shell, row by row
  for (let k = 0; k < VROWS.length; k++) {
    const row = VROWS[k];
    for (let i = 0; i < NCOL; i++) {
      if (missing(k, i)) continue;
      const ta = thOf(i), tb = thOf(i + 1), tm = (ta + tb) / 2;
      let z0 = row.z0; const z1 = row.z1;
      if (k === B2K && B2W[i] > 0) z0 += B2W[i];      // the split: this coffer row starts a little north of the rib
      // extrados (attic floor)
      b.mat(MAT.CONCRETE_ROUGH).tint(0.82, 0.8, 0.76).lm(3);
      Q(b, P3(ta, RE, z0), P3(tb, RE, z0), P3(tb, RE, z1), P3(ta, RE, z1), mul(inward(tm), -1));
      // side faces where the neighbour is missing (breach edges), the split and the north end
      const side = (th, sgn) => { b.mat(MAT.CONCRETE_SPALLED).tint(0.9, 0.86, 0.8).lm(4); Q(b, P3(th, VR, z0), P3(th, RE, z0), P3(th, RE, z1), P3(th, VR, z1), [Math.cos(th) * sgn, -Math.sin(th) * sgn, 0]); };
      if (missing(k, i - 1)) side(ta, -1);
      if (missing(k, i + 1)) side(tb, 1);
      const zface = (z, s) => { b.mat(MAT.CONCRETE_SPALLED).tint(0.9, 0.86, 0.8).lm(4); Q(b, P3(ta, VR, z), P3(tb, VR, z), P3(tb, RE, z), P3(ta, RE, z), [0, 0, s]); };
      if (k > 0 && missing(k - 1, i)) zface(z0, -1);
      if (k < VROWS.length - 1 && missing(k + 1, i)) zface(z1, 1);
      if (k === B2K && B2W[i] > 0) zface(z0, -1);
      if (k === B2K - 1 && B2W[i] > 0) { b.mat(MAT.CONCRETE_SPALLED).lm(4); Q(b, P3(ta, VR - 0.75, z1), P3(tb, VR - 0.75, z1), P3(tb, RE, z1), P3(ta, RE, z1), [0, 0, 1]); }
      if (row.end === 2) { b.mat(MAT.CONCRETE_BOARD).tint(0.95).lm(4); Q(b, P3(ta, VR - 1.1, z1), P3(tb, VR - 1.1, z1), P3(tb, RE, z1), P3(ta, RE, z1), [0, 0, 1]); }
      if (row.rib) {
        // transverse rib: drops 0.75 (1.1 at the crossing) below the intrados
        const d = row.end === 2 ? 1.1 : 0.75, ri = VR - d;
        b.mat(MAT.CONCRETE_BOARD).tint(0.93, 0.92, 0.9).lm(4);
        Q(b, P3(ta, ri, z0), P3(tb, ri, z0), P3(tb, ri, z1), P3(ta, ri, z1), inward(tm));
        if (!(k === B2K - 1 && B2W[i] > 0) && row.end !== 2) Q(b, P3(ta, ri, z1), P3(tb, ri, z1), P3(tb, VR, z1), P3(ta, VR, z1), [0, 0, 1]);
        Q(b, P3(ta, ri, z0), P3(tb, ri, z0), P3(tb, VR, z0), P3(ta, VR, z0), [0, 0, -1]);
        // a chamfer band along the rib's soffit
        b.mat(MAT.CONCRETE_SMOOTH).tint(0.98);
        Q(b, P3(ta, ri + 0.001, z0 + 0.25), P3(tb, ri + 0.001, z0 + 0.25), P3(tb, ri - 0.06, z0 + 0.32), P3(ta, ri - 0.06, z0 + 0.32), inward(tm));
        continue;
      }
      // coffer: frame ring at VR, two steps up to the back at VR + 0.42
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.9 + R() * 0.08, 0.89 + R() * 0.06, 0.86 + R() * 0.05).lm(4);
      const m0 = 0.11 / VR, m1 = 0.23 / VR, m2 = 0.33 / VR, zm0 = 0.11, zm1 = 0.23, zm2 = 0.33;
      const ring = (r, mt, mz) => [P3(ta + mt, r, z0 + mz), P3(tb - mt, r, z0 + mz), P3(tb - mt, r, z1 - mz), P3(ta + mt, r, z1 - mz)];
      const outer = [P3(ta, VR, z0), P3(tb, VR, z0), P3(tb, VR, z1), P3(ta, VR, z1)];
      const strip = (A, B2, want) => { for (let e = 0; e < 4; e++) Q(b, A[e], A[(e + 1) % 4], B2[(e + 1) % 4], B2[e], want); };
      const inn = inward(tm);
      const r1a = ring(VR, m0, zm0), r1b = ring(VR + 0.2, m0, zm0), r2a = ring(VR + 0.2, m1, zm1), r2b = ring(VR + 0.42, m1, zm1);
      strip(outer, r1a, inn);
      // step walls face into the coffer (towards its centre)
      const cz = (z0 + z1) / 2;
      const wallW = (A, B2) => { for (let e = 0; e < 4; e++) { const mid = mul(add(A[e], A[(e + 1) % 4]), 0.5), cen = P3(tm, VR + 0.2, cz); Q(b, A[e], A[(e + 1) % 4], B2[(e + 1) % 4], B2[e], sub(cen, mid)); } };
      wallW(r1a, r1b); strip(r1b, r2a, inn); wallW(r2a, r2b);
      const broken = R() < 0.06 && Math.abs(cz + 36) > 6;
      if (broken) { b.mat(MAT.CONCRETE_SPALLED).tint(0.75, 0.72, 0.68); }
      Q(b, r2b[0], r2b[1], r2b[2], r2b[3], inn);
      if (R() < 0.18) {   // stain / boss: a small square boss in the coffer
        const c = P3(tm, VR + 0.36, cz); b.mat(MAT.CONCRETE_SMOOTH).tint(0.8);
        obox(b, c, mul(norm([Math.cos(tm), -Math.sin(tm), 0]), 0.16), mul(inn, 0.06), [0, 0, 0.16]);
      }
    }
  }
  // the north end of the attic (z -0.45..0), between the shell and the roof
  b.mat(MAT.CONCRETE_BOARD).tint(0.85).lm(3);
  for (let x = -8; x < 8 - 1e-6; x += 0.5) {
    const xa = x, xb = x + 0.5, ext = (q) => VCY + Math.sqrt(Math.max(0, RE * RE - q * q));
    const y0 = Math.min(ext(xa), ext(xb)) - 0.08, y1 = Math.max(roofTop(xa), roofTop(xb)) - ROOF.t + 0.06;
    bx(b, xa, y0, -0.45, xb, y1, 0);
  }
  b.pop();
  breachDetail(b, lib);
  buildRoof(b, lib);
}

// the jagged rims, rebar and hanging coffers of B1, the crack of B2
function breachDetail(b, lib) {
  const R = rng(777); b.push();
  const [k0, k1] = B1ROWS;
  const edges = [];
  for (let k = k0 - 1; k <= k1 + 1; k++) for (let i = 0; i < NCOL; i++) {
    const has = !B1.has(k * 100 + i); if (!has) continue;
    const row = VROWS[k], ta = thOf(i), tb = thOf(i + 1);
    if (B1.has(k * 100 + i + 1)) edges.push({ th: tb, z0: row.z0, z1: row.z1, s: 1 });
    if (B1.has(k * 100 + i - 1)) edges.push({ th: ta, z0: row.z0, z1: row.z1, s: -1 });
    if (B1.has((k + 1) * 100 + i)) edges.push({ zc: row.z1, ta, tb, s: 1 });
    if (B1.has((k - 1) * 100 + i)) edges.push({ zc: row.z0, ta, tb, s: -1 });
  }
  for (const e of edges) {
    // chunks of shell still clinging past the break, rebar lacing out of it
    const n = 3 + Math.floor(R() * 3);
    for (let j = 0; j < n; j++) {
      const t = (j + R()) / n;
      let p, out, along;
      if (e.th !== undefined) { const z = e.z0 + (e.z1 - e.z0) * t; p = P3(e.th, VR + 0.5, z); out = [Math.cos(e.th) * e.s, -Math.sin(e.th) * e.s, 0]; along = [0, 0, 1]; }
      else { const th = e.ta + (e.tb - e.ta) * t; p = P3(th, VR + 0.5, e.zc); out = [0, 0, e.s]; along = [Math.cos(th), -Math.sin(th), 0]; }
      const dep = 0.08 + R() * R() * 0.5, w = 0.2 + R() * 0.45, th2 = 0.3 + R() * 0.55;
      const radial = norm(sub(p, [0, VCY, p[2]]));
      b.mat(MAT.CONCRETE_SPALLED).tint(0.85 + R() * 0.1, 0.82, 0.78).lm(0);
      if (R() < 0.8) obox(b, add(add(p, mul(out, dep / 2)), mul(radial, (R() - 0.5) * 0.4)), mul(out, dep / 2 + 0.03), mul(radial, th2 / 2), mul(along, w / 2));
      if (R() < 0.75) for (let q = 0; q < 2; q++) rebar(b, add(add(p, mul(along, (R() - 0.5) * 0.5)), mul(radial, (R() - 0.6) * 0.6)), add(out, [0, -0.5, 0]), 0.4 + R() * 1.4, R, { droop: 0.6 });
    }
  }
  // hanging coffers: blocks of coffer still tied to the rim by their bars, turning slowly in the dust
  const hang = [[3.2, -39.0, 1.3, 0.5], [6.4, -37.6, 2.4, -0.4], [5.0, -33.6, 0.9, 0.9], [2.0, -35.5, 3.6, 0.2]];
  for (const [x, z, drop, rot] of hang) {
    const yTop = VCY + Math.sqrt(VR * VR - x * x) + 0.1, c = [x, yTop - drop - 0.25, z];
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.88, 0.86, 0.82).lm(0);
    const ca = Math.cos(rot), sa = Math.sin(rot), u = [ca * 0.8, 0.25 * sa, sa * 0.3], w = [-sa * 0.3, 0.1, ca * 0.9];
    obox(b, c, u, [0.05 * sa, 0.2, 0.05], w);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.7);
    obox(b, add(c, [0, -0.2, 0]), mul(u, 0.7), [0, 0.04, 0], mul(w, 0.7));
    for (let q = 0; q < 3; q++) {
      const a = add(c, add(mul(u, (q - 1) * 0.7), [0, 0.18, 0])), top = [a[0] + (R() - 0.5) * 0.4, yTop + 0.2, a[2] + (R() - 0.5) * 0.6];
      const mid = add(mul(add(a, top), 0.5), [(R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3]);
      b.push().mat(MAT.RUST_STEEL).tint(1).tube([a, mid, top], 0.012, { segs: 4 }); b.pop();
    }
  }
  // B2: the crack along the rib — torn rebar bridging the gap
  for (let i = 2; i <= 9; i++) {
    if (!(B2W[i] > 0)) continue;
    const ta = thOf(i), tb = thOf(i + 1);
    for (let q = 0; q < 3; q++) {
      const th = ta + (tb - ta) * R(), z = -15.3, r = VR + 0.2 + R() * 0.6;
      const p = P3(th, r, z), qn = P3(th, r + (R() - 0.5) * 0.2, z + B2W[i]);
      if (R() < 0.6) { b.push().mat(MAT.RUST_STEEL).tube([p, add(mul(add(p, qn), 0.5), [0, -0.05 - R() * 0.15, 0]), qn], 0.011, { segs: 4 }); b.pop(); }
      else rebar(b, p, [0, -0.6, 0.5], 0.3 + R() * 0.6, R, { droop: 0.7 });
    }
  }
  b.pop();
}

function buildRoof(b, lib) {
  const R = rng(91);
  const hole = (x, z) => ROOF_HOLES.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1);
  const xs = [-11, -9.2, -6.2, -0.5, 0, 0.5, 6.2, 9.2, 11];
  const zs = [-56.05, -48, -40, -32, -24.6, -19.4, -16, -8, 0];
  const top = (x) => roofTop(x), bot = (x) => roofTop(x) - ROOF.t;
  const present = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && !hole((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
  b.push();
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    if (!present(i, j)) continue;
    const xa = xs[i], xc = xs[i + 1], za = zs[j], zc = zs[j + 1], up = [xa >= 0 ? ROOF.slope : -ROOF.slope, 1, 0];
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.58, 0.63, 0.67).lm(3);         // lead
    Q(b, [xa, top(xa), za], [xc, top(xc), za], [xc, top(xc), zc], [xa, top(xa), zc], up);
    b.mat(MAT.CONCRETE_ROUGH).tint(0.7).lm(2);
    Q(b, [xa, bot(xa), za], [xc, bot(xc), za], [xc, bot(xc), zc], [xa, bot(xa), zc], mul(up, -1));
    const edge = (x, s) => { b.mat(MAT.CONCRETE_ROUGH).tint(0.8).lm(3); Q(b, [x, bot(x), za], [x, top(x), za], [x, top(x), zc], [x, bot(x), zc], [s, 0, 0]); };
    if (!present(i - 1, j)) edge(xa, -1);
    if (!present(i + 1, j)) edge(xc, 1);
    const zedge = (z, s) => { b.mat(MAT.CONCRETE_ROUGH).tint(0.8).lm(3); Q(b, [xa, bot(xa), z], [xc, bot(xc), z], [xc, top(xc), z], [xa, top(xa), z], [0, 0, s]); };
    if (!present(i, j - 1) && j > 0) zedge(za, -1);
    if (!present(i, j + 1) || j === zs.length - 2) zedge(zc, 1);
  }
  // standing seams of the lead, ridge roll, gutters
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.55, 0.6, 0.64).lm(0).tess(6);
  for (let z = -55.6; z < -0.3; z += 0.85) for (const s of [-1, 1]) {
    let x0 = 0.15, on = false, start = 0;
    for (let x = 0.15; x <= 10.95; x += 0.4) {
      const ok = !hole(s * x, z) && !hole(s * (x + 0.4), z);
      if (ok && !on) { on = true; start = x; } if ((!ok || x + 0.4 > 10.95) && on) { on = false; const xe = ok ? x + 0.4 : x; if (xe - start > 0.3) { const p0 = [s * start, top(start) + 0.03, z], p1 = [s * xe, top(xe) + 0.03, z]; b.push(); bar(b, p0, p1, 0.04, 0.06); b.pop(); } }
    }
  }
  b.tess(1).mat(MAT.CONCRETE_SMOOTH).tint(0.5, 0.55, 0.58);
  for (let j = 0; j < zs.length - 1; j++) { const za = zs[j], zc = zs[j + 1]; if (hole(0.1, (za + zc) / 2) || hole(-0.1, (za + zc) / 2)) continue; b.push(); bar(b, [0, ROOF.ridge + 0.04, za], [0, ROOF.ridge + 0.04, zc], 0.22, 0.18); b.pop(); }
  // jagged rims of the roof holes with rebar and peeled lead
  b.lm(0);
  for (const h of ROOF_HOLES) {
    const sides = [[[h.x0, h.z0], [h.x1, h.z0], [0, 0, 1]], [[h.x0, h.z1], [h.x1, h.z1], [0, 0, -1]], [[h.x0, h.z0], [h.x0, h.z1], [1, 0, 0]], [[h.x1, h.z0], [h.x1, h.z1], [-1, 0, 0]]];
    for (const [a, c, out] of sides) {
      if (Math.abs(a[0]) > 10.9 && a[0] === c[0]) continue;
      // split along the slope so each tooth follows the roof
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 0.7));
      for (let q = 0; q < n; q++) {
        const t0 = q / n, t1 = (q + 1) / n, xa = a[0] + (c[0] - a[0]) * t0, xc = a[0] + (c[0] - a[0]) * t1, za = a[1] + (c[1] - a[1]) * t0, zc = a[1] + (c[1] - a[1]) * t1;
        if ((xa < 0 && xc > 0) || (Math.abs(xa) < 0.5 && Math.abs(xc) < 0.5 && a[0] !== c[0] && false)) continue;
        const xm = (xa + xc) / 2; if (Math.abs(xm) > 10.9) continue;
        b.mat(MAT.CONCRETE_SPALLED).tint(0.8);
        if (R() < 0.75) {
          const dep = 0.06 + R() * R() * 0.6, y = top(xm) - ROOF.t / 2 - (R() < 0.3 ? R() * 0.15 : 0);
          const A = [(xc - xa) / 2, (top(xc) - top(xa)) / 2, (zc - za) / 2], O = [out[0] * (dep / 2 + 0.01), 0, out[2] * (dep / 2 + 0.01)];
          obox(b, [xm + out[0] * dep / 2, y, (za + zc) / 2 + out[2] * dep / 2], A, [0, ROOF.t / 2 * (0.6 + 0.4 * R()), 0], O);
        }
        if (R() < 0.5) rebar(b, [xm, top(xm) - 0.2, (za + zc) / 2], add(out, [0, -0.4, 0]), 0.3 + R() * 1.2, R, { droop: 0.5 });
        if (R() < 0.35) {   // a lead sheet peeled back from the rim and curled up
          b.mat(MAT.CONCRETE_SMOOTH).tint(0.56, 0.6, 0.63);
          const w = 0.5 + R() * 0.4, base = [xm - out[0] * 0.4, top(xm) + 0.02, (za + zc) / 2 - out[2] * 0.4], dirIn = mul(out, -1);
          const side = norm([out[2], 0, -out[0]]), pts = [];
          for (let s = 0; s <= 5; s++) { const a2 = s / 5 * (1.6 + R() * 1.2); pts.push(add(base, add(mul(dirIn, -Math.sin(a2) * 0.35), [0, (1 - Math.cos(a2)) * 0.35, 0]))); }
          for (let s = 0; s < 5; s++) { const p = pts[s], q2 = pts[s + 1]; Q(b, add(p, mul(side, -w / 2)), add(p, mul(side, w / 2)), add(q2, mul(side, w / 2)), add(q2, mul(side, -w / 2)), [0, 1, 0]); Q(b, add(p, mul(side, -w / 2)), add(p, mul(side, w / 2)), add(q2, mul(side, w / 2)), add(q2, mul(side, -w / 2)), [0, -1, 0]); }
        }
      }
    }
  }
  b.pop();
}
