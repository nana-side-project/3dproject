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
// STATE=<json of the store> POS=<files of positions, comma> WHO=dot GRID=<radius> STEP=<m> HR=19.0 HOLD= SEA=
import { readFileSync, writeFileSync } from 'node:fs';
if (process.env.STATE) for (const [k, val] of JSON.parse(readFileSync(process.env.STATE, 'utf8'))) { store.set(k, val); const c = JSON.parse(val)?.clockMs; if (c) now = c; }
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0); R.setBrain(null);
now += 1000; R.update(1, now, cam);
const HR = Number(process.env.HR ?? 19.2); { const d = new Date(now + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + HR * 3.6e6 - 9 * 3.6e6; if (t < now) t += 86400e3; now = t; }
const v = R.village, WHO = process.env.WHO ?? 'dot', r = R.list.find((q: any) => q.id === WHO), pit = R.places().pit, hut = R.places().hut;
if (process.env.FULL) { // everything built, whatever the save has
  R.list[0].stats.built = 99; v.house.n = 99; v.wall.n = 8; v.pier = 'done'; v.bases = 4; v.posts = 4; v.deck = 8; R.pierHost.drawPier(); }
const calm = { wind: 2, rain: 0 }; void calm;
const seat = (i: number) => [pit.x + Math.cos(i / 4 * 6.28 + 0.6) * 1.7, pit.z + Math.sin(i / 4 * 6.28 + 0.6) * 1.7];
if (process.env.SEA) R.setSeaAt(() => +process.env.SEA!);
now += 1000; R.update(1, now, cam); R.update(1, now += 1, cam);
console.log('hut', hut, 'pit', pit, 'home', r.sp.home, 'built', R.list[0].stats.built, 'house', v.house.n, 'wall', v.wall.n, 'pier', v.pier, v.deck, 'time', new Date(now).toISOString(), 'meets', R.meets(HR));
const near: any[] = []; R.solids.each(seat(0)[0], seat(0)[1], 6, (s: any) => near.push(`${s.kind} ${s.x.toFixed(2)},${s.z.toFixed(2)} r${s.r.toFixed(2)}`)); console.log('dot seat', seat(0).map((x) => x.toFixed(2)), 'ground', R.pierHost.G(...seat(0)).toFixed(2), 'solids within 6:', near.join('; '));
const P: [number, number, string][] = [];
if (process.env.POS) { const seen = new Set<string>(); for (const f of process.env.POS.split(',')) for (const l of readFileSync(f, 'utf8').split('\n')) { const [id, , x, z, k] = l.split(' '); if (id !== WHO) continue; const key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); P.push([+x, +z, k]); } }
if (process.env.GRID) { const g = +process.env.GRID, st = +(process.env.STEP ?? 0.5); for (let x = -g; x <= g; x += st) for (let z = -g; z <= g; z += st) { const px = (process.env.CX ? +process.env.CX : pit.x) + x, pz = (process.env.CZ ? +process.env.CZ : pit.z) + z; const g0 = R.pierHost.G(px, pz); if (g0 > +(process.env.GMIN ?? 0.2) && g0 < +(process.env.GMAX ?? 99)) P.push([px, pz, 'grid']); } }
const body = R.bodyOf?.(r); let n = 0, bad = 0, inside = 0; const out: string[] = [], byKind: any = {};
const MAX = +(process.env.MAX ?? 4000), sk = Math.max(1, Math.ceil(P.length / MAX));
for (let i = 0; i < P.length; i += sk) {
  const [x, z, k] = P[i];
  R.list.forEach((q: any, j: number) => { if (q !== r) { const s = seat(j); q.pos.x = s[0]; q.pos.z = s[1]; q.task = { kind: 'fire', x: s[0], z: s[1], act: 'sit', dur: 1e9, t: 0, arrived: true }; q.stuck = false; q.talk = undefined; } });
  r.pos.set(x, R.pierHost.G(x, z), z); r.task = null; r.resume = undefined; r.talk = undefined; r.path = undefined; r.goal = undefined; r.went = undefined; r.blocked = 0; r.stuck = false; r.wear = 0; r.wet = false; r.mo.noWay = undefined; r.mo.lastPlan = undefined; r.mo.recheck = 0; r.holding = process.env.HOLD ?? ''; r.battery = 1;
  R.update(1, now += 1, cam); if (r.task?.kind === 'fire' && !r.task.arrived && !r.path && r.went !== 'no way') R.update(1, now += 1, cam);
  n++; const b = byKind[k] ??= [0, 0]; b[0]++;
  if (r.went === 'no way' || r.went === 'nowhere to stand') { bad++; b[1]++; let hit = '';  R.solids.each(x, z, 1.6, (s: any) => { hit += ` ${s.kind}@${Math.hypot(s.x - x, s.z - z).toFixed(2)}r${s.r.toFixed(2)}`; }); out.push(`${x.toFixed(2)},${z.toFixed(2)} ${k} g${R.pierHost.G(x, z).toFixed(2)} ${r.went} d${Math.hypot(x - pit.x, z - pit.z).toFixed(0)}${hit}`); }
}
console.log(`${WHO}: tried ${n}, no way ${bad} (${(100 * bad / n).toFixed(2)}%)`, JSON.stringify(Object.fromEntries(Object.entries(byKind).filter(([, b]: any) => b[1]))));
console.log(out.slice(0, +(process.env.SHOW ?? 30)).join('\n')); if (process.env.OUTF) writeFileSync(process.env.OUTF, out.join('\n'));
process.exit(0);
