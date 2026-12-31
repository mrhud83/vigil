// Nibbio craft: every part of the machine, built once at start-up from the rig. All shapes are original.
import { Builder, V, LAYER, MODE, rng, noise, resample, spline, table, smoothTable, smooth, mix, clamp } from './geo.js';
import * as RIG from './rig.js';
const { FRAME, SPARS, RIBS, CLOTH_WING, TAIL, PILOT, CORDS, HINGE, leadingCurve, midCurve, tipCurve, tailTopCurve, tailLowCurve, wingSurface } = RIG;

export const BONE = { body: 0, pelvis: 1, waist: 2, chest: 3, neck: 4, head: 5, upperArm: [6, 7], foreArm: [8, 9], hand: [10, 11], thigh: [12, 13], shin: [14, 15], foot: [16, 17], upright: [18, 19], drum: [20, 21], wheel: [22, 23], pinion: [24, 25], roller: [26, 27], count: 28 };
export const ROPE = { cord: [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13]], hand: [14, 15], foot: [16, 17], lift: [18, 19], count: 20 };
export const rowOfV = (v, hem = CLOTH_WING.clothEnd) => (-.85 + Math.sqrt(.7225 + .6 * v / hem)) / .3 * (CLOTH_WING.nv - 1);
const tone = (r, k = .2) => { const a = 1 + (r() - .5) * k, w = 1 + (r() - .5) * k * .35; return [a * w, a, a / w]; }, tint = (t, k) => t.map(x => x * k);
const RUST = [.98, .80, .74], DARK = [.52, .50, .50], PALE = [.92, .92, .92], CUT = [2.0, 1.95, 1.95], OLD = [.78, .76, .72];

