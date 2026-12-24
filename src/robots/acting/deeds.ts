// The small deeds between jobs (DESIGN.md 2.6): a real cause and a real place each, and a memory longer than a task, so that
// a stream of hours does not show the same thing twice. Which and when is here; how it looks is the character's (character.rest).
//   in character.rest(s, c):   const d = deedOf(s.id); if (d) … d.name, d.t, d.u (0..1), d.at, d.side
import type { Character, Deed, Host, Id, Snap, V3 } from './types';
import { people } from './state';
import { hk } from './math';

export interface Playing { name: string; t: number; dur: number; u: number; at: V3 | null; side: 1 | -1; outline: boolean }
const now = new Map<Id, Playing | null>();
export const deedOf = (id: Id): Playing | null => now.get(id) ?? null;
export const OUTLINE_AGAIN = 600, SIGNATURE_AGAIN = 1800, AN_HOUR = 6;
export class Deeds {
  private last = new Map<string, number[]>(); private next = 0; private n = 0; private ready = false; private p: Playing = { name: '', t: 0, dur: 1, u: 0, at: null, side: 1, outline: false }; private on = false; private at: V3 = { x: 0, y: 0, z: 0 };
  /** Every deed shown: name and moment. For the long watch. */
  log: { name: string; at: number }[] | null = null;
  constructor(readonly ch: Character, readonly host: Host) {}
  private allowed(d: Deed, t: number) { const l = this.last.get(d.name); if (!l?.length) return true; const since = t - l[l.length - 1]; if (since < (isSignature(d) ? SIGNATURE_AGAIN : d.outline ? OUTLINE_AGAIN : 240)) return false; let n = 0; for (const x of l) if (t - x < 3600) n++; return n < AN_HOUR; }
  /** Once an update, before the layers. free: nothing else is being shown (no job, talk, reaction, thought, storm, sleep). */
  step(s: Snap, free: boolean, slow: number) {
    const [a, b] = this.ch.timing.deeds, wait = () => (a + (b - a) * hk(this.n + 17 * s.id.length, 5)) * (1 + 0.6 * slow);
    if (!this.ready) { this.ready = true; this.next = s.now + wait() * 0.4; }
    if (this.on) {
      const p = this.p; p.t += s.dt; p.u = Math.min(1, p.t / p.dur);
      if (p.u >= 1 || !free) { this.on = false; now.set(s.id, null); this.n++; this.next = s.now + wait(); }   // (cut short by something real: the springs take it back)
      return;
    }
    if (!free || s.now < this.next || !this.ch.deeds.length) return;
    // (from a place in the list that differs each time, the first that has its cause and has not been seen lately)
    const D = this.ch.deeds, i0 = Math.floor(hk(this.n, 31 + s.id.length) * D.length);
    for (let k = 0; k < D.length; k++) {
      const d = D[(i0 + k) % D.length]; if (!this.allowed(d, s.now)) continue; const at = d.when(s, this.host); if (!at) continue;
      const p = this.p; p.name = d.name; p.t = 0; p.u = 0; p.dur = d.dur; p.outline = d.outline; p.side = hk(this.n, 7) < 0.5 ? -1 : 1; if (at === true) p.at = null; else { this.at.x = at.x; this.at.y = at.y; this.at.z = at.z; p.at = this.at; }
      this.on = true; now.set(s.id, p); let l = this.last.get(d.name); if (!l) this.last.set(d.name, l = []); l.push(s.now); if (l.length > 8) l.shift(); this.log?.push({ name: d.name, at: s.now }); return;
    }
    this.next = s.now + 5; this.n++;   // (nothing real to do: nothing is done. Asked again a little later)
  }
  stop(s: Snap) { if (this.on) { this.on = false; now.set(s.id, null); this.next = s.now + 5; } }
}
/** A deed that is a way of its own, seen at most twice an hour: its name begins with '*'. */
export const isSignature = (d: Deed) => d.name[0] === '*';

/* ---------- causes the lists share ---------- */
/** Another of the four within r metres and in front of it. */
export const someone = (s: Snap, r = 14, view = 2): V3 | null => { let b: V3 | null = null, d = r; for (const [id, p] of people) { if (id === s.id) continue; const dx = p.x - s.x, dz = p.z - s.z, e = Math.hypot(dx, dz), a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - s.head), Math.cos(Math.atan2(dx, dz) - s.head))); if (e < d && a < view) { d = e; b = p; } } return b; };
/** Someone going by: the same, and walking. */
export const passer = (s: Snap, r = 14): V3 | null => { for (const [id, p] of people) if (id !== s.id && p.speed > 0.05 && Math.hypot(p.x - s.x, p.z - s.z) < r && Math.abs(Math.atan2(Math.sin(Math.atan2(p.x - s.x, p.z - s.z) - s.head), Math.cos(Math.atan2(p.x - s.x, p.z - s.z) - s.head))) < 1.6) return p; return null; };
/** A thing of the island's list within r metres. */
export const itemNear = (s: Snap, host: Host, kinds: string, r = 2): V3 | null => { for (let i = 0; i < 400; i++) { const it = host.item(i); if (it && !it.by && kinds.includes(it.kind) && Math.hypot(it.x - s.x, it.z - s.z) < r) return { x: it.x, y: host.ground(it.x, it.z), z: it.z }; } return null; };
/** The water, if it lies within r metres one way or another. */
export const sea = (s: Snap, host: Host, r = 25): V3 | null => { for (let k = 0; k < 8; k++) { const a = s.head + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.4, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, w = host.water(x, z); if (w > host.ground(x, z) + 0.2) return { x, y: w, z }; } return null; };
/** The nearest standing piece of `what` within r metres. */
export const built = (s: Snap, host: Host, what: Parameters<Host['slot']>[0], n: number, r: number): V3 | null => { for (let k = 0; k < n; k++) { const q = host.slot(what, k); if (q && q.shown && Math.hypot(q.at.x - s.x, q.at.z - s.z) < r) return q.at; } return null; };
