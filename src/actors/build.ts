// Deeds strung together, as the script and the habit do them: fetch a thing, cut it to a length, stand a post, lay a pole across. Each tells
// what went wrong in a few words, or '' when it was done as meant. Whether it then holds is not asked: one lets go and looks.
import type { Act, Door, Pose, SeenPiece, V3, View } from '../isle/types';
import { between, deed, endOf, face, gapXZ, nearOf, pieceOf, reachAnd, wait, walk, wayOf, why, type Steps } from './hand';

const mm = (v: number) => Math.round(v * 1000) / 1000;
/** Whether it lies free: no hand on it, nothing made with it. */
export const free = (v: View, x: SeenPiece) => (x.at.on === 'ground' || x.at.on === 'work') && !v.joints.some((j) => (j.a === x.id && (j.kind === 'earth' || j.kind === 'fork' || j.kind === 'tie')) || j.b === x.id);
export const light = (x: SeenPiece) => x.heft === 'light' || x.heft === 'heavy';
/** Free pieces that `fits` likes, the nearest first. */
export const nearest = (v: View, fits: (x: SeenPiece) => boolean, not: readonly string[] = []) => v.pieces.filter((x) => !not.includes(x.id) && free(v, x) && light(x) && fits(x)).sort((a, b) => gapXZ(nearOf(a, v.me.p), v.me.p) - gapXZ(nearOf(b, v.me.p), v.me.p) || (a.id < b.id ? -1 : 1));

/** Takes it up. */
export function* take(door: Door, id: string): Steps<string> {
  if (door.view().me.hold === id) return ''; if (door.view().me.hold) yield* deed(door, { do: 'drop' });
  const r = yield* reachAnd(door, { do: 'take', id }, () => { const v = door.view(), x = pieceOf(v, id); return x ? nearOf(x, v.me.p) : null; });
  return r.ok ? (door.view().me.hold === id ? '' : 'it was not taken') : `take: ${why(r)}`;
}
/** Takes it up, goes to within `near` of a place and puts it down. */
export function* bring(door: Door, id: string, to: V3, near = 0.3): Steps<string> {
  const no = yield* take(door, id); if (no) return no; const there = yield* walk(door, to, near, { but: id }); yield* deed(door, { do: 'drop' }); return there ? '' : 'the way there was not found';
}
/** Cuts a piece lying near to `len`, keeping its end `keep`; gives the id of what is kept. An edge must be in reach of where one stands. */
export function* cutTo(door: Door, id: string, len: number, keep: 0 | 1, out: { id: string }): Steps<string> {
  const x = pieceOf(door.view(), id); if (!x) return 'gone'; const at = mm(keep ? x.len / 2 - len : -x.len / 2 + len), kept = endOf(x, keep), d = Math.max(x.d0, x.d1);
  const there = new Set(door.view().pieces.map((p) => p.id)), act: Act = d <= 0.025 ? { do: 'snap', id, x: at } : { do: 'cut', id, x: at };
  const edge = () => { const v = door.view(), e = v.pieces.filter((p) => p.edge).sort((a, b) => gapXZ(a.at.pose.p, v.me.p) - gapXZ(b.at.pose.p, v.me.p))[0]; return e ? e.at.pose.p : null; };
  const spot = (): V3 | null => { const e = edge(), q = pieceOf(door.view(), id); return e && q && act.do === 'cut' ? [(e[0] + endAt(q, at)[0]) / 2, 0, (e[2] + endAt(q, at)[2]) / 2] : q ? endAt(q, at) : null; };
  for (let k = 0; k < 4; k++) {   // (let go of in the middle, a cut stays begun: so one goes on with it)
    const r = yield* reachAnd(door, act, spot); if (!r.ok) return `${act.do}: ${why(r)}`;
    const v = door.view(), got = v.pieces.filter((p) => (p.id === id || !there.has(p.id)) && p.shape === 'rod' && Math.abs(p.len - len) < 0.06 && Math.min(gapXZ(endOf(p, 0), kept), gapXZ(endOf(p, 1), kept)) < 0.15).sort((a, b) => Math.abs(a.len - len) - Math.abs(b.len - len))[0];
    if (got) { out.id = got.id; return ''; }
  }
  return 'the cut was not done';
}
const endAt = (x: SeenPiece, at: number): V3 => { const a = endOf(x, 0), u = wayOf(x.at.pose.q), t = at + x.len / 2; return [a[0] + u[0] * t, a[1] + u[1] * t, a[2] + u[2] * t]; };

