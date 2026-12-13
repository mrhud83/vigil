// tools/props-test.mjs — builds the set dressing and validates it.  node tools/props-test.mjs
import { Builder, GROUP, FLAG, V } from '../world/kit.js';
import { SUN_DIR, L, groundY, DECAL_ATLAS } from '../world/defs.js';
import * as P from '../world/props.js';

let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('  FAIL: ' + msg); } };
const NAMES = ['OPAQUE', 'DECAL', 'CUTOUT', 'GLASS', 'WATER'];

// ---- 1. full build
const t0 = performance.now();
const b = new Builder();
const before = JSON.stringify([b.m, b._mat, b._tint, b._group, b._flags, b._uvLocal, b._uvS, b.stack.length]);
const info = P.dressTemple(b);
const t1 = performance.now();
const after = JSON.stringify([b.m, b._mat, b._tint, b._group, b._flags, b._uvLocal, b._uvS, b.stack.length]);
const g = b.finalize(0.3);
const t2 = performance.now();
console.log(`dressTemple ${(t1 - t0).toFixed(0)} ms, finalize ${(t2 - t1).toFixed(0)} ms`);
ok(before === after, 'builder state not restored');
ok(b.stack.length === 0, 'builder stack depth not restored: ' + b.stack.length);

const bad = [];
g.forEach((gr, gi) => {
  const n = gr.pos.length / 3, tris = gr.idx.length / 3;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], nan = 0;
  for (let i = 0; i < gr.pos.length; i++) { const v = gr.pos[i]; if (!Number.isFinite(v)) nan++; else { mn[i % 3] = Math.min(mn[i % 3], v); mx[i % 3] = Math.max(mx[i % 3], v); } }
  for (let i = 0; i < gr.nrm.length; i++) if (!Number.isFinite(gr.nrm[i])) nan++;
  for (let i = 0; i < gr.uv.length; i++) if (!Number.isFinite(gr.uv[i])) nan++;
  const raw = b.groups[gi].v; let rawNan = 0; for (let i = 0; i < raw.length; i++) if (!Number.isFinite(raw[i])) rawNan++;
  console.log(`${NAMES[gi].padEnd(7)} verts ${String(n).padStart(7)} tris ${String(tris).padStart(7)} (raw tris ${b.groups[gi].f.length})  AABB [${mn.map((v) => v.toFixed(1))}] .. [${mx.map((v) => v.toFixed(1))}]  nan ${nan + rawNan}`);
  ok(nan + rawNan === 0, `NaNs in group ${NAMES[gi]}`);
  if (gi === GROUP.OPAQUE) {
    for (let t = 0; t < tris; t++) for (let k = 0; k < 3; k++) {
      const vi = gr.idx[t * 3 + k], x = gr.pos[vi * 3], y = gr.pos[vi * 3 + 1], z = gr.pos[vi * 3 + 2];
      if (Math.abs(x) <= 30 && Math.abs(z) <= 9 && (y > 16.5 || y < -2)) { bad.push([x, y, z]); break; }
    }
  }
});
ok(bad.length === 0, `${bad.length} opaque tris outside y[-2,16.5] in nave, e.g. ${JSON.stringify(bad[0])}`);
const triO = g[GROUP.OPAQUE].idx.length / 3, triC = g[GROUP.CUTOUT].idx.length / 3, triD = g[GROUP.DECAL].idx.length / 3;
const cards = b.groups[GROUP.CUTOUT].f.length / 4, decals = b.groups[GROUP.DECAL].f.length / 2;
console.log(`opaque tris ${triO} (budget 260000)  cutout cards ${cards} (budget 9000)  decal cards ${decals} (budget 500)  colliders ${b.colliders.length}`);
ok(triO <= 260000, 'opaque triangle budget'); ok(cards <= 9000, 'cutout budget'); ok(decals <= 500, 'decal budget');
console.log('stats', JSON.stringify(info.stat));
for (const c of b.colliders) for (const v of c) ok(Number.isFinite(v), 'collider NaN ' + c);

