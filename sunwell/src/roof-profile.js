import { SUN_DIR, MAT, H } from '../world/defs.js';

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

// Remove the superseded roof and rock faces from the shipped bake. Compact
// only the draw indices so the other groups keep their light maps and UVs.
export function removeOldStone(geo, gallery) {
  const { position, aMT } = geo.attributes;
  const remove = new Uint8Array(position.count);
  for (let i=0; i<position.count; i++) {
    const mat=aMT.getX(i), y=position.getY(i);
    const r=Math.hypot(position.getX(i),position.getZ(i));
    const oldLintel = gallery && (mat===MAT.BLOCK || mat===MAT.CAST) &&
      position.getZ(i)<-80 && position.getX(i)>-16 && position.getX(i)<31;
    if (oldLintel || mat===MAT.SMOOTH || (!gallery && mat===MAT.ROCK && y>H.Y_TOP-4) ||
        (!gallery && mat===MAT.SAND && y>=H.Y_TOP-.01) ||
        (!gallery && mat===MAT.CAST && y>=H.Y_TOP-.01 && r<48)) remove[i]=1;
  }
  const index=geo.index.array;
  let write=0;
  for (const range of geo.userData.ranges) {
    const start=write, end=range.start+range.count;
    for (let i=range.start; i<end; i+=3) {
      const a=index[i], b=index[i+1], c=index[i+2];
      if (remove[a] && remove[b] && remove[c]) continue;
      index[write++]=a; index[write++]=b; index[write++]=c;
    }
    range.start=start;
    range.count=write-start;
  }
}
