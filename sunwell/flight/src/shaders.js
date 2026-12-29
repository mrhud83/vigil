import { glazing } from './glazing.js?v=18';
// src/shaders.js — all GLSL (ES 3.00). Materials are THREE.RawShaderMaterial with glslVersion GLSL3.
import { SKY, MATS, MAT, H } from '../world/defs.js?v=2';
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
  vec3 c = skyBase(d);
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

// the flyer's eight wings: hinge (world), heading on the ground (xy) and length (z); uHover = stroke phase, amplitude, -, shutter interval
export const WINGFN = /* glsl */`
uniform vec3 uWingH[8]; uniform vec3 uWingA[8]; uniform vec4 uHover;
uniform mat4 uBody, uBodyI; uniform float uBodyCast;   // the flyer's flight: where its parked shape is now, the way back, and whether it still throws a shadow into the hall
float stroke(int i, float t){ return uHover.y * sin(t + float(i % 4) * 2.35); }
vec3 rotateBlade(vec3 p, vec2 dir, float angle){
  float along = dot(p.xz, dir), c = cos(angle), s = sin(angle);
  vec2 xz = p.xz + dir * (along * (c - 1.0) - p.y * s);
  return vec3(xz.x, along * s + p.y * c, xz.y);
}
`;
const RIGV = /* glsl */`
  if (aRig > 0.5 && aRig < 8.5) { int wi = int(aRig + 0.5) - 1; float wa = stroke(wi, uHover.x); P = uWingH[wi] + rotateBlade(P - uWingH[wi], uWingA[wi].xy, wa); RN = rotateBlade(RN, uWingA[wi].xy, wa); }
  if (aRig > 9.5) {
    vec3 keel=vec3(-3.2,1.35,1.4);
    P=mix(P,keel+(P-keel)*vec3(.24,.08,.24),uHover.z);
  }
  if (aRig > 0.5) { P = (uBody * vec4(P, 1.0)).xyz; RN = mat3(uBody) * RN; }   // 1-8: a wing, 9: the body; all of it flies together
`;
export const LIGHTFN = /* glsl */`
${WINGFN}
float gRig = 0.0;
// the wings' own shadow, worked out from where they are over the exposure rather than from the shadow map: it moves and blurs with them
float wingSun(vec3 pw){
  if ((gRig > 0.5 && gRig < 8.5) || uBodyCast < 0.5) return 1.0;
  vec3 p = (uBodyI * vec4(pw, 1.0)).xyz, sd = mat3(uBodyI) * uSunDir;   // worked out in the flyer's own parked frame
  float cov = 0.0; vec2 sl = sd.xz / max(sd.y, 0.2);
  for (int i = 0; i < 8; i++) {
    vec3 h = uWingH[i]; vec2 ax = uWingA[i].xy; float len = uWingA[i].z;
    if (len < 2.1 || p.y >= h.y) continue;
    vec2 base = h.xz - (h.y - p.y) * sl, dl = p.xz - base;
    float span = dot(dl, ax);
    if (span < -.25 || span > len + 1.8 || abs(dot(dl, vec2(-ax.y, ax.x))) > 2.6) continue;
    // The actuator, clamp and foil are one moving caster. The blade mesh
    // starts 1.9 m outboard, but its socket starts at the hinge.
    int samples = uHover.w < .001 ? 1 : 6;
    for (int j = 0; j < 6; j++) {
      if (j >= samples) break;
      float a = stroke(i, uHover.x + ((float(j)+.5)/float(samples)-.5)*uHover.w);
      float sa=sin(a), ca=cos(a);
      vec2 line=ax*ca-sl*sa;
      float inv=1./max(dot(line,line),.001);
      float t=dot(dl,line)*inv;
      float f=clamp((t-1.9)/(len-1.9),0.,1.);
      // Match the model's downward rake and quadratic droop at the tip.
      vec2 ray=dl-(ax*sa+sl*ca)*(.00792*t+.0088*f*f*len);
      t=dot(ray,line)*inv;
      float edge=length(ray-clamp(t,0.,len)*line);
      float sleeve=.129+.034*(1.-smoothstep(.14,.32,t))+.016*smoothstep(1.62,1.78,t);
      float foil=mix(.35,.105,pow(f,1.3))*(.45+.55*smoothstep(0.,.06,f));
      float width=mix(sleeve,foil,smoothstep(1.84,1.96,t));
      float penumbra=clamp(.012+.012*(h.y-p.y),.019,.075);
      cov+=(1.-smoothstep(width-penumbra,width+penumbra,edge))/float(samples);
    }
  }
  return 1.0 - clamp(cov, 0.0, 1.0);
}
uniform sampler2DShadow uShadow; uniform sampler2D uShadowD; uniform mat4 uShadowM; uniform vec4 uShadowP; // world width, world height (m), depth range (m), softness (tan)
uniform vec2 uShadowT;   // texel size (uv)
float shadow1(vec3 P){
  vec3 s = (uShadowM * vec4(P, 1.0)).xyz;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  return texture(uShadow, vec3(s.xy, s.z - 0.06 / uShadowP.z));
}
float sunShadow0(vec3 P, vec3 N, float noise){
  float ndl = sat(dot(N, uSunDir));
  float texel = uShadowP.x * uShadowT.x;   // one shadow texel in metres: a coarse map (phones) needs its offsets scaled up or flat ground stripes itself
  vec3 s = (uShadowM * vec4(P + N * (max(0.018, texel * 0.9) + 0.05 * (1.0 - ndl)), 1.0)).xyz;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float phi = noise * 6.2831853, bias = max(0.022, texel * 0.8) / uShadowP.z;
#ifdef SHADOW_TAPS
  vec2 inv = 1.0 / uShadowP.xy; float srm = uShadowP.w * 26.0, bd = 0.0, bn = 0.0;   // search radius in metres
  for (int i = 0; i < 8; i++) { float d = texture(uShadowD, s.xy + vogel(i, 8, phi) * srm * inv).r; if (d < s.z - bias) { bd += d; bn += 1.0; } }
  if (bn < 0.5) return texture(uShadow, vec3(s.xy, s.z - bias));
  float dist = (s.z - bd / bn) * uShadowP.z;
  vec2 r = clamp(dist * uShadowP.w * inv, uShadowT * 1.2, srm * inv);
  float sum = 0.0;
  float slope = sqrt(max(0.0, 1.0 - ndl * ndl)) / max(ndl, 0.25), wide = bias + max(r.x, r.y) * uShadowP.x * slope * 0.9 / uShadowP.z;   // a wide tap reaches further across the map: ground tilted to the sun needs that much more bias
  for (int i = 0; i < SHADOW_TAPS; i++) sum += texture(uShadow, vec3(s.xy + vogel(i, SHADOW_TAPS, phi + 1.7) * r, s.z - wide));
  return sum / float(SHADOW_TAPS);
#else
  return texture(uShadow, vec3(s.xy, s.z - bias));
#endif
}
#ifdef PASS_MAIN
uniform sampler2DShadow uPadDepth;
uniform mat4 uPadMatrix;
float padVisibility(vec3 P, vec3 N, float noise){
  if (P.y < -.1 || P.y > .15 || N.y < .85 || uHover.z >= 1. || uBodyCast < .5)
    return sunShadow0(P,N,noise);
  vec3 q=(uPadMatrix*vec4(P,1.)).xyz;
  vec2 border=abs(q.xy-.5);
  float fade=max(uHover.z,smoothstep(.40,.49,max(border.x,border.y)));
  if (fade>=1.) return sunShadow0(P,N,noise);
  // Fixed tent filter over bilinear comparisons. Keep the receiver depth
  // offset large enough for the slanted light in Dusk, and clear of the floor's
  // own few centimetres of relief: at 1 cm the stone shadowed itself in a lace
  // of dark cells round the nose. The hull is a foot and more above the floor.
  vec2 stepUV=1.35/vec2(textureSize(uPadDepth,0));
  q.z-=(.05+36.*stepUV.x*length(uSunDir.xz)/max(.3,uSunDir.y))/uShadowP.z;
  float sum=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    float w=float((2-abs(x))*(2-abs(y)));
    sum+=w*texture(uPadDepth,vec3(q.xy+vec2(x,y)*stepUV,q.z));
  }
  if(fade<=0.) return sum/16.;
  return mix(sum/16.,sunShadow0(P,N,noise),fade);
}
#endif
float sunShadow(vec3 P, vec3 N, float noise){
#ifdef PASS_MAIN
  float visibility = padVisibility(P,N,noise)*wingSun(P);
#else
  float visibility = sunShadow0(P,N,noise)*wingSun(P);
#endif
  // The aircraft leaves the local shadow map above the roof. Ease out its
  // self-shadow before that happens, independent of the viewer's height.
  return gRig > 0.5 ? mix(visibility,1.0,smoothstep(40.0,62.0,P.y)) : visibility;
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
  vec3 hall = min(textureLod(uProbe, dir, sqrt(rough) * 6.0).rgb, vec3(30.0));
  // The hangar probe ceases to represent the view from the canopy above the rim.
  if (gRig < 0.5 || P.y < 20.0) return hall;
  float spread = 0.05 + rough * 0.65;
  vec3 sky = mix(${v3(SKY.horizon)}, ${v3(SKY.zenith)}, sqrt(max(R.y, 0.0)));
  vec3 outdoors = mix(vec3(0.56, 0.41, 0.26), sky, smoothstep(-spread, spread, R.y));
  outdoors += ${v3(SKY.glow)} * pow(max(dot(R, uSunDir), 0.0), 18.0) * (1.0 - rough);
  return mix(hall, outdoors, smoothstep(20.0, 43.0, P.y));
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
invariant gl_Position;   // the depth-only and shaded draws of the main pass must land on exactly the same depth
in vec3 position; in vec4 aNrm; in vec2 uv; in vec2 aLM; in vec4 aMT; in vec4 aLight; in vec4 aLdir; in float aRig;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec2 uRes;
${WINGFN}
flat out float vRig; out float vBladeFade; out vec3 vP; out vec3 vN; out vec2 vUv; out vec2 vLM; flat out float vMat; out vec3 vTint; out vec3 vIrr; out vec3 vLd; out float vWet;
void main(){ vec3 P = position, RN = aNrm.xyz;
  vBladeFade = 0.0; if (aRig > 0.5 && aRig < 8.5) { int bi = int(aRig + 0.5) - 1; vBladeFade = smoothstep(1.3, 2.1, dot(position.xz - uWingH[bi].xz, uWingA[bi].xy)) * smoothstep(0.25, 0.62, uHover.w); }   // at speed the blade itself cannot be seen, only its blur
${WIND}
${RIGV}
  if (aRig > 0.5 && aRig < 8.5) {
    // Far away a blade is thinner than a pixel and breaks into flickering dashes. Keep it about a pixel thick.
    float metresPerPixel = 2.0 * (projectionMatrix * viewMatrix * vec4(P, 1.0)).w / (projectionMatrix[1][1] * max(uRes.y, 1.0));
    P += RN * clamp(0.55 * metresPerPixel - 0.012, 0.0, 0.2);
  }
  vRig = aRig; vP = P; vN = RN; vWet = aNrm.w; vUv = uv; vLM = aLM; vMat = aMT.x; vTint = aMT.yzw / 127.5; vIrr = aLight.rgb; vLd = aLdir.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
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
const VARY = /* glsl */`flat in float vRig; in float vBladeFade; in vec3 vP; in vec3 vN; in vec2 vUv; in vec2 vLM; flat in float vMat; in vec3 vTint; in vec3 vIrr; in vec3 vLd; in float vWet;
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
uniform float uGust; uniform vec3 uFlyerW;
uniform sampler3D uProbeVol; uniform vec3 uVolMin, uVolMax;
uniform sampler2D uAO; uniform float uJoint[${MATS.length}];
// Each vertex of a triangular lattice selects a different part of the
// photograph. Neighbours share samples along their edge. Filter with the
// continuous world derivatives and return slopes in the original frame.
void stoneScan(vec2 p, vec2 dx, vec2 dy, float id, out vec4 color, out vec4 relief){
  vec2 lattice=vec2(p.x-.57735*p.y,1.1547*p.y)*1.76;
  vec2 base=floor(lattice), f=fract(lattice);
  float side=step(1.,f.x+f.y);
  vec3 w=vec3(abs(1.-f.x-f.y),abs(f.x-side),abs(f.y-side));
  w=w*w; w/=dot(w,vec3(1.));
  color=vec4(0.); relief=vec4(0.);
  for(int i=0;i<3;i++){
    vec2 k=base+(i==0?vec2(side):(i==1?vec2(1.-side,side):vec2(side,1.-side)));
    vec2 shift=vec2(hash12(k+2.71),hash12(k.yx-8.45));
    float angle=6.283185*hash12(k+31.9);
    mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    vec3 st=vec3(rot*p+shift,id);
    vec4 h=textureGrad(uTexN,st,rot*dx,rot*dy);
    h.xy=transpose(rot)*(h.xy-.5)+.5;
    relief+=h*w[i];
    color+=textureGrad(uTexA,st,rot*dx,rot*dy)*w[i];
  }
  relief.xy=.5+(relief.xy-.5)*inversesqrt(dot(w,w));
}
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
  gRig = vRig;
  if (vBladeFade > 0.02 && vBladeFade > ign(gl_FragCoord.xy) * 0.98) discard;
