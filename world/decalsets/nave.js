// world/decalsets/nave.js — signs, murals and marks of the nave and its gallery (decal page set "nave").
// items: [name, widthPx, heightPx] on a 4096 px page. paint(g, name, w, h) draws into a w×h region of a 2D canvas (origin top-left, clipped).
// Only the invented script (GLYPHS) is used for writing; numbers are GLYPHS.numeral counts.
import { GLYPHS } from '../../src/atlas.js';

export const items = [
  ...Array.from({ length: 9 }, (_, i) => ['nave_hour' + (i + 1), 448, 384]),   // glazed tile panels: the nine hours (aisle back wall)
  ['nave_mural', 2048, 512],                                                    // mosaic: the procession of the discs (gallery back wall)
  ['nave_plaque1', 384, 192], ['nave_plaque2', 384, 192], ['nave_plaque3', 384, 192], ['nave_plaque4', 384, 192],   // enamel wayfinding plaques
  ['nave_rules1', 320, 512], ['nave_rules2', 320, 512],                         // painted rule tablets
  ['nave_count1', 512, 384],                                                    // enamel hour-counting table
  ['nave_count2', 512, 384],                                                    // squatters' chalk tally
  ['nave_notice1', 256, 340], ['nave_notice2', 256, 340], ['nave_notice3', 256, 340], ['nave_notice4', 256, 340],  // pasted notices
  ['nave_mark1', 384, 256], ['nave_mark2', 384, 256], ['nave_mark3', 384, 256], // squatters' painted marks
  ['nave_hymn', 256, 384],                                                      // choir board with numbered cards
  ['nave_gauge', 128, 512],                                                     // basin water gauge
  ['nave_sheet', 256, 256],                                                     // loose sheet of notation
];

const TAU = Math.PI * 2;
const hashStr = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const LEX = () => GLYPHS.lexicon();
const rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function mkCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  return new OffscreenCanvas(w, h);
}
// blotchy tonal noise: many soft circles
function blotch(g, R, w, h, n, col, aMax, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = R.range(rMin, rMax), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(col[0], col[1], col[2], aMax * R())); gr.addColorStop(1, rgba(col[0], col[1], col[2], 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
// erase irregular chips (paint flaked off): along edges with probability edge, plus scattered
function chips(g, R, w, h, n, sMin, sMax, edge = 0.7) {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < n; i++) {
    let x = R() * w, y = R() * h;
    if (R() < edge) { const s = R.int(0, 3); if (s === 0) y = R() * sMax; else if (s === 1) y = h - R() * sMax; else if (s === 2) x = R() * sMax; else x = w - R() * sMax; }
    const r = R.range(sMin, sMax), k = R.int(5, 9); g.beginPath();
    for (let j = 0; j < k; j++) { const a = j / k * TAU, rr = r * R.range(0.45, 1.1); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }
  g.restore();
}
// enamel chip: black core with rust halo (paint over metal)
function enamelChip(g, R, x, y, r) {
  g.fillStyle = rgba(120, 62, 28, 0.85); g.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; g.lineTo(x + Math.cos(a) * r * R.range(0.7, 1.2), y + Math.sin(a) * r * R.range(0.7, 1.2)); } g.fill();
  g.fillStyle = rgba(25, 20, 18, 0.95); g.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; g.lineTo(x + Math.cos(a) * r * R.range(0.3, 0.6), y + Math.sin(a) * r * R.range(0.3, 0.6)); } g.fill();
}
function rustRun(g, R, x, y, len, wid, a = 0.6) {
  const gr = g.createLinearGradient(x, y, x, y + len);
  gr.addColorStop(0, rgba(110, 52, 20, a)); gr.addColorStop(0.5, rgba(120, 66, 30, a * 0.5)); gr.addColorStop(1, rgba(120, 70, 35, 0));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - wid / 2, y);
  for (let t = 0; t <= 1.001; t += 0.1) g.lineTo(x - wid / 2 * (1 - t * 0.6) + Math.sin(t * 9 + x) * 1.5, y + len * t);
  for (let t = 1; t >= -0.001; t -= 0.1) g.lineTo(x + wid / 2 * (1 - t * 0.6) + Math.sin(t * 7 + y) * 1.5, y + len * t);
  g.fill();
}
function screw(g, x, y, r) { g.fillStyle = rgba(60, 40, 25, 1); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = rgba(150, 120, 70, 1); g.beginPath(); g.arc(x - r * 0.15, y - r * 0.15, r * 0.6, 0, TAU); g.fill(); g.strokeStyle = rgba(40, 30, 20, 1); g.lineWidth = r * 0.25; g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.1); g.lineTo(x + r * 0.4, y - r * 0.2); g.stroke(); }
function glyphRow(g, R, x, y, size, n, col, sw = 0.09, gap = 1.12) {
  const L = LEX(); g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < n; i++) GLYPHS.draw(g, L[R.int(0, L.length - 1)], x + i * size * gap, y, size, sw);
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function paper(g, R, x, y, w, h, rot, tone = [212, 198, 160]) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
  g.fillStyle = rgba(...tone, 1); g.beginPath();
  const pts = []; const k = 22;
  for (let i = 0; i < k; i++) { const t = i / k; pts.push([-w / 2 + w * t, -h / 2 + R.range(-1.5, 1.5)]); }
  for (let i = 0; i < k; i++) { const t = i / k; pts.push([w / 2 + R.range(-1.5, 1.5), -h / 2 + h * t]); }
  for (let i = 0; i < k; i++) { const t = i / k; pts.push([w / 2 - w * t, h / 2 + R.range(-2, 2)]); }
  for (let i = 0; i < k; i++) { const t = i / k; pts.push([-w / 2 + R.range(-1.5, 1.5), h / 2 - h * t]); }
  for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill();
  g.restore();
}

