// Terrain, streets, squares and fields. World-space mapping. A class map says what grows or lies where; far scans carry the picture from the air,
// near scans under the feet; borders are broken up by the height of the photographs, so no straight texel edges show.
import * as THREE from 'three';
import { surfGLSL } from './surf.glsl.js';
export const CLASSES = ['grass', 'earth', 'paving_flag', 'sampietrini', 'paving_brick', 'gravel', 'field_ploughed', 'field_green', 'vineyard', 'olive_ground', 'sand', 'rock', 'river_bank', 'litter', 'stubble', 'garden'];
export const GROUND_VERT = /* glsl */`
out vec3 vP; out vec3 vN;
void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const GROUND_FRAG = /* glsl */`
#include <nib_pars>
in vec3 vP; in vec3 vN; layout(location=0) out vec4 outColor;
uniform sampler2D uClass; uniform vec4 uClassBox; uniform float uClassOn; uniform float uClassDefault;
${surfGLSL}
struct G { vec3 c; vec3 n; float r; float h; };
G pack(Tex t, vec3 c){ G o; o.c=c; o.n=t.n; o.r=t.r; o.h=t.h; return o; }
// strips of land: long narrow plots, each with its own crop, turned by the lie of the land
struct Plot { uint id; vec2 q; float edge; float ang; };
Plot plotAt(vec2 p, vec2 size){ vec2 big=floor(p/420.0+vec2(vn(p/900.0,3u),vn(p/900.0,4u))*0.0); uint hb=fHash(uint(int(big.x)),uint(int(big.y)),301u); Plot o; o.ang=(fByte(hb,0)-0.5)*1.2; vec2 q=rot2(p,o.ang); float row=floor(q.y/size.y); uint hr=fHash(uint(int(row)),hb,302u); float x=q.x+fByte(hr,0)*size.x, col=floor(x/size.x);
  o.id=fHash(uint(int(col)),uint(int(row)),hb); o.q=q; vec2 f=vec2(fract(x/size.x)*size.x,fract(q.y/size.y)*size.y); vec2 e=min(f,size-f), b=min(fract(p/420.0),1.0-fract(p/420.0))*420.0; o.edge=min(min(e.x,e.y),min(b.x,b.y)); return o; }
