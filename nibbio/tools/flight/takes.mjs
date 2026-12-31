// Records the film takes: node tools/flight/takes.mjs [name ...]  -> data/florence/takes/<name>.json
// An autopilot gives stick and flap inputs; everything seen comes out of the same physics a visitor flies. No helping updraft, no avoidance.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { createFlight } from '../../src/flight/flight.js'; import { createWind } from '../../src/flight/wind.js'; import { loadLand, ROOT } from './land.mjs'; import { makeRoute, steer, track, course } from './autopilot.mjs';
const L = loadLand(), OUT = `${ROOT}/data/florence/takes`;
// landmarks as upright boxes, for the clearance check only
const idx = `${ROOT}/data/florence/landmarks/index.json`, boxes = fs.existsSync(idx) ? Object.entries(JSON.parse(fs.readFileSync(idx))).map(([n, e]) => ({ n, a: [e.origin[0] + e.box[0][0], e.origin[1] + e.box[0][1], e.origin[2] + e.box[0][2]], b: [e.origin[0] + e.box[1][0], e.origin[1] + e.box[1][1], e.origin[2] + e.box[1][2]] })) : [];
const D2 = Math.PI / 180;
export const TAKES = {
  duomo: { what: 'glide low over the roofs, close past the south side of the dome and the bell tower, then round the west front', wind: { speed: 1.8, from: 235, turbulence: 2.0 }, sun: [-0.86, 0.26, 0.44], seconds: 26,
    from: { x: 185, z: 92, y: 116, heading: 265 * D2, speed: 12 }, lead: 2.5, fly: () => { const r = makeRoute([{ x: 77, z: 79, r: 15 }, { x: -45, z: 70, r: 12, k: 1.1 }, { x: -112, z: 30, r: 15, k: 1.6 }, { x: -118, z: -120, r: 20, k: 1.4 }], { look: 38, climb: false }); return s => r.input(s); } },
  arno: { what: 'down river at gliding height, a steep turn round the Ponte Vecchio, then beating away down stream', wind: { speed: 1.6, from: 255, turbulence: 1.5 }, sun: [-0.86, 0.26, 0.44], seconds: 28,
    from: { x: -142, z: 601, y: 118, heading: 292 * D2, speed: 12.5 }, lead: 2.5, fly: () => { let turned = 0, h0 = null; return (s, t) => { if (t < 4.2) return { roll: steer(s, course(s, -300, 540)) }; if (turned < 9) { turned += Math.abs(s.omega.y) / 60; if (turned > 3 && s.heading < -112 * D2 && s.heading > -150 * D2) turned = 9; return { roll: 0.92, pitch: 0.12 }; } return { roll: steer(s, 292 * D2), flap: t > 15 ? 1 : 0 }; }; } },
  dive: { what: 'from above the dome down over the roofs toward the Signoria, a hard pull-up with the wings bent, then a climbing turn', wind: { speed: 1.6, from: 230, turbulence: 1.4 }, sun: [0.75, 0.5, 0.43], seconds: 24,
    from: { x: 28, z: 20, y: 196, heading: 186 * D2, speed: 12 }, lead: 2, fly: () => (s, t) => { if (t < 3) return { roll: steer(s, 188 * D2) }; if (t < 7.6) return { roll: steer(s, 190 * D2), pitch: -1 }; if (t < 10) return { roll: steer(s, 196 * D2), pitch: 1 }; return { roll: t < 15 ? 0.62 : steer(s, 300 * D2), pitch: 0.15, flap: t > 11 ? 1 : 0 }; } },
  climb: { what: 'slow heavy beating climb over Piazza Santa Croce', wind: { speed: 0.8, from: 70, turbulence: 1.2 }, sun: [0.96, 0.06, -0.2], seconds: 26,
    from: { x: 452, z: 668, y: 80, heading: 356 * D2, speed: 11.5 }, lead: 5, fly: () => (s, t) => ({ roll: steer(s, (t < 9 ? 354 : 325) * D2), flap: 1, hard: 1 }) }
};
export function fly(name, { save = false, log = false } = {}) {
  const T = TAKES[name], wind = createWind({ heightAt: L.heightAt, city: 'florence', sun: T.sun, ...T.wind }), f = createFlight({ heightAt: L.heightAt, windField: wind, cloth: false }), s = f.state, dt = 1 / 60; f.assist.avoid = 0; f.relaunch.on = false;
  f.time = 40; f.reset(T.from); const pilot = T.fly(); let near = [1e9, ''], low = 1e9, gmax = -9, gmin = 9, vmax = 0, bmax = 0, tip = [9, -9], j = 0;
  for (let i = 0; i < T.lead * 60; i++) f.step(dt, pilot(s, i * dt - T.lead)); f.record({ take: name, about: T.what, place: 'florence', wind: T.wind, standIn: L.standIn });
  for (let i = 0; i <= T.seconds * 60; i++) { const t = i * dt;
    for (const b of boxes) { const p = s.pos, c = Math.hypot(Math.max(b.a[0] - p.x, 0, p.x - b.b[0]), Math.max(b.a[1] - p.y, 0, p.y - b.b[1]), Math.max(b.a[2] - p.z, 0, p.z - b.b[2])); if (c < near[0]) near = [c, b.n + ' @' + t.toFixed(1)]; }
    low = Math.min(low, s.agl); gmax = Math.max(gmax, s.gLoad); gmin = Math.min(gmin, s.gLoad); vmax = Math.max(vmax, s.airspeed); bmax = Math.max(bmax, Math.abs(s.bank)); tip = [Math.min(tip[0], s.wing.R.tipBend), Math.max(tip[1], s.wing.R.tipBend)];
    if (log && i % 60 === 0) console.log(t.toFixed(0).padStart(3), 'x', s.pos.x.toFixed(0), 'z', s.pos.z.toFixed(0), 'y', s.pos.y.toFixed(0), 'agl', s.agl.toFixed(0), 'V', s.airspeed.toFixed(1), 'hd', (s.heading / D2).toFixed(0), 'bank', (s.bank / D2).toFixed(0), 'pit', (s.pitch / D2).toFixed(0), 'g', s.gLoad.toFixed(2), 'tip', s.wing.R.tipBend.toFixed(2), 'fl', s.flap.toFixed(1));
    f.step(dt, pilot(s, t)); }
  const take = f.stop(); if (save) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(take)); }
  return { take, report: { name, seconds: +take.duration.toFixed(2), kB: Math.round(JSON.stringify(take).length / 1024), nearestLandmark: near[1] + ' ' + near[0].toFixed(0) + ' m', lowest: +low.toFixed(1), g: [gmin, gmax].map(v => +v.toFixed(2)), vmax: +vmax.toFixed(1), bankMax: +(bmax / D2).toFixed(0), tipBend: tip.map(v => +v.toFixed(3)) } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const a = process.argv.slice(2), v = a.includes('-v'), dry = a.includes('-n'), names = a.filter(x => x[0] !== '-'); for (const n of names.length ? names : Object.keys(TAKES)) console.log(JSON.stringify(fly(n, { save: !dry, log: v }).report)); }
