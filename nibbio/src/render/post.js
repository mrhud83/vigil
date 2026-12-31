// src/render/post.js — GLSL of the camera: sky picture, ambient occlusion, temporal resolve through the lens, depth of field, motion blur, bloom, meter, film.
import { UTIL, AERIAL } from './common.glsl.js';

// depth buffer value -> metres in front of the camera. uDepthP: near, far, mode (0 plain, 1 reversed, 2 logarithmic)
export const DEPTHFN = /* glsl */`
uniform highp sampler2D uDepth; uniform vec4 uDepthP;
float linZ(float d){ float n = uDepthP.x, f = uDepthP.y; if (uDepthP.z > 1.5) return exp2(d * log2(f + 1.0)) - 1.0; if (uDepthP.z > 0.5) return n * f / (d * (f - n) + n); return n * f / max(f - d * (f - n), 1e-6); }
`;
// lens: uLensO = half extents of the picture on the lens plane (xy), bend c (z); uLensB = half extents of the rendered buffer (tangents)
export const LENSFN = /* glsl */`
uniform vec4 uLensO; uniform vec2 uLensB;
vec2 toBuffer(vec2 uv){ vec2 q = (uv * 2.0 - 1.0) * uLensO.xy; q /= max(1.0 - uLensO.z * dot(q, q), 0.05); return q / uLensB * 0.5 + 0.5; }
vec2 toPicture(vec2 t){ float r2 = dot(t, t); vec2 q = t * 2.0 / (1.0 + sqrt(max(0.0, 1.0 + 4.0 * uLensO.z * r2))); return q / uLensO.xy * 0.5 + 0.5; }
`;

export const skyVert = /* glsl */`uniform float uFarZ; uniform mat4 uInvP; varying vec3 vD; void main(){ gl_Position = vec4(position.xy, uFarZ, 1.0); vec3 v = vec3(position.xy * vec2(uInvP[0][0], uInvP[1][1]) + vec2(uInvP[3][0], uInvP[3][1]), -1.0); vD = transpose(mat3(viewMatrix)) * v; }`;
export const skyFrag = UTIL + AERIAL + /* glsl */`
varying vec3 vD; uniform sampler2D uSkyView; uniform vec3 uL; uniform vec3 uGroundRad; uniform vec3 uNightSky; uniform vec3 uSunDir; uniform vec3 uSunDisc; uniform vec3 uMoonDir; uniform vec3 uMoonE; uniform float uMoonPhase; uniform float uStars;
uniform sampler2D uClouds; uniform vec2 uRes; uniform vec4 uFrameJit; uniform float uSpread;
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nibHash(i), nibHash(i + vec2(1.0, 0.0)), f.x), mix(nibHash(i + vec2(0.0, 1.0)), nibHash(i + 1.0), f.x), f.y); }
vec3 stars(vec3 d){
  // cells on the faces of a cube, one star or none in each
  vec3 a = abs(d); vec2 p; float f; if (a.x > a.y && a.x > a.z) { p = d.zy / a.x; f = d.x > 0.0 ? 1.0 : 2.0; } else if (a.y > a.z) { p = d.xz / a.y; f = d.y > 0.0 ? 3.0 : 4.0; } else { p = d.xy / a.z; f = d.z > 0.0 ? 5.0 : 6.0; }
  vec3 c = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float n = k == 0 ? 46.0 : 120.0; vec2 q = p * n, i = floor(q), o = vec2(nibHash(i + f * 17.0), nibHash(i.yx + f * 31.0 + 5.0)) * 0.8 + 0.1; float h = nibHash(i * 1.7 + f * 7.0 + float(k) * 3.0);
    float r = length((q - i - o) / n), m = pow(h, k == 0 ? 60.0 : 14.0) * (k == 0 ? 1.6 : 0.07), tw = 0.8 + 0.2 * sin(uFrameJit.w * (3.0 + 5.0 * o.x) + h * 50.0);
    c += mix(vec3(1.0, 0.80, 0.62), vec3(0.72, 0.83, 1.0), o.y) * m * tw * exp(-r * r / (uSpread * uSpread * 0.6));
  }
  return c * 0.055;
}
void main(){
  vec3 d = normalize(vD); vec4 sv = texture(uSkyView, nibSkyUV(d, uL)); vec3 c = sv.rgb + uGroundRad * sv.a;       // where the world ends the hazy land goes on
  if (d.y > -0.02) {
    vec3 ext = exp(-vec3(0.05, 0.10, 0.22) / max(d.y + 0.03, 0.03)); if (uStars > 0.0) c += stars(d) * uStars * ext;
    float mu = dot(d, uSunDir), r = acos(clamp(mu, -1.0, 1.0)); if (r < 0.02) { float x = nibSat(r / 0.00465), limb = 1.0 - 0.6 * (1.0 - sqrt(max(0.0, 1.0 - x * x))); c += min(uSunDisc, vec3(14000.0)) * limb * (1.0 - smoothstep(0.00465 - uSpread * 0.6, 0.00465 + uSpread * 0.6, r)); }
    float m = dot(d, uMoonDir); if (m > 0.99995) { vec3 u = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0))), w = cross(u, uMoonDir); vec2 q = vec2(dot(d, u), dot(d, w)) / 0.0046; float r2 = dot(q, q);
      if (r2 < 1.0) { float z = sqrt(1.0 - r2); vec3 n = vec3(q, z); float pa = (1.0 - uMoonPhase) * 3.14159; float lit = smoothstep(-0.05, 0.35, dot(n, vec3(sin(pa), 0.0, cos(pa)))); float mare = 0.62 + 0.38 * smoothstep(0.35, 0.62, vn(q * 1.9 + 3.0) * 0.65 + vn(q * 5.0) * 0.35); c = mix(c, uMoonE * lit * mare * 0.55 + c * 0.3, 1.0 - smoothstep(0.90, 1.0, sqrt(r2))); } }
  }
  vec4 cl = texture(uClouds, gl_FragCoord.xy / uRes); c = c * cl.a + cl.rgb;
  float l = 90000.0; c = nibLowAir(c + uNightSky, cameraPosition.y, max(cameraPosition.y + d.y * l, 0.0), d.y < 0.0 ? min(l, cameraPosition.y / max(-d.y, 1e-4)) : l, d, vec2(170.0, 60.0));
  gl_FragColor = vec4(min(c, vec3(14000.0)), 0.0);
}`;

