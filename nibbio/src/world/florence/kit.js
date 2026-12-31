// Instanced parts (city wall, people, stalls, cloth, boats). One part = near and far GLB; the list is sorted into the two by distance.
import * as THREE from 'three';

const SCALE = { low: 0.45, medium: 0.7, high: 1, ultra: 1.5, cine: 3 };
export function createKit({ base = './', mats, loader, quality = 'high', group }) {
  const flocks = [], k = SCALE[quality] ?? 1; let jobs = 0, waiting = [];
  const end = () => { if (--jobs === 0) { waiting.forEach((f) => f()); waiting = []; } };
  const cache = new Map(), take = (part, far) => {
    const id = part + (far ? '_far' : ''); if (cache.has(id)) return cache.get(id); jobs++;
    const p = loader.loadAsync(`${base}data/florence/landmarks/kit/${id}.glb`).then((g) => {
      const out = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) out.push({ geometry: o.geometry, pre: o.matrixWorld.clone(), name: o.material.name }); }); return out;
    }).catch((e) => { console.warn('part', id, e); return []; }).finally(end); cache.set(id, p); return p;
  };
  const M = new THREE.Matrix4(), V = new THREE.Vector3();
  // items: [{ m: Matrix4, c: Color | null }]; dye: material names that take the colour; swap: { name: other material }; near, far in metres
  function add(part, items, { near = 80, far = 600, dye = [], swap = {}, shadowFar = 260, prep } = {}) {
    if (!items.length) return null;
    const f = { part, items, near: near * k, far: far === Infinity ? 1e9 : far * k, sets: [null, null], ready: false, order: items.map((_, i) => i) }; flocks.push(f); jobs++;
    f.done = Promise.all([take(part, false), take(part, true)]).then((ps) => {
      f.sets = ps.map((parts, far_) => parts.map((p) => {
        const mat = swap[p.name] ?? p.name; let geo = p.geometry; if (prep) geo = prep(geo.clone(), p, far_) ?? geo;
        const o = new THREE.InstancedMesh(geo, mats.instanced ? mats.instanced(mat) : mats.get(mat), items.length); o.name = part; o.frustumCulled = false; o.receiveShadow = true; o.castShadow = !far_ || far === Infinity; o.count = 0; o.userData = { pre: p.pre, dye: dye.includes(p.name) };
        if (o.userData.dye) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 3).fill(1), 3);
        group.add(o); return o;
      })); f.ready = true; f.dirty = true;
    }).finally(end); return f;
  }
  function fill(f, cam) {
    const n = [0, 0], near2 = f.near * f.near, far2 = f.far * f.far; f.live = [];
    for (let i = 0; i < f.items.length; i++) {
      const it = f.items[i], e = it.m.elements, dx = e[12] - cam.x, dy = e[13] - cam.y, dz = e[14] - cam.z, d = dx * dx + dy * dy + dz * dz; if (d > far2) continue;
      const s = d < near2 ? 0 : 1, j = n[s]++; if (s === 0) f.live.push(i);
      for (const o of f.sets[s]) { M.multiplyMatrices(it.m, o.userData.pre).toArray(o.instanceMatrix.array, j * 16); if (o.userData.dye && it.c) it.c.toArray(o.instanceColor.array, j * 3); }
    }
    f.sets.forEach((set, s) => set.forEach((o) => { o.count = n[s]; o.visible = n[s] > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; })); f.dirty = false;
  }
  const last = new THREE.Vector3(1e9, 0, 0);
  return {
    add, flocks,
    // sorted again only when the camera has moved 6 m, so a held frame never changes
    update(camera, force) { if (camera) { camera.getWorldPosition(V); if (V.distanceToSquared(last) > 36) { last.copy(V); force = true; } } for (const f of flocks) if (f.ready && (force || f.dirty)) fill(f, last); },
    settled: () => (jobs === 0 ? Promise.resolve() : new Promise((r) => waiting.push(r))),
  };
}
