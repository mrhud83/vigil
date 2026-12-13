// src/atlas.js — procedural texture atlases for "Hollow Sun", painted with Canvas 2D.
//   paintDecalAtlas(canvas)  → DECAL_SIZE²  (engraved / bronze masks: white + alpha=depth; paint: sRGB RGBA)
//   paintCutoutAtlas(canvas) → CUTOUT_SIZE² (alpha-tested foliage / cloth, sRGB)
// Everything is deterministic (seeded per region name) and synchronous. No images, no fonts.
// The script is an invented notation: stem + modifier + count mark on a strict unit grid.
import { DECAL_ATLAS, CUTOUT_ATLAS, DECAL_SIZE, CUTOUT_SIZE } from '../world/defs.js';

const TAU = Math.PI * 2, PI = Math.PI, UP = -Math.PI / 2;
const MARGIN = 6;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- kinds (for viewers / tools)
export function decalKind(name) {
  if (/^(graf|streak|blot|mosspatch)/.test(name)) return 'paint';
  if (/^(medallion|inlayband)/.test(name)) return 'bronze';
  return 'engraved';
}

// ---------------------------------------------------------------- PRNG / noise
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += f(); return (s - 2) * 1.732; };
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}
function Noise(seed) {
  const r = RNG(seed), perm = new Uint8Array(512), val = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; val[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const a = val[perm[X + perm[Y]]], b = val[perm[X + 1 + perm[Y]]], c = val[perm[X + perm[Y + 1]]], d = val[perm[X + 1 + perm[Y + 1]]];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, o = 4) => { let s = 0, amp = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += amp * n2(x * f + i * 17.3, y * f - i * 9.1); t += amp; amp *= 0.5; f *= 2.03; } return s / t; };
  return { n2, fbm };
}

// ---------------------------------------------------------------- canvas plumbing
function mk(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  return new OffscreenCanvas(w, h);
}
const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });

function runRegion(atlas, rect, name, fn) {
  const c = mk(rect.w, rect.h), g = ctx2d(c);
  fn(g, rect.w, rect.h, RNG(hashStr(name)), name);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const w = rect.w, h = rect.h, M = MARGIN;
  g.clearRect(0, 0, w, M); g.clearRect(0, h - M, w, M); g.clearRect(0, 0, M, h); g.clearRect(w - M, 0, M, h);
  atlas.drawImage(c, rect.x, rect.y);
}

// separable box blur (2 passes ≈ triangle/gaussian) on a Float32 field, in place
function boxBlur(a, w, h, r, passes = 2) {
  if (r < 1) return a;
  const b = new Float32Array(w * h), inv = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let i = -r; i <= r; i++) s += a[o + (i < 0 ? 0 : i >= w ? w - 1 : i)];
      for (let x = 0; x < w; x++) { b[o + x] = s * inv; const xa = x + r + 1, xr = x - r; s += a[o + (xa < w ? xa : w - 1)] - a[o + (xr > 0 ? xr : 0)]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += b[(i < 0 ? 0 : i >= h ? h - 1 : i) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = s * inv; const ya = y + r + 1, yr = y - r; s += b[(ya < h ? ya : h - 1) * w + x] - b[(yr > 0 ? yr : 0) * w + x]; }
    }
  }
  return a;
}

// write a per-pixel RGBA function into the context (fn(x,y,out) → out=[r,g,b,a(0..1)])
function pixels(g, w, h, fn) {
  const img = g.createImageData(w, h), d = img.data, out = [0, 0, 0, 0];
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    out[3] = 0; fn(x, y, out);
    if (out[3] <= 0) continue;
    d[p] = out[0]; d[p + 1] = out[1]; d[p + 2] = out[2]; d[p + 3] = clamp(out[3]) * 255;
  }
  g.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------- engraving primitives (any transform)
function eng(g) { g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.miterLimit = 6; g.setLineDash([]); g.globalAlpha = 1; }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
function disc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function seg(g, x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
function arc(g, x, y, r, a0, a1) { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); }
function poly(g, pts, close = false, fill = false) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); fill ? g.fill() : g.stroke(); }
function lune(g, x, y, R, dx, dy, R2) { g.beginPath(); g.arc(x, y, R, 0, TAU); g.moveTo(x + dx + R2, y + dy); g.arc(x + dx, y + dy, R2, 0, TAU); g.fill('evenodd'); }
function phase(g, x, y, r, p) { // lit lune: p=1 thin crescent → 0 half → -1 full
  g.beginPath(); g.arc(x, y, r, -PI / 2, PI / 2, false);
  g.ellipse(x, y, Math.max(1e-4, Math.abs(p) * r), r, 0, PI / 2, -PI / 2, p > 0); g.closePath(); g.fill();
}
function radial(g, cx, cy, a, r0, r1) { const c = Math.cos(a), s = Math.sin(a); seg(g, cx + c * r0, cy + s * r0, cx + c * r1, cy + s * r1); }
function polar(cx, cy, a, r) { return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
function erase(g, fn) { g.save(); g.globalCompositeOperation = 'destination-out'; fn(); g.restore(); }

// invented numeral: one bar per four, one dot per unit remainder, laid along local +x
function numeral(g, n, x, y, u, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); g.lineWidth = u * 0.55;
  let t = u * 0.5;
  for (let i = 0; i < Math.floor(n / 4); i++) { seg(g, t, -u * 1.15, t, u * 1.15); t += u * 1.35; }
  for (let i = 0; i < n % 4; i++) { disc(g, t + u * 0.2, 0, u * 0.42); t += u * 1.25; }
  g.restore();
}

// ---------------------------------------------------------------- the glyph system
// unit cell: x∈[-.5,.5], main zone y∈[-.5,.5], count band y∈[.55,.78]
const STEMS = ['ring', 'half', 'rings', 'dotring', 'phase', 'dome', 'square', 'stave', 'chevrons', 'gate', 'arcpair', 'quadrant', 'eclipse'];
const STEM_W = [3, 3, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 1];
const ROUND = new Set(['ring', 'half', 'rings', 'dotring', 'phase', 'eclipse']);
const MODS = ['axis', 'ticks', 'orbit', 'lintel', 'plinth', 'cap', 'side', 'hbar', 'none', 'axis', 'ticks'];

function makeGlyph(r, stem) {
  if (!stem) { let t = r() * STEM_W.reduce((a, b) => a + b, 0), i = 0; while ((t -= STEM_W[i]) > 0) i++; stem = STEMS[i]; }
  let mod = r.pick(MODS);
  if (mod === 'ticks' && !ROUND.has(stem)) mod = r.pick(['side', 'lintel', 'cap']);
  if (mod === 'hbar' && (ROUND.has(stem) || stem === 'stave')) mod = 'plinth';
  if (stem === 'stave' && mod === 'axis') mod = 'cap';
  if (stem === 'dome' && mod === 'plinth') mod = 'lintel';
  if (stem === 'quadrant' && (mod === 'axis' || mod === 'hbar')) mod = 'orbit';
  if (stem === 'gate' && mod === 'lintel') mod = 'plinth';
  const ct = r.pick(['dots', 'dots', 'ticks', 'bars', 'none', 'dots']);
  const n = ct === 'none' ? 0 : ct === 'bars' ? r.int(1, 2) : r.int(1, 4);
  return { stem, mod, ct, n, v: r.int(0, 3), p: r.pick([-0.7, -0.35, 0.35, 0.7]), k: r.pick([3, 4, 5, 6, 8]), a: r.range(-2.5, -0.7) };
}
const glyphKey = (G) => [G.stem, G.mod, G.ct, G.n, G.v].join('.');

function drawGlyph(g, G, x, y, s, W = 0.08, rot = 0) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); g.lineWidth = W;
  const dr = W * 0.95, v = G.v;
  switch (G.stem) {
    case 'ring': { const a = UP + v * PI / 2 + 0.6; arc(g, 0, 0, 0.28, a + 0.42, a - 0.42 + TAU); disc(g, Math.cos(a) * 0.28, Math.sin(a) * 0.28, dr * 1.15); break; }
    case 'half': { circ(g, 0, 0, 0.28); const a0 = v * PI / 2; g.beginPath(); g.arc(0, 0, 0.28, a0, a0 + PI); g.closePath(); g.fill(); break; }
    case 'rings': circ(g, 0, 0, 0.28); if (v % 2) disc(g, 0, 0, 0.11); else circ(g, 0, 0, 0.125); break;
    case 'dotring': { circ(g, 0, 0, 0.28); const a = PI * (0.25 + 0.5 * v); disc(g, Math.cos(a) * 0.12, Math.sin(a) * 0.12, dr * 1.3); break; }
    case 'phase': { g.lineWidth = W * 0.55; circ(g, 0, 0, 0.28); g.lineWidth = W; g.save(); if (v % 2) g.scale(-1, 1); phase(g, 0, 0, 0.28, G.p); g.restore(); break; }
    case 'dome': arc(g, 0, 0.14, 0.3, PI, TAU); seg(g, -0.4, 0.14, 0.4, 0.14); if (v % 2) disc(g, 0, -0.03, dr * 1.15); else seg(g, 0, 0.14, 0, -0.16); break;
    case 'square':
      g.strokeRect(-0.27, -0.27, 0.54, 0.54);
      if (v === 0) g.strokeRect(-0.1, -0.1, 0.2, 0.2);
      else if (v === 1) g.fillRect(-0.09, -0.09, 0.18, 0.18);
      else if (v === 2) poly(g, [[0, -0.15], [0.15, 0], [0, 0.15], [-0.15, 0]], true);
      else g.fillRect(-0.27, -0.27, 0.27, 0.27);
      break;
    case 'stave': seg(g, 0, -0.25, 0, 0.42); circ(g, 0, -0.35, 0.1); seg(g, -0.18, 0.42, 0.18, 0.42); disc(g, -0.16, 0.08, dr); if (v % 2) disc(g, 0.16, 0.08, dr); break;
    case 'chevrons': {
      const d = v % 2 ? 1 : -1;
      for (const yy of [-0.13, 0.13]) poly(g, [[-0.3, yy - 0.12 * d], [0, yy + 0.12 * d], [0.3, yy - 0.12 * d]]);
      if (v >= 2) disc(g, 0, d < 0 ? 0.36 : -0.36, dr);
      break;
    }
    case 'gate': seg(g, -0.4, -0.3, 0.4, -0.3); seg(g, -0.22, -0.3, -0.22, 0.34); seg(g, 0.22, -0.3, 0.22, 0.34); if (v % 2) disc(g, 0, 0.06, dr * 1.2); else seg(g, 0, -0.02, 0, 0.34); break;
    case 'arcpair': arc(g, -0.44, 0, 0.32, -0.85, 0.85); arc(g, 0.44, 0, 0.32, PI - 0.85, PI + 0.85); if (v % 2) disc(g, 0, 0, dr * 1.15); else seg(g, 0, -0.18, 0, 0.18); break;
    case 'quadrant': {
      g.save(); if (v & 1) g.scale(-1, 1); if (v & 2) g.scale(1, -1);
      poly(g, [[0.32, 0.3], [-0.3, 0.3], [-0.3, -0.32]]); arc(g, -0.3, 0.3, 0.5, -PI / 2, 0);
      const a = -0.78; seg(g, -0.3, 0.3, -0.3 + Math.cos(a) * 0.5, 0.3 + Math.sin(a) * 0.5); disc(g, -0.3 + Math.cos(a) * 0.3, 0.3 + Math.sin(a) * 0.3, dr * 1.2);
      g.restore(); break;
    }
    case 'eclipse': circ(g, 0, 0, 0.3); lune(g, 0, 0, 0.21, -0.03, -0.025, 0.13); break;
  }
  switch (G.mod) {
    case 'axis': // round stems are pierced but never crossed (a crossed ring reads as a real letter)
      if (ROUND.has(G.stem)) { seg(g, 0, -0.5, 0, -0.33); seg(g, 0, 0.33, 0, 0.5); if (v % 2) disc(g, 0, -0.5, dr * 0.9); } else seg(g, 0, -0.48, 0, 0.48); break;
    case 'ticks': for (let i = 0; i < G.k; i++) radial(g, 0, 0, UP + i * TAU / G.k, 0.36, 0.47); break;
    case 'orbit': circ(g, Math.cos(G.a) * 0.41, Math.sin(G.a) * 0.41, 0.06); arc(g, 0, 0, 0.41, G.a + 0.3, G.a + 1.05); break;
    case 'lintel': seg(g, -0.42, -0.45, 0.42, -0.45); break;
    case 'plinth': seg(g, -0.25, 0.39, 0.25, 0.39); seg(g, -0.42, 0.48, 0.42, 0.48); break;
    case 'cap': poly(g, [[-0.2, -0.35], [0, -0.47], [0.2, -0.35]]); break;
    case 'side': seg(g, 0.45, -0.42, 0.45, 0.42); seg(g, 0.35, 0, 0.45, 0); break;
    case 'hbar': seg(g, -0.48, 0, 0.48, 0); break;
  }
  const cy = G.mod === 'plinth' ? 0.66 : 0.63, n = G.n;
  if (G.ct === 'dots') { const sp = Math.max(0.17, W * 2.5); for (let i = 0; i < n; i++) disc(g, (i - (n - 1) / 2) * sp, cy + 0.04, dr); }
  else if (G.ct === 'ticks') { const sp = Math.max(0.12, W * 1.8); for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * sp; seg(g, xx, cy - 0.04, xx, cy + 0.13); } }
  else if (G.ct === 'bars') { const sp = Math.max(0.12, W * 1.8); for (let i = 0; i < n; i++) seg(g, -0.15, cy + i * sp, 0.15, cy + i * sp); }
  g.restore();
}

