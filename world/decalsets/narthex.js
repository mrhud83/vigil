// world/decalsets/narthex.js — signs, tablets, notices, the tiled wall diagram and fixture stains of the narthex + stair hall.
// items: [name, widthPx, heightPx] on a 4096 px page. paint(g, name, w, h) draws into a w×h region of a 2D canvas (origin top-left, clipped).
// All script is the invented glyph system (src/atlas.js GLYPHS); numerals are GLYPHS.numeral (bars of four + dots).
// PAINT decals multiply the lit surface by rgb/0.30: a mid grey (#959595) leaves the surface unchanged, white brightens ~3x.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['narthex_sign_ablution', 480, 192], ['narthex_sign_archive', 480, 192], ['narthex_sign_garden', 480, 192], ['narthex_sign_stair', 480, 192],
  ['narthex_rules', 640, 960],          // the rules of the hours (engraved travertine tablet)
  ['narthex_count', 760, 520],          // painted counting table
  ['narthex_plates', 512, 384],         // 8 x 8 locker number plates (64 x 48 each)
  ['narthex_notices1', 440, 580], ['narthex_notices2', 440, 580], ['narthex_notices3', 440, 580],
  ['narthex_mural', 1400, 900],         // the tiled wall diagram of the hours
  ['narthex_wayfind', 900, 380],        // enamel wayfinding board
  ['narthex_dial', 512, 512],           // engraved face of the fallen hour-dial
  ['narthex_soot', 380, 560],           // fire soot plume
  ['narthex_rust1', 100, 420], ['narthex_rust2', 100, 420],
  ['narthex_tally', 360, 240],          // squatters' charcoal tally and marks
];

const TAU = Math.PI * 2;
const lex = () => GLYPHS.lexicon();
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// a "word" of n glyphs from the lexicon (seeded), each s px, stroke W (in glyph units)
function word(g, R, x, y, s, n, W = 0.09) { const L = lex(); for (let i = 0; i < n; i++) GLYPHS.draw(g, L[Math.floor(R() * L.length)], x + i * s * 0.92 + s / 2, y, s, W); return n * s * 0.92; }
// a line of words up to width wmax
function textLine(g, R, x, y, s, wmax, W) { let cx = x; while (cx < x + wmax - s) { const n = 1 + Math.floor(R() * 4); if (cx + n * s * 0.92 > x + wmax) break; cx += word(g, R, cx, y, s, n, W) + s * 0.5; } }
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function blob(g, R, x, y, r, n = 9) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (0.55 + 0.6 * R()); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
function erase(g, fn) { g.save(); g.globalCompositeOperation = 'destination-out'; fn(); g.restore(); }
// enamel chips: black iron showing, with a rust halo
function chips(g, R, w, h, n, rmax, edge = true) {
  for (let i = 0; i < n; i++) {
    let x = R() * w, y = R() * h;
    if (edge && R() < 0.7) { if (R() < 0.5) x = R() < 0.5 ? R() * rmax * 2 : w - R() * rmax * 2; else y = R() < 0.5 ? R() * rmax * 2 : h - R() * rmax * 2; }
    const r = rmax * (0.25 + R() * 0.75);
    g.fillStyle = rgba(120, 62, 26, 0.55); blob(g, R, x, y, r * 1.45);
    g.fillStyle = rgba(28, 24, 22, 1); blob(g, R, x, y, r);
  }
}
function rustRun(g, x, y, len, wid, a = 0.5) {
  const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, rgba(105, 52, 20, a)); gr.addColorStop(0.4, rgba(120, 66, 30, a * 0.6)); gr.addColorStop(1, rgba(120, 70, 35, 0));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - wid * 0.5, y); g.quadraticCurveTo(x - wid * 0.2, y + len * 0.6, x, y + len); g.quadraticCurveTo(x + wid * 0.25, y + len * 0.5, x + wid * 0.5, y); g.fill();
}
function grime(g, R, w, h, n, a = 0.12, col = [50, 40, 30]) {
  for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = (0.05 + R() * 0.25) * Math.max(w, h); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col[0], col[1], col[2], a * R())); gr.addColorStop(1, rgba(col[0], col[1], col[2], 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
}
function screw(g, x, y, r) { g.fillStyle = rgba(60, 52, 44, 1); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = rgba(150, 140, 120, 0.8); g.lineWidth = r * 0.35; g.beginPath(); g.moveTo(x - r * 0.7, y); g.lineTo(x + r * 0.7, y); g.stroke(); }
// torn paper sheet path (local coords)
function tornRect(g, R, w, h, tear = 0.04) {
  const pts = [], k = Math.max(w, h) * tear;
  const edge = (x0, y0, x1, y1, n, j) => { for (let i = 0; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (R() - 0.5) * j, y0 + (y1 - y0) * t + (R() - 0.5) * j]); } };
  edge(0, 0, w, 0, 10, k * 0.4); edge(w, 0, w, h, 10, k * 0.4); edge(w, h, 0, h, 14, k * 1.4); edge(0, h, 0, 0, 10, k * 0.4);
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
}

