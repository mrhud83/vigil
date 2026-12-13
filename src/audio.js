// Hollow Sun - fully synthesized Web Audio soundscape (no audio files, no dependencies).
// A huge, flooded, abandoned concrete nave at golden hour: restrained, realistic, not musical.
//
//   const s = new Soundscape();           // cheap, no AudioContext yet
//   await s.start();                      // from a user gesture
//   s.update(dt, state);                  // every frame
//   s.footstep('stone', 0.5); s.flashlight(true);
//
// Extra read-only getters for tooling: `context` (AudioContext|null), `output` (final node, tap it with an AnalyserNode).

const clamp01 = (v) => (v > 1 ? 1 : v > 0 ? v : 0); // NaN/undefined -> 0
const rnd = (a, b) => a + Math.random() * (b - a);
const disc = (n) => { try { n.disconnect(); } catch (e) { /* already gone */ } };
const EMPTY_STATE = {};

// ---------------------------------------------------------------------------------------------
// Buffer generators
// ---------------------------------------------------------------------------------------------
function normalizeRms(d, rms) {
  let s = 0;
  for (let i = 0; i < d.length; i++) s += d[i] * d[i];
  const g = rms / (Math.sqrt(s / (d.length || 1)) || 1);
  for (let i = 0; i < d.length; i++) d[i] *= g;
}

// Fill `out` (length L) from a generator that produced L+N samples, equal-power crossfading the seam so loops are click-free.
function seamless(x, out, N) {
  const L = out.length;
  for (let i = N; i < L; i++) out[i] = x[i];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 0.5;
    out[i] = x[L + i] * Math.cos(a) + x[i] * Math.sin(a);
  }
}

function makeNoise(ctx, seconds, brown) {
  const sr = ctx.sampleRate, L = Math.floor(sr * seconds), N = Math.floor(sr * 0.25);
  const x = new Float32Array(L + N);
  if (brown) {
    let last = 0;
    for (let i = 0; i < x.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; x[i] = last * 3.5; }
  } else {
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  }
  const buf = ctx.createBuffer(1, L, sr);
  const d = buf.getChannelData(0);
  seamless(x, d, N);
  normalizeRms(d, 0.3);
  return buf;
}

// Smooth random control signal in [-1,1], ~28 Hz wander (trickle flutter). Periodic.
function makeFlutter(ctx) {
  const sr = ctx.sampleRate, L = Math.floor(sr * 4), step = Math.floor(sr * 0.036);
  const pts = Math.ceil(L / step) + 1;
  const p = new Float32Array(pts);
  for (let i = 0; i < pts; i++) p[i] = Math.random() * 2 - 1;
  p[pts - 1] = p[0];
  const buf = ctx.createBuffer(1, L, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < L; i++) {
    const k = Math.floor(i / step), f = (i - k * step) / step, w = (1 - Math.cos(f * Math.PI)) * 0.5;
    d[i] = p[k] * (1 - w) + p[Math.min(k + 1, pts - 1)] * w;
  }
  return buf;
}

// Stereo impulse response of a huge concrete hall: RT60 ~4.5 s, dense, dark, early reflections 20-90 ms.
function makeImpulse(ctx) {
  const sr = ctx.sampleRate, T = 5.6, n = Math.floor(sr * T), rt60 = 4.5;
  const k = 6.9078 / rt60;
  const buf = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let y = 0, y2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const env = Math.exp(-k * t);
      // high-frequency damping increasing over time: ~8 kHz at the start, ~450 Hz by 4.5 s
      const fc = 8000 * Math.pow(450 / 8000, Math.min(t / 4.5, 1.15));
      const a = 1 - Math.exp(-TAU_ * fc / sr);
      y += a * ((Math.random() * 2 - 1) - y);
      y2 += a * (y - y2);
      const onset = Math.min(1, t / 0.02);
      d[i] = (y2 / Math.sqrt(a)) * env * onset * onset * 0.5;
    }
    // early reflections (walls, floor, ceiling 16 m up): 20-90 ms
    const taps = 11;
    for (let j = 0; j < taps; j++) {
      const t = 0.02 + (0.07 * (j + Math.random() * 0.8)) / taps;
      const idx = Math.floor(t * sr);
      const amp = (1.3 + Math.random() * 0.9) * (1 - 0.5 * (t - 0.02) / 0.07) * (Math.random() < 0.5 ? -1 : 1);
      d[idx] += amp; d[idx + 1] += amp * 0.5; d[idx + 2] += amp * 0.2;
    }
  }
  return buf;
}
const TAU_ = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
export class Soundscape {
  constructor() {
    this._ctx = null;
    this._ready = false;
    this._startP = null;
    this._disposed = false;
    this._enabled = true;
    this._paused = false;
    this._ambFadeTC = 0.9;

    // smoothed inputs
    this._nw = 0; this._ub = 0; this._ns = 0; this._iw = 0;
    // wind state
    this._gust = new Float64Array(2);
    this._gustT = new Float64Array(2);
    this._gustTimer = new Float64Array(2);
    this._whT = 900; this._whF = 900; this._whAmt = 0;
    // timers (seconds)
    this._tBird = rnd(2, 6);
    this._tRare = rnd(25, 60);
    this._lastPv = 1;
    this._lastResumeTry = 0;
    this._onVis = null;
    this._onGesture = null;
    this._nodes = [];
    this._srcs = [];
  }

