// What holds. Every piece is stiff; where two things truly meet there is a joint, which bears up to its limits and no more (world-build.md 5.3):
// what only rests can push and rub, not pull; a tie, a fork, trodden earth also turn and pull a little. Asked is whether the joints can bear weight and
// wind together. Each starts as a spring; whatever it is asked beyond its limit it hands on to the others, over and over. If all is borne in the end, it
// stands; if something goes on moving, that falls, with what hung on it. Each time every piece leans by 5 % of its weight to one of eight sides,
// and the worst counts. No chance, no clock, no memory. load.gustMs is the wind AT THE WORK: atWork() makes it from the hour's.
import { fall } from './fall';
import { felt } from './felt';
import { bears } from './flat';
import { AT_WORK } from './limits';
import { box, fork, isRod, kg, wayOf } from './shape';
import { lay } from './touch';
import type { Hold, Joint, JointId, Piece, PieceId, Sky, V3 } from './types';
import { add, along, clamp, cross, dot, mul, size, sub, turn, unit, UP } from './vec';

const G = 9.81, LEAN = 0.05, CALM = 2, ROUNDS = 250, LEFT = 0.015, FAR = 20, SEEN = 40;   // LEFT: what may stay unborne, of a piece's own weight
/** Starting numbers, N and N m. sand, wood, tie: guesses that science lets stand. leaves: 0.5-1.0 (chopped straw on straw 0.97, on wood less; at 0.5 no
 *  leaf stays on a roof of 45 degrees). fork: one not tied holds by wedging and rubbing alone, up 0-30, turn 0.5-2. earth: Broms, whose own factor the
 *  0.5 is, not a margin; the sand well packed (16 kN/m3, Kp 3.4), so near the most it can be. */
export const LIMITS = { sand: 0.5, wood: 0.35, leaves: 0.8, fork: { turn: 1, up: 15, side: 2000 }, tie: { turn: 20, pull: 1500 }, hand: 0.2, earth: 0.5 * 16000 * 3.4, rawEnd: 0.3 } as const;
/** The record's hour as it is felt at the work, near the ground (limits.ts AT_WORK). Once, before settle and felt. */
export const atWork = (hour: Sky): Sky => ({ ...hour, windMs: hour.windMs * AT_WORK.wind, gustMs: hour.gustMs * AT_WORK.gust });
/** What wind does to a roof's face, as a share of its pressure: + pushes it in, - draws it up. s: how squarely it is met (1 in front, 0 along it, below
 *  0 from behind). Met at less than some 20 degrees the face is drawn up, not pushed. Science's form; the 0.6 is an estimate, no table was at hand. */
export const onFace = (s: number) => (s > 0.35 ? 0.8 * Math.min(1, (s - 0.35) / 0.35) * Math.max(s, 0.7) : s > 0 ? -0.6 * (1 - s / 0.35) : -Math.max(0.6, 0.9 * -s));

interface J { id: JointId; i: number; k: number; at: V3; ax: readonly [V3, V3, V3]; kind: Joint['kind']; kt: number; kr: number; turn: number; wide: number; mu: number; pull: number; side: number;   // turn, pull, side: limits. wide: of what rests, its turning limit is push x wide
  use: number; gave: boolean; parted: boolean; p: Float64Array; rows: { d: number[]; c: number[]; k: number }[]; press(n: number, t: number, m: number): number }   // p: how far it has given way
interface Body { x: Piece; c: V3; roll: V3 | null; held: boolean; load: V3; turn: V3; w: number; ends: V3[] }

