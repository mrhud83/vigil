// 14 April 1505, seen close: people, market, cloth works, boats, building sites, birds, smoke. Every motion comes from the passed time.
import * as THREE from 'three';
import { createKit } from './kit.js';

const PEOPLE = /^p_/, POOL = 41.8;
const VIEW = { stall: [90, 700], stall_big: [90, 700], barrels: [60, 350], wood: [60, 350], cart: [90, 700], mule: [70, 450], tenter: [120, 1800], hang: [90, 900], tiratoio: [260, Infinity], washline: [80, 700], boat: [120, 1600], boat_sand: [120, 1600], scaffold: [160, 2500], crane: [160, 2500], shrine: [50, 250], dovizia: [200, 1500], well: [60, 350], beccherie: [180, 1500] };
const h = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export async function createLife(ctx) {
  const { base = './', mats, heightAt, quality = 'high', engine } = ctx, group = new THREE.Group(); group.name = 'florence-life'; const H = heightAt ?? (() => 50), at = (x, z) => { const y = H(x, z); return Number.isFinite(y) ? y : 48; };
  const D = await (await fetch(base + 'data/florence/landmarks/life.json')).json(), kit = createKit({ ...ctx, group }), dyed = mats.names?.includes('cloth_dyed') ? { cloth_awning: 'cloth_dyed' } : {}, thin = { low: 0.35, medium: 0.6 }[quality] ?? 1;
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), boats = [];
  // hanging cloth: how far each point may swing grows with its distance below the line it hangs from
  const swing = (geo, p, still) => { if (!mats.names?.includes('cloth_dyed') || p.name !== 'cloth_awning') return geo; if (still === 'still') { geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); return geo; } const a = geo.attributes.position, v = new THREE.Vector3(), s = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(p.pre); s[i * 2] = v.z * 0.8; s[i * 2 + 1] = Math.max(0, -v.y) * 0.05; } geo.setAttribute('aSway', new THREE.BufferAttribute(s, 2)); return geo; };
  for (const [kind, rows] of Object.entries(D.inst)) {
    const person = PEOPLE.test(kind), items = [];
    rows.forEach((r, i) => {
      if (person && h(i * 3.1 + kind.length) > thin) return; const [x, z, ry, s, cr, cg, cb, y] = r, water = kind.startsWith('boat'), g = water ? 0 : at(x, z);
      const inRiver = y !== undefined && !/^(hang|washline|shrine)$/.test(kind), Y = inRiver ? POOL + y : g + (y ?? 0);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, Y, z), q.setFromAxisAngle(up, ry), new THREE.Vector3(s, s, s)), it = { m, c: new THREE.Color().setRGB(cr, cg, cb), base: m.clone(), i }; items.push(it); if (water) boats.push(it);
    });
    const [near, far] = person ? [45, 520] : VIEW[kind] ?? [80, 500];
    kit.add(kind, items, { near, far, dye: person || /^(stall|stall_big|tenter|hang)$/.test(kind) ? ['cloth_awning'] : [], swap: person || /^(tenter|hang|tiratoio|washline)$/.test(kind) ? dyed : {}, prep: /^(hang|washline)$/.test(kind) ? (g, p) => swing(g, p) : person || /^(tenter|tiratoio)$/.test(kind) ? (g, p) => swing(g, p, 'still') : undefined });
  }
  // birds: flocks turning over the squares, wings beating; position is a pure function of the time
  const loader = ctx.loader, flocks = [];
  for (const [kind, list] of Object.entries(D.birds)) {
    const g = await loader.loadAsync(`${base}data/florence/landmarks/kit/${kind}.glb`), pos = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const e = o.geometry.toNonIndexed(), v = new THREE.Vector3(), a = e.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); } });
    const n = list.reduce((s, l) => s + Math.round(l[4] * thin), 0), body = [], wing = [[], []]; for (let i = 0; i < pos.length; i += 9) { const mx = (pos[i] + pos[i + 3] + pos[i + 6]) / 3; (Math.abs(mx) < 0.018 || Math.max(Math.abs(pos[i]), Math.abs(pos[i + 3]), Math.abs(pos[i + 6])) < 0.07 ? body : wing[mx > 0 ? 1 : 0]).push(...pos.slice(i, i + 9)); }
    const mk = (p) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.computeVertexNormals(); const k = p.length / 3, c = kind === 'pigeon' ? [0.85, 0.95, 1.1] : [0.3, 0.27, 0.27]; b.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(k * 2), 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(k * 4).map((_, i) => (i % 4 === 3 ? 1 : c[i % 4] * 0.5 * (kind === 'pigeon' ? 1.6 : 1))), 4)); const o = new THREE.InstancedMesh(b, mats.get(kind === 'pigeon' ? 'wall_plaster_grey' : 'wood_dark'), n); o.frustumCulled = false; o.castShadow = kind === 'pigeon'; group.add(o); return o; };
    const birds = []; list.forEach((l, f) => { for (let i = 0; i < Math.round(l[4] * thin); i++) birds.push({ l, f, i }); }); flocks.push({ kind, list, birds, body: mk(body), left: mk(wing[0]), right: mk(wing[1]) });
  }
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), W = new THREE.Matrix4(), R = new THREE.Matrix4(), E = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  function where(kind, b, t, o) {
    const [x, z, r, y] = b.l, s = b.f * 17.3 + b.i, sw = kind === 'swift', w = (sw ? 9.5 : 8) / r, own = sw ? 1 : 0.35, a = (b.f & 1 ? -1 : 1) * t * w * (1 + own * (h(s) - 0.5) * 0.3) + (sw ? h(s + 3) * 6.283 : h(s + 3) * 1.5), rr = r * (0.55 + 0.6 * h(s + 5)) * (1 + 0.18 * Math.sin(t * 0.31 + s)), g = b.g ??= at(x, z);
    return o.set(x + Math.cos(a) * rr, g + y * (0.8 + 0.4 * h(s + 7)) + Math.sin(t * (0.5 + 0.4 * h(s + 9)) + s) * (sw ? 7 : 2.5), z + Math.sin(a) * rr * (0.8 + 0.2 * Math.sin(b.f)));
  }
  // smoke from a few chimneys and the dyers' vats: soft plumes that lean with the air
  let smoke = null; if (engine?.litShader && !['low'].includes(quality)) {
    const src = []; for (let i = 0; i < 46; i++) { const a = h(i) * 6.283, r = 140 + 850 * Math.sqrt(h(i + 50)), x = -60 + Math.cos(a) * r, z = 120 + Math.sin(a) * r * 0.8; src.push([x, at(x, z) + 12 + 5 * h(i + 90), z, 0.5 + h(i + 130)]); } const N = 14, n = src.length * N, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 2); src.forEach((s, i) => { for (let j = 0; j < N; j++) { A.set(s, (i * N + j) * 4); B.set([j / N, h(i * 31 + j)], (i * N + j) * 2); } }); g.setAttribute('aSrc', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aAge', new THREE.InstancedBufferAttribute(B, 2)); g.instanceCount = n;
    const mat = engine.litShader({ name: 'smoke', glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uSmokeT: { value: 0 }, uSmokeW: { value: new THREE.Vector2(1.6, 0.5) } },
      vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nin vec4 aSrc; in vec2 aAge; out vec2 vQ; out float vA; out float vS; out vec3 vP; uniform float uSmokeT; uniform vec2 uSmokeW;
void main(){ float a=fract(aAge.x+uSmokeT/34.0), s=aAge.y; vec3 c=aSrc.xyz; float rise=11.0*pow(a,0.62)*(0.7+0.5*aSrc.w); c.y+=rise; c.xz+=uSmokeW*34.0*a*a*(0.6+0.4*aSrc.w)*0.6+vec2(sin(a*7.0+s*6.0+aSrc.x),cos(a*6.0+s*5.0))*a*1.3; float r=0.35+a*3.6*(0.7+0.5*s);
 vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float k=s*6.28+a*1.5; vec2 q=mat2(cos(k),sin(k),-sin(k),cos(k))*position.xy; vP=c+(R*q.x+U*q.y)*r; vQ=position.xy; vS=s*37.0+aSrc.x; vA=smoothstep(0.0,0.05,a)*pow(1.0-a,1.6)*0.30*aSrc.w; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\n#include <nib_pars>\nin vec2 vQ; in float vA; in float vS; in vec3 vP; out vec4 outColor; void main(){\n#include <logdepthbuf_fragment>\n float d=dot(vQ,vQ); if(d>1.0) discard; float n=nibVN(vQ*1.7+vS)*0.6+nibVN(vQ*3.9+vS*2.0)*0.4; float a=vA*(1.0-d)*(1.0-d)*smoothstep(0.18,0.75,n+0.25); vec3 V=normalize(cameraPosition-vP); float mu=dot(-V,uKeyDir); vec3 c=vec3(0.62,0.64,0.68)*(nibIrradiance(vec3(0.0,1.0,0.0))/6.2832+uKeyE*(0.6*nibHG(mu,0.55)+0.4/12.566)*nibCloudShadow(vP)); outColor=vec4(min(nibAerial(c,vP,cameraPosition),vec3(2000.0)),a); }` });
    smoke = new THREE.Mesh(g, mat); smoke.frustumCulled = false; smoke.renderOrder = 2e6; smoke.castShadow = false; group.add(smoke);
  }
  let now = 0;
  function pose(t) {
    now = t;
    for (const f of flocks) {
      f.birds.forEach((b, j) => {
        where(f.kind, b, t, P); where(f.kind, b, t + 0.05, Q); const sw = f.kind === 'swift', s = b.f * 17.3 + b.i, rate = sw ? 9 : 6.5, glide = Math.sin(t * (0.6 + 0.5 * h(s + 21)) + s) > (sw ? 0.1 : 0.45), beat = glide ? 0.12 : Math.sin(t * rate * 6.283 * (0.9 + 0.2 * h(s + 1)) + s * 2.0) * 0.75;
        E.lookAt(Q, P, up); W.compose(P, q.setFromRotationMatrix(E), one); W.toArray(f.body.instanceMatrix.array, j * 16);
        R.makeRotationZ(-beat); E.multiplyMatrices(W, R).toArray(f.left.instanceMatrix.array, j * 16); R.makeRotationZ(beat); E.multiplyMatrices(W, R).toArray(f.right.instanceMatrix.array, j * 16);
      }); for (const o of [f.body, f.left, f.right]) o.instanceMatrix.needsUpdate = true;
    }
    for (const b of boats) { const s = b.i * 2.7 + b.base.elements[12]; R.makeRotationZ(Math.sin(t * 0.9 + s) * 0.018); E.makeTranslation(0, Math.sin(t * 0.7 + s) * 0.03, 0); b.m.multiplyMatrices(b.base, R).premultiply(E); }
    if (smoke) smoke.material.uniforms.uSmokeT.value = t;
  }
  pose(0);
  const boatSets = kit.flocks.filter((f) => f.part.startsWith('boat'));
  return { group, update(dt, camera, t = now + dt) { pose(t); for (const f of boatSets) f.dirty = true; kit.update(camera); }, setTime(t) { pose(t); }, settled: kit.settled, setWind(x, z) { smoke?.material.uniforms.uSmokeW.value.set(x, z); } };
}
