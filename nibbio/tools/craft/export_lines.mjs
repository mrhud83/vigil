// node export_lines.mjs > lines.json : rib, spar and hem lines in cloth-atlas space (metres), for author_textures.py
import { readFileSync } from 'fs';
const src = readFileSync(new URL('../../src/craft/rig.js', import.meta.url), 'utf8');
const R = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const xz = p => [p[0], p[2]], N = 60, out = { ribs: [], le: [], hem: [], mid: [] };
for (const r of R.RIBS) out.ribs.push(Array.from({ length: 41 }, (_, k) => xz(R.wingSurface(r.col, k / 40))));
for (let i = 0; i <= N; i++) { const g = 23 * i / N; out.le.push(xz(R.wingSurface(g, 0))); out.hem.push(xz(R.wingSurface(g, R.clothRowV(g, 13)))); out.mid.push(xz(R.midCurve.at(i / N))); }
// tail: distance along z, signed arc from the ridge
out.tail = [0, 3, 4, 5, 8].map(c => Array.from({ length: 41 }, (_, k) => { const t = k / 40; let s = 0, a = R.tailSurface(4, t); const n = Math.abs(c - 4) * 6, d = Math.sign(c - 4); for (let i = 1; i <= n; i++) { const b = R.tailSurface(4 + d * i / 6, t); s += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; } return [R.tailSurface(c, t)[2], s * d]; }));
console.log(JSON.stringify(out));
