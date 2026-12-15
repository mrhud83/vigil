// The weathered-masonry surface: scanned stone from a texture array, mapped in world metres, carved by the facade atlas,
// then aged by rules (tide line, algae, moss on ledges, run-off streaks, dirt in cavities, worn arrises).
import * as THREE from 'three';
import { BASE, MOBILE } from './assets.js';
import { patch, U } from './lighting.js';
import { STONES } from '../world/layout.js';

// texture-array layers
export const LAYERS = [...STONES.map(s => s.id), 'medieval_blocks_05', 'mossy_sandstone', 'cliff_side', 'rock_face_03', 'brown_mud_leaves_01', 'coast_sand_rocks_02', 'mossy_rock', 'plastered_stone_wall'];
export const LAYER = Object.fromEntries(LAYERS.map((n, i) => [n, i]));
const TINTS = [...STONES.map(s => s.tint), [0.95, 0.74, 0.58], [1, 1, 1], [0.92, 0.9, 0.86], [0.95, 0.9, 0.84], [1, 1, 1], [1.5, 1.4, 1.2], [1, 1, 1], [1.6, 1.4, 1.2]];

async function loadImage(url) { const r = await fetch(url); const b = await r.blob(); return createImageBitmap(b, { colorSpaceConversion: 'none' }); }
export async function loadArrays(onProgress) {
  const size = MOBILE ? 512 : 1024, dir = MOBILE ? 'tex_s/' : 'tex/';
  const mk = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array(size * size * 4 * LAYERS.length), size, size, LAYERS.length); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };
  const out = { alb: mk(true), nor: mk(false), arm: mk(false) };
  const cv = new OffscreenCanvas(size, size), cx = cv.getContext('2d', { willReadFrequently: true });
  let done = 0;
  await Promise.all(LAYERS.flatMap((id, li) => [['d', 'alb'], ['n', 'nor'], ['a', 'arm']].map(async ([sfx, key]) => {
    const img = await loadImage(BASE + dir + id + '_' + sfx + '.webp');
    cx.globalCompositeOperation = 'copy'; cx.drawImage(img, 0, 0, size, size); const px = cx.getImageData(0, 0, size, size).data;
    out[key].image.data.set(px, li * size * size * 4); out[key].needsUpdate = true; img.close(); onProgress && onProgress(++done / (LAYERS.length * 3));
  })));
  return out;
}

