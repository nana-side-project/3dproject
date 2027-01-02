// A work bench for the checks of touch and hold: pieces, joints and holes with no world about them. Hands set, press, tie and let go; the hold
// answers and things fall, as the world does it (world-build.md 5.3), but at once.
import { hold } from '../src/isle';
import { lies } from '../src/isle/fall';
import { pressed, touching } from '../src/isle/touch';
import type { Hole, Joint, Land, Piece, Pose, Sky, Touch, V3 } from '../src/isle/types';
import { mulberry32 } from '../src/core/math';
import { bits, placed } from '../src/isle/shape';
import { along, nearest, size, spin, sub } from '../src/isle/vec';
import { between, endOf, flat, rod, sky } from './isle-kit';

export function bench(land: Land) {
  const pieces: Piece[] = [], holes: Hole[] = []; let joints: Joint[] = [], next = 1;
  const join = (x: Piece, t: Touch): Joint => ({ id: `j${String(next++).padStart(3, '0')}`, kind: t.kind, a: x.id, b: t.with, p: t.p, n: t.n, tight: t.kind === 'earth' ? 0 : 1, ...(t.kind === 'earth' ? { deep: holes.find((h) => h.id === t.with)?.deep ?? 0.15 } : {}) });
  const b = {
    pieces, holes, get joints() { return joints; },
    dig(x: number, z: number, deep: number, r = 0.09) { const h: Hole = { id: `h${holes.length}`, p: [x, land.h(x, z), z], r, deep, loose: 0 }; holes.push(h); return h; },
    /** Offers x to a place. What it touches, or null. */
    set(x: Piece, want: Pose): Touch[] | null { const l = hold.lay(x, want, pieces.filter((p) => p !== x), holes, land); if (!l) return null; joints = joints.filter((j) => j.a !== x.id); x.at = { on: 'work', pose: l.pose }; if (!pieces.includes(x)) pieces.push(x); for (const t of l.touches) joints.push(join(x, t)); return l.touches; },
    tread() { for (const j of joints) if (j.kind === 'earth') j.tight = 1; },
    press(x: Piece, end: 0 | 1) { const p = pressed(x, end, land); if (!p) return false; x.at = { on: 'work', pose: p.pose }; joints.push({ ...join(x, p.touch), tight: 0.6, deep: 0.15 }); return true; },
    tie(x: Piece, y: Piece) { const t = touching(x, y); if (!t) return false; joints.push({ ...join(x, t), kind: 'tie', tight: 1 }); return true; },
    /** Who would fall. */
    would(air: Sky = sky()) { return hold.settle(pieces, joints, air).free; },
    /** Hands off: what falls falls, until nothing more does. How many times. */
    letGo(air: Sky = sky()) { const gone: string[][] = []; for (let i = 0; i < 12; i++) { const s = hold.settle(pieces, joints, air); joints = joints.filter((j) => !s.parted.includes(j.id)); if (!s.free.length) return gone; gone.push(s.free); const free = pieces.filter((p) => s.free.includes(p.id)), to = hold.fall(free, pieces.filter((p) => !free.includes(p)), land); joints = joints.filter((j) => !s.free.includes(j.a) && !s.free.includes(j.b)); for (const x of free) x.at = { on: lies(x, land, to[x.id].pose) ? 'ground' : 'work', pose: to[x.id].pose }; for (const x of free) if (x.at.on !== 'ground') for (const t of hold.lay(x, x.at.pose, pieces.filter((p) => p !== x), [], land)?.touches ?? []) joints.push(join(x, t)); } gone.push(['again and again']); return gone; },
    /** The least gust at the work it does not stand, m/s, from one side (60: none under that). */
    gust(from: number, hit = (free: string[]) => free.length > 0) { let lo = 0, hi = 60; if (hit(b.would(sky(0, from)))) return 0; if (!hit(b.would(sky(60, from)))) return 60; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (hit(b.would(sky(m, from)))) hi = m; else lo = m; } return hi; },
  };
  return b;
}

