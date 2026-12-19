// Uncompressed offsets in the independently gzipped landing-craft mesh.
export const craftParts = [
  {name:'flyer',verts:50479,tris:58876,pos:0,nrm:605748,mt:807664,uv:1009580,lm:1413412,light:1817244,ldir:2221076,idx:2422992},
  {name:'glass',verts:61,tris:66,pos:3129504,nrm:3130236,mt:3130480,uv:3130724,lm:3131212,light:3131700,ldir:3132188,idx:3132432}
];

export async function loadCraft(dir) {
  const stride=320000, bytes=new Uint8Array(3133224);
  await Promise.all(Array.from({length:10},async (_,i)=>{
    const response=await fetch(dir+'/flyer-'+i+'.bin');
    if(!response.ok) throw Error('Missing landing craft geometry');
    const part=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const offset=i*stride;
    if(part.length!==Math.min(stride,bytes.length-offset)) throw Error('Incomplete landing craft geometry');
    bytes.set(part,offset);
  }));
  return bytes.buffer;
}

const c=Math.cos(-2.05), s=Math.sin(-2.05);
function ease(a,b,x) {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

function profile(x,y,z) {
  // Apply continuous station changes to the armour, glazing and window frame
  // together. Keep the blade planes and the four load-bearing feet registered.
  const body=(1-ease(1.65,2.5,Math.abs(x)))*ease(.84,1.55,y);
  const nose=ease(.75,4.54,z)*body, tail=ease(2.7,8.8,-z)*body;
  const shoulder=(1-ease(.7,2.8,Math.abs(z+.15)))*body;
  const spread=1+.19*nose+.12*shoulder-.16*tail;
  let fore=z+.41*nose-.32*tail;
  const high=ease(1.85,2.8,y);
  let up=y+.12*shoulder*high-.16*nose*high+.13*tail;
  // Broaden each cast bearing around its shaft. The taper reaches zero
  // along the actuator, keeping the blade centreline and pitch intact.
  const station=z>-.095 ? .64 : -.83;
  const shaftY=(station>0?2.84:2.74)*.88;
  const radial=Math.hypot(z-station,y-shaftY);
  const bearing=ease(.85,1.35,Math.abs(x))*(1-ease(1.72,2.3,Math.abs(x)))
               *(1-ease(.46,.69,radial));
  fore+=(z-station)*.33*bearing;
  up+=(y-shaftY)*.33*bearing;
  // Keep the slim roof whiskers close to the dorsal fairing.
  if (Math.abs(x)<.7 && z>-1.65 && z<.6 && y>3.02) up-=.68*(y-3.02);
  // The low rails under the gear have a longer footprint fore to aft.
  const foot=(1-ease(.09,.30,y))*ease(1.55,1.85,Math.abs(x));
  const centre=z>0?2.7:-2.5;
  fore+=(z-centre)*.86*foot;
  return [x*spread,up,fore];
}

export function finishCraft(geo) {
  const p=geo.attributes.position.array,n=geo.attributes.aNrm.array;
  for(let i=0;i<p.length/3;i++){
    const j=3*i,k=4*i,wx=p[j]+3.2,wz=p[j+2]-1.4;
    const x=c*wx-s*wz,y=p[j+1],z=s*wx+c*wz;
    const pt=profile(x,y,z), e=.001;
    const a=profile(x+e,y,z),b=profile(x,y+e,z),d=profile(x,y,z+e);
    for(let t=0;t<3;t++){a[t]=(a[t]-pt[t])/e;b[t]=(b[t]-pt[t])/e;d[t]=(d[t]-pt[t])/e;}
    const nx=c*n[k]-s*n[k+2],ny=n[k+1],nz=s*n[k]+c*n[k+2];
    const co=(u,v)=>nx*(b[u]*d[v]-b[v]*d[u])+ny*(d[u]*a[v]-d[v]*a[u])+nz*(a[u]*b[v]-a[v]*b[u]);
    const X=co(1,2),Y=co(2,0),Z=co(0,1),scale=127/(Math.hypot(X,Y,Z)||1);
    p[j]=-3.2+c*pt[0]+s*pt[2];p[j+1]=pt[1];p[j+2]=1.4-s*pt[0]+c*pt[2];
    n[k]=Math.round((c*X+s*Z)*scale);n[k+1]=Math.round(Y*scale);n[k+2]=Math.round((-s*X+c*Z)*scale);
  }
}
