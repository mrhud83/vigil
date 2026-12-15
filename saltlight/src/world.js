// Builds the static city from world/layout.js: instanced carved facade pieces with per-frame level of detail,
// merged plain masonry, arches, islets, karst pillars, trees and the sky.
import * as THREE from 'three';
import { BASE, MOBILE, tex, model } from './assets.js';
import { patch, U, SUN } from './lighting.js';
import { makeStoneMaterial, LAYER } from './stone.js';
import { STONES, rng, fbm, vnoise } from '../world/layout.js';

const STATIC = 2; // shadow-caster layer
const cast = m => { m.layers.enable(STATIC); return m; };

// ------------------------------------------------------------------ facades
export class Facades {
  constructor(group, world, json, bin, mat) {
    this.pieces = []; const vb = new Float32Array(bin, 0, json.verts * 3), ib = new Uint16Array(bin, json.verts * 12, json.indices);
    const mY = new THREE.Matrix4(), v = new THREE.Vector3();
    for (const [name, list] of Object.entries(world.inst)) {
      const P = json.pieces[name]; if (!P || !list.length) continue; const n = list.length;
      const mats = new Float32Array(n * 16), inst = new Float32Array(n * 4), cen = new Float32Array(n * 3);
      list.forEach((o, i) => { mY.makeRotationY(o.rot); const out = o.out || 0; mY.setPosition(o.x + Math.sin(o.rot) * out, o.y, o.z + Math.cos(o.rot) * out); mY.toArray(mats, i * 16);
        v.set(P.w / 2, P.h / 2, 0).applyMatrix4(mY); cen[i * 3] = v.x; cen[i * 3 + 1] = v.y; cen[i * 3 + 2] = v.z;
        inst[i * 4] = o.stone; inst[i * 4 + 1] = (o.seed % 997) / 997; inst[i * 4 + 2] = STONES[o.stone].scale; inst[i * 4 + 3] = 1; });
      const lods = P.lods.map(L => { const g = new THREE.BufferGeometry(); const pos = vb.subarray(L.v * 3, (L.v + L.nv) * 3);
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const uv = new Float32Array(L.nv * 2), nor = new Float32Array(L.nv * 3);
        for (let k = 0; k < L.nv; k++) { uv[k * 2] = P.rect[0] + pos[k * 3] / P.w * P.rect[2]; uv[k * 2 + 1] = P.rect[1] + pos[k * 3 + 1] / P.h * P.rect[3]; nor[k * 3 + 2] = 1; }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(ib.subarray(L.i, L.i + L.ni), 1));
        const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aInst', a);
        const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.matrixAutoUpdate = false; cast(m); group.add(m); return m; });
      this.pieces.push({ name, n, mats, inst, cen, lods, rad: Math.hypot(P.w, P.h) / 2 + 0.8 });
    }
    this.d0 = MOBILE ? 14 : 22; this.d1 = MOBILE ? 90 : 150;
  }
  _fill(sel) { // sel(i, piece) -> lod index or -1
    let tris = 0;
    for (const p of this.pieces) { const cnt = [0, 0, 0];
      for (let i = 0; i < p.n; i++) { const l = sel(p, i); if (l < 0) continue; const m = p.lods[l], c = cnt[l]++;
        m.instanceMatrix.array.set(p.mats.subarray(i * 16, i * 16 + 16), c * 16); m.geometry.attributes.aInst.array.set(p.inst.subarray(i * 4, i * 4 + 4), c * 4); }
      for (let l = 0; l < 3; l++) { const m = p.lods[l]; m.count = cnt[l]; if (cnt[l]) { const a = m.instanceMatrix, b = m.geometry.attributes.aInst; a.clearUpdateRanges(); a.addUpdateRange(0, cnt[l] * 16); a.needsUpdate = true; b.clearUpdateRanges(); b.addUpdateRange(0, cnt[l] * 4); b.needsUpdate = true; tris += cnt[l] * m.geometry.index.count / 3; } } }
    this.tris = tris;
  }
  update(cam, frusta, k0 = 1, k1 = 1) { const cx = cam.x, cy = cam.y, cz = cam.z, d0 = this.d0 * this.d0 * k0, d1 = this.d1 * this.d1 * k1, s = this._s || (this._s = new THREE.Sphere());
    this._fill((p, i) => { const x = p.cen[i * 3], y = p.cen[i * 3 + 1], z = p.cen[i * 3 + 2]; s.center.set(x, y, z); s.radius = p.rad;
      let vis = false; for (const f of frusta) if (f.intersectsSphere(s)) { vis = true; break; } if (!vis) return -1;
      const d = (x - cx) * (x - cx) + (y - cy) * (y - cy) * 0.25 + (z - cz) * (z - cz); return d < d0 ? 0 : d < d1 ? 1 : 2; }); }
  setAll(lod) { this._fill(() => lod); }
  setNear(c, r) { const r2 = r * r; this._fill((p, i) => { const dx = p.cen[i * 3] - c.x, dz = p.cen[i * 3 + 2] - c.z, d = dx * dx + dz * dz; return d < r2 ? 0 : d < r2 * 9 ? 1 : -1; }); }
}