#ifdef DEPTH_ONLY
  outColor = vec4(0.0); return;   // the main pass lays down depth first, so the full shading runs once per pixel
#endif
  vec3 Ng = normalize(vN);
  vec3 Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist;
  vec2 uv = mdl ? vUv : vUv / uRep[layer];
  // ---- masonry: every block and slab is its own piece (own stretch of the photograph, own tone), with a real joint between
  float jt = uJoint[layer], jm = 0.0, jtone = 0.5, jdist = 1.0; vec3 jtilt = vec3(0.0); vec2 jid = vec2(0.0), joff = vec2(0.0);
  float rxz = length(vP.xz); vec3 rad = vec3(vP.x, 0.0, vP.z) / max(rxz, 1e-3), tan_ = vec3(-rad.z, 0.0, rad.x);
  bool riser=layer==${MAT.PAD} && abs(Ng.y)<.5 && rxz>43.4 && rxz<46.91;
  bool padLike=!mdl && (layer==${MAT.PAD} || (layer==${MAT.SAND} && rxz<45. && vP.y<2.5));
  bool bed=!mdl && vRig<.5 && (riser || Ng.y>.55) && vP.y<2.5 && (padLike || layer==${MAT.FLOOR} || layer==${MAT.SAND});
  vec2 ground=vP.xz, dx=dFdx(ground), dy=dFdy(ground);
  // Unroll the steps for the grain only. Slab boundaries stay vertical.
  vec2 stoneUV=ground-rad.xz*min(0.,vP.y);
  vec2 sx=dFdx(stoneUV), sy=dFdy(stoneUV);
  if (bed) jt=0.; // use the monumental slab layout below instead of the small ring joints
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
  float pk = (riser || bed ? 0. : uRelief[layer]) / uRep[layer] * uParallax * (1.0 - smoothstep(7.0, 13.0, dist));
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
  vec4 ar, nh; float mMetal = 0.0, rockTilt = 0.0;
  // Lock large-scale weathering to the aircraft as it translates and banks.
  vec3 materialP = vP, materialN = Ng;
  if (vRig > 0.5) {
    materialP = (uBodyI * vec4(vP, 1.0)).xyz;
    materialN = mat3(uBodyI) * Ng;
  }
  vec2 mp = abs(materialN.y) > 0.5 ? materialP.xz : (abs(materialN.x) > 0.5 ? materialP.zy : materialP.xy);
  if(bed) mp=stoneUV;
  vec4 m1 = texture(uNoise, mp * 0.021), m2 = texture(uNoise, mp * 0.137 + 0.31), m3 = texture(uNoise, mp * 0.61 + 0.7);
  if (mdl) {
    // scanned model: its own photographed albedo / normal / roughness / AO; the scan already carries its tiling-free detail
    vec2 mgx, mgy; vec3 mu = modelUV(slot, uv, mgx, mgy);
    ar = textureGrad(uModelA, mu, mgx, mgy); vec4 mn = textureGrad(uModelN, mu, mgx, mgy);
    nh = vec4(mn.rg, 0.5, mn.a); mMetal = mn.b;
    ar.rgb *= 0.88 + 0.24 * (m1.r * 0.6 + m2.g * 0.4);   // a whisper of world tone so it sits in the same weather
  } else if(bed){
    // Collar stone matched to the drum colour. Keep the metre-scale variations continuous
    // across meshes, including the buried edges of the raised drifts.
    // Honed sandstone: an even, fine-grained photograph with no stains or patches of its own (the board-cast
    // concrete used before carried dark blotches that no amount of scattering could hide). Two scattered copies at
    // unrelated sizes and turns, so its grain never lines up; the grain softens with distance as real stone does.
    vec4 arB, nhB; mat2 tw=mat2(.766,.643,-.643,.766); float gr=1./${fl(MATS[MAT.GRAIN].rep)};
    stoneScan(stoneUV*gr,sx*gr,sy*gr,${fl(MAT.GRAIN)},ar,nh);
    float kB=smoothstep(.3,.7,texture(uNoise,stoneUV*.0131+.21).g*.6+m1.a*.4)*(1.-smoothstep(30.,45.,dist));
    if(kB>.01){   // each scattered lookup is six filtered reads: take the second only where it shows
      stoneScan(tw*stoneUV*gr*.43+vec2(.37,.71),tw*sx*gr*.43,tw*sy*gr*.43,${fl(MAT.GRAIN)},arB,nhB);
      ar=mix(ar,arB,kB*.5); nh=mix(nh,nhB,kB*.5);
    }
    vec3 grainMean=${v3(MATS[MAT.GRAIN].albedo)};
    ar.rgb=grainMean+(ar.rgb-grainMean)*mix(1.,.45,smoothstep(5.,30.,dist));
    ar.rgb*=.95+.05*m1.b+.04*m2.r;
  } else if (layer == ${MAT.SAND}) {
    // The ground above the opening runs out for hundreds of metres: one 2 m photograph laid in a grid shows as a
    // lattice from the air. Scatter it in turned hexagons at two sizes, and flatten its grain with distance.
    vec4 arB, nhB; mat2 tw = mat2(0.643, 0.766, -0.766, 0.643);
    stoneScan(uv, gx, gy, fl, ar, nh);
    float kB = smoothstep(0.32, 0.68, texture(uNoise, mp * 0.0083 + 0.4).b * 0.6 + m1.g * 0.4);
    if (kB > 0.01) {
      stoneScan(tw * uv * 0.37 + 0.53, tw * gx * 0.37, tw * gy * 0.37, fl, arB, nhB);
      ar = mix(ar, arB, kB); nh = mix(nh, nhB, kB);
    }
    vec3 mean = textureLod(uTexA, vec3(uv, fl), 9.0).rgb;
    ar.rgb = mean + (ar.rgb - mean) * mix(1.0, 0.45, smoothstep(8.0, 60.0, dist));
    ar.rgb *= (0.84 + 0.32 * (m1.r * 0.6 + m2.g * 0.4)) * (0.9 + 0.2 * texture(uNoise, mp * 0.0047 + 0.13).r);
  } else {
    ar = textureGrad(uTexA, vec3(uv, fl), gx, gy); nh = textureGrad(uTexN, vec3(uv, fl), gx, gy);
    // ---- break up the tiling: a much larger copy of the same layer drifts the value, world noise drifts the tone
    vec3 big = textureLod(uTexA, vec3(uv * 0.173 + 0.37, fl), 3.0).rgb, mean = textureLod(uTexA, vec3(uv, fl), 9.0).rgb;
    ar.rgb *= mix(vec3(1.0), big / max(mean, vec3(0.02)), 0.30);
    ar.rgb *= 0.84 + 0.32 * (m1.r * 0.6 + m2.g * 0.4);
  }
  if (!mdl && layer == ${MAT.ROCK} && vP.y > ${fl(H.Y_TOP + 0.4)}) {
    // the cliff: one photograph of rock would repeat across a face this size. Two more copies of it, turned and at other
    // sizes, are mixed in by world noise that never repeats, and the tone drifts over tens of metres, so no patch of the
    // wall can be found again beside itself.
    float along = atan(vP.z, vP.x) * 48.0;
    vec3 q1 = texture(uNoise, vec2(along * 0.0047, vP.y * 0.0051 + 0.2)).rgb, q2 = texture(uNoise, vec2(along * 0.0173 + 0.4, vP.y * 0.0191)).rgb;
    vec2 ub = mat2(0.80, -0.60, 0.60, 0.80) * uv * 0.41 + 0.31, uc = mat2(0.55, 0.835, -0.835, 0.55) * uv * 1.73 + 0.67;
    vec3 mean = textureLod(uTexA, vec3(uv, fl), 9.0).rgb;
    float kb = smoothstep(0.38, 0.62, q1.r * 0.65 + q2.g * 0.35), kc = smoothstep(0.42, 0.60, q1.g * 0.55 + q2.b * 0.45);
    ar = mix(ar, texture(uTexA, vec3(ub, fl)), kb * 0.75); nh = mix(nh, texture(uTexN, vec3(ub, fl)), kb * 0.75);
    ar = mix(ar, texture(uTexA, vec3(uc, fl)), kc * 0.55); nh = mix(nh, texture(uTexN, vec3(uc, fl)), kc * 0.55);
    ar.rgb *= mix(vec3(1.0), texture(uTexA, vec3(ub * 0.23 + 0.11, fl)).rgb / max(mean, vec3(0.02)), 0.35) * (0.90 + 0.20 * q1.b);
    // Sandstone is laid down in beds: thick courses and thin laminae, gently warped, alternately pale and iron-dark,
    // parted by thin shadowed seams. Each bed stands a little proud of the next, so its top catches the sun and its
    // underside holds shade. Desert varnish runs down the steep faces. Without these the rounded masses read as cloud.
    float yb = vP.y + (q1.r - 0.5) * 5.0 + (q2.g - 0.5) * 1.4;
    #define BEDS(y) (texture(uNoise, vec2((y) * 0.037, along * 0.0011 + 0.3)).r * 0.56 + texture(uNoise, vec2((y) * 0.19, along * 0.0043 + 0.7)).g * 0.44)
    float beds = BEDS(yb), steep = 1.0 - smoothstep(0.55, 0.92, abs(Ng.y));
    rockTilt = (BEDS(yb + 0.3) - BEDS(yb - 0.3)) * 1.9 * steep;
    ar.rgb *= mix(vec3(0.56, 0.50, 0.45), vec3(1.14, 1.09, 1.02), smoothstep(0.34, 0.66, beds));
    float seam = abs(fract(yb * 0.43 + q2.b * 0.6) - 0.5) * 2.0;
    ar.rgb *= 1.0 - 0.42 * steep * (1.0 - smoothstep(0.0, 0.16, seam)) * smoothstep(0.3, 0.6, q1.g);
    float varnish = smoothstep(0.50, 0.78, texture(uNoise, vec2(along * 0.027, vP.y * 0.0045 + 0.1)).b * 0.7 + q2.r * 0.3) * steep;
    ar.rgb *= 1.0 - 0.40 * varnish;
    nh.a *= 1.0 - 0.4 * (1.0 - smoothstep(0.30, 0.42, beds));
  }
  vec3 albedo = ar.rgb; float rough = ar.a, height = nh.b, cav = nh.a;
  albedo *= vTint;
  albedo *= (0.84 + 0.32 * jtone) * mix(vec3(1.035, 1.0, 0.95), vec3(0.97, 1.0, 1.045), hash12(jid.yx + 4.1));
  rough = clamp(rough + (jtone - 0.5) * 0.14, 0.05, 1.0);
  albedo *= 1.0 - 0.16 * exp(-jdist * 7.0) * step(0.5, jt);                 // dirt gathers towards the joints
  // ---- weathering in world space: scour streaks down the walls, pale dust thrown up at their foot
  float wallish = step(abs(Ng.y), 0.5), upf = smoothstep(0.6, 0.95, Ng.y);
  float streak = texture(uNoise, vec2(atan(vP.z, vP.x) * rxz * 0.55, vP.y * 0.035)).r;
  // Mineral bands washed down the shaft, with spalling along damp seams.
  if (layer == ${MAT.CAST} || layer == ${MAT.WALL} || layer == ${MAT.BLOCK}) {
    float bands = smoothstep(0.36,0.69,m1.g*0.46 + m2.r*0.28 + streak*0.26);
    float chips = smoothstep(0.44,0.67,m3.g*0.52 + height*0.48) * exp(-max(jdist,0.0)*9.0);
    albedo *= mix(vec3(1.06,1.02,0.94),vec3(0.57,0.51,0.45),bands*wallish);
    albedo *= 1.0-0.26*chips;
    rough = mix(rough,0.94,0.55*bands);
  }
  float leak = wallish * smoothstep(0.50, 0.82, streak * 0.75 + m1.g * 0.45) * (uJoint[layer] > 0.5 ? 1.0 : 0.0);
  albedo *= 1.0 - 0.30 * leak;
  float foot = wallish * (1.0 - smoothstep(0.0, 1.5, vP.y - ${fl(H.Y_FLOOR)})) * (0.35 + 0.9 * m2.b) * step(vP.y, 6.0) * step(0.5, uJoint[layer]);
  albedo = mix(albedo, vec3(0.50, 0.42, 0.30) * (0.8 + 0.4 * m3.g), min(0.55, foot * 0.6));
  albedo *= 1.0 - 0.55 * jm * (1.0 - upf);  rough = mix(rough, 0.95, jm);
  // ---- rotor wash: sheets of loose sand streaming outward over the floor, meandering like a fluid
  float gustS = 0.0, gustR = 0.0;
  if (vRig < 0.5 && !mdl && uGust > 0.004 && upf > 0.5 && vP.y < 4.0) {
    vec2 fp = vP.xz - uFlyerW.xz; float fr = length(fp), fa = atan(fp.y, fp.x) / 6.2831853;
    vec2 wv = texture(uNoise, vec2(fa * 2.0, fr * 0.012 - uTime * 0.021)).rg - 0.5;
    float a1 = texture(uNoise, vec2(fa * 5.0 + wv.x * 0.24, fr * 0.010 - uTime * 0.085 + wv.y * 0.02)).r;
    float a2 = texture(uNoise, vec2(fa * 13.0 + wv.y * 0.34 + 0.3, fr * 0.021 - uTime * 0.150)).g;
    float a3 = texture(uNoise, vec2(fa * 3.0 - wv.x * 0.20 + 0.7, fr * 0.006 - uTime * 0.050)).b;
    float sheet = smoothstep(0.34, 0.62, a1 * 0.6 + a2 * 0.4) * (0.45 + 0.55 * smoothstep(0.3, 0.7, a3));
    gustR = smoothstep(1.0, 7.0, fr) * (1.0 - smoothstep(42.0, 80.0, fr)) * uGust; gustS = sheet * gustR;
    albedo = mix(albedo * (1.0 - 0.22 * gustR), vec3(0.74, 0.63, 0.46) * (0.92 + 0.16 * m3.g), gustS * 0.85); rough = mix(rough, 0.96, gustS);   // scoured darker between the sheets
  }
  // ---- close-up detail: the layer's own relief again at a finer scale
  float near = 1.0 - smoothstep(1.5, 7.0, dist);
  vec4 nd = (mdl || bed) ? vec4(0.5, 0.5, 0.5, 0.72) : texture(uTexN, vec3(uv * 4.3 + 0.17, fl));
