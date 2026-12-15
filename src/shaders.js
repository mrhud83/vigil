// src/shaders.js — all GLSL (ES 3.00). Materials are THREE.RawShaderMaterial with glslVersion GLSL3.
import { SKY, MATS } from '../world/defs.js';
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`;
export const NWAKE = 24, NWATER = 6, NMODEL = 64;   // NMODEL: scanned-model texture slots (world/models.js MAX_SLOTS)

export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow; precision highp sampler3D;
#define PI 3.14159265359
uniform vec3 uSunDir; uniform vec3 uSunE; uniform float uTime; uniform vec2 uJit;   // uJit: per-frame offset of the dither pattern (temporal accumulation averages it)
float sat(float x){ return clamp(x, 0.0, 1.0); }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float ign(vec2 p){ p += uJit; return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 vogel(int i, int n, float phi){ float r = sqrt((float(i) + 0.5) / float(n)); float a = float(i) * 2.39996323 + phi; return r * vec2(cos(a), sin(a)); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;

export const SKYFN = /* glsl */`
vec3 skyBase(vec3 d){
  float mu = max(dot(d, uSunDir), 0.0);
  float g = pow(mu, 6.0) * 0.6 + pow(mu, 48.0) * 2.0;
  vec3 hor = ${v3(SKY.horizon)}, zen = ${v3(SKY.zenith)}, glow = ${v3(SKY.glow)}, gnd = ${v3(SKY.ground)};
  if (d.y >= 0.0) return mix(hor, zen, pow(d.y, 0.42)) + glow * g;
  return mix(hor + glow * g, gnd, min(1.0, -d.y * 6.0));
}
// full sky for display: thin cloud streaks and the sun disc
vec3 skyFull(vec3 d, sampler2D noiseTex){
  vec3 c = skyBase(d);
  float mu = dot(d, uSunDir);
  if (d.y > 0.0) {
    vec2 cp = d.xz / (d.y + 0.10);
    float cl = texture(noiseTex, cp * vec2(0.022, 0.05) + vec2(uTime * 0.0005, 0.0)).r * 0.62 + texture(noiseTex, cp * 0.11).g * 0.28 + texture(noiseTex, cp * 0.29).b * 0.14;
    cl = smoothstep(0.50, 0.86, cl) * smoothstep(0.0, 0.10, d.y);
    vec3 lit = mix(vec3(0.62, 0.46, 0.44), vec3(3.2, 1.9, 1.0), pow(max(mu, 0.0), 3.0) * 0.8 + 0.2);
    c = mix(c, lit, cl * 0.7);
  }
  c += vec3(1.0, 0.72, 0.42) * (smoothstep(0.99965, 0.99985, mu) * 300.0 + pow(max(mu, 0.0), 900.0) * 16.0);
  return c;
}
`;

export const WAKEFN = /* glsl */`
// ---- rings spreading from footsteps and drips: analytic wave packets (height in metres, xy slope) ----
uniform vec4 uWake[${NWAKE}];   // x, z, birth time, strength
vec3 wakeAt(vec2 p){
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${NWAKE}; i++) {
    vec4 w = uWake[i]; float age = uTime - w.z; if (w.w <= 0.0 || age < 0.0 || age > 7.0) continue;
    vec2 d = p - w.xy; float r = length(d) + 1e-4, front = 0.10 + age * (0.46 + 0.08 * w.w);
    float x = r - front, sig = 0.10 + 0.13 * age, env = exp(-x * x / (sig * sig)), k = 30.0 / (1.0 + 0.22 * age);
    float amp = 0.011 * w.w * exp(-age * 0.42) / (1.0 + 0.55 * r) * smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(5.5, 7.0, age));
    float s = sin(k * x), c = cos(k * x);
    float h = amp * env * s, dh = amp * env * (k * c - 2.0 * x / (sig * sig) * s);
    acc += vec3(h, dh * d / r);
  }
  return acc;
}
`;

export const LIGHTFN = /* glsl */`
uniform sampler2DShadow uShadow; uniform sampler2D uShadowD; uniform mat4 uShadowM; uniform vec4 uShadowP; // world width, world height (m), depth range (m), softness (tan)
uniform vec2 uShadowT;   // texel size (uv)
float shadow1(vec3 P){
  vec3 s = (uShadowM * vec4(P, 1.0)).xyz;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  return texture(uShadow, vec3(s.xy, s.z - 0.06 / uShadowP.z));
}
float sunShadow(vec3 P, vec3 N, float noise){
  float ndl = sat(dot(N, uSunDir));
  vec3 s = (uShadowM * vec4(P + N * (0.018 + 0.05 * (1.0 - ndl)), 1.0)).xyz;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float phi = noise * 6.2831853, bias = 0.022 / uShadowP.z;
#ifdef SHADOW_TAPS
  vec2 inv = 1.0 / uShadowP.xy; float srm = uShadowP.w * 26.0, bd = 0.0, bn = 0.0;   // search radius in metres
  for (int i = 0; i < 8; i++) { float d = texture(uShadowD, s.xy + vogel(i, 8, phi) * srm * inv).r; if (d < s.z - bias) { bd += d; bn += 1.0; } }
  if (bn < 0.5) return texture(uShadow, vec3(s.xy, s.z - bias));
  float dist = (s.z - bd / bn) * uShadowP.z;
  vec2 r = clamp(dist * uShadowP.w * inv, uShadowT * 1.2, srm * inv);
  float sum = 0.0;
  for (int i = 0; i < SHADOW_TAPS; i++) sum += texture(uShadow, vec3(s.xy + vogel(i, SHADOW_TAPS, phi + 1.7) * r, s.z - bias));
  return sum / float(SHADOW_TAPS);
#else
  return texture(uShadow, vec3(s.xy, s.z - bias));
#endif
}
float D_GGX(float NdH, float a){ float a2 = a * a, d = NdH * NdH * (a2 - 1.0) + 1.0; return a2 / (PI * d * d + 1e-7); }
vec3 specGGX(vec3 N, vec3 V, vec3 Ld, float rough, vec3 F0){
  vec3 H = normalize(V + Ld); float NdH = sat(dot(N, H)), NdV = max(dot(N, V), 1e-3), NdL = max(dot(N, Ld), 1e-3), VdH = sat(dot(V, H));
  float a = max(rough * rough, 0.0025), k = a * 0.5;
  float vis = 1.0 / ((NdV * (1.0 - k) + k) * (NdL * (1.0 - k) + k) * 4.0);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - VdH, 5.0);
  return min(D_GGX(NdH, a) * vis, 120.0) * F;
}
vec3 envBRDF(vec3 F0, float rough, float NdV){
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a004 = min(r.x * r.x, exp2(-9.28 * NdV)) * r.x + r.y; vec2 AB = vec2(-1.04, 1.04) * a004 + r.zw; return F0 * AB.x + AB.y;
}
uniform samplerCube uProbe; uniform vec3 uProbePos; uniform vec3 uProbeMin; uniform vec3 uProbeMax; uniform float uProbeLum;
vec3 probeSpec(vec3 P, vec3 R, float rough){
  vec3 t1 = (uProbeMax - P) / R, t2 = (uProbeMin - P) / R, tm = max(t1, t2); float t = min(min(tm.x, tm.y), tm.z);
  vec3 dir = (P + R * max(t, 0.0)) - uProbePos;
  return min(textureLod(uProbe, dir, sqrt(rough) * 6.0).rgb, vec3(30.0));
}
uniform vec4 uFlash; uniform vec3 uFlashPos; uniform vec3 uFlashDir; // intensity, cosOuter, cosInner, -
vec3 flashLight(vec3 P, out vec3 Lf){
  Lf = uFlashPos - P; float d2 = dot(Lf, Lf); Lf *= inversesqrt(d2);
  float c = dot(-Lf, uFlashDir), cone = smoothstep(uFlash.y, uFlash.z, c);
  float ring = 0.85 + 0.15 * cos(acos(clamp(c, -1.0, 1.0)) * 60.0);
  return uFlash.x * vec3(1.0, 0.93, 0.80) * cone * ring * (1.0 + 1.5 * smoothstep(0.975, 1.0, c)) / (d2 + 0.4);
}
// rippling pattern of sunlight refracted / reflected by water
uniform sampler2D uNoise;
float caustic(vec2 p, float t){
  vec2 a = texture(uNoise, p * 0.11 + vec2(t * 0.011, t * 0.007)).rg, b = texture(uNoise, p * 0.17 - vec2(t * 0.009, -t * 0.013)).gb;
  float c = 1.0 - abs(a.x + b.x - 1.0) * 2.2, e = 1.0 - abs(a.y + b.y - 1.0) * 2.2;
  return pow(sat(c), 3.0) * 2.2 + pow(sat(e), 4.0) * 1.6 + 0.25;
}
uniform vec4 uWaterRect[${NWATER}]; uniform vec4 uWaterInfo[${NWATER}]; uniform vec4 uWaterBox[${NWATER}];   // box: the room that holds the water (its light stays in it)
//   // rect: x0,z0,x1,z1 — info: surface y, kind (0 none, 1 pool, 2 sheet), -, -
int waterAt(vec2 xz){ for (int i = 0; i < ${NWATER}; i++) { vec4 r = uWaterRect[i]; if (uWaterInfo[i].y > 0.5 && xz.x > r.x && xz.y > r.y && xz.x < r.z && xz.y < r.w) return i; } return -1; }
// sunlight bounced off a pool onto P (N: surface normal): moving caustic glow on walls and ceilings
vec3 waterBounce(vec3 P, vec3 N){
  vec3 Lr = vec3(uSunDir.x, -uSunDir.y, uSunDir.z); float nl = dot(N, Lr); if (nl <= 0.0) return vec3(0.0);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${NWATER}; i++) {
    if (uWaterInfo[i].y < 0.5) continue; float wy = uWaterInfo[i].x; if (P.y < wy + 0.02) continue;
    vec4 bx = uWaterBox[i]; if (P.x < bx.x || P.z < bx.y || P.x > bx.z || P.z > bx.w) continue;
    float t = (P.y - wy) / uSunDir.y; vec3 Q = P + Lr * t; vec4 r = uWaterRect[i];
    if (Q.x < r.x || Q.z < r.y || Q.x > r.z || Q.z > r.w) continue;
    float c = caustic(Q.xz * (2.2 / (1.0 + t * 0.06)), uTime);
    acc += uSunE * (0.085 * nl * shadow1(Q + vec3(0.0, 0.03, 0.0)) * c);
  }
  return acc;
}
`;

// ------------------------------------------------------------------------------------------------
const WIND = /* glsl */`
#ifdef CUTOUT
  { float w = aMT.x / 255.0; float ph = dot(position.xz, vec2(0.37, 0.29));
    vec3 sway = vec3(sin(uTime * 1.3 + ph) + 0.5 * sin(uTime * 2.9 + ph * 2.3), 0.35 * sin(uTime * 2.1 + ph * 1.7), cos(uTime * 1.1 + ph * 1.3) + 0.5 * sin(uTime * 3.7 + ph * 3.1));
    float gust = 0.6 + 0.4 * sin(uTime * 0.31 + position.x * 0.11 + position.z * 0.07);
    P += sway * (w * w * 0.035 * gust); }
