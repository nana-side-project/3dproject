// What every asker that moves by itself needs: where the ends of a piece are, walking to a place round what one sees, doing one deed to its
// end. Only through the Door, only from what the View shows. An asker is written as a walk of steps (a generator): each `yield` is one step lived.
import { open, stops, way, type Stop } from './path';
import type { Act, Answer, Door, End, Pose, Q4, SeenPiece, V3, View } from '../isle/types';

/* ---------- where things are ---------- */
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** A turn out of three ways at right angles: where x, y and z go. */
export function turned(x: V3, y: V3, z: V3): Q4 {
  const t = x[0] + y[1] + z[2]; let q: [number, number, number, number];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return q;
}
/** The pose of a rod whose end 0 is at a and end 1 at b, not rolled: what lies flat in it lies flat. Upright, a pole in its fork goes along `side`. */
export function between(a: V3, b: V3, side: V3 = [0, 0, 1]): Pose {
  const u = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), r: V3 = Math.abs(u[1]) > 0.995 ? side : [0, 1, 0], k = r[0] * u[0] + r[1] * u[1] + r[2] * u[2], y = unit([r[0] - u[0] * k, r[1] - u[1] * k, r[2] - u[2] * k]);
  return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q: turned(u, y, [u[1] * y[2] - u[2] * y[1], u[2] * y[0] - u[0] * y[2], u[0] * y[1] - u[1] * y[0]]) };
}
/** The way of a rod from its end 0 to its end 1. */
export const wayOf = ([x, y, z, w]: Q4): V3 => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)];
type Rod = Pick<SeenPiece, 'len' | 'at'>;
/** A point of its middle line, t 0..1 from one end to the other: a crooked one bows to its own +z, most in the middle. */
export function onLine(x: Rod & { bend: number }, t: number): V3 { const a = endOf(x, 0), b = endOf(x, 1), [i, j, k, w] = x.at.pose.q, c = 4 * t * (1 - t) * x.bend * x.len; return [a[0] + (b[0] - a[0]) * t + 2 * (i * k + w * j) * c, a[1] + (b[1] - a[1]) * t + 2 * (j * k - w * i) * c, a[2] + (b[2] - a[2]) * t + (1 - 2 * (i * i + j * j)) * c]; }
export function endOf(x: Rod, end: 0 | 1, pose: Pose = x.at.pose): V3 { const u = wayOf(pose.q), t = (end ? 1 : -1) * x.len / 2; return [pose.p[0] + u[0] * t, pose.p[1] + u[1] * t, pose.p[2] + u[2] * t]; }
export const gapXZ = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const headTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
/** The point of a piece nearest to a, seen from above. */
export function nearOf(x: Rod, a: V3): V3 {
  const c = x.at.pose.p, u = wayOf(x.at.pose.q), h = u[0] ** 2 + u[2] ** 2, t = h < 1e-6 ? 0 : Math.max(-x.len / 2, Math.min(x.len / 2, ((a[0] - c[0]) * u[0] + (a[2] - c[2]) * u[2]) / h));
  return [c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t];
}
/** '' or why not. */
export const why = (r: Answer) => ('why' in r ? r.why : '');
export const isFork = (x: SeenPiece) => x.ends[0] === 'fork' || x.ends[1] === 'fork';
export const forkEnd = (x: SeenPiece): 0 | 1 => (x.ends[1] === ('fork' as End) ? 1 : 0);
export const pieceOf = (v: View, id: string) => v.pieces.find((p) => p.id === id);

