// world/bays.js — procedural carved-stone facade pieces as pure height functions.
// No dependencies; imports in Node and the browser.
//
//   BAYS[name] = { w, h, kind, weight, tags }
//   bayHeight(name, x, y) -> outward displacement in metres (NaN = no wall, <= -1 = open void)
//   bayMask(name, x, y)   -> 0..1 fine-ornament mask
//   edgeProfile(kind, y)  -> the shared left/right edge section of every piece of that kind
//
// Each piece is built from 2D signed distances pushed through moulding profiles,
// then a common weathering pass (coursing joints, tool marks, pitting, spalls, chips).

const { sqrt, abs, min, max, floor, sin, cos, atan2, exp } = Math;
const PI = Math.PI, TAU = PI * 2;

// ───────────────────────── scalar helpers
const len = (a, b) => sqrt(a * a + b * b);
const mix = (a, b, t) => a + (b - a) * t;
function ss(a, b, x) { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
const edge = (d, w) => ss(w, -w, d);                      // 1 inside (d<0) → 0 outside
const torus = t => (t <= 0 || t >= 1) ? 0 : sqrt(1 - (2 * t - 1) * (2 * t - 1));
const ovolo = t => t <= 0 ? 0 : t >= 1 ? 1 : sqrt(t * (2 - t));
const cavetto = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - sqrt(1 - t * t);
const cyma = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
function smax(a, b, k) { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; }

// ───────────────────────── hash / noise (deterministic)
function hsh(i, j, s) {
  let n = (Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(s, 0x9e3779b1)) | 0;
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) * 2.3283064365386963e-10;
}
function vn(x, y, s) {
  const i = floor(x), j = floor(y); let fx = x - i, fy = y - j;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hsh(i, j, s), b = hsh(i + 1, j, s), c = hsh(i, j + 1, s), d = hsh(i + 1, j + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// ───────────────────────── per-call state (module scope, no allocation)
let SEED = 1, M = 0, WEAR = 1, JOINT = 1, CH = 0.4, BL = 0.8;
let BD = 1, BHASH = 0.5, BFX = 0, BFY = 0, BI = 0, BJ = 0, BCX = 0, BY0 = 0, LOW = 0;

function ashlar(x, y, ch, bl, s) {
  const j = floor(y / ch), fy = y - j * ch;
  const l = bl * (0.7 + 0.6 * hsh(j, 7, s)), xx = x + l * hsh(j, 13, s);
  const i = floor(xx / l), fx = xx - i * l;
  BI = i; BJ = j; BFX = fx / l; BFY = fy / ch; BCX = xx - fx + 0.5 * l - l * hsh(j, 13, s); BY0 = j * ch;
  BD = min(min(fy, ch - fy), min(fx, l - fx)); BHASH = hsh(i, j, s + 3);
}
// carve: relief 0..1 → metres, softened by local wear; marks the ornament mask
function car(v, depth) { if (v > 0) { const m = v * 2.5; if (m > M) M = m > 1 ? 1 : m; } return v * depth * 1.35 * WEAR; }

// ───────────────────────── moulding stacks: [height, kind, a, b] bottom→top
// kind 0 fillet(b) 1 ovolo a→b 2 cavetto a→b 3 cyma a→b 4 torus a+b·bulge 5 linear a→b
function profRaw(y, t) {
  if (y < 0) return t[2];
  let y0 = 0;
  for (let i = 0; i < t.length; i += 4) {
    const hh = t[i];
    if (y < y0 + hh) {
      const u = (y - y0) / hh, a = t[i + 2], b = t[i + 3];
      switch (t[i + 1]) {
        case 0: return b; case 1: return a + (b - a) * ovolo(u); case 2: return a + (b - a) * cavetto(u);
        case 3: return a + (b - a) * cyma(u); case 4: return a + b * torus(u); default: return a + (b - a) * u;
      }
    }
    y0 += hh;
  }
  return t[t.length - 1];
}
function prof(y, t) { return 0.25 * profRaw(y - 0.006, t) + 0.5 * profRaw(y, t) + 0.25 * profRaw(y + 0.006, t); }

// ───────────────────────── signed distances
function sdBox(dx, dy, hx, hy) { const a = abs(dx) - hx, b = abs(dy) - hy; return (a > 0 && b > 0) ? len(a, b) : max(a, b); }
function ogW(u) { if (u < 0.55) { const q = u / 0.55; return sqrt(1 - 0.75 * q * q); } const q = (1 - u) / 0.45; return 0.5 * q * sqrt(q); }
function sdOgee(ax, t, a, Hh) {
  if (t >= Hh) return len(ax, t - Hh);
  const u = t / Hh, w = a * ogW(u), w2 = a * ogW(min(1, u + 0.02)), sl = (w - w2) / (0.02 * Hh);
  return (ax - w) / sqrt(1 + sl * sl);
}
// arched opening: type 0 round, 1 pointed (p = radius/half-width), 2 ogee (p = rise), 3 cusped (five foils)
function sdOpen(type, dx, y, a, y0, ys, p) {
  const ax = abs(dx), t = y - ys;
  if (t <= 0) { const d1 = ax - a, d2 = y0 - y; return (d1 > 0 && d2 > 0) ? len(d1, d2) : max(d1, d2); }
  switch (type) {
    case 0: return len(ax, t) - a;
    case 1: { const R = a * p; return len(ax + R - a, t) - R; }
    case 2: return sdOgee(ax, t, a, p);
    default: {
      const r = 0.38 * a;
      return min(min(len(ax - 0.62 * a, t) - r, len(ax - 0.438 * a, t - 0.438 * a) - r), min(len(ax, t - 0.62 * a) - r, len(ax, t) - 0.70 * a));
    }
  }
}
const nb = sc => -0.16 * sc - 0.30 * (0.5 + 0.5 * min(1, sc));   // niche back depth for frameD mode 1
function arcS(dx, y, a, ys) { const t = y - ys; return t > 0 ? a * atan2(dx, t) : (dx > 0 ? 1 : -1) * (1.5708 * a - t); }

// archivolt section, outward distance u (in units of sc): roll, cavetto, fillet, carved band, ovolo, fillet
function archiRaw(u) {
  if (u < 0.045) return -0.16 + 0.05 * torus(u / 0.045);
  if (u < 0.10) return -0.16 + 0.12 * cavetto((u - 0.045) / 0.055);
  if (u < 0.115) return -0.03;
  if (u < 0.215) return -0.015;
  if (u < 0.26) return -0.015 + 0.105 * ovolo((u - 0.215) / 0.045);
  return 0.09;
}
function archi(d, s, sc, style) {
  const u = d / sc, e = 0.004 / sc;
  let v = (archiRaw(u - e) + 2 * archiRaw(u) + archiRaw(u + e)) * 0.25 * sc;
  if (u > 0.115 && u < 0.215) {
    const vv = (u - 0.165) * sc; let c = 0;
    if (style === 0) { const L = 0.085 * sc, q = (s / L - floor(s / L) - 0.5) * L, r2 = (q * q + vv * vv) / (0.00135 * sc * sc); c = r2 < 1 ? sqrt(1 - r2) : 0; }
    else if (style === 1) { const L = 0.10 * sc, q = abs(s / L - floor(s / L) - 0.5), t = (u - 0.115) / 0.10, w = 0.48 * (1 - t * t); if (q < w) { const k = q / w; c = (0.35 + 0.65 * sqrt(1 - k * k)) * (q < 0.06 ? 1.2 : 1); } }
    else if (style === 2) { const k = vv / (0.05 * sc); c = (0.45 + 0.55 * sin((s + vv * 1.6) * TAU / (0.07 * sc))) * (1 - k * k); }
    else { const L = 0.13 * sc, q = (s / L - floor(s / L) - 0.5) * L, r = len(q, vv) / (0.045 * sc); c = r < 1 ? (r < 0.45 ? sqrt(1 - r * r / 0.2025) : 0.75 * torus((r - 0.45) / 0.55)) : 0; }
    v += car(c, 0.017 * sc);
  }
  return v;
}
// mode 0 open void, 1 blind niche, 2 shallow blind (tracery backing / tympanum)
function frameD(h, d, s, sc, mode, style) {
  const dm = 0.275 * sc;
  if (d >= dm + 0.012) return h;
  let v;
  if (d >= 0) { v = archi(d, s, sc, style); if (d > dm - 0.012) v = mix(v, h, ss(dm - 0.012, dm + 0.012, d)); }
  else if (mode === 0) v = -0.16 * sc - 1.15 * ss(0, 0.12, -d);
  else if (mode === 1) v = -0.16 * sc - (0.24 * ss(0, 0.10, -d) + 0.06 * ss(0.1, 0.6, -d)) * (0.5 + 0.5 * min(1, sc));
  else v = -0.16 * sc - 0.03 * ss(0, 0.04, -d);
  return v;
}
// moulded frame round a sunk (or raised) panel; d = sdBox (negative inside)
function panel(h, d, wd, hi, lo) {
  if (d > 0.006) return h;
  if (d > -wd) { const t = -d / wd, v = t < 0.45 ? hi * (0.75 + 0.25 * torus(t / 0.45)) : mix(hi, lo, cyma((t - 0.45) / 0.55)); return mix(h, v, edge(d, 0.006)); }
  return lo;
}

// ───────────────────────── ornament patterns (relief 0..1)
function pRosette(dx, dy, R, n) {
  const r2 = dx * dx + dy * dy; if (r2 >= R * R) return 0;
  const u = sqrt(r2) / R, a = atan2(dy, dx), c = cos(a * n * 0.5), pt = abs(c), p2 = sqrt(1 - c * c);
  let z = 0;
  const rim = 0.30 + 0.56 * sqrt(pt), t = u / rim; if (t < 1) z = sqrt(1 - t * t * t * t) * (0.45 + 0.45 * pt) * (0.75 + 0.25 * t);
  const rim2 = 0.25 + 0.50 * sqrt(p2), t2 = u / rim2; if (t2 < 1) z = max(z, 0.5 * sqrt(1 - t2 * t2 * t2 * t2));
  if (u < 0.2) z = max(z, 0.55 + 0.45 * sqrt(1 - u * u * 25));
  if (u > 0.88) z = max(z, 0.7 * torus((u - 0.88) / 0.12));
  return z;
}
function pScroll(dx, dy, R, dir) {
  const r = len(dx, dy); if (r >= R) return 0;
  const k = r / R;
  if (k < 0.2) { const q = k / 0.2; return sqrt(1 - q * q) * (0.8 + 0.2 * cos(atan2(dy, dx) * 5)); }
  const a = atan2(dy, dx * dir), t = k * 1.6 - a * 0.159155, f = t - floor(t), q = (f - 0.5) / (0.24 + 0.10 * k);
  let z = q * q < 1 ? sqrt(1 - q * q) * (0.6 + 0.4 * k) : 0;
  if (k > 0.74) { const e = (k - 0.74) / 0.26, lobe = abs(cos(a * 3.5 + 1.0)); z = max(z, lobe * sqrt(1 - e * e) * 0.7 * ss(0.74, 0.80, k)); }
  return z * ss(1, 0.95, k);
}
// running scroll: a wave stem with a spiral in every half-wave and leaves at the crossings
function pVine(x, y, L, A) {
  const i = floor(x / L), u = x - (i + 0.5) * L, dir = (i & 1) ? 1 : -1;
  const R = min(L * 0.5, A * 0.8) * 0.98;
  let z = pScroll(u, (y - dir * A * 0.16) * dir, R, 1);
  const ds = (y - 0.86 * A * sin(PI * x / L)) / (0.10 * A); if (ds * ds < 1) z = max(z, 0.75 * sqrt(1 - ds * ds));
  const lx = abs(u) - L * 0.5, ly = abs(y) - A * 0.5, q = 1 - lx * lx / (0.03 * L * L) - ly * ly / (0.12 * A * A);
  if (q > 0) z = max(z, 0.8 * sqrt(q));
  return z;
}
function pGuilloche(x, y, L, A) {
  const k = x * TAU / L, s = sin(k), c = cos(k), w = A * 0.42;
  const d1 = (y - A * s) / w, d2 = (y + A * s) / w;
  let z = 0;
  if (d1 * d1 < 1) z = sqrt(1 - d1 * d1) * (0.8 + 0.2 * c);
  if (d2 * d2 < 1) z = max(z, sqrt(1 - d2 * d2) * (0.8 - 0.2 * c));
  const q = (x / (L * 0.5) - floor(x / (L * 0.5)) - 0.5) * L * 0.5, r = len(q, y) / (A * 0.45);
  if (r < 1) z = max(z, 0.9 * sqrt(1 - r * r));
  return z;
}
function pBeadReel(x, y, L, r) {
  const u = (x / L - floor(x / L)) * L, v = y / r; if (v * v >= 1) return 0;
  const b = (u - 0.33 * L) / (0.30 * L), q = 1 - b * b - v * v;
  if (q > 0) return sqrt(q);
  const k = abs(u - 0.82 * L) - 0.09 * L;
  return (abs(k) < 0.055 * L || abs(u - 0.82 * L) < 0.0) ? 0.8 * sqrt(1 - v * v) : 0;
}
function pDentil(x, L, duty) { const u = abs(x / L - floor(x / L) - 0.5); return ss(duty * 0.5 + 0.04, duty * 0.5 - 0.04, u); }
function pPetals(x, y, L, Hh) {
  const v = y / Hh; if (v < 0 || v > 1) return 0;
  const u = abs(x / L - floor(x / L) - 0.5), w = 0.47 * (1 - v * v * sqrt(v));
  let z = 0;
  if (u < w) { const t = u / w; z = 0.45 + 0.3 * t * t + (t > 0.72 ? 0.25 * torus((t - 0.72) / 0.28) : 0) + (t < 0.14 ? 0.3 * (1 - t / 0.14) : 0); z *= 0.75 + 0.25 * v; }
  else { const u2 = 0.5 - u, v2 = v / 0.8, w2 = 0.4 * (1 - v2 * v2); if (v2 < 1 && u2 < w2) { const t = u2 / w2; z = 0.2 + 0.2 * (1 - t * t); } }
  return z > 1 ? 1 : z;
}
function pDiaper(x, y, L) {
  L *= 1.4;
  const u = (x / L - floor(x / L) - 0.5) * L, v = (y / L - floor(y / L) - 0.5) * L;
  const r2 = u * u + v * v, r = sqrt(r2);
  let z = 0;
  if (r2 > 1e-9) { const pt = abs(u * u - v * v) / r2, rim = L * 0.47 * (0.3 + 0.7 * pt), t = r / rim; if (t < 1) z = sqrt(1 - t * t) * (0.5 + 0.5 * pt); }
  const rc = len(abs(u) - L * 0.5, abs(v) - L * 0.5) / (L * 0.2); if (rc < 1) z = max(z, 0.7 * sqrt(1 - rc * rc));
  if (r < L * 0.11) z = max(z, 0.9);
  return z;
}
function pTrellis(x, y, L) {       // diagonal lozenges, cushion-cut
  const a = (x + y) / L, b = (x - y) / L, fa = 1 - abs(a - floor(a) - 0.5) * 2, fb = 1 - abs(b - floor(b) - 0.5) * 2, m = min(fa, fb);
  return m < 0.16 ? 0 : sqrt((m - 0.16) / 0.84) * (0.7 + 0.3 * fa * fb);
}
function pScale(x, y, L) {         // imbricated scales hanging downward
  const hh = L * 0.5, j = floor(y / hh), xx = x + (j & 1) * hh, u = (xx / L - floor(xx / L) - 0.5) * L, v = y - j * hh;
  const r = len(u, v - hh) / hh;
  return r < 1 ? 0.2 + 0.8 * r * r * r : 0.12;
}
function pRosRow(x, y, L, R) { const u = (x / L - floor(x / L) - 0.5) * L; const z = pRosette(u, y, R, 8); if (z > 0) return z; const r = len(abs(u) - L * 0.5, y) / (R * 0.32); return r < 1 ? 0.7 * sqrt(1 - r * r) : 0; }
function hexD(x, y, L) {
  const sx = x / L, sy = y / (L * 1.7320508);
  let ax = sx - floor(sx) - 0.5, ay = (sy - floor(sy) - 0.5) * 1.7320508;
  const bx = sx + 0.5 - floor(sx + 0.5) - 0.5, by = (sy + 0.5 - floor(sy + 0.5) - 0.5) * 1.7320508;
  if (ax * ax + ay * ay > bx * bx + by * by) { ax = bx; ay = by; }
  ax = abs(ax); ay = abs(ay); return (0.5 - max(ax, ax * 0.5 + ay * 0.8660254)) * L;
}
// lattice: signed distance to the holes (negative = hole). 0 overlapping circles, 1 honeycomb, 2 diagonal squares + eyes
function pLattice(x, y, L, type, bw) {
  if (type === 1) return bw - hexD(x, y, L);
  const u = (x / L - floor(x / L) - 0.5) * L, v = (y / L - floor(y / L) - 0.5) * L;
  if (type === 0) { const d = min(abs(len(u, v) - 0.5 * L), abs(len(abs(u) - 0.5 * L, abs(v) - 0.5 * L) - 0.5 * L)); return bw - d; }
  const a = abs(u) + abs(v), d = min(abs(a - 0.5 * L) * 0.7071, abs(len(u, v) - 0.16 * L)); return bw - d;
}
function latticeZ(sd, back) { return sd > 0 ? back + 0.03 * sqrt(min(1, sd / 0.02)) : back - 1.1 * ss(0, 0.035, -sd); }

// ───────────────────────── columns, pilasters, corbels, balconies
function column(dx, y, y0, y1, r, style) {
  if (y < y0 || y > y1) return -9;
  r *= 1.15;
  const L = y1 - y0, yb = y - y0, yc = y1 - y, hb = min(r * 2.4, L * 0.14), hc = min(r * 3.2, L * 0.18);
  let rr, flat = 0, zone = 0, q = 0;
  if (yb < hb) {
    const u = yb / hb;
    if (u < 0.30) { flat = 1; rr = r * 1.5; }
    else if (u < 0.60) rr = r * (1.12 + 0.30 * torus((u - 0.30) / 0.30));
    else if (u < 0.82) rr = r * (1.10 - 0.06 * torus((u - 0.60) / 0.22));
    else rr = r * (1.02 + 0.14 * torus((u - 0.82) / 0.18));
  } else if (yc < hc) {
    const u = 1 - yc / hc;
    if (u > 0.80) { flat = 1; rr = r * 1.75; }
    else if (u < 0.12) rr = r * (0.88 + 0.16 * torus(u / 0.12));
    else { q = (u - 0.12) / 0.68; rr = r * (0.88 + 0.72 * q * q); zone = 3; }
  } else { q = (yb - hb) / (L - hb - hc); rr = r * (1 - 0.13 * q * q + 0.025 * sin(PI * q)); zone = 1; }
  const a = dx / rr; if (a >= 1 || a <= -1) return -9;
  if (flat) return rr * 1.2 * min(1, 0.6 + (1 - abs(a)) * 8);
  let z = rr * sqrt(1 - a * a);
  if (zone === 1) {
    if (style === 1) z -= r * 0.08 * (0.5 + 0.5 * cos(a * 9.5));
    else if (style === 2) z -= r * 0.08 * (0.5 + 0.5 * cos(a * 6 + y * 1.1 / r));
    else if (style === 3) { const k = y / (r * 3.2); z += r * 0.09 * torus((k - floor(k)) * 4 - 1.5); }
  } else if (zone === 3) { z += car(abs(cos(a * 4.2)) * (0.3 + 0.7 * q), r * 0.16); }
  return z + rr * 0.4;
}
function pilaster(dx, y, y0, y1, hw, pr, flutes) {
  if (y < y0 || y > y1) return -9;
  const ax = abs(dx), L = y1 - y0, yb = y - y0, yc = y1 - y, hb = min(hw * 1.1, L * 0.12), hc = min(hw * 1.6, L * 0.16);
  let k = 0, zone = 1;
  if (yb < hb) { const u = yb / hb; k = u < 0.35 ? 1 : u < 0.7 ? 0.5 + 0.4 * torus((u - 0.35) / 0.35) : 0.4 * (1 - cavetto((u - 0.7) / 0.3)); zone = 0; }
  else if (yc < hc) { const u = 1 - yc / hc; k = u < 0.1 ? 0.3 * torus(u / 0.1) : u < 0.75 ? 0.9 * cyma((u - 0.1) / 0.65) : 1; zone = 2; }
  const p = pr * (1 + 0.9 * k), w = hw + pr * 0.8 * k;
  if (ax > w) return -9;
  let z = p * ss(0, 0.02, w - ax + 0.004);
  if (zone === 1 && flutes > 0 && ax < hw * 0.86) {
    const c = cos(dx / (hw * 0.86) * PI * flutes), f = ss(0.02, 0.10, min(yb - hb, yc - hc));
    z -= f * (c > 0 ? 0.022 * sqrt(c) : 0);
  } else if (zone === 2 && k > 0.3 && k < 1) {
    const s = pScroll(ax - w + hc * 0.36, y - (y1 - hc * 0.52), hc * 0.30, 1);
    z += car(max(s, ax < hw * 0.25 ? 0.6 * (1 - ax / (hw * 0.25)) : 0), 0.025);
  }
  return z;
}
function corbel(u, v, hw, proj) {
  const a = abs(u); if (a > hw || v < 0 || v > 1) return -9;
  let p = proj * (0.10 + 0.90 * v * v * (3 - 2 * v)) + proj * 0.10 * torus((v - 0.04) / 0.32);
  p *= 0.93 + 0.07 * cos(u / hw * TAU);
  return p * ss(0, 0.015, hw - a + 0.003);
}
// balcony front: slab, balusters, rail. ax = distance from centre (0 for an endless strip), u = baluster coordinate
function balconyZ(ax, u, t, hw, proj) {
  if (t < 0 || t > 0.86 || ax > hw) return -9;
  let z;
  if (t < 0.13) z = proj * (0.50 + 0.50 * cyma(t / 0.09)) * (t > 0.09 ? 1 : 1);
  else if (t > 0.72) z = t < 0.82 ? proj * 0.90 + 0.06 * torus((t - 0.72) / 0.10) : proj * 0.93;
  else {
    const v = (t - 0.13) / 0.59;
    if (ax > hw - 0.14) { z = proj * 0.96; const lz = abs(hw - 0.07 - ax) / 0.045 + abs(v - 0.5) / 0.36; if (lz < 1) z -= 0.02 * (1 - lz * lz); }
    else {
      const L = 0.17, q = (u / L - floor(u / L) - 0.5) * L;
      const e1 = (v - 0.30) / 0.2, e2 = (v - 0.93) / 0.06, e3 = (v - 0.04) / 0.05;
      const rr = L * (0.13 + 0.27 * exp(-e1 * e1) + 0.11 * exp(-e2 * e2) + 0.13 * exp(-e3 * e3));
      z = abs(q) < rr ? proj * 0.60 + sqrt(rr * rr - q * q) : proj * 0.25;
      if (M < 0.5) M = 0.5;
    }
  }
  return z * ss(0, 0.012, hw - ax + 0.003);
}
function ringZ(dx, dy, R) {
  const rb = len(dx, dy - R) / 0.075; let z = rb < 1 ? 0.07 * sqrt(1 - rb * rb) + 0.02 : 0;
  const q = (len(dx, dy) - R) / 0.024; if (q * q < 1) z = max(z, 0.035 + 0.024 * sqrt(1 - q * q));
  return z;
}

// ───────────────────────── abstract figures from smooth blobs: [cx, cy, rx, ry, rz] in units of figure height
const FIG_STAND = new Float64Array([
  0, .48, .21, .46, .025, 0, .90, .058, .07, .07, 0, .955, .07, .05, .055, 0, .82, .04, .05, .05, 0, .70, .15, .13, .08,
  0, .56, .12, .14, .075, -.16, .62, .045, .17, .055, .16, .62, .045, .17, .055, -.10, .50, .09, .04, .07, .10, .50, .09, .04, .07,
  0, .50, .055, .06, .09, 0, .27, .135, .30, .07, 0, .07, .16, .06, .06, -.07, .02, .05, .025, .05, .07, .02, .05, .025, .05]);
const FIG_SEAT = new Float64Array([
  0, .60, .24, .33, .03, 0, .90, .06, .072, .075, 0, .96, .072, .05, .06, 0, .81, .04, .05, .05, 0, .66, .14, .16, .085,
  -.15, .75, .06, .055, .07, .15, .75, .06, .055, .07, -.19, .60, .045, .15, .06, .19, .60, .045, .15, .06,
  -.17, .45, .05, .07, .10, .17, .45, .05, .07, .10, 0, .40, .27, .085, .14, -.19, .40, .085, .08, .15, .19, .40, .085, .08, .15,
  0, .20, .25, .20, .12, -.2, .2, .06, .19, .13, .2, .2, .06, .19, .13, -.19, .03, .07, .035, .14, .19, .03, .07, .035, .14]);
const FIG_VASE = new Float64Array([
  0, .05, .13, .05, .07, 0, .15, .05, .08, .05, 0, .42, .2, .26, .14, 0, .72, .07, .12, .07, 0, .85, .12, .035, .08,
  -.2, .62, .045, .12, .04, .2, .62, .045, .12, .04, 0, .96, .05, .08, .05]);
function figure(tbl, dx, y, y0, Hh) {
  const u = dx / Hh, v = (y - y0) / Hh; if (v < -0.02 || v > 1.1 || u > 0.45 || u < -0.45) return 0;
  let z = 0;
  for (let i = 0; i < tbl.length; i += 5) {
    const a = (u - tbl[i]) / tbl[i + 2], b = (v - tbl[i + 1]) / tbl[i + 3], q = 1 - a * a - b * b;
    if (q > 0) { const zz = tbl[i + 4] * sqrt(q); z = z > 0 ? smax(z, zz, 0.04) : zz; }
  }
  if (z > 0) { M = 1; if (v < 0.36 && tbl !== FIG_VASE) z *= 1 + 0.045 * cos(u * 90 + v * 6); }
  return z * Hh * (0.7 + 0.3 * WEAR);
}

// ───────────────────────── shared edge sections (what every piece of a kind shows at x = 0 and x = w)
function shellBay(dE, y) {
  if (dE > 0.2) return 0;
  let h = 0.085 * edge(dE - 0.145, 0.008) - 0.03 * edge(dE - 0.075, 0.006);
  const v = (y * 2 - floor(y * 2) - 0.5) * 0.5, lz = dE / 0.05 + abs(v) / 0.13;
  if (lz < 1) h += 0.042 * (1 - lz * lz);
  else { const rr = (dE * dE + (abs(v) - 0.25) * (abs(v) - 0.25)) / 0.0007; if (rr < 1) h += 0.028 * sqrt(1 - rr); }
  return max(h, 0.05 * torus((dE - 0.15) / 0.045));
}
const P_BASE = [1.70, 0, .22, .22, .12, 4, .22, .05, .14, 3, .22, .09, 1.84, 0, .09, .09, .12, 1, .09, .15, .08, 0, .15, .15];
function shellBase(dE, y) {
  let h = prof(y, P_BASE);
  const fy = y / 0.46 - floor(y / 0.46), dj = min(fy, 1 - fy) * 0.46;
  if (y < 3.78) h -= 0.045 * ss(0.035, 0, min(dj, abs(dE - 0.3)));
  return h;
}
const P_DIE = [.06, 0, .10, .10, .10, 4, .10, .04, .46, 3, .12, .36, .08, 0, .36, .36, .10, 1, .36, .44, .12, 0, .44, .44, .08, 5, .44, .30];
function die(dE, y) {
  let h = prof(y, P_DIE) * edge(dE - 0.13, 0.006);
  h -= 0.02 * edge(abs(dE - 0.075) - 0.014, 0.005) * ss(0.2, 0.26, y) * ss(0.70, 0.64, y);
  return h;
}
const P_POST = [.10, 0, .16, .16, .06, 4, .16, .03, .78, 0, .12, .12, .08, 1, .12, .20, .10, 0, .20, .20, .08, 5, .20, .10];
function capPost(dE, y) {
  if (y > 1.2) return NaN;
  let h = prof(y, P_POST);
  if (y > 0.24 && y < 0.86) { const lz = dE / 0.09 + abs(y - 0.55) / 0.27; h -= 0.022 * edge(max(dE - 0.11, abs(y - 0.55) - 0.25), 0.006); if (lz < 1) h += 0.03 * (1 - lz * lz); }
  return h;
}
export function edgeProfile(kind, y) {
  switch (kind) {
    case 'bay': return shellBay(0, y) * ss(0, 0.04, min(y, 5 - y));
    case 'base': return shellBase(0, y) * ss(0, 0.04, min(y, 4 - y));
    case 'band': return die(0, y);
    case 'cap': return capPost(0, y);
    default: return 0;
  }
}

// ───────────────────────── registry
const DIMS = { bay: [4, 5], base: [4, 4], band: [4, 1], cap: [4, 2], pier: [1, 5], plain: [4, 5] };
const PIECES = Object.create(null);
export const BAYS = {};
function def(name, kind, fn, o) {
  o = o || {};
  let seed = 7; for (let i = 0; i < name.length; i++) seed = (Math.imul(seed, 31) + name.charCodeAt(i)) | 0;
  const d = DIMS[kind];
  PIECES[name] = { name, kind, fn, w: d[0], h: d[1], seed: seed & 0xffff, ch: o.ch || 0.36 + 0.1 * hsh(seed, 1, 1), bl: o.bl || 0.8, chip: o.chip || 0.80, joint: o.joint === undefined ? 1 : o.joint, end: o.end || null };
  BAYS[name] = { w: d[0], h: d[1], kind, weight: o.weight === undefined ? 1 : o.weight, tags: o.tags || [] };
}

// frieze strip with border mouldings and a carved field
function pat(type, x, yy, hh) {
  switch (type) {
    case 0: return pVine(x, yy, hh * 1.3, hh * 0.5);
    case 1: return pGuilloche(x, yy, hh * 1.2, hh * 0.27);
    case 2: return pPetals(x, yy + hh * 0.5, hh * 0.45, hh);
    case 3: return pDiaper(x, yy, hh * 0.5);
    case 4: return pRosRow(x, yy, hh * 1.25, hh * 0.47);
    default: return max(pBeadReel(x, yy - hh * 0.3, hh * 0.5, hh * 0.14), pDentil(x, hh * 0.42, 0.55) * (yy < hh * 0.1 ? 1 : 0) * 0.9);
  }
}
function friezeZ(h, x, y, y0, y1, type, x0, x1) {
  if (y < y0 || y > y1 || x < x0 || x > x1) return h;
  const Hh = y1 - y0, v = (y - y0) / Hh, mb = min(0.24, 0.065 / Hh);
  let z;
  if (v < mb) z = 0.02 + 0.055 * torus(v / mb);
  else if (v > 1 - mb) z = 0.02 + 0.075 * ovolo((v - 1 + mb) / mb * 1.3);
  else { const hh = Hh * (1 - 2 * mb); z = -0.03 * ss(0, 0.012, min(v - mb, 1 - mb - v) * Hh) + car(pat(type, x - 2, (v - 0.5) * Hh, hh), 0.024); }
  return mix(h, z, ss(0, 0.012, min(x - x0, x1 - x)));
}
// lower "apron" zones under windows
function apronZ(h, x, y, y0, y1, type) {
  if (y < y0 || y > y1 || x < 0.22 || x > 3.78) return h;
  const dx = x - 2, yc = (y0 + y1) * 0.5, hy = (y1 - y0) * 0.5;
  if (type === 0) {             // framed diaper panel with a central roundel
    const d = sdBox(dx, y - yc, 1.7, hy - 0.02); h = panel(h, d, 0.08, 0.06, -0.04);
    if (d < -0.08) { const r = pRosette(dx, y - yc, hy * 0.86, 10); h += r > 0 ? car(r, 0.06) + 0.015 : car(max(pScroll(abs(dx) - 0.62, y - yc, hy * 0.8, 1), pScroll(abs(dx) - 1.28, y - yc, hy * 0.8, -1)), 0.032); }
  } else if (type === 1) {      // blind miniature arcade
    const L = 0.445, u = (dx / L - floor(dx / L) - 0.5) * L, a = L * 0.34, ys = y1 - 0.08 - a * 1.25;
    const d = sdOpen(1, u, y, a, y0 + 0.08, ys, 1.4);
    h = frameD(h, d, arcS(u, y, a, ys), 0.32, 1, 0);
    if (d < -0.02) { const r = len(u, y - (y0 + ys) * 0.5 - 0.02) / (a * 0.55); if (r < 1) h += car(sqrt(1 - r * r), 0.05); }
    else if (d > 0.09) { const r = len(abs(u) - L * 0.5, y - y1 + 0.13) / 0.06; if (r < 1) h += car(sqrt(1 - r * r), 0.025); }
  } else if (type === 2) {      // three square panels with rosettes
    const L = 1.19, u = (dx / L - floor(dx / L) - 0.5) * L, d = sdBox(u, y - yc, L * 0.5 - 0.05, hy - 0.04);
    h = panel(h, d, 0.08, 0.065, -0.045);
    if (d < -0.08) { const r = pRosette(u, y - yc, min(hy, L * 0.5) * 0.72, 8); h += r > 0 ? car(r, 0.04) : car(pScroll(abs(u) - L * 0.5 + 0.2, abs(y - yc) - hy + 0.2, 0.13, 1), 0.018); }
  } else {                      // petals over a guilloche band
    const v = (y - y0) / (y1 - y0);
    if (v > 0.52) h = 0.01 + car(pPetals(dx, y1 - y, 0.2, (y1 - y0) * 0.46), 0.035);
    else if (v > 0.45) h = 0.03 * torus((v - 0.45) / 0.07) + 0.01;
    else h = -0.012 + car(pGuilloche(dx, y - y0 - (y1 - y0) * 0.225, 0.42, (y1 - y0) * 0.11), 0.024);
  }
  return h;
}
function sillZ(h, ax, y, ys, hw, proj) {      // projecting sill: cavetto under, roll, weathered top
  proj *= 1.5; const t = y - ys; if (t < -0.14 || t > 0.03 || ax > hw) return h;
  const u = (t + 0.14) / 0.17, p = u < 0.45 ? proj * 0.25 + proj * 0.5 * cavetto(u / 0.45) : u < 0.8 ? proj * (0.75 + 0.25 * torus((u - 0.45) / 0.35) + 0.0) : proj * 0.8;
  return max(h, p * ss(0, 0.012, hw - ax + 0.003));
}

// ═════════════════════════ BAYS (w 4, h 5)
const P_PLINTH = [.16, 0, .07, .07, .06, 4, .07, .03, .06, 2, .07, .0];
const clampi = (v, a, b) => v < a ? a : v > b ? b : v;

def('bay_cusped_balcony', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.32, 4.94, 0, 0.19, 3.81);
  if (ax > 1.5 && y > 0.08 && y < 4.24) { const v = ax - 1.655; if (abs(v) < 0.115) h = -0.014 + car(pGuilloche(y, v, 0.24, 0.05), 0.022); }
  const db = sdBox(dx, y - 2.74, 1.44, 1.50);
  if (db < 0.006) {
    h = panel(h, db, 0.10, 0.08, -0.05);
    if (db < -0.10) { const r1 = y > 3 ? pRosette(ax - 1.02, y - 3.78, 0.30, 8) : 0; h += r1 > 0 ? car(r1, 0.04) : car(pDiaper(dx, y, 0.17), 0.012); }
  }
  const d = sdOpen(3, dx, y, 0.82, 1.3, 3.0, 0);
  h = frameD(h, d, arcS(dx, y, 0.82, 3.0), 1, 0, 1);
  const c = column(ax - 1.2, y, 1.3, 3.02, 0.085, 1); if (c > -1) h = max(h, c);
  if (y < 1.34 && ax < 1.56) {
    if (y < 0.46) {
      const v = (y - 0.06) / 0.40; let cb = corbel(ax - 0.45, v, 0.1, 0.36); if (cb < -1) cb = corbel(ax - 1.3, v, 0.1, 0.36);
      if (cb > -1) h = max(h, cb); else if (v > 0 && ax < 1.5) h = 0.015 + car(pDiaper(dx, y, 0.15), 0.012);
    } else { const b = balconyZ(ax, dx, y - 0.46, 1.52, 0.40); if (b > -1) h = max(h, b); }
  }
  return h;
}, { weight: 1.2, tags: ['window', 'balcony', 'open'] });

