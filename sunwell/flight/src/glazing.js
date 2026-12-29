// Wear follows the aircraft. Footprint filtering fades fine marks before they shimmer.
export const glazing = /* glsl */`
float filmHash(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}
float filmNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(filmHash(i),filmHash(i+vec2(1,0)),f.x),
             mix(filmHash(i+vec2(0,1)),filmHash(i+1.),f.x),f.y);
}
float scour(vec2 p,float px){
  vec2 cell=floor(p*vec2(3.,12.)),q=fract(p*vec2(3.,12.))-.5;
  float r=filmHash(cell);
  float y=q.y+.53*(r-.5)+q.x*(r-.6)*.54;
  float w=max(.009,px*11.);
  return (1.-smoothstep(0.,w,abs(y)))*(.009/w)*(1.-smoothstep(.07,.46,abs(q.x)))*smoothstep(.63,.95,r);
}
// x = gasket, y = trapped sand, z = scratches, w = variation in coating
vec4 weatherPane(vec3 point,float edge,inout vec3 n){
  vec2 p=point.xy+point.z*vec2(.81,-.46);
  float px=clamp(max(length(dFdx(p)),length(dFdy(p))),.0003,.1);
  float fw=clamp(fwidth(edge)*.55,.0005,.012);
  float gasket=1.-smoothstep(.0025-fw,.0025+fw,edge);
  float veil=filmNoise(p*3.6)*.65+filmNoise(p*13.)*.35;
  float grain=mix(filmNoise(p*145.),.5,smoothstep(.002,.009,px));
  float dust=exp(-edge*44.)*(.22+.75*veil+.45*grain)+.035*veil+.35*smoothstep(.79,.95,grain);
  float marks=(scour(mat2(.96,.28,-.28,.96)*p,px)+scour(mat2(.72,-.694,.694,.72)*p,px))*(1.-smoothstep(.012,.04,px));
  vec3 ripple=vec3(veil-.5,filmNoise(p*2.8+6.)-.5,grain-.5);
  n=normalize(n+ripple*.004);
  return vec4(gasket,dust,marks,veil);
}
`;
