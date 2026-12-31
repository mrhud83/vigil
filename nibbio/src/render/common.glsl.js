// src/render/common.glsl.js — GLSL shared by every material and pass (WebGL 2, GLSL ES 3.00).
// Everything that is lit calls litSurface(Surface); everything see-through or self-made calls nibAerial() so that air matches.
// Units: metres, seconds; radiance is relative (sun outside the air = 20). World axes: +x east, +y up, +z south.
import { ShaderChunk } from 'three';

export const E_SUN = 20.0;          // irradiance of the sun above the atmosphere, in scene units
export const MAX_CASCADES = 4;

// ---------------------------------------------------------------- small helpers
export const UTIL = /* glsl */`
#ifndef NIB_UTIL
#define NIB_UTIL
#define NIB_PI 3.14159265359
float nibSat(float x){ return clamp(x, 0.0, 1.0); }
float nibLum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float nibHash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float nibIGN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 nibVogel(int i, int n, float phi){ float r = sqrt((float(i) + 0.5) / float(n)), a = float(i) * 2.39996323 + phi; return r * vec2(cos(a), sin(a)); }
// direction <-> texture mapping used by the sky-view and aerial tables: azimuth from the light (squared, dense near it), elevation (root, dense at the horizon)
vec2 nibSkyUV(vec3 d, vec3 L){
  vec2 a = d.xz, b = L.xz; float la = length(a), lb = length(b);
  float c = (la > 1e-5 && lb > 1e-5) ? clamp(dot(a, b) / (la * lb), -1.0, 1.0) : 1.0;
  float az = acos(c) / NIB_PI, el = asin(clamp(d.y, -1.0, 1.0)) / (0.5 * NIB_PI);
  return vec2(sqrt(az), 0.5 + 0.5 * sign(el) * sqrt(abs(el)));
}
vec3 nibSkyDir(vec2 uv, vec3 L){
  float az = uv.x * uv.x * NIB_PI, e = uv.y * 2.0 - 1.0, el = sign(e) * e * e * 0.5 * NIB_PI;
  float base = length(L.xz) > 1e-5 ? atan(L.z, L.x) : 0.0; float a = base + az;
  return vec3(cos(el) * cos(a), sin(el), cos(el) * sin(a));
}
#endif
`;

