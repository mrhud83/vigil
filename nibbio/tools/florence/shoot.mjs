// node tools/florence/shoot.mjs views.json outdir [query]   views: [{name,pos,at,fov,az,el,lod,box}]
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [, , vf, out, q = ''] = process.argv, views = JSON.parse(fs.readFileSync(vf)); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) console.log('[page]', m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('[pageerror]', e.message));
await p.goto(`http://localhost:8106/dev-florence.html?bench=1&${q}`); await p.waitForFunction('window.ready', null, { timeout: 120000 });
for (const v of views) { const t = Date.now(), s = await p.evaluate(v => window.shot(v), v); fs.writeFileSync(`${out}/${v.name}.jpg`, Buffer.from(s.url.split(',')[1], 'base64')); console.log(v.name, s.info.triangles, 'tris', s.info.calls, 'calls', Date.now() - t, 'ms'); }
await b.close();
