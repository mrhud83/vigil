// world/nave/mdl.js — reduced-triangle versions of the scanned models (QEM via tools/simplify.mjs), usable anywhere lib.models takes an id:
// place / fracture / erode / scatterChips accept the returned piece. Cached per (id, target).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeModel, info } from '../models.js';
import { simplify } from '../../tools/simplify.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'models');
const CACHE = new Map();
function boundsOf(pos) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], pos[i + k]); b[k + 3] = Math.max(b[k + 3], pos[i + k]); } return b; }

/** lite(id, tris) → piece with at most ~tris triangles (or the full model if it is already smaller) */
export function lite(id, tris) {
  const k = id + '@' + tris;
  if (CACHE.has(k)) return CACHE.get(k);
  const e = info(id), m = decodeModel(fs.readFileSync(path.join(DIR, id + '.bin')));
  const byMat = new Map(e.slots.map((s, i) => [s.mat, i])); for (let t = 0; t < m.tslot.length; t++) m.tslot[t] = byMat.get(m.tslot[t]) ?? 0;
  let mesh = m;
  if (m.idx.length / 3 > tris) {
    const s = simplify({ pos: m.pos, nrm: m.nrm, uv: m.uv, idx: m.idx, tmat: m.tslot }, tris, { borderWeight: 6, seamWeight: 2 });
    mesh = { pos: s.pos, nrm: s.nrm, uv: s.uv, idx: s.idx, tslot: s.tmat };
  }
  const p = { id: k, src: id, piece: true, mesh, bounds: boundsOf(mesh.pos), cap: null, tris: mesh.idx.length / 3 };
  CACHE.set(k, p);
  return p;
}