#endif
`;
export const worldVert = /* glsl */`
in vec3 position; in vec4 aNrm; in vec2 uv; in vec2 aLM; in vec4 aMT; in vec4 aLight; in vec4 aLdir;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec2 vLM; flat out float vMat; out vec3 vTint; out vec3 vIrr; out vec3 vLd; out float vWet;
void main(){ vec3 P = position;
${WIND}
  vP = P; vN = aNrm.xyz; vWet = aNrm.w; vUv = uv; vLM = aLM; vMat = aMT.x; vTint = aMT.yzw / 127.5; vIrr = aLight.rgb; vLd = aLdir.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
#ifdef DECAL
  bool bronze = (int(aMT.x + 0.5) & 7) == 2;
#ifdef DECAL_MUL
  if (bronze) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#else
  if (!bronze) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
#endif
}
`;
const VARY = /* glsl */`in vec3 vP; in vec3 vN; in vec2 vUv; in vec2 vLM; flat in float vMat; in vec3 vTint; in vec3 vIrr; in vec3 vLd; in float vWet;
uniform vec3 cameraPosition; uniform vec2 uRes; uniform float uBounce; uniform float uClipY; uniform mat4 viewMatrix;
uniform sampler2D uLM; uniform sampler2D uLMD;
layout(location = 0) out vec4 outColor;
mat3 tbn(vec3 N, vec3 P, vec2 uv){
  vec3 dp1 = dFdx(P), dp2 = dFdy(P); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 dp2p = cross(dp2, N), dp1p = cross(N, dp1);
  vec3 T = dp2p * du1.x + dp1p * du2.x, B = dp2p * du1.y + dp1p * du2.y;
  float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  return mat3(T * im, B * im, N);
}
// baked indirect light: light map where the surface has one, else per-vertex
void baked(out vec3 irr, out vec3 ld){
  if (vLM.x >= 0.0) { irr = texture(uLM, vLM).rgb; ld = texture(uLMD, vLM).xyz * 2.0 - 1.0; } else { irr = vIrr; ld = vLd; }
}
`;
const CONTACT = /* glsl */`
#ifdef PASS_MAIN
uniform sampler2D uDepth; uniform mat4 uInvProj; uniform mat4 uProj;
// short screen-space ray towards the sun: grounds pebbles, leaves and other detail the shadow map cannot resolve
float contactShadow(vec3 P, float noise, float dist){
  float reach = min(0.22, 0.04 + dist * 0.03); if (dist > 22.0) return 1.0;
  vec3 a = (viewMatrix * vec4(P, 1.0)).xyz, dv = mat3(viewMatrix) * uSunDir * reach; float occ = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 q = a + dv * ((float(i) + 0.35 + noise) / 8.0);
    vec4 c = uProj * vec4(q, 1.0); vec2 u = c.xy / c.w * 0.5 + 0.5; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) break;
    float d = texture(uDepth, u).r; vec4 s = uInvProj * vec4(u * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); float sz = s.z / s.w;
    float dz = sz - q.z;                           // > 0: something is in front of the ray point
    if (dz > 0.006 + 0.0015 * dist && dz < 0.10 + 0.02 * dist) occ = max(occ, 1.0 - float(i) / 10.0);
  }
  return 1.0 - occ * (1.0 - smoothstep(14.0, 22.0, dist));
}
#endif
`;

// scanned models (world/models.js): opaque vertices with material >= 128 sample slot (mat - 128) of the model atlas with the
// model's own UVs; cutout vertices whose u >= 4 encode u = 4 * (slot + 1) + u_local. uModelRect: (page + x0, y0, size, ±size)
// in page units, negative w = the slot's UVs repeat (wrap inside the rect), else clamp half a texel inside it.
const MODELFN = /* glsl */`
uniform sampler2DArray uModelA; uniform sampler2DArray uModelN; uniform vec4 uModelRect[${NMODEL}];
vec3 modelUV(int slot, vec2 uv, out vec2 gx, out vec2 gy){
  vec4 r = uModelRect[slot]; float page = floor(r.x), sz = r.z; vec2 o = vec2(r.x - page, r.y);
  float ht = 0.5 / float(textureSize(uModelA, 0).x);
  gx = dFdx(uv) * sz; gy = dFdy(uv) * sz;
  float cap = sz * 0.25; gx = clamp(gx, -cap, cap); gy = clamp(gy, -cap, cap);   // keep the footprint inside the slot
  vec2 l = r.w < 0.0 ? fract(uv) : uv;
  return vec3(o + clamp(l * sz, ht, sz - ht), page);
}
`;
export const worldFrag = /* glsl */`
${COMMON}${VARY}${LIGHTFN}${WAKEFN}${CONTACT}${MODELFN}
uniform sampler2DArray uTexA; uniform sampler2DArray uTexN; uniform float uRep[${MATS.length}]; uniform float uMetal[${MATS.length}]; uniform float uRelief[${MATS.length}]; uniform float uParallax;
uniform float uStoneScan[${NMODEL}];
uniform sampler2D uAO; uniform sampler2D uReflFloor; uniform float uReflOn; uniform float uReflY;
void main(){
#ifdef PASS_REFL
  if (vP.y < uClipY) discard;
#endif
  int layer = int(vMat + 0.5); bool mdl = layer >= 128; int slot = layer - 128; if (mdl) layer = 0; float fl = float(layer);
  vec3 Ng = normalize(vN);
  vec3 Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist;
  vec2 uv = mdl ? vUv : vUv / uRep[layer];
  vec2 gx = dFdx(uv), gy = dFdy(uv); mat3 TB = tbn(Ng, vP, uv); float pshadow = 1.0;
#ifdef PASS_MAIN
  if (!mdl) {
  // ---- relief: march the height field along the view ray (parallax occlusion), then towards the sun for self-shadowing
  float pk = uRelief[layer] / uRep[layer] * uParallax * (1.0 - smoothstep(7.0, 13.0, dist));
  if (pk > 2e-5) {
    vec3 vt = vec3(dot(V, TB[0]), dot(V, TB[1]), max(dot(V, Ng), 0.0));
    float ns = mix(18.0, 7.0, vt.z); vec2 duv = -vt.xy / max(vt.z, 0.22) * pk / ns;
    float d = 0.0, dprev = 0.0, hprev = 0.0, h = 1.0 - textureGrad(uTexN, vec3(uv, fl), gx, gy).b; vec2 u = uv;
    for (int i = 0; i < 18; i++) { if (d >= h || float(i) >= ns) break; dprev = d; hprev = h; d += 1.0 / ns; u += duv; h = 1.0 - textureGrad(uTexN, vec3(u, fl), gx, gy).b; }
    float w = clamp((h - d) / ((h - d) - (hprev - dprev) - 1e-5), 0.0, 1.0); u -= duv * w; d -= w / ns; uv = u;
    vec3 lt = vec3(dot(uSunDir, TB[0]), dot(uSunDir, TB[1]), dot(uSunDir, Ng));
    if (lt.z > 0.02) { float occ = 0.0; vec2 ls = lt.xy / max(lt.z, 0.15) * pk; for (int i = 1; i <= 6; i++) { float t = float(i) / 6.0 * d; float hh = 1.0 - textureGrad(uTexN, vec3(u + ls * t, fl), gx, gy).b; occ = max(occ, (d - t - hh) * (1.0 - float(i) / 8.0)); } pshadow = 1.0 - clamp(occ * 9.0, 0.0, 0.85); }
  }
  }
#endif
  vec4 ar, nh; float mMetal = 0.0;
  vec2 mp = abs(Ng.y) > 0.5 ? vP.xz : (abs(Ng.x) > 0.5 ? vP.zy : vP.xy);
  vec4 m1 = texture(uNoise, mp * 0.021), m2 = texture(uNoise, mp * 0.137 + 0.31), m3 = texture(uNoise, mp * 0.61 + 0.7);
  if (mdl) {
    // scanned model: its own photographed albedo / normal / roughness / AO; the scan already carries its tiling-free detail
    vec2 mgx, mgy; vec3 mu = modelUV(slot, uv, mgx, mgy);
    ar = textureGrad(uModelA, mu, mgx, mgy); vec4 mn = textureGrad(uModelN, mu, mgx, mgy);
    nh = vec4(mn.rg, 0.5, mn.a); mMetal = mn.b;
    ar.rgb *= 0.88 + 0.24 * (m1.r * 0.6 + m2.g * 0.4);   // a whisper of world tone so it sits in the same weather
  } else {
    ar = textureGrad(uTexA, vec3(uv, fl), gx, gy); nh = textureGrad(uTexN, vec3(uv, fl), gx, gy);
    // ---- break up the tiling: a much larger copy of the same layer drifts the value, world noise drifts the tone
    vec3 big = textureLod(uTexA, vec3(uv * 0.173 + 0.37, fl), 3.0).rgb, mean = textureLod(uTexA, vec3(uv, fl), 9.0).rgb;
    ar.rgb *= mix(vec3(1.0), big / max(mean, vec3(0.02)), 0.55);
    ar.rgb *= 0.70 + 0.60 * (m1.r * 0.6 + m2.g * 0.4);
  }
  vec3 albedo = ar.rgb; float rough = ar.a, height = nh.b, cav = nh.a;
  albedo *= vTint;
  // ---- weathering in world space
  float wallish = 1.0 - smoothstep(0.3, 0.75, abs(Ng.y)), upf = smoothstep(0.6, 0.95, Ng.y);
  float streak = texture(uNoise, vec2((abs(Ng.x) > 0.5 ? vP.z : vP.x) * 0.9, vP.y * 0.045)).r;                  // rain / leak streaks run down walls
  // Keep weathering on porous surfaces. This leaves the photographed patina on props intact.
  bool masonry = !mdl && (layer <= 4 || layer == 8 || layer == 9 ||
                         (layer >= 18 && layer <= 23) || layer == 25 || layer == 26);
  float porous = masonry ? 1.0 : 0.0;
  float seep = smoothstep(0.48, 0.79, streak * 0.67 + m1.g * 0.33);
  float leak = porous * wallish * seep;
  float splash = porous * wallish * (1.0 - smoothstep(0.0, 1.3, vP.y)) *
                 (0.35 + m2.b) * smoothstep(-0.08, 0.05, vP.y);
  float mineral = leak * smoothstep(0.53, 0.80, m3.r) * (1.0 - 0.6 * splash);
  albedo *= mix(vec3(1.0), vec3(0.58, 0.56, 0.48), leak * 0.72 + splash * 0.32);
  albedo = mix(albedo, albedo * 0.72 + vec3(0.14, 0.13, 0.11), mineral * 0.62);
  rough = mix(rough, min(rough, 0.41), leak * 0.58);
  rough = mix(rough, 0.88, mineral * 0.54);
  float damp = 1.0 - smoothstep(-2.0, 3.5, vP.y);
  float growth = porous * wallish * damp * smoothstep(0.57, 0.78, m1.b * 0.7 + m3.r * 0.3);
  albedo *= mix(vec3(1.0), vec3(0.52, 0.67, 0.45), growth * 0.60);
  // Missing paste exposes darker aggregate and a pale, rough lip. Correlate
  // the colour, roughness and normal so the chips read under moving light.
  float stone = mdl ? uStoneScan[slot] : porous;
  vec2 chipUV = mdl ? vec2(dot(vP, vec3(0.83, 0.44, 0.32)),
                           dot(vP, vec3(-0.24, 0.83, -0.49))) : mp;
  float damaged = smoothstep(0.38, 0.71, m2.g * 0.55 + m3.b * 0.45);
  vec4 grain = texture(uNoise, chipUV * 3.9 + m3.rg * 0.34);
  float chip = grain.b * 0.67 + m3.r * 0.33 + 0.18 * damaged;
  float pocket = smoothstep(0.53, 0.71, chip);
  float lip = smoothstep(0.46, 0.58, chip) * (1.0 - pocket);
  float grit = stone * (0.45 + 0.55 * damaged);
  float reliefFade = 1.0 - smoothstep(16.0, 32.0, dist);
  float pitHeight = (lip * 0.0009 - pocket * 0.0045 + (grain.r - 0.5) * 0.0014) * grit;
  albedo *= 1.0 - reliefFade * grit * (pocket * 0.37 + (1.0 - grain.g) * 0.10);
  albedo += vec3(0.042, 0.037, 0.030) * lip * grit * reliefFade;
  rough = mix(rough, 0.90, (pocket * 0.72 + lip * 0.28) * grit);
  cav *= 1.0 - pocket * grit * 0.32;
  // ---- close-up detail: the layer's own relief again at a finer scale
  float near = 1.0 - smoothstep(2.0, 9.0, dist);
  vec4 nd = mdl ? vec4(0.5, 0.5, 0.5, 0.72) : textureGrad(uTexN, vec3(uv * 4.3 + 0.17, fl), gx * 4.3, gy * 4.3);
#ifdef PASS_REFL
  vec3 N = Ng;
#else
  vec2 slope = nh.rg * 2.0 - 1.0;
  vec2 detail = nd.rg * 2.0 - 1.0;
  float slopeLen = min(dot(slope, slope), 0.99);
  vec3 nt = normalize(vec3(slope * (1.0 + 0.22 * porous) + detail * 0.50 * near,
                           sqrt(1.0 - slopeLen)));
  // Filter the tightest highlights as normal detail approaches pixel size.
  vec2 footprint = max(abs(gx), abs(gy)) * vec2(textureSize(uTexN, 0).xy);
  float specAA = min(0.12, (slopeLen + dot(detail, detail) * near) *
                     smoothstep(0.8, 4.0, max(footprint.x, footprint.y)) * 0.36);
  if (!mdl) rough = sqrt(rough * rough + specAA);
  vec3 N = normalize(TB * nt);
#ifdef PASS_MAIN
  // Surface gradients use metres, independent of UV orientation and repeat size.
  vec3 dpdx = dFdx(vP), dpdy = dFdy(vP);
  vec3 rx = cross(dpdy, Ng), ry = cross(Ng, dpdx);
  float det = dot(dpdx, rx);
  vec2 dh = vec2(dFdx(pitHeight), dFdy(pitHeight));
  if (abs(det) > 1e-9) {
    vec3 gradient = (dh.x * rx + dh.y * ry) / det;
    N = normalize(N - gradient * (reliefFade * 0.90 / max(1.0, length(gradient))));
  }
#endif
#endif
  albedo *= 1.0 + (nd.a - 0.72) * 0.55 * near; cav *= mix(1.0, nd.a, 0.5 * near);
  // dust settles on upward faces
  float dust = upf * (0.20 + 0.5 * m2.r);
  // ---- water: damp, puddles, shallow sheets, pool waterlines
  float wet = 0.0, puddle = 0.0; vec3 wk = vec3(0.0);
  int wi = waterAt(vP.xz);
  if (Ng.y > 0.8 && !mdl) {
    float pn = texture(uNoise, vP.xz * 0.043).b * 0.62 + texture(uNoise, vP.xz * 0.0113 + 0.5).a * 0.62;
    float lvl = pn * mix(0.55, 1.12, sat(vWet)) - height * 0.20;
    wet = smoothstep(0.52, 0.70, lvl);
    puddle = smoothstep(0.715, 0.745, lvl);
    if (wi >= 0 && uWaterInfo[wi].y > 1.5) { float depth = uWaterInfo[wi].x - vP.y + (height - 0.5) * 0.025; puddle = max(puddle, smoothstep(-0.004, 0.006, depth)); wet = max(wet, puddle); }
  }
  if (wi >= 0 && uWaterInfo[wi].y < 1.5) { float wy = uWaterInfo[wi].x; if (vP.y < wy + 0.45) wet = max(wet, 1.0 - smoothstep(wy + 0.05, wy + 0.45, vP.y)); }
  albedo = mix(albedo, albedo * 0.72 + vec3(0.085, 0.075, 0.060), dust * (1.0 - wet));
  rough = mix(rough, 0.92, dust * 0.6 * (1.0 - wet));
  albedo *= mix(1.0, 0.50, wet); rough = mix(rough, min(rough, 0.20), wet * 0.85);
  if (puddle > 0.0) { wk = wakeAt(vP.xz); vec2 rip = (texture(uNoise, vP.xz * 0.9 + uTime * vec2(0.013, 0.009)).rg - 0.5) * 0.02;
    rough = mix(rough, 0.03, puddle); albedo *= mix(1.0, 0.62, puddle); N = normalize(mix(N, normalize(vec3(-wk.y - rip.x, 1.0, -wk.z - rip.y)), puddle * 0.97)); }

  float NdV = max(dot(N, V), 1e-3);
  float metal = mdl ? mMetal : uMetal[layer];
  if (layer == 6 && !mdl) metal *= 1.0 - smoothstep(0.0, 0.06, albedo.g - albedo.r);   // verdigris is not metallic
  vec3 F0 = mix(vec3(0.04), albedo, metal), diffC = albedo * (1.0 - metal);
  float ao = 1.0;
#ifdef PASS_MAIN
  ao = texture(uAO, gl_FragCoord.xy / uRes).r;
#endif
  float aoc = ao * mix(1.0, cav, 0.85);
  // ---- direct sun
  float noise = ign(gl_FragCoord.xy), NdL = dot(N, uSunDir), sh = 0.0;
  if (NdL > 0.0 && dot(Ng, uSunDir) > -0.08) {
    sh = sunShadow(vP, Ng, noise);
#ifdef PASS_MAIN
    if (sh > 0.01) sh *= contactShadow(vP + Ng * 0.004, noise, dist);
#endif
  }
  vec3 sunL = uSunE * sh * mix(1.0, cav, 0.5) * pshadow;
  if (wi >= 0 && uWaterInfo[wi].y < 1.5 && vP.y < uWaterInfo[wi].x) sunL *= caustic(vP.xz * 1.6, uTime) * 0.75 * exp((vP.y - uWaterInfo[wi].x) * 0.5);
  vec3 col = (diffC / PI + specGGX(N, V, uSunDir, rough, F0)) * sunL * max(NdL, 0.0);
  // ---- baked indirect (multi-bounce GI), tilted by the dominant direction so relief reads in the shade
  vec3 bIrr, bLd; baked(bIrr, bLd);
  float dk = clamp(1.0 + 1.65 * dot(N - Ng, bLd), 0.24, 1.65);
  vec3 irr = mix(vec3(0.010, 0.012, 0.016), bIrr * dk, uBounce);
  col += diffC * irr * aoc;
#ifndef PASS_PROBE
  col += diffC / PI * waterBounce(vP, N) * uBounce;
  // ---- indirect specular
  vec3 R = reflect(-V, N);
  float k = clamp(sqrt(lum(bIrr) / uProbeLum), 0.25, 1.8);
  vec3 env = probeSpec(vP, R, rough) * k * mix(0.25, 1.0, uBounce);
#ifdef PASS_MAIN
  if (uReflOn > 0.5 && Ng.y > 0.9 && abs(vP.y - uReflY) < 0.06) {
    float a = rough * rough;
    vec3 dn = N - Ng; vec2 ruv = gl_FragCoord.xy / uRes + vec2(dot(dn, vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x)), dot(dn, vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y))) * 0.5 / (1.0 + dist * 0.06);
    env = min(textureLod(uReflFloor, ruv, log2(1.0 + a * 110.0)).rgb, vec3(48.0));
  }
