// world/decalsets/cchoir.js — decals of the cathedral choir zone: the bronze diagram of the crossing (rings, bodies, counted
// glyphs), the instrument's dial and counter wheels, the fallen sign of the stair rope, the tally wall of a niche, plinth plaques,
// the squatters' marks and parts tags of the west transept, the apse frieze, water stains, a note left on the offering table.
// Only the invented script (GLYPHS) and its tally numerals are used.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['cchoir_orrery', 1024, 1024],     // crossing floor diagram (bronze), 14.2 m square; centre clear for the grate
  ['cchoir_dial', 512, 512],         // instrument dial (bronze)
  ['cchoir_counters', 1024, 166],    // counter wheels (bronze)
  ['cchoir_ropesign', 384, 232],     // the sign that hung on the stair rope (paint)
  ['cchoir_tally', 1024, 768],       // tally wall of the chair niche (paint: charcoal)
  ...Array.from({ length: 5 }, (_, i) => ['cchoir_plaque' + (i + 1), 256, 112]),   // plinth plaques (engraved)
  ['cchoir_note', 256, 352],         // note on the offering table (paint)
  ['cchoir_squat', 512, 256],        // camp marks: soot, chalk counts (paint)
  ['cchoir_tags', 512, 128],         // parts tags on the dismantled pipes (paint)
  ['cchoir_frieze', 2048, 128],      // apse base frieze (engraved)
  ['cchoir_stain', 512, 512],        // water stain under the vault breach (paint)
  ['cchoir_spiral', 512, 512],       // chalk spiral round the horse head niche (paint)
];

function RNG(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const pickG = (r) => { const L = GLYPHS.lexicon(); return L[Math.floor(r() * L.length)]; };
const TAU = Math.PI * 2;
const white = (g) => { g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; };
function wear(g, w, h, r, amount = 1) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * amount * (w * h) / 250000; i++) { g.globalAlpha = 0.2 + 0.6 * r(); g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.5 * r() * r(), 0, TAU); g.fill(); }
  g.restore();
}
const ring = (g, c, rad, lw) => { g.lineWidth = lw; g.beginPath(); g.arc(c, c, rad, 0, TAU); g.stroke(); };

