// world/defs.js — shared constants: materials, atlas layout, temple layout, sun/sky, ground.
// Imported by the Node bake AND by the browser runtime. Pure data + tiny pure functions.

// ---- material layers (index = layer in the GPU texture arrays) --------------------------
// albedo: average linear-RGB reflectance used by the path tracer. rep: metres per texture repeat.
export const MATS = [
  { name: 'CONCRETE_BOARD',  albedo: [0.288, 0.271, 0.246], rep: 3.0, metal: 0 }, // board-formed walls
  { name: 'CONCRETE_SMOOTH', albedo: [0.379, 0.363, 0.337], rep: 3.0, metal: 0 }, // cast panels: piers, fins
  { name: 'CONCRETE_ROUGH',  albedo: [0.274, 0.253, 0.225], rep: 2.0, metal: 0 }, // eroded / broken faces, ceiling
  { name: 'FLOOR_STONE',     albedo: [0.155, 0.145, 0.131], rep: 3.0, metal: 0 }, // dark honed stone slabs, 1.5 m grid
  { name: 'BASIN_STONE',     albedo: [0.102, 0.131, 0.112], rep: 2.0, metal: 0 }, // green-black basin steps, algae
  { name: 'MARBLE_BLACK',    albedo: [0.030, 0.030, 0.035], rep: 2.5, metal: 0 }, // monolith
  { name: 'BRONZE',          albedo: [0.300, 0.240, 0.130], rep: 1.5, metal: 1 }, // patinated bronze
  { name: 'RUST_STEEL',      albedo: [0.200, 0.110, 0.060], rep: 1.0, metal: 0.6 }, // rebar, plates
  { name: 'RUBBLE',          albedo: [0.266, 0.241, 0.211], rep: 2.0, metal: 0 }, // dirt, gravel, debris
  { name: 'TRAVERTINE',      albedo: [0.549, 0.499, 0.419], rep: 2.0, metal: 0 }, // pale cladding: dais, steles
  { name: 'MOSS',            albedo: [0.070, 0.110, 0.030], rep: 1.0, metal: 0 },
  { name: 'WOOD',            albedo: [0.252, 0.185, 0.126], rep: 1.5, metal: 0 },
  { name: 'FABRIC',          albedo: [0.580, 0.580, 0.580], rep: 0.6, metal: 0 }, // tinted per vertex
  { name: 'PLASTIC',         albedo: [0.599, 0.601, 0.601], rep: 1.0, metal: 0 }, // tinted per vertex
  { name: 'BLACK',           albedo: [0.015, 0.015, 0.015], rep: 1.0, metal: 0 },
  { name: 'GROUND_EXT',      albedo: [0.130, 0.150, 0.060], rep: 3.0, metal: 0 },
  { name: 'BARK',            albedo: [0.148, 0.126, 0.092], rep: 1.0, metal: 0 },
  { name: 'TILE_GLAZED',     albedo: [0.181, 0.272, 0.207], rep: 1.0, metal: 0 }, // 10 cm glazed wall tiles
  { name: 'TILE_FLOOR',      albedo: [0.340, 0.315, 0.271], rep: 2.0, metal: 0 }, // 20 cm unglazed floor tiles
  { name: 'PLASTER_PEEL',    albedo: [0.545, 0.475, 0.359], rep: 2.0, metal: 0 }, // painted plaster peeling to render
  { name: 'BRICK',           albedo: [0.329, 0.251, 0.207], rep: 1.35, metal: 0 }, // old soft red brick, stretcher bond
  { name: 'MOSAIC',          albedo: [0.290, 0.235, 0.174], rep: 1.0, metal: 0 }, // small irregular tesserae
  { name: 'TERRAZZO',        albedo: [0.424, 0.390, 0.345], rep: 2.4, metal: 0 }, // marble-chip terrazzo, brass strips 1.2 m
  { name: 'GRAVEL',          albedo: [0.307, 0.282, 0.249], rep: 1.5, metal: 0 }, // loose pebbles + broken stone
  { name: 'SOIL',            albedo: [0.086, 0.064, 0.045], rep: 1.5, metal: 0 }, // damp earth, roots, twigs, leaf mould
  { name: 'PAVING_EXT',      albedo: [0.326, 0.306, 0.235], rep: 2.4, metal: 0 }, // 60 cm exterior pavers, mossy joints
  { name: 'CONCRETE_SPALLED', albedo: [0.336, 0.302, 0.271], rep: 2.0, metal: 0 }, // failed concrete, exposed rebar
  { name: 'MARBLE_VEINED',   albedo: [0.460, 0.496, 0.452], rep: 2.0, metal: 0 }, // pale grey-green veined cladding
  { name: 'IRON_PAINTED',    albedo: [0.058, 0.058, 0.036], rep: 1.0, metal: 0 }, // dark green paint flaking to rust
  { name: 'PAPER',           albedo: [0.584, 0.575, 0.548], rep: 0.5, metal: 0 }, // aged paper / board, tinted per vertex
];
export const MAT = Object.fromEntries(MATS.map((m, i) => [m.name, i]));

