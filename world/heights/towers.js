// world/heights/towers.js — the two front towers above 10.2: shells, spiral stairs (square, around an open well), the east tower's
// upper chamber with the silent instrument and its roof terrace; the west tower roofless and broken.
import { MAT } from '../defs.js';
import { GROUP } from '../kit.js';
import { GY, GS, RW, Q, bx, obox, bar, rebar, teeth, rng, V } from './geo.js';
import { wallX, wallZ, slabH } from './arch.js';
const { add, mul, sub, norm } = V;

export const TW = { x0: 10.5, x1: 18.5, z0: -66, z1: -57.5, t: 1.3, ix0: 11.8, ix1: 17.2, iz0: -64.7, iz1: -58.8, top: 38 };
export const LAP = 5, R1 = 1.755, R2 = 1.49, BEL = 31, TOPY = 36.4;
const W = 1.3;   // stair band

// ramp in the east-tower frame, mirrored for the west tower. hA/hB: heights at the low/high end of the axis (east frame)
function rampE(b, sx, x0, z0, x1, z1, axis, hA, hB, surf = 'stone') {
  if (sx > 0 || axis === 'z') b.ramp(sx * x0, z0, sx * x1, z1, hA, hB, axis, { surf });
  else b.ramp(-x1, z0, -x0, z1, hB, hA, axis, { surf });
}
const floorE = (b, sx, x0, z0, x1, z1, y, surf = 'stone') => b.floor(sx * x0, z0, sx * x1, z1, y, { surf });
// visual flight of solid treads (east frame): coordinates along axis from a to c, heights hA at a, hB at c
function flight(b, sx, axis, a, c, w0, w1, hA, hB, R, o = {}) {
  const n = Math.max(2, Math.round(Math.abs(hB - hA) / 0.18)), L = c - a, keep = o.keep ?? n;
  for (let i = 0; i < Math.min(n, keep); i++) {
    const u0 = a + L * i / n, u1 = a + L * (i + 1) / n + Math.sign(L) * 0.02, top = hA + (hB - hA) * (i + 0.5) / n;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9 + R() * 0.06, 0.88 + R() * 0.05, 0.84).lm(5);
    if (axis === 'z') bx(b, sx * w0, top - 0.5, u0, sx * w1, top, u1); else bx(b, sx * u0, top - 0.5, w0, sx * u1, top, w1);
    // worn nosing: a darker strip
    if (R() < 0.3) { b.mat(MAT.CONCRETE_ROUGH).tint(0.7).lm(0); const um = u0 + (u1 - u0) * 0.06; if (axis === 'z') bx(b, sx * (w0 + 0.1), top, u0, sx * (w1 - 0.1), top + 0.008, um); else bx(b, sx * u0, top, w0 + 0.1, sx * um, top + 0.008, w1 - 0.1); }
  }
}
function landing(b, sx, x0, z0, x1, z1, y, R) { b.mat(MAT.CONCRETE_SMOOTH).tint(0.88 + R() * 0.05, 0.86, 0.82).lm(6); bx(b, sx * x0, y - 0.45, z0, sx * x1, y, z1); }
// a handrail of iron along a line at height h above the points, with posts
function rail(b, p0, p1, h = 0.95) {
  b.push().mat(MAT.IRON_PAINTED).tint(0.9).lm(0);
  const L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), n = Math.max(1, Math.round(L / 1.1));
  b.tube([add(p0, [0, h, 0]), add(p1, [0, h, 0])], 0.022, { segs: 5 });
  for (let i = 0; i <= n; i++) { const p = add(p0, mul(sub(p1, p0), i / n)); b.tube([p, add(p, [0, h, 0])], 0.016, { segs: 4 }); }
  b.pop();
}

export function buildTowers(b, lib) {
  for (const sx of [1, -1]) { shell(b, sx); stair(b, sx); }
  belfry(b, lib);
}