#ifdef PASS_REFL
  vec3 N = Ng;
#else
  vec3 nt = vec3((nh.rg * 2.0 - 1.0) * (mdl ? 1.0 : 1.3) * (1.0 - jm), 0.0);
  nt.xy += (nd.rg * 2.0 - 1.0) * 0.55 * near;
  nt.z = sqrt(max(0.0, 1.0 - min(1.0, dot(nt.xy, nt.xy))));
  vec3 N = normalize(TB * nt + jtilt);
#endif
  if (rockTilt != 0.0) N = normalize(N - vec3(0.0, rockTilt, 0.0));
  albedo *= 1.0 + (nd.a - 0.72) * 0.55 * near; cav *= mix(1.0, nd.a, 0.5 * near);
  // ---- blown sand: lies in the joints, in the hollows of the surface, in long tongues downwind, banked at steps and walls
  float sand = 0.0; int wi = -1; float wet = 0.0;
  if(bed){
    // Honed stone. Only fine, nondirectional mineral grain perturbs the normal.
    // Two turned copies at unrelated sizes, summed at full contrast: neither the grain nor the
    // pace-wide mottling can then be found again one tile along.
    vec4 fleck=texture(uNoise,stoneUV*2.91+.2*m3.ba)+texture(uNoise,mat2(.6,.8,-.8,.6)*stoneUV*3.77+.43)-1.;
    fleck=.5+fleck*.7071;
    m3=.5+(m3+texture(uNoise,mat2(.8,-.6,.6,.8)*mp*.47+.19)-1.)*.7071;
    // (A pore term thresholded this value noise; cut that hard it draws little four-armed stars, not pits.)
    float pore=0.;
    albedo*=1.+.05*(m3.g-.5);
    // Long staggered courses, centred on the parked craft. Cut the stone
    // in metres, independently of the scan coordinates and sand deposits.
    vec2 axis=vec2(.88736,.46107), across=vec2(-axis.y,axis.x);
    mat2 frame=mat2(axis,across);
    vec2 local=transpose(frame)*(ground-vec2(-3.2,1.4));
    float row=floor(local.y/7.4+.5);
    float span=12.4+3.6*hash12(vec2(row,9.75));
    float stagger=mod(row,2.)*.5+.23*(hash12(vec2(row,2.73))-hash12(vec2(0.,2.73)));
    vec2 size=vec2(span,7.4);
    vec2 cell=local/size+vec2(stagger,0.)+.5;
    vec2 id=floor(cell), rel=fract(cell)-.5;
    vec2 edge=(.5-abs(rel))*size;
    vec2 footprint=max(vec2(.0005),abs(transpose(frame)*dx)+abs(transpose(frame)*dy));
    float halfGap=.006;
    vec2 aa=footprint*.5;
    vec2 cut=clamp((halfGap+aa-edge)/footprint,0.,1.)-clamp((aa-halfGap-edge)/footprint,0.,1.);
    cut*=1.-smoothstep(vec2(.09),vec2(.55),footprint);
    float joint=max(cut.x,cut.y);
    float gap=min(edge.x,edge.y);
    float stoneTone=hash12(id+5.37)-.5;
    albedo*=1.+.155*stoneTone;
    float edgeFade=1.-smoothstep(.07,.44,edge.x<edge.y?footprint.x:footprint.y);
    albedo*=1.-(riser?.15:.37)*joint;
    // Broad feathered deposits, with light dust caught in sheltered joints.
    vec2 field=ground+1.12*(m1.rg-.5)+.085*(m2.ga-.5);
    vec4 pocket=.5+(textureLod(uNoise,field*.057+vec2(.53,.12),2.4)+textureLod(uNoise,mat2(.6,-.8,.8,.6)*field*.0229+vec2(.17,.61),1.4)-1.)*.7071;

    float back=min(abs(rxz-43.5),min(abs(rxz-45.15),abs(rxz-46.8)));
    float bank=exp(-back*8.)*step(.06,-vP.y);
    float level=rxz<43.5?0.:(rxz<45.15?-.225:(rxz<46.8?-.45:-.675));
    float rise=riser?0.:smoothstep(.005,.084,vP.y-level);
    float settle=edgeFade*exp(-gap*5.)*smoothstep(.43,.78,pocket.a);
    // No broad pockets of sand on the stone: from any height they read as stains, not drifts. Only a trace of
    // dust settles into sheltered joints, and nothing lies on the steps.
    float steps=smoothstep(41.5,43.,rxz)*(1.-smoothstep(47.3,48.8,rxz));
    sand=max(rise*(.52+.29*pocket.r)*(1.-steps),max(.055*settle*(1.-steps),.38*gustS));
    sand*=upf;
    // Sand on the landing area is the photographed sand, scattered so it never tiles, with its own grain and relief.
    // Elsewhere sand is only a trace of dust in the joints or the rotor wash: its mean colour does there.
    vec4 sg=vec4(${v3(MATS[MAT.SAND].albedo)},.97), sgn=vec4(.5,.5,.5,1.);
    if(padLike) stoneScan(ground/${fl(MATS[MAT.SAND].rep)}, dx/${fl(MATS[MAT.SAND].rep)}, dy/${fl(MATS[MAT.SAND].rep)}, ${fl(MAT.SAND)}, sg, sgn);
    vec2 wdir=vec2(.86,.5), wq=vec2(dot(ground,wdir),dot(ground,vec2(-wdir.y,wdir.x)));
    // The drifts' edges break up along the grain instead of following the mesh.
    rise=riser?0.:smoothstep(.0,.07,vP.y-level+.03*(sgn.b-.5)+.02*(pocket.r-.5));
    sand=max(rise*(.82+.18*pocket.r)*(1.-steps),max(.055*settle*(1.-steps),.38*gustS));
    // Drifting sand: thin streamers of loose grains blown across the landing stone, long along the wind and
    // narrow across it, travelling downwind; slower broad gusts make them come and go.
    float wisp=0.;
    if(padLike){
      float s1=texture(uNoise,vec2(wq.x*.035-uTime*.085,wq.y*.38)).r;
      float s2=texture(uNoise,vec2(wq.x*.08-uTime*.19+.3,wq.y*.83+.5)).g;
      float gusts=texture(uNoise,vec2(wq.x*.011-uTime*.021,wq.y*.031+.2)).b;
      wisp=smoothstep(.58,.9,s1*.55+s2*.45+.16*(sgn.b-.5))*smoothstep(.4,.75,gusts)*clamp(.35+.9*sgn.b,0.,1.)*.26*(1.-steps);
    }
    float cover=max(sand,wisp);
    cover*=upf;
    vec3 grains=sg.rgb*vTint*(.92+.10*pocket.r);
    albedo*=1.+near*.06*(fleck.g-.5);
    albedo=mix(albedo,grains,cover);
    rough=mix(.88+.06*(ar.a-.75)+.03*stoneTone,.985,cover);
    sand=cover;
    cav=mix(1.-.23*pore,.99,sand);
    vec2 slope=(fleck.rg-.5)*.036*near*(1.-sand);
    vec3 bump=riser ? tan_*dot(slope,tan_.xz)-vec3(0.,dot(slope,rad.xz),0.) : vec3(slope.x,0.,slope.y);
    vec3 baseN=layer==${MAT.SAND}?normalize(mix(Ng,vec3(0.,1.,0.),.72)):Ng;
    N=normalize(baseN+bump);
    if(sand>.01 && !riser){
      // the grain of the photograph, and wind ripples a hand's breadth apart that creep slowly downwind
      vec2 gn=(sgn.xy-.5)*.9;
      float ph=wq.x*27.+texture(uNoise,wq*vec2(.05,.11)).r*13.-uTime*.32;
      float rp=sin(ph)*(1.-smoothstep(4.,18.,dist))*smoothstep(.25,.8,rise);
      vec3 sN=normalize(baseN+vec3(gn.x,0.,gn.y)+vec3(wdir.x,0.,wdir.y)*rp*.14);
      N=normalize(mix(N,sN,sand));
      albedo*=1.+.05*rp*sand;
    }
    if(padLike && rxz<12.){
      // Footprints stay behind on takeoff. Their compressed centres are
      // darker than the fresh, loose grains thrown up along the edges.
      vec2 pad = mat2(-.46107,-.88736,.88736,-.46107)*(vP.xz-vec2(-3.2,1.4));
      vec2 shoe=vec2(abs(pad.x),pad.y)-(pad.y>0.0?vec2(2.3,2.7):vec2(2.1,-2.5));
      float radius=length(shoe/vec2(.315,.61))+.13*(m3.g-.5);
      float mark=sand*(1.0-smoothstep(.74,1.12,radius));
      albedo *= 1.0-.29*mark+.065*sand*exp(-pow(abs(radius-1.2)*3.0,2.0));
      N=normalize(mix(N,Ng,.68*mark));
    }
  } else if (Ng.y > 0.55) {
    vec2 wd = vec2(0.86, 0.5), q = vec2(dot(vP.xz, wd), dot(vP.xz, vec2(-wd.y, wd.x)));
    float tongues = texture(uNoise, q * vec2(0.013, 0.085) + 0.3).r * 0.6 + texture(uNoise, q * vec2(0.05, 0.31)).g * 0.4;
    float lvl = tongues * 0.62 + m1.r * 0.30 + m2.g * 0.22 + m3.b * 0.10 - height * 0.22;
    lvl += 0.16 * smoothstep(${fl(H.R_HALL - 9)}, ${fl(H.R_HALL - 1)}, rxz) + 0.14 * (1.0 - smoothstep(0.0, 3.5, abs(rxz - ${fl(H.STEPS[2][0] + 1.5)}))) + 0.05 * (1.0 - smoothstep(20.0, 30.0, rxz));
    lvl += smoothstep(${fl(H.Y_LIP)}, ${fl(H.Y_LIP + 1)}, vP.y) * 0.25;
    bool floorish = layer == ${MAT.FLOOR} || layer == ${MAT.PAD} || layer == ${MAT.CAST} || layer == ${MAT.BLOCK};
    lvl += 0.22 * (1.0 - smoothstep(0.0, 7.0, abs(rxz - ${fl(H.STEPS[0][0] + 2.0)})));                                   // sand carried off the disc lies thick round its edge
    sand = floorish ? smoothstep(0.44, 0.86, lvl + jm * 0.30) * 0.94 : (layer == ${MAT.SAND} ? 0.0 : smoothstep(0.55, 0.9, lvl + 0.1) * 0.55 * upf);
    vec4 sa = vec4(${v3(MATS[MAT.SAND].albedo)}, 0.97), sn = vec4(0.5, 0.5, 0.5, 1.0);
    if (sand > 0.001) stoneScan(vP.xz / ${fl(MATS[MAT.SAND].rep)}, dx / ${fl(MATS[MAT.SAND].rep)}, dy / ${fl(MATS[MAT.SAND].rep)}, ${fl(MAT.SAND)}, sa, sn);
    albedo = mix(albedo, sa.rgb * (0.86 + 0.28 * m2.r), sand); rough = mix(rough, 0.985, sand); cav = mix(cav, 1.0, sand * 0.8);
    N = normalize(mix(N, Ng + (sn.xyz * 2.0 - 1.0).xzy * vec3(0.25, 0.0, 0.25), sand * 0.85));
    if (layer == ${MAT.SAND} && !padLike) {   // wind ripples on the drifts
      float rp = sin(q.x * 38.0 + texture(uNoise, q * 0.09).r * 14.0) * (1.0 - smoothstep(3.0, 16.0, dist));
      N = normalize(N + vec3(wd.x, 0.0, wd.y) * rp * 0.10); albedo *= 1.0 + 0.05 * rp;
    }
  }
  N = normalize(mix(N, Ng, max(gustS, gustR * 0.6) * 0.75));   // moving sand hides the grain under it
  // Recessed joints trap oxide. Exposed bevels polish with wear.
  if (vRig > 8.5 && (layer == ${MAT.HULL} || layer == ${MAT.MACH})) {
    float wear = smoothstep(0.055,0.31,length(fwidth(Ng))) * (1.0-smoothstep(9.0,26.0,dist));
    float stain = smoothstep(0.35,0.68,m2.g*0.6 + m3.b*0.4);
    albedo *= mix(vec3(0.62,0.68,0.73),vec3(0.95,0.85,0.69),stain) * (0.72+0.28*cav);
    albedo = mix(albedo,vec3(0.48,0.44,0.36),wear*0.48);
    rough = clamp(rough*0.74 + 0.13*stain - 0.21*wear,0.27,0.9);
  }
  if(vRig>8.5 && layer==${MAT.MACH} && vTint.r>1.75){
    albedo=mix(vec3(.43,.39,.32),vec3(.64,.61,.56),m2.g);
    rough=.18+.14*m3.r;
    N=normalize(mix(Ng,N,.22));
  }
  float NdV = max(dot(N, V), 1e-3);
  float metal = mdl ? mMetal : uMetal[layer];
  metal *= 1.0 - sand;
  vec3 F0 = mix(vec3(0.04), albedo, metal), diffC = albedo * (1.0 - metal);
  float ao = 1.0;
