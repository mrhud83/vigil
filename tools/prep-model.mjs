// tools/prep-model.mjs — turn downloaded photo-scanned models (glTF / GLB) into engine assets.
//
//   node tools/prep-model.mjs --raw=<folder with one sub-folder per downloaded asset> [ids...] [--preview=<dir>] [--notex]
//
// For every asset in ASSETS below (or only the ids given): reads <raw>/<src>/model.gltf|model.glb, drops unwanted
// materials, optionally splits it into one model per node, bakes node transforms, rotates it so the front faces +z,
// scales it to real metres, stands it on y = 0 centred on x = z = 0, welds, decimates (quadric error, seams kept), and writes
//   world/models/<id>.bin          mesh (format: see world/models.js decodeModel)
//   world/models/index.json        one entry per model (size, bounds, triangles, material slots, alpha …)
//   tex/models/<src>/m<k>/{d.jpg, n.jpg, arm.jpg[, a.png]}   per material: albedo · normal (+v convention, green flipped
//                                  from glTF's OpenGL map) · AO / roughness / metal · alpha (plants)
// --preview writes <dir>/<id>.png: front (+z) / right (+x) / top views, shaded and textured, for checking by eye.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { loadGltf, xfP, xfN, det3 } from './gltf.mjs';
import { simplify } from './simplify.mjs';
import { readImage, writePNG, writeJPG, resize, cleanupTmp } from './img.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find((s) => s === '--' + k || s.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const RAW = arg('raw', process.env.VIGIL_MODELS_RAW || ''), PREVIEW = arg('preview', null), NOTEX = !!arg('notex', false);
if (!RAW) { console.error('usage: node tools/prep-model.mjs --raw=<download folder> [ids...] [--preview=<dir>]'); process.exit(1); }

