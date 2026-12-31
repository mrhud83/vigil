// Six-degree-of-freedom flight of the ornithopter with elastic, flapping, twisting wings.
// Equations and measured numbers: docs/PHYSICS.md. Body axes: +x right wing, +y up, -z forward. World: y up. SI units.
// Deterministic: no wall clock, no random numbers. Same inputs and same frame times give the same flight.
import { Vector3, Quaternion } from '../../vendor/three.core.js';
import { buildModel, NS, NB, NT } from './model.js';
import { section, separation, density, SECTION } from './aero.js';
import { createPilot } from './pilot.js';
import { createCloth } from './cloth.js';
import { LAYOUT as L, NV, createRecorder, createPlayer } from './take.js';
import { createWind } from './wind.js';
import { RIG } from '../craft/rig.js';

const G = 9.80665, ND = NB + 1, { sin, cos, sqrt, abs, min, max, PI, exp, atan2 } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;

export const TUNING = {
  hz: 240,
  flapHz: 1.08, flapHzHard: 1.20,   // wing beats per second when the drive keeps up
  flapAmp: 0.55, flapAmpHard: 0.58, flapMid: -0.03,   // half stroke at the hinge, rad
  flapSpring: 600,                  // N m/rad, bent-wood spring that hands the wings' swing back at the ends of the stroke
  downFrac: 0.39,                   // share of the beat spent on the downstroke
  legPower: 15000, legPowerHard: 22000, // W, peak at the hinges during the downstroke. The mean over a beat is a third of this (docs/PHYSICS.md):
                                    // superhuman on purpose, a fit adult gives ~300 W for minutes and ~1000 W for seconds
  hingeTorque: 6000,                // N m per wing the drive can add on top of the counter-spring
  holdK: 16000, holdC: 420,         // rope-and-strut stiffness that locks the wing in glide
  featherDown: -0.05, featherUp: 0.37, // rope twist at the tip through the beat, rad (nose up on the recovery evens the load)
  flapPitch: 0.16,                  // the assist raises the nose this much while beating, rad
  twistTip: 0.15,                   // differential twist at the tips at full roll command, rad (the cradle pulls the ropes)
  tailPitch: 0.30, tailYaw: 0.28,   // rad
  structDamp: 0.05,                 // modal damping ratio of wood and lashings
  CdAbody: 0.17, CdArig: 0.05,      // frontal drag areas: prone pilot with frame; ropes and posts, m^2
  sideArea: 0.55, topArea: 0.55, finGain: 2.6, tailGain: 5.5,
  staticMargin: 0.030,              // m, neutral point behind the centre of mass
  addedMass: 0.85, twistDamp: 1, luff: 2.0, luffAt: 0.05,
  carry: 0.7                        // share of the inner circulation that crosses the open middle
};

