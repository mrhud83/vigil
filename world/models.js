// world/models.js — photo-scanned models for zone builders (Node, build time only). Exposed to zones as lib.models.
// The meshes come from tools/prep-model.mjs (world/models/<id>.bin + index.json); README: world/models/README.md.
//
//   place(b, src, o)          emit a model (or a fracture piece) into the builder. Returns { bounds, top, scale, piece }.
//   fracture(src, o)          → pieces [{ id, src, size, bounds, centre, capDir, … }] each a closed solid (rough caps)
//   erode(src, o)             → a copy with chunks knocked off (nose, fingers, corners) — same API as a piece
//   scatterChips(b, src, o)   small broken chips of the model's stone around a spot
//   scatter(b, ids, o)        plant / strew many models over a region or a list of points
//   info(id), ids(kind?)      index entries
// Conventions: metres, +y up; a model's origin is the centre of its footprint on the ground (y = 0) and its front faces +z.
// Angles (yaw, pitch, roll) are RADIANS, like kit.js. Textured models keep their own UV-mapped photo texture; a `mat`
// option replaces it with one of the engine's tiling materials (box-projected UVs in the model's own frame).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { GROUP, FLAG, rng } from './kit.js';
import { MAT, MATS } from './defs.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'models');
export const INDEX = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
export const MAX_SLOTS = 64;           // model texture slots per build (uniform array size in src/shaders.js)
export const MODEL_MAT = 128;          // opaque vertices with mat >= 128 sample model texture slot (mat - 128)
export const CUTOUT_U = 4;             // cutout vertices: u = 4 * (slot + 1) + u_local selects a model texture slot
const CAP = 255, REBAR = 254;          // per-triangle slot codes for fracture caps and rebar

export const info = (id) => { const e = INDEX[id]; if (!e) throw new Error('models: unknown model ' + id); return e; };
export const ids = (kind) => Object.keys(INDEX).filter((k) => !kind || INDEX[k].kind === kind);

// ---------------------------------------------------------------------------------------------- texture slots
const SLOTS = [], SLOT_OF = new Map();
function slotOf(s, repeat) {
  let i = SLOT_OF.get(s.tex);
  if (i === undefined) {
    if (SLOTS.length >= MAX_SLOTS) throw new Error('models: more than ' + MAX_SLOTS + ' model textures in one build');
    i = SLOTS.length; SLOT_OF.set(s.tex, i); SLOTS.push({ tex: s.tex, px: s.px, alpha: !!s.alpha, repeat: !!repeat, albedo: s.albedo, metal: s.metal || 0 });
  } else if (repeat) SLOTS[i].repeat = true;
  return i;
}
// for tools/build.mjs: the texture slots used by this build (index = slot), and the path-tracer albedo of a slot
export const textureSlots = () => SLOTS.map((s) => ({ ...s }));
export const slotAlbedo = (slot) => SLOTS[slot]?.albedo || [0.3, 0.3, 0.3];
// deterministic atlas layout: power-of-two squares packed into square pages. Sizes are fractions of a page whose
// side is 2048 px at the default texture quality (1024 on phones), so one layout serves every quality level.
export function packSlots(slots = SLOTS, pagePx = 2048) {
  const order = slots.map((s, i) => i).sort((a, b) => slots[b].px - slots[a].px || a - b), rects = new Array(slots.length);
  const pages = [];   // per page: free list of [x, y, size] (normalised)
  for (const i of order) {
    const sz = Math.min(1, slots[i].px / pagePx); let got = null;
    for (let p = 0; p < pages.length && !got; p++) got = take(pages[p], sz, p);
    if (!got) { pages.push([[0, 0, 1]]); got = take(pages[pages.length - 1], sz, pages.length - 1); }
    rects[i] = got;
  }
  return { pages: pages.length, rects };
  function take(free, sz, p) {
    free.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    const k = free.findIndex((f) => f[2] >= sz - 1e-9); if (k < 0) return null;
    let [x, y, s] = free.splice(k, 1)[0];
    while (s > sz + 1e-9) { s /= 2; free.push([x + s, y, s], [x, y + s, s], [x + s, y + s, s]); }
    return [p, x, y, sz];
  }
}

// ---------------------------------------------------------------------------------------------- meshes
const CACHE = new Map();
export function decodeModel(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== 'VMDL') throw new Error('models: bad file');
  let o = 8; const nv = dv.getUint32(o, true), nt = dv.getUint32(o + 4, true); o += 8;
  const f = []; for (let i = 0; i < 10; i++) { f.push(dv.getFloat32(o, true)); o += 4; }
  const [x0, y0, z0, x1, y1, z1, u0, v0, u1, v1] = f, ng = dv.getUint32(o, true); o += 4;
  const groups = []; for (let i = 0; i < ng; i++) { groups.push({ slot: dv.getUint32(o, true), start: dv.getUint32(o + 4, true), count: dv.getUint32(o + 8, true) }); o += 12; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(nt * 3), tslot = new Uint8Array(nt);
  const lo = [x0, y0, z0], ext = [x1 - x0, y1 - y0, z1 - z0];
  for (let i = 0; i < nv * 3; i++) { pos[i] = lo[i % 3] + dv.getUint16(o, true) / 65535 * ext[i % 3]; o += 2; }
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) nrm[i * 3 + k] = dv.getInt8(o + k) / 127; o += 4; }
  for (let i = 0; i < nv; i++) { uv[i * 2] = u0 + dv.getUint16(o, true) / 65535 * (u1 - u0); uv[i * 2 + 1] = v0 + dv.getUint16(o + 2, true) / 65535 * (v1 - v0); o += 4; }
  const big = nv > 65535;
  for (let i = 0; i < nt * 3; i++) { idx[i] = big ? dv.getUint32(o, true) : dv.getUint16(o, true); o += big ? 4 : 2; }
  for (const g of groups) tslot.fill(g.slot, g.start, g.start + g.count);
  return { pos, nrm, uv, idx, tslot };
}
// a model as a piece-like object: { id, src, mesh: { pos, nrm, uv, idx, tslot (index into info.slots | CAP | REBAR) } }
function model(id) {
  if (!CACHE.has(id)) {
    const e = info(id), m = decodeModel(fs.readFileSync(path.join(DIR, id + '.bin')));
    // per-triangle code → position in e.slots (the file stores the glTF material index)
    const byMat = new Map(e.slots.map((s, i) => [s.mat, i])); for (let t = 0; t < m.tslot.length; t++) m.tslot[t] = byMat.get(m.tslot[t]) ?? 0;
    CACHE.set(id, { id, src: id, mesh: m, bounds: e.bounds.slice(), cap: null });
  }
  return CACHE.get(id);
}
const asPiece = (src) => (typeof src === 'string' ? model(src) : src);
function boundsOf(pos) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], pos[i + k]); b[k + 3] = Math.max(b[k + 3], pos[i + k]); } return b; }

