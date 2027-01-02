// The way round what one sees: for askers that walk by themselves. What is not to be seen in the View (trunks, rocks) is learnt by walking into it.
import type { V3, View } from '../isle/types';
import { endOf, gapXZ } from './hand';

/** An upright round one does not walk through. */
export type Stop = readonly [x: number, z: number, r: number];
const CELL = 0.2, EDGE = 4, MOST = 260;
/** The pieces that stand in the way of this body: points of them between what it steps over and its own height. */
export function stops(v: View, but?: string, far = 40): Stop[] {
  const s = v.me.spec, tall = v.me.lies ? s.low : s.tall, l: Stop[] = [];
  for (const x of v.pieces) {
    if (x.id === but || x.at.on === 'held' || x.shape === 'litter' || x.shape === 'cord' || gapXZ(x.at.pose.p, v.me.p) > far + x.len / 2) continue;
    const a = endOf(x, 0), b = endOf(x, 1), n = Math.max(1, Math.ceil(x.len / 0.12)), r = (x.shape === 'rod' ? Math.max(x.d0, x.d1) : x.d1) / 2;
    for (let i = 0; i <= n; i++) { const t = i / n, px = a[0] + (b[0] - a[0]) * t, pz = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - v.ground(px, pz).h; if (y + r > s.step - 0.02 && y - r < tall) l.push([px, pz, r]); }
  }
  return l;
}
/** Whether the straight way from a to b is free, and how near it comes. */
export function open(list: readonly Stop[], a: V3, b: V3, r: number): boolean {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = dx * dx + dz * dz || 1;
  return list.every(([x, z, q]) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / L)), px = a[0] + dx * t, pz = a[2] + dz * t, d = Math.hypot(px - x, pz - z); return d > q + r || (t < 0.02 && (x - a[0]) * dx + (z - a[2]) * dz <= 0); });
}
/** Places to walk to one after the other, from where it stands to within `near` of `to`. Null: no way is seen. */
export function way(v: View, list: readonly Stop[], to: V3, near: number): V3[] | null {
  const me = v.me, a = me.p, r = me.spec.r + 0.04, x0 = Math.min(a[0], to[0]) - EDGE, z0 = Math.min(a[2], to[2]) - EDGE, cell = Math.max(CELL, (Math.max(Math.abs(a[0] - to[0]), Math.abs(a[2] - to[2])) + 2 * EDGE) / MOST), w = Math.ceil((Math.abs(a[0] - to[0]) + 2 * EDGE) / cell), h = Math.ceil((Math.abs(a[2] - to[2]) + 2 * EDGE) / cell);
  const shut = new Uint8Array(w * h), cx = (x: number) => Math.floor((x - x0) / cell), cz = (z: number) => Math.floor((z - z0) / cell), mid = (i: number): V3 => [x0 + (i % w + 0.5) * cell, 0, z0 + (Math.floor(i / w) + 0.5) * cell];
  for (const [x, z, q] of list) { const d = q + r; for (let i = Math.max(0, cx(x - d)); i <= Math.min(w - 1, cx(x + d)); i++) for (let k = Math.max(0, cz(z - d)); k <= Math.min(h - 1, cz(z + d)); k++) { const m = mid(k * w + i); if (Math.hypot(m[0] - x, m[2] - z) < d) shut[k * w + i] = 1; } }
  const from = cz(a[2]) * w + cx(a[0]), cost = new Float32Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), heap: [number, number][] = [], deep = me.spec.swim ? 9 : me.spec.tall * 0.35;
  const push = (f: number, i: number) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, i]; }, pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top; };
  const left = (i: number) => gapXZ(mid(i), to); cost[from] = 0; push(left(from), from); let end = -1;
  while (heap.length) {
    const [f, i] = pop(); if (f > cost[i] + left(i) + 1e-3) continue; if (left(i) <= Math.max(near * 0.9, cell * 0.75)) { end = i; break; } const ix = i % w, iz = Math.floor(i / w);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; const nx = ix + dx, nz = iz + dz; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const n = nz * w + nx, c = cost[i] + Math.hypot(dx, dz) * cell * (shut[n] ? 12 : 1); if (c >= cost[n] - 1e-6 || (shut[n] && !shut[i])) continue; const m = mid(n); if (v.ground(m[0], m[2]).water > deep) continue; cost[n] = c; back[n] = i; push(c + left(n), n); }   // (out of a shut place one may go, into one not)
  }
  if (end < 0) return null; const cells: V3[] = []; for (let i = end; i >= 0 && i !== from; i = back[i]) cells.unshift(mid(i)); if (!cells.length) return [to];
  const out: V3[] = []; let at = a; for (let i = 0; i < cells.length;) { let k = i; while (k + 1 < cells.length && k - i < 60 && open(list, at, cells[k + 1], r - 0.02)) k++; out.push(cells[k]); at = cells[k]; i = k + 1; }
  return out;
}
