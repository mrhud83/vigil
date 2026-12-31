// Nibbio: single source of dimensions for the flying machine. Written by the machine builder.
// Plain ES module, no imports, safe in Node, workers and the page.
//
// BODY FRAME (metres): +x right wing, +y up, -z forward. Origin = design centre of mass, machine plus pilot in cruise.
// Dimensions were measured by solving the owner's renders together as photographs of one symmetric object
// (tools/craft/measure_refs.py), scaled so that the wooden pilot is a 1.75 m person. See docs/MACHINE.md.
//
// SIGNS: flapAngle +up (tip rises), sweep +aft (tip goes back), twist +nose up, bend +up (metres, normal to the un-flapped wing).
//        Both wings use the same signs. Left wing = right wing mirrored in x.
// SIDES: 'R' (+x) and 'L' (-x). side number s = +1 / -1.

export const G = 9.81;
const lerp = (a, b, t) => a + (b - a) * t;
const v3 = (x, y, z) => [x, y, z];

/* ------------------------------------------------------------------ curves */
// Cubic Hermite through points, t in 0..1 over chord-length parameter.
export function curve(pts) {
  const n = pts.length, acc = [0];
  for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const L = acc[n - 1];
  const tan = pts.map((p, i) => {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), h = (acc[b] - acc[a]) || 1;
    return [0, 1, 2].map(k => (pts[b][k] - pts[a][k]) / h);
  });
  const at = t => {
    const s = Math.min(Math.max(t, 0), 1) * L;
    let i = 0; while (i < n - 2 && s > acc[i + 1]) i++;
    const h = acc[i + 1] - acc[i] || 1, u = (s - acc[i]) / h, u2 = u * u, u3 = u2 * u;
    return [0, 1, 2].map(k => (2 * u3 - 3 * u2 + 1) * pts[i][k] + (u3 - 2 * u2 + u) * h * tan[i][k] + (-2 * u3 + 3 * u2) * pts[i + 1][k] + (u3 - u2) * h * tan[i + 1][k]);
  };
  // t at which component k reaches value (component must be monotone along the curve)
  const solve = (k, value) => {
    let a = 0, b = 1; const up = pts[n - 1][k] > pts[0][k];
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((at(m)[k] < value) === up) a = m; else b = m; }
    return (a + b) / 2;
  };
  return { at, solve, length: L, pts, knots: acc.map(a => a / L) };
}

/* ------------------------------------------------------------------ wing */
// Planform is written in the pose of the reference renders, then swung aft by REF_SWEEP about the lashing joint.
// So: wing.sweep = -REF_SWEEP reproduces the reference pictures; 0 is the cruise rest pose.
export const REF_SWEEP = 0.22;

export const HINGE = {
  flap: { point: [0, 0.205, 0], axis: [0, 0, 1], min: -0.52, max: 0.70 },         // longitudinal dowel through the centre stirrup
  sweep: { point: [0.72, 0.19, -0.40], axis: [0, 1, 0], min: -0.30, max: 0.45 },  // the pegged, lashed joint of root pole and spars (mirror x for L)
  tailPitch: { point: [0, -0.10, 0.20], axis: [1, 0, 0], min: -0.35, max: 0.35 }, // + = tip up
  tailYaw: { point: [0, -0.10, 0.20], axis: [0, 1, 0], min: -0.30, max: 0.30 }    // + = tip to the right
};
const J = HINGE.sweep.point, cs = Math.cos(REF_SWEEP), sn = Math.sin(REF_SWEEP);
const toRest = p => {
  const x = p[0] - J[0], z = p[2] - J[2];
  return p[0] <= 0.60 ? p.slice() : [J[0] + x * cs - z * sn, p[1], J[2] + x * sn + z * cs];
};

// Reference-pose control points, right wing.
const LE_REF = [v3(0.74, 0.185, -0.415), v3(0.86, 0.190, -0.55), v3(1.05, 0.215, -0.665), v3(1.40, 0.250, -0.80), v3(1.80, 0.235, -0.94), v3(2.25, 0.160, -1.07), v3(2.65, 0.060, -1.15)];
const TIP_REF = [v3(2.65, 0.060, -1.15), v3(3.03, 0.010, -0.82), v3(3.32, -0.030, -0.40), v3(3.55, -0.035, 0.10)];
const TE_REF = [v3(0.66, 0.175, -0.05), v3(1.00, 0.165, 0.12), v3(1.45, 0.150, 0.34), v3(1.90, 0.115, 0.50), v3(2.30, 0.070, 0.57), v3(2.68, 0.025, 0.52), v3(3.05, -0.010, 0.34), v3(3.55, -0.035, 0.10)];
const LE_X = [0.78, 0.97, 1.22, 1.50, 1.78, 2.07, 2.36, 2.65];

