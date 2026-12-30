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
for (let i = 0; i < N; i++) { const id = WHO[i % WHO.length], r = by(id); if (id === 'lantern') day(13); else day(1);
  const ks = [0, 2, 1, 2, 0, 2][i % 6 | 0], kt = [2, 1, 2, 2, 2, 0][(i / WHO.length | 0) % 6], a0 = spot(ks), b0 = spot(kt), hold = i % 5 === 4 && id !== 'kame' ? 'wood' : '';
  const a = houseG.localToWorld(new THREE.Vector3(a0[0], 0, a0[1])), b = houseG.localToWorld(new THREE.Vector3(b0[0], 0, b0[1]));
  for (const q of R.list) if (q !== r) { q.pos.set(q.sp.home[0] + 60, G(q.sp.home[0], q.sp.home[1]), q.sp.home[1]); q.talk = null; q.path = undefined; q.battery = 1; q.hunger = q.sleepy = .1; q.task = { kind: 'look', x: q.pos.x, z: q.pos.z, act: 'look', dur: 1e9, t: 0, arrived: true }; }
  Object.assign(r, { path: undefined, goal: undefined, blocked: 0, wear: 0, wearLv: 0, battery: 1, hunger: .1, sleepy: .1, holding: hold, talk: null, went: undefined, wet: false, under: 0 }); r.pos.x = a.x; r.pos.z = a.z; r.mo.lastPlan = r.mo.search = undefined; r.mo.noWay = [];
  const T = r.task = { kind: 'look', x: b.x, z: b.z, act: 'look', dur: 5, t: 0, arrived: false }; let q = 0, lx = a.x, lz = a.z, lt = 0, st = 0;
  for (; q < 200 && r.task === T && !T.arrived; q += DT) { sim += DT * 1000; r.battery = 1; r.hunger = r.sleepy = .1; R.update(DT, sim, cam); if (Math.hypot(r.pos.x - lx, r.pos.z - lz) > 1) { lx = r.pos.x; lz = r.pos.z; lt = q; } st = Math.max(st, q - lt); }
  const l = local(r.pos.x, r.pos.z); out.push([id, hold, ks, kt, ...a0.map((v) => +v.toFixed(2)), ...b0.map((v) => +v.toFixed(2)), T.arrived ? 'there' : r.task !== T ? 'gave up ' + (r.went ?? '') : 'time', Math.round(q), Math.round(st), +l.x.toFixed(1), +l.z.toFixed(1)]); }
console.log(JSON.stringify(out)); process.exit(0);
