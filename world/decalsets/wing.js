// world/decalsets/wing.js — decals of the west wing: the ablution hall (tiled mural, enamel washing signs, stall
// numbers, tide lines, rust runs) and the archive (wall chart, shelf labels, index cards, notices, the map wall).
// items: [name, widthPx, heightPx] on a 4096 px page. paint(g, name, w, h) draws into a w×h region of a 2D canvas
// (origin top-left, clipped). Paint decals multiply the lit surface by rgb/0.30: 0.30 = neutral, brighter lightens.
import { GLYPHS } from '../../src/atlas.js';

const many = (p, n, w, h) => Array.from({ length: n }, (_, i) => [p + (i + 1), w, h]);
export const items = [
  ['wing_mural', 1920, 900],          // west wall of the ablution hall, ~7.2 x 3.4 m of glazed tiles
  ['wing_chart', 1536, 864],          // the great archive wall chart, ~5.6 x 3.15 m
  ['wing_washsign', 640, 420],        // enamel sign: the washing rite in pictograms
  ['wing_rules', 420, 640],           // enamel sign: the counts / water levels
  ...many('wing_stall', 12, 128, 128),// enamel stall number plates (invented numerals)
  ...many('wing_label', 5, 256, 96),  // shelf-end label holders
  ['wing_cards', 384, 384],           // scattered index cards (floor)
  ...many('wing_notice', 3, 256, 360),// paper notices, pasted and torn
  ['wing_mapwall', 640, 640],         // pinned survey map with strings
  ['wing_rust1', 96, 512], ['wing_rust2', 96, 512], // rust runs under fixings
  ['wing_tide', 1024, 96],            // tide line / damp band near the floor
];

const TAU = Math.PI * 2;
const R = (s) => GLYPHS.RNG(s);
const RGBA = (r, g, b, a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
const rgba = RGBA;
function disc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function ring(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function phase(g, x, y, r, p) { // p: 1 thin crescent .. 0 half .. -1 full
  g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
  g.ellipse(x, y, Math.max(1e-3, Math.abs(p) * r), r, 0, Math.PI / 2, -Math.PI / 2, p > 0); g.closePath(); g.fill();
}
function glyph(g, G, x, y, s, w = 0.09, rot = 0) { GLYPHS.draw(g, G, x, y, s, w, rot); }
function glyphRow(g, r, x, y, s, n, gap = 1.15, w = 0.09) { const L = GLYPHS.lexicon(); for (let i = 0; i < n; i++) glyph(g, L[Math.floor(r() * L.length)], x + i * s * gap, y, s, w); }
// chips knocked out of enamel: dark rust core with a pale halo
function chips(g, r, w, h, n, edge = true) {
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h;
    if (edge && r() < 0.7) { const s = Math.floor(r() * 4); if (s === 0) x = r() * 14; else if (s === 1) x = w - r() * 14; else if (s === 2) y = r() * 14; else y = h - r() * 14; }
    const rad = 2 + Math.pow(r(), 2) * 16;
    g.fillStyle = rgba(0.12, 0.10, 0.09, 0.95); g.beginPath();
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, q = rad * (0.6 + r() * 0.6); k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fill();
    g.fillStyle = rgba(0.36, 0.17, 0.07, 0.9); disc(g, x, y, rad * 0.55);
  }
}
function rustBleed(g, r, x, y, len, wid) {
  const gr = g.createLinearGradient(x, y, x, y + len); gr.addColorStop(0, rgba(0.30, 0.12, 0.04, 0.85)); gr.addColorStop(1, rgba(0.30, 0.14, 0.05, 0));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - wid * 0.5, y); g.quadraticCurveTo(x - wid * 0.2, y + len * 0.5, x + (r() - 0.5) * wid, y + len); g.quadraticCurveTo(x + wid * 0.25, y + len * 0.5, x + wid * 0.5, y); g.fill();
}
function grime(g, r, w, h, n, a = 0.12) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rad = 10 + r() * Math.max(w, h) * 0.18; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, rgba(0.16, 0.13, 0.09, a * r())); gr.addColorStop(1, rgba(0.16, 0.13, 0.09, 0)); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
}
// enamel plate: rounded panel with a rolled rim, 4 fixing holes
function plate(g, w, h, bg, rim) {
  rrect(g, 3, 3, w - 6, h - 6, Math.min(w, h) * 0.08); g.fillStyle = rim; g.fill();
  rrect(g, 10, 10, w - 20, h - 20, Math.min(w, h) * 0.06); g.fillStyle = bg; g.fill();
}
function bolts(g, r, pts) { for (const [x, y] of pts) { rustBleed(g, r, x, y, 40 + r() * 70, 7); g.fillStyle = rgba(0.10, 0.08, 0.06); disc(g, x, y, 5); g.fillStyle = rgba(0.45, 0.40, 0.33); disc(g, x - 1, y - 1, 2.4); } }

