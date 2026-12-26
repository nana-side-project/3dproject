// What a line means and its gesture (DESIGN.md 2.5). The words are the island's; here is only which gesture belongs to them,
// when it falls, and who of the listeners answers. How it looks is the character's own (character.gesture).
//
// Gesture names a character draws (character.gesture(g, age, s, c, h); s.line or s.hears is the line):
//   greet  ask  yes  no  point  look-round  parts  count  ok  not  unknown  give  take  relay  beats  still
//   hungry  sleepy  full-hands  not-seen  busy      (reasons, after a no)
//   think                                        (while it waits for its own answer; age = seconds of it, at = the cause)
import { CH, type Chan } from './types';
import type { Character, Gesture, Id, Line, Snap, V3 } from './types';
import type { JobHands } from './hands';
import type { Gaze } from './gaze';
import { eyesOf, people } from './state';
import { hk } from './math';

const NO: Record<string, string> = { hungry: 'hungry', sleepy: 'sleepy', 'hands-full': 'full-hands', 'not-seen': 'not-seen', 'busy-shells': 'busy' };
/** The meaning of an act, and how many beats it has. */
export function meaning(act: string, f: any): { name: string; beats: number; why?: string } {
  const n = (a: unknown) => Math.min(4, Math.max(1, Array.isArray(a) ? a.length : 1));
  if (act === 'greet') return { name: 'greet', beats: 1 };
  if (act === 'ask-where') return { name: 'look-round', beats: 1 };
  if (/^(ask|offer)/.test(act)) return { name: 'ask', beats: 1 };
  if (/^(accept|agree)/.test(act) || act === 'noted' || act === 'will-go') return { name: 'yes', beats: 1 };
  if (act === 'refuse') return { name: 'no', beats: 2, why: NO[f?.why] };
  if (act === 'decline-help' || act === 'object-proposal' || act === 'forbid') return { name: 'no', beats: 2 };
  if (act === 'tell-where' || act === 'warn' || act === 'found') return { name: 'point', beats: 1 };
  if (act === 'assign' || act === 'assign-prep') return { name: 'parts', beats: n(f?.parts ?? f?.deeds) };
  if (/^(order|propose|plan|counter|lecture|teach)$/.test(act)) return { name: 'parts', beats: 1 + (f?.why || f?.mine ? 1 : 0) };
  if (act === 'tell-progress') return { name: 'count', beats: n(f?.counts) }; if (act === 'tell-day') return { name: 'count', beats: n(f?.did) }; if (act === 'tell-night') return { name: 'count', beats: 1 + (f?.mark !== undefined ? 1 : 0) }; if (act === 'tell-measure') return { name: 'count', beats: 1 };
  if (act === 'tell-result') return { name: f?.ok === false ? 'not' : 'ok', beats: 1 }; if (act === 'tell-guess-status') return { name: f?.held === false ? 'not' : 'ok', beats: 1 }; if (act === 'helped') return { name: 'ok', beats: 1 };
  if (act === 'dont-know' || act === 'heard-wrong' || act === 'correct') return { name: 'unknown', beats: 1 };
  if (act === 'hand-over') return { name: 'give', beats: 1 }; if (act === 'received') return { name: 'take', beats: 1 };
  if (act === 'relay') return { name: 'relay', beats: 1 };
  return { name: 'beats', beats: 2 };
}
/** Whom a line concerns: the one it is said to, else the ones it names. */
export function concerns(l: Line): Id[] { const f = l.frame as any, out: Id[] = []; const add = (x: any) => { if (x && x !== l.who && !out.includes(x)) out.push(x); }; add(l.to); add(f?.to); add(f?.from); if (Array.isArray(f?.parts)) for (const p of f.parts) add(p.who); if (Array.isArray(f?.who)) for (const w of f.who) add(w); return out.slice(0, 2); }

// Each character names its strokes its own way: Lantern and Kamemaru by the act of the line, Rakko by a few of its own.
const RAKKO: Record<string, string> = { yes: 'nod', no: 'refuse', 'look-round': 'where', ok: 'result', not: 'result', unknown: 'dont-know', give: 'handover', take: 'handover' };
/** The name under which this character draws it. '' : it has no stroke of its own for that. */
export function spoken(id: Id, name: string, act: string): string {
  if (id === 'dot') return name; if (id === 'rakko') return RAKKO[name] ?? (/^(hungry|sleepy|full-hands|not-seen|busy)$/.test(name) ? '' : name);
  if (name === 'yes') return 'accept'; if (name === 'ok' || name === 'not') return act + ' ' + name; if (name === 'full-hands') return id === 'lantern' ? 'full' : ''; if (/^(hungry|sleepy|not-seen|busy)$/.test(name)) return ''; return act || name;
}

