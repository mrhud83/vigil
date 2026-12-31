// The film grade: ACEScct log in (linear sRGB primaries), display Rec.709 out, as a 3D table plus a little vignette and grain.
import fs from 'node:fs';
const toLin = (c) => c <= 0.155251141552511 ? (c - 0.0729055341958355) / 10.5402377416545 : 2 ** (c * 17.52 - 9.72);
export const toLog = (x) => x <= 0.0078125 ? 10.5402377416545 * x + 0.0729055341958355 : (Math.log2(x) + 9.72) / 17.52;
// ev, white balance (r, g, b gains), saturation, contrast round middle grey, black lift, shadow tint, highlight tint
export const LOOKS = {
  neutral: { ev: 0, wb: [1, 1, 1], sat: 1, con: 1, lift: 0, sh: [0, 0, 0], hi: [0, 0, 0] },
  dawn: { ev: .1, wb: [1, 1, 1.03], sat: .78, con: 1.04, lift: .012, sh: [-.004, .001, .008], hi: [.012, .002, -.006] },
  morning: { ev: .05, wb: [1.01, 1, 1], sat: .84, con: 1.06, lift: .008, sh: [-.002, .001, .004], hi: [.008, .003, -.006] },
  midday: { ev: -.1, wb: [1.02, 1, .97], sat: .8, con: 1.05, lift: .01, sh: [-.002, .001, .004], hi: [.008, .003, -.008] },
  golden: { ev: 0, wb: [1, 1, 1], sat: .82, con: 1.06, lift: .01, sh: [-.004, .001, .006], hi: [.012, .003, -.01] },
  dusk: { ev: .15, wb: [1, 1, 1.02], sat: .78, con: 1.05, lift: .012, sh: [-.004, .001, .008], hi: [.01, .002, -.004] },
  night: { ev: .3, wb: [.98, 1, 1.03], sat: .66, con: 1.04, lift: .012, sh: [-.003, .001, .008], hi: [.006, .002, 0] },
};
const film = (x) => { x = Math.max(0, x); return Math.min(1, (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)); };       // soft toe and shoulder
const srgb = (x) => x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055;
export function look(rgb, name) {
  const L = LOOKS[name] ?? LOOKS.neutral, g = 2 ** L.ev; let c = rgb.map((v, i) => Math.max(0, toLin(v)) * g * L.wb[i]);
  c = c.map((v) => .18 * (v / .18) ** L.con); const y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  const bright = Math.min(1, y / 4), s = L.sat * (1 - .55 * bright * bright);                                                    // colour drains out of the hottest light, as on film
  c = c.map((v) => Math.max(0, y + (v - y) * s)); const d = c.map((v) => srgb(film(v * .6))), l = (d[0] + d[1] + d[2]) / 3;
  return d.map((v, i) => Math.min(1, Math.max(0, L.lift + v * (1 - L.lift) + L.sh[i] * (1 - l) ** 2 * 4 * l + L.hi[i] * l * l)));
}
export function writeLut(file, name, n = 65) { const o = [`LUT_3D_SIZE ${n}`]; for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) o.push(look([r, g, b].map((v) => v / (n - 1)), name).map((v) => v.toFixed(6)).join(' ')); fs.writeFileSync(file, o.join('\n') + '\n'); }
export const filter = (name, lut, w, end = 'rgb48le') => { const grain = Math.max(2, Math.round(5 * Math.min(1, w / 3840 + .3))); return `format=gbrp16le,lut3d=file='${lut}':interp=tetrahedral,vignette=PI/14,format=gbrp10le,noise=alls=${grain}:allf=t,scale=out_color_matrix=bt709:out_range=${end.startsWith('yuv') ? 'tv' : 'pc'},format=${end}`; };
