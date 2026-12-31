// src/render/engine.js — the camera and everything between the scene and the screen.
//   sky tables -> cloud shadow + clouds -> sun shadow cascades -> scene (HDR, MSAA) + sky -> ambient occlusion -> temporal resolve through the lens curve
//   -> depth of field / shutter blur -> bloom -> light meter -> film.
// Film recording (quality `cine`): accumBegin(); { render(dt); accumAdd(); } x n; await accumRead(). Averaging is done in linear light before the film curve.
import * as THREE from 'three';
import { createSky } from './sky.js';
import { createClouds } from './clouds.js';
import { createShadows, SHADOW_LAYER } from './shadows.js';
import { patchMaterial, litShader, refreshMaterials } from './material.js';
import { makePass, runPass, makeRT, u } from './pass.js';
import * as G from './post.js';

export const QUALITY = {
  low:    { mp: 1.3, dpr: 1.5, scale: 1.0, min: 0.6, msaa: 4, taa: false, ao: false, taps: 4, pcss: false, dof: 0, blur: 0, wide: 1.0, mips: 5, dyn: true },
  medium: { mp: 2.3, dpr: 1.75, scale: 0.9, min: 0.55, msaa: 0, taa: true, ao: false, taps: 5, pcss: false, dof: 0, blur: 0, wide: 1.05, mips: 6, dyn: true },
  high:   { mp: 4.2, dpr: 2, scale: 0.9, min: 0.5, msaa: 2, taa: true, ao: true, taps: 7, pcss: true, dof: 16, blur: 6, wide: 1.2, mips: 6, dyn: true },
  ultra:  { mp: 8.4, dpr: 2, scale: 1.0, min: 0.6, msaa: 4, taa: true, ao: true, taps: 10, pcss: true, dof: 28, blur: 8, wide: 1.35, mips: 7, dyn: true },
  cine:   { mp: 40, dpr: 2, scale: 1.0, min: 1, msaa: 4, taa: true, ao: true, taps: 16, pcss: true, dof: 48, blur: 12, wide: 1.7, mips: 8, dyn: false },
};
const FAR = 60000, V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4, M4 = THREE.Matrix4;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// colour of a light of k kelvin in linear sRGB, green = 1
function kelvin(k) { const t = k / 100, s = (x) => Math.pow(clamp(x, 0, 255) / 255, 2.2); const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332), g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755), b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; const c = [s(r), s(g), s(b)]; return c.map((x) => x / c[1]); }

