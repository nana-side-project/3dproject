// Where a piece comes to lie when a hand offers it to a place. The hand may be rough: whatever it would touch within 0.10 m it is brought to touch,
// nearest first, by the smallest shift and turn; what it would go into pushes it out. It never hangs in the air, and nobody is told if it will stay.
// Rods here; flat things and stones in flat.ts. The form of every piece: shape.ts.
import { dropFlat } from './flat';
import { type Bit, bits, box, fork, half, crook, isRod, placed, SPREAD, wayOf } from './shape';
import type { Hole, Land, Piece, Pose, Touch, V3 } from './types';
import { add, along, clamp, cross, dot, mul, nearest, roundPose, size, spin, sub, turn, unit, UP } from './vec';

export const NEAR = 0.1;                         // m: what a hand finds by itself
const FORK_NEAR = 0.13, THIRD = 0.03, AWAY = 0.3;   // a fork draws a little farther; once it lies on two things others draw less; no end is moved farther than this
const SKIN = 0.003;

/** To be brought to nothing: g, how far `at` (on the piece) is from it along n; n pushes the piece away from the thing. */
export interface Row { at: V3; n: V3; g: number }
interface Now { pose: Pose; way: V3; bits: Bit[] }
/** Something it may touch. rows: what has to be nothing for it to touch; soft: it draws but does not push out (a fork's seat, a hole). */
interface Thing { key: string; of?: string; draws: number; soft?: true; rows(n: Now): Row[]; touch(n: Now): Touch | null }

export const now = (local: readonly Bit[], pose: Pose): Now => ({ pose, way: wayOf(pose), bits: placed(local, pose) });
const off = (rows: readonly Row[]) => { let m = 0; for (const r of rows) m += r.g * r.g; return Math.sqrt(m); };

/* ---------- the things ---------- */
/** Points along a rod's half, the outermost first. */
const marks = (x: Piece, k: 0 | 1, n = 7) => Array.from({ length: n }, (_, i) => (k ? 1 : -1) * x.len / 2 * (1 - i / (n - 0.5)));
export const onLine = (x: Piece, pose: Pose, s: number): V3 => add(pose.p, turn(pose.q, [s, 0, crook(x, s)]));
/** The ground, under one half of it: so a lying rod gets a touch near each end. */
function ground(x: Piece, k: 0 | 1, land: Land, but?: Hole): Thing {
  const list = marks(x, k), f = fork(x, k);
  const low = (n: Now) => {   // (sand gives a centimetre: of points nearly as low the outermost bears, or a stick would balance on every ripple)
    const flat = Math.sqrt(Math.max(0, 1 - n.way[1] ** 2)), got: { g: number; p: V3; lie: number }[] = []; let m = Infinity;
    const ask = (c: V3, r: number) => { if (but && Math.hypot(c[0] - but.p[0], c[2] - but.p[2]) < but.r + 0.02) return; const g = c[1] - r * flat - land.h(c[0], c[2]); m = Math.min(m, g); got.push({ g, p: c, lie: r * flat }); };
    if (f) { const [a, b] = n.bits.filter((b) => b.prong !== undefined && (b.sb > 0) === !!k); if (Math.abs(a.b[1] - b.b[1]) < 0.04) ask(mul(add(a.b, b.b), 0.5), f.r); else { ask(a.b, f.r); ask(b.b, f.r); } }   // (lying flat, a fork bears on both its tips)
    for (const s of list) ask(onLine(x, n.pose, s), half(x, s));
    return got.find((v) => v.g <= m + 0.008) ?? { g: Infinity, p: n.pose.p, lie: 0 };
  };
  return { key: `ground${k}`, draws: NEAR, rows: (n) => { const l = low(n); return Number.isFinite(l.g) ? [{ at: l.p, n: UP, g: l.g }] : []; }, touch: (n) => { const l = low(n); return { p: [l.p[0], l.p[1] - l.lie, l.p[2]], n: UP, with: 'ground', kind: 'rest' }; } };
}
/** Another rod: where the two come nearest. half: only the part of x on that side of its middle (rods lying side by side touch twice). */
function rod(x: Piece, o: Piece, part: 0 | 1 | null): Thing {
  const other = placed(bits(o), o.at.pose), ow = wayOf(o.at.pose);
  const best = (n: Now) => {
    let g = Infinity, a: V3 = n.pose.p, b: V3 = a, rb = 0, m: V3 = UP;
    for (const p of n.bits) {
      let A = p.a, B = p.b, ra = p.ra, rz = p.rb;
      if (part !== null) { if (part ? p.sb <= 0 : p.sa >= 0) continue; if (p.sa < 0 && p.sb > 0) { const t = -p.sa / (p.sb - p.sa), c = along(A, sub(B, A), t), r = ra + (rz - ra) * t; if (part) { A = c; ra = r; } else { B = c; rz = r; } } }
      for (const q of other) {
        let [s, t] = nearest(A, B, q.a, q.b);
        if (part !== null) { const w = sub(B, A), far = part ? 1 : 0, L = dot(sub(q.b, q.a), sub(q.b, q.a)), tt = clamp(dot(sub(along(A, w, far), q.a), sub(q.b, q.a)) / L, 0, 1), c = along(q.a, sub(q.b, q.a), tt), ss = clamp(dot(sub(c, A), w) / (dot(w, w) || 1), 0, 1); const d0 = size(sub(along(A, w, s), along(q.a, sub(q.b, q.a), t))), d1 = size(sub(along(A, w, ss), c)); if (d1 < d0 + 0.02) { s = ss; t = tt; } }
        const pa = along(A, sub(B, A), s), pb = along(q.a, sub(q.b, q.a), t), r1 = ra + (rz - ra) * s, r2 = q.ra + (q.rb - q.ra) * t, d = sub(pa, pb), l = size(d), v = l - r1 - r2;
        if (v < g - 1e-6) { g = v; a = pa; b = pb; rb = r2; m = l > 1e-4 ? mul(d, 1 / l) : up(unit(cross(n.way, ow))); }
      }
    }
    return { g, a, b, rb, m };
  };
  return { key: `rod ${o.id} ${part ?? ''}`, of: o.id, draws: NEAR, rows: (n) => { const l = best(n); return Number.isFinite(l.g) ? [{ at: l.a, n: l.m, g: l.g }] : []; }, touch: (n) => { const l = best(n); return Number.isFinite(l.g) ? { p: along(l.b, l.m, l.rb), n: l.m, with: o.id, kind: 'rest' } : null; } };
}
const up = (v: V3): V3 => (v[1] < 0 ? mul(v, -1) : v);

