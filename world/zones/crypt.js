// world/zones/crypt.js — THE CRYPT: everything below y = -0.6, plus the rubble slope up through the nave's fallen floor, the
// transept stair, the secret stair into the colossus's plinth, the shaft under the crossing grate and the sunken areaway.
// The sequence: (1) the fall, (2) the spine and its cells, (3) the undercroft of squat columns and black water, (4) the reserve
// of statues lit by blades from the lunettes, (5) the sunken garden, (6) the swept round chamber below the colossus.
// Geometry modules live in world/crypt/ (layout.js = the numbers).
import { buildArch } from '../crypt/arch.js';
import { dressFall } from '../crypt/fall.js';
import { dressSpine } from '../crypt/spine.js';
import { dressUndercroft } from '../crypt/undercroft.js';
import { dressReserve } from '../crypt/reserve.js';
import { dressGarden } from '../crypt/garden.js';
import { dressDeep } from '../crypt/deep.js';

export const zone = { name: 'crypt', bounds: [-19, -7.5, -45, 36.5, -0.6, 57], probe: [0, -3.6, 20], fog: 1 };

export function build(b, lib) {
  const lmMin = b._lmMin; b._lmMin = 0.1;      // thin long bands (courses, kerbs) get light-map charts instead of being tessellated
  buildArch(b, lib);
  const step = (name, fn) => { const n0 = b.groups[0].f.length, c0 = b.groups[2].f.length, t = Date.now(); fn(b, lib); console.log('  crypt.' + name, b.groups[0].f.length - n0, 'opaque /', b.groups[2].f.length - c0, 'cutout (raw),', Date.now() - t, 'ms'); };
  step('fall', dressFall);
  step('spine', dressSpine);
  step('undercroft', dressUndercroft);
  step('reserve', dressReserve);
  step('garden', dressGarden);
  step('deep', dressDeep);
  b._lmMin = lmMin;
  // places (y = a height just above the floor)
  b.place('The Fall', -1.3, -30.4, -0.3, -4.5, -18, 0.3);
  b.place('The Black Water', -11.2, 9.0, 0, -5.6, 9.2, -6.3);
  b.place('Reserve of Statues', 19.6, 8.9, 26, -4.6, 15.5, -6.3);
  b.place('The Sunken Garden', 33.2, -1.4, 26, -4.4, -6.5, -6.3);
  b.place('Below the Colossus', 4.6, 38.4, 0, -5.2, 38.4, -6.3);
}