const PH = (id) => `https://polyhaven.com/a/${id}`;
const SI = (pkg) => `https://3d.si.edu/object/3d/${pkg}`;
// kind: statue | plant | wood | rock | prop. tris: target per model. px: texture size at the default quality (halved on phones).
// yaw: degrees about +y applied after loading so that the front faces +z. height / scale: real size. split: one model per node.
// names: node-name regex → model id (split assets). drop: material-name regex to leave out. smooth: recompute normals.
export const ASSETS = [
  // ---- sculpture
  { id: 'gothic_statue', kind: 'statue', tris: 28000, px: 2048, yaw: 0, desc: 'veiled, crowned robed figure wrapped in chains, holding a book, an anchor-like blade at her side, on a draped stone base; weathered mossy stone', url: PH('gothic_statue') },
  { id: 'marble_bust_01', kind: 'statue', tris: 17500, px: 1024, yaw: 0, desc: 'classical marble bust of a man (anonymous, Roman style) on a round socle; polished white marble', url: PH('marble_bust_01') },
  { id: 'lion_head', kind: 'statue', tris: 20000, px: 512, yaw: 0, desc: 'carved lion head with flowing mane on a square plinth, dark weathered wood/bronze patina', url: PH('lion_head') },
  { id: 'horse_head', kind: 'statue', tris: 12100, px: 512, yaw: 0, desc: 'antique bronze horse head with mane on a square plinth', url: PH('horse_head') },
  { id: 'bull_head', kind: 'statue', tris: 17200, px: 512, yaw: 0, desc: 'dark bronze bull head with gilded horns on a plinth', url: PH('bull_head') },
  { id: 'horse_statue_01', kind: 'statue', tris: 16000, px: 512, yaw: 90, height: 2.4, desc: 'rearing horse on a round base (a porcelain figurine scan, scaled here to a 2.4 m monument; use it with mat: MARBLE_VEINED / TRAVERTINE / BRONZE)', url: PH('horse_statue_01') },
  { id: 'greek_slave', src: 'greek_slave', kind: 'statue', tris: 40000, px: 1024, yaw: 0, scale: 0.0254, desc: 'plaster model of a standing chained female nude (Hiram Powers, "Model of the Greek Slave", 19th c.), life size, on a low socle', url: SI('3d_package:8edffe56-c358-4c3a-a61f-019f615ccef0'), author: 'Hiram Powers (sculptor); Smithsonian American Art Museum', license: 'CC0 (Smithsonian Open Access, record edanmdm:saam_1968.155.8)' },
  { id: 'forearm_hand', src: 'forearm_hand', kind: 'statue', tris: 15000, px: 512, yaw: 0, scale: 0.0254, desc: 'plaster life cast of a left forearm and hand, fragment (study for the Greek Slave)', url: SI('3d_package:7f2659ba-2953-47a5-9358-921da9b0ce16'), author: 'Hiram Powers (sculptor); Smithsonian American Art Museum', license: 'CC0 (Smithsonian Open Access, record edanmdm:saam_1968.155.136)' },
  // ---- plants (alpha-tested leaves → cutout group)
  { id: 'fern_02', kind: 'plant', tris: 3000, px: 512, split: true, names: { 'fern_02_a$': 'fern_02_a', 'fern_02_b$': 'fern_02_b', 'fern_02_c$': 'fern_02_c', 'fern_02_d$': 'fern_02_d' }, desc: 'fern clump', url: PH('fern_02') },
  { id: 'shrub_04', kind: 'plant', tris: 8000, px: 512, desc: 'four low glossy-leaved shrub branches (young laurel-like undergrowth)', url: PH('shrub_04') },
  { id: 'weed_plant_02', kind: 'plant', tris: 3000, px: 512, split: true, names: { '_a_': 'weed_02_a', '_b_': 'weed_02_b', '_c_': 'weed_02_c', '_d_': 'weed_02_d', '_e_': 'weed_02_e' }, desc: 'small weed rosette with reddish stems', url: PH('weed_plant_02') },
  { id: 'nettle_plant', kind: 'plant', tris: 4000, px: 512, split: true, names: { 'tall_a': 'nettle_tall_a', 'tall_b': 'nettle_tall_b', 'medium_a': 'nettle_med_a', 'medium_b': 'nettle_med_b', 'small_a': 'nettle_small_a', 'small_b': 'nettle_small_b' }, desc: 'young stinging nettle', url: PH('nettle_plant') },
  { id: 'dandelion_01', kind: 'plant', tris: 5000, px: 512, split: true, names: { '_a_': 'dandelion_a', '_b_': 'dandelion_b', '_c_': 'dandelion_c', '_d_': 'dandelion_d', '_e_': 'dandelion_e' }, desc: 'dandelion rosette with flowers', url: PH('dandelion_01') },
  { id: 'shrub_sorrel_01', kind: 'plant', tris: 3400, px: 256, desc: 'patch of small wood-sorrel clumps with pink flowers', url: PH('shrub_sorrel_01') },
  // ---- wood (opaque)
  { id: 'tree_stump_01', kind: 'wood', tris: 6000, px: 512, desc: 'decayed tree stump with exposed roots and leaf-littered soil base', url: PH('tree_stump_01') },
  { id: 'dead_tree_trunk', kind: 'wood', tris: 6000, px: 512, desc: 'fallen dead log, cracked bark, broken ends', url: PH('dead_tree_trunk') },
  { id: 'root_cluster_01', kind: 'wood', tris: 9000, px: 512, desc: 'tangle of big exposed tree roots on a forest-floor mound', url: PH('root_cluster_01') },
  { id: 'dry_branches_medium_01', kind: 'wood', tris: 2000, px: 256, split: true, names: { '_a$': 'branch_a', '_b$': 'branch_b', '_c$': 'branch_c' }, desc: 'dry fallen branch', url: PH('dry_branches_medium_01') },
  // ---- rock
  { id: 'rock_moss_set_01', kind: 'rock', tris: 3000, px: 512, split: true, names: { rock01: 'rock_moss_a', rock02: 'rock_moss_b', rock03: 'rock_moss_c', rock04: 'rock_moss_d', rock05: 'rock_moss_e', rock06: 'rock_moss_f' }, desc: 'mossy forest rock', url: PH('rock_moss_set_01') },
  { id: 'rock_moss_set_02', kind: 'rock', tris: 2500, px: 512, split: true, names: { rock07: 'rock_moss_g', rock08: 'rock_moss_h', rock09: 'rock_moss_i', rock10: 'rock_moss_j', rock11: 'rock_moss_k', rock12: 'rock_moss_l', rock13: 'rock_moss_m' }, desc: 'weathered rock with moss in the crevices', url: PH('rock_moss_set_02') },
  { id: 'boulder_01', kind: 'rock', tris: 6000, px: 512, desc: 'jagged boulder with lichen and rust streaks', url: PH('boulder_01') },
  // ---- found objects
  { id: 'lantern_chandelier_01', kind: 'prop', tris: 4000, px: 256, drop: /glass|lamp/i, desc: 'brass lantern chandelier, glass panes gone (hangs from its top: origin is at the bottom, height ~0.88 m)', url: PH('lantern_chandelier_01') },
  { id: 'brass_candleholders', kind: 'prop', tris: 5000, px: 256, split: true, drop: /flame/i, names: { '_03$': 'candelabrum', '_02$': 'candleholder_double', '_01$': 'candlestick_brass' }, desc: 'brass candleholder with candle stubs', url: PH('brass_candleholders') },
  { id: 'antique_ceramic_vase_01', kind: 'prop', tris: 4000, px: 256, desc: 'antique crackle-glazed ceramic vase', url: PH('antique_ceramic_vase_01') },
  { id: 'wooden_candlestick', kind: 'prop', tris: 1500, px: 256, desc: 'turned wooden candlestick with a melted candle', url: PH('wooden_candlestick') },
  { id: 'WoodenChair_01', kind: 'prop', tris: 6000, px: 256, desc: 'tall carved Gothic wooden chair (2.27 m high back)', url: PH('WoodenChair_01') },
  { id: 'old_bed_frame', kind: 'prop', tris: 6000, px: 256, desc: 'old iron bed frame, chipped white paint and rust, wire mesh base', url: PH('old_bed_frame') },
  { id: 'metal_jug', kind: 'prop', tris: 2500, px: 256, desc: 'chipped enamel/metal milk jug', url: PH('metal_jug') },
  { id: 'wine_barrel_01', kind: 'prop', tris: 4000, px: 256, desc: 'oak barrel with iron hoops', url: PH('wine_barrel_01') },
  { id: 'street_rat', kind: 'prop', tris: 2000, px: 256, desc: 'rat', url: PH('street_rat') },
];

