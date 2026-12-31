// src/render/sky.js — sun, moon and air. Table-based atmosphere after Hillaire (EGSR 2020): transmittance, multiple scattering, sky view, aerial perspective.
// createSky({lat, lon}) can be made before the engine; hours are local solar time unless tz (hours east of UTC) is given;
// date is in today's calendar, default 24 April 1505. The engine calls sky.update(renderer, camera) once per frame and only redoes what changed.
import * as THREE from 'three';
import { UTIL, E_SUN } from './common.glsl.js';
import { makePass, runPass, makeRT, u } from './pass.js';

const RG = 6360, RT = 6440, BR = [7.4e-3, 13.6e-3, 29.8e-3], OZ = [1.65e-3, 1.80e-3, 0.11e-3];   // km, 1/km; averaged over what the sRGB primaries stand for (about 615, 549, 460 nm), so twilight comes out blue, not magenta
const ANG = [0.86, 1.0, 1.26];
const SUN_TINT = [1.0, 0.965, 0.92];                                     // sunlight above the air, linear sRGB
const deg = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;

// ---- sun position, NOAA solar equations. Returns elevation and azimuth (from north, clockwise) in degrees.
export function sunPosition(lat, lon, date, hours, tz) {
  const jd = Date.UTC(date.y, date.m - 1, date.d) / 86400000 + 2440587.5 + (hours - tz) / 24, T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360, M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * deg) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * deg) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * deg) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * deg);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * deg);
  const dec = Math.asin(Math.sin(eps * deg) * Math.sin(lam * deg)), y = Math.tan(eps * deg / 2) ** 2;
  const eot = 4 / deg * (y * Math.sin(2 * L0 * deg) - 2 * e * Math.sin(M * deg) + 4 * e * y * Math.sin(M * deg) * Math.cos(2 * L0 * deg) - 0.5 * y * y * Math.sin(4 * L0 * deg) - 1.25 * e * e * Math.sin(2 * M * deg));
  const tst = (((hours * 60 + eot + 4 * lon - 60 * tz) % 1440) + 1440) % 1440, ha = (tst / 4 - 180) * deg, la = lat * deg;
  const cz = clamp(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha), -1, 1);
  let el = 90 - Math.acos(cz) / deg;
  if (el > -1) el += 1.02 / Math.tan((el + 10.3 / (el + 5.11)) * deg) / 60;     // refraction near the horizon (Saemundsson)
  const az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / deg + 180) % 360;
  return { el, az };
}
const dirFrom = (el, az, v = new THREE.Vector3()) => v.set(Math.cos(el * deg) * Math.sin(az * deg), Math.sin(el * deg), -Math.cos(el * deg) * Math.cos(az * deg));

// what each named time looks like: sun height that defines it, haze (aerosol extinction per km at sea level), mist, clouds, and the photographer's settings
export const TIMES = {
  dawn:    { el: 2.0, rising: true,  haze: 0.050, basin: 1.0, mist: 1.0, cover: 0.13, dens: 0.8, cirrus: 0.55, ev: -0.10, wb: 5500 },
  morning: { el: 26,  rising: true,  haze: 0.047, basin: 0.65, mist: 0.03, cover: 0.20, dens: 0.9, cirrus: 0.25, ev: 0.0, wb: 5800 },
  midday:  { hours: 12.2, haze: 0.055, basin: 0.60, mist: 0.0, cover: 0.27, dens: 1.0, cirrus: 0.18, ev: 0.25, wb: 5900 },
  golden:  { el: 7.0, rising: false, haze: 0.048, basin: 0.95, mist: 0.0, cover: 0.20, dens: 0.9, cirrus: 0.50, ev: 0.0, wb: 6000 },
  dusk:    { el: -3.4, rising: false, haze: 0.050, basin: 1.0, mist: 0.06, cover: 0.17, dens: 0.8, cirrus: 0.70, ev: -0.35, wb: 5100 },
  night:   { hours: 23.0, haze: 0.040, basin: 0.6, mist: 0.10, cover: 0.13, dens: 0.8, cirrus: 0.30, ev: -1.6, wb: 5000 },
};

