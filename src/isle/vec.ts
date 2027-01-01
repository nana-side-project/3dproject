// Small sums on points and turns, for the isle's own parts.
import type { Pose, Q4, V3 } from './types';
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const along = (a: V3, u: V3, k: number): V3 => [a[0] + u[0] * k, a[1] + u[1] * k, a[2] + u[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = (a: V3) => Math.sqrt(dot(a, a));
export const unit = (a: V3): V3 => { const l = size(a); return l > 1e-12 ? mul(a, 1 / l) : [0, 1, 0]; };
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const UP: V3 = [0, 1, 0];
/** v turned by q. */
export function turn([x, y, z, w]: Q4, v: V3): V3 {
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
export const qmul = (a: Q4, b: Q4): Q4 => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qunit = (q: Q4): Q4 => { const l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
/** q turned on by w (the axis, as long as the angle), seen from the island. */
export function spin(q: Q4, w: V3): Q4 { const a = size(w); if (a < 1e-12) return q; const s = Math.sin(a / 2) / a; return qunit(qmul([w[0] * s, w[1] * s, w[2] * s, Math.cos(a / 2)], q)); }
/** The shortest turn that brings the way u to the way v, put after q. */
export function swing(q: Q4, u: V3, v: V3): Q4 {
  const c = dot(u, v), x = cross(u, v); if (c < -0.999999) return spin(q, mul(unit(Math.abs(u[1]) < 0.9 ? cross(u, UP) : cross(u, [1, 0, 0])), Math.PI));
  return qunit(qmul(qunit([x[0], x[1], x[2], 1 + c]), q));
}
/** From a frame of three ways (x, y, z of the thing, on the island). */
export function fromAxes(x: V3, y: V3, z: V3): Q4 {
  const t = x[0] + y[1] + z[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return qunit([(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]); }
  if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return qunit([s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]); }
  if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return qunit([(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]); }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return qunit([(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]);
}
const at = (k: number) => (v: number) => Math.round(v * k) / k + 0, mm = at(1e3), fine = at(1e4);
export const round3 = (p: V3): V3 => [mm(p[0]), mm(p[1]), mm(p[2])];
/** What is kept of a pose: whole millimetres, turns to 1/10000 (half a millimetre at the end of a 4 m log; 1/1000 would be 4). */
export const roundPose = (p: Pose): Pose => ({ p: round3(p.p), q: [fine(p.q[0]), fine(p.q[1]), fine(p.q[2]), fine(p.q[3])] });
/** The two nearest points of the lines a-b and c-d, as shares along them. */
export function nearest(a: V3, b: V3, c: V3, d: V3): [number, number] {
  const u = sub(b, a), v = sub(d, c), w = sub(a, c), A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), N = A * C - B * B;
  if (A < 1e-12) return [0, C < 1e-12 ? 0 : clamp(E / C, 0, 1)]; if (C < 1e-12) return [clamp(-D / A, 0, 1), 0];
  let s = N > 1e-9 * A * C ? clamp((B * E - C * D) / N, 0, 1) : 0.5, t = (B * s + E) / C;
  if (t < 0) { t = 0; s = clamp(-D / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - D) / A, 0, 1); }
  return [s, t];
}
