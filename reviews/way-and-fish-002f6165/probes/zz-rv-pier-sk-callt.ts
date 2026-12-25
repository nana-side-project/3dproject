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
const step = () => { sim += DT * 1000; for (const o of others) { if (o.talk) continue; o.task = { kind: 'wander', x: o.pos.x, z: o.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; }
  if (MODE === 'near' && dot.task?.viaDone && Math.hypot(dot.pos.x - land[0], dot.pos.z - land[1]) > 2.5) dot.task.viaDone = dot.task.viaDone.filter((k: string) => k !== land.join());
  const t = dot.task, n = t?.viaDone?.length ?? 0; R.update(DT, sim, cam); dot.battery = 1; dot.wear && 0;
  if (MODE === 'nofix' && t?.viaDone && t.viaDone.length > n && t.via === '') t.viaDone.pop(); };   // the new line's push leaves via '' ; move()'s own leaves it set
const reset = (x: number, z: number, hold: string) => { const h = ((sim / 3.6e6) + 9) % 24; if (h < 10 || h > 15) { const d = Math.floor((sim / 3.6e6 + 9) / 24); sim = ((h < 10 ? d : d + 1) * 24 + 10 - 9) * 3.6e6; dot.task = null; step(); }
  dot.pos.set(x, H.G(x, z), z); dot.task = null; dot.talk = dot.resume = dot.path = dot.goal = dot.went = undefined; dot.holding = hold; dot.stuck = false; dot.wet = false; dot.blocked = 0; dot.head = 0; dot.mo.noWay = []; dot.mo.lastPlan = dot.mo.search = undefined; dot.mo.recheck = 0; dot.mo.wedged = undefined; };
const mk = (x: number, z: number) => dot.task = { kind: 'survey', x, z, act: 'look', dur: 50, t: 0, arrived: false };
console.log('root', P, 'LAND_T', LT.toFixed(2), 'ground along t', [-4,-3,-2,-1,0,1,2].map((t) => t + ':' + H.G(...at(t, 0)).toFixed(2)).join(' '));
V.pier = 'build'; V.posts = 4; V.bases = 4; R.update(1, sim, cam);
const T: any = { deckStand: (d: number) => at(Math.max(-0.6, 0.6 + (d - 1) * 1.2), 0), end: (d: number) => at(d * 1.2 - 0.1, 0), endSide: (d: number) => at(d * 1.2 - 0.3, 0.45), left: () => at(LT - 2, 8), right: () => at(LT - 2, -8), inland: () => at(LT - 10, 0), besideL: () => at(LT + 0.3, 1.1), besideR: () => at(LT + 0.3, -1.1) };

// an ordinary call away: Dot, past the landing, spots another within 14 m, walks over (keep + approach), talks, and resumes the same task
const L0 = R.list.find((r: any) => r.id === (process.env.O ?? 'lantern')); let tot: any = {}; const out: any[] = [];
const rnd = Math.random; let ln = 0;
for (const d of [1, 4, 8]) for (const tn of ['deckStand', 'end']) for (const at0 of [LT + 0.3, 0.4, 2.5]) for (const o of [[-5, 4], [-5, -4], [-8, 0], [-8, 5], [-3, 6], [-3, -6]]) {
  if (at0 > d * 1.2 - 1) continue;
  V.deck = d; const [ox, oz] = at(o[0], o[1]); if (H.G(ox, oz) <= 0.3) continue;
  sim += 40 * 60e3; const [x, z] = at(LT - 4, 0.3); reset(x, z, 'plank'); for (const q of others) { q.task = null; q.talk = null; } dot.stats.talkUse = 0; L0.stats.talkUse = 0;
  for (const q of others) if (q !== L0) { const [a, b] = at(-60, 0); q.pos.set(a, H.G(a, b), b); } L0.pos.set(...(at(-60, 5).flatMap((v, i) => i ? [0, v] : [v]) as [number, number, number]));
  const tm: any = mk(...(T[tn](d) as [number, number])); let s = 0, phase = 0, from: any, back: any, r2 = 0, prev = 'tm', calls = 0, talked = 0;
  while (s < 70 && !tm.arrived) { if (phase === 0 && loc2(dot.pos.x, dot.pos.z)[0] > at0) { phase = 1; L0.pos.set(ox, H.G(ox, oz), oz); dot.stats.talkUse = 1; Math.random = () => rnd() * 0.3; }
    step(); s += DT; const live = dot.task === tm || dot.resume === tm || dot.task?.kind === 'approach' || dot.talk;
    if (dot.task?.kind === 'approach' && prev !== 'approach') { calls++; from = loc2(dot.pos.x, dot.pos.z); phase = 2; Math.random = rnd; } if (dot.talk) talked = 1;
    if (dot.task === tm && prev !== 'tm' && phase === 2) { phase = 4; back = loc2(dot.pos.x, dot.pos.z); r2 = s; } else if (phase === 4 && dot.task?.kind === 'approach') phase = 2;
    if (process.env.TR && out.length < 2 && phase > 0 && Math.round(s*10)%20 === 0) console.log(s.toFixed(0), dot.task?.kind, "talk", !!dot.talk, "to L", Math.hypot(dot.pos.x-L0.pos.x, dot.pos.z-L0.pos.z).toFixed(1), loc2(dot.pos.x,dot.pos.z).map((v)=>v.toFixed(1)).join(), "L", loc2(L0.pos.x,L0.pos.z).map((v)=>v.toFixed(1)).join(), L0.act, L0.task?.kind, dot.blocked.toFixed(1), dot.went, tm.viaDone?.length, dot.mo.recheck);
    prev = dot.task === tm ? 'tm' : dot.task?.kind ?? ''; if (!live) break; }
  Math.random = rnd; const why = tm.arrived ? 'arrived' : s >= 200 ? 'still at it, 200 s' : 'gave up ' + dot.went;
  if (out.length < 6) console.log("dbg", d, tn, at0, o.join(), why, "phase", phase, "s", s.toFixed(0), dot.task?.kind, !!dot.talk, dot.talk?.i, dot.talk?.lines?.length, dot.talk?.pending);
  const key = (talked ? 'talked: ' : 'no talk: ') + why + (tm.arrived && phase < 4 ? ' (never called)' : ''); tot[key] = (tot[key] ?? 0) + 1; out.push({ d, tn, at0, o, why, calls, talked, phase, mark: tm.viaDone?.length ?? 0, from: from?.map((v: number) => +v.toFixed(1)), back: back?.map((v: number) => +v.toFixed(1)), s2: +(s - r2).toFixed(0), end: loc2(dot.pos.x, dot.pos.z).map((v) => +v.toFixed(1)), next: dot.task?.kind });
}
console.log(MODE, DT, JSON.stringify(tot)); writeFileSync(process.env.OUT!, JSON.stringify(out)); for (const r of out.slice(0, 60)) if (r.why !== 'arrived') { if (ln++ < 8) console.log(JSON.stringify(r)); } process.exit(0);
