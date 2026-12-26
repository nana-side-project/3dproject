// How a job is played: clocks, strokes, chapters, and the building blocks the four share (DESIGN.md 3).
//
// Everything here is a pure sum of (snapshot, the character's timing, the clock). A block writes channels (goals; the actor's
// springs follow them), says where a thing is, and sends the hands. It keeps nothing, so it can be entered at any moment and
// left at any moment.
import * as THREE from 'three';
import { CH, type Chan, type Grip, type Host, type Id, type Quat, type Side, type Snap, type Timing, type V3, type Work } from './types';
import { hk, lerp, noise } from './math';
import { L, R, inWorld, onThing, type JobHands, type Target } from './hands';
import { TOOL_EDGE, WEIGHT, forkLength, lately, passOn, passed, spot, type JobProps, type Spot } from './props';
import { people } from './state';

/** Who does it: the character's own numbers and ways, handed to every block. dollOf(id) in this file gives a plain one. */
export interface Doer {
  id: Id; timing: Timing;
  /** How a kind of thing rides: where on the body, which grips. */
  carry(kind: string, s: Snap): Carry;
  /** Going down to a point y above the ground and `ahead` of its feet; k 0..1. Dot needs none: the actor bends him by the hands' goals. */
  down?(c: Chan, y: number, ahead: number, k: number, s: Snap): void;
  /** Leaning against a weight w (0..1). */
  weigh?(c: Chan, w: number, s: Snap): void;
}
/** How a kind of thing rides: where on the body, which grips, how many hands. */
export interface Carry { spot: Spot; grips: readonly Grip[]; hands: 0 | 1 | 2; side: Side; shape: string; size: number }   // hands 0: it rides by itself (tray, nape); `side` is then the hand that puts it there

