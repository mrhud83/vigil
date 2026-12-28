// src/materials.js — the surface library: photo-scanned sets (Poly Haven, CC0) packed into two texture arrays.
// A: sRGB albedo matched to the layer's mean colour (world/defs.js) + roughness. N: normal xy, height, cavity.
import { MATS } from '../world/defs.js?v=2';
export const MAT_RELIEF = MATS.map((m) => m.relief || 0);
const _mc = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
const _q = [];
if (_mc) { _mc.port1.onmessage = () => { const f = _q.shift(); if (f) f(); }; _mc.port1.unref?.(); }
const yieldFrame = () => new Promise((r) => { if (_mc) { _q.push(r); _mc.port2.postMessage(0); } else setTimeout(r, 0); });

// ---- photo-scanned layers -------------------------------------------------------------------------------------------
const s2l = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; s2l[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const l2s = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
async function loadPixels(url, size, rot) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const bmp = await createImageBitmap(await res.blob());
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(size / 2, size / 2); g.scale(1, -1); if (rot) g.rotate(Math.PI / 2); g.drawImage(bmp, -size / 2, -size / 2, size, size);   // row 0 = bottom (v = 0)
  bmp.close?.(); return g.getImageData(0, 0, size, size).data;
}
// -> { A: Uint8Array rgba (sRGB albedo matched to the layer's mean colour, roughness), N: Uint8Array (normal xy, height, cavity) }
async function loadPhotoLayer(m, size) {
  const base = new URL('../../tex/' + (size <= 512 ? 's/' : '') + m.photo + '/', import.meta.url).href;   // tex/s holds the 512 px set phones download
  const [D, Nr, ARM, H] = await Promise.all(['diffuse', 'nor_gl', 'arm', 'displacement'].map((f) => loadPixels(base + f + '.jpg', size, m.rot)));
  const px = size * size, A = new Uint8Array(px * 4), N = new Uint8Array(px * 4);
  let mr = 0, mg = 0, mb = 0, h0 = 255, h1 = 0;
  for (let i = 0; i < px; i++) { mr += s2l[D[i * 4]]; mg += s2l[D[i * 4 + 1]]; mb += s2l[D[i * 4 + 2]]; const h = H[i * 4]; if (h < h0) h0 = h; if (h > h1) h1 = h; }
  const k = [m.albedo[0] / (mr / px), m.albedo[1] / (mg / px), m.albedo[2] / (mb / px)].map((v) => Math.min(6, Math.max(0.1, v)));
  // con < 1 pulls each channel towards the layer's mean: the stains of the photograph stay, at the strength this place wants
  const con = m.con ?? 1, mean = [mr / px, mg / px, mb / px];
  const lut = k.map((kk, c) => { const t = new Uint8Array(256); for (let i = 0; i < 256; i++) t[i] = l2s((mean[c] + (s2l[i] - mean[c]) * con) * kk); return t; });
  const hs = 255 / Math.max(8, h1 - h0);
  for (let i = 0; i < px; i++) {
    const o = i * 4;
    A[o] = lut[0][D[o]]; A[o + 1] = lut[1][D[o + 1]]; A[o + 2] = lut[2][D[o + 2]]; A[o + 3] = ARM[o + 1];
    let nx = Nr[o], ny = Nr[o + 1]; if (m.rot) { const t = nx; nx = 255 - ny; ny = t; }
    N[o] = nx; N[o + 1] = ny; N[o + 2] = Math.min(255, (H[o] - h0) * hs); const ao = ARM[o] / 255; N[o + 3] = Math.round(255 * ao * Math.sqrt(ao));
  }
  return { A, N };
}

export async function createMaterialTextures(renderer, THREE, size = 1024, onProgress) {
  const n = MATS.length, px = size * size * 4, A = new Uint8Array(px * n), N = new Uint8Array(px * n);
  const cache = new Map(); let done = 0;
  await Promise.all(MATS.map(async (m, i) => {
    const key = m.photo + '|' + m.albedo.join() + '|' + (m.con ?? 1);
    if (!cache.has(key)) cache.set(key, loadPhotoLayer(m, size).catch((e) => { console.warn('surface ' + m.name + ' unavailable:', e.message); return null; }));
    const L = await cache.get(key);
    if (L) { A.set(L.A, i * px); N.set(L.N, i * px); }
    else for (let k = 0; k < size * size; k++) { const o = i * px + k * 4; A[o] = A[o + 1] = A[o + 2] = 128; A[o + 3] = 200; N[o] = N[o + 1] = 128; N[o + 2] = 128; N[o + 3] = 255; }
    if (onProgress) onProgress(++done / n);
  }));
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());   // 16x costs twice the reads of 8x on the floor at grazing angles for little visible gain
  const mk = (data, srgb) => {
    const t = new THREE.DataArrayTexture(data, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; };
    return t;
  };
  return { albedoRough: mk(A, true), normalHeight: mk(N, false) };
}
