// world/defs.js — shared constants: materials, the hangar's dimensions, sun and sky.
// Imported by the Node bake AND by the browser runtime. Pure data + tiny pure functions.

// ---- material layers (index = layer in the GPU texture arrays) --------------------------
// albedo: mean linear-RGB reflectance (the bake uses it; the photo set is colour-matched to it at load).
// photo: folder under tex/ (Poly Haven, CC0). rep: metres per repeat. relief: metres of parallax depth.
// joint: which procedural joint pattern the shader lays over the layer (0 none, 1 coursed blocks, 2 floor slabs, 3 cast panels)
export const MATS = [
  { name: 'WALL',    albedo: [0.300, 0.252, 0.190], con: 0.5, photo: 'concrete_layers_02', rep: 4.2, relief: 0.020, metal: 0, joint: 1 }, // the drum wall of the hall: coursed, strata-cast
  { name: 'CAST',    albedo: [0.345, 0.292, 0.222], con: 0.55, photo: 'concrete_wall_007',  rep: 3.6, relief: 0.014, metal: 0, joint: 3 }, // cast panels: ceiling, collar, ribs, oculus tiers
  { name: 'BLOCK',   albedo: [0.262, 0.218, 0.164], con: 0.45, photo: 'concrete_layers',    rep: 3.4, relief: 0.022, metal: 0, joint: 1 }, // darker stone of the bays, piers and plinths
  { name: 'FLOOR',   albedo: [0.385, 0.335, 0.262], con: 0.30, photo: 'dirty_concrete',     rep: 3.8, relief: 0.012, metal: 0, joint: 2 }, // hall floor: laid in rings round the disc
  { name: 'PAD',     albedo: [0.560, 0.492, 0.388], con: 0.5, photo: 'dense_sand',         rep: 2.6, relief: 0.006, metal: 0, joint: 0 }, // the landing disc: stone under a skin of packed, wind-swept sand
  { name: 'SAND',    albedo: [0.560, 0.468, 0.330], photo: 'dense_sand',         rep: 2.2, relief: 0.016, metal: 0, joint: 0 }, // blown sand
  { name: 'ROCK',    albedo: [0.610, 0.545, 0.440], con: 0.32, photo: 'rock_face_03',       rep: 11.0, relief: 0.0,  metal: 0, joint: 0 }, // weathered sandstone above the opening
  { name: 'HULL',    albedo: [0.400, 0.372, 0.318], con: 0.7, photo: 'metal_plate_02',     rep: 2.6, relief: 0.003, metal: 0.55, joint: 0 }, // the flyer's skin: sand-scoured plate
  { name: 'MACH',    albedo: [0.085, 0.082, 0.078], photo: 'blue_metal_plate',   rep: 1.4, relief: 0.002, metal: 0.9, joint: 0 },  // dark machined parts: struts, hubs, hinges
  { name: 'FABRIC',  albedo: [0.580, 0.580, 0.580], photo: 'rough_linen',  rep: 0.6, relief: 0.001, metal: 0, joint: 0 },    // cloth, tinted per vertex
  { name: 'BLACK',   albedo: [0.012, 0.011, 0.010], photo: 'blue_metal_plate',   rep: 1.4, relief: 0.0,   metal: 0, joint: 0 },    // voids, rubber, cabin interior
  { name: 'GLOW',    albedo: [0.580, 0.560, 0.520], photo: 'concrete_wall_007',  rep: 2.0, relief: 0.0,   metal: 0, joint: 0 },    // lamps: tint(2, g, b) emits (1, g/2, b/2) * GLOW_E
  { name: 'GRAIN',   albedo: [0.300, 0.252, 0.190], con: 0.42, photo: 'concrete_floor_01', rep: 1.9, relief: 0.0,   metal: 0, joint: 0 },    // fine even grain of the honed floor and landing stone (sampled by the floor shader, placed on no mesh)
];
export const MAT = Object.fromEntries(MATS.map((m, i) => [m.name, i]));
export const GLOW_MAT = MAT.GLOW;
export const GLOW_E = 1.6;

// ---- the hangar (metres) -----------------------------------------------------------------
export const HB = {   // the hall as first drawn; it is built at K times this size (see H below)
  R_OC: 26,          // radius of the opening at its lip (52 m across)
  R_HALL: 60,        // interior radius of the drum wall
  Y_FLOOR: -0.45,    // hall floor; the landing disc stands three low steps above it at y = 0
  R_PAD: 29,         // landing disc
  STEPS: [[29, 0], [30.1, -0.15], [31.2, -0.30]],   // outer radius and height of each ring around the disc
  Y_LIP: 17,         // soffit of the collar round the opening (r 26..33)
  R_T1: 33, Y_T1: 18.7,   // first ceiling tier (r 33..44)
  R_T2: 44, Y_T2: 20.4,   // second tier (r 44..60), carried on radial ribs
  BAYS: 32,          // structural bays round the wall, a pilaster on each line
  TIERS: [[26.0, 17.0, 20.2], [27.3, 20.2, 23.8]],   // oculus shaft: radius, y0, y1 of each stepped course
  Y_TOP: 23.8,       // the ground above
  BAY: { w: 11.4, h: 9.2, d: 15 },   // the four dark bays on the axes: half width, clear height, depth
  EYE: 1.66,
};
// The structure stands K times larger than drawn, the flyer at its own size: the same hall, more massive round it.
export const K = 1.5;
const grow = (v) => typeof v === 'number' ? v * K : Array.isArray(v) ? v.map(grow) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, grow(x)]));
export const H = { ...grow(HB), BAYS: HB.BAYS, EYE: HB.EYE, K };


// ---- sun and sky -------------------------------------------------------------------------
const el = 64 * Math.PI / 180, az = 205 * Math.PI / 180;      // high desert sun, a little west of the meridian
export const SUN_DIR = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];   // towards the sun
export const SUN_E = [10.6, 8.9, 6.5];       // sun irradiance on a perpendicular surface (linear RGB), through dust
export const SKY = { zenith: [0.78, 0.66, 0.50], horizon: [1.30, 1.06, 0.76], ground: [0.30, 0.24, 0.17], glow: [1.5, 1.2, 0.8] };
export const SKY_FILL = 1.0;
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
  out[0] *= SKY_FILL; out[1] *= SKY_FILL; out[2] *= SKY_FILL;
  return out;
}
