// world/thopter.js — the flyer parked on the landing disc: a faceted, insect-like craft with eight blade wings swept back.
// Local frame: +z towards the nose, +x to its right, y up, origin on the ground under the cabin.
import { frame, beam, rod } from './lib.js';

// hull stations: z, then the right half of a faceted section: top half-width, shoulder half-width, belly half-width, and four heights
const ST = [
  //  z     wt    wm    wb    yt    ym    yl    yb
  [4.45, 0.30, 0.62, 0.40, 1.72, 1.56, 1.30, 1.12],
  [3.70, 0.52, 1.12, 0.70, 2.30, 1.92, 1.36, 1.00],
  [2.30, 0.68, 1.50, 0.92, 3.02, 2.20, 1.40, 0.94],
  [0.70, 0.80, 1.62, 1.02, 3.18, 2.32, 1.44, 0.94],
  [-1.30, 0.86, 1.58, 0.98, 3.12, 2.38, 1.54, 1.04],
  [-3.10, 0.62, 1.12, 0.72, 2.92, 2.34, 1.74, 1.38],
  [-4.70, 0.36, 0.62, 0.42, 2.68, 2.32, 1.96, 1.76],
  [-6.60, 0.30, 0.50, 0.32, 2.70, 2.34, 1.98, 1.80],
  [-8.90, 0.12, 0.24, 0.14, 2.86, 2.44, 2.10, 1.98],
];
const sec = (s) => { const [z, wt, wm, wb, yt, ym, yl, yb] = s; return [[0, yt, z], [wt, yt, z], [wm, ym, z], [wm * 0.97, yl, z], [wb, yb, z], [0, yb, z]]; };

