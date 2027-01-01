// What holds. Every piece is stiff; every joint is a spring at the point where two things truly meet, with limits (world-build.md 5.3). Solved for
// rest under weight and wind. Past its turning limit a joint gives (it keeps what it can), past its pull it parts; what only rests can only push,
// and slides beyond its friction; what then finds no rest falls, with all that hung on it. Each solve leans every piece by 5 % of its weight to one
// of eight sides, and the worst counts. No chance, no clock, no memory. load.gustMs is the wind AT THE WORK: atWork() makes it from the hour's.
import { fall } from './fall';
import { felt } from './felt';
import { bears } from './flat';
import { box, fork, isRod, kg, wayOf } from './shape';
import { lay } from './touch';
import type { Hold, Joint, JointId, Piece, PieceId, Sky, V3 } from './types';
import { add, along, clamp, cross, dot, mul, size, sub, turn, unit, UP } from './vec';

const G = 9.81, LEAN = 0.05, CALM = 2, GONE = 0.35, ROUNDS = 30;
/** Starting numbers, all of them guesses but the earth (Broms). N, N m. */
export const LIMITS = { sand: 0.5, wood: 0.35, leaves: 1.2, fork: { turn: 3, up: 60, side: 2000 }, tie: { turn: 20, pull: 1500 }, hand: 0.2, earth: 0.5 * 16000 * 3.4, rawEnd: 0.3 } as const;
/** The record's hour as it is felt at the work, near the ground: gusts x 0.6, assumed (science has not said). Once, before settle and felt. */
export const atWork = (hour: Sky): Sky => ({ ...hour, windMs: hour.windMs * 0.6, gustMs: hour.gustMs * 0.6 });

interface J { id: JointId; i: number; k: number; at: V3; ax: readonly [V3, V3, V3]; kind: Joint['kind']; kt: number; kr: number; turn: number; wide: number; mu: number; pull: number; side: number;   // turn, pull, side: limits. wide: of what rests, its turning limit is push x wide
  st: number; sr: number; off: boolean; flips: number; gave: boolean; parted: boolean; use: number; rows: { d: number[]; c: number[]; k: number }[] }
interface Body { x: Piece; c: V3; held: boolean; load: V3; turn: V3; w: number; ends: V3[] }

