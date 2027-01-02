// Keys, mouse and fingers, gathered into one Input a step for src/actors/person.ts. It hears everything before the page does and, while one is in
// the body, keeps it from the page (W A S D, Space, the digits, G, Esc ... all mean something there). Out of the body it hears nothing.
// No deed needs the pointer locked: with it the aim is the middle of the picture, without it the aim is where the pointer is and one drags to look.
import type { V3 } from '../isle/types';
import type { Input, Press } from '../actors/person';

export interface Ray { eye: V3; way: V3 }
export interface KeysFrom { canvas: HTMLCanvasElement; /** a ray of the page's camera through x, y of the picture, -1..1, y up */ ray(x: number, y: number): Ray; /** whether a finger there is on the piece in hand, css px */ onPiece(x: number, y: number): boolean; menu(): void; /** the light of day, or of now */ light(): void; /** Esc: shuts a menu that is open, and nothing else */ esc(): void }
const PRESS: Record<string, Press> = { KeyR: 'ends', KeyF: 'let', KeyG: 'push', KeyC: 'lie', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Digit4: 'w4' };
const r3 = (v: number) => Math.round(v * 1000) / 1000, v3 = (v: V3): V3 => [r3(v[0]), r3(v[1]), r3(v[2])], r4 = (v: V3): V3 => [Math.round(v[0] * 1e4) / 1e4, Math.round(v[1] * 1e4) / 1e4, Math.round(v[2] * 1e4) / 1e4];
const MOUSE = 0.0026, FINGER = 0.006, WHEEL = 0.0021, SWING = 1.3, TILT = 1.1, STICK = 56, MOVED = 9;   // rad a px, rad a px, rad a px of wheel, rad/s, rad/s, px of full pace, px that make a drag

