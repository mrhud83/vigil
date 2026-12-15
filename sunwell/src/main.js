// src/main.js — boot, UI, input, frame loop
import * as THREE from '../vendor/three.module.min.js';
import { Pipeline } from './renderer.js';
import { loadWorld } from './world.js';
import { roofRise } from './roof-profile.js';
import { Player } from './player.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world'), params = new URLSearchParams(location.search);
const setLoad = (f, msg) => { if (msg) window.__swLog?.(f.toFixed(2) + ' ' + msg); $('progress').style.setProperty('--p', f.toFixed(3)); if (msg) $('loading').textContent = msg; };
const tick = () => new Promise((r) => setTimeout(r, 20));
const MOBILE = params.has('mobile') || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1000) || /iPhone|iPad|Android/i.test(navigator.userAgent);
const QUALITY = {
  mobile: { scale: 0.6, dpr: 1.5, shadowTaps: 6, shadowSize: 2048, aoTaps: 5, volSteps: 14, reflScale: 0.3, refl: false, msaa: 0, tex: 512, decal: 2048 },
  performance: { scale: 0.5, dpr: 1.5, shadowTaps: 8, shadowSize: 2048, aoTaps: 6, volSteps: 18, reflScale: 0.34, refl: false, msaa: 0, tex: 512 },
  balanced: { scale: 0.80, dpr: 1.5, shadowTaps: 8, shadowSize: 3072, aoTaps: 6, volSteps: 20, reflScale: 0.25, refl: false, msaa: 0, tex: 1024 },
  native: { scale: 1, dpr: 2, shadowTaps: 16, shadowSize: 4096, aoTaps: 10, volSteps: 48, reflScale: 0.75, probeSize: 512, refl: true, msaa: 4, tex: 1024 },
  ultra: { scale: 1, dpr: 2, shadowTaps: 24, shadowSize: 8192, aoTaps: 14, volSteps: 64, reflScale: 1.0, probeSize: 768, refl: true, msaa: 4, tex: 1024 },
};
const state = { mode: 'load', quality: params.get('q') || (MOBILE ? 'mobile' : 'balanced'), adapt: 1, sound: true, place: +(params.get('loc') || 0), hdrWanted: null };
let pipe, player, audio = null, camera, world, places = [], hdr = null, freeCam = null;