// ---------------------------------------------------------------- painters
function hour(g, w, h, n, R) {
  const T = 32, nx = Math.floor(w / T), ny = Math.floor(h / T), ox = (w - nx * T) / 2, oy = (h - ny * T) / 2;
  // scene painted on a scratch canvas, then quantised per tile (glazed tiles each have one glaze tone + gradient)
  const c = mkCanvas(w, h), s = c.getContext('2d');
  const sky = s.createLinearGradient(0, 0, 0, h);
  const warm = (n - 1) / 8;
  sky.addColorStop(0, rgba(60 + 120 * warm, 92 + 30 * warm, 150 - 90 * warm)); sky.addColorStop(0.62, rgba(210, 170 - 40 * warm, 96 - 30 * warm)); sky.addColorStop(0.63, rgba(150, 110, 70)); sky.addColorStop(1, rgba(96, 70, 48));
  s.fillStyle = sky; s.fillRect(0, 0, w, h);
  // the arc of the day and nine stations
  const cx = w / 2, cy = h * 0.95, rx = w * 0.42, ry = h * 0.72, ang = (k) => Math.PI + (k / 8) * Math.PI * 0.92 + 0.12;
  s.strokeStyle = rgba(250, 238, 200, 0.9); s.lineWidth = 3; s.setLineDash([6, 8]); s.beginPath(); s.ellipse(cx, cy, rx, ry, 0, Math.PI + 0.1, TAU - 0.1); s.stroke(); s.setLineDash([]);
  for (let k = 0; k < 9; k++) { const a = ang(k), x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; s.fillStyle = rgba(250, 238, 200, 0.9); s.beginPath(); s.arc(x, y, 5, 0, TAU); s.fill(); }
  const a = ang(n - 1), dx = cx + Math.cos(a) * rx, dy = cy + Math.sin(a) * ry, dr = 40;
  s.fillStyle = rgba(240, 180, 40); s.beginPath(); s.arc(dx, dy, dr, 0, TAU); s.fill();
  s.strokeStyle = rgba(120, 40, 20); s.lineWidth = 6; s.beginPath(); s.arc(dx, dy, dr, 0, TAU); s.stroke();
  if (n === 9) { s.fillStyle = rgba(30, 25, 30); s.beginPath(); s.arc(dx, dy, dr * 0.55, 0, TAU); s.fill(); }
  else { s.fillStyle = rgba(120, 40, 20); s.beginPath(); s.arc(dx, dy, dr * 0.5, -Math.PI / 2, -Math.PI / 2 + TAU * n / 9); s.lineTo(dx, dy); s.fill(); }
  // count and name of the hour on the ground band
  s.strokeStyle = rgba(250, 236, 200); s.fillStyle = rgba(250, 236, 200);
  GLYPHS.numeral(s, n, w * 0.16, h * 0.81, 9, 0);
  s.lineCap = 'round'; GLYPHS.draw(s, LEX()[(n * 5) % 56], w * 0.78, h * 0.81, 70, 0.1);
  const img = s.getImageData(0, 0, w, h).data;
  // border tiles cobalt, field tiles take the scene colour at their centre
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = ox + i * T, y = oy + j * T, border = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
    const lost = R() < (0.04 + 0.12 * (j / ny) ** 3) && !(i === 0 && j === 0);
    if (lost) continue;
    let col;
    if (border) col = (i + j) % 2 ? [36, 64, 128] : [232, 220, 190];
    else { const p = ((Math.min(h - 1, (y + T / 2) | 0)) * w + Math.min(w - 1, (x + T / 2) | 0)) * 4; col = [img[p], img[p + 1], img[p + 2]]; }
    const jit = R.range(0.9, 1.08);
    const gr = g.createLinearGradient(x, y, x + T, y + T);
    gr.addColorStop(0, rgba(col[0] * jit * 1.06, col[1] * jit * 1.06, col[2] * jit * 1.06)); gr.addColorStop(1, rgba(col[0] * jit * 0.9, col[1] * jit * 0.9, col[2] * jit * 0.9));
    g.fillStyle = gr; g.fillRect(x + 1.5, y + 1.5, T - 3, T - 3);
    if (!border) { // detail from the scene inside the tile (line work)
      g.save(); g.beginPath(); g.rect(x + 1.5, y + 1.5, T - 3, T - 3); g.clip(); g.globalAlpha = 0.85; g.drawImage(c, x, y, T, T, x, y, T, T); g.restore();
    }
  }
  // grout
  g.strokeStyle = rgba(150, 140, 120, 0.8); g.lineWidth = 2;
  for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(ox + i * T, oy); g.lineTo(ox + i * T, oy + ny * T); g.stroke(); }
  for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(ox, oy + j * T); g.lineTo(ox + nx * T, oy + j * T); g.stroke(); }
  // crazing + grime + drips
  g.strokeStyle = rgba(70, 60, 50, 0.35); g.lineWidth = 0.8;
  for (let i = 0; i < 70; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += R.range(-14, 14); y += R.range(-14, 14); g.lineTo(x, y); } g.stroke(); }
  blotch(g, R, w, h, 30, [60, 50, 35], 0.25, 10, 60);
  for (let i = 0; i < 6; i++) rustRun(g, R, R() * w, 0, R.range(80, 260), R.range(6, 16), 0.35);
}