// ------------------------------------------------------------------------------------------------ geometry
function gather(G, A) {
  // -> parts: [{ id, tris: [...] }] with world-space corner data and material slot per triangle
  const parts = new Map();
  const keepMat = G.materials.map((m) => !(A.drop && A.drop.test(m.name)) && m.alphaMode !== 'BLEND');
  for (const n of G.nodes) {
    let pid = A.id;
    if (A.split) { pid = null; for (const [re, nm] of Object.entries(A.names || {})) if (new RegExp(re).test(n.name)) pid = nm; if (!pid) { console.log('  (skip node', n.name + ')'); continue; } }
    if (!parts.has(pid)) parts.set(pid, { id: pid, P: [], N: [], U: [], M: [] });
    const part = parts.get(pid), flip = det3(n.world) < 0;
    for (const pr of G.meshes[n.mesh]) {
      const mi = pr.material; if (mi >= 0 && !keepMat[mi]) continue;
      for (let t = 0; t < pr.idx.length; t += 3) {
        const c = flip ? [pr.idx[t], pr.idx[t + 2], pr.idx[t + 1]] : [pr.idx[t], pr.idx[t + 1], pr.idx[t + 2]];
        for (const i of c) {
          part.P.push(...xfP(n.world, pr.pos[i * 3], pr.pos[i * 3 + 1], pr.pos[i * 3 + 2]));
          part.N.push(...(pr.nrm ? xfN(n.world, pr.nrm[i * 3], pr.nrm[i * 3 + 1], pr.nrm[i * 3 + 2]) : [0, 0, 0]));
          part.U.push(pr.uv ? pr.uv[i * 2] : 0, pr.uv ? pr.uv[i * 2 + 1] : 0);
        }
        part.M.push(mi < 0 ? 255 : mi);
      }
    }
  }
  return [...parts.values()].filter((p) => p.M.length);
}

