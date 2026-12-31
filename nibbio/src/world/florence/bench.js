// Test bench with the real light, the real surfaces and the real ground. dev-florence.html?engine=1&time=golden&q=high
import * as THREE from 'three';
import { createEngine } from '../../render/engine.js';
import { createSky, TIMES } from '../../render/sky.js';
import { createCityMaterials } from '../materials.js';
import { build } from './index.js';

export async function loadTerrain(base = './') {
  const { levels } = await (await fetch(base + 'data/florence/terrain/terrain.json')).json();
  const L = await Promise.all(levels.map(async (l) => {
    const raw = new Uint8Array(await new Response((await fetch(base + `data/florence/terrain/${l.name}.bin`)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const { nx, nz } = l, n = nx * nz, a = new Int32Array(n), h = new Float32Array(n);
    for (let i = 0; i < n; i++) { const d = ((raw[i] | raw[n + i] << 8) << 16) >> 16, x = i % nx, z = (i / nx) | 0; a[i] = d + (x ? a[i - 1] : 0) + (z ? a[i - nx] : 0) - (x && z ? a[i - nx - 1] : 0); h[i] = a[i] * l.step; }
    return { ...l, h };
  }));
  const heightAt = (x, z) => { for (const l of L) { const u = (x - l.x0) / l.cell, v = (z - l.z0) / l.cell; if (u < 0 || v < 0 || u >= l.nx - 1 || v >= l.nz - 1) continue; const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * l.nx + i; return (l.h[k] * (1 - f) + l.h[k + 1] * f) * (1 - g) + (l.h[k + l.nx] * (1 - f) + l.h[k + l.nx + 1] * f) * g; } return 0; };
  return { levels: L, heightAt };
}
export async function bench(P, W, H) {
  const canvas = document.createElement('canvas'); document.body.append(canvas); const quality = P.get('q') || 'high';
  const engine = createEngine({ canvas, quality, still: true }), sky = createSky({ lat: 43.7731, lon: 11.256, engine }); engine.setSky(sky); sky.setTime(TIMES[P.get('time')] ? P.get('time') : 'golden'); engine.setSize(W, H, 1);
  const mats = createCityMaterials({ engine, quality, city: 'florence', base: P.get('base') ?? undefined }), ter = await loadTerrain(); await mats.ready;
  const add = (l, hole) => {
    const g = new THREE.BufferGeometry(), s = l.name === 'mid' ? 2 : 2, nx = ((l.nx - 1) / s | 0) + 1, nz = ((l.nz - 1) / s | 0) + 1, p = new Float32Array(nx * nz * 3), ix = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) p.set([l.x0 + i * s * l.cell, l.h[j * s * l.nx + i * s], l.z0 + j * s * l.cell], (j * nx + i) * 3);
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, x = p[a * 3], z = p[a * 3 + 2]; if (hole && x >= hole[0] && x < hole[2] && z >= hole[1] && z < hole[3]) continue; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mats.ground); m.receiveShadow = m.castShadow = true; m.frustumCulled = false; engine.scene.add(m);
  };
  const core = ter.levels[0]; add(core); add(ter.levels.find((l) => l.name === 'mid'), [core.x0, core.z0, core.x0 + 5120, core.z0 + 5120]);
  { const n = 256, d = new Uint8Array(n * n), R = 1300; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = core.x0 + (i + .5) * 20, z = core.z0 + (j + .5) * 20; d[j * n + i] = ((x + 80) / 1280) ** 2 + ((z - 60) / 1130) ** 2 < 1 ? 2 : (i * 7 + j * 3) % 97 < 40 ? 7 : 9; } mats.setGroundClasses(d, n, n, [core.x0, core.z0, 5120, 5120]); }
  { const g = new THREE.PlaneGeometry(7000, 7000); g.rotateX(-Math.PI / 2); const w = new THREE.Mesh(g, engine.patchMaterial(new THREE.MeshStandardMaterial({ color: 0x3a4030, roughness: .16 }))); w.position.set(0, 41.8, 0); w.receiveShadow = true; engine.scene.add(w); }
  const world = await build({ heightAt: ter.heightAt, materials: mats, quality: P.get('lod') || quality, camera: engine.camera, life: P.get('life') !== '0', walls: P.get('walls') !== '0', engine }); engine.scene.add(world.group);
  const only = P.get('only')?.split(','); if (only) for (const it of world.items) if (!only.includes(it.name)) it.e.files = {};
  window.dev = { engine, sky, world, mats, ter, THREE };
  window.shot = async ({ pos, at, fov = 50, mm, time, t = 1, n = 6, lod, hero = 60, rel, fstop, focus }) => {
    const c = engine.camera, T = (v) => rel ? [v[0], v[1] + ter.heightAt(v[0], v[2]), v[2]] : v; if (time) sky.setTime(time);
    c.position.set(...T(pos)); c.up.set(0, 1, 0); c.lookAt(...T(at)); engine.setFilm({ sensorMm: 36, focalMm: mm ?? 18 * (W / H > 1 ? 1 : H / W) / Math.tan(fov * Math.PI / 360) * (H / W), fstop: fstop ?? 11, focusM: focus ?? c.position.distanceTo(new THREE.Vector3(...T(at))), lens: 'spherical', grain: 0 }); c.updateMatrixWorld(true);
    if (hero) world.setCine({ hero: [[at[0], at[2], hero]] }); if (lod) await world.force(lod); else { world.update(0, c); await world.settled(); world.update(0, c); } world.setTime(t); world.update(0, lod ? null : c);
    engine.resetHistory(); for (let i = 0; i < 3; i++) { sky.update?.(1 / 60, c); engine.render(1 / 60); } engine.accumBegin({ samples: n }); for (let i = 0; i < n; i++) { sky.update?.(1 / 400, c); engine.render(1 / 400); engine.accumAdd(); }
    const f = await engine.accumRead(), o = document.createElement('canvas'); o.width = f.width; o.height = f.height; const im = new ImageData(f.width, f.height); for (let i = 0; i < im.data.length; i++) im.data[i] = f.data[i] >> 8; o.getContext('2d').putImageData(im, 0, 0);
    return { url: o.toDataURL('image/jpeg', .92), info: { triangles: engine.stats.triangles, calls: engine.stats.calls } };
  };
  window.ready = true;
}
