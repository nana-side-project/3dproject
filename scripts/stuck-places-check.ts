// Headless check (places one could not get out of, or to; shore-edge.md and notice-once.md, 12/26). On the island as built:
//  1 Kamemaru at (359.8, 83.6) and Lantern at (202, -599), among trunks, sent far off: the way planned on the usual grid led
//    between two trunks too close for them, and planned again it was the same, a hundred times running. They must be on their
//    way within a minute, walking all of it — no step longer than their legs make
//  2 Rakko, a shell in its arms, its pile walled round: given up on, and not chosen again at once; what it carries set down;
//    something else done; few lines in its diary, not one a frame. The wall gone: a shell on the pile again within the hour
//  3 the same with a mind that always wants the pile: it is shown the step, not ready, and why; and chooses again only later
//  4 the seat at the fire walled round as they gather: Kamemaru goes for it a few times, not every frame, and does something
//    else; opened, it sets off for it again within ten minutes, and gets there
//  5 shut in between four posts: its three tries over, it walks out between them a step at a time, not put down outside
//  6 Rakko in the sea, in sight, and Dot would go over to it: tried once, not again the next moment
//  7 Dot's home walled round at bedtime: it sleeps where it is, a few goes at it, not one a frame
//  8 on the pier with trees grown up at its landing: off it, not sent back to the landing for ever
//  9 Dot, a log in hand, its bench walled round: the log set down, though it could make a reef of it; something else done
// 10 the seat at the fire behind posts it cannot pass, but the way planned leads between (held up, not "no way"): a few tries,
//    not one after another
// 11 shut in where there is a way to nowhere: the ways given up on, it rests, not looking for one after another
// 12 wedged beside a gap just wide enough: out by the gap, not through the posts
// 13 the bench by the raft walled round, a log for the raft in hand: shaped at the hut's bench, not set down
// 14 Rakko off to tell Dot, 200 m off, of a log: it is given the time the way takes; and told, not told of that log again
// 15 the bench walled round for a minute, a log in hand: kept, taken there at the next try; and handed to Dot, walled round as long
// 16 walled round for half an hour: three tries, each a way looked for afresh, a while apart; set down; while it is shut no log is
//    fetched; and once it is opened the work goes on, that log taken up again too
// 17 three logs walled round, looked for from one spot in the open, and one that is not: that one in hand within minutes, not
//    taken for being shut in
// 18 an island lived a second at a time: held up, given up on in half a minute, not to and fro on a way round finer than its steps
// 19 a log Rakko knows of, by habit: Dot off to be told of it while the hut is being built, never once it stands
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/stuck-places-check.ts
import './node-land';
import * as THREE from 'three';

let sim = Date.parse('2026-11-12T10:00:00+09:00'); Date.now = () => sim;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(2);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0), G = R.pierHost.G, of = (id: string) => R.list.find((r: any) => r.id === id); R.setBrain(null);

