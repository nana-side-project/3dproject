// Headless check (science on #221, 12/26: "for the same thing, the hands are stopped once only"). Something new in sight
// stops a resident on its way; what it saw stayed on its mind until its mind next thought (up to five minutes with none to
// answer), and as long as it did the step begun again was stopped again at every look, two seconds apart, each a line in the diary.
//  1 a stone, the first it has seen, beside its way, no mind to answer: stopped once, and the errand is done
//  2 another stone: not stopped. A shell, while the stone is still on its mind: stopped once more. Two kinds at once: once
//  3 driftwood in hand: stopped once, and still in hand. Rakko, swimming to eat, sees the same stone for itself: once
//  4 seen while there is nothing to stop — at work, in the ring; asleep it sees nothing, and notices on waking: what it does next is not stopped
//  5 the island saved and opened again: the same stone does not stop it; nor with the stones it saw gone or forgotten
//  6 a save from before (without what was noticed): it loads, and what it remembers seeing is no news
//  7 the strange thing on the beach: once, after a reload too, or told of it by another; the next one that washes up: once again
//  8 with a mind that answers: it stops, and is asked about what it saw; asked just before (it rests 20 s between), it goes on
//    until it can be asked, and only then stops, once
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/notice-once-check.ts
import * as THREE from 'three';
import { makeResidents } from '../src/robots/residents';
import { Agent } from '../src/robots/agent/agent';
import { Solids } from '../src/robots/solids';
import { mulberry32 } from '../src/core/math';

const T0 = Date.parse('2026-10-03T01:00:00Z');   // (10:00 at the island)
let now = T0; Date.now = () => now;
const store = new Map<string, string>(), KEY = 'seaglass.residents.v1';
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
Object.defineProperty(globalThis, 'document', { value: { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }), getElementById: () => null } });
let bad = 0;
const want = (what: string, ok: boolean, got: unknown = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };

/** Flat ground, nothing lying about, the others far off; Dot by its hut, facing +z, its mind without an answer. */
function island(keep = false) {
  if (!keep) { store.clear(); now = T0; }
  Math.random = mulberry32(4004);
  const f = () => 2, T: any = { ground: f, floor: f, top: f, landCover: () => ({ can: 0, sand: 1 }), vegH: () => 0, solids: new Solids() };
  const R: any = makeResidents({ id: 'kayama', lat: 24.37, lon: 124.03, f } as any, T, ['テスト魚'], ['テスト鳥']);
  const dot = R.list.find((r: any) => r.id === 'dot'), rakko = R.list.find((r: any) => r.id === 'rakko');
  R.list.forEach((o: any, i: number) => { if (o !== dot) { o.pos.set(2000 + i * 200, 2, 2000); hold(o); } });
  if (!keep) R.items.list.length = 0;
  dot.pos.set(61, 2, -145); dot.head = 0; dot.battery = 1; dot.task = null; R.setBrain(null);
  return { R, dot, rakko, mind: R.mind(dot) as Agent };
}
function hold(o: any, kind = 'wander') { o.task = { kind, x: o.pos.x, z: o.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; }
const put = (R: any, kind: string, x: number, z: number) => { R.items.addAt(kind, x, z); return R.items.list.at(-1); };
const stops = (r: any) => r.diary.filter((e: any) => /途中でやめた.*気になるものが見えた/.test(e.text)).length;
async function run(R: any, secs: number, until?: () => boolean) {
  for (let i = 0; i < secs * 10; i++) { now += 100; R.update(0.1, now, new THREE.Vector3(0, 50, 0)); for (const r of R.list) r.battery = Math.max(r.battery, 0.8); await Promise.resolve(); await Promise.resolve(); if (until?.()) return true; }
  return false;
}
/** Dot on its way to a log, `far` metres ahead (its eyes have seen the log, and nothing else that is new). */
async function onWay(far = 90) {
  const w = island(), log = put(w.R, 'wood', 61, -145 + 30); w.mind.look(w.R.observe(w.dot)); log.z = -145 + far;
  const going = await run(w.R, 30, () => w.dot.task?.opt === `gather:wood#${log.id}` && !w.dot.task.arrived);
  if (!going) want('(set up) Dot on its way to the log', false, w.dot.task?.kind);
  w.mind.lastCall = now - 30e3; w.mind.unanswered = 5;   // (asked half a minute ago, without an answer: not again for minutes)
  return { ...w, log };
}

{ // 1, 2, 5
  const { R, dot, mind, log } = await onWay();
  put(R, 'stone', dot.pos.x + 4, dot.pos.z + 14);
  await run(R, 8);
  want('1 the first stone: it stops', stops(dot) >= 1, `${stops(dot)} times in 8 s`);
  want('1 and only once', stops(dot) === 1, stops(dot));
  want('1 it goes on with the same errand', dot.task?.opt === `gather:wood#${log.id}`, dot.task?.opt);
  put(R, 'stone', dot.pos.x - 3, dot.pos.z + 12); await run(R, 6);
  want('2 another stone: not stopped', stops(dot) === 1, stops(dot));
  put(R, 'shell', dot.pos.x + 3, dot.pos.z + 12); await run(R, 6);
  want('2 a shell, the stone still on its mind: once more', stops(dot) === 2, `${stops(dot)}, on its mind: ${mind.why}`);
  const got = await run(R, 240, () => dot.holding === 'wood');
  want('1 the errand is done', got && stops(dot) === 2, `${dot.holding || 'nothing in hand'}, stopped ${stops(dot)} times in all`);
}
{ const { R, dot } = await onWay();
  put(R, 'stone', dot.pos.x + 4, dot.pos.z + 14); put(R, 'shell', dot.pos.x - 4, dot.pos.z + 14); await run(R, 10);
  want('2 a stone and a shell at once: one stop', stops(dot) === 1, stops(dot));
}
{ // 3
  const { R, dot, log } = await onWay(40);
  await run(R, 120, () => dot.holding === 'wood'); await run(R, 30, () => !!dot.task?.opt && !dot.task.arrived); await run(R, 3);   // (turned to where it goes)
  const opt = dot.task?.opt, s0 = stops(dot); void log;
  put(R, 'stone', dot.pos.x + Math.sin(dot.head) * 8, dot.pos.z + Math.cos(dot.head) * 8); await run(R, 8);
  want('3 with driftwood in hand: once, and still in hand', stops(dot) - s0 === 1 && (dot.holding === 'wood' || dot.holding === 'piece'), `${stops(dot) - s0}, holding ${dot.holding} (${opt})`);
}
{ const { R, dot, rakko } = island(); hold(dot);
  // (Rakko, in the water, on a step of its own; then the stone Dot has noticed before it)
  const m = R.mind(rakko) as Agent; rakko.pos.set(61, 2, -100); rakko.head = 0; put(R, 'wood', 61, -90); m.look(R.observe(rakko));
  const swim = () => { rakko.wet = true; rakko.task = { kind: 'eat', x: 61, z: 60, act: 'swim', dur: 60, t: 0, arrived: false, opt: 'eat:test', label: '潜って食べる' }; };
  put(R, 'stone', 63, -92); (R.mind(dot) as Agent).look(R.observe(dot)); dot.head = 0;
  swim(); const dotToo = (R.mind(dot) as Agent).seen.size;
  await run(R, 1.5); const s1 = stops(rakko); swim(); await run(R, 3); swim(); await run(R, 3);
  want('3 Rakko, swimming, notices it for itself: once', s1 === 1 && stops(rakko) === 1, `${s1}, then ${stops(rakko)} (Dot knows ${dotToo} things)`);
}
{ // 4
  for (const [name, kind, opt] of [['at work', 'craft', 'craft:bench'], ['in the ring', 'fire', undefined], ['asleep', 'sleep', undefined]] as const) {
    const { R, dot, mind } = island(), log = put(R, 'wood', 61, -115); mind.look(R.observe(dot)); log.z = -55;
    now = T0 + (kind === 'sleep' ? 14 : kind === 'fire' ? 9.5 : 0) * 3600e3;   // (midnight; half past seven in the evening)
    hold(dot, kind); const tk = dot.task; tk.opt = opt; if (kind === 'sleep') dot.act = tk.act = 'sleep';
    mind.why = ''; mind.lastCall = now - 30e3; mind.unanswered = 5;   // (its mind was asked half a minute ago, and did not answer)
    put(R, 'stone', 63, -137); await run(R, 4);
    const kept = dot.task === tk, knew = [...mind.seen.values()].some((o) => o.kind === 'stone');
    if (kind !== 'craft') now = T0 + 24 * 3600e3;
    dot.pos.set(61, 2, -145); dot.head = 0; tk.reported = true; dot.act = 'idle'; dot.task = null;
    const s0 = stops(dot); await run(R, 25);
    want(`4 seen ${name}: let be, and the next step not stopped for it`, kept && knew === (kind !== 'sleep') && stops(dot) === 0 && dot.task?.opt === `gather:wood#${log.id}` && [...mind.seen.values()].some((o) => o.kind === 'stone'), `${kept ? 'let be' : 'broken off'}, ${knew ? 'noticed' : 'not seen'}, then stopped ${stops(dot) - s0} times, on ${dot.task?.opt}`);
  }
}
{ // 5, 6
  const save = async () => { const w = await onWay(); put(w.R, 'stone', w.dot.pos.x + 4, w.dot.pos.z + 14); await run(w.R, 8); w.R.save(); return stops(w.dot); };
  const reopened = async (edit?: (m: any) => void) => {
    if (edit) { const s = JSON.parse(store.get(KEY)!); edit(s.minds.dot); store.set(KEY, JSON.stringify(s)); }
    const { R, dot, mind } = island(true), s0 = stops(dot), log = R.items.list.find((i: any) => i.kind === 'wood');
    log.x = 61; log.z = -55; const st = R.items.list.find((i: any) => i.kind === 'stone'); st.x = 900; st.z = 900;
    // (on an errand of its own, one that a sight can stop, and the stone comes into view ahead; when it is stopped, sent on the same errand again)
    let on = 0; const go = () => { dot.task = { kind: 'wander', x: 61, z: 400, act: 'look', dur: 60, t: 0, arrived: false, opt: 'look:test', label: '見てまわる' }; };
    dot.pos.set(61, 2, -145); dot.head = 0; go(); await run(R, 2); mind.lastCall = now - 30e3; mind.unanswered = 5;
    st.x = dot.pos.x + 1; st.z = dot.pos.z + 14;
    for (let k = 0; k < 24; k++) { if (dot.task?.opt === 'look:test') on++; else go(); await run(R, 0.5); if (dot.pos.z > st.z - 4) st.z = dot.pos.z + 14; }
    return { n: stops(dot) - s0, seen: [...mind.seen.values()].some((o) => o.kind === 'stone' && o.x < 800), mind, on };
  };
  await save(); let a = await reopened();
  want('5 opened again: the same stone does not stop it', a.n === 0 && a.seen && a.on >= 20, `${a.n}, on its errand at ${a.on} of 24 looks`);
  await save(); a = await reopened((m) => { m.seen = m.seen.filter((o: any) => o.kind !== 'stone'); });
  want('5 nor with the stones it saw gone from what it remembers', a.n === 0 && a.seen && a.on >= 20, `${a.n}, on its errand at ${a.on} of 24 looks`);
  await save(); a = await reopened((m) => { delete m.noticed; });
  want('6 a save from before: it loads, what it remembers is no news', a.n === 0 && a.seen && a.on >= 20 && a.mind.goal !== undefined, `${a.n}, on its errand at ${a.on} of 24 looks`);
  await save(); a = await reopened((m) => { delete m.noticed; m.seen = m.seen.filter((o: any) => o.kind !== 'stone'); });
  want('6 a save from before that has forgotten it: once', a.n === 1 && a.seen && a.on >= 20, `${a.n}, on its errand at ${a.on} of 24 looks`);
}
{ // 7 (the mind by itself: what its eyes give it, and what it is told)
  const mk = () => new Agent('dot', 'test', () => null, null), at = (x: number, z: number) => ({ id: 'drift', kind: 'unknown', label: '浜に打ち上げられた見慣れないもの', x, z, dist: 9, at: now }), hut = { id: 'hut', kind: 'place', label: '小屋', x: 0, z: 0, dist: 5, at: now };
  // (news: does a look at it stop what it is on? — then on to the next step)
  const news = (a: Agent, o: any) => { a.look([o]); const s = a.struck; a.next([], () => null as any, now, now); a.look([o]); if (a.struck) return 'again and again'; return s; };
  const a = mk(); a.look([hut]);
  const one = news(a, at(10, 20)), same = news(a, at(10, 20));
  const b = mk(); b.load(JSON.parse(JSON.stringify(a.save()))); const later = news(b, at(10, 20)), next = news(b, at(-40, 7)), gone = (b.forget('drift'), news(b, at(-40, 7))), third = news(b, at(80, -3));
  want('7 the strange thing: once, not again after a reload or forgotten; the next that washes up is another', one === true && same === false && later === false && next === true && gone === false && third === true, [one, same, later, next, gone, third].join(' '));
  const c = mk(); c.look([hut]); c.hear(at(10, 20), 'rakko', 'ラッコから聞いた', now); const told = news(c, at(10, 20));
  want('7 told of it by another: no surprise on seeing it', told === false, told);
}
for (const just of [false, true]) { // 8
  const { R, dot, mind } = await onWay(); const asked: string[] = [];
  mind.lastCall = just ? now : -1e12; mind.why = ''; mind.unanswered = 0;
  R.setBrain(async (i: any) => { asked.push(i.why); const g = i.options.find((o: any) => o.action === 'gather'); return { goal: { text: '小屋を建てる', why: 'テスト' }, plan: [g?.id ?? 'look:shore'] }; });
  put(R, 'stone', dot.pos.x + 4, dot.pos.z + 14); await run(R, 10);
  if (just) { want('8 asked just before: it goes on meanwhile', stops(dot) === 0 && !asked.length, `${stops(dot)}, asked ${asked.length}`); await run(R, 20); }
  want(`8 a mind that answers${just ? ', once it can be asked' : ''}: stopped once, and asked about it`, stops(dot) === 1 && asked.length === 1 && /はじめて見るもの：石/.test(asked[0]), `${stops(dot)}, ${asked.join(' / ')}`);
}
console.log(bad ? `\n${bad} FAILED` : '\nall ok');
process.exit(bad ? 1 : 0);
