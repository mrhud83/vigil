// Frame pipeline after the forward pass: refraction copy, ray-marched sun shafts and mist, bloom, auto exposure, lens and film curve.
import * as THREE from 'three';
import { MOBILE } from './assets.js';
import { U, GLSL_COMMON } from './lighting.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LIN = /* glsl */`uniform float uNear; uniform float uFar; float linDepth(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.quality = MOBILE ? 0 : 1;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const hf = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...hf, depthBuffer: true, samples: MOBILE ? 2 : 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.refr = new THREE.WebGLRenderTarget(4, 4, hf); this.fog = new THREE.WebGLRenderTarget(4, 4, hf); this.comp = new THREE.WebGLRenderTarget(4, 4, hf);
    this.bloom = []; for (let i = 0; i < 6; i++) this.bloom.push(new THREE.WebGLRenderTarget(4, 4, hf));
    this.lum = new THREE.WebGLRenderTarget(64, 64, { ...hf, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
    this.expA = new THREE.WebGLRenderTarget(1, 1, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.expB = this.expA.clone();
    const camU = { uNear: { value: 0.15 }, uFar: { value: 6000 } }; this.camU = camU;
    this.mCopy = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, ...camU }, vertexShader: VS,
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform highp sampler2D tD; ${LIN} void main(){ gl_FragColor = vec4(texture2D(tC, vUv).rgb, linDepth(texture2D(tD, vUv).r)); }` });
    this.mFog = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { ...U, ...camU, tD: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSteps: { value: MOBILE ? 14 : 28 }, uFrame: { value: 0 }, uDensity: { value: 1 }, uShafts: { value: 1 } }, vertexShader: VS,
      fragmentShader: /* glsl */`precision highp float; precision highp sampler3D; varying vec2 vUv;
        ${GLSL_COMMON} ${LIN}
        uniform highp sampler2D tD; uniform mat4 uInvVP; uniform vec3 uCam; uniform float uSteps; uniform float uFrame; uniform float uDensity; uniform float uShafts;
        float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
        float dens(vec3 p){ // thin haze everywhere, river mist near the water, heavy mist in the outer lagoon
          float h = max(p.y, 0.0); float base = 0.0010 * exp(-h / 60.0);
          float low = 0.0030 * exp(-h / 4.0);
          float lag = smoothstep(-90.0, -260.0, p.z) * 0.0035 * exp(-h / 30.0);
          float far = smoothstep(160.0, 520.0, length(p.xz - vec2(0.0, -40.0))) * 0.0022 * exp(-h / 90.0);
          float n = texture2D(slNoise, p.xz / 160.0 + vec2(slTime * 0.004, 0.0)).r;
          return (base + (low + lag) * (0.45 + 1.1 * n) + far) * uDensity; }
        void main(){
          float d = texture2D(tD, vUv).r; vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 dir = normalize(h.xyz / h.w - uCam);
          float tmax = d >= 1.0 ? 1400.0 : length((uInvVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0)).xyz / (uInvVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0)).w - uCam);
          float cs = dot(dir, slSunDir); float g = 0.72; float phase = (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * cs, 1.5)) + 0.035;
          vec3 sky = mix(slAmbSky, vec3(dot(slAmbSky, vec3(0.333))) * vec3(1.12, 1.0, 0.8), 0.75) * 0.15;
          // near field: jittered march against the sun shadow map
          float tN = min(tmax, 260.0); float j = ign(gl_FragCoord.xy + uFrame * 5.588); float n = uSteps; vec3 acc = vec3(0.0); float T = 1.0; float tp = 0.0;
          for (float i = 0.0; i < 40.0; i++) { if (i >= n) break; float f1 = (i + 1.0) / n; float t1 = tN * f1 * f1; float dt = t1 - tp; float t = tp + dt * j; tp = t1;
            vec3 p = uCam + dir * t; float s = dens(p); float vis = slFarShadow(p);
            vec3 L = slSunCol * phase * mix(1.0, vis, uShafts) + sky; float a = 1.0 - exp(-s * dt); acc += T * a * L; T *= 1.0 - a; }
          // far field: analytic
          if (tmax > tN) { float tm = (tN + tmax) * 0.5; vec3 p = uCam + dir * tm; float a = 1.0 - exp(-dens(p) * (tmax - tN)); acc += T * a * (slSunCol * phase + sky); T *= 1.0 - a; }
          gl_FragColor = vec4(acc, T); }` });
    this.mComp = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tF: { value: null }, uTexel: { value: new THREE.Vector2() } }, vertexShader: VS,
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tF; uniform vec2 uTexel;
        void main(){ vec4 f = texture2D(tF, vUv) * 0.25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0) * uTexel * 1.5; f += texture2D(tF, vUv + o) * 0.1875; }
          vec3 c = texture2D(tC, vUv).rgb; gl_FragColor = vec4(min(c * f.a + f.rgb, vec3(120.0)), 1.0); }` });
    this.mDown = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, uTexel: { value: new THREE.Vector2() }, uThresh: { value: 0 }, tExp: { value: null } }, vertexShader: VS,
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTexel; uniform float uThresh; uniform sampler2D tExp;
        void main(){ vec3 c = texture2D(tC, vUv).rgb * 0.25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0); c += texture2D(tC, vUv + o * uTexel).rgb * 0.125 + texture2D(tC, vUv + o * uTexel * vec2(2.0, 0.0)).rgb * 0.03125 + texture2D(tC, vUv + o * uTexel * vec2(0.0, 2.0)).rgb * 0.03125; }
          if (uThresh > 0.0) { float e = texture2D(tExp, vec2(0.5)).r; vec3 x = c * e; float l = max(x.r, max(x.g, x.b)); c *= smoothstep(uThresh, uThresh * 3.0, l); c = min(c, vec3(30.0 / max(e, 1e-3))); }
          gl_FragColor = vec4(c, 1.0); }` });
    this.mUp = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true, uniforms: { tC: { value: null }, uTexel: { value: new THREE.Vector2() }, uGain: { value: 1 } }, vertexShader: VS,
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTexel; uniform float uGain;
        void main(){ vec3 c = texture2D(tC, vUv).rgb * 4.0; c += (texture2D(tC, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tC, vUv - vec2(uTexel.x, 0.0)).rgb + texture2D(tC, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tC, vUv - vec2(0.0, uTexel.y)).rgb) * 2.0;
          c += texture2D(tC, vUv + uTexel).rgb + texture2D(tC, vUv - uTexel).rgb + texture2D(tC, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tC, vUv + uTexel * vec2(-1.0, 1.0)).rgb; gl_FragColor = vec4(c / 16.0 * uGain, 1.0); }` });
    this.mLum = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null } }, vertexShader: VS,
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tC; void main(){ vec3 c = texture2D(tC, vUv).rgb; float w = 1.0 - 0.6 * length(vUv - 0.5); gl_FragColor = vec4(log(max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4)) , w, 0.0, 1.0); }` });
    this.mExp = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tL: { value: this.lum.texture }, tPrev: { value: null }, uDt: { value: 0.016 }, uBias: { value: 1 }, uSnap: { value: 1 } }, vertexShader: VS,
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tL; uniform sampler2D tPrev; uniform float uDt; uniform float uBias; uniform float uSnap;
        void main(){ float avg = exp(textureLod(tL, vec2(0.5), 6.0).r); float target = 0.19 / pow(avg, 0.66) * uBias; target = clamp(target, 0.06, 4.0); float prev = texture2D(tPrev, vec2(0.5)).r;
          float rate = target < prev ? 2.6 : 0.9; float e = mix(prev, target, clamp(1.0 - exp(-uDt * rate), 0.0, 1.0)); if (uSnap > 0.5 || !(prev > 0.0)) e = target; gl_FragColor = vec4(e, e, e, 1.0); }` });
    this.mFinal = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { tC: { value: null }, tB: { value: null }, tExp: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uBloom: { value: 0.085 }, uLens: { value: 1 }, uSunUv: { value: new THREE.Vector3() }, uFade: { value: 1 } }, vertexShader: VS,
      fragmentShader: /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tB; uniform sampler2D tExp; uniform float uTime; uniform vec2 uRes; uniform float uBloom; uniform float uLens; uniform vec3 uSunUv; uniform float uFade;
        vec3 film(vec3 x){ return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main(){ vec2 c = vUv - 0.5; float r2 = dot(c, c); vec2 uv = 0.5 + c * (1.0 + 0.045 * uLens * r2 - 0.012 * uLens);
          float fr = 0.0035 * uLens * smoothstep(0.08, 0.5, r2);
          vec3 col = vec3(texture2D(tC, uv + c * fr).r, texture2D(tC, uv).g, texture2D(tC, uv - c * fr).b);
          vec3 bl = texture2D(tB, uv).rgb; col = mix(col, bl, uBloom) + bl * uBloom * 0.5;
          // veiling glare toward the sun when it is in or near the frame
          float asp = uRes.x / uRes.y; vec2 sd = (vUv - uSunUv.xy) * vec2(asp, 1.0); float sr = dot(sd, sd);
          col += vec3(1.0, 0.82, 0.58) * uSunUv.z * (0.05 / (1.0 + 9.0 * sr) + 0.012 / (0.02 + 60.0 * sr)) * dot(bl, vec3(0.33));
          float e = texture2D(tExp, vec2(0.5)).r; col *= e;
          col *= 1.0 - 0.55 * uLens * smoothstep(0.12, 0.72, r2);
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); float toe = 1.0 - smoothstep(0.02, 0.42, l);
          col *= mix(vec3(1.0), vec3(0.90, 1.0, 0.97), toe * 0.6);            // cool, slightly teal shade; sunlight stays warm
          col = film(col * 1.05); col = pow(col, vec3(1.0 / 2.2));
          float lum = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(vec3(lum), col, 1.10);
          float gr = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; col += gr * 0.028 * (1.0 - lum * 0.8);
          gl_FragColor = vec4(col * uFade, 1.0); }` });
    this.frame = 0; this.snap = 3;
  }
  setSize(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); this.refr.setSize(hw, hh); this.fog.setSize(hw, hh); this.comp.setSize(w, h);
    let bw = hw, bh = hh; for (const b of this.bloom) { b.setSize(Math.max(2, bw), Math.max(2, bh)); bw >>= 1; bh >>= 1; } this.mFinal.uniforms.uRes.value.set(w, h); }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  copyRefraction(camera) { this.camU.uNear.value = camera.near; this.camU.uFar.value = camera.far; const u = this.mCopy.uniforms; u.tC.value = this.main.texture; u.tD.value = this.main.depthTexture; this.pass(this.mCopy, this.refr); }
  finish(camera, dt, time, sunScreen) {
    const r = this.r, f = this.mFog.uniforms; this.frame++;
    f.tD.value = this.main.depthTexture; f.uInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); f.uCam.value.setFromMatrixPosition(camera.matrixWorld); f.uFrame.value = this.frame % 16;
    this.pass(this.mFog, this.fog);
    const c = this.mComp.uniforms; c.tC.value = this.main.texture; c.tF.value = this.fog.texture; c.uTexel.value.set(1 / this.fog.width, 1 / this.fog.height); this.pass(this.mComp, this.comp);
    // exposure
    this.mLum.uniforms.tC.value = this.comp.texture; this.pass(this.mLum, this.lum);
    const e = this.mExp.uniforms; e.tPrev.value = this.expA.texture; e.uDt.value = dt; e.uSnap.value = this.snap > 0 ? 1 : 0; if (this.snap > 0) this.snap--; this.pass(this.mExp, this.expB); const t = this.expA; this.expA = this.expB; this.expB = t;
    // bloom chain
    const d = this.mDown.uniforms; d.tExp.value = this.expA.texture; let src = this.comp;
    for (let i = 0; i < this.bloom.length; i++) { d.tC.value = src.texture; d.uTexel.value.set(1 / src.width, 1 / src.height); d.uThresh.value = i === 0 ? 0.85 : 0; this.pass(this.mDown, this.bloom[i]); src = this.bloom[i]; }
    const u = this.mUp.uniforms; r.autoClear = false;
    for (let i = this.bloom.length - 1; i > 0; i--) { u.tC.value = this.bloom[i].texture; u.uTexel.value.set(1 / this.bloom[i].width, 1 / this.bloom[i].height); u.uGain.value = 1.0; this.pass(this.mUp, this.bloom[i - 1]); }
    r.autoClear = true;
    const m = this.mFinal.uniforms; m.tC.value = this.comp.texture; m.tB.value = this.bloom[0].texture; m.tExp.value = this.expA.texture; m.uTime.value = time; if (sunScreen) m.uSunUv.value.copy(sunScreen);
    this.pass(this.mFinal, null);
  }
}