// transform (yaw, scale), stand on y = 0, centre x/z on the bounding box; weld into wedges
function normalise(part, A, scale) {
  const n = part.P.length / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), cy = Math.cos((A.yaw || 0) * Math.PI / 180), sy = Math.sin((A.yaw || 0) * Math.PI / 180);
  for (let i = 0; i < n; i++) {
    const x = part.P[i * 3], y = part.P[i * 3 + 1], z = part.P[i * 3 + 2];
    P[i * 3] = (x * cy + z * sy) * scale; P[i * 3 + 1] = y * scale; P[i * 3 + 2] = (-x * sy + z * cy) * scale;
    const nx = part.N[i * 3], nz = part.N[i * 3 + 2]; N[i * 3] = nx * cy + nz * sy; N[i * 3 + 1] = part.N[i * 3 + 1]; N[i * 3 + 2] = -nx * sy + nz * cy;
  }
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i * 3 + k]); mx[k] = Math.max(mx[k], P[i * 3 + k]); }
  const off = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] += off[k];
  // missing normals: smooth, area weighted, per position
  const hasN = N.some((v) => v !== 0);
  // weld identical corners into wedges
  const map = new Map(), pos = [], nrm = [], uv = [], idx = [];
  const q = 1 / Math.max(1e-6, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) * 1e-6);
  for (let i = 0; i < n; i++) {
    const m = part.M[(i / 3) | 0];
    const key = `${Math.round(P[i * 3] * q)},${Math.round(P[i * 3 + 1] * q)},${Math.round(P[i * 3 + 2] * q)},${Math.round(N[i * 3] * 1e3)},${Math.round(N[i * 3 + 1] * 1e3)},${Math.round(N[i * 3 + 2] * 1e3)},${Math.round(part.U[i * 2] * 1e5)},${Math.round(part.U[i * 2 + 1] * 1e5)},${m}`;
    let w = map.get(key);
    if (w === undefined) { w = pos.length / 3; map.set(key, w); pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); nrm.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); uv.push(part.U[i * 2], part.U[i * 2 + 1]); }
    idx.push(w);
  }
  const mesh = { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), uv: Float32Array.from(uv), idx: Uint32Array.from(idx), tmat: Uint8Array.from(part.M) };
  if (!hasN) smoothNormals(mesh);
  return mesh;
}
export function smoothNormals(mesh) {
  const nv = mesh.pos.length / 3, P = mesh.pos, acc = new Map(), key = (i) => `${P[i * 3].toFixed(5)},${P[i * 3 + 1].toFixed(5)},${P[i * 3 + 2].toFixed(5)}`;
  const fn = (a, b, c) => { const u = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], v = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  for (let t = 0; t < mesh.idx.length; t += 3) { const n = fn(mesh.idx[t], mesh.idx[t + 1], mesh.idx[t + 2]); for (let k = 0; k < 3; k++) { const kk = key(mesh.idx[t + k]); const a = acc.get(kk) || [0, 0, 0]; a[0] += n[0]; a[1] += n[1]; a[2] += n[2]; acc.set(kk, a); } }
  mesh.nrm = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) { const a = acc.get(key(i)) || [0, 1, 0], l = Math.hypot(...a) || 1; mesh.nrm[i * 3] = a[0] / l; mesh.nrm[i * 3 + 1] = a[1] / l; mesh.nrm[i * 3 + 2] = a[2] / l; }
}