/* ---------- clocks ---------- */
export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a || 1e-6));
export const smooth = (x: number, a = 0, b = 1) => { const t = span(x, a, b); return t * t * (3 - 2 * t); };
export const jerk = (x: number, a = 0, b = 1) => { const t = span(x, a, b); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Up over [a, b], held, down over [c, d]. */
export const plateau = (x: number, a: number, b: number, c: number, d: number) => smooth(x, a, b) * (1 - smooth(x, c, d));
/** Seconds a viewer still sees of this job; endless for one the world ends (3.1: no closing phase is ever begun there). */
export const leftOf = (s: Snap) => s.ends === 'world' ? Infinity : s.leftSeen;
/** How far the arms have come up on the way there: 0 until 1.5 s before the stop, 1 at it (3.1). */
export const coming = (s: Snap) => s.arrived ? 1 : s.speed > 0.02 ? 1 - clamp(s.togo / (s.speed * 1.5)) : 0;

/** PICK and PUT by the character's own shares of the time (2, table). Each 0..1. */
export interface PickClock { look: number; reach: number; grip: number; lift: number; settle: number; held: boolean }
export function pickClock(d: Doer, t: number, dur: number, heavy = 0): PickClock {
  const [a, b, g, l] = d.timing.pick, u = t / dur, end = Math.min(0.95, g + (l - g) * (1 + 0.4 * heavy * 0.6));
  return { look: span(u, 0, a), reach: span(u, a * 0.6, b), grip: span(u, b, g), lift: span(u, g, end), settle: span(u, end, 1), held: u >= b };
}
export interface PutClock { look: number; lower: number; open: number; off: number; after: number }
export function putClock(d: Doer, t: number, dur: number): PutClock { const [a, b, o, f] = d.timing.put, u = t / dur; return { look: span(u, 0, a), lower: span(u, a * 0.7, b), open: span(u, b, o), off: span(u, o, f), after: span(u, f, 1) }; }

/** A stroke of a tool: lift 1 at the top, 0 on the mark. hit: contacts so far. since: seconds after the last one. */
export interface Stroke { lift: number; hit: number; since: number; size: number; off: number; phase: 'wait' | 'stuck' | 'back' | 'wind' | 'top' | 'fall' | 'rest'; u: number; bout: number; inBout: number; next: number }
/** Wind-up 45%, stop at the top 8%, fall 17% speeding up, stuck 10%, back 20% (3.1). The first contact lands one period after
 *  t0, the last at t1 exactly (t1 = Infinity: no last). Bouts of 4 to 9 with a rest between, size ±20%, period ±12%, about one
 *  in twelve off its line. */
export function strokes(t: number, t0: number, t1: number, period: number, n: number, bouts: [number, number] = [4, 9], rest = 1.4): Stroke {
  let from = t0, hits = 0, bout = 0, left = bouts[0] + Math.floor(hk(n, 900) * (bouts[1] - bouts[0] + 1)), inBout = 0;
  for (let i = 0; i < 4000; i++) {
    const pause = hits && inBout === 0 ? rest * (0.8 + 0.5 * hk(n, 700 + bout)) : 0, P = period * (1 + 0.24 * (hk(n, i) - 0.5));
    let at = from + pause + P; if (at > t1 - 0.62 * period) at = t1;
    if (t < at || at >= t1) {
      const size = 0.8 + 0.4 * hk(n, 300 + i), off = hk(n, 500 + i) < 1 / 12 ? (hk(n, 600 + i) - 0.5) * 2 : 0, since = hits || t > t1 ? Math.max(0, t >= t1 ? t - t1 : t - from) : 99, base = { hit: hits + (t >= t1 ? 1 : 0), since, size, off, bout, inBout, next: at - t };
      if (t < t0) return { ...base, lift: 0.25, phase: 'wait', u: 0 };
      if (t >= t1) return { ...base, lift: 0.3 * smooth(t - t1, 0.12, 0.5), phase: 'rest', u: 1 };
      const w = at - from, tail = P * 0.7;   // (the last seven tenths are the wind-up, the stop and the fall)
      const a = t - from, b = at - t;
      if (hits && a < 0.1 * P) return { ...base, lift: 0, phase: 'stuck', u: a / (0.1 * P) };
      if (b > tail) { const back = hits ? smooth(a, 0.1 * P, 0.3 * P) : 1; return { ...base, lift: 0.28 * back, phase: a < 0.3 * P ? 'back' : 'rest', u: clamp(a / Math.max(1e-3, w - tail)) }; }
      const u = 1 - b / tail; if (u < 0.643) return { ...base, lift: 0.28 + 0.72 * smooth(u, 0, 0.643) * size, phase: 'wind', u: u / 0.643 };
      const top = 0.28 + 0.72 * size; if (u < 0.757) return { ...base, lift: top, phase: 'top', u: (u - 0.643) / 0.114 };
      const f = (u - 0.757) / 0.243; return { ...base, lift: top * (1 - f * f), phase: 'fall', u: f };
    }
    hits++; from = at; if (++inBout >= left) { inBout = 0; bout++; left = bouts[0] + Math.floor(hk(n, 900 + bout) * (bouts[1] - bouts[0] + 1)); }
  }
  return { lift: 0, hit: hits, since: 9, size: 1, off: 0, phase: 'rest', u: 0, bout, inBout, next: 9 };
}
/** The knock of a blow running up the body: call with 0 (arm), .05 (chest), .08 (head) of delay. 1 at once, gone in .2 s. */
export const jolt = (since: number, delay = 0) => { const x = since - delay; return x < 0 || x > 0.3 ? 0 : Math.sin(Math.min(1, x / 0.3) * Math.PI * 2) * Math.exp(-x * 14); };

/** Long jobs in parts: set up, work, change side, look it over, clear away. Names come in the order given; lengths from the spell. */
export interface Chapter { name: string; i: number; t: number; u: number; len: number; side: number }
export function chapter(s: Snap, names: readonly string[], weights: readonly number[], t0 = 2, t1 = s.dur - 3): Chapter {
  const T = s.ends === 'world' ? 60 : Math.max(1, t1 - t0), t = s.t - t0; let sum = 0; const w: number[] = [];
  for (let i = 0; i < names.length; i++) { w.push(weights[i] * (0.75 + 0.5 * hk(s.spell, 40 + i))); sum += w[i]; }
  let x = clamp(t, 0, Infinity), round = 0; if (s.ends === 'world') { round = Math.floor(x / T); x -= round * T; } else x = Math.min(x, T - 1e-4);
  for (let i = 0; i < names.length; i++) { const len = w[i] / sum * T; if (x < len || i === names.length - 1) return { name: names[i], i: i + round * names.length, t: x, u: clamp(x / len), len, side: hk(s.spell, 80 + i + round * 7) < 0.5 ? -1 : 1 }; x -= len; }
  return { name: names[0], i: 0, t: 0, u: 0, len: T, side: 1 };
}

/* ---------- the body toward a thing ---------- */
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();
/** A point of the world in the drawn body's own frame (metres: x to its left, z ahead, y above its feet). */
export function local(p: JobProps, at: V3, out = _v) { return p.root.worldToLocal(out.set(at.x, at.y, at.z)).multiplyScalar(p.body.scale); }
/** Weight in the arms: leans against it, sinks a little. */
export function burden(d: Doer, s: Snap, c: Chan, kind: string, w = 1) {
  const k = (WEIGHT[kind] ?? 0.4) * w; if (d.weigh) { d.weigh(c, k, s); return; }
  if (d.id === 'dot') { c[CH.chestPitch] -= 0.2 * k; c[CH.bodyPitch] -= 0.045 * k; c[CH.headPitch] += 0.2 * k; c[CH.bodyY] -= 0.018 * k; } else if (d.id === 'lantern') c[CH.bodyY] -= 0.03 * k; else if (d.id === 'rakko') c[CH.bodyPitch] -= 0.12 * k;
}

/* ---------- blocks ---------- */
/** What it holds, whatever else it does (layer 4). A job that has already said where the held thing is keeps it. */
export function carry(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, kind = s.holding) {
  if (!kind || p.frame('held')) return; const k = d.carry(kind, s), th = p.it('held', k.shape).scaled(k.size); th.by = 'hand'; th.at(k.spot.on, k.spot.p, k.spot.q);
  burden(d, s, c, kind);
  const g = k.grips.length ? k.grips : th.grips; if (!g.length) return; if (k.hands === 2) { if (!h.busy(L)) h.to(L, onThing('held', g[0])); if (!h.busy(R)) h.to(R, onThing('held', g[1] ?? g[0])); } else if (k.hands === 1 && !h.busy(k.side)) h.to(k.side, onThing('held', g[0]));
}
/** What lies there: which thing, where, how big, and the island's number for it (so its own drawing can be hidden from the touch on). */
export interface Lying { key?: string; kind: string; shape: string; lie: Spot; size: number; item?: number }
/** PICK (3.1): looks, reaches, grips, lifts from the ground to where it is carried. Returns its clock. Until the grip nothing
 *  of ours is drawn when the island has the thing itself (`item`): one image of a thing at a time. */
export function pick(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: Lying, t = s.t, dur = s.dur): PickClock {
  const heavy = WEIGHT[w.kind] ?? 0.4, k = pickClock(d, t, dur, heavy), cr = d.carry(w.kind, s), mid = w.lie.p, key = w.key ?? 'held', v = local(p, mid, _w), y = v.y, far = Math.hypot(v.x, v.z);
  // (first try: the arms go straight and the hips sink before anything heavy leaves the ground)
  const down = jerk(k.reach, 0, 0.85), up = jerk(k.lift, 0.12 * heavy, 1), strain = heavy * plateau(k.lift, 0, 0.12, 0.3, 0.6);
  d.down?.(c, y, far, down * (1 - up), s); c[CH.bodyY] -= 0.02 * strain * down;
  burden(d, s, c, w.kind, up); c[CH.bodyY] -= 0.03 * heavy * Math.sin(Math.PI * k.settle);
  p.look(mid, 1 - up * 0.8);
  const th = p.it(key, w.shape).scaled(w.size), rise = span(k.lift, 0.18 * heavy, 1); th.by = 'hand';
  if (rise > 0) th.goes(w.lie, cr.spot, rise, 0.03); else th.at(w.lie.on, w.lie.p, w.lie.q);
  const g = cr.grips.length ? cr.grips : th.grips;
  if (cr.hands === 2) { const [a, b] = swap(p, w.lie, g); h.to(L, onThing(key, a), k.reach, 0.04); h.to(R, onThing(key, b), k.reach, 0.04); } else if (g.length && (cr.hands || k.settle < 0.35)) h.to(cr.side, onThing(key, g[0]), k.reach, 0.04);
  if (w.item !== undefined) { if (k.held) p.veil(w.item); else th.unseen(); }
  return k;
}
/** Two grips so that the left hand has the one on its own side as the thing lies. */
const pair2: [Grip, Grip] = [null as any, null as any];
export function swap(p: JobProps, lie: Spot, g: readonly Grip[]): [Grip, Grip] {
  pair2[0] = g[0]; pair2[1] = g[1] ?? g[0]; if (g.length < 2) return pair2;
  const x = (a: Grip) => { _w.set(a.p.x, a.p.y, a.p.z).applyQuaternion(_q.set(lie.q.x, lie.q.y, lie.q.z, lie.q.w)); _w.x += lie.p.x; _w.y += lie.p.y; _w.z += lie.p.z; return lie.on === '' ? p.root.worldToLocal(_w).x : _w.x; };
  if (x(g[0]) < x(g[1])) { pair2[0] = g[1]; pair2[1] = g[0]; } return pair2;
}
/** PUT (3.1): from where it is carried to its place, knees first; hands stay, open, come away. */
export function put(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, kind: string, to: Spot, t = s.t, dur = s.dur, size?: number): PutClock {
  const heavy = WEIGHT[kind] ?? 0.4, k = putClock(d, t, dur), cr = d.carry(kind, s), v = local(p, to.p, _w), y = v.y, far = Math.hypot(v.x, v.z), low = jerk(k.lower, 0, 0.9), up = jerk(k.off * 0.5 + k.after * 0.5);
  d.down?.(c, y, far, low * (1 - up), s); burden(d, s, c, kind, 1 - low); c[CH.bodyY] -= 0.012 * heavy * plateau(k.after, 0.1, 0.4, 0.6, 1);
  p.look(to.p, smooth(k.look) * (1 - 0.7 * k.after));
  const th = p.it('held', cr.shape).scaled(size ?? cr.size); th.by = k.open < 1 ? 'hand' : 'stand-in'; if (k.lower > 0) th.goes(cr.spot, to, k.lower, 0.02); else th.at(cr.spot.on, cr.spot.p, cr.spot.q);
  const g = cr.grips.length ? cr.grips : th.grips;
  if (k.open < 1 && g.length) { if (cr.hands === 2) { const [a, b] = swap(p, to, g); h.to(L, onThing('held', a)); h.to(R, onThing('held', b)); } else h.to(cr.side, onThing('held', g[0]), cr.hands ? 1 : span(t / dur, 0, d.timing.put[0] * 0.7)); }
  return k;
}
/** The Work of a thing that lies or will lie at `at` (character.work): its grips in the world, where to stand. */
export function workAt(thing: string, g: readonly Grip[], at: Spot, size: number, stand: number, cap: number, more: Partial<Work> = {}): Work {
  _q.set(at.q.x, at.q.y, at.q.z, at.q.w); const turn = (a: V3): V3 => { _w.set(a.x, a.y, a.z).applyQuaternion(_q); return V(_w.x, _w.y, _w.z); };
  return { thing, at: at.p, q: at.q, grips: g.map((x) => { const v = turn(x.p); return { p: V(at.p.x + v.x * size, at.p.y + v.y * size, at.p.z + v.z * size), along: turn(x.along), out: turn(x.out), r: x.r * size, as: x.as }; }), mark: null, count: 0, tool: null, stand, cap, appears: 'now', ...more };
}
/** The thing of the island's own list that lies nearest the task's place: its number, or -1. The list is asked, never searched for more. */
export function lyingAt(host: Host, s: Snap, kinds: string, reach = 0.8, upto = 400): number { let best = -1, d = reach; for (let i = 0; i < upto; i++) { const it = host.item(i); if (!it) continue; if (it.by || !kinds.includes(it.kind)) continue; const e = Math.hypot(it.x - s.tx, it.z - s.tz); if (e < d) { d = e; best = i; } } return best; }

/** Which way the drawn body faces. */
export const headOf = (p: JobProps) => { const q = p.root.quaternion; return 2 * Math.atan2(q.y, q.w); };

/** STRIKE: a tool brought down on a mark, both hands or one (3.1 "Strokes"). The tool leads: at the contact its edge is on the
 *  mark exactly; the hands are on its handle all the way. */
export interface Blow { tool: string; mark: V3; period: number; hands: 1 | 2; t0?: number; end?: number;
  tilt?: number; over?: number;        // the handle's rise at the mark and at the top (rad; 0 level, 1.57 straight up)
  up?: V3; bits?: number; dir?: V3; off?: number }   // up: where the lower hand is at the top, in the body's frame; bits: the colour of what flies
export function strike(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: Blow): Stroke {
  const t0 = w.t0 ?? 2, t1 = s.ends === 'world' ? Infinity : s.t + Math.max(-9, (s.leftSeen - (w.end ?? 2.6)) * s.rate), o = strokes(s.t, t0, t1, w.period, s.spell), sc = p.body.scale, v = local(p, w.mark, _w), far = Math.hypot(v.x, v.z) || 1e-3, ax = v.x / far, az = v.z / far, my = v.y;
  const out = jerk(s.t, 0.4, Math.min(1.6, t0)), E = TOOL_EDGE[w.tool] ?? V(0, 0.2, 0.05), tilt = w.tilt ?? 0, over = w.over ?? 1.9, k = o.lift, a = tilt + (over - tilt) * k, off = (w.off ?? 0.05) * o.off * k;
  // (in the upright plane through the body and the mark: the handle's way up, and the edge's, square to it)
  const cs = Math.cos(tilt), sn = Math.sin(tilt), g0f = far - E.y * cs - E.z * sn, g0y = my - E.y * sn + E.z * cs, U = w.up ?? V(0.06, 0.78, 0.12), e = 1 - (1 - k) * (1 - k), gf = g0f + (U.z - g0f) * e, gy = g0y + (U.y - g0y) * k, gx = U.x * k + off;
  // (y of the tool along the handle; z where its edge looks: with the handle level, down)
  const yv = _v.set(ax * Math.cos(a), Math.sin(a), az * Math.cos(a)), zv = _w.set(ax * Math.sin(a), -Math.cos(a), az * Math.sin(a)); _x.crossVectors(yv, zv); _q.setFromRotationMatrix(_m.makeBasis(_x, yv, zv));
  const at = spot('root', V((ax * gf + az * gx) / sc, gy / sc, (az * gf - ax * gx) / sc), { x: _q.x, y: _q.y, z: _q.z, w: _q.w }), th = p.it('tool', w.tool), away = s.ends === 'world' ? 0 : jerk(1 - clamp(s.leftSeen / Math.max(0.4, Math.min(1.2, (w.end ?? 2.6) - 0.7)))); th.by = 'hand';
  const packed = spot('at_stow'); if (out < 1) th.goes(packed, at, span(s.t, 0.4, Math.min(1.6, t0)), 0.1); else if (away > 0) th.goes(at, packed, away, 0.1); else th.at(at.on, at.p, at.q);
  const g = th.grips; if (away < 0.6) { h.to(R, onThing('tool', g[0]), span(s.t, 0.1, 0.9)); if (w.hands === 2 && g[1]) h.to(L, onThing('tool', g[1]), span(s.t, 0.7, Math.min(1.6, t0))); }
  const j = jolt(o.since), wind = o.phase === 'wait' ? 0 : k, give = o.phase === 'stuck' || o.since < 0.25 ? 1 - clamp(o.since / 0.25) : 0;
  c[CH.chestPitch] += -0.16 * wind + 0.12 * (1 - wind) + 0.1 * give + 0.05 * jolt(o.since, 0.05); c[CH.bodyPitch] += 0.05 * give - 0.04 * wind; c[CH.headPitch] += 0.06 * jolt(o.since, 0.08); c[CH.bodyY] -= 0.02 + 0.025 * give; void j;
  if (o.hit > 0 && o.since < s.dt * s.rate + 1e-6 && w.bits !== undefined) p.bits.fly(4, w.mark, w.dir ?? V(-ax * 0.8, 1.1, -az * 0.8), V(0.03, 0.006, 0.018), w.bits, w.mark.y - my, s.spell * 100 + o.hit);
  p.look(w.mark, 0.9, 0.7); return o;
}
const _x = new THREE.Vector3(), _m = new THREE.Matrix4();

/** PUSH: a tool pushed along the top of something and drawn back, the other hand holding it down (the plane). a, b: the two ends
 *  of the stroke on the top, in the world; hold: where the other hand lies. */
export interface Shove { tool: string; a: V3; b: V3; hold: V3 | null; period: number; t0: number; t1: number; side?: Side; bits?: number }
export function shove(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: Shove) {
  const side = w.side ?? R, o = strokes(s.t, w.t0, w.t1, w.period, s.spell, [5, 9], 1.1), on = s.t >= w.t0 - 0.5 && s.t < w.t1 + 0.5, u = o.phase === 'wait' ? 0 : pushOf(s, w), at = mix(w.a, w.b, u), q = along(V(), V(0, 1, 0)); _t.set(w.b.x - w.a.x, 0, w.b.z - w.a.z).normalize(); const yaw = Math.atan2(_t.x, _t.z); q.y = Math.sin(yaw / 2); q.w = Math.cos(yaw / 2); q.x = q.z = 0;
  const th = p.it('tool', w.tool), inn = span(s.t, w.t0 - 1.1, w.t0 - 0.1), out = span(s.t, w.t1 + 0.2, w.t1 + 1); th.by = 'hand'; if (s.t < w.t0 - 1.1 || out >= 1) return { u, on: false, o };
  const sp = spot('', at, q); if (inn < 1) th.goes(spot('at_stow'), sp, inn, 0.12); else if (out > 0) th.goes(sp, spot('at_stow'), out, 0.12); else th.at('', at, q);
  h.to(side, onThing('tool', th.grips[0]), span(s.t, w.t0 - 1.3, w.t0 - 0.7)); if (w.hold && out <= 0) h.to((1 - side) as Side, inWorld('hold', w.hold, 'flat', true, V(0, -1, 0), V(Math.cos(headOf(p)) * (side ? -1 : 1), 0, -Math.sin(headOf(p)) * (side ? -1 : 1))), span(s.t, w.t0 - 1.3, w.t0 - 0.5));
  // (the whole body goes with the push: hips first, then the back)
  const v = local(p, at, _w), m = local(p, mix(w.a, w.b, 0.5), _v), lean = m.z > 0 ? (v.x - m.x) : 0; c[CH.bodyX] += lean * 0.35; c[CH.chestPitch] += 0.1; c[CH.bodyPitch] += 0.05; c[CH.chestYaw] += clamp(lean * 1.1, -0.3, 0.3);
  if (on) p.look(at, 0.85, 0.7); if (w.bits !== undefined && u > 0.55 && u < 0.6 + s.dt * 2 && o.phase !== 'rest') p.bits.fly(1, at, V(0, 0.9, 0), V(0.05, 0.004, 0.02), w.bits, at.y - 0.45, s.spell * 100 + Math.floor(s.t / w.period));
  return { u, on, o };
}
/** How far along a push is: slow into the wood, through, back quicker and lifted off nothing. */
function pushOf(s: Snap, w: Shove) { const x = (s.t - w.t0) / w.period, n = Math.floor(x), f = x - n; if (s.t >= w.t1) return 0; const len = 0.8 + 0.2 * hk(s.spell, 200 + n), rest = n % 7 === 6; return rest ? 0 : len * (f < 0.55 ? smooth(f, 0.04, 0.55) : 1 - smooth(f, 0.62, 0.98)); }

/** PRESS: both palms on something, working it: they move over it one after the other in small arcs (daub, knead, stamp earth, rub). */
export function press(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: { at: V3; out: V3; wide: number; tall: number; period: number; t0: number; t1: number; claim?: boolean }) {
  const u = s.t / w.period, side = V(Math.cos(headOf(p)), 0, -Math.sin(headOf(p)));
  if (s.t > w.t0 - 0.8 && s.t < w.t1) for (const i of [L, R] as const) {
    const a = (u + i * 0.5) * Math.PI * 2, cx = (i ? -1 : 1) * w.wide * 0.35 + Math.cos(a) * w.wide * 0.16 + noise(u * 0.13, 40 + i) * w.wide * 0.2, cy = Math.sin(a) * w.tall * 0.3 + noise(u * 0.11, 50 + i) * w.tall * 0.3, flat = Math.abs(w.out.y) > 0.7, f = headOf(p);
    const q = V(w.at.x + side.x * cx + (flat ? Math.sin(f) * cy : 0), w.at.y + (flat ? 0 : cy), w.at.z + side.z * cx + (flat ? Math.cos(f) * cy : 0));
    h.to(i, inWorld('press', q, 'flat', w.claim ?? true, V(-w.out.x, -w.out.y, -w.out.z), V(side.x * (i ? 1 : -1), 0, side.z * (i ? 1 : -1))), span(s.t, w.t0 - 0.8, w.t0));
  }
  const k = plateau(s.t, w.t0, w.t0 + 0.3, w.t1 - 0.2, w.t1); c[CH.bodyPitch] += 0.08 * k + 0.05 * k * Math.sin(u * Math.PI * 4); c[CH.chestPitch] += 0.08 * k; c[CH.chestRoll] += 0.06 * k * Math.sin(u * Math.PI * 2); p.look(w.at, 0.85, 0.7);
}

/** POUR: both hands together down to a place, a scoop, and away to another (dig, sow, scoop, spread). Returns how full: 0..1. */
export function scoop(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: { from: V3; to: V3; period: number; t0: number; t1: number; bits?: number; side?: Side }) {
  const x = (s.t - w.t0) / w.period, n = Math.floor(x), f = x - n, live = s.t >= w.t0 && s.t < w.t1, e = live ? jerk(f, 0.3, 0.6) - jerk(f, 0.72, 1) : 0, at = mix(w.from, w.to, e), full = live ? (f > 0.25 && f < 0.6 ? 1 : 0) : 0; at.y += 0.18 * Math.sin(Math.PI * clamp(e)) - (live ? 0.05 * plateau(f, 0, 0.12, 0.2, 0.32) : 0);
  const cs = Math.cos(headOf(p)), sn = Math.sin(headOf(p)); if (s.t > w.t0 - 0.6 && s.t < w.t1) for (const i of w.side === undefined ? [L, R] as const : [w.side]) { const o = w.side === undefined ? (i ? -0.045 : 0.045) : 0; h.to(i, inWorld('scoop', V(at.x + cs * o, at.y, at.z - sn * o), 'round', live && f < 0.25, V(0, e > 0.5 ? -0.5 : 1, 0), V(cs * (i ? -1 : 1), 0, -sn * (i ? -1 : 1))), span(s.t, w.t0 - 0.6, w.t0)); }
  if (live && w.bits !== undefined && f >= 0.6 && f < 0.6 + s.dt * s.rate / w.period) p.bits.fly(6, w.to, V((w.to.x - w.from.x) * 1.4, 0.6, (w.to.z - w.from.z) * 1.4), V(0.025, 0.02, 0.025), w.bits, w.from.y, s.spell * 50 + n);
  p.look(e > 0.5 ? w.to : w.from, 0.8, 0.6); c[CH.chestPitch] += 0.05 * (1 - e); return full;
}

/** JUDGE: looks along a thing from one end to the other, u 0..1; the head goes to one side, then the other. */
export function judge(c: Chan, p: JobProps, a: V3, b: V3, u: number) { const w = smooth(u, 0.1, 0.45) - smooth(u, 0.6, 0.95) * 0.6, k = plateau(u, 0, 0.12, 0.88, 1); p.look(mix(a, b, w), 0.95 * k); c[CH.headRoll] += (smooth(u, 0.05, 0.2) - 2 * smooth(u, 0.45, 0.6) + smooth(u, 0.88, 1)) * 0.3; }

/* ---------- two bodies (3.5) ---------- */
/** Holds the thing out to another. The island changes the owner at the job's end and does not wait for anyone. */
export function offer(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: { to: Id; kind: string; at?: V3 }) {
  const cr = d.carry(w.kind, s), who = people.get(w.to), sc = p.body.scale, f = d.id === 'rakko' ? { y: 0.46, z: 0.34 } : { y: 0.62, z: 0.36 }, k = span(s.t, 0.15, Math.min(1.1, s.dur * 0.42)), head = headOf(p);
  // (across the way between the two: each has its own side of it)
  const out = spot('root', V((w.at?.x ?? 0) / sc, (w.at?.y ?? f.y) / sc, (w.at?.z ?? f.z) / sc)), th = p.it('held', cr.shape).scaled(cr.size); th.by = 'hand'; th.goes(cr.spot, out, k, 0.03);
  const g = cr.grips.length ? cr.grips : th.grips; if (cr.hands === 2) h.both('held', g); else h.to(cr.side, onThing('held', g[0])); burden(d, s, c, w.kind, 1 - 0.3 * k);
  const mid = th.point(V(), _w), q = th.f.q.clone(); if (th.f.on) q.premultiply(p.root.quaternion); passOn(w.to, { from: s.id, kind: w.kind, shape: cr.shape, size: cr.size, p: V(mid.x, mid.y, mid.z), q: { x: q.x, y: q.y, z: q.z, w: q.w }, left: s.leftSeen, ready: k });
  if (who) p.look(s.t < s.dur * 0.35 ? V(mid.x, mid.y, mid.z) : who, 0.95); void head; return k;
}
/** For the one it is meant for, called in task or load whatever it does: puts its hands under the thing while it is held out, if it
 *  stands, is awake, has empty hands and can reach it. True while it does. */
export function receive(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, grips?: readonly Grip[]): boolean {
  const o = passed(s.id); if (!o || s.holding || s.speed > 0.05 || s.act === 'sleep' || s.wet) return false; const v = local(p, o.p, _w), far = Math.hypot(v.x, v.z), side = Math.atan2(v.x, v.z); if (far > REACH_OUT[s.id] || Math.abs(side) > 2.3) { if (far < 6) p.look(o.p, 0.9); return false; }
  // (the island turns nobody to the one who gives: its feet stay, hips, chest and head come round)
  const tw = Math.abs(side) < 0.2 ? 0 : clamp((2.3 - o.left) / 0.9), bw = clamp(side * 0.5, -0.62, 0.62); c[CH.bodyYaw] += bw * smooth(tw, 0, 1); c[CH.chestYaw] += clamp(side - bw, -0.6, 0.6) * smooth(tw, 0, 1);
  p.look(s.id === 'dot' ? V(o.p.x, o.p.y + 0.14, o.p.z) : o.p, 0.92, s.id === 'dot' ? 0.7 : 1); if (o.left > 1.6) return false; const cr = d.carry(o.kind, s), g = grips ?? (cr.grips.length ? cr.grips : p.grips(o.shape)), u = clamp((1.6 - o.left) / 1.1); if (!g.length) return false;
  // (no further than its arms go without its head coming into the other's face: the last bit the thing comes to it)
  const near = Math.min(1, ARMS[s.id] / Math.max(0.01, far)), rx = p.body.root.position.x, rz = p.body.root.position.z, at = V(rx + (o.p.x - rx) * near, o.p.y, rz + (o.p.z - rz) * near);
  const [a, b] = swap(p, spot('', at, o.q), g); const W = (x: Grip, i: number): Target => { _w.set(x.p.x, x.p.y, x.p.z).multiplyScalar(o.size).applyQuaternion(_q.set(o.q.x, o.q.y, o.q.z, o.q.w)); const q = V(_w.x + at.x, _w.y + at.y, _w.z + at.z); _w.set(x.along.x, x.along.y, x.along.z).applyQuaternion(_q); const al = V(_w.x, _w.y, _w.z); _w.set(x.out.x, x.out.y, x.out.z).applyQuaternion(_q); void i; return inWorld('taking', q, 'flat', true, V(_w.x, _w.y, _w.z), al); };
  h.to(L, W(a, 0), u, 0.03); if (cr.hands === 2) h.to(R, W(b, 1), u, 0.03); c[CH.bodyPitch] += 0.08 * u; return true;
}
/** Just after a thing has gone from one to the other: whoever got it looks at it, then up at the one it came from, with a small nod; whoever
 *  gave it sees it taken, then sees their face. Says where to look (null: nowhere in particular) and how far down the nod is, 0..1. */
export function thanks(id: Id, thing: V3 | null): { at: V3 | null; thing: boolean; nod: number; glad: number } | null {
  const a = lately(id); if (!a || a.t > 3) return null; const who = people.get(a.who) ?? null, t = a.t, up = a.got ? 1.0 : 0.75;
  return { thing: t < up, at: t < up ? thing ?? who : t < up + 1.5 ? who : null, nod: a.got ? plateau(t, 1.35, 1.6, 1.66, 2.05) : 0.55 * plateau(t, 1.9, 2.1, 2.15, 2.45), glad: a.got ? plateau(t, 0.35, 0.6, 2.4, 3) : 0 };
}
const ARMS: Record<Id, number> = { dot: 0.43, lantern: 0.6, rakko: 0.26, kame: 1 };
const REACH_OUT: Record<Id, number> = { dot: 0.75, lantern: 0.8, rakko: 0.6, kame: 1 };

/* ---------- work above its head: the fork and the rope (3.4) ---------- */
const V = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
const mix = (a: V3, b: V3, u: number, o: V3 = V()): V3 => { o.x = a.x + (b.x - a.x) * u; o.y = a.y + (b.y - a.y) * u; o.z = a.z + (b.z - a.z) * u; return o; };
const up2 = new THREE.Vector3(0, 1, 0), _t = new THREE.Vector3(), _qq = new THREE.Quaternion();
/** The turn that lays y along the way from a to b. */
export function along(a: V3, b: V3): Quat { _t.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); _qq.setFromUnitVectors(up2, _t); return { x: _qq.x, y: _qq.y, z: _qq.z, w: _qq.w }; }
export interface Raise { shape: string; size: number; place: Spot; half: number; tail: boolean; pushes?: number }
/** On a rod standing up before the body: thumb up, the palm looking ahead and in. fx, fz: ahead, in the world; q: the rod's turn. */
const rodGrip = (y: number, side: Side, fx: number, fz: number, q: Quat): Grip => { const i = side === L ? -0.7 : 0.7; _w.set(fx * 0.7 + fz * i, 0, fz * 0.7 - fx * i).applyQuaternion(_q.set(q.x, q.y, q.z, q.w).invert()); return { p: V(0, y, 0), along: V(0, 1, 0), out: V(_w.x, _w.y, _w.z), r: 0.018, as: 'bar' }; };
/** A piece up to about 2 m: from the shoulder onto the shut fork, the fork's foot on the ground; pushed open hand over hand;
 *  the whole leaned in with three pushes; the fork let down and stowed; the rope's end pulled twice; a look along it. */
