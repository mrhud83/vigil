// Recorded flights ("takes"). A take stores everything the machine needs to be drawn, sampled on the physics clock:
// fast channels at 60 Hz (positions, attitude, wing pose) and slow ones at 30 Hz (loads). Playback is a pure function of time:
// channels are read with a C1 cubic, and the cloth is recomputed on its own fixed 240 Hz clock from the start of the take
// (with checkpoints), then interpolated, so any time step down to any fraction of a frame gives the same picture.
import { createCloth } from './cloth.js';

const L = { pos: 0, quat: 3, vel: 7, om: 10, fa: 13, al: 16, sm: 19, wind: 22, cg: 25, lat: 28, fore: 29, tailP: 30, tailY: 31, phase: 32, flap: 33, hz: 34, legs: 35, V: 36, alpha: 37, beta: 38, agl: 39, stall: 40, ropeR: 41, ropeL: 42, creak: 43, gust: 44, ground: 45, stam: 46, avoid: 47, tailLoad: 48, wing: 49, ws: 22 };
L.slow = L.wing + 2 * L.ws; L.ss = 36;                          // slow block per wing: load, alpha, q, stall at the nine stations
export const LAYOUT = L, NV = L.slow + 2 * L.ss, NFAST = L.slow;
const WIDE = new Set([0, 1, 2, 3, 4, 5, 6, L.phase]);           // kept as float32, the rest as 16 bit

const b64 = {
  enc(u8) { if (typeof Buffer !== 'undefined') return Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString('base64'); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); },
  dec(s) { if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(s, 'base64')); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
};

export function createRecorder({ hz, sweep = 0 }) {
  let on = false, k = 0, rows = [], meta = {}; const every = Math.round(hz / 60);
  return {
    get active() { return on; }, get seconds() { return (rows.length - 1) / 60; },
    start(v, m) { on = true; k = 0; meta = m; rows = [Float32Array.from(v)]; rows[0].d = Float64Array.from(v.subarray(0, 3)); },
    tick(v) { if (!on) return; if (++k % every) return; const r = Float32Array.from(v); r.d = Float64Array.from(v.subarray(0, 3)); rows.push(r); },
    stop() {
      if (!on) return null; on = false; const n = rows.length, sl = Math.ceil((n - 1) / 2) + 1, o = [rows[0].d[0], rows[0].d[1], rows[0].d[2]].map(Math.round), scale = [];
      const wide = new Float32Array(WIDE.size * n), fast = new Int16Array((NFAST - WIDE.size) * n), slow = new Int16Array((NV - NFAST) * sl); let w = 0, f = 0;
      const quant = (get, cnt, out, at) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < cnt; i++) { const x = get(i); if (x < lo) lo = x; if (x > hi) hi = x; } const mid = (lo + hi) / 2, s = Math.max((hi - lo) / 2, 1e-9) / 32767; scale.push(+mid.toPrecision(8), +s.toPrecision(8)); for (let i = 0; i < cnt; i++) out[at + i] = Math.round((get(i) - scale[scale.length - 2]) / scale[scale.length - 1]); };
      for (let c = 0; c < NFAST; c++) { if (WIDE.has(c)) { for (let i = 0; i < n; i++) wide[w * n + i] = c < 3 ? rows[i].d[c] - o[c] : rows[i][c]; w++; } else { quant(i => rows[i][c], n, fast, f * n); f++; } }
      for (let c = NFAST; c < NV; c++) quant(i => rows[Math.min(n - 1, i * 2)][c], sl, slow, (c - NFAST) * sl);
      const u8 = a => b64.enc(new Uint8Array(a.buffer));
      return { format: 'nibbio-take', version: 1, ...meta, hz: 60, frames: n, duration: (n - 1) / 60, sweep, origin: o, scale, wide: u8(wide), fast: u8(fast), slow: u8(slow) };
    }
  };
}

export function openTake(take) { // -> sample(t, out)
  if (take.format !== 'nibbio-take' || take.version !== 1) throw new Error('not a nibbio take');
  const n = take.frames, sl = Math.ceil((n - 1) / 2) + 1, W = new Float32Array(b64.dec(take.wide).buffer), F = new Int16Array(b64.dec(take.fast).buffer), S = new Int16Array(b64.dec(take.slow).buffer), sc = take.scale, D = (n - 1) / 60;
  const cub = (A, o, cnt, x) => { // Catmull-Rom, clamped at the ends
    let i = Math.floor(x); if (i > cnt - 2) i = cnt - 2; if (i < 0) i = 0; const u = x - i, b = A[o + i], c = A[o + i + 1], a = i ? A[o + i - 1] : 2 * b - c, d = i < cnt - 2 ? A[o + i + 2] : 2 * c - b, m0 = (c - a) / 2, m1 = (d - b) / 2, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c + (u3 - u2) * m1; };
  return {
    duration: D,
    sample(t, v) {
      t = Math.min(D, Math.max(0, t)); let w = 0, f = 0, k = 0;
      for (let c = 0; c < NFAST; c++) { if (WIDE.has(c)) { v[c] = cub(W, w * n, n, t * 60) + (c < 3 ? take.origin[c] : 0); w++; } else { v[c] = sc[k] + sc[k + 1] * cub(F, f * n, n, t * 60); f++; k += 2; } }
      for (let c = NFAST; c < NV; c++) { v[c] = sc[k] + sc[k + 1] * cub(S, (c - NFAST) * sl, sl, t * 30); k += 2; }
      return v;
    }
  };
}

const CH = 240, CP = 240;                                        // cloth clock, checkpoint spacing in steps
export function createPlayer({ take, rig, gain, cloth: want = true, out = null }) {
  const T = openTake(take), v = new Float64Array(NV), d = new Float64Array(NV), cloth = want ? createCloth({ rig, gain, out, sweep: take.sweep }) : null, saved = new Map(); let k = -1;
  function seek(n) { // cloth state "cur" at step n, "prev" at n-1
    if (k < 0 || n < k || n - k > CP * 1.5) { // go back to the nearest checkpoint
      let c = Math.floor(n / CP) * CP; while (c > 0 && !saved.has(c)) c -= CP;
      if (k < 0 || n < k || c > k) { if (c > 0) { cloth.restore(saved.get(c)); k = c; } else { T.sample(0, d); cloth.settle(d); saved.set(0, null); k = 0; } }
    }
    while (k < n) { k++; T.sample(k / CH, d); cloth.sub(1 / CH, d); if (k % CP === 0 && !saved.has(k)) saved.set(k, cloth.save()); }
  }
  return { take, duration: T.duration, cloth,
    at(t) { t = Math.min(T.duration, Math.max(0, t)); if (cloth) { const x = t * CH, n = Math.max(1, Math.ceil(x - 1e-9)); seek(n); cloth.interpolate(x - (n - 1)); } return T.sample(t, v); } };
}
