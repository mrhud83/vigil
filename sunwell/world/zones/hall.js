// world/zones/hall.js — the hangar: a round hall cut into rock under a 76 m opening.
// Everything is in metres. Angles: a point at angle a and radius r is (r cos a, y, r sin a).
import { thopter } from '../thopter.js';
import { dressing } from '../dressing.js';
import { galleryStone } from '../gallery.js';
import { exterior } from '../exterior.js';

export const zone = { name: 'hall', bounds: [-107, -0.45, -107, 107, 37.3, 107], probe: [3, 4.2, 9], fog: 1 };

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

export function build(b, lib) {
  const { MAT, H, rng } = lib, R = rng(4411);
  const RH = H.R_HALL, YF = H.Y_FLOOR, NB = H.BAYS, NF = NB * 4, da = TAU / NF;
  const axisBay = (i) => { const k = ((i % NF) + NF) % NF, m = k % (NF / 4); return m < 4 || m >= NF / 4 - 4; };   // facets inside one of the four dark bays

  // ---- floor ---------------------------------------------------------------------------------
  { const E = RH + 17; b.mat(MAT.FLOOR).lm(4).quad([-E, YF, -E], [-E, YF, E], [E, YF, E], [E, YF, -E]); }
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
  // pilasters on every bay line, each with a plain capital under the ceiling
  for (let k = 0; k < NB; k++) {
    const a = k * TAU / NB, axis = k % (NB / 4) === 0, jamb = (k % (NB / 4) === 1) || (k % (NB / 4) === NB / 4 - 1);
    b.push().rotY(-a);
    b.mat(MAT.BLOCK).lm(5);
    const deep = axis || jamb ? RH + 2.2 : RH + 0.4;
    b.box(RH - 1.15, YF, -0.95, deep, H.Y_T2, 0.95, '-y+y');
    b.box(RH - 1.35, YF, -1.15, RH + 0.4, 0.75, 1.15, '-y');                // base block
    b.mat(MAT.CAST).box(RH - 1.5, H.Y_T2 - 0.7, -1.2, RH + 0.4, H.Y_T2, 1.2, '+y');   // capital
    b.pop();
    b.collide(Math.cos(a) * (RH - 0.35) - 1.2, YF, Math.sin(a) * (RH - 0.35) - 1.2, Math.cos(a) * (RH - 0.35) + 1.2, 8, Math.sin(a) * (RH - 0.35) + 1.2);
  }

  // ---- the four bays (dark side halls on the axes) ---------------------------------------------
  const BW = H.BAY.w, BD = H.BAY.d, X0 = RH + 1.0, X1 = X0 + BD, YC = LINT + 1.4;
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
    const RI = RH - 2, rx0 = c ? Math.min(c * RI, c * (X1 - 0.6)) : -BW + 0.1, rx1 = c ? Math.max(c * RI, c * (X1 - 0.6)) : BW - 0.1, rz0 = s ? Math.min(s * RI, s * (X1 - 0.6)) : -BW + 0.1, rz1 = s ? Math.max(s * RI, s * (X1 - 0.6)) : BW - 0.1;
    b.floor(rx0, rz0, rx1, rz1, YF, { surf: 'stone' });
    // the central pier
    const px = c * (RH + 0.6), pz = s * (RH + 0.6); b.collide(px - (c ? 1.7 : 1.0), YF, pz - (s ? 1.7 : 1.0), px + (c ? 1.7 : 1.0), 8, pz + (s ? 1.7 : 1.0));
  }

  // ---- ceiling ---------------------------------------------------------------------------------
  // A flat slab, its outer ring a little higher, and round the opening a broad slope that climbs to a sharp rim.
  const ND = 320, dd = TAU / ND;
  b.mat(MAT.SMOOTH).lm(3);
  annulus(b, H.R_T2, RH, H.Y_T2, 0, TAU, NF, false);
  ringWall(b, H.R_T2, H.Y_LIP, H.Y_T2, 0, TAU, NF, false);
  annulus(b, H.R_T1 + 0.5, H.R_T2, H.Y_LIP, 0, TAU, NF, false);

  // One course of stone round the opening: long panels let into the face between piers, and blocks that stand proud of it.
  // Returns how far each facet stands forward of the course's own radius.
  const course = (r, y0, y1, o) => {
    const lean = o.lean || 0, Q = (rr, a, y) => P(rr + lean * (y - y0), a, y), wallQ = (rr, ya, yc, a0, a1) => b.quad(Q(rr, a0, ya), Q(rr, a1, ya), Q(rr, a1, yc), Q(rr, a0, yc), [[a0 * rr, ya], [a1 * rr, ya], [a1 * rr, yc], [a0 * rr, yc]]);
    const off = new Float32Array(ND), panel = new Uint8Array(ND);
    { let n = Math.floor(R() * 6); const end = n + ND;
      while (n < end) { n += o.gap; const len = o.len[0] + Math.floor(R() * o.len[1]), t = R(), pr = t < o.proud ? -(o.depth[0] + R() * o.depth[1]) : 0, pn = t >= o.proud && t < o.proud + o.panels ? 1 : 0;
        for (let j = 0; j < len && n < end; j++, n++) { off[n % ND] = pr; panel[n % ND] = pn; } } }
    const REC = o.rec, yb = y0 + o.fb, yt = y1 - o.ft, bands = [[y0, yb], [yb, yt], [yt, y1]];
    const rad = (f, bd) => { const g = ((f % ND) + ND) % ND; return r + off[g] + (panel[g] && bd === 1 ? REC : 0); };
    for (let f = 0; f < ND; f++) {
      const a0 = f * dd, a1 = a0 + dd, rf = r + off[f];
      b.mat(o.mat ?? MAT.SMOOTH).lm(5);
      if (panel[f]) {
        wallQ(rf, y0, yb, a0, a1); wallQ(rf + REC, yb, yt, a0, a1); wallQ(rf, yt, y1, a0, a1);
        b.lm(0);
        if (REC > 0) { b.quad(Q(rf, a0, yb), Q(rf, a1, yb), Q(rf + REC, a1, yb), Q(rf + REC, a0, yb)); b.quad(Q(rf, a0, yt), Q(rf + REC, a0, yt), Q(rf + REC, a1, yt), Q(rf, a1, yt)); }   // let in: sill and head
        else { b.quad(Q(rf, a0, yb), Q(rf + REC, a0, yb), Q(rf + REC, a1, yb), Q(rf, a1, yb)); b.quad(Q(rf, a0, yt), Q(rf, a1, yt), Q(rf + REC, a1, yt), Q(rf + REC, a0, yt)); }          // standing proud: underside and top
      } else wallQ(rf, y0, y1, a0, a1);
      if (o.ledge) { b.lm(4); b.quad(Q(rf, a0, y1), Q(rf, a1, y1), P(o.ledge, a1, y1), P(o.ledge, a0, y1)); }          // ledge on top
      if (o.under && off[f] < 0) { b.lm(0); b.quad(Q(rf, a0, y0), Q(r + 0.05, a0, y0), Q(r + 0.05, a1, y0), Q(rf, a1, y0)); }   // underside of a proud block
      b.lm(0);                                                 // return faces where this facet and the one before stand at different depths
      bands.forEach(([ya, yc], bd) => { const prev = rad(f - 1, bd), cur = rad(f, bd); if (Math.abs(prev - cur) < 0.01) return; const lo = Math.min(prev, cur), hi = Math.max(prev, cur);
        if (prev > cur) b.quad(Q(hi, a0, ya), Q(lo, a0, ya), Q(lo, a0, yc), Q(hi, a0, yc)); else b.quad(Q(lo, a0, ya), Q(hi, a0, ya), Q(hi, a0, yc), Q(lo, a0, yc)); });
    }
    return off;
  };

  // the low fascia at the foot of the cove, a band of long panels facing the centre
  course(H.R_T1, H.Y_LIP, H.Y_FOOT, { gap: 1, len: [10, 12], proud: 0, panels: 0.8, depth: [0, 0], rec: 0.4, fb: 0.7, ft: 0.75, ledge: 0, under: false });
  b.mat(MAT.SMOOTH).lm(0); annulus(b, H.R_T1, H.R_T1 + 0.5, H.Y_LIP, 0, TAU, ND, false);
  // the cove: flat where it leaves the fascia, steepening to the rim
  {
    const NC = 14, TH = 0.8, W = H.R_T1 - H.R_OC, HC = H.Y_RIM - H.Y_FOOT, sn = Math.sin(TH), cs = 1 - Math.cos(TH);
    const RISE = 0.32, HS = HC - 2 * RISE, prof = [];                    // two shallow rings step the slope, as cast in three pours
    for (let k = 0; k <= NC; k++) { const th = TH * k / NC, up = RISE * ((k > 5 ? 1 : 0) + (k > 10 ? 1 : 0)), pt = [H.R_T1 - W * Math.sin(th) / sn, H.Y_FOOT + HS * (1 - Math.cos(th)) / cs + up]; if (k === 6 || k === 11) prof.push([pt[0], pt[1] - RISE]); prof.push(pt); }
    b.mat(MAT.SMOOTH).lm(3);
    for (let k = 0; k + 1 < prof.length; k++) { const [ro, yo] = prof[k], [ri, yi] = prof[k + 1];
      for (let f = 0; f < ND; f += 2) { const a0 = f * dd, a1 = a0 + 2 * dd; b.quad(P(ri, a1, yi), P(ri, a0, yi), P(ro, a0, yo), P(ro, a1, yo), [[a1 * ri, k + 1], [a0 * ri, k + 1], [a0 * ro, k], [a1 * ro, k]]); } }
  }
  // ---- the shaft above the rim ------------------------------------------------------------------
  // A plain sunlit band at the rim, then two courses set back, each with long bars standing proud, up to the ground.
  H.TIERS.forEach(([r, y0, y1], k) => {
    b.tint(1.3, 1.28, 1.24);                                // the stone out in the weather is bleached paler than the hall
    const last = k + 1 === H.TIERS.length, ledge = (last ? H.R_GROUND : H.TIERS[k + 1][0]) + 0.05, lean = H.LEAN;
    if (k === 0) course(r, y0, y1, { gap: 0, len: [14, 20], proud: 0.14, panels: 0, depth: [0.25, 0.15], rec: 0.3, fb: 1, ft: 1, ledge, lean, under: true });          // the plain band at the rim
    else course(r, y0, y1, { gap: 1, len: [10, 16], proud: 0.16, panels: 0.72, depth: [0.35, 0.5], rec: -0.32, fb: k === 1 ? 1.55 : 1.15, ft: k === 1 ? 1.3 : 1.3, ledge, lean, under: false });   // long bars standing proud of the face
  });
  b.tint(1);

  // ---- what stands in it ------------------------------------------------------------------------
  galleryStone(b, lib);
  exterior(b, lib);
  dressing(b, lib);
  thopter(b, lib);

  // ---- places -------------------------------------------------------------------------------------
  b.place('The floor', -56, 44, 0, 3.0, 0, YF + 0.3);
  b.place('Under the opening', 13, -15, -2, 2.2, 3, 0.3);
  b.place('West bay', -(RH + 3), 4, 0, 6, 0, YF + 0.3);
  b.place('By the wall', 34, 78, -6, 9, -10, YF + 0.3);
}