// decal "kinds" (stored in the per-vertex mat slot for GROUP.DECAL geometry)
export const DECAL = { PAINT: 0, ENGRAVED: 1, BRONZE: 2 };

// ---- atlas layout (shelf packed, deterministic) ----------------------------------------
function pack(size, items, pad = 8) {
  items = items.slice().sort((a, b) => b[2] - a[2] || b[1] - a[1]);
  const out = {}; let x = pad, y = pad, rowH = 0;
  for (const [name, w, h] of items) {
    if (x + w + pad > size) { x = pad; y += rowH + pad; rowH = 0; }
    if (y + h + pad > size) throw new Error('atlas overflow at ' + name);
    out[name] = { x, y, w, h, uv: [x / size, y / size, (x + w) / size, (y + h) / size] };
    x += w + pad; rowH = Math.max(rowH, h);
  }
  return out;
}
const many = (p, n, w, h) => Array.from({ length: n }, (_, i) => [p + (i + 1), w, h]);

export const DECAL_SIZE = 4096;
export const DECAL_ATLAS = pack(DECAL_SIZE, [
  ['sigil', 1536, 1536],                // the great Sign on the end wall (engraved)
  ['diagram1', 768, 768], ['diagram2', 768, 768], ['diagram3', 768, 768], // orbital / geometric diagrams (engraved)
  ['medallion', 1024, 1024],            // floor inlay (bronze)
  ...many('frieze', 3, 2040, 200),      // long bands of script (engraved)
  ...many('stele', 4, 380, 760),        // columns of script (engraved)
  ...many('glyph', 16, 180, 180),       // single glyphs (engraved or bronze)
  ['inlayband', 1500, 96],              // repeating bronze border band
  ...many('graf', 4, 760, 380),         // squatters' spray paint (paint, RGBA)
  ...many('streak', 4, 180, 760),       // vertical leak / rust streaks (paint, RGBA)
  ...many('blot', 4, 380, 380),         // floor stains, soot, damp (paint, RGBA)
  ...many('crack', 3, 760, 380),        // crack networks (engraved)
  ['mosspatch1', 380, 380], ['mosspatch2', 380, 380], // green growth patches (paint, RGBA)
]);
export const CUTOUT_SIZE = 2048;
export const CUTOUT_ATLAS = pack(CUTOUT_SIZE, [
  ...many('ivy', 3, 500, 500),          // hanging / creeping leaf clusters
  ...many('foliage', 2, 500, 500),      // tree canopy clumps
  ...many('litter', 2, 500, 500),       // dead leaves scattered flat on the ground
  ...many('weed', 3, 240, 360),         // grass / weed tufts (root at bottom centre)
  ['fern', 360, 360],
  ['roots', 240, 760],                  // hanging roots / vines (top anchored)
  ['tatter', 500, 240],                 // frayed cloth edge
]);

// ---- temple layout ---------------------------------------------------------------------
export const L = {
  X0: -30, X1: 30,          // nave length (interior faces)
  ZW: -9,                   // window (fin) wall, interior face — the sun side
  ZP: 9,                    // pier line (pier inner faces)
  ZA: 14.5,                 // aisle back wall
  H: 16,                    // nave clear height (underside of slab)
  AISLE_H: 7,               // aisle clear height
  PIER: 2,                  // pier is 2 m square, centres at z = ZP + 1
  PIER_STEP: 6,             // pier spacing along x; centres at x = -27 + 6 i, i = 0..9
  FIN_STEP: 3, FIN_T: 0.7, FIN_D: 2.4, // fins: centres x = -30 + 3 i; slots between them
  SLOT_Y0: 2.6, SLOT_Y1: 14.2,
  BASIN: { x0: -18, x1: 20, z0: -4, z1: 4, step: 0.3, run: 0.55, steps: 4 }, // stepped on all sides, bottom y = -1.2
  WATER_Y: -0.56,
  DAIS: { x0: 14.5, x1: 20, z0: -2.2, z1: 2.2, y: 0.25 },                    // island at the far end of the basin
  BREACH: { x0: 3, x1: 11, z0: -2.5, z1: 5.5 },                              // collapsed roof bay
  OCULUS: { y: 9.021, z: -0.183, r: 1.15, d: 0.25 },                         // hole through the Sign, matching the void drawn in the sigil
  EYE: 1.66,
};
export const SUN_DIR = (() => { const v = [0.07, 0.293, -0.9975], l = Math.hypot(...v); return v.map((c) => c / l); })(); // towards the sun
export const SUN_E = [11.0, 6.4, 2.9];       // sun irradiance on a perpendicular surface (linear RGB)
export const SKY = { zenith: [0.20, 0.40, 0.95], horizon: [1.15, 0.72, 0.40], ground: [0.16, 0.13, 0.09], glow: [1.6, 0.8, 0.3] };