/* ---- ribs: 7 slender ribs plus the tip pole = 8 lines. Each is one column of the cloth grid. */
export const RIB_COUNT = 8;
// clothEnd: the cloth hem sits at this fraction of the rib; the rest of the rib is a bare point.
export const CLOTH_WING = { nu: 24, nv: 14, ribCols: [0, 3, 6, 9, 13, 16, 20, 23], clothEnd: 0.875 };
const CAMBER = [0.045, 0.060, 0.080, 0.092, 0.090, 0.078, 0.055, 0.0];
const camberShape = v => { const m = 0.34; return v < m ? 1 - ((m - v) / m) ** 2 : 1 - ((v - m) / (1 - m)) ** 2; };   // 0 at the ends, 1 at v = 0.34

const leRefCurve = curve(LE_REF);
const tipRefCurve = curve(TIP_REF);
function ribRef(i, v) {                  // right wing, reference pose, v 0 (leading spar) .. 1 (bare rib end)
  if (i === RIB_COUNT - 1) return tipRefCurve.at(v);
  const a = leRefCurve.at(leRefCurve.solve(0, LE_X[i])), b = TE_REF[i], c = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const fan = v * v * 0.35 + v * 0.65;   // ribs leave the spar almost square and then fan outboard, as feathers do
  return [lerp(a[0], b[0], fan), lerp(a[1], b[1], v) + c * CAMBER[i] * camberShape(v), lerp(a[2], b[2], v)];
}
const ribRest = (i, v) => toRest(ribRef(i, v));

// The mid spar carries the ribs from below: its line is taken from the crossings, one rib and one pole radius under the skin.
const MID_Z = [-0.385, -0.385, -0.385, -0.390, -0.400, -0.410, -0.415, -0.400], MID_R = [0.034, 0.034, 0.034, 0.033, 0.031, 0.029, 0.026, 0.022];
const MID_REF = [v3(0.62, 0.128, -0.372), ...MID_Z.map((z, i) => {
  let a = 0, b = 1; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (ribRef(i, m)[2] < z) a = m; else b = m; }
  const p = ribRef(i, a); return v3(p[0], p[1] - (i ? 0.024 : 0.012) - MID_R[i], z);
})];
{ const p = MID_REF[8], q = MID_REF[7]; MID_REF.push(v3(p[0] + (p[0] - q[0]) * 0.24, p[1] + (p[1] - q[1]) * 0.24, p[2] + 0.02)); }

export const SPARS = {
  // the root pole of each wing runs through the centre to a cut end on the other side. Right wing = rear pole, left wing = front pole.
  root: { z: { R: -0.355, L: -0.450 }, y: 0.205, innerEnd: -0.62, blendFrom: 0.40, blendTo: 0.74, radius: 0.040 },
  leading: { pts: LE_REF.map(toRest), radius: [0.038, 0.036, 0.034, 0.031, 0.028, 0.023, 0.016] },
  mid: { pts: MID_REF.map(toRest), radius: [0.034, ...MID_R, 0.020] },
  tipPole: { pts: TIP_REF.map(toRest), radius: [0.016, 0.014, 0.013, 0.010] }
};
export const leadingCurve = curve(SPARS.leading.pts);
export const midCurve = curve(SPARS.mid.pts);
export const tipCurve = curve(SPARS.tipPole.pts);

const RIB_N = 24, RIB_TAB = Array.from({ length: RIB_COUNT }, (_, i) => curve(Array.from({ length: RIB_N + 1 }, (_, k) => ribRest(i, k / RIB_N))));
export const RIBS = RIB_TAB.map((c, i) => ({
  index: i, col: CLOTH_WING.ribCols[i], isTipPole: i === RIB_COUNT - 1, length: c.length,
  pts: Array.from({ length: 13 }, (_, k) => ribRest(i, k / 12)),
  radius: i === RIB_COUNT - 1 ? [0.016, 0.010] : [0.0135, 0.0075]
}));
const ribAt = (i, v) => { const f = Math.min(Math.max(v, 0), 1) * RIB_N, k = Math.min(Math.floor(f), RIB_N - 1), P = RIB_TAB[i].pts; return [0, 1, 2].map(q => lerp(P[k][q], P[k + 1][q], f - k)); };

