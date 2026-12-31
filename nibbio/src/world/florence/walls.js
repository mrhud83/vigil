// The third circuit of walls (1284-1333) with its towers, ten gates and the ditch, draped over the ground.
import * as THREE from 'three';
import { createKit } from './kit.js';

export const RING = [[1005,755],[1040,640],[1105,480],[1180,296],[1197,264],[1205,130],[1140,-110],[1062,-320],[975,-470],[895,-540],[760,-745],[610,-985],[459,-1177],[300,-1150],[60,-1105],[-200,-1035],[-360,-960],[-504,-877],[-690,-795],[-890,-700],[-1110,-610],[-1292,-535],[-1400,-415],[-1470,-290],[-1500,-165],[-1360,-60],[-1235,90],[-1223,146],[-1243,211],[-1274,288],[-1313,437],[-1350,565],[-1289,632],[-1221,712],[-1161,1353],[-1135,1373],[-1030,1390],[-658,1349],[-473,1313],[-355,1263],[-250,1200],[-84,1131],[62,1091],[106,1123],[182,1120],[354,1083],[452,1038],[526,1008],[543,1023],[659,997],[712,957],[735,900]];
export const GATES = { prato: [-1292, -535], faenza: [-504, -877], 'san gallo': [459, -1177], pinti: [935, -505], croce: [1197, 264], 'san niccolo': [713, 957], 'san miniato': [452, 1038], 'san giorgio': [-84, 1131], romana: [-1135, 1373], 'san frediano': [-1274, 288] };
const LOW = { 'san miniato': 0.62, 'san giorgio': 0.55, faenza: 0.8, pinti: 0.72 }, REPLACES = ['7b940aca', '52f40c5e', 'c1766746', '5be91630', '1a6a2a18', '19ecb145', 'b24422c5', '3a4578c4'];
const PANEL = 12, TOWER = 117;                                  // 117 m = 200 braccia

