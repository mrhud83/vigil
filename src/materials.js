// src/materials.js — procedural PBR material layers, generated on the GPU at load time.
//
//   createMaterialTextures(renderer, THREE, size = 1024, onProgress) -> Promise<{ albedoRough, normalHeight, layers }>
//
// albedoRough  : DataArrayTexture-like render target texture (RGBA8, SRGB8_ALPHA8 storage).
//                rgb = albedo, stored sRGB-encoded; texture.colorSpace = SRGBColorSpace so the hardware
//                decodes on sample -> shaders get LINEAR albedo. a = roughness (linear 0..1).
// normalHeight : RGBA8 linear. rg = tangent-space normal.xy * 0.5 + 0.5 (OpenGL / +Y = +V up),
//                z = sqrt(1 - x^2 - y^2). b = height 0..1 (0 = deepest point, 1 = highest; physical
//                span = MAT_RELIEF[layer] metres). a = cavity / AO (1 = fully open).
// layers       : per-layer info [{ name, relief, rep }].
//
// Every layer tiles seamlessly (all noise is lattice-periodic in UV). Orientation: +V is "up" on walls
// (streaks/leaching run towards -V), U runs along planks / boards.
//
// Pipeline per layer (all fullscreen triangles, GLSL ES 3.00):
//   pass M : material program (LAYER define)  -> 2-attachment MRT scratch: albedo+rough (sRGB) | 16-bit height + AO
//   pass A : copy                             -> albedoRough[layer]
//   pass N : shared filter program            -> normalHeight[layer]  (Sobel normal in physical units,
//                                                multi-radius cavity, height)
import { MATS } from '../world/defs.js';

// metres spanned by height 0..1, per layer (drives normal strength + parallax depth)
export const MAT_RELIEF = [
  0.030, // 0 CONCRETE_BOARD
  0.030, // 1 CONCRETE_SMOOTH
  0.045, // 2 CONCRETE_ROUGH
  0.020, // 3 FLOOR_STONE
  0.020, // 4 BASIN_STONE
  0.0015,// 5 MARBLE_BLACK
  0.006, // 6 BRONZE
  0.008, // 7 RUST_STEEL
  0.090, // 8 RUBBLE
  0.010, // 9 TRAVERTINE
  0.035, // 10 MOSS
  0.010, // 11 WOOD
  0.003, // 12 FABRIC
  0.0008,// 13 PLASTIC
  0.0,   // 14 BLACK
  0.040, // 15 GROUND_EXT
  0.060, // 16 BARK
  0.008, // 17 TILE_GLAZED
  0.012, // 18 TILE_FLOOR
  0.015, // 19 PLASTER_PEEL
  0.025, // 20 BRICK
  0.006, // 21 MOSAIC
  0.006, // 22 TERRAZZO
  0.060, // 23 GRAVEL
  0.040, // 24 SOIL
  0.030, // 25 PAVING_EXT
  0.070, // 26 CONCRETE_SPALLED
  0.004, // 27 MARBLE_VEINED
  0.006, // 28 IRON_PAINTED
  0.002, // 29 PAPER
];

// linear-albedo calibration multipliers (measured with tools/matview.html so the texture mean lands on
// MATS[i].albedo, which the offline light bake uses).
// (Re-measure with matview's stats table after any colour change: new gain = old gain * target / mean.)
const ALBEDO_GAIN = [
  [1, 1, 1], [1, 1, 1], [1, 1, 1], [1.4, 1.4, 1.4],
  [1.503, 1.370, 1.697], [0.750, 0.764, 0.840], [1.376, 1.540, 1.702], [0.829, 1.113, 1.691],
  [1, 1, 1], [0.987, 1.011, 1.069], [0.869, 0.888, 1.354], [1.049, 0.999, 0.906],
  [1.25, 1.25, 1.25], [0.974, 0.975, 0.977], [0.995, 0.995, 0.995], [1.004, 1.347, 0.866],
  [0.8, 0.8, 0.8],
  // 17+: no gain (the shaders are authored to their final albedo)
];

const VERT = /* glsl */`
precision highp float;
in vec3 position;
void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// ------------------------------------------------------------------------------------------------
// shared GLSL library: hashing, periodic gradient noise / fbm, periodic Voronoi, helpers
// ------------------------------------------------------------------------------------------------
const LIB = /* glsl */`
precision highp float;
precision highp int;
#define TAU 6.28318530718
#define PI 3.14159265359
uniform float uSize;
uniform int uPass;    // unused (kept for compatibility): both outputs are written in one MRT pass
uniform int uOne;     // always 1: keeps loops rolled (much smaller code -> faster driver compile)
uniform vec3 uGain;
layout(location = 0) out vec4 fragColor;   // albedo (linear; stored sRGB) + roughness
layout(location = 1) out vec4 fragH;       // 16-bit height (r,g) + material AO (b)

struct Surf { vec3 a; float r; float h; float o; };

float sat(float x){ return clamp(x, 0.0, 1.0); }
vec3 sat3(vec3 x){ return clamp(x, 0.0, 1.0); }
float remap(float x, float a, float b){ return sat((x - a) / (b - a)); }
vec3 lin(vec3 s){ return pow(s, vec3(2.2)); }
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// periodic distance between two uv coordinates on a unit torus axis
float pd(float a, float b){ return abs(fract(a - b + 0.5) - 0.5); }

uvec3 pcg3d(uvec3 v){
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
// p must be non-negative (always wrapped first)
vec3 h3(ivec2 p, int s){ return vec3(pcg3d(uvec3(uint(p.x), uint(p.y), uint(s) * 747796405u + 2891336453u))) * (1.0 / 4294967296.0); }
float h1(int a, int s){ return h3(ivec2(a, 7), s).x; }
// float mod is exact for these small integers and compiles to far less code than integer % on ANGLE
ivec2 wrapI(ivec2 c, ivec2 n){ return ivec2(mod(vec2(c), vec2(n))); }

uint hashu(uvec2 p, uint s){
  uint h = p.x * 0x8da6b343u ^ p.y * 0xd8163841u ^ s * 0xcb1ab31fu;
  h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;
  return h;
}
vec2 gradAt(ivec2 c, ivec2 n, int s){ float a = float(hashu(uvec2(wrapI(c, n)), uint(s)) >> 8) * (TAU / 16777216.0); return vec2(cos(a), sin(a)); }
// periodic gradient noise, p in lattice units, period n lattice cells. ~[-1,1]
float gnoise(vec2 p, ivec2 n, int s){
  vec2 i = floor(p), f = p - i; ivec2 c = ivec2(i);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float acc = 0.0;
  for (int k = 0; k < 4 * uOne; k++){          // rolled corner loop: 4x less code per call site
    ivec2 o = ivec2(k & 1, k >> 1); vec2 of = vec2(o);
    vec2 w = mix(1.0 - u, u, of);
    acc += w.x * w.y * dot(gradAt(c + o, n, s), f - of);
  }
  return 1.45 * acc;
}
// uv-space noise with n cells per repeat (per axis, so anisotropic noise stays periodic)
float noise(vec2 uv, ivec2 n, int s){ return gnoise(uv * vec2(n), n, s); }
float fbm(vec2 uv, ivec2 n, int oct, float gain, int s){
  float a = 1.0, t = 0.0, w = 0.0; ivec2 f = n;
  int oc = oct * uOne; for (int o = 0; o < oc; o++){ t += a * noise(uv, f, s + o * 31); w += a; a *= gain; f *= 2; }
  return t / w;
}
//@chunk ridged
float ridged(vec2 uv, ivec2 n, int oct, float gain, int s){
  float a = 1.0, t = 0.0, w = 0.0; ivec2 f = n;
  int oc = oct * uOne; for (int o = 0; o < oc; o++){ t += a * (1.0 - abs(noise(uv, f, s + o * 31))); w += a; a *= gain; f *= 2; }
  return t / w;
}

//@chunk voronoi
struct Vor { float f1; float f2; vec3 id; vec2 rel; };
// periodic Voronoi (F1, F2 in cell units; id = hash of nearest cell; rel = vector pixel->feature)
Vor voronoi(vec2 uv, ivec2 n, float jit, int s){
  vec2 p = uv * vec2(n); vec2 ip = floor(p), fp = p - ip; ivec2 ic = ivec2(ip);
  Vor v; v.f1 = 64.0; v.f2 = 64.0; v.id = vec3(0); v.rel = vec2(0);
  for (int j = -uOne; j <= uOne; j++) for (int i = -uOne; i <= uOne; i++){
    ivec2 g = ivec2(i, j); ivec2 c = wrapI(ic + g, n);
    vec3 h = h3(c, s);
    vec2 r = vec2(g) + 0.5 + (h.xy - 0.5) * jit - fp;
    float d = dot(r, r);
    if (d < v.f1){ v.f2 = v.f1; v.f1 = d; v.id = h3(c, s + 101); v.rel = r; }
    else if (d < v.f2){ v.f2 = d; }
  }
  v.f1 = sqrt(v.f1); v.f2 = sqrt(v.f2); return v;
}
//@chunk smoothVor
// smooth (log-sum-exp) periodic Voronoi F1: soft overlapping blobs without creases. id = nearest cell
float smoothVor(vec2 uv, ivec2 n, float k, int s, out vec3 id){
  vec2 p = uv * vec2(n); vec2 ip = floor(p), fp = p - ip; ivec2 ic = ivec2(ip);
  float acc = 0.0, best = 64.0; id = vec3(0);
  for (int j = -uOne; j <= uOne; j++) for (int i = -uOne; i <= uOne; i++){
    ivec2 g = ivec2(i, j); ivec2 c = wrapI(ic + g, n);
    vec3 h = h3(c, s);
    vec2 r = vec2(g) + 0.5 + (h.xy - 0.5) - fp;
    float d = length(r) / (0.7 + 0.6 * h.z);
    acc += exp(-k * d);
    if (d < best){ best = d; id = h3(c, s + 101); }
  }
  return -log(max(acc, 1e-6)) / k;
}
//@chunk voronoiE
// periodic Voronoi with exact distance to cell border: x = border dist, y = F1, z = cell hash
vec3 voronoiE(vec2 uv, ivec2 n, float jit, int s){
  vec2 p = uv * vec2(n); vec2 ip = floor(p), fp = p - ip; ivec2 ic = ivec2(ip);
  vec2 mr = vec2(0); ivec2 mg = ivec2(0); float md = 64.0;
  for (int j = -uOne; j <= uOne; j++) for (int i = -uOne; i <= uOne; i++){
    ivec2 g = ivec2(i, j); vec3 h = h3(wrapI(ic + g, n), s);
    vec2 r = vec2(g) + 0.5 + (h.xy - 0.5) * jit - fp; float d = dot(r, r);
    if (d < md){ md = d; mr = r; mg = g; }
  }
  float ed = 64.0;
  for (int j = -2 * uOne; j <= 2 * uOne; j++) for (int i = -2 * uOne; i <= 2 * uOne; i++){
    ivec2 g = mg + ivec2(i, j); vec3 h = h3(wrapI(ic + g, n), s);
    vec2 r = vec2(g) + 0.5 + (h.xy - 0.5) * jit - fp; vec2 dr = r - mr;
    if (dot(dr, dr) > 1e-6) ed = min(ed, dot(0.5 * (mr + r), normalize(dr)));
  }
  return vec3(ed, sqrt(md), h3(wrapI(ic + mg, n), s + 7).x);
}
//@chunk segD
float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = sat(dot(pa, ba) / dot(ba, ba)); return length(pa - ba * t); }
//@chunk segField
// field of short straight segments (scratches, blades, checks). N cells per repeat, one segment per cell,
// length up to 2 cells. Returns max intensity; dirOut = direction of the strongest segment.
float segField(vec2 uv, int N, int s, float len, float ang0, float spread, float wUV, out float along){
  vec2 p = uv * float(N); ivec2 ic = ivec2(floor(p)); float acc = 0.0; along = 0.0;
  for (int j = -uOne; j <= uOne; j++) for (int i = -uOne; i <= uOne; i++){
    ivec2 c = ic + ivec2(i, j); ivec2 w = wrapI(c, ivec2(N));
    vec3 h = h3(w, s), g = h3(w, s + 1);
    vec2 a = vec2(c) + h.xy; float an = ang0 + (h.z - 0.5) * spread;
    vec2 d = vec2(cos(an), sin(an)) * len * (0.35 + 0.65 * g.x) * 0.5;
    vec2 pa = p - (a - d), ba = 2.0 * d; float t = sat(dot(pa, ba) / dot(ba, ba));
    float dd = length(pa - ba * t) / float(N);
    float k = (1.0 - smoothstep(0.0, wUV, dd)) * (0.25 + 0.75 * g.y) * smoothstep(0.0, 0.15, t) * smoothstep(1.0, 0.85, t);
    if (k > acc){ acc = k; along = g.z; }
  }
  return acc;
}
//@chunk crackNet voronoiE
// network of fine cracks: warped Voronoi borders, activated by a low-frequency mask.
// wM: crack width in metres, rep: metres per repeat. near = soft halo (damp / leaching around cracks)
float crackNet(vec2 uv, ivec2 N, int s, float warp, float cover, float wM, float rep, out float near){
  ivec2 nf[5] = ivec2[5](ivec2(3), ivec2(3), N * 6, N * 6, ivec2(4));
  int no[5] = int[5](4, 4, 2, 2, 3);
  int ns[5] = int[5](s, s + 3, s + 5, s + 6, s + 11);
  float r[5];
  for (int i = 0; i < 5 * uOne; i++) r[i] = fbm(uv, nf[i], no[i], i < 2 ? 0.55 : 0.5, ns[i]);   // one inlined site
  vec2 q = uv + (vec2(r[0], r[1]) * warp + vec2(r[2], r[3]) * 0.035) / vec2(N);
  vec3 v = voronoiE(q, N, 0.95, s + 9);
  float dm = v.x * rep / float(N.x);
  float act = remap(r[4] + (v.z - 0.5) * 0.25, cover, cover + 0.12);
  float texM = rep / uSize;
  float wid = max(wM * (0.4 + 0.9 * act), texM * 0.9);
  near = act * exp(-dm / (wM * 14.0 + texM * 2.0));
  return act * (1.0 - smoothstep(wid * 0.5, wid * 0.5 + texM, dm));
}
//@chunk crackF voronoiE
// polygonal crack network (warped Voronoi borders, activated by a low-frequency mask).
// returns x = metres to the crack centre line, y = activation 0..1, z = cell hash
vec3 crackF(vec2 uv, ivec2 N, int s, float warp, float cover, float rep){
  vec2 q = uv + (vec2(fbm(uv, ivec2(3), 4, 0.55, s), fbm(uv, ivec2(3), 4, 0.55, s + 3)) * warp
               + vec2(fbm(uv, N * 6, 2, 0.5, s + 5), fbm(uv, N * 6, 2, 0.5, s + 6)) * 0.035) / vec2(N);
  vec3 v = voronoiE(q, N, 0.95, s + 9);
  float act = remap(fbm(uv, ivec2(4), 3, 0.5, s + 11) + (v.z - 0.5) * 0.25, cover, cover + 0.12);
  return vec3(v.x * rep / float(N.x), act, v.z);
}
//@chunk isoCrack
// meandering crack along the zero iso-line of a periodic fbm. x = metres to the crack centre (|f| / |grad f|),
// y = signed side (-1 / +1, lets one side settle lower than the other)
vec2 isoCrack(vec2 uv, ivec2 n, int oct, int s, float rep){
  float e = 0.75 / uSize;
  float a = fbm(uv, n, oct, 0.55, s), b = fbm(uv + vec2(e, 0.0), n, oct, 0.55, s), c = fbm(uv + vec2(0.0, e), n, oct, 0.55, s);
  vec2 g = vec2(b - a, c - a) / e;
  return vec2(abs(a) / max(length(g), 0.5) * rep, sign(a));
}
//@chunk cellE
// periodic Voronoi with full cell info: e = exact distance to the cell border, f1 = distance to the
// feature point (cell units), id = per-cell hash, rel = vector pixel -> feature point (cell units)
struct Cell { float e; float f1; vec3 id; vec2 rel; };
Cell cellE(vec2 uv, ivec2 n, float jit, int s){
  vec2 p = uv * vec2(n); vec2 ip = floor(p), fp = p - ip; ivec2 ic = ivec2(ip);
  vec2 mr = vec2(0); ivec2 mg = ivec2(0); float md = 64.0;
  for (int j = -uOne; j <= uOne; j++) for (int i = -uOne; i <= uOne; i++){
    ivec2 g = ivec2(i, j); vec3 h = h3(wrapI(ic + g, n), s);
    vec2 r = vec2(g) + 0.5 + (h.xy - 0.5) * jit - fp; float d = dot(r, r);
    if (d < md){ md = d; mr = r; mg = g; }
  }
  float ed = 64.0;
  // 3x3 border search around the nearest cell (5x5 is exact for jit 1; 3x3 is visually identical for stones, 2.5x cheaper)
  for (int j = -uOne; j <= uOne; j++) for (int i = -uOne; i <= uOne; i++){
    ivec2 g = mg + ivec2(i, j); vec3 h = h3(wrapI(ic + g, n), s);
    vec2 r = vec2(g) + 0.5 + (h.xy - 0.5) * jit - fp; vec2 dr = r - mr;
    if (dot(dr, dr) > 1e-6) ed = min(ed, dot(0.5 * (mr + r), normalize(dr)));
  }
  Cell c; c.e = ed; c.f1 = sqrt(md); c.id = h3(wrapI(ic + mg, n), s + 101); c.rel = mr;
  return c;
}
//@chunk stones cellE
// field of stones / pebbles / aggregate: each Voronoi cell holds (with probability keep) one stone,
// inset from the cell border by ~gap cells, outline wobbled by wob. h = 0..1 rounded dome (0 outside),
// m = coverage mask (antialiased), e = inset distance (cells, <0 outside), id = per-stone hash.
struct Stone { float h; float m; float e; vec3 id; };
Stone stones(vec2 uv, ivec2 n, float jit, float gap, float keep, float wob, float crown, int s){
  vec2 np = uv * vec2(n) * 3.0;
  vec2 w = vec2(gnoise(np, n * 3, s + 1), gnoise(np + 17.0, n * 3, s + 2)) * wob / vec2(n);
  Cell c = cellE(uv + w, n, jit, s);
  Stone o; o.id = c.id;
  float g = gap * (0.4 + 1.2 * c.id.y);
  o.e = c.e - g;
  float R = max(0.06, (0.5 - g) * (0.55 + 0.6 * c.id.z));
  float t = sat(o.e / R);
  float dome = sqrt(t * (2.0 - t));
  dome *= 1.0 - crown * sat(c.f1 - 0.15);
  float k = step(c.id.x, keep);
  o.m = k * smoothstep(0.0, float(n.x) / uSize * 1.2, o.e);
  o.h = o.m * dome;
  return o;
}
//@chunk aggPal
// mixed gravel / aggregate palette (linear albedo) from a per-stone hash
vec3 aggPal(vec3 id){
  vec3 c = id.y < 0.30 ? vec3(0.34, 0.33, 0.31) : id.y < 0.48 ? vec3(0.44, 0.36, 0.26) : id.y < 0.62 ? vec3(0.085, 0.085, 0.08)
         : id.y < 0.74 ? vec3(0.58, 0.56, 0.52) : id.y < 0.84 ? vec3(0.33, 0.19, 0.13) : id.y < 0.93 ? vec3(0.21, 0.23, 0.20) : vec3(0.48, 0.44, 0.38);
  return c * (0.75 + 0.5 * id.z);
}
//@chunk aggregate stones aggPal
// exposed concrete aggregate: coarse (~8-20 mm) + fine (~3-8 mm) rounded river gravel / crushed stone,
// per-stone colour from a mixed palette with internal speckle. a = colour, h = crown height 0..1, o = coverage
Surf aggregate(vec2 uv, float rep, float density, int s){
  int nc = int(rep / 0.026 + 0.5), nf = int(rep / 0.011 + 0.5);
  Stone a = stones(uv, ivec2(nc), 1.0, 0.07, 0.75 * density, 0.4, 0.35, s);
  Stone b = stones(uv, ivec2(nf), 1.0, 0.1, 0.8 * density, 0.3, 0.2, s + 7);
  float ha = a.h * (0.75 + 0.25 * a.id.x / max(density, 0.01)), hb = b.h * 0.5;
  bool useA = ha >= hb;
  vec3 id = useA ? a.id : b.id;
  Surf o;
  o.h = max(ha, hb); o.o = max(a.m, b.m); o.r = useA ? 1.0 : 0.0;
  int np = int(float(nf) * 2.5 + 0.5);
  float speck = gnoise(uv * float(np), ivec2(np), s + 9);
  o.a = aggPal(id) * (0.85 + 0.3 * speck) * (0.7 + 0.3 * sat(o.h * 3.0));
  return o;
}
`;

// ------------------------------------------------------------------------------------------------
// per-layer material functions. Each defines REP and Surf surf(vec2 uv). Heights roughly 0..1.
// ------------------------------------------------------------------------------------------------
const MATS_GLSL = /* glsl */`
#if LAYER == 0
// ---------------- CONCRETE_BOARD: weathered board-formed concrete ---------------------------------
// 0.2 m boards along U, pour lifts (cold joints) every 1 m, form-tie grid 1.0 x 0.6 m. Weathering: eroded
// skin exposing aggregate, honeycombing at lift bottoms / butt joints, spalls over rebar with rust weeping,
// hairline map cracks + structural cracks, bug holes, efflorescence, leaching and grime streaks (-V).
const float REP = 3.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const float NB = 15.0;                       // 0.2 m boards
  float by = uv.y * NB; float row = floor(by); float fy = by - row;
  int ir = int(row);
  vec3 hr = h3(ivec2(ir, 3), 11);
  float j1 = hr.x, j2 = fract(hr.x + 0.33 + 0.34 * hr.y);
  float xa = min(j1, j2), xb = max(j1, j2);
  int seg = (uv.x >= xa && uv.x < xb) ? 1 : 0;
  vec3 hb = h3(ivec2(ir, seg), 13);
  vec3 hb2 = h3(ivec2(ir, seg), 14);
  float dj = min(pd(uv.x, j1), pd(uv.x, j2)) * REP;      // m to butt joint
  float dyj = min(fy, 1.0 - fy) * (REP / NB);            // m to board joint
  float dl = fract(uv.y * 3.0) / 3.0 * REP;              // m above the lift joint below
  float dlt = 1.0 - dl;                                   // m below the lift joint above

  // ---- board imprint
  float h = 0.62 + (hb.x - 0.5) * 0.08 + (fy - 0.5) * (hb.y - 0.5) * 0.06;
  h += 0.03 * noise(uv, ivec2(3, 15), 15) * (0.5 + hb.z);
  float gcoord = fy * (4.0 + 5.0 * hb.y) + 1.2 * fbm(uv + hb.xy * 7.0, ivec2(2, 30), 3, 0.5, 16) + hb.z * 9.0;
  float grain = pow(0.5 + 0.5 * sin(gcoord * TAU), 3.0);
  float fibre = noise(uv + hb.zx * 3.0, ivec2(5, 300), 17);
  float sawn = smoothstep(0.55, 0.8, hb2.x);
  h += (grain - 0.3) * (0.012 + 0.02 * sawn) + fibre * (0.006 + 0.012 * sawn);
  float finAmt = remap(fbm(vec2(uv.x, floor(by + 0.5) / NB), ivec2(24, 15), 3, 0.6, 18), -0.15, 0.35);
  float fin = exp(-pow(dyj / 0.0035, 2.0)) * finAmt;
  float vfinAmt = remap(noise(vec2(uv.y, 0.37), ivec2(40, 1), 19), -0.3, 0.4);
  float vfin = exp(-pow(dj / 0.003, 2.0)) * vfinAmt;
  float groove = exp(-pow(dyj / 0.006, 2.0)) * (1.0 - finAmt);
  h += fin * 0.10 + vfin * 0.08 - groove * 0.05 - exp(-pow(dj / 0.004, 2.0)) * 0.04 * (1.0 - vfinAmt);
  // fin edges break off: chipped arrises along board joints
  float finChip = exp(-pow(dyj / 0.012, 2.0)) * remap(fbm(uv, ivec2(60, 15), 3, 0.6, 45), 0.2, 0.4);
  h -= finChip * 0.08;
  float sand = fbm(uv, ivec2(384), 2, 0.5, 20);
  h += sand * 0.015;

  // ---- skin erosion -> exposed aggregate (weather side, below lift joints, in run-off zones)
  float runoff = remap(fbm(uv, ivec2(5, 1), 4, 0.55, 43), 0.05, 0.35);
  float erN = fbm(uv, ivec2(4, 3), 5, 0.6, 46);
  float er = remap(erN + 0.25 * runoff + 0.2 * exp(-dlt / 0.12), 0.12, 0.42);
  er *= 0.6 + 0.4 * remap(noise(uv, ivec2(40), 47), -0.5, 0.5);
  // honeycombing: paste missing between stones at lift bottoms and butt joints
  float hcN = fbm(uv, ivec2(12, 6), 4, 0.6, 48);
  float honey = remap(hcN + 0.45 * exp(-dl / 0.06) + 0.3 * exp(-dj / 0.03) - 0.25, 0.18, 0.32);
  // spalls over rebar (horizontal bars at 0.25 m, vertical at 0.3 m cover-depth ghosts)
  float spN = fbm(uv, ivec2(6, 4), 5, 0.6, 49);
  float sp = smoothstep(0.30, 0.31, spN);
  float spEdge = exp(-pow((spN - 0.30) / 0.012, 2.0));
  float spD = sp * (0.18 + 0.4 * sat((spN - 0.31) * 6.0));
  Surf ag = aggregate(uv, REP, 1.0, 50);
  float skin = h - er * 0.12 - honey * 0.25 - spD;
  float agTop = 0.5 - spD * 0.8 + ag.h * 0.2 - honey * 0.05;
  float agVis = step(skin, agTop) * ag.o;
  float voidM = honey * (1.0 - ag.o) * (1.0 - smoothstep(0.05, 0.25, er + 0.0));
  h = max(skin - voidM * 0.15, agTop * ag.o);
  // rebar ghost in deep spalls
  float barY = abs(fract(uv.y * 12.0 + 0.5) - 0.5) / 12.0 * REP;
  float bar = sp * smoothstep(0.35, 0.42, spN) * (1.0 - smoothstep(0.004, 0.007, barY));
  h = mix(h, 0.48 - spD * 0.5 + 0.06 * sqrt(sat(1.0 - barY / 0.006)), bar);

  // ---- bug holes (more just under board joints)
  Vor bv = voronoi(uv, ivec2(120), 1.0, 21);
  float bz = remap(fbm(uv, ivec2(4, 6), 4, 0.55, 28), -0.05, 0.3);
  float bprob = 0.02 + 0.25 * bz * (0.35 + 0.65 * smoothstep(0.5, 1.0, fy));
  float br = (0.05 + 0.24 * bv.id.y * bv.id.y);
  float bug = (bv.id.x < bprob) ? 1.0 - smoothstep(br * 0.5, br, bv.f1) : 0.0;
  bug *= 1.0 - sp;
  h -= bug * (0.14 + 0.25 * bv.id.z);

  // ---- form-tie holes: grid 1.0 m x 0.6 m
  vec2 tcell = uv * vec2(3.0, 5.0);
  vec2 tid = floor(tcell);
  vec2 tl = (fract(tcell) - 0.5) * vec2(1.0, 0.6);
  vec3 ht = h3(wrapI(ivec2(tid), ivec2(3, 5)), 22);
  float tr = length(tl + (ht.xy - 0.5) * 0.006);
  float plugged = step(0.3, ht.z);
  float cone = 1.0 - smoothstep(0.011, 0.021, tr);
  float core = 1.0 - smoothstep(0.004, 0.007, tr);
  float plugTex = noise(uv, ivec2(600), 23) * 0.03;
  h -= cone * mix(0.55, 0.32, plugged) + core * (1.0 - plugged) * 0.25 - cone * plugged * plugTex;
  float tieRing = exp(-pow((tr - 0.022) / 0.004, 2.0));

  // ---- cracks: structural (few, wide, chipped) + hairline map cracking
  float cnear;
  float crk = crackNet(uv, ivec2(4, 3), 24, 0.3, 0.12, 0.0012, REP, cnear);
  vec3 mc = crackF(uv, ivec2(14, 11), 25, 0.4, 0.05, REP);
  float hair = mc.y * (1.0 - smoothstep(texM * 0.3, texM * 1.0, mc.x));
  h -= crk * 0.35 + hair * 0.06;
  float crkChip = cnear * remap(noise(uv, ivec2(90), 26), 0.1, 0.4) * (1.0 - crk);
  h -= crkChip * 0.06;

  // ================= colour =================
  float drift = fbm(uv, ivec2(2), 4, 0.5, 30);
  vec3 warm = vec3(0.40, 0.37, 0.325), cool = vec3(0.335, 0.338, 0.335);
  vec3 col = mix(cool, warm, sat(0.5 + drift * 1.6));
  float lift = h1(int(floor(row / 5.0)), 31);
  col *= 0.93 + 0.14 * lift;
  col *= 0.86 + 0.26 * hb.z * hb.z;
  col *= 1.0 + 0.06 * noise(uv + hb.xy, ivec2(6, 30), 39);
  col *= 1.0 + 0.12 * fbm(uv, ivec2(16), 4, 0.55, 32);
  col *= 1.0 + 0.08 * sand + 0.03 * (grain - 0.3) * (0.5 + sawn);
  col *= 1.0 - 0.12 * groove - 0.10 * exp(-pow(dyj / 0.0035, 2.0));
  col = mix(col, col * 1.12 + 0.02, sat(fin * 0.8));
  // eroded paste: rougher, slightly darker and sandier; aggregate shows through
  vec3 paste2 = col * vec3(0.9, 0.88, 0.85) * (0.9 + 0.25 * remap(noise(uv, ivec2(500), 51), -0.5, 0.5));
  col = mix(col, paste2, sat(er * 1.5 + honey));
  col = mix(col, ag.a, agVis);
  col = mix(col, vec3(0.03, 0.028, 0.025), voidM * 0.9);
  // spall interiors: fresh, paler, rust-stained around the bar
  col = mix(col, col * vec3(1.12, 1.08, 1.02), sp * (1.0 - agVis) * 0.6);
  col *= 1.0 - 0.2 * spEdge;
  col = mix(col, vec3(0.20, 0.08, 0.03) * (0.7 + 0.6 * remap(noise(uv, ivec2(200), 52), -0.5, 0.5)), bar);
  col = mix(col, vec3(0.30, 0.15, 0.06), sp * exp(-barY / 0.03) * 0.5 * (1.0 - bar));

  // damp: leaks below lift joints, run-off zones, blotches with tide edges
  float tongues = remap(fbm(uv, ivec2(16, 2), 4, 0.6, 40), -0.15, 0.3);
  float liftLeak = exp(-dlt / (0.05 + 0.5 * tongues)) * remap(noise(uv, ivec2(4, 3), 42), -0.4, 0.3);
  float dn = fbm(uv, ivec2(2, 3), 5, 0.55, 33);
  float blot = remap(dn, 0.12, 0.3);
  float dampEdge = exp(-pow((dn - 0.12) / 0.012, 2.0));
  float damp = sat(liftLeak * 0.9 + runoff * 0.55 + blot * 0.5);
  col *= mix(1.0, 0.64, damp) * (1.0 - 0.1 * dampEdge);
  col *= 1.0 - 0.22 * exp(-pow(min(dl, dlt) / 0.006, 2.0));       // cold-joint line

  // streaks: dark grime and pale leaching (-V); from tie holes and spalls
  float zone = remap(fbm(uv, ivec2(3, 2), 3, 0.5, 34), -0.15, 0.25);
  float darkStreak = remap(fbm(uv, ivec2(22, 2), 4, 0.6, 35), 0.08, 0.35) * zone;
  float whiteStreak = remap(fbm(uv + 0.31, ivec2(30, 3), 4, 0.6, 36), 0.28, 0.5) * remap(fbm(uv, ivec2(2), 3, 0.5, 37), 0.12, 0.35);
  float rustS = 0.0, dampS = 0.0, effS = 0.0;
  for (int k = 0; k < 2 * uOne; k++){
    vec2 cid = tid + vec2(0.0, float(k));
    vec3 hs = h3(wrapI(ivec2(cid), ivec2(3, 5)), 25);
    float cy = (cid.y + 0.5) / 5.0;
    float dy = (cy - uv.y) * REP;
    float dx = (pd(uv.x, (cid.x + 0.5) / 3.0)) * REP;
    dx += 0.008 * noise(uv, ivec2(6, 40), 26);
    float L = 0.12 + 0.7 * hs.y * hs.y;
    float w = 0.010 + 0.035 * pow(max(dy, 0.0), 0.7);
    float s = exp(-pow(dx / w, 2.0)) * exp(-max(dy, 0.0) / L) * smoothstep(0.0, 0.02, dy);
    s *= 0.55 + 0.45 * remap(noise(uv, ivec2(40, 6), 27), -0.5, 0.5);
    if (hs.x < 0.22) rustS += s; else if (hs.x < 0.62) dampS += s; else if (hs.x < 0.8) effS += s;
  }
  // rust weeping from spalls: run below the spall
  float spBelow = smoothstep(0.26, 0.31, fbm(uv + vec2(0.0, 0.035), ivec2(6, 4), 5, 0.6, 49)) * (1.0 - sp);
  float weep = spBelow * remap(fbm(uv, ivec2(30, 3), 3, 0.6, 53), -0.1, 0.3);
  col *= mix(1.0, 0.7, sat(darkStreak * 0.8 + dampS));
  col = mix(col, vec3(0.30, 0.14, 0.055), sat(rustS * 0.75 + weep * 0.6));
  float eff = sat(whiteStreak * 0.5 + effS * 0.8 + cnear * 0.45 + hair * 0.3 * remap(dn, 0.0, 0.2) + exp(-dl / 0.05) * blot * 0.6);
  eff *= 0.7 + 0.3 * remap(noise(uv, ivec2(150), 54), -0.5, 0.5);
  col = mix(col, vec3(0.70, 0.69, 0.65), eff * 0.55);

  col *= 1.0 - 0.45 * cone * (1.0 - 0.4 * plugged) - 0.3 * core * (1.0 - plugged);
  col = mix(col, vec3(0.25, 0.14, 0.07), core * (1.0 - plugged) * 0.6);
  col *= 1.0 - 0.10 * tieRing;
  col *= 1.0 - 0.6 * bug;
  col *= 1.0 - 0.55 * crk - 0.25 * hair;
  col *= 1.0 - 0.10 * cnear;
  col = mix(col, col * 1.1 + 0.02, crkChip * 0.6 + finChip * 0.4);

  float r = 0.86 + 0.05 * sawn + 0.03 * fibre;
  r = mix(r, 0.93, sat(er + honey));
  r = mix(r, 0.70, damp * 0.8);
  r = mix(r, 0.76, sat(darkStreak + dampS) * 0.5);
  r = mix(r, 0.97, eff);
  r = mix(r, 0.80, fin);
  r = mix(r, 0.78, agVis * 0.6);
  r = max(r, 0.93 * cone);
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.5 * cone - 0.35 * core - 0.5 * bug - 0.55 * crk - 0.6 * voidM;
  return S;
}
#endif

