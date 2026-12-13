// world/decals.js — layout of all decal pages (deterministic; shared by the Node build and the browser).
import { DECAL_ATLAS, DECAL_SIZE } from './defs.js';
import { DECAL_SETS } from './decal-index.js';

export const DECAL_PAGE = DECAL_SIZE;
export const DECALS = {};                       // name -> { page, x, y, w, h, uv:[u0,v0,u1,v1], set }
for (const [name, r] of Object.entries(DECAL_ATLAS)) DECALS[name] = { page: 0, ...r, set: -1 };
let pages = 1;
{
  const all = [];
  DECAL_SETS.forEach((s, si) => { for (const [name, w, h] of s.items) all.push({ name, w, h, set: si }); });
  all.sort((a, b) => b.h - a.h || b.w - a.w || (a.name < b.name ? -1 : 1));
  const pad = 8, S = DECAL_PAGE; let page = 1, x = pad, y = pad, rowH = 0;
  for (const it of all) {
    if (it.w + 2 * pad > S || it.h + 2 * pad > S) throw new Error('decal too large: ' + it.name);
    if (x + it.w + pad > S) { x = pad; y += rowH + pad; rowH = 0; }
    if (y + it.h + pad > S) { page++; x = pad; y = pad; rowH = 0; }
    if (DECALS[it.name]) throw new Error('duplicate decal name: ' + it.name);
    DECALS[it.name] = { page, x, y, w: it.w, h: it.h, uv: [x / S, y / S, (x + it.w) / S, (y + it.h) / S], set: it.set };
    x += it.w + pad; rowH = Math.max(rowH, it.h); pages = page + 1;
  }
}
export const DECAL_PAGES = pages;

// browser: paint the extra pages. returns an array of canvases for pages 1..n-1
export function* paintDecalPages() {   // lazily: one 4096² canvas alive at a time
  for (let p = 1; p < DECAL_PAGES; p++) {
    const c = document.createElement('canvas'); c.width = c.height = DECAL_PAGE; const g = c.getContext('2d');
    for (const [name, d] of Object.entries(DECALS)) {
      if (d.page !== p) continue;
      g.save(); g.beginPath(); g.rect(d.x, d.y, d.w, d.h); g.clip(); g.translate(d.x, d.y);
      try { DECAL_SETS[d.set].paint(g, name, d.w, d.h); } catch (e) { console.warn('decal paint failed', name, e); }
      g.restore();
    }
    yield c;
  }
}
