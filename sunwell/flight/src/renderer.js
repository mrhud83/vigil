// src/renderer.js — the frame pipeline:
//   static sun shadow map + one specular cube probe per zone (at load) →
//   jittered depth/normal prepass → SSAO → optional pool reflection → forward HDR pass (light maps, MSAA) →
//   ray-marched light shafts → pools + fog composite → temporal accumulation → bloom → light meters → film curve, sun flare, lens.
import * as THREE from '../vendor/three.module.min.js';
import * as S from './shaders.js?v=44';
import { MATS, MAT, H, SUN_DIR, SUN_E } from '../world/defs.js?v=2';
import { MAT_RELIEF } from './materials.js?v=3';
import { Builder, V, GROUP, FLAG, rng } from '../world/kit.js?v=2';
import { makeLib } from '../world/lib.js?v=2';
import { visibility } from '../world/airframe.js?v=18';
import { thopter } from '../world/thopter.js?v=18';

const HF = THREE.HalfFloatType;
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

// Loose floor stones share the cliff material. Compact the baked ranges
// before any render pass so they disappear from depth and reflections too.
function clearFloorRocks(geo) {
  const {position,aMT}=geo.attributes, ix=geo.index.array;
  for (const range of geo.userData.ranges) {
    let write=range.start;
    for(let i=range.start,end=i+range.count;i<end;i+=3){
      const v=ix[i];
      if(aMT.getX(v)===MAT.ROCK && position.getY(v)<1) continue;
      ix[write++]=v; ix[write++]=ix[i+1]; ix[write++]=ix[i+2];
    }
    range.count=write-range.start;
  }
}

// The baked drifts round the steps sat as soft mounds over the treads and
// read as lumps of foam, not sand. Drop them; the drifts at the wall and on
// the disc stay. Their walkable grids are dropped in world.js.
function clearStairDrifts(geo) {
  const {position,aMT}=geo.attributes, ix=geo.index.array;
  for (const range of geo.userData.ranges) {
    let write=range.start;
    for(let i=range.start,end=i+range.count;i<end;i+=3){
      const v=ix[i];
      if(aMT.getX(v)===MAT.SAND && position.getY(v)<-0.3 && Math.hypot(position.getX(v),position.getZ(v))<66) continue;
      ix[write++]=v; ix[write++]=ix[i+1]; ix[write++]=ix[i+2];
    }
    range.count=write-range.start;
  }
}

// The legacy aircraft shares the hall index buffer. Keep the baked sand,
 // but replace the moving surfaces with separate rigid and retractable meshes.
function replaceCockpit(geo) {
  const {position,aMT}=geo.attributes, ix=geo.index.array;
  const co=Math.cos(-2.05), si=Math.sin(-2.05);
  for(let i=0;i<ix.length;i+=3){
    const v=ix[i], mat=aMT.getX(v);
    if(mat<MAT.HULL || mat>MAT.BLACK) continue;
    const x=position.getX(v)+3.2,z=position.getZ(v)-1.4;
    const station=si*x+co*z;
    if(Math.abs(co*x-si*z)<3 && station>-10.3 && station<5.2 && position.getY(v)<4.3)
      ix[i+1]=ix[i+2]=v;
  }
  const b=new Builder();
  thopter(b,{MAT,GROUP,FLAG,rng,V},{canopyOnly:true});
  const groups=b.finalize(.68);
  return [GROUP.OPAQUE,GROUP.GLASS,GROUP.DECAL].map(id=>{
    const m=groups[id], n=m.mat.length, g=new THREE.BufferGeometry();
    const contact=id===GROUP.GLASS?null:visibility(m);
    const mt=new Uint8Array(4*n), nr=new Float32Array(4*n), light=new Float32Array(4*n);
    for(let i=0;i<n;i++){
      mt[4*i]=m.mat[i];mt.set(m.tint.subarray(i*3,i*3+3),i*4+1);
      nr.set(m.nrm.subarray(i*3,i*3+3),i*4);
      nr[4*i+3]=contact?contact[i]:1;
      const k=.54+.23*m.nrm[i*3+1];
      light.set([k,.79*k,.55*k,0],4*i);
    }
    for(const [name,array,size] of [['position',m.pos,3],['aNrm',nr,4],['uv',m.uv,2],
      ['aLight',light,4],['aMT',mt,4],['aLdir',new Float32Array(n*4),4],
      ['aLM',new Float32Array(n*2).fill(-1),2],['aRig',new Float32Array(n).fill(id===GROUP.DECAL?10:9),1]])
      g.setAttribute(name,new THREE.BufferAttribute(array,size));
    g.setIndex(new THREE.BufferAttribute(m.idx,1));
    return g;
  });
}

// Replace the baked piles with one continuous bed per shoe. The compressed
// centre stays on the pad when the undercarriage lifts.
function shoeBeds(geo) {
  const a = geo.attributes, p = a.position.array;
  const ca = Math.cos(-2.05), sa = Math.sin(-2.05);
  const beds = [-1,1].flatMap(s => [[s*2.3,2.7],[s*2.1,-2.5]].map(([x,z])=>({x,z,light:[0,0,0],count:0})));
  for (let i=0;i<a.position.count;i++) {
    const j=3*i;
    if (a.aMT.array[i*4] !== MAT.PAD || p[j+1]<=0 || p[j+1]>0.09) continue;
    const x = p[j]+3.2, z = p[j+2]-1.4;
    const bed = beds.find(b=>Math.abs(ca*x-sa*z-b.x)<1 && Math.abs(sa*x+ca*z-b.z)<1.38);
    if (!bed) continue;
    p[j+1] = -0.035;
    bed.count++;
    for (let c=0;c<3;c++) bed.light[c]+=THREE.DataUtils.fromHalfFloat(a.aLight.array[4*i+c]);
  }
  const pos=[], uv=[], idx=[], light=[], mt=[];
  const nx=42, nz=56;
  for (const bed of beds) {
    if (!bed.count) continue;
    const base=pos.length/3, seed=bed.x*7+bed.z*13;
    const irr=bed.light.map(l=>THREE.DataUtils.toHalfFloat(l/bed.count));
    for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++) {
      const x=(i/nx-.5)*2, z=(j/nz-.5)*2.7;
      const X=ca*(bed.x+x)+sa*(bed.z+z)-3.2, Z=ca*(bed.z+z)-sa*(bed.x+x)+1.4;
      const wind=.8*x-.6*z, grain=Math.sin(8*x+4*z+seed)*Math.cos(7*z+seed);
      const r=Math.hypot(x/.315,z/.61)+.028*grain+.014*Math.sin(12*x-7*z);
      const lip=Math.exp(-(((r-1.13)/.33)**2))*(.011+.004*Math.sin(7*x+seed)+.004*grain);
      const drift=.017*Math.exp(-(((wind-.42)/.29)**2)-((.6*x+.8*z)/.65)**2);
      const bank=(lip+drift+.0018*(1+grain))*THREE.MathUtils.smoothstep(r,.62,1.02);
      const taper=1-THREE.MathUtils.smoothstep(Math.hypot(x/.97,z/1.30),.62,1);
      pos.push(X,bank*taper-.003,Z); uv.push(X,Z); light.push(...irr,0); mt.push(MAT.PAD,128,128,128);
      if(i && j) { const v=base+j*(nx+1)+i; idx.push(v-nx-2,v-1,v,v-nx-2,v,v-nx-1); }
    }
  }
  return groundMesh(pos,uv,idx,light,mt);
}

// The collar's soffit and the ceiling tiers above it meet at vertical steps whose baked edges do not quite close:
// the bright sky shows through as a row of sparkling pixels. A plain stone band set just inside each step, hidden in the stone, seals it.
function sealRoofSteps(){
  const pos=[],uv=[],idx=[],light=[],mt=[], N=256;
  const dim=[.035,.03,.024].map(v=>THREE.DataUtils.toHalfFloat(v));
  for(const [r,y0,y1] of [[H.R_T1-.06,H.Y_LIP+.04,H.Y_T1-.04],[H.R_T2-.06,H.Y_T1+.04,H.Y_T2-.04]]){
    const base=pos.length/3;
    for(let i=0;i<=N;i++){
      const a=i/N*Math.PI*2, c=Math.cos(a), sn=Math.sin(a);
      for(const y of [y0,y1]){ pos.push(r*c,y,r*sn); uv.push(a*r,y); light.push(...dim,0); mt.push(MAT.CAST,128,128,128); }
      if(i){ const v=base+i*2; idx.push(v-2,v,v-1, v,v+1,v-1); }
    }
  }
  return groundMesh(pos,uv,idx,light,mt);
}

