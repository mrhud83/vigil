// tools/build.mjs — generate the temple complex, bake its global illumination, write <out>/world.bin.gz + world.json
// usage: node tools/build.mjs [--zones=nave,narthex] [--out=data] [--quick] [--nobake] [--spp=256] [--vspp=384] [--bounces=4] [--lm=1] [--threads=10]
//   --zones   build only these zones (fast iteration); --out writes to another folder (open the page with ?data=<folder>)
//   --quick   low sample counts and coarser light maps: a preview bake in well under a minute
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { Builder, GROUP, FLAG } from '../world/kit.js';
import { MATS, MAT, GLOW_E, SUN_DIR, SUN_E, skyRadiance } from '../world/defs.js';
import { ZONE_NAMES } from '../world/index.js';
import { makeLib } from '../world/lib.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find((s) => s === '--' + k || s.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const quick = !!arg('quick', false), outDir = path.join(root, String(arg('out', 'data')));
const only = arg('zones', null) ? new Set(String(arg('zones')).split(',')) : null;

// ---- geometry ----------------------------------------------------------------------------
const b = new Builder(), lib = await makeLib();
const MODEL_MAT = lib.models?.MODEL_MAT ?? 128, modelAlbedo = (slot) => lib.models?.slotAlbedo(slot) || [0.3, 0.3, 0.3];
import { gritZone } from '../world/grit.js';
const zonesMeta = [];
// a zone someone is still working on may not load: that only matters if it was asked for
const ZONES = [];
for (const name of ZONE_NAMES) {
  try { ZONES.push(await import('../world/zones/' + name + '.js')); }
  catch (e) { if (!only || only.has(name)) throw e; console.warn('zone "' + name + '" does not load (skipped):', e.message); ZONES.push({ zone: { name, bounds: [0, 0, 0, 1, 1, 1], probe: [0, 0, 0] }, build() {} }); }
}
ZONES.forEach((z, i) => {
  const n00 = b.groups.reduce((a, g) => a + g.f.length, 0);
  zonesMeta.push({ ...z.zone, built: false });
  if (only && !only.has(z.zone.name)) return;
  b.zone(i).group(GROUP.OPAQUE).flags(0).tint(1).mat(0).lm(10).tess(1).uvLocal(false).uvScale(1);
  const n0 = b.groups[0].f.length, f0 = b.floors.length; z.build(b, lib); log('zone', z.zone.name, b.groups[0].f.length - n0, 'opaque tris (before tessellation)');
  if (z.zone.name !== 'modeltest' && +arg('grit', 1) > 0) { const g = gritZone(b, lib, f0, { amount: +arg('grit', 1) * (z.zone.name === 'heights' || z.zone.name === 'crypt' ? 0.5 : 1), seed: 9173 + i * 31, triFrom: n0 }); log('grit', z.zone.name, g.pieces, 'pieces,', g.tris, 'tris'); }
  zonesMeta[i].built = b.groups.reduce((a, g) => a + g.f.length, 0) > n00;   // a placeholder zone that builds nothing is not there
});
const groups = b.finalize(0.5);
const names = ['opaque', 'decal', 'cutout', 'glass', 'water'];
// sort triangles by zone so each zone is one draw range
for (const g of groups) {
  const nt = g.idx.length / 3, order = Array.from({ length: nt }, (_, i) => i).sort((p, q) => g.triZone[p] - g.triZone[q] || p - q);
  const idx = new Uint32Array(g.idx.length), fl = new Uint8Array(nt), zn = new Uint8Array(nt);
  order.forEach((t, k) => { idx[k * 3] = g.idx[t * 3]; idx[k * 3 + 1] = g.idx[t * 3 + 1]; idx[k * 3 + 2] = g.idx[t * 3 + 2]; fl[k] = g.triFlags[t]; zn[k] = g.triZone[t]; });
  g.idx = idx; g.triFlags = fl; g.triZone = zn; g.ranges = [];
  for (let k = 0; k < nt; k++) { const r = g.ranges[g.ranges.length - 1]; if (r && r.zone === zn[k]) r.count += 3; else g.ranges.push({ zone: zn[k], start: k * 3, count: 3 }); }
}
groups.forEach((g, i) => log(names[i], 'verts', g.pos.length / 3, 'tris', g.idx.length / 3));

