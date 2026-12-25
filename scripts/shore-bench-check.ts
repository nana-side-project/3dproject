// Headless check (docs/proposals/shore-workplace.md; the request to science on #222, 2026-12-25): Dot's second bench, on the
// beach by its raft, made of three logs of driftwood once a storm has taken the raft. On the real island of Dot's world:
//  1 before it is wanted: no step offered (nor one shown not ready), no draw of chance, nothing drawn, no field in the save —
//    with the raft whole; with pieces enough by the hut's bench; no crossing made yet; in a typhoon
//  2 the place: the same twice, no draw of chance; over the highest tide, level, clear of the raft, the pier, the pool, the
//    pandanus, the plots, the hut's bench; reached on foot — for the raft at three places; and none where there is no beach
//  3 a log to each of its three parts; broken off, the log is still in hand and nothing counted; with empty hands, shown not
//    ready and why; the diary's words, the solid that grows with it, the drawing (made without a draw of chance)
//  4 which bench: the one by the raft for a log near it and the raft's pieces; the hut's for a log by the hut, for the hut's
//    own pieces, with the raft whole and no plank wanted, with the bench half made, and when its place is set aside
//  5 by habit alone: the raft lost → the bench made → the raft whole again, pieces shaped at both ends counted; working there
//    Dot stands on the sea's side and faces the bench; its status says so, in both languages
//  6 the save: none / one part / whole / spoilt values; save → load → save the same
//  7 the ways from home to the raft, and to the raft hauled up, stay open with it standing
//  8 a typhoon in the middle of making it: no part added by the storm, and Dot goes on after it; the raft whole before the
//    bench is: no longer offered, the log in hand still finds its use
//  9 an island with no place for it: no step, and the raft is made again as before
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/shore-bench-check.ts
import './node-land';
import * as THREE from 'three';

let sim = Date.parse('2026-10-08T07:00:00+09:00');
Date.now = () => sim;
const store = new Map<string, string>(), KEY = 'seaglass.residents.v1';
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(17);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const { loadIslandWeather } = await import('../src/world/island-time'); await loadIslandWeather();
const { tideTop } = await import('../src/time/sea-level');
const { findPath } = await import('../src/robots/path');
const { statusEn } = await import('../src/live/en');
const { trimStatus } = await import('../src/live/status-line');
const loc: any = DOTWORLD;
await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const { makeResidents } = await import('../src/robots/residents'); const { Solids } = await import('../src/robots/solids');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
let bad = 0;
const want = (what: string, ok: boolean, got = '') => { if (!ok) bad++; console.log(`${what}: ${got} — ${ok ? 'PASS' : 'FAIL'}`); };
const WX = { ok: true, at: 0, cloud: 0.7, rain: 0, code: 2, wind: 3, windDir: 90, gust: 5, pressure: 1012, typhoon: false, source: 'test', record: { station: 'test', at: '' } };
const RAFTS: [number, number][] = [[22, -102], [91, -78], [-35.3, -144]];
/** The island as it is found (or as the save has it), with the hut up, the south island reached and the raft lost at `raft`. */
function island(raft?: [number, number]) {
  const O: any = buildOcean(loc), R = O.residents, V = R.village, dot = R.list.find((r: any) => r.id === 'dot'), cam = new THREE.Vector3();
  R.setWeather(WX); R.setBrain(null);
  if (raft) { dot.stats.built = 24; V.map.seen['south-near'] = { word: 'x', at: 0 }; V.map.reached['south-near'] = true; Object.assign(V.raft, { parts: 0, x: raft[0], z: raft[1] }); V.spare = 0; }
  const opts = () => R.talkDev.optionsFor(dot, R.talkDev.agentOf(dot)) as any[];
  const run = async (secs: number, until?: () => boolean) => { for (let i = 0; i < secs; i++) { sim += 1000; cam.set(dot.pos.x, 30, dot.pos.z); R.update(1, sim, cam); if (i % 10 === 0) { await Promise.resolve(); await Promise.resolve(); } if (until?.()) return true; } return false; };
  const step = () => opts().find((o) => o.id === 'shorebench:build');
  return { O, T: O.T, R, V, H: R.shoreHost, dot, opts, run, step };
}
/** The residents alone on level ground, from the save as it is (loading only: quicker than the island). */
function flat() { const f = () => 2, T: any = { ground: f, floor: f, top: f, landCover: () => ({ can: 0, sand: 1 }), vegH: () => 0, solids: new Solids() }; const R: any = makeResidents({ id: 'kayama', lat: 24.37, lon: 124.03, f } as any, T, ['テスト魚'], ['テスト鳥']); R.setBrain(null); return R; }
/** f run, and how often it drew on the island's chance. */
function draws<T>(f: () => T): [T, number] { const keep = Math.random; let n = 0; Math.random = () => { n++; return keep(); }; try { return [f(), n]; } finally { Math.random = keep; } }
const put = (I: any, x: number, z: number) => { I.dot.pos.x = x; I.dot.pos.z = z; I.dot.pos.y = I.T.h(x, z); I.dot.task = null; I.dot.path = undefined; };
const saved = (R: any) => { R.save(); return JSON.parse(store.get(KEY)!); };
/** One step taken up by its own mind's hand: Dot by the place, the task given, its time let run. */
async function build(I: any) { I.dot.holding = 'wood'; const p = I.V.shoreBench ?? I.H.place(), [x, z] = I.H.stand(p); put(I, x, z); I.dot.task = I.R.talkDev.taskFor(I.dot, 'shorebench:build'); const n = I.V.shoreBench?.n ?? 0; await I.run(120, () => (I.V.shoreBench?.n ?? 0) > n); }