/* ------------------------------------------------------------------ frame */
function frame(b, lite) {
  const R = b.rnd, B = FRAME.board, cb = FRAME.crossbar; b.tag = 'frame'; b.set({ mode: 0, index: 0, layer: LAYER.timber, tint: [.80, .77, .74], ao: 1 });
  const top = B.topY, th = B.thickness, mid = top - th / 2;
  b.plank([-B.halfWidth, mid, B.frontZ + B.frontBlock / 2], [B.halfWidth, mid, B.frontZ + B.frontBlock / 2], [0, 0, 1], B.frontBlock, th, { edge: .0038, loft: { uo: .1, vo: .05 } });
  for (const s of [1, -1]) {
    b.tint = tone(R); b.plank([s * .138, mid - .004, B.frontZ + B.frontBlock - .02], [s * .138, mid - .004, B.backZ + .03], [1, 0, 0], .052, th * .86, { edge: .004 });
  }
  for (const [x, w] of [[-.071, .062], [.003, .070], [.073, .060]]) { b.tint = tone(R, .4); b.plank([x, top - .022, B.frontZ + B.frontBlock - .004], [x + (R() - .5) * .006, top - .024, B.backZ - R() * .02], [1, 0, 0], w, .020, { edge: .004, bow: -.003 }); }
  b.tint = OLD; for (const z of [-.18, .02, .17]) b.plank([-.165 - (z === .02 ? .062 : 0), top - th - .011, z], [.165 + (z === .02 ? .062 : 0), top - th - .012, z + .004], [0, 0, 1], .042, .024, { edge: .004 });
  // staples along the front edge of the block, as in the renders
  b.layer = LAYER.iron; b.tint = [.8, .7, .6];
  if (!lite) for (let i = 0; i < 12; i++) { const x = -.142 + i * .0258 + (R() - .5) * .004, y = top - .018, z = B.frontZ; b.pole([[x - .011, y - .010, z + .004], [x - .010, y - .010, z - .0018], [x + .010, y + .009, z - .0018], [x + .011, y + .009, z + .004]], .0013, { rough: .4, knots: 0, m: 5, step: .006 }); }
  // the hand bar
  b.layer = LAYER.timber; b.tint = [1.18, 1.12, 1.02];
  b.pole([[-cb.halfLength, cb.y, cb.z], [-.2, cb.y - .002, cb.z], [.2, cb.y + .001, cb.z], [cb.halfLength, cb.y, cb.z]], cb.radius, { m: 18, knots: 3, rough: .7, endTint: CUT });
  for (const s of [1, -1]) {
    b.set({ index: 0, layer: LAYER.timber, tint: [1.3, 1.25, 1.15] });
    b.dowel([s * .528, cb.y, cb.z], [.08, 1, .05 * s], .105, .0085); b.dowel([s * .436, cb.y, cb.z], [-.05, 1, .1], .10, .0085);
    b.layer = LAYER.iron; b.tint = RUST; for (const x of [.516, .448]) { const c = [s * x, cb.y, cb.z]; b.lathe(V.mad(c, [1, 0, 0], -.0018), [1, 0, 0], [[0, .040], [.0008, .0425], [.0030, .0425], [.0038, .040]], { m: 20, sec: (i, a) => 1 + .012 * noise(a * 4, x * 50) }); }
    // forged side straps from the rear of the board out to the bar
    const p = [[s * .168, top - .050, B.backZ + .026], [s * .172, top - .050, B.backZ - .02], [s * .235, top - .052, .06], [s * .375, top - .055, -.20], [s * .420, top - .055, -.296], [s * .425, top - .055, -.330]];
    b.tint = [1.05, .92, .9]; b.band(spline(p, 30), [0, 1, 0], .052, .0065, { rough: .7 });
    b.band([[s * .165, top - .05, B.backZ + .034], [s * .05, top - .05, B.backZ + .037], [s * .0, top - .05, B.backZ + .037]], [0, 1, 0], .050, .0055, { rough: 1.6 });
    for (const [x, z] of [[.1745, .19], [.1745, .16], [.19, .125]]) for (const dy of [-.014, .013]) b.nail([s * x, top - .05 + dy, z], [s, 0, 0], .0052);
    b.band(spline([[s * .420, top - .055, -.312], [s * .423, top - .023, -.322], [s * .425, top - .026, cb.z - .012], [s * .425, top - .055, cb.z - .034], [s * .425, top - .083, cb.z - .010], [s * .423, top - .088, -.318], [s * .420, top - .078, -.30]], 22), [1, 0, 0], .024, .0045);
    // cord ball that ties bar, strap and post, with its loose tail
    b.layer = LAYER.rope; b.tint = [.80, .78, .74];
    const fx = x => ({ c: [s * x, cb.y, cb.z], X: [0, 1, 0], Y: [0, 0, 1], T: [1, 0, 0] });
    b.lash(fx, () => [[0, 0, .028], [0, s > 0 ? .050 : -.050, .021]], .226, .264, .0038, { turns: 5, tail: .05 });
    b.layer = LAYER.leather; b.tint = [.5, .5, .5]; { const q = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 6.283185; return [s * .399, cb.y + Math.cos(a) * .0285, cb.z + Math.sin(a) * .0285]; }); b.band(q, [1, 0, 0], .030, .004, { closed: true, raw: true, rough: 1 }); }
  }
  hoop(b, lite); saddle(b, lite); hangers(b, lite); bow(b, lite); wheels(b, lite);
}
function hoop(b) {
  const H = FRAME.hoop, w = H.halfWidth; b.set({ mode: 0, index: 0, layer: LAYER.iron, tint: [.84, .86, .95], ao: 1 });
  const p = [[-.158, H.footY - .055, H.z + .006], [-.166, H.footY, H.z], [-w * 1.005, -.06, H.z - .002], [-w, .03, H.z - .003], [-w * .88, .105, H.z - .003], [-w * .56, .163, H.z - .002], [0, H.topY, H.z], [w * .56, .163, H.z - .002], [w * .88, .105, H.z - .003], [w, .03, H.z - .003], [w * 1.005, -.06, H.z - .002], [.166, H.footY, H.z], [.158, H.footY - .055, H.z + .006]];
  b.band(spline(p, 90), [0, 0, 1], H.band, H.thick, { rough: .55, step: .02 });
  for (const s of [1, -1]) {
    b.tint = [1, .9, .85]; for (const y of [-.170, -.192]) b.nail([s * .1665, y, H.z + .008], [s, 0, 0], .0055); b.nail([s * .06, H.topY - .006, H.z + .012], [s * .25, 1, 0], .0045); b.nail([s * .06, H.topY - .006, H.z - .012], [s * .25, 1, 0], .0045);
    b.eye([s * .172, .072, H.z], [s, .5, 0], [0, 0, 1], .0125, .0028);
    // turned cleats on the shoulders of the hoop
    b.layer = LAYER.timber; b.tint = [.85, .82, .76]; const c = [s * .118, .150, H.z + .004], ax = V.norm([s * .55, .62, .38]);
    b.lathe(V.mad(c, ax, -.030), ax, [[0, .015], [.008, .017], [.014, .012], [.026, .0105], [.034, .017], [.046, .019], [.052, .013], [.060, .013], [.066, .0175], [.074, .0165]], { m: 18, bevel: .003, ring: {}, loft: { cap: [true, true], endTint: CUT } });
    b.dowel(V.mad(c, ax, .020), [-ax[1], ax[0], .2], .052, .006); b.layer = LAYER.iron;
  }
}
function saddle(b) {
  const S = FRAME.centreStirrup, zf = SPARS.root.z.L, zr = SPARS.root.z.R, y = SPARS.root.y; b.set({ mode: 0, index: 0, layer: LAYER.timber, tint: [.9, .86, .8], ao: 1 });
  b.plank([0, y + .078, S.z[0] - .02], [.002, y + .083, S.z[1] + .05], [1, 0, 0], .060, .052, { edge: .008 });                                  // ridge block over both poles
  b.tint = [.8, .76, .7]; b.plank([0, y - .068, S.z[0] + .035], [0, y - .068, S.z[1] + .03], [1, 0, 0], .052, .040, { edge: .008 });              // under block, carries the hoop
  b.plank([0, y - .092, FRAME.hoop.z - .016], [0, y - .038, FRAME.hoop.z - .016], [1, 0, 0], .046, .030, { edge: .005 });
  for (const [z, w] of [[zf, .052], [zr, .046]]) {                                                                                             // bent wooden stirrups, one for each pole
    const r = .0475, p = [[0, y + .112, z - r * .98], [0, y + .06, z - r], [0, y + .01, z - r], [0, y - .024, z - r * .82], [0, y - r * .93, z - r * .3], [0, y - r * .93, z + r * .3], [0, y - .024, z + r * .82], [0, y + .01, z + r], [0, y + .06, z + r], [0, y + .112, z + r * .98]];
    b.tint = [1.05, 1, .92]; b.band(spline(p, 40), [1, 0, 0], w, .013, { rough: 2.2, step: .012 });
    b.layer = LAYER.timber; b.tint = [1.25, 1.2, 1.1];
  }
  b.dowel([.002, y + .098, (zf + zr) / 2 - .03], [0, .02, 1], .30, .0165, { m: 16, knots: 1 });
  for (const z of [S.z[0] - .062, S.z[1] + .034]) b.dowel([.002, y + .098, z], [.12, 1, 0], .078, .0075);
  b.tint = [1.1, 1.0, .9]; b.dowel([0, y + .030, zf - .052], [1, .04, 0], .076, .008);
  b.layer = LAYER.iron; b.tint = RUST; b.eye([.045, y - .088, FRAME.hoop.z + .02], [1, -.4, 0], [0, 0, 1]); b.eye([-.047, y - .088, FRAME.hoop.z - .03], [-1, -.5, 0], [0, 0, 1]);
  const f = s => ({ c: [0, y + .02, FRAME.hoop.z + .038 + s], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] }); b.set({ layer: LAYER.rope, tint: [.72, .70, .66] }); b.lash(f, () => [[-.018, .062, .012], [.018, .062, .012], [-.016, -.085, .010], [.016, -.085, .010]], -.012, .014, .0040, { turns: 4, tail: .12 });
}
function hangers(b) {
  const H = FRAME.hangers; for (const s of [1, -1]) {
    b.set({ mode: 0, index: 0, layer: LAYER.timber, tint: [.95, .9, .82], ao: 1 }); b.pole([[s * H.x, H.topY + .035, H.z + .004], [s * (H.x - .002), -.33, H.z + .005], [s * H.x, H.bottomY - .016, H.z + .008]], .0115, { m: 11, rough: .8, knots: 1 });
    b.set({ index: BONE.roller[s > 0 ? 0 : 1], layer: LAYER.timber, tint: [1.25, 1.2, 1.15] }); const c = [s * H.x, H.bottomY, H.z + .008]; for (const k of [1, -1]) b.lathe(V.mad(c, [1, 0, 0], k * .012), [k, 0, 0], [[0, .0095], [.003, .0105], [.008, .0085], [.013, .0105], [.0165, .0165], [.0185, .0168]], { m: 18, loft: { cap: [true, true], endTint: [1.9, 1.8, 1.75], bevel: .0015 } });
    b.layer = LAYER.iron; b.tint = [.8, .75, .7]; b.pole([[s * H.x - .033, H.bottomY, H.z + .008], [s * H.x + .033, H.bottomY, H.z + .008]], .0038, { m: 8, rough: .4, knots: 0 });
  }
}
function bow(b) {
  const T = TAIL, W = T.bow; b.set({ mode: 0, index: 0, layer: LAYER.timber, tint: [.86, .82, .75], ao: 1 });
  const p = [[-.150, W.footY, .186], [-.160, -.20, .186], [-W.halfWidth, -.09, .187], [-W.halfWidth, .0, .188], [-W.halfWidth * .86, .085, .19], [-W.halfWidth * .48, .137, .19], [0, W.topY, .19]], q = [...p, ...p.slice(0, -1).reverse().map(a => [-a[0], a[1], a[2]])];
  b.band(spline(q, 80), [0, 0, 1], .036, .019, { rough: 1.2, step: .025 }); b.tint = [.8, .76, .7]; const q2 = q.slice(2, -2).map(a => [a[0] * 1.02, a[1] + .004, .252]); b.band(spline(q2, 60), [0, 0, 1], .026, .015, { rough: 1.2, step: .025 });
  b.tint = [1.1, 1.04, .95]; b.dowel([0, -.105, .222], [1, .01, 0], .46, .0125, { m: 13, knots: 2, rough: .9 });
  for (const s of [1, -1]) { b.set({ layer: LAYER.timber, tint: [1.1, 1.05, .95] }); b.dowel([s * .083, .128, .222], [0, .02, 1], .12, .014, { m: 13 }); b.dowel([s * .174, -.045, .220], [0, .0, 1], .105, .0085);
    b.set({ layer: LAYER.rope, tint: [.66, .62, .55] }); b.lash(k => ({ c: [s * .176, -.105, .19 + k], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] }), () => [[0, 0, .022]], -.012, .062, .0042, { turns: 6, tail: .08 });
    b.lash(k => ({ c: [s * .083, .115, .182 + k], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] }), () => [[0, .012, .015], [0, -.012, .018]], 0, .062, .0036, { turns: 7, tail: .06 });
    // rope served round the bow, as on the barn machine
    const arc = spline(q, 200), i0 = s > 0 ? 128 : 26, i1 = s > 0 ? 174 : 72; b.lash(k => { const i = Math.round(clamp(k, 0, 1) * (i1 - i0)) + i0, t = V.norm(V.sub(arc[i + 1], arc[i - 1])); return { c: arc[i], X: [0, 0, 1], Y: V.norm(V.cross(t, [0, 0, 1])), T: t }; }, () => [[-.012, 0, .0105], [.012, 0, .0105]], 0, 1, .0026, { turns: 13, tail: .04 });
    b.set({ layer: LAYER.iron, tint: RUST }); for (const y of [-.245, -.268]) b.nail([s * .162, y, .20], [s, 0, 0], .005); }
}
function wheels(b, lite) {
  const Wh = FRAME.wheels, P = Wh.pinion; for (const s of [1, -1]) { const k = s > 0 ? 0 : 1, x = s * Wh.x, gear = (c, rad, teeth, w) => b.lathe(V.mad(c, [1, 0, 0], -w / 2), [1, 0, 0], [[0, rad * .97], [.002, rad], [w - .002, rad], [w, rad * .97]], { m: 1, loft: { angles: Array.from({ length: teeth * 6 + 1 }, (_, i) => { const t = Math.floor(i / 6), u = [0, .16, .22, .58, .64, .99][i % 6]; return (t + u) / teeth * 6.283185; }), m: teeth * 6 }, sec: (i, a) => { const u = ((a / 6.283185 * teeth) % 1 + 1) % 1; return (u > .19 && u < .61 ? 1 : .845) * (1 + .012 * noise(a * 9, rad * 100)); } });
    b.set({ mode: 0, index: 0, layer: LAYER.timber, tint: [.84, .8, .73], ao: 1 }); b.plank([x - s * .035, -.15, Wh.z], [x - s * .035, .02, Wh.z], [0, 0, 1], .046, .018, { edge: .004 }); b.dowel([x - s * .012, Wh.y, Wh.z], [1, 0, 0], .085, .0085); b.dowel([x - s * .012, P.y, Wh.z], [1, 0, 0], .085, .0075);
    b.set({ index: BONE.wheel[k], tint: [1.3, .92, .74] }); gear([x, Wh.y, Wh.z], Wh.radius, Wh.teeth, .021); b.tint = [1.1, .85, .7]; if (!lite) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.nail([x + s * .0105, Wh.y + Math.cos(a) * .045, Wh.z + Math.sin(a) * .045], [s, 0, 0], .0042); }
    b.lathe([x + s * .010, Wh.y, Wh.z], [s, 0, 0], [[0, .030], [.003, .031], [.007, .024], [.014, .023], [.018, .030], [.022, .029]], { m: 18 });
    b.set({ index: BONE.pinion[k], tint: [1.35, .95, .76] }); gear([x, P.y, Wh.z], P.radius, P.teeth, .026);
    b.set({ index: BONE.drum[k], layer: LAYER.timber, tint: [1.1, 1, .88] }); const c = [s * FRAME.drums.x, FRAME.crossbar.y, FRAME.crossbar.z]; b.lathe(V.mad(c, [1, 0, 0], -.030), [1, 0, 0], [[0, .0385], [.004, .0405], [.009, .0385], [.012, .0315], [.048, .0315], [.051, .0385], [.056, .0405], [.060, .0385]], { m: 24 });
    b.set({ layer: LAYER.rope, tint: PALE }); b.lash(u => ({ c: V.mad(c, [1, 0, 0], u), X: [0, 1, 0], Y: [0, 0, 1], T: [1, 0, 0] }), () => [[0, 0, .0315]], -.017, .017, .0050, { turns: 3, tail: 0 }); }
}

