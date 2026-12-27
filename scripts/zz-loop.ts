import './node-land'; import * as THREE from 'three'; import fs from 'node:fs';
const S = JSON.parse(fs.readFileSync(process.env.SAVE ?? '../notice-out/loop12.json', 'utf8')); let now = S.now; Date.now = () => now;
const store = new Map<string, string>(S.store); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(+(process.env.SEED ?? 12));
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const el = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: el, createElementNS: el, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time'); setIslandEpoch(Number(store.get('seaglass.islandEpoch'))); await loadIslandWeather();
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0), G = R.pierHost.G; R.setBrain(null);
const r = R.list.find((q: any) => q.id === 'rakko'); const DT = +(process.env.DT ?? 1), t0 = now; let lastE = r.diary.at(-1), was: any = '', n = 0; const cnt: any = {};
console.log('start', r.pos.x, r.pos.z, r.holding, 'hunger', r.hunger, 'shells', r.stats.shells, 'task', r.task?.kind, 'hour', new Date(now + 9 * 3.6e6).toISOString());
for (let t = 0; t < 3600 * +(process.env.H ?? 1); t += DT) { now = t0 + t * 1000; if (t % 60 === 0) R.setWeather(islandWeather(now)); const p = performance.now(); R.update(DT, now, cam); const ms = performance.now() - p;
  const i = r.diary.lastIndexOf(lastE); for (const e of r.diary.slice(i + 1)) { const k = e.text; cnt[k] = (cnt[k] ?? 0) + 1; if (cnt[k] <= 3 && n++ < 60) console.log((t / 60).toFixed(2), e.key, k); } lastE = r.diary.at(-1);
  const w = `${r.task?.kind ?? '-'} ${r.went}`; if (w !== was && n < 60) { n++; console.log((t / 60).toFixed(2), 'state', w, 'to', r.task?.x?.toFixed(1), r.task?.z?.toFixed(1), 'goal', JSON.stringify(r.goal), 'at', r.pos.x.toFixed(2), r.pos.z.toFixed(2), 'ms', ms.toFixed(0), JSON.stringify(r.mo.noWay)); was = w; }
  await Promise.resolve(); await Promise.resolve(); }
console.log('lines', Object.values(cnt).reduce((a: any, b: any) => a + b, 0), Object.entries(cnt).sort((a: any, b: any) => b[1] - a[1]).slice(0, 5), 'end', r.pos.x.toFixed(1), r.pos.z.toFixed(1), r.holding, r.task?.kind);
process.exit(0);