#endif
  col += env * envBRDF(F0, rough, NdV) * min(1.0, aoc + 0.15);
  // ---- flashlight
  if (uFlash.x > 0.0) { vec3 Lf; vec3 f = flashLight(vP, Lf); float nl = max(dot(N, Lf), 0.0); col += (diffC / PI + specGGX(N, V, Lf, rough, F0)) * f * nl; }
#endif
  if (int(vMat + 0.5) == 29 && vTint.r > 1.93) col = vec3(1.0, vTint.g * 0.5, vTint.b * 0.5) * 0.90 * (0.55 + 0.45 * abs(normalize(vN).y * 0.5 + 0.5));   // a glowing surface (see GLOW_E)
  col = min(max(col, vec3(0.0)), vec3(2000.0)); outColor = vec4(col, 1.0);
}
`;

// Decals. Paint, stains, paper and carving MULTIPLY what is already in the frame, so they inherit the wall's exact light
// (light map, sun, contact shadow, flashlight) and its grain shows through. Bronze inlay is drawn separately, with its own shading.
export const decalFrag = /* glsl */`
${COMMON}${VARY}${LIGHTFN}
uniform sampler2DArray uDecal; uniform sampler2D uAO;
void main(){
#ifdef PASS_REFL
  if (vP.y < uClipY) discard;
#endif
  int code = int(vMat + 0.5), kind = code & 7; float page = float(code >> 3);
  vec4 t = texture(uDecal, vec3(vUv, page));
  if (t.a < 0.004) discard;
  vec3 Ng = normalize(vN), N = Ng, V = normalize(cameraPosition - vP);
  vec2 ts = 1.0 / vec2(textureSize(uDecal, 0).xy);
  vec2 g = vec2(0.0);
  if (kind > 0) {
    float e = 1.6; g = vec2(texture(uDecal, vec3(vUv + vec2(ts.x * e, 0.0), page)).a - texture(uDecal, vec3(vUv - vec2(ts.x * e, 0.0), page)).a, texture(uDecal, vec3(vUv + vec2(0.0, ts.y * e), page)).a - texture(uDecal, vec3(vUv - vec2(0.0, ts.y * e), page)).a);
    mat3 M = tbn(Ng, vP, vUv);
    N = normalize(Ng + (M[0] * g.x + M[1] * g.y) * (kind == 1 ? 2.6 : -0.9));
  }
  vec2 mp = abs(Ng.y) > 0.5 ? vP.xz : (abs(Ng.x) > 0.5 ? vP.zy : vP.xy);
  float n1 = texture(uNoise, mp * 0.9).r, n2 = texture(uNoise, mp * 0.23).g;
#ifdef DECAL_MUL
  vec3 factor; float alpha;
  if (kind == 0) {                       // paint / stains / paper
    alpha = t.a * mix(0.70, 1.0, smoothstep(0.25, 0.75, n1 * 0.6 + n2 * 0.5));          // paint wears unevenly
    if (Ng.y > 0.5) alpha *= mix(0.55, 1.0, smoothstep(0.02, 0.10, lum(t.rgb)));         // dark floor stains stay translucent
    factor = min(t.rgb * vTint / 0.30, vec3(3.6));
  } else {                               // carved into the surface
    float a = t.a; alpha = smoothstep(0.03, 0.30, a + length(g) * 1.5) * 0.95;
    float sunny = dot(Ng, uSunDir) > 0.0 ? shadow1(vP + Ng * 0.03) : 0.0;
    vec3 Ld = normalize(mix(vLd + Ng * 0.2, uSunDir, sunny));
    float relief = clamp(1.0 + 2.6 * dot(N - Ng, Ld), 0.25, 1.9);
    factor = vec3(0.90, 0.88, 0.84) * (1.0 - 0.72 * smoothstep(0.1, 0.9, a)) * relief;
  }
  outColor = vec4(factor * alpha, alpha);   // blended as dst * (rgb + 1 - a)
#else
  float ao = 1.0;                         // bronze inlay
#ifdef PASS_MAIN
  ao = texture(uAO, gl_FragCoord.xy / uRes).r;
#endif
  float noise = ign(gl_FragCoord.xy), sh = dot(Ng, uSunDir) > -0.05 ? sunShadow(vP, Ng, noise) : 0.0;
  vec3 sunL = uSunE * sh; float NdL = max(dot(N, uSunDir), 0.0);
  float dk = max(0.15, 1.0 + 2.2 * dot(N - Ng, vLd));
  vec3 irr = mix(vec3(0.010, 0.012, 0.016), vIrr * dk, uBounce) * ao;
  float alpha = smoothstep(0.25, 0.6, t.a);
  float pat = smoothstep(0.45, 0.75, n2 + n1 * 0.3);
  vec3 F0 = mix(vec3(0.74, 0.52, 0.24), vec3(0.16, 0.24, 0.19), pat * 0.8); float rough = mix(0.26, 0.7, pat) + n1 * 0.12;
  vec3 diffC = mix(vec3(0.02), vec3(0.10, 0.20, 0.16), pat);
  float NdV = max(dot(N, V), 1e-3); vec3 R = reflect(-V, N);
  float k = clamp(sqrt(lum(vIrr) / uProbeLum), 0.25, 1.8);
  vec3 col = (diffC / PI + specGGX(N, V, uSunDir, rough, F0)) * sunL * NdL + diffC * irr;
#ifndef PASS_PROBE
  col += probeSpec(vP, R, rough) * k * envBRDF(F0, rough, NdV) * mix(0.25, 1.0, uBounce) * min(1.0, ao + 0.2);
  if (uFlash.x > 0.0) { vec3 Lf; vec3 f = flashLight(vP, Lf); col += specGGX(N, V, Lf, 0.35, vec3(0.74, 0.52, 0.24)) * f * max(dot(N, Lf), 0.0); }
#endif
  outColor = vec4(col * alpha, alpha);   // premultiplied
#endif
}
`;

export const cutoutFrag = /* glsl */`
${COMMON}${VARY}${LIGHTFN}${MODELFN}
uniform sampler2D uCutout; uniform sampler2D uAO;
void main(){
#ifdef PASS_REFL
  if (vP.y < uClipY) discard;
#endif
  bool mdl = vUv.x >= 4.0; vec4 t; vec3 N = normalize(vN);   // leaf cards carry "puffy" normals pointing out of their cluster: used as they are, for both faces
  if (mdl) {   // scanned plant: photo leaf texture, real geometry, so the normal flips for the back face
    float k = floor(vUv.x / 4.0); vec2 gx, gy; vec3 mu = modelUV(int(k) - 1, vec2(vUv.x - k * 4.0, vUv.y), gx, gy);
    t = textureGrad(uModelA, mu, gx, gy); vec4 mn = textureGrad(uModelN, mu, gx, gy);
    if (!gl_FrontFacing) N = -N;
    mat3 TB = tbn(N, vP, vUv); vec2 nxy = (mn.rg * 2.0 - 1.0) * 0.8; N = normalize(TB * vec3(nxy, sqrt(max(0.0, 1.0 - dot(nxy, nxy)))));
    t.rgb *= mix(1.0, mn.a, 0.6);
  } else t = texture(uCutout, vUv);
  float aw = max(fwidth(t.a), 1e-4);
  if ((t.a - 0.5) / aw + 0.5 < 0.5) discard;
  vec3 V = normalize(cameraPosition - vP);
  vec3 albedo = t.rgb * vTint;
  float noise = ign(gl_FragCoord.xy), sh = sunShadow(vP, vec3(0.0), noise), NdL = dot(N, uSunDir);
  // leaves: lit face, plus light transmitted through the blade when the sun is behind it (yellow-green glow)
  float back = pow(sat(dot(-V, uSunDir)), 3.0);
  vec3 trans = albedo * vec3(1.25, 1.15, 0.30) * (0.42 + 1.1 * back);
  vec3 col = uSunE * sh / PI * (albedo * max(NdL, 0.0) + trans * max(-NdL, 0.0) + trans * 0.18);
  col += specGGX(N, V, uSunDir, 0.42, vec3(0.045)) * uSunE * sh * max(NdL, 0.0) * 0.6;
  float ao = 1.0;
#ifdef PASS_MAIN
  ao = mix(1.0, texture(uAO, gl_FragCoord.xy / uRes).r, 0.6);
#endif
  col += albedo * mix(vec3(0.010, 0.012, 0.016), vIrr, uBounce) * 1.15 * ao;
  if (uFlash.x > 0.0) { vec3 Lf; vec3 f = flashLight(vP, Lf); col += albedo / PI * f * abs(dot(N, Lf)); }
  col = min(max(col, vec3(0.0)), vec3(2000.0)); outColor = vec4(col, 1.0);
}
`;

// dirty, broken window glass: alpha-blended after the opaque pass
export const glassFrag = /* glsl */`
${COMMON}${VARY}${LIGHTFN}
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vP); float NdV = max(dot(N, V), 0.0);
  vec2 mp = abs(N.x) > 0.5 ? vP.zy : vP.xy;
  float dirt = sat(texture(uNoise, mp * 0.35).r * 0.9 + texture(uNoise, mp * 1.7).g * 0.5 - 0.35) * 0.75 + 0.10;
  dirt = max(dirt, (1.0 - smoothstep(0.0, 0.35, fract(mp.y * 0.8))) * 0.25);
  float F = 0.04 + 0.96 * pow(1.0 - NdV, 5.0);
  vec3 bIrr, bLd; baked(bIrr, bLd);
  float sh = sunShadow(vP, vec3(0.0), ign(gl_FragCoord.xy));
  vec3 lit = vTint * vec3(0.55, 0.52, 0.44) * (bIrr * 1.2 + uSunE * sh * (0.10 + 0.5 * pow(sat(dot(-V, uSunDir)), 4.0)) / PI);
  vec3 refl = probeSpec(vP, reflect(-V, N), 0.08) * clamp(sqrt(lum(bIrr) / uProbeLum), 0.25, 1.8);
  float a = sat(dirt + F);
  outColor = vec4(lit * dirt + refl * F, a);
}
`;

// depth + view normal prepass; also used (DEPTH_ONLY) for the shadow map
export const preVert = /* glsl */`
in vec3 position; in vec4 aNrm; in vec2 uv; in vec4 aMT;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; out vec3 vN; out vec2 vUv;
void main(){ vec3 P = position;
#ifndef SHADOW
${WIND}
#endif
  vN = mat3(viewMatrix) * aNrm.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }
