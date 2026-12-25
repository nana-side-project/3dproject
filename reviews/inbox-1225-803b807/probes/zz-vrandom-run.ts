// one island, one seed; VARIANT decides what is done to the draws. Output: hourly trace + first divergence is worked out by the comparer
import './node-land';
import * as THREE from 'three';
import fs from 'node:fs';
const DT = Number(process.env.DT ?? 1);
const V = process.env.VARIANT ?? 'base', H = Number(process.env.HOURS ?? 10), AT = Number(process.env.AT ?? 1), N = Number(process.env.N ?? 9), OWN = process.env.OWN === '1';
let sim = Date.parse('2026-11-12T08:00:00+09:00'); const t0 = sim; Date.now = () => sim;
Object.defineProperty(globalThis.performance, 'now', { value: () => sim % 86400000, configurable: true });
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); const seeded = mulberry32(Number(process.env.SEED ?? 7));
let draws = 0; const world = () => { draws++; return seeded(); }; Math.random = world;
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {}, width: 0, height: 0 });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents; R.setBrain(null); const built = draws;
const vis = mulberry32(4242);   // (draws of what is only seen)
if (OWN) for (const r of R.list) { const u = r.model.update.bind(r.model); r.model.update = (...a: any[]) => { const k = Math.random; Math.random = vis; try { return u(...a); } finally { Math.random = k; } }; }
// (OWN: a stand-in for the residents' own stream — inside R.update the residents' numbers, outside it another)
const own = mulberry32(99); let ownDraws = 0; const ownF = () => { const s = new Error().stack!; if (/chooseLook|animateWork/.test(s)) return vis(); ownDraws++; return own(); };
const cam = V === 'far' ? new THREE.Vector3(3000, 50, 3000) : new THREE.Vector3(61, 10, -145);
if (process.env.FISH) R.T.nearFish = (p: any, f: any, d: number, o: any) => { if (process.env.FISH === "0") return ""; o.set(p.x + f.x * 3, p.y, p.z + f.z * 3); return "ハマクマノミ"; };
const uuids = (n: number) => { for (let i = 0; i < n; i++) THREE.MathUtils.generateUUID(); };
const trace: any[] = []; let hd = 0; const perH: number[] = [];
for (let s = 0; s < H * 3600 / DT; s++) {
  if (s === AT * 3600) {
    if (V === 'extra') uuids(N);
    if (V === 'quiet') { const k = Math.random; Math.random = vis; try { uuids(N); } finally { Math.random = k; } }
  }
  sim += 1000 * DT;
  if (OWN) { Math.random = ownF; try { R.update(DT, sim, cam); } finally { Math.random = world; } } else R.update(DT, sim, cam);
  await Promise.resolve(); await Promise.resolve();
  if (s % (60 / DT) === 60 / DT - 1) trace.push({ m: (s + 1) * DT / 60, r: R.list.map((r: any) => [r.id, +r.pos.x.toFixed(3), +r.pos.z.toFixed(3), r.act, r.task?.kind ?? '-', r.holding || '-', +r.hunger.toFixed(5)]) });
  if (s % (3600 / DT) === 3600 / DT - 1) { const d = draws + ownDraws; perH.push(d - hd - (hd ? 0 : built)); hd = d; }
}
R.save(); const sv = JSON.parse(store.get('seaglass.residents.v1')!);
fs.writeFileSync(`/tmp/claude-0/s/787016586119/scratchpad/out/random-${process.env.TAG ?? V}.json`, JSON.stringify({ V, OWN, built, draws, ownDraws, perH, trace, done: R.list.map((r: any) => [r.id, r.stats]), village: { pier: sv.village?.pier, bases: sv.village?.bases, posts: sv.village?.posts, deck: sv.village?.deck, felled: sv.village?.felled?.length }, saveKeys: Object.keys(sv) }));
console.log(process.env.TAG ?? V, 'built draws', built, 'draws', draws, 'own', ownDraws, 'per hour', perH.join(' ')); process.exit(0);
