// Ordinary roofs: Tuscan embrici and coppi as true tiles. The layout comes from lattice.js, the look of every tile from a photographed one
// (forty coppi and eight pans cut from roof scans). Near: relief marching, self shadow. Far: relief fades into its measured mean.
import * as THREE from 'three';
import { latticeGLSL, KINDS, RIDGE, coppo, pan } from './lattice.js';
import { surfGLSL } from './surf.glsl.js';

export const roofColourGLSL = /* glsl */`
uniform sampler2DArray tKC, tKD;
const float KN=40.0;
// photograph of one tile: cell 0 blackest with lichen ... 39 clean; 40..47 pans. q.x -1..1, q.y 0 at the butt
void tilePhoto(float cell, vec2 q, vec4 g, float flip, out vec3 c, out vec2 n, out float r){
  vec2 cs=vec2(1.0/8.0,1.0/6.0), id=vec2(mod(cell,8.0),5.0-floor(cell/8.0)); q.x*=flip; g.xz*=flip;
  vec2 uv=vec2(0.5+0.5*q.x*0.95, clamp(q.y,0.0,1.0)*0.95+0.025); vec4 gg=vec4(g.x*0.475,g.y*0.95,g.z*0.475,g.w*0.95)*cs.xyxy;
  float m=max(length(gg.xy*vec2(2048.0,3072.0)),length(gg.zw*vec2(2048.0,3072.0))); float lim=m>48.0?48.0/m:1.0; gg*=lim;     // stay inside the cell at the small mips
  vec3 p=vec3((id+uv)*cs,0.0); c=textureGrad(tKC,p,gg.xy,gg.zw).rgb; vec4 d=textureGrad(tKD,p,gg.xy,gg.zw); n=(d.xy*2.0-1.0)*vec2(flip,1.0); r=d.z; }
struct RoofTone { vec3 tint; float age; float patchy; float fresh; float north; };
// town-scale and roof-scale variation: each roof has its own clay and age, with repaired patches of newer tile
RoofTone roofTone(uint seed, float age, vec2 uv, vec3 Nw){ RoofTone t; uint h=fHash(seed,401u,9u), g=fHash(seed,402u,11u);
  t.tint=mix(vec3(0.93,0.99,1.04),vec3(1.10,1.0,0.90),fByte(h,0))*mix(0.70,1.24,fByte(h,1)*0.6+fByte(g,1)*0.4); if(fByte(h,2)<0.18) t.tint*=vec3(0.98,1.06,1.10); 
  vec2 o=vec2(fByte(h,3),fByte(g,0))*61.0; vec4 m=mask(uv+o,17.0), m2=mask(uv*vec2(1.0,0.55)+o.yx,6.3);
  t.patchy=(m.r-0.5)*0.75+(m2.r-0.5)*0.55; t.north=sat(-Nw.z*1.6+0.35); t.age=sat(age+0.16*(t.north-0.5));
  t.fresh=fByte(g,2)<0.42?smoothstep(0.66,0.70,mask(floor(uv/vec2(0.3,0.355))*vec2(0.3,0.355)+o*1.7,11.0).r+0.05*fByte(g,3)):0.0; return t; }
float tileCell(RoofTone t, uint h, uint g){ float a=fByte(h,1)*0.62+fByte(g,3)*0.38; float x=a*1.28-0.14-t.patchy*0.62-(t.age-0.55)*0.42; 
  x=mix(x,0.66+0.34*a,t.fresh); return clamp(floor(sat(x)*KN),0.0,KN-1.0); }
vec3 tileTint(uint h, uint g){ float b=mix(0.84,1.18,fByte(g,2)); vec3 c=mix(vec3(1.05,0.99,0.93),vec3(0.95,1.01,1.07),fByte(h,3)); if(fByte(g,0)>0.86) c*=vec3(1.05,1.20,1.32); return c*b; }   // the pale, straw-coloured ones: yellow clay
`;
export const ROOF_VERT = /* glsl */`
#ifndef ROOF_PLAIN
in vec4 aRoof; in vec4 aEdge;
#endif
out vec3 vP; out vec3 vN; out vec2 vT; out vec4 vEdge; flat out vec4 vRoof; out vec4 vC;
void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vT=uv; vC=vec4(1.0);
#ifdef ROOF_PLAIN
  vEdge=vec4(60.0); vRoof=vec4(77.0,3.0,ROOF_PLAIN,ROOF_AGE);      // landmark roofs: uv in metres with v up the slope is enough
#ifdef USE_COLOR_ALPHA
  if(dot(color.rgb,vec3(1.0))>0.0) vC=vec4(color.rgb*2.0,color.a);
#endif
#else
  vEdge=aEdge; vRoof=aRoof;
#endif
  gl_Position=projectionMatrix*viewMatrix*w; }`;