let LEX = null;
function lexicon() {
  if (LEX) return LEX;
  const r = RNG(0x5eed51), seen = new Set(); LEX = [];
  for (let guard = 0; LEX.length < 56 && guard < 4000; guard++) {
    const G = makeGlyph(r); if (G.stem === 'eclipse') continue;
    const k = glyphKey(G); if (seen.has(k)) continue; seen.add(k); LEX.push(G);
  }
  return LEX;
}
const lexPick = (r) => { const L = lexicon(); return L[Math.floor(L.length * Math.pow(r(), 1.35))]; };
const ECLIPSE = { stem: 'eclipse', mod: 'ticks', ct: 'none', n: 0, v: 0, p: 0, k: 8, a: 0 };

// capital: framed sign. style 0 = double square, 1 = ring with ticks
function drawCapital(g, G, x, y, size, W = 0.08, style = 0) {
  const S = size / 2;
  g.save(); g.translate(x, y);
  if (style === 0) {
    g.lineWidth = size * 0.055; g.strokeRect(-S, -S, size, size);
    g.lineWidth = size * 0.022; g.strokeRect(-S * 0.82, -S * 0.82, size * 0.82, size * 0.82);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) disc(g, sx * S * 0.91, sy * S * 0.91, size * 0.022);
  } else {
    g.lineWidth = size * 0.05; circ(g, 0, 0, S * 0.94);
    g.lineWidth = size * 0.022; for (let i = 0; i < 12; i++) radial(g, 0, 0, UP + i * TAU / 12, S * 0.78, S * (i % 3 ? 0.86 : 0.92));
  }
  g.restore();
  const s = size * (style === 0 ? 0.54 : 0.5);
  drawGlyph(g, G, x, y - s * 0.14, s, W);
}

// ---------------------------------------------------------------- weathering + engrave finishing
function blobPath(g, x, y, rad, r, k = 7) {
  g.beginPath();
  for (let i = 0; i < k; i++) { const a = (i / k) * TAU + r.range(-0.3, 0.3), rr = rad * r.range(0.5, 1.15); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath();
}
function crackPath(w, h, r, scale) {
  const side = r.int(0, 3); let x, y, a;
  if (side === 0) { x = r.range(0.1, 0.9) * w; y = 0; a = PI / 2; } else if (side === 1) { x = w; y = r.range(0.1, 0.9) * h; a = PI; }
  else if (side === 2) { x = r.range(0.1, 0.9) * w; y = h; a = -PI / 2; } else { x = 0; y = r.range(0.1, 0.9) * h; a = 0; }
  a += r.range(-0.6, 0.6); const a0 = a, pts = [[x, y]], maxL = r.range(0.4, 1.1) * Math.max(w, h); let L = 0;
  while (L < maxL) { a += r.range(-0.55, 0.55) + (a0 - a) * 0.15; const st = r.range(5, 16) * scale; x += Math.cos(a) * st; y += Math.sin(a) * st; L += st; pts.push([x, y]); if (x < -5 || y < -5 || x > w + 5 || y > h + 5) break; }
  return pts;
}
function weatherMarks(g, w, h, r, o) {
  const wear = o.wear, scale = o.scale ?? 1;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineCap = 'round';
  g.globalCompositeOperation = 'destination-out';
  const nn = Math.round((w * h) / 1100 * wear * (o.nicks ?? 1));
  for (let i = 0; i < nn; i++) { g.globalAlpha = r.range(0.35, 1); blobPath(g, r() * w, r() * h, r.range(0.8, 3.0) * scale, r, 5); g.fill(); }
  const nc = o.chunks ?? Math.round(r.range(1, 3) * wear * Math.sqrt(w * h) / 300);
  for (let i = 0; i < nc; i++) { g.globalAlpha = r.range(0.55, 0.95); blobPath(g, r() * w, r() * h, r.range(6, 20) * scale * (o.chunkSize ?? 1), r, 9); g.fill(); }
  const ncr = o.cracks ?? Math.round(r.range(1, 2.5) * wear);
  for (let i = 0; i < ncr; i++) {
    const pts = crackPath(w, h, r, scale);
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.5; g.lineWidth = 2.6 * scale; poly(g, pts);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.55; g.lineWidth = 1.0 * scale; poly(g, pts);
  }
  g.restore();
}
// o: { blur, wear, scale, depthNoise, nicks, chunks, chunkSize, cracks }
function engraveFinish(g, w, h, r, o = {}) {
  const wear = o.wear ?? 1, scale = o.scale ?? 1;
  if (wear > 0) weatherMarks(g, w, h, r, { ...o, wear, scale });
  const img = g.getImageData(0, 0, w, h), d = img.data;
  let A = new Float32Array(w * h);
  const nz = Noise(r.int(1, 1e9)), f1 = 1 / (34 * scale), f2 = 1 / (5 * scale), dn = o.depthNoise ?? 0.3;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const a = d[i * 4 + 3]; if (!a) continue;
    let v = a / 255;
    if (dn > 0) {
      v *= 1 - dn * (1 - nz.fbm(x * f1, y * f1, 3));
      const m = nz.n2(x * f2 + 50.5, y * f2 + 11.3); if (m > 0.8) v *= 1 - (m - 0.8) * 3.2 * wear;
    }
    A[i] = v;
  }
  A = boxBlur(A, w, h, o.blur ?? 2, 2);
  for (let i = 0, p = 0; i < A.length; i++, p += 4) { d[p] = d[p + 1] = d[p + 2] = 255; d[p + 3] = Math.min(255, A[i] * 1.06 * 255 + 0.5); }
  g.putImageData(img, 0, 0);
}

// ================================================================= ENGRAVED REGIONS
function paintGlyphRegion(g, w, h, r, idx) {
  eng(g);
  const stems = ['eclipse', 'ring', 'half', 'phase', 'dome', 'square', 'quadrant', 'rings', 'chevrons', 'stave', 'gate', 'arcpair', 'dotring', 'phase', 'square', 'ring'];
  const G = makeGlyph(r, stems[idx]);
  if (idx === 0) Object.assign(G, { mod: 'ticks', k: 8, ct: 'none', n: 0 });
  else if (G.mod === 'none') G.mod = ROUND.has(G.stem) ? 'axis' : 'plinth';
  if (idx > 0 && G.n === 0) { G.ct = 'dots'; G.n = 1 + (idx % 3); }
  const s = 120; drawGlyph(g, G, w / 2, h / 2 - s * 0.14 + 2, s, 0.095);
  engraveFinish(g, w, h, r, { blur: 2, wear: 0.6, chunks: r.int(0, 1), cracks: r.int(0, 1) });
}

function divider(g, style, x, yc, u) {
  if (style === 0) disc(g, x, yc, u * 0.9);
  else if (style === 1) { disc(g, x, yc - u * 2.2, u * 0.85); disc(g, x, yc + u * 2.2, u * 0.85); }
  else { g.lineWidth = u * 0.9; seg(g, x, yc - u * 4.2, x, yc + u * 4.2); disc(g, x, yc - u * 5.6, u * 0.75); disc(g, x, yc + u * 5.6, u * 0.75); }
}

function friezeFrame(g, w, h) {
  const L = 16, R = w - 16, yT = 22, yB = h - 22;
  g.lineWidth = 8; seg(g, L, yT, R, yT); seg(g, L, yB, R, yB);
  g.lineWidth = 3; seg(g, L + 14, yT + 13, R - 14, yT + 13); seg(g, L + 14, yB - 13, R - 14, yB - 13);
  g.lineWidth = 8; seg(g, L + 4, yT - 4, L + 4, yB + 4); seg(g, R - 4, yT - 4, R - 4, yB + 4);
  g.lineWidth = 3; seg(g, L + 14, yT + 13, L + 14, yB - 13); seg(g, R - 14, yT + 13, R - 14, yB - 13);
  return { L, R, yT, yB };
}
function paintFrieze(g, w, h, r, idx) {
  eng(g);
  const { L, R, yT, yB } = friezeFrame(g, w, h), yc = h / 2;
  const s = 84, W = 0.088, gy = yT + 13 + 14 + s * 0.5 - 4;
  const capital = (x, G, style) => { const sz = yB - yT - 30; erase(g, () => g.fillRect(x - 6, yT + 6, sz + 12, yB - yT - 12)); drawCapital(g, G, x + sz / 2, yc, sz, 0.085, style); return x + sz; };
  let x = L + 34;
  if (idx === 2) { paintCountFrieze(g, w, h, r, { L, R, yT, yB, x, capital }); engraveFinish(g, w, h, r, { blur: 2, wear: 1 }); return; }
  x = capital(x, idx === 0 ? ECLIPSE : lexPick(r), idx) + 30;
  // words of 2–5 glyphs; every third word ends a "sentence" (bar divider); frieze2 gets a second capital mid-band
  const dstyle = idx === 0 ? 1 : 0;
  let words = 0, midCap = idx === 1;
  while (true) {
    const n = r.int(2, 5); if (x + n * s * 1.06 + 40 > R - 20) break;
    for (let i = 0; i < n; i++) { drawGlyph(g, lexPick(r), x + s * 0.5, gy, s, W); x += s * 1.06; }
    words++;
    divider(g, words % 3 === 0 ? 2 : dstyle, x + 16, yc, 7); x += 36;
    if (midCap && x > 1000) { x = capital(x + 4, lexPick(r), 1) + 30; midCap = false; }
  }
  engraveFinish(g, w, h, r, { blur: 2, wear: 1 });
}
// frieze3: the count — phase discs over tallies 1,2,3,… bundled in fours, then the hollow sun
function paintCountFrieze(g, w, h, r, F) {
  const { L, R, yT, yB, capital } = F, yc = h / 2;
  let x = capital(F.x, ECLIPSE, 1) + 26;
  divider(g, 2, x, yc, 7); x += 26;
  const top = yT + 13, bot = yB - 13, sp = 11;
  for (let n = 1; ; n++) {
    const bundles = Math.floor((n - 1) / 4), cw = n * sp + bundles * 9 + 26;
    if (x + cw > R - 300) break;
    g.lineWidth = 3; seg(g, x, top, x, bot);
    const cx = x + cw / 2;
    g.lineWidth = 3; circ(g, cx, top + 26, 15); phase(g, cx, top + 26, 15, 1 - 2 * ((n - 1) % 13) / 12);
    let tx = x + 13 + sp / 2; g.lineWidth = 5;
    for (let i = 0; i < n; i++) {
      seg(g, tx, top + 54, tx, bot - 22);
      if (i % 4 === 3 || i === n - 1) { const b0 = tx - (i % 4) * sp; if (i % 4 === 3) seg(g, b0 - 3, top + 52, tx + 3, top + 52); tx += 9; }
      tx += sp;
    }
    numeral(g, n, cx - (Math.floor(n / 4) * 1.35 + (n % 4) * 1.25) * 3, bot - 10, 5);
    x += cw;
  }
  g.lineWidth = 3; seg(g, x, top, x, bot);
  // the last cell is broken away; then the closing words
  erase(g, () => { g.globalAlpha = 0.9; blobPath(g, x - 30, yc + 10, 46, r, 11); g.fill(); });
  x += 30; divider(g, 2, x, yc, 7); x += 28;
  const s = 84;
  drawGlyph(g, ECLIPSE, x + s * 0.5, yT + 13 + 14 + s * 0.5 - 4, s, 0.088); x += s * 1.1;
  for (let i = 0; i < 2; i++) { drawGlyph(g, lexPick(r), x + s * 0.5, yT + 13 + 14 + s * 0.5 - 4, s, 0.088); x += s * 1.06; }
}

