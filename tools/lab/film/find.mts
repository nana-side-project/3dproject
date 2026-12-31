// LAB: the life alone of a new island (or the grown one) at ?film=1, for looking how often a day has a piece in it, without a
// browser. Its days are of the page's kind but not the page's own (that one draws other chance as it is opened): the piece itself
// is looked for with record.cjs days. Written down: who begins what, when and where, and what is told of.
// Usage: FILM=1 SEED=1 [NEAR=dot: who the drone is by] [START=new|mature] [AT=ISO] [TO=ISO] [FROM=ISO SECS=420: from then on by the film's own small steps] OUT=file.json
//   npx tsx --import ./scripts/node-assets.mjs tools/lab/film/find.mts
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { headless, fakeDocument } from '../life-guard/node-world';
import { seedWorld, ownStorage, type Start } from '../life-guard/life';
const E = process.env, root = path.join(import.meta.dirname, '../../..'), real = performance.now.bind(performance), t0 = real(), SEED = Number(E.SEED ?? 1); if (E.FILM !== '1') throw Error('FILM=1 is needed');
const iso = (s: string) => Date.parse(/(Z|[+-]\d\d:\d\d)$/.test(s) ? s : s + '+09:00'), at = iso(E.AT ?? '2026-10-18T08:00:00'), jst = (ms: number) => new Date(ms + 9 * 3.6e6).toISOString().slice(0, 23), r2 = (v: number) => Math.round(v * 1000) / 1000;
const start: Start = E.START === 'mature' ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'tools/lab/life-guard/start.json.gz'))).toString()) : { sim: at, store: [['seaglass.islandEpoch', String(at)]] } as Start;
headless(); const w = seedWorld(start.sim, 11); ownStorage(start);
const { loadLand } = await import('../../../src/ocean/land'), { DOTWORLD } = await import('../../../src/data/locations'), { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
const { buildOcean } = await import('../../../src/ocean/build'), { Vector3 } = await import('three'), { filmChance } = await import('../../../src/robots/film-life');
fakeDocument(); const R: any = (buildOcean(loc) as any).residents, dot = R.list.find((r: any) => r.id === 'dot'), cam = new Vector3(), rows: any[] = [], told: any[] = [], was: Record<string, string> = {};
R.onEvent = (kind: string, words: string, r: any) => { told.push([jst(w.now()), kind, r?.id ?? '', words]); };
const step = async (ms: number, dt: number) => {
  w.set(w.now() + ms); const by = E.NEAR ? R.list.find((r: any) => r.id === E.NEAR) : dot; cam.set(by.pos.x, by.pos.y + 20, by.pos.z); R.setWeather(islandWeather(w.now())); R.update(dt, w.now(), cam); await null; await null;
  for (const r of R.list) { const k = [r.task?.kind, r.task?.arrived ? 1 : 0, r.holding, r.act === 'sleep'].join(); if (k !== was[r.id]) { was[r.id] = k; rows.push([jst(w.now()), r.id, r.task?.kind ?? '-', r.task?.arrived ? 1 : 0, r.holding || '', r2(r.pos.x), r2(r.pos.z), r.task?.data?.of ?? '', r.stats.built]); } }
};
for (let k = 0; k < 2400; k++) await step(50, 0.05); filmChance!.seed(SEED);   // (page.cjs OPEN_S)
const to = iso(E.FROM ?? E.TO ?? '2026-10-18T19:00:00');
while (w.now() < to - 1) { const n = Math.min(120, Math.round((to - w.now()) / 500)); if (n < 1) break; for (let k = 0; k < n; k++) await step(500, 0.5); w.set(w.now() - 1); await step(1, 0.05); }
if (E.FROM) { rows.push(['--']); for (let k = 0; k < Number(E.SECS ?? 420) * 24; k++) await step(1000 / 24, 1 / 24); }
fs.writeFileSync(E.OUT ?? '/dev/stdout', JSON.stringify({ seed: SEED, log: rows, told, life: R.list.map((r: any) => [r.id, r.pos.x, r.pos.z, r.head, r.hunger, r.sleepy, r.battery, r.stats]) })); console.log(`seed ${SEED}: ${rows.length} rows, ${Math.round((real() - t0) / 1000)} s`); process.exit(0);
