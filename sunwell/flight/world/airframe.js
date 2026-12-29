import {V,GROUP,FLAG} from './kit.js?v=2';
import {MAT} from './defs.js';
import {rod,beam} from './lib.js?v=2';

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
  const steel=()=>b.mat(MAT.MACH).tint(1.93,1.85,1.69);
  const seal=()=>b.mat(MAT.BLACK).tint(.68);
  const off=(p,n,d)=>add(p,mul(n,d));
  // Recessed washer and raised hex head, shared across the service panels.
  function bolt(p,n,r=.021){
    // A planar washer and hex cap keep the smallest fixings inexpensive.
    const x=norm(cross(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),y=cross(n,x);
    const disc=(count,d,rad)=>b.poly(Array.from({length:count},(_,i)=>{
      const t=i*2*Math.PI/count;
      return off(off(off(p,n,d),x,rad*Math.cos(t)),y,rad*Math.sin(t));
    }));
    seal();disc(8,.004,r);
    steel();disc(6,.007,r*.62);
  }
  function armor(q,dir,t,fasten=false){
    if(dot(normal(q),dir)<0)q=[...q].reverse();
    const n=normal(q),center=mul(q.reduce(add),1/q.length);
    seal();face(q,dir);
    const ring=(inset,h)=>q.map(p=>off(mix(p,center,inset),n,h));
    const base=ring(.024,.004), lid=ring(.058,.019);
    for(let i=0;i<q.length;i++){
      const j=(i+1)%q.length;
      paint(t*1.28);b.quad(base[i],base[j],lid[j],lid[i]);
      if(fasten)bolt(mix(lid[i],off(center,n,.019),.19),n,.019);
    }
    paint(t);face(lid,n);
  }
  const pane=(q,d,w,roof=false)=>{
    if(dot(normal(q),d)<0)q=q.reverse();
    // Area weighting gives mirrored panes the same optical slope.
    const len=q.length;
    const n=norm(q.reduce((sum,p,i)=>add(sum,cross(p,q[(i+1)%len])),[0,0,0]));
    let prev=q;
    // A painted retainer frame, not a band of black: chamfered outer lip, a raised face split by a shallow groove,
    // a painted step and a bare machined edge down to the glass, and a thin bead of weathered rubber against it.
    // Nothing here is pure black: real rubber and shaded metal still show their colour and catch the sky.
    const rubber=()=>b.mat(MAT.FABRIC).tint(.092,.084,.074);   // albedo ~.05: weathered rubber, matte
    const kind={lip:()=>paint(1.07),face:()=>paint(.80),groove:()=>dark(.62),inner:()=>paint(.70),step:()=>paint(.58),edge:()=>dark(1.45),gasket:rubber};
    for(const [gap,h,k] of [[.012,.012,'lip'],[w*.48,.018,'face'],[w*.52,.011,'groove'],[w*.58,.016,'groove'],[w,.014,'inner'],[w+.007,-.004,'step'],[w+.014,-.011,'edge'],[w+.019,-.014,'gasket']]){
      const ring=q.map((p,i)=>{
        const u=norm(sub(q[(i+len-1)%len],p)),v=norm(sub(q[(i+1)%len],p));
        return add(add(p,mul(add(u,v),gap/Math.max(.25,1+dot(u,v)))),mul(n,h));
      });
      kind[k]();
      for(let i=0;i<len;i++){const j=(i+1)%len;b.quad(prev[i],prev[j],ring[j],ring[i]);}
      prev=ring;
    }
    // Recessed captive screws in the heavier side and nose retainers.
    if(!roof)for(let i=0;i<len;i++){
      const j=(i+1)%len, run=V.len(sub(prev[i],prev[j]));
      const count=Math.floor(run/.43+.55);
      for(let k=0;k<count;k++){
        const t=(k+.5)/count;
        bolt(off(mix(mix(q[i],q[j],t),mix(prev[i],prev[j],t),.36),n,.021),n,.013);
      }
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
  // The boom ends in a dark machined cap with a stepped lip.
  dark(.8); b.boxC(0,3.045,-9.33,.36,.3,.34); dark(.6); b.boxC(0,3.03,-9.56,.24,.18,.16);
  for(const s of [-1,1]){
    const side=[s,0,0], at=(x,y,z)=>[s*x,y,z];
    const rings=stations.map(([z,h,a,y,b,v,c,w,d,l])=>[at(0,h,z),at(a,y,z),at(b,v,z),at(c,w,z),at(d,l,z),at(0,l,z)]);
    for(let k=0;k<rings.length-1;k++){
      const A=rings[k],B=rings[k+1];
      for(let j=0;j<5;j++){
        const q=[A[j],A[j+1],B[j+1],B[j]],dir=[up,side,side,down,down][j];
        const tone=[.92,.75,.62,.49,.38][j]*(1-.062*(k%2));
        if(j===2 && k>=2){
          const h=mix(q[0],q[1],.24),l=mix(q[3],q[2],.24);
          armor([q[0],h,l,q[3]],dir,tone*.78);
          armor([h,q[1],q[2],l],dir,tone,true);
        }else armor(q,dir,tone,j===0&&k<4);
      }
    }
    paint(.55);face(rings.at(-1),[0,0,-1]);
    // Tail surfaces: a swept tailplane above and a longer canted fin below, both
    // carried past the end of the boom. Thin plate with a chamfered edge all round.
    const plate=(P,th,tone)=>{
      const n=normal(P), c=mul(P.reduce(add),.25), I=P.map(p=>mix(p,c,.07));
      for(const g of [1,-1]){
        const o=I.map(p=>off(p,n,g*th)), out=mul(n,g);
        paint(tone*(g*n[1]>0?1:.62)); face(o,out);
        paint(tone*1.12);
        for(let e=0;e<4;e++){ const f=(e+1)%4; face([P[e],P[f],o[f],o[e]],add(sub(mix(P[e],P[f],.5),c),out)); }
      }
    };
    plate([at(.31,3.15,-7.25),at(.19,3.13,-9.05),at(1.24,3.43,-10.35),at(1.02,3.37,-9.55)],.03,.88);
    plate([at(.33,2.74,-7.55),at(.15,2.93,-9.1),at(1.08,1.72,-10.75),at(.88,1.83,-9.95)],.034,.8);
    dark(.9); b.boxC(s*.2,3.14,-8.2,.1,.07,1.5); b.boxC(s*.19,2.86,-8.4,.09,.07,1.3);   // root fairings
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
    paint(.66);face([B,Q,C],side);
    paint(.63);face([R,L,K],side);
    paint(.84);face([B,F,L],up);face([F,U,W,L],side);
    // Split the cheek into a removable service hatch, a sill and a narrow intake.
    const S=mix(L,K,.32), X=mix(W,H,.29), Y=mix(H,K,.60);
    armor([L,W,X,S],side,.68);
    armor([S,X,H,Y],side,.57,true);
    armor([S,Y,K],side,.49);
    const low=mix(K,G,.67), back=mix(H,I,.62);
    armor([K,H,back,low],side,.51);
    armor([low,back,I,G],side,.38);
    const rail=mix(K,H,.88);
    dark(.38);beam(b,off(G,side,.014),off(rail,side,.02),.054,.05);
    steel();rod(b,off(G,side,.035),off(rail,side,.045),.012,7);
    // The cooling slots follow the sloping upper cap.
    const nCap=norm(cross(sub(S,L),sub(W,L)));
    const out=dot(nCap,side)<0?mul(nCap,-1):nCap;
    for(let i=0;i<6;i++){
      const t=.22+i*.102;
      const a=off(mix(mix(L,S,t),mix(W,X,t),.24),out,.026);
      const c=off(mix(mix(L,S,t),mix(W,X,t),.81),out,.026);
      seal();beam(b,a,c,.041,.02,out);
      paint(.76);beam(b,off(a,up,.018),off(c,up,.018),.013,.032,out);
    }
    // Recessed quarter-turn release on a dark escutcheon.
    const hatch=mix(mix(S,X,.43),mix(Y,H,.43),.37);
    const axisH=norm(sub(H,Y)),pin=off(hatch,side,.045);
    seal();rod(b,hatch,pin,.123,16);
    paint(.76);rod(b,pin,off(pin,side,.014),.097,16,.086);
    dark(.38);rod(b,off(pin,side,.014),off(pin,side,.018),.071,16);
    steel();beam(b,off(off(pin,side,.026),axisH,-.051),off(off(pin,side,.026),axisH,.051),.018,.022,side);
    paint(.56);face([D,G,E],side);face([E,G,I,at(0,1.04,4.4)],down);
    face([at(0,1.04,4.4),I,J],down);face([E,at(0,1.13,5.05),at(0,1.04,4.4)],down);
    // Shoulder armor, service panels and recessed vent banks.
    for(let k=0;k<4;k++){
      const P=socket(s,k), high=k%2===0, axis=norm([s,high?.32:0,0]);
      const along=t=>add(P,mul(axis,t));
      dark(.65);rod(b,along(-.34),along(.13),.476,28,.43);
      paint(.54);rod(b,along(.13),along(.23),.44,32,.375);
      // Stepped drive housings, bronze locking ring and indexed flange bolts.
      dark(.66);rod(b,along(.23),along(.36),.384,24,.35);
      paint(.82);rod(b,along(.28),along(.344),.404,32,.394);
      seal();rod(b,along(.345),along(.53),.272,24);
      steel();rod(b,along(.37),along(.394),.317,24,.306);
      dark(.68);rod(b,along(.40),along(.49),.292,24,.242);
      const radial=norm(cross(axis,front));
      for(let j=0;j<10;j++){
        const t=(j+.5)*Math.PI/5;
        const radialDir=add(mul(front,Math.cos(t)),mul(radial,Math.sin(t)));
        bolt(off(along(.344),radialDir,.361),axis,.025);
      }
      // Paired oil lines run down the fixed side of each bearing.
      for(let j=0;j<2;j++){
        const path=[off(along(.215),front,.379),off(along(.18),front,.51),
          off(along(-.11),front,.59),off(along(-.37),front,.59)].map(p=>off(p,radial,.055+j*.068));
        dark(1.05);for(let i=1;i<path.length;i++)rod(b,path[i-1],path[i],.025,7);
        steel();rod(b,path[0],mix(path[0],path[1],.57),.04,8);
      }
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
    // Small amber registration hash and inspection marks below the release.
    for(let i=0;i<7;i++){
      const p=off(off(pin,up,-.196),axisH,(i-3)*.035);
      b.mat(MAT.HULL).tint(1.49,.72,.22);
      beam(b,p,off(p,up,i===0||i===6?.055:.029),.014,.006,side);
    }
    // Bolted windscreen rails, bevelled spine cap and hinge knuckles.
    const rimNormal=norm(add(up,mul(side,.53)));
    const lip=t=>off(mix(B,L,t),rimNormal,.017);
    paint(.81);beam(b,lip(.026),lip(.99),.047,.037,rimNormal);
    for(let j=0;j<10;j++)bolt(off(lip(.065+j*.097),rimNormal,.018),rimNormal,.012);
    for(const t of [.18,.71]){
      dark(.66);rod(b,lip(t),lip(t+.072),.045,12);
      for(let i=0;i<3;i++){steel();rod(b,lip(t+i*.032),lip(t+i*.032+.006),.048,12);}
    }
    armor([ridge,T,U,F],up,.84);
    dark(1.25); b.boxC(.49*s,1.05,2.34,.42,.25,3.64);
    for(let k=0;k<5;k++){
      paint(.54+.07*(k%2));b.boxC(.51*s,.93,1.03+.67*k,.46,.26,.61);
      const z=1.03+.67*k;
      dark(.55);b.boxC(.51*s,.83,z,.39,.094,.48);
      seal();b.boxC(.742*s,.926,z,.014,.147,.49);
      paint(.49);b.boxC(.753*s,.926,z,.018,.109,.44);
      for(const d of [-.17,.17])bolt(at(.762,.926,z+d),side,.026);
      dark(.55);b.boxC(.51*s,1.03,z-.28,.49,.22,.044);
    }
    for(let i=0;i<2;i++){
      const feed=z=>at(.78,1.08+i*.074,z);
      dark(1.25);rod(b,feed(.76),feed(3.91),.03,9);
      for(let j=0;j<5;j++){
        const z=.79+.67*j;
        paint(.78);rod(b,feed(z),feed(z+.046),.044,8);
        dark(.49);beam(b,feed(z),at(.63,1.08+i*.074,z),.036,.065);
      }
    }
    dark(.85);rod(b,at(.46,.99,3.39),at(.46,.99,4.34),.154,16);
    for(let j=0;j<3;j++)rod(b,at(.46,.99,4.06+j*.10),at(.46,.99,4.11+j*.10),.172,16);
    // Cabin lining and high-backed seats visible through the smoked glass.
    dark(.24);b.boxC(.51*s,2.16,1.10,1.03,2.04,.12);
    b.boxC(.38*s,1.32,3,.76,.11,3.46);
    b.mat(MAT.FABRIC).tint(.095);b.boxC(.44*s,2.12,2.21,.64,1.11,.25);b.boxC(.44*s,2.75,2.17,.38,.24,.20);
    dark(.43);b.boxC(.36*s,1.93,3.84,.70,.39,.50);
    if(gear){
      b.group(GROUP.DECAL);
      for(const [z,x] of [[2.7,2.3],[-2.5,2.1]]){
        // A jointed, insect-like leg: the thigh reaches out and up to a knee carried above the hip, a slim
        // two-stage shin drops to the ankle, and the foot is a long sand shoe turned up at both ends.
        const hip=at(.98,1.40,z*.22),knee=at(x+.16,1.50,z*.80),ankle=at(x,.33,z);
        const along=t=>mix(knee,ankle,t);
        const axis=norm(cross(sub(knee,hip),sub(ankle,knee))), back=norm(cross(axis,sub(ankle,knee)));
        // thigh: a deep narrow arm with a cover plate, and a tension brace slung beneath it
        dark(1);beam(b,hip,knee,.15,.23);
        paint(.56);beam(b,off(mix(hip,knee,.14),up,.125),off(mix(hip,knee,.80),up,.125),.165,.03);
        dark(.8);rod(b,at(.95,1.10,z*.20),off(mix(hip,knee,.74),up,-.14),.036,8);
        for(const t of [.3,.52,.74])bolt(off(off(mix(hip,knee,t),up,.02),axis,.078),axis,.022);
        // knee: a drum on the hinge line, capped in steel on both faces
        dark(.68);rod(b,off(knee,axis,-.16),off(knee,axis,.16),.15,20);
        for(const g of [1,-1]){
          const face=mul(axis,g), cap=off(knee,face,.16);
          steel();rod(b,cap,off(cap,face,.028),.112,16,.088);
          bolt(off(cap,face,.028),face,.06);
        }
        // shin: dark outer sleeve, bright inner rod, clamp rings, and a scissor link that keeps the foot square
        const sleeve=along(.56);
        dark(.72);rod(b,knee,sleeve,.082,14);
        for(const t of [.10,.50]){paint(.77);rod(b,along(t),along(t+.045),.102,14);}
        steel();rod(b,sleeve,ankle,.05,12);
        const apex=off(along(.75),back,.21);
        dark(.6);beam(b,along(.55),apex,.052,.034,axis);beam(b,apex,along(.94),.052,.034,axis);
        steel();rod(b,off(apex,axis,-.045),off(apex,axis,.045),.026,8);
        // retraction ram from the keel to the upper shin
        const ram=at(.96,1.22,z*.43), grip=along(.30);
        dark(.72);rod(b,ram,mix(ram,grip,.58),.074,12);
        for(const t of [.08,.52]){paint(.77);rod(b,mix(ram,grip,t),mix(ram,grip,t+.04),.09,12);}
        steel();rod(b,mix(ram,grip,.56),grip,.044,12);
        // ankle: a pin through two cheeks standing on the shoe
        dark(.65);rod(b,off(ankle,side,-.17),off(ankle,side,.17),.082,14);
        bolt(off(ankle,side,.17),side,.045);bolt(off(ankle,side,-.17),mul(side,-1),.045);
        for(const g of [-1,1]){dark(.8);b.boxC(s*x+g*.125,.23,z,.04,.27,.24);}
        // sand shoe: rubber sole, plated top, a stiffening spine, toe and heel turned up, and two trim rods to the shin
        seal();b.boxC(s*x,.03,z,.50,.06,.90);
        beam(b,at(x,.03,z+.43),at(x,.155,z+.67),.50,.055);beam(b,at(x,.03,z-.43),at(x,.125,z-.61),.50,.055);
        paint(.62);b.boxC(s*x,.083,z,.42,.046,.80);
        dark(.7);b.boxC(s*x,.135,z,.10,.06,.64);
        steel();rod(b,along(.90),at(x,.14,z+.36),.016,6);rod(b,along(.90),at(x,.14,z-.36),.016,6);
      }
      b.group(GROUP.OPAQUE);
    }
  }
  for(let i=0;i<prow.length-1;i++){
    const [w,y,z]=prow[i], [W,Y,Z]=prow[i+1];
    pane([[-w,y,z],[w,y,z],[W,Y,Z],[-W,Y,Z]],front,[.068,.073,.085][i]);
  }
  const [w,y,z]=prow[0];
  paint(.7);face([[-w,y,z],[w,y,z],[0,2.675,z]],front);
}

// Bake diffuse visibility once per rigid assembly. A temporary 5 cm grid
// lets both renderers reuse the same occlusion without per-frame ray casts.
export function visibility({pos:p,nrm:n,idx}){
  const count=p.length/3, size=[0,0,0], lo=[Infinity,Infinity,Infinity];
  const v=new Float32Array(p.length), ao=new Float32Array(count);
  for(let i=0;i<p.length;i++)lo[i%3]=Math.min(lo[i%3],p[i]);
  for(let i=0;i<p.length;i++){
    v[i]=(p[i]-lo[i%3])*20+12;
    size[i%3]=Math.max(size[i%3],Math.ceil(v[i])+13);
  }
  const w=size[0],plane=w*size[1], grid=new Uint8Array(plane*size[2]);
  for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const x=v[a],y=v[a+1],z=v[a+2];
    const dx=v[b]-x,dy=v[b+1]-y,dz=v[b+2]-z;
    const ex=v[c]-x,ey=v[c+1]-y,ez=v[c+2]-z;
    const m=Math.ceil(1.25*Math.max(1,Math.hypot(dx,dy,dz),Math.hypot(ex,ey,ez)));
    for(let j=0;j<=m;j++)for(let k=0;k<=m-j;k++){
      const u=j/m,t=k/m;
      grid[Math.floor(x+u*dx+t*ex)+w*Math.floor(y+u*dy+t*ey)+plane*Math.floor(z+u*dz+t*ez)]=1;
    }
  }
  const rays=Array.from({length:26},(_,i)=>{
    const h=(i+.5)/13-1,r=Math.sqrt(1-h*h);
    return [r*Math.cos(i*2.39996),h,r*Math.sin(i*2.39996)];
  });
  for(let i=0;i<count;i++){
    const j=i*3,nx=n[j],ny=n[j+1],nz=n[j+2];
    const x=v[j]+1.28*nx,y=v[j+1]+1.28*ny,z=v[j+2]+1.28*nz;
    let sum=0,blocked=0;
    for(let k=0;k<rays.length;k++){
      const d=rays[k],weight=nx*d[0]+ny*d[1]+nz*d[2];
      if(weight<.08)continue;
      sum+=weight;
      for(let l=1;l<=10;l++){
        if(grid[Math.floor(x+l*d[0])+w*Math.floor(y+l*d[1])+plane*Math.floor(z+l*d[2])]){
          blocked+=weight*(1-l*.074);break;
        }
      }
    }
    ao[i]=1-.91*blocked/Math.max(.01,sum);
  }
  return ao;
}