#if LAYER == 1
// ---------------- CONCRETE_SMOOTH: precast panels, 1.5 x 3 m ---------------------------------------
// Smooth form face with pinholes, trowel arcs, tie cones; chipped / spalled panel edges with exposed
// aggregate, patch repairs, hairline map cracks, rust + grime weeping, efflorescence at joints.
const float REP = 3.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 pc = vec2(uv.x * 2.0, uv.y); vec2 pid = floor(pc);
  vec2 pm = fract(pc) * vec2(1.5, 3.0);
  float dJ = min(min(pm.x, 1.5 - pm.x), min(pm.y, 3.0 - pm.y));
  vec3 hp = h3(wrapI(ivec2(pid), ivec2(2, 1)), 41);
  // edge damage: small chips everywhere along the arris, occasional big spalls
  float chipN = fbm(uv, ivec2(48), 4, 0.6, 42);
  float chipW = 0.003 + 0.03 * pow(remap(chipN, 0.05, 0.5), 1.5);
  float bigN = fbm(uv, ivec2(6), 4, 0.55, 59);
  chipW += 0.09 * remap(bigN, 0.22, 0.4);
  float jw = 0.0045 + 0.001 * noise(uv, ivec2(30), 43);
  float de = dJ - jw;
  float joint = 1.0 - smoothstep(0.0, texM, de);
  float chip = (1.0 - smoothstep(chipW * 0.8, chipW + texM * 0.5, de)) * (1.0 - joint);
  float chipD = chip * (0.08 + 0.25 * sat(1.0 - de / max(chipW, 1e-4)));
  float h = 0.66 + (hp.x - 0.5) * 0.04 + 0.025 * fbm(uv, ivec2(4, 2), 3, 0.5, 44);
  // fine sand / pinholes
  float sand = fbm(uv, ivec2(512), 2, 0.5, 45);
  h += sand * 0.006;
  Vor pv = voronoi(uv, ivec2(150), 1.0, 46);
  float pz = remap(fbm(uv, ivec2(5, 8), 3, 0.5, 63), -0.1, 0.3);
  float pin = (pv.id.x < 0.04 + 0.2 * pz) ? 1.0 - smoothstep(0.06 + 0.1 * pv.id.y, 0.14 + 0.14 * pv.id.y, pv.f1) : 0.0;
  h -= pin * 0.12;
  // tie cones: 2 x 3 per panel
  vec2 tc = pm / vec2(0.75, 1.0); vec2 tid = floor(tc);
  vec2 tl = (fract(tc) - 0.5) * vec2(0.75, 1.0);
  float rc = length(tl);
  float cone = 1.0 - smoothstep(0.012, 0.019, rc);
  float coneWall = smoothstep(0.006, 0.019, rc) * cone;
  h -= cone * 0.30 - coneWall * 0.15;
  float coneRim = exp(-pow((rc - 0.02) / 0.003, 2.0));
  // trowel swirl
  Vor sv = voronoi(uv, ivec2(14), 1.0, 47);
  float cellM = REP / 14.0;
  float ang = atan(sv.rel.y, sv.rel.x);
  float arcs = 0.5 + 0.5 * sin(sv.f1 * cellM / 0.011 * TAU + 2.0 * noise(uv, ivec2(40), 48));
  float sweep = smoothstep(0.2, 0.6, sin(ang * 1.0 + sv.id.x * TAU) * 0.5 + 0.5);
  float swirlM = sweep * smoothstep(0.0, 0.25, sv.f2 - sv.f1) * remap(fbm(uv, ivec2(5), 3, 0.5, 49), -0.2, 0.2);
  h += (arcs - 0.5) * 0.01 * swirlM;
  // patch repairs: slightly proud, trowelled, different mix
  Vor pv2 = voronoi(uv, ivec2(5, 3), 0.7, 64);
  float patchN = fbm(uv, ivec2(10), 3, 0.5, 65);
  float pa = (pv2.id.z - 0.5) * 0.5;
  vec2 pq = mat2(cos(pa), -sin(pa), sin(pa), cos(pa)) * (-pv2.rel * vec2(REP / 10.0, REP / 3.0));
  vec2 pE = vec2(0.08, 0.06) + pv2.id.xy * vec2(0.22, 0.25);
  vec2 pb = abs(pq) / pE;
  float pd2 = pow(pow(pb.x, 4.0) + pow(pb.y, 4.0), 0.25) + 0.12 * patchN + 0.04 * noise(uv, ivec2(80), 73);
  float isP = step(fract(pv2.id.x * 13.7), 0.3);
  float rep_ = isP * (1.0 - smoothstep(0.98, 1.0, pd2));
  float repEdge = isP * exp(-pow((pd2 - 1.0) / 0.03, 2.0));
  vec3 pr = vec3(0.0, 0.0, fract(pv2.id.y * 7.3) * 0.25);
  h += rep_ * (0.02 + 0.02 * patchN) + repEdge * 0.03;
  // exposed aggregate inside chips / spalls
  Surf ag = aggregate(uv, REP, 1.0, 66);
  float agV = step(0.08, chipD) * ag.o;
  h -= chipD * (1.0 - rep_);
  h = max(h, (0.66 - 0.2 + ag.h * 0.14) * agV);
  h -= joint * 0.35;
  // cracks: structural + map cracking
  float cnear;
  float crk = crackNet(uv, ivec2(3, 4), 50, 0.3, 0.2, 0.0009, REP, cnear);
  vec3 mc = crackF(uv, ivec2(18, 12), 67, 0.4, 0.1, REP);
  float hair = mc.y * (1.0 - smoothstep(texM * 0.25, texM * 0.9, mc.x)) * (1.0 - rep_);
  h -= crk * 0.25 + hair * 0.05;

  // ---- colour
  vec3 col = mix(vec3(0.40, 0.385, 0.36), vec3(0.45, 0.43, 0.395), hp.y);
  col *= 1.0 + 0.08 * fbm(uv, ivec2(8), 4, 0.55, 51);
  col *= 1.0 + 0.04 * sand;
  float bn = fbm(uv + vec2(0.0, 0.03 * noise(uv, ivec2(8, 2), 60)), ivec2(4, 3), 5, 0.6, 52);
  float stain = remap(bn, 0.10, 0.2);
  float ring = exp(-pow((bn - 0.10) / 0.008, 2.0));
  col *= mix(1.0, 0.86, stain) * (1.0 - 0.07 * ring);
  float pale = remap(fbm(uv + 0.5, ivec2(4), 4, 0.5, 53), 0.18, 0.32);
  col = mix(col, col * 1.1 + 0.01, pale);
  vec3 repC = mix(vec3(0.47, 0.46, 0.43), vec3(0.36, 0.355, 0.34), pr.z * 4.0) * (0.95 + 0.1 * patchN);
  col = mix(col, repC, rep_);
  col *= 1.0 - 0.2 * repEdge;
  // grime from each panel's top joint, along vertical joints, damp at the base
  float runs = remap(fbm(uv, ivec2(26, 2), 4, 0.6, 61), -0.2, 0.35);
  float topDirt = exp(-(3.0 - pm.y) / (0.15 + 0.9 * runs)) * (0.4 + 0.6 * runs);
  float sideDirt = exp(-min(pm.x, 1.5 - pm.x) / 0.06) * remap(fbm(uv, ivec2(6, 2), 3, 0.5, 62), -0.3, 0.3);
  float baseDamp = exp(-pm.y / 0.3) * remap(noise(uv, ivec2(10, 2), 68), -0.5, 0.4);
  float streak = remap(fbm(uv, ivec2(40, 3), 4, 0.6, 69), 0.1, 0.4) * remap(fbm(uv, ivec2(3, 2), 3, 0.5, 70), -0.1, 0.3);
  col *= 1.0 - 0.3 * sat(topDirt) - 0.2 * sideDirt - 0.28 * baseDamp - 0.25 * streak;
  col *= 1.0 - 0.05 * (arcs - 0.5) * swirlM;
  // weep stains below cones
  float rust = 0.0, dark = 0.0;
  for (int k = 0; k < 2 * uOne; k++){
    vec2 cid = tid + vec2(0.0, float(k));
    vec3 hs = h3(wrapI(ivec2(pid) * 8 + ivec2(cid) + 8, ivec2(64)), 54);
    float dy = (cid.y + 0.5) * 1.0 - pm.y;
    float dx = abs(pm.x - (cid.x + 0.5) * 0.75 + 0.005 * noise(uv, ivec2(8, 30), 55));
    float w = 0.008 + 0.03 * pow(max(dy, 0.0), 0.7);
    float s = exp(-pow(dx / w, 2.0)) * exp(-max(dy, 0.0) / (0.2 + 0.7 * hs.y)) * smoothstep(0.0, 0.02, dy);
    s *= 0.6 + 0.4 * remap(noise(uv, ivec2(40, 6), 56), -0.5, 0.5);
    if (hs.x < 0.3) rust += s; else if (hs.x < 0.62) dark += s;
  }
  col = mix(col, vec3(0.32, 0.15, 0.06), sat(rust * 0.75));
  col *= 1.0 - 0.28 * sat(dark);
  // efflorescence: white crust along joints and hairline cracks, bleeding down
  float effN = remap(fbm(uv, ivec2(12, 4), 3, 0.6, 71), 0.0, 0.3);
  float eff = sat(exp(-max(de, 0.0) / 0.025) * effN + hair * 0.5 + cnear * 0.4) * (0.6 + 0.4 * remap(noise(uv, ivec2(200), 72), -0.5, 0.5));
  col = mix(col, vec3(0.72, 0.71, 0.68), eff * 0.55);
  // chips: fresh grey core with aggregate
  col = mix(col, col * 1.08 + 0.02, chip * (1.0 - agV));
  col = mix(col, ag.a, agV);
  float jg = exp(-max(de, 0.0) / 0.02) * remap(noise(uv, ivec2(20), 57), -0.4, 0.4);
  col *= 1.0 - 0.25 * jg;
  col = mix(col, vec3(0.06, 0.055, 0.05), joint * 0.85);
  col *= 1.0 - 0.18 * cone - 0.10 * coneRim;
  col *= 1.0 - 0.55 * pin - 0.55 * crk - 0.3 * hair - 0.08 * cnear;

  float r = 0.72 + 0.05 * hp.z + 0.04 * fbm(uv, ivec2(24), 3, 0.5, 58);
  r -= 0.10 * (arcs - 0.3) * swirlM;
  r = mix(r, 0.84, stain * 0.5);
  r = mix(r, 0.62, baseDamp * 0.7);
  r = mix(r, 0.88, rep_);
  r = mix(r, 0.95, eff);
  r = mix(r, 0.92, max(joint, chip));
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.5 * joint - 0.3 * cone - 0.45 * pin - 0.45 * crk;
  return S;
}
#endif

#if LAYER == 2
// ---------------- CONCRETE_ROUGH: eroded / spalled concrete, exposed aggregate -------------------
// Weathered paste worn back around proud aggregate, pitting, spalls with fresh interiors and rust-stained
// rebar ghosts, honeycombing, wide + hairline cracks with leaching, soot, damp, efflorescence.
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(4), 3, 0.5, 60), fbm(uv, ivec2(4), 3, 0.5, 61));
  float er = remap(fbm(uv + wv * 0.04, ivec2(3), 5, 0.55, 62) + 0.05, -0.15, 0.25);   // erosion depth
  float spn = fbm(uv + wv * 0.06, ivec2(4), 5, 0.6, 63);
  float spall = smoothstep(0.19, 0.2, spn);
  float spDepth = spall * (0.14 + 0.3 * remap(spn, 0.2, 0.45));
  float spEdge = exp(-pow((spn - 0.19) / 0.012, 2.0));
  // spall floor: conchoidal facets
  vec3 fac = voronoiE(uv, ivec2(22), 1.0, 64);
  spDepth += spall * 0.05 * fac.z - spall * 0.03 * (1.0 - smoothstep(0.0, 0.06, fac.x));
  float paste = 0.66 - er * 0.2 - spDepth + 0.035 * fbm(uv, ivec2(48), 3, 0.5, 65) * (0.4 + er);
  // pits / air voids, clustered
  Vor pv = voronoi(uv, ivec2(110), 1.0, 66);
  float pz = remap(fbm(uv, ivec2(5), 3, 0.5, 67), -0.1, 0.3);
  float pr = 0.1 + 0.3 * pv.id.y;
  float pit = (pv.id.x < 0.03 + 0.3 * er * pz + 0.1 * pz) ? 1.0 - smoothstep(pr * 0.5, pr, pv.f1) : 0.0;
  paste -= pit * (0.2 + 0.25 * pv.id.z);
  // honeycomb pockets
  float honey = remap(fbm(uv, ivec2(8), 4, 0.6, 68), 0.22, 0.34) * (1.0 - spall);
  paste -= honey * 0.22;
  Surf ag = aggregate(uv, REP, 1.0, 69);
  float aBase = 0.66 - spDepth * 0.85 - 0.30;
  float agH = aBase + ag.h * 0.30;
  float h = max(paste, agH * ag.o);
  float isAgg = step(paste, agH) * ag.o;
  float voidM = honey * (1.0 - isAgg);
  // rebar ghosts in deep spalls (horizontal bars every 0.2 m)
  float barY = abs(fract(uv.y * 10.0 + 0.3) - 0.5) / 10.0 * REP;
  float bar = spall * smoothstep(0.25, 0.3, spn) * (1.0 - smoothstep(0.005, 0.008, barY + 0.002 * noise(uv, ivec2(60, 4), 70)));
  h = mix(h, aBase + 0.18 + 0.08 * sqrt(sat(1.0 - barY / 0.007)), bar);
  // cracks
  float cnear;
  float crk = crackNet(uv, ivec2(3), 71, 0.45, 0.05, 0.003, REP, cnear);
  vec3 mc = crackF(uv, ivec2(12), 72, 0.4, 0.15, REP);
  float hair = mc.y * (1.0 - smoothstep(texM * 0.3, texM * 1.0, mc.x));
  h -= crk * 0.45 + hair * 0.08;
  h += 0.015 * fbm(uv, ivec2(256), 2, 0.5, 73);

  // ---- colour
  vec3 pasteC = mix(vec3(0.29, 0.275, 0.25), vec3(0.37, 0.35, 0.32), sat(0.5 + fbm(uv, ivec2(6), 4, 0.5, 74) * 1.5));
  pasteC *= 1.0 - 0.15 * er;
  pasteC *= 0.9 + 0.2 * remap(noise(uv, ivec2(400), 75), -0.5, 0.5);
  vec3 col = mix(pasteC, ag.a, isAgg);
  col = mix(col, col * vec3(1.1, 1.06, 1.0), spall * 0.6);
  col *= 1.0 - 0.25 * spEdge;
  col = mix(col, vec3(0.03, 0.028, 0.025), voidM * 0.85);
  col = mix(col, vec3(0.17, 0.07, 0.025) * (0.7 + 0.6 * remap(noise(uv, ivec2(300), 76), -0.5, 0.5)), bar);
  float rustHalo = spall * exp(-barY / 0.04) * smoothstep(0.2, 0.27, spn);
  col = mix(col, vec3(0.33, 0.15, 0.055), rustHalo * 0.55 * (1.0 - bar));
  // rust weeping down from the spalls
  float below = smoothstep(0.17, 0.2, fbm(uv + wv * 0.06 + vec2(0.0, 0.06), ivec2(4), 5, 0.6, 63)) * (1.0 - spall);
  float weep = below * remap(fbm(uv, ivec2(24, 3), 3, 0.6, 77), -0.1, 0.3);
  col = mix(col, vec3(0.28, 0.13, 0.05), weep * 0.45);
  // soot
  float soot = remap(fbm(uv, ivec2(3, 1), 5, 0.6, 78), 0.16, 0.36);
  soot *= 0.6 + 0.4 * remap(noise(uv, ivec2(30, 8), 79), -0.4, 0.4);
  col *= mix(1.0, 0.4, soot);
  // damp blotches
  float dn = fbm(uv, ivec2(3, 2), 5, 0.55, 80);
  float damp = remap(dn, 0.12, 0.28);
  col *= mix(1.0, 0.7, damp) * (1.0 - 0.1 * exp(-pow((dn - 0.12) / 0.01, 2.0)));
  // pale leaching along cracks / spall edges, dripping down
  float drip = remap(fbm(uv, ivec2(24, 3), 3, 0.6, 81), -0.1, 0.3);
  float leach = sat(cnear * 1.2 + spEdge * 0.4 + hair * 0.6) * (0.5 + 0.5 * drip);
  leach += remap(fbm(uv + 0.2, ivec2(3), 4, 0.5, 82), 0.18, 0.4) * drip * 0.6;
  col = mix(col, vec3(0.66, 0.64, 0.6), sat(leach) * 0.55 * (1.0 - soot * 0.7));
  col *= 1.0 - 0.6 * pit - 0.65 * crk - 0.3 * hair;
  col *= 1.0 - 0.15 * (1.0 - isAgg) * er;

  float r = 0.93 - 0.14 * isAgg * (1.0 - soot);
  r = mix(r, 0.97, soot * 0.6 + sat(leach) * 0.4);
  r = mix(r, 0.72, damp * 0.7);
  r = mix(r, 0.85, bar);
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.5 * pit - 0.6 * crk - 0.6 * voidM;
  return S;
}
#endif

