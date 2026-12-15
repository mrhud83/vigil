// src/audio.js
var EVENT_NAMES = ["discover", "lantern", "bump", "scrape", "tack", "heron", "cat", "bell", "fish", "splash", "oar"];
var TAU = Math.PI * 2;
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
var num = (v, d) => typeof v === "number" && isFinite(v) ? v : d;
var mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
var sm = (x) => {
  x = c01(x);
  return x * x * (3 - 2 * x);
};
function rng(a) {
  a |= 0;
  return function() {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
function hash1(i, seed) {
  let t = Math.imul(i ^ seed, 2654435761);
  t ^= t >>> 15;
  t = Math.imul(t, 2246822507);
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}
function vnoise(x, seed) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hash1(i, seed) * (1 - u) + hash1(i + 1, seed) * u;
}
function white(n, R) {
  const d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = R() * 2 - 1;
  return d;
}
function pink(n, R) {
  const d = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = R() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return d;
}
var LP = 0;
var BP = 1;
var HP = 2;
function svf(x, mode, f0, f1, q, sr) {
  const n = x.length, y = new Float32Array(n), k = 1 / q, ratio = f1 / f0;
  let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) {
      const f = Math.min(ratio === 1 ? f0 : f0 * Math.pow(ratio, i / n), sr * 0.45), g = Math.tan(Math.PI * f / sr);
      a1 = 1 / (1 + g * (g + k));
      a2 = g * a1;
      a3 = g * a2;
    }
    const v3 = x[i] - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    y[i] = mode === LP ? v2 : mode === BP ? k * v1 : x[i] - k * v1 - v2;
  }
  return y;
}
function norm(d, peak = 0.9) {
  let m = 0, mean = 0;
  const n = d.length;
  for (let i = 0; i < n; i++) mean += d[i];
  mean /= n;
  for (let i = 0; i < n; i++) {
    d[i] -= mean;
    const a = Math.abs(d[i]);
    if (a > m) m = a;
  }
  if (m > 1e-9) {
    const g = peak / m;
    for (let i = 0; i < n; i++) d[i] *= g;
  }
  return d;
}
function normPair(a, b, peak = 0.9) {
  let m = 0;
  for (const d of [a, b]) {
    let mean = 0;
    for (let i = 0; i < d.length; i++) mean += d[i];
    mean /= d.length;
    for (let i = 0; i < d.length; i++) {
      d[i] -= mean;
      const v = Math.abs(d[i]);
      if (v > m) m = v;
    }
  }
  if (m > 1e-9) {
    const g = peak / m;
    for (const d of [a, b]) for (let i = 0; i < d.length; i++) d[i] *= g;
  }
}
function fadeEnds(d, sr, tin = 2e-3, tout = 0.03) {
  const a = Math.min(d.length >> 1, tin * sr | 0), b = Math.min(d.length >> 1, tout * sr | 0), n = d.length;
  for (let i = 0; i < a; i++) d[i] *= i / a;
  for (let i = 0; i < b; i++) d[n - 1 - i] *= i / b;
  return d;
}
function loopable(src, n) {
  const f = src.length - n, d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = src[i];
  for (let i = 0; i < f; i++) {
    const u = i / f;
    d[i] = src[i] * Math.sin(u * Math.PI * 0.5) + src[n + i] * Math.cos(u * Math.PI * 0.5);
  }
  return d;
}
function burst(dst, off, src, so, amp, a, tau, sr, wrap) {
  const n = Math.min(src.length - so, (a + tau * 7) * sr | 0), an = Math.max(1, a * sr | 0), L = dst.length;
  for (let i = 0; i < n; i++) {
    const e = i < an ? i / an : Math.exp(-(i - an) / (tau * sr));
    let j = off + i;
    if (j >= L) {
      if (!wrap) break;
      j %= L;
    }
    dst[j] += src[so + i] * e * amp;
  }
}
function ring(dst, off, f, amp, tau, sr, atk = 2e-3) {
  const n = Math.min(dst.length - off, tau * 8 * sr | 0);
  if (n <= 0) return;
  const w = TAU * f / sr, r = Math.exp(-1 / (tau * sr)), c = 2 * r * Math.cos(w), r2 = r * r, an = Math.max(1, atk * sr | 0);
  let y1 = 0, y2 = -Math.sin(w) / r;
  for (let i = 0; i < n; i++) {
    const y = c * y1 - r2 * y2;
    y2 = y1;
    y1 = y;
    dst[off + i] += y * amp * (i < an ? i / an : 1);
  }
}
function bubble(dst, off, f, amp, tau, rise, sr, wrap) {
  const n = tau * 7 * sr | 0, L = dst.length, an = Math.max(8, sr * 15e-4 | 0);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.exp(-t / tau) * (i < an ? i / an : 1);
    ph += TAU * f * (1 + rise * t / (tau * 3)) / sr;
    let j = off + i;
    if (j >= L) {
      if (!wrap) break;
      j %= L;
    }
    dst[j] += Math.sin(ph) * e * amp;
  }
}
function mix(dst, off, src, g) {
  const n = Math.min(src.length, dst.length - off);
  for (let i = 0; i < n; i++) dst[off + i] += src[i] * g;
}
function genGurgle(sr, R) {
  const n = sr * 8 | 0, d = new Float32Array(n), rr = (a, b) => a + (b - a) * R();
  let t = 0;
  while (t < 8) {
    const k = 1 + (R() * R() * 9 | 0), f0 = 260 * Math.pow(2, R() * 2.4);
    for (let i = 0; i < k; i++) bubble(d, (t + R() * 0.12) * sr | 0, f0 * rr(0.7, 1.5), rr(0.2, 1) * (f0 < 500 ? 1 : 0.6), rr(7e-3, 0.03), rr(0.05, 0.4), sr, true);
    t += rr(0.01, 0.09);
  }
  const bed = loopable(svf(white(n + sr / 2, R), BP, 520, 520, 0.9, sr), n), ev = loopable(svf(white(n + sr / 2, R), LP, 3, 3, 0.7, sr), n);
  let em = 0;
  for (let i = 0; i < n; i++) em = Math.max(em, Math.abs(ev[i]));
  for (let i = 0; i < n; i++) d[i] += bed[i] * (0.15 + 0.5 * Math.abs(ev[i]) / em) * 0.35;
  return { ch: [norm(d)] };
}
function genFlutter(sr, R) {
  const n = sr * 5 | 0, d = new Float32Array(n), rr = (a, b) => a + (b - a) * R();
  const m = sr * 0.3 | 0, cloth = svf(white(m * 8, R), BP, 1100, 1100, 0.45, sr), thump = svf(white(m * 8, R), LP, 170, 170, 0.8, sr);
  let t = 0;
  while (t < 5) {
    const so = R() * m * 7 | 0, a = rr(0.3, 1);
    burst(d, t * sr | 0, cloth, so, a, 2e-3, rr(0.012, 0.04), sr, true);
    burst(d, t * sr | 0, thump, so, a * 2.2, 4e-3, rr(0.03, 0.06), sr, true);
    if (R() < 0.6) burst(d, (t + rr(0.02, 0.06)) * sr | 0, cloth, R() * m * 7 | 0, a * 0.5, 1e-3, 8e-3, sr, true);
    t += rr(0.06, 0.2);
  }
  return { ch: [norm(d)] };
}
function genRustle(sr, R) {
  const n = sr * 6 | 0, out = [];
  for (let c = 0; c < 2; c++) {
    const x = svf(svf(white(n + sr / 2, R), HP, 2400, 2400, 0.7, sr), LP, 8500, 8500, 0.7, sr);
    const e = svf(white(n + sr / 2, R), LP, 7, 7, 0.7, sr), e2 = svf(white(n + sr / 2, R), LP, 0.8, 0.8, 0.7, sr);
    let m = 0, m2 = 0;
    for (let i = 0; i < e.length; i++) {
      m = Math.max(m, Math.abs(e[i]));
      m2 = Math.max(m2, Math.abs(e2[i]));
    }
    for (let i = 0; i < x.length; i++) {
      const a = Math.abs(e[i]) / m, b = 0.45 + 0.55 * Math.abs(e2[i]) / m2;
      x[i] *= (0.12 + 0.88 * a * a) * b;
    }
    out.push(loopable(x, n));
  }
  normPair(out[0], out[1]);
  return { ch: out };
}
function genInsects(sr, R) {
  const len = 4, n = sr * len, out = [];
  for (let c = 0; c < 2; c++) {
    const d = new Float32Array(n);
    for (let v = 0; v < 3; v++) {
      const f = Math.round((4300 + R() * 3400) * len) / len, am = Math.round((24 + R() * 38) * len) / len, sl = Math.round((0.25 + R() * 0.6) * len) / len;
      const p1 = R() * TAU, p2 = R() * TAU, a = 0.5 + R() * 0.5, wf = TAU * f / sr, wa = TAU * am / sr, ws = TAU * sl / sr;
      for (let i = 0; i < n; i++) {
        const tr = 0.5 + 0.5 * Math.sin(wa * i + p1), s = 0.5 + 0.5 * Math.sin(ws * i + p2);
        d[i] += Math.sin(wf * i) * tr * tr * tr * s * s * a;
      }
    }
    out.push(d);
  }
  normPair(out[0], out[1]);
  return { ch: out };
}
function genIRCanyon(sr, R) {
  const n = sr * 3.2 | 0, out = [];
  const taps = [[0.021, 0.9, 0], [0.037, 0.78, 1], [0.058, 0.66, 0], [0.083, 0.6, 1], [0.127, 0.74, 0], [0.171, 0.5, 1], [0.236, 0.62, 1], [0.318, 0.52, 0], [0.455, 0.36, 1], [0.61, 0.24, 0], [0.83, 0.15, 1]];
  for (let c = 0; c < 2; c++) {
    const w = white(n, R), lo = svf(w, LP, 800, 800, 0.7, sr), d = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr, b = Math.min(1, t / 0.14);
      d[i] = (lo[i] * 1.6 * Math.exp(-t / 0.52) + (w[i] - lo[i]) * Math.exp(-t / 0.21)) * b * b * 0.035;
    }
    for (const [t, g, side] of taps) {
      const i = t * (c ? 1.013 : 1) * sr | 0, a = g * (side === c ? 1 : 0.35) * (R() < 0.5 ? 1 : -1), wdt = 2 + (t * 30 | 0);
      for (let k = -wdt; k <= wdt; k++) d[i + k] += a * (1 - Math.abs(k) / (wdt + 1)) / (wdt + 1);
    }
    out.push(fadeEnds(d, sr, 0, 0.2));
  }
  return { ch: out, raw: true };
}
function genIROpen(sr, R) {
  const n = sr * 0.45 | 0, out = [];
  for (let c = 0; c < 2; c++) {
    const w = svf(white(n, R), HP, 500, 500, 0.7, sr), d = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      d[i] = w[i] * Math.exp(-t / 0.055) * 0.03;
    }
    for (const [t, g] of [[6e-3, 0.5], [0.015, 0.3], [0.029, 0.2], [0.052, 0.1]]) {
      const i = t * (c ? 1.1 : 1) * sr | 0;
      d[i] += g;
      d[i + 1] += g * 0.5;
    }
    out.push(fadeEnds(d, sr, 0, 0.05));
  }
  return { ch: out, raw: true };
}
function genLap(sr, R) {
  const rr = (a2, b2) => a2 + (b2 - a2) * R(), n = sr * 0.8 | 0, d = new Float32Array(n);
  const a = svf(white(n, R), BP, rr(700, 1500), rr(240, 480), 1.1, sr);
  burst(d, 0, a, 0, 1, rr(0.03, 0.09), rr(0.07, 0.17), sr);
  const b = svf(white(n, R), BP, rr(1400, 2600), rr(500, 900), 0.9, sr);
  burst(d, rr(0.05, 0.16) * sr | 0, b, 0, rr(0.2, 0.6), 0.012, rr(0.03, 0.07), sr);
  const k = 2 + (R() * 5 | 0);
  for (let i = 0; i < k; i++) bubble(d, rr(0.04, 0.4) * sr | 0, rr(280, 900), rr(0.08, 0.3), rr(0.01, 0.03), rr(0.1, 0.4), sr);
  return { ch: [fadeEnds(norm(svf(d, LP, 3800, 3800, 0.7, sr)), sr)] };
}
function genKnock(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 0.55 | 0, d = new Float32Array(n), f = rr(92, 140);
  ring(d, 0, f, 1, rr(0.05, 0.08), sr, 4e-3);
  ring(d, 0, f * rr(2.2, 2.5), 0.45, 0.035, sr, 3e-3);
  ring(d, 0, f * rr(3.7, 4.3), 0.2, 0.02, sr);
  burst(d, 0, svf(white(2400, R), LP, 500, 500, 0.7, sr), 0, 0.5, 3e-3, 0.012, sr);
  bubble(d, rr(0.03, 0.08) * sr | 0, rr(210, 320), 0.35, 0.03, 0.3, sr);
  return { ch: [fadeEnds(norm(d), sr)] };
}
function genTrickle(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 1.3 | 0, d = new Float32Array(n), k = 12 + (R() * 18 | 0);
  let t = 0.01;
  for (let i = 0; i < k; i++) {
    bubble(d, t * sr | 0, rr(1300, 4200), rr(0.2, 1), rr(5e-3, 0.016), rr(0.1, 0.5), sr);
    t += rr(0.01, 0.09);
    if (t > 1.15) break;
  }
  return { ch: [fadeEnds(norm(d), sr)] };
}
function genDrip(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 0.4 | 0, d = new Float32Array(n), f = rr(1100, 2500);
  bubble(d, 0, f, 1, rr(0.02, 0.035), 0.3, sr);
  burst(d, 0, svf(white(600, R), HP, 3e3, 3e3, 0.7, sr), 0, 0.25, 5e-4, 2e-3, sr);
  if (R() < 0.4) bubble(d, rr(0.07, 0.16) * sr | 0, f * rr(1.1, 1.5), 0.4, 0.015, 0.3, sr);
  return { ch: [fadeEnds(norm(d), sr)] };
}
function creakInto(sr, R, o) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * o.dur | 0, x = new Float32Array(n);
  let t = 0.01, on = true, seg = rr(0.08, 0.35);
  while (t < o.dur - 0.05) {
    const u = t / o.dur, rate = o.r0 * Math.pow(o.r1 / o.r0, u) * rr(0.8, 1.25);
    if (on) {
      const i = t * sr | 0, a = rr(0.4, 1) * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.5, w = 12 + (R() * 40 | 0);
      for (let k = 0; k < w && i + k < n; k++) x[i + k] += (R() * 2 - 1) * a * (1 - k / w);
    }
    t += 1 / rate;
    seg -= 1 / rate;
    if (seg <= 0) {
      on = !on;
      seg = on ? rr(0.08, 0.4) : rr(0.02, 0.12) * (o.gaps || 1);
    }
  }
  const d = new Float32Array(n);
  o.modes.forEach((f, i) => mix(d, 0, svf(x, BP, f, f * (o.bend || 1), o.q[i], sr), o.g[i] * o.q[i]));
  return fadeEnds(norm(d), sr, 4e-3, 0.05);
}
function genCreak(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), f = rr(190, 420), up = R() < 0.5;
  return { ch: [creakInto(sr, R, { dur: rr(0.45, 1.1), r0: up ? rr(18, 30) : rr(45, 75), r1: up ? rr(45, 80) : rr(16, 28), modes: [f, f * rr(2.2, 2.9), f * rr(4.4, 6)], q: [14, 10, 6], g: [1, 0.6, 0.3], bend: rr(0.96, 1.05) })] };
}
function genRope(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), f = rr(620, 1050);
  return { ch: [creakInto(sr, R, { dur: rr(0.3, 0.8), r0: rr(70, 120), r1: rr(100, 190), modes: [f, f * rr(1.8, 2.1), f * rr(3.1, 3.6)], q: [16, 12, 7], g: [1, 0.5, 0.25], bend: rr(1.02, 1.12), gaps: 0.6 })] };
}
function genBump(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 0.7 | 0, d = new Float32Array(n), f = rr(68, 92);
  ring(d, 0, f, 1, 0.11, sr, 3e-3);
  ring(d, 0, f * 1.9, 0.5, 0.06, sr, 2e-3);
  for (const [m, a, t] of [[243, 0.6, 0.05], [412, 0.5, 0.035], [688, 0.35, 0.025], [1130, 0.2, 0.014]]) ring(d, 0, m * rr(0.94, 1.06), a, t, sr, 1e-3);
  burst(d, 0, svf(white(4e3, R), LP, 2400, 700, 0.7, sr), 0, 0.9, 8e-4, 9e-3, sr);
  burst(d, 4e-3 * sr | 0, svf(white(2e3, R), BP, 3200, 3200, 2, sr), 0, 0.25, 5e-4, 4e-3, sr);
  bubble(d, 0.06 * sr | 0, rr(240, 380), 0.18, 0.03, 0.3, sr);
  return { ch: [fadeEnds(norm(d), sr, 5e-4, 0.05)] };
}
function genScrape(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 0.95 | 0, x = white(n, R);
  let t = 0, lvl = 0;
  const e = new Float32Array(n);
  while (t < 0.95) {
    const i = t * sr | 0, a = rr(0.3, 1), w = rr(4e-3, 0.012) * sr | 0;
    for (let k = 0; k < w && i + k < n; k++) e[i + k] = Math.max(e[i + k], a * (1 - k / w));
    t += 1 / rr(35, 95);
  }
  for (let i = 0; i < n; i++) {
    lvl += 0.02 * (e[i] - lvl);
    const u = i / n;
    x[i] *= (0.25 + lvl * 3) * Math.min(1, u / 0.06) * Math.min(1, (1 - u) / 0.3);
  }
  const d = new Float32Array(n);
  mix(d, 0, svf(x, BP, 330, 300, 3, sr), 3);
  mix(d, 0, svf(x, BP, 880, 960, 3, sr), 2.2);
  mix(d, 0, svf(x, BP, 2100, 2500, 2, sr), 1);
  return { ch: [fadeEnds(norm(d), sr, 5e-3, 0.05)] };
}
function genTack(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 1.9 | 0, d = new Float32Array(n), w = white(sr, R);
  burst(d, 0, svf(w, LP, 420, 110, 0.8, sr), 0, 3.2, 0.03, 0.15, sr);
  burst(d, 0.028 * sr | 0, svf(svf(w, HP, 800, 800, 0.7, sr), LP, 5200, 2500, 0.7, sr), 0, 0.75, 1e-3, 0.014, sr);
  burst(d, 0.03 * sr | 0, svf(w, BP, 900, 500, 0.6, sr), 3e3, 0.8, 4e-3, 0.06, sr);
  for (const [t, a] of [[0.15, 0.5], [0.27, 0.36], [0.42, 0.22], [0.6, 0.12]]) burst(d, (t + rr(-0.02, 0.02)) * sr | 0, svf(w, BP, 1e3, 600, 0.5, sr), R() * 2e4 | 0, a, 3e-3, 0.03, sr);
  ring(d, 0.3 * sr | 0, rr(380, 460), 0.3, 0.018, sr, 1e-3);
  ring(d, 0.33 * sr | 0, rr(700, 900), 0.18, 0.012, sr, 1e-3);
  mix(d, 0.36 * sr | 0, genCreak(sr, R).ch[0], 0.42);
  mix(d, rr(0.85, 1.05) * sr | 0, genRope(sr, R).ch[0], 0.2);
  return { ch: [fadeEnds(norm(d), sr, 2e-3, 0.05)] };
}
function genHeron(sr, R) {
  const rr = (a2, b) => a2 + (b - a2) * R(), n = sr * 3.8 | 0, d = new Float32Array(n), w = white(sr / 2, R);
  let t = 0.03, a = 1, iv = 0.24;
  burst(d, 0, svf(w, BP, 1800, 600, 0.8, sr), 0, 0.5, 0.01, 0.08, sr);
  for (let i = 0; i < 4; i++) bubble(d, rr(0.02, 0.3) * sr | 0, rr(500, 1500), rr(0.1, 0.25), 0.012, 0.3, sr);
  for (let i = 0; i < 10; i++) {
    burst(d, t * sr | 0, svf(w, BP, rr(800, 1100), rr(260, 340), 0.8, sr), 0, a, 0.045, 0.05, sr);
    burst(d, (t + 0.02) * sr | 0, svf(w, HP, 2500, 1500, 0.7, sr), 5e3, a * 0.12, 0.03, 0.03, sr);
    t += iv;
    iv = Math.min(0.34, iv * 1.05);
    a *= 0.8;
  }
  const cn = sr * 0.5 | 0, c = new Float32Array(cn), nz = svf(white(cn, R), BP, 2e3, 1600, 1.2, sr);
  let ph = 0, rph = 0;
  for (let i = 0; i < cn; i++) {
    const u = i / cn, f0 = 310 - 70 * u + 12 * Math.sin(u * 40);
    ph += TAU * f0 / sr;
    rph += TAU * (52 + 14 * Math.sin(u * 9)) / sr;
    const am = 0.2 + 0.8 * Math.sin(rph * 0.5) ** 4;
    let s = 0;
    for (let k = 1; k * f0 < 5200; k++) {
      const fk = k * f0, g = (1 / (1 + ((fk - 1150) / 300) ** 2) + 0.7 / (1 + ((fk - 2350) / 500) ** 2) + 0.05) / Math.sqrt(k);
      s += g * Math.sin(k * ph + k * k * 0.3);
    }
    c[i] = (s * 0.3 + nz[i] * 1.2) * am * Math.min(1, u / 0.06) * Math.min(1, (1 - u) / 0.35);
  }
  norm(c);
  mix(d, 1.15 * sr | 0, c, 0.62);
  mix(d, 1.52 * sr | 0, svf(c, LP, 1500, 1500, 0.7, sr), 0.16);
  return { ch: [fadeEnds(norm(d), sr)] };
}
function genMeow(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), dur = rr(0.4, 0.58), n = sr * dur | 0, d = new Float32Array(n), br = svf(white(n, R), BP, 2600, 2e3, 1, sr);
  const fa = rr(440, 500), fb = rr(610, 720), fc = rr(380, 450);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, f0 = (u < 0.3 ? fa + (fb - fa) * sm(u / 0.3) : fb + (fc - fb) * sm((u - 0.3) / 0.7)) * (1 + 0.012 * Math.sin(u * dur * TAU * 22));
    ph += TAU * f0 / sr;
    const F1 = u < 0.25 ? 430 + 620 * (u / 0.25) : 1050 - 480 * ((u - 0.25) / 0.75), F2 = u < 0.25 ? 1700 + 1e3 * (u / 0.25) : 2700 - 1350 * ((u - 0.25) / 0.75);
    let s = 0;
    for (let k = 1; k * f0 < 7e3; k++) {
      const fk = k * f0;
      s += (1 / (1 + ((fk - F1) / 170) ** 2) + 0.6 / (1 + ((fk - F2) / 300) ** 2) + 0.04) / Math.pow(k, 0.6) * Math.sin(k * ph);
    }
    d[i] = (s + br[i] * 0.25) * Math.min(1, u / 0.16) ** 1.5 * Math.min(1, (1 - u) / 0.4) ** 1.3;
  }
  return { ch: [norm(d)] };
}
function genPurr(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 2.8 | 0, d = new Float32Array(n), w = svf(white(sr, R), LP, 420, 420, 0.7, sr);
  let t = 0.02;
  while (t < 2.7) {
    const c = t % 1.35 / 1.35, inh = c < 0.45, a = (inh ? 1 : 0.6) * Math.sin(Math.PI * (inh ? c / 0.45 : (c - 0.45) / 0.55)) ** 0.6 * Math.min(1, t / 0.3) * Math.min(1, (2.75 - t) / 0.5);
    burst(d, t * sr | 0, w, R() * sr * 0.9 | 0, a, 2e-3, 7e-3, sr);
    ring(d, t * sr | 0, rr(95, 125), a * 0.25, 8e-3, sr, 1e-3);
    t += 1 / ((inh ? 27 : 23) * rr(0.96, 1.04));
  }
  return { ch: [fadeEnds(norm(d), sr)] };
}
function genBell(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 11 | 0, x = new Float32Array(n), f = 146.83 * rr(0.995, 1.005);
  const parts = [[0.5, 0.55, 5.5], [1, 1, 3.6], [1.19, 0.7, 2.4], [1.5, 0.3, 1.6], [2, 0.8, 1.4], [2.52, 0.25, 0.9], [3.01, 0.3, 0.7], [4.1, 0.16, 0.4], [5.33, 0.08, 0.25]];
  for (const [r, a, tau] of parts) {
    ring(x, 0, f * r, a * 0.6, tau, sr, 4e-3);
    ring(x, 0, f * r * (1 + rr(15e-4, 5e-3)), a * 0.4, tau * 0.9, sr, 4e-3);
  }
  burst(x, 0, svf(white(4e3, R), BP, 1900, 900, 0.8, sr), 0, 0.5, 1e-3, 0.012, sr);
  const far = svf(x, LP, 1900, 1900, 0.6, sr), d = new Float32Array(n);
  mix(d, 0, far, 1);
  mix(d, 0.53 * sr | 0, svf(far, LP, 950, 950, 0.7, sr), 0.36);
  mix(d, 1.17 * sr | 0, svf(far, LP, 650, 650, 0.7, sr), 0.2);
  return { ch: [fadeEnds(norm(d), sr, 1e-3, 1.2)] };
}
function genFish(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 0.9 | 0, d = new Float32Array(n);
  bubble(d, 0, rr(430, 620), 1, 0.03, 0.9, sr);
  burst(d, 0, svf(white(8e3, R), BP, 2600, 900, 0.8, sr), 0, 0.35, 2e-3, 0.03, sr);
  let t = 0.09;
  for (let i = 0; i < 5; i++) {
    bubble(d, t * sr | 0, rr(700, 1900), rr(0.1, 0.3) * (1 - i * 0.15), 0.012, 0.3, sr);
    t += rr(0.04, 0.14);
  }
  return { ch: [fadeEnds(norm(d), sr)] };
}
function genSplash(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 1.6 | 0, d = new Float32Array(n), w = white(n, R);
  burst(d, 0, svf(w, BP, 3200, 600, 0.6, sr), 0, 1, 8e-3, 0.16, sr);
  burst(d, 0, svf(w, LP, 300, 120, 0.8, sr), 0, 2, 6e-3, 0.07, sr);
  burst(d, 0.12 * sr | 0, svf(w, HP, 3e3, 5e3, 0.7, sr), 9e3, 0.25, 0.05, 0.2, sr);
  let t = 0.05;
  while (t < 1.3) {
    bubble(d, t * sr | 0, rr(350, 2400), rr(0.08, 0.4) * (1 - t / 1.5), rr(8e-3, 0.025), 0.3, sr);
    t += rr(0.01, 0.1) * (1 + t * 2);
  }
  return { ch: [fadeEnds(norm(d), sr)] };
}
function genOar(sr, R) {
  const rr = (a, b) => a + (b - a) * R(), n = sr * 2.1 | 0, d = new Float32Array(n), w = white(sr, R);
  bubble(d, 0, rr(380, 520), 0.6, 0.025, 0.7, sr);
  burst(d, 0, svf(w, BP, 2200, 800, 0.8, sr), 0, 0.3, 4e-3, 0.035, sr);
  const pn = sr * 0.75 | 0, p = svf(w.subarray(0, pn), BP, 500, 1300, 0.9, sr);
  for (let i = 0; i < pn; i++) {
    const u = i / pn;
    d[(0.1 * sr | 0) + i] += p[i] * Math.sin(Math.PI * u) ** 1.5 * 0.55;
  }
  let t = 0.15;
  while (t < 0.85) {
    bubble(d, t * sr | 0, rr(300, 1100), rr(0.1, 0.45) * Math.sin(Math.PI * (t - 0.1) / 0.8), rr(0.01, 0.03), 0.3, sr);
    t += rr(0.015, 0.07);
  }
  ring(d, 0.5 * sr | 0, rr(300, 360), 0.12, 0.02, sr, 2e-3);
  t = 1;
  for (let i = 0; i < 6; i++) {
    bubble(d, t * sr | 0, rr(1300, 2900), rr(0.12, 0.3), 0.013, 0.3, sr);
    t += rr(0.07, 0.24);
  }
  return { ch: [fadeEnds(norm(d), sr)] };
}
function chimeNote(L, Rr, off, f, amp, pan, sr, len = 1) {
  const parts = [[1, 1, 2.3], [2, 0.22, 1.2], [3, 0.1, 0.7], [4.24, 0.07, 0.32], [5.4, 0.035, 0.16]];
  const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  for (const [r, a, tau] of parts) {
    const t = tau * len * Math.min(1, 900 / f + 0.45);
    ring(L, off, f * r * 0.9993, amp * a * gl, t, sr, 6e-3);
    ring(Rr, off, f * r * 1.0007, amp * a * gr, t, sr, 6e-3);
  }
}
function genDiscover(sr, R) {
  const n = sr * 9 | 0, L = new Float32Array(n), Rr = new Float32Array(n);
  const fig = [[74, 0, 0.7, -0.3], [81, 0.17, 0.8, 0.25], [83, 0.36, 0.85, -0.15], [88, 0.58, 1, 0.3], [93, 0.9, 0.55, -0.05], [86, 1.5, 0.28, 0.4]];
  for (const [m, t, a, p] of fig) chimeNote(L, Rr, t * sr | 0, mtof(m), a, p, sr, 1.25);
  for (const [m, a] of [[62, 0.3], [69, 0.22], [57, 0.16]]) {
    ring(L, 0, mtof(m) * 0.999, a, 2.6, sr, 0.6);
    ring(Rr, 0, mtof(m) * 1.001, a, 2.6, sr, 0.6);
  }
  normPair(L, Rr);
  fadeEnds(L, sr, 2e-3, 1);
  fadeEnds(Rr, sr, 2e-3, 1);
  return { ch: [L, Rr] };
}
function genLantern(sr, R) {
  const n = sr * 5 | 0, L = new Float32Array(n), Rr = new Float32Array(n);
  for (const [m, a, tau, atk] of [[62, 1, 1.7, 0.3], [69, 0.55, 1.5, 0.4], [74, 0.3, 1.2, 0.5], [78, 0.1, 0.9, 0.6], [50, 0.35, 1.4, 0.25]]) {
    ring(L, 0, mtof(m) * 0.9988, a, tau, sr, atk);
    ring(Rr, 0, mtof(m) * 1.0012, a, tau, sr, atk);
  }
  const p = svf(white(3e3, R), BP, 2400, 1200, 0.8, sr);
  burst(L, 0, p, 0, 0.06, 4e-3, 0.02, sr);
  burst(Rr, 0, p, 0, 0.06, 4e-3, 0.02, sr);
  normPair(L, Rr);
  fadeEnds(L, sr, 2e-3, 0.8);
  fadeEnds(Rr, sr, 2e-3, 0.8);
  return { ch: [L, Rr] };
}
function genHarp(sr, R, f) {
  const s = 0.32, N = Math.max(2, Math.round(sr / f - s)), n = sr * 3.2 | 0, d = new Float32Array(n), dl = new Float32Array(N);
  let lp = 0, mean = 0;
  const soft = clamp(0.22 + f / 2500, 0.2, 0.7);
  for (let i = 0; i < N; i++) {
    lp += soft * (R() * 2 - 1 - lp);
    dl[i] = lp;
    mean += lp;
  }
  mean /= N;
  for (let i = 0; i < N; i++) dl[i] = (dl[i] - mean) * Math.sin(Math.PI * i / N);
  const T60 = clamp(3.4 * Math.pow(260 / f, 0.35), 1.6, 4.5), g = Math.pow(10, -3 * N / (sr * T60));
  let idx = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const cur = dl[idx];
    d[i] = cur;
    dl[idx] = g * ((1 - s) * cur + s * prev);
    prev = cur;
    if (++idx >= N) idx = 0;
  }
  return { ch: [fadeEnds(norm(d), sr, 3e-3, 0.3)], rate: f * (N + s) / sr };
}
function genKalimba(sr, R, f) {
  const n = sr * 3 | 0, d = new Float32Array(n);
  ring(d, 0, f, 1, clamp(1.3 * Math.pow(330 / f, 0.4), 0.6, 1.8), sr, 4e-3);
  ring(d, 0, f * 2, 0.16, 0.45, sr, 4e-3);
  ring(d, 0, f * 3, 0.05, 0.25, sr, 4e-3);
  ring(d, 0, f * 5.42, 0.11, 0.05, sr, 2e-3);
  ring(d, 0, f * 8.9, 0.04, 0.02, sr, 1e-3);
  burst(d, 0, svf(white(2e3, R), LP, 900, 400, 0.7, sr), 0, 0.3, 2e-3, 8e-3, sr);
  return { ch: [fadeEnds(norm(d), sr, 2e-3, 0.3)] };
}
var RECIPES = {
  gurgle: genGurgle,
  flutter: genFlutter,
  rustle: genRustle,
  insects: genInsects,
  irCanyon: genIRCanyon,
  irOpen: genIROpen,
  lap: genLap,
  knock: genKnock,
  trickle: genTrickle,
  drip: genDrip,
  creak: genCreak,
  rope: genRope,
  bump: genBump,
  scrape: genScrape,
  tack: genTack,
  heron: genHeron,
  meow: genMeow,
  purr: genPurr,
  bell: genBell,
  fish: genFish,
  splash: genSplash,
  oar: genOar,
  discover: genDiscover,
  lantern: genLantern,
  harp: genHarp,
  kalimba: genKalimba
};
var VARIANTS = { lap: 6, knock: 3, trickle: 4, drip: 5, creak: 6, rope: 4, bump: 3, scrape: 2, tack: 2, meow: 4, fish: 3, splash: 2, oar: 3 };
var LEVEL0 = {
  wind: 0.25,
  air: 0.07,
  wash: 0.09,
  gurgle: 0.085,
  rudder: 0.4,
  whistle: 0.8,
  leaves: 0.2,
  luff: 0.16,
  breath: 0.3,
  insects: 0.011,
  lap: 0.15,
  knock: 0.11,
  trickle: 0.056,
  drip: 0.09,
  creak: 0.085,
  bird: 0.055,
  pad: 45e-4,
  pluck: 0.1
};
var EV0 = { discover: 0.26, lantern: 0.17, bump: 0.45, scrape: 0.4, tack: 0.42, heron: 0.34, cat: 0.15, purr: 0.2, bell: 0.32, fish: 0.27, splash: 0.36, oar: 0.32 };
var MAX_VOICES = 28;
var PAD_CHORDS = [[50, 57, 64], [43, 55, 62], [45, 57, 64], [48, 55, 64], [50, 57, 65], [52, 59, 67], [50, 62, 69]];
var PLUCK_POOL = [57, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83];
function createAudio(opts = {}) {
  const live = !opts.context;
  const seed = num(opts.seed, live ? Math.random() * 2147483647 | 0 : 20261215);
  const Ra = rng(seed ^ 20973), Re = rng(seed ^ 3710), Rm = rng(seed ^ 15450);
  const ra = (a, b) => a + (b - a) * Ra(), rm = (a, b) => a + (b - a) * Rm();
  let ctx = opts.context || null, sr = 48e3, G = null, started = false, hooked = false;
  let master = 1, music = 1;
  const bufs = /* @__PURE__ */ new Map(), warm = [];
  const LEVEL = { ...LEVEL0 }, EV = { ...EV0 };
  if (opts.mix) for (const k in opts.mix) {
    if (k in LEVEL) LEVEL[k] *= opts.mix[k];
    else if (k === "events") for (const e in EV) EV[e] *= opts.mix[k];
    else if (k in EV) EV[k] *= opts.mix[k];
  }
  let padActive = 0;
  const st = { persistent: 0, transient: 0, voices: 0, peakTransient: 0, dropped: 0, built: 0 };
  const T = { lap: 0.6, knock: 5, trickle: 3, drip: 1.5, bird: 2.5, creak: 6, pluck: 10, pad: 5, oar: 0, sinceOar: 99, ctl: 1 };
  let time = 0, glow = 0, stress2 = 0, stressThr = 0.35, creakCool = 0, prevHeel = 0, prevTurn = 0, pluckIdx = 4, lastChord = -1;
  const S = { speed: 0, wind: 0, fill: 0, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0, foliage: 0, sculling: 0, wake: 0 };
  function buffer(name, variant = 0, arg) {
    const key = name + ":" + variant;
    let b = bufs.get(key);
    if (b) return b;
    const r = RECIPES[name](sr, rng(hashStr(key) ^ 23063), arg);
    const ab = ctx.createBuffer(r.ch.length, r.ch[0].length, sr);
    r.ch.forEach((c, i) => ab.getChannelData(i).set(c));
    b = { buf: ab, rate: r.rate || 1 };
    bufs.set(key, b);
    st.built++;
    return b;
  }
  const pickBuf = (name, R) => buffer(name, R() * (VARIANTS[name] || 1) | 0);
  const node = (n) => {
    st.persistent++;
    return n;
  };
  const gain = (v) => {
    const g = node(ctx.createGain());
    g.gain.value = v;
    return g;
  };
  const filt = (type, f, q) => {
    const b = node(ctx.createBiquadFilter());
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  function loop(b, rate = 1) {
    const s = node(ctx.createBufferSource());
    s.buffer = b;
    s.loop = true;
    s.playbackRate.value = rate;
    s.start(0, 0);
    return s;
  }
  function rawLoop(ch) {
    const ab = ctx.createBuffer(ch.length, ch[0].length, sr);
    ch.forEach((c, i) => ab.getChannelData(i).set(c));
    return loop(ab);
  }
  function conv(name) {
    const c = node(ctx.createConvolver());
    c.normalize = true;
    c.buffer = buffer(name).buf;
    return c;
  }
  function texture(name, key, rate, dests) {
    const make = () => {
      const s = G[key] = loop(buffer(name).buf, rate);
      for (const d of dests) s.connect(d);
    };
    if (live) warm.push(make);
    else make();
  }
  function build() {
    sr = ctx.sampleRate;
    const R = rng(seed ^ 30634), g = G = {};
    g.comp = node(ctx.createDynamicsCompressor());
    g.pre = g.comp;
    g.comp.threshold.value = -16;
    g.comp.knee.value = 12;
    g.comp.ratio.value = 6;
    g.comp.attack.value = 4e-3;
    g.comp.release.value = 0.3;
    g.clip = node(ctx.createWaveShaper());
    const cv = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) {
      const x = (i - 1024) / 1024, a = Math.abs(x);
      cv[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.29 * Math.tanh((a - 0.6) / 0.29));
    }
    g.clip.curve = cv;
    g.master = gain(master);
    g.comp.connect(g.clip);
    g.clip.connect(g.master);
    g.master.connect(ctx.destination);
    g.send = gain(1);
    g.inLong = gain(0);
    g.inShort = gain(0.8);
    g.long = conv("irCanyon");
    g.short = conv("irOpen");
    g.send.connect(g.inLong);
    g.inLong.connect(g.long);
    g.send.connect(g.inShort);
    g.inShort.connect(g.short);
    g.long.connect(g.pre);
    g.short.connect(g.pre);
    g.amb = filt("lowpass", 16e3, 0.5);
    g.ambSt = gain(1);
    g.ambMono = gain(0);
    g.ambMono.channelCount = 1;
    g.ambMono.channelCountMode = "explicit";
    g.ambSend = gain(0.05);
    g.amb.connect(g.ambSt);
    g.amb.connect(g.ambMono);
    g.amb.connect(g.ambSend);
    g.ambSt.connect(g.pre);
    g.ambMono.connect(g.pre);
    g.ambSend.connect(g.send);
    g.ev = gain(1);
    g.evSend = gain(0.12);
    g.ev.connect(g.pre);
    g.ev.connect(g.evSend);
    g.evSend.connect(g.send);
    g.far = filt("lowpass", 7e3, 0.5);
    g.farSend = gain(0.4);
    g.far.connect(g.pre);
    g.far.connect(g.farSend);
    g.farSend.connect(g.send);
    g.mus = gain(0);
    g.musSend = gain(0.85);
    g.mus.connect(g.pre);
    g.mus.connect(g.musSend);
    g.musSend.connect(g.long);
    g.padF = filt("lowpass", 800, 0.4);
    g.padF.connect(g.mus);
    const wn = 4 * sr, pn = 6 * sr, xf = sr >> 1;
    const w2 = [loopable(white(wn + xf, R), wn), loopable(white(wn + xf, R), wn)];
    normPair(w2[0], w2[1]);
    const hp = (x) => svf(x, HP, 85, 85, 0.7, sr), p2 = [loopable(hp(pink(pn + xf, R)), pn), loopable(hp(pink(pn + xf, R)), pn)];
    normPair(p2[0], p2[1]);
    g.white = rawLoop(w2);
    g.pink = rawLoop(p2);
    g.washF = filt("bandpass", 1800, 0.7);
    g.wash = gain(0);
    g.white.connect(g.washF);
    g.washF.connect(g.wash);
    g.wash.connect(g.amb);
    g.gur = gain(0);
    g.gur.connect(g.amb);
    g.rudF = filt("bandpass", 420, 1.4);
    g.rud = gain(0);
    g.rudF.connect(g.rud);
    g.rud.connect(g.amb);
    texture("gurgle", "gurSrc", 0.8, [g.gur, g.rudF]);
    g.windF = filt("lowpass", 400, 0.5);
    g.wind = gain(0);
    g.pink.connect(g.windF);
    g.windF.connect(g.wind);
    g.wind.connect(g.amb);
    g.whF = filt("bandpass", 1100, 22);
    g.wh = gain(0);
    g.white.connect(g.whF);
    g.whF.connect(g.wh);
    g.wh.connect(g.amb);
    g.leaf = gain(0);
    g.leaf.connect(g.amb);
    texture("rustle", "leafSrc", 1, [g.leaf]);
    g.luff = gain(0);
    g.luff.connect(g.amb);
    texture("flutter", "luffSrc", 1, [g.luff]);
    g.brF = filt("lowpass", 150, 0.9);
    g.br = gain(0);
    g.pink.connect(g.brF);
    g.brF.connect(g.br);
    g.br.connect(g.amb);
    g.ins = gain(0);
    g.ins.connect(g.amb);
    texture("insects", "insSrc", 1, [g.ins]);
    for (const name of ["lap", "drip", "creak", "knock", "trickle", "rope", "bump", "fish", "oar", "meow", "splash", "scrape", "tack"])
      for (let v = 0; v < VARIANTS[name]; v++) warm.push([name, v]);
    for (const name of ["discover", "lantern", "heron", "bell", "purr"]) warm.push([name, 0]);
    T.lap = ra(0.3, 1.2);
    T.knock = ra(4, 10);
    T.trickle = ra(2, 6);
    T.drip = ra(0.5, 3);
    T.bird = ra(1, 4);
    T.creak = ra(4, 10);
    T.pluck = ra(9, 15);
    T.pad = ra(3, 6);
  }
  function resume() {
    if (ctx && live && ctx.state !== "running" && ctx.state !== "closed") {
      const p = ctx.resume();
      if (p && p.catch) p.catch(() => {
      });
    }
  }
  function start() {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC({ latencyHint: "interactive" });
      } catch (e) {
        try {
          ctx = new AC();
        } catch (e2) {
          return false;
        }
      }
    }
    if (!started) {
      started = true;
      build();
      if (live) {
        try {
          const s = ctx.createBufferSource();
          s.buffer = ctx.createBuffer(1, 1, sr);
          s.connect(ctx.destination);
          s.start(0);
        } catch (e) {
        }
      }
    }
    if (live && !hooked && typeof document !== "undefined") {
      hooked = true;
      document.addEventListener("visibilitychange", () => {
        if (!ctx || ctx.state === "closed") return;
        if (document.hidden) {
          if (ctx.suspend) {
            const p = ctx.suspend();
            if (p && p.catch) p.catch(() => {
            });
          }
        } else resume();
      });
      for (const ev of ["pointerdown", "touchend", "keydown"]) window.addEventListener(ev, resume, { passive: true });
      window.addEventListener("pageshow", resume);
    }
    resume();
    return true;
  }
  function track(k) {
    st.transient += k;
    st.voices++;
    if (st.transient > st.peakTransient) st.peakTransient = st.transient;
  }
  function untrack(k) {
    st.transient -= k;
    st.voices--;
  }
  function pan(p) {
    if (ctx.createStereoPanner) {
      const n = ctx.createStereoPanner();
      n.pan.value = clamp(p, -1, 1);
      return n;
    }
    return ctx.createGain();
  }
  function play(b, dest, o) {
    if (st.voices >= MAX_VOICES && !o.must) {
      st.dropped++;
      return;
    }
    const t = Math.max(ctx.currentTime, o.t || 0), src = ctx.createBufferSource(), g = ctx.createGain(), p = pan(o.pan || 0);
    src.buffer = b.buf;
    src.playbackRate.value = b.rate * (o.rate || 1);
    g.gain.value = o.gain;
    src.connect(g);
    g.connect(p);
    p.connect(dest);
    let k = 3, sg = null;
    if (o.send) {
      sg = ctx.createGain();
      sg.gain.value = o.sendGain;
      p.connect(sg);
      sg.connect(o.send);
      k = 4;
    }
    track(k);
    src.onended = () => {
      untrack(k);
      src.disconnect();
      g.disconnect();
      p.disconnect();
      if (sg) sg.disconnect();
    };
    src.start(t);
  }
  function bird(t, notes, type, level, p) {
    if (st.voices >= MAX_VOICES - 4) {
      st.dropped++;
      return;
    }
    const o = ctx.createOscillator(), g = ctx.createGain(), pn = pan(p);
    let end = t;
    o.type = type;
    g.gain.setValueAtTime(0, t);
    for (const [t0, dur, f0, f1, a] of notes) {
      const s = t + t0, atk = Math.min(0.012, dur * 0.3);
      o.frequency.setValueAtTime(f0, s);
      o.frequency.exponentialRampToValueAtTime(f1, s + dur);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(a * level, s + atk);
      g.gain.setValueAtTime(a * level, s + dur * 0.55);
      g.gain.linearRampToValueAtTime(0, s + dur);
      end = s + dur;
    }
    o.connect(g);
    g.connect(pn);
    pn.connect(G.far);
    track(3);
    o.onended = () => {
      untrack(3);
      o.disconnect();
      g.disconnect();
      pn.disconnect();
    };
    o.start(t);
    o.stop(end + 0.05);
  }
  function birdCall(t, dens) {
    const k = Ra(), dist = Math.pow(Ra(), 1.6), level = LEVEL.bird * (0.18 + 0.82 * (1 - dist)), p = ra(-0.9, 0.9), notes = [];
    if (k < 0.42) {
      const f = ra(2700, 5200), n = 2 + (Ra() * 5 | 0), down = Ra() < 0.6;
      let u = 0;
      for (let i = 0; i < n; i++) {
        const d = ra(0.045, 0.1), fa = f * ra(0.9, 1.25);
        notes.push([u, d, down ? fa * ra(1.15, 1.5) : fa, down ? fa : fa * ra(1.15, 1.45), ra(0.6, 1)]);
        u += d + ra(0.04, 0.13);
      }
      bird(t, notes, "sine", level, p);
      if (Ra() < 0.35) birdCallEcho(t + u + ra(0.3, 0.8), notes, level * 0.6, -p);
    } else if (k < 0.62) {
      const f = ra(4200, 6400), n = 10 + (Ra() * 14 | 0), sw = ra(1.06, 1.22);
      let u = 0, iv = ra(0.07, 0.09);
      for (let i = 0; i < n; i++) {
        const d = iv * 0.62;
        notes.push([u, d, f * sw, f, 0.35 + 0.65 * Math.sin(Math.PI * (i + 1) / (n + 1))]);
        u += iv;
        iv = Math.max(0.042, iv * 0.955);
      }
      bird(t, notes, "sine", level * 0.8, p);
    } else if (k < 0.8) {
      const f = ra(3300, 4300), iv = ra(0.78, 0.86), n = Ra() < 0.3 ? 3 : 2;
      let u = 0, ff = f;
      for (let i = 0; i < n; i++) {
        const d = ra(0.24, 0.34);
        notes.push([u, d, ff * 1.015, ff * 0.985, 1 - i * 0.15]);
        u += d + ra(0.05, 0.1);
        ff *= iv;
      }
      bird(t, notes, "sine", level * 0.9, p);
    } else {
      const f = ra(455, 560);
      notes.push([0, 0.22, f * 0.95, f, 0.6], [0.36, 0.62, f * 1.06, f * 0.93, 1], [1.12, 0.3, f * 0.97, f * 0.9, 0.7]);
      if (Ra() < 0.5) notes.push([1.75, 0.6, f * 1.05, f * 0.92, 0.85], [2.5, 0.28, f * 0.96, f * 0.9, 0.55]);
      bird(t, notes, "sine", LEVEL.bird * ra(0.5, 1.1), p);
    }
    return dens;
  }
  function birdCallEcho(t, notes, level, p) {
    bird(t, notes.map((n) => [n[0], n[1], n[2] * 1.02, n[3] * 1.02, n[4]]), "sine", level, p);
  }
  function chord(t) {
    if (st.voices >= MAX_VOICES - 2 || padActive >= 2) return;
    let ci;
    do {
      ci = Rm() * PAD_CHORDS.length | 0;
    } while (ci === lastChord);
    lastChord = ci;
    const notes = PAD_CHORDS[ci], g = ctx.createGain(), a = rm(5, 8), h = rm(4, 9), end = t + a + h + 17, oscs = [];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(LEVEL.pad, t + a);
    g.gain.setValueAtTime(LEVEL.pad, t + a + h);
    g.gain.setTargetAtTime(0, t + a + h, 3.2);
    g.connect(G.padF);
    for (const m of notes) for (let k2 = 0; k2 < 2; k2++) {
      const o = ctx.createOscillator();
      o.type = k2 ? "triangle" : "sine";
      o.frequency.value = mtof(m);
      o.detune.value = (k2 ? 1 : -1) * rm(3, 7);
      o.connect(g);
      o.start(t);
      o.stop(end);
      oscs.push(o);
    }
    const k = oscs.length + 1;
    track(k);
    padActive++;
    oscs[0].onended = () => {
      untrack(k);
      padActive--;
      oscs.forEach((o) => o.disconnect());
      g.disconnect();
    };
  }
  function phrase(t) {
    const n = 1 + (Rm() * Rm() * 4.2 | 0), kind = Rm() < 0.55 ? "harp" : "kalimba";
    let u = 0;
    for (let i = 0; i < n; i++) {
      const step = Rm() < 0.75 ? (Rm() * 2 | 0) + 1 : (Rm() * 3 | 0) + 3;
      pluckIdx = clamp(pluckIdx + (Rm() < 0.5 ? -step : step), 0, PLUCK_POOL.length - 1);
      const m = PLUCK_POOL[pluckIdx];
      play(buffer(kind, m, mtof(m)), G.mus, { t: t + u, gain: LEVEL.pluck * rm(0.5, 1) * (kind === "harp" ? 1 : 0.85), pan: rm(-0.5, 0.5) });
      u += rm(0.5, 2.4);
    }
  }
  const set = (p, v, tc) => {
    if (Math.abs(v - (p._v === void 0 ? p.value : p._v)) > 1e-4 * (1 + Math.abs(v))) {
      p._v = v;
      p.setTargetAtTime(v, ctx.currentTime, tc);
    }
  };
  function update(dt, s) {
    if (!started || !ctx || live && ctx.state !== "running") return;
    dt = clamp(num(dt, 0.016), 0, 0.1);
    time += dt;
    if (s) {
      S.speed = clamp(num(s.speed, S.speed), 0, 6);
      S.wind = clamp(num(s.wind, S.wind), 0, 12);
      S.fill = c01(num(s.fill, S.fill));
      S.luff = c01(num(s.luff, S.luff));
      S.heelRate = clamp(num(s.heelRate, 0), -3, 3);
      S.turnRate = clamp(num(s.turnRate, 0), -3, 3);
      S.rudder = clamp(num(s.rudder, 0), -1, 1);
      S.enclosure = c01(num(s.enclosure, S.enclosure));
      S.foliage = c01(num(s.foliage, S.foliage));
      S.sculling = c01(num(s.sculling, 0));
      S.wake = c01(num(s.wake, S.wake));
    }
    if (live && warm.length) {
      const w2 = warm.shift();
      if (typeof w2 === "function") w2();
      else buffer(w2[0], w2[1]);
    }
    const g = G, now = ctx.currentTime + 0.02, e = S.enclosure, open = 1 - e, sp = c01(S.speed / 4), w = c01(S.wind / 8);
    const gust = 0.6 * vnoise(time * 0.13, seed) + 0.4 * vnoise(time * 0.41, seed + 7), gust2 = vnoise(time * 0.23, seed + 19);
    T.ctl += dt;
    if (T.ctl >= 0.03) {
      T.ctl = 0;
      set(g.inLong.gain, Math.pow(e, 0.7), 0.25);
      set(g.inShort.gain, open * 0.8, 0.25);
      set(g.amb.frequency, 16e3 * Math.pow(3600 / 16e3, e), 0.3);
      set(g.ambSt.gain, 1 - 0.65 * e, 0.3);
      set(g.ambMono.gain, 0.85 * e, 0.3);
      set(g.ambSend.gain, 0.05 + 0.3 * e, 0.3);
      set(g.evSend.gain, 0.1 + 0.45 * e, 0.3);
      set(g.farSend.gain, 0.35 + 0.5 * e, 0.3);
      const washAmt = c01(0.75 * Math.pow(sp, 1.4) + 0.45 * S.wake * (0.25 + 0.75 * sp));
      set(g.wash.gain, LEVEL.wash * washAmt, 0.25);
      set(g.washF.frequency, 900 + 1500 * sp + 300 * S.wake, 0.3);
      set(g.gur.gain, LEVEL.gurgle * (0.35 + 0.9 * Math.pow(sp, 0.8) * (0.55 + 0.45 * S.wake) + 0.35 * S.sculling), 0.3);
      if (g.gurSrc) set(g.gurSrc.playbackRate, 0.72 + 0.5 * sp, 0.5);
      const rud = c01(Math.abs(S.rudder) * (0.15 + 0.85 * sp) * Math.min(1, S.speed * 2));
      set(g.rud.gain, LEVEL.rudder * rud, 0.12);
      set(g.rudF.frequency, 330 + 420 * sp + 150 * Math.abs(S.rudder), 0.2);
      set(g.wind.gain, (LEVEL.air + LEVEL.wind * Math.pow(w, 1.25) * (0.5 + 0.5 * gust)) * (1 - 0.3 * e), 0.35);
      set(g.windF.frequency, (380 + 1e3 * w * (0.55 + 0.45 * gust)) * (1 - 0.25 * e), 0.4);
      const wh = c01((S.wind - 3.2) / 4.8);
      set(g.wh.gain, LEVEL.whistle * wh * wh * (0.35 + 0.65 * gust) * (0.6 + 0.4 * gust2), 0.4);
      set(g.whF.frequency, 780 + 70 * S.wind + 380 * gust2 + 160 * gust, 0.5);
      set(g.leaf.gain, LEVEL.leaves * S.foliage * (0.1 + 0.9 * Math.pow(w, 0.9) * (0.45 + 0.55 * gust)) * (1 - 0.5 * e), 0.4);
      if (g.leafSrc) set(g.leafSrc.playbackRate, 0.85 + 0.3 * w, 0.6);
      set(g.luff.gain, LEVEL.luff * Math.pow(S.luff, 1.2) * (0.25 + 0.75 * w), 0.08);
      if (g.luffSrc) set(g.luffSrc.playbackRate, 0.78 + 0.55 * w + 0.1 * gust2, 0.3);
      const breath = 0.62 + 0.38 * Math.sin(time * 1.25 + 2.4 * vnoise(time * 0.19, seed + 31));
      set(g.br.gain, LEVEL.breath * S.fill * (0.25 + 0.75 * w) * breath * (0.6 + 0.4 * gust), 0.3);
      set(g.brF.frequency, 105 + 130 * S.fill * w + 30 * gust, 0.4);
      set(g.ins.gain, LEVEL.insects * open * open * (0.3 + 0.7 * S.foliage), 0.6);
      set(g.mus.gain, music * (0.55 + 0.3 * open + 0.4 * glow), 0.8);
      set(g.padF.frequency, 520 + 500 * vnoise(time * 0.05, seed + 43) + 250 * open + 300 * glow, 1.5);
    }
    const near = (name, o) => play(pickBuf(name, Ra), g.ev, o);
    if ((T.lap -= dt) <= 0) {
      const a = LEVEL.lap * ra(0.3, 1) * (0.8 + 0.5 * sp), p = ra(-0.7, 0.7);
      near("lap", { t: now, gain: a, pan: p, rate: ra(0.78, 1.25) * (1 + 0.15 * sp) });
      if (Ra() < 0.3) near("lap", { t: now + ra(0.12, 0.32), gain: a * ra(0.3, 0.6), pan: -p * 0.6, rate: ra(1, 1.4) });
      T.lap = ra(0.55, 2.3) / (1 + 2.2 * sp);
    }
    if ((T.knock -= dt) <= 0) {
      near("knock", { t: now, gain: LEVEL.knock * ra(0.4, 1), pan: ra(-0.3, 0.3), rate: ra(0.85, 1.15) });
      T.knock = ra(6, 19) / (1 + sp);
    }
    if ((T.trickle -= dt) <= 0) {
      near("trickle", { t: now, gain: LEVEL.trickle * ra(0.4, 1) * (0.7 + 0.6 * sp), pan: ra(-0.8, 0.8), rate: ra(0.8, 1.3) });
      T.trickle = ra(2.5, 9) / (1 + 2 * sp + S.sculling);
    }
    if ((T.drip -= dt * (e * e)) <= 0) {
      play(pickBuf("drip", Ra), g.ev, { t: now, gain: LEVEL.drip * ra(0.25, 1), pan: ra(-0.9, 0.9), rate: ra(0.75, 1.3), send: g.long, sendGain: ra(0.4, 0.9) });
      T.drip = Ra() < 0.25 ? ra(0.15, 0.5) : ra(0.8, 4.5);
    }
    const birdDens = open * (0.25 + 0.75 * S.foliage) + 0.04;
    if ((T.bird -= dt * birdDens) <= 0) {
      birdCall(now, birdDens);
      T.bird = Ra() < 0.3 ? ra(0.25, 0.8) : ra(1, 4.2);
    }
    const dh = Math.abs(S.heelRate - prevHeel), dtr = Math.abs(S.turnRate - prevTurn);
    prevHeel = S.heelRate;
    prevTurn = S.turnRate;
    stress2 = (stress2 + dh * 2.5 + dtr * 1.5 + (Math.abs(S.heelRate) * 0.7 + Math.abs(S.turnRate) * 0.3) * dt) * Math.exp(-dt / 4);
    creakCool -= dt;
    T.creak -= dt * (0.35 + 0.9 * S.fill * w + 0.3 * sp);
    const load = 0.45 + 0.55 * c01(S.fill * w * 1.5 + sp * 0.3);
    if (creakCool <= 0 && (stress2 > stressThr || T.creak <= 0)) {
      const rope = Ra() < 0.3, a = LEVEL.creak * ra(0.45, 1) * load * (stress2 > stressThr ? clamp(stress2 / stressThr, 1, 1.6) : 0.75);
      near(rope ? "rope" : "creak", { t: now, gain: a * (rope ? 0.6 : 1), pan: ra(-0.5, 0.5), rate: ra(0.8, 1.2) });
      stress2 = 0;
      stressThr = ra(0.28, 0.65);
      creakCool = ra(0.5, 1.7);
      T.creak = ra(7, 22);
    }
    T.sinceOar += dt;
    if (S.sculling > 0.15 && T.sinceOar > 3.2) {
      if ((T.oar -= dt) <= 0) {
        oarStroke(now, { pan: (Ra() < 0.5 ? -1 : 1) * 0.25, gain: 0.45 + 0.55 * S.sculling }, Ra);
        T.oar = 2.1 - 0.9 * S.sculling + ra(-0.1, 0.1);
      }
    } else T.oar = 0.2;
    glow *= Math.exp(-dt / 22);
    if (music > 1e-3) {
      const act = 0.45 + 0.55 * open + 1.2 * glow;
      if ((T.pad -= dt * act) <= 0) {
        chord(now);
        T.pad = rm(30, 62);
      }
      if ((T.pluck -= dt * act) <= 0) {
        phrase(now);
        T.pluck = Rm() < 0.25 ? rm(5, 9) : rm(15, 40);
      }
    }
  }
  function oarStroke(t, o, R) {
    play(pickBuf("oar", R), G.ev, { t, gain: EV.oar * o.gain, pan: o.pan, rate: (0.9 + 0.2 * R()) * (o.pitch0 || 1), must: true });
    if (R() < 0.45) play(pickBuf("rope", R), G.ev, { t: t + 0.25 + 0.2 * R(), gain: LEVEL.creak * 0.5 * o.gain, pan: o.pan, rate: 0.7 + 0.2 * R() });
  }
  function event(name, o) {
    if (!started || !ctx || live && ctx.state !== "running") return false;
    o = o || {};
    const p = clamp(num(o.pan, 0), -1, 1), a = c01(num(o.gain, 1)), pitch = clamp(num(o.pitch, 1), 0.25, 4), t = ctx.currentTime + 0.015, g = G, R = Re;
    const vr = (x) => 1 + (R() * 2 - 1) * x;
    switch (name) {
      case "discover":
        play(buffer("discover"), g.ev, { t, gain: EV.discover * a, pan: p * 0.5, rate: pitch, send: g.long, sendGain: 0.9, must: true });
        glow = 1;
        if (!padActive) T.pad = Math.min(T.pad, 3);
        T.pluck = Math.max(T.pluck, 9);
        break;
      case "lantern":
        play(buffer("lantern"), g.ev, { t, gain: EV.lantern * a, pan: p, rate: pitch * [1, 1.122, 1.335, 1.498][R() * 4 | 0], send: g.long, sendGain: 0.5, must: true });
        glow = Math.max(glow, 0.35);
        break;
      case "bump":
        play(pickBuf("bump", R), g.ev, { t, gain: EV.bump * (0.12 + 0.88 * a), pan: p, rate: pitch * vr(0.08) * (1.12 - 0.22 * a), must: true });
        stress2 += 0.2 * a;
        break;
      case "scrape":
        play(pickBuf("scrape", R), g.ev, { t, gain: EV.scrape * (0.2 + 0.8 * a), pan: p, rate: pitch * vr(0.12), must: true });
        break;
      case "tack":
        play(pickBuf("tack", R), g.ev, { t, gain: EV.tack * (0.3 + 0.7 * a), pan: p, rate: pitch * vr(0.06), must: true });
        creakCool = 1.2;
        break;
      case "heron":
        play(buffer("heron"), g.ev, { t, gain: EV.heron * a, pan: p, rate: pitch * vr(0.05), send: g.send, sendGain: 0.5, must: true });
        break;
      case "cat":
        if (o.purr === true || o.purr === void 0 && R() < 0.15) play(buffer("purr"), g.ev, { t, gain: EV.purr * a, pan: p, rate: pitch * vr(0.05), must: true });
        else play(pickBuf("meow", R), g.ev, { t, gain: EV.cat * a * (0.7 + 0.3 * R()), pan: p, rate: pitch * vr(0.07), must: true });
        break;
      case "bell":
        play(buffer("bell"), g.far, { t, gain: EV.bell * a, pan: p, rate: pitch, send: g.long, sendGain: 0.5, must: true });
        break;
      case "fish":
        play(pickBuf("fish", R), g.ev, { t, gain: EV.fish * a, pan: p, rate: pitch * vr(0.15), must: true });
        break;
      case "splash":
        play(pickBuf("splash", R), g.ev, { t, gain: EV.splash * (0.25 + 0.75 * a), pan: p, rate: pitch * vr(0.1), must: true });
        break;
      case "oar":
        T.sinceOar = 0;
        oarStroke(t, { pan: p, gain: a, pitch0: pitch }, R);
        break;
      default:
        return false;
    }
    return true;
  }
  return {
    start,
    setMaster(v) {
      master = c01(num(v, 1));
      if (G) G.master.gain.setTargetAtTime(master, ctx.currentTime, 0.05);
    },
    setMusic(v) {
      music = c01(num(v, 1));
    },
    update,
    event,
    // extras
    get context() {
      return ctx;
    },
    get running() {
      return !!ctx && started && (ctx.state === "running" || !live);
    },
    suspend() {
      if (ctx && live && ctx.suspend) ctx.suspend();
    },
    resume,
    stats() {
      return { persistent: st.persistent, transient: st.transient, total: st.persistent + st.transient, voices: st.voices, peakTransient: st.peakTransient, dropped: st.dropped, buffers: st.built, warmQueue: warm.length };
    },
    dispose() {
      if (ctx && live && ctx.close) ctx.close();
      started = false;
    }
  };
}