const A = island(RAFTS[0]);
await A.run(5); Object.assign(A.V.raft, { parts: 0, x: RAFTS[0][0], z: RAFTS[0][1] });
{ // 1
  const { V, dot, R, H } = A; const none = (what: string, set: () => void, back: () => void) => { set(); dot.holding = 'wood'; const [o] = draws(() => A.step()), [, n] = draws(() => H.wanted()); dot.holding = ''; const o2 = A.step(); back(); return !o && !o2 && n === 0 ? '' : what; };
  const wrong = [
    none('raft whole', () => { V.raft.parts = 6; }, () => { V.raft.parts = 0; }), none('two short', () => { V.raft.parts = 4; }, () => { V.raft.parts = 0; }),
    none('pieces by the bench', () => { V.spare = 4; }, () => { V.spare = 0; }), none('no crossing yet', () => { delete V.map.reached['south-near']; }, () => { V.map.reached['south-near'] = true; }),
    none('hut not up', () => { dot.stats.built = 23; }, () => { dot.stats.built = 24; }), none('typhoon', () => { R.setWeather({ ...WX, typhoon: true }); }, () => { R.setWeather(WX); }),
    none('raft never laid', () => { V.raft.x = NaN; }, () => { V.raft.x = RAFTS[0][0]; }),
  ].filter(Boolean);
  const s = saved(R);
  want('1 before it is wanted: not offered, no draw, nothing drawn, no field in the save', !wrong.length && !H.group() && !('shoreBench' in s.village) && !V.shoreBench, wrong.join(', ') || 'seven states');
}
{ // 2
  const top = tideTop(loc), bench: [number, number] = [62.6, -144.4]; const said: string[] = []; let ok = true;
  for (const raft of RAFTS) {
    Object.assign(A.V.raft, { x: raft[0], z: raft[1] }); const [p, n] = draws(() => A.H.place());
    A.V.raft.x += 50; A.H.place(); A.V.raft.x = raft[0]; const again = A.H.place();   // (forgotten, and looked for again)
    if (!p) { ok = false; said.push(`${raft}: none`); continue; }
    const st = A.H.stand(p) as [number, number], T = A.T, d = (q: number[]) => Math.hypot(q[0] - p.x, q[1] - p.z), pier = A.R.pierHost;
    let lo = 9, hi = -9; for (const c of [[p.x, p.z], st]) for (let k = 0; k < 24; k++) { const h = T.h(c[0] + Math.cos(k * 0.262) * 0.7, c[1] + Math.sin(k * 0.262) * 0.7); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const pool = A.R.huskSites().pool, trees = A.V.sailHost.sites.trees;
    const fine = again.x === p.x && again.z === p.z && n === 0 && lo > top + 0.2 && hi - lo < 0.3 && d(raft) >= 4 && d(raft) <= 31 && d([pool.x, pool.z]) >= 6 && trees.every((t: any) => d([t.x, t.z]) >= 4) && d(bench) >= 30
      && [-6, -3, 0, 3, 6, 9].every((t) => d(pier.along(t)) >= 5.9) && !!findPath(61, -145, st[0], st[1], A.R.walkCost);
    const back = Math.min(...[4, 8, 12, 16, 20].filter((m) => T.h(st[0] - Math.sin(p.face) * m, st[1] - Math.cos(p.face) * m) < 0), 99);   // (the sea at its back)
    ok &&= fine && back < 25; said.push(`raft ${raft} → (${p.x.toFixed(1)}, ${p.z.toFixed(1)}), ${d(raft).toFixed(1)} m off, ${(lo - top).toFixed(2)} m over the highest tide, sea ${back} m behind Dot, ${n} draws`);
  }
  want('2 the place: the same twice, no draw, dry, level, clear, in reach, the sea behind', ok, said.join('; '));
  Object.assign(A.V.raft, { x: RAFTS[0][0], z: RAFTS[0][1] });
}
{ // 3
  const { V, dot, H, R } = A; dot.holding = ''; const o = A.step();
  dot.holding = 'wood'; const ready = A.step(), p = H.place();
  const told = o?.ready === false && o.needs === '流木を持っていること' && ready && ready.ready !== false && ready.label === '筏のそばの浜に作業台を作る（1/3。流木を家まで運ばずに削れる）';
  put(A, ...(H.stand(p) as [number, number])); dot.task = R.talkDev.taskFor(dot, 'shorebench:build'); await A.run(20); const half = dot.task?.kind === 'shorebench' && dot.task.arrived; dot.task = null;
  const kept = half && !V.shoreBench && dot.holding === 'wood' && !H.group();
  const ns: string[] = [];
  for (let k = 1; k <= 3; k++) { await build(A);
    const solid: any[] = []; R.solids.each(p.x, p.z, 1, (s: any) => { if (s.kind === 'bench') solid.push(s); }); ns.push(`${V.shoreBench?.n}/${solid.length}/${H.drawn()}/${dot.holding || '-'}`); }
  const words = dot.diary.map((e: any) => e.text).filter((t: string) => /作業台/.test(t) && !/：/.test(t)).slice(-3);
  want('3 a log to each part; broken off, nothing lost or counted; not ready with empty hands', !!told && kept && ns.join() === '1/1/2/-,2/2/4/-,3/3/6/-' && V.shoreBench.made === 0 && V.shoreBench.doneAt > 0 && !A.step(), `parts/solids/drawn/hand ${ns.join(' ')}; kept ${kept}; told ${told}`);
  want('3 the diary', words.join('|') === '筏のそばの浜に、作業台の脚を立てた（1/3）|浜の作業台の、もう片側の脚を立てた（2/3）|浜の作業台ができた（3/3）', words.join(' / '));
}
{ // 4
  const { V, dot, H, R } = A, b = V.shoreBench, at = (x: number, z: number) => { put(A, x, z); dot.holding = 'wood'; return H.craftAt(dot).shore as boolean; };
  const near = at(b.x + 8, b.z), label = A.opts().find((o) => o.id === 'craft:bench')?.label, byHut = at(60, -140);
  dot.stats.built = 20; const hut = at(b.x + 8, b.z); dot.stats.built = 24; V.raft.parts = 6; const whole = at(b.x + 8, b.z); V.raft.parts = 0; b.n = 2; const part = at(b.x + 8, b.z); b.n = 3;
  Object.assign(V, { pier: 'build', bases: 4, posts: 4, deck: 0 }); V.raft.parts = 6; const plank = at(25, -100); Object.assign(V, { pier: 'none', bases: 0, posts: 0 }); V.raft.parts = 0;
  const [sx, sz] = H.stand(b); dot.mo.noWay = [{ x: sx, z: sz, t: sim, n: 3 }]; const aside = at(b.x + 8, b.z), t = R.talkDev.taskFor(dot, 'craft:bench'); dot.mo.noWay = [];
  want('4 which bench', near && plank && !byHut && !hut && !whole && !part && !aside && Math.hypot(t.x - 62.6, t.z + 144.4) < 1 && label === '筏のそばの浜の作業台で流木を部材に削る', `near the raft ${near}, for the pier ${plank}; by the hut ${byHut}, the hut's piece ${hut}, raft whole ${whole}, half made ${part}, set aside ${aside}`);
  dot.holding = ''; dot.task = null;
}
{ // 6 (the save, while one stands)
  const { R, V } = A; V.shoreBench.made = 4; const s1 = saved(R).village.shoreBench;
  const back = (v: any) => { const s = JSON.parse(store.get(KEY)!); if (v === undefined) delete s.village.shoreBench; else s.village.shoreBench = v; store.set(KEY, JSON.stringify(s)); const B = flat(); const got = saved(B).village; return { got: got.shoreBench, has: 'shoreBench' in got, drawn: B.shoreHost.drawn() }; };
  const whole = back(s1), one = back({ x: 22, z: -108.5, face: 1, n: 1, made: 0 }), none = back(undefined), spoilt = [{ x: null, z: 1, n: 2 }, { x: 1, z: 1, n: 'x' }, { x: 1, z: 1, n: 0 }].map(back), lacking = back({ x: 22, z: -108.5, n: 7 });
  want('6 the save: as it was, through save → load → save; none in one from before; what is no place left out', JSON.stringify(whole.got) === JSON.stringify(s1) && whole.drawn === 6 && one.got.n === 1 && one.drawn === 2 && !none.has && none.drawn === 0 && spoilt.every((q) => !q.has && q.drawn === 0) && lacking.got.n === 3 && lacking.got.made === 0,
    `whole ${JSON.stringify(whole.got)}; one part drawn ${one.drawn}; before ${none.has}`);
  const C = flat(); C.village.shoreBench = { x: 22, z: -108.5, face: 1, n: 2, made: 0 }; const [, n] = draws(() => C.shoreHost.draw()); want('6 drawn without a draw of chance', n === 0 && C.shoreHost.drawn() === 4, `${n} draws`);
  store.clear();
}
{ // 7
  const { R, V, T } = A; const B = { r: 0.38, y0: 0, y1: 1, step: 0.2 }, cost = (x: number, z: number) => { const c = R.walkCost(x, z); return isFinite(c) && R.solids.hit(x, z, B, T.h(x, z)) ? Infinity : c; };
  const h = R.places().hut, up = [V.raft.x + (h.x - V.raft.x) * 0.45, V.raft.z + (h.z - V.raft.z) * 0.45], st = A.H.stand(V.shoreBench);
  const ways = [[V.raft.x, V.raft.z], up, st].map((q) => !!findPath(60, -142, q[0], q[1], cost)); want('7 the ways to the raft, to where it is hauled up and to the bench are open', ways.every(Boolean), ways.join());
}
for (const [name, at] of [['5', RAFTS[1]], ['9', RAFTS[0]]] as [string, [number, number]][]) { // 5 and 9: the raft lost, by habit alone
  store.clear(); sim = Date.parse('2026-10-08T09:40:00+09:00'); const I = island(at); I.V.raft.parts = name === '5' ? 2 : 3;   // (some of it left: the check is to be done in good time)
  if (name === '9') I.T.water = () => 'pool';   // (no sea within reach of any place)
  await I.run(2);
  const spots = [[at[0] + 5, at[1]], [at[0] + 3, at[1] + 3], [at[0] - 4, at[1]]]; const lie = () => { I.R.setWeather(WX); I.dot.battery = 1; const it = I.R.items; if (it.list.filter((x: any) => x.kind === 'wood').length < 3) for (const [x, z] of spots) if (I.T.h(x, z) > 0.3) it.addAt('wood', x, z); };
  const seen = new Set<string>(); let off = 9, side = false, n0 = 0;
  const done = await I.run(5 * 3600, () => { if (n0++ % 60 === 0) { lie(); const a = I.R.talkDev.agentOf(I.dot); for (const it of I.R.items.list) if (it.kind === 'wood' && Math.hypot(it.x - at[0], it.z - at[1]) < 12 && !a.seen.has(`wood#${it.id}`)) a.seen.set(`wood#${it.id}`, { id: `wood#${it.id}`, kind: 'wood', label: '流木', x: it.x, z: it.z, dist: 5, at: sim }); }
    const t = I.dot.task; if (t?.data?.shore) { seen.add(trimStatus(I.R.status(I.dot))); if (t.arrived && t.t > 6) { const d = t.data.face - I.dot.head; off = Math.min(off, 9); off = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); const b = I.V.shoreBench ?? I.H.place(); side = (I.dot.pos.x - b.x) * -Math.sin(b.face) + (I.dot.pos.z - b.z) * -Math.cos(b.face) > 0.3; } }
    return I.V.raft.parts >= 6; });
  if (name === '5') {
    const lines = [...seen], en = lines.map((l) => statusEn(l));
    want('5 by habit: the raft lost, the bench made, the raft whole again, its pieces shaped there', done && I.V.shoreBench?.n === 3 && I.V.shoreBench.made >= 3 && I.V.shoreBench.doneAt > 0, `raft ${I.V.raft.parts}/6, bench ${I.V.shoreBench?.n}/3, shaped there ${I.V.shoreBench?.made}`);
    want('5 Dot on the sea\'s side, facing the bench', side && off < 0.1, `off by ${off.toFixed(3)} rad`);
    want('5 what it is doing, in words', ['筏のそばに、作業台を作っている', '浜の作業台で、筏の部材を削っている'].every((l) => seen.has(l)) && en.every(Boolean), lines.map((l, k) => `${l} = ${en[k]}`).join(' / '));
    const say = I.R.talkDev.dayCounts(I.dot); want('5 its day, told in the island\'s words', say.some((d: any) => d.what === 'bench'), JSON.stringify(say));
  } else want('9 no place for it: no bench, and the raft made again as before', done && !I.V.shoreBench && !I.step() && I.H.place() === null, `raft ${I.V.raft.parts}/6, bench ${JSON.stringify(I.V.shoreBench)}`);
}
{ // 8
  store.clear(); sim = Date.parse('2026-10-08T09:40:00+09:00'); const I = island(RAFTS[1]); await I.run(2); Object.assign(I.V.raft, { parts: 0, x: RAFTS[1][0], z: RAFTS[1][1] }); await build(I);
  const n1 = I.V.shoreBench?.n; I.dot.holding = 'wood'; put(I, ...(I.H.stand(I.V.shoreBench) as [number, number])); I.dot.task = I.R.talkDev.taskFor(I.dot, 'shorebench:build'); await I.run(15);
  I.R.setWeather({ ...WX, typhoon: true, wind: 25, rain: 20 }); await I.run(1800); const during = I.V.shoreBench.n, hand = I.dot.holding, offered = !!I.step(); I.R.setWeather(WX);
  Object.assign(I.V.raft, { parts: 0, hauled: false, quick: false });
  const after = await I.run(4 * 3600, () => I.dot.holding !== hand || I.V.shoreBench.n > during);
  want('8 a typhoon in the middle: nothing added, the log kept, on with it after', n1 === 1 && during === 1 && hand === 'wood' && !offered && after, `parts ${n1} → ${during} in the storm, in hand '${hand}', after it ${I.V.shoreBench.n}, in hand '${I.dot.holding}'`);
  I.V.shoreBench.n = 2; I.V.raft.parts = 6; I.dot.holding = 'wood'; I.dot.task = null; const gone = !I.step(); const freed = await I.run(3 * 3600, () => I.dot.holding === '');
  want('8 the raft whole before the bench: no longer offered, the hands freed all the same', gone && freed && I.V.shoreBench.n === 2, `offered ${!gone}, in hand '${I.dot.holding}'`);
}
console.log(bad ? `FAIL (${bad})` : 'PASS');
process.exit(bad ? 1 : 0);
