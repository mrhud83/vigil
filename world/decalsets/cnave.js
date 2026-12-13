// world/decalsets/cnave.js — decals of the cathedral NAVE zone (see world/decal-index.js for the contract).
// Bronze count medallions of the processional floor, the portal frieze, plinth inscriptions, verdigris runs under the torn bronze bands,
// enamel cell plates of the west-aisle cells, the restorers' survey sheet and notices, squatters' marks, soot, a tide-line stain,
// a bronze glyph row for the threshold, and the chevron marks on the piers (all pointing north). Invented glyphs only.
// PAINT decals multiply the lit surface by rgb/0.30: mid grey (#959595) leaves it unchanged; ENGRAVED / BRONZE use alpha only.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['cnave_count1', 384, 384], ['cnave_count2', 384, 384], ['cnave_count3', 384, 384], ['cnave_count4', 384, 384], ['cnave_count5', 384, 384], ['cnave_count6', 384, 384],
  ['cnave_frieze', 2048, 160],
  ['cnave_plinth1', 512, 256], ['cnave_plinth2', 512, 256], ['cnave_plinth3', 512, 256],
  ['cnave_verd1', 128, 640], ['cnave_verd2', 128, 640],
  ['cnave_cell1', 256, 128], ['cnave_cell2', 256, 128], ['cnave_cell3', 256, 128], ['cnave_cell4', 256, 128], ['cnave_cell5', 256, 128], ['cnave_cell6', 256, 128],
  ['cnave_survey', 640, 800],
  ['cnave_notice1', 400, 560], ['cnave_notice2', 400, 560],
  ['cnave_squat', 760, 380],
  ['cnave_tide', 512, 512],
  ['cnave_soot', 380, 560],
  ['cnave_glyphrow', 1024, 96],
  ['cnave_arrow', 256, 256],
];

const TAU = Math.PI * 2;
const lex = () => GLYPHS.lexicon();
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function mkR(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function word(g, R, x, y, s, n, W = 0.09) { const L = lex(); for (let i = 0; i < n; i++) GLYPHS.draw(g, L[Math.floor(R() * L.length)], x + i * s * 0.92 + s / 2, y, s, W); return n * s * 0.92; }
function textLine(g, R, x, y, s, wmax, W) { let cx = x; while (cx < x + wmax - s) { const n = 1 + Math.floor(R() * 4); if (cx + n * s * 0.92 > x + wmax) break; cx += word(g, R, cx, y, s, n, W) + s * 0.5; } }
function blob(g, R, x, y, r, n = 9) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (0.55 + 0.6 * R()); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
function erase(g, fn) { g.save(); g.globalCompositeOperation = 'destination-out'; fn(); g.restore(); }
function wear(g, R, w, h, n, rmax) { erase(g, () => { g.fillStyle = '#000'; for (let i = 0; i < n; i++) blob(g, R, R() * w, R() * h, rmax * (0.2 + R() * 0.8), 7); }); }
function grime(g, R, w, h, n, a = 0.12, col = [50, 40, 30]) {
  for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = (0.05 + R() * 0.25) * Math.max(w, h); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col[0], col[1], col[2], a * R())); gr.addColorStop(1, rgba(col[0], col[1], col[2], 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
}
function tornRect(g, R, w, h, tear = 0.04) {
  const pts = [], k = Math.max(w, h) * tear;
  const edge = (x0, y0, x1, y1, n, j) => { for (let i = 0; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (R() - 0.5) * j, y0 + (y1 - y0) * t + (R() - 0.5) * j]); } };
  edge(0, 0, w, 0, 10, k * 0.4); edge(w, 0, w, h, 10, k * 0.4); edge(w, h, 0, h, 14, k * 1.4); edge(0, h, 0, 0, 10, k * 0.4);
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
}