  get context() { return this._ctx; }
  get output() { return this._out || null; }
  get started() { return this._ready; }

  // ---------------------------------------------------------------- lifecycle
  async start() {
    if (this._disposed) return;
    if (!this._startP) {
      this._startP = this._doStart().catch((e) => { this._startP = null; console.warn('[Soundscape] start failed', e); });
    }
    return this._startP;
  }

  async _doStart() {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    let ctx;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    this._ctx = ctx;
    this._build();
    this._ready = true;
    this._applyAmb(this._ambFadeTC);
    this._ambFadeTC = 0.12;
    try { if (ctx.state !== 'running') await ctx.resume(); } catch (e) { /* retried from update() */ }

    this._onVis = () => {
      const c = this._ctx; if (!c || this._disposed) return;
      if (document.hidden) c.suspend().catch(() => {});
      else c.resume().catch(() => {});
    };
    document.addEventListener('visibilitychange', this._onVis);
    this._onGesture = () => { if (this._ctx && this._ctx.state !== 'running' && !document.hidden) this._ctx.resume().catch(() => {}); };
    window.addEventListener('pointerdown', this._onGesture, true);
    window.addEventListener('keydown', this._onGesture, true);
  }

  setEnabled(on) {
    this._enabled = !!on;
    if (!this._ready) return;
    this._master.gain.setTargetAtTime(this._enabled ? 1 : 0, this._ctx.currentTime, 0.08);
  }

  setPaused(on) {
    this._paused = !!on;
    if (this._ready) this._applyAmb(0.12);
  }

  _applyAmb(tc) {
    const t = (this._paused ? 0.25 : 1) * 0.45, now = this._ctx.currentTime;
    this._ambBus.gain.setTargetAtTime(t, now, tc);
    this._ambWet.gain.setTargetAtTime(t, now, tc);
  }

  dispose() {
    this._disposed = true;
    this._ready = false;
    if (this._onVis) document.removeEventListener('visibilitychange', this._onVis);
    if (this._onGesture) {
      window.removeEventListener('pointerdown', this._onGesture, true);
      window.removeEventListener('keydown', this._onGesture, true);
    }
    for (const s of this._srcs) { try { s.stop(); } catch (e) { /* */ } }
    for (const n of this._nodes) disc(n);
    this._srcs = []; this._nodes = [];
    if (this._ctx) { this._ctx.close().catch(() => {}); }
  }

  // ---------------------------------------------------------------- graph
  _g(v, keep = true) {
    const g = this._ctx.createGain(); g.gain.value = v; if (keep) this._nodes.push(g); return g;
  }
  _biq(type, f, q) {
    const b = this._ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; this._nodes.push(b); return b;
  }
  _pan(v) {
    const ctx = this._ctx;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (p.pan) p.pan.value = v;
    this._nodes.push(p);
    return p;
  }
  _loop(buf, offsetFrac) {
    const s = this._ctx.createBufferSource();
    s.buffer = buf; s.loop = true;
    s.start(0, buf.duration * (offsetFrac === undefined ? Math.random() : offsetFrac));
    this._srcs.push(s); this._nodes.push(s);
    return s;
  }
  _lfo(freq, depth, target) {
    const o = this._ctx.createOscillator(); o.frequency.value = freq;
    const g = this._g(depth); o.connect(g); g.connect(target); o.start();
    this._srcs.push(o); this._nodes.push(o);
    return o;
  }

