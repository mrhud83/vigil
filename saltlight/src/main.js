// Saltlight: boot, frame loop, cameras, controls, discoveries.
import * as THREE from 'three';
import * as assets from './assets.js';
import { MOBILE, BASE, model } from './assets.js';
import { U, SUN, SUN_COLOR, SunShadows, patch } from './lighting.js';
import { loadArrays, makeNoiseTexture } from './stone.js';
import { buildWorld } from './world.js';
import { Water } from './water.js';
import { Post } from './post.js';
import { Sailing } from './sim.js';
import { createBoat } from './boat.js';
import { createAudio } from './audio.js';
import { makeWorld, makeCollision, START, DISCOVERIES } from '../world/layout.js';
import { BAYS } from '../world/bays.js';

const Q = new URLSearchParams(location.search), HOLD = Q.has('hold');
const $ = id => document.getElementById(id);
const canvas = $('world'), bar = document.querySelector('#bar i');
const progress = (p, label) => { if (bar) bar.style.width = Math.round(p * 100) + '%'; if (label && $('go')) $('go').textContent = label; };
if (MOBILE || navigator.maxTouchPoints > 0) document.body.classList.add('touch');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
let resScale = +(Q.get('res') || 1);
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(56, 1, 0.15, 6000);
const sun = new THREE.DirectionalLight(SUN_COLOR, 1); sun.position.copy(SUN); scene.add(sun);
U.slNoise.value = makeNoiseTexture();

// ---------------------------------------------------------------- load
progress(0.04, 'Reading the charts');
const world = makeWorld(BAYS), collision = makeCollision(world.colliders);
const probesP = (async () => { try { const j = await fetch(BASE + 'world/probes.json').then(r => r.json()); const res = await fetch(BASE + 'world/probes.bin.gz');
    const buf = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); const n = j.nx * j.ny * j.nz * 4;
    ['slP0', 'slP1', 'slP2', 'slP3'].forEach((k, i) => { const t = new THREE.Data3DTexture(buf.subarray(i * n, (i + 1) * n), j.nx, j.ny, j.nz); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; U[k].value = t; });
    U.slPMin.value.set(j.x0 - j.dx / 2, j.y0 - j.dy / 2, j.z0 - j.dz / 2); U.slPInv.value.set(1 / (j.nx * j.dx), 1 / (j.ny * j.dy), 1 / (j.nz * j.dz)); U.slPScale.value = j.scale; U.slPOn.value = Q.has('noprobe') ? 0 : 1; return j; } catch (e) { console.warn('no probes', e); return null; } })();
const arrays = await loadArrays(p => progress(0.05 + p * 0.3, 'Quarrying stone'));
const W = await buildWorld(scene, world, arrays, p => progress(0.35 + p * 0.3, 'Raising the city'));
const probes = await probesP; if (probes) W.sky.material.uniforms.uRot.value = probes.skyRot;
progress(0.7, 'Stepping the mast');
const boat = await createBoat(); scene.add(boat.group); boat.group.rotation.order = 'YXZ';
boat.group.traverse(o => { if (o.isMesh) { o.layers.enable(3); o.frustumCulled = false; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m.isMeshStandardMaterial) patch(m, { key: 'boat' }); } });
const sim = new Sailing(collision, START, boat.dims);
const audio = createAudio(); let muted = false;

// lanterns at the shrines
const lanterns = [];
{ const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,160,1)'); gr.addColorStop(0.25, 'rgba(255,170,80,.45)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lm = await model('wooden_lantern_01').catch(() => null);
  for (const l of world.lanterns) { const g = new THREE.Group(); g.position.set(l.x, l.y, l.z);
    if (lm) { const m = lm.clone(true); m.scale.setScalar(1.6); m.traverse(o => { if (o.isMesh) { if (o.material.transparent) o.visible = false; else patch(o.material, { key: 'prop' }); } }); g.add(m); }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) })); core.position.y = 0.3; g.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color(0, 0, 0) })); glow.position.y = 0.3; glow.scale.setScalar(2.6); g.add(glow);
    scene.add(g); lanterns.push({ ...l, core, glow, lit: 0, on: false }); } }

