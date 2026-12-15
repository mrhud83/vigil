// src/flight.js — the second experience: board the flyer, lift out through the opening, and fly the open desert.
// It has its own renderer and its own world (nothing here is baked): an endless terrain of dune seas and rock highlands
// drawn as nested rings of grid that follow the eye, the scanned rock standing as cliffs, the flyer with its wings out and
// beating, a cabin to sit in, dust thrown up near the ground, and a flight model that is never quite still.
// Metres everywhere. The hall's own page (src/main.js) owns the frame loop and the controls and calls frame() here.
import * as THREE from '../vendor/three.module.min.js';
import { Builder } from '../world/kit.js';
import { makeLib } from '../world/lib.js';
import { thopter } from '../world/thopter.js';
import { canyon, canyonSurface, canyonEnv } from '../world/canyon.js';
import { H as HALL, MATS, SUN_DIR as HALL_SUN } from '../world/defs.js';

const TAU = Math.PI * 2, YTOP = HALL.Y_TOP, R_RIM = HALL.R_GROUND;
// the sun out here stands lower than the hall's noon: long shadows on the dunes
const SUN = (() => { const az = Math.atan2(HALL_SUN[2], HALL_SUN[0]), el = 33 * Math.PI / 180; return new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); })();
const MIDA = Math.atan2(-HALL_SUN[2], -HALL_SUN[0]);
const MID = (() => { const l = Math.hypot(SUN.x, SUN.z); return [-SUN.x / l, -SUN.z / l]; })();   // the side the cliffs stand on
const START = { x: -3.2, z: 1.4, yaw: Math.atan2(0.887, 0.461) };

