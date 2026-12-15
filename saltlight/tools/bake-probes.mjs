// Path-traces an irradiance volume (L1 spherical harmonics per cell) over the city: sky from the HDR panorama,
// sun with shadows, three diffuse bounces off stone, water and foliage. Output: assets/world/probes.bin.gz + probes.json
// Usage: node tools/bake-probes.mjs [raysPerProbe=192] [baysModule]
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import fs from 'fs'; import zlib from 'zlib'; import os from 'os';
import { makeWorld, SUN_DIR, STONES } from '../world/layout.js';

const GRID = { x0: -216, y0: 0.75, z0: -336, dx: 3, dy: 3.5, dz: 3, nx: 154, ny: 12, nz: 184 };
const SUN_E = [15.0, 15.0 * 0.86, 15.0 * 0.66];
const HDR = 'raw/hdri/kloofendal_48d_partly_cloudy_puresky_2k.hdr';

function readHDR(file) { const b = fs.readFileSync(file); let p = 0, line = ''; const lines = [];
  while (true) { const c = b[p++]; if (c === 10) { if (line === '' && lines.length) break; lines.push(line); line = ''; } else line += String.fromCharCode(c); }
  line = ''; while (b[p] !== 10) line += String.fromCharCode(b[p++]); p++; const m = line.match(/-Y (\d+) \+X (\d+)/); const H = +m[1], W = +m[2]; const out = new Float32Array(W * H * 3), sl = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) { if (b[p] !== 2 || b[p + 1] !== 2) throw new Error('rle expected'); p += 4;
    for (let c = 0; c < 4; c++) { let x = 0; while (x < W) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) sl[(x++) * 4 + c] = v; } else { while (n--) sl[(x++) * 4 + c] = b[p++]; } } }
    for (let x = 0; x < W; x++) { const e = sl[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0; out[(y * W + x) * 3] = sl[x * 4] * f; out[(y * W + x) * 3 + 1] = sl[x * 4 + 1] * f; out[(y * W + x) * 3 + 2] = sl[x * 4 + 2] * f; } }
  return { W, H, data: out }; }

function prepareSky() { const hdr = readHDR(HDR), { W, H, data } = hdr;
  // sun = brightest texel; mask a disc around it (the sun is traced separately), then normalise the mean upper-sky radiance
  let best = 0, bi = 0; for (let i = 0; i < W * H; i++) { const l = data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2]; if (l > best) { best = l; bi = i; } }
  const su = (bi % W + 0.5) / W, sv = (Math.floor(bi / W) + 0.5) / H, slon = (su - 0.5) * 2 * Math.PI, slat = (0.5 - sv) * Math.PI;
  const sd = [Math.cos(slat) * Math.sin(slon), Math.sin(slat), -Math.cos(slat) * Math.cos(slon)];
  const SW = 256, SH = 128, sky = new Float32Array(SW * SH * 3); let sum = 0, wsum = 0;
  for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const lon = ((i + 0.5) / SW - 0.5) * 2 * Math.PI, lat = (0.5 - (j + 0.5) / SH) * Math.PI; const d = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), -Math.cos(lat) * Math.cos(lon)];
    let r = 0, g = 0, b = 0, n = 0; const x0 = Math.floor(i * W / SW), y0 = Math.floor(j * H / SH);
    for (let y = y0; y < y0 + H / SH; y++) for (let x = x0; x < x0 + W / SW; x++) { const k = (y * W + x) * 3; const cap = 40; r += Math.min(data[k], cap); g += Math.min(data[k + 1], cap); b += Math.min(data[k + 2], cap); n++; }
    r /= n; g /= n; b /= n; const cs = d[0] * sd[0] + d[1] * sd[1] + d[2] * sd[2]; if (cs > 0.992) { const f = 0.25; r *= f; g *= f; b *= f; }
    if (lat < 0) { r = 0.5; g = 0.55; b = 0.6; }
    sky[(j * SW + i) * 3] = r; sky[(j * SW + i) * 3 + 1] = g; sky[(j * SW + i) * 3 + 2] = b; if (lat > 0) { const w = Math.cos(lat); sum += (r + g + b) / 3 * w; wsum += w; } }
  const k = 0.95 / (sum / wsum); for (let i = 0; i < sky.length; i++) sky[i] *= k;
  const target = Math.atan2(SUN_DIR[0], -SUN_DIR[2]); const rot = target - slon;         // world lon = pano lon + rot
  return { sky, SW, SH, rot, sunElev: slat * 180 / Math.PI, norm: k };
}

