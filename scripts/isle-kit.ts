// For the isle's checks (scripts/isle-*-check.ts): a flat land, pieces by their two ends, skies, the sums of the book, acts at random, a log played
// back. It goes through src/isle/index.ts, so the checks try whatever is in force there.
import type { Act, Door, Drive, Isle, Joint, Land, LogRow, Piece, Pose, Sky, V3, World } from '../src/isle/types';
import { STAND_IN } from '../src/isle';

export const flat = (o: { h?: number; soft?: number; water?: number } = {}): Land => ({ h: () => o.h ?? 0, soft: () => o.soft ?? 1, water: () => o.water ?? 0, blocks: () => null });
export const sky = (wind = 0, from = 0, rain = 0): Sky => ({ rainMmH: rain, windMs: wind, gustMs: wind, from, sun: [0, 1, 0] });

/* ---------- pieces ---------- */
const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
/** The pose of a rod whose end 0 is at a and end 1 at b. */
export function between(a: V3, b: V3): Pose {
  const u = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), w = 1 + u[0], q = w < 1e-6 ? [0, 0, 1, 0] : [0, -u[2], u[1], w], l = Math.hypot(...q);
  return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q: [q[0] / l, q[1] / l, q[2] / l, q[3] / l] };
}
export const turn = ([x, y, z, w]: Pose['q'], v: V3): V3 => {
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
export const endOf = (x: Piece, end: 0 | 1, pose = x.at.pose): V3 => { const u = turn(pose.q, [1, 0, 0]), t = (end ? 1 : -1) * x.len / 2; return [pose.p[0] + u[0] * t, pose.p[1] + u[1] * t, pose.p[2] + u[2] * t]; };
/** A rod of wood from a to b, d thick. */
export const rod = (id: string, a: V3, b: V3, d: number, more: Partial<Piece> = {}): Piece => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return { id, stuff: 'branch-wood', shape: 'rod', mg: Math.round(600 * Math.PI * d * d / 4 * len * 1e6), water: 0, len, d0: d, d1: d, bend: 0, ends: ['broken', 'broken'], seed: 1, from: 'check', at: { on: 'work', pose: between(a, b) }, ...more };
};
export const joint = (id: string, kind: Joint['kind'], a: string, b: Joint['b'], p: V3, n: V3 = [0, 1, 0], more: Partial<Joint> = {}): Joint => ({ id, kind, a, b, p, n, tight: 1, ...more });
/** Two forked posts `deep` in trodden sand and a pole in their forks (one: only one post). */
export function frame(o: { deep?: number; tight?: number; h?: number; wide?: number; one?: boolean; order?: (l: any[]) => any[] } = {}) {
  const h = o.h ?? 0.9, w = o.wide ?? 1.4, deep = o.deep ?? 0.35, zs = o.one ? [0] : [0, w], pieces: Piece[] = [rod('beam', [0, h, -0.15], [0, h, w + 0.15], 0.05)], joints: Joint[] = [];
  zs.forEach((z, i) => { pieces.push(rod(`post${i}`, [0, -deep, z], [0, h, z], 0.06, { ends: ['broken', 'fork'] })); joints.push(joint(`e${i}`, 'earth', `post${i}`, `hole${i}`, [0, 0, z], [0, 1, 0], { deep, tight: o.tight ?? 1 }), joint(`f${i}`, 'fork', 'beam', `post${i}`, [0, h, z])); });
  const mix = o.order ?? ((l: any[]) => l); return { pieces: mix(pieces) as Piece[], joints: mix(joints) as Joint[] };
}

/* ---------- the book ---------- */
/** What the pieces hold now, per stuff, whole milligrams (and the water in them). */
export function inPieces(isle: Readonly<Isle>) { const r: Record<string, number> = {}; for (const x of Object.values(isle.pieces)) { r[x.stuff] = (r[x.stuff] ?? 0) + x.mg; if (x.water) r.water = (r.water ?? 0) + x.water; } return r; }
/** '' or what does not balance: in the pieces = open + in - out; and every number a whole one. */
export function gap(isle: Readonly<Isle>): string {
  const want = { ...isle.book.open }, have = inPieces(isle);
  for (const f of isle.book.in) want[f.stuff] = (want[f.stuff] ?? 0) + f.mg; for (const f of isle.book.out) want[f.stuff] = (want[f.stuff] ?? 0) - f.mg;
  for (const x of Object.values(isle.pieces)) if (!Number.isInteger(x.mg) || !Number.isInteger(x.water) || x.mg < 0 || x.water < 0) return `${x.id} has ${x.mg} mg, water ${x.water}: not whole`;
  return [...new Set([...Object.keys(want), ...Object.keys(have)])].filter((k) => (want[k] ?? 0) !== (have[k] ?? 0)).map((k) => `${k}: ${have[k] ?? 0} mg there, the book says ${want[k] ?? 0}`).join('; ');
}

