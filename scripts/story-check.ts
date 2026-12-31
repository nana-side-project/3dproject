// Headless check of the storyteller (?film=1: src/live/story.ts): stand-in residents, a lens that has a good place for
// everything (shots.ts blindLens), ticked at 10 Hz. The first few; the lock, the appointments and the rest come with them.
//   takes     something to look at within a second, and a matter named for a few seconds
//   answer    on the way: the picture waits where the deed will be; the deed's end and what comes after are on the air
//   leaves    two pictures running are never the same one
//   blind     what a dive will bring up is known as it begins (task.data.prey): never read
//   island    with the matters at rest and the light going, the island
// Usage: npx tsx scripts/story-check.ts
import { makeStory } from '../src/live/story';
import { blindLens, type Wish } from '../src/live/shots';

let fail = 0; const row = (ok: boolean, text: string) => { if (!ok) fail++; console.log(`${text} — ${ok ? 'PASS' : 'FAIL'}`); };
const mk = (id: string) => ({ id, act: 'idle', pos: { x: 0, y: 0, z: 0 }, sp: { speed: 0.5 }, mo: { look: null as any }, task: null as any, talk: null, saying: '' });
const dot = mk('dot'), rakko = mk('rakko'), R = { list: [dot, rakko] }; let t = 0, wishes: Wish[] = [];
const lens = blindLens(), film = { lens, sky: { wishes: () => wishes, shown: () => { wishes = []; } }, world: { clockMs: () => t * 1000, look: (id: string) => R.list.find((r) => r.id === id)!.mo.look } };
const S = makeStory({ residents: () => R, watched: () => dot, watch: () => {}, speaking: () => false, film });
const run = (s: number, each: () => void = () => {}) => { for (let i = 0; i < s * 10; i++) { t += 0.1; each(); lens.step(0.1); S.tick(0.1); } };
const guard = (data: any) => new Proxy(data, { get(o, k) { if (k === 'prey') row(false, 'blind: a dive\'s catch was read ahead of its time'); return o[k]; } });

rakko.task = { kind: 'float', x: 0, z: 0, act: 'float', dur: 1e4, t: 0, arrived: true };
dot.task = { kind: 'craft', x: 20, z: 0, act: 'work', dur: 20, t: 0, arrived: false };
run(1); row(!!lens.on() && S.lead()?.id === 'work:dot' && S.nameOn(), `takes: ${S.lead()?.id}, ${lens.on()?.shot.size}`);
run(39.5, () => { dot.pos.x = Math.min(20, dot.pos.x + 0.05); }); row(!!lens.on()?.shot.ahead, `answer: arriving, on ${lens.on()?.shot.id}`);
dot.task.arrived = true; run(20, () => { dot.task.t += 0.1; }); const end = lens.on()?.shot;
dot.task = { kind: 'after', x: 20, z: 0, act: 'look', dur: 8, t: 0, arrived: true, data: { of: 'craft' } }; run(8, () => { dot.task.t += 0.1; });
row(end?.who === 'dot' && lens.on()?.shot.who === 'dot' && !!S.threads().find((q) => q.id === 'work:dot')?.seen.after, `answer: the end on ${end?.id}, after on ${lens.on()?.shot.id}`);
dot.task = null; rakko.task = { kind: 'forage', x: 5, z: 5, act: 'dive', dur: 40, t: 0, arrived: true, data: guard({ patch: 'p', prey: 'crab' }) }; run(40, () => { rakko.task.t += 0.1; });
row(S.lead()?.who[0] === 'rakko', `blind: on ${S.lead()?.id}`);
row(S.log.every((c, i) => !i || c.size !== S.log[i - 1].size || c.who !== S.log[i - 1].who || c.thread !== S.log[i - 1].thread), `leaves: ${S.log.length} cuts: ${S.log.map((c) => c.size).join(' ')}`);
rakko.task = dot.task = null; wishes = [{ id: 'sky:light', size: 'island', weight: 1, min: 18, max: 40 }]; run(50);
row(S.log.some((c) => c.size === 'island' && !!c.join), `island: ${S.log.filter((c) => c.size === 'island').map((c) => c.join)}`);
console.log(fail ? `${fail} FAIL` : 'PASS'); process.exit(fail ? 1 : 0);