#ifdef PASS_MAIN
  ao = texture(uAO, gl_FragCoord.xy / uRes).r;
#endif
  // Tight ambient contact under the four sand shoes, evaluated in the
  // parked frame. It releases individually as each leg leaves the ground.
  if (padLike && rxz < 14.0) {
    vec3 rel = (uBodyI * vec4(vP,1.0)).xyz - vec3(-3.2,0.0,1.4);
    vec2 local = mat2(-0.46107,-0.88736,0.88736,-0.46107) * rel.xz;
    local.x = abs(local.x);
    vec2 foot = local - (local.y > 0.0 ? vec2(2.3,2.7) : vec2(2.1,-2.5));
    float proximity = exp(-abs(rel.y)*4.8);
    ao *= 1.0-0.76*proximity*exp(-dot(foot*vec2(5.0,2.4),foot));
  }
  float aoc = ao * mix(1.0, cav, 0.8);
  if(vRig>8.5)aoc*=vWet; // vertex visibility on rigid aircraft geometry
  // ---- direct sun
  float noise = ign(gl_FragCoord.xy), NdL = dot(N, uSunDir), sh = 0.0;
  if (NdL > 0.0 && dot(Ng, uSunDir) > -0.08) {
    sh = sunShadow(vP, Ng, noise);
#ifdef PASS_MAIN
    if (sh > 0.01) sh *= contactShadow(vP + Ng * 0.004, noise, dist);
#endif
  }
  vec3 sunL = uSunE * sh * mix(1.0, cav, 0.5) * pshadow;
  vec3 col = (diffC / PI + specGGX(N, V, uSunDir, rough, F0)) * sunL * max(NdL, 0.0);
  // ---- baked indirect (multi-bounce GI), tilted by the dominant direction so relief reads in the shade
  vec3 bIrr, bLd; baked(bIrr, bLd);
  // The landing has separate baked charts for each tread, the floor and
  // the vertical faces. Use one continuous bounce field across those joins.
  // The loose stones were baked into the floor's light and then cleared (renderer.js clearFloorRocks): each left a
  // small dark spot. The brightest of a few nearby light-map texels drops spots that small but keeps broad shade.
  if (bed && vLM.x >= 0.0) {
    vec2 t = 2.0 / vec2(textureSize(uLM, 0)); vec3 m = bIrr;
    m = max(m, texture(uLM, vLM + vec2(t.x, 0.)).rgb); m = max(m, texture(uLM, vLM - vec2(t.x, 0.)).rgb);
    m = max(m, texture(uLM, vLM + vec2(0., t.y)).rgb); m = max(m, texture(uLM, vLM - vec2(0., t.y)).rgb);
    bIrr = min(m, bIrr * 1.8 + 1e-3);
  }
  if (bed && rxz>31. && rxz<61.) {
    vec3 pos=vec3(vP.x,1.4,vP.z);
    vec3 bounce=textureLod(uProbeVol,(pos-uVolMin)/(uVolMax-uVolMin),0.).rgb;
    float weight=smoothstep(31.,38.,rxz)*(1.-smoothstep(54.,61.,rxz));   // also covers where the removed step drifts were baked
    bIrr=mix(bIrr,bounce,.86*weight);
  }
  if (vRig > 0.5) {
    float outside = smoothstep(20.0, 45.0, vP.y);
    vec3 fill = mix(vec3(0.38, 0.27, 0.17), vec3(0.80, 0.72, 0.61), Ng.y * 0.5 + 0.5);
    bIrr = mix(bIrr, fill, outside * 0.78);
    bLd = mix(mat3(uBody) * bLd, vec3(0.0, 0.18, 0.0), outside);
  }
  float dk = max(0.15, 1.0 + 2.4 * dot(N - Ng, bLd));
  vec3 irr = mix(vec3(0.018, 0.032, 0.058), bIrr * dk, uBounce);
  col += diffC * irr * aoc;
