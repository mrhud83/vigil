// Named materials for landmarks, props and streets (CONTRACT.md list). uv in metres. Every one is a photograph set to a measured albedo.
import { surfGLSL } from './surf.glsl.js';
import { masonryGLSL, weatherGLSL } from './masonry.glsl.js';

// layer, albedo, contrast of the photograph, joints: [block w, block h, joint, bevel, jitter] or null, tone: per-block spread,
// weather: 0..1 rain and soot, second: other layer mixed in patches (name, amount), rough: [offset, gain], relief depth in m, nrm: normal strength
const S = {
  roof_coppo: null, roof_embrice: null,
  roof_lead:            { l: 'metal', c: [.185, .195, .205], k: .8, w: .6, r: [.42, .3], j: [.75, 2.4, .02, .04, 0], tone: .06 },
  wall_plaster_ochre:   { l: 'plaster_a', c: [.43, .32, .18], k: .85, w: .7, two: ['plaster_b', .5], r: [.66, .3] },
  wall_plaster_cream:   { l: 'plaster_a', c: [.49, .43, .32], k: .85, w: .7, two: ['plaster_b', .5], r: [.66, .3] },
  wall_plaster_rose:    { l: 'plaster_a', c: [.42, .295, .215], k: .85, w: .7, two: ['plaster_b', .5], r: [.66, .3] },
  wall_plaster_white:   { l: 'plaster_a', c: [.56, .53, .46], k: .85, w: .7, two: ['plaster_b', .4], r: [.66, .3] },
  wall_plaster_grey:    { l: 'plaster_a', c: [.36, .33, .275], k: .85, w: .8, two: ['plaster_c', .6], r: [.66, .3] },
  stone_pietraforte:    { l: 'stone_fine', c: [.305, .240, .158], k: .85, w: .7, two: ['stone_hewn', .5], j: [1.0, .46, .010, .022, .12], tone: .17, r: [.6, .32] },
  stone_serena:         { l: 'stone_fine', c: [.215, .208, .190], k: .8, w: .6, two: ['stone_hewn', .25], tone: .1, r: [.55, .32] },
  stone_travertine:     { l: 'marble_cream', c: [.47, .42, .335], k: 1, w: .7, j: [1.4, .6, .006, .012, .05], tone: .08, r: [.45, .4] },
  stone_travertine_ruin:{ l: 'marble_cream', c: [.36, .31, .24], k: 1.1, w: 1, two: ['stone_hewn', .6], j: [1.5, .75, .02, .06, .15], tone: .15, r: [.6, .32] },
  stone_tufa:           { l: 'stone_hewn', c: [.24, .19, .13], k: 1, w: .8, j: [.7, .32, .015, .03, .1], tone: .15, r: [.66, .3] },
  stone_rubble:         { l: 'rubble', c: [.285, .235, .17], k: 1, w: .6, r: [.68, .3], relief: .045, two: ['rubble', .5] },
  brick_roman:          { l: 'brick', c: [.29, .17, .11], k: 1, w: .7, r: [.68, .3], relief: .018, two: ['brick_worn', .5] },
  brick_medieval:       { l: 'brick', c: [.265, .15, .098], k: 1, w: .7, r: [.68, .3], relief: .018, two: ['brick_worn', .45] },
  marble_white:         { l: 'marble_white', c: [.54, .515, .455], k: .75, w: .9, j: [1.15, .62, .005, .008, .06], tone: .10, r: [.32, .35], two: ['marble_cream', .55], stain: [.40, .35, .27] },
  marble_green:         { l: 'marble_green', c: [.062, .080, .064], k: .8, w: .6, j: [.9, .5, .005, .008, .06], tone: .20, r: [.30, .35] },
  marble_pink:          { l: 'marble_pink', c: [.31, .185, .150], k: .9, w: .7, j: [.9, .5, .005, .008, .06], tone: .16, r: [.34, .35] },
  marble_aged:          { l: 'marble_white', c: [.43, .39, .32], k: .9, w: 1, j: [1.2, .6, .008, .014, .08], tone: .12, r: [.5, .35], two: ['plaster_streak', .55], stain: [.24, .20, .15] },
  concrete_roman:       { l: 'rubble', c: [.25, .205, .15], k: .9, w: .9, r: [.7, .28], relief: .05 },
  wood_dark:            { l: 'wood_brown', c: [.085, .058, .038], k: 1, w: .2, r: [.5, .4] },
  wood_grey:            { l: 'wood_grey', c: [.16, .135, .105], k: 1, w: .3, r: [.55, .4] },
  wood_shutter_brown:   { l: 'wood_brown', c: [.125, .082, .052], k: 1, w: .3, r: [.5, .4], inst: 1 },
  wood_shutter_green:   { l: 'wood_grey', c: [.10, .115, .085], k: 1, w: .3, r: [.5, .4], inst: 1 },
  iron:                 { l: 'metal', c: [.055, .048, .042], k: .8, w: 0, r: [.5, .35] },
  bronze_verdigris:     { l: 'metal', c: [.13, .19, .155], k: 1, w: .6, r: [.45, .35], two: ['lichen', .2] },
  gold:                 { l: 'metal', c: [.83, .60, .27], k: .35, w: 0, r: [.22, .2], metal: 1 },
  glass_window:         { l: 'metal', c: [.035, .042, .038], k: .3, w: 0, r: [.08, .1], spec: .05, rui: 1 },
  glass_dark:           { l: 'metal', c: [.018, .020, .018], k: .3, w: 0, r: [.10, .1], spec: .045 },
  paving_flag:          { l: 'paving_flag', c: [.235, .205, .160], k: 1, w: 0, r: [.55, .35], relief: .02, two: ['paving_flag', .5], ground: 1 },
  paving_sampietrini:   { l: 'cobble', c: [.13, .125, .118], k: 1, w: 0, r: [.5, .35], relief: .03, two: ['cobble', .5], ground: 1 },
  paving_brick:         { l: 'paving_brick', c: [.225, .140, .095], k: 1, w: 0, r: [.6, .35], relief: .012, two: ['paving_brick', .5], ground: 1 },
  gravel:               { l: 'road', c: [.30, .25, .18], k: 1, w: 0, r: [.75, .25], two: ['river_bank', .3], ground: 1 },
  earth:                { l: 'road', c: [.265, .205, .138], k: 1, w: 0, r: [.75, .25], two: ['soil', .35], ground: 1 },
  grass:                { l: 'grass_near', c: [.085, .115, .038], k: 1, w: 0, r: [.8, .2], two: ['grass_dry', .3], ground: 1 },
  limestone_cliff:      { l: 'stone_hewn', c: [.40, .37, .31], k: 1, w: .8, r: [.7, .28], two: ['lichen', .3] },
  limestone_wet:        { l: 'stone_hewn', c: [.16, .15, .125], k: 1, w: .3, r: [.25, .3] },
  sand:                 { l: 'road', c: [.36, .31, .22], k: .7, w: 0, r: [.8, .2], ground: 1 },
  majolica:             { l: 'marble_white', c: [.55, .55, .52], k: .4, w: .2, r: [.12, .2], spec: .055 },
  rope:                 { l: 'plaster_streak', c: [.25, .195, .12], k: .6, w: 0, r: [.8, .2] },
  cloth_awning:         { l: 'plaster_a', c: [.50, .44, .33], k: .4, w: .4, r: [.85, .15], trans: [.22, .19, .13] },
  // parts of the kit
  trim_pietraforte:     { l: 'stone_fine', c: [.31, .245, .165], k: .8, w: .5, two: ['stone_hewn', .3], r: [.6, .32], nrm: .7 },
  trim_serena:          { l: 'stone_fine', c: [.225, .217, .198], k: .8, w: .45, two: ['stone_hewn', .2], r: [.55, .32], nrm: .7 },
  terracotta:           { l: 'plaster_c', c: [.25, .145, .092], k: .9, w: .3, r: [.66, .3] },
  interior:             { l: 'plaster_a', c: [.030, .026, .022], k: .6, w: 0, r: [.85, .15] },
  cloth_oiled:          { l: 'plaster_a', c: [.40, .33, .21], k: .7, w: .2, r: [.42, .2], trans: [.10, .075, .035], lamp: [.30, .22, .12] },
  cloth_dyed:           { l: 'plaster_a', c: [.50, .46, .38], k: .3, w: 0, r: [.85, .15], trans: [.55, .55, .55], transMul: 1, sway: 1 },
};
export const NAMED = S;
const F = (x) => { const t = String(+x); return /[.e]/.test(t) ? t : t + '.0'; }, V3 = (a) => `vec3(${a.map(F).join(',')})`, L = (n) => 'L_' + n.toUpperCase();
// a hanging cloth: slow swing with the air plus ripples running down it, all from the passed time
export const SWAY_GLSL = `vec3 clothSway(vec3 P, vec4 s){ float t=uBreeze.w, v=length(uBreeze.xy)+uBreeze.z; vec3 n=vec3(s.z,0.0,s.w); float push=dot(n.xz,uBreeze.xy);
  float a=clamp(push*0.22,-0.5,0.9)+(sin(t*1.7+s.x+P.x*0.3+P.z*0.3)*0.5+sin(t*2.9+s.x*2.1)*0.28)*clamp(0.18+v*0.22,0.0,1.6)+0.30*sin(t*5.3+s.x*5.0-P.y*6.0)*clamp(v*0.2,0.0,1.0); return n*(s.y*max(a,-0.8)); }`;
