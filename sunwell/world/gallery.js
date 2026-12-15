// Stone around the south bay and the deep pier under the eastern soffit.
export function galleryStone(b, { MAT, H }) {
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
  // Deep reveals give the near face and the return distinct values in reflected sun.
  block(70.2, H.Y_FLOOR, 22, 86.6, H.Y_T2, 28.2, MAT.BLOCK, 0.90);
  block(69.95, 15.5, 21.8, 86.6, H.Y_T2, 28.4, MAT.CAST, 0.92);
  b.tint(1);
}