def('bay_paired_lancets', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.56, 4.94, 5, 0.19, 3.81);
  h = apronZ(h, x, y, 0.08, 0.90, 0);
  if (y > 0.92 && y < 1.01) h = 0.045 * pDentil(dx, 0.11, 0.55);
  const dO = sdOpen(1, dx, y, 1.28, 1.15, 2.7, 1.25);
  if (dO > 0.28 && y > 1.2 && y < 4.52) {
    const r = pRosette(ax - 1.46, y - 4.14, 0.25, 6);
    h = r > 0 ? car(r, 0.04) : -0.012 * ss(1.2, 1.26, y) + car(pDiaper(dx, y, 0.2), 0.010);
  }
  h = frameD(h, dO, arcS(dx, y, 1.28, 2.7), 1, 2, 0);
  if (dO < -0.04) h += car(pTrellis(dx, y - 0.05, 0.16), 0.016);
  const ux = ax - 0.56, d = sdOpen(1, ux, y, 0.40, 1.15, 2.5, 1.6);
  const qy = abs(y - 3.52), dq = min(len(ax - 0.16, qy) - 0.15, len(ax, qy - 0.16) - 0.15);
  const dd = min(d, dq);
  if (dd < 0.15) h = frameD(h, dd, d < dq ? arcS(ux, y, 0.4, 2.5) : atan2(dx, y - 3.52) * 0.3, 0.5, 0, 0);
  let c = column(dx, y, 1.15, 2.52, 0.065, 2); if (c > -1) h = max(h, c - 0.04);
  c = column(ax - 1.12, y, 1.15, 2.52, 0.06, 0); if (c > -1) h = max(h, c - 0.05);
  c = column(ax - 1.62, y, 1.15, 2.72, 0.075, 1); if (c > -1) h = max(h, c);
  h = sillZ(h, ax, y, 1.15, 1.74, 0.14);
  return h;
}, { weight: 1.2, tags: ['window', 'open'] });

