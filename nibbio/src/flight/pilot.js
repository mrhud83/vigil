// The pilot: turns shaped input into weight shift, rope twist and tail, with an optional stability assist
// that only uses those same controls, plus terrain and building avoidance. Assist off = raw stick to cradle.
const { sin, cos, abs, min, max, exp, tan } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export function createPilot({ T, trim, state, env, M, heightAt, hit }) {
  const opts = { stability: 1, avoid: 1, maxBank: 0.84, floor: 16 };   // stability 0 raw .. 1 full assist
  const c = { lat: 0, fore: 0, twist: 0, tailP: 0, tailY: 0, flap: 0, hard: 0, lift: 0, fatigue: 1 };
  const s = { roll: 0, pitch: 0, yaw: 0, bankT: 0, pitchT: 0, iP: 0, iR: 0, stam: 1, danger: 0, side: 0, up: 0 };
  function reset() { Object.assign(s, { roll: 0, pitch: 0, yaw: 0, bankT: 0, pitchT: trim.theta, iP: 0, iR: 0, danger: 0, side: 0, up: 0, stam: 1 }); Object.assign(c, { lat: 0, fore: 0, twist: 0, tailP: 0, tailY: 0, flap: 0, hard: 0, lift: 0, fatigue: 1 }); }

  // look ahead along the flight path for ground and buildings
  const p = { x: 0, y: 0, z: 0 }, solid = (q, r) => heightAt(q.x, q.z) > q.y - 2 || !!(hit && hit(q, r));
  function look(dt) {
    if (!opts.avoid) { const k = min(1, dt * 3); s.danger -= s.danger * k; s.up -= s.up * k; s.side -= s.side * k; return; }
    const v = state.vel, q = state.com, vh = Math.hypot(v.x, v.z) || 1, dx = v.x / vh, dz = v.z / vh; let need = 0, L = 0, Rr = 0, wall = 0;
    for (const t of [0.0, 0.8, 1.7, 2.8, 4.2]) {
      const x = q.x + v.x * t, z = q.z + v.z * t, y = q.y + min(v.y, 0.5) * min(t, 2.5), g = heightAt(x, z), w = 1 - t * 0.13; need = max(need, w * ss(opts.floor, opts.floor * 0.25, y - g));
      if (t > 0) { p.x = x; p.y = y; p.z = z;
        if (solid(p, 6)) { wall = max(wall, w); for (const k of [0.45, 0.9]) { const d = vh * t, cs = cos(k), sn = sin(k); p.x = q.x + (dx * cs - dz * sn) * d; p.z = q.z + (dz * cs + dx * sn) * d; if (solid(p, 6)) Rr += w; p.x = q.x + (dx * cs + dz * sn) * d; p.z = q.z + (dz * cs - dx * sn) * d; if (solid(p, 6)) L += w; } } }
    }
    // lean away from rising ground
    const e = 25, hr = heightAt(q.x - dz * e + dx * 20, q.z + dx * e + dz * 20), hl = heightAt(q.x + dz * e + dx * 20, q.z - dx * e + dz * 20); let side = clamp((hl - hr) / 25, -1, 1) * ss(45, 12, state.agl) * need;
    if (wall) side += wall * (abs(L - Rr) < 0.05 ? (s.side ? Math.sign(s.side) : (state.bank >= 0 ? 1 : -1)) : Math.sign(L - Rr));
    s.side += (clamp(side, -1, 1) - s.side) * (1 - exp(-dt / 0.35)); s.danger += (max(need, wall) - s.danger) * (1 - exp(-dt / 0.35)); s.up += (max(need, wall * 0.8) - s.up) * (1 - exp(-dt / 0.6));
  }

  function update(dt, i) {
    const k = 1 - exp(-dt / 0.12); s.roll += (clamp(i.roll || 0, -1, 1) - s.roll) * k; s.pitch += (clamp(i.pitch || 0, -1, 1) - s.pitch) * k; s.yaw += (clamp(i.yaw || 0, -1, 1) - s.yaw) * k; look(dt);
    const want = clamp(+(i.flap || 0), 0, 1), hard = want > 0 ? clamp(+(i.hard || 0), 0, 1) : 0; c.flap = want > 0.05 ? 1 : 0;
    // stamina: hard work tires the pilot over ~25 s, steady beating does not
    s.stam = clamp(s.stam + dt * (c.flap ? (hard > 0.5 ? -1 / 25 : 1 / 60) : 1 / 14), 0, 1); c.fatigue = 0.72 + 0.28 * ss(0, 0.35, s.stam); c.hard += ((s.stam < 0.05 ? min(hard, 0.4) : hard) - c.hard) * (1 - exp(-dt / 0.4));
    c.lift = opts.avoid ? 3.2 * s.up * (state.grounded ? 0.3 : 1) : 0;   // helping updraft near ground and walls: a kindness, not physics
    return c;
  }

  // runs at the physics rate
  function inner(h, cmd, om, R, stall) {
    const a = opts.stability, V = max(5, state.airspeed), bank = Math.atan2(-R[3], R[4]), pitch = Math.asin(clamp(-R[5], -1, 1)), rollRate = -om[2], pitchRate = om[0], yawRate = -om[1];
    let l = 0, lat = s.roll, fore = -s.pitch, ty = s.yaw;                       // raw: stick straight to the cradle and ropes
    if (a > 0) {
      const roll = clamp(s.roll + s.side * 1.2 * opts.avoid, -1, 1), qf = clamp((trim.V / V) ** 2, 0.35, 1.6);
      s.bankT += clamp(roll * opts.maxBank - s.bankT, -h * 1.5, h * 1.5); const eb = clamp(s.bankT - bank, -1, 1); s.iR = clamp(s.iR + h * eb * 0.7 * ss(0.3, 0.08, abs(eb)), -0.4, 0.4);
      l = clamp((3.0 * eb - 0.9 * rollRate + s.iR) * qf, -1, 1);
      // pitch: hold an attitude; the stick trades it for speed; slow flight and stall lower the nose by themselves
      const up = clamp(s.pitch + s.danger * 0.9 * opts.avoid * ss(9.5, 11.5, V), -1, 1);
      let tgt = trim.theta + (up > 0 ? up * 0.17 : up * 0.55) + cmd.flap * T.flapPitch * (1 + 0.3 * cmd.hard); tgt -= ss(10.8, 8.2, V) * 0.32 + stall * 0.25; tgt += ss(17, 25, V) * 0.12 * (up > -0.3 ? 1 : 0.2); tgt = clamp(tgt, -0.75, 0.36);
      s.pitchT += clamp(tgt - s.pitchT, -h * 0.6, h * 0.5);
      const ep = clamp(s.pitchT - pitch, -0.6, 0.6); s.iP = clamp(s.iP + h * ep * 1.5 * qf * ss(0.3, 0.08, abs(ep)), -0.7, 0.7);
      const f = clamp(-(2.8 * ep - 1.3 * pitchRate) * qf - s.iP - 0.55 * (1 / max(0.5, cos(bank)) - 1), -1, 1);
      // tail keeps the turn coordinated against adverse yaw
      const rT = 9.81 * tan(clamp(bank, -1.1, 1.1)) / V * cos(bank), y = clamp(s.yaw * 0.7 + 1.6 * (rT - yawRate) + 2.2 * state.beta + 0.45 * l, -1, 1);
      lat = mix(lat, l, a); fore = mix(fore, f, a); ty = mix(ty, y, a);
    }
    cmd.lat = lat; cmd.twist = lat; cmd.fore = fore; cmd.tailP = -fore; cmd.tailY = ty;
  }
  return { update, inner, reset, opts, s, cmd: c };
}
