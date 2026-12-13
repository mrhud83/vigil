// world/nave/shell.js — the structural shell of the NAVE zone below y 10.2: ground slab (with the hole left open), arcade piers with
// niches / torn bronze bands, haunched arcade beams, coffered aisle ceilings, aisle outer walls with pilasters, buttress fins and
// lattice windows, the south front wall with the stepped portal surround and the two tower doors, and the bronze portal doors.
import { GROUP, FLAG } from '../kit.js';
import { MAT } from '../defs.js';
import { P } from '../plan.js';
import { rng, rr, pick, qn, prism, cbox, chamferRect, rebar, hash, PI } from './util.js';

export const FT = -0.08;                     // top of the structural slab (the stone floor layer sits on it up to y 0)
export const TOP = P.SPLIT_Y;                // 10.2
export const PIERS = P.PIER_Z;
export const BAYS = [-52, -44, -36, -28, -20, -12, -4];   // centres of the bays between pier lines (window axes)
export const AISLE_CEIL = 9.0;
export const NICHE = { y0: 0.9, y1: 3.6, w: 1.2, d: 0.55 };
export const H = P.HOLE_NAVE;
export const FLOOD = { x0: -6.6, x1: 6.2, z0: -20.2, z1: -8.6, cx: -0.3, cz: -14.2, rx: 6.0, rz: 5.4, depth: 0.2 };

// x-extruded convex polygon in the (z, y) plane, from x0 to x1
export function prismX(b, zy, x0, x1, skip = '') {
  const n = zy.length; let cz = 0, cy = 0; for (const p of zy) { cz += p[0]; cy += p[1]; } cz /= n; cy /= n;
  const pts = (x) => zy.map((p) => [x, p[1], p[0]]);
  if (!skip.includes('+x')) { const q = pts(x1); const f = V3c(q); if (f > 0) b.poly(q); else b.poly(q.slice().reverse()); }
  if (!skip.includes('-x')) { const q = pts(x0); const f = V3c(q); if (f < 0) b.poly(q); else b.poly(q.slice().reverse()); }
  for (let i = 0; i < n; i++) {
    const p = zy[i], q = zy[(i + 1) % n]; let nz = q[1] - p[1], ny = -(q[0] - p[0]);
    if (nz * ((p[0] + q[0]) / 2 - cz) + ny * ((p[1] + q[1]) / 2 - cy) < 0) { nz = -nz; ny = -ny; }
    qn(b, [x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], [0, ny, nz]);
  }
}
// sign of the x component of the polygon normal (for winding)
function V3c(q) { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], c = q[(i + 1) % q.length]; s += (a[1] - c[1]) * (a[2] + c[2]); } return s; }

export function buildShell(b, lib) {
  const R = rng(41);
  b.push().group(GROUP.OPAQUE).flags(0).tint(1).tess(4);
  slab(b);
  for (const s of [-1, 1]) for (let i = 0; i < PIERS.length; i++) pier(b, s, PIERS[i], i, R);
  for (const s of [-1, 1]) arcade(b, s);
  for (const s of [-1, 1]) aisleCeiling(b, s, R);
  for (const s of [-1, 1]) aisleWall(b, s, R);
  frontWall(b, R);
  doors(b, R);
  b.pop();
}

// ---------------------------------------------------------------- ground slab (y -0.6 .. FT), hole left open
function slab(b) {
  b.mat(MAT.CONCRETE_ROUGH).tint(0.7, 0.68, 0.65).lm(2);
  const X = 17.0;
  b.box(-X, P.UNDER, -56, X, FT, H.z0, '-y');
  const F = FLOOD;
  b.box(-X, P.UNDER, H.z1, X, FT, F.z0, "-y");
  b.box(-X, P.UNDER, F.z0, F.x0, FT, F.z1, "-y-z+z");
  b.box(F.x1, P.UNDER, F.z0, X, FT, F.z1, "-y-z+z");
  b.box(F.x0, P.UNDER, F.z0, F.x1, -0.34, F.z1, "-y-z+z-x+x");
  b.box(-X, P.UNDER, F.z1, X, FT, 0, "-y+z");
  b.box(-X, P.UNDER, H.z0, H.x0, FT, H.z1, "-y+z-z");
  b.box(H.x1, P.UNDER, H.z0, X, FT, H.z1, "-y+z-z");
  b.lm(10);
}