/* ------------------------------------------------------------------ uprights */
function uprights(b) {
  b.tag = 'uprights'; for (const s of [1, -1]) { const k = s > 0 ? 0 : 1, zp = SPARS.root.z[s > 0 ? 'R' : 'L'], y = SPARS.root.y, U = upright(s); b.set({ mode: 0, index: BONE.upright[k], layer: LAYER.timber, tint: [1.06, 1, .9], ao: 1 });
    b.pole([U.top, V.lerp(U.top, U.end, .3).map((v, i) => v + [.003, 0, -.002][i]), V.lerp(U.top, U.end, .7).map((v, i) => v + [-.003, 0, .003][i]), U.end], [.0215, .0225, .021, .020], { m: 16, knots: 3 });
    // iron fork that takes the pole
    b.layer = LAYER.iron; b.tint = [.98, .72, .66]; const r = .0465, arc = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i / 24 - .5) * 2 * 2.25; arc.push([s * .305, y + Math.sin(a) * r, zp + Math.cos(a) * r]); } b.band(arc, [1, 0, 0], .030, .0052, { rough: 1.8 });
    const D = V.norm(V.sub(U.end, U.top)); b.pole([V.mad(U.top, D, -.012), V.mad(U.top, D, .052)], .0262, { rough: .25, knots: 0, m: 16, bevel: .002 }); for (const a of [0, 2.1, 4.2]) b.nail(V.add(V.mad(U.top, D, .030), [0, 0, 0].map((_, i) => [Math.cos(a), 0, Math.sin(a)][i] * .0262)), [Math.cos(a), 0, Math.sin(a)], .0048); }
}
export function upright(s) { const zp = SPARS.root.z[s > 0 ? 'R' : 'L'], g = [s * .245, FRAME.crossbar.y, FRAME.crossbar.z + (s > 0 ? .050 : -.050)], top = [s * .305, SPARS.root.y - .048, zp], d = V.norm(V.sub(g, top)); return { top, guide: g, end: V.mad(g, d, .085) }; }

