// createCityMaterials({ engine, quality, city }): every surface of the city, photographed sources, one light model (render/common.glsl.js).
// How to use it: docs/SURFACES.md
import * as THREE from 'three';
import { createWater } from './water.js';
import { createTextures } from './materials/textures.js';
import { STONE_VERT, SWAY_GLSL, stoneFrag, NAMED } from './materials/stone.js';
import { GROUND_VERT, GROUND_FRAG, groundUniforms } from './materials/ground.js';
import { TILE_VERT, TILE_FRAG, buildRoofTiles } from './materials/rooftiles.js';
import { buildFacades, buildFacade } from './materials/kit.js';
import { WALL_VERT, WALL_FRAG } from './materials/wall.js';
import { ROOF_VERT, ROOF_FRAG, roofSunTable } from './materials/roof.js';

const STEPS = { low: [0, 0, 0], medium: [9, 0, 0], high: [14, 8, 10], ultra: [18, 10, 14], cine: [40, 20, 32] };
export function createCityMaterials({ engine, quality = engine.quality, city = 'florence', base, onProgress } = {}) {
  const T = createTextures({ renderer: engine.renderer, quality, base, onProgress }), [march, shade, wall] = STEPS[quality] || STEPS.high;
  const M = { textures: T, ready: T.ready, city, quality, uniforms: { ...T.uniforms, tRoofSun: { value: roofSunTable() } } };
  const make = (o) => engine.litShader({ glslVersion: THREE.GLSL3, ...o, uniforms: { ...M.uniforms, ...(o.uniforms || {}) }, defines: { ...(march ? { ROOF_MARCH: march } : {}), ...(shade ? { ROOF_SHADOW: shade } : {}), ...(wall ? { WALL_MARCH: wall } : {}), ...(o.defines || {}) } });
  M.make = make; M.air = { value: new THREE.Vector4(1.2, 0.5, 0.3, 0) };      // wind x, z in m/s, gust, time
  const clothDepth = new THREE.ShaderMaterial({ name: 'cloth-depth', glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uBreeze: M.air }, vertexShader: `in vec4 aSway; uniform vec4 uBreeze;\n${SWAY_GLSL}\nvoid main(){ vec4 w=modelMatrix*vec4(position,1.0); w.xyz+=clothSway(w.xyz,aSway); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: 'layout(location=0) out vec4 c; void main(){ c=vec4(1.0); }' });
  M.buildFacades = (walls) => buildFacades({ walls, mats: M, engine }); M.buildFacade = (wall, matrix) => buildFacade(wall, matrix, M, engine);
  M.roof = make({ name: 'roof', vertexShader: ROOF_VERT, fragmentShader: ROOF_FRAG });
  M.wall = make({ name: 'wall', vertexShader: WALL_VERT, fragmentShader: WALL_FRAG });
  M.tiles = make({ name: 'roof-tiles', vertexShader: TILE_VERT, fragmentShader: TILE_FRAG, side: THREE.DoubleSide });
  M.buildRoofTiles = (planes) => buildRoofTiles({ planes, material: M.tiles, engine });
  M.ground = make({ name: 'ground', vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, uniforms: groundUniforms() });
  // class map: Uint8Array w x h, first row = smallest z; box = [minX, minZ, sizeX, sizeZ]
  M.setGroundClasses = (data, w, h, box) => { const t = new THREE.DataTexture(data, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; M.ground.uniforms.uClass.value.dispose(); M.ground.uniforms.uClass.value = t; M.ground.uniforms.uClassBox.value.fromArray(box); M.ground.uniforms.uClassOn.value = 1; };
  M.river = createWater({ engine, quality }); M.water = M.river.material;
  const cache = new Map();
  M.roofFlat = (name) => { if (!cache.has(name)) cache.set(name, make({ name, vertexShader: ROOF_VERT, fragmentShader: ROOF_FRAG, vertexColors: true, defines: { ROOF_PLAIN: name === 'roof_pantile_new' ? '2.0' : '0.0', ROOF_AGE: name === 'roof_pantile_new' ? '20.0' : '150.0' } })); return cache.get(name); };
  // material by name from CONTRACT.md. o.instanced only changes nothing visible: three sets the instancing defines itself
  M.get = (name) => {
    if (name === 'roof_coppo' || name === 'roof_embrice' || name === 'roof_pantile_new') return M.roofFlat(name);
    if (name.startsWith('foliage')) return M.foliage ? M.foliage(name) : M.get('grass');
    if (name === 'water') return M.water;
    if (!NAMED[name]) throw new Error('unknown surface ' + name);
    if (!cache.has(name)) { const d = NAMED[name], m = make({ name, vertexShader: STONE_VERT, fragmentShader: stoneFrag(name), vertexColors: true, side: d.trans ? THREE.DoubleSide : THREE.FrontSide, uniforms: d.sway ? { uBreeze: M.air } : {}, defines: d.sway ? { SWAY: 1 } : {} }); if (d.sway) m.userData.depthMaterial = clothDepth; cache.set(name, m); }
    return cache.get(name);
  };
  M.instanced = M.get; M.names = Object.keys(NAMED);
  let clock = 0; M.update = (dt = 0) => { clock += dt; M.air.value.w = clock; M.river.setTime(clock); }; M.setTime = (t) => { clock = t; M.air.value.w = t; M.river.setTime(t); }; M.setWind = (x, z, gust = 0) => { M.air.value.x = x; M.air.value.y = z; M.air.value.z = gust; M.river.setWind(x, z, gust); };
  M.shutterTone = (c, tone) => { const t = 0.72 + 0.5 * tone; return new THREE.Color(t, t * 0.97, t * 0.92); };
  M.dispose = () => { T.dispose(); M.river.dispose(); M.uniforms.tRoofSun.value.dispose(); };
  return M;
}
