// Report (not a check): the island's life for HOURS at a second a step, at a twentieth of a second while anyone has stood a
// minute with somewhere to go (ten minutes of it at most): stands, errands given up, tasks done, lines of the diary written
// again, errors, as JSON to OUT. HOUSE=1: from a save with the hut and the house whole. FINE: the seconds of standing after which
// the steps are a twentieth of a second; STAND: how long a stand is counted from. Copied into scripts/ to run (on the base too):
//   SEED=2 HOURS=120 BRAIN=none|pick OUT=out.json npx tsx --import ./scripts/node-assets.mjs scripts/zz-stuck-life.ts
import './node-land';
import * as THREE from 'three';
import fs from 'node:fs';
const SEED = Number(process.env.SEED ?? 1), HOURS = Number(process.env.HOURS ?? 120), BRAIN = process.env.BRAIN ?? 'none', FINE = Number(process.env.FINE ?? 60), STAND = Number(process.env.STAND ?? 60); let now = Date.parse('2026-11-12T08:00:00+09:00'); const t0 = now; Date.now = () => now;
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(SEED); const pick = mulberry32(SEED + 500);
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const el = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: el, createElementNS: el, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time'); setIslandEpoch(t0); await loadIslandWeather();
if (process.env.HOUSE) { const { HOUSE_N } = await import('../src/robots/house'), R0: any = buildOcean(loc).residents; Object.assign(R0.village.house, { n: HOUSE_N, rope: 40 }); R0.list.find((r: any) => r.id === 'dot').stats.built = 24; R0.save(); Math.random = mulberry32(SEED); }
const R: any = buildOcean(loc).residents, V = R.village, cam = new THREE.Vector3(0, 50, 0);
R.setBrain(BRAIN === 'none' ? null : async (i: any) => { const o = (i.options ?? []).filter((x: any) => x.ready !== false); return o.length ? { goal: { text: 'テスト', why: 'テスト' }, plan: [o[Math.floor(pick() * o.length)].id] } : null; });
const st: any = {}; for (const r of R.list) st[r.id] = { x: r.pos.x, z: r.pos.z, since: 0, kind: '', task: null, arr: false, done: 0, gaveUp: {}, walked: 0, lines: 0, again: 0, texts: new Map<string, number>(), top: {}, last: r.diary.at(-1), jumps: 0, px: r.pos.x, pz: r.pos.z, tells: { done: 0, missed: 0, asleep: 0 } };
// (each telling: how far Dot was when it was chosen, how long it walked, how it ended, which log)
const tells: any[] = []; let tl: any = null; const rakko = R.list.find((r: any) => r.id === 'rakko'), dotR = R.list.find((r: any) => r.id === 'dot');
const stands: any[] = [], fails: any[] = [], jumps: any[] = []; let errors = 0, worst = 0, slow = 0, t = 0, fineS = 0, raft = 0, pier = 0, lastW = -1e9, lastA = 0, k10 = 0; const errs = new Set<string>(); const W0 = performance.now();
const h = () => +(t / 3600).toFixed(2);
const end = (id: string) => { const q = st[id]; if (t - q.since >= STAND && q.kind) stands.push([id, q.kind, Math.round(t - q.since), +q.x.toFixed(1), +q.z.toFixed(1), h()]); };
const save = () => fs.writeFileSync(process.env.OUT!, JSON.stringify({ seed: SEED, brain: BRAIN, hours: h(), cpuMin: +((performance.now() - W0) / 60000).toFixed(1), hut: R.list.find((r: any) => r.id === 'dot').stats.built, house: V.house.n, raft, pier, errors, errs: [...errs].slice(0, 5), worst: Math.round(worst), slow, fineS: Math.round(fineS), res: Object.fromEntries(R.list.map((r: any) => { const q = st[r.id]; return [r.id, { done: q.done, gaveUp: q.gaveUp, walked: Math.round(q.walked), lines: q.lines, again: q.again, top: Object.entries(q.top).sort((a: any, b: any) => b[1] - a[1]).slice(0, 6), tells: q.tells }]; })), tells, jumps, stands, fails }));
while (t < HOURS * 3600) {
  const fine = R.list.some((r: any) => { const q = st[r.id]; return q.kind && t - q.since >= FINE && t - q.since < 660; }), dt = fine ? 0.05 : 1; if (fine) fineS += dt;
  t += dt; now = t0 + Math.round(t * 1000); const p = performance.now(); try { R.update(dt, now, cam); } catch (e: any) { errors++; errs.add(String(e?.stack).slice(0, 300)); } const ms = performance.now() - p; worst = Math.max(worst, ms); if (ms > 150) slow++;
  if (t - lastW >= 60) { lastW = t; R.setWeather(islandWeather(now)); }
  { const k = rakko.task; if (tl && k !== tl.k) { const { k: _, ...x } = tl; tells.push({ ...x, s: Math.round(tl.s), told: !!_.arrived }); tl = null; } if (k?.kind === 'tell') { tl ??= { k, item: k.data.item, d: Math.round(Math.hypot(dotR.pos.x - rakko.pos.x, dotR.pos.z - rakko.pos.z)), s: 0, h: h() }; if (!k.arrived && !rakko.talk) tl.s += dt; } }
  for (const r of R.list) { if (!r.sp.living) r.battery = Math.max(r.battery, 0.3); const q = st[r.id], w = r.went ?? '';
    // (moved further in one step than its legs would take it: seen as a jump)
    const far = Math.hypot(r.pos.x - q.px, r.pos.z - q.pz); if (far > 0.5 + 2.5 * dt && !(r.task?.kind === 'voyage')) { q.jumps++; jumps.push([r.id, r.task?.kind ?? '', +far.toFixed(1), +r.pos.x.toFixed(1), +r.pos.z.toFixed(1), h()]); } q.px = r.pos.x; q.pz = r.pos.z;
    // (its diary: each line, and those written again within a minute of the same one)
    const d = r.diary, i = q.last ? d.lastIndexOf(q.last) : -1; for (const e of d.slice(i + 1)) { q.lines++; const was = q.texts.get(e.text); if (was !== undefined && t - was < 60) { q.again++; q.top[e.text] = (q.top[e.text] ?? 0) + 1; } q.texts.set(e.text, t); if (/^ドットに流木の場所を教える：/.test(e.text)) { if (/できた$/.test(e.text)) q.tells.done++; else if (/会えなかった/.test(e.text)) q.tells.missed++; else if (/眠って/.test(e.text)) q.tells.asleep++; } } q.last = d.at(-1);
    if (r.task !== q.task) { if (q.task) { if (q.arr || q.task.arrived) q.done++; else if (r.blocked > 19 || q.t > 1790) { const why = q.t > 1790 && !(r.blocked > 19) ? 'timeout' : w || 'blocked'; q.gaveUp[why] = (q.gaveUp[why] ?? 0) + 1; fails.push([r.id, q.task.kind, why, +r.pos.x.toFixed(1), +r.pos.z.toFixed(1), +q.task.x.toFixed(1), +q.task.z.toFixed(1), h()]); } } q.task = r.task; q.arr = false; }
    if (r.task) { q.arr = !!r.task.arrived; q.t = r.task.t; }
    const under = r.task && !r.task.arrived && !r.talk ? r.task.kind : ''; if (!under || Math.hypot(r.pos.x - q.x, r.pos.z - q.z) > 1.5) { end(r.id); q.walked += Math.min(5, Math.hypot(r.pos.x - q.x, r.pos.z - q.z)); q.x = r.pos.x; q.z = r.pos.z; q.since = t; } q.kind = under; }
  if (V.raft.parts >= 6 && !raft) raft = h(); if (V.pier === 'done' && !pier) pier = h();
  if (BRAIN !== 'none' || t - lastA >= 10) { lastA = t; await Promise.resolve(); await Promise.resolve(); }
  if (t >= (k10 + 1) * 5 * 3600) { k10++; save(); }
}
save(); process.exit(0);