/* ------------------------------------------------------------------ wings */
function wing(b, s, lite) {
  const k = s > 0 ? 0 : 1, M = p => [p[0] * s, p[1], p[2]], R = b.rnd, zr = SPARS.root.z[k ? 'L' : 'R'], y = SPARS.root.y; b.tag = 'wing poles';
  const W = o => b.set({ mode: MODE.wing, index: k, layer: LAYER.timber, tint: [1, 1, 1], ao: 1, ...o });
  // --- root pole running on as the leading spar, with its kink at the lashing
  W({ tint: [1.18, 1.16, 1.12] }); const root = [[-.62, y, zr], [-.3, y + .001, zr], [0, y, zr], [.32, y, zr], [.50, y - .001, mix(zr, -.41, .35)], [.62, y - .010, -.408]], le = SPARS.leading.pts.slice(0), path = spline([...root, ...le], 240).map(M);
  const LP = resample(path, .02), Lr = LP.L, rr = t => { const p = LP[Math.round(t * (LP.length - 1))], x = p[0] * s; return x < .6 ? SPARS.root.radius : table(SPARS.leading.radius, clamp(leadingCurve.solve(0, Math.max(x, le[0][0])), 0, 1)); };
  b.pole(LP, t => rr(t) * (t > .985 ? .8 : 1), { m: 22, knots: 9, endTint: [1.7, 1.6, 1.5], rough: 1.15, bevel: .004 });
  W({ tint: [1.08, 1.05, 1.0] }); const mp = Array.from({ length: 60 }, (_, i) => M(midCurve.at(i / 59))), mrad = t => table(SPARS.mid.radius, t); b.pole(mp, mrad, { m: 20, knots: 7, endTint: [1.6, 1.5, 1.4], rough: 1.2, bevel: .004 });
  const leT = x => leadingCurve.solve(0, x), LE = t => { const a = leadingCurve.at(clamp(t - .004, 0, 1)), c = leadingCurve.at(clamp(t + .004, 0, 1)), p = leadingCurve.at(t), T = V.norm(M(V.sub(c, a))); return { c: M(p), T }; };
  const about = (P, T, up = [0, 1, 0]) => { const Y = V.norm(V.mad(up, T, -V.dot(up, T))); return { c: P, X: V.cross(Y, T), Y, T }; };
  // --- iron collars on the roots
  W({ layer: LAYER.iron, tint: [1.02, .72, .66] }); b.tag = 'wing iron';
  for (const x of [.405, .585]) { const p = LP.reduce((a, q) => Math.abs(q[0] * s - x) < Math.abs(a[0] * s - x) ? q : a), c = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 6.283185; return [p[0], p[1] + Math.cos(a) * .0445, p[2] + Math.sin(a) * .0445]; }); b.band(c, [1, 0, 0], .030, .0045, { closed: true, raw: true, rough: 1.5 }); for (const a of [.6, 2.4, 4.4]) b.nail([p[0], p[1] + Math.cos(a) * .046, p[2] + Math.sin(a) * .046], [0, Math.cos(a), Math.sin(a)], .0052); }
  b.eye([s * .50, y - .042, mix(zr, -.41, .35)], [0, -1, 0], [1, 0, 0], .013, .0032); b.eye([s * .19, y - .042, zr], [0, -1, 0], [1, 0, 0], .010, .0026); b.eye([s * -.5, y - .042, zr], [0, -1, 0], [1, 0, 0], .012, .0028);
  // --- the great lashing where root pole, leading spar and mid spar meet; wedges and pale pegs
  b.tag = 'lashings'; W({ tint: [1.0, .92, .82] }); const jy = (q, x) => { const P = q === 'l' ? leadingCurve.at(leT(clamp(x, .745, 2))) : midCurve.at(midCurve.solve(0, clamp(x, midCurve.pts[0][0] + .001, 2))); if (q === 'l' && x < .745) return [x, mix(.195, .185, (x - .62) / .12), -.41]; return P; };
  b.plank(M([.640, .232, -.412]), M([.800, .228, -.470]), [0, .1, 1], .048, .024, { edge: .008, shape: null });
  b.tint = [1.2, 1.15, 1.05]; b.dowel(M([.648, .196, -.40]), [.05 * s, -.10, 1], .150, .0145, { m: 14 }); b.dowel(M([.905, .178, -.52]), [.4 * s, .7, 1], .125, .013, { m: 14 }); b.dowel(M([.690, .250, -.415]), [.3 * s, 1, -.3], .06, .011, { m: 13 });
  const jf = x => ({ c: M([x, jy('l', x)[1], jy('l', x)[2]]), X: [0, 1, 0], Y: [0, 0, s], T: [s, 0, 0] }), jc = x => { const l = jy('l', x), m = jy('m', x); return [[0, 0, .041], [m[1] - l[1], (m[2] - l[2]) * s, .036], [.045, (-.44 - l[2]) * s, .012]]; };
  W({ layer: LAYER.rope, tint: [1.12, 1.08, 1.05] }); b.lash(jf, jc, .700, .765, .0062, { turns: 5, tail: .055 }); b.tint = [1.05, 1.0, .95]; b.lash(x => jf(x), x => jc(x).map(c => [c[0], c[1], c[2] + .0112]), .712, .748, .0058, { turns: 3, tail: .07 });
  // --- rib crossings: a thin cross-binding at both spars
  for (let i = 1; i < RIBS.length; i++) {
    const m = SPARS.mid.pts[i + 1], q = midCurve.solve(0, m[0]), a = midCurve.at(q - .01), c = midCurve.at(q + .01), T = V.norm(M(V.sub(c, a))), r = table(SPARS.mid.radius, q), f = about(M(m), T);
    W({ layer: LAYER.rope, tint: tone(R, .3).map(x => x * .48) }); b.lash(u => ({ ...f, c: V.mad(f.c, T, u) }), () => [[0, 0, r + .001], [0, r + .013, .012]], -.015, .013, .0030, { turns: lite ? 4 : 5, tail: lite ? 0 : .045 }); b.lash(u => ({ ...f, c: V.mad(f.c, T, u) }), () => [[0, 0, r + .005], [0, r + .013, .015]], .016, -.016, .0030, { turns: 2, tail: lite ? 0 : .035, reverse: 1 });
    if (i < RIBS.length - 1) { const t = leT(leadingCurve.pts.length ? RIBS[i].pts[0][0] : 0), L = LE(t), rl = table(SPARS.leading.radius, t), g = about(L.c, L.T); b.tint = tone(R, .3).map(x => x * .46); b.lash(u => ({ ...g, c: V.mad(L.c, L.T, u) }), () => [[0, 0, rl + .001], [s * .012, rl * .3, rl * .8]], -.012, .014, .0030, { turns: 4, tail: lite ? 0 : .05 }); }
  }
  { const t = .985, L = LE(t), g = about(L.c, L.T); W({ layer: LAYER.rope, tint: [.95, .9, .84] }); b.lash(u => ({ ...g, c: V.mad(L.c, L.T, u) }), () => [[0, 0, .022]], -.05, .010, .0032, { turns: 9, tail: .06 }); }
  // --- red-brown strap battens under the skin, spar to spar (barn picture)
  b.tag = 'wing iron'; for (const i of [2, 4, 5]) { const col = RIBS[i].col, v1 = .40, n = Math.round(16 * Math.sqrt(b.D)) + 3, rings = []; b.set({ mode: MODE.skin, index: k, layer: LAYER.leather, tint: [1.35, 1.0, .82], ao: .95 }); const L = RIBS[i].length * (v1 - .05);
      const pts = Array.from({ length: n }, (_, j) => [0, 0, j / (n - 1) * L]), drop = j => { const v = mix(.05, v1, j / (n - 1)); return -.034 - .050 * Math.exp(-(((v - .30) / .09) ** 2)); };
      const S = [[.0165, -.0015], [.0165, .0015], [-.0165, .0015], [-.0165, -.0015]], sec = []; for (let q = 0; q < 4; q++) { const a = S[q], c = S[(q + 1) % 4]; sec.push(a, V2(a, c, .08), V2(a, c, .5), V2(a, c, .92)); } sec.push(sec[0]);
      b.loft(pts.map((c, j) => ({ c: [.026 * s, drop(j), c[2]], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1], sub: [0, 0, c[2]], a: col, b: rowOfV(mix(.05, v1, j / (n - 1))) })), (j, th, q) => { const p = sec[q]; return [p[0] + .001 * noise(j * .7, i * 7 + q * .2), p[1]]; }, { angles: sec.map((_, j) => j / (sec.length - 1) * 6.283), cap: [true, true], bevel: .0004 });
      for (const v of [.065, .10, .37]) { b.layer = LAYER.iron; b.tint = [1.4, 1.35, 1.3]; const j = (v - .05) / (v1 - .05) * (n - 1); nailSkin(b, col, rowOfV(v), [.026 * s, drop(j) - .0015, 0]); b.layer = LAYER.leather; } }
  ribs(b, s, k, lite); lacing(b, s, k, lite, LE);
}
const V2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function nailSkin(b, col, row, p) { b.lathe([p[0], p[1] + .001, p[2]], [0, -1, 0], [[0, .0048], [.0016, .0050], [.0032, .0034], [.0038, .0010]], { m: 9, ring: { a: col, b: row }, loft: { cap: [false, true], bevel: .0002 } }); }
function ribs(b, s, k, lite) {
  const R = b.rnd; b.tag = 'ribs';
  for (const r of RIBS) {
    const n = Math.round(30 * Math.sqrt(b.D)) + 2, sd = R() * 99, [r0, r1] = r.radius, v0 = r.isTipPole ? 0 : .012, rings = [], cut = 1 - R() * .02; b.set({ mode: MODE.skin, index: k, layer: LAYER.timber, tint: tone(R, .25).map((x, i) => x * [.86, .76, .68][i]), ao: 1 });
    const rad = v => mix(r0, r1, v) * (1 + .5 * smooth(.86, .90, v) * 0) * (v > .985 ? mix(1, .72, (v - .985) / .015) : 1);
    for (let i = 0; i < n; i++) { const v = mix(v0, cut, i / (n - 1)), z = v * r.length; rings.push({ c: [.0025 * noise(v * 7, sd), -(rad(v) + .0012) + .0015 * noise(v * 6, sd + 9), z], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1], sub: [0, 0, z], s: z, a: r.col, b: rowOfV(v), v, ao: mix(.72, 1, smooth(.80, .92, v)) }); }
    b.loft(rings, (i, th) => { const v = rings[i].v, q = rad(v) * (1 + .10 * noise(v * 16, Math.cos(th) * 1.4 + sd, Math.sin(th) * 1.4) + .04 * Math.cos(5 * th + sd)); return [Math.cos(th) * q, Math.sin(th) * q]; }, { m: b.sides(10), cap: [true, true], bevel: r1 * .35, endTint: [2.6, 2.6, 2.6] });
    // whip stitching along the whole laced length
    b.tag = 'stitches'; const pitch = r.isTipPole ? .040 : .036, len = r.length * CLOTH_WING.clothEnd, N = Math.floor(len / pitch), step = lite ? 2 : 1;
    for (let i = 1; i < N; i += step) { const v = i * pitch / r.length; if (R() < .02) continue; stitch(b, r.col, rowOfV(v), rad(v), s, tone(R, .3).map(x => x * .86), lite, R() < .05); }
    b.tag = 'ribs';
    // toggle and cord end near the bare point
    { const v = .975, q = rad(v); b.set({ layer: LAYER.rope, tint: [.95, .92, .88] }); const ring = () => ({ a: r.col, b: rowOfV(v) }); if (!r.isTipPole) { b.lash(u => ({ c: [0, -(q + .0012), u], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] }), () => [[0, 0, q]], -.009, .008, .0026, { turns: 4, tail: .035, rope: { ring }, down: [0, -1, .4] });
        b.set({ layer: LAYER.timber, tint: [1.5, 1.4, 1.25] }); b.lathe([-.015, -(2 * q + .010), 0], [1, 0, .1], [[0, .0040], [.003, .0058], [.013, .0046], [.017, .0046], [.027, .0058], [.030, .0040]], { m: 12, ring: ring(), loft: { cap: [true, true], endTint: CUT } }); } }
  }
  // rolled hem along the scalloped edge
  b.tag = 'hem'; const C = CLOTH_WING, n = Math.round(110 * Math.sqrt(b.D)), P = Array.from({ length: n }, (_, i) => wingSurface(23 * i / (n - 1), RIG.clothRowV(23 * i / (n - 1), 13), s)); let z = 0; const T = [s, 0, 0], X = s > 0 ? [0, 1, 0] : [0, 0, 1], Y = s > 0 ? [0, 0, 1] : [0, 1, 0];
  b.set({ mode: MODE.skin, index: k, layer: LAYER.linen, tint: [.98, .88, .72], ao: 1 }); b.loft(P.map((p, i) => { if (i) z += V.len(V.sub(p, P[i - 1])); return { c: V.mul(T, z), X, Y, T, sub: V.mul(T, z), s: z, a: 23 * i / (n - 1), b: 13 }; }), (i, th) => { const w = 1 + .25 * noise(i * .6, 4), a = Math.cos(th), c = Math.sin(th), h = .0026 * w, d = .0062 * w; return s > 0 ? [a * h, c * d - .003] : [a * d - .003, c * h]; }, { m: b.sides(8), cap: [true, true], bevel: .0005 });
}
function stitch(b, col, row, r, s, tn, lite, loose) {
  const R = b.rnd, w = .0175 + (R() - .5) * .004, d = .0095 + (R() - .5) * .005, y = .0018, cr = .0021; b.set({ layer: LAYER.rope, tint: tn, ao: 1 }); const h = 2 * r + .0035, ring = () => ({ a: col, b: row });
  const p = [[-w, y, -d], [-r * 1.55, -r * .45, -d * .75], [-r * .95, -h * .86, -d * .4], [0, -h - .001, 0], [r * .95, -h * .86, d * .4], [r * 1.55, -r * .45, d * .75], [w, y, d], [w * .45, y + .0022, d * .55], [-w * .45, y + .0022, -d * .5], [-w, y, -d]];
  if (loose) { p.length = 7; p.push([w + .004, y + .006, d + .004], [w + .012, y + .007, d + .013]); }
  if (lite) { b.pole(spline(p, 9), cr, { raw: true, rough: 0, knots: 0, m: 4, cap: [false, false], ring }); return; } b.rope(spline(p, Math.round(12 * Math.sqrt(b.D))), cr, { raw: true, m: b.D > 4 ? 16 : b.sides(4.4), cap: [false, false], ring, noHair: true });
}
function lacing(b, s, k, lite, LE) {
  const R = b.rnd; b.tag = 'stitches'; const pitch = lite ? .12 : .064, L = leadingCurve.length, N = Math.floor(L * .97 / pitch);
  for (let i = 2; i < N; i++) { const t = i * pitch / L, f = LE(t), r = table(SPARS.leading.radius, t) + .0022, T = f.T, U = V.norm(V.mad([0, 1, 0], T, -T[1])), F = V.norm(V.mad([0, 0, 1], T, -T[2])), Z = V.norm(V.sub(F, V.mul(U, V.dot(F, U)))); b.set({ mode: MODE.wing, index: k, layer: LAYER.rope, tint: tone(R, .3).map(x => x * .42), ao: 1 });
    const n = lite ? 8 : 14, sk = .018 + R() * .010, pts = []; for (let j = 0; j <= n; j++) { const a = mix(-.75, 5.55, j / n), l = mix(-sk, sk, j / n), q = j === 0 || j === n ? 1.25 : 1; pts.push(V.mad(V.mad(V.mad(f.c, U, Math.cos(a) * r * q), Z, -Math.sin(a) * r * q), T, l)); } if (lite) b.pole(pts, .0018, { raw: true, rough: 0, knots: 0, m: 4, cap: [false, false] }); else b.rope(pts, .0018, { raw: true, m: b.D > 4 ? 16 : b.sides(4.4), cap: [false, false], noHair: true }); }
  // guide cord pegs on the spar
  for (const c of CORDS) { const p = c.from.p, q = [p[0] * s, p[1], p[2]], t = clamp(leadingCurve.solve(0, p[0]), .01, .99), r = table(SPARS.leading.radius, t); b.set({ mode: MODE.wing, index: k, layer: LAYER.timber, tint: [1.3, 1.2, 1.05] }); b.dowel([q[0], q[1] - r - .004, q[2]], [.25 * s, 1, .35], .034, .0068, { m: 11 }); b.set({ layer: LAYER.rope, tint: PALE }); b.lash(u => ({ c: [q[0], q[1] - r - .010 + u, q[2]], X: [1, 0, 0], Y: [0, 0, -1], T: [0, 1, 0] }), () => [[0, 0, .0068]], -.004, .004, .0030, { turns: 3, tail: lite ? 0 : .03 }); }
}