`;
export const preFrag = /* glsl */`
precision highp float; in vec3 vN; in vec2 vUv; layout(location = 0) out vec4 outColor;
#ifdef CUTOUT
precision highp sampler2DArray; uniform sampler2D uCutout; uniform sampler2DArray uModelA; uniform vec4 uModelRect[${NMODEL}];
#endif
void main(){
#ifdef CUTOUT
  float a;
  if (vUv.x >= 4.0) {   // scanned plant leaf (see MODELFN)
    float k = floor(vUv.x / 4.0); vec4 r = uModelRect[int(k) - 1]; float page = floor(r.x), ht = 0.5 / float(textureSize(uModelA, 0).x);
    vec2 l = vec2(vUv.x - k * 4.0, vUv.y); a = texture(uModelA, vec3(vec2(r.x - page, r.y) + clamp(l * r.z, ht, r.z - ht), page)).a;
  } else a = texture(uCutout, vUv).a;
  if (a < 0.5) discard;
#endif
  vec3 n = normalize(vN);
#ifndef CUTOUT
  if (!gl_FrontFacing) n = -n;
#endif
  outColor = vec4(n * 0.5 + 0.5, 1.0);
}
`;

export const skyVert = /* glsl */`
in vec3 position; uniform mat4 uInvViewProj; out vec3 vDir;
void main(){ gl_Position = vec4(position.xy, 1.0, 1.0); vec4 a = uInvViewProj * vec4(position.xy, 1.0, 1.0), b = uInvViewProj * vec4(position.xy, 0.0, 1.0); vDir = a.xyz / a.w - b.xyz / b.w; }
`;
export const skyFrag = /* glsl */`
${COMMON}${SKYFN}
in vec3 vDir; uniform sampler2D uNoise; uniform sampler2D uPano; uniform vec4 uPanoP; layout(location = 0) out vec4 outColor;   // uPanoP: on, turn (0..1), gain, highlight expansion
void main(){
  vec3 d = normalize(vDir), col = skyFull(d, uNoise);
  if (uPanoP.x > 0.5) {
    // a photographed park at the same hour stands beyond the walls: the band from 25 deg below to 65 deg above the horizon
    float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578, u = atan(d.x, -d.z) / 6.2831853 + 0.5 + uPanoP.y;
    vec2 uv = vec2(u, clamp((el + 25.0) / 90.0, 0.002, 0.998));
    vec2 gx = dFdx(uv), gy = dFdy(uv); gx.x -= round(gx.x); gy.x -= round(gy.x);      // no seam where the angle wraps
    vec3 p = pow(textureGrad(uPano, uv, gx, gy).rgb, vec3(2.2)); float l = lum(p);
    p *= uPanoP.z * (1.0 + uPanoP.w * l * l * l); p = mix(vec3(0.016, 0.019, 0.008) * uPanoP.z, p, smoothstep(-24.5, -17.0, el));
    float keep = smoothstep(52.0, 64.0, el) + smoothstep(0.9992, 0.99975, dot(d, uSunDir));   // real sky overhead, real sun disc
    col = mix(p, col, min(1.0, keep));
  }
  outColor = vec4(min(col, vec3(2000.0)), 1.0);
}
`;

// ------------------------------------------------------------------------------------------------ screen passes
export const fsVert = /* glsl */`in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const RECON = /* glsl */`
uniform sampler2D uDepth; uniform mat4 uInvProj; uniform mat4 uInvView;
vec3 viewPos(vec2 uv, float d){ vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
`;

