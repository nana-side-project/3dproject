// Report (not a check): the island's life for HOURS at a second a step, closed and opened again half way; how often the
// residents stop for something new, what they get done, and errors, as one line of JSON. Copied into scripts/ to run (on the base
// too): SEED=2 HOURS=72 BRAIN=none|pick npx tsx --import ./scripts/node-assets.mjs scripts/zz-life-probe.ts
import './node-land';
import * as THREE from 'three';
let now = Date.parse('2026-11-12T08:00:00+09:00'); Date.now = () => now;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const SEED = Number(process.env.SEED ?? 1), HOURS = Number(process.env.HOURS ?? 72), BRAIN = process.env.BRAIN ?? 'none';
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(SEED);
const { loadLand } = await import('../src/ocean/land'), { DOTWORLD } = await import('../src/data/locations'), loc: any = DOTWORLD;
await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time'); setIslandEpoch(now); await loadIslandWeather();
const pick = mulberry32(SEED + 500);
const open = () => { const R: any = buildOcean(loc).residents; R.setBrain(BRAIN === 'none' ? null : async (i: any) => { const o = (i.options ?? []).filter((x: any) => x.ready !== false); return o.length ? { goal: { text: 'テスト', why: 'テスト' }, plan: [o[Math.floor(pick() * o.length)].id] } : null; }); return R; };
const fs0 = await import('node:fs'); const SV = JSON.parse(fs0.readFileSync('../out/r5d-sp.save', 'utf8')); now = SV.now; for (const [k, v] of SV.s) store.set(k, v); let R = open(); if (false) { const { HOUSE_N } = await import('../src/robots/house'); Object.assign(R.village.house, { n: HOUSE_N, rope: 40 }); R.save(); R = open(); } const cam = new THREE.Vector3(0, 50, 0), errors: string[] = [], t0 = now;

const DT = Number(process.env.DT ?? 0.05), MIN = Number(process.env.MIN ?? 20), d = R.list.find((q: any) => q.id === 'dot'); const log: any[] = []; let k = d.task, n = 0, wait = 0, still = 0, big = 0, px = d.pos.x, pz = d.pos.z, away = -1;
if (process.env.AT) { const [x, z] = process.env.AT.split(',').map(Number); d.pos.x = x; d.pos.z = z; } const x0 = d.pos.x, z0 = d.pos.z;
const S: any = R.solids; if (process.env.SEE) { const hits = (S.list ?? [...(S.all ?? [])]).filter?.((q: any) => Math.hypot((q.x ?? 0) - x0, (q.z ?? 0) - z0) < 2.2).map((q: any) => [q.kind, +q.x.toFixed(2), +q.z.toFixed(2), +(q.r ?? 0).toFixed(2), +(q.y0 ?? 0).toFixed(1), +(q.y1 ?? 0).toFixed(1)]); console.log('solids', JSON.stringify(hits), Object.keys(S)); }
for (let t = 0; t < MIN * 60; t += DT) { now += DT * 1000; const b = d.blocked, ok = k; R.update(DT, now, cam); if (d.task !== k) { log.push([Math.round(t), ok?.opt ?? ok?.kind, ok?.arrived ? 'there' : b > 15 ? 'BLOCKED' : 'left', +d.pos.x.toFixed(2), +d.pos.z.toFixed(2)]); if (!ok?.arrived && b > 15) n++; k = d.task; } if (away < 0 && Math.hypot(d.pos.x - x0, d.pos.z - z0) > 3) away = Math.round(t); await Promise.resolve(); }
console.log(JSON.stringify({ DT, x0, z0, blocked: n, away3m: away, log: log.slice(0, 14) })); process.exit(0);
