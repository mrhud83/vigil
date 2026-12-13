// src/hdr.js — extended-range presentation on HDR displays.
// The WebGL canvas can only show 8-bit SDR. On a display with headroom we lay a WebGPU canvas over it, configured for
// extended tone mapping (values above 1.0 are shown brighter than paper white), copy each finished frame across and scale it
// back up. The film curve in the final pass leaves its shoulder open to 3.4x white when this is active.
const WGSL = `
@group(0) @binding(0) var frame: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) n: u32) -> @builtin(position) vec4f { let uv = vec2f(f32((n << 1u) & 2u), f32(n & 2u)); return vec4f(uv * 2. - vec2f(1.), 0., 1.); }
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f { let s = textureLoad(frame, vec2i(pos.xy), 0).rgb; return vec4f(s * pow(3.4, 1. / 2.2), 1.); }
`;
export async function createHdrPresenter(source, overlay, onLost = () => {}) {
  if (!navigator.gpu || !isSecureContext) return null;
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!adapter) return null;
  const ctx = overlay.getContext('webgpu'); if (!ctx || typeof ctx.getConfiguration !== 'function') return null;
  const device = await adapter.requestDevice(), format = 'rgba16float';
  device.pushErrorScope('validation');
  ctx.configure({ device, format, colorSpace: 'srgb', alphaMode: 'opaque', toneMapping: { mode: 'extended' } });
  if (await device.popErrorScope() || ctx.getConfiguration()?.toneMapping?.mode !== 'extended') { ctx.unconfigure(); device.destroy(); return null; }
  const module = device.createShaderModule({ code: WGSL });
  const pipeline = await device.createRenderPipelineAsync({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format }] } });
  let tex = null, bind = null, alive = true;
  const lost = (e) => { if (!alive) return; alive = false; console.warn('HDR presentation stopped', e?.message || ''); overlay.hidden = true; onLost(); };
  device.lost.then(lost); device.addEventListener('uncapturederror', (e) => lost(e.error));
  return {
    get alive() { return alive; },
    draw() {   // call right after the WebGL frame is rendered
      if (!alive) return;
      try {
        const w = source.width, h = source.height;
        if (!tex || tex.width !== w || tex.height !== h) {
          overlay.width = w; overlay.height = h; tex?.destroy();
          tex = device.createTexture({ size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
          bind = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: tex.createView() }] });
        }
        device.queue.copyExternalImageToTexture({ source }, { texture: tex, colorSpace: 'srgb' }, [w, h]);
        const enc = device.createCommandEncoder(), pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] });
        pass.setPipeline(pipeline); pass.setBindGroup(0, bind); pass.draw(3); pass.end(); device.queue.submit([enc.finish()]);
        overlay.hidden = false;
      } catch (e) { lost(e); }
    },
    hide() { overlay.hidden = true; },
  };
}
