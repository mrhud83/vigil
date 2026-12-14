// tools/gltf.mjs — minimal glTF 2.0 / GLB reader for the model pipeline (Node, no deps).
// Reads uncompressed triangle meshes only: refuses Draco / meshopt compressed files.
// loadGltf(file) -> { json, nodes: [{ name, mesh, world: mat4 (column-major), path }], meshes: [[{ pos, nrm, uv, idx, material }]],
//                     materials: [{ name, base, normal, mr, occ, alphaMode, alphaCutoff, baseFactor, metallic, roughness, doubleSided }],
//                     images: [{ uri?, mime?, bytes? }], dir }
// Texture refs are { image: index, texCoord, transform? }.
import fs from 'node:fs'; import path from 'node:path';

const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

export function loadGltf(file) {
  const dir = path.dirname(file), raw = fs.readFileSync(file);
  let json, bin = null;
  if (raw.readUInt32LE(0) === 0x46546c67) {           // 'glTF'
    const len = raw.readUInt32LE(8); let o = 12;
    while (o < len) {
      const cl = raw.readUInt32LE(o), ct = raw.readUInt32LE(o + 4), body = raw.subarray(o + 8, o + 8 + cl);
      if (ct === 0x4e4f534a) json = JSON.parse(body.toString('utf8')); else if (ct === 0x004e4942) bin = body;
      o += 8 + cl;
    }
  } else json = JSON.parse(raw.toString('utf8'));
  const req = json.extensionsRequired || [];
  for (const e of req) if (!['KHR_texture_transform', 'KHR_materials_emissive_strength'].includes(e)) throw new Error('unsupported required extension ' + e);
  const safeRel = (u) => { const d = decodeURIComponent(u), n = path.normalize(d); if (n.startsWith('..') || path.isAbsolute(n) || /^[a-z]+:/i.test(d)) throw new Error('refusing uri ' + u); return path.join(dir, n); };
  const buffers = (json.buffers || []).map((b, i) => {
    if (b.uri === undefined) return bin;
    if (b.uri.startsWith('data:')) return Buffer.from(b.uri.split(',')[1], 'base64');
    return fs.readFileSync(safeRel(b.uri));
  });
  const view = (vi) => { const v = json.bufferViews[vi], b = buffers[v.buffer]; return { b, off: (v.byteOffset || 0) + b.byteOffset, len: v.byteLength, stride: v.byteStride || 0 }; };
  // accessor -> Float32Array (normalised ints converted) or the raw typed array for indices
  function acc(ai, asFloat = true) {
    const a = json.accessors[ai]; if (a.sparse) throw new Error('sparse accessors not supported');
    const n = NC[a.type], T = CT[a.componentType], cnt = a.count;
    const out = asFloat ? new Float32Array(cnt * n) : new (a.componentType === 5125 ? Uint32Array : Uint32Array)(cnt * n);
    if (a.bufferView === undefined) return out;
    const v = view(a.bufferView), es = T.BYTES_PER_ELEMENT, stride = v.stride || es * n, base = v.off + (a.byteOffset || 0);
    const ab = v.b.buffer, dv = new DataView(ab);
    const rd = { 5120: (p) => dv.getInt8(p), 5121: (p) => dv.getUint8(p), 5122: (p) => dv.getInt16(p, true), 5123: (p) => dv.getUint16(p, true), 5125: (p) => dv.getUint32(p, true), 5126: (p) => dv.getFloat32(p, true) }[a.componentType];
    const k = asFloat && a.normalized ? 1 / NORM[a.componentType] : 1;
    for (let i = 0; i < cnt; i++) for (let c = 0; c < n; c++) { let x = rd(base + i * stride + c * es) * k; if (asFloat && a.normalized && x < -1) x = -1; out[i * n + c] = x; }
    return out;
  }
  const tref = (t) => t ? { image: json.textures[t.index].source ?? json.textures[t.index].extensions?.EXT_texture_webp?.source, texCoord: t.texCoord || 0, transform: t.extensions?.KHR_texture_transform || null, scale: t.scale, strength: t.strength } : null;
  const materials = (json.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {};
    return { name: m.name || '', base: tref(p.baseColorTexture), mr: tref(p.metallicRoughnessTexture), normal: tref(m.normalTexture), occ: tref(m.occlusionTexture),
      baseFactor: p.baseColorFactor || [1, 1, 1, 1], metallic: p.metallicFactor ?? 1, roughness: p.roughnessFactor ?? 1, alphaMode: m.alphaMode || 'OPAQUE', alphaCutoff: m.alphaCutoff ?? 0.5, doubleSided: !!m.doubleSided };
  });
  const images = (json.images || []).map((im) => {
    if (im.uri !== undefined) { if (im.uri.startsWith('data:')) return { bytes: Buffer.from(im.uri.split(',')[1], 'base64'), mime: im.uri.slice(5, im.uri.indexOf(';')) }; return { file: safeRel(im.uri), mime: im.mimeType || (/\.png$/i.test(im.uri) ? 'image/png' : 'image/jpeg') }; }
    const v = view(im.bufferView); return { bytes: Buffer.from(v.b.buffer, v.off, v.len), mime: im.mimeType };
  });
  const meshes = (json.meshes || []).map((m) => m.primitives.map((p) => {
    if ((p.mode ?? 4) !== 4) return null;
    if (p.extensions?.KHR_draco_mesh_compression) throw new Error('Draco-compressed primitive');
    const A = p.attributes, pos = acc(A.POSITION), nv = pos.length / 3;
    const idx = p.indices !== undefined ? acc(p.indices, false) : Uint32Array.from({ length: nv }, (_, i) => i);
    return { pos, nrm: A.NORMAL !== undefined ? acc(A.NORMAL) : null, uv: A.TEXCOORD_0 !== undefined ? acc(A.TEXCOORD_0) : null, uv1: A.TEXCOORD_1 !== undefined ? acc(A.TEXCOORD_1) : null, col: A.COLOR_0 !== undefined ? acc(A.COLOR_0) : null, idx, material: p.material ?? -1 };
  }).filter(Boolean));
  // node hierarchy -> world matrices
  const nodes = [];
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const trs = (n) => {
    if (n.matrix) return n.matrix.slice();
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, t[0], t[1], t[2], 1];
  };
  const visit = (ni, parent, pth) => {
    const n = json.nodes[ni], w = mul(parent, trs(n)), nm = n.name || 'node' + ni;
    if (n.mesh !== undefined) nodes.push({ name: nm, mesh: n.mesh, world: w, path: pth.concat(nm) });
    for (const c of n.children || []) visit(c, w, pth.concat(nm));
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const sc = json.scenes?.[json.scene ?? 0];
  if (sc) for (const r of sc.nodes) visit(r, I, []); else (json.nodes || []).forEach((n, i) => { if (n.mesh !== undefined) nodes.push({ name: n.name || 'node' + i, mesh: n.mesh, world: trs(n), path: [] }); });
  return { json, nodes, meshes, materials, images, dir };
}

// apply a column-major 4x4 to a point / normal
export const xfP = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
export function xfN(m, x, y, z) {
  // inverse-transpose of the upper 3x3
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g), G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
  const nx = A * x + D * y + G * z, ny = B * x + E * y + H * z, nz = C * x + F * y + I * z, l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}
export const det3 = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
