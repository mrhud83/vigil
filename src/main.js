// src/main.js — boot, UI, input, frame loop
import * as THREE from '../vendor/three.module.min.js';
import { Pipeline } from './renderer.js';
import { loadWorld } from './world.js';
import { Player } from './player.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world'), params = new URLSearchParams(location.search);
const setLoad = (f, msg) => { if (msg) window.__hsLog?.(f.toFixed(2) + ' ' + msg); $('progress').style.width = (f * 100).toFixed(0) + '%'; if (msg) $('loading').textContent = msg; };
const tick = () => new Promise((r) => setTimeout(r, 20));
const MOBILE = params.has('mobile') || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1000) || /iPhone|iPad|Android/i.test(navigator.userAgent);
const QUALITY = {
  mobile: { scale: 0.6, dpr: 1.5, shadowTaps: 6, shadowSize: 2048, aoTaps: 5, volSteps: 14, reflScale: 0.3, msaa: 0, tex: 512, decal: 2048 },
  performance: { scale: 0.5, dpr: 1.5, shadowTaps: 8, shadowSize: 2048, aoTaps: 6, volSteps: 18, reflScale: 0.34, msaa: 0, tex: 512 },
  balanced: { scale: 0.72, dpr: 2, shadowTaps: 12, shadowSize: 4096, aoTaps: 8, volSteps: 28, reflScale: 0.5, msaa: 2, tex: 1024 },
  native: { scale: 1, dpr: 2, shadowTaps: 16, shadowSize: 4096, aoTaps: 10, volSteps: 40, reflScale: 0.5, msaa: 4, tex: 1024 },
  ultra: { scale: 1, dpr: 2, shadowTaps: 24, shadowSize: 8192, aoTaps: 14, volSteps: 64, reflScale: 0.75, msaa: 4, tex: 1024 },
};
const state = { mode: 'load', quality: params.get('q') || (MOBILE ? 'mobile' : 'balanced'), adapt: 1, sound: true, place: +(params.get('loc') || 0), hdrWanted: null };
let pipe, player, audio = null, camera, world, places = [], hdr = null, freeCam = null;