export const aoFrag = UTIL + DEPTHFN + /* glsl */`
uniform vec2 uLensB; uniform vec2 uTexel; uniform vec4 uFrameJit; uniform float uRad;
vec3 vp(vec2 uv){ float z = linZ(texture(uDepth, uv).r); return vec3((uv * 2.0 - 1.0) * uLensB * z, z); }
void main(){
  vec3 p = vp(vUv); if (p.z > 2500.0) { outColor = vec4(1.0, p.z, 0.0, 1.0); return; }
  vec3 r = vp(vUv + vec2(uTexel.x, 0.0)) - p, l = p - vp(vUv - vec2(uTexel.x, 0.0)), t = vp(vUv + vec2(0.0, uTexel.y)) - p, b = p - vp(vUv - vec2(0.0, uTexel.y));
  vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(t.z) < abs(b.z) ? t : b, n = normalize(cross(dx, dy)); if (dot(n, p) > 0.0) n = -n;
  float R = uRad * (1.0 + p.z * 0.012), px = clamp(R / (p.z * uLensB.y) * 0.5, uTexel.y * 3.0, 0.12), asp = uTexel.x / uTexel.y; R = px * 2.0 * uLensB.y * p.z;
  float o = 0.0, ph = nibIGN(gl_FragCoord.xy + uFrameJit.xy) * 6.2832; const int N = 12;
  for (int i = 0; i < N; i++) { vec2 k = nibVogel(i, N, ph) * px; k.x *= asp; vec3 v = vp(vUv + k) - p; float d2 = dot(v, v), c = dot(v, n) * inversesqrt(d2 + 1e-6); o += max(0.0, c - 0.08 - 0.0008 * p.z / R) * nibSat(1.0 - d2 / (R * R)); }
  float a = nibSat(1.0 - o / float(N) * 2.6); outColor = vec4(mix(a, 1.0, smoothstep(900.0, 2500.0, p.z)), p.z, 0.0, 1.0);
}`;
export const aoBlurFrag = /* glsl */`uniform sampler2D uTex; uniform vec2 uTexel; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), mx = textureSize(uTex, 0) - 1; vec4 c = texelFetch(uTex, p, 0); float s = 0.0, w = 0.0; for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) { vec4 t = texelFetch(uTex, clamp(p + ivec2(i, j), ivec2(0), mx), 0); float k = exp(-abs(t.y - c.y) / (0.02 * c.y + 0.05)); s += t.x * k; w += k; } outColor = vec4(s / max(w, 1e-4), c.y, 0.0, 1.0); }`;

