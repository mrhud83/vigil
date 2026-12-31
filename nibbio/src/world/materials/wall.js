// Ordinary walls of Florence about 1505: lime plaster on rubble, pietraforte in small courses, rusticated and smooth ashlar, brick, sgraffito.
// Openings come from facade.js. Far and middle distance: this shader cuts them into the wall with true depth. Near: the kit fills real holes.
import { surfGLSL } from './surf.glsl.js';
import { masonryGLSL, weatherGLSL } from './masonry.glsl.js';

// palette 0..15 -> finish and tint. finish: 0 plaster, 1 small coursed pietraforte, 2 bare rubble, 3 coursed stone below plaster above, 4 rusticated below ashlar above, 5 smooth ashlar, 6 brick, 7 sgraffito
export const FLORENCE = [
  { id: 'greyed white',  finish: 0, tint: [.47, .435, .375], wear: .45 }, { id: 'straw',        finish: 0, tint: [.47, .385, .255], wear: .40 },
  { id: 'pale earth',    finish: 0, tint: [.40, .305, .205], wear: .50 }, { id: 'old grey',     finish: 0, tint: [.33, .30, .25],   wear: .75 },
  { id: 'warm grey',     finish: 0, tint: [.41, .355, .275], wear: .55 }, { id: 'crumbling',    finish: 0, tint: [.42, .36, .27],   wear: 1.0 },
  { id: 'faded rose',    finish: 0, tint: [.42, .295, .215], wear: .50 }, { id: 'pietraforte',  finish: 1, tint: [.30, .238, .160], wear: .5 },
  { id: 'stone below',   finish: 3, tint: [.45, .40, .32],   wear: .45 }, { id: 'rubble',       finish: 2, tint: [.285, .235, .17], wear: .5 },
  { id: 'rusticated',    finish: 4, tint: [.305, .238, .155],wear: .4 },  { id: 'ashlar',       finish: 5, tint: [.315, .245, .16], wear: .4 },
  { id: 'brick',         finish: 6, tint: [.27, .155, .10],  wear: .5 },  { id: 'limewash new', finish: 0, tint: [.56, .53, .46],   wear: .15 },
  { id: 'sgraffito',     finish: 7, tint: [.47, .43, .355],  wear: .3 },  { id: 'ochre earth',  finish: 0, tint: [.43, .32, .18],   wear: .45 },
];
const F = (x) => { const t = String(+x); return /[.e]/.test(t) ? t : t + '.0'; };
export const WALL_VERT = /* glsl */`
in vec4 aWall; in vec4 aStyle; out vec3 vP; out vec3 vN; out vec2 vT; flat out vec4 vWall; flat out vec4 vStyle;
void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vT=uv; vWall=aWall; vStyle=aStyle; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const wallGLSL = /* glsl */`
const vec4 PAL[16]=vec4[](${FLORENCE.map(p => `vec4(${[...p.tint, p.wear].map(F)})`).join(',')});
const int FIN[16]=int[](${FLORENCE.map(p => p.finish).join(',')});
// signed distance to the opening (negative inside), round head when arch
float sdOpen(vec2 p, vec4 r, float arch){ vec2 h=vec2(r.z*0.5,r.w*0.5), c=vec2(r.x,r.y+h.y); vec2 d=abs(p-c)-h; float b=length(max(d,0.0))+min(max(d.x,d.y),0.0);
  if(arch>0.5){ float R=h.x, top=r.y+r.w-R; if(p.y>top) b=length(p-vec2(r.x,top))-R; } return b; }
float plasterLoss(vec2 p, float y, float edge, float wear, uint seed){ vec2 o=vec2(float(seed&255u),float(seed>>8u))*0.173; vec4 a=mask(p+o,9.7), b=mask(rot2(p,0.5)+o.yx,2.9), c=mask(p*vec2(1.0,1.3)+o,0.83);
  return a.r*0.66+b.g*0.17+c.r*0.10+(1.0-smoothstep(0.0,1.9,y))*0.11+(1.0-smoothstep(0.0,0.6,edge))*0.05+wear*0.22-0.175; }