#if LAYER == 3
// ---------------- FLOOR_STONE: dark honed limestone slabs, 1.5 m grid, worn and broken --------------
// 2 x 2 slabs per repeat with art-directed roles: 0 intact (chipped corner), 1 cracked, 2 shattered with a
// missing corner, 3 cracked twice. Open joints packed with dirt + grit, chipped arrises, loose grit and
// stone chips, embedded shell fragments, pitting, dust drifts, damp stains, glossy wear lane along U.
const float REP = 3.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 sc = uv * 2.0; vec2 sid = floor(sc); vec2 sl = fract(sc) * 1.5;          // metres inside the slab
  ivec2 si = wrapI(ivec2(sid), ivec2(2));
  int k = si.x + 2 * si.y;
  vec3 hs = h3(si, 81), hs2 = h3(si, 82);
  vec2 dd = min(sl, 1.5 - sl);
  float dJ = min(dd.x, dd.y);
  // ---- joints: 6-13 mm, wandering width
  float jw = 0.003 + 0.0035 * remap(noise(uv, ivec2(36), 83), -0.5, 0.5);
  float de = dJ - jw;                                                              // m from the joint edge
  // ---- chipped arrises: the edge is broken back by 0-4 cm, conchoidal scoops
  float chipN = fbm(uv, ivec2(40), 4, 0.6, 84);
  float chipW = 0.002 + 0.04 * pow(remap(chipN, 0.02, 0.5), 1.6);
  float chip = 1.0 - smoothstep(chipW * 0.75, chipW + texM * 0.5, de);
  float chipD = chip * sqrt(sat(1.0 - de / max(chipW, 1e-4)));
  // ---- missing corners
  ivec2 cIdx = ivec2(step(0.75, sl));
  vec3 hc = h3(si * 2 + cIdx, 85);
  bool broken = hc.x < 0.18 || (k == 2 && cIdx == ivec2(1)) || (k == 0 && cIdx == ivec2(0, 1));
  float cL = 0.09 + 0.2 * hc.y;
  float jag = 0.035 * fbm(uv, ivec2(30), 4, 0.6, 86);
  float tri = dd.x + dd.y * (0.7 + 0.6 * hc.z) + jag;
  float miss = broken ? 1.0 - smoothstep(cL - texM, cL + texM, tri) : 0.0;
  // ---- cracks: jagged, roughly straight runs across the slab (with a branch), one side settled
  float crk = 0.0, crkEdge = 0.0, settle = 0.0;
  int nCr = k == 3 ? 2 : (k == 1 ? 1 : 0);
  for (int c = 0; c < 2 * uOne; c++){
    if (c >= nCr) break;
    vec3 q1 = h3(si + ivec2(c * 5, 3), 90), q2 = h3(si + ivec2(c * 5, 3), 91);
    vec2 p0 = vec2(0.35, 0.35) + q1.xy * 0.8;
    float a = q1.z * PI;
    vec2 nn = vec2(cos(a), sin(a)), tt = vec2(-nn.y, nn.x);
    float along = dot(sl - p0, tt);
    float j = 0.05 * gnoise(vec2(along * 2.2, 3.1 + float(c)), ivec2(64), 92) + 0.012 * gnoise(vec2(along * 11.0, 7.3), ivec2(64), 93)
            + 0.0035 * gnoise(vec2(along * 47.0, 1.7), ivec2(256), 94);
    float sd = dot(sl - p0, nn) + j;
    float w = 0.0006 + 0.0022 * remap(gnoise(vec2(along * 3.0, 9.0), ivec2(64), 95), -0.5, 0.6);
    float d0 = abs(sd);
    // branch: half-line leaving the main crack at 25-60 degrees, tapering out
    float b0 = (q2.x - 0.5) * 0.8, ba = a + (q2.y < 0.5 ? -1.0 : 1.0) * (0.45 + 0.6 * q2.z);
    vec2 bn = vec2(cos(ba), sin(ba)), bt = vec2(-bn.y, bn.x);
    vec2 bp = p0 + tt * b0;
    float balong = dot(sl - bp, bt) * sign(dot(tt, bt) + 1e-3) * (q2.x < 0.5 ? 1.0 : -1.0);
    float bj = 0.03 * gnoise(vec2(balong * 3.0, 5.5), ivec2(64), 96) + 0.004 * gnoise(vec2(balong * 40.0, 2.5), ivec2(256), 97);
    float bLen = 0.15 + 0.5 * q2.y;
    float bmask = smoothstep(-0.01, 0.02, balong) * (1.0 - smoothstep(bLen * 0.6, bLen, balong));
    float d1 = abs(dot(sl - bp, bn) + bj) + (1.0 - bmask) * 1.0;
    float bw = w * 0.7 * (1.0 - sat(balong / bLen));
    float core = max(1.0 - smoothstep(w * 0.5, w * 0.5 + texM * 0.7, d0), 1.0 - smoothstep(bw * 0.5, bw * 0.5 + texM * 0.7, d1));
    float ew = 0.002 + 0.008 * pow(remap(gnoise(vec2(along * 9.0, 4.0), ivec2(64), 98), -0.1, 0.6), 2.0);
    crk = max(crk, core);
    crkEdge = max(crkEdge, (1.0 - smoothstep(ew * 0.5, ew, min(d0, d1 + 0.002))) * (1.0 - core));
    if (c == 0) settle = step(0.0, sd);
  }
  vec3 shat = crackF(uv, ivec2(7), 99, 0.35, -1.0, REP);
  float isShat = k == 2 ? 1.0 : 0.0;
  float shW = 0.001 + 0.0015 * shat.z;
  float shCore = isShat * (1.0 - smoothstep(shW * 0.5, shW * 0.5 + texM * 0.8, shat.x));
  crk = max(crk, shCore);
  crkEdge = max(crkEdge, isShat * (1.0 - smoothstep(0.002, 0.002 + 0.005 * shat.z, shat.x)) * (1.0 - shCore));
  float piece = isShat * (shat.z - 0.5);                                           // sunk / lifted pieces
  // ---- body texture
  vec2 off = hs.yz * 11.0;
  float mott = fbm(uv + off, ivec2(5), 5, 0.55, 94);
  float cloud = fbm(uv + off, ivec2(12), 4, 0.6, 95);
  Vor sv = voronoi(uv, ivec2(260), 1.0, 96);
  float fleck = step(0.965, sv.id.x) * (1.0 - smoothstep(0.12, 0.3, sv.f1)) * (0.4 + 0.6 * sv.id.z);
  float darkSpeck = step(sv.id.x, 0.05) * (1.0 - smoothstep(0.1, 0.25, sv.f1));
  // embedded shell fragments / stone chips, polished flush
  Stone emb = stones(uv + off * 0.1, ivec2(90), 1.0, 0.16, 0.035, 0.25, 0.0, 120);
  // fossil shell sections: pale curved slivers
  Vor fv = voronoi(uv + off * 0.07, ivec2(64), 1.0, 121);
  float fR = 0.12 + 0.25 * fv.id.y;
  float fang = atan(fv.rel.y, fv.rel.x) - fv.id.z * TAU;
  float farc = smoothstep(0.2, 0.6, cos(fang) - (1.0 - fv.id.y) * 0.6);
  float fossil = step(fv.id.x, 0.22) * exp(-pow((fv.f1 - fR) / 0.035, 2.0)) * farc;
  // healed calcite veins: thin pale threads wandering across each slab
  float cvd = isoCrack(uv + off * 0.13, ivec2(4, 3), 3, 131, REP).x;
  float cvein = (1.0 - smoothstep(0.0004, 0.0004 + texM * 0.9, cvd)) * remap(noise(uv + off, ivec2(6), 132), -0.05, 0.35);
  // pitting clusters
  Vor pv = voronoi(uv, ivec2(150), 1.0, 98);
  float pz = remap(fbm(uv + off, ivec2(6), 3, 0.5, 99), 0.1, 0.35);
  float pr = 0.08 + 0.25 * pv.id.y * pv.id.y;
  float pit = (pv.id.x < 0.005 + 0.25 * pz) ? 1.0 - smoothstep(pr * 0.5, pr, pv.f1) : 0.0;
  // ---- wear lane along U, dust, damp
  float lc = 0.5 + 0.08 * noise(vec2(uv.x, 0.0), ivec2(2, 1), 100);
  float dl = pd(uv.y, lc) * REP;
  float lane = 1.0 - smoothstep(0.2, 0.7, dl + 0.15 * fbm(uv, ivec2(6), 3, 0.5, 101));
  float dn = fbm(uv, ivec2(3), 5, 0.55, 102);
  float edgeDust = exp(-max(de, 0.0) / 0.05) + 0.6 * miss + 0.5 * chip;
  float dust = sat(remap(dn + 0.22 * edgeDust - 0.5 * lane, 0.12, 0.38));
  dust *= 0.65 + 0.35 * remap(fbm(uv, ivec2(48), 3, 0.5, 103), -0.4, 0.4);
  float dmp = fbm(uv + 0.37, ivec2(3), 5, 0.6, 104);
  float damp = remap(dmp, 0.13, 0.27);
  float tide = exp(-pow((dmp - 0.155) / 0.008, 2.0));
  // scratches + scuffs
  float al;
  float scr = segField(uv, 40, 105, 1.8, 0.0, TAU, texM / REP * 0.8, al);
  scr = max(scr, 0.7 * segField(uv, 110, 106, 1.9, 0.2, 0.8, texM / REP * 0.6, al)) * (0.4 + 0.6 * lane);
  float scuff = remap(fbm(uv, ivec2(40, 14), 3, 0.6, 107), 0.25, 0.45) * (0.3 + 0.7 * lane);
  // ---- loose grit and chips lying on the floor (more in dusty zones, joints, broken corners)
  float gritZ = sat(dust * 1.4 + miss + 0.5 * exp(-max(de, 0.0) / 0.03));
  Stone g1 = stones(uv, ivec2(150), 0.9, 0.16, 0.02 + 0.5 * gritZ, 0.3, 0.3, 108);
  Stone g2 = stones(uv, ivec2(56), 0.9, 0.2, 0.008 + 0.25 * gritZ * gritZ, 0.6, 0.2, 109);

  // ================= height (relief 20 mm) =================
  float h = 0.72 + (hs.x - 0.5) * 0.03 + (sl.x - 0.75) * (hs2.z - 0.5) * 0.02;
  h += piece * 0.07;
  h -= settle * 0.035 * (k == 1 || k == 3 ? 1.0 : 0.0);
  h -= lane * 0.025 + scuff * 0.004;
  h += 0.006 * cloud + 0.003 * noise(uv, ivec2(400), 110);
  h -= chipD * (0.12 + 0.12 * chipN) - chip * 0.02 * noise(uv, ivec2(300), 111);
  h -= crk * 0.3 + crkEdge * 0.05;
  h -= pit * 0.06 + darkSpeck * 0.01;
  h -= scr * 0.012;
  // joints / missing corners: recessed beds packed with dirt
  float jointM = 1.0 - smoothstep(0.0, texM * 0.8, de);
  float bed = 0.42 + 0.06 * fbm(uv, ivec2(160), 3, 0.5, 112);
  float hollow = max(jointM, miss);
  h = mix(h, bed, hollow);
  // loose grit on top (sits on whatever is below)
  float hg1 = g1.h * (0.08 + 0.08 * g1.id.z), hg2 = g2.h * (0.16 + 0.18 * g2.id.z);
  float base_ = h;
  h = max(h, base_ + hg1 * (0.5 + 0.5 * hollow) * 1.4);
  h = max(h, base_ + hg2);
  float isG = step(base_ + 0.003, h);
  vec3 gid = hg2 > hg1 * (0.5 + 0.5 * hollow) * 1.4 ? g2.id : g1.id;

  // ================= colour =================
  vec3 stone = mix(vec3(0.078, 0.076, 0.072), vec3(0.125, 0.118, 0.108), hs.x);
  stone = mix(stone, stone * vec3(1.06, 1.0, 0.92), hs2.x);                          // slab-to-slab drift
  stone *= 1.0 + 0.25 * mott + 0.12 * cloud;
  stone = mix(stone, vec3(0.33, 0.32, 0.30), fleck * 0.45);
  stone *= 1.0 - 0.35 * darkSpeck;
  stone = mix(stone, vec3(0.30, 0.285, 0.26), fossil * 0.7);
  stone = mix(stone, vec3(0.27, 0.265, 0.25), cvein * 0.6);
  vec3 embC = emb.id.y < 0.4 ? vec3(0.26, 0.25, 0.23) : (emb.id.y < 0.75 ? vec3(0.17, 0.16, 0.15) : vec3(0.045, 0.045, 0.045));
  stone = mix(stone, embC * (0.8 + 0.4 * emb.id.z), emb.m * (0.5 + 0.4 * emb.h));
  vec3 col = stone;
  // fresh fractures are paler and greyer than the honed face
  vec3 fresh = vec3(0.17, 0.165, 0.155) * (0.85 + 0.3 * remap(noise(uv, ivec2(200), 113), -0.5, 0.5));
  col = mix(col, fresh, sat(chip * 0.8 + crkEdge * 0.6));
  col = mix(col, col * 1.25 + 0.012, scr * 0.5);
  col *= 1.0 - 0.18 * scuff;
  col *= 1.0 - 0.45 * pit;
  col *= 1.0 - 0.75 * crk;
  // damp: darker with a pale mineral tide mark
  col *= mix(1.0, 0.72, damp);
  col = mix(col, vec3(0.20, 0.19, 0.17), tide * 0.12);
  // dust
  vec3 dustC = vec3(0.25, 0.23, 0.205) * (0.9 + 0.2 * noise(uv, ivec2(120), 114));
  col = mix(col, dustC, dust * 0.55 * (1.0 - hollow));
  // joint dirt + broken corner fill
  vec3 dirt = mix(vec3(0.13, 0.11, 0.085), vec3(0.23, 0.205, 0.17), remap(bed, 0.38, 0.48));
  col = mix(col, dirt, hollow);
  // grit / chips: concrete crumbs, limestone, dark basalt, brick
  vec3 gc = gid.y < 0.35 ? vec3(0.24, 0.23, 0.215) : gid.y < 0.55 ? vec3(0.34, 0.31, 0.26)
          : gid.y < 0.8 ? vec3(0.06, 0.06, 0.06) : gid.y < 0.92 ? vec3(0.28, 0.13, 0.08) : vec3(0.18, 0.16, 0.12);
  gc *= 0.75 + 0.5 * gid.z;
  col = mix(col, gc, isG);

  // ================= roughness =================
  float r = 0.36 + 0.06 * mott + 0.04 * (hs2.y - 0.5);
  r = mix(r, 0.17, lane * 0.9);
  r = mix(r, 0.22, damp * 0.9);
  r = mix(r, 0.6, tide * 0.5);
  r += scr * 0.25 + scuff * 0.15;
  r = mix(r, 0.88, dust * (1.0 - lane * 0.5));
  r = mix(r, 0.8, sat(chip + crkEdge));
  r = mix(r, 0.94, max(hollow, crk));
  r = mix(r, 0.75, isG);
  S.a = col; S.r = sat(r); S.h = h;
  S.o = 1.0 - 0.6 * crk - 0.4 * pit - 0.3 * hollow;
  return S;
}
#endif

#if LAYER == 4
// ---------------- BASIN_STONE: green-black blocks, algae, tide-lines ---------------------------
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float ry = uv.y * 8.0; float row = floor(ry);
  float rx = uv.x * 4.0 + 0.5 * mod(row, 2.0);
  vec2 bid = vec2(floor(rx), row);
  vec2 bl = vec2(fract(rx) * 0.5, fract(ry) * 0.25);
  float dJ = min(min(bl.x, 0.5 - bl.x), min(bl.y, 0.25 - bl.y));
  vec3 hb = h3(wrapI(ivec2(bid), ivec2(4, 8)), 101);
  float jw = 0.001 + 0.004 * remap(noise(uv, ivec2(8), 123), -0.5, 0.5);
  float wornN = fbm(uv + hb.xy * 3.0, ivec2(10), 4, 0.55, 102);
  // worn, chipped arrises: erosion width varies along each edge
  float wear = 0.006 + 0.03 * remap(fbm(uv, ivec2(24), 3, 0.55, 118), -0.3, 0.4);
  float chipE = remap(fbm(uv, ivec2(64), 2, 0.5, 119), 0.1, 0.35) * 0.012;
  float dE = dJ - jw - chipE;
  float joint = 1.0 - smoothstep(0.0, texM, dJ - jw);
  float arris = sqrt(smoothstep(0.0, wear, dE));
  float h = 0.62 + 0.10 * arris + (hb.x - 0.5) * 0.08 + 0.09 * wornN;
  h -= joint * 0.22 + (1.0 - arris) * 0.1;
  float mortar = joint * remap(noise(uv, ivec2(40), 120), -0.3, 0.3);
  h += mortar * 0.12;
  Vor pv = voronoi(uv, ivec2(90), 1.0, 103);
  float pz = remap(fbm(uv, ivec2(5), 3, 0.5, 121), 0.0, 0.3);
  float pr = 0.06 + 0.22 * pv.id.y * pv.id.y;
  float pit = (pv.id.x < 0.03 + 0.35 * pz) ? 1.0 - smoothstep(pr * 0.5, pr, pv.f1) : 0.0;
  h -= pit * 0.18;
  h += 0.025 * fbm(uv, ivec2(256), 2, 0.5, 104);

  vec3 bc = crackF(uv, ivec2(6), 124, 0.5, 0.1, REP);
  float bcrk = bc.y * (1.0 - smoothstep(0.0008, 0.0008 + texM, bc.x)) * (1.0 - joint);
  float bcNear = bc.y * exp(-bc.x / 0.01) * (1.0 - joint);
  h -= bcrk * 0.3;
  vec3 stone = mix(vec3(0.045, 0.055, 0.05), vec3(0.12, 0.14, 0.125), hb.y * hb.y);
  stone = mix(stone, stone * vec3(0.8, 1.1, 0.85), hb.z);
  stone *= 1.0 + 0.22 * fbm(uv + hb.xz * 5.0, ivec2(8), 4, 0.55, 105);
  // algae film: low areas, joints, patches, and runs hanging below the bed joints
  float an = fbm(uv, ivec2(4), 5, 0.55, 106);
  float below = (1.0 - fract(ry)) * 0.25;                     // metres below the bed joint above
  float hang = exp(-below / (0.02 + 0.12 * remap(fbm(uv, ivec2(30, 4), 3, 0.6, 122), -0.2, 0.3)));
  float algae = remap(an + 0.35 * (1.0 - arris) + 0.3 * hang + 0.25 * (0.6 - h), 0.05, 0.4);
  vec3 algC = mix(vec3(0.035, 0.07, 0.025), vec3(0.08, 0.13, 0.035), sat(0.5 + fbm(uv, ivec2(16), 3, 0.5, 107)));
  vec3 col = mix(stone, algC, algae * 0.85);
  h += algae * 0.03;
  // tide-lines: pale mineral bands with a sharp top edge fading downward
  float tide = 0.0;
  for (int k = 0; k < 3 * uOne; k++){
    float y0 = (float(k) + 0.2 + 0.6 * h1(k, 108)) / 3.0;
    float wv = 0.012 * noise(uv, ivec2(6, 1), 109 + k) + 0.004 * noise(uv, ivec2(40, 2), 112 + k);
    float d = (y0 + wv - uv.y); d = d - floor(d + 0.5); d *= REP;   // metres below the line (periodic)
    float b = d >= 0.0 ? exp(-d / (0.012 + 0.03 * h1(k, 115))) : exp(d / 0.0015);
    tide = max(tide, b * (0.4 + 0.6 * h1(k, 116)));
  }
  tide *= remap(fbm(uv, ivec2(12, 4), 3, 0.5, 117), -0.3, 0.2);
  col = mix(col, vec3(0.26, 0.27, 0.235), tide * 0.4);
  col = mix(col, vec3(0.03, 0.045, 0.025), joint * 0.7);
  col *= 1.0 - 0.4 * pit - 0.25 * (1.0 - arris) - 0.6 * bcrk;
  float crust = sat(bcNear * 0.8 + joint * 0.5) * remap(fbm(uv, ivec2(20, 4), 3, 0.6, 125), -0.1, 0.3);
  col = mix(col, vec3(0.30, 0.30, 0.27), crust * 0.45);
  float r = 0.58 + 0.08 * wornN;
  r = mix(r, 0.26, algae);
  r = mix(r, 0.78, tide * 0.8);
  r = mix(r, 0.35, joint);
  S.a = col; S.r = r; S.h = h;
  r = mix(r, 0.85, crust * 0.6);
  S.o = 1.0 - 0.45 * joint - 0.35 * pit - 0.5 * bcrk;
  return S;
}
#endif

#if LAYER == 5
// ---------------- MARBLE_BLACK: polished nero marquina -----------------------------------------
const float REP = 2.5;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 sh = vec2(uv.x + uv.y, uv.y);   // integer shear keeps periodicity -> diagonal veining
  vec2 w = vec2(fbm(uv, ivec2(2), 5, 0.55, 121), fbm(uv, ivec2(2), 5, 0.55, 122));
  vec2 q = sh + w * 0.10;
  float m1 = 1.0 - abs(fbm(q, ivec2(1, 3), 6, 0.55, 123));
  float m2 = 1.0 - abs(fbm(q + w * 0.05, ivec2(3, 5), 5, 0.5, 124));
  float wmod = remap(fbm(uv, ivec2(4), 3, 0.5, 125), -0.2, 0.3);       // veins thin out / vanish
  float v1 = smoothstep(0.993 - 0.006 * wmod, 0.998, m1) * (0.25 + 0.75 * wmod);
  float v2 = smoothstep(0.994, 0.9985, m2) * remap(fbm(uv, ivec2(3), 3, 0.5, 126), 0.05, 0.3);
  float vein = max(v1, v2 * 0.6);
  float halo = smoothstep(0.95, 0.995, m1) * 0.15 * wmod;
  float clouds = fbm(uv, ivec2(3), 6, 0.55, 127);
  vec3 base = vec3(0.020, 0.020, 0.024) * (1.0 + 0.3 * clouds);
  float gold = remap(noise(uv, ivec2(6), 128), 0.25, 0.55);
  vec3 veinC = mix(vec3(0.70, 0.68, 0.64), vec3(0.55, 0.40, 0.18), gold);
  vec3 col = mix(base, base * 2.0, halo);
  col = mix(col, veinC, vein);
  float dust = remap(fbm(uv, ivec2(2), 4, 0.5, 129), 0.18, 0.42);
  col = mix(col, vec3(0.09, 0.088, 0.085), dust * 0.35);
  float al;
  float scr = segField(uv, 40, 130, 1.8, 0.0, TAU, texM / REP * 0.7, al);
  float h = 0.6 + 0.04 * fbm(uv, ivec2(3), 3, 0.5, 131) - vein * 0.25 - scr * 0.2;
  float r = 0.07 + 0.03 * noise(uv, ivec2(24), 132);
  r = mix(r, 0.16, vein * 0.6);
  r = mix(r, 0.38, dust);
  r += scr * 0.12;
  S.a = col; S.r = r; S.h = h; S.o = 1.0;
  return S;
}
#endif

#if LAYER == 6
// ---------------- BRONZE: dark statuary bronze, verdigris, rubbed highlights --------------------
const float REP = 1.5;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float und = fbm(uv, ivec2(4), 5, 0.5, 141);
  Vor ch = voronoi(uv, ivec2(28), 1.0, 142);
  float dimple = ch.f1 * ch.f1;
  Vor cp = voronoi(uv, ivec2(160), 1.0, 143);
  float pr = 0.08 + 0.2 * cp.id.y;
  float pit = (cp.id.x < 0.05) ? 1.0 - smoothstep(pr * 0.4, pr, cp.f1) : 0.0;
  float h = 0.55 + 0.22 * und + 0.05 * dimple - pit * 0.12;
  h += 0.006 * noise(uv, ivec2(200), 144);
  // verdigris: collects in low areas and in fine vertical runs; crusty, frayed edges
  float run = remap(fbm(uv, ivec2(24, 3), 4, 0.6, 145), 0.2, 0.5);
  float vn = fbm(uv, ivec2(8), 5, 0.6, 146);
  float verdField = (0.5 - h) * 3.0 + 0.55 * vn + 0.35 * run;
  float verd = smoothstep(0.06, 0.24, verdField) * (0.75 + 0.25 * remap(noise(uv, ivec2(120), 151), -0.5, 0.5));
  float rub = remap(h - 0.66 + 0.06 * noise(uv, ivec2(10), 147), 0.0, 0.08) * (1.0 - verd);
  vec3 brz = mix(vec3(0.19, 0.125, 0.055), vec3(0.25, 0.175, 0.085), sat(0.5 + 0.7 * fbm(uv, ivec2(6), 4, 0.5, 148)));
  vec3 col = mix(brz, vec3(0.62, 0.47, 0.25), rub);
  vec3 verdC = mix(vec3(0.09, 0.26, 0.21), vec3(0.20, 0.40, 0.33), sat(0.5 + noise(uv, ivec2(40), 149)));
  col = mix(col, vec3(0.05, 0.04, 0.03), sat(remap(0.44 - h, 0.0, 0.1) * 0.6 + pit * 0.8)); // black oxide in recesses
  col = mix(col, verdC, verd);
  h += verd * 0.05 * (0.5 + 0.5 * remap(noise(uv, ivec2(200), 152), -0.5, 0.5));
  float r = 0.42 + 0.08 * noise(uv, ivec2(20), 150);
  r = mix(r, 0.26, rub);
  r = mix(r, 0.72, verd);
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.4 * pit;
  return S;
}
#endif