// ---------------------------------------------------------------- enamel door signs
const ICON = {
  ablution(g, s) { g.lineWidth = s * 0.07; for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k <= 16; k++) { const x = -0.4 * s + k / 16 * 0.8 * s, y = (-0.18 + i * 0.16) * s + Math.sin(k / 16 * TAU * 1.5) * 0.05 * s; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.beginPath(); g.arc(0, 0.22 * s, 0.32 * s, 0.15, Math.PI - 0.15); g.stroke(); },
  archive(g, s) { g.lineWidth = s * 0.07; for (let i = 0; i < 3; i++) g.strokeRect(-0.34 * s + i * 0.05 * s, -0.36 * s + i * 0.24 * s, 0.6 * s, 0.18 * s); g.beginPath(); g.arc(0.32 * s, -0.3 * s, 0.07 * s, 0, TAU); g.fill(); },
  garden(g, s) { g.lineWidth = s * 0.07; g.beginPath(); g.arc(0, -0.1 * s, 0.22 * s, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 0.3 * s, -0.1 * s + Math.sin(a) * 0.3 * s); g.lineTo(Math.cos(a) * 0.4 * s, -0.1 * s + Math.sin(a) * 0.4 * s); g.stroke(); } g.beginPath(); g.moveTo(-0.42 * s, 0.38 * s); g.lineTo(0.42 * s, 0.38 * s); g.stroke(); g.beginPath(); g.moveTo(0, 0.38 * s); g.lineTo(0, 0.14 * s); g.stroke(); },
  stair(g, s) { g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(-0.42 * s, 0.38 * s); for (let i = 0; i < 4; i++) { g.lineTo((-0.42 + i * 0.2) * s, (0.38 - (i + 1) * 0.18) * s); g.lineTo((-0.22 + i * 0.2) * s, (0.38 - (i + 1) * 0.18) * s); } g.stroke(); g.beginPath(); g.moveTo(0.1 * s, -0.42 * s); g.lineTo(0.38 * s, -0.42 * s); g.lineTo(0.38 * s, -0.14 * s); g.stroke(); },
};
function sign(g, w, h, kind, R) {
  const bg = { ablution: [26, 62, 92], archive: [96, 34, 26], garden: [30, 72, 50], stair: [30, 40, 78] }[kind];
  // white-ish border plate, then enamel field
  roundRect(g, 2, 2, w - 4, h - 4, 22); g.fillStyle = rgba(236, 228, 204); g.fill();
  roundRect(g, 12, 12, w - 24, h - 24, 14); g.fillStyle = rgba(...bg); g.fill();
  g.strokeStyle = rgba(236, 228, 204); g.lineWidth = 4; roundRect(g, 22, 22, w - 44, h - 44, 9); g.stroke();
  g.save(); g.translate(h * 0.5, h * 0.5); g.strokeStyle = g.fillStyle = rgba(240, 230, 200); ICON[kind](g, h * 0.62); g.restore();
  g.fillStyle = g.strokeStyle = rgba(240, 230, 200);
  word(g, R, h * 0.98, h * 0.42, h * 0.3, 3, 0.1);
  g.globalAlpha = 0.85; word(g, R, h * 0.98, h * 0.74, h * 0.16, 5, 0.12); g.globalAlpha = 1;
  g.strokeStyle = rgba(240, 230, 200); GLYPHS.numeral(g, 2 + (seedOf(kind) % 9), w - h * 0.62, h * 0.74, h * 0.045);
  // wear
  for (const [sx, sy] of [[30, h / 2], [w - 30, h / 2]]) { screw(g, sx, sy, 7); rustRun(g, sx, sy + 6, h * 0.5, 14, 0.6); }
  chips(g, R, w, h, 14, 10);
  grime(g, R, w, h, 6, 0.25);
  g.fillStyle = rgba(60, 50, 40, 0.18); g.fillRect(0, h * 0.72, w, h * 0.28);   // dust settled on the lower edge
}