struct WallOut { vec3 c; vec3 n; float r; float ao; float sun; float h; };
// stone or plaster body of the wall at p, without openings. body: finish, tint
WallOut wallBody(int fin, vec3 tint, float wear, vec2 p, vec4 g, float fw, float y, vec2 LH, uint seed, vec3 L, float dist){
  WallOut w; w.ao=1.0; w.sun=1.0; w.h=0.0; uint hs=fHash(seed,55u,1u); vec2 o=vec2(fByte(hs,0),fByte(hs,1))*37.0; vec2 q=p+o; vec4 m1=mask(q,13.0), m2=mask(q.yx*vec2(1.0,0.8)+4.0,5.1);
  float edge=min(p.x,LH.x-p.x); bool low=y<min(4.4+fByte(hs,2)*0.6,LH.y*0.42); int f=fin; if(fin==3) f=low?1:0; if(fin==4) f=low?8:5;
  if(f==0||f==7){                                                                    // lime plaster in two coats over rubble or brick
    float loss=plasterLoss(q,y,edge,wear,seed), th=0.575, aa=0.012+fw*0.35; Tex a=surf2(L_PLASTER_A,q,g,m1.r,1.9,0.77), b=surf2(L_PLASTER_B,q*1.03+7.3,g*1.03,m2.r,2.6,0.81);
    float worn=smoothstep(th-0.16,th-0.02,loss+(b.h-0.5)*0.05); vec3 col=tint*pat(L_PLASTER_A,a,0.85); vec3 col2=mix(tint*0.86,vec3(0.36,0.315,0.245),0.55)*pat(L_PLASTER_B,b,0.75); w.c=mix(col,col2,worn); w.n=normalize(vec3(mix(a.n.xy*0.7,b.n.xy*0.9,worn),1.0)); w.r=mix(a.r,b.r,worn)*0.3+0.66;
    float patchM=smoothstep(0.63,0.68,mask(q.yx+11.0,7.7).g)*step(0.35,fByte(hs,3)); w.c=mix(w.c,vec3(0.40,0.37,0.31)*(0.75+0.5*a.h),patchM*0.45*(1.0-worn));   // repairs in newer, greyer mortar
    float gone=smoothstep(th-aa,th+aa,loss+(b.h-0.5)*0.035);
    if(gone>0.003){ int sub=fByte(hs,2)<0.30?L_BRICK:L_RUBBLE; Tex r=surf(sub,q+3.0,g); vec3 rc=r.c*mix(vec3(1.0),vec3(1.16,1.12,1.05),0.6)*(0.80+0.35*m2.b); float e=clamp((loss-th)/0.10,0.0,1.0); 
      vec3 rn=normalize(vec3(r.n.xy*0.75,r.n.z)); w.c=mix(w.c,rc,gone); w.n=normalize(mix(w.n,rn,gone)); w.r=mix(w.r,r.r*0.3+0.68,gone); w.h=-0.028*gone; w.ao*=mix(1.0,mix(0.62,1.0,e)*mix(0.7,1.0,r.h),gone*(1.0-smoothstep(0.03,0.12,fw)));
      if(fw<0.03){ vec2 dl=vec2(0.03,0.03); float lx=plasterLoss(q+vec2(0.03,0.0),y,edge,wear,seed), ly=plasterLoss(q+vec2(0.0,0.03),y+0.03,edge,wear,seed); vec2 gr=vec2(lx-loss,ly-loss)/0.03; float ring=exp(-pow((loss-th)/0.022,2.0)); w.n=normalize(w.n+vec3(-gr*0.55*ring,0.0)*(1.0-smoothstep(0.012,0.03,fw)));
        float up=dot(normalize(gr+1e-5),normalize(L.xy+1e-5)); w.sun*=1.0-gone*(1.0-e)*sat(up)*sat(length(L.xy)/max(L.z,0.15)*0.5)*0.9; } }
    if(f==7){ float band=smoothstep(0.02,0.04,abs(fract(p.y/3.3)-0.5)-0.40); vec2 t=vec2(fract(p.x/0.62)-0.5,fract(p.y/3.3*5.32)-0.5); float orn=max(1.0-smoothstep(0.30-fw*2.0,0.31+fw*2.0,abs(length(t)-0.02)),0.0)*(1.0-(1.0-smoothstep(0.17,0.19+fw,length(t)))); float bl=step(0.5,fract(p.x/1.24))*0.0;
      Block bk=ashlar(p,seed,vec2(1.15,0.46),0.0); Face fc=faceOf(bk,p,0.022,0.03,fw); float dark=mix(fc.joint,orn,band)*(1.0-gone)*(1.0-worn*0.6); w.c=mix(w.c,vec3(0.13,0.115,0.10)*pat(L_PLASTER_A,a,0.5),dark*0.85); }
  } else if(f==1){ Tex a=surf2(L_FILARETTO,q,g,m1.r,3.1416,1.0); w.c=a.c*tint/LAY[L_FILARETTO].rgb*mix(0.80,1.16,m2.r); w.n=a.n; w.r=a.r*0.3+0.66; w.h=(a.h-1.0)*0.035; w.ao=mix(1.0,0.55+0.45*a.h,1.0-smoothstep(0.02,0.1,fw));
  } else if(f==2){ Tex a=surf2(L_RUBBLE,q,g,m1.r,3.1416,1.0); w.c=a.c*tint/LAY[L_RUBBLE].rgb*mix(0.80,1.18,m2.r); w.n=a.n; w.r=a.r*0.3+0.68; w.h=(a.h-1.0)*0.04; w.ao=mix(1.0,0.5+0.5*a.h,1.0-smoothstep(0.02,0.1,fw));
    float left=smoothstep(0.60,0.66,mask(q,8.3).r*0.6+m2.g*0.4+0.04); Tex b=surf(L_PLASTER_B,q,g); w.c=mix(w.c,vec3(0.40,0.35,0.27)*pat(L_PLASTER_B,b,0.8),left); w.n=normalize(mix(w.n,b.n,left));
  } else if(f==6){ Tex a=surf2(L_BRICK,q,g,m1.r,3.1416,1.0), b=surf(L_BRICK_WORN,q,g); float k=smoothstep(0.45,0.62,m2.r); a=mixT(a,b,k); w.c=a.c*tint/LAY[L_BRICK].rgb*mix(0.82,1.15,m1.g); w.n=a.n; w.r=a.r*0.3+0.68; w.h=(a.h-1.0)*0.018; w.ao=mix(1.0,0.6+0.4*a.h,1.0-smoothstep(0.02,0.1,fw));
  } else {                                                                           // 5 smooth ashlar, 8 rusticated blocks
    bool rus=f==8; vec2 sz=rus?vec2(1.15,0.58):vec2(0.95,0.44); Block bk=ashlar(p,seed,sz,rus?0.22:0.12); Face fc=faceOf(bk,p,rus?0.035:0.010,rus?0.085:0.020,fw); 
    Tex a=surf(rus?L_STONE_HEWN:L_STONE_FINE,p+fc.off,g), a2=surf(L_STONE_HEWN,p*0.6+fc.off.yx,g*0.6); float nearK=1.0-smoothstep(0.01,0.05,fw); w.c=tint*pat(rus?L_STONE_HEWN:L_STONE_FINE,a,0.8)*pat(L_STONE_HEWN,a2,0.35)*(1.0+fc.tone*0.17)*mix(vec3(1.0),mix(vec3(1.05,0.98,0.88),vec3(0.94,1.0,1.06),fByte(bk.h,3)),0.7)*mix(0.86,1.12,m2.r);
    w.n=normalize(vec3(a.n.xy*(rus?1.1:0.6)+fc.n*(rus?1.25:0.6),1.0)); if(rus){ vec2 r=(p-bk.c)/bk.half_; w.n=normalize(w.n+vec3(r*0.16+(a2.n.xy)*0.7,0.0)); w.h=-0.07*(1.0-smoothstep(0.0,0.09,min(bk.d.x,bk.d.y)))+0.02*(a2.h-0.5); }
    w.c=mix(w.c,rus?w.c*0.42:vec3(0.30,0.265,0.20)*0.75,fc.joint); w.r=a.r*0.3+0.62; w.ao=fc.cav*mix(1.0,0.75+0.25*smoothstep(0.0,0.07,min(bk.d.x,bk.d.y)),rus?nearK:0.0);
    if(rus){ float up=smoothstep(0.0,0.09,bk.half_.y-abs(p.y-bk.c.y)); w.sun=mix(1.0,mix(1.0-sat(L.y/max(L.z,0.1)*0.5),1.0,smoothstep(0.0,0.05*sat(L.y/max(L.z,0.1))+0.01,p.y<bk.c.y?1.0:bk.half_.y+bk.c.y-p.y)),nearK*0.0+0.0); }
  }
  return w; }
