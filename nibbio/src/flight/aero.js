// Section aerodynamics: cambered cloth membrane behind a round leading-edge spar.
// Attached flow = thin aerofoil with camber set by the billow; separated flow = Hoerner flat plate; a lagged
// separation state x (1 attached, 0 separated) blends them, so stall is smooth and has hysteresis.

export const SECTION = {
  a0: 2 * Math.PI * 0.92,     // lift slope, 1/rad
    camberBillow: 0.022,        // extra camber when the cloth carries design load
  camberMin: -0.010,          // the ribs keep the cloth from inverting fully
  loadRef: 55,                // N/m^2 for ~3/4 of the billow
  aStall: 0.245, kStall: 30,  // incidence (rad) where half the flow is separated, and how sharply
  aStallNeg: 0.17,
  cd0: 0.014,                 // cloth, lashings and spar, on chord, both sides
  cdLift: 0.0065,             // growth of profile drag with lift squared
  cdLuff: 0.020               // slack, rippling cloth at low load
};

// out: [CL, CD, x_cp (fraction of chord), Cm, separation target]
// reflex: the free hem and whippy rib ends spring up under load and take away most of the camber moment
const REFLEX = 0.20;
export function section(a, x, cam, out, S = SECTION) {
  const sa = Math.sin(a), ca = Math.cos(a), a0 = -2 * cam;
  const cla = S.a0 * Math.sin(a - a0) * (ca > 0 ? 1 : 0.6);
  const s = Math.abs(sa), cn = s < 1e-4 ? 0 : sa / (0.283 + 0.222 * s) * 0.92;       // Hoerner: 1/(0.222 + 0.283/sin a)
  const att = x;
  const slack = Math.exp(-((a - a0) * (a - a0)) / 0.006);
  out[0] = att * cla + (1 - att) * cn * ca;
  out[1] = S.cd0 + S.cdLift * att * cla * cla + S.cdLuff * slack + (1 - att) * cn * sa;
  out[2] = att * 0.25 + (1 - att) * 0.44;
  out[3] = -Math.PI * cam * REFLEX * att;
  return out;
}
export function separation(a, S = SECTION) {
  const e = a >= -0.05 ? S.kStall * (a - S.aStall) : S.kStall * (-a - S.aStallNeg);
  return e > 40 ? 0 : 1 / (1 + Math.exp(e));
}
// air density, ISA troposphere
export const density = h => 1.225 * Math.pow(Math.max(0.2, 1 - 2.25577e-5 * Math.max(-100, h)), 4.2559);
