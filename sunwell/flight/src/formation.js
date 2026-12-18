import { glazing } from './glazing.js?v=15';
import * as T from '../vendor/three.module.min.js';
import {Builder} from '../world/kit.js';
import {airframe,socket,visibility} from '../world/airframe.js?v=14';
import {rod} from '../world/lib.js';

export const vs=`
precision highp float;
in vec3 position,normal,tint;
in vec2 uv;
in float kind;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 P,N,C,local;
out vec2 st;
flat out float id;
void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  local=position; C=tint; st=uv; id=kind;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;

export const fs=`
precision highp float;
in vec3 P,N,C,local;
in vec2 st;
flat in float id;
uniform vec3 cameraPosition,lightDir;
uniform highp sampler2D sandMap;
uniform float travel;
${glazing}
vec2 reflectedSand(vec2 pos,float lod){
  return textureLod(sandMap,(vec2(600.-pos.x,pos.y-travel)+1.5)/vec2(1200.,960.),lod).rg;
}
out vec4 color;
float hash(vec2 p){
 vec3 x=fract(p.xyx*vec3(.1031,.11369,.13787));
 x+=dot(x,x.yzx+19.19);
 return fract((x.x+x.y)*x.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 V=normalize(cameraPosition-P), L=normalize(lightDir), n=normalize(N);
 float dist=length(cameraPosition-P), alpha=1.;
 vec3 c, haze=vec3(.82,.68,.49);
 if(id>19.5){
   vec2 q=local.xz;
   float l=max(dot(n,L),0.);
   float sun=smoothstep(.01,.17,l)*C.x;
   float band=sin(2.4*q.x+sin(.22*q.y)*3.+sin(.18*q.x+.12*q.y)*3.);
   band*=1.-smoothstep(.8,2.8,fwidth(q.x)*2.4);
   float ripples=band*(1.-smoothstep(42.,135.,dist));
   c=mix(vec3(.085,.047,.021),vec3(1.44,.696,.383)*(.11+.98*l),sun);
   c*=.97+.065*ripples+.075*C.y;
   c=mix(c,haze,1.-exp(-.00175*max(0.,dist-64.)));
 }else{
   float ndv=clamp(dot(n,V),0.,1.);
   vec3 R=reflect(-V,n);
   float sun=max(0.,dot(n,L)), h=max(0.,dot(R,L));
   float rim=pow(1.-ndv,4.);
   vec2 p=local.xy+local.z*vec2(.62,.29);
   float patina=noise(p*2.1)*.48+noise(p*9.3)*.32+noise(p*44.)*.20;
   if(id<.5){
     if(dot(n,V)<0.)n=-n;
     vec4 wear=weatherPane(local,st.x,n);
     R=reflect(-V,n);
     h=max(dot(R,L),0.);
     float fresnel=.52+.48*pow(max(0.,1.-abs(dot(n,V))),3.2);
     float slope=max(.085,-R.y);
     float travelRay=(P.y+33.)/slope;
     vec2 terrain=reflectedSand(P.xz+R.xz*travelRay,1.);
     travelRay=mix(travelRay,(P.y+44.-terrain.r*40.)/slope,.57);
     float lod=clamp(log2(1.+travelRay*(.005+.014*wear.y+dist*.00023)),0.,5.);
     // Filter the rapidly compressed reflection near the horizon.
     lod+=1.15*(1.-smoothstep(.08,.37,slope));
     float shade=reflectedSand(P.xz+R.xz*travelRay,lod).g;
     vec3 sand=mix(vec3(.038,.028,.026),vec3(1.26,.75,.40),smoothstep(.045,.83,shade));
     sand=mix(sand,haze,smoothstep(80.,410.,travelRay)*.58);
     vec3 sky=mix(vec3(1.78,1.32,.83),vec3(.23,.39,.57),sqrt(max(0.,R.y)));
     vec3 refl=mix(sand,sky,smoothstep(-.09,.035,R.y));
     refl+=vec3(.65,.50,.31)*exp(-abs(R.y+.028)*29.);
     float shine=pow(h,22.);
     c=refl*fresnel*(.84+.27*wear.w)+vec3(.009,.007,.006);
     c+=vec3(1.,.83,.55)*(1.34*shine+13.*pow(h,410./(1.+wear.y*3.)));
     c+=vec3(.56,.34,.16)*(.19*wear.y+wear.z*(.49+3.*shine));
     c=mix(c,vec3(.006,.005,.004),wear.x);
     alpha=1.-.036*(1.-fresnel)*(1.-wear.x)*exp(-wear.y*2.);
   }else if(id>14.5){
     c=vec3(.044,.034,.025);
     alpha=(.16+.24*exp(-38.*pow(abs(st.y-.51),2.)))*pow(max(0.,1.-st.x),.87)*smoothstep(0.,.09,st.y)*smoothstep(0.,.09,1.-st.y);
   }else{
     float alloy=1.-step(7.5,id);
     vec3 base=mix(vec3(.078,.064,.053),vec3(.275,.22,.176),alloy)*C;
     if(id>9.5) base*=.28;
     if(id>7.5 && id<9.5) base*=.68;
     if(C.r>1.8 && alloy>.5) base=vec3(.82,.77,.62);
     float ao=mix(.61,1.,smoothstep(.7,3.5,local.y));
     if(id<9.5 && abs(local.x)>1.1){
       vec2 socket=vec2(local.y-2.12,min(abs(local.z-.07),abs(local.z+1.37)));
       ao*=1.-.48*exp(-dot(socket,socket)*2.6);
     }
     float contact=st.y<-.99?st.x:1.;
     float steel=step(1.74,C.r)*(1.-alloy);
     float gasket=step(8.5,id);
     float scuff=smoothstep(.62,.83,patina);
     float fade=1.-smoothstep(14.,40.,dist);
     float brush=noise(p*vec2(6.,118.))-.5;
     float pits=smoothstep(.72,.91,noise(p*66.))*fade;
     float wear=clamp(.55*scuff+.14*brush*fade+.12*pits,0.,1.);
     base=mix(base,vec3(.44,.41,.34),steel);
     base*=.62+.48*patina+.2*wear-.15*pits;
     base=mix(base,vec3(.022,.016,.012),gasket*.64);
     vec3 fill=mix(vec3(.74,.43,.23),vec3(.46,.61,.81),n.y*.5+.5);
     float rough=mix(.38+.24*patina-.16*wear,.19+.07*patina,steel);
     rough=mix(rough,.88,gasket);
     vec3 env=mix(vec3(.13,.068,.033),vec3(.54,.65,.78),smoothstep(-.1,.22,R.y));
     env+=vec3(.84,.64,.39)*exp(-abs(R.y)*10.);
     vec3 F0=mix(vec3(.046),base,.36+.51*steel);
     vec3 fresnel=F0+(.55-F0)*rim*(.32+.68*alloy);
     vec3 sunRGB=vec3(2.23,1.64,1.03);
     float facing=max(0.,dot(n,normalize(L+V)));
     float a2=pow(rough,4.);
     float den=1.+facing*facing*(a2-1.);
     float spec=a2/(12.566*den*den+.0002);
     c=base*(1.-.78*steel)*(fill*ao*contact+sunRGB*sun*mix(.36,1.,contact));
     c+=fresnel*(env*contact*(1.-rough)*.81+sunRGB*sun*min(8.,spec))*(1.-.87*gasket);
   }
   c=mix(c,haze,1.-exp(-.0023*max(0.,dist-20.)));
 }
 vec3 film=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 color=vec4(pow(max(film,vec3(.0)),vec3(.4545))+(hash(gl_FragCoord.xy)-.5)*.009,alpha);
}`;

function geo(p,n,t,uv,k,idx){
 const g=new T.BufferGeometry();
 for(const [name,a,size] of [['position',p,3],['normal',n,3],['tint',t,3],['uv',uv,2],['kind',k,1]])
   g.setAttribute(name,new T.Float32BufferAttribute(a,size));
 g.setIndex(Array.from(idx)); return g;
}
function part(m){
 return geo(m.pos,m.nrm,Float32Array.from(m.tint,x=>x/127.5),m.uv,m.mat,m.idx);
}

// Periodic along the flight axis. Windward slopes build slowly, then break
// into short, steep slip faces. Accumulate occlusion from the sunward edge.
export function dunes(){
 const p=[],n=[],t=[],uv=[],k=[],ix=[],nx=400,nz=320;
 for(let j=0;j<=nz;j++){
   const z=j*3, a=j*2*Math.PI/nz;
   let horizon=-999;
   for(let i=0;i<=nx;i++){
     const x=600-i*3;
     const phase=.062*x+2.28*Math.sin(5*a+.012*x)+.65*Math.sin(11*a-.029*x)+.27*Math.sin(23*a+.027*x);
     const crest=Math.sqrt(.501+.5*Math.cos(phase+.56*Math.sin(phase+.73)));
     const h=17*crest+6*Math.sin(3*a-.016*x)+3*Math.cos(8*a+.035*x)+1.7*Math.sin(phase*3+Math.sin(13*a));
     horizon=Math.max(h,horizon-1.47);
     p.push(x,h-44,z);t.push(Math.exp((h-horizon)*.68),Math.sin(phase*2.4),0);k.push(20);uv.push(0,0);
     const v=i+j*(nx+1);
     if(i&&j)ix.push(v-nx-2,v-nx-1,v,v-nx-2,v,v-1);
   }
 }
 const g=geo(p,new Float32Array(p.length),t,uv,k,ix);
 g.computeVertexNormals();
 const normals=g.attributes.normal;
 for(let i=0;i<=nx;i++){
   const end=i+nz*(nx+1),v=new T.Vector3().fromBufferAttribute(normals,i).add(new T.Vector3().fromBufferAttribute(normals,end)).normalize();
   normals.setXYZ(i,v.x,v.y,v.z);normals.setXYZ(end,v.x,v.y,v.z);
 }
 // Reuse height and lighting from the terrain, with mipmaps for distant reflections.
 const map=new Uint8Array(nx*nz*2);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const v=j*(nx+1)+i,k=2*(j*nx+i);
   const l=(normals.getX(v)+.49*normals.getY(v)+.12*normals.getZ(v))/1.12;
   map[k]=255*T.MathUtils.clamp((p[3*v+1]+44)/40,0,1);
   map[k+1]=255*T.MathUtils.clamp(l*t[3*v],0,1);
 }
 const tex=new T.DataTexture(map,nx,nz,T.RGFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;g.userData.sandMap=tex;
 return g;
}
export function parts(){
 const b=new Builder();b.lm(0);airframe(b); const m=b.finalize(.68);
 const ao=visibility(m[0]);
 // Flight uses object-space texture coordinates, leaving UVs for ambient visibility.
 for(let i=0;i<ao.length;i++)m[0].uv.set([ao[i],-1],2*i);
 const hinge=new Builder();
 hinge.mat(8).tint(.65);rod(hinge,[0,0,0],[2.24,0,0],.156,16,.083);
 for(let i=0;i<17;i++)rod(hinge,[.61+i*.076,0,0],[.653+i*.076,0,0],.16-i*.002,14);
 hinge.tint(1.37);rod(hinge,[.41,-.16,.06],[2.11,-.08,.08],.023,8);
 hinge.tint(.67);hinge.boxC(2.17,0,0,.87,.14,.36);
 hinge.mat(7).tint(.42);hinge.boxC(2.87,0,0,.92,.075,.48);
 const p=[],n=[],t=[],uv=[],k=[],ix=[];
 for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
   const u=i/12,v=j/12,r=2.52+11.7*u;
   p.push(r,(v-.5)*(.24+2.5*u),(.5-v)*.50);n.push(0,1,0);t.push(1,1,1);uv.push(u,v);k.push(15);
   const a=i+j*13;if(i&&j)ix.push(a-14,a-1,a,a-14,a,a-13);
 }
 return [part(m[0]),part(m[3]),part(hinge.finalize(4)[0]),geo(p,n,t,uv,k,ix)];
}
export function fleet(shapes,solid,glass,blur){
 const group=new T.Group(), roots=[];
 const add=(parent,index,mat)=>{const mesh=new T.Mesh(shapes[index],mat);parent.add(mesh);return mesh;};
 add(group,0,solid);add(group,1,glass).renderOrder=1;
 for(const s of [-1,1]) for(let i=0;i<4;i++){
   const root=new T.Group();root.position.set(...socket(s,i));root.scale.x=s;
   root.rotation.order='YXZ';root.rotation.y=s*(i*.16-.045);
   add(root,2,solid);add(root,3,blur).renderOrder=2;group.add(root);roots.push(root);
 }
 group.userData.roots=roots;
 return group;
}
export function pose(ship,time,wingman){
 const t=time+wingman*2.16;
 ship.position.set(wingman*49,-2.35-wingman*11.1+.21*Math.sin(t*1.21),-wingman*17);
 ship.rotation.set(.119+.017*Math.sin(t*.93),.05*Math.sin(.43*t),-.052+.045*Math.sin(t*.68));
 ship.userData.roots.forEach((r,i)=>{r.rotation.z=(i<4?-1:1)*(.107*Math.sin(97*t+(i%4)*2.35)+(i%2===0?.066:-.046));});
}
export function aim(camera,az,el,d){
 const center=new T.Vector3(2.6,0,.2);
 camera.position.set(Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d,Math.cos(az)*Math.cos(el)*d).add(center);
 camera.lookAt(center);camera.updateMatrixWorld();
}
export function start(){
 const canvas=document.querySelector('#world'),scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.15,900);
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 const uniforms={lightDir:{value:new T.Vector3(1,.49,.12)}};
 const solid=new T.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,glslVersion:T.GLSL3,uniforms});
 const glass=solid.clone();glass.transparent=true;glass.depthWrite=false;glass.side=T.FrontSide;
 const blur=glass.clone();blur.side=T.DoubleSide;blur.forceSinglePass=true;
 const models=parts(),ships=[0,1].map(()=>fleet(models,solid,glass,blur));scene.add(...ships);
 const tile=dunes(), ground=[-1,0,1].map(()=>new T.Mesh(tile,solid));scene.add(...ground);
 glass.uniforms.sandMap={value:tile.userData.sandMap};
 glass.uniforms.travel={value:0};
 scene.background=new T.Color(0xe3ddcd);
 let az=-.85,el=.174,d=26,target=d,drag=null,elapsed=0,last=0,paused=false;
 const resize=()=>{
   const w=innerWidth,h=innerHeight;
   r.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3600000/(w*h))));
   r.setSize(w,h,false);camera.aspect=w/h;camera.fov=2*Math.atan(Math.tan(25*Math.PI/360)*Math.max(1,1.78/camera.aspect))*180/Math.PI;camera.updateProjectionMatrix();
 };
 resize();addEventListener('resize',resize);
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
 canvas.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.005;el=T.MathUtils.clamp(el+(e.clientY-drag[1])*.005,-.4,1.36);drag=[e.clientX,e.clientY];};
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;};
 canvas.onwheel=e=>{e.preventDefault();target=T.MathUtils.clamp(target*Math.exp(e.deltaY*.001),9,45);};
 addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)paused=!paused;}if(e.code==='Escape')location.href='./?inspect&v=15';});
 const frame=now=>{
   const dt=Math.min(.05,(now-last)*.001);last=now;if(!paused)elapsed+=dt;
   d+=(target-d)*(1-Math.exp(-dt*9));aim(camera,az,el,d);
   ships.forEach((ship,i)=>pose(ship,elapsed,i));
   glass.uniforms.travel.value=(elapsed*34)%960;
   ground.forEach((g,i)=>g.position.z=(i-2)*960+(elapsed*34)%960);
   r.render(scene,camera);requestAnimationFrame(frame);
 };
 frame(0);window.__swStarted=true;document.getElementById('loader').classList.add('gone');
}
