// world/decalsets/garden.js — extra decals (signs, murals, stains, inscriptions) for this part of the temple.
// items: [name, widthPx, heightPx] on a 4096 px page. paint(g, name, w, h) draws into a w×h region of a 2D canvas (origin top-left, clipped).
// The south garden: stele inscriptions, precinct boundary plaques, the processional-way inlay, lichen / rust / water-line stains,
// and the caretaker's later marks. Only the invented script (GLYPHS) and invented counts are used.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['garden_stele1', 320, 1100], ['garden_stele2', 320, 1100], ['garden_stele3', 320, 1100],   // engraved columns
  ['garden_plaque', 720, 420],        // bronze boundary plaque (gate piers)
  ['garden_enamel', 560, 560],        // enamel rule sign by the gate (paint)
  ['garden_inlay1', 400, 130], ['garden_inlay2', 400, 130], ['garden_inlay3', 400, 130], ['garden_inlay4', 400, 130],   // bronze way inlays
  ['garden_ringband', 2048, 200],     // engraved band on the fallen ring
  ['garden_lichen1', 512, 512], ['garden_lichen2', 512, 512],   // lichen rosettes (paint)
  ['garden_rust', 200, 800],          // rust bleed from a fixing (paint)
  ['garden_waterline', 2048, 160],    // tide mark + algae band along the channel walls (paint)
  ['garden_squat1', 700, 400],        // charcoal tallies, chalk disc (paint)
  ['garden_squat2', 500, 500],        // red painted camp mark (paint)
];

// ---------------------------------------------------------------- small helpers
function RNG(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const LEX = () => GLYPHS.lexicon();
function glyphRNG(r) { const f = () => r(); f.pick = (a) => a[Math.floor(r() * a.length)]; f.int = (a, b) => a + Math.floor(r() * (b - a + 1)); f.range = (a, b) => a + (b - a) * r(); return f; }
// erode an engraved / inlaid mask: speckle holes + a few chips along a random edge
function wear(g, w, h, r, amount = 1) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * amount * (w * h) / 250000; i++) { g.globalAlpha = 0.2 + 0.6 * r(); g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.5 * r() * r(), 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 6 * amount; i++) { g.globalAlpha = 0.7 + 0.3 * r(); const x = r() * w, y = r() * h, s = 8 + 30 * r(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; g.lineTo(x + Math.cos(a) * s * (0.5 + r()), y + Math.sin(a) * s * (0.5 + r())); } g.fill(); }
  g.restore();
}
function blotch(g, x, y, r0, col, rnd, n = 14) {
  for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = rnd() * r0, rr = r0 * (0.15 + 0.35 * rnd()); const gr = g.createRadialGradient(x + Math.cos(a) * d, y + Math.sin(a) * d, 0, x + Math.cos(a) * d, y + Math.sin(a) * d, rr); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, Math.PI * 2); g.fill(); }
}