// ---------------------------------------------------------------------------------------------- noise shared by GPU and CPU
const NZ = 256, noiseData = (() => { let s = 90210; const d = new Uint8Array(NZ * NZ); for (let i = 0; i < d.length; i++) { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; d[i] = ((t ^ (t >>> 14)) >>> 0) & 255; } return d; })();
const nz = (ix, iy) => noiseData[((iy & 255) << 8) | (ix & 255)] / 255;
function n4(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = nz(ix, iy), b = nz(ix + 1, iy), c = nz(ix, iy + 1), d = nz(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WX = 0.9439, WZ = 0.3304, BASE = -30;
function dune(x, z, L) { const ph = (x * WX + z * WZ) / L + (n4(x / (L * 2.3) + 3.7, z / (L * 2.3) + 1.9) - 0.5) * 1.7; const f = ph - Math.floor(ph); return f < 0.72 ? Math.sin(1.5708 * f / 0.72) : Math.pow((1 - f) / 0.28, 1.35); }
// everything the ground does except the dunes; returns [height, dune weight, big dune amplitude, small dune amplitude]
function slow(x, z) {
  const r = Math.hypot(x, z), reg = n4(x / 5200 + 3.1, z / 5200 + 8.4), erg = sstep(0.62, 0.40, reg), m = sstep(0.50, 0.66, reg);
  const f = n4(x / 1700 + 20, z / 1700 + 20) * 0.6 + n4(x / 640 + 31, z / 640 + 31) * 0.28 + n4(x / 210 + 9, z / 210 + 9) * 0.12;
  let ter = f * 5; const tf = ter - Math.floor(ter); ter = (Math.floor(ter) + sstep(0.55, 0.95, tf)) / 5;
  const canyon = sstep(0.03, 0.12, Math.abs(n4(x / 1500 + 40, z / 1500 + 40) - 0.5));
  const rock = (90 + 430 * ter) * (0.22 + 0.78 * canyon), flat = 9 * n4(x / 300 + 2, z / 300 + 2);
  let h = BASE + (1 - erg) * flat * (1 - m) + m * rock;
  // the massif the hall is cut into: a level shelf round the opening, rising behind it where the cliffs stand
  const shelf = sstep(1500, 300, r), cb = (x * MID[0] + z * MID[1]) / (r + 1e-3), back = Math.max(0, cb), q = r * sstep(-0.45, -0.1, cb);
  // the ground steps up behind each bench of the cliff, so the scanned faces are the edges of real terraces
  const rise = 0.45 * canyonEnv(Math.atan2(z, x), MIDA) * sstep(150, 300, r) + 0 * q;
  const home = YTOP + rise * (0.92 + 0.16 * n4(x / 420 + 5, z / 420 + 5)) - sstep(180, 560, r) * (1 - back) * 40;
  h = h + (home - h) * shelf;
  const e = erg * (1 - shelf), amp = 0.35 + 0.65 * n4(x / 2600 + 11, z / 2600 + 11);
  return [h, e, e * 95 * amp, e * 17 * (0.4 + 0.6 * n4(x / 700 + 5, z / 700 + 5))];
}
export function ground(x, z) { const s = slow(x, z); return s[0] + s[2] * dune(x, z, 1100) + s[3] * dune(x + 300, z + 300, 210); }

const GLSL_COMMON = /* glsl */`
uniform vec3 uSun; uniform vec3 uCam; uniform float uTime; uniform sampler2D uNz;
float nzf(ivec2 i){ return texelFetch(uNz, i & 255, 0).r; }
float n4(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); ivec2 I = ivec2(i);
  float a = nzf(I), b = nzf(I + ivec2(1, 0)), c = nzf(I + ivec2(0, 1)), d = nzf(I + ivec2(1, 1)); return a + (b - a) * f.x + (c - a) * f.y + (a - b - c + d) * f.x * f.y; }
const vec2 WIND = vec2(${WX}, ${WZ});
float cEnv(float a){ float c = cos(a - ${MIDA.toFixed(5)}), h = 150.0 + 120.0 * pow(max(0.0, c), 0.8) - 55.0 * pow(max(0.0, -c), 0.7);
  float d = a - ${(MIDA + 1.72).toFixed(5)}; d = atan(sin(d), cos(d)); h *= 1.0 - 0.74 * exp(-d * d / 0.09); d = a - ${(MIDA - 1.45).toFixed(5)}; d = atan(sin(d), cos(d)); h *= 1.0 - 0.66 * exp(-d * d / 0.0576); return h; }
float dune(vec2 p, float L){ float ph = dot(p, WIND) / L + (n4(p / (L * 2.3) + vec2(3.7, 1.9)) - 0.5) * 1.7; float f = fract(ph); return f < 0.72 ? sin(1.5708 * f / 0.72) : pow((1.0 - f) / 0.28, 1.35); }
vec3 skyCol(vec3 d){
  float mu = max(dot(d, uSun), 0.0), h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(vec3(1.02, 0.86, 0.63), vec3(0.50, 0.50, 0.47), pow(h, 0.42));          // dust-laden horizon to a pale high sky
  c += vec3(1.5, 1.15, 0.72) * pow(mu, 6.0) * 0.32 + vec3(2.0, 1.7, 1.2) * pow(mu, 48.0) * 0.5;
  return c * 1.25;
}
vec3 fogged(vec3 col, vec3 P){
  vec3 v = P - uCam; float d = length(v); vec3 dir = v / d; float c = 1.0 / 1500.0, dy = dir.y;
  float path = abs(dy) < 1e-4 ? d : (1.0 - exp(-c * dy * d)) / (c * dy);
  float f = 1.0 - exp(-0.000085 * exp(-c * max(uCam.y, -200.0)) * path);
  return mix(col, skyCol(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.3 + 0.02, dir.z))) * 0.92, clamp(f, 0.0, 1.0));
}
vec3 lit(vec3 alb, vec3 N, float shadow){
  float ndl = max(dot(N, uSun), 0.0);
  vec3 amb = mix(vec3(0.30, 0.24, 0.17), vec3(0.42, 0.42, 0.40), N.y * 0.5 + 0.5);    // warm bounce from the sand below, cool sky above
  return alb * (vec3(3.3, 2.9, 2.3) * ndl * shadow + amb * 1.15);
}`;

// ---------------------------------------------------------------------------------------------- the ground
function terrainMesh(U, levels, mobile) {
  const N = 96, pos = [], lv = [], li = [], idx = [];
  for (let L = 0; L < levels; L++) {
    const cell = 3 * Math.pow(2, L), base = pos.length / 3, hole = L > 0 ? N / 4 + 2 : -1;   // each ring laps two cells under the finer one inside it
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const edge = L === levels - 1 && (i === 0 || j === 0 || i === N || j === N);
      pos.push((i - N / 2) * cell, edge ? -1 : 0, (j - N / 2) * cell); lv.push(cell); li.push(L);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (L > 0 && i >= hole && i < N - hole && j >= hole && j < N - hole) continue;
      const a = base + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCell', new THREE.Float32BufferAttribute(lv, 1)); g.setAttribute('aLv', new THREE.Float32BufferAttribute(li, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: /* glsl */`
${GLSL_COMMON}
attribute float aCell; attribute float aLv; varying vec3 vP; varying vec2 vG; varying vec3 vD; varying float vShelf;
vec4 slow(vec2 p){
  float r = length(p), reg = n4(p / 5200.0 + vec2(3.1, 8.4)), erg = 1.0 - smoothstep(0.40, 0.62, reg), m = smoothstep(0.50, 0.66, reg);
  float f = n4(p / 1700.0 + 20.0) * 0.6 + n4(p / 640.0 + 31.0) * 0.28 + n4(p / 210.0 + 9.0) * 0.12;
  float ter = f * 5.0, tf = fract(ter); ter = (floor(ter) + smoothstep(0.55, 0.95, tf)) / 5.0;
  float canyon = smoothstep(0.03, 0.12, abs(n4(p / 1500.0 + 40.0) - 0.5));
  float rock = (90.0 + 430.0 * ter) * (0.22 + 0.78 * canyon), flt = 9.0 * n4(p / 300.0 + 2.0);
  float h = ${BASE.toFixed(1)} + (1.0 - erg) * flt * (1.0 - m) + m * rock;
  float shelf = 1.0 - smoothstep(300.0, 1500.0, r), cb = dot(p, vec2(${MID[0].toFixed(5)}, ${MID[1].toFixed(5)})) / (r + 1e-3), back = max(0.0, cb), q = r * smoothstep(-0.45, -0.1, cb);
  float rise = 0.45 * cEnv(atan(p.y, p.x)) * smoothstep(150.0, 300.0, r) + 0.0 * q;
  float home = ${YTOP.toFixed(2)} + rise * (0.92 + 0.16 * n4(p / 420.0 + 5.0)) - smoothstep(180.0, 560.0, r) * (1.0 - back) * 40.0;
  h = mix(h, home, shelf);
  float e = erg * (1.0 - shelf), amp = 0.35 + 0.65 * n4(p / 2600.0 + 11.0);
  return vec4(h, e, e * 95.0 * amp, e * 17.0 * (0.4 + 0.6 * n4(p / 700.0 + 5.0)));
}
void main(){
  float snap = aCell * 2.0; vec2 p = position.xz + floor(uCam.xz / snap) * snap;
  vec4 s = slow(p); float e = max(aCell, 2.0);
  float hx = slow(p + vec2(e, 0.0)).x, hz = slow(p + vec2(0.0, e)).x;
  float h = s.x + s.z * dune(p, 1100.0) + s.w * dune(p + 300.0, 210.0);
  if (position.y < -0.5) h -= aCell * 1.6;
  vP = vec3(p.x, h, p.y); vG = vec2(hx - s.x, hz - s.x) / e; vD = s.yzw; vShelf = 1.0 - smoothstep(300.0, 1500.0, length(p));
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  gl_Position.z += aLv * 0.000012 * gl_Position.w;                           // where rings overlap the finer one is drawn
}`, fragmentShader: /* glsl */`
${GLSL_COMMON}
varying vec3 vP; varying vec2 vG; varying vec3 vD; varying float vShelf;
float hd(vec2 p){ return vD.y * dune(p, 1100.0) + vD.z * dune(p + 300.0, 210.0); }
void main(){
  vec2 p = vP.xz; float r = length(p); if (r < ${R_RIM.toFixed(2)}) discard;       // the opening of the hall
  float dist = length(vP - uCam), e = clamp(dist * 0.004, 0.6, 30.0);
  float h0 = hd(p); vec2 gd = vec2(hd(p + vec2(e, 0.0)) - h0, hd(p + vec2(0.0, e)) - h0) / e;
  vec2 g = vG + gd; vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float slope = 1.0 - N.y, rockSlope = 1.0 - normalize(vec3(-vG.x, 1.0, -vG.y)).y;
  // sand: pale where the wind packs it, warmer in the lee; rock: banded by its beds, darker in the breaks
  float crest = dune(p, 1100.0), fine = n4(p * 0.05) * 0.6 + n4(p * 0.31) * 0.4;
  vec3 sand = mix(vec3(0.60, 0.43, 0.26), vec3(0.72, 0.56, 0.36), crest * 0.6 + fine * 0.4);
  float bed = n4(vec2(vP.y * 0.055 + n4(p / 260.0) * 3.0, dot(p, vec2(0.0011, 0.0017))));
  vec3 rock = mix(vec3(0.44, 0.34, 0.23), vec3(0.62, 0.50, 0.34), bed) * (0.82 + 0.36 * n4(p * 0.02 + 50.0));
  float isRock = smoothstep(0.10, 0.30, rockSlope + (1.0 - vD.x) * 0.02 * n4(p / 40.0)) * (1.0 - smoothstep(0.0, 0.25, vD.x) * 0.85);
  isRock = max(isRock, vShelf * smoothstep(0.03, 0.14, rockSlope));
  vec3 alb = mix(sand, rock, isRock);
  // wind ripples near the eye, grain everywhere
  float near = 1.0 - smoothstep(20.0, 160.0, dist);
  if (near > 0.0 && isRock < 0.9) { float ph = dot(p, WIND) * 22.0 + n4(p * 0.6) * 5.0; N = normalize(N + vec3(WIND.x, 0.0, WIND.y) * cos(ph) * 0.16 * near * (1.0 - isRock)); alb *= 1.0 + 0.05 * sin(ph) * near; }
  N = normalize(N + (vec3(n4(p * 0.9), 0.0, n4(p * 0.9 + 17.0)) - 0.5) * 0.10 * (0.3 + isRock));
  // the dunes shade one another: march a little way towards the sun
  float sh = 1.0;
#ifdef SHADOWS
  if (vD.x > 0.02) { vec2 sd = normalize(uSun.xz); float tn = uSun.y / length(uSun.xz), t = 0.0;
    for (int i = 0; i < 4; i++) { t += 28.0 * float(i + 1); float dh = hd(p + sd * t) - (h0 + tn * t); sh = min(sh, 1.0 - smoothstep(-4.0, 6.0, dh)); } }
#endif
  vec3 col = lit(alb, N, sh);
  col += vec3(1.0, 0.9, 0.7) * pow(max(dot(reflect(-uSun, N), normalize(uCam - vP)), 0.0), 60.0) * 0.25 * sh * (1.0 - isRock);   // glint off packed sand
  gl_FragColor = vec4(fogged(col, vP), 1.0);
}` });
  if (!mobile) m.defines = { SHADOWS: 1 };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

// ---------------------------------------------------------------------------------------------- scanned rock
function decodeModel(buf) {
  const dv = new DataView(buf); let o = 8; const nv = dv.getUint32(o, true), nt = dv.getUint32(o + 4, true); o += 8;
  const f = []; for (let i = 0; i < 10; i++) { f.push(dv.getFloat32(o, true)); o += 4; }
  const ng = dv.getUint32(o, true); o += 4 + ng * 12;
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), lo = [f[0], f[1], f[2]], ext = [f[3] - f[0], f[4] - f[1], f[5] - f[2]];
  for (let i = 0; i < nv * 3; i++) { pos[i] = lo[i % 3] + dv.getUint16(o, true) / 65535 * ext[i % 3]; o += 2; }
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) nrm[i * 3 + k] = dv.getInt8(o + k) / 127; o += 4; }
  for (let i = 0; i < nv; i++) { uv[i * 2] = f[6] + dv.getUint16(o, true) / 65535 * (f[8] - f[6]); uv[i * 2 + 1] = f[7] + dv.getUint16(o + 2, true) / 65535 * (f[9] - f[7]); o += 4; }
  const big = nv > 65535, idx = new Uint32Array(nt * 3); for (let i = 0; i < nt * 3; i++) { idx[i] = big ? dv.getUint32(o, true) : dv.getUint16(o, true); o += big ? 4 : 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
// model geometry: the binary file where the host serves one, otherwise the same bytes as base64 text
async function getBin(u) {
  try { const r = await fetch(u + '.bin'); if (r.ok && !/text\/html/.test(r.headers.get('content-type') || '')) return await r.arrayBuffer(); } catch (e) { /* fall through */ }
  const t = await (await fetch(u + '.b64.txt')).text(), bin = atob(t.trim()), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out.buffer;
}
async function rocks(scene, U, mobile, rnd) {
  const ids = ['namaqualand_cliff_01', 'namaqualand_cliff_02', 'namaqualand_boulder_03', 'namaqualand_boulder_06', 'coastal_cliff_04', 'coastal_cliff_01'];
  const tl = new THREE.TextureLoader(), tex = (u, srgb) => new Promise((res) => tl.load(u, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; res(t); }, undefined, () => res(null)));
  const loaded = await Promise.all(ids.map(async (id) => { const [buf, d, n] = await Promise.all([getBin('world/models/' + id), tex('tex/models/' + id + '/m0/d.jpg', true), tex('tex/models/' + id + '/m0/n.jpg', false)]); return { g: decodeModel(buf), d, n }; }));
  const face = (a) => Math.atan2(-Math.cos(a), -Math.sin(a)), mid = Math.atan2(MID[1], MID[0]);
  const list = ids.map(() => []), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const put = (k, x, y, z, yaw, sx, sy = sx, sz = sx, tilt = 0) => { E.set(tilt, yaw, 0, 'YXZ'); Q.setFromEuler(E); list[k].push(M.clone().compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(sx, sy, sz))); };
  // the walls that stand over the opening (as world/exterior.js sets them)
  for (let i = 0; i < 12; i++) { const a = mid + (rnd() - 0.5) * 3.2, r = R_RIM + 12 + rnd() * 30; put(2 + (i & 1), Math.cos(a) * r, YTOP - 0.4, Math.sin(a) * r, rnd() * TAU, 1.6 + rnd() * 4); }
  // out in the desert: cliffs where the rock breaks, boulders shed below them, none two alike in size or turn
  const want = mobile ? [10, 6, 24, 24] : [22, 12, 46, 46], span = 9000;
  for (let tries = 0; tries < 6000 && (list[4].length < want[0] || list[5].length < want[1]); tries++) {
    const x = (rnd() - 0.5) * 2 * span, z = (rnd() - 0.5) * 2 * span; if (Math.hypot(x, z) < 700) continue;
    const e = 30, h = slow(x, z), gx = (slow(x + e, z)[0] - h[0]) / e, gz = (slow(x, z + e)[0] - h[0]) / e, sl = Math.hypot(gx, gz);
    if (sl < 0.35 || h[1] > 0.3) continue;
    const k = rnd() < 0.62 ? 4 : 5; if (list[k].length >= want[k - 4] + 0) continue;
    const sc = 5 + rnd() * 9; put(k, x, h[0] - sc * 2.5, z, Math.atan2(-gx, -gz) + (rnd() - 0.5) * 0.7, sc, sc * (0.8 + rnd() * 0.5), sc);
    for (let j = 0; j < 3 && list[2].length + list[3].length < want[2] + want[3]; j++) { const bx = x - gx / sl * (40 + rnd() * 160) + (rnd() - 0.5) * 120, bz = z - gz / sl * (40 + rnd() * 160) + (rnd() - 0.5) * 120, bs = 3 + rnd() * rnd() * 16; put(2 + (j & 1), bx, ground(bx, bz) - bs * 0.25, bz, rnd() * TAU, bs, bs * (0.7 + rnd() * 0.6), bs, (rnd() - 0.5) * 0.5); }
  }
  loaded.forEach((L, k) => {
    if (!list[k].length) return;
    const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uD: { value: L.d }, uN: { value: L.n } }, vertexShader: /* glsl */`
varying vec3 vP; varying vec3 vN; varying vec2 vUv;
void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: /* glsl */`
${GLSL_COMMON}
uniform sampler2D uD; uniform sampler2D uN; varying vec3 vP; varying vec3 vN; varying vec2 vUv;
void main(){
  vec3 N = normalize(vN); vec3 alb = texture2D(uD, vUv).rgb * vec3(1.0, 0.92, 0.78);
  vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec2 du1 = dFdx(vUv), du2 = dFdy(vUv);
  vec3 dp2p = cross(dp2, N), dp1p = cross(N, dp1); vec3 T = dp2p * du1.x + dp1p * du2.x, B = dp2p * du1.y + dp1p * du2.y; float im = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-20);
  vec3 nm = texture2D(uN, vUv).xyz * 2.0 - 1.0; N = normalize(mat3(T * im, B * im, N) * vec3(nm.xy * 0.8, nm.z));
  gl_FragColor = vec4(fogged(lit(alb, N, 1.0) + alb * vec3(0.62, 0.52, 0.38), vP), 1.0);   // rock in a bright desert is never dark: the sand lights its shaded side
}`, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(L.g, mat, list[k].length); list[k].forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; scene.add(im);
  });
}

// ---------------------------------------------------------------------------------------------- the hall, seen on the way out
function hallShell(U) {
  const P = [[0, 0], [HALL.R_PAD, 0]]; for (const [r, y] of HALL.STEPS) { P.push([r, y]); const k = HALL.STEPS.findIndex((s) => s[0] === r), yn = k + 1 < HALL.STEPS.length ? HALL.STEPS[k + 1][1] : HALL.Y_FLOOR; P.push([r, yn]); }
  P.push([HALL.R_HALL, HALL.Y_FLOOR], [HALL.R_HALL, HALL.Y_T2], [HALL.R_T2, HALL.Y_T2], [HALL.R_T2, HALL.Y_LIP], [HALL.R_T1, HALL.Y_LIP], [HALL.R_T1, HALL.Y_FOOT]);
  for (let k = 1; k <= 12; k++) { const th = 0.8 * k / 12; P.push([HALL.R_T1 - (HALL.R_T1 - HALL.R_OC) * Math.sin(th) / Math.sin(0.8), HALL.Y_FOOT + (HALL.Y_RIM - HALL.Y_FOOT) * (1 - Math.cos(th)) / (1 - Math.cos(0.8))]); }
  HALL.TIERS.forEach(([r, y0, y1]) => { P.push([r, y0], [r + HALL.LEAN * (y1 - y0), y1]); }); P.push([R_RIM + 0.2, YTOP]);
  const g = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 160);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uHallSun: { value: new THREE.Vector3(...HALL_SUN) } }, vertexShader: /* glsl */`
varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, fragmentShader: /* glsl */`
${GLSL_COMMON}
uniform vec3 uHallSun; varying vec3 vP; varying vec3 vN;
void main(){
  vec3 N = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(N, uCam - vP) < 0.0) N = -N;
  // sunlight reaches a point if the ray to the sun clears the rim and the top of the shaft
  float lit1 = 1.0;
  if (vP.y < ${HALL.Y_RIM.toFixed(2)}) { vec3 q = vP + uHallSun * ((${HALL.Y_RIM.toFixed(2)} - vP.y) / uHallSun.y); lit1 *= 1.0 - smoothstep(${(HALL.R_OC - 0.4).toFixed(2)}, ${(HALL.R_OC + 0.4).toFixed(2)}, length(q.xz)); }
  if (vP.y < ${YTOP.toFixed(2)}) { vec3 q = vP + uHallSun * ((${YTOP.toFixed(2)} - vP.y) / uHallSun.y); lit1 *= 1.0 - smoothstep(${(R_RIM - 0.6).toFixed(2)}, ${(R_RIM + 0.6).toFixed(2)}, length(q.xz)); }
  float r = length(vP.xz), grain = n4(vP.xz * 0.7 + vP.y * 0.9) * 0.3 + n4(vP.xz * 0.09 + vP.y * 0.2) * 0.7;
  bool pad = vP.y < 0.05 && r < ${(HALL.STEPS[2][0] + 0.1).toFixed(2)};
  vec3 alb = (pad ? vec3(0.50, 0.42, 0.31) : vec3(0.30, 0.25, 0.185)) * (0.8 + 0.4 * grain);
  if (vP.y > ${HALL.Y_RIM.toFixed(2)}) alb *= 1.35;
  float bounce = 0.05 + 0.5 * exp(-length(vP - vec3(-6.0, 0.0, -3.0)) / 55.0) + 0.25 * smoothstep(${HALL.Y_FOOT.toFixed(1)}, ${YTOP.toFixed(1)}, vP.y);
  vec3 col = alb * (vec3(3.3, 2.8, 2.1) * max(dot(N, uHallSun), 0.0) * lit1 + vec3(0.62, 0.52, 0.38) * bounce);
  float d = length(vP - uCam); col = mix(col, vec3(0.34, 0.28, 0.20), 1.0 - exp(-d * 0.0045));     // the hall's own dust
  gl_FragColor = vec4(col, 1.0);
}`, side: THREE.DoubleSide });
  return new THREE.Mesh(g, m);
}

// ---------------------------------------------------------------------------------------------- the canyon round the hall
// The same rock the hall shows through its opening (world/canyon.js), with its bedding drawn the same way.
async function canyonMesh(U) {
  const lib = await makeLib(), b = new Builder(); canyon(b, lib);
  const v = b.groups[lib.GROUP.OPAQUE].v, n = v.length / 12, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const o = i * 12; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = v[o + k]; nrm[i * 3 + k] = v[o + 3 + k]; col[i * 3 + k] = v[o + 9 + k]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexColors: true, vertexShader: /* glsl */`