// ---------------------------------------------------------------- arcade piers (x 8..10, z c-1..c+1), y -0.15 .. 10.2
function pier(b, s, c, i, R) {
  const x0 = s < 0 ? -10 : 8, x1 = s < 0 ? -8 : 10, xc = s * 9, z0 = c - 1, z1 = c + 1, ch = 0.14;
  const tintP = [0.98 + 0.06 * hash(i, s), 0.97 + 0.05 * hash(s, i), 0.95];
  // ---- base: travertine-clad plinth around the shaft foot, some panels prised off (core + fixings show)
  b.mat(MAT.CONCRETE_ROUGH).tint(0.85, 0.83, 0.8).lm(8);
  const px0 = x0 - 0.2, px1 = x1 + 0.2, pz0 = z0 - 0.2, pz1 = z1 + 0.2, py1 = 0.62;
  cbox(b, px0 + 0.05, -0.15, pz0 + 0.05, px1 - 0.05, py1 - 0.06, pz1 - 0.05, 0.04, { skip: '-y' });
  // cladding panels: two per face, 5 cm thick, a coping slab on top
  const faces = [[px0, pz0, px1, pz0, [0, 0, -1]], [px1, pz0, px1, pz1, [1, 0, 0]], [px1, pz1, px0, pz1, [0, 0, 1]], [px0, pz1, px0, pz0, [-1, 0, 0]]];
  let k = 0;
  for (const [ax, az, bx, bz, n] of faces) for (let h = 0; h < 2; h++, k++) {
    const t0 = h / 2 + 0.004, t1 = (h + 1) / 2 - 0.004, xa = ax + (bx - ax) * t0, za = az + (bz - az) * t0, xb = ax + (bx - ax) * t1, zb = az + (bz - az) * t1;
    const gone = hash(i * 8 + k, s, 3) < 0.28, cracked = hash(i * 8 + k, s, 4) < 0.25;
    const o = [-n[0] * 0.05, -n[2] * 0.05];
    if (gone) {   // fixings left in the core: four bronze cramps
      b.mat(MAT.BRONZE).tint(0.7, 0.75, 0.7);
      for (const f of [[0.2, 0.15], [0.8, 0.15], [0.2, 0.45], [0.8, 0.45]]) {
        const fx = xa + (xb - xa) * f[0] + o[0], fz = za + (zb - za) * f[0] + o[1];
        b.box(Math.min(fx, fx + n[0] * 0.04) - 0.012, f[1], Math.min(fz, fz + n[2] * 0.04) - 0.012, Math.max(fx, fx + n[0] * 0.04) + 0.012, f[1] + 0.03, Math.max(fz, fz + n[2] * 0.04) + 0.012);
      }
      continue;
    }
    b.mat(MAT.TRAVERTINE).tint(0.95 + 0.1 * hash(k, i), 0.93 + 0.08 * hash(i, k), 0.86);
    const lx0 = Math.min(xa, xb, xa + o[0]), lx1 = Math.max(xa, xb, xa + o[0]), lz0 = Math.min(za, zb, za + o[1]), lz1 = Math.max(za, zb, za + o[1]);
    const top = cracked ? py1 - 0.06 - rr(R, 0.05, 0.2) : py1 - 0.06;
    b.box(lx0, -0.02, lz0, lx1, top, lz1, '-y');
  }
  b.mat(MAT.TRAVERTINE).tint(0.9, 0.88, 0.82);
  cbox(b, px0 - 0.03, py1 - 0.06, pz0 - 0.03, px1 + 0.03, py1, pz1 + 0.03, 0.06, { skip: '-y' });
  // ---- shaft sections (board-marked concrete); niche in the NORTH face (statues face north)
  b.mat(MAT.CONCRETE_BOARD).tint(...tintP).lm(9);
  const full = chamferRect(x0, z0, x1, z1, ch), inset = (d) => chamferRect(x0 + d, z0 + d, x1 - d, z1 - d, ch * 0.8);
  const sec = (y0, y1, skip = '') => prism(b, full, y0, y1, { skip });
  const nx0 = xc - NICHE.w / 2, nx1 = xc + NICHE.w / 2, nz = z1 - NICHE.d;
  sec(py1 - 0.1, NICHE.y0, '-y');
  // niche level: rear block + two cheeks
  prism(b, chamferRect(x0, z0, x1, nz, [ch, ch, 0, 0]), NICHE.y0, 4.1, { skip: '+y-y' });
  prism(b, chamferRect(x0, nz, nx0, z1, [0, 0, 0, ch]), NICHE.y0, 4.1, { skip: '+y-y' });
  prism(b, chamferRect(nx1, nz, x1, z1, [0, 0, ch, 0]), NICHE.y0, 4.1, { skip: '+y-y' });
  // niche head: a splayed lintel (sloped soffit)
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.92, 0.9, 0.87);
  prismX(b, [[nz, NICHE.y1], [z1, NICHE.y1 + 0.22], [z1, 4.1], [nz, 4.1]], nx0, nx1, '+x-x');
  b.mat(MAT.CONCRETE_BOARD).tint(...tintP);
  sec(4.1, 4.4, '+y');
  const band = (y0, y1) => {
    b.mat(MAT.CONCRETE_ROUGH).tint(0.75, 0.74, 0.7); prism(b, inset(0.035), y0 - 0.01, y1 + 0.01, { skip: '+y-y' });
    b.mat(MAT.CONCRETE_BOARD).tint(...tintP);
  };
  band(4.4, 4.7); sec(4.7, 6.2, '');
  b.mat(MAT.CONCRETE_ROUGH).tint(0.8); prism(b, inset(0.025), 6.2, 6.25, { skip: '+y-y' }); b.mat(MAT.CONCRETE_BOARD).tint(...tintP);
  sec(6.25, 7.8, ''); band(7.8, 8.1); sec(8.1, TOP, '+y');
  // ---- bronze band fixings and torn remnants
  for (const by of [4.4, 7.8]) {
    for (let f = 0; f < 4; f++) {
      const along = f % 2 === 0, zf = f === 0 ? z0 + 0.035 : f === 2 ? z1 - 0.035 : 0, xf = f === 1 ? x1 - 0.035 : f === 3 ? x0 + 0.035 : 0, out = [[0, -1], [1, 0], [0, 1], [-1, 0]][f];
      const remnant = hash(i * 4 + f, by * 10, s) < 0.22;
      if (remnant) {   // a strip of the bronze still screwed on, the free end torn and bent away from the pier
        b.mat(MAT.BRONZE).tint(0.85, 0.9, 0.8);
        const L0 = rr(R, 0.5, 1.1), dir = R() < 0.5 ? 1 : -1;
        if (along) {
          const zz = zf + out[1] * 0.012, xs = dir > 0 ? x0 + 0.15 : x1 - 0.15;
          b.box(Math.min(xs, xs + dir * L0), by + 0.02, Math.min(zz, zz + out[1] * 0.012), Math.max(xs, xs + dir * L0), by + 0.28, Math.max(zz, zz + out[1] * 0.012));
          b.push().translate(xs + dir * L0, by + 0.02, zz).rotY(dir * out[1] * rr(R, 0.4, 0.9)).rotZ(rr(R, -0.25, 0.1));
          b.box(Math.min(0, dir * 0.5), 0, -0.006, Math.max(0, dir * 0.5), 0.26, 0.006); b.pop();
        } else {
          const xx = xf + out[0] * 0.012, zs = dir > 0 ? z0 + 0.15 : z1 - 0.15;
          b.box(Math.min(xx, xx + out[0] * 0.012), by + 0.02, Math.min(zs, zs + dir * L0), Math.max(xx, xx + out[0] * 0.012), by + 0.28, Math.max(zs, zs + dir * L0));
        }
      }
      b.mat(MAT.RUST_STEEL).tint(1);
      for (let q = 0; q < 5; q++) {   // bolt stubs where the bronze was
        const t = 0.15 + q * 0.175, yb = by + (q % 2 ? 0.08 : 0.22);
        const px = along ? x0 + (x1 - x0) * t : xf, pz = along ? zf : z0 + (z1 - z0) * t;
        b.push().translate(px, yb, pz);
        if (along) b.rotX(out[1] * PI / 2); else b.rotZ(-out[0] * PI / 2);
        b.cyl(0, 0, 0, 0.011, 0.035, { segs: 5, caps: false }); b.pop();
      }
    }
  }
  b.collide(px0, -0.1, pz0, px1, TOP, pz1);
  b.lm(10);
}