// src/audiotest.js
var SR = 48e3;
var STEP = 128 * 13 / SR;
var dB = (x) => x > 1e-12 ? 20 * Math.log10(x) : -240;
var r1 = (x) => Math.round(x * 10) / 10;
var lerp = (a, b, u) => a + (b - a) * Math.min(1, Math.max(0, u));
async function render(dur, stateFn, events = [], o = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * dur), SR), audio2 = createAudio({ context: ctx, seed: o.seed || 7, mix: o.mix });
  audio2.start();
  audio2.setMusic(o.music === void 0 ? 1 : o.music);
  let ei = 0, maxTotal = 0, maxVoices = 0;
  const trace = [];
  const tick = (t) => {
    while (ei < events.length && events[ei].t <= t) {
      const e = events[ei++];
      audio2.event(e.name, e.o || { pan: 0, gain: 1 });
    }
    audio2.update(STEP, stateFn(t));
    const s = audio2.stats();
    maxTotal = Math.max(maxTotal, s.total);
    maxVoices = Math.max(maxVoices, s.voices);
    if (Math.round(t / STEP) % 144 === 0) trace.push(s.total);
  };
  tick(0);
  for (let k = 1; k * STEP < dur; k++) ctx.suspend(k * STEP).then(() => {
    tick(k * STEP);
    ctx.resume();
  });
  const buf = await ctx.startRendering();
  await new Promise((r) => setTimeout(r, 50));
  return { L: buf.getChannelData(0), R: buf.getChannelData(1), stats: audio2.stats(), maxTotal, maxVoices, trace };
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}
function kweight(x) {
  const y = new Float32Array(x.length);
  let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, d1 = 0, d2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], s = 1.53512485958697 * v - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - 0.73248077421585 * b2;
    a2 = a1;
    a1 = v;
    b2 = b1;
    b1 = s;
    const u = s - 2 * c1 + c2 + 1.99004745483398 * d1 - 0.99007225036621 * d2;
    c2 = c1;
    c1 = s;
    d2 = d1;
    d1 = u;
    y[i] = u;
  }
  return y;
}
var meanSq = (x, a = 0, b = x.length) => {
  let s = 0;
  for (let i = a; i < b; i++) s += x[i] * x[i];
  return s / Math.max(1, b - a);
};
function analyse(L, R) {
  const n = L.length;
  let peak = 0, sum = 0, dcL = 0, dcR = 0, nan = 0;
  for (let i = 0; i < n; i++) {
    const l = L[i], r = R[i];
    if (l !== l || r !== r || !isFinite(l) || !isFinite(r)) {
      nan++;
      continue;
    }
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    sum += l * l + r * r;
    dcL += l;
    dcR += r;
  }
  const rms = Math.sqrt(sum / (2 * n));
  const lufs = -0.691 + 10 * Math.log10(meanSq(kweight(L)) + meanSq(kweight(R)) + 1e-20);
  const W = 0.4 * SR | 0, win = [];
  let silent = 0;
  for (let a = 0; a + W <= n; a += W) {
    const v = dB(Math.sqrt((meanSq(L, a, a + W) + meanSq(R, a, a + W)) / 2));
    win.push(v);
    if (v < -70) silent++;
  }
  win.sort((a, b) => a - b);
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N), P = new Float64Array(N / 2), hann = new Float64Array(N);
  for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  for (let a = 0; a + N <= n; a += N / 2) {
    for (let i = 0; i < N; i++) {
      re[i] = 0.5 * (L[a + i] + R[a + i]) * hann[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let k = 0; k < N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k];
  }
  const edges = [0, 120, 500, 2e3, 8e3, 1e9], bands = [0, 0, 0, 0, 0];
  let tot = 0, cen = 0;
  for (let k = 1; k < N / 2; k++) {
    const f = k * SR / N;
    tot += P[k];
    cen += P[k] * f;
    for (let b = 0; b < 5; b++) if (f >= edges[b] && f < edges[b + 1]) bands[b] += P[k];
  }
  return {
    peak_dB: r1(dB(peak)),
    rms_dB: r1(dB(rms)),
    crest_dB: r1(dB(peak) - dB(rms)),
    lufs: r1(lufs),
    centroid_Hz: Math.round(cen / (tot || 1)),
    bands_dB: bands.map((b) => r1(10 * Math.log10(b / (tot || 1) + 1e-12))),
    dc: +Math.max(Math.abs(dcL / n), Math.abs(dcR / n)).toExponential(1),
    nan,
    silent_windows: silent + "/" + win.length,
    win_p10_dB: r1(win[win.length * 0.1 | 0]),
    win_p50_dB: r1(win[win.length >> 1]),
    win_p90_dB: r1(win[win.length * 0.9 | 0])
  };
}
var calm = { speed: 0.5, wind: 2, fill: 0.4, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0.4, foliage: 0.3, sculling: 0, wake: 0.15 };
var EVLIST = [...EVENT_NAMES.map((n) => ({ name: n, o: { pan: 0, gain: 1, purr: false } })), { name: "cat", o: { pan: 0, gain: 1, purr: true }, label: "cat(purr)" }];
var SCEN = {
  rest_canyon: { dur: 24, fn: () => ({ speed: 0.03, wind: 0.8, fill: 0.1, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0.92, foliage: 0, sculling: 0, wake: 0 }) },
  rest_open: { dur: 24, fn: () => ({ speed: 0.03, wind: 1.2, fill: 0.15, luff: 0, heelRate: 0, turnRate: 0, rudder: 0, enclosure: 0, foliage: 0.5, sculling: 0, wake: 0 }) },
  fast_open: { dur: 24, fn: (t) => ({ speed: 3.3, wind: 6, fill: 0.9, luff: 0.03, heelRate: 0.12 * Math.sin(t * 1.7), turnRate: 0.05 * Math.sin(t * 0.6), rudder: 0.25 * Math.sin(t * 0.6), enclosure: 0, foliage: 0.8, sculling: 0, wake: 0.85 }) },
  gust_tack: {
    dur: 24,
    fn: (t) => {
      const tk = Math.max(0, 1 - Math.abs(t - 13) / 1.5), g = lerp(0, 1, (t - 5) / 4);
      return { speed: lerp(1.6, 3.4, (t - 5) / 5) * (1 - 0.6 * tk), wind: 3 + 4.6 * g, fill: 0.7 * (1 - tk) + 0.2 * g, luff: Math.min(1, tk * 1.3), heelRate: 0.25 * Math.sin(t * 2.3) * g + (t > 12 && t < 14 ? -0.6 * Math.sin((t - 12) * Math.PI) : 0), turnRate: 0.55 * tk, rudder: 0.9 * tk, enclosure: 0.2, foliage: 0.3, sculling: 0, wake: 0.3 + 0.5 * g };
    },
    ev: [{ t: 13.1, name: "tack", o: { pan: 0.1, gain: 1 } }]
  },
  canyon_sail: { dur: 24, fn: (t) => ({ speed: 1.8, wind: 3.5, fill: 0.6, luff: 0.05, heelRate: 0.08 * Math.sin(t), turnRate: 0, rudder: 0.1, enclosure: 0.85, foliage: 0.05, sculling: 0, wake: 0.45 }) },
  scull_calm: { dur: 24, fn: () => ({ ...calm, speed: 0.7, wind: 0.5, fill: 0, sculling: 0.7, enclosure: 0.6 }) },
  all_events: { dur: 32, fn: () => calm, ev: EVLIST.map((e, i) => ({ t: 1.5 + i * 2.2, ...e })) }
};
async function runScenario(name) {
  const s = SCEN[name], r = await render(s.dur, s.fn, s.ev || []);
  return { name, ...analyse(r.L, r.R), nodes_max: r.maxTotal, nodes_end: r.stats.total, persistent: r.stats.persistent, dropped: r.stats.dropped };
}
async function eventLevels() {
  const dur = 4 + EVLIST.length * 5, ev = EVLIST.map((e, i) => ({ t: 2 + i * 5, ...e }));
  const A = await render(dur, () => calm, [], { music: 0 }), B = await render(dur, () => calm, ev, { music: 0 });
  const n = A.L.length, D = new Float32Array(n);
  for (let i = 0; i < n; i++) D[i] = 0.5 * (B.L[i] - A.L[i] + B.R[i] - A.R[i]);
  const amb = Math.sqrt((meanSq(A.L) + meanSq(A.R)) / 2), W = 0.3 * SR | 0, out = [];
  for (const e of ev) {
    const a = e.t * SR | 0, b = Math.min(n, a + 5 * SR);
    let pk = 0, best = 0, mixPk = 0;
    for (let i = a; i < b; i++) {
      pk = Math.max(pk, Math.abs(D[i]));
      mixPk = Math.max(mixPk, Math.abs(B.L[i]), Math.abs(B.R[i]));
    }
    for (let i = a; i + W <= b; i += W >> 2) best = Math.max(best, meanSq(D, i, i + W));
    out.push({ event: e.label || e.name, peak_dB: r1(dB(pk)), loud300ms_dB: r1(dB(Math.sqrt(best))), over_ambience_dB: r1(dB(Math.sqrt(best)) - dB(amb)), mix_peak_dB: r1(dB(mixPk)) });
  }
  return { ambience_rms_dB: r1(dB(amb)), events: out };
}
async function stress() {
  const ev = [];
  for (let t = 0.5, i = 0; t < 45; t += 0.4, i++) ev.push({ t, name: EVENT_NAMES[i % EVENT_NAMES.length], o: { pan: Math.sin(i), gain: 0.5 + 0.5 * Math.abs(Math.cos(i * 1.3)) } });
  const fn = (t) => ({ speed: 2 + 2 * Math.sin(t * 0.2), wind: 4 + 4 * Math.sin(t * 0.13), fill: 0.5 + 0.5 * Math.sin(t * 0.3), luff: Math.max(0, Math.sin(t * 0.5)), heelRate: Math.sin(t * 3) * 0.5, turnRate: Math.sin(t * 2.1) * 0.5, rudder: Math.sin(t), enclosure: 0.5 + 0.5 * Math.sin(t * 0.17), foliage: 0.5 + 0.5 * Math.cos(t * 0.11), sculling: Math.max(0, Math.sin(t * 0.4)), wake: 0.5 });
  const r = await render(60, fn, ev), a = analyse(r.L, r.R);
  return { persistent: r.stats.persistent, nodes_max: r.maxTotal, voices_max: r.maxVoices, nodes_end: r.stats.total, dropped: r.stats.dropped, buffers: r.stats.buffers, trace_every_5s: r.trace, peak_dB: a.peak_dB, rms_dB: a.rms_dB, nan: a.nan };
}
async function idleNodes() {
  const ctx = new OfflineAudioContext(2, SR * 2, SR), audio2 = createAudio({ context: ctx, seed: 3 });
  const t0 = performance.now();
  audio2.start();
  const ms = performance.now() - t0;
  audio2.setMusic(0);
  return { persistent: audio2.stats().persistent, build_ms: Math.round(ms) };
}
async function liveSmoke(seconds = 6) {
  const audio2 = createAudio();
  const ts = performance.now(), ok = audio2.start(), startMs = Math.round(performance.now() - ts);
  audio2.start();
  for (let i2 = 0; i2 < 50 && audio2.context.state !== "running"; i2++) await new Promise((r) => setTimeout(r, 20));
  const t0 = performance.now();
  let frames = 0, last2 = t0, i = 0, nextEv = 0.5;
  await new Promise((res) => {
    const loop = (now) => {
      const t = (now - t0) / 1e3, dt = (now - last2) / 1e3;
      last2 = now;
      frames++;
      audio2.update(dt, { ...calm, speed: 2, wind: 5, luff: 0.3, heelRate: Math.sin(t * 3) * 0.4 });
      if (t > nextEv) {
        audio2.event(EVENT_NAMES[i++ % EVENT_NAMES.length], { pan: 0, gain: 0.8 });
        nextEv += 0.4;
      }
      t < seconds ? requestAnimationFrame(loop) : res();
    };
    requestAnimationFrame(loop);
  });
  const c = audio2.context, out = { started: ok, start_ms: startMs, state: c.state, currentTime: r1(c.currentTime), sampleRate: c.sampleRate, frames, stats: audio2.stats() };
  audio2.setMaster(0);
  audio2.dispose();
  return out;
}
var LAYERS = ["wind", "air", "wash", "gurgle", "rudder", "whistle", "leaves", "luff", "breath", "insects", "lap", "knock", "trickle", "drip", "creak", "bird", "pad", "pluck"];
async function layers(name, dur = 16) {
  const s = SCEN[name], out = {};
  for (const l of LAYERS) {
    const mix2 = { events: 0 };
    for (const k of LAYERS) mix2[k] = k === l ? 1 : 0;
    const r = await render(Math.min(dur, s.dur), s.fn, [], { mix: mix2 }), a = analyse(r.L, r.R);
    out[l] = [a.rms_dB, a.peak_dB, a.centroid_Hz];
  }
  return out;
}
async function runAll() {
  const scenarios = [];
  for (const k of Object.keys(SCEN)) scenarios.push(await runScenario(k));
  return { idle: await idleNodes(), scenarios, eventLevels: await eventLevels(), stress: await stress() };
}
window.__audiotest = { runAll, layers, runScenario, eventLevels, stress, idleNodes, liveSmoke, scenarios: Object.keys(SCEN) };
var $ = (id) => document.getElementById(id);
var state = { ...calm };
var audio = null;
var last = 0;
var ranges = { speed: [0, 4], wind: [0, 8], fill: [0, 1], luff: [0, 1], heelRate: [-1, 1], turnRate: [-1, 1], rudder: [-1, 1], enclosure: [0, 1], foliage: [0, 1], sculling: [0, 1], wake: [0, 1], master: [0, 1], music: [0, 1] };
var extra = { master: 1, music: 1 };
for (const [k, [a, b]] of Object.entries(ranges)) {
  const l = document.createElement("label"), v = k in state ? state[k] : extra[k];
  l.innerHTML = `<span>${k}</span><input type="range" min="${a}" max="${b}" step="0.01" value="${v}"> <b>${v}</b>`;
  l.querySelector("input").oninput = (e) => {
    const x = +e.target.value;
    l.querySelector("b").textContent = x;
    if (k in state) state[k] = x;
    else {
      extra[k] = x;
      if (audio) k === "master" ? audio.setMaster(x) : audio.setMusic(x);
    }
  };
  $("sliders").appendChild(l);
}
for (const n of [...EVENT_NAMES, "purr"]) {
  const b = document.createElement("button");
  b.textContent = n;
  b.onclick = () => audio && audio.event(n === "purr" ? "cat" : n, { pan: Math.random() * 1.2 - 0.6, gain: 1, purr: n === "purr" ? true : n === "cat" ? false : void 0 });
  $("events").appendChild(b);
}
$("start").onclick = () => {
  if (!audio) {
    audio = createAudio();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1e3);
      last = now;
      audio.update(dt, state);
      const s = audio.stats();
      $("status").textContent = `${audio.context ? audio.context.state : "-"} | nodes ${s.total} (${s.persistent} persistent) | voices ${s.voices}`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  audio.start();
};
$("offline").onclick = async () => {
  $("out").textContent = "rendering...";
  $("out").textContent = JSON.stringify(await runAll(), null, 1);
};
window.__ready = true;