export function forkRaise(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: Raise, ground: number) {
  const u = s.t / s.dur, root = p.root, cr = d.carry('piece', s), T = w.place.p;
  const v = local(p, T, _v), D = Math.hypot(v.x, v.z), fx = v.x / D, fz = v.z / D, near = 0.25;
  const foot = root.localToWorld(_w.set(fx * near, 0, fz * near)), F = V(foot.x, ground, foot.z);
  // the cradle's way: up over the foot, then in over the place, in three pushes
  const topY = T.y - w.half - 0.0, over = topY + 0.05;
  const out = jerk(u, 0.08, 0.19), take = jerk(u, 0.19, 0.31), P = span(u, 0.33, 0.55), pushT = span(u, 0.56, 0.72), n = 3;
  let open = 0; for (let k = 0; k < 4; k++) open += 0.25 * smooth(P * 4 - k, 0.1, 0.8);
  let inn = 0, shove = 0; const part = [0.5, 0.3, 0.2]; for (let k = 0; k < n; k++) { const x = pushT * n - k; inn += part[k] * smooth(x, 0.35, 0.7); shove += plateau(x, 0.05, 0.35, 0.75, 1) * (x > 0 && x < 1 ? 1 : 0); }
  const settle = smooth(u, 0.70, 0.73), home = u >= 0.73, down = jerk(u, 0.745, 0.83), away = jerk(u, 0.83, 0.9);
  const hx = (T.x - F.x) * inn, hz = (T.z - F.z) * inn, headY = FORK0 + (over - F.y - FORK0) * open - 0.05 * settle;
  const reachH = Math.hypot(hx, hz), len = Math.hypot(headY, reachH), tip = V(F.x + hx, F.y + headY, F.z + hz), shut = len + (FORK0 - len) * down;
  const rodQ = along(F, tip), rod = p.it('fork', 'fork');
  // where the fork is: out of the pack, on its foot, back into the pack
  if (u < 0.08) rod.at('at_stow'); else if (away > 0) rod.goes(spot('', F, rodQ), spot('at_stow'), away, 0.06); else rod.goes(spot('at_stow'), spot('', F, rodQ), out, 0.08);
  forkLength(rod.mesh, shut);
  // the piece: on the shoulder, over onto the cradle, up with it, home
  const q = w.place.q, on = spot('', V(tip.x, tip.y + w.half, tip.z), q), th = p.it('held', w.shape).scaled(w.size);
  if (home) th.at('', T, q); else if (take < 1) th.goes(cr.spot, on, take, 0.05); else th.at('', on.p, on.q);
  // hands. While it is still on the shoulder: left on the piece, right for the fork
  const g = cr.grips.length ? cr.grips : th.grips;
  const hx1 = Math.sin(headOf(p)), hz1 = Math.cos(headOf(p)), lowG = rodGrip(lerp(0.12, 0.42, out * (1 - away)), R, hx1, hz1, rodQ), k4 = P * 4, stroke = k4 - Math.floor(k4), rise = P > 0 && P < 1 ? smooth(stroke, 0.1, 0.8) - jerk(stroke, 0.82, 1) : 0;
  const hi = rodGrip(clamp(Math.min(shut - 0.06, 0.56 + 0.16 * rise), 0.3, 0.8), L, hx1, hz1, rodQ);
  if (u < 0.325) h.to(L, onThing('held', g[0])); else if (u < 0.845) h.to(L, onThing('fork', hi, ':up'), span(u, 0.325, 0.38));
  // (over the shoulder the hand lies on the pole as the arm brings it)
  if (u > 0.02 && u < 0.905) { const t = onThing('fork', lowG, ':low'); if (away > 0.35 || out < 0.65) t.out = null; if (away > 0.35) t.key += 'er'; h.to(R, t, away > 0.35 ? 0.5 + 0.5 * span(away, 0.35, 0.8) : span(u, 0.02, 0.08)); }
  // the body: to the pack, under the piece, up with the rod, into each push
  const low = plateau(u, 0.12, 0.24, 0.3, 0.42);
  c[CH.bodyY] -= 0.09 * low; c[CH.chestPitch] += 0.22 * low; c[CH.bodyZ] -= 0.03 * low;
  burden(d, s, c, 'piece', 1 - take);
  c[CH.bodyY] -= 0.03 * (P > 0 && P < 1 ? 1 - smooth(stroke, 0.1, 0.8) : 0); c[CH.chestPitch] -= 0.05 * plateau(u, 0.36, 0.42, 0.55, 0.6);
  c[CH.bodyPitch] += 0.2 * shove + 0.07 * plateau(u, 0.55, 0.6, 0.71, 0.76); c[CH.bodyZ] += 0.07 * shove; c[CH.chestPitch] += 0.1 * shove;
  // the tail of its rope hangs down where a hand can have it: two pulls
  const tie = span(u, 0.86, 0.955), pull = tie > 0 && tie < 1 ? Math.max(0, Math.sin(clamp(tie * 1.25 - 0.25) * Math.PI * 2 * 1)) : 0, two = tie <= 0.25 ? 0 : tie >= 1 ? 0 : Math.abs(Math.sin((tie - 0.25) / 0.75 * Math.PI * 2));
  if (w.tail) {
    const base = root.localToWorld(_t.set(fx * 0.3 + fz * 0.05, 0, fz * 0.3 - fx * 0.05)), mid = th.point(V(), _w), knot = V(mid.x, mid.y - w.half, mid.z);
    if (home) { knot.x = T.x; knot.y = T.y - w.half; knot.z = T.z; }
    const e = jerk(u, 0.86, 0.9) * (1 - jerk(u, 0.955, 1)), hang = V(knot.x, Math.max(ground + 0.02, knot.y - 0.78), knot.z), hand = V(base.x, ground + 0.76 - 0.13 * two, base.z), end = mix(hang, hand, e);
    p.ropes[0].start(knot).to(end, 0.02 + 0.1 * e * (1 - two)); if (e > 0.02) p.ropes[0].to(V(end.x, Math.max(ground + 0.02, end.y - 0.16 - 0.12 * two), end.z + 0.02), 0);
    if (u > 0.845 && u < 0.965) { h.to(L, { key: 'tail', on: '', p: end, along: V(0, 1, 0), out: null, shape: 'round', r: 0.012, claim: true }, span(u, 0.845, 0.905)); }
    c[CH.bodyY] -= 0.045 * two; c[CH.chestPitch] += 0.07 * two;
  }
  void pull;
  // the look: the place, the cradle, up with the piece, and at the end along it from one end to the other
  const end = smooth(u, 0.93, 0.97), eye = V(tip.x, tip.y + 0.05, tip.z), along2 = (span(u, 0.93, 1) - 0.5) * 1.3; _t.set(0, along2, 0).applyQuaternion(_qq.set(q.x, q.y, q.z, q.w));
  const goal = u < 0.09 ? T : mix(eye, T, home ? 1 : 0); p.look(V(goal.x + _t.x * end, goal.y + _t.y * end, goal.z + _t.z * end), 1);
  return { home, u, tip };
}
const FORK0 = 0.55;

