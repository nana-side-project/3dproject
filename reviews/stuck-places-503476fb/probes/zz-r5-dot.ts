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
const fs0 = await import('node:fs'); const await0 = (x: string) => fs0.writeFileSync(process.env.DUMP!, x); let R = open(); if (process.env.HOUSE) { const { HOUSE_N } = await import('../src/robots/house'); Object.assign(R.village.house, { n: HOUSE_N, rope: 40 }); R.save(); R = open(); } const cam = new THREE.Vector3(0, 50, 0), errors: string[] = [], t0 = now;
const who: Record<string, any> = {}; for (const id of ['dot', 'rakko']) who[id] = { stops: 0, run: 0, longest: 0, last: 0, lines: 0, done: 0, told: 0, failed: 0, why: {} as Record<string, number>, at: [] as string[] };
let lies = 0; const held: Record<string, number> = {}; const last = new Map<any, any>();
const read = () => { for (const r of R.list) { const w = who[r.id]; if (!w) continue; const d = r.diary, i = last.has(r) ? d.lastIndexOf(last.get(r)) + 1 : 0;
  for (const e of d.slice(i)) { w.lines++; if (e.key !== 'got') continue;
    if (/途中でやめた.*気になるものが見えた/.test(e.text)) { w.stops++; w.run = e.at - w.last < 10e3 ? w.run + 1 : 1; if (w.run === 1) w.at.push(((e.at - t0) / 3.6e6).toFixed(1)); w.last = e.at; w.longest = Math.max(w.longest, w.run); }
    else if (/：できた/.test(e.text)) { w.done++; if (/場所を教える/.test(e.text)) w.told++; } else if (/：(もうなかった|道がなかった|進めなかった|立てる場所がなかった|時間がかかりすぎた|できなかった)/.test(e.text)) { w.failed++; const k = e.text.replace(/[（(][\d.]+ ?m[）)]/, '').replace(/[\d/]+/g, '').slice(0, 60); w.why[k] = (w.why[k] ?? 0) + 1; } }
  if (d.length) last.set(r, d.at(-1)); } };
