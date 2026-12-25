// Science probe (not committed), key timing: the first raft, piece by piece, and the first crossing.
import './node-land';
import * as THREE from 'three';
import fs from 'node:fs';
(globalThis as any).__SHORE = process.env.SHORE ?? 'off'; (globalThis as any).__SHN = process.env.SHN ?? 3;
let now = Date.parse(process.env.START ?? '2026-11-12T08:00:00+09:00'); Date.now = () => now; let t0 = now;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const SNAP = process.env.LOAD ? JSON.parse(fs.readFileSync(process.env.LOAD, 'utf8')) : null; if (SNAP) { const re = new Map(SNAP.ids.map((q: string, i: number) => [q, `${q.split('#')[0]}#${i + 1}`])); for (const [k, v] of SNAP.store) store.set(k, v.replace(/(?:wood|shell|stone|coconut)#\d+/g, (q: string) => re.get(q) ?? q.replace(/\d+/, '999999'))); now = SNAP.now; }
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(Number(process.env.SEED ?? 1));
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const { findPath } = await import('../src/robots/path');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const { loadIslandWeather, islandWeather, setIslandEpoch } = await import('../src/world/island-time');
if (SNAP) t0 = SNAP.t0; setIslandEpoch(t0); await loadIslandWeather();
const pick = mulberry32(Number(process.env.PICK ?? 99)), BR = process.env.BRAIN ?? 'none', HOURS = Number(process.env.HOURS ?? 120), OUT = process.env.OUT!;
const R: any = buildOcean(loc).residents, V = R.village, items = R.items;
R.setBrain(async (i: any) => { const o = (i.options ?? []).filter((x: any) => x.ready !== false); if (BR === 'none' || !o.length) return null; const p = o[Math.floor(pick() * o.length)]; return { goal: { text: 'テスト', why: 'テスト' }, plan: [p.id] }; });
const cam = new THREE.Vector3(0, 50, 0), d = R.list.find((r: any) => r.id === 'dot');
const org: Map<number, string> = (globalThis as any).__org = new Map(), a0 = items.addAt; items.addAt = (k: string, x: number, z: number) => { a0(k, x, z); const l = items.list; org.set(l[l.length - 1].id, 'log'); };
if (SNAP) { items.list.forEach((it: any, i: number) => { if (SNAP.org[i]) org.set(it.id, SNAP.org[i]); }); if (process.env.RAFT) [V.raft.x, V.raft.z] = process.env.RAFT.split(',').map(Number); }
let snapped = false; const s0 = Math.round((now - t0) / 1000);
let cur: any = null, m = 0, sec = 0, px = d.pos.x, pz = d.pos.z, hold = d.holding, errors = 0; const pieces: any[] = [], T: any = {}, dep: number[] = [], back: any[] = [], lie: any[] = [], turned: any[] = [];
const h = () => +((now - t0) / 3.6e6).toFixed(3), n1 = (x: number) => +x.toFixed(1), mark = (k: string) => { T[k] ??= h(); };
let tot = 0, parts = 0, bn = 0, started = false, sp = V.spare;
for (let s = s0; s < HOURS * 3600; s++) {
  now += 1000; const was = d.task, it = was?.kind === 'gather' ? was.data : null, wd = was?.data;
  try { R.update(1, now, cam); } catch { errors++; }
  if (s % 60 === 0) R.setWeather(islandWeather(now));
  for (const r of R.list) if (!r.sp.living) r.battery = Math.max(r.battery, 0.3);
  const st = Math.hypot(d.pos.x - px, d.pos.z - pz); px = d.pos.x; pz = d.pos.z; if (st < 5) m += st; sec++;
  if (d.holding !== hold) {
    const p = [n1(d.pos.x), n1(d.pos.z)];
    if (d.holding === 'wood') { cur = it ? { o: org.get(it.id) ?? 'drift', at: [n1(it.x), n1(it.z)], y: +loc.f(it.x, it.z).toFixed(2), t: h(), id: it.id } : { o: was?.kind === 'woodtake' ? 'benchwood' : 'given', at: p, t: h() }; m = 0; sec = 0; }
    else if (d.holding === 'piece') { if (hold === 'wood' && cur) { cur.craft = p; cur.mw = n1(m); cur.sw = sec; } else cur = { o: 'spare', at: p, craft: p, t: h(), mw: 0, sw: 0 }; m = 0; sec = 0; }
    else if (hold === 'piece' && V.raft.parts > parts) { pieces.push({ ...cur, raft: p, mp: n1(m), sp: sec, done: h(), parts: V.raft.parts }); mark('raft1'); if (V.raft.parts >= 6) mark('raft6'); }
    else if (hold === 'wood') { const q = V.beachBench; if (q && q.n > bn) { bn = q.n; (T.bench ??= []).push([h(), cur?.o, n1(m), cur?.at]); } }
    hold = d.holding;
  }
  parts = V.raft.parts;
  if (d.stats.built >= 24) mark('hut'); if (Object.keys(V.map.seen).length) mark('seen'); if (V.pier === 'plan') mark('pierPlan'); if (V.pier === 'build') mark('pierBuild');
  if (T.hut !== undefined && T.seen !== undefined) mark('ready'), T.at ??= { parts: V.raft.parts, spare: V.spare, wood: items.list.filter((x: any) => x.kind === 'wood').map((x: any) => [org.get(x.id) ?? 'drift', n1(x.x), n1(x.z)]) };
  if (T.ready !== undefined && !snapped && process.env.SNAP && V.raft.parts === 0) { snapped = true; R.saveNow(); fs.writeFileSync(process.env.SNAP, JSON.stringify({ t0, now, store: [...store], ids: items.list.map((x: any) => `${x.kind}#${x.id}`), org: items.list.map((x: any) => org.get(x.id) ?? '') })); }
  const go = d.task?.kind === 'voyage' && !!d.task.data?.started; if (go && !started) { dep.push(h()); mark('dep'); } started = go;
  if (Object.keys(V.map.reached).length) mark('land');
  if (s % 1800 === 0) { const w = items.list.filter((x: any) => x.kind === 'wood'), l = w.filter((x: any) => org.get(x.id) === 'log').length; lie.push([h(), w.length - l, l, V.raft.parts, V.spare, V.stormLog.length, d.stats.built]); }
  await Promise.resolve(); await Promise.resolve();
  if (V.pier === 'done') mark('pierDone'); { const k = d.task?.kind; if (k && ['shorebench','offer','fit','topget','topput','twist'].includes(k)) (T.sec ??= {})[k] = ((T.sec as any)[k] ?? 0) + 1; const b = V.beachBench; if (b && b.fitted !== T.fitN) { T.fitN = b.fitted; (T.fits ??= []).push(h()); } if (T.ready !== undefined && T.place === undefined && Number.isFinite(V.raft.x)) T.place = R.shoreHost?.place() ?? null; if (T.ready !== undefined && T.raft6 === undefined && s % 60 === 0) (T.tl ??= []).push([h(), k ?? '-', d.holding, +!!R.shoreHost?.wanted(), +!!R.shoreHost?.fine(), V.house?.rope ?? -1]); } if (V.stormLog.length && T.raft6 !== undefined && V.raft.parts < 6) mark('broke'); if (T.broke !== undefined && V.raft.parts >= 6) mark('mended'); tot += st < 5 ? st : 0;
  if (!process.env.FULL && T.land !== undefined && T.hut !== undefined && (T.pierBuild !== undefined || SNAP) && (V.raft.parts >= 6 || T.raft6 !== undefined)) break;
}
const plen = (a: any, b: any) => { const p = findPath(a[0], a[1], b[0], b[1], R.walkCost); if (!p) return NaN; let L = 0, q = a; for (const w of p) { L += Math.hypot(w[0] - q[0], w[1] - q[1]); q = w; } return L; };
const hb = null as any, rf = [V.raft.x, V.raft.z], sb = V.beachBench ? V.beachBench.at : (R.shoreHost?.place() ? [R.shoreHost.place().x, R.shoreHost.place().z] : null);
const hyp = (_: any) => null;
for (const p of pieces) p.hyp = hyp(p.at);
if (T.at) T.at.wood = T.at.wood.map((w: any) => [...w, hyp([w[1], w[2]])]);
fs.writeFileSync(OUT, JSON.stringify({ SHORE: process.env.SHORE ?? 'off', BR, seed: process.env.SEED, start: process.env.START, end: h(), tot: Math.round(tot), wood: items.list.filter((x: any) => x.kind === 'wood').length, spare: V.spare, felled: V.felled.length, errors, T, dep, pieces, lie, house: hb, raft: V.raft, shore: sb, made: V.beachBench ?? null, storms: V.stormLog.length }));
process.exit(0);