def('bay_triple_loggia', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.14, 4.94, 2, 0.19, 3.81);
  if (y > 3.92 && y < 4.14) return 0.02 + 0.06 * torus((y - 3.92) / 0.13) + car(pBeadReel(dx, y - 4.09, 0.09, 0.028), 0.02);
  if (y < 0.34) return y > 0.06 ? prof(y - 0.06, P_PLINTH) + (y < 0.22 ? car(pDiaper(dx, y - 0.14, 0.16), 0.008) : 0) : 0;
  if (y > 2.75 && y < 3.92) {
    h = -0.02;
    let r = pRosette(ax - 0.55, y - 3.50, 0.25, 8); if (r <= 0) r = pRosette(ax - 1.64, y - 3.56, 0.15, 6);
    h += r > 0 ? car(r, 0.045) : car(pScale(dx, y, 0.17), 0.016);
  }
  const u = dx - 1.1 * clampi(Math.round(dx / 1.1), -1, 1);
  const d = sdOpen(0, u, y, 0.44, 0.34, 2.85, 0);
  h = frameD(h, d, arcS(u, y, 0.44, 2.85), 0.6, 0, 3);
  if (d < 0 && y < 0.99) {
    if (y > 0.87) h = max(h, -0.02 + 0.05 * torus((y - 0.87) / 0.12));
    else { const L = 0.147, q = (u / L - floor(u / L) - 0.5) * L, v = (y - 0.34) / 0.53, e1 = (v - 0.3) / 0.2, e2 = (v - 0.95) / 0.07, e3 = (v - 0.03) / 0.06, rr = L * (0.13 + 0.27 * exp(-e1 * e1) + 0.15 * exp(-e2 * e2) + 0.15 * exp(-e3 * e3)); if (abs(q) < rr) h = max(h, -0.07 + sqrt(rr * rr - q * q)); }
  }
  let c = column(ax - 0.55, y, 0.34, 2.9, 0.095, 0); if (c < -1) c = column(ax - 1.65, y, 0.34, 2.9, 0.095, 0);
  if (c > -1) h = max(h, c - 0.02);
  return h;
}, { weight: 1.0, tags: ['arcade', 'open'] });