// ---- binary: 'VMDL' v1 — see world/models.js decodeModel
function encode(mesh, slots) {
  const nv = mesh.pos.length / 3, nt = mesh.idx.length / 3;
  // sort triangles by slot
  const order = Array.from({ length: nt }, (_, i) => i).sort((a, b) => mesh.tmat[a] - mesh.tmat[b] || a - b);
  const groups = []; for (const t of order) { const s = mesh.tmat[t], g = groups[groups.length - 1]; if (g && g.slot === s) g.count++; else groups.push({ slot: s, start: groups.reduce((a, x) => a + x.count, 0), count: 1 }); }
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], umn = [1e9, 1e9], umx = [-1e9, -1e9];
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], mesh.pos[i * 3 + k]); mx[k] = Math.max(mx[k], mesh.pos[i * 3 + k]); } for (let k = 0; k < 2; k++) { umn[k] = Math.min(umn[k], mesh.uv[i * 2 + k]); umx[k] = Math.max(umx[k], mesh.uv[i * 2 + k]); } }
  const big = nv > 65535, hdr = 4 * 4 + 4 * 10 + groups.length * 12;
  const size = hdr + nv * 6 + nv * 4 + nv * 4 + nt * 3 * (big ? 4 : 2);
  const buf = Buffer.alloc(size + 4); let o = 0;
  buf.write('VMDL', 0, 'latin1'); o = 4; buf.writeUInt32LE(1, o); o += 4; buf.writeUInt32LE(nv, o); o += 4; buf.writeUInt32LE(nt, o); o += 4;
  for (const v of [...mn, ...mx, ...umn, ...umx]) { buf.writeFloatLE(v, o); o += 4; }
  buf.writeUInt32LE(groups.length, o); o += 4;
  for (const g of groups) { buf.writeUInt32LE(g.slot, o); buf.writeUInt32LE(g.start, o + 4); buf.writeUInt32LE(g.count, o + 8); o += 12; }
  const qp = (v, k) => Math.round((v - mn[k]) / Math.max(1e-9, mx[k] - mn[k]) * 65535), qu = (v, k) => Math.round((v - umn[k]) / Math.max(1e-9, umx[k] - umn[k]) * 65535);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { buf.writeUInt16LE(qp(mesh.pos[i * 3 + k], k), o); o += 2; }
  for (let i = 0; i < nv; i++) { const l = Math.hypot(mesh.nrm[i * 3], mesh.nrm[i * 3 + 1], mesh.nrm[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { buf.writeInt8(Math.max(-127, Math.min(127, Math.round(mesh.nrm[i * 3 + k] / l * 127))), o); o++; } buf.writeInt8(0, o); o++; }
  for (let i = 0; i < nv; i++) for (let k = 0; k < 2; k++) { buf.writeUInt16LE(qu(mesh.uv[i * 2 + k], k), o); o += 2; }
  for (const t of order) for (let k = 0; k < 3; k++) { const v = mesh.idx[t * 3 + k]; if (big) { buf.writeUInt32LE(v, o); o += 4; } else { buf.writeUInt16LE(v, o); o += 2; } }
  return { buf: buf.subarray(0, o), bounds: [...mn, ...mx], uvRange: [...umn, ...umx], groups };
}

// ------------------------------------------------------------------------------------------------ textures
const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
function pushPull(img, solid) {   // fill the colour of non-solid texels from solid neighbours (no dark halos in mips)
  const { w, h, data } = img; const levels = [];
  let W = new Float32Array(w * h), C = new Float32Array(w * h * 3), lw = w, lh = h;
  for (let i = 0; i < w * h; i++) if (solid[i]) { W[i] = 1; for (let c = 0; c < 3; c++) C[i * 3 + c] = data[i * 4 + c]; }
  levels.push({ W, C, w: lw, h: lh });
  while (lw > 1 || lh > 1) {
    const nw = Math.max(1, lw >> 1), nh = Math.max(1, lh >> 1), W2 = new Float32Array(nw * nh), C2 = new Float32Array(nw * nh * 3), L = levels[levels.length - 1];
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let sw = 0; const s = [0, 0, 0]; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const q = Math.min(lh - 1, y * 2 + j) * lw + Math.min(lw - 1, x * 2 + i); sw += L.W[q]; for (let c = 0; c < 3; c++) s[c] += L.C[q * 3 + c]; } const o = y * nw + x, k = sw > 1 ? 1 / sw : 1; W2[o] = Math.min(1, sw); for (let c = 0; c < 3; c++) C2[o * 3 + c] = s[c] * k; }
    levels.push({ W: W2, C: C2, w: nw, h: nh }); lw = nw; lh = nh;
  }
  for (let l = levels.length - 2; l >= 0; l--) { const F = levels[l], L = levels[l + 1]; for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const o = y * F.w + x, wf = F.W[o]; if (wf >= 1) continue; const q = Math.min(L.h - 1, y >> 1) * L.w + Math.min(L.w - 1, x >> 1), pw = L.W[q] > 0 ? 1 / L.W[q] : 0, k = 1 - wf; for (let c = 0; c < 3; c++) F.C[o * 3 + c] += k * L.C[q * 3 + c] * pw; F.W[o] = 1; } }
  for (let i = 0; i < w * h; i++) if (!solid[i]) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(levels[0].C[i * 3 + c]);
}
function texSlot(G, A, mi, alphaFile) {
  const m = G.materials[mi], px = A.px, dir = path.join(root, 'tex/models', A.src || A.id, 'm' + mi); fs.mkdirSync(dir, { recursive: true });
  const img = (ref) => (ref && ref.image !== undefined ? G.images[ref.image] : null);
  const load = (ref) => { const im = img(ref); if (!im) return null; return resize(readImage(im.file ? im.file : im, px), px, px); };
  const D = load(m.base) || { w: px, h: px, data: new Uint8Array(px * px * 4).fill(255) };
  const bf = m.baseFactor; if (bf.some((v, i) => i < 3 && Math.abs(v - 1) > 1e-3)) for (let i = 0; i < px * px; i++) for (let c = 0; c < 3; c++) D.data[i * 4 + c] = Math.round(255 * Math.pow(Math.min(1, s2l(D.data[i * 4 + c]) * bf[c]), 1 / 2.2));
  const alpha = m.alphaMode === 'MASK';
  let Aimg = null;
  if (alpha) {
    const bi = img(m.base);
    // alpha from the base colour image if it has one (PNG), else the asset's separate alpha map
    if (bi && /png/.test(bi.mime || bi.file || '')) { Aimg = { w: px, h: px, data: new Uint8Array(px * px * 4) }; for (let i = 0; i < px * px; i++) Aimg.data[i * 4] = D.data[i * 4 + 3]; }
    if ((!Aimg || Aimg.data.every((v, i) => i % 4 || v === 255)) && alphaFile) Aimg = resize(readImage(alphaFile, px), px, px);
  }
  const N = load(m.normal), MR = load(m.mr), OC = load(m.occ);
  const mrIsArm = !!(img(m.mr)?.file && /_arm_/.test(img(m.mr).file));
  const nOut = new Uint8Array(px * px * 4), armOut = new Uint8Array(px * px * 4);
  let ar = 0, ag = 0, ab = 0, aw = 0, metal = 0; const solid = new Uint8Array(px * px);
  for (let i = 0; i < px * px; i++) {
    const o = i * 4;
    nOut[o] = N ? N.data[o] : 128; nOut[o + 1] = N ? 255 - N.data[o + 1] : 128; nOut[o + 2] = N ? N.data[o + 2] : 255;   // green flipped: +g = +v (down the image)
    const ao = OC ? OC.data[o] : MR && mrIsArm ? MR.data[o] : 255;
    armOut[o] = ao; armOut[o + 1] = Math.round((MR ? MR.data[o + 1] : 255) * m.roughness); armOut[o + 2] = Math.round((MR ? MR.data[o + 2] : 255) * m.metallic);
    const a = Aimg ? Aimg.data[o] : 255; solid[i] = a >= 128 ? 1 : 0;
    if (a >= 128) { ar += s2l(D.data[o]); ag += s2l(D.data[o + 1]); ab += s2l(D.data[o + 2]); aw++; metal += armOut[o + 2] / 255; }
  }
  if (Aimg) pushPull(D, solid);
  writeJPG(path.join(dir, 'd.jpg'), px, px, D.data, 88);
  writeJPG(path.join(dir, 'n.jpg'), px, px, nOut, 90);
  writeJPG(path.join(dir, 'arm.jpg'), px, px, armOut, 85);
  if (Aimg) writePNG(path.join(dir, 'a.png'), px, px, Aimg.data, 1);
  aw = Math.max(1, aw);
  return { name: m.name, tex: path.relative(path.join(root, 'tex/models'), dir), px, alpha, albedo: [ar / aw, ag / aw, ab / aw].map((v) => +v.toFixed(4)), metal: +(metal / aw).toFixed(3), D, A: Aimg };
}

