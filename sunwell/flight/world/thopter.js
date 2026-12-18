// world/thopter.js — the flyer on the landing disc: a plated, insect-like craft with eight blade wings laid back along its tail.
// Local frame: +z towards the nose, +x to its right, y up, origin on the ground under the cabin.
// The hull is a loft of chamfered sections; every skin plate is its own slightly raised piece, so seams and edges catch the light.
import { frame, rod, beam } from './lib.js';

// key stations: z, then the right half of the section: top half-width, shoulder half-width, belly half-width, and four heights
const KEY = [
  //  z     wt    wm    wb    yt    ym    yl    yb
  [4.55, 0.22, 0.50, 0.30, 2.24, 2.05, 1.67, 1.48],
  [3.80, 0.46, 1.06, 0.66, 2.70, 2.29, 1.53, 1.14],
  [2.50, 0.64, 1.46, 0.90, 3.05, 2.37, 1.43, 0.96],
  [0.90, 0.78, 1.60, 1.00, 3.14, 2.30, 1.42, 0.92],
  [-1.10, 0.84, 1.58, 0.98, 3.10, 2.36, 1.52, 1.02],
  [-2.90, 0.64, 1.16, 0.74, 2.94, 2.34, 1.72, 1.34],
  [-4.60, 0.40, 0.70, 0.46, 2.76, 2.33, 1.92, 1.70],
  [-6.60, 0.28, 0.46, 0.30, 2.70, 2.34, 2.00, 1.84],
  [-8.90, 0.13, 0.24, 0.15, 2.84, 2.44, 2.12, 2.00],
];
const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const SUB = 3;
const ST = [];
for (let i = 0; i < KEY.length - 1; i++) for (let k = 0; k < SUB; k++) {
  const p0 = KEY[Math.max(0, i - 1)], p1 = KEY[i], p2 = KEY[i + 1], p3 = KEY[Math.min(KEY.length - 1, i + 2)], t = k / SUB;
  ST.push(p1.map((_, c) => (c === 0 ? p1[0] + (p2[0] - p1[0]) * t : cr(p0[c], p1[c], p2[c], p3[c], t))));
}
ST.push(KEY[KEY.length - 1]);

