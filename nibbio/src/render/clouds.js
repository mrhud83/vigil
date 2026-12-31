// src/render/clouds.js — fair-weather cumulus (ray-marched) and high cirrus, plus the soft shadows they lay on the land.
import * as THREE from 'three';
import { UTIL, AERIAL } from './common.glsl.js';
import { makePass, runPass, makeRT, u } from './pass.js';

const BASE = 1150, TOP = 2550, PERIOD = 26000;                             // metres; the weather map repeats after 26 km, turned and summed at two unrelated sizes
const LEVELS = {
  low:    { on: true, scale: 0.2, steps: 34, light: 2, shadow: 256, every: 30 },
  medium: { on: true, scale: 0.25, steps: 56, light: 3, shadow: 256, every: 20 },
  high:   { on: true, scale: 0.34, steps: 84, light: 4, shadow: 512, every: 12 },
  ultra:  { on: true, scale: 0.5, steps: 120, light: 5, shadow: 512, every: 8 },
  cine:   { on: true, scale: 1, steps: 260, light: 8, shadow: 1024, every: 1 },
};
const NOISE = /* glsl */`
vec3 h3(vec3 p, float n){ p = mod(p, n); vec3 q = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(q) * 43758.5453); }
float worley(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); float d = 1.0; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(float(x), float(y), float(z)); vec3 r = o + h3(i + o, n) - f; d = min(d, dot(r, r)); } return 1.0 - sqrt(d); }
float perlin(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float r[8];
  for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)); r[k] = dot(normalize(h3(i + o, n) * 2.0 - 1.0 + 1e-4), f - o); }
  return mix(mix(mix(r[0], r[1], w.x), mix(r[2], r[3], w.x), w.y), mix(mix(r[4], r[5], w.x), mix(r[6], r[7], w.x), w.y), w.z); }
`;
const shapeFrag = UTIL + NOISE + /* glsl */`uniform float uZ; void main(){ vec3 p = vec3(vUv, uZ);
  float pf = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { float f = 4.0 * exp2(float(i)); pf += a * perlin(p + float(i) * 0.13, f); a *= 0.55; } pf = nibSat(pf * 1.1 + 0.5);
  float w = worley(p, 4.0) * 0.6 + worley(p, 8.0) * 0.28 + worley(p, 16.0) * 0.12;
  float d = worley(p, 6.0) * 0.6 + worley(p, 12.0) * 0.28 + worley(p, 24.0) * 0.12;
  outColor = vec4(nibSat((pf - (w - 1.0)) / (2.0 - w)), w, d, 1.0); }`;
const weatherFrag = UTIL + NOISE + /* glsl */`void main(){ vec3 p = vec3(vUv, 0.37); float a = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { a += k * perlin(p + float(i) * 0.21, 5.0 * exp2(float(i))); k *= 0.5; }
  float cells = worley(p + 0.4, 11.0) * 0.65 + worley(p + 0.7, 23.0) * 0.35, big = perlin(p + 0.6, 3.0) * 0.5 + 0.5;
  vec2 q = vec2(vUv.x, vUv.y); float c = 0.0; k = 0.5; vec3 w = vec3(perlin(vec3(q, 0.1), 4.0), perlin(vec3(q, 0.6), 4.0), 0.0) * 0.09;
  for (int i = 0; i < 6; i++) { float f = exp2(float(i)); vec3 s = vec3(q.x + w.x, q.y + w.y, 0.2 + 0.1 * float(i)); c += k * abs(perlin(s, 6.0 * f)) * 2.0; k *= 0.55; }
  outColor = vec4(nibSat(a * 0.9 + 0.5), cells, nibSat(1.0 - c * 1.25), big); }`;

