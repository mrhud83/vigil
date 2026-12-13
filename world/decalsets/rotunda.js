// world/decalsets/rotunda.js — the Orrery: nine-hour dial medallions, ring graduations, gilded coffer points, the entrance
// plaque, the guardians' glyph columns, the astronomer's charts and charcoal wall diagram, his tally marks, bird mess.
// Only invented glyphs (src/atlas.js GLYPHS) and invented numerals (bars of four + dots).
// PAINT multiplies the lit surface by rgb/0.30 (mid grey #959595 = unchanged); ENGRAVED / BRONZE use alpha only.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['rot_hours', 768, 768],       // 3 x 3 hour medallions (bronze inlay), 256 px each
  ['rot_scale', 2048, 96],       // graduation band for the rings (engraved)
  ['rot_star', 256, 256],        // gilded points for the coffers (bronze)
  ['rot_chart1', 512, 384], ['rot_chart2', 384, 512],   // the astronomer's paper charts (paint)
  ['rot_wallchart', 900, 600],   // charcoal diagram drawn on the gallery wall (paint)
  ['rot_plaque', 640, 320],      // cast plaque at the entrance (bronze)
  ['rot_mess1', 96, 420], ['rot_mess2', 96, 420],       // bird mess streaks (paint)
  ['rot_guard', 160, 640],       // glyph column cut in the guardians (engraved)
  ['rot_tally', 384, 256],       // squatter's tally and marks (paint)
];

const TAU = Math.PI * 2;
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const lex = () => GLYPHS.lexicon();
function word(g, R, x, y, s, n, W = 0.09) { const L = lex(); for (let i = 0; i < n; i++) GLYPHS.draw(g, L[Math.floor(R() * L.length)], x + i * s * 0.92 + s / 2, y, s, W); return n * s * 0.92; }
function textLine(g, R, x, y, s, wmax, W) { let cx = x; while (cx < x + wmax - s) { const n = 1 + Math.floor(R() * 4); if (cx + n * s * 0.92 > x + wmax) break; cx += word(g, R, cx, y, s, n, W) + s * 0.5; } }
function erase(g, fn) { g.save(); g.globalCompositeOperation = 'destination-out'; fn(); g.restore(); }
function speckle(g, R, w, h, n, rmax, col) { g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(R() * w, R() * h, rmax * (0.2 + R() * 0.8), 0, TAU); g.fill(); } }

function hourMedallion(g, R, cx, cy, rad, h) {
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  g.lineWidth = rad * 0.045; g.beginPath(); g.arc(cx, cy, rad * 0.93, 0, TAU); g.stroke();
  g.lineWidth = rad * 0.02; g.beginPath(); g.arc(cx, cy, rad * 0.8, 0, TAU); g.stroke();
  // phase of the hour: a disc eclipsed by h/9
  g.beginPath(); g.arc(cx, cy - rad * 0.28, rad * 0.22, 0, TAU); g.fill();
  erase(g, () => { g.beginPath(); g.arc(cx - rad * 0.44 * (1 - h / 8) + rad * 0.0, cy - rad * 0.28, rad * 0.22, 0, TAU); g.fill(); });
  g.lineWidth = rad * 0.02; g.beginPath(); g.arc(cx, cy - rad * 0.28, rad * 0.22, 0, TAU); g.stroke();
  // the glyph of the hour
  const L = lex(); GLYPHS.draw(g, L[(h * 7 + 3) % L.length], cx, cy + rad * 0.2, rad * 0.5, 0.11);
  GLYPHS.numeral(g, h + 1, cx - rad * 0.3, cy + rad * 0.62, rad * 0.05);
  // ticks round the rim
  for (let k = 0; k < 27; k++) { const a = k / 27 * TAU, r0 = rad * 0.82, r1 = rad * (k % 3 ? 0.87 : 0.91); g.lineWidth = rad * 0.015; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
  // wear: missing inlay
  erase(g, () => { for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (R() - 0.5) * rad * 1.6, cy + (R() - 0.5) * rad * 1.6, rad * (0.03 + R() * 0.08), 0, TAU); g.fill(); } });
}

