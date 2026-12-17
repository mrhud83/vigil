// Lower oleo, pivot and shoe of the parked display. Coordinates use the
// same fuselage frame and deck displacement as the packed landing gear.
import * as THREE from '../vendor/three.module.min.js';
import { Builder } from '../world/kit.js';
import { rod, beam } from '../world/lib.js';
import { MAT } from '../world/defs.js';

function foot(builder, side, x, z, attachZ) {
  const knee=[side*(x+.22),1.66,attachZ+.55*(z-attachZ)];
  const pivot=[side*x,.255,z];
  const along=t=>pivot.map((v,i)=>v+(knee[i]-v)*t);
  builder.mat(MAT.MACH).tint(1.16);
  rod(builder,pivot,along(.94),.115,14,.14);
  builder.tint(.92);
  rod(builder,along(.32),along(.83),.147,10,.16);
  builder.tint(1.7);
  rod(builder,along(.26),along(.34),.15,14);
  // Both lugs start inside the shoe and meet the ends of the transverse pin.
  for(const sign of [-1,1]){
    const lug=side*x+sign*.125;
    beam(builder,[lug,.06,z+.07],[lug,.26,z],.072,.16);
  }
  builder.tint(1.45);
  rod(builder,[side*x-.183,.255,z],[side*x+.183,.255,z],.091,16);
  // Low, broad sand shoe with clipped corners and a rolled perimeter.
  builder.push().translate(side*x,.005,z).scale(.32,1,.62);
  builder.tint(.90).lathe([[0,0],[.90,0],[1,.032],[.96,.069],[.63,.106],[0,.106]],{segs:12});
  builder.pop();
}

export function landingGear(flyer) {
  const b=new Builder();
  b.translate(-3.2,0,1.4).rotY(-2.05).scale(1,.88,1);
  for(const side of [-1,1]){
    foot(b,side,2.3,2.7,.65);
    foot(b,side,2.1,-2.5,-.05);
  }
  const [mesh]=b.finalize(4), count=mesh.mat.length;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(mesh.pos,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(mesh.uv,2));
  const normals=new Int8Array(count*4),materials=new Uint8Array(count*4);
  const light=new Uint16Array(count*4),direction=new Int8Array(count*4);
  // Reuse baked irradiance from the original lower strut on each foot.
  const source=flyer.attributes, points=source.position.array;
  const samples=new Map();
  for(let i=0;i<count;i++){
    const j=3*i,k=4*i;
    const wx=mesh.pos[j]+3.2,wz=mesh.pos[j+2]-1.4;
    const c=Math.cos(-2.05),s=Math.sin(-2.05);
    const front=s*wx+c*wz>0,side=c*wx-s*wz>0?1:-1;
    const key=side*(front?2:1);
    if(!samples.has(key)){
      const x=side*(front?2.3:2.1),z=front?2.7:-2.5;
      const px=-3.2+c*x+s*z,pz=1.4-s*x+c*z;
      let nearest=0,dist=Infinity;
      for(let v=0;v<points.length;v+=3){
        const d=(points[v]-px)**2+(points[v+1]-.24)**2+(points[v+2]-pz)**2;
        if(d<dist){dist=d;nearest=v/3;}
      }
      samples.set(key,4*nearest);
    }
    const sample=samples.get(key);
    light.set(source.aLight.array.subarray(sample,sample+4),k);
    direction.set(source.aLdir.array.subarray(sample,sample+4),k);
    materials[k]=mesh.mat[i];materials.set(mesh.tint.subarray(j,j+3),k+1);
    for(let d=0;d<3;d++) normals[k+d]=Math.round(127*mesh.nrm[j+d]);
  }
  geo.setAttribute('aNrm',new THREE.BufferAttribute(normals,4,true));
  geo.setAttribute('aMT',new THREE.BufferAttribute(materials,4));
  geo.setAttribute('aLight',new THREE.Float16BufferAttribute(light,4));
  geo.setAttribute('aLdir',new THREE.BufferAttribute(direction,4,true));
  geo.setAttribute('aLM',new THREE.BufferAttribute(new Float32Array(count*2).fill(-1),2));
  geo.setAttribute('aRig',new THREE.BufferAttribute(new Float32Array(count).fill(1),1));
  geo.setIndex(new THREE.BufferAttribute(mesh.idx,1));
  geo.userData={materialGroup:'opaque',ranges:[{zone:0,start:0,count:mesh.idx.length}]};
  return geo;
}
