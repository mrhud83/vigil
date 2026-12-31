// Flight model constants. buildModel(rig) turns the shared rig into the arrays the solver needs;
// every value the rig does not give falls back to PROVISIONAL (documented in docs/PHYSICS.md).
// Body axes: +x right wing, +y up, -z forward. SI units throughout.

export const NS = 9;               // stations per wing
export const NB = 3;               // bending modes per wing (plus the rigid flap angle)
export const NT = 2;               // torsion modes per wing

export const PROVISIONAL = {
  hinge: [0.55, 0.0, 0.0],         // right wing hinge (left is mirrored)
  semi: 5.6,                       // hinge to tip along the spar, m
  glideDihedral: 0.07,             // unloaded flap angle in the glide position, rad
  sweepZ: null,
  chordAt: r => 1.95 * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.max(0, r - 0.05), 2.6))) * (0.80 + 0.20 * Math.min(1, r / 0.25)),
  leAt: r => -0.42 + 0.40 * r * r, // z of the leading edge relative to the hinge
  sparFrac: 0.16,                  // elastic axis, fraction of chord from the leading edge
  massWing: 24,                    // spars, ribs, lashings and cloth, one wing, kg
  E: 9.0e9, sparRoot: 0.100, sparTip: 0.036,  // equivalent round spar, wood along the grain
  GJroot: 9000, GJtip: 1300,      // N m^2, two spars tied by ribs and cloth
  frame: { m: 38, c: [0, -0.35, 0.15], size: [1.3, 0.8, 1.9] },
  pilot: { m: 72, c: [0, -0.62, 0.30], size: [0.45, 0.28, 1.6] },
  tail: { m: 9, z0: 1.15, z1: 4.0, y0: -0.30, y1: -0.42, w0: 0.55, w1: 1.15, droop: 0.12 }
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
  const P = { ...PROVISIONAL, ...(rig && rig.flight ? rig.flight : {}), ...over }, n = NS;
  const y = [], dy = [], c = [], zLE = [], zEA = [], m = [], It = [], r = [];
  const edges = []; for (let i = 0; i <= n; i++) edges.push(P.semi * i / n);
  const EI = s => { const q = s / P.semi, d = P.sparRoot + (P.sparTip - P.sparRoot) * q; return P.E * Math.PI * d ** 4 / 64 * (P.sparCount || 1); };
  const GJ = s => P.GJroot + (P.GJtip - P.GJroot) * s / P.semi;
  let area = 0, mw = 0;
  for (let i = 0; i < n; i++) {
    const a = edges[i], b = edges[i + 1], ym = (a + b) / 2, rr = ym / P.semi;
    // chord averaged over the strip
    let ch = 0, le = 0, w = 0; for (let k = 0; k < 8; k++) { const q = (a + (b - a) * (k + .5) / 8) / P.semi, cq = P.chordAt(q); ch += cq / 8; le += P.leAt(q) * cq; w += cq; }
    y.push(ym); dy.push(b - a); c.push(ch); zLE.push(le / w); r.push(rr);
    zEA.push(le / w + P.sparFrac * ch);
    area += ch * (b - a);
    const d = P.sparRoot + (P.sparTip - P.sparRoot) * rr;
    m.push((d * d * 900 + 1.1 * ch) * (b - a)); mw += m[i];      // spar volume plus ribs and cloth per chord
  }
  for (let i = 0; i < n; i++) { m[i] *= P.massWing / mw; It.push(m[i] * (0.30 * c[i]) ** 2 + m[i] * (0.16 * c[i]) ** 2); }
  // bending flexibility: F_ij = int_0^min (yi-s)(yj-s)/EI ds, slope flexibility for the local dihedral
  const K = 60, F = [], G = [], Sl = [];
  for (let i = 0; i < n; i++) { F.push([]); G.push([]); Sl.push([]);
    for (let j = 0; j < n; j++) {
      const L = Math.min(y[i], y[j]); let f = 0, g = 0, sl = 0;
      for (let k = 0; k < K; k++) { const s = L * (k + .5) / K, e = EI(s); f += (y[i] - s) * (y[j] - s) / e * L / K; g += 1 / GJ(s) * L / K; sl += (y[j] - s) / e * L / K; }
      F[i].push(f); G[i].push(g); Sl[i].push(sl);
    } }
  const bend = modes(F, m, NB), tors = modes(G, It, NT);
  // slope of each mode at each station: phi' = w^2 * Sl * (m phi)
  for (const b of bend) b.dphi = y.map((_, i) => { let s = 0; for (let j = 0; j < n; j++) s += Sl[i][j] * m[j] * b.phi[j]; return s * b.w * b.w; });
  // tip values, extrapolated to the end of the spar
  const tip = b => b.phi[n - 1] + (b.dphi ? b.dphi[n - 1] : (b.phi[n - 1] - b.phi[n - 2]) / (y[n - 1] - y[n - 2])) * (P.semi - y[n - 1]);
  bend.forEach(b => { b.tip = tip(b); }); tors.forEach(b => { b.tip = tip(b); });

  // lifting line influence (downwash at strip i of wing pair from horseshoes j), index 0..n-1 right, n..2n-1 left
  const T = 2 * n, A = new Float64Array(T * T), hx = P.hinge[0];
  const X = k => k < n ? hx + y[k] : -(hx + y[k - n]);
  for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) {
    const h = dy[j % n] / 2, x1 = X(j) - h, x2 = X(j) + h, xi = X(i);
    A[i * T + j] = (1 / (x2 - xi) - 1 / (x1 - xi)) / (4 * Math.PI);   // positive = downwash for positive circulation
  }

  // tail: long low surface behind the pilot, 3 strips along its length, each split left and right
  const t = P.tail, tail = { ...t, st: [], area: 0 };
  for (let k = 0; k < 3; k++) for (const sgn of [-1, 1]) {
    const q = (k + .5) / 3, wid = t.w0 + (t.w1 - t.w0) * q, len = (t.z1 - t.z0) / 3;
    const S = wid * len / 2; tail.area += S;
    tail.st.push({ x: sgn * wid * 0.25, y: t.y0 + (t.y1 - t.y0) * q, z: t.z0 + (t.z1 - t.z0) * q, S, sgn, q });
  }
  // aspect ratio of the whole tail, for its lift slope
  tail.AR = Math.max(t.w0, t.w1) ** 2 / tail.area;
  let zc = 0; for (const s of tail.st) zc += s.S * s.z / tail.area; tail.zc = zc;

  return { P, n, y, dy, c, zLE, zEA, m, It, r, bend, tors, A, tail, area: area * 2, span: 2 * (hx + P.semi), hinge: P.hinge, mass: P.massWing * 2 + P.frame.m + P.pilot.m + t.m, semi: P.semi, F, chordMean: area / P.semi };
}