function steleFrame(g, w, h) {
  g.lineWidth = 6; g.strokeRect(16, 16, w - 32, h - 32);
  g.lineWidth = 2.5; g.strokeRect(26, 26, w - 52, h - 52);
}
function paintStele(g, w, h, r, idx) {
  eng(g); steleFrame(g, w, h);
  const cx = w / 2;
  if (idx === 0) { // decree: heading sign + five columns of text
    drawCapital(g, lexPick(r), cx, 112, 150, 0.085, 0);
    g.lineWidth = 5; seg(g, 40, 206, cx - 16, 206); seg(g, cx + 16, 206, w - 40, 206); disc(g, cx, 206, 6);
    const cols = 5, cw = (w - 64) / cols, s = 46;
    g.lineWidth = 2.5; for (let i = 1; i < cols; i++) seg(g, 32 + i * cw, 228, 32 + i * cw, 690);
    for (let c = 0; c < cols; c++) for (let j = 0; j < 7; j++) {
      const x = 32 + (c + 0.5) * cw, y = 252 + j * 64;
      if (r() < 0.12) { disc(g, x, y + 8, 4.5); continue; }
      drawGlyph(g, lexPick(r), x, y, s, 0.1);
    }
    for (let i = 0; i < 5; i++) numeral(g, 3 + i * 2, 50 + i * 60, 716, 4.5);
  } else if (idx === 1) { // ephemeris table
    const x0 = 34, x1 = w - 34, hy = 40, y0 = 96, y1 = h - 36, rows = 16, c0 = 66, cw = (x1 - x0 - c0) / 5, rh = (y1 - y0) / rows;
    drawGlyph(g, ECLIPSE, x0 + c0 / 2, hy + 14, 38, 0.1);
    for (let c = 0; c < 5; c++) drawGlyph(g, lexPick(r), x0 + c0 + (c + 0.5) * cw, hy + 10, 34, 0.11);
    g.lineWidth = 5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); seg(g, x0 + c0, y0, x0 + c0, y1);
    g.lineWidth = 2.2;
    for (let j = 1; j < rows; j++) seg(g, x0, y0 + j * rh, x1, y0 + j * rh);
    for (let c = 1; c < 5; c++) seg(g, x0 + c0 + c * cw, y0, x0 + c0 + c * cw, y1);
    const ph1 = r() * TAU, ph2 = r() * TAU;
    for (let j = 0; j < rows; j++) {
      const yy = y0 + (j + 0.5) * rh;
      g.lineWidth = 2; circ(g, x0 + 22, yy, 11); phase(g, x0 + 22, yy, 11, Math.cos(j * 0.42) * 0.95);
      numeral(g, (j % 7) + 1, x0 + 38, yy, 3.2);
      const t1 = 2.5 + 2.3 * Math.sin(j * 0.36 + ph1), t2 = 2.5 + 2.2 * Math.sin(j * 0.21 + ph2 + 1.3);
      disc(g, x0 + c0 + t1 * cw, yy, 6);
      g.lineWidth = 3; circ(g, x0 + c0 + t2 * cw, yy, 6);
      if (r() < 0.25) { const c = r.int(0, 4), n = r.int(1, 3); for (let k = 0; k < n; k++) disc(g, x0 + c0 + c * cw + 10 + k * 8, y0 + j * rh + 8, 2.6); }
    }
  } else if (idx === 2) { // diagram at top, text below
    const dy = 196, R = 140;
    g.lineWidth = 6; circ(g, cx, dy, R);
    g.lineWidth = 3; for (let i = 0; i < 72; i++) radial(g, cx, dy, UP + i * TAU / 72, R - (i % 6 ? 10 : 20), R - 2);
    g.lineWidth = 4; g.setLineDash([10, 8]); circ(g, cx, dy, 88); g.setLineDash([]);
    lune(g, cx, dy, 40, -9, -7, 28); g.lineWidth = 4; circ(g, cx, dy, 52);
    g.lineWidth = 5; seg(g, cx, dy - R - 18, cx, dy - 56); seg(g, cx, dy + 56, cx, dy + R + 18);
    const al = r.range(-0.5, 0.3);
    for (const [a, rad] of [[al, 88], [al + PI, 88], [al + 1.9, 120]]) { const [bx, by] = polar(cx, dy, a, rad); erase(g, () => disc(g, bx, by, 15)); disc(g, bx, by, 9); }
    g.lineWidth = 3; { const [ax, ay] = polar(cx, dy, al, R + 14), [bx, by] = polar(cx, dy, al + PI, R + 14); seg(g, ax, ay, bx, by); }
    g.lineWidth = 5; seg(g, 40, 372, w - 40, 372);
    const cols = 4, cw = (w - 64) / cols;
    for (let j = 0; j < 5; j++) for (let c = 0; c < cols; c++) { if (r() < 0.1) continue; drawGlyph(g, lexPick(r), 32 + (c + 0.5) * cw, 420 + j * 66, 50, 0.1); }
  } else { // scale / catalogue
    drawCapital(g, ECLIPSE, cx, 104, 136, 0.085, 1);
    const sx = 66, y0 = 206, y1 = 720;
    g.lineWidth = 5; seg(g, sx, y0, sx, y1);
    for (let y = y0, i = 0; y <= y1; y += 10.28, i++) { g.lineWidth = i % 5 ? 2.5 : 4; seg(g, sx - (i % 5 ? 9 : 18), y, sx, y); }
    const marks = [2, 7, 13, 18, 24, 31, 37, 44, 48];
    marks.forEach((m, k) => {
      const y = y0 + m * 10.28;
      g.lineWidth = 3; seg(g, sx + 4, y, sx + 40, y); disc(g, sx + 4, y, 5);
      drawGlyph(g, lexPick(r), sx + 70, y - 8, 40, 0.11);
      drawGlyph(g, lexPick(r), sx + 118, y - 8, 40, 0.11);
      numeral(g, k * 3 + 2, sx + 150, y - 2, 4.5);
    });
  }
  engraveFinish(g, w, h, r, { blur: 1, wear: 0.9, chunks: r.int(1, 3) });
}

// --- THE SIGN ---------------------------------------------------------------
function paintSigil(g, w, h, r) {
  eng(g);
  const cx = w / 2, cy = 712, R = 572;
  const gapA = UP + 0.62, gapW = 0.115;
  // outer heavy ring, broken
  g.lineWidth = 42; arc(g, cx, cy, R, gapA + gapW, gapA - gapW + TAU);
  g.lineWidth = 12; for (const s of [-1, 1]) radial(g, cx, cy, gapA + s * gapW, R - 46, R + 38);
  g.lineWidth = 8; arc(g, cx, cy, R - 48, gapA + gapW * 0.92, gapA - gapW * 0.92 + TAU);
  // the escaped body and its short track
  { const [bx, by] = polar(cx, cy, gapA, R + 74); disc(g, bx, by, 26); g.lineWidth = 5; arc(g, cx, cy, R + 74, gapA - 0.32, gapA - 0.075); g.setLineDash([8, 10]); arc(g, cx, cy, R + 74, gapA + 0.075, gapA + 0.3); g.setLineDash([]); }
  // graduations: 180 ticks of 2°
  const marked = new Set([7, 26, 41, 55, 72, 101, 118, 133, 152, 167]);
  for (let i = 0; i < 180; i++) {
    const a = UP + i * TAU / 180;
    let dA = Math.abs(((a - gapA + PI) % TAU + TAU) % TAU - PI); if (dA < gapW + 0.02) continue;
    const major = i % 15 === 0, mid = i % 5 === 0, mk = marked.has(i);
    g.lineWidth = major ? 10 : mk ? 8 : mid ? 6 : 3.5;
    radial(g, cx, cy, a, R - 64 - (mk ? 70 : major ? 58 : mid ? 36 : 18), R - 64);
    if (mk) { const [px, py] = polar(cx, cy, a, R + 34); disc(g, px, py, 8); }
  }
  g.lineWidth = 6; circ(g, cx, cy, R - 132);
  // annotation glyphs at the marked positions (top towards the rim)
  const lr = RNG(77);
  for (const i of marked) { const a = UP + i * TAU / 180; const [gx, gy] = polar(cx, cy, a, R - 178); drawGlyph(g, lexPick(lr), gx, gy, 62, 0.1, a + PI / 2); }
  // count marks outside the ring at the 30° majors
  for (let m = 1; m < 12; m++) {
    if (m === 6) continue; const a = UP + m * TAU / 12;
    let dA = Math.abs(((a - gapA + PI) % TAU + TAU) % TAU - PI); if (dA < gapW + 0.08) continue;
    const [px, py] = polar(cx, cy, a, R + 36); numeral(g, m, px, py, 10, a);
  }
  // satellites on a dashed orbit
  g.lineWidth = 5; g.setLineDash([22, 16]); circ(g, cx, cy, 300); g.setLineDash([]);
  { const [x1, y1] = polar(cx, cy, PI * 1.12, 300); erase(g, () => disc(g, x1, y1, 30)); disc(g, x1, y1, 19);
    const [x2, y2] = polar(cx, cy, PI * 1.78, 300); erase(g, () => disc(g, x2, y2, 30)); g.lineWidth = 6; circ(g, x2, y2, 17); disc(g, x2, y2, 5);
    const [x3, y3] = polar(cx, cy, PI * 0.36, 300); erase(g, () => disc(g, x3, y3, 30)); g.lineWidth = 3; circ(g, x3, y3, 18); phase(g, x3, y3, 18, 0.45); }
  // outer satellite arcs
  g.lineWidth = 5; arc(g, cx, cy, R + 112, PI * 0.9, PI * 1.08); { const [sx, sy] = polar(cx, cy, PI * 1.03, R + 112); disc(g, sx, sy, 13); }
  arc(g, cx, cy, R + 96, PI * 0.12, PI * 0.24); { const [sx, sy] = polar(cx, cy, PI * 0.17, R + 96); g.lineWidth = 5; circ(g, sx, sy, 12); }
  // axis: thin through the interior, heavy outside
  g.lineWidth = 9; seg(g, cx, cy - R + 64, cx, cy + R - 64);
  g.lineWidth = 16; seg(g, cx, cy - R, cx, cy - R + 64); seg(g, cx, cy + R - 64, cx, cy + R);
  g.lineWidth = 24; seg(g, cx, 70, cx, cy - R); seg(g, cx, cy + R, cx, 1326);
  disc(g, cx, 44, 20); disc(g, cx - 46, 44, 8); disc(g, cx + 46, 44, 8);
  // the hollow sun: a disc emptied by an off-centre void — a lopsided annulus, heavy at lower right
  const Rs = 232, ex = cx - 27, ey = cy - 21, Re = 176;
  // corona: short counted rays, every third one long
  for (let i = 0; i < 36; i++) { const a = UP + (i + 0.5) * TAU / 36; g.lineWidth = i % 3 ? 6 : 10; radial(g, cx, cy, a, Rs + 14, Rs + (i % 3 ? 30 : 50)); }
  disc(g, cx, cy, Rs);
  erase(g, () => disc(g, ex, ey, Re));
  // (the void is left empty: the wall is pierced there)
  // stepped base
  const by = 1328; g.lineWidth = 10;
  g.fillRect(cx - 110, by, 220, 40);
  g.strokeRect(cx - 220, by + 50, 440, 44);
  for (let i = 0; i < 5; i++) disc(g, cx - 120 + i * 60, by + 72, 7);
  g.strokeRect(cx - 340, by + 104, 680, 50);
  g.lineWidth = 5; for (let i = 0; i < 13; i++) seg(g, cx - 288 + i * 48, by + 116, cx - 288 + i * 48, by + 142);
  g.lineWidth = 6; seg(g, cx - 460, by + 172, cx + 460, by + 172);
  for (let i = 0; i <= 18; i++) seg(g, cx - 450 + i * 50, by + 172, cx - 450 + i * 50, by + 172 + (i % 3 ? 8 : 16));
  engraveFinish(g, w, h, r, { blur: 3, wear: 0.8, scale: 2.2, nicks: 0.45, chunks: 6, chunkSize: 1.4, cracks: 2, depthNoise: 0.22 });
}

