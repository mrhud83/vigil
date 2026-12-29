// src/main.js — boot, UI, input, frame loop
import * as THREE from '../vendor/three.module.min.js';
import { Pipeline } from './renderer.js?v=45';
import { loadWorld } from './world.js?v=43';
import { Player } from './player.js?v=17';

const $ = (id) => document.getElementById(id);
const canvas = $('world'), params = new URLSearchParams(location.search);
const setLoad = (f, msg) => { if (msg) window.__swLog?.(f.toFixed(2) + ' ' + msg); $('progress').style.setProperty('--p', f.toFixed(3)); if (msg) $('loading').textContent = msg; };
const tick = () => new Promise((r) => setTimeout(r, 20));
const MOBILE = params.has('mobile') || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1000) || /iPhone|iPad|Android/i.test(navigator.userAgent);
const QUALITY = {
  mobile: { dofMax: 8, plume: 5000, scale: 0.6, dpr: 1.5, shadowTaps: 6, shadowSize: 2048, aoTaps: 5, volSteps: 14, reflScale: 0.3, msaa: 0, tex: 512, decal: 2048 },
  performance: { dofMax: 10, scale: 0.5, dpr: 1.5, shadowTaps: 8, shadowSize: 2048, aoTaps: 6, volSteps: 18, reflScale: 0.34, msaa: 0, tex: 512 },
  balanced: { scale: 1, dpr: 2, shadowTaps: 12, shadowSize: 4096, aoTaps: 8, volSteps: 24, reflScale: 0.5, msaa: 0, tex: 1024 },
  native: { scale: 1, dpr: 2, shadowTaps: 16, shadowSize: 4096, aoTaps: 10, volSteps: 40, reflScale: 0.5, msaa: 4, tex: 1024 },
  ultra: { scale: 1, dpr: 2, shadowTaps: 24, shadowSize: 8192, aoTaps: 14, volSteps: 64, reflScale: 0.75, msaa: 4, tex: 1024 },
};
const state = { mode: 'load', quality: Object.hasOwn(QUALITY, params.get('q')) ? params.get('q') : (MOBILE ? 'mobile' : 'balanced'), adapt: 1, sound: true, place: +(params.get('loc') || 0), hdrWanted: null };
let pipe, player, audio = null, camera, world, places = [], hdr = null, freeCam = null;