// This frame's jittered, wide buffer -> the picture, through the lens curve; blended with history that is moved by camera (or machine) motion.
export const resolveFrag = UTIL + DEPTHFN + LENSFN + /* glsl */`
uniform sampler2D uCur; uniform sampler2D uAO; uniform vec4 uCurSize; uniform vec2 uJit; uniform float uEx; uniform float uAOk; uniform vec4 uOutSize; uniform float uSharpK;
#ifdef HISTORY
uniform sampler2D uHist; uniform mat4 uReproj; uniform mat4 uReprojM; uniform float uKeep;
#endif
vec3 tm(vec3 c){ return c / (1.0 + max(max(c.r, c.g), c.b) * uEx); }
vec3 itm(vec3 c){ return c / max(1.0 - max(max(c.r, c.g), c.b) * uEx, 1e-4); }
vec3 ycc(vec3 c){ return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 unycc(vec3 c){ float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
#ifdef HISTORY
vec3 cubic(vec2 uv){
  vec2 s = uOutSize.xy, p = uv * s, c = floor(p - 0.5) + 0.5, f = p - c, f2 = f * f, f3 = f2 * f; vec2 w0 = -0.5 * f3 + f2 - 0.5 * f, w1 = 1.5 * f3 - 2.5 * f2 + 1.0, w3 = 0.5 * f3 - 0.5 * f2, w2 = 1.0 - w0 - w1 - w3, w12 = w1 + w2;
  vec2 t0 = (c - 1.0) / s, t3 = (c + 2.0) / s, t12 = (c + w2 / w12) / s; vec3 r = texture(uHist, vec2(t12.x, t0.y)).rgb * w12.x * w0.y + texture(uHist, vec2(t0.x, t12.y)).rgb * w0.x * w12.y + texture(uHist, t12).rgb * w12.x * w12.y + texture(uHist, vec2(t3.x, t12.y)).rgb * w3.x * w12.y + texture(uHist, vec2(t12.x, t3.y)).rgb * w12.x * w3.y;
  float w = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y; return max(r / w, vec3(0.0));
}
#endif
void main(){
  vec2 b = toBuffer(vUv), px = b * uCurSize.xy + uJit; ivec2 i0 = ivec2(floor(px)), mx = ivec2(uCurSize.xy) - 1;
  vec3 sum = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0); float w = 0.0, best = 0.0, near = 1e9, a = 0.0; ivec2 ni = i0;
  vec2 fp = fwidth(b) * uCurSize.xy; float sharp = uSharpK;
#ifdef HISTORY
  sharp *= clamp(1.0 / max(max(fp.x, fp.y), 1e-3), 1.0, 1.7);                          // where the buffer is stretched (middle of the wide lens) let the history find the detail
#endif
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    ivec2 q = clamp(i0 + ivec2(i, j), ivec2(0), mx); vec4 s = texelFetch(uCur, q, 0); vec2 o = vec2(i0 + ivec2(i, j)) + 0.5 - px;
    vec3 c = tm(s.rgb); float k = exp(-dot(o, o) * sharp); sum += c * k; w += k; best = max(best, k); a += s.a * k; vec3 y = ycc(c); m1 += y; m2 += y * y;
    float z = linZ(texelFetch(uDepth, q, 0).r); if (z < near) { near = z; ni = q; }
  }
  vec3 cur = sum / w; a /= w; float mach = texelFetch(uCur, ni, 0).a > 1.0 ? 1.0 : 0.0, amb = a > 1.0 ? a - 2.0 : a;
  if (uAOk > 0.0) { float ao = mix(1.0, texture(uAO, b).r, uAOk * clamp(amb, 0.0, 1.0)); cur = tm(itm(cur) * ao); m1 *= ao; m2 *= ao * ao; }
#ifdef HISTORY
  vec2 t = (b * 2.0 - 1.0) * uLensB; vec4 v = vec4(t * near, -near, 1.0), o = (mach > 0.5 ? uReprojM : uReproj) * v; vec2 pv = toPicture(o.xy / max(-o.z, 1e-3));
  if (uKeep > 0.0 && o.z < 0.0 && pv.x > 0.0 && pv.y > 0.0 && pv.x < 1.0 && pv.y < 1.0) {
    m1 /= 9.0; vec3 sd = sqrt(max(m2 / 9.0 - m1 * m1, vec3(0.0))); float speed = length((pv - vUv) * uOutSize.xy); float g = mix(1.5, 1.0, nibSat(speed / 12.0));
    vec3 h = ycc(tm(cubic(pv))), cy = ycc(cur), lo = min(m1 - sd * g, cy), hi = max(m1 + sd * g, cy);
    vec3 e = 0.5 * (hi - lo) + 1e-5, mid = 0.5 * (hi + lo), dv = h - mid, au = abs(dv / e); float mm = max(au.x, max(au.y, au.z)); if (mm > 1.0) h = mid + dv / mm;
    float k = mix(1.0 - uKeep, 0.16, nibSat(speed / 60.0)); k *= mix(0.45, 1.0, nibSat(best)); cur = unycc(mix(h, cy, k));
  }
#endif
  outColor = vec4(min(itm(max(cur, vec3(0.0))), vec3(14000.0)), mach);
}`;

