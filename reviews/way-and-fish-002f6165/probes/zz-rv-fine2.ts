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
let fineN = 0; const fines: any[] = [];
const end = (id: string, s: number) => { const q = st[id]; if (s - q.since >= 300 && q.kind) stands.push([id, q.kind, +((s - q.since) / 60).toFixed(1), +q.x.toFixed(1), +q.z.toFixed(1), h()]); };
for (let s = 0; s < HOURS * 3600; s++) {
  now += 1000; const p = performance.now(); try { R.update(1, now, cam); } catch { errors++; } worst = Math.max(worst, performance.now() - p); if (s % 60 === 0) R.setWeather(islandWeather(now));
  for (const r of R.list) { if (!r.sp.living) r.battery = Math.max(r.battery, 0.3); const q = st[r.id], w = r.went ?? ''; if (w === 'no way' && q.was !== w) q.no++; if (w === 'looking') { q.look++; if (q.was !== w) q.looks++; } q.was = w;
    const under = r.task && !r.task.arrived ? r.task.kind : ''; if (!under || Math.hypot(r.pos.x - q.x, r.pos.z - q.z) > 1.5) { end(r.id, s); q.x = r.pos.x; q.z = r.pos.z; q.since = s; } q.kind = under;
    if (under && s - q.since === 300 && fineN < 12) { fineN++; const task = r.task, x0 = r.pos.x, z0 = r.pos.z, p0 = r.path?.pts?.[0]; let k = 0, far = 0; const T1 = now; for (; k < 12000 && far < 3; k++) { if (process.env.LOG && k % 1200 === 0) { const near: any[] = []; R.solids.each(r.pos.x, r.pos.z, 2.5, (q: any) => near.push([q.kind, +(Math.hypot(q.x - r.pos.x, q.z - r.pos.z)).toFixed(2), q.r, +(q.y0 - R.pierHost.G(r.pos.x, r.pos.z)).toFixed(2), +(q.y1 - R.pierHost.G(r.pos.x, r.pos.z)).toFixed(2)])); console.log(k / 20, r.id, r.task?.kind, r.went, 'blk', r.blocked?.toFixed(1), 'hold', r.holding, 'pos', r.pos.x.toFixed(2), r.pos.z.toFixed(2), 'to', r.task?.x?.toFixed(1), r.task?.z?.toFixed(1), 'path', JSON.stringify(r.path?.pts?.slice(0, 2)), JSON.stringify(near.slice(0, 6)), R.status(r)); } now += 50; R.update(0.05, now, cam); for (const a of R.list) if (!a.sp.living) a.battery = Math.max(a.battery, 0.3); far = Math.hypot(r.pos.x - x0, r.pos.z - z0); }
      fines.push([r.id, task.kind, +x0.toFixed(1), +z0.toFixed(1), h(), r.went ?? '', p0 ? +Math.hypot(p0[0] - x0, p0[1] - z0).toFixed(2) : null, far >= 3 ? +((now - T1) / 1000).toFixed(1) + ' s to free' : 'still there after 600 s, off by ' + far.toFixed(2)]); console.log(JSON.stringify(fines[fines.length - 1])); } }
  if (V.raft.parts >= 6 && !raft) raft = h(); if (V.pier === 'done' && !pier) pier = h();
  if (s % 10 === 0) { await Promise.resolve(); await Promise.resolve(); }
}
const out = { seed: SEED, hut: R.list.find((r: any) => r.id === 'dot').stats.built, raft, pier, land: Object.keys(V.map.reached).length, errors, worst: Math.round(worst), res: Object.fromEntries(R.list.map((r: any) => [r.id, { no: st[r.id].no, looks: st[r.id].looks, lookS: st[r.id].look }])), stands };
console.log('done', fineN); fs.writeFileSync(process.env.OUT!, JSON.stringify(out)); process.exit(0);