// motes that only show where the sun reaches
const motes = (() => { const n = MOBILE ? 5000 : 16000, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 70; p[i * 3 + 1] = Math.random() * 30; p[i * 3 + 2] = Math.random() * 70; s[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 1 } },
    vertexShader: /* glsl */`uniform highp sampler2DShadow slFar; uniform mat4 slFarMat; uniform float slTime; uniform vec3 slSunDir; uniform float uPx; attribute float aS; varying float vA;
      void main(){ vec3 p = position + vec3(sin(slTime * 0.21 + aS * 40.0), sin(slTime * 0.17 + aS * 70.0) * 0.6 - slTime * 0.02, cos(slTime * 0.19 + aS * 55.0)) * 0.9;
        p = mod(p - cameraPosition + vec3(35.0, 6.0, 35.0), vec3(70.0, 30.0, 70.0)) + cameraPosition - vec3(35.0, 6.0, 35.0); if (p.y < 0.1) p.y = 0.1 + aS * 3.0;
        vec4 c = slFarMat * vec4(p, 1.0); float vis = texture(slFar, c.xyz); vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = vis * smoothstep(0.6, 3.0, d) * smoothstep(42.0, 18.0, d) * (0.35 + 0.65 * aS); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (0.7 + aS) * 14.0 / max(d, 1.0); }`,
    fragmentShader: `precision highp float; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r) * vA; gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a * 2.6, a); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; const s2 = new THREE.Scene(); s2.add(pts); return { scene: s2, mat: m }; })();

const water = new Water(renderer, collision, { x0: -340, x1: 340, z0: -430, z1: 270 });
const post = new Post(renderer);
{ const pm = new THREE.PMREMGenerator(renderer); const s = new THREE.Scene(); s.add(W.sky.clone()); scene.environment = pm.fromScene(s, 0, 0.1, 100).texture; scene.environmentIntensity = 0.4; pm.dispose(); }
const shadows = new SunShadows(renderer, { farSize: +(Q.get('sf') || (MOBILE ? 2048 : 4096)), nearSize: +(Q.get('sn') || (MOBILE ? 1024 : 2048)) });
progress(0.86, 'Waiting for the light');
boat.group.visible = false; shadows.collect(scene);
W.facades.setAll(1); W.trees.setAll(1); shadows.renderFar(scene, { x0: -215, x1: 245, z0: -330, z1: 215 }); boat.group.visible = true;
shadows.renderBoat(scene, new THREE.Vector3(START.x, 0, START.z));

function resize() { const dpr = Math.min(devicePixelRatio || 1, MOBILE ? 1.25 : 1.5) * resScale; const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h); water.setSize(w, h); motes.mat.uniforms.uPx.value = h / 720; }
resize(); addEventListener('resize', resize);

// ---------------------------------------------------------------- input
const keys = {}; const input = { steer: 0, scull: 0, brake: false }; let camMode = +(Q.get('cam') || 1), orbit = { yaw: 0, pitch: 0, idle: 9, zoom: 1 }, started = false, hud = true;
const setCam = m => { camMode = (m + 3) % 3; };
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (!started) return;
  if (e.code === 'KeyC') setCam(camMode + 1); if (e.code === 'Digit1') setCam(0); if (e.code === 'Digit2') setCam(1); if (e.code === 'Digit3') setCam(2);
  if (e.code === 'Space') { sim.sailUp = sim.sailUp ? 0 : 1; e.preventDefault(); }
  if (e.code === 'KeyM') { muted = !muted; audio.setMaster(muted ? 0 : 0.9); }
  if (e.code === 'KeyH') { hud = !hud; for (const id of ['hud', 'dots']) $(id).classList.toggle('off', !hud); } });
addEventListener('keyup', e => { keys[e.code] = false; });
let drag = null; canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; orbit.yaw -= (e.clientX - drag.x) * 0.0045; orbit.pitch = Math.max(-0.5, Math.min(0.9, orbit.pitch + (e.clientY - drag.y) * 0.0035)); drag.x = e.clientX; drag.y = e.clientY; orbit.idle = 0; });
const endDrag = e => { if (drag && drag.id === e.pointerId) drag = null; }; canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', e => { orbit.zoom = Math.max(0.55, Math.min(1.8, orbit.zoom * (1 + Math.sign(e.deltaY) * 0.08))); e.preventDefault(); }, { passive: false });
const hold = (id, on, off) => { const b = $(id); if (!b) return; b.addEventListener('pointerdown', e => { e.preventDefault(); on(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, off); };
const touch = { l: 0, r: 0, o: 0 }; hold('bL', () => touch.l = 1, () => touch.l = 0); hold('bR', () => touch.r = 1, () => touch.r = 0); hold('bO', () => touch.o = 1, () => touch.o = 0); $('bC')?.addEventListener('click', () => setCam(camMode + 1));

// ---------------------------------------------------------------- discoveries
let found = new Set(); try { found = new Set(JSON.parse(localStorage.getItem('saltlight.found') || '[]')); } catch (e) {}
const dots = $('dots'); DISCOVERIES.forEach(d => { const i = document.createElement('i'); i.id = 'dot-' + d.id; if (found.has(d.id)) i.className = 'f'; dots.appendChild(i); });
for (const l of lanterns) if (found.has(l.id)) l.on = true;
let toastT = 0; function toast(n, s) { const t = $('toast'); t.querySelector('.n').textContent = n; t.querySelector('.s').textContent = s; t.classList.add('on'); toastT = 6.5; }
function discover(d) { found.add(d.id); try { localStorage.setItem('saltlight.found', JSON.stringify([...found])); } catch (e) {}
  $('dot-' + d.id)?.classList.add('f'); toast(d.name, d.sub); audio.event('discover', { pan: 0, gain: 1 }); for (const l of lanterns) if (l.id === d.id) { l.on = true; setTimeout(() => audio.event('lantern', { gain: 0.8 }), 1400); }
  if (d.id === 'bell') setTimeout(() => audio.event('bell', { gain: 1 }), 2500); if (d.id === 'roost') setTimeout(() => audio.event('heron', { pan: -0.4, gain: 1 }), 1200);
  if (found.size === DISCOVERIES.length) setTimeout(() => toast('Every lamp is lit', 'the city remembers you'), 9000); }

// ---------------------------------------------------------------- cameras
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantTgt = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(); let camYaw = START.heading, camInit = false, camDist = 1;
function updateCamera(dt) {
  orbit.idle += dt; if (orbit.idle > 3.5 && !drag) { const k = 1 - Math.exp(-dt * 1.2); orbit.yaw -= orbit.yaw * k; orbit.pitch -= orbit.pitch * k; }
  let dy = sim.heading - camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camYaw += dy * (1 - Math.exp(-dt * 2.2));
  const g = boat.group; let fov = 56;
  if (camMode === 0) { // on board, at the helm
    wantPos.copy(boat.anchors.helm); wantPos.y += 0.12; g.localToWorld(wantPos); const yaw = sim.heading + orbit.yaw, pt = -0.04 + orbit.pitch * 0.9;
    wantTgt.set(wantPos.x + Math.sin(yaw) * Math.cos(pt) * 10, wantPos.y - Math.sin(pt) * 10 + 0.2, wantPos.z + Math.cos(yaw) * Math.cos(pt) * 10); fov = 64;
  } else { const high = camMode === 2, dist = (high ? 17 : 10.5) * orbit.zoom, hgt = (high ? 9.5 : 2.5) + orbit.pitch * (high ? 10 : 7), yaw = camYaw + orbit.yaw;
    wantTgt.set(sim.x + Math.sin(sim.heading) * (high ? 3.5 : 1.2), high ? 2.6 : 3.1, sim.z + Math.cos(sim.heading) * (high ? 3.5 : 1.2));
    // stay out of the stone: shorten the arm until the camera has clear water under it
    let k = 1; for (let i = 0; i < 14; i++) { const t = 1 - i / 14 * 0.86; if (collision.dist(sim.x - Math.sin(yaw) * dist * t, sim.z - Math.cos(yaw) * dist * t) > 0.9) { k = t; break; } k = t; }
    camDist += (k - camDist) * (1 - Math.exp(-dt * (k < camDist ? 9 : 1.5)));
    wantPos.set(sim.x - Math.sin(yaw) * dist * camDist, Math.max(0.5, hgt * (0.55 + 0.45 * camDist)), sim.z - Math.cos(yaw) * dist * camDist); fov = high ? 52 : 56; }
  const k = camInit ? 1 - Math.exp(-dt * (camMode === 0 ? 30 : 6)) : 1; camPos.lerp(wantPos, k); camTgt.lerp(wantTgt, !camInit || camMode === 0 ? k : 1 - Math.exp(-dt * 8)); camInit = true;
  camera.position.copy(camPos); camera.up.set(0, 1, 0); camera.lookAt(camTgt);
  if (camMode === 0) camera.rotateZ(-sim.heel * 0.55);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
}
let freeCam = null;
window.__view = (x, y, z, tx, ty, tz, fov) => { freeCam = [x, y, z, tx, ty, tz, fov || 56]; };
window.__boat = (x, z, heading, cam) => { sim.x = x; sim.z = z; sim.heading = heading; sim.u = 0; sim.v = 0; sim.r = 0; sim.windDir = heading - 0.5; camYaw = heading; camInit = false; if (cam !== undefined) camMode = cam; freeCam = null; };

// ---------------------------------------------------------------- frame
const frusta = [new THREE.Frustum(), new THREE.Frustum()], fr0 = [frusta[0]], fr1 = [frusta[1]], pm = new THREE.Matrix4(), sunScreen = new THREE.Vector3(), bp = new THREE.Vector3();
let last = 0, acc = 0, time = 0, catT = 20, bellT = 0, fishT = 6, perf = { ms: 16, n: 0 };
function frame(now, forceDt) {
  let dt = forceDt ?? Math.min(0.1, (now - last) / 1000 || 0.016); last = now; time += dt; U.slTime.value = time;
  // controls
  input.steer = ((keys.KeyA || keys.ArrowLeft || touch.l) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight || touch.r) ? 1 : 0); input.scull = (keys.KeyW || keys.ArrowUp || touch.o) ? 1 : 0; input.brake = !!(keys.KeyS || keys.ArrowDown);
  if (started || HOLD) { acc += dt; let n = 0; while (acc >= 1 / 120 && n++ < 14) { sim.step(1 / 120, started ? input : { steer: 0, scull: 0 }, time); acc -= 1 / 120;
      if (sim.impact > 0.25) audio.event('bump', { gain: Math.min(1, sim.impact / 1.6), pan: 0 }); if (sim.tacked) audio.event('tack', { gain: 0.8 }); } }
  const g = boat.group; g.position.set(sim.x, sim.heave, sim.z); g.rotation.set(sim.pitch, sim.heading, -sim.heel); g.updateMatrixWorld(true);
  boat.update(dt, { t: time, boom: sim.boom, fill: sim.fill, luff: sim.luff, rudder: sim.rudder, speed: sim.u, heel: sim.heel });
  if (freeCam) { camera.position.set(freeCam[0], freeCam[1], freeCam[2]); camera.up.set(0, 1, 0); camera.lookAt(freeCam[3], freeCam[4], freeCam[5]); camera.fov = freeCam[6]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); }
  else updateCamera(dt);
  // discoveries, lamps, small events
  if (started) { for (const d of DISCOVERIES) if (!found.has(d.id) && Math.hypot(sim.x - d.x, sim.z - d.z) < d.r) discover(d);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    catT -= dt; if (catT < 0) { catT = 50 + Math.random() * 70; audio.event('cat', { gain: 0.7, pan: 0 }); }
    fishT -= dt; if (fishT < 0) { fishT = 9 + Math.random() * 16; const a = Math.random() * 6.28, r = 6 + Math.random() * 14, fx = sim.x + Math.cos(a) * r, fz = sim.z + Math.sin(a) * r; if (collision.dist(fx, fz) > 1.5) { water.drop(fx, fz, 0.05, 0.35); audio.event('fish', { gain: 0.6, pan: Math.max(-1, Math.min(1, Math.cos(a - sim.heading))) }); } }
    if (found.has('bell')) { bellT -= dt; if (bellT < 0 && Math.hypot(sim.x - 36, sim.z + 54) < 60) { bellT = 45; audio.event('bell', { gain: 0.8 }); } } }
  for (const l of lanterns) { l.lit += ((l.on ? 1 : 0) - l.lit) * (1 - Math.exp(-dt * 0.8)); const f = l.lit * (0.9 + 0.1 * Math.sin(time * 9 + l.x) * Math.sin(time * 13.7)); l.core.material.color.setRGB(40 * f, 22 * f, 7 * f); l.glow.material.color.setRGB(1.6 * f, 1.1 * f, 0.6 * f); }
  // shadows
  bp.set(sim.x, 0, sim.z);
  if (shadows.needNear(bp)) { g.visible = false; W.facades.setNear(bp, 24); W.trees.setAll(1); shadows.renderNear(scene, bp); g.visible = true; }
  shadows.renderBoat(scene, bp);
  // visibility and detail for the main view and its mirror image
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frusta[0].setFromProjectionMatrix(pm);
  water.step({ x: sim.x, z: sim.z, heading: sim.heading, speed: sim.u });
  W.sky.visible = true;
  // reflection first (its camera defines the second frustum)
  { const m2 = new THREE.Matrix4().makeScale(1, -1, 1); frusta[1].setFromProjectionMatrix(pm.clone().multiply(m2)); }
  water.mat.uniforms.uWindV.value.set(sim.wind[0] / (Math.hypot(sim.wind[0], sim.wind[1]) + 1e-5), sim.wind[1] / (Math.hypot(sim.wind[0], sim.wind[1]) + 1e-5), Math.hypot(sim.wind[0], sim.wind[1]));
  if (!Q.has('norefl')) { W.facades.update(camera.position, fr1, 0, 0.1); W.trees.update(camera.position, 0, fr1); water.renderReflection(scene, camera); }
  W.facades.update(camera.position, fr0); W.trees.update(camera.position, 1, fr0);
  renderer.setRenderTarget(post.main); renderer.clear(); renderer.render(scene, camera);
  post.copyRefraction(camera); water.mat.uniforms.tRefr.value = post.refr.texture;
  renderer.autoClear = false; renderer.setRenderTarget(post.main); renderer.render(water.scene, camera); renderer.render(motes.scene, camera); renderer.autoClear = true;
  sunScreen.copy(SUN).multiplyScalar(1000).add(camera.position).project(camera); const front = sunScreen.z < 1 ? 1 : 0; sunScreen.set(sunScreen.x * 0.5 + 0.5, sunScreen.y * 0.5 + 0.5, front * Math.max(0, 1 - Math.max(Math.abs(sunScreen.x), Math.abs(sunScreen.y)) * 0.55));
  post.finish(camera, dt, time, sunScreen);
  // sound and HUD
  if (started) { const enc = 1 - Math.min(1, Math.max(0, (collision.dist(sim.x, sim.z) - 3) / 22)); let fol = 0; for (const t of world.trees) { const d = Math.hypot(t.x - sim.x, t.z - sim.z); if (d < 30) fol = Math.max(fol, 1 - d / 30); }
    audio.update(dt, { speed: Math.abs(sim.u), wind: sim.appSpeed, fill: Math.abs(sim.fill), luff: sim.luff, heelRate: sim.heelV, turnRate: sim.r, rudder: sim.rudder / 0.6, enclosure: enc, foliage: fol, sculling: input.scull, wake: Math.min(1, Math.abs(sim.u) / 2.4) });
    if ((perf.n++ & 7) === 0) { const rel = Math.atan2(sim.app[0], sim.app[1]) - sim.heading; $('wnd').setAttribute('transform', `rotate(${(-rel * 57.3 + 180).toFixed(0)})`);
      $('info').innerHTML = `${(Math.abs(sim.u) * 1.944).toFixed(1)} kn<br><span style="opacity:.7">${sim.sailUp ? (sim.luff > 0.6 ? 'sail shaking' : 'sail drawing') : 'sail lowered'}</span>`; } }
}
window.__frame = async (n = 1, dt = 1 / 30) => { for (let i = 0; i < 20 && assets.pending > assets.loaded; i++) await new Promise(r => setTimeout(r, 250)); for (let i = 0; i < n; i++) { if (i === n - 1) renderer.info.reset(); frame(0, dt); }
  return { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, facadeTris: W.facades.tris, pos: [sim.x.toFixed(1), sim.z.toFixed(1)], u: sim.u.toFixed(2) }; };
window.__dbg = { renderer, scene, camera, W, world, shadows, U, sim, boat, water, post, audio, keys, input };

progress(1, 'Set sail'); $('go').classList.add('ready');
const begin = () => { if (started) return; started = true; $('veil').classList.add('gone'); for (const id of ['hud', 'dots']) $(id).classList.remove('off'); try { audio.start(); audio.setMaster(0.9); } catch (e) {} canvas.focus(); post.snap = 2;
  setTimeout(() => { if (!found.size) toast('Saltlight', 'hold a course and the wind comes round to you'); }, 2500); };
$('go').addEventListener('click', begin); addEventListener('keydown', e => { if (!started && (e.code === 'Enter' || e.code === 'Space')) begin(); });
// adaptive resolution: hold the frame rate, never the detail
let slow = 0, fast = 0, lastT = performance.now();
function loop(now) { const ms = now - lastT; lastT = now; frame(now);
  if (started && !Q.has('res')) { if (ms > 26) { slow++; fast = 0; } else if (ms < 15) { fast++; slow = Math.max(0, slow - 1); } if (slow > 50 && resScale > 0.55) { resScale = Math.max(0.55, resScale - 0.1); slow = 0; resize(); } else if (fast > 600 && resScale < 1) { resScale = Math.min(1, resScale + 0.1); fast = 0; resize(); } } }
if (!HOLD) renderer.setAnimationLoop(loop);
window.__ready = true;
