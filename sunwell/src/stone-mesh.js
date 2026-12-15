// All static stone participates in the same depth, shadow, reflection and colour passes.
import * as THREE from '../vendor/three.module.min.js';

export function stoneMesh(positions, normals, uvs, materialTints, indices, irradiance) {
  const count = positions.length / 3;
  const light = new Uint16Array(count * 4);
  const fill = irradiance.map(THREE.DataUtils.toHalfFloat);
  for (let i = 0; i < count; i++) light.set(fill, 4*i);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aNrm', new THREE.Int8BufferAttribute(normals, 4, true));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('aMT', new THREE.Uint8BufferAttribute(materialTints, 4));
  geometry.setAttribute('aLM', new THREE.Float32BufferAttribute(new Float32Array(count*2).fill(-1), 2));
  geometry.setAttribute('aLight', new THREE.Float16BufferAttribute(light, 4));
  geometry.setAttribute('aLdir', new THREE.Int8BufferAttribute(new Int8Array(count*4), 4, true));
  geometry.setIndex(new THREE.Uint32BufferAttribute(indices, 1));
  geometry.userData.materialGroup = 'opaque';
  geometry.userData.ranges = [{ zone: 0, start: 0, count: indices.length }];
  return geometry;
}
