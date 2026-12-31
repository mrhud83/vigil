// Sound, synthesised in the browser: air over the frame, linen filling and flapping, timber and rope under load,
// and what drifts up from below (bells, swifts, surf). Everything is driven by the flight state, never on a timer of its own.
export function createAudio() {
  let ac = null, master, on = true, N = {}, last = { load: 0, stroke: 0, creak: 0, bell: 30, bird: 4 }, city = 'florence', time = 'golden';
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function noise(sec, pink) { const b = ac.createBuffer(2, ac.sampleRate * sec, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let a = 0, p = 0, q = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (pink) { a = .997 * a + w * .03; p = .96 * p + w * .1; q = .6 * q + w * .3; d[i] = (a + p + q) * .7; } else d[i] = w; }
      const f = Math.floor(ac.sampleRate * .3); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); } } return b; }
  function loop(buf, type, freq, q, dest = master, end) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; if (end) s.loopEnd = end; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(dest); s.start(0, Math.random() * 2); return { f, g }; }
  function start() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; master.connect(lim).connect(ac.destination);
    const pink = noise(5, true), white = noise(4, false), E = 5 - .3;
    N.air = loop(pink, 'lowpass', 300, .3, master, E); N.rush = loop(pink, 'bandpass', 900, .7, master, E); N.whistle = loop(white, 'bandpass', 1900, 9, master, 3.7);
    N.cloth = loop(pink, 'bandpass', 190, 1.1, master, E); N.flut = ac.createGain(); N.flut.gain.value = 0; const fl = loop(white, 'bandpass', 620, .8, N.flut, 3.7); fl.g.gain.value = .5; N.flut.connect(master);
    N.lfo = ac.createOscillator(); N.lfo.type = 'triangle'; N.lfo.frequency.value = 9; N.lfoG = ac.createGain(); N.lfoG.gain.value = 0; N.lfo.connect(N.lfoG).connect(N.flut.gain); N.lfo.start();
    N.place = loop(pink, 'lowpass', 420, .4, master, E);
    // open-air tail for bells and birds
    const L = ac.sampleRate * 3.2, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.4); }
    N.rev = ac.createConvolver(); N.rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .35; N.rev.connect(rg).connect(master); N.white = white;
    setOn(on);
  }
  const ramp = (p, v, t = .12) => p.setTargetAtTime(v, ac.currentTime, t);
  function setOn(v) { on = v; if (ac) ramp(master.gain, on ? .85 : 0, .3); }
  function pan(x) { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = clamp(x, -1, 1); return p; }
  function creak(force, side) {            // stick-slip: a run of tiny knocks through a wooden body
    const t = ac.currentTime, n = 7 + (Math.random() * 14 | 0), f0 = 130 + Math.random() * 190, out = pan(side * .6); out.connect(master); let at = t;
    const b1 = ac.createBiquadFilter(); b1.type = 'bandpass'; b1.frequency.value = f0 * 2.3; b1.Q.value = 7; const b2 = ac.createBiquadFilter(); b2.type = 'bandpass'; b2.frequency.value = f0 * 5.1; b2.Q.value = 9; b1.connect(out); b2.connect(out);
    for (let i = 0; i < n; i++) { at += .012 + Math.random() * .03 * (1 - i / n * .5); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = N.white; g.gain.setValueAtTime(force * (.25 + Math.random() * .6), at); g.gain.exponentialRampToValueAtTime(.0004, at + .014); s.connect(g); g.connect(b1); g.connect(b2); s.start(at, Math.random() * 3, .02); }
    setTimeout(() => out.disconnect(), 1800);
  }
  function thump(force, side, f = 78) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), p = pan(side * .5); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(force, t); g.gain.exponentialRampToValueAtTime(.0005, t + .24); o.connect(g).connect(p).connect(master); o.start(t); o.stop(t + .26);
    const s = ac.createBufferSource(), bg = ac.createGain(), bf = ac.createBiquadFilter(); s.buffer = N.white; bf.type = 'lowpass'; bf.frequency.value = 520; bg.gain.setValueAtTime(force * .55, t); bg.gain.exponentialRampToValueAtTime(.0005, t + .16); s.connect(bf).connect(bg).connect(p); s.start(t, Math.random() * 3, .2); }
  function bell(level) { const f = city === 'florence' ? [98, 123, 147][Math.random() * 3 | 0] : city === 'rome' ? [82, 110, 139][Math.random() * 3 | 0] : [220, 262, 294][Math.random() * 3 | 0], p = pan(Math.random() * 1.6 - .8); p.connect(master); p.connect(N.rev); const hits = 3 + (Math.random() * 6 | 0), gap = 1.7 + Math.random() * .7;
    for (let h = 0; h < hits; h++) for (const [r, a, d] of [[.5, .5, 7], [1, 1, 5], [1.19, .55, 3.6], [1.5, .4, 2.6], [2, .7, 2.2], [2.74, .3, 1.2], [4.1, .16, .6]]) { const t = ac.currentTime + .05 + h * gap, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * 2 * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * a * .11, t + .006); g.gain.exponentialRampToValueAtTime(.00005, t + d); o.connect(g).connect(p); o.start(t); o.stop(t + d + .1); } }
  function bird(level) { const gull = city === 'venice', p = pan(Math.random() * 1.8 - .9); p.connect(master); p.connect(N.rev); let t = ac.currentTime; const n = gull ? 3 + (Math.random() * 3 | 0) : 2 + (Math.random() * 4 | 0);
    for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = gull ? 'sawtooth' : 'triangle'; const f = gull ? 900 : 5200 + Math.random() * 900, d = gull ? .32 : .38; v.frequency.value = gull ? 26 : 42; vg.gain.value = gull ? 70 : 420; v.connect(vg).connect(o.frequency);
      o.frequency.setValueAtTime(f * (gull ? .8 : 1.05), t); o.frequency.linearRampToValueAtTime(f * (gull ? 1.35 : 1.12), t + d * .3); o.frequency.linearRampToValueAtTime(f * (gull ? .75 : .86), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * (gull ? .018 : .012), t + d * .25); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(p); o.start(t); v.start(t); o.stop(t + d); v.stop(t + d); t += d * (gull ? 1.15 : .9) + Math.random() * .12; } }
  return {
    start, setOn, setPlace(c, t) { city = c; time = t; }, suspend() { ac?.suspend(); }, resume() { ac?.resume(); },
    update(s, dt, info) {                   // info: { view, agl, overWater }
      if (!ac || ac.state !== 'running' || !on) return;
      const v = s.airspeed || 0, q = clamp(v / 13, 0, 2.6), near = info.view === 'gopro' ? 1 : .6, gust = 1 + .25 * Math.sin(ac.currentTime * .7) * Math.sin(ac.currentTime * 1.9 + 1);
      ramp(N.air.g.gain, .5 * near * Math.min(q * q, 3) * gust * .5); ramp(N.air.f.frequency, 170 + 260 * q); ramp(N.rush.g.gain, .09 * near * Math.pow(q, 2.4)); ramp(N.rush.f.frequency, 500 + 700 * q); ramp(N.whistle.g.gain, .012 * near * clamp(q - 1.15, 0, 1.3)); ramp(N.whistle.f.frequency, 1300 + 800 * q);
      let load = 0; for (const w of ['L', 'R']) for (const st of s.wing?.[w]?.stations || []) load += Math.abs(st.load || 0); const rel = load / 2200, slack = clamp(1 - rel, 0, 1) + (s.stall || 0) + clamp(q - 1.5, 0, 1);
      ramp(N.cloth.g.gain, .16 * near * clamp(rel, 0, 2) * q); ramp(N.flut.gain, .035 * near * slack * q); ramp(N.lfoG.gain, .035 * near * slack * q); ramp(N.lfo.frequency, 6 + 7 * q);
      last.creak -= dt; const dl = Math.abs(rel - last.load) / Math.max(dt, .004); last.load += (rel - last.load) * Math.min(1, dt * 8);
      if (last.creak < 0 && (dl > 1.2 || Math.random() < dt * .12)) { creak(.05 * near * clamp(.35 + dl * .25, 0, 1.3), Math.random() < .5 ? -1 : 1); last.creak = .22 + Math.random() * .9; }
      const ph = s.strokePhase || 0, eff = s.flap ?? s.throttle ?? 0; if (eff > .05) { const wrap = Math.floor(ph * 2) !== Math.floor(last.stroke * 2); if (wrap) { thump(.24 * near * eff, 0, ph % 1 < .5 ? 66 : 88); creak(.07 * near * eff, -1); creak(.07 * near * eff, 1); } } last.stroke = ph;
      const far = clamp(1 - (info.agl || 0) / 450, 0, 1); ramp(N.place.g.gain, far * (info.overWater ? .2 * (.7 + .3 * Math.sin(ac.currentTime * .8)) : .045)); ramp(N.place.f.frequency, info.overWater ? 620 : 300);
      last.bell -= dt; last.bird -= dt; if (last.bell < 0) { if (time !== 'night' || Math.random() < .3) bell(.25 + .6 * far); last.bell = 55 + Math.random() * 80; } if (last.bird < 0) { if (time !== 'night') bird(.3 + far); last.bird = 5 + Math.random() * 14; }
    },
  };
}
