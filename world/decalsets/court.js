// world/decalsets/court.js — decals for the Sunken Court: giant relief bands for the pit walls, the vault portal lintel,
// the diagram cut into the colossus's palm, squatters' climbing marks, an offering ring, the rotunda door plate.
// Only the invented script (GLYPHS) and invented counts/phases are used. ~2.36 megapixels in all.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['court_band1', 2048, 240],     // engraved: running script with counted bars (pit walls)
  ['court_band2', 2048, 240],     // engraved: disc phases marching along a horizon line
  ['court_lintel', 1536, 360],    // engraved: the vault portal lintel (great disc with nine rays + script)
  ['court_palm', 640, 640],       // engraved: orbit diagram in the colossus's palm
  ['court_squat', 512, 384],      // paint: squatters' climbing marks, tallies, arrows, a soot hand
  ['court_offer', 384, 384],      // paint: ochre offering ring on stone
  ['court_plate', 360, 200],      // paint: enamel door plate (rotunda door)
];

function RNG(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const TAU = Math.PI * 2;
function wear(g, w, h, r, amount = 1) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * amount * (w * h) / 250000; i++) { g.globalAlpha = 0.2 + 0.6 * r(); g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.5 * r() * r(), 0, TAU); g.fill(); }
  for (let i = 0; i < 6 * amount; i++) { g.globalAlpha = 0.7 + 0.3 * r(); const x = r() * w, y = r() * h, s = 8 + 34 * r(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.lineTo(x + Math.cos(a) * s * (0.5 + r()), y + Math.sin(a) * s * (0.5 + r())); } g.fill(); }
  g.restore();
}
const pickG = (L, r) => L[Math.floor(r() * L.length)];
function phaseDisc(g, x, y, R, p, lw) {
  g.lineWidth = lw; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
  const q = R - lw * 1.6; g.beginPath(); g.arc(x, y, q, -Math.PI / 2, Math.PI / 2, false); g.ellipse(x, y, Math.abs(p) * q + 0.1, q, 0, Math.PI / 2, -Math.PI / 2, p > 0); g.closePath(); g.fill();
}

