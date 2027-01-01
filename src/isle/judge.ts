// Whether it holds: asked of the hold when hands have changed something, when the wind or the wetness has gone a step, and at a push. The answer
// is worked out at once and comes into force ten steps later (kept in `due`, so that a save in between loses nothing). If the work was changed in
// those ten steps it is asked again, once: nobody holds a falling thing up by fiddling.
import type { Joint, Piece, PieceId, Sky, V3 } from './types';
import type { Core } from './core';
import { AT_WORK, LATE, STEPS, WIND } from './limits';
import { layFree, loosen } from './hands';
import { half, mm, poseOf } from './turns';
import { thick } from './stuff';
import { clear } from './walk';

const solid = (x: Piece) => x.shape !== 'cord' && x.shape !== 'litter';
/** The wind as it is at the work, in steps of speed and turn. */
export function blowing(sky: Sky, extra = 0, from = sky.from): Sky {
  const v = Math.max(WIND.least, Math.ceil(Math.max(sky.gustMs, sky.windMs) * AT_WORK / WIND.step) * WIND.step, extra), t = 2 * Math.PI / WIND.turns;
  return { rainMmH: 0, windMs: v, gustMs: v, from: mm((((Math.round(from / t) % WIND.turns) + WIND.turns) % WIND.turns) * t), sun: [0, 1, 0] };
}
const jointsIn = (w: Core, ids: ReadonlySet<string>): Joint[] => Object.values(w.isle.joints).filter((j) => ids.has(j.a) || ids.has(j.b));
function ask(w: Core, ids: PieceId[], again: boolean, air: Sky) {
  const set = new Set(ids), joints = jointsIn(w, set), pieces = ids.map((i) => w.piece(i)!).filter((x) => x && solid(x) && x.at.on !== 'held'); if (!pieces.length || (!joints.length && pieces.every((x) => x.at.on !== 'work'))) return null;
  const r = w.hold.settle(pieces, joints, air), gave = r.gave.filter((j) => w.isle.joints[j] && !w.isle.joints[j].gave), parted = r.parted.filter((j) => w.isle.joints[j]), free = r.free.filter((i) => w.piece(i)?.at.on === 'work');
  if (gave.length || parted.length || free.length) w.isle.due.push({ tick: w.isle.tick + LATE, ids, gave, parted, free, again }); return r;
}
/** The works of what was stirred, each once. */
function works(w: Core, ids: Iterable<PieceId>) { const seen = new Set<PieceId>(), r: PieceId[][] = []; for (const i of [...ids].sort()) if (!seen.has(i) && w.piece(i)) { const l = w.structure(i); for (const k of l) seen.add(k); r.push(l); } return r; }
/** What hands have changed is asked anew: an answer on its way is dropped for it, but only once. */
function stirred(w: Core, air: Sky) {
  const ids = [...w.stirred]; w.stirred.clear();
  for (const l of works(w, ids)) {
    const on = new Set(l), old = w.isle.due.filter((d) => d.ids.some((i) => on.has(i))); if (old.some((d) => d.again)) continue;   // (it comes, and then all is asked again)
    if (old.length) w.isle.due = w.isle.due.filter((d) => !old.includes(d)); ask(w, l, old.length > 0, air);
  }
}
function comesDown(w: Core, free: PieceId[]) {
  const l = free.map((i) => w.piece(i)).filter((x): x is Piece => !!x && x.at.on === 'work'); if (!l.length) return;
  const ids = new Set(l.map((x) => x.id)), rest = w.pieces().filter((x) => !ids.has(x.id) && solid(x) && x.at.on !== 'held' && l.some((y) => Math.hypot(x.at.pose.p[0] - y.at.pose.p[0], x.at.pose.p[2] - y.at.pose.p[2]) < half(x) + half(y) + 2)), to = w.hold.fall(l, rest, w.land);
  for (const x of l) {
    const f = to[x.id], was = x.at.pose, twice = !!x.fell && w.isle.tick - x.fell.tick < 2 * STEPS; loosen(w, x); if (!f) { x.at = { on: 'ground', pose: was }; w.stirred.delete(x.id); continue; }
    x.fell = { pose: was, tick: w.isle.tick, ticks: Math.round(f.ticks) }; layFree(w, x, poseOf(f.pose)); w.stirred.delete(x.id); w.tell('fell', [x.id], x.at.pose.p, undefined, was.p[1] - x.at.pose.p[1]);
    // (it came to lie on other pieces: then it rests on them, and they carry it. Freed a second time at once, it is left to lie)
    if (!twice && x.at.on === 'ground' && x.at.pose.p[1] - thick(x) / 2 - w.land.h(x.at.pose.p[0], x.at.pose.p[2]) > 0.04) {
      const t = w.hold.lay(x, x.at.pose, w.near(x.at.pose.p, half(x) + 0.5, x.id), [], w.land); if (t && Math.hypot(...t.pose.p.map((v, i) => v - x.at.pose.p[i])) < 0.02) { x.at = { on: 'work', pose: x.at.pose }; w.touch(x, t.touches); }
    }
  }
  for (const id in w.isle.bodies) clear(w, w.isle.bodies[id]);
}
function inForce(w: Core) {
  const now = w.isle.due.filter((d) => d.tick <= w.isle.tick); if (!now.length) return; w.isle.due = w.isle.due.filter((d) => d.tick > w.isle.tick);
  for (const d of now) {
    for (const i of d.gave) { const j = w.isle.joints[i]; if (j && !j.gave) { j.gave = true; w.tell(j.kind === 'rest' || j.kind === 'fork' ? 'slid' : 'sagged', [j.a, j.b], j.p); } }
    for (const i of d.parted) { const j = w.isle.joints[i]; if (j) { w.part(j); w.tell('parted', [j.a, j.b], j.p); } }
    comesDown(w, d.free); w.stir(...d.ids);
  }
}
/** A push: until the hold knows one, it is the wind that would press as hard on the whole of it. It sways by how hard that is for it. */
function pushed(w: Core, { id, way, kg }: { id: PieceId; way: V3; kg: number }, air: Sky) {
  const l = w.structure(id), area = l.reduce((a, i) => { const x = w.piece(i)!; return a + (solid(x) ? x.len * Math.max(x.d0, x.d1) : 0); }, 0) || 0.1, v = Math.min(20, Math.sqrt(2 * 0.15 * kg * 9.8 / (1.2 * 1.1 * area)));
  const r = ask(w, l, false, blowing({ ...air, gustMs: 0, windMs: 0 }, Math.max(v, air.gustMs), Math.atan2(-way[0], -way[2]))), x = w.piece(id)!; w.tell('swayed', [id], x.at.pose.p, undefined, Math.round(Math.min(1, Math.max(0, ...Object.values(r?.use ?? {}))) * 5) / 5);
}
/** At the end of every step. */
export function judge(w: Core) {
  const air = blowing(w.sky), key = `${air.gustMs} ${air.from}`; if (w.pushed) { if (w.piece(w.pushed.id)) pushed(w, w.pushed, air); w.pushed = null; }
  // (another wind: asked of all that stands. What hands did not change does not put an answer off)
  if (w.isle.tick % STEPS === 0 && key !== w.air) { w.air = key; for (const x of w.pieces()) if (x.at.on === 'work' && solid(x)) w.soaked.add(x.id); }
  if (w.soaked.size) { for (const l of works(w, w.soaked)) if (!w.isle.due.some((d) => d.ids.some((i) => l.includes(i)))) ask(w, l, false, air); w.soaked.clear(); }
  for (let k = 0; k < 6; k++) { if (k === 0) { stirred(w, air); inForce(w); } if (!w.stirred.size) break; stirred(w, air); } w.stirred.clear();
}
