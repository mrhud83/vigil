// world/decal-index.js — every extra decal set (painted signs, murals, inscriptions) used by the zones.
// A set is world/decalsets/<name>.js, a browser-safe module (also importable in Node: no DOM access at module level) exporting:
//   export const items = [[name, w, h], ...]          // pixel sizes on a 4096 px page (1 px ≈ 1..3 mm on the wall)
//   export function paint(g, name, w, h)              // draw into a w×h region of a 2D canvas context (origin at the region's top-left, already clipped)
// Names are global: prefix them with the set name. Page 0 is the original atlas (src/atlas.js).
import * as nave from './decalsets/nave.js';
import * as narthex from './decalsets/narthex.js';
import * as wing from './decalsets/wing.js';
import * as garden from './decalsets/garden.js';
import * as court from './decalsets/court.js';
import * as vault from './decalsets/vault.js';
import * as rotunda from './decalsets/rotunda.js';
import * as cnave from "./decalsets/cnave.js";
import * as cheights from "./decalsets/cheights.js";
import * as cchoir from "./decalsets/cchoir.js";
import * as ccrypt from "./decalsets/ccrypt.js";
export const DECAL_SET_NAMES = ["nave","narthex","wing","garden","court","vault","rotunda","cnave","cheights","cchoir","ccrypt"];
export const DECAL_SETS = [nave, narthex, wing, garden, court, vault, rotunda, cnave, cheights, cchoir, ccrypt];
