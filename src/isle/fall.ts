// Where a piece goes that nothing holds: said at once, for the picture to play. A standing one goes over about its foot, the way it leans; what has
// nothing under one end goes down with that end and may stay hanging by the other; it stops on what it meets. Lowest first, leaves last, each on what
// has fallen before it. Without friction: what slides, slides down. A way to go that nobody chose (a post dead upright) is the piece's own, by its seed.
import { dropFlat } from './flat';
import { bits, endAt, half, isRod, wayOf } from './shape';
import { lay, least, now, type Row, things } from './touch';
import type { Land, Piece, PieceId, Pose, V3 } from './types';
import { add, along, clamp, mul, size, spin, sub, swing, turn, unit, UP } from './vec';

const STEP = 0.02;
/** Turned over about its foot until it lies or meets something. */
function topple(x: Piece, pose: Pose, rest: readonly Piece[], land: Land): Pose {
  const w = wayOf(pose); if (Math.abs(w[1]) < 0.55) return pose; const end = w[1] > 0 ? 0 : 1, way = end ? mul(w, -1) : w, f = endAt(x, end, pose), g = land.h(f[0], f[2]), high = f[1] - g; if (high > 0.1) return pose;
  const t = Math.max(0, -high) / way[1], at: V3 = [f[0] + way[0] * t, g, f[2] + way[2] * t], flat = Math.hypot(way[0], way[2]), a = flat > 0.01 ? Math.atan2(way[0], way[2]) : (x.seed * 2.399963) % (2 * Math.PI), to: V3 = [Math.sin(a), 0, Math.cos(a)], local = bits(x), r = half(x, end ? x.len / 2 : -x.len / 2);
  let got = pose; for (let lean = Math.acos(clamp(way[1], -1, 1)); ; lean += 0.06) {
    const l = Math.min(lean, Math.PI / 2 - 0.02), u = add(mul(UP, Math.cos(l)), mul(to, Math.sin(l))), q = swing(pose.q, way, u), p = add(along(at, UP, r * Math.sin(l) + 0.002), mul(u, x.len / 2)), next = { p, q }, n = now(local, next);
    if (things(x, next, rest, land, 0.05).some((v) => !v.soft && v.rows(n).some((s) => s.g < -0.01))) return got; got = next; if (l < lean) return got;
  }
}
/** Let down by small steps, out of whatever it meets, until it goes no lower. */
function sink(x: Piece, pose: Pose, rest: readonly Piece[], land: Land): Pose {
  const local = bits(x); let all = things(x, pose, rest, land, 0.6), since = 0, low = pose.p[1], still = 0;
  for (let i = 0; i < 600; i++) {
    let next: Pose = { p: along(pose.p, UP, -STEP), q: pose.q };
    for (let k = 0; k < 8; k++) { const n = now(local, next), rows: Row[] = []; for (const t of all) if (!t.soft) for (const r of t.rows(n)) if (r.g < -2e-4) rows.push(r); if (!rows.length) break; const d = least(rows, next.p, x.len); next = { p: add(next.p, d.t), q: spin(next.q, d.w) }; }
    since += size(sub(next.p, pose.p)) + STEP / 2; pose = next; if (since > 0.25) { all = things(x, pose, rest, land, 0.6); since = 0; }
    if (pose.p[1] < low - 4e-4) { low = pose.p[1]; still = 0; } else if (++still > 12) break;
  }
  return pose;
}
/** Steps it takes: a free fall of its farther end, and as long again for going over. */
const time = (x: Piece, a: Pose, b: Pose) => { const d = isRod(x) ? Math.max(...([0, 1] as const).map((e) => endAt(x, e, a)[1] - endAt(x, e, b)[1])) : a.p[1] - b.p[1]; return clamp(Math.round(20 * 1.5 * Math.sqrt(2 * Math.max(0, d) / 9.81)), 5, 50); };

