// world/decalsets/vault.js — decals for THE DROWNED VAULT: sealed niche plates, guardian inscriptions, the ring of the
// sun-disc, the tide line, the hidden chamber's diagram, the portal frieze and the squatters' chalk marks.
// Only the invented script (GLYPHS) and invented counts are used.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ...Array.from({ length: 8 }, (_, i) => ['vault_plate' + (i + 1), 160, 120]),   // sealed niche plates (engraved)
  ['vault_guard1', 240, 880], ['vault_guard2', 240, 880],                         // guardian inscriptions (engraved)
  ['vault_discring', 768, 768],                                                   // ring of the sun-disc (engraved)
  ['vault_tide', 2048, 96],                                                       // tide line + algae (paint)
  ['vault_chamber', 640, 640],                                                    // the hidden chamber's diagram (engraved)
  ['vault_squat', 512, 256],                                                      // chalk + soot marks (paint)
  ['vault_lintel', 1600, 160],                                                    // portal frieze (engraved)
];

function RNG(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const LEX = () => GLYPHS.lexicon();
const pickG = (r) => { const L = LEX(); return L[Math.floor(r() * L.length)]; };
const TAU = Math.PI * 2;
function wear(g, w, h, r, amount = 1) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * amount * (w * h) / 250000; i++) { g.globalAlpha = 0.2 + 0.6 * r(); g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.5 * r() * r(), 0, TAU); g.fill(); }
  for (let i = 0; i < 5 * amount; i++) { g.globalAlpha = 0.7 + 0.3 * r(); const x = r() * w, y = r() * h, s = 4 + 0.05 * Math.min(w, h) * r(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.lineTo(x + Math.cos(a) * s * (0.5 + r()), y + Math.sin(a) * s * (0.5 + r())); } g.fill(); }
  g.restore();
}
const white = (g) => { g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; };