async function boot() {
  try { pipe = new Pipeline(canvas); } catch (e) { return fail('This browser could not start WebGL 2.'); }
  camera = new THREE.PerspectiveCamera(64, 1, 0.08, 900); camera.rotation.order = 'YXZ';
  setLoad(0.02, 'Finding the light');
  world = await loadWorld(params.get('data') || 'data', (f) => setLoad(0.02 + f * 0.4, 'Raising the walls'));
  places = [...(world.meta.places || []), { name: 'Above the landing', at: [-1.8, 63.1], look: [-3.2, 1.6, 1.4], eyeHeight: 11.85 }];
  const gallery = places.length - 1;
  places.push({ name: 'Beside the flyer', at: [-1.8, -15.5], look: [-1.2, 1.95, 2.0] });
  const besideFlyer = places.length - 1;
  places.push({ name: 'At the canopy', at: [-5.35, -4.9], look: [-5.4, 1.84, 0.24] });
  const cockpit = places.length - 1;
  const framingDistance = Math.max(1, 0.95 / (canvas.clientWidth / canvas.clientHeight));
  places.push({ name: 'Wing profile', at: [-3.2-21.1*framingDistance, 1.4+4.15*framingDistance],
    look: [-1.8, 1.6, 2.15], eyeHeight: 1.6+6.4*framingDistance, centered: true });
  if (!params.has('loc')) state.place = params.has('profile') ? places.length-1 : params.has('cockpit') ? cockpit : params.has('flyer') ? besideFlyer : gallery;
  setLoad(0.44, 'Sweeping the sand'); await tick();
  const Q = QUALITY[state.quality] || QUALITY.balanced;
  const { createMaterialTextures } = await import('./materials.js');
  const mt = await createMaterialTextures(pipe.r, THREE, +(params.get('tex') || Q.tex), (f) => setLoad(0.44 + f * 0.46, 'Sweeping the sand'));
  // this world has no painted signs or leaves: the engine's decal and cut-out slots get one blank texel each
  const decal = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); decal.format = THREE.RGBAFormat; decal.needsUpdate = true;
  const cutout = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); cutout.needsUpdate = true;
  setLoad(0.93, 'Opening the roof'); await tick();
  pipe.setQuality(Q);
  pipe.setWorld(world, { albedoRough: mt.albedoRough, normalHeight: mt.normalHeight, decal, cutout });
  player = new Player(camera, world.meta);
  player.onStep = (x, z, speed, side, crouch, surface, gy, strength) => {
    if (audio) audio.footstep(surface === 'water' ? 'water' : surface === 'rubble' || surface === 'gravel' || surface === 'soil' ? 'rubble' : surface === 'metal' ? 'metal' : 'stone', strength);
    const sn = Math.sin(player.yaw), cs = Math.cos(player.yaw), o = side ? 0.09 : -0.09;
    pipe.addWake(x + cs * o, z - sn * o, (surface === 'water' ? 0.75 : 0.45) + strength * 0.6);
  };
  goto(state.place);
  if (params.has('view')) { const v = params.get('view').split(',').map(Number); view(...v); }
  resize(); addEventListener('resize', resize);
  setLoad(1, 'Ready'); window.__swStarted = true;
  ui(); setupHdr(); requestAnimationFrame(frame);
  setTimeout(() => { $('loader').classList.add('gone'); $('intro').hidden = false; $('gear').hidden = false; state.mode = params.has('play') ? 'play' : 'intro'; if (state.mode === 'play') { $('intro').hidden = true; $('dial').hidden = !(MOBILE || 'ontouchstart' in window); } }, 350);
  window.__sunwell = { pipe, player, camera, state, goto, view, world, THREE, free: () => { freeCam = null; }, walk, setShot, toggleFly, board, alight, air: () => flight };
}
function fail(msg) { window.__swLog?.('FAIL ' + msg); $('loading').textContent = msg; }
function landingHeight(x,z) {
  const r=Math.hypot(x,z), ramp=.035+1.25*Math.max(0,Math.min(1,(24-z)/12));
  return (.14/1.285)*(r<27?ramp:r<29?Math.min(.23,ramp):r<31?Math.min(.11,ramp):0);
}
function goto(i) {
  const p = places[i] || places[0];
  if (!p) return;
  state.place = i;
  freeCam = null; shot = null; fly = null;
  document.body.classList.remove('cine');
  const deck=landingHeight(...p.at);
  player.place(p.at[0], p.at[1], p.look[0],p.look[1]+deck,p.look[2], Math.max(p.y ?? 0.3,deck));
  if (p.eyeHeight) {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(lensFov(aspect) / 2));
    // Frame the cabin to the left, leaving the curved edge of the light visible on the right.
    if (p.centered) {
      player.sPitch = player.pitch = Math.atan2(p.look[1] - p.eyeHeight, Math.hypot(p.look[0] - p.at[0], p.look[2] - p.at[1]));
    } else {
      player.sYaw = player.yaw -= Math.atan(0.76 * Math.min(aspect, 1.85) * halfHeight);
      player.sPitch = player.pitch = -0.027;
    }
    fly = { p: new THREE.Vector3(p.at[0], p.eyeHeight, p.at[1]), v: new THREE.Vector3() };
  }
  $('place').textContent = p.name;
}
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
  { name: 'The gallery', p: [-86, 11, -10], t: [10, 8, 30], fov: 40, drift: [0.5, 0, 1.1] },
  { name: 'Under the opening', p: [-70, 1.7, 50], t: [3, 16, -3], fov: 62, drift: [0.6, 0, -0.4] },
  { name: 'The flyer', p: [33, 0.62, -26], t: [-3.2, 5.4, 1.4], fov: 17, drift: [0.25, 0, 0.3] },
  { name: 'Straight up', p: [14, 1.66, -18], t: [-40, 60, -30], fov: 67, drift: [0.2, 0, 0.2] },
];
let shot = null, fly = null;
function setShot(i) {
  const s = SHOTS[i]; if (!s) { shot = null; freeCam = null; document.body.classList.remove('cine'); resize(); return; }
  shot = { ...s, t0: performance.now() }; fly = null; freeCam = { p: new THREE.Vector3(...s.p), t: new THREE.Vector3(...s.t), fov: s.fov };
  document.body.classList.add('cine'); $('shot').textContent = s.name; resize();
}
function toggleFly() {
  if (fly) { fly = null; return; }
  setShot(-1); fly = { p: camera.position.clone(), v: new THREE.Vector3() };
}