// ------------------------------------------------------------------ the tiled mural
function mural(g, w, h) {
  const rgba = (r, g2, b, a = 1) => RGBA(Math.min(1, r * 1.55 + 0.03), Math.min(1, g2 * 1.55 + 0.03), Math.min(1, b * 1.55 + 0.03), a);   // tiles glaze bright
  const r = R(4411), cw = w / 72, ch = h / 34, L = GLYPHS.lexicon();
  // ground: night-blue sky to dusk ochre, then the water bands
  const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, rgba(0.07, 0.16, 0.30)); sky.addColorStop(0.55, rgba(0.18, 0.30, 0.40)); sky.addColorStop(1, rgba(0.70, 0.46, 0.20));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const hz = h * 0.62, sx = w * 0.58, sr = h * 0.25;
  // nine arcs of the hours radiating from the sinking sun
  for (let k = 9; k >= 1; k--) { g.strokeStyle = k % 2 ? rgba(0.62, 0.50, 0.26) : rgba(0.32, 0.36, 0.40); g.lineWidth = ch * 0.9; g.beginPath(); g.arc(sx, hz, sr + k * ch * 1.9, Math.PI, TAU); g.stroke(); }
  // rays as tile wedges
  for (let i = 0; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI; g.strokeStyle = rgba(0.75, 0.62, 0.32, 0.55); g.lineWidth = cw * 0.8; g.beginPath(); g.moveTo(sx + Math.cos(a) * (sr + ch), hz + Math.sin(a) * (sr + ch)); g.lineTo(sx + Math.cos(a) * (sr + ch * 18), hz + Math.sin(a) * (sr + ch * 18)); g.stroke(); }
  // the sun: gold disc with a dark core ring
  g.fillStyle = rgba(0.86, 0.60, 0.18); g.beginPath(); g.arc(sx, hz, sr, Math.PI, TAU); g.fill();
  g.strokeStyle = rgba(0.45, 0.20, 0.08); g.lineWidth = ch * 0.7; g.beginPath(); g.arc(sx, hz, sr * 0.62, Math.PI, TAU); g.stroke();
  g.fillStyle = rgba(0.95, 0.80, 0.42); g.beginPath(); g.arc(sx, hz, sr * 0.35, Math.PI, TAU); g.fill();
  // the phases procession along the left: nine discs from full to dark
  for (let i = 0; i < 9; i++) {
    const x = cw * 4 + i * cw * 3.4, y = ch * 6 + Math.sin(i / 8 * Math.PI) * ch * 3.5;
    g.fillStyle = rgba(0.10, 0.12, 0.18); disc(g, x, y, cw * 1.3);
    g.fillStyle = rgba(0.85, 0.82, 0.68); phase(g, x, y, cw * 1.25, -1 + i / 4);
  }
  // water: wavy bands of blue, white, green
  const bands = [[0.10, 0.28, 0.40], [0.62, 0.66, 0.62], [0.08, 0.34, 0.34], [0.20, 0.42, 0.52], [0.60, 0.64, 0.60], [0.06, 0.22, 0.30], [0.12, 0.30, 0.28]];
  for (let k = 0; k < bands.length; k++) {
    const y0 = hz + k * ch * 1.85; g.fillStyle = rgba(...bands[k]); g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += cw) g.lineTo(x, y0 + Math.sin(x / (cw * 6) + k * 1.7) * ch * 0.7);
    g.lineTo(w, h); g.closePath(); g.fill();
  }
  // reflection of the sun: broken gold bars on the water
  for (let k = 0; k < 7; k++) { const y = hz + ch * (1 + k * 1.85), half = (sr * 0.9) * (1 - k / 8); g.fillStyle = rgba(0.86, 0.62, 0.22, 0.85); for (let x = sx - half; x < sx + half; x += cw * 2.2) g.fillRect(x, y, cw * 1.4, ch * 0.8); }
  // the washers: nine kneeling vessel-figures on the shore, each pouring a stream
  for (let i = 0; i < 9; i++) {
    const x = w * 0.08 + i * w * 0.042, y = hz - ch * 0.4;
    g.fillStyle = i % 3 === 1 ? rgba(0.52, 0.18, 0.10) : rgba(0.15, 0.13, 0.12);
    g.beginPath(); g.moveTo(x - cw * 0.9, y); g.quadraticCurveTo(x - cw * 1.2, y - ch * 2.2, x - cw * 0.3, y - ch * 3.2); g.lineTo(x + cw * 0.3, y - ch * 3.2); g.quadraticCurveTo(x + cw * 1.2, y - ch * 2.2, x + cw * 0.9, y); g.closePath(); g.fill();
    g.fillStyle = rgba(0.82, 0.64, 0.30); disc(g, x, y - ch * 4.0, cw * 0.7);
    g.strokeStyle = rgba(0.55, 0.70, 0.75); g.lineWidth = cw * 0.45; g.beginPath(); g.moveTo(x + cw * 0.5, y - ch * 2.6); g.quadraticCurveTo(x + cw * 1.6, y - ch * 1.8, x + cw * 1.4, y + ch * 0.8); g.stroke();
  }
  // border of glyph tiles: a frame two tiles wide in black and cream, glyphs every 3 tiles
  g.fillStyle = rgba(0.07, 0.07, 0.08); g.fillRect(0, 0, w, ch * 2); g.fillRect(0, h - ch * 2, w, ch * 2); g.fillRect(0, 0, cw * 2, h); g.fillRect(w - cw * 2, 0, cw * 2, h);
  g.strokeStyle = rgba(0.80, 0.74, 0.58); g.fillStyle = rgba(0.80, 0.74, 0.58); g.lineCap = 'round';
  for (let i = 1; i < 23; i++) { glyph(g, L[(i * 7) % L.length], i * cw * 3 + cw * 0.5, ch, ch * 1.5, 0.12); glyph(g, L[(i * 11 + 3) % L.length], i * cw * 3 + cw * 0.5, h - ch, ch * 1.5, 0.12); }
  for (let j = 1; j < 11; j++) { GLYPHS.numeral(g, j, cw * 0.4, j * ch * 3, ch * 0.22); GLYPHS.numeral(g, 12 - j, w - cw * 1.7, j * ch * 3, ch * 0.22); }
  // tile quantisation: per-tile glaze jitter, crazing, grout, then missing and stained tiles
  for (let j = 0; j < 34; j++) for (let i = 0; i < 72; i++) {
    const x = i * cw, y = j * ch, v = r();
    g.fillStyle = v < 0.5 ? rgba(1, 1, 1, 0.05 + r() * 0.07) : rgba(0, 0, 0, 0.05 + r() * 0.09); g.fillRect(x, y, cw, ch);
    g.fillStyle = rgba(1, 1, 1, 0.10); g.fillRect(x + 2, y + 2, cw * 0.5, 2);                  // glaze highlight
  }
  g.strokeStyle = rgba(0.16, 0.15, 0.13, 0.85); g.lineWidth = 2.2;
  for (let i = 0; i <= 72; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  for (let j = 0; j <= 34; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
  // missing tiles: clusters, more along the bottom (damp) and around two old fixing points
  const holes = [[0.15, 0.95, 5], [0.42, 0.9, 7], [0.80, 0.97, 6], [0.92, 0.3, 4], [0.30, 0.20, 3], [0.67, 0.55, 4]];
  for (let j = 0; j < 34; j++) for (let i = 0; i < 72; i++) {
    let p = Math.pow(j / 34, 5) * 0.35;
    for (const [hx, hy, s] of holes) { const d = Math.hypot(i - hx * 72, (j - hy * 34) * 1.2); p += Math.max(0, 1 - d / s) * 0.9; }
    if (r() < p) {
      const x = i * cw, y = j * ch, dark = r();
      g.fillStyle = dark < 0.5 ? rgba(0.33, 0.30, 0.25) : rgba(0.38, 0.20, 0.13); g.fillRect(x - 1, y - 1, cw + 2, ch + 2); // mortar bed / brick
      g.strokeStyle = rgba(0.22, 0.19, 0.15, 0.8); g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + r() * cw, y); g.lineTo(x + r() * cw, y + ch); g.stroke(); }   // trowel combing
    } else if (r() < 0.04) { g.strokeStyle = rgba(0.12, 0.10, 0.08, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(i * cw, j * ch + r() * ch); g.lineTo((i + 1) * cw, j * ch + r() * ch); g.stroke(); }
  }
  // limescale runs and green damp from the top edge and the spouts below
  for (let k = 0; k < 26; k++) { const x = r() * w, len = h * (0.1 + r() * 0.5), gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, rgba(0.85, 0.85, 0.78, 0.35)); gr.addColorStop(1, rgba(0.85, 0.85, 0.78, 0)); g.fillStyle = gr; g.fillRect(x, 0, 4 + r() * 18, len); }
  for (let k = 0; k < 6; k++) { const x = w * (0.08 + k * 0.17), gr = g.createLinearGradient(0, h, 0, h * 0.6); gr.addColorStop(0, rgba(0.10, 0.18, 0.08, 0.55)); gr.addColorStop(1, rgba(0.10, 0.18, 0.08, 0)); g.fillStyle = gr; g.fillRect(x - 40, h * 0.6, 80 + r() * 60, h * 0.4); }
}

