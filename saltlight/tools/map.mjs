import sharp from 'sharp'; import {makeWorld, makeCollision, DISCOVERIES, lagoonEdge} from '../world/layout.js';
const {BAYS}=await import(process.argv[2]||'../world/bays_stub.js'); const W=makeWorld(BAYS); const col=makeCollision(W.colliders);
const x0=-340,z0=-430,sc=2,w=680*sc,h=700*sc; const px=Buffer.alloc(w*h*3);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){ const x=x0+i/sc,z=z0+j/sc,d=col.dist(x,z); const o=(j*w+i)*3; const c=d<0?[150,110,70]:[30+Math.min(d,8)*6,70+Math.min(d,8)*8,90]; px[o]=c[0];px[o+1]=c[1];px[o+2]=c[2]; }
const dot=(x,z,r,c)=>{ for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){ if(i*i+j*j>r*r)continue; const X=Math.round((x-x0)*sc)+i,Z=Math.round((z-z0)*sc)+j; if(X<0||Z<0||X>=w||Z>=h)continue; const o=(Z*w+X)*3; px[o]=c[0];px[o+1]=c[1];px[o+2]=c[2]; } };
for(const p of W.pillars) dot(p.x,p.z,Math.round(p.r*sc),p.far?[90,90,100]:[120,100,90]);
for(const t of W.trees) dot(t.x,t.z,Math.round(1.5*t.s*sc),[40,150,50]); for(const d of DISCOVERIES) dot(d.x,d.z,4,[255,230,60]); for(const l of W.lanterns) dot(l.x,l.z,2,[255,120,255]);
for(const b of W.blocks) if(b.ornate[0]) for(let s=0;s<b.W;s+=0.5) dot(b.c0[0]+b.d[0]*s,b.c0[1]+b.d[1]*s,1,[255,255,255]);
await sharp(px,{raw:{width:w,height:h,channels:3}}).png().toFile('shots/map.png');
// flood fill from the start: where can the boat go?
{ const g=4, gw=Math.ceil(680/g), gh=Math.ceil(700/g), seen=new Uint8Array(gw*gh), q=[[Math.floor((0-x0)/g),Math.floor((186-z0)/g)]]; let leak=0,cnt=0;
  while(q.length){ const [i,j]=q.pop(); if(i<0||j<0||i>=gw||j>=gh||seen[j*gw+i])continue; const x=x0+i*g+2,z=z0+j*g+2; if(col.dist(x,z)<1.3||lagoonEdge(x,z)>0.05)continue; seen[j*gw+i]=1; cnt++; if(z>-105&&(Math.abs(x)>240||z>212)) {leak++; dot(x,z,4,[255,0,0]);} q.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]); }
  console.log('reachable cells',cnt,'LEAKS',leak); await sharp(px,{raw:{width:w,height:h,channels:3}}).png().toFile('shots/map.png'); }
let n=0; for(const k in W.inst) n+=W.inst[k].length; console.log('blocks',W.blocks.length,'instances',n,'boxes',W.boxes.length,'trees',W.trees.length,'pillars',W.pillars.length,'colliders',W.colliders.length);