// ---- 2. vegetation / decal placement sanity: nothing at x>22 except small stuff
{
  let farCut = 0; const gr = b.groups[GROUP.CUTOUT];
  for (let i = 0; i < gr.v.length; i += 12) if (gr.v[i] > 22.5 && gr.v[i + 2] > -9) farCut++;
  ok(farCut === 0, `${farCut} cutout verts beyond x>22.5 in nave`);
}
// ---- 3. exterior trees vs slots: sun-ray occlusion per slot
{
  const S = SUN_DIR; let clean = 0; const rows = [];
  for (let i = 0; i < 20; i++) {
    const cx = -28.5 + 3 * i; let hit = 0, tot = 0;
    for (let dx = -1; dx <= 1; dx += 0.5) for (let y = 3.5; y <= 13.5; y += 1) {
      tot++; const o = [cx + dx, y, -10.2];
      for (const c of info.canopies) { const w = [c.x - o[0], c.y - o[1], c.z - o[2]], tt = V.dot(w, S); if (tt < 0) continue; const d = V.len(V.sub(w, V.mul(S, tt))); if (d < c.r) { hit++; break; } }
    }
    const f = hit / tot; rows.push(f.toFixed(2)); if (f < 0.1) clean++;
  }
  console.log('slot occlusion fraction:', rows.join(' '), '\nclean slots (<10%):', clean, '/ 20');
  ok(clean >= 10, 'fewer than half of the slots are clean');
}
// ---- 4. winding / decal-normal sanity: signed volume of closed solids must be positive
const vol = (fn) => { const bb = new Builder(); fn(bb); const v = bb.groups[0].v; let s = 0; for (let t = 0; t < v.length / 36; t++) { const o = t * 36, a = [v[o], v[o + 1], v[o + 2]], c1 = [v[o + 12], v[o + 13], v[o + 14]], c2 = [v[o + 24], v[o + 25], v[o + 26]]; s += V.dot(a, V.cross(c1, c2)) / 6; } return s; };
{
  const tests = {
    slab: (bb) => P.slab(bb, 3, 0, 5, 0.3, { tilt: 0.3, az: 0.5, rebars: 0 }),
    beam: (bb) => bb.uvLocal(true) && P.brokenBox(bb, 2, 1, 1, 3, { breakPlus: true }),
    bench: (bb) => P.bench(bb, -2, -8.5, 0, { state: 'ok' }),
    crate: (bb) => P.crate(bb, 0, 0, 0.2),
    chunk: (bb) => P.chunk(bb, 0, 0, 0, 0.3, 4),
  };
  for (const [k, f] of Object.entries(tests)) { const v = vol(f); console.log(`signed volume ${k}: ${v.toFixed(3)}`); ok(v > 0.01, `inside-out geometry: ${k}`); }
  // torus (ring): expected 2 pi^2 R r^2
  const vr = vol((bb) => P.hangingRing(bb, 0, 0, 0, 0)); console.log('ring-scene signed volume (ring torus + cables)', vr.toFixed(3), 'expected torus', (2 * Math.PI ** 2 * 3.2 * 0.22 ** 2).toFixed(3));
  ok(Math.abs(vr - 2 * Math.PI ** 2 * 3.2 * 0.22 ** 2) < 0.3, 'ring orientation / volume');
  // decal normal: card(rect,c,r,u) visible normal must equal requested n
  const bb = new Builder(); P.__decalTest && P.__decalTest(bb);
}
// decal normal check on the real output: every decal tri's geometric normal must agree with stored normal (flat) and not be zero
{
  const gr = b.groups[GROUP.DECAL]; let wrong = 0;
  for (let t = 0; t < gr.f.length; t++) { const o = t * 36; const p = (k) => [gr.v[o + k * 12], gr.v[o + k * 12 + 1], gr.v[o + k * 12 + 2]]; const n = V.norm(V.cross(V.sub(p(1), p(0)), V.sub(p(2), p(0)))); const sn = [gr.v[o + 3], gr.v[o + 4], gr.v[o + 5]]; if (V.dot(n, sn) < 0.99) wrong++; }
  ok(wrong === 0, 'decal normals inconsistent ' + wrong);
}
// every floor decal faces up, every wall decal faces into the nave/aisle (spot check by centroid)
{
  const gr = b.groups[GROUP.DECAL]; let bad = 0;
  for (let t = 0; t < gr.f.length; t += 2) {
    const o = t * 36, n = [gr.v[o + 3], gr.v[o + 4], gr.v[o + 5]], c = [0, 1, 2].map((k) => (gr.v[o + k] + gr.v[o + 12 + k] + gr.v[o + 24 + k]) / 3);
    if (Math.abs(n[1]) > 0.9) { if (n[1] < 0) bad++; continue; }
    if (Math.abs(c[2] + 9) < 0.02 && n[2] < 0.9) bad++;               // parapet interior face must face +z
    if (Math.abs(c[2] - 9) < 0.02 && n[2] > -0.9) bad++;              // pier / wall nave faces face -z
    if (Math.abs(c[0] + 30) < 0.02 && n[0] < 0.9) bad++;
    if (Math.abs(c[0] - 30) < 0.02 && n[0] > -0.9) bad++;
  }
  ok(bad === 0, 'decals facing wrong way: ' + bad);
}
// ---- 5. determinism
{
  const b2 = new Builder(); P.dressTemple(b2);
  let same = b2.groups.every((gg, i) => gg.v.length === b.groups[i].v.length && gg.v.every((v, k) => v === b.groups[i].v[k]));
  ok(same, 'non-deterministic output');
  console.log('deterministic:', same);
}
console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL CHECKS PASSED');
process.exit(fails ? 1 : 0);