def('bay_niche_standing', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.46, 4.94, 1, 0.19, 3.81);
  h = apronZ(h, x, y, 0.08, 0.84, 2);
  const ds = sdBox(ax - 1.5, y - 2.66, 0.27, 1.66);
  if (ds < 0.006) { h = panel(h, ds, 0.05, 0.03, -0.03); if (ds < -0.05) h += car(pVine(y, ax - 1.5, 0.44, 0.21), 0.026); }
  const d = sdOpen(2, dx, y, 0.62, 1.0, 2.9, 1.0);
  if (y > 2.95 && d > 0.27 && d < 0.40) h = max(h, 0.015 + 0.065 * torus((d - 0.27) / 0.13));
  h = frameD(h, d, arcS(dx, y, 0.62, 2.9), 1, 1, 2);
  if (d < 0) {
    if (y < 1.32 && ax < 0.44) h = max(h, -0.20 - 0.05 * ss(1.20, 1.10, y) + 0.03 * torus((y - 1.22) / 0.10));
    const f = figure(FIG_STAND, dx, y, 1.32, 1.95); if (f > 0) h = max(h, nb(1) + f * 2.0);
  }
  const fr = 1 - (dx * dx) / 0.0081 - (y - 4.31) * (y - 4.31) / 0.0144; if (fr > 0) h = max(h, 0.10 * sqrt(fr));
  const c = column(ax - 0.99, y, 0.9, 2.97, 0.085, 2); if (c > -1) h = max(h, c);
  h = sillZ(h, ax, y, 1.0, 1.16, 0.12);
  return h;
}, { weight: 0.9, tags: ['niche', 'figure', 'closed'] });

const P_ENT = [.07, 4, .02, .04, .12, 0, .05, .05, .07, 1, .05, .12, .08, 0, .12, .12, .06, 5, .12, .06];
def('bay_niche_seated', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.30, 4.94, 4, 0.19, 3.81);
  h = apronZ(h, x, y, 0.08, 0.92, 1);
  if (y > 3.84 && y < 4.24 && ax < 1.76) { h = prof(y - 3.84, P_ENT); if (y > 3.92 && y < 4.02) h += car(pBeadReel(dx, y - 3.97, 0.1, 0.03), 0.02); return h; }
  const d = sdOpen(3, dx, y, 0.92, 1.1, 2.55, 0);
  if (y > 2.4 && y < 3.84 && ax < 1.3 && d > 0.27) { const s = pScroll(ax - 1.0, y - 3.44, 0.30, 1); h = -0.02 + (s > 0 ? car(s, 0.035) : car(pDiaper(dx, y, 0.12), 0.01)); }
  h = frameD(h, d, arcS(dx, y, 0.92, 2.55), 1, 1, 0);
  if (d < 0) {
    if (y < 1.86 && ax < 0.62) h = max(h, -0.34 + 0.03 * torus((y - 1.74) / 0.12) - 0.02 * ss(1.3, 1.24, y) + (y < 1.7 ? car(pDiaper(dx, y, 0.15), 0.012) : 0));
    const f = figure(FIG_SEAT, dx, y, 1.24, 2.0); if (f > 0) h = max(h, nb(1) + f * 1.6);
  }
  const p = pilaster(ax - 1.5, y, 0.96, 3.84, 0.15, 0.07, 3); if (p > -1) h = max(h, p);
  h = sillZ(h, ax, y, 1.1, 1.32, 0.12);
  return h;
}, { weight: 0.8, tags: ['niche', 'figure', 'closed'] });

def('bay_jali_ogee', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.36, 4.94, 2, 0.19, 3.81);
  h = apronZ(h, x, y, 0.08, 0.84, 3);
  if (ax > 1.5 && y > 0.9 && y < 4.3) { const L = 0.42, v = (y / L - floor(y / L) - 0.5) * L, r = pRosette(ax - 1.655, v, 0.11, 6); h = r > 0 ? car(r, 0.03) : 0; }
  const db = sdBox(dx, y - 2.63, 1.44, 1.63);
  if (db < 0.006) {
    h = panel(h, db, 0.10, 0.08, -0.05);
    if (db < -0.10) { const s = y > 2.9 ? pScroll(ax - 0.98, y - 3.80, 0.36, 1) : 0; h += s > 0 ? car(s, 0.04) : car(pDiaper(dx, y, 0.14), 0.011); }
  }
  const d = sdOpen(2, dx, y, 0.98, 1.02, 2.75, 1.2);
  h = frameD(h, d, arcS(dx, y, 0.98, 2.75), 1, 2, 0);
  if (d < -0.03) {
    let sd = pLattice(dx, y - 1.0, 0.25, 0, 0.024);
    sd = max(sd, 0.075 + d); sd = max(sd, 0.035 - abs(y - 2.75)); sd = max(sd, 0.03 - ax);
    h = latticeZ(sd, -0.15); if (sd > 0) M = 1;
  }
  const c = column(ax - 1.22, y, 1.02, 2.80, 0.08, 3); if (c > -1) h = max(h, c);
  h = sillZ(h, ax, y, 1.02, 1.46, 0.14);
  return h;
}, { weight: 1.0, tags: ['window', 'screen', 'closed'] });

def('bay_relief_panel', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.42, 4.94, 5, 0.19, 3.81);
  h = friezeZ(h, x, y, 0.08, 0.62, 1, 0.19, 3.81);
  const yy = y - 2.52, ay = abs(yy), d = sdBox(dx, yy, 1.64, 1.74);
  if (d < 0.006) {
    h = panel(h, d, 0.13, 0.06, -0.04);
    if (d < -0.13) {
      if (d > -0.20) h += car(pBeadReel((ax - 1.64 > ay - 1.74) ? y : x, -d - 0.165, 0.11, 0.03), 0.022);
      else {
        const r = len(dx, yy);
        if (r < 0.72) {
          h += 0.03 * sqrt(1 - r * r / 0.5184);
          if (r < 0.57) h += car(pRosette(dx, yy, 0.57, 12), 0.07);
          else { const q = (r - 0.645) / 0.065; if (q * q < 1) h += car(sqrt(1 - q * q) * (0.6 + 0.4 * sin(atan2(yy, dx) * 40 + q * 2)), 0.04); }
        } else {
          let z = r < 1.04 ? pPetals(atan2(yy, dx) * 0.86, r - 0.72, 0.3377, 0.32) * 1.1 : 0;
          if (z <= 0) z = pScroll(ax - 1.05, ay - 1.16, 0.44, 1);
          if (z <= 0) z = pRosette(ax, ay - 1.36, 0.19, 8);
          if (z <= 0) z = pRosette(ax - 1.27, ay, 0.19, 8);
          if (z <= 0) z = pScroll(ax - 0.46, ay - 1.34, 0.19, -1);
          if (z <= 0) z = pScroll(ax - 1.26, ay - 0.50, 0.19, -1);
          if (z <= 0) { const lx = (ax - 0.80) * 0.75 - (ay - 0.86) * 0.66, ly = (ax - 0.80) * 0.66 + (ay - 0.86) * 0.75, q = 1 - lx * lx / 0.004 - ly * ly / 0.012; if (q > 0) z = 0.8 * sqrt(q); }
          h += z > 0 ? car(z, 0.04) : car(pDiaper(dx, yy, 0.11), 0.009);
        }
      }
    }
  }
  return h;
}, { weight: 0.8, tags: ['panel', 'closed'] });

def('bay_portal', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  if (y > 4.70 && y < 4.94) return 0.015 + 0.045 * torus((y - 4.70) / 0.12) + (y > 4.83 ? car(pBeadReel(dx, y - 4.88, 0.09, 0.03), 0.022) : 0);
  if (ax > 1.38 && y > 0.15 && y < 4.65) {
    const L = 0.9, v = ((y - 0.15) / L - floor((y - 0.15) / L) - 0.5) * L, dp = sdBox(ax - 1.59, v, 0.17, 0.39);
    h = panel(h, dp, 0.045, 0.03, -0.03);
    if (dp < -0.045) { const r = pRosette(ax - 1.59, v, 0.12, 6); h += r > 0 ? car(r, 0.035) : car(pScroll(ax - 1.59, abs(v) - 0.24, 0.08, 1), 0.02); }
    return h;
  }
  if (y < 0.28) { if (y > 0.06) h = y < 0.17 ? 0.26 * ss(0, 0.012, 1.36 - ax) : 0.15 * ss(0, 0.012, 1.3 - ax); return h * (1 - 0.15 * ss(0.03, 0, min(abs(y - 0.17), abs(y - 0.28)))); }
  if (y < 3.0) {
    if (ax < 1.14) {
      const dD = sdBox(dx, y - 1.64, 0.62, 1.36);
      if (dD < 0) h = -0.18 - 1.1 * ss(0, 0.1, -dD);
      else {
        const k = clampi(floor((ax - 0.63) / 0.17), 0, 2); h = -0.18 + 0.09 * k;
        const c = column(ax - (0.715 + 0.17 * k), y, 0.28, 3.0, 0.07, (k & 1) + 1); if (c > -1) h = max(h, h + c);
      }
    } else { h = 0.05 * ss(0, 0.012, 1.36 - ax); const p = pilaster(ax - 1.25, y, 0.28, 3.0, 0.085, 0.045, 1); if (p > -1) h += p; }
    return h;
  }
  if (y < 3.38) {
    if (ax > 1.36) return 0;
    const v = (y - 3.0) / 0.38;
    return 0.09 + (v < 0.16 ? 0.03 * torus(v / 0.16) : v > 0.84 ? 0.04 * ovolo((v - 0.84) / 0.16) : car(pVine(dx, y - 3.19, 0.34, 0.12), 0.026) - 0.012);
  }
  const dT = sdOpen(0, dx, y, 0.98, 3.4, 3.4, 0);
  if (dT > 0.24 && ax < 1.36) { const r = pRosette(ax - 1.13, y - 4.42, 0.17, 6); h = -0.02 + (r > 0 ? car(r, 0.035) : car(pDiaper(dx, y, 0.12), 0.01)); }
  h = frameD(h, dT, arcS(dx, y, 0.98, 3.4), 0.9, 2, 1);
  if (dT < -0.03) { const r = pRosette(dx, y - 3.42, 0.52, 10); h += r > 0 ? car(r, 0.06) : car(pScroll(ax - 0.70, y - 3.60, 0.19, 1), 0.03); }
  return h;
}, { weight: 0.6, tags: ['portal', 'open'] });