/* ---------- steps ---------- */
export type Steps<T> = Generator<void, T, void>;
/** Stands still for `s` seconds, hands idle. */
export function* wait(door: Door, s: number): Steps<void> { for (let t = 0; t < s * 20; t++) { door.drive({ go: door.view().me.head, pace: 0, keep: false }); yield; } }
/** Asks, and if it is let, stands and works until it is done. What is answered is the asking's own answer. */
export function* deed(door: Door, a: Act, most = 600): Steps<Answer> {
  const r = door.ask(a); if (!r.ok) return r;
  for (let t = 0; t < most * 20; t++) { door.drive({ go: door.view().me.head, pace: 0, keep: true }); yield; if (!door.view().me.doing) break; }
  return r;
}
/** Walks until `near` (m, in plan) of the place `to()` gives, round what it sees, and round what it has walked into. false: it did not get there. */
export function* walk(door: Door, to: V3 | (() => V3 | null), near: number, o: { pace?: number; most?: number; but?: string } = {}): Steps<boolean> {
  const met: Stop[] = []; let held = 0, last: V3 | null = null, path: V3[] | null = null, asked = -99, tries = 0, best = Infinity, since = 0;
  for (let t = 0; t < (o.most ?? 600) * 20; t++) {
    const v = door.view(), me = v.me, goal = typeof to === 'function' ? to() : to; if (!goal) return false;
    const d = gapXZ(me.p, goal); if (d <= near) return true; if (d < best - 0.1) { best = d; since = t; } else if (t - since > (20 + 25 / me.spec.walk) * 20) return false;
    held = last && gapXZ(me.p, last) < me.spec.walk / 20 * 0.2 ? held + 1 : 0; last = me.p; const dir = path?.[0] ?? goal;
    if (held > 10) { const h = headTo(me.p, dir); met.push([me.p[0] + Math.sin(h) * (me.spec.r + 0.14), me.p[2] + Math.cos(h) * (me.spec.r + 0.14), 0.12]); held = 0; path = null; asked = -99; if (++tries > 40) return false; }
    if (t - asked >= 60 || (path && !path.length)) {   // (every three seconds, or at the end of what was thought of: look again)
      asked = t; const list = [...stops(v, o.but), ...met], flat: V3 = [me.p[0] + (goal[0] - me.p[0]) * Math.max(0, d - near) / d, 0, me.p[2] + (goal[2] - me.p[2]) * Math.max(0, d - near) / d]; path = open(list, me.p, flat, me.spec.r + 0.02) ? [goal] : way(v, list, goal, near) ?? [goal];
    }
    while (path!.length > 1 && gapXZ(me.p, path![0]) < 0.08) path!.shift(); const p = path!.length ? path![0] : goal, e = gapXZ(me.p, p);
    door.drive({ go: headTo(me.p, p), pace: Math.min(o.pace ?? 1, Math.max(0.15, (path!.length > 1 ? e + 0.3 : e) / me.spec.walk)), keep: false }); yield; if (path!.length === 1 && e < 0.03) path = [];
  }
  return false;
}
/** Turns where it stands: a step so small that it hardly moves. */
export function* face(door: Door, at: V3): Steps<void> { const me = door.view().me; if (Math.abs(Math.sin((headTo(me.p, at) - me.head) / 2)) > 0.05) { door.drive({ go: headTo(me.p, at), pace: 0.05, keep: false }); yield; } }
/** Comes near enough to do `a` and does it. Where the answer is another than "too far", it is the answer. */
export function* reachAnd(door: Door, a: Act, at: () => V3 | null, o: { but?: string; most?: number } = {}): Steps<Answer> {
  for (let near = 1.2, k = 0; k < 8; k++) {
    const c = door.feel(a); if (c.ok) return yield* deed(door, a); if (why(c) !== 'out-of-reach') return c;
    const p = at(); if (!p) return { ok: false, why: 'gone' };
    const d = gapXZ(door.view().me.p, p); near = Math.min(near, d - Math.max(0.05, Math.min(0.6, 'by' in c ? c.by ?? 0.1 : 0.1))); if (near < 0.05) return c;
    if (!(yield* walk(door, at, near, { most: o.most ?? 600, but: o.but }))) { const f = door.feel(a); if (f.ok) return yield* deed(door, a); return f; }
  }
  return door.feel(a);
}