// ---------------------------------------------------------------- haunched arcade beams between piers (x inset 5 cm)
function arcade(b, s) {
  const xa = s < 0 ? -9.95 : 8.05, xb = s < 0 ? -8.05 : 9.95;
  const spans = [[-56.05, PIERS[0] - 0.95]];
  for (let i = 0; i < PIERS.length - 1; i++) spans.push([PIERS[i] + 0.95, PIERS[i + 1] - 0.95]);
  spans.push([PIERS[PIERS.length - 1] + 0.95, 0]);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9).lm(7);
  const yb = 7.6, yh = 6.5, hl = 1.1;
  for (const [za, zb] of spans) {
    prismX(b, [[za, yh], [za + hl, yb], [za + hl, TOP], [za, TOP]], xa, xb);
    b.box(xa, yb, za + hl, xb, TOP, zb - hl, '-z+z');
    prismX(b, [[zb - hl, yb], [zb, yh], [zb, TOP], [zb - hl, TOP]], xa, xb);
    // drip / shadow groove along the soffit
    b.mat(MAT.CONCRETE_ROUGH).tint(0.7);
    b.box(xa + 0.3, yb - 0.04, za + hl, xb - 0.3, yb + 0.01, zb - hl, '+y');
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9);
  }
  b.lm(10);
}

