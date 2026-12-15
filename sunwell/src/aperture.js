import { MAT } from '../world/defs.js';
import { shapeRoof } from './roof-profile.js';
import { stoneMesh } from './stone-mesh.js';

// A radial section traced from the dark gallery ceiling up and over the coping.
// Adjacent courses share an edge. The jamb faces close the ends of each recessed panel.
export function buildAperture() {
  const pos = [], normals = [], uv = [], mt = [], indices = [];
  const point = ([r,y], angle) => [r*Math.cos(angle), y, r*Math.sin(angle)];
  function vertex(section, angle, normal, tint, tex) {
    pos.push(...point(section, angle));
    normals.push(...normal.map(v => Math.round(v*127)), 0);
    mt.push(MAT.SMOOTH, Math.round(128*tint), Math.round(126*tint), Math.round(119*tint));
    uv.push(...tex);
  }
  function strip(bottom, top, a, b, tint) {
    const dr = top[0]-bottom[0], dy = top[1]-bottom[1], length = Math.hypot(dr,dy);
    const normal = t => [-dy*Math.cos(t)/length, dr/length, -dy*Math.sin(t)/length];
    const i = pos.length/3;
    // Radius is the texture ordinate across the wide underside; elevation on the fascia.
    const tex = (s,t) => Math.abs(dr)>Math.abs(dy) ? [s[0]*Math.cos(t), s[0]*Math.sin(t)] : [39*t,s[1]];
    for (const [s,t] of [[bottom,a],[bottom,b],[top,b],[top,a]]) vertex(s,t,normal(t),tint,tex(s,t));
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function jamb(face, inset, angle, side) {
    const i = pos.length/3, normal = [-side*Math.sin(angle),0,side*Math.cos(angle)];
    for (const s of [face[0],inset[0],inset[1],face[1]]) vertex(s,angle,normal,.66,[s[0],s[1]]);
    if (side>0) indices.push(i,i+1,i+2,i,i+2,i+3);
    else indices.push(i,i+2,i+1,i,i+3,i+2);
  }
  const shoulder = [[90.6,14.4],[72,16.5],[54,21.6],[43.3,26.75],
    [42.6,26.93],[42.56,27.13],[40.1,27.75],[38.32,27.94],[38,28.2],
    [38.30,30.20],[38.53,30.44],[38.91,30.62]];
  const crown = [[40.95,35.44],[40.57,35.54],[41.00,36.96],
    [41.16,37.26],[41.48,37.38],[46.5,37.30]];
  const field = [shoulder.at(-1),crown[0]];
  const back = [[39.65,31.48],[41.29,34.89]];
  const bays = 16, steps = 16, da = Math.PI*2/(bays*steps);
  for (let k=0; k<bays*steps; k++) {
    const a=k*da, b=(k+1)*da;
    const tint = .97+.035*Math.sin(Math.floor(k/steps)*17.4);
    for (let j=1; j<shoulder.length; j++) strip(shoulder[j-1],shoulder[j],a,b,j<6?.83:tint);
    const panel = k%steps >= 1;
    if (panel) {
      strip(field[0],back[0],a,b,1.04);
      // Long shallow reliefs are cast into the field. Stop them short of
      // the jambs so the aperture reads as a solid piece of masonry.
      if (k%steps>2 && k%steps<steps-2) {
        const base=[40.06,32.35], lip=[39.87,32.39];
        const top=[40.11,32.95], reveal=[40.34,32.98];
        strip(back[0],base,a,b,tint);
        strip(base,lip,a,b,.76*tint);
        strip(lip,top,a,b,1.04*tint);
        strip(top,reveal,a,b,1.09*tint);
        strip(reveal,back[1],a,b,tint);
        if(k%steps===3) jamb([lip,top],[base,reveal],a,-1);
        if(k%steps===steps-3) jamb([lip,top],[base,reveal],b,1);
      } else {
        strip(back[0],back[1],a,b,tint);
      }
      strip(back[1],field[1],a,b,.63);
    } else {
      strip(field[0],field[1],a,b,tint);
      jamb(field,back,a,-1);
      jamb(field,back,b,1);
    }
    for (let j=1; j<crown.length; j++) strip(crown[j-1],crown[j],a,b,tint);
  }
  const mesh = stoneMesh(pos,normals,uv,mt,indices,[.36,.29,.21,1]);
  shapeRoof(mesh);
  return mesh;
}
