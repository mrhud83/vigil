// tools/img.mjs — image helpers for the model pipeline (Node + macOS `sips`, no other deps).
//   readImage(file | {bytes,mime}, size?) -> { w, h, data: Uint8Array RGBA }   (decoded by sips to BMP, parsed here)
//   writePNG(file, w, h, data, channels = 4)   — own encoder (zlib)
//   writeJPG(file, w, h, rgba, quality = 86)    — PNG here, then sips converts it
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vigil-img-'));
let seq = 0;
const tmp = (ext) => path.join(TMP, `t${process.pid}_${seq++}.${ext}`);

export function readImage(src, size = 0) {
  let file = src;
  if (typeof src !== 'string') { file = tmp(/png/.test(src.mime || '') ? 'png' : 'jpg'); fs.writeFileSync(file, src.bytes); }
  else if (src.file) file = src.file;
  const out = tmp('bmp'), args = ['-s', 'format', 'bmp'];
  if (size) args.push('-z', String(size), String(size));
  execFileSync('sips', [...args, file, '--out', out], { stdio: 'ignore' });
  const img = parseBMP(fs.readFileSync(out)); fs.unlinkSync(out); if (file !== src && typeof src !== 'string') fs.unlinkSync(file);
  return img;
}

function parseBMP(b) {
  if (b.toString('latin1', 0, 2) !== 'BM') throw new Error('not a BMP');
  const off = b.readUInt32LE(10), hs = b.readUInt32LE(14), w = b.readInt32LE(18), h0 = b.readInt32LE(22), bpp = b.readUInt16LE(28), comp = b.readUInt32LE(30);
  const h = Math.abs(h0), flip = h0 > 0, data = new Uint8Array(w * h * 4);
  let masks = null;
  if (comp === 3 || comp === 6) masks = [b.readUInt32LE(54), b.readUInt32LE(58), b.readUInt32LE(62), hs >= 56 || comp === 6 ? b.readUInt32LE(66) : 0];
  const stride = Math.ceil(w * bpp / 32) * 4;
  const sh = (m) => { if (!m) return [0, 0]; let s = 0; while (!((m >>> s) & 1)) s++; let n = 0; while ((m >>> (s + n)) & 1) n++; return [s, n]; };
  const M = masks ? masks.map(sh) : null;
  for (let y = 0; y < h; y++) {
    const row = off + (flip ? h - 1 - y : y) * stride;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (bpp === 24) { data[o] = b[row + x * 3 + 2]; data[o + 1] = b[row + x * 3 + 1]; data[o + 2] = b[row + x * 3]; data[o + 3] = 255; }
      else if (bpp === 32) {
        if (M) { const v = b.readUInt32LE(row + x * 4); for (let c = 0; c < 4; c++) { const [s, n] = M[c]; data[o + c] = n ? Math.round(((v >>> s) & ((1 << n) - 1)) * 255 / ((1 << n) - 1)) : 255; } }
        else { data[o] = b[row + x * 4 + 2]; data[o + 1] = b[row + x * 4 + 1]; data[o + 2] = b[row + x * 4]; data[o + 3] = b[row + x * 4 + 3]; }
      } else if (bpp === 8) { const v = b[row + x]; const pal = 14 + hs + v * 4; data[o] = b[pal + 2]; data[o + 1] = b[pal + 1]; data[o + 2] = b[pal]; data[o + 3] = 255; }
      else throw new Error('BMP bpp ' + bpp);
    }
  }
  return { w, h, data };
}

const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc32 = (buf) => { let c = -1; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
export function writePNG(file, w, h, data, channels = 4) {
  const ct = { 1: 0, 3: 2, 4: 6 }[channels], raw = Buffer.alloc((w * channels + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * channels + 1)] = 0; for (let x = 0; x < w; x++) for (let c = 0; c < channels; c++) raw[y * (w * channels + 1) + 1 + x * channels + c] = data[(y * w + x) * 4 + (channels === 1 ? 0 : c)]; }
  const chunk = (type, body) => { const l = Buffer.alloc(4); l.writeUInt32BE(body.length); const tb = Buffer.concat([Buffer.from(type, 'latin1'), body]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(tb)); return Buffer.concat([l, tb, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = ct; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
export function writeJPG(file, w, h, data, quality = 86) {
  const p = tmp('png'); writePNG(p, w, h, data, 3);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), p, '--out', file], { stdio: 'ignore' }); fs.unlinkSync(p);
}
// box-filter resize of RGBA (any ratio)
export function resize(img, W, H) {
  if (img.w === W && img.h === H) return img;
  const out = new Uint8Array(W * H * 4), sx = img.w / W, sy = img.h / H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx)), y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    const acc = [0, 0, 0, 0]; let n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const o = (j * img.w + i) * 4; for (let c = 0; c < 4; c++) acc[c] += img.data[o + c]; n++; }
    for (let c = 0; c < 4; c++) out[(y * W + x) * 4 + c] = Math.round(acc[c] / n);
  }
  return { w: W, h: H, data: out };
}
export function cleanupTmp() { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* ignore */ } }
