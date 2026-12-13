// world/zones/choir.js — the CHOIR zone of the cathedral: crossing under the breached lantern, both transepts, the choir with its
// sunken pool, the ambulatory with five radiating niches, the gallery ring and the colossus in the apse. See world/choir/*.js.
import { buildShell } from '../choir/shell.js';
import { buildPavement } from '../choir/pave.js';
import { buildColossus } from '../choir/colossus.js';
import { buildWindows } from '../choir/windows.js';
import { buildCrossing } from '../choir/crossing.js';
import { buildChoir } from '../choir/choirdress.js';
import { buildTransepts } from '../choir/transepts.js';
import { buildAmbulatory } from '../choir/ambulatory.js';
import { buildDebris } from '../choir/debris.js';
import { buildExterior } from '../choir/exterior.js';

export const zone = { name: 'choir', bounds: [-36, -0.6, 0, 36, 46, 60], probe: [0, 6, 14], fog: 1 };

export function build(b, lib) {
  const S = {};
  const t = (n, f) => { const g0 = b.groups.map((g) => g.f.length), t0 = Date.now(); f(); console.log(`  choir/${n}: ${b.groups.map((g, i) => g.f.length - g0[i]).join('/')} tris ${Date.now() - t0} ms`); };
  t('shell', () => buildShell(b, lib, S));
  t('colossus', () => buildColossus(b, lib, S));
  S.under = [[-6.0, 33.0, 6.0, 38.5]];
  t('pave', () => buildPavement(b, S));
  t('windows', () => buildWindows(b, lib, S));
  t('crossing', () => buildCrossing(b, lib, S));
  t('choir', () => buildChoir(b, lib, S));
  t('transepts', () => buildTransepts(b, lib, S));
  t('ambulatory', () => buildAmbulatory(b, lib, S));
  t('debris', () => buildDebris(b, lib, S));
  t('exterior', () => buildExterior(b, lib, S));
  // seam strips where the transept floors meet the crossing floor (x = ±17)
  for (const s of [1, -1]) b.floor(s > 0 ? 16.8 : -17.2, 0.8, s > 0 ? 17.2 : -16.8, 16.95, 0, { surf: 'stone' });
  // gallery seam at z = 0: the aisle-gallery floors (HEIGHTS) stop at z -0.8, ours start at 0 -- bridge the wall thickness
  for (const s of [1, -1]) b.floor(s > 0 ? 11.35 : -15.8, -0.85, s > 0 ? 15.8 : -11.35, 0.05, 11, { surf: 'stone' });
  b.place('Under the Lantern', 1.6, 3.2, -1.0, 21.5, 39.5, 0.3);
  b.place('The Fallen Congregation', 17.6, 7.2, 27.5, 1.4, 10.8, 0.3);
  b.place('The Dismantled Instrument', -17.5, 4.5, -27.5, 3.5, 10.5, 0.3);
  b.place('Behind Her', 9.5, 50.0, 0.0, 3.0, 46.0, 0.3);
  b.place('Level with Her Shoulders', 12.0, 29.0, -1.0, 19.0, 40.0, 11.3);
  // development only (never in a normal build): a closed stand-in for the nave with its great south window, to judge the light
  if (typeof process !== 'undefined' && process.env && process.env.CHOIR_STANDIN) standIn(b);
}

function standIn(b) {
  b.push().mat(0).tint(0.6).lm(2);
  b.box(-18.5, -0.6, -57.5, 18.5, 0, -0.01);
  b.box(-18.5, -0.6, -57.5, -17, 32, -0.75); b.box(17, -0.6, -57.5, 18.5, 32, -0.75);
  b.box(-17, 21, -57.5, -8, 22, -0.75); b.box(8, 21, -57.5, 17, 22, -0.75);
  b.box(-8, 30, -57.5, 8, 32, -0.01); b.box(-10, 22, -57.5, -8, 32, -0.01); b.box(8, 22, -57.5, 10, 32, -0.01);
  // south front with the great window
  b.box(-18.5, 0, -57.5, 18.5, 11.5, -56); b.box(-18.5, 27.5, -57.5, 18.5, 30, -56); b.box(-18.5, 11.5, -57.5, -6.5, 27.5, -56); b.box(6.5, 11.5, -57.5, 18.5, 27.5, -56);
  for (let x = -5.2; x < 6.5; x += 2.6) b.box(x - 0.15, 11.5, -57.4, x + 0.15, 27.5, -56.2);
  for (let y = 14.5; y < 27.5; y += 3) b.box(-6.5, y, -57.4, 6.5, y + 0.2, -56.2);
  b.floor(-17, -56, 17, 0, 0);
  b.pop();
}