/** How much of each bundle the wind finds uncovered by others: laid over each other they are one roof, not many. */
function bare(pieces: readonly Piece[]): Map<PieceId, number> {
  const list = pieces.filter((x) => x.shape === 'bundle').map((x) => ({ x, n: turn(x.at.pose.q, UP), u: turn(x.at.pose.q, [1, 0, 0]), v: turn(x.at.pose.q, [0, 0, 1]), p: x.at.pose.p })), out = new Map<PieceId, number>();
  for (const a of list) { const near = list.filter((b) => b !== a && size(sub(a.p, b.p)) < 0.9 && Math.abs(dot(a.n, b.n)) > 0.7); let sum = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const p = along(along(a.p, a.u, i * a.x.len / 3), a.v, k * a.x.d0 / 3); let over = 1; for (const b of near) { const d = sub(p, b.p); if (Math.abs(dot(d, b.u)) < b.x.len / 2 && Math.abs(dot(d, b.v)) < b.x.d0 / 2 && Math.abs(dot(d, b.n)) < 0.16) over++; } sum += 1 / over; } out.set(a.x.id, sum / 9); }
  return out;
}
function bodyOf(x: Piece, wind: number, to: V3, bareShare: number): Body {
  const { p, q } = x.at.pose, w = kg(x) * G, u = wayOf(x.at.pose), press = 0.6 * wind * wind; let load: V3 = [0, -w, 0], t: V3 = [0, 0, 0];
  if (isRod(x)) { const across = size(cross(u, to)); load = add(load, mul(to, bareShare * press * 1.1 * (x.d0 + x.d1) / 2 * x.len * across)); }
  else if (x.shape === 'bundle') { const n = turn(q, UP), cp = onFace(-dot(n, to)); load = add(load, mul(n, -press * cp * x.len * x.d0 * bareShare)); }   // (pushed where it faces the wind, drawn up where it turns away)
  else if (x.shape !== 'cord') { const [a, b, c] = box(x); load = add(load, mul(to, press * b * Math.max(a, c))); }
  if (isRod(x) && x.d0 !== x.d1) { const s = x.len * (x.d1 - x.d0) / (x.d0 + x.d1) / 6; t = cross(mul(u, s), load); }   // (heavier at its thick end)
  // (a crooked stick has its weight to one side, and has long rolled to where that lets it lie: so it is not asked to hold its roll)
  const bow = isRod(x) ? x.bend * x.len * 2 / 3 : 0, c = Math.abs(bow) > 1e-3 ? add(p, turn(q, [0, 0, bow])) : p;
  return { x, c, roll: c === p ? null : u, held: x.at.on === 'held' || x.at.on === 'afloat', load, turn: t, w, ends: isRod(x) ? [mul(u, x.len / 2), mul(u, -x.len / 2)] : [[0, 0, 0]] };
}
const frameOf = (n: V3): readonly [V3, V3, V3] => { const a = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return [n, a, cross(n, a)]; };
/** How broad a piece bears at p, pushed along n: half its thickness; on its end the end's half width if that is cut flat, else three tenths of it. */
function broad(x: Piece, p: V3, n: V3) {
  if (!isRod(x)) return bears(x, 0); const u = wayOf(x.at.pose), s = dot(sub(p, x.at.pose.p), u), r = bears(x, s); if (Math.abs(dot(u, n)) < 0.7) return r;
  const e = x.ends[s > 0 ? 1 : 0]; return r * (e === 'cut' ? 1 : LIMITS.rawEnd);
}
/** The push nearest to what is asked of something that rests (push n, along t, turning m) that it can bear: all three weighed together, so that the handing on always comes to an end where there is one. */
function press(this: J, n: number, t: number, m: number) {
  const a = 1 / this.kt, c = 1 / this.kr, { mu, wide } = this; let N = n; for (const [s, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { N = (n * a + s * mu * t * a + b * wide * m * c) / (a + s * mu * mu * a + b * wide * wide * c); if (N <= 0) continue; if ((t > mu * N + 1e-12) === !!s && (m > wide * N + 1e-15) === !!b) return N; } return Math.max(0, N);
}
function jointOf(j: Joint, B: readonly Body[], at: ReadonlyMap<PieceId, number>): J | null {
  const i = at.get(j.a); if (i === undefined || B[i].held || (!at.has(j.b) && j.kind !== 'earth' && j.b !== 'ground' && !j.b.startsWith('fixed:') && !j.b.startsWith('hand:'))) return null;   // (what it lay on is not there any more)
  let k = at.get(j.b) ?? -1; if (k >= 0 && B[k].held) k = -1; if (k === i) return null;
  const a = B[i].x, other = at.get(j.b), b = other === undefined ? null : B[other].x, n = unit(j.n), base = { id: j.id, i, k, at: j.p, ax: frameOf(n), kind: j.kind, kt: 2e5, kr: 2000, turn: 0, wide: 0, mu: 0, pull: Infinity, side: Infinity, gave: false, parted: false, use: 0, p: new Float64Array(6), rows: [], press };
  if (j.kind === 'tie') return { ...base, turn: LIMITS.tie.turn * j.tight, pull: LIMITS.tie.pull * j.tight, side: LIMITS.tie.pull * j.tight };
  if (j.kind === 'hand') return { ...base, turn: (j.lim ?? 0) * G * LIMITS.hand, pull: (j.lim ?? 0) * G, side: (j.lim ?? 0) * G };
  if (j.kind === 'fork') {   // (one that leans more than 15 degrees spills; at 35 it holds nothing)
    const has = [b, a].find((x) => x && isRod(x) && ([0, 1] as const).some((e) => fork(x, e) && dot(sub(j.p, x.at.pose.p), wayOf(x.at.pose)) * (e ? 1 : -1) > 0)), lean = has ? Math.acos(clamp(Math.abs(wayOf(has.at.pose)[1]), 0, 1)) * 57.3 : 0, s = clamp(1 - (lean - 15) / 20, 0, 1);
    return { ...base, turn: LIMITS.fork.turn * s, pull: LIMITS.fork.up * s, side: LIMITS.fork.side * s };
  }
  if (j.kind === 'earth' && j.tight > 0) {   // (its strength is counted about the foot: Broms)
    const deep = j.deep ?? 0, s = dot(sub(j.p, B[i].c), wayOf(B[i].x.at.pose)), m = LIMITS.earth * 2 * (isRod(a) ? bears(a, s) : 0.05) * deep ** 3 * j.tight; return { ...base, at: along(j.p, n, -deep), turn: m, pull: 100 * deep / 0.35 * j.tight, side: 5000, kr: Math.max(20, m / 0.03) };
  }
  const leaf = a.shape === 'bundle' || b?.shape === 'bundle', ground = k < 0 && !at.has(j.b) && !j.b.startsWith('fixed:'), limp = (w: number) => (leaf ? Math.max(w, 0.1) : w);   // (leaves are limp: they hang over what they lie on. Earth that was not trodden in is a foot on the sand with walls about it: it cannot slide, it can topple)
  const wide = j.kind === 'earth' ? broad(a, j.p, n) : limp(Math.min(broad(a, j.p, n), b ? broad(b, j.p, n) : Infinity)); return { ...base, kr: Math.max(20, 2e5 * wide * wide), wide, mu: j.kind === 'earth' ? 99 : leaf && !ground ? LIMITS.leaves : ground ? LIMITS.sand : LIMITS.wood };
}
/** Pieces that lie on the ground and say nothing of it: held up by it near each end. */
function lying(x: Piece): Joint[] { const u = wayOf(x.at.pose); return (isRod(x) ? [-0.45, 0.45] : [-0.3, 0.3]).map((s, i) => ({ id: `~${x.id}${i}`, kind: 'rest', a: x.id, b: 'ground', p: add(along(x.at.pose.p, u, s * x.len), [0, -bears(x, 0), 0]), n: UP, tight: 1 })); }

/** What lies low, out of the wind: what the ground bears at two places or flat, and leaves that lie on nothing else. */
function low(pieces: readonly Piece[], joints: readonly Joint[]): Set<PieceId> {
  const out = new Set<PieceId>(), on = new Map<PieceId, Joint[]>(); for (const j of joints) on.set(j.a, [...(on.get(j.a) ?? []), j]);
  for (const x of pieces) { const l = on.get(x.id); if (!l ? x.at.on === 'ground' : l.filter((j) => j.b === 'ground' && j.kind === 'rest').length > (isRod(x) ? 1 : 2)) out.add(x.id); }
  for (let more = true; more;) { more = false; for (const x of pieces) { const l = on.get(x.id); if (x.shape === 'bundle' && !out.has(x.id) && l?.every((j) => j.b === 'ground' || out.has(j.b))) { out.add(x.id); more = true; } } } return out;
}
/** One lot of joined pieces, solved. */
class Lot {
  n: number; first: Int32Array; K: Float64Array[] = []; x: Float64Array; was: Float64Array; private left: Float64Array; private u = new Float64Array(6); private f = new Float64Array(6); private t = new Float64Array(6);
  constructor(readonly B: readonly Body[], readonly js: J[]) {   // (pieces in an order that keeps joined ones near each other)
    this.n = B.length * 6; this.first = new Int32Array(this.n); this.x = new Float64Array(this.n); this.was = new Float64Array(this.n); this.left = new Float64Array(this.n); for (let i = 0; i < this.n; i++) this.first[i] = i - i % 6;
    for (const j of js) if (j.k >= 0) { const a = Math.min(j.i, j.k) * 6, b = Math.max(j.i, j.k) * 6; for (let d = 0; d < 6; d++) this.first[b + d] = Math.min(this.first[b + d], a); }
    for (let i = 0; i < this.n; i++) this.K.push(new Float64Array(i - this.first[i] + 1));
    for (const j of js) {
      j.rows = []; const lines = (q: number, e: V3, turnOnly: boolean) => { const d: number[] = [], c: number[] = []; for (const [b, s] of [[j.i, 1], [j.k, -1]]) if (b >= 0) { if (!turnOnly) { const r = cross(sub(j.at, B[b].c), e); for (let m = 0; m < 3; m++) { d.push(6 * b + m); c.push(s * e[m]); } for (let m = 0; m < 3; m++) { d.push(6 * b + 3 + m); c.push(s * r[m]); } } else for (let m = 0; m < 3; m++) { d.push(6 * b + 3 + m); c.push(s * e[m]); } } const on = d.map((_, m) => m).filter((m) => Math.abs(c[m]) > 1e-12); j.rows.push({ d: on.map((m) => d[m]), c: on.map((m) => c[m]), k: q < 3 ? j.kt : j.kr }); };
      j.ax.forEach((e, q) => lines(q, e, false)); j.ax.forEach((e, q) => lines(3 + q, e, true));
    }
  }
  factor() {
    const { n, first, K } = this; for (let i = 0; i < n; i++) { K[i].fill(0); K[i][i - first[i]] = 1e-7; } this.B.forEach(({ roll }, b) => { if (roll) for (let a = 0; a < 3; a++) for (let c = 0; c <= a; c++) K[6 * b + 3 + a][6 * b + 3 + c - first[6 * b + 3 + a]] += 2000 * roll[a] * roll[c]; });
    for (const j of this.js) for (let q = 0; q < 6; q++) { const r = j.rows[q], k = r.k; for (let a = 0; a < r.d.length; a++) { const v = k * r.c[a]; if (v) for (let b = 0; b < r.d.length; b++) if (r.d[b] <= r.d[a]) K[r.d[a]][r.d[b] - first[r.d[a]]] += v * r.c[b]; } }
    for (let i = 0; i < n; i++) { const R = K[i], fi = first[i]; for (let j = fi; j < i; j++) { const Q = K[j], fj = first[j]; let s = R[j - fi]; for (let k = Math.max(fi, fj); k < j; k++) s -= R[k - fi] * Q[k - fj]; R[j - fi] = s / Q[j - fj]; } let s = R[i - fi]; for (let k = fi; k < i; k++) s -= R[k - fi] * R[k - fi]; R[i - fi] = Math.sqrt(Math.max(s, 1e-9)); }
  }
  solve(side: V3) {
    const { n, first, K, x, B } = this; B.forEach((b, i) => { for (let m = 0; m < 3; m++) { x[6 * i + m] = b.load[m] + side[m] * LEAN * b.w; x[6 * i + 3 + m] = b.turn[m]; } });
    for (const j of this.js) for (let q = 0; q < 6; q++) if (j.p[q]) { const r = j.rows[q], v = r.k * j.p[q]; for (let a = 0; a < r.d.length; a++) x[r.d[a]] += r.c[a] * v; }
    for (let i = 0; i < n; i++) { const R = K[i], f = first[i]; let s = x[i]; for (let k = f; k < i; k++) s -= R[k - f] * x[k]; x[i] = s / R[i - f]; }
    for (let i = n - 1; i >= 0; i--) { const R = K[i], f = first[i], v = (x[i] /= R[i - f]); for (let k = f; k < i; k++) x[k] -= R[k - f] * v; }
  }
  far() { let m = 0; for (const v of this.x) m = Math.max(m, Math.abs(v)); return m; }
  /** How far each piece's farther end went since `was`. */
  ways() { const d = (k: number) => this.x[k] - this.was[k]; return this.B.map((b, i) => { const t: V3 = [d(6 * i), d(6 * i + 1), d(6 * i + 2)], w: V3 = [d(6 * i + 3), d(6 * i + 4), d(6 * i + 5)]; return Math.max(...b.ends.map((e) => size(add(t, cross(w, e))))); }); }
  /** Cuts every joint back to what it can bear; what it gave up is for the others in the next round. Returns what is left unborne, as a share of each one's own weight. */
  cut(): number {
    const { x, B, left, u, f, t } = this; left.fill(0);
    for (const j of this.js) {
      for (let q = 0; q < 6; q++) { const r = j.rows[q], d = r.d, c = r.c; let s = 0; for (let a = 0; a < d.length; a++) s += c[a] * x[d[a]]; u[q] = s; t[q] = f[q] = -r.k * (s - j.p[q]); }
      const rests = j.mu > 0, over = Math.sqrt(f[1] * f[1] + f[2] * f[2]), m = Math.sqrt(f[3] * f[3] + f[4] * f[4] + f[5] * f[5]); if (rests) f[0] = j.press(f[0], over, m); else if (f[0] < -j.pull) f[0] = -j.pull;
      const side = rests ? j.mu * f[0] : j.side, turn = rests ? j.wide * f[0] : j.turn;
      if (over > side) { const s = side / over; f[1] *= s; f[2] *= s; } if (m > turn) { const s = turn / m; f[3] *= s; f[4] *= s; f[5] *= s; }
      j.use = Math.max(over >= side ? 1 : over / side, m >= turn ? 1 : m / turn, !rests && f[0] < 0 ? -f[0] / j.pull : 0) || 0; j.gave = !rests && m >= turn * 0.999; j.parted = !rests && (f[0] <= -j.pull * 0.999 || over >= side * 0.999);
      for (let q = 0; q < 6; q++) { const r = j.rows[q], e = t[q] - f[q]; j.p[q] = u[q] + f[q] / r.k; if (e) { const d = r.d, c = r.c; for (let a = 0; a < d.length; a++) left[d[a]] += c[a] * e; } }
    }
    let worst = 0; for (let i = 0; i < B.length; i++) { const w = B[i].w || 1, L = Math.max(0.1, B[i].x.len / 2), k = 6 * i; worst = Math.max(worst, Math.sqrt(left[k] ** 2 + left[k + 1] ** 2 + left[k + 2] ** 2) / w, Math.sqrt(left[k + 3] ** 2 + left[k + 4] ** 2 + left[k + 5] ** 2) / w / L); } return worst;
  }
}
/** Guesses from the last rounds where the handing on is going, and goes there at once (Anderson's way); on its own it would need hundreds of rounds. */
class Leap {
  private P: Float64Array[] = []; private R: Float64Array[] = []; private D: number[][] = []; private p0: Float64Array | null = null; private r0: Float64Array | null = null; private best = Infinity; private root: Float64Array;
  constructor(readonly js: readonly J[], private deep = 5) { this.root = new Float64Array(js.length * 6); js.forEach((j, i) => { for (let q = 0; q < 6; q++) this.root[i * 6 + q] = Math.sqrt(j.rows[q].k); }); }
  /** was: p before the last cut; left: what stayed unborne then. Sets the joints' p for the next round. */
  next(was: Float64Array, left: number) {
    const { js, P, R, D, root } = this, n = root.length, r = new Float64Array(n), by = (a: Float64Array, b: Float64Array) => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * b[i]; return s; }; for (let i = 0, a = 0; i < js.length; i++) { const p = js[i].p; for (let q = 0; q < 6; q++, a++) r[a] = (p[q] - was[a]) * root[a]; }
    if (left > this.best * 3) { P.length = R.length = D.length = 0; this.p0 = null; this.best = left; } this.best = Math.min(this.best, left);
    if (this.p0 && this.r0) {
      const dp = new Float64Array(n), dr = new Float64Array(n), { p0, r0 } = this; for (let i = 0; i < n; i++) { dp[i] = was[i] - p0[i]; dr[i] = r[i] - r0[i]; } if (P.length === this.deep) { P.shift(); R.shift(); D.shift(); for (const d of D) d.shift(); }
      P.push(dp); R.push(dr); const d = R.map((a) => by(a, dr)); D.forEach((l, i) => l.push(d[i])); D.push(d);
    } this.p0 = was; this.r0 = r;
    const m = R.length; if (!m) return; const A = D.map((l, i) => [...l, by(R[i], r)]); let tr = 0; for (let i = 0; i < m; i++) tr += A[i][i]; for (let i = 0; i < m; i++) A[i][i] += tr * 1e-9 + 1e-30;
    for (let i = 0; i < m; i++) for (let k = i + 1; k < m; k++) { const f = A[k][i] / A[i][i]; for (let c = i; c <= m; c++) A[k][c] -= f * A[i][c]; } const g = Array<number>(m).fill(0); for (let i = m - 1; i >= 0; i--) { let s = A[i][m]; for (let c = i + 1; c < m; c++) s -= A[i][c] * g[c]; g[i] = s / A[i][i]; }
    if (g.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e4)) return; const go = new Float64Array(n); for (let k = 0; k < m; k++) { const a = P[k], b = R[k], v = g[k]; for (let i = 0; i < n; i++) go[i] += v * (a[i] + b[i] / root[i]); } for (let i = 0, a = 0; i < js.length; i++) { const p = js[i].p; for (let q = 0; q < 6; q++, a++) p[q] -= go[a]; }
  }
}
/** Joined pieces together, each lot numbered outward from one of its far ends. Two passes: same lots and same answer however they were given. */
function lots(n: number, js: readonly J[]): number[][] {
  const near = Array.from({ length: n }, () => new Set<number>()), done = new Set<number>(), out: number[][] = []; for (const j of js) if (j.k >= 0) { near[j.i].add(j.k); near[j.k].add(j.i); }
  const walk = (from: number) => { const l = [from], seen = new Set(l); for (let h = 0; h < l.length; h++) for (const v of [...near[l[h]]].sort((a, b) => near[a].size - near[b].size || a - b)) if (!seen.has(v)) { seen.add(v); l.push(v); } return l; };
  for (let i = 0; i < n; i++) if (!done.has(i)) { let l = walk(i); l = walk(l[l.length - 1]); l = walk(l[l.length - 1]).reverse(); for (const v of l) done.add(v); out.push(l); } return out;
}
const SIDES: V3[] = [[0, 0, 0], ...[0, 1, 2, 3, 4, 5, 6, 7].map((k): V3 => [Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4)])];

