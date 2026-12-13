// src/cutouts.js — paints the vegetation / cloth "cutout" atlas (CUTOUT_SIZE², sRGB RGBA) with canvas 2D.
//   paintCutoutAtlas(canvas) → canvas
// Browser only. Deterministic (every region seeded from its name). No images, no text.
// Layout + attachment conventions: world/cutout-layout.js.
//
// Alpha: the renderer alpha-tests at 0.5 with mipmaps. Shapes are kept chunky; after painting a
// region its leaf colours are push-pull filled under every transparent texel (alpha floored at
// 32/255 so the colour survives the canvas' premultiplied storage), so mip levels never pull in
// black halos.
import { CUTOUT_ATLAS, CUTOUT_SIZE } from '../world/cutout-layout.js';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ALPHA_FLOOR = 32, SOLID = 150, MARGIN = 4;

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function RNG(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.range = (x, y) => x + (y - x) * r();
  r.int = (x, y) => Math.floor(x + (y - x + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.gauss = () => (r() + r() + r() - 1.5) * 1.15;
  r.chance = (p) => r() < p;
  return r;
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(1)},${clamp(s, 0, 100).toFixed(1)}%,${clamp(l, 0, 100).toFixed(1)}%,${a})`;

// tileable fbm value noise, 256², computed once (grain / mottling in the post pass)
let NOISE = null;
function noiseTex() {
  if (NOISE) return NOISE;
  const N = 256, out = new Float32Array(N * N), r = RNG(1234567);
  for (const [cell, amp] of [[32, 0.45], [16, 0.25], [8, 0.15], [4, 0.1], [2, 0.05]]) {
    const g = N / cell, lat = Array.from({ length: g * g }, () => r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy);
      let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const L = (i, j) => lat[((j % g + g) % g) * g + ((i % g + g) % g)];
      out[y * N + x] += amp * lerp(lerp(L(x0, y0), L(x0 + 1, y0), tx), lerp(L(x0, y0 + 1), L(x0 + 1, y0 + 1), tx), ty);
    }
  }
  return (NOISE = out);
}

// ===================================================================== leaf shapes
// Local leaf space: blade junction (where the petiole meets the blade) at (0,0), tip at (0,-1),
// x across. A shape = { pts:[[x,y]..] closed outline, veins:[{pts, w}] (w: relative width), W }.
function pinnate(r, o) {
  const N = 110, W = o.W ?? 0.32, p = o.p ?? 0.7, q = o.q ?? 1.0, peak = p / (p + q), nrm = Math.pow(peak, p) * Math.pow(1 - peak, q);
  const asym = o.asym ?? r.range(-0.06, 0.06), serrN = o.serrN ?? 0, serr = o.serr ?? 0, wavy = o.wavy ?? 0, lobes = o.lobes ?? 0, lobeD = o.lobeD ?? 0;
  const ph = r.range(0, 1), ph2 = r.range(0, 1);
  const half = (s, side) => {
    let w = W * Math.pow(s, p) * Math.pow(Math.max(0, 1 - s), q) / nrm;
    if (o.acum) w *= 1 - o.acum * smooth(0.55, 1, s);
    if (o.cord) w = Math.max(w, o.cord * W * (1 - smooth(0, 0.18, s)) * (s > 0.002 ? 1 : 0));
    if (lobes) { const f = Math.abs(Math.sin(PI * (s * lobes + (side > 0 ? ph : ph2) * 0.5 + 0.25))); w *= 1 - lobeD + lobeD * Math.pow(f, 0.55); }
    if (serrN) { const f = (s * serrN + (side > 0 ? 0 : 0.5)) % 1; w *= 1 - serr * Math.pow(1 - f, 2.2) * smooth(0.04, 0.2, s) * (1 - smooth(0.9, 1, s)); }
    if (o.serr2) { const f = (s * serrN * 2.0 + 0.3) % 1; w *= 1 - o.serr2 * Math.pow(1 - f, 2) * smooth(0.1, 0.3, s); }
    if (wavy) w *= 1 + wavy * Math.sin(s * (o.wavyN ?? 9) * PI + (side > 0 ? 0 : 1.3));
    return w * (1 + side * asym);
  };
  const L = [], R = [];
  const bend = o.bend ?? r.range(-0.05, 0.05);       // slight curve of the midrib
  const mid = (s) => bend * Math.sin(s * PI) ;
  for (let i = 0; i <= N; i++) { const s = i / N; L.push([mid(s) - half(s, -1), -s]); R.push([mid(s) + half(s, 1), -s]); }
  const pts = [...L, ...R.reverse()];
  const veins = [{ pts: Array.from({ length: 12 }, (_, i) => [mid(i / 11 * 0.97), -i / 11 * 0.97]), w: 1 }];
  const nv = o.veins ?? 7;
  if (o.parallel) {          // plantain: parallel veins from base to tip
    for (const k of [-0.55, -0.25, 0.25, 0.55]) veins.push({ pts: Array.from({ length: 10 }, (_, i) => { const s = 0.02 + i / 9 * 0.9; return [mid(s) + k * half(s, Math.sign(k)), -s]; }), w: 0.45 });
  } else for (let i = 0; i < nv; i++) {
    const s0 = 0.06 + (i + 0.3) / nv * 0.82;
    for (const side of [-1, 1]) {
      const s1 = Math.min(0.98, s0 + (o.veinRise ?? 0.16) + r.range(-0.02, 0.02)), sv = s0 + (side > 0 ? 0.015 : -0.0);
      const e = half(s1, side) * 0.9;
      veins.push({ pts: [[mid(sv), -sv], [mid(sv) + side * e * 0.45, -(sv + (s1 - sv) * 0.35)], [mid(s1) + side * e, -s1]], w: 0.45 });
    }
  }
  return { pts, veins, W };
}
function palmate(r, o) {
  const lobes = o.lobes, r0 = o.r0 ?? 0.35, sharp = o.sharp ?? 1.4, k = 7, N = 220, teeth = o.teeth ?? 0;
  const jit = lobes.map((l) => [l[0] + r.range(-0.08, 0.08), l[1] * r.range(0.92, 1.06), l[2]]);
  const rad = (th) => {
    let s = Math.pow(r0 * (1 - 0.75 * Math.pow(Math.abs(th) / PI, 3)), k);
    for (const [a, L, w] of jit) { const x = Math.abs(th - a) / w; if (x < 1) s += Math.pow(L * Math.pow(1 - x, sharp) + r0 * x * 0.0, k); }
    let rr = Math.pow(s, 1 / k);
    if (teeth) rr *= 1 - teeth * Math.pow(1 - ((Math.abs(th) * 9 / PI * (o.teethN ?? 3)) % 1), 2) * (rr > r0 * 1.15 ? 1 : 0.3);
    return rr;
  };
  const pts = [];
  for (let i = 0; i < N; i++) { const th = -PI + (i / N) * TAU; const rr = rad(th); pts.push([Math.sin(th) * rr, -Math.cos(th) * rr]); }
  const veins = [];
  for (const [a, L] of jit) {
    const e = L * 0.88, bend = r.range(-0.08, 0.08);
    veins.push({ pts: Array.from({ length: 6 }, (_, i) => { const t = i / 5, aa = a + bend * Math.sin(t * PI); return [Math.sin(aa) * e * t, -Math.cos(aa) * e * t]; }), w: Math.abs(a) < 0.1 ? 1 : 0.75 });
    // secondaries off each main vein
    for (let j = 1; j <= (o.sec ?? 3); j++) {
      const t = j / ((o.sec ?? 3) + 1) * 0.85, px = Math.sin(a) * e * t, py = -Math.cos(a) * e * t;
      for (const side of [-1, 1]) {
        const aa = a + side * r.range(0.6, 0.9), l2 = rad(aa) * 0.75 - L * t * 0.4;
        if (l2 > 0.05) veins.push({ pts: [[px, py], [px + Math.sin(aa) * l2 * 0.5, py - Math.cos(aa) * l2 * 0.5], [px + Math.sin(aa + side * 0.15) * l2, py - Math.cos(aa + side * 0.15) * l2]], w: 0.38 });
      }
    }
  }
  return { pts, veins, W: 0.9 };
}
const SHAPES = {
  ivy: (r) => palmate(r, { lobes: [[0, 1, 0.95], [-1.0, 0.7, 0.8], [1.0, 0.7, 0.8], [-1.95, 0.48, 0.75], [1.95, 0.48, 0.75]].map((l) => [l[0], l[1] * (l[0] ? r.range(0.85, 1.12) : 1), l[2]]), r0: r.range(0.36, 0.46), sharp: r.range(1.1, 1.5), sec: 2 }),
  ivy3: (r) => palmate(r, { lobes: [[0, 1, 1.05], [-1.15, 0.72, 0.95], [1.15, 0.72, 0.95]], r0: 0.42, sharp: 1.25, sec: 2 }),
  ivyadult: (r) => palmate(r, { lobes: [[0, 1, 1.7], [-1.5, 0.52, 1.3], [1.5, 0.52, 1.3]], r0: 0.3, sharp: 0.9, sec: 3 }),
  beech: (r) => pinnate(r, { W: r.range(0.27, 0.33), p: 0.75, q: 0.95, acum: 0.25, wavy: 0.035, wavyN: 14, serrN: 8, serr: 0.06, veins: r.int(7, 9), veinRise: 0.11 }),
  elm: (r) => pinnate(r, { W: r.range(0.3, 0.36), p: 0.8, q: 0.85, acum: 0.4, serrN: 16, serr: 0.1, serr2: 0.04, asym: r.range(0.08, 0.14), veins: 11, veinRise: 0.1 }),
  birch: (r) => pinnate(r, { W: r.range(0.36, 0.42), p: 0.45, q: 1.25, acum: 0.5, serrN: 12, serr: 0.12, serr2: 0.05, veins: 6, veinRise: 0.14 }),
  oak: (r) => pinnate(r, { W: r.range(0.3, 0.36), p: 1.15, q: 0.75, lobes: r.int(4, 5) + 0.5, lobeD: r.range(0.42, 0.55), cord: 0.3, veins: 5, veinRise: 0.13 }),
  maple: (r) => palmate(r, { lobes: [[0, 1, 0.62], [-1.15, 0.88, 0.58], [1.15, 0.88, 0.58], [-2.2, 0.48, 0.5], [2.2, 0.48, 0.5]], r0: 0.27, sharp: 1.6, teeth: 0.07, teethN: 4, sec: 2 }),
  dock: (r) => pinnate(r, { W: r.range(0.17, 0.22), p: 0.9, q: 1.0, wavy: 0.06, wavyN: 7, veins: 10, veinRise: 0.07, cord: 0.6 }),
  plantain: (r) => pinnate(r, { W: r.range(0.24, 0.3), p: 0.8, q: 1.1, parallel: true, wavy: 0.03 }),
  lance: (r) => pinnate(r, { W: r.range(0.12, 0.16), p: 0.9, q: 1.0, acum: 0.3, serrN: 14, serr: 0.08, veins: 9, veinRise: 0.09 }),
  heart: (r) => palmate(r, { lobes: [[0, 1, 1.6], [-1.6, 0.55, 1.2], [1.6, 0.55, 1.2]], r0: 0.34, sharp: 0.75, sec: 2 }),
};

// ===================================================================== palettes  [h, s, l]
const PAL = {
  ivy: (r) => r.chance(0.1) ? [r.range(80, 95), r.range(36, 48), r.range(24, 30)] : [r.range(95, 115), r.range(30, 48), r.range(14, 22)],
  ivyYoung: (r) => r.chance(0.15) ? [r.range(55, 70), r.range(28, 40), r.range(24, 30)] : [r.range(84, 100), r.range(38, 52), r.range(24, 32)],
  ivyDying: (r) => r.chance(0.5) ? [r.range(48, 62), r.range(55, 70), r.range(34, 44)] : [r.range(28, 40), r.range(45, 60), r.range(26, 34)],
  green: (r) => [r.range(82, 102), r.range(40, 58), r.range(24, 33)],
  greenLight: (r) => [r.range(72, 90), r.range(48, 62), r.range(32, 40)],
  autumn: (r) => r.pick([[r.range(42, 52), r.range(70, 85), r.range(40, 50)], [r.range(30, 40), r.range(65, 80), r.range(34, 44)], [r.range(55, 68), r.range(50, 65), r.range(36, 44)], [r.range(18, 28), r.range(50, 65), r.range(28, 36)]]),
  dead: (r) => r.pick([[r.range(22, 32), r.range(35, 55), r.range(20, 30)], [r.range(28, 38), r.range(45, 62), r.range(28, 38)], [r.range(16, 24), r.range(30, 45), r.range(15, 22)], [r.range(36, 44), r.range(40, 55), r.range(36, 46)]]),
};

// ===================================================================== drawing primitives
let SCR = null, SG = null;
function scratch(w, h) { if (!SCR || SCR.width < w || SCR.height < h) { SCR = mk(Math.max(w, SCR ? SCR.width : 0), Math.max(h, SCR ? SCR.height : 0)); SG = SCR.getContext('2d'); } return SG; }
function path(g, pts, close = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
function smoothPath(g, pts) { // open polyline through points with quadratic smoothing
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
  const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
}
// tapered filled stroke along a polyline (stems, twigs, roots, blades). w0 → w1 pixels.
function taper(g, pts, w0, w1, fill) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = lerp(w0, w1, i / (n - 1)) / 2, nx = -dy / l * w, ny = dx / l * w;
    L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  g.fillStyle = fill; path(g, [...L, ...R.reverse()]); g.fill();
}
// stem with shading: dark body + lighter top line
function stem(g, pts, w0, w1, col, light = 10) {
  taper(g, pts, w0, w1, hsl(col[0], col[1], col[2]));
  if (w0 > 3) { const sh = pts.map((p) => [p[0] - w0 * 0.12, p[1] - w0 * 0.08]); taper(g, sh, w0 * 0.35, w1 * 0.3, hsl(col[0], col[1] - 5, col[2] + light, 0.55)); }
}
function curve(p0, p1, p2, n = 12) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); } return o; }

/**
 * Draw one leaf. (x,y): blade junction in canvas px; ang: tip direction (0 = up, clockwise);
 * len: px per unit (≈ blade length); o: { shape, col:[h,s,l], sx (foreshortening 0..1), flip,
 *   petiole: px length (drawn from the junction backwards), petCol, dead, yellow 0..1, spots, holes,
 *   bites, gloss, veinMode 'light'|'dark', curl 0..1, dark (shade multiplier for under-leaves) }
 * Drawn on the scratch canvas, then composited onto g with a soft contact shadow on what is below.
 */
function leaf(g, x, y, ang, len, o, r) {
  const shape = o.shape, sx = (o.sx ?? 1) * (o.flip ? -1 : 1), ca = Math.cos(ang), sa = Math.sin(ang);
  const X = (p) => [x + len * (p[0] * sx * ca - p[1] * sa), y + len * (p[0] * sx * sa + p[1] * ca)];
  const pts = shape.pts.map(X);
  // bbox
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  let pet = null;
  if (o.petFrom) { const pf = o.petFrom, mx = (x + pf[0]) / 2, my = (y + pf[1]) / 2, dl = Math.hypot(pf[0] - x, pf[1] - y), b = o.petBend ?? 0; pet = curve([x, y], [mx + ca * dl * b, my + sa * dl * b], pf, 8); }
  else if (o.petiole) { const P = o.petiole, b = o.petBend ?? 0; pet = curve([x, y], [x - sa * P * 0.5 + ca * P * b, y + ca * P * 0.5 + sa * P * b], [x - sa * P, y + ca * P], 8); }
  for (const p of pet ? [...pts, ...pet] : pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = 12; x0 = Math.floor(x0 - pad); y0 = Math.floor(y0 - pad); x1 = Math.ceil(x1 + pad); y1 = Math.ceil(y1 + pad);
  const bw = x1 - x0, bh = y1 - y0; if (bw <= 0 || bh <= 0) return;
  const s = scratch(bw, bh); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, bw, bh); s.translate(-x0, -y0);
  let [h, sat, l] = o.col; l *= o.dark ?? 1;
  const dead = !!o.dead;
  // petiole (under the blade)
  if (pet) { const pc = o.petCol || [h - 10, sat * 0.6, l * 0.9]; taper(s, pet.slice().reverse(), Math.max(2.2, len * 0.045), Math.max(2.2, len * 0.03), hsl(pc[0], pc[1], pc[2])); }
  // blade
  path(s, pts); s.fillStyle = hsl(h, sat, l); s.fill();
  s.save(); path(s, pts); s.clip();
  const tip = X([0, -1]), base = X([0, 0]), side = X([shape.W, -0.45]), sideB = X([-shape.W, -0.45]);
  // along-leaf tone: base a touch darker/greener, tip lighter
  let gr = s.createLinearGradient(base[0], base[1], tip[0], tip[1]);
  gr.addColorStop(0, hsl(h + (dead ? 0 : 4), sat, l - 4, 0.5)); gr.addColorStop(0.6, hsl(h, sat, l, 0)); gr.addColorStop(1, hsl(h - 6, sat + 4, l + 6, 0.45));
  s.fillStyle = gr; s.fillRect(x0, y0, bw, bh);
  // across-leaf: one half catches more light (blade folded along the midrib)
  const mid = X([0, -0.45]);
  gr = s.createLinearGradient(sideB[0], sideB[1], side[0], side[1]);
  const fold = o.curl ? 0.35 + o.curl * 0.4 : 0.22;
  gr.addColorStop(0, hsl(h, sat, l - 10, fold)); gr.addColorStop(0.48, hsl(h, sat, l, 0)); gr.addColorStop(0.52, hsl(h, sat, l + 4, 0.25)); gr.addColorStop(1, hsl(h, sat - 5, l + 7, fold * 0.8));
  s.fillStyle = gr; s.fillRect(x0, y0, bw, bh);
  // mottling blobs
  const nb = Math.round(6 + len / 18);
  for (let i = 0; i < nb; i++) {
    const p = X([r.range(-shape.W, shape.W), -r.range(0.05, 0.95)]), rad = len * r.range(0.06, 0.2), lift = r.range(-1, 1);
    const rg = s.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad);
    rg.addColorStop(0, hsl(h + lift * 6, sat + lift * 6, l + lift * 6, r.range(0.12, 0.25))); rg.addColorStop(1, hsl(h, sat, l, 0));
    s.fillStyle = rg; s.fillRect(p[0] - rad, p[1] - rad, rad * 2, rad * 2);
  }
  // marginal yellowing / browning (dying leaves)
  if (o.yellow) {
    s.save(); s.filter = `blur(${Math.max(2, len * 0.05).toFixed(1)}px)`; path(s, pts);
    s.lineWidth = len * (0.12 + o.yellow * 0.3); s.strokeStyle = dead ? hsl(22, 40, Math.max(10, l - 12), 0.6) : hsl(48, 72, 44, 0.75 * o.yellow + 0.2); s.stroke();
    if (o.yellow > 0.6) { s.lineWidth = len * 0.06; s.strokeStyle = hsl(28, 50, 22, 0.7); s.stroke(); }
    s.restore();
  }
  // curl: a shadowed rolled edge band and a highlight crest
  if (o.curl) {
    const e1 = X([shape.W * 1.1, -0.5]), e0 = X([shape.W * 0.35, -0.5]);
    gr = s.createLinearGradient(e0[0], e0[1], e1[0], e1[1]);
    gr.addColorStop(0, hsl(h, sat, l + 8, 0)); gr.addColorStop(0.45, hsl(h, sat - 5, l + 12, 0.4 * o.curl)); gr.addColorStop(0.75, hsl(h, sat, l - 12, 0.6 * o.curl)); gr.addColorStop(1, hsl(h, sat, l - 16, 0.7 * o.curl));
    s.fillStyle = gr; s.fillRect(x0, y0, bw, bh);
  }
  // veins
  const vm = o.veinMode || 'light';
  for (const v of shape.veins) {
    const vp = v.pts.map(X), w = Math.max(v.w > 0.9 ? 1.6 : 0.9, len * (v.w > 0.9 ? 0.024 : v.w > 0.6 ? 0.017 : 0.0095) * (o.veinScale ?? 1));
    smoothPath(s, vp); s.lineCap = 'round'; s.lineJoin = 'round';
    if (vm === 'light') {
      s.lineWidth = w * 1.9; s.strokeStyle = hsl(h, sat, l - 6, 0.35); s.stroke();
      s.lineWidth = w; s.strokeStyle = hsl(h - 8, sat - 12, l + (o.veinLift ?? 14), v.w > 0.9 ? 0.85 : 0.6); s.stroke();
    } else {
      s.lineWidth = w * 1.4; s.strokeStyle = hsl(h, sat, l - 10, 0.5); s.stroke();
      s.lineWidth = w * 0.6; s.strokeStyle = hsl(h, sat - 10, l + 8, 0.4); s.stroke();
    }
  }
  // gloss sheen (ivy)
  if (o.gloss) {
    const p = X([r.range(-0.15, 0.15) * shape.W, -r.range(0.35, 0.6)]), rad = len * 0.45;
    const rg = s.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad);
    rg.addColorStop(0, hsl(h - 10, sat - 15, l + 16, 0.22 * o.gloss)); rg.addColorStop(1, hsl(h, sat, l, 0));
    s.fillStyle = rg; s.fillRect(p[0] - rad, p[1] - rad, rad * 2, rad * 2);
  }
  // spots / blemishes
  const ns = o.spots ?? 0;
  for (let i = 0; i < ns; i++) {
    const p = X([r.range(-0.7, 0.7) * shape.W, -r.range(0.15, 0.85)]), rad = len * r.range(0.025, 0.07);
    const rg = s.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad * 2.2);
    rg.addColorStop(0, hsl(25, 45, 14, 0.9)); rg.addColorStop(0.35, hsl(28, 50, 20, 0.8)); rg.addColorStop(0.5, hsl(50, 70, 45, 0.45)); rg.addColorStop(1, hsl(50, 70, 45, 0));
    s.fillStyle = rg; s.fillRect(p[0] - rad * 2.2, p[1] - rad * 2.2, rad * 4.4, rad * 4.4);
  }
  s.restore();
  // crisp margin
  path(s, pts); s.lineWidth = 1.1; s.strokeStyle = hsl(h, sat, l - 9, 0.55); s.stroke();
  // holes + bites (cut through this leaf only)
  s.globalCompositeOperation = 'destination-out';
  const minR = 2.6;
  for (let i = 0; i < (o.holes ?? 0); i++) { const p = X([r.range(-0.55, 0.55) * shape.W, -r.range(0.2, 0.8)]), rad = Math.max(minR, len * r.range(0.025, 0.06)); s.beginPath(); s.ellipse(p[0], p[1], rad, rad * r.range(0.6, 1), r() * PI, 0, TAU); s.fill(); }
  for (let i = 0; i < (o.bites ?? 0); i++) { const p = pts[Math.floor(r.range(0.1, 0.9) * pts.length)], rad = Math.max(minR * 1.5, len * r.range(0.06, 0.12)); s.beginPath(); s.arc(p[0], p[1], rad, 0, TAU); s.fill(); }
  s.globalCompositeOperation = 'source-over';
  s.setTransform(1, 0, 0, 1, 0, 0);
  composite(g, x0, y0, bw, bh, o.shadow ?? 0.35, len);
}
// draw scratch(0,0,bw,bh) into g at (x0,y0) with a contact shadow on existing content only
function composite(g, x0, y0, bw, bh, shadow, len) {
  if (shadow > 0) {
    g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = shadow;
    g.filter = `brightness(0) blur(${Math.max(1.5, len * 0.05).toFixed(1)}px)`;
    g.drawImage(SCR, 0, 0, bw, bh, x0 + len * 0.02, y0 + len * 0.04, bw, bh); g.restore();
  }
  g.drawImage(SCR, 0, 0, bw, bh, x0, y0, bw, bh);
}

// ---------------------------------------------------------------- leaf "kinds" with their styling
function leafStyle(kind, r, extra = {}) {
  switch (kind) {
    case 'ivy': { const young = extra.young, dying = !young && r.chance(extra.dyingP ?? 0.03), adult = !young && r.chance(extra.adultP ?? 0.25);
      return { shape: (young ? (r.chance(0.5) ? SHAPES.ivy3 : SHAPES.ivy) : adult ? SHAPES.ivyadult : SHAPES.ivy)(r), col: (young ? PAL.ivyYoung : dying ? PAL.ivyDying : PAL.ivy)(r), gloss: 1, veinLift: young ? 10 : 22, veinScale: 1.1, yellow: dying ? r.range(0.3, 0.8) : r.chance(0.12) ? 0.2 : 0, spots: r.chance(0.18) ? r.int(1, 3) : 0, holes: r.chance(0.08) ? 1 : 0, bites: r.chance(0.08) ? 1 : 0, petCol: young ? [20, 35, 28] : [70, 25, 22] }; }
    case 'beech': case 'elm': case 'birch': case 'oak': case 'maple': {
      const pal = extra.pal || 'green', col = PAL[pal](r);
      return { shape: SHAPES[kind](r), col, veinLift: pal === 'autumn' ? 10 : 12, yellow: pal === 'autumn' ? r.range(0, 0.5) : r.chance(0.08) ? r.range(0.15, 0.4) : 0, spots: r.chance(0.15) ? r.int(1, 2) : 0, holes: r.chance(0.12) ? r.int(1, 2) : 0, bites: r.chance(0.1) ? 1 : 0, petCol: [40, 30, 28] };
    }
    case 'dead': {
      const sh = extra.shape || r.pick(['beech', 'beech', 'oak', 'maple', 'elm', 'birch', 'ivy']), half = extra.halfGreen;
      const col = half ? [r.range(58, 72), r.range(40, 55), r.range(28, 36)] : PAL.dead(r);
      return { shape: SHAPES[sh](r), col, dead: true, veinMode: r.chance(0.5) ? 'dark' : 'light', veinLift: 8, yellow: half ? 0.8 : r.range(0.2, 0.9), curl: r.range(0.3, 1), spots: r.int(0, 2), holes: r.int(0, 2), bites: r.chance(0.35) ? r.int(1, 2) : 0, sx: r.range(0.55, 1), petCol: [25, 35, 18] };
    }
  }
  throw new Error('leaf kind ' + kind);
}

// ===================================================================== region painters
// Each painter: (g, w, h, r, i) — draw inside [MARGIN, w-MARGIN]x[MARGIN, h-MARGIN].

// single leaf filling the region, petiole from bottom centre
function paintSingle(kind, opts = {}) {
  return (g, w, h, r, i) => {
    const st = leafStyle(kind, r, { ...opts, young: opts.young, pal: opts.pal });
    if (opts.style) Object.assign(st, opts.style(r, i));
    if (kind === 'dead') st.sx = 1;
    // fit: measure shape bbox in local units
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of st.shape.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const petFrac = opts.pet ?? 0.18, availH = (h - 2 * MARGIN - 6) * (1 - petFrac), availW = w - 2 * MARGIN - 8;
    const len = Math.min(availH / (y1 - y0), availW / (x1 - x0)), jx = w / 2 - len * (x0 + x1) / 2, jy = MARGIN + 3 - len * y0;
    st.petiole = Math.max(4, h - MARGIN - 2 - jy); st.shadow = 0;
    leaf(g, jx, jy, 0, len, st, r);
  };
}
function fitsIn(shape, x, y, ang, len, sx, w, h, m = MARGIN + 2) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let i = 0; i < shape.pts.length; i += 6) { const p = shape.pts[i]; const X = x + len * (p[0] * sx * ca - p[1] * sa), Y = y + len * (p[0] * sx * sa + p[1] * ca); if (X < m || X > w - m || Y < m || Y > h - m) return false; }
  return true;
}
// place a leaf; shrink until it fits the region
function leafFit(g, w, h, x, y, ang, len, st, r) {
  for (let k = 0; k < 6; k++) { if (fitsIn(st.shape, x, y, ang, len, st.sx ?? 1, w, h)) { leaf(g, x, y, ang, len, st, r); return true; } len *= 0.85; }
  return false;
}
// polyline twig with points + tangents, drawn by caller
function twigPath(r, x0, y0, x1, y1, wob, n = 14) {
  const pts = [], cx = (x0 + x1) / 2 + r.range(-wob, wob), cy = (y0 + y1) / 2;
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * x0 + 2 * u * t * cx + t * t * x1 + Math.sin(t * 9 + r() * 6) * wob * 0.08, u * u * y0 + 2 * u * t * cy + t * t * y1]); }
  return pts;
}
const ptAt = (pts, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
const angAt = (pts, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return Math.atan2(pts[i + 1][0] - pts[i][0], -(pts[i + 1][1] - pts[i][1])); }; // 0 = up, clockwise

// ---- ivy sprig: stem segment with leaves on long petioles; tip at the top
function paintIvySprig(g, w, h, r, i) {
  const young = i >= 6;
  const stemPts = twigPath(r, w / 2 + r.range(-10, 10), h - MARGIN - 1, w / 2 + r.range(-w * 0.12, w * 0.12), h * (young ? 0.1 : 0.2), w * 0.12);
  const stemCol = young ? [18, 35, 30] : [35, 22, 24];
  // aerial rootlets along the stem (climbing ivy)
  if (!young) { g.strokeStyle = hsl(30, 25, 30, 0.8); g.lineWidth = 1.6; for (let k = 0; k < 40; k++) { const t = r.range(0, 0.85), p = ptAt(stemPts, t), a = angAt(stemPts, t) + PI / 2 * (r.chance(0.5) ? 1 : -1) + r.range(-0.6, 0.6), L = r.range(4, 9); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + Math.sin(a) * L, p[1] - Math.cos(a) * L); g.stroke(); } }
  const n = young ? r.int(5, 7) : r.int(7, 9), leaves = [];
  for (let k = 0; k < n; k++) {
    const t = young ? 0.12 + k / n * 0.85 : 0.08 + (k / (n - 1)) * 0.86, side = k % 2 ? 1 : -1, p = ptAt(stemPts, t), sa = angAt(stemPts, t);
    const age = 1 - t;                  // older (bigger) leaves near the base
    const len = (young ? w * 0.26 : w * 0.34) * lerp(0.62, 1.05, age) * r.range(0.85, 1.12);
    const pet = len * r.range(0.35, 0.7) * (young ? 0.6 : 1);
    const ang = sa + side * r.range(0.7, 1.3);
    leaves.push({ p, ang, len, pet, side, t });
  }
  // terminal leaf
  const tp = stemPts[stemPts.length - 1]; leaves.push({ p: tp, ang: angAt(stemPts, 1) + r.range(-0.3, 0.3), len: w * (young ? 0.13 : 0.17), pet: w * 0.05, t: 1 });
  stem(g, stemPts, young ? 4.5 : 7, young ? 2.6 : 4, stemCol, 12);
  // older leaves first (they lie underneath), tip leaves on top
  leaves.sort((a, b) => a.t - b.t);
  for (const L of leaves) {
    const st = leafStyle('ivy', r, { young: young || L.t > 0.8 }); st.sx = r.range(0.72, 1); st.flip = r.chance(0.5);
    // blade junction = petiole end
    const jx = L.p[0] + Math.sin(L.ang) * L.pet, jy = L.p[1] - Math.cos(L.ang) * L.pet;
    const bladeAng = L.ang + r.range(-0.35, 0.35);
    st.petFrom = L.p; st.petBend = r.range(-0.2, 0.2);
    // petiole is drawn from junction back toward the stem along -bladeAng: approximate by giving the leaf the blade angle
    leafFit(g, w, h, jx, jy, bladeAng, L.len, st, r);
  }
}
// ---- ivy cluster (legacy ivy1..3): several stems densely leaved, filling the square
function paintIvyCluster(g, w, h, r, i) {
  const stems = 3 + i;
  for (let s = 0; s < stems; s++) {
    const x0 = w * r.range(0.25, 0.75), pts = twigPath(r, x0, h - MARGIN - 1, w * r.range(0.15, 0.85), h * r.range(0.08, 0.25), w * 0.2);
    stem(g, pts, 6, 3, [35, 22, 24]);
    const n = r.int(7, 10);
    for (let k = 0; k < n; k++) {
      const t = 0.1 + k / n * 0.9, p = ptAt(pts, t), side = k % 2 ? 1 : -1, ang = angAt(pts, t) + side * r.range(0.6, 1.4);
      const len = w * 0.16 * lerp(1.1, 0.65, t) * r.range(0.85, 1.15), pet = len * r.range(0.5, 0.9);
      const st = leafStyle('ivy', r, { young: t > 0.85 }); st.sx = r.range(0.7, 1); st.flip = r.chance(0.5); st.petFrom = p;
      leafFit(g, w, h, p[0] + Math.sin(ang) * pet, p[1] - Math.cos(ang) * pet, ang + r.range(-0.4, 0.4), len, st, r);
    }
  }
}
// ---- broadleaf spray: twig with alternate leaves (+ side twiglets)
function paintSpray(kind, pal) {
  return (g, w, h, r, i) => {
    const birch = kind === 'birch';
    const main = twigPath(r, w / 2 + r.range(-6, 6), h - MARGIN - 1, w / 2 + r.range(-w * 0.1, w * 0.1), h * 0.1, w * 0.15);
    const twigs = [{ pts: main, w0: birch ? 5 : 8, w1: 2.5, t0: 0.12 }];
    const nside = birch ? r.int(3, 4) : r.int(2, 3);
    for (let k = 0; k < nside; k++) {
      const t = r.range(0.15, 0.55), p = ptAt(main, t), side = k % 2 ? 1 : -1, a = angAt(main, t) + side * r.range(0.6, 1.0), L = h * r.range(0.32, 0.48);
      const e = [p[0] + Math.sin(a) * L, p[1] - Math.cos(a) * L * 0.9]; e[0] = clamp(e[0], w * 0.18, w * 0.82);
      twigs.push({ pts: twigPath(r, p[0], p[1], e[0], e[1], w * 0.05, 8), w0: birch ? 3.5 : 5, w1: 2.2, t0: 0.15 });
    }
    const leaves = [];
    for (const T of twigs) {
      const n = birch ? r.int(9, 12) : r.int(7, 10), tl = T === twigs[0] ? 1 : 0.85;
      for (let k = 0; k < n; k++) {
        const t = T.t0 + (k + r.range(0, 0.4)) / n * (0.98 - T.t0), side = k % 2 ? 1 : -1, p = ptAt(T.pts, t);
        const base = birch ? w * 0.2 : kind === 'oak' ? w * 0.3 : w * 0.29;
        leaves.push({ p, ang: angAt(T.pts, t) + side * r.range(0.55, 1.1) + (birch ? side * 0.35 : 0), len: base * tl * lerp(1, 0.7, t) * r.range(0.85, 1.1), t, under: r.chance(0.4) });
      }
      const tp = T.pts[T.pts.length - 1]; leaves.push({ p: tp, ang: angAt(T.pts, 1) + r.range(-0.2, 0.2), len: (birch ? w * 0.16 : w * 0.2) * tl, t: 1, under: false });
    }
    const draw = (L) => {
      const st = leafStyle(kind, r, { pal: pal === 'mix' ? (r.chance(0.4) ? 'greenLight' : 'green') : pal });
      st.sx = r.range(0.55, 1); st.flip = r.chance(0.5); st.petiole = L.len * (birch ? 0.3 : 0.12); st.dark = L.under ? r.range(0.72, 0.85) : 1;
      leafFit(g, w, h, L.p[0] + Math.sin(L.ang) * st.petiole, L.p[1] - Math.cos(L.ang) * st.petiole, L.ang, L.len, st, r);
    };
    leaves.filter((L) => L.under).forEach(draw);
    for (const T of twigs) stem(g, T.pts, T.w0, T.w1, [28, 28, 24], 14);
    leaves.filter((L) => !L.under).sort((a, b) => a.t - b.t).forEach(draw);
  };
}
// ---- dense canopy clump (legacy foliage1/2): leaves radiating around the centre
function paintFoliageClump(g, w, h, r, i) {
  const cx = w / 2, cy = h / 2;
  // a few twigs from the bottom into the clump
  for (let k = 0; k < 3; k++) stem(g, twigPath(r, cx + r.range(-20, 20), h - MARGIN - 1, cx + r.range(-w * 0.3, w * 0.3), cy + r.range(-h * 0.3, h * 0.1), 20, 8), 6, 2.5, [28, 28, 22]);
  const N = 85;
  const items = [];
  for (let k = 0; k < N; k++) {
    const a = r() * TAU, d = Math.sqrt(r()) * w * 0.3, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9;
    items.push({ x, y, ang: Math.atan2(x - cx, -(y - cy)) + r.range(-0.7, 0.7), d, len: w * r.range(0.11, 0.15) });
  }
  items.sort((a, b) => b.d - a.d);   // inner leaves last? no: outer leaves first (they are "behind" at the rim), inner on top
  for (const it of items) {
    const st = leafStyle(i ? 'elm' : 'beech', r, { pal: r.chance(0.35) ? 'greenLight' : 'green' }); st.sx = r.range(0.5, 1); st.flip = r.chance(0.5);
    st.dark = lerp(1.08, 0.78, 1 - it.d / (w * 0.3)) * r.range(0.9, 1.05); st.petiole = it.len * 0.12;
    leafFit(g, w, h, it.x, it.y, it.ang, it.len, st, r);
  }
}
// ---- bare twig network
function paintBare(g, w, h, r, i) {
  const col = [28, 14, 26 + i * 3];
  const rec = (x, y, ang, len, wd, depth) => {
    const n = 6, pts = [[x, y]]; let a = ang, px = x, py = y;
    for (let k = 1; k <= n; k++) { a += r.range(-0.18, 0.18); px += Math.sin(a) * len / n; py -= Math.cos(a) * len / n; px = clamp(px, MARGIN + 3, w - MARGIN - 3); py = clamp(py, MARGIN + 3, h - MARGIN - 3); pts.push([px, py]); }
    const w1 = Math.max(3.4, wd * 0.62);
    stem(g, pts, wd, w1, col, 8);
    if (depth <= 0) { g.fillStyle = hsl(25, 25, 22); g.beginPath(); g.ellipse(px, py, w1 * 0.8, w1 * 1.4, a, 0, TAU); g.fill(); return; }
    const kids = r.int(2, 3);
    for (let k = 0; k < kids; k++) { const t = r.range(0.35, 1), p = ptAt(pts, t); rec(p[0], p[1], a + (k % 2 ? 1 : -1) * r.range(0.3, 0.8), len * r.range(0.5, 0.7), Math.max(3.4, lerp(wd, w1, t) * 0.78), depth - 1); }
  };
  rec(w / 2, h - MARGIN - 1, r.range(-0.15, 0.15), h * 0.45, 13, 4);
}
// ---- grass blade polygon (bezier with taper), gradient base→tip
function blade(g, p0, p1, p2, wb, col, tipCol, r) {
  const n = 16, L = [], R = [], P = curve(p0, p1, p2, n);
  for (let k = 0; k <= n; k++) {
    const a = P[Math.max(0, k - 1)], b = P[Math.min(n, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = k / n;
    const wd = wb * (1 - Math.pow(t, 1.6)) * 0.5 + 0.35; L.push([P[k][0] - dy / l * wd, P[k][1] + dx / l * wd]); R.push([P[k][0] + dy / l * wd, P[k][1] - dx / l * wd]);
  }
  const gr = g.createLinearGradient(p0[0], p0[1], p2[0], p2[1]);
  gr.addColorStop(0, hsl(col[0], col[1], col[2] * 0.75)); gr.addColorStop(0.55, hsl(col[0], col[1], col[2])); gr.addColorStop(1, hsl(tipCol[0], tipCol[1], tipCol[2]));
  g.fillStyle = gr; path(g, [...L, ...R.reverse()]); g.fill();
  // light midline on one half
  if (wb > 4) { g.strokeStyle = hsl(col[0] - 5, col[1] - 10, col[2] + 12, 0.35); g.lineWidth = Math.max(1, wb * 0.18); smoothPath(g, P.slice(0, n - 2)); g.stroke(); }
}
function grassCol(r, dry) {
  if (dry > r()) { const c = [r.range(38, 50), r.range(30, 45), r.range(40, 55)]; return [c, [c[0] + 2, c[1] - 5, c[2] + 8]]; }
  const c = [r.range(72, 100), r.range(35, 55), r.range(24, 38)]; return [c, r.chance(0.4) ? [r.range(48, 60), 45, r.range(42, 52)] : [c[0] - 8, c[1], c[2] + 8]];
}
function paintTuft(g, w, h, r, opts) {
  const n = opts.n ?? 38, base = h - MARGIN - 1;
  const order = Array.from({ length: n }, () => r()).sort((a, b) => a - b);
  for (let k = 0; k < n; k++) {
    const lean = (order[k] - 0.5) * 2 * (opts.spread ?? 0.75) + r.gauss() * 0.12, L = h * r.range(opts.lmin ?? 0.45, opts.lmax ?? 0.95) * (1 - Math.abs(lean) * 0.35);
    const x0 = w / 2 + r.gauss() * w * 0.05, p0 = [x0, base];
    const droop = Math.abs(lean) * r.range(0.4, 1.0);
    const tip = [x0 + Math.sin(lean) * L * (0.7 + droop * 0.5), base - Math.cos(lean) * L * (1 - droop * 0.35)];
    tip[0] = clamp(tip[0], MARGIN + 4, w - MARGIN - 4); tip[1] = Math.max(tip[1], MARGIN + 4);
    const ctrl = [x0 + Math.sin(lean) * L * 0.25, base - L * 0.7];
    const [c, tc] = grassCol(r, opts.dry ?? 0.1);
    blade(g, p0, ctrl, tip, r.range(opts.wmin ?? 5, opts.wmax ?? 9), c, tc, r);
  }
}
// ---- fern frond along a curve (rachis polyline), pinnae both sides
function frond(g, rach, scale, col, r, opts = {}) {
  const n = rach.length, np = opts.pairs ?? 20;
  stem(g, rach, opts.w0 ?? 5, 2.2, [col[0] - 20, col[1] * 0.6, col[2] * 0.8], 8);
  for (let k = 0; k < np; k++) {
    const t = 0.12 + (k / np) * 0.86, p = ptAt(rach, t), a = angAt(rach, t);
    const env = Math.sin(PI * Math.pow(t, 0.75)) * (1 - t * 0.25);
    const len = scale * env * r.range(0.9, 1.05);
    if (len < 6) continue;
    for (const side of [-1, 1]) {
      const st = { shape: pinnate(r, { W: 0.2, p: 0.5, q: 1.1, lobes: 6 + Math.round(len / 18), lobeD: 0.55, veins: 0, acum: 0.2, bend: side * 0.08 }), col: [col[0] + r.range(-4, 4), col[1], col[2] * r.range(0.9, 1.1) * lerp(0.9, 1.15, t)], veinLift: 10, sx: 1, shadow: 0.25 };
      st.shape.veins = st.shape.veins.slice(0, 1);
      leaf(g, p[0], p[1], a + side * (opts.ang ?? 1.15) * lerp(1, 0.75, t), len, st, r);
    }
  }
}
// ---- dead leaf single (flat litter)
function paintDeadLeaf(g, w, h, r, i) {
  const shapes = ['beech', 'oak', 'maple', 'beech', 'elm', 'birch', 'oak', 'beech', 'maple', 'ivy'];
  paintSingle('dead', { shape: shapes[i], halfGreen: i === 3 || i === 8, pet: 0.14, style: () => ({}) })(g, w, h, r, i);
}
// ---- dry twig (horizontal)
function paintTwig(g, w, h, r, i) {
  const y = h / 2 + r.range(-8, 8), pts = twigPath(r, MARGIN + 6, y + r.range(-10, 10), w - MARGIN - 6, y + r.range(-10, 10), 30, 16).map((p) => [p[0], clamp(p[1], 20, h - 20)]);
  const col = [r.range(22, 34), r.range(18, 30), r.range(20, 30)];
  for (let k = 0; k < 2 + (i % 3); k++) { const t = r.range(0.2, 0.8), p = ptAt(pts, t), a = angAt(pts, t) + (r.chance(0.5) ? -1 : 1) * r.range(0.5, 0.9), L = r.range(40, 110); const q = [[p[0], p[1]], [p[0] + Math.sin(a) * L * 0.5, clamp(p[1] - Math.cos(a) * L * 0.5, 12, h - 12)], [p[0] + Math.sin(a) * L, clamp(p[1] - Math.cos(a) * L, 12, h - 12)]]; stem(g, q, 7, 3, col, 10); }
  stem(g, pts, r.range(13, 18), r.range(5, 7), col, 14);
  // bark flecks
  for (let k = 0; k < 60; k++) { const p = ptAt(pts, r()); g.fillStyle = hsl(col[0], col[1], col[2] + r.range(-10, 12), 0.5); g.fillRect(p[0] + r.range(-4, 4), p[1] + r.range(-4, 4), r.range(2, 6), 1.5); }
  // pale broken ends
  for (const e of [pts[0], pts[pts.length - 1]]) { g.fillStyle = hsl(40, 30, 55); g.beginPath(); g.ellipse(e[0], e[1], 3, 6, 0, 0, TAU); g.fill(); }
}
// ---- seed heads
function paintSeedHead(g, w, h, r, i) {
  const base = [w / 2, h - MARGIN - 1], top = [w / 2 + r.range(-12, 12), h * 0.08];
  const pts = curve(base, [w / 2 + r.range(-15, 15), h * 0.5], top, 20), col = [r.range(40, 50), r.range(30, 42), r.range(45, 55)];
  stem(g, pts, 5, 3, i === 2 ? [20, 40, 30] : col, 10);
  if (i === 0) { // drooping panicle (oat-like)
    for (let k = 0; k < 18; k++) { const t = r.range(0.0, 0.4), p = ptAt(pts, t * 0.5 + 0.5 + 0.5 * (1 - t) - 0.5), a = r.range(-1, 1) * 1.2 + PI * (r.chance(0.6) ? 1 : 0) * 0; const q = ptAt(pts, 1 - t); const ex = clamp(q[0] + Math.sin(a) * r.range(20, 55), 12, w - 12), ey = q[1] + r.range(10, 50);
      g.strokeStyle = hsl(col[0], col[1], col[2] - 5); g.lineWidth = 1.8; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[0] + (ex - q[0]) * 0.5, q[1] - 10, ex, ey); g.stroke();
      g.fillStyle = hsl(col[0] + r.range(-4, 4), col[1], col[2] + r.range(0, 12)); g.beginPath(); g.ellipse(ex, ey + 6, 4.5, 10, r.range(-0.3, 0.3), 0, TAU); g.fill(); }
  } else if (i === 1) { // dense spike (timothy / foxtail)
    for (let k = 0; k < 220; k++) { const t = r.range(0.72, 1), p = ptAt(pts, t), wd = 9 * Math.sin(PI * (t - 0.72) / 0.28 * 0.9 + 0.2); g.fillStyle = hsl(col[0] + r.range(-6, 6), col[1] + 5, col[2] + r.range(-10, 10)); g.beginPath(); g.ellipse(p[0] + r.range(-wd, wd), p[1], 2.6, 4, r.range(-0.5, 0.5), 0, TAU); g.fill(); }
  } else { // dock: rusty seed clusters in whorls on the upper stalk
    for (let k = 0; k < 14; k++) { const t = 0.45 + k / 14 * 0.55, p = ptAt(pts, t); for (let m = 0; m < 9; m++) { g.fillStyle = hsl(r.range(10, 22), r.range(45, 60), r.range(22, 34)); g.beginPath(); g.arc(p[0] + r.range(-12, 12) * (1 - t * 0.4), p[1] + r.range(-5, 5), r.range(3, 4.5), 0, TAU); g.fill(); } }
  }
}
// ---- moss cushion seen edge-on
function paintMossTuft(g, w, h, r, i) {
  const base = h - MARGIN - 1, bumps = Array.from({ length: 5 }, () => [r.range(0.15, 0.85) * w, r.range(0.35, 0.75) * h, r.range(0.12, 0.25) * w]);
  const H = (x) => { let m = 0; for (const [bx, bh, bw] of bumps) { const d = (x - bx) / bw; if (Math.abs(d) < 1) m = Math.max(m, bh * Math.sqrt(1 - d * d)); } return m; };
  const hue = i ? 72 : 88;
  for (let k = 0; k < 900; k++) {
    const x = r.range(MARGIN + 4, w - MARGIN - 4), top = H(x); if (top < 6) continue;
    const yt = base - top * r.range(0.7, 1.05), lean = r.range(-0.3, 0.3);
    g.strokeStyle = hsl(hue + r.range(-10, 10), r.range(40, 60), lerp(12, 30, (base - yt) / (h * 0.8)) + r.range(-4, 4)); g.lineWidth = r.range(2, 3.4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + lean * 10, (base + yt) / 2, x + lean * 20, Math.max(MARGIN + 3, yt)); g.stroke();
  }
}
// ---- hanging vine strand (top anchored)
function paintVine(g, w, h, r, i) {
  const pts = []; const amp = w * 0.12, ph = r() * TAU;
  for (let k = 0; k <= 40; k++) { const t = k / 40; pts.push([w / 2 + Math.sin(t * 7 + ph) * amp * t + r.range(-1, 1), MARGIN + 2 + t * (h - 2 * MARGIN - 30)]); }
  stem(g, pts, 5, 2.4, [35, 25, 26], 8);
  const n = 30;
  for (let k = 0; k < n; k++) {
    if (r.chance(0.15)) continue;
    const t = clamp(0.04 + (k + r.range(-0.45, 0.45)) / n * 0.92, 0.02, 0.97), p = ptAt(pts, t), side = r.chance(0.8) ? (k % 2 ? 1 : -1) : (k % 2 ? -1 : 1), a = PI + side * r.range(0.7, 1.8);   // leaves hang down-sideways
    const kind = i === 2 ? 'ivy' : null;
    const st = kind ? leafStyle('ivy', r, { young: t > 0.7 }) : { shape: SHAPES.heart(r), col: PAL[t > 0.7 ? 'greenLight' : 'green'](r), veinLift: 12, yellow: r.chance(0.12) ? 0.5 : 0, holes: r.chance(0.15) ? 1 : 0, petCol: [60, 30, 26] };
    st.sx = r.range(0.6, 1); st.flip = r.chance(0.5); st.petFrom = p;
    const len = w * r.range(0.24, 0.42) * lerp(1, 0.65, t);
    leafFit(g, w, h, p[0] + Math.sin(a) * w * 0.06, p[1] - Math.cos(a) * w * 0.06, a + side * 0.2, len, st, r);
  }
  // curling tendril at the end
  const e = pts[pts.length - 1]; g.strokeStyle = hsl(70, 30, 30); g.lineWidth = 2.6; g.beginPath(); g.moveTo(e[0], e[1]);
  for (let k = 0; k < 30; k++) { const t = k / 30, rad = 12 * (1 - t); g.lineTo(e[0] + Math.sin(t * 10) * rad, e[1] + 4 + t * 22 - Math.cos(t * 10) * rad * 0.5); } g.stroke();
}
// ---- hanging roots (legacy 'roots', top anchored)
function paintRoots(g, w, h, r) {
  const rec = (x, y, ang, len, wd, depth) => {
    const pts = [[x, y]]; let a = ang, px = x, py = y;
    for (let k = 1; k <= 14; k++) { a += r.range(-0.15, 0.15); a = clamp(a, PI - 0.5, PI + 0.5); px += Math.sin(a) * len / 14; py -= Math.cos(a) * len / 14; px = clamp(px, MARGIN + 3, w - MARGIN - 3); py = Math.min(py, h - MARGIN - 3); pts.push([px, py]); }
    stem(g, pts, wd, Math.max(2.2, wd * 0.35), [r.range(22, 32), r.range(18, 28), r.range(20, 28)], 10);
    // root hairs
    g.strokeStyle = hsl(30, 18, 35, 0.6); g.lineWidth = 1.3;
    for (let k = 0; k < len / 14; k++) { const p = ptAt(pts, r()), aa = r.range(-1, 1) * 2; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + Math.cos(aa) * 8, p[1] + Math.abs(Math.sin(aa)) * 8); g.stroke(); }
    if (depth > 0) for (let k = 0; k < 2; k++) { const t = r.range(0.25, 0.8), p = ptAt(pts, t); rec(p[0], p[1], PI + (k ? 1 : -1) * r.range(0.15, 0.4), len * r.range(0.35, 0.6), Math.max(2.4, wd * 0.6), depth - 1); }
  };
  for (let k = 0; k < 4; k++) rec(w * r.range(0.3, 0.7), MARGIN + 2, PI + r.range(-0.2, 0.2), h * r.range(0.55, 0.95), r.range(7, 11), 2);
}
// ---- frayed cloth (legacy 'tatter')
function paintTatter(g, w, h, r) {
  const band = h * 0.35, pts = [[MARGIN, MARGIN], [w - MARGIN, MARGIN]];
  let x = w - MARGIN;
  while (x > MARGIN + 6) { const sw = r.range(10, 34), len = r.range(10, h - band - 20); pts.push([x, band + r.range(-6, 6)], [x - sw * 0.2, band + len], [x - sw * 0.8, band + len * r.range(0.8, 1.05)], [x - sw, band + r.range(-6, 6)]); x -= sw + r.range(0, 6); }
  pts.push([MARGIN, band]);
  g.fillStyle = hsl(40, 6, 74); path(g, pts.map(([a, b]) => [clamp(a, MARGIN, w - MARGIN), clamp(b, MARGIN, h - MARGIN - 2)])); g.fill();
  g.strokeStyle = hsl(40, 5, 70); g.lineWidth = 1.8; g.lineCap = 'round';
  for (let k = 0; k < 40; k++) { const p = pts[2 + Math.floor(r() * (pts.length - 3))]; if (p[1] < band + 10) continue; g.beginPath(); g.moveTo(p[0], p[1] - 3); g.lineTo(clamp(p[0] + r.range(-6, 6), 8, w - 8), Math.min(h - 8, p[1] + r.range(8, 30))); g.stroke(); }
  // weave + grime
  for (let k = 0; k < 120; k++) { g.fillStyle = hsl(35, 15, r.range(40, 70), 0.12); g.fillRect(r.range(0, w), r.range(0, h), r.range(10, 60), r.range(2, 10)); }
  g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,50,40,0)'); gr.addColorStop(1, 'rgba(60,50,40,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}
// ---- litter scatter (legacy litter1/2)
function paintLitter(g, w, h, r, i) {
  for (let k = 0; k < 3; k++) { const a = r() * PI, L = w * r.range(0.3, 0.55), cx = w * r.range(0.3, 0.7), cy = h * r.range(0.3, 0.7); stem(g, twigPath(r, cx - Math.cos(a) * L / 2, cy - Math.sin(a) * L / 2, cx + Math.cos(a) * L / 2, cy + Math.sin(a) * L / 2, 10, 8), 7, 3, [r.range(22, 32), 22, 24], 10); }
  const N = 44 + i * 8;
  for (let k = 0; k < N; k++) {
    const a = r() * TAU, d = Math.sqrt(r()) * w * 0.38, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d;
    const st = leafStyle('dead', r, { halfGreen: r.chance(0.08) }); st.petiole = 8; st.shadow = 0.45; st.col[2] *= 1.15;
    leafFit(g, w, h, x, y, r() * TAU, w * r.range(0.11, 0.17), st, r);
  }
}
// ---- fern clump (legacy 'fern')
function paintFernClump(g, w, h, r) {
  const base = [w / 2, h - MARGIN - 1], n = 9, order = Array.from({ length: n }, (_, k) => (k / (n - 1) - 0.5) * 2).sort(() => r() - 0.5);
  for (const s of order) {
    const L = h * r.range(0.55, 0.85) * (1 - Math.abs(s) * 0.25), a = s * 1.1;
    const tip = [clamp(base[0] + Math.sin(a) * L * 1.1, 20, w - 20), Math.max(MARGIN + 10, base[1] - Math.cos(a) * L * 0.9 + Math.abs(s) * L * 0.4)];
    const rach = curve(base, [base[0] + Math.sin(a) * L * 0.35, base[1] - L * 0.85], tip, 16);
    frond(g, rach, w * 0.1, [r.range(85, 100), r.range(40, 55), r.range(24, 32)], r, { pairs: 14, w0: 4 });
  }
}
// ---- broadleaf weed (legacy weed2): arching basal leaves + a stalk
function paintBroadWeed(g, w, h, r) {
  const base = [w / 2, h - MARGIN - 1];
  for (let k = 0; k < 6; k++) {
    const a = (k / 5 - 0.5) * 1.8 + r.range(-0.15, 0.15), st = { shape: SHAPES.dock(r), col: PAL.green(r), veinLift: 14, petiole: h * 0.12, yellow: r.chance(0.3) ? 0.4 : 0, holes: r.int(0, 2), bites: r.int(0, 1), sx: r.range(0.6, 1), shadow: 0.3, petCol: [10, 40, 30] };
    const len = h * r.range(0.45, 0.6);
    leafFit(g, w, h, base[0] + Math.sin(a) * st.petiole, base[1] - Math.cos(a) * st.petiole, a, len, st, r);
  }
}
// ---- single broad weed leaf (dock / plantain), petiole at bottom
function paintWeedLeaf(g, w, h, r, i) { const kind = i === 1 ? 'plantain' : 'dock'; const st = { shape: SHAPES[kind](r), col: PAL[i === 2 ? 'greenLight' : 'green'](r), veinLift: 14, yellow: i === 2 ? 0.5 : 0.1, holes: r.int(0, 2), bites: r.int(0, 1), petCol: i === 0 ? [355, 40, 30] : [80, 30, 30], spots: r.int(0, 2) };
  let y0 = 1e9, y1 = -1e9, x1 = 0; for (const p of st.shape.pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); x1 = Math.max(x1, Math.abs(p[0])); }
  const len = Math.min((h - 2 * MARGIN) * 0.8 / (y1 - y0), (w / 2 - MARGIN - 4) / x1), jy = MARGIN + 3 - len * y0; st.petiole = h - MARGIN - 2 - jy; st.shadow = 0;
  leaf(g, w / 2, jy, 0, len, st, r); }

function dispatch(name) {
  const m = name.match(/^([a-z]+)(\d*)$/), base = m[1], i = m[2] ? +m[2] - 1 : 0;
  switch (base) {
    case 'ivy': return paintIvyCluster;
    case 'foliage': return paintFoliageClump;
    case 'litter': return paintLitter;
    case 'weed': return [(g, w, h, r) => paintTuft(g, w, h, r, { n: 34 }), paintBroadWeed, (g, w, h, r, ii) => { paintTuft(g, w, h, r, { n: 22, dry: 0.4, lmax: 0.7 }); for (let k = 0; k < 3; k++) { g.save(); g.translate(w * (0.3 + k * 0.2), 0); g.scale(0.55, 1); g.translate(-w / 2, 0); paintSeedHead(g, w, h, r, 0); g.restore(); } }][i];
    case 'fern': return paintFernClump;
    case 'roots': return paintRoots;
    case 'tatter': return paintTatter;
    case 'ivyleaf': return paintSingle('ivy', { young: i === 6, dyingP: i === 7 ? 1 : 0, adultP: i >= 4 && i < 6 ? 1 : 0, style: (r) => (i < 4 ? { spots: 0, holes: i === 3 ? 1 : 0, yellow: 0 } : {}) });
    case 'beech': return paintSingle(i === 3 ? 'elm' : 'beech', { pal: i === 2 ? 'greenLight' : i === 3 ? 'green' : 'green', pet: 0.1 });
    case 'oak': return paintSingle('oak', { pal: 'green', pet: 0.08 });
    case 'maple': return paintSingle('maple', { pal: i ? 'autumn' : 'green', pet: 0.25 });
    case 'birch': return paintSingle('birch', { pal: i ? 'greenLight' : 'green', pet: 0.2 });
    case 'ivysprig': return paintIvySprig;
    case 'ivytip': return (g, w, h, r, ii) => paintIvySprig(g, w, h, r, 6 + ii);
    case 'spraybeech': return paintSpray(i === 3 ? 'elm' : 'beech', i % 2 ? 'mix' : 'green');
    case 'sprayoak': return paintSpray('oak', i ? 'mix' : 'green');
    case 'spraybirch': return paintSpray('birch', i ? 'greenLight' : 'green');
    case 'sprayautumn': return paintSpray(i ? 'maple' : 'beech', 'autumn');
    case 'bare': return paintBare;
    case 'grass': return (g, w, h, r) => paintTuft(g, w, h, r, [{ n: 46 }, { n: 40, dry: 0.3 }, { n: 34, dry: 0.85, wmin: 4, wmax: 7 }, { n: 22, lmin: 0.3, lmax: 0.7, spread: 1.0 }][i]);
    case 'blade': return (g, w, h, r) => { const [c, tc] = grassCol(r, i === 2 ? 1 : 0); blade(g, [w / 2, h - MARGIN - 1], [w / 2 + r.range(-6, 6), h * 0.5], [w / 2 + r.range(-10, 10), MARGIN + 4], w * 0.42, c, tc, r); };
    case 'frond': return (g, w, h, r) => { const rach = curve([w / 2, h - MARGIN - 1], [w / 2 + r.range(-8, 8), h * 0.5], [w / 2 + r.range(-12, 12), MARGIN + 8], 24); frond(g, rach, w * 0.46, i === 2 ? [r.range(60, 70), 45, 34] : [r.range(88, 100), r.range(42, 55), r.range(24, 30)], r, { pairs: 22, w0: 7, ang: 1.25 }); };
    case 'seedhead': return paintSeedHead;
    case 'weedleaf': return paintWeedLeaf;
    case 'mosstuft': return paintMossTuft;
    case 'deadleaf': return paintDeadLeaf;
    case 'twig': return paintTwig;
    case 'vine': return paintVine;
  }
  return null;
}

// ===================================================================== post: grain + colour bleed
function post(img, w, h, seed) {
  const d = img.data, N = noiseTex(), ox = seed & 255, oy = (seed >>> 8) & 255, n = w * h;
  // grain on solid texels
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    if (d[p + 3] < 8) continue;
    const g = 0.86 + 0.28 * N[((y + oy) & 255) * 256 + ((x + ox) & 255)] + (N[((y * 7 + ox) & 255) * 256 + ((x * 7 + oy) & 255)] - 0.5) * 0.08;
    d[p] = d[p] * g; d[p + 1] = d[p + 1] * g; d[p + 2] = d[p + 2] * g;
  }
  // push-pull fill: colour of solid texels spreads under every non-solid texel
  const levels = [];
  let W = new Float32Array(n), C = new Float32Array(n * 3), lw = w, lh = h;
  for (let i = 0; i < n; i++) if (d[i * 4 + 3] >= SOLID) { W[i] = 1; C[i * 3] = d[i * 4]; C[i * 3 + 1] = d[i * 4 + 1]; C[i * 3 + 2] = d[i * 4 + 2]; }
  levels.push({ W, C, w: lw, h: lh });
  while (lw > 1 || lh > 1) {
    const nw = Math.max(1, lw >> 1), nh = Math.max(1, lh >> 1), W2 = new Float32Array(nw * nh), C2 = new Float32Array(nw * nh * 3), P = levels[levels.length - 1];
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      let sw = 0, s0 = 0, s1 = 0, s2 = 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const xx = Math.min(lw - 1, x * 2 + i), yy = Math.min(lh - 1, y * 2 + j), q = yy * lw + xx; sw += P.W[q]; s0 += P.C[q * 3]; s1 += P.C[q * 3 + 1]; s2 += P.C[q * 3 + 2]; }
      const o = y * nw + x, k = sw > 1 ? 1 / sw : 1; W2[o] = Math.min(1, sw); C2[o * 3] = s0 * k; C2[o * 3 + 1] = s1 * k; C2[o * 3 + 2] = s2 * k;
    }
    levels.push({ W: W2, C: C2, w: nw, h: nh }); lw = nw; lh = nh;
  }
  for (let L = levels.length - 2; L >= 0; L--) {
    const F = levels[L], P = levels[L + 1];
    for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) {
      const o = y * F.w + x, wf = F.W[o]; if (wf >= 1) continue;
      const q = Math.min(P.h - 1, y >> 1) * P.w + Math.min(P.w - 1, x >> 1), pw = P.W[q] > 0 ? 1 / P.W[q] : 0, k = 1 - wf;
      // F.C holds premultiplied-by-weight colour; P.C likewise (weight ≤ 1)
      F.C[o * 3] += k * P.C[q * 3] * pw; F.C[o * 3 + 1] += k * P.C[q * 3 + 1] * pw; F.C[o * 3 + 2] += k * P.C[q * 3 + 2] * pw; F.W[o] = 1;
    }
  }
  const F = levels[0];
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (d[p + 3] < SOLID) { d[p] = F.C[i * 3]; d[p + 1] = F.C[i * 3 + 1]; d[p + 2] = F.C[i * 3 + 2]; if (d[p + 3] < ALPHA_FLOOR) d[p + 3] = ALPHA_FLOOR; }
  }
}

export function paintCutoutRegion(name) {
  const rect = CUTOUT_ATLAS[name], fn = dispatch(name); if (!fn) return null;
  const c = mk(rect.w, rect.h), g = c.getContext('2d', { willReadFrequently: true }), seed = hashStr(name), m = name.match(/(\d+)$/);
  fn(g, rect.w, rect.h, RNG(seed), m ? +m[1] - 1 : 0);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  const w = rect.w, h = rect.h;
  g.clearRect(0, 0, w, MARGIN); g.clearRect(0, h - MARGIN, w, MARGIN); g.clearRect(0, 0, MARGIN, h); g.clearRect(w - MARGIN, 0, MARGIN, h);
  const img = g.getImageData(0, 0, w, h); post(img, w, h, seed);
  return img;
}

export function paintCutoutAtlas(canvas) {
  canvas.width = CUTOUT_SIZE; canvas.height = CUTOUT_SIZE;
  const g = canvas.getContext('2d'); g.clearRect(0, 0, CUTOUT_SIZE, CUTOUT_SIZE);
  for (const [name, rect] of Object.entries(CUTOUT_ATLAS)) { const img = paintCutoutRegion(name); if (img) g.putImageData(img, rect.x, rect.y); }
  return canvas;
}