/** A fork where it stands: its bottom, the way it opens, the way across, its two prongs. */
function forkAt(x: Piece, end: 0 | 1, pose: Pose) {
  const f = fork(x, end)!, w = wayOf(pose), k = end ? w : mul(w, -1), s = (end ? 1 : -1) * (x.len / 2 - f.deep), t = turn(pose.q, [0, 0, 1]);
  return { ...f, k, t, c: onLine(x, pose, s), u: [-1, 1].map((i) => add(mul(k, Math.cos(SPREAD)), mul(t, i * Math.sin(SPREAD)))) };
}
/** Where in a fork the middle line of a pole r thick, going the way b, comes to lie; null if it does not go in. */
function seat(f: ReturnType<typeof forkAt>, r: number, b: V3): V3 | null {
  const R = r + f.r, m = f.u.map((u) => { const c = unit(cross(b, u)); return dot(c, f.k) < 0 ? mul(c, -1) : c; }), [a, c] = m.map((v) => [dot(v, f.k), dot(v, f.t)]), D = a[0] * c[1] - a[1] * c[0]; if (Math.abs(D) < 0.05) return null;
  const h = R * (c[1] - a[1]) / D, s = R * (a[0] - c[0]) / D; return h > 0 && h <= f.deep * 1.05 && Math.abs(s) < f.deep * 0.5 ? add(f.c, add(mul(f.k, h), mul(f.t, s))) : null;
}
const STEEP = 0.64;   // (cos 50: a fork that leans more holds nothing up)
/** The seat of another's fork for x, and of x's own fork for another (a prop). */
function seats(x: Piece, o: Piece): Thing[] {
  const out: Thing[] = [];
  for (const end of [0, 1] as const) {
    if (fork(o, end)) {
      const f = forkAt(o, end, o.at.pose); if (f.k[1] > STEEP) {
        const at = (n: Now) => {   // (the bit of x nearest to the fork, then the seat for a pole going that way)
          let got: { q: V3; s: number; b: V3; over: number } | null = null, d = Infinity; const mid = along(f.c, f.k, f.deep * 0.5);
          for (const p of n.bits) { if (p.prong !== undefined) continue; const w = sub(p.b, p.a), L = size(w), t0 = dot(sub(mid, p.a), w) / (L * L), t = clamp(t0, 0, 1), q = along(p.a, w, t), v = size(sub(q, mid)); if (v < d - 1e-6) { d = v; got = { q, s: p.sa + (p.sb - p.sa) * t, b: mul(w, 1 / L), over: 0 }; } }
          if (!got) return null; const P = seat(f, half(x, got.s), got.b); if (!P) return null;
          const a = dot(sub(P, got.q), got.b), s = clamp(got.s + a, -x.len / 2 + 0.03, x.len / 2 - 0.03); return { P, q: along(got.q, got.b, s - got.s), b: got.b, over: a - (s - got.s), r: half(x, s) };
        };
        out.push({ key: `fork ${o.id}`, of: o.id, draws: FORK_NEAR, soft: true, rows: (n) => { const l = at(n); if (!l) return []; const d = sub(l.q, l.P); return [{ at: l.q, n: f.k, g: dot(d, f.k) }, { at: l.q, n: f.t, g: dot(d, f.t) }, ...(Math.abs(l.over) > 1e-6 ? [{ at: l.q, n: l.b, g: -l.over }] : [])]; },
          touch: (n) => { const l = at(n); return l && { p: along(l.P, f.k, -l.r), n: f.k, with: o.id, kind: 'fork' }; } });
      }
    }
    if (fork(x, end)) {
      const other = placed(bits(o), o.at.pose).filter((b) => b.prong === undefined);
      const at = (n: Now) => {
        const f = forkAt(x, end, n.pose); if (f.k[1] < STEEP) return null; const mid = along(f.c, f.k, f.deep * 0.5); let d = Infinity, got: { P: V3; q: V3; r: number } | null = null;
        for (const p of other) { const w = sub(p.b, p.a), t = clamp(dot(sub(mid, p.a), w) / dot(w, w), 0, 1), r = p.ra + (p.rb - p.ra) * t, q = along(p.a, w, t), v = size(sub(q, mid)); if (v >= d) continue; const P = seat(f, r, unit(w)); if (!P) continue; d = v; got = { P, q: along(p.a, w, clamp(dot(sub(P, p.a), w) / dot(w, w), 0, 1)), r }; }
        return got && { ...got, f };
      };
      out.push({ key: `prop ${o.id}`, of: o.id, draws: FORK_NEAR, soft: true, rows: (n) => { const l = at(n); if (!l) return []; const d = sub(l.P, l.q); return [{ at: l.P, n: l.f.k, g: dot(d, l.f.k) }, { at: l.P, n: l.f.t, g: dot(d, l.f.t) }]; }, touch: (n) => { const l = at(n); return l && { p: along(l.q, l.f.k, -l.r), n: mul(l.f.k, -1), with: o.id, kind: 'fork' }; } });
    }
  }
  return out;
}
/** Something flat (leaves, a stone): x lies over it or under it. Leaves give way to half their thickness. */
function flatThing(x: Piece, o: Piece, k: 0 | 1, above: boolean): Thing {
  const [lx, ly, lz] = box(o), { p, q } = o.at.pose, inv: Pose['q'] = [-q[0], -q[1], -q[2], q[3]], m = mul(turn(q, UP), above ? 1 : -1), deep = ly / 2 * (o.shape === 'bundle' ? 0.5 : 1);
  const best = (n: Now) => { let g = Infinity, at = n.pose.p, r = 0; for (const s of marks(x, k, 9)) { const c = onLine(x, n.pose, s), v = turn(inv, sub(c, p)); if (Math.abs(v[0]) > lx / 2 || Math.abs(v[2]) > lz / 2) continue; const e = dot(sub(c, p), m) - deep - half(x, s); if (e < g - 1e-4) { g = e; at = c; r = half(x, s); } } return { g, at, r }; };
  return { key: `flat ${o.id} ${k}`, draws: NEAR, rows: (n) => { const l = best(n); return Number.isFinite(l.g) ? [{ at: l.at, n: m, g: l.g }] : []; }, touch: (n) => { const l = best(n); return Number.isFinite(l.g) ? { p: along(l.at, m, -l.r), n: m, with: o.id, kind: 'rest' } : null; } };
}
/** What was there before: trunks, rocks, old posts, as the land tells of them: upright rounds with a top. */
function fixed(x: Piece, land: Land, pose: Pose): Thing[] {
  const got = new Map<string, { x: number; z: number; r: number; y1: number }>(), list = [...marks(x, 0, 5), ...marks(x, 1, 5)];
  for (const s of list) { const c = onLine(x, pose, s), b = land.blocks(c[0], c[2], half(x, s) + NEAR * 2, c[1] - NEAR * 2, c[1] + NEAR * 2, 0); if (b) got.set(`${b.x.toFixed(2)},${b.z.toFixed(2)}`, b); }
  return [...got].map(([name, b]): Thing => {
    const best = (n: Now) => {
      let g = Infinity, at = n.pose.p, m: V3 = UP, r = 0; const flat = Math.sqrt(Math.max(0, 1 - n.way[1] ** 2));
      for (const s of [...marks(x, 0, 12), ...marks(x, 1, 12)]) { const c = onLine(x, n.pose, s), rr = half(x, s), dx = c[0] - b.x, dz = c[2] - b.z, d = Math.hypot(dx, dz) || 1e-6, over = c[1] - rr * flat - b.y1, side = d - b.r - rr, top = d < b.r && over > side, v = top ? over : c[1] > b.y1 + rr ? Infinity : side; if (v < g - 1e-5) { g = v; at = c; r = top ? rr * flat : rr; m = top ? UP : [dx / d, 0, dz / d]; } }
      return { g, at, m, r };
    };
    return { key: `fixed ${name}`, draws: NEAR, rows: (n) => { const l = best(n); return Number.isFinite(l.g) ? [{ at: l.at, n: l.m, g: l.g }] : []; }, touch: (n) => { const l = best(n); return Number.isFinite(l.g) ? { p: along(l.at, l.m, -l.r), n: l.m, with: `fixed:${name}`, kind: 'rest' } : null; } };
  });
}

