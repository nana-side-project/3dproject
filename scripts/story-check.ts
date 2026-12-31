// Headless check of the storyteller (?film=1: src/live/story.ts): stand-in residents who walk and work, a lens that has a
// good place for everything (shots.ts blindLens), ticked at 10 Hz.
//   takes      something to look at within a second, a matter named for a few seconds
//   lock       from 15 s before a deed taken up to the end of what comes after, nobody else's picture and none of the island;
//              what it goes to and the face that sees the result are both in it
//   breaks     a body in danger does break it, and a first of the island's; a line is let finish before
//   promise    away with another while one is on its way: back 5 s or more before the answer
//   two        never more than two matters at a time; a third waits
//   vain       it does not come: 10 s, then where it is instead, the matter closed
//   turns      two pictures never take turns (A-B-A-B), never the same one twice running; none under 4 s
//   rests      all at rest: not residents in turn by the clock, no picture over 2 minutes
//   island     no island picture without a join; one wished for does come
//   work       a minute at its work: no picture of it standing there over 15 s, its hands once and for 6 s or more
//   aside      another matter while one is on its way: not over 35 s of it together
//   ponder     a moment's thought by habit starts no picture
//   empty      a lens that has found nothing yet: it waits, and takes the first there is
//   blind      nothing drawn ahead of its time (task.data.prey) and no chance (Math.random)
// Usage: npx tsx scripts/story-check.ts
import fs from 'node:fs'; import path from 'node:path';
import { makeStory } from '../src/live/story';
import { blindLens, type Shot, type Wish } from '../src/live/shots';

let fail = 0, peeked = 0, dice = 0; const row = (ok: boolean, text: string) => { if (!ok) fail++; console.log(`${text} — ${ok ? 'PASS' : 'FAIL'}`); };
const rnd = Math.random; Math.random = () => { dice++; return rnd(); };
const guard = (data: any) => new Proxy(data, { get(o, k) { if (k === 'prey') peeked++; return o[k]; }, ownKeys(o) { peeked++; return Reflect.ownKeys(o); } });
type R = ReturnType<typeof mk>;
const mk = (id: string, x = 0, z = 0) => ({ id, act: 'idle', pos: { x, y: 0, z }, head: 0, sp: { speed: 0.5 }, mo: { look: null as any, why: '' }, task: null as any, talk: null as any, saying: '', holding: '', wet: false, path: null });

/** An island of stand-ins: `go` gives one a deed; they walk to it, work, and look at it for 6 s (as film-life.ts has them). */
function island(o: { good?: (s: Shot) => boolean; wishes?: () => Wish[] } = {}) {
  const l = { dot: mk('dot'), rakko: mk('rakko', 40, 0), kame: mk('kame', 0, 60), lantern: mk('lantern', -50, 0) }, list = Object.values(l), lens = blindLens(o.good); let t = 0, speaking = false;
  const film: any = { lens, sky: { wishes: () => o.wishes?.() ?? [], shown() {} }, world: { clockMs: () => t * 1000, look: (id: string) => list.find((r) => r.id === id)!.mo.look } };
  const S = makeStory({ residents: () => ({ list }), watched: () => null, watch() {}, speaking: () => speaking, film } as any), air: { t: number; s: Shot }[] = [];
  const task = (r: R, kind: string, x: number, z: number, dur: number, data: any = {}) => (r.task = { kind, x, z, act: kind === 'forage' ? 'dive' : 'work', dur, t: 0, arrived: false, data: guard(data) });
  const rest = (r: R, kind = 'rest') => (r.task = { kind, x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e4, t: 0, arrived: true });
  const run = (s: number, each: () => void = () => {}) => { for (let i = 0; i < Math.round(s * 10); i++) {
    t += 0.1; each();
    for (const r of list) { const k = r.task; if (!k) continue; const d = Math.hypot(k.x - r.pos.x, k.z - r.pos.z); if (!k.arrived) { const m = Math.min(d, r.sp.speed * 0.1); if (d > 0.01) { r.pos.x += (k.x - r.pos.x) / d * m; r.pos.z += (k.z - r.pos.z) / d * m; } if (d - m < 0.05) k.arrived = true; } else if ((k.t += 0.1) >= k.dur) { if (k.kind === 'after' || k.stays) rest(r); else r.task = { kind: 'after', x: r.pos.x, z: r.pos.z, act: 'look', dur: 6, t: 0, arrived: true, data: { of: k.kind, x: k.x, y: 0, z: k.z } }; } }
    lens.step(0.1); S.tick(0.1); const s = lens.on()?.shot; if (s) air.push({ t, s });
  } };
  for (const r of list) rest(r); return { ...l, S, lens, air, task, rest, run, now: () => t, say: (r: R, x: string) => { r.saying = x; speaking = !!x; } };
}
/** The pictures one after another. */
const pics = (air: { t: number; s: Shot }[]) => { const o: { s: Shot; a: number; b: number }[] = []; for (const q of air) { const p = o.at(-1); if (p && p.s.id === q.s.id) p.b = q.t; else o.push({ s: q.s, a: q.t, b: q.t }); } return o; };
const key = (s: Shot) => `${s.size} ${s.who ?? s.id}`, all: ReturnType<typeof pics>[] = [];

