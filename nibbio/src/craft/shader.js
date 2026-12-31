// Nibbio craft: one vertex program moves every part of the machine from a small float texture that the CPU refreshes once per frame.
// Texture `uCraft`, 32 texels wide: rows 0-13 right cloth, 14-27 left cloth, 28-43 tail cloth, 44-47 bones (3 texels each, ten per row),
// 48/49 rope ends (xyz + sag / xyz + sway), 50/51 station values right/left (bend, slope, twist, slope), 52 misc.
import { STATION_X, AXIS_Y, AXIS_Z, AXIS_DY, AXIS_DZ, HINGE, TAIL } from './rig.js';
export const ROW = { R: 0, L: 14, T: 28, bone: 44, ropeA: 48, ropeB: 49, stR: 50, stL: 51, misc: 52, count: 53, width: 32 };
const f = x => (+x).toFixed(6), arr = a => `float[9](${a.map(f).join(',')})`, J = HINGE.sweep.point, H = TAIL.hinge;

const COMMON = /* glsl */`
uniform highp sampler2D uCraft;
const float cSX[9] = ${arr(STATION_X)}; const float cAY[9] = ${arr(AXIS_Y)}; const float cAZ[9] = ${arr(AXIS_Z)}; const float cDY[9] = ${arr(AXIS_DY)}; const float cDZ[9] = ${arr(AXIS_DZ)};
vec4 cf(int x, int y){ return texelFetch(uCraft, ivec2(x, y), 0); }
vec3 crx(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
vec3 crz(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
vec3 csw(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); }          // sweep, + aft, right wing
vec4 cherm(float t){ float t2 = t * t, t3 = t2 * t; return vec4(2.0 * t3 - 3.0 * t2 + 1.0, t3 - 2.0 * t2 + t, -2.0 * t3 + 3.0 * t2, t3 - t2); }
// same maths as deformWing() in rig.js; p, n, t change together
void cWing(int side, inout vec3 p, inout vec3 n, inout vec3 t){
  float sg = side == 0 ? 1.0 : -1.0; vec4 m = cf(0, ${ROW.misc}); float flap = side == 0 ? m.x : m.z, sweep = side == 0 ? m.y : m.w; int row = ${ROW.stR} + side;
  p.x *= sg; n.x *= sg; t.x *= sg; float xs = max(p.x, 0.0); int i = 0; for (int k = 0; k < 7; k++) if (xs > cSX[k + 1]) i = k + 1;
  float h = cSX[i + 1] - cSX[i], u = clamp((xs - cSX[i]) / h, 0.0, 1.25); vec4 w = cherm(u), a = cf(i, row), b = cf(i + 1, row); w.yw *= h;
  float bend = w.x * a.x + w.y * a.y + w.z * b.x + w.w * b.y, tw = w.x * a.z + w.y * a.w + w.z * b.z + w.w * b.w;
  float ay = w.x * cAY[i] + w.y * cDY[i] + w.z * cAY[i + 1] + w.w * cDY[i + 1], az = w.x * cAZ[i] + w.y * cDZ[i] + w.z * cAZ[i + 1] + w.w * cDZ[i + 1];
  float u2 = u * u; vec4 d = vec4(6.0 * u2 - 6.0 * u, 3.0 * u2 - 4.0 * u + 1.0, 6.0 * u - 6.0 * u2, 3.0 * u2 - 2.0 * u); float slope = atan((d.x * a.x + d.z * b.x) / h + d.y * a.y + d.w * b.y);
  vec3 q = crx(vec3(0.0, p.y - ay, p.z - az), tw); p = vec3(p.x - bend * bend * 0.6 / max(xs, 0.5), ay + q.y + bend, az + q.z); n = crz(crx(n, tw), slope); t = crz(crx(t, tw), slope);
  float s = sweep * clamp((xs - 0.60) / 0.12, 0.0, 1.0); vec3 j = vec3(${f(J[0])}, 0.0, ${f(J[2])}); p = j + csw(p - j, s); n = csw(n, s); t = csw(t, s);
  vec3 o = vec3(0.0, ${f(HINGE.flap.point[1])}, 0.0); p = o + crz(p - o, flap); n = crz(n, flap); t = crz(t, flap); p.x *= sg; n.x *= sg; t.x *= sg;
}
vec4 ccr(float t){ float t2 = t * t, t3 = t2 * t; return 0.5 * vec4(-t3 + 2.0 * t2 - t, 3.0 * t3 - 5.0 * t2 + 2.0, -3.0 * t3 + 4.0 * t2 + t, t3 - t2); }
vec4 ccd(float t){ float t2 = t * t; return 0.5 * vec4(-3.0 * t2 + 4.0 * t - 1.0, 9.0 * t2 - 10.0 * t, -9.0 * t2 + 8.0 * t + 1.0, 3.0 * t2 - 2.0 * t); }
// smooth point of a cloth grid with its two slopes; runs on straight past the hem (bare rib ends)
void cSkin(int row0, int nu, int nv, vec2 g, out vec3 S, out vec3 Su, out vec3 Sv){
  float ex = max(g.y - float(nv - 1), 0.0), gy = min(g.y, float(nv - 1)); ivec2 i = ivec2(clamp(floor(vec2(g.x, gy)), vec2(0.0), vec2(float(nu - 2), float(nv - 2)))); vec2 t = vec2(g.x, gy) - vec2(i);
  vec4 wu = ccr(t.x), wv = ccr(t.y), du = ccd(t.x), dv = ccd(t.y); S = Su = Sv = vec3(0.0);
  for (int b = 0; b < 4; b++) { int r = i.y + b - 1; vec3 q = vec3(0.0), qu = vec3(0.0); int rc = clamp(r, 0, nv - 1);
    for (int a = 0; a < 4; a++) { if (wu[a] == 0.0 && du[a] == 0.0) continue; int c = i.x + a - 1, cc = clamp(c, 0, nu - 1); vec3 v = cf(cc, row0 + rc).xyz;
      if (c != cc) v = 2.0 * v - cf(cc == 0 ? 1 : nu - 2, row0 + rc).xyz; if (r != rc) v = 2.0 * v - cf(cc, row0 + (rc == 0 ? 1 : nv - 2)).xyz; q += v * wu[a]; qu += v * du[a]; }
    S += q * wv[b]; Su += qu * wv[b]; Sv += q * dv[b]; }
  S += Sv * ex;
}
void cTail(inout vec3 p, inout vec3 n, inout vec3 t){
  vec4 m = cf(1, ${ROW.misc}); vec3 h = vec3(${H.map(f).join(',')}), q = p - h; float w = clamp((p.z - 0.22) / 0.5, 0.0, 1.0), k = w * w * (3.0 - 2.0 * w), a = -m.x * k, b = m.y * k;
  q = crx(q, a); n = crx(n, a); t = crx(t, a); float c = cos(b), s = sin(b); mat3 r = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); p = h + r * q; n = r * n; t = r * t;
}
`;
export const SOLID_VERT_PARS = /* glsl */`
attribute vec4 aA; attribute vec4 aT; attribute vec4 aC; varying vec4 vCT; varying vec2 vCU; varying vec4 vCC;
${COMMON}
vec3 cPos, cNor, cTan;
void cMove(vec3 p, vec3 n, vec3 t){
  int mode = int(aA.x + 0.5), id = int(aA.y + 0.5);
  if (mode == 0) { if (id > 0) { int x = (id % 10) * 3, y = ${ROW.bone} + id / 10; vec4 a = cf(x, y), b = cf(x + 1, y), c = cf(x + 2, y); mat3 m = transpose(mat3(a.xyz, b.xyz, c.xyz)); p = m * p + vec3(a.w, b.w, c.w); n = m * n; t = m * t; } }
  else if (mode == 1) cWing(id, p, n, t);
  else if (mode == 2) {
    vec3 S, Su, Sv; cSkin(id == 0 ? ${ROW.R} : ${ROW.L}, 24, 14, aA.zw, S, Su, Sv); vec3 T = normalize(Sv), N = normalize(cross(Sv, Su)) * (id == 0 ? 1.0 : -1.0), X = cross(N, T);
    p = S + X * p.x + N * p.y + T * p.z; n = X * n.x + N * n.y + T * n.z; t = X * t.x + N * t.y + T * t.z;
  } else if (mode == 3) cTail(p, n, t);
  else {
    vec4 A = cf(id, ${ROW.ropeA}), B = cf(id, ${ROW.ropeB}), g = cf(2, ${ROW.misc}); float s = aA.z, k = 4.0 * s * (1.0 - s); vec3 d = B.xyz - A.xyz, T = normalize(d);
    vec3 X = normalize(cross(T, abs(T.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), Y = cross(T, X), o = g.xyz * A.w + X * B.w; T = normalize(d + o * 4.0 * (1.0 - 2.0 * s)); X = normalize(X - T * dot(X, T)); Y = cross(T, X);
    p = A.xyz + d * s + o * k + X * p.x + Y * p.y; n = X * n.x + Y * n.y + T * n.z; t = X * t.x + Y * t.y + T * t.z;
  }
  cPos = p; cNor = n; cTan = t;
}`;
export const SOLID_VERT_NORMAL = `cMove(position, normal, aT.xyz / 127.0); objectNormal = cNor; vCT = vec4(mat3(modelMatrix) * cTan, aT.w); vCU = uv; vCC = aC;`;
export const SOLID_VERT = `transformed = cPos;`;
export const SOLID_FRAG_PARS = /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray uTexA, uTexN; uniform vec4 uCraftK; varying vec4 vCT; varying vec2 vCU; varying vec4 vCC;
#ifdef CRAFT_CINE
#define CRAFT_PILOT_ROUGH (M.b * 0.85 + 0.12)
#else
#define CRAFT_PILOT_ROUGH (M.b * 0.6 + 0.32)
#endif`;
export const SOLID_SURFACE = /* glsl */`
{ float L = floor(vCT.w + 0.5); vec4 A = texture(uTexA, vec3(vCU, L)), M = texture(uTexN, vec3(vCU, L));
  if (L == 1.0) A.rgb = mix(vec3(0.350, 0.240, 0.155), A.rgb * vec3(1.05, 1.16, 1.30), 0.50);           // the figure's wood is a quiet, sanded pale timber
  vec3 B = normalize(vCT.xyz - s.N * dot(vCT.xyz, s.N)), T = cross(B, s.N); vec2 q = (M.xy * 2.0 - 1.0) * uCraftK.x * (L == 2.0 ? 0.45 : L == 1.0 ? 0.7 : 1.0);
  #ifdef CRAFT_CINE
  // second look at the same photograph, finer and shifted: keeps grain, pores and scale crisp at half a metre
  if (L < 3.5) { vec2 u2 = vCU * (L < 1.5 ? vec2(3.0, 5.0) : vec2(3.7)) + 0.37; vec4 A2 = texture(uTexA, vec3(u2, L)), M2 = texture(uTexN, vec3(u2, L)); float g = dot(A2.rgb, vec3(0.3, 0.5, 0.2)) / max(dot(textureLod(uTexA, vec3(u2, L), 7.0).rgb, vec3(0.3, 0.5, 0.2)), 1e-3);
    A.rgb *= mix(1.0, clamp(g, 0.35, 1.8), L == 1.0 ? 0.22 : 0.42); q += (M2.xy * 2.0 - 1.0) * uCraftK.x * (L == 2.0 ? 0.25 : L == 1.0 ? 0.22 : 0.55); M.a *= mix(1.0, M2.a, 0.6); M.b = clamp(M.b + (M2.b - 0.6) * 0.35, 0.0, 1.0); }
  #endif
  s.albedo = A.rgb * vCC.rgb * 2.0; float cav = M.a; s.rough = clamp(L == 1.0 ? CRAFT_PILOT_ROUGH : M.b, 0.2, 1.0); s.ao = vCC.a * mix(1.0, cav, 0.6); s.albedo *= mix(1.0, cav, 0.35) * mix(0.72, 1.0, vCC.a);
  #ifdef CRAFT_LOBES
  if (L == 4.0) { float a = 3.14159265 * 3.0 * vCU.x, c = cos(a), k = abs(c); float fw = 1.0 - smoothstep(0.15, 0.6, fwidth(vCU.x)); q.x += sin(a) * sign(c) * 0.75 * (0.35 + 0.65 * sqrt(k)) * fw; float d = mix(0.78, 0.46 + 0.54 * sqrt(k), fw); s.albedo *= mix(1.0, d, 0.75); s.ao *= d; q *= min(1.0, 0.92 / max(length(q), 1e-4)); }
  #endif
  s.N = normalize(s.N * sqrt(max(1.0 - dot(q, q), 0.05)) + T * q.x + B * q.y);
  if (L == 2.0) { s.spec = 0.05; s.metal = 0.35 * (1.0 - smoothstep(0.5, 0.75, s.rough)); } else if (L == 1.0) s.spec = 0.045; else if (L > 3.5) s.spec = 0.025; }`;

