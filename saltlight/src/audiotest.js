// Test bench for src/audio.js: a manual UI plus offline scenario renders with measurements.
// Bundle: node tools/bundle.mjs src/audiotest.js dist/audiotest.js --dev   then open /audiotest.html
import { createAudio, EVENT_NAMES } from './audio.js';

const SR = 48000, STEP = (128 * 13) / SR;               // ~28.8 Hz control rate, aligned to render quanta
const dB = (x) => (x > 1e-12 ? 20 * Math.log10(x) : -240);
const r1 = (x) => Math.round(x * 10) / 10;
const lerp = (a, b, u) => a + (b - a) * Math.min(1, Math.max(0, u));

async function render(dur, stateFn, events = [], o = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * dur), SR), audio = createAudio({ context: ctx, seed: o.seed || 7, mix: o.mix });
  audio.start(); audio.setMusic(o.music === undefined ? 1 : o.music);
  let ei = 0, maxTotal = 0, maxVoices = 0; const trace = [];
  const tick = (t) => {
    while (ei < events.length && events[ei].t <= t) { const e = events[ei++]; audio.event(e.name, e.o || { pan: 0, gain: 1 }); }
    audio.update(STEP, stateFn(t));
    const s = audio.stats(); maxTotal = Math.max(maxTotal, s.total); maxVoices = Math.max(maxVoices, s.voices);
    if (Math.round(t / STEP) % 144 === 0) trace.push(s.total);
  };
  tick(0);
  for (let k = 1; k * STEP < dur; k++) ctx.suspend(k * STEP).then(() => { tick(k * STEP); ctx.resume(); });
  const buf = await ctx.startRendering();
  await new Promise((r) => setTimeout(r, 50));            // let trailing onended callbacks land
  return { L: buf.getChannelData(0), R: buf.getChannelData(1), stats: audio.stats(), maxTotal, maxVoices, trace };
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
function kweight(x) {                                     // ITU-R BS.1770 pre-filter at 48 kHz
  const y = new Float32Array(x.length); let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, d1 = 0, d2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], s = 1.53512485958697 * v - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - 0.73248077421585 * b2;
    a2 = a1; a1 = v; b2 = b1; b1 = s;
    const u = s - 2 * c1 + c2 + 1.99004745483398 * d1 - 0.99007225036621 * d2;
    c2 = c1; c1 = s; d2 = d1; d1 = u; y[i] = u;
  }
  return y;
}
const meanSq = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / Math.max(1, b - a); };

function analyse(L, R) {
  const n = L.length; let peak = 0, sum = 0, dcL = 0, dcR = 0, nan = 0;
  for (let i = 0; i < n; i++) { const l = L[i], r = R[i]; if (l !== l || r !== r || !isFinite(l) || !isFinite(r)) { nan++; continue; } peak = Math.max(peak, Math.abs(l), Math.abs(r)); sum += l * l + r * r; dcL += l; dcR += r; }
  const rms = Math.sqrt(sum / (2 * n));
  const lufs = -0.691 + 10 * Math.log10(meanSq(kweight(L)) + meanSq(kweight(R)) + 1e-20);
  // short-term-ish loudness spread and silence: 400 ms windows
  const W = (0.4 * SR) | 0, win = []; let silent = 0;
  for (let a = 0; a + W <= n; a += W) { const v = dB(Math.sqrt((meanSq(L, a, a + W) + meanSq(R, a, a + W)) / 2)); win.push(v); if (v < -70) silent++; }
  win.sort((a, b) => a - b);
  // Welch spectrum of the mid signal
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N), P = new Float64Array(N / 2), hann = new Float64Array(N);
  for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  for (let a = 0; a + N <= n; a += N / 2) { for (let i = 0; i < N; i++) { re[i] = 0.5 * (L[a + i] + R[a + i]) * hann[i]; im[i] = 0; } fft(re, im); for (let k = 0; k < N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k]; }
  const edges = [0, 120, 500, 2000, 8000, 1e9], bands = [0, 0, 0, 0, 0]; let tot = 0, cen = 0;
  for (let k = 1; k < N / 2; k++) { const f = (k * SR) / N; tot += P[k]; cen += P[k] * f; for (let b = 0; b < 5; b++) if (f >= edges[b] && f < edges[b + 1]) bands[b] += P[k]; }
  return {
    peak_dB: r1(dB(peak)), rms_dB: r1(dB(rms)), crest_dB: r1(dB(peak) - dB(rms)), lufs: r1(lufs), centroid_Hz: Math.round(cen / (tot || 1)),
    bands_dB: bands.map((b) => r1(10 * Math.log10(b / (tot || 1) + 1e-12))), dc: +Math.max(Math.abs(dcL / n), Math.abs(dcR / n)).toExponential(1),
    nan, silent_windows: silent + '/' + win.length, win_p10_dB: r1(win[(win.length * 0.1) | 0]), win_p50_dB: r1(win[win.length >> 1]), win_p90_dB: r1(win[(win.length * 0.9) | 0]),
  };
}