  _build() {
    const ctx = this._ctx;
    this._white = makeNoise(ctx, 5, false);
    const brown = makeNoise(ctx, 6, true);
    const flutter = makeFlutter(ctx);

    // master chain: master -> gentle compressor -> limiter -> destination
    this._master = this._g(this._enabled ? 1 : 0);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    this._master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    this._nodes.push(comp, lim);
    this._out = lim;

    // buses
    this._ambBus = this._g(0); this._ambWet = this._g(0);
    this._sfxBus = this._g(0.5); this._sfxWet = this._g(0.5);
    this._ambBus.connect(this._master); this._sfxBus.connect(this._master);

    // shared convolution reverb
    const conv = ctx.createConvolver();
    conv.buffer = makeImpulse(ctx);
    const ret = this._g(0.8);
    this._ambWet.connect(conv); this._sfxWet.connect(conv); conv.connect(ret); ret.connect(this._master);
    this._nodes.push(conv);

    const toAmb = (node, wet) => { node.connect(this._ambBus); if (wet) { const s = this._g(wet); node.connect(s); s.connect(this._ambWet); } };

    // ---- room tone: sub-200 Hz rumble + faint air band
    const rum = this._loop(brown);
    const rumLp = this._biq('lowpass', 180, 0.5);
    const rumG = this._g(0.08);
    rum.connect(rumLp); rumLp.connect(rumG); toAmb(rumG, 0.5);
    this._lfo(0.043, 0.025, rumG.gain);
    const air = this._loop(this._white);
    const airBp = this._biq('bandpass', 650, 0.8);
    const airG = this._g(0.12);
    air.connect(airBp); airBp.connect(airG); toAmb(airG, 0.6);
    this._lfo(0.061, 220, airBp.frequency);
    this._lfo(0.029, 0.04, airG.gain);

    // ---- wind: two decorrelated band-passed channels + faint whistle
    this._wind = [];
    for (let i = 0; i < 2; i++) {
      const src = this._loop(this._white);
      const bp = this._biq('bandpass', 400, 1.1);
      const g = this._g(0.12);
      const p = this._pan(i ? 0.65 : -0.65);
      src.connect(bp); bp.connect(g); g.connect(p); toAmb(p, 0.5);
      this._wind.push({ bp, g });
      this._gustTimer[i] = rnd(0.5, 3);
    }
    const ws = this._loop(this._white);
    this._whBp = this._biq('bandpass', 900, 45);
    this._whG = this._g(0);
    ws.connect(this._whBp); this._whBp.connect(this._whG); toAmb(this._whG, 0.7);

    // ---- birds (outside): phrases are created on demand; all go through this far-away filter + level
    this._birdIn = this._g(0.4);
    const birdLp = this._biq('lowpass', 3800, 0.4);
    this._birdIn.connect(birdLp); toAmb(birdLp, 0.5);

    // ---- trickle under the breach: band-passed noise with fast random flutter
    const tr = this._loop(this._white);
    const trHp = this._biq('highpass', 1000, 0.7), trLp = this._biq('lowpass', 4000, 0.7);
    const trEnv = this._g(0.5);
    const fl = this._loop(flutter, 0);
    const flG = this._g(0.42);
    fl.connect(flG); flG.connect(trEnv.gain);
    this._trL = this._g(0);
    const trP = this._pan(0.15);
    tr.connect(trHp); trHp.connect(trLp); trLp.connect(trEnv); trEnv.connect(this._trL); this._trL.connect(trP); toAmb(trP, 0.4);

    // ---- lapping: slow filtered-noise swells
    this._lapL = this._g(0);
    for (let i = 0; i < 2; i++) {
      const src = this._loop(this._white);
      const lp = this._biq('lowpass', i ? 650 : 420, 0.7);
      const sw = this._g(0.5);
      const p = this._pan(i ? 0.45 : -0.4);
      src.connect(lp); lp.connect(sw); sw.connect(p); p.connect(this._lapL);
      this._lfo(i ? 0.21 : 0.137, 0.45, sw.gain);
      this._lfo(i ? 0.21 : 0.137, 250, lp.frequency);
    }
    toAmb(this._lapL, 0.5);
  }

