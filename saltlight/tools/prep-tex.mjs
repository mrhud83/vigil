// raw/tex -> assets/tex/<id>_{d,n,a}.webp (+ small set in assets/tex_s for phones)
import fs from 'fs'; import sharp from 'sharp';
const HERO = new Set(['red_sandstone_wall','large_sandstone_blocks_01','old_sandstone_02','blue_painted_planks','wood_peeling_paint_weathered','cliff_side']);
fs.mkdirSync('assets/tex',{recursive:true}); fs.mkdirSync('assets/tex_s',{recursive:true});
const means={};
for(const id of fs.readdirSync('raw/tex')){ const big=HERO.has(id)?2048:1024;
  for(const [src,k,q] of [['diff','d',80],['nor','n',84],['arm','a',76]]){ const f=`raw/tex/${id}/${src}.jpg`; if(!fs.existsSync(f)) continue;
    const o=`assets/tex/${id}_${k}.webp`; if(!fs.existsSync(o)) await sharp(f).resize(big,big).webp({quality:q}).toFile(o);
    const s=`assets/tex_s/${id}_${k}.webp`; if(!fs.existsSync(s)) await sharp(f).resize(512,512).webp({quality:q-4}).toFile(s);
    if(k=='d'){ const {channels}=await sharp(f).stats(); means[id]=channels.slice(0,3).map(c=>+(Math.pow(c.mean/255,2.2)).toFixed(3)); } }
  // height -> used by builder for parallax, keep small grayscale
  const h=`raw/tex/${id}/disp.jpg`; if(fs.existsSync(h)){ const o=`assets/tex/${id}_h.webp`; if(!fs.existsSync(o)) await sharp(h).resize(512,512).greyscale().webp({quality:70}).toFile(o); }
}
fs.writeFileSync('assets/tex/means.json',JSON.stringify(means)); console.log(means);