function shell(b, sx) {
  const R = rng(sx > 0 ? 300 : 301), east = sx > 0, X = (x) => sx * x, mx = (h) => (sx > 0 ? h : { ...h, x0: -h.x1, x1: -h.x0 });
  b.push();
  const yTop = east ? TOPY : 31;
  const slitsZ = [[13.2, 14.8], [18.2, 19.8], [23.2, 24.8], [28.0, 29.6]].map(([y0, y1]) => ({ z0: -61.85, z1: -61.6, y0, y1 }));
  const slitsX = [[12, 13.6], [16, 17.6], [20, 21.6], [24, 25.6], [28, 29.6]].map(([y0, y1]) => ({ x0: 14.38, x1: 14.62, y0, y1 }));
  const bel = (u0, u1) => ({ y0: BEL, y1: 35.2, [u0[0]]: u0[1], [u1[0]]: u1[1] });
  // west and east walls (along z) — the tower's inner (nave-side) wall and its outer wall
  b.mat(MAT.CONCRETE_BOARD).tint(0.93, 0.91, 0.87).lm(5);
  const holesZ = [...slitsZ, ...(east ? [{ z0: -63.9, z1: -59.6, y0: BEL, y1: 35.2 }] : [])];
  if (east) {
    wallZ(b, X(10.5), X(11.8), -66, -57.5, GS, yTop, holesZ);
    wallZ(b, X(17.2), X(18.5), -66, -57.5, GS, yTop, holesZ);
  } else ruinWallZ(b, sx, R, holesZ);
  // south and north walls (along x)
  const holesS = [...slitsX, ...(east ? [{ x0: 12.4, x1: 16.6, y0: BEL, y1: 35.2 }] : [])].map(mx);
  const holesN = [{ x0: 13.2, x1: 14.8, y0: GY, y1: 13.7 }, { x0: 13.2, x1: 14.8, y0: RW, y1: 23.6 }, { x0: 15.4, x1: 16.4, y0: 16.4, y1: 17.6 },
    ...(east ? [{ x0: 12.4, x1: 16.6, y0: BEL, y1: 35.2 }] : [])].map(mx);
  if (east) {
    wallX(b, -66, -64.7, Math.min(X(11.8), X(17.2)), Math.max(X(11.8), X(17.2)), GS, yTop, holesS);
    wallX(b, -58.8, -57.5, Math.min(X(11.8), X(17.2)), Math.max(X(11.8), X(17.2)), GS, yTop, holesN);
  } else ruinWallX(b, sx, R, holesS, holesN);
  // string courses
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.88).lm(0).tess(3);
  const courses = east ? [21.0, 30.55] : [21.0];
  for (const y of courses) {
    const y1 = y + 0.42;
    bx(b, X(10.32), y, -66.18, X(18.68), y1, -66);
    bx(b, X(10.32), y, -66.18, X(10.5), y1, -57.5);
    bx(b, X(18.5), y, -66.18, X(18.68), y1, -57.5);
    if (y > 22.2) bx(b, X(10.32), y, -57.5, X(18.68), y1, -57.32);
  }
  b.tess(1);
  if (east) {
    // lintels of the belfry openings (deep, projecting), roof slab with the hatch, parapet and corner piers
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9).lm(5);
    slabH(b, 11.75, 17.25, -64.75, -58.75, 35.8, TOPY, [{ x0: 11.75, x1: 13.1, z0: -64.75, z1: -61.5 }]);
    b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(4);
    bx(b, 10.5, TOPY, -66, 18.5, 37.6, -65.55); bx(b, 10.5, TOPY, -57.95, 18.5, 37.6, -57.5);
    bx(b, 10.5, TOPY, -65.55, 10.95, 37.6, -57.95); bx(b, 18.05, TOPY, -65.55, 18.5, 37.6, -57.95);
    b.collide(10.5, TOPY, -66, 18.5, 37.6, -65.55); b.collide(10.5, TOPY, -57.95, 18.5, 37.6, -57.5); b.collide(10.5, TOPY, -66, 10.95, 37.6, -57.5); b.collide(18.05, TOPY, -66, 18.5, 37.6, -57.5);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.85).lm(0);
    for (const [x, z] of [[10.5, -66], [17.6, -66], [10.5, -58.4], [17.6, -58.4]]) { bx(b, x - 0.1, TOPY, z - 0.1, x + 1.0, 38.0, z + 1.0); bx(b, x - 0.18, 38.0, z - 0.18, x + 1.08, 38.12, z + 1.08); b.collide(x - 0.1, TOPY, z - 0.1, x + 1.0, 38.0, z + 1.0); }
    // the terrace: walkable top (y 36.4) around the hatch
    b.floor(10.95, -65.55, 18.05, -64.6, TOPY); b.floor(13.1, -65.55, 18.05, -57.95, TOPY); b.floor(10.95, -61.5, 13.1, -57.95, TOPY); b.floor(10.95, -65.55, 11.8, -57.95, TOPY);
    // the belfry openings' sills are walkable to the outer face (the walker refuses the drop)
    floorE(b, 1, 12.45, -58.85, 16.55, -57.55, BEL);
    floorE(b, 1, 10.55, -63.85, 11.85, -59.65, BEL);
  }
  b.pop();
}
// ruined walls of the west tower: jagged crowns, breaks
function ruinTop(R, u) { return 25.2 + 4.2 * Math.abs(Math.sin(u * 0.9 + 1.3)) + R() * 1.4; }
function ruinWallZ(b, sx, R, holes) {
  for (const [xa, xb] of [[10.5, 11.8], [17.2, 18.5]]) {
    for (let z = -66; z < -57.5 - 1e-6; z += 0.85) {
      const z1 = Math.min(-57.5, z + 0.85), top = ruinTop(R, z + xa);
      b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(5);
      wallZ(b, sx * xa, sx * xb, z, z1, GS, top, holes);
      b.mat(MAT.CONCRETE_SPALLED).tint(0.85).lm(0);
      if (R() < 0.6) rebar(b, [sx * (xa + 0.3 + R() * 0.7), top, z + R() * 0.8], [0, 1, 0], 0.4 + R() * 0.8, R, { droop: 0.15 });
    }
  }
}
function ruinWallX(b, sx, R, holesS, holesN) {
  for (const [za, zb, holes] of [[-66, -64.7, holesS], [-58.8, -57.5, holesN]]) {
    for (let x = 11.8; x < 17.2 - 1e-6; x += 0.9) {
      const x1 = Math.min(17.2, x + 0.9), top = ruinTop(R, x * 1.3 + za);
      b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.84).lm(5);
      const lo = Math.min(sx * x, sx * x1), hi = Math.max(sx * x, sx * x1);
      wallX(b, za, zb, lo, hi, GS, top, holes);
      if (R() < 0.5) rebar(b, [sx * (x + R() * 0.8), top, za + 0.3 + R() * 0.7], [0, 1, 0], 0.4 + R() * 0.8, R, { droop: 0.15 });
    }
  }
}

