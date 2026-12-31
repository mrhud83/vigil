// Loads the photographs of tex/city into four texture arrays and one tile atlas. The grey data sheets (normal x, normal y, roughness, height as
// quarters) are unpacked on the graphics card, so the page never touches a pixel. Colour arrays: rgb = albedo (sRGB stored), a = height.
// Data arrays, half the size: rg = normal, b = roughness, a = height.
import * as THREE from 'three';
import { makePass, runPass } from '../../render/pass.js';
import { TABLE, H_LAYERS, S_LAYERS } from './table.js';

export const TIERS = { low: ['t512', 512, 't512', 512], medium: ['t1024', 1024, 't1024', 1024], high: ['t2048', 2048, 't1024', 1024], ultra: ['t2048', 2048, 't1024', 1024], cine: ['cine', 4096, 'cine', 2048] };
const COL = /* glsl */`uniform sampler2D uA, uB; uniform ivec2 uN;
vec3 toLin(vec3 s){ return mix(s/12.92, pow((s+0.055)/1.055, vec3(2.4)), step(0.04045, s)); }
void main(){ vec2 h=(vUv*0.5)*vec2(1.0,1.0); vec2 half_=vec2(0.25)/vec2(uN)*2.0; vec2 q=clamp(h,half_,vec2(0.5)-half_)+vec2(0.5,0.0);
  outColor=vec4(toLin(texture(uA,vUv).rgb), texture(uB,q).r); }`;
// sheet quarters as seen with v up: normal x top left, normal y top right, roughness bottom left, height bottom right
const DAT = /* glsl */`uniform sampler2D uB; uniform ivec2 uN;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); outColor=vec4(texelFetch(uB,p+ivec2(0,uN.y),0).r, texelFetch(uB,p+uN,0).r, texelFetch(uB,p,0).r, texelFetch(uB,p+ivec2(uN.x,0),0).r); }`;
// four soft, tileable fields for masks: r broad cloud, g blotches with crisp edges, b fine grain, a vertical streaks
const NOISE = /* glsl */`
uint H(uvec2 p, uint s){ uint h=p.x*0x9E3779B1u^(p.y+s*7919u)*0x85EBCA6Bu; h=(h^(h>>15))*0x2C1B3C6Du; h=(h^(h>>12))*0x297A2D39u; return h^(h>>15); }
float V(vec2 p, vec2 per, uint s){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.0-15.0)+10.0); uvec2 a=uvec2(mod(i,per)), b=uvec2(mod(i+1.0,per));
  float k=1.0/4294967295.0; return mix(mix(float(H(a,s))*k,float(H(uvec2(b.x,a.y),s))*k,f.x),mix(float(H(uvec2(a.x,b.y),s))*k,float(H(b,s))*k,f.x),f.y); }
float fbm(vec2 u, vec2 per, int oct, uint s, float g){ float a=1.0, r=0.0, n=0.0; for(int i=0;i<oct;i++){ r+=a*V(u*per,per,s+uint(i)); n+=a; a*=g; per*=2.0; } return r/n; }
void main(){ vec2 w=vec2(fbm(vUv,vec2(4.0),4,50u,0.5),fbm(vUv,vec2(4.0),4,60u,0.5))-0.5;
  float r=fbm(vUv+w*0.12,vec2(4.0),6,1u,0.55), g=fbm(vUv+w*0.25,vec2(6.0),6,11u,0.62), b=fbm(vUv,vec2(32.0),4,21u,0.8), a=fbm(vUv+w*0.02,vec2(48.0,3.0),4,31u,0.6);
  outColor=clamp((vec4(r,g,b,a)-0.5)*vec4(2.1,2.3,2.2,2.2)+0.5,0.0,1.0); }`;