// ------------------------------------------------------------------ merged plain masonry
class Merge { constructor() { this.p = []; this.n = []; this.a = []; this.i = []; }
  quad(a, b, c, d, n, inst) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { this.n.push(...n); this.a.push(...inst); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  tri(a, b, c, n, inst) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) { this.n.push(...n); this.a.push(...inst); } this.i.push(k, k + 1, k + 2); }
  box(cx, cy, cz, sx, sy, sz, rot, inst) { const c = Math.cos(rot), s = Math.sin(rot), hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c], Nv = (x, y, z) => [x * c + z * s, y, -x * s + z * c];
    this.quad(P(-hx, -hy, hz), P(hx, -hy, hz), P(hx, hy, hz), P(-hx, hy, hz), Nv(0, 0, 1), inst); this.quad(P(hx, -hy, -hz), P(-hx, -hy, -hz), P(-hx, hy, -hz), P(hx, hy, -hz), Nv(0, 0, -1), inst);
    this.quad(P(hx, -hy, hz), P(hx, -hy, -hz), P(hx, hy, -hz), P(hx, hy, hz), Nv(1, 0, 0), inst); this.quad(P(-hx, -hy, -hz), P(-hx, -hy, hz), P(-hx, hy, hz), P(-hx, hy, -hz), Nv(-1, 0, 0), inst);
    this.quad(P(-hx, hy, hz), P(hx, hy, hz), P(hx, hy, -hz), P(-hx, hy, -hz), [0, 1, 0], inst); }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aInst', new THREE.Float32BufferAttribute(this.a, 4));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return cast(m); } }

