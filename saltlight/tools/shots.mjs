// Several captures in one page load. node tools/shots.mjs "<page?query>" w h name1 "expr1" name2 "expr2" ...
import {createRequire} from 'module'; import fs from 'fs'; const {chromium}=createRequire(import.meta.url)('playwright');
const [url,w,h,...rest]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});
p.on('console',m=>{const t=m.text(); if(!/GPU stall/.test(t)) console.log('[page]',t.slice(0,400));}); p.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,600)));
await p.goto('http://localhost:4180/'+url,{waitUntil:'load'}); await p.waitForFunction('window.__ready===true',null,{timeout:300000});
for(let i=0;i<rest.length;i+=2){ const data=await p.evaluate(`(async()=>{ const r=await (async()=>{ ${rest[i+1]} })(); if(r!==undefined) console.log(JSON.stringify(r)); return document.querySelector('canvas').toDataURL('image/jpeg',0.9); })()`); fs.writeFileSync(`shots/${rest[i]}.jpg`,Buffer.from(data.split(',')[1],'base64')); }
await b.close();
