// Film stage: loads a city at film quality and renders any moment of a shot on demand. tools/cine/shoot.mjs drives it.
// By hand: cine.html?shot=dome plays that shot as a rough preview; &t=3.5 holds one moment; &tall for the phone frame.
import * as THREE from 'three';
import SHOTS from './shots.js';
import { createMove } from './path.js';

const P = new URLSearchParams(location.search), canvas = document.getElementById('view'), CITY = { florence: [43.7731, 11.2560], rome: [41.8986, 12.4769], venice: [45.4341, 12.3388] };
const FRAME = { wide: [3840, 2024], tall: [1440, 3072] }, YAW_T = 0.8;     // seconds the camera plane takes to come round with the machine
let set = null, cur = null;

async function build(place, quality) {
  if (set?.place === place) return set;
  if (set) throw new Error('one city per page load');
  const [{ createEngine }, { createSky }, { createWorld }, { createMachine }, rig, { createFlight }] = await Promise.all([import('../render/engine.js'), import('../render/sky.js'), import('../world/world.js'), import('../craft/machine.js'), import('../craft/rig.js'), import('../flight/flight.js')]);
  const [lat, lon] = CITY[place], engine = createEngine({ canvas, quality }), sky = createSky({ lat, lon, engine }); engine.setSky?.(sky);
  const world = createWorld({ engine, sky, city: place, quality, onProgress() {} }), machine = createMachine({ engine, quality });
  await Promise.all([world.ready, machine.ready]); engine.scene.add(world.group, machine.group);
  const flight = createFlight({ rig: rig.RIG ?? rig, heightAt: world.surfaceAt ?? world.heightAt, windField: world.windField, hit: world.hit, sunDir: sky.sunDir });
  return set = { place, engine, sky, world, machine, flight, takes: {} };
}

const e = new THREE.Euler(), yawOf = (q) => e.setFromQuaternion(q, 'YXZ').y;
// heading eased over time, worked out once for the whole take so that any moment can be asked for in any order
function headings(flight, take, t0, t1) {
  const dt = 1 / 60, out = []; let y = null, prev = 0, un = 0;
  for (let t = Math.max(0, t0 - 4); t <= t1 + dt; t += dt) { flight.play(take, t); const r = yawOf(flight.state.quat); if (y === null) { y = un = r; } else { un += Math.atan2(Math.sin(r - prev), Math.cos(r - prev)); y += (un - y) * (1 - Math.exp(-dt / YAW_T)); } prev = r; out.push([t, y]); }
  return (t) => { const i = Math.min(out.length - 2, Math.max(0, (t - out[0][0]) / dt)), k = Math.floor(i), f = i - k; return out[k][1] + (out[k + 1][1] - out[k][1]) * f; };
}

async function open(name, { tall = false, scale = 1, quality = 'cine', flat = true, film = {} } = {}) {
  const shot = SHOTS[name]; if (!shot) throw new Error('no shot called ' + name);
  const S = await build(shot.place, quality), take = S.takes[shot.take] ??= await (await fetch(`data/${shot.place}/takes/${shot.take}.json`)).json();
  const [w, h] = FRAME[tall ? 'tall' : 'wide'].map((v) => Math.round(v * scale / 2) * 2);
  S.engine.setSize(w, h, 1); S.engine.camera.aspect = w / h; S.sky.setTime(shot.time); S.world.setCine?.({ hero: shot.hero ?? [] });
  cur = { name, shot, take, w, h, last: null, heading: headings(S.flight, take, shot.from, shot.from + shot.seconds), move: createMove(shot, { tall }), film: { sensorMm: 36, fstop: shot.fstop ?? 4, exposureEV: shot.ev ?? 0, lens: shot.lens ?? 'spherical', bloom: .35, grain: 0, flat, ...film } };
  await settle(0); return { w, h, seconds: shot.seconds };
}
// put everything where it is at shot time t, then draw it
function draw(t) {
  const { engine, sky, world, machine, flight } = set, T = cur.shot.from + t, dt = cur.last === null ? 0 : Math.max(0, T - cur.last); cur.last = T;
  flight.play(cur.take, T); const s = flight.state; machine.setPose(s); machine.update(dt);
  const lens = cur.move(engine.camera, t, { pos: s.pos, quat: s.quat, heading: cur.heading(T) });
  engine.setFilm({ ...cur.film, ...lens }); sky.update?.(dt, engine.camera); world.update(engine.camera, dt, s); engine.render(dt);
}
// run up to the first frame so the air, cloth and light have a past, and let everything in view finish loading
async function settle(t) { cur.last = null; engineReset(); draw(t); await set.world.settled?.(); cur.last = null; for (let i = 24; i >= 0; i--) draw(t - i / 24); engineReset(); }
const engineReset = () => set.engine.resetHistory?.();
// one finished frame: `subs` moments spread over the open part of the shutter, averaged in light by the engine
async function frame(i, { fps = 24, subs = 16, shutter = 180 } = {}) {
  const open_ = shutter / 360 / fps; set.engine.accumBegin();
  for (let k = 0; k < subs; k++) { draw(i / fps + open_ * (k + .5) / subs); set.engine.accumAdd(); }
  return set.engine.accumRead();
}
async function post(i, opt) { const f = await frame(i, opt); const r = await fetch('/frame', { method: 'POST', body: new Uint8Array(f.data.buffer, f.data.byteOffset, f.data.byteLength) }); if (!r.ok) throw new Error('the recorder did not take frame ' + i); return [f.width, f.height]; }

window.__cine = { SHOTS, open, draw, frame, post, settle, get set() { return set; } };
if (P.has('shot')) {
  const tall = P.has('tall'), name = P.get('shot'), { seconds } = await open(name, { tall, scale: +(P.get('scale') ?? .5), quality: P.get('quality') ?? 'cine', flat: false });
  if (P.has('t')) draw(+P.get('t'));
  else { const t0 = performance.now(); (function loop() { const t = (performance.now() - t0) / 1000 % seconds; if (cur.last !== null && cur.shot.from + t < cur.last) { cur.last = null; engineReset(); } draw(t); requestAnimationFrame(loop); })(); }   // preview only: this clock is never used when recording
}
window.__cineReady = true;
