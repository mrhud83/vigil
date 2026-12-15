// The boat: a small weathered lateen-rigged working boat with a black cat on the bow.
// Boat-local frame: +Z bow, +Y up, +X port. Waterline y=0. Units: metres.
import * as THREE from 'three';
import {surface, pbr, tex, model, MOBILE} from './assets.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, pow = Math.pow, max = Math.max, min = Math.min, sqrt = Math.sqrt;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(20240611);
const whenLoaded = t => new Promise(res => { let n = 0; const c = () => (t.image && t.image.width > 0) || n++ > 600 ? res(t) : setTimeout(c, 40); c(); });
function cloneTex(t, rx, ry) { const c = t.clone(); c.repeat.set(rx, ry); whenLoaded(t).then(() => { c.needsUpdate = true; }); return c; }
function chain(m, key, fn) { const prev = m.onBeforeCompile, pk = m.customProgramCacheKey; m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); fn(sh, r); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|' + key; }; m.needsUpdate = true; return m; }

// ---------------------------------------------------------------- geometry accumulator
// Scanned painted planks: v-bands that each hold exactly one plank of blue_painted_planks, so every strake/board shows one real board.
const BANDS = [[0.75, 0.86], [0.58, 0.69], [0.415, 0.52], [0.245, 0.35], [0.085, 0.185]];
class G {
  constructor(kind) { this.kind = kind; this.p = []; this.n = []; this.uv = []; this.i = []; this.t = []; this.w = []; this.tint = [1, 1, 1]; this.wear = 0; this.tintFn = null; this.piece(0.1); }
  piece(pw = 0.1) { this.u0 = R() * 9; this.r0 = R() * 5; const b = BANDS[(R() * BANDS.length) | 0]; const f = R() < 0.5; this.b0 = b[f ? 0 : 1]; this.b1 = b[f ? 1 : 0]; this.pw = pw; return this; }
  paint(tint, wear, j = 0.08) { const k = 1 + (R() - 0.5) * 2 * j; this.tint = [tint[0] * k, tint[1] * k * (1 + (R() - 0.5) * j), tint[2] * k]; this.wear = wear; return this; }
  v(px, py, pz, nx, ny, nz, along, ac) { const k = this.p.length / 3; this.p.push(px, py, pz); this.n.push(nx, ny, nz); let u, v;
    if (this.kind === 'paint') { u = this.u0 + along / 1.3; v = this.b0 + (this.b1 - this.b0) * ac; }
    else if (this.kind === 'wood') { u = this.r0 + ac * this.pw / 0.6; v = this.u0 + along / 0.9; }
    else if (this.kind === 'rope') { u = along / this.pw; v = ac; }
    else { u = this.u0 + along / 0.4; v = this.r0 + ac * this.pw / 0.4; }
    this.uv.push(u, v);
    if (this.kind === 'paint') { let t = this.tint, w = this.wear; if (this.tintFn) { const r = this.tintFn(px, py, pz); if (r) { t = r[0]; w = r[1]; } } this.t.push(t[0], t[1], t[2]); this.w.push(w); }
    return k; }
  tri(a, b, c) { const p = this.p, n = this.n; const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2];
    const e1x = p[b * 3] - ax, e1y = p[b * 3 + 1] - ay, e1z = p[b * 3 + 2] - az, e2x = p[c * 3] - ax, e2y = p[c * 3 + 1] - ay, e2z = p[c * 3 + 2] - az;
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    const d = cx * (n[a * 3] + n[b * 3] + n[c * 3]) + cy * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + cz * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
    if (cx * cx + cy * cy + cz * cz < 1e-14) return; if (d >= 0) this.i.push(a, b, c); else this.i.push(a, c, b); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  grid(nr, nc, fn) { const base = this.p.length / 3, o = {};
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { fn(i, j, o); this.v(o.x, o.y, o.z, o.nx, o.ny, o.nz, o.al, o.ac); }
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = base + i * nc + j; this.quad(a, a + 1, a + nc + 1, a + nc); } return base; }
  fan(idx, nx, ny, nz) { const p = this.p; let cx = 0, cy = 0, cz = 0; const ids = [];
    for (const k of idx) { cx += p[k * 3]; cy += p[k * 3 + 1]; cz += p[k * 3 + 2]; } cx /= idx.length; cy /= idx.length; cz /= idx.length;
    const c = this.v(cx, cy, cz, nx, ny, nz, 0.03, 0.5);
    for (const k of idx) ids.push(this.v(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], nx, ny, nz, 0, 0.5 + 0.4 * sin(ids.length * 1.7)));
    for (let k = 0; k < ids.length; k++) this.tri(c, ids[k], ids[(k + 1) % ids.length]); }
  // frames: [{o,x,y,s?,sx?,sy?}], sec: closed list of {x,y,nx,ny,a}; caps bit0 start, bit1 end
  sweep(frames, sec, caps = 0) { const nc = sec.length; let len = 0; const base = this.p.length / 3;
    for (let i = 0; i < frames.length; i++) { const f = frames[i]; if (i) len += f.o.distanceTo(frames[i - 1].o); const sx = f.sx ?? f.s ?? 1, sy = f.sy ?? f.s ?? 1;
      for (let j = 0; j < nc; j++) { const q = sec[j], a = q.x * sx, b = q.y * sy;
        this.v(f.o.x + f.x.x * a + f.y.x * b, f.o.y + f.x.y * a + f.y.y * b, f.o.z + f.x.z * a + f.y.z * b, f.x.x * q.nx + f.y.x * q.ny, f.x.y * q.nx + f.y.y * q.ny, f.x.z * q.nx + f.y.z * q.ny, len, q.a); } }
    for (let i = 0; i < frames.length - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = base + i * nc + j; this.quad(a, a + 1, a + nc + 1, a + nc); }
    const n = frames.length; const ring = i => Array.from({length: nc - 1}, (_, j) => base + i * nc + j);
    if (caps & 1) { const t = frames[0].o.clone().sub(frames[1].o).normalize(); this.fan(ring(0), t.x, t.y, t.z); }
    if (caps & 2) { const t = frames[n - 1].o.clone().sub(frames[n - 2].o).normalize(); this.fan(ring(n - 1), t.x, t.y, t.z); }
    return base; }
  add(geo, m, us = 1, vs = 1) { const base = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, v = V(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.uv.push(this.u0 + U.getX(i) * us, this.r0 + U.getY(i) * vs); if (this.kind === 'paint') { this.t.push(...this.tint); this.w.push(this.wear); } }
    const I = geo.index; const det = m.determinant() < 0;
    for (let i = 0; i < I.count; i += 3) { const a = base + I.getX(i), b = base + I.getX(i + 1), c = base + I.getX(i + 2); if (det) this.i.push(a, c, b); else this.i.push(a, b, c); } geo.dispose(); }
  get tris() { return this.i.length / 3; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.kind === 'paint') { g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.t, 3)); g.setAttribute('aWear', new THREE.Float32BufferAttribute(this.w, 1)); }
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
function rectSec(w, h, c = 0.006) { const x = w / 2, y = h / 2; c = min(c, x * 0.45, y * 0.45); return [
  {x: x - c, y, nx: 0, ny: 1, a: 1}, {x: -x + c, y, nx: 0, ny: 1, a: 0}, {x: -x, y: y - c, nx: -1, ny: 0, a: 0}, {x: -x, y: -y + c, nx: -1, ny: 0, a: 1},
  {x: -x + c, y: -y, nx: 0, ny: -1, a: 1}, {x: x - c, y: -y, nx: 0, ny: -1, a: 0}, {x, y: -y + c, nx: 1, ny: 0, a: 0}, {x, y: y - c, nx: 1, ny: 0, a: 1}, {x: x - c, y, nx: 0, ny: 1, a: 1}]; }
function circSec(r, n, mirror = false) { const o = []; for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI; o.push({x: r * cos(a), y: r * sin(a), nx: cos(a), ny: sin(a), a: mirror ? abs(2 * k / n - 1) : k / n}); } return o; }
function framesOf(pts, up = V(0, 1, 0)) { const n = pts.length, out = []; let px = null;
  for (let i = 0; i < n; i++) { const t = pts[min(i + 1, n - 1)].clone().sub(pts[max(i - 1, 0)]).normalize(); let x = V().crossVectors(up, t); if (x.lengthSq() < 1e-3) x.crossVectors(V(1, 0, 0.01), t); x.normalize(); if (px && px.dot(x) < 0) x.negate(); px = x;
    out.push({o: pts[i], x, y: V().crossVectors(t, x).normalize()}); } return out; }
const smooth = (pts, n) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
function tube(g, pts, r, sides = 6, caps = 0, taper = null) { const f = framesOf(pts); if (taper) f.forEach((q, i) => { q.s = taper(i / (f.length - 1)); }); g.pw = r * 5.5; return g.sweep(f, circSec(r, sides), caps); }
function ring(g, c, axis, Rr, r, seg = 14, arc = 2 * PI) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); const m = new THREE.Matrix4().compose(c, q, V(1, 1, 1)); g.add(new THREE.TorusGeometry(Rr, r, 6, seg, arc), m, 6, 1); }
function box(g, c, sx, sy, sz, rot = null, c2 = 0.006) { // chamfered board, long axis = z of its own frame
  const q = rot || new THREE.Quaternion(); const ax = V(1, 0, 0).applyQuaternion(q), ay = V(0, 1, 0).applyQuaternion(q), az = V(0, 0, 1).applyQuaternion(q);
  g.piece(sx); g.sweep([{o: c.clone().addScaledVector(az, -sz / 2), x: ax, y: ay}, {o: c.clone().addScaledVector(az, sz / 2), x: ax, y: ay}], rectSec(sx, sy, c2), 3); }

// ---------------------------------------------------------------- hull form
const BMAX = 1.15, DR = -0.38, SKIN = 0.03, MZ = 1.25, MAST_TOP = 6.2;
const Lf = y => 3.74 + 0.13 * y - 0.9 * pow(max(0, 0.22 - y), 2);
const La = y => 3.46 + 0.10 * y - 0.7 * pow(max(0, 0.15 - y), 2);
const sheer = s => 0.62 + (s > 0 ? 0.56 : 0.36) * pow(abs(s), 2.3);
const keelY = s => DR * (1 - 0.5 * pow(abs(s), 4));
const halfB = s => BMAX * (1 - pow(abs(s), s > 0 ? 2.3 : 2.7));
function hullPt(s, u, o = [0, 0, 0]) { const as = abs(s), a = 0.85 + 0.9 * pow(as, 2.5), th = u * PI / 2; const w = pow(sin(th), a), h = 1 - pow(max(cos(th), 0), 1.4);
  const yk = keelY(s), y = yk + (sheer(s) - yk) * h; o[0] = max(halfB(s) * w * (1 + 0.06 * h * h), 0.04); o[1] = y; o[2] = s * (s > 0 ? Lf(y) : La(y)); return o; }