/* ------------------------------------------------------------------ tail */
function tail(b, lite) {
  const R = b.rnd; b.tag = 'tail'; const S = o => b.set({ mode: MODE.tail, index: 0, layer: LAYER.timber, tint: [.62, .59, .55], ao: 1, ...o });
  const poles = []; for (const s of [1, -1]) for (const [c, rr] of [[tailTopCurve, 0], [tailLowCurve, 1]]) { const p = Array.from({ length: 70 }, (_, i) => { const q = c.at(i / 69); return [q[0] * s, q[1] - (rr ? .004 : .012), q[2]]; }); p[0][2] -= .030; S({ tint: tone(R, .2).map(x => x * .62) }); b.pole(p, t => mix(TAIL.radius[0], TAIL.radius[1], t), { m: 13, knots: 5, endTint: CUT }); poles.push({ c, s, rr }); }
  for (const z of TAIL.crossRibZ) { const t = tailTopCurve.solve(2, z), a = tailTopCurve.at(t), u = tailLowCurve.at(tailLowCurve.solve(2, z)); S({ tint: [.6, .57, .52] }); const p = [[-u[0] * .97, u[1] + .002, u[2]], [-(a[0] + (u[0] - a[0]) * .55), mix(a[1], u[1], .42) - .010, z], [-a[0], a[1] - .032, z], [0, a[1] - .028, z], [a[0], a[1] - .032, z], [a[0] + (u[0] - a[0]) * .55, mix(a[1], u[1], .42) - .010, z], [u[0] * .97, u[1] + .002, u[2]]]; b.pole(spline(p, 40), .0085, { m: 10, knots: 2 });
    for (const s of [1, -1]) { S({ layer: LAYER.rope, tint: [.8, .76, .7] }); b.lash(k => ({ c: [s * u[0], u[1], u[2] + k], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] }), () => [[0, -.004, .0165], [0, .012, .010]], -.010, .012, .0028, { turns: 5, tail: .05 }); } }
  // cross bar across the feet of the boat, as in the side render
  { const u = tailLowCurve.at(tailLowCurve.solve(2, .86)); S({ tint: [.7, .66, .6] }); b.pole([[-u[0] - .035, u[1] - .022, .86], [0, u[1] - .028, .865], [u[0] + .035, u[1] - .022, .86]], .011, { m: 11, knots: 2, endTint: CUT }); }
  b.tag = 'stitches'; for (const { c, s, rr } of poles) { const L = c.length, pitch = lite ? .10 : .052, N = Math.floor(L * .96 / pitch); for (let i = 1; i < N; i++) { const t = i * pitch / L, p = c.at(t), a = c.at(t - .01), d = c.at(t + .01), T = V.norm([(d[0] - a[0]) * s, d[1] - a[1], d[2] - a[2]]), r = mix(TAIL.radius[0], TAIL.radius[1], t) + .0028, C = [p[0] * s, p[1] - (rr ? .004 : .012), p[2]], U = V.norm(V.mad([0, 1, 0], T, -T[1])), X = V.cross(U, T), sk = .012 + R() * .006, n = lite ? 7 : 11, pts = [];
      for (let j = 0; j <= n; j++) { const an = j / n * 6.283, w = (j === 0 || j === n) ? 1.2 : 1; pts.push(V.mad(V.mad(V.mad(C, U, Math.cos(an) * r * w), X, Math.sin(an) * r * w), T, mix(-sk, sk, j / n))); } S({ layer: LAYER.rope, tint: tone(R, .3).map(x => x * .9) }); if (lite) b.pole(pts, .0023, { raw: true, rough: 0, knots: 0, m: 4, cap: [false, false] }); else b.rope(pts, .0023, { raw: true, m: b.D > 4 ? 16 : b.sides(4.4), cap: [false, false], noHair: true }); } }
  b.tag = 'tail'; S({ layer: LAYER.rope, tint: PALE }); const e = tailTopCurve.at(.965); b.lash(k => ({ c: [0, e[1] - .013, e[2] + k], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] }), () => [[.012, 0, .013], [-.012, 0, .013], [.034, -.012, .010], [-.034, -.012, .010]], -.035, .030, .0038, { turns: 8, tail: .16 });
}

/* ------------------------------------------------------------------ moving ropes: position comes from the two ends */
function ropes(b, lite) {
  b.tag = 'ropes'; const line = (id, L, r, tn, pitch, n, m) => { b.set({ mode: MODE.rope, index: id, layer: LAYER.rope, tint: tn, ao: 1 }); const pts = Array.from({ length: n }, (_, i) => [0, 0, L * i / (n - 1)]); pts.L = L; const fr = pts.map((c, i) => ({ c, X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1], sub: c, s: c[2], a: i / (n - 1) })); const lob = b.D > 4 ? .24 : 0; b.loft(fr, (i, th) => { const phi = th - 2 * Math.PI * pts[i][2] / pitch, k = (1 - lob) + lob * Math.pow(Math.abs(Math.cos(1.5 * phi)), .62), rr = r * 1.06 * k * (1 + .05 * noise(i * .4, id)); return [Math.cos(th) * rr, Math.sin(th) * rr]; }, { m, twist: pitch, r, cap: [true, true], bevel: r * .3, shade: b.D < 4 ? null : (i, th) => { const phi = th - 2 * Math.PI * pts[i][2] / pitch; return .55 + .45 * Math.pow(Math.abs(Math.cos(1.5 * phi)), .5); } }); };
  for (const k of [0, 1]) {
    CORDS.forEach((c, i) => { const p = c.from.p, e = RIBS[i].pts[12], L = V.len(V.sub(p, e)); line(ROPE.cord[k][i], L, lite ? .0034 : c.radius, [1.38, 1.24, 1.08], .024, b.D > 4 ? Math.round(L / .024 * 12) : lite ? 10 : Math.round(26 * Math.sqrt(b.D)), lite ? 4 : b.D > 4 ? 18 : b.sides(5)); });
    line(ROPE.hand[k], .37, .0044, [.98, .94, .88], .038, b.D > 4 ? 120 : 12, b.D > 4 ? 24 : b.sides(7)); line(ROPE.lift[k], .37, .0044, [.9, .86, .8], .034, b.D > 4 ? 100 : 12, b.D > 4 ? 24 : b.sides(7)); line(ROPE.foot[k], 1.05, .0042, [.98, .94, .88], .038, b.D > 4 ? 320 : 26, b.D > 4 ? 24 : b.sides(7));
  }
}