// ---- light-map atlas layout ------------------------------------------------------------------
const charts = b.charts; let LW = 0, LH = 0, lmScale = +arg('lm', quick ? 0.55 : 1);
function packCharts() {
  for (;;) {
    for (const c of charts) { c.dd = c.d * lmScale; c.tw = Math.ceil(c.w * c.dd) + 1; c.th = Math.ceil(c.h * c.dd) + 1; }
    const order = charts.map((_, i) => i).sort((p, q) => charts[q].th - charts[p].th || charts[q].tw - charts[p].tw);
    let area = 0; for (const c of charts) area += (c.tw + 1) * (c.th + 1);
    for (const [W, Hmax] of [[1024, 1024], [2048, 2048], [4096, 2048], [4096, 4096]]) {
      if (area > W * Hmax * 0.97) continue;
      let x = 1, y = 1, rowH = 0, ok = true;
      for (const i of order) { const c = charts[i]; if (c.tw + 2 > W) { ok = false; break; } if (x + c.tw + 1 > W) { x = 1; y += rowH + 1; rowH = 0; } c.x = x; c.y = y; x += c.tw + 1; rowH = Math.max(rowH, c.th); }
      if (ok && y + rowH + 1 <= Hmax) { LW = W; LH = Hmax; if (y + rowH + 1 <= Hmax / 2) LH = Hmax / 2; return; }
    }
    lmScale *= 0.9;
  }
}
if (charts.length) packCharts(); else { LW = LH = 4; }
log('light map', LW, 'x', LH, charts.length, 'charts, density scale', lmScale.toFixed(2));
const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
for (const g of groups) {
  const n = g.pos.length / 3; g.lm = new Float32Array(n * 2).fill(-1);
  for (let i = 0; i < n; i++) {
    const ci = g.chart[i]; if (ci < 0) continue; const c = charts[ci], p = [g.pos[i * 3] - c.o[0], g.pos[i * 3 + 1] - c.o[1], g.pos[i * 3 + 2] - c.o[2]];
    g.lm[i * 2] = (c.x + 0.5 + dot(p, c.u) * c.dd) / LW; g.lm[i * 2 + 1] = (c.y + 0.5 + dot(p, c.v) * c.dd) / LH;
  }
}

// ---- bake --------------------------------------------------------------------------------
const lit = [GROUP.OPAQUE, GROUP.DECAL, GROUP.CUTOUT];
// (a) vertex samples: everything that has no chart
let nV = 0; for (const gi of lit) nV += groups[gi].pos.length / 3;
const vPos = new Float32Array(nV * 3), vNrm = new Float32Array(nV * 3);
{ let o = 0; for (const gi of lit) { vPos.set(groups[gi].pos, o); vNrm.set(groups[gi].nrm, o); o += groups[gi].pos.length; } }
// charted vertices are not needed: collapse them onto one dummy point so they dedupe away
{ let o = 0; for (const gi of lit) { const g = groups[gi]; for (let i = 0; i < g.chart.length; i++) if (g.chart[i] >= 0) { vPos[(o + i) * 3] = 0; vPos[(o + i) * 3 + 1] = 5; vPos[(o + i) * 3 + 2] = 0; vNrm[(o + i) * 3] = 0; vNrm[(o + i) * 3 + 1] = 1; vNrm[(o + i) * 3 + 2] = 0; } o += g.chart.length; } }
// (b) texel samples
let nT = 0; for (const c of charts) { c.s0 = nT; nT += c.tw * c.th; }
const tPos = new Float32Array(nT * 3), tNrm = new Float32Array(nT * 3), tIn = new Uint8Array(nT);
const inPoly = (pts, x, y) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length], cr = (c[0] - a[0]) * (y - a[1]) - (c[1] - a[1]) * (x - a[0]); if (Math.abs(cr) < 1e-6) continue; if (s === 0) s = Math.sign(cr); else if (Math.sign(cr) !== s) return false; } return true; };
for (const c of charts) {
  const e = Math.min(0.012, c.w / 4, c.h / 4);
  for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) {
    const k = c.s0 + j * c.tw + i, pu = Math.min(Math.max(i / c.dd, e), c.w - e), pv = Math.min(Math.max(j / c.dd, e), c.h - e);
    for (let a = 0; a < 3; a++) { tPos[k * 3 + a] = c.o[a] + c.u[a] * pu + c.v[a] * pv + c.n[a] * 0.006; tNrm[k * 3 + a] = c.n[a]; }
    tIn[k] = !c.pts || c.pts.length === 4 || inPoly(c.pts, pu, pv) ? 1 : 0;
    if (!tIn[k]) { tPos[k * 3] = 0; tPos[k * 3 + 1] = 5; tPos[k * 3 + 2] = 0; tNrm[k * 3] = 0; tNrm[k * 3 + 1] = 1; tNrm[k * 3 + 2] = 0; }
  }
}
log('samples:', nT, 'light-map texels,', nV, 'vertices');