function hullFrame(s, u) { const e = 2e-3, p = hullPt(s, u), a = hullPt(min(s + e, 1), u), a2 = hullPt(max(s - e, -1), u), b = hullPt(s, min(u + e, 1)), b2 = hullPt(s, max(u - e, 0));
  const ts = V(a[0] - a2[0], a[1] - a2[1], a[2] - a2[2]).normalize(), tu = V(b[0] - b2[0], b[1] - b2[1], b[2] - b2[2]).normalize(); const n = V().crossVectors(tu, ts).normalize();
  if (n.x * (p[0] + 0.2) + n.y * (p[1] - 1.2) < 0) n.negate(); return {p: V(p[0], p[1], p[2]), n, ts, tu}; }
const uAtY = (s, y) => { const yk = keelY(s), h = clamp((y - yk) / (sheer(s) - yk), 0, 1); return Math.acos(pow(1 - h, 1 / 1.4)) * 2 / PI; };
const innerAt = (s, y, off = SKIN) => { const f = hullFrame(s, uAtY(s, y)); return f.p.addScaledVector(f.n, -off); };
const sOfZ = (z, y) => z > 0 ? z / Lf(y) : z / La(y);
function girthTable(s) { const N = 48, t = new Float32Array(N + 1); let p = hullPt(s, 0), q = [0, 0, 0]; for (let k = 1; k <= N; k++) { hullPt(s, k / N, q); t[k] = t[k - 1] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q.slice(); } return t; }
function fracToU(t, f) { const N = t.length - 1, L = t[N] * f; let k = 1; while (k < N && t[k] < L) k++; return (k - 1 + (L - t[k - 1]) / max(t[k] - t[k - 1], 1e-9)) / N; }
const NST = 12, STW = [1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.2, 0.8, 0.75, 0.75, 0.7], EDGE = [0];
{ const tot = STW.reduce((a, b) => a + b, 0); let c = 0; for (const w of STW) { c += w; EDGE.push(c / tot); } }
const TEAL = [0.05, 0.31, 0.31], RED = [0.55, 0.085, 0.03], WHITE = [0.72, 0.69, 0.60], PALE = [0.80, 0.76, 0.66], BARE = [0.5, 0.45, 0.4];

// ---------------------------------------------------------------- procedural textures (original)
function ropeTextures() { const S = 64, c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = c.height = n.width = n.height = S; const cc = c.getContext('2d'), nc = n.getContext('2d'); const ci = cc.createImageData(S, S), ni = nc.createImageData(S, S); const r = rng(7);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, ph = (u * 2 + v * 3) % 1, h = sin(PI * ph), dh = cos(PI * ph) * PI; const fib = 0.86 + 0.14 * sin((u * 2 + v * 3) * 2 * PI * 7 + sin(u * 2 * PI * 3) * 2) + (r() - 0.5) * 0.12; const sh = (0.74 + 0.26 * pow(h, 0.6)) * fib; const k = (y * S + x) * 4;
    ci.data[k] = 196 * sh; ci.data[k + 1] = 176 * sh; ci.data[k + 2] = 146 * sh; ci.data[k + 3] = 255; const nx = -dh * 2 * 0.22, ny = -dh * 3 * 0.22, l = Math.hypot(nx, ny, 1); ni.data[k] = (nx / l * 0.5 + 0.5) * 255; ni.data[k + 1] = (-ny / l * 0.5 + 0.5) * 255; ni.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[k + 3] = 255; }
  cc.putImageData(ci, 0, 0); nc.putImageData(ni, 0, 0); const map = new THREE.CanvasTexture(c), nrm = new THREE.CanvasTexture(n); map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, nrm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } return {map, nrm}; }