#if LAYER == 7
// ---------------- RUST_STEEL: flaking rust, pitting, mill-scale remnants ------------------------
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(5), 3, 0.5, 161), fbm(uv, ivec2(5), 3, 0.5, 162));
  // mill-scale remnants: small, sparse islands with ragged edges
  float msN = fbm(uv + wv * 0.03, ivec2(5), 6, 0.62, 163);
  float mill = smoothstep(0.24, 0.255, msN);
  float millEdge = exp(-pow((msN - 0.235) / 0.02, 2.0));
  // stratified rust layers (delamination terraces) — crisp-edged contour bands of an fbm
  float lay = fbm(uv + wv * 0.05, ivec2(4), 6, 0.6, 171) * 3.0;
  float terr = floor(lay * 2.0 + 0.5) / 2.0;
  float tf = lay * 2.0 + 0.5 - floor(lay * 2.0 + 0.5);
  float step_ = smoothstep(0.0, 0.08, tf) * smoothstep(1.0, 0.92, tf);
  // flaking: only in some zones; lifted scales with dark cracked borders
  float fz = remap(fbm(uv, ivec2(3), 4, 0.5, 172), 0.0, 0.25);
  vec3 fl = voronoiE(uv + wv * 0.012, ivec2(28), 1.0, 164);
  float lifted = step(fl.z, 0.4) * fz;
  float flakeEdge = (1.0 - smoothstep(0.0, 0.05, fl.x)) * lifted;
  // pitting, clustered
  Vor pv = voronoi(uv, ivec2(90), 1.0, 165);
  float pz = remap(fbm(uv, ivec2(4), 3, 0.5, 173), -0.1, 0.3);
  float pr = 0.08 + 0.28 * pv.id.y * pv.id.y;
  bool hasPit = pv.id.x < 0.03 + 0.3 * pz;
  float pit = hasPit ? 1.0 - smoothstep(pr * 0.4, pr, pv.f1) : 0.0;
  float blister = hasPit ? exp(-pow((pv.f1 - pr * 1.15) / 0.07, 2.0)) : 0.0;
  float gran = fbm(uv, ivec2(200), 3, 0.55, 166);
  float h = 0.45 + 0.05 * gran + 0.07 * terr + 0.06 * fbm(uv, ivec2(12), 3, 0.5, 167);
  h += lifted * (0.06 + 0.12 * fl.x) - flakeEdge * 0.1;
  h += mill * 0.08;
  h -= pit * 0.25 - blister * 0.05;
  // colour
  float c1 = fbm(uv, ivec2(6), 4, 0.55, 168), c2 = fbm(uv + 0.3, ivec2(16), 4, 0.5, 169);
  vec3 orange = vec3(0.42, 0.16, 0.045), brown = vec3(0.16, 0.07, 0.03), dark = vec3(0.045, 0.03, 0.02);
  vec3 col = mix(brown, orange, remap(c1 + 0.15 * (terr - lay * 0.5), -0.2, 0.3));
  col = mix(col, dark, remap(c2, 0.12, 0.35));
  col *= 0.8 + 0.25 * step_;
  col = mix(col, orange * 1.15, blister * 0.5);
  col *= 0.85 + 0.3 * remap(gran, -0.5, 0.5);
  vec3 scale = vec3(0.036, 0.037, 0.04) * (1.0 + 0.5 * fbm(uv, ivec2(40), 3, 0.5, 170));
  col = mix(col, scale, mill);
  col = mix(col, orange * 1.1, millEdge * (1.0 - mill) * 0.6);   // fresh rust creeping under scale
  col *= 1.0 - 0.5 * flakeEdge * (1.0 - mill) - 0.5 * pit;
  float r = 0.84 + 0.08 * gran;
  r = mix(r, 0.5, mill);
  r = mix(r, 0.95, sat(pit + flakeEdge * 0.5));
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.5 * pit - 0.3 * flakeEdge;
  return S;
}
#endif

#if LAYER == 8
// ---------------- RUBBLE: loose concrete chunks, stones, pebbles, crumbs and dust ----------------
// Four stacked size classes (chunks 8-15 cm angular + tilted, stones 3-5 cm, gravel 1-2 cm, grit) over a
// dusty base; each piece sits on whatever is below it. Dust collects in the hollows and on top faces.
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float dirtN = fbm(uv, ivec2(4), 5, 0.55, 181);
  float zone = remap(fbm(uv, ivec2(3), 4, 0.55, 190), -0.35, 0.3);         // heaped vs thin
  float h = 0.12 + 0.10 * dirtN + 0.10 * zone + 0.03 * fbm(uv, ivec2(64), 3, 0.5, 182);
  vec3 col = mix(vec3(0.17, 0.15, 0.125), vec3(0.25, 0.225, 0.19), sat(0.5 + dirtN * 1.5));
  col *= 0.9 + 0.2 * remap(noise(uv, ivec2(500), 184), -0.5, 0.5);
  float isStone = 0.0, kind = 0.0; vec3 sid = vec3(0); float rimD = 1.0;
  // grit
  Stone g4 = stones(uv, ivec2(220), 1.0, 0.12, 0.35 + 0.4 * zone, 0.4, 0.2, 185);
  float hg = h + g4.h * 0.05;
  if (hg > h + 0.002){ h = hg; isStone = 1.0; sid = g4.id; kind = 0.0; rimD = g4.e; }
  // gravel
  Stone g3 = stones(uv, ivec2(90), 1.0, 0.1, 0.25 + 0.5 * zone, 0.3, 0.3, 186);
  hg = 0.16 + 0.12 * zone + g3.h * (0.08 + 0.05 * g3.id.z);
  if (hg > h && g3.m > 0.0){ h = hg; isStone = 1.0; sid = g3.id; kind = 1.0; rimD = g3.e; }
  // stones / pebbles (rounded)
  Stone g2 = stones(uv, ivec2(36), 0.95, 0.1, 0.2 + 0.45 * zone, 0.25, 0.35, 187);
  hg = 0.18 + 0.1 * zone + g2.h * (0.16 + 0.12 * g2.id.z);
  if (hg > h && g2.m > 0.0){ h = hg; isStone = 1.0; sid = g2.id; kind = 2.0; rimD = g2.e; }
  // big angular concrete chunks / brick bats, tilted, flat broken faces
  vec2 np = uv * 28.0;
  vec2 w = vec2(gnoise(np, ivec2(28), 188), gnoise(np + 17.0, ivec2(28), 189)) * 0.22 / 14.0
         + vec2(gnoise(np * 4.0, ivec2(112), 197), gnoise(np * 4.0 + 5.0, ivec2(112), 198)) * 0.03 / 14.0;
  Cell c1 = cellE(uv + w, ivec2(14), 0.9, 191);
  float e1 = c1.e - 0.05 - 0.1 * c1.id.y;
  float k1 = step(c1.id.x, 0.2 + 0.35 * zone);
  float prof = sqrt(sat(e1 / 0.07)) * (1.0 - 0.5 * sat(c1.f1 - 0.1));
  vec2 tdir = vec2(cos(c1.id.z * TAU), sin(c1.id.z * TAU));
  float facet = dot(-c1.rel, tdir) * (0.1 + 0.14 * c1.id.y);
  float facN = voronoiE(uv, ivec2(40), 1.0, 192).x;                       // broken faces: facet ridges
  hg = 0.3 + 0.12 * zone + 0.22 * prof + facet + 0.012 * smoothstep(0.0, 0.25, facN) * prof;
  float m1 = k1 * smoothstep(0.0, 14.0 / uSize * 1.2, e1);
  if (hg > h && m1 > 0.0){ h = mix(h, hg, m1); isStone = m1; sid = c1.id; kind = 3.0; rimD = e1; }
  h += 0.008 * noise(uv, ivec2(400), 193);

  // ---- colour of pieces
  vec3 stC = aggPal(sid);
  if (kind > 2.5){
    // concrete chunks (grey, with aggregate speckle) or brick (red-brown) or stone
    float sp = gnoise(uv * 300.0, ivec2(300), 194);
    vec3 conc = mix(vec3(0.33, 0.32, 0.30), vec3(0.42, 0.40, 0.37), sid.y) * (0.85 + 0.3 * sp);
    vec3 brick = mix(vec3(0.24, 0.12, 0.075), vec3(0.32, 0.18, 0.12), sid.y) * (0.85 + 0.25 * sp);
    stC = fract(sid.y * 7.0) < 0.62 ? conc : (fract(sid.y * 7.0) < 0.85 ? brick : stC);
    stC *= 0.9 + 0.15 * smoothstep(0.0, 0.25, facN);
  }
  stC *= 0.75 + 0.35 * sat(rimD * 4.0);                                     // darker towards the rims
  col = mix(col, stC, isStone);
  // contact shadows / damp under pieces, dust on top faces
  float hollow = sat((0.24 - h) * 6.0);
  col *= 1.0 - 0.35 * hollow;
  float dustTop = remap(fbm(uv, ivec2(8), 3, 0.5, 195), -0.1, 0.35) * smoothstep(0.25, 0.5, h);
  col = mix(col, vec3(0.36, 0.34, 0.30), dustTop * 0.45 * isStone);
  float damp = remap(fbm(uv, ivec2(3), 4, 0.5, 196), 0.12, 0.32);
  col *= mix(1.0, 0.62, damp * (1.0 - 0.5 * isStone));
  float r = mix(0.95, 0.82 - 0.08 * sid.z, isStone);
  r = mix(r, 0.97, dustTop * isStone);
  r = mix(r, 0.75, damp * (1.0 - isStone * 0.5));
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.3 * hollow;
  return S;
}
#endif

#if LAYER == 9
// ---------------- TRAVERTINE: pale warm cladding, 1.0 x 0.5 m slabs ----------------------------
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float ry = uv.y * 4.0; float row = floor(ry);
  float rx = uv.x * 2.0 + 0.5 * mod(row, 2.0);
  vec2 bid = vec2(floor(rx), row);
  vec2 bl = vec2(fract(rx) * 1.0, fract(ry) * 0.5);
  float dJ = min(min(bl.x, 1.0 - bl.x), min(bl.y, 0.5 - bl.y));
  vec3 hb = h3(wrapI(ivec2(bid), ivec2(2, 4)), 201);
  vec2 off = vec2(0.0, hb.x * 5.0);
  float joint = 1.0 - smoothstep(0.0012, 0.0012 + texM, dJ);
  float tcN = fbm(uv, ivec2(40), 3, 0.6, 213);
  float tcW = 0.0015 + 0.018 * pow(remap(tcN, 0.05, 0.45), 1.5);
  float tchip = (1.0 - smoothstep(tcW * 0.7, tcW + texM * 0.5, dJ - 0.0012)) * (1.0 - joint);
  vec3 tcr = crackF(uv, ivec2(5), 214, 0.5, 0.12, REP);
  float tcrk = tcr.y * (1.0 - smoothstep(0.0006, 0.0006 + texM, tcr.x)) * (1.0 - joint);
  // sedimentary banding
  vec2 bw = vec2(0.0, 0.015 * fbm(uv + off, ivec2(3, 2), 3, 0.5, 202));
  float band = fbm(uv + off + bw, ivec2(2, 22), 5, 0.6, 203);
  float bandF = fbm(uv + off + bw, ivec2(4, 90), 3, 0.5, 204);
  // pits: elongated horizontally, concentrated in some bands
  float pz = remap(fbm(uv + off + bw, ivec2(1, 10), 3, 0.5, 205), -0.05, 0.3);
  pz *= pz * (0.4 + 0.6 * remap(fbm(uv + off, ivec2(4, 2), 3, 0.5, 212), -0.3, 0.3));
  Vor p1 = voronoi(uv + off * 0.37, ivec2(30, 130), 1.0, 206);
  float pr1 = 0.12 + 0.38 * p1.id.y * p1.id.y;
  float pit1 = (p1.id.x < 0.015 + 0.3 * pz) ? 1.0 - smoothstep(pr1 * 0.5, pr1, p1.f1 + 0.1 * noise(uv, ivec2(300), 207)) : 0.0;
  Vor p2 = voronoi(uv + off * 0.53, ivec2(90, 360), 1.0, 208);
  float pr2 = 0.12 + 0.25 * p2.id.y;
  float pit2 = (p2.id.x < 0.02 + 0.3 * pz) ? 1.0 - smoothstep(pr2 * 0.4, pr2, p2.f1) : 0.0;
  float pit = max(pit1, pit2 * 0.8);
  float h = 0.7 + (hb.y - 0.5) * 0.06 + 0.02 * band + 0.01 * bandF;
  h -= pit * (0.45 + 0.2 * p1.id.z) + joint * 0.4;
  h += 0.008 * noise(uv, ivec2(400), 209);
  h -= tchip * (0.25 + 0.1 * tcN) + tcrk * 0.3;
  vec3 cream = vec3(0.64, 0.58, 0.47), tan = vec3(0.50, 0.43, 0.33), grey = vec3(0.55, 0.53, 0.48);
  vec3 col = mix(cream, tan, remap(band, -0.15, 0.3));
  col = mix(col, grey, remap(bandF, 0.15, 0.45) * 0.5);
  col *= 1.0 + 0.08 * bandF;
  col *= 0.95 + 0.1 * hb.z;
  float grime = sat(exp(-dJ / 0.025) * 0.8 + remap(fbm(uv, ivec2(4), 4, 0.5, 210), 0.15, 0.4) * 0.5);
  grime *= 0.6 + 0.4 * remap(noise(uv, ivec2(40), 211), -0.4, 0.4);
  col *= mix(vec3(1.0), vec3(0.72, 0.66, 0.58), grime);
  col = mix(col, vec3(0.16, 0.13, 0.10), pit * 0.85);
  col = mix(col, vec3(0.20, 0.17, 0.13), joint);
  col = mix(col, col * 1.06 + 0.02, tchip * 0.6);
  col *= 1.0 - 0.6 * tcrk;
  float r = 0.48 + 0.08 * bandF;
  r = mix(r, 0.68, grime * 0.6);
  r = mix(r, 0.92, max(pit, joint));
  r = mix(r, 0.85, tchip);
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.55 * pit - 0.5 * joint - 0.5 * tcrk;
  return S;
}
#endif

#if LAYER == 10
// ---------------- MOSS: cushions, bright tips, dark hollows ------------------------------------
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(6), 3, 0.5, 221), fbm(uv, ivec2(6), 3, 0.5, 222));
  vec3 id1, id2, idt;
  float s1 = smoothVor(uv + wv * 0.03, ivec2(12), 6.0, 223, id1);
  float cush = sat(1.0 - s1 / 1.0);
  float gapZ = remap(fbm(uv, ivec2(5), 3, 0.5, 229), 0.0, 0.3);         // only some cushions part
  float gap = (1.0 - smoothstep(0.05, 0.2, cush)) * gapZ;
  float s2 = smoothVor(uv + wv * 0.01, ivec2(40), 7.0, 224, id2);
  float lump = sat(1.0 - s2 / 0.9);
  // fine shoots: small star tips + fibrous noise
  Vor t = voronoi(uv, ivec2(260), 1.0, 225);
  float tip = pow(sat(1.0 - t.f1 / 0.6), 2.0) * (0.5 + 0.5 * t.id.x);
  float fib = fbm(uv, ivec2(300), 2, 0.6, 226);
  float h = 0.25 + 0.42 * sqrt(cush) * (0.8 + 0.2 * id1.y) + 0.12 * lump + 0.08 * tip + 0.04 * fib;
  h -= gap * 0.15;
  h += 0.06 * fbm(uv, ivec2(4), 3, 0.5, 227);
  float top = remap(h, 0.45, 0.8);
  vec3 hollow = vec3(0.022, 0.026, 0.01), mid = vec3(0.06, 0.10, 0.02), tipC = vec3(0.17, 0.24, 0.035);
  vec3 col = mix(hollow, mid, remap(h, 0.25, 0.6));
  col = mix(col, tipC, top * (0.35 + 0.65 * tip) * (0.5 + 0.5 * id1.z));
  col *= 0.85 + 0.3 * id2.x;
  col *= 0.9 + 0.2 * remap(fib, -0.5, 0.5);
  vec3 c1id = id1;
  float soil = remap(0.36 - h + 0.1 * noise(uv, ivec2(60), 228), 0.0, 0.08);
  col = mix(col, vec3(0.055, 0.042, 0.028), soil);
  // a few browned / dried cushions
  col = mix(col, col * vec3(1.5, 1.1, 0.7), step(0.88, c1id.x) * 0.6);
  float r = 0.95 - 0.04 * tip;
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.3 * gap;
  return S;
}
#endif

#if LAYER == 11
// ---------------- WOOD: weathered grey-brown planks along U ------------------------------------
const float REP = 1.5;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const float NP = 10.0;
  float py = uv.y * NP; float row = floor(py); float fy = py - row;
  int ir = int(row);
  vec3 hr = h3(ivec2(ir, 5), 241);
  float j1 = hr.x, j2 = fract(hr.x + 0.5 + 0.2 * (hr.y - 0.5));
  bool two = hr.z < 0.5;
  float dj = two ? min(pd(uv.x, j1), pd(uv.x, j2)) : pd(uv.x, j1);
  int seg = (two && uv.x >= min(j1, j2) && uv.x < max(j1, j2)) ? 1 : 0;
  vec3 hp = h3(ivec2(ir, seg), 242), hp2 = h3(ivec2(ir, seg), 243);
  float djm = dj * REP, dym = min(fy, 1.0 - fy) * (REP / NP);
  float dEdge = min(djm, dym);
  float gap = 1.0 - smoothstep(0.0015, 0.0015 + texM, dEdge);
  float round_ = sqrt(smoothstep(0.0, 0.008, dEdge - 0.0015));
  // grain
  vec2 o = hp.xy * 9.0;
  float gw = fbm(uv + o, ivec2(2, 6), 4, 0.5, 244);
  float rings = fy * (6.0 + 6.0 * hp.z) + gw * 3.0 + 0.6 * noise(uv + o, ivec2(3, 10), 245);
  float rr = fract(rings);
  float late = smoothstep(0.7, 0.85, rr) * smoothstep(1.0, 0.9, rr);
  float fibre = noise(uv + o, ivec2(6, 400), 246);
  float fibre2 = noise(uv + o, ivec2(12, 900), 247);
  // checks / splits along U
  float chk = 0.0;
  for (int k = 0; k < 2 * uOne; k++){
    vec3 hc = h3(ivec2(ir * 2 + k, seg), 248);
    float yc = 0.2 + 0.6 * hc.x;
    float d = abs(fy - yc - 0.03 * noise(uv, ivec2(4, 10), 249 + k)) * (REP / NP);
    float span = remap(noise(uv + hc.yz, ivec2(3, 10), 251 + k), 0.05 + 0.3 * hc.z, 0.35 + 0.3 * hc.z);
    chk = max(chk, (1.0 - smoothstep(texM * 0.3, texM * 1.3, d)) * span);
  }
  float h = 0.6 + (hp2.x - 0.5) * 0.12 + 0.25 * round_;
  // weathered: soft earlywood eroded, latewood stands proud; raised fibres
  float erosion = 0.5 + 0.5 * hp.x;
  h += late * (0.10 + 0.16 * erosion) + (rr < 0.7 ? -0.05 * erosion * smoothstep(0.0, 0.3, rr) : 0.0) + fibre * 0.06 + fibre2 * 0.03;
  h -= gap * 0.5 + chk * 0.35;
  // nails: joists every 0.5 m, two per plank
  float nx = uv.x * 3.0; float lx = (fract(nx) - 0.5) * 0.5;
  float nyA = (fy - 0.25) * (REP / NP), nyB = (fy - 0.75) * (REP / NP);
  float nd = min(length(vec2(lx, nyA)), length(vec2(lx, nyB)));
  float nail = 1.0 - smoothstep(0.0035, 0.0045, nd);
  float halo = exp(-pow(nd / (0.012 + 0.01 * hp2.y), 2.0));
  h += nail * 0.06;
  // colour: silvered grey where exposed, brown in grooves
  vec3 grey = vec3(0.30, 0.27, 0.235), brown = vec3(0.25, 0.16, 0.095), dark = vec3(0.10, 0.07, 0.045);
  float silver = sat(0.1 + 0.6 * hp.x + 0.4 * fbm(uv, ivec2(4), 3, 0.5, 252));
  vec3 col = mix(brown, grey, silver);
  col *= 0.9 + 0.2 * remap(fibre, -0.6, 0.6);
  col = mix(col, col * 0.72, late * 0.6);
  col *= 0.92 + 0.16 * remap(fibre2, -0.5, 0.5);
  // green algae film in the gaps and along the plank edges
  float algae = sat(exp(-dEdge / 0.012) * remap(fbm(uv, ivec2(8, 3), 3, 0.5, 254), -0.2, 0.3));
  col = mix(col, vec3(0.05, 0.07, 0.03), algae * 0.6);
  col = mix(col, dark, sat(1.0 - round_) * 0.5);
  // water staining: dark tide marks
  float wn = fbm(uv, ivec2(3), 5, 0.55, 253);
  float wet = remap(wn, 0.12, 0.3);
  float wring = exp(-pow((wn - 0.12) / 0.006, 2.0));
  col *= mix(1.0, 0.85, wet) * (1.0 - 0.18 * wring);
  col = mix(col, vec3(0.18, 0.08, 0.035), sat(halo * 0.8));
  col = mix(col, vec3(0.06, 0.055, 0.05), nail);
  col *= 1.0 - 0.7 * gap - 0.6 * chk;
  float r = 0.82 + 0.06 * fibre;
  r = mix(r, 0.7, wet * 0.6);
  r = mix(r, 0.55, nail);
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.6 * gap - 0.4 * chk;
  return S;
}
#endif

#if LAYER == 12
// ---------------- FABRIC: coarse plain-weave hessian / canvas, neutral grey (tinted per vertex) ------
// ~6 mm thread pitch: irregular warp (along V) and weft (along U) with slubs, ply twist, open gaps, stray
// fuzz fibres, a few pulled threads, subtle tide marks and mildew. Mean stays neutral so vTint colours it.
const float REP = 0.6;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const float NT = 96.0;
  vec2 wv = vec2(noise(uv, ivec2(8, 3), 261), noise(uv, ivec2(3, 8), 262)) * (0.6 / NT);
  vec2 p = (uv + wv) * NT;
  vec2 ip = floor(p), fp = p - ip;
  int ix = int(mod(ip.x, NT)), iy = int(mod(ip.y, NT));
  vec3 hx = h3(ivec2(ix, 1), 263), hy = h3(ivec2(1, iy), 264);
  // slubs: thickness variation along each thread
  float slubX = noise(vec2((float(ix) + 0.5) / NT, uv.y), ivec2(int(NT), 14), 265) + 0.5 * noise(vec2((float(ix) + 0.5) / NT, uv.y), ivec2(int(NT), 60), 275);
  float slubY = noise(vec2(uv.x, (float(iy) + 0.5) / NT), ivec2(14, int(NT)), 266) + 0.5 * noise(vec2(uv.x, (float(iy) + 0.5) / NT), ivec2(60, int(NT)), 276);
  float twX = 0.30 + 0.10 * hx.x + 0.09 * slubX;
  float twY = 0.30 + 0.10 * hy.x + 0.09 * slubY;
  float dX = fp.x - 0.5 - (hx.y - 0.5) * 0.18;
  float dY = fp.y - 0.5 - (hy.y - 0.5) * 0.18;
  float profX = sqrt(sat(1.0 - pow(dX / twX, 2.0)));
  float profY = sqrt(sat(1.0 - pow(dY / twY, 2.0)));
  bool warpOver = mod(ip.x + ip.y, 2.0) < 0.5;
  float undX = warpOver ? cos((fp.y - 0.5) * PI) : -cos((fp.y - 0.5) * PI);
  float hX = profX > 0.0 ? 0.45 + 0.25 * profX + 0.22 * undX : 0.0;
  float hY = profY > 0.0 ? 0.45 + 0.25 * profY - 0.22 * undX : 0.0;
  bool onX = hX >= hY;
  float th = max(hX, hY);
  float gap = 1.0 - smoothstep(0.0, 0.12, max(profX, profY));
  // ply twist: diagonal striations along each thread
  float twist = onX ? sin((fp.y * 1.0 + dX * 0.8 + hx.z) * TAU * 3.0) : sin((fp.x * 1.0 + dY * 0.8 + hy.z) * TAU * 3.0);
  float prof = onX ? profX : profY;
  // fuzz: stray fibres lying across the weave
  float al;
  float fuzz = segField(uv, 70, 267, 1.9, 0.0, TAU, texM / REP * 0.5, al);
  float fz = remap(fbm(uv, ivec2(5), 3, 0.5, 268), -0.2, 0.3);
  fuzz *= 0.4 + 0.6 * fz;
  float h = max(th, 0.08) + 0.04 * twist * prof + fuzz * 0.12 + 0.03 * noise(uv, ivec2(600), 269);
  // ---- colour: neutral, per-thread shade, darker in gaps and on the flanks
  float tShade = onX ? hx.z : hy.z;
  vec3 col = vec3(0.60) * (0.88 + 0.24 * tShade);
  col *= 0.86 + 0.14 * twist * prof;
  col *= 0.7 + 0.3 * sat(prof * 1.4);
  col = mix(col, vec3(0.16), gap * 0.9);
  col = mix(col, vec3(0.72), fuzz * 0.5);
  col *= 1.0 + 0.06 * fbm(uv, ivec2(6), 3, 0.5, 270);
  // tide marks + mildew speckle + a greasy smudge (grey so the vertex tint still works)
  float wn = fbm(uv, ivec2(2), 5, 0.55, 271);
  float ring = exp(-pow((wn - 0.1) / 0.01, 2.0));
  col *= 1.0 - 0.07 * remap(wn, 0.1, 0.22) - 0.12 * ring;
  Vor mv = voronoi(uv, ivec2(120), 1.0, 272);
  float mz = remap(fbm(uv, ivec2(3), 3, 0.5, 273), 0.12, 0.35);
  float mild = (mv.id.x < 0.4 * mz) ? 1.0 - smoothstep(0.08, 0.3, mv.f1) : 0.0;
  col *= 1.0 - 0.3 * mild;
  float smudge = remap(fbm(uv + 0.3, ivec2(3), 4, 0.5, 274), 0.2, 0.4);
  col *= 1.0 - 0.15 * smudge;
  float r = 0.9 + 0.05 * fuzz - 0.12 * smudge;
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.4 * gap;
  return S;
}
#endif