/* ---------- bringing it there ---------- */
/** The least shift and turn (a turn costs as much as its ends travel) that undoes every row at once. */
export function least(rows: readonly Row[], c: V3, L: number): { t: V3; w: V3 } {
  const n = rows.length, J = rows.map((r) => [...r.n, ...cross(sub(r.at, c), r.n)]), W = [1, 1, 1, 1, 1, 1].map((v, i) => (i < 3 ? v : 1 / (0.5 * L * L + 0.01)));
  const A = J.map((a, i) => [...J.map((b, k) => a.reduce((s, v, d) => s + v * b[d] * W[d], 0) + (i === k ? 1e-5 : 0)), -rows[i].g]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let d = i; d <= n; d++) A[k][d] -= f * A[i][d]; } }
  const y = Array<number>(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let d = i + 1; d < n; d++) s -= A[i][d] * y[d]; y[i] = s / A[i][i]; }
  const v = [0, 0, 0, 0, 0, 0]; for (let d = 0; d < 6; d++) for (let i = 0; i < n; i++) v[d] += W[d] * J[i][d] * y[i];
  const cut = (a: V3, most: number): V3 => { const l = size(a); return l > most ? mul(a, most / l) : a; }; return { t: cut([v[0], v[1], v[2]], 0.15), w: cut([v[3], v[4], v[5]], 0.35) };
}
/** From `pose` on until it touches all of `touch` and is in none of `all` (going into a fork, its prongs do not push it back out; lay() looks at the end); null if that cannot be. */
function bring(x: Piece, local: readonly Bit[], pose: Pose, touch: readonly Thing[], all: readonly Thing[]): Pose | null {
  for (let i = 0; i < 24; i++) {
    const n = now(local, pose), rows: Row[] = []; let worst = 0;
    for (const t of touch) { const r = t.rows(n); if (!r.length) return null; for (const q of r) { rows.push(q); worst = Math.max(worst, Math.abs(q.g) * 4); } }
    for (const t of all) if (!t.soft && !touch.includes(t) && !touch.some((s) => s.soft && s.of && s.of === t.of)) for (const q of t.rows(n)) if (q.g < -0.0004) { rows.push(q); worst = Math.max(worst, -q.g); }
    if (worst < SKIN * 0.7) return pose; const d = least(rows, pose.p, x.len); pose = { p: add(pose.p, d.t), q: spin(pose.q, d.w) };
  }
  return null;
}
const moved = (x: Piece, a: Pose, b: Pose) => Math.max(...[-1, 1].map((k) => size(sub(onLine(x, a, k * x.len / 2), onLine(x, b, k * x.len / 2)))));
/** Everything near x in this pose that it may touch. */
export function things(x: Piece, pose: Pose, near: readonly Piece[], land: Land, reach = 0.35, but?: Hole): Thing[] {
  const w = wayOf(pose), out = [ground(x, 0, land, but), ground(x, 1, land, but)], a = along(pose.p, w, -x.len / 2), b = along(pose.p, w, x.len / 2);
  for (const o of near) {
    if (o.id === x.id || o.at.on === 'held') continue;
    if (isRod(o)) {
      const ow = wayOf(o.at.pose), c = along(o.at.pose.p, ow, -o.len / 2), d = along(o.at.pose.p, ow, o.len / 2), [s, t] = nearest(a, b, c, d), gap = size(sub(along(a, sub(b, a), s), along(c, sub(d, c), t)));
      if (gap > reach + (x.d0 + o.d0) / 2 + Math.abs(x.bend) * x.len + Math.abs(o.bend) * o.len) continue;
      if (Math.abs(dot(w, ow)) > 0.96) out.push(rod(x, o, 0), rod(x, o, 1)); else out.push(rod(x, o, null)); out.push(...seats(x, o));
    } else { const [lx, , lz] = box(o), t = clamp(dot(sub(o.at.pose.p, pose.p), w), -x.len / 2, x.len / 2), c = along(pose.p, w, t); if (size(sub(c, o.at.pose.p)) > reach + Math.hypot(lx, lz) / 2) continue; const above = dot(sub(c, o.at.pose.p), turn(o.at.pose.q, UP)) > -0.01; out.push(flatThing(x, o, 0, above), flatThing(x, o, 1, above)); }
  }
  return [...out, ...fixed(x, land, pose)];
}
/** One way of taking the offer: nearest things first, each kept only if all that came before still touch. */
function offer(x: Piece, local: readonly Bit[], from: Pose, all: readonly Thing[], first: Thing[] = [], eager = true): { pose: Pose; held: Thing[] } | null {
  const ends = first.length > 0, start = now(local, from), held = [...first]; let pose = first.length ? bring(x, local, from, first, all) : from; if (!pose) return null;
  // (what bears it from below first; what it would only lean against from the side, or a rod lying alongside, draws it little once something bears it)
  const list = all.filter((t) => !held.includes(t)).flatMap((t) => { const r = t.rows(start), g = off(r), side = !t.soft && r.length > 0 && Math.abs(r[0].n[1]) < 0.35; return r.length && g < (t.soft ? t.draws : 0.35) ? [{ t, side, by: g - (eager && t.soft ? 0.1 : 0) + (side ? 0.1 : 0) }] : []; }).sort((a, b) => a.by - b.by || (a.t.key < b.t.key ? -1 : 1));
  for (const { t, side } of list) {
    const r = t.rows(now(local, pose)), g = off(r); if (!r.length || (r.some((q) => q.g > 0) && g > (!t.soft && (held.length >= 2 || (side && held.length)) ? (side ? 0.01 : THIRD) : t.draws)) || held.length >= 4) continue;
    const next: Pose | null = bring(x, local, pose, [...held, t], all); if (next && (ends || moved(x, from, next) <= AWAY)) { pose = next; held.push(t); }
  }
  return held.length ? { pose, held } : null;
}
/** A hole for the foot of a rod that stands more or less upright: the foot goes to the bottom, in the middle. Within 6 degrees of plumb it is held plumb. */
function foot(x: Piece, want: Pose, holes: readonly Hole[], land: Land): { hole: Hole; pose: Pose; pin: Thing; end: 0 | 1 } | null {
  const w = wayOf(want); if (Math.abs(w[1]) < 0.7) return null; const end = w[1] > 0 ? 0 : 1, up1 = end ? mul(w, -1) : w, f = onLine(x, want, (end ? 1 : -1) * x.len / 2), r = (end ? x.d1 : x.d0) / 2; let best: Hole | null = null, d = Infinity;
  for (const h of holes) { const v = Math.hypot(f[0] - h.p[0], f[2] - h.p[2]); if (v < h.r + NEAR && v < d && r <= h.r && f[1] < h.p[1] + 0.3 && h.deep > 0.02) { d = v; best = h; } }
  if (!best) return null; const h = best, bottom: V3 = [h.p[0], h.p[1] - h.deep, h.p[2]], flat = Math.hypot(up1[0], up1[2]), most = Math.min(0.5, Math.atan((h.r - r) / h.deep)), is = Math.atan2(flat, up1[1]), lean = is < 0.105 ? 0 : Math.min(is, most);
  const to: V3 = flat < 1e-6 || !lean ? UP : [up1[0] / flat * Math.sin(lean), Math.cos(lean), up1[2] / flat * Math.sin(lean)], t = cross(up1, to), a = Math.atan2(size(t), dot(up1, to)), q = a < 1e-9 ? want.q : spin(want.q, mul(unit(t), a));
  const p = sub(bottom, turn(q, [(end ? 1 : -1) * x.len / 2, 0, 0]));
  const pin: Thing = { key: `hole ${h.id}`, draws: 9, soft: true, rows: (n) => { const at = onLine(x, n.pose, (end ? 1 : -1) * x.len / 2), e = sub(at, bottom); return ([[1, 0, 0], UP, [0, 0, 1]] as V3[]).map((m, i) => ({ at, n: m, g: e[i] })); },
    touch: (n) => { const k = end ? mul(n.way, -1) : n.way, at = onLine(x, n.pose, (end ? 1 : -1) * x.len / 2); return { p: along(at, k, h.deep / Math.max(0.5, k[1])), n: k, with: h.id, kind: 'earth' }; } };
  return { hole: h, pose: { p, q }, pin, end };
}
/** If the fork of a standing post would not take a straight pole to its nearest neighbour's fork, it is turned to it: a hand would. */
function face(x: Piece, pose: Pose, near: readonly Piece[]): Pose {
  const w = wayOf(pose), end = w[1] > 0 ? 1 : 0; if (Math.abs(w[1]) < 0.9 || !fork(x, end)) return pose; const tip = onLine(x, pose, (end ? 1 : -1) * x.len / 2); let to: V3 | null = null, d = 3.5;
  for (const o of near) for (const e of [0, 1] as const) { if (o.id === x.id || !fork(o, e) || o.at.on === 'held') continue; const k = wayOf(o.at.pose)[1] * (e ? 1 : -1), v = sub(onLine(o, o.at.pose, (e ? 1 : -1) * o.len / 2), tip), l = Math.hypot(v[0], v[2]); if (k > 0.9 && l > 0.5 && l < d) { d = l; to = [v[0] / l, 0, v[2] / l]; } }
  if (!to) return pose; let y = turn(pose.q, UP); y = unit([y[0], 0, y[2]]); if (dot(y, to) < 0) y = mul(y, -1); const a = Math.atan2(cross(y, to)[1], dot(y, to)); return Math.abs(a) < 0.6 ? pose : { p: pose.p, q: spin(pose.q, [0, a, 0]) };
}
export function lay(x: Piece, want: Pose, near: readonly Piece[], holes: readonly Hole[], land: Land): { pose: Pose; touches: Touch[] } | null {
  if (!isRod(x)) return dropFlat(x, want, near, land);
  const local = bits(x), end = (pose: Pose, all: readonly Thing[], extra: readonly Thing[] = []) => {   // (what it touches is asked again of what is kept)
    const kept = roundPose(pose), n = now(local, kept), touches = [...extra, ...all.filter((t) => !extra.includes(t) && !(t.soft && t.key.startsWith('hole')))].filter((t) => { const r = t.rows(n); return r.length > 0 && r.every((q) => Math.abs(q.g) < SKIN); }).map((t) => t.touch(n)).filter((t): t is Touch => !!t);
    const seated = new Set(touches.filter((t) => t.kind === 'fork').map((t) => t.with));   // (in a fork it touches the prongs as well: once is enough)
    return { pose: kept, touches: touches.filter((t) => t.kind !== 'rest' || !seated.has(t.with)).map((t) => ({ ...t, p: [r3(t.p[0]), r3(t.p[1]), r3(t.p[2])] as V3, n: [r3(t.n[0]), r3(t.n[1]), r3(t.n[2])] as V3 })) };
  };
  const pit = foot(x, want, holes, land);
  if (pit) { const at = face(x, pit.pose, near), all = things(x, at, near, land, 0.35, pit.hole), got = offer(x, local, at, all, [pit.pin]); if (got) return end(got.pose, [pit.pin, ...all], [pit.pin]); }
  { const all = things(x, want, near, land), n = now(local, want); if (!all.some((t) => { const r = t.rows(n), g = off(r); return t.soft ? r.length > 0 && g > SKIN && g < t.draws : r.some((q) => q.g < -SKIN * 2); })) { const as = end(want, all); if (as.touches.length > 1) return as; } }   // (it lies well as offered, and no fork is near that would bear it better: so it stays)
  const sunk = [ground(x, 0, land), ground(x, 1, land)], dry = bring(x, local, face(x, want, near), [], sunk); if (!dry) return null;
  let best: { pose: Pose; all: Thing[]; cost: number; good: boolean } | null = null;
  for (const lift of [0, 0.06, 0.12]) {
    const from: Pose = { p: along(dry.p, UP, lift), q: dry.q }, all = things(x, from, near, land);
    for (const eager of all.some((t) => t.soft) ? [true, false] : [false]) {   // (a fork first and then what else it meets, or the nearest first: whichever bears it better)
      const got = offer(x, local, from, all, [], eager); if (!got) continue; const n = now(local, got.pose), far = moved(x, dry, got.pose);
      if (far > AWAY || all.some((t) => !t.soft && t.rows(n).some((q) => q.g < -SKIN * 2))) continue;
      const under = got.held.some((t) => t.touch(n)!.n[1] < -0.05 && !t.key.startsWith('prop')), cost = far + (under ? 0.15 : 0) - (got.held.length > 1 ? 0.12 : 0) - got.held.filter((t) => t.soft).length * 0.1;   // (rather over a thing than pushed up against it from below; rather on two than on one)
      if (!best || cost < best.cost - 1e-6) best = { pose: got.pose, all, cost, good: !under };
    }
    if (best?.good) break;
  }
  if (!best) return null; const got = end(best.pose, best.all); return got.touches.length ? got : null;
}
const r3 = (v: number) => Math.round(v * 1000) / 1000 + 0;

