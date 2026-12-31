// Records film shots frame by frame. usage: node tools/cine/shoot.mjs <still|clip> [shot ...] [--tall] [--scale .5] [--subs 16] [--fps 24] [--out dir] [--at 0,.5,1] [--grade look]
// Needs playwright-core and ffmpeg: PLAYWRIGHT=/path/to/playwright-core FFMPEG=/path/to/ffmpeg. On a Mac it uses the installed Chrome and the real graphics chip.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
import { filter, writeLut } from './grade.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), opt = {}, names = [];
for (let i = 0; i < args.length; i++) { if (args[i] === '--tall') opt.tall = true; else if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else names.push(args[i]); }
const mode = names.shift() ?? 'still', fps = +(opt.fps ?? 24), subs = +(opt.subs ?? 16), scale = +(opt.scale ?? 1), out = path.resolve(opt.out ?? 'film'), FF = process.env.FFMPEG ?? 'ffmpeg';
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright'); fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
let sink = null;
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { const c = []; q.on('data', (d) => c.push(d)); q.on('end', async () => { try { await sink(Buffer.concat(c)); r.end('ok'); } catch (e) { r.writeHead(500); r.end(String(e)); } }); return; }
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(root + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': types[path.extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); });
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const mac = process.platform === 'darwin', b = await pw.chromium.launch(mac ? { channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : { headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(0);
page.on('pageerror', (e) => console.log('page error:', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
const base = process.env.STAGE ?? 'cine.html';
const run = (a) => { const p = spawn(FF, ['-v', 'error', '-y', ...a], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise((ok, no) => p.on('close', (c) => c ? no(new Error('ffmpeg stopped with ' + c)) : ok())); done.catch(() => {}); return { p, done }; };
try {
  await page.goto(`http://127.0.0.1:${srv.address().port}/${base}`); await page.waitForFunction(() => window.__cineReady);
  const all = await page.evaluate(() => Object.keys(window.__cine.SHOTS)), list = names.length ? names : all;
  for (const n of list) {
    const t0 = Date.now(), tag = `${n}${opt.tall ? '-phone' : '-wide'}`, info = await page.evaluate(([n, o]) => window.__cine.open(n, o), [n, { tall: !!opt.tall, scale }]), look = opt.grade ?? await page.evaluate((n) => window.__cine.SHOTS[n].look ?? window.__cine.SHOTS[n].time, n);
    const inp = ['-f', 'rawvideo', '-pix_fmt', 'rgba64le', '-video_size', `${info.w}x${info.h}`, '-framerate', String(fps), '-i', '-'], bytes = info.w * info.h * 8;
    const put = (p) => (d) => { if (d.length !== bytes) throw new Error(`frame is ${d.length} bytes, expected ${bytes}`); return new Promise((ok, no) => p.stdin.write(d, (e) => e ? no(e) : ok())); };
    const lut = path.join(os.tmpdir(), `leo-${process.pid}-${look}.cube`); writeLut(lut, look);
    if (mode === 'still') for (const u of String(opt.at ?? '0,.33,.66,1').split(',').map(Number)) {
      const i = Math.round(u * (info.seconds * fps - 1)), f = run([...inp, '-vf', filter(look, lut, info.w), '-frames:v', '1', '-pix_fmt', 'rgb48be', path.join(out, `${tag}_${u}.png`)]); sink = put(f.p);
      await page.evaluate((i) => window.__cine.settle(i), i / fps); await page.evaluate(([i, o]) => window.__cine.post(i, o), [i, { fps, subs }]); f.p.stdin.end(); await f.done;
    } else {   // a flat 10-bit master to grade again later, and the graded file for the site
      const N = opt.frames ? +opt.frames : Math.round(info.seconds * fps), master = path.join(out, `${tag} master.mov`), f = run([...inp, '-c:v', 'prores_ks', '-profile:v', '4', '-pix_fmt', 'yuv444p10le', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vendor', 'apl0', master]); sink = put(f.p);
      for (let i = 0; i < N; i++) { await page.evaluate(([i, o]) => window.__cine.post(i, o), [i, { fps, subs }]); if (i % 24 === 23) console.log(n, i + 1, 'of', N, ((Date.now() - t0) / 1000 / (i + 1)).toFixed(2) + ' s a frame'); }
      f.p.stdin.end(); await f.done;
      const g = run(['-i', master, '-vf', filter(look, lut, info.w, 'yuv420p'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(out, `${tag}.mp4`)]); g.p.stdin.end(); await g.done;
    }
    fs.rmSync(lut, { force: true }); console.log(tag, 'done in', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
} finally { await b.close(); srv.close(); }