varying vec3 vP; varying vec3 vN; varying vec3 vC; void main(){ vP = position; vN = normal; vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, fragmentShader: /* glsl */`
${GLSL_COMMON}
varying vec3 vP; varying vec3 vN; varying vec3 vC;
float hsh(float k, float s){ return fract(sin(k * 127.1 + s * 311.7) * 43758.5453); }
void main(){
  vec3 N = normalize(vN); float steep = 1.0 - smoothstep(0.45, 0.85, abs(N.y));
  float wy = vP.y + 2.4 * (n4(vP.xz * 0.021) - 0.5) + 0.5 * (n4(vP.xz * 0.137) - 0.5);
  float b1 = wy / 3.1, f1 = fract(b1), b2 = wy / 0.62, f2 = fract(b2), b3 = wy / 17.0;
  vec3 alb = vec3(0.70, 0.66, 0.58) * vC * (0.88 + 0.24 * n4(vP.xz * 0.05 + vP.y * 0.03));
  alb *= (0.80 + 0.32 * hsh(floor(b1), 3.0)) * (0.94 + 0.10 * hsh(floor(b2), 7.0)) * mix(vec3(0.84, 0.80, 0.74), vec3(1.06, 1.05, 1.03), hsh(floor(b3), 11.0));
  alb *= 1.0 - steep * (0.38 * (1.0 - smoothstep(0.0, 0.26, f1)) + 0.14 * (1.0 - smoothstep(0.0, 0.3, f2)) + 0.30 * (1.0 - smoothstep(0.0, 0.07, fract(b3))));
  float along = atan(vP.z, vP.x) * 100.0 + vP.y * 0.03; alb *= mix(vec3(1.0), vec3(0.74, 0.69, 0.62), smoothstep(0.50, 0.80, n4(vec2(along * 0.12, vP.y * 0.012))) * steep * 0.6);
  gl_FragColor = vec4(fogged(lit(alb, N, 1.0) + alb * vec3(0.30, 0.26, 0.20), vP), 1.0);
}` }));
  m.frustumCulled = false; return m;
}