#ifndef PASS_PROBE
  // ---- indirect specular
  vec3 R = reflect(-V, N);
  float k = clamp(sqrt(lum(bIrr) / uProbeLum), 0.25, 1.8);
  vec3 env = probeSpec(vP, R, rough) * k * mix(0.25, 1.0, uBounce);
  col += env * envBRDF(F0, rough, NdV) * min(1.0, aoc + 0.15);
  // ---- flashlight
  if (uFlash.x > 0.0) { vec3 Lf; vec3 f = flashLight(vP, Lf); float nl = max(dot(N, Lf), 0.0); col += (diffC / PI + specGGX(N, V, Lf, rough, F0)) * f * nl; }
#endif
  if (int(vMat + 0.5) == ${MAT.GLOW} && vTint.r > 1.93) col = vec3(1.0, vTint.g * 0.5, vTint.b * 0.5) * 1.6 * (0.55 + 0.45 * abs(normalize(vN).y * 0.5 + 0.5));   // a glowing surface (see GLOW_E)
  // Retain detail in the sunlit rock above the opening.
  if(layer==${MAT.ROCK} && vP.y>${fl(H.Y_TOP)}){
    float peak=lum(col);
    col*=inversesqrt(1.+.10*peak*peak);
  }
  // A local highlight shoulder preserves sand colour while the camera is in shade.
  if(bed){
    float energy=lum(col);
    col*=inversesqrt(1.+.46*energy*energy);
  }
  // Integrate exterior haze along the sightline. Keep nearby surfaces clear
  // as the aircraft and camera cross the roof at slightly different times.
  float outsidePath = (smoothstep(20.0,58.0,cameraPosition.y)
    + 4.0*smoothstep(20.0,58.0,0.5*(cameraPosition.y+vP.y))
    + smoothstep(20.0,58.0,vP.y))/6.0;
  float depthAir=max(0.0,dist-9.0)*smoothstep(9.0,52.0,dist);
  col=mix(col,vec3(1.9,1.62,1.22),outsidePath*(1.0-exp(-depthAir*.0062))*.62);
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
  // Lock large-scale weathering to the aircraft as it translates and banks.
  vec3 materialP = vP, materialN = Ng;
  if (vRig > 0.5) {
    materialP = (uBodyI * vec4(vP, 1.0)).xyz;
    materialN = mat3(uBodyI) * Ng;
  }
  vec2 mp = abs(materialN.y) > 0.5 ? materialP.xz : (abs(materialN.x) > 0.5 ? materialP.zy : materialP.xy);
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

// Exterior mirror laminate. The reflection and the depth belong to the near pane.
export const glassFrag = /* glsl */`
${COMMON}${VARY}${LIGHTFN}
${glazing}
void main(){
#ifdef PASS_REFL
  if(vP.y<uClipY)discard;
#endif
  gRig=vRig;
  vec3 V=normalize(cameraPosition-vP), N=normalize(vN);
  if(dot(N,V)<0.)N=-N;
  vec3 parked=(uBodyI*vec4(vP,1.)).xyz;
  vec4 wear=weatherPane(parked,vUv.x,N);
  // A slight crown in the broad cheek laminate rolls highlights across it.
  vec3 vertical=mat3(uBody)*vec3(0.,1.,0.);
  float cheek=step(1.15,vTint.r)*smoothstep(.8,1.5,length(parked.xz-vec2(-3.2,1.4)));
  float along=dot(parked.xz-vec2(-3.2,1.4),vec2(-.88736,-.46107));
  cheek*=1.-smoothstep(5.29,5.52,along);
  N=normalize(N+vertical*cheek*(.064*(parked.y-1.96)+.016*(along-3.6)));
  float nv=sat(dot(N,V));
  float facing=smoothstep(.7,.92,dot(mat3(uBodyI)*N,vec3(-.88736,0.,-.46107)));
  vec3 R=reflect(-V,N);
  float roof=${fl(H.Y_TOP)}, lip=${fl(H.Y_LIP)};
  vec2 slope=R.xz/max(R.y,0.001);
  float rim=max(length(vP.xz+slope*max(roof-vP.y,0.0))-40.9,
                length(vP.xz+slope*max(lip-vP.y,0.0))-39.0);
  float visible=1.0-smoothstep(-0.65,0.65,rim);
  visible=mix(visible,1.0,smoothstep(roof-1.0,roof+2.0,vP.y))*smoothstep(0.0,0.04,R.y);
  // Project onto the pad before looking up the hall cube. The zone bounds
  // extend below the pad, which otherwise moves the sunlight across the glass.
  float below=1.-smoothstep(-.055,-.008,R.y);
  float rayLength=max(0.,vP.y)/max(.001,-R.y);
  vec3 pad=vP+rayLength*R;
  float inPad=below*(1.-smoothstep(40.,44.,length(pad.xz)));
  float indoors=1.-smoothstep(19.,38.,vP.y);
  float blur=.012+.048*wear.y+.012*wear.w;
  vec3 room=probeSpec(vP,R,blur);
  vec3 floorColor=textureLod(uProbe,pad-uProbePos,sqrt(blur)*5.).rgb;
  vec2 solar=uSunDir.xz/max(.1,uSunDir.y);
  float pool=1.-smoothstep(-.64,.64,max(length(pad.xz+solar*roof)-40.95,
                                        length(pad.xz+solar*lip)-39.));
  vec3 litSand=vec3(.076,.088,.104)*uSunE*uSunDir.y;
  // The nose faces the pad. Modulate the reflected light by the actual
  // shadow at the ray hit and preserve the stone detail from the cube.
  float light=pool*shadow1(vec3(pad.x,.035,pad.z));
  vec3 stone=vec3(.072,.055,.043)+litSand*light;
  floorColor=mix(min(floorColor,vec3(2.2)),stone,.44+.20*(1.-light));
  room=mix(room,floorColor,inPad*indoors);
  vec3 sky=mix(vec3(1.68,1.48,1.20),vec3(.45,.67,.92),sqrt(max(R.y,0.0)));
  sky*=.68+.11*uSunE.g;
  // Keep the captured hangar and a broad diffuse sky/sand gradient.
  // No projected structural lines or bright stripes over the reflection.
  float low=1.-smoothstep(.0,.32,abs(R.y+.05));
  vec3 bounce=mix(vec3(.105,.15,.215)*(.55+.45*N.y),
                  vec3(.029,.031,.035)*uSunE,low*.72);
  vec3 reflected=mix(room+bounce,sky,visible);
  // Smoked laminate transmits the most at normal incidence. The three
  // nose panes have different inclinations and catch different floor angles.
  float fresnel=pow(1.-nv,3.);
  float incidence=smoothstep(.16,.85,-R.y);
  float base=mix(.59,.48-.20*incidence,facing);
  float F=mix(base,.985,fresnel);
  float transmission=mix(.19,.265,facing)*nv*nv*(1.-wear.x)*(1.-.68*sat(wear.y));
  float sun=max(dot(N,uSunDir),0.)*sunShadow(vP,N,.5);
  float glancing=max(dot(R,uSunDir),0.);
  float rough=.082+.055*wear.w+.105*wear.y;
  vec3 glint=min(vec3(22.),specGGX(N,V,uSunDir,rough,vec3(.135))*uSunE*sun);
  glint+=uSunE*sun*(.17*pow(glancing,33.)+.035*pow(glancing,7.));
  vec3 laminate=mix(vec3(.97,.83,.68),vec3(.94,.97,1.),smoothstep(-.16,.33,R.y));
  laminate*=mix(vec3(1.),vec3(.78,.91,.99),facing);
  vec3 radiance=reflected*laminate*F*(.91+.18*wear.w)+glint;
  radiance+=vec3(.014,.011,.009)+vec3(.55,.36,.20)*(.28+sun*uSunE/PI)*
    (.19*wear.y+wear.z*(.42+3.*pow(glancing,9.)));
  outColor=vec4(mix(radiance,vec3(.045,.039,.031)*(.6+.8*wear.y),wear.x),1.-transmission);   // sealant bead: dusty dark grey, not a black line
}
`;