// depth of field (real circle of confusion) and shutter blur of the passing world; the machine rides with the camera and stays crisp
export const lensFrag = UTIL + DEPTHFN + LENSFN + /* glsl */`
uniform sampler2D uTex; uniform vec4 uOutSize; uniform vec4 uDof; uniform vec4 uFrameJit; uniform mat4 uReproj; uniform vec2 uBlur;   // uDof: focus m, 0.5 * aperture diameter / half picture height on the lens plane, squeeze, max radius px
float zAt(vec2 uv){ return linZ(texture(uDepth, toBuffer(uv)).r); }
float coc(float z){ return clamp(uDof.y * (1.0 / uDof.x - 1.0 / z) * uOutSize.y * 0.5, -uDof.w, uDof.w); }      // radius in pixels; behind the focus > 0
void main(){
  vec4 c0 = texture(uTex, vUv); vec3 sum = c0.rgb; float z0 = zAt(vUv), n = nibIGN(gl_FragCoord.xy + uFrameJit.xy);
#ifdef DOF
  { float r0 = coc(z0), tot, R = abs(r0);
    for (int i = 0; i < 8; i++) { vec2 k = nibVogel(i, 8, 0.7) * uDof.w / uOutSize.xy; R = max(R, -coc(zAt(vUv + k))); }                // something nearer and out of focus may spill over here
    if (R > 0.35) {
      float base = 1.0 / max(1.0, r0 * r0); sum = c0.rgb * base; tot = base;
      for (int i = 0; i < DOF; i++) { vec2 k = nibVogel(i, DOF, n * 6.2832) * R; float l = length(k); k.x *= uDof.z; vec2 uv = vUv + k / uOutSize.xy; float z = zAt(uv), r = coc(z);
        float reach = z > z0 ? min(abs(r), abs(r0)) : abs(r);                                                                             // a blurred background never bleeds over what is sharp in front of it
        float wt = smoothstep(-0.6, 0.6, reach - l) / max(1.0, r * r); sum += min(texture(uTex, uv).rgb, vec3(3000.0)) * wt; tot += wt; }
      sum /= tot;
    } }
#endif
#ifdef BLUR
  if (c0.a < 0.5 && uBlur.x > 0.0) {
    vec2 t = (toBuffer(vUv) * 2.0 - 1.0) * uLensB; vec4 o = uReproj * vec4(t * z0, -z0, 1.0); vec2 v = (vUv - toPicture(o.xy / max(-o.z, 1e-3))) * uBlur.x; float l = length(v * uOutSize.xy); if (l > uBlur.y) v *= uBlur.y / l;
    if (l > 1.0) { vec3 s = sum; float ww = 1.0; for (int i = 0; i < BLUR; i++) { vec2 uv = vUv + v * ((float(i) + n) / float(BLUR) - 0.5); vec4 q = texture(uTex, uv); float k = 1.0 - q.a; s += q.rgb * k; ww += k; } sum = s / ww; }
  }
#endif
  outColor = vec4(sum, c0.a);
}`;