/** Whether two pieces as they lie touch, and where: for tying. The gap may be a cord's thickness or two. */
export function touching(a: Piece, b: Piece, most = 0.02): Touch | null {
  if (!isRod(a)) { if (!isRod(b)) return null; const t = touching(b, a, most); return t && { ...t, n: mul(t.n, -1), with: b.id }; }
  const n = now(bits(a), a.at.pose), list = isRod(b) ? [...seats(a, b), rod(a, b, null)] : [flatThing(a, b, 0, true), flatThing(a, b, 1, true), flatThing(a, b, 0, false), flatThing(a, b, 1, false)];
  for (const t of list) { const r = t.rows(n); if (r.length && off(r) <= most) { const got = t.touch(n); if (got) return got; } } return null;
}
/** Its end pushed `deep` into the ground along its own way: for pressing. */
export function pressed(x: Piece, end: 0 | 1, land: Land, deep = 0.15): { pose: Pose; touch: Touch } | null {
  const pose = x.at.pose, w = wayOf(pose), down = end ? w : mul(w, -1); if (down[1] > -0.4) return null; const e = onLine(x, pose, (end ? 1 : -1) * x.len / 2), high = (e[1] - land.h(e[0], e[2])) / -down[1]; if (high > NEAR) return null;
  const go = Math.max(0, high) + deep, p = add(pose.p, mul(down, go)); return { pose: roundPose({ p, q: pose.q }), touch: { p: along(e, down, high), n: mul(down, -1), with: 'ground', kind: 'earth' } };
}
/** Leaned about its foot till it lies on o again (a rod that has gone down its own way is a little off what it crossed). Null: o is not within `most` of it any more. */
export function leaned(x: Piece, foot: V3, o: Piece, most = NEAR): { pose: Pose; touch: Touch } | null {
  const local = bits(x), t = rod(x, o, null); let { p, q } = x.at.pose;
  for (let k = 0; k < 8; k++) {
    const n = now(local, { p, q }), r = t.rows(n)[0], got = r && t.touch(n); if (!got || Math.abs(r.g) > most) return null; if (Math.abs(r.g) < SKIN / 2) return { pose: roundPose({ p, q }), touch: got };
    const arm = sub(got.p, foot), l = size(arm); if (l < 0.2) return null; const w = mul(cross(arm, r.n), -r.g / (l * l)); p = add(foot, turn(spin([0, 0, 0, 1], w), sub(p, foot))); q = spin(q, w);
  }
  return null;
}
