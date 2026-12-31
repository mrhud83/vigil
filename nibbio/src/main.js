// Page conductor: menu, loading, the frame loop, settings. The world, machine, flight and picture live in their own modules.
import * as THREE from 'three';
import { chooseQuality, LEVELS, LABEL, NOTE } from './ui/quality.js';
import { createSunpath, TIMES } from './ui/sunpath.js';
import { createInput } from './ui/input.js';
import { createAudio } from './audio/audio.js';

const $ = (id) => document.getElementById(id), P = new URLSearchParams(location.search), store = { get: (k, d) => { try { return localStorage.getItem('leo.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('leo.' + k, v); } catch {} } };
const CITY = { florence: { lat: 43.7731, lon: 11.2560, name: 'Florence' }, rome: { lat: 41.8986, lon: 12.4769, name: 'Rome' }, venice: { lat: 45.4341, lon: 12.3388, name: 'Venice' } };
const READY = ['florence'];                    // places that have passed review
const S = { city: READY.includes(P.get('city')) ? P.get('city') : 'florence', time: TIMES.some(([k]) => k === P.get('time')) ? P.get('time') : 'golden', quality: null, view: P.get('view') === 'gopro' ? 'gopro' : 'chase', screen: 'menu' };
const canvas = $('view'), input = createInput(canvas), audio = createAudio();
let faded = 0, G = null, busy = false, raf = 0, last = 0, held = false;

const screen_ = (s) => { S.screen = s; document.body.dataset.screen = s; $('menu').inert = s !== 'menu'; $('hud').inert = s !== 'fly'; input.setEnabled(s === 'fly'); if (s === 'fly') canvas.focus({ preventScroll: true }); };
function fail(msg, err) { if (err) console.error(err); $('failText').textContent = msg; $('fail').hidden = false; cancelAnimationFrame(raf); }
if (matchMedia('(pointer: coarse)').matches) { document.body.classList.add('touch'); $('tiltRow').hidden = false; }

// --- choices
const suns = [createSunpath($('menuSun'), setTime), createSunpath($('setSun'), setTime)];
function setTime(t) { S.time = t; suns.forEach((s) => s.set(t)); G?.sky.setTime(t); audio.setPlace(S.city, t); }
function pickCity(c) { if (!READY.includes(c)) return; S.city = c; document.querySelectorAll('.places button').forEach((b) => b.setAttribute('aria-checked', b.dataset.city === c)); seg($('setCity'), c); }
function seg(host, v) { host.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); }
$('setCity').innerHTML = Object.entries(CITY).filter(([k]) => READY.includes(k)).map(([k, c]) => `<button type="button" data-v="${k}">${c.name}</button>`).join('');
$('setQuality').innerHTML = LEVELS.map((k) => `<button type="button" data-v="${k}">${LABEL[k]}</button>`).join('');
document.querySelector('.places').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pickCity(b.dataset.city); });
document.querySelector('.places').addEventListener('keydown', (e) => { const l = READY, i = l.indexOf(S.city), d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0; if (d) { const c = l[(i + d + l.length) % l.length]; pickCity(c); document.querySelector(`[data-city=${c}]`).focus(); e.preventDefault(); } });
$('setCity').addEventListener('click', (e) => { const c = e.target.dataset?.v; if (c && c !== S.city) { pickCity(c); $('settings').close(); fly(); } });
$('setQuality').addEventListener('click', async (e) => { const q = e.target.dataset?.v; if (!q || q === S.quality) return; S.quality = q; store.set('quality', q); showQuality(); $('settings').close(); await fly(true); });
const showQuality = () => { seg($('setQuality'), S.quality); $('qNote').textContent = NOTE[S.quality] || ''; };

// --- building a flight
async function build(keep) {
  const [{ createEngine }, { createSky }, { createWorld }, { createMachine }, rig, { createFlight }, { createCameras }] = await Promise.all([import('./render/engine.js'), import('./render/sky.js'), import('./world/world.js'), import('./craft/machine.js'), import('./craft/rig.js'), import('./flight/flight.js'), import('./flight/cameras.js')]);
  const c = CITY[S.city], old = G; let from = null;
  if (old) { if (keep && old.city === S.city) from = { pos: old.flight.state.pos.clone(), quat: old.flight.state.quat.clone(), vel: old.flight.state.vel.clone() }; old.world.dispose?.(); old.machine.dispose?.(); }
  const engine = old?.engine ?? createEngine({ canvas, quality: S.quality }); if (old) engine.setQuality(S.quality);
  const sky = createSky({ lat: c.lat, lon: c.lon, engine }); engine.setSky?.(sky); sky.setTime(S.time);
  const world = createWorld({ engine, sky, city: S.city, quality: S.quality, onProgress: progress }), machine = createMachine({ engine, quality: S.quality });
  await Promise.all([world.ready, machine.ready]);
  engine.scene.add(world.group, machine.group);
  const flight = createFlight({ rig: rig.RIG ?? rig, heightAt: world.surfaceAt ?? world.heightAt, windField: world.windField, hit: world.hit, sunDir: sky.sunDir, city: S.city, tuning: S.quality === 'low' ? { hz: 120 } : {} });
  flight.reset(from ?? world.spawn); const cams = createCameras({ engine, machine, flight, surfaceAt: world.surfaceAt }); cams.setView(S.view);
  if (flight.setAssist) flight.setAssist($('optAssist').checked);
  G = { city: S.city, engine, sky, world, machine, flight, cams };
}
let shown = 0; const lines = ['Lashing the wings', 'Tarring the rope', 'Raising the walls', 'Tiling the roofs', 'Waiting on the wind'];
function progress(p) { shown = Math.max(shown, Math.min(1, p)); $('loadBar').value = shown; $('loadText').textContent = lines[Math.min(lines.length - 1, Math.floor(shown * lines.length))]; }
async function fly(keep) {
  if (busy) return; busy = true; audio.start(); shown = 0; progress(0); screen_('loading'); cancelAnimationFrame(raf);
  try { S.quality ??= (await picked).level; if (!S.quality) return fail('This needs a browser with WebGL 2. Try the latest Chrome, Safari, Firefox or Edge.'); showQuality(); await build(keep); }
  catch (e) { return fail('The flight could not be loaded. Check your connection and try again.', e); } finally { busy = false; }
  audio.setPlace(S.city, S.time); viewLabel(); last = performance.now(); screen_('fly'); window.__ready = true; if (!held) raf = requestAnimationFrame(frame); hints();
}

// --- the loop
function tick(dt) {
  const { engine, sky, world, machine, flight, cams } = G, inp = input.poll(dt);
  flight.step(dt, inp); machine.setPose(flight.state); machine.update(dt); cams.update(dt, inp); sky.update?.(dt, engine.camera); world.update(engine.camera, dt, flight.state); engine.render(dt);
  const s = flight.state; if (s.fade !== faded) $('fade').style.opacity = faded = s.fade; const g = world.heightAt(s.pos.x, s.pos.z), agl = s.pos.y - Math.max(0, g); audio.update(s, dt, { view: S.view, agl, overWater: world.isWater?.(s.pos.x, s.pos.z) ?? g <= 0 });
  if (document.body.classList.contains('gauge')) { $('gAlt').textContent = `${Math.round(agl)} m up`; $('gSpd').textContent = `${Math.round(s.airspeed * 3.6)} km/h`; }
}
function frame(t) { if (S.screen !== 'fly') return; const dt = Math.min(.1, Math.max(.001, (t - last) / 1000)); last = t; if (!$('settings').open) { try { tick(dt); } catch (e) { return fail('Something broke in mid-air. Reload to fly again.', e); } } raf = requestAnimationFrame(frame); }
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else { audio.resume(); last = performance.now(); } });
addEventListener('resize', () => G?.engine.resize());
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The graphics chip ran out of room. Reload and pick a lighter picture quality.'); });

