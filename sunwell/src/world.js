// src/world.js — fetch + unpack <dir>/world.bin.gz into BufferGeometries, the light map and the walkable-floor description
import * as THREE from '../vendor/three.module.min.js';

import { buildDrum } from './drum.js';
import { buildAperture } from './aperture.js';
import { buildEscarpment, escarpmentAtlas } from './sandstone.js';
import { shapeRoof, roofRise, removeOldStone } from './roof-profile.js';

const padScale = 0.14 / 1.285;

export async function loadWorld(dir = 'data', onProgress = () => {}) {
  const meta = await (await fetch(dir + '/world.json', { cache: 'no-cache' })).json();
  if (meta.landingDisplay) meta.models = escarpmentAtlas;
  const escarpment = meta.landingDisplay ? buildEscarpment() : null;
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
  // Additional, independently compressed geometry can share the original light maps and probes.
  async function unpack(stream, offset, limit = Infinity) {
    const reader = stream.pipeThrough(new DecompressionStream('gzip')).getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > limit) throw new Error('Geometry pack exceeds its declared size');
      if (offset + value.length > raw.length) {
        const larger = new Uint8Array(Math.max(raw.length * 2, offset + value.length));
        larger.set(raw); raw = larger;
      }
      raw.set(value, offset); offset += value.length;
    }
    return offset;
  }
  const packs = meta.geometryPacks || [];
  o = await unpack(source, 0, packs[0]?.offset);
  for (const pack of packs) {
    if (pack.offset !== o || pack.bytes < 0 || o + pack.bytes > raw.length) throw new Error('Invalid geometry pack range');
    o += pack.bytes;
  }
  await Promise.all(packs.map(async pack => {
    const response = await fetch(dir + '/' + pack.file);
    if (!response.ok) throw new Error('Missing geometry pack: ' + pack.file);
    const end = pack.offset + pack.bytes;
    if (await unpack(response.body, pack.offset, end) !== end) throw new Error('Incomplete geometry pack: ' + pack.file);
  }));
  const buf = raw.buffer, groups = {};
  for (const g of meta.groups) {
    if (!g.verts) continue;
    const n = g.verts, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, g.pos, n * 3), 3));
    geo.setAttribute('aNrm', new THREE.BufferAttribute(new Int8Array(buf, g.nrm, n * 4), 4, true));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, g.uv, n * 2), 2));
    geo.setAttribute('aLM', new THREE.BufferAttribute(new Float32Array(buf, g.lm, n * 2), 2));
    geo.setAttribute('aMT', new THREE.BufferAttribute(new Uint8Array(buf, g.mt, n * 4), 4, false));
    geo.setAttribute('aLight', new THREE.Float16BufferAttribute(new Uint16Array(buf, g.light, n * 4), 4));
    geo.setAttribute('aLdir', new THREE.BufferAttribute(new Int8Array(buf, g.ldir, n * 4), 4, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, g.idx, g.tris * 3), 1));
    if (g.rigRanges || (g.name === 'glass' && meta.landingDisplay)) {
      const tags = new Float32Array(n).fill(1);
      for (const range of g.rigRanges || []) {
        for (let i=range.start;i<range.start+range.count;i++) tags[geo.index.array[i]]=range.tag;
      }
      geo.setAttribute('aRig',new THREE.BufferAttribute(tags,1));
    }
    geo.userData.materialGroup = g.materialGroup || g.name;
    geo.userData.ranges = g.ranges || [{ zone: 0, start: 0, count: g.tris * 3 }];
    if (meta.landingDisplay && g.name === 'galleryStone') {
      const positions = geo.attributes.position.array, normals = geo.attributes.aNrm.array;
      for (let i = 0; i < n; i++) {
        const j = 3*i, k = 4*i;
        if (Math.hypot(positions[j], positions[j+2]) > 31.1 || positions[j+1] > 1.29) continue;
        positions[j+1] *= padScale;
        const x = normals[k], y = normals[k+1] / padScale, z = normals[k+2];
        const scale = 127 / (Math.hypot(x, y, z) || 1);
        normals[k] = Math.round(x*scale); normals[k+1] = Math.round(y*scale); normals[k+2] = Math.round(z*scale);
      }
    }
    if (meta.landingDisplay && (g.name === 'opaque' || g.name === 'galleryStone')) {
      removeOldStone(geo,g.name === 'galleryStone');
      shapeRoof(geo);
    }
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    groups[g.name] = geo;
  }
  if (escarpment) {
    groups.aperture = buildAperture();
    groups.galleryLining = buildDrum(meta.colliders);
    groups.escarpment = await escarpment;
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
  if (groups.flyer) {
    try {
      const response = await fetch(dir + '/pad-sun.bin');
      if (!response.ok) throw new Error('Landing shadow unavailable');
      const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
      const pixels = new Uint8Array(await new Response(stream).arrayBuffer());
      if (pixels.length !== 4096 * 4096) throw new Error('Incomplete landing shadow');
      const t = new THREE.DataTexture(pixels, 4096, 4096, THREE.RedFormat);
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true; t.needsUpdate = true; tex.padSun = t;
    } catch (error) { console.warn('Using live landing shadows', error); }
  }
  for (const g of meta.grids || []) g.data = Float32Array.from(g.data);
  if (meta.landingDisplay) {
    const grid = meta.grids.find(g => g.x0 === -32 && g.z0 === -32 && g.nx === 65 && g.nz === 65);
    if (grid) for (let i = 0; i < grid.data.length; i++) grid.data[i] *= padScale;
    for (const i of meta.landingDisplay.colliderIndices) {
      meta.colliders[i][4] += 0.14 - 1.285;
      meta.colliders[i][5] += 0.14 - 1.285;
    }
  }
  if (meta.landingDisplay) {
    const rigBoxes = meta.landingDisplay.colliderIndices.map(i => meta.colliders[i]);
    const superseded = b => (b[0]===-15 && b[1]===-89.8 && b[3]<-81) ||
      (b[0]===27.6 && b[1]===-85 && b[3]===-81.65);
    meta.colliders = meta.colliders.filter(b => !superseded(b));
    meta.landingDisplay.colliderIndices = rigBoxes.map(b => meta.colliders.indexOf(b));
  }
  if (meta.landingDisplay) for (const box of meta.colliders) {
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2;
    box[4]+=roofRise(x,box[4],z);box[5]+=roofRise(x,box[5],z);
  }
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