// --- wall diagrams ----------------------------------------------------------
function paintDiagram(g, w, h, r, idx) {
  eng(g);
  if (idx === 0) diagramOrbits(g, w, h, r); else if (idx === 1) diagramGeometry(g, w, h, r); else diagramPlan(g, w, h, r);
  engraveFinish(g, w, h, r, { blur: 2, wear: 0.9, scale: 1.4 });
}
function diagramOrbits(g, w, h, r) {
  const cx = 384, cy = 384, al = -0.52;
  const orbits = [[96, 5], [150, 6], [208, 4], [268, 7], [332, 6]];
  orbits.forEach(([R, lw], i) => { g.lineWidth = lw; if (i === 2) g.setLineDash([14, 11]); circ(g, cx, cy, R); g.setLineDash([]); });
  g.lineWidth = 3; for (let i = 0; i < 72; i++) radial(g, cx, cy, i * TAU / 72, 338, i % 6 ? 350 : 364);
  disc(g, cx, cy, 30); g.lineWidth = 5; circ(g, cx, cy, 46);
  g.lineWidth = 6; { const [ax, ay] = polar(cx, cy, al, 372), [bx, by] = polar(cx, cy, al + PI, 372); seg(g, ax, ay, bx, by);
    g.lineWidth = 6; for (const [px, py, s] of [[ax, ay, 1], [bx, by, -1]]) { const nx = -Math.sin(al) * 14, ny = Math.cos(al) * 14; seg(g, px - nx, py - ny, px + nx, py + ny); } }
  const bodies = [[0, al + PI, 'disc', 12], [1, al, 'ring', 14], [2, al + 2.2, 'disc', 9], [3, al + PI, 'eclipse', 20], [4, al, 'disc', 16], [4, al + 1.4, 'ring', 10]];
  const lr = RNG(91);
  bodies.forEach(([oi, a, type, br], k) => {
    const R = orbits[oi][0], [bx, by] = polar(cx, cy, a, R);
    erase(g, () => disc(g, bx, by, br + 9));
    if (type === 'disc') disc(g, bx, by, br);
    else if (type === 'ring') { g.lineWidth = 5; circ(g, bx, by, br); disc(g, bx, by, 4); }
    else { g.lineWidth = 4; circ(g, bx, by, br); lune(g, bx, by, br - 6, -3, -3, br - 11); }
    const off = a + (k % 2 ? 0.5 : -0.5), [lx, ly] = polar(bx, by, off - PI / 2 * Math.sign(Math.sin(off - a) || 1), 46);
    drawGlyph(g, lexPick(lr), lx, ly - 6, 34, 0.11);
    numeral(g, k + 1, bx + 18, by + br + 12, 3.5);
  });
  // motion arrow on the outer orbit
  g.lineWidth = 5; arc(g, cx, cy, 300, al + 0.35, al + 1.15);
  { const a = al + 1.15, [px, py] = polar(cx, cy, a, 300), tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
    poly(g, [[px - tx * 16 + nx * 12, py - ty * 16 + ny * 12], [px + tx * 4, py + ty * 4], [px - tx * 16 - nx * 12, py - ty * 16 - ny * 12]]); }
  // corner annotations
  for (let i = 0; i < 3; i++) drawGlyph(g, lexPick(lr), 46 + i * 44, 52, 38, 0.11);
  for (let i = 0; i < 3; i++) { drawGlyph(g, lexPick(lr), w - 120, h - 140 + i * 44, 30, 0.12); numeral(g, 2 + i * 5, w - 96, h - 136 + i * 44, 4); }
}
function diagramGeometry(g, w, h, r) {
  const cx = 384, cy = 362, R = 292, n = 7;
  const V = (k, rad = R) => polar(cx, cy, UP + k * TAU / n, rad);
  g.lineWidth = 2.5; for (let k = 0; k < n; k++) { const [x, y] = V(k, R + 18); seg(g, cx, cy, x, y); }
  g.lineWidth = 8; circ(g, cx, cy, R);
  g.lineWidth = 6; poly(g, Array.from({ length: n }, (_, k) => V(k)), true);
  const Ri = R * Math.cos(PI / n); g.lineWidth = 4; circ(g, cx, cy, Ri);
  g.lineWidth = 5; poly(g, [0, 1, 2, 3].map((k) => polar(cx, cy, UP + PI / 4 + k * PI / 2, Ri)), true);
  const Rq = Ri * Math.SQRT1_2; g.lineWidth = 3; g.setLineDash([9, 7]); circ(g, cx, cy, Rq); g.setLineDash([]);
  g.lineWidth = 5; circ(g, cx, cy, 64); lune(g, cx, cy, 44, -10, -8, 31);
  for (let k = 0; k < n; k++) { const [x, y] = V(k); disc(g, x, y, 8); }
  // measured arc between vertices 0 and 2
  const a0 = UP, a1 = UP + 2 * TAU / n;
  g.lineWidth = 4; arc(g, cx, cy, 118, a0, a1);
  g.lineWidth = 2.5; for (let i = 0; i <= 16; i++) radial(g, cx, cy, lerp(a0, a1, i / 16), 110, i % 4 ? 126 : 134);
  { const [x, y] = polar(cx, cy, (a0 + a1) / 2, 160); numeral(g, 7, x - 14, y, 4.5); }
  // outer dimension over vertices 2..4
  const b0 = UP + 2 * TAU / n, b1 = UP + 4 * TAU / n;
  g.lineWidth = 4; arc(g, cx, cy, R + 34, b0, b1); radial(g, cx, cy, b0, R + 22, R + 46); radial(g, cx, cy, b1, R + 22, R + 46);
  { const [x, y] = polar(cx, cy, (b0 + b1) / 2, R + 62); drawGlyph(g, lexPick(r), x, y - 4, 38, 0.11); }
  // annotation glyphs inside near vertices
  for (const k of [5, 6, 7]) { const [x, y] = V(k, R - 62); drawGlyph(g, lexPick(r), x, y - 4, 34, 0.11); }
  // ruler
  const rx0 = 90, rx1 = 678, ry = 728;
  g.lineWidth = 4; seg(g, rx0, ry, rx1, ry);
  for (let i = 0; i <= 42; i++) { const x = lerp(rx0, rx1, i / 42); g.lineWidth = i % 6 ? 2.5 : 4; seg(g, x, ry, x, ry - (i % 6 ? 10 : 22)); if (i % 6 === 0 && i) numeral(g, i / 6, x + 4, ry - 30, 3.2, -PI / 2); }
}
function diagramPlan(g, w, h, r) {
  // the temple plan: x∈[-30,30] → horizontal, z∈[-9,14.5] → vertical (fin wall on top)
  const k = 10.4, ox = 384, oz = 372, X = (x) => ox + x * k, Z = (z) => oz + (z - 2.75) * k;
  g.lineWidth = 8; g.strokeRect(X(-30), Z(-9), 60 * k, 23.5 * k);
  g.lineWidth = 7; for (let i = 0; i <= 20; i++) seg(g, X(-30 + 3 * i), Z(-9), X(-30 + 3 * i), Z(-9 + 2.4)); // fin comb
  g.lineWidth = 4; for (let i = 0; i < 10; i++) g.strokeRect(X(-27 + 6 * i - 1), Z(9), 2 * k, 2 * k);   // piers
  g.lineWidth = 6; g.strokeRect(X(-18), Z(-4), 38 * k, 8 * k);                                         // basin
  g.lineWidth = 2; for (let s = 1; s < 4; s++) g.strokeRect(X(-18 + s * 0.55), Z(-4 + s * 0.55), (38 - 2 * s * 0.55) * k, (8 - 2 * s * 0.55) * k);
  erase(g, () => disc(g, X(17.25), Z(0), 3.1 * k)); g.lineWidth = 6; circ(g, X(17.25), Z(0), 2.5 * k); disc(g, X(17.25), Z(0), 6); // dais circle
  g.lineWidth = 5; seg(g, X(19.75), Z(-1.1), X(30), Z(-1.1)); seg(g, X(19.75), Z(1.1), X(30), Z(1.1));        // causeway
  g.fillRect(X(30) - 4, Z(-3), 10, 6 * k); // the sign on the end wall
  // path of the rite: enter at the west end of the aisle, walk east past the piers, turn into the nave, cross the causeway
  g.lineWidth = 4; g.setLineDash([12, 9]);
  poly(g, [[X(-36), Z(12)], [X(24), Z(12)], [X(24), Z(0)], [X(19.75), Z(0)]]);
  g.setLineDash([3, 9]); g.lineCap = 'round'; g.lineWidth = 5;
  g.strokeRect(X(-20.5), Z(-6.2), 43 * k, 12.4 * k); g.lineCap = 'butt'; g.setLineDash([]);
  const arrow = (x, y, a, s = 14) => { const tx = Math.cos(a), ty = Math.sin(a), nx = -ty, ny = tx; g.lineWidth = 5; poly(g, [[x - tx * s + nx * s * 0.7, y - ty * s + ny * s * 0.7], [x, y], [x - tx * s - nx * s * 0.7, y - ty * s - ny * s * 0.7]]); };
  arrow(X(-29), Z(12), 0); arrow(X(10), Z(12), 0); arrow(X(24), Z(5), -PI / 2); arrow(X(21.2), Z(0), PI);
  arrow(X(0), Z(-6.2), PI); arrow(X(0), Z(6.2), 0);
  for (let i = 0; i < 10; i++) numeral(g, i + 1, X(-27 + 6 * i) - 8, Z(13.4), 3); // station counts under each pier
  // the sun ray through one slot onto the dais
  const sx = X(9), sy = Z(-17.5);
  g.lineWidth = 4; circ(g, sx, sy, 22); lune(g, sx, sy, 15, -4, -3, 10);
  g.lineWidth = 3; g.setLineDash([16, 6, 3, 6]); seg(g, sx + (X(17.25) - sx) * 0.12, sy + (Z(0) - sy) * 0.12, X(17.25), Z(0) - 2.5 * k); g.setLineDash([]);
  // instructions above and below
  for (let i = 0; i < 8; i++) drawGlyph(g, lexPick(r), 70 + i * 52, 70, 40, 0.11);
  drawCapital(g, ECLIPSE, w - 76, 76, 84, 0.09, 1);
  for (let i = 0; i < 12; i++) drawGlyph(g, lexPick(r), 70 + i * 52, 566, 40, 0.11);
  for (let i = 0; i < 9; i++) { drawGlyph(g, lexPick(r), 70 + i * 70, 644, 30, 0.12); numeral(g, i * 2 + 1, 88 + i * 70, 640, 3.2); }
  // scale bar
  g.lineWidth = 4; seg(g, X(-30), 722, X(0), 722); for (let i = 0; i <= 10; i++) seg(g, X(-30 + i * 3), 722, X(-30 + i * 3), 722 - (i % 5 ? 10 : 20));
  numeral(g, 10, X(1.5), 722, 4);
}

