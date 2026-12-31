// Florence landmarks, April 1505. build(ctx) -> { group, replaces, colliders, update, setCine, settled }
// ctx: { heightAt(x,z), materials (createCityMaterials result) | null, quality:'low|medium|high|ultra|cine', base = './', camera?, waterLevel? }
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/meshopt_decoder.module.js';
import { fallbackMaterials } from './fallback.js';

const NEAR_SCALE = { low: 0.45, medium: 0.7, high: 1, ultra: 1.5, cine: 1e9 };
export async function loadManifest(base = './') { return (await fetch(base + 'data/florence/landmarks/index.json')).json(); }

export async function build(ctx) {
  const base = ctx.base ?? './', q = ctx.quality ?? 'high', man = ctx.manifest ?? await loadManifest(base);
  const group = new THREE.Group(); group.name = 'florence-landmarks';
  const mats = ctx.materials ?? fallbackMaterials(base, q);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const H = ctx.heightAt, items = [], replaces = [], clear = [], colliders = [];
  let hero = null, jobs = 0, waiting = [];
  const done = () => { if (--jobs === 0) { waiting.forEach(f => f()); waiting = []; } };
  // ground under a landmark: the median of a few samples, so that one bad terrain texel cannot lift a building
  const ground = (e) => {
    if (e.water || !H) return e.origin[1];
    const [x, , z] = e.origin, r = e.radius * 0.5, pts = e.samples?.length ? e.samples.map(s => [s[0], -s[1]]) : [[x, z], [x + r, z], [x - r, z], [x, z + r], [x, z - r]];
    const v = pts.map(p => H(p[0], p[1])).filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : e.origin[1];
  };
  async function load(it, lod) {
    if (it.lods[lod] || !it.e.files[lod]) return it.lods[lod];
    jobs++;
    it.lods[lod] = (async () => {
      try {
        const g = await loader.loadAsync(base + 'data/florence/landmarks/' + it.e.files[lod]);
        g.scene.traverse(o => {
          if (!o.isMesh) return;
          const name = o.material.name; o.material = mats.get(name); o.castShadow = o.receiveShadow = true; o.userData.material = name;
          o.matrixAutoUpdate = false; o.updateMatrix();
        });
        g.scene.position.set(it.e.origin[0], it.y, it.e.origin[2]); g.scene.updateMatrixWorld(true); g.scene.visible = false; g.scene.name = it.name + ':' + lod; group.add(g.scene);
        it.ready[lod] = g.scene; return g.scene;
      } catch (err) { console.warn('landmark', it.name, lod, err); } finally { done(); }
    })();
    return it.lods[lod];
  }
  for (const [name, e] of Object.entries(man)) {
    const it = { name, e, y: ground(e), lods: {}, ready: {}, shown: null }; items.push(it); replaces.push(...e.replaces); clear.push(...(e.clear ?? []));
    colliders.push({ name, min: [e.origin[0] + e.box[0][0], it.y + e.box[0][1], e.origin[2] + e.box[0][2]], max: [e.origin[0] + e.box[1][0], it.y + e.box[1][1], e.origin[2] + e.box[1][2]] });
  }
  const show = (it, lod) => { if (it.shown === lod) return; for (const k in it.ready) it.ready[k].visible = k === lod; it.shown = lod; };
  const inHero = (e) => hero && hero.some(h => Math.hypot(e.origin[0] - h[0], e.origin[2] - h[1]) < h[2] + e.radius);
  function pick(cam) {
    for (const it of items) {
      const e = it.e, d = Math.hypot(cam.x - e.origin[0], cam.y - it.y, cam.z - e.origin[2]) - e.radius, lim = e.near * (NEAR_SCALE[q] ?? 1);
      let want = q === 'cine' ? (inHero(e) && e.files.cine ? 'cine' : 'near') : d < lim * (it.shown === 'near' ? 1.1 : 1) ? 'near' : 'far';
      if (!e.files[want]) want = e.files.near ? 'near' : 'far';
      load(it, want); if (want === 'near' && d > lim * 0.6) load(it, 'far');
      if (it.ready[want]) show(it, want); else if (it.shown === null) { const any = ['far', 'near'].find(k => it.ready[k]); if (any) show(it, any); }
    }
  }
  const first = Promise.all(items.map(it => load(it, 'far')));
  const parts = [];
  if (ctx.life !== false) { const { createLife } = await import('./life.js').catch(() => ({})); if (createLife) { const life = await createLife({ ...ctx, base, mats, loader, manifest: man }); group.add(life.group); parts.push(life); } }
  if (ctx.walls !== false) { const { createWalls } = await import('./walls.js').catch(() => ({})); if (createWalls) { const w = await createWalls({ ...ctx, base, mats, loader }); group.add(w.group); replaces.push(...w.replaces); colliders.push(...w.colliders.map(c => ({ ...c, name: 'city wall' }))); parts.push(w); } }
  let t = 0; const cam = new THREE.Vector3();
  return {
    group, replaces, clear, colliders, items, ready: first,
    update(dt = 0, camera = ctx.camera) { t += dt; if (camera) { camera.getWorldPosition(cam); pick(cam); } for (const p of parts) p.update?.(dt, camera, t); },
    setTime(v) { t = v; for (const p of parts) p.setTime?.(v); },
    setCine(o) { hero = o?.hero ?? null; },
    async settled() { if (jobs) await new Promise(r => waiting.push(r)); await Promise.all(parts.map(p => p.settled?.())); },
    async force(lod) { await Promise.all(items.map(it => load(it, it.e.files[lod] ? lod : 'near'))); for (const it of items) show(it, it.e.files[lod] ? lod : 'near'); },
  };
}
