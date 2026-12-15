// Wrap binary assets in lossless RGB PNGs (4-byte little-endian length, then the bytes) so any static host that serves images can carry them.
import fs from 'fs'; import zlib from 'zlib'; import sharp from 'sharp';
const jobs = [...fs.readdirSync('assets/models').filter(f => f.endsWith('.glb')).map(f => ['assets/models/' + f, null]), ['assets/world/pieces.bin', null], ['assets/world/probes.bin.gz', 'assets/world/probes.bin']];
for (const [src, as] of jobs) { let d = fs.readFileSync(src); if (src.endsWith('.gz')) d = zlib.gunzipSync(d); const out = (as || src) + '.png';
  const n = d.length + 4, w = 2048, h = Math.ceil(n / 3 / w), buf = Buffer.alloc(w * h * 3); buf.writeUInt32LE(d.length, 0); d.copy(buf, 4);
  await sharp(buf, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 9 }).toFile(out); console.log(out, (fs.statSync(out).size / 1e6).toFixed(2), 'MB'); }