// ---------------------------------------------------------------- aisle ceiling: slab 9..10.2, transverse beams at pier lines, coffer ribs
function aisleCeiling(b, s, R) {
  const X = (a, c) => (s < 0 ? [-c, -a] : [a, c]);
  const [cx0, cx1] = X(9.9, 17.0);
  b.mat(MAT.CONCRETE_BOARD).tint(1.05, 1.02, 0.97).lm(5);
  // west: the gallery's fallen bay tore through the aisle ceiling (z -31..-25): open to the sky, jagged edges, rebar hanging
  const HOLE = s < 0 ? [-31, -25] : null;
  if (HOLE) {
    b.box(cx0, AISLE_CEIL, -56.05, cx1, TOP, HOLE[0]); b.box(cx0, AISLE_CEIL, HOLE[1], cx1, TOP, -0.75);
    b.mat(MAT.CONCRETE_SPALLED).tint(0.8).lm(0);
    for (const [ze, dz] of [[HOLE[0], 1], [HOLE[1], -1]]) {
      for (let x = 9.9; x < 17.0 - 0.01; x += 0.45) {
        const d = 0.08 + 0.5 * hash(x * 7, ze, 3), dd = 0.08 + 0.5 * hash(x * 7 + 0.45 * 7, ze, 3), [a, c] = X(x, Math.min(x + 0.45, 17.0));
        const za = ze, zb = ze + dz * Math.min(d, dd);
        b.box(a, AISLE_CEIL + 0.15 * hash(x, ze, 9), Math.min(za, zb), c, TOP, Math.max(za, zb), '');
        if (hash(x, ze, 4) < 0.6) rebar(b, R, [s * (x + 0.2), AISLE_CEIL + 0.1, ze + dz * 0.05], [0, -1, dz * 0.4], 0.4 + 1.6 * hash(x, ze, 6), 0.009, MAT.RUST_STEEL);
      }
    }
    b.mat(MAT.CONCRETE_BOARD).tint(1.05, 1.02, 0.97).lm(5);
  } else b.box(cx0, AISLE_CEIL, -56.05, cx1, TOP, -0.75);
  // transverse downstand beams at each pier line
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.85).lm(6);
  for (const c of PIERS) { const [a, d] = X(9.95, 17.02); b.box(a, 7.9, c - 0.4, d, AISLE_CEIL + 0.02, c + 0.4, '+y'); }
  // coffer ribs (longitudinal and cross), 0.2 wide, 0.45 deep
  b.mat(MAT.CONCRETE_ROUGH).tint(1.0, 0.98, 0.94).lm(0);
  const ry = AISLE_CEIL - 0.45;
  for (const xr of [11.45, 12.85, 14.25, 15.65]) { const [a, d] = X(xr - 0.1, xr + 0.1); if (HOLE) { b.box(a, ry, -56.05, d, AISLE_CEIL + 0.02, HOLE[0] - 0.2, '+y'); b.box(a, ry, HOLE[1] + 0.2, d, AISLE_CEIL + 0.02, -0.75, '+y'); } else b.box(a, ry, -56.05, d, AISLE_CEIL + 0.02, -0.75, '+y'); }
  const lines = [-56, ...PIERS, -0.75];
  for (let k = 0; k < lines.length - 1; k++) {
    const za = lines[k] + (k === 0 ? 0 : 0.4), zb = lines[k + 1] - (k === lines.length - 2 ? 0 : 0.4), n = Math.round((zb - za) / 1.5);
    for (let j = 1; j < n; j++) { const z = za + (zb - za) * j / n, [a, d] = X(10.0, 16.9); if (HOLE && z > HOLE[0] - 0.3 && z < HOLE[1] + 0.3) continue; b.box(a, ry, z - 0.1, d, AISLE_CEIL + 0.02, z + 0.1, '+y'); }
  }
  b.lm(10);
}

