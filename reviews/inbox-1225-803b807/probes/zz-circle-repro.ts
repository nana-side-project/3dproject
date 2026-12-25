import './node-land';
import * as THREE from 'three';
const START = process.env.START ?? '2026-11-12T08:00:00+09:00';
let now = Date.parse(START); Date.now = () => now;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(Number(process.env.SEED ?? 2));
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time');
setIslandEpoch(Date.parse(START));
const { regrowBed } = await import('../src/robots/body');
await loadIslandWeather();
// AT=x,z [WHO=dot] [HR=18.88] [HOLD=] [STATE=] : put there just before the gathering, then left to the world; its state told each minute
import { readFileSync } from 'node:fs';
if (process.env.STATE) for (const [k, val] of JSON.parse(readFileSync(process.env.STATE, 'utf8'))) { store.set(k, val); const c = JSON.parse(val)?.clockMs; if (c) now = c; }
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0); R.setBrain(null);
const jst = (ms: number) => new Date(ms + 9 * 3.6e6).toISOString().slice(5, 19), HR = +(process.env.HR ?? 18.88);
{ const d = new Date(now + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + HR * 3.6e6 - 9 * 3.6e6; if (t < now) t += 86400e3; now = t; }
R.update(1, now, cam);
const r = R.list.find((q: any) => q.id === (process.env.WHO ?? 'dot')), [x, z] = process.env.AT!.split(',').map(Number);
r.pos.set(x, R.pierHost.G(x, z), z); r.task = null; r.talk = undefined; r.resume = undefined; r.path = undefined; r.goal = undefined; r.holding = process.env.HOLD ?? ''; r.stuck = false; r.battery = 1; r.wet = false;
let p = '', still = 0, longest = 0, px = x, pz = z;
for (let s = 0; s < +(process.env.MIN ?? 140) * 60; s++) {
  now += 1000; R.update(1, now, cam); if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  if (Math.hypot(r.pos.x - px, r.pos.z - pz) > 0.5 || r.task?.arrived) { px = r.pos.x; pz = r.pos.z; still = 0; } else longest = Math.max(longest, ++still);
  if (process.env.TRACE && s % 1 === 0) { const [a, b] = process.env.TRACE.split('-').map(Number); if (s >= a && s < b) { let hit = ''; R.solids.each(r.pos.x, r.pos.z, 1.2, (o: any) => { hit += ` ${o.kind}(${o.x.toFixed(2)},${o.z.toFixed(2)} r${o.r.toFixed(2)})`; }); console.log('T', s, r.pos.x.toFixed(3), r.pos.z.toFixed(3), 'head', r.head.toFixed(2), 'blocked', r.blocked.toFixed(2), r.went, 'way', JSON.stringify(r.path?.pts?.slice(0, 2)?.map((q: any) => q.map((c: number) => +c.toFixed(2)))), 'near', hit); } }
  const k = `${r.task?.kind ?? '-'} ${r.task?.arrived ? 'arrived' : r.path ? 'walking a way' : 'no path'} went ${r.went}`;
  if (k !== p) { console.log(jst(now), `(${r.pos.x.toFixed(2)}, ${r.pos.z.toFixed(2)})`, k, `| status: ${R.status(r)} | noWay ${JSON.stringify((r.mo.noWay ?? []).map((w: any) => [+w.x.toFixed(1), +w.z.toFixed(1), w.n, jst(w.t).slice(6)]))}`); p = k; }
}
console.log(`longest standing not arrived ${(longest / 60).toFixed(1)} min; at the end (${r.pos.x.toFixed(2)}, ${r.pos.z.toFixed(2)}) ${r.task?.kind}`);
process.exit(0);