/* ---------- asking ---------- */
/** Every deed of the trial. */
export const DEEDS: readonly Act['do'][] = ['take', 'drag', 'set', 'raise', 'press', 'lie', 'up', 'let', 'drop', 'dig', 'pack', 'snap', 'cut', 'point', 'tie', 'undo', 'push', 'stop'];
/** An act by chance, out of what the one behind the door sees: mostly of things near, now and then of nothing. */
export function anyAct(door: Door, R: () => number): Act {
  const v = door.view(), me = v.me.p, pick = <T>(l: readonly T[]) => l[Math.floor(R() * l.length)], near = [...v.pieces].sort((a, b) => Math.hypot(a.at.pose.p[0] - me[0], a.at.pose.p[2] - me[2]) - Math.hypot(b.at.pose.p[0] - me[0], b.at.pose.p[2] - me[2])).slice(0, 5);
  const id = R() < 0.05 || !near.length ? 'nothing' : pick(near).id, other = near.length ? pick(near).id : 'nothing', end = (R() < 0.5 ? 0 : 1) as 0 | 1, d = R() * 0.9, a = R() * 6.28, x = me[0] + Math.sin(a) * d, z = me[2] + Math.cos(a) * d, g = v.ground(x, z).h, to: V3 = [x, g + R() * 1.1, z];
  const held = v.pieces.find((p) => p.id === v.me.hold), what = held && R() < 0.4 ? pick(['set', 'set', 'let', 'drop'] as const) : pick(DEEDS);
  switch (what) {
    case 'take': return { do: what, id }; case 'drag': return { do: what, id, end };
    case 'set': { const up = R() < 0.5, L = held?.len ?? 1, hole = v.holes[0]; return up && hole ? { do: what, pose: between([hole.p[0], hole.p[1] - hole.deep, hole.p[2]], [hole.p[0], hole.p[1] - hole.deep + L, hole.p[2]]), foot: hole.id } : { do: what, pose: between([x - L / 2, g + 0.05, z], [x + L / 2, g + 0.05 + R() * 0.5, z]) }; }
    case 'raise': return { do: what, id, end, to }; case 'press': return { do: what, id, end }; case 'dig': return { do: what, at: [x, g, z], deep: 0.1 + R() * 0.4 };
    case 'pack': return { do: what, hole: v.holes.length ? pick(v.holes).id : 'nothing' }; case 'snap': case 'cut': return { do: what, id, x: (R() - 0.5) * 2 }; case 'point': return { do: what, id, end };
    case 'tie': return { do: what, a: id, b: other }; case 'undo': return { do: what, joint: v.joints.length ? pick(v.joints).id : 'nothing' }; case 'push': return { do: what, id, way: [R() - 0.5, 0, R() - 0.5] };
    default: return { do: what };
  }
}
/** Where to wander to: mostly to one of the things lying about, so that a life at random stays among them. */
export function wander(door: Door, R: () => number) { const v = door.view(), q = v.pieces[Math.floor(R() * v.pieces.length)]; return q && R() < 0.8 ? Math.atan2(q.at.pose.p[0] - v.me.p[0], q.at.pose.p[2] - v.me.p[2]) : R() * 6.28; }
/** Lives `log` again (its rows of `was`, under the id `now`) from tick `from` on, `steps` steps long. */
export function replay(world: World, door: Door, log: readonly LogRow[], was: string, steps: number, first: Sky, from = 0) {
  let air = first, drive: Drive = { go: 0, pace: 0, keep: false }, i = 0;
  for (; i < log.length && log[i][0] < from; i++) { const w = log[i][2]; if (log[i][1] === '') air = w as Sky; else if (log[i][1] === was && !('do' in w)) drive = w as Drive; }
  for (let t = from; t < from + steps; t++) {
    for (; i < log.length && log[i][0] === t; i++) { const [, who, w] = log[i]; if (who === '') air = w as Sky; else if (who === was) { if ('do' in w) door.ask(w as Act); else drive = w as Drive; } }
    door.drive(drive); world.step(air);
  }
}

/* ---------- saying ---------- */
let bad = 0;
export const check = (what: string, ok: boolean, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); };
export function end(): never { const s = Object.entries(STAND_IN).filter(([, on]) => on).map(([k]) => k); if (s.length) console.log(`(a stand-in is in force for: ${s.join(', ')}. What passes with it proves nothing yet.)`); console.log(bad ? `FAIL: ${bad}` : 'PASS'); process.exit(bad ? 1 : 0); }
