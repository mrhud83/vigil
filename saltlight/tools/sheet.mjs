// node tools/sheet.mjs out.jpg cols a.jpg b.jpg ...  (tiles equal-size frames)
import sharp from 'sharp'; const [out,cols,...f]=process.argv.slice(2); const m=await sharp(f[0]).metadata(); const c=+cols, rows=Math.ceil(f.length/c);
await sharp({create:{width:m.width*c,height:m.height*rows,channels:3,background:'#000'}}).composite(f.map((n,i)=>({input:n,left:(i%c)*m.width,top:Math.floor(i/c)*m.height}))).jpeg({quality:86}).toFile(out);