// ---------------------------------------------------------------- rules of the hours (engraved: white = carved)
function rules(g, w, h, R) {
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'butt';
  g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.strokeRect(30, 30, w - 60, h - 60);
  // head: nine-part disc
  const cx = w / 2, cy = 150, r = 92; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r * 0.62, 0, TAU); g.stroke();
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i / 9 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); GLYPHS.numeral(g, i + 1, cx + Math.cos(a) * (r + 28) - 10, cy + Math.sin(a) * (r + 28), 4.5); }
  g.beginPath(); g.arc(cx, cy, r * 0.62, -Math.PI / 2 + 8 / 9 * TAU, -Math.PI / 2 + TAU); g.lineTo(cx, cy); g.closePath(); g.fill();   // the ninth sector, filled
  word(g, R, 60, 300, 46, 4, 0.1); word(g, R, w - 60 - 4 * 46 * 0.92, 300, 46, 4, 0.1);
  g.lineWidth = 3; g.beginPath(); g.moveTo(60, 336); g.lineTo(w - 60, 336); g.stroke();
  for (let i = 0; i < 9; i++) {
    const y = 380 + i * 60;
    GLYPHS.numeral(g, i + 1, 60, y, 4);
    textLine(g, R, 150, y, 30, w - 210, 0.11);
  }
  g.lineWidth = 3; g.beginPath(); g.moveTo(60, h - 70); g.lineTo(w - 60, h - 70); g.stroke();
  word(g, R, w / 2 - 70, h - 46, 30, 5, 0.11);
  // damage: a chipped corner and a crack (shallow engraved lines read as damage)
  erase(g, () => { g.fillStyle = '#000'; g.beginPath(); g.moveTo(w, h - 120); g.lineTo(w - 90, h); g.lineTo(w, h); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(w, h - 122); g.lineTo(w - 92, h); g.lineTo(w - 80, h); g.lineTo(w, h - 104); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; g.beginPath(); let x = w * 0.7, y = 0; g.moveTo(x, y); while (y < h * 0.6) { x += (R() - 0.55) * 24; y += 14 + R() * 20; g.lineTo(x, y); } g.stroke();
}

// ---------------------------------------------------------------- counting table (painted board)
function count(g, w, h, R) {
  g.fillStyle = rgba(64, 70, 58); g.fillRect(0, 0, w, h);                              // dark green board paint
  grime(g, R, w, h, 10, 0.25, [20, 22, 18]);
  g.strokeStyle = g.fillStyle = rgba(222, 212, 180);
  g.lineWidth = 5; g.strokeRect(16, 16, w - 32, h - 32);
  word(g, R, 40, 56, 40, 6, 0.1);
  const cols = 7, rows = 6, x0 = 40, y0 = 100, cw = (w - 80) / cols, rh = (h - 140) / rows;
  g.lineWidth = 2.5;
  for (let c = 0; c <= cols; c++) { g.beginPath(); g.moveTo(x0 + c * cw, y0); g.lineTo(x0 + c * cw, y0 + rows * rh); g.stroke(); }
  for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(x0, y0 + r * rh); g.lineTo(x0 + cols * cw, y0 + r * rh); g.stroke(); }
  for (let c = 1; c < cols; c++) GLYPHS.draw(g, lex()[(c * 7) % 56], x0 + c * cw + cw / 2, y0 + rh / 2, rh * 0.62, 0.11);
  for (let r = 1; r < rows; r++) { GLYPHS.draw(g, lex()[(r * 11 + 3) % 56], x0 + cw / 2, y0 + r * rh + rh / 2, rh * 0.62, 0.11);
    for (let c = 1; c < cols; c++) {
      if (R() < 0.15) { g.save(); g.fillStyle = rgba(60, 66, 54); g.fillRect(x0 + c * cw + 4, y0 + r * rh + 4, cw - 8, rh - 8); g.restore(); continue; }   // painted out
      g.save(); g.strokeStyle = R() < 0.25 ? rgba(240, 236, 226) : rgba(222, 212, 180); GLYPHS.numeral(g, 1 + Math.floor(R() * 15), x0 + c * cw + 10, y0 + r * rh + rh / 2, 4.2); g.restore();
    }
  }
  // later chalk marks over it
  g.strokeStyle = 'rgba(245,245,240,0.55)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = 60 + R() * (w - 120), y = y0 + R() * rows * rh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + R() * 40, y - 10 + R() * 20); g.stroke(); }
  chips(g, R, w, h, 30, 14);
  rustRun(g, 26, 26, 200, 14, 0.5); rustRun(g, w - 26, 26, 160, 14, 0.5);
}