// Sail geometry definition (rig-local: origin on the mast axis at the waterline, +Z forward, sail plane at x = XO)
const XO = 0.165, T0 = V(XO, 1.42, 1.55), CL = V(XO, 2.25, -3.95), T1 = V(XO, 2.50, 1.80), PK = V(XO, 9.9, -4.0);
const YD = PK.clone().sub(T1).normalize(), YP = V(0, -YD.z, YD.y), BD = CL.clone().sub(T0).normalize(), BP = V(0, -BD.z, BD.y);
const headPt = a => T1.clone().lerp(PK, a).addScaledVector(YP, -0.32 * pow(max(0, a - 0.3), 2) + 0.05 * a), footPt = a => T0.clone().lerp(CL, a);
const yardAxis = a => headPt(a).addScaledVector(YP, 0.078), boomAxis = a => footPt(a).addScaledVector(BP, -0.062);
const SB = {z0: -4.15, z1: 1.95, y0: 1.3, y1: 10.05};
function sailTexture() { const W = MOBILE ? 1024 : 2048, H = MOBILE ? 1024 : 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(99);
  const px = z => (z - SB.z0) / (SB.z1 - SB.z0) * W, py = y => (1 - (y - SB.y0) / (SB.y1 - SB.y0)) * H, mx = W / (SB.z1 - SB.z0), my = H / (SB.y1 - SB.y0);
  const P = (a, b) => { const f = footPt(a), h = headPt(a); return [px(lerp(f.z, h.z, b)), py(lerp(f.y, h.y, b))]; };
  x.fillStyle = '#c9642a'; x.fillRect(0, 0, W, H);
  const PW = 0.36, np = Math.ceil((SB.z1 - SB.z0) / PW);
  for (let k = 0; k < np; k++) { const x0 = px(SB.z0 + k * PW), w = PW * mx; x.fillStyle = `hsl(${19 + r() * 7},${68 + r() * 10}%,${45 + r() * 7}%)`; x.fillRect(x0, 0, w + 1, H);
    for (let i = 0; i < 150; i++) { const sx = x0 + r() * w, sy = r() * H, len = (0.3 + r() * 2.5) * my; x.fillStyle = r() < 0.5 ? `rgba(60,20,5,${0.03 + r() * 0.06})` : `rgba(255,190,110,${0.03 + r() * 0.06})`; x.fillRect(sx, sy, 1 + r() * 4, len); }
    const g = x.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, 'rgba(40,12,0,0.16)'); g.addColorStop(0.2, 'rgba(40,12,0,0)'); g.addColorStop(0.75, 'rgba(255,200,120,0.05)'); g.addColorStop(1, 'rgba(40,12,0,0.12)'); x.fillStyle = g; x.fillRect(x0, 0, w + 1, H); }
  for (let i = 0; i < 110; i++) { const cx = r() * W, cy = r() * H, rr = (0.15 + r() * r() * 1.4) * mx, d = r() < 0.6; const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, d ? `rgba(58,24,8,${0.08 + r() * 0.16})` : `rgba(240,170,95,${0.06 + r() * 0.12})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.save(); x.translate(cx, cy); x.scale(1, 1.5 + r() * 2); x.translate(-cx, -cy); x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); x.restore(); }
  { const g = x.createLinearGradient(0, py(1.4), 0, py(5)); g.addColorStop(0, 'rgba(45,20,8,0.30)'); g.addColorStop(1, 'rgba(45,20,8,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  for (let i = 0; i < 46; i++) { const a = r(), h = P(a, 1), len = (0.3 + r() * r() * 2.2) * my, w = 3 + r() * 14; const g = x.createLinearGradient(0, h[1], 0, h[1] + len); g.addColorStop(0, `rgba(40,18,8,${0.12 + r() * 0.2})`); g.addColorStop(1, 'rgba(40,18,8,0)'); x.fillStyle = g; x.fillRect(h[0] - w / 2, h[1], w, len); }
  // seams: lapped double cloth + stitch rows
  for (let k = 1; k < np; k++) { const x0 = px(SB.z0 + k * PW); x.fillStyle = 'rgba(52,18,4,0.30)'; x.fillRect(x0 - 0.016 * mx, 0, 0.032 * mx, H); x.fillStyle = 'rgba(30,8,0,0.55)'; x.fillRect(x0 - 0.016 * mx - 1, 0, 2, H); x.fillRect(x0 + 0.016 * mx - 1, 0, 2, H);
    x.strokeStyle = 'rgba(235,190,130,0.40)'; x.lineWidth = 1.3; x.setLineDash([5, 4]); for (const o of [-0.008, 0.008]) { x.beginPath(); x.moveTo(x0 + o * mx, 0); x.lineTo(x0 + o * mx, H); x.stroke(); } x.setLineDash([]); }
  // reef bands + patches
  for (const b of [0.15, 0.31]) { x.strokeStyle = 'rgba(55,20,6,0.30)'; x.lineWidth = 0.07 * my; x.beginPath(); for (let a = 0; a <= 1.001; a += 0.05) { const q = P(a, b * (1 - 0.35 * a)); a ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.stroke(); }
  for (let i = 0; i < 4; i++) { const q = P(0.15 + r() * 0.8, 0.1 + r() * 0.75), w = (0.2 + r() * 0.3) * mx, h = (0.25 + r() * 0.4) * my; x.save(); x.translate(q[0], q[1]); x.rotate((r() - 0.5) * 0.3); x.fillStyle = `hsla(${16 + r() * 9},${58 + r() * 14}%,${38 + r() * 10}%,0.8)`; x.fillRect(-w / 2, -h / 2, w, h); x.strokeStyle = 'rgba(30,8,0,0.6)'; x.lineWidth = 2; x.strokeRect(-w / 2, -h / 2, w, h); x.strokeStyle = 'rgba(235,190,130,0.5)'; x.setLineDash([5, 4]); x.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10); x.setLineDash([]); x.restore(); }
  // hems
  const outline = () => { x.beginPath(); const q0 = P(0, 0); x.moveTo(q0[0], q0[1]); for (let a = 0.05; a <= 1.001; a += 0.05) { const q = P(a, 0); x.lineTo(q[0], q[1]); } for (let a = 1; a >= -0.001; a -= 0.05) { const q = P(max(a, 0), 1); x.lineTo(q[0], q[1]); } x.closePath(); };
  x.lineJoin = 'round'; outline(); x.strokeStyle = 'rgba(50,18,5,0.42)'; x.lineWidth = 0.16 * mx; x.stroke(); outline(); x.strokeStyle = 'rgba(28,8,0,0.5)'; x.lineWidth = 0.035 * mx; x.stroke();
  // tears and holes (alpha); dark frayed rim first
  const holes = [[0.62, 0.965, 0.16, 0.10], [0.70, 0.93, 0.06, 0.09], [0.76, 0.955, 0.10, 0.07], [0.83, 0.90, 0.05, 0.11], [0.88, 0.94, 0.09, 0.08], [0.50, 0.975, 0.11, 0.05], [0.22, 0.95, 0.10, 0.16], [0.30, 0.90, 0.04, 0.07],
    [0.965, 0.52, 0.12, 0.2], [0.95, 0.60, 0.05, 0.07], [0.93, 0.27, 0.05, 0.09], [0.57, 0.62, 0.04, 0.08], [0.72, 0.74, 0.03, 0.09], [0.985, 0.78, 0.07, 0.12], [0.99, 0.36, 0.05, 0.08]];
  const saved = holes.map(h => { const q = P(h[0], h[1]); return [q[0], q[1], h[2] * mx, h[3] * my, (r() - 0.5) * 0.6]; });
  for (const pass of [0, 1]) { for (const h of saved) { x.globalCompositeOperation = pass ? 'destination-out' : 'source-over'; x.fillStyle = pass ? '#000' : 'rgba(48,20,8,0.5)';
    // same random outline for rim and hole
    const rl = rng((h[0] * 13 + h[1] * 7) | 0); const n = 11, rs = []; for (let i = 0; i < n; i++) rs.push(0.55 + rl() * 0.7); x.save(); x.translate(h[0], h[1]); x.rotate(h[4]); x.beginPath(); const k = pass ? 1 : 1.28;
    for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, q = rs[i % n] * k; const X = cos(a) * h[2] * q, Y = sin(a) * h[3] * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); x.fill(); x.restore(); } }
  x.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
function eyeTexture() { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, S, S);
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 58); g.addColorStop(0, '#ffe23a'); g.addColorStop(0.55, '#f5c81c'); g.addColorStop(0.9, '#c98f08'); g.addColorStop(1, '#3a2600'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 58, 0, 2 * PI); x.fill();
  x.strokeStyle = 'rgba(120,70,0,0.35)'; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; x.beginPath(); x.moveTo(64 + cos(a) * 20, 64 + sin(a) * 20); x.lineTo(64 + cos(a) * 54, 64 + sin(a) * 54); x.stroke(); }
  x.fillStyle = '#050505'; x.beginPath(); x.ellipse(64, 64, 21, 37, 0, 0, 2 * PI); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------------------------------------------------------------- models
function bake(scene) { // merge a glTF scene into one mesh per material, float attributes, baked transforms
  scene.updateMatrixWorld(true); const by = new Map(); const v = V();
  scene.traverse(o => { if (!o.isMesh) return; if (o.material.transmission > 0) { o.material = o.material.clone(); o.material.transmission = 0; o.material.thickness = 0; } const key = o.material.name + (o.material.transparent ? 't' : 'o'); let e = by.get(key); if (!e) { e = {m: o.material, p: [], n: [], uv: [], i: []}; by.set(key, e); }
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, base = e.p.length / 3, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); e.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); e.n.push(v.x, v.y, v.z); e.uv.push(U.getX(i), U.getY(i)); }
    const I = g.index; for (let i = 0; i < I.count; i++) e.i.push(base + I.getX(i)); });
  const grp = new THREE.Group(); for (const e of by.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(e.uv, 2)); g.setIndex(e.i);
    const m = new THREE.Mesh(g, e.m); m.castShadow = m.receiveShadow = true; if (e.m.transparent) { m.castShadow = false; e.m.depthWrite = false; } grp.add(m); } return grp; }

// ================================================================ createBoat
export async function createBoat() {
  const group = new THREE.Group(); group.name = 'boat';
  const [catScene, bucketS, crateS, lanternS, brassS, potS] = await Promise.all(['cat', 'wooden_bucket_01', 'wooden_crate_01', 'wooden_lantern_01', 'lantern_brass', 'brass_pot_01'].map(model));

  // ---------------- materials
  const peel = tex((MOBILE ? 'tex_s/' : 'tex/') + 'wood_peeling_paint_weathered_d.webp', {srgb: true});
  const paintMat = pbr('blue_painted_planks'); paintMat.color.setRGB(1, 1, 1); paintMat.normalScale.set(1.2, 1.2);
  chain(paintMat, 'boatpaint', sh => { sh.uniforms.uPeel = {value: peel};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTint; attribute float aWear; varying vec3 vTintB; varying float vWearB; varying vec3 vObjB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTintB = aTint; vWearB = aWear; vObjB = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPeel; varying vec3 vTintB; varying float vWearB; varying vec3 vObjB; float bWet;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 A = diffuseColor.rgb; float lum = dot(A, vec3(0.3, 0.5, 0.2)); float l = clamp(lum / 0.115, 0.22, 2.0);
        vec3 Mq = texture2D(uPeel, vMapUv * vec2(0.9, 2.3) + vec2(0.13, 0.31)).rgb; vec3 Mc = texture2D(uPeel, vMapUv * vec2(0.19, 0.55) + vec2(0.6, 0.2)).rgb;
        float k1 = smoothstep(0.0, 0.07, Mq.r - Mq.b), k2 = smoothstep(0.0, 0.07, Mc.r - Mc.b);
        float inside = step(1.5, vWearB), wear = vWearB - 2.0 * inside, y = vObjB.y;
        wear += (1.0 - inside) * 0.42 * smoothstep(0.42, 0.02, y) * step(wear, 0.94);
        float bare = smoothstep(0.44, 0.56, wear + (k1 - 0.5) * 0.5 + (k2 - 0.5) * 0.42 + (l - 1.0) * 0.12);
        vec3 woodC = mix(vec3(0.33, 0.25, 0.18) * l, Mq * 2.1 + vec3(0.02), k1 * 0.55);
        vec3 paintC = vTintB * (0.25 + 0.75 * l); paintC = mix(paintC, paintC * vec3(0.8, 0.72, 0.6), k2 * 0.35 * (1.0 - bare));
        vec3 c = mix(paintC, woodC, bare);
        bWet = (1.0 - inside) * smoothstep(0.2, 0.03, y + (k2 - 0.5) * 0.07 + (k1 - 0.5) * 0.03);
        c = mix(c, vec3(0.045, 0.06, 0.028) * (0.5 + 0.6 * l), bWet * 0.86);
        c = mix(c, c * vec3(0.72, 0.9, 0.6), (1.0 - inside) * smoothstep(0.42, 0.15, y) * 0.5 * k2);
        c *= mix(1.0, 0.55, inside * smoothstep(0.15, -0.3, y));
        diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.3, bWet * 0.8);'); });
  const woodMat = pbr('rough_wood'); woodMat.color.setRGB(1.05, 0.88, 0.7);
  const ironMat = pbr('rusty_metal_02', {metal: true}); ironMat.color.setRGB(0.42, 0.27, 0.2); ironMat.metalness = 0.75;
  const rt = ropeTextures();
  const ropeMat = new THREE.MeshStandardMaterial({map: rt.map, normalMap: rt.nrm, roughness: 0.95, color: new THREE.Color(0.5, 0.44, 0.36)});
  const ropeDark = new THREE.MeshStandardMaterial({map: rt.map, normalMap: rt.nrm, roughness: 0.95, color: new THREE.Color(0.14, 0.095, 0.065)});
  const fab = {normalMap: tex((MOBILE ? 'tex_s/' : 'tex/') + 'fabric_pattern_07_n.webp')};
  const sailMat = new THREE.MeshStandardMaterial({map: sailTexture(), normalMap: cloneTex(fab.normalMap, 14, 20), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.93, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5});
  sailMat.userData.translucent = 0.6;
  const rollMat = new THREE.MeshStandardMaterial({color: new THREE.Color(0.36, 0.115, 0.035), normalMap: cloneTex(fab.normalMap, 1, 1), roughness: 0.95});

  const mk = (g, m) => { const o = new THREE.Mesh(g.build(), m); o.castShadow = o.receiveShadow = true; return o; };
  const gp = new G('paint'), gi = new G('iron'), gr = new G('rope'), gd = new G('rope');

  // ---------------- hull planking (individual strakes with caulked, bevelled seams)
  const NS = 84, stS = [], stU = [];
  for (let i = 0; i <= NS; i++) { const s = -1 + 2 * i / NS; stS.push(s); const t = girthTable(s); stU.push(EDGE.map(f => fracToU(t, f))); }
  const fr = (i, j, f) => hullFrame(stS[i], lerp(stU[i][j], stU[i][j + 1], f));
  for (const sg of [1, -1]) for (let j = 0; j < NST; j++) {
    const [col, wr] = j >= 11 ? [TEAL, 0.3] : j >= 9 ? [RED, 0.27] : j === 8 ? [TEAL, 0.36] : [WHITE, 0.50 + 0.035 * (7 - j)];
    gp.piece(); gp.paint(col, wr + (R() - 0.5) * 0.12, 0.1); const w0 = gp.wear; const dj = R() * 0.004, FR = [0, 0.09, 0.91, 1], OFF = [-0.009, dj, dj, -0.009];
    const cum = [0]; let pc = fr(0, j, 0.5).p; for (let i = 1; i <= NS; i++) { const q = fr(i, j, 0.5).p; cum.push(cum[i - 1] + q.distanceTo(pc)); pc = q; }
    gp.grid(NS + 1, 4, (i, c, o) => { const f = fr(i, j, FR[c]), n = f.n.clone(); if (c === 0) n.addScaledVector(f.tu, -0.9).normalize(); if (c === 3) n.addScaledVector(f.tu, 0.9).normalize();
      o.x = sg * (f.p.x + f.n.x * OFF[c]); o.y = f.p.y + f.n.y * OFF[c]; o.z = f.p.z + f.n.z * OFF[c]; o.nx = sg * n.x; o.ny = n.y; o.nz = n.z; o.al = cum[i]; o.ac = FR[c]; gp.wear = (c === 0 || c === 3) ? min(w0 + 0.4, 0.93) : w0; });
    // inner face (ceiling)
    gp.piece(); gp.paint(j >= 8 ? TEAL : BARE, 2 + (j >= 8 ? 0.55 : 0.9), 0.1);
    gp.grid(NS + 1, 2, (i, c, o) => { const f = fr(i, j, c); o.x = sg * (f.p.x - f.n.x * SKIN); o.y = f.p.y - f.n.y * SKIN; o.z = f.p.z - f.n.z * SKIN; o.nx = -sg * f.n.x; o.ny = -f.n.y; o.nz = -f.n.z; o.al = cum[i]; o.ac = c; });
  }
  // gunwale cap, rubbing strakes, riser, ribs
  const alongHull = (s0, s1, n, fn) => { const pts = []; for (let i = 0; i <= n; i++) pts.push(fn(lerp(s0, s1, i / n))); return pts; };
  for (const sg of [1, -1]) {
    const mir = v => { v.x *= sg; return v; };
    { const fs = alongHull(-0.985, 0.985, 70, s => hullFrame(s, 1)); const frames = fs.map((f, i) => { const nh = V(f.n.x, 0, f.n.z).normalize(); const t = fs[min(i + 1, 70)].p.clone().sub(fs[max(i - 1, 0)].p).normalize(); const x = nh.clone().addScaledVector(t, -t.dot(nh)).normalize(); let y = V().crossVectors(t, x); if (y.y < 0) y.negate();
        return {o: mir(f.p.clone().addScaledVector(nh, -0.02).add(V(0, 0.016, 0))), x: mir(x), y: mir(y)}; });
      gp.piece(); gp.paint(TEAL, 0.42); gp.sweep(frames, rectSec(0.095, 0.036, 0.009)); }
    for (const [e, w, h, col, wr] of [[EDGE[9], 0.03, 0.05, TEAL, 0.5], [EDGE[11] + 0.004, 0.02, 0.032, TEAL, 0.45]]) {
      const fs = alongHull(-0.975, 0.975, 70, s => hullFrame(s, fracToU(girthTable(s), e)));
      gp.piece(); gp.paint(col, wr); gp.sweep(fs.map(f => ({o: mir(f.p.clone().addScaledVector(f.n, w * 0.3)), x: mir(f.n.clone()), y: mir(V().crossVectors(f.ts, f.n))})), rectSec(w, h, 0.012)); }
    { const fs = alongHull(-0.9, 0.86, 44, s => hullFrame(s, uAtY(s, sheer(s) - 0.25)));
      gp.piece(); gp.paint(BARE, 2.95); gp.sweep(fs.map(f => ({o: mir(f.p.clone().addScaledVector(f.n, -(SKIN + 0.04 + 0.012))), x: mir(f.n.clone()), y: mir(V().crossVectors(f.ts, f.n))})), rectSec(0.026, 0.06, 0.006)); }
    for (let s = -0.9; s <= 0.91; s += 0.072) { const tb = girthTable(s); const frames = []; const uTop = min(fracToU(tb, 0.975), s > 0.655 ? uAtY(s, sheer(s) - 0.13) : s < -0.69 ? uAtY(s, sheer(s) - 0.23) : 1); for (let k = 0; k <= 11; k++) { const f = hullFrame(s, lerp(fracToU(tb, 0.02), uTop, k / 11)); frames.push({o: mir(f.p.clone().addScaledVector(f.n, -(SKIN + 0.019))), x: mir(f.ts.clone()), y: mir(f.n.clone().negate())}); }
      gp.piece(); gp.paint(R() < 0.3 ? TEAL : BARE, 2.82 + R() * 0.15); gp.sweep(frames, rectSec(0.044, 0.04, 0.007)); }
  }
  // backbone: sternpost, keel, stem (one continuous timber)
  const stemTop = sheer(1) + 0.34, sternTop = sheer(-1) - 0.03;
  { let path = []; for (let k = 0; k <= 8; k++) { const y = lerp(sternTop, keelY(-1), k / 8); path.push(V(0, y, -La(y))); }
    for (let k = 1; k < 44; k++) { const s = -1 + 2 * k / 44, y = keelY(s); path.push(V(0, y, s * (s > 0 ? Lf(y) : La(y)))); }
    for (let k = 0; k <= 12; k++) { const y = lerp(keelY(1), stemTop, k / 12); path.push(V(0, y, Lf(y) + 0.1 * pow(max(0, y - sheer(1)) / 0.34, 2))); }
    for (let it = 0; it < 2; it++) { const q = [path[0]]; for (let k = 0; k < path.length - 1; k++) { q.push(path[k].clone().lerp(path[k + 1], 0.25), path[k].clone().lerp(path[k + 1], 0.75)); } q.push(path[path.length - 1]); path = q; }
    const X = V(1, 0, 0); const frames = path.map((p, i) => { const t = path[min(i + 1, path.length - 1)].clone().sub(path[max(i - 1, 0)]).normalize(); const out = V().crossVectors(X, t); return {o: p.clone().addScaledVector(out, 0.035), x: X, y: out}; });
    gp.piece(); gp.tintFn = (x, y) => y > 0.86 ? [TEAL, 0.4] : y > 0.62 ? [RED, 0.4] : [WHITE, 0.62]; gp.sweep(frames, rectSec(0.105, 0.18, 0.014), 3); gp.tintFn = null; }

  // ---------------- decks, floorboards, thwarts
  function deckTable(s0, s1, yOf, off) { const t = []; for (let k = 0; k <= 80; k++) { const s = lerp(s0, s1, k / 80), p = innerAt(s, yOf(s), off); t.push([p.x, p.z, p.y]); } return t; }
  const zAtX = (t, x) => { for (let k = 1; k < t.length; k++) if ((t[k][0] - x) * (t[k - 1][0] - x) <= 0) return lerp(t[k - 1][1], t[k][1], (x - t[k - 1][0]) / (t[k][0] - t[k - 1][0] || 1)); return null; };
  const yAtZ = (t, z) => { for (let k = 1; k < t.length; k++) if ((t[k][1] - z) * (t[k - 1][1] - z) <= 0) return lerp(t[k - 1][2], t[k][2], (z - t[k - 1][1]) / (t[k][1] - t[k - 1][1] || 1)); return z > t[0][1] === t[t.length - 1][1] > t[0][1] ? t[t.length - 1][2] : t[0][2]; };
  function plankRun(g, x0, x1, zA, zB, yf, th, nseg = 8) { const sec = rectSec(x1 - x0, th, 0.005), xc = (x0 + x1) / 2, nc = sec.length; g.piece();
    const base = g.grid(nseg + 1, nc, (i, j, o) => { const q = sec[j], x = xc + q.x, a = zA(abs(x)), b = zB(abs(x)), z = lerp(a, b, i / nseg); o.x = x; o.z = z; o.y = yf(z) + q.y - th / 2; o.nx = q.nx; o.ny = q.ny; o.nz = 0; o.al = z; o.ac = q.a; });
    const rg = i => Array.from({length: nc - 1}, (_, j) => base + i * nc + j); const d = Math.sign(zB(abs(xc)) - zA(abs(xc))); g.fan(rg(0), 0, 0, -d); g.fan(rg(nseg), 0, 0, d); }
  // foredeck
  const fdY = s => sheer(s) - 0.10, FD0 = 0.665, fdT = deckTable(FD0, 0.9995, fdY, SKIN - 0.004), fdZ0 = fdT[0][1], fdEnd = fdT[fdT.length - 1][1] - 0.05;
  const fdYz = z => yAtZ(fdT, clamp(z, fdZ0, fdT[fdT.length - 1][1]));
  for (let x0 = -0.065; x0 > -1; x0 -= 0.135) for (const sg of x0 === -0.065 ? [1] : [1, -1]) { const a = sg > 0 ? x0 : -x0 - 0.13, b = a + 0.13, inner = min(abs(a), abs(b)); if (inner > fdT[0][0] - 0.02) continue;
    gp.paint(TEAL, 2 + 0.38 + R() * 0.2, 0.12); plankRun(gp, a, b, () => fdZ0, x => min(zAtX(fdT, min(x, fdT[0][0])) ?? fdEnd, fdEnd), fdYz, 0.026, 8); }
  // stern deck (helm seat)
  const sdY = s => sheer(s) - 0.20, SD0 = -0.70, sdT = deckTable(SD0, -0.9995, sdY, SKIN - 0.004), sdZ0 = sdT[0][1], sdEnd = sdT[sdT.length - 1][1] + 0.05;
  const sdYz = z => yAtZ(sdT, clamp(z, sdT[sdT.length - 1][1], sdZ0));
  for (let x0 = -0.065; x0 > -1; x0 -= 0.135) for (const sg of x0 === -0.065 ? [1] : [1, -1]) { const a = sg > 0 ? x0 : -x0 - 0.13, b = a + 0.13, inner = min(abs(a), abs(b)); if (inner > sdT[0][0] - 0.02) continue;
    gp.paint(TEAL, 2 + 0.45 + R() * 0.2, 0.12); plankRun(gp, a, b, () => sdZ0, x => max(zAtX(sdT, min(x, sdT[0][0])) ?? sdEnd, sdEnd), sdYz, 0.026, 6); }
  // floorboards
  const FLY = -0.085, flT = deckTable(-0.74, 0.70, () => FLY - 0.012, 0.085), flMax = max(...flT.map(t => t[0]));
  const flLo = x => { for (let k = 1; k < flT.length; k++) if (flT[k][0] >= x) return k === 1 ? flT[0][1] : lerp(flT[k - 1][1], flT[k][1], (x - flT[k - 1][0]) / (flT[k][0] - flT[k - 1][0])); return 0; };
  const flHi = x => { for (let k = flT.length - 2; k >= 0; k--) if (flT[k][0] >= x) return k === flT.length - 2 ? flT[flT.length - 1][1] : lerp(flT[k + 1][1], flT[k][1], (x - flT[k + 1][0]) / (flT[k][0] - flT[k + 1][0])); return 0; };
  for (let x0 = -0.07; x0 > -1; x0 -= 0.148) for (const sg of x0 === -0.07 ? [1] : [1, -1]) { const a = sg > 0 ? x0 : -x0 - 0.14, b = a + 0.14; if (max(abs(a), abs(b)) > flMax - 0.03) continue;
    gp.paint(R() < 0.5 ? TEAL : BARE, 2 + 0.62 + R() * 0.3, 0.15); plankRun(gp, a, b, flLo, flHi, () => FLY, 0.022, 4); }
  const Q0 = new THREE.Quaternion(), QX = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI / 2);
  const crossBoard = (z, yTop, w, th, col, wr, extra = 0) => { const s = sOfZ(z, yTop), hb = innerAt(s, yTop - th / 2).x + extra; gp.paint(col, wr); box(gp, V(0, yTop - th / 2, z), w, th, hb * 2, QX, 0.008); return hb; };
  for (const z of [-2.2, -1.5, -0.2, 0.55, 1.9]) crossBoard(z, FLY - 0.022, 0.06, 0.07, BARE, 2.95, -0.05);   // floor bearers
  crossBoard(fdZ0 - 0.02, fdYz(fdZ0) - 0.0, 0.07, 0.1, TEAL, 2.5);                                              // foredeck beam
  crossBoard(sdZ0 + 0.02, sdYz(sdZ0) - 0.0, 0.07, 0.1, TEAL, 2.5);
  const thY = z => sheer(sOfZ(z, 0.5)) - 0.25 + 0.03 + 0.028;
  crossBoard(MZ, thY(MZ), 0.34, 0.04, TEAL, 2.5); crossBoard(-0.75, thY(-0.75), 0.22, 0.036, TEAL, 2.55);
  // mast step + partner chocks
  gp.paint(BARE, 2.95); box(gp, V(0, -0.14, MZ), 0.26, 0.2, 0.36, Q0, 0.012);
  gp.paint(TEAL, 2.6); box(gp, V(0, thY(MZ) + 0.022, MZ + 0.15), 0.34, 0.05, 0.07, Q0, 0.01); box(gp, V(0, thY(MZ) + 0.022, MZ - 0.15), 0.34, 0.05, 0.07, Q0, 0.01);

  // ---------------- mast (pale, peeling)
  const mastR = y => lerp(0.115, 0.068, sst(0.4, MAST_TOP, y));
  { const fr2 = []; const N = 16; for (let k = 0; k <= N; k++) { const y = lerp(-0.22, MAST_TOP, k / N); fr2.push({o: V(0.004 * sin(y * 1.3), y, MZ + 0.006 * sin(y * 0.9)), x: V(1, 0, 0), y: V(0, 0, 1), s: mastR(y) / 0.115}); }
    fr2.push({o: V(0, MAST_TOP + 0.03, MZ), x: V(1, 0, 0), y: V(0, 0, 1), s: 0.35});
    gp.piece(); gp.paint(PALE, 0.5, 0.03); gp.b0 = 0.415; gp.b1 = 0.52; gp.sweep(fr2, circSec(0.115, 14, true), 2);
    // second, more worn overlay strips are not needed: wear varies through the peel masks
  }
  const AX = V(0, 1, 0);
  for (const y of [thY(MZ) + 0.09, 1.2, 3.1, 5.72]) ring(gi, V(0, y, MZ), AX, mastR(y) + 0.004, 0.013, 16);
  { const m = new THREE.Matrix4().compose(V(0, 5.72, MZ), new THREE.Quaternion(), V(1, 1, 1)); gi.add(new THREE.CylinderGeometry(mastR(5.72) + 0.006, mastR(5.72) + 0.006, 0.07, 14, 1, true), m, 2, 0.3); }
  // masthead block
  gp.paint(BARE, 0.96); box(gp, V(0, MAST_TOP - 0.16, MZ - 0.115), 0.05, 0.16, 0.09, Q0, 0.012); ring(gi, V(0, MAST_TOP - 0.16, MZ - 0.115), V(1, 0, 0), 0.05, 0.008, 12);

  // ---------------- standing rigging
  const gwPt = (z, out = 0, up = 0) => { const s = sOfZ(z, sheer(z > 0 ? z / 3.8 : z / 3.5)); const f = hullFrame(s, 1); const nh = V(f.n.x, 0, f.n.z).normalize(); return f.p.addScaledVector(nh, out).add(V(0, up, 0)); };
  const rope = (g, pts, r, n = 0, sides = 6) => tube(g, n ? smooth(pts, n) : pts, r, sides);
  for (const sg of [1, -1]) { const tops = [];
    for (const [z, dz] of [[MZ - 0.22, 0.02], [MZ - 0.78, -0.03]]) { const cp = gwPt(z, -0.02, 0.045); cp.x *= sg; const top = V(sg * 0.065, 5.7, MZ + dz); const dir = top.clone().sub(cp).normalize();
      const dead = cp.clone().addScaledVector(dir, 0.14), lan = cp.clone().addScaledVector(dir, 0.62);
      rope(gr, [lan, top], 0.011); rope(gd, [dead, cp.clone().addScaledVector(dir, 0.3), lan], 0.024, 6, 7); rope(gd, [lan, lan.clone().addScaledVector(dir, 0.12)], 0.016);
      ring(gi, cp.clone().addScaledVector(dir, 0.06), V(0, 0, 1), 0.045, 0.009, 12);
      // chainplate strap on the outside of the hull
      const o = gwPt(z, 0.012, -0.16); o.x *= sg; const m = new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sg * 0.06), V(1, 1, 1)); gi.add(new THREE.BoxGeometry(0.012, 0.34, 0.04), m, 0.3, 1);
      tops.push([cp, dir]); }
    // ratline batten lashed across the pair of shrouds
    const a = tops[0][0].clone().addScaledVector(tops[0][1], 1.25), b = tops[1][0].clone().addScaledVector(tops[1][1], 1.27); const d = b.clone().sub(a); const c = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize()); gp.paint(BARE, 0.97); box(gp, c, 0.035, 0.022, d.length() + 0.16, q, 0.006);
    for (const e of [a, b]) ring(gd, e, d, 0.022, 0.006, 8);
  }
  // forestay with rusty turnbuckle to the stem head
  const stemRing = V(0, stemTop - 0.1, Lf(stemTop - 0.1) - 0.085);
  { const top = V(0, 5.74, MZ + 0.07), dir = top.clone().sub(stemRing).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir); const at = d => stemRing.clone().addScaledVector(dir, d);
    ring(gi, stemRing.clone().add(V(0, 0, -0.02)), V(1, 0, 0), 0.04, 0.009, 12);                       // eye on the stem
    ring(gi, at(0.075), V(0, 0, 1).applyQuaternion(q).cross(dir).normalize(), 0.035, 0.008, 12);              // shackle
    const cyl = (d0, d1, r, off = 0, sides = 6) => { const m = new THREE.Matrix4().compose(at((d0 + d1) / 2).add(V(off, 0, 0)), q, V(1, 1, 1)); gi.add(new THREE.CylinderGeometry(r, r, d1 - d0, sides, 1), m, 1, 0.5); };
    cyl(0.11, 0.22, 0.011); cyl(0.2, 0.245, 0.027, 0, 8); cyl(0.22, 0.58, 0.009, 0.024); cyl(0.22, 0.58, 0.009, -0.024); cyl(0.555, 0.60, 0.027, 0, 8); cyl(0.58, 0.70, 0.011);
    ring(gi, at(0.735), V(1, 0, 0), 0.034, 0.008, 10);
    rope(gd, [at(0.77), at(1.05)], 0.018); rope(gr, [at(0.77), top], 0.012); }
  // halyard fall down the mast to a cleat
  rope(gr, [V(0.02, MAST_TOP - 0.2, MZ - 0.16), V(0.03, 3.4, MZ - 0.145), V(0.05, 1.12, MZ - 0.15)], 0.009, 8);
  gp.paint(BARE, 0.97); box(gp, V(0.05, 1.08, MZ - 0.132), 0.03, 0.2, 0.035, Q0, 0.008);
  for (let k = 0; k < 4; k++) ring(gr, V(0.05, 1.03 + k * 0.022, MZ - 0.138), V(0.15, 1, 0.1), 0.03, 0.009, 9);

  // ---------------- deck fittings: rings, cleats, lantern crook, coil
  const fdRing = V(0, fdYz(2.74) + 0.005, 2.74), sheetRing = V(0, sdYz(-2.98) + 0.005, -2.98), vangRing = gwPt(-3.22, -0.03, 0.04); vangRing.x *= -1;
  for (const p of [fdRing, sheetRing]) { ring(gi, p.clone().add(V(0, 0.0, 0)), V(0, 0, 1), 0.05, 0.01, 12, PI); const m = new THREE.Matrix4().makeTranslation(p.x, p.y + 0.003, p.z); gi.add(new THREE.BoxGeometry(0.16, 0.008, 0.05), m, 0.4, 0.2); }
  ring(gi, vangRing, V(0, 0, 1), 0.035, 0.008, 10);
  { const b = gwPt(2.98, -0.04, 0.03); b.x *= -1; const pts = [b, b.clone().add(V(0, 0.5, 0)), b.clone().add(V(0.02, 0.78, 0.01)), b.clone().add(V(0.09, 0.86, 0.03)), b.clone().add(V(0.15, 0.82, 0.05))]; tube(gi, smooth(pts, 14), 0.009, 6, 3); }
  const crookTip = (() => { const b = gwPt(2.98, -0.04, 0.03); b.x *= -1; return b.add(V(0.15, 0.80, 0.05)); })();
  { const c = V(0.27, fdYz(2.78) + 0.014, 2.78), pts = []; for (let k = 0; k <= 150; k++) { const a = k / 150 * 2 * PI * 7.3, lay = k < 70 ? 0 : 1, rr = lay ? 0.19 - (k - 70) / 80 * 0.09 : 0.115 + k / 70 * 0.1; pts.push(V(c.x + cos(a) * rr, c.y + lay * 0.027 + 0.002 * sin(a * 3), c.z + sin(a) * rr * 0.92)); }
    pts.push(V(c.x - 0.12, c.y, c.z - 0.2), V(fdRing.x + 0.04, fdRing.y + 0.03, fdRing.z)); tube(gr, pts, 0.014, 6, 3); }

  // ---------------- fenders (instanced, hang from lashings at the gunwale)
  const gf = new G('rope');
  { tube(gf, [V(0, 0, 0.012), V(0.004, -0.07, 0.008), V(0, -0.15, 0)], 0.007, 5); tube(gf, [V(0, 0, -0.012), V(-0.004, -0.07, -0.008), V(0, -0.15, 0)], 0.007, 5);
    const prof = [[0.013, -0.13], [0.03, -0.15], [0.05, -0.19], [0.057, -0.26], [0.057, -0.36], [0.05, -0.43], [0.033, -0.47], [0.02, -0.49], [0.03, -0.52], [0.04, -0.58], [0.012, -0.59]];
    gf.pw = 0.07; gf.sweep(prof.map(([r, y]) => ({o: V(0, y, 0), x: V(1, 0, 0), y: V(0, 0, 1), s: r / 0.05})), circSec(0.05, 9), 3); }
  const fendGeo = gf.build(); { const uv = fendGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 3); }
  const FEND = []; for (const sg of [1, -1]) for (const z of [-2.35, -1.2, 0.0, 1.55, 2.6]) { const p = gwPt(z + (R() - 0.5) * 0.3, 0.035, -0.035); const low = hullFrame(sOfZ(p.z, 0.5), uAtY(sOfZ(p.z, 0.5), p.y - 0.36)); const rest = Math.atan2(low.p.x + 0.06 - p.x, 0.36);
    p.x *= sg; FEND.push({p, sg, rest: rest * sg, ph: R() * 6.28, yaw: (R() - 0.5) * 0.8}); ring(gi, p.clone().add(V(0, 0.012, 0)), V(0, 0, 1), 0.022, 0.006, 8); }
  const fenders = new THREE.InstancedMesh(fendGeo, ropeDark, FEND.length); fenders.castShadow = fenders.receiveShadow = true; fenders.frustumCulled = false; group.add(fenders);

  // ---------------- rudder + tiller
  const rz0 = -La(0) - 0.125, rz1 = -La(0.9) - 0.125, rudTilt = -Math.atan2(rz0 - rz1, 0.9);
  const rudMount = new THREE.Group(); rudMount.position.set(0, 0, rz0); rudMount.rotation.x = rudTilt; const rudder = new THREE.Group(); rudMount.add(rudder); group.add(rudMount);
  { const g2 = new G('paint'), i2 = new G('iron'); const chord = y => y < 0.55 ? lerp(0.58, 0.36, sst(-0.55, 0.55, y)) : lerp(0.36, 0.13, sst(0.55, 0.8, y));
    for (const [z0f, z1f] of [[0, 0.5], [0.5, 1]]) { const fr3 = []; for (let k = 0; k <= 12; k++) { const y = lerp(-0.56, 1.09, k / 12), c = chord(y); fr3.push({o: V(0, y, -0.02 - c * (z0f + z1f) / 2), x: V(1, 0, 0), y: V(0, 0, 1), sy: c * (z1f - z0f) / 0.25}); }
      g2.piece(); g2.tintFn = (x, y) => y > 0.72 ? [TEAL, 0.45] : y > 0.5 ? [RED, 0.4] : [WHITE, 0.6]; g2.sweep(fr3, rectSec(0.05, 0.25, 0.008), 3); } g2.tintFn = null;
    // tiller through the rudder head, over the sternpost
    const w2 = new G('wood'); const tp = smooth([V(0, 1.0, -0.16), V(0, 1.005, 0.25), V(0, 1.02, 0.7), V(0, 1.06, 1.12)], 10); w2.piece(0.2); w2.sweep(framesOf(tp).map((f, i) => (f.s = lerp(1, 0.6, i / 10), f)), rectSec(0.055, 0.055, 0.018), 3); rudder.add(mk(w2, woodMat));
    for (const y of [0.12, 0.62]) { for (const sx of [1, -1]) { const m = new THREE.Matrix4().makeTranslation(sx * 0.029, y, -0.13); i2.add(new THREE.BoxGeometry(0.007, 0.05, 0.3), m, 0.6, 0.15); } const m = new THREE.Matrix4().makeTranslation(0, y, 0.025); i2.add(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 8), m, 0.3, 0.3); }
    { const m = new THREE.Matrix4().makeTranslation(0, 1.0, -0.07); i2.add(new THREE.BoxGeometry(0.075, 0.03, 0.02), m, 0.3, 0.1); }
    const a = new THREE.Mesh(g2.build(), paintMat), b = new THREE.Mesh(i2.build(), ironMat); rudder.add(a, b); }
  // gudgeon straps on the sternpost (static)
  for (const y of [0.12, 0.62]) { const m = new THREE.Matrix4().makeTranslation(0, y * cos(rudTilt), rz0 + y * sin(rudTilt) + 0.09); gi.add(new THREE.BoxGeometry(0.125, 0.045, 0.2), m, 0.5, 0.15); }

  // ---------------- rig (rotates about the mast): yard, boom, sail, lacing
  const rig = new THREE.Group(); rig.position.set(0, 0, MZ); group.add(rig);
  const rw = new G('wood'), rr = new G('rope'), rroll = new G('plain');
  const yardR = a => 0.062 * lerp(0.62, 1, sst(-0.05, 0.3, a) * (1 - 0.45 * sst(0.4, 1.05, a)));
  { const N = 26, pts = [], sc = []; for (let k = 0; k <= N; k++) { const a = lerp(-0.045, 1.05, k / N); pts.push(yardAxis(a)); sc.push(yardR(a) / 0.062); } const f = framesOf(pts, V(1, 0, 0)); f.forEach((q, i) => { q.s = sc[i]; }); rw.piece(0.39); rw.sweep(f, circSec(0.062, 10), 3);
    const M = 46 * 10, hp = []; for (let k = 0; k <= M; k++) { const a = lerp(-0.012, 1.012, k / M), ph = k / 10 * 2 * PI, c = yardAxis(a), r = yardR(a) + 0.012; hp.push(c.addScaledVector(YP, cos(ph) * r).add(V(sin(ph) * r, 0, 0))); } tube(rr, hp, 0.0095, 5); }
  { const N = 12, pts = []; for (let k = 0; k <= N; k++) pts.push(boomAxis(lerp(-0.05, 1.07, k / N)).add(V(0, -0.03 * sin(k / N * PI), 0))); rw.piece(0.3); rw.sweep(framesOf(pts, V(1, 0, 0)).map((f, i) => (f.s = lerp(0.8, 1, sin(i / N * PI)), f)), circSec(0.05, 10), 3);
    // furled reef of cloth lashed along the boom
    const rp = [], rs = []; for (let k = 0; k <= 30; k++) { const a = lerp(0.07, 0.86, k / 30); rp.push(boomAxis(a).add(V(-0.082, 0.028 - 0.03 * sin(lerp(0.07, 0.86, k / 30) * PI) + 0.006 * sin(k * 2.1), 0.0))); rs.push((0.8 + 0.25 * sin(k * 1.9) * sin(k * 0.7)) * sst(0, 2, k) * sst(30, 28, k) + 0.25); }
    const f = framesOf(rp, V(1, 0, 0)); f.forEach((q, i) => { q.s = rs[i]; q.sx = rs[i] * 1.25; }); rroll.pw = 1; rroll.sweep(f, circSec(0.046, 9), 3);
    const M = 26 * 10, hp = []; for (let k = 0; k <= M; k++) { const a = lerp(-0.01, 1.02, k / M), ph = k / 10 * 2 * PI, c = boomAxis(a).add(V(0, -0.03 * sin(clamp(a, 0, 1) * PI), 0)); const inRoll = sst(0.05, 0.09, a) * sst(0.88, 0.84, a); hp.push(c.add(V(-0.045 * inRoll + sin(ph) * (0.062 + 0.058 * inRoll), cos(ph) * (0.064 + 0.012 * inRoll) + 0.012 * inRoll, 0))); } tube(rr, hp, 0.0085, 5); }
  // parrel + boom lashing around the mast, halyard up to the masthead
  const ySl = yardAxis(0.31), bSl = boomAxis(0.277);
  for (const [p, dy] of [[ySl, 0], [ySl, 0.035], [bSl, 0], [bSl, 0.03]]) ring(rr, V(0.07, p.y + dy - 0.03, 0), V(0.05, 1, 0.08 * (dy ? 1 : -1)), 0.185, 0.011, 16);
  rope(rr, [ySl.clone().add(V(0, 0.05, 0)), V(0.05, MAST_TOP - 0.18, -0.115)], 0.01);
  for (let k = 0; k < 3; k++) ring(rr, ySl.clone().add(V(0, 0, (k - 1) * 0.022)), YD, yardR(0.31) + 0.02, 0.011, 12);
  rig.add(mk(rw, woodMat), mk(rr, ropeMat), mk(rroll, rollMat));

  // sail cloth
  const NU = 72, NV = 44, NUV = (NU + 1) * (NV + 1); const sp = new Float32Array(NUV * 3), sn = new Float32Array(NUV * 3), suv = new Float32Array(NUV * 2);
  const Wc = new Float32Array(NUV), Wp = new Float32Array(NUV), Wf = new Float32Array(NUV), Wr = new Float32Array(NUV), Q2 = new Float32Array(NUV), PH = new Float32Array(NUV), SH = new Float32Array(NUV), LIM = new Float32Array(NUV), ZK = new Float32Array(NUV);
  { const leechZ = y => lerp(CL.z, PK.z, clamp((y - CL.y) / (PK.y - CL.y), 0, 1)), frontZ = y => y >= T1.y ? lerp(T1.z, PK.z, (y - T1.y) / (PK.y - T1.y)) : lerp(T0.z, T1.z, clamp((y - T0.y) / (T1.y - T0.y), 0, 1));
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const a = i / NU, b = j / NV, k = j * (NU + 1) + i, f = footPt(a), h = headPt(a); const y = lerp(f.y, h.y, b), z = lerp(f.z, h.z, b);
      sp[k * 3] = XO; sp[k * 3 + 1] = y; sp[k * 3 + 2] = z; suv[k * 2] = (z - SB.z0) / (SB.z1 - SB.z0); suv[k * 2 + 1] = (y - SB.y0) / (SB.y1 - SB.y0);
      const fz = frontZ(y), lz = leechZ(y), hc = max(fz - lz, 0.01), q = clamp((fz - z) / hc, 0, 1), hf = clamp((y - CL.y) / (PK.y - CL.y), 0, 1), F = sst(0, 0.2, b), E = pow(sin(PI * b), 0.5), top = min(1, (1 - b) / 0.05);
      Wc[k] = F * top * (0.115 * hc * sin(PI * pow(q, 0.72)) + 0.42 * pow(q, 1.6) * pow(sin(PI * hf), 0.8));
      Wp[k] = 0.016 * (abs(sin(PI * (z - SB.z0) / 0.36)) - 0.64) * F * top * min(1, q * 8);
      Wf[k] = E * (0.07 + 0.06 * q) * sin(z * 5.2 + 0.9 * sin(y * 0.7)) * min(1, q * 6); ZK[k] = z * 1.7 + y * 0.35;
      const dy = y - T0.y, dz = T0.z - z, rd = Math.hypot(dy, dz), ang = Math.atan2(dy, dz + 0.3); Wr[k] = 0.02 * sin(ang * 31 + 1.3 * sin(ang * 7)) * min(rd * 0.6, 1) * Math.exp(-rd / 1.7) * E * min(1, q * 5 + b * 3);
      Q2[k] = q * q * F * top; PH[k] = 15 * hf + 2.4 * q; SH[k] = sin(PI * b) * F * min(1, q * 5);
      LIM[k] = (y < MAST_TOP - 0.3 && abs(z) < 0.5) ? 0.128 - z * z * 3.2 : -1e9; } }
  const sidx = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 2, d = a + NU + 1; sidx.push(a, d, b, b, d, c); }   // front face = +x
  const sgeo = new THREE.BufferGeometry(); const spA = new THREE.BufferAttribute(sp, 3), snA = new THREE.BufferAttribute(sn, 3); spA.setUsage(THREE.DynamicDrawUsage); snA.setUsage(THREE.DynamicDrawUsage);
  sgeo.setAttribute('position', spA); sgeo.setAttribute('normal', snA); sgeo.setAttribute('uv', new THREE.BufferAttribute(suv, 2)); sgeo.setIndex(sidx);
  sgeo.boundingSphere = new THREE.Sphere(V(0, 5.7, -1.1), 6.5); sgeo.boundingBox = new THREE.Box3(V(-2, 1.2, -4.3), V(2, 10.1, 2));
  const sail = new THREE.Mesh(sgeo, sailMat); sail.castShadow = sail.receiveShadow = true; rig.add(sail);
  // reef points (short tails on both faces) follow the cloth
  const reefIdx = []; for (const bj of [0.15, 0.31]) for (let i = 5; i < NU; i += 5) { const a = i / NU, j = Math.round(bj * (1 - 0.35 * a) * NV); reefIdx.push(j * (NU + 1) + i); }
  const grf = new G('rope'); for (const sx of [1, -1]) tube(grf, [V(sx * 0.008, 0.01, 0), V(sx * 0.016, -0.08, 0.004), V(sx * 0.011, -0.2, -0.006 * sx)], 0.006, 4, 2);
  const reefs = new THREE.InstancedMesh(grf.build(), ropeMat, reefIdx.length); reefs.frustumCulled = false; reefs.castShadow = true; rig.add(reefs);
  { const m = new THREE.Matrix4(); for (let k = 0; k < reefIdx.length; k++) reefs.setMatrixAt(k, m); }
  function updateSail(t, fill, luff) { const af = abs(fill), limp = 1 - af, wr = 0.45 + 0.55 * af, w1 = 9.5 * t, w2 = 5.3 * t, w3 = 0.9 * t, lf = luff * 0.17, sh = luff * 0.05 + 0.01 * af, sway = limp * 0.05;
    for (let k = 0, k3 = 0; k < NUV; k++, k3 += 3) { let x = XO + fill * (Wc[k] + Wp[k]) + limp * Wf[k] + wr * Wr[k] + lf * Q2[k] * sin(PH[k] - w1) + (sh * sin(ZK[k] * 2.1 - w2) + sway * sin(ZK[k] * 0.6 + w3)) * SH[k]; const l = LIM[k]; if (x < l) x = l; sp[k3] = x; }
    const W = NU + 1; for (let j = 0; j <= NV; j++) { const j0 = j > 0 ? j - 1 : 0, j1 = j < NV ? j + 1 : NV; for (let i = 0; i <= NU; i++) { const i0 = i > 0 ? i - 1 : 0, i1 = i < NU ? i + 1 : NU; const a = (j * W + i0) * 3, b = (j * W + i1) * 3, c = (j0 * W + i) * 3, d = (j1 * W + i) * 3, k3 = (j * W + i) * 3;
        const ux = sp[b] - sp[a], uy = sp[b + 1] - sp[a + 1], uz = sp[b + 2] - sp[a + 2], vx = sp[d] - sp[c], vy = sp[d + 1] - sp[c + 1], vz = sp[d + 2] - sp[c + 2];
        let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const il = 1 / sqrt(nx * nx + ny * ny + nz * nz); sn[k3] = nx * il; sn[k3 + 1] = ny * il; sn[k3 + 2] = nz * il; } }
    spA.needsUpdate = true; snA.needsUpdate = true;
    const im = reefs.instanceMatrix.array; for (let k = 0; k < reefIdx.length; k++) { const q = reefIdx[k] * 3; im[k * 16 + 12] = sp[q]; im[k * 16 + 13] = sp[q + 1]; im[k * 16 + 14] = sp[q + 2]; } reefs.instanceMatrix.needsUpdate = true; }

  // ---------------- running rigging that follows the rig (dynamic endpoints)
  const DYN = [ {a: boomAxis(1.045).add(V(0, -0.05, 0)), b: sheetRing.clone().add(V(0, 0.05, 0)), r: 0.011, sag: 0.03, slack: 0.1},
    {a: yardAxis(-0.035), b: stemRing.clone().add(V(0, -0.02, -0.05)), r: 0.01, sag: 0.02, slack: 0.03},
    {a: boomAxis(-0.04).add(V(0, -0.04, 0)), b: fdRing.clone().add(V(0, 0.05, 0)), r: 0.01, sag: 0.015, slack: 0.03},
    {a: yardAxis(0.9), b: vangRing.clone(), r: 0.008, sag: 0.025, slack: 0.05} ];
  const DS = 12, DR6 = 6, dynN = DYN.length * (DS + 1) * (DR6 + 1), dp = new Float32Array(dynN * 3), dn = new Float32Array(dynN * 3), duv = new Float32Array(dynN * 2), didx = [];
  DYN.forEach((d, r) => { const base = r * (DS + 1) * (DR6 + 1); for (let i = 0; i <= DS; i++) for (let j = 0; j <= DR6; j++) { const k = base + i * (DR6 + 1) + j; duv[k * 2] = i * 9; duv[k * 2 + 1] = j / DR6; if (i < DS && j < DR6) didx.push(k, k + DR6 + 1, k + 1, k + 1, k + DR6 + 1, k + DR6 + 2); } });
  const dgeo = new THREE.BufferGeometry(), dpA = new THREE.BufferAttribute(dp, 3), dnA = new THREE.BufferAttribute(dn, 3); dpA.setUsage(THREE.DynamicDrawUsage); dnA.setUsage(THREE.DynamicDrawUsage);
  dgeo.setAttribute('position', dpA); dgeo.setAttribute('normal', dnA); dgeo.setAttribute('uv', new THREE.BufferAttribute(duv, 2)); dgeo.setIndex(didx); dgeo.boundingSphere = new THREE.Sphere(V(0, 5, 0), 12);
  const dyn = new THREE.Mesh(dgeo, ropeMat); dyn.castShadow = true; dyn.frustumCulled = false; group.add(dyn);
  const CS = [], SN = []; for (let j = 0; j <= DR6; j++) { CS.push(cos(j / DR6 * 2 * PI)); SN.push(sin(j / DR6 * 2 * PI)); }
  function updateRopes(boom, fill) { const c = cos(boom), s = sin(boom); let k = 0;
    for (const d of DYN) { const ax = d.a.x * c - d.a.z * s, ay = d.a.y, az = d.a.x * s + d.a.z * c + MZ; const dx = d.b.x - ax, dy = d.b.y - ay, dz = d.b.z - az, len = sqrt(dx * dx + dy * dy + dz * dz), sag = len * (d.sag + d.slack * (1 - abs(fill)));
      const hl = sqrt(dx * dx + dz * dz) + 1e-4; let sx = -dz / hl, sz = dx / hl; if (hl < 0.02) { sx = 1; sz = 0; }
      for (let i = 0; i <= DS; i++) { const t = i / DS, bow = 4 * t * (1 - t), px = ax + dx * t, py = ay + dy * t - sag * bow, pz = az + dz * t; let tx = dx, ty = dy - sag * 4 * (1 - 2 * t), tz = dz; const tl = 1 / sqrt(tx * tx + ty * ty + tz * tz); tx *= tl; ty *= tl; tz *= tl;
        const ux = sz * ty, uy = sx * tz - sz * tx, uz = -sx * ty; // u = side x tangent
        for (let j = 0; j <= DR6; j++, k += 3) { const nx = sx * CS[j] + ux * SN[j], ny = uy * SN[j], nz = sz * CS[j] + uz * SN[j]; dp[k] = px + nx * d.r; dp[k + 1] = py + ny * d.r; dp[k + 2] = pz + nz * d.r; dn[k] = nx; dn[k + 1] = ny; dn[k + 2] = nz; } } }
    dpA.needsUpdate = true; dnA.needsUpdate = true; }

  // ---------------- props
  const place = (scene, x, y, z, ry = 0, sc = 1) => { const b = bake(scene); b.position.set(x, y, z); b.rotation.y = ry; b.scale.setScalar(sc); group.add(b); return b; };
  place(crateS, -0.36, FLY, 0.15, PI / 2 + 0.08, 0.8);
  place(bucketS, 0.38, FLY, -1.45, 0.7, 0.9);
  place(potS, -0.34, FLY, -0.45, 1.1, 0.85);
  place(brassS, 0.34, sdYz(-3.0) + 0.002, -3.0, 0.5, 0.85);
  const lantPivot = new THREE.Group(); lantPivot.position.copy(crookTip).add(V(0, -0.012, 0)); group.add(lantPivot);
  { const b = bake(lanternS); b.scale.setScalar(0.72); b.position.y = -0.52 * 0.72 - 0.035; lantPivot.add(b); const gl = new G('iron'); ring(gl, V(0, -0.02, 0), V(0, 0, 1), 0.02, 0.005, 8); const m = mk(gl, ironMat); lantPivot.add(m);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshStandardMaterial({color: 0x000000, emissive: new THREE.Color(1, 0.55, 0.16), emissiveIntensity: 5})); flame.scale.y = 1.6; flame.position.y = -0.035 - 0.52 * 0.72 + 0.16; lantPivot.add(flame); }

  // ---------------- the cat
  const cat = buildCat(catScene); cat.group.scale.setScalar(1.12); const bowA = V(-0.16, fdYz(3.2) + 0.002, 3.2); cat.group.position.copy(bowA); group.add(cat.group);

  // ---------------- water mask: depth-only lid inside the hull so a water plane drawn afterwards does not show inside the boat
  const gm = new G('plain'); gm.grid(61, 2, (i, c, o) => { const s = lerp(-0.992, 0.992, i / 60), p = innerAt(s, sheer(s) - 0.235, SKIN * 0.5); o.x = (c ? 1 : -1) * p.x; o.y = p.y; o.z = p.z; o.nx = 0; o.ny = 1; o.nz = 0; o.al = p.z; o.ac = c; });
  const waterMask = new THREE.Mesh(gm.build(), new THREE.MeshBasicMaterial({colorWrite: false})); waterMask.name = 'waterMask'; waterMask.renderOrder = 900; waterMask.userData.noShadow = true; group.add(waterMask);

  // ---------------- static meshes
  const add = (g, m, name) => { const o = mk(g, m); o.name = name; group.add(o); return o; };
  add(gp, paintMat, 'hull'); add(gi, ironMat, 'iron'); add(gr, ropeMat, 'rope'); add(gd, ropeDark, 'lanyards');

  // ---------------- update
  const M4 = new THREE.Matrix4(), Qa = new THREE.Quaternion(), Eu = new THREE.Euler(), ONE = V(1, 1, 1); let fillS = null, luffS = 0;
  function update(dt, s) { const t = s.t || 0, boom = s.boom || 0, heel = s.heel || 0; const k = dt > 0 ? min(1, dt * 5) : 1;
    if (fillS === null) { fillS = s.fill ?? 0.8; luffS = s.luff || 0; } else { fillS += ((s.fill ?? 0.8) - fillS) * k; luffS += ((s.luff || 0) - luffS) * k; }
    rig.rotation.y = -boom; rudder.rotation.y = -(s.rudder || 0);
    updateSail(t, fillS, luffS); updateRopes(boom, fillS);
    for (let i = 0; i < FEND.length; i++) { const f = FEND[i]; let a = f.rest + 0.035 * sin(t * 1.25 + f.ph) * (0.5 + min(1, (s.speed || 0) * 0.3)) - heel; a = f.sg > 0 ? max(a, f.rest - 0.01) : min(a, f.rest + 0.01);
      Eu.set(0.05 * sin(t * 0.9 + f.ph * 2), f.yaw, a, 'ZXY'); M4.compose(f.p, Qa.setFromEuler(Eu), ONE); fenders.setMatrixAt(i, M4); } fenders.instanceMatrix.needsUpdate = true;
    lantPivot.rotation.set(0.05 * sin(t * 1.1 + 1) + 0.02 * sin(t * 2.7), 0, 0.06 * sin(t * 0.83) - heel * 0.9);
    cat.update(dt, t); }
  let area = 0; { const q = [T0, CL, PK, T1]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; area += a.z * b.y - b.z * a.y; } area = abs(area) / 2; }
  const dims = {length: Lf(stemTop) + 0.2 + La(sternTop) + 0.12, beam: BMAX * 2 * 1.06 + 0.03, draft: -DR + 0.125, mastHeight: MAST_TOP, sailArea: +area.toFixed(1)};
  const anchors = {helm: V(-0.42, sdYz(-2.78) + 0.78, -2.78), bow: bowA.clone(), mastTop: V(0, MAST_TOP, MZ)};
  group.traverse(o => { if (o.isMesh && o.material && !o.material.transparent && o !== waterMask) { o.castShadow = true; o.receiveShadow = true; } });
  update(0, {t: 0, boom: 0, fill: 0.8, luff: 0, rudder: 0, speed: 0, heel: 0}); fillS = null;
  { const a = didx[0], b = didx[1], c = didx[2], e1 = V(dp[b * 3] - dp[a * 3], dp[b * 3 + 1] - dp[a * 3 + 1], dp[b * 3 + 2] - dp[a * 3 + 2]), e2 = V(dp[c * 3] - dp[a * 3], dp[c * 3 + 1] - dp[a * 3 + 1], dp[c * 3 + 2] - dp[a * 3 + 2]);
    if (e1.cross(e2).dot(V(dn[a * 3], dn[a * 3 + 1], dn[a * 3 + 2])) < 0) { for (let i = 0; i < didx.length; i += 3) { const t = didx[i + 1]; didx[i + 1] = didx[i + 2]; didx[i + 2] = t; } dgeo.setIndex(didx); } }
  return {group, dims, anchors, update, waterMask, _cat: cat};
}

// ---------------------------------------------------------------- cat
function buildCat(scene) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const b = bake(scene); const src = b.children[0], geo = src.geometry, old = src.material;
  const S = 1.55; const P = geo.attributes.position; const Nn = geo.attributes.normal; for (let i = 0; i < P.count; i++) { P.setXYZ(i, P.getX(i) * S * 0.94, P.getY(i) * S, P.getZ(i) * S); } geo.computeBoundingBox();
  const uni = {uHead: {value: new THREE.Vector4(0, 0, 0, 0)}};
  const NECK = [-0.005, 0.25, 0.04], N0 = 0.215, N1 = 0.275, EAR0 = 0.385, EAR1 = 0.44;
  const mat = new THREE.MeshPhysicalMaterial({color: new THREE.Color(0.007, 0.007, 0.008), normalMap: old.normalMap, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.72, metalness: 0, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.06, 0.063, 0.075)});
  chain(mat, 'boatcat', sh => { sh.uniforms.uHead = uni.uHead;
    const fn = `uniform vec4 uHead;
      vec3 catTurn(vec3 p, float w){ vec3 c = vec3(${NECK.map(v => v.toFixed(3)).join(',')}); vec3 d = p - c; float a = uHead.x * w, cs = cos(a), sn = sin(a); float b = uHead.y * w, cb = cos(b), sb = sin(b); d = vec3(d.x, d.y * cb - d.z * sb, d.y * sb + d.z * cb);
        d = vec3(d.x * cs + d.z * sn, d.y, -d.x * sn + d.z * cs); return d + c; }`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + fn)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float cw = smoothstep(${N0.toFixed(3)}, ${N1.toFixed(3)}, position.y); vec3 cnk = vec3(${NECK.map(v => v.toFixed(3)).join(',')}); objectNormal = catTurn(objectNormal + cnk, cw) - cnk;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ce = smoothstep(${EAR0.toFixed(3)}, ${EAR1.toFixed(3)}, position.y); transformed.x += ce * uHead.z * sign(position.x) * 0.5; transformed.z -= ce * abs(uHead.z) * 0.6; transformed.y -= ce * abs(uHead.z) * 0.25;
        transformed = catTurn(transformed, cw);`); });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; body.add(mesh);
  // eyes ride on a head pivot that matches the shader's head rotation
  const head = new THREE.Group(); head.position.set(...NECK); body.add(head); const hy = head; head.rotation.order = 'YXZ';
  const eg = new THREE.SphereGeometry(1, 18, 12); { const p = eg.attributes.position, uv = eg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getY(i) * 0.5 + 0.5); }
  const emap = eyeTexture(); const eyeMat = new THREE.MeshPhysicalMaterial({map: emap, emissiveMap: emap, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0.42, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05});
  const EYE = {r: 0.0215, yaw: -0.58, p: [[-0.0335, 0.3315, 0.1215], [0.0115, 0.331, 0.1455]]};   // the scan's head is turned to its right; eyes sit on its closed lids
  const eyes = []; EYE.p.forEach((q, k) => { const e = new THREE.Mesh(eg, eyeMat); e.scale.set(EYE.r, EYE.r, EYE.r * 0.42); e.position.set(q[0] - NECK[0], q[1] - NECK[1], q[2] - NECK[2]); e.rotation.order = 'YXZ'; e.rotation.set(0.16, EYE.yaw + (k ? 0.28 : -0.42), 0); e.castShadow = false; hy.add(e); eyes.push(e); });
  // tail: curls round the haunch on the deck, tip twitches
  const TS = 16, TR = 7, tn = (TS + 1) * (TR + 1), tp = new Float32Array(tn * 3), tnn = new Float32Array(tn * 3), tuv = new Float32Array(tn * 2), ti = [];
  for (let i = 0; i <= TS; i++) for (let j = 0; j <= TR; j++) { const k = i * (TR + 1) + j; tuv[k * 2] = 0.5 + 0.02 * i / TS; tuv[k * 2 + 1] = 0.5 + 0.02 * j / TR; if (i < TS && j < TR) ti.push(k, k + 1, k + TR + 1, k + 1, k + TR + 2, k + TR + 1); }
  const tg = new THREE.BufferGeometry(), tpA = new THREE.BufferAttribute(tp, 3), tnA = new THREE.BufferAttribute(tnn, 3); tg.setAttribute('position', tpA); tg.setAttribute('normal', tnA); tg.setAttribute('uv', new THREE.BufferAttribute(tuv, 2)); tg.setIndex(ti); tg.boundingSphere = new THREE.Sphere(V(0, 0.1, 0), 0.6);
  const tailMat = new THREE.MeshPhysicalMaterial({color: mat.color, roughness: 0.55, sheen: 1, sheenRoughness: 0.42, sheenColor: mat.sheenColor});
  const tail = new THREE.Mesh(tg, tailMat); tail.castShadow = tail.receiveShadow = true; tail.frustumCulled = false; body.add(tail);
  const TB = [V(0.0, 0.06, -0.13), V(0.06, 0.035, -0.2), V(0.14, 0.026, -0.17), V(0.175, 0.024, -0.07), V(0.165, 0.022, 0.04), V(0.12, 0.02, 0.12)], tcurve = new THREE.CatmullRomCurve3(TB), tpts = tcurve.getPoints(TS), tv = V(), tt = V(), tx = V(), ty = V(), UP = V(0, 1, 0);
  function updateTail(t, flick) { for (let i = 0; i <= TS; i++) { const f = i / TS, w = f * f; tv.copy(tpts[i]); const sw = sin(t * 1.4 - f * 3.2) * 0.022 * w + flick * sin(f * 4 - t * 9) * 0.05 * w; tv.x += sw * 0.6; tv.z += sw; tv.y += abs(flick) * 0.05 * w * w + max(0, sin(t * 0.7 - f * 2)) * 0.012 * w;
      tt.copy(tpts[min(i + 1, TS)]).sub(tpts[max(i - 1, 0)]).normalize(); tx.crossVectors(UP, tt).normalize(); ty.crossVectors(tt, tx); const r = 0.027 * (1 - 0.5 * f) * (i === TS ? 0.45 : 1);
      for (let j = 0; j <= TR; j++) { const a = j / TR * 2 * PI, k = (i * (TR + 1) + j) * 3, nx = tx.x * cos(a) + ty.x * sin(a), ny = tx.y * cos(a) + ty.y * sin(a), nz = tx.z * cos(a) + ty.z * sin(a); tp[k] = tv.x + nx * r; tp[k + 1] = tv.y + ny * r; tp[k + 2] = tv.z + nz * r; tnn[k] = nx; tnn[k + 1] = ny; tnn[k + 2] = nz; } } tpA.needsUpdate = true; tnA.needsUpdate = true; }
  // behaviour
  const r = rng(4242); const BODY = -2.3; let bodyYaw = BODY, bodyT = BODY, hyaw = -0.26, hT = -0.26, hp = 0, hpT = 0.05, nextLook = 2, nextBody = 14, earT = 3, ear = 0, flickT = 6, flick = 0, blinkT = 4, blink = 0, last = -1;
  body.rotation.y = bodyYaw;
  function update(dt, t) { if (last < 0 || t < last) { last = t; }
    if (t > nextLook) { nextLook = t + 2.2 + r() * 5.5; const m = r(); hT = m < 0.5 ? -0.26 + (r() - 0.5) * 0.3 : lerp(-0.45, 0.95, r()); hpT = -0.05 + r() * 0.22; }
    if (t > nextBody) { nextBody = t + 16 + r() * 22; bodyT = [BODY, BODY, -PI * 0.5, 0.3, -0.4, PI * 0.9][(r() * 6) | 0] + (r() - 0.5) * 0.3; }
    if (t > earT) { earT = t + 2.5 + r() * 6; ear = (r() < 0.5 ? 1 : -1) * 0.25; } if (t > flickT) { flickT = t + 5 + r() * 9; flick = 1; } if (t > blinkT) { blinkT = t + 2.5 + r() * 5; blink = 0.16; }
    const k = min(1, dt * 2.6); hyaw += (hT - hyaw) * k; hp += (hpT - hp) * k; bodyYaw += (bodyT - bodyYaw) * min(1, dt * 1.3); ear = abs(ear) > 0.001 ? ear * Math.exp(-dt * 9) : 0; flick *= Math.exp(-dt * 2.2); blink = max(0, blink - dt);
    body.rotation.y = bodyYaw; uni.uHead.value.set(hyaw, hp, ear * 0.02, 0); head.rotation.set(hp, hyaw, 0);
    const br = 1 + 0.012 * sin(t * 2.1); mesh.scale.set(br, 1 + 0.004 * sin(t * 2.1), 1 + 0.5 * (br - 1));
    const bl = blink > 0 ? max(0.08, abs(blink - 0.08) / 0.08) : 1; for (const e of eyes) e.scale.y = EYE.r * bl;
    updateTail(t, flick); last = t; }
  return {group: g, update, body, dbg: (y, h) => { bodyT = bodyYaw = y; hT = hyaw = h; nextLook = nextBody = 1e9; }};
}
