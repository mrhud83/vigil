import * as THREE from '../vendor/three.module.min.js';
import { HINGES } from './wing-motion.js';

// Independently animate the landing display. Boarding still opens the piloted flight scene.
export function attachLandingDisplay(scene, U, meta) {
  const movingBoxes=(meta.landingDisplay?.colliderIndices || []).map(i=>{
    const box=meta.colliders[i];return {box,low:box[4],high:box[5]};
  });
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
  const dustGeo=new THREE.InstancedBufferGeometry(), quad=new THREE.PlaneGeometry(1,1);
  dustGeo.setAttribute('position',quad.attributes.position);dustGeo.setAttribute('uv',quad.attributes.uv);dustGeo.setIndex(quad.index);
  const count=72, seeds=new Float32Array(count*4);
  let state=7411;for(let i=0;i<seeds.length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;seeds[i]=state/4294967296;}
  dustGeo.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));dustGeo.instanceCount=count;
  const dust=make(dustGeo,`precision highp float;
    in vec3 position;in vec2 uv;in vec4 seed;uniform mat4 viewMatrix,projectionMatrix;
    uniform float uTime;out vec2 vUV;out vec3 puff;
    ${HINGES}
    void main(){float age=fract(seed.x+uTime*(.105+.07*seed.y));
      float side=seed.z>.5?1.:-1.; vec2 axis=rotateHull(vec2(side,0));
      vec2 sideAxis=vec2(-axis.y,axis.x);
      vec2 xz=vec2(-3.2,1.4)+axis*(2.+(14.+9.*seed.w)*age)+sideAxis*((seed.y-.5)*(5.+12.*age))+vec2(3.,1.)*age*age;
      float y=deckHeight+.15+age*(.9+2.6*seed.w)+.37*sin(age*7.+seed.y*5.)*age;
      vec4 p=viewMatrix*vec4(xz.x,y,xz.y,1.);
      p.xy+=position.xy*vec2(3.+8.*age,1.1+2.2*age);
      gl_Position=projectionMatrix*p;vUV=uv;puff=vec3(seed.w,age,smoothstep(.08,.29,uHover.y));}`,
    `precision highp float;in vec2 vUV;in vec3 puff;uniform sampler2D uNoise;out vec4 color;
      void main(){vec2 p=vUV*2.-1.;float r=dot(p,p);if(r>=1.)discard;
        float n=texture(uNoise,vUV*.72+vec2(puff.x,puff.y*.17)).r;
        float a=smoothstep(.24,.69,n)*(1.-smoothstep(.13,1.,r))*smoothstep(0.,.18,puff.y)*(1.-smoothstep(.54,1.,puff.y))*puff.z*.20;
        color=vec4(mix(vec3(.49,.37,.23),vec3(1.65,1.28,.83),n),a);}`);
  dust.renderOrder=24;
  return {setPass(name){blur.visible=name==='main'&&U.uHover.value.w>.53;dust.visible=name==='main'&&U.uHover.value.y>.08;},
    update(time){const age=time%48;
      const smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
      const spin=smooth(1,8,age)*(1-smooth(37,46,age));
      const lift=(2.95+.16*Math.sin(time*1.45))*smooth(4.8,12,age)*(1-smooth(32,40,age));
      const amplitude=Math.min(spin*.34,(1.95+lift)/15);
      const v=U.uHover.value;v.x=(v.x+Math.min(.07,Math.max(0,time-(this.last??time)))*(2+spin*104))%(Math.PI*2);
      v.y=amplitude;v.z=lift;v.w=spin*1.12;this.last=time;
      for(const {box,low,high} of movingBoxes){box[4]=low+lift;box[5]=high+lift;}
    }};
}
