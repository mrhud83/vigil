// Headless frame capture. node tools/shot.mjs <page+query> <out.png> [w h] [js-expression awaited before capture]
// The page must set window.__ready=true and expose window.__frame() which renders one frame synchronously.
import {createRequire} from 'module'; const {chromium}=createRequire(import.meta.url)('playwright');
const [url,out,w='1280',h='720',expr='']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});
p.on('console',m=>{const t=m.text(); if(!/GPU stall/.test(t)) console.log('[page]',t.slice(0,400));}); p.on('pageerror',e=>console.log('[pageerror]',e.message.slice(0,600)));
await p.goto('http://localhost:4180/'+url,{waitUntil:'load'});
await p.waitForFunction('window.__ready===true',null,{timeout:300000});
if(expr){ const r=await p.evaluate(`(async()=>{ ${expr} })()`); if(r!==undefined) console.log('[expr]',JSON.stringify(r)); }
const data=await p.evaluate(`(async()=>{ if(window.__frame) await window.__frame(); return document.querySelector('canvas').toDataURL('image/png'); })()`);
(await import('fs')).writeFileSync(out,Buffer.from(data.split(',')[1],'base64')); await b.close(); console.log('wrote',out);