G ground(int cls, vec2 p, vec4 g, float fw, float dist, vec4 m1, vec4 m2, vec3 N){
  float far=smoothstep(12.0,70.0,dist); Tex a,b; vec3 c;
  if(cls==0||cls==14||cls==15||cls==9||cls==7){                                      // living and dry grass, young wheat, ground under olives
    a=surf2(L_GRASS_FAR,p,g,m1.r,2.1,0.71); b=surf2(L_GRASS_NEAR,p,g,m2.r,1.2,0.83); Tex d=surf2(L_GRASS_DRY,p,g,m2.g,2.4,0.87); float dry=cls==14?0.85:cls==0?0.10+0.42*smoothstep(0.45,0.72,m1.g*0.6+m2.r*0.4)+0.18*sat(-N.z*1.5):cls==9?0.38+0.3*m1.r:cls==15?0.12:0.03;
    vec3 near=mix(b.c,d.c,smoothstep(0.35,0.65,dry+(d.h-0.5)*0.4)), aer=mix(a.c*vec3(0.95,1.0,1.0),LAY[L_GRASS_DRY].rgb*pat(L_GRASS_FAR,a,0.9)*0.86,dry); c=mix(near,aer,far); a=mixT(b,a,far); a.r=0.92;
    c*=mix(vec3(0.80,0.90,0.78),vec3(1.16,1.08,1.05),m1.r);
    if(cls==7){ float row=abs(fract(p.x/0.24)-0.5)*2.0; c=mix(vec3(0.058,0.090,0.032),vec3(0.092,0.128,0.046),m1.r)*pat(L_GRASS_FAR,a,0.5); c=mix(c,vec3(0.17,0.125,0.08),(1.0-smoothstep(0.05,0.14,fw))*0.35*row); }
    if(cls==15){ vec2 bed=vec2(fract(p.x/1.7),fract(p.y/9.0)); uint h=fHash(uint(int(floor(p.x/1.7))),uint(int(floor(p.y/9.0))),88u); float path=max(smoothstep(0.40,0.47,abs(bed.x-0.5)),smoothstep(0.46,0.49,abs(bed.y-0.5))); Tex s2=surf(L_SOIL,p,g); vec3 crop=mix(vec3(0.075,0.12,0.04),vec3(0.13,0.155,0.075),fByte(h,0))*pat(L_GRASS_NEAR,b,0.8); float cover=mix(0.25,0.9,fByte(h,1)); vec3 bedc=mix(s2.c,crop,smoothstep(0.35,0.65,cover+(b.h-0.5)*0.7)); c=mix(bedc,LAY[L_ROAD].rgb*0.8,path*(1.0-smoothstep(0.3,1.2,fw))+0.18*smoothstep(0.3,1.2,fw)); }
    if(cls==9){ Tex e=surf(L_EARTH_FAR,p,g); c=mix(c,e.c*0.9,0.35*smoothstep(0.4,0.7,m2.r)); }
    return pack(a,c); }
  if(cls==6||cls==8){ a=surf2(L_SOIL,p,g,m2.r,1.7,0.8); b=surf2(L_EARTH_FAR,p,g,m1.r,2.0,0.77); c=mix(a.c,LAY[L_SOIL].rgb*1.25*pat(L_EARTH_FAR,b,0.8),far); c*=mix(0.82,1.2,m1.r); float per=cls==6?0.75:2.6, x=p.x/per, f=abs(fract(x)-0.5)*2.0, k=1.0-smoothstep(per*0.18,per*0.5,fw); 
    if(cls==6){ a.n=normalize(a.n+vec3(cos(6.2832*x)*0.55*k,0.0,0.0)); c*=1.0+0.18*(f-0.5)*k; } else { float grass=smoothstep(0.45,0.75,f+(m2.g-0.5)*0.5); Tex d=surf(L_GRASS_NEAR,p,g); c=mix(c,d.c*1.05,mix(0.42,grass,k)*0.8); } a.r=0.93; return pack(a,c); }
  if(cls==1){ a=surf2(L_ROAD,p,g,m2.r,1.9,0.79); b=surf2(L_EARTH_FAR,p,g,m1.r,2.0,0.77); c=mix(a.c*vec3(0.92,0.88,0.84),LAY[L_ROAD].rgb*0.88*pat(L_EARTH_FAR,b,0.85),far*0.8); c*=mix(0.80,1.14,m1.g); a.r=0.92; return pack(a,c); }
  if(cls==2||cls==3){ int id=cls==2?L_PAVING_FLAG:L_COBBLE; a=surf2(id,p,g,m1.r,1.5708,1.0); c=a.c*(cls==3?vec3(0.62,0.66,0.72):vec3(1.0)); float dirt=smoothstep(0.42,0.75,m1.g*0.55+m2.r*0.45+(0.5-a.h)*0.3); c=mix(c,vec3(0.205,0.162,0.108)*(0.75+0.5*a.h),dirt*0.55); c*=mix(0.84,1.14,m2.g); a.r=a.r*0.35+0.55; return pack(a,c); }
  if(cls==4){ a=surf2(L_PAVING_BRICK,p,g,m1.r,1.5708,1.0); c=a.c; float dirt=smoothstep(0.42,0.75,m1.g*0.55+m2.r*0.45); c=mix(c,vec3(0.205,0.162,0.108),dirt*0.4)*mix(0.85,1.14,m2.r); a.r=a.r*0.3+0.62; return pack(a,c); }
  if(cls==11){ a=surf2(L_STONE_HEWN,p*0.35,g*0.35,m1.r,1.9,0.7); Tex d=surf(L_LICHEN,p*0.8,g*0.8); c=mix(vec3(0.25,0.235,0.20)*pat(L_STONE_HEWN,a,1.0),d.c,0.35*m2.r); return pack(a,c); }
  if(cls==12||cls==10){ a=surf2(L_RIVER_BANK,p,g,m2.r,1.9,0.8); b=surf(L_ROAD,p,g); c=mix(a.c,b.c*vec3(0.95,0.92,0.85),0.75*smoothstep(0.3,0.8,m1.r*0.5+m2.r*0.5)); return pack(a,c*mix(0.85,1.1,m1.g)); }
  if(cls==13){ a=surf2(L_LITTER,p,g,m2.r,2.0,0.83); b=surf(L_GRASS_FAR,p,g); c=mix(a.c,b.c*0.75,0.30+0.4*far*m1.r); a.r=0.93; return pack(a,c); }
  a=surf2(L_ROAD,p,g,m2.r,2.1,0.83); return pack(a,a.c); }