/** Rest position on the wing surface. gu 0..23 (grid column, may be fractional), v 0..1 along the rib including the bare end. */
export function wingSurface(gu, v, side = 1) {
  const C = CLOTH_WING.ribCols; let i = 0; while (i < C.length - 2 && gu > C[i + 1]) i++;
  const t = (gu - C[i]) / (C[i + 1] - C[i]), a = ribAt(i, v), b = ribAt(i + 1, v);
  const pm = i > 0 ? ribAt(i - 1, v) : [0, 1, 2].map(k => 2 * a[k] - b[k]), pn = i < C.length - 2 ? ribAt(i + 2, v) : [0, 1, 2].map(k => 2 * b[k] - a[k]);
  const t2 = t * t, t3 = t2 * t;
  const r = [0, 1, 2].map(k => { const m0 = (b[k] - pm[k]) * .5, m1 = (pn[k] - a[k]) * .5; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; });
  if (v < 1e-6) { const q = lerp(LE_T[i], LE_T[i + 1], t), s = leadingCurve.at(q); r[0] = s[0]; r[1] = s[1]; r[2] = s[2]; }        // the laced edge follows the spar exactly
  r[1] -= 0.012 * Math.sin(Math.PI * t) ** 2 * Math.sin(Math.PI * Math.min(v / .875, 1));                                        // skin hangs a little between ribs
  return [r[0] * side, r[1], r[2]];
}
const LE_T = LE_X.map(x => leRefCurve.solve(0, x)); LE_T[7] = 1;
/** v of a cloth row at a column (the hem is cut in scallops between the ribs). */
export function clothRowV(gu, row) {
  const C = CLOTH_WING.ribCols; let i = 0; while (i < C.length - 2 && gu > C[i + 1]) i++;
  const t = (gu - C[i]) / (C[i + 1] - C[i]), hem = CLOTH_WING.clothEnd - 0.034 * Math.sin(Math.PI * t), f = row / (CLOTH_WING.nv - 1);
  return hem * (0.85 * f + 0.15 * f * f);   // rows a little denser at the leading edge
}
/** Rest cloth grid of a wing. Float32Array(nu*nv*3), index = (row*nu + col)*3; col 0 = root rib .. 23 = tip pole, row 0 = leading spar .. 13 = hem. */
export function wingClothRest(side = 1) {
  const { nu, nv } = CLOTH_WING, a = new Float32Array(nu * nv * 3);
  for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) a.set(wingSurface(c, clothRowV(c, r), side), (r * nu + c) * 3);
  return a;
}
/** 1 = laced to the frame (follows deformWing exactly), 0 = free cloth. */
export function wingClothPins() {
  const { nu, nv, ribCols } = CLOTH_WING, a = new Float32Array(nu * nv);
  for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) a[r * nu + c] = (r === 0 || ribCols.includes(c)) ? 1 : 0;
  return a;
}
export const CLOTH = { density: 0.42 /* kg/m2, sized linen */, thickness: 0.0011, stretchWarp: 9000, stretchWeft: 6500 /* N/m */, shear: 900, bend: 0.0009, porosity: 0.03, slack: 1.012 };