// ------------------------------------------------------------------------------------------------ preview
function preview(file, mesh, slotTex) {
  const S = 360, W = S * 3, H = S, img = new Uint8Array(W * H * 4).fill(0), zb = new Float32Array(W * H).fill(1e9);
  for (let i = 0; i < W * H; i++) { img[i * 4] = 46; img[i * 4 + 1] = 52; img[i * 4 + 2] = 60; img[i * 4 + 3] = 255; }
  const P = mesh.pos, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length / 3; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i * 3 + k]); mx[k] = Math.max(mx[k], P[i * 3 + k]); }
  const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) * 1.08, c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const L = [0.45, 0.6, 0.66], Ll = Math.hypot(...L);
  // views: front (camera on +z looking -z: x right, y up), right (camera on +x: -z right), top (camera above: x right, -z up... z down)
  const views = [(p) => [p[0], p[1], -p[2]], (p) => [-p[2], p[1], -p[0]], (p) => [p[0], -p[2], -p[1]]];
  views.forEach((V, vi) => {
    for (let t = 0; t < mesh.idx.length; t += 3) {
      const ids = [mesh.idx[t], mesh.idx[t + 1], mesh.idx[t + 2]], s = mesh.tmat[t / 3], tex = slotTex[s];
      const sp = ids.map((i) => { const v = V([P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]]); return [vi * S + S / 2 + v[0] / ext * S, S / 2 - v[1] / ext * S, v[2]]; });
      const x0 = Math.max(vi * S, Math.floor(Math.min(sp[0][0], sp[1][0], sp[2][0]))), x1 = Math.min(vi * S + S - 1, Math.ceil(Math.max(sp[0][0], sp[1][0], sp[2][0])));
      const y0 = Math.max(0, Math.floor(Math.min(sp[0][1], sp[1][1], sp[2][1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(sp[0][1], sp[1][1], sp[2][1])));
      const area = (sp[1][0] - sp[0][0]) * (sp[2][1] - sp[0][1]) - (sp[2][0] - sp[0][0]) * (sp[1][1] - sp[0][1]); if (Math.abs(area) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((sp[1][0] - px) * (sp[2][1] - py) - (sp[2][0] - px) * (sp[1][1] - py)) / area, w1 = ((sp[2][0] - px) * (sp[0][1] - py) - (sp[0][0] - px) * (sp[2][1] - py)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * sp[0][2] + w1 * sp[1][2] + w2 * sp[2][2], o = y * W + x; if (z >= zb[o]) continue;
        let r = 200, g = 200, b = 200;
        if (tex) { const u = ids.reduce((a, id, k) => a + [w0, w1, w2][k] * mesh.uv[id * 2], 0), v = ids.reduce((a, id, k) => a + [w0, w1, w2][k] * mesh.uv[id * 2 + 1], 0);
          const tx = Math.min(tex.D.w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * tex.D.w))), ty = Math.min(tex.D.h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * tex.D.h))), q = (ty * tex.D.w + tx) * 4;
          if (tex.A && tex.A.data[q] < 128) continue; r = tex.D.data[q]; g = tex.D.data[q + 1]; b = tex.D.data[q + 2]; }
        let nx = 0, ny = 0, nz = 0; ids.forEach((id, k) => { const w = [w0, w1, w2][k]; nx += w * mesh.nrm[id * 3]; ny += w * mesh.nrm[id * 3 + 1]; nz += w * mesh.nrm[id * 3 + 2]; });
        const nl = Math.hypot(nx, ny, nz) || 1, d = Math.abs(nx * L[0] + ny * L[1] + nz * L[2]) / nl / Ll, sh = 0.35 + 0.75 * d;
        zb[o] = z; img[o * 4] = Math.min(255, r * sh); img[o * 4 + 1] = Math.min(255, g * sh); img[o * 4 + 2] = Math.min(255, b * sh);
      }
    }
  });
  writePNG(file, W, H, img, 3);
}

