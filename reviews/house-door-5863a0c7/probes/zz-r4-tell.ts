// Headless check: past the door of the house, on the real island of Dot's world, the house whole. The strip before the door is
// walked straight (a doorway is too narrow for the paths' grid), and one going by there to beside the house or behind it left
// its planned way, walked at the wall, into the doorway, was sent out again, and so on until its time was up: Dot with the
// grass for the roof, 2026-12-30. Now it keeps its way, or goes out to where one can be planned.
//  from before the house, in the doorway and inside, to its sides and back: Dot by day, empty-handed and with grass; Lantern by night
//  and in at the door, as before
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/house-door-check.ts
import './node-land';
import * as THREE from 'three';

let sim = Date.parse('2026-10-06T10:00:00+09:00');
Date.now = () => sim;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(7);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const { HOUSE_N } = await import('../src/robots/house');
const loc: any = DOTWORLD;
await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {}, width: 64, height: 64 });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
// (the house whole: from a save, as it is when the island is opened again)
{ const R0: any = buildOcean(loc).residents; Object.assign(R0.village.house, { n: HOUSE_N, rope: 40 }); R0.save(); }
const R: any = buildOcean(loc).residents;
let bad = 0;
const want = (what: string, ok: boolean, got = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };
const by = (id: string) => R.list.find((r: any) => r.id === id);
const dot = by('dot'), lantern = by('lantern'), H = R.village.house;
const cam = new THREE.Vector3();
const wx: any = { ok: true, at: 0, cloud: 0.2, rain: 0, rainMeasured: 0, code: 1, wind: 3, windMeasured: 3, windDir: 90, gust: 5, pressure: 1012, typhoon: false, source: 'test', record: { station: 'test', at: '' } };
const run = async (secs: number, until?: () => boolean) => { for (let i = 0; i < secs * 2; i++) { sim += 500; cam.set(dot.pos.x, 30, dot.pos.z); R.setWeather(wx); R.update(0.5, sim, cam); await Promise.resolve(); await Promise.resolve(); if (until?.()) return true; } return false; };
const houseG = R.group.children.find((g: any) => g.children?.length === HOUSE_N);
const local = (x: number, z: number) => houseG.worldToLocal(new THREE.Vector3(x, houseG.position.y, z));
R.setBrain(async () => null); await run(2);
want('the house stands whole', H.n === HOUSE_N && houseG.children.every((p: any) => p.visible), `${H.n}/${HOUSE_N}`);

const DT = Number(process.env.DT ?? 0.05), N = Number(process.env.N ?? 240), rnd = mulberry32(Number(process.env.RND ?? 4)), WHO = (process.env.WHO ?? 'dot,rakko,kame,lantern').split(','), out: any[] = [];
console.log('house', houseG.position.x.toFixed(1), houseG.position.z.toFixed(1));
const { insideHouse } = await import('../src/robots/house'); const S = R.pierHost, G = S.G;
const clear = (x: number, z: number) => { const w = houseG.localToWorld(new THREE.Vector3(x, 0, z)); return R.standClear ? R.standClear(w.x, w.z) : true; };
const spot = (kind: number): number[] => { for (;;) { if (kind === 0) return [(rnd() - .5) * 1.0, 1 + rnd() * 3.2]; if (kind === 1) return [(rnd() - .5) * 1.6, -1 + rnd() * 1.8]; const x = (rnd() - .5) * 14, z = (rnd() - .5) * 16; if (Math.abs(x) < 2.1 && Math.abs(z) < 2.6) continue; return [x, z]; } };
const day = (h: number) => { const d = new Date(sim); sim = Date.parse(`${d.toISOString().slice(0, 10)}T${String(h).padStart(2, '0')}:00:00Z`) + 86_400_000; };

const DTT = 0.05; for (let i = 0; i < N; i++) { const id = ['dot','rakko'][i % 2], r = by(id), o = by(id === 'dot' ? 'rakko' : 'dot'); day(1);
  const a0 = spot(2), oz = 1.9 + rnd() * 1.6, ox = (rnd() - .5) * .8, a = houseG.localToWorld(new THREE.Vector3(a0[0], 0, a0[1])), b = houseG.localToWorld(new THREE.Vector3(ox, 0, oz));
  for (const q of R.list) { const h = q === r ? a : q === o ? b : new THREE.Vector3(q.sp.home[0] + 60, 0, q.sp.home[1]); q.pos.set(h.x, G(h.x, h.z), h.z); Object.assign(q, { talk: null, path: undefined, goal: undefined, blocked: 0, wear: 0, wearLv: 0, holding: '', went: undefined, wet: false, under: 0 }); q.mo.lastPlan = q.mo.search = undefined; q.mo.noWay = []; q.task = { kind: 'look', x: h.x, z: h.z, act: 'look', dur: 1e9, t: 0, arrived: true }; }
  const T = r.task = { kind: 'tell', x: b.x, z: b.z, act: 'greet', dur: 2, t: 0, arrived: false, data: { to: o.id, what: 'wood#1' } } as any; let q = 0, err = '';
  try { for (; q < 320 && r.task === T && !T.arrived; q += DTT) { sim += DTT * 1000; for (const z of R.list) { z.battery = 1; z.hunger = z.sleepy = .1; } R.update(DTT, sim, cam); } } catch (e: any) { err = String(e).slice(0, 60); }
  const l = local(r.pos.x, r.pos.z); out.push([id, '', 2, 0, ...a0.map((v) => +v.toFixed(2)), +ox.toFixed(2), +oz.toFixed(2), T.arrived ? 'there' : r.task !== T ? 'gave up ' + (r.went ?? '') + err : 'time', Math.round(q), 0, +l.x.toFixed(1), +l.z.toFixed(1)]); }
console.log(JSON.stringify(out)); process.exit(0);
