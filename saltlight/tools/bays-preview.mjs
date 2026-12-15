// tools/bays-preview.mjs — offline preview + checks for world/bays.js
//   node tools/bays-preview.mjs piece <name> [out.png] [--res 1]
//   node tools/bays-preview.mjs pair <a> <b> [out.png]
//   node tools/bays-preview.mjs row <a> <b> <c> ... [out.png]   (pieces side by side, tiling check by eye)
//   node tools/bays-preview.mjs sheet  [out.png]      (contact sheet of every piece, 2 cm/px)
//   node tools/bays-preview.mjs facade [out.png] [--res 1] [--seed n]
//   node tools/bays-preview.mjs mask <name> [out.png]
//   node tools/bays-preview.mjs check                (tiling assertions + timing)
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BAYS, bayHeight, bayMask, edgeProfile } from '../world/bays.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const RES = +opt('res', 1) / 100;         // metres per pixel
const SEED = +opt('seed', 3);
const cmd = args[0];
const byKind = k => Object.keys(BAYS).filter(n => BAYS[n].kind === k);

// A layout is a list of placed pieces {name, x, y} (metres, y up) on a canvas W×H metres.
function sampleLayout(items, W, H, res) {
  const w = Math.round(W / res), h = Math.round(H / res);
  const Z = new Float32Array(w * h).fill(NaN), K = new Float32Array(w * h), cover = new Uint8Array(w * h);
  for (const it of items) {
    const b = BAYS[it.name];
    const x0 = Math.round(it.x / res), y0 = Math.round(it.y / res), pw = Math.round(b.w / res), ph = Math.round(b.h / res);
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
      const px = x0 + i, py = h - 1 - (y0 + j); if (px < 0 || px >= w || py < 0 || py >= h) continue;
      const lx = (i + 0.5) * res, ly = (j + 0.5) * res;
      Z[py * w + px] = bayHeight(it.name, lx, ly); K[py * w + px] = bayMask(it.name, lx, ly); cover[py * w + px] = 1;
    }
  }
  return { w, h, Z, K, cover, res };
}