#if LAYER == 13
// ---------------- PLASTIC: neutral scuffed plastic / enamel (tinted per vertex) -----------------
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float peel = noise(uv, ivec2(160), 281) * 0.6 + noise(uv, ivec2(320), 282) * 0.4;
  float al;
  float zone = remap(fbm(uv, ivec2(3), 3, 0.5, 286), -0.1, 0.25);
  float s1 = segField(uv, 16, 283, 1.9, 0.3, 0.9, texM / REP * 1.3, al);
  float a1 = al;
  float s2 = segField(uv, 48, 284, 1.9, 0.0, TAU, texM / REP * 1.0, al);
  float scr = max(s1 * zone, s2 * (0.35 + 0.65 * zone));
  float scuff = remap(fbm(uv, ivec2(4, 3), 4, 0.6, 287), 0.1, 0.35);
  float dirt = remap(fbm(uv + 0.4, ivec2(5), 4, 0.5, 288), 0.1, 0.4);
  float h = 0.6 + 0.08 * peel - 0.4 * scr - 0.05 * scuff;
  vec3 col = vec3(0.63);
  col *= 1.0 - 0.07 * scuff;
  col = mix(col, vec3(0.50, 0.49, 0.47), dirt * 0.4);
  col = mix(col, vec3(0.78), scr * 0.45 * step(0.4, a1));                // stress-whitened scratches
  col = mix(col, vec3(0.33, 0.32, 0.31), scr * 0.55 * step(a1, 0.4) * (0.3 + dirt)); // dirt-filled ones
  float r = 0.36 + 0.03 * peel;
  r = mix(r, 0.58, scuff);
  r = mix(r, 0.5, dirt * 0.4);
  r += scr * 0.25;
  S.a = col; S.r = r; S.h = h; S.o = 1.0;
  return S;
}
#endif

#if LAYER == 14
// ---------------- BLACK: soot / void ----------------------------------------------------------
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S;
  S.a = vec3(0.015) * (1.0 + 0.15 * fbm(uv, ivec2(4), 4, 0.5, 291));
  S.r = 1.0; S.h = 0.5; S.o = 1.0;
  return S;
}
#endif

#if LAYER == 15
// ---------------- GROUND_EXT: dry grass thatch, soil, stones -----------------------------------
const float REP = 3.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float soilN = fbm(uv, ivec2(4), 5, 0.55, 301);
  float h = 0.25 + 0.08 * soilN + 0.03 * fbm(uv, ivec2(96), 3, 0.5, 302);
  vec3 col = mix(vec3(0.085, 0.07, 0.05), vec3(0.14, 0.115, 0.08), sat(0.5 + soilN * 1.5));
  float rough = 0.95;
  Vor st = voronoi(uv, ivec2(70), 1.0, 303);
  float sr = 0.2 + 0.2 * st.id.y;
  float stone = (st.id.x < 0.16) ? sqrt(sat(1.0 - pow((st.f1 + 0.1 * noise(uv, ivec2(300), 304)) / sr, 2.0))) : 0.0;
  float hs = 0.24 + 0.22 * stone;
  if (hs > h && stone > 0.0){ h = hs; col = mix(vec3(0.16, 0.15, 0.14), vec3(0.26, 0.24, 0.21), st.id.z); rough = 0.85; }
  float dens = remap(fbm(uv, ivec2(3), 4, 0.5, 305), -0.4, 0.05);
  float greenZ = remap(fbm(uv + 0.37, ivec2(4), 4, 0.5, 306), -0.2, 0.25);
  float flowA = 1.2 * fbm(uv, ivec2(2), 3, 0.5, 307);   // locally combed direction
  for (int k = 0; k < 5 * uOne; k++){
    float al;
    int N = 30 + 12 * k;                                  // blades 6-10 cm long, ~3-4 mm wide
    float b = segField(uv, N, 310 + k * 3, 1.98, flowA * 2.0 + float(k) * 0.35, 1.3, texM / REP * 1.3, al);
    float layerH = 0.40 + 0.07 * float(k) + 0.06 * al;
    float m = smoothstep(0.2, 0.55, b) * step(h1(k, 321) * 0.5, dens + 0.15 * float(k == 0));
    if (m > 0.0 && layerH > h * 0.98){
      vec3 straw = mix(vec3(0.27, 0.22, 0.10), vec3(0.17, 0.13, 0.07), al);
      vec3 green = mix(vec3(0.07, 0.12, 0.025), vec3(0.13, 0.18, 0.045), al);
      vec3 bc = mix(straw, green, greenZ * (0.4 + 0.6 * h1(k, 322)));
      bc *= 0.75 + 0.4 * b;
      col = mix(col, bc, m);
      h = mix(h, layerH + 0.05 * b, m);
      rough = mix(rough, 0.82, m);
    }
  }
  S.a = col; S.r = rough; S.h = h; S.o = 1.0;
  return S;
}
#endif

#if LAYER == 16
// ---------------- BARK: deep-furrowed bark (oak / old pine), lichen ------------------------------
// Elongated corky plates (anisotropic Voronoi, meandering) separated by deep V furrows, cross-checked by
// horizontal splits; fibrous plate faces, reddish furrow floors, crusty grey-green and yellow lichen,
// green algae in the furrows.
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(3, 2), 4, 0.5, 331), fbm(uv, ivec2(3, 2), 4, 0.5, 332));
  vec2 q = uv + vec2(wv.x * 0.04 + 0.01 * noise(uv, ivec2(20, 6), 343) + 0.004 * noise(uv, ivec2(64, 16), 348), wv.y * 0.06);
  vec3 pl = voronoiE(q, ivec2(11, 3), 0.85, 334);
  // plate width ~9 cm, length ~33 cm; e in cell units (x-dominated)
  float fur = pl.x;
  float plate = smoothstep(0.02, 0.2, fur + 0.04 * noise(uv, ivec2(40, 10), 344));
  float vshape = smoothstep(0.0, 0.3, fur + 0.03 * noise(uv, ivec2(90, 20), 349));
  // horizontal splits across plates
  float hs = abs(fract(q.y * 9.0 + pl.z * 3.0 + 0.3 * noise(q, ivec2(11, 3), 342)) - 0.5) / 9.0 * REP;
  float hsplit = (1.0 - smoothstep(0.002, 0.008, hs)) * remap(noise(uv, ivec2(11, 9), 345), -0.1, 0.3) * plate;
  // fibrous / flaky plate faces
  float fib = noise(uv, ivec2(60, 10), 335) * 0.6 + noise(uv, ivec2(140, 20), 336) * 0.4;
  float flake = ridged(uv, ivec2(24, 8), 3, 0.5, 337);
  float h = 0.08 + 0.62 * vshape * (0.8 + 0.2 * pl.z) + 0.1 * plate * (flake - 0.6) + 0.04 * fib * plate;
  h -= hsplit * 0.25;
  h += 0.02 * noise(uv, ivec2(300), 338);
  // ---- colour
  float depth = 1.0 - sat(h / 0.6);
  vec3 face = mix(vec3(0.17, 0.135, 0.10), vec3(0.25, 0.21, 0.165), pl.z) * (0.85 + 0.3 * remap(fib, -0.5, 0.5));
  face = mix(face, vec3(0.30, 0.27, 0.23), remap(flake, 0.7, 0.95) * 0.5);             // weathered grey flakes
  vec3 furC = vec3(0.10, 0.05, 0.03);                                                     // fresh reddish cork deep in the furrows
  vec3 col = mix(face, furC, smoothstep(0.35, 0.9, depth));
  col *= 1.0 - 0.6 * hsplit;
  // lichen: lobed crusty rosettes on the plate faces
  vec3 lid;
  float ls = smoothVor(uv, ivec2(18), 9.0, 339, lid);
  float lz = remap(fbm(uv, ivec2(3), 3, 0.5, 340), -0.15, 0.2);
  float lobe = ls + 0.2 * fbm(uv, ivec2(96), 3, 0.5, 341);
  float lich = (1.0 - smoothstep(0.45 * lz, 0.45 * lz + 0.03, lobe)) * step(lid.x, 0.65) * plate;
  vec3 lc = lid.z < 0.75 ? mix(vec3(0.30, 0.33, 0.26), vec3(0.42, 0.43, 0.35), lid.y) : vec3(0.50, 0.40, 0.10);
  lc *= 0.8 + 0.4 * remap(noise(uv, ivec2(200), 346), -0.5, 0.5);
  col = mix(col, lc, lich * 0.9);
  h += lich * 0.03;
  // green algae film in the furrows on one side
  float alg = smoothstep(0.4, 0.8, depth) * remap(fbm(uv, ivec2(4), 3, 0.5, 347), -0.15, 0.25);
  col = mix(col, vec3(0.05, 0.08, 0.025), alg * 0.75);
  float r = 0.86 + 0.08 * depth - 0.05 * lich + 0.03 * fib;
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.45 * smoothstep(0.5, 1.0, depth) - 0.4 * hsplit;
  return S;
}
#endif

#if LAYER == 17
// ---------------- TILE_GLAZED: 10 cm glazed ceramic wall tiles -------------------------------------
// Sea-green / teal / pale-ochre glaze with per-tile shade, pillowed edges with darker glaze pooling,
// crazing filled with dirt, chipped corners showing buff biscuit, a few missing tiles exposing the combed
// mortar bed, dark dirty grout, rust and limescale drips running down (-V); glossy glaze vs matte dirt.
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const float NT = 10.0;
  vec2 tp = uv * NT; vec2 tid = floor(tp); vec2 tl = (fract(tp) - 0.5) * 0.1;   // metres from tile centre
  ivec2 ti = wrapI(ivec2(tid), ivec2(10));
  vec3 ht = h3(ti, 401), ht2 = h3(ti, 402);
  vec2 ad = 0.05 - abs(tl);                                                        // m to tile edge per axis
  float gw = 0.0012 + 0.0004 * noise(uv, ivec2(20), 403);                          // half grout width
  float de = min(ad.x, ad.y) - gw;
  float grout = 1.0 - smoothstep(0.0, texM * 1.2, de);
  float missing = step(ht.x, 0.035);
  // chips: corners and edges knocked off
  vec2 cq = ad - gw;
  float cornerD = length(max(vec2(0.0), 0.012 - cq)) ;
  float chipN = fbm(uv, ivec2(60), 3, 0.6, 404);
  float cornerChip = step(ht2.x, 0.35) * (1.0 - smoothstep(0.004 + 0.008 * ht2.y, 0.006 + 0.008 * ht2.y, (cq.x + cq.y) + 0.003 * chipN));
  float edgeChip = (1.0 - smoothstep(0.0, 0.002, de - 0.0035 * remap(chipN, 0.15, 0.4)));
  float chip = max(cornerChip * step(0.0, min(cq.x, cq.y) - 0.0), edgeChip) * (1.0 - grout) * (1.0 - missing);
  // pillowed glaze profile + lippage (per-tile tilt / proud)
  float pillow = sqrt(sat(de / 0.004));
  float h = 0.72 + (ht.y - 0.5) * 0.06 + dot(tl, (ht2.yz - 0.5)) * 1.2 + 0.08 * pillow;
  h += 0.006 * noise(uv, ivec2(120), 405);                                         // glaze waviness
  h -= chip * (0.25 + 0.1 * chipN);
  // grout: recessed, sandy
  float gH = 0.45 + 0.05 * noise(uv, ivec2(400), 406);
  h = mix(h, gH, grout);
  // missing tiles: combed adhesive / mortar bed
  float comb = 0.5 + 0.5 * sin((tl.x * cos(ht2.y * 3.0) + tl.y * sin(ht2.y * 3.0)) / 0.006 * TAU * 0.5);
  float bedH = 0.12 + 0.12 * comb * remap(noise(uv, ivec2(50), 407), -0.4, 0.3) + 0.04 * noise(uv, ivec2(300), 408);
  h = mix(h, bedH, missing * (1.0 - grout * 0.0));
  // crazing (only on some tiles strongly)
  vec3 cz = crackF(uv, ivec2(70), 409, 0.5, -1.0, REP);
  float craze = (1.0 - smoothstep(texM * 0.15, texM * 0.7, cz.x)) * (0.12 + 0.5 * step(ht2.z, 0.3)) * (0.5 + 0.5 * remap(noise(uv, ivec2(30), 420), -0.3, 0.3)) * (1.0 - grout) * (1.0 - missing);
  // a few through-cracks across tiles
  vec3 tc = crackF(uv, ivec2(5), 410, 0.6, 0.1, REP);
  float tcrk = tc.y * (1.0 - smoothstep(texM * 0.4, texM * 1.2, tc.x)) * (1.0 - missing);
  h -= tcrk * 0.08;

  // ---- colour
  float pick = fract(ht.z * 3.7);
  vec3 glaze = pick < 0.42 ? vec3(0.055, 0.20, 0.17) : pick < 0.8 ? vec3(0.17, 0.33, 0.25) : vec3(0.46, 0.39, 0.23);
  glaze *= 0.8 + 0.4 * ht.y;
  glaze *= 1.0 + 0.1 * fbm(uv + ht.xy, ivec2(30), 3, 0.5, 411);                    // glaze mottling
  vec3 pool = glaze * vec3(0.55, 0.7, 0.72);                                        // thicker glaze at the rims
  vec3 col = mix(pool, glaze * 1.08, pillow);
  col = mix(col, vec3(0.03, 0.035, 0.03), craze * 0.7);
  col *= 1.0 - 0.6 * tcrk;
  vec3 biscuit = vec3(0.55, 0.47, 0.36) * (0.85 + 0.3 * remap(noise(uv, ivec2(500), 412), -0.5, 0.5));
  col = mix(col, biscuit, chip);
  vec3 groutC = mix(vec3(0.09, 0.08, 0.065), vec3(0.20, 0.18, 0.15), remap(noise(uv, ivec2(40), 413), -0.5, 0.5));
  col = mix(col, groutC, grout);
  vec3 bedC = vec3(0.36, 0.35, 0.32) * (0.8 + 0.3 * comb) * (0.9 + 0.2 * remap(noise(uv, ivec2(300), 414), -0.5, 0.5));
  col = mix(col, bedC, missing * (1.0 - grout));
  // grime film (macro), worse at the bottom of tiles where water sits, and drips running down
  float film = remap(fbm(uv, ivec2(3), 5, 0.6, 415), 0.0, 0.35);
  float lip = exp(-(tl.y + 0.05) / 0.012) * 0.6;
  float drip = 0.0, lime = 0.0;
  vec3 dsrc = h3(ivec2(int(floor(uv.x * 40.0)), 3), 416);
  float dx = (fract(uv.x * 40.0) - 0.5 - (dsrc.y - 0.5) * 0.5) / 40.0 * REP;
  float wN = 0.0015 + 0.004 * remap(noise(uv, ivec2(40, 4), 417), -0.5, 0.5);
  float trail = exp(-pow(dx / wN, 2.0)) * remap(fbm(vec2(uv.x, uv.y + dsrc.z), ivec2(40, 2), 3, 0.5, 418), -0.05 + 0.3 * dsrc.x, 0.25 + 0.3 * dsrc.x);
  if (dsrc.x < 0.1) drip = trail; else if (dsrc.x < 0.22) lime = trail;
  col *= 1.0 - 0.35 * sat(film * 0.6 + lip * film);
  col = mix(col, vec3(0.25, 0.11, 0.04), drip * 0.7);
  col = mix(col, vec3(0.62, 0.61, 0.56), lime * 0.6);

  float r = mix(0.07, 0.12, ht2.y) + 0.03 * noise(uv, ivec2(60), 419);
  r = mix(r, 0.5, sat(film * 0.5 + lip * film) * 0.7);
  r = mix(r, 0.45, craze * 0.5);
  r = mix(r, 0.8, max(chip, lime * 0.8));
  r = mix(r, 0.55, drip * 0.6);
  r = mix(r, 0.93, max(grout, missing));
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.4 * grout - 0.3 * craze - 0.5 * tcrk;
  return S;
}
#endif

#if LAYER == 18
// ---------------- TILE_FLOOR: 20 cm unglazed encaustic floor tiles, cream / grey checker ------------
// Per-tile shade, speckled body, chipped edges + corners, cracked and shattered tiles, loose tiles tilted
// or sunk, a few replaced odd tiles, grime-packed joints, dust along the edges, worn smoother lane along U.
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const float NT = 10.0;
  vec2 tp = uv * NT; vec2 tid = floor(tp); vec2 tl = (fract(tp) - 0.5) * 0.2;
  ivec2 ti = wrapI(ivec2(tid), ivec2(10));
  vec3 ht = h3(ti, 421), ht2 = h3(ti, 422), ht3 = h3(ti, 423);
  vec2 ad = 0.1 - abs(tl);
  float gw = 0.0015 + 0.0006 * noise(uv, ivec2(30), 424);
  float de = min(ad.x, ad.y) - gw;
  float joint = 1.0 - smoothstep(0.0, texM * 1.1, de);
  // edge chips + knocked corners
  float chipN = fbm(uv, ivec2(50), 4, 0.6, 425);
  float chipW = 0.001 + 0.012 * pow(remap(chipN, 0.05, 0.45), 1.5);
  float corner = (ad.x - gw) + (ad.y - gw);
  float cornerChip = step(ht3.x, 0.3) * (1.0 - smoothstep(0.012 + 0.02 * ht3.y, 0.014 + 0.02 * ht3.y, corner + 0.004 * chipN));
  float chip = max(1.0 - smoothstep(chipW * 0.7, chipW + texM * 0.4, de), cornerChip) * (1.0 - joint);
  // tile state: loose/tilted (12%), sunk (6%), cracked (20%), shattered (6%)
  float tilt = step(ht2.x, 0.12);
  float sunk = step(0.12, ht2.x) * step(ht2.x, 0.18);
  float h = 0.7 + (ht.y - 0.5) * 0.03 + tilt * dot(tl, normalize(ht2.yz - 0.5)) * 1.6 - sunk * 0.12;
  // cracks
  float crk = 0.0;
  if (ht3.z < 0.2){
    float a = ht.z * PI; vec2 n = vec2(cos(a), sin(a)); vec2 t = vec2(-n.y, n.x);
    vec2 p0 = (ht2.zy - 0.5) * 0.08;
    float al = dot(tl - p0, t);
    float d = abs(dot(tl - p0, n) + 0.006 * gnoise(vec2(al * 30.0, 1.0), ivec2(64), 426) + 0.0015 * gnoise(vec2(al * 150.0, 3.0), ivec2(256), 427));
    crk = 1.0 - smoothstep(0.0006, 0.0006 + texM * 0.9, d);
    h -= (dot(tl - p0, n) > 0.0 ? 0.03 : 0.0);
  }
  vec3 sh = crackF(uv, ivec2(24), 428, 0.4, -1.0, REP);
  float shat = step(0.2, ht3.z) * step(ht3.z, 0.26);
  crk = max(crk, shat * (1.0 - smoothstep(0.0005, 0.0005 + texM, sh.x)));
  h += shat * (sh.z - 0.5) * 0.08;
  float wear = 0.0;
  float lc = 0.5 + 0.06 * noise(vec2(uv.x, 0.0), ivec2(2, 1), 429);
  float lane = 1.0 - smoothstep(0.15, 0.55, pd(uv.y, lc) * REP + 0.12 * fbm(uv, ivec2(5), 3, 0.5, 430));
  h -= lane * 0.04 * (0.5 + 0.5 * sqrt(sat(de / 0.02)));                           // dished by traffic
  // body texture: pores and speckles
  Vor pv = voronoi(uv, ivec2(400), 1.0, 431);
  float pore = step(pv.id.x, 0.06 + 0.12 * lane) * (1.0 - smoothstep(0.15, 0.35, pv.f1));
  h -= pore * 0.05 + chip * (0.18 + 0.1 * chipN) + crk * 0.25;
  h += 0.008 * noise(uv, ivec2(250), 432);
  float jH = 0.45 + 0.06 * noise(uv, ivec2(300), 433);
  h = mix(h, jH, joint);

  // ---- colour
  bool cream = mod(tid.x + tid.y, 2.0) < 0.5;
  vec3 base = cream ? vec3(0.56, 0.50, 0.40) : vec3(0.30, 0.30, 0.29);
  if (ht.x < 0.06) base = vec3(0.42, 0.36, 0.30);                                     // odd replacement tiles
  base *= 0.9 + 0.2 * ht.y;
  base *= 1.0 + 0.08 * fbm(uv + ht.xz, ivec2(20), 3, 0.5, 434);
  float spk = step(pv.id.y, 0.18) * (1.0 - smoothstep(0.2, 0.45, pv.f1));
  base = mix(base, base * 0.45, spk * 0.6);
  vec3 col = base;
  col = mix(col, col * 0.7 + vec3(0.03, 0.025, 0.02), chip * 0.6);
  col *= 1.0 - 0.7 * crk - 0.4 * pore;
  // grime: in joints, near tile edges, outside the lane; dust
  float grime = remap(fbm(uv, ivec2(4), 5, 0.55, 435), -0.15, 0.3) * (1.0 - 0.6 * lane);
  float edgeG = exp(-max(de, 0.0) / 0.006) * (0.5 + 0.5 * grime);
  col *= 1.0 - 0.35 * grime - 0.3 * edgeG;
  float dust = remap(fbm(uv + 0.5, ivec2(6), 4, 0.5, 436), 0.15, 0.4) * (1.0 - lane);
  col = mix(col, vec3(0.34, 0.31, 0.27), dust * 0.4);
  vec3 jc = mix(vec3(0.07, 0.06, 0.05), vec3(0.16, 0.14, 0.11), remap(noise(uv, ivec2(80), 437), -0.5, 0.5));
  col = mix(col, jc, joint);
  float damp = remap(fbm(uv, ivec2(3), 4, 0.55, 438), 0.18, 0.3);
  col *= mix(1.0, 0.75, damp);

  float r = 0.72 + 0.06 * ht.z;
  r = mix(r, 0.45, lane * 0.8);
  r = mix(r, 0.9, max(dust, edgeG * 0.5));
  r = mix(r, 0.35, damp * 0.8);
  r = mix(r, 0.93, max(joint, chip));
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.45 * joint - 0.5 * crk - 0.3 * pore;
  return S;
}
#endif

#if LAYER == 19
// ---------------- PLASTER_PEEL: painted lime plaster peeling in layers ---------------------------
// Faded ochre / cream distemper over white lime plaster over grey sand render. Paint breaks into curled
// flakes (lifted edges with real height and dark gaps beneath) around bare patches; blisters; plaster
// lost in places down to the render (broken edge step); water tide marks and streaks running down (-V).
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(6), 3, 0.5, 441), fbm(uv, ivec2(6), 3, 0.5, 442));
  // paint loss field (low values = paint present)
  float pN = fbm(uv + wv * 0.03, ivec2(4), 6, 0.6, 443) + 0.12 * fbm(uv, ivec2(40), 3, 0.5, 444);
  float tP = 0.10;
  float paint = 1.0 - smoothstep(tP - 0.004, tP, pN);
  float nearEdge = sat(1.0 - (tP - pN) / 0.1);                                    // inside paint, near a bare patch
  // alligatored paint: flakes (cells ~2.5 cm) with lifted, curled rims near the bare patches
  Cell fc = cellE(uv + wv * 0.01, ivec2(80), 0.9, 445);
  float crackP = (1.0 - smoothstep(0.02, 0.06, fc.e)) * smoothstep(0.3, 0.9, nearEdge + 0.25 * fc.id.x) * paint;
  float curl = paint * nearEdge * nearEdge * (1.0 - smoothstep(0.0, 0.3, fc.e)) * (0.5 + 0.5 * fc.id.y);
  // plaster loss (deeper): render exposed
  float lN = fbm(uv + wv * 0.05, ivec2(3), 6, 0.6, 446) + 0.08 * fbm(uv, ivec2(48), 3, 0.5, 447);
  float tL = 0.14;
  float render = smoothstep(tL, tL + 0.004, lN) * (1.0 - paint);
  float plEdge = exp(-pow((lN - tL) / 0.01, 2.0)) * (1.0 - paint);
  // blisters
  Vor bv = voronoi(uv, ivec2(40), 1.0, 448);
  float bz = remap(fbm(uv, ivec2(5), 3, 0.5, 449), 0.1, 0.35);
  float blis = (bv.id.x < 0.5 * bz) ? sqrt(sat(1.0 - bv.f1 / (0.2 + 0.25 * bv.id.y))) : 0.0;
  blis *= paint * (1.0 - nearEdge);
  float blisBurst = blis * step(0.7, bv.id.z) * (1.0 - smoothstep(0.0, 0.25, bv.f1));
  // ---- height
  float sandR = fbm(uv, ivec2(300), 2, 0.5, 450);
  float hRender = 0.12 + 0.06 * fbm(uv, ivec2(20), 3, 0.5, 451) + 0.04 * sandR;
  float hPlaster = 0.5 + 0.04 * fbm(uv, ivec2(10), 4, 0.5, 452) + 0.01 * sandR;
  float h = mix(hPlaster, hRender, render);
  h += plEdge * 0.06 * remap(noise(uv, ivec2(80), 453), -0.5, 0.5);               // ragged broken edge
  float hp = hPlaster + 0.03 + 0.22 * curl + 0.09 * blis - 0.05 * crackP - 0.1 * blisBurst;
  h = mix(h, hp, paint);
  // ---- colour
  float hue = remap(fbm(uv, ivec2(2), 3, 0.5, 454), -0.3, 0.3);
  vec3 paintC = mix(vec3(0.58, 0.44, 0.24), vec3(0.62, 0.56, 0.43), hue);
  float chalk = remap(fbm(uv, ivec2(8), 4, 0.6, 455), 0.0, 0.35);                  // faded, chalky
  paintC = mix(paintC, vec3(0.66, 0.62, 0.54), chalk * 0.55);
  paintC *= 0.92 + 0.12 * remap(noise(uv, ivec2(160), 456), -0.5, 0.5);
  vec3 plasterC = vec3(0.68, 0.66, 0.61) * (0.9 + 0.15 * remap(fbm(uv, ivec2(30), 3, 0.5, 457), -0.4, 0.4));
  vec3 renderC = vec3(0.30, 0.29, 0.27) * (0.8 + 0.4 * remap(sandR, -0.5, 0.5));
  vec3 col = mix(plasterC, renderC, render);
  col *= 1.0 - 0.25 * plEdge;
  col = mix(col, paintC, paint);
  // shadow gap under curled flakes, dirt in the craquelure
  float under = (1.0 - paint) * smoothstep(0.0, 0.015, tP + 0.015 - pN) * 0.6;
  col *= 1.0 - under * 0.5 - crackP * 0.45;
  col = mix(col, paintC * 0.85, curl * 0.3);
  // water damage: brown tide marks with sharp tops and streaks running down
  float wn = fbm(uv + vec2(0.0, 0.02 * noise(uv, ivec2(10, 2), 458)), ivec2(3, 2), 5, 0.6, 459);
  float wet = remap(wn, 0.1, 0.2);
  float tide = exp(-pow((wn - 0.1) / 0.006, 2.0));
  float streak = remap(fbm(uv, ivec2(28, 2), 4, 0.6, 460), 0.1, 0.4) * remap(fbm(uv, ivec2(3, 1), 3, 0.5, 461), -0.1, 0.3);
  col *= mix(vec3(1.0), vec3(0.78, 0.72, 0.62), sat(wet * 0.7 + streak * 0.6));
  col = mix(col, vec3(0.30, 0.22, 0.13), tide * 0.4);
  // grime
  col *= 1.0 - 0.15 * remap(fbm(uv + 0.4, ivec2(4), 4, 0.5, 462), 0.0, 0.4);
  float r = mix(0.9, 0.82, paint);
  r = mix(r, 0.96, render);
  r = mix(r, 0.75, wet * 0.5);
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.5 * under - 0.4 * crackP - 0.3 * plEdge;
  return S;
}
#endif