// ---------------------------------------------------------------- aisle outer wall (x 17..18.5) with windows, pilasters, fins
export const WIN = { w: 2.8, y0: 0.95, y1: 7.4 };
export const BREACH = (s, bc) => s > 0 && (bc === -36 || bc === -28);   // east aisle: the wall burst out round these windows (light for the restorers)
function aisleWall(b, s, R) {
  const X = (a, c) => (s < 0 ? [-c, -a] : [a, c]);
  const [w0, w1] = X(17, 18.5);
  const tint = s < 0 ? [0.93, 0.92, 0.9] : [0.97, 0.94, 0.9];
  b.mat(MAT.CONCRETE_BOARD).tint(...tint).lm(8);
  // the wall runs z -56 .. 0, cut by one window per bay. Outside it goes down to the apron (y -1.2), except over the areaway (east, z -9.5..-0.75: -0.6)
  const bot = (za, zb) => (s > 0 && zb > P.AREAWAY.z0 + 0.01 ? P.UNDER : P.APRON_Y - 0.45);
  let z = -56;
  const seg = (za, zb, y0, y1, skip = '') => b.box(w0, y0, za, w1, y1, zb, skip);
  for (const bc of BAYS) {
    const br = BREACH(s, bc), hw = br ? 1.9 : WIN.w / 2, wa = bc - hw, wb = bc + hw, head = br ? 8.95 : WIN.y1;
    pieceWall(z, wa);
    seg(wa, wb, bot(wa, wb), WIN.y0, ''); seg(wa, wb, head, TOP, '');
    if (br) {   // the wall above and beside the window burst out: ragged edges of the opening, rebar
      const Rb = rng(77 + bc);
      for (let y = WIN.y0; y < head - 0.05; y += 0.4) for (const [e, d] of [[wa, 1], [wb, -1]]) { const t = rr(Rb, 0.05, 0.45); b.box(w0, y, Math.min(e, e + d * t), w1, Math.min(y + 0.42, head), Math.max(e, e + d * t), ''); }
      for (let zz = wa; zz < wb - 0.05; zz += 0.4) { const t = rr(Rb, 0.05, 0.7); b.box(w0, head - t, zz, w1, head, Math.min(zz + 0.42, wb), '-y'); if (Rb() < 0.5) rebar(b, Rb, [s * 17.75, head - t, zz + 0.2], [rr(Rb, -0.3, 0.3), -1, rr(Rb, -0.3, 0.3)], rr(Rb, 0.3, 1.0), 0.009, MAT.RUST_STEEL); b.mat(MAT.CONCRETE_BOARD).tint(...tint).lm(8); }
    }
    z = wb;
  }
  pieceWall(z, 0);
  function pieceWall(a, c) {
    if (s > 0 && a < P.AREAWAY.z0 && c > P.AREAWAY.z0) { pieceWall(a, P.AREAWAY.z0); pieceWall(P.AREAWAY.z0, c); return; }
    if (c > -0.75) { seg(a, -0.75, bot(a, c), TOP, '+z'); seg(-0.75, 0, bot(a, c), AISLE_CEIL, '+z'); return; }
    seg(a, c, bot(a, c), TOP, '');
  }
  // inner relief: pilasters at each pier line, a travertine dado with missing slabs, a string course at 7.6
  for (const c of PIERS) {
    const [a, d] = X(16.35, 17.05);
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.95, 0.93, 0.9).lm(8);
    cbox(b, a, -0.15, c - 0.7, d, 7.95, c + 0.7, 0.06, { skip: '-y+y' }); b.collide(a, 0, c - 0.7, d, 7.95, c + 0.7);
  }
  // string course (projecting ledge) between pilasters
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.85).lm(0);
  { const [a, d] = X(16.8, 17.02); b.box(a, 7.55, -56, d, 7.7, -0.75, ''); }
  // dado of travertine slabs (1.1 m high), one row, several prised off
  b.lm(6);
  for (let zz = -56; zz < -0.2; zz += 1.2) {
    const za = zz + 0.004, zb = Math.min(zz + 1.2, -0.1) - 0.004;
    if (PIERS.some((c) => zb > c - 0.75 && za < c + 0.75)) continue;
    if (BAYS.some((bc) => { const hw = BREACH(s, bc) ? 1.95 : WIN.w / 2; return zb > bc - hw && za < bc + hw; })) continue;
    const r = hash(zz * 10, s, 7);
    if (r < 0.3) continue;   // gone: bare wall shows
    const tilt = r > 0.9;
    b.mat(MAT.TRAVERTINE).tint(0.9 + 0.12 * hash(zz, s), 0.88 + 0.08 * hash(s, zz), 0.8);
    const [a, d] = X(16.95, 17.0);
    if (tilt) { b.push().translate(s * 16.95, 0, (za + zb) / 2).rotZ(s * 0.12); b.box(s < 0 ? 0 : -0.05, 0, za - (za + zb) / 2, s < 0 ? 0.05 : 0, 1.05, zb - (za + zb) / 2); b.pop(); }
    else b.box(a, -0.02, za, d, 1.1 - (r > 0.8 ? 0.25 : 0), zb, '-y');
  }
  // outside: buttress fins and a foundation course
  b.mat(MAT.CONCRETE_BOARD).tint(0.85, 0.83, 0.8).lm(3);
  for (const c of PIERS) {
    if (s > 0 && c > P.AREAWAY.z0) { const [a, d] = X(18.5, 19.3); b.box(a, P.UNDER, c - 0.5, d, TOP, c + 0.5, '-y'); continue; }
    const [a, d] = X(18.5, 19.4); b.box(a, P.APRON_Y - 0.5, c - 0.5, d, TOP, c + 0.5, '-y');
  }
  { const [a, d] = X(18.5, 18.75); b.box(a, P.APRON_Y - 0.5, -56, d, -0.5, s > 0 ? P.AREAWAY.z0 - 1.0 : -0.2, '-y'); }
  // window: sill, lattice, the odd surviving pane
  for (const bc of BAYS) windowLattice(b, s, bc, R);
  b.lm(10);
}