/* ------------------------------------------------------------------ pilot: turned and carved segments, dark iron and leather at the joints */
function pilot(b, lite) {
  const J = PILOT.joints, R = b.rnd, P = o => b.set({ mode: 0, layer: LAYER.pilot, tint: [1, 1, 1], ao: 1, ...o }); b.tag = 'pilot';
  const n = Math.round(34 * Math.sqrt(b.D)), q = b.sides(26), box = (th, w, u, d, e) => { const c = Math.cos(th), s = Math.sin(th), h = s > 0 ? u : d, k = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); return [c * k * w, s * k * h]; };
  const tool = (i, th, sd) => 1 + .006 * noise(i * .55, th * 3.2, sd) + .0035 * Math.cos(th * 19 + noise(i * .3, sd) * 3);
  const body = (z0, z1, Y, W, U, D, e, o = {}) => { const rings = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), z = mix(z0, z1, t); return { c: [0, smoothTable(Y, t), z], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1], ao: o.ao ? table(o.ao, t) : 1 }; }), sd = R() * 99; return b.loft(rings, (i, th) => { const t = i / (n - 1), k = tool(i, th, sd); return box(th, smoothTable(W, t) * k, smoothTable(U, t) * k, smoothTable(D, t) * k, e).map((x, a) => a ? x + (o.bump ? o.bump(t, th) : 0) : x); }, { m: q, cap: [true, true], dome: .004, bevel: .004, wrap: true, ...o.loft }); };
  // chest: ribcage in two halves pinned along a side seam
  P({ index: BONE.chest }); body(-.232, .098, [.010, -.004, -.018, -.026, -.030, -.032, -.032], [.066, .122, .166, .168, .158, .136, .112], [.050, .074, .094, .104, .100, .088, .072], [.050, .070, .094, .108, .104, .088, .072], 2.35, { ao: [.7, 1, 1, 1, 1, .85, .6], bump: (t, th) => Math.sin(th) > 0 ? -.008 * Math.exp(-((Math.cos(th) / .16) ** 2)) * smooth(.1, .4, t) : 0 });
  b.layer = LAYER.leather; b.tint = [.34, .36, .42]; const seam = s => Array.from({ length: 24 }, (_, i) => { const t = mix(.12, .97, i / 23); return [s * (smoothTable([.066, .122, .166, .168, .158, .136, .112], t) * 1.004), smoothTable([.010, -.004, -.018, -.026, -.030, -.032, -.032], t), mix(-.232, .098, t)]; }); for (const s of [1, -1]) { b.band(seam(s), [0, 1, 0], .0065, .0026, { rough: .6 }); for (let i = 2; i < 24; i += 5) for (const dy of [-.017, .017]) { const p = seam(s)[i]; b.nail([p[0] * .985, p[1] + dy, p[2]], [s, dy * 4, 0], .0036, { layer: LAYER.iron }); } }
  // curved back iron with its buckle
  b.layer = LAYER.iron; b.tint = [.85, .72, .72]; b.band(spline([[-.168, -.030, -.030], [-.168, .040, -.020], [-.150, .100, -.012], [-.095, .138, -.008], [0, .150, -.006], [.095, .138, -.008], [.150, .100, -.012], [.168, .040, -.020], [.168, -.030, -.030]], 50), [0, 0, 1], .036, .0055, { rough: 1.6 }); b.tint = [.95, .85, .8]; b.band([[-.048, .157, -.008], [0, .160, -.007], [.048, .157, -.008]], [0, 0, 1], .046, .004); b.pole([[-.030, .164, -.026], [.030, .164, -.026], [.030, .164, .012], [-.030, .164, .012], [-.030, .164, -.026]], .0028, { rough: .4, knots: 0, m: 7, step: .008, cap: [false, false] }); for (const s of [1, -1]) for (const y of [-.018, .022]) b.nail([s * .1715, y, -.027], [s, 0, 0], .005);
  // harness: two leather belts over the shoulders and one round the ribs
  b.layer = LAYER.leather; b.tint = [1.15, 1, .9]; for (const s of [1, -1]) { const w = spline([[s * .075, .060, -.208], [s * .092, .082, -.150], [s * .092, .088, -.07], [s * .080, .080, .02], [s * .064, .058, .092]], 26); b.band(w, (t, p) => [1, -.25 * s, 0], .034, .0036, { rough: 1.2 }); }
  // waist: dark leather over a ball joint
  P({ index: BONE.waist, layer: LAYER.leather, tint: [.40, .42, .46] }); body(.070, .205, [-.032, -.030, -.030, -.034, -.036], [.088, .104, .108, .106, .092], [.060, .076, .080, .077, .066], [.062, .080, .084, .082, .068], 2.2, { bump: (t, th) => .0022 * Math.sin(t * 38 + Math.cos(th * 2) * 1.4), ao: [.6, 1, 1, 1, .6] });
  // pelvis
  P({ index: BONE.pelvis }); body(.168, .372, [-.034, -.038, -.046, -.054, -.062], [.092, .134, .156, .148, .088], [.066, .092, .108, .098, .058], [.066, .088, .092, .082, .050], 2.3, { ao: [.55, .95, 1, 1, .85] }); b.layer = LAYER.leather; b.tint = [1.2, 1.0, .88]; { const c = [0, -.040, .225], pts = Array.from({ length: 49 }, (_, i) => { const a = i / 48 * 6.283185, p = box(a, .1465, .1005, .096, 2.3); return [p[0], c[1] + p[1], c[2]]; }); b.band(pts, [0, 0, 1], .038, .0040, { closed: true, raw: true, rough: 1.2 }); b.layer = LAYER.iron; b.tint = [1.1, 1, .9]; b.pole([[.02, .064, .205], [.055, .062, .205], [.055, .062, .245], [.02, .064, .245], [.02, .064, .205]], .0030, { rough: .4, knots: 0, m: 7, step: .008, cap: [false, false] }); }
  // neck
  P({ index: BONE.neck, tint: [.72, .68, .64] }); limb(b, [0, .006, -.200], [0, .036, -.318], [.060, .057, .052, .050, .052], { k: 1.0, up: [0, 1, 0] });
  head(b, P);
  for (const s of [1, -1]) {
    const k = s > 0 ? 0 : 1, M = p => [p[0] * s, p[1], p[2]], sh = M(J.shoulder), el = M(LIMB.elbow), wr = M(J.wrist), hip = M(J.hip), kn = M(LIMB.knee), an = M(J.ankle);
    // shoulder cup sits on the chest
    P({ index: BONE.chest, tint: [.82, .78, .74] }); ball(b, sh, [.056, .055, .056]);
    P({ index: BONE.upperArm[k] }); const ua = [.040, .050, .053, .050, .045, .041]; limb(b, V.lerp(sh, el, .10), V.lerp(sh, el, .95), ua, { up: [0, 1, 0], dome: .012, ao: [.6, 1, 1, 1, 1, .7] }); cuff(b, sh, el, .05, .22, .056, [0, 1, 0], s); tab(b, sh, el, .22, .62, .0535, [s * .6, .5, .2]);
    P({ index: BONE.foreArm[k], tint: [.82, .78, .74] }); ball(b, el, [.0425, .0425, .0425]); P({ index: BONE.foreArm[k] }); limb(b, V.lerp(el, wr, .08), V.lerp(el, wr, .97), [.040, .046, .045, .038, .031, .027], { up: [0, 1, 0], dome: .008, ao: [.6, 1, 1, 1, 1, .8] }); tab(b, el, wr, .02, .40, .0475, [s * .8, .55, 0]); cuff(b, el, wr, .90, 1.0, .030, [0, 1, 0], s);
    hand(b, s, k, wr, lite);
    P({ index: BONE.pelvis, tint: [.80, .76, .72] }); ball(b, hip, [.069, .071, .073]);
    P({ index: BONE.thigh[k] }); limb(b, V.lerp(hip, kn, .06), V.lerp(hip, kn, .95), [.066, .083, .086, .080, .070, .060, .050], { up: [0, 1, 0], dome: .016, ao: [.55, 1, 1, 1, 1, 1, .7], flat: .94 }); cuff(b, hip, kn, .02, .14, .080, [0, 1, 0], s); tab(b, hip, kn, .10, .34, .0862, [s, .15, 0]); cuff(b, hip, kn, .87, .98, .056, [0, 1, 0], s);
    P({ index: BONE.shin[k], tint: [.82, .78, .74] }); ball(b, kn, [.0500, .0515, .0515]); P({ index: BONE.shin[k] }); limb(b, V.lerp(kn, an, .06), V.lerp(kn, an, .96), [.046, .055, .058, .054, .046, .038, .033], { up: [0, 1, 0], dome: .012, ao: [.6, 1, 1, 1, 1, 1, .8], shift: t => .012 * Math.sin(Math.PI * Math.min(1, t * 1.4)) }); tab(b, kn, an, .05, .32, .058, [s, .1, 0]); cuff(b, kn, an, .93, 1.02, .0355, [0, 1, 0], s);
    foot(b, s, k, an);
  }
}
function solveLimb(a, c, l1, l2, pole) { const d = V.sub(c, a), D = clamp(V.len(d), Math.abs(l1 - l2) + .001, l1 + l2 - .0005), u = V.norm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0)), p = V.norm(V.mad(pole, u, -V.dot(pole, u))); return V.mad(V.mad(a, u, x), p, h); }
export const POLES = { elbow: [.75, -.15, 1], knee: [.10, -1, .10] }; export { solveLimb };
const LIMB = { elbow: solveLimb(PILOT.joints.shoulder, PILOT.joints.wrist, PILOT.lengths.upperArm, PILOT.lengths.foreArm, POLES.elbow), knee: solveLimb(PILOT.joints.hip, PILOT.joints.ankle, PILOT.lengths.thigh, PILOT.lengths.shin, POLES.knee) };
export const REST_LIMB = LIMB;
function limb(b, a, c, rad, o = {}) { const n = Math.round(24 * Math.sqrt(b.D)), T = V.norm(V.sub(c, a)), up = Math.abs(T[1]) > .9 ? [0, 0, 1] : o.up, Y = V.norm(V.mad(up, T, -V.dot(up, T))), X = V.cross(Y, T), sd = b.rnd() * 99, L = V.len(V.sub(c, a)); return b.loft(Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return { c: V.mad(V.lerp(a, c, t), Y, o.shift ? o.shift(t) : 0), X, Y, T, ao: o.ao ? table(o.ao, t) : 1 }; }), (i, th) => { const t = i / (n - 1), r = smoothTable(rad, t) * (o.k ?? 1) * (1 + .009 * noise(t * L * 45, th * 2.6, sd) + .004 * Math.cos(th * 15 + sd)); return [Math.cos(th) * r * (o.flat ?? 1), Math.sin(th) * r]; }, { m: b.sides(22), cap: [true, true], dome: o.dome ?? .006, wrap: true }); }
function ball(b, c, r) { const n = Math.round(12 * Math.sqrt(b.D)) + 2; b.loft(Array.from({ length: n }, (_, i) => ({ c: [c[0], c[1], c[2] - r[2] * Math.cos(Math.PI * (i + .15) / (n - .7))], X: [1, 0, 0], Y: [0, 1, 0], T: [0, 0, 1] })), (i, th) => { const s = Math.sin(Math.PI * (i + .15) / (n - .7)); return [Math.cos(th) * r[0] * s, Math.sin(th) * r[1] * s]; }, { m: b.sides(18), cap: [true, true], dome: .0004, wrap: true }); }
function cuff(b, a, c, t0, t1, r, up, s) { const keep = { layer: b.layer, tint: b.tint }, T = V.norm(V.sub(c, a)), Y = V.norm(V.mad(up, T, -V.dot(up, T))), X = V.cross(Y, T), L = V.len(V.sub(c, a)), w = (t1 - t0) * L; b.set({ layer: LAYER.leather, tint: [.30, .31, .34] }); const m = V.lerp(a, c, (t0 + t1) / 2), q = Array.from({ length: 33 }, (_, i) => { const an = i / 32 * 6.283185; return V.mad(V.mad(m, X, Math.cos(an) * r), Y, Math.sin(an) * r); }); b.band(q, T, w, .0045, { closed: true, raw: true, rough: 1.2 }); for (const k of [.4, 2.5, 4.6]) { const d = V.add(V.mul(X, Math.cos(k)), V.mul(Y, Math.sin(k))); b.nail(V.mad(m, d, r + .002), d, .0036, { layer: LAYER.iron }); } b.set(keep); }
function tab(b, a, c, t0, t1, r, dir) { const keep = { layer: b.layer, tint: b.tint }, T = V.norm(V.sub(c, a)), D = V.norm(V.mad(dir, T, -V.dot(dir, T))), W = V.cross(T, D); b.set({ layer: LAYER.leather, tint: [.30, .31, .34] }); const p = Array.from({ length: 9 }, (_, i) => V.mad(V.lerp(a, c, mix(t0, t1, i / 8)), D, r - .001)); b.band(p, W, .024, .0040, { rough: 1 }); for (const q of [.14, .86]) b.nail(V.mad(V.lerp(a, c, mix(t0, t1, q)), D, r + .001), D, .0038, { layer: LAYER.iron }); b.set(keep); }
function head(b, P) {
  P({ index: BONE.head, tint: [1.08, 1.06, 1.02] }); const C = PILOT.joints.headCentre, n = Math.round(44 * Math.sqrt(b.D)), tilt = -.10, ct = Math.cos(tilt), st = Math.sin(tilt), T = [0, ct, st], Z = [0, -st, ct], h0 = -.128, h1 = .122, X = [-1, 0, 0];
  // section: angle 0 = +X(left), 90 deg = back (+z), 270 deg = face
  const wT = [.018, .040, .058, .070, .078, .083, .085, .083, .076, .062, .036, .012], fT = [.020, .050, .068, .078, .083, .086, .089, .090, .085, .070, .042, .014], bT = [.014, .030, .044, .060, .076, .090, .098, .099, .092, .076, .046, .014];
  b.loft(Array.from({ length: n }, (_, i) => { const u = i / (n - 1), t = .5 - .5 * Math.cos(Math.PI * u), h = mix(h0, h1, t); return { c: V.add(C, V.mul(T, h)), X, Y: V.cross(T, X), T, t }; }).map((r, i, A) => ({ ...r, Y: V.cross(r.T, r.X) })), (i, th) => { const u = i / (n - 1), t = .5 - .5 * Math.cos(Math.PI * u), c = Math.cos(th), s = Math.sin(th), w = smoothTable(wT, t), f = smoothTable(fT, t), bk = smoothTable(bT, t); const face = s < 0, z0 = face ? f : bk; let x = c * w, z = s * z0;
      if (face) { const a = Math.atan2(c, -s), nose = 1.45 * Math.exp(-((a / .19) ** 2)) * smooth(.16, .34, t) * (1 - smooth(.36, .62, t)), eye = Math.exp(-(((Math.abs(a) - .42) / .26) ** 2)) * Math.exp(-(((t - .52) / .11) ** 2)), jaw = Math.exp(-((a / .5) ** 2)) * Math.exp(-(((t - .20) / .10) ** 2)); z -= .0155 * nose - .0085 * eye - .003 * jaw; x *= 1 - .03 * eye; }
      const k = 1 + .004 * noise(t * 14, th * 4, 3) + .0025 * Math.cos(th * 23); return [x * k, z * k]; }, { m: b.sides(40), cap: [true, true], dome: .002, wrap: true });
  b.tint = [.72, .68, .64]; ball(b, V.add(C, [0, -.012, .066]), [.050, .052, .040]);
}
function hand(b, s, k, wr, lite) {
  const P = o => b.set({ mode: 0, index: BONE.hand[k], layer: LAYER.pilot, tint: [1.02, 1, .96], ao: 1, ...o }), cx = s * .335, by = FRAME.crossbar.y, bz = FRAME.crossbar.z, rb = FRAME.crossbar.radius, dark = { layer: LAYER.leather, tint: [.30, .31, .34] };
  const polar = (a, r, x) => [cx + x, by + Math.cos(a) * r, bz - Math.sin(a) * r];              // a = 0 above the bar, grows towards the front and round below
  P(); const palm = [wr, polar(-1.15, rb + .040, 0), polar(-.45, rb + .030, 0), polar(.12, rb + .021, 0)], n = Math.round(12 * Math.sqrt(b.D)) + 3, C = spline(palm, n), f = b.frames(C, (i, p) => V.norm(V.sub(p, [p[0], by, bz])));
  b.loft(f, (i, th) => { const t = i / (n - 1), w = smoothTable([.024, .031, .040, .043, .041], t), h = smoothTable([.021, .020, .0175, .0150, .0125], t), c = Math.cos(th), q = Math.sin(th), e = Math.pow(Math.pow(Math.abs(c), 2.6) + Math.pow(Math.abs(q), 2.6), -1 / 2.6); return [c * e * w * (1 + .01 * noise(i, th * 2)), q * e * h]; }, { m: b.sides(18), cap: [true, true], dome: .004, wrap: true });
  const seg = (a0, a1, r0, r1, x0, x1, rad) => { const p = [0, .5, 1].map(t => polar(mix(a0, a1, t), mix(r0, r1, t) + .001 * Math.sin(Math.PI * t), mix(x0, x1, t))); limb2(b, p, rad); };
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0205 * 1, len = [.93, 1.04, 1, .84][i], rr = [.0098, .0104, .0100, .0088][i]; let a = .22; const R0 = rb + .0125;
    for (let j = 0; j < 3; j++) { const da = [.98, .82, .66][j] * len; P(j === 0 ? {} : { tint: [.96, .94, .9] }); seg(a + .05, a + da - .04, R0 + (j === 0 ? .004 : 0), R0, x * (1 - .03 * j), x * (1 - .05 * j), rr * (1 - .08 * j)); P(dark); const q = polar(a, R0 + (j === 0 ? .004 : .0012), x); ball(b, q, [rr * 1.05, rr * 1.03, rr * 1.03]); a += da; } }
  P(); const t0 = polar(-1.2, rb + .020, -s * .036), t1 = polar(-1.95, rb + .0135, -s * .040), t2 = polar(-2.75, rb + .0125, -s * .026); limb2(b, [t0, V.lerp(t0, t1, .5).map((v, i) => v + [-s * .004, 0, .004][i]), t1], .0118); P(dark); ball(b, t1, [.0118, .0118, .0118]); P(); limb2(b, [t1, polar(-2.35, rb + .0145, -s * .034), t2], .0102);
}
function limb2(b, pts, r) { const n = Math.round(7 * Math.sqrt(b.D)) + 2, C = spline(pts, n), f = b.frames(C); b.loft(f, (i, th) => { const t = i / (n - 1), k = r * (1 - .14 * Math.pow(Math.abs(2 * t - 1), 3)); return [Math.cos(th) * k, Math.sin(th) * k]; }, { m: b.sides(11), cap: [true, true], dome: r * .45 }); }
function foot(b, s, k, an) {
  // sole faces aft: the ankle is pointed, toes down, the ball of the foot on the stirrup bar
  const P = o => b.set({ mode: 0, index: BONE.foot[k], layer: LAYER.pilot, tint: [1, .98, .94], ao: 1, ...o }), n = Math.round(22 * Math.sqrt(b.D)); P();
  const c = [[0, .038, .036], [0, .018, .034], [0, -.020, .026], [0, -.065, .020], [0, -.110, .018], [0, -.150, .021], [0, -.170, .024]].map(p => [an[0] + p[0], an[1] + p[1], an[2] + p[2]]), W = [.022, .031, .034, .036, .042, .040, .026], H = [.020, .034, .037, .031, .023, .016, .010], C = spline(c, n), f = b.frames(C, [0, .15, -1]);
  b.loft(f, (i, th) => { const t = i / (n - 1), w = smoothTable(W, t), h = smoothTable(H, t), x = Math.cos(th), y = Math.sin(th), e = Math.pow(Math.pow(Math.abs(x), 2.4) + Math.pow(Math.abs(y), 2.4), -1 / 2.4); return [x * e * w * (1 + .008 * noise(i * .5, th * 3)), y * e * h * (y < 0 ? .72 : 1)]; }, { m: b.sides(22), cap: [true, true], dome: .006, wrap: true });
  P({ layer: LAYER.leather, tint: [.30, .31, .34] }); ball(b, an, [.034, .034, .036]);
  // stirrup: a short bar, cord served along it and a loop round the instep
  const bar = [an[0], an[1] - .108, an[2] + .044]; P({ layer: LAYER.timber, tint: [1.15, 1.1, 1] }); b.pole([[bar[0] - .088, bar[1] - .003, bar[2]], [bar[0], bar[1], bar[2] + .002], [bar[0] + .088, bar[1] + .002, bar[2]]], .0115, { m: 13, knots: 1, endTint: CUT });
  P({ layer: LAYER.rope, tint: [1.08, 1.02, .95] }); for (const q of [1, -1]) b.lash(u => ({ c: [bar[0] + u, bar[1], bar[2]], X: [0, 1, 0], Y: [0, 0, 1], T: [1, 0, 0] }), () => [[0, 0, .0115]], q * .046, q * .078, .0040, { turns: 4, tail: q > 0 ? .06 : 0 });
  const lp = spline([[bar[0] - .046, bar[1] + .008, bar[2] - .004], [bar[0] - .050, bar[1] + .026, bar[2] - .040], [bar[0] - .028, bar[1] + .046, bar[2] - .064], [bar[0], bar[1] + .052, bar[2] - .070], [bar[0] + .028, bar[1] + .046, bar[2] - .064], [bar[0] + .050, bar[1] + .026, bar[2] - .040], [bar[0] + .046, bar[1] + .008, bar[2] - .004]], 40); b.rope(lp, .0045); b.knot([bar[0] + .047, bar[1] + .014, bar[2] - .010], [0, 1, 0], .0040);
}
export const stirrupAt = an => [an[0], an[1] - .108 + .0, an[2] + .052];