export interface PostWay { deep: number; /** which end goes up */ up: 0 | 1; /** the way a pole in its fork will go */ along: V3; hole?: boolean; pack?: boolean }
/** Stands a post at `at` (its height is the ground's): a hole, its foot in, the earth trodden, hands off. `out.top`: where its top came to be. */
export function* post(door: Door, id: string, at: V3, w: PostWay, out: { top: V3 }): Steps<string> {
  let v = door.view(); const s = v.me.spec, g = v.ground(at[0], at[2]).h; let foot: string | undefined, low = g;
  if (w.hole !== false) {
    if (v.me.hold) yield* deed(door, { do: 'drop' });
    const r = yield* reachAnd(door, { do: 'dig', at: [mm(at[0]), mm(g), mm(at[2])], deep: w.deep }, () => at); if (!r.ok) return `dig: ${why(r)}`;
    v = door.view(); const h = [...v.holes].sort((a, b) => gapXZ(a.p, at) - gapXZ(b.p, at))[0]; if (!h || gapXZ(h.p, at) > 0.15) return 'no hole was made'; foot = h.id; low = h.p[1] - h.deep; at = h.p;
  }
  const no = yield* take(door, id); if (no) return no; if (!(yield* walk(door, at, s.r + 0.3, { but: id }))) return 'the way to the hole was not found'; yield* face(door, at);
  const x = pieceOf(door.view(), id)!, a: V3 = [at[0], low, at[2]], b: V3 = [at[0], low + x.len, at[2]], pose: Pose = w.up ? between(a, b, w.along) : between(b, a, w.along);
  const r = yield* reachAnd(door, { do: 'set', pose, ...(foot ? { foot } : {}) }, () => at, { but: id }); if (!r.ok) return `set: ${why(r)}`;
  if (foot && w.pack !== false) { const p = yield* reachAnd(door, { do: 'pack', hole: foot }, () => at, { but: id }); if (!p.ok) return `pack: ${why(p)}`; }
  out.top = endOf(pieceOf(door.view(), id)!, w.up); yield* deed(door, { do: 'let' }); return '';
}
/** Whether a post still stands as it was set, seen with the eye: its top where it was. */
export const stands = (v: View, id: string, up: 0 | 1, top: V3, off = 0.12) => { const x = pieceOf(v, id); if (!x || x.at.on === 'ground') return false; const t = endOf(x, up); return Math.hypot(t[0] - top[0], t[1] - top[1], t[2] - top[2]) < off; };
const onIt = (v: View, a: string, b: string) => v.joints.some((j) => ((j.a === a && j.b === b) || (j.a === b && j.b === a)) && (j.kind === 'fork' || j.kind === 'rest' || j.kind === 'tie'));

/** It lies in the fork of both, or on both where they have none. */
const inBoth = (v: View, id: string, p: string, q: string) => [p, q].every((o) => v.joints.some((j) => ((j.a === id && j.b === o) || (j.a === o && j.b === id)) && (j.kind === 'fork' || !pieceOf(v, o)?.ends.includes('fork'))));

/** Lays a pole from the top of one post to another: one end up, the other on the sand to one side, hands off; round to that end; up with it.
 *  second: null, and it is only laid up at one end and then lifted level and let go of (so one sees what a single post is worth). */