{ // ---- a deed from the coming to what comes after
  const I = island({ wishes: () => [{ id: 'sky:light', size: 'island', weight: 1, min: 15, max: 40 }] }); I.run(1); row(!!I.lens.on() && I.S.nameOn(), `takes: ${I.lens.on()?.shot.id}`);
  I.task(I.dot, 'craft', 40, 20, 30); I.run(88.5); const at = I.now(); I.run(42);   // (89 s of way)
  const l = I.air.filter((q) => q.t > at - 14 && q.t < at + 35), other = l.filter((q) => q.s.who !== 'dot');
  row(!other.length, `lock: ${pics(l).map((p) => p.s.size).join(' ')}${other.length ? `, ${other.length / 10} s of ${other[0].s.id}` : ''}`);
  const seen = l.some((q) => q.s.size === 'seen' || q.s.size === 'hands'), face = I.air.some((q) => q.t > at + 30 && q.s.size === 'face' && q.s.who === 'dot'); row(seen && face, `lock: with what it is at (${seen}) and the face after (${face})`); row(I.S.deeds.at(-1)?.how === 'whole', `lock: the deed kept ${I.S.deeds.at(-1)?.how}`);
  all.push(pics(I.air));
}
{ // ---- what may break into it
  const I = island(); I.task(I.dot, 'craft', 10, 0, 60); I.run(30); const on = I.lens.on()?.shot.who; I.say(I.dot, 'mm'); I.run(1);
  I.rakko.task = { kind: 'shiver', x: 40, z: 0, act: 'shiver', dur: 60, t: 0, arrived: true }; I.run(3); const held = I.lens.on()?.shot.who; I.say(I.dot, ''); I.run(3); row(on === 'dot' && held === 'dot' && I.lens.on()?.shot.who === 'rakko', `breaks: on ${on}, its line let finish (${held}), then the one in danger (${I.lens.on()?.shot.who})`);
  const J = island(); J.task(J.dot, 'craft', 10, 0, 60); J.run(30); J.S.event('gather', 'x', J.kame, { milestone: 'first' }); J.run(2); row(J.lens.on()?.shot.who === 'kame', `breaks: a first of the island's (${J.lens.on()?.shot.who})`);
  const K = island(); K.task(K.dot, 'craft', 10, 0, 60); K.run(30); K.task(K.rakko, 'collect', 45, 0, 6); K.S.event('gather', 'x', K.rakko, {}); K.run(20); row(K.lens.on()?.shot.who === 'dot', `breaks: another's deed does not (${K.lens.on()?.shot.who})`);
}
{ // ---- away and back
  const I = island(); I.task(I.dot, 'craft', 60, 0, 20); I.run(119); const go = I.air.filter((q) => q.t < 100 && q.s.who !== 'dot').length / 10, back = I.air.filter((q) => q.t > 100 && q.s.who !== 'dot').at(-1)?.t ?? 100; const to = 120 - back; I.run(30);
  row(go > 20 && to >= 5 && I.S.deeds.at(-1)?.how === 'whole', `promise: ${go.toFixed(0)} s with others meanwhile, back ${to.toFixed(0)} s before it arrives`); all.push(pics(I.air));
}
{ // ---- two matters at a time
  const I = island(); let most = 0, third = false; const each = () => { most = Math.max(most, I.S.pair().length); };
  I.task(I.dot, 'craft', 30, 0, 40); I.task(I.rakko, 'collect', 70, 0, 20); I.task(I.kame, 'plant', 0, 90, 20); I.run(200, each); third = I.air.some((q) => q.s.who === 'kame' && q.s.ahead && q.t < 60);
  row(most <= 2 && !third, `two: at most ${most} at a time`); all.push(pics(I.air));
}
{ // ---- nobody comes
  const I = island(); I.task(I.dot, 'craft', 30, 0, 20); I.run(56); const wait = I.lens.on()?.shot; I.run(80, () => { if (I.dot.pos.x > 27) I.dot.pos.x = 24; });   // (stuck on its way)
  const d = I.S.deeds.at(-1), n = I.S.log.find((c) => c.why === 'nobody came'); row(!!wait?.ahead && d?.how === 'vain' && !!n && n.who === 'dot', `vain: waited (${!!wait?.ahead}), ${d?.how}, then ${n?.size} of ${n?.who}`);
}
{ // ---- all at rest, and the island
  let last = -1e9; const I: ReturnType<typeof island> = island({ wishes: () => (I0 && I0.now() - last > 900 ? [{ id: 'sky:sea', size: 'place', about: { x: 200, y: 1, z: 0 }, weight: 0.6, min: 15, max: 60 }] : []) }); var I0: ReturnType<typeof island> | null = I;
  I.run(3600, () => { if (I.lens.on()?.shot.id === 'sky:sea') last = I.now(); }); const p = pics(I.air).slice(0, -1), len = p.map((q) => q.b - q.a), who = p.map((q) => q.s.who ?? '-'), stay = who.filter((w, i) => w !== who[i - 1]).length;
  row(Math.max(...len) <= 120 && 3600 / stay > 75, `rests: ${p.length} pictures an hour, the longest ${Math.max(...len).toFixed(0)} s, ${(3600 / stay).toFixed(0)} s with one`);
  const sky = I.S.log.filter((c) => c.phase === 'sky'); row(sky.length > 1 && sky.every((c) => !!c.join), `island: ${sky.length} an hour, joined by ${[...new Set(sky.map((c) => c.join))].join(', ')}`); all.push(p);
}
{ // ---- a minute at the bench; and it goes off at once after
  const I = island(); I.task(I.dot, 'craft', 10, 0, 60); I.run(20); const from = I.now(); I.dot.act = 'work'; I.run(60); const p = pics(I.air.filter((q) => q.t > from && q.t < from + 58)), f = Math.max(...p.filter((q) => q.s.size === 'figure').map((q) => q.b - q.a)), h = Math.max(0, ...p.filter((q) => q.s.size === 'hands').map((q) => q.b - q.a));
  row(f <= 15.2 && h >= 6, `work: ${p.map((q) => `${q.s.size} ${(q.b - q.a).toFixed(0)}`).join(', ')}`); all.push(pics(I.air));
}
{ // ---- another matter in the middle of one
  const I = island(); I.task(I.dot, 'craft', 10, 0, 10); I.run(40); I.task(I.dot, 'craft', 45, 0, 20); I.run(12); I.task(I.rakko, 'collect', 44, 0, 8); I.run(80); const l = pics(I.air.filter((q) => q.t > 52 && q.t < 132).map((q) => ({ t: q.t, s: { ...q.s, id: q.s.who === 'dot' ? 'dot' : 'other' } }))), m = Math.max(0, ...l.filter((q) => q.s.id === 'other').map((q) => q.b - q.a));
  row(m <= 35, `aside: ${m.toFixed(0)} s at the longest`); all.push(pics(I.air));
}
{ // ---- a moment's thought
  const I = island(); I.run(30); const who = I.lens.on()!.shot.who, o = [I.dot, I.rakko, I.kame, I.lantern].find((r) => r.id !== who)!, n = I.S.log.length, keep = o.task; o.task = { kind: 'ponder', x: 0, z: 0, act: 'look', dur: 5, t: 0, arrived: true }; I.run(4); o.task = keep; row(!I.S.log.slice(n).some((c) => c.who === o.id), `ponder: ${o.id} thinking, still on ${I.lens.on()?.shot.who}`);
}
{ // ---- a dive: what it will bring is not known; and a lens with few good places
  const I = island({ good: (s) => s.size === 'figure' || s.size === 'place' }); I.rakko.wet = true; for (let i = 0; i < 6; i++) { I.task(I.rakko, 'forage', 60 + i % 2, 0, 40, { patch: 'p', prey: i === 5 ? 'crab' : null }); I.rakko.task.stays = true; I.run(60); }
  row(I.air.some((q) => q.s.who === 'rakko'), `blind: six dives, ${(I.air.filter((q) => q.s.who === 'rakko').length / 10).toFixed(0)} s with them`); all.push(pics(I.air));
}
{ // ---- a lens that finds nothing yet, though a deed is begun; and one that loses all its places for a while
  let ok = true, now = () => 0; const I = island({ good: () => now() > 100 && !(now() > 160 && now() < 190) }); now = I.now; I.task(I.dot, 'craft', 10, 0, 30);
  try { I.run(300, () => { if (I.now() > 140 && I.now() < 140.1) I.task(I.dot, 'craft', 20, 0, 20); }); } catch (e) { ok = false; console.log(String(e)); }
  const first = I.air[0]?.t ?? 1e9; row(ok && first < 101.5, `empty: nothing found for 100 s, a deed gone by, then something after ${(first - 100).toFixed(1)} s`);
}
{ // ---- a face that cannot be had: what it has come of; and where the name may stand
  const I = island({ good: (s) => s.size !== 'face' }); let bad = 0, up = 0; I.dot.task = null as any; I.task(I.dot, 'craft', 10, 0, 14); I.run(60, () => { const s = I.lens.on()?.shot; if (I.S.nameOn()) { up++; if (s && s.size !== 'figure' && s.size !== 'place') bad++; } });
  const c = I.S.log.find((x) => x.why === 'what came of it'); row(c?.size === 'seen' && c.who === 'dot', `answer: no face to be had, then ${c?.size} of ${c?.who}`); row(up > 0 && up < 200 && !bad, `name: ${(up / 10).toFixed(0)} s of 60, ${bad} over a face, hands or a thing`);
}
// ---- over all of it
let same = 0, abab = 0, short = 0, n = 0; for (const p of all) p.forEach((q, i) => { n++; const k = (j: number) => p[j] && key(p[j].s); if (i && k(i) === k(i - 1)) same++; if (i > 2 && k(i) === k(i - 2) && k(i - 1) === k(i - 3) && p[i - 1].b - p[i - 1].a < 11.5) abab++; if (i < p.length - 1 && q.b - q.a < 3.8) short++; });
row(!same && !abab && !short, `turns: ${n} pictures, the same again ${same}, two in turn ${abab}, under 4 s ${short}`);
const text = ['story.ts', 'shots.ts', 'lens2.ts', 'sky2.ts'].map((f) => fs.readFileSync(path.join(import.meta.dirname, '../src/live', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('\n');
row(!peeked && !dice && !/\bprey\b|Math\.random/.test(text), `blind: read ahead ${peeked}, chance ${dice}, neither in the text of the four files`);
console.log(fail ? `${fail} FAIL` : 'PASS'); process.exit(fail ? 1 : 0);