/* ------------------------------------------------------------------ tail */
export const TAIL = {
  hinge: [0, -0.10, 0.20], length: 2.12, bowZ: 0.19,
  top: [v3(0.080, 0.105, 0.20), v3(0.074, 0.075, 0.70), v3(0.055, 0.020, 1.30), v3(0.030, -0.055, 1.85), v3(0.010, -0.115, 2.32)],     // right one of the two ridge poles
  low: [v3(0.170, -0.110, 0.20), v3(0.235, -0.120, 0.70), v3(0.240, -0.135, 1.25), v3(0.150, -0.140, 1.80), v3(0.030, -0.130, 2.27)],  // right lower rail
  bow: { halfWidth: 0.185, topY: 0.150, footY: -0.290, radius: 0.017 },
  radius: [0.018, 0.011], crossRibZ: [0.62, 1.10, 1.58], area: 0.78
};
export const CLOTH_TAIL = { nu: 9, nv: 16 };
export const tailTopCurve = curve(TAIL.top), tailLowCurve = curve(TAIL.low);
/** cu 0..8 across: 0 = left lower rail, 3 = left ridge pole, 5 = right ridge pole, 8 = right lower rail; t 0..1 bow -> tip */
export function tailSurface(cu, t) {
  const tt = t * 0.985, a = tailTopCurve.at(tt), b = tailLowCurve.at(tt), s = cu < 4 ? -1 : 1, d = Math.abs(cu - 4);
  if (d <= 1) return [s * a[0] * d, a[1] + 0.012 * (1 - d * d) * (1 - t), a[2]];
  const k = (d - 1) / 3, bulge = Math.sin(Math.PI * k) * 0.030 * (1 - 0.6 * t);
  return [s * (lerp(a[0], b[0], k) + bulge), lerp(a[1], b[1], k) + bulge * 0.5, lerp(a[2], b[2], k)];
}
/** index = (row*9 + col)*3, row 0 = bow .. 15 = tip */
export function tailClothRest() {
  const { nu, nv } = CLOTH_TAIL, a = new Float32Array(nu * nv * 3);
  for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) a.set(tailSurface(c, r / (nv - 1)), (r * nu + c) * 3);
  return a;
}
export function tailClothPins() {
  const { nu, nv } = CLOTH_TAIL, a = new Float32Array(nu * nv);
  for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) a[r * nu + c] = (c === 0 || c === 3 || c === 5 || c === 8 || r === 0 || r === nv - 1) ? 1 : 0;
  return a;
}
/** Rotate a rest tail point by craftState.tail {pitch, yaw}; bends progressively, so the bow stays put. */
export function deformTail(p, tail, out = [0, 0, 0]) {
  const h = TAIL.hinge, w = Math.min(Math.max((p[2] - 0.22) / 0.5, 0), 1), k = w * w * (3 - 2 * w);
  const a = (tail.pitch || 0) * k, b = (tail.yaw || 0) * k, z = p[2] - h[2], y = p[1] - h[1], x = p[0] - h[0];
  const y1 = y * Math.cos(a) + z * Math.sin(a), z1 = -y * Math.sin(a) + z * Math.cos(a);
  out[0] = h[0] + x * Math.cos(b) + z1 * Math.sin(b); out[1] = h[1] + y1; out[2] = h[2] - x * Math.sin(b) + z1 * Math.cos(b);
  return out;
}

