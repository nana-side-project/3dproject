// Headless check (a way that falls between the cells of the search; science on #221, 12/25). A way is looked for on a grid
// whose cells' middles only are tried, so a narrow gap between two of them reads as "no way" — Dot, on the shore at
// (-58.8, -165.6) as the gathering began, stood there 126 minutes, refused every second.
//  1 a wall with one gap between two cells: none on the usual grid, found on the others; the gap filled: none on any
//  2 the same search a little at a time comes to the same way as all at once
//  3 on the island as built, put where it failed as the gathering begins (evening and morning): Dot sits at the fire within
//    ten minutes
//  4 a far place walled round: the long searches are gone through a little each frame, none of them long, and it ends in "no
//    way", said once — not begun again while it is fresh
//  5 shut in as the gathering begins, the way opened a quarter of an hour later: the ten minutes' wait ends though it is
//    refused every second, and it sets off within ten minutes more
//  6 a step off the pier's landing, its first plank laid: onto the deck, not sent back to the landing and on again by turns
//    (Dot, four hours; wood-stall-check, 12/25)
//  7 to one who keeps walking, walled round: the long search is gone through once and ends in "no way", not begun again at
//    every step the other takes (science on #221, 12/25)
//  8 to one who walks three metres on and stops: come to the end of the way planned at first, the way is planned again and it
//    gets there, not standing at the old end until the 300 s are up
//  9 a goal that keeps on moving, just ahead: planned again a second apart at the least, not every frame
// 10 past the pier's landing, then put ashore and to the side of it, or the goal moved from the deck to the land: by the
//    landing again, not straight at the pier's side until it gives up
// 11 to one walled round but for a gap only it can pass, which walks out while the way is looked for: the one long search ended,
//    looked for once more to where it is now (by the short searches), and there; and no "no way" noted for a place not looked for
// 12 something wide on the pier's landing, so that it comes no nearer than 2.5 m: past it all the same, not stood there for good
// 13 a way used again after it was dropped, or found by the long search, while the goal goes a little on: gone on to the goal from
//    its end, not taken to lead there; and "looking" is not carried over into the next errand
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/way-gap-check.ts
import './node-land';
import * as THREE from 'three';
import { performance } from 'node:perf_hooks';
import { findPath, otherGrids, searchAll } from '../src/robots/path';

const START = '2026-11-12T08:00:00+09:00'; let sim = Date.parse(START); Date.now = () => sim;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
let bad = 0;
const want = (what: string, ok: boolean, got: unknown = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };

{ // 1, 2 (from (0, 0) to (20, 0): the grid begins at -25, cells a metre wide, their middles at the halves)
  const wall = (gap: boolean) => (x: number, z: number) => Math.abs(x - 10) < 0.8 && !(gap && Math.abs(z - 4) < 0.3) ? Infinity : 1;
  const to = [0, 0, 20, 0] as const, all = (gap: boolean, by = Infinity) => { const s = searchAll(...to, otherGrids(wall(gap))); let n = 1; while (!s.step(by)) n++; return { way: s.way, n }; };
  const usual = findPath(...to, wall(true)), way = all(true).way, none = all(false).way;
  const through = !!way?.some(([x, z]) => Math.abs(x - 10) < 2.5 && Math.abs(z - 4) < 0.8);
  want('1 a gap between two cells: none on the usual grid, found on the others, through the gap', !usual && through, `usual ${usual ? 'a way' : 'none'}, others ${JSON.stringify(way)}`);
  want('1 the gap filled: none on any', none === null, JSON.stringify(none));
  const bit = all(true, 100), bitNone = all(false, 100);
  want('2 a little at a time, the same', JSON.stringify(bit.way) === JSON.stringify(way) && bit.n > 5 && bitNone.way === null, `${bit.n} steps to the way, ${bitNone.n} to none`);
}