// ---------------------------------------------------------------------------------------------- small maths
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// 3x3 rotation matrices as row arrays [r0, r1, r2]
const rotY = (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rotX = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const rotZ = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const mm = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (A, v) => [dot(A[0], v), dot(A[1], v), dot(A[2], v)];
// rotation taking unit vector a onto unit vector b
function rotTo(a, b) {
  const v = cross(a, b), c = dot(a, b);
  if (c < -0.99999) { const p = Math.abs(a[0]) < 0.9 ? norm(cross(a, [1, 0, 0])) : norm(cross(a, [0, 1, 0])); return [0, 1, 2].map((i) => [0, 1, 2].map((j) => 2 * p[i] * p[j] - (i === j ? 1 : 0))); }
  const k = 1 / (1 + c), K = [[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]], K2 = mm(K, K);
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) + K[i][j] + K2[i][j] * k));
}
// value noise
function hash3(x, y, z, s) { let h = (x * 374761393 + y * 668265263 + z * 1442695041 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, z, s) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz); let r = 0;
  for (let k = 0; k < 8; k++) { const a = k & 1, b = (k >> 1) & 1, c = k >> 2; r += hash3(ix + a, iy + b, iz + c, s) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
  return r * 2 - 1;
}
const fbm = (x, y, z, s, oct = 4) => { let a = 0, f = 1, amp = 0.55; for (let i = 0; i < oct; i++) { a += vnoise(x * f, y * f, z * f, s + i * 31) * amp; f *= 2.07; amp *= 0.5; } return a; };

// ---------------------------------------------------------------------------------------------- materials of a piece
function capStyle(p, o = {}) {
  const e = INDEX[p.src];
  const mat = o.capMat ?? p.cap?.mat ?? o.mat ?? MAT.CONCRETE_ROUGH;
  let tint = o.capTint ?? p.cap?.tint;
  if (!tint) {
    // fresh fracture: the model's average colour, a little lighter, expressed as a tint of the cap material
    const al = o.mat !== undefined ? MATS[o.mat].albedo.map((v, i) => v * (o.tint?.[i] ?? 1)) : (e.slots[0]?.albedo || [0.4, 0.4, 0.4]);
    tint = al.map((v, i) => Math.max(0.15, Math.min(2, (v * 1.25 + 0.02) / MATS[mat].albedo[i])));
  }
  return { mat, tint };
}

// ---------------------------------------------------------------------------------------------- place
/**
 * place(b, src, o) — src: model id or a piece from fracture() / erode().
 *  o.at [x,y,z] (default origin, in the builder's current local space) · o.yaw / o.pitch / o.roll (radians)
 *  o.scale number | [sx,sy,sz] · o.height metres (uniform scale to this height; overrides scale)
 *  o.rest 'up' | 'cap' | 'side' | 'left' | 'front' | 'back' | [dx,dy,dz]: turn the piece so that this local direction points
 *         down before yaw (cap = its fracture face down, side = lying on its right side …) and sit it on y = 0. o.sink metres.
 *  o.mat MAT.X → use this tiling material instead of the photo texture (box-projected UVs); o.tint [r,g,b] multiplies.
 *  o.capMat / o.capTint fracture faces · o.collide true | 'box' (one box) | false · o.wind 0..2 (plants) · o.cast false = no shadow
 * returns { bounds: world AABB [x0,y0,z0,x1,y1,z1], top, scale }
 */