if (isMainThread) {
  const rays = +(process.argv[2] || 192);
  const { BAYS } = await import(process.argv[3] || '../world/bays.js'); const world = makeWorld(BAYS);
  const means = JSON.parse(fs.readFileSync('assets/tex/means.json'));
  const prims = world.proxies.map(p => { const alb = p.alb || STONES[p.stone ?? 0].tint.map((t, i) => Math.min(0.8, means[STONES[p.stone ?? 0].id][i] * t * 1.15)); return { ...p, alb }; });
  const sky = prepareSky(); console.log('sun elevation in panorama', sky.sunElev.toFixed(1), 'sky rot', sky.rot.toFixed(3), 'prims', prims.length);
  const G = GRID, total = G.nx * G.ny * G.nz, nT = Math.max(1, os.cpus().length), res = new Float32Array(total * 13); let done = 0, t0 = Date.now();
  await Promise.all(Array.from({ length: nT }, (_, w) => new Promise((ok, bad) => { const wk = new Worker(new URL(import.meta.url), { workerData: { prims, sky, rays, w, nT } });
    wk.on('message', m => { if (m.row !== undefined) { res.set(m.data, m.row * G.nx * G.ny * 13); done++; if (done % 16 === 0) process.stdout.write(`\r  ${done}/${G.nz} rows ${((Date.now() - t0) / 1000).toFixed(0)}s`); } else ok(); }); wk.on('error', bad); })));
  console.log('\ntraced in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  // res layout per probe: L(3), Lx(3), Ly(3), Lz(3), vis   (vis < 0 => invalid, inside something)
  const idx = (x, y, z) => ((z * G.ny + y) * G.nx + x) * 13; let invalid = 0;
  for (let pass = 0; pass < 12; pass++) { const src = res.slice(); invalid = 0;
    for (let z = 0; z < G.nz; z++) for (let y = 0; y < G.ny; y++) for (let x = 0; x < G.nx; x++) { const k = idx(x, y, z); if (src[k + 12] >= 0) continue; let n = 0; const acc = new Float32Array(13);
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= G.nx || Y >= G.ny || Z >= G.nz) continue; const q = idx(X, Y, Z); if (src[q + 12] < 0) continue; for (let i = 0; i < 13; i++) acc[i] += src[q + i]; n++; }
      if (n) { for (let i = 0; i < 13; i++) res[k + i] = acc[i] / n; } else invalid++; } }
  const N = total * 4, out = Buffer.alloc(N * 4), SCALE = 8; let mean = 0;
  for (let p = 0; p < total; p++) { const k = p * 13;
    for (let c = 0; c < 3; c++) { const L = Math.max(0, res[k + c]); out[p * 4 + c] = Math.round(Math.min(1, Math.sqrt(L * Math.PI / SCALE)) * 255); mean += L;
      for (let a = 0; a < 3; a++) { const e = L > 1e-5 ? Math.max(-1, Math.min(1, res[k + 3 + a * 3 + c] / L)) : 0; out[N * (a + 1) + p * 4 + c] = Math.round((e * 0.5 + 0.5) * 255); } }
    out[p * 4 + 3] = Math.round(Math.max(0, Math.min(1, res[k + 12])) * 255); for (let a = 1; a < 4; a++) out[N * a + p * 4 + 3] = 255; }
  fs.mkdirSync('assets/world', { recursive: true }); fs.writeFileSync('assets/world/probes.bin.gz', zlib.gzipSync(out, { level: 9 }));
  fs.writeFileSync('assets/world/probes.json', JSON.stringify({ ...G, scale: SCALE, skyRot: sky.rot, sunElev: sky.sunElev, rays }));
  console.log('mean radiance', (mean / total / 3).toFixed(3), 'unfilled', invalid, 'size', (fs.statSync('assets/world/probes.bin.gz').size / 1e6).toFixed(2), 'MB');
} else {
  const { prims, sky, rays, w, nT } = workerData, G = GRID;
  // ---- acceleration grid over xz ----
  const CS = 16, gx0 = -400, gz0 = -520, gw = 52, gh = 52, cells = Array.from({ length: gw * gh }, () => []);
  prims.forEach((p, i) => { const r = p.cyl ? p.r : Math.hypot(p.hx, p.hz); const x = p.cyl ? p.x : p.cx, z = p.cyl ? p.z : p.cz;
    for (let a = Math.floor((x - r - gx0) / CS); a <= Math.floor((x + r - gx0) / CS); a++) for (let b = Math.floor((z - r - gz0) / CS); b <= Math.floor((z + r - gz0) / CS); b++) if (a >= 0 && b >= 0 && a < gw && b < gh) cells[b * gw + a].push(i); });
  const hit = { t: 0, nx: 0, ny: 0, nz: 0, id: -1 };
  function primHit(p, ox, oy, oz, dx, dy, dz, tmax) {
    if (p.cyl) { const X = ox - p.x, Z = oz - p.z, a = dx * dx + dz * dz; let t0 = -1e9, t1 = 1e9, n0x = 0, n0y = 0, n0z = 0;
      if (a > 1e-9) { const b = X * dx + Z * dz, c = X * X + Z * Z - p.r * p.r, disc = b * b - a * c; if (disc < 0) return false; const s = Math.sqrt(disc); t0 = (-b - s) / a; t1 = (-b + s) / a; n0x = (X + dx * t0) / p.r; n0z = (Z + dz * t0) / p.r; }
      else if (X * X + Z * Z > p.r * p.r) return false;
      if (Math.abs(dy) > 1e-9) { let ya = (p.y0 - oy) / dy, yb = (p.y1 - oy) / dy, ny = -1; if (ya > yb) { const q = ya; ya = yb; yb = q; ny = 1; } if (ya > t0) { t0 = ya; n0x = 0; n0z = 0; n0y = ny; } if (yb < t1) t1 = yb; } else if (oy < p.y0 || oy > p.y1) return false;
      if (t0 > t1 || t0 < 1e-3 || t0 >= tmax) return false; hit.t = t0; hit.nx = n0x; hit.ny = n0y; hit.nz = n0z; return true; }
    // oriented box (rotation about y)
    const X = ox - p.cx, Z = oz - p.cz, lx = X * p.ux + Z * p.uz, lz = -X * p.uz + Z * p.ux, ldx = dx * p.ux + dz * p.uz, ldz = -dx * p.uz + dz * p.ux, ly = oy - p.cy;
    let t0 = -1e9, t1 = 1e9, ax = 0, sg = 0;
    if (Math.abs(ldx) > 1e-9) { let a = (-p.hx - lx) / ldx, b = (p.hx - lx) / ldx, s = -1; if (a > b) { const q = a; a = b; b = q; s = 1; } if (a > t0) { t0 = a; ax = 0; sg = s; } if (b < t1) t1 = b; } else if (Math.abs(lx) > p.hx) return false;
    if (Math.abs(dy) > 1e-9) { let a = (-p.hy - ly) / dy, b = (p.hy - ly) / dy, s = -1; if (a > b) { const q = a; a = b; b = q; s = 1; } if (a > t0) { t0 = a; ax = 1; sg = s; } if (b < t1) t1 = b; } else if (Math.abs(ly) > p.hy) return false;
    if (Math.abs(ldz) > 1e-9) { let a = (-p.hz - lz) / ldz, b = (p.hz - lz) / ldz, s = -1; if (a > b) { const q = a; a = b; b = q; s = 1; } if (a > t0) { t0 = a; ax = 2; sg = s; } if (b < t1) t1 = b; } else if (Math.abs(lz) > p.hz) return false;
    if (t0 > t1 || t0 < 1e-3 || t0 >= tmax) return false; hit.t = t0;
    if (ax === 0) { hit.nx = sg * p.ux; hit.ny = 0; hit.nz = sg * p.uz; } else if (ax === 1) { hit.nx = 0; hit.ny = sg; hit.nz = 0; } else { hit.nx = -sg * p.uz; hit.ny = 0; hit.nz = sg * p.ux; } return true; }
  let seed = 1234567 + w * 7919; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const best = { t: 0, nx: 0, ny: 0, nz: 0, id: -1 };
  function trace(ox, oy, oz, dx, dy, dz, shadow) { // nearest hit among prims; returns true if hit (best filled). Water plane handled by caller.
    best.t = 1e9; best.id = -1;
    let cx = Math.floor((ox - gx0) / CS), cz = Math.floor((oz - gz0) / CS); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? CS / Math.abs(dx) : 1e9, tdz = Math.abs(dz) > 1e-9 ? CS / Math.abs(dz) : 1e9;
    let tmx = Math.abs(dx) > 1e-9 ? ((cx + (sx > 0 ? 1 : 0)) * CS + gx0 - ox) / dx : 1e9, tmz = Math.abs(dz) > 1e-9 ? ((cz + (sz > 0 ? 1 : 0)) * CS + gz0 - oz) / dz : 1e9;
    for (let it = 0; it < 120; it++) { if (cx < 0 || cz < 0 || cx >= gw || cz >= gh) break; const list = cells[cz * gw + cx], tExit = Math.min(tmx, tmz);
      for (let k = 0; k < list.length; k++) { const p = prims[list[k]]; if (primHit(p, ox, oy, oz, dx, dy, dz, best.t)) { if (p.leaf && rnd() < 0.5) continue; best.t = hit.t; best.nx = hit.nx; best.ny = hit.ny; best.nz = hit.nz; best.id = list[k]; if (shadow) return true; } }
      if (best.id >= 0 && best.t <= tExit + 1e-3) return true;
      const y = oy + dy * tExit; if ((dy > 0 && y > 280) || (dy < 0 && y < -4)) break;
      if (tmx < tmz) { cx += sx; tmx += tdx; } else { cz += sz; tmz += tdz; } }
    return best.id >= 0; }
  const { sky: S, SW, SH, rot } = sky;
  function skyRad(dx, dy, dz, out) { const lon = Math.atan2(dx, -dz) - rot, lat = Math.asin(Math.max(-1, Math.min(1, dy))); let u = lon / (2 * Math.PI) + 0.5; u -= Math.floor(u); const i = Math.min(SW - 1, Math.floor(u * SW)), j = Math.min(SH - 1, Math.floor((0.5 - lat / Math.PI) * SH)); const k = (j * SW + i) * 3; out[0] = S[k]; out[1] = S[k + 1]; out[2] = S[k + 2]; }
  const WATER = [0.035, 0.07, 0.05], tmp = [0, 0, 0];
  function radiance(ox, oy, oz, dx, dy, dz, depth, out) { // out rgb
    let h = trace(ox, oy, oz, dx, dy, dz, false); let t = best.t, nx = best.nx, ny = best.ny, nz = best.nz, alb;
    const tw = dy < -1e-6 ? -oy / dy : 1e9;                      // water plane y = 0
    if (tw < t && tw > 1e-3) {
      const X = ox + dx * tw, Z = oz + dz * tw;
      // water: mostly a mirror at grazing angles, otherwise dim green upwelling
      const F = 0.02 + 0.98 * Math.pow(1 - Math.min(1, -dy), 5);
      if (rnd() < F && depth < 3) { radiance(X, 0.01, Z, dx, -dy, dz, depth + 1, out); return false; }
      alb = WATER; t = tw; nx = 0; ny = 1; nz = 0; h = true;
    } else if (!h) { skyRad(dx, dy, dz, out); return true; }
    else alb = prims[best.id].alb;
    const X = ox + dx * t + nx * 0.02, Y = oy + dy * t + ny * 0.02, Z = oz + dz * t + nz * 0.02;
    let r = 0, g = 0, b = 0; const ndl = nx * SUN_DIR[0] + ny * SUN_DIR[1] + nz * SUN_DIR[2];
    if (ndl > 0 && !trace(X, Y, Z, SUN_DIR[0], SUN_DIR[1], SUN_DIR[2], true)) { const k = ndl / Math.PI; r = SUN_E[0] * k; g = SUN_E[1] * k; b = SUN_E[2] * k; }
    if (depth < 3) { // cosine-weighted bounce
      const u1 = rnd(), u2 = rnd() * 6.2831853, sr = Math.sqrt(u1), a = sr * Math.cos(u2), c = sr * Math.sin(u2), d = Math.sqrt(1 - u1);
      let tx, ty, tz; if (Math.abs(ny) < 0.9) { const l = Math.hypot(nz, nx); tx = nz / l; ty = 0; tz = -nx / l; } else { tx = 1; ty = 0; tz = 0; }
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      radiance(X, Y, Z, tx * a + bx * c + nx * d, ty * a + by * c + ny * d, tz * a + bz * c + nz * d, depth + 1, tmp); r += tmp[0]; g += tmp[1]; b += tmp[2]; }
    out[0] = r * alb[0]; out[1] = g * alb[1]; out[2] = b * alb[2]; return false; }
  const L = [0, 0, 0], GA = Math.PI * (3 - Math.sqrt(5));
  for (let z = w; z < G.nz; z += nT) { const row = new Float32Array(G.nx * G.ny * 13);
    for (let y = 0; y < G.ny; y++) for (let x = 0; x < G.nx; x++) { const ox = G.x0 + x * G.dx, oy = G.y0 + y * G.dy, oz = G.z0 + z * G.dz, k = (y * G.nx + x) * 13;
      // inside a solid?
      let inside = false; { const c = cells[Math.floor((oz - gz0) / CS) * gw + Math.floor((ox - gx0) / CS)] || []; for (const i of c) { const p = prims[i]; if (p.leaf) continue; if (p.cyl) { if (oy > p.y0 && oy < p.y1 && Math.hypot(ox - p.x, oz - p.z) < p.r) inside = true; } else { const X = ox - p.cx, Z = oz - p.cz; if (Math.abs(X * p.ux + Z * p.uz) < p.hx && Math.abs(-X * p.uz + Z * p.ux) < p.hz && Math.abs(oy - p.cy) < p.hy) inside = true; } } }
      if (inside) { row[k + 12] = -1; continue; }
      const off = rnd(); let vis = 0;
      for (let i = 0; i < rays; i++) { const yy = 1 - 2 * (i + 0.5) / rays, rr = Math.sqrt(1 - yy * yy), a = (i + off) * GA; const dx = Math.cos(a) * rr, dz = Math.sin(a) * rr;
        if (radiance(ox, oy, oz, dx, yy, dz, 0, L)) vis += 2;
        for (let c = 0; c < 3; c++) { row[k + c] += L[c]; row[k + 3 + c] += L[c] * dx; row[k + 6 + c] += L[c] * yy; row[k + 9 + c] += L[c] * dz; } }
      for (let c = 0; c < 12; c++) row[k + c] /= rays; row[k + 12] = Math.min(1, vis / rays); }
    parentPort.postMessage({ row: z, data: row }); }
  parentPort.postMessage({ done: 1 });
}
