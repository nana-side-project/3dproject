// How a job is played: clocks, strokes, chapters, and the building blocks the four share (DESIGN.md 3).
//
// Everything here is a pure sum of (snapshot, the character's timing, the clock). A block writes channels (goals; the actor's
// springs follow them), says where a thing is, and sends the hands. It keeps nothing, so it can be entered at any moment and
// left at any moment.
import * as THREE from 'three';
import { CH, type Chan, type Grip, type Host, type Id, type Quat, type Side, type Snap, type Timing, type V3, type Work } from './types';
import { hk, noise } from './math';
import { L, R, onThing, type JobHands } from './hands';
import { WEIGHT, forkLength, spot, type JobProps, type Spot } from './props';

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
export interface Carry { spot: Spot; grips: readonly Grip[]; hands: 1 | 2; side: Side; shape: string; size: number }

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
  if (!kind || p.frame('held')) return; const k = d.carry(kind, s), th = p.it('held', k.shape).scaled(k.size); th.at(k.spot.on, k.spot.p, k.spot.q); th.by = 'hand';
  burden(d, s, c, kind);
  const g = k.grips.length ? k.grips : th.grips; if (!g.length) return; if (k.hands === 2) { if (!h.busy(L)) h.to(L, onThing('held', g[0])); if (!h.busy(R)) h.to(R, onThing('held', g[1] ?? g[0])); } else if (!h.busy(k.side)) h.to(k.side, onThing('held', g[0]));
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
  if (cr.hands === 2) { const [a, b] = swap(p, w.lie, g); h.to(L, onThing(key, a), k.reach, 0.04); h.to(R, onThing(key, b), k.reach, 0.04); } else if (g.length) h.to(cr.side, onThing(key, g[0]), k.reach, 0.04);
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
  if (k.open < 1 && g.length) { if (cr.hands === 2) { const [a, b] = swap(p, to, g); h.to(L, onThing('held', a)); h.to(R, onThing('held', b)); } else h.to(cr.side, onThing('held', g[0])); }
  return k;
}
/** The Work of a thing that lies or will lie at `at` (character.work): its grips in the world, where to stand. */
export function workAt(thing: string, g: readonly Grip[], at: Spot, size: number, stand: number, cap: number, more: Partial<Work> = {}): Work {
  _q.set(at.q.x, at.q.y, at.q.z, at.q.w); const turn = (a: V3): V3 => { _w.set(a.x, a.y, a.z).applyQuaternion(_q); return V(_w.x, _w.y, _w.z); };
  return { thing, at: at.p, q: at.q, grips: g.map((x) => { const v = turn(x.p); return { p: V(at.p.x + v.x * size, at.p.y + v.y * size, at.p.z + v.z * size), along: turn(x.along), out: turn(x.out), r: x.r * size, as: x.as }; }), mark: null, count: 0, tool: null, stand, cap, appears: 'now', ...more };
}
/** The thing of the island's own list that lies nearest the task's place: its number, or -1. The list is asked, never searched for more. */
export function lyingAt(host: Host, s: Snap, kinds: string, reach = 0.8, upto = 400): number { let best = -1, d = reach; for (let i = 0; i < upto; i++) { const it = host.item(i); if (!it) continue; if (it.by || !kinds.includes(it.kind)) continue; const e = Math.hypot(it.x - s.tx, it.z - s.tz); if (e < d) { d = e; best = i; } } return best; }

/* ---------- work above its head: the fork and the rope (3.4) ---------- */
const V = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
const mix = (a: V3, b: V3, u: number, o: V3 = V()): V3 => { o.x = a.x + (b.x - a.x) * u; o.y = a.y + (b.y - a.y) * u; o.z = a.z + (b.z - a.z) * u; return o; };
const up2 = new THREE.Vector3(0, 1, 0), _t = new THREE.Vector3(), _qq = new THREE.Quaternion();
/** The turn that lays y along the way from a to b. */
export function along(a: V3, b: V3): Quat { _t.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); _qq.setFromUnitVectors(up2, _t); return { x: _qq.x, y: _qq.y, z: _qq.z, w: _qq.w }; }
export interface Raise { shape: string; size: number; place: Spot; half: number; tail: boolean; pushes?: number }
const rodGrip = (y: number): Grip => ({ p: V(0, y, 0), along: V(0, 1, 0), out: V(0, 0, 1), r: 0.018, as: 'bar' });
/** A piece up to about 2 m: from the shoulder onto the shut fork, the fork's foot on the ground; pushed open hand over hand;
 *  the whole leaned in with three pushes; the fork let down and stowed; the rope's end pulled twice; a look along it. */
