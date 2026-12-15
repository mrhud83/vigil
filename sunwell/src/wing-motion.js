// Shared hinge geometry in world space for the physical blades, exposure blur and sunlight.
export const HINGES = `
uniform vec4 uHover; // stroke phase, amplitude, height above the platform, shutter interval
const float deckHeight=1.285;
vec2 rotateHull(vec2 p){return mat2(-0.461073,0.887362,-0.887362,-0.461073)*p;}
vec3 hinge(int i){
  float side=i<2?1.0:-1.0, k=float(i%2);
  vec2 p=vec2(-3.2,1.4)+rotateHull(vec2(1.37*side,0.64-1.47*k));
  return vec3(p.x,(2.84-k*.10)*.88,p.y);
}
vec2 bladeDir(int i){
  return normalize(rotateHull(vec2((i<2?1.0:-1.0)*.983,i%2==0?-.174:-.196)));
}
float stroke(int i,float t){return uHover.y*sin(t+float(i%2)*2.2+float(i/2)*.19);}
vec3 rotateBlade(vec3 p,vec2 dir,float angle){
  float along=dot(p.xz,dir), c=cos(angle),s=sin(angle);
  vec2 xz=p.xz+dir*(along*(c-1.0)-p.y*s);
  return vec3(xz.x,along*s+p.y*c,xz.y);
}
`;
export const RIG = `
in float aRig;
`+HINGES+`
void animateRig(inout vec3 p,inout vec3 n){
  if(aRig==0.0)return;
  if(aRig>=2.0){
    int i=(int(aRig)-2)%4;
    vec3 h=hinge(i);vec2 axis=bladeDir(i);float angle=stroke(i,uHover.x);
    p=h+rotateBlade(p-h,axis,angle);n=rotateBlade(n,axis,angle);
  }
  p.y+=deckHeight+(aRig>0.0?uHover.z:0.0);
}
`;

// A temporal average of tapered blade silhouettes, projected onto the actual receiver height.
export const BLADE_SHADOW = HINGES+`
float movingWingSun(vec3 p){
  if(distance(p.xz,vec2(-3.2,1.4))>20.0)return 1.0;
  float coverage=0.0;
  for(int i=0;i<4;i++){
    vec3 h=hinge(i);vec2 axis=bladeDir(i);
    h.y+=deckHeight+uHover.z;
    vec2 sunSlope=uSunDir.xz/uSunDir.y;
    vec2 base=h.xz-(h.y-p.y)*sunSlope;
    float len=i%2==0?14.8:14.25;
    vec2 delta=p.xz-base;
    float span=dot(delta,axis);
    if(span<.45 || span>len+1.8 || abs(dot(delta,vec2(-axis.y,axis.x)))>2.6) continue;
    for(int j=0;j<6;j++){
      float a=stroke(i,uHover.x+((float(j)+.5)/6.0-.5)*uHover.w);
      vec2 line=axis*cos(a)-sunSlope*(sin(a)-.022);
      float t=dot(p.xz-base,line)/dot(line,line);
      float edge=length((p.xz-base)-t*line);
      float width=mix(.42,.10,clamp((t-2.)/(len-2.),0.,1.));
      coverage+=(1.-smoothstep(width-.055,width+.09,edge))*smoothstep(1.4,2.,t)*(1.-smoothstep(len-.30,len+.04,t))/6.;
    }
  }
  return 1.-clamp(coverage,0.,1.);
}
`;
