// raw/models -> assets/models/<id>[_lod1].glb : decimated, webp textures, meshopt-compressed.
import fs from 'fs'; import sharp from 'sharp';
import {NodeIO, Document} from '@gltf-transform/core'; import {ALL_EXTENSIONS, EXTMeshoptCompression} from '@gltf-transform/extensions';
import {flatten, joinPrimitives, weld, dedup, prune, textureCompress, meshopt, transformMesh, getSceneVertexCount} from '@gltf-transform/functions';
import {MeshoptSimplifier, MeshoptEncoder} from 'meshoptimizer';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
function rng(s){return()=>((s=Math.imul(s^(s>>>15),2246822507)^Math.imul(s^(s>>>13),3266489909),(s>>>0)/4294967296));}
function components(idx,pos){ // union find on welded positions
  const nv=pos.length/3, key=new Map(), rep=new Uint32Array(nv);
  for(let i=0;i<nv;i++){ const k=`${Math.round(pos[i*3]*2e4)},${Math.round(pos[i*3+1]*2e4)},${Math.round(pos[i*3+2]*2e4)}`; let r=key.get(k); if(r===undefined){r=i;key.set(k,i);} rep[i]=r; }
  const par=new Uint32Array(nv); for(let i=0;i<nv;i++)par[i]=i; const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
  for(let t=0;t<idx.length;t+=3){ const a=find(rep[idx[t]]),b=find(rep[idx[t+1]]),c=find(rep[idx[t+2]]); par[b]=a; par[find(c)]=a; }
  const comp=new Map(); for(let t=0;t<idx.length;t+=3){ const r=find(rep[idx[t]]); let a=comp.get(r); if(!a){a=[];comp.set(r,a);} a.push(t); } return [...comp.values()];
}
function procPrim(doc,p,o){ // o: {keep, scale, simp, err, minTris}
  let idx=p.getIndices()?Uint32Array.from(p.getIndices().getArray()):Uint32Array.from({length:p.getAttribute('POSITION').getCount()},(_, i)=>i);
  const posA=p.getAttribute('POSITION'); let pos=Float32Array.from(posA.getArray()); const before=idx.length/3;
  if(o.simp<1){ const [ni]=MeshoptSimplifier.simplify(idx,pos,3,Math.floor(idx.length*o.simp/3)*3,o.err??0.05,o.lock?['LockBorder']:[]); idx=ni; }
  if(o.keep<1||o.minTris){ const r=rng(o.seed||7); const comps=components(idx,pos); const out=[]; const moved=new Uint8Array(pos.length/3);
    for(const c of comps){ if(o.minTris&&c.length<o.minTris) continue; if(o.keep<1&&r()>o.keep) continue;
      if(o.scale&&o.scale!==1){ let cx=0,cy=0,cz=0,n=0; for(const t of c)for(let k=0;k<3;k++){const v=idx[t+k];cx+=pos[v*3];cy+=pos[v*3+1];cz+=pos[v*3+2];n++;} cx/=n;cy/=n;cz/=n;
        for(const t of c)for(let k=0;k<3;k++){const v=idx[t+k]; if(moved[v])continue; moved[v]=1; pos[v*3]=cx+(pos[v*3]-cx)*o.scale;pos[v*3+1]=cy+(pos[v*3+1]-cy)*o.scale;pos[v*3+2]=cz+(pos[v*3+2]-cz)*o.scale;} }
      for(const t of c) out.push(idx[t],idx[t+1],idx[t+2]); }
    console.log('    comps',comps.length,'avg tris',(idx.length/3/comps.length).toFixed(1)); idx=Uint32Array.from(out); }
  // compact vertices
  const remap=new Int32Array(pos.length/3).fill(-1); let n=0; for(let i=0;i<idx.length;i++){ if(remap[idx[i]]<0) remap[idx[i]]=n++; idx[i]=remap[idx[i]]; }
  for(const sem of p.listSemantics()){ const a=p.getAttribute(sem); const es=a.getElementSize(); const src=sem==='POSITION'?pos:a.getArray(); const dst=new src.constructor(n*es);
    for(let i=0;i<remap.length;i++){ const j=remap[i]; if(j>=0) for(let k=0;k<es;k++) dst[j*es+k]=src[i*es+k]; }
    p.setAttribute(sem, doc.createAccessor().setType(a.getType()).setNormalized(a.getNormalized()).setArray(dst)); }
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(idx)); console.log('   ',p.getMaterial()?.getName(),before,'->',idx.length/3); }
async function run(id,out,rule,texSize=1024){ const doc=await io.read(`raw/models/${id}/${id}.gltf`); await doc.transform(flatten());
  for(const m of doc.getRoot().listMeshes()) for(const p of m.listPrimitives()){ const name=p.getMaterial()?.getName()||''; const o=rule(name,p); if(o===null){ m.removePrimitive(p); continue;} if(o){ procPrim(doc,p,o); if(p.getIndices().getCount()<3){ m.removePrimitive(p); continue; } }
    const mat=p.getMaterial(); if(mat&&mat.getAlphaMode()==='BLEND'&&/lea/.test(name)){ mat.setAlphaMode('MASK').setAlphaCutoff(0.4); } }
  await doc.transform(prune(), dedup(), textureCompress({encoder:sharp,targetFormat:'webp',resize:[texSize,texSize],quality:80}), meshopt({encoder:MeshoptEncoder,level:'medium'}));
  fs.mkdirSync('assets/models',{recursive:true}); await io.write(`assets/models/${out}.glb`,doc); console.log(out, (fs.statSync(`assets/models/${out}.glb`).size/1e6).toFixed(2),'MB'); }
