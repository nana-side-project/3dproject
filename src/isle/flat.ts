// Where a flat thing comes to lie (leaves, a stone, a coil of cord): on the highest three points under its middle, turned to lie on them. Offered
// level over a slope of sticks it takes the slope: a hand would. Leaves give way to half their thickness, and a post's top may stand up through them.
import { bits, box, half, isRod, placed } from './shape';
import type { Land, Piece, Pose, Touch, V3 } from './types';
import { add, along, cross, dot, fromAxes, mul, round3, roundPose, size, sub, turn, unit, UP } from './vec';

interface Spot { q: V3; r: number; with: Touch['with'] }   // a point that may bear it, and how thick what is under the point's skin is
const NEAR = 0.1, SINK = 0.3, flatHalf = (o: Piece) => box(o)[1] / 2 * (o.shape === 'bundle' ? 0.5 : 1);

/** All that lies under or in its outline, as points. */
function spots(x: Piece, at: Pose, near: readonly Piece[], land: Land): Spot[] {
  const [lx, , lz] = box(x), R = Math.hypot(lx, lz) / 2, out: Spot[] = [];
  for (const i of [-0.5, 0, 0.5]) for (const k of [-0.5, 0, 0.5]) { const p = add(at.p, turn(at.q, [i * lx, 0, k * lz])), y = land.h(p[0], p[2]); out.push({ q: [p[0], y, p[2]], r: 0, with: 'ground' }); }
  for (const o of near) {
    if (o.id === x.id || o.at.on === 'held' || size(sub(o.at.pose.p, at.p)) > R + o.len / 2 + 0.4) continue;
    if (isRod(o)) for (const b of placed(bits(o), o.at.pose)) { const w = sub(b.b, b.a), n = Math.max(1, Math.ceil(size(w) / 0.06)); for (let i = 0; i <= n; i++) { const q = along(b.a, w, i / n); if (Math.hypot(q[0] - at.p[0], q[2] - at.p[2]) < R + 0.05) out.push({ q, r: b.ra + (b.rb - b.ra) * i / n, with: o.id }); } }
    else { const [ox, , oz] = box(o), e = flatHalf(o); for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) out.push({ q: add(o.at.pose.p, turn(o.at.pose.q, [(i / 4 - 0.5) * ox, 0, (k / 4 - 0.5) * oz])), r: e, with: o.id }); }
  }
  return out;
}
/** The way up from the plane through three spots' tops. */
function over(l: readonly { s: Spot }[], n: V3): V3 { const t = l.map(({ s }) => along(s.q, n, s.r)), m = unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))); return dot(m, n) < 0 ? mul(m, -1) : m; }
export function dropFlat(x: Piece, want: Pose, near: readonly Piece[], land: Land, far = NEAR): { pose: Pose; touches: Touch[] } | null {
  const near0 = near.filter((o) => o.id !== x.id && o.at.on !== 'held'), limp = x.shape === 'bundle';
  // Leaves are limp: they take the slope of the sticks under them, and laid over other leaves they bend to those; only a little out of that slope.
  const sticks = limp && near0.some(isRod) ? drop(x, want, near0.filter(isRod), land, far, false) : null, slope = sticks && sticks.touches.length > 1 ? turn(sticks.pose.q, UP) : null;
  // First on what stands there alone: leaves over a low rib should lie on the ribs and not reach down to the sand. With the sand, if they would go into it.
  const off = drop(x, want, near0, land, far, false, slope); if (off) { const [a, , c] = box(x), deep = Math.max(...[-0.5, 0, 0.5].flatMap((i) => [-0.5, 0, 0.5].map((k) => { const p = add(off.pose.p, turn(off.pose.q, [i * a, 0, k * c])); return land.h(p[0], p[2]) - p[1]; }))); if (deep < 0.03 && (limp || off.touches.length > 2)) return off; }
  return drop(x, want, near0, land, far, true, slope);
}
const GIVES = 0.025, HANGS = 0.07, BENDS = 0.97;   // how far limp leaves let what is under them stand up into them, and how far they hang down to a stick, m; how far out of the sticks' slope they lie (cosine: 14 degrees)
function drop(x: Piece, want: Pose, near: readonly Piece[], land: Land, far: number, sand: boolean, slope: V3 | null = null): { pose: Pose; touches: Touch[] } | null {
  const [lx, , lz] = box(x), mine = flatHalf(x), limp = x.shape === 'bundle', small = lx * lz * (limp ? 0.3 : 0.012), under = land.h(want.p[0], want.p[2]); let p: V3 = [want.p[0], Math.max(want.p[1], under + mine), want.p[2]], q = want.q; const from = p;
  let n = turn(q, UP); if (n[1] < 0) { n = mul(n, -1); } if (n[1] < 0.35) n = unit([n[0], 0.5, n[2]]);
  if (slope) n = slope; const first = n, all = spots(x, { p, q }, near, land).filter((s) => sand || s.with !== 'ground'); let held: { s: Spot; h: number }[] = [];
  for (let round = 0; round < 6; round++) {
    let e1 = turn(q, [1, 0, 0]); e1 = unit(sub(e1, mul(n, dot(e1, n)))); const e3 = cross(e1, n); q = fromAxes(e1, n, e3);
    // what is in the outline now, seen along n; the best of each small square is enough
    const cell = new Map<string, { s: Spot; u: number; v: number; h: number }>();
    for (const s of all) { const d = sub(s.q, p), u = dot(d, e1), v = dot(d, e3), h = dot(d, n) + s.r; if (Math.abs(u) > lx / 2 || Math.abs(v) > lz / 2 || h > SINK) continue; const k = `${Math.round(u / lx * 6)},${Math.round(v / lz * 6)}`, was = cell.get(k); if (!was || h > was.h + 1e-6) cell.set(k, { s, u, v, h }); }
    const c = [...cell.values()].sort((a, b) => b.h - a.h || a.u - b.u || a.v - b.v).slice(0, 26); if (!c.length) return null;
    let top = -Infinity, got: typeof c = []; const tries: { h: number; l: typeof c }[] = [];   // (three points round its middle whose plane is highest there: on those it comes to rest)
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) for (let k = j + 1; k < c.length; k++) {
      const a = c[i], b = c[j], d = c[k], D = (b.u - a.u) * (d.v - a.v) - (d.u - a.u) * (b.v - a.v); if (Math.abs(D) < small) continue;
      const s = (-a.u * (d.v - a.v) + a.v * (d.u - a.u)) / D, t = (-(b.u - a.u) * a.v + (b.v - a.v) * a.u) / D; if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue; const h = a.h + s * (b.h - a.h) + t * (d.h - a.h); tries.push({ h, l: [a, b, d] }); if (h > top + 1e-6) { top = h; got = [a, b, d]; }
    }
    if (limp && tries.length) { let best = -Infinity; for (const t of tries) { if (t.h < top - GIVES) continue; const c = dot(over(t.l, n), slope ?? first) + t.h * 0.5; if (c > best + 1e-9) { best = c; got = t.l; } } top = tries.find((t) => t.l === got)!.h; }   // (of the ways it can lie, the least bent)
    if (!got.length) {   // (two points with its middle over the line between them: it lies along that line; leaves, being limp, hang a hand's breadth to either side)
      for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const a = c[i], b = c[j], du = b.u - a.u, dv = b.v - a.v, l = du * du + dv * dv; if (l < 0.06 * lx * lx) continue; const t = -(a.u * du + a.v * dv) / l; if (t < 0 || t > 1 || Math.hypot(a.u + du * t, a.v + dv * t) > (limp ? 0.1 : 0.01)) continue; const h = a.h + t * (b.h - a.h); if (h > top + 1e-6) { top = h; got = [a, b]; } }
    }
    const high = c[0].h;
    // (held by what lies to one side of its middle alone: it lies on that, as the hand holds it, and will slide off)
    if (!got.length || high - top > 0.25) { const near1 = c.filter((v) => v.h > high - 0.006).slice(0, 2); p = along(p, n, high + mine); held = near1; break; }
    const ab = unit(sub(along(got[1].s.q, n, got[1].s.r), along(got[0].s.q, n, got[0].s.r)));
    let m = got.length < 3 ? unit(sub(first, mul(ab, dot(first, ab)))) : over(got, n); if (slope && dot(m, slope) < BENDS) m = slope; if (dot(m, n) < 0) m = mul(m, -1); if (m[1] < 0.3) { p = along(p, n, high + mine); held = got.filter((v) => v.h > high - 0.006); break; }
    const turned = size(sub(m, n)); p = along(p, n, top + mine); n = m; held = got; if (turned < 0.002 && Math.abs(top + mine) < 5e-4) break;
  }
  if (!held.length || size(sub(p, from)) > Math.max(far, 0) + 0.15 || (far < 9 && from[1] - p[1] > far + 0.02)) return null;
  let e1 = turn(q, [1, 0, 0]); e1 = unit(sub(e1, mul(n, dot(e1, n)))); const pose = roundPose({ p, q: fromAxes(e1, n, cross(e1, n)) });
  if (limp) {   // (limp, it bears on all that is under it: each thing at the two places farthest apart)
    const e2 = cross(e1, n), stick = new Set<string>(near.filter(isRod).map((o) => o.id)), by = new Map<string, { s: Spot; u: number }[]>(); for (const s of all) { const d = sub(s.q, p), u = dot(d, e1), h = dot(d, n) + s.r + mine; if (Math.abs(u) > lx / 2 || Math.abs(dot(d, e2)) > lz / 2 || h < (stick.has(s.with) ? -HANGS : -GIVES) || h > GIVES * 2) continue; by.set(s.with, [...(by.get(s.with) ?? []), { s, u }]); }
    const list = [...by].slice(0, 5).flatMap(([, l]) => { const a = l.reduce((m, v) => (v.u < m.u - 1e-9 ? v : m)), b = l.reduce((m, v) => (v.u > m.u + 1e-9 ? v : m)); return b.u - a.u > 0.05 ? [a.s, b.s] : [a.s]; }); if (list.length >= held.length) held = list.map((s) => ({ s, h: 0 }));
  }
  return { pose, touches: held.map(({ s }) => ({ p: round3(along(s.q, n, s.r)), n: round3(n), with: s.with, kind: 'rest' as const })) };
}
/** (for a rod or a stone alike) half its thickness where it bears. */
export const bears = (x: Piece, s: number) => (isRod(x) ? half(x, s) : Math.min(box(x)[0], box(x)[2]) / 2);
