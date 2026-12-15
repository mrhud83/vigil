// Shared light state and the patch that makes every MeshStandardMaterial use it:
// one sun with three shadow maps (whole city, near field, boat) and a baked irradiance volume instead of ambient light.
import * as THREE from 'three';
import { SUN_DIR } from '../world/layout.js';

export const SUN = new THREE.Vector3(...SUN_DIR);
export const SUN_COLOR = new THREE.Color(1.0, 0.86, 0.66).multiplyScalar(15.0);
const dummyShadow = new THREE.DepthTexture(1, 1); dummyShadow.compareFunction = THREE.LessEqualCompare;
const dummy3 = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); dummy3.needsUpdate = true;

export const U = {
  slSunDir: { value: SUN.clone() }, slSunCol: { value: SUN_COLOR.clone() },
  slFar: { value: dummyShadow }, slFarMat: { value: new THREE.Matrix4() }, slFarTexel: { value: 1 / 4096 },
  slNear: { value: dummyShadow }, slNearMat: { value: new THREE.Matrix4() }, slNearTexel: { value: 1 / 2048 },
  slBoat: { value: dummyShadow }, slBoatMat: { value: new THREE.Matrix4() },
  slP0: { value: dummy3 }, slP1: { value: dummy3 }, slP2: { value: dummy3 }, slP3: { value: dummy3 },
  slPMin: { value: new THREE.Vector3() }, slPInv: { value: new THREE.Vector3(1, 1, 1) }, slPOn: { value: 0 }, slPScale: { value: 8 },
  slAmbSky: { value: new THREE.Color(0.55, 0.72, 1.0).multiplyScalar(2.2) }, slAmbGround: { value: new THREE.Color(0.5, 0.42, 0.3).multiplyScalar(0.7) },
  slTime: { value: 0 }, slNoise: { value: null }, slCaustic: { value: 1 }, slWind: { value: new THREE.Vector4(0, 0, 1, 0) },
};

export const GLSL_COMMON = /* glsl */`
uniform vec3 slSunDir; uniform vec3 slSunCol;
uniform highp sampler2DShadow slFar; uniform mat4 slFarMat; uniform float slFarTexel;
uniform highp sampler2DShadow slNear; uniform mat4 slNearMat; uniform float slNearTexel;
uniform highp sampler2DShadow slBoat; uniform mat4 slBoatMat;
uniform highp sampler3D slP0; uniform highp sampler3D slP1; uniform highp sampler3D slP2; uniform highp sampler3D slP3;
uniform vec3 slPMin; uniform vec3 slPInv; uniform float slPOn; uniform float slPScale;
uniform vec3 slAmbSky; uniform vec3 slAmbGround; uniform float slTime; uniform sampler2D slNoise;
float slPcf(highp sampler2DShadow m, vec3 c, float r){
  float s = texture(m, c);
  s += texture(m, c + vec3( 0.94, 0.34, 0.) * r); s += texture(m, c + vec3(-0.34, 0.94, 0.) * r);
  s += texture(m, c + vec3(-0.94,-0.34, 0.) * r); s += texture(m, c + vec3( 0.34,-0.94, 0.) * r);
  s += texture(m, c + vec3( 0.47,-0.47, 0.) * r * 0.5); s += texture(m, c + vec3(-0.47, 0.47, 0.) * r * 0.5);
  return s / 7.0; }
float slFarShadow(vec3 wp){ vec4 c = slFarMat * vec4(wp, 1.0); if (c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0) return 1.0; return texture(slFar, c.xyz); }
float slShadow(vec3 wp, vec3 n){
  float ndl = dot(n, slSunDir);
  vec3 p = wp + n * (0.05 + 0.10 * (1.0 - abs(ndl)));
  vec4 c = slNearMat * vec4(p, 1.0); float s;
  vec2 e = abs(c.xy - 0.5);
  float inNear = step(max(e.x, e.y), 0.485) * step(c.z, 1.0) * step(0.0, c.z);
  if (inNear > 0.5) { s = slPcf(slNear, vec3(c.xy, c.z - 0.0006), slNearTexel * 1.6); }
  else { p = wp + n * (0.22 + 0.4 * (1.0 - abs(ndl))); c = slFarMat * vec4(p, 1.0);
    if (c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0) s = 1.0; else s = slPcf(slFar, vec3(c.xy, c.z - 0.0005), slFarTexel * 1.5); }
  vec4 b = slBoatMat * vec4(wp + n * 0.03, 1.0);
  if (b.x > 0.01 && b.y > 0.01 && b.x < 0.99 && b.y < 0.99 && b.z < 1.0 && b.z > 0.0) s *= slPcf(slBoat, vec3(b.xy, b.z - 0.002), 1.3 / 1024.0);
  return s; }
// baked irradiance volume: rgb = irradiance arriving on a surface facing n, a = sky visibility
vec4 slProbe(vec3 wp, vec3 n){
  if (slPOn < 0.5) { float k = n.y * 0.5 + 0.5; return vec4(mix(slAmbGround, slAmbSky, k), 1.0); }
  vec3 q = (wp + n * 1.4 - slPMin) * slPInv; q = clamp(q, vec3(0.004), vec3(0.996));
  vec4 a = texture(slP0, q); vec3 L0 = a.rgb * a.rgb * slPScale;
  vec3 dx = texture(slP1, q).rgb * 2.0 - 1.0, dy = texture(slP2, q).rgb * 2.0 - 1.0, dz = texture(slP3, q).rgb * 2.0 - 1.0;
  vec3 E = L0 * max(vec3(0.12), 1.0 + 2.0 * (dx * n.x + dy * n.y + dz * n.z));
  return vec4(E, a.a); }
`;