/* ------------------------------------------------------------------ stations and deformation */
// Nine stations per wing by rest-pose x. axis = elastic axis (close to the mid spar outboard of the lashing).
export const STATION_X = [0.00, 0.40, 0.80, 1.15, 1.55, 1.95, 2.40, 2.85, 3.40];
const axisAt = x => {
  if (x <= 0.72) return [x, lerp(0.205, 0.185, x / 0.72), -0.40];
  const m = midCurve.at(midCurve.solve(0, Math.min(x, SPARS.mid.pts[SPARS.mid.pts.length - 1][0])));
  return [x, m[1] + 0.02, m[2]];
};
// chord and quarter chord by streamwise strip, integrated from the surface itself (rest pose)
const FU = 92, FV = 24, fine = [];
for (let c = 0; c <= FU; c++) for (let r = 0; r <= FV; r++) fine.push(wingSurface(c / 4, (r / FV) * clothRowV(c / 4, 13)));
function chordAt(x) {
  let lo = 1e9, hi = -1e9;
  for (let c = 0; c <= FU; c++) for (let r = 0; r <= FV; r++) {
    const a = fine[c * (FV + 1) + r];
    for (const q of [c < FU ? fine[(c + 1) * (FV + 1) + r] : null, r < FV ? fine[c * (FV + 1) + r + 1] : null]) {
      if (!q || a[0] === q[0] || (a[0] - x) * (q[0] - x) > 0) continue;
      const z = lerp(a[2], q[2], (x - a[0]) / (q[0] - a[0])); if (z < lo) lo = z; if (z > hi) hi = z;
    }
  }
  return hi > lo ? { le: lo, te: hi, c: hi - lo } : { le: 0, te: 0, c: 0 };
}
export const SPAN = 2 * Math.max(...fine.map(p => p[0]));
const E = 1.05e10, Gm = 0.75e9, I = r => Math.PI * r ** 4 / 4, TIPX = SPARS.leading.pts[6][0];
const radAt = (sp, crv, x) => {
  const t = x <= sp.pts[0][0] ? 0 : crv.solve(0, Math.min(x, sp.pts[sp.pts.length - 1][0])), f = t * (sp.radius.length - 1), i = Math.min(Math.floor(f), sp.radius.length - 2);
  return lerp(sp.radius[i], sp.radius[i + 1], f - i);
};
const edges = STATION_X.map((x, i) => [i ? (STATION_X[i - 1] + x) / 2 : 0, i < 8 ? (x + STATION_X[i + 1]) / 2 : SPAN / 2]);
export const STATIONS = STATION_X.map((x, i) => {
  let area = 0, qz = 0, cc = 0; const N = 10, w = edges[i][1] - edges[i][0], dx = w / N;
  for (let k = 0; k < N; k++) { const h = chordAt(edges[i][0] + (k + .5) * dx); area += h.c * dx; qz += (h.le + .25 * h.c) * h.c * dx; cc += h.c * h.c * dx; }
  const rl = x < 0.74 ? SPARS.root.radius : (x > TIPX ? 0.013 : radAt(SPARS.leading, leadingCurve, x)), rm = x < 0.62 ? 0 : radAt(SPARS.mid, midCurve, x);
  const front = x > TIPX ? tipCurve.at(.5) : leadingCurve.at(leadingCurve.solve(0, Math.max(x, SPARS.leading.pts[0][0]))), sep = x < 0.8 ? 0.05 : Math.abs(front[2] - axisAt(x)[2]);
  const EI = E * (I(rl) + I(rm)) * 0.8;                                                      // N m2. 0.8: knots, splits, mixed ash and fir
  const GJ = Gm * 2 * (I(rl) + I(rm)) + E * I(Math.min(rl, rm || rl)) * sep * sep * 1.1;      // N m2. pole torsion plus differential bending of the two spars
  const mass = 620 * Math.PI * (rl * rl + rm * rm) * w * 1.06 + area * (CLOTH.density + 0.55) + (i === 2 ? 0.9 : 0.05);   // kg. poles + cloth, ribs, lacing + joint ironwork
  return { x, axis: axisAt(x), area, chord: area > 0 ? cc / area : 0, qcZ: area > 0 ? qz / area : axisAt(x)[2], width: w, EI, GJ, mass, damping: 0.045 };
});
const sum = f => STATIONS.reduce((a, s) => a + f(s), 0);
export const WING_AREA = sum(s => s.area);             // one wing, cloth only
export const WING_MASS = sum(s => s.mass);

// --- station interpolation: cubic Hermite with finite-difference slopes. The vertex shader uses the same maths.
export function stationSlopes(v) {
  return v.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(8, i + 1); return i === 0 ? 0 : (v[b] - v[a]) / (STATION_X[b] - STATION_X[a]); });
}
export function sampleStations(v, d, x) {
  let i = 0; while (i < 7 && x > STATION_X[i + 1]) i++;
  const h = STATION_X[i + 1] - STATION_X[i], t = Math.min(Math.max((x - STATION_X[i]) / h, 0), 1.25), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * h * d[i] + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * h * d[i + 1];
}
/** Once per frame and wing: const W = prepareWing(craftState.wing.R), then deformWing(p, W, side). */
export function prepareWing(w) {
  const bend = STATION_X.map((_, i) => w.stations?.[i]?.bend || 0), twist = STATION_X.map((_, i) => w.stations?.[i]?.twist || 0);
  return { flap: w.flapAngle || 0, sweep: w.sweep || 0, bend, twist, db: stationSlopes(bend), dt: stationSlopes(twist) };
}
export const AXIS_Y = STATION_X.map(x => axisAt(x)[1]), AXIS_Z = STATION_X.map(x => axisAt(x)[2]);
export const AXIS_DY = stationSlopes(AXIS_Y), AXIS_DZ = stationSlopes(AXIS_Z);
/** Rest point (body frame, either side) -> deformed body-frame point. side +1 right, -1 left. Order: twist, bend, sweep, flap. */
export function deformWing(p, W, side = 1, out = [0, 0, 0]) {
  let x = p[0] * side, y = p[1], z = p[2];
  const xs = Math.max(x, 0), b = sampleStations(W.bend, W.db, xs), th = sampleStations(W.twist, W.dt, xs), ay = sampleStations(AXIS_Y, AXIS_DY, xs), az = sampleStations(AXIS_Z, AXIS_DZ, xs);
  const cy = y - ay, cz = z - az, c = Math.cos(th), s = Math.sin(th);
  y = ay + cy * c - cz * s + b; z = az + cy * s + cz * c;
  x -= b * b * 0.6 / Math.max(xs, 0.5);                                 // foreshortening of a bent spar
  const w = Math.min(Math.max((xs - 0.60) / 0.12, 0), 1);
  if (w > 0) { const a = W.sweep * w, dx = x - J[0], dz = z - J[2], ca = Math.cos(a), sa = Math.sin(a); x = J[0] + dx * ca - dz * sa; z = J[2] + dx * sa + dz * ca; }
  const cf = Math.cos(W.flap), sf = Math.sin(W.flap), hy = HINGE.flap.point[1], yy = y - hy;
  out[0] = (x * cf - yy * sf) * side; out[1] = hy + x * sf + yy * cf; out[2] = z;
  return out;
}