export function thopter(b, lib) {
  const { MAT, GROUP, FLAG, rng, V } = lib, R = rng(77);
  b.push().translate(-3.2, 0, 1.4).rotY(-2.05);
  b.lm(0).group(GROUP.OPAQUE).flags(0);
  const mir = (p, s) => [p[0] * s, p[1], p[2]];
  // one flat panel, wound for side s
  const panel = (a, c, d, e, s) => { if (s > 0) b.quad(a, c, d, e); else b.quad(mir(c, -1), mir(a, -1), mir(e, -1), mir(d, -1)); };
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const inset = (pts, k) => { const c = pts.reduce((m, p) => V.add(m, p), [0, 0, 0]).map((v) => v / pts.length); return pts.map((p) => lerp(p, c, k)); };

  // ---- skin ---------------------------------------------------------------------------------
  for (let i = 0; i < ST.length - 1; i++) {
    const A = sec(ST[i]), B = sec(ST[i + 1]);       // A is forward of B
    for (const s of [1, -1]) for (let j = 0; j < 5; j++) {
      const glassTop = (i === 1 && j <= 1) || (i === 0 && j === 1), glassSide = (i === 2 && j === 1) || (i === 1 && j === 2 && false);
      const tone = 0.86 + 0.26 * R();
      const q = [A[j], A[j + 1], B[j + 1], B[j]];       // seen from outside on the right side: forward-inner, forward-outer, aft-outer, aft-inner
      if (glassTop || glassSide) {
        // glazing: a dark frame, the pane set into it, and the unlit cabin behind
        const pane = inset(q, 0.10), nrm = V.norm(V.cross(V.sub(q[1], q[0]), V.sub(q[3], q[0]))), back = pane.map((p) => V.sub(p, V.mul(nrm, 0.42)));
        b.mat(MAT.MACH).tint(0.9);
        for (let e = 0; e < 4; e++) panel(q[e], q[(e + 1) % 4], pane[(e + 1) % 4], pane[e], s);
        for (let e = 0; e < 4; e++) { b.mat(MAT.BLACK).tint(1); panel(pane[e], pane[(e + 1) % 4], back[(e + 1) % 4], back[e], s); }
        b.mat(MAT.BLACK).tint(1.6, 1.25, 0.7); panel(back[0], back[1], back[2], back[3], s);
        b.group(GROUP.GLASS).mat(0).tint(1.25, 1.0, 0.62).flags(FLAG.NOCAST);
        const lift = pane.map((p) => V.sub(p, V.mul(nrm, 0.02))); panel(lift[0], lift[1], lift[2], lift[3], s);
        b.group(GROUP.OPAQUE).flags(0);
      } else {
        b.mat(j === 4 ? MAT.MACH : MAT.HULL).tint(j === 4 ? 1.5 : tone, j === 4 ? 1.5 : tone * 0.985, j === 4 ? 1.5 : tone * 0.95);
        panel(q[0], q[1], q[2], q[3], s);
        // raised access plates on the big side panels
        if ((j === 2 || j === 1) && i >= 2 && i <= 5 && R() < 0.75) {
          const nrm = V.norm(V.cross(V.sub(q[1], q[0]), V.sub(q[3], q[0]))), pl = inset(q, 0.22 + 0.2 * R()).map((p) => V.add(p, V.mul(nrm, 0.018)));
          b.tint(tone * 0.9); panel(pl[0], pl[1], pl[2], pl[3], s);
        }
      }
    }
  }
  // nose cap and tail cap
  { const A = sec(ST[0]); for (const s of [1, -1]) { b.mat(MAT.HULL).tint(0.8); for (let j = 1; j < 4; j++) { const t = [A[0], A[j + 1], A[j]]; if (s > 0) b.tri(t[0], t[2], t[1]); else b.tri(mir(t[0], -1), mir(t[1], -1), mir(t[2], -1)); } }
    // chin sensor and pitot
    b.mat(MAT.MACH).tint(1.2).boxC(0, 1.18, 4.25, 0.5, 0.2, 0.5); rod(b, [0.24, 1.5, 4.4], [0.3, 1.46, 5.5], 0.018, 6, 0.008); }
  // spine ridge along the roof and the tail fin
  b.mat(MAT.HULL).tint(0.78); beam(b, [0, 3.2, 0.9], [0, 3.14, -1.4], 0.5, 0.22); beam(b, [0, 3.1, -1.4], [0, 2.5, -10.4], 0.16, 0.12);
  for (const s of [1, -1]) { b.mat(MAT.HULL).tint(0.9); const f = [[0.1 * s, 2.34, -9.2], [1.5 * s, 2.5, -10.9], [1.5 * s, 2.5, -11.3], [0.1 * s, 2.34, -10.6]]; b.quad(f[0], f[1], f[2], f[3]); b.quad(f[1], f[0], f[3], f[2]); }
  { const f = [[0, 2.4, -9.4], [0, 3.5, -11.0], [0, 3.5, -11.35], [0, 2.4, -10.6]]; b.quad(f[0], f[1], f[2], f[3]); b.quad(f[1], f[0], f[3], f[2]); }

  // ---- engine deck: intakes, exhaust boxes, hubs ------------------------------------------------
  for (const s of [1, -1]) {
    b.mat(MAT.MACH).tint(1.1); b.boxC(1.18 * s, 2.72, -0.4, 0.7, 0.62, 2.9);                  // nacelle
    b.mat(MAT.BLACK).tint(1); b.boxC(1.2 * s, 2.74, 1.07, 0.52, 0.44, 0.06);                    // intake mouth
    b.mat(MAT.HULL).tint(0.7); for (let k = 0; k < 5; k++) b.boxC(1.56 * s, 2.72, -1.5 + k * 0.42, 0.06, 0.5, 0.2);   // cooling fins
    b.mat(MAT.MACH).tint(0.8); b.boxC(1.0 * s, 2.5, -2.4, 0.5, 0.5, 1.2); b.mat(MAT.BLACK).boxC(1.0 * s, 2.5, -3.02, 0.36, 0.36, 0.06);   // exhaust
    // side sponson with a recessed step and grab rail
    b.mat(MAT.HULL).tint(0.82); b.boxC(1.52 * s, 1.5, 0.4, 0.34, 0.5, 2.6); rod(b, [1.72 * s, 2.0, 1.4], [1.72 * s, 2.0, 0.2], 0.02, 6);
    b.mat(MAT.MACH).tint(1); b.boxC(1.5 * s, 1.18, 1.9, 0.5, 0.06, 0.6);
  }
  b.mat(MAT.MACH).tint(0.9); b.boxC(0, 3.3, -0.6, 1.3, 0.3, 1.9); b.mat(MAT.HULL).tint(0.7); b.boxC(0, 3.48, -0.5, 0.6, 0.12, 1.0);
  rod(b, [0.3, 3.5, -1.2], [0.36, 4.6, -1.5], 0.012, 5, 0.005); rod(b, [-0.4, 3.4, 0.4], [-0.4, 3.9, 0.3], 0.01, 5, 0.004);

  // ---- wings: four each side, hinged at the shoulder and folded back along the tail -------------------
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const hub = [1.22 * s, 3.04 + (k % 2) * 0.16, 0.55 - k * 0.62];
    const yaw = (5 + k * 4.8 + R() * 1.2) * Math.PI / 180, droop = (1.6 - k * 1.7) * Math.PI / 180;   // fanned: the rear blades stand higher and wider
    const dir = V.norm([Math.sin(yaw) * s, -Math.sin(droop), -Math.cos(yaw)]);
    const side = V.norm(V.cross([0, 1, 0], dir)), upv = V.cross(dir, side);
    const at = (t, u = 0, v = 0) => V.add(V.add(V.add(hub, V.mul(dir, t)), V.mul(side, u)), V.mul(upv, v));
    b.mat(MAT.MACH).tint(1.25); b.cyl(hub[0], hub[1] - 0.14, hub[2], 0.2, 0.28, { segs: 10 });          // hub
    beam(b, at(0), at(2.1), 0.26, 0.2, upv);                                                          // root arm
    b.tint(0.8); for (let j = 0; j < 9; j++) { const t = 0.5 + j * 0.16; beam(b, at(t), at(t + 0.09), 0.34, 0.27, upv); }   // ribbed actuator sleeve
    b.tint(1.4); rod(b, at(0.3, 0.2, 0.05), at(2.0, 0.14, 0.02), 0.028, 6);                             // push rod
    // the blade: 12 m, narrow, tapered, with a spar along its leading edge
    const L = 12.4 - k * 0.5, c0 = 0.70, c1 = 0.30, th = 0.04;
    b.mat(MAT.HULL).tint(0.92 + 0.12 * R(), 0.9, 0.84);
    const N = 6;
    for (let j = 0; j < N; j++) {
      const t0 = 1.9 + (L - 1.9) * j / N, t1 = 1.9 + (L - 1.9) * (j + 1) / N, w0 = (c0 + (c1 - c0) * j / N) / 2, w1 = (c0 + (c1 - c0) * (j + 1) / N) / 2;
      const sag = (t) => -0.02 * (t / L) * (t / L) * L * 0.5;
      const ph = (0.20 + 0.06 * k) * s, cph = Math.cos(ph), sph = Math.sin(ph);   // each blade feathered, the way a resting wing hangs
      const P0 = (u, v) => at(t0, u * cph - v * sph, u * sph + v * cph + sag(t0)), P1 = (u, v) => at(t1, u * cph - v * sph, u * sph + v * cph + sag(t1));
      b.quad(P0(-w0, th), P0(w0, th), P1(w1, th), P1(-w1, th)); b.quad(P0(w0, -th), P0(-w0, -th), P1(-w1, -th), P1(w1, -th));
      b.quad(P0(w0, th), P0(w0, -th), P1(w1, -th), P1(w1, th)); b.quad(P0(-w0, -th), P0(-w0, th), P1(-w1, th), P1(-w1, -th));
      if (j === N - 1) b.quad(P1(-w1, th), P1(w1, th), P1(w1, -th), P1(-w1, -th));
    }
    b.mat(MAT.MACH).tint(1.1); beam(b, at(1.9, 0, 0.05), at(L * 0.72, 0, 0.05 - 0.02 * 0.72 * 0.72 * L * 0.5), 0.09, 0.05, upv);
  }

  // ---- legs: four jointed struts with pads ------------------------------------------------------------
  const leg = (s, zAtt, zFoot, xFoot) => {
    const hip = [0.95 * s, 1.32, zAtt], knee = [(xFoot + 0.25) * s, 1.62, zAtt + (zFoot - zAtt) * 0.55], ankle = [xFoot * s, 0.3, zFoot];
    b.mat(MAT.MACH).tint(1.0); beam(b, hip, knee, 0.2, 0.24); beam(b, knee, ankle, 0.15, 0.2);
    b.tint(1.5); b.push(); frame(b, knee, [0, 0, 1], [1, 0, 0], [0, 1, 0]); b.cyl(0, -0.16, 0, 0.17, 0.32, { segs: 10 }); b.pop();    // knee joint
    b.tint(1.9); rod(b, V.add(hip, [0.1 * s, 0.34, 0.1]), lerp(knee, ankle, 0.42), 0.035, 7); b.tint(0.9); rod(b, V.add(hip, [0.1 * s, 0.34, 0.1]), lerp(V.add(hip, [0.1 * s, 0.34, 0.1]), lerp(knee, ankle, 0.42), 0.55), 0.055, 7);   // ram and its cylinder
    rod(b, [0.7 * s, 1.1, zAtt - 0.5], lerp(hip, knee, 0.7), 0.03, 6);                                                             // brace
    b.mat(MAT.MACH).tint(0.8); b.boxC(ankle[0], 0.2, ankle[2], 0.24, 0.3, 0.24);
    b.tint(1.1); b.boxC(ankle[0], 0.05, ankle[2] + 0.08, 0.52, 0.1, 1.0); b.boxC(ankle[0], 0.12, ankle[2] + 0.5, 0.4, 0.07, 0.3);   // pad and toe
    b.mat(MAT.BLACK).tint(1); for (const h of [0.55, 0.8, 1.05]) rod(b, lerp(ankle, knee, h * 0.5), lerp(ankle, knee, h * 0.5 + 0.02), 0.11, 8);   // dust boots
  };
  for (const s of [1, -1]) { leg(s, 2.0, 2.7, 2.35); leg(s, -1.7, -2.5, 2.15); }
  // belly: hoist bay, skid plate, hoses
  b.mat(MAT.MACH).tint(0.9); b.boxC(0, 0.9, 0.3, 1.4, 0.16, 3.2); b.mat(MAT.BLACK).boxC(0, 0.86, -0.9, 0.8, 0.12, 0.9);
  // what the walker cannot pass through: the cabin, the tail and the feet
  for (let z = -4.6; z < 4.2; z += 1.1) b.collide(-1.45, 0.7, z, 1.45, 3.2, z + 1.1);
  for (let z = -10.6; z < -4.6; z += 1.0) b.collide(-0.3, 1.6, z, 0.3, 2.7, z + 1.0);
  for (const s of [1, -1]) { b.collide(2.35 * s - 0.3, 0, 2.3, 2.35 * s + 0.3, 1.5, 3.3); b.collide(2.15 * s - 0.3, 0, -2.9, 2.15 * s + 0.3, 1.5, -1.9); }
  b.pop();
}
