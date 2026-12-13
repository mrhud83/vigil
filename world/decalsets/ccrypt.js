// world/decalsets/ccrypt.js — decals of the cathedral crypt zone (see world/decal-index.js for the contract).
// Sealed niche plates with their counts, charcoal tallies in the cells, chalk way-marks, the enamel plaque of the spine,
// inventory tags of the reserve, stencils on the racks, the limewash mark on the bricked door, the engraved ring round
// the thing below the colossus and the sweep marks on its floor, a tide line and soot. Invented glyphs and counts only.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ...Array.from({ length: 12 }, (_, i) => ['ccrypt_plate' + (i + 1), 192, 160]),   // niche plates (engraved)
  ['ccrypt_tally', 512, 256],                                                       // charcoal tallies (paint)
  ['ccrypt_arrow1', 256, 128], ['ccrypt_arrow2', 256, 128],                        // chalk way-marks (paint)
  ['ccrypt_board', 768, 384],                                                       // enamel plaque (paint)
  ['ccrypt_sweep', 768, 768],                                                       // sweep rings (paint)
  ['ccrypt_ring', 1024, 1024],                                                      // the ring round the sphere (engraved)
  ...Array.from({ length: 6 }, (_, i) => ['ccrypt_label' + (i + 1), 160, 96]),      // paper tags (paint)
  ['ccrypt_mark', 384, 384],                                                        // limewash mark (paint)
  ['ccrypt_stencil', 512, 160],                                                     // rack stencil (paint)
  ['ccrypt_tide', 1024, 128],                                                       // tide line (paint)
  ['ccrypt_soot', 384, 384],                                                        // soot plume (paint)
];