export const ssaoFrag = /* glsl */`
${COMMON}${RECON}
in vec2 vUv; uniform sampler2D uNormal; uniform mat4 uProj; uniform vec2 uRes; uniform float uRadius; layout(location = 0) out vec4 outColor;
void main(){
  float d = texture(uDepth, vUv).r; if (d >= 1.0) { outColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
  vec3 P = viewPos(vUv, d), N = normalize(texture(uNormal, vUv).xyz * 2.0 - 1.0);
  float phi = ign(gl_FragCoord.xy) * 6.2831853;
  float rpx = min(uRadius * uProj[1][1] * 0.5 * uRes.y / -P.z, 90.0), occ = 0.0;
  for (int i = 0; i < AO_TAPS; i++) {
    vec2 o = vogel(i, AO_TAPS, phi) * rpx / uRes, su = vUv + o;
    vec3 v = viewPos(su, texture(uDepth, su).r) - P; float dd = dot(v, v);
    occ += max(0.0, dot(N, v) - 0.02 - 0.004 * -P.z) / (dd + 0.012) * step(dd, uRadius * uRadius * 2.2);
  }
  float ao = sat(1.0 - occ * uRadius * 1.45 / float(AO_TAPS));
  outColor = vec4(ao, -P.z * 0.01, 0.0, 1.0);
}
`;
export const aoBlurFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir; layout(location = 0) out vec4 outColor;
void main(){
  vec2 c = texture(uTex, vUv).rg; float sum = c.r, w = 1.0;
  for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 s = texture(uTex, vUv + uDir * float(i)).rg; float wi = exp(-abs(s.g - c.g) / (0.0015 + c.g * 0.02)) * (1.0 - abs(float(i)) * 0.18); sum += s.r * wi; w += wi; }
  outColor = vec4(sum / w, c.g, 0.0, 1.0);
}
`;

export const volFrag = /* glsl */`
${COMMON}${RECON}
in vec2 vUv; uniform vec3 uCam; uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowP; uniform sampler3D uProbeVol; uniform vec3 uVolMin; uniform vec3 uVolMax;
uniform sampler2D uNoise; uniform vec4 uFlash; uniform vec3 uFlashPos; uniform vec3 uFlashDir; uniform float uDensity;
layout(location = 0) out vec4 outColor;
float hg(float mu, float g){ float g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * mu, 1.5)); }
void main(){
  float d = texture(uDepth, vUv).r;
  vec3 W = (uInvView * vec4(viewPos(vUv, min(d, 0.99999)), 1.0)).xyz;
  vec3 rd = W - uCam; float dist = length(rd); rd /= dist; dist = min(dist, 64.0);
  float n = ign(gl_FragCoord.xy), mu = dot(rd, uSunDir);
  float ph = hg(mu, 0.78) * 0.5 + hg(mu, 0.30) * 0.5;
  vec3 Lacc = vec3(0.0); float T = 1.0, fs = float(VOL_STEPS);
  for (int i = 0; i < VOL_STEPS; i++) {
    float u0 = float(i) / fs, u1 = float(i + 1) / fs;                   // quadratic distribution: denser near the eye
    float t0 = dist * u0 * (0.35 + 0.65 * u0), t1 = dist * u1 * (0.35 + 0.65 * u1), ds = t1 - t0;
    vec3 p = uCam + rd * (t0 + ds * n);
    vec3 q = p * 0.045 + vec3(uTime * 0.004, -uTime * 0.002, 0.0);
    float dn = texture(uNoise, q.xz + q.y * 0.37).r * 0.6 + texture(uNoise, q.xy * 2.3 + q.z * 0.61).g * 0.4;
    vec3 pv = (p - uVolMin) / (uVolMax - uVolMin);
    vec4 amb4 = texture(uProbeVol, pv);
    float dens = uDensity * amb4.a * (0.30 + 1.25 * dn) * (1.0 + 0.6 * exp(-max(p.y, 0.0) * 0.45)) * exp(-max(p.y - 14.0, 0.0) * 0.12);
    vec3 s = (uShadowM * vec4(p, 1.0)).xyz;
    float sh = (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) ? 1.0 : texture(uShadow, vec3(s.xy, s.z - 0.05 / uShadowP.z));
    vec3 S = uSunE * sh * ph + amb4.rgb * 0.07;
    if (uFlash.x > 0.0) { vec3 Lf = uFlashPos - p; float d2 = dot(Lf, Lf); Lf *= inversesqrt(d2); float c = dot(-Lf, uFlashDir); S += uFlash.x * vec3(1.0, 0.93, 0.8) * smoothstep(uFlash.y, uFlash.z, c) / (d2 + 2.5) * hg(dot(rd, -Lf), 0.6) * 0.2; }
    float a = dens * ds; Lacc += T * S * a; T *= exp(-a);
  }
  outColor = vec4(Lacc, T);
}
`;
export const volBlurFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform sampler2D uDepth; uniform vec2 uDir; uniform vec2 uNearFar; layout(location = 0) out vec4 outColor;
float lin(float d){ return uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); }
void main(){
  vec4 c = texture(uTex, vUv); float z = lin(texture(uDepth, vUv).r), w = 1.0;
  for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec2 u = vUv + uDir * float(i); float zi = lin(texture(uDepth, u).r); float wi = exp(-abs(zi - z) / (0.25 + z * 0.06)) * (1.0 - abs(float(i)) * 0.16); c += texture(uTex, u) * wi; w += wi; }
  outColor = c / w;
}
`;