function windowLattice(b, s, bc, R) {
  const X = (a, c) => (s < 0 ? [-c, -a] : [a, c]);
  const wa = bc - WIN.w / 2, wb = bc + WIN.w / 2, seed = Math.round(bc * 3 + s * 100);
  const Rw = rng(1000 + seed);
  // inner sill: travertine, chipped
  b.mat(MAT.TRAVERTINE).tint(0.88, 0.86, 0.8).lm(0);
  { const [a, d] = X(16.85, 17.4); b.box(a, WIN.y0 - 0.06, wa - 0.05, d, WIN.y0 + 0.04, wb + 0.05, ''); }
  // lattice in the middle of the wall depth: mullions 0.14 x 0.3, transoms; some lengths broken out
  const [lx0, lx1] = X(17.6, 17.9);
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.9, 0.88, 0.86).lm(0);
  const cols = [wa + WIN.w * 0.25, wa + WIN.w * 0.5, wa + WIN.w * 0.75], rows = []; for (let y = WIN.y0 + 0.9; y < WIN.y1 - 0.3; y += 0.92) rows.push(y);
  const broken = (k) => hash(seed, k, 11) < 0.3;
  // broken out entirely (light for the stories in the aisles): stumps of the mullions, rebar
  if ((s > 0 ? [-52, -36, -28, -20, -12] : [-44, -12]).includes(bc)) {
    cols.forEach((zc) => {
      const yb = WIN.y0 + rr(Rw, 0.15, 0.6), ya = WIN.y1 - rr(Rw, 0.2, 0.9);
      b.box(lx0, WIN.y0, zc - 0.07, lx1, yb, zc + 0.07); b.box(lx0, ya, zc - 0.07, lx1, WIN.y1, zc + 0.07);
      b.mat(MAT.RUST_STEEL); for (const yy of [yb, ya]) rebar(b, Rw, [s * 17.75, yy, zc], [rr(Rw, -0.2, 0.2), yy === yb ? 1 : -1, rr(Rw, -0.3, 0.3)], rr(Rw, 0.1, 0.35), 0.006);
      b.mat(MAT.CONCRETE_SMOOTH);
    });
    return;
  }
  cols.forEach((zc, ci) => {
    // a mullion may be snapped: its middle third gone, jagged ends
    if (broken(ci)) {
      const yb = rr(Rw, 2.2, 4.0), ya = yb + rr(Rw, 1.0, 2.2);
      b.box(lx0, WIN.y0, zc - 0.07, lx1, yb, zc + 0.07); b.box(lx0, ya, zc - 0.07, lx1, WIN.y1, zc + 0.07);
      b.mat(MAT.RUST_STEEL); for (const yy of [yb, ya]) for (const dz of [-0.03, 0.03]) rebar(b, Rw, [s * 17.75, yy, zc + dz], [rr(Rw, -0.2, 0.2), yy === yb ? 1 : -1, rr(Rw, -0.3, 0.3)], rr(Rw, 0.12, 0.3), 0.006);
      b.mat(MAT.CONCRETE_SMOOTH);
    } else b.box(lx0, WIN.y0, zc - 0.07, lx1, WIN.y1, zc + 0.07);
  });
  rows.forEach((y, ri) => {
    const edges = [wa, ...cols, wb];
    for (let k = 0; k < edges.length - 1; k++) { if (hash(seed, ri * 7 + k, 12) < 0.18) continue; b.box(lx0 + 0.02, y - 0.06, edges[k] + (k ? 0.07 : 0), lx1 - 0.02, y + 0.06, edges[k + 1] - (k < edges.length - 2 ? 0.07 : 0)); }
  });
  // surviving dirty panes (glass group): a few per window
  b.group(GROUP.GLASS).mat(0).tint(1.0, 0.95, 0.85);
  const xg = s * 17.68;
  const ys = [WIN.y0, ...rows, WIN.y1], zs = [wa, ...cols, wb];
  for (let r = 0; r < ys.length - 1; r++) for (let k = 0; k < zs.length - 1; k++) {
    if (hash(seed, r * 9 + k, 13) > 0.16) continue;
    const za = zs[k] + 0.07, zb = zs[k + 1] - 0.07, ya = ys[r] + 0.06, yb = ys[r + 1] - 0.06;
    if (hash(seed, r * 9 + k, 14) < 0.5) qn(b, [xg, ya, za], [xg, ya, zb], [xg, yb, zb], [xg, yb, za], [s, 0, 0]);
    else qn(b, [xg, ya, za], [xg, ya, zb], [xg, lerpY(ya, yb, 0.55), zb], [xg, lerpY(ya, yb, 0.3), za], [s, 0, 0]);   // half pane, broken diagonally
  }
  b.group(GROUP.OPAQUE).flags(0);
}
const lerpY = (a, c, t) => a + (c - a) * t;