// boards of a shutter or door, 0..1 across the leaf
vec3 boards(vec2 p, vec4 g, float fw, vec3 tint, uint h, out vec3 n, out float r){ float w=0.145+0.03*fByte(h,2), i=floor(p.x/w), d=min(fract(p.x/w),1.0-fract(p.x/w))*w; uint b=fHash(h,uint(int(i)),5u); Tex t=surf(fByte(h,1)<0.6?L_WOOD_GREY:L_WOOD_BROWN,p.xy*vec2(1.0,1.0)+vec2(fByte(b,0),fByte(b,1))*3.0,g);
  float gap=(1.0-smoothstep(0.002,0.006+fw,d))*(1.0-smoothstep(0.02,0.08,fw)); n=normalize(vec3(t.n.xy*0.8,1.0)); r=t.r*0.4+0.5; return t.c/lum(t.c+1e-3)*lum(t.c)*tint*mix(0.75,1.2,fByte(b,2))*(1.0-0.8*gap); }
`;
export const WALL_FRAG = /* glsl */`
#include <nib_pars>
in vec3 vP; in vec3 vN; in vec2 vT; flat in vec4 vWall; flat in vec4 vStyle;
layout(location=0) out vec4 outColor;
${surfGLSL}
${masonryGLSL}
${weatherGLSL}
${wallGLSL}
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP); vec4 g=vec4(dFdx(vT),dFdy(vT)); float fw=max(max(length(g.xy),length(g.zw)),1e-5), dist=distance(cameraPosition,vP); vec2 p=vT;
  uint seed=uint(vStyle.x+0.5)+uint(vStyle.y+0.5)*256u; int style=int(vStyle.z+0.5), pal=int(vStyle.w+0.5)&15; float len=vWall.x, high=vWall.y; int floors=max(1,int(vWall.z+0.5));
  vec3 B=vec3(0.0,1.0,0.0), T=normalize(cross(B,N)); mat3 M=mat3(T,normalize(cross(N,T)),N); { float s_=dFdx(p.x)*dot(dFdx(vP),T)+dFdy(p.x)*dot(dFdy(vP),T); if(s_<0.0) M[0]=-M[0]; }
  vec3 v=vec3(dot(V,M[0]),dot(V,M[1]),max(dot(V,N),0.05)), L=vec3(dot(uKeyDir,M[0]),dot(uKeyDir,M[1]),dot(uKeyDir,N));
  Surface s=nibSurface(vP,N,cameraPosition); int fin=FIN[pal]; vec4 pl=PAL[pal]; uint hs=fHash(seed&0xff7fu,77u,2u); vec3 tint=pl.rgb*mix(0.86,1.12,fByte(hs,0))*mix(vec3(1.03,1.0,0.95),vec3(0.97,1.0,1.05),fByte(hs,1));
  Opening o=facadeAt(p,len,high,floors,seed,style); float d=o.kind>0.5?sdOpen(p,o.rect,o.arch):9.0, aa=max(fw*0.6,0.002); bool holes=vWall.w>0.5;
  if(holes&&d<0.0) discard;
  float y=p.y, rough=0.85, sun=1.0, ao=1.0; vec3 n=vec3(0.0,0.0,1.0), c;
