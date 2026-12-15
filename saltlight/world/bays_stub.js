// Development stand-in for world/bays.js (same contract, trivial forms).
export const BAYS = {};
for (let i = 0; i < 4; i++) BAYS['bay_s' + i] = { w: 4, h: 5, kind: 'bay', tags: i == 3 ? ['open'] : [] };
BAYS.base_s0 = { w: 4, h: 4, kind: 'base' }; BAYS.band_s0 = { w: 4, h: 1, kind: 'band' }; BAYS.cap_s0 = { w: 4, h: 2, kind: 'cap' }; BAYS.cap_s1 = { w: 4, h: 2, kind: 'cap', tags: ['ruin'] };
BAYS.pier_s0 = { w: 1, h: 5, kind: 'pier' }; BAYS.plain_s0 = { w: 4, h: 5, kind: 'plain' };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function bayHeight(n, x, y) { const B = BAYS[n];
  if (B.kind === 'bay') { const ax = Math.abs(x - 2), top = 3.4 + (n === 'bay_s1' ? 0.4 : 0); const inArch = y < top ? ax - 1.1 : Math.hypot(ax, y - top) - 1.1; const d = Math.max(inArch, 0.7 - y);
    let h = -1.2 * (1 - sm(-0.25, 0.0, d)) + 0.12 * (1 - sm(0.0, 0.3, Math.abs(d - 0.15))); if (n === 'bay_s2') h = 0.05 * Math.sin(x * 12) * Math.sin(y * 12) * sm(0.2, 0.5, Math.min(x, 4 - x)); h += 0.25 * (1 - sm(0.1, 0.22, Math.abs(ax - 1.6))) * sm(0.2, 0.5, y) * (1 - sm(4.3, 4.6, y)); return h * sm(0, 0.1, y) * sm(0, 0.1, 5 - y); }
  if (B.kind === 'base') return 0.06 * (Math.sin(y * 6.283 / 0.5) > 0.9 ? -1 : 0) + 0.1;
  if (B.kind === 'band') return 0.35 * sm(0.2, 0.5, y) * (1 - sm(0.8, 1.0, y)) + 0.1;
  if (B.kind === 'cap') return (n === 'cap_s1' && y > 0.8 + 0.8 * Math.sin(x * 1.57) ** 2) ? NaN : (y > 1.2 && Math.sin(x * 3.1416 * 2) > 0.2 ? NaN : 0.05);
  if (B.kind === 'pier') return 0.3 * Math.sqrt(Math.max(0, 1 - ((x - 0.5) / 0.4) ** 2));
  return 0.02 * Math.sin(y * 12.56); }
export function bayMask() { return 0; }
