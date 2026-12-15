// Bakes the facade kit: for every piece in world/bays.js a displaced mesh at three levels of detail and a 1 cm/texel
// atlas (normal+height, AO+solid+ornament+curvature). Usage: node tools/build-pieces.mjs [baysModule] [--half]
import fs from 'fs'; import sharp from 'sharp'; import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const modPath = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '../world/bays.js';
const { BAYS, bayHeight, bayMask } = await import(modPath);
const PX = 100;                                   // texels per metre
const AW = 4096, AH = 2048, PAD = 6;
const names = Object.keys(BAYS).sort((a, b) => BAYS[b].h - BAYS[a].h || BAYS[b].w - BAYS[a].w);
// ---- shelf pack ----
let cx = PAD, cy = PAD, rowH = 0; const rects = {};
for (const n of names) { const w = Math.round(BAYS[n].w * PX), h = Math.round(BAYS[n].h * PX);
  if (cx + w + PAD > AW) { cx = PAD; cy += rowH + PAD * 2; rowH = 0; }
  if (cy + h + PAD > AH) throw new Error('atlas full at ' + n);
  rects[n] = { x: cx, y: cy, w, h }; cx += w + PAD * 2; rowH = Math.max(rowH, h); }
const N = Buffer.alloc(AW * AH * 4), M = Buffer.alloc(AW * AH * 4);
for (let i = 0; i < AW * AH; i++) { N[i * 4] = 128; N[i * 4 + 1] = 128; N[i * 4 + 2] = 255; N[i * 4 + 3] = 170; M[i * 4] = 255; M[i * 4 + 1] = 255; M[i * 4 + 3] = 128; }
const HMIN = -1.2, HMAX = 0.7;
const verts = [], inds = []; let vOff = 0, iOff = 0; const index = {};
const t0 = Date.now();
for (const n of names) {
  const B = BAYS[n], r = rects[n], W = r.w + 2 * PAD, H = r.h + 2 * PAD;
  // height field with padding (wrapped in x so bilinear filtering tiles; clamped in y)
  const hf = new Float32Array(W * H), solid = new Uint8Array(W * H), mk = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let x = (i - PAD + 0.5) / PX, y = (j - PAD + 0.5) / PX; x = ((x % B.w) + B.w) % B.w; y = Math.min(B.h, Math.max(0, y));
    const h = bayHeight(n, x, y); const k = j * W + i;
    if (h !== h) { hf[k] = NaN; solid[k] = 0; } else { hf[k] = Math.max(HMIN, Math.min(HMAX, h)); solid[k] = h > -0.995 ? 1 : 0; mk[k] = bayMask(n, x, y) || 0; } }
  // dilate valid heights into NaN so geometry under the cut-out edge is flush
  let nan = 0; for (let k = 0; k < W * H; k++) if (hf[k] !== hf[k]) nan++;
  for (let pass = 0; pass < 40 && nan > 0; pass++) { const src = hf.slice(); nan = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (src[k] === src[k]) continue; let s = 0, c = 0;
      if (i > 0 && src[k - 1] === src[k - 1]) { s += src[k - 1]; c++; } if (i < W - 1 && src[k + 1] === src[k + 1]) { s += src[k + 1]; c++; }
      if (j > 0 && src[k - W] === src[k - W]) { s += src[k - W]; c++; } if (j < H - 1 && src[k + W] === src[k + W]) { s += src[k + W]; c++; }
      if (c) hf[k] = s / c; else nan++; } }
  for (let k = 0; k < W * H; k++) if (hf[k] !== hf[k]) hf[k] = 0;
  const at = (i, j) => hf[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
  // ambient occlusion of the height field: 8 azimuths, horizon marched out to 0.6 m
  const ao = new Float32Array(W * H); const dirs = []; for (let a = 0; a < 8; a++) dirs.push([Math.cos(a * Math.PI / 4 + 0.2), Math.sin(a * Math.PI / 4 + 0.2)]);
  const steps = [1, 2, 3, 5, 8, 12, 18, 27, 40, 60];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const h0 = hf[j * W + i]; let occ = 0;
    for (const [dx, dy] of dirs) { let mx = 0; for (const s of steps) { const hh = at(Math.round(i + dx * s), Math.round(j + dy * s)); const tn = (hh - h0) * PX / s; if (tn > mx) mx = tn; } occ += mx / Math.sqrt(1 + mx * mx); }
    ao[j * W + i] = 1 - occ / 8; }
  // curvature (convex edges > 0.5) from a small blur difference
  const blur = (src, rad) => { const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += src[j * W + Math.min(W - 1, Math.max(0, i + k))]; tmp[j * W + i] = s / (2 * rad + 1); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += tmp[Math.min(H - 1, Math.max(0, j + k)) * W + i]; out[j * W + i] = s / (2 * rad + 1); } return out; };
  const b3 = blur(hf, 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, ax = r.x - PAD + i, ay = AH - 1 - (r.y - PAD + j); if (ax < 0 || ay < 0 || ax >= AW || ay >= AH) continue; const o = (ay * AW + ax) * 4;
    let gx = (at(i + 1, j) - at(i - 1, j)) * PX / 2, gy = (at(i, j + 1) - at(i, j - 1)) * PX / 2; const gl = Math.hypot(gx, gy), lim = 5; if (gl > lim) { gx *= lim / gl; gy *= lim / gl; }
    const il = 1 / Math.sqrt(gx * gx + gy * gy + 1);
    N[o] = Math.round((-gx * il * 0.5 + 0.5) * 255); N[o + 1] = Math.round((-gy * il * 0.5 + 0.5) * 255); N[o + 2] = Math.round((il * 0.5 + 0.5) * 255); N[o + 3] = Math.round((hf[k] - HMIN) / (HMAX - HMIN) * 255);
    M[o] = Math.round(Math.min(1, Math.max(0, ao[k])) * 255); M[o + 1] = solid[k] ? 255 : 0; M[o + 2] = Math.round(Math.min(1, Math.max(0, mk[k])) * 255);
    M[o + 3] = Math.round(Math.min(1, Math.max(0, 0.5 + (hf[k] - b3[k]) * 22)) * 255); }
  // ---- meshes ----
  const lods = [];
  for (const [pitch, err] of [[0.05, 0.004], [0.2, 0.02], [1e9, 0]]) {
    const nx = pitch > 100 ? 1 : Math.round(B.w / pitch), ny = pitch > 100 ? 1 : Math.round(B.h / pitch);
    const pos = new Float32Array((nx + 1) * (ny + 1) * 3);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i / nx * B.w, y = j / ny * B.h, k = (j * (nx + 1) + i) * 3;
      const fi = Math.min(W - 1, Math.round(x * PX - 0.5) + PAD), fj = Math.min(H - 1, Math.round(y * PX - 0.5) + PAD);
      let z = pitch > 100 ? 0 : Math.max(-1.0, hf[fj * W + fi]);
      if (pitch <= 100 && (i === 0 || i === nx)) z = Math.max(-1.0, (hf[fj * W + PAD] + hf[fj * W + PAD + r.w - 1]) / 2);       // identical on both tiling edges
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; }
    let idx = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      // skip cells that are entirely hole/void
      let any = pitch > 100; if (!any) { const i0 = Math.round(i / nx * r.w) + PAD, i1 = Math.round((i + 1) / nx * r.w) + PAD, j0 = Math.round(j / ny * r.h) + PAD, j1 = Math.round((j + 1) / ny * r.h) + PAD;
        for (let b = j0 - 1; b <= j1 && !any; b++) for (let a = i0 - 1; a <= i1; a++) if (solid[Math.min(H - 1, Math.max(0, b)) * W + Math.min(W - 1, Math.max(0, a))]) { any = true; break; } }
      if (!any) continue; const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      const za = pos[a * 3 + 2] + pos[d * 3 + 2], zb = pos[b * 3 + 2] + pos[c * 3 + 2];           // split along the flatter diagonal
      if (Math.abs(pos[a * 3 + 2] - pos[d * 3 + 2]) <= Math.abs(pos[b * 3 + 2] - pos[c * 3 + 2])) idx.push(a, b, d, a, d, c); else idx.push(a, b, c, b, d, c); }
    idx = Uint32Array.from(idx);
    if (pitch < 100 && idx.length) { const [ni] = MeshoptSimplifier.simplify(idx, pos, 3, Math.floor(idx.length * 0.12 / 3) * 3, err / Math.max(B.w, B.h), ['LockBorder']); idx = ni; }
    const remap = new Int32Array(pos.length / 3).fill(-1); let nv = 0; const out = [];
    for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (remap[v] < 0) { remap[v] = nv++; out.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } idx[i] = remap[v]; }
    if (nv > 65535) throw new Error('too many vertices in ' + n);
    verts.push(Float32Array.from(out)); inds.push(Uint16Array.from(idx)); lods.push({ v: vOff, nv, i: iOff, ni: idx.length }); vOff += nv; iOff += idx.length; }
  index[n] = { w: B.w, h: B.h, kind: B.kind, tags: B.tags || [], rect: [r.x / AW, r.y / AH, r.w / AW, r.h / AH], lods };
  console.log(n.padEnd(22), 'tris', lods.map(l => l.ni / 3).join('/'), ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
fs.mkdirSync('assets/world', { recursive: true });
const vb = Buffer.concat(verts.map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))), ib = Buffer.concat(inds.map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
fs.writeFileSync('assets/world/pieces.bin', Buffer.concat([vb, ib]));
fs.writeFileSync('assets/world/pieces.json', JSON.stringify({ verts: vOff, indices: iOff, hmin: HMIN, hmax: HMAX, px: PX, pieces: index }));
await sharp(N, { raw: { width: AW, height: AH, channels: 4 } }).webp({ quality: 92, alphaQuality: 90 }).toFile('assets/world/atlas_n.webp');
await sharp(M, { raw: { width: AW, height: AH, channels: 4 } }).webp({ quality: 90, alphaQuality: 90 }).toFile('assets/world/atlas_m.webp');
await sharp(N, { raw: { width: AW, height: AH, channels: 4 } }).resize(AW / 2, AH / 2).webp({ quality: 90 }).toFile('assets/world/atlas_n_s.webp');
await sharp(M, { raw: { width: AW, height: AH, channels: 4 } }).resize(AW / 2, AH / 2).webp({ quality: 88 }).toFile('assets/world/atlas_m_s.webp');
console.log('pieces', names.length, 'verts', vOff, 'tris', iOff / 3, 'bin', ((vb.length + ib.length) / 1e6).toFixed(2), 'MB');
