// Stone around the south bay and the deep pier under the eastern soffit.
export function galleryStone(b, { MAT, H, rng }) {
  const block = (x0, y0, z0, x1, y1, z1, mat, tint) => {
    b.mat(mat).tint(tint, tint * 0.98, tint * 0.94);
    b.box(x0, y0, z0, x1, y1, z1);
    b.collide(x0, y0, z0, x1, y1, z1);
  };
  b.lm(0);
  // The slab bridges the side passage. Corbelled courses return into the drum.
  for (const [base, top, front, span, tint] of [
    [3.7, 4.05, -81.8, 28, 0.80], [4.05, 7.4, -81.5, 28.2, 0.93],
    [7.4, 7.7, -81.7, 28.2, 0.84], [7.7, 12.65, -81.4, 28.3, 0.99],
  ]) block(-15, base, -89.8, span, top, front, MAT.BLOCK, tint);
  block(27.6, H.Y_FLOOR, -85, 30.6, 12.65, -81.65, MAT.BLOCK, 0.89);
  // The west passage has a shorter lintel and a deeper shaded reveal.
  block(-89.8, 4.5, -16, -83.1, 7.8, 17.4, MAT.BLOCK, 0.89);
  block(-90.0, 7.8, -16.0, -82.9, 9.8, 17.5, MAT.CAST, 0.95);
  // Deep reveals give the near face and the return distinct values in reflected sun.
  block(70.2, H.Y_FLOOR, 22, 86.6, H.Y_T2, 28.2, MAT.BLOCK, 0.90);
  block(69.95, 15.5, 21.8, 86.6, H.Y_T2, 28.4, MAT.CAST, 0.92);
  // Individual coping stones project below the cove. Their bevels, soffits
  // and open joints remain visible from the opposite side of the hall.
  const random = rng(6391);
  const polar = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
  const coveY = r => {
    const theta = Math.asin((H.R_T1 - r) * Math.sin(0.8) / (H.R_T1 - H.R_OC));
    const rises = (theta >= 0.8 * 6 / 14 ? 0.32 : 0) + (theta >= 0.8 * 11 / 14 ? 0.32 : 0);
    return H.Y_FOOT + (H.Y_RIM - H.Y_FOOT - 0.64) * (1 - Math.cos(theta)) / (1 - Math.cos(0.8)) + rises;
  };
  b.tess(8);
  {
    const radius = 39.1, width = 1.15, depth = 0.22, blocks = 31, phase = 0.03;
    const angles = Array.from({length: blocks}, (_, i) => phase + (i + random() * 0.31) * 2 * Math.PI / blocks);
    angles.push(angles[0] + 2 * Math.PI);
    for (let i = 0; i < blocks; i++) {
      const a0 = angles[i] + 0.022 / radius, a1 = angles[i + 1] - 0.022 / radius;
      const nose = radius + 0.055 * random(), drop = depth + 0.045 * random();
      const tint = 0.92 + random() * 0.11;
      b.mat(MAT.SMOOTH).tint(tint, tint * 0.97, tint * 0.91);
      const section = [[nose, coveY(nose) + 0.1], [nose, coveY(nose) - drop + 0.09],
        [nose + 0.11, coveY(nose + 0.11) - drop], [radius + width, coveY(radius + width) - drop],
        [radius + width, coveY(radius + width) + 0.1]];
      const loop = a => section.map(([r,y]) => polar(r,a,y));
      let prev = loop(a0);
      b.poly(prev.slice().reverse());
      for (let k = 1; k <= 6; k++) {
        const next = loop(a0 + (a1 - a0) * k / 6);
        for (let j = 0; j + 1 < section.length; j++) b.quad(prev[j], prev[j+1], next[j+1], next[j]);
        prev = next;
      }
      b.poly(prev);
    }
  }
  b.tess(1).tint(1);
}
