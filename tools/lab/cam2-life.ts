// The stream's camera of look 2 (src/live/cam2.ts) beside today's (fleet.ts), over hours of the island's life as it is lived in
// the life-guard's run: the residents followed in turn, a minute each, by both cameras at once, 20 frames a second.
// Printed for each: changes of side within one resident's minute an hour, how much of the time the face shows, how long
// the resident was hidden, frames with the lens in something solid, and jumps and trembling between cuts.
// Usage: LOOK=2 node --import tsx --import ./scripts/node-assets.mjs tools/lab/cam2-life.ts   (HOURS=1.2,1.3 of evening and day; TURN=60 s each)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { headless, fakeDocument } from './life-guard/node-world';
import { seedWorld, ownStorage, live } from './life-guard/life';
const real = performance.now.bind(performance);
const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('./life-guard/start.json.gz', import.meta.url))).toString());
headless(); const w = seedWorld(start.sim), store = ownStorage(start);
const { loadLand } = await import('../../src/ocean/land'), { DOTWORLD } = await import('../../src/data/locations'), { loadIslandWeather, islandWeather } = await import('../../src/world/island-time');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
const { buildOcean } = await import('../../src/ocean/build'), { getStream } = await import('../../src/core/math'), { Vector3 } = await import('three');
const { Camera2, turn } = await import('../../src/live/cam2'), { camFor, poseFor, sightOf, OFF, EL, DIST } = await import('../../src/live/fleet');
fakeDocument();
const [eve, day] = (process.env.HOURS ?? '1.2,1.3').split(',').map(Number), TURN = Number(process.env.TURN ?? 60), SUB = 10, DT = 0.5 / SUB;
interface Tally { n: number; face: number; hidden: number; solid: number; sides: number; whys: Record<string, number>; jumps: number; shake: number; fastest: number; turned: number; water: number }
const tally = (): Tally => ({ n: 0, face: 0, hidden: 0, solid: 0, sides: 0, whys: {}, jumps: 0, shake: 0, fastest: 0, turned: 0, water: 0 });
const A = tally(), B = tally(), D = { ms: 0, most: 0, n: 0, cuts: [] as number[] }; let O0: any = null, rig: any, t = 0, last = new Map<string, { x: number; y: number; z: number; h: number }>();
const T1 = { r: null as any, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ang: 0, off: OFF, hid: 0, look: 0 };
type P3 = { x: number; y: number; z: number }; const was: Record<string, { p: P3; v: P3; yaw: number; w: number } | null> = { a: null, b: null };
const parts = { sea: 0, sky: 0, near: 0, wall: 0, n: 0 };
function note(key: 'a' | 'b', K: Tally, r: any, p: P3, T: any, cut: boolean, yaw: number) {
  K.n++; const to = Math.atan2(p.x - r.pos.x, p.z - r.pos.z), f = Math.abs(turn(to, r.head)); if (f < 100 * Math.PI / 180) K.face++;
  if (!sightOf({ x: p.x, y: p.y, z: p.z, ang: 0, off: 0, el: 0, dist: 5, lx: 0, ly: 0, lz: 0 }, r, T, T.solids).seen) K.hidden++;
  T.solids.each(p.x, p.z, 0.05, (s: any) => { if (p.y > s.y0 && p.y < s.y1 && Math.hypot(s.x - p.x, s.z - p.z) < s.r) { K.solid++; K.whys['in a ' + s.kind] = (K.whys['in a ' + s.kind] ?? 0) + 1; } });
  const o = was[key]; if (o && !cut) { const v = { x: (p.x - o.p.x) / DT, y: (p.y - o.p.y) / DT, z: (p.z - o.p.z) / DT }, sp = Math.hypot(v.x, v.y, v.z), dv = Math.hypot(v.x - o.v.x, v.y - o.v.y, v.z - o.v.z), w = turn(yaw, o.yaw) / DT; if (sp * DT > 0.5) { K.jumps++; console.log(key, 'jump', (sp * DT).toFixed(2), 'at', t.toFixed(1), r.id, rig.stats.why, 'k', rig.k?.toFixed?.(2), 'age', rig.age.toFixed(1), 'walks', Math.hypot(rig.v.x, rig.v.z).toFixed(2)); } if (dv > 1.2) { K.shake++; if (key === "b" && K.shake % 12 === 1) console.log("b jerk", dv.toFixed(1), "at", t.toFixed(1), r.id, rig.stats.why, "k", rig.k.toFixed(2), "push", Math.hypot(rig.push.x, rig.push.z).toFixed(2), "walks", Math.hypot(rig.v.x, rig.v.z).toFixed(2)); } if (w * o.w < 0 && Math.abs(w - o.w) > 0.12) K.turned++; K.fastest = Math.max(K.fastest, sp); was[key] = { p, v, yaw, w }; } else was[key] = { p, v: { x: 0, y: 0, z: 0 }, yaw, w: 0 };
}
const print = await live(w, store, { buildOcean, loc, islandWeather, Vector3, placementNext: () => getStream()() }, { phases: [{ name: 'evening', closedH: 0, hours: eve }, { name: 'day', closedH: 11.5, hours: day }], step(k, O) {
  const T = O.T, R = O.residents; if (O !== O0) { O0 = O; O.shore?.update?.({ x: 61, y: 6, z: -145 }, 85); const sun = { x: 0.35, y: 0.6, z: 0.3 }; rig = new Camera2(() => ({ h: T.h, over: T.over, solids: T.solids, plants: T.ghosts ? () => T.ghosts.all() : undefined, sun })); last.clear(); T1.r = null; }
  const ids = R.list, r = ids[Math.floor(t / TURN) % ids.length], from = ids.map((q: any) => last.get(q.id) ?? { x: q.pos.x, y: q.pos.y, z: q.pos.z, h: q.head }), to = ids.map((q: any) => ({ x: q.pos.x, y: q.pos.y, z: q.pos.z, h: q.head }));
  const wet = T.h(r.pos.x, r.pos.z) < 0; 
  const ghosts = ids.map((q: any) => ({ id: q.id, sp: q.sp, pos: { x: 0, y: 0, z: 0 }, head: 0 }));
  for (let s = 1; s <= SUB; s++) {
    const f = s / SUB; ghosts.forEach((g: any, i: number) => { const a = from[i], b = to[i], far = Math.hypot(b.x - a.x, b.z - a.z) > 3 ? 1 : f; g.pos.x = a.x + (b.x - a.x) * far; g.pos.y = a.y + (b.y - a.y) * far; g.pos.z = a.z + (b.z - a.z) * far; g.head = a.h + turn(b.h, a.h) * far; }); const q: any = ghosts[ids.indexOf(r)];
    t += DT; if (wet) { A.water++; continue; }
    // today's (main.ts updateDrone, fleetOnAir)
    let cut = false; if (T1.r !== r.id) { T1.r = r.id; const c = camFor(q, T, T.solids), p = c?.pose ?? poseFor(q, T); Object.assign(T1, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, ang: p.ang, off: p.off, hid: 0 }); cut = true; }
    { const fx = Math.sin(q.head), fz = Math.cos(q.head); let d = Math.atan2(-fz, -fx) + T1.off - T1.ang; d = turn(d, 0); T1.ang += d * Math.min(1, DT * 0.5); const ce = Math.cos(EL), mid = q.sp?.living ? 0.3 : 0.55, x = q.pos.x + Math.cos(T1.ang) * ce * DIST, z = q.pos.z + Math.sin(T1.ang) * ce * DIST, y = Math.max(q.pos.y + mid + Math.sin(EL) * DIST, T.h(x, z) + 0.3, 0.25), k = 1 - Math.exp(-DT * 3);
      T1.vx += ((x - T1.x) * 1.6 - T1.vx) * k; T1.vy += ((y - T1.y) * 1.6 - T1.vy) * k; T1.vz += ((z - T1.z) * 1.6 - T1.vz) * k; T1.x += T1.vx * DT; T1.y += T1.vy * DT; T1.z += T1.vz * DT; const pv = new Vector3(T1.x, T1.y, T1.z); O.shore?.push?.(pv); T1.x = pv.x; T1.z = pv.z; T1.y = Math.max(T1.y, T.h(T1.x, T1.z) + 0.3);
      if ((T1.look += DT) >= 0.5) { T1.look = 0; if (sightOf({ x: T1.x, y: T1.y, z: T1.z, ang: 0, off: 0, el: 0, dist: 5, lx: 0, ly: 0, lz: 0 }, q, T, T.solids).seen) T1.hid = 0; else if ((T1.hid += 0.5) > 3) { T1.hid = 0; const c = camFor(q, T, T.solids, T1.off); if (c) { if (c.pose.off !== T1.off) A.sides++; Object.assign(T1, { x: c.pose.x, y: c.pose.y, z: c.pose.z, vx: 0, vy: 0, vz: 0, ang: c.pose.ang, off: c.pose.off }); cut = true; } } }
      note('a', A, q, { x: T1.x, y: T1.y, z: T1.z }, T, cut, Math.atan2(T1.x - q.pos.x, T1.z - q.pos.z)); }
    // look 2's
    const c0 = rig.stats.cuts, g0 = rig.stats.glides, mine = rig.who?.id === q.id; if (mine) { rig.who.pos = q.pos; rig.who.head = q.head; } const who = mine ? rig.who : q, t0 = real(), sh = rig.step(who, DT, ghosts), ms = real() - t0; if (!mine) D.cuts.push(ms); else { D.ms += ms; D.n++; }
    const cut2 = !mine || rig.stats.cuts !== c0; if (mine && (rig.stats.cuts !== c0 || rig.stats.glides !== g0)) { B.sides++; const why = (rig.stats.cuts !== c0 ? 'cut ' : 'glide ') + rig.stats.why; B.whys[why] = (B.whys[why] ?? 0) + 1; }
    if (sh) { note('b', B, q, sh, T, cut2, sh.yaw); if (rig.now?.parts) { parts.n++; for (const k of ['sea', 'sky', 'near', 'wall'] as const) parts[k] += rig.now.parts[k]; } } else was.b = null;
  }
  ids.forEach((q: any, i: number) => last.set(q.id, to[i]));
} });
const show = (n: string, K: Tally) => { const h = K.n * DT / 3600; console.log(`${n}: ${h.toFixed(2)} h ashore; changes of side ${(K.sides / h).toFixed(1)} an hour ${JSON.stringify(K.whys)}; the face shows ${(100 * K.face / K.n).toFixed(0)} %; hidden ${(100 * K.hidden / K.n).toFixed(1)} %; frames in something solid ${K.solid}; jumps over 0.5 m ${K.jumps}; jerks ${(K.shake / h).toFixed(0)} an hour; to and fro of the view ${(K.turned / h).toFixed(0)} an hour; fastest ${K.fastest.toFixed(1)} m/s`); };
show('today ', A); show('look 2', B); console.log(`in the water (today's camera for both): ${(A.water * DT / 3600).toFixed(2)} h; the picture, on the average: ${Object.entries(parts).filter(([k]) => k !== 'n').map(([k, v]) => k + ' ' + (v / parts.n).toFixed(2)).join(', ')}`);
D.cuts.sort((a, b) => a - b); console.log(`a frame ${(D.ms / D.n).toFixed(3)} ms (the search spread as in the app; ${rig.stats.searches} of them), a cut ${D.cuts[D.cuts.length >> 1]?.toFixed(1)} ms, at most ${D.cuts.at(-1)?.toFixed(1)}; the life's draws ${print.phases.at(-1)!.windows.at(-1)!.draws}`);
process.exit(0);
