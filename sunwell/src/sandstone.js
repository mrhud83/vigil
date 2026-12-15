import { decodeModel } from '../world/decode-model.js';
import { MAT, H, SUN_DIR } from '../world/defs.js';
import { noise3 } from '../world/lib.js';
import { roofRise } from './roof-profile.js';
import { stoneMesh } from './stone-mesh.js';

// Slot order is shared with the packed photo atlas in the renderer.
const scans = ['namaqualand_boulder_03','namaqualand_boulder_02','namaqualand_cliff_01','namaqualand_cliff_02'];
export const escarpmentAtlas = {
  pages: 1,
  slots: scans.map((id,i) => ({ tex: id+'/m0', rect: [0,(i%2)/2,Math.floor(i/2)/2,.5] })),
};

// Coordinates and scale in metres. Each group has an embedded toe, a larger
// fractured shoulder and a setback face. The clefts stay open to the sky.
const outcrops = [
  // North escarpment, visible from the landing gallery.
  [3,-82,25,-270, 12.6,15.4,12.0, .18],
  [0,-96,41,-198, 41,45,33, -.69],
  [1,-153,44,-223, 43,48,40, .62],
  [2,-51,60,-246, 14,19,15, -.48],
  [3,87,29,-330, 13,23,16, -.43],
  [0,32,47,-250, 39,51,38, 1.19],
  // Blocks broken off the footwall establish a smaller scale at its base.
  [1,-67,50,-170, 9,7,8,1.76],
  [0,-78,49,-161, 3.2,4.1,3.4,-.54],
  [1,-50,51,-180, 4.8,3.8,4,.29],
  [0,49,62,-213, 11,9.4,10,-1.4],
  [1,64,60,-203, 5.7,5.4,6,.69],
  // Talus fans extend down the apron in uneven clusters around the largest blocks.
  [1,-111,49,-150, 7,6,5,-1.15], [0,-104,48,-142, 2.6,2.1,2.4,.85],
  [1,-118,51,-150, 2.7,2,2.2,.10], [0,-85,47,-138, 4,3.1,3.4,1.78],
  [1,-68,46,-143, 1.9,1.4,1.7,-.39], [0,-39,48,-165, 4.9,3.7,4.2,2.23],
  [0,29,55,-187, 8.1,5.8,7.1,.84], [1,18,54,-186, 4.3,3.1,4.1,-1.21],
  [1,11,53,-174, 2.3,2,2.6,.15], [0,65,56,-174, 2.8,1.9,2.3,2.8],
  // East and west shoulders seen while moving under the opening.
  [1,207,31,-135, 52,65,59, 1.42],
  [3,298,20,48, 14,19,16,-1.69],
  [2,234,42,25, 18,24,17,-1.36],
  [0,210,31,126, 39,43,43,-2.45],
  [3,-296,22,-3, 14,21,15,1.31],
  [0,-208,35,-65, 44,53,49,-.92],
  [1,-224,29,45, 52,62,60,-1.84],
  // The far ridge rises behind gaps in the first shelf.
  [2,-98,56,-439, 38,46,29,.59],
  [3,108,70,-490, 17,43,25,-.19],
  [2,305,59,-458, 40,54,40,-.95],
  [0,89,73,-461, 62,87,65,2.64],
  [3,28,24,360, 19,20,23,2.83],
];

// Coarse height field of the actual scanned surfaces. Each vertex looks
// towards eight horizons once at load time. Only indirect light is occluded.
function measureSky(mesh) {
  const cell=3, size=512, origin=-size*cell/2;
  const heights=new Float32Array(size*size).fill(-1000);
  const {position,aLight,aNrm}=mesh.attributes, p=position.array, index=mesh.index.array;
  for (let i=0;i<index.length;i+=3) {
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const ax=(p[a]-origin)/cell, az=(p[a+2]-origin)/cell;
    const bx=(p[b]-p[a])/cell, bz=(p[b+2]-p[a+2])/cell;
    const cx=(p[c]-p[a])/cell, cz=(p[c+2]-p[a+2])/cell;
    const det=bx*cz-bz*cx;
    if(Math.abs(det)<1e-6) continue;
    const x0=Math.max(0,Math.ceil(ax+Math.min(0,bx,cx))), x1=Math.min(size-1,Math.floor(ax+Math.max(0,bx,cx)));
    const z0=Math.max(0,Math.ceil(az+Math.min(0,bz,cz))), z1=Math.min(size-1,Math.floor(az+Math.max(0,bz,cz)));
    for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++){
      const u=((x-ax)*cz-(z-az)*cx)/det, v=(bx*(z-az)-bz*(x-ax))/det;
      if(u<0 || v<0 || u+v>1) continue;
      const h=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]);
      const k=z*size+x; if(h>heights[k]) heights[k]=h;
    }
  }
  const rays=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
  const samples=[6,12,24,48,96];
  for(let i=0;i<position.count;i++){
    const nx=aNrm.getX(i), nz=aNrm.getZ(i), ny=aNrm.getY(i);
    const x=(p[i*3]+4*nx-origin)/cell, z=(p[i*3+2]+4*nz-origin)/cell, y=p[i*3+1]+4;
    let sum=0, weights=0;
    for(const [dx,dz] of rays){
      const weight=Math.max(0,.48+.52*ny+.85*(nx*dx+nz*dz));
      if(weight===0) continue;
      let slope=0;
      for(const d of samples){
        const ix=Math.round(x+dx*d/cell), iz=Math.round(z+dz*d/cell);
        if(ix<0||ix>=size||iz<0||iz>=size) break;
        slope=Math.max(slope,(heights[iz*size+ix]-y)/d);
      }
      sum+=weight/(1+slope*slope);weights+=weight;
    }
    const visibility=.18+.82*sum/Math.max(.001,weights);
    aLight.setXYZ(i,.82*visibility,.75*visibility,.63*visibility);
  }
}