/* ------------------------------------------------------------------ cloth sheets */
export function clothGeometry(THREE, which, div) {                                // which 0 right, 1 left, 2 tail
  const isT = which === 2, s = which === 1 ? -1 : 1, nu = isT ? 9 : 24, nv = isT ? 16 : 14, U = (nu - 1) * div, W = (nv - 1) * div, P = [], C = [], A = [], I = [];
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) {
    const g = i / div, r = j / div; let lift = 0, uv, wv;
    if (!isT) { const v = RIG.clothRowV(g, r), p = wingSurface(g, v, 1), t = clamp(leadingCurve.solve(0, clamp(p[0], .745, 2.767)), 0, 1), q = wingSurface(g, 0, 1), dist = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); lift = (table(SPARS.leading.radius, t) + .0025) * (1 - smooth(0, .085, dist)); const x = (p[0] - .55) / 2.85, y = (p[2] + .80) / 1.78125; uv = [x, y]; wv = [p[0] / .27, p[2] / .27 + which * .37]; }
    else { const t = r / (nv - 1), p = RIG.tailSurface(g, t); let q = RIG.tailSurface(4, t), a = 0; const m = Math.max(1, Math.round(Math.abs(g - 4) * 3)), d = g - 4; for (let k = 1; k <= m; k++) { const e = RIG.tailSurface(4 + d * k / m, t); a += Math.hypot(e[0] - q[0], e[1] - q[1], e[2] - q[2]); q = e; } a *= Math.sign(d); uv = [(p[2] - .15) / 2.25, .5 + a / 1.40625]; wv = [a / .27, p[2] / .27]; lift = .004 + .012 * (Math.exp(-(((g - 3) / .5) ** 2)) + Math.exp(-(((g - 5) / .5) ** 2))) * 0; }
    P.push(g, r, 0); C.push(uv[0], uv[1]); A.push(wv[0], wv[1], which, lift);
  }
  for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; const f = which === 0 ? [a, c, b, b, c, d] : which === 1 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]; I.push(...f); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(P.length), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, .3), 5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-4, -1, -2), new THREE.Vector3(4, 2, 3)); return g;
}

export const DETAIL = { low: .22, medium: .40, high: .65, ultra: .88, cine: 9 };
export function buildSolids(quality = 'high') { const b = new Builder(DETAIL[quality] ?? 1, 1505), lite = quality === 'low'; frame(b, lite); uprights(b); wing(b, 1, lite); wing(b, -1, lite); tail(b, lite); pilot(b, lite); b.solidEnd = b.ni; ropes(b, lite); return b; }
