// What just happened to it (DESIGN.md 1.6): events kept with their age, one shown at a time, its size from the weight of the
// event in the world, never from dice. How it looks is the character's own (character.react); here is only which, when, how long.
import type { Chan, Character, Ev, EvKind, Id, Snap, V3 } from './types';
import type { JobHands } from './hands';
import type { Gaze } from './gaze';

const RANK: Partial<Record<EvKind, number>> = { stormcall: 9, blocked: 8, weak: 8, cold: 8, stuck: 8, doze: 8, woke: 7, confirmed: 6, refuted: 6, milestone: 6, failed: 5, empty: 5, badnut: 5, snapped: 5, turnedback: 5, lost: 5, gone: 5, noway: 5, nowhere: 5, timeout: 4, unavailable: 4, refused: 4, 'steps-done': 4, 'not-yet': 4, felled: 4, first: 3, alarm: 6, swell: 6, hit: 5, miss: 5, note: 3 };
/** How long each size is shown (s), before the character's own slowness. */
const LONG: Record<Id, [number, number, number]> = { dot: [0.5, 0.9, 1.6], lantern: [0.8, 1.4, 2], rakko: [0.4, 0.8, 1.4], kame: [2, 2.8, 4] };
/** Told by the acting to a character: the event with `age` counted from the first moment of its showing, u 0..1 through it. */
export interface Shown { e: Ev; t: number; dur: number; u: number }
export class React {
  private list: Ev[] = []; private cur: Shown | null = null; private wait = 0; private seen = 0;
  constructor(readonly ch: Character, readonly gaze: Gaze) {}
  event(e: Ev) { if (e.size === 0 && e.kind !== 'felled' && e.kind !== 'woke' && e.kind !== 'ashore' && e.kind !== 'roof') return; this.list.push({ ...e, at: e.at ? { ...e.at } : null }); if (this.list.length > 6) this.list.shift(); }
  /** How long this one is shown by this character (s). */
  static long(id: Id, e: Ev) { return e.kind === 'felled' ? 3 : e.kind === 'woke' ? 2.5 : LONG[id][e.size]; }
  get now(): Shown | null { return this.cur; }
  /** Before the layers. shut: something of a higher order holds it (a talk), so reactions wait. */
  begin(s: Snap, shut: boolean) {
    this.seen = s.jump || s.hidden ? 0 : this.seen + s.dt;
    for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; e.age += s.dt; if (e.age > 6 || this.seen < 2 && e.age > 2) this.list.splice(i, 1); }
    const c = this.cur; if (c) { c.t += s.dt; c.u = Math.min(1, c.t / c.dur); if (c.t >= c.dur) this.cur = null; }
    let best = -1, r = -1; for (let i = 0; i < this.list.length; i++) { const k = RANK[this.list[i].kind] ?? 1; if (k > r) { r = k; best = i; } }
    const cut = this.cur && best >= 0 && r > (RANK[this.cur.e.kind] ?? 1) + 1;
    if (best < 0 || (this.cur && !cut) || shut && r < 8) return;
    // (its own delay before it answers)
    const e = this.list[best]; if (e.age < this.ch.timing.delay) return; this.list.splice(best, 1); this.cur = { e: { ...e, age: 0 }, t: 0, dur: React.long(s.id, e) * (1 + 0.3 * (this.ch.timing.delay > 0.5 ? 0 : 0)), u: 0 };
  }
  apply(s: Snap, c: Chan, h: JobHands) {
    const n = this.cur; if (!n) return; n.e.age = n.t; const at: V3 | null = n.e.at;
    // (a setback: the fact is looked at first, then outward for what is next. Never down for long)
    if (at && n.u < (n.e.size === 2 ? 0.7 : 0.55)) this.gaze.look(at, 0.97, 'event'); this.ch.react(n.e, s, c, h);
  }
}
