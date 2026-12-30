// Headless check (docs/proposals/shore-workplace.md; science on #221, 2026-12-25; the owner's word of the same day that it is
// used from the first raft on): Dot's bench by its raft. On the real island of Dot's world:
//  0 its feet: every leg's lower end wholly in the ground at science's cells (the smooth ground and the one drawn), and on the
//    steepest it may stand on, whichever way it faces (the smooth one: some 140 m off it is drawn in 3 m triangles); the top level on the legs, the log and the piece lying on the top, the hands of the usual look on them as at the hut's bench, and what
//    the acting of look 2 is told of its height the same
//  1 before it is wanted: no step offered (nor one shown not ready), no draw of chance, nothing drawn, no field in the save —
//    the hut not up, no island seen, the raft whole, pieces enough at hand, typhoon, rain, dark
//  2 the place: science's own cells for rafts at six places, none at a seventh; the same twice, no draw; dry, in reach
//  3 a log to the legs, one to the top, four metres of rope to the last; no rope: shown not ready and why;
//    broken off, nothing lost or counted; the diary, the solid, the drawing
//  4 the first piece is lashed as it is (nothing to be held to); each after it is held to the raft, fitted at the bench, lashed; in rain, or its top at home, lashed as ever; a
//    log nearer the beach bench shaped there, one nearer the hut's at the hut's, and what is for the hut or the pier always so
//    (and two in the afternoon, before the first crossing: past it none is begun — by habit neither, the raft goes on — and the
//    next morning one is; one whose legs stand by then is finished; after a crossing the hour does not matter)
//  5 by habit alone, the raft with no place yet: its place settled, rope twisted, the bench made, the raft whole; at work
//    Dot on the sea's side and turned to it; what it is doing, in both languages
//  6 the save: none / one part / whole / its top at home / spoilt values; save → load → save the same
//  7 the ways from home to the raft, to the raft hauled up and to the pier stay open with it standing
//  8 a typhoon looked for: the raft up first, then the top taken home, and back when there is work on the raft; one that comes
//    in the middle of the making: nothing added, the log kept; the raft whole before the bench is: the hands freed all the same
//  9 no place for it by the raft: none made, nothing said, the raft made as ever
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
const RAFTS: [number, number][] = [[75, -81]], CELLS: [[number, number], string][] = [[[59, -84], '73,-88'], [[75, -81], '73,-88'], [[71, -80], '73,-88'], [[22, -102], '17,-110'], [[-35.3, -144], '-28,-154'], [[59.2, -78.9], '73,-88'], [[123, -70], '125,-74'], [[91, -78], '91,-84'], [[49.28, -76.73], 'none']];
/** The island as it is found (or as the save has it), with the hut up, an island seen, rope in store and no raft yet, its place at `raft`. */
function island(raft?: [number, number]) {
  const O: any = buildOcean(loc), R = O.residents, V = R.village, dot = R.list.find((r: any) => r.id === 'dot'), cam = new THREE.Vector3();
  R.setWeather(WX); R.setBrain(null);
  if (raft) { dot.stats.built = 24; V.map.seen['south-near'] = { word: 'x', at: 0 }; Object.assign(V.raft, { parts: 0, x: raft[0], z: raft[1] }); V.spare = 0; V.house.rope = 10; }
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
/** Dot put by the place with something in its hands, a step of its own given, its time let run. */
const at = (I: any) => { const b = I.V.beachBench; return b ? { x: b.at[0], z: b.at[1], face: b.face } : I.H.place(); };
const give = (I: any, held: string, id: string) => { const [x, z] = I.H.stand(at(I)); put(I, x, z); I.dot.holding = held; I.dot.task = I.R.talkDev.taskFor(I.dot, id); };
async function build(I: any) { const n = I.V.beachBench?.n ?? 0; give(I, 'wood', 'shorebench:build'); await I.run(120, () => (I.V.beachBench?.n ?? 0) > n); }

const A = island(RAFTS[0]);
await A.run(2); Object.assign(A.V.raft, { parts: 0, x: RAFTS[0][0], z: RAFTS[0][1] });
{ // 1
  const { V, dot, R, H } = A, noon = sim, none = (what: string, set: () => void, back: () => void) => { set(); R.update(0.001, sim, new THREE.Vector3()); dot.holding = 'wood'; const o = A.step(), [, n] = draws(() => H.wanted()); dot.holding = ''; const o2 = A.step(); back(); return !o && !o2 && n === 0 ? '' : what; };
  const seen = V.map.seen, wrong = [
    none('hut not up', () => { dot.stats.built = 23; }, () => { dot.stats.built = 24; }), none('no island seen', () => { V.map.seen = {}; }, () => { V.map.seen = seen; }),
    none('raft whole', () => { V.raft.parts = 6; }, () => { V.raft.parts = 0; }),
    none('typhoon', () => R.setWeather({ ...WX, typhoon: true }), () => R.setWeather(WX)), none('rain', () => R.setWeather({ ...WX, rain: 2 }), () => R.setWeather(WX)),
    none('too late in the day to cross yet', () => { sim = Date.parse('2026-10-07T14:00:01+09:00'); }, () => { sim = noon; }),
    none('dark', () => { sim += 13 * 3.6e6; }, () => { sim = noon + 24 * 3.6e6; }),
  ].filter(Boolean);
  { const at = (t: string, reached: any) => { sim = Date.parse(`2026-10-07T${t}+09:00`); V.map.reached = reached; R.update(0.001, sim, new THREE.Vector3()); dot.holding = 'wood'; const w = H.wanted(); dot.holding = ''; return w; }, was = V.map.reached, r = [at('13:59:58', {}), at('14:00:01', {}), at('14:00:01', { sopunu: 1 })]; V.spare = 2; V.raft.parts = 4; const put = at('13:00:00', {}); V.spare = 0; V.raft.parts = 0; V.map.reached = was; sim = noon + 24 * 3.6e6;
    want('1 pieces put by enough for the raft: wanted all the same, to fit them', put, `${put}`);
    want('1 begun by two in the afternoon, until the first crossing is made', r.join() === 'true,false,true', r.join()); }
  R.update(0.001, sim, new THREE.Vector3()); Object.assign(V.raft, { parts: 0, hauled: false }); const s = saved(R);
  want('1 before it is wanted: not offered, no draw, nothing drawn, no field in the save', !wrong.length && !H.group() && !('beachBench' in s.village), wrong.join(', ') || `seven states, from ${new Date(noon + 9 * 3.6e6).toISOString().slice(0, 16)}`);
}
{ // 2
  const top = tideTop(loc), said: string[] = []; let ok = true;
  for (const [raft, cell] of CELLS) {
    Object.assign(A.V.raft, { x: raft[0], z: raft[1] }); const [p, n] = draws(() => A.H.place()); A.V.raft.x += 50; A.H.place(); A.V.raft.x = raft[0]; const again = A.H.place();   // (forgotten, and looked for again)
    const got = p ? `${p.x},${p.z}` : 'none'; let fine = got === cell && n === 0 && (again ? `${again.x},${again.z}` : 'none') === cell;
    if (p) { const st = A.H.stand(p) as [number, number], T = A.T, back = Math.min(...[4, 8, 12, 16, 20, 28, 35].filter((m) => T.h(st[0] - Math.sin(p.face) * m, st[1] - Math.cos(p.face) * m) < 0), 99);
      fine &&= T.h(p.x, p.z) >= 1.6 && T.h(st[0], st[1]) > top + 0.25 && Math.hypot(p.x - raft[0], p.z - raft[1]) <= 20 && back <= 35 && !!findPath(61, -145, st[0], st[1], A.R.walkCost); said.push(`raft ${raft} → ${got}, ground ${T.h(p.x, p.z).toFixed(2)} m, sea ${back} m behind Dot`); } else said.push(`raft ${raft} → none`);
    ok &&= fine; if (!fine) said.push('(!)');
  }
  want('2 the place: science\'s cells, the same twice, no draw, dry, in reach', ok, said.join('; ')); Object.assign(A.V.raft, { x: RAFTS[0][0], z: RAFTS[0][1] });
}
{ // 3
  const { V, dot, H, R } = A; dot.holding = ''; dot.task = null; const o = A.step(); dot.holding = 'wood'; const ready = A.step();
  const told = o?.ready === false && o.needs === '木を持っていること' && ready && ready.ready !== false && ready.label === '筏のそばの浜に、部材を筏に合わせて削る作業台を作る（1/2。木2本と縄4m）';
  const p = at(A); give(A, 'wood', 'shorebench:build'); await A.run(20); const kept = dot.task?.kind === 'shorebench' && dot.task.arrived && !V.beachBench && dot.holding === 'wood' && !H.group(); dot.task = null;
  const ns: string[] = []; let noRope = false;
  for (let k = 1; k <= 2; k++) {
    if (k === 2) { V.house.rope = 3; dot.holding = 'wood'; const q = A.step(); noRope = q?.ready === false && q.needs === '縄4m（いま3m）' && R.talkDev.taskFor(dot, 'shorebench:build') === null; V.house.rope = 10; }
    await build(A); const solid: any[] = []; R.solids.each(p.x, p.z, 1, (s: any) => { if (s.kind === 'bench') solid.push(s); }); ns.push(`${V.beachBench?.n}/${solid.length}/${H.drawn()}/${dot.holding || '-'}`);
  }
  const words = dot.diary.map((e: any) => e.text).filter((t: string) => /作業台/.test(t) && !/：/.test(t)).slice(-2);
  want('3 a log to each part, rope to the last; broken off, nothing lost or counted; without them, not ready and why', !!told && kept && noRope && ns.join() === '1/2/4/-,2/3/6/-' && V.house.rope === 6 && V.beachBench.plank === 'beach' && V.beachBench.doneAt > 0 && !A.step(), `parts/solids/drawn/hand ${ns.join(' ')}; rope ${V.house.rope}; kept ${kept}; told ${told}; no rope ${noRope}`);
  want('3 the diary', words.join('|') === '筏のそばの浜に、作業台の脚を立てた（1/2）|浜の作業台の天板を、縄4mで縛った。作業台ができた（2/2）', words.join(' / '));
}
{ // 4
  const { V, dot, H, R } = A, b = V.beachBench, p = at(A), walk = async (from: [number, number]) => { put(A, ...from); dot.holding = 'piece'; const n0 = V.raft.parts, kinds: string[] = []; dot.task = R.talkDev.taskFor(dot, 'lash:raft'); await A.run(1200, () => { const k = dot.task?.kind; if (k && k !== kinds[kinds.length - 1] && V.raft.parts === n0) kinds.push(k); return V.raft.parts > n0; }); return kinds.join('>'); };
  const first = await walk([p.x + 3, p.z - 3]), f0 = b.fitted, label = (dot.holding = 'piece', A.opts().find((o) => o.id === 'lash:raft')?.label), dry = await walk([p.x + 3, p.z - 3]), f1 = b.fitted;
  R.setWeather({ ...WX, rain: 2 }); const rain = await walk([p.x + 3, p.z - 3]); R.setWeather(WX); b.plank = 'house'; const away = await walk([p.x + 3, p.z - 3]); b.plank = 'beach';
  want('4 the first piece lashed as it is', first === 'lash' && f0 === 0 && V.raft.parts === 4, `${first}, fitted ${f0}`);
  want('4 held to the raft, fitted at the bench, lashed; in rain or with its top at home, lashed as ever', dry === 'offer>fit>lash' && f1 === 1 && rain === 'lash' && away === 'lash' && b.fitted === 1 && !b.fit && label === '部材を筏に当て、浜の作業台で削って合わせ、組む（2/6）', `dry ${dry}; rain ${rain}; top away ${away}; fitted ${b.fitted}`);
  // (rain in the middle of it: work there stops, the piece kept)
  { put(A, ...(H.stand(p) as [number, number])); dot.holding = 'piece'; dot.task = R.talkDev.taskFor(dot, 'lash:raft'); const got = await A.run(300, () => dot.task?.kind === 'fit' && dot.task.arrived && dot.task.t > 5); R.setWeather({ ...WX, rain: 2 }); await A.run(1); const stopped = dot.task?.kind !== 'fit' && dot.holding === 'piece' && b.fitted === 1; R.setWeather(WX); want('4 rain in the middle: it stops, the piece kept and not counted', got && stopped, `in hand '${dot.holding}', fitted ${b.fitted}`); }
  const near = (x: number, z: number) => { put(A, x, z); dot.holding = 'wood'; return H.craftAt(dot).shore as boolean; }, by = [p.x + 6, p.z] as [number, number];
  V.raft.parts = 2; const beach = near(...by), byHut = near(60, -140); dot.stats.built = 20; const hut = near(...by); dot.stats.built = 24; V.raft.parts = 6; const whole = near(...by); V.raft.parts = 2; b.n = 1; const part = near(...by); b.n = 2;
  Object.assign(V, { pier: 'build', bases: 4, posts: 4, deck: 0 }); const plank = near(...by); Object.assign(V, { pier: 'none', bases: 0, posts: 0 });
  const [sx, sz] = H.stand(p); dot.mo.noWay = [{ x: sx, z: sz, t: sim, n: 3 }]; const aside = near(...by); dot.holding = 'piece'; const t = R.talkDev.taskFor(dot, 'lash:raft'); dot.mo.noWay = [];
  want('4 which bench shapes a log', beach && !byHut && !hut && !whole && !part && !plank && !aside && t?.kind === 'lash', `near the beach bench ${beach}; by the hut ${byHut}, for the hut ${hut}, raft whole ${whole}, half made ${part}, for the pier ${plank}, no way there ${aside} (${t?.kind})`);
  dot.holding = ''; dot.task = null;
}
{ // 0 (its feet, and what lies on it)
  const { V, H, T, dot, R } = A, keep = V.beachBench, raft = { ...V.raft }, v = new THREE.Vector3();
  const slope = (x: number, z: number) => Math.hypot(T.h(x + 1, z) - T.h(x - 1, z), T.h(x, z + 1) - T.h(x, z - 1)) / 2;
  // (a leg's lower end, all round: how far its highest point is under the ground; drawn: under the drawn ground too)
  const look = (x: number, z: number, face: number, drawn = false) => {
    V.beachBench = { n: 2, at: [x, z], face, plank: 'beach', made: 0, fitted: 0 }; H.draw(); const g = H.group(); g.updateMatrixWorld(true); const deep: number[] = [], leg: number[] = [], top: number[] = [];
    for (const m of g.children) { if (!m.userData.part) continue; const p = m.geometry.attributes.position, q: THREE.Vector3[] = []; for (let i = 0; i < p.count; i++) q.push(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).clone());
      if (m.userData.part === 2) { top.push(...q.map((a) => a.y)); continue; } const lo = Math.min(...q.map((a) => a.y)); leg.push(Math.max(...q.map((a) => a.y))); deep.push(Math.min(...q.filter((a) => a.y < lo + 0.04).map((a) => Math.min(T.h(a.x, a.z), drawn ? T.drawn(a.x, a.z) : 9) - a.y))); }
    return { deep: Math.min(...deep), legs: deep.length, top: Math.max(...top), under: Math.min(...top), leg };
  };
  const said: string[] = []; let least = 9;
  for (const [r0, cell] of CELLS) if (cell !== 'none') { delete V.beachBench; Object.assign(V.raft, { x: r0[0], z: r0[1] }); const p = H.place(), q = look(p.x, p.z, p.face, true); if (q.legs !== 4) least = -9; least = Math.min(least, q.deep); }
  said.push(`at science's cells the shallowest foot ${(least * 100).toFixed(1)} cm down`);
  const steep: [number, number, number][] = []; for (let x = -170; x <= 190; x++) for (let z = -230; z <= -40; z++) { const s = slope(x, z); if (s > 0.09 && s <= 0.12 && H.good(x, z)) steep.push([x, z, s]); }
  let worst = 9, where = ''; for (const [x, z, s] of steep) for (let k = 0; k < 16; k++) { const q = look(x, z, k * Math.PI / 8); if (q.deep < worst) { worst = q.deep; where = `(${x}, ${z}), slope ${s.toFixed(3)}`; } }
  want('0 every foot in the sand, on the steepest ground it may stand on too', least > 0.03 && steep.length > 0 && worst > 0, `${said[0]}; on ${steep.length} steep squares, sixteen ways each, ${(worst * 100).toFixed(1)} cm at ${where}`);
  // (at work there: the log and the piece on its top, neither in it nor over it; back at the hut's bench, that one's height)
  const q = look(73, -88, 1), st = H.stand({ x: 73, z: -88, face: 1 }) as [number, number], g0 = T.h(73, -88), low = (m: THREE.Mesh) => { m.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(m, true); return b.min.y - q.top; };
  put(A, ...st); dot.holding = 'piece'; dot.task = { kind: 'fit', x: st[0], z: st[1], act: 'work', dur: 60, t: 20, arrived: true, data: { shore: 1, face: 1 } }; R.update(0.02, sim, new THREE.Vector3(...[st[0], 5, st[1]] as [number, number, number])); const [log, piece] = H.work() as THREE.Mesh[], fitOn = low(piece), told = H.top().y - q.top;
  dot.holding = 'wood'; dot.task = { kind: 'craft', x: st[0], z: st[1], act: 'work', dur: 60, t: 3, arrived: true, data: { shore: 1, face: 1 } }; R.update(0.02, sim, new THREE.Vector3(st[0], 5, st[1])); const logOn = low(log); dot.task = null; dot.holding = ''; R.update(0.02, sim, new THREE.Vector3(st[0], 5, st[1])); const home = H.top();
  want('0 the top on the legs, the log and the piece on the top', q.leg.every((y) => y >= q.under - 0.01 && y < q.top) && Math.abs(fitOn) < 0.03 && Math.abs(logOn) < 0.03, `top ${(q.top - g0).toFixed(3)} m up, legs to ${q.leg.map((y) => (y - g0).toFixed(3))}; the piece ${(fitOn * 100).toFixed(1)} cm, the log ${(logOn * 100).toFixed(1)} cm from it`);
  want('0 the height look 2\'s hands work at: the beach bench\'s top there, the hut\'s bench else', Math.abs(told) < 0.005 && Math.hypot(home.x - 73, home.z + 88) > 30, `${(told * 1000).toFixed(1)} mm from the top as drawn; else at (${home.x.toFixed(0)}, ${home.z.toFixed(0)})`);
  // (and that the island gives Dot the bent stance there, and nowhere else: what its body is told in R.update)
  { const M = dot.model, was = M.update, told2: string[] = []; let low2: unknown = 'not told'; M.update = function (this: unknown, ...a: any[]) { low2 = a[2]?.low; return (was as any).apply(this, a); } as any;
    for (const [kind, shore, arrived] of [['craft', 1, true], ['fit', 1, true], ['craft', 0, true], ['craft', 1, false], ['shorebench', 1, true]] as const) { low2 = 'not told'; dot.holding = kind === 'fit' ? 'piece' : 'wood'; dot.task = { kind, x: st[0] + (arrived ? 0 : 8), z: st[1], act: 'work', dur: 60, t: 3, arrived, data: shore ? { shore: 1, face: 1 } : {} } as any; R.update(0.02, sim, new THREE.Vector3(st[0], 5, st[1])); told2.push(String(!!low2 && low2 !== 'not told')); if (low2 === 'not told') told2.push('(not told)'); }
    M.update = was; dot.task = null; dot.holding = ''; R.update(0.02, sim, new THREE.Vector3(st[0], 5, st[1]));
    want('0 bent over the beach bench on the island itself, only at work there', told2.join(' ') === 'true true false false false', `craft, fit, craft at the hut, on the way, building it: ${told2.join(' ')}`); }
  // (the hands of the usual look: how the tips of both lie to the log's upper side over a whole spell of work, at the hut's bench and here)
  let feet = 0;   // (how far any corner of either foot is from level ground, the most over the spell)
  const reach = (low: boolean, top: number, far: number) => {
    const M = dot.model, root = M.root as THREE.Object3D, was = [root.position.clone(), root.rotation.clone(), root.scale.clone()] as const, out: { y: number[]; z: number[] }[] = []; feet = 0; let hands: THREE.Object3D[] = [];
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.traverse((o) => { if (o.name === 'thing:hammer') hands = [o.parent!]; });   // (the right hand; the left is the same limb across)
    const left = hands[0]; const all: THREE.Object3D[] = []; root.traverse((o) => { if (o !== left && o.children.length === 3 && o.children.every((c) => (c as THREE.Mesh).isMesh && Math.abs(c.position.y + 0.03) < 1e-6)) all.push(o); }); hands.push(...all); const soles: THREE.Object3D[] = []; root.traverse((o) => { if ((o as THREE.Mesh).isMesh && Math.abs(o.position.y + 0.02) < 1e-6 && Math.abs(o.position.z - 0.03) < 1e-6) soles.push(o); }); if (soles.length !== 2) feet = 9;
    for (const h of hands) { const q = { y: [] as number[], z: [] as number[] }; for (let t = 0; t < 24; t += 0.1) { M.update(t, 0.1, { act: 'work', walk: 0, night: 0, wet: false, k: 0, key: 3, elapsed: t, task: 'craft', low }); root.updateMatrixWorld(true); if (t < 2) continue; v.set(0, -0.045, 0).applyMatrix4(h.matrixWorld); q.y.push(v.y - top); q.z.push(v.z - far); for (const f of soles) { const b = new THREE.Box3().setFromObject(f, true); feet = Math.max(feet, Math.abs(b.min.y), b.max.y - 0.05); } } out.push(q); }
    root.position.copy(was[0]); root.rotation.copy(was[1]); root.scale.copy(was[2]); return out;
  };
  const span = (a: number[]) => [Math.min(...a), Math.max(...a)], hut = reach(false, 0.575, 0.45), beach = reach(true, 0.449 + g0 - T.h(...st), 0.6), cm = (a: number[]) => a.map((q) => (q * 100).toFixed(0)).join('..');
  want('0 the usual look: both hands on the log here, the feet flat on the ground', beach.length === 2 && feet < 0.03 && beach.every((q) => { const [y0, y1] = span(q.y), [z0, z1] = span(q.z); return y0 > -0.08 && y1 < 0.04 && z0 > -0.1 && z1 < 0.1; }), `finger tips over the log's upper side, and from its middle (cm), right / left: ${beach.map((q) => `${cm(span(q.y))}, ${cm(span(q.z))}`).join(' / ')} (at the hut's bench ${hut.map((q) => `${cm(span(q.y))}, ${cm(span(q.z))}`).join(' / ')}); soles within ${(feet * 100).toFixed(1)} cm of the ground`);
  V.beachBench = keep; Object.assign(V.raft, raft); H.place(); H.draw();
}
{ // 6 (the save, while one stands)
  const { R, V } = A; V.beachBench.made = 4; const s1 = saved(R).village.beachBench;
  const back = (v: any) => { const s = JSON.parse(store.get(KEY)!); if (v === undefined) delete s.village.beachBench; else s.village.beachBench = v; store.set(KEY, JSON.stringify(s)); const B = flat(); const got = saved(B).village; return { got: got.beachBench, has: 'beachBench' in got, drawn: B.shoreHost.drawn(), twice: JSON.stringify(got.beachBench) === JSON.stringify(v) }; };
  const whole = back(s1), one = back({ n: 1, at: [17, -110], face: 1, plank: 'none', made: 0, fitted: 0 }), home = back({ ...s1, plank: 'house' }), none = back(undefined), spoilt = [{ n: 0, at: null, plank: 'none' }, { n: 1, at: [null, 1] }, { n: 'x', at: [1, 1] }].map(back), lacking = back({ n: 7, at: [17, -110] });
  want('6 the save: as it was, through save → load → save; none in one from before; what is no place left out', whole.twice && whole.drawn === 6 && one.twice && one.drawn === 4 && home.twice && home.drawn === 4 && !none.has && none.drawn === 0 && spoilt.every((q) => !q.has && q.drawn === 0) && lacking.got.n === 2 && lacking.got.made === 0 && lacking.got.plank === 'beach',
    `whole ${JSON.stringify(whole.got)}; one part drawn ${one.drawn}; its top at home, drawn ${home.drawn}; before ${none.has}`);
  const C = flat(); C.village.beachBench = { n: 2, at: [17, -110], face: 1, plank: 'house', made: 0, fitted: 0 }; const [, n] = draws(() => C.shoreHost.draw()); want('6 drawn without a draw of chance', n === 0 && C.shoreHost.drawn() === 4, `${n} draws`);
  // (its top in hand: the hands saved empty, for a program from before the bench; taken up again here — or, if they are full by then, at home)
  { const s = JSON.parse(JSON.stringify((() => { V.beachBench.plank = 'beach'; A.dot.holding = 'benchtop'; const q = saved(R); A.dot.holding = ''; return q; })())), d = s.list.find((r: any) => r.id === 'dot');
    const from = (hand: string, bench: any) => { const t = JSON.parse(JSON.stringify(s)); t.list.find((r: any) => r.id === 'dot').holding = hand; t.village.beachBench = bench; store.set(KEY, JSON.stringify(t)); const B = flat(), dot = B.list.find((r: any) => r.id === 'dot'); return [dot.holding || '-', B.village.beachBench?.plank ?? '-', 'held' in (B.village.beachBench ?? {}), JSON.stringify(saved(B).village.beachBench) === JSON.stringify(bench)].join('/'); }, b = s.village.beachBench;
    const { held: _, ...older } = b, got = [from('', b), from('piece', b), from('benchtop', older), from('benchtop', { at: [null, 1] }), from('benchtop', { ...older, n: 1 })];
    want('6 its top in hand: saved as the bench\'s own, the hands empty; taken up again; no bench, no top', d.holding === '' && b.held === 1 && !('held' in V.beachBench) && got.join(' ') === 'benchtop/beach/false/true piece/house/false/false benchtop/beach/false/false -/-/false/false -/none/false/false', got.join(' ')); }
  store.clear();
}
{ // 7
  const { R, T, H } = A; const B = { r: 0.38, y0: 0, y1: 1, step: 0.2 }, cost = (x: number, z: number) => { const c = R.walkCost(x, z); return isFinite(c) && R.solids.hit(x, z, B, T.h(x, z)) ? Infinity : c; }, h = R.places().hut, keep = { ...A.V.beachBench }; let ok = true; const said: string[] = [];
  for (const [raft, cell] of CELLS) if (cell !== 'none') { delete A.V.beachBench; Object.assign(A.V.raft, { x: raft[0], z: raft[1] }); const p = H.place(); A.V.beachBench = { ...keep, at: [p.x, p.z], face: p.face };
    const up = [raft[0] + (h.x - raft[0]) * 0.45, raft[1] + (h.z - raft[1]) * 0.45], ways = [raft, up, H.stand(p), R.pierHost.landing()].map((q: any) => !!findPath(60, -142, q[0], q[1], cost)); ok &&= ways.every(Boolean); said.push(`${cell}: ${ways.filter(Boolean).length}/4`); }
  want('7 the ways to the raft, to where it is hauled up, to the bench and to the pier are open', ok, said.join(', '));
}
{ // 5 (where the raft is laid: one search by the island's chance, as its first piece makes; the rest by a stream of its own)
  const { V, H } = A, keep = { ...V.raft }, bench = V.beachBench, was = Math.random; let ok = true, most = 0, slow = 0; const said: string[] = [], spare = V.spare; delete V.beachBench; A.dot.holding = ''; V.raft.parts = 0;
  for (let k = 0; k < 10; k++) { sim += 700e3; A.R.setWeather(WX); A.R.update(0.001, sim, new THREE.Vector3()); const go = (f: () => void) => { V.raft.x = V.raft.z = NaN; const own = mulberry32(500 + k); let n = 0; Math.random = () => { n++; return own(); }; f(); Math.random = was; return n; };
    const one = go(() => H.raftAt()), t = performance.now(), n = go(() => H.settle()); slow = Math.max(slow, performance.now() - t); const at1 = [V.raft.x, V.raft.z].join(); go(() => H.settle()); ok &&= n === one && Number.isFinite(V.raft.x) && at1 === [V.raft.x, V.raft.z].join(); most = Math.max(most, n); said.push(H.place() ? 'y' : '-'); }
  Object.assign(V, { raft: keep, beachBench: bench, spare }); want('5 the raft\'s place: no draw of the island\'s chance beyond the one search of its first piece, and the same again', ok, `ten times, ${most} draws at most, room for the bench ${said.join('')}, ${slow.toFixed(0)} ms at most`);
}
for (const [name, raft] of [['5', null], ['9', [49.28, -76.73]]] as [string, [number, number] | null][]) { // 5 and 9: by habit alone, the first raft
  store.clear(); sim = Date.parse('2026-10-08T09:40:00+09:00'); const I = island(raft ?? RAFTS[0]), V = I.V; V.house.rope = 0; if (!raft) { V.raft.x = NaN; V.raft.z = NaN; }
  I.dot.stats.built = 23; await I.run(5); const early = Number.isFinite(V.raft.x) && !raft; I.dot.stats.built = 24;
  const orig = Math.random; if (!raft) { let k = 0; const one = mulberry32(3); Math.random = () => { k++; return one(); }; }   // (a stream of its own: the place its raft gets is the same each time this check is run)
  const seen = new Set<string>(); let off = 9, side = false, n0 = 0, lashed = 0, last = 0, most = 9;
  const done = await I.run(6 * 3600, () => { const [x0, z0] = [V.raft.x, V.raft.z];
    if (n0++ % 60 === 0 && Number.isFinite(x0)) { I.R.setWeather(WX); I.dot.battery = 1; const it = I.R.items, a = I.R.talkDev.agentOf(I.dot); if (it.list.filter((x: any) => x.kind === 'wood').length < 3) for (const [dx, dz] of [[5, 0], [3, -4], [-4, -2]]) if (I.T.h(x0 + dx, z0 + dz) > 0.3) it.addAt('wood', x0 + dx, z0 + dz);
      for (const w of it.list) if (w.kind === 'wood' && Math.hypot(w.x - x0, w.z - z0) < 12 && !a.seen.has(`wood#${w.id}`)) a.seen.set(`wood#${w.id}`, { id: `wood#${w.id}`, kind: 'wood', label: '流木', x: w.x, z: w.z, dist: 5, at: sim }); }
    if (V.raft.parts > last) { last = V.raft.parts; if (V.beachBench?.n === 2) lashed++; } most = Math.min(most, V.house.rope);
    const t = I.dot.task; if (t && ['shorebench', 'offer', 'fit'].includes(t.kind) || t?.data?.shore) seen.add(trimStatus(I.R.status(I.dot))); if (t?.data?.shore && t.arrived && t.t > 6) { const d = t.data.face - I.dot.head; off = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); const b = at(I); side = (I.dot.pos.x - b.x) * -Math.sin(b.face) + (I.dot.pos.z - b.z) * -Math.cos(b.face) > 0.3; }
    return V.raft.parts >= 6; });
  Math.random = orig;
  if (name === '5') {
    const lines = [...seen], en = lines.map((l) => statusEn(l)), b = V.beachBench;
    want('5 the raft\'s place settled once it is wanted, not before', !early && Number.isFinite(V.raft.x), `(${V.raft.x.toFixed(1)}, ${V.raft.z.toFixed(1)})`);
    want('5 by habit: rope, the bench, then the raft, every piece after the first fitted', done && b?.n === 2 && b.fitted === 5 && lashed === 6 && most >= 0 && V.house.rope === 6, `raft ${V.raft.parts}/6, bench ${b?.n}/2 at ${b?.at}, fitted ${b?.fitted}, shaped there ${b?.made}, rope ${V.house.rope} m`);
    want('5 Dot on the sea\'s side, facing the bench', side && off < 0.1, `off by ${off.toFixed(3)} rad`);
    want('5 what it is doing, in words', ['筏のそばに、作業台を作っている', '部材を筏に当てて、削る所を見ている', '浜の作業台で、部材を筏に合わせている'].every((l) => seen.has(l)) && en.every(Boolean), lines.map((l, k) => `${l} = ${en[k]}`).join(' / '));
    const say = I.R.talkDev.dayCounts(I.dot); want('5 its day, told in the island\'s words', say.some((d: any) => d.what === 'bench'), JSON.stringify(say));
  } else want('9 no place for it: no bench, and the raft made as ever', done && !V.beachBench && !I.step() && I.H.place() === null, `raft ${V.raft.parts}/6, bench ${JSON.stringify(V.beachBench)}`);
}
{ // 1 (two in the afternoon, before the first crossing: lived through, by habit)
  const day = async (from: string, legs: number, reached: any, hours: number, until: (I: any) => boolean) => {
    store.clear(); sim = Date.parse(`2026-10-08T${from}+09:00`); const I = island(RAFTS[0]), { V, dot } = I; await I.run(2); Object.assign(V.raft, { parts: 0, x: RAFTS[0][0], z: RAFTS[0][1] }); V.map.reached = reached; V.spare = 2;
    if (legs) { const p = I.H.place(); V.beachBench = { n: legs, at: [p.x, p.z], face: p.face, plank: 'none', made: 0, fitted: 0 }; I.H.draw(); } dot.holding = 'wood'; dot.task = null; dot.battery = 1; put(I, RAFTS[0][0] + 4, RAFTS[0][1] - 4);
    const offered = !!I.step(), given = !!I.R.talkDev.taskFor(dot, 'shorebench:build'); dot.task = null; dot.path = undefined; I.R.setWeather(WX); let begun = '';
    const got = await I.run(hours * 3600, () => { dot.battery = 1; if (!begun && (V.beachBench?.n ?? 0) > legs) begun = new Date(sim + 9 * 3.6e6).toISOString().slice(8, 16); return until(I); }); return { offered, given, got, n: V.beachBench?.n ?? 0, begun, parts: V.raft.parts, I };
  };
  const late = await day('14:00:30', 0, {}, 2.5, (I) => I.V.raft.parts >= 2 || !!I.V.beachBench);
  want('1 past two, no crossing made: none offered nor begun, and the raft goes on without it', !late.offered && !late.given && late.n === 0 && late.got && late.parts >= 2, `offered ${late.offered}, bench ${late.n}/2, raft ${late.parts}/6`);
  { const { I } = late; I.dot.holding = ''; I.dot.task = null; sim = Date.parse('2026-10-09T09:30:00+09:00'); I.R.setWeather(WX); I.R.update(0.001, sim, new THREE.Vector3()); const again = I.H.wanted(); want('1 the raft still short the next morning: offered then', again && !!I.step(), `${again}`); }
  const half = await day('14:30:00', 1, {}, 2.5, (I) => I.V.beachBench.n >= 2);
  want('1 its legs standing by two: finished after it', half.offered && half.given && half.got && half.n === 2, `offered ${half.offered}, bench ${half.n}/2 at ${half.begun}`);
  const over = await day('14:30:00', 0, { sopunu: 1 }, 2.5, (I) => !!I.V.beachBench);
  want('1 a crossing made: begun after two all the same', over.offered && over.got && over.n >= 1, `offered ${over.offered}, begun ${over.begun}`);
}
{ // 8
  store.clear(); sim = Date.parse('2026-10-08T09:40:00+09:00'); const I = island(RAFTS[0]), { V, dot, R } = I; await I.run(2); Object.assign(V.raft, { parts: 0, x: RAFTS[0][0], z: RAFTS[0][1] }); await build(I);
  const n1 = V.beachBench?.n; give(I, 'wood', 'shorebench:build'); await I.run(15);
  R.setWeather({ ...WX, typhoon: true, wind: 25, rain: 20 }); await I.run(1800); const during = V.beachBench.n, hand = dot.holding, offered = !!I.step(); R.setWeather(WX); Object.assign(V.raft, { parts: 0, hauled: false, quick: false });
  const after = await I.run(4 * 3600, () => dot.holding !== hand || V.beachBench.n > during);
  want('8 a typhoon in the middle: nothing added, the log kept, on with it after', n1 === 1 && during === 1 && hand === 'wood' && !offered && after, `parts ${n1} → ${during} in the storm, in hand '${hand}', after it ${V.beachBench.n}, in hand '${dot.holding}'`);
  V.beachBench.n = 1; V.raft.parts = 6; dot.holding = 'wood'; dot.task = null; const gone = !I.step(), freed = await I.run(3 * 3600, () => dot.holding === '');
  want('8 the raft whole before the bench: no longer offered, the hands freed all the same', gone && freed && V.beachBench.n === 1, `offered ${!gone}, in hand '${dot.holding}'`);
  // (looked for, and heard of: the raft up, then the top home; none came; then a piece short, and the top back)
  sim = Date.parse('2026-10-09T10:00:00+09:00'); Object.assign(V.beachBench, { n: 2, plank: 'beach' }); I.H.draw(); dot.holding = ''; dot.task = null; dot.battery = 1; put(I, 66, -120); V.stormPrep = sim; V.prepKnown = ['dot']; const order: string[] = [];
  const homeward = await I.run(2 * 3600, () => { const k = dot.task?.kind; if (k && k !== order[order.length - 1]) order.push(k); return V.beachBench.plank === 'house'; }), legs = I.H.drawn(), top = V.raft.hauled;
  V.stormPrep = 0; V.prepKnown = []; Object.assign(V.raft, { hauled: false, parts: 5 }); V.spare = 1; dot.task = null; const o = I.opts().find((x) => x.id === 'shorebench:top')?.label, returned = await I.run(2 * 3600, () => V.beachBench.plank === 'beach' && dot.holding === '');
  want('8 a typhoon looked for: the raft up, then the top taken home; back when the raft wants work', homeward && top && order.indexOf('haul') >= 0 && order.indexOf('haul') < order.indexOf('topget') && legs === 4 && o === '家に運んでおいた天板を、浜の作業台に戻す' && returned && I.H.drawn() === 6, `${order.join('>')}; drawn ${legs} → ${I.H.drawn()}; back ${returned}`);
}
{ // 8 (rain or dusk on the way back with the top: no work there, home with it, and nothing said of a typhoon)
  store.clear(); sim = Date.parse('2026-10-08T09:40:00+09:00'); const I = island(RAFTS[0]), { V, dot, R, H } = I; await I.run(2); Object.assign(V.raft, { parts: 5, x: RAFTS[0][0], z: RAFTS[0][1] }); const pl = H.place(), said: string[] = [];
  V.beachBench = { n: 2, at: [pl.x, pl.z], face: pl.face, plank: 'house', made: 0, fitted: 0 }; H.draw(); const kinds: string[] = [];
  for (const when of ['on the way', 'at the bench']) {
    R.setWeather(WX); dot.holding = ''; dot.battery = 1; V.beachBench.plank = 'house'; put(I, 62, -138); dot.task = R.talkDev.taskFor(dot, 'shorebench:top'); const d0 = dot.diary.length;
    const got = await I.run(1500, () => { dot.battery = 1; return dot.task?.kind === 'topput' && (when === 'on the way' || (dot.task.arrived && dot.task.t > 5)); }); R.setWeather({ ...WX, rain: 5 }); await I.run(2); const off = !(dot.task?.kind === 'topput' && dot.task.data.to === 'beach'), words = new Set<string>();
    const home = await I.run(3000, () => { dot.battery = 1; if (dot.task?.kind === 'topput') words.add(trimStatus(R.status(dot))); return dot.holding === ''; }), told = dot.diary.slice(d0).map((e: any) => e.text).join('|') + [...words].join('|');
    kinds.push([got, off, home, V.beachBench.plank, !/台風/.test(told), [...words].every((w) => !!statusEn(w))].join()); said.push([...words].join('、')); }
  R.setWeather(WX); want('8 rain on the way back with the top: no work there, home with it, not a word of a typhoon', kinds.every((k) => k === 'true,true,true,house,true,true'), `${kinds.join(' ; ')}: ${said.join(' ; ')}`);
}
console.log(bad ? `FAIL (${bad})` : 'PASS');
process.exit(bad ? 1 : 0);