// depth + view normal prepass; also used (DEPTH_ONLY) for the shadow map
export const preVert = /* glsl */`
in vec3 position; in vec4 aNrm; in vec2 uv; in vec4 aMT; in float aRig;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; out vec3 vN; out vec2 vUv; out float vBladeFade;
${WINGFN}
void main(){ vec3 P = position, RN = aNrm.xyz;
  vBladeFade = 0.0; if (aRig > 0.5 && aRig < 8.5) { int bi = int(aRig + 0.5) - 1; vBladeFade = smoothstep(1.3, 2.1, dot(position.xz - uWingH[bi].xz, uWingA[bi].xy)) * smoothstep(0.25, 0.62, uHover.w); }   // at speed the blade itself cannot be seen, only its blur
#ifndef SHADOW
${WIND}
#endif
${RIGV}
  vN = mat3(viewMatrix) * RN; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
#ifdef SHADOW
  if ((aRig > 0.5 && aRig < 8.5) || (aRig > 8.5 && uBodyCast < 0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // the wings' shadow is wingSun()
#endif
}
`;
export const preFrag = /* glsl */`
precision highp float; in vec3 vN; in vec2 vUv; in float vBladeFade; layout(location = 0) out vec4 outColor;
#ifdef CUTOUT
precision highp sampler2DArray; uniform sampler2D uCutout; uniform sampler2DArray uModelA; uniform vec4 uModelRect[${NMODEL}];
#endif
void main(){
  if (vBladeFade > 0.5) discard;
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
    float dens = uDensity * mix(amb4.a,0.44,smoothstep(14.0,64.0,p.y)) * (0.55 + 0.85 * smoothstep(0.26, 0.74, dn)) * (1.0 + 0.85 * exp(-max(p.y, 0.0) * 0.42)) * exp(-max(p.y - 40.0, 0.0) * 0.03);
    vec3 s = (uShadowM * vec4(p, 1.0)).xyz;
    float sh = (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) ? 1.0 : texture(uShadow, vec3(s.xy, s.z - 0.05 / uShadowP.z));
    vec3 S = uSunE * sh * ph * vec3(1.16, 0.96, 0.69) + amb4.rgb * vec3(0.18, 0.215, 0.27);
    if (uFlash.x > 0.0) { vec3 Lf = uFlashPos - p; float d2 = dot(Lf, Lf); Lf *= inversesqrt(d2); float c = dot(-Lf, uFlashDir); S += uFlash.x * vec3(1.0, 0.93, 0.8) * smoothstep(uFlash.y, uFlash.z, c) / (d2 + 2.5) * hg(dot(rd, -Lf), 0.6) * 0.2; }
    float segment = exp(-dens * ds); Lacc += T * S * (1.0 - segment); T *= segment;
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
precision highp float; in vec2 vUv; uniform highp sampler2D uCur; uniform highp sampler2D uHist; uniform highp sampler2D uDepth; uniform mat4 uReproj; uniform vec2 uTexel; uniform float uBlend;
layout(location = 0) out vec4 outColor;
vec3 tm(vec3 c){ return c / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
vec3 itm(vec3 c){ return c / max(1.0 - dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-3); }
void main(){
  vec3 c = tm(texture(uCur, vUv).rgb);
  // closest depth in a cross: keeps thin foreground edges attached to their own history
  float centerDepth=texture(uDepth,vUv).r; float d = centerDepth; vec2 best = vec2(0.0);
  for (int i = 0; i < 4; i++) { vec2 o = (i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0)) * uTexel; float di = texture(uDepth, vUv + o).r; if (di < d) { d = di; best = o; } }
  vec4 p = uReproj * vec4((vUv + best) * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec2 old = p.xy / p.w * 0.5 + 0.5 - best;
  vec3 mn = c, mx = c, m1 = c, m2 = c * c;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue; vec3 s = tm(texture(uCur, vUv + vec2(float(i), float(j)) * uTexel).rgb); mn = min(mn, s); mx = max(mx, s); m1 += s; m2 += s * s; }
  m1 /= 9.0; vec3 sd = sqrt(max(m2 / 9.0 - m1 * m1, 0.0));
  mn = max(mn, m1 - sd * 1.35); mx = min(mx, m1 + sd * 1.35);
  float w = uBlend;
  if (p.w <= 0.0 || old.x < 0.0 || old.y < 0.0 || old.x > 1.0 || old.y > 1.0) w = 0.0;
  // Store inverse depth in the existing history alpha. Reject history from
  // another surface when a wing, frame or leg uncovers the background.
  vec4 history=texture(uHist,old);
  vec4 centerClip=uReproj*vec4(vUv*2.-1.,centerDepth*2.-1.,1.);
  float expected=max(0.,.5-.5*centerClip.z/max(centerClip.w,1.e-6));
  float mismatch=abs(history.a-expected)/max(max(history.a,expected),.00005);
  float motion=length((old-vUv)/uTexel);
  vec3 raw=tm(history.rgb);
  float delta=abs(dot(raw-c,vec3(.2126,.7152,.0722)));
  float reject=max(smoothstep(.08,.38,mismatch),smoothstep(.07,.38,delta)*smoothstep(.25,2.,motion));
  w*=1.-.90*reject;
  vec3 h = clamp(raw, mn, mx);
  w *= 1.0 - smoothstep(1., 24., motion) * .44;
  outColor = vec4(itm(mix(c, h, w)),1.-centerDepth);
}
`;

