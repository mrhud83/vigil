// Nibbio craft: the flying machine and its wooden pilot.  createMachine({engine, quality}) -> { group, ready, setPose(craftState), update(dt), sockets, demo(t), dispose() }
// All motion comes from the state (or from demo(t)); nothing here reads a clock.
import * as THREE from 'three';
import * as RIG from './rig.js';
import { V, clamp, mix, smooth, noise } from './geo.js';
import { buildSolids, clothGeometry, BONE, ROPE, POLES, REST_LIMB, solveLimb, upright, rowOfV } from './parts.js';
import * as SH from './shader.js';
import { loadTextures } from './textures.js';
const { ROW } = SH, { PILOT, FRAME, SPARS, CLOTH_WING, CORDS, HINGE, deformWing, deformTail, prepareWing } = RIG, J = PILOT.joints, TAU = Math.PI * 2, W = ROW.width;
const DIV = { low: 2, medium: 3, high: 5, ultra: 6, cine: 24 };

/* --- small 3x4 matrices: [r00 r01 r02 tx, r10 ...] */
const basis = (z, pole) => { const Z = V.norm(z), X = V.norm(V.cross(pole, Z)), Y = V.cross(Z, X); return [X, Y, Z]; };                          // columns
const fromTo = (A, a, B, b) => { const m = new Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) m[r * 4 + c] = B[0][r] * A[0][c] + B[1][r] * A[1][c] + B[2][r] * A[2][c]; m[r * 4 + 3] = b[r] - (m[r * 4] * a[0] + m[r * 4 + 1] * a[1] + m[r * 4 + 2] * a[2]); } return m; };
const rotYXZ = (y, x, z) => { const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z); return [[cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz], [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz], [sy * cx, -sx, cy * cx]]; };   // columns
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], about = (R, a, b) => fromTo(I3, a, R, b), apply = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
const mir = (p, s) => [p[0] * s, p[1], p[2]];

/** A pose for test pages and stills: slow flapping, pedalling, weight shift and a look round. Pure function of time. */
export function demoState(t, o = {}) {
  const hz = o.hz ?? .8, ph = (t * hz) % 1, a = ph * TAU, amp = o.amp ?? .20, lat = o.lateral ?? .55 * Math.sin(t * .9), roll = lat * .05, wing = s => ({ flapAngle: (o.flapMean ?? .05) + amp * Math.sin(a) + s * roll, sweep: (o.sweep ?? 0) + .03 * Math.cos(a), stations: RIG.STATION_X.map(x => { const k = (x / 3.4) ** 2; return { bend: .16 * k * (1 - .9 * Math.cos(a - .5)) * (o.bend ?? 1), twist: -.10 * k * Math.sin(a + .9) * (o.bend ?? 1), load: 60 * (1 - .8 * Math.cos(a)) }; }) });
  return { demo: true, time: t, strokePhase: ph, wing: { R: wing(1), L: wing(-1) }, tail: { pitch: .08 * Math.sin(t * .7), yaw: .07 * Math.sin(t * .5) }, pilot: { lateral: lat, fore: o.fore ?? .4 * Math.sin(t * .6), legPhase: ph, headYaw: o.headYaw ?? .35 * Math.sin(t * .45), headPitch: o.headPitch ?? .08 * Math.sin(t * .8) }, ropes: { tension: 1, L: 1, R: 1 }, load: 1 - .6 * Math.cos(a) };
}
export const REFERENCE_POSE = { wing: { R: { flapAngle: 0, sweep: -RIG.REF_SWEEP, stations: [] }, L: { flapAngle: 0, sweep: -RIG.REF_SWEEP, stations: [] } }, tail: { pitch: 0, yaw: 0 }, pilot: { lateral: 0, fore: 0, legPhase: 0, headYaw: 0, headPitch: 0 }, ropes: { tension: 1, L: 1, R: 1 }, load: 1 };