function mural(g, w, h, R) {
  const c = mkCanvas(w, h), s = c.getContext('2d');
  const sky = s.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, rgba(20, 30, 60)); sky.addColorStop(0.45, rgba(60, 60, 90)); sky.addColorStop(0.62, rgba(200, 130, 60)); sky.addColorStop(0.64, rgba(120, 60, 40)); sky.addColorStop(0.82, rgba(70, 40, 30)); sky.addColorStop(0.83, rgba(220, 205, 170)); sky.addColorStop(1, rgba(220, 205, 170));
  s.fillStyle = sky; s.fillRect(0, 0, w, h);
  // rays fanning from the ninth disc
  const k9 = [w * 0.93, h * 0.56];
  for (let i = 0; i < 26; i++) { const a = Math.PI + i / 25 * Math.PI * 0.55; s.strokeStyle = rgba(230, 170, 70, 0.25); s.lineWidth = 10; s.beginPath(); s.moveTo(k9[0], k9[1]); s.lineTo(k9[0] + Math.cos(a) * 1900, k9[1] + Math.sin(a) * 1900); s.stroke(); }
  // nine discs on a descending arc
  for (let i = 0; i < 9; i++) {
    const t = i / 8, x = w * (0.06 + 0.87 * t), y = h * (0.12 + 0.44 * Math.pow(t, 1.5)), r = 30 + 6 * t;
    s.fillStyle = i === 8 ? rgba(250, 190, 60) : rgba(235, 215, 150); s.beginPath(); s.arc(x, y, r, 0, TAU); s.fill();
    s.strokeStyle = rgba(150, 60, 30); s.lineWidth = 7; s.beginPath(); s.arc(x, y, r + 7, 0, TAU); s.stroke();
    if (i === 8) { s.fillStyle = rgba(15, 15, 25); s.beginPath(); s.arc(x, y, r * 0.55, 0, TAU); s.fill(); }
    else { s.fillStyle = rgba(150, 60, 30); s.beginPath(); s.moveTo(x, y); s.arc(x, y, r * 0.6, -Math.PI / 2, -Math.PI / 2 + TAU * (i + 1) / 9); s.fill(); }
  }
  // the procession: robed figures walking toward the ninth disc, each carrying a small disc on a staff
  for (let i = 0; i < 26; i++) {
    const x = 60 + i * 66 + R.range(-8, 8), base = h * 0.81, ht = R.range(120, 150), col = i % 3 === 0 ? [140, 40, 30] : i % 3 === 1 ? [40, 50, 90] : [200, 180, 140];
    s.fillStyle = rgba(...col); s.beginPath(); s.moveTo(x - 16, base); s.lineTo(x - 9, base - ht * 0.82); s.quadraticCurveTo(x + 4, base - ht, x + 12, base - ht * 0.8); s.lineTo(x + 20, base); s.closePath(); s.fill();
    s.fillStyle = rgba(225, 200, 160); s.beginPath(); s.arc(x + 4, base - ht - 8, 11, 0, TAU); s.fill();
    s.strokeStyle = rgba(60, 40, 30); s.lineWidth = 5; s.beginPath(); s.moveTo(x + 22, base - 10); s.lineTo(x + 28, base - ht - 30); s.stroke();
    s.fillStyle = rgba(240, 190, 60); s.beginPath(); s.arc(x + 28, base - ht - 40, 10, 0, TAU); s.fill();
  }
  // frieze of script along the bottom band
  s.strokeStyle = rgba(30, 25, 25); s.fillStyle = rgba(30, 25, 25); s.lineCap = 'round';
  const L = LEX(); for (let i = 0; i < 30; i++) GLYPHS.draw(s, L[(i * 7 + 3) % 56], 40 + i * 68, h * 0.915, 56, 0.11);
  const img = s.getImageData(0, 0, w, h).data;
  // tesserae: jittered 9 px cells laid in courses, grout between; missing patches
  g.fillStyle = rgba(120, 110, 95, 0.95); g.fillRect(0, 0, w, h);
  const T = 9; const holes = []; for (let i = 0; i < 16; i++) holes.push([R() * w, R() * h, R.range(20, 90)]);
  for (let y = 0; y < h; y += T) {
    const off = ((y / T) % 2) * T * 0.5;
    for (let x = -off; x < w; x += T) {
      const cx = x + T / 2 + R.range(-1, 1), cy = y + T / 2 + R.range(-1, 1);
      let gone = false; for (const [hx, hy, hr] of holes) if ((cx - hx) ** 2 + ((cy - hy) * 1.3) ** 2 < hr * hr * R.range(0.6, 1.2)) gone = true;
      const p = ((Math.max(0, Math.min(h - 1, cy | 0))) * w + Math.max(0, Math.min(w - 1, cx | 0))) * 4;
      if (gone) { g.fillStyle = rgba(140, 130, 112, 1); g.fillRect(x + 0.5, y + 0.5, T - 1, T - 1); continue; }
      const j = R.range(0.86, 1.12);
      g.fillStyle = rgba(img[p] * j, img[p + 1] * j, img[p + 2] * j); g.fillRect(x + 1 + R.range(-0.5, 0.5), y + 1 + R.range(-0.5, 0.5), T - 2.2, T - 2.2);
    }
  }
  blotch(g, R, w, h, 60, [70, 60, 40], 0.3, 20, 120);
  blotch(g, R, w, h * 0.3, 14, [255, 255, 250], 0.18, 30, 90);                  // efflorescence near the top
  for (let i = 0; i < 12; i++) rustRun(g, R, R() * w, 0, R.range(150, 480), R.range(10, 26), 0.3);
  chips(g, R, w, h, 26, 14, 60, 0.6);
}