// --- in the air
const viewLabel = () => { $('btnView').textContent = S.view === 'gopro' ? 'Chase view' : 'GoPro view'; };
input.on.view = $('btnView').onclick = () => { S.view = S.view === 'gopro' ? 'chase' : 'gopro'; G?.cams.setView(S.view); viewLabel(); canvas.focus({ preventScroll: true }); };
input.on.time = () => setTime(TIMES[(TIMES.findIndex(([k]) => k === S.time) + 1) % TIMES.length][0]);
input.on.reset = () => G?.flight.reset(G.world.spawn); input.on.clean = () => document.body.classList.toggle('clean');
input.on.menu = $('btnMenu').onclick = () => { $('settings').showModal(); };
$('settings').addEventListener('close', () => { last = performance.now(); canvas.focus({ preventScroll: true }); });
$('toMenu').onclick = () => { $('settings').close(); screen_('menu'); };
$('fly').onclick = () => fly(false);
$('optAssist').onchange = (e) => G?.flight.setAssist?.(e.target.checked); $('optInvert').onchange = (e) => { input.opt.invert = e.target.checked; }; $('optSound').onchange = (e) => audio.setOn(e.target.checked); $('optGauge').onchange = (e) => document.body.classList.toggle('gauge', e.target.checked);
$('optTilt').onchange = async (e) => { if (!await input.setTilt(e.target.checked)) e.target.checked = false; };
let hinted = false; function hints() { if (hinted) return; hinted = true; const el = $('hint'), t = document.body.classList.contains('touch'), L = t ? ['Lean with the ring', 'Hold Flap to climb', 'Drag the sky to look around'] : ['Lean left and right with A and D', 'Hold Space to beat the wings and climb', 'Drag to look around. C changes view']; let i = 0; const next = () => { if (i >= L.length) return el.classList.remove('on'); el.textContent = L[i++]; el.classList.add('on'); setTimeout(() => { el.classList.remove('on'); setTimeout(next, 900); }, 4600); }; setTimeout(next, 1500); }

// --- start
const picked = chooseQuality(P.get('quality') ?? store.get('quality', null)); picked.then((q) => { S.quality ??= q.level; showQuality(); });
pickCity(S.city); setTime(S.time); screen_('menu');
// checks: hold the loop, step it by hand
window.__leo = { S, get G() { return G; }, tick: (dt = 1 / 60, n = 1) => { for (let i = 0; i < n; i++) tick(dt); }, hold(v = true) { held = v; if (v) cancelAnimationFrame(raf); }, fly, setTime, THREE, input };
if (P.has('fly')) { if (P.has('hold')) held = true; fly(false); }
