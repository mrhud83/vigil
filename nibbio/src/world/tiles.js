// Terrain and buildings at every distance. Terrain: nested height grids drawn as a quadtree that morphs, never pops. Buildings: near tiles 256 m, middle 512 m,
// far 2048 m, all made from the same records, changed over by a screen-door dither at equal distance so that one level leaves exactly where the next arrives.
import * as THREE from 'three';
import { GROUND_FRAG, groundUniforms } from './materials/ground.js';
import { ROOF_VERT, ROOF_FRAG } from './materials/roof.js';
import { WALL_VERT, WALL_FRAG } from './materials/wall.js';

export const SKY = { tSkyVis: { value: null }, uSkyBox: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const VIS_GLSL = /* glsl */`
uniform sampler2D tSkyVis; uniform vec4 uSkyBox;
// how much sky a point of the town sees: open on the roofs, narrow at the bottom of a lane
float cityVis(vec3 P, vec3 N){ if(uSkyBox.z<1.0) return 1.0; vec2 h=N.xz*(1.0-abs(N.y)), uv=(P.xz+h*2.4-uSkyBox.xy)/uSkyBox.zw; float e=max(abs(uv.x-0.5),abs(uv.y-0.5)); if(e>0.5) return 1.0; vec4 t=texture(tSkyVis,uv); float g=t.b*127.5+35.0, top=t.g*63.75, k=top>1.0?smoothstep(0.0,1.0,(P.y-g)/top):1.0; float v=mix(t.r,1.0,k*(1.0-0.75*max(N.y,0.0)*step(P.y,g+top*0.5))); if(N.y>0.6) v=max(t.r,0.35); return mix(v,1.0,smoothstep(0.46,0.5,e)); }
`;
export const FADE_GLSL = /* glsl */`
uniform vec4 uFade;
void cityFade(vec3 P){ float d=distance(P,cameraPosition), n=NIB_NOISE; if(d<mix(uFade.x,uFade.y,n)||d>=mix(uFade.z,uFade.w,n)) discard; }
`;
const LIT = /outColor=litSurface\(s,cameraPosition\);/;
// adds sky visibility (and the change of detail) to a shader of the surface artist
export function withCity(frag, fade) { if (!LIT.test(frag)) throw new Error('tiles.js: litSurface call not found'); return frag.replace('#include <nib_pars>', '#include <nib_pars>\n' + VIS_GLSL + (fade ? FADE_GLSL : '')).replace('void main(){', 'void main(){' + (fade ? ' cityFade(vP);' : '')).replace(LIT, 's.ao*=cityVis(s.P,s.Ng); outColor=litSurface(s,cameraPosition);'); }
const setFade = (v) => (r, s, c, g, m) => { m.uniforms.uFade.value = v; m.uniformsNeedUpdate = true; };

const GROUND_MORPH = /* glsl */`
in vec2 aLow; uniform vec2 uMorph; out vec3 vP; out vec3 vN;
void main(){ vec4 w=modelMatrix*vec4(position,1.0); float k=smoothstep(uMorph.x,uMorph.y,distance(w.xyz,cameraPosition)); w.y+=aLow.x*k; vP=w.xyz; vN=normalize(normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const Q = 64;
export function createTerrain({ levels, classes, mats, engine, group, detail = 1.6 }) {
  const L = [...levels].sort((a, b) => a.cell - b.cell || a.nx - b.nx);                    // finest first
  for (const l of L) { l.x1 = l.x0 + (l.nx - 1) * l.cell; l.z1 = l.z0 + (l.nz - 1) * l.cell; }
  const inside = (l, x, z) => x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1;
  const read = (l, x, z) => { const u = (x - l.x0) / l.cell, v = (z - l.z0) / l.cell, i = Math.min(l.nx - 2, u | 0), j = Math.min(l.nz - 2, v | 0), f = u - i, g = v - j, q = j * l.nx + i, h = l.h; return (h[q] * (1 - f) + h[q + 1] * f) * (1 - g) + (h[q + l.nx] * (1 - f) + h[q + l.nx + 1] * f) * g; };
  const heightAt = (x, z) => { for (const l of L) if (inside(l, x, z)) return read(l, x, z); return 60; };
  const mat = mats.make({ name: 'city-ground', vertexShader: GROUND_MORPH, fragmentShader: withCity(GROUND_FRAG, false), uniforms: { ...groundUniforms(), ...SKY, uMorph: { value: new THREE.Vector2(1e9, 2e9) } } }); mat.uniforms.uClassOn.value = 1;
  const maps = classes.map((c) => { const t = new THREE.DataTexture(c.data, c.w, c.h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { t, box: new THREE.Vector4(...c.box), c }; });
  const classAt = (x, z) => { for (const { c } of maps) { const i = Math.floor((x - c.box[0]) / c.box[2] * c.w), j = Math.floor((z - c.box[1]) / c.box[3] * c.h); if (i >= 0 && j >= 0 && i < c.w && j < c.h) return c.data[j * c.w + i]; } return 0; };
  const cache = new Map(); let shown = new Set(), stamp = 0; const index = new Map();
  const finer = (l) => L.filter((k) => k !== l && k.cell < l.cell);
  function node(li, i, j, s) {                                                            // s: stride in cells; the node spans Q * s cells
    const key = li + ':' + i + ':' + j + ':' + s, hit = cache.get(key); if (hit) return hit; const l = L[li], n = Q + 1, S = l.cell * s, x0 = l.x0 + i * l.cell, z0 = l.z0 + j * l.cell, sz = Q * S, F = finer(l), N = n * n + 4 * n, P = new Float32Array(N * 3), A = new Float32Array(N * 2), M = new Int8Array(N * 4); let lo = 1e9, hi = -1e9; const H = new Float32Array(n * n), get = (a, b) => l.h[Math.max(0, Math.min(l.nz - 1, b)) * l.nx + Math.max(0, Math.min(l.nx - 1, a))], w = Math.max(1, s >> 1);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const q = b * n + a, x = x0 + a * S, z = z0 + b * S; let y = get(i + a * s, j + b * s); for (const f of F) if (x > f.x0 + 1 && x < f.x1 - 1 && z > f.z0 + 1 && z < f.z1 - 1) { y = Math.min(y, heightAt(x, z)) - 4 - S * 0.12; break; } H[q] = y; P[q * 3] = a * S; P[q * 3 + 1] = y; P[q * 3 + 2] = b * S; const gx = (get(i + a * s + w, j + b * s) - get(i + a * s - w, j + b * s)) / (2 * w * l.cell), gz = (get(i + a * s, j + b * s + w) - get(i + a * s, j + b * s - w)) / (2 * w * l.cell), k = 127 / Math.hypot(gx, 1, gz); M[q * 4] = -gx * k; M[q * 4 + 1] = k; M[q * 4 + 2] = -gz * k; if (y < lo) lo = y; if (y > hi) hi = y; }
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const q = b * n + a, oa = a & 1, ob = b & 1; A[q * 2] = oa && ob ? (H[q - n - 1] + H[q + n + 1]) / 2 - H[q] : oa ? (H[q - 1] + H[q + 1]) / 2 - H[q] : ob ? (H[q - n] + H[q + n]) / 2 - H[q] : 0; }
    let v = n * n; const skirt = S * 0.6 + 2; for (let e = 0; e < 4; e++) for (let a = 0; a < n; a++) { const q = e === 0 ? a : e === 1 ? (n - 1) * n + a : e === 2 ? a * n : a * n + n - 1; P[v * 3] = P[q * 3]; P[v * 3 + 1] = P[q * 3 + 1] - skirt; P[v * 3 + 2] = P[q * 3 + 2]; A[v * 2] = A[q * 2]; M[v * 4] = M[q * 4]; M[v * 4 + 1] = M[q * 4 + 1]; M[v * 4 + 2] = M[q * 4 + 2]; v++; }
    const hole = F.some((f) => x0 < f.x1 && x0 + sz > f.x0 && z0 < f.z1 && z0 + sz > f.z0); let ix = hole ? null : index.get('full');
    if (!ix) { const I = []; for (let b = 0; b < Q; b++) for (let a = 0; a < Q; a++) { const X = x0 + a * S, Z = z0 + b * S; if (hole && F.some((f) => X >= f.x0 && X + S <= f.x1 && Z >= f.z0 && Z + S <= f.z1)) continue; const q = b * n + a; I.push(q, q + n, q + n + 1, q, q + n + 1, q + 1); } for (let e = 0; e < 4; e++) for (let a = 0; a < Q; a++) { const q = e === 0 ? a : e === 1 ? (n - 1) * n + a : e === 2 ? a * n : a * n + n - 1, r = e < 2 ? q + 1 : q + n, k = n * n + e * n + a, t = k + 1; e === 0 || e === 3 ? I.push(q, r, t, q, t, k) : I.push(q, t, r, q, k, t); } ix = new THREE.BufferAttribute(new Uint16Array(I), 1); if (!hole) index.set('full', ix); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M, 4, true)); g.setAttribute('aLow', new THREE.BufferAttribute(A, 2)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(sz / 2, (lo + hi) / 2, sz / 2), Math.hypot(sz * 0.7072, (hi - lo) / 2 + 4)); 
    const m = new THREE.Mesh(g, mat); m.position.set(x0, 0, z0); m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); m.name = 'ground'; const morph = new THREE.Vector2(sz * detail * 1.55, sz * detail * 1.98), map = maps.find(({ c }) => x0 >= c.box[0] - 1 && z0 >= c.box[1] - 1 && x0 + sz <= c.box[0] + c.box[2] + 33 && z0 + sz <= c.box[1] + c.box[3] + 33) || maps[maps.length - 1];
    m.onBeforeRender = () => { const u = mat.uniforms; u.uMorph.value = morph; u.uClass.value = map.t; u.uClassBox.value = map.box; mat.uniformsNeedUpdate = true; }; m.userData = { key, lo, hi, last: 0 }; group.add(m); cache.set(key, m); return m;
  }
  const covered = (l, x0, z0, s) => finer(l).some((f) => x0 >= f.x0 && z0 >= f.z0 && x0 + s <= f.x1 && z0 + s <= f.z1);
  const cam = new THREE.Vector3();
  function visit(li, i, j, s, out) { const l = L[li], S = Q * s * l.cell, x0 = l.x0 + i * l.cell, z0 = l.z0 + j * l.cell; if (covered(l, x0, z0, S)) return; const dx = Math.max(x0 - cam.x, 0, cam.x - x0 - S), dz = Math.max(z0 - cam.z, 0, cam.z - z0 - S), dy = Math.max(0, cam.y - heightAt(Math.max(x0, Math.min(x0 + S, cam.x)), Math.max(z0, Math.min(z0 + S, cam.z)))) * 0.7, d = Math.hypot(dx, dz, dy); if (s > 1 && d < S * detail) { const h = s / 2, o = Q * h; for (const [a, b] of [[0, 0], [o, 0], [0, o], [o, o]]) visit(li, i + a, j + b, h, out); } else out.push(node(li, i, j, s)); }
  // far hills throw their shadow through one coarse sheet that only the sun sees
  { const S = 40, n = 257, P = new Float32Array(n * n * 3), I = new Uint32Array((n - 1) * (n - 1) * 6); for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const x = (a - 128) * S, z = (b - 128) * S, q = b * n + a; P[q * 3] = x; P[q * 3 + 1] = Math.min(heightAt(x, z), heightAt(x + 20, z), heightAt(x, z + 20), heightAt(x - 20, z), heightAt(x, z - 20)) - 5; P[q * 3 + 2] = z; } let k = 0; for (let b = 0; b < n - 1; b++) for (let a = 0; a < n - 1; a++) { const q = b * n + a; I.set([q, q + n, q + n + 1, q, q + n + 1, q + 1], k); k += 6; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = 'hill-shadow'; m.layers.set(engine.SHADOW_LAYER); m.castShadow = true; m.userData.noMirror = true; group.add(m); }
  return {
    heightAt, classAt, material: mat, levels: L,
    update(p) { cam.copy(p); stamp++; const out = []; L.forEach((l, li) => visit(li, 0, 0, (l.nx - 1) / Q, out)); const now = new Set(out); for (const m of shown) if (!now.has(m)) m.visible = false; for (const m of now) { m.visible = true; m.userData.last = stamp; } shown = now; if (cache.size > 900) for (const [k, m] of cache) if (stamp - m.userData.last > 600) { group.remove(m); m.geometry.setIndex(null); m.geometry.dispose(); cache.delete(k); } },
    dispose() { for (const m of cache.values()) m.geometry.dispose(); maps.forEach(({ t }) => t.dispose()); mat.dispose(); },
  };
}

const RANGE = { low: [170, 520], medium: [230, 700], high: [300, 950], ultra: [420, 1400], cine: [900, 3200] };
export function createBuildings({ index, call, mats, engine, group, quality }) {
  const T = index.tile, [R0, R1] = RANGE[quality] || RANGE.high, W0 = quality === 'cine' ? 0.001 : R0 * 0.16, W1 = quality === 'cine' ? 0.001 : R1 * 0.14, U = () => ({ ...SKY, uFade: { value: new THREE.Vector4() } });
  const roof = mats.make({ name: 'city-roof', vertexShader: ROOF_VERT, fragmentShader: withCity(ROOF_FRAG, true), uniforms: U() }), wall = mats.make({ name: 'city-wall', vertexShader: WALL_VERT, fragmentShader: withCity(WALL_FRAG, true), uniforms: U() }), wood = mats.get('wood_dark');
  const units = [new Map(), new Map(), new Map()], SPAN = [1, 2, 8], RANGES = [R0, R1, 1e9]; let hero = null, pending = 0; const have = new Map();
  for (const t of index.tiles) for (let k = 0; k < 3; k++) { const s = SPAN[k], i = Math.floor(t.i / s) * s, j = Math.floor(t.j / s) * s, key = i + ',' + j; let u = units[k].get(key); if (!u) { u = { k, i, j, key, box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], kids: [], state: 0, R: 0, d: 0, meshes: null, fade: new THREE.Vector4(0, 0, 1e9, 1e9), n: 0 }; units[k].set(key, u); } const b = u.box; b[0] = Math.min(b[0], t.i * T); b[2] = Math.min(b[2], t.j * T); b[3] = Math.max(b[3], (t.i + 1) * T); b[5] = Math.max(b[5], (t.j + 1) * T); b[1] = Math.min(b[1], t.y0); b[4] = Math.max(b[4], t.y1); u.n += t.n; }
  for (let k = 0; k < 2; k++) for (const u of units[k].values()) { const s = SPAN[k + 1], p = units[k + 1].get(Math.floor(u.i / s) * s + ',' + Math.floor(u.j / s) * s); u.parent = p; p.kids.push(u); }
  const box = (g, u) => { const b = u.box; g.boundingSphere = new THREE.Sphere(new THREE.Vector3((b[0] + b[3]) / 2 - u.o[0], (b[1] + b[4]) / 2 - u.o[1], (b[2] + b[5]) / 2 - u.o[2]), Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2 + 3); };
  function mesh(u, d, mat, extra) { if (!d.n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); for (const k in extra) g.setAttribute(k, new THREE.BufferAttribute(d[k], 4, extra[k])); g.setIndex(new THREE.BufferAttribute(d.index, 1)); box(g, u); const m = new THREE.Mesh(g, mat); m.position.set(...u.o); m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); engine.addShadowCaster(m); if (mat !== wood) m.onBeforeRender = setFade(u.fade); m.visible = false; group.add(m); return m; }
  async function load(u) { u.state = 1; pending++; try { const r = await call({ cmd: 'build', i: u.i, j: u.j, span: SPAN[u.k], detail: u.k, facades: u.k === 0, planes: u.k === 0 }); if (u.state !== 1) return; u.o = [r.ox, r.oy, r.oz]; u.meshes = [mesh(u, r.roof, roof, { aRoof: false, aEdge: false }), mesh(u, r.wall, wall, { aWall: false, aStyle: false }), mesh(u, r.wood, wood, { color: true })].filter(Boolean); u.tris = (r.roof.index.length + r.wall.index.length + r.wood.index.length) / 3; u.facades = r.facades; u.planes = r.planes; u.wall = u.meshes.find((m) => m.material === wall); u.count = r.count; u.state = 2; } catch (e) { console.error('buildings', u.key, e); u.state = 3; } finally { pending--; } }
  function unload(u) { if (u.meshes) for (const m of u.meshes) { group.remove(m); m.geometry.dispose(); } u.meshes = null; u.facades = u.planes = null; u.state = 0; }
  const far3 = (b, p) => Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[3]), Math.max(b[1] - p.y, 0, p.y - b[4]), Math.max(b[2] - p.z, 0, p.z - b[5]));
  const inHero = (b) => !!hero && hero.some(([x, z, r]) => Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5])) < r);
  const S = {
    units, roof, wall, get pending() { return pending; }, near: units[0], RANGE: [R0, R1],
    setHero(h) { hero = h && h.length ? h : null; },
    update(p, dt, instant) {
      const want = []; for (let k = 0; k < 3; k++) for (const u of units[k].values()) { u.d = far3(u.box, p); u.hero = k < 2 && inHero(u.box); const r = k === 2 ? 1e9 : RANGES[k] * 1.3 + 40; if ((u.d < r || u.hero) && u.state === 0) want.push(u); if (k < 2 && u.state === 2 && !u.hero && u.d > RANGES[k] * 1.9 + 100) unload(u); }
      want.sort((a, b) => (b.k === 2) - (a.k === 2) || (b.k - a.k) * 200 + a.d - b.d); const slots = instant ? 8 : 3; for (const u of want) { if (pending >= slots) break; load(u); }
      for (let k = 2; k >= 1; k--) for (const u of units[k].values()) {                    // inner edge of this level = outer edge of its children
        const R = RANGES[k - 1], w = k === 1 ? W0 : W1; if (u.hero && k === 1) { const ok = u.kids.every((c) => c.state === 2 || c.state === 3); u.R = ok ? 1e8 : 0; } else { let lim = R + w; for (const c of u.kids) if (c.d < lim && c.state !== 2) lim = c.d; const goal = Math.max(0, Math.min(R, lim - w)); u.R = instant || goal < u.R ? goal : Math.min(goal, u.R + R * dt / 0.7); if (k === 2 && u.kids.some((c) => c.hero)) { u.R = u.kids.every((c) => !c.hero || c.state === 2) ? u.R : u.R; } }
        u.fade.x = u.R; u.fade.y = u.R + (u.R > 0 ? w : 0);
      }
      for (let k = 0; k < 3; k++) for (const u of units[k].values()) { if (k < 2) { u.fade.z = u.parent.fade.x; u.fade.w = u.parent.fade.y; } if (!u.meshes) continue; const b = u.box, fx = Math.max(Math.abs(b[0] - p.x), Math.abs(b[3] - p.x)), fy = Math.max(Math.abs(b[1] - p.y), Math.abs(b[4] - p.y)), fz = Math.max(Math.abs(b[2] - p.z), Math.abs(b[5] - p.z)), vis = u.d < u.fade.w && Math.hypot(fx, fy, fz) >= u.fade.x; for (const m of u.meshes) m.visible = vis && (m.material !== wood || u.d < 130 || quality === 'cine'); u.vis = vis; }
    },
    ready: () => { for (const u of units[2].values()) if (u.state < 2) return false; return true; },
    settled: () => { if (pending) return false; for (let k = 0; k < 3; k++) for (const u of units[k].values()) if (u.state === 0 && (k === 2 || u.hero || u.d < RANGES[k] * 1.3 + 40)) return false; return true; },
    reload() { for (const m of units) for (const u of m.values()) if (u.state) { unload(u); } },
    dispose() { S.reload(); roof.dispose(); wall.dispose(); },
  };
  return S;
}

// Real tiles and joinery for the few houses the eye is close to. One house at a time, so that a frame never waits long.
const CLOSE = { low: [0, 0], medium: [0, 26], high: [26, 48], ultra: [42, 80], cine: [90, 170] }, MAX = { medium: 12, high: 24, ultra: 48, cine: 1e4 };
export function createClose({ buildings, mats, engine, group, quality }) {
  const [RT, RW] = CLOSE[quality] || CLOSE.high, live = new Map(); let hero = null, busy = 0; const V = new THREE.Vector3(), M = new THREE.Matrix4();
  const groups = (u) => u.houses || (u.houses = (() => { const H = new Map(), get = (o) => { const k = o.cx.toFixed(1) + ',' + o.cz.toFixed(1); let h = H.get(k); if (!h) H.set(k, h = { k, cx: o.cx, cz: o.cz, f: [], p: [], r: 0, y0: 1e9, y1: 0 }); return h; }; for (const f of u.facades) { const h = get(f); h.f.push(f); h.r = Math.max(h.r, Math.hypot(f.x - h.cx, f.z - h.cz)); h.y0 = Math.min(h.y0, f.y); h.y1 = Math.max(h.y1, f.y + f.H); } for (const p of u.planes) { const h = get(p); h.p.push(p); for (const q of p.pts) { h.r = Math.max(h.r, Math.hypot(q[0] - h.cx, q[2] - h.cz)); h.y1 = Math.max(h.y1, q[1]); h.y0 = Math.min(h.y0, q[1]); } } return [...H.values()]; })());
  const holes = (u, h, v) => { if (!u.wall) return; const a = u.wall.geometry.attributes.aWall; for (const f of h.f) { for (let i = 0; i < 4; i++) a.array[(f.vi + i) * 4 + 3] = v; a.addUpdateRange(f.vi * 4, 16); } a.needsUpdate = true; };
  const drop = (key, e) => { if (e.kit) { group.remove(e.kit); e.kit.userData.dispose?.(); if (e.u.meshes) holes(e.u, e.h, 0); } if (e.tiles) { group.remove(e.tiles); e.tiles.userData.dispose?.(); } live.delete(key); };
  const tick = { settled: true, live, setHero(h) { hero = h && h.length ? h : null; },
    update(p, instant) {
      if (!RW) return; const want = []; for (const u of buildings.near.values()) { if (u.state !== 2 || (!u.hero && u.d > RW)) continue; for (const h of groups(u)) { const d = Math.max(0, Math.hypot(h.cx - p.x, h.cz - p.z) - h.r), dy = Math.max(h.y0 - p.y, 0, p.y - h.y1); let D = Math.hypot(d, dy); if (hero && hero.some(([x, z, r]) => Math.hypot(h.cx - x, h.cz - z) < r + h.r)) D = Math.min(D, 5); if (D < RW) want.push({ D, u, h, key: u.key + '/' + h.k }); } }
      want.sort((a, b) => a.D - b.D); want.length = Math.min(want.length, MAX[quality] ?? 20); const keep = new Map(want.map((w) => [w.key, w]));
      for (const [k, e] of live) { const w = keep.get(k); if (!w && !(e.u.meshes && Math.hypot(e.h.cx - p.x, e.h.cz - p.z) - e.h.r < RW * 1.15 && !instant)) drop(k, e); else if (!e.u.meshes) drop(k, e); }
      const t0 = instant ? 0 : 1; let made = 0; tick.settled = true;
      for (const w of want) { let e = live.get(w.key); if (!e) live.set(w.key, e = { u: w.u, h: w.h }); const kit = !e.kit && w.h.f.length && mats.buildFacades, til = !e.tiles && w.D < RT && w.h.p.length && mats.buildRoofTiles; if (!kit && !til) continue; if (made && t0) { tick.settled = false; break; } made++;
        if (kit) { e.kit = mats.buildFacades(w.h.f.map((f) => ({ L: f.L, H: f.H, floors: f.floors, seed: f.seed, style: f.style, palette: f.palette, eave: { over: f.over, slope: f.slope }, matrix: new THREE.Matrix4().set(f.rx, 0, f.nx, f.x, 0, 1, 0, f.y, f.rz, 0, f.nz, f.z, 0, 0, 0, 1) }))); group.add(e.kit); holes(w.u, w.h, 1); if (t0) { tick.settled = false; continue; } }
        if (til) { e.tiles = mats.buildRoofTiles(w.h.p.map((q) => ({ ...q, pts: q.pts.map((c) => new THREE.Vector3(...c)) }))); group.add(e.tiles); } }
    }, dispose() { for (const [k, e] of live) drop(k, e); } };
  return tick;
}