// heightAt: top of whatever is solid at (x, z). windField: undefined = make one from heightAt and sunDir, null = still air.
export function createFlight({ rig = RIG, heightAt = () => 0, windField, hit = null, sunDir = null, city = 'florence', tuning = {}, model = {}, cloth: wantCloth = true } = {}) {
  rig = rig || RIG; if (windField === undefined) windField = createWind({ heightAt, sun: sunDir, city });
  const T = { ...TUNING, ...tuning }, M = buildModel(rig, model), n = NS, N2 = 2 * n, SX = M.SX, gain = M.X.gain, f0 = M.X.glideDihedral, hy0 = M.hy;
  const H = 1 / T.hz, K8 = SX.length;

  // ---- state -------------------------------------------------------------
  const com = new Float64Array(3), vel = new Float64Array(3), q = new Float64Array([0, 0, 0, 1]), Lb = new Float64Array(3), om = new Float64Array(3);
  const R = new Float64Array(9), cg = new Float64Array(3), cgd = new Float64Array(3), Vo = new Float64Array(3), gb = new Float64Array(3);
  const Fb = new Float64Array(3), Tb = new Float64Array(3), Fc = new Float64Array(3), Tc = new Float64Array(3), acc = new Float64Array(3), alp = new Float64Array(3);
  const I = new Float64Array(9), Ii = new Float64Array(9);
  const Q = [new Float64Array(ND), new Float64Array(ND)], Qd = [new Float64Array(ND), new Float64Array(ND)];
  const Z = [new Float64Array(NT), new Float64Array(NT)], Zd = [new Float64Array(NT), new Float64Array(NT)];
  const gam = new Float64Array(N2), vi = new Float64Array(N2), w1 = new Float64Array(N2), w2 = new Float64Array(N2), sep = new Float64Array(N2).fill(1), cam = new Float64Array(N2), adl = new Float64Array(N2);
  const fn = new Float64Array(N2), mt = new Float64Array(N2), aoa = new Float64Array(N2), qdyn = new Float64Array(N2), tacc = new Float64Array(N2), loadS = new Float64Array(N2);
  const act = { lat: 0, latV: 0, fore: 0, foreV: 0, twist: 0, tailP: 0, tailY: 0, e: 0, phase: 0, hz: 0, feather: 0, want: 0, hard: 0, fatigue: 1, cmd: { lat: 0, fore: 0, twist: 0, tailP: 0, tailY: 0 } };
  const trim = { inc: 0, cgz: 0, tail: 0, theta: 0, gamma: 0.13, V: 12.2, M0: 1000, sag: 0, theta0: 0 };
  const wind = { a: new Float64Array(12), b: new Float64Array(12), now: new Float64Array(12) };  // centre, right tip, left tip, tail (world)
  const env = { rho: 1.2, ground: 0, agl: 100, ge: 1, lift: 0, gx: 0, gz: 0, px: 0, pz: 0 };
  const E = { drive: 0, aero: 0, contact: 0, damp: 0, spring: 0, legs: 0, brake: 0 };
  const sec = new Float64Array(5), fAcc = new Float64Array(3);
  let tailW = 0, tMoment = [0, 0], legW = 0, stall = 0, dragW = 0, time = 0, acumul = 0, grounded = 0, creak = 0, Ma = 0, gyroY = 0, ropeR = 0, ropeL = 0, gust = 0, airY = 0, tailLoad = 0, twistRef = 0;
  const am = new Float64Array(n), MM = Array.from({ length: ND }, () => new Float64Array(ND)), Sv = new Float64Array(ND), Hv = new Float64Array(ND);
  const shapes = Array.from({ length: n }, (_, i) => Float64Array.from([M.y[i], ...M.bend.map(b => b.phi[i])]));
  const swp = M.X.sweepTrim, zs = M.y.map(x => Math.sin(swp) * (x - M.J[0]));     // aft shift of each strip by the trim sweep

  function rotFromQ() {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
    R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
    R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
  }
  const toBody = (a, o, k = 0) => { const x = a[k], y = a[k + 1], z = a[k + 2]; o[0] = R[0] * x + R[3] * y + R[6] * z; o[1] = R[1] * x + R[4] * y + R[7] * z; o[2] = R[2] * x + R[5] * y + R[8] * z; };
  const toWorld = (a, o) => { const x = a[0], y = a[1], z = a[2]; o[0] = R[0] * x + R[1] * y + R[2] * z; o[1] = R[3] * x + R[4] * y + R[5] * z; o[2] = R[6] * x + R[7] * y + R[8] * z; };

  function addedMass() {
    Ma = 0; for (let i = 0; i < n; i++) { am[i] = T.addedMass * PI / 4 * env.rho * gain * M.c[i] * M.c[i] * M.dy[i]; Ma += 2 * am[i]; }
    Sv.fill(0); Hv.fill(0); for (const r of MM) r.fill(0);
    for (let i = 0; i < n; i++) { const mi = M.m[i] + am[i], sh = shapes[i];
      for (let a = 0; a < ND; a++) { Sv[a] += mi * sh[a]; Hv[a] += mi * sh[a] * M.y[i]; for (let b = 0; b < ND; b++) MM[a][b] += mi * sh[a] * sh[b]; } }
  }

  // centre of mass and inertia for the current pilot position and wing pose
  const wzz = new Float64Array(n);
  function massProps() {
    const pl = M.pilot, pm = pl.m, px = act.lat * pl.shift.lateral, pz = pl.c[2] - act.fore * pl.shift.fore, py = pl.c[1], t = M.tail, Mt = M.mass, zo = trim.cgz;
    let sx = pm * px, sy = pm * py + t.m * t.c[1], sz = pm * pz + t.m * t.c[2];
    for (const l of M.lumps) { sx += l.m * l.c[0]; sy += l.m * l.c[1]; sz += l.m * l.c[2]; }
    for (let i = 0; i < n; i++) { sy += 2 * M.m[i] * (M.y0[i] + M.y[i] * f0); sz += 2 * M.m[i] * (M.zCG[i] + zs[i]); }
    cg[0] = sx / Mt; cg[1] = sy / Mt; cg[2] = sz / Mt + zo;                    // zo: balance offset found by solveTrim
    let d = 0, dd = 0; for (let s = 0; s < 2; s++) for (let a = 0; a < ND; a++) { d += Sv[a] * (Q[s][a] - (a ? 0 : f0)); dd += Sv[a] * Qd[s][a]; }
    cg[1] += d / (Mt + Ma); cgd[1] = dd / (Mt + Ma); cgd[0] = pm * act.latV * pl.shift.lateral / Mt; cgd[2] = -pm * act.foreV * pl.shift.fore / Mt;
    let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0;
    const add = (m, x, y, z) => { x -= cg[0]; y -= cg[1]; z -= cg[2] - zo; xx += m * (y * y + z * z); yy += m * (x * x + z * z); zz += m * (x * x + y * y); xy -= m * x * y; xz -= m * x * z; yz -= m * y * z; };
    const box = (m, a, b, c) => { xx += m / 12 * (b * b + c * c); yy += m / 12 * (a * a + c * c); zz += m / 12 * (a * a + b * b); };
    add(pm, px, py, pz); box(pm, pl.size[0], pl.size[1], pl.size[2]); add(t.m, t.c[0], t.c[1], t.c[2]); box(t.m, 0.4, 0.1, t.z1 - t.z0);
    for (const l of M.lumps) { add(l.m, l.c[0], l.c[1], l.c[2]); box(l.m, 0.4, 0.15, 0.4); }
    for (let s = 0; s < 2; s++) { const sg = s ? -1 : 1, cf = cos(Q[s][0]), sf = sin(Q[s][0]);
      for (let i = 0; i < n; i++) {
        let w = M.y0[i] - hy0; for (let k = 0; k < NB; k++) w += M.bend[k].phi[i] * Q[s][k + 1];
        const x = sg * (cf * M.y[i] - sf * w), y = hy0 + sf * M.y[i] + cf * w, z = M.zCG[i] + zs[i];
        add(M.m[i], x, y, z); zz += am[i] * x * x; xx += am[i] * ((z - cg[2]) ** 2 + 0.08 * M.c[i] ** 2) + M.It[i];
      } }
    I[0] = xx; I[4] = yy; I[8] = zz; I[1] = I[3] = xy; I[2] = I[6] = xz; I[5] = I[7] = yz;
    const a = xx, b = xy, c = xz, e = yy, g = yz, k = zz, A = e * k - g * g, B = c * g - b * k, C = b * g - c * e, det = a * A + b * B + c * C;
    Ii[0] = A / det; Ii[1] = Ii[3] = B / det; Ii[2] = Ii[6] = C / det; Ii[4] = (a * k - c * c) / det; Ii[5] = Ii[7] = (b * c - a * g) / det; Ii[8] = (a * e - b * b) / det;
  }
  // roll momentum carried by unequal wing motion and by the sliding pilot
  function relMomentum() {
    let h = 0; for (let a = 0; a < ND; a++) h += Hv[a] * (Qd[0][a] - Qd[1][a]);
    return h * cos((Q[0][0] + Q[1][0]) / 2) - M.pilot.m * act.latV * M.pilot.shift.lateral * (M.pilot.c[1] - cg[1]);
  }

  const wR = new Float64Array(3), wC = new Float64Array(3), wL = new Float64Array(3), wT = new Float64Array(3);
  const push = (fx, fy, fz, x, y, z, vx, vy, vz) => {
    Fb[0] += fx; Fb[1] += fy; Fb[2] += fz; x -= cg[0]; y -= cg[1]; z -= cg[2];
    Tb[0] += y * fz - z * fy; Tb[1] += z * fx - x * fz; Tb[2] += x * fy - y * fx;
    return fx * vx + fy * vy + fz * vz;
  };
  const wash = r => M.X.washout * r + trim.inc;
  const blob = (x, y, z, Ax, Ay, Az, ww) => { const vx = Vo[0] + om[1] * z - om[2] * y, vy = Vo[1] + om[2] * x - om[0] * z, vz = Vo[2] + om[0] * y - om[1] * x, ax = ww[0] - vx, ay = ww[1] - vy, az = ww[2] - vz, k = 0.5 * env.rho * sqrt(ax * ax + ay * ay + az * az); dragW += k * Az * az * az; return push(k * Ax * ax, k * Ay * ay, k * Az * az, x, y, z, vx, vy, vz); };

  // ---- blade-element aerodynamics ------------------------------------------
  function aero(h) {
    const rhoS = env.rho * gain, ge = env.ge;
    toBody(wind.now, wC); toBody(wind.now, wR, 3); toBody(wind.now, wL, 6); toBody(wind.now, wT, 9);
    const ox = om[0], oy = om[1], oz = om[2];
    Fb.fill(0); Tb.fill(0); let pw = 0, sepSum = 0, areaSum = 0, wIn = 0; dragW = 0;
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, f = Q[s][0], fd = Qd[s][0], cf = cos(f), sf = sin(f), wt = s ? wL : wR, ex = sg * cf, ey = sf, mx = -sg * sf, my = cf; let hm = 0;
      for (let i = 0; i < n; i++) {
        const j = s * n + i, c = M.c[i], y = M.y[i], r = M.r[i], eaF = M.ea[i];
        let w = M.y0[i] - hy0, wd = 0, sl = M.slope0[i], tw = 0, twd = 0;
        for (let k = 0; k < NB; k++) { const b = M.bend[k]; w += b.phi[i] * Q[s][k + 1]; wd += b.phi[i] * Qd[s][k + 1]; sl += b.dphi[i] * Q[s][k + 1]; }
        for (let k = 0; k < NT; k++) { const b = M.tors[k]; tw += b.phi[i] * Z[s][k]; twd += b.phi[i] * Zd[s][k]; }
        const th = M.inc0[i] + wash(r) + tw + r * (-sg * act.twist * T.twistTip + act.feather), ct = cos(th), st = sin(th), F = f + sl, cF = cos(F), sF = sin(F);
        // local triad: b chordwise (towards the trailing edge), u section normal; m = normal of the flapped wing plane
        const nx = -sg * sF, ny = cF, bx = -st * nx, by = -st * ny, bz = ct, ux = ct * nx, uy = ct * ny, uz = st;
        const px = ex * y + mx * w, py = hy0 + ey * y + my * w, pz = M.zEA[i] + zs[i], fl = fd * y + wd, fr = -fd * w, d34 = (0.75 - eaF) * c;
        const Xp = px + bx * d34, Yp = py + by * d34, Zp = pz + bz * d34, k = min(1, abs(px) / M.half);
        const vx = Vo[0] + oy * Zp - oz * Yp + mx * fl + ex * fr - ux * twd * d34, vy = Vo[1] + oz * Xp - ox * Zp + my * fl + ey * fr - uy * twd * d34, vz = Vo[2] + ox * Yp - oy * Xp - uz * twd * d34;
        const ax = mix(wC[0], wt[0], k) - vx, ay = mix(wC[1], wt[1], k) - vy, az = mix(wC[2], wt[2], k) - vz;
        const vf = ax * bx + ay * by + az * bz, vn = ax * ux + ay * uy + az * uz - vi[j] * ge, U2 = vf * vf + vn * vn + 1e-6, U = sqrt(U2), a = atan2(vn, vf);
        // Wagner lag of the circulatory incidence (R. T. Jones' two-term fit)
        const bs = min(2 * U / c, 200); let aE = a;
        if (quasi) { w1[j] = 0.165 * a; w2[j] = 0.335 * a; } else if (abs(a) < 0.9) { w1[j] += (0.165 * a - w1[j]) * (1 - exp(-0.0455 * bs * h)); w2[j] += (0.335 * a - w2[j]) * (1 - exp(-0.3 * bs * h)); aE = a * 0.5 + w1[j] + w2[j]; } else { w1[j] = 0.165 * a; w2[j] = 0.335 * a; }
        // Goman-Khrabrov: separation follows a delayed incidence, so a quick stroke holds its flow longer than a slow one
        adl[j] += (aE - adl[j]) * (quasi ? 1 : 1 - exp(-h * U / (2.2 * c))); sep[j] += (separation(adl[j]) - sep[j]) * (1 - exp(-h / clamp(3.2 * c / U, 0.03, 0.5)));
        const qd = 0.5 * rhoS * U2; section(aE, sep[j], cam[j], sec);
        const CL = sec[0], CD = sec[1], S = c * M.dy[i], c0 = 0.55 * M.camb[i] + 0.018, pr = qd * CL;
        // the billow follows the load with a short lag; an unloaded cloth goes slack and loses its camber
        cam[j] += (max(SECTION.camberMin, c0 * clamp(0.4 + pr / 60, -0.3, 1) + SECTION.camberBillow * Math.tanh(pr / SECTION.loadRef)) - cam[j]) * (1 - exp(-h / 0.09));
        gam[j] = 0.5 * U * c * CL;
        // lift is square to the local wind, which the induced flow has tilted (that is the induced drag); drag along it
        const l = qd * S / U, fx = l * (CL * (vf * ux - vn * bx) + CD * (vf * bx + vn * ux)), fy = l * (CL * (vf * uy - vn * by) + CD * (vf * by + vn * uy)), fz = l * (CL * (vf * uz - vn * bz) + CD * (vf * bz + vn * uz));
        const dcp = (sec[2] - eaF) * c; pw += push(fx, fy, fz, px + bx * dcp, py + by * dcp, pz + bz * dcp, vx, vy, vz);
        const Mc = sec[3] * qd * S * c, Ml = T.luff * clamp(-aE - T.luffAt, 0, 0.3) * qd * S * c; Tb[0] += (Mc + Ml) * cF; Tb[1] += (Mc + Ml) * sg * sF;      // Ml: ropes that hold the trailing edge up when the cloth luffs, so a dive ends by itself
        const N = fx * ux + fy * uy + fz * uz;
        fn[j] = fx * mx + fy * my; mt[j] = -N * dcp + Mc; aoa[j] = a; qdyn[j] = qd; loadS[j] = N / M.dy[i];
        hm += fn[j] * y; sepSum += (1 - sep[j]) * S; areaSum += S; dragW += l * U * CD * U; if (i < 4) wIn += vi[j] * ge / 8;
      }
      tMoment[s] = hm;
    }
    // induced velocity from the bound and trailing vortices (lifting line, slightly lagged)
    const kv = 1 - exp(-h / 0.05), A = M.A, Gc = T.carry * (gam[1] + gam[n + 1]) / 2;
    for (let i = 0; i < N2; i++) { let v = Gc * M.Ac[i]; for (let j = 0, o = i * N2; j < N2; j++) v += A[o + j] * gam[j]; vi[i] += (v - vi[i]) * kv; }
    stall = sepSum / areaSum;
    { // the gap between the wings: poles, stirrup and the pilot's back carry part of the lift across (K = carry of the inner circulation)
      const Gm = T.carry * (gam[1] + gam[n + 1]) / 2, x = 0, y = hy0, z = M.zEA[1], vx = Vo[0] + oy * z - oz * y, vy = Vo[1] - ox * z, vz = Vo[2] + ox * y, ay = wC[1] - vy - vi[1] * ge, az = wC[2] - vz, l = rhoS * Gm * 2 * M.x0;
      pw += push(0, l * az, -l * ay, x, y, z, vx, vy, vz);
    }

    // tail: low aspect-ratio cloth; the wing's downwash reaches it after the travel time
    const t = M.tail, Vz = max(4, -(Vo[2] - wC[2])); tailW += (1.55 * wIn - tailW) * (1 - exp(-h * Vz / t.zc));
    const tp = clamp(trim.tail + act.tailP * T.tailPitch, -0.35, 0.35), ctp = cos(tp), stp = sin(tp), yw = act.tailY * T.tailYaw, cty = cos(yw), sty = sin(yw);   // tp > 0 = tip up
    const KP = PI / 2 * t.AR * T.tailGain, KV = PI * 0.9; let tl = 0;
    for (const p of t.st) {
      const dz = p.z - t.z0, x = p.x + dz * sty, y = p.y + dz * stp, z = t.z0 + dz * ctp * cty;
      const vx = Vo[0] + oy * z - oz * y, vy = Vo[1] + oz * x - ox * z, vz = Vo[2] + ox * y - oy * x, ax = wT[0] - vx, ay = wT[1] - vy - tailW, az = wT[2] - vz;
      const vn = ay * ctp - az * stp, vf = az * ctp + ay * stp, U = sqrt(vn * vn + vf * vf) + 1e-6, sa = vn / U, ca = max(0, vf / U);
      const fN = 0.5 * rhoS * U * U * p.S * (KP * sa * ca * (1.3 - 0.6 * p.q) + KV * sa * abs(sa)), d = 0.5 * rhoS * U * p.S * 0.025;
      pw += push(d * ax, fN * ctp + d * ay, -fN * stp + d * az, x, y, z, vx, vy, vz); tl += fN;
    }
    tailLoad = tl;
    { // the hooped sides of the tail as a low fin that turns with it
      const z = t.zc, y = -0.03, x = (t.zc - t.z0) * sty, vx = Vo[0] + oy * z - oz * y, vz = Vo[2] - oy * x, ax = wT[0] - vx, az = wT[2] - vz, vn = ax * cty - az * sty, U = sqrt(ax * ax + az * az) + 1e-6, sa = vn / U, ca = max(0, az / U);
      const f = 0.5 * rhoS * U * U * t.side * T.finGain * (2.4 * sa * ca + 1.8 * sa * abs(sa)); pw += push(f * cty, 0, -f * sty, x, y, z, vx, Vo[1], vz);
    }
    pw += blob(cg[0], M.pilot.c[1], 0.12, T.sideArea * 0.7, T.topArea, T.CdAbody, wC);           // pilot and frame
    pw += blob(0, hy0 - 0.05, -0.1, T.sideArea * 0.3, 0.1, T.CdArig, wC);                        // rigging
    E.aero += pw * h;
  }

  // ---- skids, wing tips and tail on the ground -------------------------------
  const gear = [[-0.3, M.skidY, -0.35], [0.3, M.skidY, -0.35], [-0.2, M.skidY, 0.55], [0.2, M.skidY, 0.55], [0, -0.32, 2.2], [1, 0, 0], [-1, 0, 0]];
  const gv = new Float64Array(3), gw = new Float64Array(3), gf = new Float64Array(3);
  function contact(h) {
    Fc.fill(0); Tc.fill(0); grounded = 0; if (env.agl > M.half + 4) return; let pw = 0;
    for (let k = 0; k < 7; k++) {
      const g = gear[k];
      if (k > 4) { const s = k - 5, sg = s ? -1 : 1; let w = M.y0[n - 1] - hy0; for (let b = 0; b < NB; b++) w += M.bend[b].tip * Q[s][b + 1]; g[0] = sg * (cos(Q[s][0]) * M.half - sin(Q[s][0]) * w); g[1] = hy0 + sin(Q[s][0]) * M.half + cos(Q[s][0]) * w; g[2] = 0.2; }
      const x = g[0] - cg[0], y = g[1] - cg[1], z = g[2] - cg[2], wx = com[0] + R[0] * x + R[1] * y + R[2] * z, wy = com[1] + R[3] * x + R[4] * y + R[5] * z, wz = com[2] + R[6] * x + R[7] * y + R[8] * z;
      const pen = env.ground + env.gx * (wx - env.px) + env.gz * (wz - env.pz) - wy; if (pen <= 0) continue;
      gv[0] = om[1] * z - om[2] * y; gv[1] = om[2] * x - om[0] * z; gv[2] = om[0] * y - om[1] * x; toWorld(gv, gw); gw[0] += vel[0]; gw[1] += vel[1]; gw[2] += vel[2];
      const Kc = k < 4 ? 9000 : 1500, C = k < 4 ? 900 : 180, nf = clamp(Kc * min(pen, 0.6) - C * gw[1], 0, 5000), sp = sqrt(gw[0] ** 2 + gw[2] ** 2) + 0.15, mu = k < 4 ? 0.16 : 0.10;
      gf[0] = -mu * nf * gw[0] / sp; gf[1] = nf; gf[2] = -mu * nf * gw[2] / sp; toBody(gf, gv);
      Fc[0] += gf[0]; Fc[1] += gf[1]; Fc[2] += gf[2]; Tc[0] += y * gv[2] - z * gv[1]; Tc[1] += z * gv[0] - x * gv[2]; Tc[2] += x * gv[1] - y * gv[0];
      pw += gf[0] * gw[0] + gf[1] * gw[1] + gf[2] * gw[2]; if (k < 4) grounded = 1;
    }
    E.contact += pw * h;
  }

  // ---- wing drive ------------------------------------------------------------
  // Beat waveform: warped cosine, quick downstroke. o = [offset -1..1, slope per rad of phase, +1 down / -1 up]
  const wv = [0, 0, 0];
  function wave(p, o) {
    const u = ((p / (2 * PI)) % 1 + 1) % 1, d = T.downFrac;
    if (u < d) { const x = u / d * PI; o[0] = cos(x); o[1] = -sin(x) / (2 * d); o[2] = 1; } else { const x = (u - d) / (1 - d) * PI; o[0] = -cos(x); o[1] = sin(x) / (2 * (1 - d)); o[2] = -1; }
  }
  function solve(A, b, nn) { // small symmetric positive system
    for (let i = 0; i < nn; i++) { const p = 1 / A[i][i]; for (let r = i + 1; r < nn; r++) { const f = A[r][i] * p; for (let c = i; c < nn; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
    for (let i = nn - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < nn; c++) s -= A[i][c] * b[c]; b[i] = s / A[i][i]; }
  }
  const DD = Array.from({ length: ND }, () => new Float64Array(ND)), AA = Array.from({ length: ND }, () => new Float64Array(ND)), rhs = [new Float64Array(ND), new Float64Array(ND)], sol = new Float64Array(ND), raw = [0, 0], dtq = [0, 0];

  function structure(h, fa, fal) {
    // --- hinge drive ---
    const want = act.want, hard = act.hard;
    if (want > 0 && act.e < 1e-6) act.phase = PI * 1.5;                             // the first beat begins with the wings rising
    act.e = clamp(act.e + clamp(want - act.e, -h * 1.2, h * 1.6), 0, 1);
    const amp = mix(T.flapAmp, T.flapAmpHard, hard), fz = mix(T.flapHz, T.flapHzHard, hard); wave(act.phase, wv);
    const e = act.e * act.e * (3 - 2 * act.e), ref = f0 + e * (amp * wv[0] + T.flapMid);
    // the cranks cannot outrun the wings: the beat slows down when the wings lag behind
    const lag = act.e > 0.02 ? abs(ref - (Q[0][0] + Q[1][0]) / 2 + trim.sag * (1 - e)) : 0;
    act.hz = act.e > 0.01 ? fz / (1 + (lag / 0.22) ** 2) : 0; act.phase += 2 * PI * act.hz * h;
    const refd = e * amp * wv[1] * 2 * PI * act.hz; act.feather = e * (wv[2] > 0 ? T.featherDown : T.featherUp) * sqrt(max(0, 1 - wv[0] * wv[0]));
    const cap = mix(12000, T.hingeTorque, e), Pmax = mix(T.legPower, T.legPowerHard, hard) * act.fatigue;
    // both wings hang on one shaft: the drive limit acts on their common motion, the shaft holds them level against each other
    for (let s = 0; s < 2; s++) raw[s] = T.holdK * (ref - Q[s][0]) + T.holdC * (refd - Qd[s][0]);
    const sym = (raw[0] + raw[1]) / 2, anti = clamp((raw[0] - raw[1]) / 2, -9000, 9000); let sc = min(1, cap / (abs(sym) + 1e-9)), pLeg = sc * sym * (Qd[0][0] + Qd[1][0]);
    if (e > 0.02 && pLeg > Pmax) { sc *= Pmax / pLeg; pLeg = Pmax; }
    raw[0] = sc * sym + anti; raw[1] = sc * sym - anti;
    legW = e > 0.02 ? pLeg : 0; if (e > 0.02) { if (pLeg > 0) E.legs += pLeg * h; else E.brake -= pLeg * h; }
    // --- generalised forces ---
    for (let s = 0; s < 2; s++) {
      const b = rhs[s], sg = s ? -1 : 1, sf = sin(Q[s][0]), my = cos(Q[s][0]), mx = -sg * sf; b.fill(0);
      for (let i = 0; i < n; i++) {
        const j = s * n + i, x = sg * M.y[i] * my - cg[0], y = M.y0[i] + M.y[i] * sf - cg[1], z = M.zCG[i] + zs[i] - cg[2];
        const wx = om[1] * z - om[2] * y, wy = om[2] * x - om[0] * z, wz = om[0] * y - om[1] * x;
        const ax = fa[0] + fal[1] * z - fal[2] * y + om[1] * wz - om[2] * wy, ay = fa[1] + fal[2] * x - fal[0] * z + om[2] * wx - om[0] * wz;
        const load = fn[j] + M.m[i] * ((gb[0] - ax) * mx + (gb[1] - ay) * my) - am[i] * (ay - gyroY) * my, sh = shapes[i];
        for (let a = 0; a < ND; a++) b[a] += sh[a] * load; tacc[j] = ay;
      }
      const spr = -e * (trim.M0 + T.flapSpring * (Q[s][0] - f0 - T.flapMid)); dtq[s] = raw[s] + spr; b[0] += dtq[s];                        // M0: wound counter-spring that carries the mean lift while beating
      E.spring += spr * Qd[s][0] * h; E.drive += raw[s] * Qd[s][0] * h;
      for (let k = 0; k < NB; k++) { const w = M.bend[k].w, d = 2 * T.structDamp * w * Qd[s][k + 1]; b[k + 1] -= w * w * Q[s][k + 1] + d; E.damp += d * Qd[s][k + 1] * h; }
    }
    // --- solve in symmetric and antisymmetric coordinates (free body: the frame recoils), implicit in stiffness ---
    // the air's damping of flap and bending is treated implicitly too (light outer wing, dense air: explicit steps would ring)
    const Mt = M.mass + Ma, cf2 = cos((Q[0][0] + Q[1][0]) / 2) ** 2, Ir = max(I[8], 2 * Hv[0] * Hv[0] * cf2 / MM[0][0] + 5); creak = 0; for (const r of DD) r.fill(0);
    for (let i = 0; i < n; i++) { const d = 2.6 * M.c[i] * M.dy[i] * sqrt(env.rho * gain * (qdyn[i] + qdyn[n + i])), sh = shapes[i]; for (let a = 0; a < ND; a++) for (let b = 0; b < ND; b++) DD[a][b] += d * sh[a] * sh[b]; }
    for (let mode = 0; mode < 2; mode++) {
      for (let a = 0; a < ND; a++) { for (let b = 0; b < ND; b++) AA[a][b] = MM[a][b] - 2 * (mode ? cf2 * Hv[a] * Hv[b] / Ir : Sv[a] * Sv[b] / Mt) + h * DD[a][b]; sol[a] = mode ? (rhs[0][a] - rhs[1][a]) / 2 : (rhs[0][a] + rhs[1][a]) / 2; }
      const sk = mode ? 1 : sc; AA[0][0] += sk * (h * T.holdC + h * h * T.holdK);
      for (let k = 0; k < NB; k++) { const w = M.bend[k].w; AA[k + 1][k + 1] += h * 2 * T.structDamp * w + h * h * w * w; }
      for (let a = 0; a < ND; a++) { const v = mode ? (Qd[0][a] - Qd[1][a]) / 2 : (Qd[0][a] + Qd[1][a]) / 2; sol[a] -= h * (a ? M.bend[a - 1].w ** 2 : sk * T.holdK) * v; }
      solve(AA, sol, ND);
      for (let a = 0; a < ND; a++) { Qd[0][a] += h * sol[a]; Qd[1][a] += (mode ? -h : h) * sol[a]; if (a) creak += abs(sol[a]) * M.bend[a - 1].tip; }
    }
    for (let s = 0; s < 2; s++) { for (let a = 0; a < ND; a++) Q[s][a] += h * Qd[s][a];
      if (Q[s][0] > M.flapMax) { Q[s][0] = M.flapMax; Qd[s][0] = min(0, Qd[s][0]); } else if (Q[s][0] < M.flapMin) { Q[s][0] = M.flapMin; Qd[s][0] = max(0, Qd[s][0]); }
      // twist: air moment about the elastic axis plus the inertia of the ribs behind it
      for (let k = 0; k < NT; k++) {
        // the air resists the twisting itself (Theodorsen's pitch-rate term, pi/8 rho U c^3 per metre), taken implicitly; it is what keeps the wing from fluttering in a dive
        const b = M.tors[k], w = b.w; let g = 0, da = 0.14 * w; for (let i = 0; i < n; i++) { const j = s * n + i; g += b.phi[i] * (mt[j] + M.m[i] * 0.10 * M.c[i] * (tacc[j] - gb[1])); da += T.twistDamp * PI / 8 * sqrt(2 * env.rho * gain * qdyn[j]) * M.c[i] ** 3 * M.dy[i] * b.phi[i] ** 2; }
        Zd[s][k] += h * (g - w * w * (Z[s][k] + h * Zd[s][k]) - da * Zd[s][k]) / (1 + da * h + w * w * h * h); Z[s][k] += h * Zd[s][k];
      } }
  }

  // ---- one fixed step ----------------------------------------------------------
  function frameVel() { // velocity of the body origin, body axes
    toBody(vel, Vo);
    Vo[0] += -(om[1] * cg[2] - om[2] * cg[1]) - cgd[0]; Vo[1] += -(om[2] * cg[0] - om[0] * cg[2]) - cgd[1]; Vo[2] += -(om[0] * cg[1] - om[1] * cg[0]) - cgd[2];
  }
  const vb = new Float64Array(3), Fw = new Float64Array(3), cb = new Float64Array(3);
  const slide = (k, v, tgt, w, h) => { act[v] += h * (w * w * (tgt - act[k]) - 2 * w * act[v]) / (1 + 2 * w * h); act[k] += h * act[v]; };
  function sub(h) {
    const c = act.cmd; slide('lat', 'latV', c.lat, 9, h); slide('fore', 'foreV', c.fore, 9, h);     // a body sliding on its cradle
    const kr = 1 - exp(-h / 0.08); act.twist += (c.twist - act.twist) * kr; act.tailP += (c.tailP - act.tailP) * kr; act.tailY += (c.tailY - act.tailY) * kr;
    rotFromQ(); massProps();
    const lx = Lb[0], ly = Lb[1], lz = Lb[2] - relMomentum();
    om[0] = Ii[0] * lx + Ii[1] * ly + Ii[2] * lz; om[1] = Ii[3] * lx + Ii[4] * ly + Ii[5] * lz; om[2] = Ii[6] * lx + Ii[7] * ly + Ii[8] * lz;
    gb[0] = -G * R[3]; gb[1] = -G * R[4]; gb[2] = -G * R[5];
    frameVel(); aero(h); contact(h);
    // translation of the centre of mass; the added mass resists acceleration square to the wings only
    const m = M.mass; toBody(vel, vb); gyroY = om[2] * vb[0] - om[0] * vb[2]; toBody(Fc, cb);
    acc[0] = (Fb[0] + cb[0]) / m + gb[0]; acc[1] = (Fb[1] + cb[1] + m * gb[1] + Ma * gyroY) / (m + Ma); acc[2] = (Fb[2] + cb[2]) / m + gb[2];
    const tx = Tb[0] + Tc[0] - (om[1] * Lb[2] - om[2] * Lb[1]), ty = Tb[1] + Tc[1] - (om[2] * Lb[0] - om[0] * Lb[2]), tz = Tb[2] + Tc[2] - (om[0] * Lb[1] - om[1] * Lb[0]);
    alp[0] = Ii[0] * tx + Ii[1] * ty + Ii[2] * tz; alp[1] = Ii[3] * tx + Ii[4] * ty + Ii[5] * tz; alp[2] = Ii[6] * tx + Ii[7] * ty + Ii[8] * tz;
    structure(h, acc, alp);
    Lb[0] += h * tx; Lb[1] += h * ty; Lb[2] += h * tz;
    toWorld(acc, Fw); for (let i = 0; i < 3; i++) { vel[i] += h * Fw[i]; com[i] += h * vel[i]; }
    const hx = om[0] * h / 2, hy = om[1] * h / 2, hz = om[2] * h / 2, x = q[0], y = q[1], z = q[2], w = q[3];
    q[0] = x + w * hx + y * hz - z * hy; q[1] = y + w * hy + z * hx - x * hz; q[2] = z + w * hz + x * hy - y * hx; q[3] = w - x * hx - y * hy - z * hz;
    const l = 1 / sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2); for (let i = 0; i < 4; i++) q[i] *= l;
    // slow outputs
    const ks = 1 - exp(-h / 0.05), kt = 1 - exp(-h / 0.08); for (let i = 0; i < 3; i++) fAcc[i] += (acc[i] - fAcc[i]) * ks;
    ropeR += (clamp(abs(dtq[0]) / 3200, 0, 1) - ropeR) * kt; ropeL += (clamp(abs(dtq[1]) / 3200, 0, 1) - ropeL) * kt; crk += (clamp(creak / 60, 0, 1) - crk) * ks;
    const wy = wind.now[1] - env.lift; gust += (clamp(abs(wy - airY) / h / 10, 0, 1) - gust) * (1 - exp(-h / 0.3)); airY = wy;
    time += h;
  }
  let crk = 0, quasi = false;

  // ---- wind tunnel: the body held still in a steady stream; used for trim and for the test polars -------------
  function clearFlow() { gam.fill(0); vi.fill(0); w1.fill(0); w2.fill(0); adl.fill(0); sep.fill(1); for (let i = 0; i < N2; i++) cam[i] = 0.55 * M.camb[i % n] + 0.03; tailW = 0; for (let s = 0; s < 2; s++) { Q[s].fill(0); Qd[s].fill(0); Z[s].fill(0); Zd[s].fill(0); Q[s][0] = f0; } }
  const z3 = new Float64Array(3);
  function tunnel({ V = 12.2, alpha = 0, beta = 0, secs = 1.2, rates = [0, 0, 0], keep = false } = {}) {
    const zd = T.structDamp; T.structDamp = 0.6; quasi = true;                      // settle quickly to the steady state
    if (!keep) clearFlow(); const e0 = act.want; act.want = 0; act.e = 0; fAcc.fill(0);
    q[0] = sin(alpha / 2); q[1] = q[2] = 0; q[3] = cos(alpha / 2); rotFromQ(); vel[0] = V * sin(beta); vel[1] = 0; vel[2] = -V * cos(beta); wind.now.fill(0);
    let k = Math.round(secs / H), c = 0; const A = [0, 0, 0], B = [0, 0, 0], a = new Float64Array(3);
    while (k-- > 0) { massProps(); om.set(rates); cgd.fill(0); gb[0] = -G * R[3]; gb[1] = -G * R[4]; gb[2] = -G * R[5]; frameVel(); aero(H); gyroY = 0;
      for (let i = 0; i < 3; i++) a[i] = gb[i] + Fb[i] / M.mass;                  // free flight: the frame accelerates with the net force, so the wings feel the load factor
      structure(H, a, z3); if (k < 12) { c++; toWorld(Fb, Fw); for (let i = 0; i < 3; i++) { A[i] += Fw[i]; B[i] += Tb[i]; } } }
    T.structDamp = zd; quasi = false; act.want = e0; const qS = 0.5 * env.rho * V * V * M.area;
    return { L: A[1] / c, D: A[2] / c, Y: A[0] / c, CL: A[1] / c / qS, CD: A[2] / c / qS, M: B.map(v => v / c), stall, tip: tipBend(0), twist: tipTwist(0), LD: A[1] / A[2], n: A[1] / c / M.mass / G };
  }
  const tipBend = s => { let w = 0; for (let k = 0; k < NB; k++) w += M.bend[k].tip * Q[s][k + 1]; return w; };
  const tipTwist = s => { let w = 0; for (let k = 0; k < NT; k++) w += M.tors[k].tip * Z[s][k]; return w; };

  // trim: incidence that carries the weight at V, balance point a set margin ahead of the neutral point, tail angle that zeroes the moment
  function solveTrim(V) {
    for (const k of ['lat', 'latV', 'fore', 'foreV', 'twist', 'tailP', 'tailY', 'e', 'want', 'feather']) act[k] = 0; for (const k in act.cmd) act.cmd[k] = 0;
    trim.sag = 0; env.rho = density(150); env.ge = 1; addedMass(); trim.V = V; let a = 0.05, g = 0.13; const S = 0.5 * env.rho * gain * V * V * M.area, run = (alpha, secs = 0.3) => tunnel({ V, alpha, secs, keep: true }); clearFlow(); run(a, 0.8);
    for (let k = 0; k < 4; k++) {
      for (let it = 0; it < (k < 3 ? 5 : 8); it++) { const r = run(a); a += clamp((M.mass * G * cos(g) - r.L) / (S * 3.9), -0.06, 0.06); g = atan2(r.D, r.L); trim.tail = clamp(trim.tail - r.M[0] / 620, -0.3, 0.3); }
      if (k < 3) { const p = run(a + 0.02), r = run(a - 0.02); massProps(); trim.np = cg[2] - (p.M[0] - r.M[0]) / (p.L - r.L); trim.cgz += clamp(trim.np - T.staticMargin - cg[2], -0.2, 0.2); }
    }
    const r = run(a, 0.8); trim.gamma = atan2(r.D, r.L); trim.alpha = a; trim.theta = a - trim.gamma; trim.LD = r.LD; trim.sag = Q[0][0] - f0; trim.res = [r.L - M.mass * G * cos(trim.gamma), r.M[0]];
    let w = 0; for (let i = 0; i < n; i++) w += M.m[i] * M.y[i] * G; trim.M0 = (tMoment[0] + tMoment[1]) / 2 - w; trim.pose = [Q[0].slice(), Q[1].slice(), Z[0].slice(), Z[1].slice()]; massProps(); trim.cg = [...cg];
    return trim;
  }

  // ---- environment sampling, once per frame --------------------------------------
  const wv3 = new Vector3();
  function sampleWind(o, k, x, y, z, t) { if (!windField) { o[k] = o[k + 1] = o[k + 2] = 0; return; } const w = windField(x, y, z, t, wv3) || wv3; o[k] = w.x ?? w[0]; o[k + 1] = w.y ?? w[1]; o[k + 2] = w.z ?? w[2]; }
  function environment() {
    if (sunDir && windField?.setSun) windField.setSun(sunDir);
    const x = com[0], z = com[2], d = 3; env.px = x; env.pz = z; env.ground = heightAt(x, z);
    env.gx = clamp((heightAt(x + d, z) - heightAt(x - d, z)) / (2 * d), -1.2, 1.2); env.gz = clamp((heightAt(x, z + d) - heightAt(x, z - d)) / (2 * d), -1.2, 1.2);
    env.agl = com[1] - env.ground; const rho = density(com[1]); if (abs(rho - env.rho) > 0.004) { env.rho = rho; addedMass(); }
    const r = (16 * max(0.3, env.agl + 0.2) / M.span) ** 2; env.ge = r / (1 + r);                        // McCormick: the ground blocks the induced flow
    wind.a.set(wind.b); const s = M.half, y = com[1], t = time;
    sampleWind(wind.b, 0, x, y, z, t); sampleWind(wind.b, 3, x + R[0] * s, y + R[3] * s, z + R[6] * s, t); sampleWind(wind.b, 6, x - R[0] * s, y - R[3] * s, z - R[6] * s, t); sampleWind(wind.b, 9, x + R[2] * 1.3, y + R[5] * 1.3, z + R[8] * 1.3, t);
    for (let k = 1; k < 12; k += 3) wind.b[k] += env.lift;
  }

  // ---- outputs: everything visible goes through one vector, so live flight and replay share the same path ----
  const cloth = wantCloth ? createCloth({ rig, gain }) : null;
  const mkWing = () => ({ flapAngle: 0, flapRate: 0, sweep: swp, tipBend: 0, tipTwist: 0, stations: SX.map(() => ({ bend: 0, twist: 0, load: 0, alpha: 0, q: 0, stall: 0 })) });
  const state = {
    pos: new Vector3(), quat: new Quaternion(), vel: new Vector3(), omega: new Vector3(), accel: new Vector3(), com: new Vector3(), cg: new Vector3(),
    airspeed: 0, groundspeed: 0, alpha: 0, beta: 0, agl: 0, altitude: 0, vario: 0, gLoad: 1, bank: 0, pitch: 0, heading: 0,
    throttle: 0, flap: 0, strokePhase: 0, strokeHz: 0, legPower: 0, stamina: 1,
    wing: { L: mkWing(), R: mkWing() }, cloth: cloth ? cloth.out : null, tail: { pitch: 0, yaw: 0, load: 0 },
    pilot: { lateral: 0, fore: 0, legPhase: 0, headYaw: 0, headPitch: 0 },
    ropes: { tension: 0, L: 0, R: 0 }, stall: 0, creak: 0, wind: new Vector3(), gust: 0, dust: 0, grounded: false, avoid: 0, fade: 0, bump: 0, time: 0, resets: 0
  };
  const prev = new Float64Array(NV), cur = new Float64Array(NV), itp = new Float64Array(NV);
  // rig station -> strip interpolation for loads
  const sIdx = SX.map(x => { let i = 0; while (i < n - 2 && x > M.y[i + 1]) i++; return [i, clamp((x - M.y[i]) / (M.y[i + 1] - M.y[i]), 0, 1), x < M.x0 - 0.2 ? 0 : 1]; });
  function pack(o) {
    rotFromQ(); massProps(); toWorld(cg, Fw); for (let i = 0; i < 3; i++) o[L.pos + i] = com[i] - Fw[i];
    let d = 0; for (let i = 0; i < 4; i++) d += o[L.quat + i] * q[i]; const sg = d < 0 ? -1 : 1; for (let i = 0; i < 4; i++) o[L.quat + i] = sg * q[i];
    toBody(wind.now, wC); toBody(vel, vb); const ax = vb[0] - wC[0], ay = vb[1] - wC[1], az = vb[2] - wC[2], V = sqrt(ax * ax + ay * ay + az * az);
    for (let i = 0; i < 3; i++) { o[L.vel + i] = vel[i]; o[L.om + i] = om[i]; o[L.fa + i] = acc[i] - (-G * R[3 + i]); o[L.al + i] = alp[i]; o[L.sm + i] = fAcc[i]; o[L.wind + i] = wind.now[i]; o[L.cg + i] = cg[i]; }
    o[L.lat] = act.lat; o[L.fore] = act.fore; o[L.tailP] = clamp(trim.tail + act.tailP * T.tailPitch, -0.35, 0.35); o[L.tailY] = act.tailY * T.tailYaw; o[L.phase] = act.phase; o[L.flap] = act.e * mix(0.65, 1, act.hard); o[L.hz] = act.hz; o[L.legs] = legW;
    o[L.V] = V; o[L.alpha] = V > 0.5 ? atan2(-ay, -az) : 0; o[L.beta] = V > 0.5 ? Math.asin(clamp(ax / V, -1, 1)) : 0; o[L.agl] = env.agl; o[L.stall] = stall; o[L.ropeR] = ropeR; o[L.ropeL] = ropeL; o[L.creak] = crk; o[L.gust] = gust; o[L.ground] = grounded; o[L.stam] = pilot.s.stam; o[L.avoid] = pilot.s.danger; o[L.tailLoad] = tailLoad;
    for (let s = 0; s < 2; s++) { const k = L.wing + s * L.ws, b = L.slow + s * L.ss; o[k] = Q[s][0]; o[k + 1] = Qd[s][0]; o[k + 2] = tipBend(s); o[k + 3] = tipTwist(s) + (s ? 1 : -1) * act.twist * T.twistTip + act.feather + wash(1);
      for (let i = 0; i < K8; i++) { let w = 0, t = 0; for (let a = 0; a < NB; a++) w += M.bend[a].st[i] * Q[s][a + 1]; for (let a = 0; a < NT; a++) t += M.tors[a].st[i] * Z[s][a];
        const r = clamp((SX[i] - M.x0) / (M.half - M.x0), 0, 1.05); o[k + 4 + i] = w; o[k + 4 + K8 + i] = t + r * ((s ? 1 : -1) * act.twist * T.twistTip + act.feather + M.X.washout);
        const [a, f, on] = sIdx[i], j = s * n + a; o[b + i] = on * mix(loadS[j], loadS[j + 1], f); o[b + K8 + i] = mix(aoa[j], aoa[j + 1], f); o[b + 2 * K8 + i] = mix(qdyn[j], qdyn[j + 1], f); o[b + 3 * K8 + i] = 1 - mix(sep[j], sep[j + 1], f); } }
  }
  const Rq = new Float64Array(9);
  function expand(v, t) { // vector -> craftState
    state.pos.set(v[0], v[1], v[2]); state.quat.set(v[3], v[4], v[5], v[6]).normalize(); const { x, y, z, w } = state.quat;
    Rq[2] = 2 * (x * z + y * w); Rq[3] = 2 * (x * y + z * w); Rq[4] = 1 - 2 * (x * x + z * z); Rq[5] = 2 * (y * z - x * w); Rq[8] = 1 - 2 * (x * x + y * y);
    state.cg.set(v[L.cg], v[L.cg + 1], v[L.cg + 2]); state.com.copy(state.cg).applyQuaternion(state.quat).add(state.pos);
    state.vel.set(v[L.vel], v[L.vel + 1], v[L.vel + 2]); state.omega.set(v[L.om], v[L.om + 1], v[L.om + 2]); state.wind.set(v[L.wind], v[L.wind + 1], v[L.wind + 2]); state.accel.set(v[L.sm], v[L.sm + 1], v[L.sm + 2]);
    state.airspeed = v[L.V]; state.alpha = v[L.alpha]; state.beta = v[L.beta]; state.agl = v[L.agl]; state.groundspeed = Math.hypot(v[L.vel], v[L.vel + 2]); state.vario = v[L.vel + 1]; state.altitude = state.com.y; state.time = t;
    state.bank = atan2(-Rq[3], Rq[4]); state.pitch = Math.asin(clamp(-Rq[5], -1, 1)); state.heading = atan2(-Rq[2], Rq[8]);           // heading 0 = north, clockwise positive
    state.gLoad = (v[L.sm + 1] + G * Rq[4]) / G; state.flap = state.throttle = v[L.flap]; state.strokePhase = ((v[L.phase] / (2 * PI)) % 1 + 1) % 1; state.strokeHz = v[L.hz]; state.legPower = v[L.legs]; state.stamina = v[L.stam];
    for (let s = 0; s < 2; s++) { const W = s ? state.wing.L : state.wing.R, k = L.wing + s * L.ws, b = L.slow + s * L.ss; W.flapAngle = v[k]; W.flapRate = v[k + 1]; W.tipBend = v[k + 2]; W.tipTwist = v[k + 3];
      for (let i = 0; i < K8; i++) { const S = W.stations[i]; S.bend = v[k + 4 + i]; S.twist = v[k + 4 + K8 + i]; S.load = v[b + i]; S.alpha = v[b + K8 + i]; S.q = v[b + 2 * K8 + i]; S.stall = v[b + 3 * K8 + i]; } }
    state.tail.pitch = v[L.tailP]; state.tail.yaw = v[L.tailY]; state.tail.load = v[L.tailLoad]; state.pilot.lateral = v[L.lat]; state.pilot.fore = v[L.fore]; state.pilot.legPhase = state.strokePhase;
    state.ropes.R = v[L.ropeR]; state.ropes.L = v[L.ropeL]; state.ropes.tension = max(v[L.ropeR], v[L.ropeL]); state.stall = v[L.stall]; state.creak = v[L.creak]; state.gust = v[L.gust]; state.avoid = v[L.avoid]; state.grounded = v[L.ground] > 0.5; state.dust = v[L.ground] * min(1, state.groundspeed / 12);
    return state;
  }
  function publish(f) { for (let i = 0; i < NV; i++) itp[i] = prev[i] + (cur[i] - prev[i]) * f; expand(itp, time - (1 - f) * H); if (cloth) cloth.interpolate(f); }

  const pilot = createPilot({ T, trim, state, env, M, heightAt, hit });
  const rec = createRecorder({ hz: T.hz, sweep: swp });

  // spawn: { x, y, z, heading (rad, 0 = north, clockwise), speed, grounded } or { pos: Vector3, ... }
  function reset(sp = {}) {
    const p = sp.pos || sp.position || sp, h = sp.heading ?? sp.yaw ?? 0, V = sp.speed ?? trim.V;
    com[0] = p.x ?? p[0] ?? 0; com[2] = p.z ?? p[2] ?? 0; const y = p.y ?? p[1];
    const th = sp.grounded ? 0.03 : trim.theta, cy = cos(h / 2), sy = -sin(h / 2), cx = cos(th / 2), sx = sin(th / 2);
    q[0] = cy * sx; q[1] = sy * cx; q[2] = -sy * sx; q[3] = cy * cx; if (sp.quat) { q[0] = sp.quat.x; q[1] = sp.quat.y; q[2] = sp.quat.z; q[3] = sp.quat.w; } rotFromQ();
    for (const k of ['lat', 'latV', 'fore', 'foreV', 'twist', 'tailP', 'tailY', 'e', 'phase', 'feather', 'want', 'hard']) act[k] = 0; for (const k in act.cmd) act.cmd[k] = 0;
    om.fill(0); Lb.fill(0); clearFlow(); pilot.reset(); env.lift = 0; acc.fill(0); alp.fill(0); fAcc.fill(0); ropeR = ropeL = crk = gust = 0; massProps();
    com[1] = sp.grounded ? heightAt(com[0], com[2]) - M.skidY + cg[1] : (y ?? heightAt(com[0], com[2]) + 120);
    const g = trim.gamma, v = sp.grounded ? 0 : V; vel[0] = sin(h) * v * cos(g); vel[1] = -v * sin(g); vel[2] = -cos(h) * v * cos(g);
    environment(); wind.a.set(wind.b); wind.now.set(wind.b); airY = wind.now[1];
    if (sp.grounded) for (let i = 0; i < 480; i++) sub(H);
    else { if (sp.vel) { vel[0] = sp.vel.x; vel[1] = sp.vel.y; vel[2] = sp.vel.z; } else for (let i = 0; i < 3; i++) vel[i] += wind.b[i]; const keep = [vel.slice(), q.slice(), wind.now.slice()]; tunnel({ V, alpha: trim.alpha, secs: 1.5 }); vel.set(keep[0]); q.set(keep[1]); wind.now.set(keep[2]); for (let s = 0; s < 2; s++) { Qd[s].fill(0); Zd[s].fill(0); } rotFromQ(); om.fill(0); frameVel(); }
    cur.fill(0); pack(cur); cur[L.fa] = -G * -R[3]; cur[L.fa + 1] = G * R[4]; cur[L.fa + 2] = G * R[5]; prev.set(cur); acumul = 0; if (cloth) { cloth.settle(cur); } publish(1);
  }

  // input: { roll, pitch, yaw -1..1, flap 0..1, hard 0..1 }; roll > 0 = right, pitch > 0 = nose up
  function step(dt, input = {}) {
    if (!(dt > 0)) return state; dt = min(dt, 0.1); environment();
    const cmd = pilot.update(dt, input); act.cmd = cmd; act.want = cmd.flap; act.hard = cmd.hard; act.fatigue = cmd.fatigue; env.lift = cmd.lift;
    acumul += dt; const steps = Math.floor(acumul / H + 1e-9);
    for (let i = 0; i < steps; i++) {
      const f = (i + 1) / steps; for (let k = 0; k < 12; k++) wind.now[k] = mix(wind.a[k], wind.b[k], f);
      pilot.inner(H, cmd, om, R, stall); sub(H); prev.set(cur); pack(cur); if (cloth) cloth.sub(H, cur); rec.tick(cur);
    }
    acumul = max(0, acumul - steps * H); if (!steps) wind.b.set(wind.a);
    // solid things that are not terrain (walls, towers): pushed out softly, sliding along
    if (hit && steps) { const h = hit(state.com, 1.6); if (h) { const nn = h.normal || h.n || { x: 0, y: 1, z: 0 }, dp = min(h.depth ?? h.d ?? 0.2, 0.4), v = [nn.x, nn.y, nn.z], vn = vel[0] * v[0] + vel[1] * v[1] + vel[2] * v[2]; for (let i = 0; i < 3; i++) { com[i] += v[i] * dp; prev[i] += v[i] * dp; cur[i] += v[i] * dp; if (vn < 0) vel[i] -= 1.25 * vn * v[i]; } state.bump = max(0, -vn); } else state.bump = 0; }
    if (Number.isFinite(com[0] + com[1] + com[2] + vel[0] + vel[1] + vel[2] + q[0] + Q[0][1] + Q[1][1] + Z[0][0] + Z[1][0] + Lb[0] + om[0])) { good[0] = com[0]; good[1] = com[1]; good[2] = com[2]; if (Number.isFinite(state.heading)) good[3] = state.heading; }
    else { reset({ x: good[0], y: max(good[1], heightAt(good[0], good[2]) + 40), z: good[2], heading: good[3] }); state.resets++; }       // never seen in the soak test; kept as a safety net
    // a gentle way out: after a while on the ground (or tangled against a wall) the picture may fade (state.fade) and the machine is in the air again
    if (relaunch.on) {
      down = grounded || state.airspeed < 5.5 || abs(state.bank) > 2 ? down + dt : max(0, down - 2 * dt);
      if (relaunch.t <= 0 && down > relaunch.after) relaunch.t = 2.4;
      if (relaunch.t > 0) { const was = relaunch.t; relaunch.t -= dt; if (was > 1.2 && relaunch.t <= 1.2) { const h = openHeading(); reset({ x: com[0], z: com[2], y: heightAt(com[0], com[2]) + relaunch.height, heading: h }); down = 0; } state.fade = clamp(1.25 - abs(relaunch.t - 1.2), 0, 1); } else state.fade = 0;
    }
    publish(clamp(acumul / H, 0, 1)); return state;
  }
  const good = [0, 200, 0, 0], relaunch = { on: true, after: 3.5, height: 70, t: 0 }; let down = 0;
  function openHeading() { let best = 0, bh = 1e9; for (let i = 0; i < 12; i++) { const a = i * PI / 6; let m = -1e9; for (const d of [60, 150, 300]) m = max(m, heightAt(com[0] + sin(a) * d, com[2] - cos(a) * d)); m += 0.02 * abs(Math.atan2(sin(a - state.heading), cos(a - state.heading))) * 10; if (m < bh) { bh = m; best = a; } } return best; }

  function energy() { // mechanical energy, J
    let e = 0.5 * M.mass * (vel[0] ** 2 + vel[1] ** 2 + vel[2] ** 2) + M.mass * G * com[1]; toBody(vel, vb); e += 0.5 * Ma * vb[1] ** 2;
    e += 0.5 * (om[0] * (I[0] * om[0] + I[1] * om[1] + I[2] * om[2]) + om[1] * (I[3] * om[0] + I[4] * om[1] + I[5] * om[2]) + om[2] * (I[6] * om[0] + I[7] * om[1] + I[8] * om[2]));
    let S = 0; for (let s = 0; s < 2; s++) { for (let a = 0; a < ND; a++) { S += Sv[a] * Qd[s][a]; for (let b = 0; b < ND; b++) e += 0.5 * MM[a][b] * Qd[s][a] * Qd[s][b]; } for (let k = 0; k < NB; k++) e += 0.5 * (M.bend[k].w * Q[s][k + 1]) ** 2; }
    return e - 0.5 * S * S / (M.mass + Ma);
  }

  // ---- takes ----------------------------------------------------------------------
  let player = null;
  function record(meta = {}) { rec.start(cur, { machine: 'ornithopter', ...meta }); }
  const stop = () => rec.stop();
  // Shows a recorded take at time t (s from its start) in flight.state. Exact at any t, forwards or backwards.
  function play(take, t) { if (!player || player.take !== take) player = createPlayer({ take, rig, gain, cloth: wantCloth, out: state.cloth }); const v = player.at(t); return expand(v, t); }

  solveTrim(T.trimSpeed || 11.8); reset({ x: 0, y: heightAt(0, 0) + 150, z: 0 }); time = 0;
  const setAssist = v => { pilot.opts.stability = v === true ? 1 : v === false ? 0 : +v; };
  return { state, step, reset, setAssist, relaunch, heightAt, hit, windField, record, stop, play, cloth, model: M, tuning: T, trim, tunnel, solveTrim, energy, work: E, pilot, assist: pilot.opts, env, get time() { return time; }, set time(t) { time = t; }, raw: { com, vel, q, om, Lb, Q, Qd, Z, act, vi, gam, sep, aoa, cg, I, sub, H, wind, cur, acc, tMoment, dtq, qdyn, loadS } };
}
