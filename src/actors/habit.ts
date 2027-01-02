// A simple habit that makes itself a dry place to lie in: no AI, nothing kept from one day to the next, and no plan but its own numbers (trial.md 8).
// It has the same Door as anyone's keys. It sets one piece, lets go, and looks. What has come down it does not do the same way again: deeper by a
// third, or lower by a fifth; after three falls it is tired of the place and begins anew five metres on.
// wind: the heading the wind is felt to come from. The View does not tell it (a person sees it in leaves and rain), so whoever seats the habit does.
import type { Act, Actor, Door, Pose, SeenPiece, V3 } from '../isle/types';
import { bring, cutTo, pole, post, stands, take } from './build';
import { best, place, standBy } from './eye';
import { between, deed, endOf, face, forkEnd, gapXZ, isFork, onLine, pieceOf, turned, wait, walk, why, type Steps } from './hand';

export interface HabitWay { wind: () => number; /** frame and ribs alone, no leaves */ bare?: boolean }
interface Work { /** what it digs and how high it goes now; changed by each fall */ deep: number; high: number; falls: number; round: number }
const WIDE = 0.4, LAP = 0.27, SLOPE = 0.66, HIGH = 0.7;   // m the roof goes past the body; m from one row of leaves to the next; rad: how steep the ribs lie (at 45 degrees leaves as slippery as ours slid off; flatter and as high, they do not reach); how high the pole lies, a share of its reach
const thick = (x: SeenPiece) => Math.max(x.d0, x.d1), rod = (x: SeenPiece) => x.shape === 'rod';