const calm = { speed: 0.5, wind: 2, fill: 0.4, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0.4, foliage: 0.3, sculling: 0, wake: 0.15 };
const EVLIST = [...EVENT_NAMES.map((n) => ({ name: n, o: { pan: 0, gain: 1, purr: false } })), { name: 'cat', o: { pan: 0, gain: 1, purr: true }, label: 'cat(purr)' }];
const SCEN = {
  rest_canyon: { dur: 24, fn: () => ({ speed: 0.03, wind: 0.8, fill: 0.1, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0.92, foliage: 0, sculling: 0, wake: 0 }) },
  rest_open: { dur: 24, fn: () => ({ speed: 0.03, wind: 1.2, fill: 0.15, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0, foliage: 0.5, sculling: 0, wake: 0 }) },
  fast_open: { dur: 24, fn: (t) => ({ speed: 3.3, wind: 6, fill: 0.9, luff: 0.03, heelRate: 0.12 * Math.sin(t * 1.7), turnRate: 0.05 * Math.sin(t * 0.6), rudder: 0.25 * Math.sin(t * 0.6), enclosure: 0, foliage: 0.8, sculling: 0, wake: 0.85 }) },
  gust_tack: {
    dur: 24,
    fn: (t) => {
      const tk = Math.max(0, 1 - Math.abs(t - 13) / 1.5), g = lerp(0, 1, (t - 5) / 4);
      return { speed: lerp(1.6, 3.4, (t - 5) / 5) * (1 - 0.6 * tk), wind: 3 + 4.6 * g, fill: 0.7 * (1 - tk) + 0.2 * g, luff: Math.min(1, tk * 1.3), heelRate: 0.25 * Math.sin(t * 2.3) * g + (t > 12 && t < 14 ? -0.6 * Math.sin((t - 12) * Math.PI) : 0), turnRate: 0.55 * tk, rudder: 0.9 * tk, enclosure: 0.2, foliage: 0.3, sculling: 0, wake: 0.3 + 0.5 * g };
    },
    ev: [{ t: 13.1, name: 'tack', o: { pan: 0.1, gain: 1 } }],
  },
  canyon_sail: { dur: 24, fn: (t) => ({ speed: 1.8, wind: 3.5, fill: 0.6, luff: 0.05, heelRate: 0.08 * Math.sin(t), turnRate: 0, rudder: 0.1, enclosure: 0.85, foliage: 0.05, sculling: 0, wake: 0.45 }) },
  scull_calm: { dur: 24, fn: () => ({ ...calm, speed: 0.7, wind: 0.5, fill: 0, sculling: 0.7, enclosure: 0.6 }) },
  all_events: { dur: 32, fn: () => calm, ev: EVLIST.map((e, i) => ({ t: 1.5 + i * 2.2, ...e })) },
};

async function runScenario(name) {
  const s = SCEN[name], r = await render(s.dur, s.fn, s.ev || []);
  return { name, ...analyse(r.L, r.R), nodes_max: r.maxTotal, nodes_end: r.stats.total, persistent: r.stats.persistent, dropped: r.stats.dropped };
}