function resize() {
  const q = QUALITY[state.quality], dpr = Math.min(devicePixelRatio || 1, q.dpr);
  const pixelBudget = state.quality === 'balanced' ? 2560 * 1440 : 3840 * 2160;
  const pixelRatio = Math.min(dpr, Math.sqrt(pixelBudget / Math.max(1, canvas.clientWidth * canvas.clientHeight)));
  const cw = Math.max(1, Math.round(canvas.clientWidth * pixelRatio)), ch = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
  camera.aspect = cw / ch; camera.fov = freeCam?.fov || lensFov(cw / ch); camera.updateProjectionMatrix();
  pipe.resize(cw, ch, q.scale * state.adapt);
  if (flight) flight.resize(canvas.clientWidth, canvas.clientHeight, lensFov(cw / ch));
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
const touch = { move: null, look: null, f: 0, s: 0, up: 0 };
// the second experience: in the flyer and out over the desert (src/flight.js, loaded when first boarded)
let flight = null, boarding = false; const FLYER = [-3.2, 1.4];
async function board() {
  if (flight || boarding) return; boarding = true; setShot(-1); fly = null;
  const veil = $('veil'), say = (t) => { $('veiltext').textContent = t; }; say('Boarding'); veil.classList.add('on');
  try {
    await new Promise((r) => setTimeout(r, 650));
    const m = await import('./flight.js'), air = $('air'); air.hidden = false;
    flight = await m.createFlight({ canvas: air, mobile: MOBILE, onProgress: (p, t) => say(t) });
    document.body.classList.add('flying'); resize(); $('place').textContent = '';
  } catch (e) { console.error(e); say('The flyer would not start'); $('air').hidden = true; flight = null; await new Promise((r) => setTimeout(r, 1800)); }
  veil.classList.remove('on'); boarding = false;
}
function alight() { if (!flight) return; flight.dispose(); flight = null; $('air').hidden = true; document.body.classList.remove('flying'); $('fhud').textContent = ''; resize(); }
// lenses, as focal lengths on a full 35 mm frame
const LENSES = [14, 18, 24, 35, 50, 85, 135]; let lens = params.has('cockpit') || params.has('flyer') || params.has('loc') || params.has('view') ? 1 : 2;
const lensFov = (aspect) => 2 * Math.atan(12 / LENSES[lens] * (aspect < 1 ? 1.45 : 1)) * 180 / Math.PI;
function setLens(i) { lens = (i + LENSES.length) % LENSES.length; for (const bt of document.querySelectorAll('button[data-lens]')) bt.classList.toggle('on', +bt.dataset.lens === lens); const r = $('lensread'); r.textContent = LENSES[lens] + ' mm'; r.classList.remove('show'); void r.offsetWidth; r.classList.add('show'); resize(); }
function setMode(m) {
  state.mode = m;
  $('intro').hidden = m !== 'intro'; $('panel').hidden = m !== 'pause'; $('hint').hidden = true;
  if (audio) audio.setPaused(m === 'pause');
  { const t = !(m === 'play' && (MOBILE || 'ontouchstart' in window)); $('dial').hidden = t; $('lift').hidden = t; }
  if (m !== 'play') keys.clear();
}
async function startAudio() {
  if (audio || !state.sound) return;
  try { const { Soundscape } = await import('./audio.js'); audio = new Soundscape(); await audio.start(); audio.setEnabled(state.sound); } catch (e) { console.warn('audio unavailable', e); }
}
function lock() { if ('ontouchstart' in window) return; try { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* drag-to-look still works */ } }
function explore() { startAudio(); setMode('play'); lock(); canvas.focus(); }
function ui() {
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
  $('drone').onclick = () => { explore(); if (!fly) toggleFly(); };
  $('board').onclick = () => { explore(); board(); }; $('boardchip').onclick = () => { explore(); board(); };
  $('alight').onclick = () => { alight(); explore(); }; $('outside').onclick = () => { flight?.toggleView(); explore(); };
  for (const bt of document.querySelectorAll('button[data-lens]')) { bt.classList.toggle('on', +bt.dataset.lens === lens); bt.onclick = () => { if (shot) setShot(-1); setLens(+bt.dataset.lens); }; }
  $('lensring').onclick = () => { if (shot) setShot(-1); setLens(lens + 1); };
  // the two rings on the left lift and lower the eye; lifting leaves the ground, lowering to the floor sets you back on your feet
  for (const [id, dir] of [['rise', 1], ['sink', -1]]) { const el = $(id), off = () => { if (touch.up === dir) touch.up = 0; el.classList.remove('on'); };
    el.addEventListener('pointerdown', (e) => { if (state.mode !== 'play') return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } if (shot) setShot(-1); if (!flight && !fly && dir > 0) toggleFly(); touch.up = dir; el.classList.add('on'); });
    el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off); }
  $('quality').onchange = (e) => { state.quality = e.target.value; state.adapt = 1; pipe.setQuality(QUALITY[state.quality]); resize(); };
  $('shafts').onchange = (e) => { pipe.q.vol = e.target.checked; };
  $('sound').onchange = (e) => { state.sound = e.target.checked; if (audio) audio.setEnabled(state.sound); else if (state.sound && state.mode === 'play') startAudio(); };
  $('still').onclick = () => { pipe.render(camera, 0); canvas.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sunwell.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, 'image/png'); };
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && state.mode === 'play' && !('ontouchstart' in window)) setMode('pause'); });
  canvas.addEventListener('click', () => { if (state.mode === 'play' && document.pointerLockElement !== canvas) lock(); });
  // mouse look: locked pointer, or drag when the browser refuses the lock
  document.addEventListener('mousemove', (e) => { if (state.mode !== 'play') return; if (document.pointerLockElement === canvas || (e.buttons & 1)) { lookX += e.movementX; lookY += e.movementY; } });
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.code;
    if (k === 'KeyF') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); return; }
    if (state.mode === 'intro' && (k === 'Enter' || k === 'Space')) { explore(); e.preventDefault(); return; }
    if (k === 'Escape') { if (state.mode === 'pause') explore(); else if (state.mode === 'play') setMode('pause'); return; }
    if (state.mode !== 'play') return;
    if (flight) { if (k === 'KeyB') { alight(); return; } if (k === 'KeyC') { flight.toggleView(); return; } if (k === 'BracketRight' || k === 'BracketLeft') { setLens(lens + (k === 'BracketRight' ? 1 : -1)); return; } keys.add(k); if (k.startsWith('Arrow') || k === 'Space') e.preventDefault(); return; }
    if (k === 'KeyE' && !fly && !freeCam && Math.hypot(player.x - FLYER[0], player.z - FLYER[1]) < 14) { board(); return; }
    if (/^Digit[1-4]$/.test(k)) { setShot(+k.slice(5) - 1); return; }
    if (k === 'Digit0' || (shot && /^(Key[WASD]|Space)$/.test(k))) setShot(-1);
    if (k === 'KeyV') { toggleFly(); return; }
    if (k === 'BracketRight' || k === 'BracketLeft') { if (shot) setShot(-1); setLens(lens + (k === 'BracketRight' ? 1 : -1)); return; }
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
  if (play) {
    inp.f = k('KeyW') - k('KeyS') + touch.f; inp.s = k('KeyD') - k('KeyA') + touch.s;
    inp.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); inp.slow = keys.has('AltLeft') || keys.has('AltRight'); inp.crouch = keys.has('KeyC') || keys.has('ControlLeft');
    const ls = Math.min(1, camera.fov / 60); inp.dyaw = -lookX * 0.00215 * ls + (k('ArrowLeft') - k('ArrowRight')) * 1.7 * dt; inp.dpitch = -lookY * 0.00215 * ls + (k('ArrowUp') - k('ArrowDown')) * 1.2 * dt;
  } else if (state.mode === 'intro') { inp.dyaw = Math.sin(t * 0.00017) * 0.00022; }
  lookX = lookY = 0;
  if (flight) {   // in the flyer: the same controls, another world
    const z = !play, o = flight.frame(dt, { f: z ? 0 : inp.f, s: z ? 0 : inp.s, up: z ? 0 : (keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) + touch.up, run: inp.run, dx: -inp.dyaw, dy: -inp.dpitch });
    if ((frame.n = (frame.n || 0) + 1) % 6 === 0) $('fhud').textContent = Math.round(Math.max(0, o.alt)) + ' m  ·  ' + Math.round(o.speed * 3.6) + ' km/h';
    return;
  }
  $('board').hidden = !(play && !fly && !freeCam && !boarding && Math.hypot(player.x - FLYER[0], player.z - FLYER[1]) < 14);
  if (fly) { const f = inp.f, st = inp.s; inp.f = 0; inp.s = 0; player.update(dt, inp); inp.f = f; inp.s = st; } else player.update(dt, inp);
  if (fly) {   // drone: the same look, free of the floor
    const sp = (inp.run ? 22 : 9) * (inp.crouch ? 0.3 : 1), cy = Math.cos(player.sYaw), sy = Math.sin(player.sYaw), cp = Math.cos(player.sPitch), spt = Math.sin(player.sPitch);
    const up = (keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) + touch.up;
    const want = new THREE.Vector3((-sy * cp * inp.f + cy * inp.s) * sp, (spt * inp.f + up) * sp, (-cy * cp * inp.f - sy * inp.s) * sp);
    fly.v.lerp(want, 1 - Math.exp(-dt * 3.5)); fly.p.addScaledVector(fly.v, dt);
    const r = Math.hypot(fly.p.x, fly.p.z), y = fly.p.y, lim = y > 17.5 ? (y > 39 ? 180 : 36) : 88.2; if (r > lim) { fly.p.x *= lim / r; fly.p.z *= lim / r; }
    fly.p.y = Math.max(0.4+landingHeight(fly.p.x,fly.p.z), Math.min(r > 36.5 ? Math.min(16.4, 11.1+(90-r)*.21) + roofRise(fly.p.x,Math.min(16.4, 11.1+(90-r)*.21),fly.p.z) : 140, fly.p.y));
    camera.position.copy(fly.p); camera.rotation.set(player.sPitch, player.sYaw, 0);
    if (touch.up < 0 && fly.p.y < 2.0 + landingHeight(fly.p.x,fly.p.z) && Math.hypot(fly.p.x, fly.p.z) < 86) { const p = fly.p.clone(), yw = player.sYaw; fly = null; player.place(p.x, p.z, p.x - Math.sin(yw) * 10, 1.6+landingHeight(p.x,p.z), p.z - Math.cos(yw) * 10,landingHeight(p.x,p.z)); }   // lowered to the floor: back on foot
  }
  if (freeCam) {
    camera.position.copy(freeCam.p); if (shot) { const u = (t - shot.t0) / 1000, e = Math.sin(Math.min(1, u / 40) * Math.PI / 2) * 6; camera.position.x += shot.drift[0] * e; camera.position.z += shot.drift[2] * e; }
    camera.rotation.set(0, 0, 0); camera.lookAt(freeCam.t);
  }
  pipe.opts.reflY = player.levelY;
  if (!t0) t0 = t; pipe.fade = Math.min(1, (t - t0) / 1600) ** 2;
  pipe.render(camera, dt);
  if (MOBILE && !freed && ++drawn > 40) freeCpu();
  if (frame.probe) { frame.probe = false; try { dbgProbe(); } catch (e) { window.__swLog("probe failed " + e.message); } }
  if (pipe.opts.hdr && hdr) hdr.draw();
  if (audio) {
    let near = 0, wet = 0; for (const w of world.meta.waters || []) { const dx = Math.max(w.x0 - player.x, 0, player.x - w.x1), dz = Math.max(w.z0 - player.z, 0, player.z - w.z1); near = Math.max(near, 1 - Math.hypot(dx, dz) / 9); if (dx === 0 && dz === 0) wet = Math.max(wet, Math.min(1, (w.y - player.y) / 0.6)); }
    audio.update(dt, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, speed: player.speed, inWater: Math.max(0, wet), nearWater: Math.max(0, near),
      underBreach: Math.max(0, 1 - Math.hypot(player.x, player.z) / 50), nearSlots: 0 });
  }
  // adaptive resolution: only ever steps down, to keep motion smooth
  acc += dt; frames++;
  const minScale = state.quality === 'ultra' ? 1 : state.quality === 'native' ? 0.8 : 0.5;
  if (acc > 1.5) { const ms = acc / frames * 1000; acc = 0; frames = 0; if (ms > 24 && document.hasFocus()) { if (++slow >= 2 && state.adapt > minScale) { state.adapt = Math.max(minScale, state.adapt * 0.85); slow = 0; resize(); } } else slow = 0; }
}
boot().catch((e) => { console.error(e); fail('Something went wrong while loading: ' + e.message); });
