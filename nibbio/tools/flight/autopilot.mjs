// A test pilot: flies through src/flight with the same inputs a visitor has (roll, pitch, flap, hard), never by moving the machine itself.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const course = (s, x, z) => Math.atan2(x - s.com.x, -(z - s.com.z));                         // compass heading to a point
export const track = s => Math.atan2(s.vel.x, -s.vel.z);
// bank for a turn rate that closes the error in ~2.6 s, held back by the turn already under way
export const steer = (s, h, k = 1) => clamp(k * (0.75 * wrap(h - track(s)) + 0.35 * s.omega.y), -1, 1);
// follow way points { x, z, y, r } (capture radius r); returns the input and moves to the next point when captured
export function makeRoute(points, { look = 45, climb = true } = {}) {
  let i = 0; return { get index() { return i; }, get done() { return i >= points.length; },
    input(s) {
      if (i >= points.length) return {}; let p = points[i], a = points[i - 1] || p.from || { x: s.com.x, z: s.com.z }; const L = Math.hypot(p.x - a.x, p.z - a.z) || 1, ux = (p.x - a.x) / L, uz = (p.z - a.z) / L, al = (s.com.x - a.x) * ux + (s.com.z - a.z) * uz;
      if (Math.hypot(p.x - s.com.x, p.z - s.com.z) < (p.r || 35) || al > L) { i++; return this.input(s); }
      const q = Math.min(L + 30, Math.max(0, al) + look), tx = a.x + ux * q, tz = a.z + uz * q, h = course(s, tx, tz), k = clamp(al / L, 0, 1), y = p.y === undefined ? null : (a.y ?? p.y) + (p.y - (a.y ?? p.y)) * k, e = y === null ? 0 : y - s.com.y;
      const flap = p.flap ?? (climb && e > 1.5 && (this.f = true) || (this.f = this.f && e > -1)); return { roll: steer(s, h, p.k || 1.15), pitch: p.pitch ?? clamp(e * 0.05 - s.vario * 0.05 * (y === null ? 0 : 1), -0.6, 0.5), flap: flap ? 1 : 0, hard: flap && (p.hard || e > 6) ? 1 : 0 };
    } };
}
// circle to the right round (x, z) at radius r
export function orbit(s, x, z, r) { const D = Math.hypot(s.com.x - x, s.com.z - z), out = Math.atan2(s.com.x - x, -(s.com.z - z)), want = out + Math.PI / 2 + Math.atan((D - r) / 30), e = wrap(want - track(s)), b = Math.atan(s.airspeed ** 2 / 9.81 / Math.max(r, 25)); return { roll: clamp((e > -0.8 ? b / 0.84 : 0) + 1.4 * e, -0.8, 0.8), pitch: 0.1 }; }