function arrayRT(n, h, d, srgb, aniso, name) {
  const rt = new THREE.WebGLArrayRenderTarget(n, h, d, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: true, anisotropy: aniso, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
  rt.texture.name = name; return rt;
}
async function bitmap(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('missing texture ' + url);
  return createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
function temp(bmp) { const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; }

export function createTextures({ renderer, quality = 'high', base = new URL('../../../tex/city/', import.meta.url).href, onProgress }) {
  const [hd, hn, sd, sn] = TIERS[quality] || TIERS.high, max = renderer.capabilities.maxTextureSize, aniso = Math.min(quality === 'low' ? 4 : quality === 'medium' ? 8 : 16, renderer.capabilities.getMaxAnisotropy());
  const T = {
    hC: arrayRT(hn, hn, H_LAYERS.length, true, aniso, 'city-hero-colour'), hD: arrayRT(hn / 2, hn / 2, H_LAYERS.length, false, aniso, 'city-hero-data'),
    sC: arrayRT(sn, sn, S_LAYERS.length, true, aniso, 'city-colour'), sD: arrayRT(sn / 2, sn / 2, S_LAYERS.length, false, aniso, 'city-data'),
    kC: arrayRT(hn, Math.min(max, hn * 1.5), 1, true, aniso, 'coppi-colour'), kD: arrayRT(hn / 2, hn * 0.75, 1, false, aniso, 'coppi-data'),
  };
  for (const k of ['kC', 'kD']) { T[k].texture.wrapS = T[k].texture.wrapT = THREE.ClampToEdgeWrapping; }
  T.noise = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: true, anisotropy: 4 });
  const mc = makePass('pack-colour', COL, { uA: { value: null }, uB: { value: null }, uN: { value: new THREE.Vector2() } }), md = makePass('pack-data', DAT, { uB: { value: null }, uN: { value: new THREE.Vector2() } }), mn = makePass('mask-noise', NOISE), fill = makePass('fill', 'uniform vec4 uC; void main(){ outColor=uC; }', { uC: { value: new THREE.Vector4() } });
  const keep = (f) => { const rt = renderer.getRenderTarget(), l = renderer.getActiveCubeFace(), ac = renderer.autoClear; renderer.autoClear = false; f(); renderer.setRenderTarget(rt, l); renderer.autoClear = ac; };
  keep(() => {                                                       // mean colours first: the city is the right tone before the photographs arrive
    runPass(renderer, mn, T.noise);
    for (const [c, d, L] of [[T.hC, T.hD, H_LAYERS], [T.sC, T.sD, S_LAYERS], [T.kC, T.kD, ['coppi']]]) L.forEach((n, i) => {
      const m = (TABLE[n] || { mean: [0.245, 0.142, 0.092], rough: 0.8 }), last = i === L.length - 1; c.texture.generateMipmaps = d.texture.generateMipmaps = last;
      fill.uniforms.uC.value.set(...m.mean, 0.5); runPass(renderer, fill, c, i); fill.uniforms.uC.value.set(0.5, 0.5, m.rough, 0.5); runPass(renderer, fill, d, i);
    });
  });
  const jobs = [...H_LAYERS.map((n, i) => [T.hC, T.hD, i, hd, n]), [T.kC, T.kD, 0, hd, 'coppi'], ...S_LAYERS.map((n, i) => [T.sC, T.sD, i, sd, n])]; let done = 0;
  jobs.sort((a, b) => (b[4] === 'coppi') - (a[4] === 'coppi'));
  const left = new Map(); for (const j of jobs) left.set(j[0], (left.get(j[0]) || 0) + 1);
  async function run() {
    while (jobs.length) {
      const [c, d, i, dir, n] = jobs.shift(), [a, b] = await Promise.all([bitmap(`${base}${dir}/${n}.webp`), bitmap(`${base}${dir}/${n}_d.webp`)]);
      left.set(c, left.get(c) - 1); const mip = left.get(c) === 0;
      keep(() => {
        const ta = temp(a), tb = temp(b); c.texture.generateMipmaps = d.texture.generateMipmaps = mip;      // mip chains once per array, when its last layer is in
        mc.uniforms.uA.value = ta; mc.uniforms.uB.value = tb; mc.uniforms.uN.value.set(d.width, d.height); runPass(renderer, mc, c, i);
        md.uniforms.uB.value = tb; md.uniforms.uN.value.set(d.width, d.height); runPass(renderer, md, d, i); ta.dispose(); tb.dispose();
      });
      a.close(); b.close(); done++; if (onProgress) onProgress(done / (H_LAYERS.length + S_LAYERS.length + 1));
    }
  }
  T.ready = Promise.all([run(), run(), run()]).then(() => { mc.dispose(); md.dispose(); fill.dispose(); return T; });
  T.uniforms = { tHC: { value: T.hC.texture }, tHD: { value: T.hD.texture }, tSC: { value: T.sC.texture }, tSD: { value: T.sD.texture }, tKC: { value: T.kC.texture }, tKD: { value: T.kD.texture }, tNoise: { value: T.noise.texture } };
  T.bytes = 1.333 * 4 * (hn * hn * 1.25 * (H_LAYERS.length + 1.5) + sn * sn * 1.25 * S_LAYERS.length);
  T.dispose = () => { for (const k of ['hC', 'hD', 'sC', 'sD', 'kC', 'kD', 'noise']) T[k].dispose(); };
  return T;
}