let bad = 0;
const want = (what: string, ok: boolean, got: unknown = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };
/** On to the next hr o'clock (JST), nothing lived between. */
const clock = (hr: number) => { const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (hr - 9) * 3.6e6; while (t < sim) t += 86400e3; sim = t; };
const rest = (q: any) => { q.talk = q.resume = undefined; q.task = { kind: 'wander', x: q.pos.x, z: q.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
/** who, put at (x, z) with nothing in mind; the others at home, out of its way. */
const put = (who: string, x: number, z: number, holding = '') => {
  const r = of(who); for (const q of R.list) if (q !== r) { q.pos.set(q.sp.home[0], G(...(q.sp.home as [number, number])), q.sp.home[1]); q.path = q.goal = undefined; rest(q); }
  r.talk = r.resume = r.path = r.goal = r.went = undefined; r.task = null; r.pos.set(x, G(x, z), z); r.blocked = r.under = r.head = 0; r.wet = G(x, z) < 0.05; r.holding = holding;
  for (const k of ['noWay', 'heldUp', 'shut', 'lastPlan', 'search', 'wedged', 'freeing', 'roundAt', 'tries', 'sought', 'seeing', 'inside', 'noFetch']) r.mo[k] = undefined; r.mo.bad = []; return r;
};
let longest = 0;
const step = (r: any, dt: number) => { const x = r.pos.x, z = r.pos.z; sim += dt * 1000; for (const q of R.list) { q.battery = 1; q.hunger = q.sleepy = 0.1; } R.update(dt, sim, cam); longest = Math.max(longest, Math.hypot(r.pos.x - x, r.pos.z - z) / dt); };
const P = R.places().pit, seat = (who: string) => { const a = R.list.indexOf(of(who)) / 4 * 6.28 + 0.6; return [P.x + Math.cos(a) * 1.7, P.z + Math.sin(a) * 1.7] as [number, number]; };
const wall = (x: number, z: number, rad: number) => { const out: any[] = []; for (let a = 0; a < 6.28; a += 0.5 / rad) { const s = { kind: 'rock', x: x + Math.cos(a) * rad, z: z + Math.sin(a) * rad, r: 0.45, y0: -9, y1: 9 }; R.solids.add(s); out.push(s); } return () => { for (const s of out) s.y0 = s.y1 = -99; }; };

for (const [who, hr, x, z] of [['kame', 11, 359.8, 83.6], ['kame', 11, 360, 83.3], ['lantern', 22, 202, -599], ['lantern', 22, 202.1, -598.8]] as [string, number, number, number][]) {
  clock(hr); const r = put(who, x, z), [tx, tz] = seat(who); longest = 0;
  const t = r.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false } as any; let s = 0;
  while (s < 60 && r.task === t && Math.hypot(r.pos.x - x, r.pos.z - z) < 6) { s += 0.05; step(r, 0.05); }
  const d = Math.hypot(r.pos.x - x, r.pos.z - z);
  want(`1 ${who} at (${x}, ${z}), to the fire: on its way within a minute, no jump`, d >= 6 && r.task === t && longest < 1.5, `${d.toFixed(1)} m off after ${s.toFixed(0)} s${r.task === t ? '' : ', given up'}, at most ${longest.toFixed(2)} m a second`);
}

const lines = (r: any, from: number, what: RegExp) => r.diary.filter((e: any) => e.at > from && what.test(e.text)).length;
for (const mind of [false, true]) {
  const n = mind ? '3' : '2'; clock(10); const r = put('rakko', -89, -186.5, 'shell'), home = r.sp.home, from = sim, open = wall(home[0] + 2, home[1] + 1, 4.5);
  let asked = 0, told = '';
  R.setBrain(mind ? async (i: any) => { if (i.who !== 'rakko') return null; asked++; const ok = i.options.filter((o: any) => o.ready !== false).map((o: any) => o.id); return { goal: { text: '貝殻を並べたい', why: '貝殻がある' }, plan: [ok.find((k: string) => k === 'pile:beach') ?? ok.find((k: string) => /^(putdown|groom|float|wander)/.test(k)) ?? ok[0]] }; } : null);
  let down = false; const kinds = new Set<string>();
  for (let s = 0; s < 3000; s++) { step(r, 1); await Promise.resolve(); await Promise.resolve(); down ||= !r.holding; if (r.holding && r.mo.shut?.['pile:beach'] > sim) { const p = R.talkDev.optionsFor(r, R.talkDev.agentOf(r)).find((o: any) => o.id === 'pile:beach'); if (p?.ready === false) told ||= p.needs; } if (r.task?.arrived) kinds.add(r.task.kind); }
  const all = r.diary.filter((e: any) => e.at > from).length, pile = lines(r, from, /^貝殻を浜の山に並べる$/);
  want(`${n} the pile walled round, ${mind ? 'a mind that wants it' : 'by habit'}: fifty minutes on, chosen a few times, a line or two each time`, pile >= 1 && pile <= 6 && all < 120, `chosen ${pile} times, ${all} lines in all`);
  want(`${n} the shell set down, something else done`, down && [...kinds].some((k) => !['pile', 'putdown', 'ponder'].includes(k)), `${down ? 'set down' : 'still held'}; ${[...kinds].join(', ')}`);
  if (mind) want('3 the step shown to it, not ready, and why', /道/.test(told), told || 'not told');
  open(); const shells = r.stats.shells; let s = 0; if (!r.holding) { r.holding = 'shell'; }
  while (s < 5400 && r.stats.shells === shells) { step(r, 1); s++; await Promise.resolve(); await Promise.resolve(); if (!r.holding && r.stats.shells === shells) r.holding = 'shell'; }
  want(`${n} the wall gone: a shell on the pile within the hour and the walk`, r.stats.shells > shells, `${(s / 60).toFixed(0)} min`);
}
R.setBrain(null);

{
  clock(18.9); const r = put('kame', P.x + 22, P.z + 4), [x, z] = seat('kame'), open = wall(x, z, 1.9), t0 = sim; let tries = 0, was: any = null, meet = 0; const other = new Set<string>();
  while (sim - t0 < 3 * 3.6e6 && r.task?.kind !== 'fire') step(r, 1);
  while (meet < 1500) { step(r, 1); meet++; if (r.task !== was) { was = r.task; if (r.task?.kind === 'fire') tries++; else if (r.task) other.add(r.task.kind); } }
  want('4 the seat at the fire walled round: gone for a few times in 25 minutes, not every frame, and something else done', tries >= 1 && tries <= 12 && other.size > 0, `${tries} times; ${[...other].join(', ') || 'nothing else'}`);
  open(); let s = 0, off = 0; while (s < 3000 && !(r.task?.kind === 'fire' && r.task.arrived)) { step(r, 1); s++; if (!off && r.task?.kind === 'fire') off = s; }
  want('4 opened: off to it again within ten minutes, and there', off > 0 && off <= 610 && r.task?.kind === 'fire' && r.task.arrived, `off after ${(off / 60).toFixed(1)} min, there after ${(s / 60).toFixed(1)}`);
}
{
  clock(11); const x = 60, z = -120, r = put('dot', x, z), posts = [0, 1, 2, 3].map((k) => { const a = k * Math.PI / 2 + 0.4, s = { kind: 'post', x: x + Math.cos(a) * 0.36, z: z + Math.sin(a) * 0.36, r: 0.15, y0: -9, y1: 9 }; R.solids.add(s); return s; });
  longest = 0; let s = 0, gone = 0;
  while (s < 1500 && gone < 0.7) { if (!r.task || (r.task.kind !== 'survey' && !r.mo.freeing)) r.task = { kind: 'survey', x: x + 12, z: z + 3 * (gone + 1), act: 'look', dur: 5, t: 0, arrived: false }; step(r, 0.05); s += 0.05; gone = Math.hypot(r.pos.x - x, r.pos.z - z); }
  want('5 shut in between four posts: out of them, step by step', gone >= 0.7 && longest < 1.5, `${gone.toFixed(1)} m off after ${s.toFixed(0)} s, at most ${longest.toFixed(2)} m a second`);
  for (const p of posts) p.y0 = p.y1 = -99;
}
{
  clock(11); const r = put('dot', 134.7, -52.7), o = of('rakko'), rnd = Math.random; let n = 0, was: any = null;
  o.pos.set(131.4, G(131.4, -46.7), -46.7); o.wet = true; o.head = 0; rest(o); r.stats.talkUse = 1; Math.random = () => 0.1; for (const b of Object.values(R.bonds) as any[]) b.last = 0;
  for (let s = 0; s < 120; s++) { step(r, 1); if (r.task !== was) { was = r.task; if (was?.kind === 'approach') n++; } }
  Math.random = rnd; r.stats.talkUse = 0;
  want('6 one it would talk to, in the sea out of its reach: gone over to once, not again and again', n === 1, `${n} times in two minutes`);
}
{
  // (Dot, its home walled round)
  clock(23.5); const r = put('dot', 40, -165), home = r.sp.home, open = wall(home[0], home[1], 3); let kinds = 0, was: any = null, slept = 0;
  for (let s = 0; s < 2400; s++) { step(r, 1); if (r.task !== was) { was = r.task; kinds++; } if (r.task?.kind === 'sleep' && r.task.arrived) slept++; }
  want('7 home walled round at bedtime: asleep where it is, a few goes at it, not every frame', slept > 1200 && kinds < 20, `${(slept / 60).toFixed(0)} of 40 min asleep, ${kinds} tasks`); open();
}
{
  // (as on an island where two trees had grown up there: Rakko, a log in its arms, off to where the next post goes)
  clock(11); const V = R.village, deck = V.deck; V.deck = 4; const r = put('rakko', 43.3, -84.6, 'wood'); r.wet = false;
  const s1 = [[42.99, -87.29, 0.55], [43.41, -86.37, 0.55], [43.74, -86.23, 0.49]].map(([x, z, rad]) => { const q = { kind: 'trunk', x, z, r: rad, y0: -9, y1: 9 }; R.solids.add(q); return q; });
  const t = r.task = { kind: 'wander', x: 41.47, z: -78.89, act: 'look', dur: 50, t: 0, arrived: false, wet: true } as any; let s = 0;
  while (s < 180 && r.task === t && !t.arrived) { step(r, 0.05); s += 0.05; }
  want('8 on the pier, trees grown up at its landing: off it and there, not to and fro', !!t.arrived, `${t.arrived ? 'there' : 'not there'} after ${s.toFixed(0)} s`);
  for (const q of s1) q.y0 = q.y1 = -99; V.deck = deck;
}
{
  clock(10); const r = put('dot', 40, -165, 'wood'), open = wall(63.3, -144.3, 3); let down = 0, reef = false; const kinds = new Set<string>();
  for (let s = 0; s < 1800; s++) { step(r, 1); await Promise.resolve(); await Promise.resolve(); if (!r.holding && !down) down = s; if (r.holding) reef ||= R.talkDev.optionsFor(r, R.talkDev.agentOf(r)).some((o: any) => o.id === 'reef:sea' && o.ready !== false && r.mo.shut?.['craft:bench'] > sim); if (r.task?.arrived) kinds.add(r.task.kind); }
  want('9 the bench walled round, a log in hand: set down, though a reef could be made of it, and something else done', down > 0 && reef && [...kinds].some((k) => !['craft', 'putdown', 'ponder'].includes(k)), `${down ? `set down after ${(down / 60).toFixed(1)} min` : 'still held'}, a reef ${reef ? 'offered' : 'not offered'}; ${[...kinds].join(', ')}`); open();
}
{
  // (posts a body cannot pass between, their ring thinner than the cells of the usual grid)
  clock(19.2); const r = put('dot', P.x + 14, P.z + 3), [x, z] = seat('dot'), posts: any[] = []; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.28, q = { kind: 'post', x: x + Math.cos(a) * 1.2, z: z + Math.sin(a) * 1.2, r: 0.05, y0: -9, y1: 9 }; R.solids.add(q); posts.push(q); }
  let tries = 0, was: any = null, held = 0, noway = 0;
  for (let s = 0; s < 1200; s += 0.25) { step(r, 0.25); if (r.task !== was) { if (was?.kind === 'fire' && !was.arrived) { if (r.went === 'no way') noway++; else held++; } was = r.task; if (r.task?.kind === 'fire') tries++; } }
  want('10 held up at posts on the way to the fire: a few tries in twenty minutes, not one after another', held > 0 && tries <= 6, `${tries} tries, held up ${held}, no way ${noway}`); for (const q of posts) q.y0 = q.y1 = -99;
}
{
  clock(11); const x = 60, z = -120, r = put('dot', x, z), open = wall(x, z, 2.2); let was: any = null, set = 0, looked = 0, last = '';
  for (let s = 0; s < 3600; s++) { step(r, 1); if (r.task !== was) { was = r.task; if (was && !was.arrived) set++; } if (r.went === 'no way' && last !== 'no way') looked++; last = r.went ?? ''; if (s % 10 === 0) { await Promise.resolve(); await Promise.resolve(); } }
  want('11 shut in: an hour, resting, not off after one place after another', set <= 15, `set off ${set} times, no way ${looked} times`); open();
}
{
  // (given up on there for the third time: the last resort. Posts all round it, close; a gap to the west-southwest a little wider than it is; the nearest clear footing, the first looked at, to the east)
  clock(11); const x = 60, z = -120, r = put('dot', x, z), b = R.body(r).r, rad = b + 0.12, gap = 11.25 / 180 * Math.PI + Math.PI, posts: any[] = [];
  for (let k = 0; k < 40; k++) { const a = k / 40 * 6.28, px = Math.cos(a) * rad, pz = Math.sin(a) * rad, across = Math.abs(-Math.sin(gap) * px + Math.cos(gap) * pz); if (Math.cos(a - gap) > 0 && across < b + 0.13) continue; const q = { kind: 'post', x: x + px, z: z + pz, r: 0.1, y0: -9, y1: 9 }; R.solids.add(q); posts.push(q); }
  let s = 0, gone = 0, deep = 0, freed = false;
  r.task = { kind: 'survey', x: x + 12, z: z + 3, act: 'look', dur: 5, t: 0, arrived: false }; step(r, 0.05); r.mo.wedged = { x: r.pos.x, z: r.pos.z, n: 2 }; r.blocked = 21; r.went = 'blocked'; step(r, 0.05); freed = !!r.mo.freeing;
  while (s < 60 && r.mo.freeing) { step(r, 0.05); s += 0.05; gone = Math.hypot(r.pos.x - x, r.pos.z - z); for (const q of posts) deep = Math.max(deep, q.r + b - Math.hypot(q.x - r.pos.x, q.z - r.pos.z)); }
  want('12 wedged beside a gap just wide enough: out by the gap, through no post', freed && gone >= 0.55 && deep < 0.1, `${gone.toFixed(1)} m off after ${s.toFixed(0)} s, ${freed ? 'worked free' : 'no way out looked for'}, at most ${(deep * 100).toFixed(0)} cm into a post (its half width ${b.toFixed(2)})`);
  for (const q of posts) q.y0 = q.y1 = -99;
}
{
  clock(10); const V = R.village, d = of('dot'), was = d.stats.built; d.stats.built = 24; Object.assign(V.map.seen, { near: { at: sim } }); V.raft.x = 71; V.raft.z = -80; V.raft.parts = 1; V.beachBench = { n: 2, at: [73, -88], face: 2.95, plank: 'beach', made: 0, fitted: 0 };
  R.setWeather({ ok: true, at: 0, cloud: 0.2, rain: 0, rainMeasured: 0, code: 1, wind: 3, windMeasured: 3, windDir: 90, gust: 5, pressure: 1012, typhoon: false, source: 'test', record: { station: 'test', at: '' } });
  const r = put('dot', 71, -96, 'wood'), open = wall(73, -88, 2.4), t0 = sim; let shore = false, s = 0;
  for (; s < 2400 && r.holding === 'wood'; s++) { step(r, 1); await Promise.resolve(); await Promise.resolve(); shore ||= r.task?.kind === 'craft' && !!r.task.data?.shore; }
  want("13 the bench by the raft walled round, a log in hand: shaped at the hut's, not set down", shore && r.holding === 'piece', `${shore ? 'off to the one by the raft first' : 'never off to it'}, then ${r.holding || lines(r, t0, /そこに置いた/) + ' set down'} after ${(s / 60).toFixed(0)} min`); open(); d.stats.built = was;
}
{
  clock(11); const r = put('rakko', 0, 0), d = of('dot'), a = R.talkDev.agentOf(r), home = r.sp.home, far = Math.hypot(home[0] - d.pos.x, home[1] - d.pos.z);
  r.pos.set(home[0], G(...(home as [number, number])), home[1]); r.wet = false; R.items.addAt('wood', home[0] + 1, home[1]); const it = R.items.list.at(-1), id = `wood#${it.id}`, opt = `tell:dot:${id}`;
  const know = () => a.seen.set(id, { id, kind: 'driftwood', label: '流木', x: it.x, z: it.z, dist: 1, at: sim }), offered = () => { know(); return R.talkDev.optionsFor(r, a).some((o: any) => o.id === opt); };
  const before = offered(), t = r.task = R.talkDev.taskFor(r, opt); let s = 0; while (s < 1500 && !t.arrived) { r.task = t; step(r, 0.5); s += 0.5; know(); } while (r.task === t) step(r, 0.5);   /* (stopped for something it noticed: on again) */ r.holding = '';
  want('14 to tell one far off of a log: told, and that log not to be told again for now', far > 150 && before && !!t.arrived && !offered(), `${far.toFixed(0)} m off, ${t.arrived ? 'told' : 'not told'} after ${s.toFixed(0)} s, ${offered() ? 'offered again' : 'not offered again'}`);
}
const lone = () => { for (const it of [...R.items.list]) if (it.kind === 'wood') R.items.take(it); }, seen = (r: any, it: any) => R.talkDev.agentOf(r).seen.set(`wood#${it.id}`, { id: `wood#${it.id}`, kind: 'driftwood', label: '流木', x: it.x, z: it.z, dist: 1, at: sim });
{
  clock(10); lone(); const r = put('dot', 60, -150, 'wood'), open = wall(63.3, -144.3, 3); let s = 0;
  for (; s < 1200 && r.holding === 'wood'; s++) { if (s === 60) open(); step(r, 1); await Promise.resolve(); await Promise.resolve(); }
  want('15 the bench walled round for a minute: the log kept, and shaped', r.holding === 'piece' && s < 600, `${r.holding || 'set down'} after ${(s / 60).toFixed(1)} min`);
  clock(10); lone(); const k = put('rakko', 60, -120, 'wood'), d = of('dot'); d.pos.set(60, G(60, -160), -160); rest(d); d.holding = ''; const out = wall(60, -160, 2.5);
  for (s = 0; s < 2400 && k.holding === 'wood'; s++) { if (s === 60) out(); step(k, 1); await Promise.resolve(); await Promise.resolve(); }
  want('15 Dot walled round for a minute, Rakko with a log for it: handed over', d.holding === 'wood', `${d.holding ? 'handed over' : 'not'} after ${(s / 60).toFixed(1)} min`); d.holding = '';
}
{
  clock(10); lone(); const r = put('dot', 60, -150, 'wood'), built = r.stats.built, open = wall(63.3, -144.3, 3), from = sim; r.stats.built = 3; for (const [x, z] of [[62, -112], [58, -106], [66, -108]]) R.items.addAt('wood', x, z);
  let down = 0, mine: any = null, fetched = 0, up = 0, first = 0; const looks = new Set<number>();
  for (let s = 1; s < 5400 && !up; s++) {
    if (s === 1800) open(); for (const it of R.items.list) if (it.kind === 'wood') seen(r, it); step(r, 1); await Promise.resolve(); await Promise.resolve();
    if (s < 1800) { for (const w of r.mo.noWay ?? []) if (w.n && Math.hypot(w.x - 63.3, w.z + 144.3) < 3) looks.add(w.t); if (down && r.task?.kind === 'gather') fetched = s; }
    if (s > 1800 && !first && r.holding === 'piece') first = s;
    if (!r.holding && !down) { down = s; mine = R.items.list.filter((q: any) => q.kind === 'wood').at(-1); } if (down && r.holding === 'piece' && !R.items.list.includes(mine)) up = s;
  }
  const at = [...looks].map((t) => (t - from) / 60e3);
  want('16 the bench walled round: three tries, a way looked for in each, over minutes, before the log is set down', at.length === 3 && at[2] - at[0] > 6 && down > 360 && down < 1200, `looked for at ${at.map((t) => t.toFixed(1)).join(', ')} min, ${down ? `set down after ${(down / 60).toFixed(1)}` : 'not set down'}`);
  want('16 while it is shut, no log fetched for it', !fetched, fetched ? `off for one, ${(fetched / 60).toFixed(0)} min` : 'none');
  want('16 opened after half an hour: a log shaped within a quarter hour, and the one set down taken up again within half an hour', first > 1800 && first < 2700 && up > 1800 && up < 3600, `${first ? ((first - 1800) / 60).toFixed(1) : 'none'} and ${up ? ((up - 1800) / 60).toFixed(1) : 'not'} min after`); r.stats.built = built;
}
{
  clock(10); lone(); const r = put('dot', 60, -120), built = r.stats.built, open: (() => void)[] = []; r.stats.built = 5; for (const [x, z] of [[66, -120], [60, -112], [54, -122]]) { R.items.addAt('wood', x, z); open.push(wall(x, z, 2)); } R.items.addAt('wood', 60, -85); let s = 0;
  for (; s < 1200 && !r.holding; s++) { for (const it of R.items.list) if (it.kind === 'wood') seen(r, it); step(r, 1); await Promise.resolve(); await Promise.resolve(); }
  want('17 three logs walled round, a fourth in the open: that one in hand within five minutes', r.holding === 'wood' && s < 300, `${r.holding ? 'in hand' : 'none'} after ${(s / 60).toFixed(1)} min`); for (const f of open) f(); r.stats.built = built;
}
{
  clock(22); const r = put('lantern', 202.1, -598.8), [tx, tz] = seat('lantern'), t = r.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false } as any; let s = 0;
  while (s < 600 && r.task === t && Math.hypot(r.pos.x - 202.1, r.pos.z + 598.8) < 12) { step(r, 1); s++; }
  want('18 a second at a time, held up between two trunks: past them, or given up on, within a minute', s <= 60, `${r.task === t ? (s < 600 ? 'past' : 'to and fro') : 'given up'} after ${s} s`);
}
{
  clock(11); lone(); const d = of('dot'), was = d.stats.built, r = put('rakko', -89, -186.5), a = R.talkDev.agentOf(r); step(r, 1);   /* (Dot up again after line 18's night) */ R.items.addAt('wood', -86, -186); seen(r, R.items.list.at(-1));
  const told = [5, 24].map((built) => { d.stats.built = built; const opts = R.talkDev.optionsFor(r, a); let n = 0; for (let k = 0; k < 200; k++) if (a.habit(opts, a)?.text === 'ドットに流木の場所を教える') n++; return { n, may: opts.some((o: any) => o.action === 'tell') }; });
  d.stats.built = was; want('19 a log known of, two hundred times by habit: Dot told while it builds its hut, not after (its mind still may)', told[0].n > 20 && told[1].n === 0 && told[1].may, `${told[0].n} times while it builds, ${told[1].n} after`);
}
console.log(bad ? `FAIL ${bad}` : 'PASS');
process.exit(bad ? 1 : 0);