function settle(pieces: readonly Piece[], joints: readonly Joint[], load: Sky): ReturnType<Hold['settle']> {
  const wind = Math.max(CALM, load.gustMs), to: V3 = [-Math.sin(load.from), 0, -Math.cos(load.from)], open = bare(pieces), down = low(pieces, joints), use: Record<JointId, number> = {}, gave = new Set<JointId>(), parted = new Set<JointId>(), free = new Set<PieceId>(); for (const j of joints) use[j.id] = 0;
  const said = new Set(joints.map((j) => j.a)), all = [...pieces].sort((a, b) => (a.id < b.id ? -1 : 1)).map((x) => bodyOf(x, wind, to, down.has(x.id) ? 0 : open.get(x.id) ?? 1)), held = [...joints, ...pieces.filter((x) => x.at.on === 'ground' && !said.has(x.id)).flatMap(lying)].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let again = true, guard = 0; again && guard <= pieces.length; guard++) {
    again = false; const B = all.filter((b) => !free.has(b.x.id)), at = new Map(B.map((b, i) => [b.x.id, i])), js = held.filter((j) => !parted.has(j.id) && !free.has(j.b)).map((j) => jointOf(j, B, at)).filter((j): j is J => !!j);
    for (const lot of lots(B.length, js)) {
      if (B[lot[0]].held) continue; const to2 = new Map(lot.map((v, i) => [v, i])), mine = js.filter((j) => to2.has(j.i)).map((j) => ({ ...j, i: to2.get(j.i)!, k: j.k < 0 ? -1 : to2.get(j.k)! }));
      if (!mine.some((j) => j.k < 0)) { for (const v of lot) free.add(B[v].x.id); continue; }
      const L = new Lot(lot.map((v) => B[v]), mine); let falls: number[] = [], worst = 0; const g = new Set<JointId>(), pt = new Set<JointId>(); L.factor(); let keep = mine.map(() => new Float64Array(6));
      // (first upright under its load, then from there a little to each side; down already without: no need to ask the sides)
      for (const side of SIDES) {
        mine.forEach((j, i) => j.p.set(keep[i])); let left = 1; const go = (deep: number) => { const leap = new Leap(mine, deep); for (let r = 0; r < ROUNDS; r++) { const was = new Float64Array(mine.length * 6); mine.forEach((j, i) => was.set(j.p, i * 6)); L.solve(side); left = L.cut(); if (left < LEFT || L.far() > FAR) return; leap.next(was, left); } };
        go(5); if (left >= LEFT) { mine.forEach((j, i) => j.p.set(keep[i])); go(3); }   // (a leap may miss: what seems to fall is asked once more, with shorter ones)
        if (left >= LEFT && left > worst) { worst = left; const wild = L.far() > FAR, n = wild ? SEEN * 5 : SEEN * 2; if (wild) mine.forEach((j, i) => j.p.set(keep[i])); for (let k = 0; k < n; k++) { if (k === n - SEEN) L.was.set(L.x); L.solve(side); L.cut(); } let w = L.ways(); const goes = () => { const most = Math.max(...w); return lot.map((_, i) => i).filter((i) => w[i] > most * 0.25); };   // (without leaps, what goes on moving is what falls)
          // What only settles moves less and less; what falls goes on at the same pace. A leaf that slides off must not bring down a frame that was still finding its rest.
          if (!wild) for (let more = 0, was = w, l = goes(); more < 12 && l.length > 1; more++) { L.was.set(L.x); for (let k = 0; k < SEEN; k++) { L.solve(side); L.cut(); } w = L.ways(); l = goes(); if (l.every((i) => w[i] > was[i] * 0.9)) break; was = w; }
          falls = goes().map((i) => lot[i]);
          pt.clear(); for (const j of mine) if (j.parted) pt.add(j.id); }
        if (side === SIDES[0]) keep = mine.map((j) => j.p.slice());
        for (const j of mine) { if (j.gave && j.kind !== 'hand') g.add(j.id); if (j.id in use) use[j.id] = Math.max(use[j.id], Math.round(Math.min(1, j.use) * 1000) / 1000); }
        if (side === SIDES[0] && falls.length) break;
      }
      for (const id of g) gave.add(id); for (const id of pt) parted.add(id); if (falls.length) { for (const v of falls) free.add(B[v].x.id); again = true; } else if (pt.size) again = true;
    }
  }
  return { use, gave: [...gave].filter((id) => !parted.has(id)).sort(), parted: [...parted].filter((id) => !id.startsWith('~')).sort(), free: [...free].sort() };
}
export const hold: Hold = { lay, settle, fall, felt };