function* shelter(door: Door, o: HabitWay, w: Work, say: (s: string) => void, lying: () => void): Steps<string> {
  const s = door.view().me.spec, from = o.wind(), f: V3 = [Math.sin(from), 0, Math.cos(from)], e: V3 = [Math.cos(from), 0, -Math.sin(from)], back: V3 = [-f[0], 0, -f[2]], over = s.long + WIDE, run = w.high / Math.tan(SLOPE), home = door.view().me.p;
  const at = (c: V3, a: number, b: number): V3 => { const x = c[0] + e[0] * a + f[0] * b, z = c[2] + e[2] * a + f[2] * b; return [x, door.view().ground(x, z).h, z]; };   // (a along the pole, b toward the wind)
  say('a place'); const spot = place(door.view(), home, e, over + 0.9, run + 1.6, w.round ? 4 : 0.5, w.round ? 8 : 5); if (!spot) return 'no free place'; const mid = spot.at, c: V3 = [mid[0] - f[0] * run * 0.4, 0, mid[2] - f[2] * run * 0.4];   // (c: under the middle of the pole)
  const yard = at(c, 0, -1.5); for (const id of spot.lies) yield* bring(door, id, at(c, over, -1.8), 0.5);
  say('an edge'); const edge = best(door.view(), (x) => (x.edge ? 2 / x.edge : Infinity)); if (edge && gapXZ(edge.at.pose.p, yard) > 0.8) yield* bring(door, edge.id, yard, 0.3);

  /* ---------- two posts and a pole ---------- */
  const mine = new Set<string>(), no = new Set<string>(), want = w.high + w.deep, posts: { id: string; up: 0 | 1; top: V3; at: V3 }[] = [];
  const fell = (what: string) => { w.falls++; if (w.falls % 2) w.deep = Math.min(0.55, w.deep * 4 / 3); else w.high *= 0.8; return `${what} came down`; };
  for (const a of [-over / 2, over / 2]) {
    say(`post ${posts.length + 1}`); let id = '';
    while (!id) {
      const x = best(door.view(), (q) => (rod(q) && isFork(q) && thick(q) >= 0.035 && q.len >= want - 0.06 ? (q.len > want + 0.12 ? 6 : 0) : Infinity), new Set([...mine, ...no])); if (!x) return 'no fork long enough'; if (yield* bring(door, x.id, yard, 0.5)) { no.add(x.id); continue; }
      if (x.len > want + 0.12) { const out = { id: '' }; if (yield* cutTo(door, x.id, want, forkEnd(x), out)) { no.add(x.id); continue; } id = out.id; } else id = x.id;
    }
    mine.add(id); const p = { id, up: forkEnd(pieceOf(door.view(), id)!), top: mid, at: at(c, a, 0) }, bad = yield* post(door, id, p.at, { deep: w.deep, up: p.up, along: e }, p); if (bad) return `post: ${bad}`; yield* wait(door, 1.5); if (!stands(door.view(), id, p.up, p.top)) return fell('a post'); posts.push(p);
  }
  const [A, B] = posts; say('the pole'); let beam = '';
  while (!beam) {
    const need = gapXZ(A.top, B.top) + 0.25, x = best(door.view(), (q) => (rod(q) && !isFork(q) && thick(q) >= 0.03 && thick(q) <= 0.075 && q.len >= need ? (q.len > need + 0.5 ? 5 : 0) + Math.abs(q.bend) * 20 : Infinity), new Set([...mine, ...no])); if (!x) return 'no pole long enough'; if (yield* bring(door, x.id, yard, 0.5)) { no.add(x.id); continue; }
    if (x.len > need + 0.5) { const out = { id: '' }; if (yield* cutTo(door, x.id, need + 0.1, x.d0 > x.d1 ? 0 : 1, out)) { no.add(x.id); continue; } beam = out.id; } else beam = x.id;
  }
  mine.add(beam); const bad = yield* pole(door, beam, A, B, B.at, at(c, 0, -1)); if (bad) return `pole: ${bad}`; yield* wait(door, 1.5); const lies = pieceOf(door.view(), beam); if (!lies || lies.at.on === 'ground') return fell('the pole'); const beamAt = lies.at.pose;

  /* ---------- ribs, from the low side up over the pole ---------- */
  const a0 = endOf(lies, 0), b0 = endOf(lies, 1), onBeam = (a: number): V3 => { const t = ((c[0] + e[0] * a - a0[0]) * e[0] + (c[2] + e[2] * a - a0[2]) * e[2]) / ((b0[0] - a0[0]) * e[0] + (b0[2] - a0[2]) * e[2]); return onLine(lies, t); };
  const ribs: { id: string; a: number; foot: V3; top: V3 }[] = [], n = Math.max(3, Math.ceil((over - 0.1) / 0.36) + 1), moved = () => { const v = door.view(), q = pieceOf(v, beam); return !q || q.at.on === 'ground' || gapXZ(q.at.pose.p, beamAt.p) > 0.15 || Math.abs(q.at.pose.p[1] - beamAt.p[1]) > 0.12 || posts.some((p) => !stands(v, p.id, p.up, p.top, 0.2)); };
  for (let i = 0; i < n; i++) {
    say(`rib ${i + 1}`); const a = (over - 0.16) * (i / (n - 1) - 0.5), q = onBeam(a), foot = at(c, a, run), L = Math.hypot(run, q[1] - foot[1]) + 0.26; let id = '';
    while (!id) { const x = best(door.view(), (x) => (rod(x) && !isFork(x) && thick(x) >= 0.018 && thick(x) <= 0.05 && x.len >= L ? (x.len > L + 0.45 ? 4 : 0) + Math.abs(x.bend) * 60 : Infinity), new Set([...mine, ...no])); if (!x) break; if (x.len > L + 0.45) { if (yield* bring(door, x.id, yard, 0.5)) { no.add(x.id); continue; } const out = { id: '' }; if (yield* cutTo(door, x.id, L + 0.06, x.d0 > x.d1 ? 0 : 1, out)) { no.add(x.id); continue; } id = out.id; } else id = x.id; }
    if (!id) { if (ribs.length >= 3) break; return 'no rods for ribs'; } mine.add(id);
    const err = yield* lay(door, id, () => { const x = pieceOf(door.view(), id)!, r = thick(x) / 2, g: V3 = [foot[0], foot[1] + r, foot[2]], t: V3 = [q[0], q[1] + (thick(lies) / 2 + r) / Math.cos(SLOPE) + 0.01 + 0.3 * x.bend * x.len, q[2]], l = Math.hypot(t[0] - g[0], t[1] - g[1], t[2] - g[2]), z: V3 = [g[0] + (t[0] - g[0]) / l * x.len, g[1] + (t[1] - g[1]) / l * x.len, g[2] + (t[2] - g[2]) / l * x.len]; return { do: 'set', pose: sagging(x.d0 < x.d1 ? between(g, z) : between(z, g)) }; }, [foot, q], [f, back, e, [-e[0], 0, -e[2]]], true);
    if (err) { no.add(id); if (no.size > 12) return `rib: ${err}`; if (door.view().me.hold) yield* deed(door, { do: 'drop' }); continue; } yield* wait(door, 0.8); if (moved()) return fell('the frame'); const x = pieceOf(door.view(), id)!; if (x.at.on === 'ground') { mine.delete(id); no.add(id); i--; if (no.size > 12) return fell('a rib'); continue; } const lo = endOf(x, 0)[1] < endOf(x, 1)[1] ? 0 : 1; ribs.push({ id, a, foot: endOf(x, lo), top: endOf(x, lo ? 0 : 1) });
  }
  if (o.bare) return '';

  /* ---------- leaves, the lowest row first, each half over the one before ---------- */
  const g0 = at(c, 0, run), t0 = onBeam(0), up: V3 = (() => { const d: V3 = [t0[0] - g0[0], t0[1] + 0.03 - g0[1], t0[2] - g0[2]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; })(), all = Math.hypot(run, t0[1] - g0[1]), cols = Math.ceil((over - 0.1) / 0.54), rows = Math.max(2, Math.ceil((all - 0.3) / LAP) + 1); let lost = 0, laid = 0;
  const nrm: V3 = [up[1] * e[2] - up[2] * e[1], up[2] * e[0] - up[0] * e[2], up[0] * e[1] - up[1] * e[0]], m: V3 = nrm[1] < 0 ? [-nrm[0], -nrm[1], -nrm[2]] : nrm;
  const q0 = turned([m[1] * up[2] - m[2] * up[1], m[2] * up[0] - m[0] * up[2], m[0] * up[1] - m[1] * up[0]], m, up);
  // Twice over, the second time half a bundle aside: what one lets through the other stops. Then a look: where one has slid off, another goes.
  const slots: { a: number; r: number; up: number; id: string; p: V3 }[] = []; for (const two of [0, 1]) for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) slots.push({ a: (k - (cols - 1) / 2) * (over - 0.5) / Math.max(1, cols - 1) + (two ? (r % 2 ? -0.24 : 0.24) : 0), r, up: two * 0.04, id: '', p: mid });
  const gone = (q: (typeof slots)[number]) => { const y = q.id ? pieceOf(door.view(), q.id) : undefined; return !y || y.at.on === 'ground' || gapXZ(y.at.pose.p, q.p) > 0.2 || Math.abs(y.at.pose.p[1] - q.p[1]) > 0.2; };
  for (let look = 0; look < 3; look++) for (const q of slots) {
    if (!gone(q)) continue; if (q.id) mine.delete(q.id); q.id = ''; if (look) lost++; if (lost > 16) break; say(`leaves ${laid + 1}`);
    const d = Math.min(all + 0.05, 0.27 + q.r * LAP), h = at(c, q.a, run), k = 0.05 + q.r * 0.008 + q.up, p: V3 = [h[0] + up[0] * d + m[0] * k, h[1] + up[1] * d + m[1] * k, h[2] + up[2] * d + m[2] * k];
    const x = best(door.view(), (x) => (x.shape === 'bundle' ? 0 : Infinity), new Set([...mine, ...no])); if (!x) { if (laid > 4) break; return 'no leaves'; } mine.add(x.id);
    const err = yield* lay(door, x.id, () => ({ do: 'set', pose: { p, q: q0 } }), [p], [f, back, e, [-e[0], 0, -e[2]]]); if (err) { if (door.view().me.hold) yield* deed(door, { do: 'drop' }); mine.delete(x.id); if (look || err.startsWith('take')) no.add(x.id); if (++lost > 16) break; continue; }
    yield* wait(door, 0.8); if (moved()) return fell('the frame'); const y = pieceOf(door.view(), x.id); if (!y || y.at.on === 'ground') { mine.delete(x.id); if (++lost > 16) return fell('the leaves'); continue; } q.id = x.id; q.p = y.at.pose.p; laid++;
  }
  /* ---------- and under it ---------- */
  say('lying down'); const bed = at(c, 0, Math.min(run * 0.45, s.r + 0.12)), before = at(c, 0, -s.r - 0.35); if (!(yield* walk(door, before, 0.15))) return 'no way to the open side'; yield* deed(door, { do: 'lie' }); yield* walk(door, bed, 0.06, { most: 60 }); lying();
  for (let t = 0; ; t++) { door.drive({ go: Math.atan2(e[0], e[2]), pace: 0, keep: false }); yield; if (t % 20 === 19 && moved()) { yield* deed(door, { do: 'up' }); return fell('it all, over me,'); } }   // (it lies there as long as that stands over it)
}
/** The same, rolled so that its crook hangs down (a piece's crook is to its own +z): so it does not roll over. */
function sagging(a: Pose): Pose { const r = Math.SQRT1_2, [x, y, z, w] = a.q; return { p: a.p, q: [(x + w) * r, (y + z) * r, (z - y) * r, (w - x) * r] }; }
/** Fetches a thing and lays it where `act` says, from wherever the hand gets there; hands off. */
function* lay(door: Door, id: string, act: () => Act, at: readonly V3[], ways: readonly V3[], firm = false): Steps<string> {
  const no = yield* take(door, id); if (no) return `take: ${no}`; let said = 'no place to stand';
  for (const p of at) for (const c of standBy(door, p, ways, id).slice(0, 5)) { if (!(yield* walk(door, c, 0.35, { but: id, most: 120 })) || !(yield* walk(door, c, 0.08, { but: id, most: 8 }))) { if (!door.feel(act()).ok) continue; } yield* face(door, p); const a = act(), f = door.feel(a); if (!f.ok) { said = why(f); continue; } if (f.touches && f.touches.every((t) => t.what === 'ground')) { said = 'only the ground is under it'; continue; } const r = yield* deed(door, a); if (!r.ok) { said = why(r); continue; }
    if (firm) { const x = pieceOf(door.view(), id)!; yield* deed(door, { do: 'press', id, end: endOf(x, 0)[1] < endOf(x, 1)[1] ? 0 : 1 }); }   // (its foot into the sand; where it will not go in, it stands as it stands)
    yield* deed(door, { do: 'let' }); return ''; }
  return said;
}
/** The habit. done: it lies under what it has made (and begins again if that comes down), or has given up; says: how far it is; falls: how often something came down. */
export function habit(o: HabitWay): Actor & { readonly done: boolean; readonly says: string; readonly falls: number; readonly made: boolean } {
  const w: Work = { deep: 0.39, high: 0, falls: 0, round: 0 }, me = { done: false, says: '', made: false, get falls() { return w.falls; }, step(door: Door) {
    run ??= (function* () {
      w.high = door.view().me.spec.up * HIGH;
      for (let k = 0; k < 9; k++) { const no = yield* shelter(door, o, w, (s) => { me.says = s; }, () => { me.made = me.done = true; me.says = 'lying under it'; }); if (!no) return 'the frame is there'; me.made = me.done = false; me.says = no; if (door.view().me.hold) yield* deed(door, { do: door.feel({ do: 'let' }).ok ? 'let' : 'drop' }); if (/^no /.test(no)) return no; if (w.falls && w.falls % 3 === 0) w.round++; } return `given up: ${me.says}`;
    })();
    if (over) return door.drive({ go: door.view().me.head, pace: 0, keep: false }); const r = run.next(); if (r.done) { over = me.done = true; me.says = r.value; door.drive({ go: door.view().me.head, pace: 0, keep: false }); }
  } }; let run: Steps<string> | null = null, over = false; return me;
}