let vIrr = new Float32Array(nV * 3), vDir = new Float32Array(nV * 3), probes = null;
const lmIrr = new Float32Array(LW * LH * 3), lmDir = new Float32Array(LW * LH * 3), lmSet = new Uint8Array(LW * LH);
// probe volume over the union of the built zones
const zb = zonesMeta.filter((z) => z.built).map((z) => z.bounds);
const pmin = [0, 1, 2].map((a) => Math.min(...zb.map((q) => q[a])) - 0.5), pmax = [0, 1, 2].map((a) => Math.max(...zb.map((q) => q[a + 3])) + 0.5);
const pstep = quick ? 2.4 : 1.2, PROBE = { min: pmin, max: pmax, dims: [0, 1, 2].map((a) => Math.max(2, Math.round((pmax[a] - pmin[a]) / (a === 1 ? pstep * 0.8 : pstep)))), samples: quick ? 48 : 160 };

if (arg('nobake', false)) {
  log('no bake: writing flat placeholder lighting');
  for (let i = 0; i < nV; i++) { const k = 0.10 + 0.05 * vNrm[i * 3 + 1]; vIrr[i * 3] = k * 1.1; vIrr[i * 3 + 1] = k; vIrr[i * 3 + 2] = k * 0.9; vDir[i * 3 + 1] = 0.3; }
  for (const c of charts) for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) { const o = ((c.y + j) * LW + c.x + i) * 3, k = 0.10 + 0.05 * c.n[1]; lmIrr[o] = k * 1.1; lmIrr[o + 1] = k; lmIrr[o + 2] = k * 0.9; lmDir[o + 1] = 0.3; lmSet[(c.y + j) * LW + c.x + i] = 1; }
} else {
  const { bake } = await import('./bake.mjs');
  // occluders: opaque + cutout (foliage). decals never occlude.
  const occ = [GROUP.OPAQUE, GROUP.CUTOUT]; let nv = 0, nt = 0; for (const gi of occ) { nv += groups[gi].pos.length / 3; nt += groups[gi].idx.length / 3; }
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(nt * 3), triAlbedo = new Float32Array(nt * 3), triFlags = new Uint8Array(nt);
  let vo = 0, to = 0;
  for (const gi of occ) {
    const g = groups[gi]; pos.set(g.pos, vo * 3);
    for (let t = 0; t < g.idx.length / 3; t++) {
      const i0 = g.idx[t * 3]; idx[(to + t) * 3] = i0 + vo; idx[(to + t) * 3 + 1] = g.idx[t * 3 + 1] + vo; idx[(to + t) * 3 + 2] = g.idx[t * 3 + 2] + vo;
      const mi = g.mat[i0], al = gi === GROUP.CUTOUT ? [0.10, 0.14, 0.04] : mi >= MODEL_MAT ? modelAlbedo(mi - MODEL_MAT) : (MATS[mi] || MATS[0]).albedo;   // scanned models: their texture's mean colour
      for (let c = 0; c < 3; c++) triAlbedo[(to + t) * 3 + c] = Math.min(0.92, al[c] * (gi === GROUP.CUTOUT ? 1 : g.tint[i0 * 3 + c] / 127.5));
      if (gi !== GROUP.CUTOUT && g.mat[i0] === MAT.PAPER && g.tint[i0 * 3] >= 247) { triAlbedo[(to + t) * 3] = 2 + GLOW_E; triAlbedo[(to + t) * 3 + 1] = 2 + GLOW_E * g.tint[i0 * 3 + 1] / 255; triAlbedo[(to + t) * 3 + 2] = 2 + GLOW_E * g.tint[i0 * 3 + 2] / 255; }
      triFlags[to + t] = g.triFlags[t] & (FLAG.NOCAST | FLAG.FOLIAGE);
    }
    vo += g.pos.length / 3; to += g.idx.length / 3;
  }
  const common = { pos, idx, triAlbedo, triFlags, sunDir: SUN_DIR, sunE: SUN_E, sunAngularRadius: 0.02, sky: skyRadiance, bounces: +arg('bounces', quick ? 3 : 4), threads: +arg('threads', 10) };
  const prog = (tag) => { let last = 0; return (f) => { if (f - last > 0.1) { last = f; log(tag, (f * 100).toFixed(0) + '%'); } }; };
  if (nT) {
    const o = await bake({ ...common, samplePos: tPos, sampleNrm: tNrm, samples: +arg('spp', quick ? 40 : 256), denoiseRadius: 0, fill: false, onProgress: prog('light map') });
    log('light map traced', JSON.stringify(o.stats));
    // per chart: mark valid, dilate into invalid texels, edge-aware smooth, copy to the atlas
    for (const c of charts) {
      const n = c.tw * c.th, I = new Float32Array(n * 3), D = new Float32Array(n * 3), ok = new Uint8Array(n);
      let any = 0;
      for (let k = 0; k < n; k++) { const s = c.s0 + k; if (tIn[s] && !o.inv[s]) { ok[k] = 1; any++; for (let a = 0; a < 3; a++) { I[k * 3 + a] = o.irr[s * 3 + a]; D[k * 3 + a] = o.dir[s * 3 + a]; } } }
      if (!any) { for (let k = 0; k < n; k++) { I[k * 3] = I[k * 3 + 1] = I[k * 3 + 2] = 0.004; ok[k] = 1; } }
      const orig = ok.slice();
      for (let pass = 0; pass < 256; pass++) {            // dilate
        let changed = 0; const nxt = ok.slice();
        for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) {
          const k = j * c.tw + i; if (ok[k]) continue; let w = 0, acc = [0, 0, 0, 0, 0, 0];
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= c.tw || jj >= c.th) continue; const q = jj * c.tw + ii; if (!ok[q]) continue; const ww = di && dj ? 0.7 : 1; w += ww; for (let a = 0; a < 3; a++) { acc[a] += I[q * 3 + a] * ww; acc[3 + a] += D[q * 3 + a] * ww; } }
          if (w > 0) { for (let a = 0; a < 3; a++) { I[k * 3 + a] = acc[a] / w; D[k * 3 + a] = acc[3 + a] / w; } nxt[k] = 1; changed++; }
        }
        ok.set(nxt); if (!changed) break;
      }
      for (let it = 0; it < 2; it++) {                    // edge-aware smoothing among traced texels
        const I2 = I.slice(), D2 = D.slice(), st = it + 1;
        for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) {
          const k = j * c.tw + i; if (!orig[k]) continue; const l0 = I[k * 3] + I[k * 3 + 1] + I[k * 3 + 2]; let w = 0; const acc = [0, 0, 0, 0, 0, 0];
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di * st, jj = j + dj * st; if (ii < 0 || jj < 0 || ii >= c.tw || jj >= c.th) continue; const q = jj * c.tw + ii; if (!orig[q]) continue; const l = I[q * 3] + I[q * 3 + 1] + I[q * 3 + 2], dl = (l - l0) / (0.35 * Math.min(l, l0) + 0.01); const ww = Math.exp(-dl * dl) * (di || dj ? (di && dj ? 0.5 : 0.75) : 1); w += ww; for (let a = 0; a < 3; a++) { acc[a] += I[q * 3 + a] * ww; acc[3 + a] += D[q * 3 + a] * ww; } }
          for (let a = 0; a < 3; a++) { I2[k * 3 + a] = acc[a] / w; D2[k * 3 + a] = acc[3 + a] / w; }
        }
        I.set(I2); D.set(D2);
      }
      for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) { const k = j * c.tw + i, t = (c.y + j) * LW + c.x + i; lmSet[t] = 1; for (let a = 0; a < 3; a++) { lmIrr[t * 3 + a] = I[k * 3 + a]; lmDir[t * 3 + a] = D[k * 3 + a]; } }
    }
  }
  const o2 = await bake({ ...common, samplePos: vPos, sampleNrm: vNrm, samples: +arg('vspp', quick ? 48 : 384), denoiseRadius: 0.09, probes: PROBE, onProgress: prog('vertices + probes') });
  vIrr = o2.irr; vDir = o2.dir; probes = o2.probes; log('vertex bake done', JSON.stringify(o2.stats));
}
// gutters: spread chart edges into the unassigned texels between charts
for (let pass = 0; pass < 2; pass++) {
  const add = [];
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const t = y * LW + x; if (lmSet[t]) continue; let w = 0; const acc = [0, 0, 0, 0, 0, 0];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= LW || yy >= LH) continue; const q = yy * LW + xx; if (lmSet[q] !== 1) continue; w++; for (let a = 0; a < 3; a++) { acc[a] += lmIrr[q * 3 + a]; acc[3 + a] += lmDir[q * 3 + a]; } }
    if (w) { for (let a = 0; a < 3; a++) { lmIrr[t * 3 + a] = acc[a] / w; lmDir[t * 3 + a] = acc[3 + a] / w; } add.push(t); }
  }
  for (const t of add) lmSet[t] = 1;
}

