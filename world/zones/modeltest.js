// world/zones/modeltest.js — test stage for the scanned models (world/models.js): a sunlit paved courtyard far east of the
// temple (x 150..190), two walls, open sky. Every model stands here once, in rows, numbered in the order listed in ORDER
// (printed by the build). Also: four broken statues with their pieces and chips, an untextured (material) variant, and a
// planted corner. Light travels (-0.36, -0.40, +0.86): models face -z (yaw PI) so their fronts are sunlit from the viewer side.
import { MAT } from '../defs.js';
import { GROUP } from '../kit.js';

const X0 = 150, X1 = 190, Z0 = -16, Z1 = 12, WH = 5.5;
export const zone = { name: 'modeltest', bounds: [X0 - 1, -0.6, Z0 - 1, X1 + 1, WH + 1, Z1 + 1], probe: [170, 2.5, -2], fog: 0.3 };
export const ORDER = [];

export function build(b, lib) {
  const M = lib.models; if (!M) throw new Error('lib.models missing');
  const PI = Math.PI, face = PI;   // fronts to -z
  b.push().group(GROUP.OPAQUE).flags(0);
  // ---- courtyard: slab, paving, back wall (z = Z1, lit) and west wall (x = X0, lit by the low sun from the east)
  b.mat(MAT.PAVING_EXT).lm(6).box(X0, -0.4, Z0, X1, 0, Z1);
  b.mat(MAT.CONCRETE_BOARD).lm(5).box(X0, 0, Z1, X1, WH, Z1 + 0.5).box(X0 - 0.5, 0, Z0, X0, WH, Z1 + 0.5);
  b.collide(X0, 0, Z1, X1, WH, Z1 + 0.5).collide(X0 - 0.5, 0, Z0, X0, WH, Z1 + 0.5);
  b.floor(X0 + 0.1, Z0 + 0.1, X1 - 0.1, Z1 - 0.1, 0, { surf: 'stone' });
  const plinth = (x, z, w, d, h, mat = MAT.TRAVERTINE) => { b.mat(mat).lm(8).box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2); b.collide(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2); return h; };
  const put = (id, x, z, o = {}) => { ORDER.push(id); return M.place(b, id, { at: [x, o.y || 0, z], yaw: face, collide: true, ...o }); };
  // a row of models from x0 eastwards, spaced by their footprint
  const row = (ids, z, x0, gap, o = {}) => { let x = x0; for (const id of ids) { const s = M.info(id).size; x += s[0] / 2; put(id, x, z, typeof o === 'function' ? o(id) : o); x += s[0] / 2 + gap; } return x; };

  // ---- row 1 (z = 8): the intact sculpture, the small pieces on plinths
  {
    const z = 8; let x = 153;
    put('gothic_statue', x + 0.8, z); x += 3.2;
    plinth(x, z, 0.8, 0.8, 0.5); put('greek_slave', x, z, { y: 0.5 }); x += 2;
    put('horse_statue_01', x + 0.6, z); x += 3;
    for (const id of ['marble_bust_01', 'lion_head', 'bull_head', 'horse_head']) { plinth(x, z, 0.5, 0.5, 1.15); put(id, x, z, { y: 1.15, collide: false }); x += 1.3; }
    plinth(x, z, 0.6, 0.45, 1.0); put('forearm_hand', x, z, { y: 1.0, yaw: PI / 2, collide: false }); x += 1.4;
    // untextured path: the same lion head and horse in engine materials
    plinth(x, z, 0.5, 0.5, 1.15, MAT.CONCRETE_SMOOTH); M.place(b, 'lion_head', { at: [x, 1.15, z], yaw: face, mat: MAT.BRONZE }); x += 1.6;
    M.place(b, 'horse_statue_01', { at: [x + 0.6, 0, z], yaw: face, height: 2.0, mat: MAT.MARBLE_VEINED, collide: true });
    b.place('Models: sculpture', 158, 3.2, 160, 1.2, 8);
  }

  // ---- row 2 (z = 2): broken sculpture
  {
    const z = 2;
    // 1. the Gothic figure, broken across the waist: the base stays, the upper body lies on its back beside it
    const g = M.fracture('gothic_statue', { planes: [{ p: [0, 0.92, 0], n: [0.25, 1, 0.15], jag: 0.05 }], seed: 4 });
    const gb = g.find((p) => p.centre[1] < 0.6) || g[0], gt = g.find((p) => p !== gb && p.tris > 2000) || g[1];
    M.place(b, gb, { at: [154.5, 0, z], yaw: face, collide: true });
    M.place(b, gt, { at: [156.4, 0, z - 0.6], rest: 'back', yaw: 0.35, sink: 0.02, collide: true });
    for (const p of g) if (p !== gb && p !== gt && p.tris > 60) M.place(b, p, { at: [155 + p.centre[0] * 2, 0, z - 1 - p.centre[2]], rest: 'cap', yaw: p.tris % 7 });
    M.scatterChips(b, gb, { at: [155.2, 0, z - 0.6], radius: 1.4, count: 40, size: 0.07, seed: 2 });
    ORDER.push('gothic_statue (broken)');
    // 2. the marble figure on her plinth: snapped at the knees, the torso fallen forward, the head rolled away; worn
    const gs = M.erode('greek_slave', { count: 4, size: 0.035, seed: 5 });
    const s = M.fracture(gs, { planes: [{ p: [0, 0.48, 0], n: [0.1, 1, -0.3], jag: 0.02 }, { p: [0, 1.43, 0], n: [0, 1, 0.2], jag: 0.012 }], seed: 9 });
    s.sort((a, c) => a.centre[1] - c.centre[1]);
    plinth(160, z, 0.8, 0.8, 0.5);
    M.place(b, s[0], { at: [160, 0.5, z], yaw: face });
    const torso = s.find((p) => p.centre[1] > 0.6 && p.centre[1] < 1.4 && p.tris > 3000), head = s.find((p) => p.centre[1] > 1.4 && p.tris > 500);
    if (torso) M.place(b, torso, { at: [160.2, 0, z - 1.2], rest: 'front', yaw: 1.4, collide: true });
    if (head) M.place(b, head, { at: [161.3, 0, z - 1.9], rest: 'left', yaw: 2.2 });
    M.scatterChips(b, 'greek_slave', { at: [160.4, 0, z - 1.2], radius: 1.1, count: 30, size: 0.045, seed: 3 });
    ORDER.push('greek_slave (broken)');
    // 3. the bust: nose and curls knocked off, then split through the shoulder, the shoulder chunk on the ground
    const be = M.erode('marble_bust_01', { spots: [{ front: 0.66, r: 0.022 }, { front: 0.55, r: 0.018, dx: 0.01 }], count: 3, size: 0.025, seed: 1 });
    const bs = M.fracture(be, { planes: [{ p: [0.065, 0.2, 0], n: [-1, 0.45, 0.1], jag: 0.012 }], seed: 2 });
    plinth(164, z, 0.5, 0.5, 1.15);
    M.place(b, bs[0], { at: [164, 1.15, z], yaw: face });
    if (bs[1]) M.place(b, bs[1], { at: [164.4, 0, z - 0.6], rest: 'cap', yaw: 0.8 });
    M.scatterChips(b, 'marble_bust_01', { at: [164.2, 0, z - 0.5], radius: 0.6, count: 18, size: 0.03, seed: 4 });
    ORDER.push('marble_bust_01 (broken)');
    // 4. the horse as cast concrete: broken through the body, rusted rebar standing out of the break
    const hc = M.fracture('horse_statue_01', { planes: [{ p: [0, 1.15, 0], n: [0.3, 1, -0.2], jag: 0.07 }], rebar: 5, capMat: MAT.CONCRETE_ROUGH, mat: MAT.CONCRETE_SMOOTH, seed: 6 });
    hc.sort((a, c) => a.centre[1] - c.centre[1]);
    M.place(b, hc[0], { at: [168.5, 0, z], yaw: face, mat: MAT.CONCRETE_SMOOTH, collide: true });
    if (hc[1]) M.place(b, hc[1], { at: [170.6, 0, z - 0.4], rest: 'side', yaw: 0.5, mat: MAT.CONCRETE_SMOOTH, collide: true });
    for (const p of hc.slice(2)) if (p.tris > 80) M.place(b, p, { at: [169.5 + p.centre[0], 0, z - 1.4], rest: 'cap', mat: MAT.CONCRETE_SMOOTH });
    M.scatterChips(b, hc[0], { at: [169.4, 0, z - 0.5], radius: 1.6, count: 50, size: 0.08, seed: 7, mat: MAT.CONCRETE_ROUGH });
    ORDER.push('horse_statue_01 (broken concrete)');
    b.place('Models: broken', 161, -2.6, 162, 0.6, 2);
  }

  // ---- row 3 (z = -3.5): furniture and found objects
  row(['WoodenChair_01', 'old_bed_frame', 'wine_barrel_01', 'antique_ceramic_vase_01', 'metal_jug', 'lantern_chandelier_01', 'candelabrum', 'candleholder_double', 'candlestick_brass', 'wooden_candlestick', 'street_rat'], -3.5, 153, 0.7);
  b.place('Models: objects', 158, -7.5, 158, 0.6, -3.5);

  // ---- row 4 (z = -10): wood and stone
  let x = row(['tree_stump_01', 'dead_tree_trunk', 'root_cluster_01', 'branch_a', 'branch_b', 'branch_c', 'boulder_01'], -10, 153, 0.8, (id) => (id === 'dead_tree_trunk' ? { yaw: PI / 2 } : {}));
  row(['rock_moss_g', 'rock_moss_h', 'rock_moss_i', 'rock_moss_j', 'rock_moss_k', 'rock_moss_l', 'rock_moss_m'], -10, x + 0.5, 0.6);
  row(['rock_moss_a', 'rock_moss_b', 'rock_moss_c', 'rock_moss_d', 'rock_moss_e', 'rock_moss_f'], -4.6, 168, 0.5, { yaw: 0 });
  b.place('Models: wood and stone', 165, -14.5, 166, 0.5, -10);

  // ---- planted corner (south-west of the rock row, against the west wall): soil, moss, every plant once, then a scatter
  {
    const cx0 = X0, cz0 = -16, cx1 = X0 + 3, cz1 = -12.6;
    b.mat(MAT.SOIL).lm(8).box(cx0, 0, cz0, cx1, 0.03, cz1);
    const plants = ['fern_02_a', 'fern_02_b', 'fern_02_c', 'fern_02_d', 'shrub_04', 'shrub_sorrel_01', 'weed_02_a', 'weed_02_b', 'weed_02_c', 'weed_02_d', 'weed_02_e',
      'nettle_tall_a', 'nettle_tall_b', 'nettle_med_a', 'nettle_med_b', 'nettle_small_a', 'nettle_small_b', 'dandelion_a', 'dandelion_b', 'dandelion_c', 'dandelion_d', 'dandelion_e'];
    // one of each along the front edge of the bed, then a denser natural scatter behind
    plants.forEach((id, i) => { ORDER.push(id); M.place(b, id, { at: [cx0 + 0.25 + (i % 11) * 0.25, 0.03, cz1 - 0.25 - Math.floor(i / 11) * 0.45], yaw: i * 2.4, collide: false }); });
    M.scatter(b, [['fern_02_b', 3], ['fern_02_c', 3], ['fern_02_a', 2], ['nettle_tall_a', 2], ['weed_02_a', 2], ['dandelion_a', 1]], { region: [cx0 + 0.1, cz0 + 0.1, cx1 - 0.1, cz1 - 1.2], count: 36, y: 0.03, scale: [0.8, 1.5], seed: 3, spacing: 0.22 });
    // weeds pushing up along the foot of the back wall and between the broken pieces
    M.scatter(b, ['weed_02_a', 'weed_02_b', 'dandelion_b', 'nettle_med_a', 'shrub_sorrel_01'], { points: [[153, -1], [157.5, 0.8], [159, 1], [163, 0.9], [167, 0.6], [171.5, 1.2], [156, 11.5], [162, 11.6], [170, 11.5], [151.4, 3]], seed: 8, scale: [1, 1.6] });
    b.place('Models: planted corner', 154.6, -10.6, 151.4, 0.2, -14.4);
  }
  b.pop();
  console.log('modeltest order:', ORDER.map((id, i) => `${i + 1} ${id}`).join(', '));
}
