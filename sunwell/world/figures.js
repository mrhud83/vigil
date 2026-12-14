// world/figures.js — people, for scale: robed and wrapped against the sand, standing still.
// Each is 1.72–1.84 m tall. Built from rings so the cloth has folds; smooth normals; lit per vertex.
export function figure(b, lib, x, y, z, yaw, o = {}) {
  const { MAT, rng, V } = lib, R = rng(o.seed || 1), ht = o.h || 1.78, k = ht / 1.78;
  const cloth = (o.cloth || [0.46, 0.40, 0.31]).map((v) => v * 0.5), dark = o.dark || [0.20, 0.17, 0.14];
  b.push().translate(x, y, z).rotY(yaw).scale(k);
  b.lm(0).mat(MAT.FABRIC);
  const ph = R() * 6.28, lean = (R() - 0.5) * 0.05, stride = o.stride || 0;
  // robe: radius by height, elliptical at the shoulders, deep folds at the hem
  const prof = [[0.05, 0.30, 0.30, 1.0], [0.32, 0.27, 0.27, 0.8], [0.70, 0.235, 0.22, 0.55], [1.00, 0.215, 0.18, 0.35], [1.22, 0.215, 0.165, 0.22], [1.40, 0.245, 0.155, 0.12], [1.47, 0.20, 0.14, 0.06], [1.52, 0.085, 0.085, 0.0]];
  const S = (h, a) => {
    let i = 0; while (i < prof.length - 2 && h > prof[i + 1][0]) i++;
    const p = prof[i], q = prof[i + 1], t = Math.max(0, Math.min(1, (h - p[0]) / (q[0] - p[0]))), u = t * t * (3 - 2 * t);
    const rx = p[1] + (q[1] - p[1]) * u, rz = p[2] + (q[2] - p[2]) * u, f = p[3] + (q[3] - p[3]) * u;
    const fold = 1 + f * (0.085 * Math.sin(7 * a + ph) + 0.05 * Math.sin(11 * a + ph * 2.1) + 0.03 * Math.sin(3 * a + ph * 0.7));
    return [Math.cos(a) * rx * fold + lean * h, h, Math.sin(a) * rz * fold + stride * (1 - h / 1.5) * 0.12];
  };
  const NA = 28, NH = 22, e = 0.01;
  const N = (h, a) => { const du = V.sub(S(h, a + e), S(h, a - e)), dv = V.sub(S(Math.min(1.52, h + e), a), S(Math.max(0.05, h - e), a)); return V.norm(V.cross(dv, du)); };
  for (let j = 0; j < NH; j++) for (let i = 0; i < NA; i++) {
    const h0 = 0.05 + (1.52 - 0.05) * j / NH, h1 = 0.05 + (1.52 - 0.05) * (j + 1) / NH, a0 = i / NA * Math.PI * 2, a1 = (i + 1) / NA * Math.PI * 2;
    const tn = 0.9 + 0.2 * (0.5 + 0.5 * Math.sin(a0 * 7 + ph)); b.tint(cloth[0] * tn * 2, cloth[1] * tn * 2, cloth[2] * tn * 2);
    b.quad(S(h0, a1), S(h0, a0), S(h1, a0), S(h1, a1), null, [N(h0, a1), N(h0, a0), N(h1, a0), N(h1, a1)]);
  }
  // head wrapped in cloth, a dark band at the eyes; a hood fold behind
  b.tint(cloth[0] * 1.8, cloth[1] * 1.8, cloth[2] * 1.8); b.blob(lean * 1.6, 1.635, 0.01, 0.098, 0.125, 0.112, { segs: 12, jitter: 0.03, flat: false, seed: 3 });
  b.tint(dark[0] * 2, dark[1] * 2, dark[2] * 2); b.blob(lean * 1.6, 1.655, 0.062, 0.078, 0.022, 0.06, { segs: 8, jitter: 0, flat: false });
  b.tint(cloth[0] * 1.6, cloth[1] * 1.6, cloth[2] * 1.6); b.blob(lean * 1.5, 1.52, -0.05, 0.15, 0.085, 0.13, { segs: 10, jitter: 0.08, flat: false, seed: 5 });
  // arms in sleeves, hands
  for (const s of [1, -1]) {
    const sw = (o.arms ?? 0.3) * s, el = [0.275 * s + lean * 1.2, 1.12, 0.03 - sw * 0.1], wr = [0.265 * s + lean, 0.86, 0.10 + sw * 0.12];
    b.tint(cloth[0] * 1.9, cloth[1] * 1.9, cloth[2] * 1.9); b.tube([[0.215 * s + lean * 1.4, 1.41, 0], el, wr], (t) => 0.062 - 0.012 * t, { segs: 7 });
    b.tint(dark[0] * 2.4, dark[1] * 2.1, dark[2] * 1.9); b.blob(wr[0], wr[1] - 0.06, wr[2] + 0.01, 0.036, 0.055, 0.03, { segs: 6, jitter: 0.05, flat: false });
  }
  // boots under the hem
  b.mat(MAT.BLACK).tint(2.4, 2.0, 1.6);
  for (const s of [1, -1]) b.boxC(0.1 * s, 0.045, 0.07 + s * stride * 0.2, 0.1, 0.09, 0.27);
  // a satchel or a slung pack on some
  if (o.pack) { b.mat(MAT.FABRIC).tint(dark[0] * 2.6, dark[1] * 2.6, dark[2] * 2.6); b.boxC(0, 1.18, -0.2, 0.3, 0.42, 0.14); }
  b.pop();
  b.collide(x - 0.25, y, z - 0.25, x + 0.25, y + 1.8, z + 0.25);
}

export function figures(b, lib) {
  const Y = lib.H.Y_FLOOR;
  // two of the crew walking out to the flyer, one waiting at it; a lone watcher at the edge of the light; two small against the far wall
  figure(b, lib, 9.2, 0, -6.4, 2.4, { seed: 11, h: 1.80, stride: 1, pack: true });
  figure(b, lib, 11.6, 0, -8.3, 2.5, { seed: 12, h: 1.72, stride: -1, cloth: [0.40, 0.36, 0.30] });
  figure(b, lib, -0.6, 0, 6.4, -0.6, { seed: 13, h: 1.84, cloth: [0.34, 0.30, 0.25], arms: 0.1 });
  figure(b, lib, -30.6, Y, 24.5, 2.2, { seed: 14, h: 1.76, cloth: [0.30, 0.27, 0.23] });
  figure(b, lib, 40.5, Y, 41.5, -2.3, { seed: 15, h: 1.78, cloth: [0.36, 0.32, 0.27] });
  figure(b, lib, 42.0, Y, 40.9, -2.0, { seed: 16, h: 1.70, cloth: [0.42, 0.37, 0.30], pack: true });
}
