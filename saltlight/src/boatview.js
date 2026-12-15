// Preview harness for the boat (not shipped). boatview.html?view=side|stern|deck|bow|cat|top|helm|quarter&fill=..&boom=..&luff=..&rudder=..&t=..
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import * as A from './assets.js';
import {createBoat} from './boat.js';

const q = new URLSearchParams(location.search);
const num = (k, d) => q.has(k) ? +q.get(k) : d;
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = num('exp', 0.62);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 2000);

// sky (preview only)
const hdr = await new HDRLoader().loadAsync('raw/hdri/kloofendal_48d_partly_cloudy_puresky_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; scene.background = hdr;
scene.environmentIntensity = 0.55; scene.backgroundIntensity = 0.55;
scene.environmentRotation.y = scene.backgroundRotation.y = num('sky', 0.6);

// low warm sun
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - num('sunel', 30)), THREE.MathUtils.degToRad(num('sunaz', -125))).normalize();
const sun = new THREE.DirectionalLight(0xffd9a8, num('sun', 5.2)); sun.position.copy(sunDir).multiplyScalar(30); sun.target.position.set(0, 2.5, 0);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 9; sc.bottom = -7; sc.near = 5; sc.far = 60;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2;
scene.add(sun, sun.target);

// water
const water = new Reflector(new THREE.PlaneGeometry(600, 600), {textureWidth: 1024, textureHeight: 1024, color: 0x6f8f84, clipBias: 0.003});
water.rotation.x = -Math.PI / 2; water.renderOrder = 1000; scene.add(water);
// soft shadow catcher on the water
const sh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({opacity: 0.45})); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; sh.receiveShadow = true; sh.renderOrder = 1001; scene.add(sh);

const boat = await createBoat();
scene.add(boat.group);
if (q.has('heel')) boat.group.rotation.z = +q.get('heel');
if (q.has('cat')) boat._cat.dbg(...q.get('cat').split(',').map(Number));