const TAU = Math.PI * 2;
function RNG(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const LEX = () => GLYPHS.lexicon();
const pickG = (r) => { const L = LEX(); return L[Math.floor(r() * L.length)]; };
const white = (g) => { g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; };
// knock holes / chips out of what is drawn
function wear(g, w, h, r, amount = 1) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * amount * (w * h) / 250000; i++) { g.globalAlpha = 0.2 + 0.6 * r(); g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.5 * r() * r(), 0, TAU); g.fill(); }
  for (let i = 0; i < 4 * amount; i++) { g.globalAlpha = 0.7 + 0.3 * r(); const x = r() * w, y = r() * h, s = 3 + 0.05 * Math.min(w, h) * r(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.lineTo(x + Math.cos(a) * s * (0.5 + r()), y + Math.sin(a) * s * (0.5 + r())); } g.fill(); }
  g.restore();
}
function blotch(g, x, y, s, r, col) { g.fillStyle = col; g.beginPath(); for (let k = 0; k <= 10; k++) { const a = k / 10 * TAU, q = s * (0.6 + 0.6 * r()); k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }

// niche plate: frame, one large glyph, its count, the count of the row, and four fixing holes
function plate(g, w, h, r, idx) {
  white(g);
  g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 1.6; g.strokeRect(15, 15, w - 30, h - 30);
  const G = LEX()[(idx * 7 + 3) % 56];
  GLYPHS.draw(g, G, 62, 72, 64, 0.1);
  GLYPHS.numeral(g, 2 + ((idx * 5 + 1) % 17), 108, 58, 5.5);
  g.lineWidth = 1.5; g.beginPath(); g.moveTo(104, 80); g.lineTo(w - 24, 80); g.stroke();
  GLYPHS.numeral(g, 1 + (idx % 6), 108, 98, 4);
  if (idx % 3 === 0) GLYPHS.draw(g, LEX()[(idx * 11 + 5) % 56], 150, 124, 26, 0.12);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(i % 2 ? w - 11 : 11, i < 2 ? 11 : h - 11, 3, 0, TAU); g.fill(); }
  wear(g, w, h, r, 0.6 + (idx % 4) * 0.3);
}
function tally(g, w, h, r) {
  g.lineCap = 'round';
  for (let row = 0; row < 5; row++) {
    const y = 30 + row * 46, dark = 0.55 + 0.35 * r();
    g.strokeStyle = g.fillStyle = `rgba(22,20,18,${dark})`;
    let x = 18;
    while (x < w - 60) {
      const n = 4 + Math.floor(r() * 9); GLYPHS.numeral(g, n, x, y + (r() - 0.5) * 4, 4.2 + r(), (r() - 0.5) * 0.12);
      x += (Math.floor(n / 4) * 1.35 + (n % 4) * 1.25) * 4.6 + 22;
      if (r() < 0.12) { g.lineWidth = 2; g.beginPath(); g.moveTo(x - 50, y - 8); g.lineTo(x - 6, y + 8); g.stroke(); }   // struck out
    }
  }
  g.strokeStyle = 'rgba(22,20,18,0.7)'; GLYPHS.draw(g, LEX()[40], w - 40, h - 40, 48, 0.09);
  // smudges
  for (let i = 0; i < 18; i++) { g.globalAlpha = 0.06 + 0.1 * r(); blotch(g, r() * w, r() * h, 8 + 20 * r(), r, '#141210'); }
  g.globalAlpha = 1;
}
function arrow(g, w, h, r, k) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = 'rgba(232,228,214,0.82)'; g.lineWidth = 5;
  GLYPHS.draw(g, LEX()[k ? 12 : 33], 52, 64, 74, 0.09);
  // a triple chevron, pointing along the way
  for (let i = 0; i < 3; i++) { const x = 120 + i * 34; g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 26, 64); g.lineTo(x, 94); g.stroke(); }
  GLYPHS.numeral(g, k ? 7 : 3, 130, 112, 3.5);
  wear(g, w, h, r, 2.2);
}
function board(g, w, h, r) {
  // dark green-blue enamel, cream glyphs, rusted chips and bleed from the four screws
  g.fillStyle = '#1d3a3c'; g.beginPath(); g.roundRect ? g.roundRect(6, 6, w - 12, h - 12, 22) : g.rect(6, 6, w - 12, h - 12); g.fill();
  g.strokeStyle = '#e9e1c8'; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(20, 20, w - 40, h - 40, 14) : g.rect(20, 20, w - 40, h - 40); g.stroke();
  g.fillStyle = g.strokeStyle = '#e9e1c8'; g.lineCap = 'round';
  const rows = [[5, 1], [21, -1], [44, 1]];
  rows.forEach(([gi, dir], i) => {
    const y = 90 + i * 100;
    GLYPHS.draw(g, LEX()[gi], 100, y, 78, 0.09);
    GLYPHS.numeral(g, 3 + i * 4, 170, y, 6);
    g.lineWidth = 9; const x0 = dir > 0 ? 560 : 680; for (let k = 0; k < 2; k++) { const x = x0 + dir * k * 34; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + dir * 34, y); g.lineTo(x, y + 30); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); g.moveTo(240, y + 34); g.lineTo(w - 50, y + 34); g.stroke();
  });
  for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) {
    const ga = g.createLinearGradient(0, y, 0, y + 120); ga.addColorStop(0, 'rgba(120,52,18,0.8)'); ga.addColorStop(1, 'rgba(120,52,18,0)'); g.fillStyle = ga; g.fillRect(x - 5, y, 10, 120);
    g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
  }
  for (let i = 0; i < 30; i++) blotch(g, r() * w, Math.pow(r(), 0.7) * h, 4 + 16 * r() * r(), r, r() < 0.5 ? '#5a3a22' : '#2a2018');   // chips to the iron
  wear(g, w, h, r, 0.8);
}
function sweep(g, w, h, r) {
  const c = w / 2;
  for (let k = 0; k < 70; k++) {
    const rad = 40 + k * 4.7 + r() * 2, a0 = r() * TAU, len = 0.6 + r() * 2.6;
    g.strokeStyle = r() < 0.5 ? `rgba(255,248,235,${0.05 + 0.07 * r()})` : `rgba(30,26,22,${0.04 + 0.06 * r()})`;
    g.lineWidth = 1 + r() * 4; g.beginPath(); g.arc(c, c, rad, a0, a0 + len); g.stroke();
  }
  // bristle streaks
  for (let k = 0; k < 400; k++) { const rad = 50 + r() * 320, a = r() * TAU, l = 0.05 + r() * 0.2; g.strokeStyle = `rgba(250,244,230,${0.03 + 0.05 * r()})`; g.lineWidth = 0.8; g.beginPath(); g.arc(c, c, rad, a, a + l); g.stroke(); }
}
function ring(g, w, h, r) {
  white(g); const c = w / 2, Ro = 500, Ri = 226;
  g.lineWidth = 5; g.beginPath(); g.arc(c, c, Ro - 6, 0, TAU); g.stroke(); g.beginPath(); g.arc(c, c, Ri + 6, 0, TAU); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(c, c, Ro - 70, 0, TAU); g.stroke(); g.beginPath(); g.arc(c, c, Ri + 60, 0, TAU); g.stroke();
  const L = LEX();
  for (let i = 0; i < 56; i++) {
    const a = i / 56 * TAU - Math.PI / 2;
    GLYPHS.draw(g, L[i], c + Math.cos(a) * (Ro - 38), c + Math.sin(a) * (Ro - 38), 44, 0.1, a + Math.PI / 2);
    g.lineWidth = i % 7 ? 2 : 5; g.beginPath(); g.moveTo(c + Math.cos(a) * (Ri + 62), c + Math.sin(a) * (Ri + 62)); g.lineTo(c + Math.cos(a) * (Ri + (i % 7 ? 90 : 120)), c + Math.sin(a) * (Ri + (i % 7 ? 90 : 120))); g.stroke();
    if (i % 7 === 0) GLYPHS.numeral(g, 1 + i / 7, c + Math.cos(a + 0.05) * (Ri + 150), c + Math.sin(a + 0.05) * (Ri + 150), 6, a + Math.PI / 2);
  }
  // one glyph of the ring is ringed twice: the one facing the stair
  const a = 14 / 56 * TAU - Math.PI / 2; g.lineWidth = 4; g.beginPath(); g.arc(c + Math.cos(a) * (Ro - 38), c + Math.sin(a) * (Ro - 38), 34, 0, TAU); g.stroke();
  g.beginPath(); g.arc(c + Math.cos(a) * (Ro - 38), c + Math.sin(a) * (Ro - 38), 40, 0, TAU); g.stroke();
  wear(g, w, h, r, 0.4);
}
function label(g, w, h, r, k) {
  const tone = 200 + Math.floor(r() * 40);
  g.fillStyle = `rgb(${tone},${tone - 8},${tone - 30})`; g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 20, 4); g.lineTo(w - 4, h / 2); g.lineTo(w - 20, h - 4); g.lineTo(4, h - 4); g.closePath(); g.fill();
  g.fillStyle = 'rgba(90,70,40,0.25)'; for (let i = 0; i < 6; i++) blotch(g, r() * w, r() * h, 6 + 14 * r(), r, 'rgba(110,84,50,0.18)');
  g.fillStyle = '#6a5a40'; g.beginPath(); g.arc(w - 22, h / 2, 6, 0, TAU); g.fill();
  g.strokeStyle = g.fillStyle = 'rgba(30,28,40,0.85)'; g.lineCap = 'round';
  GLYPHS.draw(g, LEX()[(k * 9 + 2) % 56], 34, 46, 46, 0.1);
  GLYPHS.numeral(g, 4 + k * 3, 66, 34, 3.6); GLYPHS.numeral(g, 1 + (k % 4), 66, 62, 3.6);
  wear(g, w, h, r, 0.5);
}
function mark(g, w, h, r) {
  // limewash: a big ring with a glyph inside, drips running down
  const c = w / 2; g.lineCap = 'round';
  g.strokeStyle = g.fillStyle = 'rgba(236,232,220,0.85)';
  g.lineWidth = 20; g.beginPath(); g.arc(c, c - 20, 140, 0, TAU); g.stroke();
  GLYPHS.draw(g, LEX()[3], c, c - 20, 190, 0.1);
  for (let i = 0; i < 16; i++) { const a = r() * TAU, x = c + Math.cos(a) * 140, y = c - 20 + Math.sin(a) * 140; if (Math.sin(a) < -0.2) continue; const l = 20 + r() * 90; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, Math.min(h - 4, y + l)); g.stroke(); }
  wear(g, w, h, r, 2.5);
}
function stencil(g, w, h, r) {
  g.fillStyle = 'rgba(225,220,205,0.85)';
  const L = LEX(); g.strokeStyle = g.fillStyle;
  for (let i = 0; i < 3; i++) { GLYPHS.draw(g, L[(i * 13 + 6) % 56], 50 + i * 150, 80, 80, 0.12); GLYPHS.numeral(g, 2 + i * 5, 100 + i * 150, 120, 4.5); }
  // stencil bridges: cut thin gaps through everything
  g.save(); g.globalCompositeOperation = 'destination-out'; for (let x = 0; x < w; x += 23) g.fillRect(x, 0, 3, h); g.restore();
  wear(g, w, h, r, 1.6);
}
function tide(g, w, h, r) {
  const ty = h * 0.4;
  for (let x = 0; x < w; x += 2) {
    const yy = ty + Math.sin(x * 0.011 + 0.4) * 4 + (r() - 0.5) * 3;
    const ga = g.createLinearGradient(0, yy, 0, h); ga.addColorStop(0, 'rgba(24,34,22,0.85)'); ga.addColorStop(1, 'rgba(20,26,18,0)'); g.fillStyle = ga; g.fillRect(x, yy, 2, h - yy);
    const gb = g.createLinearGradient(0, yy - 28, 0, yy); gb.addColorStop(0, 'rgba(225,220,200,0)'); gb.addColorStop(1, 'rgba(225,220,200,0.45)'); g.fillStyle = gb; g.fillRect(x, yy - 28, 2, 28);
  }
}
function soot(g, w, h, r) {
  const c = w / 2;
  for (let i = 0; i < 120; i++) {
    const t = r(), y = h - t * h * 0.95, x = c + (r() - 0.5) * (30 + t * 200) + Math.sin(t * 6) * 20, s = 10 + t * 50;
    const ga = g.createRadialGradient(x, y, 0, x, y, s); ga.addColorStop(0, `rgba(12,10,8,${0.12 * (1 - t * 0.7)})`); ga.addColorStop(1, 'rgba(12,10,8,0)'); g.fillStyle = ga; g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
}

export function paint(g, name, w, h) {
  const r = RNG(seedOf(name));
  if (name.startsWith('ccrypt_plate')) return plate(g, w, h, r, +name.slice(12) - 1);
  if (name.startsWith('ccrypt_label')) return label(g, w, h, r, +name.slice(12) - 1);
  switch (name) {
    case 'ccrypt_tally': return tally(g, w, h, r);
    case 'ccrypt_arrow1': return arrow(g, w, h, r, 0);
    case 'ccrypt_arrow2': return arrow(g, w, h, r, 1);
    case 'ccrypt_board': return board(g, w, h, r);
    case 'ccrypt_sweep': return sweep(g, w, h, r);
    case 'ccrypt_ring': return ring(g, w, h, r);
    case 'ccrypt_mark': return mark(g, w, h, r);
    case 'ccrypt_stencil': return stencil(g, w, h, r);
    case 'ccrypt_tide': return tide(g, w, h, r);
    case 'ccrypt_soot': return soot(g, w, h, r);
  }
}
