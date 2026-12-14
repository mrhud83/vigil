// src/player.js — a body-worn camera on a walking person.
// The world is described by floor patches (flat rects and ramps, possibly on several levels), height grids (rubble) and box colliders.
// Where there is no floor you cannot go; a patch between knee and head height is a ledge; a long drop is an edge.
// The gait runs at a fixed 120 Hz: stride-locked sway and bounce, a small heel-strike shudder, breathing, lean into turns.
const R = 0.255, STEP = 0.42, HEAD = 1.7, DROP = 1.35, H = 1 / 120;
const WALK = 1.5, JOG = 3.1, RUN = 5.6, CROUCH = 0.8, EYE = 1.66, EYE_CROUCH = 1.09;
const RING = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
// floor patch f = [x0, z0, x1, z1, ya, yb, ax, surf]; ax 3 is a disc centred (x0, z0) of radius x1
const onF = (f, x, z) => f[6] === 3 ? (x - f[0]) * (x - f[0]) + (z - f[1]) * (z - f[1]) <= f[2] * f[2] : !(x < f[0] - 1e-4 || x > f[2] + 1e-4 || z < f[1] - 1e-4 || z > f[3] + 1e-4);
const yF = (f, x, z) => f[6] === 0 || f[6] === 3 ? f[4] : f[6] === 1 ? f[4] + (f[5] - f[4]) * (x - f[0]) / (f[2] - f[0]) : f[4] + (f[5] - f[4]) * (z - f[1]) / (f[3] - f[1]);

