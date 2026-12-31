// GLSL helpers shared by the city materials: photo lookup by layer number in metres, masks, blending.
import { TABLE, H_LAYERS, S_LAYERS } from './table.js';
import { facadeGLSL } from './facade.js';
const F = (x) => { const t = String(+x); return /[.e]/.test(t) ? t : t + '.0'; };
const all = [...H_LAYERS, ...S_LAYERS], nH = H_LAYERS.length;
export const slot = (name) => { const i = all.indexOf(name); if (i < 0) throw new Error('unknown layer ' + name); return i; };
export const LAYER_DEFS = Object.fromEntries(all.map((n, i) => ['L_' + n.toUpperCase(), i]));
export const surfGLSL = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray tHC, tHD, tSC, tSD;
uniform sampler2D tNoise;
${all.map((n, i) => `const int L_${n.toUpperCase()}=${i};`).join('\n')}
const vec4 LAY[${all.length}]=vec4[](${all.map(n => `vec4(${[...TABLE[n].mean, 1 / TABLE[n].size].map(F)})`).join(',')});
${facadeGLSL}
struct Tex { vec3 c; float h; vec3 n; float r; };
// uv in metres; g = derivatives of uv in metres (pass those of the unbroken coordinates so that joints and offsets never upset the mip level)
Tex surf(int id, vec2 uv, vec4 g){
  float k=LAY[id].w; vec4 a, d;
  if(id<${nH}){ vec3 p=vec3(uv*k,float(id)); a=textureGrad(tHC,p,g.xy*k,g.zw*k); d=textureGrad(tHD,p,g.xy*k,g.zw*k); }
  else { vec3 p=vec3(uv*k,float(id-${nH})); a=textureGrad(tSC,p,g.xy*k,g.zw*k); d=textureGrad(tSD,p,g.xy*k,g.zw*k); }
  float L=max(length(g.xy),length(g.zw))*k; a.rgb=mix(a.rgb,LAY[id].rgb,smoothstep(0.003,0.022,L)*0.72);      // once a whole print is a few dozen pixels wide its stains would show as a lattice
  Tex t; t.c=a.rgb; t.h=a.a; t.n=vec3(d.xy*2.0-1.0,0.0); t.n.z=sqrt(max(0.02,1.0-dot(t.n.xy,t.n.xy))); t.r=d.z; return t; }
vec2 rot2(vec2 p, float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c)*p; }
// two unrelated copies (turned, shifted, other scale), blended along a soft mask: hides the repeat of a photograph
Tex surf2(int id, vec2 uv, vec4 g, float m, float ang, float zoom){
  Tex a=surf(id,uv,g); if(m<0.004) return a; float c=cos(ang), s=sin(ang); mat2 R=mat2(c,s,-s,c);
  Tex b=surf(id,(R*uv)*zoom+vec2(3.71,1.93),vec4(R*g.xy,R*g.zw)*zoom); b.n.xy=transpose(R)*b.n.xy;
  float w=smoothstep(0.32,0.68,m+(b.h-a.h)*0.35); a.c=mix(a.c,b.c,w); a.h=mix(a.h,b.h,w); a.n=normalize(mix(a.n,b.n,w)); a.r=mix(a.r,b.r,w); return a; }
Tex mixT(Tex a, Tex b, float w){ a.c=mix(a.c,b.c,w); a.h=mix(a.h,b.h,w); a.n=normalize(mix(a.n,b.n,w)); a.r=mix(a.r,b.r,w); return a; }
// photograph divided by its own mean: a neutral pattern around 1 that takes any measured colour
vec3 pat(int id, Tex t, float amount){ return mix(vec3(1.0), t.c/LAY[id].rgb, amount); }
float lum(vec3 c){ return dot(c,vec3(0.2126,0.7152,0.0722)); }
vec4 mask(vec2 p, float metres){ return texture(tNoise,p/metres); }
vec4 maskL(vec2 p, float metres, float fw){ return textureLod(tNoise,p/metres,max(0.0,log2(max(fw,1e-5)*512.0/metres))); }
float sat(float x){ return clamp(x,0.0,1.0); }
// smooth value noise from integer hashes, never repeats; for masks that cross a whole town
float vn(vec2 p, uint s){ vec2 i=floor(p), f=p-i; f=f*f*(3.0-2.0*f); ivec2 q=ivec2(i); float k=1.0/255.0;
  return mix(mix(float(fHash(uint(q.x),uint(q.y),s)&255u),float(fHash(uint(q.x+1),uint(q.y),s)&255u),f.x),mix(float(fHash(uint(q.x),uint(q.y+1),s)&255u),float(fHash(uint(q.x+1),uint(q.y+1),s)&255u),f.x),f.y)*k; }
float fbm2(vec2 p, uint s){ return vn(p,s)*0.53+vn(rot2(p,0.6)*2.17,s+1u)*0.29+vn(rot2(p,1.3)*4.9,s+2u)*0.18; }
// a direction "along u" and "up v" for a surface with uv in metres, robust to mirrored uv
mat3 frameOf(vec3 N, vec3 P, vec2 uv){ vec3 B=vec3(0.0,1.0,0.0)-N*N.y; float l=length(B); 
  if(l<0.02){ vec3 dx=dFdx(P), dy=dFdy(P); vec2 a=dFdx(uv), b=dFdy(uv); vec3 T=(dx*b.y-dy*a.y); float d=a.x*b.y-b.x*a.y; T=T*sign(d); T-=N*dot(T,N); float tl=length(T); T=tl>1e-9?T/tl:vec3(1.0,0.0,0.0); return mat3(T,cross(N,T),N); }
  B/=l; vec3 T=cross(B,N); float s=dFdx(uv.x)*dot(dFdx(P),T)+dFdy(uv.x)*dot(dFdy(P),T); return mat3(s<0.0?-T:T,B,N); }
`;