// ---------------------------------------------------------------- south front wall (z -57.5..-56) below 10.2
function frontWall(b, R) {
  const z0 = P.FRONT.z0, z1 = P.FRONT.z1, PO = P.PORTAL, TD = P.TOWER_DOOR;
  b.mat(MAT.CONCRETE_BOARD).tint(0.95, 0.93, 0.9).lm(8);
  const yb = P.APRON_Y;
  const xs = [-18.5, -TD.x1, -TD.x0, PO.x0, PO.x1, TD.x0, TD.x1, 18.5];
  // solid columns between openings
  b.box(xs[0], yb, z0, xs[1], TOP, z1, '-y');
  b.box(xs[1], TD.h, z0, xs[2], TOP, z1, '-y');
  b.box(xs[2], yb, z0, xs[3], TOP, z1, '-y');
  b.box(xs[3], PO.y1, z0, xs[4], TOP, z1, '');
  b.box(xs[4], yb, z0, xs[5], TOP, z1, '-y');
  b.box(xs[5], TD.h, z0, xs[6], TOP, z1, '-y');
  b.box(xs[6], yb, z0, xs[7], TOP, z1, '-y');
  // threshold stones through the portal and the tower doors
  b.mat(MAT.MARBLE_BLACK).tint(1.4).lm(14);
  b.box(PO.x0 - 0.02, -0.3, z0 - 0.02, PO.x1 + 0.02, 0.0, z1 + 0.05, '-y');
  for (const sx of [-1, 1]) { const [a, d] = sx < 0 ? [-TD.x1, -TD.x0] : [TD.x0, TD.x1]; b.mat(MAT.TRAVERTINE).tint(0.85); b.box(a, -0.3, -58.8, d, 0.0, z1 + 0.02, '-y'); }
  // ---- exterior: stepped portal surround (three receding frames), pilaster strips, hood
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.97, 0.95, 0.92).lm(8);
  const fr = [[0.45, 0.3, 9.45], [0.9, 0.6, 9.75], [1.35, 0.9, 10.2]];
  for (const [w, d, h] of fr) {
    b.box(PO.x0 - w, -0.02, z0 - d, PO.x0 - w + 0.45, h, z0, '-y+z');
    b.box(PO.x1 + w - 0.45, -0.02, z0 - d, PO.x1 + w, h, z0, '-y+z');
    b.box(PO.x0 - w + 0.45, h - 0.45, z0 - d, PO.x1 + w - 0.45, h, z0, '+z');
  }
  // pilaster strips on the facade between portal and towers
  b.mat(MAT.CONCRETE_BOARD).tint(0.9, 0.88, 0.85).lm(6);
  for (const x of [-8.6, -6.4, 6.4, 8.6]) b.box(x - 0.3, -0.02, z0 - 0.4, x + 0.3, TOP, z0, '-y+z');
  // plinth course along the facade
  b.mat(MAT.TRAVERTINE).tint(0.82, 0.8, 0.74).lm(6);
  b.box(-10.5, -0.02, z0 - 0.12, PO.x0 - 1.35, 0.45, z0, '-y+z'); b.box(PO.x1 + 1.35, -0.02, z0 - 0.12, 10.5, 0.45, z0, '-y+z');
  // ---- interior: half-pier responds on the pier lines, string courses, portal inner frame
  b.mat(MAT.CONCRETE_BOARD).tint(0.95, 0.93, 0.9).lm(8);
  for (const s of [-1, 1]) {
    const [a, d] = s < 0 ? [-10, -8] : [8, 10];
    cbox(b, a, -0.15, z1 - 0.05, d, TOP, z1 + 0.9, [0, 0, 0.14, 0.14], { skip: '-y+y' });
  }
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.88).lm(0);
  for (const y of [3.2, 6.8]) { b.box(-8, y, z1, PO.x0 - 0.6, y + 0.14, z1 + 0.14); b.box(PO.x1 + 0.6, y, z1, 8, y + 0.14, z1 + 0.14); }
  b.mat(MAT.CONCRETE_SMOOTH).tint(0.97).lm(8);
  b.box(PO.x0 - 0.6, -0.02, z1 - 0.02, PO.x0, PO.y1 + 0.6, z1 + 0.35, '-y'); b.box(PO.x1, -0.02, z1 - 0.02, PO.x1 + 0.6, PO.y1 + 0.6, z1 + 0.35, '-y');
  b.box(PO.x0, PO.y1, z1 - 0.02, PO.x1, PO.y1 + 0.6, z1 + 0.35, '-y');
  // inner tower-door frames
  for (const s of [-1, 1]) { const [a, d] = s < 0 ? [-TD.x1, -TD.x0] : [TD.x0, TD.x1]; b.box(a - 0.25, -0.02, z1 - 0.02, a, TD.h + 0.25, z1 + 0.18, '-y'); b.box(d, -0.02, z1 - 0.02, d + 0.25, TD.h + 0.25, z1 + 0.18, '-y'); b.box(a, TD.h, z1 - 0.02, d, TD.h + 0.25, z1 + 0.18); }
  b.collide(PO.x0 - 1.35, -0.5, z0 - 0.9, PO.x0, TOP, z0 + 0.1); b.collide(PO.x1, -0.5, z0 - 0.9, PO.x1 + 1.35, TOP, z0 + 0.1);
  for (const x of [-8.6, -6.4, 6.4, 8.6]) b.collide(x - 0.3, -0.5, z0 - 0.4, x + 0.3, TOP, z0 + 0.1);
  for (const s of [-1, 1]) { const [a, d] = s < 0 ? [-10, -8] : [8, 10]; b.collide(a, -0.5, z1 - 0.1, d, TOP, z1 + 0.9); }
  b.collide(PO.x0 - 0.6, -0.5, z1 - 0.1, PO.x0, TOP, z1 + 0.35); b.collide(PO.x1, -0.5, z1 - 0.1, PO.x1 + 0.6, TOP, z1 + 0.35);
  b.lm(10);
}

