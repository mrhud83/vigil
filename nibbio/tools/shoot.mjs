// Headless still from any page of the project (SwiftShader, seconds per frame).
// usage: node tools/shoot.mjs <url> <out.png> [--size 960x540] [--steps 12] [--dt 0.05] [--eval "js"] [--timeout 300] [--canvas "#c"] [--gl]
// The page sets window.__ready = true (or a promise) when it can render, and window.__shoot = (steps, dt) => { render `steps` frames } (sync or async).
// --eval runs after ready and before the settle frames; it may be repeated together with the output name:  out.png is written once per --eval as out-0.png, out-1.png …
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire(import.meta.url);
let pw; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.error('playwright not found'); process.exit(1); }
const a = process.argv.slice(2), pos = [], opt = { size: '960x540', steps: '12', dt: '0.05', timeout: '300', eval: [] };
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { const k = a[i].slice(2); if (k === 'gl') opt.gl = true; else if (k === 'eval') opt.eval.push(a[++i]); else opt[k] = a[++i]; } else pos.push(a[i]); }
// positional form: url out [size] [steps] [js]
const [url, out] = pos; if (pos[2]) opt.size = pos[2]; if (pos[3]) opt.steps = pos[3]; if (pos[4]) opt.eval.push(pos[4]);
if (!url || !out) { console.error('usage: node tools/shoot.mjs <url> <out.png> [--size WxH] [--steps N] [--dt s] [--eval js]… [--timeout s] [--canvas sel]'); process.exit(1); }
const [w, h] = opt.size.split('x').map(Number), T = +opt.timeout * 1000;
const browser = await pw.chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
let bad = 0;
try {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
  page.setDefaultTimeout(T);
  page.on('console', (m) => { const t = m.type(); if (t === 'error') bad++; if (t === 'error' || t === 'warning' || opt.gl || m.text().startsWith('#')) console.log(`[${t}] ${m.text().slice(0, 3000)}`); });
  page.on('pageerror', (e) => { bad++; console.log('[pageerror] ' + (e.stack || e.message).slice(0, 1500)); });
  page.on('response', (r) => { if (r.status() >= 400) console.log(`[${r.status()}] ${r.url()}`); });
  const u = new URL(url); if (!u.searchParams.has('shoot')) u.searchParams.set('shoot', '1');
  await page.goto(u.href, { waitUntil: 'load', timeout: T });
  await page.waitForFunction(() => window.__ready && window.__shoot, null, { timeout: T, polling: 250 });
  await page.evaluate(async () => { await window.__ready; });
  const evals = opt.eval.length ? opt.eval : [null], ext = path.extname(out) || '.png', base = out.slice(0, out.length - path.extname(out).length);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  for (let k = 0; k < evals.length; k++) {
    if (evals[k]) { const r = await page.evaluate(`(async () => { ${evals[k]} })()`); if (r !== undefined) console.log(JSON.stringify(r)); }
    const t0 = Date.now(); let left = Math.max(1, +opt.steps) - 1;
    while (left > 0) { const n = Math.min(2, left); left -= n; await page.evaluate(async ([n, dt]) => { await window.__shoot(n, dt); }, [n, +opt.dt]); }
    const data = await page.evaluate(async ([dt, sel]) => {       // the last frame and the read-back share one task, so the drawing buffer is still there
      const r = window.__shoot(1, dt); if (r && r.then) await r;
      const c = sel ? document.querySelector(sel) : (window.__canvas || document.querySelector('canvas')); return c.toDataURL('image/png');
    }, [+opt.dt, opt.canvas || null]);
    const f = evals.length > 1 ? `${base}-${k}${ext}` : base + ext;
    fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64')); console.log(`${f}  ${((Date.now() - t0) / 1000 / +opt.steps).toFixed(2)} s/frame`);
  }
} finally { await browser.close(); }
process.exit(bad ? 2 : 0);
