import './node-land';
import * as THREE from 'three';
const START = process.env.START ?? '2026-11-12T08:00:00+09:00';
let now = Date.parse(START); Date.now = () => now;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(Number(process.env.SEED ?? 2));
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time');
setIslandEpoch(Date.parse(START));
const { regrowBed } = await import('../src/robots/body');
await loadIslandWeather();
const pick = mulberry32(99);
const R: any = buildOcean(loc).residents;
R.setBrain(async (i: any) => { const o = (i.options ?? []).filter((x: any) => x.ready !== false); if (!o.length) return null; const p = o[Math.floor(pick() * o.length)]; return { goal: { text: 'テスト', why: 'テスト' }, plan: [p.id] }; });
import { appendFileSync, writeFileSync } from 'node:fs';
const TAG = process.env.TAG ?? 'x', OUT = '/tmp/claude-0/s/787016586119/scratchpad/out/circle-' + TAG;
const HOURS = Number(process.env.HOURS ?? 200), cam = new THREE.Vector3(0, 50, 0), t0 = now;
if (process.env.MIND === 'none') R.setBrain(null);
writeFileSync(OUT + '.log', ''); writeFileSync(OUT + '.pos', '');
const log = (s: string) => { console.log(s); appendFileSync(OUT + '.log', s + '\n'); };
const jst = (ms: number) => new Date(ms + 9 * 3.6e6).toISOString().slice(5, 19);
const v = R.village, st = () => `built ${R.list[0].stats.built} house ${v.house?.n} wall ${v.wall?.n} pier ${v.pier}/${v.deck} bw ${v.benchWood}`;
const last: any = {}, stall: any = {}; let pos: string[] = [], err = 0, meets = false, given: any = {}, trips = 0, stallN = 0, failTrips = 0; const kindsAll: any = {};
for (let s = 0; s < HOURS * 3600; s++) {
  now += 1000;
  try { R.update(1, now, cam); } catch (e) { if (!err++) log('ERR ' + (e as any).stack); }
  if (s % 60 === 0) R.setWeather(islandWeather(now));
  for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  if (s % 7200 === 0) for (const b of R.beds ?? []) regrowBed(b, now);
  const hr = ((now / 3.6e6 + 9) % 24);
  if (s % 60 === 0) for (const r of R.list) pos.push([r.id, now, r.pos.x.toFixed(2), r.pos.z.toFixed(2), r.task?.kind ?? '-', r.holding || '-', r.wet ? 1 : 0].join(' '));
  for (const r of R.list) {
    const fire = R.meets(hr) && r.task?.kind === 'fire', nw = r.went === 'no way' || r.went === 'nowhere to stand';
    if (R.meets(hr) && !given[r.id] && fire) { given[r.id] = 1; trips++; log(`${jst(now)} set out ${r.id} from ${r.pos.x.toFixed(2)},${r.pos.z.toFixed(2)} hold ${r.holding || '-'} went ${r.went}`); }
    if (!R.meets(hr)) given[r.id] = 0;
    if (nw && !last[r.id]) { const e = R.list.length && (r.mo.noWay ?? []).slice(-1)[0]; const d = r.diary[r.diary.length - 1]?.text ?? '';
      log(`${jst(now)} NOWAY ${r.id} kind ${r.task?.kind ?? '-'}${R.meets(hr) ? ' MEET' : ''} went ${r.went} at ${r.pos.x.toFixed(3)},${r.pos.z.toFixed(3)} to ${e ? e.x.toFixed(2) + ',' + e.z.toFixed(2) + ' n' + e.n : '-'} hold ${r.holding || '-'} | ${d} | ${st()}`);
      if (fire || R.meets(hr)) failTrips++; }
    last[r.id] = nw;
    // stall watch: in meeting hours with 'fire' (or none, given again each step), not arrived, not half a metre on
    const waiting = R.meets(hr) && (r.task?.kind === 'fire' ? !r.task.arrived : r.task == null) ;
    const w = stall[r.id];
    if (waiting && w && Math.hypot(r.pos.x - w.x, r.pos.z - w.z) < 0.5) { if (now - w.t >= 300e3 && !w.said) { w.said = 1; stallN++; log(`${jst(now)} STALL>5min ${r.id} at ${r.pos.x.toFixed(3)},${r.pos.z.toFixed(3)} since ${jst(w.t)} went ${r.went} blocked ${r.blocked.toFixed(1)} act ${r.act} talk ${!!r.talk} hold ${r.holding || '-'} noWay ${JSON.stringify(r.mo.noWay ?? [])} | ${st()}`); writeFileSync(`${OUT}-stall${stallN}.json`, JSON.stringify([...store])); } }
    else { if (w?.said) log(`${jst(now)} stall over ${r.id} after ${((now - w.t) / 60e3).toFixed(1)} min now ${r.pos.x.toFixed(2)},${r.pos.z.toFixed(2)} ${r.task?.kind} arrived ${r.task?.arrived}`); stall[r.id] = waiting ? { x: r.pos.x, z: r.pos.z, t: now } : undefined; }
  }
  if (s % 3600 === 3599) { appendFileSync(OUT + '.pos', pos.join('\n') + '\n'); pos = []; if ((s + 1) % 86400 === 0) { R.save?.(); log(`--- ${(s + 1) / 3600} h ${st()} trips ${trips} noway-in-meet ${failTrips} stalls ${stallN}`); writeFileSync(`${OUT}-${(s + 1) / 3600}h.json`, JSON.stringify([...store])); } }
  await Promise.resolve(); await Promise.resolve();
}
log(`END trips ${trips} noway-in-meet ${failTrips} stalls ${stallN} errors ${err} ${st()}`);
process.exit(0);