const ATM = /* glsl */`
const float RG = ${RG.toFixed(1)}, RT = ${RT.toFixed(1)};
const vec3 BR = vec3(${BR.join(',')}), OZ = vec3(${OZ.join(',')});
uniform float uMie;      // scattering + absorption by aerosol at sea level, 1/km
const float HM = 1.2, SSA = 0.93; const vec3 ANG = vec3(0.86, 1.0, 1.26);
void medium(float h, out vec3 sR, out vec3 sM, out vec3 ext){
  float r = exp(-h / 8.0), m = exp(-h / HM) + 0.02 * exp(-h / 6.0);
  sR = BR * r; sM = ANG * uMie * m * SSA; ext = sR + ANG * uMie * m + OZ * max(0.0, 1.0 - abs(h - 25.0) / 15.0);
}
float topDist(float r, float mu){ return max(0.0, -r * mu + sqrt(max(0.0, r * r * (mu * mu - 1.0) + RT * RT))); }
float groundDist(float r, float mu){ float D = r * r * (mu * mu - 1.0) + RG * RG; if (mu >= 0.0 || D < 0.0) return -1.0; return -r * mu - sqrt(D); }
`;
const TLOOK = /* glsl */`
uniform sampler2D uTrans; uniform sampler2D uMulti;
vec2 tUV(float h, float mu){ return vec2(0.5 + 0.5 * sign(mu) * pow(abs(mu), 0.5), sqrt(clamp(h / (RT - RG), 0.0, 1.0))); }
vec3 sunT(float h, float mu){ return texture(uTrans, tUV(h, mu)).rgb; }
vec3 multi(float h, float mu){ return texture(uMulti, vec2(mu * 0.5 + 0.5, sqrt(clamp(h / (RT - RG), 0.0, 1.0)))).rgb; }
float phR(float c){ return 3.0 / (16.0 * NIB_PI) * (1.0 + c * c); }
float phM(float c){ float g = 0.80, g2 = g * g; float a = (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5); float b = (1.0 - 0.09) / pow(1.09 + 0.6 * c, 1.5); return (a * 0.88 + b * 0.12) / (4.0 * NIB_PI); }
// light scattered towards the eye along a ray of length tMax (km); eye at height h0 (km). E: light above the air.
vec3 march(float h0, vec3 d, float tMax, int steps, vec3 L, vec3 E, out vec3 T){
  float r0 = RG + h0, c = dot(d, L); vec3 S = vec3(0.0); T = vec3(1.0); float pr = phR(c), pm = phM(c), t0 = 0.0;
  for (int i = 0; i < steps; i++) {
    float f = (float(i) + 1.0) / float(steps), t1 = tMax * f * f, dt = t1 - t0, t = t0 + dt * 0.4; t0 = t1;
    vec3 p = vec3(0.0, r0, 0.0) + d * t; float r = length(p), h = max(r - RG, 0.0), mu = dot(p / r, L);
    vec3 sR, ext; vec3 sM; medium(h, sR, sM, ext);
    vec3 s = sunT(h, mu) * (sR * pr + sM * pm) + multi(h, mu) * (sR + sM), st = exp(-ext * dt);
    S += T * (s - s * st) / max(ext, 1e-7); T *= st;
  }
  return S * E;
}
`;
const transFrag = UTIL + ATM + /* glsl */`
void main(){
  float a = vUv.x * 2.0 - 1.0, mu = sign(a) * a * a, h = vUv.y * vUv.y * (RT - RG), r = RG + h;
  float gd = groundDist(r, mu), t = topDist(r, mu); vec3 tau = vec3(0.0); const int N = 48;
  for (int i = 0; i < N; i++) { float x = (float(i) + 0.5) / float(N) * t; float hh = sqrt(r * r + x * x + 2.0 * r * mu * x) - RG; vec3 sR, e; vec3 sM; medium(max(hh, 0.0), sR, sM, e); tau += e * t / float(N); }
  // the disc sinks behind the edge of the earth over half a degree
  float muH = -sqrt(max(0.0, 1.0 - (RG / r) * (RG / r))); float vis = smoothstep(-0.0095, 0.0045, mu - muH);
  outColor = vec4(exp(-tau) * vis, 1.0);
}`;
const multiFrag = UTIL + ATM + /* glsl */`
uniform sampler2D uTrans; uniform vec3 uGroundAlb;
vec2 tUV(float h, float mu){ return vec2(0.5 + 0.5 * sign(mu) * pow(abs(mu), 0.5), sqrt(clamp(h / (RT - RG), 0.0, 1.0))); }
void main(){
  float mu = vUv.x * 2.0 - 1.0, h0 = max(vUv.y * vUv.y * (RT - RG), 0.002); vec3 L = vec3(sqrt(max(0.0, 1.0 - mu * mu)), mu, 0.0);
  vec3 L2 = vec3(0.0), F = vec3(0.0); const int ND = 48, NS = 20;
  for (int k = 0; k < ND; k++) {
    float z = 1.0 - (2.0 * float(k) + 1.0) / float(ND), a = float(k) * 2.39996323, q = sqrt(max(0.0, 1.0 - z * z)); vec3 d = vec3(q * cos(a), z, q * sin(a));
    float r0 = RG + h0, gd = groundDist(r0, d.y), t = gd > 0.0 ? gd : topDist(r0, d.y), dt = t / float(NS); vec3 T = vec3(1.0);
    for (int i = 0; i < NS; i++) {
      vec3 p = vec3(0.0, r0, 0.0) + d * (float(i) + 0.35) * dt; float r = length(p), h = max(r - RG, 0.0); vec3 sR, e; vec3 sM; medium(h, sR, sM, e);
      vec3 s = sR + sM, st = exp(-e * dt), g = (1.0 - st) / max(e, 1e-7);
      L2 += T * s * g * texture(uTrans, tUV(h, dot(p / r, L))).rgb / (4.0 * NIB_PI) / float(ND) ; F += T * s * g / float(ND); T *= st;
    }
    if (gd > 0.0) { vec3 p = normalize(vec3(0.0, r0, 0.0) + d * t); float m = dot(p, L); L2 += T * texture(uTrans, tUV(0.0, m)).rgb * uGroundAlb * max(m, 0.0) / NIB_PI / float(ND); }
  }
  outColor = vec4(L2 / (1.0 - min(F, vec3(0.95))), 1.0);
}`;
const viewFrag = UTIL + ATM + TLOOK + /* glsl */`
uniform vec3 uL; uniform vec3 uE; uniform float uH;
void main(){
  vec3 d = nibSkyDir(vUv, uL); float r = RG + uH, gd = groundDist(r, d.y), t = gd > 0.0 ? gd : topDist(r, d.y); vec3 T;
  vec3 c = march(uH, d, t, 40, uL, uE, T);
  outColor = vec4(min(c, vec3(8000.0)), gd > 0.0 ? nibLum(T) : 0.0);
}`;
const aerialFrag = UTIL + ATM + TLOOK + /* glsl */`
uniform vec3 uL; uniform vec3 uE; uniform float uH; uniform float uSlice; uniform float uRange;
void main(){ vec3 d = nibSkyDir(vUv, uL), T; vec3 c = march(uH, d, uRange * uSlice * uSlice, 14, uL, uE, T); outColor = vec4(min(c, vec3(8000.0)), 1.0); }`;

