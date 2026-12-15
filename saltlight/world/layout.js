// The drowned city: one deterministic description shared by the bake (Node) and the game (browser).
// Metres. X east, Z south (north is -Z), Y up, water surface at y = 0.

export const SUN_DIR = norm3([-0.659, 0.743, -0.114]);   // direction TOWARD the sun: 48 degrees up, in the west a little north, so light blades cross the Narrows
export const START = { x: 0, z: 186, heading: Math.PI };  // heading: boat +Z axis rotated by this about Y; PI = facing north (-Z)
export const STOREY = 6, BASE_TOP = 3, ROW0 = -1;

export function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function hash2(x, y) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s; }

// Stone families: scanned surface id + tint. Index is stored per building.
export const STONES = [
  { id: 'red_sandstone_wall', tint: [1.05, 0.86, 0.66], scale: 3.2 },
  { id: 'old_sandstone_02', tint: [1.0, 0.92, 0.80], scale: 2.6 },
  { id: 'large_sandstone_blocks_01', tint: [1.02, 0.84, 0.62], scale: 3.6 },
  { id: 'sandstone_blocks_08', tint: [0.86, 0.72, 0.56], scale: 3.0 },
];

export const DISCOVERIES = [
  { id: 'narrows', name: 'The Narrows', sub: 'where the light comes down in blades', x: 0, z: 120, r: 16 },
  { id: 'bridge', name: 'The Listening Arch', sub: 'every sound returns twice', x: 0, z: 58, r: 10 },
  { id: 'basin', name: 'The Still Basin', sub: 'a square that became a mirror', x: 10, z: 0, r: 26 },
  { id: 'court', name: 'The Violet Court', sub: 'someone still tends this tree', x: -146, z: 10, r: 20 },
  { id: 'tower', name: 'The Hollow Tower', sub: 'the sun keeps its appointment here', x: 156, z: -14, r: 9 },
  { id: 'bell', name: 'The Drowned Campanile', sub: 'it rings for whoever passes', x: 40, z: -58, r: 16 },
  { id: 'roost', name: "The Heron's Colonnade", sub: 'the old landlord of the lagoon', x: -84, z: -158, r: 20 },
  { id: 'gate', name: 'The Sun Gate', sub: 'the city ends; the pillars go on', x: 0, z: -292, r: 22 },
];

