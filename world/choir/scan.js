// world/choir/scan.js — scanned sculpture at a triangle budget: vertex-clustering decimation of a model or a fracture piece
// (cluster key = grid cell only, so the result stays watertight; UVs are approximate, so place it with a tiling mat override), and a placement helper with dark fracture caps.
const CACHE = new Map();

function boundsOf(P) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P[i + k]); b[k + 3] = Math.max(b[k + 3], P[i + k]); } return b; }

function cluster(m, cell) {
  const nv = m.pos.length / 3, key = new Map(), rep = new Int32Array(nv), acc = [];
  for (let i = 0; i < nv; i++) {
    const k = Math.floor(m.pos[i * 3] / cell) + ',' + Math.floor(m.pos[i * 3 + 1] / cell) + ',' + Math.floor(m.pos[i * 3 + 2] / cell);   // no UV key: watertight (use with a mat override)
    let r = key.get(k); if (r === undefined) { r = acc.length; key.set(k, r); acc.push({ p: [0, 0, 0], n: [0, 0, 0], uv: [m.uv[i * 2], m.uv[i * 2 + 1]], c: 0 }); }
    const a = acc[r]; for (let j = 0; j < 3; j++) { a.p[j] += m.pos[i * 3 + j]; a.n[j] += m.nrm[i * 3 + j]; } a.c++; rep[i] = r;
  }
  const pos = [], nrm = [], uv = [];
  for (const a of acc) { pos.push(a.p[0] / a.c, a.p[1] / a.c, a.p[2] / a.c); const l = Math.hypot(...a.n) || 1; nrm.push(a.n[0] / l, a.n[1] / l, a.n[2] / l); uv.push(a.uv[0], a.uv[1]); }
  const idx = [], tslot = [], seen = new Set();
  for (let t = 0; t < m.idx.length / 3; t++) {
    const a = rep[m.idx[t * 3]], b = rep[m.idx[t * 3 + 1]], c = rep[m.idx[t * 3 + 2]];
    if (a === b || b === c || a === c) continue;
    const s = [a, b, c].sort((x, y) => x - y).join(','); if (seen.has(s)) continue; seen.add(s);
    idx.push(a, b, c); tslot.push(m.tslot[t]);
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), idx: new Uint32Array(idx), tslot: Uint8Array.from(tslot) };
}

// decimate(M, src, target) → a piece (accepted by M.place / M.fracture / M.erode) with at most ~target triangles
export function decimate(M, src, target = 3000) {
  const ck = (typeof src === 'string' ? src : src.id) + '@' + target;
  if (typeof src === 'string' && CACHE.has(ck)) return CACHE.get(ck);
  const p = typeof src === 'string' ? M.fracture(src, { planes: [] })[0] : src, m = p.mesh;
  let out = m;
  if (m.idx.length / 3 > target) {
    const bb = p.bounds || boundsOf(m.pos), size = Math.max(bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]);
    let cell = size / Math.sqrt(target) * 0.9;
    for (let it = 0; it < 12; it++) { out = cluster(m, cell); if (out.idx.length / 3 <= target) break; cell *= 1.15; }
  }
  const b2 = boundsOf(out.pos);
  const r = { ...p, id: (p.id || p.src) + '%' + target, mesh: out, bounds: b2, size: [b2[3] - b2[0], b2[4] - b2[1], b2[5] - b2[2]], centre: [(b2[0] + b2[3]) / 2, (b2[1] + b2[4]) / 2, (b2[2] + b2[5]) / 2], tris: out.idx.length / 3, piece: true };
  if (typeof src === 'string') CACHE.set(ck, r);
  return r;
}

// dark, rough fracture faces for every cut in this zone
export const CAP = (lib) => ({ capMat: lib.MAT.CONCRETE_ROUGH, capTint: [0.34, 0.32, 0.3] });
