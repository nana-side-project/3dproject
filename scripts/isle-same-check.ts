// The isle does not know who asks. One log lived by two ids with equal rows gives the same world, letter by letter but for the id; and a world
// saved and opened again in the middle (in the middle of a tie, above all) goes on to the same end.
import { mulberry32 } from '../src/core/math';
import { makeWorld, hold, opening } from '../src/isle';
import { BODIES } from '../src/actors/bodies';
import type { V3 } from '../src/isle/types';
import { anyAct, between, check, end, flat, replay, rod, sky, wander } from './isle-kit';

const land = flat(), calm = sky(), first = { seed: 3, opening: opening(land, 0, 0) }, N = 4000;
// (a day of acts at random, stopped and walked away from)
const a = makeWorld(land, hold, first), da = a.enter('one', BODIES.newcomer, [0, 0, 0]), R = mulberry32(5); let left = 0, drive = { go: 0, pace: 0, keep: true };
for (let t = 0; t < N; t++) { if (left-- <= 0) { da.ask(anyAct(da, R)); left = Math.floor(R() * 30); drive = R() < 0.3 ? { go: wander(da, R), pace: 1, keep: false } : { go: 0, pace: 0, keep: true }; } da.drive(drive); a.step(calm); }
const log = a.log(), acts = log.filter((r) => 'do' in r[2]).length, as = (s: string, id: string) => s.replaceAll(`"${id}"`, '"*"').replaceAll(`hand:${id}`, 'hand:*');
{ const b = makeWorld(land, hold, first), d = b.enter('somebody-else', BODIES.newcomer, [0, 0, 0]); replay(b, d, log, 'one', N, calm); check(`the log of ${acts} acts lived by another: the same world`, as(a.save(), 'one') === as(b.save(), 'somebody-else')); }
{ const b = makeWorld(land, hold, first), d = b.enter('one', BODIES.dot, [0, 0, 0]); replay(b, d, log, 'one', N, calm); check('(with other numbers it is another world: the check can tell)', a.save() !== b.save()); }
let cut = '';
for (const at of [1, 137, 1000, 2503, N - 1]) {
  const b = makeWorld(land, hold, first); replay(b, b.enter('one', BODIES.newcomer, [0, 0, 0]), log, 'one', at, calm); const c = makeWorld(land, hold, b.save());
  if (c.save() !== b.save()) cut ||= `opened, it is already another at ${at}`; replay(c, c.enter('one', BODIES.newcomer, [9, 0, 9]), log, 'one', N - at, calm, at); if (c.save() !== a.save()) cut ||= `saved at ${at}`;
}
check('saved and opened in the middle: the same end', !cut, cut);
{ // in the middle of a tie
  const lay = (id: string, a: V3, b: V3) => rod(id, a, b, 0.05, { at: { on: 'ground', pose: between(a, b) } }), cord = rod('cord', [0.3, 0, 0.3], [0.31, 0, 0.3], 0.006, { stuff: 'cord', shape: 'cord', len: 12 }), o = { seed: 1, opening: [lay('p', [-0.5, 0.025, 0.4], [0.5, 0.025, 0.4]), lay('q', [0, 0.081, 0.3], [0, 0.025, 1.3]), cord] };
  const w = makeWorld(land, hold, o), d = w.enter('one', BODIES.newcomer, [0, 0, 0]), r = d.ask({ do: 'tie', a: 'p', b: 'q' }); check('a tie is begun', r.ok, r.ok ? '' : r.why);
  const on = (v: typeof w, e: typeof d, n: number) => { for (let t = 0; t < n; t++) { e.drive({ go: 0, pace: 0, keep: true }); v.step(calm); } };
  if (r.ok) { on(w, d, 100); const v = makeWorld(land, hold, w.save()); on(w, d, 400); on(v, v.enter('one', BODIES.newcomer, [0, 0, 0]), 400); check('saved and opened in the middle of a tie: the same end, and it is tied', v.save() === w.save() && Object.values(w.isle.joints).some((j) => j.kind === 'tie' && j.tight === 1)); }
}
end();