export function place(b, src, o = {}) {
  const p = asPiece(src), e = info(p.src), m = p.mesh, pos = m.pos;
  // 1. rest pose (rotation about the piece's own bounding box centre), then sit on y = 0
  let R0 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const rest = o.rest ?? 'up', nv = pos.length / 3, L = new Float32Array(nv * 3);
  if (rest === 'up') {
    // as modelled: a whole model stands on y = 0 at its footprint centre; a piece stays exactly where it was in the model
    for (let i = 0; i < nv; i++) { L[i * 3] = pos[i * 3]; L[i * 3 + 1] = pos[i * 3 + 1] - (o.sink || 0); L[i * 3 + 2] = pos[i * 3 + 2]; }
  } else {
    const dirs = { cap: p.capDir || [0, -1, 0], upright: [0, -1, 0], side: [1, 0, 0], left: [-1, 0, 0], front: [0, 0, 1], back: [0, 0, -1], top: [0, 1, 0] };
    const d = Array.isArray(rest) ? norm(rest) : dirs[rest]; if (!d) throw new Error('models.place: rest ' + rest);
    R0 = rotTo(norm(d), [0, -1, 0]);
    // turn about the bounding-box centre, then re-centre on the new footprint and sit on y = 0
    const pb = p.bounds, cx = (pb[0] + pb[3]) / 2, cz = (pb[2] + pb[5]) / 2, cy = (pb[1] + pb[4]) / 2;
    let ymin = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < nv; i++) { const q = mv(R0, [pos[i * 3] - cx, pos[i * 3 + 1] - cy, pos[i * 3 + 2] - cz]); L[i * 3] = q[0]; L[i * 3 + 1] = q[1]; L[i * 3 + 2] = q[2]; ymin = Math.min(ymin, q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
    const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2;
    for (let i = 0; i < nv; i++) { L[i * 3] -= ox; L[i * 3 + 1] -= ymin + (o.sink || 0); L[i * 3 + 2] -= oz; }
  }
  // 2. scale, roll / pitch / yaw, translate
  const h = Math.max(1e-6, boundsOf(L)[4]);
  const S = o.height ? [o.height / h, o.height / h, o.height / h] : Array.isArray(o.scale) ? o.scale : [o.scale ?? 1, o.scale ?? 1, o.scale ?? 1];
  const R = mm(rotY(o.yaw || 0), mm(rotX(o.pitch || 0), rotZ(o.roll || 0))), at = o.at || [0, 0, 0];
  const NR = mm(R, mm([[1 / S[0], 0, 0], [0, 1 / S[1], 0], [0, 0, 1 / S[2]]], R0));   // normals: inverse transpose of R · S · R0
  const mirror = (S[0] * S[1] * S[2] < 0) !== b._flip();
  const W = new Float32Array(nv * 3), Wn = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const q = mv(R, [L[i * 3] * S[0], L[i * 3 + 1] * S[1], L[i * 3 + 2] * S[2]]), w = b.xf([q[0] + at[0], q[1] + at[1], q[2] + at[2]]);
    W[i * 3] = w[0]; W[i * 3 + 1] = w[1]; W[i * 3 + 2] = w[2];
    const n = b._nrm(norm(mv(NR, [m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2]]))); Wn[i * 3] = n[0]; Wn[i * 3 + 1] = n[1]; Wn[i * 3 + 2] = n[2];
  }
  // 3. emit
  const cap = capStyle(p, o), tint = o.tint || [1, 1, 1], zone = b._zone ?? 0, untextured = o.mat !== undefined;
  const rep = !!e.uvRepeat, slotIds = e.slots.map((s) => (untextured && !s.alpha ? -1 : slotOf(s, rep)));
  const sc = Math.cbrt(S[0] * S[1] * S[2]), wind = o.wind ?? 1, hgt = h * S[1];
  const tq = (v) => Math.max(0, Math.min(255, Math.round(v * 127.5)));
  const fn = (a, c, d) => norm(cross(sub([W[c * 3], W[c * 3 + 1], W[c * 3 + 2]], [W[a * 3], W[a * 3 + 1], W[a * 3 + 2]]), sub([W[d * 3], W[d * 3 + 1], W[d * 3 + 2]], [W[a * 3], W[a * 3 + 1], W[a * 3 + 2]])));
  const nt = m.idx.length / 3, gO = b.groups[GROUP.OPAQUE], gC = b.groups[GROUP.CUTOUT];
  const cast = o.cast === false ? FLAG.NOCAST : 0;
  for (let t = 0; t < nt; t++) {
    const code = m.tslot[t], vi = mirror ? [m.idx[t * 3], m.idx[t * 3 + 2], m.idx[t * 3 + 1]] : [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]];
    const isCap = code === CAP || code === REBAR, s = isCap ? null : e.slots[code], slot = isCap ? -1 : slotIds[code];
    if (s && s.alpha) {
      // plant leaves → cutout group: two-sided alpha test, wind weight grows with height above the root
      for (const i of vi) {
        const hh = Math.max(0, (L[i * 3 + 1]) * S[1]), w = Math.min(255, 255 * wind * Math.min(1, Math.pow(hh / Math.max(0.25, hgt), 1.2) * Math.min(1, hgt / 0.6 + 0.35)));
        const u = Math.min(1, Math.max(0, m.uv[i * 2])), v = Math.min(1, Math.max(0, m.uv[i * 2 + 1]));
        gC.v.push(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], Wn[i * 3], Wn[i * 3 + 1], Wn[i * 3 + 2], CUTOUT_U * (slot + 1) + u, v, w, tint[0], tint[1], tint[2]);
      }
      gC.f.push(FLAG.FOLIAGE | cast); gC.t.push(1); gC.z.push(zone); gC.c.push(-1);
      continue;
    }
    let mat, tn = tint, uvs = null, flat = null;
    if (isCap || slot < 0) {
      // tiling material, UVs box-projected per face in the piece's own (scaled) frame so the stone pattern runs across breaks
      mat = isCap ? (code === REBAR ? MAT.RUST_STEEL : cap.mat) : o.mat; tn = isCap ? (code === REBAR ? [1, 1, 1] : cap.tint) : tint;
      const a = vi.map((i) => [pos[i * 3] * S[0], pos[i * 3 + 1] * S[1], pos[i * 3 + 2] * S[2]]), n = cross(sub(a[1], a[0]), sub(a[2], a[0]));
      const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      uvs = a.map((q) => (ay >= ax && ay >= az ? [q[0], q[2]] : ax >= az ? [q[2], q[1]] : [q[0], q[1]]));
      if (isCap) flat = fn(vi[0], vi[1], vi[2]);
    } else mat = MODEL_MAT + slot;
    for (let k = 0; k < 3; k++) {
      const i = vi[k], nn = flat || [Wn[i * 3], Wn[i * 3 + 1], Wn[i * 3 + 2]], uv = uvs ? uvs[k] : [m.uv[i * 2], m.uv[i * 2 + 1]];
      gO.v.push(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], nn[0], nn[1], nn[2], uv[0], uv[1], mat, tn[0], tn[1], tn[2]);
    }
    gO.f.push(FLAG.VLIT | FLAG.NOTESS | cast); gO.t.push(1); gO.z.push(zone); gO.c.push(-1);
  }
  const wb = boundsOf(W);
  // 4. collision: one box per horizontal band, so a figure on a plinth does not block like a crate
  if (o.collide) {
    const bands = o.collide === 'box' ? 1 : Math.max(1, Math.min(4, Math.round((wb[4] - wb[1]) / 0.6)));
    for (let k = 0; k < bands; k++) {
      const ya = wb[1] + (wb[4] - wb[1]) * k / bands, yb = wb[1] + (wb[4] - wb[1]) * (k + 1) / bands; let c = [1e9, 1e9, -1e9, -1e9];
      for (let i = 0; i < nv; i++) { const y = W[i * 3 + 1]; if (y < ya - 0.02 || y > yb + 0.02) continue; c = [Math.min(c[0], W[i * 3]), Math.min(c[1], W[i * 3 + 2]), Math.max(c[2], W[i * 3]), Math.max(c[3], W[i * 3 + 2])]; }
      if (c[0] > c[2]) continue; const sx = (c[2] - c[0]) * 0.06, sz = (c[3] - c[1]) * 0.06;
      b.colliders.push([c[0] + sx, c[1] + sz, c[2] - sx, c[3] - sz, ya, yb]);
    }
  }
  return { bounds: wb, top: wb[4], scale: sc };
}

// ---------------------------------------------------------------------------------------------- fracture
/**
 * fracture(src, o) → pieces. src: model id or a piece. o:
 *   planes: [{ p:[x,y,z], n:[x,y,z], jag, freq }]  cutting surfaces in the model's frame (metres, before scaling);
 *           jag = amplitude of the fracture relief in metres (default 4 % of the model size), freq = waves per metre
 *   or { seed, pieces }: random cuts (mostly diagonal / horizontal) until there are that many pieces
 *   capMat, capTint: material of the fracture faces (default: CONCRETE_ROUGH tinted like the model, a bit lighter)
 *   rebar: n — stubs of rusted rebar standing out of each fracture face of the larger part (cast concrete figures)
 *   minPiece: fraction of the triangles below which a loose fragment is dropped (default 0.004)
 * Each piece: { id, src, piece: true, mesh, bounds, size, centre, capDir (unit vector out through its main fracture face), tris }
 * Pieces keep the model's frame: place a piece with rest 'up' and the same at/yaw as the intact model and it sits exactly where
 * it was; give it rest: 'cap' / 'side' / … to lay it down somewhere else.
 */
