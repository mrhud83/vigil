// One input state from keyboard, mouse, gamepad, touch and phone tilt.
export function createInput(canvas) {
  const k = new Set(), out = { roll: 0, pitch: 0, flap: 0, hard: false, lookX: 0, lookY: 0, look: false }, opt = { invert: false, tilt: false }, on = {}, tch = { x: 0, y: 0, flap: false }; let enabled = false, drag = null, tilt0 = null, tiltNow = null, looked = 0;
  const cmd = { KeyC: 'view', KeyT: 'time', KeyR: 'reset', KeyH: 'clean', Escape: 'menu' };
  addEventListener('keydown', (e) => { if (!enabled || e.metaKey || e.ctrlKey || e.altKey) return; if (cmd[e.code] && !e.repeat) { on[cmd[e.code]]?.(); e.preventDefault(); return; } if (/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)) { k.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', (e) => k.delete(e.code)); addEventListener('blur', () => { k.clear(); tch.x = tch.y = 0; tch.flap = false; });
  canvas.addEventListener('pointerdown', (e) => { if (!enabled) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const s = 2.6 / Math.min(innerWidth, innerHeight); out.lookX += (e.clientX - drag.x) * s; out.lookY += (e.clientY - drag.y) * s; out.lookX = Math.max(-3.1, Math.min(3.1, out.lookX)); out.lookY = Math.max(-1.3, Math.min(1.1, out.lookY)); drag.x = e.clientX; drag.y = e.clientY; looked = 0; });
  const up = (e) => { if (drag?.id === e.pointerId) drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const stick = document.getElementById('stick'), nub = stick.firstElementChild, fb = document.getElementById('flapBtn'); let sid = null;
  const mv = (e) => { const r = stick.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } tch.x = x; tch.y = y; nub.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
  stick.addEventListener('pointerdown', (e) => { sid = e.pointerId; stick.setPointerCapture(sid); mv(e); }); stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) mv(e); });
  const su = () => { sid = null; tch.x = tch.y = 0; nub.style.transform = ''; }; stick.addEventListener('pointerup', su); stick.addEventListener('pointercancel', su);
  fb.addEventListener('pointerdown', (e) => { fb.setPointerCapture(e.pointerId); tch.flap = true; fb.classList.add('on'); }); const fu = () => { tch.flap = false; fb.classList.remove('on'); }; fb.addEventListener('pointerup', fu); fb.addEventListener('pointercancel', fu);
  const orient = (e) => { const a = screen.orientation?.angle ?? 0, land = a === 90 || a === 270 || a === -90, s = a === 270 || a === -90 ? -1 : 1; tiltNow = land ? { r: e.beta * s, p: -e.gamma * s } : { r: e.gamma, p: e.beta }; tilt0 ??= tiltNow; };
  let pads = {};
  return {
    out, on, opt, setEnabled(v) { enabled = v; if (!v) { k.clear(); drag = null; } },
    async setTilt(v) { if (v && typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch { return false; } } opt.tilt = v; tilt0 = null; removeEventListener('deviceorientation', orient); if (v) addEventListener('deviceorientation', orient); return true; },
    poll(dt) {
      let r = 0, p = 0, f = 0, hard = false; if (k.has('KeyA') || k.has('ArrowLeft')) r--; if (k.has('KeyD') || k.has('ArrowRight')) r++; if (k.has('KeyW') || k.has('ArrowUp')) p--; if (k.has('KeyS') || k.has('ArrowDown')) p++; if (k.has('Space')) f = 1; hard = k.has('ShiftLeft') || k.has('ShiftRight');
      r += tch.x; p += tch.y; if (tch.flap) f = 1;
      if (opt.tilt && tiltNow && tilt0) { const c = (v, d, m) => { const s = Math.abs(v) < d ? 0 : v - Math.sign(v) * d; return Math.max(-1, Math.min(1, s / m)); }; r += c(tiltNow.r - tilt0.r, 2, 26); p += c(tiltNow.p - tilt0.p, 2, 22); }
      const g = navigator.getGamepads?.()?.find?.((x) => x?.connected); if (g) { const d = (v) => Math.abs(v) < .12 ? 0 : v; r += d(g.axes[0]); p += d(g.axes[1]); f = Math.max(f, g.buttons[7]?.value || 0, g.buttons[0]?.pressed ? 1 : 0); hard ||= !!g.buttons[5]?.pressed; const lx = d(g.axes[2] || 0), ly = d(g.axes[3] || 0); if (lx || ly) { out.lookX = lx * 2.4; out.lookY = ly * .9; looked = 0; } if (g.buttons[3]?.pressed && !pads.v) on.view?.(); pads.v = g.buttons[3]?.pressed; if (g.buttons[9]?.pressed && !pads.m) on.menu?.(); pads.m = g.buttons[9]?.pressed; }
      out.roll = Math.max(-1, Math.min(1, r)); out.pitch = Math.max(-1, Math.min(1, p)) * (opt.invert ? -1 : 1); out.flap = f; out.hard = hard;
      looked += dt; if (!drag && looked > 1.6) { const e = Math.exp(-dt * 2.2); out.lookX *= e; out.lookY *= e; } return out;
    },
  };
}
