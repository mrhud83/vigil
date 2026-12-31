// Camera moves for film shots. Everything is a pure function of time, so a shot renders the same every time and at any step.
import * as THREE from 'three';

// natural cubic spline through rows [t, a, b, c...]; returns f(t, column 1..n). Holds the end values outside the range.
export function spline(rows) {
  const n = rows.length, x = rows.map((r) => r[0]), M = [];
  for (let i = 1; i < n; i++) if (!(x[i] > x[i - 1])) throw new Error('camera keys must be in rising time order');
  if (n === 1) return (t, c) => rows[0][c];
  const h = (i) => x[i + 1] - x[i];
  for (let c = 1; c < rows[0].length; c++) {
    const y = rows.map((r) => r[c]), m = new Float64Array(n), u = new Float64Array(n), s = (i) => (y[i + 1] - y[i]) / h(i);
    for (let i = 1; i < n - 1; i++) { const a = h(i - 1), b = 2 * (h(i - 1) + h(i)), w = b - a * (u[i - 1] || 0); u[i] = h(i) / w; m[i] = (6 * (s(i) - s(i - 1)) - a * m[i - 1]) / w; }
    for (let i = n - 2; i > 0; i--) m[i] -= u[i] * m[i + 1];
    M[c] = m;
  }
  return (t, c) => {
    t = Math.min(x[n - 1], Math.max(x[0], t)); let i = 0; while (i < n - 2 && t > x[i + 1]) i++;
    const H = h(i), a = (x[i + 1] - t) / H, b = (t - x[i]) / H;
    return a * rows[i][c] + b * rows[i + 1][c] + ((a * a * a - a) * M[c][i] + (b * b * b - b) * M[c][i + 1]) * H * H / 6;
  };
}

const hash = (a, n) => { const v = Math.sin(a * 127.1 + n * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const noise = (q, n) => { const a = Math.floor(q), b = q - a, e = b * b * b * (b * (b * 6 - 15) + 10); return hash(a, n) + (hash(a + 1, n) - hash(a, n)) * e; };
// an operator's hands: slow drift, a breathing sway, and a small tremor (radians for a 35 mm lens; longer lenses show more by themselves)
export const hand = (t, n) => 0.0042 * noise(t * 0.45, n) + 0.0016 * noise(t * 1.7, n + 7) + 0.00035 * noise(t * 8.5, n + 13);

// a 36 mm sensor along the longer side, so turning the camera upright turns the sensor with it
export const vfov = (focal, aspect, long = 36) => 2 * Math.atan(long / Math.max(aspect, 1) / 2 / focal) * 180 / Math.PI;

/* A shot:
   { take, from, seconds, place, time, mount: 'world' | 'craft' | 'follow', keys, tall?, aim?, hand, fstop, ev, lens, hero, subs, shutter }
   keys rows: [t, x, y, z, focalMm, rollDeg, screenX, screenY, aimX, aimY, aimZ]
     world   x y z in the city's metres
     craft   x y z fixed to the machine, so the camera banks with it (a clamp on a spar)
     follow  x y z behind the machine's smoothed heading, level with the horizon (a camera plane)
     screenX/Y slide the subject off centre, as a share of half the frame
     aimX/Y/Z  only when aim is 'world': the point looked at. Otherwise aim is the machine plus the offset shot.aim [x, y, z]
   focus: 'craft' (default), or metres, or [[t, metres], ...] for a pull */
export function createMove(shot, { tall = false } = {}) {
  const s = { mount: 'follow', aim: [0, 0.4, 0], hand: 1, focus: 'craft', ...shot, ...(tall ? shot.tall : {}) }, f = spline(s.keys);
  const focus = Array.isArray(s.focus) ? spline(s.focus) : null, p = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  // craft: { pos, quat, heading } at this moment; heading is the smoothed yaw in radians
  return function pose(camera, t, craft) {
    p.set(f(t, 1), f(t, 2), f(t, 3));
    if (s.mount === 'craft') p.applyQuaternion(craft.quat).add(craft.pos);
    else if (s.mount === 'follow') p.applyAxisAngle(up, craft.heading).add(craft.pos);
    if (s.aim === 'world') a.set(f(t, 8), f(t, 9), f(t, 10));
    else if (s.mount === 'craft') a.set(...s.aim).applyQuaternion(craft.quat).add(craft.pos);
    else a.set(...s.aim).applyAxisAngle(up, craft.heading).add(craft.pos);
    camera.position.copy(p); camera.up.copy(s.mount === 'craft' ? up.clone().applyQuaternion(craft.quat) : up); camera.lookAt(a); camera.up.copy(up);
    const mm = f(t, 4); camera.fov = vfov(mm, camera.aspect);
    const v = Math.tan(camera.fov * Math.PI / 360), k = s.hand;
    camera.rotateY(Math.atan((f(t, 6) || 0) * v * camera.aspect) + k * hand(t, 1)); camera.rotateX(-Math.atan((f(t, 7) || 0) * v) + k * hand(t, 2)); camera.rotateZ((f(t, 5) || 0) * Math.PI / 180 + 0.5 * k * hand(t, 3));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    return { focalMm: mm, focusM: focus ? focus(t, 1) : typeof s.focus === 'number' ? s.focus : Math.max(0.3, q.copy(camera.quaternion).invert() && craft.pos.clone().sub(p).applyQuaternion(q).z * -1) };
  };
}