export function fall(free: readonly Piece[], rest: readonly Piece[], land: Land): Record<PieceId, { pose: Pose; ticks: number }> {
  const out: Record<PieceId, { pose: Pose; ticks: number }> = {}, lie = rest.filter((x) => !free.some((f) => f.id === x.id)), low = (x: Piece) => (isRod(x) ? Math.min(endAt(x, 0)[1], endAt(x, 1)[1]) : x.at.pose.p[1]);
  for (const x of [...free].sort((a, b) => +isRod(b) - +isRod(a) || low(a) - low(b) || (a.id < b.id ? -1 : 1))) {
    const was = x.at.pose; let pose = was;
    if (isRod(x)) { pose = sink(x, topple(x, was, lie, land), lie, land); pose = lay(x, pose, lie, [], land)?.pose ?? pose; }
    else pose = slip(x, was, lie, land);
    out[x.id] = { pose, ticks: time(x, was, pose) }; lie.push({ ...x, at: { on: 'ground', pose } });
  }
  return out;
}
/** A flat thing: down; and if it would lie on a slope too steep for it or on one side only, off that way and down again. */
function slip(x: Piece, was: Pose, lie: readonly Piece[], land: Land): Pose {
  let at = was; for (let i = 0; i < 24; i++) {
    const got = dropFlat(x, at, lie, land, 99); if (!got) return at; const n = turn(got.pose.q, UP), c = got.touches.reduce<V3>((s, t) => add(s, mul(t.p, 1 / got.touches.length)), [0, 0, 0]), ground = got.touches.every((t) => t.with === 'ground');
    if (ground || (got.touches.length > 2 && n[1] > 0.92)) return got.pose;   // (23 degrees: what slid once slides on till it is flatter than that)
    const d = got.touches.length > 2 ? n : sub(got.pose.p, c), a = Math.hypot(d[0], d[2]) > 0.01 ? Math.atan2(d[0], d[2]) : (x.seed * 2.399963) % (2 * Math.PI); at = { p: add(got.pose.p, [Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12]), q: swing(got.pose.q, n, unit([n[0], n[1] + 0.3, n[2]])) };
  }
  const g = land.h(at.p[0], at.p[2]); return dropFlat(x, { p: [at.p[0], g + 0.05, at.p[2]], q: [0, 0, 0, 1] }, lie, land, 99)?.pose ?? at;
}

/** Whether a fallen piece has come to rest in `pose`: it lies on the ground or low on what lies there; or falling went nowhere (let down without
 *  friction it stays: that is rest). Such a piece is `on: 'ground'` and has no joints, and settle takes it as lying. */
export function lies(x: Piece, land: Land, pose: Pose): boolean {
  if (size(sub(pose.p, x.at.pose.p)) < 0.02 && (!isRod(x) || size(sub(endAt(x, 1, pose), endAt(x, 1))) < 0.03)) return true;
  const low = (p: V3, most: number) => p[1] - land.h(p[0], p[2]) < most; return isRod(x) ? low(endAt(x, 0, pose), 0.12) && low(endAt(x, 1, pose), 0.12) : low(pose.p, 0.25) && turn(pose.q, UP)[1] > 0.85;
}
/** When something was taken from a heap: those that lay on it (and have no joints) come down to where they now lie. */
export function slump(lying: readonly Piece[], rest: readonly Piece[], land: Land): Record<PieceId, { pose: Pose; ticks: number }> {
  const out: Record<PieceId, { pose: Pose; ticks: number }> = {}; let all = [...rest, ...lying];
  for (const x of [...lying].sort((a, b) => a.at.pose.p[1] - b.at.pose.p[1] || (a.id < b.id ? -1 : 1))) { const got = fall([x], all, land)[x.id]; if (size(sub(got.pose.p, x.at.pose.p)) < 0.015 || got.pose.p[1] > x.at.pose.p[1] - 0.005) continue; out[x.id] = got; all = all.map((o) => (o.id === x.id ? { ...o, at: { ...o.at, pose: got.pose } } : o)); }
  return out;
}