// the crossing diagram: matches world/choir/crossing.js (rings at 3.0/4.2/5.4/6.6 m of 7.1 m half size; 13 spokes; counts 1,3,4,7)
function orrery(g, w, h, r) {
  white(g); const c = w / 2, k = c / 7.1, rings = [3.0, 4.2, 5.4, 6.6], counts = [1, 3, 4, 7];
  // fine graduations between the rings, a band of 91 ticks on the outer ring, glyph pairs naming each body
  for (const [i, R0] of rings.entries()) {
    ring(g, c, R0 * k - 7, 1.4); ring(g, c, R0 * k + 7, 1.4);
    const n = [13, 26, 39, 91][i];
    for (let t = 0; t < n; t++) { const a = t / n * TAU + 0.11, r0 = R0 * k + 9, r1 = R0 * k + (t % 13 === 0 ? 26 : 16); g.lineWidth = t % 13 === 0 ? 3 : 1.5; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
    for (let j = 0; j < counts[i]; j++) {
      const a = j / counts[i] * TAU + i * 0.7 + 0.3, x = c + Math.cos(a) * R0 * k, y = c + Math.sin(a) * R0 * k;
      g.lineWidth = 2; g.beginPath(); g.arc(x, y, 20 + 4 * (3 - i), 0, TAU); g.stroke();
      GLYPHS.draw(g, pickG(r), c + Math.cos(a + 0.09) * (R0 * k - 34), c + Math.sin(a + 0.09) * (R0 * k - 34), 26, 0.1, a + Math.PI / 2);
      GLYPHS.numeral(g, counts[i], c + Math.cos(a - 0.09) * (R0 * k - 30), c + Math.sin(a - 0.09) * (R0 * k - 30), 3.2, a + Math.PI / 2);
    }
  }
  // outer band: 13 glyphs between the spokes, a tally of the spokes, a wavy line (the sun's path?) crossing the rings
  for (let s = 0; s < 13; s++) {
    const a = (s + 0.5) / 13 * TAU + 0.11;
    GLYPHS.draw(g, pickG(r), c + Math.cos(a) * 6.95 * k, c + Math.sin(a) * 6.95 * k, 22, 0.1, a + Math.PI / 2);
  }
  g.lineWidth = 2.5; g.setLineDash([10, 8]); g.beginPath();
  for (let i = 0; i <= 200; i++) { const t = i / 200, a = t * TAU * 1.5, rad = (3.1 + 3.4 * t) * k; const x = c + Math.cos(a) * rad, y = c + Math.sin(a) * rad; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.setLineDash([]);
  // clear square for the grate (x ±2.1, z 7..11 relative to centre z 9 → ±2.1)
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(c - 2.25 * k, c - 2.25 * k, 4.5 * k, 4.5 * k); g.restore();
  wear(g, w, h, r, 1.2);
}
function dial(g, w, h, r) {
  white(g); const c = w / 2;
  ring(g, c, 240, 6); ring(g, c, 200, 2); ring(g, c, 120, 3);
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.lineWidth = i % 5 ? 2 : 5; g.beginPath(); g.moveTo(c + Math.cos(a) * 205, c + Math.sin(a) * 205); g.lineTo(c + Math.cos(a) * (i % 5 ? 222 : 236), c + Math.sin(a) * (i % 5 ? 222 : 236)); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; GLYPHS.draw(g, pickG(r), c + Math.cos(a) * 165, c + Math.sin(a) * 165, 34, 0.1, a + Math.PI / 2); }
  g.lineWidth = 8; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(-2.1) * 150, c + Math.sin(-2.1) * 150); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(0.6) * 190, c + Math.sin(0.6) * 190); g.stroke();
  g.beginPath(); g.arc(c, c, 14, 0, TAU); g.fill();
  wear(g, w, h, r, 1);
}
function counters(g, w, h, r) {
  white(g); const cw = w / 6;
  for (let i = 0; i < 6; i++) { g.lineWidth = 3; g.strokeRect(i * cw + 6, 8, cw - 12, h - 16); GLYPHS.numeral(g, 1 + Math.floor(r() * 12), i * cw + 30, h / 2, 6); }
  wear(g, w, h, r, 0.8);
}
function ropesign(g, w, h, r) {
  g.fillStyle = 'rgba(205,190,150,0.95)'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,20,15,0.95)'; g.fillRect(10, 10, w - 20, 26); g.fillRect(10, h - 36, w - 20, 26);
  g.strokeStyle = g.fillStyle = 'rgba(30,20,15,0.95)'; g.lineCap = 'round';
  GLYPHS.draw(g, pickG(r), 90, h / 2, 90, 0.12); GLYPHS.draw(g, pickG(r), 200, h / 2, 64, 0.11); GLYPHS.draw(g, pickG(r), 300, h / 2, 64, 0.11);
  g.lineWidth = 8; g.beginPath(); g.moveTo(40, h / 2 - 60); g.lineTo(140, h / 2 + 60); g.stroke();
  // mould and fading
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${60 + r() * 40},${60 + r() * 30},40,${0.05 + 0.15 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + 14 * r() * r(), 0, TAU); g.fill(); }
}
function tally(g, w, h, r) {
  // charcoal tallies in groups of five, row after row, the later rows hastier; a few glyphs; one figure drawn larger
  g.strokeStyle = 'rgba(20,18,16,0.85)'; g.lineCap = 'round';
  let x = 30, y = 40, n = 0;
  while (y < h - 140) {
    const hasty = y / h;
    for (let i = 0; i < 4; i++) { g.lineWidth = 3 + r(); g.beginPath(); g.moveTo(x + i * 9 + r() * 2, y); g.lineTo(x + i * 9 + (r() - 0.5) * 4 * (1 + hasty * 3), y + 38); g.stroke(); }
    g.beginPath(); g.moveTo(x - 4, y + 32); g.lineTo(x + 36, y + 6); g.stroke();
    x += 58; n++;
    if (x > w - 60) { x = 30 + r() * 10; y += 58; }
  }
  g.fillStyle = 'rgba(20,18,16,0.85)'; g.strokeStyle = 'rgba(20,18,16,0.85)';
  for (let i = 0; i < 4; i++) GLYPHS.draw(g, pickG(r), 120 + i * 220, h - 70, 60, 0.12);
  void n;
}
function plaque(g, w, h, r) {
  white(g); g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
  GLYPHS.draw(g, pickG(r), 50, h / 2, 50, 0.1); GLYPHS.draw(g, pickG(r), 110, h / 2, 50, 0.1); GLYPHS.numeral(g, 1 + Math.floor(r() * 9), 160, h / 2, 5);
  wear(g, w, h, r, 1.4);
}
function note(g, w, h, r) {
  g.fillStyle = 'rgba(235,228,205,0.97)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = 'rgba(25,35,80,0.9)'; g.lineCap = 'round';
  let y = 40; while (y < h - 40) { let x = 30; while (x < w - 40) { GLYPHS.draw(g, pickG(r), x, y, 22, 0.1); x += 26 + r() * 6; if (r() < 0.12) x += 18; } y += 36; }
  g.fillStyle = 'rgba(160,110,60,0.25)'; g.beginPath(); g.arc(w * 0.7, h * 0.75, 50, 0, TAU); g.fill();   // a cup ring
}
function squat(g, w, h, r) {
  // soot fan above where a fire stood, chalk counts and a crossed glyph
  const gr = g.createRadialGradient(w * 0.3, h, 10, w * 0.3, h, h); gr.addColorStop(0, 'rgba(10,8,6,0.75)'); gr.addColorStop(1, 'rgba(10,8,6,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = 'rgba(235,232,220,0.85)'; g.lineCap = 'round';
  GLYPHS.numeral(g, 11, w * 0.6, 60, 7); GLYPHS.draw(g, pickG(r), w * 0.75, 150, 70, 0.1);
  g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.68, 110); g.lineTo(w * 0.85, 195); g.stroke();
}
function tags(g, w, h, r) {
  // six little card tags with a hole and a glyph + count
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    g.fillStyle = 'rgba(220,205,160,0.97)'; g.beginPath(); g.moveTo(x + 18, 10); g.lineTo(x + 118, 10); g.lineTo(x + 118, h - 10); g.lineTo(x + 18, h - 10); g.lineTo(x + 4, h / 2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.8)'; g.beginPath(); g.arc(x + 20, h / 2, 6, 0, TAU); g.fill();
    g.strokeStyle = g.fillStyle = 'rgba(40,30,25,0.95)'; g.lineCap = 'round';
    GLYPHS.draw(g, pickG(r), x + 60, h / 2, 34, 0.12); GLYPHS.numeral(g, 1 + i * 3 + Math.floor(r() * 3), x + 86, h / 2, 3.2);
  }
}
function frieze(g, w, h, r) {
  white(g); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 10); g.lineTo(w, 10); g.moveTo(0, h - 10); g.lineTo(w, h - 10); g.stroke();
  let x = 60; while (x < w - 40) { GLYPHS.draw(g, pickG(r), x, h / 2, 62, 0.1); x += 78; if (r() < 0.2) { g.beginPath(); g.arc(x, h / 2, 8, 0, TAU); g.fill(); x += 40; } }
  wear(g, w, h, r, 2.2);
}
function stain(g, w, h, r) {
  const c = w / 2;
  for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(${70 + k * 6},${60 + k * 5},${40 + k * 3},${0.25 - k * 0.02})`; g.lineWidth = 10 + r() * 12; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, rad = (60 + k * 22) * (0.8 + 0.4 * Math.sin(a * 3 + k) * r() * 0.6 + 0.1 * r()); i ? g.lineTo(c + Math.cos(a) * rad, c + Math.sin(a) * rad) : g.moveTo(c + Math.cos(a) * rad, c + Math.sin(a) * rad); } g.closePath(); g.stroke(); }
  const gr = g.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, 'rgba(40,45,30,0.45)'); gr.addColorStop(1, 'rgba(40,45,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function spiral(g, w, h, r) {
  g.strokeStyle = 'rgba(235,230,215,0.8)'; g.lineCap = 'round'; g.lineWidth = 7; const c = w / 2;
  g.beginPath(); for (let i = 0; i <= 300; i++) { const t = i / 300, a = t * TAU * 4, rad = 10 + 230 * t; const x = c + Math.cos(a) * rad + (r() - 0.5) * 3, y = c + Math.sin(a) * rad + (r() - 0.5) * 3; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
}

function grit(g, w, h, r) {
  // soft dust cloud, then thousands of specks (grit, crumbs, flakes), densest in the middle of the card
  const c = w / 2;
  for (let k = 0; k < 14; k++) { const x = c + (r() - 0.5) * w * 0.5, y = c + (r() - 0.5) * h * 0.5, rad = 60 + r() * 120; const gr = g.createRadialGradient(x, y, 4, x, y, rad); gr.addColorStop(0, 'rgba(88,80,68,0.42)'); gr.addColorStop(1, 'rgba(88,80,68,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  for (let i = 0; i < 9000; i++) {
    const a = r() * TAU, d = Math.pow(r(), 0.7) * c * 0.95, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, s = 0.6 + 2.6 * Math.pow(r(), 3);
    const v = r(), col = v < 0.45 ? [60 + r() * 30, 56 + r() * 26, 50 + r() * 20] : v < 0.8 ? [150 + r() * 60, 145 + r() * 55, 135 + r() * 45] : [110 + r() * 40, 85 + r() * 30, 60 + r() * 20];
    g.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${0.75 + 0.25 * r()})`;
    g.beginPath(); g.moveTo(x + s, y); for (let k = 1; k < 5; k++) { const aa = k / 5 * TAU; g.lineTo(x + Math.cos(aa) * s * (0.6 + 0.6 * r()), y + Math.sin(aa) * s * (0.6 + 0.6 * r())); } g.fill();
  }
}

export function paint(g, name, w, h) {
  const r = RNG(seedOf(name));
  g.save();
  if (name === 'cchoir_orrery') orrery(g, w, h, r);
  else if (name === 'cchoir_dial') dial(g, w, h, r);
  else if (name === 'cchoir_counters') counters(g, w, h, r);
  else if (name === 'cchoir_ropesign') ropesign(g, w, h, r);
  else if (name === 'cchoir_tally') tally(g, w, h, r);
  else if (name.startsWith('cchoir_plaque')) plaque(g, w, h, r);
  else if (name === 'cchoir_note') note(g, w, h, r);
  else if (name === 'cchoir_squat') squat(g, w, h, r);
  else if (name === 'cchoir_tags') tags(g, w, h, r);
  else if (name === 'cchoir_frieze') frieze(g, w, h, r);
  else if (name === 'cchoir_stain') stain(g, w, h, r);
  else if (name === 'cchoir_spiral') spiral(g, w, h, r);
  else if (name.startsWith('cchoir_grit')) grit(g, w, h, r);
  g.restore();
}
