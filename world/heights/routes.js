// world/heights/routes.js — walkable patches of the galleries and roof walks, the secondary stair at the east gallery's north end,
// the service stairs and the catwalk over the nave roof (with its plank bridge over the fallen vault bay), the hermit's ladder,
// the fallen beam and the plank bridge of the west roof walk.
import { MAT } from '../defs.js';
import { GY, RW, roofTop, bx, obox, bar, rebar, rng, V } from './geo.js';
const { add, mul, sub, norm } = V;

export const ROUTE = {
  stair1: { x0: 15.8, x1: 16.95, z0: -12.05, z1: -2.5, y0: GY, y1: 15.4 },
  land: { x0: 13.4, x1: 16.95, z0: -2.55, z1: -0.85, y: 15.4 },
  stair2: { x0: 13.45, x1: 14.75, z0: -12.05, z1: -2.5 },
  eStair: { x0: 11.8, x1: 13.0, z0: -35.5, z1: -27.6, top: 28.45 },
  plat: { x0: 10.4, x1: 13.0, z0: -37.3, z1: -35.45, y: 28.45 },
  cat: { z0: -37.2, z1: -36.2 },
  wStair: { x0: -13.0, x1: -11.8, z0: -45.25, z1: -37.3 },
  hermit: { x0: -16.85, x1: -15.55, z0: -48.3, z1: -40.85 },
  beam: { x0: -13.8, x1: -13.2, z0: -21.35, z1: -8.5 },
  plank: { x0: -12.4, x1: -11.5, z0: -31.3, z1: -24.7, y: RW + 0.08 },
};