// per-event level: render the calm scene twice with the same seed (music off), with and without the events;
// the difference is the event alone (after the bus compressor), compared with the ambience under it.
async function eventLevels() {
  const dur = 4 + EVLIST.length * 5, ev = EVLIST.map((e, i) => ({ t: 2 + i * 5, ...e }));
  const A = await render(dur, () => calm, [], { music: 0 }), B = await render(dur, () => calm, ev, { music: 0 });
  const n = A.L.length, D = new Float32Array(n);
  for (let i = 0; i < n; i++) D[i] = 0.5 * (B.L[i] - A.L[i] + B.R[i] - A.R[i]);
  const amb = Math.sqrt((meanSq(A.L) + meanSq(A.R)) / 2), W = (0.3 * SR) | 0, out = [];
  for (const e of ev) {
    const a = (e.t * SR) | 0, b = Math.min(n, a + 5 * SR); let pk = 0, best = 0, mixPk = 0;
    for (let i = a; i < b; i++) { pk = Math.max(pk, Math.abs(D[i])); mixPk = Math.max(mixPk, Math.abs(B.L[i]), Math.abs(B.R[i])); }
    for (let i = a; i + W <= b; i += W >> 2) best = Math.max(best, meanSq(D, i, i + W));
    out.push({ event: e.label || e.name, peak_dB: r1(dB(pk)), loud300ms_dB: r1(dB(Math.sqrt(best))), over_ambience_dB: r1(dB(Math.sqrt(best)) - dB(amb)), mix_peak_dB: r1(dB(mixPk)) });
  }
  return { ambience_rms_dB: r1(dB(amb)), events: out };
}

// 60 s of updates with an event every 0.4 s for the first 45 s: node count must stay bounded and fall back to idle.
async function stress() {
  const ev = []; for (let t = 0.5, i = 0; t < 45; t += 0.4, i++) ev.push({ t, name: EVENT_NAMES[i % EVENT_NAMES.length], o: { pan: Math.sin(i), gain: 0.5 + 0.5 * Math.abs(Math.cos(i * 1.3)) } });
  const fn = (t) => ({ speed: 2 + 2 * Math.sin(t * 0.2), wind: 4 + 4 * Math.sin(t * 0.13), fill: 0.5 + 0.5 * Math.sin(t * 0.3), luff: Math.max(0, Math.sin(t * 0.5)), heelRate: Math.sin(t * 3) * 0.5, turnRate: Math.sin(t * 2.1) * 0.5, rudder: Math.sin(t), enclosure: 0.5 + 0.5 * Math.sin(t * 0.17), foliage: 0.5 + 0.5 * Math.cos(t * 0.11), sculling: Math.max(0, Math.sin(t * 0.4)), wake: 0.5 });
  const r = await render(60, fn, ev), a = analyse(r.L, r.R);
  return { persistent: r.stats.persistent, nodes_max: r.maxTotal, voices_max: r.maxVoices, nodes_end: r.stats.total, dropped: r.stats.dropped, buffers: r.stats.buffers, trace_every_5s: r.trace, peak_dB: a.peak_dB, rms_dB: a.rms_dB, nan: a.nan };
}

async function idleNodes() {                               // idle = started, at rest, music off, 10 s in
  const ctx = new OfflineAudioContext(2, SR * 2, SR), audio = createAudio({ context: ctx, seed: 3 }); const t0 = performance.now();
  audio.start(); const ms = performance.now() - t0; audio.setMusic(0);
  return { persistent: audio.stats().persistent, build_ms: Math.round(ms) };
}

