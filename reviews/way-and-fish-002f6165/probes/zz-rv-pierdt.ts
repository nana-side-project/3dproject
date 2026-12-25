// Headless check (a way that falls between the cells of the search; science on #221, 12/25). A way is looked for on a grid
// whose cells' middles only are tried, so a narrow gap between two of them reads as "no way" — Dot, on the shore at
// (-58.8, -165.6) as the gathering began, stood there 126 minutes, refused every second.
//  1 a wall with one gap between two cells: none on the usual grid, found on the others; the gap filled: none on any
//  2 the same search a little at a time comes to the same way as all at once
//  3 on the island as built, put where it failed as the gathering begins (evening and morning): Dot sits at the fire within
//    ten minutes
//  4 a far place walled round: the long searches are gone through a little each frame, none of them long, and it ends in "no
//    way", said once — not begun again while it is fresh
//  5 shut in as the gathering begins, the way opened a quarter of an hour later: the ten minutes' wait ends though it is
//    refused every second, and it sets off within ten minutes more
//  6 a step off the pier's landing, its first plank laid: onto the deck, not sent back to the landing and on again by turns
//    (Dot, four hours; wood-stall-check, 12/25)
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/way-gap-check.ts
import './node-land';
import * as THREE from 'three';
import { performance } from 'node:perf_hooks';


const START = '2026-11-12T08:00:00+09:00'; let sim = Date.parse(START); Date.now = () => sim;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
let bad = 0;
const want = (what: string, ok: boolean, got: unknown = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };

const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(2);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0), dot = R.list.find((r: any) => r.id === 'dot');
R.setBrain(null);
const step = (dt = 1) => { sim += dt * 1000; R.update(dt, sim, cam); dot.battery = 1; };
/** On to the next hr o'clock (JST) — nothing lived between — and Dot put at (x, z) with nothing in hand or in mind. */
const put = (hr: number, x: number, z: number) => {
  const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (hr - 9) * 3.6e6; while (t < sim) t += 86400e3; sim = t;
  dot.pos.set(x, R.pierHost.G(x, z), z); dot.task = null; dot.talk = dot.resume = dot.path = dot.goal = dot.went = undefined; dot.holding = ''; dot.stuck = false; dot.wet = false; dot.mo.noWay = []; dot.mo.lastPlan = dot.mo.search = undefined;
};
const rocks: any[] = []; R.solids.changing(() => rocks);
const ring = (x: number, z: number, rad: number, put = (o: any) => { rocks.push(o); }) => { for (let a = 0; a < 6.28; a += 0.5 / rad) put({ kind: 'rock', x: x + Math.cos(a) * rad, z: z + Math.sin(a) * rad, r: 0.45, y0: -5, y1: 9 }); };
const atFire = () => dot.task?.kind === 'fire' && dot.task.arrived;
R.update(1, sim, cam);


// Dot, a step off the pier's landing with its first plank laid, at several step lengths: does it get to its place on the deck?
for (const dt of [1, 0.5, 0.25, 0.1, 0.05, 1 / 60]) { let there = 0, n = 0, worst = 0, turnsMax = 0; 
  for (const [ox, oz] of [[0, 0], [0.2, 0.1], [-0.2, 0.2], [0.3, -0.3], [-0.3, -0.2]]) {
  put(10, 44.234 + ox, -85.829 + oz); R.village.deck = 1; const t: any = dot.task = { kind: 'survey', x: 43.178, z: -85.114, act: 'look', dur: 5, t: 0, arrived: false }; let s = 0, turns = 0, was = '';
  while (s < 120 && dot.task === t && !t.arrived) { step(dt); s += dt; if ((t.via ?? '') !== was) { was = t.via ?? ''; turns++; } } n++; if (t.arrived) there++; worst = Math.max(worst, s); turnsMax = Math.max(turnsMax, turns); }
  console.log(`dt ${dt.toFixed(3)}: there ${there}/${n}, longest ${worst.toFixed(1)} s, turns up to ${turnsMax}`); }
process.exit(0);