function shade({ w, h, Z, K, cover, res }) {
  const out = Buffer.alloc(w * h * 4);
  const zs = new Float32Array(w * h);                       // NaN → far back for shading purposes
  for (let i = 0; i < w * h; i++) zs[i] = Z[i] === Z[i] ? Z[i] : -2.5;
  const at = (x, y) => zs[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
  // key light from the upper left, raking; image y is down
  let L = [-0.60, -0.70, 0.36]; { const l = Math.hypot(...L); L = L.map(v => v / l); }
  const F = [0.5, 0.35, 0.79];
  const lxy = Math.hypot(L[0], L[1]), sdx = L[0] / lxy, sdy = L[1] / lxy, slope = L[2] / lxy;
  const dirs = []; for (let k = 0; k < 8; k++) dirs.push([Math.cos(k * Math.PI / 4 + 0.3), Math.sin(k * Math.PI / 4 + 0.3)]);
  const steps = [1, 2, 3, 5, 8, 12, 18, 26];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4, z = zs[i];
    if (Z[i] !== Z[i]) {
      const c = cover[i] ? (((x >> 4) + (y >> 4)) & 1 ? 150 : 185) : 60;
      out[o] = c; out[o + 1] = c + (cover[i] ? 10 : 0); out[o + 2] = c + (cover[i] ? 25 : 0); out[o + 3] = cover[i] ? 255 : 255; continue;
    }
    const gx = (at(x + 1, y) - at(x - 1, y)) / (2 * res), gy = (at(x, y + 1) - at(x, y - 1)) / (2 * res);
    let nx = -gx, ny = -gy, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    // cast shadow along the key light
    let sh = 1;
    for (let t = 1.5; t < 160; t *= 1.18) {
      const sx = Math.round(x + sdx * t), sy = Math.round(y + sdy * t);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) break;
      const zz = zs[sy * w + sx]; const lim = z + t * res * slope;
      if (zz > lim + 0.004) { sh = Math.min(sh, Math.max(0, 1 - (zz - lim) / (0.02 + t * res * 0.25))); if (sh <= 0) break; }
    }
    // horizon AO
    let occ = 0;
    for (let d = 0; d < 8; d++) {
      let m = 0;
      for (let k = 0; k < steps.length; k++) {
        const t = steps[k], sx = Math.round(x + dirs[d][0] * t), sy = Math.round(y + dirs[d][1] * t);
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) break;
        const dz = zs[sy * w + sx] - z; if (dz > 0) { const a = dz / Math.hypot(dz, t * res); if (a > m) m = a; }
      }
      occ += m;
    }
    const ao = Math.pow(1 - occ / 8, 1.6);
    const key = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * sh;
    const fill = Math.max(0, nx * F[0] + ny * F[1] + nz * F[2]);
    const k = K[i];
    let r = 0.80 + 0.06 * k, g = 0.615 + 0.045 * k, b = 0.42 - 0.03 * k;
    let lr = key * 2.0 * 1.0 + (fill * 0.16 + 0.13) * ao * 0.80, lg = key * 2.0 * 0.90 + (fill * 0.16 + 0.13) * ao * 0.95, lb = key * 2.0 * 0.74 + (fill * 0.16 + 0.13) * ao * 1.25;
    r *= lr; g *= lg; b *= lb;
    if (z <= -1.0) { r = 0.02; g = 0.022; b = 0.03; }
    else if (z < -0.6) { const f = (z + 1.0) / 0.4; r *= f * f; g *= f * f; b *= f * f; }
    out[o] = Math.min(255, Math.pow(r, 1 / 2.2) * 255); out[o + 1] = Math.min(255, Math.pow(g, 1 / 2.2) * 255); out[o + 2] = Math.min(255, Math.pow(b, 1 / 2.2) * 255); out[o + 3] = 255;
  }
  return out;
}
async function render(items, W, H, file, res = RES, scale = 1) {
  const t0 = Date.now();
  const f = sampleLayout(items, W, H, res), buf = shade(f);
  let img = sharp(buf, { raw: { width: f.w, height: f.h, channels: 4 } });
  if (scale !== 1) img = img.resize(Math.round(f.w * scale));
  const out = path.resolve(ROOT, file);
  await img.png().toFile(out);
  console.log(`${out}  ${f.w}x${f.h}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function pick(r, names) { let t = 0; for (const n of names) t += BAYS[n].weight; let v = r() * t; for (const n of names) { v -= BAYS[n].weight; if (v <= 0) return n; } return names[0]; }

function facade(seed, nb = 5, storeys = 3) {
  const r = rng(seed * 7919 + 1), items = [];
  const bays = byKind('bay'), bases = byKind('base'), bands = byKind('band'), caps = byKind('cap'), piers = byKind('pier');
  const W = nb * 4 + 2, pier = pick(r, piers);
  let y = 0;
  const row = (kind, names, h, uniform, symmetric) => {
    const u = pick(r, names), half = [];
    for (let i = 0; i < nb; i++) {
      let n = u;
      if (!uniform) { const m = Math.min(i, nb - 1 - i); if (symmetric) { if (half[m] === undefined) half[m] = pick(r, names); n = half[m]; } else n = pick(r, names); }
      items.push({ name: n, x: 1 + i * 4, y });
    }
    y += h;
  };
  row('base', bases, 4, false, true);
  for (let s = 0; s < storeys; s++) { row('band', bands, 1, true); row('bay', bays, 5, false, true); }
  row('band', bands.filter(n => BAYS[n].tags.includes('cornice')), 1, true);
  row('cap', caps, 2, false, false);
  const H = y;
  for (let py = 0; py < H - 2; py += 5) { items.push({ name: pier, x: 0, y: py }); items.push({ name: pier, x: W - 1, y: py }); }
  return { items, W, H };
}

if (cmd === 'piece' || cmd === 'mask') {
  const n = args[1], b = BAYS[n]; if (!b) { console.error('unknown piece; have:\n' + Object.keys(BAYS).join('\n')); process.exit(1); }
  if (cmd === 'piece') await render([{ name: n, x: 0, y: 0 }], b.w, b.h, args[2] || `shots/bays_${n}.png`);
  else {
    const w = Math.round(b.w / RES), h = Math.round(b.h / RES), buf = Buffer.alloc(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) buf[(h - 1 - j) * w + i] = bayMask(n, (i + 0.5) * RES, (j + 0.5) * RES) * 255;
    await sharp(buf, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.resolve(ROOT, args[2] || `shots/bays_mask_${n}.png`));
  }
} else if (cmd === 'pair') {
  const a = BAYS[args[1]], b = BAYS[args[2]];
  await render([{ name: args[1], x: 0, y: 0 }, { name: args[2], x: a.w, y: 0 }], a.w + b.w, Math.max(a.h, b.h), args[3] || 'shots/bays_pair.png');
} else if (cmd === 'row') {
  const out = args.find(a => a.endsWith('.png')) || 'shots/bays_row.png', names = args.slice(1).filter(a => !a.endsWith('.png'));
  let x = 0, H = 0; const items = names.map(n => { const it = { name: n, x, y: 0 }; x += BAYS[n].w; H = Math.max(H, BAYS[n].h); return it; });
  await render(items, x, H, out);
} else if (cmd === 'sheet') {
  const items = []; let y = 0;
  const rowOf = (names, h) => { let x = 0; for (const n of names) { items.push({ name: n, x, y }); x += BAYS[n].w + 0.1; } y += h + 0.1; return x; };
  const bays = byKind('bay'); let W = 0;
  W = Math.max(W, rowOf([...byKind('cap'), ...byKind('pier')], 5));
  W = Math.max(W, rowOf(byKind('band'), 1));
  W = Math.max(W, rowOf([...byKind('base'), ...byKind('plain')], 5));
  W = Math.max(W, rowOf(bays.slice(Math.ceil(bays.length / 2)), 5));
  W = Math.max(W, rowOf(bays.slice(0, Math.ceil(bays.length / 2)), 5));
  await render(items, W, y, args[1] || 'shots/bays_sheet.png', 0.02);
} else if (cmd === 'facade') {
  const f = facade(SEED);
  await render(f.items, f.W, f.H, args[1] || 'shots/facade_test.png');
} else if (cmd === 'check') {
  let bad = 0, worst = 0; const rows = [];
  for (const n of Object.keys(BAYS)) {
    const { w, h, kind } = BAYS[n]; let e = 0, mn = Infinity, mx = -Infinity, nan = 0, tb = 0, open = 0;
    for (let j = 0; j <= 1000; j++) {
      const y = h * j / 1000, a = bayHeight(n, 0, y), b = bayHeight(n, w, y), p = kind === 'pier' ? 0 : edgeProfile(kind, y);
      if (!Object.is(a, b) || !Object.is(a, p)) e++;
    }
    for (let i = 0; i <= 1000; i++) {
      const x = w * i / 1000, a = bayHeight(n, x, 0), b = bayHeight(n, x, h);
      if (kind === 'pier') { if (!Object.is(a, b)) e++; }
      else if (kind === 'bay' || kind === 'base' || kind === 'plain') tb = Math.max(tb, Math.abs(a), Math.abs(b));
    }
    const N = 448; let msum = 0; const t0 = process.hrtime.bigint();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = bayHeight(n, w * (i + 0.5) / N, h * (j + 0.5) / N); if (v !== v) nan++; else { if (v < mn) mn = v; if (v > mx) mx = v; if (v <= -1) open++; } }
    const us = Number(process.hrtime.bigint() - t0) / 1000 / (N * N);
    for (let j = 0; j < 100; j++) for (let i = 0; i < 100; i++) { const m = bayMask(n, w * (i + 0.5) / 100, h * (j + 0.5) / 100); if (!(m >= 0 && m <= 1)) e++; msum += m; }
    if (e || mn < -1.2 || mx > 0.62 || tb > 0.01) bad++;
    worst = Math.max(worst, us);
    rows.push({ name: n, kind, us: +us.toFixed(2), edgeErr: e, min: +mn.toFixed(3), max: +mx.toFixed(3), 'nan%': +(100 * nan / N / N).toFixed(1), 'open%': +(100 * open / N / N).toFixed(1), topBot: +tb.toFixed(4), 'mask%': +(msum / 100).toFixed(1) });
  }
  console.table(rows);
  const mean = rows.reduce((s, r) => s + r.us, 0) / rows.length;
  console.log(`pieces ${rows.length}  mean ${mean.toFixed(2)} µs/call  worst ${worst.toFixed(2)} µs/call  failing pieces ${bad}`);
  const c = {}; for (const r of rows) c[r.kind] = (c[r.kind] || 0) + 1; console.log(c);
  process.exit(bad ? 1 : 0);
} else {
  console.log('usage: piece <name> | pair <a> <b> | sheet | facade | mask <name> | check');
}