export class Talk {
  private act = '';
  private g: Gesture = { name: 'still', main: 0.3, dur: 1, beats: 1, at: null, carry: false }; private why: Gesture = { name: '', main: 0.4, dur: 1, beats: 1, at: null, carry: false }; private last: Line | null = null; private role: 'say' | 'hear' | '' = ''; private start = 0; private t = 0; private answers = false; private conv = -1; private on = false; private causeAt: V3 | null = null; private into: V3 = { x: 0, y: 0, z: 0 }; private cause: V3 = { x: 0, y: 0, z: 0 }; private think: Gesture = { name: 'think', main: 0, dur: 99, beats: 0, at: null, carry: true };
  /** It speaks or listens (so smaller things wait). */
  busy = false;
  constructor(readonly ch: Character, readonly gaze: Gaze) {}
  begin(s: Snap) {
    const l = s.line ?? s.hears, role = s.line ? 'say' : s.hears ? 'hear' : ''; this.busy = !!l; this.t += s.dt;
    if (l && (l !== this.last || role !== this.role)) {
      const slow = this.ch.timing.answer === 'exchange'; this.last = l; this.role = role; this.act = role === 'say' ? l.act : '';
      if (role === 'say') { const m = meaning(l.act, l.frame); this.set(m.name, m.beats, l.dur, 0.3, l.at, slow); this.start = this.ch.timing.delay * 0.3; this.t = l.age; this.on = !(slow && this.conv === l.conv && m.name === 'beats'); this.why.name = m.why ?? ''; }
      else {
        // (one or two answer a line, never two within .4 s of each other; the rest are still and look)
        const whom = concerns(l); let k = whom.indexOf(s.id); if (k < 0 && !whom.length) { let near = '' as Id | '', d = 1e9; const a = people.get(l.who); if (a) for (const [id, p] of people) { if (id === l.who) continue; const e = Math.hypot(p.x - a.x, p.z - a.z); if (e < d) { d = e; near = id; } } if (near === s.id) k = 0; }
        this.answers = k >= 0 && !(slow && this.conv === l.conv); this.on = this.answers; this.set('yes', 1, slow ? 3 : Math.min(1.4, 0.6 + this.ch.timing.delay), 0.4, null, slow); if (/^ask|^(offer|hand-over)/.test(l.act)) this.on = this.answers && slow;   // (a question is answered by words, not by a nod)
        this.start = l.dur * (0.45 + 0.1 * hk(l.conv, s.id.length)) + this.ch.timing.delay + k * 0.55; this.t = l.age; this.why.name = '';
      }
      this.conv = this.on ? l.conv : this.conv;
    } else if (!l) { this.last = null; this.role = ''; }
    // (Kamemaru's nod may go on into the next line)
    if (!l && !(this.g.carry && this.t < this.start + this.g.dur)) this.on = false;
  }
  private set(name: string, beats: number, dur: number, main: number, at: V3 | null, carry: boolean) { const g = this.g; g.name = name; g.beats = beats; g.dur = carry ? Math.max(3, dur) : Math.max(0.7, dur); g.main = main; g.at = at; g.carry = carry; }
  apply(s: Snap, c: Chan, h: JobHands) {
    if (!this.on) return false; const age = this.t - this.start, g = this.g; if (age < 0 || age > g.dur) return this.busy;
    const id = this.ch.id; if (this.why.name && age > g.dur * 0.5 && spoken(id, this.why.name, this.act)) { this.why.dur = g.dur * 0.5; this.why.at = g.at; this.out(this.why, age - g.dur * 0.5, s, c, h); } else this.out(g, age, s, c, h); return true;
  }
  private shown: Gesture = { name: '', main: 0, dur: 1, beats: 1, at: null, carry: false };
  private out(g: Gesture, age: number, s: Snap, c: Chan, h: JobHands) { const o = Object.assign(this.shown, g); o.name = spoken(this.ch.id, g.name, this.act); if (o.name) this.ch.gesture(o, age, s, c, h); }
  /** Waiting for its own answer (2, "Thinking"): the cause first, a second of it; then the pose, with a glance back now and then. */
  thinking(s: Snap, c: Chan, h: JobHands, lastWork: V3 | null) {
    if (s.thinking < 0) { this.causeAt = null; return false; }
    if (!this.causeAt) { const w = s.thinkWhy, p = w === 'heard' || w === 'asked' ? this.nearest(s) : w === 'storm' ? { x: s.x + s.windX * 5 + 2, y: s.y + 6, z: s.z + s.windZ * 5 + 2 } : w === 'none' ? null : s.look ?? lastWork; if (p) { this.cause.x = p.x; this.cause.y = p.y; this.cause.z = p.z; this.causeAt = this.cause; } }
    const t = s.thinking, seed = s.spell * 7 + 3; let at = 1, n = 0; while (at < t) { at += 4 + 3 * hk(seed, n++); } const since = t - (at - (4 + 3 * hk(seed, Math.max(0, n - 1))));
    const glance = t < 1.9 || (n > 1 && since < 0.9); if (glance && this.causeAt) this.gaze.look(this.causeAt, 0.98, 'cause');
    // (between the glances at nothing outside: a spot on the ground a step ahead, now to this side, now to that; the weight goes over with it)
    else if (t > 1.9) { const k = Math.floor(t / 2.3), f = Math.min(1, (t - k * 2.3) / 0.9), sd = (i: number) => (i % 2 ? 1 : -1) * (0.25 + 0.3 * hk(seed, 40 + i)), e = f * f * (3 - 2 * f), a = s.head + sd(k), v = sd(k - 1) + (sd(k) - sd(k - 1)) * e; this.into.x = s.x + Math.sin(a) * 1.3; this.into.z = s.z + Math.cos(a) * 1.3; this.into.y = s.y + 0.12 + 0.5 * hk(seed, 60 + k); this.gaze.look(this.into, 0.97, 'thought' + (k % 2)); c[CH.bodyX] += 0.022 * v; c[CH.chestRoll] -= 0.05 * v; c[CH.headRoll] += 0.16 * v; }
    this.think.at = this.causeAt; this.think.beats = n; if (t > 1.5 && s.id === 'dot') this.ch.gesture(this.think, t - 1.5, s, c, h); return true;
  }
  private nearest(s: Snap): V3 | null { let b: V3 | null = null, d = 8; for (const [id, p] of people) { if (id === s.id) continue; const e = Math.hypot(p.x - s.x, p.z - s.z); if (e < d) { d = e; b = p; } } return b; }
}
void eyesOf;
