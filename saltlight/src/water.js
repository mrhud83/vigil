// The water: planar reflection, screen-space refraction with depth absorption, wind ripples that calm in shelter,
// gust patches, and a simulated wake field that follows the boat.
import * as THREE from 'three';
import { MOBILE } from './assets.js';
import { U, GLSL_COMMON } from './lighting.js';

function rippleTexture() { // tileable height field -> normal map (rg) + height (b)
  const n = 512, h = new Float32Array(n * n), R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  // a sum of many short-crested wave trains with random headings; wave numbers are integers so the tile repeats
  for (let k = 0; k < 90; k++) { const f = 3 + Math.floor(R() * R() * 60), a = R() * 6.283, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), ph = R() * 6.283, amp = 1 / Math.pow(Math.hypot(kx, ky) + 1, 1.15);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const t = (kx * i + ky * j) / n * 6.2831853 + ph; const s = Math.sin(t); h[j * n + i] += amp * (s + 0.35 * Math.sin(2 * t + 1.2)); } }
  const d = new Uint8Array(n * n * 4); let mx = 0; for (let i = 0; i < n * n; i++) mx = Math.max(mx, Math.abs(h[i]));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gx = (h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n]) / mx * 14, gy = (h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]) / mx * 14;
    const o = (j * n + i) * 4; d[o] = Math.max(0, Math.min(255, 128 + gx * 127)); d[o + 1] = Math.max(0, Math.min(255, 128 + gy * 127)); d[o + 2] = 128 + h[j * n + i] / mx * 127; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export class Water {
  constructor(renderer, collision, bounds) {
    this.r = renderer; const s = MOBILE ? 256 : 512; this.simSize = s; this.window = 64;
    const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
    this.simA = new THREE.WebGLRenderTarget(s, s, opt); this.simB = new THREE.WebGLRenderTarget(s, s, opt);
    this.center = new THREE.Vector2(0, 0); this.prevBoat = new THREE.Vector4(0, 0, 0, 0);
    this.simMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { tPrev: { value: null }, uShift: { value: new THREE.Vector2() }, uTexel: { value: 1 / s }, uBoat: { value: new THREE.Vector4() }, uBoatPrev: { value: new THREE.Vector4() }, uWin: { value: this.window }, uCenter: { value: this.center }, uDrop: { value: new THREE.Vector4(0, 0, 0, 0) }, uHull: { value: new THREE.Vector2(3.6, 1.05) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tPrev; uniform vec2 uShift; uniform float uTexel; uniform vec4 uBoat; uniform vec4 uBoatPrev; uniform float uWin; uniform vec2 uCenter; uniform vec4 uDrop; uniform vec2 uHull;
        float hull(vec2 p, vec4 b){ vec2 d = p - b.xy; float c = cos(b.z), s = sin(b.z); vec2 l = vec2(d.x * c - d.y * s, d.x * s + d.y * c);   // l.y along the keel
          float e = length(vec2(l.x / uHull.y, l.y / uHull.x)); return smoothstep(1.0, 0.55, e); }
        void main(){ vec2 uv = vUv + uShift; vec4 c = texture2D(tPrev, uv);
          float hl = texture2D(tPrev, uv - vec2(uTexel, 0.0)).r, hr = texture2D(tPrev, uv + vec2(uTexel, 0.0)).r, hd = texture2D(tPrev, uv - vec2(0.0, uTexel)).r, hu = texture2D(tPrev, uv + vec2(0.0, uTexel)).r;
          float h = c.r, v = c.g; v += (hl + hr + hd + hu - 4.0 * h) * 0.045; v *= 0.9965; h += v; h *= 0.9985;
          vec2 wp = uCenter + (vUv - 0.5) * uWin;
          float a = hull(wp, uBoat), b = hull(wp, uBoatPrev); float src = (b - a) * 0.11; h += src;
          float dd = length(wp - uDrop.xy); h -= uDrop.z * exp(-dd * dd / max(uDrop.w * uDrop.w, 1e-4));
          float foam = max(c.b * 0.988 - 0.0006, 0.0); foam = max(foam, min(1.0, abs(src) * 28.0 * uBoat.w) ); foam = max(foam, smoothstep(0.02, 0.06, abs(v)) * 0.5 * uBoat.w);
          vec2 e = min(vUv, 1.0 - vUv); float edge = smoothstep(0.0, 0.05, min(e.x, e.y)); h *= edge; v *= edge;
          if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { h = 0.0; v = 0.0; foam = 0.0; }
          gl_FragColor = vec4(h, v, foam, 1.0); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.simMat); this.quad.frustumCulled = false; this.qscene = new THREE.Scene(); this.qscene.add(this.quad); this.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // shelter map: how far the nearest wall is (ripples die in the lee of stone)
    const sn = 256, sd = new Uint8Array(sn * sn); this.shelterRect = new THREE.Vector4(bounds.x0, bounds.z0, bounds.x1 - bounds.x0, bounds.z1 - bounds.z0);
    for (let j = 0; j < sn; j++) for (let i = 0; i < sn; i++) { const x = bounds.x0 + (i + 0.5) / sn * (bounds.x1 - bounds.x0), z = bounds.z0 + (j + 0.5) / sn * (bounds.z1 - bounds.z0); sd[j * sn + i] = Math.max(0, Math.min(255, collision.dist(x, z) / 8 * 255)); }
    const shelter = new THREE.DataTexture(sd, sn, sn, THREE.RedFormat); shelter.minFilter = shelter.magFilter = THREE.LinearFilter; shelter.needsUpdate = true;
    // reflection
    this.reflScale = MOBILE ? 0.4 : 0.6; this.refl = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: 0, generateMipmaps: true });
    this.vcam = new THREE.PerspectiveCamera(); this.reflMat = new THREE.Matrix4();
    this.mat = new THREE.ShaderMaterial({ transparent: false, depthWrite: true,
      uniforms: { ...U, tRefl: { value: this.refl.texture }, tRefr: { value: null }, tNrm: { value: rippleTexture() }, tWake: { value: null }, tShelter: { value: shelter }, uShelterRect: { value: this.shelterRect },
        uReflMat: { value: this.reflMat }, uRes: { value: new THREE.Vector2(1, 1) }, uWakeC: { value: this.center }, uWakeWin: { value: this.window }, uWakeTexel: { value: 1 / s }, uWindV: { value: new THREE.Vector3(0, -1, 3) },
        uNear: { value: 0.15 }, uFar: { value: 6000 }, uCalm: { value: 1 } },
      vertexShader: 'varying vec3 vW; varying float vVZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 v = viewMatrix * w; vVZ = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: /* glsl */`precision highp float; precision highp sampler3D;
        ${GLSL_COMMON}
        uniform sampler2D tRefl; uniform sampler2D tRefr; uniform sampler2D tNrm; uniform sampler2D tWake; uniform sampler2D tShelter; uniform vec4 uShelterRect;
        uniform mat4 uReflMat; uniform vec2 uRes; uniform vec2 uWakeC; uniform float uWakeWin; uniform float uWakeTexel; uniform vec3 uWindV; uniform float uCalm;
        varying vec3 vW; varying float vVZ;
        void main(){
          vec2 p = vW.xz; vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          vec2 wd = uWindV.xy; float ws = uWindV.z; float t = slTime;
          float shelter = texture2D(tShelter, (p - uShelterRect.xy) / uShelterRect.zw).r;
          float gust = texture2D(slNoise, p / 110.0 - wd * t * 0.012).r * 0.7 + texture2D(slNoise, p / 37.0 - wd * t * 0.03).g * 0.5;
          float amp = uCalm * (0.10 + 0.9 * smoothstep(0.08, 0.9, shelter)) * (0.25 + 1.5 * smoothstep(0.35, 0.8, gust)) * (0.5 + 0.18 * ws) * 0.5;
          vec2 n = (texture2D(tNrm, p / 13.0 + wd * t * 0.021).xy - 0.5) * 0.9 + (texture2D(tNrm, p.yx / 5.1 - wd.yx * t * 0.034 + 0.3).xy - 0.5) * 0.8 + (texture2D(tNrm, p / 1.9 + wd * t * 0.07 + 0.7).xy - 0.5) * 0.55;
          n *= amp / (1.0 + dist * 0.012);
          // slow swell that is always there, even in dead calm
          n += (texture2D(tNrm, p / 41.0 + vec2(t * 0.006, -t * 0.004)).xy - 0.5) * 0.05;
          vec2 wuv = (p - uWakeC) / uWakeWin + 0.5; float foam = 0.0;
          if (wuv.x > 0.0 && wuv.y > 0.0 && wuv.x < 1.0 && wuv.y < 1.0) { float hl = texture2D(tWake, wuv - vec2(uWakeTexel, 0.0)).r, hr = texture2D(tWake, wuv + vec2(uWakeTexel, 0.0)).r, hd = texture2D(tWake, wuv - vec2(0.0, uWakeTexel)).r, hu = texture2D(tWake, wuv + vec2(0.0, uWakeTexel)).r;
            n += vec2(hr - hl, hu - hd) * 5.5; foam = texture2D(tWake, wuv).b; }
          vec3 N = normalize(vec3(-n.x, 1.0, -n.y));
          float ndv = max(dot(N, V), 0.02); float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
          vec2 suv = gl_FragCoord.xy / uRes;
          // reflection: project through the mirrored camera, pushed by the ripple
          vec4 rc = uReflMat * vec4(vW, 1.0); vec2 ruv = rc.xy / rc.w + n * vec2(0.02, 0.05) / (1.0 + dist * 0.01);
          vec3 refl = texture2D(tRefl, clamp(ruv, 0.002, 0.998), 0.6 + 2.2 * min(1.0, amp * 1.6)).rgb;
          { float rd = mix(25.0, 140.0, smoothstep(0.2, 0.9, shelter)); float fa = 1.0 - exp(-rd * 0.0022); refl = mix(refl, slSunCol * 0.05 + slAmbSky * 0.15, fa); }
          // refraction with depth absorption
          vec2 off = N.xz * 0.045 / (1.0 + dist * 0.05);
          vec4 rf = texture2D(tRefr, suv + off); if (rf.a < vVZ) rf = texture2D(tRefr, suv);
          float thick = max(rf.a - vVZ, 0.0); float pathLen = thick * (1.0 + 0.4 * (1.0 - ndv));
          vec3 trans = exp(-pathLen * vec3(1.5, 0.62, 1.0));
          float sv = slShadow(vW, vec3(0.0, 1.0, 0.0));
          vec4 pr = slProbe(vW + vec3(0.0, 0.6, 0.0), vec3(0.0, 1.0, 0.0));
          vec3 body = vec3(0.010, 0.042, 0.024) * (pr.rgb + slSunCol * sv * slSunDir.y * 0.55) * 0.3183;
          vec3 under = rf.rgb * trans + body * (1.0 - trans);
          // sun glitter
          vec3 H = normalize(V + slSunDir); float ndh = max(dot(N, H), 0.0); float rough = 0.045 + 0.05 * amp; float a2 = rough * rough; float d = ndh * ndh * (a2 - 1.0) + 1.0;
          vec3 spec = slSunCol * sv * (a2 / (3.14159 * d * d)) * 0.02 * max(dot(N, slSunDir), 0.0) * 0.25;
          vec3 col = mix(under, refl * mix(0.35, 1.0, pr.a * 0.5 + 0.5), F) + spec;
          col = mix(col, (pr.rgb + slSunCol * sv * slSunDir.y) * 0.3183 * vec3(0.82, 0.86, 0.84), clamp(foam * 0.55, 0.0, 0.6));
          col = mix(rf.rgb, col, smoothstep(0.0, 0.05, thick));       // soft shoreline instead of a hard cut
          gl_FragColor = vec4(col, 1.0); }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1).rotateX(-Math.PI / 2), this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false;
    this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    this._drop = null;
  }
  setSize(w, h) { this.refl.setSize(Math.max(4, Math.round(w * this.reflScale)), Math.max(4, Math.round(h * this.reflScale))); this.mat.uniforms.uRes.value.set(w, h); }
  drop(x, z, strength = 0.03, radius = 0.4) { this._drop = [x, z, strength, radius]; }
  /** advance the wake field; boat = {x,z,heading,speed} */
  step(boat) {
    const r = this.r, texel = this.window / this.simSize; const nx = Math.round(boat.x / texel) * texel, nz = Math.round(boat.z / texel) * texel;
    const u = this.simMat.uniforms; u.uShift.value.set((nx - this.center.x) / this.window, (nz - this.center.y) / this.window); this.center.set(nx, nz);
    u.uBoatPrev.value.copy(this.prevBoat); u.uBoat.value.set(boat.x, boat.z, boat.heading, Math.min(1, Math.abs(boat.speed) / 1.6)); this.prevBoat.copy(u.uBoat.value);
    if (this._drop) { u.uDrop.value.set(...this._drop); this._drop = null; } else u.uDrop.value.z = 0;
    u.tPrev.value = this.simA.texture; const prev = r.getRenderTarget(); r.setRenderTarget(this.simB); r.render(this.qscene, this.qcam); r.setRenderTarget(prev);
    const t = this.simA; this.simA = this.simB; this.simB = t; this.mat.uniforms.tWake.value = this.simA.texture;
  }
  /** render the mirrored scene; call with the things that should not appear hidden */
  renderReflection(scene, camera) {
    const vc = this.vcam, r = this.r; const p = camera.getWorldPosition(new THREE.Vector3()); const dir = camera.getWorldDirection(new THREE.Vector3());
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
    vc.position.set(p.x, -p.y, p.z); vc.up.set(up.x, -up.y, up.z); vc.lookAt(p.x + dir.x, -p.y - dir.y, p.z + dir.z);
    vc.fov = camera.fov; vc.aspect = camera.aspect; vc.near = camera.near; vc.far = camera.far; vc.updateProjectionMatrix(); vc.updateMatrixWorld(); vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    this.reflMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // oblique near plane at the water surface so nothing below it is drawn (Lengyel)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.04).applyMatrix4(vc.matrixWorldInverse); const cp = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), pm = vc.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(cp.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(cp.y) + pm.elements[9]) / pm.elements[5]; q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
    cp.multiplyScalar(2 / cp.dot(q)); pm.elements[2] = cp.x; pm.elements[6] = cp.y; pm.elements[10] = cp.z + 1; pm.elements[14] = cp.w;
    const prev = r.getRenderTarget(); r.setRenderTarget(this.refl); r.clear(); r.render(scene, vc); r.setRenderTarget(prev);
  }
}