export function* pole(door: Door, id: string, first: { id: string; top: V3 }, second: { id: string; top: V3 } | null, to: V3, from: V3): Steps<string> {
  const no = yield* take(door, id); if (no) return no;
  const x = pieceOf(door.view(), id)!, half = Math.max(x.d0, x.d1) / 2, flat = Math.max(0.3, gapXZ(first.top, to)), over = Math.min(0.2, Math.max(0.05, (x.len - flat) / 2)), g = (q: V3) => door.view().ground(q[0], q[2]).h, off = door.view().me.spec.r + 0.2;
  const out = (px: number, pz: number): V3 => { const l = Math.hypot(px, pz) || 1; return [px / l, 0, pz / l]; }, line = out(to[0] - first.top[0], to[2] - first.top[2]), aside = out(from[0] - (first.top[0] + to[0]) / 2, from[2] - (first.top[2] + to[2]) / 2);
  /* the low end lies on the side where one stands, clear of the second post */
  const turn = 0.5, way = out(line[0] * Math.cos(turn) + aside[0] * Math.sin(turn), line[2] * Math.cos(turn) + aside[2] * Math.sin(turn)), up = first.top;
  const at = (lift: number): { a: V3; b: V3 } => {   // a: the end over the first post, b: the end on the sand
    const y = up[1] + lift, run = x.len - over; let b: V3 = [up[0] + way[0] * run, 0, up[2] + way[2] * run], gy = g(b) + half; const h = Math.sqrt(Math.max(0.01, run * run - (y - gy) ** 2)); b = [up[0] + way[0] * h, gy, up[2] + way[2] * h];
    const u: V3 = [(b[0] - up[0]) / run, (b[1] - y) / run, (b[2] - up[2]) / run]; return { a: [up[0] - u[0] * over, y - u[1] * over, up[2] - u[2] * over], b };
  };
  if (!(yield* walk(door, [up[0] + aside[0] * off, 0, up[2] + aside[2] * off], 0.15, { but: id }))) return 'the way to the first post was not found'; yield* face(door, up);
  let laid = false, no2 = '';
  for (const lift of [0, half, -0.04, 0.05, -0.08]) { const e = at(lift), act: Act = { do: 'set', pose: between(e.a, e.b) }, f = door.feel(act); if (!f.ok) { no2 = why(f); continue; } if (!f.touches?.some((t) => t.what === first.id)) { no2 = 'it would not touch the post'; continue; } const r = yield* deed(door, act); if (r.ok && onIt(door.view(), id, first.id)) { laid = true; break; } }
  if (!laid) { yield* deed(door, { do: 'drop' }); return `the pole on the first post: ${no2}`; }
  yield* deed(door, { do: 'let' }); yield* wait(door, 1.5); if (!onIt(door.view(), id, first.id)) return 'the pole slid off the first post';
  const low = () => { const q = pieceOf(door.view(), id)!; return endOf(q, 1); }, goal = (lift: number): V3 => { const t = second?.top ?? [to[0], first.top[1], to[2]], y = t[1] + lift, dx = t[0] - first.top[0], dz = t[2] - first.top[2], l = Math.hypot(dx, dz) || 1; return [mm(t[0] + dx / l * over), mm(y + (y - first.top[1]) / l * over), mm(t[2] + dz / l * over)]; };
  const across = (lift: number) => { const t = second!.top, u: V3 = [t[0] - up[0], t[1] - up[1], t[2] - up[2]], l = Math.hypot(...u), k = (x.len - l) / 2 / l; return { a: [up[0] - u[0] * k, up[1] - u[1] * k - 0.05 + lift, up[2] - u[2] * k] as V3, b: [t[0] + u[0] * k, t[1] + u[1] * k - 0.05 + lift, t[2] + u[2] * k] as V3 }; };
  if (!(yield* walk(door, () => { const p = low(); return [p[0] + aside[0] * off, 0, p[2] + aside[2] * off]; }, 0.2))) return 'the way to the low end was not found';
  for (const lift of [0, half, 0.05, -0.04, -0.08]) { const r = yield* reachAnd(door, { do: 'raise', id, end: 1, to: goal(lift) }, () => second?.top ?? to, { but: id }); if (!r.ok) { no2 = why(r); continue; } if (!second) { yield* deed(door, { do: 'let' }); return ''; }
    // (the hand is on it: it is moved until it lies in both, as one would feel it does not)
    for (const down of [0, 0.03, -0.03, 0.06]) { if (inBoth(door.view(), id, first.id, second.id)) break; const e = across(lift - down); yield* deed(door, { do: 'set', pose: between(e.a, e.b) }); }
    if (onIt(door.view(), id, second.id) && onIt(door.view(), id, first.id)) { yield* deed(door, { do: 'let' }); return ''; } no2 = 'it does not lie on the second post'; }
  yield* deed(door, { do: 'let' }); return `raising the pole: ${no2}`;
}