export const bloomDownFrag = /* glsl */`uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst; vec4 s(float x, float y){ vec4 c = texture(uTex, vUv + vec2(x, y) * uTexel); if (uFirst > 0.0) { float m = max(c.r, max(c.g, c.b)); c.rgb *= min(1.0, uFirst / max(m, 1e-4)); c.a = m; } return c; }
void main(){ vec4 a = s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0), b = s(-2.0, -2.0) + s(2.0, -2.0) + s(-2.0, 2.0) + s(2.0, 2.0), c = s(0.0, -2.0) + s(-2.0, 0.0) + s(2.0, 0.0) + s(0.0, 2.0); outColor = a * 0.125 + b * 0.03125 + c * 0.0625 + s(0.0, 0.0) * 0.125; }`;
export const bloomUpFrag = /* glsl */`uniform sampler2D uTex; uniform sampler2D uPrev; uniform vec2 uTexel; uniform vec4 uMix; void main(){ vec2 t = uTexel * uMix.yz; vec3 c = texture(uTex, vUv).rgb * 4.0;
  c += (texture(uTex, vUv + vec2(-t.x, 0.0)).rgb + texture(uTex, vUv + vec2(t.x, 0.0)).rgb + texture(uTex, vUv + vec2(0.0, -t.y)).rgb + texture(uTex, vUv + vec2(0.0, t.y)).rgb) * 2.0;
  c += texture(uTex, vUv - t).rgb + texture(uTex, vUv + t).rgb + texture(uTex, vUv + vec2(-t.x, t.y)).rgb + texture(uTex, vUv + vec2(t.x, -t.y)).rgb; outColor = vec4(mix(texture(uPrev, vUv).rgb, c / 16.0, uMix.x), 1.0); }`;

// light meter: centre-weighted log average, held back by the brightest part of the frame; r = adapted exposure
export const meterFrag = UTIL + /* glsl */`uniform sampler2D uTex; uniform sampler2D uPrevE; uniform vec4 uMeter; uniform vec2 uRate;    // uMeter: nominal exposure, EV bias;  uRate: up, down (0..1, 1 = at once)
void main(){ float s = 0.0, w = 0.0, hi = 0.0, hw = 0.0; for (int j = 0; j < 14; j++) for (int i = 0; i < 24; i++) { vec2 p = (vec2(float(i), float(j)) + 0.5) / vec2(24.0, 14.0); float l = nibLum(texture(uTex, p).rgb); vec2 q = p - vec2(0.5, 0.55); float k = exp(-dot(q, q) * 3.0); s += log(max(l, 1e-6)) * k; w += k; float x = min(l * uMeter.x, 30.0); hi += x * x * x * x; hw += 1.0; }
  float avg = exp(s / w), peak = pow(hi / hw, 0.25); float e = 0.30 / max(avg, 1e-6), rel = clamp(e / uMeter.x, 0.55, 2.2); rel = min(rel, 1.8 / max(peak, 1e-3)); rel = max(rel, 0.45);      // stay near what a hand-held meter would say for this sun
  float t = uMeter.x * exp2(uMeter.y) * pow(rel, 0.75), o = texture(uPrevE, vec2(0.5)).r; float r = t > o ? uRate.x : uRate.y; if (!(o > 0.0)) r = 1.0; outColor = vec4(exp(mix(log(max(o, 1e-9)), log(t), r)), avg, peak, 1.0); }`;

