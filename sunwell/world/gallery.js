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
  // Continue the inner cove down to the galleries in broad sloping pours.
  const ceiling = [[38.5,27.8],[42,24.2],[49,21],[58,18.3],[71,15.2],[89.7,11.8]];
  b.mat(MAT.SMOOTH).tess(9);
  for (let j=1; j<ceiling.length; j++) {
    const [ri,yi]=ceiling[j-1], [ro,yo]=ceiling[j];
    for (let i=0; i<192; i++) {
      const a=i*Math.PI/96, c=(i+1)*Math.PI/96;
      const lip=j===ceiling.length-1?0:0.12;
      b.tint(0.99,0.965,0.92);
      b.quad(polar(ri,c,yi),polar(ri,a,yi),polar(ro,a,yo-lip),polar(ro,c,yo-lip));
      if(lip) b.quad(polar(ro,c,yo-lip),polar(ro,a,yo-lip),polar(ro,a,yo),polar(ro,c,yo));
    }
  }

  // A broad inclined approach cuts through the raised circular landing.
  const padHeight = z => 0.035 + 1.25 * Math.max(0,Math.min(1,(24-z)/12));
  const slices=160, point=(r,a)=>polar(r,a,padHeight(r*Math.sin(a)));
  b.mat(MAT.PAD).tint(1).tess(3);
  for(let i=0;i<slices;i++) {
    const a=2*Math.PI*i/slices,c=2*Math.PI*(i+1)/slices;
    b.tri(point(0,0),point(3,c),point(3,a));
    for(let r=3;r<27;r+=3) b.quad(point(r,a),point(r,c),point(r+3,c),point(r+3,a));
    b.mat(MAT.BLOCK).quad(point(27,a),point(27,c),polar(27,c,0),polar(27,a,0));
    b.mat(MAT.PAD);
    for(const [inner,outer,h] of [[27,29,0.23],[29,31,0.11]]) {
      const ya=Math.min(h,padHeight(inner*Math.sin(a))),yc=Math.min(h,padHeight(inner*Math.sin(c)));
      b.quad(polar(inner,a,ya),polar(inner,c,yc),polar(outer,c,yc),polar(outer,a,ya));
      b.quad(polar(outer,a,ya),polar(outer,c,yc),polar(outer,c,0),polar(outer,a,0));
    }
  }
  const data=[];
  for(let z=-32;z<=32;z++) for(let x=-32;x<=32;x++) {
    const r=Math.hypot(x,z);data.push(r<=27?padHeight(z):r<=29?Math.min(.23,padHeight(z)):r<=31?Math.min(.11,padHeight(z)):0);
  }
  b.heights({x0:-32,z0:-32,d:1,nx:65,nz:65,data,surf:'stone'});

  // A second line of masonry and lit service recesses behind the east portal.
  for(const x of [94,100,105]) {
    for(const z of [-9,8]) block(x,0,z,x+1.1,8.7,z+1.15,MAT.BLOCK,0.98);
    block(x,8.65,-9,x+1.1,9.5,9.15,MAT.CAST,0.98);
  }
  b.mat(MAT.GLOW).tint(2,1.45,0.80);
  for(const z of [-7,0,7]) b.box(105.8,3.6,z-1.6,105.94,3.77,z+1.6);
  b.tess(1).tint(1);
}
