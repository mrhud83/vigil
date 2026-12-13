// world/decalsets/cheights.js — decals of the cathedral heights zone (see world/decal-index.js for the contract)
// The hermit's tally walls (hundreds of counted marks in the invented script), pigeon droppings, the mason's chalk setting-out
// of the sun-lattice, stencils on the crates of statues never installed, an enamel wayfinding plate, the engraved ring of the
// silent disc, the frieze over the great window, candle soot. Only the invented glyphs (GLYPHS) and invented counts.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ['cheights_tally', 1024, 512], ['cheights_tally2', 768, 512],
  ['cheights_drop1', 192, 512], ['cheights_drop2', 192, 512], ['cheights_dropfloor', 384, 384],
  ['cheights_crate', 256, 256], ['cheights_mason', 1024, 640], ['cheights_plate', 384, 256],
  ['cheights_disc', 768, 768], ['cheights_frieze', 2048, 160], ['cheights_soot', 384, 256], ['cheights_scar', 256, 256],
];

function RNG(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const TAU = Math.PI * 2;
const LEX = () => GLYPHS.lexicon();
const pickG = (r) => { const L = LEX(); return L[Math.floor(r() * L.length)]; };
function wear(g, w, h, r, amount = 1) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * amount * (w * h) / 250000; i++) { g.globalAlpha = 0.2 + 0.6 * r(); g.beginPath(); g.arc(r() * w, r() * h, 0.6 + 2.5 * r() * r(), 0, TAU); g.fill(); }
  g.restore();
}
const ink = (g, c, a = 1) => { g.strokeStyle = g.fillStyle = c; g.globalAlpha = a; g.lineCap = 'round'; g.lineJoin = 'round'; };