#if LAYER == 20
// ---------------- BRICK: old soft red / brown stock brick, stretcher bond -----------------------
// 215 x 65 mm bricks + 10 mm joints (6 x 18 per 1.35 m repeat). Per-brick clay colour + firing flash,
// sandy pitted faces, worn arrises, spalled faces (frost) with fresh orange cores, recessed crumbly sandy
// mortar, soot patches, white salt bloom, remnants of the plaster that once covered it.
const float REP = 1.35;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const float NC = 18.0, NB = 6.0;
  float cy = uv.y * NC; float row = floor(cy);
  float cx = uv.x * NB + 0.5 * mod(row, 2.0);
  vec2 bid = vec2(floor(cx), row);
  vec2 bl = vec2(fract(cx) * 0.225, fract(cy) * 0.075);                            // metres inside the brick cell
  ivec2 bi = wrapI(ivec2(bid), ivec2(6, 18));
  vec3 hb = h3(bi, 471), hb2 = h3(bi, 472), hb3 = h3(bi, 473);
  float jw = 0.005 + 0.0015 * noise(uv, ivec2(30), 474);                           // half joint
  vec2 ad = min(bl, vec2(0.225, 0.075) - bl);
  float wearW = 0.002 + 0.008 * remap(fbm(uv, ivec2(40), 3, 0.6, 475), -0.2, 0.4);
  float de = min(ad.x, ad.y) - jw;
  float face = smoothstep(0.0, wearW, de + 0.001 * noise(uv, ivec2(120), 476));
  float joint = 1.0 - smoothstep(-texM * 0.5, texM * 0.5, de);
  // frost-spalled faces
  float spN = fbm(uv + hb.xy, ivec2(16, 30), 4, 0.6, 477);
  float spall = step(hb2.x, 0.22) * smoothstep(0.02, 0.04, spN + 0.15 * (hb2.y - 0.5)) * face;
  float spD = spall * (0.12 + 0.18 * sat((spN - 0.04) * 4.0));
  // face texture: sandy, pitted, creased (moulding folds)
  Vor pv = voronoi(uv, ivec2(260), 1.0, 478);
  float pit = step(pv.id.x, 0.08) * (1.0 - smoothstep(0.1, 0.35, pv.f1));
  float sand = fbm(uv, ivec2(500), 2, 0.5, 479);
  float crease = (1.0 - smoothstep(0.0, 0.06, abs(noise(uv + hb.xz, ivec2(12, 40), 480)))) * step(0.6, hb3.x);
  float h = 0.55 + 0.28 * sqrt(face) + (hb.z - 0.5) * 0.05 + 0.03 * fbm(uv + hb.yz, ivec2(24, 60), 3, 0.5, 481);
  h += 0.015 * sand - pit * 0.06 - crease * 0.03 - spD;
  // mortar: recessed 6-10 mm, eroded unevenly, coarse sand
  float mN = fbm(uv, ivec2(40, 80), 3, 0.6, 482);
  float mH = 0.18 + 0.12 * remap(mN, -0.4, 0.4) + 0.05 * fbm(uv, ivec2(400), 2, 0.5, 483);
  Stone ms = stones(uv, ivec2(420), 1.0, 0.15, 0.5, 0.3, 0.3, 484);
  mH += ms.h * 0.05;
  h = mix(mH, h, face);
  // plaster remnants stuck to the wall
  float remN = fbm(uv, ivec2(5), 5, 0.6, 485) + 0.05 * noise(uv, ivec2(60), 486);
  float rem = smoothstep(0.27, 0.285, remN);
  float remEdge = exp(-pow((remN - 0.278) / 0.008, 2.0));
  h = max(h, rem * (0.88 + 0.04 * sand));
  // ---- colour
  vec3 clay = hb.y < 0.45 ? vec3(0.26, 0.115, 0.075) : hb.y < 0.72 ? vec3(0.30, 0.165, 0.11)
            : hb.y < 0.86 ? vec3(0.15, 0.085, 0.07) : vec3(0.35, 0.25, 0.16);
  clay *= 0.85 + 0.3 * hb2.z;
  float flash = smoothstep(0.6, 1.0, (bl.x / 0.225) * (hb3.y > 0.5 ? 1.0 : -1.0) + (hb3.y > 0.5 ? 0.0 : 1.0)) * hb3.z;
  clay = mix(clay, clay * vec3(0.55, 0.5, 0.55), flash * 0.6);                    // darker fire flash at one end
  clay *= 1.0 + 0.15 * fbm(uv + hb.xy, ivec2(30, 60), 3, 0.5, 487);
  clay *= 0.9 + 0.2 * remap(sand, -0.5, 0.5);
  clay = mix(clay, vec3(0.30, 0.26, 0.23), 0.3 * remap(fbm(uv, ivec2(6), 4, 0.5, 492), -0.3, 0.4));   // dusty weathered film
  vec3 col = clay;
  col = mix(col, vec3(0.45, 0.22, 0.11) * (0.85 + 0.3 * remap(sand, -0.5, 0.5)), spall * 0.8);   // fresh cores
  col *= 1.0 - 0.5 * pit - 0.2 * crease;
  col *= 0.75 + 0.25 * face;
  vec3 mortC = vec3(0.42, 0.39, 0.33) * (0.8 + 0.4 * remap(mN, -0.5, 0.5));
  mortC = mix(mortC, aggPal(ms.id) * 1.1, ms.m * 0.6);
  col = mix(mortC, col, face);
  // soot, salt bloom, damp
  float soot = remap(fbm(uv, ivec2(3, 2), 5, 0.6, 488), 0.12, 0.34);
  col *= mix(1.0, 0.35, soot);
  float salt = remap(fbm(uv + 0.3, ivec2(4), 5, 0.6, 489), 0.05, 0.28);
  salt *= 0.5 + 0.5 * remap(noise(uv, ivec2(200), 490), -0.4, 0.4);
  salt = sat(salt + (1.0 - face) * salt * 0.8);
  col = mix(col, vec3(0.66, 0.65, 0.62), salt * 0.7 * (1.0 - soot * 0.5));
  float damp = remap(fbm(uv, ivec2(3), 4, 0.55, 491), 0.15, 0.3);
  col *= mix(1.0, 0.72, damp);
  vec3 remC = vec3(0.58, 0.56, 0.52) * (0.9 + 0.15 * remap(sand, -0.5, 0.5));
  col = mix(col, remC, rem);
  col *= 1.0 - 0.35 * remEdge;
  float r = 0.88 - 0.06 * face + 0.05 * pit;
  r = mix(r, 0.97, max(salt, 1.0 - face));
  r = mix(r, 0.72, damp * 0.6);
  r = mix(r, 0.93, rem);
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.4 * (1.0 - face) - 0.3 * pit;
  return S;
}
#endif

#if LAYER == 21
// ---------------- MOSAIC: field of small irregular tesserae (~18 mm) ----------------------------
// Low-jitter Voronoi gives hand-cut, slightly irregular stones; each stone has its own colour (cream,
// gold smalti, black, deep red, a few grey-blue), its own tilt and chamfered edges; a few are missing
// (dirty mortar bed). Mean is a warm neutral so a per-vertex tint can push the field.
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  const int NT = 56;
  vec2 wv = vec2(noise(uv, ivec2(6), 501), noise(uv, ivec2(6), 502)) * 0.012;      // gentle flow of the rows
  Cell c = cellE(uv + wv, ivec2(NT), 0.42, 503);
  float cellM = REP / float(NT);
  float gw = 0.06 + 0.04 * c.id.z + 0.03 * noise(uv, ivec2(200), 504);             // half grout (cell units)
  float e = c.e - gw;
  float missing = step(c.id.x, 0.025);
  float top = smoothstep(0.0, 0.08, e);
  float stoneM = smoothstep(0.0, float(NT) / uSize, e) * (1.0 - missing);
  vec2 tdir = (h3(ivec2(c.id.xy * 1000.0), 505).xy - 0.5);
  float h = 0.62 + (c.id.y - 0.5) * 0.08 + dot(-c.rel, tdir) * 0.12 + 0.12 * sqrt(top);
  // stone surface: hand-cut, slightly faceted / pitted
  float surfN = noise(uv, ivec2(300), 506);
  h += 0.02 * surfN;
  float gH = 0.3 + 0.05 * noise(uv, ivec2(400), 507);
  h = mix(gH, h, stoneM);
  h = mix(h, 0.18 + 0.05 * fbm(uv, ivec2(200), 2, 0.5, 508), missing * (1.0 - stoneM * 0.0) * smoothstep(-0.1, 0.0, c.e));
  // ---- colour: palette pick (cream 40%, gold 16%, black 18%, deep red 18%, grey-blue 8%)
  vec2 cc = uv + wv + c.rel / float(NT);                                            // tessera centre
  float z1 = fbm(cc, ivec2(5), 3, 0.5, 512), z2 = fbm(cc + 0.37, ivec2(4), 3, 0.5, 513), z3 = fbm(cc, ivec2(3), 3, 0.5, 514);
  float pk = c.id.y < 0.12 ? 0.6 + c.id.y : 0.2 + 0.1 * c.id.y;                     // ground: cream, a few black / blue
  if (z1 > 0.16) pk = 0.8 + 0.1 * c.id.y;                                            // red fields
  if (z2 > 0.2) pk = 0.45 + 0.08 * c.id.y;                                           // gold fields
  if (abs(z3) < 0.022 || abs(z1 - 0.16) < 0.012) pk = 0.65;                          // black outline bands
  if (c.id.z < 0.04) pk = 0.93;
  vec3 cream = vec3(0.60, 0.53, 0.41), gold = vec3(0.62, 0.42, 0.12), blk = vec3(0.035, 0.032, 0.03);
  vec3 red = vec3(0.30, 0.05, 0.035), blu = vec3(0.20, 0.24, 0.26);
  vec3 tc = pk < 0.4 ? cream : pk < 0.56 ? gold : pk < 0.74 ? blk : pk < 0.92 ? red : blu;
  float isGold = (pk >= 0.4 && pk < 0.56) ? 1.0 : 0.0;
  tc *= 0.82 + 0.3 * c.id.z;
  tc *= 1.0 + 0.12 * surfN;
  // gold smalti: leaf worn through in places to the green-brown glass
  tc = mix(tc, vec3(0.12, 0.11, 0.06), isGold * remap(noise(uv, ivec2(150), 509), 0.1, 0.45));
  vec3 col = tc;
  col *= 0.8 + 0.2 * top;
  vec3 groutC = mix(vec3(0.12, 0.11, 0.09), vec3(0.24, 0.22, 0.19), remap(noise(uv, ivec2(60), 510), -0.5, 0.5));
  col = mix(groutC, col, stoneM);
  // grime film + dust caught in the joints
  float grime = remap(fbm(uv, ivec2(4), 5, 0.6, 511), -0.1, 0.35);
  col *= 1.0 - 0.3 * grime;
  col = mix(col, vec3(0.30, 0.28, 0.24), (1.0 - stoneM) * grime * 0.4);
  float r = mix(0.35 - 0.2 * isGold, 0.9, 1.0 - stoneM);
  r += 0.25 * grime * stoneM;
  S.a = col; S.r = sat(r); S.h = h;
  S.o = 1.0 - 0.45 * (1.0 - stoneM);
  return S;
}
#endif

#if LAYER == 22
// ---------------- TERRAZZO: ground cement floor with marble chips, brass strips every 1.2 m -------
// Three chip sizes (25-40 mm, 8-15 mm, 3-6 mm) of white / black / verona red / verde / siena / grey marble
// and river pebbles, ground flush; matrix eroded slightly below the chips, popped-out chip pits, cracks
// (often along the strips), tarnished brass divider strips, worn semi-gloss with dull dusty margins.
const float REP = 2.4;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  // brass strips: 1.2 m grid (2 per repeat), 3 mm wide
  vec2 gp = fract(uv * 2.0 + 0.5) - 0.5;
  float ds = min(abs(gp.x), abs(gp.y)) * 1.2;                                        // m to the strip centre
  float strip = 1.0 - smoothstep(0.002, 0.002 + texM, ds);
  // chips
  Stone c1 = stones(uv, ivec2(80), 1.0, 0.1, 0.6, 0.35, 0.0, 521);
  Stone c2 = stones(uv, ivec2(200), 1.0, 0.1, 0.75, 0.3, 0.0, 522);
  Stone c3 = stones(uv, ivec2(420), 1.0, 0.15, 0.7, 0.2, 0.0, 523);
  float m = max(max(c1.m, c2.m * (1.0 - c1.m)), c3.m * (1.0 - c1.m) * (1.0 - c2.m));
  vec3 id = c1.m > 0.5 ? c1.id : (c2.m > 0.5 ? c2.id : c3.id);
  float big = c1.m;
  // popped-out chips (pits) and wear
  float popped = step(fract(id.x * 17.0), 0.04) * m;
  float lc = 0.5 + 0.08 * noise(vec2(uv.x, 0.0), ivec2(2, 1), 524);
  float lane = 1.0 - smoothstep(0.2, 0.8, pd(uv.y, lc) * REP + 0.15 * fbm(uv, ivec2(5), 3, 0.5, 525));
  // cracks: along strips and across panels
  vec3 cr = crackF(uv, ivec2(4), 526, 0.5, 0.1, REP);
  float crk = cr.y * (1.0 - smoothstep(0.0006, 0.0006 + texM, cr.x));
  float crNear = cr.y * exp(-cr.x / 0.004);
  float h = 0.7 - (1.0 - m) * 0.06 * (0.5 + lane) + 0.01 * noise(uv, ivec2(600), 527);
  h -= popped * 0.35 + crk * 0.3;
  h = mix(h, 0.72, strip);
  h -= lane * 0.02;
  // ---- colour
  vec3 matrix = mix(vec3(0.42, 0.40, 0.36), vec3(0.50, 0.48, 0.44), remap(fbm(uv, ivec2(6), 4, 0.5, 528), -0.4, 0.4));
  matrix *= 0.9 + 0.2 * remap(noise(uv, ivec2(700), 529), -0.5, 0.5);
  float pk = id.y;
  vec3 chipC = pk < 0.3 ? vec3(0.72, 0.70, 0.66) : pk < 0.45 ? vec3(0.04, 0.04, 0.04) : pk < 0.58 ? vec3(0.42, 0.14, 0.09)
             : pk < 0.68 ? vec3(0.10, 0.20, 0.13) : pk < 0.8 ? vec3(0.55, 0.40, 0.18) : pk < 0.92 ? vec3(0.30, 0.30, 0.29) : vec3(0.35, 0.25, 0.20);
  chipC *= 0.8 + 0.35 * id.z;
  // veining / grain inside the big chips
  float vein = noise(uv + id.xy, ivec2(160), 530);
  chipC *= 1.0 + 0.25 * vein * big;
  vec3 col = mix(matrix, chipC, m);
  col = mix(col, vec3(0.08, 0.07, 0.06), popped * 0.8);
  vec3 brass = mix(vec3(0.36, 0.25, 0.09), vec3(0.62, 0.45, 0.18), lane * 0.7 + 0.2 * remap(noise(uv, ivec2(80), 531), -0.5, 0.5));
  col = mix(col, brass, strip);
  col *= 1.0 - 0.7 * crk - 0.15 * crNear;
  // dirt: dull margins, damp patches, dust
  float dirt = remap(fbm(uv, ivec2(3), 5, 0.55, 532), -0.1, 0.3) * (1.0 - lane);
  col *= 1.0 - 0.25 * dirt;
  float dust = remap(fbm(uv + 0.6, ivec2(5), 4, 0.5, 533), 0.15, 0.4) * (1.0 - lane);
  col = mix(col, vec3(0.42, 0.39, 0.34), dust * 0.4);
  float r = 0.32 - 0.12 * lane + 0.05 * (1.0 - m);
  r = mix(r, 0.75, max(dirt * 0.5, dust));
  r = mix(r, 0.4, strip);
  r = mix(r, 0.92, max(popped, crk));
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.5 * popped - 0.5 * crk;
  return S;
}
#endif

#if LAYER == 23
// ---------------- GRAVEL: loose pebbles and broken stone, 0.5-6 cm, dust between -----------------
// Four stacked size classes; the two larger mix rounded river pebbles with angular broken stone (flat
// tilted facets). Pebbles sit on each other (max stacking); pale dust settles in the hollows.
const float REP = 1.5;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float zone = remap(fbm(uv, ivec2(3), 4, 0.55, 541), -0.35, 0.3);
  float h = 0.08 + 0.08 * zone + 0.03 * fbm(uv, ivec2(60), 3, 0.5, 542);
  float isS = 0.0, rim = 1.0, ang = 0.0; vec3 sid = vec3(0.5);
  // 0.5-1 cm grit
  Stone s4 = stones(uv, ivec2(200), 1.0, 0.08, 0.75, 0.3, 0.3, 543);
  float hg = 0.1 + 0.07 * zone + s4.h * 0.06;
  if (hg > h && s4.m > 0.0){ h = mix(h, hg, s4.m); isS = s4.m; sid = s4.id; rim = s4.e; }
  // 1-2 cm
  Stone s3 = stones(uv, ivec2(90), 1.0, 0.08, 0.7, 0.3, 0.3, 544);
  hg = 0.12 + 0.07 * zone + s3.h * (0.1 + 0.05 * s3.id.z);
  if (hg > h && s3.m > 0.0){ h = mix(h, hg, s3.m); isS = max(isS, s3.m); sid = s3.id; rim = s3.e; }
  // 2-3.5 cm
  Cell c2 = cellE(uv + vec2(noise(uv, ivec2(110), 545), noise(uv, ivec2(110), 546)) * 0.004, ivec2(48), 1.0, 547);
  float e2 = c2.e - 0.05 - 0.1 * c2.id.y;
  float angular2 = step(0.6, c2.id.z);
  float d2 = angular2 > 0.5 ? sqrt(sat(e2 / 0.08)) : sqrt(sat(e2 / (0.25 + 0.15 * c2.id.x)) * (2.0 - sat(e2 / (0.25 + 0.15 * c2.id.x))));
  float t2 = angular2 * dot(-c2.rel, vec2(cos(c2.id.x * TAU), sin(c2.id.x * TAU))) * 0.12;
  float m2 = step(c2.id.x, 0.35 + 0.5 * zone) * smoothstep(0.0, 48.0 / uSize * 1.2, e2);
  hg = 0.14 + 0.06 * zone + (0.2 + 0.08 * c2.id.y) * d2 + t2;
  if (hg > h && m2 > 0.0){ h = mix(h, hg, m2); isS = max(isS, m2); sid = c2.id; rim = e2; ang = angular2; }
  // 3.5-6 cm
  Cell c1 = cellE(uv + vec2(noise(uv, ivec2(60), 548), noise(uv, ivec2(60), 549)) * 0.008, ivec2(24), 1.0, 550);
  float e1 = c1.e - 0.06 - 0.12 * c1.id.y;
  float angular1 = step(0.55, c1.id.z);
  float rr1 = 0.25 + 0.15 * c1.id.x;
  float d1 = angular1 > 0.5 ? sqrt(sat(e1 / 0.07)) * (1.0 - 0.3 * sat(c1.f1 - 0.2)) : sqrt(sat(e1 / rr1) * (2.0 - sat(e1 / rr1)));
  float t1 = angular1 * dot(-c1.rel, vec2(cos(c1.id.x * TAU), sin(c1.id.x * TAU))) * 0.14;
  float m1 = step(c1.id.x, 0.25 + 0.45 * zone) * smoothstep(0.0, 24.0 / uSize * 1.2, e1);
  hg = 0.16 + 0.05 * zone + (0.32 + 0.12 * c1.id.y) * d1 + t1;
  if (hg > h && m1 > 0.0){ h = mix(h, hg, m1); isS = max(isS, m1); sid = c1.id; rim = e1; ang = angular1; }
  h += 0.006 * noise(uv, ivec2(500), 551);
  // ---- colour
  vec3 st = aggPal(sid);
  st = mix(st, vec3(0.55, 0.53, 0.49) * (0.8 + 0.4 * sid.z), step(0.85, fract(sid.x * 5.3)));   // pale limestone
  float speck = noise(uv, ivec2(400), 552);
  st *= 0.85 + 0.3 * remap(speck, -0.5, 0.5) * (0.4 + 0.6 * ang);
  st *= 0.72 + 0.32 * sat(rim * 5.0);
  vec3 dustC = mix(vec3(0.26, 0.24, 0.21), vec3(0.36, 0.33, 0.29), remap(noise(uv, ivec2(80), 553), -0.5, 0.5));
  vec3 col = mix(dustC, st, isS);
  float hollow = sat((0.22 - h) * 5.0);
  col *= 1.0 - 0.3 * hollow * isS;
  float dustOn = remap(fbm(uv, ivec2(6), 3, 0.5, 554), 0.0, 0.4) * isS;
  col = mix(col, dustC * 1.1, dustOn * 0.35);
  float damp = remap(fbm(uv, ivec2(3), 4, 0.5, 555), 0.15, 0.32);
  col *= mix(1.0, 0.6, damp);
  float r = mix(0.95, 0.7 - 0.15 * (1.0 - ang) * (1.0 - dustOn), isS);
  r = mix(r, 0.45, damp * 0.8);
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.35 * hollow;
  return S;
}
#endif

