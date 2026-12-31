// Off the main thread: building geometry at every level of detail, the sky-visibility map, tree lists. Messages: { id, cmd, ... } -> { id, ...result }
import { parse, buildBatch } from './worker-geo.js';
export async function gunzip(buf) { return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
let recs = new Map(), TILE = 256, drop = new Set(), polys = [];
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const at = (x, z) => polys.some((p) => inPoly(p, x, z));
const buffers = (o, L = []) => { for (const k in o) { const v = o[k]; if (ArrayBuffer.isView(v)) L.push(v.buffer); else if (v && typeof v === 'object' && !Array.isArray(v)) buffers(v, L); } return L; };

const CMD = {
  async records({ blob, index }) { TILE = index.tile; for (const t of index.tiles) { const u = await gunzip(blob.slice(t.at, t.at + t.size)); recs.set(t.i + ',' + t.j, parse(u.buffer, (t.i + 0.5) * TILE, (t.j + 0.5) * TILE)); } return { n: recs.size }; },
  drop(m) { drop = new Set(m.ids); polys = m.polys; return {}; },
  // span: how many tiles on a side
  build({ i, j, span, detail, facades, planes }) { const L = []; for (let b = 0; b < span; b++) for (let a = 0; a < span; a++) { const r = recs.get((i + a) + ',' + (j + b)); if (r) L.push(...r); } const ox = (i + span / 2) * TILE, oz = (j + span / 2) * TILE, oy = 60; return { ox, oy, oz, ...buildBatch(L, detail, ox, oy, oz, { drop, dropAt: at, facades, planes }) }; },
  // R sky visibility, G roof height round about / 4 per metre, B ground - 35 m, 2 per metre
  sky({ vis, roof, w, h, box, terrain: T }) { const o = new Uint8Array(w * h * 4), cx = box[2] / w, cz = box[3] / h; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (box[0] + (i + 0.5) * cx - T.x0) / T.cell, z = (box[1] + (j + 0.5) * cz - T.z0) / T.cell, a = Math.floor(x), b = Math.floor(z), f = x - a, g = z - b, q = b * T.nx + a, H = (T.h[q] * (1 - f) + T.h[q + 1] * f) * (1 - g) + (T.h[q + T.nx] * (1 - f) + T.h[q + T.nx + 1] * f) * g, k = j * w + i; o[k * 4] = vis[k]; o[k * 4 + 1] = roof[k]; o[k * 4 + 2] = Math.max(0, Math.min(255, (H - 35) * 2)); o[k * 4 + 3] = 255; } return { data: o }; },
  // trees grouped into bigger squares; keep: share of trees shown
  async trees({ blob, index, merge, keep }) {
    const G = new Map(), S = index.tile;
    for (const [i, j, n, a, size, y0] of index.tiles) { const u = await gunzip(blob.slice(a, a + size)), k = Math.floor(i / merge) + ',' + Math.floor(j / merge); if (!G.has(k)) G.set(k, []); const pos = [], dat = []; for (let q = 0; q < n; q++) { const sp = u[n * 6 + q], rr = u[n * 8 + q]; if (keep < 1 && ((q * 2654435761 >>> 0) / 4294967296) > keep) continue; pos.push(i * S + (u[q] | u[n + q] << 8) / index.quant, y0 + (u[n * 4 + q] | u[n * 5 + q] << 8) / 16, j * S + (u[n * 2 + q] | u[n * 3 + q] << 8) / index.quant); dat.push(sp, u[n * 7 + q], rr, (q * 197 + i * 31 + j * 57) & 255); } G.get(k).push([pos, dat]); }
    const out = []; for (const L of G.values()) { let n = 0; for (const [p] of L) n += p.length / 3; if (!n) continue; const P = new Float32Array(n * 3), D = new Uint8Array(n * 4); let o = 0; for (const [p, d] of L) { P.set(p, o * 3); D.set(d, o * 4); o += p.length / 3; } let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let q = 0; q < n; q++) { const x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } out.push({ P, D, n, box: [x0, y0, z0, x1, y1, z1] }); }
    const r = {}; out.forEach((g, i) => { r['g' + i] = g; }); r.count = out.length; return r;
  },
};
self.onmessage = async ({ data: m }) => { try { const r = await CMD[m.cmd](m); self.postMessage({ id: m.id, ...r }, buffers(r)); } catch (e) { self.postMessage({ id: m.id, error: String(e.stack || e) }); } };
