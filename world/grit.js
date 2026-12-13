// world/grit.js — the last layer of every floor: grit, flakes, chips and shards, hundreds per square metre where they gather.
// Runs after a zone has built, over the flat floor patches that zone registered. Pieces are tiny (1–6 triangles), vertex lit,
// and do not occlude the bake. They gather against walls and things (anywhere the floor stops or a collider stands), lie in
// loose drifts elsewhere, and leave swept, walked-on stretches nearly clean.
import { FLAG, GROUP, rng } from './kit.js';

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, z) => {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v;
};

export function gritZone(b, lib, from, o = {}) {
  const { MAT } = lib, R = rng(o.seed ?? 9173);
  const amount = o.amount ?? 1;                       // overall multiplier
  const floors = b.floors, cols = b.colliders, grids = b.grids, waters = b.waters;
  // spatial hash of every flat floor (all zones built so far: a neighbour's floor is not a wall)
  const CELL = 2, map = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663;
  floors.forEach((f, k) => { if (f.ax) return; for (let i = Math.floor(f.x0 / CELL); i <= Math.floor(f.x1 / CELL); i++) for (let j = Math.floor(f.z0 / CELL); j <= Math.floor(f.z1 / CELL); j++) { const q = key(i, j); let a = map.get(q); if (!a) map.set(q, a = []); a.push(k); } });
  const cmap = new Map();
  cols.forEach((c, k) => { for (let i = Math.floor(c[0] / CELL); i <= Math.floor(c[2] / CELL); i++) for (let j = Math.floor(c[1] / CELL); j <= Math.floor(c[3] / CELL); j++) { const q = key(i, j); let a = cmap.get(q); if (!a) cmap.set(q, a = []); a.push(k); } });
  const onFloor = (x, z, y) => { const a = map.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false; for (const k of a) { const f = floors[k]; if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && Math.abs(f.ya - y) < 0.45) return true; } return false; };
  const topFloor = (x, z, y) => { const a = map.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return true; for (const k of a) { const f = floors[k]; if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && f.ya > y + 0.004 && f.ya < y + 0.45) return false; } return true; };
  const inCol = (x, z, y, pad) => { const a = cmap.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false; for (const k of a) { const c = cols[k]; if (x > c[0] - pad && x < c[2] + pad && z > c[1] - pad && z < c[3] + pad && c[4] < y + 0.3 && c[5] > y + 0.02) return true; } return false; };
  const inGrid = (x, z) => { for (const g of grids) if (x > g.x0 && z > g.z0 && x < g.x0 + g.d * (g.nx - 1) && z < g.z0 + g.d * (g.nz - 1)) return true; return false; };
  const inWater = (x, z, y) => { for (const w of waters) if (x > w.x0 - 0.05 && x < w.x1 + 0.05 && z > w.z0 - 0.05 && z < w.z1 + 0.05 && y < w.y + 0.02) return true; return false; };
  const gv = b.groups[GROUP.OPAQUE].v, nt = gv.length / 36, TC = 0.5, tmap = new Map();
  for (let t = o.triFrom || 0; t < nt; t++) {
    const q = t * 36, ax = gv[q], ay = gv[q + 1], az = gv[q + 2], bx = gv[q + 12], by = gv[q + 13], bz = gv[q + 14], cx = gv[q + 24], cy = gv[q + 25], cz = gv[q + 26];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); if (Math.abs(ny) < 1e-7) continue;
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ny) / Math.hypot(nx, ny, nz) < 0.6) continue;
    const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz); if ((x1 - x0) * (z1 - z0) < 0.01) continue;   // not the small stuff
    for (let i = Math.floor(x0 / TC); i <= Math.floor(x1 / TC); i++) for (let j = Math.floor(z0 / TC); j <= Math.floor(z1 / TC); j++) { const k = key(i, j); let a = tmap.get(k); if (!a) tmap.set(k, a = []); a.push(t); }
  }
  // highest real surface under (x, z) between y - 0.12 and y + 0.2, or null when something taller stands there
  const surface = (x, z, y) => {
    const a = tmap.get(key(Math.floor(x / TC), Math.floor(z / TC))); if (!a) return y; let best = -1e9, blocked = false;
    for (const t of a) {
      const q = t * 36, ax = gv[q], ay = gv[q + 1], az = gv[q + 2], bx = gv[q + 12], by = gv[q + 13], bz = gv[q + 14], cx = gv[q + 24], cy = gv[q + 25], cz = gv[q + 26];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const h = u * ay + v * by + w * cy; if (h > y + 0.2 && h < y + 1.6) blocked = true; else if (h >= y - 0.12 && h > best) best = h;
    }
    return blocked ? null : best > -1e8 ? best : y;
  };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  // 0 in the open .. 1 hard against something
  const near = (x, z, y) => {
    let best = 9;
    for (const d of [0.12, 0.3, 0.6]) { if (d >= best) break; for (const [dx, dz] of DIRS) { const px = x + dx * d, pz = z + dz * d; if (!onFloor(px, pz, y) || inCol(px, pz, y, 0)) { best = d; break; } } }
    return best > 1 ? 0 : best <= 0.12 ? 1 : best <= 0.3 ? 0.62 : 0.3;
  };
  // palettes: [material, tint, weight, gloss]
  const pal = o.palette || [
    [MAT.CONCRETE_ROUGH, [1.55, 1.5, 1.42], 26], [MAT.CONCRETE_ROUGH, [1.0, 0.98, 0.94], 10], [MAT.CONCRETE_SMOOTH, [1.9, 1.84, 1.7], 20],
    [MAT.TRAVERTINE, [1.35, 1.28, 1.15], 14], [MAT.MARBLE_BLACK, [1.3, 1.3, 1.35], 3], [MAT.PLASTER_PEEL, [1.6, 1.52, 1.38], 12],
    [MAT.BRICK, [1.0, 0.8, 0.7], 2.5], [MAT.TILE_GLAZED, [0.35, 1.0, 0.85], 1.6], [MAT.TILE_GLAZED, [1.5, 0.9, 0.25], 1.6], [MAT.TILE_GLAZED, [1.3, 0.2, 0.15], 0.8],
    [MAT.RUST_STEEL, [1, 1, 1], 1.2], [MAT.WOOD, [0.8, 0.7, 0.55], 2],
  ];
  const wsum = pal.reduce((s, p) => s + p[2], 0);
  const pick = () => { let r = R() * wsum; for (const p of pal) { r -= p[2]; if (r <= 0) return p; } return pal[0]; };
  b.push(); b.group(GROUP.OPAQUE).flags(FLAG.NOCAST | FLAG.NOTESS | FLAG.VLIT).uvLocal(false).uvScale(1).tess(1);
  b.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  let pieces = 0, tris = 0;
  const up = (tilt) => { const a = R() * 6.283, t = tilt * R(); const s = Math.sin(t); return [Math.cos(a) * s, Math.cos(t), Math.sin(a) * s]; };
  const piece = (x, y, z, s) => {
    const p = pick(), j = 0.82 + 0.36 * R(); b.mat(p[0]).tint(p[1][0] * j, p[1][1] * j, p[1][2] * j);
    const a0 = R() * 6.283, n = s < 0.012 ? 3 : 3 + Math.floor(R() * 2.2), pts = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - 0.5) * 0.55) * 6.283 / n, r = s * (0.55 + 0.45 * R()); pts.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    const kind = s < 0.012 ? 0 : R() < 0.42 ? 1 : 2;
    if (kind < 2) {           // a flake lying almost flat: top face only
      const nn = up(kind ? 0.45 : 0.7), h = 0.0025 + s * 0.12, P = pts.map(([px, pz]) => [px, y + h + (nn[0] * (px - x) + nn[2] * (pz - z)) * -0.6, pz]);
      for (let i = 1; i < n - 1; i++) { b.tri(P[0], P[i + 1], P[i], [nn, nn, nn]); tris++; }
    } else {                  // a chip with body: a low irregular pyramid
      const ax = x + (R() - 0.5) * s * 0.5, az = z + (R() - 0.5) * s * 0.5, A = [ax, y + s * (0.22 + 0.4 * R()), az];
      for (let i = 0; i < n; i++) {
        const P0 = [pts[i][0], y + 0.001, pts[i][1]], P1 = [pts[(i + 1) % n][0], y + 0.001, pts[(i + 1) % n][1]];
        const ux = P1[0] - P0[0], uz = P1[2] - P0[2], vx = A[0] - P0[0], vy = A[1] - P0[1], vz = A[2] - P0[2];
        let nx = -(uz * vy), ny = uz * vx - ux * vz, nz = ux * vy; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const l = Math.hypot(nx, ny, nz) || 1, N = [nx / l, ny / l, nz / l];
        b.tri(P0, A, P1, [N, N, N]); tris++;
      }
    }
    pieces++;
  };
  for (let k = from; k < floors.length; k++) {
    const f = floors[k]; if (f.ax || f.surf === 'water') continue;
    const w = f.x1 - f.x0, d = f.z1 - f.z0, area = w * d; if (area < 0.5 || Math.min(w, d) < 0.45) continue;
    const y = f.ya, outdoor = f.surf === 'soil' || f.surf === 'gravel';
    const N = Math.round(area * 420 * amount * (outdoor ? 0.35 : 1));
    for (let i = 0; i < N; i++) {
      const x = f.x0 + R() * w, z = f.z0 + R() * d;
      const e = near(x, z, y);
      const drift = vnoise(x * 0.31 + 11, z * 0.31 - 7), swept = vnoise(x * 0.09 - 3, z * 0.09 + 5), patch = vnoise(x * 1.7, z * 1.7);
      // open floor: thin dust of fines, thicker in loose drifts, almost nothing where it has been walked or swept
      let p = 0.05 + 0.3 * Math.max(0, drift - 0.55) * 2.2 * patch;
      p *= swept < 0.42 ? 0.12 : swept < 0.5 ? 0.5 : 1;
      p = Math.max(p, e * e * (0.55 + 0.45 * patch));
      if (R() > p) continue;
      if (!topFloor(x, z, y) || inCol(x, z, y, 0.01) || inGrid(x, z) || inWater(x, z, y)) continue;
      const u = Math.pow(R(), 1.9 - 0.7 * e), s = 0.0035 * Math.exp(u * (2.5 + 0.9 * e));    // 3.5 mm .. ~10 cm, bigger pieces where things pile up
      const sy = surface(x, z, y); if (sy === null) continue;
      piece(x, sy, z, s);
    }
  }
  b.pop();
  return { pieces, tris };
}