export const bloomDownFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst; uniform float uEx; uniform float uAdapt; uniform sampler2D uExpo; layout(location = 0) out vec4 outColor;
// rgb: only what is bright after exposure (sunlit patches, sky, glints) so the shade stays clean. a: plain luminance for the light meter.
float adaptGain(float L, float k){ L = clamp(L, .012, 4.0); return pow(max(.05 / L, 1.), .12) / pow(L, k); }
vec4 s(vec2 o){
  vec4 c = texture(uTex, vUv + o * uTexel);
  if (uFirst > 0.5) {
    c.rgb = min(c.rgb, vec3(300.0)); c.a = min(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)), 40.0);
    float y = max(max(c.r, c.g), c.b) * uEx * adaptGain(texture(uExpo, vec2(0.5)).r, uAdapt);
    c.rgb *= smoothstep(0.2, 1.05, y) * min(1.0, 12.0 / max(1e-4, y));   // a lower knee and a higher cap: sunlit stone and glints bloom more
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
    v = max(exp(s / w), pow(pk / 48.0, 0.25) * 0.105);
  } else if (uSunUV.z > 0.5) {
    for (int i = 0; i < 32; i++) { float r = sqrt((float(i) + 0.5) / 32.0) * 0.011, a = float(i) * 2.39996323; vec2 u = uSunUV.xy + r * vec2(cos(a) / uAspect, sin(a)); if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0 && texture(uDepth, u).r >= 0.9999999) v += 1.0 / 32.0; }
  }
  outColor = vec4(v, v, v, uRate);
}
`;

export const finalFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform vec2 uBlur; uniform sampler2D uHDR; uniform sampler2D uBloom; uniform sampler2D uExpo; uniform sampler2D uFlare; uniform sampler2D uNoise; uniform vec2 uRes; uniform vec3 uSunUV;
uniform float uEV, uLens, uSharp, uTime, uHalo, uFade, uKey, uAdapt, uHDRout, uFlareAmt, uShadowLift;
layout(location = 0) out vec4 outColor;
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float rnd(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 x){   // filmic shoulder with a small toe; on an HDR display the shoulder carries on above paper white
  x = max(vec3(0.0), x - 0.002);
  vec3 m = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14);
  // A single luminance shoulder keeps bright amber reflections from
  // changing hue. Midtones are identical on the two presentation paths.
  float excess = max(lum(x)-1.0,0.);
  float boost = 1.36 * (1. - exp(-.25*excess));
  return min(m * (1. + uHDRout * boost), vec3(1. + 1.45*uHDRout));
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
float adaptGain(float L, float k){ L = clamp(L, .012, 4.0); return pow(max(.05 / L, 1.), .12) / pow(L, k); }
void main(){
  vec2 p = vUv * 2.0 - 1.0; float asp = uRes.x / uRes.y; vec2 as = vec2(asp, 1.0);
  float r2 = dot(p * as, p * as) / dot(as, as);
  float bend = 1.0 + uLens * 0.028 * (r2 + 0.31 * r2 * r2 - 0.968);     // slight barrel distortion, centre stays sharp
  vec2 st = 0.5 + 0.5 * p * bend;
  vec2 px = 1.0 / vec2(textureSize(uHDR, 0));
  vec3 c = texture(uHDR, st).rgb;
  vec3 lft=texture(uHDR,st-vec2(px.x,0.)).rgb, rgt=texture(uHDR,st+vec2(px.x,0.)).rgb;
  vec3 top=texture(uHDR,st+vec2(0.,px.y)).rgb, bot=texture(uHDR,st-vec2(0.,px.y)).rgb;
  vec3 around=.25*(lft+rgt+top+bot);
  vec3 lo=min(c,min(min(lft,rgt),min(top,bot)));
  vec3 hi=max(c,max(max(lft,rgt),max(top,bot)));
  float contrast=lum(hi-lo)/(.035+lum(hi));
  float silhouette=smoothstep(.34,.8,contrast);
  if (dot(uBlur,uBlur)>1e-9) {
    // Symmetric shutter taps avoid random bright flecks on moving edges.
    vec3 smearColor=vec3(0.);
    for(int i=0;i<4;i++)smearColor+=texture(uHDR,st+uBlur*((float(i)+.5)/4.-.5)).rgb;
    c=mix(c,smearColor*.25,1.-.8*silhouette);
  }else{
    // Sharpen low-contrast detail only, with no overshoot or channel separation.
    c=clamp(c+(c-around)*uSharp*(1.-silhouette),lo,hi);
    vec2 tangent=vec2(lum(bot-top),lum(rgt-lft));
    tangent*=px*.64/max(length(tangent),.0001);
    vec3 line=.5*(texture(uHDR,st+tangent).rgb+texture(uHDR,st-tangent).rgb);
    c=mix(c,clamp(line,lo,hi),.41*silhouette);
  }
  vec4 smear = texture(uNoise, st * as * 0.48);
  // Let only the hottest light bleed a little farther into the red layer.
  vec3 glow = texture(uBloom, st).rgb;
  float halo = smoothstep(0.35, 3.0, lum(glow));
  c += glow * mix(vec3(1.0), vec3(1.16, 0.93, 0.79), halo)
       * (0.9 + 0.16 * smear.a + 0.13 * (smear.g - 0.5)) * uHalo;
  vec4 reading = texture(uExpo, vec2(0.5));
  float ex = exp2(uEV) * uKey * adaptGain(reading.r, uAdapt);
  c += sunFlare(st, texture(uFlare, vec2(0.5)).r, asp) * mix(0.5, 1.3, uLens) / ex * uFlareAmt;
  c *= ex;
  c *= mix(1.0 - 0.16 * r2, 1.0 - 0.26 * r2 - 0.29 * r2 * r2, uLens);
  float l = lum(c);
  // Separate skylight in the shade from warm direct light. Compress the
  // brightest colours towards neutral before the shoulder, preserving HDR.
  float shade = 1.0 - smoothstep(0.026, 0.24, l);
  float hot = smoothstep(0.65, 4.0, l);
  vec3 balance = mix(vec3(1.055, 1.0, 0.89), vec3(0.83, 0.995, 1.19), shade);
  c = mix(vec3(l), c, 0.78 - 0.24 * hot) * balance;
  c *= 1. + (uShadowLift - .095)*shade;
  c = film(max(c, vec3(0.0)));
  c += vec3(.00023,.00035,.00046);
  c = mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  float noise = rnd(gl_FragCoord.xy + fract(uTime) * 61.0) - rnd(gl_FragCoord.yx - fract(uTime) * 37.0 + 14.0);
  c += noise * 0.007 * (1.0 - 0.71 * min(1.0, lum(c))) * mix(0.35, 1.0, uLens);
  // soft fall-off at the edge of the image circle and the rounded housing of a small body camera
  vec2 dq = abs(p * as) - as + 0.158 * min(1.0, asp);
  float edge = min(min(st.x, st.y), min(1.0 - st.x, 1.0 - st.y));
  float corner = length(max(dq, vec2(0.0))) - 0.158 * min(1.0, asp);
  float bound = (1.0 - smoothstep(-0.032, 0.003, corner)) * smoothstep(-0.003, 0.009, edge);
  c *= mix(1.0, (0.97 + 0.03 * bound) * bound, 0.0 * uLens);
  c /= mix(1.,1.5,uHDRout); // extended sRGB transport, paired with hdr.js
  outColor = vec4(c * uFade, 1.0);
}
`;