const tells: any[] = [], stands: any[] = []; let cur: any = null; const st: Record<string, any> = {}, fails: Record<string, number> = {}; const nf = new Map<any, number>();
const nearH: Record<string, number> = {}; const RK: Record<string, number[]> = {}; let ph = -1; const HB = [0,0,0,0,0]; let hsum = 0, hn = 0, piles = 0, lastTell = -1e9, hiTell = 0, trbl: any = {}, eats: number[] = [], wasK = ''; const lastT: any = {};
const acct = (s: number) => { const r = R.list.find((q: any) => q.id === 'rakko'), k = r.task?.kind ?? '-', h = r.hunger, hr = new Date(now + 9 * 3.6e6).getUTCHours(), nt = hr < 6 || hr >= 18 ? 1 : 0; const q = RK[k] ??= [0, 0, 0, 0, 0]; q[0]++; if (ph >= 0 && h > ph) q[1] += h - ph; ph = h; for (const [i, l] of [0.5, 0.6, 0.7, 0.8, 0.92].entries()) if (h > l) HB[i]++; if (h > 0.7) { q[2 + nt]++; if (s - lastTell < 3600) hiTell++; } if (k === 'tell') { lastTell = s; } if (k === 'forage' && wasK !== 'forage' && wasK !== 'eat') eats.push(+h.toFixed(2)); wasK = k; hsum += h; hn++;
  for (const [a, b] of Object.entries(r.body?.troubles ?? {})) { const p = lastT[a] ?? 0; if ((b as number) > p) trbl[a] = (trbl[a] ?? 0) + (b as number) - p; lastT[a] = b; } for (const a of Object.keys(lastT)) if (!(a in (r.body?.troubles ?? {}))) lastT[a] = 0; }; let prevD: any = null, nB = 0; const step = (s: number) => { { const d = R.list.find((q: any) => q.id === 'dot'), k = d.task; if (prevD && prevD.k !== k && !prevD.k.arrived && prevD.b > 15) { nB++; console.error(JSON.stringify([+(s / 3600).toFixed(3), prevD.k.kind, prevD.k.opt, prevD.x, prevD.z, +prevD.k.x.toFixed(1), +prevD.k.z.toFixed(1), prevD.h])); if (nB === 4) { R.save(); (await0 as any)(JSON.stringify({ now, s: [...store] })); } } prevD = k ? { k, b: d.blocked, x: +d.pos.x.toFixed(2), z: +d.pos.z.toFixed(2), h: d.holding } : null; } acct(s); for (const r of R.list) if (Math.hypot(r.pos.x - 61.5, r.pos.z + 153) < 6) nearH[r.id] = (nearH[r.id] ?? 0) + 1; const rk = R.list.find((r: any) => r.id === 'rakko'), d = R.list.find((r: any) => r.id === 'dot'); const tk = rk.task;
  if (cur && cur.tk !== tk) { const e = rk.diary.slice(-6).reverse().find((x: any) => /場所を教える/.test(x.text)); tells.push({ h: +(cur.s / 3600).toFixed(2), d0: cur.d0, dmin: cur.dmin, sec: s - cur.s, dotM: Math.round(cur.dotM), dotWalk: cur.dotWalk, went: cur.went, still: cur.still, end: String(e?.text ?? '').slice(-34) }); cur = null; }
  if (!cur && tk && /^tell:dot:wood/.test(String(tk.opt ?? ''))) cur = { tk, s, d0: Math.round(Math.hypot(rk.pos.x - d.pos.x, rk.pos.z - d.pos.z)), dmin: 1e9, dotM: 0, dotWalk: 0, still: 0, px: d.pos.x, pz: d.pos.z, rx: rk.pos.x, rz: rk.pos.z };
  if (cur) { const q = Math.hypot(d.pos.x - cur.px, d.pos.z - cur.pz); cur.dotM += q; if (q > 0.02) cur.dotWalk++; if (Math.hypot(rk.pos.x - cur.rx, rk.pos.z - cur.rz) < 0.02) cur.still++; cur.px = d.pos.x; cur.pz = d.pos.z; cur.rx = rk.pos.x; cur.rz = rk.pos.z; cur.went = rk.went ?? cur.went; cur.dmin = Math.min(cur.dmin, +Math.hypot(rk.pos.x - d.pos.x, rk.pos.z - d.pos.z).toFixed(1)); }
  for (const r of R.list) { const t = r.task, p = st[r.id]; if (!p || p.t !== t || !t || t.arrived || Math.hypot(r.pos.x - p.x, r.pos.z - p.z) > 1) { if (p && s - p.s >= (Math.hypot(p.x - 61.5, p.z + 153) < 8 ? 45 : 300)) stands.push([r.id, +(p.s / 3600).toFixed(2), s - p.s, Math.round(p.x), Math.round(p.z), p.k]); st[r.id] = { t, x: r.pos.x, z: r.pos.z, s, k: t?.kind }; } } };
for (let s = 1; s <= HOURS * 3600; s++) {
  now += 1000; try { R.update(1, now, cam); } catch (e: any) { if (errors.length < 5) errors.push(String(e?.stack).slice(0, 300)); }
  step(s); if (s % 60 === 0) { if (R.drift.kind >= 0 && !R.list.some((r: any) => r.holding === 'drift')) lies++; for (const x of R.list) if (x.holding === 'drift') held[x.id] = (held[x.id] ?? 0) + 1; R.setWeather(islandWeather(now)); read(); }
  for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  await Promise.resolve(); await Promise.resolve();
  if (s === HOURS * 1800) { read(); R.save(); const n = Object.fromEntries(R.list.map((r: any) => [r.id, r.diary.at(-1)?.at])); R = open(); for (const r of R.list) { const e = r.diary.filter((x: any) => x.at <= (n[r.id] ?? 0)).at(-1); if (e) last.set(r, e); } }
}
const V = R.village, dot = R.list.find((r: any) => r.id === 'dot');
console.log(JSON.stringify({ seed: SEED, brain: BRAIN, hours: HOURS, errors, dot: who.dot, rakko: who.rakko, hut: dot.stats.built, house: V.house.n, raft: V.raft.parts, pier: V.pier, deck: V.deck, treasures: V.treasures.length, strangeThingLayHours: +(lies / 60).toFixed(1), heldMin: held, stands, nearH, RK, HB, hmean: hsum / hn, hiTell, trbl, eats, eatAt: R.list.find((q: any) => q.id === 'rakko').body?.learn, tells, statsM: R.list.map((r: any) => [r.id, r.stats]) }));
process.exit(0);