/** How much of each bundle the wind finds uncovered by others: laid over each other they are one roof, not many. */
function bare(pieces: readonly Piece[]): Map<PieceId, number> {
  const list = pieces.filter((x) => x.shape === 'bundle').map((x) => ({ x, n: turn(x.at.pose.q, UP), u: turn(x.at.pose.q, [1, 0, 0]), v: turn(x.at.pose.q, [0, 0, 1]), p: x.at.pose.p })), out = new Map<PieceId, number>();
  for (const a of list) { const near = list.filter((b) => b !== a && size(sub(a.p, b.p)) < 0.9 && Math.abs(dot(a.n, b.n)) > 0.7); let sum = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const p = along(along(a.p, a.u, i * a.x.len / 3), a.v, k * a.x.d0 / 3); let over = 1; for (const b of near) { const d = sub(p, b.p); if (Math.abs(dot(d, b.u)) < b.x.len / 2 && Math.abs(dot(d, b.v)) < b.x.d0 / 2 && Math.abs(dot(d, b.n)) < 0.16) over++; } sum += 1 / over; } out.set(a.x.id, sum / 9); }
  return out;
}
function bodyOf(x: Piece, wind: number, to: V3, bareShare: number): Body {
  const { p, q } = x.at.pose, w = kg(x) * G, u = wayOf(x.at.pose), press = 0.6 * wind * wind; let load: V3 = [0, -w, 0], t: V3 = [0, 0, 0];
  if (isRod(x)) { const across = size(cross(u, to)); load = add(load, mul(to, press * 1.1 * (x.d0 + x.d1) / 2 * x.len * across)); }
  else if (x.shape === 'bundle') { const n = turn(q, UP), c = dot(n, to), cp = c < 0 ? 0.8 * Math.max(0.3, -c) : -0.9 * Math.max(0.3, c); load = add(load, mul(n, -press * cp * x.len * x.d0 * bareShare)); }   // (pushed where it faces the wind, drawn up where it turns away)
  else if (x.shape !== 'cord') { const [a, b, c] = box(x); load = add(load, mul(to, press * b * Math.max(a, c))); }
  if (isRod(x) && x.d0 !== x.d1) { const s = x.len * (x.d1 - x.d0) / (x.d0 + x.d1) / 6; t = cross(mul(u, s), load); }   // (heavier at its thick end)
  return { x, c: p, held: x.at.on === 'held' || x.at.on === 'afloat', load, turn: t, w, ends: isRod(x) ? [mul(u, x.len / 2), mul(u, -x.len / 2)] : [[0, 0, 0]] };
}
const frameOf = (n: V3): readonly [V3, V3, V3] => { const a = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return [n, a, cross(n, a)]; };
/** How broad a piece bears at p, pushed along n: half its thickness; on its end the end's half width if that is cut flat, else three tenths of it. */
function broad(x: Piece, p: V3, n: V3) {
  if (!isRod(x)) return bears(x, 0); const u = wayOf(x.at.pose), s = dot(sub(p, x.at.pose.p), u), r = bears(x, s); if (Math.abs(dot(u, n)) < 0.7) return r;
  const e = x.ends[s > 0 ? 1 : 0]; return r * (e === 'cut' ? 1 : LIMITS.rawEnd);
}
function jointOf(j: Joint, B: readonly Body[], at: ReadonlyMap<PieceId, number>): J | null {
  const i = at.get(j.a); if (i === undefined || B[i].held) return null; let k = at.get(j.b) ?? -1; if (k >= 0 && B[k].held) k = -1; if (k === i) return null;
  const a = B[i].x, b = k >= 0 ? B[k].x : null, n = unit(j.n), base = { id: j.id, i, k, at: j.p, ax: frameOf(n), kind: j.kind, kt: 2e5, kr: 2000, turn: 0, wide: 0, mu: 0, pull: Infinity, side: Infinity, st: 1, sr: 1, off: false, flips: 0, gave: false, parted: false, use: 0, rows: [] };
  if (j.kind === 'tie') return { ...base, turn: LIMITS.tie.turn * j.tight, pull: LIMITS.tie.pull * j.tight, side: LIMITS.tie.pull * j.tight };
  if (j.kind === 'hand') return { ...base, turn: (j.lim ?? 0) * G * LIMITS.hand, pull: (j.lim ?? 0) * G, side: (j.lim ?? 0) * G };
  if (j.kind === 'fork') {   // (one that leans more than 15 degrees spills; at 35 it holds nothing)
    const has = [b, a].find((x) => x && isRod(x) && ([0, 1] as const).some((e) => fork(x, e) && dot(sub(j.p, x.at.pose.p), wayOf(x.at.pose)) * (e ? 1 : -1) > 0)), lean = has ? Math.acos(clamp(Math.abs(wayOf(has.at.pose)[1]), 0, 1)) * 57.3 : 0, s = clamp(1 - (lean - 15) / 20, 0, 1);
    return { ...base, turn: LIMITS.fork.turn * s, pull: LIMITS.fork.up * s, side: LIMITS.fork.side * s };
  }
  if (j.kind === 'earth' && j.tight > 0) {   // (its strength is counted about the foot: Broms)
    const deep = j.deep ?? 0, s = dot(sub(j.p, B[i].c), wayOf(B[i].x.at.pose)), m = LIMITS.earth * 2 * (isRod(a) ? bears(a, s) : 0.05) * deep ** 3 * j.tight; return { ...base, at: along(j.p, n, -deep), turn: m, pull: 100 * deep / 0.35 * j.tight, side: 5000, kr: Math.max(20, m / 0.03) };
  }
  const leaf = a.shape === 'bundle' || b?.shape === 'bundle', ground = !b && !j.b.startsWith('fixed:');   // (earth that was not trodden in is a foot on the sand with walls about it: it cannot slide, it can topple)
  return { ...base, kr: 20, wide: j.kind === 'earth' ? broad(a, j.p, n) : Math.min(broad(a, j.p, n), b ? broad(b, j.p, n) : Infinity), mu: j.kind === 'earth' ? 99 : leaf && !ground ? LIMITS.leaves : ground ? LIMITS.sand : LIMITS.wood };
}
/** Pieces that lie on the ground and say nothing of it: held up by it near each end. */
function lying(x: Piece): Joint[] { const u = wayOf(x.at.pose); return (isRod(x) ? [-0.45, 0.45] : [-0.3, 0.3]).map((s, i) => ({ id: `~${x.id}${i}`, kind: 'rest', a: x.id, b: 'ground', p: add(along(x.at.pose.p, u, s * x.len), [0, -bears(x, 0), 0]), n: UP, tight: 1 })); }