#ifdef WALL_MARCH
  if(dist<30.0&&fw<0.02&&(fin==1||fin==2||fin==6||(fin==3&&y<4.0))){                    // photographed relief of stone and brick
    int id=fin==2?L_RUBBLE:fin==6?L_BRICK:L_FILARETTO; float dep=fin==6?0.02:0.045, k=1.0-smoothstep(18.0,30.0,dist); vec2 dir=-v.xy/v.z*dep*k, o2=vec2(fByte(fHash(seed,55u,1u),0),fByte(fHash(seed,55u,1u),1))*37.0; float a=0.0, da=1.0/float(WALL_MARCH), hh=0.0, ph=1.0; 
    for(int i=0;i<WALL_MARCH;i++){ hh=surf(id,p+dir*a+o2,g).h; if(hh>=1.0-a) break; ph=hh; a+=da; } float t0=1.0-(a-da)-ph, t1=hh-(1.0-a); a-=da*clamp(t1/max(t0+t1,1e-4),0.0,1.0); a=clamp(a,0.0,1.0); vec2 q=p+dir*a; 
    if(L.z>0.02){ vec2 dl=L.xy/L.z*dep; float h0=surf(id,q+o2,g).h, oc=0.0; for(int i=1;i<5;i++){ float f=float(i)/4.0*(1.0-h0); oc=max(oc,surf(id,q+dl*f+o2,g).h-(h0+f)-0.02); } sun*=1.0-smoothstep(0.0,0.10,oc); } p=q; y=p.y; }
