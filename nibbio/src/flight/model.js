// Flight model constants. buildModel(rig) turns the shared rig into the arrays the solver needs;
// every value the rig does not give falls back to PROVISIONAL (documented in docs/PHYSICS.md).
// Body axes: +x right wing, +y up, -z forward. SI units throughout.

export const NS = 9;               // stations per wing
export const NB = 3;               // bending modes per wing (plus the rigid flap angle)
export const NT = 2;               // torsion modes per wing

// What the rig does not state. gain is the one large liberty: see docs/PHYSICS.md, "Tuned, not physical".
export const EXTRA = {
  gain: 2.6,            // the cloth surfaces work as if the air were this much denser
  flex: 2.4,             // multiplies the bending compliance of the poles (lashed, jointed, green wood; tuned so the bow is visible)
  twistFlex: 1.1,        // same for torsion
  glideDihedral: 0.10,   // unloaded flap angle in glide, rad
  sweepTrim: 0.0,        // wing sweep in flight (rig units, + aft), rad
  washout: -0.03,        // rad at the tip, added to the built shape
  clampX: 0.33           // the poles leave their supports here (upright forks), m
};

// symmetric Jacobi eigen-solver (small matrices, start-up only)
export function jacobi(Ain, n) {
  const A = Ain.map(r => r.slice()), V = A.map((r, i) => r.map((_, j) => +(i === j)));
  for (let s = 0; s < 80; s++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-30) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s2 = t * c;
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s2 * b; A[k][q] = s2 * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s2 * b; A[q][k] = s2 * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s2 * b; V[k][q] = s2 * a + c * b; }
    }
  }
  const idx = [...Array(n).keys()].sort((a, b) => A[b][b] - A[a][a]);
  return { val: idx.map(i => A[i][i]), vec: idx.map(i => V.map(r => r[i])) };
}

// Modes of a tapered cantilever from its flexibility matrix F (deflection at i per unit load at j).
// M^1/2 F M^1/2 v = (1/w^2) v,  shape = M^-1/2 v  (mass normalised: sum m phi^2 = 1)
function modes(F, m, count) {
  const n = m.length, S = F.map((r, i) => r.map((f, j) => f * Math.sqrt(m[i] * m[j])));
  const { val, vec } = jacobi(S, n), out = [];
  for (let k = 0; k < count; k++) {
    const w = 1 / Math.sqrt(val[k]); let phi = vec[k].map((v, i) => v / Math.sqrt(m[i]));
    if (phi[n - 1] < 0) phi = phi.map(v => -v);
    out.push({ w, phi });
  }
  return out;
}