export async function buildEscarpment() {
  const meshes = await Promise.all(scans.map(async id => {
    const response = await fetch(new URL('../world/models/'+id+'.bin',import.meta.url));
    if (!response.ok) throw new Error('Could not load rock scan '+id);
    return decodeModel(new Uint8Array(await response.arrayBuffer()));
  }));
  const positions=[], normals=[], uvs=[], materials=[], indices=[];
  for (const [slot,x,y,z,sx,sy,sz,yaw] of outcrops) {
    const scan=meshes[slot], start=positions.length/3, c=Math.cos(yaw), s=Math.sin(yaw);
    for (let j=0; j<scan.pos.length; j+=3) {
      const dx=sx*scan.pos[j], dz=sz*scan.pos[j+2];
      positions.push(x+c*dx+s*dz, y+sy*scan.pos[j+1], z-s*dx+c*dz);
      const nx=scan.nrm[j]/sx, ny=scan.nrm[j+1]/sy, nz=scan.nrm[j+2]/sz;
      const scale=127/(Math.hypot(nx,ny,nz)||1);
      normals.push(Math.round(scale*(c*nx+s*nz)),Math.round(scale*ny),Math.round(scale*(c*nz-s*nx)),0);
      const i=j/3;
      uvs.push(scan.uv[2*i], scan.uv[2*i+1]);
      materials.push(128+slot,127,127,127);
    }
    for (const index of scan.idx) indices.push(start+index);
  }
  // One continuous apron runs from the coping to the foot of the distant
  // range. Its rising grade buries the scans' cut bases when seen from above.
  const radii=[46.3,51,60,72,86,102,...Array.from({length:37},(_,i)=>110+8*i),425,474,563,675,815];
  const sectors=256, first=positions.length/3;
  const elevation=(x,z)=>{
    const r=Math.hypot(x,z), t=Math.max(0,Math.min(1,(r-46.3)/65));
    const shelf=Math.max(0,Math.min(56,(r-70)*.145));
    // Wind piles sand unevenly against the north footwall.
    const lee=(x+55)*.0045, toe=(z+197+.14*x)*.032;
    const bank=8*Math.exp(-lee*lee-toe*toe)*(0.4+noise3(x*.027,7,z*.018));
    return H.Y_TOP + shelf + t*(bank+9*noise3(x*.014,2.5,z*.014)-3);
  };
  for (const r of radii) {
    for (let j=0; j<=sectors; j++) {
      const a=2*Math.PI*j/sectors, x=r*Math.cos(a), z=r*Math.sin(a);
      const blend=Math.max(0,1-(r-46.3)/28);
      const rise=roofRise(x,H.Y_TOP,z)*blend;
      const y=elevation(x,z)+rise;
      positions.push(x+rise*SUN_DIR[0]/SUN_DIR[1],y,z+rise*SUN_DIR[2]/SUN_DIR[1]);
      const dx=(elevation(x+1,z)-elevation(x-1,z))/2;
      const dz=(elevation(x,z+1)-elevation(x,z-1))/2;
      const inv=127/Math.hypot(dx,1,dz);
      normals.push(Math.round(-dx*inv),Math.round(inv),Math.round(-dz*inv),0);
      uvs.push(x,z);
      materials.push(MAT.SAND,126,123,116);
    }
  }
  for (let row=0; row<radii.length-1; row++) {
    for (let j=0; j<sectors; j++) {
      const a=first+row*(sectors+1)+j, b=a+sectors+1;
      indices.push(a,a+1,b+1,a,b+1,b);
    }
  }
  const mesh=stoneMesh(positions,normals,uvs,materials,indices,[.82,.75,.63,1]);
  measureSky(mesh);
  return mesh;
}
