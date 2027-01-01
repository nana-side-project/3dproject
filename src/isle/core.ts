// What the deeds, the walking and the judging share: the one state, and the few ways to change it. Nothing here is given to those who ask.
import type { ActorId, Act, Answer, BodyState, Happening, Hold, Hole, HoleId, Isle, Joint, Land, Piece, PieceId, Pose, Sky, Touch, V3, Why } from './types';
import { AFLOAT, HOLE, STRUCTURE } from './limits';
import { at3, between, copy, half, mm, nearestOn, on, wayOf } from './turns';
import { floats, kg, thick } from './stuff';

export type Felt = Answer & { pose?: Pose; touches?: { p: V3; what: string }[] };
export const no = (why: Why, by?: number): Answer & { ok: false } => ({ ok: false, why, ...(by === undefined ? {} : { by: Math.max(0.001, mm(by)) }) });
/** One kind of deed. `may` changes nothing. With `work`, each step does `part` of what is still to do, on
 *  the thing itself (so to stop keeps it), and says whether it is at an end. */
export interface Deed<A extends Act = any> { may(w: Core, who: ActorId, a: A): Felt; /** The joint it is making, if it has begun one: not judged while a hand is at it. */ making?(w: Core, a: A): Joint | undefined; work?(w: Core, who: ActorId, a: A, part: number): boolean; done?(w: Core, who: ActorId, a: A, now: Felt & { ok: true }): void }

/** How far its crook may stand out of its middle line, m. */
export const bow = (x: Piece) => (x.shape === 'rod' ? Math.abs(x.bend) * x.len : 0);

export class Core {
  happened: Happening[] = []; sky: Sky = { rainMmH: 0, windMs: 0, gustMs: 0, from: 0, sun: [0, 1, 0] };
  /** Ids whose holding has changed in this step: judged at its end (judge.ts). */
  /** What has gone a step in wetness: asked anew too, but that puts no answer off. */
  readonly soaked = new Set<PieceId>();
  /** The wind all that stands was last asked in (not saved: asked once more after opening, to the same answer). */
  air = '';
  readonly stirred = new Set<PieceId>();
  making: ReadonlySet<string> = new Set();
  /** A hand pushes at a work in this step, kg. */
  pushed: { id: PieceId; way: V3; kg: number } | null = null;
  constructor(readonly isle: Isle, readonly land: Land, readonly hold: Hold) {}

  tell(what: Happening['what'], ids: string[], p: V3, who?: ActorId, much?: number) { this.happened.push({ tick: this.isle.tick, ...(who === undefined ? {} : { who }), what, ids, p: at3(p), ...(much === undefined ? {} : { much: mm(much) }) }); }
  piece(id: PieceId): Piece | null { return Object.hasOwn(this.isle.pieces, id) ? this.isle.pieces[id] : null; }
  hole(id: HoleId): Hole | null { return Object.hasOwn(this.isle.holes, id) ? this.isle.holes[id] : null; }
  fresh(c: 'n' | 'j' | 'h') { return `${c}${this.isle.next++}`; }
  pieces() { return Object.values(this.isle.pieces); }
  jointsOf(id: string) { const r: Joint[] = []; for (const k in this.isle.joints) { const j = this.isle.joints[k]; if (j.a === id || j.b === id) r.push(j); } return r; }
  near(p: V3, r: number, but?: PieceId) { return this.pieces().filter((x) => x.id !== but && x.at.on !== 'held' && x.shape !== 'cord' && x.shape !== 'litter' && Math.hypot(x.at.pose.p[0] - p[0], x.at.pose.p[2] - p[2]) < r + half(x)); }

