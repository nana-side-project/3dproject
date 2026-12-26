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

const K = R.list.find((r: any) => r.id === 'kame'), G = R.pierHost.G, W0 = performance.now(); let px = 0, pz = 0, since = 0, s = 0, done = 0;
for (; s < HOURS * 3600; s++) {
  now += 1000; try { R.update(1, now, cam); } catch {} if (s % 60 === 0) R.setWeather(islandWeather(now)); for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  if (s % 10 === 0) { await Promise.resolve(); await Promise.resolve(); }
  if (Math.hypot(K.pos.x - px, K.pos.z - pz) > 1.5 || !K.task || K.task.arrived) { px = K.pos.x; pz = K.pos.z; since = s; }
  if (s - since === 60) {
    const t = K.task, g = K.goal; console.log(`h ${((now - t0) / 3.6e6).toFixed(2)} ${new Date(now + 9 * 3.6e6).toISOString()} stands at ${K.pos.x.toFixed(3)},${K.pos.z.toFixed(3)} g ${G(K.pos.x, K.pos.z).toFixed(3)} task ${t.kind} wet ${t.wet} -> ${t.x},${t.z} g ${G(t.x, t.z).toFixed(2)} goal ${JSON.stringify(g)} t ${t.t} path ${JSON.stringify(K.path?.pts.slice(0, 3))} hunger ${K.hunger}`);
    if (Math.hypot(K.pos.x - 268, K.pos.z - 42) < 6 && now - t0 > 20 * 3.6e6) { let k = 0, on = 0, was: any = K.path, tr = 0; for (; k < 24000 && K.task === t && !t.arrived && Math.hypot(K.pos.x - px, K.pos.z - pz) < 1.5; k++) { now += 50; R.update(0.05, now, cam); const chg = K.path !== was; if (chg) on++; was = K.path; if (k > 2000 && tr < 50 && (chg || k % 20 === 0)) { tr++; console.log((k * 0.05).toFixed(2), K.pos.x.toFixed(3), K.pos.z.toFixed(3), 'g', G(K.pos.x, K.pos.z).toFixed(3), 'wet', K.wet, 'head', K.head.toFixed(2), 'went', K.went, 'blk', K.blocked.toFixed(1), JSON.stringify(K.path?.pts.slice(0, 2).map((p: any) => p.map((v: number) => +v.toFixed(1))))); } }
      console.log('fine: stood', (k * 0.05).toFixed(0), 's more; path changes', on); process.exit(0); }
  }
  if (performance.now() - W0 > 85e3) { console.log('wall limit at h', (s / 3600).toFixed(1)); break; }
}
process.exit(0);