// ---------------------------------------------------------------- painters
function stele(g, w, h, r) {
  const L = LEX(), gr = glyphRNG(r);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  // frame
  g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.strokeRect(28, 28, w - 56, h - 56);
  // head: a large disc with its phase and a count
  const cx = w / 2; g.lineWidth = 6; g.beginPath(); g.arc(cx, 120, 72, 0, Math.PI * 2); g.stroke();
  GLYPHS.draw(g, L[Math.floor(r() * L.length)], cx, 120, 110, 0.09);
  GLYPHS.numeral(g, 3 + Math.floor(r() * 9), cx - 50, 222, 7);
  g.lineWidth = 4; g.beginPath(); g.moveTo(40, 250); g.lineTo(w - 40, 250); g.stroke();
  // column(s) of script
  let y = 300; const size = 62;
  while (y < h - 120) {
    const two = r() < 0.55;
    if (two) { GLYPHS.draw(g, L[Math.floor(r() * L.length)], cx - 58, y, size, 0.085); GLYPHS.draw(g, L[Math.floor(r() * L.length)], cx + 58, y, size, 0.085); }
    else GLYPHS.draw(g, L[Math.floor(r() * L.length)], cx, y, size * 1.15, 0.085);
    y += size * 1.45;
    if (r() < 0.18) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(60, y - 30); g.lineTo(w - 60, y - 30); g.stroke(); y += 14; }
  }
  // foot: a count of orbits
  for (let i = 0; i < 5; i++) { g.lineWidth = 3; g.beginPath(); g.arc(cx, h - 70, 8 + i * 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  wear(g, w, h, r, 1.4);
}
function plaque(g, w, h, r) {
  const L = LEX();
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round';
  // raised border + field (BRONZE: alpha = inlaid metal)
  g.fillRect(0, 0, w, h); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(18, 18, w - 36, h - 36); g.restore();
  g.globalAlpha = 0.55; g.fillRect(24, 24, w - 48, h - 48); g.globalAlpha = 1;
  // emblem: concentric discs with 9 ticks (the ninth hour) on the left
  g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 6;
  const ex = 120, ey = h / 2; g.beginPath(); g.arc(ex, ey, 70, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(ex, ey, 40, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 9; g.beginPath(); g.moveTo(ex + Math.cos(a) * 78, ey + Math.sin(a) * 78); g.lineTo(ex + Math.cos(a) * 92, ey + Math.sin(a) * 92); g.stroke(); }
  g.beginPath(); g.arc(ex + 18, ey - 8, 16, 0, Math.PI * 2); g.fill();
  // three lines of script, recessed
  g.fillStyle = '#000'; g.strokeStyle = '#000';
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) GLYPHS.draw(g, L[Math.floor(r() * L.length)], 250 + i * 72, 100 + row * 110, 60, 0.1);
  g.restore();
  // bolt heads
  for (const [x, y] of [[36, 36], [w - 36, 36], [36, h - 36], [w - 36, h - 36]]) { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); }
  wear(g, w, h, r, 0.8);
}
function enamel(g, w, h, r) {
  const L = LEX();
  // dark green enamel, cream border and script, chips to black iron, rust bleed under the bolts
  g.fillStyle = 'rgb(205,198,170)'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgb(28,62,48)'; g.fillRect(22, 22, w - 44, h - 44);
  g.fillStyle = 'rgb(214,206,176)'; g.strokeStyle = 'rgb(214,206,176)'; g.lineCap = 'round';
  g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 120, 62, 0, Math.PI * 2); g.stroke();
  GLYPHS.draw(g, L[7], w / 2, 120, 95, 0.1);
  for (let row = 0; row < 4; row++) { const n = 5 - (row % 2); for (let i = 0; i < n; i++) GLYPHS.draw(g, L[Math.floor(r() * L.length)], w / 2 + (i - (n - 1) / 2) * 78, 245 + row * 72, 56, 0.1); }
  GLYPHS.numeral(g, 9, w / 2 - 50, h - 50, 8);
  // chips
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, s = 3 + 14 * r() * r(); g.fillStyle = r() < 0.5 ? 'rgb(40,32,26)' : 'rgb(110,60,30)'; g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill(); }
  // rust from the bolts
  for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) {
    const gr = g.createLinearGradient(x, y, x, y + 160); gr.addColorStop(0, 'rgba(120,55,20,0.85)'); gr.addColorStop(1, 'rgba(120,55,20,0)'); g.fillStyle = gr; g.fillRect(x - 6 - r() * 4, y, 12 + r() * 8, 160);
    g.fillStyle = 'rgb(60,40,30)'; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
  }
  // sun-fade + grime from the top
  const fd = g.createLinearGradient(0, 0, 0, h); fd.addColorStop(0, 'rgba(255,240,200,0.18)'); fd.addColorStop(1, 'rgba(60,50,30,0.25)'); g.fillStyle = fd; g.fillRect(0, 0, w, h);
}
function inlay(g, w, h, r, k) {
  // bronze strip with a disc at four phases along it, and counted bars between
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round';
  g.fillRect(0, 8, w, 8); g.fillRect(0, h - 16, w, 8);
  const cy = h / 2, cx = w / 2, R = 40;
  g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  const p = [-0.8, -0.3, 0.3, 0.8][k % 4];
  g.beginPath(); g.arc(cx, cy, R - 8, -Math.PI / 2, Math.PI / 2, false); g.ellipse(cx, cy, Math.abs(p) * (R - 8) + 0.1, R - 8, 0, Math.PI / 2, -Math.PI / 2, p > 0); g.closePath(); g.fill();
  GLYPHS.numeral(g, 2 + k * 2, 30, cy, 9); GLYPHS.numeral(g, 9 - k, w - 150, cy, 9);
  wear(g, w, h, r, 1.2);
}
function ringband(g, w, h, r) {
  const L = LEX();
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  g.lineWidth = 6; g.beginPath(); g.moveTo(10, 18); g.lineTo(w - 10, 18); g.moveTo(10, h - 18); g.lineTo(w - 10, h - 18); g.stroke();
  let x = 80; let i = 0;
  while (x < w - 80) {
    if (i % 5 === 4) { g.lineWidth = 5; g.beginPath(); g.arc(x, h / 2, 44, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(x + 12 * Math.cos(i), h / 2 + 12 * Math.sin(i), 14, 0, Math.PI * 2); g.fill(); x += 130; }
    else { GLYPHS.draw(g, L[Math.floor(r() * L.length)], x, h / 2, 110, 0.085); x += 120; }
    i++;
  }
  wear(g, w, h, r, 1.6);
}
function lichen(g, w, h, r) {
  // crusty rosettes: pale grey-green foliose, ochre/orange crustose spots; multiplies the stone (keep it light)
  const cols = ['rgba(200,205,170,0.85)', 'rgba(170,180,140,0.8)', 'rgba(215,160,70,0.75)', 'rgba(120,130,95,0.7)', 'rgba(230,225,200,0.6)'];
  for (let i = 0; i < 26; i++) {
    const x = w * (0.15 + 0.7 * r()), y = h * (0.15 + 0.7 * r()), rad = 10 + 70 * r() * r(), c = cols[Math.floor(r() * cols.length)];
    for (let k = 0; k < 40; k++) { const a = r() * Math.PI * 2, d = rad * Math.sqrt(r()); g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + 6 * r(), 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad * 0.9, 0, Math.PI * 2); g.stroke();
  }
  // fade to the edges
  g.save(); g.globalCompositeOperation = 'destination-in'; const gr = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.restore();
}
function rust(g, w, h, r) {
  for (let i = 0; i < 9; i++) {
    const x = w / 2 + (r() - 0.5) * 50, len = h * (0.35 + 0.6 * r()), wd = 6 + 22 * r();
    const gr = g.createLinearGradient(0, 30, 0, 30 + len); gr.addColorStop(0, 'rgba(110,50,18,0.9)'); gr.addColorStop(0.5, 'rgba(130,70,30,0.5)'); gr.addColorStop(1, 'rgba(130,80,40,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - wd / 2, 30); g.bezierCurveTo(x - wd / 2 + (r() - 0.5) * 20, 30 + len * 0.5, x + (r() - 0.5) * 20, 30 + len * 0.8, x, 30 + len); g.lineTo(x + wd / 2, 30); g.fill();
  }
  g.fillStyle = 'rgba(70,35,15,0.95)'; g.beginPath(); g.arc(w / 2, 28, 16, 0, Math.PI * 2); g.fill();
}
function waterline(g, w, h, r) {
  // dark algae below, a crisp tide line with a pale mineral crust above, fading up
  const ty = h * 0.42;
  for (let x = 0; x < w; x += 4) {
    const yy = ty + Math.sin(x * 0.01 + 1.3) * 4 + (r() - 0.5) * 3;
    const ga = g.createLinearGradient(0, yy, 0, h); ga.addColorStop(0, 'rgba(40,52,30,0.85)'); ga.addColorStop(1, 'rgba(30,40,25,0.4)'); g.fillStyle = ga; g.fillRect(x, yy, 4, h - yy);
    const gb = g.createLinearGradient(0, yy - 40, 0, yy); gb.addColorStop(0, 'rgba(220,215,195,0)'); gb.addColorStop(1, 'rgba(225,220,200,0.6)'); g.fillStyle = gb; g.fillRect(x, yy - 40, 4, 40);
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(30,40,22,0.5)'; const x = r() * w; g.fillRect(x, ty, 2 + r() * 3, 20 + r() * 50); }
}
function squat1(g, w, h, r) {
  // charcoal tallies grouped by the invented count, a chalk disc with its arc, smudges
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(25,22,20,0.85)'; g.fillStyle = 'rgba(25,22,20,0.85)';
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) GLYPHS.numeral(g, 1 + Math.floor(r() * 11), 40 + k * 100, 60 + row * 70, 6 + r(), (r() - 0.5) * 0.15);
  g.strokeStyle = 'rgba(235,230,215,0.9)'; g.lineWidth = 6;
  g.beginPath(); g.arc(520, 290, 70, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(520, 290, 105, -2.4, -0.7); g.stroke();
  g.beginPath(); g.arc(520 + 105 * Math.cos(-0.7), 290 + 105 * Math.sin(-0.7), 9, 0, Math.PI * 2); g.fillStyle = 'rgba(235,230,215,0.9)'; g.fill();
  g.strokeStyle = 'rgba(25,22,20,0.85)'; g.lineWidth = 4; GLYPHS.draw(g, LEX()[12], 200, 300, 110, 0.09);
  for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(30,26,22,0.12)'; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + 40 * r(), 8 + 15 * r(), r() * 3, 0, Math.PI * 2); g.fill(); }
}
function squat2(g, w, h, r) {
  // the caretaker's mark in red oxide paint, dripping
  g.strokeStyle = g.fillStyle = 'rgba(150,40,25,0.92)'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 16; g.beginPath(); g.arc(w / 2, h / 2 - 20, 120, 0.3, Math.PI * 2 - 0.3); g.stroke();
  GLYPHS.draw(g, LEX()[3], w / 2, h / 2 - 20, 150, 0.11);
  g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2 - 150, h - 90); g.lineTo(w / 2 + 150, h - 90); g.stroke();
  for (let i = 0; i < 4; i++) GLYPHS.numeral(g, 1 + i, w / 2 - 140 + i * 80, h - 50, 7);
  for (let i = 0; i < 12; i++) { const x = w / 2 + (r() - 0.5) * 300, y = h / 2 + (r() - 0.5) * 240; g.lineWidth = 3 + 3 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + 20 + 70 * r()); g.stroke(); }
  wear(g, w, h, r, 0.8);
}

export function paint(g, name, w, h) {
  const r = RNG(seedOf(name));
  if (name.startsWith('garden_stele')) return stele(g, w, h, r);
  if (name === 'garden_plaque') return plaque(g, w, h, r);
  if (name === 'garden_enamel') return enamel(g, w, h, r);
  if (name.startsWith('garden_inlay')) return inlay(g, w, h, r, +name.slice(-1) - 1);
  if (name === 'garden_ringband') return ringband(g, w, h, r);
  if (name.startsWith('garden_lichen')) return lichen(g, w, h, r);
  if (name === 'garden_rust') return rust(g, w, h, r);
  if (name === 'garden_waterline') return waterline(g, w, h, r);
  if (name === 'garden_squat1') return squat1(g, w, h, r);
  if (name === 'garden_squat2') return squat2(g, w, h, r);
}
