// Picks a picture quality from the connection and the graphics chip. The visitor can override it.
export const LEVELS = ['low', 'medium', 'high', 'ultra'];
export const LABEL = { low: 'Light', medium: 'Medium', high: 'High', ultra: 'Ultra' };
export const NOTE = { low: 'For phones and slow connections.', medium: 'For most laptops.', high: 'For a good graphics chip and a fast connection.', ultra: 'Everything on. For powerful desktops.' };
function gpuTier() {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2'); if (!gl) return -1;
  const e = gl.getExtension('WEBGL_debug_renderer_info'), n = (e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '').toLowerCase();
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software/.test(n)) return 0;
  if (/m\d (max|ultra|pro)|rtx|radeon rx|radeon pro/.test(n)) return 3;
  if (/apple m\d|gtx|arc|radeon/.test(n)) return 2;
  if (/apple gpu/.test(n)) return matchMedia('(pointer: coarse)').matches ? 0 : 2;   // Safari hides the chip's name
  return /intel|adreno|mali|powervr/.test(n) ? (/intel/.test(n) ? 1 : 0) : 1;
}
async function mbps() {                     // timed fetch of a file that is needed anyway
  const nc = navigator.connection; if (nc?.saveData) return 1;
  try { const t = performance.now(), r = await fetch('./vendor/three.core.js?probe=' + Date.now(), { cache: 'no-store' }), b = await r.arrayBuffer(); const s = (performance.now() - t) / 1000; return Math.min(b.byteLength * 8 / 1e6 / Math.max(s, .02), 1000); }
  catch { return nc?.downlink ?? 10; }
}
export async function chooseQuality(forced) {
  if (LEVELS.includes(forced)) return { level: forced, gpu: null, speed: null, forced: true };
  const gpu = gpuTier(); if (gpu < 0) return { level: null };
  const speed = await mbps(), phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const net = speed < 8 ? 0 : speed < 30 ? 1 : speed < 90 ? 2 : 3;
  return { level: LEVELS[Math.max(0, Math.min(gpu, net, phone ? 0 : 3))], gpu, speed: Math.round(speed) };
}