async function boot() {
  try { pipe = new Pipeline(canvas); } catch (e) { return fail('This browser could not start WebGL 2.'); }
  if (!/[?&]pano=0/.test(location.search)) pipe.loadPano(MOBILE ? 'sky/pano_s.jpg' : 'sky/pano.jpg');
  camera = new THREE.PerspectiveCamera(64, 1, 0.08, 600); camera.rotation.order = 'YXZ';
  setLoad(0.02, 'Opening the nave');
  world = await loadWorld(params.get('data') || 'data', (f) => setLoad(0.02 + f * 0.4, 'Loading stone and baked light'));
  places = world.meta.places || [];
  setLoad(0.44, 'Weathering the surfaces'); await tick();
  const Q = QUALITY[state.quality] || QUALITY.balanced;
  const { createMaterialTextures } = await import('./materials.js');
  const mt = await createMaterialTextures(pipe.r, THREE, +(params.get('tex') || Q.tex), (f) => setLoad(0.44 + f * 0.28, 'Weathering the surfaces'));
  setLoad(0.73, 'Carving the signs'); await tick();
  const aniso = Math.min(8, pipe.r.capabilities.getMaxAnisotropy());
  // decal pages → one array texture
  let decal;
  {
    // each page is painted, uploaded straight from its canvas and released, so only one is ever in memory
    const S = Q.decal || 4096; let A = null, D = null, n = 1;
    try { A = await import('./atlas.js'); } catch (e) { console.warn('decal atlas unavailable', e); }
    try { D = await import('../world/decals.js'); n = Math.max(1, D.DECAL_PAGES); } catch (e) { console.warn('decal pages unavailable', e); }
    decal = new THREE.DataArrayTexture(null, S, S, n); decal.format = THREE.RGBAFormat; decal.type = THREE.UnsignedByteType; decal.colorSpace = THREE.SRGBColorSpace;
    decal.generateMipmaps = true; decal.minFilter = THREE.LinearMipmapLinearFilter; decal.magFilter = THREE.LinearFilter; decal.anisotropy = aniso;
    decal.source.dataReady = false; decal.needsUpdate = true; pipe.r.initTexture(decal);   // storage only
    const gl = pipe.r.getContext(), glTex = pipe.r.properties.get(decal).__webglTexture;
    const put = (c, i) => {
      let src = c; if (c.width !== S) { src = document.createElement('canvas'); src.width = src.height = S; src.getContext('2d').drawImage(c, 0, 0, S, S); }   // phones: half-size sign pages
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, glTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, src);
      c.width = c.height = 1; src.width = src.height = 1;
    };
    let pi = 0;
    if (A) { try { const c = document.createElement('canvas'); A.paintDecalAtlas(c); put(c, pi); } catch (e) { console.warn('decal atlas failed', e); } }
    pi = 1; setLoad(0.78); await tick();
    if (D) { try { for (const c of D.paintDecalPages()) { if (pi < n) put(c, pi); pi++; setLoad(0.78 + 0.07 * pi / n); await tick(); } } catch (e) { console.warn('decal pages failed', e); } }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, glTex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); pipe.r.resetState();
  }
  setLoad(0.86, 'Growing the ivy'); await tick();
  const cc = document.createElement('canvas');
  try { const C = await import('./cutouts.js'); C.paintCutoutAtlas(cc); } catch (e) { console.warn('leaf atlas unavailable', e); try { (await import('./atlas.js')).paintCutoutAtlas(cc); } catch (e2) { cc.width = cc.height = 8; } }
  const cutout = new THREE.CanvasTexture(cc); cutout.flipY = false; cutout.colorSpace = THREE.SRGBColorSpace; cutout.generateMipmaps = true; cutout.minFilter = THREE.LinearMipmapLinearFilter; cutout.anisotropy = aniso;
  setLoad(0.93, 'Letting the light in'); await tick();
  pipe.setQuality(Q);
  if (!MOBILE && Q.volSteps >= QUALITY.balanced.volSteps) {
    setLoad(0.96, 'Sharpening the stonework'); await tick();
    const { refineSculpture } = await import('./sculpture.js');
    world.groups.sculpture = refineSculpture(world.groups.opaque, world.meta.models?.slots);
  }
  pipe.setWorld(world, { albedoRough: mt.albedoRough, normalHeight: mt.normalHeight, decal, cutout });
  player = new Player(camera, world.meta);
  player.motion = +$('motion').value;
  player.onStep = (x, z, speed, side, crouch, surface, gy, strength) => {
    if (audio) audio.footstep(surface === 'water' ? 'water' : surface === 'rubble' || surface === 'gravel' || surface === 'soil' ? 'rubble' : surface === 'metal' ? 'metal' : 'stone', strength);
    const sn = Math.sin(player.yaw), cs = Math.cos(player.yaw), o = side ? 0.09 : -0.09;
    pipe.addWake(x + cs * o, z - sn * o, (surface === 'water' ? 0.75 : 0.45) + strength * 0.6);
  };
  goto(state.place);
  if (params.has('view')) { const v = params.get('view').split(',').map(Number); view(...v); }
  resize(); addEventListener('resize', resize);
  setLoad(1, 'Ready'); window.__hsStarted = true;
  ui(); setupHdr(); requestAnimationFrame(frame);
  setTimeout(() => { $('loader').classList.add('gone'); $('intro').hidden = false; $('gear').hidden = false; state.mode = params.has('play') ? 'play' : 'intro'; if (state.mode === 'play') { $('intro').hidden = true; $('dial').hidden = !(MOBILE || 'ontouchstart' in window); } }, 350);
  window.__hs = { pipe, player, camera, state, goto, view, world, THREE, free: () => { freeCam = null; }, walk };
}
function fail(msg) { window.__hsLog?.('FAIL ' + msg); $('loading').textContent = msg; }
function goto(i) { const p = places[i] || places[0]; if (!p) return; state.place = i; freeCam = null; player.place(p.at[0], p.at[1], ...p.look, p.y ?? 0.3); $('place').textContent = p.name; }
// walk test: follow straight legs between [x, z] waypoints from feet height y; reports where the walker gets stuck (or the end point)
function walk(points, y = null) {
  let [x, z] = points[0]; const g0 = player.support(x, z, y ?? 0.3); if (!g0) return { ok: false, stuck: [x, z], why: 'no floor at start' }; let fy = g0.y;
  for (let i = 1; i < points.length; i++) {
    const [tx, tz] = points[i]; for (let n = 0; n < 4000; n++) {
      const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz); if (d < 0.03) break; const s = Math.min(0.02, d), nx = x + dx / d * s, nz = z + dz / d * s;
      if (player.blocked(nx, nz, fy)) return { ok: false, stuck: [+x.toFixed(2), +fy.toFixed(2), +z.toFixed(2)], leg: i };
      x = nx; z = nz; const g = player.support(x, z, fy); fy = g.y;
    }
  }
  return { ok: true, end: [+x.toFixed(2), +fy.toFixed(2), +z.toFixed(2)] };
}
// fixed camera for stills and checks: eye position and target
function view(x, y, z, tx, ty, tz) { freeCam = { p: new THREE.Vector3(x, y, z), t: new THREE.Vector3(tx, ty, tz) }; }