  /* ---------- hands ---------- */
  held(b: BodyState) { const id = b.hold ?? b.drags; return id ? this.piece(id) : null; }
  /** How high the hand gets: lying, not far over its own back. */
  high(b: BodyState) { return b.lies ? Math.min(b.spec.up, b.spec.low + 0.35) : b.spec.up; }
  /** Cord that is round something. */
  tying(id: PieceId) { for (const k in this.isle.joints) if (this.isle.joints[k].cord === id) return true; return false; }
  /** How much too far a place is for this body's hand; 0 or less: in reach. */
  far(b: BodyState, p: V3) { return Math.max(Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) - b.spec.r - b.spec.out, p[1] - b.p[1] - this.high(b), b.p[1] - HOLE.most - p[1]); }
  /** The same for a piece: for that point of it which is nearest to the hand, no higher than the hand gets. */
  farOf(b: BodyState, x: Piece, pose = x.at.pose) {
    const u = wayOf(pose), A = half(x), top = b.p[1] + this.high(b); let lo = -A, hi = A;
    if (Math.abs(u[1]) > 1e-3) { const s = (top - pose.p[1]) / u[1]; if (u[1] > 0) hi = Math.max(lo, Math.min(hi, s)); else lo = Math.min(hi, Math.max(lo, s)); }
    const h = u[0] ** 2 + u[2] ** 2, s = h < 1e-6 ? (lo + hi) / 2 : ((b.p[0] - pose.p[0]) * u[0] + (b.p[2] - pose.p[2]) * u[2]) / h; return this.far(b, on(pose, Math.max(lo, Math.min(hi, s))));
  }
  /** Whether work may begin: nothing in the hands but what is set, or the thing itself. */
  free(b: BodyState, id?: PieceId) { const x = this.held(b); return !x || x.at.on === 'set' || x.id === id; }
  /** A thing one wants to lay hands on: there, in reach, in nobody else's hand. */
  get(who: ActorId, id: PieceId): { x: Piece } | (Answer & { ok: false }) {
    const x = this.piece(id), b = this.isle.bodies[who]; if (!x) return no('gone'); if (x.at.by && x.at.by !== who) return no('others-hand');
    const d = this.farOf(b, x); return d > 0 ? no('out-of-reach', d) : { x };
  }

  /* ---------- joints ---------- */
  join(j: Omit<Joint, 'id'>): Joint { const id = this.fresh('j'), r: Joint = { id, ...j, p: at3(j.p), n: [mm(j.n[0]), mm(j.n[1]), mm(j.n[2])] }; this.isle.joints[id] = r; this.stir(j.a, j.b); return r; }
  part(j: Joint) { if (!this.isle.joints[j.id]) return; delete this.isle.joints[j.id]; this.stir(j.a, j.b); if (j.cord && this.piece(j.cord)) this.spill(this.piece(j.cord)!); }
  stir(...ids: string[]) { for (const id of ids) if (Object.hasOwn(this.isle.pieces, id)) this.stirred.add(id); }
  /** A thing that lies by itself has no joints. Once something is joined to it, it rests on the ground at two places. */
  ground(x: Piece) {
    if (!half(x) ? this.jointsOf(x.id).length : this.jointsOf(x.id).some((j) => j.a === x.id && j.kind !== 'tie' && j.kind !== 'hand')) return;
    for (const s of half(x) ? [-0.9, 0.9] : [0]) { const p = on(x.at.pose, s * half(x)), h = this.land.h(p[0], p[2]); if (p[1] - thick(x) / 2 - h < 0.04) this.join({ kind: 'rest', a: x.id, b: 'ground', p: [p[0], h, p[2]], n: [0, 1, 0], tight: 1 }); }
  }
  /** What it touches where it was laid, as joints. */
  touch(x: Piece, touches: readonly Touch[]) {
    for (const t of touches) {
      const y = this.piece(t.with), h = this.hole(t.with); if (y) this.ground(y);
      const low = Math.min(on(x.at.pose, -half(x))[1], on(x.at.pose, half(x))[1]);
      this.join({ kind: t.kind, a: x.id, b: t.with, p: t.p, n: t.n, ...(t.kind === 'earth' ? { tight: 0, deep: mm(Math.max(0, Math.min(h?.deep ?? HOLE.most, (h?.p[1] ?? this.land.h(t.p[0], t.p[2])) - low))) } : { tight: 1 }) });
    }
  }
  /** All that hangs together with it, hands left out. */
  structure(id: PieceId): PieceId[] {
    const by = new Map<string, string[]>(); for (const k in this.isle.joints) { const { a, b, kind } = this.isle.joints[k]; if (kind === 'hand' || !this.isle.pieces[b]) continue; (by.get(a) ?? by.set(a, []).get(a)!).push(b); (by.get(b) ?? by.set(b, []).get(b)!).push(a); }
    const got = new Set([id]); for (const i of got) for (const n of by.get(i) ?? []) got.add(n); return [...got].sort();
  }
  full(ids: Iterable<string>) { const all = new Set<string>(); for (const i of ids) if (this.piece(i)) for (const k of this.structure(i)) all.add(k); return all.size >= STRUCTURE; }

  /* ---------- lying about ---------- */
  /** A hand has been on it: what the scenery had, it has no more. */
  took(x: Piece) { if (x.from.includes('@')) this.isle.taken[x.from] = 1; }
  /** Whether water carries it there. */
  afloat(x: Piece, pose = x.at.pose) { return floats(x) && this.land.water(pose.p[0], pose.p[2]) > AFLOAT * thick(x); }
  /** Cord that has come loose lies on the ground under the place it was. */
  spill(x: Piece) { const [px, , pz] = x.at.pose.p; x.at = { on: 'ground', pose: { p: at3([px, this.land.h(px, pz) + thick(x) / 2, pz]), q: [0, 0, 0, 1] } }; }
  /** Whether a pose runs through rock, trunk or old work (over 1 cm), or, if asked, through another piece. */
  through(x: Piece, pose: Pose, others: readonly Piece[] = []) {
    const A = half(x), n = Math.max(1, Math.ceil(A / 0.12)), r = Math.max(0.001, thick(x) / 2 - 0.01);
    for (let k = -n; k <= n; k++) { const p = on(pose, A * k / n); if (this.land.blocks(p[0], p[2], r, p[1] - r, p[1] + r, 0)) return true; if (!A) break; }
    return others.some((y) => between(x, y, pose).gap < -0.01 + bow(x) + bow(y));
  }
  /** Where hand and piece meet, for an event. */
  spot(x: Piece, b: BodyState): V3 { return on(x.at.pose, nearestOn(x, b.p)); }
  view<T>(v: T): T { return copy(v); }
}