export function makeKeys(o: KeysFrom) {
  const down = new Set<string>(), press: Press[] = []; let on = false, swing = 0, tilt = 0, tapped = false, lock: 'new' | 'asked' | 'on' | 'free' = 'new', cursor = { x: 0, y: 0 }, keepBtn = false, tap: Ray | null = null, stick = { x: 0, y: 0 };
  const me = { yaw: 0, pitch: -0.35, touch: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, /** the pointer is the view; or it is free and one drags */ get locked() { return lock === 'on'; }, get free() { return lock === 'free'; }, get on() { return on; }, stick: null as { x0: number; y0: number; x: number; y: number } | null };
  const turnBy = (dx: number, dy: number, k: number) => { me.yaw = Math.atan2(Math.sin(me.yaw - dx * k), Math.cos(me.yaw - dx * k)); me.pitch = Math.max(-1.35, Math.min(0.9, me.pitch - dy * k)); };
  const mine = (e: Event) => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
  const typing = (e: Event) => !!(e.target as HTMLElement)?.closest?.('input, select, textarea, [contenteditable="true"]');

  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e) || /^F\d/.test(e.code) || e.code === 'Tab') return;
    const btn = (e.target as HTMLElement)?.closest?.('button'), menuOpen = !!(e.target as HTMLElement)?.closest?.('.pl-menu'); if ((btn || menuOpen) && (e.code === 'Space' || e.code === 'Enter')) return e.stopImmediatePropagation();
    const was = down.has(e.code); mine(e); me.touch = false;
    if (e.type === 'keyup') { down.delete(e.code); return; }
    if (e.repeat || was) return; down.add(e.code); if (e.code === 'Space') tapped = true;
    if (e.code === 'KeyM') o.menu(); else if (e.code === 'KeyL') o.light(); else if (e.code === 'Escape') o.esc(); else if (e.code === 'KeyV' && lock === 'free') ask(); else if (PRESS[e.code]) press.push(PRESS[e.code]);
  };
  const ask = () => { lock = 'asked'; try { const p = o.canvas.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => { if (lock === 'asked') lock = 'free'; }); } catch { lock = 'free'; } };
  const locked = () => { lock = document.pointerLockElement === o.canvas ? 'on' : 'free'; };
  const refused = () => { if (lock === 'asked') lock = 'free'; };

  /* ---------- pointers ---------- */
  type Finger = { kind: 'stick' | 'piece' | 'view'; x0: number; y0: number; x: number; y: number; t: number; far: boolean; button: number }; const fingers = new Map<number, Finger>();
  const unit = (e: { clientX: number; clientY: number }) => { const r = o.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / (r.width || 1) * 2 - 1, y: 1 - (e.clientY - r.top) / (r.height || 1) * 2 }; };
  const pointer = (e: PointerEvent) => {
    if (e.target !== o.canvas && !fingers.has(e.pointerId)) return; e.stopImmediatePropagation(); const touch = e.pointerType === 'touch', f = fingers.get(e.pointerId); if (e.type === 'pointerdown' || touch) me.touch = touch;
    if (e.type === 'pointerdown') {
      const r = o.canvas.getBoundingClientRect(), left = e.clientX < r.left + r.width * 0.42 && e.clientY > r.top + r.height * 0.35;
      const kind = !touch ? 'view' : o.onPiece(e.clientX, e.clientY) ? 'piece' : left && ![...fingers.values()].some((q) => q.kind === 'stick') ? 'stick' : 'view';
      fingers.set(e.pointerId, { kind, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), far: false, button: e.button }); try { o.canvas.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ }
      if (!touch) { cursor = unit(e); if (lock === 'on') { press.push(...(e.button === 0 ? ['hand'] as const : e.button === 2 ? ['down'] as const : [])); } }
      if (kind === 'stick') me.stick = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; return;
    }
    if (e.type === 'pointermove') {
      if (lock === 'on' && !touch) return turnBy(e.movementX, e.movementY, MOUSE); if (!touch) cursor = unit(e); if (!f) return;
      const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (Math.hypot(f.x - f.x0, f.y - f.y0) > MOVED) f.far = true;
      if (f.kind === 'stick') { const l = Math.max(1, Math.hypot(f.x - f.x0, f.y - f.y0) / STICK); stick = { x: (f.x - f.x0) / STICK / l, y: (f.y0 - f.y) / STICK / l }; me.stick = { x0: f.x0, y0: f.y0, x: f.x0 + stick.x * STICK, y: f.y0 - stick.y * STICK }; if (Math.hypot(stick.x, stick.y) > 0.2) tap = null; else stick = { x: 0, y: 0 }; }
      else if (!f.far) return; else if (f.kind === 'piece') { swing -= dx * FINGER; tilt -= dy * FINGER; } else { turnBy(dx, dy, touch ? FINGER * 0.7 : MOUSE * 1.3); } return;
    }
    if (!f) return; fingers.delete(e.pointerId); if (f.kind === 'stick') { stick = { x: 0, y: 0 }; me.stick = null; } if (e.type === 'pointercancel') return;
    const quick = !f.far && performance.now() - f.t < 500;
    if (touch) { if (quick) { const u = unit(e); tap = o.ray(u.x, u.y); press.push('hand'); } else if (f.kind === 'piece' && f.far) press.push('hand'); return; }   // (slid on the piece: it is offered anew as it is turned now)
    if (lock === 'on' || f.far) return; if (f.button === 2) press.push('down'); else if (f.button === 0) { if (lock === 'new') ask(); else press.push('hand'); }
  };
  const wheel = (e: WheelEvent) => { if (e.target !== o.canvas) return; mine(e); const d = (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 33 : 1), k = Math.max(-240, Math.min(240, d)) * WHEEL; if (e.shiftKey) tilt -= k; else swing -= k; };
  const gone = () => { down.clear(); keepBtn = false; fingers.clear(); stick = { x: 0, y: 0 }; me.stick = null; };
  const other = (e: Event) => { if (e.target === o.canvas) mine(e); };   // (click, double click, the right-click menu: nothing of the page's while in the body)
  const ears: [EventTarget, string, (e: any) => void][] = [[window, 'keydown', key], [window, 'keyup', key], ...(['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const).map((t) => [window, t, pointer] as [EventTarget, string, (e: any) => void]), [window, 'wheel', wheel], [window, 'contextmenu', other], [window, 'click', other], [window, 'dblclick', other], [window, 'blur', gone], [document, 'pointerlockchange', locked], [document, 'pointerlockerror', refused]];

  return Object.assign(me, {
    /** Into the body, or out of it: then the page has all its keys again. */
    hold(now: boolean) { if (now === on) return; on = now; for (const [t, k, f] of ears) now ? t.addEventListener(k, f, { capture: true, passive: false }) : t.removeEventListener(k, f, { capture: true }); gone(); press.length = 0; if (!now && document.pointerLockElement === o.canvas) document.exitPointerLock(); if (now) lock = 'new'; },
    /** Gives the pointer back, as for a menu. */
    loose() { if (document.pointerLockElement === o.canvas) document.exitPointerLock(); if (lock !== 'new') lock = 'free'; }, lockAgain: ask,
    /** A button on the screen. */
    press(p: Press) { press.push(p); }, keep(d: boolean) { keepBtn = d; if (d) tapped = true; },
    /** What was done since the last step. Once. */
    take(dt: number): Input {
      const k = (a: string, b: string) => (down.has(a) ? 1 : 0) - (down.has(b) ? 1 : 0), x = k('KeyD', 'KeyA') || k('ArrowRight', 'ArrowLeft') || stick.x, y = k('KeyW', 'KeyS') || k('ArrowUp', 'ArrowDown') || stick.y; if (x || y) tap = null;
      const a = me.touch ? tap ?? o.ray(0, -0.1) : lock === 'on' || lock === 'new' || lock === 'asked' ? o.ray(0, 0) : o.ray(cursor.x, cursor.y);
      const i: Input = { walk: [r3(x), r3(y)], yaw: r3(me.yaw), eye: v3(a.eye), way: r4(a.way), keep: down.has('Space') || keepBtn || tapped, swing: r3(swing + k('KeyQ', 'KeyE') * SWING * dt), tilt: r3(tilt + k('KeyX', 'KeyZ') * TILT * dt), press: press.splice(0) };
      swing = tilt = 0; tapped = false; return i;
    },
  });
}
export type Keys = ReturnType<typeof makeKeys>;