export function fracture(src, o = {}) {
  const p0 = asPiece(src); let pieces = [{ mesh: cloneMesh(p0.mesh), caps: [] }];
  const b0 = p0.bounds, size = Math.max(b0[3] - b0[0], b0[4] - b0[1], b0[5] - b0[2]);
  const cut = (pc, pl, ci) => {
    const jag = pl.jag ?? size * 0.04, freq = pl.freq ?? 6 / size;
    const r = splitMesh(pc.mesh, pl.p, norm(pl.n), jag, freq, (o.seed ?? 7) + ci * 101, o.rebar || 0, size);
    if (!r) return [pc];
    const a = { mesh: r.a, caps: pc.caps.concat([norm(mul(pl.n, -1))]) }, bb = { mesh: r.b, caps: pc.caps.concat([norm(pl.n)]) };
    return [a, bb].filter((x) => x.mesh.idx.length);
  };
  if (o.planes) o.planes.forEach((pl, ci) => { pieces = pieces.flatMap((pc) => cut(pc, pl, ci)); pieces = pieces.flatMap(splitComponents); });
  else {
    const R = rng((o.seed ?? 1) * 7919 + 3), want = Math.max(2, o.pieces || 2); let ci = 0;
    while (pieces.length < want && ci < want * 4) {
      pieces.sort((a, b) => b.mesh.idx.length - a.mesh.idx.length);
      const pc = pieces.shift(), bb = boundsOf(pc.mesh.pos), c = [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2];
      const e = [bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]];
      const p = [c[0] + (R() - 0.5) * e[0] * 0.3, bb[1] + e[1] * (0.3 + R() * 0.45), c[2] + (R() - 0.5) * e[2] * 0.3];
      // tall pieces break across (tilted 10–45°), squat ones more steeply
      const tilt = e[1] > Math.max(e[0], e[2]) ? 0.18 + R() * 0.6 : 0.5 + R() * 0.7, az = R() * Math.PI * 2;
      const n = [Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az)];
      pieces.push(...cut(pc, { p, n }, ci++).flatMap(splitComponents));
    }
  }
  const total = pieces.reduce((a, x) => a + x.mesh.idx.length, 0), minT = (o.minPiece ?? 0.004) * total;
  pieces = pieces.filter((x) => x.mesh.idx.length >= Math.max(36, minT)).sort((a, b) => b.mesh.idx.length - a.mesh.idx.length);
  const style = capStyle(p0, o);
  return pieces.map((pc, k) => {
    const bb = boundsOf(pc.mesh.pos);
    const capDir = pc.caps.length ? norm(pc.caps.reduce((a, c) => add(a, c), [0, 0, 0])) : [0, -1, 0];
    return { id: (p0.id || p0.src) + '#' + k, src: p0.src, piece: true, mesh: pc.mesh, bounds: bb, size: [bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]], centre: [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2], capDir: len(capDir) > 0.1 ? capDir : pc.caps[0] || [0, -1, 0], tris: pc.mesh.idx.length / 3, cap: style };
  });
}
function cloneMesh(m) { return { pos: m.pos.slice(), nrm: m.nrm.slice(), uv: m.uv.slice(), idx: m.idx.slice(), tslot: m.tslot.slice() }; }