function band1(g, w, h, r) {
  const L = GLYPHS.lexicon();
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 9; g.beginPath(); g.moveTo(6, 16); g.lineTo(w - 6, 16); g.moveTo(6, h - 16); g.lineTo(w - 6, h - 16); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(6, 34); g.lineTo(w - 6, 34); g.moveTo(6, h - 34); g.lineTo(w - 6, h - 34); g.stroke();
  let x = 70, i = 0;
  while (x < w - 70) {
    if (i % 7 === 6) { g.lineWidth = 5; for (let k = 0; k < 4 + (i % 3); k++) { g.beginPath(); g.moveTo(x + k * 16, 60); g.lineTo(x + k * 16, h - 60); g.stroke(); } x += 110; }
    else { GLYPHS.draw(g, pickG(L, r), x, h / 2, 140, 0.085); x += 150; }
    i++;
  }
  wear(g, w, h, r, 1.5);
}
function band2(g, w, h, r) {
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  g.lineWidth = 8; g.beginPath(); g.moveTo(6, h * 0.62); g.lineTo(w - 6, h * 0.62); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(6, 14); g.lineTo(w - 6, 14); g.moveTo(6, h - 14); g.lineTo(w - 6, h - 14); g.stroke();
  const n = 13;
  for (let k = 0; k < n; k++) {
    const x = 80 + k * (w - 160) / (n - 1), lift = Math.sin(k / (n - 1) * Math.PI) * 70, y = h * 0.62 - 20 - lift * 0.6;
    phaseDisc(g, x, y, 46, Math.cos(k / (n - 1) * Math.PI), 6);
    GLYPHS.numeral(g, 1 + (k % 9), x - 30, h - 34, 5);
    if (k < n - 1) { g.lineWidth = 2.5; g.setLineDash([6, 10]); g.beginPath(); g.moveTo(x + 52, y); g.lineTo(x + (w - 160) / (n - 1) - 52, h * 0.62 - 20 - Math.sin((k + 1) / (n - 1) * Math.PI) * 42); g.stroke(); g.setLineDash([]); }
  }
  wear(g, w, h, r, 1.4);
}
function lintel(g, w, h, r) {
  const L = GLYPHS.lexicon(), cx = w / 2, cy = h / 2;
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 4; g.strokeRect(30, 30, w - 60, h - 60);
  // the great disc with the bored void, nine rays down to a horizon
  g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 120, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 96, 0, TAU); g.stroke();
  g.beginPath(); g.arc(cx, cy, 40, 0, TAU); g.fill();
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + 0.8 * i / 8); g.lineWidth = i === 8 ? 9 : 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 132, cy + Math.sin(a) * 132); g.lineTo(cx + Math.cos(a) * (150 + (i % 2) * 20), cy + Math.sin(a) * (150 + (i % 2) * 20)); g.stroke(); }
  // two registers of script each side
  for (const side of [-1, 1]) for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) GLYPHS.draw(g, pickG(L, r), cx + side * (210 + i * 104), 120 + row * 120, 88, 0.09);
  wear(g, w, h, r, 1.2);
}
function palm(g, w, h, r) {
  const L = GLYPHS.lexicon(), cx = w / 2, cy = h / 2;
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.lineWidth = i === 0 ? 10 : 4; g.beginPath(); g.ellipse(cx, cy, 60 + i * 44, (60 + i * 44) * 0.82, 0.3, 0, TAU); g.stroke(); }
  g.beginPath(); g.arc(cx, cy, 34, 0, TAU); g.fill();
  for (let i = 0; i < 6; i++) { const a = i * 1.7 + 0.4, rr = 60 + i * 44; g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82, 11 + (i % 3) * 4, 0, TAU); g.fill(); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; GLYPHS.draw(g, pickG(L, r), cx + Math.cos(a) * 296, cy + Math.sin(a) * 296, 46, 0.1, a + Math.PI / 2); }
  wear(g, w, h, r, 2.2);
}
function squat(g, w, h, r) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  // red-ochre arrows pointing up (the climbing route), a tally in charcoal, a chalk disc with a dot, a soot hand
  g.strokeStyle = 'rgba(150,48,30,0.85)'; g.lineWidth = 14;
  for (let k = 0; k < 2; k++) { const x = 90 + k * 120, y = 330 - k * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 150); g.moveTo(x - 36, y - 110); g.lineTo(x, y - 156); g.lineTo(x + 36, y - 110); g.stroke(); }
  g.strokeStyle = 'rgba(25,22,20,0.8)'; g.lineWidth = 5;
  for (let i = 0; i < 4; i++) { const x = 300 + i * 24; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 3, 130); g.stroke(); }
  g.beginPath(); g.moveTo(290, 110); g.lineTo(400, 60); g.stroke();
  for (let i = 0; i < 3; i++) { const x = 300 + i * 24; g.beginPath(); g.moveTo(x, 160); g.lineTo(x + 2, 230); g.stroke(); }
  g.strokeStyle = 'rgba(235,230,215,0.8)'; g.lineWidth = 7; g.beginPath(); g.arc(420, 300, 52, 0, TAU); g.stroke(); g.fillStyle = 'rgba(235,230,215,0.85)'; g.beginPath(); g.arc(436, 290, 12, 0, TAU); g.fill();
  // soot hand print
  g.fillStyle = 'rgba(20,16,14,0.7)'; const hx = 230, hy = 300;
  g.beginPath(); g.ellipse(hx, hy, 34, 40, 0, 0, TAU); g.fill();
  for (let f = 0; f < 5; f++) { const a = -2.6 + f * 0.42, L = f === 0 ? 38 : 58 - Math.abs(f - 2.5) * 6; g.save(); g.translate(hx + Math.cos(a) * 30, hy + Math.sin(a) * 36); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, -L / 2, 9, L / 2, 0, 0, TAU); g.fill(); g.restore(); }
  // fade
  g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { g.globalAlpha = 0.3 * r(); g.beginPath(); g.arc(r() * w, r() * h, 1 + 5 * r(), 0, TAU); g.fill(); } g.restore();
}
function offer(g, w, h, r) {
  const cx = w / 2, cy = h / 2;
  g.strokeStyle = 'rgba(170,92,30,0.8)'; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, 150, 0, TAU); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 118, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(170,92,30,0.85)';
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + i / 9 * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100, 8, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(30,22,18,0.55)'; g.beginPath(); g.arc(cx, cy, 60, 0, TAU); g.fill();   // soot of candles
  g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 700; i++) { g.globalAlpha = 0.5 * r(); g.beginPath(); g.arc(r() * w, r() * h, 1 + 6 * r(), 0, TAU); g.fill(); } g.restore();
}
function plate(g, w, h, r) {
  const L = GLYPHS.lexicon();
  g.fillStyle = 'rgb(200,192,165)'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgb(122,40,28)'; g.fillRect(14, 14, w - 28, h - 28);
  g.fillStyle = g.strokeStyle = 'rgb(214,206,176)'; g.lineCap = 'round';
  g.lineWidth = 5; g.beginPath(); g.arc(70, h / 2, 40, 0, TAU); g.stroke(); g.beginPath(); g.arc(70, h / 2, 14, 0, TAU); g.fill();
  for (let i = 0; i < 4; i++) GLYPHS.draw(g, L[(i * 11 + 5) % L.length], 150 + i * 54, h / 2 - 22, 44, 0.11);
  GLYPHS.numeral(g, 6, 150, h / 2 + 46, 5);
  for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, s = 3 + 12 * r() * r(); g.fillStyle = r() < 0.5 ? 'rgb(40,32,26)' : 'rgb(110,60,30)'; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, TAU); g.fill(); }
  const gr = g.createLinearGradient(0, h * 0.6, 0, h); gr.addColorStop(0, 'rgba(110,55,20,0)'); gr.addColorStop(1, 'rgba(110,55,20,0.7)'); g.fillStyle = gr; g.fillRect(0, h * 0.6, w, h * 0.4);
}

export function paint(g, name, w, h) {
  const r = RNG(seedOf(name));
  switch (name) {
    case 'court_band1': return band1(g, w, h, r);
    case 'court_band2': return band2(g, w, h, r);
    case 'court_lintel': return lintel(g, w, h, r);
    case 'court_palm': return palm(g, w, h, r);
    case 'court_squat': return squat(g, w, h, r);
    case 'court_offer': return offer(g, w, h, r);
    case 'court_plate': return plate(g, w, h, r);
  }
}