function stair(b, sx) {
  const R = rng(sx > 0 ? 410 : 411), east = sx > 0;
  b.push();
  // from the NAVE landing (10.2) up three steps to the door platform at 11
  for (let i = 0; i < 3; i++) {
    const x0 = 15.4 - 0.3 * (i + 1), x1 = 15.4 - 0.3 * i, y = 10.4 + 0.2 * i;
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.9).lm(5); bx(b, sx * x0, GS, -60.0, sx * x1, y, -58.85);
    floorE(b, sx, x0, -60.0, x1 + 0.01, -58.85, y);
  }
  landing(b, sx, 11.8, -60.1, 14.5, -58.8, GY, R); bx(b, sx * 11.8, GS, -60.1, sx * 14.5, GY - 0.45, -58.8);
  floorE(b, sx, 11.85, -60.1, 14.52, -58.85, GY);
  floorE(b, sx, 13.25, -58.85, 14.75, -55.95, GY);                 // through the door into the gallery
  const laps = east ? 4 : 2;
  for (let k = 0; k < laps; k++) {
    const y = GY + LAP * k, broken = !east && k === 1;
    if (k > 0) { landing(b, sx, 11.8, -60.1, 17.2, -58.8, y, R); floorE(b, sx, 11.85, -60.12, 17.15, -58.85, y); }
    // W ramp (south along the inner wall)
    flight(b, sx, 'z', -60.1, -63.4, 11.8, 13.1, y, y + R1, R, { keep: broken ? 6 : undefined });
    if (broken) {
      const n = Math.round(R1 / 0.18), zEnd = -60.1 - 3.3 * 6 / n;
      rampE(b, sx, 11.85, zEnd, 13.05, -60.08, 'z', y + R1 * 6 / n, y);
      b.mat(MAT.CONCRETE_SPALLED).tint(0.85).lm(0);
      teeth(b, [sx * 11.8, y + R1 * 6 / n - 0.1, zEnd], [sx * 13.1, y + R1 * 6 / n - 0.1, zEnd], [0, 0, -1], 0.4, R, { rebar: 0.9, rl: 0.8 });
      rail(b, [sx * 13.05, y, -60.1], [sx * 13.05, y + R1 * 6 / n, zEnd]);
      break;
    }
    rampE(b, sx, 11.85, -63.42, 13.05, -60.08, 'z', y + R1, y);
    landing(b, sx, 11.8, -64.7, 13.1, -63.4, y + R1, R); floorE(b, sx, 11.85, -64.65, 13.12, -63.38, y + R1);
    flight(b, sx, 'x', 13.1, 15.9, -64.7, -63.4, y + R1, y + R1 + R2, R);
    rampE(b, sx, 13.08, -64.65, 15.92, -63.42, 'x', y + R1, y + R1 + R2);
    landing(b, sx, 15.9, -64.7, 17.2, -63.4, y + R1 + R2, R); floorE(b, sx, 15.88, -64.65, 17.15, -63.38, y + R1 + R2);
    flight(b, sx, 'z', -63.4, -60.1, 15.9, 17.2, y + R1 + R2, y + LAP, R);
    rampE(b, sx, 15.9, -63.42, 17.15, -60.08, 'z', y + R1 + R2, y + LAP);
    // iron rail on the well side of each run
    rail(b, [sx * 13.08, y, -60.1], [sx * 13.08, y + R1, -63.4]);
    rail(b, [sx * 13.1, y + R1, -63.38], [sx * 15.9, y + R1 + R2, -63.38]);
    rail(b, [sx * 15.92, y + R1 + R2, -63.4], [sx * 15.92, y + LAP, -60.1]);
  }
  // roof-walk door passage at 21 (east: a landing; west: a door into the void over the broken stair)
  floorE(b, sx, 13.25, -58.85, 14.75, -55.95, RW);
  if (!east) {
    // fallen treads and rubble on the lower landings, a dark stain of rain under the open crown
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.8).lm(0);
    for (let i = 0; i < 6; i++) { b.push().translate(sx * (12 + R() * 4.5), GY + LAP + 0.12, -59.5 + (R() - 0.5) * 0.9).rotY(R() * 3).rotZ((R() - 0.5) * 0.5); bx(b, -0.6, -0.12, -0.15, 0.6, 0.12, 0.15); b.pop(); }
    lib_rubble(b, sx * 13.5, GY + LAP, -59.4, R);
  }
  b.pop();
}
function lib_rubble(b, x, y, z, R) {
  b.mat(MAT.RUBBLE).tint(0.85).lm(0);
  for (let i = 0; i < 40; i++) { const s = 0.04 + R() * R() * 0.25; b.blob(x + (R() - 0.5) * 3.5, y + s * 0.4, z + (R() - 0.5) * 1.0, s, s * 0.6, s * 0.8, { seed: i + 7, segs: 6 }); }
}