export function makeNoiseTexture() { // tileable smooth noise, 4 independent channels
  const n = 256, d = new Uint8Array(n * n * 4);
  const h = (x, y, s) => { let v = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, p, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = (a, b) => h(((a % p) + p) % p, ((b % p) + p) % p, s);
    return w(xi, yi) * (1 - u) * (1 - v) + w(xi + 1, yi) * u * (1 - v) + w(xi, yi + 1) * (1 - u) * v + w(xi + 1, yi + 1) * u * v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { let s = 0, a = 0.5, p = 8, tot = 0; for (let o = 0; o < 5; o++) { s += a * vn(i / n * p, j / n * p, p, c * 17 + o); tot += a; a *= 0.5; p *= 2; }
    d[(j * n + i) * 4 + c] = Math.max(0, Math.min(255, ((s / tot - 0.5) * 1.9 + 0.5) * 255)); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const FRAG_PARS = /* glsl */`
uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNor; uniform highp sampler2DArray tArm;
uniform vec3 uTint[${LAYERS.length}];
uniform float slCaustic;
#ifdef FACADE
uniform sampler2D tAtlasN; uniform sampler2D tAtlasM; varying vec2 vAUv;
#endif
varying vec3 sT; varying vec3 sB; varying vec3 sN; varying vec4 vInst;
vec3 slAlb; float slRough; float slAO; vec3 slWN; vec3 slGN; float slWet;
`;
const FRAG_SURFACE = /* glsl */`
{
  vec3 T = normalize(sT), Bv = normalize(sB), Nn = normalize(sN);
  vec3 p = vec3(dot(vSLWorld, T), dot(vSLWorld, Bv), dot(vSLWorld, Nn));
  float y = vSLWorld.y;
  #ifdef FACADE
    vec4 an = texture2D(tAtlasN, vAUv); vec4 am = texture2D(tAtlasM, vAUv);
    if (am.g < 0.5) discard;
    vec3 nl = normalize(an.xyz * 2.0 - 1.0);
    float aoA = am.r, curv = am.a, orn = am.b;
  #else
    vec3 nl = Nn; T = vec3(1.0, 0.0, 0.0); Bv = vec3(0.0, 1.0, 0.0); Nn = vec3(0.0, 0.0, 1.0); p = vSLWorld; float aoA = 1.0, curv = 0.5, orn = 0.0;
  #endif
  float layer = floor(vInst.x + 0.5), sc = vInst.z, seed = vInst.y;
  vec3 w = pow(abs(nl), vec3(5.0)); w /= (w.x + w.y + w.z);
  vec2 uz = p.xy / sc + seed * 7.3, ux = p.zy / sc + seed * 3.1, uy = p.xz / sc;
  vec3 alb = texture(tAlb, vec3(uz, layer)).rgb * w.z + texture(tAlb, vec3(ux, layer)).rgb * w.x + texture(tAlb, vec3(uy, layer)).rgb * w.y;
  // break the repeat with a larger, rotated copy
  vec4 nz = texture2D(slNoise, p.xy / 19.0 + seed), nz2 = texture2D(slNoise, vec2(p.x / 2.9 + seed * 5.0, p.y / 23.0)), nz3 = texture2D(slNoise, p.xy / 3.7 + p.z * 0.11);
  vec3 alb2 = texture(tAlb, vec3(mat2(0.8, 0.6, -0.6, 0.8) * (uz * 0.41) + 0.37, layer)).rgb;
  alb = mix(alb, alb2 * (0.5 + alb), 0.32 * smoothstep(0.3, 0.7, nz.g) * w.z);
  vec2 ud = w.z > max(w.x, w.y) ? uz : (w.x > w.y ? ux : uy);
  vec3 tn = texture(tNor, vec3(ud, layer)).xyz * 2.0 - 1.0; vec3 arm = texture(tArm, vec3(ud, layer)).rgb;
  vec3 nd = w.z > max(w.x, w.y) ? vec3(nl.xy + tn.xy * 0.9, nl.z) : (w.x > w.y ? vec3(nl.x, nl.y + tn.y * 0.9, nl.z + tn.x * 0.9) : vec3(nl.x + tn.x * 0.9, nl.y, nl.z + tn.y * 0.9));
  nd = normalize(nd);
  alb *= uTint[int(layer)] * vInst.w;
  // per-block and large-scale tone
  alb *= 0.80 + 0.42 * nz.r; alb = mix(alb, alb * vec3(1.08, 0.97, 0.86), nz.b);
  float rough = mix(0.72, 1.0, arm.g);
  float ao = aoA * mix(1.0, arm.r, 0.7);
  // dirt gathers in the cut; arrises wear pale
  alb *= mix(vec3(0.36, 0.31, 0.27), vec3(1.0), smoothstep(0.15, 0.92, aoA));
  alb *= 1.0 + 0.30 * smoothstep(0.56, 0.78, curv) - 0.16 * smoothstep(0.44, 0.25, curv);
  alb = mix(alb, alb * vec3(1.10, 0.98, 0.80), orn * 0.5);
  // run-off streaks under ledges
  float streak = smoothstep(0.52, 0.86, nz2.g) * smoothstep(0.2, 0.75, nz.a);
  alb *= mix(vec3(1.0), vec3(0.50, 0.47, 0.42), streak * 0.75 * w.z);
  // lichen and moss on anything that faces the sky, thicker low down and in the damp
  float up = smoothstep(0.30, 0.75, nl.y);
  float damp = mix(1.0, 0.35, smoothstep(2.0, 26.0, y));
  float moss = clamp(up * (0.35 + 0.9 * nz3.r) * damp + smoothstep(0.72, 0.9, nz3.g * damp) * 0.5 * (1.0 - aoA + 0.3), 0.0, 1.0);
  vec3 mossCol = mix(vec3(0.085, 0.105, 0.03), vec3(0.20, 0.19, 0.07), nz3.b);
  alb = mix(alb, mossCol, moss * 0.85); rough = mix(rough, 1.0, moss);
  alb = mix(alb, alb * 1.25 + 0.03, up * (1.0 - moss) * 0.5);                         // pale dust and droppings on dry ledges
  // the tide: algae, a dark wet band, a salt line
  float tide = 0.45 + 0.5 * nz2.r + 0.25 * nz.g;
  float algae = smoothstep(tide + 0.9, tide * 0.4, y);
  alb = mix(alb, vec3(0.045, 0.075, 0.03) + alb * 0.25, algae * 0.9);
  float salt = smoothstep(0.25, 0.0, abs(y - tide - 0.75)) * 0.3 * nz3.a; alb = mix(alb, vec3(0.62, 0.58, 0.5), salt);
  slWet = smoothstep(tide * 0.7 + 0.25, 0.02, y);
  alb *= mix(1.0, 0.42, slWet); rough = mix(rough, 0.42, slWet); nd = normalize(mix(nd, nl, slWet * 0.6));
  // high walls bleach a little
  alb = mix(alb, vec3(dot(alb, vec3(0.33))) * 1.08, 0.14 * smoothstep(8.0, 40.0, y));
  slAlb = alb; slRough = rough; slAO = ao;
  slWN = normalize(T * nd.x + Bv * nd.y + Nn * nd.z);
  #ifdef FACADE
    slGN = Nn;
  #else
    slGN = nl;
  #endif
  slDirectScale = mix(0.55, 1.0, smoothstep(0.1, 0.8, aoA));
  diffuseColor.rgb = slAlb;
}
`;
const FRAG_AFTER_LIGHTS = /* glsl */`
  reflectedLight.indirectDiffuse *= slAO; reflectedLight.indirectSpecular *= slAO * slAO;
  { // light thrown up by the moving water onto sunlit stone near the surface
    float h = vSLWorld.y; float k = smoothstep(4.5, 0.2, h) * step(0.0, h) * slCaustic * 0.55;
    if (k > 0.001) { vec3 wp = vec3(vSLWorld.x, 0.15, vSLWorld.z) + slGN * (1.0 + h * 0.6);
      float lit = slFarShadow(wp);
      vec2 cu = vec2(dot(vSLWorld, normalize(sT)), h) * 0.55;
      float c1 = texture2D(slNoise, cu * 0.5 + vec2(slTime * 0.021, slTime * 0.034)).r, c2 = texture2D(slNoise, cu * 0.5 * 1.7 - vec2(slTime * 0.027, -slTime * 0.019)).g;
      float ca = pow(1.0 - abs(c1 - c2) * 2.2, 6.0);
      reflectedLight.directDiffuse += slAlb * slSunCol * (0.040 * ca * k * lit); } }
`;

export function makeStoneMaterial(arrays, { facade = false, atlasN = null, atlasM = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.defines = facade ? { FACADE: 1 } : {};
  const uniforms = { tAlb: { value: arrays.alb }, tNor: { value: arrays.nor }, tArm: { value: arrays.arm }, uTint: { value: TINTS.map(t => new THREE.Vector3(...t)) }, slCaustic: U.slCaustic };
  if (facade) { uniforms.tAtlasN = { value: atlasN }; uniforms.tAtlasM = { value: atlasM }; }
  patch(m, { key: 'stone' + (facade ? 'F' : 'G'), uniforms,
    vertexPars: 'attribute vec4 aInst; varying vec3 sT; varying vec3 sB; varying vec3 sN; varying vec4 vInst;\n#ifdef FACADE\nvarying vec2 vAUv;\n#endif\n',
    vertexPost: /* glsl */`
      vInst = aInst;
      #ifdef FACADE
        vAUv = uv;
        mat3 slM = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          slM = slM * mat3(instanceMatrix);
        #endif
        sT = slM[0]; sB = slM[1]; sN = slM[2];
      #else
        vec3 slWn = normalize(mat3(modelMatrix) * normal);
        sN = slWn; sT = normalize(abs(slWn.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 1.0, 0.0), slWn)); sB = cross(sN, sT);
      #endif
    `,
    fragmentPars: FRAG_PARS,
    fragment: fs => fs.replace('#include <map_fragment>', FRAG_SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = slRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * slWN); nonPerturbedNormal = normalize(mat3(viewMatrix) * slGN);')
      .replace('#include <aomap_fragment>', FRAG_AFTER_LIGHTS),
  });
  if (facade) { const d = new THREE.MeshDepthMaterial({ alphaMap: atlasM, alphaTest: 0.5, side: THREE.DoubleSide }); m.userData.depthMaterial = d; }
  return m;
}