/** One lot of joined pieces, solved. */
class Lot {
  n: number; first: Int32Array; K: Float64Array[] = []; x: Float64Array;
  constructor(readonly B: readonly Body[], readonly js: J[]) {   // (pieces in an order that keeps joined ones near each other)
    this.n = B.length * 6; this.first = new Int32Array(this.n); this.x = new Float64Array(this.n); for (let i = 0; i < this.n; i++) this.first[i] = i - i % 6;
    for (const j of js) if (j.k >= 0) { const a = Math.min(j.i, j.k) * 6, b = Math.max(j.i, j.k) * 6; for (let d = 0; d < 6; d++) this.first[b + d] = Math.min(this.first[b + d], a); }
    for (let i = 0; i < this.n; i++) this.K.push(new Float64Array(i - this.first[i] + 1));
    for (const j of js) {
      j.rows = []; const lines = (q: number, e: V3, turnOnly: boolean) => { const d: number[] = [], c: number[] = []; for (const [b, s] of [[j.i, 1], [j.k, -1]]) if (b >= 0) { if (!turnOnly) { const r = cross(sub(j.at, B[b].c), e); for (let m = 0; m < 3; m++) { d.push(6 * b + m); c.push(s * e[m]); } for (let m = 0; m < 3; m++) { d.push(6 * b + 3 + m); c.push(s * r[m]); } } else for (let m = 0; m < 3; m++) { d.push(6 * b + 3 + m); c.push(s * e[m]); } } j.rows.push({ d, c, k: q < 3 ? j.kt : j.kr }); };
      j.ax.forEach((e, q) => lines(q, e, false)); j.ax.forEach((e, q) => lines(3 + q, e, true));
    }
  }
  factor() {
    const { n, first, K } = this; for (let i = 0; i < n; i++) { K[i].fill(0); K[i][i - first[i]] = 1e-3; }
    for (const j of this.js) if (!j.off) for (let q = 0; q < 6; q++) { const r = j.rows[q], k = r.k * (q === 0 ? 1 : q < 3 ? j.st : j.sr); for (let a = 0; a < r.d.length; a++) { const v = k * r.c[a]; if (v) for (let b = 0; b < r.d.length; b++) if (r.d[b] <= r.d[a]) K[r.d[a]][r.d[b] - first[r.d[a]]] += v * r.c[b]; } }
    for (let i = 0; i < n; i++) { const R = K[i], fi = first[i]; for (let j = fi; j < i; j++) { const Q = K[j], fj = first[j]; let s = R[j - fi]; for (let k = Math.max(fi, fj); k < j; k++) s -= R[k - fi] * Q[k - fj]; R[j - fi] = s / Q[j - fj]; } let s = R[i - fi]; for (let k = fi; k < i; k++) s -= R[k - fi] * R[k - fi]; R[i - fi] = Math.sqrt(Math.max(s, 1e-9)); }
  }
  solve(side: V3) {
    const { n, first, K, x, B } = this; B.forEach((b, i) => { for (let m = 0; m < 3; m++) { x[6 * i + m] = b.load[m] + side[m] * LEAN * b.w; x[6 * i + 3 + m] = b.turn[m]; } });
    for (let i = 0; i < n; i++) { const R = K[i], f = first[i]; let s = x[i]; for (let k = f; k < i; k++) s -= R[k - f] * x[k]; x[i] = s / R[i - f]; }
    for (let i = n - 1; i >= 0; i--) { const R = K[i], f = first[i], v = (x[i] /= R[i - f]); for (let k = f; k < i; k++) x[k] -= R[k - f] * v; }
  }
  /** How far each piece's farther end goes. */
  ways() { return this.B.map((b, i) => { const t: V3 = [this.x[6 * i], this.x[6 * i + 1], this.x[6 * i + 2]], w: V3 = [this.x[6 * i + 3], this.x[6 * i + 4], this.x[6 * i + 5]]; return Math.max(...b.ends.map((e) => size(add(t, cross(w, e))))); }); }
  /** What each joint carries against what it can; true if one had to give, slide or part. */
  judge(last: boolean): boolean {
    let again = false; const x = this.x;
    for (const j of this.js) {
      const v = j.rows.map((r, q) => { let s = 0; for (let a = 0; a < r.d.length; a++) s += r.c[a] * x[r.d[a]]; return -s * r.k * (q === 0 ? 1 : q < 3 ? j.st : j.sr); }); if (j.parted) continue;
      if (j.off) { if (v[0] > 1 && j.flips < 3) { j.off = false; j.flips++; again = true; } continue; }   // (it came back against it)
      const push = v[0], over = Math.hypot(v[1], v[2]), m = Math.hypot(v[3], v[4], v[5]); let most = j.turn;
      if (j.kind === 'rest' || j.mu) {
        if (push < -1e-6) { j.off = true; again = true; continue; }
        const grip = j.mu * push; if (over > grip * 1.02 + 1e-6) { j.st *= Math.max(1e-3, grip / over); again = true; } else if (j.st < 1 && over < grip * 0.9 && !last) { j.st = Math.min(1, j.st * 1.5); again = true; } most = push * j.wide; j.use = Math.max(j.use, Math.min(1, grip > 0 ? over / grip : 0));
      } else { const f = Math.max(-push / j.pull, over / j.side); if (f > 1 || j.pull <= 0) { j.off = j.parted = true; again = true; continue; } j.use = Math.max(j.use, f); }
      if (m > most * 1.02 + 1e-6) { j.sr *= Math.max(1e-4, most / m); j.gave = true; again = true; } j.use = Math.max(j.use, most > 0 ? Math.min(1, m / most) : 1);
    }
    return again;
  }
}
/** Joined pieces together, each lot numbered outward from one of its far ends. Two passes: same lots and same answer however they were given. */
function lots(n: number, js: readonly J[]): number[][] {
  const near = Array.from({ length: n }, () => new Set<number>()), done = new Set<number>(), out: number[][] = []; for (const j of js) if (j.k >= 0) { near[j.i].add(j.k); near[j.k].add(j.i); }
  const walk = (from: number) => { const l = [from], seen = new Set(l); for (let h = 0; h < l.length; h++) for (const v of [...near[l[h]]].sort((a, b) => near[a].size - near[b].size || a - b)) if (!seen.has(v)) { seen.add(v); l.push(v); } return l; };
  for (let i = 0; i < n; i++) if (!done.has(i)) { let l = walk(i); l = walk(l[l.length - 1]); l = walk(l[l.length - 1]).reverse(); for (const v of l) done.add(v); out.push(l); } return out;
}
const SIDES: V3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4)]);