export function paint(g, name, w, h) {
  const R = mkR(seedOf(name));
  g.lineCap = 'round'; g.lineJoin = 'round';
  // ---------------------------------------------------------------- bronze count medallions: ring, 24 ticks, the count, a pointer north (bottom of the image is laid to the south)
  if (name.startsWith('cnave_count')) {
    const n = +name.slice(11), cx = w / 2, cy = h / 2, r = w * 0.46;
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineWidth = w * 0.03; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    g.lineWidth = w * 0.012; g.beginPath(); g.arc(cx, cy, r * 0.8, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, l = i % 6 === 0 ? 0.14 : i % 2 ? 0.05 : 0.08; g.lineWidth = w * (i % 6 ? 0.01 : 0.02); g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82); g.lineTo(cx + Math.cos(a) * r * (0.82 + l), cy + Math.sin(a) * r * (0.82 + l)); g.stroke(); }
    // filled sectors: n of 6 (the count advancing towards the apse)
    for (let i = 0; i < 6; i++) { const a0 = -Math.PI / 2 + i / 6 * TAU + 0.06, a1 = a0 + TAU / 6 - 0.12; g.beginPath(); g.arc(cx, cy, r * 0.74, a0, a1); g.arc(cx, cy, r * (i < n ? 0.56 : 0.7), a1, a0, true); g.closePath(); if (i < n) g.fill(); else { g.lineWidth = w * 0.008; g.stroke(); } }
    // central numeral and a pointer (towards the top of the image = north when laid with rot PI)
    GLYPHS.numeral(g, n * 7 + 3, cx - w * 0.12, cy + w * 0.02, w * 0.05, 0);
    g.beginPath(); g.moveTo(cx, cy - r * 0.52); g.lineTo(cx - w * 0.05, cy - r * 0.34); g.lineTo(cx + w * 0.05, cy - r * 0.34); g.closePath(); g.fill();
    // prised and worn: chunks of the inlay missing
    wear(g, R, w, h, 4 + n, w * 0.06);
    return;
  }
  // ---------------------------------------------------------------- frieze over the portal (engraved)
  if (name === 'cnave_frieze') {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 2; g.strokeRect(22, 22, w - 44, h - 44);
    let x = 50; const L = lex();
    while (x < w - 120) { const n = 2 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { GLYPHS.draw(g, L[Math.floor(R() * L.length)], x + 40, h / 2, 74, 0.1); x += 70; } x += 26; g.beginPath(); g.arc(x, h / 2, 7, 0, TAU); g.fill(); x += 34; }
    wear(g, R, w, h, 26, 22);
    return;
  }
  if (name.startsWith('cnave_plinth')) {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
    textLine(g, R, 34, 62, 54, w - 70, 0.1); textLine(g, R, 34, 130, 40, w - 70, 0.1);
    GLYPHS.numeral(g, 3 + Math.floor(R() * 40), 40, 200, 10, 0);
    g.lineWidth = 3; g.beginPath(); g.moveTo(200, 200); g.lineTo(w - 40, 200); g.stroke();
    wear(g, R, w, h, 14, 30);
    return;
  }
  // ---------------------------------------------------------------- verdigris runs (paint: blue-green, fading downward)
  if (name.startsWith('cnave_verd')) {
    for (let k = 0; k < 9; k++) {
      const x = w * (0.1 + 0.8 * R()), len = h * (0.35 + 0.65 * R()), wd = 6 + R() * 22;
      const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, rgba(70, 150, 120, 0.75)); gr.addColorStop(0.3, rgba(80, 140, 115, 0.45)); gr.addColorStop(1, rgba(90, 130, 110, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - wd / 2, 0); g.quadraticCurveTo(x - wd * 0.3 + (R() - 0.5) * 10, len * 0.6, x + (R() - 0.5) * 6, len); g.quadraticCurveTo(x + wd * 0.3, len * 0.5, x + wd / 2, 0); g.fill();
    }
    g.fillStyle = rgba(60, 120, 100, 0.6); g.fillRect(0, 0, w, 10);
    return;
  }
  // ---------------------------------------------------------------- enamel cell plates
  if (name.startsWith('cnave_cell')) {
    const n = +name.slice(10);
    g.fillStyle = rgba(30, 50, 70); g.beginPath(); g.roundRect ? g.roundRect(4, 4, w - 8, h - 8, 14) : g.rect(4, 4, w - 8, h - 8); g.fill();
    g.strokeStyle = rgba(230, 225, 210); g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeStyle = rgba(235, 230, 215); g.fillStyle = rgba(235, 230, 215);
    GLYPHS.draw(g, lex()[n * 5 % 56], 60, h / 2, 70, 0.12);
    GLYPHS.numeral(g, n, 120, h / 2 + 10, 9, 0);
    // chips with rust
    for (let i = 0; i < 9; i++) { const x = R() < 0.6 ? (R() < 0.5 ? 8 + R() * 20 : w - 8 - R() * 20) : R() * w, y = R() * h, r = 3 + R() * 9; g.fillStyle = rgba(120, 62, 26, 0.6); blob(g, R, x, y, r * 1.4); g.fillStyle = rgba(28, 24, 22, 1); blob(g, R, x, y, r); }
    grime(g, R, w, h, 6, 0.25);
    return;
  }
  // ---------------------------------------------------------------- the restorers' survey sheet: a measured outline of a figure, grid, annotations
  if (name === 'cnave_survey') {
    g.fillStyle = rgba(225, 215, 190); tornRect(g, R, w, h, 0.02); g.fill();
    g.strokeStyle = rgba(120, 140, 170, 0.5); g.lineWidth = 1;
    for (let x = 40; x < w - 30; x += 30) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, h - 60); g.stroke(); }
    for (let y = 40; y < h - 60; y += 30) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 30, y); g.stroke(); }
    // figure: a standing draped body drawn in pencil, with pointing marks (crosses) and dimension lines
    g.strokeStyle = rgba(40, 38, 36, 0.9); g.lineWidth = 2.2; const cx = w * 0.45;
    g.beginPath(); g.ellipse(cx, 120, 26, 34, 0, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(cx - 20, 152); g.bezierCurveTo(cx - 70, 200, cx - 60, 330, cx - 50, 420); g.bezierCurveTo(cx - 70, 520, cx - 40, 640, cx - 30, 700); g.lineTo(cx + 40, 700); g.bezierCurveTo(cx + 55, 600, cx + 75, 500, cx + 55, 420); g.bezierCurveTo(cx + 70, 320, cx + 70, 200, cx + 20, 152); g.stroke();
    for (let i = 0; i < 26; i++) { const x = cx + (R() - 0.5) * 110, y = 120 + R() * 560; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); }
    g.strokeStyle = rgba(150, 40, 30, 0.85); g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { const y = 140 + i * 95; g.beginPath(); g.moveTo(cx + 90, y); g.lineTo(w - 50, y); g.stroke(); g.fillStyle = rgba(150, 40, 30, 0.85); GLYPHS.numeral(g, 11 + i * 9, w - 140, y - 8, 4, 0); }
    // missing parts hatched (the broken arm), a title block of glyphs
    g.strokeStyle = rgba(40, 38, 36, 0.6); for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(cx - 120 + i * 6, 260); g.lineTo(cx - 90 + i * 6, 230); g.stroke(); }
    g.strokeStyle = rgba(30, 30, 30, 0.9); g.fillStyle = rgba(30, 30, 30, 0.9); g.strokeRect(w - 230, h - 120, 190, 70); textLine(g, R, w - 220, h - 92, 22, 170, 0.1); textLine(g, R, w - 220, h - 62, 16, 170, 0.1);
    grime(g, R, w, h, 10, 0.18); g.fillStyle = rgba(120, 90, 50, 0.25); blob(g, R, w * 0.7, h * 0.3, 60, 12);
    // pin holes / tape
    g.fillStyle = rgba(200, 190, 150, 0.7); g.fillRect(w / 2 - 30, 0, 60, 18);
    return;
  }
  if (name.startsWith('cnave_notice')) {
    const second = name.endsWith('2');
    g.fillStyle = second ? rgba(200, 190, 160) : rgba(230, 222, 198); tornRect(g, R, w, h, 0.04); g.fill();
    g.strokeStyle = rgba(25, 25, 25, 0.92); g.fillStyle = rgba(25, 25, 25, 0.92);
    if (!second) { // a printed rule sheet: heading, numbered lines
      word(g, R, 40, 60, 46, 4, 0.11);
      for (let i = 0; i < 9; i++) { GLYPHS.numeral(g, i + 1, 30, 130 + i * 44, 4, 0); textLine(g, R, 90, 124 + i * 44, 22, w - 130, 0.1); }
    } else { // hand-written: a list with crossings-out
      g.strokeStyle = rgba(30, 40, 90, 0.85); g.fillStyle = rgba(30, 40, 90, 0.85);
      for (let i = 0; i < 10; i++) { textLine(g, R, 30, 60 + i * 46, 24, w - 70, 0.13); if (R() < 0.35) { g.lineWidth = 3; g.beginPath(); g.moveTo(26, 60 + i * 46); g.lineTo(w - 50, 64 + i * 46); g.stroke(); } }
    }
    grime(g, R, w, h, 8, 0.2); g.fillStyle = rgba(110, 80, 40, 0.3); blob(g, R, w * 0.2, h * 0.85, 40, 10);
    return;
  }
  // ---------------------------------------------------------------- squatters' marks: charcoal tallies, invented signs, a painted ring
  if (name === 'cnave_squat') {
    g.strokeStyle = rgba(20, 18, 16, 0.85); g.lineWidth = 5;
    for (let gI = 0; gI < 9; gI++) { const x0 = 30 + gI * 42, y0 = 40 + (gI % 2) * 8; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 7, y0); g.lineTo(x0 + k * 7 + (R() - 0.5) * 4, y0 + 60); g.stroke(); } g.beginPath(); g.moveTo(x0 - 4, y0 + 45); g.lineTo(x0 + 30, y0 + 12); g.stroke(); }
    g.strokeStyle = rgba(150, 35, 25, 0.85); g.lineWidth = 12; g.beginPath(); g.arc(560, 170, 110, 0.3, TAU - 0.4); g.stroke();
    g.fillStyle = rgba(150, 35, 25, 0.85); g.strokeStyle = rgba(150, 35, 25, 0.85); GLYPHS.draw(g, lex()[17], 560, 170, 130, 0.14);
    g.strokeStyle = rgba(25, 22, 20, 0.85); g.fillStyle = rgba(25, 22, 20, 0.85); textLine(g, R, 30, 200, 40, 380, 0.13); textLine(g, R, 30, 270, 30, 380, 0.13);
    for (let i = 0; i < 30; i++) { g.fillStyle = rgba(150, 35, 25, 0.4 * R()); g.beginPath(); g.arc(560 + (R() - 0.5) * 260, 300 + R() * 70, 2 + R() * 4, 0, TAU); g.fill(); }
    wear(g, R, w, h, 18, 30);
    return;
  }
  if (name === 'cnave_tide') {
    // a ring stain: darker band at the old water line, silt inside
    const cx = w / 2, cy = h / 2;
    for (let k = 0; k < 3; k++) { g.strokeStyle = rgba(60, 50, 35, 0.35 - k * 0.08); g.lineWidth = 18 - k * 4; g.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, r = w * (0.4 - k * 0.04) * (0.85 + 0.25 * Math.sin(a * 3 + k) * 0.5 + 0.1 * Math.sin(a * 7)); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.9; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    grime(g, R, w, h, 14, 0.25, [70, 60, 40]);
    return;
  }
  if (name === 'cnave_soot') {
    const gr = g.createRadialGradient(w / 2, h * 0.75, 10, w / 2, h * 0.45, h * 0.6); gr.addColorStop(0, rgba(10, 8, 6, 0.85)); gr.addColorStop(0.5, rgba(20, 16, 12, 0.5)); gr.addColorStop(1, rgba(30, 25, 20, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.3, h); g.bezierCurveTo(w * 0.05, h * 0.5, w * 0.25, h * 0.1, w / 2, 0); g.bezierCurveTo(w * 0.75, h * 0.1, w * 0.95, h * 0.5, w * 0.7, h); g.fill();
    grime(g, R, w, h, 8, 0.3, [15, 12, 10]);
    return;
  }
  if (name === 'cnave_glyphrow') {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 6); g.lineTo(w, 6); g.moveTo(0, h - 6); g.lineTo(w, h - 6); g.stroke();
    const L = lex(); for (let i = 0; i < 13; i++) GLYPHS.draw(g, L[(i * 11 + 3) % 56], 40 + i * 76, h / 2, 60, 0.12);
    wear(g, R, w, h, 10, 18);
    return;
  }
  if (name === 'cnave_arrow') {
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    for (let k = 0; k < 3; k++) { const y = 60 + k * 50; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + 70, y + 50); g.lineTo(w / 2 + 50, y + 50); g.lineTo(w / 2, y + 18); g.lineTo(w / 2 - 50, y + 50); g.lineTo(w / 2 - 70, y + 50); g.closePath(); g.fill(); }
    GLYPHS.numeral(g, 6, w / 2 - 30, 232, 6, 0);
    wear(g, R, w, h, 6, 14);
    return;
  }
}
