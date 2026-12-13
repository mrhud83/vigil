// tools/bake-test.mjs — self-test + benchmark for tools/bake.mjs.   node tools/bake-test.mjs [--no-bench]
import { bake } from './bake.mjs';
import { skyRadiance, SUN_DIR, SUN_E } from '../world/defs.js';

// ---- tiny mesh builder -----------------------------------------------------------------------
class Mesh {
  constructor() { this.p = []; this.i = []; this.alb = []; this.fl = []; this.sp = []; this.sn = []; }
  // rectangle: centre c, unit normal N, edge vector U (length = width, perpendicular to N), height h.
  // Front face = N. Subdivided into cells of size <= cell. If samples, adds its vertices as samples.
  rect(c, N, U, h, albedo, { cell = 1e9, samples = false, flags = 0, sampleIf = null } = {}) {
    const w = Math.hypot(...U), u = U.map((x) => x / w);
    const v = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]]; // N x U
    const nu = Math.max(1, Math.ceil(w / cell - 1e-9)), nv = Math.max(1, Math.ceil(h / cell - 1e-9));
    const base = this.p.length / 3;
    for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
      const s = a / nu * w - w / 2, t = b / nv * h - h / 2;
      const q = [0, 1, 2].map((k) => c[k] + u[k] * s + v[k] * t);
      this.p.push(...q);
      if (samples && (!sampleIf || sampleIf(q))) { this.sp.push(...q); this.sn.push(...N); }
    }
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) {
      const i0 = base + b * (nu + 1) + a, i1 = i0 + 1, i2 = i0 + nu + 2, i3 = i0 + nu + 1;
      this.i.push(i0, i1, i2, i0, i2, i3);
      this.alb.push(...albedo, ...albedo); this.fl.push(flags, flags);
    }
    return this;
  }
  // axis-aligned box [x0,x1]x[y0,y1]x[z0,z1]; inward=true for room interiors. skip: e.g. '+y-y'
  box(mn, mx, albedo, { inward = false, skip = '', ...o } = {}) {
    const c = [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2), e = [0, 1, 2].map((k) => mx[k] - mn[k]);
    for (let ax = 0; ax < 3; ax++) for (const sgn of [1, -1]) {
      if (skip.includes((sgn > 0 ? '+' : '-') + 'xyz'[ax])) continue;
      const N = [0, 0, 0]; N[ax] = inward ? -sgn : sgn;
      const fc = c.slice(); fc[ax] = sgn > 0 ? mx[ax] : mn[ax];
      const ua = (ax + 1) % 3, va = (ax + 2) % 3, U = [0, 0, 0]; U[ua] = e[ua];
      this.rect(fc, N, U, e[va], albedo, o);
    }
    return this;
  }
  input(extra) {
    return { pos: new Float32Array(this.p), idx: new Uint32Array(this.i), triAlbedo: new Float32Array(this.alb),
      triFlags: new Uint8Array(this.fl), samplePos: new Float32Array(this.sp), sampleNrm: new Float32Array(this.sn),
      sunDir: [0, 1, 0], sunE: [0, 0, 0], sunAngularRadius: 0.02, sky: (d, o) => { o[0] = o[1] = o[2] = 0; return o; },
      samples: 768, bounces: 4, threads: 10, denoiseRadius: 0.18, ...extra };
  }
}
const white = (d, o) => { o[0] = o[1] = o[2] = 1; return o; };
const black = (d, o) => { o[0] = o[1] = o[2] = 0; return o; };
const lum = (a, i) => 0.2126 * a[i * 3] + 0.7152 * a[i * 3 + 1] + 0.0722 * a[i * 3 + 2];
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
let failures = 0;
function check(name, ok, info = '') { console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); if (!ok) failures++; }
const f3 = (x) => x.toFixed(3);
const near = (sp, i, x, y, z, e = 1e-4) => Math.abs(sp[i * 3] - x) < e && Math.abs(sp[i * 3 + 1] - y) < e && Math.abs(sp[i * 3 + 2] - z) < e;