// --- cracks -----------------------------------------------------------------
function paintCrack(g, w, h, r, idx) {
  eng(g); g.lineCap = 'round'; g.lineJoin = 'round';
  const spall = [];
  const branch = (x, y, a, len, wd, depth) => {
    const a0 = a, n = Math.max(2, Math.round(len / 9));
    let px = x, py = y;
    for (let i = 0; i < n; i++) {
      a += r.range(-0.45, 0.45) + (a0 - a) * 0.12;
      if (depth === 0) a += angDiff(Math.atan2(h / 2 + (a0 * h * 0.5) - py, w - px), a) * 0.12;
      if (py < 40) a += 0.15; else if (py > h - 40) a -= 0.15;
      const st = (len / n) * r.range(0.7, 1.3), nx = px + Math.cos(a) * st, ny = py + Math.sin(a) * st;
      if (nx < 10 || ny < 10 || nx > w - 10 || ny > h - 10) break;
      const t = i / n, lw = Math.max(0.9, wd * (1 - t * 0.8));
      g.lineWidth = lw; seg(g, px, py, nx, ny);
      if (depth === 0 && r() < 0.15) spall.push([nx, ny, lw]);
      if (depth < 4 && lw > 1.1 && r() < (depth ? 0.075 + depth * 0.02 : 0.12)) branch(nx, ny, a + r.sign() * r.range(0.35, 1.15), len * (1 - t) * r.range(0.3, 0.65), lw * 0.62, depth + 1);
      px = nx; py = ny;
    }
  };
  if (idx === 0) branch(10, h / 2 + r.range(-50, 50), r.range(-0.2, 0.2), w * 1.1, 7, 0);
  else if (idx === 1) { const y = h / 2 + r.range(-30, 30); branch(10, y, -0.35, w * 0.95, 6.5, 0); branch(10, y + 8, 0.32, w * 0.8, 5, 0); }
  else { const y = h / 2; for (let i = 0; i < 6; i++) branch(10, y + r.range(-14, 14), -0.9 + i * 0.36 + r.range(-0.1, 0.1), w * r.range(0.35, 0.8), r.range(2.5, 4.5), 1); g.lineWidth = 1; g.globalAlpha = 0.6; for (let i = 0; i < 26; i++) { const a = r.range(-1.3, 1.3), rr = r.range(18, 60); arc(g, 10, y, rr, a, a + r.range(0.1, 0.35)); } g.globalAlpha = 1; }
  g.globalAlpha = 0.28; for (const [x, y, lw] of spall) { blobPath(g, x, y, lw * r.range(1.5, 3.2), r, 7); g.fill(); } g.globalAlpha = 1;
  engraveFinish(g, w, h, r, { blur: 1, wear: 0, depthNoise: 0.25 });
}

// ================================================================= BRONZE
function paintMedallion(g, w, h, r) {
  eng(g);
  const cx = w / 2, cy = h / 2, N = 13;
  g.lineWidth = 9; circ(g, cx, cy, 494); g.lineWidth = 5; circ(g, cx, cy, 470);
  for (let i = 0; i < N * 9; i++) { const [x, y] = polar(cx, cy, UP + (i + 0.5) * TAU / (N * 9), 482); disc(g, x, y, 3.6); }
  g.lineWidth = 10; circ(g, cx, cy, 300);
  g.lineWidth = 8; for (let i = 0; i < N; i++) radial(g, cx, cy, UP + i * TAU / N, 300, 470);
  const lr = RNG(4242);
  for (let i = 0; i < N; i++) { const a = UP + (i + 0.5) * TAU / N, [x, y] = polar(cx, cy, a, 392); drawGlyph(g, i === 0 ? ECLIPSE : lexPick(lr), x, y, 100, 0.09, a + PI / 2); }
  g.lineWidth = 4; circ(g, cx, cy, 284);
  for (let i = 0; i < N * 4; i++) { const maj = i % 4 === 0; g.lineWidth = maj ? 7 : 4; radial(g, cx, cy, UP + i * TAU / (N * 4), maj ? 212 : 254, 284); }
  g.lineWidth = 8; circ(g, cx, cy, 206);
  for (let i = 0; i < N; i++) { const [x, y] = polar(cx, cy, UP + (i + 0.5) * TAU / N, 182); disc(g, x, y, 5); }
  lune(g, cx, cy, 152, -20, -16, 112);
  g.lineWidth = 4; circ(g, cx - 20, cy - 16, 76);
  // a sector whose inlay was pried out, and a gap in the outer band
  erase(g, () => {
    const a = UP + 7.5 * TAU / N, [x, y] = polar(cx, cy, a, 392);
    blobPath(g, x, y, 62, r, 10); g.fill();
    const [x2, y2] = polar(cx, cy, UP + 3.1 * TAU / N, 485); blobPath(g, x2, y2, 22, r, 7); g.fill();
  });
  engraveFinish(g, w, h, r, { blur: 1, wear: 0.25, depthNoise: 0, chunks: 0, cracks: 0 });
}
function paintInlayBand(g, w, h, r) {
  eng(g);
  const yc = h / 2;
  g.lineWidth = 6; seg(g, 0, 14, w, 14); seg(g, 0, h - 14, w, h - 14);
  g.lineWidth = 2.5; seg(g, 0, 24, w, 24); seg(g, 0, h - 24, w, h - 24);
  const P = 100;
  for (let k = 0; k < w / P; k++) {
    const x0 = k * P;
    if (k % 2 === 0) { g.lineWidth = 4.5; circ(g, x0 + 28, yc, 15); lune(g, x0 + 28, yc, 9, -2.5, -2, 6); }
    else { g.lineWidth = 4.5; circ(g, x0 + 28, yc, 15); disc(g, x0 + 28, yc, 5); }
    g.lineWidth = 5; poly(g, [[x0 + 54, yc - 14], [x0 + 66, yc], [x0 + 54, yc + 14]]); poly(g, [[x0 + 66, yc - 14], [x0 + 78, yc], [x0 + 66, yc + 14]]);
    g.lineWidth = 4; seg(g, x0 + 92, yc - 16, x0 + 92, yc + 16); disc(g, x0 + 92, yc - 22 + 0, 0.01);
  }
  engraveFinish(g, w, h, r, { blur: 1, wear: 0.15, depthNoise: 0, chunks: 1, cracks: 0 });
}

// ================================================================= PAINT
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const dabCache = new Map();
function dabSprite(col) {
  const key = col.join(','); if (dabCache.has(key)) return dabCache.get(key);
  const S = 48, c = mk(S, S), g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(0.35, rgba(col, 0.85)); gr.addColorStop(0.7, rgba(col, 0.25)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, S, S); dabCache.set(key, c); return c;
}
// resample a polyline with a hand-wobble
function hand(pts, nz, amp, freq, off, step = 4) {
  const out = []; let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const t = k / n, ss = s + L * t;
      out.push([lerp(x0, x1, t) + (nz.n2(ss * freq + off, 3.1) - 0.5) * 2 * amp, lerp(y0, y1, t) + (nz.n2(ss * freq + off, 7.7) - 0.5) * 2 * amp]);
    }
    s += L;
  }
  return out;
}
const arcPts = (cx, cy, rx, ry, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
function spray(g, r, pts, o) {
  const spr = dabSprite(o.col), rad = o.rad, step = Math.max(0.8, rad * (o.sp ?? 0.3)), drips = [];
  const os = rgba(o.col, 1);
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, rr = rad * (0.85 + 0.3 * r());
      g.globalAlpha = o.a * (0.6 + 0.4 * r()); g.drawImage(spr, x - rr * 1.6, y - rr * 1.6, rr * 3.2, rr * 3.2);
      if (r() < (o.over ?? 0.7)) {
        g.fillStyle = os;
        for (let q = 0; q < 2; q++) { const an = r() * TAU, dd = rad * (1.1 + r() * r() * 3.5), sz = 0.6 + r() * 1.3; g.globalAlpha = Math.min(1, o.a * 2.5) * (0.25 + 0.6 * r()); g.fillRect(x + Math.cos(an) * dd, y + Math.sin(an) * dd, sz, sz); }
      }
      if (o.drip && r() < o.drip * step) drips.push([x, y + rad * 0.4, rr]);
    }
  }
  for (const [x, y, rr] of drips) {
    const len = (o.dripLen ?? 40) * (0.3 + r() * r() * 1.5), wd = Math.max(1.1, rr * r.range(0.22, 0.4)); let xx = x;
    for (let t = 0; t < len; t += 1) { xx += r.range(-0.12, 0.12); g.globalAlpha = 0.32 * (1 - (t / len) * 0.45); g.drawImage(spr, xx - wd, y + t - wd, wd * 2, wd * 2); }
    g.globalAlpha = 0.55; g.drawImage(spr, xx - wd * 1.7, y + len - wd * 1.7, wd * 3.4, wd * 3.4);
  }
  g.globalAlpha = 1;
}

const C_WHITE = [196, 191, 176], C_BLACK = [22, 21, 20], C_RUST = [122, 46, 30], C_CYAN = [66, 120, 124];
function paintGraf(g, w, h, r, idx) {
  const nz = Noise(r.int(1, 1e9));
  const S = (pts, o, amp = 3, freq = 0.02) => spray(g, r, hand(pts, nz, amp, freq, r() * 100), o);
  if (idx === 0) { // fat off-white hollow sun + arrow; black tallies by someone else
    const o = { col: C_WHITE, rad: 9, a: 0.16, drip: 0.012, dripLen: 55 };
    S(arcPts(200, 180, 118, 110, -1.3, -1.3 + TAU * 1.06), o, 4);
    S(arcPts(206, 186, 90, 86, -0.5, 2.7, 30), { ...o, rad: 17, a: 0.3 }, 3);
    S(arcPts(214, 194, 70, 66, -0.1, 2.3, 24), { ...o, rad: 13, a: 0.28 }, 3);
    S([[200, 18], [201, 64]], { ...o, rad: 8 }, 3); S([[201, 296], [203, 352]], { ...o, rad: 8 }, 3);
    S([[350, 196], [690, 172]], { ...o, rad: 10 }, 5);
    S([[640, 128], [692, 172], [646, 220]], { ...o, rad: 10 }, 3);
    const t = { col: C_BLACK, rad: 3.2, a: 0.22, sp: 0.35, drip: 0.004, dripLen: 25 };
    for (let k = 0; k < 4; k++) { const x0 = 400 + k * 78; for (let i = 0; i < 4; i++) S([[x0 + i * 12, 268], [x0 + i * 12 + r.range(-3, 3), 330]], t, 1.5); S([[x0 - 8, 318], [x0 + 52, 278]], t, 1.5); }
  } else if (idx === 1) { // black eyeless face + glyph crossed out in rust
    const o = { col: C_BLACK, rad: 5, a: 0.2, drip: 0.01, dripLen: 45 };
    S(arcPts(240, 182, 102, 132, -1.6, -1.6 + TAU * 1.02), o, 5, 0.03);
    S([[240, 168], [236, 218]], { ...o, rad: 4 }, 2);
    S([[188, 262], [296, 256]], o, 3);
    S(arcPts(138, 186, 16, 26, 1.8, 4.6, 12), o, 2); S(arcPts(342, 186, 16, 26, -1.4, 1.4, 12), o, 2);
    S([[150, 110], [180, 70], [200, 108], [228, 58], [250, 104], [280, 60], [300, 106], [326, 78]], { ...o, rad: 4 }, 3);
    S([[205, 312], [200, 368]], o, 2); S([[280, 310], [288, 368]], o, 2);
    const k = { col: C_BLACK, rad: 6, a: 0.2, drip: 0.012 };
    S(arcPts(560, 178, 78, 74, 0, TAU), k, 3); S([[560, 40], [561, 100]], k, 3); S([[561, 256], [562, 310]], k, 3);
    for (let i = 0; i < 3; i++) S([[528 + i * 32, 330], [530 + i * 32, 334]], { ...k, rad: 7 }, 1);
    const x = { col: C_RUST, rad: 10, a: 0.2, drip: 0.03, dripLen: 70 };
    S([[468, 78], [654, 294]], x, 6); S([[656, 84], [466, 298]], x, 6);
  } else if (idx === 2) { // faded cyan: illegible looping scrawl, arrows, small glyph copies
    const o = { col: C_CYAN, rad: 4.5, a: 0.13, drip: 0.006, dripLen: 35 };
    const tag = []; let ph = 0;
    for (let i = 0; i <= 260; i++) {
      const t = i / 260, x = 60 + t * 440; ph += 0.19 + 0.12 * nz.n2(i * 0.05, 2);
      const amp = 34 + 30 * nz.n2(i * 0.03, 9), spike = Math.max(0, nz.n2(i * 0.11, 5) - 0.72) * 300;
      tag.push([x - 26 * Math.sin(ph * 1.7), 170 - (amp + spike) * Math.cos(ph) * (i % 70 < 52 ? 1 : 0.35)]);
    }
    S(tag, o, 2, 0.05);
    S([[50, 262], [300, 248], [540, 270]], { ...o, rad: 6 }, 5);
    S([[512, 252], [544, 270], [510, 292]], { ...o, rad: 6 }, 2);
    for (let i = 0; i < 3; i++) { const x = 600 + i * 46; S([[x, 220], [x, 300]], o, 2); S([[x - 14, 284], [x, 304], [x + 14, 284]], o, 1.5); }
    S(arcPts(620, 90, 26, 26, PI, TAU, 16), o, 1.5); S([[586, 92], [654, 92]], o, 1);
    S([[680, 62], [732, 62], [732, 114], [680, 114], [680, 62]], o, 1.5); S([[696, 78], [716, 78], [716, 98], [696, 98], [696, 78]], o, 1);
    S([[560, 160], [590, 130], [620, 160]], o, 1.5); S([[560, 180], [590, 150], [620, 180]], o, 1.5);
  } else { // rust copy of the sign + off-white countdown tallies
    const o = { col: C_RUST, rad: 10, a: 0.18, drip: 0.03, dripLen: 80 };
    S(arcPts(230, 176, 132, 128, -0.65, -0.65 + TAU - 0.5), o, 5);
    for (let i = 0; i < 4; i++) S([[262 + 108 * Math.cos(-1.1) + i * 2, 70], [264 + 108 * Math.cos(-1.1), 72]], { ...o, rad: 12 }, 1);
    S([[230, 16], [231, 46]], { ...o, rad: 8 }, 4); S([[232, 306], [232, 296]], { ...o, rad: 8 }, 2); S(arcPts(240, 186, 108, 104, -0.55, 1.75, 30), { ...o, rad: 13, a: 0.24 }, 3);
    S([[146, 352], [148, 322], [190, 322], [190, 296], [272, 296], [272, 322], [314, 322], [316, 352]], { ...o, rad: 7 }, 3);
    const t = { col: C_WHITE, rad: 3.4, a: 0.2, sp: 0.35, drip: 0.006, dripLen: 22 };
    let x = 420, y = 56;
    for (let n = 1; n <= 11; n++) {
      if (x + n * 11 > 740) { x = 420; y += 76; }
      for (let i = 0; i < n; i++) S([[x + i * 11, y], [x + i * 11 + r.range(-2, 2), y + 46]], t, 1.2);
      x += n * 11 + 22;
    }
  }
}