def('bay_rose', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.48, 4.94, 1, 0.19, 3.81);
  h = apronZ(h, x, y, 0.10, 1.42, 1);
  const yy = y - 2.95, db = sdBox(dx, yy, 1.42, 1.42);
  if (ax > 1.5 && y > 1.5 && y < 4.4) { const v = ax - 1.655; if (abs(v) < 0.11) h = -0.014 + car(pBeadReel(y, v, 0.16, 0.06), 0.03); }
  if (db < 0.006) {
    h = panel(h, db, 0.10, 0.08, -0.05);
    if (db < -0.10) { const r = pRosette(ax - 1.08, abs(yy) - 1.08, 0.27, 8); h += r > 0 ? car(r, 0.04) : car(pDiaper(dx, yy, 0.13), 0.011); }
  }
  const R = 0.92, r = len(dx, yy), d = r - R;
  if (d < 0.3) {
    const a = atan2(yy, dx);
    h = frameD(h, d, a * R, 1, 2, 1);
    if (d < -0.03) {
      if (r < 0.22 * R) h = -0.19 + car(pRosette(dx, yy, 0.22 * R, 10), 0.07);
      else {
        const w = TAU / 10, af = (a / w - floor(a / w) - 0.5) * w, ds = r * sin(w * 0.5 - abs(af));
        const h1 = max(max(0.028 - ds, 0.27 * R - r), r - 0.64 * R);
        const lb = len(r * cos(af) - 0.68 * R, r * sin(af)) - (0.68 * R * 0.309 - 0.032);
        const sd = min(h1, lb);
        h = latticeZ(sd, -0.20); if (sd > 0) M = 1;
      }
    }
  }
  return h;
}, { weight: 0.7, tags: ['window', 'rose', 'open'] });

def('bay_oriel', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.56, 4.94, 5, 0.19, 3.81);
  if (ax > 1.1) {
    const u = ax - 1.47, d = sdOpen(1, u, y, 0.19, 0.5, 3.5, 1.5);
    h = frameD(h, d, arcS(u, y, 0.19, 3.5), 0.42, 1, 0);
    if (d < -0.02) { const L = 0.5, v = ((y - 0.5) / L - floor((y - 0.5) / L) - 0.5) * L, r = pRosette(u, v, 0.14, 6); if (r > 0) h += car(r, 0.04); }
    else if (d > 0.13 && y > 0.1 && y < 4.5) h += car(pDiaper(dx, y, 0.14), 0.009);
    return h;
  }
  let z = -9;
  if (y >= 1.25 && y < 3.85) {
    if (ax < 1.0) {
      const P = 0.44 * (1 - 0.66 * ss(0.36, 1.02, ax));
      z = P;
      if (y < 1.42) z = P + 0.05 * torus((y - 1.25) / 0.17) + 0.02;
      else if (y > 3.62) { z = P + prof(y - 3.62, P_ENT) * 0.7; if (y < 3.72) z += 0.025 * pDentil(dx, 0.1, 0.5); }
      else if (y < 1.9) { const dp = sdBox(abs(ax - 0.36) - 0.36 < 0 ? ax - 0.0 : ax - 0.72, y - 1.66, ax < 0.36 ? 0.30 : 0.16, 0.18); z = P + panel(0, dp, 0.035, 0.02, -0.02) + (dp < -0.035 ? car(pDiaper(dx, y, 0.1), 0.01) : 0); }
      else {
        let d, s, sc;
        if (ax < 0.42) { d = sdOpen(2, dx, y, 0.25, 1.98, 2.85, 0.45); s = arcS(dx, y, 0.25, 2.85); sc = 0.45; }
        else { d = sdOpen(2, ax - 0.71, y, 0.13, 1.98, 2.85, 0.35); s = arcS(ax - 0.71, y, 0.13, 2.85); sc = 0.36; }
        z = P + frameD(0, d, s, sc, 0, 0);
        if (d > sc * 0.275 && y > 3.0) z += car(pDiaper(dx, y, 0.1), 0.01) - 0.008;
      }
      z *= ss(0, 0.012, 1.0 - ax + 0.004);
    }
  } else if (y >= 0.3 && y < 1.25) {
    const t = (y - 0.3) / 0.95, hw = 0.16 + 0.86 * ovolo(t);
    if (ax < hw) { const k = t * 5, f = k - floor(k); z = 0.44 * (1 - 0.66 * ss(0.36, 1.02, ax / hw)) * (0.2 + 0.8 * sqrt(t)) + 0.03 * torus(f) + car(f > 0.2 && f < 0.8 ? 0.6 * abs(cos(ax / hw * 9)) : 0, 0.014); z *= ss(0, 0.015, hw - ax + 0.004); }
  } else if (y >= 3.85 && y < 4.44) {
    const t = (y - 3.85) / 0.59, hw = 1.08 * (1 - t * t) * (1 - 0.32 * sin(PI * t)) + 0.03;
    if (ax < hw) { const q = ax / hw; z = (0.50 * (1 - 0.66 * ss(0.36, 1.02, q)) * (1 - 0.78 * t) + car(pScale(dx, y, 0.16), 0.02) * (1 - 0.6 * q)) + (t < 0.1 ? 0.03 * torus(t / 0.1) : 0); z *= ss(0, 0.015, hw - ax + 0.004); }
  }
  if (z > -1) h = max(h, z);
  let q = 1 - dx * dx / 0.0064 - (y - 4.47) * (y - 4.47) / 0.0081; if (q > 0) h = max(h, 0.12 * sqrt(q));
  q = 1 - dx * dx / 0.0121 - (y - 0.24) * (y - 0.24) / 0.0144; if (q > 0) h = max(h, 0.11 * sqrt(q));
  return h;
}, { weight: 0.7, tags: ['window', 'oriel', 'open'] });

def('bay_damaged', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx), s = SEED; let h = 0;
  h = friezeZ(h, x, y, 4.40, 4.94, 5, 0.19, 3.81);
  h = apronZ(h, x, y, 0.08, 0.92, 0);
  const db = sdBox(dx, y - 2.66, 1.44, 1.56);
  if (db < 0.006) { h = panel(h, db, 0.10, 0.08, -0.05); if (db < -0.10) { const r1 = y > 3 ? pRosette(ax - 1.05, y - 3.82, 0.27, 8) : 0; h += r1 > 0 ? car(r1, 0.04) : car(pDiaper(dx, y, 0.17), 0.011); } }
  const d = sdOpen(0, dx, y, 0.72, 1.2, 2.9, 0);
  h = frameD(h, d, arcS(dx, y, 0.72, 2.9), 1, 0, 0);
  const stump = dx > 0 && y > 1.78 + 0.12 * vn(x * 23, 1.5, s) && y < 2.66;
  if (!stump) { const c = column(ax - 1.1, y, 1.2, 2.92, 0.085, 1); if (c > -1) h = max(h, c); }
  h = sillZ(h, ax, y, 1.2, 1.36, 0.13);
  // missing and slipped blocks, quantised to the coursing, densest toward the upper right
  ashlar(x, y, 0.42, 0.86, s + 50);
  const g = ss(1.5, 0.15, len(x - 3.05, (y - 3.75) * 0.8)) * 0.75 + ss(0.9, 0.1, len(x - 1.0, y - 1.5)) * 0.5 + BHASH * 0.5;
  if (g > 0.92 && h > -0.9) { h = -0.30 - 0.9 * ss(0.0, 0.07, BD); }
  else if (g > 0.66 && h > -0.5) { h = -0.26 + 0.10 * vn(x * 9, y * 9, s + 51) + 0.05 * vn(x * 27, y * 27, s + 52) - 0.05 * BHASH; M = 0; JOINT = 0; }
  else if (g > 0.56) h += 0.035 * ss(0, 0.012, BD);
  if (y > 0.95) {
    const cxk = 2.86 + 0.22 * sin(y * 1.3) + (vn(y * 2.5, 3.1, s) - 0.5) * 0.5 + (vn(y * 12, 7.7, s) - 0.5) * 0.07;
    h -= 0.10 * ss((0.012 + 0.03 * vn(y * 4, 1.2, s)) * 2, 0, abs(x - cxk)) * ss(0.95, 1.5, y);
  }
  return h;
}, { weight: 0.5, chip: 0.70, tags: ['window', 'ruin', 'open'] });

def('bay_gallery', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2; let h = 0;
  h = friezeZ(h, x, y, 4.28, 4.94, 4, 0.19, 3.81);
  if (y < 0.34) return y > 0.06 ? prof(y - 0.06, P_PLINTH) : 0;
  if (y > 2.42 && y < 2.64) return 0.02 + 0.06 * torus((y - 2.42) / 0.13) + car(pBeadReel(dx, y - 2.6, 0.09, 0.028), 0.02);
  const k = clampi(floor((x - 0.2) / 0.9), 0, 3), u = x - (0.65 + 0.9 * k), au = abs(u);
  if (y < 2.42) {
    const d = sdOpen(3, u, y, 0.31, 0.62, 1.72, 0);
    if (d > 0.12) { const r = pRosette(au - 0.45, y - 2.18, 0.14, 6); h = r > 0 ? car(r, 0.035) : (y > 1.75 ? car(pDiaper(dx, y, 0.11), 0.01) - 0.012 : 0); }
    h = frameD(h, d, arcS(u, y, 0.31, 1.72), 0.45, 1, 0);
    if (d < 0) { const f = (k & 1) ? figure(FIG_VASE, u, y, 0.66, 1.12) * 1.25 : figure(FIG_STAND, u, y, 0.64, 1.24) * 1.5; if (f > 0) h = max(h, nb(0.45) + f * 1.25); }
    const c = column(au - 0.45, y, 0.40, 1.76, 0.052, 2); if (c > -1) h = max(h, c);
    return h;
  }
  if (y < 4.28) {
    const d = sdOpen(1, u, y, 0.27, 2.95, 3.6, 1.5);
    if (d > 0.12 && y > 3.6) h = -0.012 + car(pTrellis(dx, y, 0.13), 0.014);
    h = frameD(h, d, arcS(u, y, 0.27, 3.6), 0.45, 2, 0);
    if (d < -0.02) { let sd = pLattice(u, y - 2.95, 0.15, 1, 0.021); sd = max(sd, 0.045 + d); h = latticeZ(sd, -0.09); if (sd > 0) M = 1; }
    const p = pilaster(au - 0.45, y, 2.66, 4.26, 0.07, 0.04, 1); if (p > -1) h = max(h, p);
    h = sillZ(h, au, y, 2.95, 0.37, 0.08);
  }
  return h;
}, { weight: 0.9, tags: ['niche', 'figure', 'screen', 'closed'] });

def('bay_tracery_quad', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2, ax = abs(dx); let h = 0;
  h = friezeZ(h, x, y, 4.22, 4.94, 4, 0.19, 3.81);
  const db = sdBox(dx, y - 2.62, 1.72, 1.40);
  if (db > 0 && db < 0.08 && y > 1.2) h = 0.02 + car(torus(db / 0.08) * (0.65 + 0.35 * sin((x + y) * 80)), 0.05);
  if (db <= 0 && y > 0.4) {
    const k = clampi(floor(dx / 0.84), -2, 1), u = dx - (k + 0.5) * 0.84;
    const dL = sdOpen(2, u, y, 0.33, 0.5, 2.75, 0.6);
    const k2 = clampi(Math.round(dx / 0.84), -1, 1), uq = abs(dx - 0.84 * k2), vq = abs(y - 3.56), uc = abs(dx - 0.84 * clampi(Math.round(dx / 0.84), -2, 2));
    const dQ = min(len(uq - 0.135, vq) - 0.14, len(uq, vq - 0.135) - 0.14);
    const dd = min(dL, dQ);
    h = -0.05 + (dd > 0.11 ? car(pDiaper(dx, y, 0.09), 0.012) : 0);
    h = frameD(h, dd, dL < dQ ? arcS(u, y, 0.33, 2.75) : atan2(dx - 0.84 * k2, y - 3.56) * 0.28, 0.40, 0, 0);
    const c = column(uc, y, 1.26, 2.80, 0.062, 0); if (c > -1) h = max(h, c - 0.06);
  }
  if (y < 1.28) {
    if (y < 0.40) {
      const v = (y - 0.06) / 0.34; let cb = corbel(ax - 0.42, v, 0.09, 0.27); if (cb < -1) cb = corbel(ax - 1.26, v, 0.09, 0.27);
      if (cb > -1) h = max(h, cb); else if (v > 0) h = 0.012 + car(pDiaper(dx, y, 0.13), 0.011);
    } else { const b = balconyZ(ax, dx, y - 0.40, 1.80, 0.30); if (b > -1) h = max(h, b); }
  }
  return h;
}, { weight: 1.1, tags: ['window', 'balcony', 'open'] });