// dust in the air: tens of thousands of motes kept in a box round the camera, each lit by the sun where the shadow map lets it through
export const moteVert = /* glsl */`
precision highp float; precision highp sampler2DShadow;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uTime, uRotor; uniform vec2 uRes; uniform vec3 uSunDir, uSunE;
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
  vCol = (uSunE * sh * ph * 0.020 + vec3(0.0016, 0.0014, 0.0011)) * fade * tw * min(1.0, px * px) * vec3(1.0, 0.92, 0.78) * (1.0 - uRotor);
  vCol *= 1.0-smoothstep(16.0,56.0,w.y);
  if (w.y < ${fl(H.Y_FLOOR - 0.05)} || d < 0.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;
export const moteFrag = /* glsl */`
precision highp float; in vec3 vCol; layout(location = 0) out vec4 outColor;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q)); outColor = vec4(vCol * a * a, 1.0); }
`;

// ---- rotor wash: sand torn off the disc by the beating wings. Most of it is drawn in under the wings and thrown up in a
// turning column that climbs out through the opening; the rest is blasted flat across the disc as a rolling skirt.
export const plumeVert = /* glsl */`
precision highp float; precision highp sampler2DShadow;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uTime, uRotor; uniform vec2 uRes; uniform vec3 uSunDir, uSunE, uFlyer; uniform mat4 uBody;
uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowP; uniform vec3 uWingH[8]; uniform vec3 uWingA[8];
out vec4 vCol; out float vSeed;
void main(){
  vec3 sd = position; float k = fract(sd.x * 91.7 + sd.z * 37.3), skirt = step(0.42, k), grit = 0.0;   // no loose grains: at any distance they read as speckle, not sand
  float YT = ${fl(H.Y_TOP)};
  // one plume from under each wing: a column of big soft puffs that climbs, widens and leans out along the blade
  float j = floor(sd.x * 8.0), jh = fract(sin(j * 12.9898) * 43758.5453);
  // the low cloud: twenty-six mounds, each a burst of puffs that share one birth and roll outward together
  float c = floor(fract(sd.x * 8.0) * 26.0), ch = fract(sin(c * 78.233) * 43758.5453), ch2 = fract(ch * 57.31);
  float life = mix(15.0 + 9.0 * sd.z, 11.0 + 9.0 * ch2, skirt), t = fract(uTime / life + mix(fract(sd.x * 8.0) * 5.31 + sd.y * 3.17, ch * 7.0 + 0.05 * sd.y, skirt)), age = t * life;
  float top = 4.0 + 16.0 * sd.y * sd.y * (0.6 + 0.4 * jh);
  float y = top * (1.0 - exp(-2.6 * t)) / 0.926 + 0.4;
  float r = 6.0 + 4.0 * jh + (9.0 + 9.0 * jh) * pow(t, 0.6);
  vec3 h3 = fract(sd.zxy * vec3(151.7, 93.1, 117.3) + sd.yzx * 71.9) - 0.5;
  float spread = 2.5 + (20.0 + 12.0 * jh) * pow(t, 0.7);
  h3 = normalize(h3 + 1e-4) * pow(fract(sd.z * 71.3 + sd.x * 13.7), 0.45) * 0.6;
  vec3 off = h3 * spread * vec3(1.0, 0.7, 1.0);
  // the skirt: a rolling sheet thrown flat across the disc and out over the steps
  float rs = 5.0 + ${fl(H.R_PAD * 1.15)} * (0.45 + 0.55 * ch2) * (1.0 - exp(-age * 0.22)), mr = 2.5 + (9.0 + 8.0 * ch) * pow(t, 0.6);
  float ys = 0.24 + mr * 0.12 + 2.4 * ch * t * t;
  y = mix(y, ys, skirt); off = mix(off, h3 / 0.6 * mr * vec3(1.0, 0.19, 1.0), skirt);
  // every puff starts under a blade: the wing it belongs to, where along the span, and which side the stroke throws it
  int wi = int(mod(mix(j, c, skirt) + 0.5, 8.0));
  vec2 WH = (uBody * vec4(uWingH[wi],1.0)).xz;
  vec2 WA = normalize((mat3(uBody) * vec3(uWingA[wi].x,0.0,uWingA[wi].y)).xz); float WL = uWingA[wi].z;
  vec2 perp = vec2(-WA.y, WA.x) * (fract(ch * 13.7 + jh * 3.1 + sd.y * skirt * 0.0) > 0.5 ? 1.0 : -1.0);
  vec2 oc = WH + WA * (WL * (0.45 + 0.4 * jh) + (r - 6.0) * 0.8) + perp * (sd.z - 0.5) * 3.0;
  vec2 os = WH + WA * WL * (0.2 + 0.8 * fract(ch2 * 7.3)) + (perp * 0.8 + WA * 0.6) * (rs - 5.0) * 0.75;
  vec2 o = mix(oc, os, skirt);
  vec3 w = vec3(o.x, y, o.y) + off;
  w += (0.8 + 3.0 * t) * sin(vec3(0.5, 0.4, 0.6) * age + sd.yzx * 31.0) + 0.5 * sin(vec3(1.7, 1.3, 1.9) * age + sd.zxy * 57.0);
  // keep inside the opening on the way through the roof, then the wind above takes it
  float lim = mix(400.0, ${fl(H.R_OC * 0.84)}, smoothstep(YT * 0.35, YT * 0.8, w.y)) + max(w.y - YT - 4.0, 0.0) * 0.5, l = length(w.xz);
  if (l > lim) w.xz *= lim / l;
  w.x += max(w.y - YT, 0.0) * 0.32; w.z -= max(w.y - YT, 0.0) * 0.12;
  // Downwash rolls out along the pad, lifts, then shears downwind.
  float curl = age * 1.36 + jh * 6.28;
  w.xz += WA * cos(curl) * (0.6 + t) + vec2(0.58,0.23) * age;
  w.y = max(0.08, w.y + sin(curl) * (0.25 + t));

  vec4 v = viewMatrix * vec4(w, 1.0); float d = -v.z;
  gl_Position = projectionMatrix * v;
  // sunlight taken over the whole puff and its neighbours, not at one point, so a cloud crossing the edge of the beam dims gradually
  float sh = 0.0, rr = 6.0 + 9.0 * t;
  for (int i = 0; i < 9; i++) {
    float fi = float(i), ra = rr * sqrt(fi / 8.0), an = fi * 2.39996;
    vec3 s = (uShadowM * vec4(w + vec3(cos(an) * ra, sin(fi * 1.7) * ra * 0.4, sin(an) * ra), 1.0)).xyz;
    sh += (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) ? 1.0 : texture(uShadow, vec3(s.xy, s.z - 0.05 / uShadowP.z));
  }
  sh /= 9.0; sh = mix(sh, 1.0, smoothstep(YT - 3.0, YT + 6.0, w.y)); sh = sh * sh * (3.0 - 2.0 * sh);
  float mu = max(dot(normalize(w - uCam), uSunDir), 0.0), ph = 0.55 + 1.5 * pow(mu, 4.0) + 0.3 * pow(1.0 - mu, 3.0);
  float sz = mix((2.0 + 2.6 * k) * (0.6 + 3.0 * pow(t, 0.7)), 0.10 + 0.25 * k, grit) * mix(1.0, 0.85, skirt * (1.0 - grit));
  float px = sz * uRes.y * 0.5 / max(d, 0.5) * projectionMatrix[1][1];
  gl_PointSize = clamp(px, 1.5, 300.0);
  float fade = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.55, 1.0, t)) * smoothstep(3.0, 14.0, d) * min(1.0, 300.0 / max(px, 1.0));
  // lit like a cloud of sand: the sunward side of each plume bright, its far side and core in its own shade
  float self = 0.50 + 0.50 * smoothstep(-0.5, 0.45, dot(normalize(h3 + 1e-4), uSunDir)) * (0.7 + 0.3 * fract(k * 53.0));
  vec3 rad = uSunE * (sh * ph * self * 0.17 + 0.016) * vec3(1.0, 0.92, 0.78);
  float al = mix(0.067, 0.5, grit) * mix(0.42 - 0.2 * smoothstep(YT * 0.5, YT + 40.0, w.y), 0.62, skirt) * fade * uRotor * uRotor;
  al *= mix(0.5, 1.0, sh);                                                     // out of the sun it is only a thin veil
  // The rotor clears a shallow patch at the pad. Let it close as lift builds
  // instead of dragging a spherical hole up through the dust column.
  vec3 hub=(uBody*vec4(uFlyer,1.0)).xyz;
  vec2 delta=w.xz-hub.xz;
  float clearCore=exp(-dot(delta,delta)*.016)*exp(-w.y*.18);
  al *= 1.0-.82*clearCore*(1.0-smoothstep(0.0,17.0,hub.y));
  vCol = vec4(rad, al);
  vSeed = k * 40.0;
  if (uRotor < 0.003 || d < 0.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;
export const plumeFrag = /* glsl */`
precision highp float; in vec4 vCol; in float vSeed; layout(location = 0) out vec4 outColor;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(q, q));
  float c = cos(vSeed), s = sin(vSeed); q = mat2(c, -s, s, c) * q;
  float lump = 0.74 + 0.26 * sin(q.x * 3.1 + vSeed) * sin(q.y * 2.7 + vSeed * 1.7); a = a * a * (3.0 - 2.0 * a);
  float al = vCol.a * a * lump; outColor = vec4(vCol.rgb * al, al); }
`;
// the wings over one exposure: a ribbon swept through the stroke each wing makes while the shutter is open
export const fanVert = /* glsl */`
precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUV;
${WINGFN}
void main(){ int i = int(position.z + 0.5); vUV = position.xy;
  float a = stroke(i, uHover.x + (position.y - 0.5) * uHover.w), t = mix(1.85, uWingA[i].z, position.x);
  vec2 d = uWingA[i].xy; vec3 p = uWingH[i] + rotateBlade(vec3(d.x * t, -0.008 * t - 0.009 * t * position.x, d.y * t), d, a);
  p = (uBody * vec4(p, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }
`;
export const fanFrag = /* glsl */`
precision highp float; in vec2 vUV; uniform vec4 uHover; uniform vec3 uSunE; layout(location = 0) out vec4 outColor;
void main(){ float t = vUV.y;
  float alpha = (0.08 + 0.28 * exp(-16.0 * (t - 0.51) * (t - 0.51)) + 0.24 * (exp(-90.0 * (t - 0.16) * (t - 0.16)) + exp(-90.0 * (t - 0.84) * (t - 0.84)))) * (1.0 - 0.42 * vUV.x) * (1.0 - smoothstep(0.82, 1.0, vUV.x)) * smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.84, 1.0, t));
  alpha = min(0.8, alpha * 2.4) * smoothstep(0.15, 0.75, uHover.w);
  outColor = vec4(vec3(0.060, 0.050, 0.038) * alpha, alpha); }   // a dark smear: against sunlit sand a blade in motion only darkens what is behind it
`;

// ---- depth of field: a thin lens on a full-frame (36 x 24 mm) gate.
// Circle of confusion c = A f |D - S| / (D (S - f)), with A = f / N the entrance pupil, everything in metres;
// on screen it spans c / 0.024 of the picture height. Negative: in front of the focus plane.
const DOFCOMMON = /* glsl */`
uniform sampler2D uDepth; uniform mat4 uInvProj; uniform vec4 uLensP;   // focal (m), f-number, picture height (px of this pass), max radius (px)
uniform sampler2D uFocus;
float planeDepth(vec2 uv){ float d = texture(uDepth, uv).r; if (d >= 0.9999999) return 1e5; vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return max(-v.z / v.w, 1e-3); }
float cocPx(float D){
  float f = uLensP.x, S = max(texture(uFocus, vec2(0.5)).r, f * 1.05);
  float c = (f / uLensP.y) * f * (D - S) / (D * (S - f));
  return clamp(c / 0.024 * uLensP.z * 0.5, -uLensP.w, uLensP.w);   // radius
}`;
// autofocus: the nearest solid thing in a small centre patch, eased like a lens motor (blended into a 1x1 target)
export const focusFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uDepth; uniform mat4 uInvProj; uniform float uAspect; uniform float uRate; layout(location = 0) out vec4 outColor;
float planeDepth(vec2 uv){ float d = texture(uDepth, uv).r; if (d >= 0.9999999) return 1e4; vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return max(-v.z / v.w, 0.05); }
void main(){
  // a weighted median-ish: the closer of the centre and the mean of a ring, so a thin strut does not steal focus
  float c = planeDepth(vec2(0.5)), s = 0.0;
  for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; s += log(planeDepth(0.5 + 0.035 * vec2(cos(a) / uAspect, sin(a)))); }
  float ring = exp(s / 12.0), d = min(max(c, ring * 0.7), 4000.0);
  outColor = vec4(d, d, d, uRate);
}`;
// half resolution gather (after Gustafsson's single-pass bokeh): golden-angle spiral, a sample behind the centre may
// spread only as far as the centre's own blur, so sharp foreground never smears onto the background behind it
export const dofFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; layout(location = 0) out vec4 outColor;
${DOFCOMMON}
void main(){
  float cd = planeDepth(vUv), cs = abs(cocPx(cd));
  vec3 col = texture(uTex, vUv).rgb; float tot = 1.0, r = 0.75, ang = 0.0;
  for (int i = 0; i < 150; i++) {
    if (r >= uLensP.w) break;
    vec2 tc = vUv + vec2(cos(ang), sin(ang)) * uTexel * r;
    vec3 sc = min(texture(uTex, tc).rgb, vec3(60.0)); float sd = planeDepth(tc), ss = abs(cocPx(sd));
    if (sd > cd) ss = min(ss, cs * 2.0);
    float m = smoothstep(r - 0.5, r + 0.5, ss);
    col += mix(col / tot, sc, m); tot += 1.0;
    ang += 2.39996323; r += 1.0 / r;
  }
  outColor = vec4(col / tot, cs);
}`;
// full resolution: blend the sharp frame into the blurred one by each pixel's own circle
export const dofMixFrag = /* glsl */`
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform sampler2D uBlur; layout(location = 0) out vec4 outColor;
${DOFCOMMON}
void main(){
  vec4 sharp = texture(uTex, vUv), soft = texture(uBlur, vUv);
  float k = smoothstep(0.6, 2.0, abs(cocPx(planeDepth(vUv))));
  outColor = vec4(mix(sharp.rgb, soft.rgb, k), sharp.a);
}`;