// Five screen-space patches represent lit surfaces inside the moving flashlight cone.
// Store position, normal and outgoing diffuse radiance in a 5 by 3 floating-point target.
export const NFLASH_PATCHES = 5;
export const flashPatchFrag = /* glsl */`
${COMMON}${RECON}${LIGHTFN}
in vec2 vUv; uniform sampler2D uScene; uniform sampler2D uNormal;
layout(location = 0) out vec4 outColor;
void main(){
  int sampleIndex = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
  float angle = float(sampleIndex) * PI * 0.5 + 0.785398;
  vec2 offset = sampleIndex == 0 ? vec2(0.0) : vec2(cos(angle), sin(angle)) * 0.105;
  vec2 uv = vec2(0.5) + offset * vec2(uInvProj[1][1] / uInvProj[0][0], 1.0);
  float d = texture(uDepth, uv).r;
  outColor = vec4(0.0);
  if (d >= 1.0) return;
  vec3 p = viewPos(uv, d);
  vec3 n = normalize(texture(uNormal, uv).xyz * 2.0 - 1.0);
  vec3 toLight;
  vec3 incident = flashLight((uInvView * vec4(p, 1.0)).xyz, toLight);
  float incoming = lum(incident) * max(dot(mat3(uInvView) * n, toLight), 0.0);
  if (incoming < 0.035 || p.z < -16.0) return;
  float radius = clamp(-p.z * 0.12, 0.12, 1.15);
  vec3 outgoing = min(texture(uScene, uv).rgb, vec3(incoming * 0.30));
  if (row == 0) outColor = vec4(p, radius);
  else if (row == 1) outColor = vec4(n, 1.0);
  else outColor = vec4(outgoing, 1.0);
}
`;