def('bay_registers', 'bay', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.19) return shellBay(dE, y);
  const dx = x - 2; let h = 0;
  if (y < 0.34) return y > 0.06 ? prof(y - 0.06, P_PLINTH) : 0;
  h = friezeZ(h, x, y, 1.70, 2.02, 1, 0.19, 3.81);
  h = friezeZ(h, x, y, 3.40, 3.74, 2, 0.19, 3.81);
  h = apronZ(h, x, y, 3.80, 4.92, 1);
  if (y > 0.38 && y < 1.68) {
    const d = sdBox(dx, y - 1.03, 1.76, 0.63); h = panel(h, d, 0.05, 0.03, -0.05);
    if (d < -0.05) {
      const L = 0.70, u = dx - L * clampi(Math.round(dx / L), -2, 2);
      const f = figure(FIG_STAND, u, y, 0.47, 1.08) * 1.45; if (f > 0) h = max(h, -0.05 + f);
      else { const c = column(abs(u) - L * 0.5, y, 0.45, 1.62, 0.035, 2); if (c > -1) h = max(h, -0.05 + c); else h += car(pDiaper(dx, y, 0.09), 0.008); }
    }
  } else if (y > 2.06 && y < 3.36) {
    const yy = y - 2.71, d = sdBox(dx, yy, 1.76, 0.63); h = panel(h, d, 0.05, 0.03, -0.04);
    if (d < -0.05) {
      const u = dx - 1.17 * clampi(Math.round(dx / 1.17), -1, 1), r = pRosette(u, yy, 0.50, 12);
      if (r > 0) h += car(r, 0.065) + 0.02; else { const s = pScroll(abs(u) - 0.585, abs(yy) - 0.36, 0.2, 1); h += s > 0 ? car(s, 0.03) : car(pDiaper(dx, yy, 0.09), 0.008); }
    }
  }
  return h;
}, { weight: 0.8, tags: ['panel', 'figure', 'closed'] });

// ═════════════════════════ BASES (w 4, h 4; water line at y ≈ 1)
function rusticWall(x, y, pb, ch, bl) {
  ashlar(x, y, ch, bl, SEED + 4);
  const e = ss(0, 0.07, BD);
  return pb - 0.05 * (1 - ss(0, 0.04, BD)) + e * (0.012 + 0.03 * (vn(x * 8, y * 8, SEED + 5) - 0.4) * (0.4 + BHASH) + 0.012 * (BHASH - 0.5));
}
def('base_watergate', 'base', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.30) return shellBase(dE, y);
  JOINT = 0.35;
  const dx = x - 2, ax = abs(dx), pb = prof(y, P_BASE), a = 1.12, ys = 2.15;
  const d = sdOpen(0, dx, y, a, -1, ys, 0);
  let h;
  if (d < 0) return min(pb, 0.12) - 0.04 - 1.4 * ss(0.03, 0.2, -d) + 0.05 * torus(-d / 0.06);
  const t = y - ys, w = PI / 11, ang = t > 0 ? atan2(dx, t) : 0, key = t > 0 && abs(ang) < w * 0.5;
  if (d < (key ? 0.56 : 0.42)) {
    let dj;
    if (t > 0) { const f = (ang / w + 0.5 - floor(ang / w + 0.5) - 0.5) * w; dj = (w * 0.5 - abs(f)) * (a + d); }
    else { const fy = y / 0.46 - floor(y / 0.46); dj = min(fy, 1 - fy) * 0.46; }
    const m = min(dj, min(d + 0.02, (key ? 0.56 : 0.42) - d));
    h = max(pb, 0.09) + 0.02 + 0.07 * ss(0, 0.05, m) + 0.02 * (vn(x * 9, y * 9, SEED + 6) - 0.5) * ss(0, 0.05, m);
    if (key) { h += 0.05 * ss(0, 0.05, m); const q = 1 - dx * dx / 0.012 - (t - a - 0.27) * (t - a - 0.27) / 0.03; if (q > 0) h += car(sqrt(q) * (0.7 + 0.3 * cos(dx * 90)), 0.06); }
    return h;
  }
  if (y > 3.30 && y < 3.72) { const v = (y - 3.30) / 0.42; return pb + (v < 0.15 ? 0.03 * torus(v / 0.15) : v > 0.85 ? 0.03 * torus((v - 0.85) / 0.15) : -0.01 + car(pGuilloche(dx, y - 3.51, 0.36, 0.085), 0.03)); }
  h = rusticWall(x, y, pb, 0.46, 0.9);
  const r = ringZ(ax - 1.48, y - 1.42, 0.10); if (r > 0) h = max(h, pb + r);
  return h;
}, { weight: 1, chip: 0.76, tags: ['gate', 'open'] });

def('base_rusticated', 'base', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.30) return shellBase(dE, y);
  JOINT = 0.35;
  const dx = x - 2, ax = abs(dx), pb = prof(y, P_BASE);
  if (y > 3.08 && y < 3.72) { const v = (y - 3.08) / 0.64; return pb + (v < 0.12 ? 0.035 * torus(v / 0.12) : v > 0.88 ? 0.035 * torus((v - 0.88) / 0.12) : -0.012 + car(pVine(dx, y - 3.40, 0.6, 0.22), 0.032)); }
  let h = rusticWall(x, y, pb, 0.46, 0.95);
  const d = sdOpen(0, dx, y, 0.30, 0.62, 1.22, 0);
  if (d < 0.2) {
    h = pb + frameD(0, d, arcS(dx, y, 0.3, 1.22), 0.7, 0, 3) + 0.03 * ss(0.2, 0.17, d);
    if (d < 0) { const q = (dx / 0.15 - floor(dx / 0.15) - 0.5) * 0.15; if (abs(q) < 0.022) h = max(h, pb - 0.12 + sqrt(0.000484 - q * q)); }
  }
  const r = ringZ(ax - 1.05, y - 1.52, 0.11); if (r > 0) h = max(h, pb + r);
  const dn = sdOpen(1, ax - 1.05, y, 0.2, 2.1, 2.55, 1.4);
  if (dn < 0.13) { h = pb + frameD(0, dn, arcS(ax - 1.05, y, 0.2, 2.55), 0.42, 1, 0); if (dn < 0) { const f = figure(FIG_VASE, ax - 1.05, y, 2.12, 0.62); if (f > 0) h = max(h, pb + nb(0.42) + f * 1.5); } }
  const rr = pRosette(dx, y - 2.5, 0.3, 10); if (rr > 0) h = pb + 0.03 + car(rr, 0.06);
  return h;
}, { weight: 1.3, chip: 0.76, tags: ['closed'] });

def('base_low_arcade', 'base', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.30) return shellBase(dE, y);
  JOINT = 0.5;
  const dx = x - 2, ax = abs(dx), pb = prof(y, P_BASE);
  let h = pb;
  if (y > 2.16 && y < 3.72) {
    const L = 0.85, u = (dx / L - floor(dx / L) - 0.5) * L, d = sdBox(u, y - 2.94, 0.36, 0.70);
    h = pb + panel(0, d, 0.07, 0.04, -0.035);
    if (d < -0.07) { const r = pRosette(u, y - 2.94, 0.27, 8); h += r > 0 ? car(r, 0.05) : car(max(pScroll(abs(u) - 0.17, abs(y - 2.94) - 0.46, 0.11, 1), 0), 0.03) + car(pDiaper(u, y, 0.085), 0.006); }
    return h;
  }
  const u = dx - 1.1 * clampi(Math.round(dx / 1.1), -1, 1);
  const d = sdOpen(0, u, y, 0.42, -1, 1.5, 0);
  if (d > 0.19 && y > 1.2) { const r = len(ax - 0.55, y - 1.86) / 0.1; h = 0.19 + (r < 1 ? car(sqrt(1 - r * r), 0.05) : 0); if (y > 1.98) h = max(pb, 0.09) + 0.04 * torus((y - 1.98) / 0.18); }
  h = frameD(h, d, arcS(u, y, 0.42, 1.5), 0.7, 0, 3) + (d < 0.19 ? 0.21 : 0) * ss(-0.12, -0.02, d);
  const c = column(ax - 0.55, y, 0.1, 1.52, 0.12, 3); if (c > -1) h = max(h, 0.10 + c);
  return h;
}, { weight: 1, chip: 0.76, tags: ['arcade', 'open'] });

def('base_steps_door', 'base', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.30) return shellBase(dE, y);
  JOINT = 0.35;
  const dx = x - 2, ax = abs(dx), pb = prof(y, P_BASE);
  if (y > 3.30 && y < 3.72) { const v = (y - 3.30) / 0.42; return pb + (v < 0.15 ? 0.03 * torus(v / 0.15) : v > 0.85 ? 0.03 * torus((v - 0.85) / 0.15) : -0.01 + car(pPetals(dx, y - 3.37, 0.16, 0.3), 0.03)); }
  let h = rusticWall(x, y, pb, 0.46, 0.9);
  const d = sdOpen(1, dx, y, 0.55, 0.95, 2.25, 1.4);
  if (d < 0.30) { h = pb + frameD(0, d, arcS(dx, y, 0.55, 2.25), 1, 0, 1) + 0.0; if (d < 0) h += 0.10 * ss(-0.02, -0.10, d) * 0; }
  if (y < 0.97 && y > 0.12) {
    const i = floor((0.97 - y) / 0.2), hw = 0.80 + 0.09 * i, p = min(0.6, 0.36 + 0.09 * i);
    if (ax < hw) { const f = (0.97 - y) / 0.2 - i; h = max(h, p * ss(0, 0.015, hw - ax + 0.004) * (1 - 0.06 * ss(0.12, 0, f)) - 0.02 * ss(0.9, 1, f)); }
  }
  const dw = sdBox(ax - 1.22, y - 2.62, 0.17, 0.23);
  if (dw < 0.10) { h = pb + 0.05 * ss(0.10, 0.07, dw) - 0.11 * ss(0.05, 0, dw); if (dw < 0) { const sd = max(pLattice(ax - 1.22, y - 2.62, 0.17, 2, 0.02), 0.03 + dw); h = pb + latticeZ(sd, -0.08); } }
  const r = ringZ(ax - 1.22, y - 1.48, 0.10); if (r > 0) h = max(h, pb + r);
  return h;
}, { weight: 0.8, chip: 0.76, tags: ['door', 'steps', 'open'] });

// ═════════════════════════ BANDS (w 4, h 1)
function band(fn) { return (x, y) => { const dE = min(x, 4 - x), dz = die(dE, y); if (dE < 0.124) return dz; return max(fn(x - 2, y, x), dz); }; }
const P_C1 = [.08, 0, .03, .03, .08, 4, .03, .03, .22, 0, .04, .04, .06, 2, .05, .10, .14, 0, .12, .12, .08, 1, .14, .24, .14, 0, .34, .34, .10, 3, .34, .42, .06, 0, .42, .42, .04, 5, .42, .36];
def('band_cornice_dentil', 'band', band((dx, y) => {
  let h = prof(y, P_C1);
  if (y > 0.17 && y < 0.37) h += car(pPetals(dx, y - 0.17, 0.11, 0.2), 0.022);
  else if (y > 0.44 && y < 0.58) h += 0.075 * pDentil(dx, 0.13, 0.55) * ss(0.44, 0.455, y) * ss(0.58, 0.565, y);
  else if (y > 0.58 && y < 0.66) { const u = (dx / 0.1 - floor(dx / 0.1) - 0.5) * 0.1, q = 1 - u * u / 0.0014 - (y - 0.625) * (y - 0.625) / 0.0012; if (q > 0) h += car(sqrt(q), 0.022); }
  else if (y > 0.67 && y < 0.79) h += car(pGuilloche(dx, y - 0.73, 0.15, 0.028), 0.014);
  return h;
}), { weight: 1.2, tags: ['cornice'] });

def('band_bracket_cornice', 'band', band((dx, y, x) => {
  const u = x - 0.5 * Math.round(x / 0.5);
  if (y > 0.68) return y < 0.90 ? 0.36 + 0.08 * ovolo((y - 0.68) / 0.10) + (y > 0.80 ? car(pBeadReel(dx, y - 0.85, 0.08, 0.03), 0.02) : 0) : mix(0.44, 0.34, (y - 0.90) / 0.10);
  if (y < 0.12) return 0.03 + 0.05 * torus(y / 0.12);
  const c = corbel(u, (y - 0.12) / 0.56, 0.085, 0.36); if (c > -1) return c + 0.02;
  const r = pRosette(abs(u) - 0.25, y - 0.42, 0.13, 8);
  return 0.03 + (r > 0 ? car(r, 0.04) : car(pDiaper(dx, y, 0.07), 0.006)) - 0.02 * ss(0.14, 0.17, y) * ss(0.66, 0.63, y);
}), { weight: 1.2, tags: ['cornice'] });

def('band_frieze_vine', 'band', band((dx, y) => {
  if (y < 0.10) return 0.03 + 0.05 * torus(y / 0.10);
  if (y > 0.80) return y < 0.87 ? 0.04 + car(pBeadReel(dx, y - 0.835, 0.09, 0.032), 0.028) : 0.05 + 0.09 * ovolo((y - 0.87) / 0.08) - 0.04 * ss(0.96, 1.0, y);
  return 0.025 - 0.015 * ss(0.10, 0.115, y) * ss(0.80, 0.785, y) + car(pVine(dx, y - 0.45, 0.62, 0.31), 0.04);
}), { weight: 1, tags: ['frieze'] });