// ---------------------------------------------------------------- locker number plates (8 x 8, 64 x 48)
function plates(g, w, h, R) {
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const x = i * 64, y = j * 48, n = j * 8 + i + 1;
    g.save(); g.translate(x + 32, y + 24);
    g.fillStyle = rgba(150, 118, 60); g.beginPath(); g.ellipse(0, 0, 29, 21, 0, 0, TAU); g.fill();           // brass rim
    g.fillStyle = rgba(228, 220, 196); g.beginPath(); g.ellipse(0, 0, 25, 17, 0, 0, TAU); g.fill();          // enamel
    g.strokeStyle = g.fillStyle = rgba(30, 28, 30);
    GLYPHS.numeral(g, n, -21 + Math.max(0, (6 - (Math.floor(n / 4) + n % 4)) * 2.2), -2, 2.4);
    g.fillStyle = rgba(30, 28, 30); g.fillRect(-14, 9, 28, 1.6);
    if (R() < 0.35) { g.fillStyle = rgba(30, 26, 24, 0.9); blob(g, R, (R() - 0.5) * 30, (R() - 0.5) * 20, 6); }
    g.fillStyle = rgba(90, 60, 30, 0.25 + R() * 0.25); g.beginPath(); g.ellipse(0, 6, 25, 10, 0, 0, Math.PI); g.fill();
    g.restore();
  }
}