export function forkRaise(d: Doer, s: Snap, c: Chan, h: JobHands, p: JobProps, w: Raise, ground: number) {
  const u = s.t / s.dur, root = p.root, cr = d.carry('piece', s), T = w.place.p;
  const v = local(p, T, _v), D = Math.hypot(v.x, v.z), fx = v.x / D, fz = v.z / D, near = 0.29;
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
  const lowG = rodGrip(0.36), k4 = P * 4, stroke = k4 - Math.floor(k4), rise = P > 0 && P < 1 ? smooth(stroke, 0.1, 0.8) - jerk(stroke, 0.82, 1) : 0;
  const hi = rodGrip(clamp(Math.min(shut - 0.06, 0.52 + 0.22 * rise), 0.3, 0.95));
  if (u < 0.325) h.to(L, onThing('held', g[0])); else if (u < 0.86) h.to(L, onThing('fork', hi, ':up'), span(u, 0.325, 0.38));
  if (u > 0.03 && away < 0.3) h.to(R, onThing('fork', lowG, ':low'), span(u, 0.03, 0.15));
  // the body: to the pack, under the piece, up with the rod, into each push
  const low = plateau(u, 0.12, 0.24, 0.3, 0.42);
  c[CH.bodyY] -= 0.09 * low; c[CH.chestPitch] += 0.22 * low; c[CH.bodyZ] -= 0.03 * low;
  burden(d, s, c, 'piece', 1 - take);
  c[CH.bodyY] -= 0.03 * (P > 0 && P < 1 ? 1 - smooth(stroke, 0.1, 0.8) : 0); c[CH.chestPitch] -= 0.05 * plateau(u, 0.36, 0.42, 0.55, 0.6);
  c[CH.bodyPitch] += 0.2 * shove + 0.07 * plateau(u, 0.55, 0.6, 0.71, 0.76); c[CH.bodyZ] += 0.07 * shove; c[CH.chestPitch] += 0.1 * shove;
  // the tail of its rope hangs down where a hand can have it: two pulls
  const tie = span(u, 0.86, 0.955), pull = tie > 0 && tie < 1 ? Math.max(0, Math.sin(clamp(tie * 1.25 - 0.25) * Math.PI * 2 * 1)) : 0, two = tie <= 0.25 ? 0 : tie >= 1 ? 0 : Math.abs(Math.sin((tie - 0.25) / 0.75 * Math.PI * 2));
  if (w.tail) {
    const base = root.localToWorld(_t.set(fx * 0.3 + fz * 0.05, 0, fz * 0.3 - fx * 0.05)), knot = V(th.shown ? th.node.position.x : tip.x, (th.shown ? th.node.position.y : tip.y) - w.half, th.shown ? th.node.position.z : tip.z);
    if (home) { knot.x = T.x; knot.y = T.y - w.half; knot.z = T.z; }
    const e = jerk(u, 0.86, 0.9) * (1 - jerk(u, 0.955, 1)), hang = V(knot.x, Math.max(ground + 0.02, knot.y - 0.78), knot.z), hand = V(base.x, ground + 0.76 - 0.13 * two, base.z), end = mix(hang, hand, e);
    p.ropes[0].start(knot).to(end, 0.02 + 0.1 * e * (1 - two)); if (e > 0.02) p.ropes[0].to(V(end.x, Math.max(ground + 0.02, end.y - 0.16 - 0.12 * two), end.z + 0.02), 0);
    if (u > 0.84 && u < 0.965) { h.to(L, { key: 'tail', on: '', p: end, along: V(0, 1, 0), out: null, shape: 'round', r: 0.012, claim: true }, span(u, 0.84, 0.895)); }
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
