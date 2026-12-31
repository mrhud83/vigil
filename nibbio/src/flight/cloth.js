// Linen on the wings and tail: extended position-based dynamics (Macklin et al. 2016, "small steps" 2019) on the rig's own grids.
// Laced nodes ride on the deformed poles and ribs (rig.deformWing maths, precomputed); between them the sheet is free: it billows up under
// load, goes slack and ripples when unloaded, buzzes along the hem at speed, lifts a few millimetres off the ribs and slaps back.
// Fixed step, seeded, no clock. Everything is in body axes; the frame's acceleration and spin enter as body forces.
import { LAYOUT as L } from './take.js';
const { sin, cos, sqrt, abs, min, max, exp, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export const CLOTH_TUNING = { iterations: 2, airMass: 0.34, damping: 9, ribLift: 0.008, chordSlack: 1.004, squash: 0.04, buzz: 1 };

function makeSheet({ nu, nv, rest, pins, slackU, slackV, density, kU, kV, kS, lift, floor, T }) {
  const N = nu * nv, x = Float64Array.from(rest), x0 = Float64Array.from(rest), xp = Float64Array.from(rest), v = new Float64Array(N * 3), tg = Float64Array.from(rest), tp = Float64Array.from(rest), nr = new Float64Array(N * 3), im = new Float64Array(N), area = new Float64Array(N);
  const P = (i, k) => rest[i * 3 + k], d = (a, b) => Math.hypot(P(a, 0) - P(b, 0), P(a, 1) - P(b, 1), P(a, 2) - P(b, 2));
  for (let r = 0; r < nv - 1; r++) for (let c = 0; c < nu - 1; c++) { const a = r * nu + c, A = d(a, a + 1) * 0.5 + d(a + nu, a + nu + 1) * 0.5, B = d(a, a + nu) * 0.5 + d(a + 1, a + nu + 1) * 0.5; for (const q of [a, a + 1, a + nu, a + nu + 1]) area[q] += A * B / 4; }
  for (let i = 0; i < N; i++) im[i] = pins[i] && !(lift[i] > 0) ? 0 : 1 / (max(area[i], 2e-3) * (density + T.airMass));
  const ci = [], cr = [], ca = [];
  const add = (a, b, k, s) => { if (im[a] + im[b] === 0) return; ci.push(a * 3, b * 3); cr.push(d(a, b) * s); ca.push(1 / k); };
  // checkerboard order spreads the correction evenly
  for (const odd of [0, 1]) for (let r = 0; r < nv; r++) for (let c = odd; c < nu - 1; c += 2) add(r * nu + c, r * nu + c + 1, kU, slackU);
  for (const odd of [0, 1]) for (let r = odd; r < nv - 1; r += 2) for (let c = 0; c < nu; c++) add(r * nu + c, (r + 1) * nu + c, kV, slackV);
  for (let r = 0; r < nv - 1; r++) for (let c = 0; c < nu - 1; c++) { add(r * nu + c, (r + 1) * nu + c + 1, kS, 1.006); add(r * nu + c + 1, (r + 1) * nu + c, kS, 1.006); }
  const I = Int32Array.from(ci), Rl = Float64Array.from(cr), Al = Float64Array.from(ca), M = Rl.length, W = new Float64Array(M * 2);
  for (let k = 0; k < M; k++) { W[2 * k] = im[I[2 * k] / 3]; W[2 * k + 1] = im[I[2 * k + 1] / 3]; }
  function normals(p, o) { // unit normals of the grid
    for (let r = 0; r < nv; r++) { const r0 = r ? -nu : 0, r1 = r < nv - 1 ? nu : 0;
      for (let c = 0; c < nu; c++) { const i = r * nu + c, a = (i + (c ? -1 : 0)) * 3, b = (i + (c < nu - 1 ? 1 : 0)) * 3, e = (i + r0) * 3, f = (i + r1) * 3;
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[f] - p[e], wy = p[f + 1] - p[e + 1], wz = p[f + 2] - p[e + 2];
        let X = wy * uz - wz * uy, Y = wz * ux - wx * uz, Z = wx * uy - wy * ux; const l = 1 / (sqrt(X * X + Y * Y + Z * Z) + 1e-12); o[i * 3] = X * l; o[i * 3 + 1] = Y * l; o[i * 3 + 2] = Z * l; } }
  }
  function solve(h, press, body, up) {
    xp.set(x); normals(x, nr); const dv = exp(-T.damping * h), ih = 1 / h, ih2 = ih * ih;
    for (let i = 0, k = 0; i < N; i++, k += 3) {
      const w = im[i]; if (!w) { x[k] = tg[k]; x[k + 1] = tg[k + 1]; x[k + 2] = tg[k + 2]; continue; }
      const p = press[i] * area[i] * w * h, g = density / (density + T.airMass) * h;
      for (let a = 0; a < 3; a++) { const vs = (tg[k + a] - tp[k + a]) * ih; v[k + a] = vs + (v[k + a] + nr[k + a] * p + body[k + a] * g - vs) * dv; x[k + a] += h * v[k + a]; }
    }
    const squash = T.squash;
    for (let it = 0; it < T.iterations; it++) {
      for (let c = 0; c < M; c++) {
        const a = I[2 * c], b = I[2 * c + 1], wa = W[2 * c], wb = W[2 * c + 1], X = x[b] - x[a], Y = x[b + 1] - x[a + 1], Z = x[b + 2] - x[a + 2], l = sqrt(X * X + Y * Y + Z * Z) + 1e-9, C = l - Rl[c];
        const s = (C > 0 ? C : C * squash) / ((wa + wb + Al[c] * ih2) * l);                       // cloth pulls, it hardly pushes
        x[a] += wa * s * X; x[a + 1] += wa * s * Y; x[a + 2] += wa * s * Z; x[b] -= wb * s * X; x[b + 1] -= wb * s * Y; x[b + 2] -= wb * s * Z;
      }
      for (let i = 0, k = 0; i < N; i++, k += 3) { if (!im[i]) continue; // laced nodes: may lift off the rib a little, never through it; free nodes stop on the pole underneath
        const ox = x[k] - tg[k], oy = x[k + 1] - tg[k + 1], oz = x[k + 2] - tg[k + 2], n = ox * up[0] + oy * up[1] + oz * up[2];
        if (pins[i]) { const q = clamp(n, 0, lift[i]); x[k] = tg[k] + up[0] * q; x[k + 1] = tg[k + 1] + up[1] * q; x[k + 2] = tg[k + 2] + up[2] * q; }
        else if (n < floor[i]) { const q = floor[i] - n; x[k] += up[0] * q; x[k + 1] += up[1] * q; x[k + 2] += up[2] * q; }
      }
    }
    for (let i = 0; i < N; i++) { const k = i * 3; let bad = 0; for (let a = 0; a < 3; a++) if (!(abs(x[k + a] - tg[k + a]) < 0.35)) bad = 1; if (bad) for (let a = 0; a < 3; a++) x[k + a] = tg[k + a]; for (let a = 0; a < 3; a++) v[k + a] = clamp((x[k + a] - xp[k + a]) * ih, -40, 40); }
  }
  return { nu, nv, N, x, xp, v, tg, tp, nr, area, solve, normals, save: () => [x.slice(), xp.slice(), v.slice(), tg.slice(), tp.slice(), nr.slice()], restore: s => { nr.set(s[5]); x.set(s[0]); xp.set(s[1]); v.set(s[2]); tg.set(s[3]); tp.set(s[4]); } };
}

export function createCloth({ rig, gain = 1, out = null, sweep = 0, tuning = {} }) {
  const T = { ...CLOTH_TUNING, ...tuning }, { nu, nv } = rig.CLOTH_WING, N = nu * nv, SX = rig.STATION_X, C = rig.CLOTH, half = rig.SPAN / 2;
  const pinsW = rig.wingClothPins(), pinsT = rig.tailClothPins(), tu = rig.CLOTH_TAIL.nu, tv = rig.CLOTH_TAIL.nv, NTl = tu * tv, J = rig.HINGE.sweep.point, hy = rig.HINGE.flap.point[1];
  // --- per-node constants for a fast copy of rig.deformWing -------------------------------------------------
  const restR = rig.wingClothRest(1), idx = new Int32Array(N), hb = new Float64Array(N * 4), oy = new Float64Array(N), oz = new Float64Array(N), ay = new Float64Array(N), az = new Float64Array(N), sw = new Float64Array(N), xi = new Float64Array(N), chord = new Float64Array(N), bay = new Float64Array(N), lift = new Float64Array(N), floorW = new Float64Array(N);
  const AY = SX.map((_, i) => rig.STATIONS[i].axis[1]), AZ = SX.map((_, i) => rig.STATIONS[i].axis[2]), DY = rig.stationSlopes(AY), DZ = rig.stationSlopes(AZ), db = new Float64Array(9), dt = new Float64Array(9);
  const slopes = (a, o) => { for (let i = 0; i < 9; i++) { const p = i ? i - 1 : 0, q = i < 8 ? i + 1 : 8; o[i] = i ? (a[q] - a[p]) / (SX[q] - SX[p]) : 0; } };
  const cols = rig.CLOTH_WING.ribCols, mid = rig.SPARS.mid.pts;
  const midY = x => { let i = 0; while (i < mid.length - 2 && x > mid[i + 1][0]) i++; const t = clamp((x - mid[i][0]) / (mid[i + 1][0] - mid[i][0]), 0, 1); return [mid[i][1] + t * (mid[i + 1][1] - mid[i][1]), mid[i][2] + t * (mid[i + 1][2] - mid[i][2])]; };
  for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) {
    const i = r * nu + c, X = restR[i * 3], xs = max(X, 0); let k = 0; while (k < 7 && xs > SX[k + 1]) k++; const h = SX[k + 1] - SX[k], t = clamp((xs - SX[k]) / h, 0, 1.25), t2 = t * t, t3 = t2 * t;
    idx[i] = k; hb[i * 4] = 2 * t3 - 3 * t2 + 1; hb[i * 4 + 1] = (t3 - 2 * t2 + t) * h; hb[i * 4 + 2] = -2 * t3 + 3 * t2; hb[i * 4 + 3] = (t3 - t2) * h;
    ay[i] = rig.sampleStations(AY, DY, xs); az[i] = rig.sampleStations(AZ, DZ, xs); oy[i] = restR[i * 3 + 1] - ay[i]; oz[i] = restR[i * 3 + 2] - az[i]; sw[i] = clamp((xs - 0.60) / 0.12, 0, 1);
    xi[i] = r / (nv - 1); const a = c, b = (nv - 1) * nu + c; chord[i] = Math.hypot(restR[a * 3 + 2] - restR[b * 3 + 2], restR[a * 3] - restR[b * 3]);
    let q = 0; while (q < cols.length - 2 && c > cols[q + 1]) q++; const u = (c - cols[q]) / (cols[q + 1] - cols[q]); bay[i] = q; lift[i] = pinsW[i] && r > 1 ? T.ribLift * xi[i] : 0;
    const m = midY(X), gap = restR[i * 3 + 1] - m[0] - 0.036, near = exp(-(((restR[i * 3 + 2] - m[1]) / 0.05) ** 2)); floorW[i] = -max(0.004, near > 0.4 ? clamp(gap, 0.004, 0.09) : 0.035 + 0.055 * sin(PI * u)); }
  function target(D, s, tg) { // deformed rest position of every node
    const o = L.wing + s * L.ws, sg = s ? -1 : 1, flap = D[o], cf = cos(flap), sf = sin(flap), B = D.subarray(o + 4, o + 13), W = D.subarray(o + 13, o + 22), cs = cos(sweep), sn = sin(sweep), wb = sweep !== 0; slopes(B, db); slopes(W, dt);
    for (let i = 0, k = 0; i < N; i++, k += 3) {
      const j = idx[i], h0 = hb[i * 4], h1 = hb[i * 4 + 1], h2 = hb[i * 4 + 2], h3 = hb[i * 4 + 3], b = h0 * B[j] + h1 * db[j] + h2 * B[j + 1] + h3 * db[j + 1], th = h0 * W[j] + h1 * dt[j] + h2 * W[j + 1] + h3 * dt[j + 1], c = cos(th), q = sin(th);
      let x = restR[k]; const xs = max(x, 0); let y = ay[i] + oy[i] * c - oz[i] * q + b, z = az[i] + oy[i] * q + oz[i] * c; x -= b * b * 0.6 / max(xs, 0.5);
      if (wb && sw[i] > 0) { const a = sweep * sw[i], ca = sw[i] === 1 ? cs : cos(a), sa = sw[i] === 1 ? sn : sin(a), dx = x - J[0], dz = z - J[2]; x = J[0] + dx * ca - dz * sa; z = J[2] + dx * sa + dz * ca; }
      const yy = y - hy; tg[k] = (x * cf - yy * sf) * sg; tg[k + 1] = hy + x * sf + yy * cf; tg[k + 2] = z;
    }
  }
  const mirror = a => { const b = a.slice(); for (let i = 0; i < b.length; i += 3) b[i] = -b[i]; return b; };
  const kd = { density: C.density, T }, wingOpt = { nu, nv, pins: pinsW, slackU: C.slack, slackV: T.chordSlack, kU: C.stretchWeft, kV: C.stretchWarp, kS: C.shear, lift, floor: floorW, ...kd };
  const S = [makeSheet({ ...wingOpt, rest: restR }), makeSheet({ ...wingOpt, rest: mirror(restR) })];
  const restT = rig.tailClothRest(), tl = makeSheet({ nu: tu, nv: tv, rest: restT, pins: pinsT, slackU: 1.008, slackV: 1.003, kU: C.stretchWeft, kV: C.stretchWarp, kS: C.shear, lift: new Float64Array(NTl), floor: new Float64Array(NTl).fill(-0.05), ...kd });
  const press = new Float64Array(max(N, NTl)), body = new Float64Array(max(N, NTl) * 3), up = [0, 1, 0], tmp = [0, 0, 0], tp3 = [0, 0, 0];
  // seeded phases for the ripples
  let seed = 1505; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ph = Float64Array.from({ length: 64 }, () => rnd() * 2 * PI), fr = Float64Array.from({ length: 64 }, () => 0.8 + 0.5 * rnd());
  let clock = 0, run = 0;                                       // run: metres of air gone by; the ripples ride on it, so a change of speed never makes them jump

  function inertia(sh, D) { // -(a - g) - alpha x r - omega x (omega x r)
    const ax = D[L.fa], ayy = D[L.fa + 1], azz = D[L.fa + 2], wx = D[L.om], wy = D[L.om + 1], wz = D[L.om + 2], lx = D[L.al], ly = D[L.al + 1], lz = D[L.al + 2], cx = D[L.cg], cy = D[L.cg + 1], cz = D[L.cg + 2], x = sh.x;
    for (let k = 0; k < sh.N * 3; k += 3) { const X = x[k] - cx, Y = x[k + 1] - cy, Z = x[k + 2] - cz, ux = wy * Z - wz * Y, uy = wz * X - wx * Z, uz = wx * Y - wy * X;
      body[k] = clamp(-(ax + ly * Z - lz * Y + wy * uz - wz * uy), -80, 80); body[k + 1] = clamp(-(ayy + lz * X - lx * Z + wz * ux - wx * uz), -80, 80); body[k + 2] = clamp(-(azz + lx * Y - ly * X + wx * uy - wy * ux), -80, 80); }
  }
  function sub(h, D) {
    const V = D[L.V]; clock++; run += V * h; const t = clock * h, rv = 1.2 * V;
    for (let s = 0; s < 2; s++) {
      const sh = S[s], o = L.slow + s * L.ss, sg = s ? -1 : 1, fl = D[L.wing + s * L.ws]; sh.tp.set(sh.tg); target(D, s, sh.tg); inertia(sh, D);
      up[0] = -sg * sin(fl); up[1] = cos(fl); up[2] = 0;
      const dive = ss(15, 27, V), { x, tg, tp, v, nr } = sh, ih = 1 / h;
      for (let i = 0, k = 0; i < N; i++, k += 3) {
        const j = idx[i], f = clamp(hb[i * 4 + 2], 0, 1), load = D[o + j] * (1 - f) + D[o + j + 1] * f, q = D[o + 18 + j] * (1 - f) + D[o + 19 + j] * f, st = D[o + 27 + j] * (1 - f) + D[o + 28 + j] * f, e = xi[i], c = max(0.35, chord[i]), p0 = load / c;
        const slack = exp(-((p0 / 45) ** 2)), b = bay[i] * 4 + s * 28;
        // ripples and hem buzz: pressure waves carried down the chord at ~0.6 V, plus slow buffet when stalled
        const cv = 0.6 * run / c, a1 = sin(2 * PI * (1.6 * e - fr[b] * 1.6 * cv) + ph[b]), a2 = sin(2 * PI * (2.7 * e - fr[b + 1] * 2.7 * cv) + ph[b + 1]), a3 = sin(2 * PI * fr[b + 2] * (3.1 * t + 0.12 * run) + ph[b + 2] + 2 * e);
        const amp = T.buzz * min(q, 900) * ((0.012 + 0.16 * slack + 0.10 * dive) * (0.15 + e * e) + 0.16 * st);
        // air that the moving sheet pushes aside damps it
        const vn = (v[k] - (tg[k] - tp[k]) * ih) * nr[k] * sg + (v[k + 1] - (tg[k + 1] - tp[k + 1]) * ih) * nr[k + 1] * sg + (v[k + 2] - (tg[k + 2] - tp[k + 2]) * ih) * nr[k + 2] * sg;
        press[i] = sg * (p0 * (st * 1 + (1 - st) * (0.25 + 1.5 * (1 - e))) + amp * (0.5 * a1 + 0.35 * a2 + 0.3 * a3) - clamp(rv * 1.1 * vn, -400, 400));
      }
      sh.solve(h, press, body, up);
    }
    // tail
    const sh = tl; sh.tp.set(sh.tg); tail(D, sh.tg); inertia(sh, D); const p0 = D[L.tailLoad] / (rig.TAIL.area || 0.8), q = 0.6 * V * V * gain, cv = 0.55 * run / rig.TAIL.length; up[0] = 0; up[1] = 1;
    for (let r = 0; r < tv; r++) for (let c = 0; c < tu; c++) { const i = r * tu + c, e = r / (tv - 1); press[i] = p0 * (1.3 - 0.6 * e) + min(q, 900) * (0.03 + 0.07 * ss(15, 27, V)) * e * sin(2 * PI * (3 * e - 3 * cv) + ph[60 + (c >> 2)]); }
    sh.solve(h, press, body, up);
  }
  function tail(D, tg) { const T2 = { pitch: D[L.tailP], yaw: D[L.tailY] }; for (let k = 0; k < NTl * 3; k += 3) { tp3[0] = restT[k]; tp3[1] = restT[k + 1]; tp3[2] = restT[k + 2]; rig.deformTail(tp3, T2, tmp); tg[k] = tmp[0]; tg[k + 1] = tmp[1]; tg[k + 2] = tmp[2]; } }

  const mk = n => ({ positions: new Float32Array(n * 3), normals: new Float32Array(n * 3) });
  if (!out) out = { L: mk(N), R: mk(N), tail: mk(NTl) };
  const all = [[S[0], out.R, 1], [S[1], out.L, -1], [tl, out.tail, 1]];
  function interpolate(f) { for (const [sh, o, sg] of all) { const { x, xp } = sh, p = o.positions; for (let k = 0; k < p.length; k++) p[k] = xp[k] + (x[k] - xp[k]) * f; sh.normals(p, o.normals); if (sg < 0) for (let k = 0; k < p.length; k++) o.normals[k] = -o.normals[k]; } }
  function settle(D, steps = 180) { clock = run = 0; for (const s of [0, 1]) { target(D, s, S[s].tg); } tail(D, tl.tg); for (const sh of [S[0], S[1], tl]) { sh.x.set(sh.tg); sh.xp.set(sh.tg); sh.tp.set(sh.tg); sh.v.fill(0); } for (let i = 0; i < steps; i++) sub(1 / 240, D); clock = run = 0; }
  // step(dt, vector): stand-alone use; inside createFlight the flight calls sub() on its own clock
  const step = (dt, D) => { const n = max(1, Math.ceil(dt * 240 - 1e-6)); for (let i = 0; i < n; i++) sub(dt / n, D); interpolate(1); };
  return { out, positions: { L: out.L.positions, R: out.R.positions, tail: out.tail.positions }, normals: { L: out.L.normals, R: out.R.normals, tail: out.tail.normals }, step, sub, settle, interpolate, target, sheets: { R: S[0], L: S[1], tail: tl },
    save: () => ({ clock, run, s: [S[0].save(), S[1].save(), tl.save()] }), restore: a => { clock = a.clock; run = a.run; S[0].restore(a.s[0]); S[1].restore(a.s[1]); tl.restore(a.s[2]); } };
}
