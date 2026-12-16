// src/world.js — fetch + unpack <dir>/world.bin.gz into BufferGeometries, the light map and the walkable-floor description
import {craftParts,loadCraft,finishCraft} from './landing-craft.js';
import * as THREE from '../vendor/three.module.min.js';

export async function loadWorld(dir = 'data', onProgress = () => {}) {
  const meta = await (await fetch(dir + '/world.json', { cache: 'no-cache' })).json();
  const modelImages = loadModelImages(meta.models);   // scanned-model photo textures download alongside the geometry
  // the compressed world arrives as one or more files; they are streamed through the decompressor straight into one
  // buffer of the final size, so the download and the unpacked copy never sit in memory side by side
  const files = meta.parts || ['world.bin.gz'], total = meta.gz || 0; let got = 0;
  const source = new ReadableStream({
    i: 0, reader: null,
    async pull(ctl) {
      for (;;) {
        if (!this.reader) {
          if (this.i >= files.length) return ctl.close();
          const res = await fetch(dir + '/' + files[this.i++]); if (!res.ok) throw new Error('world data missing');
          this.len = +res.headers.get('content-length') || 0; this.reader = res.body.getReader();
          this.b64 = /\.b64\.txt$/.test(files[this.i - 1]); this.rest = '';   // hosts that serve no binary files get the same bytes as base64 text
        }
        let { done, value } = await this.reader.read();
        if (done) { this.reader = null; continue; }
        if (this.b64) {
          let t = this.rest; for (let k = 0; k < value.length; k += 32768) t += String.fromCharCode.apply(null, value.subarray(k, k + 32768));
          const n = t.length - (t.length % 4); this.rest = t.slice(n); const bin = atob(t.slice(0, n)); value = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) value[k] = bin.charCodeAt(k);
          if (!value.length) continue;
        }
        got += value.length; onProgress(Math.min(1, got / (total || this.len * files.length || 60e6))); return ctl.enqueue(value);
      }
    },
  });
  let raw = new Uint8Array(meta.bytes), o = 0;
  const rd = source.pipeThrough(new DecompressionStream('gzip')).getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; if (o + value.length > raw.length) { const n = new Uint8Array(Math.max(raw.length * 2, o + value.length)); n.set(raw.subarray(0, o)); raw = n; } raw.set(value, o); o += value.length; }
  const buf = raw.buffer, groups = {};
  const replacement = meta.groups.find(g=>g.name==='opaque')?.tris===558885;
  const craft = replacement ? await loadCraft(dir) : null;
  const parts = replacement ? meta.groups.filter(g=>g.name!=='glass').concat(craftParts) : meta.groups;
  for (const g of parts) {
    const vehicle = replacement && craftParts.includes(g);
    const data = vehicle ? craft : buf;
    if (!g.verts) continue;
    const n = g.verts, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(data, g.pos, n * 3), 3));
    geo.setAttribute('aNrm', new THREE.BufferAttribute(new Int8Array(data, g.nrm, n * 4), 4, true));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(data, g.uv, n * 2), 2));
    geo.setAttribute('aLM', new THREE.BufferAttribute(new Float32Array(data, g.lm, n * 2), 2));
    geo.setAttribute('aMT', new THREE.BufferAttribute(new Uint8Array(data, g.mt, n * 4), 4, false));
    geo.setAttribute('aLight', new THREE.Float16BufferAttribute(new Uint16Array(data, g.light, n * 4), 4));
    geo.setAttribute('aLdir', new THREE.BufferAttribute(new Int8Array(data, g.ldir, n * 4), 4, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(data, g.idx, g.tris * 3), 1));
    geo.userData.ranges = g.ranges || [{ zone: 0, start: 0, count: g.tris * 3 }];
    if (replacement && g.name==='opaque') geo.userData.ranges=[{zone:0,start:0,count:490534*3}];
    if (vehicle) finishCraft(geo);
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    groups[g.name] = geo;
  }
  const P = meta.probes, probeData = P ? new Uint16Array(buf, P.data, P.dims[0] * P.dims[1] * P.dims[2] * 4).slice() : null;
  // light map: shared-exponent HDR irradiance + dominant light direction
  const lm = meta.lightmap, tex = {};
  {
    const t = new THREE.DataTexture(new Uint32Array(buf, lm.irr, lm.w * lm.h), lm.w, lm.h, THREE.RGBFormat, THREE.UnsignedInt5999Type);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; tex.lm = t;
    const d = new THREE.DataTexture(new Uint8Array(buf, lm.dir, lm.w * lm.h * 4), lm.w, lm.h, THREE.RGBAFormat, THREE.UnsignedByteType);
    d.minFilter = d.magFilter = THREE.LinearFilter; d.generateMipmaps = false; d.needsUpdate = true; tex.lmDir = d;
  }
  for (const g of meta.grids || []) g.data = Float32Array.from(g.data);
  return { meta, groups, probeData, tex, modelImages: await modelImages };
}

// scanned-model textures (world/models.js, tools/prep-model.mjs): per slot d.jpg (albedo), n.jpg (normal), arm.jpg (AO,
// roughness, metal), a.png (alpha, plants only). Decoded at full size here; src/renderer.js packs them into atlas pages at
// the session's texture quality and lets them go.
async function loadModelImages(M) {
  if (!M || !M.slots?.length) return null;
  const one = async (url) => {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
    catch (e) { console.warn('model texture missing', url); return null; }
  };
  return Promise.all(M.slots.map(async (s) => {
    const b = 'tex/models/' + s.tex + '/';
    const [d, n, arm, a] = await Promise.all([one(b + 'd.jpg'), one(b + 'n.jpg'), one(b + 'arm.jpg'), s.alpha ? one(b + 'a.png') : null]);
    return { d, n, arm, a };
  }));
}