// real AudioContext smoke test (needs autoplay allowed or a gesture)
async function liveSmoke(seconds = 6) {
  const audio = createAudio(); const ts = performance.now(), ok = audio.start(), startMs = Math.round(performance.now() - ts); audio.start();
  for (let i = 0; i < 50 && audio.context.state !== 'running'; i++) await new Promise((r) => setTimeout(r, 20));
  const t0 = performance.now(); let frames = 0, last = t0, i = 0, nextEv = 0.5;
  await new Promise((res) => { const loop = (now) => { const t = (now - t0) / 1000, dt = (now - last) / 1000; last = now; frames++; audio.update(dt, { ...calm, speed: 2, wind: 5, luff: 0.3, heelRate: Math.sin(t * 3) * 0.4 }); if (t > nextEv) { audio.event(EVENT_NAMES[i++ % EVENT_NAMES.length], { pan: 0, gain: 0.8 }); nextEv += 0.4; } t < seconds ? requestAnimationFrame(loop) : res(); }; requestAnimationFrame(loop); });
  const c = audio.context, out = { started: ok, start_ms: startMs, state: c.state, currentTime: r1(c.currentTime), sampleRate: c.sampleRate, frames, stats: audio.stats() };
  audio.setMaster(0); audio.dispose();
  return out;
}

// rms of each continuous/random layer soloed in a given scenario (for balancing)
const LAYERS = ['wind', 'air', 'wash', 'gurgle', 'rudder', 'whistle', 'leaves', 'luff', 'breath', 'insects', 'lap', 'knock', 'trickle', 'drip', 'creak', 'bird', 'pad', 'pluck'];
async function layers(name, dur = 16) {
  const s = SCEN[name], out = {};
  for (const l of LAYERS) { const mix = { events: 0 }; for (const k of LAYERS) mix[k] = k === l ? 1 : 0; const r = await render(Math.min(dur, s.dur), s.fn, [], { mix }), a = analyse(r.L, r.R); out[l] = [a.rms_dB, a.peak_dB, a.centroid_Hz]; }
  return out;
}
async function runAll() {
  const scenarios = []; for (const k of Object.keys(SCEN)) scenarios.push(await runScenario(k));
  return { idle: await idleNodes(), scenarios, eventLevels: await eventLevels(), stress: await stress() };
}
window.__audiotest = { runAll, layers, runScenario, eventLevels, stress, idleNodes, liveSmoke, scenarios: Object.keys(SCEN) };

// ───── manual UI ─────
const $ = (id) => document.getElementById(id), state = { ...calm }; let audio = null, last = 0;
const ranges = { speed: [0, 4], wind: [0, 8], fill: [0, 1], luff: [0, 1], heelRate: [-1, 1], turnRate: [-1, 1], rudder: [-1, 1], enclosure: [0, 1], foliage: [0, 1], sculling: [0, 1], wake: [0, 1], master: [0, 1], music: [0, 1] };
const extra = { master: 1, music: 1 };
for (const [k, [a, b]] of Object.entries(ranges)) {
  const l = document.createElement('label'), v = k in state ? state[k] : extra[k];
  l.innerHTML = `<span>${k}</span><input type="range" min="${a}" max="${b}" step="0.01" value="${v}"> <b>${v}</b>`;
  l.querySelector('input').oninput = (e) => { const x = +e.target.value; l.querySelector('b').textContent = x; if (k in state) state[k] = x; else { extra[k] = x; if (audio) k === 'master' ? audio.setMaster(x) : audio.setMusic(x); } };
  $('sliders').appendChild(l);
}
for (const n of [...EVENT_NAMES, 'purr']) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => audio && audio.event(n === 'purr' ? 'cat' : n, { pan: Math.random() * 1.2 - 0.6, gain: 1, purr: n === 'purr' ? true : n === 'cat' ? false : undefined }); $('events').appendChild(b); }
$('start').onclick = () => {
  if (!audio) { audio = createAudio(); const loop = (now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; audio.update(dt, state); const s = audio.stats(); $('status').textContent = `${audio.context ? audio.context.state : '-'} | nodes ${s.total} (${s.persistent} persistent) | voices ${s.voices}`; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  audio.start();
};
$('offline').onclick = async () => { $('out').textContent = 'rendering...'; $('out').textContent = JSON.stringify(await runAll(), null, 1); };
window.__ready = true;