function groundMesh(pos,uv,idx,light,mt){
  if(!idx.length) return null;
  const g=new THREE.BufferGeometry(), n=pos.length/3;
  g.setIndex(idx); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.computeVertexNormals();
  const normals=new Float32Array(n*4);
  for(let i=0;i<n;i++) normals.set(g.attributes.normal.array.subarray(i*3,i*3+3),4*i);
  g.deleteAttribute('normal');
  g.setAttribute('aNrm',new THREE.BufferAttribute(normals,4));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('aLight',new THREE.Float16BufferAttribute(new Uint16Array(light),4));
  g.setAttribute('aLdir',new THREE.BufferAttribute(new Int8Array(n*4),4,true));
  g.setAttribute('aMT',new THREE.Uint8BufferAttribute(mt,4));
  g.setAttribute('aLM',new THREE.BufferAttribute(new Float32Array(n*2).fill(-1),2));
  g.setAttribute('aRig',new THREE.BufferAttribute(new Float32Array(n),1));
  return g;
}

function noiseTexture() { // tileable 4-channel fbm value noise
  const N = 256, data = new Uint8Array(N * N * 4);
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < 5; o++) {
      const per = 4 << o, fx = x / N * per, fy = y / N * per, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), s = c * 17 + o * 3;
      const a = hash(ix % per, iy % per, s), b = hash((ix + 1) % per, iy % per, s), cc = hash(ix % per, (iy + 1) % per, s), d = hash((ix + 1) % per, (iy + 1) % per, s);
      v += amp * (a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy); tot += amp; amp *= 0.55;
    }
    data[(y * N + x) * 4 + c] = Math.max(0, Math.min(255, ((v / tot - 0.5) * 1.9 + 0.5) * 255));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export class Pipeline {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.setPixelRatio(1); r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.gl = r.getContext();
    this.q = { shadowTaps: 14, shadowSize: 4096, aoTaps: 10, volSteps: 40, reflScale: 0.5, refl: true, vol: true, ao: true, taa: true, msaa: 4 };
    this.opts = { ev: 0, lens: 0.7, sharp: 0.42, bounce: 1, flash: 0, hdr: 0 };
    this.time = 0; this.w = 2; this.h = 2; this.cw = 2; this.ch = 2; this.scale = 1; this.fade = 0; this.frame = 0; this.still = 0;
    this.scene = new THREE.Scene(); this.fsScene = new THREE.Scene(); this.fsCam = new THREE.Camera();
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.fsMesh = new THREE.Mesh(tri, null); this.fsMesh.frustumCulled = false; this.fsScene.add(this.fsMesh); this.tri = tri;
    this.reflCam = new THREE.PerspectiveCamera(); this.reflCam.matrixAutoUpdate = false; this.reflCam.matrixWorldAutoUpdate = false;
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; this.white = white;
    const u = (v) => ({ value: v });
    const v4s = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, -100, 0));
    // uniforms shared by every world material
    this.U = {
      uSunDir: u(new THREE.Vector3(...SUN_DIR)), uSunE: u(new THREE.Vector3(...SUN_E)), uTime: u(0), uJit: u(new THREE.Vector2()),
      uWingH: u([0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3(0, -50, 0))), uWingA: u([0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3(1, 0, 1))), uHover: u(new THREE.Vector4()), uGust: u(0), uFlyerW: u(new THREE.Vector3()), uBody: u(new THREE.Matrix4()), uBodyI: u(new THREE.Matrix4()), uBodyCast: u(1),
      uPadDepth: u(null), uPadMatrix: u(new THREE.Matrix4()), uShadow: u(null), uShadowD: u(null), uShadowM: u(new THREE.Matrix4()), uShadowP: u(new THREE.Vector4()), uShadowT: u(new THREE.Vector2()),
      uProbe: u(null), uProbePos: u(new THREE.Vector3(0, 6.5, 1)), uProbeMin: u(new THREE.Vector3(-30, -1.2, -9)), uProbeMax: u(new THREE.Vector3(30, 16, 9)), uProbeLum: u(0.1),
      uFlash: u(new THREE.Vector4(0, Math.cos(0.42), Math.cos(0.20), 0)), uFlashPos: u(new THREE.Vector3()), uFlashDir: u(new THREE.Vector3(0, 0, -1)),
      uNoise: u(noiseTexture()), uWaterRect: u(v4s(S.NWATER)), uWaterInfo: u(v4s(S.NWATER).map((v) => v.set(0, 0, 0, 0))), uWaterBox: u(v4s(S.NWATER)), uWake: u(v4s(S.NWAKE)),
      uTexA: u(null), uTexN: u(null), uRep: u(MATS.map((m) => m.rep)), uRelief: u(MATS.map((m, i) => m.relief ?? MAT_RELIEF[i] ?? 0)), uParallax: u(1.5), uMetal: u(MATS.map((m) => m.metal)), uJoint: u(MATS.map((m) => m.joint || 0)),
      uLM: u(white), uLMD: u(white),
      uAO: u(white), uReflOn: u(1), uRes: u(new THREE.Vector2(2, 2)), uBounce: u(1), uClipY: u(-100),
      uDecal: u(null), uCutout: u(white),
      uModelA: u(null), uModelN: u(null), uModelRect: u(Array.from({ length: S.NMODEL }, () => new THREE.Vector4(0, 0, 0.001, 0.001))),   // scanned-model atlas (see _modelTextures)
      uProbeVol: u(null), uVolMin: u(new THREE.Vector3()), uVolMax: u(new THREE.Vector3(1, 1, 1)),
      uDepth: u(null), uInvProj: u(new THREE.Matrix4()), uProj: u(new THREE.Matrix4()), uInvView: u(new THREE.Matrix4()), uCam: u(new THREE.Vector3()), uNearFar: u(new THREE.Vector2(0.08, 400)),
    };
    this.skyU = { uSunDir: this.U.uSunDir, uSunE: this.U.uSunE, uTime: this.U.uTime, uJit: this.U.uJit, uNoise: this.U.uNoise, uInvViewProj: u(new THREE.Matrix4()), uPano: u(null), uPanoP: u(new THREE.Vector4(0, 0.037, 1.0, 6.0)) };
    this.loadPano = (url) => new THREE.TextureLoader().load(url, (t) => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; this.skyU.uPano.value = t; this.skyU.uPanoP.value.x = 1; { const s = this.U.uSunDir.value; this.skyU.uPanoP.value.y = 0.60 - (Math.atan2(s.x, -s.z) / (2 * Math.PI) + 0.5); } if (this.skyMat) this.skyMat.uniformsNeedUpdate = true; });
    this.wakeI = 0; this.prevVP = new THREE.Matrix4(); this.sunUV = new THREE.Vector3();
  }

  _mat(vs, fs, defines = {}, extra = {}, uniforms = this.U) { return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, defines, ...extra }); }

  // a ring spreading across water from (x, z)
  addWake(x, z, strength = 1) { this.U.uWake.value[this.wakeI = (this.wakeI + 1) % S.NWAKE].set(x, z, this.time, strength); }

  // world: { groups, meta, probeData, tex: { lm, lmDir } }, tex: { albedoRough, normalHeight, decal (array), cutout }
  setWorld(world, tex) {
    const U = this.U, meta = world.meta; this.world = world; this.zones = meta.zones;
    U.uTexA.value = tex.albedoRough; U.uTexN.value = tex.normalHeight; U.uDecal.value = tex.decal; U.uCutout.value = tex.cutout;
    U.uLM.value = world.tex.lm; U.uLMD.value = world.tex.lmDir;
    this._modelTextures(world, tex.albedoRough?.image?.width || 1024);
    // probe volume; alpha carries how dusty the air is there (thick indoors, thin outside)
    const P = meta.probes;
    if (P) {
      const d = world.probeData, [nx, ny, nz] = P.dims, one = THREE.DataUtils.toHalfFloat;
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const p = [P.min[0] + (i + 0.5) / nx * (P.max[0] - P.min[0]), P.min[1] + (j + 0.5) / ny * (P.max[1] - P.min[1]), P.min[2] + (k + 0.5) / nz * (P.max[2] - P.min[2])];
        let f = 0.22; for (const z of meta.zones) { const b = z.bounds; if (z.built && p[0] > b[0] && p[1] > b[1] - 1 && p[2] > b[2] && p[0] < b[3] && p[1] < b[4] + 1 && p[2] < b[5]) f = Math.max(f, z.fog ?? 1); }
        d[(i + nx * (j + ny * k)) * 4 + 3] = one(f);
      }
      const t = new THREE.Data3DTexture(d, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = HF; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      U.uProbeVol.value = t; U.uVolMin.value.set(...P.min); U.uVolMax.value.set(...P.max);
    } else {
      const t = new THREE.Data3DTexture(new Uint8Array([20, 20, 22, 255]), 1, 1, 1); t.needsUpdate = true; U.uProbeVol.value = t;
    }
    // water bodies
    this.waters = (meta.waters || []).slice(0, S.NWATER);
    this.waters.forEach((w, i) => { U.uWaterRect.value[i].set(w.x0, w.z0, w.x1, w.z1); U.uWaterInfo.value[i].set(w.y, w.kind === 'sheet' ? 2 : 1, 0, 0);
      const zb = meta.zones?.[w.zone]?.bounds; if (zb) U.uWaterBox.value[i].set(zb[0], zb[2], zb[3], zb[5]); else U.uWaterBox.value[i].set(-1e4, -1e4, 1e4, 1e4); });
    this._buildMaterials();
    // one mesh per (group, zone): shared buffers, its own draw range, bounds and reflection probe
    this.meshes = []; this.zoneProbe = meta.zones.map(() => null);
    clearFloorRocks(world.groups.opaque);
    clearStairDrifts(world.groups.opaque);
    const cockpit=replaceCockpit(world.groups.opaque);
    const order = { opaque: 0, cutout: 1, decal: 10, decalB: 11, glass: 20 };
    for (const key of ['opaque', 'cutout', 'decal', 'decalB']) {
      const geo = world.groups[key === 'decalB' ? 'decal' : key]; if (!geo) continue; const pos = geo.attributes.position.array, idx = geo.index.array;
      for (const rg of geo.userData.ranges) {
        const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(geo.index); g.setDrawRange(rg.start, rg.count);
        const box = new THREE.Box3(), v = new THREE.Vector3();
        for (let i = rg.start; i < rg.start + rg.count; i += 3) { const o = idx[i] * 3; box.expandByPoint(v.set(pos[o], pos[o + 1], pos[o + 2])); }
        box.expandByScalar(0.5); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        const m = new THREE.Mesh(g, this.mats[key].main); m.renderOrder = order[key]; m.userData = { key, zone: rg.zone }; m.matrixAutoUpdate = false;
        m.onBeforeRender = (r, s, c, gg, mat) => { const zp = this.zoneProbe[rg.zone]; if (!zp || this._probing || !mat.uniforms.uProbe) return; U.uProbe.value = zp.tex; U.uProbePos.value.copy(zp.pos); U.uProbeMin.value.copy(zp.min); U.uProbeMax.value.copy(zp.max); U.uProbeLum.value = zp.lum; mat.uniformsNeedUpdate = true; };
        this.scene.add(m); this.meshes.push(m);
      }
    }
    cockpit.forEach((g,i)=>{
      const key=i===1?'glass':'opaque', m=new THREE.Mesh(g,this.mats[key].main);
      m.userData={key,zone:0,aircraft:true}; m.onBeforeRender=this.meshes[0].onBeforeRender;
      m.frustumCulled=false; m.renderOrder=order[key];
      this.scene.add(m); this.meshes.push(m);
    });
    const seal=sealRoofSteps();
    { const m=new THREE.Mesh(seal,this.mats.opaque.main);
      m.userData={key:'opaque',zone:0}; m.onBeforeRender=this.meshes[0].onBeforeRender;
      this.scene.add(m); this.meshes.push(m); }
    const beds=shoeBeds(world.groups.opaque);
    if(beds){
      const m=new THREE.Mesh(beds,this.mats.opaque.main);
      m.userData={key:'opaque',zone:0}; m.onBeforeRender=this.meshes[0].onBeforeRender;
      this.scene.add(m); this.meshes.push(m);
    }
    this.sky = new THREE.Mesh(this.tri, this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = 5; this.scene.add(this.sky);
    const ivp = new THREE.Matrix4();
    this.sky.onBeforeRender = (r, s, cam) => { ivp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); this.skyU.uInvViewProj.value.copy(ivp); this.skyMat.uniformsNeedUpdate = true; };
    { // dust motes
      const n = this.q.motes ?? 42000, pos = new Float32Array(n * 3); let sd = 12345; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < n * 3; i++) pos[i] = rnd();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = this._mat(S.moteVert, S.moteFrag, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor },
        { uCam: U.uCam, uTime: U.uTime, uRes: U.uRes, uSunDir: U.uSunDir, uSunE: U.uSunE, uShadow: U.uShadow, uShadowM: U.uShadowM, uShadowP: U.uShadowP, uRotor: (this.uRotor ||= { value: 0 }) });
      this.motes = new THREE.Points(g, mat); this.motes.frustumCulled = false; this.motes.renderOrder = 30; this.scene.add(this.motes);
    }
    { // rotor wash and the blur of the beating wings (off until the rotors are switched on)
      const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
      this.rotorOn = false; this.uRotor ||= { value: 0 };
      const n = this.q.plume ?? 10000, pos = new Float32Array(n * 3); let sd = 987; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < n * 3; i++) pos[i] = rnd();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const ca = Math.cos(-2.05), sa = Math.sin(-2.05), W = (p) => [p[0] * ca + p[2] * sa - 3.2, p[1], -p[0] * sa + p[2] * ca + 1.4];   // the flyer's own frame to the hall's (world/thopter.js)
      const mat = this._mat(S.plumeVert, S.plumeFrag, {}, { ...add, blendDst: THREE.OneMinusSrcAlphaFactor },
        { uCam: U.uCam, uTime: U.uTime, uRes: U.uRes, uSunDir: U.uSunDir, uSunE: U.uSunE, uShadow: U.uShadow, uShadowM: U.uShadowM, uShadowP: U.uShadowP, uRotor: this.uRotor, uBody: U.uBody, uWingH: U.uWingH, uWingA: U.uWingA, uFlyer: { value: new THREE.Vector3(...W([0, 0, -3.5])) } });
      this.plume = new THREE.Points(g, mat); this.plume.frustumCulled = false; this.plume.renderOrder = 31; this.scene.add(this.plume);
      // the wing ribbons: each wing's sweep over one exposure (position = across the blade root-to-tip, through the shutter, wing)
      const fp = [], fi = [];
      for (let wing = 0; wing < 8; wing++) { const base = fp.length / 3; for (let j = 0; j <= 24; j++) for (let k = 0; k < 2; k++) fp.push(k, j / 24, wing); for (let j = 0; j < 24; j++) { const q = base + 2 * j; fi.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fp), 3)); fg.setIndex(fi);
      this.fans = new THREE.Mesh(fg, this._mat(S.fanVert, S.fanFrag, {}, { ...add, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide }, { uWingH: U.uWingH, uWingA: U.uWingA, uHover: U.uHover, uSunE: U.uSunE, uBody: U.uBody })); this.fans.frustumCulled = false; this.fans.renderOrder = 22; this.scene.add(this.fans);
      this.spinT = 0; this.dust = 0;
      // the eight blades are built here, not baked, so that they can move (world/thopter.js): each vertex carries its wing's number
      makeLib().then((lib) => {
        const wings = [], bl = [], hull = new Builder(); thopter(hull, lib, { wings, blade: (i) => (bl[i] = new Builder()) });
        { // the body is baked with the hall (so it carries the hall's light) and picked out here so that it can fly: every vertex
          // of a machine material inside the flyer's own bounds is numbered 9 and follows uBody
          const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
          for (const gm of hull.finalize(4)) if (gm) for (let v = 0; v < gm.pos.length; v += 3) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], gm.pos[v + c]); hi[c] = Math.max(hi[c], gm.pos[v + c]); }
          const craft = new Set([MAT.HULL, MAT.MACH, MAT.BLACK, MAT.FABRIC, MAT.GLOW]);
          for (const key of ['opaque', 'glass']) { const geo = world.groups[key]; if (!geo) continue;
            const ps = geo.attributes.position.array, mt = geo.attributes.aMT.array, rig = new Float32Array(ps.length / 3);
            for (let v = 0; v < rig.length; v++) { const x = ps[3 * v], y = ps[3 * v + 1], z = ps[3 * v + 2];
              if (x > lo[0] - 0.06 && x < hi[0] + 0.06 && y > lo[1] - 0.06 && y < hi[1] + 0.06 && z > lo[2] - 0.06 && z < hi[2] + 0.06 && (key === 'glass' || craft.has(mt[4 * v]))) rig[v] = 9; }
            const at = new THREE.BufferAttribute(rig, 1); for (const m of this.meshes) if (m.userData.key === key && !m.geometry.attributes.aRig) { m.geometry.setAttribute('aRig', at); m.frustumCulled = false; } }
          const f = this.flight = { t: 0, was: false, pivot: new THREE.Vector3((lo[0] + hi[0]) / 2, 2.0, (lo[2] + hi[2]) / 2), fwd: new THREE.Vector3(sa, 0, ca), cols: [] };
          f.contact = new THREE.Vector3();
          f.shoes = [-1,1].flatMap(s => [[2.3*s,0,2.7],[2.1*s,0,-2.5]].map(v => new THREE.Vector3(...W(v))));
          for (const c of world.meta.colliders || []) if (c[0] > lo[0] - 1 && c[2] < hi[0] + 1 && c[1] > lo[2] - 1 && c[3] < hi[2] + 1 && c[4] >= -0.1 && c[5] < 5) f.cols.push([c, c[5]]);
        }
        const src = world.groups.opaque.attributes, sp = src.position.array, sl = src.aLight.array, hf = THREE.DataUtils.fromHalfFloat;
        wings.forEach((wg, i) => {
          const h = W(wg.hub); h[1] *= 0.88; const d0 = W([wg.dir[0] - 0, 0, wg.dir[2]]), o0 = W([0, 0, 0]), dx = d0[0] - o0[0], dz = d0[2] - o0[2], dl = Math.hypot(dx, dz);
          U.uWingH.value[i].set(h[0], h[1], h[2]); U.uWingA.value[i].set(dx / dl, dz / dl, wg.len);
          const mesh = bl[i].finalize(4)[0], n = mesh.pos.length / 3;
          // lit as the brightest baked point of the hull beside its hinge
          let best = -1, bestL = -1;
          for (let v = 0; v < sp.length; v += 3) { const dd = (sp[v] - h[0]) ** 2 + (sp[v + 1] - h[1]) ** 2 + (sp[v + 2] - h[2]) ** 2; if (dd > 1.0) continue; const k = v / 3 * 4, L = hf(sl[k]) + hf(sl[k + 1]) + hf(sl[k + 2]); if (L > bestL) { bestL = L; best = k; } }
          const nrm = new Int8Array(n * 4), mt = new Uint8Array(n * 4), light = new Uint16Array(n * 4), ldir = new Int8Array(n * 4);
          for (let v = 0; v < n; v++) { const j = 3 * v, k = 4 * v;
            for (let c = 0; c < 3; c++) nrm[k + c] = Math.round(127 * mesh.nrm[j + c]);
            mt[k] = mesh.mat[v]; mt[k + 1] = mesh.tint[j]; mt[k + 2] = mesh.tint[j + 1]; mt[k + 3] = mesh.tint[j + 2];
            if (best >= 0) { light.set(sl.subarray(best, best + 4), k); ldir.set(src.aLdir.array.subarray(best, best + 4), k); } }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mesh.pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(mesh.uv), 2));
          g.setAttribute('aNrm', new THREE.BufferAttribute(nrm, 4, true)); g.setAttribute('aMT', new THREE.BufferAttribute(mt, 4, false));
          g.setAttribute('aLight', new THREE.Float16BufferAttribute(light, 4)); g.setAttribute('aLdir', new THREE.BufferAttribute(ldir, 4, true));
          g.setAttribute('aLM', new THREE.BufferAttribute(new Float32Array(n * 2).fill(-1), 2)); g.setAttribute('aRig', new THREE.BufferAttribute(new Float32Array(n).fill(i + 1), 1));
          g.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.idx), 1));
          const m = new THREE.Mesh(g, this.mats.opaque.main); m.frustumCulled = false; m.renderOrder = 0; m.userData = { key: 'opaque', zone: 0, aircraft: true }; m.matrixAutoUpdate = false;
          m.onBeforeRender = this.meshes[0].onBeforeRender; this.scene.add(m); this.meshes.push(m);
        });
      });
    }
    this._shadow();
    this._probes();
  }

  // scanned-model textures → two RGBA8 array textures of atlas pages, 2x the material layer size (2048 px at the
  // default quality, 1024 on phones). A: albedo (sRGB) + roughness, or + alpha for leaf slots. N: normal xy, metal, AO.
  // Slot rects come from the build (meta.models, world/models.js packSlots) in page units: (page + x0, y0, size, ±size).
  _modelTextures(world, texSize) {
    const M = world.meta.models, imgs = world.modelImages, U = this.U;
    for (const k of ['uModelA', 'uModelN']) { U[k].value?.dispose?.(); U[k].value = null; }
    this.modelTexBytes = 0;
    if (!M || !imgs) return;
    const want = +(new URLSearchParams(location.search).get('mtex') || 0) || texSize * 2;   // ?mtex=1024 halves model texture memory
    const px = Math.min(want, this.r.capabilities.maxTextureSize || 4096), n = M.pages, per = px * px * 4;
    const A = new Uint8Array(per * n), N = new Uint8Array(per * n);
    const cv = new OffscreenCanvas(px, px), cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingQuality = 'high';
    M.slots.forEach((s, i) => {
      const [page, x0, y0, sz] = s.rect, X = Math.round(x0 * px), Y = Math.round(y0 * px), W = Math.max(1, Math.round(sz * px)), im = imgs[i] || {};
      U.uModelRect.value[i].set(page + x0, y0, sz, s.repeat ? -sz : sz);
      const base = page * per, put = (img, fn) => {
        if (!img) return false; cx.clearRect(X, Y, W, W); cx.drawImage(img, X, Y, W, W); const d = cx.getImageData(X, Y, W, W).data;
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) fn(base + ((Y + y) * px + X + x) * 4, (y * W + x) * 4, d);
        return true;
      };
      // defaults first (rough 0.8 / opaque, flat normal, not metal, no occlusion), then whatever maps the slot has
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const o = base + ((Y + y) * px + X + x) * 4; A[o] = A[o + 1] = A[o + 2] = 128; A[o + 3] = s.alpha ? 255 : 204; N[o] = N[o + 1] = 128; N[o + 2] = 0; N[o + 3] = 255; }
      put(im.d, (o, j, d) => { A[o] = d[j]; A[o + 1] = d[j + 1]; A[o + 2] = d[j + 2]; });
      put(im.n, (o, j, d) => { N[o] = d[j]; N[o + 1] = d[j + 1]; });
      put(im.arm, (o, j, d) => { N[o + 3] = d[j]; N[o + 2] = d[j + 2]; if (!s.alpha) A[o + 3] = d[j + 1]; });
      if (s.alpha) put(im.a, (o, j, d) => { A[o + 3] = d[j]; });
      for (const k in im) im[k]?.close?.();
    });
    const mk = (data, srgb) => {
      const t = new THREE.DataArrayTexture(data, px, px, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
      t.onUpdate = () => { t.image.data = null; };   // the GPU keeps the only copy
      return t;
    };
    U.uModelA.value = mk(A, true); U.uModelN.value = mk(N, false);
    world.modelImages = null;
    this.modelTexBytes = Math.round(per * n * 2 * 4 / 3);
    console.info(`model textures: ${M.slots.length} slots on ${n} page(s) of ${px}px, ${(this.modelTexBytes / 1048576).toFixed(0)} MB on the GPU`);
  }

  _buildMaterials() {
    const q = this.q, sh = { SHADOW_TAPS: q.shadowTaps };
    const old = this.mats; if (old) for (const k in old) for (const p in old[k]) old[k][p].dispose();
    const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
    const mul = { ...blend, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    // The coating contributes reflected radiance; the framebuffer supplies
    // the transmitted cabin. Draw only the outward face of each pane.
    const glass = { ...blend, polygonOffset: false, depthWrite: true, side: THREE.FrontSide };
    this.mats = {
      opaque: {
        main: this._mat(S.worldVert, S.worldFrag, { PASS_MAIN: 1, ...sh }, { depthFunc: THREE.LessEqualDepth, depthWrite: false }),
        zmain: this._mat(S.worldVert, S.worldFrag, { PASS_MAIN: 1, DEPTH_ONLY: 1, ...sh }, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }),   // laid a hair behind, so the shaded draw passes on drivers whose two programs do not land on bit-identical depth
        refl: this._mat(S.worldVert, S.worldFrag, { PASS_REFL: 1 }, { side: THREE.BackSide }),
        probe: this._mat(S.worldVert, S.worldFrag, { PASS_PROBE: 1, SHADOW_TAPS: 8 }),
        pre: this._mat(S.preVert, S.preFrag, {}, {}),
        shadow: this._mat(S.preVert, S.preFrag, { SHADOW: 1 }, { side: THREE.DoubleSide, colorWrite: false }),
      },
      cutout: {
        main: this._mat(S.worldVert, S.cutoutFrag, { PASS_MAIN: 1, CUTOUT: 1, ...sh }, { side: THREE.DoubleSide }),
        refl: this._mat(S.worldVert, S.cutoutFrag, { PASS_REFL: 1, CUTOUT: 1 }, { side: THREE.DoubleSide }),
        probe: this._mat(S.worldVert, S.cutoutFrag, { PASS_PROBE: 1, CUTOUT: 1 }, { side: THREE.DoubleSide }),
        pre: this._mat(S.preVert, S.preFrag, { CUTOUT: 1 }, { side: THREE.DoubleSide }),
        shadow: this._mat(S.preVert, S.preFrag, { CUTOUT: 1, SHADOW: 1 }, { side: THREE.DoubleSide, colorWrite: false }),
      },
      decal: {   // paint, stains, carving: multiply the frame
        main: this._mat(S.worldVert, S.decalFrag, { PASS_MAIN: 1, DECAL: 1, DECAL_MUL: 1 }, mul),
        refl: this._mat(S.worldVert, S.decalFrag, { PASS_REFL: 1, DECAL: 1, DECAL_MUL: 1 }, { ...mul, side: THREE.BackSide }),
        probe: this._mat(S.worldVert, S.decalFrag, { PASS_PROBE: 1, DECAL: 1, DECAL_MUL: 1 }, mul),
      },
      decalB: {  // bronze inlay
        main: this._mat(S.worldVert, S.decalFrag, { PASS_MAIN: 1, DECAL: 1, ...sh }, blend),
        refl: this._mat(S.worldVert, S.decalFrag, { PASS_REFL: 1, DECAL: 1 }, { ...blend, side: THREE.BackSide }),
        probe: this._mat(S.worldVert, S.decalFrag, { PASS_PROBE: 1, DECAL: 1 }, blend),
      },
      glass: {
        main: this._mat(S.worldVert, S.glassFrag, { PASS_MAIN: 1 }, glass),
        pre: this._mat(S.preVert, S.preFrag, {}, { side: THREE.FrontSide }),
        refl: this._mat(S.worldVert, S.glassFrag, { PASS_REFL: 1 }, glass),
      },
    };
    if (!this.skyMat) this.skyMat = this._mat(S.skyVert, S.skyFrag, {}, { depthWrite: false, depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide }, this.skyU);
    const U = this.U, u = (v) => ({ value: v }), fs = (frag, uni, def = {}, extra = {}) => this._mat(S.fsVert, frag, def, { depthTest: false, depthWrite: false, ...extra }, uni);
    const recon = { uDepth: U.uDepth, uInvProj: U.uInvProj, uInvView: U.uInvView, uSunDir: U.uSunDir, uSunE: U.uSunE, uTime: U.uTime, uJit: U.uJit };
    const light = { uShadow: U.uShadow, uShadowD: U.uShadowD, uShadowM: U.uShadowM, uShadowP: U.uShadowP, uShadowT: U.uShadowT, uProbe: U.uProbe, uProbePos: U.uProbePos, uProbeMin: U.uProbeMin, uProbeMax: U.uProbeMax, uProbeLum: U.uProbeLum, uFlash: U.uFlash, uFlashPos: U.uFlashPos, uFlashDir: U.uFlashDir, uNoise: U.uNoise, uWaterRect: U.uWaterRect, uWaterInfo: U.uWaterInfo, uWaterBox: U.uWaterBox, uWake: U.uWake };
    const fx = this.fx || {}; for (const k in fx) fx[k].dispose();
    const meterBlend = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    const key = u(0.25), adapt = u(0.56);
    this.fx = {
      ssao: fs(S.ssaoFrag, { ...recon, uNormal: u(null), uProj: u(new THREE.Matrix4()), uRes: u(new THREE.Vector2()), uRadius: u(0.75) }, { AO_TAPS: q.aoTaps }),
      aoBlur: fs(S.aoBlurFrag, { uTex: u(null), uDir: u(new THREE.Vector2()) }),
      vol: fs(S.volFrag, { ...recon, uCam: U.uCam, uShadow: U.uShadow, uShadowM: U.uShadowM, uShadowP: U.uShadowP, uProbeVol: U.uProbeVol, uVolMin: U.uVolMin, uVolMax: U.uVolMax, uNoise: U.uNoise, uFlash: U.uFlash, uFlashPos: U.uFlashPos, uFlashDir: U.uFlashDir, uDensity: (this.uDens = u(0.0044)) }, { VOL_STEPS: q.volSteps }),
      volBlur: fs(S.volBlurFrag, { uTex: u(null), uDepth: U.uDepth, uDir: u(new THREE.Vector2()), uNearFar: U.uNearFar }),
      comp: fs(S.compositeFrag, { ...recon, ...light, uScene: u(null), uVol: u(null), uReflWater: u(null), uCam: U.uCam, uRes: U.uRes, uReflOn: U.uReflOn, uVolOn: u(1), uBounce: U.uBounce, uReflIdx: u(-1), uProbeVol: U.uProbeVol, uVolMin: U.uVolMin, uVolMax: U.uVolMax, uNearFar: U.uNearFar }),
      taa: fs(S.taaFrag, { uCur: u(null), uHist: u(null), uDepth: U.uDepth, uReproj: u(new THREE.Matrix4()), uTexel: u(new THREE.Vector2()), uBlend: u(0.9) }),
      down: fs(S.bloomDownFrag, { uTex: u(null), uTexel: u(new THREE.Vector2()), uFirst: u(0), uEx: u(0.19), uAdapt: adapt, uExpo: u(null) }),
      up: fs(S.bloomUpFrag, { uTex: u(null), uPrev: u(null), uTexel: u(new THREE.Vector2()), uMix: u(0.5) }),
      meter: fs(S.meterFrag, { uTex: u(null), uDepth: U.uDepth, uSunUV: u(this.sunUV), uAspect: u(1), uRate: u(1), uMode: u(0) }, {}, meterBlend),
      focus: fs(S.focusFrag, { uDepth: U.uDepth, uInvProj: U.uInvProj, uAspect: u(1), uRate: u(1) }, {}, meterBlend),
      dof: fs(S.dofFrag, { uTex: u(null), uTexel: u(new THREE.Vector2()), uDepth: U.uDepth, uInvProj: U.uInvProj, uFocus: u(null), uLensP: u(new THREE.Vector4()) }),
      dofMix: fs(S.dofMixFrag, { uTex: u(null), uBlur: u(null), uDepth: U.uDepth, uInvProj: U.uInvProj, uFocus: u(null), uLensP: u(new THREE.Vector4()) }),
      final: fs(S.finalFrag, { uBlur: u(new THREE.Vector2()), uHDR: u(null), uBloom: u(null), uExpo: u(null), uFlare: u(null), uNoise: U.uNoise, uRes: u(new THREE.Vector2()), uSunUV: u(this.sunUV), uEV: u(0), uLens: u(1), uSharp: u(0.5), uTime: U.uTime, uHalo: u(0.68), uFade: u(1), uKey: key, uAdapt: adapt, uHDRout: u(0), uShadowLift: u(0), uFlareAmt: u(0.46) }),
    };
  }

  setQuality(q) {
    const before = this.q.shadowSize; Object.assign(this.q, q);
    if (this.world) {
      const key = [this.q.shadowTaps, this.q.aoTaps, this.q.volSteps].join();
      if (key !== this._qk) { this._qk = key; this._buildMaterials(); }
      if (before !== this.q.shadowSize) this._shadow();
    }
    this._alloc();
  }

  _pass(name) {
    for (const m of this.meshes) { const mat = this.mats[m.userData.key][name]; m.visible = !!mat && !(name === 'probe' && m.userData.aircraft); if (mat) m.material = mat; }
    this.sky.visible = name === 'main' || name === 'refl' || name === 'probe';
    if (this.motes) this.motes.visible = name === 'main' && this.q.motes !== 0;
    if (this.plume) { this.plume.visible = name === 'main' && this.uRotor.value > 0.003; this.fans.visible = name === 'main' && this.U.uHover.value.w > 0.05; }
  }
  _fs(mat, target) { this.fsMesh.material = mat; this.r.setRenderTarget(target); this.r.render(this.fsScene, this.fsCam); }

  _shadowDraw() {   // also run again each frame while the flyer is moving inside the hall
    const r = this.r; for (const m of this.meshes || []) m.visible = true;
    this._pass('shadow');
    for (const t of [this.shadowRT, this.shadowDRT]) { r.setRenderTarget(t); r.clear(true, true, false); r.render(this.scene, this.shadowCam); }
    if (this.U.uHover.value.z < 1 && this.U.uBodyCast.value) {
      r.setRenderTarget(this.padRT); r.clear(true,true,false); r.render(this.scene,this.padCam);
    }
    r.setRenderTarget(null);
  }
  setLight(name) {
    // Elevation, azimuth, direct irradiance, relative sky fill and aerosol density.
    const presets = {
      // Aim along the fuselage so both wing banks cast beside their mounts.
      // Scale direct light by sin(68°) / sin(84°) to preserve floor exposure.
      amber: [84, 208, [10.91, 7.97, 5.06], 0.665, 1.16],
      noon: [74, 184, [11.4, 10.6, 9.65], 1.0, 0.73],
      dusk: [46, 191, [7.5, 3.35, 1.64], 0.47, 1.58],
    };
    const [el,az,rgb,fill,density] = presets[name] || presets.amber;
    const e = el*Math.PI/180, a = az*Math.PI/180;
    this.U.uSunDir.value.set(Math.cos(e)*Math.cos(a), Math.sin(e), Math.cos(e)*Math.sin(a));
    this.U.uSunE.value.fromArray(rgb).multiplyScalar(1.35);   // a harder, brighter sun
    this.opts.bounce = fill * 1.15;
    this.opts.shadowLift = name === 'amber' ? .46 : .3;   // shade opened up so it reads as lit by the sky, not black
    this.air = density;
    if (this.world) {
      this._shadow(); this._probes();
      this.histValid = this._meterInit = false;
    }
  }
  _shadow() {
    for (const m of this.meshes || []) m.visible = true;
    const r = this.r, U = this.U, sun = U.uSunDir.value;
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    // fit to the built zones (plus room for what stands outside them and still throws a shadow in)
    const zb = this.zones.filter((z) => z.built).map((z) => z.bounds);
    const lo = [0, 1, 2].map((a) => Math.min(...zb.map((b) => b[a]))), hi = [0, 1, 2].map((a) => Math.max(...zb.map((b) => b[a + 3])));
    const c = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); cam.position.copy(c).addScaledVector(sun, 200); cam.lookAt(c); cam.updateMatrixWorld();
    const box = [[lo[0] - 3, hi[0] + 3], [lo[1] - 0.2, hi[1] + 2.5], [lo[2] - 6, hi[2] + 1.5]]; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; const v = new THREE.Vector3();
    for (let i = 0; i < 8; i++) { v.set(box[0][i & 1], box[1][(i >> 1) & 1], box[2][(i >> 2) & 1]).applyMatrix4(cam.matrixWorldInverse); mn = [Math.min(mn[0], v.x), Math.min(mn[1], v.y), Math.min(mn[2], v.z)]; mx = [Math.max(mx[0], v.x), Math.max(mx[1], v.y), Math.max(mx[2], v.z)]; }
    cam.left = mn[0]; cam.right = mx[0]; cam.bottom = mn[1]; cam.top = mx[1]; cam.near = -mx[2] - 40; cam.far = -mn[2] + 2; cam.updateProjectionMatrix();
    const SZ = Math.min(this.q.shadowSize, r.capabilities.maxTextureSize), big = SZ > 4096;
    const mkRT = (s, cmp) => { const d = new THREE.DepthTexture(s, s, big ? THREE.UnsignedShortType : THREE.UnsignedIntType); if (cmp) { d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; } else d.minFilter = d.magFilter = THREE.NearestFilter; return new THREE.WebGLRenderTarget(s, s, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); };
    this.shadowRT?.dispose(); this.shadowDRT?.dispose();
    this.shadowRT = mkRT(SZ, true); this.shadowDRT = mkRT(Math.min(2048, SZ / 2), false);
    // Keep the tight projection fixed to the pad to avoid texel crawl.
    // Reuse the hall depth range and update only while the gear is down.
    const pad = this.padCam = cam.clone();
    const centre = new THREE.Vector3(-3.2,0,1.4).applyMatrix4(cam.matrixWorldInverse);
    pad.left=centre.x-9; pad.right=centre.x+9;
    pad.bottom=centre.y-9; pad.top=centre.y+9;
    pad.updateProjectionMatrix();
    this.padRT?.dispose();
    this.padRT=mkRT(SZ>=4096?2048:1024,true);
    U.uPadDepth.value=this.padRT.depthTexture;
    U.uPadMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
      .multiply(pad.projectionMatrix).multiply(cam.matrixWorldInverse);
    this.shadowCam = cam; this._shadowDraw();
    U.uShadow.value = this.shadowRT.depthTexture; U.uShadowD.value = this.shadowDRT.depthTexture;
    U.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    U.uShadowP.value.set(mx[0] - mn[0], mx[1] - mn[1], cam.far - cam.near, 0.0085); U.uShadowT.value.set(1 / SZ, 1 / SZ);
    this.shadowInfo = { size: SZ, texel: [(mx[0] - mn[0]) / SZ, (mx[1] - mn[1]) / SZ] };
  }

  // one prefiltered cube of the lit scene per zone, for glossy reflections
  _probes() {
    for (const m of this.meshes || []) m.visible = true;
    const r = this.r, U = this.U, P = this.world.meta.probes, d = this.world.probeData, hf = THREE.DataUtils.fromHalfFloat;
    U.uProbe.value = null; this._probing = true; this._pass('probe');
    this.zones.forEach((z, zi) => {
      if (!z.built) return;
      const pos = new THREE.Vector3(...z.probe), b = z.bounds; let lum = 0.1;
      if (P) { const ix = (c, i) => Math.max(0, Math.min(P.dims[i] - 1, Math.floor((c - P.min[i]) / (P.max[i] - P.min[i]) * P.dims[i]))); const o = (ix(pos.x, 0) + P.dims[0] * (ix(pos.y, 1) + P.dims[1] * ix(pos.z, 2))) * 4; lum = Math.max(0.01, 0.2126 * hf(d[o]) + 0.7152 * hf(d[o + 1]) + 0.0722 * hf(d[o + 2])); }
      const crt = new THREE.WebGLCubeRenderTarget(192, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      const cc = new THREE.CubeCamera(0.1, 400, crt); cc.position.copy(pos); cc.update(r, this.scene);
      this.zoneProbe[zi]?.target?.dispose();
      this.zoneProbe[zi] = { target: crt, tex: crt.texture, pos, min: new THREE.Vector3(b[0], b[1], b[2]), max: new THREE.Vector3(b[3], b[4], b[5]), lum };
    });
    r.setRenderTarget(null); this._probing = false;
    const first = this.zoneProbe.find(Boolean); if (first) U.uProbe.value = first.tex;
  }

  resize(cw, ch, scale) { this.cw = cw; this.ch = ch; this.scale = scale; if (this.r.domElement.width !== cw || this.r.domElement.height !== ch) this.r.setSize(cw, ch, false); this._alloc(); }
  _alloc() {
    const w = Math.max(2, Math.round(this.cw * this.scale)), h = Math.max(2, Math.round(this.ch * this.scale));
    const rs = this.q.reflScale, key = [w, h, rs, this.q.msaa].join();
    if (key === this._ak) return; this._ak = key; this.w = w; this.h = h;
    // Preserve adapted brightness and flare across render-scale changes.
    const T = this.T || {}; for (const k in T) { if (k === 'expo' || k === 'sun' || k === 'focus') continue; if (Array.isArray(T[k])) T[k].forEach((t) => t.dispose()); else T[k].dispose(); }
    const hw = w >> 1, hh = h >> 1, samples = Math.min(this.q.msaa, this.r.capabilities.maxSamples);
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.T = {
      pre: new THREE.WebGLRenderTarget(w, h, { depthTexture: depth, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
      aoA: rt(hw, hh), aoB: rt(hw, hh),
      main: rt(w, h, { depthBuffer: true, samples }),
      volA: rt(hw, hh), volB: rt(hw, hh),
      comp: rt(w, h), hist: [rt(w, h), rt(w, h)],
      down: [], up: [],
      expo: T.expo || rt(1, 1), sun: T.sun || rt(1, 1), focus: T.focus || rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
      dofH: rt(hw, hh), dofOut: rt(w, h),
    };
    if (!T.expo) this._meterInit = false;
    this.histValid = false;
    let bw = hw, bh = hh;
    for (let i = 0; i < 6; i++) { this.T.down.push(rt(bw, bh)); if (i < 5) this.T.up.push(rt(bw, bh)); bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); }
    this.U.uRes.value.set(w, h);
  }

  // camera: THREE.PerspectiveCamera (matrices up to date)
  // one hall, always in view: nothing to cull
  _cull() {}
  render(camera, dt) {
    const r = this.r, U = this.U, T = this.T, fx = this.fx, q = this.q, o = this.opts;
    this.time += dt; this.frame++; U.uTime.value = this.time;
    { // the wings come up to speed over a few seconds; the dust follows them, quicker to rise than to settle
      this.spinT = Math.min(1, Math.max(0, this.spinT + (this.rotorOn ? dt / 6 : -dt / 8)));
      const spin = this.spinT * this.spinT * (3 - 2 * this.spinT), hv = U.uHover.value, step = Math.min(0.07, dt), target = spin * spin;
      hv.x = (hv.x + step * (2 + spin * 104)) % (Math.PI * 2); hv.y = spin * 0.096; hv.w = spin * 1.64;
      this.dust += (target - this.dust) * (1 - Math.exp(-dt / (target > this.dust ? 1.7 : 3.8)));
      this.uRotor.value = Math.sqrt(this.dust); this.U.uGust.value = Math.min(1, this.spinT * this.spinT * 1.2) * 0.5 + 0.5 * this.dust; this.U.uFlyerW.value.copy(this.plume.material.uniforms.uFlyer.value); this.uDens.value = 0.0044 * (this.air ?? 1) * (this.opts.haze ?? 1) * (1 + 0.24 * this.dust);
      // ---- take-off: ten seconds after the rotors start the flyer lifts, nose dipping as it comes unstuck, levels, climbs
      // out through the opening, then drops its nose again and leaves
      const f = this.flight;
      if (f) {
        f.t = this.rotorOn ? f.t + dt : 0; if (this.flyAt != null) f.t = this.flyAt;
        const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
        // out and back: climb (TC), fly out and round in a wide turn and return (UT), hold a moment, then let down the way it rose (TD)
        const tau = Math.max(0, f.t - 10), TC = 17, HC = H.Y_TOP + 44, UT = 27, TD = 20, gone = false;
        const u = Math.min(1, Math.max(0, (tau - TC - 0.8) / UT)), t2 = 11 * Math.sin(Math.PI * u), t4 = Math.max(0, tau - TC - 0.8 - UT - 1.2), back = u > 0.5;
        const kc = t4 > 0 ? Math.max(0, 1 - t4 / TD) : Math.min(1, tau / TC), climb = HC * kc * kc * kc * (kc * (kc * 6 - 15) + 10);
        const run = 258 * (t2/11)**2, air = ss(0, 3, tau) * (t4 > 0 ? ss(TD, TD - 3, t4) : 1);
        const alt = climb + run * 0.10 + 0.16 * Math.sin(f.t * 0.9) * air;
        let dip = 0.16 * ss(0, 2.2, tau) * (1 - ss(3.6, 8.5, tau));                                                    // nose down as it comes unstuck
        dip += back ? 0.10 * ss(5, 8, t2) - 0.22 * ss(5, 2.2, t2) * ss(0, 1.2, t2) : 0.30 * ss(0, 2.6, t2) * (1 - ss(0.30, 0.5, u));   // away nose-down; home with a flare
        dip -= 0.06 * ss(TD - 7, TD - 3, t4) * (1 - ss(TD - 1.6, TD - 0.1, t4));                                         // a little nose-up to settle
        // A teardrop turn stays over the sand mesh. Yaw follows its tangent.
        const sn = Math.sin(Math.PI*u), cs = Math.cos(Math.PI*u);
        const lateral = -106 * cs * sn**4;
        const heading = Math.atan2(106*sn**2*(sn**2-4*cs**2),516*cs);
        const turn = ss(0.29,0.71,u);
        const yaw = t4 > 0 ? Math.PI * (1 - ss(0.5,10,t4)) : heading;                         // round at the far end, and round again over the pad
        const along = (t4 > 0 ? 5.0 * (1 - ss(0, TD * 0.8, t4)) : 5.0 * ss(0.5, 9, tau)) + run;
        const Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw + 0.012 * Math.sin(f.t * 0.7) * air)
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(f.fwd.z, 0, -f.fwd.x), dip))
          .multiply(new THREE.Quaternion().setFromAxisAngle(f.fwd, 0.022 * Math.sin(f.t * 1.3) * air + 0.5 * Math.sin(Math.PI * turn)));
        const pos = f.pivot.clone().addScaledVector(f.fwd, along); pos.x += lateral*f.fwd.z; pos.z -= lateral*f.fwd.x;
        pos.y += Math.max(0,alt);
        // Keep both forward and aft shoes above the pad while pitching on liftoff.
        if (alt < 2) {
          for (const shoe of f.shoes) {
            const dy = f.contact.copy(shoe).sub(f.pivot).applyQuaternion(Q).y;
            pos.y = Math.max(pos.y,-dy);
          }
        }
        hv.z = ss(1.5,8.5,alt);
        this.trackCamera?.(pos);
        this.follow?.(pos);
        const M = U.uBody.value.compose(pos, Q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-f.pivot.x, -f.pivot.y, -f.pivot.z));
        U.uBodyI.value.copy(M).invert();
        if (t4 >= TD && this.flyAt == null) { this.rotorOn = false; f.t = 0; this.onRotor?.(false); }   // down: engines off, and the wings run down to a stop
        const cast = !gone && alt < H.Y_TOP + 30 ? 1 : 0, moving = tau > 0 && cast;
        if (moving || f.was || cast !== U.uBodyCast.value) { U.uBodyCast.value = cast; this._shadowDraw(); }
        f.was = moving;
        for (const [c, top] of f.cols) c[5] = tau > 1 ? -1 : top;   // nothing left to walk into once it has gone up
        const ground = Math.exp(-Math.max(0,alt) / 17) * (1 - ss(21,40,along));                 // the wash loses its grip on the floor as the machine climbs
        this.uRotor.value *= Math.sqrt(ground); this.U.uGust.value *= ground; this.U.uFlyerW.value.applyMatrix4(M);
        if (gone) hv.w = 0;
      }
    }
    U.uBounce.value = o.bounce; U.uReflOn.value = q.refl ? 1 : 0;
    U.uFlash.value.x += ((o.flash ? 85 : 0) - U.uFlash.value.x) * Math.min(1, dt * 14);
    if (U.uFlash.value.x < 0.05) U.uFlash.value.x = 0;
    camera.updateMatrixWorld(); this._cull(camera);
    // sub-pixel jitter: every frame samples the scene a little differently and the accumulation pass averages them
    const proj0 = this._p0 || (this._p0 = new THREE.Matrix4()), vp = this._vp || (this._vp = new THREE.Matrix4());
    proj0.copy(camera.projectionMatrix); vp.multiplyMatrices(proj0, camera.matrixWorldInverse);
    const moved = !this.histValid || !vp.equals(this.prevVP); this.still = moved ? 0 : this.still + 1;
    if (q.taa) {
      const n = (this.frame % 16) + 1, jx = halton(n, 2) - 0.5, jy = halton(n, 3) - 0.5;
      camera.projectionMatrix.elements[8] += jx * 2 / this.w; camera.projectionMatrix.elements[9] += jy * 2 / this.h; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      U.uJit.value.set((this.frame % 64) * 5.588238, (this.frame % 64) * 3.141593);
    } else U.uJit.value.set(0, 0);
    U.uInvProj.value.copy(camera.projectionMatrixInverse); U.uProj.value.copy(camera.projectionMatrix); U.uInvView.value.copy(camera.matrixWorld); U.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    U.uNearFar.value.set(camera.near, camera.far);
    const e = camera.matrixWorld.elements;
    U.uFlashDir.value.set(-e[8], -e[9], -e[10]).normalize();
    U.uFlashPos.value.copy(U.uCam.value).addScaledVector(new THREE.Vector3(e[0], e[1], e[2]), 0.16).addScaledVector(new THREE.Vector3(e[4], e[5], e[6]), -0.22);
    // where the sun sits on screen (for the flare)
    { const s = new THREE.Vector4(U.uCam.value.x + U.uSunDir.value.x * 1e4, U.uCam.value.y + U.uSunDir.value.y * 1e4, U.uCam.value.z + U.uSunDir.value.z * 1e4, 1).applyMatrix4(vp); this.sunUV.set(s.x / s.w * 0.5 + 0.5, s.y / s.w * 0.5 + 0.5, s.w > 0 ? 1 : 0); }

    // 1. depth + normals
    this._pass('pre'); r.setRenderTarget(T.pre); r.setClearColor(0x8080ff, 1); r.clear(true, true, false); r.render(this.scene, camera);
    U.uDepth.value = T.pre.depthTexture;
    // 2. ambient occlusion
    if (q.ao) {
      fx.ssao.uniforms.uNormal.value = T.pre.texture; fx.ssao.uniforms.uProj.value.copy(camera.projectionMatrix); fx.ssao.uniforms.uRes.value.set(T.aoA.width, T.aoA.height);
      this._fs(fx.ssao, T.aoA);
      fx.aoBlur.uniforms.uTex.value = T.aoA.texture; fx.aoBlur.uniforms.uDir.value.set(1 / T.aoA.width, 0); this._fs(fx.aoBlur, T.aoB);
      fx.aoBlur.uniforms.uTex.value = T.aoB.texture; fx.aoBlur.uniforms.uDir.value.set(0, 1 / T.aoA.height); this._fs(fx.aoBlur, T.aoA);
      U.uAO.value = T.aoA.texture;
    } else U.uAO.value = this.white;
    // The honed floor uses the captured environment. Only a pool needs
    // another scene render. Allocate its buffer lazily for worlds with water.
    let pool = -1;
    if (q.refl && this.waters.length) {
      let best = 60;
      this.waters.forEach((w, i) => {
        if (w.kind === 'sheet' || U.uCam.value.y <= w.y) return;
        const dx = Math.max(w.x0-U.uCam.value.x,0,U.uCam.value.x-w.x1);
        const dz = Math.max(w.z0-U.uCam.value.z,0,U.uCam.value.z-w.z1);
        const d = Math.hypot(dx,dz);
        if (d < best) { best = d; pool = i; }
      });
    }
    if (pool >= 0) {
      T.reflW ??= rt(this.w*q.reflScale,this.h*q.reflScale,{depthBuffer:true});
      this._pass('refl'); r.setClearColor(0x000000,1);
      const rc = this.reflCam, y = this.waters[pool].y;
      rc.projectionMatrix.copy(camera.projectionMatrix);
      rc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      rc.matrixWorld.set(1,0,0,0,0,-1,0,2*y,0,0,1,0,0,0,0,1).multiply(camera.matrixWorld);
      rc.matrixWorldInverse.copy(rc.matrixWorld).invert();
      U.uClipY.value = y+.004; r.setRenderTarget(T.reflW);
      r.clear(true,true,false); r.render(this.scene,rc);
    }
    fx.comp.uniforms.uReflWater.value = pool >= 0 ? T.reflW.texture : this.white;
    fx.comp.uniforms.uReflIdx.value = pool;
    // 4. forward HDR
    // Depth first with the same vertex shader, then the shading with an equal-depth test: the expensive surface
    // shader runs once per visible pixel instead of once per overlapping surface.
    r.setRenderTarget(T.main); r.setClearColor(0x000000, 1); r.clear(true, true, false);
    this._pass('zmain'); this.sky.visible = false; r.render(this.scene, camera);
    this._pass('main'); r.render(this.scene, camera);
    // 5. light shafts
    if (q.vol) {
      this._fs(fx.vol, T.volA);
      fx.volBlur.uniforms.uTex.value = T.volA.texture; fx.volBlur.uniforms.uDir.value.set(1.3 / T.volA.width, 0); this._fs(fx.volBlur, T.volB);
      fx.volBlur.uniforms.uTex.value = T.volB.texture; fx.volBlur.uniforms.uDir.value.set(0, 1.3 / T.volA.height); this._fs(fx.volBlur, T.volA);
    }
    // 6. pools + fog composite
    const cu = fx.comp.uniforms; cu.uScene.value = T.main.texture; cu.uVol.value = T.volA.texture; cu.uVolOn.value = q.vol ? 1 : 0;
    this._fs(fx.comp, T.comp);
    // 7. temporal accumulation (static world: history is found again through depth alone)
    let hdr = T.comp;
    if (q.taa) {
      const cur = T.hist[this.frame & 1], old = T.hist[(this.frame + 1) & 1], tu = fx.taa.uniforms;
      tu.uCur.value = T.comp.texture; tu.uHist.value = old.texture; tu.uTexel.value.set(1 / this.w, 1 / this.h);
      tu.uReproj.value.copy(vp).invert().premultiply(this.prevVP);
      tu.uBlend.value = !this.histValid ? 0 : this.still > 0 ? Math.min(0.965, 1 - 1 / (2 + this.still)) : 0.79;
      this._fs(fx.taa, cur); hdr = cur; this.histValid = true;
    }
    // depth of field: a real lens of this focal length and f-number, focused by the centre of the frame
    if (o.fstop > 0) {
      const fm = 0.012 / Math.tan(camera.fov * Math.PI / 360);   // focal length that gives this view on a 24 mm tall gate
      const fu = fx.focus.uniforms; fu.uAspect.value = this.w / this.h;
      fu.uRate.value = this._focusInit ? 1 - Math.exp(-dt / 0.28) : 1; this._fs(fx.focus, T.focus); this._focusInit = true;
      const maxR = Math.round(Math.min(q.dofMax ?? 22, this.h / 2 * 0.045));
      const du = fx.dof.uniforms; du.uTex.value = hdr.texture; du.uTexel.value.set(1 / T.dofH.width, 1 / T.dofH.height); du.uFocus.value = T.focus.texture;
      du.uLensP.value.set(fm, o.fstop, T.dofH.height, Math.max(1, maxR)); this._fs(fx.dof, T.dofH);
      const mu = fx.dofMix.uniforms; mu.uTex.value = hdr.texture; mu.uBlur.value = T.dofH.texture; mu.uFocus.value = T.focus.texture;
      mu.uLensP.value.set(fm, o.fstop, this.h, Math.max(1, maxR) * this.h / T.dofH.height); this._fs(fx.dofMix, T.dofOut);
      hdr = T.dofOut;
    } else this._focusInit = false;
    this.prevVP.copy(vp);
    camera.projectionMatrix.copy(proj0); camera.projectionMatrixInverse.copy(proj0).invert();
    // 8. bloom (thresholded after exposure) — its alpha channel carries plain luminance down to the meter
    const ex = Math.pow(2, o.ev) * fx.final.uniforms.uKey.value;
    let src = hdr;
    for (let i = 0; i < T.down.length; i++) { const d = T.down[i], du = fx.down.uniforms; du.uTex.value = src.texture; du.uTexel.value.set(1 / src.width, 1 / src.height); du.uFirst.value = i === 0 ? 1 : 0; du.uEx.value = ex; du.uExpo.value = T.expo.texture; this._fs(fx.down, d); src = d; }
    let prev = T.down[T.down.length - 1];
    for (let i = T.up.length - 1; i >= 0; i--) { fx.up.uniforms.uTex.value = prev.texture; fx.up.uniforms.uPrev.value = T.down[i].texture; fx.up.uniforms.uTexel.value.set(1 / prev.width, 1 / prev.height); fx.up.uniforms.uMix.value = i === 0 ? 0.72 : 0.6; this._fs(fx.up, T.up[i]); prev = T.up[i]; }
    // 9. meters: exposure adapts over a second or two; the sun's visibility follows quickly
    const mu = fx.meter.uniforms; mu.uTex.value = T.down[T.down.length - 2].texture; mu.uAspect.value = this.w / this.h;
    mu.uMode.value = 0; mu.uRate.value = this._meterInit ? 1 - Math.exp(-dt * 1.5) : 1; this._fs(fx.meter, T.expo);
    mu.uMode.value = 1; mu.uRate.value = this._meterInit ? 1 - Math.exp(-dt * 9) : 1; this._fs(fx.meter, T.sun);
    this._meterInit = true;
    // 10. film curve, flare and lens to the canvas
    const fu = fx.final.uniforms;
    { // how far the picture turned since the last frame, as a screen offset: the open-shutter smear
      const f = this._fwd || (this._fwd = new THREE.Vector3()), p = this._pfwd || (this._pfwd = new THREE.Vector3(0, 0, 0));
      camera.getWorldDirection(f); const had = p.lengthSq() > 0; const v = this._v3 || (this._v3 = new THREE.Vector3()); v.copy(had ? p : f).transformDirection(camera.matrixWorldInverse);
      const pe = camera.projectionMatrix.elements, k = (this.opts.blur ?? .36) * 0.5 * Math.min(1, 0.011 / Math.max(dt || 0.016, 0.004));
      let bx = v.z < -0.2 ? -v.x / -v.z * pe[0] * 0.5 * k : 0, by = v.z < -0.2 ? -v.y / -v.z * pe[5] * 0.5 * k : 0; const bl = Math.hypot(bx, by), mx = 4 / Math.max(this.w,this.h);
      if (bl > mx) { bx *= mx / bl; by *= mx / bl; } if (bl < .7 / Math.max(this.w,this.h)) bx = by = 0;
      fu.uBlur.value.set(bx, by); p.copy(f);
    }
    fu.uHDR.value = hdr.texture; fu.uBloom.value = T.up[0].texture; fu.uExpo.value = T.expo.texture; fu.uFlare.value = T.sun.texture; fu.uRes.value.set(this.cw, this.ch);
    fu.uEV.value = o.ev; fu.uLens.value = o.lens; fu.uSharp.value = o.sharp * (q.taa ? 1.15 : 0.8); fu.uFade.value = this.fade; fu.uHDRout.value = o.hdr; fu.uShadowLift.value = o.shadowLift ?? 0;
    this._fs(fx.final, null);
  }
}
