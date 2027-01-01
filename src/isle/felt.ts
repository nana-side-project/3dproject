// What of rain, wind and sun reaches a body in a place, and where the ground under it stays dry: lines from it to where each comes from, and what
// they meet on the way (world-build.md 5.4). Where things are counts, never what they are called. sky: the wind at the work (hold.ts atWork).
import { bits, box, isRod, placed } from './shape';
import type { Felt, Land, Piece, Sky, V3 } from './types';
import { add, clamp, cross, dot, mul, nearest, size, sub, turn, unit, UP } from './vec';

const DROP = 6.5;   // m/s: how fast rain falls
/** What one bundle lets through, by how steeply it lies: two laps at 45 degrees 5 %, two laid flat 40 % (starting numbers). */
const through = (n: V3) => 0.63 - 0.41 * clamp(Math.acos(clamp(Math.abs(n[1]), 0, 1)) / (Math.PI / 4), 0, 1);
interface Cover { p: V3; u: V3; v: V3; n: V3; a: number; b: number; thru: number }
interface Stick { a: V3; b: V3; r: number }

export function felt(at: V3, space: V3, pieces: readonly Piece[], _land: Land, sky: Sky): Felt & { dry: boolean[] } {
  const covers: Cover[] = [], sticks: Stick[] = [], R = 6 + Math.hypot(space[0], space[2]);
  for (const x of pieces) {
    if (x.at.on === 'held' || size(sub(x.at.pose.p, at)) > R + x.len / 2) continue;
    if (isRod(x)) { for (const b of placed(bits(x), x.at.pose)) sticks.push({ a: b.a, b: b.b, r: (b.ra + b.rb) / 2 }); continue; } if (x.shape === 'cord' || x.shape === 'litter') continue;
    const [lx, , lz] = box(x), q = x.at.pose.q, n = turn(q, UP); covers.push({ p: x.at.pose.p, u: turn(q, [1, 0, 0]), v: turn(q, [0, 0, 1]), n, a: lx / 2, b: lz / 2, thru: x.shape === 'bundle' ? through(n) : 0 });
  }
  /** The share that comes along d (from far) to p. wind: leaves stop it alike however they lie; some always finds its way. */
  const reach = (p: V3, d: V3, far: number, wind = false) => {
    let s = 1; for (const c of covers) { const k = dot(d, c.n); if (Math.abs(k) < 1e-3) continue; const t = dot(sub(c.p, p), c.n) / k; if (t < 0.01 || t > far) continue; const q = sub(add(p, mul(d, t)), c.p); if (Math.abs(dot(q, c.u)) <= c.a && Math.abs(dot(q, c.v)) <= c.b) s *= wind ? 0.35 : c.thru; if (s < 0.001) return 0; }
    const end = add(p, mul(d, far)); for (const k of sticks) { const [i, j] = nearest(p, end, k.a, k.b), a = add(p, mul(d, far * i)), b = add(k.a, mul(sub(k.b, k.a), j)); if (far * i > 0.01 && size(sub(a, b)) < k.r) return 0; }
    return s;
  };
  const from: V3 = [Math.sin(sky.from), 0, Math.cos(sky.from)], rain = unit(add(mul(from, sky.windMs), [0, DROP, 0])), side = cross(UP, from);
  const body: V3[] = []; for (const i of [-0.35, 0.35]) for (const k of [-0.42, 0, 0.42]) for (const y of [0.35, 0.95]) body.push([at[0] + i * space[0], at[1] + y * space[1], at[2] + k * space[2]]);   // (12 points of it)
  const mean = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / l.length, fifth = (v: number) => Math.round(clamp(v, 0, 1) * 5) / 5;
  const gusts = [-0.5, -0.25, 0, 0.25, 0.5].map((a) => unit(add(add(from, mul(side, a)), [0, 0.08, 0]))), sun = unit(sky.sun), dry: boolean[] = [];
  for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) dry.push(reach([at[0] + ((i + 0.5) / 8 - 0.5) * space[0], at[1] + 0.005, at[2] + ((k + 0.5) / 8 - 0.5) * space[2]], rain, 8) < 0.15);
  return { rain: fifth(mean(body.map((p) => reach(p, rain, 8)))), wind: fifth(mean(body.map((p) => mean(gusts.map((d) => reach(p, d, 5, true)))))), sun: sky.sun[1] <= 0 ? 0 : fifth(mean(body.map((p) => reach(p, sun, 8)))), dry };
}