function plate(g, w, h, r, idx) {
  white(g);
  g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28);
  GLYPHS.draw(g, pickG(r), 48, 58, 54, 0.1);
  GLYPHS.numeral(g, 1 + ((idx * 5 + 3) % 15), 84, 50, 5);
  GLYPHS.numeral(g, 1 + (idx % 4), 84, 82, 3.5);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(i % 2 ? w - 10 : 10, i < 2 ? 10 : h - 10, 3.5, 0, TAU); g.fill(); }
  wear(g, w, h, r, 0.7);
}
function guard(g, w, h, r) {
  white(g); const cx = w / 2;
  g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20);
  g.lineWidth = 6; g.beginPath(); g.arc(cx, 110, 70, 0, TAU); g.stroke();
  g.beginPath(); g.arc(cx, 110, 40, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * 80, 110 + Math.sin(a) * 80); g.lineTo(cx + Math.cos(a) * 96, 110 + Math.sin(a) * 96); g.stroke(); }
  let y = 250;
  while (y < h - 80) { GLYPHS.draw(g, pickG(r), cx, y, 70, 0.09); y += 92; if (r() < 0.25) { g.lineWidth = 2; g.beginPath(); g.moveTo(40, y - 40); g.lineTo(w - 40, y - 40); g.stroke(); } }
  GLYPHS.numeral(g, 9, cx - 60, h - 40, 6);
  wear(g, w, h, r, 1.6);
}
function discring(g, w, h, r) {
  white(g); const c = w / 2;
  g.lineWidth = 7; g.beginPath(); g.arc(c, c, 372, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(c, c, 300, 0, TAU); g.stroke(); g.beginPath(); g.arc(c, c, 292, 0, TAU); g.stroke();
  const n = 27;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU - Math.PI / 2;
    GLYPHS.draw(g, pickG(r), c + Math.cos(a) * 336, c + Math.sin(a) * 336, 50, 0.1, a + Math.PI / 2);
    g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(c + Math.cos(a) * 230, c + Math.sin(a) * 230); g.lineTo(c + Math.cos(a) * (i % 3 ? 270 : 288), c + Math.sin(a) * (i % 3 ? 270 : 288)); g.stroke();
    if (i % 3 === 0) GLYPHS.numeral(g, 1 + i / 3, c + Math.cos(a) * 205, c + Math.sin(a) * 205, 5, a + Math.PI / 2);
  }
  // the ninth hour: a marked arc low in the west
  g.lineWidth = 12; g.beginPath(); g.arc(c, c, 252, Math.PI * 0.62, Math.PI * 0.86); g.stroke();
  wear(g, w, h, r, 1.2);
}
function tide(g, w, h, r) {
  const ty = h * 0.45;
  for (let x = 0; x < w; x += 3) {
    const yy = ty + Math.sin(x * 0.013 + 0.4) * 3 + (r() - 0.5) * 3;
    const ga = g.createLinearGradient(0, yy, 0, h); ga.addColorStop(0, 'rgba(28,40,24,0.9)'); ga.addColorStop(1, 'rgba(22,32,20,0.55)'); g.fillStyle = ga; g.fillRect(x, yy, 3, h - yy);
    const gb = g.createLinearGradient(0, yy - 34, 0, yy); gb.addColorStop(0, 'rgba(210,205,185,0)'); gb.addColorStop(1, 'rgba(215,210,190,0.55)'); g.fillStyle = gb; g.fillRect(x, yy - 34, 3, 34);
  }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(20,30,16,0.45)'; g.fillRect(r() * w, ty - 6, 1 + r() * 3, 8 + r() * 30); }
}
function chamber(g, w, h, r) {
  white(g); const c = w / 2;
  g.lineWidth = 5; g.beginPath(); g.arc(c, c, 300, 0, TAU); g.stroke();
  g.beginPath(); g.arc(c, c, 46, 0, TAU); g.fill();
  for (let k = 1; k <= 4; k++) { g.lineWidth = 2.5; g.beginPath(); g.ellipse(c, c, 70 + k * 52, (70 + k * 52) * 0.62, k * 0.35, 0, TAU); g.stroke();
    const a = r() * TAU, rx = 70 + k * 52; const px = c + Math.cos(a) * rx * Math.cos(k * 0.35) - Math.sin(a) * rx * 0.62 * Math.sin(k * 0.35), py = c + Math.cos(a) * rx * Math.sin(k * 0.35) + Math.sin(a) * rx * 0.62 * Math.cos(k * 0.35);
    g.beginPath(); g.arc(px, py, 9 + k * 2, 0, TAU); g.fill(); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU - Math.PI / 2; GLYPHS.draw(g, pickG(r), c + Math.cos(a) * 270, c + Math.sin(a) * 270, 40, 0.1, a + Math.PI / 2); }
  g.lineWidth = 8; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(Math.PI * 0.72) * 300, c + Math.sin(Math.PI * 0.72) * 300); g.stroke();
  wear(g, w, h, r, 0.8);
}
function squat(g, w, h, r) {
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(235,230,215,0.85)'; g.lineWidth = 5;
  for (let k = 0; k < 4; k++) GLYPHS.numeral(g, 3 + Math.floor(r() * 9), 30 + k * 64, 50, 6, (r() - 0.5) * 0.2);
  g.beginPath(); g.moveTo(40, 150); g.lineTo(250, 150); g.lineTo(225, 130); g.moveTo(250, 150); g.lineTo(225, 170); g.stroke();   // arrow: towards the deep
  GLYPHS.draw(g, LEX()[21], 380, 120, 130, 0.08);
  g.beginPath(); g.arc(380, 120, 82, 0.2, TAU - 0.2); g.stroke();
  for (let i = 0; i < 9; i++) { const g2 = g.createRadialGradient(60 + i * 50, 230, 0, 60 + i * 50, 200, 40); g2.addColorStop(0, 'rgba(20,16,12,0.5)'); g2.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = g2; g.fillRect(i * 50 + 10, 150, 100, 106); }
}
function lintel(g, w, h, r) {
  white(g);
  g.lineWidth = 5; g.beginPath(); g.moveTo(10, 14); g.lineTo(w - 10, 14); g.moveTo(10, h - 14); g.lineTo(w - 10, h - 14); g.stroke();
  const n = 15;
  for (let i = 0; i < n; i++) {
    const x = 60 + i * (w - 120) / (n - 1);
    if (i === 7) { g.lineWidth = 5; g.beginPath(); g.arc(x, h / 2, 52, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, h / 2, 30, Math.PI, TAU); g.fill(); continue; }
    GLYPHS.draw(g, pickG(r), x, h / 2 - 8, 80, 0.09);
    GLYPHS.numeral(g, 1 + Math.abs(7 - i), x - 16, h - 28, 3.5);
  }
  wear(g, w, h, r, 1.3);
}

export function paint(g, name, w, h) {
  const r = RNG(seedOf(name));
  if (name.startsWith('vault_plate')) return plate(g, w, h, r, +name.slice(11));
  if (name.startsWith('vault_guard')) return guard(g, w, h, r);
  if (name === 'vault_discring') return discring(g, w, h, r);
  if (name === 'vault_tide') return tide(g, w, h, r);
  if (name === 'vault_chamber') return chamber(g, w, h, r);
  if (name === 'vault_squat') return squat(g, w, h, r);
  if (name === 'vault_lintel') return lintel(g, w, h, r);
}