export function createEngine({ canvas, quality = 'high', sky = null, still = false, forceLogDepth = false } = {}) {
  if (!QUALITY[quality]) quality = 'high';
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('WebGL 2 is not available');
  const canReverse = !forceLogDepth && !!probe.getExtension('EXT_clip_control'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', reversedDepthBuffer: canReverse, logarithmicDepthBuffer: !canReverse, preserveDrawingBuffer: still });
  const gl = renderer.getContext(), reversed = !!renderer.capabilities.reversedDepthBuffer; renderer.autoClear = false; renderer.info.autoReset = false; renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.NoToneMapping; renderer.debug.checkShaderErrors = true;
  const floatLinear = !!gl.getExtension('OES_texture_float_linear'), timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, FAR); camera.rotation.order = 'YXZ'; if (reversed) camera._reversedDepth = true; scene.add(camera);
  const shared = { uFrameJit: u(new V4()), uPixelTan: u(0.001) }, uniforms = { shared, defines: {}, materials: new Set() };
  const E = { renderer, scene, camera, sky: null, quality, time: 0, frame: 0, jitter: true, lens: 'chase', vibration: new V2(), vibrationHz: 0, fade: 1, uniforms: shared, defines: uniforms.defines, exposure: { ev: 0 }, machine: null, shutter: 0.35, dynamic: true };
  E.stats = { gpuMs: 0, cpuMs: 0, frameMs: 0, scale: 1, calls: 0, triangles: 0, shadowCalls: 0, width: 0, height: 0, bufferWidth: 0, bufferHeight: 0, passes: {}, timer: !!timer };
  let q, shadows, clouds, own = null, film = null, outW = 0, outH = 0, cssW = 0, cssH = 0, bufW = 0, bufH = 0, scale = 1, T = {}, hist = 0, keep = false, seq = 0, accum = null, resW = 0, resH = 0;

  // ---- lens: half extents on the lens plane; bend 0.25 = stereographic wide lens
  const lensO = new V4(1, 1, 0, 0), lensB = new V2(1, 1); let near = 0.1, wide = false, focal = 40;
  function applyLens() {
    const asp = outW && outH ? outW / outH : 16 / 9; let rx, ry, c = 0; const f = film, mode = f?.lens ?? E.lens;
    if (mode === 'gopro') { const R = 2 * Math.tan((E.goproHalf ?? 59) * Math.PI / 360); if (asp >= 1) { rx = R; ry = R / asp; } else { ry = R; rx = R * asp; } c = 0.25; near = 0.05; wide = true; }
    else {
      const half = f ? (f.sensorMm ?? 36) / 2 / (f.focalMm ?? 35) : null; wide = false; near = f ? 0.1 : 0.25;
      if (half) { if (asp >= 1) { rx = half; ry = half / asp; } else { ry = half; rx = half * asp; } } else { ry = (asp >= 1 ? 12 : 18) / focal; rx = ry * asp; }
      c = mode === 'anamorphic' ? 0.045 : 0.006;
    }
    const k = 1 / (1 - c * (rx * rx + ry * ry)); lensO.set(rx, ry, c, 0); lensB.set(rx * k, ry * k);
    camera.near = near; camera.far = FAR; camera.fov = 2 * Math.atan(lensB.y) * 180 / Math.PI; camera.aspect = lensB.x / lensB.y; camera.zoom = 1; camera.clearViewOffset(); camera.updateProjectionMatrix();
  }
  E.setLens = (mode) => { E.lens = mode === 'gopro' ? 'gopro' : 'chase'; applyLens(); alloc(); keep = false; };
  E.setFocal = (mm) => { focal = clamp(mm, 12, 200); applyLens(); };

  // ---- uniforms of the passes
  const P = {
    uDepth: u(null), uDepthP: u(new V4(near, FAR, reversed ? 1 : 2, 0)), uLensO: u(lensO), uLensB: u(lensB), uCur: u(null), uCurSize: u(new V4()), uOutSize: u(new V4()), uJit: u(new V2()), uEx: u(0.1), uAO: u(null), uAOk: u(0), uSharpK: u(3.2),
    uHist: u(null), uReproj: u(new M4()), uReprojM: u(new M4()), uKeep: u(0), uFrameJit: shared.uFrameJit, uDof: u(new V4(10, 0, 1, 12)), uBlur: u(new V2(0, 40)), uTex: u(null), uTexel: u(new V2()), uFirst: u(0), uPrev: u(null), uMix: u(new V4(0.5, 1, 1, 0)), uRad: u(1.6),
    uPrevE: u(null), uExpo: u(null), uMeter: u(new V4(1, 0, 0, 0)), uRate: u(new V2(1, 1)), uBloom: u(null), uFilm: u(new V4(0.03, 0.02, 0.25, 1)), uGrade: u(new V4(1.28, 1.06, 0.507, 1.02)), uWB: u(new V3(1, 1, 1)), uManual: u(new V4()), uSeed: u(0), uSharp: u(0.25), uShadeTint: u(new V3(0.985, 1.0, 1.02)), uFade: u(1), uShake: u(new V4()),
    uSum: u(null), uK: u(new V2(1, 0)),
  };
  E.post = P;
  const mAO = makePass('ao', G.aoFrag, P), mAOb = makePass('ao-blur', G.aoBlurFrag, P), mDown = makePass('bloom-down', G.bloomDownFrag, P), mUp = makePass('bloom-up', G.bloomUpFrag, P), mMeter = makePass('meter', G.meterFrag, P), mFinal = makePass('film', G.finalFrag, P), mAdd = makePass('accumulate', G.addFrag, P);
  const mTaa = makePass('resolve-history', G.resolveFrag, P, { HISTORY: 1 }), mRes = makePass('resolve', G.resolveFrag, P); let mLens = null, mLensD = null, mLensB = null;
  // ---- the sky as part of the scene, so its edges against roofs are as clean as any other edge
  const skyU = { uClouds: u(null), uRes: u(new V2()), uFarZ: u(reversed ? 0 : 1), uInvP: u(new M4()), uSpread: u(0.001), uFrameJit: shared.uFrameJit };
  const skyGeo = new THREE.BufferGeometry(); skyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const skyMesh = new THREE.Mesh(skyGeo, null); skyMesh.name = 'sky'; skyMesh.frustumCulled = false; skyMesh.renderOrder = 1e6; skyMesh.raycast = () => {}; scene.add(skyMesh);

  E.setSky = (s) => {
    if (own && own !== s) { own.dispose(); own = null; } E.sky = s; if (shadows) shadows.dispose(); if (clouds) clouds.dispose();
    const link = (o) => { for (const k in o) { if (shared[k]) { shared[k].value = o[k].value; o[k] = shared[k]; } else shared[k] = o[k]; } };       // keep the {value} objects materials already hold
    link(s.uniforms); shadows = createShadows({ renderer, quality: E.quality, reversed, sky: s }); link(shadows.uniforms); clouds = createClouds({ renderer, sky: s, quality: E.quality, shared }); link(clouds.uniforms); E.shadows = shadows; E.clouds = clouds; s.invalidate();
    if (skyMesh.material) skyMesh.material.dispose();
    skyMesh.material = new THREE.ShaderMaterial({ vertexShader: G.skyVert, fragmentShader: G.skyFrag, uniforms: Object.assign({}, s.pictureUniforms, s.uniforms, skyU), depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, toneMapped: false, fog: false }); keep = false; return s;
  };

  // ---- materials
  E.patchMaterial = (mat, opts) => patchMaterial(mat, opts, uniforms);
  E.litShader = (params) => litShader(params, uniforms);
  E.addShadowCaster = (o) => shadows.add(o); E.SHADOW_LAYER = SHADOW_LAYER;
  E.setMachine = (o) => { E.machine = o; };

  // ---- sizes and quality
  function alloc() {
    if (!outW) return; applyLens(); const k = q.scale * scale * (wide ? q.wide : 1), w = Math.max(16, Math.round(outW * k)), h = Math.max(16, Math.round(outH * k)); if (T.hdr && w === bufW && h === bufH && resW === outW && resH === outH && T.q === q) return;
    if (T.hdr) { T.hdr.depthTexture.dispose(); T.hdr.dispose(); T.ao?.dispose(); T.aoB?.dispose(); } bufW = w; bufH = h;
    const dt = new THREE.DepthTexture(w, h, THREE.FloatType); dt.minFilter = dt.magFilter = THREE.NearestFilter;
    T.hdr = makeRT(w, h, { depthBuffer: true, depthTexture: dt, samples: q.msaa, name: 'hdr', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (q.ao) { const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGFormat }; T.ao = makeRT(w >> 1, h >> 1, o); T.aoB = makeRT(w >> 1, h >> 1, o); } else T.ao = T.aoB = null;
    P.uDepth.value = dt; P.uCur.value = T.hdr.texture; P.uCurSize.value.set(w, h, 1 / w, 1 / h); P.uAO.value = T.aoB ? T.aoB.texture : null;
    if (resW !== outW || resH !== outH || T.q !== q) {
      T.h?.forEach((t) => t.dispose()); T.lens?.dispose(); T.bloom?.forEach((t) => t.dispose()); T.up?.forEach((t) => t.dispose()); dropAccum(); resW = outW; resH = outH; keep = false;
      T.h = (q.taa ? [0, 1] : [0]).map(() => makeRT(outW, outH, { name: 'history' })); T.lens = q.dof || q.blur ? makeRT(outW, outH) : null; hist = 0;
      T.bloom = []; T.up = []; let bw = outW, bh = outH; for (let i = 0; i < q.mips; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); T.bloom.push(makeRT(bw, bh)); if (i < q.mips - 1) T.up.push(makeRT(bw, bh)); }
      P.uOutSize.value.set(outW, outH, 1 / outW, 1 / outH);
    }
    if (!T.e) T.e = [0, 1].map(() => makeRT(1, 1, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); T.q = q;
    Object.assign(E.stats, { width: outW, height: outH, bufferWidth: w, bufferHeight: h, scale });
  }
  E.setSize = (w, h, dpr = 1) => { cssW = w; cssH = h; E.fixedSize = true; size(Math.round(w * dpr), Math.round(h * dpr)); };
  function size(w, h) { w = Math.max(16, w); h = Math.max(16, h); if (w === outW && h === outH) return; outW = w; outH = h; renderer.setPixelRatio(1); renderer.setSize(w, h, false); alloc(); }
  E.resize = () => { E.fixedSize = false; cssW = canvas.clientWidth || innerWidth; cssH = canvas.clientHeight || innerHeight; const d = Math.min(devicePixelRatio || 1, q.dpr, Math.sqrt(q.mp * 1e6 / (cssW * cssH))); size(Math.round(cssW * d), Math.round(cssH * d)); };
  E.setQuality = (id) => {
    if (!QUALITY[id]) return; q = QUALITY[id]; E.quality = id; scale = 1;
    for (const k in uniforms.defines) delete uniforms.defines[k];
    if (shadows) { shadows.setQuality(id); clouds.setQuality(id); } else E.setSky(sky || (own = createSky()));
    Object.assign(uniforms.defines, { NIB_CASCADES: shadows.cascades, NIB_TAPS: q.taps }, q.pcss ? { NIB_PCSS: 1 } : {}, q.taa ? {} : { NIB_STILL: 1 }); refreshMaterials(uniforms);
    [mLens, mLensD, mLensB].forEach((m) => m?.dispose()); mLens = mLensD = mLensB = null;
    if (q.dof) { mLens = makePass('lens', G.lensFrag, P, { DOF: q.dof, BLUR: q.blur }); mLensD = makePass('lens-dof', G.lensFrag, P, { DOF: q.dof }); mLensB = makePass('lens-blur', G.lensFrag, P, { BLUR: q.blur }); }
    keep = false; if (E.fixedSize || !outW) alloc(); else E.resize();
  };

  // ---- film controls
  // focalMm, sensorMm (long side of the picture), fstop, focusM, exposureEV (stops from the standard exposure for this sun; leave out to let the meter decide), lens, grain 0..1, bloom 0..1, flat, vignette
  E.setFilm = (o) => { if (!o) { film = null; applyLens(); return; } const l = film?.lens; film = { sensorMm: 36, focalMm: 35, lens: 'spherical', ...(film || {}), ...o }; applyLens(); if (l !== film.lens) alloc(); };
  Object.defineProperty(E, 'film', { get: () => film });
  // forget the past (cut, teleport, start of a take). While filming the clock goes back too, so the same calls give the same pixels
  E.resetHistory = () => { keep = false; seq = 0; clouds.reset(); shadows.refresh(); E.expoReset = true; if (film) E.setClock(E.clockStart ?? 0); };
  E.setClock = (t) => { E.time = t; clouds.time = t; };
  E.nominalExposure = () => { const s = E.sky, L = (v) => 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z; return 1.2 * Math.PI / Math.max(1e-5, L(s.skyIrradiance) + L(s.keyColor) * (0.25 + 0.45 * Math.max(0, s.keyDir.y))); };

  // ---- timing: one pass is timed per frame, in turn
  const names = [], pending = []; let turn = 0;
  function timed(name, f) {
    if (!timer || still) return f(); let i = names.indexOf(name); if (i < 0) { names.push(name); i = names.length - 1; }
    if (i !== turn % names.length || pending.length > 8) return f(); const id = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, id); f(); gl.endQuery(timer.TIME_ELAPSED_EXT); pending.push([name, id]);
  }
  function collect() {
    while (pending.length && gl.getQueryParameter(pending[0][1], gl.QUERY_RESULT_AVAILABLE)) { const [n, id] = pending.shift(); if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(id, gl.QUERY_RESULT) / 1e6, p = E.stats.passes; p[n] = p[n] === undefined ? ms : p[n] * 0.8 + ms * 0.2; } gl.deleteQuery(id); }
    turn++; let s = 0; for (const k in E.stats.passes) s += E.stats.passes[k]; E.stats.gpuMs = s;
  }
  let slow = 0, wait = 0;
  function adapt(ms) {                                                               // resolution follows the load in steps, never oftener than every 1.5 s
    if (!q.dyn || !E.dynamic || film || accum || still || ms > 250) return; slow += (ms - slow) * 0.05; wait += ms; if (wait < 1500) return;
    const load = timer && E.stats.gpuMs > 1 ? E.stats.gpuMs : slow, goal = 15.0; let s = scale; if (load > goal * 1.12) s -= 0.1; else if (load < goal * 0.72) s += 0.1; s = clamp(Math.round(s * 10) / 10, q.min, 1); wait = 0; if (s !== scale) { scale = s; alloc(); }
  }

  // ---- one frame
  const prevView = new M4(), prevMach = new M4(), baseP = new M4(), tmp = new M4(), tmp2 = new M4(), viewer = { position: new V3(), matrixWorld: new M4(), matrixWorldInverse: new M4() }, jitT = new V2(), machPos = new V3(), side = new V3(), upv = new V3(); let lastWall = 0, findIn = 0;
  function findMachine() { let hit = null; scene.traverse((o) => { if (hit || !o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m?.userData?.nib?.machine) hit = o; }); while (hit && hit.parent && hit.parent !== scene) hit = hit.parent; E.machine = hit; }

  E.render = (dt = 0) => {
    const wall = performance.now(); if (lastWall && !accum) { E.stats.frameMs += ((wall - lastWall) - E.stats.frameMs) * 0.1; adapt(wall - lastWall); } lastWall = wall;      // statistics and live resolution only
    if (!outW) E.resize(); renderer.info.reset(); if (timer && !still) collect();
    E.time += dt; E.frame++; const s = E.sky, sub = accum ? accum.n : seq++, taa = q.taa && !accum;
    // where the shutter opens: sub-pixel shift, and when filming a point on the lens
    let jx = 0, jy = 0; const jit = E.jitter; if (Array.isArray(jit)) [jx, jy] = jit; else if (jit !== false && (taa || accum)) { const i = (accum ? sub : sub % 32) + 1; jx = halton(i, 2) - 0.5; jy = halton(i, 3) - 0.5; }
    P.uJit.value.set(jx, jy); shared.uFrameJit.value.set((sub % 64) * 5.588238, (sub % 64) * 3.12397, sub, E.time);
    applyLens(); if (camera.parent !== scene) camera.updateWorldMatrix(true, false);
    baseP.copy(camera.projectionMatrix); const F = film, ap = F && F.lens !== 'gopro' && F.fstop && F.focusM ? F.focalMm / 1000 / F.fstop : (!F && !wide && E.lens === 'chase' && E.chaseFocus ? focal / 1000 / (E.chaseStop ?? 2.8) : 0), focus = F?.focusM ?? E.chaseFocus ?? 10;
    const keepPos = camera.position.clone(); let shx = 0, shy = 0;
    if (accum && ap > 0) {                                                         // true lens blur: each sub-frame looks through another point of the aperture, turned about the plane of focus
      const a = 2 * Math.PI * ((sub * 0.7548776662466927 + 0.31) % 1), r = Math.sqrt((sub * 0.5698402909980532 + 0.5) % 1) * ap * 0.5, ox = Math.cos(a) * r * (F.lens === 'anamorphic' ? 0.55 : 1), oy = Math.sin(a) * r;
      camera.updateMatrixWorld(true); side.setFromMatrixColumn(camera.matrixWorld, 0); upv.setFromMatrixColumn(camera.matrixWorld, 1); camera.position.addScaledVector(side, ox).addScaledVector(upv, oy); shx = ox / (focus * lensB.x); shy = oy / (focus * lensB.y);
    }
    camera.projectionMatrix.elements[8] -= 2 * jx / bufW + shx; camera.projectionMatrix.elements[9] -= 2 * jy / bufH + shy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; camera.matrixWorldAutoUpdate = false; camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    if (!E.machine && findIn-- <= 0) { findMachine(); findIn = 90; } const mach = E.machine; if (mach) machPos.setFromMatrixPosition(mach.matrixWorld);
    viewer.position.setFromMatrixPosition(camera.matrixWorld); viewer.matrixWorld.copy(camera.matrixWorld); viewer.matrixWorldInverse.copy(camera.matrixWorldInverse);
    const pxTan = 2 * lensB.y / bufH; shared.uPixelTan.value = Math.max(pxTan, 2 * lensO.y / outH); skyU.uSpread.value = pxTan; skyU.uRes.value.set(bufW, bufH); skyU.uInvP.value.copy(camera.projectionMatrixInverse); P.uDepthP.value.set(near, FAR, reversed ? 1 : 2, 0);

    timed('sky', () => { s.renderTables(renderer, viewer); clouds.render(viewer, lensB, jitT.set((-2 * jx / bufW - shx) * lensB.x, (-2 * jy / bufH - shy) * lensB.y), bufW, bufH, dt, !!accum); }); skyU.uClouds.value = clouds.view.value;
    timed('shadows', () => shadows.render(scene, camera, mach ? machPos : null, uniforms)); E.stats.shadowCalls = shadows.calls;
    timed('scene', () => { renderer.setRenderTarget(T.hdr); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false); renderer.render(scene, camera); });
    const nom = E.nominalExposure(); P.uEx.value = nom;
    if (q.ao) timed('ao', () => { P.uTexel.value.set(2 / bufW, 2 / bufH); runPass(renderer, mAO, T.ao); P.uTex.value = T.ao.texture; runPass(renderer, mAOb, T.aoB); }); P.uAOk.value = q.ao ? 0.85 : 0;

    // motion since the last frame, camera space to camera space
    P.uReproj.value.multiplyMatrices(prevView, camera.matrixWorld);
    if (mach) { tmp2.copy(mach.matrixWorld).invert(); P.uReprojM.value.copy(prevView).multiply(prevMach).multiply(tmp2).multiply(camera.matrixWorld); } else P.uReprojM.value.copy(P.uReproj.value);
    let out; const o = hist; hist = taa ? 1 - hist : 0;
    timed('resolve', () => { P.uSharpK.value = taa ? 2.6 : 3.2; P.uKeep.value = keep && taa ? 0.93 : 0; if (taa) P.uHist.value = T.h[o].texture; runPass(renderer, taa ? mTaa : mRes, T.h[hist]); }); out = T.h[hist];
    // depth of field: full circle in live view, only the gaps between lens points when filming
    let dof = q.dof && ap > 0; const blur = q.blur && !accum && keep && dt > 0 && E.shutter > 0;
    if (dof) { const k = accum ? 1.35 / Math.sqrt(accum.samples) : 1, px = ap * 0.5 / lensO.y * k, max = Math.min(outH * 0.05, 64); P.uDof.value.set(focus, px, F?.lens === 'anamorphic' ? 0.55 : 1, max); if (px * (1 / focus) * outH * 0.5 < 0.4 && accum) dof = false; }
    if (dof || blur) timed('lens', () => { P.uBlur.value.set(blur ? E.shutter : 0, outH * 0.035); P.uTex.value = out.texture; runPass(renderer, dof && blur ? mLens : dof ? mLensD : mLensB, T.lens); out = T.lens; });
    prevView.copy(camera.matrixWorldInverse); if (mach) prevMach.copy(mach.matrixWorld); keep = true; T.out = out;

    camera.position.copy(keepPos); camera.projectionMatrix.copy(baseP); camera.projectionMatrixInverse.copy(baseP).invert(); scene.matrixWorldAutoUpdate = true; camera.matrixWorldAutoUpdate = true;
    if (!accum) develop(out, dt, null);
    renderer.setRenderTarget(null); E.stats.calls = renderer.info.render.calls; E.stats.triangles = renderer.info.render.triangles; E.stats.cpuMs += ((performance.now() - wall) - E.stats.cpuMs) * 0.1;
  };

  // ---- from linear light to a picture. target null = the canvas
  function develop(src, dt, target) {
    const F = film, flat = !!F?.flat, s = E.sky, p = s.preset, bl = F ? (F.bloom ?? (flat ? 0 : 0.35)) * 0.11 : wide ? 0.045 : 0.032;
    timed('bloom', () => {
      if (bl <= 0 && F?.exposureEV !== undefined) return;
      const nom = E.nominalExposure(); let from = src; for (let i = 0; i < T.bloom.length; i++) { P.uTex.value = from.texture; P.uTexel.value.set(1 / from.width, 1 / from.height); P.uFirst.value = i === 0 ? 260 / nom : 0; runPass(renderer, mDown, T.bloom[i]); from = T.bloom[i]; }
      for (let i = T.up.length - 1; i >= 0; i--) { const t = i === T.up.length - 1 ? T.bloom[i + 1] : T.up[i + 1]; P.uTex.value = t.texture; P.uPrev.value = T.bloom[i].texture; P.uTexel.value.set(1 / t.width, 1 / t.height); P.uMix.value.set(0.62, 1, 1, 0); runPass(renderer, mUp, T.up[i]); }
    });
    P.uBloom.value = T.up[0].texture; const ev = (F?.exposureEV ?? 0) + (E.exposure.ev || 0) + p.ev, nom = E.nominalExposure();
    if (F?.exposureEV !== undefined) P.uManual.value.x = nom * Math.pow(2, ev);
    else {
      P.uManual.value.x = 0; T.ei = 1 - (T.ei ?? 0); if (E.expoReset || !T.eOk) { P.uRate.value.set(1, 1); E.expoReset = false; T.eOk = true; } else P.uRate.value.set(1 - Math.exp(-dt / 0.9), 1 - Math.exp(-dt / 0.4));
      P.uTex.value = T.bloom[Math.min(3, T.bloom.length - 1)].texture; P.uPrevE.value = T.e[1 - T.ei].texture; P.uMeter.value.set(nom, ev, 0, 0); runPass(renderer, mMeter, T.e[T.ei]); P.uExpo.value = T.e[T.ei].texture;
    }
    const w = kelvin(p.wb), d = kelvin(6500), g = w.map((x, i) => d[i] / x), l = 0.2126 * g[0] + 0.7152 * g[1] + 0.0722 * g[2]; P.uWB.value.set(g[0] / l, g[1] / l, g[2] / l);
    P.uFilm.value.set(bl, F ? (F.grain ?? 0) * 0.06 : 0.013, F ? F.vignette ?? 0.18 : wide ? 0.30 : 0.18, F ? (F.lens === 'gopro' ? 1 : 0.25) : wide ? 1.0 : 0.3); P.uManual.value.y = flat ? 1 : 0; P.uManual.value.z = target ? 1 : 0;
    P.uSharp.value = flat ? 0 : q.taa ? 0.35 : 0.15; P.uSeed.value = still || F ? (E.frame % 97) / 97 : (E.frame * 0.618034) % 1; P.uFade.value = E.fade; if (F) P.uSeed.value = ((E.shotFrame ?? 0) * 0.618034) % 1;
    P.uShake.value.set(wide && !F ? E.vibration.x / outW : 0, wide && !F ? E.vibration.y / outH : 0, E.vibrationHz * 0.02 * 6.283, E.time * E.vibrationHz * 6.283);
    P.uTex.value = src.texture; timed('film', () => runPass(renderer, mFinal, target));
  }

  // ---- film accumulation
  function dropAccum() { T.sum?.forEach((t) => t.dispose()); T.avg?.dispose(); T.read?.dispose(); T.sum = T.avg = T.read = null; }
  E.accumBegin = ({ samples = 16 } = {}) => {
    if (!outW) E.resize(); if (!T.sum) { const o = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; T.sum = [makeRT(outW, outH, o), makeRT(outW, outH, o)]; T.avg = makeRT(outW, outH, { type: floatLinear ? THREE.FloatType : THREE.HalfFloatType }); T.read = makeRT(outW, outH, o); }
    accum = { n: 0, i: 0, samples }; E.shotFrame = (E.shotFrame ?? -1) + 1;
  };
  E.accumAdd = () => { if (!accum) throw new Error('accumBegin first'); const t = T.sum[1 - accum.i]; P.uTex.value = T.out.texture; P.uSum.value = T.sum[accum.i].texture; P.uK.value.set(1, accum.n ? 1 : 0); runPass(renderer, mAdd, t); accum.i = 1 - accum.i; accum.n++; renderer.setRenderTarget(null); };
  async function pixels(src, dt) {
    develop(src, dt, T.read); const w = outW, h = outH, f = new Float32Array(w * h * 4); await renderer.readRenderTargetPixelsAsync(T.read, 0, 0, w, h, f);
    const data = new Uint16Array(w * h * 4); for (let i = 0; i < f.length; i++) { const x = f[i]; data[i] = x <= 0 ? 0 : x >= 1 ? 65535 : x * 65535 + 0.5; } return { data, width: w, height: h };
  }
  // -> { data: Uint16Array RGBA, width, height }, top-left first. flat: ACEScct curve on linear sRGB primaries, exposure applied
  E.accumRead = async () => { if (!accum || !accum.n) throw new Error('nothing accumulated'); const n = accum.n; P.uTex.value = T.sum[accum.i].texture; P.uK.value.set(1 / n, 0); runPass(renderer, mAdd, T.avg); accum = null; keep = false; const r = await pixels(T.avg, 0); develop(T.avg, 0, null); renderer.setRenderTarget(null); return r; };
  E.readFrame = async () => { if (!T.read) T.read = makeRT(outW, outH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); return pixels(T.out, 0); };

  // what the meter reads now: {exposure, average, peak} (slow, for checks)
  E.meter = () => { const b = new Float32Array(4), t = T.e[T.ei ?? 0]; renderer.readRenderTargetPixels(t, 0, 0, 1, 1, b); return { exposure: b[0], average: b[1], peak: b[2], nominal: E.nominalExposure() }; };
  // stills for tools/shoot.mjs:  page calls installShoot(engine, step) then sets window.__ready = true.  step(dt) moves the page's own things
  E.installShoot = (step = () => {}) => { window.__canvas = canvas; window.__engine = E; window.__shoot = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) { step(dt); E.render(dt); } }; };
  E.dispose = () => { dropAccum(); for (const k of ['h', 'bloom', 'up', 'e']) T[k]?.forEach((t) => t.dispose()); T.hdr?.dispose(); T.lens?.dispose(); T.ao?.dispose(); T.aoB?.dispose(); shadows.dispose(); clouds.dispose(); E.sky.dispose(); renderer.dispose(); };
  E.setQuality(quality); applyLens();
  return E;
}
export function installShoot(engine, step) { engine.installShoot(step); }