export const ROOF_FRAG = /* glsl */`
#include <nib_pars>
in vec3 vP; in vec3 vN; in vec2 vT; in vec4 vEdge; flat in vec4 vRoof; in vec4 vC;
uniform sampler2D tRoofSun;
layout(location=0) out vec4 outColor;
${surfGLSL}
${latticeGLSL}
${roofColourGLSL}
const float RW=${RIDGE.w}, RR=${RIDGE.R}, RL=${RIDGE.L}, TOP=0.128;
// tiles over the ridge, the hips and the open gable edge
float edgeHeight(Lat l, vec2 p, vec4 e, inout Tile t, float z){
  float d=e.x, along=p.x; int k=1; if(e.y<d){ d=e.y; along=p.y*1.25+7.0; k=2; } if(e.z<d){ d=e.z; along=p.y*1.25+13.0; k=3; }
  if(d<RW){ float a=along/RL; int i=int(floor(a)); uint h=fHash(l.seed,uint(k*4000+i),777u); float s=fract(a), w=RW*(1.0-0.13*s)-0.012*fByte(h,1); float q=(d+0.01*(fByte(h,2)-0.5))/w;
    float y=0.035*(1.0-s)+RR*sqrt(max(0.0,1.0-q*q)); if(q<1.0&&y>z){ t.part=2.0; t.q=vec2(q,s); t.h=h; t.c=i; t.r=k; t.z=y; return y; } }
  else if(d<RW+0.05&&z<0.05){ t.z=mix(0.05,z,smoothstep(RW,RW+0.05,d)); return t.z; }                       // mortar bed
  return z; }
float H(Lat l, vec2 p, vec4 e, vec2 dp, inout Tile t){ float z=lHeight(l,p,t); return min(min(e.x,e.y),e.z)<RW+0.05?edgeHeight(l,p,e,t,z):z; }
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP); mat3 M=frameOf(N,vP,vT); vec4 g=vec4(dFdx(vT),dFdy(vT)); float fw=max(max(length(g.xy),length(g.zw)),1e-5), dist=distance(cameraPosition,vP);
  int kind=int(vRoof.z+0.5); uint seed=uint(vRoof.x+0.5)+uint(vRoof.y+0.5)*256u; float age=vRoof.w/255.0; vec4 e=vEdge;
  Surface s=nibSurface(vP,N,cameraPosition); s.Ng=N;
  vec3 v=vec3(dot(V,M[0]),dot(V,M[1]),max(dot(V,N),0.06)), L=vec3(dot(uKeyDir,M[0]),dot(uKeyDir,M[1]),dot(uKeyDir,N));
  if(kind<3){
    Lat l=latticeOf(kind,seed,age); Tile t; t.q=vec2(0.0); t.h=0u; t.c=0; t.r=0; vec2 p=vT; float rel=1.0-smoothstep(0.07,0.24,fw), z=0.0;
    vec4 ed=vec4(0.0); // how the edge distances change with p, from the derivatives of the interpolants
    mat2 J=mat2(g.x,g.y,g.z,g.w); float dj=J[0][0]*J[1][1]-J[1][0]*J[0][1]; vec2 ex=vec2(0.0),ey=vec2(0.0),ez=vec2(0.0);
    if(abs(dj)>1e-14&&min(min(e.x,e.y),e.z)<0.6){ mat2 I=inverse(J); ex=vec2(dFdx(e.x),dFdy(e.x))*I; ey=vec2(dFdx(e.y),dFdy(e.y))*I; ez=vec2(dFdx(e.z),dFdy(e.z))*I; }
    #define EDGE(q) vec4(e.x+dot(ex,(q)-vT),e.y+dot(ey,(q)-vT),e.z+dot(ez,(q)-vT),e.w)
#ifdef ROOF_MARCH
    if(rel>0.02&&dist<90.0){                                                       // the drawn plane is the top of the tiles; walk down the line of sight
      vec2 dir=-v.xy/v.z*TOP; float n=mix(float(ROOF_MARCH),6.0,sat(dist/90.0)), dt=1.0/n, a=0.0, za=TOP; bool hit=false;
      for(int i=0;i<ROOF_MARCH;i++){ a+=dt; if(a>1.0) break; vec2 q=vT+dir*a; z=H(l,q,EDGE(q),q-vT,t); if(z>=TOP*(1.0-a)){ hit=true; break; } }
      float lo=a-dt, hi=a; for(int i=0;i<5;i++){ float m=0.5*(lo+hi); vec2 q=vT+dir*m; z=H(l,q,EDGE(q),q-vT,t); if(z>=TOP*(1.0-m)) hi=m; else lo=m; } p=vT+dir*hi; }
#endif
    z=H(l,p,EDGE(p),p-vT,t); Tile hitT=t; float eps=clamp(fw*0.7,0.0025,0.05); Tile q1=t; q1.q=t.q; 
    float zx=H(l,p+vec2(eps,0.0),EDGE(p+vec2(eps,0.0)),p-vT,q1)-H(l,p-vec2(eps,0.0),EDGE(p-vec2(eps,0.0)),p-vT,q1), zy=H(l,p+vec2(0.0,eps),EDGE(p+vec2(0.0,eps)),p-vT,q1)-H(l,p-vec2(0.0,eps),EDGE(p-vec2(0.0,eps)),p-vT,q1);
    vec3 nr=normalize(vec3(-clamp(vec2(zx,zy)/(2.0*eps),-3.5,3.5),1.0)); t=hitT;
    uint gg=fHash(seed^0x5bd1u,uint(t.c),uint(t.r)); RoofTone tone=roofTone(seed,age,p,N);
    // colour of this very tile
    vec3 c; vec2 nd; float rr; float w=t.part<0.5?l.A.x*0.5:l.A.w; vec4 gq=vec4(g.x/w,g.y/l.A.y,g.z/w,g.w/l.A.y); float flip=fByte(t.h,2)<0.5?-1.0:1.0;
    float cell=t.part<0.5?40.0+floor(fByte(t.h,3)*7.99):tileCell(tone,t.h,gg); tilePhoto(cell,t.q,gq,flip,c,nd,rr); vec3 tt=tileTint(t.h,gg);
    // dirt and leaves in the pans, moss where it stays damp
    vec4 mm=mask(p+float(seed&255u)*0.37,2.3), mb=mask(p+float(seed>>8u)*0.53,9.0);
    float ao=1.0, moss=0.0;
    if(t.part<0.5){ float side=smoothstep(1.0,0.35,1.0)*0.0+smoothstep(0.30,0.72,abs(t.q.x)); ao=mix(0.62,0.26,side); c*=mix(0.86,0.55,mm.r); moss=smoothstep(0.62,0.80,mm.g*0.6+mb.r*0.5+tone.north*0.16-0.06)*0.8; }
    else { float side=abs(t.q.x); ao=mix(1.0,0.55,side*side*side); ao*=mix(0.62,1.0,smoothstep(0.0,0.09,1.0-t.q.y+0.01)); moss=smoothstep(0.80,0.92,mm.g*0.55+mb.r*0.45+tone.north*0.14)*smoothstep(0.2,0.7,side+0.2)*0.55; }
    // far: the mean of tiles smaller than a pixel, but clusters stay
    float ag=smoothstep(0.12,0.36,fw); if(ag>0.0){ float lv=clamp(log2(fw/0.16),0.0,5.0), l0=floor(lv); vec3 far=vec3(0.0); float cellF=0.0;
      for(int i=0;i<2;i++){ float sz=0.33*exp2(l0+float(i)); ivec2 q=ivec2(floor(p/sz+vec2(3.0,7.0)*float(i))); uint h=fHash(seed+uint(int(l0)+i)*977u,uint(q.x),uint(q.y)); float wt=i==0?1.0-(lv-l0):lv-l0;
        far+=wt*mix(vec3(1.0),mix(0.72,1.30,fByte(h,0))*mix(vec3(1.05,0.99,0.93),vec3(0.94,1.02,1.08),fByte(h,1)),0.75*exp2(-0.62*(l0+float(i)))+0.10); }
      float k=-tone.patchy*1.1-(tone.age-0.55)*0.75; vec3 mean=mix(vec3(0.226,0.137,0.091),k>0.0?vec3(0.345,0.190,0.115):vec3(0.115,0.083,0.058),sat(abs(k))); mean=mix(mean,vec3(0.345,0.185,0.112),tone.fresh); 
      c=mix(c,mean*far,ag); tt=mix(tt,vec3(1.0),ag); moss=mix(moss,smoothstep(0.55,0.85,mm.g*0.5+mb.r*0.45+tone.north*0.14)*0.30,ag); }
    c*=tt*tone.tint; vec3 mossC=mix(vec3(0.070,0.072,0.026),vec3(0.150,0.145,0.060),mm.b); c=mix(c,mossC,moss);
    // grey and ochre crusts of lichen, from a photograph
    float lm=smoothstep(0.56,0.80,mb.g*0.55+mm.r*0.40+tone.age*0.18-0.06)*(1.0-tone.fresh); if(lm>0.01){ Tex lt=surf(L_LICHEN,p*1.7+float(seed&63u),g*1.7); c=mix(c,lt.c*vec3(1.12,1.05,0.98),lm*0.55*smoothstep(0.35,0.62,mix(lt.h,0.6,ag))); }
    vec4 eh=EDGE(p); float butt=t.part>0.5?(1.0-smoothstep(0.0,0.035,t.q.y))*rel:0.0; c=mix(c,vec3(0.200,0.118,0.078)*(0.75+0.5*mm.b)*tone.tint,butt);      // the sawn edge of the clay
    float mortar=t.part<0.5&&min(min(eh.x,eh.y),eh.z)<RW+0.05?1.0:0.0; c=mix(c,vec3(0.33,0.30,0.245)*(0.7+0.5*mm.b),mortar*(1.0-ag));
    // light
    vec3 lt2=texture(tRoofSun,L.xy*0.5+0.5).rgb; float aoFar=lt2.g*0.62+0.30; float sv=lt2.r;
#ifdef ROOF_SHADOW
    if(rel>0.02&&dist<140.0&&L.z>0.01){ float vis=1.0, st=0.0; vec2 dl=L.xy/L.z; float need=TOP-z; for(int i=1;i<=ROOF_SHADOW;i++){ float f=(float(i)-0.35)/float(ROOF_SHADOW); f*=f; float up=need*f+0.002; vec2 q=p+dl*need*f; if(length(dl*need*f)>1.4) break; Tile tq=t; float hz=H(l,q,EDGE(q),q-vT,tq); vis=min(vis,1.0-smoothstep(0.0,0.006+0.03*f,hz-(z+up))); if(vis<0.02) break; } sv=mix(sv,vis,rel); }
#endif
    nr.xy+=nd*0.9*(1.0-ag); nr=normalize(mix(vec3(0.0,0.0,1.0),nr,rel)); s.N=normalize(M*nr); s.sunVis=sv; s.ao=mix(aoFar,ao,rel); s.albedo=c; s.rough=clamp(mix(0.86,rr*0.35+0.58,1.0-ag),0.5,1.0); s.spec=0.035;
    if(rel>0.5) s.Ng=N;
  } else {
    int id=kind==3?L_METAL:kind==4?L_PLASTER_C:L_PAVING_BRICK; vec2 o=vec2(float(seed&255u),float(seed>>8u))*0.31; vec4 m=mask(vT+o,7.0); Tex t=surf2(id,vT+o,g,m.r,1.1,0.83); s.albedo=t.c*(0.75+0.5*m.g); 
    if(kind==3){ s.albedo=t.c*vec3(0.95,1.0,1.06); s.metal=0.0; } s.N=normalize(M*normalize(vec3(t.n.xy,t.n.z))); s.rough=t.r; }
  s.albedo*=vC.rgb; s.ao*=vC.a; outColor=litSurface(s,cameraPosition);
}`;

