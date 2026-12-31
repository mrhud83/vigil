// The time-of-day control: the sun's path over a horizon, with six places to stop.
export const TIMES = [['dawn', 'Dawn'], ['morning', 'Morning'], ['midday', 'Midday'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['night', 'Night']];
const T = { dawn: .06, morning: .27, midday: .5, golden: .83, dusk: .955, night: .5 };
export function createSunpath(host, onPick) {
  const W = 600, H = 92, HY = 74, pt = (t) => [20 + t * (W - 40), HY - Math.sin(Math.PI * t) * 64 + 4];
  let d = ''; for (let i = 0; i <= 48; i++) { const [x, y] = pt(i / 48); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  const ticks = TIMES.filter(([k]) => k !== 'night').map(([k]) => { const [x, y] = pt(T[k]); return `<circle class="tick" cx="${x}" cy="${y}" r="2.4"/>`; }).join('');
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="0" x2="${W}" y1="${HY}" y2="${HY}"/><path d="${d}"/>${ticks}<circle class="orb" r="8"/></svg><div class="names" role="group" aria-label="Time of day">${TIMES.map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="false">${n}</button>`).join('')}</div>`;
  const orb = host.querySelector('.orb'), svg = host.querySelector('svg');
  const set = (k) => { const [x, y] = k === 'night' ? [W - 36, 18] : pt(T[k]); orb.setAttribute('cx', x); orb.setAttribute('cy', y); orb.classList.toggle('moon', k === 'night'); host.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === k)); };
  host.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) onPick(b.dataset.t); });
  svg.addEventListener('pointerdown', (e) => { const r = svg.getBoundingClientRect(), t = (e.clientX - r.left) / r.width; let best = 'midday', bd = 9; for (const [k] of TIMES) if (k !== 'night') { const q = Math.abs(T[k] - t); if (q < bd) { bd = q; best = k; } } onPick(best); });
  return { set };
}