#if LAYER == 24
// ---------------- SOIL: dark damp earth, roots, twigs, leaf mould, small stones ------------------
// Crumbly clod relief, meandering exposed roots (raised, pale-brown with dark sides), scattered twigs,
// decayed leaf fragments with veins, small stones half-buried, damp glossy hollows vs dry crumb tops.
const float REP = 1.5;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec3 cid;
  float clod = smoothVor(uv, ivec2(30), 6.0, 561, cid);
  vec3 cid2;
  float crumb = smoothVor(uv, ivec2(120), 7.0, 562, cid2);
  float macro = fbm(uv, ivec2(3), 5, 0.55, 563);
  float h = 0.25 + 0.12 * macro + 0.12 * sat(1.0 - clod) + 0.06 * sat(1.0 - crumb) + 0.03 * fbm(uv, ivec2(250), 2, 0.5, 564);
  // damp: low areas darker + glossy
  float damp = sat(remap(fbm(uv + 0.3, ivec2(3), 4, 0.5, 565), -0.05, 0.25) + (0.3 - h) * 2.0);
  vec3 col = mix(vec3(0.05, 0.042, 0.033), vec3(0.10, 0.08, 0.062), sat(h * 2.0 - 0.3));
  col *= 0.85 + 0.3 * cid2.x;
  col *= mix(1.0, 0.6, damp);
  float r = mix(0.95, 0.55, damp);
  // leaf mould: flat decayed leaf fragments with veins
  Cell lf = cellE(uv + 0.01 * vec2(noise(uv, ivec2(40), 566), noise(uv, ivec2(40), 567)), ivec2(22), 1.0, 568);
  float leafM = step(lf.id.x, 0.35) * smoothstep(0.02, 0.05, lf.e - 0.08 * lf.id.y);
  vec2 la = vec2(cos(lf.id.z * TAU), sin(lf.id.z * TAU));
  float midrib = exp(-pow(dot(lf.rel, vec2(-la.y, la.x)) / 0.02, 2.0));
  float side = abs(fract(dot(lf.rel, la) * 8.0 + abs(dot(lf.rel, vec2(-la.y, la.x))) * 6.0) - 0.5);
  float veins = max(midrib, (1.0 - smoothstep(0.0, 0.08, side)) * 0.6);
  float holes = step(0.2, fbm(uv, ivec2(60), 3, 0.5, 569));
  leafM *= 1.0 - holes;
  vec3 leafC = mix(vec3(0.10, 0.06, 0.03), vec3(0.20, 0.12, 0.05), lf.id.y) * (0.9 + 0.2 * veins);
  float hl = 0.3 + 0.1 * macro + 0.02 * veins;
  if (leafM > 0.0 && hl > h - 0.1){ h = mix(h, hl, leafM); col = mix(col, leafC * mix(1.0, 0.7, damp), leafM); r = mix(r, mix(0.8, 0.4, damp), leafM); }
  // small stones, half buried
  Stone ss = stones(uv, ivec2(70), 1.0, 0.15, 0.12, 0.35, 0.3, 570);
  float hs = 0.25 + 0.1 * macro + ss.h * 0.14;
  if (hs > h && ss.m > 0.0){ h = mix(h, hs, ss.m); col = mix(col, aggPal(ss.id) * 0.75, ss.m); r = mix(r, 0.7, ss.m); }
  // twigs: straight segments, a few mm thick
  float al;
  float tw = segField(uv, 6, 571, 1.5, 0.0, TAU, 0.0035, al);
  float twig = smoothstep(0.15, 0.6, tw);
  float ht = 0.42 + 0.08 * macro + 0.1 * tw;
  if (twig > 0.0 && ht > h){ h = mix(h, ht, twig); col = mix(col, mix(vec3(0.16, 0.12, 0.08), vec3(0.28, 0.24, 0.19), al) * (0.7 + 0.3 * tw), twig); r = mix(r, 0.8, twig); }
  // roots: meandering raised strands
  vec2 rc = isoCrack(uv, ivec2(3), 4, 572, REP);
  float rw = 0.002 + 0.003 * remap(noise(uv, ivec2(20), 573), -0.5, 0.5);
  float rootMask = remap(fbm(uv, ivec2(4), 3, 0.5, 574), -0.1, 0.15);
  float root = (1.0 - smoothstep(rw, rw + texM, rc.x)) * rootMask;
  float rootP = sqrt(sat(1.0 - rc.x / (rw + texM)));
  vec2 rc2 = isoCrack(uv + 0.31, ivec2(7), 3, 575, REP);
  float root2 = (1.0 - smoothstep(0.001, 0.001 + texM, rc2.x)) * remap(fbm(uv, ivec2(5), 3, 0.5, 576), 0.0, 0.2);
  float hr = 0.38 + 0.06 * macro + 0.12 * rootP;
  if (root > 0.0 && hr > h){ h = mix(h, hr, root); col = mix(col, vec3(0.20, 0.13, 0.08) * (0.6 + 0.5 * rootP), root); r = mix(r, 0.6, root); }
  col = mix(col, vec3(0.16, 0.11, 0.07), root2 * 0.8);
  h += root2 * 0.04;
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.3 * sat((0.28 - h) * 5.0);
  return S;
}
#endif

#if LAYER == 25
// ---------------- PAVING_EXT: exterior sandstone pavers, 60 cm, heaved and cracked ----------------
// 4 x 4 pavers per 2.4 m with wide (1-3 cm) joints full of soil, moss cushions and grass; pavers heaved
// and tilted by roots, cracked, chipped and worn at the edges; pitted weathered faces with lichen rosettes
// (grey-green and yellow), dark algae near the joints, damp patches.
const float REP = 2.4;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 pc = uv * 4.0; vec2 pid = floor(pc); vec2 pl = fract(pc) * 0.6;
  ivec2 pi = wrapI(ivec2(pid), ivec2(4));
  vec3 hp = h3(pi, 581), hp2 = h3(pi, 582);
  vec2 ad = min(pl, 0.6 - pl);
  float jw = 0.01 + 0.014 * remap(fbm(uv, ivec2(24), 3, 0.5, 583), -0.4, 0.4);   // half joint
  float chipN = fbm(uv, ivec2(40), 4, 0.6, 584);
  float erode = 0.003 + 0.03 * pow(remap(chipN, 0.0, 0.45), 1.5);
  float de = min(ad.x, ad.y) - jw;
  float slab = smoothstep(0.0, texM, de);
  float shoulder = sqrt(smoothstep(0.0, erode, de));
  // heave: tilt + bulge per paver
  vec2 tl = pl - 0.3;
  float heave = dot(tl, (hp2.xy - 0.5)) * 1.6 + (hp.z - 0.5) * 0.12 - dot(tl, tl) * (hp2.z - 0.3) * 0.8;
  // cracks
  vec3 cr = crackF(uv, ivec2(6), 585, 0.4, 0.05, REP);
  float crk = cr.y * (1.0 - smoothstep(0.001, 0.001 + texM, cr.x));
  float crkE = cr.y * (1.0 - smoothstep(0.002, 0.008, cr.x)) * (1.0 - crk);
  // weathered face: pits, bedding, sandy grain
  Vor pv = voronoi(uv, ivec2(160), 1.0, 586);
  float pz = remap(fbm(uv, ivec2(6), 3, 0.5, 587), -0.1, 0.3);
  float pit = step(pv.id.x, 0.01 + 0.12 * pz) * (1.0 - smoothstep(0.15, 0.4, pv.f1));
  float bed = fbm(uv + hp.xy * 3.0, ivec2(3, 30), 3, 0.5, 588);
  float grain = fbm(uv, ivec2(450), 2, 0.5, 589);
  float h = 0.62 + heave + 0.12 * shoulder + 0.02 * bed + 0.012 * grain - pit * 0.06 - crk * 0.3 - crkE * 0.04;
  // joints: soil + moss cushions + grass tufts
  float soilH = 0.32 + 0.05 * fbm(uv, ivec2(120), 3, 0.5, 590);
  vec3 mid;
  float moss = smoothVor(uv, ivec2(110), 7.0, 591, mid);
  float mossH = sat(1.0 - moss) * remap(fbm(uv, ivec2(8), 3, 0.5, 592), -0.3, 0.2);
  float al;
  float grass = segField(uv, 120, 593, 1.9, PI * 0.5, 1.6, texM / REP * 1.2, al) * remap(fbm(uv, ivec2(6), 3, 0.5, 594), -0.1, 0.3);
  float jointZone = 1.0 - smoothstep(-0.004, 0.004, de);
  float gz = (1.0 - smoothstep(0.0, 0.03, de));
  float hj = soilH + 0.25 * mossH + 0.3 * grass * gz;
  h = mix(hj, h, slab);
  float overgrow = max(mossH * smoothstep(0.012, -0.004, de), grass * gz * step(slab, 0.5));
  // ---- colour
  vec3 stone = mix(vec3(0.34, 0.31, 0.26), vec3(0.42, 0.38, 0.31), hp.x);
  stone *= 1.0 + 0.12 * bed + 0.1 * grain;
  stone *= 1.0 + 0.12 * fbm(uv + hp.yz, ivec2(8), 4, 0.5, 595);
  stone *= 1.0 - 0.45 * pit - 0.7 * crk;
  stone = mix(stone, stone * 1.12 + 0.02, crkE * 0.5 + (1.0 - shoulder) * slab * 0.3);
  // algae / dirt creeping from the joints
  float alg = exp(-max(de, 0.0) / (0.02 + 0.03 * remap(chipN, -0.3, 0.3))) * remap(fbm(uv, ivec2(10), 3, 0.5, 596), -0.3, 0.3);
  stone = mix(stone, vec3(0.06, 0.08, 0.04), alg * 0.6);
  // lichen rosettes
  vec3 lid;
  float ls = smoothVor(uv, ivec2(30), 9.0, 597, lid);
  float lobe = ls + 0.15 * fbm(uv, ivec2(150), 3, 0.5, 598);
  float lz = remap(fbm(uv, ivec2(4), 3, 0.5, 599), -0.2, 0.25);
  float lich = (1.0 - smoothstep(0.4 * lz, 0.4 * lz + 0.02, lobe)) * step(lid.x, 0.5) * slab;
  float lring = lich * smoothstep(0.4 * lz - 0.08, 0.4 * lz, lobe);                   // paler growing rim
  vec3 lc = lid.z < 0.6 ? vec3(0.42, 0.44, 0.36) : (lid.z < 0.85 ? vec3(0.50, 0.42, 0.12) : vec3(0.12, 0.12, 0.10));
  lc *= 0.85 + 0.3 * remap(noise(uv, ivec2(300), 600), -0.5, 0.5);
  stone = mix(stone, lc * (1.0 + 0.2 * lring), lich * 0.9);
  h += lich * 0.02;
  vec3 soil = mix(vec3(0.07, 0.055, 0.04), vec3(0.12, 0.10, 0.07), remap(noise(uv, ivec2(200), 601), -0.5, 0.5));
  vec3 mossC = mix(vec3(0.04, 0.07, 0.015), vec3(0.13, 0.20, 0.04), sat(mossH * 2.0)) * (0.8 + 0.4 * mid.y);
  vec3 grassC = mix(vec3(0.07, 0.12, 0.03), vec3(0.25, 0.22, 0.10), al);
  vec3 jc = mix(soil, mossC, smoothstep(0.05, 0.25, mossH));
  jc = mix(jc, grassC, grass * gz);
  vec3 col = mix(jc, stone, slab);
  col = mix(col, mossC, overgrow * slab * 0.8);
  float damp = remap(fbm(uv, ivec2(3), 4, 0.55, 602), 0.15, 0.3);
  col *= mix(1.0, 0.7, damp);
  float r = mix(0.95, 0.82 + 0.05 * grain, slab);
  r = mix(r, 0.9, lich);
  r = mix(r, 0.6, damp * slab);
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.45 * (1.0 - slab) * (1.0 - mossH) - 0.5 * crk - 0.3 * pit;
  return S;
}
#endif

#if LAYER == 26
// ---------------- CONCRETE_SPALLED: heavily failed concrete ---------------------------------------
// Large deep spalls (2-5 cm) with conchoidal floors full of exposed aggregate; corroded rebar mesh (bars
// every 0.2 m both ways) exposed in the deepest parts, with rust halos, rust weeping down (-V); remaining
// skin islands with map cracking; wide open cracks; soot, damp and pale leaching.
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(4), 3, 0.5, 611), fbm(uv, ivec2(4), 3, 0.5, 612));
  float spN = fbm(uv + wv * 0.05, ivec2(3), 6, 0.6, 613) + 0.06 * fbm(uv, ivec2(40), 3, 0.5, 614);
  float tS = 0.02;
  float sp = smoothstep(tS, tS + 0.006, spN);
  float spEdge = exp(-pow((spN - tS - 0.003) / 0.008, 2.0));
  float depth = sat((spN - tS) / 0.25);
  vec3 fac = voronoiE(uv, ivec2(18), 1.0, 615);
  float spD = sp * (0.2 + 0.45 * sqrt(depth) + 0.06 * fac.z) - sp * 0.04 * (1.0 - smoothstep(0.0, 0.08, fac.x));
  // skin: board-ish smooth face with map cracks and pores
  float skinH = 0.82 + 0.03 * fbm(uv, ivec2(8), 3, 0.5, 616) + 0.01 * fbm(uv, ivec2(300), 2, 0.5, 617);
  vec3 mc = crackF(uv, ivec2(14), 618, 0.4, 0.0, REP);
  float hair = mc.y * (1.0 - smoothstep(texM * 0.3, texM * 1.1, mc.x));
  Vor pv = voronoi(uv, ivec2(120), 1.0, 619);
  float pore = step(pv.id.x, 0.08) * (1.0 - smoothstep(0.1, 0.3, pv.f1));
  skinH -= hair * 0.05 + pore * 0.06;
  // spall floor: paste + proud aggregate
  Surf ag = aggregate(uv, REP, 1.0, 620);
  float floorP = skinH - spD - 0.02 * fbm(uv, ivec2(60), 3, 0.5, 621);
  float floorA = skinH - spD - 0.12 + ag.h * 0.2;
  float h = mix(skinH, max(floorP, floorA * ag.o), sp);
  float isAgg = sp * step(floorP, floorA) * ag.o;
  // rebar mesh: horizontal + vertical bars, 12 mm, exposed where the spall is deep
  float by = abs(fract(uv.y * 10.0 + 0.27 + 0.03 * noise(uv, ivec2(3, 10), 631)) - 0.5) / 10.0 * REP;
  float bx = abs(fract(uv.x * 10.0 + 0.61 + 0.03 * noise(uv, ivec2(10, 3), 632)) - 0.5) / 10.0 * REP;
  float barW = 0.006 * (0.8 + 0.4 * remap(noise(uv, ivec2(50), 622), -0.5, 0.5));
  float barH = sqrt(sat(1.0 - by * by / (barW * barW)));
  float barV = sqrt(sat(1.0 - bx * bx / (barW * barW)));
  float expo = sp * smoothstep(0.32, 0.5, depth);
  float bar = max(barH * step(by, barW), barV * step(bx, barW)) * expo;
  float ribs = 0.5 + 0.5 * sin((barH > barV ? uv.x : uv.y) * REP / 0.008 * TAU);
  float bTop = skinH - 0.38 + 0.18 * max(barH, barV) + 0.015 * ribs;
  h = mix(h, max(h, bTop), smoothstep(0.0, 0.3, bar));
  float isBar = step(0.02, bar) * step(h - 0.001, bTop);
  // wide cracks running out of the spalls
  float cnear;
  float crk = crackNet(uv, ivec2(3), 623, 0.45, 0.0, 0.004, REP, cnear);
  h -= crk * 0.5;
  // ---- colour
  vec3 skinC = mix(vec3(0.33, 0.32, 0.30), vec3(0.40, 0.385, 0.36), remap(fbm(uv, ivec2(5), 4, 0.5, 624), -0.4, 0.4));
  skinC *= 1.0 - 0.5 * pore - 0.35 * hair;
  vec3 pasteC = vec3(0.42, 0.40, 0.37) * (0.85 + 0.3 * remap(noise(uv, ivec2(300), 625), -0.5, 0.5));
  vec3 col = mix(skinC, pasteC, sp);
  col = mix(col, ag.a, isAgg);
  col *= 1.0 - 0.3 * spEdge;
  // rust: bars, halos on the spall floor, weeping below
  float rustHalo = sp * exp(-min(by, bx) / 0.03) * smoothstep(0.1, 0.4, depth);
  col = mix(col, vec3(0.30, 0.13, 0.05), rustHalo * 0.6);
  vec3 barC = mix(vec3(0.16, 0.07, 0.03), vec3(0.36, 0.15, 0.05), remap(noise(uv, ivec2(400), 626), -0.5, 0.5)) * (0.7 + 0.3 * ribs);
  col = mix(col, barC, isBar);
  float below = smoothstep(tS - 0.02, tS + 0.01, fbm(uv + wv * 0.05 + vec2(0.0, 0.08), ivec2(3), 6, 0.6, 613)) * (1.0 - sp);
  float weep = below * remap(fbm(uv, ivec2(30, 3), 3, 0.6, 627), -0.15, 0.25);
  col = mix(col, vec3(0.28, 0.12, 0.045), weep * 0.6);
  // soot / damp / leaching
  float soot = remap(fbm(uv, ivec2(3, 1), 5, 0.6, 628), 0.18, 0.38);
  col *= mix(1.0, 0.45, soot);
  float damp = remap(fbm(uv, ivec2(3, 2), 5, 0.55, 629), 0.12, 0.28);
  col *= mix(1.0, 0.7, damp);
  float leach = sat(cnear + spEdge * 0.5) * remap(fbm(uv, ivec2(24, 3), 3, 0.6, 630), -0.1, 0.3);
  col = mix(col, vec3(0.66, 0.64, 0.6), leach * 0.45);
  col *= 1.0 - 0.7 * crk;
  float r = mix(0.88, 0.94, sp) - 0.12 * isAgg;
  r = mix(r, 0.8, isBar);
  r = mix(r, 0.72, damp * 0.7);
  r = mix(r, 0.97, max(soot * 0.5, leach * 0.5));
  S.a = col; S.r = r; S.h = h;
  S.o = 1.0 - 0.6 * crk - 0.3 * sp * (1.0 - depth) - 0.4 * pore;
  return S;
}
#endif

#if LAYER == 27
// ---------------- MARBLE_VEINED: pale grey-green veined marble cladding -------------------------
// 1.0 x 0.5 m slabs (book-matched pairs). Cloudy grey-green ground, a network of dark green-grey veins
// (warped ridged noise, two scales) with soft halos and fine white calcite threads, fine cracks + chipped
// edges, honed semi-gloss dulled by dust (more on the upper faces of the joints), water marks.
const float REP = 2.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float ry = uv.y * 4.0; float row = floor(ry);
  float rx = uv.x * 2.0 + 0.5 * mod(row, 2.0);
  vec2 bid = vec2(floor(rx), row);
  vec2 bl = vec2(fract(rx), fract(ry) * 0.5);
  ivec2 bi = wrapI(ivec2(bid), ivec2(2, 4));
  vec3 hb = h3(bi, 641);
  vec2 ad = min(bl, vec2(1.0, 0.5) - bl);
  float de = min(ad.x, ad.y) - 0.0015;
  float joint = 1.0 - smoothstep(0.0, texM, de);
  float chipN = fbm(uv, ivec2(50), 3, 0.6, 642);
  float chipW = 0.001 + 0.012 * pow(remap(chipN, 0.1, 0.45), 1.5);
  float chip = (1.0 - smoothstep(chipW * 0.7, chipW + texM * 0.5, de)) * (1.0 - joint);
  // book-match: mirror alternate slabs in U
  vec2 q = vec2(mod(bid.x, 2.0) < 0.5 ? uv.x + hb.x * 3.0 : 1.0 - uv.x - hb.x * 3.0, uv.y + hb.y * 3.0);
  vec2 w = vec2(fbm(q, ivec2(2), 5, 0.55, 643), fbm(q, ivec2(2), 5, 0.55, 644));
  vec2 qq = q + w * 0.12;
  float vm = remap(fbm(q, ivec2(3), 3, 0.5, 647), -0.3, 0.2);
  vec2 qs = vec2(qq.x + qq.y, qq.y);                                              // integer shear: diagonal flow, still periodic
  float d1 = isoCrack(qs, ivec2(1, 4), 4, 645, REP).x;
  float d2 = isoCrack(qs + w * 0.08, ivec2(2, 7), 3, 646, REP).x;
  float d3 = isoCrack(qs + 0.3, ivec2(3, 12), 3, 649, REP).x;
  float vw = 0.0008 + 0.005 * vm * vm;
  float vein = (1.0 - smoothstep(vw, vw + texM, d1)) * (0.35 + 0.65 * vm);
  float vein2 = (1.0 - smoothstep(0.0004, 0.0004 + texM, d2)) * remap(fbm(q, ivec2(4), 3, 0.5, 648), -0.15, 0.2);
  float halo = exp(-d1 / (0.01 + 0.03 * vm)) * 0.6 * (0.3 + 0.7 * vm);
  float thread = (1.0 - smoothstep(0.0002, 0.0002 + texM * 0.8, d3)) * remap(fbm(q, ivec2(3), 3, 0.5, 650), -0.1, 0.3);
  float cloud = fbm(qq, ivec2(4), 5, 0.6, 651);
  // fine cracks (often following veins)
  vec3 cr = crackF(uv, ivec2(5), 652, 0.5, 0.15, REP);
  float crk = cr.y * (1.0 - smoothstep(0.0003, 0.0003 + texM * 0.8, cr.x));
  float h = 0.7 + 0.004 * cloud - 0.02 * vein - chip * (0.3 + 0.1 * chipN) - crk * 0.2;
  h += 0.003 * noise(uv, ivec2(500), 653);
  h = mix(h, 0.3, joint);
  // ---- colour
  vec3 ground = mix(vec3(0.34, 0.40, 0.35), vec3(0.60, 0.62, 0.58), sat(0.5 + cloud * 2.2));
  ground *= 0.95 + 0.1 * hb.z;
  vec3 col = mix(ground, ground * vec3(0.75, 0.82, 0.78), halo);
  col = mix(col, vec3(0.10, 0.15, 0.12), vein * 0.85);
  col = mix(col, vec3(0.20, 0.25, 0.22), vein2 * 0.6);
  col = mix(col, vec3(0.72, 0.72, 0.68), thread * 0.7);
  col = mix(col, vec3(0.62, 0.62, 0.58), chip * 0.7);                                 // bruised white chips
  col *= 1.0 - 0.6 * crk;
  // dust + water marks
  float dust = remap(fbm(uv, ivec2(3), 5, 0.55, 654), 0.0, 0.35) + 0.4 * exp(-max(bl.y > 0.25 ? 0.5 - bl.y : 1.0, 0.0) / 0.04);
  dust = sat(dust) * (0.7 + 0.3 * remap(fbm(uv, ivec2(40), 3, 0.5, 655), -0.4, 0.4));
  col = mix(col, vec3(0.50, 0.48, 0.44), dust * 0.35);
  float wn = fbm(uv + 0.2, ivec2(3, 2), 4, 0.55, 656);
  float wring = exp(-pow((wn - 0.15) / 0.006, 2.0));
  float streak = remap(fbm(uv, ivec2(30, 2), 3, 0.6, 657), 0.15, 0.4) * remap(fbm(uv, ivec2(3), 3, 0.5, 658), -0.1, 0.3);
  col *= 1.0 - 0.12 * wring - 0.15 * streak;
  col = mix(col, vec3(0.12, 0.11, 0.10), joint * 0.8);
  float r = 0.2 + 0.05 * hb.y + 0.06 * vein;
  r = mix(r, 0.62, dust);
  r = mix(r, 0.5, streak * 0.6 + wring * 0.4);
  r = mix(r, 0.85, max(chip, joint));
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.4 * joint - 0.5 * crk;
  return S;
}
#endif

#if LAYER == 28
// ---------------- IRON_PAINTED: dark green / black painted iron, flaking to rust ------------------
// Several coats of dark bottle-green over black: brush marks along U, chalky faded areas, paint film
// cracked into flakes that lift and curl around rust blooms, blistered rust under intact paint, bare
// rust patches (orange-brown, granular, pitted), rust runs streaking down (-V).
const float REP = 1.0;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  vec2 wv = vec2(fbm(uv, ivec2(5), 3, 0.5, 661), fbm(uv, ivec2(5), 3, 0.5, 662));
  float rN = fbm(uv + wv * 0.04, ivec2(4), 6, 0.6, 663) + 0.1 * fbm(uv, ivec2(60), 3, 0.5, 664);
  float tR = 0.17;
  float rust0 = smoothstep(tR, tR + 0.004, rN);
  float near0 = sat(1.0 - (tR - rN) / 0.1) * (1.0 - rust0);
  Cell fc = cellE(uv + wv * 0.01, ivec2(70), 0.9, 665);
  float lost = step(fc.id.x, near0 * 0.9 - 0.1) * smoothstep(0.0, 0.03, fc.e);     // whole flakes gone
  float rust = max(rust0, lost);
  float near = near0 * (1.0 - lost);
  float flakeCrack = (1.0 - smoothstep(0.02, 0.07, fc.e)) * smoothstep(0.2, 0.8, near + 0.2 * fc.id.x);
  float curl = near * near * (1.0 - smoothstep(0.0, 0.3, fc.e)) * (0.5 + 0.5 * fc.id.y);
  // blisters under intact paint
  Vor bv = voronoi(uv, ivec2(50), 1.0, 666);
  float bz = remap(fbm(uv, ivec2(4), 3, 0.5, 667), 0.0, 0.3) + near * 0.5;
  float blis = (bv.id.x < 0.35 * bz) ? sqrt(sat(1.0 - bv.f1 / (0.2 + 0.3 * bv.id.y))) : 0.0;
  blis *= 1.0 - rust;
  float burst = blis * step(0.6, bv.id.z) * (1.0 - smoothstep(0.0, 0.3, bv.f1));
  // brush marks + paint texture
  float brush = noise(uv + 0.1 * wv, ivec2(6, 160), 668) * 0.6 + noise(uv, ivec2(12, 400), 669) * 0.4;
  float orange = fbm(uv, ivec2(40), 3, 0.5, 670);
  // rust surface: granular, pitted, layered
  float gran = fbm(uv, ivec2(300), 3, 0.55, 671);
  Vor pv = voronoi(uv, ivec2(140), 1.0, 672);
  float pit = step(pv.id.x, 0.25) * (1.0 - smoothstep(0.1, 0.4, pv.f1)) * rust;
  float hRust = 0.3 + 0.06 * gran + 0.05 * fbm(uv, ivec2(20), 3, 0.5, 673) - pit * 0.12;
  float hPaint = 0.55 + 0.02 * brush + 0.04 * orange * 0.3 + 0.16 * blis - 0.08 * burst + 0.3 * curl - 0.06 * flakeCrack;
  float h = mix(hPaint, hRust, rust);
  // ---- colour
  vec3 green = mix(vec3(0.025, 0.05, 0.035), vec3(0.04, 0.075, 0.05), sat(0.5 + fbm(uv, ivec2(4), 4, 0.5, 674)));
  float chalk = remap(fbm(uv, ivec2(6), 4, 0.6, 675), 0.05, 0.35);
  vec3 paint = mix(green, vec3(0.10, 0.13, 0.11), chalk * 0.35);
  paint *= 0.9 + 0.15 * brush;
  paint = mix(paint, vec3(0.015, 0.015, 0.015), step(0.85, fc.id.z) * near * 0.8);   // black undercoat showing
  vec3 rustC = mix(vec3(0.09, 0.04, 0.02), vec3(0.27, 0.105, 0.035), remap(gran + 0.5 * fbm(uv, ivec2(8), 3, 0.5, 676), -0.4, 0.5));
  rustC = mix(rustC, vec3(0.05, 0.03, 0.02), pit * 0.7);
  vec3 col = mix(paint, rustC, rust);
  col = mix(col, vec3(0.28, 0.11, 0.035), burst);
  col *= 1.0 - 0.5 * flakeCrack;
  col = mix(col, vec3(0.20, 0.08, 0.03), near * flakeCrack * 0.5);
  // rust runs down over the paint
  float run = remap(fbm(uv, ivec2(60, 2), 4, 0.6, 677), 0.2, 0.45);
  float src = smoothstep(tR - 0.1, tR, fbm(uv + wv * 0.04 + vec2(0.0, 0.1), ivec2(4), 6, 0.6, 663));
  float runs = sat(run * src * 1.5) * (1.0 - rust);
  col = mix(col, vec3(0.22, 0.08, 0.025), runs * 0.7);
  float grime = remap(fbm(uv + 0.3, ivec2(3), 4, 0.5, 678), 0.0, 0.4);
  col *= 1.0 - 0.25 * grime;
  float r = 0.38 + 0.08 * brush + 0.35 * chalk;
  r = mix(r, 0.9, rust);
  r = mix(r, 0.7, runs);
  r = mix(r, 0.75, grime * 0.4);
  S.a = col; S.r = sat(r); S.h = h;
  S.o = 1.0 - 0.4 * flakeCrack - 0.3 * pit;
  return S;
}
#endif