async function boot() {
  try { pipe = new Pipeline(canvas); } catch (e) { return fail('This browser could not start WebGL 2.'); }
  camera = new THREE.PerspectiveCamera(64, 1, 0.08, 900); camera.rotation.order = 'YXZ';
  setLoad(0.02, 'Finding the light');
  world = await loadWorld(params.get('data') || 'data', (f) => setLoad(0.02 + f * 0.4, 'Raising the walls'));
  places = [...(world.meta.places || [])];
  places.unshift({ name: 'Flight line', at: [-16, 9], look: [-2, 2.45, 2], y: 0 });
  setLoad(0.44, 'Sweeping the sand'); await tick();
  const Q = QUALITY[state.quality] || QUALITY.balanced;
  const { createMaterialTextures } = await import('./materials.js?v=3');
  const mt = await createMaterialTextures(pipe.r, THREE, +(params.get('tex') || Q.tex), (f) => setLoad(0.44 + f * 0.46, 'Sweeping the sand'));
  // this world has no painted signs or leaves: the engine's decal and cut-out slots get one blank texel each
  const decal = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); decal.format = THREE.RGBAFormat; decal.needsUpdate = true;
  const cutout = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); cutout.needsUpdate = true;
  setLoad(0.93, 'Opening the roof'); await tick();
  pipe.setQuality(Q);
  const light = $('light');
  if (['amber','noon','dusk'].includes(params.get('light'))) light.value = params.get('light');
  pipe.setLight(light.value);
  pipe.setWorld(world, { albedoRough: mt.albedoRough, normalHeight: mt.normalHeight, decal, cutout });
  player = new Player(camera, world.meta);
  player.onStep = (x, z, speed, side, crouch, surface, gy, strength) => {
    if (audio) audio.footstep(surface === 'water' ? 'water' : surface === 'rubble' || surface === 'gravel' || surface === 'soil' ? 'rubble' : surface === 'metal' ? 'metal' : 'stone', strength);
    const sn = Math.sin(player.yaw), cs = Math.cos(player.yaw), o = side ? 0.09 : -0.09;
    pipe.addWake(x + cs * o, z - sn * o, (surface === 'water' ? 0.75 : 0.45) + strength * 0.6);
  };
  goto(state.place);
  const initialOrbit = params.has('inspect') || params.has('film');
  const initialDrone = !initialOrbit && !['view','loc','walk','intro'].some(k => params.has(k));
  if (initialDrone) launchDrone();
  if (params.has('view')) { const v = params.get('view').split(',').map(Number); view(...v); }
  resize(); addEventListener('resize', resize);
  setLoad(1, 'Ready'); window.__swStarted = true;
  ui(); setupHdr(); requestAnimationFrame(frame);
  setTimeout(() => {
    $('loader').classList.add('gone');
    $('gear').hidden = false;
    setMode(initialDrone || initialOrbit || params.has('play') ? 'play' : 'intro');
    if (initialOrbit) orbitOn();
  }, 350);
  window.__sunwell = { pipe, player, camera, state, goto, view, world, THREE, free: () => { freeCam = null; }, walk, setShot, toggleFly };
}
function fail(msg) { window.__swLog?.('FAIL ' + msg); $('loading').textContent = msg; }
function goto(i) { orbitOff(); const p = places[i] || places[0]; if (!p) return; state.place = i; freeCam = null; shot = null; fly = null; document.body.classList.remove('cine'); player.place(p.at[0], p.at[1], ...p.look, p.y ?? 0.3); $('place').textContent = p.name; }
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
function view(x, y, z, tx, ty, tz, fov = 0) { freeCam = { p: new THREE.Vector3(x, y, z), t: new THREE.Vector3(tx, ty, tz), fov }; fly = null; resize(); }
// composed views (keys 1-4): a long lens and a slow drift, shown in a 2.39:1 frame
const SHOTS = [
  { name: 'From the gallery', p: [-83.25, 18.6, -19.5], t: [4, -3.5, 5], fov: 33, drift: [0.5, 0, 1.1] },
  { name: 'Under the opening', p: [-67.5, 2.55, 49.5], t: [3, 21.75, -3], fov: 64, drift: [0.6, 0, -0.4] },
  { name: 'The crossing', p: [47.25, 0.62, -36.75], t: [-3.2, 5.6, 1.4], fov: 17, drift: [0.25, 0, 0.3] },
  { name: 'Looking up', p: [7.5, 2.25, -13.5], t: [13.5, 45, 6], fov: 74, drift: [0.2, 0, 0.2] },
];
let shot = null, fly = null;

