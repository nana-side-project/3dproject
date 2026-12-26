// Headless check (a way that leads through the water; science on #221, 12/26). Kamemaru, by the water's edge near (268, 42),
// sent to somewhere on land: the way found went by the water, was dropped at the first step below 0.2 m and taken up again back
// on the land, over and over, until the errand's half hour was up. On the island as built, put there and sent, at a twentieth of a
// second a step: it must get there, never a minute without getting 1.5 m on, and take its way up again a few times at most.
//  1 at mean sea level, from along that shore
//  2 at the year's lowest water (-1.04 m), the bed it crosses dry: to walk over, not "the sea ahead" to be turned back from
//  3 Rakko the same, with a log in its arms
//  4 from the sea to somewhere on land
//  5 Rakko and Kamemaru from the shore at (53, -525) out into the sea and round the land, the same at the edge the other way
//  6 Dot, who does not swim, from the same edge: there, and never down into the water on the way
//  7 at the year's highest (+0.91 m), the shore there under water: there or given up, not stood there
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/shore-edge-check.ts
import './node-land';
import * as THREE from 'three';

let sim = Date.parse('2026-11-12T08:00:00+09:00'); Date.now = () => sim;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(2);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0), G = R.pierHost.G; R.setBrain(null);

const DT = 0.05; let bad = 0, sea = 0; R.setSeaAt(() => sea);
/** who, put at (x, z) in the middle of the morning with nothing else to do, sent to (tx, tz), the others at home, out of its way. */
function send(who: string, [x, z, tx, tz]: number[], o: { wet?: boolean; holding?: string } = {}) {
  { const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 2 * 3.6e6; while (t < sim) t += 86400e3; sim = t; }
  const r = R.list.find((q: any) => q.id === who);
  for (const q of R.list) { q.talk = q.resume = undefined; q.battery = 1; q.hunger = q.sleepy = 0.1; if (q !== r) { q.pos.set(q.sp.home[0], G(...(q.sp.home as [number, number])), q.sp.home[1]); q.path = q.goal = undefined; q.task = { kind: 'wander', x: q.pos.x, z: q.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; } }
  r.pos.set(x, G(x, z), z); r.path = r.goal = r.went = undefined; r.blocked = r.under = r.head = 0; r.wet = G(x, z) < sea + 0.05; r.holding = o.holding ?? ''; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = r.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false, wet: !!o.wet };
  let s = 0, last = 0, px = x, pz = z, taken = 0, had = false, low = Infinity;
  while (s < 900 && r.task === t && !t.arrived && s - last <= 60) {
    s += DT; sim += DT * 1000; r.hunger = r.sleepy = 0.1; r.battery = 1; R.update(DT, sim, cam);
    if (!!r.path && !had) taken++; had = !!r.path; low = Math.min(low, G(r.pos.x, r.pos.z));
    if (Math.hypot(r.pos.x - px, r.pos.z - pz) > 1.5) { px = r.pos.x; pz = r.pos.z; last = s; }
  }
  const end = t.arrived ? 'there' : s - last > 60 ? 'stood a minute' : r.task !== t ? `gave up${r.went ? ` (${r.went})` : ''}` : 'still on its way';
  r.holding = ''; return { end, s, taken, low, at: `${r.pos.x.toFixed(1)}, ${r.pos.z.toFixed(1)}` };
}
const want = (what: string, legs: number[], g: ReturnType<typeof send>, ok: boolean) => {
  if (!ok) bad++;
  console.log(`${what}, (${legs[0]}, ${legs[1]}) to (${legs[2]}, ${legs[3]}): ${g.end} after ${g.s.toFixed(0)} s at ${g.at}, its way taken up ${g.taken} time(s), lowest ground ${g.low.toFixed(2)} m ${ok ? 'ok' : 'FAIL'}`);
};
const there = (g: ReturnType<typeof send>) => g.end === 'there' && g.taken <= 5;

for (const legs of [[268, 42, 268.8, 38.7], [267.9, 41.7, 301.5, 22.4], [264.8, 40.5, 282.1, 0.7], [264.3, 39.1, 252.6, 37.4], [282.8, 47.3, 281.5, 38.1]]) { const g = send('kame', legs); want('1 Kamemaru', legs, g, there(g)); }
sea = -1.04;
for (const legs of [[264.7, 41.2, 254.8, 30.5], [267.5, 42.7, 325.1, 51.2]]) { const g = send('kame', legs); want('2 low water, Kamemaru', legs, g, there(g)); }
for (const legs of [[278.6, 44.9, 285.7, 35.5]]) { const g = send('kame', legs, { wet: true }); want('2 low water, Kamemaru, an errand that may go by the sea', legs, g, there(g)); }
sea = 0;
{ const legs = [267.9, 42, 274.8, 40.3], g = send('rakko', legs, { holding: 'wood' }); want('3 Rakko with a log', legs, g, there(g)); }
{ const legs = [262, 60, 270, 40], g = send('kame', legs); want('4 Kamemaru from the sea', legs, g, there(g)); }
for (const who of ['rakko', 'kame']) { const legs = [52.6, -525, -100, -440], g = send(who, legs, { wet: true }); want(`5 ${who === 'kame' ? 'Kamemaru' : 'Rakko'} out into the sea`, legs, g, there(g)); }
for (const legs of [[269.5, 41.5, 272, 40], [285, 45, 300, 46]]) { const g = send('dot', legs); want('6 Dot, on land all the way', legs, g, g.end === 'there' && g.low > 0.15); }
sea = 0.91;
{ const legs = [267.9, 42, 274.8, 40.3], g = send('kame', legs); want('7 high water, Kamemaru', legs, g, g.end === 'there' || g.end.startsWith('gave up')); }

console.log(bad ? `FAIL ${bad}` : 'PASS');
process.exit(bad ? 1 : 0);