const ENAMEL = { 1: [26, 50, 96], 2: [26, 50, 96], 3: [26, 50, 96], 4: [140, 30, 22] };
function plaque(g, w, h, k, R) {
  const m = 10, col = ENAMEL[k];
  g.fillStyle = rgba(...col); roundRect(g, m, m, w - 2 * m, h - 2 * m - 26, 18); g.fill();
  g.strokeStyle = rgba(236, 232, 218); g.lineWidth = 6; roundRect(g, m + 12, m + 12, w - 2 * m - 24, h - 2 * m - 50, 10); g.stroke();
  g.fillStyle = rgba(236, 232, 218); g.strokeStyle = rgba(236, 232, 218); g.lineCap = 'round'; g.lineJoin = 'round';
  const L = LEX(), cy = (h - 26) / 2;
  if (k === 1) { // the great portal: disc + count + two words
    g.beginPath(); g.arc(70, cy, 34, 0, TAU); g.lineWidth = 7; g.stroke(); g.beginPath(); g.arc(70, cy, 13, 0, TAU); g.fill();
    for (let i = 0; i < 4; i++) GLYPHS.draw(g, L[(i * 11 + 4) % 56], 140 + i * 54, cy - 14, 48, 0.1);
    GLYPHS.numeral(g, 9, 140, cy + 34, 5, 0);
  } else if (k === 2) { // ground door: chevrons pointing out + word
    for (let i = 0; i < 3; i++) { g.lineWidth = 9; g.beginPath(); g.moveTo(84 - i * 26, cy - 30); g.lineTo(54 - i * 26 + 30, cy); g.lineTo(84 - i * 26, cy + 30); g.stroke(); }
    for (let i = 0; i < 3; i++) GLYPHS.draw(g, L[(i * 13 + 9) % 56], 170 + i * 58, cy, 52, 0.1);
  } else if (k === 3) { // gallery door: stepped line (stair) + upward chevron + word
    g.lineWidth = 8; g.beginPath(); g.moveTo(30, cy + 36); for (let i = 0; i < 4; i++) { g.lineTo(30 + i * 22 + 22, cy + 36 - i * 18); g.lineTo(30 + i * 22 + 22, cy + 36 - (i + 1) * 18); } g.stroke();
    g.beginPath(); g.moveTo(120, cy - 6); g.lineTo(140, cy - 32); g.lineTo(160, cy - 6); g.stroke();
    for (let i = 0; i < 3; i++) GLYPHS.draw(g, L[(i * 17 + 2) % 56], 205 + i * 56, cy, 50, 0.1);
  } else { // red prohibition plaque: barred disc + word
    g.lineWidth = 9; g.beginPath(); g.arc(70, cy, 36, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(45, cy + 25); g.lineTo(95, cy - 25); g.stroke();
    for (let i = 0; i < 4; i++) GLYPHS.draw(g, L[(i * 5 + 21) % 56], 140 + i * 54, cy, 48, 0.1);
  }
  // fixings, chips, rust runs off the bottom
  for (const sx of [m + 8, w - m - 8]) { screw(g, sx, cy, 6); rustRun(g, R, sx, cy + 6, R.range(40, 100), 9, 0.7); }
  for (let i = 0; i < 9; i++) { const e = R() < 0.7; enamelChip(g, R, e ? (R() < 0.5 ? m + R() * 20 : w - m - R() * 20) : m + R() * (w - 2 * m), e ? m + R() * (h - 2 * m - 26) : m + R() * (h - 2 * m - 26), R.range(3, 11)); }
  blotch(g, R, w, h - 26, 10, [255, 255, 240], 0.12, 20, 60);
}

function rules(g, w, h, k, R) {
  g.fillStyle = rgba(214, 200, 168); g.fillRect(6, 6, w - 12, h - 12);
  g.fillStyle = k === 1 ? rgba(150, 40, 28) : rgba(30, 60, 90); g.fillRect(6, 6, w - 12, 76);
  g.strokeStyle = rgba(236, 226, 200); g.fillStyle = rgba(236, 226, 200); g.lineCap = 'round';
  const L = LEX(); for (let i = 0; i < 4; i++) GLYPHS.draw(g, L[(i * 9 + k * 13) % 56], 52 + i * 70, 44, 54, 0.11);
  g.strokeStyle = rgba(50, 40, 34); g.fillStyle = rgba(50, 40, 34);
  for (let r = 0; r < 7; r++) {
    const y = 112 + r * 52;
    GLYPHS.numeral(g, r + 1, 22, y, 3.5, 0);
    glyphRow(g, R, 92 + 13, y, 26, R.int(5, 7), rgba(50, 40, 34), 0.12, 1.25);
  }
  g.strokeStyle = rgba(150, 40, 28, 0.85); g.lineWidth = 4; g.beginPath(); g.arc(w - 64, h - 56, 34, 0, TAU); g.stroke(); g.beginPath(); g.arc(w - 64, h - 56, 22, 0, TAU); g.stroke();
  g.fillStyle = rgba(150, 40, 28, 0.85); GLYPHS.draw(g, L[33], w - 64, h - 56, 28, 0.12);
  blotch(g, R, w, h, 40, [90, 70, 40], 0.3, 8, 50);
  blotch(g, R, w, h, 14, [30, 50, 20], 0.25, 6, 26);       // mould spots
  chips(g, R, w, h, 40, 6, 26, 0.55);
}

function countTable(g, w, h, R) {
  g.fillStyle = rgba(226, 220, 200); roundRect(g, 6, 6, w - 12, h - 12, 12); g.fill();
  g.strokeStyle = rgba(30, 30, 40); g.lineWidth = 3; roundRect(g, 16, 16, w - 32, h - 32, 6); g.stroke();
  const cols = 9, rows = 6, x0 = 60, y0 = 70, cw = (w - x0 - 24) / cols, rh = (h - y0 - 24) / rows, L = LEX();
  g.lineWidth = 1.5;
  for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(x0 + i * cw, 24); g.lineTo(x0 + i * cw, h - 24); g.stroke(); }
  for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(24, y0 + j * rh); g.lineTo(w - 24, y0 + j * rh); g.stroke(); }
  g.fillStyle = rgba(30, 30, 40); g.lineCap = 'round';
  for (let i = 0; i < cols; i++) { const cx = x0 + (i + 0.5) * cw; g.beginPath(); g.arc(cx, 46, 13, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(cx, 46); g.arc(cx, 46, 13, -Math.PI / 2, -Math.PI / 2 + TAU * (i + 1) / 9); g.fill(); }
  for (let j = 0; j < rows; j++) {
    GLYPHS.draw(g, L[(j * 7 + 1) % 56], 40, y0 + (j + 0.5) * rh, 30, 0.12);
    for (let i = 0; i < cols; i++) { const n = (i * 3 + j * 5 + 2) % 13 + 1; g.strokeStyle = rgba(30, 30, 40); GLYPHS.numeral(g, n, x0 + i * cw + 6, y0 + (j + 0.5) * rh, 2.2, 0); }
  }
  for (const [x, y] of [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]]) { screw(g, x, y, 5); rustRun(g, R, x, y + 5, R.range(30, 90), 7, 0.6); }
  for (let i = 0; i < 16; i++) enamelChip(g, R, R() * w, R() < 0.6 ? (R() < 0.5 ? R() * 30 : h - R() * 30) : R() * h, R.range(3, 9));
  blotch(g, R, w, h, 18, [80, 60, 30], 0.25, 20, 80);
}

