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
let R = open(); const cam = new THREE.Vector3(0, 50, 0), errors: string[] = [], t0 = now;
const who: Record<string, any> = {}; for (const id of ['dot', 'rakko']) who[id] = { stops: 0, run: 0, longest: 0, last: 0, lines: 0, done: 0, told: 0, failed: 0, why: {} as Record<string, number>, at: [] as string[] };
let lies = 0; const held: Record<string, number> = {}; const last = new Map<any, any>();
const read = () => { for (const r of R.list) { const w = who[r.id]; if (!w) continue; const d = r.diary, i = last.has(r) ? d.lastIndexOf(last.get(r)) + 1 : 0;
  for (const e of d.slice(i)) { w.lines++; if (e.key !== 'got') continue;
    if (/途中でやめた.*気になるものが見えた/.test(e.text)) { w.stops++; w.run = e.at - w.last < 10e3 ? w.run + 1 : 1; if (w.run === 1) w.at.push(((e.at - t0) / 3.6e6).toFixed(1)); w.last = e.at; w.longest = Math.max(w.longest, w.run); }
    else if (/：できた/.test(e.text)) { w.done++; if (/場所を教える/.test(e.text)) w.told++; } else if (/：(もうなかった|道がなかった|進めなかった|立てる場所がなかった|時間がかかりすぎた|できなかった)/.test(e.text)) { w.failed++; const k = e.text.replace(/[（(][\d.]+ ?m[）)]/, '').replace(/[\d/]+/g, '').slice(0, 60); w.why[k] = (w.why[k] ?? 0) + 1; } }
  if (d.length) last.set(r, d.at(-1)); } };
for (let s = 1; s <= HOURS * 3600; s++) {
  now += 1000; try { R.update(1, now, cam); } catch (e: any) { if (errors.length < 5) errors.push(String(e?.stack).slice(0, 300)); }
  if (s % 60 === 0) { if (R.drift.kind >= 0 && !R.list.some((r: any) => r.holding === 'drift')) lies++; for (const x of R.list) if (x.holding === 'drift') held[x.id] = (held[x.id] ?? 0) + 1; R.setWeather(islandWeather(now)); read(); }
  for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  await Promise.resolve(); await Promise.resolve();
  if (s === HOURS * 1800) { read(); R.save(); const n = Object.fromEntries(R.list.map((r: any) => [r.id, r.diary.at(-1)?.at])); R = open(); for (const r of R.list) { const e = r.diary.filter((x: any) => x.at <= (n[r.id] ?? 0)).at(-1); if (e) last.set(r, e); } }
}
const V = R.village, dot = R.list.find((r: any) => r.id === 'dot');
console.log(JSON.stringify({ seed: SEED, brain: BRAIN, hours: HOURS, errors, dot: who.dot, rakko: who.rakko, hut: dot.stats.built, house: V.house.n, raft: V.raft.parts, pier: V.pier, deck: V.deck, treasures: V.treasures.length, strangeThingLayHours: +(lies / 60).toFixed(1), heldMin: held }));
process.exit(0);