// the east tower's upper chamber: floor round the well, the silent sounding-disc, the ring of counters, the ship's ladder
function belfry(b, lib) {
  const R = rng(512);
  b.push();
  // floor: the north strip, the well (now floored over) and the west strip; the stair arrives through the open S/E band
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.86, 0.84, 0.8).lm(10);
  bx(b, 11.8, BEL - 0.45, -63.4, 15.9, BEL, -58.8); bx(b, 15.9, BEL - 0.45, -60.1, 17.2, BEL, -58.8); bx(b, 11.8, BEL - 0.45, -64.7, 13.1, BEL, -63.4);
  b.floor(13.1, -63.35, 15.85, -58.85, BEL); b.floor(15.85, -60.12, 17.15, -58.85, BEL); b.floor(11.85, -60.4, 13.12, -58.85, BEL);
  // balustrade over the stair hole
  b.mat(MAT.BRONZE).tint(0.55, 0.5, 0.42).lm(0);
  rail(b, [13.1, BEL, -63.38], [15.88, BEL, -63.38], 1.0); rail(b, [15.88, BEL, -63.38], [15.88, BEL, -60.12], 1.0);
  b.collide(13.1, BEL, -63.45, 15.9, BEL + 1.05, -63.3); b.collide(15.82, BEL, -63.45, 15.95, BEL + 1.05, -60.12);
  // the ship's ladder up the west wall to the hatch
  {
    const z0 = -60.3, z1 = -64.6, y0 = BEL, y1 = TOPY, n = 24;
    b.mat(MAT.WOOD).tint(0.75, 0.65, 0.55).lm(0);
    for (const x of [11.9, 12.95]) { const p0 = [x, y0 - 0.05, z0 + 0.15], p1 = [x, y1 + 0.2, z1 - 0.05]; bar(b, p0, p1, 0.07, 0.24); }
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; bx(b, 11.94, y - 0.04, z - 0.1, 12.91, y, z + 0.1); }
    b.mat(MAT.IRON_PAINTED).lm(0); b.push(); b.tube([[13.0, y0 + 0.9, z0], [13.0, y1 + 0.9, z1]], 0.02, { segs: 4 }); b.pop();
    b.ramp(11.85, z1, 13.05, z0, y1, y0, 'z', { surf: 'wood' });
  }
  // ---- the instrument: a bronze sounding-disc hung in a concrete yoke, its striker bound in cloth; a ring of counters
  const cx = 14.5, cz = -61.75, cy = 33.0, rD = 1.25;
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.85).lm(5);
  bx(b, 13.15, BEL, cz - 0.3, 13.55, 35.82, cz + 0.3); bx(b, 15.45, BEL, cz - 0.3, 15.85, 35.82, cz + 0.3);   // posts of the yoke
  bx(b, 13.05, 35.1, cz - 0.35, 15.95, 35.6, cz + 0.35);                                                       // the yoke beam
  b.collide(13.15, BEL, cz - 0.3, 13.55, 35.8, cz + 0.3); b.collide(15.45, BEL, cz - 0.3, 15.85, 35.8, cz + 0.3);
  // disc: face towards ±x, the low sun rakes across its rings
  b.push().translate(cx, cy, cz).rotZ(Math.PI / 2);
  b.mat(MAT.BRONZE).tint(0.95, 0.85, 0.65).lm(0);
  b.lathe([[0.0, -0.09], [0.35, -0.085], [0.36, -0.06], [0.7, -0.06], [0.72, -0.075], [1.05, -0.07], [1.08, -0.04], [rD, -0.035], [rD + 0.04, 0], [rD, 0.035], [1.08, 0.04], [1.05, 0.07], [0.72, 0.075], [0.7, 0.06], [0.36, 0.06], [0.35, 0.085], [0.0, 0.09]], { segs: 40 });
  b.mat(MAT.BRONZE).tint(0.7, 0.6, 0.45); b.cyl(0, -0.16, 0, 0.18, 0.32, { segs: 16 });   // the boss
  b.pop();
  // hangers: two bronze rods to the yoke
  b.mat(MAT.BRONZE).tint(0.6).lm(0);
  for (const dz of [-0.35, 0.35]) { b.push(); b.tube([[cx, cy + rD * 0.92, cz + dz], [cx, 35.1, cz + dz * 1.3]], 0.03, { segs: 5 }); b.pop(); }
  // the striker: a timber beam slung from the yoke on chains, pulled back and tied to the north rail, wrapped in cloth
  b.mat(MAT.WOOD).tint(0.6, 0.5, 0.4);
  const sP = [cx + 1.15, cy - 0.15, cz], sQ = [cx + 0.5, cy - 0.05, cz + 0.05];
  b.push(); bar(b, [sP[0] + 0.3, sP[1], sP[2]], sQ, 0.2, 0.2); b.pop();
  for (const dz of [-0.06, 0.06]) { b.push().mat(MAT.RUST_STEEL); b.tube([[cx + 0.9, sP[1] + 0.05, cz + dz], [cx + 1.1, 35.1, cz + dz]], 0.012, { segs: 4 }); b.pop(); }
  if (lib.dress) {
    try { lib.dress.clothDrop(b, { x: cx + 0.62, z: cz + 0.03, y: cy - 0.18, w: 0.7, l: 0.9, mode: 'lay', seed: 5, tint: [0.42, 0.38, 0.33], quality: 18 }); } catch (e) { console.warn('heights: clothDrop failed', e.message); }
    try { lib.dress.rope(b, { a: [cx + 1.4, cy - 0.15, cz], c: [16.0, BEL + 0.95, -60.3], sag: 0.15, r: 0.012 }); } catch (e) { console.warn('heights: rope failed', e.message); }
  }
  // the ring of counters: a bronze rail on posts round the disc, with sliding tablets bunched into counted groups
  const rr = 0.98, ry = BEL + 1.05;
  b.mat(MAT.BRONZE).tint(0.75, 0.65, 0.5).lm(0);
  const ring = []; for (let k = 0; k <= 32; k++) { const a = k / 32 * Math.PI * 2; ring.push([cx + Math.cos(a) * rr, ry, cz + Math.sin(a) * rr * 1.3]); }
  b.push(); b.tube(ring, 0.03, { segs: 5 }); b.pop();
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2, p = [cx + Math.cos(a) * rr, BEL, cz + Math.sin(a) * rr * 1.3]; b.push(); b.tube([p, add(p, [0, 1.05, 0])], 0.025, { segs: 4 }); b.pop(); }
  const groups = [[0.2, 7], [1.3, 4], [2.4, 9], [3.7, 3], [4.6, 12], [5.8, 1]]; let ci = 0;
  for (const [a0, n] of groups) for (let i = 0; i < n; i++) {
    const a = a0 + i * 0.075, p = [cx + Math.cos(a) * rr, ry, cz + Math.sin(a) * rr * 1.3], t = norm([-Math.sin(a) * rr, 0, Math.cos(a) * rr * 1.3]);
    b.mat(MAT.BRONZE).tint(0.85 + 0.15 * ((ci++) % 3 === 0), 0.72, 0.5);
    obox(b, add(p, [0, -0.02, 0]), mul(t, 0.022), [0, 0.07, 0], mul(norm([Math.cos(a), 0, Math.sin(a)]), 0.05));
  }
  b.collide(cx - rr - 0.05, BEL, cz - rr * 1.3 - 0.05, cx + rr + 0.05, BEL + 1.1, cz + rr * 1.3 + 0.05);
  b.pop();
}