// the sky as light: used for the ambient read-back and the reflection cube
export const SKYLIGHT = /* glsl */`
uniform sampler2D uSkyView; uniform vec3 uL; uniform vec3 uGroundRad; uniform vec4 uCloudAvg; uniform vec3 uCloudLit; uniform vec3 uNightSky;
vec3 skyLight(vec3 d){
  vec3 c = texture(uSkyView, nibSkyUV(normalize(vec3(d.x, max(d.y, 0.0015), d.z)), uL)).rgb + uNightSky;
  return c;
}
float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nibHash(i), nibHash(i + vec2(1.0, 0.0)), f.x), mix(nibHash(i + vec2(0.0, 1.0)), nibHash(i + 1.0), f.x), f.y); }
vec3 envLight(vec3 d){
  vec3 up = skyLight(d); float y = max(d.y, 0.0);
  vec2 p = d.xz / (y + 0.12) * 1.7; float n = cn(p) * 0.55 + cn(p * 2.3 + 7.0) * 0.3 + cn(p * 5.1 + 3.0) * 0.15;     // soft lumps stand in for the clouds
  float k = smoothstep(1.0 - uCloudAvg.x - 0.16, 1.0 - uCloudAvg.x + 0.22, n) * smoothstep(0.02, 0.16, d.y) * uCloudAvg.y;
  float mu = dot(d, uL); vec3 cl = uCloudLit * (0.55 + 0.9 * pow(nibSat(mu * 0.5 + 0.5), 6.0));
  up = mix(up, cl, k * 0.8);
  float g = smoothstep(0.004, -0.05, d.y);
  return mix(up, uGroundRad, g);
}
`.replace('smoothstep(0.004, -0.05, d.y)', '1.0 - smoothstep(-0.05, 0.004, d.y)');
const readFrag = UTIL + SKYLIGHT + /* glsl */`void main(){ float z = vUv.y, a = (vUv.x) * 2.0 * NIB_PI, q = sqrt(max(0.0, 1.0 - z * z)); outColor = vec4(min(envLight(vec3(q * cos(a), max(z, 0.005), q * sin(a))), vec3(500.0)), 1.0); }`;
const envFrag = UTIL + SKYLIGHT + /* glsl */`uniform vec3 uFX; uniform vec3 uFY; uniform vec3 uFZ; void main(){ vec2 p = vUv * 2.0 - 1.0; outColor = vec4(min(envLight(normalize(uFZ + uFX * p.x + uFY * p.y)), vec3(200.0)), 1.0); }`;