function resize() {
  const q = QUALITY[state.quality], dpr = Math.min(devicePixelRatio || 1, q.dpr);
  const cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
  camera.aspect = cw / ch; camera.fov = cw / ch < 1 ? 80 : 68; camera.updateProjectionMatrix();
  pipe.resize(cw, ch, q.scale * state.adapt);
  $('stat').textContent = `${pipe.w} × ${pipe.h} · ${state.quality[0].toUpperCase() + state.quality.slice(1)}${pipe.opts.hdr ? ' · HDR' : ''}`;
}

// ---- HDR displays ------------------------------------------------------------------------------
const hdrQuery = matchMedia('(dynamic-range: high)');
function applyHdr() { const on = !!hdr && hdr.alive && (state.hdrWanted ?? hdrQuery.matches); pipe.opts.hdr = on ? 1 : 0; if (!on) hdr?.hide(); $('hdr').disabled = !hdr; $('hdr').checked = on; $('stat').textContent = $('stat').textContent.replace(' · HDR', '') + (on ? ' · HDR' : ''); }
async function setupHdr() {
  if (params.has('hdr')) state.hdrWanted = params.get('hdr') !== '0';
  const start = async () => { if (!hdr && state.quality !== 'mobile' && (hdrQuery.matches || params.has('hdr'))) { try { const { createHdrPresenter } = await import('./hdr.js'); hdr = await createHdrPresenter(canvas, $('edr'), () => { hdr = null; applyHdr(); }); } catch (e) { console.warn('HDR output unavailable', e.message); } } applyHdr(); };
  hdrQuery.addEventListener('change', start); $('hdr').onchange = (e) => { state.hdrWanted = e.target.checked; applyHdr(); };
  await start();
}

