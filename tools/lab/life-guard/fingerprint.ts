// The fingerprint of an island well on in its life (docs/ARCHITECTURE.md §7): one run, written to a file.
// Usage: node --import tsx --import ./scripts/node-assets.mjs tools/lab/life-guard/fingerprint.ts OUT.json [START.json.gz]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { headless, fakeDocument } from './node-world';
import { seedWorld, ownStorage, live, type Start } from './life';

const out = process.argv[2], from = process.argv[3] ?? new URL('./start.json.gz', import.meta.url);
if (!out) throw Error('Pass a file to write the fingerprint to');
const raw = fs.readFileSync(from), start: Start = JSON.parse((raw[0] === 0x1f ? zlib.gunzipSync(raw) : raw).toString());
const t0 = process.hrtime.bigint();
headless();
const w = seedWorld(start.sim), store = ownStorage(start);
const { loadLand } = await import('../../../src/ocean/land');
const { DOTWORLD } = await import('../../../src/data/locations');
const { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time');
const loc: any = DOTWORLD;
await loadLand('kayama', loc.land.half, loc.land.far);
await loadIslandWeather();
const { buildOcean } = await import('../../../src/ocean/build');
const { getStream } = await import('../../../src/core/math');
const { Vector3 } = await import('three');
fakeDocument();
const print = await live(w, store, { buildOcean, loc, islandWeather, Vector3, placementNext: () => getStream()() });
fs.writeFileSync(out, JSON.stringify(print, null, 1) + '\n');
const last = print.phases.at(-1)!;
console.log(JSON.stringify({ seconds: Number((process.hrtime.bigint() - t0) / 1000000n) / 1000, draws: last.windows.at(-1)!.draws, save: last.save, touched: print.touched }, null, 1));
process.exit(0);
