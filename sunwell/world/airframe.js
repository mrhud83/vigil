import {V,GROUP,FLAG} from './kit.js';
import {MAT} from './defs.js';
import {rod,beam} from './lib.js';

export function socket(s,lane) {
  const high=lane%2===0, rear=lane>=2;
  return [s*(high?1.06:1.61),high?3.46:2.12,(rear?-1.37:.07)+(high?.20:0)];
}

// Local Y up, Z forward. The chine is shared between the windscreen and cheek.
export function airframe(b,gear=false) {
  const {add,sub,mul,cross,norm,dot}=V;
  const paint=(t=1)=>b.mat(MAT.HULL).tint(t,t*.965,t*.89);
  const dark=(t=1)=>b.mat(MAT.MACH).tint(t);
  const mix=(a,c,t)=>add(a,mul(sub(c,a),t));
  const normal=q=>norm(cross(sub(q[1],q[0]),sub(q[q.length-1],q[0])));
  const face=(q,d)=>{ if(dot(normal(q),d)<0)q=[...q].reverse(); b.poly(q); };
  const pane=(q,d,w,roof=false)=>{
    if(dot(normal(q),d)<0)q=q.reverse();
    // Area weighting gives mirrored panes the same optical slope.
    const len=q.length;
    const n=norm(q.reduce((sum,p,i)=>add(sum,cross(p,q[(i+1)%len])),[0,0,0]));
    let prev=q;
    for(const [gap,h,t] of [[.012,.012,1.24],[w,.012,.74],[w+.012,-.014,.32],[w+.031,-.022,.12]]){
      const ring=q.map((p,i)=>{
        const u=norm(sub(q[(i+len-1)%len],p)),v=norm(sub(q[(i+1)%len],p));
        return add(add(p,mul(add(u,v),gap/Math.max(.25,1+dot(u,v)))),mul(n,h));
      });
      if(t>1 || (roof && t>.4)) paint(t*.86);else dark(t*.69);
      for(let i=0;i<len;i++){const j=(i+1)%len;b.quad(prev[i],prev[j],ring[j],ring[i]);}
      prev=ring;
    }
    b.group(GROUP.GLASS).mat(0).tint(roof?1:1.3,.94,.82).flags(FLAG.NOCAST);
    // Distance from each glass edge, including the clipped cheek corners.
    const center=mul(prev.reduce((a,p)=>add(a,p),[0,0,0]),1/len);
    const depth=Math.min(...prev.map((p,i)=>Math.abs(dot(sub(center,p),norm(cross(n,sub(prev[(i+1)%len],p)))))));
    for(let i=0;i<len;i++)b.tri(center,prev[i],prev[(i+1)%len],[n,n,n],[[depth,0],[0,0],[0,0]]);
    b.group(GROUP.OPAQUE).flags(0);
  };
  const up=[0,1,0], front=[0,0,1], down=[0,-1,0];
  // One shared profile for the three nose lights, chin and side pillars.
  const prow=[[.485,2.64,5.68],[.395,2.29,5.59],[.355,1.49,5.29],[.295,1.13,5.05]];
  // Five points per half section from ridge to keel.
  const stations=[
    [1.06,3.58,1.36,3.30,1.63,2.94,1.51,1.47,.94,1.05],
    [.32,3.74,1.19,3.46,1.71,2.94,1.52,1.40,.95,1.01],
    [-1.72,3.68,1.13,3.46,1.67,2.91,1.43,1.41,.86,1.03],
    [-2.42,3.55,1.07,3.39,1.42,2.94,1.19,1.59,.79,1.16],
    [-3.86,3.47,.74,3.32,.95,3.03,.83,1.96,.55,1.62],
    [-6.8,3.32,.40,3.23,.49,3.07,.43,2.55,.32,2.41],
    [-9.18,3.21,.19,3.16,.23,3.08,.21,2.92,.14,2.88]
  ];
  for(const s of [-1,1]){
    const side=[s,0,0], at=(x,y,z)=>[s*x,y,z];
    const rings=stations.map(([z,h,a,y,b,v,c,w,d,l])=>[at(0,h,z),at(a,y,z),at(b,v,z),at(c,w,z),at(d,l,z),at(0,l,z)]);
    for(let k=0;k<rings.length-1;k++){
      const A=rings[k],B=rings[k+1];
      for(let j=0;j<5;j++){
        const q=[A[j],A[j+1],B[j+1],B[j]],dir=[up,side,side,down,down][j];
        dark(.54);face(q,dir);
        const mid=mix(mix(q[0],q[1],.5),mix(q[2],q[3],.5),.5);
        const outer=q.map(p=>add(mix(p,mid,.018),mul(dir,.012)));
        paint([.97,.82,.69,.57,.44][j]*(1-.035*(k%2)));face(outer,dir);
      }
    }
    paint(.55);face(rings.at(-1),[0,0,-1]);
    const [T,U,W,H,I,J]=rings[0];
    const [B,C,D,E]=prow.map(([x,y,z])=>at(x,y,z));
    const A=at(0,2.675,5.68);
    const F=at(1.36,3.27,1.46),G=at(.71,1.37,4.73),K=at(1.22,1.84,3.40),L=at(1.52,3.04,1.48);
    const t=.51, ridge=at(0,3.52,1.46);
    pane([A,B,mix(B,F,t),mix(A,ridge,t)],up,.018,true);
    pane([mix(A,ridge,t),mix(B,F,t),F,ridge],up,.018,true);
    // Clipped forward corner and separate brow above each cheek light.
    const Q=mix(B,L,.088), R=mix(B,L,.86);
    pane([C,Q,R,K,G,D],side,.067);
    dark(.62);face([B,Q,C],side);
    paint(.63);face([R,L,K],side);
    paint(.84);face([B,F,L],up);face([F,U,W,L],side);face([ridge,T,U,F],up);
    paint(.62);face([L,W,H,K],side);face([K,H,I,G],side);
    paint(.56);face([D,G,E],side);face([E,G,I,at(0,1.04,4.4)],down);
    face([at(0,1.04,4.4),I,J],down);face([E,at(0,1.13,5.05),at(0,1.04,4.4)],down);
    // Shoulder armor, service panels and recessed vent banks.
    for(let k=0;k<4;k++){
      const P=socket(s,k), high=k%2===0, axis=norm([s,high?.32:0,0]);
      const along=t=>add(P,mul(axis,t));
      dark(.65);rod(b,along(-.34),along(.13),.476,28,.43);
      paint(.54);rod(b,along(.13),along(.23),.44,32,.375);
      dark(.49);b.blob(...P,.52,.455,.46,{segs:24,jitter:0,flat:false});
      for(let j=0;j<3;j++)rod(b,along(.32+.05*j),along(.35+.05*j),.345-.035*j,24);
    }
    for(let j=0;j<11;j++){
      const z=-2.64-.081*j;
      dark(.43);beam(b,at(1.36-.026*j,2.93,z),at(1.24-.026*j,2.40,z-.08),.045,.036);
    }
    paint(.69);beam(b,at(.65,3.4,-3.1),at(.16,3.22,-9.03),.082,.058);
    dark(.85);beam(b,at(.8,1.78,-3.55),at(.33,2.53,-7.32),.09,.115);
    // Light angular insignia on the solid triangular cheek pillar.
    for(let j=0;j<3;j++){
      const x=1.565-j*.008, z=1.32-j*.068;
      b.mat(MAT.HULL).tint(1.88,1.82,1.62);
      face([at(x,2.15,z),at(x,2.47-j*.052,z-.055),at(x,2.28,z+.13)],side);
    }
    dark(1.25); b.boxC(.49*s,1.05,2.34,.42,.25,3.64);
    for(let k=0;k<5;k++){
      paint(.54+.07*(k%2));b.boxC(.51*s,.93,1.03+.67*k,.46,.26,.61);
      dark(.55);b.boxC(.51*s,.83,1.03+.67*k,.39,.094,.48);
    }
    dark(.85);rod(b,at(.46,.99,3.39),at(.46,.99,4.34),.154,16);
    for(let j=0;j<3;j++)rod(b,at(.46,.99,4.06+j*.10),at(.46,.99,4.11+j*.10),.172,16);
    // Cabin lining and high-backed seats visible through the smoked glass.
    dark(.24);b.boxC(.51*s,2.28,1.10,1.03,2.29,.12);
    b.boxC(.38*s,1.32,3,.76,.11,3.46);
    b.mat(MAT.FABRIC).tint(.095);b.boxC(.44*s,2.12,2.21,.64,1.11,.25);b.boxC(.44*s,2.75,2.17,.38,.24,.20);
    dark(.43);b.boxC(.36*s,1.93,3.84,.70,.39,.50);
    if(gear){
      b.group(GROUP.DECAL);
      for(const [z,x] of [[2.7,2.3],[-2.5,2.1]]){
        const hip=at(.98,1.43,z*.22),knee=at(x,1.08,z*.78),heel=at(x,.19,z);
        dark(1);beam(b,hip,knee,.25,.26);rod(b,knee,heel,.105,16);
        rod(b,at(.96,1.22,z*.43),heel,.077,14);
        paint(.56);beam(b,at(x,1.02,z*.79),at(x,.45,z*.94),.25,.20);
        dark(.68);rod(b,at(x-.22,1.08,z*.78),at(x+.22,1.08,z*.78),.17,18);
        b.boxC(s*x,.087,z,.54,.17,1.14);b.boxC(s*x,.185,z,.37,.095,.72);
      }
      b.group(GROUP.OPAQUE);
    }
  }
  for(let i=0;i<prow.length-1;i++){
    const [w,y,z]=prow[i], [W,Y,Z]=prow[i+1];
    pane([[-w,y,z],[w,y,z],[W,Y,Z],[-W,Y,Z]],front,[.068,.073,.085][i]);
  }
  const [w,y,z]=prow[0];
  dark(.66);face([[-w,y,z],[w,y,z],[0,2.675,z]],front);
}
