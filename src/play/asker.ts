// One person at the isle, whole: keys and fingers, the hands (actors/person.ts), the words on the screen, and the isle's own save. The page gives
// its camera's rays and the weather, and asks here where one looks and what is in hand. Nothing in it touches the isle but through the Door.
import type { Door, PieceId, V3, World } from '../isle/types';
import type { Who } from '../actors/bodies';
import { person, type Input, type Show } from '../actors/person';
import { makeKeys, type Ray } from './keys';
import { makePanel, type Weather } from './panel';
import { clearOwnSave, isleSave, ownSave } from './own-save';

export interface AskerFrom {
  canvas: HTMLCanvasElement; door: Door; world: World; who: Who;
  /** a ray of the page's camera through the picture at x, y, -1..1, x right, y up */ ray(x: number, y: number): Ray;
  /** where a place is on the screen, css px */ project(p: V3): { x: number; y: number; front: boolean } | null;
  sky(k: Weather | null): void; /** the one beside: whether it is there and at it; called or sent to rest */ beside?: { on(): boolean; set(on: boolean): void }; body?(w: Who): void; /** told as one goes into the body and out of it */ into?(on: boolean): void;
}
const EVERY = 20;   // s between two saves
export function makeAsker(o: AskerFrom) {
  let on = false, since = 0, told = false; const url = (f: (u: URL) => void) => { const u = new URL(location.href); f(u); return u.toString(); };
  const near = (x: number, y: number) => { const v = o.door.view(), f = hands.show.offer?.pose ?? v.pieces.find((q) => q.id === v.me.hold && q.at.on === 'set')?.at.pose, p = f && o.project(f.p); return !!p && p.front && Math.hypot(p.x - x, p.y - y) < 64; };
  const keys = makeKeys({ canvas: o.canvas, ray: o.ray, onPiece: near, menu: () => panel.toggle(), esc: () => { if (panel.menuOpen) panel.toggle(); } });
  let input: Input; const hands = person(() => input);
  const save = () => { since = 0; if (ownSave.gone) return; const ok = isleSave.write(o.world.save()); if (ok) told = false; else if (!told) { told = true; panel.say('保存の空きが足りません。最後に残せた所までは残っています。', 12); } };
  const hold = (now: boolean) => { if (now === on) return; on = now; keys.hold(now); panel.enter(now); o.into?.(now); if (!now) { o.door.drive({ go: o.door.view().me.head, pace: 0, keep: false }); save(); panel.say('体から出ました。「メニュー」から戻れます。', 8); } };
  const clear = (to: string) => { clearOwnSave(); location.replace(to); };
  const panel = makePanel({ keys, who: o.who, project: o.project, sky: o.sky, beside: o.beside, enter: () => hold(true), leave: (keep) => (keep ? hold(false) : clear(url((u) => u.searchParams.delete('play')))), again: () => clear(url(() => {})),
    body: (w) => { if (o.body) o.body(w); else { save(); location.replace(url((u) => (w === 'newcomer' ? u.searchParams.delete('body') : u.searchParams.set('body', w)))); } } });
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  return {
    get on() { return on; }, get yaw() { return keys.yaw; }, get pitch() { return keys.pitch; }, show: hands.show, keys, panel, save,
    /** Looks that way; as one comes in. */ look(yaw: number, pitch = keys.pitch) { keys.yaw = yaw; keys.pitch = pitch; },
    enter: () => hold(true), leave: () => hold(false),
    /** Once a step of the isle, before the isle's own. */
    step(door: Door, dt: number) { if (!on || panel.menuOpen) { door.drive({ go: door.view().me.head, pace: 0, keep: false }); if (on) keys.take(dt); return; } input = keys.take(dt); hands.step(door, dt); },
    /** Once a frame, when the camera is set. */
    frame(dt: number) { panel.draw(on ? o.door.view() : null, hands.show, dt); since += dt; if (since >= EVERY) save(); },
  };
}
export type Asker = ReturnType<typeof makeAsker>;

/** The same, sat on the page's host as it offers itself (src/play/host.ts): the one who moves the body, with what the camera and the drawing want to
 *  know of it (sight). The host calls step() once a step of the isle and frame() once a frame, when its camera is set. */
export interface Seat { world: World; door: Door; ray(nx: number, ny: number): { from: V3; way: V3 }; call(k: Weather | null): void; on: boolean; beside(on: boolean): void; readonly other: { readonly on: boolean } | null }
export function makeRider(host: Seat, canvas: HTMLCanvasElement, who: Who) {
  const ray = (x: number, y: number): Ray => { const r = host.ray(x, y); return { eye: r.from, way: r.way }; };
  // (where a place is on the screen, worked out of three rays of the camera, so that the host need give nothing more)
  const project = (p: V3) => {
    const o = ray(0, 0), X = ray(1, 0).way, Y = ray(0, 1).way, d = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], l = Math.hypot(...o.way), f: V3 = [o.way[0] / l, o.way[1] / l, o.way[2] / l];
    const side = (w: V3): V3 => { const k = d(w, f); return [w[0] / k - f[0], w[1] / k - f[1], w[2] / k - f[2]]; }, x = side(X), y = side(Y), q: V3 = [p[0] - o.eye[0], p[1] - o.eye[1], p[2] - o.eye[2]], z = d(q, f), r = canvas.getBoundingClientRect();
    return z < 0.05 ? null : { x: r.left + (d(q, x) / z / d(x, x) + 1) / 2 * r.width, y: r.top + (1 - d(q, y) / z / d(y, y)) / 2 * r.height, front: true };
  };
  const me = makeAsker({ canvas, door: host.door, world: host.world, who, ray, project, sky: (k) => host.call(k), beside: { on: () => !!host.other?.on, set: (on) => host.beside(on) }, into: (on) => { host.on = on; } });
  return Object.defineProperty(me, 'sight', { get() { const s = me.show; return { yaw: me.yaw, pitch: me.pitch, aim: s.offer, at: s.aim?.id ?? null }; } }) as typeof me & { readonly sight: { yaw: number; pitch: number; aim: Show['offer']; at: PieceId | null } };
}