// ---- input ------------------------------------------------------------------------------
const keys = new Set(); let lookX = 0, lookY = 0;
const touch = { move: null, look: null, f: 0, s: 0 };
function setMode(m) {
  state.mode = m;
  $('intro').hidden = m !== 'intro'; $('panel').hidden = m !== 'pause'; $('hint').hidden = true;
  if (audio) audio.setPaused(m === 'pause');
  $('dial').hidden = !(m === 'play' && (MOBILE || 'ontouchstart' in window));
  if (m !== 'play') keys.clear();
}
async function startAudio() {
  if (audio || !state.sound) return;
  try { const { Soundscape } = await import('./audio.js'); audio = new Soundscape(); await audio.start(); audio.setEnabled(state.sound); } catch (e) { console.warn('audio unavailable', e); }
}
function lock() { if ('ontouchstart' in window) return; try { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* drag-to-look still works */ } }
function explore() { startAudio(); setMode('play'); lock(); canvas.focus(); }
function ui() {
  const sel = $('start'); places.forEach((p, i) => { const o = document.createElement('option'); o.value = i; o.textContent = p.name; sel.appendChild(o); }); sel.value = state.place;
  sel.onchange = () => goto(+sel.value);
  if ('ontouchstart' in window) {   // phones and tablets: describe the touch controls instead of the keys
    document.querySelector('.keys').innerHTML = '<span><b>Dial</b>Walk</span><span><b>Drag</b>Look</span>';
    document.querySelector('.help').innerHTML = 'Push the dial to walk — further is faster<br>Drag anywhere else to look around<br>Flashlight and the rest are in this panel';
  }
  $('quality').value = state.quality;
  $('explore').onclick = explore; $('resume').onclick = explore;
  $('restart').onclick = () => { goto(state.place); setMode('intro'); };
  $('gear').onclick = () => { document.exitPointerLock?.(); setMode(state.mode === 'pause' ? 'intro' : 'pause'); };
  $('close').onclick = () => setMode('intro');
  $('ev').oninput = (e) => { pipe.opts.ev = +e.target.value; $('evv').textContent = (+e.target.value > 0 ? '+' : '') + (+e.target.value).toFixed(1).replace('.0', '') + ' EV'; };
  $('lens').oninput = (e) => { pipe.opts.lens = +e.target.value; };
  $('motion').oninput = (e) => { player.motion = +e.target.value; };
  $('sharp').oninput = (e) => { pipe.opts.sharp = +e.target.value; };
  $('quality').onchange = (e) => { state.quality = e.target.value; state.adapt = 1; pipe.setQuality(QUALITY[state.quality]); resize(); };
  $('flash').onchange = (e) => setFlash(e.target.checked);
  $('bounce').onchange = (e) => { pipe.opts.bounce = e.target.checked ? 1 : 0; };
  $('shafts').onchange = (e) => { pipe.q.vol = e.target.checked; };
  $('refl').onchange = (e) => { pipe.q.refl = e.target.checked; };
  $('sound').onchange = (e) => { state.sound = e.target.checked; if (audio) audio.setEnabled(state.sound); else if (state.sound && state.mode === 'play') startAudio(); };
  $('still').onclick = () => { pipe.render(camera, 0); canvas.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'vigil.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, 'image/png'); };
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && state.mode === 'play' && !('ontouchstart' in window)) setMode('pause'); });
  canvas.addEventListener('click', () => { if (state.mode === 'play' && document.pointerLockElement !== canvas) lock(); });
  // mouse look: locked pointer, or drag when the browser refuses the lock
  document.addEventListener('mousemove', (e) => { if (state.mode !== 'play') return; if (document.pointerLockElement === canvas || (e.buttons & 1)) { lookX += e.movementX; lookY += e.movementY; } });
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.code;
    if (k === 'KeyF' && e.shiftKey) { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return; }
    if (state.mode === 'intro' && (k === 'Enter' || k === 'Space')) { explore(); e.preventDefault(); return; }
    if (k === 'Escape') { if (state.mode === 'pause') explore(); else if (state.mode === 'play') setMode('pause'); return; }
    if (state.mode !== 'play') return;
    if (k === 'KeyF') setFlash(!pipe.opts.flash);
    else if (k === 'KeyG') { pipe.opts.bounce = pipe.opts.bounce ? 0 : 1; $('bounce').checked = !!pipe.opts.bounce; }
    keys.add(k); if (k.startsWith('Arrow') || k === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  // touch: the dial walks, a drag anywhere else looks
  const dial = $('dial'), knob = $('knob'), R = 46;
  const setKnob = (dx, dy) => { const l = Math.hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k; knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'; touch.s = dx / R; touch.f = -dy / R; };
  const dialAt = (e) => { const b = dial.getBoundingClientRect(); setKnob(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)); };
  dial.addEventListener('pointerdown', (e) => { if (state.mode !== 'play') return; e.preventDefault(); try { dial.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } touch.move = { id: e.pointerId }; dialAt(e); });
  dial.addEventListener('pointermove', (e) => { if (touch.move && touch.move.id === e.pointerId) dialAt(e); });
  const dialEnd = (e) => { if (touch.move && touch.move.id === e.pointerId) { touch.move = null; setKnob(0, 0); } };
  dial.addEventListener('pointerup', dialEnd); dial.addEventListener('pointercancel', dialEnd); dial.addEventListener('lostpointercapture', dialEnd);
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || state.mode !== 'play') return; if (!touch.look) touch.look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') return; for (const side of ['look']) { const t = touch[side]; if (!t || t.id !== e.pointerId) continue; if (side === 'look') { lookX += (e.clientX - t.x) * 2.2; lookY += (e.clientY - t.y) * 2.2; } else { touch.s = Math.max(-1, Math.min(1, (e.clientX - t.sx) / 60)); touch.f = Math.max(-1, Math.min(1, -(e.clientY - t.sy) / 60)); } t.x = e.clientX; t.y = e.clientY; } });
  const end = (e) => { for (const side of ['look']) if (touch[side] && touch[side].id === e.pointerId) { touch[side] = null; if (side === 'move') touch.f = touch.s = 0; } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}
function setFlash(on) { pipe.opts.flash = on ? 1 : 0; $('flash').checked = on; if (audio) audio.flashlight(on); }