// ---- 1a. furnace-ish box with a ceiling hole -------------------------------------------------
async function testBox() {
  console.log('1a. closed 4x4x4 box, albedo 0.5, 1x1 ceiling hole, white sky');
  const m = new Mesh(), A = [0.5, 0.5, 0.5];
  m.box([-2, 0, -2], [2, 4, 2], A, { inward: true, skip: '+y' });
  const D = [0, -1, 0];
  m.rect([0, 4, -1.25], D, [4, 0, 0], 1.5, A).rect([0, 4, 1.25], D, [4, 0, 0], 1.5, A)
   .rect([-1.25, 4, 0], D, [1.5, 0, 0], 1, A).rect([1.25, 4, 0], D, [1.5, 0, 0], 1, A);
  // floor samples on a 16x16 grid (offset from the edges), normal up
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { m.sp.push(-1.875 + a * 0.25, 0, -1.875 + b * 0.25); m.sn.push(0, 1, 0); }
  const out = await bake(m.input({ sky: white, samples: 8192, denoiseRadius: 0 }));
  const L = (a, b) => lum(out.irr, a * 16 + b);
  let finite = true; for (const x of out.irr) if (!Number.isFinite(x) || x < 0) finite = false;
  check('finite & non-negative', finite);
  const q = [[0, 0], [8, 0], [0, 8], [8, 8]].map(([a0, b0]) => { const v = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) v.push(L(a0 + a, b0 + b)); return mean(v); });
  const qm = mean(q), qd = Math.max(...q.map((x) => Math.abs(x / qm - 1)));
  check('quadrant symmetry within 3%', qd < 0.03, q.map(f3).join(' '));
  let sd = 0, cnt = 0; // mirror symmetry per sample (x <-> -x, x <-> z), averaged
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { sd += Math.abs(L(a, b) - L(15 - a, b)) + Math.abs(L(a, b) - L(b, a)); cnt += 2; }
  check('per-sample mirror difference < 6% of mean', sd / cnt / qm < 0.06, f3(sd / cnt / qm));
  const centre = mean([L(7, 7), L(7, 8), L(8, 7), L(8, 8)]), corner = mean([L(0, 0), L(15, 0), L(0, 15), L(15, 15)]);
  let maxL = 0, maxAt = -1; for (let s = 0; s < 256; s++) if (lum(out.irr, s) > maxL) { maxL = lum(out.irr, s); maxAt = s; }
  const ma = (maxAt / 16) | 0, mb = maxAt % 16;
  check('brightest under the hole', centre > 1.5 * corner && ma >= 6 && ma <= 9 && mb >= 6 && mb <= 9, `centre ${f3(centre)} corner ${f3(corner)} max@(${ma},${mb})`);
  // smoothness: neighbouring samples differ little
  let jump = 0; for (let a = 0; a < 15; a++) for (let b = 0; b < 16; b++) jump = Math.max(jump, Math.abs(L(a, b) - L(a + 1, b)) / qm);
  check('smooth (max neighbour jump < 20% of mean)', jump < 0.2, f3(jump));
  console.log(`     ${out.stats.rays} rays, ${out.stats.seconds.toFixed(2)} s, ${out.stats.mraysPerSec.toFixed(2)} Mray/s`);
}

// ---- 1b. open floor under a uniform sky ------------------------------------------------------
async function testOpen() {
  console.log('1b. open floor quad, uniform sky radiance 1');
  const m = new Mesh();
  m.rect([0, 0, 0], [0, 1, 0], [400, 0, 0], 400, [0.5, 0.5, 0.5]);
  for (let k = 0; k < 20; k++) { m.sp.push(k * 0.37 - 3, 0, k * 0.21 - 2); m.sn.push(0, 1, 0); }
  m.sp.push(0, 0, 0); m.sn.push(0, 1, 0); // two identical samples: exercises dedupe
  m.sp.push(0, 0, 0); m.sn.push(0, 1, 0);
  // probes at (0,0.15,0) and (0,1,0): mean radiance = 0.5*1 (sky) + 0.5*0.5 (floor) = 0.75;
  // validity: rays within 60 deg of straight down hit the floor within 0.3 m from y=0.15 -> 0.75
  const probes = { min: [-1, -0.275, -1], max: [1, 1.425, 1], dims: [1, 2, 1], samples: 4096 };
  const out = await bake(m.input({ sky: white, probes }));
  const P = out.probes;
  check('probes: mean radiance 0.75 +-2%', Math.abs(P[0] / 0.75 - 1) < 0.02 && Math.abs(P[4] / 0.75 - 1) < 0.02, `${f3(P[0])} ${f3(P[4])}`);
  check('probes: validity 0.75 / 1.0', Math.abs(P[3] - 0.75) < 0.02 && P[7] === 1, `${f3(P[3])} ${f3(P[7])}`);
  const n = out.irr.length / 3;
  let irrErr = 0, dErr = 0;
  for (let s = 0; s < n; s++) {
    for (let k = 0; k < 3; k++) irrErr = Math.max(irrErr, Math.abs(out.irr[s * 3 + k] - 1));
    dErr = Math.max(dErr, Math.abs(out.dir[s * 3]), Math.abs(out.dir[s * 3 + 1] - 2 / 3), Math.abs(out.dir[s * 3 + 2]));
  }
  check('irr = 1 +-2%', irrErr < 0.02, `max err ${irrErr.toExponential(2)}`);
  check('dir = (0, 0.667, 0) +-0.02', dErr < 0.02, `dir[0] = ${[...out.dir.slice(0, 3)].map(f3).join(',')}`);
  check('dedupe', out.stats.uniqueSamples === 21, `unique ${out.stats.uniqueSamples} of ${n}`);
}

