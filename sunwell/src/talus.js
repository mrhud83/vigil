import { decodeModel } from '../world/decode-model.js';
import { stoneMesh } from './stone-mesh.js';
import { H } from '../world/defs.js';

const scans = ['namaqualand_boulder_03','namaqualand_boulder_02','namaqualand_cliff_01','namaqualand_cliff_02'];
export const talusAtlas = {
  pages: 1,
  slots: scans.map((name,i) => ({tex:name+'/m0', rect:[0,(i%2)*.5,Math.floor(i/2)*.5,.5]})),
};

// Large blocks at the footwall in metres, with smaller fragments caught in their lee.
const blocks = [
  // Continuous parent rock at the head of the talus. Offset the exposures
  // in depth; each photographed face keeps its own UVs and normal map.
  [3,-163,-259,10,15,10,.28], [3,-52,-258,9.6,23,14,-.76],
  [2,71,-292,19,27,19,-.18], [2,140,-229,13,20,12,-.81],
  [3,-224,-80,12,16,12,1.19], [2,233,-76,18,23,17,-1.31],
  [3,-22,-495,18,40,18,.66], [2,240,-461,25,42,20,-.25],
  [0,-82,-163,17,18,15,-.65], [1,-43,-158,16,19,13,.42],
  [0,-58,-141,6,7,5,1.3], [1,-88,-132,4,4,6,-.9],
  [0,47,-179,24,20,18,.93], [1,20,-160,9,10,7,-.4],
  [1,66,-146,7,6,3,1.2], [0,75,-155,4,6,5,.3],
  [1,152,-57,26,21,17,-1.2], [0,156,9,17,19,15,.4],
  [1,143,30,8,7,10,1.4], [0,-160,-23,18,16,14,-1.5],
];
export async function loadTalus() {
  const models = await Promise.all(scans.map(async id => {
    const r = await fetch(new URL('../world/models/'+id+'.bin',import.meta.url));
    if (!r.ok) throw new Error('Missing boulder mesh: '+id);
    return decodeModel(new Uint8Array(await r.arrayBuffer()));
  }));
  const pos=[], normals=[], uv=[], mats=[], indices=[];
  for (const [slot,x,z,sx,sy,sz,angle] of blocks) {
    const bank = slot<2 ? .080*Math.max(0,Math.hypot(x,z)-64) : 0;
    const model=models[slot], start=pos.length/3, c=Math.cos(angle), s=Math.sin(angle);
    for(let j=0;j<model.pos.length;j+=3) {
      const dx=model.pos[j]*sx, dz=model.pos[j+2]*sz;
      pos.push(x+c*dx+s*dz, H.Y_TOP+bank+sy*(model.pos[j+1]-(slot>=2 ? 1.08 : .16)), z-s*dx+c*dz);
      const nx=model.nrm[j]/sx, ny=model.nrm[j+1]/sy, nz=model.nrm[j+2]/sz;
      const k=127/(Math.hypot(nx,ny,nz)||1);
      normals.push(Math.round(k*(c*nx+s*nz)),Math.round(k*ny),Math.round(k*(c*nz-s*nx)),0);
      uv.push(model.uv[j/3*2],model.uv[j/3*2+1]); mats.push(128+slot,127,127,127);
    }
    for(const index of model.idx) indices.push(start+index);
  }
  return stoneMesh(pos,normals,uv,mats,indices,[.70,.60,.47,1]);
}