// ---------------------------------------------------------------- the great bronze doors: west leaf fallen flat into the nave, east leaf ajar
export const DOOR_FALLEN = { x: -1.55, z: -51.3, rot: 0.11, w: 3.0, l: 9.0, y: 0.03 };
function doorLeaf(b, w, h, t, R, back = false) {
  // local frame: leaf from x 0..w, y 0..h, z 0..t (z = t is the face). Panels in relief, a central rib of studs
  b.mat(MAT.BRONZE).tint(0.75, 0.78, 0.7).lm(5);
  b.box(0, 0, 0, w, h, t);
  b.lm(0);
  if (back) {   // the back: a steel frame grid, rusted, under the bronze skin
    b.mat(MAT.RUST_STEEL).tint(0.9);
    for (let y = 0.4; y < h; y += 1.5) b.box(0.1, y, -0.12, w - 0.1, y + 0.12, 0);
    for (const x of [0.1, w / 2 - 0.06, w - 0.22]) b.box(x, 0.1, -0.14, x + 0.12, h - 0.1, 0);
    return;
  }
  b.mat(MAT.BRONZE).tint(0.85, 0.85, 0.72);
  const nx = 2, ny = 6, mw = (w - 0.3) / nx, mh = (h - 0.4) / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x0 = 0.15 + i * mw + 0.1, y0 = 0.2 + j * mh + 0.1, x1 = x0 + mw - 0.2, y1 = y0 + mh - 0.2;
    if (hash(i, j, 21) < 0.12) continue;   // a panel prised out
    b.box(x0, y0, t, x1, y1, t + 0.03);
    b.box(x0 + 0.12, y0 + 0.12, t + 0.03, x1 - 0.12, y1 - 0.12, t + 0.06);
    b.push().translate((x0 + x1) / 2, (y0 + y1) / 2, t + 0.06); b.lathe([[0.11, 0], [0.1, 0.03], [0.05, 0.06], [0, 0.065]], { segs: 8 }); b.pop();
  }
}
function doors(b, R) {
  const PO = P.PORTAL, z1 = P.FRONT.z1;
  // east leaf: hinged at the east jamb, swung inward 55 deg
  b.push().translate(PO.x1 - 0.05, 0.02, z1 + 0.05).rotY(-(PI - 0.96));
  doorLeaf(b, 2.95, PO.y1 - 0.05, 0.2, R);
  b.mat(MAT.BRONZE).tint(0.6); for (const y of [0.8, 4.4, 8.0]) b.cyl(0, y, 0.1, 0.09, 0.5, { segs: 8 });
  b.pop();
  // collider along the ajar leaf
  { const a = -(PI - 0.96), c = Math.cos(a), s = Math.sin(a); for (let k = 0.2; k < 2.9; k += 0.4) { const x = PO.x1 - 0.05 + c * k, z = z1 + 0.05 - s * k; b.collide(x - 0.2, 0, z - 0.2, x + 0.2, PO.y1, z + 0.2); } }
  // west leaf: torn off its hinges, fallen flat on its face into the nave, back (steel frame) up, resting on its own rubble
  const D = DOOR_FALLEN;
  b.push().translate(D.x, D.y, D.z).rotY(D.rot).rotX(PI / 2).rotX(0.02).translate(-D.w / 2, -D.l / 2, -0.2);
  doorLeaf(b, D.w, D.l, 0.2, R, true);
  b.pop();
  b.floor(D.x - D.w / 2 + 0.35, D.z - D.l / 2 + 0.5, D.x + D.w / 2 - 0.35, D.z + D.l / 2 - 0.5, D.y + 0.3, { surf: 'metal' });   // you can walk on it (on the frame)
  // hinge pins torn out of the west jamb, bent
  b.mat(MAT.BRONZE).tint(0.55);
  for (const y of [0.8, 4.4, 8.0]) { b.push().translate(PO.x0 + 0.05, y, z1 + 0.1).rotZ(0.6); b.cyl(0, 0, 0, 0.07, 0.35, { segs: 7 }); b.pop(); }
}