function buildMasonry(world, mat) {
  const M = new Merge();
  for (const b of world.boxes) { let inst;
    if (b.mat === 'core') inst = [LAYER.plastered_stone_wall, 0.3, 3.0, 0.55]; else if (b.mat === 'roof') inst = [LAYER.coast_sand_rocks_02, 0.1, 3.0, 1.0];
    else if (b.mat === 'brick') inst = [LAYER.medieval_blocks_05, 0.5, 2.6, 1.0]; else inst = [b.stone, 0.7, STONES[b.stone].scale, 1.0];
    M.box(b.cx, b.cy, b.cz, b.sx, b.sy, b.sz, b.rot, inst); }
  // arches: two faces with the opening cut out, the soffit, and a deck
  for (const a of world.arches) { const inst = [a.stone, 0.2, STONES[a.stone].scale, 1.0], hw = a.w / 2, n = 28, rise = a.top - 1.2 - a.spring;
    const ay = x => a.spring + rise * Math.sqrt(Math.max(0, 1 - (x / hw) * (x / hw)));
    for (const sz of [-1, 1]) { const z = a.z + sz * a.depth / 2;
      for (let i = 0; i < n; i++) { const x0 = -hw + a.w * i / n, x1 = -hw + a.w * (i + 1) / n; const q = [[a.x + x0, ay(x0), z], [a.x + x1, ay(x1), z], [a.x + x1, a.top, z], [a.x + x0, a.top, z]]; if (sz < 0) q.reverse(); M.quad(...q, [0, 0, sz], inst); } }
    for (let i = 0; i < n; i++) { const x0 = -hw + a.w * i / n, x1 = -hw + a.w * (i + 1) / n, y0 = ay(x0), y1 = ay(x1); const nx = (y1 - y0), ny = -(x1 - x0), l = Math.hypot(nx, ny);
      M.quad([a.x + x0, y0, a.z + a.depth / 2], [a.x + x0, y0, a.z - a.depth / 2], [a.x + x1, y1, a.z - a.depth / 2], [a.x + x1, y1, a.z + a.depth / 2], [nx / l, ny / l, 0], inst); } }
  // islets: low mounds that slope away under the water
  for (const s of world.islets) { const rings = 9, seg = 28, inst = [LAYER.brown_mud_leaves_01, (s.seed % 97) / 97, 2.6, 1.0]; const R = s.r * 1.25;
    const P = (ri, si) => { const t = ri / rings, a = si / seg * 6.2832, rr = R * t * (0.86 + 0.28 * vnoise(Math.cos(a) * 2 + s.seed, Math.sin(a) * 2 + s.seed * 0.7)); const x = s.x + Math.cos(a) * rr, z = s.z + Math.sin(a) * rr;
      const y = s.h * (1 - t * t * 1.9) + 0.35 * (fbm(x * 0.35, z * 0.35, 3) - 0.5) * (1 - t) - (t > 0.75 ? (t - 0.75) * 6 : 0); return [x, y, z]; };
    for (let ri = 0; ri < rings; ri++) for (let si = 0; si < seg; si++) { const a = P(ri, si), b = P(ri + 1, si), c = P(ri + 1, si + 1), d = P(ri, si + 1);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let nrm = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; if (ri === 0) nrm = [0, 1, 0]; const l = Math.hypot(...nrm) || 1; nrm = nrm.map(q => q / l);
      M.quad(a, d, c, b, nrm, inst); } }
  return M.mesh(mat);
}

function buildPillars(world, mat) {
  const near = new Merge(), far = new Merge();
  for (const p of world.pillars) { const M = p.far ? far : near, seg = p.far ? 14 : 30, rows = p.far ? 12 : 30; const inst = [p.seed % 2 ? LAYER.cliff_side : LAYER.rock_face_03, (p.seed % 89) / 89, p.far ? 15 : 7.5, p.far ? 0.9 : 0.8];
    const r = rng(p.seed), ph = r() * 9, lean = [(r() - 0.5) * 0.12, (r() - 0.5) * 0.12], taper = 0.25 + r() * 0.3, bulge = 0.1 + r() * 0.25;
    const P = (j, i) => { const t = j / rows, a = i / seg * 6.2832, y = -3 + (p.h + 3) * t;
      let prof = (1 - taper * t) * (1 + bulge * Math.sin(t * 5 + ph)) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) * 0.9 + 0.1 : 1) * (1 + 0.5 * Math.exp(-t * 14));
      const flute = 0.20 * (fbm(Math.cos(a) * 2.2 + p.seed, Math.sin(a) * 2.2 + t * 1.2, 4) - 0.5) * 2 + 0.07 * (vnoise(a * 7 + p.seed, y * 0.05) - 0.5) + 0.10 * (vnoise(a * 1.3 + 4, y * 0.11 + p.seed) - 0.5);
      const rr = p.r * prof * (1 + flute); return [p.x + Math.cos(a) * rr + lean[0] * y, y, p.z + Math.sin(a) * rr + lean[1] * y]; };
    const grid = []; for (let j = 0; j <= rows; j++) { const row = []; for (let i = 0; i < seg; i++) row.push(P(j, i)); grid.push(row); }
    const nrm = (j, i) => { const a = grid[Math.max(0, j - 1)][i], b = grid[Math.min(rows, j + 1)][i], c = grid[j][(i + seg - 1) % seg], d = grid[j][(i + 1) % seg];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
    const base = M.p.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) { M.p.push(...grid[j][i]); M.n.push(...nrm(j, i)); M.a.push(...inst); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = base + j * seg + i, b = base + j * seg + (i + 1) % seg, c = a + seg, d = b + seg; M.i.push(a, c, b, b, c, d); } }
  const mn = near.mesh(mat), mf = far.mesh(mat); mf.layers.disable(STATIC); return [mn, mf];
}