// ---- loop -------------------------------------------------------------------------------
let last = 0, acc = 0, frames = 0, slow = 0, t0 = 0, drip = 0, wade = 0;
let dbgN = 0;
// phones: once everything is on the graphics card, let go of the page's own copy of the world (a few hundred MB)
let freed = false, drawn = 0;
function freeCpu() {
  freed = true;
  const drop = (g) => { if (!g) return; for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array) a.array = null; };
  for (const m of pipe.meshes || []) drop(m.geometry);
  for (const g of Object.values(world.groups)) drop(g);
  for (const t of Object.values(world.tex)) if (t && t.image) t.image.data = null;
  window.__hsLog && window.__hsLog('freed cpu copies');
}
function dbgProbe() {   // ?dbg: report what actually reached the screen
  const c = document.createElement("canvas"); c.width = 16; c.height = 12; const g = c.getContext("2d"); g.drawImage(canvas, 0, 0, 16, 12); const d = g.getImageData(0, 0, 16, 12).data; let r = 0, gg = 0, bl = 0, mn = 255, mx = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bl += d[i + 2]; mn = Math.min(mn, d[i]); mx = Math.max(mx, d[i]); }
  const n = d.length / 4; window.__hsLog("frame " + dbgN + " mean " + [r / n, gg / n, bl / n].map((v) => v.toFixed(0)).join(",") + " range " + mn + "-" + mx + " size " + canvas.width + "x" + canvas.height + " q " + state.quality + " ms " + ($("stat")?.textContent || ""));
}
function frame(t) {
  if (window.__hsLog && (++dbgN === 90 || dbgN === 400)) frame.probe = true;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  const play = state.mode === 'play';
  const k = (c) => keys.has(c) ? 1 : 0;
  const inp = { f: 0, s: 0, run: false, crouch: false, dyaw: 0, dpitch: 0 };
  if (play) {
    inp.f = k('KeyW') - k('KeyS') + touch.f; inp.s = k('KeyD') - k('KeyA') + touch.s;
    inp.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); inp.slow = keys.has('AltLeft') || keys.has('AltRight'); inp.crouch = keys.has('KeyC') || keys.has('ControlLeft');
    inp.dyaw = -lookX * 0.00215 + (k('ArrowLeft') - k('ArrowRight')) * 1.7 * dt; inp.dpitch = -lookY * 0.00215 + (k('ArrowUp') - k('ArrowDown')) * 1.2 * dt;
  } else if (state.mode === 'intro') { inp.dyaw = Math.sin(t * 0.00017) * 0.00022; }
  lookX = lookY = 0;
  player.update(dt, inp);
  if (freeCam) { camera.position.copy(freeCam.p); camera.rotation.set(0, 0, 0); camera.lookAt(freeCam.t); }
  pipe.opts.reflY = player.levelY;
  // wading pushes a bow wave between footfalls
  wade -= dt; if (wade < 0 && player.surf === 'water' && player.speed > 0.25) { wade = 0.21; pipe.addWake(player.x + player.vx * 0.12, player.z + player.vz * 0.12, 0.35 + player.speed * 0.3); }
  // water drips from the roof into the shallow sheets near the walker
  drip -= dt;
  if (drip < 0) { drip = 0.5 + Math.random() * 1.6; for (const w of world.meta.waters || []) { if (w.kind !== 'sheet') continue; const x = player.x + (Math.random() - 0.5) * 14, z = player.z + (Math.random() - 0.5) * 14; if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) { pipe.addWake(x, z, 0.5 + Math.random() * 0.5); break; } } }
  if (!t0) t0 = t; pipe.fade = Math.min(1, (t - t0) / 1600) ** 2;
  pipe.render(camera, dt);
  if (MOBILE && !freed && ++drawn > 40) freeCpu();
  if (frame.probe) { frame.probe = false; try { dbgProbe(); } catch (e) { window.__hsLog("probe failed " + e.message); } }
  if (pipe.opts.hdr && hdr) hdr.draw();
  if (audio) {
    let near = 0, wet = 0; for (const w of world.meta.waters || []) { const dx = Math.max(w.x0 - player.x, 0, player.x - w.x1), dz = Math.max(w.z0 - player.z, 0, player.z - w.z1); near = Math.max(near, 1 - Math.hypot(dx, dz) / 9); if (dx === 0 && dz === 0) wet = Math.max(wet, Math.min(1, (w.y - player.y) / 0.6)); }
    audio.update(dt, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, speed: player.speed, inWater: Math.max(0, wet), nearWater: Math.max(0, near),
      underBreach: Math.max(0, 1 - Math.hypot(player.x - 7, player.z - 1.5) / 12), nearSlots: Math.max(0, 1 - (player.z + 9) / 12) });
  }
  // adaptive resolution: only ever steps down, to keep motion smooth
  acc += dt; frames++;
  if (acc > 1.5) { const ms = acc / frames * 1000; acc = 0; frames = 0; if (ms > 24 && document.hasFocus()) { if (++slow >= 2 && state.adapt > 0.5) { state.adapt = Math.max(0.5, state.adapt * 0.85); slow = 0; resize(); } } else slow = 0; }
}
boot().catch((e) => { console.error(e); fail('Something went wrong while loading: ' + e.message); });
