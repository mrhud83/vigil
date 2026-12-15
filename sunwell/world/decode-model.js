// Shared decoder for the quantized VMDL scan format.
export function decodeModel(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== 'VMDL') throw new Error('models: bad file');
  let o = 8; const nv = dv.getUint32(o, true), nt = dv.getUint32(o + 4, true); o += 8;
  const f = []; for (let i = 0; i < 10; i++) { f.push(dv.getFloat32(o, true)); o += 4; }
  const [x0, y0, z0, x1, y1, z1, u0, v0, u1, v1] = f, ng = dv.getUint32(o, true); o += 4;
  const groups = []; for (let i = 0; i < ng; i++) { groups.push({ slot: dv.getUint32(o, true), start: dv.getUint32(o + 4, true), count: dv.getUint32(o + 8, true) }); o += 12; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(nt * 3), tslot = new Uint8Array(nt);
  const lo = [x0, y0, z0], ext = [x1 - x0, y1 - y0, z1 - z0];
  for (let i = 0; i < nv * 3; i++) { pos[i] = lo[i % 3] + dv.getUint16(o, true) / 65535 * ext[i % 3]; o += 2; }
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) nrm[i * 3 + k] = dv.getInt8(o + k) / 127; o += 4; }
  for (let i = 0; i < nv; i++) { uv[i * 2] = u0 + dv.getUint16(o, true) / 65535 * (u1 - u0); uv[i * 2 + 1] = v0 + dv.getUint16(o + 2, true) / 65535 * (v1 - v0); o += 4; }
  const big = nv > 65535;
  for (let i = 0; i < nt * 3; i++) { idx[i] = big ? dv.getUint32(o, true) : dv.getUint16(o, true); o += big ? 4 : 2; }
  for (const g of groups) tslot.fill(g.slot, g.start, g.start + g.count);
  return { pos, nrm, uv, idx, tslot };
}
