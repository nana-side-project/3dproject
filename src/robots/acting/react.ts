// What just happened to it (DESIGN.md 1.6): events kept with their age, one shown at a time, its size from the weight of the
// event in the world, never from dice. How it looks is the character's own (character.react); here is only which, when, how long.
import type { Chan, Character, Ev, EvKind, Id, Snap, V3 } from './types';
import type { JobHands } from './hands';
import type { Gaze } from './gaze';

const RANK: Partial<Record<EvKind, number>> = { stormcall: 9, blocked: 8, weak: 8, cold: 8, stuck: 8, doze: 8, woke: 7, confirmed: 6, refuted: 6, milestone: 6, failed: 5, empty: 5, badnut: 5, snapped: 5, turnedback: 5, lost: 5, gone: 5, noway: 5, nowhere: 5, timeout: 4, unavailable: 4, refused: 4, 'steps-done': 4, 'not-yet': 4, felled: 4, first: 3, alarm: 6, swell: 6, hit: 5, miss: 5, note: 3 };
/** How long each size is shown (s), before the character's own slowness. */
const LONG: Record<Id, [number, number, number]> = { dot: [0.7, 1.6, 2.3], lantern: [0.8, 1.4, 2], rakko: [0.4, 0.8, 1.4], kame: [2, 2.8, 4] };
const SETBACK = /^(gone|noway|nowhere|blocked|timeout|unavailable|refused)$/;
/** Told by the acting to a character: the event with `age` counted from the first moment of its showing, u 0..1 through it. */
export interface Shown { e: Ev; t: number; dur: number; u: number }
export class React {
  private list: Ev[] = []; private cur: Shown | null = null; private seen = 0; private told = new Map<string, { t: number; x: number; z: number }>(); private clock = 0;
  constructor(readonly ch: Character, readonly gaze: Gaze) {}
  event(e: Ev) { if (e.size === 0 && e.kind !== 'felled' && e.kind !== 'woke' && e.kind !== 'ashore' && e.kind !== 'roof') return;
    // (the island may try the same thing at the same place again and again, each time to no avail: seen once, it is known)
    const l = this.told.get(e.kind), x = e.at?.x ?? 0, z = e.at?.z ?? 0; if (l && SETBACK.test(e.kind) && this.clock - l.t < 300 && Math.hypot(x - l.x, z - l.z) < 1.5) return; if (l) { l.t = this.clock; l.x = x; l.z = z; } else this.told.set(e.kind, { t: this.clock, x, z });
    this.list.push({ ...e, at: e.at ? { ...e.at } : null }); if (this.list.length > 6) this.list.shift(); }
  /** How long this one is shown by this character (s). */
  /** Dot looks at what came out right first, and nods then: both at once and the nod is lost in the look (s). */
  static lead(id: Id, e: Ev) { return id === 'dot' && e.at && e.size > 0 && /^(confirmed|milestone|raised|fitted)$/.test(e.kind) ? 0.7 : 0; }
  static long(id: Id, e: Ev) {
    const k = e.kind, bad = /^(gone|noway|nowhere|blocked|timeout|unavailable|refuted|failed|not-yet|empty|lost|badnut|fumble)$/.test(k);
    if (id === 'kame') return k === 'swell' || k === 'stormcall' || k === 'alarm' ? 10 : bad || k === 'ashore' ? 6 : k === 'woke' ? 5 : k === 'accepted' || k === 'refused' ? 4 : e.size < 1 ? 2.8 : 7.4;
    if (id === 'rakko') return k === 'weak' ? 6 : k === 'gone' || k === 'failed' ? 4.3 : k === 'empty' ? 5 : k === 'woke' ? 3.9 : k === 'swell' || k === 'stormcall' || k === 'alarm' ? 3 : Math.max(2.1, LONG[id][e.size]);
    if (id === 'lantern') return k === 'swell' || k === 'stormcall' || k === 'alarm' ? 4.5 : Math.max(3, LONG[id][e.size] + 1.2);
    return k === 'felled' ? 3 : k === 'woke' ? 2.5 : LONG[id][e.size] + React.lead(id, e);
  }
  get now(): Shown | null { return this.cur; }
  /** Before the layers. shut: something of a higher order holds it (a talk), so reactions wait. */
  begin(s: Snap, shut: boolean) {
    this.clock += s.dt; this.seen = s.jump || s.hidden ? 0 : this.seen + s.dt;
    for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; e.age += s.dt; if (e.age > 6 || this.seen < 2 && e.age > 2) this.list.splice(i, 1); }
    const c = this.cur; if (c) { c.t += s.dt; c.u = Math.min(1, c.t / c.dur); if (c.t >= c.dur) this.cur = null; }
    let best = -1, r = -1; for (let i = 0; i < this.list.length; i++) { const k = RANK[this.list[i].kind] ?? 1; if (k > r) { r = k; best = i; } }
    const cut = this.cur && best >= 0 && r > (RANK[this.cur.e.kind] ?? 1) + 1;
    if (best < 0 || (this.cur && !cut) || shut && r < 8) return;
    // (its own delay before it answers)
    const e = this.list[best]; if (e.age < this.ch.timing.delay) return; this.list.splice(best, 1); this.cur = { e: { ...e, age: 0 }, t: 0, dur: React.long(s.id, e) * (1 + 0.3 * (this.ch.timing.delay > 0.5 ? 0 : 0)), u: 0 };
  }
  private ahead: V3 = { x: 0, y: 0, z: 0 };
  private level(s: Snap) { const a = this.ahead; a.x = s.x + Math.sin(s.head) * 3; a.y = s.y + 0.7; a.z = s.z + Math.cos(s.head) * 3; return a; }
  apply(s: Snap, c: Chan, h: JobHands) {
    const n = this.cur; if (!n) return; n.e.age = n.t + (s.id === 'lantern' ? this.ch.timing.delay : 0);   // (Lantern counts from the moment it happened, the others from their answer)
    const at: V3 | null = n.e.at, lead = React.lead(s.id, n.e);
    if (lead && at) { if (n.t < lead + 0.05) { this.gaze.look(at, 0.97, 'event'); return; } n.e.age = n.t - lead; this.gaze.look(this.level(s), 0.97, 'nod'); const w = n.e.at; n.e.at = null; this.ch.react(n.e, s, c, h); n.e.at = w; return; }
    // (a setback: the fact is looked at first, then outward for what is next. Never down for long)
    if (at && n.t < Math.min(3, n.dur * 0.6)) this.gaze.look(at, 0.97, 'event'); this.ch.react(n.e, s, c, h);
  }
}