// The eight blades move, so they are not part of the baked world: opt.blade(i) hands back a builder for blade i (the page builds them
// at load), and opt.wings collects each hinge and heading. Without opt.blade the blades are left out.
export function thopter(b, lib, opt = {}) {
  const { MAT, GROUP, FLAG, rng, V } = lib, R = rng(77);
  b.push(); if (!opt.origin) b.translate(-3.2, 0, 1.4).rotY(-2.05).scale(1, 0.88, 1);
  b.lm(0).group(GROUP.OPAQUE).flags(0);
  const mir = (p) => [-p[0], p[1], p[2]];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const towards = (p, q, d) => { const l = V.len(V.sub(q, p)); return lerp(p, q, Math.min(0.3, d / Math.max(l, 1e-4))); };
  // a quad given on the right side (seen from outside: a, c, d, e counter-clockwise), drawn on side s
  const panel = (a, c, d, e, s) => { if (s > 0) b.quad(a, c, d, e); else b.quad(mir(c), mir(a), mir(e), mir(d)); };
  // chamfered half-section: ten points from the roof centre-line round to the keel
  const sec = (st) => {
    const [z, wt, wm, wb, yt, ym, yl, yb] = st, P = [[0, yt, z], [wt, yt, z], [wm, ym, z], [wm * 0.97, yl, z], [wb, yb, z], [0, yb, z]], out = [P[0]];
    for (let i = 1; i <= 4; i++) { out.push(towards(P[i], P[i - 1], 0.075)); out.push(towards(P[i], P[i + 1], 0.075)); }
    out.push(P[5]); return out;
  };
  const nrmOf = (q) => V.norm(V.cross(V.sub(q[1], q[0]), V.sub(q[3], q[0])));
  const inset = (q, g) => { const c = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4); return q.map((p) => towards(p, c, g)); };
  const off = (p, n, h) => [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h];
  // one skin plate: a flat face standing 9 mm proud of its edges, with a narrow bevel all round
  const plate = (q, s, g = 0.022, h = 0.009) => {
    const n = nrmOf(q), top = inset(q, g).map((p) => off(p, n, h));
    panel(top[0], top[1], top[2], top[3], s);
    for (let e = 0; e < 4; e++) panel(q[e], q[(e + 1) % 4], top[(e + 1) % 4], top[e], s);
  };
  const SEC = ST.map(sec), NS = ST.length;

  // Runtime replacement for the original baked cockpit. Shared rails run
  // straight through the windscreen break and the lower cheek glazing.
  if (opt.canopyOnly) {
    const skin=(q,dir)=>{
      if(V.dot(nrmOf(q),dir)<0) q=[q[0],q[3],q[2],q[1]];
      b.quad(...q);
    };
    const pane=(q,dir,width)=>{
      if(V.dot(nrmOf(q),dir)<0) q=[q[0],q[3],q[2],q[1]];
      const N=nrmOf(q);
      // Offset each edge by a physical distance, including at acute corners.
      const inner=(d,h)=>q.map((p,i)=>{
        const u=V.norm(V.sub(q[(i+3)%4],p)), v=V.norm(V.sub(q[(i+1)%4],p));
        return off(V.add(p,V.mul(V.add(u,v),d/Math.max(.32,1+V.dot(u,v)))),N,h);
      });
      let last=q;
      for(const [d,h,mat,tone] of [[.008,.009,MAT.HULL,1.36],[width,.009,MAT.HULL,1.13],
          [width+.007,-.003,MAT.MACH,1.3],[width+.021,-.009,MAT.BLACK,.75]]){
        const ring=inner(d,h);
        b.mat(mat).tint(tone);
        for(let i=0;i<4;i++){const j=(i+1)%4; b.quad(last[i],last[j],ring[j],ring[i]);}
        last=ring;
      }
      b.group(GROUP.GLASS).mat(0).tint(1,.96,.88).flags(FLAG.NOCAST);
      b.quad(...last,[[0,0],[1,0],[1,1],[0,1]],last.map(()=>N));
      b.group(GROUP.OPAQUE).flags(0);
    };
    const A=[0,2.33,4.96],B=[0,2.695,3.29],C=[0,3.15,1.19];
    for(const s of [-1,1]){
      const side=[s,0,0], up=[0,1,0], front=[0,0,1];
      const P=[s*.435,2.24,4.96],R=[s*1.35,2.87,1.19],Q=lerp(P,R,(4.96-3.29)/(4.96-1.19));
      const L=[s*.455,1.66,4.96],M=[s*1.48,1.56,1.9];
      const edge=(i,j)=>s<0?mir(SEC[i][j]):SEC[i][j];
      pane([A,P,Q,B],up,.032);
      pane([B,Q,R,C],up,.032);
      // One unbroken side light. A slim cant rail meets the two roof panes.
      pane([P,R,M,L],side,.058);
      b.mat(MAT.HULL).tint(1.04);
      // Fair the glazing into the existing lower shell and rear hoop.
      for(let i=0;i<9;i++){
        const bottom=t=>t<=7?lerp(L,M,t/7):lerp(M,R,(t-7)/2);
        skin([bottom(i),edge(i,6),edge(i+1,6),bottom(i+1)],side);
      }
      for(let j=0;j<6;j++){
        const top=t=>t<3?lerp(C,R,t/3):R;
        skin([top(j),edge(9,j),edge(9,j+1),top(j+1)],j<3?up:side);
      }
      const D=[0,1.58,4.96];
      for(let j=6;j<9;j++) skin([lerp(L,D,(j-6)/3),edge(0,j),edge(0,j+1),lerp(L,D,(j-5)/3)], [0,-1,1]);
      // Blunt trapezoid at the end of the prow, with a recessed central optic.
      const outline=[A,P,L,D], bezel=[[0,2.22,5.015],[s*.33,2.155,5.015],[s*.32,1.755,5.015],[0,1.735,5.015]];
      for(let j=0;j<3;j++) skin([outline[j],outline[j+1],bezel[j+1],bezel[j]],front);
      b.mat(MAT.BLACK).tint(.9); skin(bezel,front);
      b.mat(MAT.MACH).tint(.95);
      b.boxC(s*.16,1.79,5.023,.318,.018,.018);
    }
    b.pop(); return;
  }
  // ---- skin ---------------------------------------------------------------------------------------------------
  for (let i = 0; i < NS - 1; i++) {
    const A = SEC[i], B = SEC[i + 1], zm = (ST[i][0] + ST[i + 1][0]) / 2;       // A is forward of B
    for (const s of [1, -1]) for (let j = 0; j < 9; j++) {
      const q = [A[j], A[j + 1], B[j + 1], B[j]], chamfer = j % 2 === 1;
      if (i < 9 && j < 6) continue; // continuous side-window assembly below
      if (chamfer) {
        const t = 0.91 + 0.055 * R(); b.mat(MAT.HULL).tint(t, t * 0.985, t * 0.95); panel(q[0], q[1], q[2], q[3], s);       // paint continues around the chamfer
      } else if (j === 8) {
        b.mat(MAT.MACH).tint(1.35 + 0.2 * R()); plate(q, s, 0.03, 0.006);
      } else {
        const t = 1.055 + 0.065 * R(); b.mat(MAT.HULL).tint(t, t * 0.985, t * 0.945); if (i === 12 && j === 4 && s === 1) b.tint(0.81, 0.86, 0.87); plate(q, s);
        // access hatches, louvres and inspection plates on the larger panels
        const w = V.len(V.sub(q[1], q[0])), l = V.len(V.sub(q[3], q[0]));
        if (w > 0.45 && l > 0.45 && zm < 1.4 && zm > -6) {
          const n = nrmOf(q), k = R();
          if (k < 0.3) { const pl = inset(q, 0.13 + 0.05 * R()).map((p) => off(p, n, 0.016)); b.tint(t * 0.95); plate(pl, s, 0.014, 0.006);
            const latch = lerp(pl[0], pl[3], 0.67);
            const lip = inset(pl, 0.018);
            b.mat(MAT.MACH).tint(1.7);
            panel(pl[0], lerp(pl[0], pl[3], 0.36), off(lerp(lip[0], lip[3], 0.36), n, 0.008), off(lip[0], n, 0.008), s);
            const handle = off(latch, n, 0.023);
            b.boxC(s * handle[0], handle[1], handle[2], 0.035, 0.026, 0.105); }
          else if (k < 0.5 && (j === 4 || j === 2)) {        // a bank of louvres
            const base = inset(q, 0.12).map((p) => off(p, n, 0.012));
            for (let m = 0; m < 6; m++) {
              const a0 = lerp(base[0], base[1], (m + 0.15) / 6), a1 = lerp(base[0], base[1], (m + 0.7) / 6), d0 = lerp(base[3], base[2], (m + 0.15) / 6), d1 = lerp(base[3], base[2], (m + 0.7) / 6);
              b.mat(MAT.BLACK).tint(1.2); panel(a0, a1, d1, d0, s);
              b.mat(MAT.HULL).tint(t * 1.08); panel(off(a1, n, 0.02), lerp(base[0], base[1], (m + 1.1) / 6), lerp(base[3], base[2], (m + 1.1) / 6), off(d1, n, 0.02), s);
            }
          }
        }
      }
    }
  }
  // Glazing is built from individual flat facets, with the mullions shared by adjacent bays.
  function windowBay(side, start, end, top, bottom, corners) {
    const hull = (u,v) => {
      const f=start+u*(end-start), g=top+v*(bottom-top);
      const i=Math.min(end-1,Math.floor(f)), j=Math.min(bottom-1,Math.floor(g));
      const p=lerp(lerp(SEC[i][j],SEC[i+1][j],f-i),lerp(SEC[i][j+1],SEC[i+1][j+1],f-i),g-j);
      return [side*p[0],p[1],p[2]];
    };
    const edge=[];
    for(let i=start;i<end;i++) edge.push([(i-start)/(end-start),0]);
    for(let j=top;j<bottom;j++) edge.push([1,(j-top)/(bottom-top)]);
    for(let i=end;i>start;i--) edge.push([(i-start)/(end-start),1]);
    for(let j=bottom;j>top;j--) edge.push([0,(j-top)/(bottom-top)]);
    const points=corners.map(([u,v])=>hull(u,v));
    const center=points.reduce((q,p)=>V.add(q,V.mul(p,0.25)),[0,0,0]);
    const N=V.mul(nrmOf([points[0],points[3],points[2],points[1]]),side);
    const flat=points.map(p=>V.sub(p,V.mul(N,V.dot(V.sub(p,center),N))));
    const at=(u,v)=>lerp(lerp(flat[0],flat[1],u),lerp(flat[3],flat[2],u),v);
    for(let k=0;k<edge.length;k++) {
      const [u,v]=edge[k], [r,t]=edge[(k+1)%edge.length];
      const a=hull(u,v), c=hull(r,t), d=at(r,t), e=at(u,v);
      b.mat(MAT.HULL).tint(1.08,1.035,0.92);
      if(side>0)b.quad(c,a,e,d);else b.quad(a,c,d,e);
    }
    const gasket=flat.map(p=>towards(p,center,0.026));
    for(let k=0;k<4;k++) {
      const n=(k+1)%4;
      b.mat(MAT.BLACK).tint(0.82);
      if(side>0)b.quad(flat[n],flat[k],gasket[k],gasket[n]);else b.quad(flat[k],flat[n],gasket[n],gasket[k]);
    }
    b.group(GROUP.GLASS).mat(0).tint(1.04,0.96,0.84).flags(FLAG.NOCAST);
    const order=side>0?[0,3,2,1]:[0,1,2,3];
    b.quad(...order.map(k=>gasket[k]),order.map(k=>[[0,1],[1,1],[1,0],[0,0]][k]),order.map(()=>N));
    b.group(GROUP.OPAQUE).flags(0);
  }
  for(const side of [-1,1]) {
    windowBay(side,0,4,0,3,[[0.04,0.09],[0.97,0.055],[0.965,0.96],[0.055,0.91]]);
    windowBay(side,4,9,0,3,[[0.025,0.055],[0.78,0.08],[0.965,0.92],[0.035,0.96]]);
    windowBay(side,0,9,3,6,[[0.018,0.05],[0.963,0.055],[0.71,0.88],[0.10,0.92]]);
  }
  // A continuous tub follows the inside of the nose. The inward-facing lining
  // is visible through the glass when the exterior skin is back-face culled.
  const liner = (p) => [p[0] * 0.973, 2 + (p[1] - 2) * 0.968, p[2]];
  b.mat(MAT.MACH).tint(0.42, 0.40, 0.37);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    if (j < 6) continue;
    for (const side of [-1, 1]) panel(liner(SEC[i][j]), liner(SEC[i+1][j]), liner(SEC[i+1][j+1]), liner(SEC[i][j+1]), side);
  }
  // Close the aft pressure bulkhead across the full cabin cross section.
  const back = SEC[9].map(liner);
  for (let j = 0; j < back.length - 1; j++) {
    const c = [0, 2, back[0][2]];
    b.tri(c, back[j+1], back[j]); b.tri(c, mir(back[j]), mir(back[j+1]));
  }
  // Lower shell liner carries the deck all the way out to both window sills.
  b.mat(MAT.MACH).tint(0.63, 0.60, 0.55);
  for (let i = 0; i < 9; i++) {
    const a = SEC[i][6], c = SEC[i+1][6];
    const A = [a[0]*0.98, a[1]-0.025, a[2]], C = [c[0]*0.98,c[1]-0.025,c[2]];
    b.quad(mir(A), A, C, mir(C));
  }
  for (const side of [-1, 1]) {
    const x = side * 0.43;
    // Rails disappear into the plinth and the plinth overlaps the tub.
    b.mat(MAT.MACH).tint(0.80).boxC(x, 1.44, 2.16, 0.61, 0.34, 0.88);
    for (const rail of [-0.225, 0.225]) b.boxC(x+rail, 1.63, 2.19, 0.085, 0.12, 0.78);
    b.mat(MAT.BLACK).tint(1.65).boxC(x, 1.715, 2.19, 0.61, 0.11, 0.75);
    b.mat(MAT.FABRIC).tint(0.16, 0.137, 0.106);
    b.blob(x, 1.78, 2.22, 0.31, 0.104, 0.38, { segs: 24, jitter: 0, flat: false });
    b.push().translate(x, 2.11, 1.94).rotX(-0.17);
    b.mat(MAT.MACH).tint(0.68).boxC(0, -0.015, -0.057, 0.52, 0.82, 0.10);
    b.mat(MAT.FABRIC).tint(0.16, 0.137, 0.106);
    b.blob(0, 0, 0.006, 0.29, 0.43, 0.12, { segs: 24, jitter: 0, flat: false });
    for (const post of [-0.088,0.088]) b.mat(MAT.MACH).tint(1.2).boxC(post,0.40,-0.047,0.028,0.16,0.028);
    b.mat(MAT.FABRIC).tint(0.13,0.108,0.084).blob(0,0.48,-0.043,0.17,0.115,0.095,{segs:20,jitter:0,flat:false});
    b.pop();
  }
  // The instrument fascia bridges the forward bulkhead and both sill returns.
  const dash = [
    [-0.83,1.28,3.04], [0.83,1.28,3.04], [-0.82,2.08,3.29], [0.82,2.08,3.29],
    [-0.61,1.29,4.01], [0.61,1.29,4.01], [-0.66,2.04,3.96], [0.66,2.04,3.96]
  ];
  b.mat(MAT.MACH).tint(0.64,0.61,0.56);
  for (const face of [[0,2,3,1],[4,5,7,6],[2,6,7,3],[0,4,6,2],[1,3,7,5],[0,1,5,4]]) b.quad(...face.map(i=>dash[i]));
  b.mat(MAT.BLACK).tint(1.65).boxC(0,2.10,3.55,1.72,0.085,0.59);
  for (const x of [-0.42,0.42]) {
    b.push().translate(x,1.94,3.22).rotX(-0.30);
    b.mat(MAT.BLACK).tint(1.5).boxC(0,0,-0.02,0.52,0.23,0.06);
    b.mat(MAT.MACH).tint(0.55,0.68,0.68).boxC(0,0,-0.052,0.43,0.16,0.009);
    b.pop();
  }

  // hoops: a raised band round the hull at each frame
  for (let ki = 3; ki < KEY.length - 1; ki++) {
    const st = KEY[ki], yc = (st[4] + st[7]) / 2, A = sec(st);
    const grow = (p, dz) => { const d = V.norm([p[0], p[1] - yc, 0]); return [p[0] + d[0] * 0.018, p[1] + d[1] * 0.018, p[2] + dz]; }, sh = (p, dz) => [p[0], p[1], p[2] + dz];
    b.mat(MAT.HULL).tint(0.74, 0.72, 0.68);
    for (const s of [1, -1]) for (let j = 0; j < 9; j++) {
      panel(grow(A[j], 0.04), grow(A[j + 1], 0.04), grow(A[j + 1], -0.04), grow(A[j], -0.04), s);
      panel(sh(A[j], 0.055), sh(A[j + 1], 0.055), grow(A[j + 1], 0.04), grow(A[j], 0.04), s);
      panel(grow(A[j], -0.04), grow(A[j + 1], -0.04), sh(A[j + 1], -0.055), sh(A[j], -0.055), s);
    }
  }
  // nose and tail cones
  { // Front quarter-light closes the forward hoop; triangles face out toward +z.
    const A = SEC[0], rim = [...A, ...A.slice(1,-1).reverse().map(mir)];
    const insetRing = rim.map(([x,y,z])=>[x*0.89,1.86+(y-1.86)*0.86,z+0.032]);
    b.mat(MAT.MACH).tint(0.92);
    for (let i=0;i<rim.length;i++) {
      const j=(i+1)%rim.length;
      b.quad(rim[j],rim[i],insetRing[i],insetRing[j]);
    }
    const pole=[0,1.86,ST[0][0]+0.23];
    const glassRing = insetRing.map(p=>[p[0]*0.64,1.86+(p[1]-1.86)*0.64,p[2]+0.15]);
    b.group(GROUP.GLASS).mat(0).tint(1.38,1.0,0.59).flags(FLAG.NOCAST);
    const noseTri=(a,c,d)=>{
      const points=[a,c,d];
      b.tri(...points,points.map(p=>V.norm([p[0]*1.8,(p[1]-1.86)*2.1,1])),points.map(p=>[0.5+p[0],(p[1]-1.47)/0.80]));
    };
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      noseTri(insetRing[j],insetRing[i],glassRing[i]);
      noseTri(insetRing[j],glassRing[i],glassRing[j]);
      noseTri(glassRing[j],glassRing[i],pole);
    }
    b.group(GROUP.OPAQUE).flags(0).mat(MAT.HULL).tint(0.8,0.78,0.74);
    const T = SEC[NS - 1], E = [0, 2.5, ST[NS - 1][0] - 0.6]; for (let j = 0; j < 9; j++) { b.tri(E, T[j + 1], T[j]); b.tri(mir(E), mir(T[j]), mir(T[j + 1])); } }

  // a turned part about an arbitrary axis: profile is [radius, distance along the axis]
  const turn = (c, dir, profile, segs = 20, b2 = b) => { const b = b2;
    const d = V.norm(dir); let ax = V.norm(V.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); const az = V.cross(ax, d);
    b.push(); frame(b, c, ax, d, az); b.lathe(profile, { segs }); b.pop();
  };
  const disc = (r, h, k = 0.02) => [[0, -h / 2], [r - k, -h / 2], [r, -h / 2 + k], [r, h / 2 - k], [r - k, h / 2], [0, h / 2]];

  // ---- nose: sensor ball and probes ----------------------------------------------------------------------------
  b.mat(MAT.MACH).tint(1.2); turn([0, 1.05, 3.9], [0, -1, 0.25], [[0.2, -0.05], [0.24, 0.02], [0.24, 0.1], [0.2, 0.16], [0, 0.16]], 18);
  b.mat(MAT.BLACK).tint(1.4).blob(0, 0.9, 3.95, 0.17, 0.15, 0.17, { segs: 14, jitter: 0, flat: false });


  // ---- engines: two turned nacelles on the shoulders, with intake lips, cooling rings and nozzles ---------------
  for (const s of [1, -1]) {
    const c = [1.22 * s, 2.86, -2.75];
    b.mat(MAT.HULL).tint(0.78, 0.76, 0.72);
    turn(c, [0, 0, 1], [[0.15, 0], [0.21, 0.02], [0.26, 0.3], [0.32, 1.05], [0.355, 1.4], [0.36, 3.1], [0.345, 3.46], [0.31, 3.58], [0.25, 3.6]], 28);
    b.mat(MAT.BLACK).tint(1); turn(c, [0, 0, 1], [[0.25, 3.6], [0.2, 3.4], [0.06, 3.3], [0, 3.42]], 20); turn(c, [0, 0, 1], [[0, 0.16], [0.13, 0.12], [0.15, 0]], 16);
    b.mat(MAT.MACH).tint(1.5); turn([c[0], c[1], c[2] + 3.36], [0, 0, 1], [[0, 0], [0.05, 0.02], [0.065, 0.12], [0, 0.26]], 12);                      // intake spinner
    b.mat(MAT.MACH).tint(1.15); for (let k = 0; k < 6; k++) turn([c[0], c[1], c[2] + 1.5 + k * 0.22], [0, 0, 1], [[0.358, 0], [0.382, 0.015], [0.382, 0.05], [0.358, 0.065]], 28);
    b.tint(0.8); turn(c, [0, 0, 1], [[0.2, -0.22], [0.235, -0.2], [0.235, 0.04], [0.2, 0.06]], 20);                                            // nozzle ring
    // saddles that carry the nacelle, and the fuel line into it
    b.mat(MAT.MACH).tint(1.0); for (const z of [-1.9, -0.6, 0.4]) b.boxC(1.1 * s, 2.5, z, 0.5, 0.22, 0.16);
    b.tint(1.7).tube([[1.5 * s, 2.3, -0.2], [1.62 * s, 2.5, -0.5], [1.58 * s, 2.72, -0.9], [1.5 * s, 2.8, -1.3]], 0.022, { segs: 8 });
    // long pod under the shoulder
    b.mat(MAT.HULL).tint(0.88, 0.86, 0.8); { const pr = []; for (let k = 0; k <= 14; k++) { const t = k / 14; pr.push([0.27 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.55), t * 2.9]); } turn([1.74 * s, 1.52, -1.2], [0, 0, 1], pr, 20); }
    b.mat(MAT.MACH).tint(1.1); for (const z of [-0.5, 0.9]) b.boxC(1.6 * s, 1.62, z, 0.22, 0.09, 0.14);
    // boarding step and grab rail
    b.mat(MAT.MACH).tint(1.3); b.boxC(1.52 * s, 1.12, 2.5, 0.34, 0.035, 0.5); rod(b, [1.42 * s, 1.14, 2.3], [1.2 * s, 1.3, 2.3], 0.014, 6); rod(b, [1.42 * s, 1.14, 2.7], [1.2 * s, 1.3, 2.7], 0.014, 6);
    b.mat(MAT.MACH).tint(1.83).boxC(1.68 * s, 1.138, 2.49, 0.028, 0.009, 0.34);
    b.tint(1.8).tube([[1.5 * s, 1.9, 2.05], [1.58 * s, 1.95, 1.95], [1.62 * s, 2.0, 1.4], [1.6 * s, 2.05, 0.85], [1.56 * s, 2.05, 0.75]], 0.014, { segs: 7 });
  }
  // dorsal fairing between the wing roots, with its aerials
  { const f = (z, w, h) => [[0, 3.1 + h, z], [w * 0.55, 3.1 + h, z], [w, 3.1 + h * 0.45, z], [w, 3.06, z]]; const F = [f(1.3, 0.2, 0.06), f(0.8, 0.5, 0.26), f(-0.9, 0.56, 0.3), f(-1.9, 0.4, 0.2), f(-2.6, 0.16, 0.05)];
    b.mat(MAT.HULL);
    for (let i = 0; i < F.length - 1; i++) for (const s of [1, -1]) for (let j = 0; j < 3; j++) { const t = 0.76 + 0.14 * R(); b.tint(t, t * 0.98, t * 0.94); plate([F[i][j], F[i][j + 1], F[i + 1][j + 1], F[i + 1][j]], s, 0.018, 0.007); } }
  b.mat(MAT.MACH).tint(1.5); rod(b, [0.22, 3.36, -1.0], [0.3, 4.5, -1.35], 0.011, 6, 0.004); rod(b, [-0.3, 3.36, 0.2], [-0.3, 3.85, 0.1], 0.009, 6, 0.004);
  turn([0, 3.4, -0.2], [0, 1, 0], [[0.16, 0], [0.16, 0.04], [0.1, 0.09], [0, 0.1]], 16);

  // ---- wings: four each side, hinged at the shoulder and laid back along the tail ---------------------------------
  let wi = 0;
  for (const s of [1, -1]) for (let k = 0; k < 2; k++) {
    const hub = [1.37*s,2.84-k*0.10,0.64-k*1.47];
    const sweep = 79.5 - k * 1.3;
    const pitch = -1.2 + k * 0.7;
    const yaw = (sweep + R() * 1.2) * Math.PI / 180, lift = pitch * Math.PI / 180;
    const dir = V.norm([Math.sin(yaw) * s, Math.sin(lift), -Math.cos(yaw)]);
    const side = V.norm(V.cross([0, 1, 0], dir)), upv = V.cross(dir, side);
    const at = (t, u = 0, v = 0) => V.add(V.add(V.add(hub, V.mul(dir, t)), V.mul(side, u)), V.mul(upv, v));
    {
      b.mat(MAT.HULL).tint(1.1,1.06,0.97);
      turn(hub,dir,[[0.42,-0.48],[0.50,-0.25],[0.47,0.15],[0.36,0.38],[0.27,0.42]],28);
      b.mat(MAT.MACH).tint(0.84); turn(hub,dir,[[0.27,0.42],[0.22,0.48],[0.15,0.44]],24);
    }
    // turret, knuckle, and the ribbed sleeve over the actuator
    b.mat(MAT.MACH).tint(1.2); turn([hub[0], hub[1] - 0.2, hub[2]], [0, 1, 0], [[0.23, 0], [0.23, 0.07], [0.18, 0.12], [0.18, 0.2], [0.15, 0.24], [0, 0.24]], 20);
    b.tint(1.45).blob(hub[0], hub[1] + 0.06, hub[2], 0.15, 0.15, 0.15, { segs: 14, jitter: 0, flat: false });
    // Retain the baked shoulder sockets and the random sequence of the hull.
    const tone0 = R(), socket = hub;
    for (let pair = 0; pair < 2; pair++) {
      const lane = 2*k + pair;
      const hub = [socket[0],socket[1] + (pair ? -0.095 : 0.095),socket[2] + (pair ? -0.22 : 0.22)];
      const rake = (4 - lane * 10.5) * Math.PI/180;
      const dir = V.norm([s*Math.cos(rake),-0.009,Math.sin(rake)]);
      const side = V.norm(V.cross([0,1,0],dir)), upv = V.cross(dir,side);
      const at = (t,u=0,v=0) => V.add(V.add(V.add(hub,V.mul(dir,t)),V.mul(side,u)),V.mul(upv,v));
    const L = 14.8 - lane * 0.54, c0 = 0.35, c1 = 0.105, th0 = 0.034, NSPAN = 40, NSEC = 16, ph = (0.11 + 0.055 * lane) * s, cph = Math.cos(ph), sph = Math.sin(ph), t0 = 1.9;
    const ring = (m) => {
      const f = m / NSPAN, t = t0 + (L - t0) * f, w = (c0 + (c1 - c0) * Math.pow(f, 1.3)) * (f < 0.06 ? 0.45 + 0.55 * f / 0.06 : 1) * (f > 0.97 ? 0.6 : 1), th = th0 * (1 - 0.55 * f), sag = -0.010 * f * f * L, out = [];
      for (let e = 0; e <= NSEC; e++) {
        const a = e / NSEC * Math.PI * 2, u = w * Math.cos(a), v = th * Math.sin(a), nu = Math.cos(a) / w, nv = Math.sin(a) / th;
        out.push({ p: at(t, u * cph - v * sph, u * sph + v * cph + sag), n: V.norm(V.add(V.mul(side, nu * cph - nv * sph), V.mul(upv, nu * sph + nv * cph))), uv: [a * w, t] });
      }
      return out;
    };

    const L0 = 14.8 - lane * 0.54;
    opt.wings?.push({ hub, dir, len: L0 });
    const w = opt.blade?.(wi++);
    if (w) {
      w.push().translate(-3.2, 0, 1.4).rotY(-2.05).scale(1, 0.88, 1); w.lm(0).group(GROUP.OPAQUE).flags(0);
      // the ribbed sleeve over the actuator, the blade clamp and the push rod swing with the blade
    { const pr = [[0.085, 0.12]]; for (let j = 0; j < 16; j++) { const t = 0.3 + j * 0.085; pr.push([0.098, t], [0.128, t + 0.018], [0.128, t + 0.05], [0.098, t + 0.068]); } pr.push([0.085, 1.72]); w.mat(MAT.MACH).tint(0.72); turn(hub, dir, pr, 18, w); }
    w.tint(1.25); turn(at(1.68), dir, [[0.1, 0], [0.135, 0.03], [0.135, 0.2], [0.1, 0.26], [0.07, 0.42]], 18, w);                                           // blade clamp
    w.tint(1.9); rod(w, at(0.22, 0.17, 0.03), at(1.72, 0.15, 0.0), 0.02, 8); w.tint(1.0); rod(w, at(0.22, 0.17, 0.03), at(0.95, 0.16, 0.015), 0.034, 10);   // push rod in its cylinder
    // the blade: 12 m, a thin lens in section, tapered, feathered a little, sagging towards its tip under its own weight
    const tone = 0.46 + 0.09 * tone0; w.mat(MAT.HULL).tint(tone, tone * 0.985, tone * 0.94);
    let prev = ring(0);
    for (let m = 1; m <= NSPAN; m++) { const cur = ring(m); for (let e = 0; e < NSEC; e++) { const a = prev[e], c = prev[e + 1], d = cur[e + 1], g = cur[e]; w.quad(a.p, c.p, d.p, g.p, [a.uv, c.uv, d.uv, g.uv], [a.n, c.n, d.n, g.n]); } prev = cur; }
    { const tip = at(L + 0.05, 0, -0.010 * L); for (let e = 0; e < NSEC; e++) w.tri(prev[e].p, prev[e + 1].p, tip, [prev[e].n, prev[e + 1].n, dir]); }
    // the spar that carries it, let into the upper face for two thirds of its length
    w.mat(MAT.MACH).tint(1.15); { const pts = []; for (let m = 0; m <= 10; m++) { const f = m / 10 * 0.68, t = t0 + (L - t0) * f; pts.push(at(t, -sph * (th0 + 0.012), cph * (th0 + 0.012) - 0.010 * f * f * L)); } w.tube(pts, (q) => 0.03 - 0.010 * q, { segs: 8 }); }
      // Clamp bands, clevis pins and hydraulic return on each moving yoke.
      w.mat(MAT.MACH).tint(1.55);
      for (const t of [0.55, 1.33, 1.78]) {
        turn(at(t), dir, [[0.12,0],[0.149,0.012],[0.149,0.052],[0.12,0.064]],24,w);
      }
      rod(w,at(1.8,-0.18),at(1.8,0.18),0.042,12);
      w.tint(0.46).tube([at(0.08,0,-0.06),at(0.48,-0.09,-0.16),at(1.18,-0.09,-0.17),at(1.65,0,-0.07)],0.024,{segs:8});
      w.pop();
    }
  }

  }

  // ---- legs: four jointed struts on turned joints, each with its ram and a round pad -----------------------------
  const leg = (s, zAtt, zFoot, xFoot) => {
    const hip = [0.98 * s, 1.36, zAtt], knee = [(xFoot + 0.22) * s, 1.66, zAtt + (zFoot - zAtt) * 0.55], ankle = [xFoot * s, 0.34, zFoot];
    b.mat(MAT.MACH).tint(1.05);
    b.tube([hip, lerp(hip, knee, 0.5), knee], (t) => 0.105 - 0.02 * t, { segs: 12 });
    b.tube([knee, lerp(knee, ankle, 0.5), ankle], (t) => 0.085 - 0.022 * t, { segs: 12 });
    const ax = V.norm(V.cross(V.sub(knee, hip), V.sub(ankle, knee)));
    b.tint(1.4); turn(knee, ax, disc(0.15, 0.26, 0.03), 20); b.tint(0.8); turn(knee, ax, disc(0.07, 0.32, 0.01), 12);
    b.tint(1.3); turn(hip, [s, 0, 0], disc(0.17, 0.2, 0.03), 20);
    const top = V.add(hip, [0.06 * s, 0.36, 0.06]), low = lerp(knee, ankle, 0.4);
    b.tint(1.0); rod(b, top, lerp(top, low, 0.56), 0.05, 12); b.tint(2.0); rod(b, lerp(top, low, 0.54), low, 0.026, 10);                              // ram: cylinder and bright rod
    b.tint(1.2); turn(top, [s, 0, 0], disc(0.07, 0.1, 0.01), 12); turn(low, ax, disc(0.06, 0.14, 0.01), 12);
    b.tint(1.5); rod(b, [0.72 * s, 1.12, zAtt - 0.55], lerp(hip, knee, 0.72), 0.024, 8);                                                               // drag brace
    // bellows over the lower strut, ankle ball, pad
    b.mat(MAT.BLACK).tint(1.5); { const d = V.norm(V.sub(knee, ankle)), pr = []; for (let j = 0; j < 9; j++) pr.push([0.085, j * 0.05], [0.115, j * 0.05 + 0.025]); pr.push([0.085, 0.45]); turn(V.add(ankle, V.mul(d, 0.22)), d, pr, 14); }
    b.mat(MAT.MACH).tint(1.3).blob(ankle[0], ankle[1] - 0.14, ankle[2], 0.1, 0.1, 0.1, { segs: 12, jitter: 0, flat: false });
    // pinned, low-profile sand shoe: oleo, sleeve, collar, two lugs on a transverse pin, and a broad clipped shoe
    const pivot = [s * xFoot, 0.255, zFoot], along = (t) => pivot.map((v, i) => v + (knee[i] - v) * t);
    b.mat(MAT.MACH).tint(1.16); rod(b, pivot, along(0.94), 0.115, 14, 0.14);
    b.tint(0.92); rod(b, along(0.32), along(0.83), 0.147, 10, 0.16);
    b.tint(1.7); rod(b, along(0.26), along(0.34), 0.15, 14);
    for (const sg of [-1, 1]) { const lug = s * xFoot + sg * 0.125; beam(b, [lug, 0.02, zFoot + 0.07], [lug, 0.26, zFoot], 0.072, 0.16); }
    b.tint(1.45); rod(b, [s * xFoot - 0.183, 0.255, zFoot], [s * xFoot + 0.183, 0.255, zFoot], 0.091, 16);
    // the shoe has settled a few centimetres into the loose sand, which has drifted up round it and banked on one side
    { const h = (n) => { const v = Math.sin((xFoot * 12.9898 + zFoot * 78.233 + s * 37.7 + n * 4.1)) * 43758.5453; return v - Math.floor(v); };
      b.mat(MAT.PAD).tint(1.0).flags(FLAG.NOCAST);   // the same packed sand as the disc; too low to throw a shadow of its own
      const dome = (x, z, rx, rz, hgt, turnBy) => { b.push().translate(x, 0.002, z).rotY(turnBy).scale(rx, 1, rz);
        b.lathe([[1, 0], [0.9, hgt * 0.10], [0.72, hgt * 0.42], [0.5, hgt * 0.76], [0.25, hgt * 0.95], [0, hgt]], { segs: 22 }); b.pop(); };
      dome(s * xFoot + (h(1) - 0.5) * 0.1, zFoot + (h(2) - 0.5) * 0.12, 0.66 + 0.14 * h(3), 1.0 + 0.2 * h(4), 0.042, (h(8) - 0.5) * 0.5);
      dome(s * xFoot + s * (0.3 + 0.08 * h(5)), zFoot - 0.25 + 0.3 * h(6), 0.40, 0.66, 0.085, h(9));
      dome(s * xFoot - s * 0.1, zFoot + 0.58 + 0.1 * h(7), 0.44, 0.30, 0.07, h(10) * 2.0);
      b.mat(MAT.MACH).flags(0); }
    b.push().translate(s * xFoot, -0.066, zFoot).scale(0.32, 1, 0.62);
    b.tint(0.90).lathe([[0, 0], [0.90, 0], [1, 0.032], [0.96, 0.069], [0.63, 0.106], [0, 0.106]], { segs: 12 });
    b.pop();
  };
  for (const s of [1, -1]) { leg(s, 0.65, 2.7, 2.3); leg(s, -0.05, -2.5, 2.1); }
  // belly: keel plate, hoist housing, drain line
  b.mat(MAT.MACH).tint(0.95); b.boxC(0, 0.9, 0.3, 1.3, 0.1, 3.0); turn([0, 0.84, -0.9], [0, -1, 0], [[0.34, 0], [0.34, 0.05], [0.26, 0.12], [0, 0.12]], 18);
  b.tint(1.6).tube([[0.5, 0.92, 1.6], [0.58, 0.84, 0.8], [0.52, 0.86, -0.4], [0.4, 0.95, -1.6]], 0.018, { segs: 7 });

  // ---- tail: a tall fin, two tailplanes and a skid ------------------------------------------------------------
  const fin = (P, th, tone) => {   // a thin plate from four corner points, with a chamfered edge all round
    const n = nrmOf(P), c = [0, 1, 2].map((k) => (P[0][k] + P[1][k] + P[2][k] + P[3][k]) / 4), I = P.map((p) => towards(p, c, 0.07));
    for (const sg of [1, -1]) {
      const o = I.map((p) => off(p, n, sg * th)); b.mat(MAT.HULL).tint(tone, tone * 0.985, tone * 0.94);
      if (sg > 0) b.quad(o[0], o[1], o[2], o[3]); else b.quad(o[1], o[0], o[3], o[2]);
      b.tint(tone * 1.15); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; if (sg > 0) b.quad(P[e], P[f], o[f], o[e]); else b.quad(P[f], P[e], o[e], o[f]); }
    }
  };
  for (const side of [-1,1]) {
    fin([[0.27*side,2.62,-6.35],[0.63*side,2.58,-7.07],[1.28*side,1.37,-10.1],[0.88*side,1.39,-9.85]],0.042,0.83);
    b.mat(MAT.MACH).tint(0.88);
    rod(b,[0.62*side,2.64,-3.3],[0.22*side,2.67,-9.45],0.095,12,0.063);
    for(let z=-4.1;z>-8.6;z-=1.1) {
      const x=(0.55+(z+4.1)*0.06)*side;
      rod(b,[x,2.60,z],[x*0.61,2.02,z-0.4],0.052,8);
    }
  }
  b.mat(MAT.MACH).tint(1.3); rod(b, [0, 2.06, -8.4], [0, 1.72, -9.3], 0.03, 8, 0.016);

  // what the walker cannot pass through: the cabin, the tail and the feet
  for (let z = -4.6; z < 4.2; z += 1.1) b.collide(-1.45, 0.7, z, 1.45, 3.2, z + 1.1);
  for (let z = -9.6; z < -4.6; z += 1.0) b.collide(-0.3, 1.6, z, 0.3, 2.7, z + 1.0);
  for (const s of [1, -1]) { b.collide(2.3 * s - 0.4, 0, 2.3, 2.3 * s + 0.4, 1.5, 3.1); b.collide(2.1 * s - 0.4, 0, -2.9, 2.1 * s + 0.4, 1.5, -2.1); }
  b.pop();
}

