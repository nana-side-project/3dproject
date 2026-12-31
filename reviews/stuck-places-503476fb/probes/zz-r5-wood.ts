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
  { const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (who === 'lantern' ? 13 : 2) * 3.6e6; while (t < sim) t += 86400e3; sim = t; }
  const r = R.list.find((q: any) => q.id === who);
  for (const q of R.list) { q.talk = q.resume = undefined; q.battery = 1; q.hunger = q.sleepy = 0.1; if (q !== r) { q.pos.set(q.sp.home[0], G(...(q.sp.home as [number, number])), q.sp.home[1]); q.path = q.goal = undefined; q.task = { kind: 'wander', x: q.pos.x, z: q.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; } }
  r.pos.set(x, G(x, z), z); r.path = r.goal = r.went = undefined; r.blocked = r.under = r.head = 0; r.wet = G(x, z) < sea + 0.05; r.holding = o.holding ?? ''; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = r.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false, wet: !!o.wet };
  let mx = 0, inS = 0, ox = x, oz = z; const BR: any = { dot: .28, rakko: .2, kame: .3, lantern: .2 }; let s = 0, last = 0, px = x, pz = z, taken = 0, had = false, low = Infinity;
  while (s < 900 && r.task === t && !t.arrived && s - last <= 60) {
    s += DT; sim += DT * 1000; r.hunger = r.sleepy = 0.1; r.battery = 1; R.update(DT, sim, cam); { const d = Math.hypot(r.pos.x - ox, r.pos.z - oz); mx = Math.max(mx, d); ox = r.pos.x; oz = r.pos.z; if ((R.solids as any).hit(r.pos.x, r.pos.z, { r: 0.05, y0: 0.1, y1: 0.4, step: 0.05 }, G(r.pos.x, r.pos.z))) inS += DT; }
    if (!!r.path && !had) taken++; had = !!r.path; low = Math.min(low, G(r.pos.x, r.pos.z));
    if (Math.hypot(r.pos.x - px, r.pos.z - pz) > 1.5) { px = r.pos.x; pz = r.pos.z; last = s; }
  }
  const end = t.arrived ? 'there' : s - last > 60 ? 'stood a minute' : r.task !== t ? `gave up${r.went ? ` (${r.went})` : ''}` : 'still on its way';
  r.holding = ''; return { mx, inS, end, s, taken, low, at: `${r.pos.x.toFixed(1)}, ${r.pos.z.toFixed(1)}` };
}


const SOL: any = R.solids;
const rnd = mulberry32(Number(process.env.RND ?? 31)), N = Number(process.env.N ?? 120), IDS = ['dot', 'rakko', 'kame', 'lantern'], out: any[] = [];
const near = (x: number, z: number, r: number) => { let n = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; for (const d of [0.55, 0.9]) if (SOL.hit(x + Math.cos(a) * d * r, z + Math.sin(a) * d * r, { r: 0.05, y0: 0.1, y1: 0.4, step: 0.05 }, G(x, z))) n++; } return n; };
const at = (cx: number, cz: number, rad: number, tight: boolean): [number, number] | null => { for (let k = 0; k < 60000; k++) { const x = cx + (rnd() - .5) * 2 * rad, z = cz + (rnd() - .5) * 2 * rad, g = G(x, z); if (g < 0.5 || g > 14 || Math.abs(G(x + 1, z) - G(x - 1, z)) > 0.6 || Math.abs(G(x, z + 1) - G(x, z - 1)) > 0.6 || SOL.hit(x, z, { r: 0.3, y0: 0.1, y1: 0.4, step: 0.05 }, g)) continue; if (tight && near(x, z, 1) < 5) continue; return [x, z]; } return null; };
for (let i = 0; i < N; i++) { const a = at(0, -200, 600, true); if (!a) continue; const b = at(a[0], a[1], 45, false); if (!b) continue; const g: any = send(IDS[i % 4], [...a, ...b]); out.push([IDS[i % 4], ...a.map((v) => +v.toFixed(1)), ...b.map((v) => +v.toFixed(1)), g.end, Math.round(g.s), +(g.mx / DT).toFixed(1), +g.inS.toFixed(1)]); }
console.log(JSON.stringify(out)); process.exit(0);
