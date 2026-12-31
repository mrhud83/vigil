// Test town for dev-surface.html: simple houses in the attribute layout of docs/SURFACES.md. Seeded, not used by the site.
import * as THREE from 'three';
import { hash3, h01 } from './facade.js';
export class Batch {
  constructor(names) { this.names = names; this.p = []; this.n = []; this.uv = []; this.a = names.map(() => []); this.i = []; this.count = 0; }
  // corners in order, uv per corner, attribute values per corner or for all
  poly(pts, uvs, ...attr) {
    const a = pts[0], b = pts[1], c = pts[pts.length - 1], N = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(), k = this.count;
    pts.forEach((p, j) => { this.p.push(p.x, p.y, p.z); this.n.push(N.x, N.y, N.z); this.uv.push(...uvs[j]); attr.forEach((v, m) => this.a[m].push(...(Array.isArray(v[0]) ? v[j] : v))); });
    for (let j = 1; j < pts.length - 1; j++) this.i.push(k, k + j, k + j + 1); this.count += pts.length; return N;
  }
  build(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    this.names.forEach((n, m) => g.setAttribute(n, new THREE.Float32BufferAttribute(this.a[m], 4))); g.setIndex(this.i); return new THREE.Mesh(g, mat);
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// one house: w along x, d along z, eaves at height H, centre cx cz, turned by ang; kind 'gable' | 'hip'
export function house(roofs, walls, { cx, cz, w, d, H, ang = 0, kind = 'gable', slope = 0.36, seed = 1, style = 1, palette = 0, floors = 3, age = 150, over = 0.75, rkind = 0, ground = 0 }, wallList) {
  const c = Math.cos(ang), s = Math.sin(ang), P = (x, y, z) => V(cx + x * c - z * s, y, cz + x * s + z * c), lo = seed & 255, hi = (seed >> 8) & 255, R = [lo, hi, rkind, age], X = w / 2 + over, Z = d / 2 + over, k = Math.hypot(1, slope), y0 = H - over * slope, planes = [];
  const ridge = y0 + Z * slope, L = Z * k, inset = kind === 'hip' ? Z : 0; planes.walls = wallList;
  for (const f of [1, -1]) {                                    // long sides
    const pts = [P(-X * f, y0, Z * f), P(X * f, y0, Z * f), P((X - inset) * f, ridge, 0), P(-(X - inset) * f, ridge, 0)], uv = [[0, 0], [2 * X, 0], [2 * X - inset, L], [inset, L]];
    const hipD = (u, v, left) => { const t = left ? u : 2 * X - u; return kind === 'hip' ? Math.max(0, (t * L - v * inset) / Math.hypot(L, inset)) : 60; };
    roofs.poly(pts, uv, R, uv.map(([u, v]) => [L - v, hipD(u, v, true), hipD(u, v, false), Math.min(u, 2 * X - u)])); planes.push({ pts, uv, seed, kind: rkind, age: age / 255, hip: kind === 'hip', L, W: 2 * X, inset });
  }
  if (kind === 'hip') for (const f of [1, -1]) {
    const pts = [P(X * f, y0, Z * f), P(X * f, y0, -Z * f), P((X - Z) * f, ridge, 0)], uv = [[0, 0], [2 * Z, 0], [Z, L]], h = Math.hypot(L, Z);
    roofs.poly(pts, uv, R, uv.map(([u, v]) => [60, Math.max(0, (u * L - v * Z) / h), Math.max(0, ((2 * Z - u) * L - v * Z) / h), 60])); planes.push({ pts, uv, seed, kind: rkind, age: age / 255, hip: true, L, W: 2 * Z, inset: Z });
  }
  if (walls) {
    const x = w / 2, z = d / 2, cs = [[-x, z], [x, z], [x, -z], [-x, -z]];
    for (let j = 0; j < 4; j++) { const a = cs[j], b = cs[(j + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), S = [(seed + j * 131) & 255, ((seed + j * 131) >> 8) & 255, style, palette], W = [len, H - ground, floors, 0];
      if (planes.walls) planes.walls.push({ L: len, H: H - ground, floors, seed: (seed + j * 131) & 65535, style, palette, eave: kind === 'hip' || !(j % 2) ? { over, slope } : null, matrix: new THREE.Matrix4().makeBasis(V((b[0] - a[0]) / len * c - (b[1] - a[1]) / len * s, 0, (b[0] - a[0]) / len * s + (b[1] - a[1]) / len * c), V(0, 1, 0), V(-(b[1] - a[1]) / len * c - (b[0] - a[0]) / len * s, 0, -(b[1] - a[1]) / len * s + (b[0] - a[0]) / len * c)).setPosition(P(a[0], ground, a[1])), first: walls.count, count: 4 });
      walls.poly([P(a[0], ground, a[1]), P(b[0], ground, b[1]), P(b[0], H, b[1]), P(a[0], H, a[1])], [[0, 0], [len, 0], [len, H - ground], [0, H - ground]], W, S); 
      if (kind === 'gable' && j % 2) { const top = H + z * slope; walls.poly([P(a[0], H, a[1]), P(b[0], H, b[1]), P(a[0], top, 0)], [[0, H - ground], [len, H - ground], [len / 2, top - ground]], W, S); } }
  }
  return planes;
}
export function town({ n = 14, seed = 7, gap = 4.2 } = {}) {
  const roofs = new Batch(['aRoof', 'aEdge']), walls = new Batch(['aWall', 'aStyle']), planes = [], list = [], wallRows = []; let k = 0;
  for (let j = 0; j < n; j++) { let x = -n * 8; const lane = j % 2 ? gap : 0.0; const z = (j - n / 2) * 13 + (j >> 1) * gap;
    while (x < n * 8) { const h = hash3(seed, j, k), g = hash3(seed, k, 77), w = 7 + h01(h, 0) * 11, d = 11.5 + h01(h, 1) * 1.4, H = 8 + h01(h, 2) * 9, kind = h01(h, 3) < 0.35 ? 'hip' : 'gable', turn = kind === 'gable' && w > 10.5 && h01(g, 0) < 0.25;
      if (h01(g, 1) > 0.05) { const o = { cx: x + w / 2, cz: z, w: turn ? d : w, d: turn ? w : d, H, ang: (h01(g, 2) - 0.5) * 0.05 + (turn ? Math.PI / 2 : 0), kind, slope: 0.30 + h01(g, 3) * 0.12, seed: (h ^ g) & 65535, style: h01(h, 0) > 0.72 ? 2 : 1, palette: (h >>> 9) & 15, floors: Math.max(2, Math.round(H / 3.6)), age: 90 + ((g >>> 5) & 127), over: 0.55 + h01(g, 1) * 0.5 }; list.push(o); planes.push(...house(roofs, walls, o, wallRows)); }
      x += w + (h01(g, 0) < 0.16 ? gap : 0.04); k++; } }
  return { roofs, walls, planes, list, wallRows };
}
