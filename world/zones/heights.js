// world/zones/heights.js — THE HEIGHTS: everything of the nave above y 10.2 (z < 0): the arcade piers' upper parts, the aisle
// galleries and their arcades, the clerestory, the roof walks, the coffered high vault with its two breaches, the lead roof and the
// catwalk over it, the south front with the shattered sun-lattice (the GREAT WINDOW), and the two front towers above 10.2 — the east
// one climbing to a chamber that holds a silent bronze sounding-disc and a roof terrace, the west one roofless and broken.
// Modules: world/heights/{geo,arch,vault,towers,routes,dress}.js
import { buildSide, buildFront } from '../heights/arch.js';
import { buildVault } from '../heights/vault.js';
import { buildTowers } from '../heights/towers.js';
import { buildRoutes } from '../heights/routes.js';
import { buildDress } from '../heights/dress.js';

export const zone = { name: 'heights', bounds: [-19, 10.2, -66.5, 19, 40, 0], probe: [0, 18, -28], fog: 1 };

export function build(b, lib) {
  const t0 = Date.now(), n = () => b.groups.map((g) => g.f.length);
  b.flags(lib.FLAG.NOTESS);   // flat faces are light-mapped; small detail is vertex lit at its corners (no tessellation)
  const sides = { e: buildSide(b, lib, 1), w: buildSide(b, lib, -1) };
  buildFront(b, lib);
  buildVault(b, lib);
  buildTowers(b, lib);
  buildRoutes(b, lib);
  const a = n();
  buildDress(b, lib, sides);
  const c = n();
  console.log(`heights: architecture ${a[0]} opaque / dressing +${c[0] - a[0]} opaque, +${c[2] - a[2]} cutout, +${c[1] - a[1]} decal tris (pre-tessellation), ${Date.now() - t0} ms`);
  // places
  b.place('The gallery of the watchers', 11.2, -50.5, 9.0, 12.4, -38, 11.3);
  b.place('Under the sun-lattice', 0.0, -26, 0, 19, -56, 21.3);    // placeholder over the nave (no floor until NAVE exists) — replaced below
  b.places.pop();
  b.place('The breach in the clerestory', 9.0, -36.0, -6, 3, -20, 21.3);
  b.place('Plank bridge over the fallen bay', 7.0, -36.7, 0, 2, -10, 30.5);
  b.place('The silent disc', 16.4, -59.4, 14.5, 33.2, -61.8, 31.3);
  b.place('Top of the east tower', 15.5, -58.6, 0, 22, -20, 36.7);
}
