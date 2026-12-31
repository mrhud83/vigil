// src/render/pass.js — full-screen passes and small helpers shared by sky, clouds and engine.
import * as THREE from 'three';

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), mesh = new THREE.Mesh(tri);
mesh.frustumCulled = false; scene.add(mesh); scene.matrixWorldAutoUpdate = false; cam.matrixWorldAutoUpdate = false;

export const FS_VERT = /* glsl */`in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const FS_HEAD = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;\nin vec2 vUv; layout(location = 0) out vec4 outColor;\n`;

// uniforms are shared by reference: pass the same {value} objects to several passes
export function makePass(name, frag, uniforms = {}, defines = {}) {
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FS_VERT, fragmentShader: FS_HEAD + frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  m.name = name; m.uniforms = uniforms; m.defines = { ...defines }; return m;
}
export function runPass(renderer, mat, target, layer = 0) {
  mesh.material = mat; renderer.setRenderTarget(target, layer); renderer.render(scene, cam);
}
export function makeRT(w, h, o = {}) {
  const t = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });
  t.texture.name = o.name || 'rt'; return t;
}
export const u = (value) => ({ value });
export function disposeAll(...l) { for (const t of l) if (t) t.dispose(); }