// split one mesh by the surface f(p) = dot(p - o, n) - h(p) = 0 (h: fbm relief), close both sides with a rough cap
function splitMesh(m, o, n, jag, freq, seed, rebar, size) {
  // plane basis
  const t1 = norm(Math.abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0])), t2 = cross(n, t1);
  const h = (u, v) => jag * (fbm(u * freq, v * freq, 0.37, seed, 4) + 0.35 * fbm(u * freq * 3.1, v * freq * 3.1, 1.7, seed + 5, 2));
  const P = m.pos, nv = P.length / 3, F = new Float64Array(nv);
  for (let i = 0; i < nv; i++) { const d = [P[i * 3] - o[0], P[i * 3 + 1] - o[1], P[i * 3 + 2] - o[2]]; F[i] = dot(d, n) - h(dot(d, t1), dot(d, t2)); if (Math.abs(F[i]) < 1e-7) F[i] = 1e-7; }
  let pos0 = 0, neg0 = 0; for (let i = 0; i < nv; i++) (F[i] > 0 ? pos0++ : neg0++);
  if (!pos0 || !neg0) return null;
  const A = newBuilder(), B = newBuilder(), segA = [];
  const vmapA = new Map(), vmapB = new Map(), cutV = new Map();
  const keyP = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`;
  const orig = (S, map, i) => { let k = map.get(i); if (k === undefined) { k = S.add([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2]], [m.uv[i * 2], m.uv[i * 2 + 1]]); map.set(i, k); } return k; };
  const lexLess = (i, j) => { for (let k = 0; k < 3; k++) { if (P[i * 3 + k] !== P[j * 3 + k]) return P[i * 3 + k] < P[j * 3 + k]; } return i < j; };
  // crossing point on edge i-j (computed in a canonical order so neighbours agree exactly)
  const cross0 = (i, j) => {
    const key = i < j ? i + '_' + j : j + '_' + i; let c = cutV.get(key); if (c) return c;
    const [a, b] = lexLess(i, j) ? [i, j] : [j, i], t = F[a] / (F[a] - F[b]);
    const p = [0, 1, 2].map((k) => P[a * 3 + k] + (P[b * 3 + k] - P[a * 3 + k]) * t), nn = norm([0, 1, 2].map((k) => m.nrm[a * 3 + k] + (m.nrm[b * 3 + k] - m.nrm[a * 3 + k]) * t)), uv = [0, 1].map((k) => m.uv[a * 2 + k] + (m.uv[b * 2 + k] - m.uv[a * 2 + k]) * t);
    c = { p, n: nn, uv, ka: A.add(p, nn, uv), kb: B.add(p, nn, uv), key: keyP(p) }; cutV.set(key, c); return c;
  };
  const nt = m.idx.length / 3;
  for (let t = 0; t < nt; t++) {
    const v = [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]], s = v.map((i) => F[i] > 0), sl = m.tslot[t];
    if (s[0] === s[1] && s[1] === s[2]) { const S = s[0] ? A : B, map = s[0] ? vmapA : vmapB; S.tri(orig(S, map, v[0]), orig(S, map, v[1]), orig(S, map, v[2]), sl); continue; }
    // rotate so v[0] is the lone vertex
    let r = s[0] !== s[1] && s[0] !== s[2] ? 0 : s[1] !== s[0] && s[1] !== s[2] ? 1 : 2;
    const a = v[r], b = v[(r + 1) % 3], c = v[(r + 2) % 3], lone = F[a] > 0;
    const pab = cross0(a, b), pac = cross0(a, c);
    const L = lone ? A : B, Lm = lone ? vmapA : vmapB, O = lone ? B : A, Om = lone ? vmapB : vmapA;
    const kab = (S, x) => (S === A ? x.ka : x.kb);
    L.tri(orig(L, Lm, a), kab(L, pab), kab(L, pac), sl);
    O.tri(kab(O, pab), orig(O, Om, b), orig(O, Om, c), sl);
    O.tri(kab(O, pab), orig(O, Om, c), kab(O, pac), sl);
    // boundary segment of A, oriented along A's surface boundary
    if (lone) segA.push([pab, pac]); else segA.push([pac, pab]);
  }
  // cap: chain the cut segments into loops (by position), triangulate in the plane, refine, give it relief
  const loops = chainLoops(segA);
  if (!loops.length) return { a: A.done(), b: B.done() };
  const to2 = (p) => { const d = sub(p, o); return [dot(d, t1), dot(d, t2)]; };
  const capT = triangulateLoops(loops.map((l) => l.map((c) => ({ c, q: to2(c.p) }))));
  const capSize = Math.max(...loops.flat().map((c) => len(sub(c.p, loops[0][0].p))), 0.01);
  let area2 = 0; for (const [a, b2, c] of capT) { const u = sub(b2.p, a.p), v = sub(c.p, a.p); area2 += len(cross(u, v)) / 2; }
  const maxE = Math.max(0.006, Math.min(capSize / 8, size / 30), Math.sqrt(area2 / 700) * 1.5);   // about a thousand cap triangles at most
  const bseg = loops.flatMap((l) => l.map((c, i) => [to2(c.p), to2(l[(i + 1) % l.length].p)]));
  const distB = (q) => { let d = 1e9; for (const [a, b] of bseg) { const ab = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1] + 1e-12))); d = Math.min(d, Math.hypot(q[0] - a[0] - ab[0] * t, q[1] - a[1] - ab[1] * t)); } return d; };
  // refine: (1) Delaunay edge flips in the plane turn the ear-clipped fan into well-shaped triangles, (2) conforming
  // red/green splits of every interior edge longer than maxE; boundary edges are shared with the cut surface and stay whole
  const capP = [], capQ = [], edgeMid = new Map();
  const pid = (c) => { if (c.ci === undefined) { c.ci = capP.length; capP.push(c.p); capQ.push(to2(c.p)); } return c.ci; };
  let tris = capT.map(([a, b, c]) => [pid(a), pid(b), pid(c)]);
  const ek = (x, y) => (x < y ? x + '_' + y : y + '_' + x);
  const bEdge = new Set(); for (const l of loops) l.forEach((c, i) => bEdge.add(ek(pid(c), pid(l[(i + 1) % l.length]))));
  const nB = capP.length;   // every point so far lies on the boundary
  const cr2 = (a, b, c) => (capQ[b][0] - capQ[a][0]) * (capQ[c][1] - capQ[a][1]) - (capQ[b][1] - capQ[a][1]) * (capQ[c][0] - capQ[a][0]);
  tris = tris.map((t) => (cr2(t[0], t[1], t[2]) < 0 ? [t[0], t[2], t[1]] : t));   // all counter-clockwise in the plane
  const inCirc = (a, b, c, d) => {
    const [ax, ay] = [capQ[a][0] - capQ[d][0], capQ[a][1] - capQ[d][1]], [bx, by] = [capQ[b][0] - capQ[d][0], capQ[b][1] - capQ[d][1]], [cx, cy] = [capQ[c][0] - capQ[d][0], capQ[c][1] - capQ[d][1]];
    return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 1e-18;
  };
  const flipAll = () => { for (let pass = 0; pass < 200; pass++) {
    const E = new Map(); tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const key = ek(t[k], t[(k + 1) % 3]); if (!E.has(key)) E.set(key, []); E.get(key).push([i, k]); } });
    let flips = 0; const dirty = new Set();
    for (const [key, uses] of E) {
      if (uses.length !== 2 || bEdge.has(key)) continue;
      const [[i, k], [j, l]] = uses; if (dirty.has(i) || dirty.has(j)) continue;
      const T = tris[i], Q = tris[j], p = T[k], q = T[(k + 1) % 3], r = T[(k + 2) % 3], dd = Q[(l + 2) % 3];
      if (!inCirc(p, q, r, dd)) continue;
      if (cr2(r, p, dd) <= 1e-14 || cr2(dd, q, r) <= 1e-14) continue;   // the quad must be convex
      tris[i] = [r, p, dd]; tris[j] = [dd, q, r]; dirty.add(i); dirty.add(j); flips++;
    }
    if (!flips) break;
  } };
  flipAll();
  // Steiner points: a jittered grid of interior points (with the fracture relief), then Delaunay again
  const rough = (q) => jag * 0.22 * fbm(q[0] * 40 / size + 3.1, q[1] * 40 / size, 2.9, seed + 11, 3);
  const surf = (q, fade) => add(add(add(o, mul(t1, q[0])), mul(t2, q[1])), mul(n, h(q[0], q[1]) + rough(q) * fade));
  {
    let lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const q of capQ) { lo = [Math.min(lo[0], q[0]), Math.min(lo[1], q[1])]; hi = [Math.max(hi[0], q[0]), Math.max(hi[1], q[1])]; }
    const st = maxE * 0.9, Rj = rng(seed * 3 + 1);
    for (let y = lo[1] + st * 0.5; y < hi[1]; y += st * 0.866) for (let x = lo[0] + st * (0.25 + 0.5 * (Math.round((y - lo[1]) / (st * 0.866)) & 1)); x < hi[0]; x += st) {
      const q = [x + (Rj() - 0.5) * st * 0.3, y + (Rj() - 0.5) * st * 0.3], db = distB(q); if (db < st * 0.55) continue;
      let ti = -1;
      for (let i = 0; i < tris.length && ti < 0; i++) { const [a, b2, c] = tris[i], w0 = (capQ[b2][0] - capQ[a][0]) * (q[1] - capQ[a][1]) - (capQ[b2][1] - capQ[a][1]) * (q[0] - capQ[a][0]), w1 = (capQ[c][0] - capQ[b2][0]) * (q[1] - capQ[b2][1]) - (capQ[c][1] - capQ[b2][1]) * (q[0] - capQ[b2][0]), w2 = (capQ[a][0] - capQ[c][0]) * (q[1] - capQ[c][1]) - (capQ[a][1] - capQ[c][1]) * (q[0] - capQ[c][0]); if (w0 > 1e-14 && w1 > 1e-14 && w2 > 1e-14) ti = i; }
      if (ti < 0) continue;   // outside the cross-section (or in a hole)
      const k = capP.length; capP.push(surf(q, Math.min(1, db / (maxE * 2.5)))); capQ.push(q);
      const [a, b2, c] = tris[ti]; tris[ti] = [a, b2, k]; tris.push([b2, c, k], [c, a, k]);
    }
    flipAll();
  }
  const midOf = (x, y) => {
    const key = ek(x, y); let mi = edgeMid.get(key);
    if (mi === undefined) { const q = [(capQ[x][0] + capQ[y][0]) / 2, (capQ[x][1] + capQ[y][1]) / 2]; mi = capP.length; capP.push(surf(q, Math.min(1, distB(q) / (maxE * 2.5)))); capQ.push(q); edgeMid.set(key, mi); }
    return mi;
  };
  for (let pass = 0; pass < 3 && tris.length < 2500; pass++) {   // leftovers only: long edges between boundary points
    const long = new Set();
    for (const t of tris) for (let k = 0; k < 3; k++) { const x = t[k], y = t[(k + 1) % 3], key = ek(x, y); if (!bEdge.has(key) && Math.hypot(capQ[x][0] - capQ[y][0], capQ[x][1] - capQ[y][1]) > maxE * 1.8) long.add(key); }
    if (!long.size) break;
    const nxt = [];
    for (const [a, b2, c] of tris) {
      const m = [long.has(ek(a, b2)), long.has(ek(b2, c)), long.has(ek(c, a))], cnt = m[0] + m[1] + m[2];
      if (!cnt) { nxt.push([a, b2, c]); continue; }
      if (cnt === 3) { const x = midOf(a, b2), y = midOf(b2, c), z = midOf(c, a); nxt.push([a, x, z], [x, b2, y], [z, y, c], [x, y, z]); continue; }
      // rotate so the pattern starts at edge 0
      let V = [a, b2, c], M2 = m; while (!(M2[0] && (cnt === 1 || M2[1] || (M2[2] && !M2[1])))) { V = [V[1], V[2], V[0]]; M2 = [M2[1], M2[2], M2[0]]; }
      if (cnt === 1) { const x = midOf(V[0], V[1]); nxt.push([V[0], x, V[2]], [x, V[1], V[2]]); continue; }
      if (M2[1]) { const x = midOf(V[0], V[1]), y = midOf(V[1], V[2]); nxt.push([x, V[1], y], [V[0], x, y], [V[0], y, V[2]]); continue; }
      { const x = midOf(V[0], V[1]), z = midOf(V[2], V[0]); nxt.push([V[0], x, z], [x, V[1], V[2]], [x, V[2], z]); }   // edges 0 and 2
    }
    tris = nxt;
  }
  // cap orientation: A's cap faces -n, B's +n
  const ka = capP.map((p) => A.add(p, mul(n, -1), [0, 0])), kb = capP.map((p) => B.add(p, n, [0, 0]));
  for (const [a, b2, c] of tris) {
    const up = cr2(a, b2, c) > 0;   // counter-clockwise in (t1, t2) = facing +n
    if (up) { A.tri(ka[a], ka[c], ka[b2], CAP); B.tri(kb[a], kb[b2], kb[c], CAP); } else { A.tri(ka[a], ka[b2], ka[c], CAP); B.tri(kb[a], kb[c], kb[b2], CAP); }
  }
  // rebar stubs out of the larger side's fracture face
  if (rebar > 0) {
    // stubs out of both faces of the break: the full count from the larger part, half from the smaller
    const R = rng(seed * 13 + 5), inner = capP.map((p, i) => i).filter((i) => i >= nB && distB(to2(capP[i])) > maxE * 1.5);
    const sides = A.ntri() >= B.ntri() ? [[A, mul(n, -1), rebar], [B, n, Math.ceil(rebar / 2)]] : [[B, n, rebar], [A, mul(n, -1), Math.ceil(rebar / 2)]];
    for (const [S, dir, cnt] of sides) for (let k = 0; k < cnt && inner.length; k++) {
      const c = capP[inner[Math.floor(R() * inner.length)]], r = size * 0.005 + 0.004, l = size * (0.03 + R() * 0.07), bend = norm(add(dir, mul(norm(cross(dir, [R() - 0.5, R() - 0.5, R() - 0.5])), 0.7 * R())));
      const pts = [sub(c, mul(dir, l * 0.3)), c, add(c, mul(dir, l * 0.55)), add(add(c, mul(dir, l * 0.55)), mul(bend, l * 0.45))];
      tubeInto(S, pts, r, REBAR);
    }
  }
  return { a: A.done(), b: B.done() };
}
function newBuilder() {
  const P = [], N = [], U = [], I = [], S = [];
  return {
    add(p, n, uv) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(uv[0], uv[1]); return P.length / 3 - 1; },
    tri(a, b, c, s) { I.push(a, b, c); S.push(s); },
    ntri: () => S.length,
    done: () => ({ pos: Float32Array.from(P), nrm: Float32Array.from(N), uv: Float32Array.from(U), idx: Uint32Array.from(I), tslot: Uint8Array.from(S) }),
  };
}
function tubeInto(S, pts, r, code) {
  const segs = 6, rings = [];
  for (let i = 0; i < pts.length; i++) {
    const t = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), a = norm(Math.abs(t[1]) < 0.9 ? cross(t, [0, 1, 0]) : cross(t, [1, 0, 0])), bb = cross(t, a), ring = [];
    for (let j = 0; j < segs; j++) { const ang = j / segs * Math.PI * 2, d = add(mul(a, Math.cos(ang)), mul(bb, Math.sin(ang))); ring.push(S.add(add(pts[i], mul(d, r)), d, [0, 0])); }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < segs; j++) { const a = rings[i][j], b = rings[i][(j + 1) % segs], c = rings[i + 1][(j + 1) % segs], d = rings[i + 1][j]; S.tri(a, c, b, code); S.tri(a, d, c, code); }
  const last = rings[rings.length - 1], tip = pts[pts.length - 1], tn = norm(sub(tip, pts[pts.length - 2])), ti = S.add(add(tip, mul(tn, r * 0.4)), tn, [0, 0]);
  for (let j = 0; j < segs; j++) S.tri(last[j], last[(j + 1) % segs], ti, code);
}
// segments [c0, c1] (crossing points) → closed loops of crossing points (by quantised position)
function chainLoops(segs) {
  const next = new Map(); for (const [a, b] of segs) { if (a.key === b.key) continue; if (!next.has(a.key)) next.set(a.key, []); next.get(a.key).push(b); }
  const byKey = new Map(); for (const [a, b] of segs) { byKey.set(a.key, a); byKey.set(b.key, b); }
  const used = new Set(), loops = [], open = [];
  for (const [a] of segs) {
    if (used.has(a.key) || !next.has(a.key)) continue;
    const loop = [a]; used.add(a.key); let cur = a, closed = false;
    for (let guard = 0; guard < 200000; guard++) {
      const cand = (next.get(cur.key) || []).find((x) => !used.has(x.key) || x.key === a.key);
      if (!cand) break; if (cand.key === a.key) { closed = true; break; }
      loop.push(cand); used.add(cand.key); cur = cand;
    }
    if (loop.length >= 3) (closed ? loops : open).push(loop);
  }
  // open chains (holes in a scan): join them end to start by proximity, then close
  while (open.length) {
    const l = open.shift(); let best = -1, bd = 1e9;
    for (let i = 0; i < open.length; i++) { const d = len(sub(l[l.length - 1].p, open[i][0].p)); if (d < bd) { bd = d; best = i; } }
    if (best >= 0 && bd < len(sub(l[l.length - 1].p, l[0].p))) { const m = open.splice(best, 1)[0]; open.unshift(l.concat(m)); } else loops.push(l);
  }
  return loops;
}
// ear clipping with hole bridging. loops: [[{c, q:[x,y]}]] → triangles of c's
function triangulateLoops(loops) {
  const area = (l) => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i].q, b = l[(i + 1) % l.length].q; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const inside = (pt, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i].q, b = l[j].q; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const L = loops.filter((l) => l.length >= 3 && Math.abs(area(l)) > 1e-12);
  const depth = L.map((l, i) => L.reduce((d, m, j) => d + (j !== i && inside(l[0].q, m) ? 1 : 0), 0));
  const out = [];
  L.forEach((outer, i) => {
    if (depth[i] % 2) return;
    let poly = area(outer) < 0 ? outer.slice().reverse() : outer.slice();
    const holes = L.filter((h, j) => depth[j] === depth[i] + 1 && inside(h[0].q, outer)).map((h) => (area(h) > 0 ? h.slice().reverse() : h.slice()));
    holes.sort((a, b) => Math.max(...b.map((x) => x.q[0])) - Math.max(...a.map((x) => x.q[0])));
    for (const hole of holes) {
      let hi = 0; hole.forEach((x, k) => { if (x.q[0] > hole[hi].q[0]) hi = k; });
      const hp = hole[hi].q; let bi = -1, bd = 1e18;
      poly.forEach((x, k) => { if (x.q[0] < hp[0] - 1e-12) return; const d = (x.q[0] - hp[0]) ** 2 + (x.q[1] - hp[1]) ** 2; if (d < bd) { bd = d; bi = k; } });
      if (bi < 0) poly.forEach((x, k) => { const d = (x.q[0] - hp[0]) ** 2 + (x.q[1] - hp[1]) ** 2; if (d < bd) { bd = d; bi = k; } });
      const hr = hole.slice(hi).concat(hole.slice(0, hi + 1));
      poly = poly.slice(0, bi + 1).concat(hr, poly.slice(bi));
    }
    out.push(...earcut(poly));
  });
  return out;
}
function earcut(poly) {
  const V = poly.slice(), out = [];
  const cr = (a, b, c) => (b.q[0] - a.q[0]) * (c.q[1] - a.q[1]) - (b.q[1] - a.q[1]) * (c.q[0] - a.q[0]);
  const inTri = (p, a, b, c) => cr(a, b, p) > 1e-14 && cr(b, c, p) > 1e-14 && cr(c, a, p) > 1e-14;
  let guard = V.length * V.length + 10;
  while (V.length > 3 && guard-- > 0) {
    let cut = false;
    for (let i = 0; i < V.length; i++) {
      const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length];
      if (cr(a, b, c) <= 1e-14) continue;
      let ok = true; for (const p of V) { if (p === a || p === b || p === c || p.c === a.c || p.c === b.c || p.c === c.c) continue; if (inTri(p, a, b, c)) { ok = false; break; } }
      if (!ok) continue; out.push([a.c, b.c, c.c]); V.splice(i, 1); cut = true; break;
    }
    if (!cut) { // degenerate / self-touching: fan the rest from the centroid-nearest vertex
      for (let i = 1; i < V.length - 1; i++) out.push([V[0].c, V[i].c, V[i + 1].c]); return out;
    }
  }
  if (V.length === 3) out.push([V[0].c, V[1].c, V[2].c]);
  return out;
}
// a mesh → its connected parts (by shared positions), each a { mesh, caps }
function splitComponents(pc) {
  const m = pc.mesh, nv = m.pos.length / 3, nt = m.idx.length / 3, parent = new Int32Array(nv).map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
  const pk = new Map(); for (let i = 0; i < nv; i++) { const k = `${Math.round(m.pos[i * 3] * 1e5)},${Math.round(m.pos[i * 3 + 1] * 1e5)},${Math.round(m.pos[i * 3 + 2] * 1e5)}`; const j = pk.get(k); if (j === undefined) pk.set(k, i); else uni(i, j); }
  for (let t = 0; t < nt; t++) { uni(m.idx[t * 3], m.idx[t * 3 + 1]); uni(m.idx[t * 3], m.idx[t * 3 + 2]); }
  const comp = new Map(); for (let t = 0; t < nt; t++) { const r = find(m.idx[t * 3]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(t); }
  if (comp.size <= 1) return [pc];
  // parts that interlock (a figure standing on a separately modelled base, a chain through a hand) stay together:
  // merge components whose bounding boxes overlap. Rebar stubs (separate tubes) stay with the biggest part.
  let parts = [...comp.values()].sort((a, b) => b.length - a.length);
  const bb = (ts) => { const r = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of ts) for (let j = 0; j < 3; j++) { const i = m.idx[t * 3 + j]; for (let k = 0; k < 3; k++) { const v = m.pos[i * 3 + k]; if (v < r[k]) r[k] = v; if (v > r[k + 3]) r[k + 3] = v; } } return r; };
  for (let merged = true; merged && parts.length > 1;) {
    merged = false; const B = parts.map(bb);
    outer: for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const a = B[i], c = B[j], e = 0.002, rebar = parts[j].every((t) => m.tslot[t] === REBAR);
      if (rebar || (a[0] < c[3] - e && c[0] < a[3] - e && a[1] < c[4] - e && c[1] < a[4] - e && a[2] < c[5] - e && c[2] < a[5] - e)) { parts[i] = parts[i].concat(parts[j]); parts.splice(j, 1); merged = true; break outer; }
    }
  }
  if (parts.length <= 1) return [pc];
  return parts.map((ts) => {
    const remap = new Map(), S = newBuilder();
    for (const t of ts) { const k = [0, 1, 2].map((j) => { const i = m.idx[t * 3 + j]; let r = remap.get(i); if (r === undefined) { r = S.add([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], [m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2]], [m.uv[i * 2], m.uv[i * 2 + 1]]); remap.set(i, r); } return r; }); S.tri(k[0], k[1], k[2], m.tslot[t]); }
    return { mesh: S.done(), caps: pc.caps };
  });
}

// ---------------------------------------------------------------------------------------------- erode
/**
 * erode(src, o) → a piece with chunks knocked off: the surface inside each (noise-shaped) sphere is pushed onto the sphere,
 * so the mesh stays closed; fully-bitten triangles become the fracture material.
 *   o.spots [{ at:[x,y,z] (model frame, metres), r }] and/or o.count (auto: picks protruding points — noses, fingers,
 *   corners, crown points; o.front (0.6) favours the front, +z: noses, chins, knuckles), o.size (radius, default 6 % of the model), o.seed
 */
export function erode(src, o = {}) {
  const p0 = asPiece(src), m = cloneMesh(p0.mesh), P = m.pos, nv = P.length / 3, bb = p0.bounds || boundsOf(P);
  const size = Math.max(bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]), R = rng((o.seed ?? 3) * 977 + 1);
  // spots: { at:[x,y,z], r } in the model frame, or { front: h, r }: the front-most (+z) point at height fraction h near
  // the middle (a nose at h ≈ 0.7 of a bust, a chin, a knee), or { top: true, r }: the highest point (a crown, an ear tip)
  const spots = (o.spots || []).map((s) => {
    let at = s.at;
    if (!at && (s.front !== undefined || s.top)) {
      const H = bb[4] - bb[1], W = bb[3] - bb[0], cx = (bb[0] + bb[3]) / 2 + (s.dx || 0); let best = -1e9;
      for (let i = 0; i < nv; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        if (s.top) { if (Math.abs(x - cx) < W * 0.3 && y > best) { best = y; at = [x, y, z]; } continue; }
        if (Math.abs(y - (bb[1] + s.front * H)) < H * 0.03 && Math.abs(x - cx) < W * 0.12 && z > best) { best = z; at = [x, y, z]; }
      }
      if (at) { const r = s.r ?? size * 0.04; at = s.top ? [at[0], at[1] + r * 0.35, at[2]] : [at[0], at[1], at[2] + r * 0.35]; }
    }
    return at ? { c: at, r: s.r ?? size * 0.04 } : null;
  }).filter(Boolean);
  if (o.count) {
    // protrusion: how far a vertex stands out along its normal from the mean of the vertices around it
    const cell = size / 24, grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    for (let i = 0; i < nv; i += 1) { const k = key(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
    const cand = [];
    const step = Math.max(1, Math.floor(nv / 5000)), front = o.front ?? 0.6;
    for (let s = Math.floor(R() * step); s < nv; s += step) {
      const i = s, p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = [m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2]];
      if (p[1] < bb[1] + (bb[4] - bb[1]) * 0.12) continue;    // leave the base alone
      let c = [0, 0, 0], k = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of grid.get(`${Math.floor(p[0] / cell) + dx},${Math.floor(p[1] / cell) + dy},${Math.floor(p[2] / cell) + dz}`) || []) { c = add(c, [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]); k++; }
      c = mul(c, 1 / k); cand.push({ i, p, n, score: dot(sub(p, c), n) / cell + front * Math.max(0, n[2]) * Math.max(0, (p[2] - bb[2]) / (bb[5] - bb[2])) + R() * 0.15 });
    }
    cand.sort((a, b) => b.score - a.score);
    const rr = o.size ?? size * 0.06;
    for (const c of cand) { if (spots.length >= (o.spots?.length || 0) + o.count) break; if (spots.some((s) => len(sub(s.c, c.p)) < rr * 2.5)) continue; spots.push({ c: add(c.p, mul(c.n, rr * 0.45)), r: rr * (0.7 + R() * 0.6) }); }
  }
  const moved = new Uint8Array(nv);
  spots.forEach((s, si) => {
    for (let i = 0; i < nv; i++) {
      const d = sub([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], s.c), l = len(d); if (l < 1e-9) continue;
      const u = mul(d, 1 / l), r = s.r * (1 + 0.32 * fbm(u[0] * 2.2 + si, u[1] * 2.2, u[2] * 2.2, 77 + si, 2) + 0.16 * fbm(u[0] * 7 + si, u[1] * 7, u[2] * 7, 91 + si, 2));
      if (l < r) { const q = add(s.c, mul(u, r)); P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; moved[i] = 1; }
    }
  });
  for (let t = 0; t < m.idx.length / 3; t++) if (moved[m.idx[t * 3]] && moved[m.idx[t * 3 + 1]] && moved[m.idx[t * 3 + 2]]) m.tslot[t] = CAP;
  const b2 = boundsOf(P);
  return { id: (p0.id || p0.src) + '~', src: p0.src, piece: !!p0.piece, mesh: m, bounds: b2, size: [b2[3] - b2[0], b2[4] - b2[1], b2[5] - b2[2]], centre: [(b2[0] + b2[3]) / 2, (b2[1] + b2[4]) / 2, (b2[2] + b2[5]) / 2], capDir: p0.capDir, cap: p0.cap || capStyle(p0, o), tris: m.idx.length / 3 };
}

// ---------------------------------------------------------------------------------------------- chips
/**
 * scatterChips(b, src, o) — small angular chips of the piece's fracture material on the ground.
 *  o.at [x,y,z] centre (y = ground) · o.radius spread (1 m) · o.count (24) · o.size largest chip (0.06 m) · o.seed
 *  o.mat / o.tint override the material (default: the model's fracture style)
 */
export function scatterChips(b, src, o = {}) {
  const p = asPiece(src), st = capStyle(p, o), R = rng((o.seed ?? 5) * 31 + 7), at = o.at || [0, 0, 0], rad = o.radius ?? 1, n = o.count ?? 24, sz = o.size ?? 0.06;
  b.push(); b.group(GROUP.OPAQUE).flags(FLAG.VLIT | FLAG.NOTESS).mat(o.mat ?? st.mat);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = rad * Math.pow(R(), 0.7), s = sz * (0.2 + 0.8 * Math.pow(R(), 2.2)), j = 0.85 + R() * 0.3;
    b.tint(st.tint[0] * j, st.tint[1] * j, st.tint[2] * j);
    b.push().translate(at[0] + Math.cos(a) * d, at[1] + s * 0.25, at[2] + Math.sin(a) * d).rotY(R() * 6.28).rotX((R() - 0.5) * 0.8);
    b.blob(0, 0, 0, s * (0.7 + R() * 0.6), s * (0.35 + R() * 0.3), s * (0.6 + R() * 0.5), { segs: 5, jitter: 0.32, seed: i * 13 + (o.seed ?? 5) });
    b.pop();
  }
  b.pop();
}

// ---------------------------------------------------------------------------------------------- scatter
/**
 * scatter(b, ids, o) — strew models. ids: id or array (or [[id, weight], …]).
 *  o.region [x0, z0, x1, z1] or o.points [[x, z], …] (one model each, count ignored) · o.count · o.seed
 *  o.y number | (x, z) => ground height (default 0) · o.scale [min, max] (uniform, default [0.8, 1.25])
 *  o.avoid [[x0, z0, x1, z1], …] or (x, z) => true to skip · o.spacing min distance between models (m)
 *  o.tilt max radians of random lean (default 0.12) · o.sink · o.collide · o.mat / o.tint / o.wind passed to place()
 * returns the list of placements [{ id, at, yaw, scale }]
 */
export function scatter(b, idsIn, o = {}) {
  const list = (Array.isArray(idsIn) ? idsIn : [idsIn]).map((x) => (Array.isArray(x) ? x : [x, 1])), tot = list.reduce((a, x) => a + x[1], 0);
  const R = rng((o.seed ?? 11) * 4099 + 17), sc = o.scale || [0.8, 1.25], out = [], spacing = o.spacing ?? 0;
  const avoid = typeof o.avoid === 'function' ? o.avoid : (x, z) => (o.avoid || []).some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  const pts = o.points ? o.points.slice() : [];
  if (!o.points) { const r = o.region || [-1, -1, 1, 1]; for (let k = 0, tries = 0; k < (o.count ?? 10) && tries < (o.count ?? 10) * 30; tries++) { const x = r[0] + R() * (r[2] - r[0]), z = r[1] + R() * (r[3] - r[1]); if (avoid(x, z) || out.length + pts.length && pts.some((q) => Math.hypot(q[0] - x, q[1] - z) < spacing)) continue; pts.push([x, z]); k++; } }
  for (const [x, z] of pts) {
    let pick = R() * tot, id = list[0][0]; for (const [i, w] of list) { pick -= w; if (pick <= 0) { id = i; break; } }
    const s = sc[0] + (sc[1] - sc[0]) * R(), yaw = R() * Math.PI * 2, tl = o.tilt ?? 0.12, y = typeof o.y === 'function' ? o.y(x, z) : o.y ?? 0;
    place(b, id, { at: [x, y, z], yaw, pitch: (R() - 0.5) * 2 * tl, roll: (R() - 0.5) * 2 * tl, scale: s, sink: o.sink, collide: o.collide, mat: o.mat, tint: o.tint, wind: o.wind });
    out.push({ id, at: [x, y, z], yaw, scale: s });
  }
  return out;
}