export async function createWalls(ctx) {
  const { heightAt, mats, quality } = ctx, group = new THREE.Group(); group.name = 'florence-walls'; const H = heightAt ?? (() => 50), kit = createKit({ ...ctx, group });
  const curtain = [], towers = [], gates = [], colliders = [], ditch = [], up = new THREE.Vector3(0, 1, 0), at = (x, z) => { const y = H(x, z); return Number.isFinite(y) ? y : 48; };
  const mtx = (x, y, z, ry, sx = 1, sy = 1, shear = 0) => { const c = Math.cos(ry), s = Math.sin(ry); return new THREE.Matrix4().set(c * sx, 0, s, x, shear * sx, sy, 0, y, -s * sx, 0, c, z, 0, 0, 0, 1); };
  // the two places where the river goes through are left open: between San Niccolo's bank and the Zecca, and at Santa Rosa
  const open = (i) => i === RING.length - 1 || i === 25, GP = Object.entries(GATES);
  let run = 40;
  for (let i = 0; i < RING.length; i++) {
    if (open(i)) continue; const a = RING[i], b = RING[(i + 1) % RING.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    // the ring runs with the town on its left when seen from above with north up: outside is (-dz, dx) turned to face away from the middle
    let nx = -dz, nz = dx; const cx = (a[0] + b[0]) / 2 + 80, cz = (a[1] + b[1]) / 2 - 60; if (nx * cx + nz * cz < 0) { nx = -nx; nz = -nz; } const ry = Math.atan2(nx, nz), n = Math.max(1, Math.round(L / PANEL)), w = L / n;
    const rx = Math.cos(ry), sgn = rx * dx - Math.sin(ry) * dz > 0 ? 1 : -1;      // does the part's own x run along a -> b
    for (let j = 0; j < n; j++) {
      const s = (j + 0.5) * w, x = a[0] + dx * s, z = a[1] + dz * s; if (GP.some(([, g]) => Math.hypot(g[0] - x, g[1] - z) < 9)) continue;
      const y0 = at(x - dx * w / 2, z - dz * w / 2), y1 = at(x + dx * w / 2, z + dz * w / 2), sh = (y1 - y0) / w * sgn;
      curtain.push({ m: mtx(x, (y0 + y1) / 2, z, ry, w / PANEL * 1.012, 1, sh) }); colliders.push({ a: [x - dx * w / 2, z - dz * w / 2], b: [x + dx * w / 2, z + dz * w / 2], r: 1.1, y0: Math.min(y0, y1) - 3, y1: Math.max(y0, y1) + 11.7 });
      if (s + a[1] < 1e9 && (a[1] + b[1]) / 2 < 200) ditch.push([x + nx * 15, z + nz * 15, nx, nz, i]);
      run += w; if (run > TOWER && !GP.some(([, g]) => Math.hypot(g[0] - x, g[1] - z) < 48)) { run = 0; towers.push({ m: mtx(x, at(x, z), z, ry) }); colliders.push({ a: [x, z], b: [x, z], r: 4.4, y0: at(x, z) - 3, y1: at(x, z) + 25 }); }
    }
  }
  for (const [name, g] of GP) {
    let best = null; for (let i = 0; i < RING.length; i++) { const a = RING[i], b = RING[(i + 1) % RING.length]; if (open(i)) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(1, Math.max(0, ((g[0] - a[0]) * (b[0] - a[0]) + (g[1] - a[1]) * (b[1] - a[1])) / (L * L))), d = Math.hypot(a[0] + (b[0] - a[0]) * t - g[0], a[1] + (b[1] - a[1]) * t - g[1]); if (!best || d < best.d) best = { d, i }; }
    // at a corner of the ring the gate faces along the mean of its two sides
    const out = [0, 0]; for (const i of [best.i, (best.i + RING.length - 1) % RING.length, (best.i + 1) % RING.length]) { const a = RING[i], b = RING[(i + 1) % RING.length]; if (Math.min(Math.hypot(a[0] - g[0], a[1] - g[1]), Math.hypot(b[0] - g[0], b[1] - g[1])) > 12 && i !== best.i) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; if (nx * ((a[0] + b[0]) / 2 + 80) + nz * ((a[1] + b[1]) / 2 - 60) < 0) { nx = -nx; nz = -nz; } out[0] += nx; out[1] += nz; }
    const ry = Math.atan2(out[0], out[1]); gates.push({ m: mtx(g[0], at(g[0], g[1]), g[1], ry, 1, LOW[name] ?? 1) }); colliders.push({ a: g, b: g, r: 7, y0: at(...g) - 3, y1: at(...g) + 37 * (LOW[name] ?? 1) });
  }
  kit.add('curtain', curtain, { near: 260, far: Infinity }); kit.add('wtower', towers, { near: 260, far: Infinity }); kit.add('wgate', gates, { near: 420, far: Infinity });
  // the ditch on the north side, fed from the Mugnone and the Arno: banks of earth with still water between
  const strip = (pick, mat) => {
    const p = [], n = [], u = [], c = [], ix = []; let prev = null, len = 0;
    for (const d of ditch) { const [x, z, nx, nz] = d, row = pick(at(x, z)), k = p.length / 3, joined = prev && Math.hypot(prev[0] - x, prev[1] - z) < 26; if (joined) len += Math.hypot(prev[0] - x, prev[1] - z);
      for (const [o, y] of row) { p.push(x + nx * o, y, z + nz * o); n.push(0, 1, 0); u.push(len, o); c.push(0.5, 0.5, 0.5, 1); }
      if (joined) for (let q = 0; q < row.length - 1; q++) { const a = k - row.length + q; ix.push(a, a + 1, k + q, k + q, a + 1, k + q + 1); } prev = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix);
    { const e = (t) => [p[ix[t] * 3], p[ix[t] * 3 + 1], p[ix[t] * 3 + 2]]; const A = new THREE.Vector3(...e(0)), B = new THREE.Vector3(...e(1)), C = new THREE.Vector3(...e(2)); if (B.sub(A).cross(C.sub(A)).y < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m); return m;
  };
  if (ditch.length) {
    strip((h) => [[-9.5, h - .2], [-6.8, h + 1.2], [-5.6, h + 1.15], [-4.2, h + .2]], mats.get('grass')); strip((h) => [[4.2, h + .2], [5.6, h + 1.25], [7.4, h + 1.3], [11, h - .2]], mats.get('grass'));
    const w = ctx.engine?.litShader ? ctx.engine.litShader({ name: 'ditch', vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);\n#include <logdepthbuf_vertex>\n}', fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\n#include <nib_pars>\nvarying vec3 vW; void main(){\n#include <logdepthbuf_fragment>\nvec2 p = vW.xz; float w = nibVN(p * 0.35) * 0.6 + nibVN(p * 1.3) * 0.4; vec3 N = normalize(vec3((nibVN(p * 0.8 + 3.0) - 0.5) * 0.02, 1.0, (nibVN(p * 0.8 + 9.0) - 0.5) * 0.02)); gl_FragColor = litWater(vW, N, 0.07 + 0.25 * smoothstep(0.55, 0.75, w), mix(vec3(0.030, 0.034, 0.016), vec3(0.055, 0.075, 0.022), smoothstep(0.5, 0.72, w)), cameraPosition, vec3(0.0), 0.0); }' }) : mats.get('limestone_wet'); if (w) strip((h) => [[-5, h + .55], [5, h + .55]], w);
  }
  const ids = Object.values(ctx.buildingIds ?? {}); void ids; void REPLACES;
  return { group, colliders, replaces: [], replacesPrefix: REPLACES, update(dt, camera) { kit.update(camera); }, settled: kit.settled, counts: { curtain: curtain.length, towers: towers.length, gates: gates.length } };
}
