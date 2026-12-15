// Sailing model: true/apparent wind, a self-trimming lateen sail with lift and drag, keel side force and leeway,
// rudder torque that needs way on, heel as a damped spring, sculling, and sliding contact with stone.
import { vnoise, lagoonEdge } from '../world/layout.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const CL = a => { const d = a * 57.2958; return d < 22 ? 1.35 * d / 22 : d < 50 ? 1.35 - 0.75 * (d - 22) / 28 : Math.max(0.05, 0.6 - 0.55 * (d - 50) / 40); };
const CD = a => 0.08 + 1.25 * Math.sin(a) ** 2;

export class Sailing {
  constructor(collision, start, dims = {}) {
    this.c = collision; this.x = start.x; this.z = start.z; this.heading = start.heading; this.u = 0; this.v = 0; this.r = 0;
    this.heel = 0; this.heelV = 0; this.pitch = 0; this.pitchV = 0; this.heave = 0;
    this.rudder = 0; this.boom = 0.5; this.fill = 0; this.luff = 0; this.sailUp = 1; this.sailSet = 1;
    this.mass = 1500; this.Iz = 6500; this.area = dims.sailArea || 24; this.len = dims.length || 7.5;
    this.windDir = start.heading - 0.5; this.windBase = 3.6; this.wind = [0, 0]; this.app = [0, 0]; this.appSpeed = 0; this.gust = 1;
    this.impact = 0; this.scrape = 0; this.tacked = false; this.g = [0, 0]; this.t = 0; this.clear = 8;
  }
  /** true wind (m/s, direction it blows toward) at a point: prevailing breeze bent along the walls, gusting */
  windAt(x, z, t, out) {
    const d = this.c.dist(x, z), g = this.c.grad(x, z, this.g);
    let wx = Math.sin(this.windDir), wz = Math.cos(this.windDir);
    const k = 1 - clamp((d - 2) / 11, 0, 1);                       // 1 hard against a wall, 0 in the open
    const dn = wx * g[0] + wz * g[1]; wx -= g[0] * dn * k; wz -= g[1] * dn * k;
    let m = Math.hypot(wx, wz);
    if (m < 0.5) { // crosswind canyon: the draught runs along it, on the side the breeze leans
      let tx = -g[1], tz = g[0]; const s = (tx * Math.sin(this.windDir) + tz * Math.cos(this.windDir)) >= 0 ? 1 : -1; wx = wx + tx * s * (0.5 - m); wz = wz + tz * s * (0.5 - m); m = Math.hypot(wx, wz); }
    const gust = 0.72 + 0.55 * vnoise(x / 46 + t * 0.07, z / 46 - t * 0.05) + 0.18 * Math.sin(t * 0.37 + x * 0.02);
    const sp = this.windBase * gust * (0.62 + 0.38 * clamp(d / 8, 0, 1)); this.gust = gust;
    out[0] = wx / m * sp * Math.max(m, 0.55); out[1] = wz / m * sp * Math.max(m, 0.55); return out;
  }
  step(dt, input, t) {
    this.t = t; const sh = Math.sin(this.heading), ch = Math.cos(this.heading); // forward = (sh, ch), port = (ch, -sh)
    // the breeze slowly comes round to favour the course being held (a broad reach), so the city always carries you
    { const want = this.heading + 0.62 * (this._side || (this._side = 1)); let dlt = want - this.windDir; dlt = Math.atan2(Math.sin(dlt), Math.cos(dlt)); this.windDir += clamp(dlt, -1, 1) * dt * 0.09; }
    const W = this.windAt(this.x, this.z, t, this.wind);
    const vx = sh * this.u + ch * this.v, vz = ch * this.u - sh * this.v;
    const ax = W[0] - vx, az = W[1] - vz; this.app[0] = ax; this.app[1] = az; const A = Math.hypot(ax, az) + 1e-6; this.appSpeed = A;
    const af = (ax * sh + az * ch) / A, ap = (ax * ch - az * sh) / A;          // flow direction in the boat frame
    const awa = Math.acos(clamp(-af, -1, 1));                                 // 0 = from dead ahead, PI = from astern
    const side = ap >= 0 ? 1 : -1; if (Math.abs(ap) > 0.2) this._side = -side;
    // trim: sheet eased until the cloth meets the flow at ~21 degrees; all the way out when running
    const target = side * clamp(awa - 0.37, 0.10, 1.45);
    const prevBoom = this.boom; this.boom += (target - this.boom) * (1 - Math.exp(-dt * (Math.sign(target) !== Math.sign(this.boom) ? 2.2 : 3.5)));
    this.tacked = (prevBoom > 0) !== (this.boom > 0) && Math.abs(target) > 0.2;
    const alpha = clamp(awa - Math.abs(this.boom), 0, 1.6);
    this.sailSet += (this.sailUp - this.sailSet) * (1 - Math.exp(-dt * 1.5));
    const draw = clamp(alpha / 0.17, 0, 1) * this.sailSet; const fillT = draw * clamp(A / 3.2, 0.25, 1.15);
    this.fill += (side * fillT - this.fill) * (1 - Math.exp(-dt * 4)); this.luff = clamp((1 - draw) * clamp(A / 2.5, 0, 1) + (this.tacked ? 1 : 0), 0, 1);
    const q = 0.5 * 1.2 * A * A * this.area * draw * 1.9;
    const L = q * CL(alpha), D = q * CD(alpha);
    let Fx = L * (side * ap) + D * af, Fy = L * (side * -af) + D * ap;          // forward, port
    const sailFy = Fy;
    // sculling oar over the stern, and backing water
    const scull = input.scull || 0; Fx += scull * 330; if (input.brake) Fx -= (this.u > 0.15 ? 420 : 170);
    // hull: surge drag, strong keel side force
    Fx -= 22 * this.u + 58 * this.u * Math.abs(this.u) + 30 * Math.abs(this.v) * this.u; Fy -= 1100 * this.v + 3200 * this.v * Math.abs(this.v);
    // rudder: eases to the input, bites with speed
    this.rudder += (clamp(input.steer || 0, -1, 1) * 0.6 - this.rudder) * (1 - Math.exp(-dt * 5.5));
    const flow = this.u * Math.abs(this.u) + (this.u >= 0 ? 0.22 : -0.22) + scull * 0.25;
    let N = 3400 * this.rudder * flow - sailFy * 0.32 - (3400 * this.r + 7000 * this.r * Math.abs(this.r)) * (0.7 + Math.abs(this.u) * 0.5);
    N += scull * Math.sin(t * 5.2) * 120;
    Fx -= Math.abs(this.rudder) * 60 * this.u * Math.abs(this.u);
    // soft edge of the world
    const e = lagoonEdge(this.x, this.z); if (e > 0) { const dx = -this.x, dz = -228 - this.z, l = Math.hypot(dx, dz) || 1, k = Math.min(e, 0.25) * 9000; Fx += (dx * sh + dz * ch) / l * k; Fy += (dx * ch - dz * sh) / l * k; }
    this.edge = e;
    this.u += (Fx / this.mass + this.v * this.r) * dt; this.v += (Fy / (this.mass * 1.6) - this.u * this.r * 0.35) * dt; this.r += N / this.Iz * dt;
    this.heading += this.r * dt; this.x += (sh * this.u + ch * this.v) * dt; this.z += (ch * this.u - sh * this.v) * dt;
    // heel: side force on the sail against the hull's stiffness; a little lean into turns
    const K = 5200, Ix = 2600, M = sailFy * 3.3 * 2.1 + this.r * this.u * 900; this.heelV += ((M - K * this.heel) / Ix - 1.7 * this.heelV) * dt; this.heel += this.heelV * dt; this.heel = clamp(this.heel, -0.3, 0.3);
    const pT = -0.012 * this.u * this.u - 0.004 * Fx / 100 + 0.012 * Math.sin(t * 1.3 + this.x * 0.2) * (0.4 + this.gust * 0.5);
    this.pitchV += ((pT - this.pitch) * 14 - 3.2 * this.pitchV) * dt; this.pitch += this.pitchV * dt;
    this.heave = 0.018 * Math.sin(t * 1.1) + 0.012 * Math.sin(t * 1.73 + 1.0) - 0.01 * Math.abs(this.u);
    // contact: three circles along the keel slide on the stone
    this.impact = 0; this.scrape = 0; let clear = 9;
    for (const [lz, rad] of [[this.len * 0.36, 0.7], [0, 1.08], [-this.len * 0.36, 0.8]]) {
      const s2 = Math.sin(this.heading), c2 = Math.cos(this.heading), px = this.x + s2 * lz, pz = this.z + c2 * lz; const d = this.c.dist(px, pz) - rad; if (d < clear) clear = d;
      if (d >= 0) continue; const n = this.c.grad(px, pz, this.g); this.x -= n[0] * d; this.z -= n[1] * d;
      const wvx = s2 * this.u + c2 * this.v + this.r * (c2 * lz), wvz = c2 * this.u - s2 * this.v - this.r * (s2 * lz);     // velocity of that point
      const vn = wvx * n[0] + wvz * n[1]; if (vn < 0) { const armN = (s2 * lz) * n[1] - (c2 * lz) * n[0]; // torque arm (y of r x n)
        const j = -(1.25) * vn / (1 / this.mass + armN * armN / this.Iz); const jx = n[0] * j, jz = n[1] * j;
        this.u += (jx * s2 + jz * c2) / this.mass; this.v += (jx * c2 - jz * s2) / (this.mass * 1.6); this.r += -armN * j / this.Iz;
        const tx = -n[1], tz = n[0], vt = wvx * tx + wvz * tz; this.u -= (tx * s2 + tz * c2) * vt * 0.012; this.impact = Math.max(this.impact, -vn); this.scrape = Math.max(this.scrape, Math.abs(vt)); } }
    this.clear = clear;
    this.speed = Math.hypot(this.u, this.v);
  }
}