// Mean share of direct sun that a tiled roof returns, against a flat one, by sun direction (r), and how much of the sky it sees (g). Measured on the lattice itself.
export function roofSunTable(n = 24) {
  const K = KINDS[0], G = 28, NX = G, NY = 20, W = K.P * 2, D = K.E * 2, z = new Float32Array(NX * NY);
  const hAt = (u, v) => {                                       // same shapes as lHeight, no accidents
    const c = Math.round(u / K.P), r = Math.floor(v / K.E), s = v - r * K.E, w = K.wb + (K.wh - K.wb) * s / K.L, q = (u - c * K.P) / w;
    return Math.abs(q) < 1 ? K.lap * (1 - 0.75 * s / K.E) + 0.005 + K.R * w / K.wb * Math.sqrt(1 - q * q) : 0.016 * (1 - 0.8 * s / K.E); };
  const at = (u, v) => hAt(((u % W) + W) % W, ((v % D) + D) % D), e = 0.003; const pts = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const u = (i + 0.5) / NX * W, v = (j + 0.5) / NY * D, h = at(u, v), nx = -(at(u + e, v) - at(u - e, v)) / (2 * e), ny = -(at(u, v + e) - at(u, v - e)) / (2 * e), l = Math.hypot(nx, ny, 1); pts.push([u, v, h, nx / l, ny / l, 1 / l, Math.abs((u - Math.round(u / K.P) * K.P)) < K.wb ? 1 : 0.72]); }
  const out = new Uint8Array(n * n * 4), sky = [0, 0];
  const vis = (p, x, y, zz) => { const top = 0.115; for (let k = 1; k <= 14; k++) { const t = (top - p[2]) * (k / 14) / zz; if (Math.hypot(x, y) * t > 1.2) break; if (at(p[0] + x * t, p[1] + y * t) > p[2] + zz * t + 0.003) return 0; } return 1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1; const r = Math.hypot(x, y); if (r > 0.995) { x *= 0.995 / r; y *= 0.995 / r; } const zz = Math.sqrt(Math.max(0.01, 1 - x * x - y * y)); let a = 0, w = 0;
    for (const p of pts) { const d = Math.max(0, p[3] * x + p[4] * y + p[5] * zz); w += p[6]; if (d > 0) a += p[6] * d * vis(p, x, y, zz); }
    const o = (j * n + i) * 4; out[o] = Math.min(255, 255 * a / w / zz); if (r < 0.98) { sky[0] += a / w; sky[1] += zz; } }
  const g = Math.round(255 * sky[0] / sky[1]); for (let i = 0; i < n * n; i++) { out[i * 4 + 1] = g; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