const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(2);
const { loadLand } = await import('../src/ocean/land');
const { DOTWORLD } = await import('../src/data/locations');
const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, cam = new THREE.Vector3(0, 50, 0), dot = R.list.find((r: any) => r.id === 'dot');
R.setBrain(null);
const step = (dt = 1) => { sim += dt * 1000; R.update(dt, sim, cam); dot.battery = 1; };
/** On to the next hr o'clock (JST) — nothing lived between — and Dot put at (x, z) with nothing in hand or in mind. */
const put = (hr: number, x: number, z: number) => {
  const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (hr - 9) * 3.6e6; while (t < sim) t += 86400e3; sim = t;
  dot.pos.set(x, R.pierHost.G(x, z), z); dot.task = null; dot.talk = dot.resume = dot.path = dot.goal = dot.went = undefined; dot.holding = ''; dot.stuck = false; dot.wet = false; dot.mo.noWay = []; dot.mo.lastPlan = dot.mo.search = undefined;
};
const rocks: any[] = []; R.solids.changing(() => rocks);
const ring = (x: number, z: number, rad: number, put = (o: any) => { rocks.push(o); }) => { for (let a = 0; a < 6.28; a += 0.5 / rad) put({ kind: 'rock', x: x + Math.cos(a) * rad, z: z + Math.sin(a) * rad, r: 0.45, y0: -5, y1: 9 }); };
const atFire = () => dot.task?.kind === 'fire' && dot.task.arrived;
R.update(1, sim, cam);

