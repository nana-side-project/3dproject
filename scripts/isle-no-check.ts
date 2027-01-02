// A refusal changes nothing: the state's text before and after is equal, for `ask` refused and for `feel` always. And every reason of the
// contract that the trial can give is given at least once, each where it is due.
import { mulberry32 } from '../src/core/math';
import { makeWorld, hold, opening } from '../src/isle';
import type { Act, Door, Why, World } from '../src/isle/types';
import { BODIES } from '../src/actors/bodies';
import { anyAct, between, check, end, flat, rod, sky, wander } from './isle-kit';

const seen = new Set<Why>(); let moved = '', felt = '', n = 0;
for (let s = 1; s <= 5; s++) {
  const R = mulberry32(100 + s), land = flat(), w = makeWorld(land, hold, { seed: s, opening: opening(land, 0, 0) }), doors = [w.enter('a', BODIES.newcomer, [0, 0, 0]), w.enter('b', BODIES.rakko, [1, 0, 1])];
  for (let k = 0; k < 3000; k++) {
    const d = doors[k % 2], a = anyAct(d, R), t0 = w.save(); d.feel(a); if (w.save() !== t0) felt ||= JSON.stringify(a);
    const r = d.ask(a); n++; if (!r.ok) { seen.add(r.why); if (w.save() !== t0) moved ||= `${JSON.stringify(a)} ${r.why}`; }
    const walk = R() < 0.3, go = walk ? wander(d, R) : 0; for (let t = 0; t < 1 + R() * 25; t++) { for (const q of doors) q.drive(walk && q === d ? { go, pace: 1, keep: false } : { go: 0, pace: 0, keep: true }); w.step(sky()); }
  }
}
check(`of ${n} asks no refused one changed anything`, !moved, moved); check('feeling changes nothing', !felt, felt);

/* each reason where it is due */
const one = (o: { land?: Parameters<typeof flat>[0]; pieces?: ReturnType<typeof rod>[] } = {}): [World, Door] => { const w = makeWorld(flat(o.land), hold, { seed: 1, opening: o.pieces ?? [] }); return [w, w.enter('a', BODIES.newcomer, [0, 0, 0])]; };
const due = (why: Why, [w, d]: [World, Door], a: Act, before: Act[] = []) => {
  for (const b of before) { d.ask(b); for (let t = 0; t < 40; t++) { d.drive({ go: 0, pace: 0, keep: true }); w.step(sky()); } }
  const t0 = w.save(), r = d.ask(a); check(`${a.do} is answered "${why}"`, !r.ok && r.why === why && w.save() === t0, r.ok ? 'it was allowed' : r.why);
};
const near = (id: string, d = 0.05, len = 1.2) => rod(id, [-len / 2, d / 2, 0.4], [len / 2, d / 2, 0.4], d), up = between([0.3, 0, 0.3], [0.3, 1.2, 0.3]);
due('gone', one(), { do: 'take', id: 'x' }); due('out-of-reach', one({ pieces: [rod('x', [5, 0.03, 0], [6, 0.03, 0], 0.05)] }), { do: 'take', id: 'x' });
due('hands-empty', one(), { do: 'drop' }); due('hands-full', one({ pieces: [near('x'), near('y')] }), { do: 'take', id: 'y' }, [{ do: 'take', id: 'x' }]);
due('too-heavy', one({ pieces: [near('x', 0.2, 2)] }), { do: 'take', id: 'x' }); due('needs-edge', one({ pieces: [near('x')] }), { do: 'cut', id: 'x', x: 0 });
due('needs-cord', one({ pieces: [near('x'), near('y')] }), { do: 'tie', a: 'x', b: 'y' }); due('too-thick', one({ pieces: [near('x', 0.05)] }), { do: 'snap', id: 'x', x: 0 });
due('too-hard-here', one({ land: { soft: 0 } }), { do: 'dig', at: [0, 0, 0.4], deep: 0.3 }); due('not-dry-land', one({ land: { h: -0.4, water: 0.4 } }), { do: 'dig', at: [0, -0.4, 0.4], deep: 0.3 });
due('touches-nothing', one({ pieces: [near('x')] }), { do: 'set', pose: { ...up, p: [0.3, 1, 0.3] } }, [{ do: 'take', id: 'x' }]);
{ const [w, d] = one({ pieces: [near('x')] }), b = w.enter('b', BODIES.newcomer, [0, 0, 0.8]); b.ask({ do: 'take', id: 'x' }); for (let t = 0; t < 40; t++) { b.drive({ go: 0, pace: 0, keep: true }); w.step(sky()); } due('others-hand', [w, d], { do: 'take', id: 'x' }); }
{ // walked away from in the middle of digging: half a hole
  const [w, d] = one(), r = d.ask({ do: 'dig', at: [0, 0, 0.4], deep: 0.35 }); let end = false; for (let t = 0; r.ok && t < r.took * 10; t++) { d.drive({ go: 0, pace: 0, keep: true }); w.step(sky()); } for (let t = 0; t < 40; t++) { d.drive({ go: 3.14, pace: 1, keep: true }); end ||= w.step(sky()).some((h) => h.what === 'stopped'); }
  const l = Object.values(w.isle.holes); check('walked away from in the middle of digging: half a hole', l.length === 1 && Math.abs(l[0].deep - 0.175) < 0.05 && end && !w.isle.deeds.a, l.map((h) => `${h.deep} m`).join(', ') || 'no hole'); }
check('no deed of the trial is called no deed', !seen.has('not-a-deed')); console.log(`reasons met by chance: ${[...seen].join(', ')}`);
end();