// ------------------------------------------------------------------ trees
export class Trees {
  constructor(group) { this.group = group; this.kinds = {}; }
  async load(world) {
    const byKind = {}; for (const t of world.trees) (byKind[t.kind] || (byKind[t.kind] = [])).push(t);
    await Promise.all(Object.entries(byKind).map(async ([kind, list]) => {
      const [hi, lo] = await Promise.all([model(kind), model(kind + '_lod1')]);
      const n = list.length, mats = new Float32Array(n * 16), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach((t, i) => { e.set(t.tilt, t.rot, t.tilt * 0.6); q.setFromEuler(e); m4.compose(new THREE.Vector3(t.x, t.y, t.z), q, new THREE.Vector3(t.s, t.s * (0.92 + (i % 5) * 0.04), t.s)); m4.toArray(mats, i * 16); });
      const parts = src => { const out = []; src.updateMatrixWorld(true); src.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); for (const k of ['position', 'normal']) { const a = g.getAttribute(k); if (a && !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, 3)); } } g.applyMatrix4(o.matrixWorld); const mat = o.material; const leaf = /lea/.test(mat.name);
          mat.side = THREE.DoubleSide; if (leaf) { mat.alphaTest = 0.42; mat.transparent = false; mat.userData.translucent = 0.9; mat.alphaToCoverage = true; mat.roughness = 0.75; mat.metalness = 0; }
          if (mat.map) mat.map.anisotropy = 4; if (leaf && kind === 'jacaranda_tree') mat.color.setRGB(1.25, 0.62, 1.7);
          patch(mat, { key: 'tree' + (leaf ? 'L' : 'B'), vertexPre: leaf ? LEAF_SWAY : BRANCH_SWAY });
          const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.count = 0; m.matrixAutoUpdate = false; cast(m); this.group.add(m); out.push(m); }); return out; };
      this.kinds[kind] = { list, mats, lod: [parts(hi), parts(lo)] };
    }));
  }
  _fill(sel) { for (const k of Object.values(this.kinds)) { const cnt = [0, 0]; k.list.forEach((t, i) => { const l = sel(t); if (l < 0) return; const c = cnt[l]++; for (const m of k.lod[l]) m.instanceMatrix.array.set(k.mats.subarray(i * 16, i * 16 + 16), c * 16); });
      for (let l = 0; l < 2; l++) for (const m of k.lod[l]) { m.count = cnt[l]; m.instanceMatrix.needsUpdate = true; } } }
  update(cam, k = 1, frusta = null) { const d0 = (MOBILE ? 14 : 24) * k, far = MOBILE ? 200 : 300, sp = this._s || (this._s = new THREE.Sphere());
    this._fill(t => { const d = Math.hypot(t.x - cam.x, t.z - cam.z); if (d > far) return -1;
      if (frusta) { sp.center.set(t.x, t.y + 5 * t.s, t.z); sp.radius = 9 * t.s; let v = false; for (const f of frusta) if (f.intersectsSphere(sp)) { v = true; break; } if (!v) return -1; }
      return d / (t.hero ? 3 : 1) < d0 ? 0 : 1; }); }
  setAll(l) { this._fill(() => l); }
}
const LEAF_SWAY = /* glsl */`
  { float ph = 0.0;
    #ifdef USE_INSTANCING
      ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
    #endif
    float g = 0.6 + 0.4 * sin(slTime * 0.31 + ph);
    transformed.x += (sin(slTime * 0.9 + ph + position.y * 0.7) * 0.035 + sin(slTime * 3.1 + position.x * 5.0 + position.z * 4.0 + ph) * 0.012) * g * max(position.y, 0.0) * 0.5;
    transformed.z += (cos(slTime * 0.7 + ph * 1.3 + position.y * 0.6) * 0.03 + sin(slTime * 2.7 + position.z * 6.0 + ph) * 0.012) * g * max(position.y, 0.0) * 0.5;
    transformed.y += sin(slTime * 2.3 + position.x * 4.0 + position.z * 3.0 + ph) * 0.008 * g; }
`;
const BRANCH_SWAY = /* glsl */`
  { float ph = 0.0;
    #ifdef USE_INSTANCING
      ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
    #endif
    float g = 0.6 + 0.4 * sin(slTime * 0.31 + ph);
    transformed.x += sin(slTime * 0.9 + ph + position.y * 0.7) * 0.035 * g * max(position.y, 0.0) * 0.5;
    transformed.z += cos(slTime * 0.7 + ph * 1.3 + position.y * 0.6) * 0.03 * g * max(position.y, 0.0) * 0.5; }
`;

