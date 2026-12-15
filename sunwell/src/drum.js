// A curved lining in front of the original four passages. The underside of
// each lintel and its short returns are visible when walking into a bay.
import { H, MAT } from '../world/defs.js';
import { stoneMesh } from './stone-mesh.js';
import { shapeRoof } from './roof-profile.js';

export function buildDrum(colliders) {
  const pos=[], nrm=[], uv=[], mt=[], idx=[];
  const radius=81, step=Math.PI/360, bottom=H.Y_FLOOR;
  const polar=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
  const quad=(points, normals, coords, tone) => {
    const start=pos.length/3;
    for(let i=0;i<4;i++){
      pos.push(...points[i]); nrm.push(...normals[i].map(x=>Math.round(127*x)),0);
      uv.push(...coords[i]);
      mt.push(MAT.SMOOTH,Math.round(tone*128),Math.round(tone*124),Math.round(tone*116));
    }
    idx.push(start,start+1,start+2,start,start+2,start+3);
  };
  function face(r,a,b,lo,hi,tone) {
    const u=[a,b,b,a], v=[lo,lo,hi,hi];
    quad(u.map((t,i)=>polar(r,t,v[i])),u.map(t=>[-Math.cos(t),0,-Math.sin(t)]),
      u.map((t,i)=>[t*r,v[i]]),tone);
  }
  function soffit(r,back,a,b,y) {
    const pts=[polar(r,b,y),polar(r,a,y),polar(back,a,y),polar(back,b,y)];
    quad(pts,pts.map(()=>[0,-1,0]),pts.map(p=>[p[0],p[2]]),.67);
  }
  // Follow the curved front with narrow box colliders
  // leaving the full entrance width free below every lintel.
  function solid(a,b,r,y0,y1) {
    const corners=[polar(r,a,0),polar(r,b,0),polar(r+.45,a,0),polar(r+.45,b,0)];
    const xs=corners.map(p=>p[0]), zs=corners.map(p=>p[2]);
    colliders.push([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),y0,y1]);
  }
  function section(i){
    const a=(i+.5)*step, quadrant=Math.round(a/(Math.PI/2));
    const offset=a-quadrant*Math.PI/2, south=(quadrant%4)===3;
    const portal = south ? offset>-.48 && offset<.35 : Math.abs(offset)<.16;
    return { lo:portal ? (south?5.5:6.3) : bottom, r:radius };
  }
  for(let i=0;i<720;i++){
    const a=i*step,b=a+step,{lo,r}=section(i);
    face(r,a,b,Math.max(6.6,lo),23,.81);
    if(lo<6.6) {
      // A long recessed horizontal joint separates the plinth from the upper pour.
      face(r,a,b,lo,6.39,.83);
      face(r+.11,a,b,6.39,6.52,.66);
      soffit(r,r+.11,a,b,6.52);
      face(r,a,b,6.52,6.60,.80);
    }
    if(lo>bottom) soffit(r,90.3,a,b,lo);
    if(i%4===0 || section(i-1).lo!==lo) {
      let end=i+1;
      while(end%4!==0 && section(end).lo===lo) end++;
      solid(a,end*step,r,lo,22);
    }
    const prev=section((i+719)%720);
    if(prev.lo!==lo){
      const tangent=[-Math.sin(a),0,Math.cos(a)];
      const y=Math.max(lo,prev.lo);
      let p=[polar(r,a,bottom),polar(90.3,a,bottom),polar(90.3,a,y),polar(r,a,y)];
      const sign=lo>prev.lo?1:-1;
      if(sign<0)p.reverse();
      quad(p,p.map(()=>tangent.map(v=>v*sign)),p.map(v=>[Math.hypot(v[0],v[2]),v[1]]),.68);
    }
  }
  // The east gallery turns behind one full-height abutment. Its broad side
  // catches reflected sand light; the east passage remains open to the south.
  const footprint=[[61,3],[84,3],[84,46],[61,46]];
  for(let i=0;i<4;i++) {
    const [x,z]=footprint[i], [xx,zz]=footprint[(i+1)%4];
    const dx=xx-x, dz=zz-z, width=Math.hypot(dx,dz);
    const normal=[dz/width,0,-dx/width];
    const pts=[[x,bottom,z],[x,24,z],[xx,24,zz],[xx,bottom,zz]];
    quad(pts,pts.map(()=>normal),[[0,bottom],[0,24],[width,24],[width,bottom]],.70);
  }
  colliders.push([61,3,84,46,bottom,24]);
  const mesh=stoneMesh(pos,nrm,uv,mt,idx,[.26,.22,.19,1]);
  shapeRoof(mesh);
  return mesh;
}