// ---- 2. sun bounce off a floor onto a wall ---------------------------------------------------
async function testSunBounce() {
  console.log('2. floor + vertical white wall, sun at 45 deg, black sky');
  const af = 0.5, E = 3, s = Math.SQRT1_2;
  const m = new Mesh();
  m.rect([0, 0, 0], [0, 1, 0], [40, 0, 0], 40, [af, af, af]);
  m.rect([0, 0.5, 0], [0, 0, 1], [40, 0, 0], 1, [0.9, 0.9, 0.9]); // wall at z=0, facing +z, 1 m tall
  const wallIds = [];
  for (let k = -3; k <= 3; k++) { wallIds.push(m.sp.length / 3); m.sp.push(k * 0.3, 0.03, 0); m.sn.push(0, 0, 1); }
  const farId = m.sp.length / 3; m.sp.push(0, 0, 15); m.sn.push(0, 1, 0);
  const base = { sky: black, sunDir: [0, s, s], sunE: [E, E, E], samples: 1024, denoiseRadius: 0 };
  const single = 0.5 * af * E * s / Math.PI; // wall sees floor over half its hemisphere (cos-weighted 0.5)
  const o0 = await bake(m.input({ ...base, bounces: 0 }));
  const w0 = mean(wallIds.map((i) => o0.irr[i * 3]));
  check('single bounce matches analytic within 5%', Math.abs(w0 / single - 1) < 0.05, `got ${f3(w0)} expected ${f3(single)}`);
  const o4 = await bake(m.input({ ...base, bounces: 4 }));
  const w4 = mean(wallIds.map((i) => o4.irr[i * 3]));
  check('multi-bounce adds wall<->floor interreflection (1.0..1.6x single)', w4 >= w0 * 0.98 && w4 < 1.6 * single, `got ${f3(w4)}`);
  const far = o4.irr[farId * 3];
  check('far floor sample ~0 (direct sun excluded)', far < 0.03 * single, `got ${far.toExponential(2)} (wall ${f3(w4)})`);
  const d = [...o4.dir.slice(wallIds[3] * 3, wallIds[3] * 3 + 3)];
  check('wall dir points down/out (from the floor)', d[1] < -0.3 && d[2] > 0.2, d.map(f3).join(','));
}

// ---- 3. thin wall leak test ------------------------------------------------------------------
async function testLeak() {
  console.log('3. two rooms split by a 0.2 m wall, light only in room A');
  const m = new Mesh(), A = [0.6, 0.6, 0.6];
  const sampleAll = { cell: 0.1, samples: true };
  m.box([-4, 0, -2], [4, 3, 2], A, { inward: true, skip: '+y-y', ...sampleAll });
  m.rect([0, 0, 0], [0, 1, 0], [8, 0, 0], 4, A, sampleAll); // continuous floor under both rooms
  const D = [0, -1, 0]; // ceiling with a 1x1 hole over room A at x in [-2.5,-1.5], z in [-0.5,0.5]
  m.rect([0, 3, -1.25], D, [8, 0, 0], 1.5, A, sampleAll).rect([0, 3, 1.25], D, [8, 0, 0], 1.5, A, sampleAll)
   .rect([-3.25, 3, 0], D, [1.5, 0, 0], 1, A, sampleAll).rect([1.25, 3, 0], D, [5.5, 0, 0], 1, A, sampleAll);
  m.box([-0.1, -0.01, -2.01], [0.1, 3.01, 2.01], A, sampleAll); // partition wall (closed solid)
  const sd = [0.3, 0.9, 0.2], sl = Math.hypot(...sd);
  const out = await bake(m.input({ sky: white, sunDir: sd.map((x) => x / sl), sunE: [8, 8, 8], samples: 512 }));
  const n = out.irr.length / 3, a = [], b = [];
  for (let s = 0; s < n; s++) {
    const x = m.sp[s * 3], nx = m.sn[s * 3];
    // classify by side; samples on the partition faces go by their normal; under-wall floor samples are skipped
    if (Math.abs(x) < 0.1 + 1e-6 && Math.abs(nx) < 0.5) continue;
    const inB = Math.abs(x) <= 0.1 + 1e-6 ? nx > 0 : x > 0;
    (inB ? b : a).push(lum(out.irr, s));
    if (inB && lum(out.irr, s) > 1e-4 && process.env.BAKE_DEBUG) console.log('     leak', [...m.sp.slice(s * 3, s * 3 + 3)].map(f3), [...m.sn.slice(s * 3, s * 3 + 3)], lum(out.irr, s));
  }
  const ma = mean(a), mb = Math.max(...b);
  check('room B ~0 after denoise', mb < 1e-3 * ma, `room A mean ${f3(ma)}, room B max ${mb.toExponential(2)} over ${b.length} samples; invalid ${out.stats.invalidSamples}`);
}

