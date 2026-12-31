// Can Monte Ceceri reach the dome? Straight glide, a careful pilot who circles in lift, and a pilot who beats the wings.
import { createFlight } from '../../src/flight/flight.js'; import { createWind, FLORENCE } from '../../src/flight/wind.js'; import { loadLand } from './land.mjs'; import { course, steer, orbit } from './autopilot.mjs';
const L = loadLand(), dome = [77, -2], src = FLORENCE.thermals.slice(2, 7); export const START = { x: 3850, z: -3150 };
export function journey(how, { sun = [0.3, 0.75, 0.55], log = false } = {}) {
  const wind = createWind({ heightAt: L.heightAt, city: 'florence', sun }), f = createFlight({ heightAt: L.heightAt, windField: wind, cloth: false }), s = f.state; f.relaunch.on = false;
  f.reset({ x: START.x, z: START.z, y: L.heightAt(START.x, START.z) + 14, heading: Math.atan2(dome[0] - START.x, -(dome[1] - START.z)), speed: 12 }); let t = 0, vz = 0, circ = 0, flapT = 0, top = 0, k = 0;
  for (; t < 1800; t += 1 / 30) {
    const d = Math.hypot(s.com.x - dome[0], s.com.z - dome[1]); if (d < 150 || s.agl < 6) break; top = Math.max(top, s.com.y);
    const h = course(s, ...dome), air = s.vario + 1.4 * 1; vz += (air - vz) * (1 - Math.exp(-1 / 30 / 2.5)); let i = { roll: steer(s, h) };
    if (how === 'careful') { // from one source of warm air to the next (quarries, fields, roofs), circling in each until the next leg is safe
      const q = src[k] && wind.core(src[k], s.com.y), next = src[k + 1], cx = q ? q.x : dome[0], cz = q ? q.z : dome[1]; if (q) { const D = Math.hypot(cx - s.com.x, cz - s.com.z), dn = next ? Math.hypot(next.x - s.com.x, next.z - s.com.z) : d, rate = s.vario;
        if (s.com.y - L.heightAt(next ? next.x : 0, next ? next.z : 0) - 70 > dn / 5.5 || d < 900) { k++; }
        else { i = D > 140 ? { roll: steer(s, course(s, cx, cz)) } : orbit(s, cx, cz, 42); if (D <= 140) circ += 1 / 30; } } }
    if (how === 'flap') { const need = s.com.y - 120 < d / 9.5 ? 1 : 0; i.flap = need; flapT += need / 30; }
    f.step(1 / 30, i); if (log && Math.round(t * 30) % 900 === 0) console.log(t.toFixed(0), 'd', d.toFixed(0), 'y', s.com.y.toFixed(0), 'agl', s.agl.toFixed(0), 'vz', vz.toFixed(1));
  }
  const d = Math.hypot(s.com.x - dome[0], s.com.z - dome[1]); return { how, reached: d < 160, seconds: Math.round(t), left: Math.round(d), height: Math.round(s.agl), top: Math.round(top), circledSeconds: Math.round(circ), flapSeconds: Math.round(flapT) };
}
if (process.argv[1].endsWith('journey.mjs')) for (const h of ['straight', 'careful', 'flap']) console.log(journey(h, { log: process.argv[2] === '-v' }));