export const finalFrag = UTIL + /* glsl */`
uniform sampler2D uTex; uniform sampler2D uBloom; uniform sampler2D uExpo; uniform vec4 uOutSize; uniform vec4 uFilm;   // bloom, grain, vignette, fringe
uniform vec4 uGrade; uniform vec3 uWB; uniform vec4 uManual; uniform float uSeed; uniform float uSharp; uniform vec3 uShadeTint; uniform float uFade; uniform vec4 uShake;
// uGrade: contrast, saturation, half-way point, white; uManual: exposure (0 = metered), flat, flip
vec3 film(vec3 v){
  const mat3 A = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  const mat3 B = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  // inset primaries (so bright colours drift to white as film does), an S curve through middle grey with a long gentle shoulder, then back out
  v = pow(max(A * v, vec3(1e-7)), vec3(uGrade.x)); v = uGrade.w * v / (v + uGrade.z); v = B * v; return max(mix(vec3(nibLum(v)), v, uGrade.y), vec3(0.0));
}
float cct(float x){ return x <= 0.0078125 ? 10.5402377416545 * x + 0.0729055341958355 : (log2(x) + 9.72) / 17.52; }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
float gr(vec2 p){ return nibHash(p + uSeed * 61.7) + nibHash(p.yx * 1.31 + uSeed * 37.1 + 11.0) - 1.0; }
void main(){
  vec2 uv = uManual.z > 0.5 ? vec2(vUv.x, 1.0 - vUv.y) : vUv, px = 1.0 / uOutSize.xy, q = uv * 2.0 - 1.0; float asp = uOutSize.x / uOutSize.y; vec2 qa = q * vec2(asp, 1.0) / length(vec2(asp, 1.0)); float r2 = dot(qa, qa);
  if (uShake.x + uShake.y != 0.0) { float a = sin(uShake.w + uv.y * uShake.z), b = sin(uShake.w * 1.27 + uv.y * uShake.z * 1.1 + 1.3); uv = (uv - 0.5) * (1.0 - 2.0 * max(abs(uShake.x), abs(uShake.y))) + 0.5 + uShake.xy * vec2(a, b); }      // read-out runs down the picture, so a shudder bends it
  vec3 c; float fr = uFilm.w * r2;
  if (fr > 0.0) { c.r = texture(uTex, uv + q * fr * 0.0008).r; c.g = texture(uTex, uv).g; c.b = texture(uTex, uv - q * fr * 0.0007).b; } else c = texture(uTex, uv).rgb;
  float e = uManual.x > 0.0 ? uManual.x : texture(uExpo, vec2(0.5)).r;
  if (uSharp > 0.0) { vec3 n = texture(uTex, uv + vec2(0.0, px.y)).rgb * e, s = texture(uTex, uv - vec2(0.0, px.y)).rgb * e, w = texture(uTex, uv - vec2(px.x, 0.0)).rgb * e, x = texture(uTex, uv + vec2(px.x, 0.0)).rgb * e;
    vec3 k = c * e, tc = k / (1.0 + k), av = (n / (1.0 + n) + s / (1.0 + s) + w / (1.0 + w) + x / (1.0 + x)) * 0.25, sh = clamp(tc + clamp((tc - av) * uSharp, -0.05, 0.05), 0.0, 0.9998); c = sh / (1.0 - sh) / e; }
  c = mix(c, texture(uBloom, uv).rgb, uFilm.x) * e;
  if (uManual.y > 0.5) { outColor = vec4(cct(c.r), cct(c.g), cct(c.b), 1.0); return; }
  c *= uWB; c *= 1.0 - uFilm.z * r2 * (0.35 + 0.65 * r2);
  c = film(c); float l = nibLum(c);
  c = mix(c * uShadeTint, c, smoothstep(0.0, 0.35, l)); c = srgb(clamp(c, 0.0, 1.0));
  float g = gr(gl_FragCoord.xy) * 0.5 + gr(floor(gl_FragCoord.xy * 0.5) + 91.0) * 0.5; l = nibLum(c); c += g * uFilm.y * (0.25 + 1.6 * l * (1.0 - l)) * (1.0 - 0.6 * l);
  if (uManual.z < 0.5) c += (nibHash(gl_FragCoord.xy + 3.7 + uSeed) - 0.5) / 255.0;
  outColor = vec4(clamp(c * uFade, 0.0, 1.0), 1.0);
}`;
export const addFrag = /* glsl */`uniform sampler2D uTex; uniform sampler2D uSum; uniform vec2 uK; void main(){ vec4 a = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0) * uK.x; outColor = uK.y > 0.0 ? a + texelFetch(uSum, ivec2(gl_FragCoord.xy), 0) : a; }`;