// ---- 4. box sunk into the floor ----------------------------------------------------------------
async function testEmbedded() {
  console.log('4. box sunk 5 cm into a floor, uniform sky');
  const m = new Mesh(), A = [0.5, 0.5, 0.5];
  m.rect([0, 0, 0], [0, 1, 0], [6, 0, 0], 6, A, { cell: 0.05, samples: true });
  const nFloor = m.sp.length / 3;
  m.box([-0.55, -0.05, -0.55], [0.45, 0.95, 0.45], A, { cell: 0.1, samples: true, skip: '-y' });
  m.box([-0.55, -0.05, -0.55], [0.45, 0.95, 0.45], A, { skip: '+x-x+y+z-z' }); // bottom: geometry only
  const out = await bake(m.input({ sky: white, samples: 512 }));
  const n = out.irr.length / 3, sp = m.sp;
  let finite = true; for (const x of out.irr) if (!Number.isFinite(x)) finite = false;
  check('finite', finite);
  check('invalid samples detected', out.stats.invalidSamples > 0, `${out.stats.invalidSamples} invalid of ${out.stats.uniqueSamples}`);
  const I = (s) => lum(out.irr, s);
  const near10 = [], far1m = [], inside = [], below = [], above = [];
  for (let s = 0; s < n; s++) {
    const x = sp[s * 3], y = sp[s * 3 + 1], z = sp[s * 3 + 2];
    if (s < nFloor) {
      if (Math.abs(x - 0.55) < 1e-4 && z > -0.3 && z < 0.2) near10.push(I(s));
      if (Math.abs(x - 1.45) < 1e-4 && z > -0.3 && z < 0.2) far1m.push(I(s));
      if (x > -0.5 && x < 0.4 && z > -0.5 && z < 0.4) inside.push(I(s));
    } else if (Math.abs(sp[s * 3 + 1] + 0.05) < 1e-4 && m.sn[s * 3 + 1] === 0) below.push(I(s));
    else if (Math.abs(y - 0.05) < 1e-4 && m.sn[s * 3 + 1] === 0) above.push(I(s));
  }
  const n10 = mean(near10), f1 = mean(far1m);
  check('floor 10 cm outside within 35% of 1 m away', Math.abs(n10 / f1 - 1) < 0.35, `10cm ${f3(n10)} vs 1m ${f3(f1)} (min 10cm ${f3(Math.min(...near10))})`);
  check('footprint samples filled (no black)', Math.min(...inside) > 0.4 * f1, `min ${f3(Math.min(...inside))} mean ${f3(mean(inside))}`);
  const bm = mean(below), am = mean(above);
  check('box vertices below floor match those just above (no splotch)', Math.abs(bm / am - 1) < 0.35, `below ${f3(bm)} above ${f3(am)} (range ${f3(Math.min(...below))}..${f3(Math.max(...below))})`);
  const out3 = await bake(m.input({ sky: white, samples: 512, threads: 3 }));
  let same = out3.irr.length === out.irr.length;
  for (let k = 0; same && k < out.irr.length; k++) if (out.irr[k] !== out3.irr[k] || out.dir[k] !== out3.dir[k]) same = false;
  check('deterministic across thread counts (10 vs 3)', same);
}

