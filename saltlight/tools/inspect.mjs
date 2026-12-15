import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for(const f of process.argv.slice(2)){ const d=await io.read(f); const r=d.getRoot(); let tot=0; const rows=[];
 for(const m of r.listMeshes()) for(const p of m.listPrimitives()){ const n=(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3; tot+=n; const pos=p.getAttribute('POSITION'); const mn=pos.getMin([]),mx=pos.getMax([]); const mat=p.getMaterial(); rows.push(`  ${m.getName()} tris=${n|0} mat=${mat?.getName()} alpha=${mat?.getAlphaMode()} ds=${mat?.getDoubleSided()} bb=${mn.map(v=>v.toFixed(1))}..${mx.map(v=>v.toFixed(1))}`); }
 console.log(f.split('/').pop(), 'tris', tot|0, 'nodes', r.listNodes().length); console.log(rows.slice(0,8).join('\n')); }
