// LAB: the storyteller over hours of the real life, nothing painted: which matters it takes up and how it cuts. The lens has a
// good place for everything (shots.ts blindLens): the story alone, not what can be seen.
// Usage: FILM=1 [FILM_LIFE=0|reef|after] [START=new|mature] [HOURS=2] [SEED=1] [AT=ISO, new] [STEP=0.5] [OUT=dir] npx tsx --import ./scripts/node-assets.mjs tools/lab/film/run.mts
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { headless, fakeDocument } from '../life-guard/node-world';
import { seedWorld, ownStorage, type Start } from '../life-guard/life';
const E = process.env, root = path.join(import.meta.dirname, '../../..'), at = E.AT ?? '2026-10-18T08:00:00+09:00', real = performance.now.bind(performance), t0 = real(); if (E.FILM !== '1') throw Error('FILM=1 is needed');
const start: Start = E.START === 'mature' ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'tools/lab/life-guard/start.json.gz'))).toString()) : { sim: Date.parse(at), store: [['seaglass.islandEpoch', String(Date.parse(at))]] } as Start;
headless(); const w = seedWorld(start.sim, Number(E.SEED ?? 1)); ownStorage(start);
const { loadLand } = await import('../../../src/ocean/land'), { DOTWORLD } = await import('../../../src/data/locations'), { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
const { buildOcean } = await import('../../../src/ocean/build'), { Vector3 } = await import('three'), { makeStory } = await import('../../../src/live/story'), { blindLens } = await import('../../../src/live/shots'), { makeSky } = await import('../../../src/live/sky2'), { sun } = await import('../../../src/time/astro');
fakeDocument(); const R: any = (buildOcean(loc) as any).residents, dot = R.list.find((r: any) => r.id === 'dot'), cam = new Vector3(), lens = blindLens();
const up = () => ({ x: 0, y: Math.sin(sun(w.now(), loc.lat, loc.lon).alt * Math.PI / 180), z: 0 }), world: any = { clockMs: () => w.now(), sun: up, look: (id: string) => R.list.find((r: any) => r.id === id)?.mo.look ?? null };
const S = makeStory({ residents: () => R, watched: () => null, watch: () => {}, speaking: () => R.list.some((r: any) => r.saying), film: { lens, sky: makeSky(world), world } }); R.onEvent = (k: string, x: string, r: any, m: any) => S.event(k, x, r, m);
const D = Number(E.STEP ?? 0.5), N = Number(E.HOURS ?? 2) * 3600 / D, time: Record<string, number> = {}, tasks: Record<string, number> = {}; let was = '';
for (let k = 1; k <= N; k++) {
  w.set(w.now() + D * 1000); if (k % 120 === 1) R.setWeather(islandWeather(w.now())); cam.set(dot.pos.x, dot.pos.y + 20, dot.pos.z); R.update(D, w.now(), cam); await null; await null; lens.step(D); S.tick(D);
  const on = lens.on(); if (on) time[on.shot.size] = (time[on.shot.size] ?? 0) + D; const key = R.list.map((r: any) => r.task?.kind ?? '-').join(); if (key !== was) { was = key; for (const r of R.list) if (r.task && r.task.t < D * 2) tasks[r.task.kind] = (tasks[r.task.kind] ?? 0) + 1; }
}
const out = E.OUT ?? path.join(root, 'check-results/film'); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'cuts.json'), JSON.stringify(S.log));
const h = (ms: number) => new Date(ms + 9 * 3.6e6).toISOString().slice(11, 19), all = Object.values(time).reduce((a, b) => a + b, 0);
for (const c of S.log.slice(0, Number(E.SHOW ?? 40))) console.log(h(c.at), c.size.padEnd(6), c.thread, c.phase, `${c.due} s`, c.join, '|', c.why);
console.log(`${S.log.length} cuts in ${E.HOURS ?? 2} h; share of time: ${Object.entries(time).map(([k, v]) => `${k} ${Math.round(100 * v / all)} %`).join(', ')}; looks after a deed: ${tasks.after ?? 0}; ${((real() - t0) / 1000).toFixed(0)} s`); process.exit(0);