// pools (analytic planes) + fog composite, HDR -> HDR
export const compositeFrag = /* glsl */`
${COMMON}${RECON}${LIGHTFN}${WAKEFN}
in vec2 vUv; uniform sampler2D uScene; uniform sampler2D uVol; uniform sampler2D uReflWater; uniform vec3 uCam; uniform vec2 uRes; uniform float uReflOn; uniform float uVolOn; uniform float uBounce; uniform int uReflIdx;
uniform sampler2D uNormal; uniform sampler2D uFlashPatches; uniform mat4 uProj;
uniform float uFlashBounce;
uniform sampler3D uProbeVol; uniform vec3 uVolMin; uniform vec3 uVolMax; uniform vec2 uNearFar;
layout(location = 0) out vec4 outColor;
float lin(float d){ return uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); }
vec3 bouncedFlash(vec3 p){
  vec3 n = normalize(texture(uNormal, vUv).xyz * 2.0 - 1.0);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${NFLASH_PATCHES}; i++) {
    vec4 source = texelFetch(uFlashPatches, ivec2(i, 0), 0);
    if (source.w <= 0.0) continue;
    vec3 gap = source.xyz - p;
    float d2 = dot(gap, gap);
    if (d2 > 36.0 || d2 < 0.018) continue;
    vec3 direction = gap * inversesqrt(d2);
    float toReceiver = max(dot(-direction, texelFetch(uFlashPatches, ivec2(i, 1), 0).xyz), 0.0);
    float facing = max(dot(direction, n), 0.0) * toReceiver;
    if (facing < 0.015) continue;
    // Reject paths behind a foreground surface at two points along the segment.
    float visibility = 1.0;
    for (int j = 1; j <= 2; j++) {
      vec3 q = mix(p, source.xyz, float(j) / 3.0);
      vec4 clip = uProj * vec4(q, 1.0);
      vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
      float depth = lin(texture(uDepth, uv).r);
      visibility *= smoothstep(-0.23, 0.02, depth + q.z);
    }
    float area = source.w * source.w;
    sum += texelFetch(uFlashPatches, ivec2(i, 2), 0).rgb * (area / (area + d2)) * facing * visibility;
  }
  return min(sum * 0.44, vec3(0.65));
}
vec3 waterH(vec2 p, vec4 rect){   // height + slope: slow swell, falling drips, wakes
  vec2 e = vec2(0.03, 0.0);
  #define SW(q) ((texture(uNoise, (q) * 0.05 + uTime * vec2(0.004, 0.003)).r + texture(uNoise, (q) * 0.13 - uTime * vec2(0.006, 0.002)).g) * 0.012 + texture(uNoise, (q) * 0.61 + uTime * vec2(0.011, -0.008)).b * 0.0016)
  float h0 = SW(p); vec3 r = vec3(h0, (SW(p + e.xy) - h0) / e.x, (SW(p + e.yx) - h0) / e.x);
  for (int i = 0; i < 4; i++) {   // drips
    float fi = float(i), per = 2.9 + fi * 1.3, tt = uTime / per + fi * 0.37, id = floor(tt), age = fract(tt) * per;
    vec2 c = mix(rect.xy, rect.zw, vec2(hash12(vec2(id, fi + rect.x)), hash12(vec2(fi, id + 7.0 + rect.y))) * 0.8 + 0.1);
    vec2 d = p - c; float rr = length(d) + 1e-4, x = rr - age * 0.5, sig = 0.10 + 0.1 * age, env = exp(-x * x / (sig * sig)), amp = 0.006 * exp(-age * 0.9) / (1.0 + rr * 1.5), k = 28.0;
    r += vec3(amp * env * sin(k * x), amp * env * (k * cos(k * x) - 2.0 * x / (sig * sig) * sin(k * x)) * d / rr);
  }
  return r + wakeAt(p);
}
void main(){
  float d = texture(uDepth, vUv).r;
  vec3 col = texture(uScene, vUv).rgb;
  vec3 Wv = viewPos(vUv, min(d, 0.99999)); vec3 W = (uInvView * vec4(Wv, 1.0)).xyz;
  if (uFlashBounce > 0.5 && d < 1.0 && Wv.z > -18.0) col += bouncedFlash(Wv);
  vec3 rd = normalize(W - uCam); float tScene = d >= 1.0 ? 1e5 : length(W - uCam);
  if (rd.y < -1e-4) {
    for (int wi = 0; wi < ${NWATER}; wi++) {
      if (uWaterInfo[wi].y < 0.5 || uWaterInfo[wi].y > 1.5) continue;
      float wy = uWaterInfo[wi].x; vec4 rect = uWaterRect[wi];
      float tw = (wy - uCam.y) / rd.y; vec3 Q = uCam + rd * tw;
      if (!(tw > 0.0 && tw < tScene && Q.x > rect.x && Q.z > rect.y && Q.x < rect.z && Q.z < rect.w)) continue;
      vec3 wh = waterH(Q.xz, rect);
      vec3 N = normalize(vec3(-wh.y, 1.0, -wh.z));
      float fade = 1.0 / (1.0 + tw * 0.05);
      // how far a tilted facet throws the mirrored / refracted image across the screen
      vec3 dn = N - vec3(0.0, 1.0, 0.0); vec2 off = vec2(dot(dn, uInvView[0].xyz), dot(dn, uInvView[1].xyz)) * 0.55 * fade;
      // refraction
      vec2 ru = vUv - off * 0.30; float dr = texture(uDepth, ru).r;
      vec3 Wr = (uInvView * vec4(viewPos(ru, min(dr, 0.99999)), 1.0)).xyz;
      if (Wr.y > wy - 0.005) { ru = vUv; Wr = W; }
      vec3 under = texture(uScene, ru).rgb;
      float path = length(Wr - Q);
      vec3 trans = exp(-path * vec3(1.70, 0.82, 0.64));
      float sunQ = shadow1(Q + vec3(0.0, 0.02, 0.0));
      vec3 amb = texture(uProbeVol, (Q - uVolMin) / (uVolMax - uVolMin)).rgb * mix(0.2, 1.0, uBounce);
      vec3 turb = vec3(0.060, 0.075, 0.040) * (amb * 2.2 + uSunE * sunQ * 0.05);
      vec3 body = under * trans + turb * (1.0 - trans);
      // floating dust film catches the light blades
      float film = smoothstep(0.35, 0.95, texture(uNoise, Q.xz * 0.07 + 0.2).a * 0.7 + texture(uNoise, Q.xz * 0.31).b * 0.3) * 0.085 + 0.012;
      vec3 filmC = vec3(0.34, 0.31, 0.25) * (uSunE * sunQ * uSunDir.y / PI + amb);
      float cosT = max(dot(N, -rd), 0.0), F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
      vec3 refl = (uReflOn > 0.5 && wi == uReflIdx) ? min(texture(uReflWater, vUv + off).rgb, vec3(48.0)) : amb * 1.5;
      vec3 w = mix(body, filmC, film) * (1.0 - F) + refl * F * (1.0 - film * 0.5);
      w += specGGX(N, -rd, uSunDir, mix(0.065, 0.15, film * 8.0), vec3(0.02)) * uSunE * sunQ * max(dot(N, uSunDir), 0.0);
      if (uFlash.x > 0.0) { vec3 Lf; vec3 f = flashLight(Q, Lf); w += (specGGX(N, -rd, Lf, 0.08, vec3(0.02)) + film * 0.1) * f * max(Lf.y, 0.0); }
      float shore = smoothstep(0.0, 0.035, tScene - tw);            // soft waterline
      col = mix(col, w, shore); tScene = min(tScene, tw);
    }
  }
  if (uVolOn > 0.5) {
    // depth-aware upsample of the half-res fog
    vec2 hs = vec2(textureSize(uVol, 0)), p = vUv * hs - 0.5, f = fract(p), b = (floor(p) + 0.5) / hs;
    float z = lin(d); vec4 acc = vec4(0.0); float wsum = 0.0;
    for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
      vec2 u = b + vec2(float(i), float(j)) / hs; float zi = lin(texture(uDepth, u).r);
      float wgt = (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y) * (1.0 / (0.02 + abs(zi - z) / (1.0 + z * 0.1))) + 1e-5;
      acc += texture(uVol, u) * wgt; wsum += wgt;
    }
    acc /= wsum; col = col * acc.a + acc.rgb;
  }
  col = min(max(col, vec3(0.0)), vec3(2000.0)); outColor = vec4(col, 1.0);
}
`;

// temporal accumulation: reproject last frame's result through depth, clamp it to this frame's neighbourhood, blend
export const taaFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uCur; uniform sampler2D uHist; uniform sampler2D uDepth; uniform mat4 uReproj; uniform vec2 uTexel; uniform float uBlend;
layout(location = 0) out vec4 outColor;
vec3 tm(vec3 c){ return c / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
vec3 itm(vec3 c){ return c / max(1.0 - dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-3); }
void main(){
  vec3 c = tm(texture(uCur, vUv).rgb);
  // closest depth in a cross: keeps thin foreground edges attached to their own history
  float d = texture(uDepth, vUv).r; vec2 best = vec2(0.0);
  for (int i = 0; i < 4; i++) { vec2 o = (i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0)) * uTexel; float di = texture(uDepth, vUv + o).r; if (di < d) { d = di; best = o; } }
  vec4 p = uReproj * vec4((vUv + best) * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec2 old = p.xy / p.w * 0.5 + 0.5 - best;
  vec3 mn = c, mx = c, m1 = c, m2 = c * c;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue; vec3 s = tm(texture(uCur, vUv + vec2(float(i), float(j)) * uTexel).rgb); mn = min(mn, s); mx = max(mx, s); m1 += s; m2 += s * s; }
  m1 /= 9.0; vec3 sd = sqrt(max(m2 / 9.0 - m1 * m1, 0.0));
  mn = max(mn, m1 - sd * 1.35); mx = min(mx, m1 + sd * 1.35);
  float w = uBlend;
  if (p.w <= 0.0 || old.x < 0.0 || old.y < 0.0 || old.x > 1.0 || old.y > 1.0) w = 0.0;
  vec3 h = clamp(tm(texture(uHist, old).rgb), mn, mx);
  w *= 1.0 - smoothstep(0.0, 60.0, length((old - vUv) / uTexel)) * 0.35;
  outColor = vec4(itm(mix(c, h, w)), 1.0);
}
`;

export const bloomDownFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst; uniform float uEx; uniform float uAdapt; uniform sampler2D uExpo; layout(location = 0) out vec4 outColor;
// rgb: only what is bright after exposure (sunlit patches, sky, glints) so the shade stays clean. a: plain luminance for the light meter.
float adaptGain(float L, float k){ L = clamp(L, 0.0075, 4.0); return 1.0 / pow(L, k); }
vec4 s(vec2 o){
  vec4 c = texture(uTex, vUv + o * uTexel);
  if (uFirst > 0.5) {
    c.rgb = min(c.rgb, vec3(300.0)); c.a = min(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)), 40.0);
    float y = max(max(c.r, c.g), c.b) * uEx * adaptGain(texture(uExpo, vec2(0.5)).r, uAdapt);
    c.rgb *= smoothstep(0.48, 1.65, y) * min(1.0, 8.0 / max(1e-4, y));
  }
  return c;
}
void main(){
  vec4 c = s(vec2(0.0)) * 4.0 + s(vec2(-1.0, -1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, 1.0));
  c += (s(vec2(-2.0, 0.0)) + s(vec2(2.0, 0.0)) + s(vec2(0.0, -2.0)) + s(vec2(0.0, 2.0))) * 0.5;
  outColor = c / 10.0;
}
`;
export const bloomUpFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform sampler2D uPrev; uniform vec2 uTexel; uniform float uMix; layout(location = 0) out vec4 outColor;
void main(){
  vec3 c = vec3(0.0); vec2 t = uTexel;
  c += texture(uTex, vUv + vec2(-t.x, -t.y)).rgb + texture(uTex, vUv + vec2(t.x, -t.y)).rgb + texture(uTex, vUv + vec2(-t.x, t.y)).rgb + texture(uTex, vUv + vec2(t.x, t.y)).rgb;
  c += (texture(uTex, vUv + vec2(-t.x, 0.0)).rgb + texture(uTex, vUv + vec2(t.x, 0.0)).rgb + texture(uTex, vUv + vec2(0.0, -t.y)).rgb + texture(uTex, vUv + vec2(0.0, t.y)).rgb) * 2.0;
  c += texture(uTex, vUv).rgb * 4.0; c /= 16.0;
  outColor = vec4(mix(texture(uPrev, vUv).rgb, c, uMix), 1.0);
}
`;
// 1x1 meters, blended over time. mode 0: scene luminance (log average, centre weighted). mode 1: how much of the sun disc is in view.
export const meterFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform sampler2D uDepth; uniform vec3 uSunUV; uniform float uAspect; uniform float uRate; uniform float uMode; layout(location = 0) out vec4 outColor;
void main(){
  float v = 0.0;
  if (uMode < 0.5) {
    float s = 0.0, w = 0.0;
    for (int j = 0; j < 6; j++) for (int i = 0; i < 8; i++) { vec2 u = (vec2(float(i), float(j)) + 0.5) / vec2(8.0, 6.0); float wt = 1.0 - 1.15 * length(u - 0.5); s += log(max(texture(uTex, u).a, 1e-4)) * wt; w += wt; }
    v = exp(s / w);
  } else if (uSunUV.z > 0.5) {
    for (int i = 0; i < 32; i++) { float r = sqrt((float(i) + 0.5) / 32.0) * 0.011, a = float(i) * 2.39996323; vec2 u = uSunUV.xy + r * vec2(cos(a) / uAspect, sin(a)); if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0 && texture(uDepth, u).r >= 0.9999999) v += 1.0 / 32.0; }
  }
  outColor = vec4(v, v, v, uRate);
}
`;

