// What a hand points at, and where the piece in it would lie: one aim, two turns, nothing else asked. Pure sums on what the View shows. All the
// ease there is for the hand is here and in the world's own ten centimetres: whether a thing then holds is nowhere told.
import type { Pose, SeenPiece, V3, View } from '../isle/types';
import { between, endOf, forkEnd, gapXZ, isFork, turned, wayOf } from './hand';

export interface Hit { p: V3; id: string | null; /** how far along the piece from its middle, m */ x: number; /** the end it is near, if it is */ end: 0 | 1 | null; /** leaves between it and what is laid there, m */ over?: number; /** the ground behind it, if an empty hand may mean that as well */ sand?: V3 }
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], at = (p: V3, u: V3, t: number): V3 => [p[0] + u[0] * t, p[1] + u[1] * t, p[2] + u[2] * t], len = (a: V3) => Math.hypot(...a);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const thick = (x: SeenPiece) => (x.shape === 'rod' || x.shape === 'cord' ? Math.max(x.d0, x.d1) : x.d1), FAR = 12;
/** What the ray from `eye` along `way` meets first: a piece (a little beside it will do), or the ground. What lies nearer than the body is looked past. */
export function look(v: View, eye: V3, way: V3, not: string | null): Hit | null {
  const mine = not ? v.pieces.find((x) => x.id === not) : null, f = mine && takesFork(mine) ? forkBy(v, eye, way, mine, 0.12, 0.03) : null;
  const u = unit(way), past = Math.max(0, Math.hypot(eye[0] - v.me.p[0], eye[2] - v.me.p[2]) - v.me.spec.r - 0.35); let g: number | null = null;
  const under = (t: number) => { const q = at(eye, u, t); return q[1] - v.ground(q[0], q[2]).h; };
  for (let t = 0.1, was = under(0); t <= FAR; t += 0.15) { const h = under(t); if (h <= 0 && was > 0) { let a = t - 0.15, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (under(m) > 0) a = m; else b = m; } g = b; break; } was = h; }
  let best: { near: number; x: SeenPiece; s: number } | null = null;
  for (const x of v.pieces) {
    if (x.id === not || x.at.on === 'held') continue;
    const c = x.at.pose.p, w = wayOf(x.at.pose.q), m = sub(c, eye), b = dot(u, w), d = 1 - b * b, half = x.shape === 'rod' || x.shape === 'bundle' ? x.len / 2 : 0;
    let s = d < 1e-6 ? 0 : (b * dot(m, u) - dot(m, w)) / d; s = Math.max(-half, Math.min(half, s)); const q = at(c, w, s), t = dot(sub(q, eye), u); if (t < past || t > FAR) continue;
    const r = x.shape === 'rod' ? thick(x) / 2 : x.shape === 'bundle' ? x.d0 / 2 : 0.05, miss = len(sub(q, at(eye, u, t))) - r; if (miss > (not ? 0.03 + t * 0.012 : 0.05 + t * 0.025)) continue;   // (an empty hand means the thing beside the aim too; one that puts something down means the place)
    if (g !== null && t > g + 0.3) continue;
    const near = t * 0.5 + Math.max(0, miss) * 10; if (!best || near < best.near) best = { near, x, s };
  }
  // (a pole in the hand that is pointed near a fork which still bears nothing means the fork, if nothing else that was built is pointed at better)
  if (f && (!best || best.x.id === f.x.id || best.x.at.on === 'ground' || best.near > f.near)) { const e = forkEnd(f.x); return { p: f.p, id: f.x.id, x: (e ? 1 : -1) * f.x.len / 2, end: e }; }
  if (best) { const { x, s } = best, e = x.len / 2 - Math.abs(s) < Math.min(0.2, x.len / 4) ? (s > 0 ? 1 : 0) : null; const q = at(x.at.pose.p, wayOf(x.at.pose.q), s), p = g === null ? null : at(eye, u, g); return { p: q, id: x.id, x: s, end: e, ...(p && len(sub(p, q)) > thick(x) / 2 + 0.12 ? { sand: p } : {}) }; }
  return g === null ? null : { p: at(eye, u, g), id: null, x: 0, end: null };
}
/** A rod without a fork of its own: what one lays into a fork. */
const takesFork = (x: SeenPiece) => x.shape === 'rod' && !isFork(x);
/** The standing fork nearest to the ray that bears nothing yet, if the ray passes within `wide` + `far` a metre of it; near: as look() weighs it. */
export function forkBy(v: View, eye: V3, way: V3, mine: SeenPiece, wide: number, far: number): { x: SeenPiece; p: V3; near: number } | null {
  const u = unit(way); let best: { x: SeenPiece; p: V3; near: number } | null = null; if (!takesFork(mine)) return null;
  for (const x of v.pieces) {
    if (x.id === mine.id || x.at.on !== 'work') continue; const m = mouth(x); if (!m || v.joints.some((j) => j.kind === 'fork' && j.b === x.id && j.a !== mine.id)) continue;
    const t = dot(sub(m, eye), u), miss = len(sub(m, at(eye, u, t))); if (t < 0.3 || t > FAR || miss > wide + far * t) continue; const near = t * 0.5 + miss * 5; if (!best || near < best.near) best = { x, p: m, near };
  }
  return best;
}
/** Leaves in the hand are wide: pointed between two leaning sticks, or at leaves that lie on them, they go there, over the nearest stick's slope, as far aside of it as one points. Nothing is moved to where it
 *  would hold better: laid over one stick alone they lie on one, and slide. */
