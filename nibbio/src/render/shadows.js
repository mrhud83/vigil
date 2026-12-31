// src/render/shadows.js — cascaded sun shadows in one depth atlas, snapped to texels so nothing crawls. Far cascades refresh every few frames.
import * as THREE from 'three';
import { makePass, runPass, makeRT, u } from './pass.js';
import { depthMaterialFor } from './material.js';

export const SHADOW_LAYER = 1;
// radius in metres of each cascade; the first follows the machine closely
const SETS = {
  low:    { size: 1024, radii: [9, 420], every: [1, 2], forward: [0, 0.55] },
  medium: { size: 2048, radii: [12, 600], every: [1, 2], forward: [0, 0.55] },
  high:   { size: 2048, radii: [9, 130, 1500], every: [1, 1, 4], forward: [0, 0.5, 0.5] },
  ultra:  { size: 2048, radii: [8, 70, 420, 2800], every: [1, 1, 2, 5], forward: [0, 0.45, 0.5, 0.45] },
  cine:   { size: 4096, radii: [7, 80, 520, 4000], every: [1, 1, 1, 1], forward: [0, 0.45, 0.5, 0.45] },
};
export function createShadows({ renderer, quality, reversed, sky }) {
  let set, rt, dist = null, distMat, cleared = false; const V3 = THREE.Vector3, V4 = THREE.Vector4;
  const U = {
    uShadowMap: u(null), uShadowDist: u(null), uShadowM: u(Array.from({ length: 4 }, () => new THREE.Matrix4())), uShadowTile: u(Array.from({ length: 4 }, () => new V4())),
    uShadowInfo: u(Array.from({ length: 4 }, () => new V4())), uShadowMeta: u(new V4(reversed ? 1 : 0, 0, 0.0047, 1)),
  };
  const cams = Array.from({ length: 4 }, () => { const c = new THREE.OrthographicCamera(); c.layers.set(SHADOW_LAYER); if (reversed) c._reversedDepth = true; return c; });
  const swapped = [], right = new V3(), up = new V3(), fwd = new V3(), c = new V3(), q = new V3(), lastDir = new V3(); let frame = 0;
  const S = { uniforms: U, cascades: 0, calls: 0, enabled: true };

  S.setQuality = (id) => {
    set = { ...SETS[id] }; const max = renderer.capabilities.maxTextureSize; if (set.size * 2 > max) set.size = max / 2;
    S.cascades = set.radii.length; if (rt) { rt.depthTexture.dispose(); rt.dispose(); } if (dist) dist.dispose();
    const n = set.size, two = set.radii.length > 2, w = n * 2, h = two ? n * 2 : n;
    const dt = new THREE.DepthTexture(w, h, THREE.FloatType); dt.format = THREE.DepthFormat; dt.compareFunction = reversed ? THREE.GreaterEqualCompare : THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    rt = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: dt, generateMipmaps: false });
    U.uShadowMap.value = dt; U.uShadowMeta.value.y = 1 / w; S.softBlockers = id !== 'low' && id !== 'medium';
    for (let i = 0; i < 4; i++) { U.uShadowTile.value[i].set((i % 2) * 0.5, two ? (i >> 1) * 0.5 : 0, 0.5, two ? 0.5 : 1); U.uShadowInfo.value[i].set(1, 1, 1, i < set.radii.length ? 1 : 0); }
    if (S.softBlockers) {
      dist = makeRT(w / 4, h / 4, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      distMat = makePass('shadow-dist', /* glsl */`uniform sampler2D uD; uniform vec4 uRange; uniform float uRev; void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * 4; float m = 1.0; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { float d = texelFetch(uD, p + ivec2(i, j), 0).r; if (uRev > 0.5) d = 1.0 - d; m = min(m, d); } outColor = vec4(m * (vUv.y < 0.5 ? (vUv.x < 0.5 ? uRange.x : uRange.y) : (vUv.x < 0.5 ? uRange.z : uRange.w)), 0.0, 0.0, 1.0); }`, { uD: u(dt), uRange: u(new V4()), uRev: u(reversed ? 1 : 0) });
      U.uShadowDist.value = dist.texture;
    } else { dist = null; U.uShadowDist.value = null; }
    frame = 0; cleared = false;
  };
  S.setQuality(quality);

  function place(i, view, machine) {
    const r = set.radii[i], cam = cams[i], dir = sky.keyDir, n = set.size, texel = 2 * r / n;
    c.copy(i === 0 && machine ? machine : view.position); view.getWorldDirection(fwd);
    if (i > 0) { fwd.y *= 0.3; c.addScaledVector(fwd, r * set.forward[i]); }
    up.set(0, 1, 0); if (Math.abs(dir.y) > 0.98) up.set(0, 0, -1); right.crossVectors(up, dir).normalize(); up.crossVectors(dir, right).normalize();
    const back = i === 0 ? 60 : Math.min(2600, r + 700 / Math.max(0.12, dir.y)), range = back + r * 1.3 + (i === 0 ? 12 : 250);
    const x = Math.round(c.dot(right) / texel) * texel, y = Math.round(c.dot(up) / texel) * texel, z = Math.round(c.dot(dir) / 8) * 8;
    q.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(dir, z + back);
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.near = 0; cam.far = range; cam.position.copy(q); cam.up.copy(up); cam.lookAt(q.x - dir.x, q.y - dir.y, q.z - dir.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const m = U.uShadowM.value[i], e = right, f = up, k = 0.5 / r;       // world -> (0..1, 0..1, metres from the near plane)
    m.set(e.x * k, e.y * k, e.z * k, 0.5 - q.dot(e) * k, f.x * k, f.y * k, f.z * k, 0.5 - q.dot(f) * k, -dir.x, -dir.y, -dir.z, q.dot(dir), 0, 0, 0, 1);
    U.uShadowInfo.value[i].set(texel, 1 / (2 * r), range, 1);
  }
  S.add = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.layers.enable(SHADOW_LAYER); } });

  // scene matrices must be up to date
  S.render = (scene, view, machinePos, uniforms) => {
    const active = S.enabled && sky.keyColor.y > 1e-4; for (let i = 0; i < 4; i++) U.uShadowInfo.value[i].w = active && i < set.radii.length ? 1 : 0;
    S.calls = 0; if (!cleared) { cleared = true; const a = renderer.autoClear; renderer.autoClear = false; rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); renderer.setRenderTarget(rt); renderer.clear(true, true, false); if (dist) { renderer.setRenderTarget(dist); renderer.clear(true, false, false); } renderer.autoClear = a; }      // materials sample the atlas even when no sun is up
    if (!active) return;
    if (lastDir.distanceToSquared(sky.keyDir) > 1e-9) frame = 0; lastDir.copy(sky.keyDir);
    const before = renderer.info.render.calls, auto = renderer.autoClear; let ready = false;
    renderer.autoClear = false; rt.scissorTest = true;
    for (let i = 0; i < set.radii.length; i++) {
      if (frame > 0 && (frame + i) % set.every[i] !== 0) continue;
      if (!ready) {
        ready = true;
        scene.traverseVisible((o) => {
          if (!o.isMesh || !o.castShadow) return; o.layers.enable(SHADOW_LAYER); const m = o.material; swapped.push(o, m);
          o.material = o.customDepthMaterial || (Array.isArray(m) ? m.map((x) => depthMaterialFor(x, uniforms)) : depthMaterialFor(m, uniforms));
        });
      }
      place(i, view, machinePos); const n = set.size, x = (i % 2) * n, y = (i >> 1) * n;
      rt.viewport.set(x, y, n, n); rt.scissor.set(x, y, n, n); renderer.setRenderTarget(rt); renderer.clear(true, true, false); renderer.render(scene, cams[i]);
    }
    for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1]; swapped.length = 0;
    S.calls = renderer.info.render.calls - before;
    if (dist && ready) {                                                                  // read the same depths without comparison to find how far away the blocker is
      const gl = renderer.getContext(), t = renderer.properties.get(U.uShadowMap.value).__webglTexture, info = U.uShadowInfo.value;
      const mode = (cmp, f) => { renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, cmp); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); };
      distMat.uniforms.uRange.value.set(info[0].z, info[1].z, info[2].z, info[3].z);
      mode(gl.NONE, gl.NEAREST); runPass(renderer, distMat, dist); mode(gl.COMPARE_REF_TO_TEXTURE, gl.LINEAR);
    }
    renderer.autoClear = auto; frame++;
  };
  S.refresh = () => { frame = 0; };
  S.dispose = () => { rt.depthTexture.dispose(); rt.dispose(); if (dist) dist.dispose(); };
  return S;
}