export class Player {
  constructor(camera, meta) {
    this.cam = camera; this.floors = meta.floors || []; this.grids = meta.grids || []; this.col = meta.colliders || []; this.waters = meta.waters || [];
    this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vz = 0; this.vy = 0;
    this.yaw = 0; this.pitch = 0; this.sYaw = 0; this.sPitch = 0; this.roll = 0; this.nod = 0; this.lean = 0;
    this.eye = EYE; this.stride = 0; this.steps = 0; this.heel = 9; this.heelAmp = 0; this.breath = 0; this.exert = 0; this.t = 0; this.acc = 0;
    this.gait = 0; this.speed = 0; this.grounded = true; this.surf = 'stone'; this.levelY = 0; this.wade = 0; this.fwdSpeed = 0;
    this.motion = 0.7;      // "body movement" amount 0..1
    this.onStep = null;   // (x, z, speed, side, crouch, surface, groundY)
    this.in = { f: 0, s: 0, run: false, crouch: false };
  }
  // feet on the highest floor at or below yHint (default: ground level), looking at (tx, ty, tz)
  place(x, z, tx, ty, tz, yHint = 0.3) {
    this.x = x; this.z = z; const g = this.support(x, z, yHint); this.y = g ? g.y : 0; this.vx = this.vz = this.vy = 0;
    const dx = tx - x, dz = tz - z, dy = ty - (this.y + EYE);
    this.yaw = this.sYaw = Math.atan2(-dx, -dz); this.pitch = this.sPitch = Math.atan2(dy, Math.hypot(dx, dz)); this.roll = this.nod = 0; this.levelY = this.y; this.sync(0);
  }
  // highest walkable surface under (x, z) that the feet can reach, or null
  support(x, z, feet) {
    let y = -1e9, surf = null, level = false;
    for (const f of this.floors) {
      if (!onF(f, x, z)) continue;
      const fy = yF(f, x, z);
      if (fy <= feet + STEP && fy > y) { y = fy; surf = f[7]; level = f[6] === 0 || f[6] === 3; }
    }
    if (surf === null) return null;
    for (const h of this.grids) {
      const fx = (x - h.x0) / h.d, fz = (z - h.z0) / h.d; if (fx < 0 || fz < 0 || fx >= h.nx - 1 || fz >= h.nz - 1) continue;
      const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, o = j * h.nx + i, d = h.data;
      const gy = (d[o] * (1 - tx) + d[o + 1] * tx) * (1 - tz) + (d[o + h.nx] * (1 - tx) + d[o + h.nx + 1] * tx) * tz;
      if (gy > y + 0.03 && gy <= feet + STEP + 0.25) { y = gy; surf = h.surf || 'rubble'; level = false; }
    }
    for (const c of this.col) if (x > c[0] && x < c[2] && z > c[1] && z < c[3] && c[5] > y && c[5] <= feet + STEP) { y = c[5]; level = false; }
    return { y, surf, level };
  }
  blocked(x, z, feet) {
    const g = this.support(x, z, feet); if (!g || g.y < feet - DROP) return true;
    for (const [ox, oz] of RING) {
      const px = x + ox * R, pz = z + oz * R; let any = false;
      for (const f of this.floors) {
        if (!onF(f, px, pz)) continue;
        const fy = yF(f, px, pz);
        if (fy > feet + STEP && fy < feet + HEAD) return true;      // a ledge in the way
        if (fy <= feet + STEP && fy > feet - 12) any = true;
      }
      if (!any) return true;                                        // nothing to stand on: a wall
    }
    for (const c of this.col) if (x > c[0] - R && x < c[2] + R && z > c[1] - R && z < c[3] + R && c[5] > feet + STEP && c[4] < feet + HEAD) return true;
    for (const h of this.grids) {                                   // rubble too steep to climb
      const fx = (x - h.x0) / h.d, fz = (z - h.z0) / h.d; if (fx < 0 || fz < 0 || fx >= h.nx - 1 || fz >= h.nz - 1) continue;
      const gy = h.data[Math.round(fz) * h.nx + Math.round(fx)]; if (gy > feet + STEP + 0.25 && gy < feet + HEAD) return true;
    }
    return false;
  }
  waterAt(x, z, feet) { for (const w of this.waters) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && feet < w.y + 0.005) return w; return null; }

  step(h) {
    const inp = this.in; let f = inp.f, s = inp.s; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const w = this.waterAt(this.x, this.z, this.y), depth = w ? w.y - this.y : 0; this.wade += ((w ? Math.min(1, depth / 0.5) : 0) - this.wade) * damp(6, h);
    const loose = this.surf === 'rubble' || this.surf === 'gravel' ? 0.82 : 1;
    const top = (inp.crouch ? CROUCH : inp.run ? RUN : inp.slow ? WALK : JOG) * (1 - 0.42 * this.wade) * loose;
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), tx = (-sn * f + cs * s) * top, tz = (-cs * f - sn * s) * top;
    const k = damp(l > 0.01 ? 10.4 : 13, h), ovx = this.vx, ovz = this.vz;
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
    const nx = this.x + this.vx * h, nz = this.z + this.vz * h;
    if (!this.blocked(nx, this.z, this.y)) this.x = nx; else this.vx = 0;
    if (!this.blocked(this.x, nz, this.y)) this.z = nz; else this.vz = 0;
    const g = this.support(this.x, this.z, this.y) || { y: this.y, surf: this.surf, level: false };
    if (this.y > g.y + 0.03) {                                      // falling
      this.vy -= 9.8 * h; this.y += this.vy * h; this.grounded = false;
      if (this.y <= g.y) { this.y = g.y; if (this.vy < -1.6) this.footfall(Math.min(1, -this.vy / 4), inp.crouch, g); this.vy = 0; this.grounded = true; }
    } else { this.y += (g.y - this.y) * damp(22, h); this.vy = 0; this.grounded = true; }
    this.surf = this.waterAt(this.x, this.z, this.y + 0.01) ? 'water' : g.surf; if (g.level && g.surf !== 'water' && this.grounded) this.levelY = g.y;
    const sp = Math.hypot(this.vx, this.vz); this.speed = sp;
    // forward / sideways speed in the body frame: nod and lean
    const fwd = -sn * this.vx - cs * this.vz, side = cs * this.vx - sn * this.vz, acc = (fwd - this.fwdSpeed) / h; this.fwdSpeed = fwd;
    this.nod += (Math.max(-0.02, Math.min(0.02, -acc * 0.0032)) - this.nod) * damp(7, h);
    this.lean = side / WALK;
    // stride
    this.gait += (Math.min(1.5, sp / WALK) - this.gait) * damp(8, h);
    if (this.grounded && sp > 0.05) {
      const len = (0.48 + 0.17 * sp) * (inp.crouch ? 0.86 : 1) * (1 + 0.05 * Math.sin(this.steps * 2.4));
      const before = Math.floor(this.stride / Math.PI); this.stride += sp * h / len * Math.PI;
      if (Math.floor(this.stride / Math.PI) !== before && sp > 0.3) this.footfall(Math.min(1, 0.22 + sp / 3.4 * 0.75) * (inp.crouch ? 0.5 : 1), inp.crouch, g);
    }
    this.heel += h;
    this.exert += ((inp.run && sp > 3.6 ? 1 : sp > 2 ? 0.5 : sp > 0.5 ? 0.22 : 0) - this.exert) * damp(this.exert < 0.3 && !inp.run ? 0.25 : 0.4, h);
    this.breath += h * (1.39 + 1.07 * this.exert);
    this.eye += ((inp.crouch ? EYE_CROUCH : EYE) - this.eye) * damp(8.5, h);
    void ovx; void ovz;
  }
  footfall(strength, crouch, g) {
    this.steps++; this.heel = 0; this.heelAmp = strength;
    if (this.onStep) this.onStep(this.x, this.z, this.speed, this.steps & 1, crouch, this.surf, g.y, strength);
  }

  // input: { f, s (−1..1), run, crouch, dyaw, dpitch }
  update(dt, inp) {
    this.t += dt; this.in = inp;
    this.yaw += inp.dyaw; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + inp.dpitch));
    const prevYaw = this.sYaw, k = damp(65, dt);
    this.sYaw += (this.yaw - this.sYaw) * k; this.sPitch += (this.pitch - this.sPitch) * k;
    this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= H) { this.step(H); this.acc -= H; }
    const yawRate = (this.sYaw - prevYaw) / Math.max(dt, 1e-4);
    const rollT = Math.max(-0.028, Math.min(0.028, 0.006 * yawRate - 0.009 * this.lean)) * this.motion;
    this.roll += (rollT - this.roll) * damp(9.5, dt);
    this.sync(dt);
  }
  sync() {
    const m = this.motion, run = Math.min(1, Math.max(0, this.gait - 1) * 2), a = Math.min(1, this.gait) * m * (1 - 0.55 * run), c = this.stride, t = this.t;   // a runner's head is held steadier than a walker's
    const lat = (0.021 * Math.sin(c + 0.36) + 0.0027 * Math.sin(3 * c)) * a;
    let vert = -0.021 * Math.cos(2 * c - 0.65) * a;
    vert += -0.0075 * this.heelAmp * m * Math.sin(this.heel * (41 + 4 * this.heelAmp)) * Math.exp(-this.heel * 19);
    const br = Math.sin(this.breath), ex = 1 + 1.6 * this.exert;
    vert += 0.0042 * br * ex * m;
    // slow postural drift: a body is never perfectly still
    const dYaw = (Math.sin(t * 0.61) * 0.6 + Math.sin(t * 1.27 + 1.3) * 0.4) * 0.0042 * m + 0.0016 * Math.sin(c + 1.2) * a;
    const dPitch = (Math.sin(t * 0.47 + 0.7) * 0.6 + Math.sin(t * 1.03) * 0.4) * 0.0036 * m + 0.0022 * Math.sin(2 * c + 0.4) * a + 0.0026 * Math.sin(this.breath - 0.6) * ex * m + this.nod * m;
    let dRoll = 0.0045 * Math.sin(c + 0.2) * a + (Math.sin(t * 0.38 + 2.1)) * 0.0016 * m;
    const tr = (0.00042 + 0.0006 * Math.min(1, this.gait) + 0.0022 * this.heelAmp * Math.exp(-this.heel * 14)) * m;
    const tY = (Math.sin(t * 53.1) * 0.5 + Math.sin(t * 71.7 + 1.9) * 0.3 + Math.sin(t * 29.3 + 0.4) * 0.6) * tr;
    const tP = (Math.sin(t * 47.3 + 2.2) * 0.5 + Math.sin(t * 83.9) * 0.3 + Math.sin(t * 33.1 + 4.1) * 0.6) * tr;
    dRoll += Math.sin(t * 41.9 + 0.8) * 0.5 * tr;
    const sn = Math.sin(this.sYaw), cs = Math.cos(this.sYaw), cam = this.cam;
    cam.position.set(this.x + cs * lat, this.y + this.eye + vert, this.z - sn * lat);
    cam.rotation.order = 'YXZ'; cam.rotation.set(this.sPitch + dPitch + tP, this.sYaw + dYaw + tY, this.roll + dRoll);
  }
}