export function createMachine({ engine, quality = 'high', textures = null } = {}) {
  const group = new THREE.Group(), data = new Float32Array(W * ROW.count * 4), tex = new THREE.DataTexture(data, W, ROW.count, THREE.RGBAFormat, THREE.FloatType); group.name = 'nibbio';
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const blank = { value: null }, U = { uCraft: { value: tex }, uTexA: { value: null }, uTexN: { value: null }, uCloA: { value: null }, uCloN: { value: null }, uCraftK: { value: new THREE.Vector4(1, 1.4, quality === 'cine' ? .55 : .8, .82) } };
  const cine = quality === 'cine', defs = cine ? { CRAFT_CINE: 1 } : quality === 'low' ? {} : { CRAFT_LOBES: 1 };
  const solid = thin => engine.patchMaterial(new THREE.MeshStandardMaterial({ side: THREE.FrontSide }), { surface: SH.SOLID_SURFACE, fragmentPars: SH.SOLID_FRAG_PARS, vertexPars: SH.SOLID_VERT_PARS, vertexNormal: SH.SOLID_VERT_NORMAL, vertex: SH.SOLID_VERT, uniforms: U, defines: defs, machine: true, ...(thin ? { thin } : {}) });
  const cloth = engine.patchMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), { surface: SH.CLOTH_SURFACE, fragmentPars: SH.CLOTH_FRAG_PARS, vertexPars: SH.CLOTH_VERT_PARS, vertexNormal: SH.CLOTH_VERT_NORMAL, vertex: SH.CLOTH_VERT, uniforms: U, defines: {}, machine: true, trans: [.5, .38, .19] });
  const meshes = [], add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; meshes.push(o); group.add(o); return o; }, stats = { triangles: 0, tags: {} };
  { const b = buildSolids(quality), g = b.finish(THREE), r = g.clone(); stats.triangles = b.ni / 3; stats.tags = b.count; const idx = g.index.array; r.setIndex(new THREE.BufferAttribute(idx.slice(b.solidEnd), 1)); g.setIndex(new THREE.BufferAttribute(idx.slice(0, b.solidEnd), 1)); for (const k in g.attributes) r.setAttribute(k, g.attributes[k]); r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox; add(g, solid(0), 'nibbio-solids'); add(r, solid(.0030), 'nibbio-ropes'); }
  for (const k of [0, 1, 2]) { const g = clothGeometry(THREE, k, DIV[quality] ?? 5); stats.triangles += g.index.count / 3; add(g, cloth, ['cloth-R', 'cloth-L', 'cloth-T'][k]); }

  /* ---- state texture */
  const put = (x, y, a, b, c, d) => { const i = (y * W + x) * 4; data[i] = a; data[i + 1] = b; data[i + 2] = c; data[i + 3] = d; }, bone = (id, m) => { const x = (id % 10) * 3, y = ROW.bone + Math.floor(id / 10); for (let r = 0; r < 3; r++) put(x + r, y, m[r * 4], m[r * 4 + 1], m[r * 4 + 2], m[r * 4 + 3]); };
  const { nu, nv, ribCols } = CLOTH_WING, rest = { R: RIG.wingClothRest(1), L: RIG.wingClothRest(-1), T: RIG.tailClothRest() }, tmp = [0, 0, 0], NTu = RIG.CLOTH_TAIL.nu, NTv = RIG.CLOTH_TAIL.nv, frac = Array.from({ length: nu }, (_, c) => { let i = 0; while (i < ribCols.length - 2 && c > ribCols[i + 1]) i++; return Math.sin(Math.PI * (c - ribCols[i]) / (ribCols[i + 1] - ribCols[i])); });
  const sheet = (row0, arr, n, m) => { for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) { const i = (r * n + c) * 3; put(c, row0 + r, arr[i], arr[i + 1], arr[i + 2], 1); } };
  const own = { R: new Float32Array(nu * nv * 3), L: new Float32Array(nu * nv * 3), T: new Float32Array(NTu * NTv * 3) };
  function restCloth(k, D, s, load) {                                              // used when no simulated cloth is handed over: frame motion plus a billow between the ribs
    const a = rest[k], o = own[k]; for (let r = 0; r < nv; r++) for (let c = 0; c < nu; c++) { const i = (r * nu + c) * 3, f = r / (nv - 1), b = frac[c] * Math.sin(Math.PI * Math.min(1, f * .93)) * (.052 * load - .004); tmp[0] = a[i]; tmp[1] = a[i + 1] + b; tmp[2] = a[i + 2]; deformWing(tmp, D, s, tmp); o[i] = tmp[0]; o[i + 1] = tmp[1]; o[i + 2] = tmp[2]; } return o;
  }
  const cell = (row0, c, r) => { const i = ((row0 + r) * W + c) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const ribPoint = (row0, col, row, down, s) => { const a = cell(row0, col, nv - 1), b = cell(row0, col, nv - 2), Sv = V.sub(a, b), c0 = cell(row0, Math.max(col - 1, 0), nv - 1), c1 = cell(row0, Math.min(col + 1, nu - 1), nv - 1), N = V.mul(V.norm(V.cross(Sv, V.sub(c1, c0))), s); return V.mad(V.mad(a, Sv, row - nv + 1), N, -down); };

  /* ---- rest frames of the limbs */
  const limbs = [1, -1].map(s => { const sh = mir(J.shoulder, s), el = mir(REST_LIMB.elbow, s), wr = mir(J.wrist, s), hip = mir(J.hip, s), kn = mir(REST_LIMB.knee, s), an = mir(J.ankle, s), pe = mir(POLES.elbow, s), pk = mir(POLES.knee, s); return { s, sh, el, wr, hip, kn, an, pe, pk, B: [basis(V.sub(el, sh), pe), basis(V.sub(wr, el), pe), basis(V.sub(kn, hip), pk), basis(V.sub(an, kn), pk)], up: upright(s) }; });
  const qi = new THREE.Quaternion(), dn = new THREE.Vector3(), Lp = PILOT.lengths, cb = [0, FRAME.crossbar.y, FRAME.crossbar.z], zr = { R: SPARS.root.z.R, L: SPARS.root.z.L }, drum = [0, 0], peg = CORDS.map(c => c.from.p), ribRow = rowOfV(.975);
  const eye = s => { const u = (x => x)((.50 - .32) / .30), z = zr[s > 0 ? 'R' : 'L']; return [s * .5, SPARS.root.y - .057, mix(z, -.41, .35)]; };
  let last = REFERENCE_POSE; const ropeLen0 = {};
  const place = (id, A, B, sag, sway) => { put(id, ROW.ropeA, A[0], A[1], A[2], sag); put(id, ROW.ropeB, B[0], B[1], B[2], sway); };

  function setPose(st) {
    last = st; const p = st.pilot || {}, w = st.wing, t = st.time || 0, load = st.load ?? 1, D = { R: prepareWing(w.R), L: prepareWing(w.L) }, tail = st.tail || {};
    if (st.pos) group.position.copy(st.pos); if (st.quat) group.quaternion.copy(st.quat);
    put(0, ROW.misc, D.R.flap, D.R.sweep, D.L.flap, D.L.sweep); put(1, ROW.misc, tail.pitch || 0, tail.yaw || 0, 0, 0); dn.set(0, -1, 0).applyQuaternion(qi.copy(group.quaternion).invert()); put(2, ROW.misc, dn.x, dn.y, dn.z, 0);
    for (const [k, r] of [['R', ROW.stR], ['L', ROW.stL]]) for (let i = 0; i < 9; i++) put(i, r, D[k].bend[i], D[k].db[i], D[k].twist[i], D[k].dt[i]);
    // cloth
    const c = st.cloth, get = (k, n) => { const o = c && c[n] && (c[n].positions || c[n]); return o && o.length ? o : null; };
    sheet(ROW.R, get('R', 'R') || restCloth('R', D.R, 1, load), nu, nv); sheet(ROW.L, get('L', 'L') || restCloth('L', D.L, -1, load), nu, nv);
    let ct = get('T', 'tail'); if (!ct) { ct = own.T; const a = rest.T; for (let i = 0; i < ct.length; i += 3) { deformTail([a[i], a[i + 1], a[i + 2]], tail, tmp); ct[i] = tmp[0]; ct[i + 1] = tmp[1]; ct[i + 2] = tmp[2]; } } sheet(ROW.T, ct, NTu, NTv);
    // pilot: the spine follows the weight shift, head stays level and looks round
    const lat = clamp(p.lateral || 0, -1, 1), fo = clamp(p.fore || 0, -1, 1), sx = lat * PILOT.shift.lateral, sz = -fo * PILOT.shift.fore, br = Math.sin((st.strokePhase || 0) * TAU), breathe = .0016 * br;
    const Pv = [sx * .55, .002 * Math.abs(lat), sz * .55], Ch = [sx * .92, breathe - .004 * Math.abs(lat) - .006 * fo, sz], yawC = -(Ch[0] - Pv[0]) / .295 * -1, mPel = about(rotYXZ(yawC * .35, 0, -lat * .10), J.pelvis, V.add(J.pelvis, Pv)), mChe = about(rotYXZ(yawC * .15, -.025 * fo + .008 * br, -lat * .13), J.chest, V.add(J.chest, Ch));
    const w0 = apply(mPel, [0, -.034, .185]), w1 = apply(mChe, [0, -.032, .085]), mWai = fromTo(basis([0, .002, -.1], [0, 1, 0]), [0, -.033, .135], basis(V.sub(w1, w0), [0, 1, 0]), V.lerp(w0, w1, .5));
    const hy = clamp(p.headYaw || 0, -1, 1), hp = clamp(p.headPitch || 0, -.6, .6), nk = apply(mChe, J.neck), hoopRoom = clamp(.085 - Math.abs(nk[0]), 0, 1), hd0 = apply(mChe, J.head), hd = [clamp(hd0[0], -.062, .062), hd0[1], hd0[2]], mHead = about(rotYXZ(-hy, hp, -lat * .02), J.head, hd), mNeck = fromTo(basis([0, .02, -.085], [0, 1, 0]), J.neck, basis(V.sub(hd, nk), [Math.sin(hy) * .0, 1, 0]), nk);
    bone(BONE.pelvis, mPel); bone(BONE.waist, mWai); bone(BONE.chest, mChe); bone(BONE.neck, mNeck); bone(BONE.head, mHead);
    const leg = (p.legPhase || 0) * TAU;
    for (let k = 0; k < 2; k++) {
      const L = limbs[k], s = L.s, X = k ? 'L' : 'R', Dk = D[X];
      // drum and hands: the cord from the root pole turns the drum, the hand rocks with it
      const dc = [s * FRAME.drums.x, cb[1], cb[2]], eA = deformWing(eye(s), Dk, s, []), eB = deformWing([s * .5, SPARS.root.y - .055, zr[k ? 'R' : 'L']], D[k ? 'R' : 'L'], -s, []), hA = [dc[0] - s * .008, dc[1] + .012, dc[2] - s * .036], hB = [dc[0] + s * .008, dc[1] + .012, dc[2] + s * .036], len = V.len(V.sub(eA, hA)); ropeLen0[X] ??= V.len(V.sub(eye(s), hA)); const turn = (len - ropeLen0[X]) / .036; bone(BONE.drum[k], about(rotYXZ(0, s * turn, 0), dc, dc));
      const rock = clamp(turn * .16 * s + .16 * Math.sin(leg + (k ? Math.PI : 0)), -.35, .35), cR = Math.cos(rock), sR = Math.sin(rock), mH = about(rotYXZ(0, rock, 0), cb, cb); bone(BONE.hand[k], mH);
      const sh = apply(mChe, L.sh), wr = apply(mH, L.wr), el = solveLimb(sh, wr, Lp.upperArm, Lp.foreArm, L.pe); bone(BONE.upperArm[k], fromTo(L.B[0], L.sh, basis(V.sub(el, sh), L.pe), sh)); bone(BONE.foreArm[k], fromTo(L.B[1], L.el, basis(V.sub(wr, el), L.pe), el));
      // legs: opposed pedalling along the stirrup ropes
      const q = Math.cos(leg + (k ? Math.PI : 0)), an = [L.an[0] + sx * .35, L.an[1] + .012 * Math.sin(leg + (k ? Math.PI : 0)), L.an[2] + .088 * q + Pv[2] * .9 - .012 * Math.abs(lat)], hip = apply(mPel, L.hip), kn = solveLimb(hip, an, Lp.thigh, Lp.shin, L.pk);
      bone(BONE.thigh[k], fromTo(L.B[2], L.hip, basis(V.sub(kn, hip), L.pk), hip)); bone(BONE.shin[k], fromTo(L.B[3], L.kn, basis(V.sub(an, kn), L.pk), kn)); const mF = about(rotYXZ(0, -.16 * q, 0), L.an, an); bone(BONE.foot[k], mF);
      // post: hangs from the pole, slides through its ring on the bar
      const u = L.up, top = deformWing(u.top, Dk, s, []), d0 = V.sub(u.guide, u.top), d1 = V.sub(u.guide, top); bone(BONE.upright[k], fromTo(basis(d0, [0, 0, 1]), u.top, basis(d1, [0, 0, 1]), top));
      // foot rope over the hanging roller turns the wheel train
      const bar = apply(mF, [L.an[0] + s * .066, L.an[1] - .108, L.an[2] + .056]), ro = [s * FRAME.hangers.x, FRAME.hangers.bottomY - .013, FRAME.hangers.z + .010], tr = .088 * q; place(ROPE.foot[k], ro, bar, .012 + .05 * (1 - (st.ropes?.tension ?? 1)) * (1 - q) + .010 * (1 - q), 0);
      const Wh = FRAME.wheels, wa = tr / Wh.radius * 1.6; for (const [id, c0, a] of [[BONE.wheel[k], [s * Wh.x, Wh.y, Wh.z], wa], [BONE.pinion[k], [s * Wh.x, Wh.pinion.y, Wh.z], -wa * Wh.teeth / Wh.pinion.teeth], [BONE.roller[k], [s * FRAME.hangers.x, FRAME.hangers.bottomY, FRAME.hangers.z + .008], tr / .0165]]) bone(id, about(rotYXZ(0, a, 0), c0, c0));
      const ten = clamp(st.ropes?.[X] ?? st.ropes?.tension ?? 1, 0, 1); place(ROPE.hand[k], eA, hA, .004 + .05 * (1 - ten), 0); place(ROPE.lift[k], eB, hB, .006 + .04 * (1 - ten), 0);
      // guide cords
      const row0 = k ? ROW.L : ROW.R; for (let i = 0; i < CORDS.length; i++) { const P = peg[i], A = deformWing([P[0] * s, P[1] - .046, P[2]], Dk, s, []), B = ribPoint(row0, ribCols[i], ribRow, .019, s); place(ROPE.cord[k][i], A, B, .006 + .03 * (1 - ten), .003 * noise(t * 2.1 + i * 3.3, k * 7) * (st.demo || st.airspeed > 2 ? 1 : 0)); }
    }
    tex.needsUpdate = true;
  }
  /** Largest gap (m) at wrists, elbows, ankles and post rings for the current pose. */
  const gaps = () => { const rd = id => { const x = (id % 10) * 3, y = ROW.bone + Math.floor(id / 10), o = []; for (let r = 0; r < 3; r++) { const i = (y * W + x + r) * 4; o.push(data[i], data[i + 1], data[i + 2], data[i + 3]); } return o; }, g = (a, b, p) => V.len(V.sub(apply(rd(a), p), apply(rd(b), p))); let m = {}; const up = (k, v) => { m[k] = Math.max(m[k] || 0, v); };
    for (let k = 0; k < 2; k++) { const L = limbs[k]; up('shoulder', g(BONE.chest, BONE.upperArm[k], L.sh)); up('elbow', g(BONE.upperArm[k], BONE.foreArm[k], L.el)); up('wrist', g(BONE.foreArm[k], BONE.hand[k], L.wr)); up('hip', g(BONE.pelvis, BONE.thigh[k], L.hip)); up('knee', g(BONE.thigh[k], BONE.shin[k], L.kn)); up('ankle', g(BONE.shin[k], BONE.foot[k], L.an)); } up('neck', g(BONE.chest, BONE.neck, J.neck)); up('head', g(BONE.neck, BONE.head, J.head)); return m; };
  const sock = d => { const o = new THREE.Object3D(); o.position.set(...d.position); if (d.lookAt) { o.lookAt(0, 0, 0); const m = new THREE.Matrix4().lookAt(o.position, new THREE.Vector3(...d.lookAt), new THREE.Vector3(0, 1, 0)); o.quaternion.setFromRotationMatrix(m); } else o.rotation.set(d.lookPitch || 0, d.lookYaw || 0, 0, 'YXZ'); o.userData.fov = d.fov; group.add(o); return o; };
  const sockets = Object.fromEntries(Object.entries(RIG.SOCKETS).map(([k, d]) => [k, sock(d)])); engine.setMachine?.(group); setPose(REFERENCE_POSE);
  const api = { gaps, group, meshes, stats, sockets, setPose, uniforms: U, get state() { return last; }, demo: (t, o) => setPose(demoState(t, o)), update() {}, dispose() { for (const m of meshes) m.geometry.dispose(); for (const k of ['uTexA', 'uTexN', 'uCloA', 'uCloN']) { U[k].value?.userData.free?.(); } tex.dispose(); group.removeFromParent(); } };
  api.ready = loadTextures(engine.renderer, quality, textures || undefined).then(T => { for (const k in T) U[k].value = T[k]; return api; }); return api;
}