// Duration, flight time at cut, camera endpoints, vertical field of view.
// Except for the opening, positions are world-axis offsets from the moving hull.
// Cut around the long transit so that the rim and the cliffs anchor the exterior shots.
const FILM = [
  [5, -5, [-67, 3, 35], [-54, 4, 29], 46],
  [4, 0, [-17, -0.8, -9], [-19, -0.5, 1], 24],
  [4, 6, [28, 11, -19], [23, 7, -21], 29],
  [6, 10, [-24, -1, 19], [-21, -3.2, 17], 33],
  [5, 16, [17, 15, -27], [12, 9, -31], 37],
  [5, 25, [-35, -6, -9], [-31, -5, -19], 27],
  [5, 38.8, [-12, -17, 24], [-23, -13, 16], 36],
  [5, 49, [-37, -4, -7], [-34, -6, -14], 26],
  [5, 62, [-26, 10, 17], [-24, 16, 11], 33],
  [6, 70, [29, -1, -15], [25, -1, -19], 25],
  [7, 76, [-37, 1, 23], [-47, 2, 26], 32],
];
let film = null;
// recording: whatever the canvas shows from the moment it starts (walking, the drone, the film) until Escape, then the file downloads itself
let rec = null, lastRec = null;
let setLens = () => {}, stepLens = () => {}, setStop = () => {}, stepStop = () => {};
// hand the finished video to whoever can save it: the page's host where it has one (a claude.ai artifact may not download by itself), else the browser
async function saveRec() {
  if (!lastRec) return; const note = (t) => { $('recNote').textContent = t; };
  let dl = null; try { dl = await Promise.race([window.claude?.use?.('downloads'), new Promise((r) => setTimeout(() => r(null), 4000))]); } catch (e) { dl = null; }
  if (dl) {
    try { note('Saving ' + lastRec.name + ' …'); await dl.save({ filename: lastRec.name, data: lastRec.blob }); note('Saved ' + lastRec.name); }
    catch (e) { note(e?.code === 'declined' ? 'Not saved. Press Save last recording to try again.' : 'Could not save (' + (e?.code || 'error') + '). Press Save last recording to try again.'); if (state.mode === 'play') setMode('pause'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(lastRec.blob); a.download = lastRec.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); note('Saved ' + lastRec.name);
}
const REC_TYPES = ['video/mp4;codecs=avc1.640033', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
function startRec(from = 0) {
  if (rec || !(canvas.captureStream && window.MediaRecorder)) return;
  const note = (t) => { $('recNote').textContent = t; };
  const ti = REC_TYPES.findIndex((m, i) => i >= from && MediaRecorder.isTypeSupported(m)); if (ti < 0) { note('This browser could not start a recording.'); if (state.mode === 'play') setMode('pause'); return; }
  const type = REC_TYPES[ti], parts = [], t0 = performance.now();
  // video encoders refuse frames past about 4K, and want even sizes: a larger or odd canvas is filmed through a copy scaled to fit
  const k = Math.min(1, 3840 / canvas.width, 2160 / canvas.height), w = Math.max(2, Math.floor(canvas.width * k / 2) * 2), h = Math.max(2, Math.floor(canvas.height * k / 2) * 2);
  let src = canvas, copy = null;
  if (w !== canvas.width || h !== canvas.height) { copy = document.createElement('canvas'); copy.width = w; copy.height = h; copy.ctx = copy.getContext('2d'); copy.ctx.drawImage(canvas, 0, 0, w, h); src = copy; }
  let r, why = '';
  try { r = new MediaRecorder(src.captureStream(60), { mimeType: type, videoBitsPerSecond: Math.min(60e6, Math.max(12e6, w * h * 7)) }); } catch (e) { startRec(ti + 1); return; }
  r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  r.onerror = (e) => { why = e.error?.name || e.error?.message || 'encoder error'; };
  r.onstop = () => {
    if (rec === r) {   // it stopped by itself: the encoder gave up. Try the next format, and say so if none is left
      rec = null; document.body.classList.remove('rec'); applyHdr();
      if (performance.now() - t0 < 3000 && REC_TYPES.some((m, i) => i > ti && MediaRecorder.isTypeSupported(m))) { startRec(ti + 1); return; }
      note('Recording stopped by itself (' + (why || 'no reason given') + ', ' + type + ', ' + w + '×' + h + ').');
    }
    const blob = new Blob(parts, { type }); if (!blob.size) { if ($('recNote').textContent === '') note('Nothing was recorded (' + type + ', ' + w + '×' + h + ').'); if (state.mode === 'play') setMode('pause'); return; }
    const d = new Date(), z = (n) => String(n).padStart(2, '0');
    lastRec = { blob, name: `sunwell-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.` + (type.includes('mp4') ? 'mp4' : 'webm') };
    $('filmSave').hidden = false; saveRec(); };
  try { r.start(1000); } catch (e) { startRec(ti + 1); return; }
  r.copy = copy; rec = r; document.body.classList.add('rec'); applyHdr(); note('');
}
function stopRec() { if (!rec) return; const r = rec; rec = null; document.body.classList.remove('rec'); applyHdr(); if (r.state !== 'inactive') r.stop(); }
function cutCamera() {
  pipe.histValid = false;
  pipe._meterInit = false;
  pipe._pfwd?.set(0, 0, 0);
}
function startFilm() {
  if (film) return;
  setShot(-1); keys.clear(); fly = null;
  film = { elapsed: 0, shot: -1, was: pipe.rotorOn, time: pipe.flight?.t,
    spin: pipe.spinT, dust: pipe.dust, override: pipe.flyAt };
  document.body.classList.add('film');
  pipe.trackCamera = composeShot;
}
function stopFilm() {
  if (!film) return;
  pipe.trackCamera = null;
  pipe.rotorOn = $('rotors').checked = film.was;
  pipe.flyAt = film.override;
  if (pipe.flight) pipe.flight.t = film.time;
  pipe.spinT = film.spin; pipe.dust = film.dust;
  film = null; document.body.classList.remove('film'); cutCamera(); resize();
}
function filmFrame(dt) {
  let u = film.elapsed, i = 0;
  while (i < FILM.length && u >= FILM[i][0]) u -= FILM[i++][0];
  if (i === FILM.length) { stopRec(); setMode('intro'); return; }
  if (film.shot !== i) { film.shot = i; cutCamera(); }
  const [duration, start] = FILM[i], t = start + u;
  pipe.flyAt = Math.min(76, Math.max(0, t));
  pipe.rotorOn = t >= 0 && t < 76;
  pipe.spinT = THREE.MathUtils.clamp(Math.min(t / 6, (84 - t) / 8), 0, 1);
  film.progress = u / duration;
  film.elapsed += dt;
}
function composeShot(pos) {
  const [, , a, b, fov] = FILM[film.shot], k = film.progress;
  camera.position.set(...a).lerp(new THREE.Vector3(...b), k);
  if (film.shot === 0) camera.lookAt(3, 15, -3);
  else {
    camera.position.add(pos);
    camera.lookAt(pos.x, pos.y + (film.shot === FILM.length - 1 ? 4 : 0.6), pos.z);
  }
  camera.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.max(1, 1.65 / camera.aspect)) * 180 / Math.PI;
  camera.updateProjectionMatrix();
}
function setShot(i) {
  orbitOff();
  const s = SHOTS[i]; if (!s) { fly = null; shot = null; freeCam = null; document.body.classList.remove('cine'); resize(); return; }
  shot = { ...s, t0: performance.now() }; fly = null; freeCam = { p: new THREE.Vector3(...s.p), t: new THREE.Vector3(...s.t), fov: s.fov };
  document.body.classList.add('cine'); $('shot').textContent = s.name; resize();
}
// Orbit in world space so banking never tips the horizon.
let orbit = null;
function orbitOff() {
  if (!orbit) return;
  orbit = null; pipe.follow = null; cutCamera(); resize();
}
function orbitOn() {
  setShot(-1); fly = null; keys.clear(); cutCamera();
  orbit = { az: -1.05, el: 0.065, radius: 17, desired: 17 }; resize();
  pipe.follow = pos => {
    const r = orbit.radius, horizontal = Math.cos(orbit.el)*r;
    camera.position.set(pos.x + Math.sin(orbit.az)*horizontal,
      Math.max(0.36, pos.y + Math.sin(orbit.el)*r), pos.z + Math.cos(orbit.az)*horizontal);
    camera.lookAt(pos.x, pos.y + 0.25, pos.z);
  };
}
// Start just outside the three rings. Keep the drone and look controller
// in sync so the first live frame has the same pose as the loading frame.
// v1 is the first smoothing stage, v the second (what moves the camera); auto is the opening glide, which carries on
// by itself until a control is touched; roll is the bank into a turn.
const mkFly = (p, yaw, pitch, auto = new THREE.Vector3()) => ({ p, v: auto.clone(), v1: auto.clone(), auto, yaw, pitch, roll: 0 });
function launchDrone() {
  // a few metres up over the outer ring, drifting in towards the flyer
  const p = new THREE.Vector3(-50.5, 4.6, 8.5), at = new THREE.Vector3(-3.2, 1.9, 1.4);
  const d = at.clone().sub(p), yaw = Math.atan2(-d.x, -d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  player.yaw = player.sYaw = yaw;
  player.pitch = player.sPitch = pitch;
  fly = mkFly(p, yaw, pitch, d.setY(0).normalize().multiplyScalar(2.1).setY(-0.12));
  camera.position.copy(p);
  camera.rotation.set(pitch, yaw, 0);
}
function toggleFly() {
  if (fly) { setShot(-1); return; }
  setShot(-1); fly = mkFly(camera.position.clone(), player.sYaw, player.sPitch); resize();
}

function resize() {
  const q = QUALITY[state.quality];
  const cap = state.quality === 'balanced' ? Math.sqrt(3200000 / Math.max(1, canvas.clientWidth * canvas.clientHeight)) : q.dpr;
  const dpr = Math.min(devicePixelRatio || 1, q.dpr, cap);
  const cw = Math.max(2, Math.round(canvas.clientWidth * dpr)), ch = Math.max(2, Math.round(canvas.clientHeight * dpr));
  camera.aspect = cw / ch; camera.fov = freeCam?.fov || (state.mm ? 2 * Math.atan(12 / state.mm) * 180 / Math.PI : (cw / ch < 1 ? 80 : (orbit ? 39 : fly ? 53.7 : 50)));   // lens: full-frame focal length, 24 mm tall gate
  camera.updateProjectionMatrix();
  pipe.resize(cw, ch, q.scale * state.adapt);
  $('stat').textContent = `${pipe.w} × ${pipe.h} · ${state.quality[0].toUpperCase() + state.quality.slice(1)}${pipe.opts.hdr ? ' · HDR' : ''}`;
}

// ---- HDR displays ------------------------------------------------------------------------------
const hdrQuery = matchMedia('(dynamic-range: high)');
function applyHdr() {
  const ready = !!hdr?.alive;
  const show = ready && (state.hdrWanted ?? hdrQuery.matches) && !rec;
  pipe.opts.hdr = show ? 1 : 0;
  if (!show) hdr?.hide();
  $('hdr').disabled = !ready || !!rec;
  $('hdr').checked = !!show;
  $('hdrLabel').textContent = rec ? 'HDR paused for recording' :
    ready ? 'HDR display' : hdrQuery.matches ? 'HDR output unavailable' : 'HDR not detected';
  $('stat').textContent = $('stat').textContent.replace(' · HDR', '') + (show ? ' · HDR' : '');
}
async function setupHdr() {
  if (params.has('hdr')) state.hdrWanted = params.get('hdr') !== '0';
  const start = async () => { if (!hdr && state.quality !== 'mobile' && (hdrQuery.matches || params.has('hdr'))) { try { const { createHdrPresenter } = await import('./hdr.js?v=24'); hdr = await createHdrPresenter(canvas, $('edr'), () => { hdr = null; applyHdr(); }); } catch (e) { console.warn('HDR output unavailable', e.message); } } applyHdr(); };
  hdrQuery.addEventListener('change', start); $('hdr').onchange = (e) => { state.hdrWanted = e.target.checked; applyHdr(); };
  await start();
}

// ---- input ------------------------------------------------------------------------------
const keys = new Set(); let lookX = 0, lookY = 0;
const touch = { move: null, look: null, f: 0, s: 0 };
function setMode(m) {
  if (m !== 'play') stopFilm();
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
  canvas.addEventListener('pointerdown', () => { if (state.mode === 'play') startAudio(); });
  const sel = $('start');
  places.forEach((p, i) => { const o = document.createElement('button'); o.type = 'button'; o.textContent = p.name; o.setAttribute('aria-pressed', i === state.place); o.onclick = () => { goto(i); for (const c of sel.children) c.setAttribute('aria-pressed', c === o); }; sel.appendChild(o); });
  if ('ontouchstart' in window) document.body.classList.add('touch');
  $('quality').value = state.quality;
  $('explore').onclick = explore; $('resume').onclick = explore;
  $('restart').onclick = () => { goto(state.place); setMode('intro'); };
  $('gear').onclick = () => { document.exitPointerLock?.(); setMode(state.mode === 'pause' ? 'intro' : 'pause'); };
  $('close').onclick = () => setMode('intro');
  $('ev').oninput = (e) => { pipe.opts.ev = +e.target.value; $('evv').textContent = (+e.target.value > 0 ? '+' : '') + (+e.target.value).toFixed(1).replace('.0', '') + ' EV'; };
  for (const bt of document.querySelectorAll('button[data-shot]')) bt.onclick = () => { const i = +bt.dataset.shot; explore(); setShot(i); };
  const lensBtns = [...document.querySelectorAll('button[data-mm]')];
  // focal length: chips for the classic primes, a slider for anything between (log scale, 12 to 200 mm; far left is natural)
  const MM0 = 12, MM1 = 200, toS = (mm) => mm ? 0.04 + 0.96 * Math.log(mm / MM0) / Math.log(MM1 / MM0) : 0, fromS = (v) => v < 0.02 ? 0 : Math.round(MM0 * Math.pow(MM1 / MM0, Math.max(0, v - 0.04) / 0.96));
  setLens = (mm, fromSlider) => { state.mm = mm; for (const o of lensBtns) o.setAttribute('aria-pressed', +o.dataset.mm === mm); if (!fromSlider) $('mm').value = toS(mm); $('mmv').textContent = mm ? mm + ' mm' : 'Natural'; resize(); };
  stepLens = (d) => { const mm = state.mm || 0, list = lensBtns.map((o) => +o.dataset.mm); const next = d > 0 ? list.find((v) => v > mm) : [...list].reverse().find((v) => v < mm); if (next !== undefined) setLens(next); };
  $('mm').oninput = (e) => { setLens(fromS(+e.target.value), true); if (freeCam) setShot(-1); };
  // aperture: f-number of the depth of field (0: a pinhole, everything sharp)
  const stopBtns = [...document.querySelectorAll('button[data-f]')];
  setStop = (f) => { pipe.opts.fstop = f; for (const o of stopBtns) o.setAttribute('aria-pressed', +o.dataset.f === f); };
  stepStop = (d) => { const list = stopBtns.map((o) => +o.dataset.f), i = list.indexOf(pipe.opts.fstop); setStop(list[Math.max(0, Math.min(list.length - 1, i + d))]); };
  for (const o of stopBtns) o.onclick = () => setStop(+o.dataset.f);
  setStop(params.has('f') ? +params.get('f') : MOBILE ? 0 : 2);
  for (const o of lensBtns) o.onclick = () => { setLens(+o.dataset.mm); if (freeCam) setShot(-1); };
  setLens(+(params.get('mm') || 0));
  $('drone').onclick = () => { explore(); if (!fly) toggleFly(); };
  $('quality').onchange = (e) => { state.quality = e.target.value; state.adapt = 1; slow = acc = frames = 0; pipe.setQuality(QUALITY[state.quality]); resize(); };
  $('shafts').onchange = (e) => { pipe.q.vol = e.target.checked; };
  { const ok = !!(canvas.captureStream && window.MediaRecorder), mp4 = ok && ['video/mp4;codecs=avc1.640033', 'video/mp4'].some((m) => MediaRecorder.isTypeSupported(m)); $('filmRec').textContent = !ok ? 'Recording not supported' : mp4 ? 'Record MP4' : 'Record WebM'; $('filmRec').disabled = !ok; }
  $('light').onchange = () => pipe.setLight($('light').value);
  $('haze').oninput = () => { pipe.opts.haze = +$('haze').value; };
  $('watch').onclick = $('orbit').onclick = () => { explore(); orbitOn(); };
  canvas.addEventListener('wheel', e => {
    if (!orbit || state.mode !== 'play') return;
    e.preventDefault();
    orbit.desired = THREE.MathUtils.clamp(orbit.desired * Math.exp(e.deltaY*0.001), 5.5, 30);
  }, {passive:false});
  $('filmPlay').onclick = () => { startAudio(); setMode('play'); canvas.focus(); startFilm(); };
  $('leaveFilm').onclick = () => { stopRec(); setMode('intro'); }; $('filmRec').onclick = () => { explore(); startRec(); }; $('recdot').onclick = stopRec; $('filmSave').onclick = saveRec;
  $('rotors').onchange = (e) => { pipe.rotorOn = e.target.checked; }; pipe.onRotor = (on) => { $('rotors').checked = on; };
  if (params.has('fly')) pipe.flyAt = +params.get('fly');
  if (params.has('rotors')) { pipe.rotorOn = true; pipe.spinT = 1; pipe.dust = 1; $('rotors').checked = true; }
  $('sound').onchange = (e) => { state.sound = e.target.checked; if (audio) audio.setEnabled(state.sound); else if (state.sound && state.mode === 'play') startAudio(); };
  $('still').onclick = () => { const display = pipe.opts.hdr;
    try { pipe.opts.hdr = 0; pipe.render(camera, 0); } finally { pipe.opts.hdr = display; }
    canvas.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sunwell.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, 'image/png'); };
  // Leaving the pointer lock (Escape) opens the menu and ends a recording, but only a lock that was really held: where the host
  // refuses the lock or takes it straight back, carry on without it (drag to look) instead of bouncing back to the menu.
  let lockAt = 0;
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) { lockAt = performance.now(); return; }
    const held = lockAt ? performance.now() - lockAt : 0; lockAt = 0;
    if (film || held < 700) return;
    stopRec(); if (state.mode === 'play' && !('ontouchstart' in window)) setMode('pause');
  });
  canvas.addEventListener('click', () => { if (!film && state.mode === 'play' && document.pointerLockElement !== canvas) lock(); });
  // mouse look: locked pointer, or drag when the browser refuses the lock
  document.addEventListener('mousemove', (e) => { if (state.mode !== 'play') return; if (document.pointerLockElement === canvas || (e.buttons & 1)) { lookX += e.movementX; lookY += e.movementY; } });
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.code;
    if (k === 'KeyF') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return; }
    if (state.mode === 'intro' && (k === 'Enter' || k === 'Space')) { explore(); e.preventDefault(); return; }
    if (film && k !== 'KeyP') { if (k === 'Escape') { stopRec(); setMode('intro'); } return; }
    if (k === 'Escape' && rec) { stopRec(); if (film) stopFilm(); return; }   // Escape ends a recording and the file downloads; you stay where you are
    if (k === 'Escape') { if (state.mode === 'pause') explore(); else if (state.mode === 'play') setMode('pause'); return; }
    if (state.mode !== 'play') return;
    if (k === 'KeyO') { if (!e.repeat) orbit ? orbitOff() : orbitOn(); return; }
    if (k === 'KeyL') {
      if (!e.repeat) { const l = $('light'); l.selectedIndex = (l.selectedIndex+1)%l.length; l.onchange(); }
      return;
    }
    if (orbit && /^(Key[WASD]|Space)$/.test(k)) orbitOff();
    if (/^Digit[1-4]$/.test(k)) { setShot(+k.slice(5) - 1); return; }
    if (k === 'Digit0' || (shot && /^(Key[WASD]|Space)$/.test(k))) setShot(-1);
    if (k === 'KeyV') { if (!e.repeat) toggleFly(); return; }
    if (k === 'BracketLeft' || k === 'BracketRight') { stepLens(k === 'BracketLeft' ? -1 : 1); return; }
    if (k === 'Comma' || k === 'Period') { stepStop(k === 'Comma' ? -1 : 1); return; }   // , opens up, . stops down
    if (k === 'KeyP') { if (rec) stopRec(); else startRec(); return; }

    if (k === 'KeyR') { pipe.rotorOn = !pipe.rotorOn; $('rotors').checked = pipe.rotorOn; return; }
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
  window.__swLog && window.__swLog('freed cpu copies');
}
function dbgProbe() {   // ?dbg: report what actually reached the screen
  const c = document.createElement("canvas"); c.width = 16; c.height = 12; const g = c.getContext("2d"); g.drawImage(canvas, 0, 0, 16, 12); const d = g.getImageData(0, 0, 16, 12).data; let r = 0, gg = 0, bl = 0, mn = 255, mx = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bl += d[i + 2]; mn = Math.min(mn, d[i]); mx = Math.max(mx, d[i]); }
  const n = d.length / 4; window.__swLog("frame " + dbgN + " mean " + [r / n, gg / n, bl / n].map((v) => v.toFixed(0)).join(",") + " range " + mn + "-" + mx + " size " + canvas.width + "x" + canvas.height + " q " + state.quality + " ms " + ($("stat")?.textContent || ""));
}
function frame(t) {
  if (window.__swLog && (++dbgN === 90 || dbgN === 400)) frame.probe = true;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  const play = state.mode === 'play';
  const k = (c) => keys.has(c) ? 1 : 0;
  const inp = { f: 0, s: 0, run: false, crouch: false, dyaw: 0, dpitch: 0 };
  if (play && !film) {
    inp.f = k('KeyW') - k('KeyS') + touch.f; inp.s = k('KeyD') - k('KeyA') + touch.s;
    inp.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); inp.slow = keys.has('AltLeft') || keys.has('AltRight'); inp.crouch = keys.has('KeyC') || keys.has('ControlLeft');
    const ls = 0.00215 * Math.min(1, camera.fov / 50);   // a long lens turns more slowly, so it can be aimed
    inp.dyaw = -lookX * ls + (k('ArrowLeft') - k('ArrowRight')) * 1.7 * dt; inp.dpitch = -lookY * ls + (k('ArrowUp') - k('ArrowDown')) * 1.2 * dt;
  } else if (state.mode === 'intro') { inp.dyaw = Math.sin(t * 0.00017) * 0.00022; }
  if (orbit) {
    orbit.az += inp.dyaw;
    orbit.el = THREE.MathUtils.clamp(orbit.el - inp.dpitch, -0.85, 1.48);
    orbit.radius += (orbit.desired - orbit.radius) * (1 - Math.exp(-dt*10));
    inp.f = inp.s = inp.dyaw = inp.dpitch = 0;
  }
  lookX = lookY = 0;
  if (fly) { const f = inp.f, st = inp.s; inp.f = 0; inp.s = 0; player.update(dt, inp); inp.f = f; inp.s = st; } else player.update(dt, inp);
  if (fly) {   // drone: the same look, free of the floor
    // a heavy camera: slow cruise, long ease in and out of every move, and the look itself glides after the mouse
    const kl = state.mode === 'play' ? 1 - Math.exp(-dt * 3.2) : 0, dy = (player.sYaw - fly.yaw) * kl;
    fly.yaw += dy; fly.pitch += (player.sPitch - fly.pitch) * kl;
    // bank a little into the turn, and level out slowly
    fly.roll += (THREE.MathUtils.clamp(-dy / Math.max(dt, 1e-3) * 0.05, -0.1, 0.1) - fly.roll) * (1 - Math.exp(-dt * 2.2));
    const sp = (inp.run ? 11 : 4) * (inp.crouch ? 0.35 : 1), cy = Math.cos(fly.yaw), sy = Math.sin(fly.yaw), cp = Math.cos(fly.pitch), spt = Math.sin(fly.pitch);
    const up = (keys.has('KeyE') || keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
    const want = new THREE.Vector3((-sy * cp * inp.f + cy * inp.s) * sp, (spt * inp.f + up) * sp, (-cy * cp * inp.f - sy * inp.s) * sp);
    // the opening glide lasts until a control is touched, then hands over smoothly
    fly.auto.multiplyScalar(inp.f || inp.s || up ? Math.exp(-dt * 2.5) : Math.exp(-dt / 9)); want.add(fly.auto);
    // two smoothing stages: no jerk at the start or end of a move; quicker to pick up speed than to lose it,
    // so every move carries on and settles over a few seconds
    const tau = want.lengthSq() > fly.v1.lengthSq() + 1e-4 ? 0.5 : 1.25;
    fly.v1.lerp(want, 1 - Math.exp(-dt / tau)); fly.v.lerp(fly.v1, 1 - Math.exp(-dt / tau)); fly.p.addScaledVector(fly.v, dt);
    const r = Math.hypot(fly.p.x, fly.p.z), y = fly.p.y, lim = y > 17.5 ? (y > 25 ? 150 : 24.5) : 58.2; if (r > lim) { fly.p.x *= lim / r; fly.p.z *= lim / r; }
    const minY = THREE.MathUtils.lerp(.4, .12, THREE.MathUtils.smoothstep(r, 47, 51));
    fly.p.y = Math.max(minY, Math.min(r > 25 ? Math.max(16.4, Math.min(y, 16.4)) : 140, fly.p.y));
    camera.position.copy(fly.p); camera.rotation.set(fly.pitch, fly.yaw, fly.roll);
  }
  if (freeCam) {
    camera.position.copy(freeCam.p); if (shot) { const u = (t - shot.t0) / 1000, e = Math.sin(Math.min(1, u / 40) * Math.PI / 2) * 6; camera.position.x += shot.drift[0] * e; camera.position.z += shot.drift[2] * e; }
    camera.rotation.set(0, 0, 0); camera.lookAt(freeCam.t);
  }
  if (film) filmFrame(dt);

  if (!t0) t0 = t; pipe.fade = Math.min(1, (t - t0) / 1600) ** 2;
  pipe.render(camera, dt);
  if (rec?.copy) rec.copy.ctx.drawImage(canvas, 0, 0, rec.copy.width, rec.copy.height);
  if (MOBILE && !freed && ++drawn > 40) freeCpu();
  if (frame.probe) { frame.probe = false; try { dbgProbe(); } catch (e) { window.__swLog("probe failed " + e.message); } }
  if (pipe.opts.hdr && hdr) hdr.draw();
  if (audio) {
    let near = 0, wet = 0; for (const w of world.meta.waters || []) { const dx = Math.max(w.x0 - player.x, 0, player.x - w.x1), dz = Math.max(w.z0 - player.z, 0, player.z - w.z1); near = Math.max(near, 1 - Math.hypot(dx, dz) / 9); if (dx === 0 && dz === 0) wet = Math.max(wet, Math.min(1, (w.y - player.y) / 0.6)); }
    audio.update(dt, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, speed: player.speed, inWater: Math.max(0, wet), nearWater: Math.max(0, near),
      underBreach: Math.max(0, 1 - Math.hypot(player.x, player.z) / 34), nearSlots: 0 });
  }
  // Require sustained headroom before scaling up. Ignore hidden tabs and startup.
  // Full and Highest keep their requested resolution. Only automatic
  // profiles respond to sustained frame pressure, never to a single stall.
  if (document.hidden || !document.hasFocus() || pipe.frame < 45 || rec ||
      state.quality === 'native' || state.quality === 'ultra') return;
  acc += dt; frames++;
  if (acc > 1.5) {
    const ms = acc / frames * 1000;
    acc = frames = 0;
    slow = ms > 26 ? Math.max(0, slow) + 1 : ms < 18 ? Math.min(0, slow) - 1 : 0;
    if (slow >= 2 || slow <= -4) {
      const floor = MOBILE ? .55 : state.quality === 'balanced' ? .78 : .68;
      const next = THREE.MathUtils.clamp(Math.round((state.adapt + (slow > 0 ? -.11 : .11))*100)/100, floor, 1);
      slow = 0;
      if (state.adapt !== next) { state.adapt = next; resize(); }
    }
  }
}
boot().catch((e) => { console.error(e); fail('Something went wrong while loading: ' + e.message); });