def('band_balcony', 'band', band((dx, y) => {
  if (y < 0.10) return 0.04 + 0.11 * pDentil(dx, 0.25, 0.42) * (0.4 + 0.6 * y / 0.10);
  if (y > 0.955) return 0.30;
  return max(0.05, balconyZ(0, dx, (y - 0.10), 9, 0.34));
}), { weight: 0.8, tags: ['balcony'] });

def('band_string_guilloche', 'band', band((dx, y) => {
  if (y < 0.20) return 0.02 + 0.08 * cavetto(y / 0.20) + (y < 0.1 ? car(pDentil(dx, 0.07, 0.5), 0.012) : 0);
  if (y < 0.30) return 0.10 + 0.05 * torus((y - 0.20) / 0.10);
  if (y < 0.70) return 0.09 + car(pGuilloche(dx, y - 0.50, 0.44, 0.105), 0.035);
  if (y < 0.80) return 0.10 + 0.05 * torus((y - 0.70) / 0.10);
  return mix(0.10, 0.03, cyma((y - 0.80) / 0.20));
}), { weight: 1, tags: ['string'] });

def('band_petal_cornice', 'band', band((dx, y) => {
  if (y < 0.10) return 0.035 + car(pBeadReel(dx, y - 0.05, 0.1, 0.04), 0.03);
  if (y < 0.50) return 0.05 + 0.21 * cyma((y - 0.10) / 0.40) + car(pPetals(dx, y - 0.10, 0.2, 0.40), 0.045);
  if (y < 0.58) return 0.29;
  if (y < 0.72) return 0.28 + 0.07 * pDentil(dx, 0.14, 0.55) * ss(0.58, 0.595, y) * ss(0.72, 0.705, y);
  if (y < 0.90) return 0.30 + 0.12 * ovolo((y - 0.72) / 0.18);
  return mix(0.42, 0.34, (y - 0.90) / 0.10);
}), { weight: 1, tags: ['cornice'] });

def('band_corbel_arcade', 'band', band((dx, y, x) => {
  if (y > 0.66) return y < 0.74 ? 0.24 + 0.06 * torus((y - 0.66) / 0.08) : y < 0.92 ? 0.26 + 0.12 * ovolo((y - 0.74) / 0.12) : mix(0.38, 0.30, (y - 0.92) / 0.08);
  const u = x - 0.5 * Math.round(x / 0.5 - 0.5) - 0.25, au = abs(u);
  const d = sdOpen(0, u, y, 0.17, 0.22, 0.40, 0);
  if (y < 0.22) { const k = au - 0.25, t = y / 0.22; return abs(k) < 0.08 * (0.4 + 0.6 * t) ? 0.03 + 0.19 * t * sqrt(t) * ss(0, 0.02, 0.08 * (0.4 + 0.6 * t) - abs(k) + 0.004) : 0.02; }
  if (d < 0) { const r = len(u, y - 0.42) / 0.075; return 0.06 + 0.02 * ss(0, 0.05, -d) * -1 + (r < 1 ? car(sqrt(1 - r * r), 0.045) : 0); }
  return 0.22 - 0.03 * ss(0.035, 0.05, d) * ss(0.075, 0.06, d) * 0 + 0.025 * torus(d / 0.045);
}), { weight: 0.9, tags: ['cornice'] });

// ═════════════════════════ CAPS (w 4, h 2) — NaN above the silhouette
const P_CAPB = [.10, 0, .16, .16, .06, 4, .16, .03, .14, 2, .16, .06];
const P_RAIL = [.06, 1, .06, .14, .08, 0, .14, .14, .04, 5, .14, .08];
def('cap_parapet_pierced', 'cap', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.165) return capPost(dE, y);
  const dx = x - 2, ax = abs(dx);
  if (y < 0.30) return prof(y, P_CAPB);
  if (y > 1.20) {
    const r = len(dx, y - 1.50) / 0.13; if (r < 1) return 0.06 + 0.13 * sqrt(1 - r * r);
    const hw = 0.05 + 0.05 * torus((y - 1.2) / 0.1) + (y > 1.62 ? 0.03 * torus((y - 1.6) / 0.1) - 0.02 : 0);
    if (y < 1.74 && ax < hw) return 0.06 + sqrt(hw * hw - dx * dx);
    return NaN;
  }
  if (y > 1.02) return prof(y - 1.02, P_RAIL) + (y < 1.08 ? 0 : car(pBeadReel(dx, y - 1.12, 0.1, 0.035), 0.012));
  const L = 0.52, u = abs(((x - 0.18) / L - floor((x - 0.18) / L) - 0.5) * L), v = abs(y - 0.66);
  const dq = min(min(len(u - 0.10, v) - 0.10, len(u, v - 0.10) - 0.10), len(u - 0.26, v - 0.27) - 0.05);
  if (dq < 0) return NaN;
  M = 0.6;
  return 0.06 + 0.03 * torus(dq / 0.04) + 0.02 * edge(0.035 - min(y - 0.30, 1.02 - y), 0.006);
}, { weight: 1, tags: ['parapet'] });

function crenel(x, y) {
  const dx = x - 2;
  if (y < 0.30) return prof(y, P_CAPB);
  if (y < 0.80) {
    if (y > 0.70) return 0.05 + 0.06 * torus((y - 0.70) / 0.10);
    const r = pRosRow(dx, y - 0.50, 0.364, 0.15);
    return 0.05 - 0.015 * ss(0.33, 0.345, y) * ss(0.69, 0.675, y) + car(r, 0.03);
  }
  const L = 0.728, u = ((x - 0.18) / L - floor((x - 0.18) / L) - 0.5) * L;
  const d = sdOpen(2, u, y, 0.25, 0.7, 1.28, 0.5);
  if (d > 0) return NaN;
  let h = 0.05 + 0.035 * torus(-d / 0.06) - 0.02 * ss(0.06, 0.08, -d);
  const lz = abs(u) / 0.09 + abs(y - 1.16) / 0.2; if (lz < 1) h += car(1 - lz * lz, 0.035);
  return h;
}
def('cap_crenel', 'cap', (x, y) => { const dE = min(x, 4 - x); if (dE < 0.165) return capPost(dE, y); return crenel(x, y); }, { weight: 1.2, tags: ['parapet', 'crenel'] });

def('cap_kiosk', 'cap', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.165) return capPost(dE, y);
  const dx = x - 2, ax = abs(dx);
  let h = NaN;
  if (y < 0.30) h = prof(y, P_CAPB);
  else if (y < 1.0) {
    if (y > 0.88) h = 0.06 + 0.07 * torus((y - 0.88) / 0.12);
    else { const L = 0.6, u = ((ax - 0.92) / L - floor((ax - 0.92) / L) - 0.5) * L, d = sdBox(u, y - 0.59, 0.24, 0.23); h = 0.05 + panel(0, d, 0.05, 0.03, -0.025); if (d < -0.05) { const r = pRosette(u, y - 0.59, 0.15, 8); h += r > 0 ? car(r, 0.035) : 0; } }
  }
  if (ax < 0.96) {
    let z = -9;
    if (y < 1.26) {
      if (ax < 0.74 && y > 0.22) {
        if (y < 0.36) z = 0.26;
        else { const d = sdOpen(3, dx, y, 0.36, 0.36, 0.86, 0); z = 0.14 + frameD(0.03, d, arcS(dx, y, 0.36, 0.86), 0.5, 1, 0); if (d > 0.14) z += car(pDiaper(dx, y, 0.08), 0.01); if (d < 0) { const f = figure(FIG_VASE, dx, y, 0.37, 0.6); if (f > 0) z = max(z, 0.14 + nb(0.5) + f * 1.3); } }
        const c = column(ax - 0.60, y, 0.36, 1.26, 0.07, 1); if (c > -1) z = max(z, 0.16 + c);
        z *= ss(0, 0.012, 0.74 - ax + 0.004);
      }
    } else if (y < 1.38) { const t = (y - 1.26) / 0.12, hw = 0.94 - 0.14 * t; if (ax < hw) z = (0.44 - 0.12 * t) * ss(0, 0.02, hw - ax + 0.004) + 0.02 * pDentil(dx, 0.08, 0.5) * (t < 0.3 ? 1 : 0); }
    else if (y < 1.86) {
      const t = (y - 1.38) / 0.48, hw = t < 0.12 ? 0.52 : 0.60 * sqrt(1 - t * t) * (1 + 0.12 * sin(PI * t));
      if (ax < hw) { const q = ax / hw; z = 0.10 + 0.26 * sqrt(1 - q * q) * (1 - 0.3 * t) + (t < 0.12 ? 0.02 : car(pScale(dx, y, 0.13), 0.016) * (1 - 0.5 * q)); }
    } else { const r1 = 1 - dx * dx / 0.0036 - (y - 1.90) * (y - 1.90) / 0.0036, r2 = 1 - dx * dx / 0.001 - (y - 1.96) * (y - 1.96) / 0.0016; if (r1 > 0) z = 0.1 + 0.06 * sqrt(r1); else if (r2 > 0) z = 0.1 + 0.03 * sqrt(r2); }
    if (z > -1) h = h === h ? max(h, z) : z;
  }
  return h;
}, { weight: 0.6, tags: ['kiosk', 'dome'] });

def('cap_ruin_wall', 'cap', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.165) return capPost(dE, y);
  JOINT = 0; const s = SEED;
  if (y < 0.30) return prof(y, P_CAPB);
  ashlar(x, y - 0.30, 0.30, 0.62, s + 60);
  const T = 0.15 + 1.75 * vn(BCX * 0.85 + 3.3, 0.5, s + 61) * (0.55 + 0.45 * vn(BCX * 2.7, 9.1, s + 62));
  if (BY0 > T - 0.05 + BHASH * 0.2) return NaN;
  const top = BY0 + 0.30 > T - 0.3;
  let h = 0.05 + (BHASH - 0.5) * (top ? 0.07 : 0.02) - 0.02 * (1 - ss(0, 0.03, BD)) - 0.012 * (1 - ss(0, 0.07, BD));
  if (y > 0.86 && y < 1.02) h += 0.07 * torus((y - 0.86) / 0.16);
  return h;
}, { weight: 0.7, chip: 0.66, tags: ['ruin'] });

def('cap_ruin_crenel', 'cap', (x, y) => {
  const dE = min(x, 4 - x); if (dE < 0.165) return capPost(dE, y);
  const s = SEED; let h = crenel(x, y); if (h !== h) return NaN;
  if (y > 0.30) {
    ashlar(x, y - 0.30, 0.25, 0.5, s + 60);
    const T = 0.25 + 2.2 * vn(BCX * 0.8 + 1.7, 0.5, s + 61) - 1.3 * ss(0.8, 0.1, abs(BCX - 1.35));
    if (BY0 > T + BHASH * 0.15) return NaN;
    if (BY0 + 0.25 > T - 0.25) h += (BHASH - 0.5) * 0.05 - 0.015 * (1 - ss(0, 0.03, BD));
  }
  return h;
}, { weight: 0.7, chip: 0.66, tags: ['ruin', 'crenel'] });

// ═════════════════════════ PIERS (w 1, h 5; tile vertically, block section at both ends)
const pierEnd = x => 0.26 * edge(abs(x - 0.5) - 0.42, 0.01);
const P_PB = [.25, 0, .26, .26, .08, 4, .26, .04, .12, 3, .26, .17, .10, 0, .17, .17];
const P_PC = [.07, 4, .16, .05, .26, 3, .15, .30, .06, 1, .30, .34, .16, 0, .26, .26];
def('pier_cluster', 'pier', (x, y) => {
  const dx = x - 0.5, ax = abs(dx); let h = 0.06 * edge(ax - 0.45, 0.008);
  if (y < 0.55) { let z = prof(y, P_PB); if (y < 0.25) { const lz = abs(ax - 0.21) / 0.13 + abs(y - 0.125) / 0.085; if (lz < 1) z -= car(1 - lz * lz, 0.03); } return max(h, z * edge(ax - 0.42, 0.01)); }
  if (y > 4.45) { const t = y - 4.45; let z = prof(t, P_PC); if (t > 0.07 && t < 0.33) z += car(pPetals(dx, t - 0.07, 0.21, 0.27), 0.04); return max(h, z * edge(ax - 0.42, 0.01)); }
  const q = (y - 0.55) / 3.9, en = (1 - 0.10 * q * q + 0.02 * sin(PI * q)) * (1 + 0.16 * torus((y - 2.42) / 0.16));
  const r = 0.17 * en, r2 = 0.10 * en, u = ax - 0.30;
  if (abs(u) < r2) h = max(h, 0.05 + 0.3 * r2 + sqrt(r2 * r2 - u * u));
  if (ax < r) h = max(h, 0.06 + 0.3 * r + sqrt(r * r - dx * dx) - 0.012 * (0.5 + 0.5 * cos(dx / r * 9.5)));
  return h;
}, { weight: 1.2, end: pierEnd, tags: ['column'] });