void main(){
  vec3 N=normalize(vN); vec2 p=vP.xz; vec4 g=vec4(dFdx(p),dFdy(p)); float fw=max(max(length(g.xy),length(g.zw)),1e-5), dist=distance(cameraPosition,vP);
  // masks that never repeat: sums of hash noise across the whole plain
  vec4 m1=vec4(fbm2(p/47.0,11u),fbm2(rot2(p,0.9)/31.0,12u),0.0,0.0), m2=vec4(fbm2(rot2(p,0.4)/9.0,13u),fbm2(p/6.1,14u),0.0,0.0); m1=clamp((m1-0.5)*1.7+0.5,0.0,1.0); m2=clamp((m2-0.5)*1.7+0.5,0.0,1.0);
  int c0=int(uClassDefault+0.5), c1=c0; float w=0.0; 
  if(uClassOn>0.5){ vec2 sz=vec2(textureSize(uClass,0)), t=(p-uClassBox.xy)/uClassBox.zw*sz, jit=(vec2(m2.x,m2.y)-0.5)*1.1, q=t+jit-0.5, f=fract(q), i=floor(q);        // nearest two classes around the jittered point
    if(all(greaterThanEqual(t,vec2(0.0)))&&all(lessThan(t,sz))){ ivec2 a=ivec2(i), mx=ivec2(sz)-1; vec4 cl=floor(vec4(texelFetch(uClass,clamp(a,ivec2(0),mx),0).r,texelFetch(uClass,clamp(a+ivec2(1,0),ivec2(0),mx),0).r,texelFetch(uClass,clamp(a+ivec2(0,1),ivec2(0),mx),0).r,texelFetch(uClass,clamp(a+1,ivec2(0),mx),0).r)*255.0+0.5);
      vec4 ww=vec4((1.0-f.x)*(1.0-f.y),f.x*(1.0-f.y),(1.0-f.x)*f.y,f.x*f.y); float best=-1.0; for(int k=0;k<4;k++){ float s=0.0; for(int j=0;j<4;j++) if(abs(cl[j]-cl[k])<0.5) s+=ww[j]; if(s>best){ best=s; c0=int(cl[k]); } } c1=c0; float sec=0.0; for(int k=0;k<4;k++) if(int(cl[k])!=c0&&ww[k]>sec){ sec=ww[k]; c1=int(cl[k]); } w=c1!=c0?1.0-best:0.0; } }
  G a=ground(c0,p,g,fw,dist,m1,m2,N); if(c1!=c0&&w>0.02){ G b=ground(c1,p,g,fw,dist,m1,m2,N); float k=smoothstep(0.42,0.58,w+(b.h-a.h)*0.25); a.c=mix(a.c,b.c,k); a.n=normalize(mix(a.n,b.n,k)); a.r=mix(a.r,b.r,k); }
  float slope=1.0-N.y; if(slope>0.12&&c0!=2&&c0!=3&&c0!=4){ Tex r=surf2(L_STONE_HEWN,vec2(p.x+p.y*0.3,vP.y),vec4(dFdx(vec2(p.x+p.y*0.3,vP.y)),dFdy(vec2(p.x+p.y*0.3,vP.y))),m2.r,1.3,0.7); float k=smoothstep(0.22,0.42,slope+(m2.r-0.5)*0.16); a.c=mix(a.c,vec3(0.26,0.225,0.165)*pat(L_STONE_HEWN,r,0.9),k); a.n=normalize(mix(a.n,r.n,k)); }
  Surface s=nibSurface(vP,N,cameraPosition); vec3 T=normalize(vec3(1.0,0.0,0.0)-N*N.x), B=cross(N,T); s.N=normalize(T*a.n.x-B*a.n.y*-1.0+N*a.n.z); s.albedo=max(a.c,vec3(0.004)); s.rough=clamp(a.r,0.3,1.0); s.spec=0.03; s.ao=mix(1.0,0.65+0.35*a.h,1.0-smoothstep(0.03,0.15,fw));
  outColor=litSurface(s,cameraPosition);
}`;
export function groundUniforms() { const t = new THREE.DataTexture(new Uint8Array([1]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return { uClass: { value: t }, uClassBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uClassOn: { value: 0 }, uClassDefault: { value: 1 } }; }