  // ---------------------------------------------------------------- per-frame
  update(dt, s) {
    if (!this._ready) return;
    s = s || EMPTY_STATE;
    dt = dt > 0 ? (dt < 0.25 ? dt : 0.25) : 0;
    const ctx = this._ctx;

    if (ctx.state !== 'running' && typeof document !== 'undefined' && !document.hidden) {
      const t = performance.now();
      if (t - this._lastResumeTry > 1000) { this._lastResumeTry = t; ctx.resume().catch(() => {}); }
    }

    const k = 1 - Math.exp(-dt * 2.5), kf = 1 - Math.exp(-dt * 5);
    this._nw += (clamp01(s.nearWater) - this._nw) * k;
    this._ub += (clamp01(s.underBreach) - this._ub) * k;
    this._ns += (clamp01(s.nearSlots) - this._ns) * k;
    this._iw += (clamp01(s.inWater) - this._iw) * kf;
    const nw = this._nw, ub = this._ub, ns = this._ns, iw = this._iw;
    const expo = ns > ub ? ns : ub;

    // wind gusts (random walk toward random targets)
    const kg = 1 - Math.exp(-dt * 0.6);
    let gsum = 0;
    for (let i = 0; i < 2; i++) {
      this._gustTimer[i] -= dt;
      if (this._gustTimer[i] <= 0) {
        this._gustT[i] = Math.pow(Math.random(), 1.5);
        this._gustTimer[i] = rnd(2, 7);
        if (i === 0) this._whT = rnd(650, 1500);
      }
      this._gust[i] += (this._gustT[i] - this._gust[i]) * kg;
      const gu = this._gust[i], w = this._wind[i];
      w.g.gain.value = 0.7 * (0.10 + 0.30 * gu * (0.35 + 0.65 * expo) + 0.10 * expo);
      w.bp.frequency.value = 250 + 450 * gu;
      gsum += gu;
    }
    // whistle only on stronger gusts, stronger near openings
    const wTarget = clamp01((gsum * 0.5 - 0.55) / 0.35);
    this._whAmt += (wTarget - this._whAmt) * (1 - Math.exp(-dt * 1.5));
    this._whF += (this._whT - this._whF) * Math.min(1, dt * 0.3);
    this._whG.gain.value = 0.7 * this._whAmt * (0.2 + 0.8 * expo);
    this._whBp.frequency.value = this._whF;

    this._birdIn.gain.value = 0.3 + 0.7 * ns;
    this._trL.gain.value = Math.pow(ub, 1.2) * 0.28;
    this._lapL.gain.value = clamp01(nw * 0.75 + iw * 0.5) * 0.4;

    // birds
    this._tBird -= dt;
    if (this._tBird <= 0) { this._tBird = rnd(4, 15); this._birdPhrase(); }

    // drips: Poisson rate rising with proximity, clustered
    const prox = nw > ub ? nw : ub;
    const rate = (1 / 6) * (1 + 12 * prox * prox);
    if (Math.random() < rate * dt) {
      const now = ctx.currentTime + 0.01;
      let n = 1;
      if (Math.random() < prox * 0.7) n += 1 + Math.floor(Math.random() * 3);
      let t = now;
      for (let i = 0; i < n; i++) { this._drip(t, 0.11 * rnd(0.35, 1)); t += rnd(0.07, 0.3); }
    }

    // rare events
    this._tRare -= dt;
    if (this._tRare <= 0) {
      this._tRare = rnd(40, 90);
      if (Math.random() < 0.5) this._groan(); else this._pebble();
    }
  }