export function createSky({ lat = 43.7731, lon = 11.256, date = { y: 1505, m: 4, d: 24 }, tz = null, groundAlbedo = [0.235, 0.17, 0.115], haze = 1, engine = null } = {}) {
  const V3 = THREE.Vector3, zone = tz ?? lon / 15, noon = 12 + zone - lon / 15, sky = {
    lat, lon, date, tz, time: 'golden', hours: 12, haze, sunEl: 0, sunAz: 0, preset: { ...TIMES.golden },
    sunDir: new V3(0, 1, 0), sunColor: new V3(), moonDir: dirFrom(34, 158), moonPhase: 0.93, keyDir: new V3(0, 1, 0), keyColor: new V3(), skySH: Array.from({ length: 9 }, () => new V3()),
    cloudE: new V3(), skyIrradiance: new V3(), groundRadiance: new V3(), version: 0,
  };
  // uniforms every lit material reads
  sky.uniforms = {
    uAerial: u(null), uKeyDir: u(sky.keyDir), uKeyE: u(sky.keyColor), uAir: u(new THREE.Vector4(5e-5, 1200, 60000, 0)), uMist: u(new THREE.Vector4(0, 60, 40, 0.25)), uBasin: u(new THREE.Vector4(0, 45, 110, 0)), uMistCol: u(new V3()),
    uSH: u(sky.skySH), uSkyEnv: u(null), uSkyEnvLod: u(6), uNight: u(0), uBounceAlb: u(new V3(...groundAlbedo)),
  };
  // uniforms of the sky picture itself
  const P = sky.pictureUniforms = {
    uSkyView: u(null), uL: u(new V3(0, 1, 0)), uGroundRad: u(sky.groundRadiance), uCloudAvg: u(new THREE.Vector4(0.3, 0.6, 0, 0)), uCloudLit: u(new V3()), uNightSky: u(new V3()),
    uSunDir: u(sky.sunDir), uSunDisc: u(new V3()), uMoonDir: u(sky.moonDir), uMoonE: u(new V3()), uMoonPhase: u(0.93), uStars: u(0),
  };
  const I = { uMie: u(0.06), uTrans: u(null), uMulti: u(null), uL: P.uL, uE: u(new V3()), uH: u(0.2), uSlice: u(0), uRange: u(60), uGroundAlb: u(new V3(...groundAlbedo)) };
  let R = null, dirtyAir = true, dirtySun = true, lastH = -1, envQueue = 0, buf = null;

  // light left after the air, from height h (km) towards elevation sine mu
  function transmittance(h, mu) {
    const r = RG + h, t = Math.max(0, -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT))), n = 64, tau = [0, 0, 0], mie = I.uMie.value;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * t, hh = Math.max(0, Math.sqrt(r * r + x * x + 2 * r * mu * x) - RG), a = Math.exp(-hh / 8), m = mie * (Math.exp(-hh / 1.2) + 0.02 * Math.exp(-hh / 6)), o = Math.max(0, 1 - Math.abs(hh - 25) / 15); for (let k = 0; k < 3; k++) tau[k] += (BR[k] * a + m * ANG[k] + OZ[k] * o) * t / n; }
    const muH = -Math.sqrt(Math.max(0, 1 - (RG / r) ** 2)), s = clamp((mu - muH + 0.0095) / 0.014, 0, 1), vis = s * s * (3 - 2 * s);
    return tau.map((x) => Math.exp(-x) * vis);
  }
  function solveHours(el, rising) {
    let best = noon, err = 1e9;
    for (let h = rising ? noon - 9 : noon; h <= (rising ? noon : noon + 9); h += 0.01) { const e = Math.abs(sunPosition(lat, lon, date, h, zone).el - el); if (e < err) { err = e; best = h; } }
    return best;
  }
  sky.hoursOf = (id) => TIMES[id].hours ?? solveHours(TIMES[id].el, TIMES[id].rising);

  // id ('golden') or local clock hours (20.1). Between the named times the settings are blended.
  sky.setTime = (t) => {
    let h, p;
    if (typeof t === 'string') { if (!TIMES[t]) throw new Error('unknown time ' + t); h = sky.hoursOf(t); p = { ...TIMES[t] }; sky.time = t; }
    else {
      h = ((t % 24) + 24) % 24; const l = Object.keys(TIMES).map((id) => [sky.hoursOf(id), TIMES[id], id]).sort((a, b) => a[0] - b[0]);
      let i = l.findIndex((x) => x[0] > h); const b = l[i < 0 ? 0 : i], a = l[(i < 0 ? 0 : i) - 1] || l[l.length - 1], span = ((b[0] - a[0]) + 24) % 24 || 24, k = (((h - a[0]) + 24) % 24) / span;
      p = {}; for (const key of ['haze', 'basin', 'mist', 'cover', 'dens', 'cirrus', 'ev', 'wb']) p[key] = lerp(a[1][key], b[1][key], k); sky.time = (k < 0.5 ? a : b)[2];
    }
    sky.hours = h; sky.preset = p; const s = sunPosition(lat, lon, date, h, zone); sky.sunEl = s.el; sky.sunAz = s.az; dirFrom(s.el, s.az, sky.sunDir);
    I.uMie.value = p.haze * sky.haze; dirtyAir = dirtySun = true; light(); return sky;
  };
  sky.setHaze = (k) => { sky.haze = k; return sky.setTime(typeof sky.time === 'string' && Math.abs(sky.hours - sky.hoursOf(sky.time)) < 0.02 ? sky.time : sky.hours); };
  // valley mist: base height of the ground it lies on, thickness, strength multiplier (the world sets this per city)
  sky.setMist = (o = {}) => { Object.assign(sky.mist, o); dirtySun = true; light(); };
  sky.mist = { base: 48, height: 13, strength: 1 };
  // haze that fills the valley (the Arno basin): thick near the river, clear some 150 m up. Same idea, thicker layer, blue rather than white
  sky.setBasin = (o = {}) => { Object.assign(sky.basin, o); dirtySun = true; light(); };
  sky.basin = { base: 45, height: 115, strength: 1 };
  sky.setGround = (rgb) => { groundAlbedo = rgb; sky.uniforms.uBounceAlb.value.fromArray(rgb); I.uGroundAlb.value.fromArray(rgb); sky.invalidate(); };

  function light() {
    const useMoon = sky.sunEl < -8.5, key = useMoon ? sky.moonDir : sky.sunDir, E = useMoon ? [0.055, 0.060, 0.070] : SUN_TINT.map((x) => x * E_SUN);
    sky.isMoonKey = useMoon; sky.keyDir.copy(key); P.uL.value.copy(key); I.uE.value.fromArray(E);
    const T = transmittance(0.15, key.y), Tc = transmittance(1.9, key.y), Ts = transmittance(0.15, sky.sunDir.y);
    sky.keyColor.set(E[0] * T[0], E[1] * T[1], E[2] * T[2]); sky.cloudE.set(E[0] * Tc[0], E[1] * Tc[1], E[2] * Tc[2]);
    if (key.y < 0.002) sky.keyColor.multiplyScalar(clamp((key.y + 0.004) / 0.006, 0, 1));
    sky.sunColor.set(...SUN_TINT.map((x, i) => x * E_SUN * Ts[i])); P.uSunDisc.value.copy(sky.sunColor).multiplyScalar(1 / 6.8e-5 * 0.16);   // the true disc would overflow; bloom restores the glare
    const night = clamp((-3 - sky.sunEl) / 6, 0, 1); sky.uniforms.uNight.value = clamp((1.5 - sky.sunEl) / 6, 0, 1); P.uStars.value = clamp((-6 - sky.sunEl) / 6, 0, 1);
    P.uNightSky.value.set(0.00030, 0.00042, 0.00072).multiplyScalar(night); const Tm = transmittance(0.15, sky.moonDir.y); P.uMoonE.value.set(1.0 * Tm[0], 0.95 * Tm[1], 0.86 * Tm[2]).multiplyScalar(0.35 + 0.65 * (1 - night)); P.uMoonPhase.value = sky.moonPhase;
    sky.uniforms.uAir.value.x = I.uMie.value * 1e-3; const m = sky.mist; sky.uniforms.uMist.value.set(0.0034 * sky.preset.mist * m.strength, m.base, m.height, 0.75);
    const b = sky.basin; sky.uniforms.uBasin.value.set(0.000135 * sky.preset.basin * sky.haze * b.strength, b.base, b.height, 0);
    P.uCloudAvg.value.set(sky.preset.cover, 0.75, 0, 0);
  }

  function init(renderer) {
    R = {
      trans: makeRT(256, 64), multi: makeRT(32, 32), view: makeRT(192, 128), read: makeRT(32, 16, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
      aerial: new THREE.WebGL3DRenderTarget(32, 32, 32, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }),
      env: new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }),
    };
    const at = R.aerial.texture; at.minFilter = at.magFilter = THREE.LinearFilter; at.wrapS = at.wrapT = at.wrapR = THREE.ClampToEdgeWrapping; at.generateMipmaps = false;
    I.uTrans.value = R.trans.texture; I.uMulti.value = R.multi.texture; P.uSkyView.value = R.view.texture; sky.uniforms.uAerial.value = at; sky.uniforms.uSkyEnv.value = R.env.texture;
    R.mT = makePass('sky-transmittance', transFrag, I); R.mM = makePass('sky-multi', multiFrag, I); R.mV = makePass('sky-view', viewFrag, I); R.mA = makePass('sky-aerial', aerialFrag, I);
    R.mR = makePass('sky-read', readFrag, P); R.fx = u(new V3()); R.fy = u(new V3()); R.fz = u(new V3()); R.mE = makePass('sky-env', envFrag, { ...P, uFX: R.fx, uFY: R.fy, uFZ: R.fz });
    buf = new Float32Array(32 * 16 * 4); sky.targets = R;
  }
  // cube faces in GL order; +y up in our world, WebGL cube faces are stored top-down
  const FACES = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
  function ambient(renderer) {
    const lit = () => P.uCloudLit.value.copy(sky.cloudE).multiplyScalar(0.17).add(sky.skyIrradiance.clone().multiplyScalar(0.18));
    sky.skyIrradiance.set(0, 0, 0); lit(); gather(renderer); lit(); gather(renderer); lit();
  }
  function gather(renderer) {
    runPass(renderer, R.mR, R.read); renderer.readRenderTargetPixels(R.read, 0, 0, 32, 16, buf);
    const n = 512, L = Array.from({ length: 9 }, () => [0, 0, 0]), E = [0, 0, 0], w = 2 * Math.PI / n, K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274], A = [Math.PI, 2.094395, 2.094395, 2.094395, 0.785398, 0.785398, 0.785398, 0.785398, 0.785398];
    const add = (x, y, z, c, w) => { const b = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y]; for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) L[k][j] += c[j] * w * b[k] * K[k]; };
    const px = [];
    for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const o = (j * 32 + i) * 4, y = (j + 0.5) / 16, a = (i + 0.5) / 32 * 2 * Math.PI, q = Math.sqrt(1 - y * y), c = [buf[o], buf[o + 1], buf[o + 2]]; add(q * Math.cos(a), y, q * Math.sin(a), c, w); for (let k = 0; k < 3; k++) E[k] += c[k] * y * w; px.push([q * Math.cos(a), y, q * Math.sin(a)]); }
    sky.skyIrradiance.fromArray(E);
    const kd = sky.keyDir.y, G = groundAlbedo.map((a, k) => a * (E[k] + sky.keyColor.getComponent(k) * Math.max(kd, 0) * 0.62) / Math.PI);        // a third of the ground lies in the shadow of walls and trees
    sky.groundRadiance.fromArray(G); for (const [x, y, z] of px) add(x, -y, z, G, w);
    for (let k = 0; k < 9; k++) sky.skySH[k].fromArray(L[k]).multiplyScalar(A[k] * K[k]);
    sky.uniforms.uMistCol.value.copy(sky.skyIrradiance).multiplyScalar(1 / Math.PI).add(sky.groundRadiance).multiplyScalar(0.5);
  }
  function env(renderer) { for (let f = 0; f < 6; f++) { const [x, y, z] = FACES[f]; R.fx.value.fromArray(x); R.fy.value.fromArray(y); R.fz.value.fromArray(z); R.env.texture.generateMipmaps = f === 5; runPass(renderer, R.mE, R.env, f); } }

  sky.update = () => {};                                       // others may call this each frame; the tables are redone by the engine
  sky.renderTables = (renderer, camera) => {
    if (!R) init(renderer);
    const h = clamp((camera ? camera.position.y : 100) / 1000, 0.002, 4), moved = Math.abs(h - lastH) > 0.012 + lastH * 0.04;
    if (!dirtyAir && !dirtySun && !moved) return false;
    const auto = renderer.autoClear; renderer.autoClear = false;
    if (dirtyAir) { runPass(renderer, R.mT, R.trans); runPass(renderer, R.mM, R.multi); }
    I.uH.value = lastH = h; I.uRange.value = sky.uniforms.uAir.value.z / 1000; runPass(renderer, R.mV, R.view);
    for (let i = 0; i < 32; i++) { I.uSlice.value = (i + 0.5) / 32; runPass(renderer, R.mA, R.aerial, i); }
    if (dirtyAir || dirtySun) { ambient(renderer); env(renderer); sky.version++; }
    dirtyAir = dirtySun = false; renderer.autoClear = auto; renderer.setRenderTarget(null); return true;
  };
  sky.invalidate = () => { dirtyAir = dirtySun = true; };
  sky.dispose = () => { if (R) for (const k in R) if (R[k].dispose) R[k].dispose(); R = null; };
  sky.setTime('golden'); if (engine) engine.setSky(sky);
  return sky;
}
