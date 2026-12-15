// world/lib.js — helpers handed to the zone's build(b, lib).
import { GROUP, FLAG, rng, V } from './kit.js';
import { MAT, MATS, H, SUN_DIR } from './defs.js';

// value noise (2D / 3D), fbm
const h3 = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(ix, iy, iz), h3(ix + 1, iy, iz), fx), L(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), fx), fy),
    L(L(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), fx), L(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), fx), fy), fz);
}
export function fbm(x, y, z, oct = 4) { let v = 0, a = 0.5, t = 0; for (let i = 0; i < oct; i++) { v += a * noise3(x, y, z); t += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; } return v / t; }

// set the builder's frame to origin c with axes ax, ay, az (given in the CURRENT frame); call inside push()/pop()
export function frame(b, c, ax, ay, az) {
  const o = b.xf([0, 0, 0]), d = (v) => V.sub(b.xf(v), o), X = d(ax), Y = d(ay), Z = d(az), t = b.xf(c);
  b.m = [X[0], X[1], X[2], Y[0], Y[1], Y[2], Z[0], Z[1], Z[2], t[0], t[1], t[2]];
}
// a straight member from p0 to p1 with a w (sideways) by h (across) rectangular section; up hints the section's orientation
export function beam(b, p0, p1, w, h, up = [0, 1, 0]) {
  const d = V.sub(p1, p0), L = V.len(d), az = V.norm(d); let ax = V.cross(up, az); if (V.len(ax) < 1e-4) ax = V.cross([1, 0, 0], az); ax = V.norm(ax); const ay = V.cross(az, ax);
  b.push(); frame(b, p0, ax, ay, az); b.box(-w / 2, -h / 2, 0, w / 2, h / 2, L); b.pop();
}
// a round member (segs sides) from p0 to p1
export function rod(b, p0, p1, r, segs = 8, r2 = r) {
  const d = V.sub(p1, p0), L = V.len(d), ay = V.norm(d); let ax = V.cross(ay, [0, 0, 1]); if (V.len(ax) < 1e-4) ax = V.cross(ay, [1, 0, 0]); ax = V.norm(ax); const az = V.cross(ax, ay);
  b.push(); frame(b, p0, ax, ay, az); b.cyl(0, 0, 0, r, L, { segs, r2 }); b.pop();
}

export async function makeLib() {
  let models = null;
  try { models = await import('./models.js'); } catch (e) { console.warn('scanned models not loaded:', e.message); }   // build time only (Node)
  return { GROUP, FLAG, rng, V, MAT, MATS, H, SUN_DIR, noise3, fbm, frame, beam, rod, models };
}
