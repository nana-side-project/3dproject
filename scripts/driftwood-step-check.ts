// Headless check (a log across a slope; science on #221, 12/26). Kamemaru, on its way west past the log by (262, 35): low enough
// to step over by the ground on its upper side, a wall by the ground on its lower side, and the way planned straight through it —
// it stood there, or gave up. Whether a log is stepped over goes by the ground under the log (robots/solids.ts hit).
//  1 every log on the shore, for each resident: the same answer all the way round it — a wall from every side, or from none
//  2 Kamemaru past that log and the one by (292, 44), up the slope and down it, at mean sea level, the year's lowest water and the highest: there, never a
//    minute without getting 1.5 m on
//  4 Rakko afloat over a log that lies under the water at the highest tide, not held by it: there
//  3 the others across the same log, Dot and Rakko with a log in their arms too: there
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/driftwood-step-check.ts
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
function send(who: string, [x, z, tx, tz]: number[], o: { wet?: boolean; holding?: string; hour?: number } = {}) {
  { const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + ((o.hour ?? 11) - 9) * 3.6e6; while (t < sim) t += 86400e3; sim = t; }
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
const want = (what: string, legs: number[], g: ReturnType<typeof send>) => {
  const ok = g.end === 'there'; if (!ok) bad++;
  console.log(`${what}, (${legs[0]}, ${legs[1]}) to (${legs[2]}, ${legs[3]}): ${g.end} after ${g.s.toFixed(0)} s at ${g.at}, its way taken up ${g.taken} time(s) ${ok ? 'ok' : 'FAIL'}`);
};

{ // 1
  const { Solids } = await import('../src/robots/solids'), logs = new Set<any>();
  for (let x = -640; x <= 640; x += 8) for (let z = -640; z <= 640; z += 8) R.solids.each(x, z, 6, (o: any) => { if (o.kind === 'driftwood') logs.add(o); });
  for (const r of R.list) {
    const b = R.body(r); let mixed = 0, wall = 0, over = 0;
    for (const o of logs) {
      const one = new Solids(); one.add(o); let hit = 0, n = 0;
      for (let k = 0; k < 24; k++) for (const f of [0.15, 0.5, 0.85, 0.98]) { const a = k / 24 * Math.PI * 2, d = (o.r + b.r) * f, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; n++; if (one.hit(x, z, b, G(x, z))) hit++; }
      if (hit === n) wall++; else if (hit) mixed++; else over++;
    }
    const ok = !mixed && wall > 0 && over > 0; if (!ok) bad++;
    console.log(`1 ${r.id}: of ${logs.size} pieces of log, a wall all round ${wall}, stepped over all round ${over}, a wall from one side only ${mixed} ${ok ? 'ok' : 'FAIL'}`);
  }
}
const past = [[268, 42, 230, 10], [265.5, 39.5, 239.1, 23], [263.8, 39.1, 257.7, 31.2], [264.1, 39.4, 238.7, -10.3], [257.7, 31.2, 264.5, 39.2], [282, 45.7, 288.8, 37.6]];
for (const [h, tide] of [[0, 'mean sea'], [-1.04, 'low water'], [0.91, 'high water']] as const) {
  sea = h; for (const legs of h ? past.slice(1, 4) : past) want(`2 ${tide}, Kamemaru`, legs, send('kame', legs));
}
sea = 0.91; for (const legs of [[245.1, -623.0, 237.9, -628.7], [244.9, -622.9, 237.9, -628.7]]) want('4 high water, Rakko afloat', legs, send('rakko', legs, { wet: true }));
sea = 0;
for (const [who, holding] of [['dot', ''], ['dot', 'wood'], ['lantern', ''], ['rakko', ''], ['rakko', 'wood']]) want(`3 ${who}${holding ? ' with a log' : ''}`, past[3], send(who, past[3], { holding, hour: who === 'lantern' ? 17 : 11 }));   // (Lantern in the evening: in the morning it goes off to something of its own at once)
console.log(bad ? `FAIL ${bad}` : 'PASS');
process.exit(bad ? 1 : 0);
