// (all GL state goes through renderer.state: resetState() would drop the reversed depth range)
// Nibbio craft: photographs as WebGL2 texture arrays. Alpha carries data (height, cavity, thickness), so the files never pass through a canvas.
import * as THREE from 'three';
const NAMES = ['timber', 'pilot', 'iron', 'leather', 'rope', 'linen'];
export const TEX_SIZE = { low: 512, medium: 1024, high: 1024, ultra: 2048, cine: 4096 };
async function bitmap(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' }); }
function array(renderer, images, srgb, repeat) {
  const gl = renderer.getContext(), st = renderer.state, t = gl.createTexture(), w = images[0].width, h = images[0].height, n = images.length, T = gl.TEXTURE_2D_ARRAY, ext = gl.getExtension('EXT_texture_filter_anisotropic');
  st.activeTexture(gl.TEXTURE0); st.bindTexture(T, t); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
  for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_IMAGE_HEIGHT, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_IMAGES, 0]]) st.pixelStorei(k, v);
  gl.texStorage3D(T, Math.floor(Math.log2(Math.max(w, h))) + 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h, n);
  images.forEach((im, i) => { gl.texSubImage3D(T, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); }); gl.generateMipmap(T);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const wr = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(T, gl.TEXTURE_WRAP_T, wr);
  if (ext) gl.texParameterf(T, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  st.unbindTexture(); st.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); const x = new THREE.ExternalTexture(t); x.userData.free = () => gl.deleteTexture(t); return x;
}
export async function loadTextures(renderer, quality, base = new URL('../../tex/craft/', import.meta.url).href) {
  const s = TEX_SIZE[quality] || 1024, dir = base + (quality === 'cine' ? 'cine/' : s + '/'), set = async (names, k, srgb, rep) => array(renderer, await Promise.all(names.map(n => bitmap(`${dir}${n}_${k}.webp`))), srgb, rep), C = ['clothR', 'clothL', 'clothT'];
  const out = { uTexA: await set(NAMES, 'a', true, true), uTexN: await set(NAMES, 'n', false, true), uCloA: await set(C, 'a', true, false), uCloN: await set(C, 'n', false, false) }; return out;
}