// ---------------------------------------------------------------- layered pasted notices
function notices(g, w, h, R, variant) {
  const papers = [[214, 200, 160], [196, 206, 210], [222, 214, 190], [210, 176, 120], [200, 190, 200], [180, 196, 170]];
  // old glue ghosts
  g.fillStyle = rgba(120, 100, 70, 0.25); for (let i = 0; i < 6; i++) g.fillRect(R() * w * 0.8, R() * h * 0.8, 60 + R() * 120, 60 + R() * 150);
  const n = 7 + variant * 2;
  for (let i = 0; i < n; i++) {
    const pw = 110 + R() * 190, ph = 130 + R() * 230, x = R() * (w - pw * 0.6) - 20, y = R() * (h - ph * 0.5) - 20, rot = (R() - 0.5) * 0.12, col = papers[Math.floor(R() * papers.length)], fade = 0.75 + R() * 0.25;
    g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate(rot); g.translate(-pw / 2, -ph / 2);
    tornRect(g, R, pw, ph, 0.03 + R() * 0.05); g.fillStyle = rgba(col[0] * fade, col[1] * fade, col[2] * fade); g.fill();
    g.clip();
    g.fillStyle = g.strokeStyle = rgba(40, 36, 34, 0.85);
    const kind = Math.floor(R() * 4);
    if (kind === 0) { word(g, R, 12, 26, 22, 4, 0.12); for (let l = 0; l < 9; l++) textLine(g, R, 12, 60 + l * 18, 12, pw - 24, 0.13); }
    else if (kind === 1) { g.lineWidth = 3; g.beginPath(); g.arc(pw / 2, ph * 0.38, pw * 0.3, 0, TAU); g.stroke(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.beginPath(); g.moveTo(pw / 2, ph * 0.38); g.lineTo(pw / 2 + Math.cos(a) * pw * 0.3, ph * 0.38 + Math.sin(a) * pw * 0.3); g.stroke(); } word(g, R, 12, ph * 0.8, 18, 5, 0.12); }
    else if (kind === 2) { g.fillStyle = rgba(150, 40, 30, 0.9); g.fillRect(0, 0, pw, 34); g.fillStyle = rgba(236, 226, 200); word(g, R, 10, 17, 20, 4, 0.13); g.fillStyle = g.strokeStyle = rgba(40, 36, 34, 0.85); for (let l = 0; l < 6; l++) { GLYPHS.numeral(g, 1 + Math.floor(R() * 12), 12, 56 + l * 22, 2.2); textLine(g, R, 52, 56 + l * 22, 12, pw - 64, 0.13); } }
    else { for (let l = 0; l < 4; l++) textLine(g, R, 10, 24 + l * 22, 16, pw - 20, 0.12); g.strokeStyle = rgba(120, 40, 40, 0.6); g.lineWidth = 3; g.beginPath(); g.arc(pw * 0.7, ph * 0.7, 26, 0, TAU); g.stroke(); GLYPHS.draw(g, lex()[Math.floor(R() * 56)], pw * 0.7, ph * 0.7, 30, 0.12); }
    // water stain + sun fade
    const gr = g.createLinearGradient(0, 0, 0, ph); gr.addColorStop(0, 'rgba(255,250,235,0.12)'); gr.addColorStop(1, 'rgba(90,70,40,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, pw, ph);
    g.restore();
    // pins / glue at the corners
    g.fillStyle = rgba(70, 60, 50); g.beginPath(); g.arc(x + 10, y + 10, 3.5, 0, TAU); g.fill();
    if (R() < 0.5) { g.beginPath(); g.arc(x + pw - 10, y + 10, 3.5, 0, TAU); g.fill(); }
    // torn-away patches revealing the board
    if (R() < 0.45) erase(g, () => { g.fillStyle = '#000'; blob(g, R, x + R() * pw, y + ph * (0.5 + R() * 0.5), 20 + R() * 40, 11); });
  }
  grime(g, R, w, h, 8, 0.2);
  const gr = g.createLinearGradient(0, h * 0.6, 0, h); gr.addColorStop(0, 'rgba(70,55,35,0)'); gr.addColorStop(1, 'rgba(70,55,35,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- the tiled wall diagram
function mural(g, w, h, R) {
  const T = 30;                                                                          // tile size px (≈ 15 cm)
  // field: ultramarine glaze with per-tile variation
  for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) { const k = 0.85 + R() * 0.25; g.fillStyle = rgba(34 * k, 56 * k, 118 * k); g.fillRect(x, y, T, T); }
  const cx = w * 0.5, cy = h * 0.5;
  // nine hour sectors (alternating glaze), the ninth in terracotta
  for (let i = 0; i < 9; i++) {
    const a0 = -Math.PI / 2 + i / 9 * TAU, a1 = a0 + TAU / 9;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, h * 0.46, a0, a1); g.closePath();
    g.fillStyle = i === 8 ? rgba(170, 82, 46, 0.95) : i % 2 ? rgba(40, 72, 136, 0.9) : rgba(28, 48, 100, 0.9); g.fill();
  }
  // orbits
  g.strokeStyle = rgba(232, 220, 186); g.lineWidth = 7;
  for (const r of [0.2, 0.3, 0.38, 0.46]) { g.beginPath(); g.arc(cx, cy, h * r, 0, TAU); g.stroke(); }
  g.lineWidth = 4; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i / 9 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * h * 0.2, cy + Math.sin(a) * h * 0.2); g.lineTo(cx + Math.cos(a) * h * 0.46, cy + Math.sin(a) * h * 0.46); g.stroke(); }
  // bodies on the orbits, each with its phase
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i + 0.5) / 9 * TAU, r = h * (i % 3 === 0 ? 0.3 : i % 3 === 1 ? 0.38 : 0.46 - 0.04);
    g.fillStyle = rgba(214, 170, 70); g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 18, 0, TAU); g.fill();
    g.fillStyle = rgba(24, 34, 70); g.beginPath(); g.arc(cx + Math.cos(a) * r + 18 * (i / 8 - 0.5) * 1.6, cy + Math.sin(a) * r, 16, 0, TAU); g.fill();
    g.save(); g.fillStyle = g.strokeStyle = rgba(232, 220, 186); GLYPHS.numeral(g, i + 1, cx + Math.cos(a) * h * 0.25 - 12, cy + Math.sin(a) * h * 0.25, 3.4); g.restore(); }
  // the hollow sun: gold disc with a dark void
  g.fillStyle = rgba(222, 176, 72); g.beginPath(); g.arc(cx, cy, h * 0.15, 0, TAU); g.fill();
  g.fillStyle = rgba(18, 18, 26); g.beginPath(); g.arc(cx + 6, cy - 4, h * 0.075, 0, TAU); g.fill();
  g.strokeStyle = rgba(240, 210, 120); g.lineWidth = 3; for (let i = 0; i < 27; i++) { const a = i / 27 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * h * 0.16, cy + Math.sin(a) * h * 0.16); g.lineTo(cx + Math.cos(a) * h * 0.185, cy + Math.sin(a) * h * 0.185); g.stroke(); }
  // side columns: procession of counts and cartouches
  for (const side of [0, 1]) {
    const x0 = side ? w - 230 : 40;
    g.fillStyle = rgba(232, 220, 186); g.fillRect(x0, 50, 190, h - 100);
    g.fillStyle = rgba(34, 52, 104); g.fillRect(x0 + 8, 58, 174, h - 116);
    g.fillStyle = g.strokeStyle = rgba(232, 220, 186);
    for (let i = 0; i < 9; i++) { const y = 100 + i * (h - 200) / 8; GLYPHS.draw(g, lex()[(i * 5 + side * 17) % 56], x0 + 50, y, 52, 0.1); GLYPHS.numeral(g, side ? 9 - i : i + 1, x0 + 96, y, 3.2); }
  }
  // the long arc of procession across the top, with arrows of travel
  g.strokeStyle = rgba(214, 170, 70); g.lineWidth = 9; g.beginPath(); g.arc(cx, h * 1.35, h * 1.27, Math.PI * 1.32, Math.PI * 1.68); g.stroke();
  // grout lines
  g.strokeStyle = 'rgba(200,196,186,0.35)'; g.lineWidth = 1.5;
  for (let x = 0; x <= w; x += T) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += T) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  // per-tile glaze crazing / sheen variation
  for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) if (R() < 0.3) { g.fillStyle = `rgba(255,255,255,${0.04 + R() * 0.06})`; g.fillRect(x + 2, y + 2, T - 4, T - 4); }
  // missing tiles: patches of grey mortar bed with comb marks, edged with broken tiles
  const holes = [[0.82, 0.78, 5, 4], [0.12, 0.88, 4, 3], [0.6, 0.12, 3, 2], [0.33, 0.62, 2, 2], [0.95, 0.3, 2, 5], [0.05, 0.2, 2, 3]];
  for (const [fx, fy, nx, ny] of holes) {
    const tx = Math.floor(fx * w / T), ty = Math.floor(fy * h / T);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if ((i === 0 || i === nx - 1 || j === 0 || j === ny - 1) && R() < 0.4) continue;
      const x = (tx + i - (nx >> 1)) * T, y = (ty + j - (ny >> 1)) * T;
      g.fillStyle = rgba(150, 146, 136); g.fillRect(x, y, T, T);
      g.strokeStyle = 'rgba(100,96,90,0.7)'; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + 4 + k * 7, y + 2); g.lineTo(x + 2 + k * 7, y + T - 2); g.stroke(); }
    }
  }
  // efflorescence and damp running down from the top, rust bleeding from the old fixings
  grime(g, R, w, h, 14, 0.18, [60, 56, 46]);
  for (let i = 0; i < 10; i++) { const x = R() * w; const gr = g.createLinearGradient(0, 0, 0, h * (0.3 + R() * 0.6)); gr.addColorStop(0, 'rgba(235,232,220,0.4)'); gr.addColorStop(1, 'rgba(235,232,220,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + R() * 22, h); }
  for (const x of [20, w - 20]) for (const y of [20, h - 20]) { screw(g, x, y, 8); rustRun(g, x, y + 6, 140, 18, 0.55); }
  // a squatter's marks over the lower corner (invented signs, charcoal)
  g.strokeStyle = 'rgba(20,18,16,0.75)'; g.lineWidth = 6; g.lineCap = 'round';
  GLYPHS.numeral(g, 13, w * 0.72, h * 0.93, 5);
  g.beginPath(); g.arc(w * 0.62, h * 0.9, 26, 0.3, TAU - 0.3); g.stroke();
}

// ---------------------------------------------------------------- wayfinding board
function wayfind(g, w, h, R) {
  roundRect(g, 2, 2, w - 4, h - 4, 18); g.fillStyle = rgba(228, 220, 196); g.fill();
  roundRect(g, 14, 14, w - 28, h - 28, 10); g.fillStyle = rgba(24, 30, 44); g.fill();
  g.fillStyle = g.strokeStyle = rgba(232, 222, 196);
  word(g, R, 40, 54, 40, 7, 0.1);
  g.fillRect(36, 84, w - 72, 4);
  const rows = [['stair', 0], ['ablution', Math.PI], ['archive', Math.PI], ['garden', Math.PI / 2]];
  rows.forEach(([k, a], i) => {
    const y = 128 + i * 60;
    g.save(); g.translate(70, y); ICON[k](g, 44); g.restore();
    word(g, R, 116, y, 30, 3 + (i % 2), 0.11);
    g.save(); g.fillStyle = rgba(206, 160, 70); g.translate(w - 80, y); g.rotate(a);
    g.beginPath(); g.moveTo(22, 0); g.lineTo(2, -18); g.lineTo(2, -7); g.lineTo(-22, -7); g.lineTo(-22, 7); g.lineTo(2, 7); g.lineTo(2, 18); g.closePath(); g.fill(); g.restore();
    g.save(); g.strokeStyle = rgba(232, 222, 196); GLYPHS.numeral(g, 3 + i * 2, w - 220, y, 3.6); g.restore();
  });
  chips(g, R, w, h, 26, 12);
  for (const x of [26, w - 26]) { screw(g, x, h / 2, 7); rustRun(g, x, h / 2 + 6, h * 0.45, 14, 0.6); }
  grime(g, R, w, h, 8, 0.25);
}

// ---------------------------------------------------------------- dial face (engraved)
function dial(g, w, h, R) {
  const c = w / 2; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'butt';
  g.lineWidth = 10; g.beginPath(); g.arc(c, c, c - 10, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 34, 0, TAU); g.stroke(); g.beginPath(); g.arc(c, c, c * 0.52, 0, TAU); g.stroke();
  for (let i = 0; i < 81; i++) { const a = -Math.PI / 2 + i / 81 * TAU, big = i % 9 === 0; g.lineWidth = big ? 6 : 2; g.beginPath(); g.moveTo(c + Math.cos(a) * (c - 34), c + Math.sin(a) * (c - 34)); g.lineTo(c + Math.cos(a) * (c - (big ? 70 : 50)), c + Math.sin(a) * (c - (big ? 70 : 50))); g.stroke(); }
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i + 0.5) / 9 * TAU; GLYPHS.draw(g, lex()[(i * 3 + 1) % 56], c + Math.cos(a) * c * 0.66, c + Math.sin(a) * c * 0.66, 50, 0.1); }
  g.lineWidth = 5; g.beginPath(); g.arc(c, c, c * 0.3, 0, TAU); g.stroke();
  g.beginPath(); g.arc(c, c, c * 0.24, 0, TAU); g.moveTo(c + c * 0.2, c - 6); g.arc(c - 8, c - 6, c * 0.2, 0, TAU); g.fill('evenodd');
  // scratches
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 14; i++) { const x = R() * w, y = R() * h, a = R() * TAU, l = 20 + R() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}

