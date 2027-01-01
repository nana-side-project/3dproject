// Nothing comes from nothing and nothing goes into nothing: after each of 100,000 acts at random, what the pieces hold = open + in - out, per
// stuff, in whole milligrams. It fails too while a deed of the trial has never once been carried out: a book nobody writes in balances by itself.
import { mulberry32 } from '../src/core/math';
import { makeWorld, hold, opening } from '../src/isle';
import type { Act, Piece } from '../src/isle/types';
import { BODIES } from '../src/actors/bodies';
import { anyAct, check, DEEDS, end, flat, gap, sky, wander } from './isle-kit';

// (the stock drawn together about the middle, so that most of it is in reach of most places)
const heap = (l: Piece[]) => l.map((x) => ({ ...x, at: { ...x.at, pose: { ...x.at.pose, p: [x.at.pose.p[0] * 0.18, x.at.pose.p[1], x.at.pose.p[2] * 0.18] as const } } }));
const N = Number(process.env.ACTS ?? 100000), SEEDS = 10; let asked = 0, off = ''; const done = new Map<string, number>(), said = new Map<string, number>();
for (let s = 1; s <= SEEDS && !off; s++) {
  const R = mulberry32(s), land = flat(), w = makeWorld(land, hold, { seed: s, opening: heap(opening(land, 0, 0, s)) }), door = w.enter('a', BODIES.newcomer, [0, 0, 0]); off = gap(w.isle); let now: Act['do'] = 'stop';   // (now: the deed begun last, maybe acts ago)
  for (let k = 0; k < N / SEEDS && !off; k++) {
    const a = anyAct(door, R), r = door.ask(a); asked++; if (r.ok) now = a.do; said.set(r.ok ? 'yes' : r.why, (said.get(r.ok ? 'yes' : r.why) ?? 0) + 1);
    const out = r.ok && R() < 0.35, steps = out ? Math.min(1400, Math.ceil(r.took * 20) + 2) : 1 + Math.floor(R() * (r.ok ? 30 : 2)), walk = !out && R() < 0.25, go = walk ? wander(door, R) : 0;   // (a third of them worked to the end, the others stopped or walked away from)
    for (let t = 0; t < steps && !off; t++) {
      door.drive(walk ? { go, pace: 1, keep: false } : { go: 0, pace: 0, keep: true });
      for (const h of w.step(sky(0, 0, k % 400 < 40 ? 5 : 0))) if (h.what === 'done') done.set(now, (done.get(now) ?? 0) + 1);
      off = gap(w.isle);
    }
    if (off) off = `seed ${s}, act ${k} ${JSON.stringify(a)}: ${off}`;
  }
}
console.log(`answers: ${[...said].map(([k, n]) => `${k} ${n}`).join(', ')}`); console.log(`carried out: ${[...done].map(([k, n]) => `${k} ${n}`).join(', ')}`);
check(`the book balances after each of ${asked} acts`, !off && asked >= N, off);
{ const no = DEEDS.filter((d) => d !== 'stop' && !done.get(d)); check('every deed of the trial was carried out at least once', !no.length, `never: ${no.join(', ')}`.repeat(+!!no.length)); }
end();