// ------------------------------------------------------------------ enamel signs
function washSign(g, w, h) {
  const r = R(812), L = GLYPHS.lexicon();
  plate(g, w, h, rgba(0.86, 0.84, 0.76), rgba(0.08, 0.20, 0.32));
  g.fillStyle = rgba(0.08, 0.20, 0.32); g.fillRect(22, 22, w - 44, 70);
  g.strokeStyle = rgba(0.90, 0.88, 0.80); g.fillStyle = rgba(0.90, 0.88, 0.80); g.lineCap = 'round';
  glyph(g, L[3], 60, 57, 46, 0.11); glyphRow(g, r, 120, 57, 34, 9, 1.2, 0.1);
  // four steps: hands, face, feet, the disc — each a vessel pouring onto a disc with a water level
  for (let s = 0; s < 4; s++) {
    const x = 40 + s * 145, y = 120;
    g.strokeStyle = rgba(0.08, 0.20, 0.32); g.lineWidth = 5; g.strokeRect(x, y, 125, 190);
    g.fillStyle = rgba(0.08, 0.20, 0.32); GLYPHS.numeral(g, s + 1, x + 10, y + 18, 6);
    // vessel
    g.beginPath(); g.moveTo(x + 30, y + 40); g.lineTo(x + 58, y + 40); g.lineTo(x + 52, y + 80); g.lineTo(x + 36, y + 80); g.closePath(); g.fill();
    g.strokeStyle = rgba(0.15, 0.45, 0.62); g.lineWidth = 4; g.beginPath(); g.moveTo(x + 58, y + 46); g.quadraticCurveTo(x + 80, y + 60, x + 72, y + 112); g.stroke();
    // the receiving disc, partly filled = water level
    g.fillStyle = rgba(0.08, 0.20, 0.32); ring(g, x + 64, y + 140, 30); g.save(); g.beginPath(); g.arc(x + 64, y + 140, 28, 0, TAU); g.clip();
    g.fillStyle = rgba(0.15, 0.45, 0.62); g.fillRect(x + 30, y + 170 - (s + 1) * 14, 70, 70); g.restore();
    g.fillStyle = rgba(0.62, 0.16, 0.10); for (let k = 0; k <= s; k++) disc(g, x + 20 + k * 14, y + 178, 4.5);
  }
  g.fillStyle = rgba(0.62, 0.16, 0.10); g.fillRect(22, h - 86, w - 44, 50);
  g.strokeStyle = rgba(0.92, 0.88, 0.80); g.fillStyle = rgba(0.92, 0.88, 0.80); glyphRow(g, r, 60, h - 61, 30, 15, 1.25, 0.11);
  chips(g, r, w, h, 26); grime(g, r, w, h, 14, 0.18);
  bolts(g, r, [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]]);
}
function rulesSign(g, w, h) {
  const r = R(95), L = GLYPHS.lexicon();
  plate(g, w, h, rgba(0.08, 0.26, 0.24), rgba(0.80, 0.76, 0.62));
  g.strokeStyle = rgba(0.86, 0.82, 0.70); g.fillStyle = rgba(0.86, 0.82, 0.70); g.lineCap = 'round';
  glyph(g, L[12], w / 2, 70, 70, 0.1);
  g.fillRect(40, 120, w - 80, 4);
  // a table: glyph | water level gauge | count
  for (let k = 0; k < 7; k++) {
    const y = 150 + k * 62;
    glyph(g, L[(k * 9 + 5) % L.length], 70, y + 22, 40, 0.11);
    g.lineWidth = 3; g.strokeRect(120, y + 4, 150, 36); g.fillStyle = rgba(0.20, 0.55, 0.70); g.fillRect(123, y + 7, 144 * ((k + 2) / 9), 30); g.fillStyle = rgba(0.86, 0.82, 0.70);
    GLYPHS.numeral(g, (k * 3) % 11 + 1, 290, y + 22, 5.5);
  }
  g.fillRect(40, h - 60, w - 80, 4);
  chips(g, r, w, h, 20); grime(g, r, w, h, 10, 0.2);
  bolts(g, r, [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]]);
}
function stallPlate(g, w, h, n) {
  const r = R(300 + n);
  g.fillStyle = rgba(0.06, 0.08, 0.10); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 3, 0, TAU); g.fill();
  g.fillStyle = rgba(0.86, 0.83, 0.74); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 10, 0, TAU); g.fill();
  g.fillStyle = rgba(0.06, 0.08, 0.10); g.strokeStyle = rgba(0.06, 0.08, 0.10); g.lineCap = 'round';
  const wid = (Math.floor(n / 4) * 1.35 + (n % 4) * 1.25) * 7;
  GLYPHS.numeral(g, n, w / 2 - wid / 2, h / 2 + 14, 7);
  phase(g, w / 2, h / 2 - 22, 13, -1 + (n % 9) / 4);
  chips(g, r, w, h, 5); bolts(g, r, [[w / 2, 14]]);
}
function shelfLabel(g, w, h, n) {
  const r = R(70 + n), L = GLYPHS.lexicon();
  g.fillStyle = rgba(0.20, 0.18, 0.14); g.fillRect(0, 0, w, h);                                  // brass holder, tarnished
  g.fillStyle = rgba(0.78, 0.72, 0.58); g.fillRect(10, 10, w - 20, h - 20);                      // card
  g.strokeStyle = rgba(0.10, 0.08, 0.10); g.fillStyle = rgba(0.10, 0.08, 0.10); g.lineCap = 'round';
  glyph(g, L[(n * 13) % L.length], 40, h / 2, 46, 0.11);
  glyphRow(g, r, 88, h / 2 - 10, 22, 6, 1.2, 0.12);
  GLYPHS.numeral(g, n * 3 + 2, 88, h / 2 + 22, 4);
  grime(g, r, w, h, 4, 0.3);
}
function cards(g, w, h) {
  const r = R(52), L = GLYPHS.lexicon();
  for (let i = 0; i < 26; i++) {
    g.save(); g.translate(r() * w, r() * h); g.rotate(r() * TAU);
    const cw = 52, ch = 32;
    g.fillStyle = rgba(0, 0, 0, 0.25); g.fillRect(-cw / 2 + 2, -ch / 2 + 2, cw, ch);
    g.fillStyle = rgba(0.82 - r() * 0.15, 0.78 - r() * 0.15, 0.62 - r() * 0.12); g.fillRect(-cw / 2, -ch / 2, cw, ch);
    g.fillStyle = rgba(0.62, 0.18, 0.12, 0.8); g.fillRect(-cw / 2, -ch / 2 + 6, cw, 1.5);
    g.strokeStyle = rgba(0.12, 0.10, 0.10, 0.85); g.fillStyle = rgba(0.12, 0.10, 0.10, 0.85); g.lineCap = 'round';
    glyph(g, L[Math.floor(r() * L.length)], -cw / 2 + 8, -ch / 2 + 3, 7, 0.14);
    for (let k = 0; k < 4; k++) { g.lineWidth = 1; g.beginPath(); g.moveTo(-cw / 2 + 4, -ch / 2 + 12 + k * 5); g.lineTo(-cw / 2 + 4 + r() * 40, -ch / 2 + 12 + k * 5); g.stroke(); }
    g.restore();
  }
}
function notice(g, w, h, n) {
  const r = R(900 + n), L = GLYPHS.lexicon();
  // torn paper outline
  g.beginPath(); g.moveTo(8, 10);
  for (let x = 8; x < w - 8; x += 14) g.lineTo(x, 8 + r() * 8);
  for (let y = 10; y < h - (n === 2 ? 120 : 10); y += 14) g.lineTo(w - 8 - r() * 7, y);
  if (n === 2) { for (let x = w - 10; x > 10; x -= 12) g.lineTo(x, h - 140 + r() * 60 - (w - x) * 0.15); }
  else for (let x = w - 10; x > 10; x -= 14) g.lineTo(x, h - 8 - r() * 8);
  g.closePath();
  g.fillStyle = [rgba(0.80, 0.74, 0.58), rgba(0.72, 0.70, 0.62), rgba(0.80, 0.62, 0.44)][n - 1]; g.fill();
  g.save(); g.clip();
  g.strokeStyle = rgba(0.10, 0.09, 0.10); g.fillStyle = rgba(0.10, 0.09, 0.10); g.lineCap = 'round';
  glyph(g, L[(n * 17) % L.length], w / 2, 52, 56, 0.1);
  if (n === 1) { for (let k = 0; k < 10; k++) glyphRow(g, r, 28, 110 + k * 22, 13, 13, 1.3, 0.13); }
  if (n === 2) { g.lineWidth = 3; ring(g, w / 2, 160, 60); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.beginPath(); g.moveTo(w / 2, 160); g.lineTo(w / 2 + Math.cos(a) * 60, 160 + Math.sin(a) * 60); g.stroke(); GLYPHS.numeral(g, k + 1, w / 2 + Math.cos(a) * 78 - 6, 160 + Math.sin(a) * 78, 2.5); } }
  if (n === 3) { for (let k = 0; k < 6; k++) { glyph(g, L[(k * 5 + 1) % L.length], 40, 110 + k * 38, 22, 0.12); GLYPHS.numeral(g, k * 2 + 1, 70, 110 + k * 38, 3.5); g.fillRect(130, 104 + k * 38, 90 * r(), 10); } }
  // stamp + water damage
  g.strokeStyle = rgba(0.55, 0.12, 0.10, 0.7); g.lineWidth = 4; ring(g, w - 60, h - 70, 30); g.fillStyle = rgba(0.55, 0.12, 0.10, 0.7); disc(g, w - 60, h - 70, 8);
  const gr = g.createLinearGradient(0, h, 0, h * 0.55); gr.addColorStop(0, rgba(0.30, 0.22, 0.12, 0.6)); gr.addColorStop(1, rgba(0.30, 0.22, 0.12, 0)); g.fillStyle = gr; g.fillRect(0, h * 0.55, w, h);
  g.restore();
  g.fillStyle = rgba(0.25, 0.22, 0.20); disc(g, w / 2, 16, 4); rustBleed(g, r, w / 2, 16, 40, 5);
}
function mapWall(g, w, h) {
  const r = R(77), L = GLYPHS.lexicon();
  g.fillStyle = rgba(0.74, 0.70, 0.56); g.fillRect(20, 20, w - 40, h - 40);
  g.strokeStyle = rgba(0.30, 0.26, 0.20, 0.5); g.lineWidth = 1; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(20 + i * 38, 20); g.lineTo(20 + i * 38, h - 20); g.stroke(); g.beginPath(); g.moveTo(20, 20 + i * 38); g.lineTo(w - 20, 20 + i * 38); g.stroke(); }
  // the survey: contour rings around a basin, a plan of rooms, a sun path
  g.strokeStyle = rgba(0.18, 0.28, 0.40, 0.85); g.lineWidth = 2;
  for (let k = 1; k < 9; k++) { g.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.15) { const q = k * 26 * (1 + 0.15 * Math.sin(a * 3 + k)); a ? g.lineTo(230 + Math.cos(a) * q, 380 + Math.sin(a) * q * 0.8) : g.moveTo(230 + q, 380); } g.stroke(); }
  g.strokeStyle = rgba(0.12, 0.10, 0.10); g.lineWidth = 4; g.strokeRect(360, 90, 220, 140); g.strokeRect(360, 230, 120, 110); g.strokeRect(480, 230, 100, 110); g.lineWidth = 2; g.strokeRect(390, 120, 70, 50);
  g.setLineDash([10, 8]); g.strokeStyle = rgba(0.62, 0.20, 0.10); g.lineWidth = 3; g.beginPath(); g.moveTo(40, 560); g.quadraticCurveTo(320, 30, 610, 520); g.stroke(); g.setLineDash([]);
  for (let k = 0; k < 9; k++) { const t = k / 8, x = (1 - t) * (1 - t) * 40 + 2 * (1 - t) * t * 320 + t * t * 610, y = (1 - t) * (1 - t) * 560 + 2 * (1 - t) * t * 30 + t * t * 520; g.fillStyle = rgba(0.62, 0.20, 0.10); phase(g, x, y, 12, -1 + k / 4); }
  g.strokeStyle = rgba(0.10, 0.09, 0.10); g.fillStyle = rgba(0.10, 0.09, 0.10); g.lineCap = 'round';
  for (let k = 0; k < 8; k++) glyph(g, L[(k * 3 + 2) % L.length], 60 + r() * 520, 60 + r() * 520, 22, 0.12);
  // pins and red string between them
  const pins = Array.from({ length: 9 }, () => [50 + r() * (w - 100), 50 + r() * (h - 100)]);
  g.strokeStyle = rgba(0.60, 0.08, 0.06, 0.95); g.lineWidth = 2.2; for (let k = 0; k < pins.length - 1; k++) { g.beginPath(); g.moveTo(...pins[k]); g.lineTo(...pins[(k * 4 + 3) % pins.length]); g.stroke(); }
  for (const [x, y] of pins) { g.fillStyle = rgba(0.05, 0.05, 0.05, 0.4); disc(g, x + 3, y + 3, 7); g.fillStyle = rgba(0.75, 0.12, 0.08); disc(g, x, y, 7); }
  grime(g, r, w, h, 18, 0.22);
  // torn corner
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(w, h - 220); g.lineTo(w - 90, h); g.lineTo(w, h); g.fill(); g.restore();
}
// ------------------------------------------------------------------ the great archive chart
function chart(g, w, h) {
  const r = R(1999), L = GLYPHS.lexicon();
  // linen-backed paper, yellowed, edges darker
  g.fillStyle = rgba(0.70, 0.64, 0.48); g.fillRect(0, 0, w, h);
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62); vg.addColorStop(0, rgba(0, 0, 0, 0)); vg.addColorStop(1, rgba(0.25, 0.17, 0.08, 0.55)); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  g.strokeStyle = rgba(0.12, 0.10, 0.10); g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 2; g.strokeRect(36, 36, w - 72, h - 72);
  g.fillStyle = rgba(0.12, 0.10, 0.10); g.strokeStyle = rgba(0.12, 0.10, 0.10); g.lineCap = 'round';
  glyphRow(g, r, 80, 84, 44, 9, 1.3, 0.1);
  // left: the orbit table — a great disc with nine rings and 27 stations
  const cx = 420, cy = 480, R0 = 330;
  for (let k = 0; k < 9; k++) { g.lineWidth = k % 3 ? 1.5 : 3.5; ring(g, cx, cy, R0 - k * 30); }
  for (let i = 0; i < 27; i++) { const a = i / 27 * TAU - Math.PI / 2; g.lineWidth = i % 3 ? 1.5 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); g.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); g.stroke();
    GLYPHS.numeral(g, (i % 9) + 1, cx + Math.cos(a) * (R0 + 26) - 10, cy + Math.sin(a) * (R0 + 26), 3, 0); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU - Math.PI / 2, rr = R0 - (i % 9) * 30 - 15; g.fillStyle = i === 8 ? rgba(0.62, 0.15, 0.08) : rgba(0.12, 0.10, 0.10); phase(g, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 13, -1 + i / 4); }
  g.fillStyle = rgba(0.75, 0.48, 0.12); disc(g, cx, cy, 70); g.fillStyle = rgba(0.12, 0.10, 0.10); disc(g, cx, cy, 26);
  // right: the descent of the ninth hour — a curve over a gridded day with counts
  const gx = 830, gy = 160, gw = 640, gh = 420;
  g.lineWidth = 1; g.strokeStyle = rgba(0.20, 0.30, 0.40, 0.6);
  for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(gx + i * gw / 12, gy); g.lineTo(gx + i * gw / 12, gy + gh); g.stroke(); }
  for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(gx, gy + j * gh / 8); g.lineTo(gx + gw, gy + j * gh / 8); g.stroke(); }
  g.strokeStyle = rgba(0.12, 0.10, 0.10); g.lineWidth = 3; g.strokeRect(gx, gy, gw, gh);
  g.strokeStyle = rgba(0.62, 0.15, 0.08); g.lineWidth = 5; g.beginPath();
  for (let i = 0; i <= 64; i++) { const t = i / 64, x = gx + t * gw, y = gy + gh - Math.sin(t * Math.PI) * gh * 0.86; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  { const t = 0.75, x = gx + t * gw, y = gy + gh - Math.sin(t * Math.PI) * gh * 0.86; g.fillStyle = rgba(0.62, 0.15, 0.08); disc(g, x, y, 16); g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x, y); g.lineTo(x, gy + gh); g.stroke(); g.setLineDash([]); }
  g.fillStyle = rgba(0.12, 0.10, 0.10); for (let i = 1; i < 12; i++) GLYPHS.numeral(g, i, gx + i * gw / 12 - 8, gy + gh + 24, 3);
  // table of glyph columns under it
  for (let c = 0; c < 6; c++) for (let k = 0; k < 4; k++) { glyph(g, L[(c * 4 + k * 7) % L.length], gx + 40 + c * 105, gy + gh + 80 + k * 46, 28, 0.12); GLYPHS.numeral(g, (c + k * 2) % 9 + 1, gx + 64 + c * 105, gy + gh + 80 + k * 46, 3); }
  // wear: fold lines, water tide marks, a tear, mould spots
  g.strokeStyle = rgba(0.30, 0.24, 0.16, 0.5); g.lineWidth = 3; for (const x of [w / 3, 2 * w / 3]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  for (let k = 0; k < 3; k++) { g.strokeStyle = rgba(0.38, 0.26, 0.12, 0.45); g.lineWidth = 6; g.beginPath(); g.moveTo(0, h - 60 - k * 40); for (let x = 0; x <= w; x += 40) g.lineTo(x, h - 60 - k * 40 + Math.sin(x * 0.01 + k) * 20 + r() * 10); g.stroke(); }
  const gr = g.createLinearGradient(0, h, 0, h - 200); gr.addColorStop(0, rgba(0.30, 0.20, 0.10, 0.6)); gr.addColorStop(1, rgba(0.30, 0.20, 0.10, 0)); g.fillStyle = gr; g.fillRect(0, h - 200, w, 200);
  for (let k = 0; k < 60; k++) { g.fillStyle = rgba(0.12, 0.14, 0.08, 0.15 + r() * 0.3); disc(g, r() * w, h * (0.55 + r() * 0.45), 2 + r() * 9); }
  g.save(); g.globalCompositeOperation = 'destination-out';
  g.beginPath(); g.moveTo(w - 330, h); g.lineTo(w - 280, h - 160); g.lineTo(w - 210, h - 120); g.lineTo(w - 120, h - 260); g.lineTo(w - 60, h - 200); g.lineTo(w, h - 330); g.lineTo(w, h); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(120, 0); g.lineTo(60, 40); g.lineTo(0, 90); g.closePath(); g.fill();
  g.restore();
  // drawing pins
  for (const [x, y] of [[30, 30], [w / 2, 22], [w - 30, 30], [30, h - 30]]) { g.fillStyle = rgba(0.45, 0.36, 0.20); disc(g, x, y, 9); rustBleed(g, r, x, y, 90, 8); }
}
function rust(g, w, h, n) {
  const r = R(40 + n);
  for (let k = 0; k < 7; k++) { const x = w / 2 + (r() - 0.5) * 30, len = h * (0.4 + r() * 0.6); rustBleed(g, r, x, 8 + r() * 12, len, 10 + r() * 22); }
  g.fillStyle = rgba(0.28, 0.12, 0.04, 0.9); disc(g, w / 2, 14, 12);
}
function tide(g, w, h) {
  const r = R(66);
  for (let k = 0; k < 3; k++) { g.strokeStyle = rgba(0.22, 0.17, 0.10, 0.5 - k * 0.12); g.lineWidth = 4 - k; g.beginPath(); for (let x = 0; x <= w; x += 16) { const y = 22 + k * 22 + Math.sin(x * 0.013 + k) * 6 + r() * 3; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  const gr = g.createLinearGradient(0, 30, 0, h); gr.addColorStop(0, rgba(0.14, 0.15, 0.08, 0)); gr.addColorStop(1, rgba(0.12, 0.16, 0.07, 0.55)); g.fillStyle = gr; g.fillRect(0, 30, w, h);
  for (let k = 0; k < 40; k++) { g.fillStyle = rgba(0.85, 0.84, 0.76, 0.3); disc(g, r() * w, 20 + r() * 10, 1 + r() * 3); }
}

export function paint(g, name, w, h) {
  if (name === 'wing_mural') return mural(g, w, h);
  if (name === 'wing_chart') return chart(g, w, h);
  if (name === 'wing_washsign') return washSign(g, w, h);
  if (name === 'wing_rules') return rulesSign(g, w, h);
  if (name === 'wing_cards') return cards(g, w, h);
  if (name === 'wing_mapwall') return mapWall(g, w, h);
  if (name === 'wing_tide') return tide(g, w, h);
  let m;
  if ((m = /^wing_stall(\d+)$/.exec(name))) return stallPlate(g, w, h, +m[1]);
  if ((m = /^wing_label(\d+)$/.exec(name))) return shelfLabel(g, w, h, +m[1]);
  if ((m = /^wing_notice(\d+)$/.exec(name))) return notice(g, w, h, +m[1]);
  if ((m = /^wing_rust(\d+)$/.exec(name))) return rust(g, w, h, +m[1]);
}