function chalk(g, w, h, R) {
  g.strokeStyle = rgba(240, 236, 225, 0.8); g.lineCap = 'round';
  // tally groups of days, crossed in fives, rows that get messier
  let x = 20, y = 40;
  for (let d = 0; d < 112; d++) {
    const k = d % 5; g.lineWidth = R.range(2.5, 4.5);
    if (k < 4) { g.beginPath(); g.moveTo(x + k * 9 + R.range(-1, 1), y - 18 + R.range(-2, 2)); g.lineTo(x + k * 9 + R.range(-3, 3), y + 18 + R.range(-2, 2)); g.stroke(); }
    else { g.beginPath(); g.moveTo(x - 4, y + 14); g.lineTo(x + 34, y - 14); g.stroke(); x += 52; if (x > w - 60) { x = 20 + R.range(0, 10); y += 56; } }
  }
  // a disc with a notch per completed row (a month?) and a hand-drawn arc
  g.lineWidth = 4; g.beginPath(); g.arc(w - 70, h - 70, 40, 0, TAU); g.stroke();
  for (let i = 0; i < 5; i++) { const a = i / 9 * TAU - Math.PI / 2; g.beginPath(); g.moveTo(w - 70 + Math.cos(a) * 40, h - 70 + Math.sin(a) * 40); g.lineTo(w - 70 + Math.cos(a) * 54, h - 70 + Math.sin(a) * 54); g.stroke(); }
  // smudges (wiped chalk)
  blotch(g, R, w, h, 26, [240, 236, 225], 0.12, 20, 70);
}