export const finalFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform vec2 uBlur; uniform sampler2D uHDR; uniform sampler2D uBloom; uniform sampler2D uExpo; uniform sampler2D uFlare; uniform sampler2D uNoise; uniform vec2 uRes; uniform vec3 uSunUV;
uniform float uEV, uLens, uSharp, uTime, uHalo, uFade, uKey, uAdapt, uHDRout, uFlareAmt;
layout(location = 0) out vec4 outColor;
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float rnd(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 x){   // filmic shoulder with a small toe; on an HDR display the shoulder carries on above paper white
  x = max(vec3(0.0), x - 0.003);
  float y = lum(x);
  float mapped = y * (2.51 * y + 0.03) / (y * (2.43 * y + 0.59) + 0.14);
  vec3 hue = x * (mapped / max(y, 1e-5));
  // Compress excursions towards white so bright amber stays believable through the shoulder.
  float peak = max(max(hue.r, hue.g), hue.b);
  vec3 m = mix(hue, vec3(mapped), clamp((peak - 1.0) / max(peak - mapped, 1e-4), 0.0, 1.0));
  vec3 extra = 2.3 * (1.0 - exp(-0.23 * max(vec3(0.0), x - 0.89)));
  return clamp(m + uHDRout * extra, 0.0, 1.0 + 2.4 * uHDRout);
}
// what a small wide lens does with the sun in frame: a ten-point star from the iris, a veil of glow, two faint ghosts
vec3 sunFlare(vec2 st, float visible, float asp){
  if (visible < 0.003) return vec3(0.0);
  vec2 size = vec2(asp, 1.0), d = (st - uSunUV.xy) * size; float r = length(d), a = atan(d.y, d.x);
  float shape = pow(abs(cos(a * 5.0 + 0.32)), 36.0) + 0.35 * pow(abs(cos(a * 5.0 + 0.32 + 0.31)), 90.0);
  float blades = shape * 0.80 / (1.0 + r * r * 380.0);
  float glow = 0.040 / (r * r * 220.0 + 0.019);
  vec3 color = vec3(1.0, 0.52, 0.16) * (blades + glow);
  vec2 v = (uSunUV.xy - 0.5) * size, p = (st - 0.5) * size;
  float ring = length(p + 0.77 * v);
  color += vec3(0.23, 0.45, 0.36) * 0.012 * (1.0 - smoothstep(0.028, 0.046, abs(ring - 0.073)));
  color += vec3(0.95, 0.49, 0.21) * 0.050 * (1.0 - smoothstep(0.0, 0.137, length(p - 0.42 * v)));
  return color * visible;
}
float adaptGain(float L, float k){ L = clamp(L, 0.0075, 4.0); return 1.0 / pow(L, k); }
void main(){
  vec2 p = vUv * 2.0 - 1.0; float asp = uRes.x / uRes.y; vec2 as = vec2(asp, 1.0);
  float r2 = dot(p * as, p * as) / dot(as, as);
  float bend = 1.0 + uLens * 0.085 * (r2 + 0.31 * r2 * r2 - 0.968);     // slight barrel distortion, centre stays sharp
  vec2 st = 0.5 + 0.5 * p * bend;
  vec2 px = 1.0 / vec2(textureSize(uHDR, 0));
  vec2 drift = p * r2 * r2 * min(0.0045, px.x * 1.8) * uLens;          // colour fringing only towards the corners
  vec3 c = texture(uHDR, st).rgb;
  if (dot(uBlur, uBlur) > 1e-9) {
    float j = rnd(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5; c = vec3(0.0);
    for (int i = 0; i < 8; i++) c += texture(uHDR, st + uBlur * ((float(i) + 0.5 + j) / 8.0 - 0.5)).rgb;
    c *= 0.125;
  }
  vec3 around = 0.25 * (texture(uHDR, st + vec2(px.x, 0.0)).rgb + texture(uHDR, st - vec2(px.x, 0.0)).rgb + texture(uHDR, st + vec2(0.0, px.y)).rgb + texture(uHDR, st - vec2(0.0, px.y)).rgb);
  if (uLens > 0.0) {
    c.r = mix(c.r, texture(uHDR, st + drift).r, 0.38);
    c.b = mix(c.b, texture(uHDR, st - drift).b, 0.42);
  }
  c += clamp((c - around) * uSharp, -c * 0.20, c * 0.29);
  vec4 smear = texture(uNoise, st * as * 0.48);
  c += texture(uBloom, st).rgb * (0.84 + 0.3 * smear.a + 0.35 * (smear.g - 0.5)) * uHalo;
  vec4 reading = texture(uExpo, vec2(0.5));
  float ex = exp2(uEV) * uKey * adaptGain(reading.r, uAdapt);
  c += sunFlare(st, texture(uFlare, vec2(0.5)).r, asp) * mix(0.5, 1.3, uLens) / ex * uFlareAmt;
  c *= ex;
  c *= mix(1.0 - 0.16 * r2, 1.0 - 0.26 * r2 - 0.29 * r2 * r2, uLens);
  float l = lum(c);
  // cool white balance at the low end only: shade goes blue-green, the amber light source keeps its colour
  float toe = 1.0 - smoothstep(0.038, 0.43, l);
  vec3 balance = mix(vec3(1.0, 1.0, 1.02), vec3(0.92, 1.005, 1.10), toe);
  c = max(vec3(0.0), mix(vec3(l), c, 0.94 + 0.14 * uLens) * balance);
  c = film(c);
  c = pow(c, vec3(1.0 / 2.2));
  float noise = rnd(gl_FragCoord.xy + fract(uTime) * 61.0) - rnd(gl_FragCoord.yx - fract(uTime) * 37.0 + 14.0);
  c += noise * 0.014 * (1.0 - 0.71 * min(1.0, lum(c))) * mix(0.35, 1.0, uLens);
  // soft fall-off at the edge of the image circle and the rounded housing of a small body camera
  vec2 dq = abs(p * as) - as + 0.158 * min(1.0, asp);
  float edge = min(min(st.x, st.y), min(1.0 - st.x, 1.0 - st.y));
  float corner = length(max(dq, vec2(0.0))) - 0.158 * min(1.0, asp);
  float bound = (1.0 - smoothstep(-0.032, 0.003, corner)) * smoothstep(-0.003, 0.009, edge);
  c *= mix(1.0, (0.97 + 0.03 * bound) * bound, uLens);
  c /= mix(1.0, pow(3.4, 1.0 / 2.2), uHDRout);   // HDR: fit 3.4x paper white into the 8-bit canvas; the presenter scales it back up
  outColor = vec4(c * uFade, 1.0);
}
`;