export function makeWorld(BAYS) {
  const R = rng(90210);
  const pick = (a, r = R) => a[Math.floor(r() * a.length) % a.length];
  const names = k => Object.keys(BAYS).filter(n => BAYS[n].kind === k);
  const bays = names('bay'), bases = names('base'), bands = names('band'), caps = names('cap'), piers = names('pier'), plains = names('plain');
  const openBays = bays.filter(n => (BAYS[n].tags || []).includes('open'));
  const ruinCaps = caps.filter(n => (BAYS[n].tags || []).includes('ruin')), wholeCaps = caps.filter(n => !ruinCaps.includes(n));

  const blocks = [];          // { c0:[x,z], d:[dx,dz], l:[lx,lz], W, D, S, stone, ornate:[front,side1,back,side2], seed, ... }
  const inst = {};            // piece name -> [{x,y,z,rot,stone,seed}]
  const boxes = [];           // generic stone boxes: {cx,cy,cz, sx,sy,sz, rot, mat, dark}
  const colliders = [];       // {type:'rect', cx,cz,hx,hz,rot} | {type:'circle', x,z,r}
  const proxies = [];         // bake proxies: {cx,cy,cz,hx,hy,hz,rot, alb:[r,g,b]}  (oriented boxes) and {cyl:1,x,z,r,y0,y1,alb}
  const trees = [], islets = [], pillars = [], props = [], lanterns = [];
  const add = (name, o) => { (inst[name] || (inst[name] = [])).push(o); };

  const rectOverlap = (a, b) => { // oriented rect SAT, a/b: {cx,cz,hx,hz,ux,uz}
    const ax = [[a.ux, a.uz], [-a.uz, a.ux], [b.ux, b.uz], [-b.uz, b.ux]];
    for (const [x, z] of ax) { const pa = Math.abs(a.ux * x + a.uz * z) * a.hx + Math.abs(-a.uz * x + a.ux * z) * a.hz, pb = Math.abs(b.ux * x + b.uz * z) * b.hx + Math.abs(-b.uz * x + b.ux * z) * b.hz;
      if (Math.abs((b.cx - a.cx) * x + (b.cz - a.cz) * z) > pa + pb - 0.3) return false; } return true; };
  const footprints = [], deferred = [];

  function building(c0, d, W, D, S, o = {}) {
    const l = [d[1], -d[0]];
    const fp = { cx: c0[0] + d[0] * W / 2 + l[0] * D / 2, cz: c0[1] + d[1] * W / 2 + l[1] * D / 2, hx: W / 2, hz: D / 2, ux: d[0], uz: d[1] };
    if (!o.force) for (const f of footprints) if (rectOverlap(fp, f)) return null;
    footprints.push(fp);
    const seed = Math.floor(R() * 1e6), r = rng(seed);
    const stone = o.stone ?? Math.floor(r() * STONES.length);
    const b = { c0, d, l, W, D, S, stone, seed, fp, roofY: BASE_TOP + STOREY * S + 1, ornate: o.ornate || [1, 0, 0, 0], y0: o.y0 || 0, kind: o.kind || 'house' };
    blocks.push(b);
    const rot = Math.atan2(d[1], d[0]);
    colliders.push({ type: 'rect', cx: fp.cx, cz: fp.cz, hx: W / 2 + 0.35, hz: D / 2 + 0.35, ux: d[0], uz: d[1] });
    if (b.y0 > 0) colliders.pop();
    const yb = b.y0 > 0 ? b.y0 : -3;
    proxies.push({ cx: fp.cx, cy: (b.roofY + yb) / 2, cz: fp.cz, hx: W / 2, hy: (b.roofY - yb) / 2, hz: D / 2, ux: d[0], uz: d[1], stone });
    // dark inner core seen through openings, and the roof slab
    boxes.push({ cx: fp.cx, cy: (b.roofY + yb) / 2 - 0.2, cz: fp.cz, sx: W - 2.6, sy: b.roofY - yb - 0.4, sz: D - 2.6, rot: -rot, mat: 'core', stone });
    boxes.push({ cx: fp.cx, cy: b.roofY - 0.15, cz: fp.cz, sx: W - 0.5, sy: 0.3, sz: D - 0.5, rot: -rot, mat: 'roof', stone });
    if (b.y0 > 0) boxes.push({ cx: fp.cx, cy: b.y0 + 0.1, cz: fp.cz, sx: W - 0.5, sy: 0.3, sz: D - 0.5, rot: -rot, mat: 'roof', stone });
    // programme: one bay pattern per storey, mirrored about the centre
    const corners = [c0, [c0[0] + d[0] * W, c0[1] + d[1] * W], [c0[0] + d[0] * W + l[0] * D, c0[1] + d[1] * W + l[1] * D], [c0[0] + l[0] * D, c0[1] + l[1] * D]];
    const dirs = [d, l, [-d[0], -d[1]], [-l[0], -l[1]]], lens = [W, D, W, D];
    const ruin = o.ruin ?? (r() < 0.3);
    const capName = ruin && ruinCaps.length ? pick(ruinCaps, r) : pick(wholeCaps.length ? wholeCaps : caps, r);
    const bandA = pick(bands, r), bandB = pick(bands, r), baseA = pick(bases, r), baseB = pick(bases, r);
    const palette = [pick(bays, r), pick(bays, r), pick(bays, r), pick(bays, r)];
    const plainA = pick(plains, r), pierA = pick(piers, r);
    for (let w = 0; w < 4; w++) {
      if (o.skip && o.skip[w]) continue;
      const t = dirs[w], P = corners[w], n = lens[w] / 4, orn = b.ornate[w], wr = Math.atan2(-t[1], t[0]);
      const put = (name, i, y) => add(name, { x: P[0] + t[0] * i * 4, y, z: P[1] + t[1] * i * 4, rot: wr, stone, seed: (seed + i * 31 + Math.floor(y) * 7 + w * 101) % 9973 });
      for (let i = 0; i < n; i++) {
        const m = Math.min(i, n - 1 - i);                 // mirrored column index
        if (b.y0 <= 0) put(orn ? ((m % 2) ? baseB : baseA) : (bases.includes('base_plain') ? 'base_plain' : baseA), i, ROW0);
        for (let s = 0; s < S; s++) {
          const y = BASE_TOP + s * STOREY; if (y < b.y0 - 1) continue;
          put(s % 2 ? bandB : bandA, i, y);
          let bay = plainA;
          if (orn) { bay = palette[(m + s * 2) % (s === 0 ? 2 : 4) + (s === 0 ? 0 : 0)]; if (s === S - 1 && openBays.length && r() < 0.5) bay = openBays[(m + seed) % openBays.length]; }
          else if (r() < 0.12) bay = pick(plains, r);
          put(bay, i, y + 1);
        }
        put(bandA, i, b.roofY - 1);
        put(capName, i, b.roofY);
      }
      // applied pilasters at the corners and between bay groups on ornate fronts
      if (orn && piers.length) {
        const step = n >= 5 ? Math.ceil(n / 2) : n;
        for (let i = 0; i <= n; i += step) for (let s = 0; s < S; s++) {
          const y = BASE_TOP + s * STOREY + 1; if (y < b.y0) continue;
          const off = i === 0 ? 0 : i === n ? -1 : -0.5;
          add(pierA, { x: P[0] + t[0] * (i * 4 + off), y, z: P[1] + t[1] * (i * 4 + off), rot: wr, stone, seed: (seed + i) % 9973, out: 0.06 });
        }
      }
    }
    return b;
  }

  // Fill a straight bank from p0 to p1 with buildings on the LEFT of the direction of travel; fronts face right (the water).
  function bank(p0, p1, o = {}) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L];
    let s = o.start || 0; const made = [];
    const wall = (s0, s1) => { if (s1 - s0 < 0.5) return; const m = (s0 + s1) / 2, hgt = 7 + R() * 6; const cx = p0[0] + d[0] * m + d[1] * 0.8, cz = p0[1] + d[1] * m - d[0] * 0.8;   // a blind wall where no house fits
      boxes.push({ cx, cy: hgt / 2 - 1.5, cz, sx: s1 - s0 + 0.2, sy: hgt + 3, sz: 1.4, rot: -Math.atan2(d[1], d[0]), mat: 'stone', stone: 2 });
      colliders.push({ type: 'rect', cx, cz, hx: (s1 - s0) / 2 + 0.3, hz: 1.0, ux: d[0], uz: d[1] }); proxies.push({ cx, cy: hgt / 2, cz, hx: (s1 - s0) / 2, hy: hgt / 2 + 1, hz: 0.7, ux: d[0], uz: d[1], stone: 2 }); };
    while (s < L - 0.5) {
      let W = pick(o.widths || [12, 16, 16, 20, 24]); if (s + W > L) W = Math.floor((L - s) / 4) * 4;
      if (W < 8) { wall(s, L); break; }
      const D = pick(o.depths || [12, 16, 16, 20]), S = pick(o.storeys || [3, 4, 4, 5]);
      let gap = (o.gaps && R() < o.gaps) ? pick([2, 3, 4]) : 0; if (s + W + gap > L) gap = 0;
      const c0 = [p0[0] + d[0] * s, p0[1] + d[1] * s];
      let b = building(c0, d, W, D, S, { ornate: [1, gap ? 1 : 0, 0, 0], ...o.opts });
      if (!b && W > 8) { W = 8; gap = 0; b = building(c0, d, W, 12, S, { ornate: [1, 0, 0, 0], ...o.opts }); }
      if (!b) { wall(s, s + 4); s += 4; continue; }
      made.push(b);
      if (o.back !== false) deferred.push([c0, d, W, b.D, S, b.stone]);
      if (gap) { const g0 = [c0[0] + d[0] * (W + gap / 2) + d[1] * 2.2, c0[1] + d[1] * (W + gap / 2) - d[0] * 2.2];   // a garden wall closes each slit to boats, not to light
        boxes.push({ cx: g0[0], cy: 0.4, cz: g0[1], sx: gap + 0.4, sy: 5.2, sz: 0.8, rot: -Math.atan2(d[1], d[0]), mat: 'stone', stone: b.stone });
        colliders.push({ type: 'rect', cx: g0[0], cz: g0[1], hx: gap / 2 + 0.4, hz: 2.6, ux: d[0], uz: d[1] }); }
      s += W + gap;
    }
    return made;
  }

  // ---------- The Narrows: the entry canal, 14 m wide, 138 m long ----------
  const tall = { storeys: [5, 5, 6, 6, 7], widths: [12, 16, 20], depths: [16, 20] };
  bank([-7, 204], [-7, 62], { ...tall, gaps: 0.45 });                 // west bank (sun side: slits let blades of light through)
  bank([7, 62], [7, 204], { ...tall, gaps: 0.15 });                   // east bank
  bank([24, 208], [-24, 208], { storeys: [6], widths: [16], depths: [12], back: false }); // closes the south end
  // ---------- The Listening Arch: a house that bridges the canal ----------
  building([-8, 62], [1, 0], 16, 8, 6, { ornate: [1, 0, 1, 0], y0: 16, force: true, stone: 0, kind: 'bridge' });
  // ---------- The Still Basin ----------
  const basin = { storeys: [3, 4, 4, 5, 5], gaps: 0.2 };
  bank([-24, 54], [-52, 54], basin); bank([-52, 54], [-52, 14], basin); bank([-52, 6], [-52, -46], basin);
  bank([-52, -46], [-9, -46], basin); bank([9, -46], [52, -46], basin);
  bank([52, -46], [52, -20], basin); bank([52, -8], [52, 54], basin); bank([52, 54], [24, 54], basin);
  // ---------- West alley to the Violet Court ----------
  const alley = { storeys: [5, 6, 6], widths: [12, 16], depths: [12, 16], gaps: 0.3 };
  bank([-120, 6], [-68, 6], alley); bank([-68, 14], [-120, 14], alley);
  const court = { storeys: [2, 3, 3, 4], widths: [12, 16, 20], depths: [12], gaps: 0.1, back: true };
  bank([-120, 14], [-120, 44], court); bank([-120, 44], [-172, 44], court); bank([-172, 44], [-172, -24], court);
  bank([-172, -24], [-120, -24], court); bank([-120, -24], [-120, 6], court);
  // ---------- East canal to the mere ----------
  const east = { storeys: [3, 4, 5], gaps: 0.35, widths: [12, 16, 20] };
  bank([68, -20], [112, -20], east); bank([112, -8], [68, -8], east);
  // ---------- North canal to the outer lagoon ----------
  const north = { storeys: [4, 5, 6], gaps: 0.3 };
  bank([-9, -62], [-9, -112], north); bank([9, -112], [9, -62], north);
  // lagoon frontage, stepping back and falling into ruin
  bank([-9, -112], [-76, -112], { storeys: [2, 3, 4], gaps: 0.5, opts: { ruin: true } }); bank([76, -112], [9, -112], { storeys: [2, 3, 4], gaps: 0.5, opts: { ruin: true } });
  // the campanile at the basin's north-east corner
  building([32, -50], [1, 0], 8, 8, 9, { ornate: [1, 1, 1, 1], force: true, stone: 1, kind: 'campanile' });
  // free-standing ruins in the lagoon and the mere
  building([-96, -150], [0.94, -0.34], 24, 8, 2, { ornate: [1, 1, 1, 1], ruin: true, stone: 2, kind: 'colonnade' });
  building([118, 26], [0.8, 0.6], 12, 12, 2, { ornate: [1, 1, 1, 1], ruin: true, stone: 3 });
  building([-8, -306], [1, 0], 16, 8, 5, { ornate: [1, 0, 1, 0], y0: 20, force: true, stone: 1, kind: 'gate' });
  // plainer, taller masses behind the fronts give the skyline depth (placed last so they never steal a front's ground)
  for (const [c0, d, W, D, S, stone] of deferred) { const bs = Math.max(2, S + pick([-1, 0, 1, 2, 3])), bd = pick([16, 20, 24]);
    building([c0[0] + d[1] * D, c0[1] - d[0] * D], d, W, bd, bs, { ornate: [0, 0, 0, 0], skip: [1, 0, 0, 0], stone }); }
  // ---------- bridge and gate arches (piers + barrel) ----------
  const arches = [ { x: 0, z: 58, w: 14, depth: 8, spring: 7.5, top: 16, rot: 0, stone: 0 }, { x: 0, z: -302, w: 14, depth: 8, spring: 11, top: 20, rot: 0, stone: 1 } ];
  for (const a of arches) for (const sx of [-1, 1]) {
    boxes.push({ cx: a.x + sx * (a.w / 2 + 0.5), cy: (a.top - 4) / 2, cz: a.z, sx: 1, sy: a.top + 4, sz: a.depth, rot: 0, mat: 'stone', stone: a.stone });
    if (a.z < -200) { boxes[boxes.length - 1].sx = 5; boxes[boxes.length - 1].cx = a.x + sx * (a.w / 2 + 2.5); colliders.push({ type: 'rect', cx: a.x + sx * (a.w / 2 + 2.5), cz: a.z, hx: 2.7, hz: a.depth / 2 + 0.3, ux: 1, uz: 0 }); proxies.push({ cx: a.x + sx * (a.w / 2 + 2.5), cy: 8, cz: a.z, hx: 2.5, hy: 12, hz: 4, ux: 1, uz: 0, stone: 1 }); }
  }

  // ---------- the Hollow Tower (brick shell, breach to the south-west, oculus toward the sun) ----------
  const tower = { x: 156, z: -14, half: 6, wall: 1.3, h: 24 };
  { const T = tower, r = rng(77), h = T.half, w = T.wall;
    const seg = (x0, z0, x1, z1, y0, y1) => { boxes.push({ cx: T.x + (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: T.z + (z0 + z1) / 2, sx: Math.abs(x1 - x0), sy: y1 - y0, sz: Math.abs(z1 - z0), rot: 0, mat: 'brick', stone: 3 });
      if (y0 < 1) colliders.push({ type: 'rect', cx: T.x + (x0 + x1) / 2, cz: T.z + (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2 + 0.25, hz: Math.abs(z1 - z0) / 2 + 0.25, ux: 1, uz: 0 });
      proxies.push({ cx: T.x + (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: T.z + (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2, ux: 1, uz: 0, stone: 3 }); };
    // each wall is built from stepped courses so the ruined crown and the breach are blocky, like fallen masonry
    const wallRun = (ax, az, bx, bz, nx, nz, gap) => { const n = 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; const top = T.h - r() * 9 - (i === 0 || i === n - 1 ? 0 : r() * 4);
        const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        const inGap = gap && t1 > gap[0] && t0 < gap[1];
        const a = [Math.min(x0, x1) - (nx ? 0 : 0), Math.min(z0, z1)], bq = [Math.max(x0, x1), Math.max(z0, z1)];
        const X0 = nx ? (nx > 0 ? ax - w : ax) : a[0], X1 = nx ? (nx > 0 ? ax : ax + w) : bq[0], Z0 = nz ? (nz > 0 ? az - w : az) : a[1], Z1 = nz ? (nz > 0 ? az : az + w) : bq[1];
        if (inGap) { seg(X0, Z0, X1, Z1, gap[2] + r() * 1.5, top); } else seg(X0, Z0, X1, Z1, -3, top); } };
    wallRun(-h, -h, h, -h, 0, -1, null);            // north wall (outer face at z=-h): inner offset handled by nz
    wallRun(h, -h, h, h, 1, 0, null);               // east
    wallRun(h, h, -h, h, 0, 1, [0.25, 0.75, 7.5]);  // south wall with the boat-sized breach
    wallRun(-h, h, -h, -h, -1, 0, [0.4, 0.6, 9]);   // west wall with a high window gap toward the sun
    lanterns.push({ x: T.x + 3.5, y: 1.6, z: T.z - 3.5, id: 'tower' });
  }

  // ---------- islets, trees, rocks ----------
  const islet = (x, z, r, h = 0.7) => { islets.push({ x, z, r, h, seed: Math.floor(R() * 999) }); colliders.push({ type: 'circle', x, z, r: r * 0.62 }); proxies.push({ cyl: 1, x, z, r: r * 0.6, y0: -2, y1: h * 0.6, alb: [0.12, 0.13, 0.06] }); };
  const tree = (x, z, kind, s, o = {}) => { trees.push({ x, z, y: o.y ?? -0.25, kind, s, rot: R() * 6.283, tilt: (R() - 0.5) * 0.16, ...o }); if (!o.noCol) colliders.push({ type: 'circle', x, z, r: 0.35 * s }); proxies.push({ cyl: 1, x, z, r: 1.5 * s, y0: (o.y ?? 0) + 1.6 * s, y1: (o.y ?? 0) + 3.8 * s, alb: [0.07, 0.11, 0.03], leaf: 1 }); };
  const KINDS = ['island_tree_01', 'island_tree_02', 'island_tree_03', 'tree_small_02'];
  const grove = (x, z, r, n, smin = 2.0, smax = 3.2) => { islet(x, z, r); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * 0.55; tree(x + Math.cos(a) * d, z + Math.sin(a) * d, pick(KINDS), smin + R() * (smax - smin), { y: 0.1 }); } };
  // basin
  grove(18, -6, 9, 3, 2.4, 3.4); grove(-28, 24, 6, 2); grove(-30, -28, 5, 1, 2.6, 3.2); grove(34, 30, 5, 2, 1.8, 2.6);
  // mangrove edges: trees standing in the water against the fronts
  const edgeTrees = (p0, p1, n, off) => { for (let i = 0; i < n; i++) { const t = (i + R()) / n; tree(p0[0] + (p1[0] - p0[0]) * t + (R() - 0.5) * 2 + off[0], p0[1] + (p1[1] - p0[1]) * t + (R() - 0.5) * 2 + off[1], pick(KINDS), 1.6 + R() * 1.5, { y: -0.5 - R() * 0.4 }); } };
  edgeTrees([-50, 50], [-50, -40], 7, [3, 0]); edgeTrees([50, -40], [50, 50], 6, [-3, 0]); edgeTrees([-45, -44], [-12, -44], 3, [0, 3]); edgeTrees([14, 52], [48, 52], 3, [0, -3]);
  edgeTrees([-7, 150], [-7, 80], 2, [1.6, 0]);
  // Violet Court
  islet(-146, 10, 11, 0.9); trees.push({ x: -146, z: 10, y: 0.3, kind: 'jacaranda_tree', s: 1.0, rot: 1.2, tilt: 0, hero: 1 }); colliders.push({ type: 'circle', x: -146, z: 10, r: 2.2 });
  proxies.push({ cyl: 1, x: -146, z: 10, r: 10, y0: 8, y1: 19, alb: [0.25, 0.17, 0.4], leaf: 1 });
  edgeTrees([-168, 40], [-168, -20], 4, [3, 0]); edgeTrees([-124, -20], [-124, 0], 2, [-3, 0]);
  // the mere around the Hollow Tower: many small islets under a canopy
  for (let i = 0; i < 26; i++) { const x = 122 + R() * 92, z = -74 + R() * 128; if (Math.hypot(x - tower.x, z - tower.z) < 16 || (x < 132 && Math.abs(z + 14) < 12)) continue; grove(x, z, 3.5 + R() * 3.5, 1 + Math.floor(R() * 3), 2.0, 3.6); }
  for (let i = 0; i < 30; i++) { const a = -1.3 + R() * 2.6, rad = 100 + R() * 22; tree(168 + Math.cos(a) * rad * 0.62, -10 + Math.sin(a) * rad * 0.9, pick(KINDS), 2.6 + R() * 1.6, { y: -0.4 }); }
  // outer lagoon
  grove(-52, -150, 7, 3, 2.4, 3.6); grove(46, -176, 8, 3, 2.2, 3.4); grove(-118, -214, 9, 4); grove(96, -236, 7, 3); grove(18, -214, 5, 2); grove(-30, -252, 6, 2);
  edgeTrees([-70, -116], [-14, -116], 5, [0, -3]); edgeTrees([14, -116], [72, -116], 5, [0, -3]);

  // karst pillars: the near ones can be sailed around, the far ones stand in the mist
  const pillar = (x, z, r, h, o = {}) => { pillars.push({ x, z, r, h, seed: Math.floor(R() * 9999), ...o }); if (!o.far) colliders.push({ type: "circle", x, z, r: r * 0.92 }); proxies.push({ cyl: 1, x, z, r: r * 0.85, y0: -3, y1: Math.min(h, 60), alb: [0.2, 0.15, 0.1] }); };
  pillar(-66, -206, 15, 150); pillar(78, -196, 19, 190); pillar(-150, -170, 22, 170); pillar(152, -150, 17, 140); pillar(36, -262, 11, 120);
  pillar(-96, -288, 20, 210); pillar(120, -300, 24, 230); pillar(-30, -372, 26, 260); pillar(48, -380, 16, 180);
  for (let i = 0; i < 34; i++) { const a = Math.PI * (1.02 + R() * 0.96), rad = 420 + R() * 520; pillar(Math.cos(a) * rad + (R() - 0.5) * 80, -160 + Math.sin(a) * rad * 0.9, 18 + R() * 30, 160 + R() * 260, { far: 1 }); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.283, rad = 380 + R() * 300; const x = Math.cos(a) * rad, z = 40 + Math.sin(a) * rad; if (z < -150) continue; pillar(x, z, 22 + R() * 30, 200 + R() * 240, { far: 1 }); }
  // rock walls that close the mere and the lagoon flanks
  for (let i = 0; i < 12; i++) { const t = i / 11; pillar(226 + Math.sin(t * 9) * 10, -104 + t * 190, 20 + R() * 8, 50 + R() * 60, { wall: 1 }); }
  for (let i = 0; i < 6; i++) { pillar(128 + i * 19, -98 - (i % 2) * 8, 15 + R() * 6, 40 + R() * 50, { wall: 1 }); pillar(128 + i * 19, 74 + (i % 2) * 8, 15 + R() * 6, 40 + R() * 40, { wall: 1 }); }
  for (let i = 0; i < 9; i++) { const t = i / 8; pillar(-196 - Math.sin(t * 7) * 12, -120 - t * 200, 22 + R() * 10, 80 + R() * 90, { wall: 1 }); pillar(196 + Math.sin(t * 5) * 14, -118 - t * 200, 22 + R() * 10, 80 + R() * 90, { wall: 1 }); }

  for (let i = 0; i < 7; i++) { pillar(-92 - i * 17, -104 + (i % 2) * 10 - i * 2, 14 + R() * 6, 45 + R() * 70, { wall: 1 }); pillar(92 + i * 17, -104 + (i % 2) * 10 - i * 2, 14 + R() * 6, 45 + R() * 70, { wall: 1 }); }
  pillar(100, 46, 15, 46, { wall: 1 }); pillar(110, 68, 16, 70, { wall: 1 }); pillar(104, -42, 14, 52, { wall: 1 }); pillar(110, -68, 16, 80, { wall: 1 }); pillar(118, -92, 14, 60, { wall: 1 });
  pillar(240, 80, 30, 90, { wall: 1 }); pillar(240, -110, 30, 110, { wall: 1 }); pillar(214, 66, 14, 60, { wall: 1 });
  // shrine lanterns that wake when the boat comes near (one per discovery, plus strays)
  lanterns.push({ x: -6.2, y: 2.3, z: 118, id: 'narrows' }, { x: 6.3, y: 2.0, z: 60, id: 'bridge' }, { x: 12, y: 1.2, z: -3, id: 'basin' }, { x: -141, y: 1.4, z: 14, id: 'court' },
    { x: 37, y: 2.2, z: -51, id: 'bell' }, { x: -86, y: 2.4, z: -151, id: 'roost' }, { x: 7.6, y: 2.4, z: -298, id: 'gate' });
  // mooring posts, steps and small things at the water's edge
  for (let i = 0; i < 70; i++) { const b = blocks[Math.floor(R() * blocks.length)]; if (!b.ornate[0] || b.y0 > 0) continue; const s = 1 + R() * (b.W - 2), out = 0.9 + R() * 0.8;
    props.push({ kind: pick(['post', 'post', 'post', 'pot', 'crate', 'barrel']), x: b.c0[0] + b.d[0] * s - b.l[0] * out, z: b.c0[1] + b.d[1] * s - b.l[1] * out, rot: R() * 6.28, s: 0.8 + R() * 0.5, seed: i }); }

  const bounds = { x0: -330, x1: 330, z0: -420, z1: 260 };
  return { blocks, inst, boxes, colliders, proxies, trees, islets, pillars, props, lanterns, arches, tower, bounds };
}

// ---------- collision: signed distance (positive = free water) and its gradient ----------
export function makeCollision(colliders) {
  const cell = 16, grid = new Map();
  const key = (i, j) => i * 4096 + j;
  for (const c of colliders) { const r = c.type === 'circle' ? c.r : Math.hypot(c.hx, c.hz); const x = c.type === 'circle' ? c.x : c.cx, z = c.type === 'circle' ? c.z : c.cz;
    for (let i = Math.floor((x - r - 8) / cell); i <= Math.floor((x + r + 8) / cell); i++) for (let j = Math.floor((z - r - 8) / cell); j <= Math.floor((z + r + 8) / cell); j++) { const k = key(i + 2048, j + 2048); (grid.get(k) || grid.set(k, []).get(k)).push(c); } }
  function dist(x, z) { const list = grid.get(key(Math.floor(x / cell) + 2048, Math.floor(z / cell) + 2048)); let d = 8; if (!list) return d;
    for (const c of list) { let q; if (c.type === 'circle') q = Math.hypot(x - c.x, z - c.z) - c.r; else { const dx = x - c.cx, dz = z - c.cz, lx = Math.abs(dx * c.ux + dz * c.uz) - c.hx, lz = Math.abs(-dx * c.uz + dz * c.ux) - c.hz; q = Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(Math.max(lx, lz), 0); } if (q < d) d = q; } return d; }
  function grad(x, z, out) { const e = 0.25; const gx = dist(x + e, z) - dist(x - e, z), gz = dist(x, z + e) - dist(x, z - e); const l = Math.hypot(gx, gz) || 1; out[0] = gx / l; out[1] = gz / l; return out; }
  return { dist, grad };
}

// The outer lagoon has no wall to the north: beyond this ellipse the mist thickens and a slow current carries the boat back.
export function lagoonEdge(x, z) { if (z > -112) return 0; const e = Math.hypot(x / 185, (z + 228) / 150); return Math.max(0, e - 1); }