function paintStreak(g, w, h, r, idx) {
  const types = [{ col: [30, 25, 20], amax: 0.7 }, { col: [112, 58, 26], amax: 0.66 }, { col: [92, 50, 28], amax: 0.7 }, { col: [224, 220, 206], amax: 0.55 }];
  const T = types[idx], nz = Noise(r.int(1, 1e9));
  const st = [{ x: w / 2 + r.range(-15, 15), s: r.range(14, 22), L: h * r.range(0.88, 0.98), I: 0.95, ph: r() * TAU, f: r.range(0.004, 0.01), A: r.range(3, 8) }];
  const N = r.int(4, 7);
  for (let i = 0; i < N; i++) st.push({ x: r.range(0.22, 0.78) * w, s: r.range(2.5, 12), L: r.range(0.45, 1) * (h - 20), I: r.range(0.45, 1), ph: r() * TAU, f: r.range(0.004, 0.014), A: r.range(2, 9) });
  const xc = st.map((s) => { const a = new Float32Array(h); for (let y = 0; y < h; y++) a[y] = s.x + s.A * Math.sin(y * s.f + s.ph) + (nz.n2(y * 0.012, s.ph * 3) - 0.5) * 16; return a; });
  pixels(g, w, h, (x, y, o) => {
    const yy = y - 8; if (yy < 0) return;
    let d = 0;
    for (let k = 0; k < st.length; k++) { const s = st[k]; if (yy > s.L) continue; const t = yy / s.L, sp = s.s * (1 + t * 0.5), dx = (x - xc[k][y]) / sp; d += s.I * Math.exp(-dx * dx) * Math.pow(1 - t, 0.85); }
    d += 0.55 * Math.exp(-((yy / 12) ** 2)) * smooth(14, 50, x) * smooth(14, 50, w - x);
    d *= 0.65 + 0.8 * nz.fbm(x * 0.07, y * 0.011, 3);
    const a = clamp(d) * T.amax * smooth(6, 22, x) * smooth(6, 22, w - x) * smooth(6, 24, h - y);
    const dk = 1 - 0.25 * clamp(d - 0.5);
    o[0] = T.col[0] * dk; o[1] = T.col[1] * dk; o[2] = T.col[2] * dk; o[3] = a;
  });
}

function paintBlot(g, w, h, r, idx) {
  const nz = Noise(r.int(1, 1e9)), cx = w / 2, cy = h / 2, R = w * 0.4;
  const edge = (x, y) => smooth(6, 34, x) * smooth(6, 34, w - x) * smooth(6, 34, y) * smooth(6, 34, h - y);
  if (idx === 3) { // oily spill: metaballs
    const balls = [[cx, cy, 70]]; for (let i = 0; i < 6; i++) { const a = r() * TAU, d = r.range(30, 90); balls.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, r.range(28, 55)]); }
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r.range(105, 140); balls.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, r.range(4, 9)]); }
    pixels(g, w, h, (x, y, o) => {
      let F = 0; for (const [bx, by, br] of balls) F += (br * br) / ((x - bx) ** 2 + (y - by) ** 2 + 1);
      const a = smooth(0.85, 1.08, F) * 0.85 * edge(x, y); if (a <= 0) return;
      const rim = clamp(1 - (F - 1) / 0.8), sh = smooth(0.62, 0.8, nz.fbm(x * 0.02, y * 0.02, 3));
      o[0] = lerp(lerp(22, 46, rim * 0.6), 36, sh * 0.5); o[1] = lerp(lerp(20, 38, rim * 0.6), 37, sh * 0.5); o[2] = lerp(lerp(18, 30, rim * 0.6), 44, sh * 0.5); o[3] = a * (0.85 + 0.15 * rim);
    });
    return;
  }
  pixels(g, w, h, (x, y, o) => {
    const dx = x - cx, dy = y - cy, ang = Math.atan2(dy, dx);
    const rr = Math.hypot(dx, dy) / R + 0.32 * (nz.fbm(x / 70, y / 70, 4) - 0.5) + (idx === 1 ? 0.12 * (nz.fbm(Math.cos(ang) * 2 + 9, Math.sin(ang) * 2, 3) - 0.5) : 0);
    const e = edge(x, y); let a = 0, c;
    if (idx === 0) { // damp with tide lines
      a = 0.42 * smooth(1.02, 0.6, rr) + [0.98, 0.78, 0.6, 0.47].reduce((s, k, i) => s + (0.28 - i * 0.04) * Math.exp(-(((rr - k) / 0.016) ** 2)), 0) * (rr < 1.05 ? 1 : 0);
      a *= 0.8 + 0.4 * nz.n2(x * 0.08, y * 0.08); c = [36, 32, 27];
    } else if (idx === 1) { // soot
      const t = clamp(1.12 - rr * 0.95), streak = 0.65 + 0.6 * nz.fbm(Math.cos(ang) * 6 + 3, Math.sin(ang) * 6 + rr * 1.5, 3);
      a = (0.92 * Math.pow(t, 0.9) * streak + 0.35 * Math.pow(t, 3)) * (0.8 + 0.3 * nz.fbm(x * 0.05, y * 0.05, 3));
      c = [lerp(54, 12, t), lerp(44, 11, t), lerp(34, 10, t)];
    } else { // pale mineral rings
      const rings = [0.96, 0.84, 0.7, 0.55, 0.38];
      a = rr < 0.98 ? 0.07 : 0; for (let i = 0; i < rings.length; i++) a += 0.42 * Math.exp(-(((rr - rings[i]) / (0.012 + i * 0.002)) ** 2));
      if (rr < 1) a += 0.22 * smooth(0.62, 0.75, nz.n2(x * 0.25, y * 0.25)) * (1 - rr);
      c = [212, 207, 192];
    }
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; o[3] = clamp(a) * e;
  });
}