function settle(pieces: readonly Piece[], joints: readonly Joint[], load: Sky): ReturnType<Hold['settle']> {
  const wind = Math.max(CALM, load.gustMs), to: V3 = [-Math.sin(load.from), 0, -Math.cos(load.from)], open = bare(pieces), use: Record<JointId, number> = {}, gave = new Set<JointId>(), parted = new Set<JointId>(), free = new Set<PieceId>(); for (const j of joints) use[j.id] = 0;
  const said = new Set(joints.map((j) => j.a)), all = [...pieces].sort((a, b) => (a.id < b.id ? -1 : 1)).map((x) => bodyOf(x, wind, to, open.get(x.id) ?? 1)), held = [...joints, ...pieces.filter((x) => x.at.on === 'ground' && !said.has(x.id)).flatMap(lying)].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let again = true, guard = 0; again && guard <= pieces.length; guard++) {
    again = false; const B = all.filter((b) => !free.has(b.x.id)), at = new Map(B.map((b, i) => [b.x.id, i])), js = held.filter((j) => !parted.has(j.id) && !free.has(j.b)).map((j) => jointOf(j, B, at)).filter((j): j is J => !!j);
    for (const lot of lots(B.length, js)) {
      if (B[lot[0]].held) continue; const to2 = new Map(lot.map((v, i) => [v, i])), mine = js.filter((j) => to2.has(j.i)).map((j) => ({ ...j, i: to2.get(j.i)!, k: j.k < 0 ? -1 : to2.get(j.k)! }));
      if (!mine.some((j) => j.k < 0)) { for (const v of lot) free.add(B[v].x.id); continue; }
      const L = new Lot(lot.map((v) => B[v]), mine); let worst = 0, falls: number[] = [], fresh = true; const g = new Set<JointId>(), pt = new Set<JointId>();
      for (const side of SIDES) {
        for (const j of mine) { j.st = j.sr = 1; j.off = j.gave = j.parted = false; j.flips = 0; } let w: number[] = []; if (!fresh) { L.factor(); fresh = true; }
        for (let r = 0; r < ROUNDS; r++) { if (r || side === SIDES[0]) L.factor(); L.solve(side); w = L.ways(); const more = L.judge(r > ROUNDS / 2); if (more) fresh = false; if (!more || Math.max(...w) > GONE) break; }
        const most = Math.max(...w); if (most > GONE && most > worst) { worst = most; falls = lot.filter((_, i) => w[i] > Math.max(0.1, most * 0.3)); } for (const j of mine) { if (j.kind !== 'rest' && j.kind !== 'hand' && j.gave) g.add(j.id); if (j.parted) pt.add(j.id); if (j.id in use) use[j.id] = Math.max(use[j.id], j.parted ? 1 : Math.round(j.use * 1000) / 1000); }
      }
      for (const id of g) gave.add(id); for (const id of pt) parted.add(id); if (falls.length) { for (const v of falls) free.add(B[v].x.id); again = true; } else if (pt.size) again = true;
    }
  }
  return { use, gave: [...gave].filter((id) => !parted.has(id)).sort(), parted: [...parted].filter((id) => !id.startsWith('~')).sort(), free: [...free].sort() };
}
export const hold: Hold = { lay, settle, fall, felt };