export const STONE_VERT = /* glsl */`
// three declares position, normal, uv, color, instanceMatrix and instanceColor for a ShaderMaterial
out vec3 vP; out vec3 vN; out vec2 vT; out vec4 vC; flat out float vI;
#ifdef SWAY
in vec4 aSway; uniform vec4 uBreeze;                       // x, z wind in m/s, gust, time in s
${SWAY_GLSL}
#endif
void main(){ vec4 p=vec4(position,1.0); vec3 nn=normal; vI=0.0; vC=vec4(1.0);
#if defined(USE_COLOR_ALPHA)
  if(dot(color.rgb,vec3(1.0))>0.0) vC=vec4(color.rgb*2.0,color.a);
#elif defined(USE_COLOR)
  if(dot(color,vec3(1.0))>0.0) vC=vec4(color*2.0,1.0);
#endif
#ifdef USE_INSTANCING
  p=instanceMatrix*p; nn=mat3(instanceMatrix)*(nn/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))); vI=float(gl_InstanceID);
#endif
#ifdef USE_INSTANCING_COLOR
  vC.rgb*=instanceColor;
#endif
  vec4 w=modelMatrix*p; vN=normalize(mat3(modelMatrix)*nn);
#ifdef SWAY
  { vec3 o=clothSway(w.xyz,aSway); w.xyz+=o; vN=normalize(vN+o*0.8); }
#endif
  vP=w.xyz; vT=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
export function stoneFrag(name) {
  const d = S[name]; if (!d) throw new Error('unknown surface ' + name); const id = L(d.l), two = d.two, j = d.j;
  return /* glsl */`