// ------------------------------------------------------------------------------------------------ main
const want = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const indexFile = path.join(root, 'world/models/index.json');
const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
fs.mkdirSync(path.join(root, 'world/models'), { recursive: true });
if (PREVIEW) fs.mkdirSync(PREVIEW, { recursive: true });
for (const A of ASSETS) {
  const outIds = A.split ? Object.values(A.names) : [A.id];
  if (want.length && !want.includes(A.id) && !outIds.some((i) => want.includes(i))) continue;
  const t0 = Date.now(), src = path.join(RAW, A.src || A.id);
  const file = fs.existsSync(path.join(src, 'model.gltf')) ? path.join(src, 'model.gltf') : path.join(src, 'model.glb');
  const G = loadGltf(file), parts = gather(G, A);
  // scale: explicit, or from a target height of the whole asset
  let scale = A.scale || 1;
  if (A.height) { let y0 = 1e9, y1 = -1e9; for (const p of parts) for (let i = 1; i < p.P.length; i += 3) { y0 = Math.min(y0, p.P[i]); y1 = Math.max(y1, p.P[i]); } scale = A.height / (y1 - y0); }
  // textures: one set per material used
  const used = [...new Set(parts.flatMap((p) => p.M))].filter((m) => m !== 255).sort((a, b) => a - b);
  const alphaFile = ['alpha.png', 'alpha.jpg'].map((f) => path.join(src, f)).find((f) => fs.existsSync(f));
  const slots = {};
  for (const mi of used) {
    if (NOTEX && index[outIds[0]]?.slots) { const old = index[outIds[0]].slots.find((s) => s.mat === mi); if (old) { slots[mi] = { ...old }; continue; } }
    slots[mi] = texSlot(G, A, mi, alphaFile);
  }
  for (const part of parts) {
    let mesh = normalise(part, A, scale);
    const before = mesh.idx.length / 3;
    mesh = simplify(mesh, A.tris);
    const enc = encode(mesh, slots);
    fs.writeFileSync(path.join(root, 'world/models', part.id + '.bin'), enc.buf);
    const b = enc.bounds, uvr = enc.uvRange;
    const slotList = used.filter((mi) => mesh.tmat.includes(mi)).map((mi) => ({ mat: mi, name: slots[mi].name, tex: slots[mi].tex, px: slots[mi].px, alpha: slots[mi].alpha, albedo: slots[mi].albedo, metal: slots[mi].metal }));
    index[part.id] = {
      src: A.src || A.id, kind: A.kind, desc: A.desc, size: [b[3] - b[0], b[4] - b[1], b[5] - b[2]].map((v) => +v.toFixed(3)), bounds: b.map((v) => +v.toFixed(4)),
      tris: mesh.idx.length / 3, verts: mesh.pos.length / 3, srcTris: before, alpha: slotList.some((s) => s.alpha), uvRepeat: uvr[0] < -0.002 || uvr[1] < -0.002 || uvr[2] > 1.002 || uvr[3] > 1.002,
      slots: slotList, front: '+z', bytes: enc.buf.length, url: A.url, license: A.license || 'CC0 (Poly Haven)', author: A.author || null,
    };
    console.log(`${part.id}: ${before} -> ${mesh.idx.length / 3} tris, ${mesh.pos.length / 3} verts, size ${index[part.id].size.join(' x ')} m, ${(enc.buf.length / 1024).toFixed(0)} KB (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    if (PREVIEW) preview(path.join(PREVIEW, part.id + '.png'), mesh, Object.fromEntries(used.map((mi) => [mi, slots[mi].D ? slots[mi] : null])));
  }
}
// authors from the downloaded Poly Haven info records
for (const [id, e] of Object.entries(index)) {
  if (e.author) continue; const f = path.join(RAW, e.src, 'info.json');
  if (fs.existsSync(f)) { try { e.author = Object.keys(JSON.parse(fs.readFileSync(f, 'utf8')).authors || {}).join(', ') || null; } catch (err) { /* keep null */ } }
}
fs.writeFileSync(indexFile, JSON.stringify(Object.fromEntries(Object.keys(index).sort().map((k) => [k, index[k]])), null, 1));
cleanupTmp();