const DENSITY = /* glsl */`
uniform sampler3D uShape; uniform sampler2D uWeather; uniform vec4 uCov;   // cover, density, cirrus, time drift (m)
const float SIGMA = 0.034;   // extinction per metre at density 1
const float CB = ${BASE.toFixed(1)}, CT = ${TOP.toFixed(1)};
float remap(float x, float a, float b, float c, float d){ return c + (x - a) / (b - a) * (d - c); }
float cover(vec2 xz){ vec2 p = (xz + vec2(uCov.w, uCov.w * 0.35)) / ${PERIOD.toFixed(1)}; vec4 a = textureLod(uWeather, p, 0.0), b = textureLod(uWeather, vec2(p.y, -p.x) * 0.617 + 0.31, 0.0);   // explicit level: derivatives are undefined inside the march
  float k = a.g * 0.62 + b.r * 0.38; k += (b.a - 0.5) * 0.28; return smoothstep(0.66 - uCov.x * 0.42, 0.92 - uCov.x * 0.42, k); }
float dens(vec3 p, float lod, bool fine){
  float h = (p.y - CB) / (CT - CB); if (h <= 0.0 || h >= 1.0) return 0.0;
  float c = cover(p.xz); if (c <= 0.01) return 0.0;
  float tall = mix(0.26, 1.0, smoothstep(0.05, 0.75, c) * c), hh = h / tall; if (hh >= 1.0) return 0.0;
  float prof = smoothstep(0.0, 0.07, hh) * (1.0 - smoothstep(0.25, 1.0, hh) * 0.88);
  vec3 q = p + vec3(uCov.w + 260.0 * h, uCov.w * -0.05, uCov.w * 0.35);
  vec4 n = textureLod(uShape, q / vec3(4300.0, 3100.0, 4300.0), 0.0);
  float base = nibSat(remap(n.r, 1.0 - c * prof * 0.92, 1.0, 0.0, 1.0)); if (base <= 0.0) return 0.0;
  if (fine) { vec3 e = q / 1450.0; vec4 m = textureLod(uShape, e, 0.0), f = textureLod(uShape, e.zxy * 3.7 + 0.2, 0.0); float er = m.b * 0.68 + f.b * 0.32; er = mix(er, 1.0 - er, 0.35 * nibSat(1.0 - hh * 7.0)); base = nibSat(remap(base, (1.0 - er) * 0.74, 1.0, 0.0, 1.0)); base = nibSat(base * 2.8); }
  else base = nibSat(remap(base, 0.28, 1.0, 0.0, 1.0) * 2.6);
  return base * uCov.y * mix(0.5, 1.25, hh);
}
`;
const marchFrag = UTIL + AERIAL + DENSITY + /* glsl */`
uniform mat4 uCamW; uniform vec2 uTan; uniform vec2 uJitTan; uniform vec3 uCam; uniform vec3 uCloudE; uniform vec3 uSkyIrr; uniform vec3 uGroundRad; uniform vec4 uFrameJit;
uniform sampler2D uHist; uniform mat4 uPrevV; uniform vec2 uPrevTan; uniform float uKeep;
#define hg nibHG
void main(){
  vec3 dv = normalize(vec3((vUv * 2.0 - 1.0) * uTan + uJitTan, -1.0)), d = normalize(mat3(uCamW) * dv); outColor = vec4(0.0, 0.0, 0.0, 1.0);
  vec3 acc = vec3(0.0); float T = 1.0, dist = 0.0, dw = 0.0, mu = dot(d, uKeyDir);
  if (d.y > 0.004) {
    float RE = 6371000.0, y0 = uCam.y, b = d.y;      // spherical shells, so the layer bends down to the horizon
    float t0 = -(RE + y0) * b + sqrt((RE + y0) * (RE + y0) * b * b + (CB - y0) * (2.0 * RE + CB + y0)), t1 = -(RE + y0) * b + sqrt((RE + y0) * (RE + y0) * b * b + (CT - y0) * (2.0 * RE + CT + y0));
    float tMax = 52000.0;
    if (t0 < tMax) {
      t1 = min(t1, min(tMax, t0 + 13000.0)); float len = t1 - t0, fine = clamp(len / float(CLOUD_STEPS) * 0.3, 14.0, 46.0), t = t0; float jit = nibIGN(gl_FragCoord.xy + uFrameJit.xy);
      float ph0 = hg(mu, 0.82) * 0.55 + hg(mu, 0.30) * 0.30 + hg(mu, -0.18) * 0.15, ph1 = hg(mu, 0.42) * 0.8 + hg(mu, -0.1) * 0.2, ph2 = hg(mu, 0.16);
      float skip = max(fine * 3.0, len / float(CLOUD_STEPS) * 1.3); bool in_ = false; int empty = 0; t += skip * jit;
      for (int i = 0; i < CLOUD_STEPS; i++) {                                                          // stride through clear air, small steps inside cloud
        if (t > t1 || T < 0.012) break;
        vec3 p = uCam + d * t; p.y += t * t / (2.0 * RE); float fd = dens(p, 0.0, in_ && t < 30000.0);
        if (!in_) { if (fd > 0.0) { in_ = true; empty = 0; t -= skip * (1.0 - jit * fine / skip); t = max(t, t0); } else t += skip; continue; }
        if (fd > 0.002) {
          empty = 0; float od = 0.0, s = 55.0, a = 0.0; for (int j = 0; j < CLOUD_LIGHT; j++) { vec3 q = p + uKeyDir * (a + s * 0.5); od += dens(q, 0.0, j < 2) * s; a += s; s *= 1.9; }
          od *= SIGMA; float st = fd * SIGMA * fine, tr = exp(-st), h = nibSat((p.y - CB) / (CT - CB));
          // three orders of scattering: each deeper one sees thinner cloud and a rounder lobe
          float sun = exp(-od) * ph0 * 1.15 + 0.62 * exp(-od * 0.36) * ph1 + 0.62 * exp(-od * 0.10) * ph2;
          sun *= mix(1.0, 1.0 - 0.75 * exp(-fd * SIGMA * 220.0 - od * 1.2), nibSat(0.75 - mu));        // thin edges darker away from the sun, silver towards it
          vec3 L = uCloudE * sun * 2.4 + uSkyIrr / (4.0 * NIB_PI) * (0.35 + 1.3 * h) * 1.4 + uGroundRad * 0.22 * (1.0 - h);
          acc += T * (1.0 - tr) * L; dist += t * T * (1.0 - tr); dw += T * (1.0 - tr); T *= tr;
        } else if (++empty > 4) in_ = false;
        t += fine;
      }
    }
    // cirrus, 9 km up: two sheets of drawn-out ice, brightest near the sun
    float tc = -(RE + y0) * b + sqrt((RE + y0) * (RE + y0) * b * b + (9000.0 - y0) * (2.0 * RE + 9000.0 + y0));
    vec2 c = (uCam.xz + d.xz * tc + vec2(uCov.w * 2.5, 0.0)); float ca = cos(0.5), sa = sin(0.5); c = mat2(ca, sa, -sa, ca) * c;
    float s1 = texture(uWeather, c / vec2(98000.0, 21000.0)).b, s2 = texture(uWeather, c.yx / vec2(9000.0, 57000.0) + 0.4).b, m = texture(uWeather, c / 71000.0 + 0.17).r;
    float ci = nibSat(s1 * 0.75 + s2 * 0.35 - 0.42) * smoothstep(0.62 - uCov.z * 0.42, 0.95 - uCov.z * 0.3, m + s1 * 0.25) * uCov.z * smoothstep(0.03, 0.22, d.y);
    float ct = 1.0 - exp(-ci * 1.15); vec3 cl = uCloudE * (hg(mu, 0.75) * 0.30 + 0.052) + uSkyIrr * 0.07;
    float far = min(tc, 60000.0); vec3 cp = uCam + d * far; cl = cl * nibTransmit(uCam, vec3(cp.x, 9000.0, cp.z));
    if (dw > 0.0) {
      dist /= dw; vec3 P = uCam + d * dist; vec3 air = nibAerial(acc / dw, P, uCam); float fade = 1.0 - smoothstep(24000.0, 50000.0, dist);
      acc = air * dw; acc *= fade; T = 1.0 - (1.0 - T) * fade;
    }
    acc += T * ct * cl; T *= 1.0 - ct;
    if (dw < 0.02) dist = 30000.0;
  } else dist = 30000.0;
  vec4 cur = vec4(min(acc, vec3(400.0)), T);
  if (uKeep > 0.0) {
    vec4 pv = uPrevV * vec4(uCam + d * dist, 1.0); vec2 pt = pv.xy / max(-pv.z, 1e-3) / uPrevTan * 0.5 + 0.5;
    if (pv.z < 0.0 && pt.x > 0.0 && pt.y > 0.0 && pt.x < 1.0 && pt.y < 1.0) { vec4 h = texture(uHist, pt); cur = mix(cur, h, uKeep); }
  }
  outColor = cur;
}`;
const shadowFrag = UTIL + DENSITY + /* glsl */`uniform vec4 uCS; uniform vec3 uKeyDir; void main(){ vec2 g = uCS.xy + (vUv - 0.5) / uCS.z; float ly = max(uKeyDir.y, 0.03), od = 0.0; const int N = 14;
  for (int i = 0; i < N; i++) { float y = mix(CB, CT, (float(i) + 0.5) / float(N)); vec3 p = vec3(g.x + uKeyDir.x / ly * y, y, g.y + uKeyDir.z / ly * y); od += dens(p, 0.0, false) * (CT - CB) / float(N) / max(ly, 0.12); }
  outColor = vec4(0.10 + 0.90 * exp(-od * SIGMA * 0.55)); }`;

