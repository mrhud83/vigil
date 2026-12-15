import * as THREE from '../vendor/three.module.min.js';

const sculpture = /^(?:lion_head|marble_bust_01|greek_slave|forearm_hand|horse_head|bull_head|gothic_statue|horse_statue_01)\//;
const maxFaces = 28000;

// Refine the coarsest curves on stone scans in the existing bake. Shared smooth
// edges can round outward or inward. Boundaries and fracture seams stay in place.
export const isStoneScan = ({ tex }) => sculpture.test(tex);

export function refineSculpture(geometry, slots) {
  if (!geometry || !slots?.some(isStoneScan)) return null;
  const stone = slots.map(isStoneScan);
  const { position, aNrm, aMT } = geometry.attributes;
  const pos = position.array, normal = aNrm.array, material = aMT.array;
  const indices = geometry.index.array;
  const faces = [], ranges = [];
  const edgeLengthSq = (a, b) => {
    const i = a * 3, j = b * 3;
    return (pos[i] - pos[j]) ** 2 + (pos[i + 1] - pos[j + 1]) ** 2 + (pos[i + 2] - pos[j + 2]) ** 2;
  };
  for (const { zone, start, count } of geometry.userData.ranges) {
    const first = faces.length;
    const budget = Math.floor(maxFaces / geometry.userData.ranges.length);
    for (let i = start; i < start + count && faces.length - first < budget; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const mat = material[a * 4];
      if (!stone[mat - 128] || mat !== material[b * 4] || mat !== material[c * 4]) continue;
      if (Math.max(edgeLengthSq(a, b), edgeLengthSq(b, c), edgeLengthSq(c, a)) < 0.065 ** 2) continue;
      faces.push(i);
    }
    if (faces.length > first) ranges.push({ zone, start: first * 12, count: (faces.length - first) * 12 });
  }
  if (!faces.length) return null;
  const edgeKey = (a, b) => Math.min(a, b) * position.count + Math.max(a, b);
  const edges = new Map();
  for (const i of faces) {
    const ids = indices.subarray(i, i + 3);
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(ids[k], ids[(k + 1) % 3]);
      edges.set(key, (edges.get(key) || 0) + 1);
    }
  }

  const refined = new THREE.BufferGeometry();
  const attributes = Object.entries(geometry.attributes).map(([name, attr]) => {
    const values = new attr.array.constructor(faces.length * 6 * attr.itemSize);
    const output = attr.isFloat16BufferAttribute
      ? new THREE.Float16BufferAttribute(values, attr.itemSize)
      : new THREE.BufferAttribute(values, attr.itemSize, attr.normalized);
    refined.setAttribute(name, output);
    return [attr, output.array];
  });
  const refinedPos = refined.attributes.position.array;
  const getNormal = (out, i) => out.fromArray(normal, i * 4).normalize();
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), na = new THREE.Vector3(), nb = new THREE.Vector3();
  const chord = new THREE.Vector3(), offset = new THREE.Vector3();
  function roundEdge(a, b, dst) {
    if (edges.get(edgeKey(a, b)) !== 2) return;
    getNormal(na, a);
    getNormal(nb, b);
    if (na.dot(nb) < 0.58) return;
    chord.subVectors(pb.fromArray(pos, b * 3), pa.fromArray(pos, a * 3));
    offset.copy(nb).multiplyScalar(nb.dot(chord)).addScaledVector(na, -na.dot(chord)).multiplyScalar(0.16);
    offset.clampLength(0, Math.min(0.018, chord.length() * 0.12));
    for (let axis = 0; axis < 3; axis++) refinedPos[dst * 3 + axis] += offset.getComponent(axis);
  }
  const refinedIndex = new Uint32Array(faces.length * 12);
  const triangles = [0, 3, 5, 3, 1, 4, 5, 4, 2, 3, 4, 5];
  faces.forEach((i, face) => {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const base = face * 6;
    for (const [attr, out] of attributes) {
      const size = attr.itemSize, raw = attr.array;
      const fromHalf = THREE.DataUtils.fromHalfFloat, toHalf = THREE.DataUtils.toHalfFloat;
      const mid = attr.isFloat16BufferAttribute
        ? (x, y) => toHalf((fromHalf(x) + fromHalf(y)) * 0.5)
        : raw instanceof Float32Array ? (x, y) => (x + y) * 0.5 : (x, y) => Math.round((x + y) * 0.5);
      for (let axis = 0; axis < size; axis++) {
        const value = (v) => raw[v * size + axis];
        const av = value(a), bv = value(b), cv = value(c);
        for (const [k, v] of [av, bv, cv, mid(av, bv), mid(bv, cv), mid(cv, av)].entries()) out[(base + k) * size + axis] = v;
      }
    }
    roundEdge(a, b, base + 3);
    roundEdge(b, c, base + 4);
    roundEdge(c, a, base + 5);
    triangles.forEach((v, k) => { refinedIndex[face * 12 + k] = base + v; });
    // Keep the existing index offsets and draw ranges intact.
    indices[i + 1] = indices[i + 2] = a;
  });
  refined.setIndex(new THREE.BufferAttribute(refinedIndex, 1));
  refined.userData.ranges = ranges;
  return refined;
}