// ---------------------------------------------------------------------------------------------- the flyer
async function craft(U) {
  const lib = await makeLib(), b = new Builder(); thopter(b, lib, { origin: true, noBlades: true });
  const root = new THREE.Group(), model = new THREE.Group(); model.rotation.y = Math.PI; root.add(model);   // the builder's nose is +z; a rig looks down -z
  const mk = (grp, glass) => {
    const v = b.groups[grp].v, n = v.length / 12; if (!n) return null;
    const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const o = i * 12, a = (MATS[v[o + 8]] || MATS[0]).albedo; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = v[o + k]; nrm[i * 3 + k] = v[o + 3 + k]; col[i * 3 + k] = a[k] * v[o + 9 + k]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Mesh(g, hullMat(U, glass));
  };
  const hull = mk(lib.GROUP.OPAQUE, false), glass = mk(lib.GROUP.GLASS, true); model.add(hull); if (glass) { glass.renderOrder = 5; model.add(glass); }
  // ---- the cabin: what the pilot sits among. Dark, worn, a few instruments lit amber.
  const dark = (c) => new THREE.MeshBasicMaterial({ color: c }), cabin = new THREE.Group(); model.add(cabin);
  const box = (w, h, d, x, y, z, c, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); cabin.add(m); return m; };
  box(2.9, 0.06, 4.2, 0, 1.06, 1.9, 0x0a0806);                                             // floor
  box(1.9, 0.07, 0.7, 0, 1.86, 3.02, 0x060504, 0.42);                                      // coaming over the instruments
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c2 = cv.getContext('2d');
  c2.fillStyle = '#0b0907'; c2.fillRect(0, 0, 1024, 256); c2.strokeStyle = '#e0a047'; c2.fillStyle = '#e0a047'; c2.lineWidth = 2;
  for (let i = 0; i < 5; i++) { const x = 120 + i * 196, r = i === 2 ? 86 : 58; c2.globalAlpha = 0.9; c2.beginPath(); c2.arc(x, 128, r, Math.PI * 0.75, Math.PI * 2.25); c2.stroke(); for (let k = 0; k <= 12; k++) { const a = Math.PI * 0.75 + k / 12 * Math.PI * 1.5; c2.beginPath(); c2.moveTo(x + Math.cos(a) * (r - (k % 3 ? 6 : 13)), 128 + Math.sin(a) * (r - (k % 3 ? 6 : 13))); c2.lineTo(x + Math.cos(a) * r, 128 + Math.sin(a) * r); c2.stroke(); } c2.globalAlpha = 0.5; c2.fillRect(x - 22, 128 + r * 0.45, 44, 3); }
  c2.globalAlpha = 0.7; for (let i = 0; i < 40; i++) c2.fillRect(34 + i * 24.5, 232, 10, 3); for (let i = 0; i < 40; i++) if (i % 3) c2.fillRect(34 + i * 24.5, 18, 10, 3);
  const panelTex = new THREE.CanvasTexture(cv); panelTex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: panelTex, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(2.2, 2.0, 1.7) })); panel.position.set(0, 1.63, 2.94); panel.rotation.set(-0.62, Math.PI, 0); cabin.add(panel);
  const needles = []; for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.004, i === 2 ? 0.12 : 0.085), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 0.9), toneMapped: false, side: THREE.DoubleSide })); n.geometry.translate(0, (i === 2 ? 0.06 : 0.042), 0); n.position.set(0.525 - i * 0.325, 0, 0.002); panel.add(n); needles.push(n); }
  box(1.86, 0.52, 0.5, 0, 1.36, 2.98, 0x070605, -0.2);                                     // the console under them
  for (const s of [1, -1]) {
    box(0.34, 0.5, 2.0, 1.02 * s, 1.34, 1.95, 0x080705);                                    // side consoles
    box(0.05, 0.9, 2.2, 1.28 * s, 1.75, 1.9, 0x0b0907, 0, 0.16 * s);                         // quilted side lining
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.56, 8), dark(0x15120e)); st.position.set(0.36 * s, 1.5, 2.42); st.rotation.x = -0.34; cabin.add(st);
    const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.15, 10), dark(0x1d1812)); gr.position.set(0.36 * s, 1.78, 2.33); gr.rotation.x = -0.34; cabin.add(gr);
    for (let k = 0; k < 5; k++) { const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.6), toneMapped: false })); lamp.position.set(1.02 * s, 1.595, 1.3 + k * 0.28); lamp.rotation.x = -Math.PI / 2; cabin.add(lamp); }
  }
  box(0.62, 1.0, 0.14, 0, 1.75, 1.18, 0x0c0a08, -0.12);
  box(2.7, 0.86, 0.08, 0, 1.47, 3.3, 0x050404);                                              // the bulkhead under the screen
  for (const s of [1, -1]) box(0.08, 0.86, 2.6, 1.34 * s, 1.5, 2.0, 0x060504);                // and the cabin sides below the sill
  // the glazing bars, as the pilot sees them: a faceted canopy of flat panes in a dark frame, the nose running out ahead
  const frame = new THREE.Group(); cabin.add(frame);
  const bar = (a, c, r0 = 0.035, col = 0x14110d) => { const r = r0 * 0.55; const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(C), 6), dark(col)); m.position.copy(A).add(C).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), C.clone().sub(A).normalize()); frame.add(m); };
  for (const s of [1, -1]) {
    bar([1.02 * s, 1.9, 3.25], [0.78 * s, 3.02, 2.25]); bar([0.78 * s, 3.02, 2.25], [0.7 * s, 3.1, 0.9]);            // pillar and roof rail
    bar([1.02 * s, 1.9, 3.25], [1.3 * s, 2.02, 1.9], 0.03); bar([1.3 * s, 2.02, 1.9], [1.28 * s, 2.1, 0.8], 0.03);    // sill
    bar([1.3 * s, 2.02, 1.9], [0.74 * s, 3.06, 1.6], 0.028);                                                           // side post
    bar([1.02 * s, 1.9, 3.25], [0.34 * s, 1.84, 3.72], 0.03); bar([0.34 * s, 1.84, 3.72], [0.3 * s, 2.86, 2.72], 0.026);   // the lower panes round the nose
    bar([0.3 * s, 2.86, 2.72], [0.78 * s, 3.02, 2.25], 0.026);
  }
  bar([-0.34, 1.84, 3.72], [0.34, 1.84, 3.72], 0.03); bar([-0.3, 2.86, 2.72], [0.3, 2.86, 2.72], 0.026); bar([-0.78, 3.02, 2.25], [0.78, 3.02, 2.25], 0.03);
  { const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.5), dark(0x090806)); roof.position.set(0, 3.1, 1.5); frame.add(roof);
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.42, 2.3, 10), dark(0x1b1711)); nose.position.set(0, 1.5, 4.6); nose.rotation.x = Math.PI / 2 - 0.06; frame.add(nose); }                                    // seat back, behind the eye
  // ---- wings: eight blades on the shoulder turrets. Parked they lie back along the tail; in flight they stand out and beat.
  const blades = [], bladeMat = hullMat(U, false), fanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.47, 0.36), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const L = 12.4 - k * 0.5, NS = 14, pos = [], nrm = [], col = [], idx = [];
    for (let m = 0; m <= NS; m++) { const f = m / NS, x = 1.7 + (L - 1.7) * f, w = (0.36 + (0.15 - 0.36) * Math.pow(f, 1.3)) * (m === NS ? 0.3 : 1), th = 0.03 * (1 - 0.55 * f);
      for (const [dz, dy, ny] of [[-w, 0, 0], [0, th, 1], [w, 0, 0], [0, -th, -1]]) { pos.push(x, dy, dz); nrm.push(0, ny || 0.0001, dz > 0 ? 0.6 : dz < 0 ? -0.6 : 0); col.push(0.50, 0.46, 0.39); } }
    for (let m = 0; m < NS; m++) for (let e = 0; e < 4; e++) { const a = m * 4 + e, c = m * 4 + (e + 1) % 4, d = a + 4, g = c + 4; idx.push(a, d, c, c, d, g); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const pivot = new THREE.Group(); pivot.position.set(1.02 * s, 3.1 + (k % 2) * 0.1, 0.62 - k * 0.6); model.add(pivot);
    const flap = new THREE.Group(); pivot.add(flap); const mesh = new THREE.Mesh(g, bladeMat); flap.add(mesh);
    // the blur of the stroke: a thin fan swept by the blade
    const fp = [0, 0, 0], fi = []; for (let j = 0; j <= 10; j++) { const a = (j / 10 - 0.5) * 1.0; fp.push(Math.cos(a) * L, Math.sin(a) * L, 0); if (j) fi.push(0, j, j + 1); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); const fan = new THREE.Mesh(fg, fanMat); fan.renderOrder = 6; pivot.add(fan);
    blades.push({ s, k, pivot, flap, mesh, parked: (5 + k * 4.6) * Math.PI / 180, out: (104 - k * 23) * Math.PI / 180, ph: k * 1.57 + (s > 0 ? 0 : 0.4) });
  }
  return { root, model, cabin, hull, glass, blades, fanMat, needles };
}
function hullMat(U, glass) {
  return new THREE.ShaderMaterial({ uniforms: U, vertexColors: true, transparent: glass, depthWrite: !glass, side: THREE.DoubleSide, vertexShader: /* glsl */`
varying vec3 vP; varying vec3 vN; varying vec3 vC; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: /* glsl */`
${GLSL_COMMON}
uniform float uInHall; varying vec3 vP; varying vec3 vN; varying vec3 vC;
void main(){
  vec3 N = normalize(vN), V = normalize(uCam - vP); bool inside = !gl_FrontFacing; if (inside) N = -N;
  ${glass ? `float fr = pow(1.0 - abs(dot(N, V)), 3.0); vec3 c = vec3(1.0, 0.62, 0.22) * 0.5 + skyCol(reflect(-V, N)) * (0.25 + fr); gl_FragColor = vec4(c, inside ? 0.10 : 0.42 + 0.4 * fr); return;` : ''}
  vec3 sun = uSun; float amb = mix(1.0, 0.5, uInHall);
  vec3 col = lit(vC * 1.6, N, 1.0) * amb + skyCol(reflect(-V, N)) * 0.10 * pow(1.0 - max(dot(N, V), 0.0), 4.0) + vec3(2.6, 2.2, 1.7) * pow(max(dot(reflect(-sun, N), V), 0.0), 40.0) * 0.25;
  if (inside) col = vec3(0.018, 0.015, 0.012) + vC * 0.02;                 // the lining of the hull, seen from the seat
  gl_FragColor = vec4(col, 1.0);
}` });
}

// ---------------------------------------------------------------------------------------------- dust
function dustSystem(U, count) {
  const pos = new Float32Array(count * 3), dat = new Float32Array(count * 2), vel = new Float32Array(count * 3), life = new Float32Array(count), span = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos[i * 3 + 1] = -1e5; life[i] = 1e9; span[i] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dat, 2));
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uPx: { value: 800 } }, transparent: true, depthWrite: false, vertexShader: /* glsl */`
attribute vec2 aD; uniform float uPx; varying float vA; varying vec3 vP;
void main(){ vP = position; vec4 mv = viewMatrix * vec4(position, 1.0); float t = aD.x; vA = smoothstep(0.0, 0.08, t) * (1.0 - t) * (1.0 - t); gl_PointSize = min(uPx * (2.2 + 9.0 * t) * aD.y / max(-mv.z, 0.5), 420.0); gl_Position = projectionMatrix * mv; }`, fragmentShader: /* glsl */`
${GLSL_COMMON}
varying float vA; varying vec3 vP;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float a = (1.0 - d) * (1.0 - d) * vA * 0.16;
  gl_FragColor = vec4(fogged(vec3(0.95, 0.78, 0.55) * (0.5 + 0.9 * max(uSun.y, 0.2)), vP), a); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; let next = 0;
  return { pts, emit(x, y, z, vx, vy, vz, sz, ttl) { const i = next; next = (next + 1) % count; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; life[i] = 0; span[i] = ttl; dat[i * 2 + 1] = sz; },
    step(dt) { for (let i = 0; i < count; i++) { if (life[i] > span[i]) continue; life[i] += dt; const o = i * 3;
        if (life[i] > span[i]) { pos[o + 1] = -1e5; continue; }
        const k = Math.exp(-dt * 0.9); vel[o] *= k; vel[o + 2] *= k; vel[o + 1] = vel[o + 1] * k + 0.25 * dt;
        const sw = 0.55 * dt, vx = vel[o], vz = vel[o + 2]; vel[o] = vx - vz * sw; vel[o + 2] = vz + vx * sw;                         // the cloud turns as it spreads
        pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt; dat[i * 2] = life[i] / span[i]; }
      g.attributes.position.needsUpdate = true; g.attributes.aD.needsUpdate = true; } };
}

// ---------------------------------------------------------------------------------------------- sound: the beat of the wings
function sound() {
  let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  ac.resume?.().catch(() => {});
  const out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(out);
  const o1 = ac.createOscillator(), o2 = ac.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 38; o2.frequency.value = 57.4;
  const am = ac.createGain(); am.gain.value = 0.5; o1.connect(am); o2.connect(am); am.connect(lp);
  const beat = ac.createOscillator(), bg = ac.createGain(); beat.frequency.value = 12; bg.gain.value = 0.45; beat.connect(bg); bg.connect(am.gain);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6; const wg = ac.createGain(); wg.gain.value = 0; ns.connect(bp); bp.connect(wg); wg.connect(out);
  o1.start(); o2.start(); beat.start(); ns.start();
  return { set(thr, speed, on) { const t = ac.currentTime; out.gain.setTargetAtTime(on ? 0.5 : 0, t, 0.3); beat.frequency.setTargetAtTime(4 + 9 * thr, t, 0.2); o1.frequency.setTargetAtTime(30 + 12 * thr, t, 0.2); o2.frequency.setTargetAtTime(45 + 18 * thr, t, 0.2); lp.frequency.setTargetAtTime(120 + 260 * thr, t, 0.2); wg.gain.setTargetAtTime(Math.min(0.5, speed / 260), t, 0.4); bp.frequency.setTargetAtTime(350 + speed * 5, t, 0.4); },
    stop() { out.gain.setTargetAtTime(0, ac.currentTime, 0.15); setTimeout(() => ac.close(), 800); } };
}

// ---------------------------------------------------------------------------------------------- the experience
export async function createFlight({ canvas, mobile, onProgress = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const U = { uSun: { value: SUN }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uNz: { value: null }, uInHall: { value: 1 } };
  { const t = new THREE.DataTexture(noiseData, NZ, NZ, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; U.uNz.value = t; }
  const world = new THREE.Scene(), near = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 2, 160000);
  let seed = 4242; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthTest: false, depthWrite: false, vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position * 1000.0 + cameraPosition, 1.0); }`, fragmentShader: `${GLSL_COMMON} varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = skyCol(vec3(d.x, abs(d.y), d.z)); float mu = dot(d, uSun); c += vec3(60.0, 52.0, 38.0) * smoothstep(0.99985, 0.99996, mu); gl_FragColor = vec4(c, 1.0); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; world.add(sky);
  onProgress(0.1, 'Laying out the desert');
  world.add(terrainMesh(U, mobile ? 9 : 11, mobile)); world.add(hallShell(U));
  const dust = dustSystem(U, mobile ? 2500 : 7000); world.add(dust.pts);
  onProgress(0.3, 'Setting the rock');
  await rocks(world, U, mobile, rnd); world.add(await canyonMesh(U));
  const cSurf = canyonSurface(await makeLib());
  onProgress(0.7, 'Waking the flyer');
  const C = await craft(U); near.add(C.root);
  // one pass to finish the picture: exposure, film curve, the hall's warm key, grain
  let rt = null; const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tA: { value: null }, uTime: U.uTime, uExp: { value: 0.5 }, uFade: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader: /* glsl */`
uniform sampler2D tA; uniform float uTime, uExp, uFade; varying vec2 vUv;
float rnd(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec3 c = texture2D(tA, vUv).rgb * uExp; vec2 q = vUv * 2.0 - 1.0; c *= 1.0 - 0.22 * dot(q, q);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), toe = 1.0 - smoothstep(0.04, 0.43, l);
  c = mix(vec3(l), c, mix(0.95, 0.62, toe)) * mix(vec3(1.05, 1.0, 0.90), vec3(1.0, 1.0, 0.99), toe) * mix(vec3(1.0), vec3(1.0, 0.965, 0.875), smoothstep(0.5, 2.2, l));
  c = max(vec3(0.0), c - 0.002); c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  c += vec3(0.085, 0.073, 0.058) * (1.0 - c) * (1.0 - c);
  c += (rnd(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.03;
  gl_FragColor = vec4(c * (1.0 - uFade), 1.0);
}` })), postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); post.frustumCulled = false; postScene.add(post);

  // ---- state
  const S = { pos: new THREE.Vector3(START.x, 0, START.z), vel: new THREE.Vector3(), yaw: START.yaw, yawRate: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, camYaw: START.yaw, camPitch: -0.05, thr: 0, t: 0, chase: 0, chaseT: 0, air: false, exp: 0.5, fade: 1 };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const snd = sound();
  const wob = (t, k) => n4(t * k, k * 7.3) - 0.5;
  // what is under the flyer, and what it must stay inside or above
  const inHall = (p) => p.y < YTOP + 2 && Math.hypot(p.x, p.z) < R_RIM;
  const floorAt = (p) => { const r = Math.hypot(p.x, p.z); if (p.y < YTOP + 3 && r < R_RIM - 1) return r < HALL.STEPS[2][0] ? 0 : HALL.Y_FLOOR; return ground(p.x, p.z); };

  function resize(w, h, fov) {
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const W = Math.round(w * dpr), Hh = Math.round(h * dpr); rt?.dispose(); rt = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4, depthBuffer: true }); post.material.uniforms.tA.value = rt.texture;
    camera.aspect = w / h; camera.fov = fov; camera.updateProjectionMatrix(); dust.pts.material.uniforms.uPx.value = Hh / (2 * Math.tan(fov * Math.PI / 360)) * 0.5;
  }

  function frame(dt, inp) {
    S.t += dt; U.uTime.value = S.t; S.fade = Math.max(0, S.fade - dt * 0.6);
    // ---- engine and wings come up
    S.thr = Math.min(1, S.thr + dt / 4.5);
    const spread = sstep(0.05, 0.6, S.thr), beat = sstep(0.45, 1, S.thr), load = Math.min(1, 0.55 + Math.abs(inp.up) * 0.3 + S.vel.length() / 200);
    for (const B of C.blades) { const th = B.parked + (B.out - B.parked) * spread; B.pivot.rotation.set(0, Math.atan2(Math.cos(th), B.s * Math.sin(th)), 0);
      const amp = 0.5 * beat, a = Math.sin(S.t * TAU * (5 + 9 * beat * load) + B.ph) * amp; B.flap.rotation.set(0.25 * Math.cos(S.t * TAU * (5 + 9 * beat * load) + B.ph) * beat, 0, a * (1 - 0.0) + 0.08 * beat); }
    C.fanMat.opacity = 0.10 * beat;
    // ---- look, and the flyer's nose following the look
    S.camYaw -= inp.dx; S.camPitch = Math.max(-1.25, Math.min(1.25, S.camPitch - inp.dy));
    let dy = S.camYaw - S.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const ready = S.thr > 0.92, agile = ready ? 1 : 0;
    S.yawRate += (dy * 3.2 * agile - S.yawRate * 2.6) * dt; if (S.air) S.yaw += S.yawRate * dt; else S.yawRate *= 0.9;
    // ---- thrust: the same controls as the drone, but through a body with weight
    const cp = Math.cos(S.camPitch), fw = tmp.set(-Math.sin(S.camYaw) * cp, Math.sin(S.camPitch), -Math.cos(S.camYaw) * cp), rx = Math.cos(S.camYaw), rz = -Math.sin(S.camYaw);
    const hall = inHall(S.pos), vmax = hall ? 16 : inp.run ? 260 : 75, vup = hall ? 9 : inp.run ? 70 : 24;
    const want = tmp2.set((fw.x * inp.f + rx * inp.s * 0.6) * vmax, fw.y * inp.f * vmax + inp.up * vup, (fw.z * inp.f + rz * inp.s * 0.6) * vmax).multiplyScalar(agile);
    if (!S.air && want.y <= 0.5) want.set(0, 0, 0);
    const ax = (want.x - S.vel.x) * 0.62, ay = (want.y - S.vel.y) * 1.1, az = (want.z - S.vel.z) * 0.62, am = Math.hypot(ax, ay, az), lim = am > 30 ? 30 / am : 1;
    const sp = S.vel.length(), gust = S.air ? (0.5 + sp * 0.011) * (hall ? 0.5 : 1.25) : 0;
    S.vel.x += (ax * lim + wob(S.t, 0.31) * 4.2 * gust) * dt; S.vel.y += (ay * lim + wob(S.t, 0.23) * 3.0 * gust + (S.air ? Math.sin(S.t * 1.7) * 0.35 : 0)) * dt; S.vel.z += (az * lim + wob(S.t, 0.27) * 4.2 * gust) * dt;
    S.pos.addScaledVector(S.vel, dt);
    // ---- the ground, the hall and the opening
    const r = Math.hypot(S.pos.x, S.pos.z);
    if (S.pos.y < YTOP + 3 && r < R_RIM + 6) {                                   // inside, or in the shaft
      const top = HALL.Y_LIP - 5.5, rShaft = HALL.R_OC - 13;
      if (S.pos.y > top && r > rShaft) { if (S.pos.y - top < r - rShaft && S.pos.y < HALL.Y_FOOT) { S.pos.y = top; S.vel.y = Math.min(0, S.vel.y); } else { const k = rShaft / r; S.pos.x *= k; S.pos.z *= k; S.vel.x *= 0.5; S.vel.z *= 0.5; } }
      const rw = HALL.R_HALL - 14; if (r > rw && S.pos.y <= top) { const k = rw / r; S.pos.x *= k; S.pos.z *= k; }
    }
    if (r > 55 && r < 340 && S.pos.y < YTOP + 300) {                              // the canyon's rock: it cannot be flown through from within
      const a = Math.atan2(S.pos.z, S.pos.x), Hh = cSurf(a, 0.5).h * 2, t = (S.pos.y - YTOP + 9) / Hh;
      if (t < 1) { const rq = cSurf(a, Math.max(0, t)).r - 5; if (r > rq && r < rq + 70) { const k = rq / r, nx = S.pos.x / r, nz = S.pos.z / r, vn = S.vel.x * nx + S.vel.z * nz; S.pos.x *= k; S.pos.z *= k; if (vn > 0) { S.vel.x -= nx * vn * 1.3; S.vel.z -= nz * vn * 1.3; } } }
    }
    const fl = floorAt(S.pos);
    if (S.pos.y <= fl) { S.pos.y = fl; if (S.vel.y < 0) S.vel.y = 0; S.vel.x *= Math.exp(-dt * 4); S.vel.z *= Math.exp(-dt * 4); S.air = false; } else if (S.pos.y > fl + 0.15) S.air = true;
    S.pos.y = Math.min(S.pos.y, 12000);
    const alt = S.pos.y - fl;
    // ---- attitude: it leans into what it is asked to do, overshoots a little, and is never quite still
    const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), aF = ax * fx + az * fz, aR = ax * Math.cos(S.yaw) - az * Math.sin(S.yaw), airk = S.air ? 1 : 0;
    const pT = Math.max(-0.42, Math.min(0.42, -aF * 0.024)) * airk + wob(S.t, 0.83) * 0.05 * gust, rT = Math.max(-0.7, Math.min(0.7, -aR * 0.03 + S.yawRate * 0.42 * Math.min(1, sp / 30))) * airk + wob(S.t, 0.71) * 0.07 * gust;
    S.pitchV += ((pT - S.pitch) * 10 - S.pitchV * 2.3) * dt; S.pitch += S.pitchV * dt; S.rollV += ((rT - S.roll) * 9 - S.rollV * 2.0) * dt; S.roll += S.rollV * dt;
    const shake = beatShake(S.t) * (0.25 + 0.75 * beat) * 0.0035;
    C.root.position.copy(S.pos); C.root.position.y += shake * 3; eu.set(S.pitch + shake, S.yaw, S.roll + shake * 0.7); C.root.quaternion.setFromEuler(eu); C.root.updateMatrixWorld(true);
    // ---- dust: thrown out from under the wings near any ground, swirling as it goes
    if (S.thr > 0.3 && alt < 38) { const n = Math.round((mobile ? 380 : 950) * dt * (1 - alt / 38) * S.thr * (0.4 + beat));
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, rr = 2 + rnd() * 9, sp2 = (5 + rnd() * 12) * (0.4 + beat), px = S.pos.x + Math.cos(a) * rr, pz = S.pos.z + Math.sin(a) * rr;
        dust.emit(px, floorAt(tmp.set(px, S.pos.y, pz)) + 0.2 + rnd() * 0.8, pz, Math.cos(a) * sp2 + S.vel.x * 0.5, 0.6 + rnd() * 3.2 * beat, Math.sin(a) * sp2 + S.vel.z * 0.5, 1.2 + rnd() * 2.4, 3 + rnd() * 4); } }
    dust.step(dt);
    // ---- the eye: in the seat, or standing off
    S.chaseT += ((S.chase ? 1 : 0) - S.chaseT) * Math.min(1, dt * 3);
    eu.set(S.camPitch, S.camYaw - S.yaw, 0); qa.setFromEuler(eu); qb.copy(C.root.quaternion).multiply(qa);
    const eye = C.model.localToWorld(tmp.set(0, 2.44, 1.82));
    if (S.chaseT > 0.01) { const back = tmp2.set(0, 0.22, 1).applyQuaternion(qb).multiplyScalar(30 * S.chaseT); eye.add(back); const f2 = floorAt(eye) + 1.5; if (eye.y < f2) eye.y = f2; }
    camera.position.copy(eye); camera.quaternion.copy(qb); camera.updateMatrixWorld(true); U.uCam.value.copy(eye);
    U.uInHall.value += ((hall ? 1 : 0) - U.uInHall.value) * Math.min(1, dt * 1.5);
    C.cabin.visible = S.chaseT < 0.1; C.hull.visible = !C.cabin.visible; if (C.glass) C.glass.visible = !C.cabin.visible;
    C.needles[0].rotation.z = 2.3 - Math.min(4.6, sp / 60); C.needles[1].rotation.z = 2.3 - S.thr * 3.6 + shake * 20; C.needles[2].rotation.z = -S.roll * 1.2; C.needles[3].rotation.z = 2.3 - Math.min(4.6, Math.max(0, S.pos.y) / 900); C.needles[4].rotation.z = 2.3 - (0.5 + S.vel.y / 50) * 3;
    // exposure: dim hall, bright desert
    const target = hall ? (S.pos.y > HALL.Y_LIP ? 0.42 : 0.62) : 0.26; S.exp += (target - S.exp) * Math.min(1, dt * 0.8); post.material.uniforms.uExp.value = S.exp; post.material.uniforms.uFade.value = S.fade;
    snd?.set(S.thr * (0.7 + 0.3 * load), sp, true);
    // ---- draw: the world, then the flyer over it with a depth range of its own, then the finish
    renderer.setRenderTarget(rt); renderer.clear();
    camera.near = 2; camera.far = 160000; camera.updateProjectionMatrix(); renderer.render(world, camera);
    renderer.clearDepth(); camera.near = 0.08; camera.far = 400; camera.updateProjectionMatrix(); renderer.render(near, camera);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
    return { alt, speed: sp, y: S.pos.y, heading: ((-S.yaw * 180 / Math.PI) % 360 + 360) % 360, air: S.air, hall };
  }
  const beatShake = (t) => Math.sin(t * 83) * 0.6 + Math.sin(t * 131 + 1.3) * 0.4;
  onProgress(1, 'Ready');
  return { frame, resize, state: S, camera, toggleView() { S.chase = S.chase ? 0 : 1; }, dispose() { snd?.stop(); rt?.dispose(); renderer.dispose(); } };
}