for (const [when, hr, x, z] of [['evening', 18.9, -58.8, -165.6], ['evening', 18.9, 87.32, -117.61], ['evening', 18.9, 2.62, -105.55], ['morning', 8.85, -58.8, -165.6]] as const) { // 3
  put(hr, x, z); let s = 0; while (s < 600 && !atFire()) { step(1); s++; }
  want(`3 ${when}, from (${x}, ${z}): at the fire within ten minutes`, atFire(), atFire() ? `${(s / 60).toFixed(1)} min` : `${dot.task?.kind ?? 'nothing'}, went ${dot.went}, at ${dot.pos.x.toFixed(1)}, ${dot.pos.z.toFixed(1)}`);
}
{ // 4 (frames of a twentieth of a second, as on screen)
  const tx = -91.51, tz = -207.26; put(10, 80.2, -78.2); const put4: any[] = []; ring(tx, tz, 3, (o) => { put4.push(o); R.solids.add(o); });
  const go = () => { if (dot.task?.kind !== 'survey') dot.task = { kind: 'survey', x: tx, z: tz, act: 'look', dur: 5, t: 0, arrived: false }; };
  dot.task = { kind: 'wander', x: dot.pos.x, z: dot.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; for (let k = 0; k < 10; k++) step(1);   // (the others set off first: their searches are not these)
  dot.task = null; let looking = 0, worst = 0, first = 0, begun = 0, was = '', refusedAt = -1;
  for (let k = 0; k < 1200; k++) {
    go(); const t = performance.now(); step(0.05); const ms = performance.now() - t;
    if (dot.went === 'looking') { looking++; if (was !== 'looking') { begun++; first = ms; } else worst = Math.max(worst, ms); }
    if (dot.went === 'no way' && refusedAt < 0) refusedAt = k;
    was = dot.went;
  }
  want('4 a far place walled round: looked for over many frames, then no way, and not looked for again', looking > 50 && begun === 1 && refusedAt > 0 && !!R.noWayHost.at(dot, tx, tz),
    `${looking} frames looking, no way after ${(refusedAt * 0.05).toFixed(1)} s, begun ${begun} time(s)`);
  // (the worst of the frames is told, and held only to well under the half second it was all to be kept from: the machine may be loaded)
  want('4 none of those frames long', worst < 250, `the frame of the short searches ${first.toFixed(0)} ms; of the ${looking - 1} after it, the longest ${worst.toFixed(0)} ms`);
  for (const o of put4) o.y0 = o.y1 = -99;   // (out of the way of 11, near there)
}
{ // 5
  const x = 40, z = -140; put(18.9, x, z); ring(x, z, 2);
  let s = 0, refused = 0; for (; s < 900; s++) { step(1); if (dot.went === 'no way') refused++; }
  rocks.length = 0; const n = R.noWayHost.at(dot, dot.mo.noWay[0]?.x, dot.mo.noWay[0]?.z)?.n ?? 0;
  let more = 0; while (more < 1200 && Math.hypot(dot.pos.x - x, dot.pos.z - z) < 3) { step(1); more++; }
  want('5 shut in at the gathering, then the way opened: it sets off within ten minutes more', refused > 700 && more <= 630, `refused ${n} times in a quarter of an hour; off ${(more / 60).toFixed(1)} min after`);
}
{ // 6
  put(10, 44.234, -85.829); const deck = R.village.deck; R.village.deck = 1;
  const t: any = dot.task = { kind: 'survey', x: 43.178, z: -85.114, act: 'look', dur: 5, t: 0, arrived: false }; let s = 0, turns = 0, was = '';
  while (s < 120 && dot.task === t && !t.arrived) { step(1); s++; if ((t.via ?? '') !== was) { was = t.via ?? ''; turns++; } }
  R.village.deck = deck;
  want('6 a step off the pier\'s landing: onto the deck', t.arrived && turns <= 4, `${t.arrived ? 'there' : 'not there'} after ${s} s, landing and straight on by turns ${turns} times`);
}
// (7, 8, 9: frames of a twentieth of a second; Lantern goes, the other two stand)
const lan = R.list.find((r: any) => r.id === 'lantern'), stand = (r: any) => { r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
/** Lantern at (80.2, -78.2) and Dot at (72, -120), at five in the afternoon (at ten in the morning Lantern goes off to something of its own at once), Lantern sent on the errand given. */
const send = (errand: any) => {
  put(17, 72, -120); rocks.length = 0; for (let k = 0; k < 5; k++) { R.list.forEach(stand); step(1); }   // (up and about first, whatever hour it was before)
  dot.pos.set(72, R.pierHost.G(72, -120), -120); lan.pos.set(80.2, R.pierHost.G(80.2, -78.2), -78.2); lan.talk = lan.resume = lan.path = lan.goal = lan.went = undefined; lan.holding = ''; lan.wet = lan.stuck = false; lan.blocked = 0;
  lan.mo.noWay = []; lan.mo.lastPlan = lan.mo.search = undefined; return lan.task = { x: 72, z: -120, act: 'look', dur: 3, t: 0, arrived: false, ...errand } as any;
};
const frame = () => { for (const r of R.list) if (r !== lan && r !== dot) stand(r); step(0.05); lan.battery = 1; };
const walkOn = (x: number, z: number) => { if (dot.task?.kind !== 'survey' || dot.task.arrived) dot.task = { kind: 'survey', x, z, act: 'look', dur: 5, t: 0, arrived: false }; };
{ // 7
  const t = send({ kind: 'ask', data: { to: 'dot', what: 'wood' } }); ring(62, -122.5, 16);
  let k = 0, begun = 0, was: any, leg = 0, walked = 0;
  for (; k < 1200 && lan.task === t; k++) {
    if (dot.task?.arrived) leg = 1 - leg; walkOn(...([[52, -125], [72, -120]] as const)[leg]);
    const x = dot.pos.x, z = dot.pos.z; frame(); walked += Math.hypot(dot.pos.x - x, dot.pos.z - z);
    const S = lan.mo.search; if (S && S !== was) begun++; was = S;
  }
  want('7 to one walking about, walled round: looked for once, then no way', lan.task !== t && lan.went === 'no way' && begun === 1 && walked > 0.5, `${lan.task === t ? 'still looking' : lan.went} after ${(k * 0.05).toFixed(1)} s, begun ${begun} time(s), the other ${walked.toFixed(1)} m on`);
}
{ // 8
  const t = send({ kind: 'ask', data: { to: 'dot', what: 'wood' } });
  let k = 0; for (; k < 2400 && lan.task === t && !t.arrived; k++) { if (Math.hypot(dot.pos.x - 72, dot.pos.z + 120) < 3) walkOn(40, -140); else stand(dot); frame(); }
  want('8 to one who walks 3 m on and stops: there within two minutes', t.arrived, `${t.arrived ? 'there' : 'not there'} after ${(k * 0.05).toFixed(1)} s, ${Math.hypot(lan.pos.x - dot.pos.x, lan.pos.z - dot.pos.z).toFixed(1)} m from it`);
}
{ // 9
  const t = send({ kind: 'survey' }); let plans = 0, was: any; const x0 = lan.pos.x, z0 = lan.pos.z;
  for (let k = 0; k < 600; k++) { stand(dot); if (k % 10 === 0) { t.x = lan.pos.x - 0.5 + (k % 20 ? 0.4 : 0); t.z = lan.pos.z - 1.2; } frame(); if (lan.path && lan.path !== was) plans++; was = lan.path; }
  want('9 a goal moving on just ahead for half a minute: planned at most once a second', lan.task === t && !t.arrived && plans > 5 && plans <= 31, `${plans} times, ${Math.hypot(lan.pos.x - x0, lan.pos.z - z0).toFixed(1)} m gone`);
}
{ // 10 (frames of a thirtieth of a second, as the reviewers ran it)
  const V = R.village, P = R.pierHost.at, land = R.pierHost.landing(), LT = (land[0] - P.x) * P.dx + (land[1] - P.z) * P.dz + 0.6, was = [V.deck, V.pier, V.posts, V.bases];
  const at = (t: number, s: number): [number, number] => [P.x + P.dx * t + P.dz * s, P.z + P.dz * t - P.dx * s], along = () => (dot.pos.x - P.x) * P.dx + (dot.pos.z - P.z) * P.dz;
  const go = (what: string, deck: number, when: number, then: (t: any) => void) => {
    V.deck = deck; V.pier = 'build'; V.posts = V.bases = 4; put(10, ...at(LT - 4, 0.3)); dot.blocked = 0; const [x, z] = at(deck * 1.2 - 0.1, 0);
    const t: any = dot.task = { kind: 'survey', x, z, act: 'look', dur: 50, t: 0, arrived: false }; let s = 0, done = false;
    for (; s < 120 && dot.task === t && !t.arrived; s += 1 / 30) { if (!done && along() > when) { done = true; then(t); } for (const r of R.list) if (r !== dot) stand(r); step(1 / 30); }
    want(`10 ${what}`, done && t.arrived, `${t.arrived ? 'there' : 'gave up'} after ${s.toFixed(0)} s, ${along().toFixed(1)} m along the pier`);
  };
  go('past the landing, put ashore 3 m to the side: onto the deck', 8, LT + 0.6, () => { const [x, z] = at(LT - 1, 3); dot.pos.set(x, R.pierHost.G(x, z), z); dot.path = undefined; });
  go('on the deck, the goal gone ashore: ashore', 4, 1.46, (t) => { [t.x, t.z] = at(LT - 10, 0); });
  put(10, ...at(1.5, 0)); V.deck = 4; V.pier = 'build'; V.posts = V.bases = 4; rocks.length = 0; dot.blocked = 0;   // 12
  rocks.push({ kind: 'rock', x: land[0], z: land[1], r: 1.8, y0: -5, y1: 9 }); const [x, z] = at(-9, 0), t: any = dot.task = { kind: 'survey', x, z, act: 'look', dur: 50, t: 0, arrived: false };
  let s = 0, near = 0; for (; s < 120 && dot.task === t && !t.arrived; s += 0.05) { for (const r of R.list) if (r !== dot) stand(r); step(0.05); if (t.viaDone?.length && !near) near = Math.hypot(dot.pos.x - land[0], dot.pos.z - land[1]); }
  want('12 something wide on the landing: off the deck and past it', t.arrived && near > 2.5, `${t.arrived ? 'there' : 'not there'} after ${s.toFixed(0)} s, counted as gone by ${near.toFixed(1)} m from it`);
  rocks.length = 0; [V.deck, V.pier, V.posts, V.bases] = was;
}
for (const open of [true, false]) { // 11
  const X = -91.5, Z = -205, t = send({ kind: 'ask', x: X, z: Z, data: { to: 'dot', what: 'wood' } }), half = 2 * Math.asin((0.6 / 2 + 0.45) / 8), n = 48;
  for (let k = 0; k <= (open ? n : n + 1); k++) { const a = k > n ? 0 : half + (6.2832 - 2 * half) * k / n; rocks.push({ kind: 'rock', x: X + Math.cos(a) * 4, z: Z + Math.sin(a) * 4, r: 0.45, y0: -5, y1: 30 }); }
  dot.pos.set(X, R.pierHost.G(X, Z), Z); dot.path = dot.goal = undefined;
  let k = 0, begun = 0, was: any, marks = 0; const from: [number, number][] = [];
  for (; k < 6400 && lan.task === t && !t.arrived; k++) {
    if (k > 8) walkOn(...(open ? [-78, -205] : [-90, -207.5]) as [number, number]); else stand(dot); frame(); const S = lan.mo.search; if (S && S !== was) { begun++; from.push([S.tx, S.tz]); } was = S;
    marks = Math.max(marks, (lan.mo.noWay ?? []).filter((w: any) => !from.some(([x, z]) => Math.hypot(w.x - x, w.z - z) < 0.01)).length);
  }
  want(open ? '11 to one that walks out by a gap too narrow for it: there, looked for at length once, nothing marked that was not looked for' : '11 the gap filled, it walks 3 m inside: no way, looked for at length once, nothing marked that was not looked for', (open ? t.arrived : lan.went === 'no way') && begun === 1 && !marks, `${t.arrived ? 'there' : `not there (${lan.went})`} after ${(k * 0.05).toFixed(1)} s, begun ${begun} time(s), ${marks} such mark(s)`);
}
{ // 13
  const t = send({ kind: 'survey', x: 80.2, z: -81.2 }); let k = 0; for (; k < 60; k++) { stand(dot); frame(); }
  lan.path = undefined; t.z -= 0.9; for (; k < 600 && lan.task === t && !t.arrived; k++) { stand(dot); frame(); }
  want('13 a way dropped and used again, the goal 0.9 m on: there', t.arrived, `${t.arrived ? 'there' : 'not there'} after ${(k * 0.05).toFixed(1)} s`);
  put(10, -58.8, -165.6); rocks.length = 0; const go = (x: number, z: number) => dot.task = { kind: 'survey', x, z, act: 'look', dur: 50, t: 0, arrived: false } as any;
  const F = [-20, -165] as const, u: any = go(...F);
  let looked = 0;
  for (k = 0; k < 9000 && dot.task === u && !u.arrived; k++) { for (const r of R.list) if (r !== dot) stand(r); step(0.05); if (dot.went === 'looking' && !looked++) u.x += 2; }
  want('13 a way found at length, the goal 2 m on meanwhile: there', looked > 0 && u.arrived, `${looked} frames looking, ${u.arrived ? 'there' : `not there (${dot.went})`} after ${(k * 0.05).toFixed(1)} s, ${Math.hypot(dot.pos.x - u.x, dot.pos.z - u.z).toFixed(1)} m off`);
  put(10, -58.8, -165.6); go(...F); for (k = 0; k < 40 && dot.went !== 'looking'; k++) step(0.05); const was = dot.went; stand(dot); step(0.05);
  want('13 another errand while looking: no longer looking', was === 'looking' && dot.went !== 'looking', `${was}, then ${dot.went}`);
}
console.log(bad ? `\n${bad} FAILED` : '\nall ok');
process.exit(bad ? 1 : 0);