#include <nib_pars>
in vec3 vP; in vec3 vN; in vec2 vT; in vec4 vC; flat in float vI;
layout(location=0) out vec4 outColor;
${surfGLSL}
${masonryGLSL}
${weatherGLSL}
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP);${d.trans ? ' if(!gl_FrontFacing) N=-N;' : ''} vec4 g=vec4(dFdx(vT),dFdy(vT)); float fw=max(max(length(g.xy),length(g.zw)),1e-5), dist=distance(cameraPosition,vP); vec2 p=vT; mat3 M=frameOf(N,vP,vT);
  Surface s=nibSurface(vP,N,cameraPosition); vec2 wp=abs(N.y)>0.6?vP.xz:vec2(dot(vP.xz,vec2(M[0].x,M[0].z)),vP.y); vec4 m1=mask(wp${d.ground ? '' : '+vI*3.7'},${d.ground ? '19.0' : '13.0'}), m2=mask(rot2(wp,0.7),4.7); float sun=1.0, ao=vC.a;
  ${d.inst ? 'p+=vec2(fract(vI*0.618),fract(vI*0.381))*5.0;' : ''}
  ${d.relief ? `
#ifdef WALL_MARCH
  if(dist<26.0&&fw<0.02){ vec3 v=vec3(dot(V,M[0]),dot(V,M[1]),max(dot(V,N),0.08)), Lt=vec3(dot(uKeyDir,M[0]),dot(uKeyDir,M[1]),dot(uKeyDir,N)); float dep=${F(d.relief)}*(1.0-smoothstep(15.0,26.0,dist)); vec2 dir=-v.xy/v.z*dep; float a=0.0, da=1.0/float(WALL_MARCH), hh=0.0, ph=1.0;
    for(int i=0;i<WALL_MARCH;i++){ hh=surf(${id},p+dir*a,g).h; if(hh>=1.0-a) break; ph=hh; a+=da; } float t0=1.0-(a-da)-ph, t1=hh-(1.0-a); a=clamp(a-da*clamp(t1/max(t0+t1,1e-4),0.0,1.0),0.0,1.0); p+=dir*a;
    if(Lt.z>0.02){ vec2 dl=Lt.xy/Lt.z*dep; float h0=surf(${id},p,g).h, oc=0.0; for(int i=1;i<5;i++){ float f=float(i)/4.0*(1.0-h0); oc=max(oc,surf(${id},p+dl*f,g).h-(h0+f)-0.02); } sun*=1.0-smoothstep(0.0,0.10,oc); } }
#endif` : ''}
  vec3 tint=${V3(d.c)}; float tone=0.0, joint=0.0; vec2 bn=vec2(0.0); vec2 q=p; float cav=1.0;
  ${j ? `Block bk=ashlar(p,uint(${name.length * 37 + 11}),vec2(${F(j[0])},${F(j[1])}),${F(j[4])}); Face fc=faceOf(bk,p,${F(j[2])},${F(j[3])},fw); q=p+fc.off; tone=fc.tone; joint=fc.joint; bn=fc.n; cav=fc.cav;` : ''}
  Tex t=${two && two[0] === d.l ? `surf2(${id},q,g,m1.r,${d.ground ? '1.5708' : '3.1416'},1.0)` : j ? `surf(${id},q,g)` : `surf2(${id},q,g,m1.r,2.2,0.83)`};
  vec3 c=tint*pat(${id},t,${F(d.k)})*(1.0+tone*${F(d.tone || 0)}); float r=t.r;
  ${two && two[0] !== d.l ? `Tex t2=surf(${L(two[0])},q*0.83+3.0,g*0.83); { float w=smoothstep(0.42,0.66,m2.r*0.6+m1.g*0.4+(t2.h-0.5)*0.12)*${F(two[1])}; c=mix(c,tint*0.92*pat(${L(two[0])},t2,0.9),w); t.n=normalize(mix(t.n,t2.n,w)); t.h=mix(t.h,t2.h,w); r=mix(r,t2.r,w); }` : ''}
  c*=mix(0.86,1.13,m1.r)*mix(0.94,1.06,m2.g);
  ${j ? 'c=mix(c,c*0.45,joint);' : ''}
  ${d.w ? `{ float up=sat(N.y*1.4), run=smoothstep(0.50,0.85,mask(wp*vec2(1.0,0.16)+2.0,3.3).r*0.6+m2.r*0.4)*(1.0-up); vec3 st=${d.stain ? V3(d.stain) : 'c*vec3(0.60,0.585,0.54)'}; float k=sat(run*0.75+(1.0-ao)*0.8+up*0.45*m1.g)*${F(d.w)}; c=mix(c,st${d.stain ? '*(0.7+0.6*t.h)' : ''},k*0.62); c=mix(c,vec3(0.075,0.068,0.058),smoothstep(0.62,0.9,(1.0-ao)*0.8+run*0.35)*${F(0.55 * d.w)}); }` : ''}
  ${d.ground ? '{ float dirt=smoothstep(0.45,0.75,m1.g*0.6+m2.r*0.4); c=mix(c,vec3(0.225,0.178,0.118)*(0.7+0.6*t.h),dirt*0.42); }' : ''}
  vec3 n=normalize(vec3(t.n.xy*${F(d.nrm ?? 0.8)}+bn*0.7,1.0));
  ${d.rui ? 'vec2 gr=p/vec2(0.118,0.102); gr.x+=0.5*mod(floor(gr.y),2.0); vec2 gf=(fract(gr)-0.5)*vec2(1.0,0.866); float gl=length(gf), lead=smoothstep(0.415-fw*3.0,0.445+fw*3.0,gl); uint gh=fHash(9u,uint(int(floor(gr.x))),uint(int(floor(gr.y)))); c=mix(vec3(0.050,0.066,0.052)*(0.7+0.6*fByte(gh,2)),vec3(0.06),lead); n=normalize(vec3((vec2(fByte(gh,0),fByte(gh,1))-0.5)*0.05+gf*0.22*(1.0-lead)*(1.0-smoothstep(0.01,0.05,fw)),1.0)); s.emissive=nibLampGlow(fract(vP.x*0.013+vP.z*0.017+floor(vP.y*0.3)*0.37),0.45)*vec3(0.2,0.17,0.10);' : ''}
  s.albedo=max(c*vC.rgb,vec3(0.003)); s.N=normalize(M*n); s.rough=clamp(${F(d.r[0])}+${F(d.r[1])}*r,0.05,1.0); s.ao=ao*cav${d.relief ? '*mix(1.0,0.55+0.45*t.h,1.0-smoothstep(0.02,0.1,fw))' : ''}; s.sunVis=sun; ${d.spec ? `s.spec=${F(d.spec)};` : ''} ${d.metal ? 's.metal=1.0;' : ''} ${d.trans ? `s.trans=${V3(d.trans)}*${d.transMul ? 's.albedo' : 'vec3(1.0)'};` : ''} ${d.lamp ? `s.emissive=nibLampGlow(fract(floor(vP.x*0.4)*0.137+floor(vP.z*0.4)*0.173+floor(vP.y*0.35)*0.37),0.34)*${V3(d.lamp)};` : ''}
  outColor=litSurface(s,cameraPosition);
}`;
}
