// Masonry drawn from numbers, faced with photographs: blocks with their own tone and their own piece of the photograph, joints, worn edges.
export const masonryGLSL = /* glsl */`
struct Block { vec2 d; vec2 c; uint h; vec2 half_; };      // d: distance to the nearest joint across and up (m), c: centre, h: hash of this block
Block ashlar(vec2 p, uint seed, vec2 size, float jit){
  float k0=floor(p.y/size.y), y0=0.0, y1=0.0, k=k0;
  for(int i=-1;i<2;i++){ float q=k0+float(i); float a=(q+(fByte(fHash(seed,uint(int(q)),71u),0)-0.5)*jit)*size.y, b=(q+1.0+(fByte(fHash(seed,uint(int(q)+1),71u),0)-0.5)*jit)*size.y; if(p.y>=a&&p.y<b){ k=q; y0=a; y1=b; } }
  uint hr=fHash(seed,uint(int(k)),72u); float w=size.x*mix(0.85,1.2,fByte(hr,1)), o=fByte(hr,0)*w, x=(p.x+o)/w, j0=floor(x), x0=0.0, x1=w, j=j0;
  for(int i=-1;i<2;i++){ float q=j0+float(i); float a=(q+(fByte(fHash(hr,uint(int(q)),73u),0)-0.5)*0.62)*w-o, b=(q+1.0+(fByte(fHash(hr,uint(int(q)+1),73u),0)-0.5)*0.62)*w-o; if(p.x>=a&&p.x<b){ j=q; x0=a; x1=b; } }
  Block B; B.d=vec2(min(p.x-x0,x1-p.x),min(p.y-y0,y1-p.y)); B.c=0.5*vec2(x0+x1,y0+y1); B.half_=0.5*vec2(x1-x0,y1-y0); B.h=fHash(hr,uint(int(j)),74u); return B; }
// face of a block. joint: width in m, bevel: worn rounding in m, relief: how far the face stands out. Returns colour multiplier, writes normal tilt and cavity
struct Face { vec2 n; float joint; float tone; float cav; vec2 off; };
Face faceOf(Block b, vec2 p, float joint, float bevel, float fw){
  Face f; float dx=b.d.x-joint*0.5, dy=b.d.y-joint*0.5, d=min(dx,dy); float vis=1.0-smoothstep(joint*1.5,joint*6.0,fw), a=max(fw*0.8,0.0015);
  f.joint=(1.0-smoothstep(-a,a,d))*mix(joint/(joint+fw*1.5),1.0,vis); f.tone=(fByte(b.h,0)-0.5)*2.0; f.off=vec2(fByte(b.h,1),fByte(b.h,2))*7.0+vec2(fByte(b.h,3))*3.0;
  float bx=1.0-smoothstep(0.0,bevel,dx), by=1.0-smoothstep(0.0,bevel,dy), v2=1.0-smoothstep(bevel*0.6,bevel*2.5,fw); vec2 s=sign(p-b.c); f.n=vec2(s.x*bx*bx,s.y*by*by)*0.9*v2*(1.0-f.joint); f.cav=1.0-0.55*f.joint; return f; }
`;
export const weatherGLSL = /* glsl */`
// rising damp: dark and slightly green at the foot, a pale tide line of salts above it. y = height over the ground
vec3 damp(vec3 c, float y, float nz, float amount, inout float rough){ float top=0.55+1.5*nz, w=(1.0-smoothstep(top*0.45,top,y))*amount, salt=exp(-pow((y-top*1.05)/0.16,2.0))*amount; 
  c=mix(c,c*vec3(0.50,0.51,0.44),w); c=mix(c,vec3(0.50,0.48,0.42),salt*0.22*smoothstep(0.35,0.7,nz)); rough=mix(rough,0.72,w*0.6); return c; }
`;