// ---------------------------------------------------------------- soot, rust, tally
function soot(g, w, h, R) {
  for (let i = 0; i < 70; i++) {
    const t = R(), y = h * (1 - t) - R() * 30, x = w / 2 + (R() - 0.5) * w * (0.15 + t * 0.75), r = 20 + t * 90 * (0.5 + R());
    const gr = g.createRadialGradient(x, y, 0, x, y, r); const a = 0.16 * (1 - t * 0.6);
    gr.addColorStop(0, rgba(14, 12, 10, a)); gr.addColorStop(1, rgba(14, 12, 10, 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  const gr = g.createRadialGradient(w / 2, h, 0, w / 2, h, w * 0.4); gr.addColorStop(0, rgba(10, 8, 6, 0.7)); gr.addColorStop(1, rgba(10, 8, 6, 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function rust(g, w, h, R) {
  for (let k = 0; k < 4; k++) rustRun(g, w / 2 + (R() - 0.5) * w * 0.4, 6 + R() * 10, h * (0.5 + R() * 0.5), 16 + R() * 30, 0.35 + R() * 0.3);
  g.fillStyle = rgba(90, 44, 18, 0.7); blob(g, R, w / 2, 10, 12);
}
function tally(g, w, h, R) {
  g.strokeStyle = 'rgba(18,16,14,0.85)'; g.lineCap = 'round'; g.lineWidth = 5;
  for (let grp = 0; grp < 6; grp++) { const x0 = 16 + grp * 55, y0 = 26 + (grp % 2) * 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x0 + i * 9 + (R() - 0.5) * 3, y0); g.lineTo(x0 + i * 9 + (R() - 0.5) * 4, y0 + 52); g.stroke(); } if (grp < 5) { g.beginPath(); g.moveTo(x0 - 4, y0 + 40); g.lineTo(x0 + 34, y0 + 10); g.stroke(); } }
  g.lineWidth = 6; g.beginPath(); g.arc(80, 160, 44, 0.4, TAU - 0.4); g.stroke(); g.beginPath(); g.moveTo(80, 160); g.lineTo(130, 150); g.stroke();
  g.strokeStyle = 'rgba(150,40,30,0.8)'; g.lineWidth = 7; g.beginPath(); g.moveTo(190, 200); g.lineTo(330, 140); g.moveTo(330, 140); g.lineTo(300, 128); g.moveTo(330, 140); g.lineTo(312, 166); g.stroke();
  g.strokeStyle = 'rgba(18,16,14,0.85)'; g.lineWidth = 4; GLYPHS.draw(g, lex()[33], 240, 110, 60, 0.12);
}

export function paint(g, name, w, h) {
  const R = GLYPHS.RNG(seedOf(name));
  g.lineCap = 'butt'; g.lineJoin = 'miter';
  if (name.startsWith('narthex_sign_')) return sign(g, w, h, name.slice(13), R);
  if (name === 'narthex_rules') return rules(g, w, h, R);
  if (name === 'narthex_count') return count(g, w, h, R);
  if (name === 'narthex_plates') return plates(g, w, h, R);
  if (name.startsWith('narthex_notices')) return notices(g, w, h, R, +name.slice(-1));
  if (name === 'narthex_mural') return mural(g, w, h, R);
  if (name === 'narthex_wayfind') return wayfind(g, w, h, R);
  if (name === 'narthex_dial') return dial(g, w, h, R);
  if (name === 'narthex_soot') return soot(g, w, h, R);
  if (name.startsWith('narthex_rust')) return rust(g, w, h, R);
  if (name === 'narthex_tally') return tally(g, w, h, R);
}
