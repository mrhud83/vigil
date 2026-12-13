// world/lib.js — helpers handed to every zone's build(b, lib).
import { GROUP, FLAG, rng, V } from './kit.js';
import { MAT, MATS, DECAL, L, SUN_DIR } from './defs.js';
import { DECALS } from './decals.js';
import { P } from './plan.js';

// ---- decals: thin cards floating 6 mm off a surface, drawn from the decal pages -------------
// kind: DECAL.PAINT (rgba paint, stains, posters), DECAL.ENGRAVED (white = carved depth), DECAL.BRONZE (inlaid metal)
function dec(b, kind, name) {
  const d = DECALS[name]; if (!d) throw new Error('unknown decal: ' + name);
  b.group(GROUP.DECAL).mat(kind + 8 * d.page).flags(FLAG.NOCAST).tint(1); return d.uv;
}
const done = (b) => b.group(GROUP.OPAQUE).flags(0).mat(0);
// on a wall facing ±Z (s = +1 faces +Z), centre (x,y,z), full size w×h
export const decalZ = (b, kind, name, x, y, z, w, h, s) => { const r = dec(b, kind, name); b.card(r, [x, y, z + s * 0.007], [s * w / 2, 0, 0], [0, h / 2, 0]); done(b); };
// on a wall facing ±X (s = +1 faces +X)
export const decalX = (b, kind, name, x, y, z, w, h, s) => { const r = dec(b, kind, name); b.card(r, [x + s * 0.007, y, z], [0, 0, -s * w / 2], [0, h / 2, 0]); done(b); };
// on a floor, rotated by rot around Y
export const decalFloor = (b, kind, name, x, y, z, w, h, rot = 0) => { const r = dec(b, kind, name), c = Math.cos(rot), s = Math.sin(rot); b.card(r, [x, y + 0.006, z], [c * w / 2, 0, s * w / 2], [s * h / 2, 0, -c * h / 2]); done(b); };
// anywhere: centre c, half-extent vectors right and up (the card faces cross(right, up)); lift it ~6 mm off the surface yourself
export const decalCard = (b, kind, name, c, right, up) => { const r = dec(b, kind, name); b.card(r, c, right, up); done(b); };

export async function makeLib() {
  const lib = { GROUP, FLAG, rng, V, MAT, MATS, DECAL, DECALS, L, P, SUN_DIR, decalX, decalZ, decalFloor, decalCard, flora: null, dress: null, models: null };
  try { lib.flora = await import('./flora.js'); } catch (e) { if (!/Cannot find module|ERR_MODULE_NOT_FOUND/.test(String(e.code || e.message))) console.warn('flora library failed to load:', e.message); }
  try { lib.dress = await import('./dressing.js'); } catch (e) { if (!/Cannot find module|ERR_MODULE_NOT_FOUND/.test(String(e.code || e.message))) console.warn('dressing library failed to load:', e.message); }
  try { lib.models = await import('./models.js'); } catch (e) { console.warn('models library failed to load:', e.message); }   // scanned models (world/models/README.md)
  return lib;
}