#endif
  WallOut w=wallBody(fin,tint,pl.a,p,g,fw,y,vec2(len,high),seed,L,dist); c=w.c; n=w.n; rough=w.r; ao*=w.ao; sun*=w.sun;
  // weather: eaves keep the top clean, sills and roof drips stain, the foot is damp and splashed
  vec2 q=p+vec2(float(seed&63u),float(seed>>10u)); vec4 st=mask(q*vec2(1.0,0.35),6.7), m3=mask(q,3.1); vec4 st2=mask(q*vec2(1.0,0.12)+5.0,2.3); st.a=mix(st.a,st2.r,0.55); float run=smoothstep(0.55,0.85,st.a*0.55+m3.r*0.45)*smoothstep(0.3,2.2,high-y);
  if(o.kind>0.5&&o.kind<1.5){ float under=o.rect.y-p.y, sx=abs(abs(p.x-o.rect.x)-o.rect.z*0.42); if(under>0.0) run=max(run,exp(-under*1.1)*exp(-sx*sx*42.0)*(0.45+0.55*st.a)); }
  c*=mix(vec3(1.0),vec3(0.62,0.60,0.555),sat(run)*0.5); c=damp(c,y,mask(q+9.0,5.3).r,0.75,rough); c*=mix(0.80,1.0,smoothstep(0.0,0.35,y));
  c=mix(c,c*vec3(0.52,0.50,0.47),smoothstep(0.60,0.85,mask(q.yx+2.0,11.0).r)*0.5*(1.0-smoothstep(3.5,6.0,y))*0.8);                                        // soot and hands along the street
  ao*=mix(0.62,1.0,smoothstep(0.0,1.3,high-y))*mix(0.70,1.0,smoothstep(0.0,0.6,y)); 
  vec3 em=vec3(0.0); vec3 Ns=vec3(0.0); float spec=0.035;
  if(o.kind>0.5){
    // stone surround, slightly proud of the plaster
    float tr=o.trim, sill=0.0; bool sg=(fByte(hs,2)<0.28); vec3 stone=sg?vec3(0.225,0.217,0.198):vec3(0.31,0.245,0.165);
    if(tr>0.02&&o.kind<3.5){ float dd=d-tr, e=1.0-smoothstep(-aa,aa,dd); if(o.kind>1.5&&o.kind<2.5||o.kind>2.5) e*=1.0; Tex t=surf(L_STONE_FINE,p*1.3+float(o.h&31u),g*1.3); vec3 sc=stone*pat(L_STONE_FINE,t,0.8); 
      if(o.arch>0.5&&tr>0.3){ vec2 ac=vec2(o.rect.x,o.rect.y+o.rect.w-o.rect.z*0.5), pv=p-ac; float an=pv.y>0.0?atan(pv.x,pv.y)/0.33:floor(pv.y/0.5)*3.1+p.y*0.0, j=pv.y>0.0?abs(fract(an)-0.5)*0.33*length(pv):abs(fract(pv.y/0.5)-0.5)*0.5; j=(pv.y>0.0?0.165*length(pv):0.25)-j; sc*=1.0-0.6*(1.0-smoothstep(0.004,0.012+fw,j))*(1.0-smoothstep(0.03,0.12,fw)); sc*=0.85+0.3*fByte(fHash(o.h,uint(int(floor(an))),3u),0); }
      vec2 gr=vec2(sdOpen(p+vec2(0.01,0.0),o.rect,o.arch)-d,sdOpen(p+vec2(0.0,0.01),o.rect,o.arch)-d)*100.0; float bev=exp(-pow((dd+0.012)/0.014,2.0))*(1.0-smoothstep(0.02,0.06,fw)); 
      c=mix(c,sc,e); n=normalize(mix(n,normalize(vec3(t.n.xy*0.6+gr*bev*0.8,1.0)),e)); rough=mix(rough,0.78,e); ao*=mix(1.0,0.72,exp(-max(dd,0.0)/0.035)*(1.0-e)); 
      if(L.z>0.0){ float sh=0.035; float ds=sdOpen(p+L.xy/max(L.z,0.12)*sh,o.rect,o.arch)-tr; sun*=mix(1.0,smoothstep(-aa,aa+0.004,ds),1.0-e); } }
    if(o.kind<1.5){ vec2 a=vec2(o.rect.z*0.5+tr+0.06,0.055); vec2 q2=abs(p-vec2(o.rect.x,o.rect.y-0.055))-a; float ss=max(q2.x,q2.y), e=1.0-smoothstep(-aa,aa,ss); c=mix(c,stone*1.12*(0.9+0.2*m3.b),e); n=normalize(mix(n,vec3(0.0,0.25,1.0),e)); 
      if(L.z>0.0){ vec2 ps=p+L.xy/max(L.z,0.12)*0.10; vec2 q3=abs(ps-vec2(o.rect.x,o.rect.y-0.055))-a; sun*=mix(1.0,smoothstep(-aa,aa+0.01,max(q3.x,q3.y)),1.0-e); } ao*=mix(1.0,0.75,exp(-max(o.rect.y-0.11-p.y,0.0)/0.12)*step(p.y,o.rect.y-0.11)*step(abs(p.x-o.rect.x),a.x)); }
    // open leaves lying on the wall either side
    if(o.kind<1.5&&(o.shutter>0.5&&o.shutter<2.5)&&tr<0.3){ float lw=o.rect.z*0.5, sgn=sign(p.x-o.rect.x), xo=abs(p.x-o.rect.x)-o.rect.z*0.5; float wd=lw*(o.shutter>1.5?0.55:0.97); vec2 q4=vec2(abs(xo-wd*0.5-0.01)-wd*0.5,abs(p.y-o.rect.y-o.rect.w*0.5)-o.rect.w*0.5); float ds=max(q4.x,q4.y), e=1.0-smoothstep(-aa,aa,ds);
      if(L.z>0.0){ vec2 pp=p+L.xy/max(L.z,0.12)*0.05; float x2=abs(pp.x-o.rect.x)-o.rect.z*0.5; sun*=mix(1.0,smoothstep(-aa,aa+0.006,max(abs(x2-wd*0.5-0.01)-wd*0.5,abs(pp.y-o.rect.y-o.rect.w*0.5)-o.rect.w*0.5)),1.0-e); }
      if(e>0.0){ vec3 bn; float br; vec3 bc=boards(vec2(xo,p.y),g,fw,vec3(1.0),o.h,bn,br); float bat=min(abs(abs(p.y-o.rect.y-o.rect.w*0.5)-o.rect.w*0.32)-0.05,1.0); bc*=1.0+0.12*(1.0-smoothstep(-0.003,0.003+fw,bat)); c=mix(c,bc,e); n=normalize(mix(n,bn,e)); rough=mix(rough,br,e); ao=mix(ao,0.92,e); } }
    // the opening itself: a box cut into a thick wall, looked into along the true line of sight
    float ins=1.0-smoothstep(-aa,aa,d);
    if(ins>0.0){ float depth=o.kind>1.5&&o.kind<2.5?0.24:o.kind>2.5&&o.kind<3.5?1.6:0.27; bool shut=o.kind<1.5&&o.shutter>2.5; if(shut) depth=0.07; vec2 dir=-v.xy/v.z; vec2 pb=vT+dir*depth; float db=sdOpen(pb,o.rect,o.arch); vec3 ic; vec3 in_=vec3(0.0,0.0,1.0); float ir=0.8, isun=1.0, iao=0.6; 
      if(db>0.0){ float lo=0.0, hi=depth; for(int i=0;i<6;i++){ float m=0.5*(lo+hi); if(sdOpen(vT+dir*m,o.rect,o.arch)>0.0) hi=m; else lo=m; } vec2 ph=vT+dir*lo; vec2 gr=normalize(vec2(sdOpen(ph+vec2(0.01,0.0),o.rect,o.arch)-sdOpen(ph-vec2(0.01,0.0),o.rect,o.arch),sdOpen(ph+vec2(0.0,0.01),o.rect,o.arch)-sdOpen(ph-vec2(0.0,0.01),o.rect,o.arch))+1e-6); 
        in_=normalize(vec3(-gr,0.12)); ic=(tr>0.02?stone:tint)*(0.85+0.3*m3.b); iao=mix(0.75,0.30,lo/max(depth,0.3)); float ls=dot(in_.xy,L.xy); isun=0.0; if(L.z>0.0&&ls>0.0){ vec2 po=ph+L.xy/L.z*lo; isun=1.0-smoothstep(-0.01,0.01,sdOpen(po,o.rect,o.arch)); } }
      else { vec2 po=pb+L.xy/max(L.z,0.02)*depth; isun=L.z>0.0?1.0-smoothstep(-0.012,0.012,sdOpen(po,o.rect,o.arch)):0.0; float edgeAO=smoothstep(0.0,0.35,-db); iao=mix(0.35,0.85,edgeAO); 
        if(o.kind>2.5&&o.kind<3.5){ ic=vec3(0.035,0.028,0.022)*(0.6+0.8*m3.r); iao=0.12*smoothstep(0.0,1.2,pb.y); isun*=0.6; if(o.tone>0.55){ vec2 cb=abs(vT-vec2(o.rect.x,0.48))-vec2(o.rect.z*0.5-0.02,0.48); if(max(cb.x,cb.y)<0.0){ vec3 bn; ic=boards(vT.yx,g.yxwz,fw,vec3(1.0),o.h,bn,ir); iao=0.8; isun=1.0; in_=bn; } } }
        else if(o.kind>3.5){ ic=vec3(0.02); vec2 gl=abs(fract((vT-o.rect.xy)/0.19)-0.5); float bar=1.0-smoothstep(0.38,0.42,0.5-min(gl.x,gl.y)+0.35); ic=mix(ic,vec3(0.05,0.042,0.036),1.0-smoothstep(0.05,0.08+fw*4.0,min(gl.x,gl.y))); iao=0.4; em=nibLampGlow(o.lit+0.13,0.25)*0.12; }
        else if(o.kind>1.5||shut){ vec3 bn; ic=boards(pb-vec2(o.rect.x,0.0),g,fw,o.kind>1.5?vec3(0.85):vec3(1.0),o.h,bn,ir); in_=bn; if(o.kind>1.5){ vec2 nl=abs(fract((pb-o.rect.xy)/vec2(0.21,0.30))-0.5)*vec2(0.21,0.30); float stud=1.0-smoothstep(0.012,0.018+fw,length(nl)); ic=mix(ic,vec3(0.045),stud*(1.0-smoothstep(0.02,0.06,fw))); } iao=max(iao,0.55); }
        else { bool rich=style==2&&o.tone<0.6; bool cloth=!rich&&o.tone<0.62; vec2 u=(pb-vec2(o.rect.x,o.rect.y))/vec2(o.rect.z*0.5,o.rect.w); float fr=min(min(1.0-abs(u.x),abs(u.x))*o.rect.z*0.5,min(min(u.y,1.0-u.y),abs(u.y-0.5))*o.rect.w); float wood=1.0-smoothstep(0.028,0.034+fw,fr);
          if(cloth){ ic=mix(vec3(0.44,0.37,0.245),vec3(0.36,0.29,0.18),m3.g)*(0.8+0.4*m3.b); ir=0.55; em=nibLampGlow(o.lit,0.34)*vec3(0.30,0.24,0.16)*(1.0-0.6*wood)*(0.6+0.8*exp(-dot(u-vec2(0.0,0.35),u-vec2(0.0,0.35))*3.0)); }
          else if(rich){ vec2 r=(pb-o.rect.xy)/vec2(0.118,0.102); r.x+=0.5*mod(floor(r.y),2.0); vec2 f=(fract(r)-0.5)*vec2(1.0,0.866); float ld=length(f), lead=smoothstep(0.415-fw*3.0,0.445+fw*3.0,ld)*(1.0-0.55*smoothstep(0.02,0.07,fw)); uint gh=fHash(o.h,uint(int(floor(r.x))),uint(int(floor(r.y)))); float ring=0.5+0.5*sin(ld*46.0);      // roundels of crown glass in lead
            ic=mix(vec3(0.050,0.066,0.052)*(0.7+0.6*fByte(gh,2))*(0.9+0.2*ring),vec3(0.060,0.058,0.055),lead); in_=normalize(vec3((vec2(fByte(gh,0),fByte(gh,1))-0.5)*0.05+f*0.22*(1.0-lead)*(1.0-smoothstep(0.01,0.05,fw)),1.0)); ir=mix(0.16,0.6,lead); spec=0.05; em=nibLampGlow(o.lit,0.45)*vec3(0.20,0.17,0.10); }
          else { ic=vec3(0.022,0.019,0.016); iao=0.18; em=nibLampGlow(o.lit,0.22)*0.10; wood*=0.0; }
          ic=mix(ic,vec3(0.10,0.075,0.05),wood); }
      }
      c=mix(c,ic,ins); n=normalize(mix(n,in_,ins)); rough=mix(rough,ir,ins); sun=mix(sun,isun,ins); ao=mix(ao,iao,ins); em*=ins; }
  }
  s.albedo=max(c,vec3(0.004)); s.N=normalize(M*n); s.rough=clamp(rough,0.1,1.0); s.ao=ao; s.sunVis=sun; s.spec=spec; s.emissive=em;
  outColor=litSurface(s,cameraPosition);
}`;