export function paint(g, name, w, h) {
  const R = GLYPHS.RNG(seedOf(name));
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (name === 'rot_hours') {
    for (let k = 0; k < 9; k++) hourMedallion(g, R, (k % 3 + 0.5) * w / 3, (Math.floor(k / 3) + 0.5) * h / 3, w / 6 * 0.96, k);
  } else if (name === 'rot_scale') {
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = 3; g.beginPath(); g.moveTo(0, 10); g.lineTo(w, 10); g.moveTo(0, h - 10); g.lineTo(w, h - 10); g.stroke();
    for (let i = 0; i <= 192; i++) { const x = i / 192 * w, L = i % 12 === 0 ? 44 : i % 4 === 0 ? 30 : 18; g.lineWidth = i % 12 === 0 ? 4 : 2.2; g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 12 + L); g.stroke(); if (i % 12 === 6) GLYPHS.numeral(g, (i / 12 | 0) + 1, x - 14, h - 24, 4.2); }
    const L = lex(); for (let i = 0; i < 16; i++) GLYPHS.draw(g, L[(i * 5) % L.length], (i + 0.5) / 16 * w + 40, h - 26, 26, 0.12);
  } else if (name === 'rot_star') {
    g.fillStyle = g.strokeStyle = '#fff';
    const pts = []; for (let k = 0; k < 9; k++) pts.push([30 + R() * (w - 60), 30 + R() * (h - 60), 3 + R() * 7]);
    g.lineWidth = 1.6; g.beginPath(); pts.slice(0, 5).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r * 2.2, 0, TAU); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, TAU); g.stroke();
  } else if (name === 'rot_chart1' || name === 'rot_chart2') {
    g.fillStyle = rgba(225, 212, 178); g.beginPath(); g.moveTo(6, 4); g.lineTo(w - 4, 10); g.lineTo(w - 8, h - 6); g.lineTo(12, h - 3); g.closePath(); g.fill();
    speckle(g, R, w, h, 60, 9, rgba(150, 120, 80, 0.12));
    g.strokeStyle = g.fillStyle = rgba(40, 34, 40, 0.9);
    const cx = w * 0.45, cy = h * 0.5, Rr = Math.min(w, h) * 0.36;
    g.lineWidth = 1.5; for (let k = 1; k <= 4; k++) { g.beginPath(); g.ellipse(cx, cy, Rr * k / 4, Rr * k / 4 * (name === 'rot_chart1' ? 0.55 : 0.9), 0.3, 0, TAU); g.stroke(); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * Rr * 1.08, cy + Math.sin(a) * Rr * 1.08); g.stroke(); }
    for (let k = 0; k < 14; k++) { const a = R() * TAU, r = Rr * (0.2 + R() * 0.8); g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 2 + R() * 4, 0, TAU); g.fill(); }
    g.strokeStyle = rgba(150, 40, 30, 0.85); g.lineWidth = 2.2; g.beginPath(); g.moveTo(w * 0.85, h * 0.1); g.lineTo(cx, cy); g.stroke();   // the line of the light
    g.fillStyle = rgba(40, 34, 40, 0.85); g.strokeStyle = g.fillStyle;
    for (let r = 0; r < 4; r++) textLine(g, R, w * 0.62, h * 0.62 + r * 22, 16, w * 0.33, 0.1);
    for (let k = 0; k < 6; k++) GLYPHS.numeral(g, 1 + Math.floor(R() * 12), w * 0.06, h * 0.12 + k * 20, 2.6);
    erase(g, () => { g.beginPath(); g.moveTo(w, h * 0.7); g.lineTo(w * 0.86, h); g.lineTo(w, h); g.fill(); });
  } else if (name === 'rot_wallchart') {
    // charcoal on plaster: concentric orbits, the dial of nine, rays from the breach, counts; smudged
    g.strokeStyle = g.fillStyle = rgba(25, 22, 22, 0.75);
    const cx = w * 0.42, cy = h * 0.52;
    for (let k = 1; k <= 5; k++) { g.lineWidth = 3 + R() * 2; g.beginPath(); g.ellipse(cx + (R() - 0.5) * 6, cy + (R() - 0.5) * 6, 50 * k, 34 * k, -0.25, 0, TAU); g.stroke(); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU - 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 28); g.lineTo(cx + Math.cos(a) * 270, cy + Math.sin(a) * 185); g.stroke(); GLYPHS.numeral(g, k + 1, cx + Math.cos(a) * 290 - 10, cy + Math.sin(a) * 200, 3.5); }
    g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.98, 20); g.lineTo(cx, cy); g.stroke();
    for (let k = 0; k < 7; k++) { g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.98, 20 + k * 10); g.lineTo(cx + 30 + k * 18, cy - 10 + k * 14); g.stroke(); }
    for (let k = 0; k < 5; k++) { const a = R() * TAU, r = 60 + R() * 180; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.68, 6 + R() * 8, 0, TAU); g.fill(); }
    for (let r = 0; r < 5; r++) textLine(g, R, w * 0.72, h * 0.6 + r * 34, 24, w * 0.26, 0.12);
    g.globalAlpha = 0.5; for (let k = 0; k < 30; k++) { g.fillStyle = rgba(30, 26, 24, 0.12); g.beginPath(); g.arc(R() * w, R() * h, 10 + R() * 40, 0, TAU); g.fill(); } g.globalAlpha = 1;
    erase(g, () => { g.globalAlpha = 0.6; for (let k = 0; k < 20; k++) { g.beginPath(); g.arc(R() * w, R() * h, 8 + R() * 30, 0, TAU); g.fill(); } });
  } else if (name === 'rot_plaque') {
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48);
    const cx = 120, cy = h / 2; g.lineWidth = 4; for (let k = 1; k <= 3; k++) { g.beginPath(); g.ellipse(cx, cy, 26 * k, 18 * k, -0.4, 0, TAU); g.stroke(); }
    g.beginPath(); g.arc(cx, cy, 12, 0, TAU); g.fill();
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; g.beginPath(); g.arc(cx + Math.cos(a) * 26 * (k + 1), cy + Math.sin(a) * 18 * (k + 1), 7, 0, TAU); g.fill(); }
    word(g, R, 230, 110, 70, 4, 0.11);
    textLine(g, R, 230, 200, 36, 360, 0.1);
    for (let k = 0; k < 9; k++) GLYPHS.numeral(g, k + 1, 236 + k * 40, 262, 3.2);
    erase(g, () => { for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(R() * w, R() * h, 3 + R() * 9, 0, TAU); g.fill(); } });
  } else if (name === 'rot_mess1' || name === 'rot_mess2') {
    for (let k = 0; k < 7; k++) {
      const x = w * (0.2 + R() * 0.6), len = h * (0.3 + R() * 0.7), wd = 4 + R() * 12;
      const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, rgba(238, 236, 225, 0.9)); gr.addColorStop(0.5, rgba(215, 212, 200, 0.6)); gr.addColorStop(1, rgba(200, 198, 188, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - wd, 0); g.quadraticCurveTo(x - wd * 0.3, len * 0.6, x + (R() - 0.5) * 6, len); g.quadraticCurveTo(x + wd * 0.4, len * 0.5, x + wd, 0); g.fill();
    }
    g.fillStyle = rgba(240, 238, 230, 0.9); g.fillRect(0, 0, w, 14);
    speckle(g, R, w, 60, 25, 5, rgba(235, 232, 222, 0.85));
  } else if (name === 'rot_guard') {
    g.fillStyle = g.strokeStyle = '#fff'; const L = lex();
    g.lineWidth = 5; g.beginPath(); g.moveTo(14, 8); g.lineTo(14, h - 8); g.moveTo(w - 14, 8); g.lineTo(w - 14, h - 8); g.stroke();
    for (let k = 0; k < 6; k++) GLYPHS.draw(g, L[(k * 11 + 5) % L.length], w / 2, 60 + k * 100, 74, 0.12);
  } else if (name === 'rot_tally') {
    g.strokeStyle = g.fillStyle = rgba(30, 26, 24, 0.8); g.lineWidth = 4;
    for (let grp = 0; grp < 7; grp++) { const x0 = 20 + grp * 50, y0 = 30 + (grp % 2) * 6; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + k * 9, y0); g.lineTo(x0 + k * 9 + (R() - 0.5) * 4, y0 + 60); g.stroke(); } g.beginPath(); g.moveTo(x0 - 6, y0 + 50); g.lineTo(x0 + 36, y0 + 12); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); g.arc(90, 170, 40, 0, TAU); g.stroke(); g.beginPath(); g.arc(90, 170, 14, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(140, 170); g.lineTo(360, 140); g.stroke();
    textLine(g, GLYPHS.RNG(7), 180, 200, 26, 190, 0.12);
  }
}