/* ------------------------------------------------------------------ frame */
export const FRAME = {
  board: { halfWidth: 0.165, frontZ: -0.455, backZ: 0.205, topY: -0.150, thickness: 0.090, frontBlock: 0.17 },
  crossbar: { halfLength: 0.545, y: -0.205, z: -0.345, radius: 0.026 },
  grips: { R: [0.335, -0.205, -0.345], L: [-0.335, -0.205, -0.345], width: 0.10 },
  drums: { x: 0.485, radius: 0.036, width: 0.060, axis: [1, 0, 0] },            // wind the down-stroke ropes
  uprights: { top: [0.305, 0.17, -0.40], bottom: [0.245, -0.185, -0.36], radius: 0.021, forkTravel: 0.13 },
  hoop: { z: -0.385, halfWidth: 0.180, topY: 0.185, footY: -0.150, band: 0.042, thick: 0.007 },
  centreStirrup: { z: [-0.52, -0.28], y: 0.29 },
  hangers: { x: 0.205, topY: -0.24, bottomY: -0.415, z: 0.02 },                // the two hanging pegs with rollers under the board
  wheels: { x: 0.215, y: -0.03, z: 0.12, radius: 0.075, teeth: 14, pinion: { y: -0.135, radius: 0.034, teeth: 7 } }
};
export const STIRRUPS = { bar: 0.17, ropeLength: 1.05, R: [0.112, -0.333, 1.074], L: [-0.112, -0.333, 1.074], stroke: 0.18 };   // foot bar centres at mid stroke; stroke along z

/* ------------------------------------------------------------------ pilot: 1.75 m wooden figure, prone, face forward */
export const PILOT = {
  height: 1.75, mass: 66,
  joints: {                                                                      // rest pose, right side; mirror x for the left
    pelvis: [0, -0.040, 0.235], waist: [0, -0.030, 0.135], chest: [0, -0.025, -0.060], neck: [0, 0.015, -0.225], head: [0, 0.035, -0.310], headCentre: [0, 0.015, -0.385],
    shoulder: [0.180, 0.000, -0.130], elbow: [0.375, -0.120, 0.020], wrist: [0.335, -0.165, -0.270], hip: [0.092, -0.065, 0.275], knee: [0.130, -0.280, 0.655], ankle: [0.112, -0.225, 1.030]
  },
  lengths: { upperArm: 0.275, foreArm: 0.262, hand: 0.17, thigh: 0.440, shin: 0.430, foot: 0.235, headHeight: 0.245 },
  shift: { lateral: 0.10, fore: 0.09 }                                           // metres of torso travel at pilot.lateral / fore = 1 (+x right, fore = towards -z)
};