// ---- pack ------------------------------------------------------------------------------
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function half(v) { // float -> IEEE half
  f32[0] = Math.min(65000, Math.max(0, v)); const x = u32[0], e = (x >> 23) & 0xff, m = x & 0x7fffff;
  if (e < 113) return e < 103 ? 0 : ((m | 0x800000) >> (126 - e)); if (e > 142) return 0x7bff; return ((e - 112) << 10) | (m >> 13);
}
const chunks = []; let off = 0;
const put = (ta) => { const o = off, by = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); chunks.push(by); off += by.length; const pad = (4 - (off & 3)) & 3; if (pad) { chunks.push(new Uint8Array(pad)); off += pad; } return o; };
const r3 = (v) => +v.toFixed(3);
const meta = {
  version: 2, groups: [], zones: zonesMeta, baked: !!probes,
  colliders: b.colliders.map((c) => c.map(r3)),
  floors: b.floors.map((f) => [r3(f.x0), r3(f.z0), r3(f.x1), r3(f.z1), r3(f.ya), r3(f.yb), f.ax, f.surf]),
  grids: b.grids, waters: b.waters, places: b.places, probes: null, lightmap: null,
};
// scanned-model textures used by this build: one atlas slot each (world/models.js packSlots; loaded by src/world.js)
if (lib.models) { const slots = lib.models.textureSlots(); if (slots.length) { const pk = lib.models.packSlots(slots); meta.models = { pages: pk.pages, slots: slots.map((s, i) => ({ tex: s.tex, px: s.px, alpha: s.alpha, repeat: s.repeat, rect: pk.rects[i] })) }; log('model textures:', slots.length, 'slots on', pk.pages, 'atlas page(s)'); } }
let so = 0;
groups.forEach((g, gi) => {
  const n = g.pos.length / 3; if (!n) { meta.groups.push({ name: names[gi], verts: 0, tris: 0 }); return; }
  const nrm = new Int8Array(n * 4), mt = new Uint8Array(n * 4), light = new Uint16Array(n * 4), ldir = new Int8Array(n * 4), isLit = lit.includes(gi);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) { nrm[i * 4 + c] = Math.round(g.nrm[i * 3 + c] * 127); mt[i * 4 + 1 + c] = g.tint[i * 3 + c]; }
    mt[i * 4] = g.mat[i];
    if (isLit) for (let c = 0; c < 3; c++) { light[i * 4 + c] = half(vIrr[(so + i) * 3 + c]); ldir[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, vDir[(so + i) * 3 + c])) * 127); }
  }
  if (isLit) so += n;
  meta.groups.push({ name: names[gi], verts: n, tris: g.idx.length / 3, ranges: g.ranges, pos: put(g.pos), nrm: put(nrm), uv: put(g.uv), lm: put(g.lm), mt: put(mt), light: put(light), ldir: put(ldir), idx: put(g.idx) });
});
if (probes) { const h = new Uint16Array(probes.length); for (let i = 0; i < probes.length; i++) h[i] = half(probes[i]); meta.probes = { ...PROBE, data: put(h) }; }
{ // light map: RGBE irradiance + signed-byte dominant direction
  // shared-exponent RGB9E5: 4 bytes a texel, filterable, plenty of range for deep shade next to bounced sun
  const n = LW * LH, rgbe = new Uint32Array(n), dir = new Uint8Array(n * 4);
  for (let t = 0; t < n; t++) {
    const r = Math.min(65408, Math.max(0, lmIrr[t * 3])), g = Math.min(65408, Math.max(0, lmIrr[t * 3 + 1])), bl = Math.min(65408, Math.max(0, lmIrr[t * 3 + 2])), m = Math.max(r, g, bl);
    let ep = Math.max(-16, Math.floor(Math.log2(Math.max(m, 1e-12)))) + 16; let den = Math.pow(2, ep - 24);
    if (Math.floor(m / den + 0.5) === 512) { ep++; den *= 2; }
    rgbe[t] = ((ep << 27) | (Math.floor(bl / den + 0.5) << 18) | (Math.floor(g / den + 0.5) << 9) | Math.floor(r / den + 0.5)) >>> 0;
    for (let a = 0; a < 3; a++) dir[t * 4 + a] = Math.round((Math.max(-1, Math.min(1, lmDir[t * 3 + a])) * 0.5 + 0.5) * 255);
    dir[t * 4 + 3] = 255;
  }
  meta.lightmap = { w: LW, h: LH, irr: put(rgbe), dir: put(dir) };
}
const bin = Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength)));
fs.mkdirSync(outDir, { recursive: true });
const gz = zlib.gzipSync(bin, { level: quick ? 4 : 9 });
// GitHub and phones both prefer modest files: ship the stream in parts of at most 40 MB
for (const f of fs.readdirSync(outDir)) if (/^world\.(bin\.gz|\d+\.bin)$/.test(f)) fs.unlinkSync(path.join(outDir, f));
const PART = 40e6; meta.parts = []; meta.gz = gz.length;
for (let o = 0, i = 0; o < gz.length; o += PART, i++) { const name = 'world.' + i + '.bin'; fs.writeFileSync(path.join(outDir, name), gz.subarray(o, Math.min(gz.length, o + PART))); meta.parts.push(name); }
meta.bytes = bin.length; meta.build = Date.now().toString(36);
fs.writeFileSync(path.join(outDir, 'world.json'), JSON.stringify(meta));
log(`wrote ${path.relative(root, outDir)}/world.bin.gz ${(gz.length / 1e6).toFixed(1)} MB (raw ${(bin.length / 1e6).toFixed(1)} MB), ${meta.colliders.length} colliders, ${meta.floors.length} floors, ${meta.places.length} places`);