def('pier_pilaster', 'pier', (x, y) => {
  const dx = x - 0.5, ax = abs(dx); let h = 0;
  if (y < 0.9) {
    const z = prof(y, P_PB) * 0 + (y < 0.14 ? 0.26 : y < 0.22 ? 0.22 + 0.04 * torus((y - 0.14) / 0.08) : y > 0.78 ? 0.22 + 0.04 * ovolo((y - 0.78) / 0.08) - 0.06 * ss(0.86, 0.9, y) : 0.21);
    h = z * edge(ax - 0.42, 0.01);
    if (y > 0.24 && y < 0.76) { const d = sdBox(dx, y - 0.5, 0.33, 0.22); h += panel(0, d, 0.04, 0.02, -0.025); if (d < -0.04) { const r = pRosette(dx, y - 0.5, 0.17, 8); h += r > 0 ? car(r, 0.04) : car(pScroll(ax - 0.25, y - 0.5, 0.07, 1), 0.02); } }
    return h;
  }
  if (y > 4.3) {
    const t = y - 4.3;
    if (t > 0.54) return 0.26 * edge(ax - 0.42, 0.01);
    if (t < 0.08) return (0.14 + 0.04 * torus(t / 0.08)) * edge(ax - 0.36, 0.01);
    const w = 0.34 + 0.08 * cyma((t - 0.08) / 0.4);
    h = (0.15 + 0.08 * cyma((t - 0.08) / 0.46)) * edge(ax - w, 0.01);
    const s = pScroll(ax - 0.24, t - 0.34, 0.17, 1);
    h += s > 0 ? car(s, 0.05) : car(pPetals(dx, t - 0.08, 0.16, 0.3), 0.03);
    return h;
  }
  h = 0.13 * ss(0, 0.02, 0.36 - ax);
  if (ax < 0.31) { const c = cos(dx / 0.31 * PI * 5), f = ss(0.02, 0.12, min(y - 0.9, 4.3 - y)); if (y < 2.1) h -= f * (c > 0 ? 0.008 * sqrt(c) : 0.02 * sqrt(-c)) * 0.9; else h -= f * (c > 0 ? 0.026 * sqrt(c) : 0); }
  return h;
}, { weight: 1, end: pierEnd, tags: ['pilaster'] });

def('pier_banded', 'pier', (x, y) => {
  const dx = x - 0.5, ax = abs(dx); let h = 0.05 * edge(ax - 0.45, 0.008);
  if (y < 0.30 || y > 4.74) return max(h, 0.26 * edge(ax - 0.42, 0.01));
  let r = 0.24, zone = 0, v = 0;
  if (y < 0.52) r = 0.25 + 0.07 * torus((y - 0.30) / 0.14) + 0.04 * torus((y - 0.42) / 0.10);
  else if (y > 4.40) { v = (y - 4.40) / 0.34; r = 0.22 + 0.16 * v * v; zone = 2; }
  else { const k = (y - 0.52) / 0.485, f = k - floor(k); if ((floor(k) & 1) === 1) { r = 0.24 + 0.022 * ss(0, 0.06, f) * ss(1, 0.94, f); zone = 3; v = (f - 0.5) * 0.485; } else zone = 1; }
  if (ax >= r) return h;
  const a = dx / r, sarc = Math.asin(a) * r;
  let z = 0.05 + 0.25 * r + r * sqrt(1 - a * a);
  if (zone === 1) z -= 0.014 * (0.5 + 0.5 * cos(a * 8 + y * 7));
  else if (zone === 3) z += (ss(0.06, 0.12, 0.2425 - abs(v))) * car(pRosRow(sarc, v, 0.25, 0.10), 0.022) * (1 - a * a);
  else if (zone === 2) z += car(pPetals(sarc, v * 0.34, 0.15, 0.34), 0.04);
  return max(h, z);
}, { weight: 0.8, end: pierEnd, tags: ['column'] });

// ═════════════════════════ PLAIN WALLS (w 4, h 5)
def('plain_ashlar', 'plain', (x, y) => {
  JOINT = 1.7; const dx = x - 2;
  ashlar(x, y, CH, BL, SEED);
  let h = 0.005 * ss(0, 0.05, BD) * BHASH + (BHASH > 0.78 ? 0.03 * (vn(x * 9, y * 9, SEED + 5) - 0.35) * ss(0, 0.07, BD) : 0);
  if (y < 0.72) h += 0.05 * ss(0.72, 0.62, y);
  const d = sdBox(dx - 0.6, y - 3.1, 0.07, 0.5);
  if (d < 0.14) h = d < 0 ? -0.13 - 1.1 * ss(0, 0.05, -d) : h - 0.13 * ss(0.14, 0, d);
  return h;
}, { weight: 1.5, ch: 0.38, bl: 0.9, tags: ['wall'] });

def('plain_putlog', 'plain', (x, y) => {
  JOINT = 1.6; const s = SEED;
  ashlar(x, y, CH, BL, s);
  const bd = BD, bh = BHASH;
  let h = 0.004 * ss(0, 0.05, bd) * bh;
  const g = bh * 0.55 + 0.6 * vn(x * 0.8 + 2, y * 0.8, s + 70);
  if (g > 0.80) { h = -0.20 + 0.08 * vn(x * 10, y * 10, s + 71) + 0.04 * vn(x * 29, y * 29, s + 72) - 0.05 * bh; JOINT = 0; }
  else if (g > 0.72) h += 0.03 * ss(0, 0.012, bd);
  const da = sdOpen(0, x - 1.35, y, 0.72, 0.4, 1.9, 0);
  if (da < 0.24 && y > 0.4) {
    if (da > 0) { const t = y - 1.9, ang = t > 0 ? atan2(x - 1.35, t) : 0, w = 0.2, f = t > 0 ? (ang / w - floor(ang / w) - 0.5) * w * (0.72 + da) : ((y / 0.14) - floor(y / 0.14) - 0.5) * 0.14; h = 0.012 + 0.012 * ss(0, 0.02, min(min(da, 0.24 - da), abs(abs(f) - (t > 0 ? w * (0.72 + da) : 0.14) * 0.5))); JOINT = 0; }
    else { ashlar(x, y, 0.19, 0.42, s + 75); h = -0.035 + 0.012 * BHASH * ss(0, 0.03, BD) - 0.006 * (1 - ss(0, 0.012, BD)); JOINT = 0; }
  }
  const u = ((x - 0.05) / 1.3 - floor((x - 0.05) / 1.3) - 0.5) * 1.3, v = ((y - 0.2) / 1.25 - floor((y - 0.2) / 1.25) - 0.5) * 1.25;
  const dp = sdBox(u, v, 0.065, 0.075); if (dp < 0.03) h = min(h, dp < 0 ? -0.10 - 0.25 * ss(0, 0.04, -dp) : h - 0.02 * ss(0.03, 0, dp));
  return h;
}, { weight: 1, ch: 0.34, bl: 0.8, chip: 0.74, tags: ['wall', 'ruin'] });

def('plain_blocks_oculus', 'plain', (x, y) => {
  JOINT = 2.2; const s = SEED;
  ashlar(x, y, CH, BL, s);
  let h = (BHASH - 0.5) * 0.05 + 0.014 * ss(0, 0.09, BD) - 0.012 * (1 - ss(0, 0.035, BD)) + 0.02 * (vn(x * 6, y * 6, s + 5) - 0.5) * ss(0, 0.08, BD);
  h += 0.12 * ss(1.34, 1.30, y) + 0.12 * ss(0.70, 0.66, y);
  const r = len(x - 2.55, y - 3.2), d = r - 0.24;
  if (d < 0.17) {
    if (d < 0) h = -0.05 - 1.15 * ss(0, 0.10, -d);
    else { const a = atan2(y - 3.2, x - 2.55), w = TAU / 9, f = abs((a / w - floor(a / w) - 0.5)) * w * r; h = 0.035 * ss(0.17, 0.15, d) + 0.012 - 0.03 * ss(0.012, 0, min(f, d)) ; JOINT = 0; }
  }
  return h;
}, { weight: 0.8, ch: 0.5, bl: 1.1, chip: 0.72, tags: ['wall', 'ruin', 'open'] });

// ═════════════════════════ weathering + evaluation
function finish(h, x, y, p) {
  if (h <= -0.95) return h < -1.2 ? -1.2 : h;
  const s = SEED, a = JOINT * p.joint;
  if (a > 0) {
    ashlar(x, y, CH, BL, s);
    h -= a * (0.0055 * ss(0.009, 0, BD) + 0.0035 * ss(0.04, 0, BD));
    h += a * (BHASH - 0.5) * 0.009;
    if (BHASH > 0.955) h -= a * 0.009 * ss(0, 0.03, BD) * (0.5 + vn(x * 14, y * 14, s + 9));
  }
  const n1 = vn(x * 4.1, y * 4.1, s + 21), n2 = vn(x * 13, y * 13, s + 22);
  h += (n1 - 0.5) * 0.008 + (n2 - 0.5) * 0.004;
  h += sin((BHASH < 0.5 ? x * 0.8 + y * 0.6 : x * 0.6 - y * 0.8) * 190 + n2 * 9) * 0.0009 * (0.4 + n1);
  const pa = 0.5 + 0.9 * vn(x * 1.7, y * 1.7, s + 24) + LOW * 0.7 * ss(1.8, 0.2, y);
  h -= 0.006 * ss(0.68, 0.95, vn(x * 47, y * 47, s + 23)) * pa;
  h -= 0.009 * ss(0.80, 0.88, vn(x * 19, y * 23, s + 26)) * pa;
  if (LOW) h -= 0.004 * ss(0.55, 0.9, vn(x * 26, y * 1.6, s + 27)) * (0.3 + n1);
  h -= 0.013 * ss(0.66, 0.70, n1 * 0.6 + vn(x * 9, y * 9, s + 25) * 0.4);
  return h;
}
function evalPiece(p, x, y) {
  const W = p.w, Hh = p.h, kind = p.kind;
  x = x < 0 ? 0 : x > W ? W : x; y = y < 0 ? 0 : y > Hh ? Hh : y;
  SEED = p.seed; M = 0; JOINT = 1; CH = p.ch; BL = p.bl; BHASH = 0.5;
  const dE = min(x, W - x), dT = min(y, Hh - y), pier = kind === 'pier';
  if (dE === 0) return pier ? 0 : edgeProfile(kind, y);
  const s = SEED, tb = kind === 'bay' || kind === 'base' || kind === 'plain';
  LOW = tb ? 1 : 0;
  const wa = ss(0, 0.1, dE) * ss(0, 0.1, dT);
  const wx = x + ((vn(x * 12, y * 12, s + 1) - 0.5) * 0.010 + (vn(x * 3.1, y * 3.1, s + 2) - 0.5) * 0.006) * wa;
  const wy = y + ((vn(x * 12, y * 12, s + 3) - 0.5) * 0.010 + (vn(x * 3.1, y * 3.1, s + 4) - 0.5) * 0.006) * wa;
  WEAR = (tb ? 0.74 + 0.26 * ss(0.2, 2.6, y) : 0.95) * (0.72 + 0.5 * vn(x * 1.3, y * 1.3, s + 5));
  let h = p.fn(wx, wy);
  if (h !== h) return NaN;
  if (h > 0.035) {
    const dn = vn(x * 5.3, y * 5.3, s + 31) * 0.65 + vn(x * 19, y * 19, s + 32) * 0.35;
    h -= ss(p.chip, p.chip + 0.05, dn) * min(h - 0.035, 0.05) * 0.8;
  }
  h = finish(h, x, y, p);
  if (pier) { const e = p.end(x); h = e + (h - e) * ss(0, 0.05, dT); M *= ss(0, 0.05, dT); return h * ss(0, 0.05, dE); }
  if (tb) h *= ss(0, 0.04, dT);
  const e = edgeProfile(kind, y);
  if (e !== e) return h;
  const k = ss(0, 0.05, dE); M *= k;
  return e + (h - e) * k;
}
export function bayHeight(name, x, y) {
  const p = PIECES[name]; if (!p) throw new Error('bays: unknown piece ' + name);
  const h = evalPiece(p, x, y); return h < -1.2 ? -1.2 : h;
}
export function bayMask(name, x, y) {
  const p = PIECES[name]; if (!p) throw new Error('bays: unknown piece ' + name);
  const h = evalPiece(p, x, y); return (h !== h || h <= -0.9) ? 0 : (M < 0 ? 0 : M > 1 ? 1 : M);
}
export const BAY_NAMES = Object.keys(BAYS);
