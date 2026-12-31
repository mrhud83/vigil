// River water: the Arno in April 1505, slow and brown-green, with light airs on it. All motion comes from the passed time.
// createWater({ engine, quality, flow, level }) -> { material, track(mesh), setDepth(), setWeirs(), update(dt), setTime(t), setWind(), dispose() }
import * as THREE from 'three';
import { hash3, h01 } from './materials/facade.js';

// one square of water, tileable: slopes in x and z, and their square for the ripples too small to see. 40 waves with whole numbers of crests per side
function waveTexture() {
  const n = 256, sx = new Float32Array(n * n), sz = new Float32Array(n * n); let sum = 0;
  for (let k = 0; k < 40; k++) { const h = hash3(k, 31, 7), g = hash3(k, 5, 91), m = 3 + 27 * (k / 40) ** 1.5, a = (h01(h, 0) + h01(h, 1) - 1) * 1.5, kx = Math.round(Math.cos(a) * m), kz = Math.round(Math.sin(a) * m), ph = h01(g, 0) * 6.2832, amp = m ** -0.35 * (0.6 + 0.8 * h01(g, 1)), len = Math.hypot(kx, kz) || 1, cs = Float32Array.from({ length: n }, (_, i) => Math.cos(6.283185 * kx * i / n + ph)), sn = Float32Array.from({ length: n }, (_, i) => Math.sin(6.283185 * kx * i / n + ph));
    for (let j = 0; j < n; j++) { const b = 6.283185 * kz * j / n, c = Math.cos(b), s = Math.sin(b); for (let i = 0; i < n; i++) { const w = (cs[i] * c - sn[i] * s) * amp, q = j * n + i; sx[q] += w * kx / len; sz[q] += w * kz / len; } } }
  for (let q = 0; q < n * n; q++) sum += sx[q] ** 2 + sz[q] ** 2; const r = Math.sqrt(sum / (n * n)), d = new Uint8Array(n * n * 4); // slopes scaled to rms 1, stored / 8
  for (let q = 0; q < n * n; q++) { const x = Math.max(-4, Math.min(4, sx[q] / r)), z = Math.max(-4, Math.min(4, sz[q] / r)); d[q * 4] = Math.round((x / 8 + 0.5) * 255); d[q * 4 + 1] = Math.round((z / 8 + 0.5) * 255); d[q * 4 + 2] = Math.min(255, Math.round((x * x + z * z) / 12 * 255)); d[q * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export const WATER_VERT = /* glsl */`
out vec3 vP; void main(){ vec4 p=vec4(position,1.0);
#ifdef USE_INSTANCING
  p=instanceMatrix*p;
#endif
  vec4 w=modelMatrix*p; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const WATER_FRAG = /* glsl */`
#include <nib_pars>
in vec3 vP; layout(location=0) out vec4 outColor;
uniform sampler2D tWave; uniform sampler2D tMirror; uniform sampler2D tDepth; uniform vec4 uDepthBox; uniform mat4 uMirrorM; uniform float uMirrorOn; uniform vec4 uBreeze; uniform vec4 uFlow; uniform vec4 uWeir[4]; uniform vec3 uDeep; uniform vec3 uShallow; uniform float uCalm;
uint wH(uvec2 q){ uint h=(q.x*0x9E3779B1u)^((q.y+0x7F4A7C15u)*0x85EBCA6Bu); h=(h^(h>>15))*0x2C1B3C6Du; h=(h^(h>>12))*0x297A2D39u; return h^(h>>15); }
float wN(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.0-15.0)+10.0); ivec2 c=ivec2(i); vec4 h=vec4(float(wH(uvec2(c))&65535u),float(wH(uvec2(c+ivec2(1,0)))&65535u),float(wH(uvec2(c+ivec2(0,1)))&65535u),float(wH(uvec2(c+1))&65535u))/65535.0; return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
float wF(vec2 p){ return wN(p)*0.5+wN(p*2.03+17.1)*0.3+wN(p*4.1+5.7)*0.2; }
mat2 wR(vec2 d){ return mat2(d.x,-d.y,d.y,d.x); }                                      // world -> along and across d
// one layer: period L metres, travelling along d at its own speed; adds slope to s and leftover variance to v
void layer(vec2 p, float L, vec2 d, float speed, float amp, vec2 off, inout vec2 s, inout float v){ mat2 R=wR(d); vec2 q=(R*p-vec2(speed*uBreeze.w,0.0))/L+off; vec4 t=texture(tWave,q); vec2 a=(t.xy-0.50196)*8.0; s+=(a*R)*amp; v+=max(t.z*12.0-dot(a,a),0.0)*amp*amp; }
void main(){
  vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 p=vP.xz, fl=uFlow.xy, q=wR(fl)*p; float t=uBreeze.w; vec2 drift=fl*uFlow.z*t, pp=p-drift;
  float wind=length(uBreeze.xy)+uBreeze.z*0.6; vec2 wd=normalize(uBreeze.xy+vec2(1e-3,0.0));
  // airs: dark ruffled patches that wander over calm water; long slicks along the current
  float cat=wF((p-wd*wind*0.8*t)/83.0), cat2=wF((p-wd*wind*0.6*t)/21.0+40.0), slick=wF(vec2(q.x/140.0,q.y/6.5)-vec2(uFlow.z*t/140.0,0.0)); float air=smoothstep(0.38,0.66,cat*0.65+cat2*0.35)*smoothstep(0.30,0.52,slick+0.10); 
  float A=mix(0.013,0.050,air)*clamp(0.55+wind*0.25,0.4,2.2)*uCalm, B=0.012+0.010*slick;
  vec2 s=vec2(0.0); float v=0.00003; vec2 w2=normalize(wd+vec2(-wd.y,wd.x)*0.55), w3=normalize(wd-vec2(-wd.y,wd.x)*0.8);
  layer(pp,1.7,wd,0.35,A*0.75,vec2(0.0),s,v); layer(pp,4.9,w2,0.62,A*0.80,vec2(0.37,0.11),s,v); layer(pp,13.7,w3,1.05,A*0.55,vec2(0.71,0.43),s,v); layer(pp,37.0,fl,0.25,B*0.6,vec2(0.13,0.87),s,v); layer(p*vec2(1.0,1.0)-drift*1.35,9.1,vec2(-fl.y,fl.x),0.06,B*0.7,vec2(0.53,0.29),s,v);
  float depth=6.0; if(uDepthBox.z>0.0){ vec2 uv=(p-uDepthBox.xy)/uDepthBox.zw; if(all(greaterThan(uv,vec2(0.0)))&&all(lessThan(uv,vec2(1.0)))) depth=texture(tDepth,uv).r*10.0; }
  // weirs (pescaie): white water below the sill, foam lines carried down the river
  float foam=0.0; for(int i=0;i<4;i++){ vec4 w=uWeir[i]; vec2 a=w.zw-w.xy; float l=length(a); if(l<1.0) continue; a/=l; vec2 r=p-w.xy, nn=vec2(-a.y,a.x); if(dot(nn,fl)<0.0) nn=-nn; float al=dot(r,a), dn=dot(r,nn); if(al<-3.0||al>l+3.0||dn<-1.0||dn>140.0) continue; 
    float churn=exp(-max(dn,0.0)/7.0), lines=exp(-max(dn,0.0)/45.0); vec2 fp=p-fl*(uFlow.z*2.0)*t; float n1=wF(fp/1.1), n2=wF(vec2(dot(fp,a)/0.7,dot(fp,nn)/6.0)); foam=max(foam,smoothstep(0.62-0.5*churn,0.80-0.35*churn,n1+0.12*churn)*churn+smoothstep(0.60,0.80,n2*0.6+n1*0.4)*lines*0.55); s+=(vec2(n1,n2)-0.5)*0.5*churn; v+=0.02*churn; }
  foam=max(foam,smoothstep(0.66,0.76,wF(vec2(q.x/2.6,q.y/0.30)-vec2(uFlow.z*t/2.6,0.0)))*0.10*smoothstep(0.5,0.62,slick)*(1.0-smoothstep(40.0,160.0,dist)));      // a few scum lines
  vec3 N=normalize(vec3(-s.x,1.0,-s.y)); float rough=clamp(pow(2.0*v,0.25),0.05,0.75);
  // river water carries silt: brown where shallow and in fresh streaks, green over the deep
  float silt=wF(vec2(q.x/210.0,q.y/19.0)); vec3 body=mix(uShallow,uDeep,1.0-exp(-depth*0.75))*mix(0.82,1.20,silt)*mix(vec3(1.0),vec3(1.10,0.98,0.80),smoothstep(0.45,0.7,silt)*0.6);
  body=mix(body,vec3(0.62,0.60,0.55),clamp(foam,0.0,1.0)*0.85); rough=mix(rough,0.7,clamp(foam,0.0,1.0)*0.8);
  vec3 mir=vec3(0.0); float mk=0.0;
#ifdef MIRROR
  if(uMirrorOn>0.5){ float sg=sqrt(v*0.5), n0=NIB_NOISE; for(int i=0;i<MIRROR;i++){ float a=6.2832*(n0+float(i)*0.618034), r=sg*sqrt(-2.0*log(1.0-min(0.96,(float(i)+fract(n0*7.3))/float(MIRROR)))); vec3 n=normalize(N+vec3(cos(a)*r,0.0,sin(a)*r)), R=reflect(-V,n); R.y=max(abs(R.y),0.012); vec4 c=uMirrorM*vec4(vP+R*26.0,1.0); vec2 uv=c.xy/c.w; vec4 m=textureLod(tMirror,clamp(uv,0.002,0.998),0.0); float hit=step(-0.5,m.a); mir+=min(m.rgb,vec3(60.0))*hit; mk+=hit; } mir/=max(mk,1.0); mk/=float(MIRROR); }
#endif
  outColor=litWater(vP,N,rough,body,cameraPosition,mir,mk*(1.0-clamp(foam,0.0,1.0)));
}`;
const MIR = { low: 0, medium: 0, high: 3, ultra: 4, cine: 8 }, MSIZE = { high: 0.5, ultra: 0.6, cine: 1 };
export function createWater({ engine, quality = engine.quality, flow = [-0.97, -0.24], speed = 0.45, level = null, calm = 1 } = {}) {
  const f = new THREE.Vector2(...flow).normalize(), taps = MIR[quality] ?? 3, blank = new THREE.DataTexture(new Uint8Array([153]), 1, 1, THREE.RedFormat); blank.needsUpdate = true;
  const U = { tWave: { value: waveTexture() }, tMirror: { value: null }, tDepth: { value: blank }, uDepthBox: { value: new THREE.Vector4() }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 }, uBreeze: { value: new THREE.Vector4(1.4, 0.4, 0.2, 0) }, uFlow: { value: new THREE.Vector4(f.x, f.y, speed, 0) }, uWeir: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uDeep: { value: new THREE.Color().setRGB(0.066, 0.063, 0.031) }, uShallow: { value: new THREE.Color().setRGB(0.128, 0.098, 0.055) }, uCalm: { value: calm } };
  const material = engine.litShader({ name: 'water', glslVersion: THREE.GLSL3, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, uniforms: U, defines: taps ? { MIRROR: taps } : {} });
  const W = { material, uniforms: U, mirror: taps > 0, mirrorHeight: quality === 'cine' ? 1e9 : 160, level };
  // ---- the town in the water: the scene drawn once more from below the surface
  let rt = null, busy = false, last = -1; const cam = new THREE.PerspectiveCamera(), pos = new THREE.Vector3(), m = new THREE.Matrix4(), flip = new THREE.Matrix4(), plane = new THREE.Vector4(), Q = new THREE.Vector4(), size = new THREE.Vector4(), old = new THREE.Color(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  function drawMirror(renderer, scene, camera, mesh) {
    if (busy || !W.mirror || camera !== engine.camera || last === engine.uniforms.uFrameJit.value.z + engine.frame * 1024) return; const y = W.level ?? mesh.getWorldPosition(pos).y; pos.setFromMatrixPosition(camera.matrixWorld); if (pos.y <= y + 0.02 || pos.y - y > W.mirrorHeight) { U.uMirrorOn.value = 0; return; }
    last = engine.uniforms.uFrameJit.value.z + engine.frame * 1024; const cur = renderer.getRenderTarget(); if (!cur) return; const k = MSIZE[quality] ?? 0.5, w = Math.max(8, Math.round(cur.width * k)), h = Math.max(8, Math.round(cur.height * k));
    if (!rt || rt.width !== w || rt.height !== h) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); }
    // mirrored eye: flip about the water, then turn the x axis so that faces keep their winding
    camera.matrixWorld.extractBasis(X, Y, Z); X.y *= -1; Y.y *= -1; Z.y *= -1; X.negate(); cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false; cam.matrixWorld.makeBasis(X, Y, Z).setPosition(pos.x, 2 * y - pos.y, pos.z); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.near = camera.near; cam.far = camera.far; cam._reversedDepth = camera._reversedDepth; cam.layers.mask = camera.layers.mask; cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrix.elements[8] *= -1;
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uMirrorM.value.multiplyMatrices(bias, m);
    // cut everything below the water with a slanted near plane
    const n = Y.set(0, 1, 0).transformDirection(cam.matrixWorldInverse), d = -(X.set(pos.x, y + 0.01, pos.z).applyMatrix4(cam.matrixWorldInverse).dot(n)); plane.set(n.x, n.y, n.z, d); const e = cam.projectionMatrix.elements, rev = !!camera._reversedDepth;
    if (rev) { Q.set((Math.sign(plane.x) + e[8]) / e[0], (Math.sign(plane.y) + e[9]) / e[5], -1, 1 / cam.far); const a = 1 / plane.dot(Q); e[2] = -plane.x * a; e[6] = -plane.y * a; e[10] = -1 - plane.z * a; e[14] = -plane.w * a; }
    else { Q.set((Math.sign(plane.x) + e[8]) / e[0], (Math.sign(plane.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); const a = 2 / plane.dot(Q); e[2] = plane.x * a; e[6] = plane.y * a; e[10] = plane.z * a + 1; e[14] = plane.w * a; }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); busy = true; const hid = []; scene.traverse((o) => { if (o.visible && (o.name === 'sky' || o.material === material || o.userData.noMirror)) { o.visible = false; hid.push(o); } });
    renderer.getClearColor(old); const oa = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.autoClear = false; renderer.clear(true, true, false); { const gl = renderer.getContext(); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, -1]); } U.uMirrorOn.value = 0; renderer.render(scene, cam); renderer.setRenderTarget(cur); renderer.setClearColor(old, oa); renderer.autoClear = ac;
    for (const o of hid) o.visible = true; U.tMirror.value = rt.texture; U.uMirrorOn.value = 1; busy = false;
  }
  // give the river mesh to track(): it draws the reflections before itself
  W.track = (mesh) => { mesh.material = material; mesh.castShadow = false; mesh.onBeforeRender = (r, s, c) => drawMirror(r, s, c, mesh); mesh.renderOrder = 10; return mesh; };
  Object.defineProperty(material.userData, 'water', { value: W, enumerable: false });
  // depth of water, one byte = depth / 10 m, first row = smallest z, box = [minX, minZ, sizeX, sizeZ]
  W.setDepth = (data, w, h, box) => { const t = new THREE.DataTexture(data, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.tDepth.value.dispose(); U.tDepth.value = t; U.uDepthBox.value.fromArray(box); };
  W.setWeirs = (L) => U.uWeir.value.forEach((v, i) => (L[i] ? v.fromArray(L[i]) : v.set(0, 0, 0, 0)));       // up to four sills [x0, z0, x1, z1]
  W.setTime = (t) => { U.uBreeze.value.w = t; }; W.update = (dt = 0) => { U.uBreeze.value.w += dt; }; W.setWind = (x, z, gust = 0) => { U.uBreeze.value.x = x; U.uBreeze.value.y = z; U.uBreeze.value.z = gust; };
  W.dispose = () => { rt?.dispose(); U.tWave.value.dispose(); U.tDepth.value.dispose(); material.dispose(); };
  return W;
}
