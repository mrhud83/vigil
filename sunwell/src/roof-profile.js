import { SUN_DIR } from '../world/defs.js';

const sx = SUN_DIR[0] / SUN_DIR[1], sz = SUN_DIR[2] / SUN_DIR[1];
const clamp = v => Math.max(0, Math.min(1, v));
const ease = t => t*t*(3-2*t);

// Run the east side up and the west side down. Blend into the piers below
// and the canyon above. Displacement along the sun ray keeps the light pool aligned.
export function roofRise(x,y,z) {
  const rise=Math.max(-8, Math.min(8, .16*x+.095*z));
  return rise*ease(clamp((y-5)/21))*ease(clamp((68-y)/28));
}

export function shapeRoof(geometry) {
  const p=geometry.attributes.position.array, n=geometry.attributes.aNrm.array;
  for(let i=0;i<p.length;i+=3) {
    const x=p[i], y=p[i+1], z=p[i+2];
    if(y<=5 || y>=68) continue;
    const tilt=.16*x+.095*z, rise=Math.max(-8,Math.min(8,tilt));
    const a=clamp((y-5)/21), b=clamp((68-y)/28), blend=ease(a)*ease(b);
    const d=rise*blend, dx=Math.abs(tilt)<8?.16*blend:0, dz=Math.abs(tilt)<8?.095*blend:0;
    const dy=rise*(6*a*(1-a)/21*ease(b)-ease(a)*6*b*(1-b)/28);
    const j=i/3*4, dot=(sx*n[j]+n[j+1]+sz*n[j+2])/(1+sx*dx+dy+sz*dz);
    const nx=n[j]-dx*dot, ny=n[j+1]-dy*dot, nz=n[j+2]-dz*dot, scale=127/(Math.hypot(nx,ny,nz)||1);
    n[j]=Math.round(nx*scale);n[j+1]=Math.round(ny*scale);n[j+2]=Math.round(nz*scale);
    p[i]+=sx*d;p[i+1]+=d;p[i+2]+=sz*d;
  }
}
