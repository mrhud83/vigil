// Real tiles for roofs near the camera: hollow, tapered coppi over flat embrici, ridge and hip covers, slipped, chipped and missing ones.
// They stand on the same lattice as the far shader (lattice.js) and take the same photograph and tint, so a roof keeps its face when it changes over.
import * as THREE from 'three';
import { KINDS, RIDGE, coppo, pan, column, wobble } from './lattice.js';
import { hash3, h01 } from './facade.js';
import { surfGLSL } from './surf.glsl.js';
import { roofColourGLSL } from './roof.js';

const V3 = THREE.Vector3;
// tapered half barrel with real thickness. x across, y from the butt up the slope, z out of the roof. uv = photograph position, color.r = where: 0 outside, 1 cut edge, 2 inside
function barrel({ wb, wh, R, L, E, th = 0.014, seg = 12, rows = 4, seed = 1, chip = 0, arc = 1 }) {
  const P = [], U = [], W = [], I = [], rnd = (a, b) => h01(hash3(seed, a, b), 1) - 0.5, n = seg + 1;
  const put = (inner) => { const base = P.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const a = (i / seg * 2 - 1) * Math.PI / 2 * arc, cut = chip ? Math.max(0, (rnd(i, 7) + 0.35) * chip + (Math.abs(i / seg - 0.8) < 0.2 ? chip * 0.8 : 0)) * (1 - j / rows) : rnd(i, 3) * 0.004 * (1 - j / rows), y = L * j / rows + cut, w = wb + (wh - wb) * y / L, k = inner ? 1 - th / w : 1, sl = 1 + rnd(i >> 2, j + 20) * 0.035;
    P.push(Math.sin(a) * w * k * sl, y, Math.cos(a) * R * (w / wb) * k * sl - (inner ? th * 0.4 : 0) + rnd(j, 40) * 0.004); U.push(Math.sin(a), y / E); W.push(inner ? 2 : 0); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const q = base + j * n + i; inner ? I.push(q, q + n, q + 1, q + 1, q + n, q + n + 1) : I.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); } return base; };
  const o = put(false), k = put(true);
  const strip = (a, b, flip) => { for (let i = 0; i < a.length - 1; i++) { const s = P.length / 3; for (const v of [a[i], a[i + 1], b[i], b[i + 1]]) { P.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); U.push(U[v * 2], U[v * 2 + 1]); W.push(1); } flip ? I.push(s, s + 1, s + 2, s + 1, s + 3, s + 2) : I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); } };
  strip(Array.from({ length: n }, (_, i) => o + i), Array.from({ length: n }, (_, i) => k + i), false);                                  // the butt
  strip(Array.from({ length: rows + 1 }, (_, j) => o + j * n), Array.from({ length: rows + 1 }, (_, j) => k + j * n), true); strip(Array.from({ length: rows + 1 }, (_, j) => o + j * n + seg), Array.from({ length: rows + 1 }, (_, j) => k + j * n + seg), false);
  return finish(P, U, W, I);
}
function slab({ w, L, E, th = 0.02, seed = 2 }) {                                 // embrice: flat tray, slightly warped
  const P = [], U = [], W = [], I = [], nx = 4, ny = 3, r = (a, b) => (h01(hash3(seed, a, b), 0) - 0.5) * 0.007; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i / nx * 2 - 1, y = j / ny; P.push(x * w, y * L, th + r(i, j) + (Math.abs(x) > 0.9 ? 0.02 : 0)); U.push(x, y * L / E); W.push(0); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1); }
  for (let i = 0; i < nx; i++) { const s = P.length / 3, a = i, b = i + 1; for (const v of [a, b]) for (const z of [0, 1]) { P.push(P[v * 3], P[v * 3 + 1], z ? P[v * 3 + 2] : -0.004); U.push(U[v * 2], 0); W.push(1); } I.push(s, s + 2, s + 1, s + 2, s + 3, s + 1); }
  return finish(P, U, W, I);
}
function finish(P, U, W, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aWhere', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); g.computeVertexNormals(); return g; }
let GEO = null;
const geos = () => GEO || (GEO = (() => { const K = KINDS[0], c = { ...K }; return { a: barrel({ ...c, seed: 1 }), b: barrel({ ...c, seed: 5, L: K.L }), chip: barrel({ ...c, seed: 9, chip: 0.055 }), pan: slab({ w: K.P * 0.5 * 0.985, L: 0.44, E: K.E }), ridge: barrel({ wb: RIDGE.w, wh: RIDGE.w * 0.87, R: RIDGE.R, L: RIDGE.L + 0.06, E: RIDGE.L, th: 0.018, seed: 13 }) }; })());

export const TILE_VERT = /* glsl */`
in float aWhere; in vec4 aTile; in vec4 aClip; out vec3 vP; out vec3 vN; out vec2 vT; out float vW; flat out vec4 vTile; out float vClip; flat out vec3 vX; flat out vec3 vY; flat out vec3 vR;
void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.0); vP=w.xyz; vN=normalize(mat3(m)*normal); vX=normalize(m[0].xyz); vY=normalize(m[1].xyz); vR=normalize(m[2].xyz); vT=uv; vW=aWhere; vTile=aTile; vClip=dot(aClip.xyz,w.xyz)+aClip.w; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const TILE_FRAG = /* glsl */`
#include <nib_pars>
in vec3 vP; in vec3 vN; in vec2 vT; in float vW; flat in vec4 vTile; in float vClip; flat in vec3 vX; flat in vec3 vY; flat in vec3 vR; layout(location=0) out vec4 outColor;
${surfGLSL}
${roofColourGLSL}
void main(){ if(vClip>0.0) discard; vec3 N=normalize(vN); vec4 g=vec4(dFdx(vT),dFdy(vT)); uint seed=uint(vTile.x+0.5); int c=int(floor(vTile.y+0.5)), r=int(floor(vTile.z+0.5)); int part=int(floor(vTile.w)); float age=fract(vTile.w);
  uint h=part==0?fHash(seed^0x3a7du,uint(c),uint(r)):part==2?fHash(seed,uint(c),777u):fHash(seed,uint(c),uint(r)), gg=fHash(seed^0x5bd1u,uint(c),uint(r)); vec2 p=vec2(float(c)*0.3,(float(r)+vT.y)*0.355)+vec2(vT.x*0.09,0.0); RoofTone tone=roofTone(seed,age,p,vR);
  vec3 col; vec2 nd; float rr; float cell=part==0?40.0+floor(fByte(h,3)*7.99):tileCell(tone,h,gg); tilePhoto(cell,vT,g,fByte(h,2)<0.5?-1.0:1.0,col,nd,rr); 
  vec4 mm=mask(p+float(seed&255u)*0.37,2.3), mb=mask(p+float(seed>>8u)*0.53,9.0); float ao=1.0, moss=0.0, s=abs(vT.x);
  if(part==0){ ao=mix(0.70,0.28,smoothstep(0.30,0.75,s))*mix(0.75,1.0,smoothstep(1.02,0.86,vT.y)*0.0+1.0); col*=mix(0.86,0.55,mm.r); moss=smoothstep(0.62,0.80,mm.g*0.6+mb.r*0.5+tone.north*0.16-0.06)*0.8; }
  else { ao=mix(1.0,0.5,s*s*s)*mix(0.60,1.0,smoothstep(0.0,0.09,1.01-vT.y)); moss=smoothstep(0.80,0.92,mm.g*0.55+mb.r*0.45+tone.north*0.14)*smoothstep(0.2,0.7,s+0.2)*0.55; }
  if(vW>1.5){ ao*=0.18; col=vec3(0.17,0.105,0.07); moss=0.0; } else if(vW>0.5){ col=mix(vec3(0.225,0.130,0.084),col,0.35)*(0.75+0.5*mm.b); ao*=0.8; moss*=0.4; }
  col*=tileTint(h,gg)*tone.tint; float detail=1.0-smoothstep(0.001,0.006,max(length(dFdx(vP)),length(dFdy(vP))));
  Tex f=surf(L_LICHEN,p*3.1+float(h&31u),vec4(dFdx(p),dFdy(p))*3.1); col=mix(col,mix(vec3(0.070,0.072,0.026),vec3(0.150,0.145,0.060),mm.b)*(0.7+0.6*f.h),moss*smoothstep(0.25,0.55,moss+f.h*0.5));
  float lm=smoothstep(0.56,0.80,mb.g*0.55+mm.r*0.40+tone.age*0.18-0.06)*(1.0-tone.fresh); col=mix(col,f.c*vec3(1.12,1.05,0.98),lm*0.6*smoothstep(0.35,0.62,f.h)*step(vW,0.5));
  Tex grain=surf(L_STONE_FINE,p*2.7+float(h&15u),vec4(dFdx(p),dFdy(p))*2.7); col*=mix(1.0,0.72+0.56*grain.h,0.5*detail); 
  if(!gl_FrontFacing) N=-N; Surface S=nibSurface(vP,N,cameraPosition); S.N=normalize(N+(vX*(nd.x+grain.n.x*0.35*detail)+vY*(nd.y+grain.n.y*0.35*detail))*0.9); S.albedo=max(col,vec3(0.004)); S.rough=clamp(rr*0.35+0.58,0.5,1.0); S.spec=0.035; S.ao=ao; outColor=litSurface(S,cameraPosition); }`;

// planes: [{ pts:[Vector3...], uv:[[u,v]...], seed, kind, age 0..1, edges?:['eave'|'ridge'|'hip'|'rake'|'valley'...] }]. pts run round the plane anticlockwise seen from outside.
export function buildRoofTiles({ planes, material, engine }) {
  const G = geos(), out = { a: [], b: [], chip: [], pan: [], ridge: [] }, m = new THREE.Matrix4(), X = new V3(), Y = new V3(), Z = new V3(), O = new V3(), ridges = new Map();
  const add = (list, tile, clip) => list.push({ m: m.clone(), tile, clip });
  for (const pl of planes) {
    const { pts, uv, seed } = pl, kind = pl.kind > 1 ? 0 : pl.kind || 0, K = KINDS[kind], age = Math.min(0.99, pl.age ?? 0.6), n = pts.length, N = new V3().subVectors(pts[1], pts[0]).cross(new V3().subVectors(pts[n - 1], pts[0])).normalize();
    // affine map uv -> world from three corners
    const a = pts[0], ab = new V3().subVectors(pts[1], a), ac = new V3().subVectors(pts[n - 1], a), [u0, v0] = uv[0], du1 = uv[1][0] - u0, dv1 = uv[1][1] - v0, du2 = uv[n - 1][0] - u0, dv2 = uv[n - 1][1] - v0, det = du1 * dv2 - du2 * dv1;
    const T = ab.clone().multiplyScalar(dv2 / det).addScaledVector(ac, -dv1 / det), B = ac.clone().multiplyScalar(du1 / det).addScaledVector(ab, -du2 / det), org = a.clone().addScaledVector(T, -u0).addScaledVector(B, -v0);
    let u1 = 1e9, u2 = -1e9, v1 = 1e9, v2 = -1e9; for (const [u, v] of uv) { u1 = Math.min(u1, u); u2 = Math.max(u2, u); v1 = Math.min(v1, v); v2 = Math.max(v2, v); }
    const edges = uv.map((p, i) => { const q = uv[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / len, (q[1] - p[1]) / len]; let type = pl.edges?.[i]; if (!type) type = Math.abs(t[1]) < 0.02 ? (p[1] < v1 + 0.05 ? 'eave' : 'ridge') : pl.hip ? 'hip' : 'rake'; return { p, t, len, type, a: pts[i], b: pts[(i + 1) % n] }; });
    const inside = (u, v) => { let d = 1e9, e0 = null; for (const e of edges) { if (e.type === 'eave') continue; const s = -(u - e.p[0]) * e.t[1] + (v - e.p[1]) * e.t[0]; if (s < d) { d = s; e0 = e; } } return [d, e0]; };
    const clipOf = (e) => { if (!e) return [0, 0, 0, -1]; const w = new V3().subVectors(e.b, e.a).cross(e.type === 'rake' ? N : new V3(0, 1, 0)).normalize(), c = new V3().copy(e.a); const mid = new V3(); pts.forEach((p) => mid.addScaledVector(p, 1 / n)); if (w.dot(mid) - w.dot(c) > 0) w.negate(); return [w.x, w.y, w.z, -w.dot(c) - (e.type === 'rake' ? 0.03 : 0)]; };
    for (const e of edges) e.clip = clipOf(e);
    const put = (list, u, v, turn, z, tilt, tile, clip) => { const c = Math.cos(turn), s = Math.sin(turn); X.copy(T).multiplyScalar(c).addScaledVector(B, s); Y.copy(B).multiplyScalar(c).addScaledVector(T, -s).addScaledVector(N, -tilt).normalize(); Z.crossVectors(X, Y).normalize(); O.copy(org).addScaledVector(T, u).addScaledVector(B, v).addScaledVector(N, z); m.makeBasis(X, Y, Z).setPosition(O); add(list, tile, clip); };
    for (let c = Math.floor(u1 / K.P) - 1; c <= Math.ceil(u2 / K.P) + 1; c++) for (let r = Math.floor(v1 / K.E) - 1; r <= Math.ceil(v2 / K.E) + 1; r++) {
      const q = pan(kind, seed, c, r); let [d, e] = inside(q.x, q.v + 0.2); if (d > -0.16 && q.v > v1 - K.E * 0.75 && q.v < v2 + 0.1) put(out.pan, q.x, Math.max(q.v, v1 - 0.045), q.turn, 0.004, 0.055, [seed, c, r, age], d < 0.4 ? e.clip : [0, 0, 0, -1]);
      const t = coppo(kind, seed, c, r, age); if (t.state === 2) continue; [d, e] = inside(t.x, t.v + 0.2); if (d < -0.16 || t.v < v1 - K.E * 0.62 || t.v > v2 + 0.1) continue;
      put(t.state === 3 ? out.chip : h01(t.g, 1) < 0.5 ? out.a : out.b, t.x, Math.max(t.v, v1 - 0.02 - 0.03 * h01(t.h, 2)), t.turn, K.lap + 0.016 + t.lift, 0.05, [seed, c, r, 1 + age], d < 0.4 ? e.clip : [0, 0, 0, -1]);
    }
    for (const e of edges) if (e.type === 'ridge' || e.type === 'hip' || e.type === 'rake') { const k = (p) => p.toArray().map((x) => Math.round(x * 5)).join(), key = [k(e.a), k(e.b)].sort().join('|'), old = ridges.get(key); if (old) { old.n.add(N); old.two = true; } else ridges.set(key, { a: e.a, b: e.b, n: N.clone(), type: e.type, seed, age, i: ridges.size }); }
  }
  for (const e of ridges.values()) { if (e.type === 'rake' && e.two) continue; const lo = e.a.y <= e.b.y ? e.a : e.b, hi = lo === e.a ? e.b : e.a, D = new V3().subVectors(hi, lo), len = D.length(); D.normalize(); const up = e.n.clone().normalize(); up.addScaledVector(D, -up.dot(D)).normalize(); const side = new V3().crossVectors(D, up).normalize();
    for (let i = 0, s = -0.03; s < len - 0.1; i++, s += RIDGE.L) { const h = hash3(e.seed, e.i * 131 + i, 777), t = (h01(h, 0) - 0.5) * 0.05; X.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(D, Math.sin(t)); Y.copy(D).multiplyScalar(Math.cos(t)).addScaledVector(side, -Math.sin(t)).addScaledVector(up, -0.045).normalize(); Z.crossVectors(X, Y).normalize();
      O.copy(lo).addScaledVector(D, s).addScaledVector(up, (e.type === 'rake' ? 0.035 : 0.062) + 0.01 * h01(h, 1)).addScaledVector(side, (h01(h, 2) - 0.5) * 0.02); m.makeBasis(X, Y, Z).setPosition(O); add(out.ridge, [e.seed, e.i * 131 + i, 1, 2 + e.age], [0, 0, 0, -1]); } }
  const group = new THREE.Group(); let count = 0;
  for (const k in out) { const L = out[k]; if (!L.length) continue; const g = new THREE.InstancedBufferGeometry(); g.index = G[k].index; for (const n in G[k].attributes) g.setAttribute(n, G[k].attributes[n]); const tile = new Float32Array(L.length * 4), clip = new Float32Array(L.length * 4), im = new THREE.InstancedMesh(g, material, L.length);
    L.forEach((t, i) => { im.setMatrixAt(i, t.m); tile.set(t.tile, i * 4); clip.set(t.clip, i * 4); }); g.setAttribute('aTile', new THREE.InstancedBufferAttribute(tile, 4)); g.setAttribute('aClip', new THREE.InstancedBufferAttribute(clip, 4)); im.computeBoundingSphere(); im.name = 'tiles-' + k; group.add(im); count += L.length; }
  if (engine) engine.addShadowCaster(group); group.userData.tiles = count; group.userData.dispose = () => group.children.forEach((c) => { c.geometry.index = null; c.geometry.dispose(); c.dispose(); }); return group;
}