// preview-only back-lit transmission for materials flagged userData.translucent
const sunView = {value: new THREE.Vector3()}, sunCol = {value: sun.color.clone().multiplyScalar(sun.intensity)};
boat.group.traverse(o => { const m = o.material; if (!m || !m.userData || !m.userData.translucent || m.userData.__pv) return; m.userData.__pv = 1;
  const prev = m.onBeforeCompile, k = m.userData.translucent, pk = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.uSunV = sunView; sh.uniforms.uSunC = sunCol;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunV; uniform vec3 uSunC;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float bl = max(dot(-normal, uSunV), 0.0); reflectedLight.directDiffuse += diffuseColor.rgb * pow(diffuseColor.rgb + 0.08, vec3(0.35)) * uSunC * bl * ${k.toFixed(2)} * 0.6; }`); };
  m.customProgramCacheKey = () => pk + '|pvtrans'; m.needsUpdate = true; });

const v = q.get('view') || 'quarter'; const H = boat.anchors.helm, B = boat.anchors.bow;
const views = {
  side: [[-17, 4.2, 0.2], [0, 4.4, -0.2], 38], side2: [[17, 3.0, 0.5], [0, 4.2, -0.2], 38], hull: [[-8.5, 1.3, 0.6], [0, 0.6, 0.1], 36],
  stern: [[-3.5, 2.4, -19], [0, 4.6, 0], 36], quarter: [[-9, 3.2, -9], [0, 3.6, 0], 42], bowq: [[-7, 2.2, 10], [0, 3.4, 0.5], 44],
  bow: [[-2.3, 0.45, 6.3], [0.5, 3.4, 1.4], 64], top: [[0.01, 16, 0], [0, 0, 0], 40], topdeck: [[0.01, 9, 0], [0, 0, 0], 50],
  deck: [[B.x - 0.25, B.y + 0.42, B.z - 1.45], [B.x + 0.02, B.y + 0.36, B.z], 48], cat: [[B.x - 0.75, B.y + 0.38, B.z - 0.75], [B.x, B.y + 0.25, B.z], 30],
  catf: [[B.x - 0.1, B.y + 0.33, B.z + 0.9], [B.x, B.y + 0.27, B.z], 30], catl: [[B.x + 0.9, B.y + 0.33, B.z + 0.1], [B.x, B.y + 0.27, B.z], 30], catb: [[B.x + 0.3, B.y + 0.5, B.z - 0.85], [B.x, B.y + 0.25, B.z], 30],
  helm: [[H.x, H.y, H.z], [H.x * 0.3, H.y - 0.05, H.z + 6], 62], inside: [[-0.3, 2.6, -3.9], [0, 0.2, 0.3], 50], mid: [[-2.6, 1.9, -1.6], [0, 0.5, 0.6], 50],
  sternc: [[-2.2, 1.5, -5.6], [0, 0.6, -3.0], 40], rig: [[-5, 5.5, 3], [0, 5.2, 1.2], 30], bowc: [[-2.6, 1.6, 5.4], [0, 0.9, 3.0], 40], sail: [[-9, 6, -2], [0, 6, -1.5], 45],
};
if (q.has('hd')) { const a = +q.get('hd'), d = num('hdd', 0.5), hc = [B.x, B.y + 0.33, B.z + 0.06]; views.head = [[hc[0] + Math.sin(a) * d, hc[1] + num('hdy', 0.03), hc[2] + Math.cos(a) * d], hc, 30]; }
if (q.has('noeyes')) boat._cat.group.traverse(o => { if (o.isMesh && o.material.emissiveMap) o.visible = false; });
const [cp, ct, fov] = views[v] || views.quarter;
camera.position.set(...cp); camera.fov = num('fov', fov); camera.updateProjectionMatrix();
if (q.has('cam')) camera.position.set(...q.get('cam').split(',').map(Number));
const target = new THREE.Vector3(...(q.has('tgt') ? q.get('tgt').split(',').map(Number) : ct)); camera.lookAt(target);
const ctl = new OrbitControls(camera, renderer.domElement); ctl.target.copy(target); ctl.update();

const state = {t: num('t', 3.7), boom: num('boom', 0.3), fill: num('fill', 0.8), luff: num('luff', 0), rudder: num('rudder', 0.15), speed: num('speed', 2), heel: num('heel', 0)};
function frame(dt = 0) { boat.update(dt, state); sunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse); renderer.render(scene, camera); }
window.__boat = boat; window.__state = state;
window.__frame = () => { // settle animation state deterministically, then draw
  for (let i = 0; i < 40; i++) { state.t += 1 / 30; boat.update(1 / 30, state); } frame(0); };
window.__stats = () => { // boat only, no shadows
  const bg = scene.background; water.visible = false; sh.visible = false; scene.background = null; renderer.shadowMap.enabled = false; sun.castShadow = false; renderer.info.autoReset = false; renderer.info.reset(); boat.update(0, state); renderer.render(scene, camera);
  const r = {triangles: renderer.info.render.triangles, calls: renderer.info.render.calls}; let n = 0, tris = 0; boat.group.traverse(o => { if (o.isMesh) { n++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); r.meshes = n; r.geomTris = Math.round(tris);
  const t0 = performance.now(); for (let i = 0; i < 300; i++) { state.t += 0.016; boat.update(0.016, state); } r.updateMs = +((performance.now() - t0) / 300).toFixed(3);
  renderer.info.autoReset = true; water.visible = true; sh.visible = true; scene.background = bg; renderer.shadowMap.enabled = true; sun.castShadow = true; return r; };
// wait for every texture
await new Promise(res => { const c = () => (A.loaded >= A.pending ? res() : setTimeout(c, 50)); c(); });
frame(0); window.__ready = true;
if (!q.has('still')) { let last = performance.now(); const loop = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!window.__frozen) { state.t += dt; ctl.update(); frame(dt); } requestAnimationFrame(loop); }; if (!navigator.webdriver) requestAnimationFrame(loop); }
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
