// review probe: DT, MODE (as|nofix), PART (grid|move|push), LIM s wall
import './node-land'; import * as THREE from 'three'; import { writeFileSync } from 'node:fs';
let sim = Date.parse('2026-11-12T08:00:00+09:00'); Date.now = () => sim;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(2);
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0), dot = R.list.find((r: any) => r.id === 'dot'); R.setBrain(null);
const DT = +(process.env.DT ?? 1), MODE = process.env.MODE ?? 'as', PART = process.env.PART ?? 'grid', DECKS = (process.env.DECKS ?? '0,1,4,8').split(',').map(Number), HOLD = (process.env.HOLD ?? '|plank').split('|');
const H = R.pierHost, V = R.village, P = H.at, land = H.landing(), LT = (land[0] - P.x) * P.dx + (land[1] - P.z) * P.dz + 0.6;
const at = (t: number, s: number): [number, number] => [P.x + P.dx * t + P.dz * s, P.z + P.dz * t - P.dx * s];
const loc2 = (x: number, z: number) => [(x - P.x) * P.dx + (z - P.z) * P.dz, (x - P.x) * P.dz - (z - P.z) * P.dx];
const others = R.list.filter((r: any) => r !== dot);
const step = () => { sim += DT * 1000; for (const o of others) { o.task = { kind: 'wander', x: o.pos.x, z: o.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; o.talk = undefined; }
  if (MODE === 'near' && dot.task?.viaDone && Math.hypot(dot.pos.x - land[0], dot.pos.z - land[1]) > 2.5) dot.task.viaDone = dot.task.viaDone.filter((k: string) => k !== land.join());
  const t = dot.task, n = t?.viaDone?.length ?? 0; R.update(DT, sim, cam); dot.battery = 1; dot.wear && 0;
  if (MODE === 'nofix' && t?.viaDone && t.viaDone.length > n && t.via === '') t.viaDone.pop(); };   // the new line's push leaves via '' ; move()'s own leaves it set
const reset = (x: number, z: number, hold: string) => { const h = ((sim / 3.6e6) + 9) % 24; if (h < 10 || h > 15) { const d = Math.floor((sim / 3.6e6 + 9) / 24); sim = ((h < 10 ? d : d + 1) * 24 + 10 - 9) * 3.6e6; dot.task = null; step(); }
  dot.pos.set(x, H.G(x, z), z); dot.task = null; dot.talk = dot.resume = dot.path = dot.goal = dot.went = undefined; dot.holding = hold; dot.stuck = false; dot.wet = false; dot.blocked = 0; dot.head = 0; dot.mo.noWay = []; dot.mo.lastPlan = dot.mo.search = undefined; dot.mo.recheck = 0; dot.mo.wedged = undefined; };
const mk = (x: number, z: number) => dot.task = { kind: 'survey', x, z, act: 'look', dur: 50, t: 0, arrived: false };
console.log('root', P, 'LAND_T', LT.toFixed(2), 'ground along t', [-4,-3,-2,-1,0,1,2].map((t) => t + ':' + H.G(...at(t, 0)).toFixed(2)).join(' '));
V.pier = 'build'; V.posts = 4; V.bases = 4; R.update(1, sim, cam);
const T: any = { deckStand: (d: number) => at(Math.max(-0.6, 0.6 + (d - 1) * 1.2), 0), end: (d: number) => at(d * 1.2 - 0.1, 0), endSide: (d: number) => at(d * 1.2 - 0.3, 0.45), left: () => at(LT - 2, 8), right: () => at(LT - 2, -8), inland: () => at(LT - 10, 0), besideL: () => at(LT + 0.3, 1.1), besideR: () => at(LT + 0.3, -1.1) };
const rows: any[] = [], W0 = Date.parse('2026-01-01'), hr0 = process.hrtime();
function run(tag: any, tm: any, hook?: (s: number) => void) {
  let s = 0, turns = 0, was = '', wet = 0, hit = 0, why = ''; const wet0 = H.G(dot.pos.x, dot.pos.z) <= 0.2;
  const B = { r: 0.15, y0: 0, y1: 0.9, step: 0.25 } as any; const inS = () => !!R.solids.hit(dot.pos.x, dot.pos.z, B, H.G(dot.pos.x, dot.pos.z)); const hit0 = inS();
  while (s < 300 && dot.task === tm && !tm.arrived) { hook?.(s); step(); s += DT; if ((tm.via ?? '') !== was) { was = tm.via ?? ''; turns++; } if (!wet0 && H.G(dot.pos.x, dot.pos.z) <= 0.2) wet++; if (!hit0 && inS()) hit++; }
  why = tm.arrived ? 'arrived' : s >= 300 ? 'timeout' : 'gave up: ' + dot.went; const e = loc2(dot.pos.x, dot.pos.z);
  rows.push({ ...tag, why, s: +s.toFixed(1), turns, wet, hit, end: e.map((v) => +v.toFixed(2)) });
}
{ V.deck = 4; const [x, z] = at(LT - 6, -0.7); reset(x, z, 'plank'); const tm = mk(...(T.end(4) as [number, number])); for (let k = 0; k < 40 && dot.task === tm && !tm.arrived; k++) { step(); let m = '' ; R.solids.each(dot.pos.x, dot.pos.z, 1.5, (s: any) => { const ov = s.r + 0.15 - Math.hypot(s.x - dot.pos.x, s.z - dot.pos.z); if (ov > 0) m += ' ' + s.kind + ' centre ' + Math.hypot(s.x - dot.pos.x, s.z - dot.pos.z).toFixed(2) + ' r ' + s.r.toFixed(2); }); console.log('TR', k, loc2(dot.pos.x, dot.pos.z).map((v) => v.toFixed(2)).join(','), tm.via ? 'via' : '', dot.went, m); } process.exit(0); }
if (PART === 'grid') for (const d of DECKS) for (const hold of HOLD) for (const [tn, tf] of Object.entries(T) as any) {
  V.deck = d; if (d === 0 && !['deckStand', 'left', 'besideL'].includes(tn)) continue;
  for (const t of [LT - 6, LT - 2, LT - 1.2, LT - 0.6, LT - 0.1, LT + 0.2, LT + 0.7, -0.5, 0.5, 2.9, 6, 9.3]) for (const sd of [-2, -0.85, -0.7, -0.5, 0, 0.5, 0.7, 0.85, 2]) {
    const [x, z] = at(t, sd); if (H.G(x, z) <= 0.2 || R.solids.hit(x, z, { r: 0.3, y0: 0, y1: 0.9, step: 0.25 }, H.G(x, z))) continue; if (t > -0.8 && Math.abs(sd) === 0.5 && t > 0) { if (t < 2 && sd < 0) continue; }
    reset(x, z, hold); const [tx, tz] = tf(d); run({ d, hold, tn, t: +t.toFixed(2), sd }, mk(tx, tz)); } }
if (PART === 'push') for (const d of [1, 4, 8]) for (const at0 of [LT - 0.4, LT + 0.3, LT + 0.6]) for (const tn of ['deckStand', 'end']) for (const to of [[LT + 0.4, 1], [LT + 0.4, -1], [LT - 1, 3], [LT - 1, -3], [LT - 6, 0], [LT - 12, 6]]) {
  V.deck = d; const [x, z] = at(LT - 4, 0.3); reset(x, z, 'plank'); let done = false; run({ d, tn, at0: +at0.toFixed(2), to }, mk(...(T[tn](d) as [number, number])), () => { if (!done && loc2(dot.pos.x, dot.pos.z)[0] > at0) { done = true; const [a, b] = at(to[0], to[1]); if (H.G(a, b) > 0.2) { dot.pos.set(a, H.G(a, b), b); dot.path = undefined; } } }); }
if (PART === 'move') for (const d of [1, 4, 8]) for (const from of [[LT - 6, 0], [LT - 3, 3], [LT - 3, -3]]) for (const back of ['left', 'right', 'inland']) for (const when of [0.3, 0.9]) {   // the one it goes to (ask/tell/give) steps off the deck again; and back on
  V.deck = d; const [x, z] = at(from[0], from[1]); reset(x, z, ''); const E = T.end(d), tm = mk(E[0], E[1]); let k = 0; run({ d, from, back, when }, tm, () => { const t = loc2(dot.pos.x, dot.pos.z)[0]; if (k === 0 && t > -0.7 + when * d * 0.6) { k = 1; [tm.x, tm.z] = T[back](); } }); }
const g = new Map<string, any>(); for (const r of rows) { const k = PART === 'grid' ? `deck ${r.d} ${r.tn}` : PART === 'push' ? `deck ${r.d} ${r.tn}` : `deck ${r.d} ->${r.back}`; const a = g.get(k) ?? { n: 0, arr: 0, giveup: 0, timeout: 0, flip: 0, wet: 0, hit: 0, sum: 0 }; g.set(k, a); a.n++; if (r.why === 'arrived') { a.arr++; a.sum += r.s; } else if (r.why === 'timeout') a.timeout++; else a.giveup++; if (r.turns > 4) a.flip++; if (r.wet) a.wet++; if (r.hit) a.hit++; }
for (const [k, a] of g) console.log(k.padEnd(22), `n ${a.n} arrived ${a.arr} gaveup ${a.giveup} timeout ${a.timeout} toandfro ${a.flip} water ${a.wet} solid ${a.hit} mean ${(a.sum / Math.max(1, a.arr)).toFixed(1)}s`);
const name = process.env.OUT!; writeFileSync(name, JSON.stringify(rows)); console.log(rows.length, 'cases', process.hrtime(hr0)[0], 's'); process.exit(0);