/** Hand over hand on a rope: uneven pulls, one slip caught. q: how much is in (0..1); which hand pulls; how far this pull has come. */
export function hauls(t: number, t0: number, t1: number, n: number, seed: number) {
  const len: number[] = [], amt: number[] = []; let sl = 0, sa = 0; const bad = 1 + Math.floor(hk(seed, 77) * Math.max(1, n - 2));
  for (let k = 0; k < n; k++) { len.push(0.8 + 0.45 * hk(seed, 60 + k) + (k === bad ? 0.55 : 0)); amt.push(0.8 + 0.5 * hk(seed, 70 + k)); sl += len[k]; sa += amt[k]; }
  let x = span(t, t0, t1) * sl, q = 0;
  for (let k = 0; k < n; k++) {
    if (x < len[k] || k === n - 1) {
      const u = clamp(x / len[k]), slip = k === bad ? plateau(u, 0.58, 0.72, 0.76, 0.94) : 0, e = k === bad ? smooth(u, 0.18, 0.55) : smooth(u, 0.22, 0.8);
      return { q: clamp((q + amt[k] * (e - 0.32 * slip)) / sa), k, u, e, slip, hand: (k % 2) as Side, heave: plateau(u, 0.12, 0.35, 0.7, 0.95) * (0.8 + 0.4 * hk(seed, 90 + k)), step: amt[k] / sa };
    }
    x -= len[k]; q += amt[k];
  }
  return { q: 1, k: n, u: 1, e: 1, slip: 0, hand: L, heave: 0, step: 0 };
}
export interface Hoist { shape: string; size: number; a: V3; b: V3; lie: { a: V3; b: V3 }; over: V3 }
/** A long piece by the rope the job really uses (3.4): the rope from its upper end over the frame and back down to the hands.
 *  a: its lower end in place, b: its upper end in place; lie: the same two as it lies on the ground; over: where the rope runs. */