export function createClouds({ renderer, sky, quality, shared }) {
  let L, size = [0, 0], cur = 0, hist = null, frame = 0, keep = false, tex = null, shadow = null; const V3 = THREE.Vector3;
  const C = {
    uShape: u(null), uWeather: u(null), uCov: u(new THREE.Vector4(0.35, 1, 0.3, 0)), uCS: u(new THREE.Vector4(0, 0, 1 / 18000, 1)), uKeyDir: sky.uniforms.uKeyDir, uKeyE: sky.uniforms.uKeyE, uAerial: sky.uniforms.uAerial, uAir: sky.uniforms.uAir, uMist: u(new THREE.Vector4()), uBasin: u(new THREE.Vector4()), uMistCol: sky.uniforms.uMistCol,
    uCamW: u(new THREE.Matrix4()), uTan: u(new THREE.Vector2()), uJitTan: u(new THREE.Vector2()), uCam: u(new V3()), uCloudE: u(sky.cloudE), uSkyIrr: u(sky.skyIrradiance), uGroundRad: u(sky.groundRadiance), uFrameJit: shared.uFrameJit,
    uHist: u(null), uPrevV: u(new THREE.Matrix4()), uPrevTan: u(new THREE.Vector2(1, 1)), uKeep: u(0),
  };
  const white = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); white.needsUpdate = true; const lit = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); lit.needsUpdate = true;
  const K = { uniforms: { uCloudShadow: u(lit), uCloudShadowP: u(new THREE.Vector4(0, 0, 1 / 18000, 1)) }, view: u(white), time: 0, wind: 7, enabled: true };
  let mMarch, mShadow;

  function noise() {
    tex = { n: L.scale > 0.3 ? 128 : 64 }; const n = tex.n; tex.shape = new THREE.WebGL3DRenderTarget(n, n, n, { type: n > 64 ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false }); const t = tex.shape.texture; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter;
    const z = u(0), m = makePass('cloud-shape', shapeFrag, { uZ: z }); for (let i = 0; i < n; i++) { z.value = (i + 0.5) / n; runPass(renderer, m, tex.shape, i); }
    tex.weather = makeRT(512, 512, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const w = makePass('cloud-weather', weatherFrag, {}); runPass(renderer, w, tex.weather); m.dispose(); w.dispose(); C.uShape.value = t; C.uWeather.value = tex.weather.texture;
  }
  K.setQuality = (id) => {
    L = LEVELS[id]; frame = 0; keep = false; if (shadow) shadow.dispose(); shadow = makeRT(L.shadow, L.shadow, { type: THREE.UnsignedByteType }); size = [0, 0];
    if (mMarch) mMarch.dispose(); mMarch = L.on ? makePass('clouds', marchFrag, C, { CLOUD_STEPS: L.steps, CLOUD_LIGHT: L.light }) : null; if (!mShadow) mShadow = makePass('cloud-shadow', shadowFrag, C);
    if (!L.on) K.view.value = white;
  };
  K.setQuality(quality);
  K.reset = () => { keep = false; frame = 0; };
  // view: {matrixWorld, matrixWorldInverse, position}, tan: half extents, jit: jitter in tangent units, w/h: internal size, accum: true = no history
  K.render = (view, tan, jit, w, h, dt, accum) => {
    const want = L.scale > 0.3 ? 128 : 64; if (tex && tex.n < want) { tex.shape.dispose(); tex.weather.dispose(); tex = null; } if (!tex) noise(); K.time += dt; const p = sky.preset; C.uCov.value.set(K.enabled ? p.cover * (K.coverScale ?? 1) : 0, p.dens, K.enabled ? p.cirrus : 0, K.time * K.wind);
    if ((accum ? frame === 0 : frame % L.every === 0) || K.skyVersion !== sky.version) {
      K.skyVersion = sky.version; const W = 18000, g = W / L.shadow, cs = K.uniforms.uCloudShadowP.value; cs.set(Math.round(view.position.x / g) * g, Math.round(view.position.z / g) * g, 1 / W, clampf((sky.keyDir.y - 0.01) / 0.05) * 0.9); C.uCS.value.copy(cs); runPass(renderer, mShadow, shadow); K.uniforms.uCloudShadow.value = shadow.texture;
    }
    frame++; if (!L.on) return;
    const cw = Math.max(8, Math.round(w * Math.min(1, L.scale))), ch = Math.max(8, Math.round(h * Math.min(1, L.scale)));
    if (cw !== size[0] || ch !== size[1]) { if (hist) hist.forEach((t) => t.dispose()); hist = [0, 1].map(() => makeRT(cw, ch)); size = [cw, ch]; keep = false; }
    C.uCamW.value.copy(view.matrixWorld); C.uTan.value.copy(tan); C.uJitTan.value.copy(jit); C.uCam.value.copy(view.position);
    const o = cur; cur = 1 - cur; C.uHist.value = hist[o].texture; C.uKeep.value = keep && !accum ? 0.90 : 0; runPass(renderer, mMarch, hist[cur]); K.view.value = hist[cur].texture;
    C.uPrevV.value.copy(view.matrixWorldInverse); C.uPrevTan.value.copy(tan); keep = true;
  };
  K.dispose = () => { if (hist) hist.forEach((t) => t.dispose()); if (tex) { tex.shape.dispose(); tex.weather.dispose(); } shadow.dispose(); };
  return K;
}
const clampf = (x) => Math.min(1, Math.max(0, x));
