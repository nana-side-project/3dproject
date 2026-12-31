// LAB: a new island lived for some hours, nothing painted: what each does and when (log.txt), and a save every EACH minutes for film.cjs
// and lens.cjs to begin from (START=file). Usage: FILM=1 OUT=dir [AT=ISO] [HOURS=12] [EACH=10] [SEED=1] [FROM=save.json] npx tsx --import ./scripts/node-assets.mjs tools/lab/film/saves.mts
import fs from 'node:fs'; import { headless, fakeDocument } from '../life-guard/node-world'; import { seedWorld, ownStorage, type Start } from '../life-guard/life';
const E = process.env, OUT = E.OUT ?? 'check-results/film/saves', at = E.AT ?? '2026-10-18T08:00:00+09:00', start: Start = E.FROM ? JSON.parse(fs.readFileSync(E.FROM, 'utf8')) : { sim: Date.parse(at), store: [['seaglass.islandEpoch', String(Date.parse(at))]] }; fs.mkdirSync(OUT, { recursive: true });
headless(); const w = seedWorld(start.sim, Number(E.SEED ?? 1)), store = ownStorage(start);
const { loadLand } = await import('../../../src/ocean/land'), { DOTWORLD } = await import('../../../src/data/locations'), { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time'), loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
const { buildOcean } = await import('../../../src/ocean/build'), { Vector3 } = await import('three'); fakeDocument();
const R: any = (buildOcean(loc) as any).residents, dot = R.list.find((r: any) => r.id === 'dot'), cam = new Vector3(), log = fs.openSync(`${OUT}/log.txt`, 'w'), h = (ms: number) => new Date(ms + 9 * 3.6e6).toISOString().slice(5, 19), was: Record<string, string> = {}, D = 0.5, each = Number(E.EACH ?? 10) * 60 / D;
for (let k = 1; k <= Number(E.HOURS ?? 12) * 3600 / D; k++) {
  w.set(w.now() + D * 1000); if (k % 120 === 1) R.setWeather(islandWeather(w.now())); cam.set(dot.pos.x, dot.pos.y + 20, dot.pos.z); R.update(D, w.now(), cam); await null; await null;
  for (const r of R.list) { const q = `${r.task?.kind ?? '-'} ${r.task?.arrived ? 'at' : 'to'} ${r.holding ?? ''}`; if (q !== was[r.id]) { was[r.id] = q; fs.writeSync(log, `${h(w.now())} ${r.id} ${q} @${r.pos.x.toFixed(0)},${r.pos.z.toFixed(0)} house ${R.village.house.n}\n`); } }
  if (k % each === 0) { R.save(); fs.writeFileSync(`${OUT}/${h(w.now()).replace(/[-:]/g, '').slice(0, 9)}.json`, JSON.stringify({ sim: w.now(), store: [...store] })); }
}
process.exit(0);