export function buildModel(rig, over = {}) {
  const X = { ...EXTRA, ...over }, R = rig, n = NS, ST = R.STATIONS, SX = R.STATION_X, J = R.HINGE.sweep.point, half = R.SPAN / 2;
  // --- cut the rest surface into nine streamwise strips -------------------------------------------------
  const FU = 92, FV = 20, pts = []; for (let c = 0; c <= FU; c++) for (let r = 0; r <= FV; r++) pts.push(R.wingSurface(c / 4, (r / FV) * R.clothRowV(c / 4, R.CLOTH_WING.nv - 1)));
  const cut = x => { // crossing points (z, y) of the plane x = const
    const o = []; for (let c = 0; c <= FU; c++) for (let r = 0; r <= FV; r++) { const a = pts[c * (FV + 1) + r];
      for (const q of [c < FU ? pts[(c + 1) * (FV + 1) + r] : null, r < FV ? pts[c * (FV + 1) + r + 1] : null]) { if (!q || a[0] === q[0] || (a[0] - x) * (q[0] - x) > 0) continue; const t = (x - a[0]) / (q[0] - a[0]); o.push([a[2] + t * (q[2] - a[2]), a[1] + t * (q[1] - a[1])]); } }
    return o.sort((a, b) => a[0] - b[0]); };
  let x0 = 9; for (const p of pts) if (p[0] < x0) x0 = p[0];
  const interp = (arr, x) => { let i = 0; while (i < SX.length - 2 && x > SX[i + 1]) i++; const t = Math.min(1.2, Math.max(0, (x - SX[i]) / (SX[i + 1] - SX[i]))); return arr[i] + t * (arr[i + 1] - arr[i]); };
  const y = [], dy = [], c = [], zLE = [], zEA = [], ea = [], m = [], It = [], r = [], y0 = [], slope0 = [], inc0 = [], camb = [], zCG = []; let area = 0;
  const axZ = SX.map((_, i) => ST[i].axis[2]), axY = SX.map((_, i) => ST[i].axis[1]);
  const EI = x => Math.max(300, interp(ST.map(s => s.EI), x)) / X.flex, GJ = x => Math.max(80, interp(ST.map(s => s.GJ), x)) / X.twistFlex;
  const Q = R.SPARS.leading.pts.concat(R.SPARS.tipPole.pts.slice(1));
  const lead = x => { let i = 0; while (i < Q.length - 2 && x > Q[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (x - Q[i][0]) / (Q[i + 1][0] - Q[i][0] || 1))); return Q[i][2] + t * (Q[i + 1][2] - Q[i][2]); };
  const lineM = ST.map(s => s.mass / s.width);
  for (let i = 0; i < n; i++) {
    const a = x0 + (half - x0) * i / n, b = x0 + (half - x0) * (i + 1) / n; let ch = 0, le = 0, inc = 0, cb = 0, wt = 0, ym = 0; const N = 9;
    for (let k = 0; k < N; k++) { const x = a + (b - a) * (k + .5) / N, o = cut(x); if (o.length < 2) continue; const A = o[0], B = o[o.length - 1], L = B[0] - A[0]; if (L < 0.02) continue;
      let hi = 0; for (const p of o) hi = Math.max(hi, p[1] - (A[1] + (B[1] - A[1]) * (p[0] - A[0]) / L));
      ch += L / N; le += A[0] * L; inc += Math.atan2(A[1] - B[1], L) * L; cb += hi; ym += x * L; wt += L; }
    const xm = ym / wt; y.push(xm); dy.push(b - a); c.push(ch); zLE.push(le / wt); r.push((xm - x0) / (half - x0)); inc0.push(inc / wt); camb.push(cb / wt);
    const zl = lead(xm), za = interp(axZ, xm), e = zl + (za - zl) * 0.55;     // elastic axis between the two spars
    zEA.push(e); ea.push((e - le / wt) / ch); y0.push(interp(axY, xm)); slope0.push((interp(axY, xm + 0.05) - interp(axY, xm - 0.05)) / 0.1);
    let mm = 0; for (let k = 0; k < 10; k++) mm += interp(lineM, a + (b - a) * (k + .5) / 10) * (b - a) / 10; m.push(mm); zCG.push(e + 0.10 * ch); It.push(mm * (0.30 * ch) ** 2); area += ch * (b - a);
  }
  const mw = m.reduce((a, b) => a + b, 0), wingTotal = ST.reduce((a, s) => a + s.mass, 0), inner = 2 * Math.max(0, wingTotal - mw);
  // --- flexibility of the tapered poles: F_ij = int (xi-s)(xj-s)/EI ds from the supports outward -----------
  const K = 60, x0b = X.clampX, x0t = J[0];
  const fl = (xi, xj) => { const L = Math.min(xi, xj) - x0b; if (L <= 0) return 0; let f = 0; for (let k = 0; k < K; k++) { const s = x0b + L * (k + .5) / K; f += (xi - s) * (xj - s) / EI(s) * L / K; } return f; };
  const sl = (xi, xj) => { const L = Math.min(xi, xj) - x0b; if (L <= 0) return 0; let f = 0; for (let k = 0; k < K; k++) { const s = x0b + L * (k + .5) / K; f += (xj - s) / EI(s) * L / K; } return f; };
  const gl = (xi, xj) => { const L = Math.min(xi, xj) - x0t; if (L <= 0) return 0; let f = 0; for (let k = 0; k < K; k++) f += 1 / GJ(x0t + L * (k + .5) / K) * L / K; return f; };
  const F = y.map(a => y.map(b => fl(a, b))), GG = y.map(a => y.map(b => gl(a, b) + 1e-7 * (a === b)));
  const bend = modes(F, m, NB), tors = modes(GG, It, NT);
  const at = (b, f, mass, x) => { let s = 0; for (let j = 0; j < n; j++) s += f(x, y[j]) * mass[j] * b.phi[j]; return s * b.w * b.w; };
  for (const b of bend) { b.dphi = y.map(x => at(b, sl, m, x)); b.st = SX.map(x => at(b, fl, m, x)); b.tip = at(b, fl, m, half); }
  for (const b of tors) { b.st = SX.map(x => at(b, gl, It, x)); b.tip = at(b, gl, It, half); }

  // --- lifting line: downwash at strip i from the horseshoe of strip j (0..8 right, 9..17 left) -------------
  const T = 2 * n, A = new Float64Array(T * T), mid = i => x0 + (half - x0) * (i + .5) / n, XX = k => k < n ? mid(k) : -mid(k - n);
  for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) { const h = dy[0] / 2, xi = XX(i); A[i * T + j] = (1 / (XX(j) + h - xi) - 1 / (XX(j) - h - xi)) / (4 * Math.PI); }

  const Ac = Float64Array.from({ length: T }, (_, i) => { const xi = XX(i); return (1 / (x0 - xi) - 1 / (-x0 - xi)) / (4 * Math.PI); });   // the open middle

  // --- tail: three slices along its length, each with a left and right half --------------------------------
  const th = R.TAIL.hinge, tp = R.MASS.parts.find(p => p.id === 'tail'), tail = { hinge: th, st: [], area: 0, side: 0, z0: th[2], z1: th[2] + R.TAIL.length, m: tp.mass, c: tp.c }; let zc = 0, wmax = 0;
  for (let k = 0; k < 3; k++) { const N = 6; let S = 0, x = 0, yy = 0, z = 0, side = 0;
    for (let j = 0; j < N; j++) { const t = (k + (j + .5) / N) / 3, lo = R.tailSurface(8, t), hi = R.tailSurface(5, t), dz = R.TAIL.length / 3 / N, w = Math.max(lo[0], hi[0]); S += w * dz; x += w * .45 * w * dz; yy += (lo[1] * .5 + hi[1] * .5) * w * dz; z += lo[2] * w * dz; side += Math.abs(hi[1] - lo[1]) * dz; wmax = Math.max(wmax, w); }
    for (const sgn of [-1, 1]) tail.st.push({ x: sgn * x / S, y: yy / S, z: z / S, S, sgn, q: (k + .5) / 3 }); tail.area += 2 * S; tail.side += side; zc += 2 * S * z / S; }
  tail.zc = zc / tail.area; tail.AR = (2 * wmax) ** 2 / tail.area;
  const pil = R.MASS.parts.find(p => p.id === 'pilot'), wing = R.MASS.parts.find(p => /wing/.test(p.id));
  const lumps = R.MASS.parts.filter(p => p !== pil && p !== wing && p !== tp).map(p => ({ m: p.mass, c: p.c })); lumps.push({ m: inner, c: [0, 0.2, -0.4] });
  return { X, n, x0, half, y, dy, c, zLE, zEA, zCG, ea, m, It, r, y0, slope0, inc0, camb, bend, tors, A, Ac, tail, lumps, pilot: { m: pil.mass, c: pil.c, size: [0.42, 0.24, 1.65], shift: R.PILOT.shift }, J,
    area: 2 * area, span: 2 * half, mass: lumps.reduce((a, l) => a + l.m, 0) + pil.mass + 2 * mw + tail.m, hy: R.HINGE.flap.point[1], flapMin: R.HINGE.flap.min, flapMax: R.HINGE.flap.max, skidY: R.AERO.groundPoint, chordMean: area / (half - x0), SX };
}
