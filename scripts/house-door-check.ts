// Headless check: past the door of the house, on the real island of Dot's world, the house whole. The strip before the door is
// walked straight (a doorway is too narrow for the paths' grid), and one going by there to beside the house or behind it left
// its planned way, walked at the wall, into the doorway, was sent out again, and so on until its time was up: Dot with the
// grass for the roof, 2026-12-30. Now it keeps its way, or goes out to where one can be planned.
//  from before the house, in the doorway and inside, to its sides and back: Dot by day, empty-handed and with grass; Lantern by night
//  in at the door, as before; and to just before it, from the sides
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
{ // past the door, from before the house to beside it and behind it (Dot with the roof's grass stood at the door until its time was up, 2026-12-30)
  const at = (utc: string) => { const d = new Date(sim); sim = Date.parse(`${d.toISOString().slice(0, 10)}T${utc}:00Z`) + 86_400_000; };
  at('01:00');   // (10:00 on the island: Dot is up)
  const back = [[0.4, -2.8], [-0.5, -3], [2.6, -1], [-2.6, -1]], far = [[2.15, 8.71], [-0.6, 6], [0, 5], [3, 7], [-4, 3], [0, 9]], near = [[0, 4], [0.3, 3], [0, 2.5], [0, 0.5]];   // (near: before the door, in it, inside)
  const stuck: string[] = []; let n = 0;
  const go = async (r: any, [sx, sz]: number[], [tx, tz]: number[], holding = '') => {
    const a = houseG.localToWorld(new THREE.Vector3(sx, 0, sz)), b = houseG.localToWorld(new THREE.Vector3(tx, 0, tz)); n++;
    Object.assign(r, { path: undefined, goal: undefined, blocked: 0, wear: 0, wearLv: 0, battery: 1, holding, talk: null }); r.pos.x = a.x; r.pos.z = a.z; r.mo.lastPlan = r.mo.search = r.mo.noWay = undefined;
    const T = r.task = { kind: 'look', x: b.x, z: b.z, act: 'look', dur: 5, t: 0, arrived: false }; await run(r === dot ? 90 : 240, () => T.arrived || r.task !== T);
    if (!T.arrived) { const l = local(r.pos.x, r.pos.z); stuck.push(`${r.id} ${sx},${sz} to ${tx},${tz}: at ${l.x.toFixed(1)},${l.z.toFixed(1)}`); }
  };
  for (const f of [...far, ...near]) for (const [k, b] of back.entries()) if (k < 2 || f === far[k]) await go(dot, f, b, k % 2 ? 'grass' : '');
  for (const f of far.slice(0, 3)) await go(dot, f, [0.5, 0.5]);   // (and in at it, as before)
  const front = [[0.1, 2.0], [-0.3, 2.2]];   // (just before the door: walked straight to, not sent out again; science on #221, 12/30)
  for (const f of [[-4, 3], [4, 3], [3, 7], [2.6, -1]]) for (const b of front) await go(dot, f, b);
  at('13:00');   // (22:00: Lantern is up)
  for (const f of [far[0], far[2], ...near]) await go(lantern, f, back[0]);
  want('past the door from the front to the back, in at it, and to just before it', !stuck.length, `${n - stuck.length}/${n} ${stuck.join('; ')}`);
}
console.log(bad ? `FAIL (${bad})` : 'PASS');
process.exit(bad ? 1 : 0);
