// LAB: the storyteller over hours of the real life, nothing painted: the film's own code (story.ts, lens2.ts, sky2.ts) on the
// residents as they live, a row a second. The lens searches the real ground, trunks and leaves (LENS=blind: one that has a good
// place for everything — the story alone). Not in it: the drawn bodies (faces and hands stand where their heads and arms would
// be), the reef's corals, the page's own haste (the lens has as many steps as a page of FPS frames a second would give it).
// Usage: FILM=1 [FILM_LIFE=0|reef|after] [START=new|mature] [SKIP=h: later] [HOURS=2] [SEED=1] [AT=ISO, new] [LENS=blind] [FPS=30]
//        [STORY=0: the life alone] [SHOW=40] OUT=file.json.gz npx tsx --import ./scripts/node-assets.mjs tools/lab/film/run.mts
//        then: npx tsx tools/lab/film/table.mts file.json.gz ...
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { headless, fakeDocument } from '../life-guard/node-world';
import { hashOf, residentOf, seedWorld, ownStorage, type Start } from '../life-guard/life';
const E = process.env, root = path.join(import.meta.dirname, '../../..'), at = E.AT ?? '2026-10-18T08:00:00+09:00', real = performance.now.bind(performance), t0 = real(); if (E.FILM !== '1') throw Error('FILM=1 is needed');
const start: Start = E.START === 'mature' ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'tools/lab/life-guard/start.json.gz'))).toString()) : { sim: Date.parse(at), store: [['seaglass.islandEpoch', String(Date.parse(at))]] } as Start;
headless(); const w = seedWorld(start.sim, Number(E.SEED ?? 1)); ownStorage(start); w.set(w.now() + Number(E.SKIP ?? 0) * 3.6e6);
const { loadLand } = await import('../../../src/ocean/land'), { DOTWORLD } = await import('../../../src/data/locations'), { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
const { buildOcean } = await import('../../../src/ocean/build'), { Vector3 } = await import('three'), { makeStory } = await import('../../../src/live/story'), { blindLens } = await import('../../../src/live/shots'), { makeSky, SKY } = await import('../../../src/live/sky2'), { makeLens, BODIES } = await import('../../../src/live/lens2');
const { sun } = await import('../../../src/time/astro'), { waterTopAt } = await import('../../../src/ocean/air'), { HEAD_TOP } = await import('../../../src/live/bubble'), { camFor } = await import('../../../src/live/fleet');
const { houseSolids, hearthSolids, wallSolids, stackSolids } = await import('../../../src/live/cam2'), { HW, HD, EAVE, stepsBefore } = await import('../../../src/robots/house');
fakeDocument(); const O: any = buildOcean(loc), R: any = O.residents, T = O.T, who = (id?: string) => R.list.find((r: any) => r.id === id) ?? null, dot = who('dot'), cam = new Vector3();
// ---- what main.ts has the lens see (filmWorld), without a picture
const built = { n: '', l: [] as any[] };
const house = () => { const b = R.builtOld, g = b?.house?.[0]?.parent, st = b?.stack?.(), H: any[] = b?.hut ?? [], WL: any[] = b?.wall?.()?.children ?? []; if (!g) return []; const n = `${R.village.house.n} ${!!st?.visible} ${H.filter((m) => m.visible).length} ${WL.length}`;
  if (n !== built.n) { built.n = n; built.l = (R.village.house.n >= stepsBefore('wattle') ? houseSolids(g.position, g.rotation.y, [HW, HD], EAVE, true) : []).concat(st?.visible ? stackSolids(st.position, st.rotation.y) : [], H[0]?.parent ? hearthSolids(H[0].parent.position, H[0].parent.rotation.y, H.map((m) => m.visible)) : [], wallSolids(WL.map((m) => m.position))); } return built.l; };
const solids = { each(x: number, z: number, r: number, f: any) { T.solids.each(x, z, r, f); for (const q of house()) if (Math.abs(q.x - x) < r + q.r && Math.abs(q.z - z) < r + q.r) f(q); } };
const sunNow = () => { const s: any = sun(w.now(), loc.lat, loc.lon), c = Math.cos(s.alt), a = s.az ?? 0; return { x: Math.sin(a) * c, y: Math.sin(s.alt), z: -Math.cos(a) * c }; };
const World = () => ({ h: T.h, over: T.over, solids, plants: T.ghosts ? () => T.ghosts.all() : undefined, sun: sunNow(), company: R.list });
const drone = { x: 0, y: 0, z: 0 }, eyeAt = { x: 0, y: 0, z: 0 }, tall = (r: any) => HEAD_TOP[r.id] ?? 1;
const world: any = {
  world: World, clockMs: () => w.now(), list: () => R.list, who, look: (id: string) => { const l = who(id)?.mo.look; return l ? { x: l.x, y: l.y, z: l.z } : null; }, sees: (id: string) => !!camFor(who(id), T, T.solids),
  eye(id: string) { const r = who(id); if (!r || r.act === 'sleep') return null; const p = { x: r.pos.x, y: r.pos.y + tall(r) * 0.85, z: r.pos.z }, l = r.mo.look, a = l ? Math.atan2(l.x - p.x, l.z - p.z) : r.head, off = Math.atan2(Math.sin(a - r.head), Math.cos(a - r.head)), h = r.head + Math.max(-1.2, Math.min(1.2, off)), d = l ? Math.hypot(l.x - p.x, l.z - p.z) : 1, v = l ? Math.max(-0.9, Math.min(0.5, Math.atan2(l.y - p.y, d))) : 0; return { at: p, dir: { x: Math.sin(h) * Math.cos(v), y: Math.sin(v), z: Math.cos(h) * Math.cos(v) } }; },
  hand(id: string, side: string) { const r = who(id); if (!r) return null; const s = side === 'l' ? 0.16 : -0.16, f = tall(r) * 0.32; return { x: r.pos.x + Math.sin(r.head) * f + Math.cos(r.head) * s, y: r.pos.y + tall(r) * 0.5, z: r.pos.z + Math.cos(r.head) * f - Math.sin(r.head) * s }; },
  air: () => { const q: any = islandWeather(w.now()); return { cloud: q?.cloud ?? 0.3, rain: q?.rain ?? 0, moon: 0 }; },
  sun: sunNow, sea: (x: number, z: number) => waterTopAt(x, z), drone: () => drone, lens: () => eyeAt, home: () => { const h = R.places().hut; return h ? { x: h.x, y: T.h(h.x, h.z), z: h.z } : null; }, isle: () => ({ x: loc.land.center?.[0] ?? 0, z: loc.land.center?.[1] ?? 0, r: loc.land.half * 1.55 }),
};
const far = { n: 0 }, go = (id: string | undefined, eye: any, straight: boolean) => { const p = who(id)?.pos, d = Math.hypot(eye.x - eyeAt.x, eye.z - eyeAt.z); if (p) Object.assign(drone, { x: p.x, y: p.y + 2, z: p.z }); Object.assign(eyeAt, eye); if (straight || d < 60) return false; far.n++; return true; };
const blind = E.LENS === 'blind' ? blindLens() : null, lens: any = blind ?? makeLens(world, [...SKY, ...BODIES], go), on = E.STORY !== '0';
let line = '', lineT = -1e9, t = 0; const speaking = () => { const s = R.list.find((r: any) => r.saying), k = s ? s.id + s.saying : ''; if (k !== line) { line = k; lineT = t; } return !!s && t - lineT < 4 + 0.12 * s.saying.length; };
const S = makeStory({ residents: () => R, watched: () => null, watch: () => {}, speaking, film: { lens, sky: makeSky(world), world } }), events: any[] = [];
R.onEvent = (k: string, x: string, r: any, m: any) => { if (m?.milestone || k === 'body') events.push({ t, k, x, who: r?.id, first: m?.milestone }); if (on) S.event(k, x, r, m); };
const D = 0.5, FPS = Number(E.FPS ?? 30), N = Number(E.HOURS ?? 2) * 3600 / D, rows: any[] = [], tasks: any[] = [], cur = new Map<string, any>(), begin = w.now(); let hash = '';
for (let k = 1; k <= N; k++) {
  w.set(w.now() + D * 1000); t += D; if (k % 120 === 1) R.setWeather(islandWeather(w.now())); cam.set(dot.pos.x, dot.pos.y + 20, dot.pos.z); R.update(D, w.now(), cam); await null; await null;
  if (on) { if (blind) blind.step(D); else for (let i = 0; i < FPS / 2; i++) lens.look(D * 2 / FPS); S.tick(D); if (!blind) { const q = lens.step(D); if (q) Object.assign(eyeAt, { x: q.x, y: q.y, z: q.z }); else if (lens.on()?.shot.who) { const p = who(lens.on().shot.who).pos; Object.assign(eyeAt, { x: p.x, y: p.y + 1, z: p.z }); } } }
  // (what each does: begun, there, over)
  for (const r of R.list) { const c = cur.get(r.id); if (r.task !== c?.o) { if (c?.o) c.row.end = t; if (r.task) { const row: any = { who: r.id, kind: r.task.kind, set: t, at: r.task.arrived ? t : null, dur: Math.round(r.task.dur), x: Math.round(r.task.x), z: Math.round(r.task.z), wet: !!r.wet, of: r.task.data?.of }; tasks.push(row); cur.set(r.id, { o: r.task, row }); } else cur.delete(r.id); } else if (c && r.task.arrived && c.row.at === null) { c.row.at = t; c.row.wet = !!r.wet; } if (c && r.task === c.o && r.task.failed) c.row.failed = r.task.failed; }
  if (k % 2 === 0) { const a = on ? lens.on() : null, s = a?.shot, g = s?.about; if (k % 120 === 0) hash = hashOf(hash + JSON.stringify(R.list.map(residentOf)));
    rows.push({ t, s: s && [s.id, s.size, s.who ?? '', Math.round(a.age), +a.lost.toFixed(1)], sea: s?.size === 'seen' && g && T.h(g.x, g.z) < 0 && !who(s.who)?.wet ? 1 : 0, e: s ? [+eyeAt.x.toFixed(1), +eyeAt.y.toFixed(1), +eyeAt.z.toFixed(1)] : null, sun: +sunNow().y.toFixed(3), r: Object.fromEntries(R.list.map((r: any) => [r.id, [r.task?.kind ?? '', r.task?.arrived ? 1 : 0, r.act, r.mo.why, r.mo.look ? [+r.mo.look.x.toFixed(1), +r.mo.look.y.toFixed(1), +r.mo.look.z.toFixed(1)] : null, +r.pos.x.toFixed(1), +r.pos.y.toFixed(1), +r.pos.z.toFixed(1), r.wet ? 1 : 0, r.saying ? 1 : 0]])) }); }
}
const out = E.OUT ?? path.join(root, 'check-results/film/run.json.gz'); fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify({ name: path.basename(out).split('.')[0], start: E.START ?? 'new', begin, hours: N * D / 3600, seed: Number(E.SEED ?? 1), lens: blind ? 'blind' : 'ground', cuts: S.log, deeds: S.deeds, rows, tasks, events, stats: lens.stats, hash })));
const h = (ms: number) => new Date(ms + 9 * 3.6e6).toISOString().slice(11, 19); for (const c of S.log.slice(0, Number(E.SHOW ?? 0))) console.log(h(c.at), c.size.padEnd(6), c.thread, c.phase, `${c.due} s`, c.join, '|', c.why);
console.log(`${path.basename(out)}: ${h(begin)} and ${E.HOURS ?? 2} h, ${S.log.length} cuts, life ${hash}, ${((real() - t0) / 1000).toFixed(0)} s`); process.exit(0);
