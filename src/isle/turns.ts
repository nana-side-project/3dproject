// Points and turns, for the world's own use. Kept numbers are rounded: a place to the millimetre, a turn to a ten-thousandth.
import type { Land, Piece, Pose, Q4, V3 } from './types';
import { thick, thickAt } from './stuff';
import { fork } from './shape';

export const mm = (v: number) => Math.round(v * 1000) / 1000 || 0;
export const at3 = (p: V3): V3 => [mm(p[0]), mm(p[1]), mm(p[2])];
const fine = (v: number) => Math.round(v * 1e4) / 1e4 || 0;
/** As it is kept. Of the two ways to write a turn always the same one. */
export function poseOf({ p, q }: Pose): Pose {
  const l = (Math.hypot(...q) || 1) * (q[3] < 0 ? -1 : 1); return { p: at3(p), q: [fine(q[0] / l), fine(q[1] / l), fine(q[2] / l), fine(q[3] / l)] };
}
export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const gapOf = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Its own x, turned: the way of a rod from end 0 to end 1. */
export function wayOf({ q: [x, y, z, w] }: Pose): V3 { return unit([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)]); }
/** The pose of a rod with its middle at p, lying along u; about its own length it keeps to the upright. */
export function along(p: V3, u: V3): Pose {
  const a = Math.atan2(-u[2], u[0]), t = Math.asin(clamp(u[1], -1, 1)), y = Math.sin(a / 2), w = Math.cos(a / 2), s = Math.sin(t / 2), c = Math.cos(t / 2);
  const q: Q4 = [y * s, y * c, w * s, w * c]; return { p, q };   // (first about its z by the slope, then about the upright)
}
export const joined = (a: V3, b: V3): Pose => along([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], unit(add(b, a, -1)));
/** The point s metres from its middle along it. */
export const on = (pose: Pose, s: number): V3 => add(pose.p, wayOf(pose), s);
/** Half its length, for whatever has one. */
export const half = (x: Piece) => (x.shape === 'rod' || x.shape === 'bundle' ? x.len / 2 : 0);
export const endOf = (x: Piece, end: 0 | 1, pose = x.at.pose): V3 => on(pose, end ? x.len / 2 : -x.len / 2);
/** The point of it nearest to p, metres from its middle. */
export const nearestOn = (x: Piece, p: V3, pose = x.at.pose) => clamp(dot(add(p, pose.p, -1), wayOf(pose)), -half(x), half(x));

/** Where two pieces come nearest: a point on the middle line of each, and the air between their skins (under 0: they are in each other). */
export function between(a: Piece, b: Piece, pa = a.at.pose, pb = b.at.pose): { a: V3; b: V3; gap: number; n: V3 } {
  const u = wayOf(pa), v = wayOf(pb), w = add(pa.p, pb.p, -1), A = half(a), B = half(b), k = dot(u, v), d = dot(u, w), e = dot(v, w), D = 1 - k * k;
  let s = D < 1e-6 ? 0 : clamp((k * e - d) / D, -A, A), t = clamp(e + k * s, -B, B); s = clamp(k * t - d, -A, A); t = clamp(e + k * s, -B, B);
  const p = on(pa, s), q = on(pb, t), l = gapOf(p, q), ra = (half(a) ? a.d0 + (a.d1 - a.d0) * (s / a.len + 0.5) : a.d1) / 2, rb = (half(b) ? b.d0 + (b.d1 - b.d0) * (t / b.len + 0.5) : b.d1) / 2;
  return { a: p, b: q, gap: l - (a.shape === 'bundle' ? a.d1 / 2 : ra) - (b.shape === 'bundle' ? b.d1 / 2 : rb), n: l < 1e-6 ? [0, 1, 0] : unit(add(p, q, -1)) };
}
/** Lying on the ground at (x, z), turned so: along the slope, and nowhere under it. */
export function lying(land: Land, p: Piece, x: number, z: number, turn: number): Pose {
  const u = Math.cos(turn), v = -Math.sin(turn), L = half(p); if (!L) return poseOf({ p: [x, land.h(x, z) + thick(p) / 2, z], q: [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)] });
  // (each end as thick as it is there; a forked one lies on its prongs)
  const e = [0, 1].map((k) => (p.shape !== 'rod' ? thick(p) / 2 : fork(p, k as 0 | 1)?.r ?? thickAt(p, k ? L : -L) / 2)), g = (s: number) => land.h(x + u * s, z + v * s) + (e[0] + e[1]) / 2 + (e[1] - e[0]) / 2 * s / L, a = g(-L), b = g(L); let up = 0; for (const s of [-0.6, -0.2, 0.2, 0.6]) up = Math.max(up, g(s * L) - (a + b) / 2 - (b - a) / 2 * s);
  return poseOf(joined([x - u * L, a + up, z - v * L], [x + u * L, b + up, z + v * L]));
}
