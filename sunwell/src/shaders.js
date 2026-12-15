// src/shaders.js — all GLSL (ES 3.00). Materials are THREE.RawShaderMaterial with glslVersion GLSL3.
import { RIG, BLADE_SHADOW } from './wing-motion.js';
import { SKY, MATS, MAT, H } from '../world/defs.js';
const fl = (x) => Number(x).toFixed(4);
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
// full sky for display: a pale dust-laden sky and the sun disc
vec3 skyFull(vec3 d, sampler2D noiseTex){
  vec3 c = skyBase(d) * vec3(0.73, 0.85, 1.0);   // as seen: a grey desert sky, darker than sunlit rock (the light it sheds keeps its warmth)
  float mu = dot(d, uSunDir);
  if (d.y > 0.0) {
    vec2 cp = d.xz / (d.y + 0.25);
    float hz = texture(noiseTex, cp * vec2(0.05, 0.02) + vec2(uTime * 0.0006, 0.0)).r * 0.6 + texture(noiseTex, cp * 0.13).g * 0.4;
    c *= 0.90 + 0.22 * hz;
  }
  c += vec3(1.0, 0.86, 0.62) * (smoothstep(0.99965, 0.99985, mu) * 300.0 + pow(max(mu, 0.0), 900.0) * 16.0);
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
// Continuous five-texel tent, evaluated with nine bilinear depth comparisons.
void tentAxis(float f, out vec3 w, out vec3 offset){
  w = vec3(4.0 - 3.0*f, 7.0, 1.0 + 3.0*f);
  offset = vec3(-2.0, 0.0, 2.0) + vec3(3.0 - 2.0*f, 3.0 + f, f) / w;
}
float floorShadow(vec3 s, float bias){
  vec2 pixel = s.xy / uShadowT + 0.5;
  vec2 base = (floor(pixel) - 0.5) * uShadowT;
  vec3 wx, wy, dx, dy;
  tentAxis(fract(pixel.x), wx, dx);
  tentAxis(fract(pixel.y), wy, dy);
  // The receiver is a horizontal plane. Compare at its depth under each tap.
  vec3 X = uShadowM[0].xyz, Z = uShadowM[2].xyz;
  vec3 plane = cross(X, Z);
  vec2 slope = -plane.xy / plane.z;
  float sum = 0.0;
  for(int j=0; j<3; ++j) for(int i=0; i<3; ++i){
    vec2 uv = base + vec2(dx[i], dy[j]) * uShadowT;
    sum += wx[i] * wy[j] * texture(uShadow, vec3(uv, s.z + dot(slope, uv - s.xy) - bias));
  }
  return sum / 144.0;
}
float sunShadow(vec3 P, vec3 N, float noise){
  float ndl = sat(dot(N, uSunDir));
  vec3 s = (uShadowM * vec4(P + N * (0.018 + 0.05 * (1.0 - ndl)), 1.0)).xyz;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float phi = noise * 6.2831853, bias = 0.022 / uShadowP.z;
#ifdef SHADOW_TAPS
  // On broad horizontal receivers, depth varies across a shadow texel.
  // Include its footprint in the bias so the floor cannot stripe itself at mobile resolution.
  if (N.y > 0.95) {
    float texelMetres = length(uShadowT * uShadowP.xy);
    float slope = sqrt(max(0.0, 1.0 - ndl * ndl)) / max(ndl, 0.2);
    bias += texelMetres * slope / uShadowP.z;
    if (N.y > 0.9999 && P.y < 0.05) return floorShadow(s, bias);
  }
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
${RIG}
void main(){ vec3 P = position, normal=aNrm.xyz;
  animateRig(P,normal);
  if(aRig>=6. && uHover.w>.53){gl_Position=vec4(2.,2.,2.,1.);return;}
${WIND}
  vP = P; vN = normal; vWet = aNrm.w; vUv = uv; vLM = aLM; vMat = aMT.x; vTint = aMT.yzw / 127.5; vIrr = aLight.rgb; vLd = aLdir.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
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
float contactShadow(vec3 P, vec3 Ng, float noise, float dist){
  float reach = min(0.22, 0.04 + dist * 0.03); if (dist > 22.0) return 1.0;
  vec3 a = (viewMatrix * vec4(P, 1.0)).xyz, dv = mat3(viewMatrix) * uSunDir * reach; float occ = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 q = a + dv * ((float(i) + 0.35 + noise) / 8.0);
    vec4 c = uProj * vec4(q, 1.0); vec2 u = c.xy / c.w * 0.5 + 0.5; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) break;
    ivec2 size = textureSize(uDepth, 0);
    ivec2 pixel = clamp(ivec2(u * vec2(size)), ivec2(0), size - 1);
    float d = texelFetch(uDepth, pixel, 0).r;
    vec2 center = (vec2(pixel) + 0.5) / vec2(size);
    vec4 s = uInvProj * vec4(center * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
    vec3 hit = s.xyz / s.w;
    if (dot(hit - a, mat3(viewMatrix) * Ng) < 0.004) continue;
    float sz = hit.z;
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
${COMMON}${VARY}${LIGHTFN}${WAKEFN}${CONTACT}${MODELFN}${BLADE_SHADOW}
uniform sampler2DShadow uCliffShadow; uniform mat4 uCliffShadowM;
uniform sampler2DArray uTexA; uniform sampler2DArray uTexN; uniform float uRep[${MATS.length}]; uniform float uMetal[${MATS.length}]; uniform float uRelief[${MATS.length}]; uniform float uParallax; uniform sampler2D uPadSun; uniform float uHasPadSun; uniform float uLandingActive;
uniform sampler2D uAO; uniform sampler2D uReflFloor; uniform float uReflOn; uniform float uReflY; uniform float uJoint[${MATS.length}];
// coursed blocks on a plane: p in metres. returns signed distance to the nearest joint along each axis, and the block's id
vec4 blocksAt(vec2 p, vec2 size, float stagger){
  float row = floor(p.y / size.y), x = p.x + (mod(row, 2.0) * 0.5 + hash12(vec2(row, 3.7)) * 0.31) * size.x * stagger, col = floor(x / size.x);
  vec2 f = vec2(x - col * size.x, p.y - row * size.y), d = min(f, size - f), sg = step(f, size * 0.5) * 2.0 - 1.0;
  return vec4(d * sg, col, row);
}
// slabs laid in rings round the centre of the hall
vec4 ringsAt(vec2 xz, vec2 size){
  float r = length(xz), ring = floor(r / size.y), rm = (ring + 0.5) * size.y, cnt = max(6.0, floor(6.2831853 * rm / size.x)), arc = 6.2831853 * rm / cnt;
  float t = (atan(xz.y, xz.x) / 6.2831853 + 0.5 + hash12(vec2(ring, 1.3))) * cnt, col = floor(t), ft = t - col, fr = r - ring * size.y;
  vec2 f = vec2(ft * arc, fr), sz = vec2(arc, size.y), d = min(f, sz - f), sg = step(f, sz * 0.5) * 2.0 - 1.0;
  return vec4(d * sg, col + ring * 57.0, ring);
}
void main(){
#ifdef PASS_REFL
  if (vP.y < uClipY) discard;
#endif
  int layer = int(vMat + 0.5); bool mdl = layer >= 128; int slot = layer - 128; if (mdl) layer = 0; float fl = float(layer);
  vec3 Ng = normalize(vN);
  vec3 Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist;
  vec2 uv = mdl ? vUv : vUv / uRep[layer];
  bool landingStone = !mdl && (layer == ${MAT.PAD} || layer == ${MAT.FLOOR}) && Ng.y > 0.55;
  if (landingStone) {
    // A shared, gently warped world projection continues across every fan triangle and step.
    vec2 warp = texture(uNoise, vP.xz * 0.0081).rg - 0.5;
    uv = (vP.xz + warp * 0.85) / uRep[layer];
  }
  // ---- masonry: every block and slab is its own piece (own stretch of the photograph, own tone), with a real joint between
  bool lowDune = layer == ${MAT.SAND} && vP.y < 1.0;
  float jt = mdl ? 0.0 : uJoint[layer], jm = 0.0, jtone = 0.5, jdist = 1.0; vec3 jtilt = vec3(0.0); vec2 jid = vec2(0.0), joff = vec2(0.0);
  float rxz = length(vP.xz); vec3 rad = vec3(vP.x, 0.0, vP.z) / max(rxz, 1e-3), tan_ = vec3(-rad.z, 0.0, rad.x);
  if (jt > 0.5) {
    vec4 jb; vec3 Tu, Tv; float hw = 0.008;
    if (abs(Ng.y) > 0.5) { jb = ringsAt(vP.xz, jt > 2.5 ? vec2(4.4, 4.4) : jt > 1.5 ? vec2(3.1, 3.1) : vec2(3.2, 3.2)); Tu = tan_; Tv = rad;
      if (jt > 1.5 && jt < 2.5) { jb.x = 9.0; jb.z = jb.w; } }   // the hall floor is laid in unbroken rings: no radial joints
    else {
      float across = abs(dot(Ng, rad)); vec2 sz = jt > 2.5 ? vec2(4.3, 2.12) : vec2(3.3, 1.56);
      if (across > 0.7) { jb = blocksAt(vec2(atan(vP.z, vP.x) * rxz, vP.y + 0.45), sz, 1.0); Tu = tan_; }
      else { jb = blocksAt(vec2(rxz, vP.y + 0.45), sz, 1.0); Tu = rad; }
      Tv = vec3(0.0, 1.0, 0.0); hw = 0.011;
    }
    vec2 ad = abs(jb.xy), fw = max(fwidth(jb.xy), vec2(1e-4)); vec2 w = max(vec2(hw), fw * 0.75);
    vec2 g = (1.0 - smoothstep(w * 0.6, w * 1.25, ad)) * min(vec2(1.0), hw / w * 1.6);
    jm = max(g.x, g.y); jid = jb.zw; jtone = hash12(jid + fl * 7.31); jdist = min(ad.x, ad.y);
    vec2 bev = (1.0 - smoothstep(vec2(hw), vec2(hw + 0.035), ad)) * sign(jb.xy) * (1.0 - smoothstep(6.0, 22.0, dist));
    jtilt = (Tu * bev.x + Tv * bev.y) * 0.55 * sign(dot(Ng, V) + 1e-4);
    joff = vec2(hash12(jid + 1.7), hash12(jid.yx + 9.2)) * 5.0;
  }
  vec2 gx = dFdx(uv), gy = dFdy(uv); mat3 TB = tbn(Ng, vP, uv); float pshadow = 1.0;
  uv += joff;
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
    // a scan set many times larger than life runs out of texels: real rock grain in world space carries the surface between them
    vec3 gA = texture(uTexA, vec3(mp / 7.0, ${fl(MAT.ROCK)})).rgb, gB = texture(uTexA, vec3(mp / 1.9 + 0.43, ${fl(MAT.ROCK)})).rgb, gM = textureLod(uTexA, vec3(mp / 7.0, ${fl(MAT.ROCK)}), 9.0).rgb;
    float gk = dot(gA, vec3(0.333)) / max(dot(gM, vec3(0.333)), 0.02), gk2 = dot(gB, vec3(0.333)) / max(dot(gM, vec3(0.333)), 0.02);
    ar.rgb *= mix(1.0, gk, 0.42) * mix(1.0, gk2, 0.30 * (1.0 - smoothstep(30.0, 140.0, dist)));
    vec4 gN = texture(uTexN, vec3(mp / 7.0, ${fl(MAT.ROCK)})); nh.rg = clamp(nh.rg + (gN.rg - 0.5) * 0.55, 0.0, 1.0);
    // desert varnish: dark mineral streaks run down the steep faces of the cliff, broad ones and fine ones, never on ledges
    if (vP.y > ${fl(H.Y_TOP + 2.0)}) {
      ar.rgb = mix(vec3(lum(ar.rgb)), ar.rgb, .62) * vec3(1.16,1.06,.93);
      float along = dot(vP.xz, vec2(-Ng.z, Ng.x)) + vP.y * 0.04;
      float v1 = texture(uNoise, vec2(along * 0.011, vP.y * 0.0011 + 0.3)).r, v2 = texture(uNoise, vec2(along * 0.047 + 0.5, vP.y * 0.004)).g, v3 = texture(uNoise, vec2(along * 0.19, vP.y * 0.012 + 0.7)).b;
      float steep = 1.0 - smoothstep(0.35, 0.75, abs(Ng.y)), vs = smoothstep(0.48, 0.80, v1 * 0.5 + v2 * 0.32 + v3 * 0.18 + m1.b * 0.12);
      ar.rgb *= mix(vec3(1.0), vec3(0.72, 0.66, 0.60), vs * steep * 0.5);
      // bedding: the rock is laid down in beds, some paler, some rustier, that wander a little as they cross the face
      float bd = texture(uNoise, vec2(vP.y * 0.0105 + (m1.r - 0.5) * 0.05, 0.37)).r, bd2 = texture(uNoise, vec2(vP.y * 0.047 + (m2.g - 0.5) * 0.03, 0.81)).g;
      ar.rgb *= mix(vec3(0.86, 0.80, 0.72), vec3(1.10, 1.07, 1.02), bd * 0.65 + bd2 * 0.35); ar.rgb *= 1.0 + 0.10 * (v2 - 0.5) * steep; }
  } else {
    ar = textureGrad(uTexA, vec3(uv, fl), gx, gy); nh = textureGrad(uTexN, vec3(uv, fl), gx, gy);
    // ---- break up the tiling: a much larger copy of the same layer drifts the value, world noise drifts the tone
    vec3 big = textureLod(uTexA, vec3(uv * 0.173 + 0.37, fl), 3.0).rgb, mean = textureLod(uTexA, vec3(uv, fl), 9.0).rgb;
    ar.rgb *= mix(vec3(1.0), big / max(mean, vec3(0.02)), 0.30);
    ar.rgb *= 0.84 + 0.32 * (m1.r * 0.6 + m2.g * 0.4);
  }
  bool cliffRock = mdl || (layer == ${MAT.ROCK} && vP.y > ${fl(H.Y_TOP + 0.4)}), ground = (layer == ${MAT.FLOOR} || layer == ${MAT.PAD} || layer == ${MAT.SAND}) && Ng.y > 0.55;
  if (!mdl && (cliffRock || ground)) {
    // one photograph would repeat across a surface this size. Two more copies of it, turned and at other sizes, are mixed
    // in by world noise that never repeats, and the tone drifts over tens of metres, so no patch can be found again
    // beside itself: on the cliff, and on the floor, the disc and the drifts.
    float along = atan(vP.z, vP.x) * 70.0;
    vec2 nq = cliffRock ? vec2(along * 0.0047, vP.y * 0.0051 + 0.2) : vP.xz * 0.0113 + 0.2;
    vec3 q1 = texture(uNoise, nq).rgb, q2 = texture(uNoise, nq * 3.7 + 0.4).rgb;
    mat2 turnB = mat2(0.80, -0.60, 0.60, 0.80), turnC = mat2(0.55, 0.835, -0.835, 0.55);
    vec2 ub = turnB * uv * 0.41 + 0.31, uc = turnC * uv * 1.73 + 0.67;
    vec3 mean = textureLod(uTexA, vec3(uv, fl), 9.0).rgb;
    float kb = smoothstep(0.38, 0.62, q1.r * 0.65 + q2.g * 0.35), kc = smoothstep(0.42, 0.60, q1.g * 0.55 + q2.b * 0.45);
    vec2 dxB = turnB * gx * 0.41, dyB = turnB * gy * 0.41;
    vec4 normalB = textureGrad(uTexN, vec3(ub, fl), dxB, dyB);
    normalB.rg = transpose(turnB) * (normalB.rg - 0.5) + 0.5;
    ar = mix(ar, textureGrad(uTexA, vec3(ub, fl), dxB, dyB), kb * 0.75); nh = mix(nh, normalB, kb * 0.75);
    vec2 dxC = turnC * gx * 1.73, dyC = turnC * gy * 1.73;
    vec4 normalC = textureGrad(uTexN, vec3(uc, fl), dxC, dyC);
    normalC.rg = transpose(turnC) * (normalC.rg - 0.5) + 0.5;
    ar = mix(ar, textureGrad(uTexA, vec3(uc, fl), dxC, dyC), kc * 0.55); nh = mix(nh, normalC, kc * 0.55);
    ar.rgb *= mix(vec3(1.0), texture(uTexA, vec3(ub * 0.23 + 0.11, fl)).rgb / max(mean, vec3(0.02)), cliffRock ? 0.35 : 0.45) * (0.90 + 0.20 * q1.b);
  }
  vec3 albedo = ar.rgb; float rough = ar.a, height = nh.b, cav = nh.a;
  albedo *= vTint;
  albedo *= (0.84 + 0.32 * jtone) * mix(vec3(1.035, 1.0, 0.95), vec3(0.97, 1.0, 1.045), hash12(jid.yx + 4.1));
  rough = clamp(rough + (jtone - 0.5) * 0.14, 0.05, 1.0);
  albedo *= 1.0 - 0.16 * exp(-jdist * 7.0) * step(0.5, jt);                 // dirt gathers towards the joints
  // ---- weathering in world space: scour streaks down the walls, pale dust thrown up at their foot
  float wallish = step(abs(Ng.y), 0.5), upf = smoothstep(0.6, 0.95, Ng.y);
  float streak = texture(uNoise, vec2(atan(vP.z, vP.x) * rxz * 0.55, vP.y * 0.035)).r;
  float leak = wallish * smoothstep(0.50, 0.82, streak * 0.75 + m1.g * 0.45) * (jt > 0.5 ? 1.0 : 0.0);
  albedo *= 1.0 - 0.30 * leak;
  if (!mdl && layer == ${MAT.SMOOTH} && Ng.y > -0.55 && vP.y > 16.0) {
    // Rain washes the head of the recess; dust remains on the sill and jambs.
    float patina = smoothstep(.24,.78,.62*m1.b+.38*m2.g);
    albedo *= mix(vec3(.96,.91,.83),vec3(1.04,1.02,.98),patina);
  }
  if (!mdl && layer == ${MAT.ROCK}) {
    // Warped beds remain continuous through adjoining faces. Varnish survives
    // on steep sheltered surfaces while exposed shoulders catch pale dust.
    float bedY = vP.y + 0.065*vP.x - 0.035*vP.z;
    float drift = texture(uNoise, vP.xz*0.021).g;
    vec2 bedUV = vec2(dot(vP.xz,vec2(.034,.022)), bedY*.18 + drift*.47);
    vec4 beds = texture(uNoise,bedUV);
    float seam = (1.0-smoothstep(.045,.15,abs(beds.r-.48))) * smoothstep(.32,.68,beds.b);
    float varnish = (1.-smoothstep(.15,.75,Ng.y))*smoothstep(.32,.72,.66*m1.b+.34*beds.g);
    albedo *= mix(vec3(1.0),vec3(.76,.61,.49),varnish*.76);
    albedo *= 1.-.22*seam;
    rough = mix(rough,.92,.66);
  }
  float foot = wallish * (1.0 - smoothstep(0.0, 1.5, vP.y - ${fl(H.Y_FLOOR)})) * (0.35 + 0.9 * m2.b) * step(vP.y, 6.0) * step(0.5, jt);
  albedo = mix(albedo, vec3(0.50, 0.42, 0.30) * (0.8 + 0.4 * m3.g), min(0.55, foot * 0.6));
  albedo *= 1.0 - 0.55 * jm * (1.0 - upf);  rough = mix(rough, 0.95, jm);
  // ---- close-up detail: the layer's own relief again at a finer scale
  float near = 1.0 - smoothstep(1.5, 7.0, dist);
  vec4 nd = mdl ? vec4(0.5, 0.5, 0.5, 0.72) : texture(uTexN, vec3(uv * 4.3 + 0.17, fl));
#ifdef PASS_REFL
  vec3 N = Ng;
#else
  vec3 nt = vec3((nh.rg * 2.0 - 1.0) * (mdl ? 1.0 : 1.3) * (1.0 - jm), 0.0);
  nt.xy += (nd.rg * 2.0 - 1.0) * 0.55 * near;
  nt.z = sqrt(max(0.0, 1.0 - min(1.0, dot(nt.xy, nt.xy))));
  vec3 N = normalize(TB * nt + jtilt);
#endif
  albedo *= 1.0 + (nd.a - 0.72) * 0.55 * near; cav *= mix(1.0, nd.a, 0.5 * near);
  // ---- blown sand: lies in the joints, in the hollows of the surface, in long tongues downwind, banked at steps and walls
  float sand = 0.0; int wi = -1; float wet = 0.0;
  if (Ng.y > 0.55) {
    vec2 wd = vec2(0.86, 0.5), q = vec2(dot(vP.xz, wd), dot(vP.xz, vec2(-wd.y, wd.x)));
    float tongues = texture(uNoise, q * vec2(0.013, 0.085) + 0.3).r * 0.6 + texture(uNoise, q * vec2(0.05, 0.31)).g * 0.4;
    float lvl = tongues * 0.62 + m1.r * 0.30 + m2.g * 0.22 + m3.b * 0.10 - height * 0.22;
    lvl += 0.16 * smoothstep(${fl(H.R_HALL - 9)}, ${fl(H.R_HALL - 1)}, rxz) + 0.14 * (1.0 - smoothstep(0.0, 3.5, abs(rxz - ${fl(H.STEPS[2][0] + 1.5)}))) + 0.05 * (1.0 - smoothstep(20.0, 30.0, rxz));
    lvl += smoothstep(${fl(H.Y_LIP)}, ${fl(H.Y_LIP + 1)}, vP.y) * 0.25;
    bool floorish = layer == ${MAT.FLOOR} || layer == ${MAT.PAD} || layer == ${MAT.CAST} || layer == ${MAT.BLOCK};
    lvl += 0.22 * (1.0 - smoothstep(0.0, 7.0, abs(rxz - ${fl(H.STEPS[0][0] + 2.0)})));                                   // sand carried off the disc lies thick round its edge
    sand = floorish ? smoothstep(0.44, 0.86, lvl + jm * 0.30) * 0.94 : (layer == ${MAT.SAND} ? 0.0 : smoothstep(0.55, 0.9, lvl + 0.1) * 0.55 * upf);
    if (layer == ${MAT.HULL} || layer == ${MAT.MACH}) {
      // Wind cleans the broad panels; the shoulder casting shelters a band of fine dirt.
      vec2 rel = vP.xz - vec2(-3.2, 1.4);
      float side = abs(dot(rel, vec2(cos(-2.05), -sin(-2.05))));
      float fore = dot(rel, vec2(sin(-2.05), cos(-2.05)));
      float sheltered = (1.0 - smoothstep(0.10, 0.52, abs(side - 1.02)))
                      * smoothstep(-2.4, -1.6, fore) * (1.0 - smoothstep(0.2, 0.85, fore))
                      * smoothstep(2.5, 3.0, vP.y);
      sand *= 0.22;
      albedo *= 1.0 - sheltered * (0.13 + 0.12 * m2.r);
      rough = mix(rough, 0.84, sheltered * 0.45);
      if (layer == ${MAT.HULL} && vTint.b > vTint.r + 0.035) rough = mix(rough, 0.56, 0.55);
    }
    if (landingStone) {
      float hollow = (0.5 - height) * 0.16;
      // Broad scoured islands expose the stone. Fine wind streaks break up
      // their margins where the sand is too thin to hide the substrate.
      float sweep = texture(uNoise, q * vec2(0.023, 0.094) + m1.rg * 0.13).b;
      float deposit = 0.12 * tongues + 0.52 * m1.g + 0.26 * m2.r + 0.10 * sweep + hollow;
      float cover = smoothstep(0.33, 0.69, deposit);
      sand = mix(0.32, 0.88, cover);
      albedo *= mix(vec3(0.91, 0.85, 0.76), vec3(1.04, 1.01, 0.96), smoothstep(0.28, 0.70, m1.b * 0.72 + m2.g * 0.28));
      N = normalize(mix(Ng, N, 0.35 + 0.20 * near));
      rough = clamp(rough, 0.76, 0.95);
      pshadow = mix(pshadow, 1.0, sand);
    }
    vec2 sau = vP.xz / ${fl(MATS[MAT.SAND].rep)}, sau2 = mat2(0.80, -0.60, 0.60, 0.80) * sau * 0.47 + 0.3; float sak = smoothstep(0.38, 0.62, texture(uNoise, vP.xz * 0.017 + 0.9).r);
    vec4 sa = mix(texture(uTexA, vec3(sau, ${fl(MAT.SAND)})), texture(uTexA, vec3(sau2, ${fl(MAT.SAND)})), sak);
    vec3 sandColor = landingStone
      ? mix(vec3(0.62, 0.518, 0.374), sa.rgb, 0.31 + near * 0.17) * (0.96 + 0.08 * m2.r)
      : sa.rgb * (0.86 + 0.28 * m2.r);
    // Wind-blown sand travels along the receiver. Both fans inherit the
    // receiver's perspective, surface relief and the moving blade shadows.
    if (uLandingActive>.5 && landingStone && distance(vP.xz,vec2(-3.2,1.4))<25. && uHover.y>.004) {
      vec2 craft=transpose(mat2(-.461073,.887362,-.887362,-.461073))*(vP.xz-vec2(-3.2,1.4));
      float span=abs(craft.x), across=craft.y+.12*span, width=1.2+.21*span;
      float fan=smoothstep(1.7,4.8,span)*(1.-smoothstep(15.,24.,span))*(1.-smoothstep(.36,1.,abs(across)/width));
      vec2 flow=vec2(span*.12-uTime*.78,across*.61+.32*m2.r);
      float grains=texture(uNoise,flow).r*.68+texture(uNoise,flow*2.47+vec2(.31,-uTime*.09)).g*.32;
      float wash=fan*smoothstep(.01,.129,uHover.y)*smoothstep(.34,.66,grains);
      sand=mix(sand,.99,wash*.75);
      sandColor*=1.+wash*.15;
    }
    albedo = mix(albedo, sandColor, sand); rough = mix(rough, 0.93, sand); cav = mix(cav, 1.0, sand * 0.8);
    if (landingStone) {
      float radius = length(vP.xz);
      float groove = min(abs(radius - 46.8), min(abs(radius - 50.0), abs(radius - 53.2)));
      float aa = max(fwidth(radius), 0.015);
      float seam = (1.0 - smoothstep(0.025, 0.055 + aa, groove)) * min(1.0, 0.10 / aa);
      albedo *= 1.0 - seam * (0.52 - 0.36 * sand);
    }
    N = normalize(mix(N, Ng + (texture(uTexN, vec3(vP.xz / ${fl(MATS[MAT.SAND].rep)}, ${fl(MAT.SAND)})).xyz * 2.0 - 1.0).xzy * vec3(0.25, 0.0, 0.25), sand * 0.85));
    if (layer == ${MAT.SAND}) {   // ridges survive only in deeper deposits

      float rp = sin(q.x * 38.0 + texture(uNoise, q * 0.09).r * 14.0) * (1.0 - smoothstep(3.0, 16.0, dist));
      N = normalize(N + vec3(wd.x, 0.0, wd.y) * rp * 0.10); albedo *= 1.0 + 0.025 * rp;
    }
  }
  if (landingStone && distance(vP.xz, vec2(-3.2, 1.4)) < 4.4) {
    // Compacted grains are slightly darker under each pad and relax beyond its rim.
    vec2 rel = vP.xz - vec2(-3.2, 1.4);
    vec2 local = mat2(cos(-2.05), sin(-2.05), -sin(-2.05), cos(-2.05)) * rel;
    local.x = abs(local.x);
    float radius = min(distance(local, vec2(2.3, 2.7)), distance(local, vec2(2.1, -2.5)));
    float pressed = 1.0 - smoothstep(0.34, 0.43 + 0.025 * m3.r, radius);
    albedo *= 1.0 - pressed * 0.17;
    rough = mix(rough, 0.84, pressed);
  }
  float NdV = max(dot(N, V), 1e-3);
  float metal = mdl ? mMetal : uMetal[layer];
  if (layer == ${MAT.HULL} && !mdl) {
    if (vTint.r < 0.66) {
      // The folded blades have dark faces and a narrow sun-catching edge.
      float edge = 1.0 - smoothstep(0.18, 0.72, abs(Ng.y));
      albedo = mix(albedo * vec3(0.75, 0.77, 0.80), vec3(0.26, 0.245, 0.215), edge * 0.63);
      rough = mix(0.52, 0.29, edge);
      metal = mix(0.32, 0.76, edge);
    } else {
      // Dusty painted alloy across the cabin retains a broad, soft highlight.
      metal = 0.16;
      rough = clamp(rough, 0.49, 0.79);
    }
  }
  metal *= 1.0 - sand;
  vec3 F0 = mix(vec3(0.04), albedo, metal), diffC = albedo * (1.0 - metal);
  float ao = 1.0;
#ifdef PASS_MAIN
  ao = texture(uAO, gl_FragCoord.xy / uRes).r;
#endif
  float aoc = ao * mix(1.0, cav, 0.8);
  // ---- direct sun
  float noise = ign(gl_FragCoord.xy), NdL = dot(N, uSunDir), sh = 0.0;
  vec2 onPad = vP.xz - vP.y * uSunDir.xz / uSunDir.y;
  vec2 padDx = dFdx(onPad) / 104.0, padDy = dFdy(onPad) / 104.0;
  if (NdL > 0.0 && dot(Ng, uSunDir) > -0.08) {
    bool bakedPad = uHasPadSun > 0.5 && ground && vP.y < deckHeight + 0.12 && vP.y > -0.6 && max(abs(onPad.x), abs(onPad.y)) < 51.75;
    if (uLandingActive>.5 && (mdl || (layer==${MAT.SAND} && vP.y>27. && rxz>95.))) {
      vec3 coord=(uCliffShadowM*vec4(vP+Ng*.5,1.)).xyz;
      sh=1.;
      if(all(greaterThan(coord,vec3(0.))) && all(lessThan(coord,vec3(1.)))) {
        vec2 pixel=1./vec2(textureSize(uCliffShadow,0));
        sh=0.;
        for(int i=0;i<6;i++){
          sh+=texture(uCliffShadow,vec3(coord.xy+vogel(i,6,0.7)*pixel*1.4,coord.z-.00024));
        }
        sh/=6.;
      }
    } else if (bakedPad) {
      vec2 lookup=onPad;
      if(uLandingActive>.5 && distance(vP.xz,vec2(-3.2,1.4))<20.) lookup+=(deckHeight+uHover.z)*uSunDir.xz/uSunDir.y;
      sh = textureGrad(uPadSun, lookup / 104.0 + 0.5, padDx, padDy).r;
      if(uLandingActive>.5) sh*=movingWingSun(vP);
    } else if (uLandingActive>.5 && ground && vP.y < deckHeight+.12 && distance(vP.xz,vec2(-3.2,1.4)) < 20.) {
      // Low texture-limit devices still receive the moving silhouette on the pad.
      vec2 local=transpose(mat2(-.461073,.887362,-.887362,-.461073))*
          (vP.xz-vec2(-3.2,1.4)+(deckHeight+uHover.z+1.6-vP.y)*uSunDir.xz/uSunDir.y);
      float hull=length(vec2(local.x/1.42,(local.y+.72)/5.7));
      sh=smoothstep(.90,1.08,hull)*movingWingSun(vP);
    } else {
      sh = sunShadow(vP, Ng, noise);
#ifdef PASS_MAIN
      if (sh > 0.01) sh *= contactShadow(vP + Ng * 0.004, Ng, noise, dist);
#endif
    }
  }
  vec3 sunL = uSunE * sh * mix(1.0, cav, 0.5) * pshadow;
  vec3 col = (diffC / PI + specGGX(N, V, uSunDir, rough, F0)) * sunL * max(NdL, 0.0);
  // ---- baked indirect (multi-bounce GI), tilted by the dominant direction so relief reads in the shade
  vec3 bIrr, bLd; baked(bIrr, bLd);
  float dk = max(0.15, 1.0 + 2.4 * dot(N - Ng, bLd));
  vec3 irr = mix(vec3(0.010, 0.012, 0.016), bIrr * dk * vec3(0.88, 0.84, 0.79), uBounce);
  bool masonry = !mdl && (layer == ${MAT.SMOOTH} || layer == ${MAT.WALL} || layer == ${MAT.CAST} || layer == ${MAT.BLOCK});
  if (masonry || landingStone) {
    // Sand bounce falls away into the side halls. A face looking out of a recess
    // sees more of the sunlit disc than its reveals and underside.
    vec3 toPad = vec3(8.6, 0.0, 4.0) - vP;
    float facing = max(0.0, dot(Ng, normalize(toPad + vec3(0.0, -0.1, 0.0))));
    float reach = 1.0 - smoothstep(38.0, 107.0, length(toPad));
    // Recessed soffits see a broad, directional return from the landing floor.
    float soffit = masonry ? smoothstep(0.1, 0.9, -Ng.y) * reach * facing : 0.0;
    irr += vec3(0.52, 0.34, 0.18) * soffit * uBounce;
    float openFace = masonry ? facing * (0.40 + 0.60 * reach) : 0.35;
    irr += uBounce * vec3(1.05, 0.64, 0.32) * openFace;
    if (masonry) {
      float reveal = 1.0 - smoothstep(86.0, 97.0, rxz);
      float arc = 0.55 + 0.45 * dot(rad, normalize(vec3(-uSunDir.x, 0.0, -uSunDir.z)));
      irr += vec3(0.98, 0.54, 0.25) * facing * reveal * (0.32 + 0.68*arc) * uBounce;
    }
    if (layer == ${MAT.SMOOTH}) {
      float lip = 1.0 - smoothstep(38.0, 57.0, rxz);
      irr += uBounce * vec3(1.32, 0.83, 0.43) * lip * facing;
    }
    if (masonry) {
      float strata = 0.58 * m1.r + 0.42 * m2.b;
      irr *= mix(0.94, 1.06, smoothstep(0.27, 0.73, strata));
    }
  }
  // The old light maps contain shadows cast by the deleted stepped ceiling
  // and the former cliff folds. Evaluate diffuse fill for these changed faces.
  if (uLandingActive > .5 && layer == ${MAT.SMOOTH} && Ng.y < -.72 && vP.y > 5.) {
    vec3 toLight = vec3(8.6,0.,4.) - vP;
    float d2 = dot(toLight,toLight);
    float disc = 1380.0/(1380.0+d2) * max(0.,dot(Ng,normalize(toLight)));
    irr = mix(vec3(.012), vec3(.26,.21,.17) + vec3(3.1,2.07,1.28)*disc, uBounce);
  }
  if (uLandingActive>.5 && masonry && vP.y < 26. && rxz>75.) {
    // At the gallery wall the return from the floor is broad. Behind the
    // lintel the disc disappears from view within a few metres.
    float visibility = 1.-smoothstep(81.,89.,rxz);
    float horizon = max(0.,dot(Ng,normalize(vec3(8.6,0.,4.)-vP)));
    irr = uBounce*(vec3(.105,.080,.061) + visibility*(.38+.62*horizon)*vec3(.64,.47,.31));
  }
  if (uLandingActive>.5 && layer==${MAT.SMOOTH} && rxz<50. && Ng.y>-.65) {
    // The pale limestone collar sees both the sky and the entire bright arena.
    float sky = smoothstep(-.65,.75,Ng.y);
    irr += uBounce * vec3(1.25,1.04,.76)*(.42+.58*sky);
  }
  if (uLandingActive>.5 && layer==${MAT.SMOOTH} && Ng.y < -.72 && rxz < 70.) {
    // Narrow formwork joints stay in the plane of the soffit. Their spacing
    // is much larger than the material grain and their edges filter at distance.
    float r = length(vUv);
    float angle = atan(vUv.y,vUv.x);
    float arc = abs(fract(angle*2.54648+.21)-.5)*r*.392699;
    float course = min(abs(r-45.2),abs(r-55.7));
    float edge = min(arc,course);
    float width = max(fwidth(edge),.012);
    irr *= 1.-.22*(1.-smoothstep(.015,.045+width,edge))*min(1.,.08/width);
  }
  if (uLandingActive>.5 && vP.y<1. && (landingStone || lowDune)) {
    // The old per-vertex lighting on low drifts included the former roof
    // shadow. Both the buried slab and its sand cover see the same aperture.
    vec2 padOffset = vP.xz-vec2(8.6,4.);
    float sky = 1.-smoothstep(30.,88.,length(padOffset));
    irr = uBounce*(vec3(.45,.35,.25) + vec3(.55,.43,.30)*sky);
  }
  if (uLandingActive>.5 && masonry && vP.y<28. && Ng.y>-.65) {
    // The deep east return faces away from the opening. A little reflected
    // floor light grazes its toe and falls off up the face.
    if (vP.x>58. && vP.z>.5 && vP.z<47. && vP.x<85.) {
      float toeBounce=exp(-max(0.,vP.y)*.16);
      irr = uBounce*(vec3(.51,.40,.292)+vec3(.22,.18,.13)*toeBounce+vec3(.23,.165,.110)*smoothstep(8.,30.,vP.y));
    }
    if(vP.z < -80. && abs(vP.x)<37. && vP.y<5.6) {
      irr *= mix(1.,.12,smoothstep(82.,89.,-vP.z));
    }
  }
  if (cliffRock) {
    float skyView = clamp(.52+.43*Ng.y,.16,.98);
    irr = mix(vec3(.015),vec3(.76,.69,.59)*skyView + vec3(.23,.17,.11),uBounce);
  }
  col += diffC * irr * aoc;
#ifndef PASS_PROBE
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
  if (int(vMat + 0.5) == ${MAT.GLOW} && vTint.r > 1.93) col = vec3(1.0, vTint.g * 0.5, vTint.b * 0.5) * 1.6 * (0.55 + 0.45 * abs(normalize(vN).y * 0.5 + 0.5));   // a glowing surface (see GLOW_E)
  if (cliffRock) {
    // Extinction grows with the actual path through dust. Each ridge keeps
    // its photographed relief while progressively approaching the air colour.
    float air = 1.0-exp(-max(dist-35.0,0.0)*.00165);
    float forwardScatter = pow(max(dot(-V,uSunDir),0.0),4.0);
    vec3 airLight = mix(vec3(1.70,1.26,.75),vec3(2.6,1.96,1.14),forwardScatter);
    col = mix(col*vec3(1.05,.95,.78),airLight,air);
  }   // open air: sunlit dust between the eye and the cliff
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

// Smoked amber solar-control glazing, composited in linear HDR.
export const glassFrag = /* glsl */`
${COMMON}${VARY}${LIGHTFN}
// canopy glazing: amber-tinted, dusty, mirrors the opening above
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vP); float NdV = max(dot(N, V), 0.0);
  vec2 mp = vP.xz + vP.y * 0.7;
  float speck = texture(uNoise, mp * 2.3).r;
  vec2 edge = min(vUv, 1.0 - vUv);
  float seal = 1.0 - smoothstep(0.012, 0.13, min(edge.x, edge.y));
  float sill = 1.0 - smoothstep(0.015, 0.24 + 0.08 * speck, vUv.y);
  float dirt = 0.012 + (0.12 * seal + 0.20 * sill) * (0.48 + speck);
  float F = 0.115 + 0.885 * pow(1.0 - NdV, 5.0);
  vec3 bIrr, bLd; baked(bIrr, bLd);
  float sh = sunShadow(vP, N, ign(gl_FragCoord.xy)), NdL = max(dot(N, uSunDir), 0.0);
  vec3 dustC = vec3(0.52, 0.44, 0.32) * (bIrr + uSunE * sh * NdL / PI);
  vec3 refl = probeSpec(vP, reflect(-V, N), 0.025 + 0.14 * dirt) * clamp(sqrt(lum(bIrr) / uProbeLum), 0.4, 1.8) * vTint;
  vec3 spec = specGGX(N, V, uSunDir, 0.12, vec3(0.07)) * uSunE * sh * NdL;
  // The local environment probe blurs the roof edge. Resolve the oculus in the
  // reflected direction to keep a distinct moving highlight on the curved glass.
  vec3 ray = reflect(-V, N);
  // Intersect the sheared rim plane in its undeformed coordinates.
  vec2 sunSlope = uSunDir.xz / uSunDir.y;
  vec2 grade = vec2(0.16, 0.095);
  vec2 rimRay = ray.xz - ray.y * sunSlope;
  float planeRate = ray.y - dot(grade, rimRay);
  vec2 rimOrigin = vP.xz - (vP.y - ${fl(H.Y_RIM)}) * sunSlope;
  float roofDistance = (${fl(H.Y_RIM)} - vP.y + dot(grade, rimOrigin)) / max(planeRate, 0.015);
  vec2 roofPoint = rimOrigin + rimRay * roofDistance;
  float radius = length(roofPoint);
  float edgeWidth = max(1.4 + 2.8 * dirt, fwidth(radius));
  float aperture = smoothstep(0.05, 0.15, ray.y) *
      (1.0 - smoothstep(${fl(H.R_OC)} - edgeWidth, ${fl(H.R_OC)} + edgeWidth, radius));
  vec3 skyReturn = mix(vec3(1.78, 1.18, 0.64), vec3(2.85, 2.45, 1.90), max(0.0, ray.y));
  float rimGlint = exp(-abs(radius - ${fl(H.R_OC)}) / edgeWidth)
      * smoothstep(0.08, 0.23, planeRate) * max(0.0, dot(normalize(roofPoint + 0.001), -normalize(uSunDir.xz)));
  refl += vec3(2.4, 1.65, 0.88) * rimGlint * (1.0 - dirt);
  refl += skyReturn * aperture * (1.0 - dirt) * 0.77;
  // The lower half of the canopy sees the bright landing disc. Trace its
  // plane, then project that hit back through the roof along the sun direction.
  float groundT = -vP.y / min(ray.y, -0.001);
  vec2 hit = vP.xz + ray.xz * groundT;
  vec2 lip = hit + uSunDir.xz * (${fl(H.Y_RIM)} / uSunDir.y);
  float penumbra = max(0.35, fwidth(length(lip)));
  float inSun = 1.0 - smoothstep(${fl(H.R_OC)} - penumbra, ${fl(H.R_OC)} + penumbra, length(lip));
  float ground = smoothstep(0.025, 0.13, -ray.y) * (1.0 - smoothstep(75.0, 90.0, length(hit)));
  vec3 litSand = vec3(0.53, 0.45, 0.32) * uSunE * uSunDir.y / PI;
  float sandValue = 0.88 + 0.18 * texture(uNoise, hit * 0.025).r;
  refl += litSand * inSun * ground * sandValue * (1.0 - dirt) * 0.63;
  float transmission = mix(0.21, 0.07, pow(1.0 - NdV, 2.0)) * (1.0 - F) * (1.0 - dirt);
  float alpha = 1.0 - transmission;
  vec3 coating = mix(vec3(0.76, 0.68, 0.55), vec3(1.0, 0.92, 0.75), F);
  vec3 surface = refl * coating * F + spec + dustC * dirt + vec3(0.011, 0.008, 0.005);
  outColor = vec4(surface / alpha, alpha);
}
`;

// depth + view normal prepass; also used (DEPTH_ONLY) for the shadow map
export const preVert = /* glsl */`
in vec3 position; in vec4 aNrm; in vec2 uv; in vec4 aMT;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; out vec3 vN; out vec2 vUv;
${RIG}
void main(){ vec3 P = position, normal=aNrm.xyz;
  animateRig(P,normal);
  if(aRig>=6. && uHover.w>.53){gl_Position=vec4(2.,2.,2.,1.);return;}
#ifndef SHADOW
${WIND}
#endif
  vN = mat3(viewMatrix) * normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }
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
uniform sampler2D uNoise; uniform vec4 uFlash; uniform vec3 uFlashPos; uniform vec3 uFlashDir; uniform float uDensity; uniform float uDustLoad;
layout(location = 0) out vec4 outColor;
float hg(float mu, float g){ float g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * mu, 1.5)); }
// Wing downwash impinges on the deck, spreads as a low jet, then rolls up.
float sandCloud(vec3 p) {
  vec2 rel = p.xz - vec2(-3.2,1.4);
  vec2 local = transpose(mat2(-.461073,.887362,-.887362,-.461073))*rel;
  float span = abs(local.x), age = clamp((span-2.)/25.,0.,1.);
  float wind = sin(.41*uTime - .43*span + sign(local.x)*1.7);
  float lateral = local.y + span*.12 - age*(1.8 + 1.5*wind);
  float width = 2.1 + 5.8*age;
  float edge = smoothstep(1.8,5.2,span)*(1.-smoothstep(19.,30.,span))
             * (1.-smoothstep(.3,1.35,abs(lateral)/width));
  vec2 advect = vec2(span - uTime*2.5, lateral);
  vec4 folds = texture(uNoise,advect*vec2(.072,.12)+p.y*vec2(.06,-.09));
  float detail = texture(uNoise,advect*.26 + folds.gb*.6 - vec2(0.,uTime*.023)).g;
  float cloud = smoothstep(.23,.72,.64*folds.r+.36*detail);
  float height = max(0.,p.y-.14);
  float roll = .35 + age*(2.4+2.2*folds.g) + .48*age*wind;
  float core = (height-roll)/(.48+age*1.15);
  float suspended = exp(-core*core)*(.32+.68*cloud);
  return uDustLoad * edge * cloud * (.15*exp(-height/.48)+.115*suspended);
}
void main(){
  float d = texture(uDepth, vUv).r;
  vec3 W = (uInvView * vec4(viewPos(vUv, min(d, 0.99999)), 1.0)).xyz;
  vec3 rd = W - uCam; float dist = length(rd); rd /= dist; dist = min(dist, 230.0);
  float n = ign(gl_FragCoord.xy), mu = dot(rd, uSunDir);
  float ph = hg(mu, 0.72) * 0.45 + hg(mu, 0.15) * 0.55;
  vec3 Lacc = vec3(0.0); float T = 1.0, fs = float(VOL_STEPS);
  for (int i = 0; i < VOL_STEPS; i++) {
    float u0 = float(i) / fs, u1 = float(i + 1) / fs;                   // quadratic distribution: denser near the eye
    float t0 = dist * u0 * (0.55 + 0.45 * u0), t1 = dist * u1 * (0.55 + 0.45 * u1), ds = t1 - t0;
    vec3 p = uCam + rd * (t0 + ds * n);
    vec3 q = p * 0.021 + vec3(uTime * 0.0035, -uTime * 0.0012, uTime * 0.002);
    float dn = texture(uNoise, q.xz + q.y * 0.37).r * 0.6 + texture(uNoise, q.xy * 2.3 + q.z * 0.61).g * 0.4;
    vec3 pv = (p - uVolMin) / (uVolMax - uVolMin);
    vec4 amb4 = texture(uProbeVol, pv);
    float dens = uDensity * amb4.a * (0.45 + 1.0 * dn) * (1.0 + 0.5 * exp(-max(p.y, 0.0) * 0.30)) * exp(-max(p.y - 40.0, 0.0) * 0.03);
    // Clip each march interval to the shallow sand layer. A glancing ray
    // retains its full path, and a steep ray cannot skip the plume entirely.
    if (uDustLoad > .002) {
      float lo=t0, hi=t1;
      if (abs(rd.y)>.0001) {
        vec2 limits=(vec2(.14,6.8)-uCam.y)/rd.y;
        lo=max(lo,min(limits.x,limits.y)); hi=min(hi,max(limits.x,limits.y));
      }
      vec3 dustP=uCam+rd*mix(lo,hi,.35+.3*n);
      if(hi>lo && dustP.y>=.14 && dustP.y<6.8 && dot(dustP.xz-vec2(-3.2,1.4),dustP.xz-vec2(-3.2,1.4))<1000.)
        dens+=sandCloud(dustP)*(hi-lo)/ds;
    }
    vec3 s = (uShadowM * vec4(p, 1.0)).xyz;
    float sh = (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) ? 1.0 : texture(uShadow, vec3(s.xy, s.z - 0.05 / uShadowP.z));
    float groundDust = (1.0 - smoothstep(0.1, 2.8, p.y)) * smoothstep(0.38, 0.70, dn);
    dens *= 1.0 + sh * groundDust * 0.72;
    vec3 S = (uSunE * sh * ph * 2.3 + amb4.rgb * 0.22) * vec3(1.0, 0.90, 0.74);   // the shaft of sunlit dust is the picture: strong in the sun, thin in the shade
    if (uFlash.x > 0.0) { vec3 Lf = uFlashPos - p; float d2 = dot(Lf, Lf); Lf *= inversesqrt(d2); float c = dot(-Lf, uFlashDir); S += uFlash.x * vec3(1.0, 0.93, 0.8) * smoothstep(uFlash.y, uFlash.z, c) / (d2 + 2.5) * hg(dot(rd, -Lf), 0.6) * 0.2; }
    float through = exp(-dens * ds); Lacc += T * S * (1.0-through); T *= through;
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

// pools (analytic planes) + fog composite, HDR -> HDR
export const compositeFrag = /* glsl */`
${COMMON}${RECON}${LIGHTFN}${WAKEFN}
in vec2 vUv; uniform sampler2D uScene; uniform sampler2D uVol; uniform sampler2D uReflWater; uniform vec3 uCam; uniform vec2 uRes; uniform float uReflOn; uniform float uVolOn; uniform float uBounce; uniform int uReflIdx;
uniform sampler3D uProbeVol; uniform vec3 uVolMin; uniform vec3 uVolMax; uniform vec2 uNearFar;
layout(location = 0) out vec4 outColor;
float lin(float d){ return uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); }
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
      vec3 trans = exp(-path * vec3(1.55, 0.80, 1.15));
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
      w += specGGX(N, -rd, uSunDir, 0.06, vec3(0.02)) * uSunE * sunQ * uSunDir.y;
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
float adaptGain(float L, float k){ L = clamp(L, 0.0012, 4.0); return pow(max(0.05 / L, 1.0), 0.24) / pow(L, k); }
vec4 s(vec2 o){
  vec4 c = texture(uTex, vUv + o * uTexel);
  if (uFirst > 0.5) {
    c.rgb = min(c.rgb, vec3(300.0)); c.a = min(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)), 40.0);
    float y = max(max(c.r, c.g), c.b) * uEx * adaptGain(texture(uExpo, vec2(0.5)).r, uAdapt);
    c.rgb *= smoothstep(0.16, 1.15, y) * min(1.0, 8.0 / max(1e-4, y));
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
    float s = 0.0, w = 0.0, pk = 0.0;
    for (int j = 0; j < 6; j++) for (int i = 0; i < 8; i++) { vec2 u = (vec2(float(i), float(j)) + 0.5) / vec2(8.0, 6.0); float wt = 1.0 - 0.7 * length(u - 0.5), l = max(texture(uTex, u).a, 1e-4); s += log(l) * wt; w += wt; pk += l * l * l * l; }
    // the sunlit floor must keep its colour: the brightest part of the frame holds the exposure down
    v = max(exp(s / w), pow(pk / 48.0, 0.25) * 0.20);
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
  x = max(vec3(0.0), x - 0.002);
  vec3 m = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14);
  vec3 extra = 2.3 * (1.0 - exp(-0.23 * max(vec3(0.0), x - 0.89)));
  return clamp(m + uHDRout * extra, 0.0, 1.0 + 2.4 * uHDRout);
}
// what a small wide lens does with the sun in frame: a ten-point star from the iris and a veil of glow
vec3 sunFlare(vec2 st, float visible, float asp){
  if (visible < 0.003) return vec3(0.0);
  vec2 size = vec2(asp, 1.0), d = (st - uSunUV.xy) * size; float r = length(d), a = atan(d.y, d.x);
  float shape = pow(abs(cos(a * 5.0 + 0.32)), 36.0) + 0.35 * pow(abs(cos(a * 5.0 + 0.32 + 0.31)), 90.0);
  float blades = shape * 0.80 / (1.0 + r * r * 380.0);
  float glow = 0.040 / (r * r * 220.0 + 0.019);
  vec3 color = vec3(1.0, 0.80, 0.52) * (blades + glow);
  return color * visible;
}
float adaptGain(float L, float k){ L = clamp(L, 0.0012, 4.0); return pow(max(0.05 / L, 1.0), 0.24) / pow(L, k); }
void main(){
  vec2 p = vUv * 2.0 - 1.0; float asp = uRes.x / uRes.y; vec2 as = vec2(asp, 1.0);
  float r2 = dot(p * as, p * as) / dot(as, as);
  float bend = 1.0 + uLens * 0.028 * (r2 + 0.31 * r2 * r2 - 0.968);     // slight barrel distortion, centre stays sharp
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
  c.r = mix(c.r, texture(uHDR, st + drift).r, 0.67);
  c.b = mix(c.b, texture(uHDR, st - drift).b, 0.72);
  c += clamp((c - around) * uSharp, -c * 0.20, c * 0.29);
  vec4 smear = texture(uNoise, st * as * 0.48);
  // Warm halation on the dark side of bright edges, using the existing bloom pyramid.
  vec3 bloom = texture(uBloom, st).rgb;
  float spill = max(lum(bloom) - lum(c), 0.0);
  c += vec3(0.14, 0.048, 0.012) * spill * uHalo;
  c += bloom * (0.84 + 0.3 * smear.a + 0.35 * (smear.g - 0.5)) * uHalo;
  vec4 reading = texture(uExpo, vec2(0.5));
  float ex = exp2(uEV) * uKey * adaptGain(reading.r, uAdapt);
  c += sunFlare(st, texture(uFlare, vec2(0.5)).r, asp) * mix(0.5, 1.3, uLens) / ex * uFlareAmt;
  c *= ex * 0.60;
  { float l0 = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(0.66, 1.0, smoothstep(0.015, 0.30, l0)) * (1.0 + 0.14 * smoothstep(0.45, 1.3, l0)); }   // deeper shade against a brighter pool of sun
  c *= mix(1.0 - 0.16 * r2, 1.0 - 0.26 * r2 - 0.29 * r2 * r2, uLens);
  float l = lum(c);
  // cool white balance at the low end only: shade goes blue-green, the amber light source keeps its colour
  float toe = 1.0 - smoothstep(0.038, 0.43, l);
  // one warm, dusty key: amber through the middle, cream at the top, and shade that stays a soft olive-brown
  vec3 balance = vec3(0.95, 1.0, 1.10) * mix(vec3(1.0, 1.0, 0.97), vec3(1.0, 1.0, 0.94), toe) * mix(vec3(1.0), vec3(1.0, 0.99, 0.95), smoothstep(0.5, 2.2, l));
  c = max(vec3(0.0), mix(vec3(l), c, mix(0.92, 0.6, toe)) * balance);
  c = film(c);
  c = pow(c, vec3(1.0 / 2.2));
  c += vec3(0.020, 0.019, 0.014) * (1.0 - c) * (1.0 - c);   // lifted blacks, as in a dusty print
  // Print-density trim from the reference's recess, shaded stone and sunlit sand.
  // Taper the trim to zero at paper white so the shoulder retains headroom.
  float printY = lum(c);
  vec3 trim = mix(vec3(.066,.048,.040), vec3(.119,.082,.052), smoothstep(.035,.32,printY));
  trim = mix(trim, vec3(.138,.139,.154), smoothstep(.36,.75,printY));
  c += trim * (1.0-smoothstep(.75,1.0,printY));
  float noise = rnd(gl_FragCoord.xy + fract(uTime) * 61.0) - rnd(gl_FragCoord.yx - fract(uTime) * 37.0 + 14.0);
  c += noise * 0.019 * (1.0 - 0.71 * min(1.0, lum(c))) * mix(0.35, 1.0, uLens);
  // soft fall-off at the edge of the image circle and the rounded housing of a small body camera
  vec2 dq = abs(p * as) - as + 0.158 * min(1.0, asp);
  float edge = min(min(st.x, st.y), min(1.0 - st.x, 1.0 - st.y));
  float corner = length(max(dq, vec2(0.0))) - 0.158 * min(1.0, asp);
  float bound = (1.0 - smoothstep(-0.032, 0.003, corner)) * smoothstep(-0.003, 0.009, edge);
  c *= mix(1.0, (0.97 + 0.03 * bound) * bound, 0.0 * uLens);
  c /= mix(1.0, pow(3.4, 1.0 / 2.2), uHDRout);   // HDR: fit 3.4x paper white into the 8-bit canvas; the presenter scales it back up
  outColor = vec4(c * uFade, 1.0);
}
`;

// dust in the air: tens of thousands of motes kept in a box round the camera, each lit by the sun where the shadow map lets it through
export const moteVert = /* glsl */`
precision highp float; precision highp sampler2DShadow;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uTime; uniform vec2 uRes; uniform vec3 uSunDir, uSunE;
uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowP;
out vec3 vCol;
void main(){
  float L = 36.0;
  vec3 p = position * L + vec3(0.11, -0.012, 0.064) * uTime + 0.22 * sin(uTime * vec3(0.13, 0.17, 0.11) + position.yzx * 43.0);
  vec3 w = uCam + mod(p - uCam + 0.5 * L, L) - 0.5 * L;
  vec4 v = viewMatrix * vec4(w, 1.0); float d = -v.z;
  gl_Position = projectionMatrix * v;
  vec3 s = (uShadowM * vec4(w, 1.0)).xyz;
  float sh = (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) ? 1.0 : texture(uShadow, vec3(s.xy, s.z - 0.05 / uShadowP.z));
  float mu = max(dot(normalize(w - uCam), uSunDir), 0.0), ph = 0.30 + 2.6 * pow(mu, 5.0) + 0.5 * pow(1.0 - mu, 3.0);
  float fade = smoothstep(0.3, 1.4, d) * (1.0 - smoothstep(L * 0.30, L * 0.48, d));
  float k = fract(position.x * 91.7 + position.z * 37.3), sz = 0.6 + 1.6 * k * k;
  float px = sz * uRes.y * 0.0030 / max(d, 0.3) * projectionMatrix[1][1];
  gl_PointSize = clamp(px, 1.0, 6.0);
  float tw = 0.65 + 0.35 * sin(uTime * (1.5 + 3.0 * k) + position.y * 400.0);
  vCol = (uSunE * sh * ph * 0.020 + vec3(0.0016, 0.0014, 0.0011)) * fade * tw * min(1.0, px * px) * vec3(1.0, 0.92, 0.78);
  if (w.y > 38.5 || w.y < -0.4 || d < 0.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;
export const moteFrag = /* glsl */`
precision highp float; in vec3 vCol; layout(location = 0) out vec4 outColor;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q)); outColor = vec4(vCol * a * a, 1.0); }
`;
