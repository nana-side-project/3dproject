// Science probe (not committed): the raft mended with pieces put by; the bench offered, or set aside all along.
import './node-land';
import * as THREE from 'three';
import fs from 'node:fs';
const E = process.env, SNAP = JSON.parse(fs.readFileSync(E.LOAD!, 'utf8')); let now = SNAP.now; Date.now = () => now;
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const re = new Map(SNAP.ids.map((q: string, i: number) => [q, `${q.split('#')[0]}#${i + 1}`])); for (const [k, v] of SNAP.store) store.set(k, v.replace(/(?:wood|shell|stone|coconut)#\d+/g, (q: string) => re.get(q) ?? q.replace(/\d+/, '999999')));
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(Number(E.SEED ?? 1));
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const { loadIslandWeather, setIslandEpoch } = await import('../src/world/island-time'); setIslandEpoch(SNAP.t0); await loadIslandWeather();
const R: any = buildOcean(loc).residents, V = R.village, H = R.shoreHost, d = R.list.find((r: any) => r.id === 'dot'); R.setBrain(async () => null);
const WX = { ok: true, at: 0, cloud: 0.7, rain: 0, code: 2, wind: 3, windDir: 90, gust: 5, pressure: 1012, typhoon: false, source: 'test', record: { station: 'test', at: '' } }; R.setWeather(WX);
const [rx, rz] = E.RAFT!.split(',').map(Number); Object.assign(V.raft, { x: rx, z: rz, parts: +E.PARTS!, hauled: false }); V.spare = +E.SPARE!; V.map.reached = { ...V.map.reached, [Object.keys(V.map.seen)[0]]: { at: now - 864e5 } }; V.house.rope = +(E.ROPE ?? 0);
const cam = new THREE.Vector3(0, 50, 0), t0 = now, h = () => +((now - t0) / 3.6e6).toFixed(2), log: any[] = [], pl = H.place(); let k0 = '', hold = d.holding, taken = 0, took = false, f0 = 0, storeFit = 0, bench: any = null, err = 0, six: any = null, part = V.raft.parts;
for (let s = 0; s < 34 * 3600; s++) { now += 1000; if (E.MODE === 'off' && s % 60 === 0 && pl) { const [x, z] = H.stand(pl); (d.mo.noWay ??= []).splice(0, 99, { x, z, t: now, n: 3 }); }
  if (s % 60 === 0) { for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3); R.setWeather(WX); }
  try { R.update(1, now, cam); } catch { err++; } await Promise.resolve(); await Promise.resolve();
  const k = d.task?.kind ?? '-'; if (d.holding !== hold) { if (d.holding === 'piece') { took = k0 === 'take'; if (took) taken++; } hold = d.holding; } const b = V.beachBench; if ((b?.fitted ?? 0) > f0) { f0 = b.fitted; if (took) storeFit++; } if (b?.n === 2 && bench === null) bench = h();
  if (V.raft.parts > part) { part = V.raft.parts; log.push(h()); } k0 = k; if (V.raft.parts >= 6) { six = h(); break; } }
console.log(JSON.stringify({ snap: E.LOAD!.match(/none-(\d)/)![1], parts: +E.PARTS!, spare: +E.SPARE!, mode: E.MODE, six, bench, at: V.beachBench?.at, fitted: f0, storeFit, taken, left: V.spare, house: V.house.n, log, err })); process.exit(0);