function paintMoss(g, w, h, r, idx) {
  const nz = Noise(r.int(1, 1e9)), cx = w / 2 + r.range(-20, 20), cy = h / 2 + r.range(-20, 20);
  const D = (x, y) => { const d = Math.hypot(x - cx, y - cy) / (w * 0.42); return nz.fbm(x / 38, y / 38, 4) * 0.9 + 0.75 * (1 - d) - 0.62 + 0.25 * (nz.n2(x / 11, y / 11) - 0.5); };
  const edge = (x, y) => smooth(8, 30, x) * smooth(8, 30, w - x) * smooth(8, 30, y) * smooth(8, 30, h - y);
  pixels(g, w, h, (x, y, o) => { const d = D(x, y), a = smooth(0.0, 0.25, d) * 0.55 * edge(x, y); if (a <= 0) return; o[0] = 30; o[1] = 44; o[2] = 16; o[3] = a; });
  const n = idx === 0 ? 9000 : 7000;
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, d = D(x, y);
    if (d < -0.02 || r() > smooth(-0.02, 0.2, d)) continue;
    const e = edge(x, y); if (e < 0.3) continue;
    const t = clamp(d * 2.2), l = r();
    const col = [lerp(112, 36, t) * (0.7 + 0.5 * l), lerp(122, 60, t) * (0.7 + 0.5 * l), lerp(42, 20, t) * (0.7 + 0.4 * l)];
    g.globalAlpha = 0.85 * e; g.fillStyle = rgba(col);
    g.beginPath(); g.arc(x, y, r.range(0.8, 2.2) + 1.6 * t * r(), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

// ================================================================= CUTOUTS
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function outlinePath(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
const angDiff = (a, b) => { let d = a - b; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
// leaf space: petiole attach at (0,0), tip towards (0,-1)
function ivyLeaf(r, kind) {
  const pts = [], n = 64, veins = [];
  const lob = [[0, 1, 0.62], [0.98, 0.76 * r.range(0.88, 1.1), 0.55], [-0.98, 0.76 * r.range(0.88, 1.1), 0.55], [1.95, 0.52 * r.range(0.85, 1.12), 0.5], [-1.95, 0.52 * r.range(0.85, 1.12), 0.5]];
  for (let i = 0; i < n; i++) {
    const th = -PI + (i / n) * TAU; let rr;
    if (kind === 'ivy') { rr = 0.36; for (const [a, L, wd] of lob) { const dd = Math.abs(angDiff(th, a)); if (dd < wd) rr = Math.max(rr, 0.36 + (L - 0.36) * Math.pow(1 - dd / wd, 1.4)); } }
    else { const at = Math.abs(th); rr = 0.6 + 0.4 * Math.cos(th) + 0.3 * Math.pow(Math.max(0, 1 - at / 0.55), 1.6); }
    const db = PI - Math.abs(th); if (db < 0.55) rr *= 0.2 + 0.8 * Math.pow(db / 0.55, 0.8);
    pts.push([Math.sin(th) * rr * (kind === 'ivy' ? 1 : 0.62), -Math.cos(th) * rr * (kind === 'ivy' ? 1 : 0.85)]);
  }
  if (kind === 'ivy') for (const [a, L] of lob) veins.push([Math.sin(a) * L * 0.8, -Math.cos(a) * L * 0.8]);
  else { veins.push([0, -1.05]); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) veins.push([s * (0.25 + k * 0.05), -0.3 - k * 0.22, 0, -0.1 - k * 0.22]); }
  return { path: outlinePath(pts), veins };
}
function lensLeaf(r, wdt, opts = {}) { // pointed oval; opts.lobes, opts.serr
  const pts = [], n = 28;
  for (let i = 0; i <= n; i++) { const s = i / n; let x = wdt * Math.pow(Math.sin(PI * s), 0.85) * (1 - 0.25 * s); if (opts.lobes) x *= 1 + 0.22 * Math.sin(s * PI * opts.lobes); if (opts.serr) x *= 1 + 0.05 * (i % 2); pts.push([x, -s]); }
  for (let i = n - 1; i > 0; i--) { const [x, y] = pts[i]; pts.push([-x * (opts.asym ?? 1), y]); }
  const veins = [[0, -0.98]]; for (let k = 1; k <= 4; k++) { const y = -k * 0.19; veins.push([wdt * 0.8, y - 0.12, 0, y], [-wdt * 0.8, y - 0.12, 0, y]); }
  return { path: outlinePath(pts), veins };
}
function drawLeaf(g, leaf, x, y, ang, size, h, s, l, detail = true) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(size, size);
  g.fillStyle = hsl(h, s, l); g.fill(leaf.path);
  if (detail) {
    g.save(); g.clip(leaf.path);
    g.fillStyle = hsl(h, s, l * 0.5, 0.32); g.fillRect(0, -1.3, 1.3, 1.5);
    g.fillStyle = hsl(h - 5, s, Math.min(90, l * 1.6), 0.16); g.beginPath(); g.ellipse(-0.18, -0.55, 0.22, 0.3, -0.3, 0, TAU); g.fill();
    g.strokeStyle = hsl(h, s * 0.5, Math.min(85, l * 1.75), 0.6); g.lineWidth = 1.1 / size; g.beginPath();
    for (const v of leaf.veins) { if (v.length === 4) { g.moveTo(v[2], v[3]); g.lineTo(v[0], v[1]); } else { g.moveTo(0, 0); g.lineTo(v[0], v[1]); } }
    g.stroke(); g.restore();
  }
  g.strokeStyle = hsl(h, s, l * 0.55, 0.75); g.lineWidth = 1 / size; g.stroke(leaf.path);
  g.restore();
}
function taper(g, pts, w0, w1, fill) { // tapered polyline as polygon
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i], [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)];
    let tx = bx - ax, ty = by - ay; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const hw = lerp(w0, w1, i / (n - 1)) / 2; L.push([x - ty * hw, y + tx * hw]); R.push([x + ty * hw, y - tx * hw]);
  }
  g.fillStyle = fill; g.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
}
function walk(r, nz, x, y, a, len, step, turn, steer) {
  const pts = [[x, y]]; const off = r() * 100;
  for (let s = 0; s < len; s += step) { a += (nz.n2(s * 0.02 + off, off) - 0.5) * turn * 0.22 + (r() - 0.5) * turn * 0.1 + (steer ? steer(x, y, a) : 0); x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); }
  return pts;
}
const inside = (x, y, rad, w, h, m = 8) => x - rad > m && y - rad > m && x + rad < w - m && y + rad < h - m;
const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function paintIvy(g, w, h, r, idx) {
  const nz = Noise(r.int(1, 1e9)), trailing = idx === 2;
  const lib = [...Array.from({ length: 10 }, () => ivyLeaf(r, 'ivy')), ...Array.from({ length: 5 }, () => ivyLeaf(r, 'heart'))];
  const cx = w / 2, cy = h / 2, vines = [], leaves = [];
  const steer = (x, y, a) => { const d = Math.hypot((x - cx) * 0.95, y - cy); if (d < 175) return 0; return angDiff(Math.atan2(cy - y, cx - x), a) * 0.06 * (d - 175) / 40; };
  if (!trailing) {
    for (let i = 0; i < 12; i++) { const a = r() * TAU; vines.push(walk(r, nz, cx + r.range(-120, 120), cy + r.range(-110, 110), a, r.range(200, 340), 6, 1.6, steer)); }
  } else {
    vines.push(walk(r, nz, 20, r.range(30, 50), 0.05, 470, 6, 0.8, (x, y, a) => angDiff(0, a) * 0.05));
    for (let i = 0; i < 10; i++) { const x = lerp(40, 460, (i + r.range(-0.35, 0.35)) / 9); vines.push(walk(r, nz, x, r.range(26, 50), PI / 2 + r.range(-0.3, 0.3), r.range(160, 430), 6, 0.9, (xx, y, a) => angDiff(PI / 2, a) * 0.06 + (xx < 40 ? 0.1 : xx > w - 40 ? -0.1 : 0))); }
  }
  g.lineCap = 'round';
  for (const v of vines) { g.strokeStyle = hsl(30, 25, 22); g.lineWidth = trailing ? 2.4 : 2.8; g.beginPath(); v.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  const sMin = trailing ? 22 : 26, sMax = trailing ? 38 : 45;
  for (const v of vines) {
    let side = 1, acc = 0;
    for (let i = 1; i < v.length; i++) {
      acc += 6; if (acc < (trailing ? r.range(10, 17) : r.range(8, 13))) continue; acc = 0; side = -side;
      const [x, y] = v[i], [px, py] = v[i - 1], va = Math.atan2(y - py, x - px);
      let pa = va + side * r.range(0.9, 1.6); const droop = trailing ? 0.45 : 0.2; pa = pa + angDiff(PI / 2, pa) * droop * r();
      const pl = r.range(5, 12), ax = x + Math.cos(pa) * pl, ay = y + Math.sin(pa) * pl, size = r.range(sMin, sMax);
      const la = pa + r.range(-0.45, 0.45), lcx = ax + Math.cos(la) * size * 0.45, lcy = ay + Math.sin(la) * size * 0.45;
      if (!inside(lcx, lcy, size * 0.62, w, h, 8)) continue;
      leaves.push({ x, y, ax, ay, la, size, leaf: r.pick(lib) });
    }
  }
  shuffle(r, leaves);
  const N = leaves.length;
  leaves.forEach((L, i) => {
    const f = i / N, autumn = r() < 0.07;
    const hue = autumn ? r.range(12, 32) : r.range(82, 118), sat = autumn ? r.range(40, 58) : r.range(32, 52);
    const lum = (autumn ? r.range(24, 34) : r.range(15, 30)) * (0.62 + 0.5 * f);
    g.strokeStyle = hsl(70, 25, 20 * (0.7 + 0.5 * f)); g.lineWidth = 1.6; g.beginPath(); g.moveTo(L.x, L.y); g.lineTo(L.ax, L.ay); g.stroke();
    drawLeaf(g, L.leaf, L.ax, L.ay, L.la + PI / 2, L.size, hue, sat, lum, true);
  });
}

function paintFoliage(g, w, h, r, idx) {
  const nz = Noise(r.int(1, 1e9)), lib = Array.from({ length: 6 }, () => lensLeaf(r, r.range(0.26, 0.34)));
  const clumps = []; const nc = idx === 0 ? 8 : 10;
  for (let i = 0; i < nc; i++) clumps.push([r.range(110, w - 110), r.range(100, h - 110), r.range(55, 95)]);
  // twigs underneath
  g.lineCap = 'round';
  // a branch network joining each clump to its nearest earlier neighbour (mostly hidden by leaves)
  for (let i = 1; i < clumps.length; i++) {
    let best = 0, bd = 1e9; for (let j = 0; j < i; j++) { const d = Math.hypot(clumps[i][0] - clumps[j][0], clumps[i][1] - clumps[j][1]); if (d < bd) { bd = d; best = j; } }
    const [x0, y0] = clumps[best], [x1, y1] = clumps[i];
    taper(g, walk(r, nz, x0, y0, Math.atan2(y1 - y0, x1 - x0), bd, 8, 0.5), 4, 1.6, hsl(25, 22, 18));
  }
  const leaves = [];
  for (const [cx, cy, R] of clumps) {
    for (let i = 0; i < 320; i++) {
      const x = cx + r.gauss() * R * 0.42, y = cy + r.gauss() * R * 0.38;
      if (nz.fbm(x / 26, y / 26, 3) < 0.43) continue;
      const size = r.range(8, 14); if (!inside(x, y, size, w, h, 8)) continue;
      const t = ((x - cx) * -0.6 + (y - cy) * -0.8) / R;
      leaves.push({ x, y, size, a: r() * TAU, lit: clamp(0.5 + 0.55 * t + 0.25 * (0.5 - y / h) + r.range(-0.15, 0.15)), leaf: r.pick(lib) });
    }
  }
  leaves.sort((a, b) => a.lit - b.lit);
  for (const L of leaves) drawLeaf(g, L.leaf, L.x, L.y, L.a, L.size, lerp(100, 72, L.lit), lerp(38, 55, L.lit), lerp(10, 40, L.lit), L.size > 11);
}

function paintLitter(g, w, h, r, idx) {
  const nz = Noise(r.int(1, 1e9));
  const lib = [lensLeaf(r, 0.34, { serr: true }), lensLeaf(r, 0.17), lensLeaf(r, 0.4, { lobes: 7 }), lensLeaf(r, 0.48), lensLeaf(r, 0.3, { lobes: 5, asym: 0.85 }), ivyLeaf(r, 'heart')];
  const cx = w / 2, cy = h / 2, rad = (a) => 190 + 50 * (nz.n2(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5) - 0.5) * 2;
  g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { // twigs
    const a = r() * TAU, d = r.range(0, 120), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, ang = r() * TAU, len = r.range(90, 200);
    const pts = walk(r, nz, x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2, ang, len, 6, 0.4); taper(g, pts, 4.5, 1.5, hsl(25, 22, r.range(14, 22)));
    for (let k = 0; k < 2; k++) { const p = pts[r.int(3, pts.length - 3)]; const bp = walk(r, nz, p[0], p[1], ang + r.sign() * r.range(0.5, 1), r.range(20, 50), 5, 0.4); taper(g, bp, 2.2, 1.2, hsl(25, 22, 18)); }
  }
  const n = idx === 0 ? 80 : 68;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * rad(a) * 0.86, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, size = r.range(22, 54);
    const la = r() * TAU, lcx = x + Math.sin(la) * size * 0.5, lcy = y - Math.cos(la) * size * 0.5;
    if (!inside(lcx, lcy, size * 0.55, w, h, 8)) continue;
    const kind = r(), hue = kind < 0.15 ? r.range(42, 52) : r.range(16, 38), sat = kind < 0.25 ? r.range(20, 35) : r.range(35, 60), lum = r.range(16, 38);
    const leaf = r.pick(lib);
    drawLeaf(g, leaf, x, y, la, size, hue, sat, lum, true);
    g.save(); g.translate(x, y); g.rotate(la); g.scale(size, size); g.strokeStyle = hsl(hue, sat, lum * 0.6, 0.8); g.lineWidth = 1.6 / size; g.beginPath(); g.moveTo(0, 0.12); g.lineTo(0, -0.95); g.stroke(); g.restore();
    if (r() < 0.2) { g.save(); g.translate(x, y); g.rotate(la); g.scale(size, size); g.clip(leaf.path); g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 3; k++) { blobPath(g, r.range(-0.15, 0.15), -r.range(0.25, 0.8), r.range(0.04, 0.09), r, 6); g.fill(); } g.restore(); }
  }
}

function paintWeed(g, w, h, r, idx) {
  const straw = [168, 148, 92], green = [76, 106, 40], mixP = [0.5, 0.15, 0.85][idx];
  const blades = [], n = r.int(45, 70), bx = w / 2;
  g.lineCap = 'round';
  if (idx === 1) { const lib = [lensLeaf(r, 0.22), lensLeaf(r, 0.28)]; for (let i = 0; i < 7; i++) { const a = -PI / 2 + r.range(-1.2, 1.2); drawLeaf(g, r.pick(lib), bx + r.range(-14, 14), h - 12, a + PI / 2, r.range(60, 95), r.range(82, 100), 40, r.range(18, 28), true); } }
  for (let i = 0; i < n; i++) {
    const x0 = bx + r.gauss() * 16, y0 = h - 9, a = -PI / 2 + r.gauss() * 0.42, len = r.range(90, 320);
    const bend = r.sign() * r.range(0.1, 0.6) + (a + PI / 2) * 0.8;
    const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16, aa = a + bend * t * t; const px = x0 + Math.cos(a) * len * t + Math.cos(aa) * 0 + bend * len * 0.25 * t * t, py = y0 + Math.sin(a) * len * t + len * 0.18 * Math.abs(bend) * t * t * t; pts.push([px, py]); }
    const [tx, ty] = pts[16]; if (tx < 12 || tx > w - 12 || ty < 12) continue;
    blades.push({ pts, wd: r.range(2.6, 5.2), c: r() < mixP ? straw : green, l: r.range(0.7, 1.15) });
  }
  blades.sort((a, b) => a.l - b.l);
  for (const B of blades) { const c = B.c.map((v) => v * B.l); const gr = g.createLinearGradient(0, h, 0, B.pts[16][1]); gr.addColorStop(0, rgba(c.map((v) => v * 0.55))); gr.addColorStop(1, rgba(c)); taper(g, B.pts, B.wd, 0.6, gr); }
  const heads = idx === 1 ? 2 : r.int(4, 7);
  for (let i = 0; i < heads; i++) {
    const x0 = bx + r.gauss() * 10, len = r.range(200, 320), a = -PI / 2 + r.gauss() * 0.25;
    const pts = walk(r, Noise(i + 7), x0, h - 9, a, len, 8, 0.15); const [ex, ey] = pts[pts.length - 1]; if (ex < 20 || ex > w - 20 || ey < 20) continue;
    g.strokeStyle = rgba(straw.map((v) => v * 0.85)); g.lineWidth = 1.8; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    const top = pts.slice(Math.floor(pts.length * 0.7));
    top.forEach(([x, y], k) => { for (const s of [-1, 1]) { g.fillStyle = rgba(straw.map((v) => v * r.range(0.75, 1.05))); g.beginPath(); g.ellipse(x + s * 3.5, y, 2.3, 5.5, s * 0.5, 0, TAU); g.fill(); } });
  }
}