// ---------------------------------------------------------------- the air between eye and thing
export const AERIAL = /* glsl */`
#ifndef NIB_AERIAL
#define NIB_AERIAL
precision highp sampler3D;
uniform sampler3D uAerial;        // in-scattered light: (azimuth from the light, elevation, distance)
uniform vec3 uKeyDir;             // towards the sun, or the moon at night
uniform vec3 uKeyE;               // its irradiance at the ground
uniform vec4 uAir;                // aerosol extinction /m at sea level (green), its scale height (m), table range (m), -
uniform vec4 uMist;               // low white mist: extinction /m, base height (m), scale height (m), forward glow
uniform vec4 uBasin;              // haze lying in the basin: extinction /m (green), base height (m), scale height (m), -
uniform vec3 uMistCol;            // light arriving from all round, per unit of scattering
const vec3 NIB_BETA_R = vec3(7.4e-6, 13.6e-6, 29.8e-6);
const vec3 NIB_ANG = vec3(0.86, 1.0, 1.26);        // fine summer aerosol scatters blue more than red: distant ridges turn blue, the low sun turns gold
// mean of exp(-(y - base) / H) along a segment from height y0 to y1
float nibSlab(float y0, float y1, float H){ float a = clamp(y0 / H, -1.0, 80.0), b = clamp(y1 / H, -1.0, 80.0), d = b - a; return abs(d) < 1e-3 ? exp(-0.5 * (a + b)) : (exp(-a) - exp(-b)) / d; }
vec3 nibTransmit(vec3 a, vec3 b){
  float l = distance(a, b);
  return exp(-l * (NIB_BETA_R * nibSlab(a.y, b.y, 8000.0) + NIB_ANG * (uAir.x * nibSlab(a.y, b.y, uAir.y) + uBasin.x * nibSlab(a.y - uBasin.y, b.y - uBasin.y, uBasin.z))));
}
// what is left of the key light at height y after its slanting way down through the two low layers: a low sun reaches the towers before the streets
vec3 nibSunLow(float y){ float k = 0.75 / max(uKeyDir.y, 0.02); return exp(-k * (NIB_ANG * (uBasin.x * uBasin.z * exp(-clamp((y - uBasin.y) / uBasin.z, -0.3, 40.0))) + uMist.x * uMist.z * exp(-clamp((y - uMist.y) / uMist.z, -1.0, 40.0)))); }
float nibHG(float mu, float g){ return (1.0 - g * g) / (4.0 * NIB_PI * pow(max(1.0 + g * g - 2.0 * g * mu, 1e-4), 1.5)); }
// the two layers near the ground: basin haze, then mist
float nibVN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nibHash(i), nibHash(i + vec2(1.0, 0.0)), f.x), mix(nibHash(i + vec2(0.0, 1.0)), nibHash(i + 1.0), f.x), f.y); }
vec3 nibLowAir(vec3 col, float y0, float y1, float l, vec3 v, vec2 at){
  float mu = dot(v, uKeyDir), yl = min(y0, y1); vec3 sunE = uKeyE * nibSunLow(max(yl, uBasin.y) + 0.35 * uBasin.z), sunM = uKeyE * nibSunLow(max(yl, uMist.y) + 0.4 * uMist.z);
  if (uBasin.x > 0.0) { vec3 t = exp(-l * uBasin.x * NIB_ANG * nibSlab(y0 - uBasin.y, y1 - uBasin.y, uBasin.z)); col = col * t + (uMistCol + sunE * (0.86 * nibHG(mu, 0.74) + 0.012)) * 0.93 * (1.0 - t); }
  if (uMist.x > 0.0) { float bank = 0.25 + 1.9 * smoothstep(0.25, 0.8, nibVN(at * 0.0021) * 0.65 + nibVN(at.yx * 0.0062 + 7.0) * 0.35);      // it lies in banks
    float t = exp(-l * uMist.x * bank * nibSlab(y0 - uMist.y, y1 - uMist.y, uMist.z)); col = mix((uMistCol + sunM * (nibHG(mu, 0.70) * uMist.w + 0.02)) * 0.98, col, t); }
  return col;
}
// col: radiance leaving P towards the eye at cam. Returns what arrives.
vec3 nibAerial(vec3 col, vec3 P, vec3 cam){
  vec3 d = P - cam; float l = length(d); vec3 v = d / max(l, 1e-3);
  float w = sqrt(clamp(l / uAir.z, 0.0, 1.0)), n0 = 0.5 / 32.0;
  vec3 ins = texture(uAerial, vec3(nibSkyUV(v, uKeyDir), w)).rgb; if (w < n0) ins *= (w * w) / (n0 * n0);      // the first slice sits half a texel in: fade to nothing at the eye
  col = col * exp(-l * (NIB_BETA_R * nibSlab(cam.y, P.y, 8000.0) + NIB_ANG * uAir.x * nibSlab(cam.y, P.y, uAir.y))) + ins;
  return nibLowAir(col, cam.y, P.y, l, v, P.xz);
}
#endif
`;

