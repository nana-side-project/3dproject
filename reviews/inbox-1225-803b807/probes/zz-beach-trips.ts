// Science probe (not committed), key beach: every change of what Dot holds, where, and the metres and seconds since the last.
import './node-land';
import * as THREE from 'three';
import fs from 'node:fs';
let now = Date.parse(process.env.START ?? '2026-11-12T08:00:00+09:00'); Date.now = () => now; const t0 = now;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(Number(process.env.SEED ?? 1));
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time');
setIslandEpoch(t0); await loadIslandWeather();
const pick = mulberry32(99), BR = process.env.BRAIN ?? 'none', HOURS = Number(process.env.HOURS ?? 300), OUT = process.env.OUT!;
const R: any = buildOcean(loc).residents, V = R.village, T = R.T;
R.setBrain(async (i: any) => { const o = (i.options ?? []).filter((x: any) => x.ready !== false); if (BR === 'none' || !o.length) return null; const p = o[Math.floor(pick() * o.length)]; return { goal: { text: 'テスト', why: 'テスト' }, plan: [p.id] }; });
const cam = new THREE.Vector3(0, 50, 0), d = R.list.find((r: any) => r.id === 'dot');
const ev: any[] = [], st: any[] = []; let hold = d.holding, m = 0, mv = 0, sec = 0, lastK = '', key = '', px = d.pos.x, pz = d.pos.z, errors = 0;
const bud: Record<string, [number, number, number]> = {};   // task kind|holding -> [s, metres, s moving]
const h = () => +((now - t0) / 3.6e6).toFixed(3), n1 = (x: number) => +x.toFixed(2);
const dump = (done = 0) => fs.writeFileSync(OUT, JSON.stringify({ done, BR, seed: process.env.SEED, hours: h(), errors, ev, st, bud, home: d.sp.home, pier: R.pierHost.at, places: R.places(), raft: V.raft, felled: V.felled, storms: V.stormLog, sail: (() => { try { return { h: R.huskSites() }; } catch { return null; } })() }));
for (let s = 0; s < HOURS * 3600; s++) {
  now += 1000;
  const wasTask = d.task;
  const items0 = d.task?.kind === 'gather' ? d.task.data : null;
  try { R.update(1, now, cam); } catch { errors++; }
  if (s % 60 === 0) R.setWeather(islandWeather(now));
  for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  const st1 = Math.hypot(d.pos.x - px, d.pos.z - pz); px = d.pos.x; pz = d.pos.z; const mm = st1 < 5 ? st1 : 0; m += mm; if (mm > 0.02) mv++; sec++;
  const k = `${wasTask?.kind ?? '-'}|${d.holding || '-'}`, b = (bud[k] ??= [0, 0, 0]); b[0]++; b[1] += mm; if (mm > 0.02) b[2]++;
  if (d.holding !== hold) {
    ev.push({ t: h(), from: hold, to: d.holding, k: wasTask?.kind, x: n1(d.pos.x), z: n1(d.pos.z), g: n1(T ? loc.f(d.pos.x, d.pos.z) : 0), can: n1(T.landCover(d.pos.x, d.pos.z).can), it: items0 ? [n1(items0.x), n1(items0.z), n1(loc.f(items0.x, items0.z)), n1(T.landCover(items0.x, items0.z).can)] : undefined, m: n1(m), mv, sec, next: d.task?.kind,
      s: [d.stats.built, V.pier, V.posts, V.deck, V.raft.parts, V.house.n, V.spare, V.benchWood] });
    hold = d.holding; m = 0; mv = 0; sec = 0;
  }
  const kk = JSON.stringify([d.stats.built, V.pier, V.bases, V.posts, V.deck, V.raft.parts, V.raft.hauled, V.house.n, V.spare, V.benchWood, Object.keys(V.map.seen).length > 0, V.felled.length, V.fires, V.stormPrep > 0, !!R.wx?.typhoon, islandWeather(now)?.typhoon ? 1 : 0]);
  if (s % 60 === 0 && kk !== key) { key = kk; st.push([h(), ...JSON.parse(kk)]); }
  await Promise.resolve(); await Promise.resolve();
  if (s % 7200 === 0) dump();
}
dump(1); process.exit(0);
