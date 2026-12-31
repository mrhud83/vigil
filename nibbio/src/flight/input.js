// Controls. poll(dt) returns { roll, pitch, yaw, flap, hard, look: { yaw, pitch }, view } for flight.step() and cameras.update().
// Keyboard: A/D or left/right lean, W/S or up/down (W = lean forward, dive), Q/E tail, Space beats the wings, Shift works hard, C changes view, R starts again.
// Mouse drag or right stick looks round. Touch: thumb stick on one side, a flap button on the other. Phone tilt: enableTilt() from a tap.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const curve = (v, e = 1.5) => Math.sign(v) * Math.pow(Math.abs(v), e), dead = (v, d = 0.12) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);

export function createInput({ target = window, element = null, invertPitch = false } = {}) {
  const el = element || document.body, keys = new Set(), on = [], cfg = { invertPitch, sensitivity: 1, tilt: false, keyboardRamp: 0.38 };
  const o = { roll: 0, pitch: 0, yaw: 0, flap: 0, hard: 0, look: { yaw: 0, pitch: 0 }, device: 'keyboard' }, k = { roll: 0, pitch: 0, yaw: 0 }, look = { yaw: 0, pitch: 0, vy: 0, vp: 0, idle: 9 };
  const touch = { stick: null, sx: 0, sy: 0, x: 0, y: 0, flap: false, hard: false, look: null, lx: 0, ly: 0 }, tilt = { b0: null, g: 0, b: 0 }; let queue = [], prevPad = [];
  const ev = (t, n, f, p) => { t.addEventListener(n, f, p); on.push(() => t.removeEventListener(n, f, p)); };
  const used = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyQ', 'KeyE', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft', 'ShiftRight']);
  ev(target, 'keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '')) return; if (used.has(e.code)) { keys.add(e.code); e.preventDefault(); o.device = 'keyboard'; } if (!e.repeat) { if (e.code === 'KeyC') queue.push('view'); if (e.code === 'KeyR') queue.push('reset'); } });
  ev(target, 'keyup', e => keys.delete(e.code)); ev(target, 'blur', () => { keys.clear(); touch.flap = false; });
  // pointer look; a finger inside an element marked data-flight is handled by the stick or the button
  ev(el, 'pointerdown', e => { if (e.target.closest?.('button,a,input,[data-flight]')) return; touch.look = e.pointerId; touch.lx = e.clientX; touch.ly = e.clientY; });
  ev(target, 'pointermove', e => { if (e.pointerId === touch.look) { const s = 2.6 / Math.max(300, Math.min(innerWidth, innerHeight)) * cfg.sensitivity; look.yaw = clamp(look.yaw - (e.clientX - touch.lx) * s, -Math.PI, Math.PI); look.pitch = clamp(look.pitch - (e.clientY - touch.ly) * s, -1.2, 1.1); touch.lx = e.clientX; touch.ly = e.clientY; look.idle = 0; }
    if (e.pointerId === touch.stick) { const m = Math.min(innerWidth, innerHeight) * 0.13; touch.x = clamp((e.clientX - touch.sx) / m, -1, 1); touch.y = clamp((e.clientY - touch.sy) / m, -1, 1); } });
  const up = e => { if (e.pointerId === touch.look) touch.look = null; if (e.pointerId === touch.stick) { touch.stick = null; touch.x = touch.y = 0; } }; ev(target, 'pointerup', up); ev(target, 'pointercancel', up);
  // the page owns the look of the controls; it only hands over the two elements
  function bindTouch({ stick, flap }) {
    if (stick) { stick.dataset.flight = 'stick'; stick.style.touchAction = 'none'; ev(stick, 'pointerdown', e => { touch.stick = e.pointerId; touch.sx = e.clientX; touch.sy = e.clientY; o.device = 'touch'; e.preventDefault(); }); }
    if (flap) { flap.dataset.flight = 'flap'; flap.style.touchAction = 'none'; let last = -1e9; ev(flap, 'pointerdown', e => { touch.flap = true; touch.hard = e.timeStamp - last < 350; last = e.timeStamp; o.device = 'touch'; flap.setPointerCapture?.(e.pointerId); e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ev(flap, n, () => { touch.flap = touch.hard = false; }); }   // double tap and hold = hard work
  }
  async function enableTilt() { // must be called from a tap; iOS asks the visitor
    const D = window.DeviceOrientationEvent; if (!D) return false; if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') return false; } catch { return false; } }
    ev(window, 'deviceorientation', e => { if (e.gamma === null) return; const a = (screen.orientation?.angle ?? 0), g = e.gamma, b = e.beta; const roll = a === 90 ? b : a === 270 ? -b : g, pit = a === 90 ? -g : a === 270 ? g : b; tilt.g = roll; tilt.b = pit; if (tilt.b0 === null) tilt.b0 = pit; }); tilt.b0 = null; cfg.tilt = true; return true;
  }
  function poll(dt) {
    const has = (...c) => c.some(x => keys.has(x)) ? 1 : 0; let r = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'), p = has('KeyS', 'ArrowDown') - has('KeyW', 'ArrowUp'), y = has('KeyE') - has('KeyQ'), f = has('Space'), h = has('ShiftLeft', 'ShiftRight');
    // a key is all or nothing: ease it in over ~0.4 s and out a little faster, so taps make small corrections
    const ease = (v, t) => { const s = dt / (t === 0 || Math.sign(t) !== Math.sign(v) ? cfg.keyboardRamp * 0.6 : cfg.keyboardRamp); return v + clamp(t - v, -s, s); }; k.roll = ease(k.roll, r); k.pitch = ease(k.pitch, p * 0.9); k.yaw = ease(k.yaw, y);
    r = curve(k.roll, 1.3); p = curve(k.pitch, 1.3); y = k.yaw; if (!f) h = 0;
    if (touch.stick !== null) { r += curve(dead(touch.x, 0.06)); p += curve(dead(touch.y, 0.06)); } if (touch.flap) { f = 1; h = touch.hard ? 1 : h; }
    if (cfg.tilt && tilt.b0 !== null && touch.stick === null) { r += curve(clamp(dead(tilt.g / 32, 0.06), -1, 1)); p += curve(clamp(dead((tilt.b - tilt.b0) / 28, 0.08), -1, 1)); }
    let lx = 0, ly = 0; const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected && g.axes.length >= 2) : null;
    if (pad) { const a = pad.axes, b = i => pad.buttons[i]?.value || 0; r += curve(dead(a[0] || 0)); p += curve(dead(a[1] || 0)); lx = dead(a[2] || 0); ly = dead(a[3] || 0); y += b(5) - b(4); const g = Math.max(b(0), b(7)); if (g > 0.1) { f = Math.max(f, g); h = Math.max(h, b(7) > 0.9 || b(1) > 0.5 ? 1 : 0); }
      if (b(3) > 0.5 && !(prevPad[3] > 0.5)) queue.push('view'); if (b(9) > 0.5 && !(prevPad[9] > 0.5)) queue.push('reset'); prevPad = pad.buttons.map(q => q.value); if (Math.abs(a[0]) + Math.abs(a[1]) > 0.4) o.device = 'gamepad'; }
    if (lx || ly) { look.yaw = clamp(look.yaw - lx * dt * 2.4, -Math.PI, Math.PI); look.pitch = clamp(look.pitch - ly * dt * 1.8, -1.2, 1.1); look.idle = 0; }
    if (touch.look === null && !lx && !ly) { look.idle += dt; if (look.idle > 1.6) { const s = 1 - Math.exp(-dt / 0.7); look.yaw -= look.yaw * s; look.pitch -= look.pitch * s; } }     // eyes come back to the front
    o.roll = clamp(r, -1, 1); o.pitch = clamp(p, -1, 1) * (cfg.invertPitch ? -1 : 1); o.yaw = clamp(y, -1, 1); o.flap = f; o.hard = h; o.look.yaw = look.yaw; o.look.pitch = look.pitch; return o;
  }
  return { poll, bindTouch, enableTilt, config: cfg, events: () => { const q = queue; queue = []; return q; }, centreTilt: () => { tilt.b0 = null; }, dispose: () => on.forEach(f => f()) };
}
