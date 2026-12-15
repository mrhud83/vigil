import {makeWorld, makeCollision, lagoonEdge} from '../world/layout.js';
const {BAYS}=await import('../world/bays_stub.js'); const W=makeWorld(BAYS); const col=makeCollision(W.colliders);
const g=2,x0=-340,z0=-430,gw=340,gh=350; const par=new Int32Array(gw*gh).fill(-2); const q=[[170,(186-z0)/g|0]]; par[q[0][1]*gw+q[0][0]]=-1; let head=0;
while(head<q.length){ const [i,j]=q[head++]; const x=x0+i*g+1,z=z0+j*g+1; if(z>-105&&(Math.abs(x)>240||z>212)){ let k=j*gw+i,n=0; const out=[]; while(k>=0){ if(n++%6==0) out.push([x0+(k%gw)*g+1,z0+((k/gw)|0)*g+1]); k=par[k]; } console.log('leak path',JSON.stringify(out.reverse())); process.exit(); }
 for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){ if(a<0||b<0||a>=gw||b>=gh||par[b*gw+a]!==-2)continue; const X=x0+a*g+1,Z=z0+b*g+1; if(col.dist(X,Z)<1.3||lagoonEdge(X,Z)>0.05){par[b*gw+a]=-3;continue;} par[b*gw+a]=j*gw+i; q.push([a,b]); } }
console.log('no leak; reachable',q.length);
