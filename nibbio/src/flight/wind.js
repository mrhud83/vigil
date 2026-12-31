// Air over a city and its hills: mean wind with height, slope and ridge lift, sun-fed thermals that lean with the wind, turbulence,
// and the wakes of towers. A pure function of place and time (seeded, no clock), so it can be sampled anywhere, in any order.
// windField(x, y, z, t, out) -> out { x, y, z } in m/s. Vertical speeds are positive upwards.
const { sin, cos, sqrt, abs, min, max, exp, log, floor, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// How eagerly a sunlit surface feeds a thermal
const HEAT = { quarry: 1.25, roof: 1.0, paving: 1.0, stone: 1.0, gravel: 0.95, earth: 0.85, field: 0.75, wheat: 0.85, grass: 0.6, vineyard: 0.65, olive: 0.55, foliage: 0.4, forest: 0.4, water: 0 };

export const WIND_TUNING = {
  speed: 3.0, from: 240,          // wind at 100 m, m/s, and the compass bearing it blows from
  roughness: 0.5,                 // m
  slope: 1.25, slopeDepth: 150,   // how strongly and how high air follows rising ground
  anabatic: 1.6,                  // m/s, warm air creeping up slopes that face the sun
  cell: 460, thermal: 4.6, radius: 78, top: 900,   // thermals: spacing, core speed at best height, radius, lid
  turbulence: 1, sinkKindness: 0.5 // thermals' surrounding sink is halved so a novice is not punished (tuned)
};

// Rising air that people of the time could have found: the Monte Ceceri and Maiano quarries, warm fields and roofs on the way to the dome.
export const FLORENCE = {
  wind: { speed: 1.9, from: 215 },
  thermals: [ // x, z in city metres, w core m/s, r m. Quarries of Monte Ceceri and Maiano, then warm fields, then roofs
    { x: 3810, z: -3040, w: 3.8, r: 105 }, { x: 4060, z: -2960, w: 3.2, r: 85 }, { x: 3390, z: -2760, w: 3.6, r: 115 }, { x: 2830, z: -2300, w: 3.6, r: 120 }, { x: 2200, z: -1760, w: 3.6, r: 125 }, { x: 1590, z: -1260, w: 3.6, r: 125 }, { x: 980, z: -760, w: 3.4, r: 120 },
    { x: 470, z: -190, w: 2.6, r: 85 }, { x: -480, z: -60, w: 2.6, r: 85 }, { x: 120, z: 520, w: 2.4, r: 75 }, { x: 620, z: 420, w: 2.4, r: 80 }
  ],
  obstacles: [ // x, z, radius, height above ground: dome, bell tower, tower of the Signoria
    { x: 77, z: -2, r: 27, h: 116 }, { x: -24, z: 28, r: 8, h: 85 }, { x: 8, z: 400, r: 6, h: 93 }
  ]
};

export function createWind({ heightAt = () => 0, surfaceAt = null, sun = null, seed = 1505, city = null, thermals = null, obstacles = null, ...tune } = {}) {
  const preset = city === 'florence' ? FLORENCE : {}, T = { ...WIND_TUNING, ...(preset.wind || {}), ...tune }, named = thermals || preset.thermals || [], obs = (obstacles || preset.obstacles || []).map(o => ({ ...o, y0: null }));
  const S = { x: 0.5, y: 0.7, z: 0.5 }; let heat = 0.8 /* stone and tile hold the day's warmth, so lift never quite dies (kinder than nature) */, dirX = 0, dirZ = 0;
  function setWind(speed, from) { T.speed = speed; T.from = from; const a = from * PI / 180; dirX = -sin(a); dirZ = cos(a); }        // unit vector the air moves along (north = -z)
  function setSun(s) { const d = s?.sunDir || s?.dir || s; if (!d) return; S.x = d.x ?? d[0]; S.y = d.y ?? d[1]; S.z = d.z ?? d[2]; heat = S.y < -0.05 ? 0.3 : 0.82 + 0.18 * Math.pow(clamp(S.y * 1.15, 0, 1), 0.7); }
  setWind(T.speed, T.from); setSun(sun);

  // turbulence: divergence-free waves, wavelengths 14 to 420 m, energy falling as k^-5/3
  const NM = 16, K = []; let sum = 0;
  for (let i = 0; i < NM; i++) { const lam = 14 * Math.pow(30, (i + 0.5) / NM), k = 2 * PI / lam, a = 2 * PI * hash(i, 1, seed), c = 0.75 * (2 * hash(i, 2, seed) - 1), s = sqrt(1 - c * c), kx = s * cos(a), ky = c, kz = s * sin(a), b = 2 * PI * hash(i, 3, seed);
    // any unit vector square to k
    const ux = -sin(a), uz = cos(a), vx = ky * uz, vy = kz * ux - kx * uz, vz = -ky * ux, A = Math.pow(lam, 1 / 3); sum += A * A / 2;
    K.push([kx * k, ky * k, kz * k, (ux * cos(b) + vx * sin(b)) * A, vy * sin(b) * A, (uz * cos(b) + vz * sin(b)) * A, 2 * PI * hash(i, 4, seed), 0.45 * Math.pow(k, 2 / 3)]); }
  const norm = 1 / sqrt(sum / 3);

  const kindOf = (x, z) => { if (!surfaceAt) return 0.8; const s = surfaceAt(x, z), k = typeof s === 'string' ? s : s?.kind || s?.type || s?.material || s?.name || ''; for (const h in HEAT) if (String(k).includes(h)) return HEAT[h]; return 0.75; };
  const src = new Map();
  function source(ix, iz) { const key = ix * 73856093 ^ iz * 19349663; let c = src.get(key); if (c) return c;
    const x = (ix + 0.2 + 0.6 * hash(ix, iz, seed + 5)) * T.cell, z = (iz + 0.2 + 0.6 * hash(ix, iz, seed + 6)) * T.cell; let near = false; for (const q of named) if ((q.x - x) ** 2 + (q.z - z) ** 2 < 330 * 330) near = true;
    const e = 25, gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
    c = { x, z, y: heightAt(x, z), gx, gz, k: near ? 0 : kindOf(x, z) * (0.35 + 0.75 * hash(ix, iz, seed + 7)), r: T.radius * (0.7 + 0.7 * hash(ix, iz, seed + 8)), ph: hash(ix, iz, seed + 9), per: 600 + 500 * hash(ix, iz, seed + 10) };
    if (src.size > 600) src.clear(); src.set(key, c); return c; }
  const face = (gx, gz) => { const l = 1 / sqrt(1 + gx * gx + gz * gz); return clamp((-gx * S.x + S.y - gz * S.z) * l / max(0.25, S.y), 0, 1.5); };

  const leanOf = (U, w, h) => min(U / max(1.2, w) * h * 0.4, 200);
  // where the core of a thermal is at height y: birds can circle there, and so can a pilot who sees them
  function core(q, y, out = {}) { const y0 = q.y ?? heightAt(q.x, q.z), h = max(0, y - y0), U = T.speed * clamp(log((h + T.roughness) / T.roughness) / log((100 + T.roughness) / T.roughness), 0, 1.35), l = leanOf(U, q.w * heat * T.thermal / 3.4, h); out.x = q.x + dirX * l; out.y = y; out.z = q.z + dirZ * l; return out; }
  let tw = 0;
  function plume(x, y, z, y0, cx, cz, w, r, U) { // one thermal: rising core, soft sinking ring, leaning downwind and widening with height
    const h = y - y0; if (h < 2 || h > T.top) return 0; const lean = leanOf(U, w, h), R = r * (0.65 + 0.5 * min(1, h / 250)), dx = x - cx - dirX * lean, dz = z - cz - dirZ * lean, s = (dx * dx + dz * dz) / (R * R); if (s > 7) return 0;
    const f = ss(2, 45, h) * (1 - 0.35 * h / T.top) * ss(T.top, T.top * 0.75, h); let v = w * f * (1 - s) * exp(-s); tw += abs(v); if (v < 0) v *= T.sinkKindness; return v; }

  function windField(x, y, z, t, out = { x: 0, y: 0, z: 0 }) {
    const g0 = heightAt(x, z), agl = max(0.5, y - g0), e = 45, gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
    const U = T.speed * clamp(log((agl + T.roughness) / T.roughness) / log((100 + T.roughness) / T.roughness), 0, 1.35); let u = dirX * U, v = 0, w = dirZ * U;
    // air follows the slope: lift on the windward side, weaker sink and more roughness in the lee
    const up = (dirX * gx + dirZ * gz) * T.speed * T.slope * exp(-agl / T.slopeDepth) * ss(0, 6, agl); v += up > 0 ? up : up * 0.55; const lee = up < 0 ? min(1, -up / 1.5) : 0;
    const steep = sqrt(gx * gx + gz * gz); v += T.anabatic * heat * min(1, steep / 0.32) * face(gx, gz) * exp(-((agl - 40) ** 2) / (2 * 60 * 60)) * ss(2, 25, agl);
    // thermals
    tw = 0;
    for (const q of named) { const dx = q.x - x, dz = q.z - z; if (dx * dx + dz * dz > 640000) continue; if (q.y === undefined) q.y = heightAt(q.x, q.z); const pulse = 0.88 + 0.12 * sin(2 * PI * t / 170 + q.x); v += plume(x, y, z, q.y, q.x, q.z, q.w * heat * pulse * T.thermal / 3.4, q.r, U); }
    const ix = floor(x / T.cell), iz = floor(z / T.cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = source(ix + i, iz + j); if (c.k <= 0.02) continue; const life = ((t / c.per + c.ph) % 1 + 1) % 1, a = ss(0, 0.2, life) * ss(1, 0.7, life); if (a > 0.02) v += plume(x, y, z, c.y, c.x, c.z, T.thermal * c.k * heat * face(c.gx, c.gz) * a, c.r, U); }
    // towers: slowed, swinging air behind them, a push up in front of them
    let rough = 0;
    for (const o of obs) { const dx = x - o.x, dz = z - o.z, D = 2 * o.r; if (abs(dx) + abs(dz) > 16 * D) continue; if (o.y0 === null) o.y0 = heightAt(o.x, o.z); const top = o.y0 + o.h, s = dx * dirX + dz * dirZ, n = -dx * dirZ + dz * dirX, high = 1 - ss(top - 0.1 * o.h, top + 0.8 * o.r + 3, y); if (high <= 0) continue;
      if (s > 0) { const b = o.r * (1 + 0.16 * s / o.r), c = exp(-(n * n) / (b * b)) * exp(-s / (9 * D)) * high * ss(0, o.r, s), def = 0.65 * c, swing = 0.45 * c * U * sin(2 * PI * (0.2 * U / D * t - s / (4.3 * D)) + o.x); u += -u * def - dirZ * swing; w += -w * def + dirX * swing; rough += 0.55 * c; }
      else { const c = exp(-(n * n + s * s) / (2.2 * D * D)) * high; v += 0.5 * U * c * ss(top - o.h * 0.8, top, y); } }
    // turbulence, stronger near the ground, in the lee, in wakes and at the edge of thermals
    const sg = T.turbulence * (0.075 * T.speed * (1 + 1.1 * exp(-agl / 45)) + 0.20 * min(tw, 3) * 0.5 + 0.5 * lee * exp(-agl / 80) + rough * U * 0.5 + 0.08 * heat) * norm * ss(0, 8, agl);
    const px = x - dirX * T.speed * t, pz = z - dirZ * T.speed * t; let a = 0, b = 0, c = 0;
    for (let i = 0; i < NM; i++) { const m = K[i], q = cos(m[0] * px + m[1] * y + m[2] * pz + m[6] + m[7] * t); a += m[3] * q; b += m[4] * q; c += m[5] * q; }
    out.x = u + a * sg; out.y = v + b * sg; out.z = w + c * sg; return out;
  }
  windField.setSun = setSun; windField.setWind = setWind; windField.tuning = T; windField.thermals = named; windField.core = core; windField.obstacles = obs; windField.reset = () => { src.clear(); for (const q of named) q.y = undefined; for (const o of obs) o.y0 = null; };
  return windField;
}

// Stand-in ground for tests until the city's terrain is loaded: a 50 m plain, Monte Ceceri north-east of the dome, the Arno, San Miniato to the south.
export function standInTerrain() {
  const hill = (x, z, cx, cz, h, rx, rz, a) => { const c = cos(a), s = sin(a), dx = x - cx, dz = z - cz, u = (dx * c + dz * s) / rx, v = (-dx * s + dz * c) / rz, q = sqrt(u * u + v * v); return h * (q < 1 ? (0.5 + 0.5 * cos(PI * q)) : 0); };
  const heightAt = (x, z) => 50 + hill(x, z, 4600, -3350, 365, 2100, 1500, -0.5) + hill(x, z, 3300, -3900, 190, 1800, 1300, 0.2) + hill(x, z, 900, 2300, 95, 1500, 1100, 0.3) - 4 * exp(-(((z - 760 - 0.28 * x) / 60) ** 2)) + 1.5 * sin(x / 310) * cos(z / 270);
  return { heightAt, spawn: { x: 4000, y: heightAt(4000, -2950) + 55, z: -2950, heading: Math.atan2(-4000, -2950) + 2 * PI, speed: 12 } };
}