// ------------------------------------------------------------------ sky
export const SKY_ROT = -1.965;
export function makeSky() {
  const t = tex(MOBILE ? 'sky_s.webp' : 'sky.webp', { srgb: true, repeat: false, aniso: 1 }); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = new THREE.ShaderMaterial({ uniforms: { tSky: { value: t }, uRot: { value: SKY_ROT }, uGain: { value: 1.0 }, uSun: { value: SUN.clone() } }, side: THREE.BackSide, depthWrite: false, depthTest: true,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`uniform sampler2D tSky; uniform float uRot; uniform float uGain; uniform vec3 uSun; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float lon = atan(d.x, -d.z) - uRot; float lat = asin(clamp(d.y, -1.0, 1.0));
        float v = 0.5 - lat / 3.14159265; vec2 uv = vec2(fract(lon / 6.2831853 + 0.5), 1.0 - clamp(v / (1664.0 / 3072.0), 0.0, 1.0));
        vec3 c = texture2D(tSky, uv).rgb;                       // sRGB-decoded by the sampler
        c = c / max(vec3(0.06), 1.0 - 0.93 * c);                // undo the display curve: bright cloud regains its range
        float haze = smoothstep(0.16, -0.02, d.y); c = mix(c, vec3(2.3, 2.5, 2.6), haze * 0.7);
        float sd = max(dot(d, uSun), 0.0); c += vec3(1.0, 0.85, 0.6) * (pow(sd, 900.0) * 60.0 + pow(sd, 24.0) * 0.9);
        gl_FragColor = vec4(c * uGain, 1.0); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; s.matrixAutoUpdate = false; return s;
}

// ------------------------------------------------------------------ assemble
export async function buildWorld(scene, world, arrays, onProgress = () => {}) {
  const sfx = MOBILE ? '_s' : '';
  const [json, bin] = await Promise.all([fetch(BASE + 'world/pieces.json').then(r => r.json()), fetch(BASE + 'world/pieces.bin').then(r => r.arrayBuffer())]);
  const atlasN = tex('world/atlas_n' + sfx + '.webp', { repeat: false, aniso: 8 }), atlasM = tex('world/atlas_m' + sfx + '.webp', { repeat: false, aniso: 4 });
  const facadeMat = makeStoneMaterial(arrays, { facade: true, atlasN, atlasM }), stoneMat = makeStoneMaterial(arrays, {});
  const g = new THREE.Group(); g.name = 'city'; scene.add(g);
  const facades = new Facades(g, world, json, bin, facadeMat); onProgress(0.3);
  g.add(buildMasonry(world, stoneMat)); const [pn, pf] = buildPillars(world, stoneMat); g.add(pn, pf); onProgress(0.5);
  const trees = new Trees(g); await trees.load(world); onProgress(0.9);
  const sky = makeSky(); scene.add(sky);
  return { facades, trees, sky, group: g, facadeMat, stoneMat };
}