export function buildRoutes(b, lib) {
  const R = rng(64);
  const F = (x0, z0, x1, z1, y, surf = 'stone') => b.floor(x0, z0, x1, z1, y, { surf });
  // ---- galleries (y 11)
  F(8.05, -55.95, 16.95, -12.05, GY); F(8.05, -12.05, 15.8, -0.8, GY); F(15.8, -2.5, 16.95, -0.8, GY);
  F(-16.95, -55.95, -8.05, -31.05, GY); F(-16.95, -24.95, -8.05, -0.8, GY);
  // ---- roof walks (y 21)
  F(10.05, -55.97, 17.85, -12.0, RW); F(10.05, -12.0, 13.4, -0.8, RW); F(14.8, -12.0, 17.85, -0.8, RW); F(13.4, -4.5, 14.8, -0.8, RW);
  F(-17.85, -55.97, -10.05, -48.3, RW); F(-15.5, -48.3, -10.05, -44.0, RW); F(-17.85, -48.3, -16.9, -44.0, RW); F(-17.85, -44.0, -10.05, -31.0, RW);
  F(-17.85, -25.0, -10.05, -21.3, RW); F(-12.8, -21.3, -10.05, -13.0, RW); F(-17.85, -21.3, -14.2, -13.0, RW); F(-17.85, -13.0, -10.05, -0.8, RW);
  // the clerestory windows broken down to the roof walk: stand in them and look down into the nave
  for (const [z0, z1] of [[-38.7, -33.3], [-14.7, -9.3]]) F(8.05, z0 + 0.1, 10.1, z1 - 0.1, RW, 'rubble');
  for (const [z0, z1] of [[-46.7, -41.3], [-22.7, -17.3]]) F(-10.1, z0 + 0.1, -8.05, z1 - 0.1, RW, 'rubble');

  b.push();
  // ---- the secondary stair: up the outer wall, a landing, back over the gallery and out through the roof
  const s1 = ROUTE.stair1, L = ROUTE.land, s2 = ROUTE.stair2;
  {
    const n = Math.round((s1.y1 - s1.y0) / 0.18);
    for (let i = 0; i < n; i++) {
      const z0 = s1.z0 + (s1.z1 - s1.z0) * i / n, z1 = s1.z0 + (s1.z1 - s1.z0) * (i + 1) / n + 0.02, top = s1.y0 + (s1.y1 - s1.y0) * (i + 0.5) / n;
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.88 + R() * 0.06, 0.86, 0.82).lm(6); bx(b, s1.x0, GY - 0.05, z0, 17.0, top, z1);
    }
    b.ramp(s1.x0, s1.z0, s1.x1, s1.z1, s1.y0, s1.y1, 'z');
    b.mat(MAT.CONCRETE_SMOOTH).tint(0.86).lm(6); bx(b, L.x0, L.y - 0.5, L.z0, 17.0, L.y, L.z1 + 0.1);
    b.floor(L.x0, L.z0, L.x1, L.z1, L.y);
    b.mat(MAT.CONCRETE_BOARD).tint(0.85).lm(5);
    for (const x of [13.45, 15.3]) { bx(b, x, GY, -1.5, x + 0.4, L.y - 0.5, -1.1); b.collide(x, GY, -1.5, x + 0.4, L.y - 0.5, -1.1); }
    const n2 = Math.round((RW - L.y) / 0.18);
    for (let i = 0; i < n2; i++) {
      const z1 = s2.z1 - (s2.z1 - s2.z0) * i / n2 + 0.02, z0 = s2.z1 - (s2.z1 - s2.z0) * (i + 1) / n2, top = L.y + (RW - L.y) * (i + 0.5) / n2;
      b.mat(MAT.CONCRETE_SMOOTH).tint(0.88 + R() * 0.06, 0.86, 0.82).lm(6); bx(b, s2.x0, top - 0.5, z0, s2.x1, top, z1);
    }
    b.ramp(s2.x0, s2.z0, s2.x1, s2.z1, RW, L.y, 'z');
    // iron rails on both sides of the upper flight and round the roof hole
    railLine(b, [s2.x0 - 0.02, L.y, s2.z1], [s2.x0 - 0.02, RW, s2.z0]); railLine(b, [s2.x1 + 0.02, L.y, s2.z1], [s2.x1 + 0.02, RW, s2.z0]);
    railLine(b, [13.38, RW, -11.9], [13.38, RW, -4.5]); railLine(b, [14.82, RW, -11.9], [14.82, RW, -4.5]); railLine(b, [13.38, RW, -4.48], [14.82, RW, -4.48]);
    b.collide(13.33, RW, -11.9, 13.43, RW + 1.0, -4.45); b.collide(14.77, RW, -11.9, 14.87, RW + 1.0, -4.45); b.collide(13.33, RW, -4.53, 14.87, RW + 1.0, -4.43);
    railLine(b, [L.x0, L.y, L.z0], [L.x0, L.y, L.z1]);
    b.collide(L.x0 - 0.05, L.y, L.z0, L.x0 + 0.05, L.y + 1, L.z1);
  }
  // ---- service stairs of steel up to the eaves, the catwalk over the nave roof and the plank bridge over the fallen bay
  for (const sx of [1, -1]) {
    const st = sx > 0 ? ROUTE.eStair : ROUTE.wStair, P = ROUTE.plat, x0 = sx > 0 ? st.x0 : st.x0, x1 = st.x1;
    const zLow = sx > 0 ? st.z1 : st.z0, zHigh = sx > 0 ? st.z0 : st.z1, n = 40;
    b.mat(MAT.RUST_STEEL).tint(0.8, 0.75, 0.7).lm(0);
    for (const x of [x0 + 0.05, x1 - 0.05]) bar(b, [x, RW, zLow], [x, P.y, zHigh], 0.05, 0.22);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, z = zLow + (zHigh - zLow) * t, y = RW + (P.y - RW) * t; bx(b, x0 + 0.08, y - 0.03, z - 0.09, x1 - 0.08, y, z + 0.09); }
    railLine(b, [sx > 0 ? x1 : x0, RW, zLow], [sx > 0 ? x1 : x0, P.y, zHigh]);
    if (sx > 0) b.ramp(x0, st.z0, x1, st.z1, P.y, RW, 'z', { surf: 'metal' }); else b.ramp(x0, st.z0, x1, st.z1, RW, P.y, 'z', { surf: 'metal' });
    // platform on steel legs, gratings
    const px0 = sx > 0 ? P.x0 : -P.x1, px1 = sx > 0 ? P.x1 : -P.x0;
    b.mat(MAT.RUST_STEEL).tint(0.7);
    bx(b, px0, P.y - 0.08, P.z0, px1, P.y, P.z1);
    for (const [x, z] of [[px0 + 0.1, P.z0 + 0.1], [px1 - 0.1, P.z0 + 0.1], [px1 - 0.1, P.z1 - 0.1]]) { if (Math.abs(x) < 11.1) continue; b.push(); b.tube([[x, RW, z], [x, P.y - 0.08, z]], 0.04, { segs: 5 }); b.pop(); }
    b.floor(px0, P.z0, px1, P.z1, P.y, { surf: 'metal' });
    railLine(b, [sx > 0 ? px1 : px0, P.y, P.z0], [sx > 0 ? px1 : px0, P.y, P.z1]); const rx0 = sx > 0 ? px0 : -11.75; railLine(b, [rx0, P.y, P.z0], [px1, P.y, P.z0]);
    b.collide(rx0, P.y, P.z0 - 0.05, px1, P.y + 1, P.z0 + 0.05);
    // catwalk: duckboards on bearers following the slope
    const C = ROUTE.cat, xa = 0, xb = 10.45 * sx;
    const yAt = (x) => roofTop(x) + 0.2;
    b.mat(MAT.WOOD).tint(0.7, 0.62, 0.52).lm(0);
    for (const z of [C.z0 + 0.12, C.z1 - 0.12]) bar(b, [xa, yAt(0) - 0.1, z], [xb, yAt(xb) - 0.1, z], 0.1, 0.12);
    for (let x = 0.15; x < 10.4; x += 0.32) {
      if (R() < 0.05) continue;    // a missing board: you see the lead (or the void) through it
      const xx = sx * x, y = yAt(xx);
      b.mat(MAT.WOOD).tint(0.6 + R() * 0.25, 0.55 + R() * 0.15, 0.45 + R() * 0.1);
      b.push().translate(xx, y - 0.02, (C.z0 + C.z1) / 2).rotZ(-sx * Math.atan(0.4623) + (R() - 0.5) * 0.04).rotY((R() - 0.5) * 0.05); bx(b, -0.13, -0.025, -0.5, 0.13, 0.025, 0.5); b.pop();
    }
    if (sx > 0) b.ramp(0, C.z0, 10.45, C.z1, yAt(0), yAt(10.45), 'x', { surf: 'wood' }); else b.ramp(-10.45, C.z0, 0, C.z1, yAt(-10.45), yAt(0), 'x', { surf: 'wood' });
  }
  // the bridge over the fallen bay: two old steel purlins laid across the roof's hole, a rope for a handrail
  {
    const C = ROUTE.cat, yAt = (x) => roofTop(x) + 0.2;
    b.mat(MAT.RUST_STEEL).tint(0.85, 0.75, 0.65).lm(0);
    for (const z of [C.z0 + 0.15, C.z1 - 0.15]) { bar(b, [0.2, yAt(0.2) - 0.22, z], [9.5, yAt(9.5) - 0.22, z], 0.12, 0.3); }
    if (lib.dress) try { lib.dress.rope(b, { a: [0.3, yAt(0.3) + 0.95, C.z1 + 0.05], c: [9.4, yAt(9.4) + 0.95, C.z1 + 0.05], sag: 0.35, r: 0.014 }); } catch (e) { console.warn('heights: rope', e.message); }
    b.mat(MAT.WOOD).tint(0.55, 0.5, 0.42);
    for (const x of [0.3, 9.4]) { b.push(); b.tube([[x, yAt(x) - 0.1, C.z1 + 0.05], [x, yAt(x) + 1.0, C.z1 + 0.05]], 0.03, { segs: 5 }); b.pop(); }
  }
  // ---- west roof walk: the plank bridge over the collapse
  {
    const p = ROUTE.plank;
    for (let i = 0; i < 3; i++) {
      const x0 = p.x0 + i * 0.3 + 0.01, x1 = x0 + 0.28;
      b.mat(MAT.WOOD).tint(0.62 + R() * 0.2, 0.55, 0.45).lm(0);
      b.push().translate((x0 + x1) / 2, p.y - 0.03 - i * 0.01, (p.z0 + p.z1) / 2).rotX((R() - 0.5) * 0.02).rotZ((R() - 0.5) * 0.04); bx(b, -0.14, -0.035, (p.z0 - p.z1) / 2, 0.14, 0.035, (p.z1 - p.z0) / 2); b.pop();
    }
    b.floor(p.x0 + 0.05, p.z0, p.x1 - 0.05, p.z1, p.y, { surf: 'wood' });
  }
  // ---- the hermit's ladder (west gallery south part <-> roof walk), the fallen beam (roof walk -> west gallery north part)
  {
    const h = ROUTE.hermit, n = 30;
    b.mat(MAT.WOOD).tint(0.62, 0.52, 0.4).lm(0);
    for (const x of [h.x0 + 0.06, h.x1 - 0.06]) bar(b, [x, GY - 0.02, h.z1], [x, RW + 0.9, h.z0 - 0.35], 0.07, 0.16);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, z = h.z1 + (h.z0 - h.z1) * t, y = GY + (RW - GY) * t; b.tint(0.5 + R() * 0.3, 0.45, 0.35); bx(b, h.x0 + 0.1, y - 0.035, z - 0.06, h.x1 - 0.1, y + 0.005, z + 0.06); }
    b.ramp(h.x0, h.z0, h.x1, h.z1, RW, GY, 'z', { surf: 'wood' });
    const be = ROUTE.beam, top = [-13.5, RW - 0.05, be.z0], bot = [-13.5, GY - 0.12, be.z1];
    b.mat(MAT.CONCRETE_BOARD).tint(0.85).lm(0).tess(2);
    bar(b, add(top, [0, -0.35, -0.6]), add(bot, [0, -0.35, 0.4]), 0.62, 0.7);
    b.tess(1);
    b.mat(MAT.CONCRETE_SPALLED).tint(0.85);
    for (let k = 0; k < 7; k++) rebar(b, add(top, [(R() - 0.5) * 0.4, -0.3 - R() * 0.3, -0.6]), [0, 0.3, -1], 0.4 + R() * 0.8, R, { droop: 0.3 });
    for (let k = 0; k < 5; k++) rebar(b, add(bot, [(R() - 0.5) * 0.4, -0.2 - R() * 0.3, 0.4]), [0, -0.2, 1], 0.3 + R() * 0.6, R, { droop: 0.5 });
    b.ramp(be.x0, be.z0, be.x1, be.z1, RW, GY, 'z', { surf: 'stone' });
  }
  b.pop();
}
export function railLine(b, p0, p1, h = 1.0) {
  b.push().mat(MAT.IRON_PAINTED).tint(0.85).lm(0);
  const L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), n = Math.max(1, Math.round(L / 1.2));
  b.tube([add(p0, [0, h, 0]), add(p1, [0, h, 0])], 0.022, { segs: 5 });
  b.tube([add(p0, [0, h * 0.5, 0]), add(p1, [0, h * 0.5, 0])], 0.014, { segs: 4 });
  for (let i = 0; i <= n; i++) { const p = add(p0, mul(sub(p1, p0), i / n)); b.tube([p, add(p, [0, h, 0])], 0.016, { segs: 4 }); }
  b.pop();
}
