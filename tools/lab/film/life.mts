// LAB: what the two trials (robots/film-life.ts) do to the days: meals, sleep, battery, pieces put up, troubles, a day at a time,
// from a new island or the grown one with its house built. Nothing painted, minds off. Compare runs with FILM_LIFE=0 and without.
// Usage: FILM=1 [FILM_LIFE=0|reef|after] START=new|mature HOURS=72 SEED=1 [OUT=file.json] npx tsx --import ./scripts/node-assets.mjs tools/lab/film/life.mts
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { headless, fakeDocument } from '../life-guard/node-world';
import { seedWorld, ownStorage, type Start } from '../life-guard/life';
const E = process.env, root = path.join(import.meta.dirname, '../../..'), at = E.AT ?? '2026-10-18T08:00:00+09:00', real = performance.now.bind(performance), t0 = real(), SEED = Number(E.SEED ?? 1); if (E.FILM !== '1') throw Error('FILM=1 is needed');
const start: Start = E.START === 'mature' ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'tools/lab/life-guard/start.json.gz'))).toString()) : { sim: Date.parse(at), store: [['seaglass.islandEpoch', String(Date.parse(at))]] } as Start;
headless(); const w = seedWorld(start.sim, SEED); ownStorage(start);
const { loadLand } = await import('../../../src/ocean/land'), { DOTWORLD } = await import('../../../src/data/locations'), { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
const { buildOcean } = await import('../../../src/ocean/build'), { Vector3 } = await import('three'), { filmChance } = await import('../../../src/robots/film-life');
fakeDocument(); const R: any = (buildOcean(loc) as any).residents, V = R.village, dot = R.list.find((r: any) => r.id === 'dot'), cam = new Vector3(); filmChance!.seed(SEED);
type Day = Record<string, any>; const days: Day[] = []; let day: Day = {}, told = 0;
const none = (): Day => ({ hours: 0, r: Object.fromEntries(R.list.map((r: any) => [r.id, { sleep: 0, hunger: 0, hungerMax: 0, sleepyMax: 0, battery: 0, batteryMin: 1, walk: 0, after: 0, afters: 0, failLooks: 0, meals: 0, dives: 0, catches: 0, charge: 0 }])), troubles: {}, built0: built() });
const built = () => ({ hut: dot.stats.built, house: V.house.n, raft: V.raft.parts, pier: V.bases + V.posts + V.deck, wall: V.wall?.n ?? 0, shells: R.list.find((r: any) => r.id === 'rakko').stats.shells, food: dot.stats.food, notes: R.list.reduce((n: number, r: any) => n + (r.stats.notes ?? 0), 0) });
day = none(); const was: Record<string, any> = {}, bout: Record<string, any> = {}, empties: string[] = []; let backTo = 0, bouts = 0, lastPatch = '', lastEmpty = false;
const close = () => { const b = built(), a = day.built0; day.made = Object.fromEntries(Object.keys(b).map((k) => [k, (b as any)[k] - a[k]])); delete day.built0; const n = day.hours * 7200; for (const q of Object.values(day.r) as any[]) { q.hunger = +(q.hunger / n).toFixed(3); q.battery = +(q.battery / n).toFixed(3); for (const k of ['sleep', 'walk', 'after', 'charge']) q[k] = +(q[k] / 7200).toFixed(2); for (const k of ['hungerMax', 'sleepyMax', 'batteryMin']) q[k] = +q[k].toFixed(2); } days.push(day); day = none(); };
const N = Number(E.HOURS ?? 72) * 7200, seenAt: Record<string, number> = {}; for (const r of R.list) seenAt[r.id] = w.now();
for (let k = 1; k <= N; k++) {
  w.set(w.now() + 500); if (k % 120 === 1) R.setWeather(islandWeather(w.now())); cam.set(dot.pos.x, dot.pos.y + 20, dot.pos.z); R.update(0.5, w.now(), cam); await null; await null;
  for (const r of R.list) { const q = day.r[r.id], tk = r.task; if (r.act === 'sleep') q.sleep++; q.hunger += r.hunger; q.hungerMax = Math.max(q.hungerMax, r.hunger); q.sleepyMax = Math.max(q.sleepyMax, r.sleepy); q.battery += r.battery; q.batteryMin = Math.min(q.batteryMin, r.battery); if (r.walk > 0.05) q.walk++; if (tk?.kind === 'after') q.after++; if (tk?.kind === 'charge' && tk.arrived) q.charge++;
    if (tk !== was[r.id]) { was[r.id] = tk; if (tk?.kind === 'after') { q.afters++; if (!tk.data.ok) q.failLooks++; } if (tk?.kind === 'forage') q.dives++; if (tk?.kind === 'eat') q.catches++; if (tk?.kind === 'graze') q.meals++; }
    const b = r.mo.bout; if (b !== bout[r.id]) { const o = bout[r.id]; bout[r.id] = b; if (o) { bouts++; lastEmpty = !o.got; if (lastEmpty) empties.push(new Date(w.now() + 9 * 3.6e6).toISOString().slice(5, 16) + ' ' + o.patch); lastPatch = o.patch; } if (b && lastEmpty && b.patch === lastPatch) backTo++; if (b) q.meals++; } }
  if (k % 120 === 0) for (const r of R.list) { for (const d of r.diary) if (d.at > seenAt[r.id] && d.key === 'body') day.troubles[`${r.id} ${d.text.replace(/（.*/, '').slice(0, 18)}`] = (day.troubles[`${r.id} ${d.text.replace(/（.*/, '').slice(0, 18)}`] ?? 0) + 1; seenAt[r.id] = w.now(); }
  day.hours += 1 / 7200; if (k % (24 * 7200) === 0) close();
}
if (day.hours > 0.1) close(); void told;
fs.writeFileSync(E.OUT ?? '/dev/stdout', JSON.stringify({ start: E.START ?? 'new', trials: E.FILM_LIFE ?? 'both', seed: SEED, days, bouts, empty: empties.length, backToEmpty: backTo, empties: empties.slice(0, 60), end: built(), took: Math.round((real() - t0) / 1000) }, null, 1)); console.log(E.START, E.FILM_LIFE ?? 'both', SEED, `${Math.round((real() - t0) / 1000)} s`); process.exit(0);