const VERT_PARS = /* glsl */`varying vec3 vSLWorld; uniform float slTime;\n`;
const VERT_MAIN = /* glsl */`
  { vec4 slW = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      slW = instanceMatrix * slW;
    #endif
    vSLWorld = (modelMatrix * slW).xyz; }
`;
const FRAG_INDIRECT = /* glsl */`
#if defined( RE_IndirectDiffuse )
  { vec3 slN = inverseTransformDirection(normal, viewMatrix);
    vec4 slP = slProbe(vSLWorld, slN);
    irradiance = slP.rgb * slIndirectScale; iblIrradiance = vec3(0.0);
    #if defined( RE_IndirectSpecular )
      radiance *= mix(0.25, 1.0, slP.a) * slSpecScale;
    #endif
  }
#endif
`;

/** Patch a standard material in place. opts.extra = { pars, vertexPars, vertex, fragment hooks } for surface shaders built on top. */
export function patch(mat, opts = {}) {
  if (mat.userData.slPatched) return mat; mat.userData.slPatched = true;
  const prev = mat.onBeforeCompile, key = (mat.customProgramCacheKey ? mat.customProgramCacheKey() : '') + '|sl|' + (opts.key || '');
  const translucent = mat.userData.translucent || 0;
  mat.onBeforeCompile = (sh, renderer) => {
    if (prev) prev(sh, renderer);
    Object.assign(sh.uniforms, U, opts.uniforms || {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS + (opts.vertexPars || ''))
      .replace('#include <project_vertex>', (opts.vertexPre || '') + '#include <project_vertex>\n' + VERT_MAIN + (opts.vertexPost || ''));
    let lb = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
      `getDirectionalLightInfo( directionalLight, directLight );
       { vec3 slNg = inverseTransformDirection(nonPerturbedNormal, viewMatrix); slSunVis = slShadow(vSLWorld, slNg) * slDirectScale; directLight.color *= slSunVis; }`);
    if (translucent) lb += `\n{ vec3 slN = inverseTransformDirection(normal, viewMatrix); float back = max(0.0, -dot(slN, slSunDir)); reflectedLight.directDiffuse += material.diffuseColor * slSunCol * (back * ${translucent.toFixed(2)} * 0.32) * slSunVisBack(vSLWorld); }\n`;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSLWorld;\nfloat slSunVis = 1.0; float slDirectScale = 1.0; float slIndirectScale = 1.0; float slSpecScale = 1.0;\n' + GLSL_COMMON +
        'float slSunVisBack(vec3 wp){ return slShadow(wp, -slSunDir * 0.0 + slSunDir * 0.6); }\n' + (opts.fragmentPars || ''))
      .replace('#include <lights_fragment_begin>', lb)
      .replace('#include <lights_fragment_end>', FRAG_INDIRECT + '#include <lights_fragment_end>');
    if (opts.fragment) sh.fragmentShader = opts.fragment(sh.fragmentShader);
    if (opts.vertex) sh.vertexShader = opts.vertex(sh.vertexShader);
  };
  mat.customProgramCacheKey = () => key + translucent;
  mat.needsUpdate = true; return mat;
}