export function ropeRaise(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: Hoist, ground: number) {
  const dur = s.dur, t = s.t, t0 = Math.max(1.2, dur * 0.6 - 0) , t1 = dur - 3, pullN = 5, o = hauls(t, t0, t1, pullN, s.spell + 5), root = p.root;
  const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y, w.b.z - w.a.z), q = t >= t1 ? 1 : o.q, two = t > t1 ? Math.abs(Math.sin(clamp((t - t1 - 0.3) / 1.5) * Math.PI * 2)) : 0;
  // the upper end goes toward where the rope runs, bowing outside the frame; the lower end drags until it hangs
  const over = w.over, mid = V(w.lie.b.x + (over.x - w.lie.b.x) * 0.12, over.y * 0.62 + ground * 0.38, w.lie.b.z + (over.z - w.lie.b.z) * 0.12), m1 = mix(w.lie.b, mid, q), m2 = mix(mid, w.b, q), B = mix(m1, m2, q);
  const ox = w.lie.a.x - over.x, oz = w.lie.a.z - over.z, ol = Math.hypot(ox, oz) || 1, hy = B.y - ground, run = Math.sqrt(Math.max(0.01, len * len - hy * hy));
  const drag = V(B.x + ox / ol * run, ground + 0.035, B.z + oz / ol * run), A = mix(drag, w.a, smooth(q, 0.5, 1)); if (hy > len) { A.y = B.y - len; }
  { const l = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z); A.x = B.x + (A.x - B.x) * len / l; A.y = B.y + (A.y - B.y) * len / l; A.z = B.z + (A.z - B.z) * len / l; }
  const C = mix(A, B, 0.5), swing = (1 - q) * q * 0.5 * Math.sin(t * 2.3) * 0.06; p.it('hoist', w.shape).lies(V(C.x, C.y, C.z + swing), along(A, B), w.size);
  // before the pull: tie the rope to its end and throw it over
  const facing = local(p, over, _v), fx = facing.x / Math.hypot(facing.x, facing.z), fz = facing.z / Math.hypot(facing.x, facing.z), lean = Math.max(o.heave * (t > t0 && t < t1 ? 1 : 0), 0.7 * two);
  const at = (f: number, y: number, x = 0) => { const v = root.localToWorld(_t.set(fx * (f - 0.13 * lean) + fz * x, 0, fz * (f - 0.13 * lean) - fx * x)); return V(v.x, ground + y, v.z); };
  const hi = at(0.24, 0.79, 0.0), lo = at(0.15, 0.5, 0.02);
  const pulling = t >= t0 - 0.6;
  if (pulling) {
    const live = t > t0 && t < t1, act = o.hand, idle = (1 - act) as Side, e = live ? o.e - 0.32 * o.slip : t >= t1 ? 1 : 0;
    // the pulling hand brings the rope down from high to the hip; the other holds at the hip, then goes up for the next
    const A1 = mix(hi, lo, e), hold = mix(lo, at(0.1, 0.48, 0.02), 0), go = live ? smooth(o.u, 0.84, 1) : 0, A2 = mix(hold, hi, go), rise = 0.05 * Math.sin(Math.PI * go);
    if (t >= t1) { A1.y -= 0.0; const y = at(0.24, 0.66 - 0.1 * two), z = at(0.15, 0.5 - 0.09 * two, 0.02); A1.x = y.x; A1.y = y.y; A1.z = y.z; A2.x = z.x; A2.y = z.y; A2.z = z.z; }
    A2.y += 0; const free = V(A2.x - fx * rise, A2.y, A2.z - fz * rise), first = t < t0 ? span(t, t0 - 0.6, t0 - 0.05) : 1;
    // which of the two is up the rope
    const top = A1.y >= A2.y ? A1 : A2, bot = top === A1 ? A2 : A1, offRope = go > 0.02 && go < 0.98;
    const rope = p.ropes[0].start(B).to(over, 0.03 * (1 - q)); if (offRope) rope.to(A1, 0.02 * (1 - lean)); else rope.to(top, 0.05 * (1 - lean)).to(bot);
    const heap = at(0.16, 0.012, 0.12); rope.to(heap, -0.03).to(V(heap.x + 0.09, ground + 0.012, heap.z + 0.05)).to(V(heap.x + 0.02, ground + 0.014 + 0.02 * q, heap.z + 0.12));
    h.to(act, { key: t >= t1 ? 'tight' : 'rope' + o.k, on: '', p: A1, along: V(0, 1, 0), out: null, shape: 'round', r: 0.012, claim: true }, first);
    h.to(idle, { key: t >= t1 ? 'tight' : 'rope' + (o.k + 1), on: '', p: free, along: V(0, 1, 0), out: null, shape: 'round', r: 0.012, claim: !offRope }, first);
    c[CH.bodyPitch] -= 0.34 * lean; c[CH.bodyZ] -= 0.11 * lean; c[CH.bodyY] -= 0.05 * lean + 0.02; c[CH.chestPitch] += 0.12 * lean * (1 - e);
    c[CH.chestYaw] += (act === L ? 1 : -1) * 0.22 * (0.5 - e) * (live ? 1 : 0.4);
    if (o.slip && live) { c[CH.bodyPitch] += 0.22 * o.slip; }
    p.look(mix(B, w.b, 0.3), 0.85);
  }
  return { q, pulling, o, A, B };
}
export { noise };