// hundreds of counted marks: groups of strokes bound by a crossing glyph, rows of days, occasional circled glyph
function tally(g, w, h, r, dense) {
  let y = 26; const rowH = dense ? 34 : 40;
  while (y < h - 20) {
    let x = 12 + r() * 20;
    ink(g, 'rgb(22,18,14)', 0.75 + r() * 0.2);
    if (r() < 0.12) { g.lineWidth = 2.2; GLYPHS.draw(g, pickG(r), x + 14, y, 26, 0.09); x += 40; }
    while (x < w - 40) {
      const n = 3 + Math.floor(r() * 4), sl = (r() - 0.5) * 0.25;
      g.lineWidth = 1.6 + r() * 1.4;
      for (let k = 0; k < n; k++) { const xx = x + k * 5.2 + r() * 1.2; g.beginPath(); g.moveTo(xx, y - 11 + r() * 2); g.lineTo(xx + sl * 22, y + 11 - r() * 2); g.stroke(); }
      // a binding stroke of the script: an arc over the group
      g.lineWidth = 1.4; g.beginPath(); g.arc(x + n * 2.6, y - 2, n * 3.2, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      if (r() < 0.06) { g.lineWidth = 1.6; g.beginPath(); g.arc(x + n * 2.6, y, 15, 0, TAU); g.stroke(); }
      x += n * 5.2 + 9 + r() * 5;
      if (r() < 0.03) x += 30 + r() * 60;    // a gap: a missed day, or a different hand
    }
    if (r() < 0.25) { ink(g, 'rgb(30,20,14)', 0.8); GLYPHS.numeral(g, 3 + Math.floor(r() * 20), w - 34, y, 3.2); }
    y += rowH + (r() < 0.1 ? 14 : 0);
  }
  // soot smudges from a hand, water run
  g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(r() * w, r() * h, 2, r() * w, r() * h, 40 + r() * 70); gr.addColorStop(0, 'rgba(20,16,12,0.18)'); gr.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  wear(g, w, h, r, 0.8);
}
// white pigeon droppings running down a wall
function drops(g, w, h, r) {
  for (let i = 0; i < 26; i++) {
    const x = w * (0.2 + 0.6 * r()), L = h * (0.2 + 0.8 * r() * r()), wd = 2 + r() * 7;
    const gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(235,232,220,0.85)'); gr.addColorStop(0.7, 'rgba(225,222,205,0.45)'); gr.addColorStop(1, 'rgba(220,215,200,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - wd / 2, 0); let xx = x;
    for (let y = 0; y < L; y += 16) { xx += (r() - 0.5) * 3; g.lineTo(xx - wd / 2 * (1 - y / L), y); }
    for (let y = L; y > 0; y -= 16) g.lineTo(xx + wd / 2 * (1 - y / L) + (r() - 0.5) * 2, y);
    g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(240,238,228,0.9)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(w * r(), 10 + r() * 40, 2 + r() * 6, 2 + r() * 4, r() * 3, 0, TAU); g.fill(); }
}
function dropFloor(g, w, h, r) {
  for (let i = 0; i < 260; i++) {
    const a = r() * TAU, d = Math.pow(r(), 0.7) * w * 0.48, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d, s = 1.5 + r() * r() * 9;
    g.fillStyle = r() < 0.75 ? `rgba(238,236,226,${0.5 + r() * 0.45})` : `rgba(60,55,40,${0.4 + r() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r() * 0.4), r() * 3, 0, TAU); g.fill();
    if (r() < 0.3) { g.beginPath(); g.ellipse(x + s * 0.6, y + s * 0.3, s * 0.35, s * 0.3, 0, 0, TAU); g.fillStyle = 'rgba(40,40,30,0.7)'; g.fill(); }
  }
}
function crateMark(g, w, h, r) {
  ink(g, 'rgb(20,18,16)', 0.85); g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40);
  g.lineWidth = 2; GLYPHS.draw(g, pickG(r), w * 0.35, h * 0.42, 90, 0.11); GLYPHS.numeral(g, 5 + Math.floor(r() * 18), w * 0.6, h * 0.42, 7);
  // stencil arrows: an invented 'this way up' sign: two chevrons and a bar
  g.lineWidth = 9; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(w * 0.3, h * (0.85 - k * 0.09)); g.lineTo(w * 0.5, h * (0.76 - k * 0.09)); g.lineTo(w * 0.7, h * (0.85 - k * 0.09)); g.stroke(); }
  wear(g, w, h, r, 2.2);
}
// the mason's chalk: setting-out of the lattice, arcs struck from a centre, divided circles, measures in the counting script
function mason(g, w, h, r) {
  ink(g, 'rgb(235,232,222)', 0.8); g.lineWidth = 2.2;
  const cx = w * 0.36, cy = h * 0.52, R0 = h * 0.42;
  for (const k of [0.15, 0.43, 0.75, 1]) { g.beginPath(); g.arc(cx, cy, R0 * k, 0, TAU); g.stroke(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.lineWidth = i % 2 ? 1.2 : 2.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R0 * (i % 2 ? 0.43 : 0.15), cy + Math.sin(a) * R0 * (i % 2 ? 0.43 : 0.15)); g.lineTo(cx + Math.cos(a) * R0 * 1.15, cy + Math.sin(a) * R0 * 1.15); g.stroke(); }
  g.lineWidth = 1.2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(10, cy); g.lineTo(w - 10, cy); g.moveTo(cx, 8); g.lineTo(cx, h - 8); g.stroke(); g.setLineDash([]);
  // a section of a ring member with its depth, hatched
  const bx = w * 0.7, by = h * 0.18; g.lineWidth = 2; g.strokeRect(bx, by, w * 0.22, h * 0.14);
  for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(bx + i * w * 0.016, by + h * 0.14); g.lineTo(bx + i * w * 0.016 + h * 0.14, by); g.stroke(); }
  for (let i = 0; i < 4; i++) { GLYPHS.draw(g, pickG(r), bx + 20 + i * 52, by + h * 0.24, 30, 0.1); GLYPHS.numeral(g, 2 + i * 3, bx + 8 + i * 52, by + h * 0.33, 3); }
  // a figure of a sun with the fallen part crossed out — later hand
  ink(g, 'rgb(170,40,30)', 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - R0 * 0.9, cy + R0 * 0.1); g.lineTo(cx - R0 * 0.1, cy + R0 * 0.9); g.moveTo(cx - R0 * 0.1, cy + R0 * 0.1); g.lineTo(cx - R0 * 0.9, cy + R0 * 0.9); g.stroke();
  ink(g, 'rgb(235,232,222)', 0.7); for (let i = 0; i < 6; i++) GLYPHS.numeral(g, 1 + i, w * 0.72, h * 0.55 + i * 34, 4);
  wear(g, w, h, r, 1.6);
}
function plate(g, w, h, r) {
  g.globalAlpha = 1; g.fillStyle = 'rgb(18,32,52)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 18); g.fill();
  ink(g, 'rgb(225,222,210)', 1); g.lineWidth = 4; g.beginPath(); g.roundRect(18, 18, w - 36, h - 36, 12); g.stroke();
  GLYPHS.draw(g, LEX()[7], 90, h / 2 - 8, 110, 0.1); GLYPHS.draw(g, LEX()[19], 190, h / 2 - 8, 70, 0.1);
  // two chevrons: up
  g.lineWidth = 10; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(262, h / 2 + 30 - k * 30); g.lineTo(300, h / 2 - 5 - k * 30); g.lineTo(338, h / 2 + 30 - k * 30); g.stroke(); }
  GLYPHS.numeral(g, 9, 160, h - 50, 6);
  // enamel chips: rust shows
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.6 ? 'rgba(90,45,20,0.95)' : 'rgba(40,25,15,0.9)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 14, 2 + r() * 9, r() * 3, 0, TAU); g.fill(); }
  const gr = g.createLinearGradient(0, h * 0.5, 0, h); gr.addColorStop(0, 'rgba(110,55,20,0)'); gr.addColorStop(1, 'rgba(110,55,20,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
}
// engraved ring for the disc: concentric bands of glyphs with counts, divisions
function disc(g, w, h, r) {
  ink(g, '#fff', 1); const cx = w / 2, cy = h / 2;
  g.lineWidth = 5; for (const k of [0.98, 0.86, 0.62, 0.5, 0.3]) { g.beginPath(); g.arc(cx, cy, w / 2 * k, 0, TAU); g.stroke(); }
  const n = 28; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * w / 2 * 0.86, cy + Math.sin(a) * w / 2 * 0.86); g.lineTo(cx + Math.cos(a) * w / 2 * 0.98, cy + Math.sin(a) * w / 2 * 0.98); g.stroke();
    const am = (i + 0.5) / n * TAU, rr = w / 2 * 0.92; GLYPHS.draw(g, pickG(r), cx + Math.cos(am) * rr, cy + Math.sin(am) * rr, 30, 0.12, am + Math.PI / 2); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, rr = w / 2 * 0.74; GLYPHS.numeral(g, i + 1, cx + Math.cos(a) * rr - 10, cy + Math.sin(a) * rr, 5.5, a + Math.PI / 2); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * w / 2 * 0.4, cy + Math.sin(a) * w / 2 * 0.4, 12, 0, TAU); g.fill(); }
  wear(g, w, h, r, 0.6);
}
function frieze(g, w, h, r) {
  ink(g, '#fff', 1); g.lineWidth = 4; g.strokeRect(6, 8, w - 12, h - 16); g.lineWidth = 2; g.strokeRect(16, 18, w - 32, h - 36);
  let x = 60; while (x < w - 60) { if (r() < 0.12) { g.beginPath(); g.arc(x + 10, h / 2, 34, 0, TAU); g.lineWidth = 3; g.stroke(); GLYPHS.numeral(g, 1 + Math.floor(r() * 12), x - 4, h / 2, 5); x += 100; continue; } GLYPHS.draw(g, pickG(r), x, h / 2, 74, 0.1); x += 82 + r() * 12; }
  wear(g, w, h, r, 1.2);
}
function soot(g, w, h, r) {
  for (let i = 0; i < 18; i++) { const x = w / 2 + (r() - 0.5) * w * 0.3, y = h * (0.35 + r() * 0.6), rad = 30 + r() * 90; const gr = g.createRadialGradient(x, y, 2, x, y, rad); gr.addColorStop(0, 'rgba(12,10,8,0.32)'); gr.addColorStop(1, 'rgba(12,10,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
}
function scar(g, w, h, r) {
  // the pale footprint of a statue that is gone: a cleaner square, broken dowel holes, crack lines
  g.fillStyle = 'rgba(205,200,188,0.55)'; g.fillRect(w * 0.18, h * 0.18, w * 0.64, h * 0.64);
  g.fillStyle = 'rgba(30,24,18,0.85)'; for (const [x, y] of [[0.35, 0.4], [0.62, 0.58]]) { g.beginPath(); g.arc(w * x, h * y, 9, 0, TAU); g.fill(); }
  ink(g, 'rgba(25,20,15,1)', 0.8); g.lineWidth = 2;
  for (let i = 0; i < 7; i++) { let x = w * (0.2 + r() * 0.6), y = h * (0.2 + r() * 0.6); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  wear(g, w, h, r, 2);
}

export function paint(g, name, w, h) {
  const r = RNG(seedOf(name));
  switch (name) {
    case 'cheights_tally': return tally(g, w, h, r, true);
    case 'cheights_tally2': return tally(g, w, h, r, false);
    case 'cheights_drop1': case 'cheights_drop2': return drops(g, w, h, r);
    case 'cheights_dropfloor': return dropFloor(g, w, h, r);
    case 'cheights_crate': return crateMark(g, w, h, r);
    case 'cheights_mason': return mason(g, w, h, r);
    case 'cheights_plate': return plate(g, w, h, r);
    case 'cheights_disc': return disc(g, w, h, r);
    case 'cheights_frieze': return frieze(g, w, h, r);
    case 'cheights_soot': return soot(g, w, h, r);
    case 'cheights_scar': return scar(g, w, h, r);
  }
}