/** Depth-only twin of a material, keeping alpha cut-outs. */
const depthCache = new Map();
const plainDepth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
export function depthMaterialFor(mat) {
  if (mat.userData.depthMaterial) return mat.userData.depthMaterial;
  if (!(mat.alphaTest > 0) || !mat.map) return plainDepth;
  if (!depthCache.has(mat)) depthCache.set(mat, new THREE.MeshDepthMaterial({ map: mat.map, alphaTest: mat.alphaTest, side: THREE.DoubleSide }));
  return depthCache.get(mat);
}

/** Three orthographic sun shadow maps. Casters live on layer 2 (static world) and layer 3 (boat). */
export class SunShadows {
  constructor(renderer, { farSize = 4096, nearSize = 2048, boatSize = 1024 } = {}) {
    this.r = renderer; this.nearRange = 34; this.nearCenter = new THREE.Vector3(1e9, 0, 0);
    const mk = s => { const rt = new THREE.WebGLRenderTarget(s, s, { depthBuffer: true, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      rt.depthTexture = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter; return rt; };
    this.far = mk(farSize); this.near = mk(nearSize); this.boat = mk(boatSize);
    U.slFarTexel.value = 1 / farSize; U.slNearTexel.value = 1 / nearSize;
    this.camFar = new THREE.OrthographicCamera(); this.camNear = new THREE.OrthographicCamera(); this.camBoat = new THREE.OrthographicCamera();
    this.camFar.layers.set(2); this.camNear.layers.set(2); this.camBoat.layers.set(3);
    this.bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.casters = [];
  }
  _fit(cam, center, halfW, halfH, depth, texels) {
    const up = Math.abs(SUN.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    cam.position.copy(center).addScaledVector(SUN, depth * 0.5); cam.up.copy(up); cam.lookAt(center); cam.updateMatrixWorld();
    if (texels) { // snap to texel grid so the map does not swim
      const m = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); const c = center.clone().applyMatrix4(m); const tx = halfW * 2 / texels;
      const dx = c.x - Math.round(c.x / tx) * tx, dy = c.y - Math.round(c.y / tx) * tx; cam.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), -dx).addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), -dy); cam.updateMatrixWorld(); }
    cam.left = -halfW; cam.right = halfW; cam.top = halfH; cam.bottom = -halfH; cam.near = 0.5; cam.far = depth; cam.updateProjectionMatrix(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  }
  _render(scene, cam, rt, matUniform) {
    const r = this.r, list = this.casters;
    for (const m of list) { m.userData._m = m.material; m.material = Array.isArray(m.material) ? m.material.map(depthMaterialFor) : depthMaterialFor(m.material); }
    const bg = scene.background; scene.background = null; const prevRT = r.getRenderTarget();
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0xffffff, 1); r.clear(); r.render(scene, cam); r.setRenderTarget(prevRT); r.setClearColor(cc, ca); scene.background = bg;
    for (const m of list) { m.material = m.userData._m; }
    matUniform.value.copy(this.bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  }
  collect(scene) { this.casters.length = 0; scene.traverse(o => { if (o.isMesh && (o.layers.mask & 12)) this.casters.push(o); }); }
  renderFar(scene, bounds) { // bounds {x0,x1,z0,z1,y1}
    const c = new THREE.Vector3((bounds.x0 + bounds.x1) / 2, 20, (bounds.z0 + bounds.z1) / 2); const hw = Math.hypot(bounds.x1 - bounds.x0, bounds.z1 - bounds.z0) / 2;
    this._fit(this.camFar, c, hw, hw * 0.9, 900, 0); this._render(scene, this.camFar, this.far, U.slFarMat); U.slFar.value = this.far.depthTexture; }
  needNear(p) { return this.nearCenter.distanceToSquared(p) > 36; }
  renderNear(scene, p) { this.nearCenter.copy(p); this._fit(this.camNear, new THREE.Vector3(p.x, 8, p.z), this.nearRange, this.nearRange, 400, this.near.width); this._render(scene, this.camNear, this.near, U.slNearMat); U.slNear.value = this.near.depthTexture; }
  renderBoat(scene, p) { this._fit(this.camBoat, new THREE.Vector3(p.x, 3, p.z), 9, 9, 60, 0); this._render(scene, this.camBoat, this.boat, U.slBoatMat); U.slBoat.value = this.boat.depthTexture; }
}