function notice(g, w, h, k, R) {
  const tones = [[214, 200, 160], [200, 196, 176], [226, 214, 176], [190, 170, 130]];
  // older layer underneath, torn away
  paper(g, R, 10, 18, w - 30, h - 40, R.range(-0.05, 0.05), tones[(k + 2) % 4]);
  g.strokeStyle = rgba(60, 50, 40, 0.5); glyphRow(g, R, 40, 60, 22, 7, rgba(60, 50, 40, 0.5), 0.12, 1.2);
  // the newer notice
  const rot = R.range(-0.06, 0.06);
  g.save(); g.translate(w / 2, h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
  paper(g, R, 24, 34, w - 50, h - 64, 0, tones[k % 4]);
  g.fillStyle = k % 2 ? rgba(150, 40, 28) : rgba(30, 30, 40);
  g.fillRect(36, 46, w - 74, 34);
  g.strokeStyle = rgba(236, 226, 200); g.fillStyle = rgba(236, 226, 200); g.lineCap = 'round';
  const L = LEX(); for (let i = 0; i < 4; i++) GLYPHS.draw(g, L[(i * 3 + k * 19) % 56], 56 + i * 44, 63, 26, 0.12);
  // body text and a diagram
  for (let r = 0; r < 8; r++) glyphRow(g, R, 46, 102 + r * 22, 15, R.int(6, 10), rgba(40, 34, 30, 0.9), 0.13, 1.2);
  g.strokeStyle = rgba(40, 34, 30); g.lineWidth = 2;
  const cx = w * 0.5, cy = h - 72; g.beginPath(); g.arc(cx, cy, 24, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(cx, cy, 46, 16, 0.3, 0, TAU); g.stroke();
  g.fillStyle = rgba(40, 34, 30); g.beginPath(); g.arc(cx + 42, cy + 10, 5, 0, TAU); g.fill();
  // stamp
  g.strokeStyle = rgba(150, 40, 28, 0.7); g.lineWidth = 3; g.beginPath(); g.arc(w - 66, h - 64, 20, 0, TAU); g.stroke(); GLYPHS.draw(g, L[(k * 7) % 56], w - 66, h - 64, 22, 0.12);
  g.restore();
  // water stain tide marks, tears
  blotch(g, R, w, h, 14, [120, 90, 50], 0.35, 20, 70);
  g.strokeStyle = rgba(120, 90, 50, 0.5); g.lineWidth = 2; g.beginPath(); g.ellipse(w * 0.3, h * 0.7, 60, 40, 0.2, 0, TAU); g.stroke();
  chips(g, R, w, h, 18, 10, 40, 0.85);
  // pasted edge glue drips
  for (let i = 0; i < 3; i++) rustRun(g, R, R.range(40, w - 40), 30, R.range(20, 60), 6, 0.2);
}

function mark(g, w, h, k, R) {
  const drip = (x, y, col) => { const l = R.range(8, 60); g.fillStyle = col; g.fillRect(x - 1.5, y, 3, l); g.beginPath(); g.arc(x, y + l, 2.6, 0, TAU); g.fill(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 1) { // the disc with rays, rust red house paint
    const col = rgba(150, 45, 25, 0.9); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 14;
    g.beginPath(); g.arc(w * 0.5, h * 0.48, 62, 0, TAU); g.stroke();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.lineWidth = 9; g.beginPath(); g.moveTo(w * 0.5 + Math.cos(a) * 84, h * 0.48 + Math.sin(a) * 84); g.lineTo(w * 0.5 + Math.cos(a) * (110 + R() * 14), h * 0.48 + Math.sin(a) * (110 + R() * 14)); g.stroke(); }
    g.beginPath(); g.arc(w * 0.5, h * 0.48, 22, 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) drip(w * 0.5 + R.range(-70, 70), h * 0.48 + R.range(30, 70), col);
  } else if (k === 2) { // hand print + count of heads, black soot
    const col = rgba(20, 18, 16, 0.85); g.fillStyle = col; g.strokeStyle = col;
    const hx = 90, hy = 150; g.beginPath(); g.ellipse(hx, hy, 34, 40, 0, 0, TAU); g.fill();
    for (let f = 0; f < 4; f++) { g.lineWidth = 16; g.beginPath(); g.moveTo(hx - 24 + f * 16, hy - 30); g.lineTo(hx - 30 + f * 18, hy - 86 - (f === 1 || f === 2 ? 14 : 0)); g.stroke(); }
    g.lineWidth = 15; g.beginPath(); g.moveTo(hx + 30, hy); g.lineTo(hx + 70, hy - 30); g.stroke();
    g.lineWidth = 8; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(190 + i * 24, 70 + R.range(-4, 4)); g.lineTo(186 + i * 24, 140); g.stroke(); g.beginPath(); g.arc(190 + i * 24, 56, 9, 0, TAU); g.fill(); }
    GLYPHS.draw(g, LEX()[40], 260, 200, 60, 0.12);
  } else { // white brushed words + arrow toward water
    const col = rgba(235, 232, 220, 0.85); g.strokeStyle = col; g.fillStyle = col;
    const L = LEX(); for (let i = 0; i < 4; i++) GLYPHS.draw(g, L[(i * 23 + 6) % 56], 60 + i * 80, 90, 74, 0.14);
    g.lineWidth = 12; g.beginPath(); g.moveTo(60, 190); g.lineTo(300, 190); g.stroke(); g.beginPath(); g.moveTo(270, 160); g.lineTo(318, 190); g.lineTo(270, 220); g.stroke();
    for (let i = 0; i < 9; i++) drip(R.range(40, 340), R.range(110, 200), col);
  }
  chips(g, R, w, h, 20, 3, 10, 0.1);
}

function hymn(g, w, h, R) {
  g.fillStyle = rgba(70, 44, 26); roundRect(g, 4, 4, w - 8, h - 8, 8); g.fill();
  g.fillStyle = rgba(46, 28, 16); g.fillRect(20, 20, w - 40, h - 40);
  for (let i = 0; i < 30; i++) { g.strokeStyle = rgba(90, 60, 36, 0.4); g.lineWidth = 1; const y = R() * h; g.beginPath(); g.moveTo(4, y); g.lineTo(w - 4, y + R.range(-4, 4)); g.stroke(); }
  const L = LEX();
  for (let r = 0; r < 5; r++) {
    const y = 34 + r * 66; if (r === 3) { g.fillStyle = rgba(30, 18, 10); g.fillRect(30, y, w - 60, 52); continue; }   // a card missing
    g.fillStyle = rgba(226, 218, 196); g.fillRect(30 + R.range(-2, 2), y, w - 60, 52);
    g.strokeStyle = rgba(30, 26, 24); g.fillStyle = rgba(30, 26, 24); g.lineCap = 'round';
    GLYPHS.numeral(g, R.int(1, 12), 44, y + 26, 2.6, 0); GLYPHS.draw(g, L[(r * 13 + 5) % 56], w - 66, y + 26, 34, 0.12);
  }
  chips(g, R, w, h, 12, 4, 12, 0.9);
}

function gauge(g, w, h, R) {
  g.fillStyle = rgba(232, 228, 214); g.fillRect(14, 8, w - 28, h - 16);
  g.fillStyle = rgba(140, 34, 24); g.fillRect(14, 8, w - 28, 60);
  g.strokeStyle = rgba(20, 22, 30); g.fillStyle = rgba(20, 22, 30); g.lineCap = 'butt';
  for (let i = 0; i < 28; i++) { const y = 76 + i * 15; g.lineWidth = i % 4 === 0 ? 4 : 2; g.beginPath(); g.moveTo(14, y); g.lineTo(14 + (i % 4 === 0 ? 52 : 28), y); g.stroke(); if (i % 4 === 0) GLYPHS.numeral(g, 7 - i / 4, 76, y + 2, 2.2, 0); }
  for (let i = 0; i < 10; i++) enamelChip(g, R, R.range(14, w - 14), R.range(8, h - 8), R.range(3, 8));
  // tide band of scum where the water sat for years
  const gr = g.createLinearGradient(0, h * 0.62, 0, h); gr.addColorStop(0, rgba(60, 70, 40, 0)); gr.addColorStop(0.2, rgba(60, 70, 40, 0.7)); gr.addColorStop(1, rgba(40, 45, 30, 0.8));
  g.fillStyle = gr; g.fillRect(14, h * 0.62, w - 28, h * 0.38);
}

function sheet(g, w, h, R) {
  paper(g, R, 8, 8, w - 16, h - 16, R.range(-0.02, 0.02), [222, 212, 184]);
  g.strokeStyle = rgba(60, 50, 44, 0.8); g.fillStyle = rgba(60, 50, 44, 0.8); g.lineWidth = 1;
  for (let s = 0; s < 5; s++) {
    const y0 = 34 + s * 42;
    for (let l = 0; l < 3; l++) { g.beginPath(); g.moveTo(22, y0 + l * 7); g.lineTo(w - 22, y0 + l * 7); g.stroke(); }
    for (let i = 0; i < 12; i++) { const x = 30 + i * 17, y = y0 + R.int(-1, 3) * 7 * 0.5; if (R() < 0.75) { g.beginPath(); g.arc(x, y, 3.2, 0, TAU); R() < 0.5 ? g.fill() : g.stroke(); } }
    glyphRow(g, R, 30, y0 + 27, 9, 10, rgba(60, 50, 44, 0.7), 0.13, 1.8);
  }
  g.strokeStyle = rgba(150, 130, 100, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2 + 3, h - 8); g.stroke();   // fold
  blotch(g, R, w, h, 8, [130, 100, 60], 0.3, 15, 50);
  chips(g, R, w, h, 6, 6, 18, 0.95);
}

export function paint(g, name, w, h) {
  const R = GLYPHS.RNG(hashStr(name));
  let m;
  if ((m = /^nave_hour(\d)$/.exec(name))) return hour(g, w, h, +m[1], R);
  if (name === 'nave_mural') return mural(g, w, h, R);
  if ((m = /^nave_plaque(\d)$/.exec(name))) return plaque(g, w, h, +m[1], R);
  if ((m = /^nave_rules(\d)$/.exec(name))) return rules(g, w, h, +m[1], R);
  if (name === 'nave_count1') return countTable(g, w, h, R);
  if (name === 'nave_count2') return chalk(g, w, h, R);
  if ((m = /^nave_notice(\d)$/.exec(name))) return notice(g, w, h, +m[1], R);
  if ((m = /^nave_mark(\d)$/.exec(name))) return mark(g, w, h, +m[1], R);
  if (name === 'nave_hymn') return hymn(g, w, h, R);
  if (name === 'nave_gauge') return gauge(g, w, h, R);
  if (name === 'nave_sheet') return sheet(g, w, h, R);
}