export function over(v: View, x: SeenPiece, eye: V3, way: V3, hit: Hit | null): Hit | null {
  const on = hit?.id ? v.pieces.find((p) => p.id === hit.id) : null; if (x.shape !== 'bundle' || on?.at.on === 'ground') return hit;
  const u = unit(way), most = hit ? dot(sub(hit.p, eye), u) + 0.4 : FAR; let best: Hit | null = null, near = x.len / 2;
  for (const y of v.pieces) {
    if (!leans(y) || y.at.on !== 'work' && y.at.on !== 'set') continue;
    const w = wayOf(y.at.pose.q), side = unit(cross([0, 1, 0], w)), n = cross(w, side), d = dot(u, n); if (Math.abs(d) < 0.1) continue;
    const t = dot(sub(y.at.pose.p, eye), n) / d, p = at(eye, u, t), s = dot(sub(p, y.at.pose.p), w), off = Math.abs(dot(sub(p, y.at.pose.p), side)); if (t <= 0 || t > most || Math.abs(s) > y.len / 2 || off >= near) continue;
    near = off; best = { p, id: y.id, x: s, end: null, over: on?.shape === 'bundle' ? on.d1 : 0 };
  }
  return best ?? hit;
}
const leans = (y: SeenPiece) => { const u = Math.abs(wayOf(y.at.pose.q)[1]); return y.shape === 'rod' && u > 0.15 && u < 0.95; };
/** A place on the ground farther off than the hand reaches, brought in to where it does. */
export function within(v: View, p: V3): V3 { const m = v.me, most = m.spec.r + m.spec.out - 0.04, d = gapXZ(p, m.p); if (d <= most) return p; const x = m.p[0] + (p[0] - m.p[0]) * most / d, z = m.p[2] + (p[2] - m.p[2]) * most / d; return [x, v.ground(x, z).h, z]; }

/** A hole is meant by what is pointed so near to it, m; not one in which something stands already. */
export const HOLE_NEAR = 0.35, stoodIn = (v: View, hole: string, but: string) => v.joints.some((j) => j.kind === 'earth' && j.b === hole && j.a !== but);

export interface Turn { /** to the left and right of where one looks, rad */ swing: number; /** the far end up from where it would lie, rad */ tilt: number; /** the end at the aim */ end: 0 | 1 }
export interface Offer { pose: Pose; foot?: string }
const HALF = Math.PI / 2, near = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** Where a fork's mouth is, if it stands: what is laid in it lies there, a little under the tips. */
const mouth = (x: SeenPiece): V3 | null => (isFork(x) && Math.abs(wayOf(x.at.pose.q)[1]) > 0.7 && endOf(x, forkEnd(x))[1] > x.at.pose.p[1] ? sub(endOf(x, forkEnd(x)), [0, 0.05, 0]) : null);

/** The pose a piece would be offered in. Its near end goes to the aim (a post's fork then takes a pole that goes to left and right); its far end lies where it would come to lie, and is lifted from there by
 *  `tilt`. Close to a fork, a hole or upright it goes there exactly: a hand feels such things. */