#if LAYER == 29
// ---------------- PAPER: aged paper / parchment / cloth-bound board (tinted per vertex) ----------
// Neutral warm-grey felted fibre mat with visible longer fibres, laid lines, cockling, creases, foxing
// spots (brown cores, darker rims), water tide marks, grimy thumbed edges. Mean stays near neutral so the
// per-vertex tint decides paper vs vellum vs cloth colour.
const float REP = 0.5;
Surf surf(vec2 uv){
  Surf S; float texM = REP / uSize;
  float cockle = fbm(uv, ivec2(3), 4, 0.5, 681);
  float felt = fbm(uv, ivec2(200), 3, 0.6, 682);
  float al;
  float fib = segField(uv, 90, 683, 1.9, 0.0, TAU, texM / REP * 0.5, al);
  float fib2 = segField(uv, 200, 684, 1.9, 0.3, 2.0, texM / REP * 0.4, al);
  float laid = 0.5 + 0.5 * sin(uv.y * 160.0 * TAU + 0.3 * noise(uv, ivec2(4, 20), 685));
  // creases: a couple of straight folds
  float c1 = abs(fract(uv.x + 0.012 * noise(uv, ivec2(1, 3), 686) + 0.27) - 0.5) * REP;
  float c2 = abs(fract(uv.y + uv.x + 0.012 * noise(uv, ivec2(3, 1), 687) + 0.61) - 0.5) * REP;
  float crease = exp(-pow(c1 / 0.0012, 2.0)) * remap(noise(uv, ivec2(1, 8), 688), -0.3, 0.2) + exp(-pow(c2 / 0.0012, 2.0)) * remap(noise(uv, ivec2(8, 1), 689), -0.2, 0.3);
  float h = 0.5 + 0.25 * cockle + 0.04 * felt + 0.05 * fib + 0.03 * fib2 + 0.012 * laid - 0.12 * crease;
  // ---- colour
  vec3 col = vec3(0.66, 0.65, 0.62) * (0.95 + 0.06 * felt + 0.04 * laid);
  col = mix(col, vec3(0.74, 0.73, 0.70), fib * 0.4);
  col *= 1.0 - 0.12 * remap(fbm(uv, ivec2(5), 4, 0.5, 690), -0.2, 0.4);           // uneven ageing
  // foxing: brown spots with darker rims, clustered
  Vor fv = voronoi(uv, ivec2(70), 1.0, 691);
  float fz = remap(fbm(uv, ivec2(4), 3, 0.5, 692), 0.05, 0.3);
  float fr = 0.08 + 0.3 * fv.id.y * fv.id.y;
  float fox = (fv.id.x < 0.6 * fz) ? 1.0 - smoothstep(fr * 0.6, fr, fv.f1 + 0.05 * felt) : 0.0;
  float foxRim = (fv.id.x < 0.6 * fz) ? exp(-pow((fv.f1 - fr * 0.85) / (fr * 0.15), 2.0)) : 0.0;
  col = mix(col, vec3(0.46, 0.38, 0.28), fox * 0.55);
  col = mix(col, vec3(0.33, 0.25, 0.17), foxRim * 0.35);
  // tide marks + thumbed grime
  float wn = fbm(uv, ivec2(2), 5, 0.55, 693);
  float tide = exp(-pow((wn - 0.12) / 0.008, 2.0));
  col *= 1.0 - 0.06 * remap(wn, 0.12, 0.25) - 0.15 * tide;
  float grime = remap(fbm(uv + 0.5, ivec2(3), 4, 0.5, 694), 0.15, 0.4);
  col *= 1.0 - 0.2 * grime;
  col *= 1.0 - 0.3 * crease;
  float r = 0.86 + 0.06 * felt - 0.15 * grime;
  S.a = col; S.r = r; S.h = h; S.o = 1.0 - 0.2 * crease;
  return S;
}
#endif
`;

const MAIN = /* glsl */`
void main(){
  vec2 uv = gl_FragCoord.xy / uSize;
  Surf s = surf(uv);
  fragColor = vec4(sat3(s.a * uGain), sat(s.r));
  float q = floor(sat(s.h) * 65535.0 + 0.5);
  fragH = vec4(floor(q / 256.0) / 255.0, mod(q, 256.0) / 255.0, sat(s.o), 1.0);
}
`;

const COPY_FRAG = /* glsl */`
precision highp float;
uniform highp sampler2D uA;
layout(location = 0) out vec4 fragColor;
void main(){ fragColor = texelFetch(uA, ivec2(gl_FragCoord.xy), 0); }
`;

// pass N: height -> normal (Sobel, physical units), cavity (multi-radius ring occlusion), height.
const FILTER_FRAG = /* glsl */`
precision highp float;
precision highp int;
uniform highp sampler2D uH;
uniform int uSize;
uniform float uRelief;   // metres per height unit
uniform float uTexelM;   // metres per texel
out vec4 fragColor;
float H(ivec2 p){ p = (p + ivec2(uSize * 64)) % uSize; vec4 t = texelFetch(uH, p, 0); return (t.r * 65280.0 + t.g * 255.0) / 65535.0; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  float h00 = H(p + ivec2(-1, -1)), h10 = H(p + ivec2(0, -1)), h20 = H(p + ivec2(1, -1));
  float h01 = H(p + ivec2(-1, 0)),  h11 = H(p),                h21 = H(p + ivec2(1, 0));
  float h02 = H(p + ivec2(-1, 1)),  h12 = H(p + ivec2(0, 1)),  h22 = H(p + ivec2(1, 1));
  float dx = ((h20 + 2.0 * h21 + h22) - (h00 + 2.0 * h01 + h02)) / 8.0;
  float dy = ((h02 + 2.0 * h12 + h22) - (h00 + 2.0 * h10 + h20)) / 8.0;
  float k = uRelief / uTexelM;
  vec3 n = normalize(vec3(-dx * k, -dy * k, 1.0));
  // cavity: average elevation of rings at ~6 mm, 2 cm, 6 cm
  float occ = 1.0;
  if (uRelief > 0.0){
    float radM[3] = float[3](0.006, 0.02, 0.06);
    float wt[3] = float[3](0.55, 0.45, 0.35);
    for (int r = 0; r < 3; r++){
      float rt = clamp(radM[r] / uTexelM, 1.5, 48.0);
      float s = 0.0;
      for (int i = 0; i < 8; i++){
        float a = float(i) * 0.78539816 + float(r) * 0.4;
        s += H(p + ivec2(round(vec2(cos(a), sin(a)) * rt)));
      }
      float elev = (s / 8.0 - h11) * uRelief / (rt * uTexelM);
      occ *= 1.0 - wt[r] * clamp(elev * 1.6, 0.0, 1.0);
    }
  }
  vec4 c = texelFetch(uH, p, 0);
  fragColor = vec4(n.xy * 0.5 + 0.5, h11, clamp(occ * c.b, 0.0, 1.0));
}
`;

let _matCache = null; // programs are cached by three; keep materials across calls

// ---- compile-time optimisation: batch noise calls -------------------------------------------
// Every inlined fbm()/noise()/ridged() call site costs the driver ~3 ms of compile time (ANGLE/Metal),
// while the same calls evaluated inside ONE rolled loop cost almost nothing extra. This source
// transform hoists innermost noise calls of a material into a few batches: each batch is a single
// loop over argument arrays, placed right after the last declaration its arguments depend on.
// Calls whose arguments use loop-locals or variables re-assigned before the call are left inline.
const NOISE_RE = /(?<![A-Za-z0-9_.])(fbm|noise|ridged)\s*\(/g;
const DECL_RE = /^\s*(?:const\s+)?(?:float|int|uint|bool|vec2|vec3|vec4|ivec2|ivec3|uvec2|mat2|Vor|Surf|Cell|Stone)\s+(.*)$/;
function splitArgs(s) {
  const out = []; let d = 0, cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--;
    if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim()); return out;
}
function batchNoise(body) {
  const lines = body.split('\n');
  const firstStmt = lines.findIndex((l) => /Surf surf\(/.test(l));
  if (firstStmt < 0) return body;
  // brace depth at the start of each line (surf body = depth 1)
  const depth = []; let d = 0;
  for (const l of lines) { depth.push(d); for (const c of l.replace(/\/\/.*$/, '')) { if (c === '{') d++; else if (c === '}') d--; } }
  // declarations at depth 1: name -> line index of the statement end
  const declAt = new Map(); const declLine = new Map();
  lines.forEach((l, i) => {
    if (depth[i] !== 1) return;
    const m = l.replace(/\/\/.*$/, '').match(DECL_RE); if (!m) return;
    let end = i; while (!/;\s*$/.test(lines[end].replace(/\/\/.*$/, '').trimEnd()) && end < lines.length - 1) end++;
    // declared names: identifiers followed by '=' , ';' or ',' at paren depth 0
    let pd_ = 0, tok = '';
    const txt = m[1].replace(/\/\/.*$/, '');
    const names = [];
    for (let k = 0; k < txt.length; k++) {
      const c = txt[k];
      if (c === '(' || c === '[') pd_++; else if (c === ')' || c === ']') pd_--;
      if (pd_ === 0 && /[A-Za-z_]/.test(c) && (k === 0 || /[\s,]/.test(txt[k - 1]))) {
        const id = txt.slice(k).match(/^[A-Za-z_]\w*/)[0];
        const after = txt.slice(k + id.length).trimStart()[0];
        if (after === '=' || after === ';' || after === ',' || after === '[') names.push(id);
      }
    }
    for (const nme of names) { declAt.set(nme, end); declLine.set(nme, i); }
  });
  const assigned = (name, from, to) => {
    const re = new RegExp(`(?<![A-Za-z0-9_.])${name}(?:\\.[xyzw]+)?\\s*[-+*/]?=(?!=)`);
    for (let i = from + 1; i < to; i++) if (re.test(lines[i])) return true;
    return false;
  };
  // collect hoistable calls
  const calls = [];
  lines.forEach((l, li) => {
    const code = l.replace(/\/\/.*$/, '');
    let m; NOISE_RE.lastIndex = 0;
    while ((m = NOISE_RE.exec(code))) {
      let i = m.index + m[0].length, dd = 1;
      while (dd && i < code.length) { const c = code[i++]; if (c === '(') dd++; else if (c === ')') dd--; }
      if (dd) continue;
      const argsTxt = code.slice(m.index + m[0].length, i - 1);
      NOISE_RE.lastIndex = m.index + m[0].length;
      if (/(?<![A-Za-z0-9_.])(fbm|noise|ridged)\s*\(/.test(argsTxt)) continue;
      const ids = [...new Set(argsTxt.match(/(?<![A-Za-z0-9_.])[A-Za-z_]\w*/g) || [])];
      let ready = firstStmt, ok = true;
      for (const id of ids) {
        // loop-locals (declared in a for-header or inside a nested block) are never hoisted
        const forRe = new RegExp(`for\\s*\\(\\s*int\\s+${id}\\b`);
        const innerRe = new RegExp(`(?:float|int|vec2|vec3|vec4|ivec2|bool|Vor|Cell|Stone)\\s+${id}\\b`);
        for (let q = 0; q <= li; q++) if (forRe.test(lines[q]) || (depth[q] > 1 && innerRe.test(lines[q]))) ok = false;
        if (!declAt.has(id)) continue;                        // parameter / global / builtin
        if (declLine.get(id) >= li || assigned(id, declLine.get(id), li)) ok = false;
        else ready = Math.max(ready, declAt.get(id));
      }
      if (!ok) continue;
      const a = splitArgs(argsTxt);
      const rec = m[1] === 'noise' ? { t: 0, q: a[0], f: a[1], o: '1', g: '0.5', s: a[2] }
                                   : { t: m[1] === 'ridged' ? 1 : 0, q: a[0], f: a[1], o: a[2], g: a[3], s: a[4] };
      calls.push({ ...rec, line: li, start: m.index, end: i, ready });
    }
  });
  if (!calls.length) return body;
  // greedy grouping in order of use: a batch sits after max(ready) and before min(use line)
  const batches = [];
  for (const c of calls.sort((x, y) => x.line - y.line || x.start - y.start)) {
    const b = batches.find((B) => Math.max(B.pos, c.ready) < Math.min(B.minUse, c.line));
    if (b) { b.pos = Math.max(b.pos, c.ready); b.minUse = Math.min(b.minUse, c.line); b.calls.push(c); }
    else batches.push({ pos: c.ready, minUse: c.line, calls: [c] });
  }
  // rewrite call sites (right-to-left per line so offsets stay valid)
  batches.forEach((B, bi) => B.calls.forEach((c, k) => { c.rep = `_n${bi}[${k}]`; }));
  const byLine = new Map();
  for (const c of calls) { if (!byLine.has(c.line)) byLine.set(c.line, []); byLine.get(c.line).push(c); }
  for (const [li, cs] of byLine) {
    let l = lines[li];
    for (const c of cs.sort((x, y) => y.start - x.start)) l = l.slice(0, c.start) + c.rep + l.slice(c.end);
    lines[li] = l;
  }
  // insert batch loops (bottom-up)
  for (const [bi, B] of [...batches.entries()].sort((x, y) => y[1].pos - x[1].pos)) {
    const n = B.calls.length, p = `_n${bi}`;
    const arr = (type, key) => `${type} ${p}${key}[${n}] = ${type}[${n}](${B.calls.map((c) => c[key]).join(', ')});`;
    const anyR = B.calls.some((c) => c.t === 1);
    const call = (fn) => `${fn}(${p}q[i_], ${p}f[i_], ${p}o[i_], ${p}g[i_], ${p}s[i_])`;
    const code = [arr('vec2', 'q'), arr('ivec2', 'f'), arr('int', 'o'), arr('float', 'g'), arr('int', 's')];
    if (anyR) code.push(arr('int', 't'));
    code.push(`float ${p}[${n}];`,
      `for (int i_ = 0; i_ < ${n} * uOne; i_++) ${p}[i_] = ${anyR ? `${p}t[i_] == 1 ? ${call('ridged')} : ` : ''}${call('fbm')};`);
    lines.splice(B.pos + 1, 0, '  ' + code.join('\n  '));
  }
  return lines.join('\n');
}

// Per-layer source: library core + only the library chunks that layer uses + only that layer's block.
// (Driver compile time on ANGLE/Metal scales with emitted code, unused functions included.)
function layerSource(i, main) {
  const parts = LIB.split(/^\/\/@chunk /m);
  const core = parts[0];
  const chunks = parts.slice(1).map((p) => {
    const nl = p.indexOf('\n'); const [name, ...deps] = p.slice(0, nl).trim().split(/\s+/);
    return { name, deps, body: p.slice(nl + 1) };
  });
  const m = MATS_GLSL.match(new RegExp(`#if LAYER == ${i}\\n([\\s\\S]*?)#endif`));
  const body = globalThis.__MATGEN_NOBATCH ? m[1] : batchNoise(m[1]);
  const need = new Set(chunks.filter((c) => new RegExp(`\\b${c.name}\\s*\\(`).test(body)).map((c) => c.name));
  let grew = true;
  while (grew) { grew = false; for (const c of chunks) if (need.has(c.name)) for (const d of c.deps) if (!need.has(d)) { need.add(d); grew = true; } }
  if (need.has('segField')) need.add('segD');
  if (/\bridged\s*\(/.test(body)) need.add('ridged');
  return core + chunks.filter((c) => need.has(c.name)).map((c) => c.body).join('') + body + main;
}

function buildMaterials(THREE) {
  if (_matCache) return _matCache;
  // dev: globalThis.__MATGEN_BUST = <string> defeats the driver shader cache (cold-compile timing)
  const b = globalThis.__MATGEN_BUST;
  const main = b ? MAIN.replace('void main(){', `void main(){ if (uSize < -${b}) { fragColor = vec4(${b}); return; }`) : MAIN;
  // one program per layer (a single uber-program measured slower to compile than the sum of these)
  const layerMats = MATS.map((m, i) => new THREE.RawShaderMaterial({
    name: 'matgen_' + m.name,
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: layerSource(i, main),
    uniforms: { uSize: { value: 1024 }, uPass: { value: 0 }, uOne: { value: 1 }, uGain: { value: new THREE.Vector3(...(ALBEDO_GAIN[i] || [1, 1, 1])) } },
    depthTest: false, depthWrite: false,
  }));
  const filterMat = new THREE.RawShaderMaterial({
    name: 'matgen_filter',
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: FILTER_FRAG,
    uniforms: { uH: { value: null }, uSize: { value: 1024 }, uRelief: { value: 0 }, uTexelM: { value: 0.001 } },
    depthTest: false, depthWrite: false,
  });
  // copies the MRT scratch albedo (sRGB-decoded on fetch) into an array layer (re-encoded on store)
  const copyMat = new THREE.RawShaderMaterial({
    name: 'matgen_copy',
    glslVersion: THREE.GLSL3,
    vertexShader: VERT,
    fragmentShader: COPY_FRAG,
    uniforms: { uA: { value: null } },
    depthTest: false, depthWrite: false,
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geo, filterMat);
  mesh.frustumCulled = false;
  _matCache = { layerMats, filterMat, copyMat, geo, mesh, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  return _matCache;
}

// yield to the event loop between layers. MessageChannel is not clamped/throttled like setTimeout in
// background tabs, and still lets the browser paint a loading bar when a frame is due.
const _mc = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
const _q = [];
if (_mc) { _mc.port1.onmessage = () => { const f = _q.shift(); if (f) f(); }; _mc.port1.unref?.(); }
const yieldFrame = () => new Promise((r) => { if (_mc) { _q.push(r); _mc.port2.postMessage(0); } else setTimeout(r, 0); });

// ---- photo-scanned layers -------------------------------------------------------------------------------------------
const s2l = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; s2l[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const l2s = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
async function loadPixels(url, size, rot) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const bmp = await createImageBitmap(await res.blob());
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(size / 2, size / 2); g.scale(1, -1); if (rot) g.rotate(Math.PI / 2); g.drawImage(bmp, -size / 2, -size / 2, size, size);   // row 0 = bottom (v = 0)
  bmp.close?.(); return g.getImageData(0, 0, size, size).data;
}
// -> { A: Uint8Array rgba (sRGB albedo matched to the layer's mean colour, roughness), N: Uint8Array (normal xy, height, cavity) }
async function loadPhotoLayer(m, size) {
  const base = new URL('../tex/' + m.photo + '/', import.meta.url).href;
  const [D, Nr, ARM, H] = await Promise.all(['diffuse', 'nor_gl', 'arm', 'displacement'].map((f) => loadPixels(base + f + '.jpg', size, m.rot)));
  const px = size * size, A = new Uint8Array(px * 4), N = new Uint8Array(px * 4);
  let mr = 0, mg = 0, mb = 0, h0 = 255, h1 = 0;
  for (let i = 0; i < px; i++) { mr += s2l[D[i * 4]]; mg += s2l[D[i * 4 + 1]]; mb += s2l[D[i * 4 + 2]]; const h = H[i * 4]; if (h < h0) h0 = h; if (h > h1) h1 = h; }
  const k = [m.albedo[0] / (mr / px), m.albedo[1] / (mg / px), m.albedo[2] / (mb / px)].map((v) => Math.min(6, Math.max(0.1, v)));
  const lut = k.map((kk) => { const t = new Uint8Array(256); for (let i = 0; i < 256; i++) t[i] = l2s(s2l[i] * kk); return t; });
  const hs = 255 / Math.max(8, h1 - h0);
  for (let i = 0; i < px; i++) {
    const o = i * 4;
    A[o] = lut[0][D[o]]; A[o + 1] = lut[1][D[o + 1]]; A[o + 2] = lut[2][D[o + 2]]; A[o + 3] = ARM[o + 1];
    let nx = Nr[o], ny = Nr[o + 1]; if (m.rot) { const t = nx; nx = 255 - ny; ny = t; }
    N[o] = nx; N[o + 1] = ny; N[o + 2] = Math.min(255, (H[o] - h0) * hs); const ao = ARM[o] / 255; N[o + 3] = Math.round(255 * ao * Math.sqrt(ao));
  }
  return { A, N };
}

export async function createMaterialTextures(renderer, THREE, size = 1024, onProgress) {
  const n = MATS.length;
  // photo layers download while the procedural programs compile; a layer whose files fail falls back to its procedural recipe
  const photoJobs = MATS.map((m) => (m.photo && typeof document !== 'undefined' && !/[?&]photo=0/.test(location.search)) ? loadPhotoLayer(m, size).catch((e) => { console.warn('photo layer ' + m.name + ' unavailable, using procedural:', e.message); return null; }) : null);
  const C = buildMaterials(THREE);
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const mkArray = (srgb) => {
    const rt = new THREE.WebGLArrayRenderTarget(size, size, n, { depthBuffer: false, stencilBuffer: false });
    const t = rt.texture;
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = aniso;
    return rt;
  };
  const rtA = mkArray(true), rtN = mkArray(false);
  // MRT scratch: [0] albedo + roughness (sRGB storage, same quantisation as the array), [1] 16-bit height + AO.
  // The (expensive) material program runs ONCE per layer and writes both.
  const rtH = new THREE.WebGLRenderTarget(size, size, {
    count: 2, depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.UnsignedByteType,
  });
  rtH.textures[0].colorSpace = THREE.SRGBColorSpace;

  const prevRT = renderer.getRenderTarget();
  const prevAutoClear = renderer.autoClear;
  const prevXR = renderer.xr.enabled;
  renderer.autoClear = false; renderer.xr.enabled = false;

  // allocate (incl. mip chain) once, then suppress per-draw mip generation until the final draw
  renderer.initRenderTarget(rtA); renderer.initRenderTarget(rtN); renderer.initRenderTarget(rtH);
  rtA.texture.generateMipmaps = false; rtN.texture.generateMipmaps = false;

  // compile all layer programs in parallel (KHR_parallel_shader_compile) before drawing
  const scene = new THREE.Scene();
  for (const m of [...C.layerMats, C.filterMat, C.copyMat]) {
    const me = new THREE.Mesh(C.geo, m); me.frustumCulled = false; scene.add(me);
  }
  const tc0 = performance.now();
  await renderer.compileAsync(scene, C.camera);
  const tc1 = performance.now();

  const { mesh, camera, filterMat, copyMat } = C;
  const perLayer = [];
  for (let i = 0; i < n; i++) {
    const tl0 = performance.now();
    if (i === n - 1) { rtA.texture.generateMipmaps = true; rtN.texture.generateMipmaps = true; }
    const photo = photoJobs[i] ? await photoJobs[i] : null;
    if (photo) {
      const tA = new THREE.DataTexture(photo.A, size, size, THREE.RGBAFormat); tA.colorSpace = THREE.SRGBColorSpace; tA.needsUpdate = true;
      const tN = new THREE.DataTexture(photo.N, size, size, THREE.RGBAFormat); tN.needsUpdate = true;
      mesh.material = copyMat;
      copyMat.uniforms.uA.value = tA; renderer.setRenderTarget(rtA, i); renderer.render(mesh, camera);
      copyMat.uniforms.uA.value = tN; renderer.setRenderTarget(rtN, i); renderer.render(mesh, camera);
      tA.dispose(); tN.dispose();
      perLayer.push(performance.now() - tl0); if (onProgress) onProgress((i + 1) / n); if (i < n - 1) await yieldFrame();
      continue;
    }
    const mat = C.layerMats[i];
    mat.uniforms.uSize.value = size;
    mesh.material = mat;
    // the last draw into each array target generates its full mip chain (all layers at once)
    if (i === n - 1) { rtA.texture.generateMipmaps = true; rtN.texture.generateMipmaps = true; }
    // pass M: material -> MRT scratch (albedo + roughness, height + AO)
    renderer.setRenderTarget(rtH);
    renderer.render(mesh, camera);
    // pass A: copy albedo + roughness into the array layer
    copyMat.uniforms.uA.value = rtH.textures[0];
    mesh.material = copyMat;
    renderer.setRenderTarget(rtA, i);
    renderer.render(mesh, camera);
    // pass N: normals / cavity
    filterMat.uniforms.uH.value = rtH.textures[1];
    filterMat.uniforms.uSize.value = size;
    filterMat.uniforms.uRelief.value = MAT_RELIEF[i];
    filterMat.uniforms.uTexelM.value = MATS[i].rep / size;
    mesh.material = filterMat;
    renderer.setRenderTarget(rtN, i);
    renderer.render(mesh, camera);
    perLayer.push(performance.now() - tl0);
    if (onProgress) onProgress((i + 1) / n);
    if (i < n - 1) await yieldFrame();
  }

  const tc2 = performance.now();
  renderer.setRenderTarget(prevRT ?? null);
  renderer.autoClear = prevAutoClear; renderer.xr.enabled = prevXR;
  rtH.dispose();

  const layers = MATS.map((m, i) => ({ name: m.name, rep: m.rep, relief: m.relief ?? MAT_RELIEF[i], albedo: m.albedo }));
  return { albedoRough: rtA.texture, normalHeight: rtN.texture, layers, timings: { compileMs: tc1 - tc0, drawMs: tc2 - tc1, perLayer }, _targets: { albedoRough: rtA, normalHeight: rtN } };
}
