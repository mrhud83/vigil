import { SUN_DIR, MAT } from '../world/defs.js';

const sx = SUN_DIR[0] / SUN_DIR[1], sz = SUN_DIR[2] / SUN_DIR[1];
const clamp = v => Math.max(0, Math.min(1, v));
const ease = t => t*t*(3-2*t);

// The lowest coping reads as a narrow stone nosing. Compress the lowest
// course, then blend the setback into the existing upper ground and cliff.
function copingShift(y) {
  if (y <= 28.2 || y >= 47) return 0;
  return y < 30.9 ? -0.66*(y-28.2) : -1.782*(47-y)/16.1;
}
// Run the east side up and the west side down. Blend into the piers below
// and the canyon above. Displacement along the sun ray keeps the light pool aligned.
export function roofRise(x,y,z) {
  const rise=Math.max(-8, Math.min(8, .16*x+.095*z));
  return copingShift(y) + rise*ease(clamp((y-5)/21))*ease(clamp((68-y)/28));
}

export function shapeRoof(geometry) {
  const p=geometry.attributes.position.array, n=geometry.attributes.aNrm.array;
  for(let i=0;i<p.length;i+=3) {
    const x=p[i], y=p[i+1], z=p[i+2];
    if(y<=5 || y>=68) continue;
    const tilt=.16*x+.095*z, rise=Math.max(-8,Math.min(8,tilt));
    const a=clamp((y-5)/21), b=clamp((68-y)/28), blend=ease(a)*ease(b);
    const d=copingShift(y)+rise*blend, dx=Math.abs(tilt)<8?.16*blend:0, dz=Math.abs(tilt)<8?.095*blend:0;
    const dy=(y>28.2 && y<30.9 ? -.66 : y>=30.9 && y<47 ? 1.782/16.1 : 0) + rise*(6*a*(1-a)/21*ease(b)-ease(a)*6*b*(1-b)/28);
    const j=i/3*4, dot=(sx*n[j]+n[j+1]+sz*n[j+2])/(1+sx*dx+dy+sz*dz);
    const nx=n[j]-dx*dot, ny=n[j+1]-dy*dot, nz=n[j+2]-dz*dot, scale=127/(Math.hypot(nx,ny,nz)||1);
    n[j]=Math.round(nx*scale);n[j+1]=Math.round(ny*scale);n[j+2]=Math.round(nz*scale);
    p[i]+=sx*d;p[i+1]+=d;p[i+2]+=sz*d;
  }
}

// Two packed meshes used to supply competing undersides. Keep the gallery
// span and discard the older stepped cove, including its projecting trim.
export function unifySoffit(geo, gallery) {
  const {position, aNrm, aMT, uv} = geo.attributes;
  const p=position.array, n=aNrm.array, mt=aMT.array, tex=uv.array;
  const index=geo.index.array, keep=new Uint8Array(position.count);
  for(let i=0;i<position.count;i++){
    if(mt[4*i]!==MAT.SMOOTH) continue;
    const j=3*i, x=p[j], z=p[j+2], r=Math.hypot(x,z);
    if(!gallery){ if(p[j+1]<28.19 && r>37.6) keep[i]=1; continue; }
    // Only the continuous span uses this pour's tint; the other smooth
    // geometry in the gallery pack is the separate row of coping blocks.
    if(mt[4*i+1]!==126 || mt[4*i+2]!==123 || mt[4*i+3]!==117){keep[i]=1;continue;}
    const t=clamp((r-38.5)/(89.7-38.5)), radius=38+52*t;
    const height=28.2-13.8*t-1.25*t*(1-t);
    const slope=(-15.05+2.5*t)/52, scale=127/Math.hypot(1,slope);
    p[j]=x*radius/r; p[j+1]=height; p[j+2]=z*radius/r;
    n[4*i]=Math.round(scale*slope*x/r); n[4*i+1]=Math.round(-scale); n[4*i+2]=Math.round(scale*slope*z/r);
    tex[i*2]=x;tex[i*2+1]=z;
  }
  // Preserve per-zone draw ranges while compacting the index in place.
  let count=0;
  for(const range of geo.userData.ranges){
    const start=count, end=range.start+range.count;
    for(let j=range.start;j<end;j+=3){
      const a=index[j],b=index[j+1],c=index[j+2];
      if(gallery ? keep[a] : (keep[a] || keep[b] || keep[c])) continue;
      index[count++]=a;index[count++]=b;index[count++]=c;
    }
    range.start=start;range.count=count-start;
  }
}
