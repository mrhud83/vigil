import * as THREE from '../vendor/three.module.min.js';
import { HINGES } from './wing-motion.js';

// Independently animate the landing display. Boarding still opens the piloted flight scene.
export function attachLandingDisplay(scene, U) {
  const positions=[], indices=[];
  for(let wing=0;wing<4;wing++){
    const base=positions.length/3;
    for(let j=0;j<=24;j++) for(let k=0;k<2;k++) positions.push(k,j/24,wing);
    for(let j=0;j<24;j++){const a=base+2*j;indices.push(a,a+1,a+3,a,a+3,a+2);}
  }
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));surface.setIndex(indices);
  const shared={uHover:U.uHover,uTime:U.uTime,uNoise:U.uNoise};
  const make=(geometry,vs,fs)=>{
    const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,uniforms:shared,
      vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=22;scene.add(mesh);return mesh;
  };
  const blur=make(surface,`precision highp float;
    uniform mat4 projectionMatrix,viewMatrix;in vec3 position;out vec2 vUV;
    ${HINGES}
    void main(){int i=int(position.z);vUV=position.xy;
      float a=stroke(i,uHover.x+(position.y-.5)*uHover.w);
      float t=mix(1.85,i%2==0?14.8:14.25,position.x);
      vec2 d=bladeDir(i);vec3 h=hinge(i);h.y+=deckHeight+uHover.z;
      vec3 p=h+rotateBlade(vec3(d.x*t,-.023*t,d.y*t),d,a);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,`precision highp float;in vec2 vUV;out vec4 color;
    void main(){float t=vUV.y;
      float alpha=(.08+.39*exp(-16.*(t-.51)*(t-.51)))*(1.-.42*vUV.x)*(1.-smoothstep(.82,1.,vUV.x))*smoothstep(0.,.16,t)*(1.-smoothstep(.84,1.,t));
      color=vec4(.19,.156,.112,alpha);}`);
  return {setPass(name){blur.visible=name==='main'&&U.uHover.value.w>.53;},
    update(time){const age=time%48;
      const smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
      const spin=smooth(1,8,age)*(1-smooth(37,46,age));
      // Limit the downward stroke to the clearance under a parked wing tip.
      const amplitude=spin*.129;
      const v=U.uHover.value;v.x=(v.x+Math.min(.07,Math.max(0,time-(this.last??time)))*(2+spin*104))%(Math.PI*2);
      v.y=amplitude;v.z=0;v.w=spin*1.12;
      const dt=Math.max(0,time-(this.last??time));
      const target=spin*spin, current=U.uDustLoad.value;
      U.uDustLoad.value=current+(target-current)*(1-Math.exp(-dt/(target>current?1.7:3.8)));
      this.last=time;

    }};
}