// ---- 5. throughput benchmark -------------------------------------------------------------------
async function bench() {
  console.log('5. benchmark: ~500k triangles (room + clutter), 100k samples @ 256 spp, defs.js sky+sun');
  const m = new Mesh(), A = [0.55, 0.5, 0.45];
  m.box([-10, 0, -10], [10, 6, 10], A, { inward: true, skip: '+y', cell: 0.1 });
  const D = [0, -1, 0]; // roof with a 6x6 skylight
  m.rect([0, 6, -6.5], D, [20, 0, 0], 7, A, { cell: 0.1 }).rect([0, 6, 6.5], D, [20, 0, 0], 7, A, { cell: 0.1 })
   .rect([-6.5, 6, 0], D, [7, 0, 0], 6, A, { cell: 0.1 }).rect([6.5, 6, 0], D, [7, 0, 0], 6, A, { cell: 0.1 });
  let seed = 12345; const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  // clutter: rotated cubes (12 tris each)
  while (m.i.length / 3 < 500000) {
    const cx = r() * 19 - 9.5, cz = r() * 19 - 9.5, sz = 0.05 + r() * 0.35, cy = r() < 0.6 ? sz / 2 : r() * 5.5 + 0.2;
    const ang = r() * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang), base = m.p.length / 3, h = sz / 2;
    for (let k = 0; k < 8; k++) { const x = (k & 1 ? h : -h), y = (k & 2 ? h : -h), z = (k & 4 ? h : -h); m.p.push(cx + x * ca - z * sa, cy + y, cz + x * sa + z * ca); }
    // faces (outward, CCW): -x 0,4,6,2 | +x 1,3,7,5 | -y 0,1,5,4 | +y 2,6,7,3 | -z 0,2,3,1 | +z 4,5,7,6
    for (const [a, b, c, d] of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) {
      m.i.push(base + a, base + b, base + c, base + a, base + c, base + d);
      const g = 0.2 + r() * 0.6; m.alb.push(g, g * 0.9, g * 0.8, g, g * 0.9, g * 0.8); m.fl.push(r() < 0.1 ? 2 : 0, 0);
    }
  }
  // samples: centroids of random triangles with their geometric normals
  const nT = m.i.length / 3;
  for (let k = 0; k < 100000; k++) {
    const t = (r() * nT) | 0, [a, b, c] = [m.i[t * 3], m.i[t * 3 + 1], m.i[t * 3 + 2]];
    const P = (v, j) => m.p[v * 3 + j];
    const e1 = [0, 1, 2].map((j) => P(b, j) - P(a, j)), e2 = [0, 1, 2].map((j) => P(c, j) - P(a, j));
    const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...nn);
    m.sp.push(...[0, 1, 2].map((j) => (P(a, j) + P(b, j) + P(c, j)) / 3)); m.sn.push(nn[0] / l, nn[1] / l, nn[2] / l);
  }
  console.log(`     ${nT} triangles, ${m.sp.length / 3} samples`);
  let last = -1;
  const out = await bake(m.input({ sky: skyRadiance, sunDir: SUN_DIR, sunE: SUN_E, samples: 256, bounces: 4,
    probes: { min: [-9, 0.5, -9], max: [9, 5.5, 9], dims: [8, 4, 8], samples: 256 },
    onProgress: (f) => { const p = Math.floor(f * 10); if (p !== last) { last = p; process.stdout.write(`${p * 10}% `); } } }));
  console.log();
  const st = out.stats;
  let finite = true; for (const x of out.irr) if (!Number.isFinite(x)) finite = false;
  for (const x of out.probes) if (!Number.isFinite(x)) finite = false;
  check('finite', finite);
  console.log(`     BVH ${st.bvhSeconds.toFixed(2)} s, trace ${st.traceSeconds.toFixed(2)} s, total ${st.seconds.toFixed(2)} s, ${(st.rays / 1e6).toFixed(1)} M rays, ` +
    `${st.mraysPerSec.toFixed(2)} M rays/s on ${st.threads} threads, invalid ${st.invalidSamples}/${st.uniqueSamples}`);
  const pl = Array.from({ length: out.probes.length / 4 }, (_, i) => 0.2126 * out.probes[i * 4] + 0.7152 * out.probes[i * 4 + 1] + 0.0722 * out.probes[i * 4 + 2]);
  console.log(`     mean irr ${f3(mean(Array.from({ length: 1000 }, (_, i) => lum(out.irr, i * 100))))}, probe lum min/mean/max ${f3(Math.min(...pl))}/${f3(mean(pl))}/${f3(Math.max(...pl))}, mean validity ${f3(mean(Array.from({ length: pl.length }, (_, i) => out.probes[i * 4 + 3])))}`);
}

await testOpen();
await testBox();
await testSunBounce();
await testLeak();
await testEmbedded();
if (!process.argv.includes('--no-bench')) await bench();
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASS');
process.exit(failures ? 1 : 0);
