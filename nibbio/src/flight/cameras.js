// Two cameras. gopro: bolted to the machine, so it moves with the frame, shakes with the wood and levels its horizon only part way.
// chase: a little above and behind, on a spring, looking ahead along the flight, sharing some of the bank, keeping clear of ground and walls.
// Deterministic: motion comes only from flight.state and dt. Works from a live flight or a replayed take.
import { Vector3, Quaternion, Matrix4, Euler } from '../../vendor/three.core.js';
import { RIG } from '../craft/rig.js';
const { sin, cos, min, max, exp, abs, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, k1 = (dt, tau) => 1 - exp(-dt / tau);

export function createCameras({ engine = null, camera = null, machine = null, flight = null, heightAt = null, surfaceAt = null, hit = null, view = 'chase' } = {}) {
  heightAt = surfaceAt || heightAt || flight.heightAt; hit = hit || flight.hit;
  const cam = camera || engine?.camera, S = flight.state, SK = RIG.SOCKETS, up = new Vector3(0, 1, 0);
  const cfg = { gopro: { socket: 'gopro', level: 0.12, yaw: 1.9, pitchUp: 1.0, pitchDown: 0.75, shake: 1 }, chase: { back: 6.8, up: 1.8, ahead: 9, bank: 0.32, lag: 0.38, clear: 2.5, fov: 48 }, blend: 0.9 };
  const g = { pos: new Vector3(), q: new Quaternion(), fov: 82, roll: 0, t: 0 }, c = { pos: new Vector3(), vel: new Vector3(), q: new Quaternion(), dir: new Vector3(0, 0, -1), look: new Vector3(), roll: 0, dist: 1, init: false, fov: 48 };
  let mode = view, mix = 1, from = null; const a = new Vector3(), b = new Vector3(), d = new Vector3(), m = new Matrix4(), e = new Euler(0, 0, 0, 'YXZ'), q1 = new Quaternion(), q2 = new Quaternion();

  function gopro(dt, look) {
    const G = cfg.gopro, s = SK[G.socket] || SK.gopro, V = S.airspeed; g.t += dt; const t = g.t;
    // vibration: rigging hum with speed, wood creak with the load changing, a thump at the end of each stroke, buffet when stalled
    const hum = 0.0007 * clamp((V - 8) / 18, 0, 1.5), cr = 0.0045 * S.creak, bu = 0.006 * S.stall, A = G.shake, n = (f, p) => sin(f * t + p) * 0.6 + sin(f * 1.73 * t + p * 2.1) * 0.4;
    const vx = (hum * n(143, 0) + cr * n(37, 1) + bu * n(52, 2)) * A, vy = (hum * n(167, 3) + cr * n(41, 4) + bu * n(47, 5)) * A;
    a.set(s.position[0], s.position[1], s.position[2]); a.x += vx * 0.6; a.y += vy * 0.8; g.pos.copy(a).applyQuaternion(S.quat).add(S.pos);
    // the mount follows the frame; the picture keeps a little of the true horizon, and that share lags, which gives the wobble
    g.roll += (S.bank * G.level - g.roll) * k1(dt, 0.35);
    const ly = clamp(look?.yaw || 0, -G.yaw, G.yaw), lp = clamp(look?.pitch || 0, -G.pitchDown, G.pitchUp);
    e.set((s.lookPitch || 0) + lp + vy * 1.6, (s.lookYaw || 0) + ly + vx * 1.6, g.roll + vx * 1.2); g.q.copy(S.quat).multiply(q1.setFromEuler(e)); g.fov = s.fov;
  }

  const q3 = new Vector3(), a2 = new Vector3();
  const free = p => !(heightAt && p.y < heightAt(p.x, p.z) + cfg.chase.clear) && !(hit && hit(p, 1.2));
  function chase(dt, look) {
    const C = cfg.chase, V = max(4, S.airspeed); d.copy(S.vel); if (d.lengthSq() < 4) d.set(0, 0, -1).applyQuaternion(S.quat); d.y *= 0.65; d.normalize();
    // blend path direction with where the nose points, so slips and flaps do not swing the picture
    a.set(0, 0, -1).applyQuaternion(S.quat); a.y *= 0.5; d.lerp(a, 0.25).normalize();
    if (!c.init) c.dir.copy(d); c.dir.lerp(d, k1(dt, 0.45)).normalize();
    const ly = look?.yaw || 0, lp = look?.pitch || 0; e.set(0, Math.atan2(-c.dir.x, -c.dir.z) + ly, 0); const pitch = Math.asin(clamp(c.dir.y, -1, 1)) * 0.7 + clamp(-lp, -0.9, 0.9) * -1;
    const back = C.back * (1 + 0.012 * (V - 12)) * c.dist, cp = cos(pitch), sp = sin(pitch); b.set(sin(e.y) * cp, -sp, cos(e.y) * cp).multiplyScalar(back); b.y += C.up * c.dist * (1 + 0.5 * abs(ly) / PI * 0);
    a.copy(S.pos).add(b);                                                    // wanted place
    // move closer when something is in the way, ease out again afterwards
    let ok = 1; for (let i = 6; i >= 1; i--) { q3.copy(S.pos).lerp(a, i / 6); q3.y += (1 - i / 6) * 0.4; if (!free(q3)) ok = min(ok, max(0.45, (i - 1) / 6)); } const want = clamp(ok < 1 ? c.dist * ok : 1, 0.45, 1); c.dist += (want - c.dist) * k1(dt, want < c.dist ? 0.12 : 1.4);
    if (heightAt) { const gh = heightAt(a.x, a.z) + C.clear; if (a.y < gh) a.y = gh; }
    if (!c.init) { c.pos.copy(a); c.vel.copy(S.vel); c.init = true; }
    // critically damped spring in the machine's moving frame, solved exactly so any time step gives the same path
    const w = 1 / C.lag, x = b.copy(c.pos).sub(a), v = a2.copy(c.vel).sub(S.vel), ex = exp(-w * dt), n = v.addScaledVector(x, w);      // x(t) = (x0 + n t) e^-wt
    c.pos.copy(a).addScaledVector(x, ex).addScaledVector(n, dt * ex); c.vel.copy(S.vel).addScaledVector(n, ex).addScaledVector(q3.copy(x).addScaledVector(n, dt), -w * ex);
    if (heightAt) { const gh = heightAt(c.pos.x, c.pos.z) + C.clear * 0.7; if (c.pos.y < gh) { c.pos.y = gh; if (c.vel.y < 0) c.vel.y = 0; } }
    // aim: near the machine, a little ahead of it into the turn
    const lead = C.ahead * clamp(1 - abs(ly) / 1.2, 0, 1); b.copy(S.pos).addScaledVector(d, lead * 0.55); b.y += 0.35; a.set(cos(S.heading), 0, sin(S.heading)); b.addScaledVector(a, sin(S.bank) * 1.6 * clamp(1 - abs(ly), 0, 1)); b.sub(S.pos); if (c.look.lengthSq() === 0) c.look.copy(b); c.look.lerp(b, k1(dt, 0.3)); a.copy(S.pos).add(c.look);
    m.lookAt(c.pos, a, up); c.q.setFromRotationMatrix(m); c.roll += (-S.bank * C.bank * clamp(1 - abs(ly) / 1.5, 0, 1) - c.roll) * k1(dt, 0.4); c.q.multiply(q1.setFromAxisAngle(q3.set(0, 0, 1), c.roll)); c.fov = C.fov + clamp((V - 13) * 0.35, 0, 6);
  }

  // look: { yaw, pitch } in radians (left and up positive), or an input object with .look, or with lookX, lookY (right and down positive). dt may be 0 (re-pose without moving on)
  const lk = { yaw: 0, pitch: 0 };
  function update(dt, look) {
    if (look?.look && typeof look.look === 'object') look = look.look; else if (look && look.lookX !== undefined) { lk.yaw = -look.lookX; lk.pitch = -(look.lookY || 0); look = lk; }
    gopro(dt, mode === 'gopro' ? look : null); chase(dt, mode === 'chase' ? look : null); if (!cam) return; const v = mode === 'gopro' ? g : c;
    if (mix < 1) { mix = min(1, mix + dt / cfg.blend); const s = mix * mix * (3 - 2 * mix); cam.position.copy(from.rel).add(S.pos).lerp(v.pos, s); cam.quaternion.copy(from.q).slerp(v.q, s); setFov(from.fov + (v.fov - from.fov) * s); } else { cam.position.copy(v.pos); cam.quaternion.copy(v.q); setFov(v.fov); }
    cam.updateMatrixWorld?.();
  }
  function setFov(f) { if (!cam.isPerspectiveCamera) return; const asp = cam.aspect || 1.6, w = asp < 1 ? 2 * Math.atan(Math.tan(f * PI / 360) * min(1.5, 1 / asp)) * 180 / PI : f; if (abs(cam.fov - w) > 1e-3) { cam.fov = w; cam.updateProjectionMatrix(); } }     // upright phones see taller
  function setView(v, instant = false) { if (v === mode) return; if (cam) from = { rel: cam.position.clone().sub(S.pos), q: cam.quaternion.clone(), fov: cam.fov }; mode = v; mix = instant || !cam ? 1 : 0; }
  return { update, setView, toggle: () => setView(mode === 'gopro' ? 'chase' : 'gopro'), get view() { return mode; }, config: cfg, reset: () => { c.init = false; c.dist = 1; c.roll = 0; c.look.set(0, 0, 0); mix = 1; }, gopro: g, chase: c };
}