export const SKY_FILL = 2.0;
export const GLOW_E = 0.9;   // radiance of a glowing surface: b.mat(MAT.PAPER).tint(2, g, b) emits (1, g/2, b/2) * GLOW_E, in the bake and on screen
// sky radiance for direction d (no sun disc). Mirrored in GLSL (src/shaders) — keep in sync.
export function skyRadiance(d, out = [0, 0, 0]) {
  const S = SUN_DIR, mu = Math.max(0, d[0] * S[0] + d[1] * S[1] + d[2] * S[2]);
  const g = Math.pow(mu, 6) * 0.6 + Math.pow(mu, 48) * 2.0;
  if (d[1] >= 0) {
    const t = Math.pow(d[1], 0.42);
    for (let i = 0; i < 3; i++) out[i] = SKY.horizon[i] * (1 - t) + SKY.zenith[i] * t + SKY.glow[i] * g;
  } else {
    const t = Math.min(1, -d[1] * 6);
    for (let i = 0; i < 3; i++) out[i] = (SKY.horizon[i] + SKY.glow[i] * g) * (1 - t) + SKY.ground[i] * t;
  }
  out[0] *= SKY_FILL; out[1] *= SKY_FILL; out[2] *= SKY_FILL;   // the baked fill from the sky and the sunlit park (bake only)
  return out;
}

// ---- walkable ground -------------------------------------------------------------------
// Height of the walkable surface at (x,z). The basin descends in 4 concentric steps.
export function groundY(x, z) {
  const B = L.BASIN, D = L.DAIS;
  if (x > D.x0 && x < D.x1 && z > D.z0 && z < D.z1) return D.y;
  // approach causeway from the dais back to the end wall
  if (x >= D.x1 && x < B.x1 + 0.01 && z > -1.1 && z < 1.1) return D.y;
  const d = Math.min(x - B.x0, B.x1 - x, z - B.z0, B.z1 - z); // distance inside the rim
  if (d <= 0) return 0;
  return -B.step * Math.min(B.steps, Math.floor(d / B.run) + 1);
}

// Layers taken from photo-scanned sets (Poly Haven, CC0) instead of the procedural generator: [asset folder under tex/, metres per repeat,
// relief in metres, options]. Colour is matched to the layer's albedo above at load, so the bake and the art direction keep their palette.
export const PHOTO = {
  CONCRETE_BOARD: ['wood_textured_concrete', 1.8, 0.022], CONCRETE_SMOOTH: ['concrete_wall_008', 2.7, 0.016], CONCRETE_ROUGH: ['chipped_concrete', 2.0, 0.030],
  FLOOR_STONE: ['large_grey_tiles', 3.0, 0.028], RUBBLE: ['concrete_debris', 2.0, 0.060], RUST_STEEL: ['rusty_metal_02', 1.0, 0.006],
  WOOD: ['weathered_planks', 2.0, 0.014, { rot: 1 }], GROUND_EXT: ['leafy_grass', 2.0, 0.060], BARK: ['bark_brown_02', 1.0, 0.050],
  PLASTER_PEEL: ['peeling_painted_wall', 1.8, 0.012], BRICK: ['worn_brick_wall', 2.0, 0.030], GRAVEL: ['gravel_floor_02', 2.0, 0.035],
  SOIL: ['brown_mud_leaves_01', 1.3, 0.045], CONCRETE_SPALLED: ['hacked_concrete', 1.5, 0.045], IRON_PAINTED: ['green_metal_rust', 1.0, 0.004],
};
for (const m of MATS) { const p = PHOTO[m.name]; if (p) { m.photo = p[0]; m.rep = p[1]; m.relief = p[2]; m.rot = p[3]?.rot || 0; } }
