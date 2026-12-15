// Downloads CC0 source assets from Poly Haven into raw/. Usage: node tools/fetch.mjs
import fs from 'fs'; import path from 'path';
const TEX = ['red_sandstone_wall','large_sandstone_blocks_01','mossy_sandstone','old_sandstone_02','sandstone_cracks','sandstone_blocks_08','sandstone_brick_wall_01','medieval_blocks_05','mossy_stone_wall','cliff_side','rock_face_03','mossy_rock','blue_painted_planks','wood_peeling_paint_weathered','weathered_planks','old_planks_02','rough_wood','weathered_brown_planks','rusty_metal_02','red_plaster_weathered','fabric_pattern_07','terry_cloth','bark_brown_02','coast_sand_rocks_02','brown_mud_leaves_01','worn_mossy_plasterwall','plastered_stone_wall'];
const MODELS = {island_tree_01:'1k',island_tree_02:'1k',island_tree_03:'1k',jacaranda_tree:'1k',tree_small_02:'1k',concrete_cat_statue:'2k',shrub_02:'1k',shrub_03:'1k',fern_02:'1k',wooden_lantern_01:'1k',wooden_crate_01:'1k',wooden_barrels_01:'1k',ceramic_vase_03:'1k',brass_pot_01:'1k',rock_face_01:'1k',coast_rocks_01:'1k',wooden_bucket_01:'1k',Lantern_01:'1k'};
const HDRI = ['kloofendal_48d_partly_cloudy_puresky','kloofendal_38d_partly_cloudy_puresky','qwantani_afternoon_puresky','sunflowers_puresky'];
async function get(url, file){ if(fs.existsSync(file)&&fs.statSync(file).size>0) return; fs.mkdirSync(path.dirname(file),{recursive:true});
  for(let i=0;i<4;i++){ try{ const r=await fetch(url); if(!r.ok) throw new Error(r.status); fs.writeFileSync(file,Buffer.from(await r.arrayBuffer())); return;}catch(e){ if(i==3){console.log('FAIL',url,e.message);} await new Promise(r=>setTimeout(r,1500*(i+1))); } } }
const api = async id => (await fetch('https://api.polyhaven.com/files/'+id)).json();
const meta = {};
async function info(id){ try{ const j=await (await fetch('https://api.polyhaven.com/info/'+id)).json(); meta[id]={name:j.name,authors:Object.keys(j.authors||{}),type:j.type}; }catch(e){} }
const jobs=[];
for(const id of TEX) jobs.push((async()=>{ const d=await api(id); await info(id);
  for(const [k,out] of [['Diffuse','diff'],['nor_gl','nor'],['arm','arm'],['Displacement','disp']]){ const u=d[k]?.['2k']?.jpg?.url; if(u) await get(u,`raw/tex/${id}/${out}.jpg`); else console.log('missing',id,k); } console.log('tex',id); })());
for(const [id,res] of Object.entries(MODELS)) jobs.push((async()=>{ const d=await api(id); await info(id); const g=d.gltf?.[res]?.gltf; if(!g){console.log('no gltf',id);return;}
  await get(g.url,`raw/models/${id}/${id}.gltf`); for(const [p,v] of Object.entries(g.include||{})) await get(v.url,`raw/models/${id}/${p}`); console.log('model',id); })());
for(const id of HDRI) jobs.push((async()=>{ const d=await api(id); await info(id); await get(d.hdri['2k'].hdr.url,`raw/hdri/${id}_2k.hdr`); await get(d.tonemapped.url,`raw/hdri/${id}.jpg`); console.log('hdri',id); })());
await Promise.all(jobs); fs.writeFileSync('raw/sources.json',JSON.stringify(meta,null,1)); console.log('done');