const only=process.argv[2];
const T=(leafSimp,leafKeep,leafScale,brMin,brSimp,trSimp)=>n=>/leaves/.test(n)?{simp:leafSimp,err:0.3,keep:leafKeep,scale:leafScale}:/branch/.test(n)?{simp:brSimp,err:0.05,minTris:brMin,keep:1}:{simp:trSimp,err:0.08,keep:1};
const jobs={
 island_tree_01:[['island_tree_01',T(.35,.22,1.9,40,.25,.4)],['island_tree_01_lod1',T(.25,.035,4.2,60,.08,.08),512]],
 island_tree_02:[['island_tree_02',T(.35,.28,1.75,40,.3,.4)],['island_tree_02_lod1',T(.25,.045,3.9,60,.1,.1),512]],
 island_tree_03:[['island_tree_03',T(.35,.16,2.1,40,.2,.5)],['island_tree_03_lod1',T(.25,.025,4.6,60,.06,.1),512]],
 tree_small_02:[['tree_small_02',T(.35,.13,2.3,30,.6,.5)],['tree_small_02_lod1',T(.25,.02,4.8,40,.15,.1),512]],
 jacaranda_tree:[['jacaranda_tree',T(.3,.12,2.3,60,.12,.1)],['jacaranda_tree_lod1',T(.25,.012,5.5,80,.03,.02),512]],
 concrete_cat_statue:[['cat',()=>undefined,1024]],
 shrub_02:[['shrub_02',()=>({simp:.5,err:.05,keep:1}),512]], shrub_03:[['shrub_03',()=>undefined,512]], fern_02:[['fern_02',()=>undefined,512]],
 wooden_lantern_01:[['wooden_lantern_01',()=>undefined,512]], wooden_crate_01:[['wooden_crate_01',()=>undefined,512]], wooden_barrels_01:[['wooden_barrels_01',()=>({simp:.4,err:.01,keep:1}),512]],
 ceramic_vase_03:[['ceramic_vase_03',()=>({simp:.4,err:.01,keep:1}),512]], brass_pot_01:[['brass_pot_01',()=>undefined,512]], wooden_bucket_01:[['wooden_bucket_01',()=>undefined,512]],
 Lantern_01:[['lantern_brass',()=>({simp:.25,err:.01,keep:1}),512]], rock_face_01:[['rock_face_01',()=>undefined,1024]], coast_rocks_01:[['coast_rocks_01',()=>({simp:.06,err:.02,keep:1}),1024]],
};
for(const [id,list] of Object.entries(jobs)){ if(only&&!id.includes(only)) continue; for(const [out,rule,ts] of list){ console.log(id,'->',out); await run(id,out,rule,ts); } }