export function offer(v: View, x: SeenPiece, hit: Hit, yaw: number, t: Turn): Offer {
  const on = hit.id ? v.pieces.find((p) => p.id === hit.id) ?? null : null, h = yaw + t.swing, ground = (q: V3) => v.ground(q[0], q[2]).h;
  if (x.shape !== 'rod') return { pose: flat(v, x, hit, on, h, t.tilt) };
  const half = thick(x) / 2, hole = v.holes.filter((q) => gapXZ(q.p, hit.p) < HOLE_NEAR && !stoodIn(v, q.id, x.id)).sort((a, b) => gapXZ(a.p, hit.p) - gapXZ(b.p, hit.p))[0];
  const stand = (foot: V3, up: number, over: number, g = h): Pose => { const w: V3 = [Math.sin(g) * Math.cos(up), Math.sin(up), Math.cos(g) * Math.cos(up)], a = at(foot, w, -over), b = at(foot, w, x.len - over); const side: V3 = [Math.cos(g), 0, -Math.sin(g)]; return t.end ? between(b, a, side) : between(a, b, side); };
  if (hole && !on && (!t.tilt || t.tilt > 0.6)) { const up = !t.tilt || near(t.tilt, HALF) < 0.35 ? HALF : t.tilt;   // (held to a hole it is stood in it, till one tilts it oneself)
    return { pose: stand([hole.p[0], hole.p[1] - hole.deep, hole.p[2]], up, 0), foot: hole.id }; }
  if (!on) { const p: V3 = [hit.p[0], ground(hit.p), hit.p[2]]; if (t.tilt > 1.2) return { pose: stand(p, HALF, 0) }; const low: V3 = [p[0], p[1] + half * Math.cos(t.tilt), p[2]]; return rest(v, x, low, h, t, half, 0, null, stand); }
  const m = mouth(on), inFork = m && len(sub(m, hit.p)) < 0.28 ? m : null, top: V3 = inFork ?? [hit.p[0], hit.p[1] + (Math.abs(wayOf(on.at.pose.q)[1]) > 0.9 ? 0 : thick(on) / 2 + half), hit.p[2]];
  // (over a pole it sticks out farther than over a fork: its foot pressed in, it goes down its own way by as much as a hand)
  return rest(v, x, top, inFork || t.swing ? h : square(on, h), t, half, Math.min(inFork ? 0.15 : 0.3, x.len / 5), on.id, stand, !!inFork);
}
/** Laid over a pole it goes square across it, if one looks nearly so and has not swung it oneself. */
function square(on: SeenPiece, h: number): number { const w = wayOf(on.at.pose.q); if (Math.hypot(w[0], w[2]) < 0.7) return h; const a = Math.atan2(w[0], w[2]) + HALF, b = near(a, h) < HALF ? a : a + Math.PI; return near(b, h) < 0.75 ? b : h; }
/** The far end: onto a fork or a pole it points at (within ten degrees), else down to the sand, and up from there by tilt. With one end in a fork and the pole neither swung nor tilted by oneself, the nearest other fork it reaches is meant, wherever one stands. */
function rest(v: View, x: SeenPiece, from: V3, h: number, t: Turn, half: number, over: number, not: string | null, stand: (f: V3, up: number, over: number, g?: number) => Pose, onFork = false): Offer {
  const run = x.len - over, lie = () => { let up = 0; for (let k = 0; k < 4; k++) { const b = at(from, [Math.sin(h) * Math.cos(up), 0, Math.cos(h) * Math.cos(up)], run), y = v.ground(b[0], b[2]).h + half; up = Math.asin(Math.max(-1, Math.min(1, (y - from[1]) / run))); } return up; };
  const up = Math.min(HALF, lie() + t.tilt); let best: { off: number; to: V3 } | null = null;
  for (const y of v.pieces) {
    if (y.id === x.id || y.id === not || y.shape !== 'rod' || y.at.on === 'held' || y.at.on === 'ground') continue;
    const m = mouth(y), spots = m ? [m] : [cross2(from, h, y, half)].filter((q): q is V3 => !!q);
    for (const q of spots) { const d = gapXZ(q, from); if (d < 0.25 || d > run + 0.02) continue; const level = m && onFork && !t.tilt, to = Math.atan2(q[0] - from[0], q[2] - from[2]), off = level && !t.swing ? d / 100 : Math.max(near(to, h), level ? 0 : near(Math.atan2(q[1] - from[1], d), up)); if (off < (level ? 0.3 : 0.2) && (!best || off < best.off)) best = { off, to: q }; }
  }
  if (best) { const w = unit(sub(best.to, from)), a = at(from, w, -over), b = at(from, w, run); return { pose: t.end ? between(b, a) : between(a, b) }; }
  return { pose: stand(from, up, over, h) };
}
/** Where a pole that goes from `a` along heading h passes over the lying or leaning rod y: the point on top of it. */
function cross2(a: V3, h: number, y: SeenPiece, half: number): V3 | null {
  const w = wayOf(y.at.pose.q), c = y.at.pose.p, sx = Math.sin(h), sz = Math.cos(h), d = w[0] * sz - w[2] * sx; if (Math.abs(d) < 0.25) return null;
  const s = ((a[0] - c[0]) * sz - (a[2] - c[2]) * sx) / d; if (Math.abs(s) > y.len / 2 - 0.02) return null; const q = at(c, w, s); return [q[0], q[1] + thick(y) / 2 + half, q[2]];
}
/** A bundle of leaves, a shell, a stone: flat on what is there, along the slope of the pole it is laid on. */
function flat(v: View, x: SeenPiece, hit: Hit, on: SeenPiece | null, h: number, tilt: number): Pose {
  const w = on && on.shape === 'rod' ? wayOf(on.at.pose.q) : null, lean = w && Math.hypot(w[0], w[2]) > 0.3 ? (w[1] < 0 ? [-w[0], -w[1], -w[2]] as V3 : w) : null;
  const slope = lean && Math.abs(lean[1]) > 0.15 ? lean : unit([Math.sin(h), Math.tan(Math.min(1.3, tilt)), Math.cos(h)]), side = unit(cross([0, 1, 0], slope)), up = cross(slope, side);
  const lift = (on ? thick(on) / 2 : 0) + (hit.over ?? 0) + x.d1 / 2, p = on ? hit.p : [hit.p[0], v.ground(hit.p[0], hit.p[2]).h, hit.p[2]] as V3; return { p: at(p, up, lift), q: turned(side, up, slope) };
}