// ---- cloth: position = (grid column, grid row, 0); uv = atlas; aW = weave coordinates (tiles)
export const CLOTH_VERT_PARS = /* glsl */`
attribute vec4 aW; varying vec4 vCW; varying vec2 vCU;
${COMMON}
vec3 cPos, cNor;
void cSheet(){
  vec3 S, Su, Sv; int id = int(aW.z + 0.5); vec2 g = position.xy; cSkin(id == 0 ? ${ROW.R} : id == 1 ? ${ROW.L} : ${ROW.T}, id == 2 ? 9 : 24, id == 2 ? 16 : 14, g, S, Su, Sv);
  vec3 N = normalize(cross(Sv, Su)) * (id == 1 ? -1.0 : 1.0); cPos = S + N * (aW.w + position.z); cNor = N;
}`;
export const CLOTH_VERT_NORMAL = `cSheet(); objectNormal = cNor; vCW = aW; vCU = uv;`;
export const CLOTH_VERT = `transformed = cPos;`;
export const CLOTH_FRAG_PARS = /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray uTexA, uTexN, uCloA, uCloN; uniform vec4 uCraftK; varying vec4 vCW; varying vec2 vCU;
vec3 cBump(vec3 P, vec3 N, vec2 uv, vec2 q){                          // tangent frame from the picture itself: the sheet has no fixed grain
  vec3 a = dFdx(P), b = dFdy(P); vec2 c = dFdx(uv), d = dFdy(uv); vec3 e = cross(b, N), f = cross(N, a), T = e * c.x + f * d.x, B = e * c.y + f * d.y; float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); return (T * q.x + B * q.y) * m;
}`;
export const CLOTH_SURFACE = /* glsl */`
{ float id = floor(vCW.z + 0.5); vec4 A = texture(uCloA, vec3(vCU, id)), M = texture(uCloN, vec3(vCU, id)), W = texture(uTexA, vec3(vCW.xy, 5.0)), Q = texture(uTexN, vec3(vCW.xy, 5.0));
  float face = gl_FrontFacing ? 1.0 : -1.0, thick = A.a * 4.0; vec3 tint = A.rgb * 2.0; tint = mix(vec3(dot(tint, vec3(0.35, 0.5, 0.15))), tint, 0.80); tint = pow(max(tint, vec3(0.01)) / 1.1, vec3(1.45)) * 1.1; vec3 up = s.N * face;                  // up = the upper face of the sheet
  vec3 b = cBump(vNibW, up, vCU, (M.xy * 2.0 - 1.0) * uCraftK.y) + cBump(vNibW, up, vCW.xy, (Q.xy * 2.0 - 1.0) * uCraftK.z * vec2(1.0, 1.0)); vec3 nn = normalize(up + b); s.N = nn * face; s.Ng = up * face;
  float under = 0.5 - 0.5 * face; tint *= mix(vec3(1.0), vec3(0.93, 0.90, 0.84), under);
  s.albedo = W.rgb * tint * 1.02; s.rough = 0.92; s.spec = 0.022; s.ao = M.z * mix(1.0, Q.a, 0.5);
  float open = mix(0.75, 1.35, 1.0 - W.a); s.trans = vec3(0.50, 0.425, 0.270) * mix(vec3(1.0), W.rgb / vec3(0.455, 0.350, 0.190), 0.6) * tint * mix(vec3(1.0), tint, 0.35) * open / pow(max(thick, 1.0), 0.95) * uCraftK.w; }`;