  // ---------------------------------------------------------------- one-shot plumbing
  // chain: inp -> [pan] -> dry -> bus ; -> wet -> reverb
  _chain(kind, pan, dry, wet) {
    const ctx = this._ctx;
    const inp = ctx.createGain();
    const o = { inp, nodes: [inp], last: null, end: 0 };
    let head = inp;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = pan; inp.connect(p); head = p; o.nodes.push(p);
    }
    const d = ctx.createGain(); d.gain.value = dry; head.connect(d); d.connect(kind === 'amb' ? this._ambBus : this._sfxBus);
    const w = ctx.createGain(); w.gain.value = wet; head.connect(w); w.connect(kind === 'amb' ? this._ambWet : this._sfxWet);
    o.nodes.push(d, w);
    return o;
  }
  _voice(o, src, stopAt) {
    o.nodes.push(src);
    if (stopAt > o.end) { o.end = stopAt; o.last = src; }
  }
  _finish(o) {
    const nodes = o.nodes;
    const cleanup = () => { for (let i = 0; i < nodes.length; i++) disc(nodes[i]); };
    if (o.last) o.last.onended = cleanup; else cleanup();
  }
  _noiseSrc(o, when, dur) {
    const src = this._ctx.createBufferSource();
    src.buffer = this._white;
    const off = Math.random() * (this._white.duration - dur - 0.1);
    src.start(when, off, dur);
    this._voice(o, src, when + dur);
    return src;
  }
  // noise burst -> optional filter (swept) -> pluck envelope -> o.inp. Returns end time.
  _burst(o, when, atk, tc, peak, ftype, f0, q, f1, tsweep) {
    const ctx = this._ctx, end = when + atk + tc * 6;
    const src = this._noiseSrc(o, when, end - when);
    let head = src;
    if (ftype) {
      const f = ctx.createBiquadFilter(); f.type = ftype; f.Q.value = q;
      f.frequency.setValueAtTime(f0, when);
      if (f1) f.frequency.exponentialRampToValueAtTime(f1, when + tsweep);
      src.connect(f); head = f; o.nodes.push(f);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + atk);
    g.gain.setTargetAtTime(0, when + atk, tc);
    head.connect(g); g.connect(o.inp); o.nodes.push(g);
    return end;
  }
  // sine with pitch glide f0 -> f1 over `glide` seconds, pluck envelope
  _sine(o, when, f0, f1, glide, atk, tc, peak, type) {
    const ctx = this._ctx, end = when + atk + tc * 7;
    const osc = ctx.createOscillator(); osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f0, when);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, when + glide);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + atk);
    g.gain.setTargetAtTime(0, when + atk, tc);
    osc.connect(g); g.connect(o.inp); o.nodes.push(g);
    osc.start(when); osc.stop(end);
    this._voice(o, osc, end);
    return end;
  }
  _plip(o, when, level, sc) {
    const dur = rnd(0.04, 0.08);
    const osc = this._ctx.createOscillator(); osc.type = 'sine';
    const f = osc.frequency;
    f.setValueAtTime(900 * sc, when);
    f.exponentialRampToValueAtTime(680 * sc, when + 0.008);
    f.exponentialRampToValueAtTime(1800 * sc, when + dur);
    const tc = dur * 0.25, g = this._ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(level, when + 0.003);
    g.gain.setTargetAtTime(0, when + 0.003, tc);
    osc.connect(g); g.connect(o.inp); o.nodes.push(g);
    const end = when + 0.003 + tc * 8;
    osc.start(when); osc.stop(end);
    this._voice(o, osc, end);
    this._burst(o, when, 0.0004, 0.0012, level * 0.3, 'highpass', 2500, 0.7);
  }
  _pv() {
    let pv = 1 + rnd(-0.15, 0.15);
    for (let i = 0; i < 5 && Math.abs(pv - this._lastPv) < 0.04; i++) pv = 1 + rnd(-0.15, 0.15);
    this._lastPv = pv;
    return pv;
  }

  // ---------------------------------------------------------------- ambient events
  _drip(when, level) {
    const o = this._chain('amb', rnd(-0.9, 0.9), 0.3, 1.0);
    this._plip(o, when, level, rnd(0.8, 1.25));
    this._finish(o);
  }

  _birdPhrase() {
    const ctx = this._ctx, t0 = ctx.currentTime + 0.03;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (pan.pan) pan.pan.value = rnd(-0.85, 0.85);
    pan.connect(this._birdIn);
    const o = { inp: pan, nodes: [pan], last: null, end: 0 };
    const n = 2 + Math.floor(Math.random() * 4);
    const base = rnd(2600, 5200), style = Math.floor(Math.random() * 3);
    let t = t0;
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.06, 0.2);
      const f0 = Math.min(6000, Math.max(2500, base * rnd(0.88, 1.12)));
      const f1 = Math.min(6000, Math.max(2200, f0 * (style === 0 ? rnd(0.65, 0.9) : style === 1 ? rnd(1.1, 1.4) : rnd(0.95, 1.05))));
      const osc = ctx.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      if (Math.random() < 0.6) {
        const m = ctx.createOscillator(); m.frequency.value = rnd(40, 160);
        const mg = ctx.createGain(); mg.gain.value = rnd(100, 450);
        m.connect(mg); mg.connect(osc.frequency); m.start(t); m.stop(t + dur + 0.03);
        o.nodes.push(m, mg);
      }
      const g = ctx.createGain(), pk = 0.05 * rnd(0.5, 1);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(pk, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(pan); o.nodes.push(g);
      osc.start(t); osc.stop(t + dur + 0.02);
      this._voice(o, osc, t + dur + 0.02);
      t += dur + rnd(0.04, 0.16);
    }
    this._finish(o);
  }

  _groan() {
    const ctx = this._ctx, t = ctx.currentTime + 0.05, dur = rnd(3, 5.5);
    const o = this._chain('amb', rnd(-0.6, 0.6), 0.5, 1.3);
    const f0 = rnd(38, 60);
    const saw = ctx.createOscillator(); saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(f0, t);
    saw.frequency.linearRampToValueAtTime(f0 * rnd(0.7, 1.3), t + dur);
    const wob = ctx.createOscillator(); wob.frequency.value = rnd(3, 7);
    const wg = ctx.createGain(); wg.gain.value = 1.5;
    wob.connect(wg); wg.connect(saw.frequency); wob.start(t); wob.stop(t + dur + 0.1);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 9;
    lp.frequency.setValueAtTime(90, t);
    lp.frequency.linearRampToValueAtTime(rnd(180, 260), t + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(100, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur);
    saw.connect(lp); lp.connect(g); g.connect(o.inp);
    saw.start(t); saw.stop(t + dur + 0.1);
    this._voice(o, saw, t + dur + 0.1);
    o.nodes.push(wob, wg, lp, g);
    // faint creak: narrow resonance riding a higher sawtooth
    const cs = ctx.createOscillator(); cs.type = 'sawtooth'; cs.frequency.value = rnd(120, 200);
    const cb = ctx.createBiquadFilter(); cb.type = 'bandpass'; cb.Q.value = 12;
    cb.frequency.setValueAtTime(rnd(500, 700), t);
    cb.frequency.linearRampToValueAtTime(rnd(750, 1000), t + dur);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0, t);
    cg.gain.linearRampToValueAtTime(0.012, t + dur * 0.5);
    cg.gain.linearRampToValueAtTime(0, t + dur);
    cs.connect(cb); cb.connect(cg); cg.connect(o.inp);
    cs.start(t); cs.stop(t + dur + 0.1);
    this._voice(o, cs, t + dur + 0.1);
    o.nodes.push(cb, cg);
    this._finish(o);
  }

  _pebble() {
    const o = this._chain('amb', rnd(-0.8, 0.8), 0.6, 1.0);
    const lv = rnd(0.5, 1);
    let t = this._ctx.currentTime + 0.05, gap = rnd(0.18, 0.3);
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const a = lv * rnd(0.6, 1);
      this._burst(o, t, 0.0005, 0.003, 0.07 * a, 'bandpass', rnd(2000, 5000), 3);
      this._sine(o, t, rnd(1500, 3500), 0, 0, 0.0005, 0.006, 0.03 * a);
      t += gap; gap *= rnd(0.5, 0.72);
    }
    this._finish(o);
  }

  // ---------------------------------------------------------------- interactive sounds
  footstep(surface, strength) {
    if (!this._ready) return;
    try {
      let s = clamp01(strength === undefined ? 0.5 : strength);
      if (s < 0.05) s = 0.05;
      const A = 0.05 + 0.25 * Math.pow(s, 1.3);
      const when = this._ctx.currentTime + 0.005, pv = this._pv();
      switch (surface) {
        case 'water': this._stepWater(when, s, A, pv); break;
        case 'rubble': this._stepRubble(when, s, A, pv); break;
        case 'metal': this._stepMetal(when, s, A, pv); break;
        default: this._stepStone(when, s, A, pv);
      }
    } catch (e) { /* never throw into the game loop */ }
  }

  _stepStone(t, s, A, pv) {
    const o = this._chain('sfx', rnd(-0.12, 0.12), 1, 0.55);
    this._sine(o, t, rnd(78, 98) * pv, 45 * pv, 0.06, 0.002, 0.018, A);
    this._burst(o, t, 0.002, 0.016, A * 8, 'lowpass', rnd(110, 150) * pv, 1);
    const ts = t + rnd(0, 0.018);
    this._burst(o, ts, 0.004, rnd(0.016, 0.024), A * 1.0, 'bandpass', rnd(2000, 4800) * (0.75 + 0.5 * s) * pv, 0.9);
    this._finish(o);
  }

  _stepRubble(t, s, A, pv) {
    const o = this._chain('sfx', rnd(-0.12, 0.12), 1, 0.45);
    this._sine(o, t, 110 * pv, 60 * pv, 0.08, 0.003, 0.02, A * 0.5);
    this._burst(o, t, 0.01, 0.06, A * 5, 'bandpass', rnd(500, 1500) * pv, 0.8);
    const n = 5 + Math.floor(Math.random() * 5);
    let tt = t;
    for (let i = 0; i < n; i++) {
      this._burst(o, tt, 0.0008, rnd(0.003, 0.012), A * rnd(0.4, 1) * 2.2, 'bandpass', rnd(900, 6000) * (0.7 + 0.5 * s), rnd(1.5, 4));
      tt += rnd(0.012, 0.075);
    }
    this._finish(o);
  }

  _stepWater(t, s, A, pv) {
    const o = this._chain('sfx', rnd(-0.1, 0.1), 1, 0.7);
    this._burst(o, t, 0.003, 0.075, A * 1.6, 'lowpass', (1800 + 1800 * s) * pv, 0.8, 400, 0.25);
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) this._plip(o, t + rnd(0.01, 0.18), A * rnd(0.3, 0.55), rnd(0.8, 1.3));
    this._burst(o, t + 0.05, 0.08, 0.15, A * 2.5, 'bandpass', 700 * pv, 1.2, 300, 0.5);
    this._finish(o);
  }

  _stepMetal(t, s, A, pv) {
    const o = this._chain('sfx', rnd(-0.1, 0.1), 1, 0.5);
    const f0 = rnd(300, 420) * pv, ratios = [1, 2.32, 3.86, 5.31];
    for (let i = 0; i < ratios.length; i++) {
      const f = f0 * ratios[i] * rnd(0.97, 1.03);
      if (f > 1800) break;
      this._sine(o, t, f, 0, 0, 0.001, 0.06 / (1 + i * 0.4), A * 0.35 / (1 + i * 0.4) * (0.7 + 0.5 * s));
    }
    this._sine(o, t, 110 * pv, 70 * pv, 0.05, 0.002, 0.015, A * 0.3);
    this._burst(o, t, 0.0004, 0.002, A * 0.5, 'highpass', 2000, 0.7);
    this._finish(o);
  }

  flashlight(on) {
    if (!this._ready) return;
    try {
      const t = this._ctx.currentTime + 0.003, up = !!on, r = rnd(0.97, 1.03);
      const o = this._chain('sfx', 0, 0.5, 0.15);
      this._burst(o, t, 0.0003, 0.0007, 0.14, 'highpass', 2500, 0.7);
      this._sine(o, t, (up ? 1500 : 1150) * r, 0, 0, 0.0005, up ? 0.008 : 0.006, 0.07);
      const t2 = t + (up ? 0.011 : 0.008);
      this._burst(o, t2, 0.0003, 0.0007, 0.07, 'highpass', 2000, 0.7);
      this._sine(o, t2, (up ? 2100 : 1700) * r, 0, 0, 0.0004, 0.004, 0.03);
      this._finish(o);
    } catch (e) { /* ignore */ }
  }
}

export default Soundscape;