/* ------------------------------------------------------------------ ropes */
// ends: {on:'wing', p: right-wing rest point} | {on:'body', p} | {on:'rib', rib, v} | {on:'stirrup'}; mirror for the left side.
const leAt = x => leadingCurve.at(leRefCurve.solve(0, x));
export const CORDS = [0.80, 0.99, 1.38, 1.72, 2.05, 2.34, 2.62].map((x, i) => ({       // taut guide cords, spar peg to rib end
  id: 'cord' + i, from: { on: 'wing', p: leAt(x) }, to: { on: 'rib', rib: i, v: 0.975 }, radius: 0.0032
}));
export const DRIVE_ROPES = [
  { id: 'hand', from: { on: 'wing', p: [0.50, 0.170, -0.40] }, to: { on: 'body', p: [0.485, -0.175, -0.345] }, radius: 0.0055 },
  { id: 'foot', from: { on: 'body', p: [0.205, -0.405, 0.02] }, to: { on: 'stirrup' }, radius: 0.0060 }
];

/* ------------------------------------------------------------------ sockets */
export const SOCKETS = {
  gopro: { position: [0.0, 0.470, 0.030], lookPitch: -0.30, fov: 82, note: 'clamped to the ridge of the centre stirrup; sees both roots, ropes, hoop, hands' },
  goproLow: { position: [0.0, 0.045, -0.640], lookPitch: -0.05, fov: 88, note: 'on the hoop, ahead of the face; clean horizon' },
  goproBack: { position: [0.30, 0.24, -0.62], lookYaw: Math.PI - 0.42, lookPitch: -0.18, fov: 84, note: 'looks back at the pilot' },
  chase: { position: [0, 1.35, 6.4], lookAt: [0, 0.05, -1.2], fov: 46 }
};

/* ------------------------------------------------------------------ mass (estimates) */
const wc = [0, sum(s => s.mass * s.axis[1]) / WING_MASS, sum(s => s.mass * lerp(s.axis[2], s.qcZ + .25 * s.chord, .3)) / WING_MASS];
const parts = [
  { id: 'pilot', mass: PILOT.mass, c: [0, -0.070, 0.150] }, { id: 'board', mass: 7.5, c: [0, -0.20, -0.15] }, { id: 'crossbar+drums', mass: 3.2, c: [0, -0.20, -0.345] },
  { id: 'uprights+hoop+stirrup', mass: 4.3, c: [0, 0.10, -0.39] }, { id: 'wheels+ropes', mass: 1.8, c: [0, -0.10, 0.10] }, { id: 'tail', mass: 4.4, c: [0, -0.04, 1.02] },
  { id: 'wings (both)', mass: 2 * WING_MASS, c: wc }
];
const M = parts.reduce((a, p) => a + p.mass, 0), cg = [0, 1, 2].map(k => parts.reduce((a, p) => a + p.mass * p.c[k], 0) / M), wIzz = sum(s => s.mass * s.x * s.x);
export const MASS = {
  total: M, cg, parts,
  inertia: {                                                                    // kg m2 about the centre of mass
    x: parts.reduce((a, p) => a + p.mass * ((p.c[1] - cg[1]) ** 2 + (p.c[2] - cg[2]) ** 2), 0) + 66 * 0.19 + 2 * WING_MASS * 0.12 + 4.4 * 0.38,
    y: 2 * wIzz + 66 * 0.20 + 4.4 * 1.2 + 6, z: 2 * wIzz + 66 * 0.022 + 1.5
  }
};
export const AERO = {
  wingArea: WING_AREA, tailArea: TAIL.area, tailArmZ: 1.15, span: SPAN, aspect: SPAN * SPAN / (2 * WING_AREA + 0.5),
  aerodynamicCentreZ: sum(s => s.area * s.qcZ) / WING_AREA, camber: 0.08, strokeHz: [0.55, 1.1], groundPoint: -0.43
};

export const RIG = {
  G, HINGE, REF_SWEEP, SPARS, RIBS, RIB_COUNT, CLOTH_WING, CLOTH_TAIL, CLOTH, TAIL, STATION_X, STATIONS, FRAME, STIRRUPS, PILOT, CORDS, DRIVE_ROPES, SOCKETS, MASS, AERO, WING_AREA, WING_MASS, SPAN,
  wingClothRest, wingClothPins, tailClothRest, tailClothPins, wingSurface, tailSurface, clothRowV, deformWing, deformTail, prepareWing, sampleStations, stationSlopes
};
export default RIG;
