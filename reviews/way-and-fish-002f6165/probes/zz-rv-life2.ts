// Science probe: habit alone, HOURS at a second a step: refusals, time spent looking, and every stand of five minutes or more with a task under way.
import './node-land';
import * as THREE from 'three';
import fs from 'node:fs';
const SEED = Number(process.env.SEED), HOURS = Number(process.env.HOURS ?? 120); let now = Date.parse('2026-11-12T08:00:00+09:00'); const t0 = now; Date.now = () => now;
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(SEED);
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const el = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: el, createElementNS: el, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time'); setIslandEpoch(t0); await loadIslandWeather();
const R: any = buildOcean(loc).residents, V = R.village, cam = new THREE.Vector3(0, 50, 0); R.setBrain(null);
const st: any = {}; for (const r of R.list) st[r.id] = { no: 0, look: 0, looks: 0, was: '', x: r.pos.x, z: r.pos.z, since: 0, kind: '' }; const stands: any[] = []; let errors = 0, worst = 0;
const h = () => +((now - t0) / 3.6e6).toFixed(2); let raft = 0, pier = 0;
const end = (id: string, s: number) => { const q = st[id]; if (s - q.since >= 300 && q.kind) stands.push([id, q.kind, +((s - q.since) / 60).toFixed(1), +q.x.toFixed(1), +q.z.toFixed(1), h()]); };
for (let s = 0; s < HOURS * 3600; s++) {
  now += 1000; const p = performance.now(); try { R.update(1, now, cam); } catch { errors++; } worst = Math.max(worst, performance.now() - p); if (s % 60 === 0) R.setWeather(islandWeather(now));
  for (const r of R.list) { if (!r.sp.living) r.battery = Math.max(r.battery, 0.3); const q = st[r.id], w = r.went ?? ''; if (w === 'no way' && q.was !== w) q.no++; if (w === 'looking') { q.look++; if (q.was !== w) q.looks++; } q.was = w;
    const under = r.task && !r.task.arrived ? r.task.kind : ''; if (!under || Math.hypot(r.pos.x - q.x, r.pos.z - q.z) > 1.5) { end(r.id, s); q.x = r.pos.x; q.z = r.pos.z; q.since = s; } q.kind = under; }
  if (V.raft.parts >= 6 && !raft) raft = h(); if (V.pier === 'done' && !pier) pier = h();
  if (process.env.WHO && s % 60 === 0 && h() > Number(process.env.FROM)) { const r = R.list.find((q: any) => q.id === process.env.WHO), d = r.task; console.log(h(), d?.kind, d?.arrived, 't', d?.t?.toFixed?.(0), 'went', r.went, 'blk', r.blocked?.toFixed?.(1), 'bat', r.battery.toFixed(2), 'walk', r.walk, 'talk', !!r.talk, 'stuck', r.stuck, 'path', r.path?.pts?.length, 'pos', r.pos.x.toFixed(1), r.pos.z.toFixed(1), 'to', d?.x?.toFixed(0), d?.z?.toFixed(0), 'g', R.pierHost.G(r.pos.x, r.pos.z).toFixed(2), R.status(r)); }
  if (s % 10 === 0) { await Promise.resolve(); await Promise.resolve(); }
}
const out = { seed: SEED, hut: R.list.find((r: any) => r.id === 'dot').stats.built, raft, pier, land: Object.keys(V.map.reached).length, errors, worst: Math.round(worst), res: Object.fromEntries(R.list.map((r: any) => [r.id, { no: st[r.id].no, looks: st[r.id].looks, lookS: st[r.id].look }])), stands };
fs.writeFileSync(process.env.OUT!, JSON.stringify(out)); process.exit(0);
