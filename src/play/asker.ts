// One person at the isle, whole: keys and fingers, the hands (actors/person.ts), the words on the screen, and the isle's own save. The page gives
// its camera's rays and the weather, and asks here where one looks and what is in hand. Nothing in it touches the isle but through the Door.
import type { Door, V3, World } from '../isle/types';
import type { Who } from '../actors/bodies';
import { person, type Input } from '../actors/person';
import { makeKeys, type Ray } from './keys';
import { makePanel, type Weather } from './panel';
import { clearOwnSave, isleSave, ownSave } from './own-save';

export interface AskerFrom {
  canvas: HTMLCanvasElement; door: Door; world: World; who: Who;
  /** a ray of the page's camera through the picture at x, y, -1..1, x right, y up */ ray(x: number, y: number): Ray;
  /** where a place is on the screen, css px */ project(p: V3): { x: number; y: number; front: boolean } | null;
  sky(k: Weather | null): void; body?(w: Who): void; /** told as one goes into the body and out of it */ into?(on: boolean): void;
}
const EVERY = 20;   // s between two saves
export function makeAsker(o: AskerFrom) {
  let on = false, since = 0, told = false; const url = (f: (u: URL) => void) => { const u = new URL(location.href); f(u); return u.toString(); };
  const near = (x: number, y: number) => { const f = hands.show.offer, p = f && o.project(f.pose.p); return !!p && p.front && Math.hypot(p.x - x, p.y - y) < 64; };
  const keys = makeKeys({ canvas: o.canvas, ray: o.ray, onPiece: near, menu: () => panel.toggle(), esc: () => { if (panel.menuOpen) panel.toggle(); } });
  let input: Input; const hands = person(() => input);
  const save = () => { since = 0; if (ownSave.gone) return; const ok = isleSave.write(o.world.save()); if (ok) told = false; else if (!told) { told = true; panel.say('保存の空きが足りません。最後に残せた所までは残っています。', 12); } };
  const hold = (now: boolean) => { if (now === on) return; on = now; keys.hold(now); panel.enter(now); o.into?.(now); if (!now) { o.door.drive({ go: o.door.view().me.head, pace: 0, keep: false }); save(); panel.say('体から出ました。「メニュー」から戻れます。', 8); } };
  const clear = (to: string) => { clearOwnSave(); location.replace(to); };
  const panel = makePanel({ keys, who: o.who, project: o.project, sky: o.sky, enter: () => hold(true), leave: (keep) => (keep ? hold(false) : clear(url((u) => u.searchParams.delete('play')))), again: () => clear(url(() => {})),
    body: (w) => { if (o.body) o.body(w); else { save(); location.replace(url((u) => (w === 'newcomer' ? u.searchParams.delete('body') : u.searchParams.set('body', w)))); } } });
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  return {
    get on() { return on; }, get yaw() { return keys.yaw; }, get pitch() { return keys.pitch; }, show: hands.show, keys, panel, save,
    /** Looks that way; as one comes in. */ look(yaw: number, pitch = keys.pitch) { keys.yaw = yaw; keys.pitch = pitch; },
    enter: () => hold(true), leave: () => hold(false),
    /** Once a step of the isle, before the isle's own. */
    step(dt: number) { if (!on || panel.menuOpen) { o.door.drive({ go: o.door.view().me.head, pace: 0, keep: false }); if (on) keys.take(dt); return; } input = keys.take(dt); hands.step(o.door, dt); },
    /** Once a frame, when the camera is set. */
    frame(dt: number) { panel.draw(on ? o.door.view() : null, hands.show, dt); since += dt; if (since >= EVERY) save(); },
  };
}
export type Asker = ReturnType<typeof makeAsker>;
