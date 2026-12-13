// world/choir/pave.js — the pavement: individual 8 cm slabs with joints, some heaved, cracked or missing, laid on the slab
// (top -0.08). Crossing: black marble; transepts and aisles: dark honed stone on the 1.5 m grid; choir: travertine with black
// borders; apse and ambulatory: radial courses of travertine and veined marble.
import { MAT } from '../defs.js';
import { rng, FLAG } from '../kit.js';
import { P } from '../plan.js';
import * as G from './geo.js';
import { C, apV } from './shell.js';

const T = 0.08, J = 0.004;

export function buildPavement(b, S) {
  const R = rng(9001);
  const hs = P.HOLE_SECRET, holes = [
    [P.GRATE.x0 - 0.12, P.GRATE.z0 - 0.12, P.GRATE.x1 + 0.12, P.GRATE.z1 + 0.12],
    [P.HOLE_STAIR.x0 - 0.15, P.HOLE_STAIR.z0 - 0.15, P.HOLE_STAIR.x1 + 0.15, P.HOLE_STAIR.z1 + 0.15],
    [hs.x0, hs.z0, hs.x1, hs.z1], C.POOL,
  ];
  const under = S.under || [];
  const blocked = (x0, z0, x1, z1) => holes.some((h) => x0 < h[2] && x1 > h[0] && z0 < h[3] && z1 > h[1]);
  const disturb = S.disturb || (() => 0);   // 0..1: how damaged the floor is here (heave, cracks, missing)
  S.missing = [];
  // one slab: rect, material, tint; damage from the disturbance field
  const slab = (x0, z0, x1, z1, mat, tint) => {
    if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
    if (blocked(x0, z0, x1, z1)) return;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (under.some((h) => cx > h[0] && cx < h[2] && cz > h[1] && cz < h[3])) return;
    const d = disturb(cx, cz), r = R();
    if (r < 0.012 + d * 0.12) { S.missing.push([x0, z0, x1, z1]); return; }
    const t = 0.92 + R() * 0.16; b.mat(mat).tint(tint[0] * t, tint[1] * t, tint[2] * t * (0.97 + R() * 0.06));
    const a = [x0 + J, z0 + J], c = [x1 - J, z1 - J];
    const lift = d > 0.15 && R() < d ? R() * 0.07 * d : 0, tilt = lift > 0 ? (R() - 0.5) * 0.12 * d : 0;
    if (R() < 0.03 + d * 0.3) {   // cracked in two (or three) along a random line
      const ang = R() * Math.PI, nx = Math.cos(ang), nz = Math.sin(ang), dd = nx * cx + nz * cz + (R() - 0.5) * 0.3 * (x1 - x0);
      const poly = [[a[0], a[1]], [c[0], a[1]], [c[0], c[1]], [a[0], c[1]]];
      const p1 = G.clipPoly(poly, nx, nz, dd - 0.002), p2 = G.clipPoly(poly, -nx, -nz, -dd - 0.002);
      for (const [pp, k] of [[p1, 0], [p2, 1]]) {
        if (pp.length < 3) continue;
        const sink = k === 1 ? -R() * 0.012 * (1 + d * 3) : lift;
        G.prism(b, pp, -T, sink, '-y');
      }
      return;
    }
    if (tilt !== 0) { b.push().translate(cx, 0, cz).rotX(tilt).rotZ(tilt * 0.7).translate(-cx, 0, -cz); b.box(a[0], -T, a[1], c[0], lift, c[1], '-y'); b.pop(); }
    else b.box(a[0], -T, a[1], c[0], 0, c[1], '-y');
  };
  // rectangular field on a grid of `size` aligned to multiples of size (so modelled joints meet the texture's own grid)
  const field = (rect, size, pick, align = size) => {
    const [rx0, rz0, rx1, rz1] = rect;
    for (let x = Math.floor(rx0 / align) * align; x < rx1 - 1e-6; x += size) for (let z = Math.floor(rz0 / align) * align; z < rz1 - 1e-6; z += size) {
      const x0 = Math.max(x, rx0), x1 = Math.min(x + size, rx1), z0 = Math.max(z, rz0), z1 = Math.min(z + size, rz1);
      const [mat, tint] = pick(Math.round(x / size), Math.round(z / size));
      slab(x0, z0, x1, z1, mat, tint);
    }
  };
  b.push().lm(14).flags(FLAG.NOTESS);
  const BLACK = [MAT.MARBLE_BLACK, [1.6, 1.55, 1.5]], STONE = [MAT.FLOOR_STONE, [1, 1, 1]], TRAV = [MAT.TRAVERTINE, [0.95, 0.92, 0.86]], VEIN = [MAT.MARBLE_VEINED, [0.92, 0.94, 0.9]];
  // crossing: black marble 1 m, a travertine band ring at the edges
  field([-8, 0, 8, 18], 1.0, (i, k) => (i === -8 || i === 7 || k === 0 || k === 17 ? TRAV : BLACK));
  // transepts (|x| 8..34): honed stone 1.5 m grid
  for (const s of [1, -1]) {
    const rx = (x0, x1) => (s > 0 ? [x0, x1] : [-x1, -x0]);
    { const [a, c] = rx(8, 17.05); field([a, 0, c, 17.05], 1.5, () => STONE); }
    { const [a, c] = rx(17.05, 34.0); field([a, 0.75, c, 17.0], 1.5, () => STONE); }
    // choir aisles
    { const [a, c] = rx(8, 17.0); field([a, 17.05, c, 38.0], 1.5, () => STONE); }
  }
  // choir: travertine 1.2 m, black marble border strips and a black frame round the pool
  field([-7.4, 18, 7.4, 38], 1.2, (i, k) => ((i + k) % 5 === 0 ? VEIN : TRAV), 1.2);
  field([-8, 18, -7.4, 38], 0.6, () => BLACK); field([7.4, 18, 8, 38], 0.6, () => BLACK);
  // apse & ambulatory: radial courses per segment (travertine / veined marble alternating rings)
  const t18 = Math.tan(18 * G.D2R), plinth = S.plinthRect || [-5.2, 32.3, 5.2, 46.8];
  for (let k = 0; k < 5; k++) {
    const am = (C.ANG[k] + C.ANG[k + 1]) / 2;
    let ring = 0;
    for (let d0 = 0.6; d0 < C.WALL_APO_IN - 0.05; d0 += 0.9, ring++) {
      const d1 = Math.min(d0 + 0.9, C.WALL_APO_IN + 0.02), L = 1.1, tmax = d1 * t18, n = Math.ceil(2 * tmax / L), off = (ring % 2) * 0.5 * L;
      for (let i = -1; i <= n; i++) {
        const ta = -tmax + i * L + off, tb = ta + L; if (tb < -tmax || ta > tmax) continue;
        const qa0 = G.clamp(ta, -d0 * t18, d0 * t18), qb0 = G.clamp(tb, -d0 * t18, d0 * t18), qa1 = G.clamp(ta, -tmax, tmax), qb1 = G.clamp(tb, -tmax, tmax);
        if (qb1 - qa1 < 0.08) continue;
        // world centre for the tests
        const mc = (d0 + d1) / 2, mt = (Math.max(qa0, qa1) + Math.min(qb0, qb1)) / 2;
        const wx = C.AC[0] + mc * Math.cos(am) - mt * Math.sin(am), wz = C.AC[1] + mc * Math.sin(am) + mt * Math.cos(am);
        if (wx > plinth[0] && wx < plinth[2] && wz > plinth[1] && wz < plinth[3]) continue;
        if (blocked(wx - 0.5, wz - 0.5, wx + 0.5, wz + 0.5) && holes.slice(2, 3).some((h) => wx > h[0] - 0.6 && wx < h[2] + 0.6 && wz > h[1] - 0.6 && wz < h[3] + 0.6)) continue;
        const d = disturb(wx, wz), r = R();
        if (r < 0.012 + d * 0.12) continue;
        const [mat, tint] = ring % 3 === 1 ? VEIN : TRAV, tt = 0.92 + R() * 0.16; b.mat(mat).tint(tint[0] * tt, tint[1] * tt, tint[2] * tt);
        const sink = d > 0.2 && R() < d ? -R() * 0.02 : 0;
        G.frame(b, C.AC[0], C.AC[1], am);
        G.quadPrism(b, [d0 + J, qa0 + J], [d1 - J, qa1 + J], [d1 - J, qb1 - J], [d0 + J, qb0 - J], -T, sink, '-y');
        b.pop();
      }
    }
  }
  b.pop();
}
