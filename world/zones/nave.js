// world/zones/nave.js — NAVE zone of the cathedral (z < 0, -0.6 < y < 10.2): nave floor, aisles, arcade piers, aisle walls and ceilings,
// the south front with the great portal and tower doors, the porch terrace and steps, the tower bases with their stairs, the hole into the
// crypt (edges only), the grass apron. See world/plan.js. Modules in world/nave/.
import { buildShell } from '../nave/shell.js';
import { buildFloor } from '../nave/floor.js';
import { buildTowers } from '../nave/towers.js';
import { buildPorch } from '../nave/porch.js';
import { buildDebris } from '../nave/debris.js';
import { buildStatues } from '../nave/statues.js';
import { buildStories } from '../nave/stories.js';
import { buildGreen } from '../nave/green.js';
import { buildFalls } from '../nave/falls.js';
import { buildPlaces } from '../nave/places.js';

export const zone = { name: 'nave', bounds: [-19, -0.6, -66.5, 19, 10.2, 0], probe: [0, 4, -28], fog: 1 };

export function build(b, lib) {
  const t = (n, f) => { const g0 = b.groups.map((g) => g.f.length), t0 = Date.now(); f(); console.log(`  nave/${n}: ${b.groups.map((g, i) => g.f.length - g0[i]).join('/')} tris (opaque/decal/cutout/glass/water) ${Date.now() - t0} ms`); };
  t('shell', () => buildShell(b, lib));
  t('floor', () => buildFloor(b, lib));
  t('towers', () => buildTowers(b, lib));
  t('porch', () => buildPorch(b, lib));
  t('debris', () => buildDebris(b, lib));
  t('statues', () => buildStatues(b, lib));
  t('stories', () => buildStories(b, lib));
  t('falls', () => buildFalls(b, lib));
  t('green', () => buildGreen(b, lib));
  buildPlaces(b, lib);
}