function paintFern(g, w, h, r) {
  const bx = w / 2, by = h - 18, nz = Noise(r.int(1, 1e9)), fronds = [];
  // s: spread from vertical (0 = rising straight up / away), front fronds arch towards the viewer and droop
  for (let i = 0; i < 13; i++) { const s = lerp(-1.35, 1.35, i / 12) + r.range(-0.08, 0.08); fronds.push({ s, len: r.range(260, 320) * (1 - 0.22 * Math.abs(s)), l: r.range(0.75, 1.1), depth: r() * 0.8 }); }
  for (let i = 0; i < 4; i++) fronds.push({ s: r.sign() * r.range(0.5, 1.2), len: r.range(150, 190), l: 1.15, depth: 1 + r(), front: true });
  fronds.sort((a, b) => a.depth - b.depth);
  for (const F of fronds) {
    const pts = []; const n = 34;
    const sx = Math.sin(F.s), cy = Math.cos(F.s), reach = Math.min(1, (w / 2 - 26) / (Math.abs(sx) * F.len + 1));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const X = F.front ? sx * F.len * 0.8 * t : sx * F.len * t * reach;
      const Y = F.front ? -F.len * (0.6 * t - 0.62 * t * t) : -F.len * cy * 1.55 * (t - 0.46 * t * t) + F.len * 0.12 * t * t * Math.abs(sx);
      pts.push([bx + X, by + Y]);
    }
    const lum = 18 + 14 * F.l * (0.6 + 0.4 * F.depth);
    for (let k = 2; k < n; k++) {
      const t = k / n, [x, y] = pts[k], [px, py] = pts[k - 1], ta = Math.atan2(y - py, x - px), pl = F.len * 0.115 * Math.pow(1 - t, 0.55) * Math.min(1, t * 5);
      for (const s of [-1, 1]) {
        const pa = ta + s * 1.05, ex = x + Math.cos(pa) * pl, ey = y + Math.sin(pa) * pl * 0.8;
        if (!inside(ex, ey, 3, w, h, 8)) continue;
        g.save(); g.translate(x, y); g.rotate(Math.atan2(ey - y, ex - x) + PI / 2); const L = Math.hypot(ex - x, ey - y);
        g.fillStyle = hsl(r.range(88, 102), 42, lum * r.range(0.85, 1.1)); g.beginPath(); g.ellipse(0, -L / 2, Math.max(1.6, L * 0.17), L / 2, 0, 0, TAU); g.fill(); g.restore();
      }
    }
    g.strokeStyle = hsl(70, 35, lum * 0.7); g.lineWidth = 2.2; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  }
}

function paintRoots(g, w, h, r) {
  const nz = Noise(r.int(1, 1e9)), lib = [ivyLeaf(r, 'heart'), ivyLeaf(r, 'heart')];
  g.lineCap = 'round';
  const N = 10;
  for (let i = 0; i < N; i++) {
    const x0 = lerp(30, w - 30, (i + r.range(-0.3, 0.3)) / (N - 1)), len = r.range(250, h - 30), th = r.range(2.5, 7.5);
    const pts = []; const off = r() * 50;
    for (let y = 8; y < 8 + len; y += 6) { const x = x0 + (nz.n2(y * 0.008 + off, off) - 0.5) * 70 + Math.sin(y * 0.03 + off) * 4; pts.push([clamp(x, 14, w - 14), y]); }
    const lum = r.range(18, 30);
    taper(g, pts, th, 1.1, hsl(28, 20, lum));
    const hl = pts.map(([x, y]) => [x - th * 0.18, y]); taper(g, hl, th * 0.35, 0.3, hsl(30, 18, lum * 1.5, 0.7));
    for (let k = 0; k < 3; k++) { const p = pts[r.int(5, pts.length - 2)]; const bp = walk(r, nz, p[0], p[1], PI / 2 + r.sign() * r.range(0.3, 0.8), r.range(30, 90), 5, 0.6); if (bp.every(([x, y]) => inside(x, y, 1, w, h, 8))) taper(g, bp, 2.2, 1, hsl(28, 20, lum)); }
    if (i % 3 === 1) for (let k = 0; k < 6; k++) { const p = pts[r.int(3, pts.length - 1)], a = r.sign() * r.range(0.5, 1.3) + PI / 2, sz = r.range(12, 20), lx = p[0] + Math.cos(a) * sz * 0.5; if (inside(lx, p[1], sz * 0.6, w, h, 8)) drawLeaf(g, r.pick(lib), p[0], p[1], a + PI / 2, sz, r.range(85, 110), 40, r.range(18, 28), false); }
  }
}

function paintTatter(g, w, h, r) {
  const nz = Noise(r.int(1, 1e9)), band = 64;
  g.fillStyle = 'rgb(200,200,198)';
  g.beginPath(); g.moveTo(8, 8); g.lineTo(w - 8, 8);
  // ragged strips hanging from the band
  const pts = []; let x = w - 8;
  while (x > 8) {
    const sw = r.range(10, 36), len = r.range(14, 160) * (r() < 0.2 ? 0.3 : 1), sway = r.range(-10, 10), x1 = Math.max(8, x - sw);
    const y0 = band + (nz.n2(x * 0.05, 1) - 0.5) * 16;
    pts.push([x, y0]);
    const steps = Math.max(3, Math.round(len / 10));
    for (let k = 1; k <= steps; k++) { const t = k / steps; pts.push([x - (x - x1) * 0.12 * t + sway * t * t + r.range(-1.5, 1.5), y0 + len * t]); }
    for (let k = 0; k < 4; k++) pts.push([lerp(x - (x - x1) * 0.12, x1 + (x - x1) * 0.12, (k + 0.5) / 4) + sway + r.range(-2, 2), y0 + len + r.range(-14, 4)]);
    for (let k = steps; k >= 1; k--) { const t = k / steps; pts.push([x1 + (x - x1) * 0.12 * t + sway * t * t + r.range(-1.5, 1.5), y0 + len * t]); }
    pts.push([x1, y0 + r.range(0, 10)]);
    x = x1 - (r() < 0.3 ? r.range(2, 6) : 0);
  }
  pts.forEach(([px, py]) => g.lineTo(px, Math.min(py, h - 10))); g.closePath(); g.fill();
  // threads
  g.strokeStyle = 'rgb(190,190,186)'; g.lineWidth = 1.8; g.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const p = r.pick(pts); if (p[1] < band + 10) continue; const len = r.range(8, 40), a = PI / 2 + r.range(-0.4, 0.4); g.beginPath(); g.moveTo(p[0], p[1] - 3); g.quadraticCurveTo(p[0] + Math.cos(a) * len * 0.5, p[1] + len * 0.5, Math.min(w - 10, Math.max(10, p[0] + Math.cos(a) * len)), Math.min(h - 10, p[1] + len)); g.stroke(); }
  // a few holes in the band
  erase(g, () => { for (let i = 0; i < 4; i++) { blobPath(g, r.range(30, w - 30), r.range(26, band - 6), r.range(3, 8), r, 7); g.fill(); } });
  // weave + grime (colour only, alpha untouched)
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0, p = 0; y < h; y++) for (let xx = 0; xx < w; xx++, p += 4) {
    if (!d[p + 3]) continue;
    const weave = (Math.sin(xx * 2.1) + Math.sin(y * 2.1)) * 3, grime = (nz.fbm(xx / 40, y / 40, 4) - 0.5) * 40 - smooth(band, h, y) * 30;
    const v = clamp(200 + weave + grime, 0, 255); d[p] = v; d[p + 1] = v; d[p + 2] = v - 2;
  }
  g.putImageData(img, 0, 0);
}

// ================================================================= entry points
function dispatchDecal(name) {
  const m = name.match(/^([a-z]+)(\d*)$/), base = m[1], i = m[2] ? +m[2] - 1 : 0;
  switch (base) {
    case 'sigil': return paintSigil;
    case 'diagram': return (g, w, h, r) => paintDiagram(g, w, h, r, i);
    case 'medallion': return paintMedallion;
    case 'frieze': return (g, w, h, r) => paintFrieze(g, w, h, r, i);
    case 'stele': return (g, w, h, r) => paintStele(g, w, h, r, i);
    case 'glyph': return (g, w, h, r) => paintGlyphRegion(g, w, h, r, i);
    case 'inlayband': return paintInlayBand;
    case 'graf': return (g, w, h, r) => paintGraf(g, w, h, r, i);
    case 'streak': return (g, w, h, r) => paintStreak(g, w, h, r, i);
    case 'blot': return (g, w, h, r) => paintBlot(g, w, h, r, i);
    case 'crack': return (g, w, h, r) => paintCrack(g, w, h, r, i);
    case 'mosspatch': return (g, w, h, r) => paintMoss(g, w, h, r, i);
  }
  return null;
}
function dispatchCutout(name) {
  const m = name.match(/^([a-z]+)(\d*)$/), base = m[1], i = m[2] ? +m[2] - 1 : 0;
  switch (base) {
    case 'ivy': return (g, w, h, r) => paintIvy(g, w, h, r, i);
    case 'foliage': return (g, w, h, r) => paintFoliage(g, w, h, r, i);
    case 'litter': return (g, w, h, r) => paintLitter(g, w, h, r, i);
    case 'weed': return (g, w, h, r) => paintWeed(g, w, h, r, i);
    case 'fern': return paintFern;
    case 'roots': return paintRoots;
    case 'tatter': return paintTatter;
  }
  return null;
}

export function paintDecalAtlas(canvas) {
  canvas.width = DECAL_SIZE; canvas.height = DECAL_SIZE;
  const g = canvas.getContext('2d'); g.clearRect(0, 0, DECAL_SIZE, DECAL_SIZE);
  for (const [name, rect] of Object.entries(DECAL_ATLAS)) { const fn = dispatchDecal(name); if (fn) runRegion(g, rect, name, fn); }
  return canvas;
}
export function paintCutoutAtlas(canvas) {
  canvas.width = CUTOUT_SIZE; canvas.height = CUTOUT_SIZE;
  const g = canvas.getContext('2d'); g.clearRect(0, 0, CUTOUT_SIZE, CUTOUT_SIZE);
  for (const [name, rect] of Object.entries(CUTOUT_ATLAS)) { const fn = dispatchCutout(name); if (fn) runRegion(g, rect, name, fn); }
  return canvas;
}

// the invented script, for other decal painters: GLYPHS.lexicon() -> 56 glyphs; GLYPHS.draw(g, G, x, y, size, strokeWidth = 0.08, rot = 0) strokes/fills with the
// context's current styles (set strokeStyle, fillStyle, lineCap first); GLYPHS.make(rng) invents a new one; GLYPHS.numeral(g, n, x, y, unit, angle) draws a count;
// GLYPHS.RNG(seed) is the seeded generator used here (r() in 0..1, r.pick(array), r.int(a, b), r.range(a, b)).
export const GLYPHS = { make: makeGlyph, draw: drawGlyph, lexicon, numeral, RNG };