// ---------------------------------------------------------------- sun, shadow, sky, surface
export const LIGHTING = /* glsl */`
#ifndef NIB_LIGHTING
#define NIB_LIGHTING
precision highp sampler2DShadow;
#ifndef NIB_CASCADES
#define NIB_CASCADES 3
#endif
#ifdef NIB_STILL
#define NIB_NOISE 0.37
#else
#define NIB_NOISE nibIGN(gl_FragCoord.xy + uFrameJit.xy)
#endif
#ifndef NIB_TAPS
#define NIB_TAPS 8
#endif
uniform sampler2DShadow uShadowMap;       // all cascades in one 2 x 2 atlas
#ifdef NIB_PCSS
uniform highp sampler2D uShadowDist;      // same layout, quarter size: metres from the light's near plane to the nearest caster
#endif
uniform mat4 uShadowM[4];                 // world -> tile (0..1, 0..1, metres from the near plane)
uniform vec4 uShadowTile[4];              // atlas offset xy, scale xy
uniform vec4 uShadowInfo[4];              // texel (m), 1 / world width, depth range (m), 1 = in use
uniform vec4 uShadowMeta;                 // reversed depth (1/0), atlas texel, softness tan, strength
uniform sampler2D uCloudShadow; uniform vec4 uCloudShadowP;   // centre xz, 1 / width, strength
uniform vec3 uSH[9];                      // irradiance of sky and lit ground (cosine-convolved, L2)
uniform samplerCube uSkyEnv; uniform float uSkyEnvLod;
uniform vec4 uFrameJit;                   // noise offset xy, frame, time
uniform float uNight;                     // 0 day … 1 night
uniform vec3 uBounceAlb;                  // mean albedo of the ground round about

struct Surface {
  vec3 P;         // world position
  vec3 N;         // shading normal (world, unit)
  vec3 Ng;        // geometric normal (world, unit)
  vec3 V;         // towards the eye
  vec3 albedo;    // linear
  float rough;    // perceptual roughness
  float metal;
  float spec;     // reflectance at normal incidence for non-metals (0.04)
  float ao;       // sky visibility, 0..1
  vec3 trans;     // light let through from behind (cloth, leaves), tinted; 0 = opaque
  vec3 emissive;
  float sunVis;   // the surface's own shading of the sun (tile rolls, stone relief), 0..1, direct light only
  float shadowSoft; // extra softening of the sun's shadow in metres (0)
};
Surface nibSurface(vec3 P, vec3 N, vec3 cam){
  Surface s; s.P = P; s.N = N; s.Ng = N; s.V = normalize(cam - P); s.albedo = vec3(0.5); s.rough = 0.8; s.metal = 0.0; s.spec = 0.04; s.ao = 1.0; s.trans = vec3(0.0); s.emissive = vec3(0.0); s.shadowSoft = 0.0; s.sunVis = 1.0; return s;
}
vec3 nibIrradiance(vec3 n){
  vec3 r = uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * (n.x * n.y) + uSH[5] * (n.y * n.z) + uSH[6] * (3.0 * n.z * n.z - 1.0) + uSH[7] * (n.x * n.z) + uSH[8] * (n.x * n.x - n.y * n.y);
  return max(r, vec3(0.0));
}
float nibCloudShadow(vec3 P){
  float ly = max(uKeyDir.y, 0.03); vec2 uv = (P.xz - uKeyDir.xz * (P.y / ly) - uCloudShadowP.xy) * uCloudShadowP.z + 0.5;
  float e = max(abs(uv.x - 0.5), abs(uv.y - 0.5)); float s = texture(uCloudShadow, uv).r;
  return mix(1.0, s, uCloudShadowP.w * (1.0 - smoothstep(0.42, 0.5, e)));
}
float nibShadowTap(int c, vec2 uv, float zm){
  float z = zm / uShadowInfo[c].z; z = uShadowMeta.x > 0.5 ? 1.0 - z : z;
  return texture(uShadowMap, vec3(uShadowTile[c].xy + clamp(uv, 0.0008, 0.9992) * uShadowTile[c].zw, clamp(z, 0.0, 1.0)));
}
// 0 = in shade, 1 = in the sun. lift: metres to raise the point towards the light first (thin cloth lit from behind)
float nibSunShadow(vec3 P, vec3 Ng, float lift, float soft){
  float noise = NIB_NOISE; int c = -1; vec3 s = vec3(0.0); float edge = 0.0;
  float ndl = dot(Ng, uKeyDir); vec3 Nf = ndl < 0.0 ? -Ng : Ng; ndl = abs(ndl);
  for (int i = 0; i < NIB_CASCADES; i++) {
    if (uShadowInfo[i].w < 0.5) continue;
    float tx = uShadowInfo[i].x;
    vec3 Q = P + uKeyDir * (lift + tx * 0.6) + Nf * tx * (0.7 + 1.6 * (1.0 - ndl));
    s = (uShadowM[i] * vec4(Q, 1.0)).xyz; edge = max(abs(s.x - 0.5), abs(s.y - 0.5));
    if (edge < 0.49 - 0.05 * noise * noise && s.z > 0.0) { c = i; break; }
  }
  if (c < 0) return 1.0;
  vec4 info = uShadowInfo[c]; float r = info.x * 1.1 + soft;
#ifdef NIB_PCSS
  if (c < 2) {
    float sr = clamp(uShadowMeta.z * 40.0, info.x * 2.0, info.x * 24.0), bd = 0.0, bn = 0.0;
    for (int i = 0; i < 6; i++) { float d = texture(uShadowDist, uShadowTile[c].xy + clamp(s.xy + nibVogel(i, 6, noise * 6.2832) * sr * info.y, 0.002, 0.998) * uShadowTile[c].zw).r; if (d < s.z - info.x * 2.0) { bd += d; bn += 1.0; } }
    if (bn > 0.5) r = clamp((s.z - bd / bn) * uShadowMeta.z, r, max(r, sr));
  }
#endif
  float sum = 0.0;
  for (int i = 0; i < NIB_TAPS; i++) sum += nibShadowTap(c, s.xy + nibVogel(i, NIB_TAPS, noise * 6.2832 + 1.7) * r * info.y, s.z - info.x * 0.35 - r * (1.0 - ndl) * 0.8);
  float v = sum / float(NIB_TAPS);
  if (c == NIB_CASCADES - 1) v = mix(v, 1.0, smoothstep(0.40, 0.49, edge));
  return v;
}
float nibGGX(float NdH, float a){ float a2 = a * a, d = NdH * NdH * (a2 - 1.0) + 1.0; return a2 / (NIB_PI * d * d + 1e-7); }
vec3 nibSpec(vec3 N, vec3 V, vec3 L, float rough, vec3 F0){
  vec3 H = normalize(V + L); float NdH = nibSat(dot(N, H)), NdV = max(dot(N, V), 1e-3), NdL = max(dot(N, L), 1e-3), VdH = nibSat(dot(V, H));
  float a = max(rough * rough, 0.004), k = a * 0.5, vis = 1.0 / ((NdV * (1.0 - k) + k) * (NdL * (1.0 - k) + k) * 4.0);
  return min(nibGGX(NdH, a) * vis, 400.0) * (F0 + (1.0 - F0) * pow(1.0 - VdH, 5.0));
}
vec3 nibEnvBRDF(vec3 F0, float rough, float NdV){
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a004 = min(r.x * r.x, exp2(-9.28 * NdV)) * r.x + r.y; vec2 AB = vec2(-1.04, 1.04) * a004 + r.zw; return F0 * AB.x + AB.y;
}
// the sky (with its clouds, sun glow and the hazy ground below) as seen in direction R, blurred by roughness
vec3 nibSkyReflect(vec3 R, float rough){ return textureLod(uSkyEnv, R, clamp(log2(max(rough * rough, 0.008) * 128.0), 0.0, uSkyEnvLod)).rgb; }
// radiance of a candle- or oil-lit window (about 1900 K), scaled to the night exposure; use as s.emissive. seed picks which are lit and how they waver
vec3 nibLampGlow(float seed, float share){
  float on = step(fract(seed * 7.13), share), f = 0.86 + 0.14 * sin(uFrameJit.w * (5.0 + 4.0 * fract(seed * 3.7)) + seed * 40.0) * sin(uFrameJit.w * 2.3 + seed * 11.0);
  return vec3(0.030, 0.0125, 0.0028) * (uNight * on * f * (0.4 + fract(seed * 5.31)));
}
// Outgoing light at the surface, before the air. ambientShare: how much of it comes from sky and bounce (screen-space occlusion acts on that part).
vec3 nibShade(Surface s, out float ambientShare){
  vec3 dN = dFdx(s.N), dM = dFdy(s.N); float ks = min(0.18, 0.5 * (dot(dN, dN) + dot(dM, dM)));      // fast-turning normals -> rougher, no sparkle
  float rough = sqrt(sqrt(clamp(pow(max(s.rough, 0.045), 4.0) + ks, 0.0, 1.0)));
  vec3 F0 = mix(vec3(s.spec), s.albedo, s.metal), diff = s.albedo * (1.0 - s.metal);
  float ndl = dot(s.N, uKeyDir), gdl = dot(s.Ng, uKeyDir), NdV = max(dot(s.N, s.V), 1e-3);
  bool through = dot(s.trans, vec3(1.0)) > 1e-4;
  vec3 direct = vec3(0.0);
  vec3 sunHere = uKeyE * nibSunLow(s.P.y);
  if (uKeyE.g > 1e-5) {
    float cs = nibCloudShadow(s.P) * clamp(s.sunVis, 0.0, 1.0);
    if (ndl > 0.0 && gdl > -0.05) {
      float sh = nibSunShadow(s.P, s.Ng, through ? 0.03 : 0.0, s.shadowSoft) * cs * smoothstep(-0.05, 0.12, gdl);
      direct += sunHere * (ndl * sh) * (diff / NIB_PI + nibSpec(s.N, s.V, uKeyDir, rough, F0));
    }
    if (through && gdl < 0.15) {                                                  // sun on the far face, glowing through the weave
      float sh = nibSunShadow(s.P, s.Ng, 0.03, max(s.shadowSoft, 0.004)) * cs, back = nibSat(-ndl * 0.92 + 0.08);
      float fw = pow(nibSat(dot(-s.V, uKeyDir)), 12.0);                          // a little brighter when you look towards the sun
      direct += sunHere * s.trans * (sh * (back / NIB_PI) * (1.0 + 1.6 * fw));
    }
  }
  float ao = clamp(s.ao, 0.0, 1.0);
  vec3 a = 2.0404 * diff - 0.3324, b = -4.7951 * diff + 0.6417, c = 2.7552 * diff + 0.6903;       // light between surfaces brightens creases of pale stone
  vec3 aoc = max(vec3(ao), ((ao * a + b) * ao + c) * ao);
  vec3 amb = nibIrradiance(s.N) * (diff / NIB_PI) * aoc;
  if (through) amb += nibIrradiance(-s.N) * (s.trans / NIB_PI) * aoc;
  // sunlit walls and paving opposite throw their warm light into closed-in places: strongest on walls that face away from the sun and on undersides
  vec2 Lh = uKeyDir.xz / max(length(uKeyDir.xz), 1e-3); float opp = nibSat(-dot(s.N.xz, Lh)) * length(uKeyDir.xz) * 0.55 + nibSat(0.35 - 0.65 * s.N.y) * max(uKeyDir.y, 0.0) * 0.5;
  amb += sunHere * uBounceAlb * (diff + s.trans) * (opp * (1.0 - ao) * 0.55 / NIB_PI);
  vec3 R = reflect(-s.V, s.N); float hor = nibSat(1.0 + dot(R, s.Ng)); hor *= hor;
  float so = nibSat(pow(NdV + ao, exp2(-16.0 * rough - 1.0)) - 1.0 + ao) * hor;
  amb += nibSkyReflect(R, rough) * nibEnvBRDF(F0, rough, NdV) * so;
  vec3 sum = direct + amb; ambientShare = nibLum(amb) / max(nibLum(sum), 1e-6);
  return sum + s.emissive;
}
// THE call for every opaque surface: light, shadow, sky, bounce and air. rgb = radiance at the eye.
// alpha carries data for the post passes: ambient share (0..1), plus 2 when NIB_MACHINE is defined. Write it to the frame buffer unchanged.
vec4 litSurface(Surface s, vec3 cam){
  float amb; vec3 c = nibShade(s, amb); float l0 = nibLum(c);
  vec3 t = nibTransmit(cam, s.P); c = nibAerial(c, s.P, cam);
  amb *= nibSat(l0 * t.g / max(nibLum(c), 1e-6));
#ifdef NIB_MACHINE
  amb += 2.0;
#endif
  return vec4(min(c, vec3(2000.0)), amb);
}
// Water: sky mirror + sun glitter + body colour. N may be rippled; rough grows with distance as ripples fall below a pixel.
vec4 litWater(vec3 P, vec3 N, float rough, vec3 body, vec3 cam, vec3 mirror, float mirrorMix){
  vec3 V = normalize(cam - P); float NdV = max(dot(N, V), 0.02), F = 0.02 + 0.98 * pow(1.0 - NdV, 5.0) / (1.0 + 5.0 * rough * rough);
  vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sky = mix(nibSkyReflect(R, rough), mirror, mirrorMix);
  float sh = uKeyE.g > 1e-5 ? nibSunShadow(P, vec3(0.0, 1.0, 0.0), 0.0, 0.0) * nibCloudShadow(P) : 0.0;
  vec3 c = sky * F + body * (nibIrradiance(vec3(0.0, 1.0, 0.0)) + uKeyE * (max(uKeyDir.y, 0.0) * sh)) / NIB_PI * (1.0 - F);
  c += uKeyE * nibSunLow(P.y) * (max(dot(N, uKeyDir), 0.0) * sh) * nibSpec(N, V, uKeyDir, max(rough, 0.06), vec3(0.02));
  return vec4(min(nibAerial(c, P, cam), vec3(2000.0)), 0.0);
}
#endif
`;

export const PARS = UTIL + AERIAL + LIGHTING;

// `#include <nib_pars>` works in any ShaderMaterial / patched material once this module is loaded.
ShaderChunk.nib_util = UTIL; ShaderChunk.nib_aerial = UTIL + AERIAL; ShaderChunk.nib_pars = PARS;
