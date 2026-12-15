// Offline measurement of the synthesized soundscape. node tools/audio-test.mjs [--json] [scenario...]
// Needs: node tools/bundle.mjs src/audiotest.js dist/audiotest.js --dev  and the static server on :4180 (started here if down).
import { spawn, execSync } from 'child_process';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')); }

const PORT = 4180, URL = `http://localhost:${PORT}/audiotest.html`;
let server = null;
const up = async () => { try { return (await fetch(URL)).ok; } catch { return false; } };
if (!(await up())) { server = spawn('node', ['tools/serve.mjs', String(PORT), '.'], { cwd: root, stdio: 'ignore' }); for (let i = 0; i < 40 && !(await up()); i++) await new Promise((r) => setTimeout(r, 100)); }
execSync('node tools/bundle.mjs src/audiotest.js dist/audiotest.js --dev', { cwd: root, stdio: 'ignore' });

const args = process.argv.slice(2), json = args.includes('--json'), only = args.filter((a) => !a.startsWith('--'));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForFunction('window.__ready===true', null, { timeout: 30000 });

const fails = [];
const pad = (s, n) => String(s).padEnd(n), lp = (s, n) => String(s).padStart(n);
let res;
if (args.includes('--layers')) { for (const n of only) console.log(n, JSON.stringify(await page.evaluate((n) => window.__audiotest.layers(n), n))); await browser.close(); process.exit(0); }
if (only.length) { res = { scenarios: [] }; for (const n of only) res.scenarios.push(await page.evaluate((n) => window.__audiotest.runScenario(n), n)); }
else res = await page.evaluate(() => window.__audiotest.runAll());
const live = only.length ? null : await page.evaluate(() => window.__audiotest.liveSmoke(6));
await browser.close(); if (server) server.kill();

if (json) console.log(JSON.stringify({ ...res, live, errors }, null, 1));
else {
  console.log('\nscenario       peak   rms  crest  LUFS  centroid   <120  120-500 500-2k  2k-8k   >8k      DC   nan silent  p10/p50/p90 (400ms rms)  nodes max/end');
  for (const s of res.scenarios) console.log(pad(s.name, 13), lp(s.peak_dB, 5), lp(s.rms_dB, 5), lp(s.crest_dB, 5), lp(s.lufs, 6), lp(s.centroid_Hz, 7), ' ', s.bands_dB.map((b) => lp(b, 6)).join(' '), lp(s.dc, 8), lp(s.nan, 4), lp(s.silent_windows, 6), ' ', lp([s.win_p10_dB, s.win_p50_dB, s.win_p90_dB].join('/'), 20), ' ', lp(s.nodes_max + '/' + s.nodes_end, 7));
  if (res.eventLevels) {
    console.log(`\nevent levels (event alone = render with minus render without; ambience under it ${res.eventLevels.ambience_rms_dB} dBFS rms)`);
    console.log('event        peak  loudest300ms  over ambience  mix peak');
    for (const e of res.eventLevels.events) console.log(pad(e.event, 11), lp(e.peak_dB, 6), lp(e.loud300ms_dB, 11), lp(e.over_ambience_dB, 13), lp(e.mix_peak_dB, 12));
  }
  if (res.idle) console.log('\nidle persistent nodes:', res.idle.persistent, ' graph+texture build:', res.idle.build_ms, 'ms');
  if (res.stress) console.log('stress 60 s:', JSON.stringify(res.stress));
  if (live) console.log('live AudioContext:', JSON.stringify(live));
  console.log('console errors/warnings:', errors.length ? '\n  ' + errors.join('\n  ') : 'none');
}
for (const s of res.scenarios) {
  if (s.nan) fails.push(`${s.name}: ${s.nan} NaN samples`);
  if (s.peak_dB > -1) fails.push(`${s.name}: peak ${s.peak_dB} dBFS above -1`);
  if (s.rms_dB < -60) fails.push(`${s.name}: silent (${s.rms_dB} dB rms)`);
  if (Math.abs(s.dc) > 1e-3) fails.push(`${s.name}: DC ${s.dc}`);
}
if (res.eventLevels) for (const e of res.eventLevels.events) { if (e.over_ambience_dB < 3) fails.push(`event ${e.event} only ${e.over_ambience_dB} dB over ambience`); if (e.over_ambience_dB > 26) fails.push(`event ${e.event} is ${e.over_ambience_dB} dB over ambience`); }
if (res.stress) { if (res.stress.nodes_max > 160) fails.push(`stress: ${res.stress.nodes_max} nodes`); if (res.stress.nodes_end > res.stress.persistent + 30) fails.push(`stress: ${res.stress.nodes_end} nodes left at the end`); if (res.stress.nan) fails.push('stress: NaN'); }
if (live && (live.state !== 'running' || !(live.currentTime > 1))) fails.push('live context did not run: ' + JSON.stringify(live));
if (errors.length) fails.push(errors.length + ' console errors/warnings');
console.log(fails.length ? '\nFAIL\n  ' + fails.join('\n  ') : '\nPASS');
process.exit(fails.length ? 1 : 0);