/** How deep the two sticks that are most in one another are in one another. */
export function into(pieces: readonly Piece[]): { by: number; who: string } {
  let by = 0, who = ''; const l = pieces.filter((p) => p.shape === 'rod').map((p) => ({ p, b: placed(bits(p), p.at.pose) }));
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) for (const a of l[i].b) for (const b of l[k].b) { const [s, t] = nearest(a.a, a.b, b.a, b.b), d = a.ra + (a.rb - a.ra) * s + b.ra + (b.rb - b.ra) * t - size(sub(along(a.a, sub(a.b, a.a), s), along(b.a, sub(b.b, b.a), t))); if (d > by) { by = d; who = `${l[i].p.id} in ${l[k].p.id}`; } } return { by, who };
}
/** A beach: a slope of 4 in 100 with ripples of a centimetre. */
export const beach: Land = { ...flat(), h: (x, z) => 1.6 + 0.04 * x + 0.012 * Math.sin(x * 5) * Math.cos(z * 4) };
export const leaves = (id: string, wet = false): Piece => ({ ...rod(id, [0, 0, 0], [0.6, 0, 0], 0.05), stuff: 'pandan-leaf', shape: 'bundle', d0: 0.5, d1: 0.04, mg: 1e6, water: wet ? 1e6 : 0, ends: ['raw', 'raw'] });
/** Two forked posts, a pole, ribs, leaves from the low side up, each set by a hand that misses by up to `err` m in every direction. High side at x = 0. */
export function leanTo(o: { h?: number; run?: number; ribs?: number; rows?: number; deep?: number; press?: boolean; tie?: boolean; wet?: boolean; err?: number; seed?: number; tread?: boolean; /** rad: how steep the leaves are held */ tilt?: number } = {}) {
  const { h = 0.9, run = 1.1, ribs = 6, rows = 3, deep = 0.35, err = 0 } = o, R = mulberry32(o.seed ?? 1), e = () => (R() * 2 - 1) * err, b = bench(beach), W = 1.4, few: string[] = []; const got = (id: string, t: Touch[] | null, n: number) => { if (!t || t.length < n) few.push(`${id}: ${t?.length ?? 'no place'}`); };
  const posts = [0, W].map((z, k) => { b.dig(0, z, deep); const L = h + deep, p = rod(`p${k}`, [0, 0, 0], [L, 0, 0], 0.06, { ends: ['broken', 'fork'] }), y = beach.h(0, z), w = between([e(), y + e(), z + e()], [e(), y + L, z + e()]); got(p.id, b.set(p, { p: w.p, q: spin(w.q, [0, Math.PI / 2, 0]) }), 1); return p; }); if (o.tread !== false) b.tread();
  const pole = rod('pole', [0, 0, 0], [W + 0.35, 0, 0], 0.05, { bend: 0.01 }), [A, B] = posts.map((p) => endOf(p, 1)); got('pole', b.set(pole, between([A[0] + e(), A[1] - 0.08 + e(), -0.17], [B[0] + e(), B[1] - 0.08 + e(), W + 0.17])), 2);
  const top = pole.at.pose.p[1] + 0.025, s = Math.hypot(h, run);
  for (let k = 0; k < ribs; k++) { const z = 0.05 + (W - 0.1) * k / (ribs - 1), r = rod(`r${k}`, [0, 0, 0], [s + 0.15, 0, 0], 0.032, { bend: 0.01 + 0.02 * R(), seed: k }); got(r.id, b.set(r, between([run + e(), beach.h(run, z) + 0.02 + e(), z + e()], [-0.1 + e(), top + 0.12 + e(), z + e()])), 2); if (o.press && !b.press(r, 0)) few.push(`${r.id} not pressed`); if (o.tie && !b.tie(r, pole)) few.push(`${r.id} not tied`); }
  for (let i = 0; i < rows; i++) for (let k = 0; k < 6; k++) { const d = 0.28 + i * (s - 0.6) / Math.max(1, rows - 1), z = 0.02 + (W - 0.04) * k / 5, l = leaves(`l${i}${k}`, o.wet), p: V3 = [run - run / s * d + e(), beach.h(run, z) + h / s * d + 0.08 + 0.02 * i + e(), z + e()]; got(l.id, b.set(l, { p, q: spin([0, 0, 0, 1], [0, 0, -(o.tilt ?? 0.6)]) }), 2); }
  return { b, posts, pole, few };
}
