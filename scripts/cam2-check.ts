// Headless check of the stream's camera of look 2 (docs/look-camera.md — pure: src/live/cam2.ts):
//   A open ground: three quarters from the front, head, middle and feet in sight, clear of the ground
//   B a trunk where it would stand and one on the way: neither taken; nor when the resident walks behind one
//   C sea to one side, a wood to the other: the sea behind, as long as the face still shows
//   D a resident that turns its head at its work: the camera stands still, not even trembling
//   E a better side found: not before the view has been held HOLD s; not while a line is being said; a wide one is a cut
//   F one that walks by trunks: the lens never in one, no jump but at a cut
//   G shut in all round: nowhere (today's camera is used)
//   H the search draws no chance, and gives the same answer again
//   I the residents are only read
//   K round the fire: from the gap between two, low and near, two faces at least to the lens; held; a back turned to it does not hold it
//   L about the house: the one there now shows its face, the house whole in the picture beside it; no chance drawn, nobody touched
//   M under the water with one: at its height, its face to the lens, clear of the surface and the floor, nothing between, the reef behind
//   N water too thin for a lens: none under it; one afloat: from just over the water, near, the shore behind if there is one
//   O one that swims through a reef: the lens in no coral, never at the surface, no jump but at a cut
//   P one that dives and comes up: one cut down and one up, none for a bob; at once right when it comes on the air
//   Q a screw pine's blades hanging across its face, clear of the cylinder the plant is left out by: from another side
//   R the raft on the beach: low and near, the sea behind it, no tree or bush before it
//   J a low roof before the lens, a stone wall by the feet: the picture from another side, nothing of either across the resident
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/cam2-check.ts
import { Camera2, FLOOR, hearthSolids, HOLD, placing2, SURFACE, turn, wallSolids, Wet2, type World2 } from '../src/live/cam2';
import { REST2, Stage2, type Ask } from '../src/live/scene2';
import type { Solid, Who } from '../src/live/fleet';
import { leafCells, leafVeil } from '../src/ocean/hanging';

// (the search stops by the clock, 0.35 ms a frame: here the clock goes on by a fixed step at every look, so that a busy machine does not change the answer)
{ let ms = 0; performance.now = () => (ms += 0.02); }
let bad = 0; const want = (what: string, ok: boolean, got: unknown = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };
const solids = (list: Solid[]) => ({ each: (x: number, z: number, rad: number, f: (s: Solid) => void) => { for (const s of list) if (Math.abs(s.x - x) < rad + s.r && Math.abs(s.z - z) < rad + s.r) f(s); } });
const trunk = (x: number, z: number, r = 0.3): Solid => ({ x, z, r, y0: 0, y1: 9, kind: 'trunk' });
const who = (head = 0): Who & { pos: { x: number; y: number; z: number }; head: number } => ({ id: 'dot', pos: { x: 0, y: 1, z: 0 }, head, sp: { living: false } });
const world = (o: Partial<World2> = {}): World2 => ({ h: () => 1, over: () => -1e9, ...o }), deg = 180 / Math.PI;
let drawn = 0; const chance = Math.random; Math.random = () => { drawn++; return chance(); };
const best = (r: Who, w: World2) => new Camera2(() => w).best(r) as any;
{ const r = who(0.7), f = best(r, world()), a = Math.abs(turn(f.a, r.head)) * deg, s = new Camera2(() => world()).step(r, 0.02)!;
  want('A the face shows, three quarters from the front', a >= 20 && a <= 65 && f.parts.face > 0.9 && s.y >= 1.4, `${a.toFixed(0)}° from its face, ${f.d} m, ${f.up} m up`); }
{ const r = who(), free = best(r, world()), at = (k: number) => trunk(Math.sin(free.a) * free.d * k, Math.cos(free.a) * free.d * k), on = best(r, world({ solids: solids([at(0.5)]) })), in1 = best(r, world({ solids: solids([at(1)]) }));
  const d = (f: any, t: Solid) => Math.hypot(Math.sin(f.a) * f.d - t.x, Math.cos(f.a) * f.d - t.z);
  want('B a trunk on the way, or where it would stand: from elsewhere', Math.abs(turn(on.a, free.a)) > 0.05 && d(in1, at(1)) > 0.6, `${(turn(on.a, free.a) * deg).toFixed(0)}° round; ${d(in1, at(1)).toFixed(2)} m from the trunk`); }
{ const sea = world({ h: (x) => (x > 8 ? -2 : 1), over: (x) => (x < -6 ? 9 : -1e9) }), f = best(who(0), sea);
  want('C the sea behind it, not the wood', Math.sin(f.a) < -0.1 && f.parts.sea > 0.05 && f.parts.face > 0.5, `sea ${f.parts.sea.toFixed(2)}, face ${f.parts.face.toFixed(2)}`); }
{ const r = who(), c = new Camera2(() => world()); let p = c.step(r, 0.05)!, most = 0; for (let k = 0; k < 400; k++) { r.head = 0.35 * Math.sin(k * 0.4); const q = c.step(r, 0.05)!; most = Math.max(most, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)); p = q; }
  want('D its head turning at its work: the camera stands still', most < 1e-6 && c.stats.cuts + c.stats.glides === 0, `${most.toExponential(1)} m a frame at most, ${c.stats.cuts} cuts`); }
// (a line under way when a change is due: said to its end first; but one that never ends does not hold the picture on a back)
{ const go = (from: number, to: number) => { const r = who(), c = new Camera2(() => world()); let t = 0; for (; t < 4; t += 0.05) c.step(r, 0.05); r.head = Math.PI; for (; t < 60 && !(c.stats.cuts + c.stats.glides); t += 0.05) c.step(r, 0.05, [], t >= from && t < to); return { t, c: c.stats.cuts }; }, a = go(99, 99), b = go(a.t - 1, a.t + 5), e = go(a.t - 1, 99);
  want('E its back turned: another side, once the view has been held; a line of six seconds is not cut into, one without an end holds it eight seconds at most', a.t > HOLD * 0.6 && a.t < 30 && a.c === 1 && b.t >= a.t + 4.9 && b.t < a.t + 8 && e.t > a.t + 6 && e.t < a.t + 10, `after ${a.t.toFixed(1)} s, a cut; with the line: ${b.t.toFixed(1)} s; without end: ${e.t.toFixed(1)} s`); }
{ const T: Solid[] = []; for (let k = 0; k < 40; k++) T.push(trunk(((k * 7.3) % 16) - 8, k * 1.7 - 4)); const free = T.filter((s) => Math.abs(s.x) > 0.8), S = solids(free), r = who(0), c = new Camera2(() => world({ solids: S })); let p: any = null, cuts = 0, inside = 0, jump = 0;
  for (let k = 0; k < 1200; k++) { r.pos.z += 0.9 * 0.05; const q = c.step(r, 0.05)!; if (!q) continue; if (free.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < s.r)) inside++; if (p && c.stats.cuts === cuts) jump = Math.max(jump, Math.hypot(q.x - p.x, q.z - p.z)); cuts = c.stats.cuts; p = q; }
  want('F walking through trunks: never in one, no jump but at a cut', !inside && jump < 0.35, `in one ${inside} frames; ${(jump / 0.05).toFixed(1)} m/s at most; ${c.stats.cuts} cuts and ${c.stats.glides} glides in a minute`); }
{ const ring: Solid[] = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; ring.push(trunk(Math.cos(a) * 2, Math.sin(a) * 2, 0.45)); } const c = new Camera2(() => world({ solids: solids(ring) })); want('G shut in all round: nowhere', c.best(who()) === null && c.step(who(), 0.05) === null); }
{ const r = who(0), c = new Camera2(() => world()); for (let k = 0; k < 100; k++) c.step(r, 0.05); let after = -1, worst = 0; r.head = Math.PI; for (let k = 0; k < 500; k++) { r.pos.z -= 0.9 * 0.05; const n = c.stats.cuts, q = c.step(r, 0.05)!; if (c.stats.cuts > n) after = 0; if (after >= 0 && after++ > 20) worst = Math.max(worst, Math.abs(turn(Math.atan2(q.x - r.pos.x, q.z - r.pos.z), r.head)) * deg); }
  want('F one that turns about and walks off: cut to its face, and the face kept', after > 100 && worst < 70, `at most ${worst.toFixed(0)}° from its face after the cut`); }
{ const r = who(0), c = new Camera2(() => world()); for (let k = 0; k < 200; k++) { r.pos.z += 0.9 * 0.05; c.step(r, 0.05); } r.head = Math.PI; c.step(r, 0.05); const early = c.found(r); for (let k = 0; k < 60; k++) c.step(r, 0.05);
  const f = c.found(r); c.cut(r); const q = c.step(r, 0)!, a = Math.abs(turn(Math.atan2(q.x - r.pos.x, q.z - r.pos.z), Math.PI)) * deg;
  want('F one that comes and turns to its work: no place given out until one is found for it so; the cut is to that one', !early && !!f && a < 70, `${a.toFixed(0)}° from its face`); }
{ const w = world({ plants: () => [[{ x: 2, z: 2, y0: 1, y1: 3, r: 0.8 }]] }), a = JSON.stringify(best(who(0.3), w)), b = JSON.stringify(best(who(0.3), w)); want('H no chance drawn, the same answer again', drawn === 0 && a === b, `${drawn} draws`); }
{ const r = who(0.3), before = JSON.stringify(r), c = new Camera2(() => world()); Object.freeze(r); Object.freeze(r.pos); for (let k = 0; k < 100; k++) c.step(r, 0.05, [r]); want('I the resident is only read', JSON.stringify(r) === before); }
{ const r = who(), c = new Camera2(() => world()), v = c.step(r, 0.02)!, hw = Math.atan(Math.tan(v.fov * Math.PI / 360) * 16 / 9), post = (k: number): Solid => ({ kind: 'post', x: v.x - Math.sin(v.yaw + k * hw) * 2.8, z: v.z - Math.cos(v.yaw + k * hw) * 2.8, r: 0.08, y0: 0, y1: 4 });
  const out = [0.92, -0.92].map((k) => { const q = post(k), n = new Camera2(() => world({ solids: solids([q]) })).step(r, 0.02)!; return Math.abs(turn(Math.atan2(n.x - q.x, n.z - q.z), n.yaw)) / Math.atan(Math.tan(n.fov * Math.PI / 360) * 16 / 9); });
  want('J a post at the very edge of the picture: out of it', out.every((k) => k > 1), out.map((k) => k.toFixed(2)).join(', ') + ' of the way to the edge'); }
{ const r = who(), free = best(r, world()), u = Math.sin(free.a), v = Math.cos(free.a), roof = hearthSolids({ x: u * 2.4, y: 1, z: v * 2.4 }, 0, Array(18).fill(true)), stones = [0, 1, 2, 3, 4, 5].flatMap((k) => [0.2, 0.6].map((y) => ({ x: u * 1.3 + v * (k - 2.5) * 0.5, y: 1 + y, z: v * 1.3 - u * (k - 2.5) * 0.5 })));
  const a = best(r, world({ solids: solids(roof) })), b = best(r, world({ solids: solids(wallSolids(stones)) })), off = (f: any) => Math.abs(turn(f.a, free.a)) * deg;
  want('J a low roof before the lens, or a stone wall: from another side, the face still showing', roof.length === 10 && (off(a) > 10 || a.up !== free.up) && off(b) > 10 && a.parts.face > 0.4 && b.parts.face > 0.4, `roof ${off(a).toFixed(0)}° round, wall ${off(b).toFixed(0)}° round`); }
{ const seat = (id: string, k: number): any => { const a = k / 4 * 6.28 + 0.6, x = Math.cos(a) * 1.7, z = Math.sin(a) * 1.7; return { id, pos: { x, y: 1, z }, head: Math.atan2(-x, -z), tilt: 0, sp: { living: k === 1 || k === 2 } }; }, four = ['dot', 'rakko', 'kame', 'lantern'].map(seat), ask: Ask = { kind: 'fire', who: four, at: { x: 0, y: 1, z: 0 } }, w = world({ company: four }), n0 = drawn, was = JSON.stringify(four);
  const c = new Stage2(() => w), v = c.step(ask, 0.05)!; let same = true, t = 0; for (; t < REST2 * 2; t += 0.05) { const q = c.step(ask, 0.05)!; if (q.x !== v.x || q.yaw !== v.yaw) same = false; }
  want('K round the fire: low and near, two faces or more, held', v.faces >= 2 && v.y < 2.6 && v.d < 5.5 && same && drawn === n0 && JSON.stringify(four) === was, `${v.faces} faces (${v.seen.map((q) => `${q.id} ${q.a}°`).join(', ')}), ${v.d.toFixed(1)} m from the fire, ${(v.y - 1).toFixed(2)} m up`);
  const back = new Stage2(() => world({ company: four })), two: Ask = { ...ask, who: four.slice(0, 2) }; const b = back.best(two) as any; want('K two of them: both to the lens', b.faces === 2, b.seen.map((q: any) => `${q.id} ${q.a}°`).join(', ')); }
{ const r: any = { id: 'dot', pos: { x: 4, y: 1, z: 2 }, head: 0.6, tilt: 0, sp: { living: false } }, ask: Ask = { kind: 'house', who: [r], at: { x: 0, y: 1, z: 0 }, r: 2.4, tall: 4 }, walls: Solid[] = [{ x: 0, z: 0, r: 1.9, y0: 0.7, y1: 3.2, kind: 'house' }], n0 = drawn, v = new Stage2(() => world({ solids: solids(walls), company: [r] })).best(ask) as any, q = v.seen[0];
  want('L about the house: its face, the house beside it', q.a < 75 && Math.abs(q.u) < 0.75 && v.parts.house > 0.3 && drawn === n0, `${q.a}°, across ${q.u.toFixed(2)}, house ${v.parts.house.toFixed(2)}`); }
// (in the sea: the surface at 0.1, the swell 0.05)
const sea = (under: boolean, floor: (x: number, z: number) => number, reef: Solid[] = []) => world({ h: floor, water: { under, top: () => 0.1, amp: () => 0.05 }, solids: solids(reef) }), lump = (x: number, z: number, r = 0.6, y1 = -1.1): Solid => ({ kind: 'reef', x, z, r, y0: -2.3, y1 });
const swimmer = (y = -1.8, head = 0) => ({ ...who(head), id: 'kame', pos: { x: 0, y, z: 0 }, sp: { living: true } }), look = (r: Who, v: { x: number; z: number }) => Math.abs(turn(Math.atan2(v.x - r.pos.x, v.z - r.pos.z), r.head!)) * deg;
{ const r = swimmer(), w = sea(true, () => -2), v = new Camera2(() => w).step(r, 0.02)!, d = Math.hypot(v.x, v.z), free = best(r, w), wall = lump(Math.sin(free.a) * 1.6, Math.cos(free.a) * 1.6, 0.6, -0.9), on = best(r, sea(true, () => -2, [wall])), n0 = drawn;
  const behind = [...Array(7)].map((_, k) => lump(-5.5, k * 1.3 - 4, 0.7)), f = best(r, sea(true, () => -2, behind));
  want('M under the water: near, at its height, its face to it, clear of the surface and the floor', d > 2.2 && d < 4 && look(r, v) < 75 && v.y < 0.1 - SURFACE - 0.049 && v.y >= -2 + FLOOR && v.y < r.pos.y + 0.9 && Math.abs(v.pitch) < 0.3, `${d.toFixed(1)} m, ${look(r, v).toFixed(0)}° from its face, ${(0.1 - v.y).toFixed(2)} m down, ${(v.y + 2).toFixed(2)} m over the floor`);
  want('M a coral on the way: from another side; a reef to one side: behind it', Math.abs(turn(on.a, free.a)) > 0.2 && Math.sin(f.a) > 0.2 && f.parts.face > 0.5 && drawn === n0, `${(turn(on.a, free.a) * deg).toFixed(0)}° round; the reef's share ${f.parts.home.toFixed(2)}`); }
{ const r = swimmer(-0.1), thin = sea(true, () => -0.8), over = (h: (x: number, z: number) => number) => sea(false, h), v = new Camera2(() => over(() => -3)).step(r, 0.02)!, d = Math.hypot(v.x, v.z), isle = best(r, over((x) => (x > 30 ? 3 : -3)));
  want('N water too thin: no lens under it; one afloat: near, from just over the water', best(r, thin) === null && v.y > 0.1 + SURFACE && v.y < 1.4 && d > 2.8 && d < 4.4 && look(r, v) < 75, `${(v.y - 0.1).toFixed(2)} m over the water, ${d.toFixed(1)} m off, ${look(r, v).toFixed(0)}° from its face`);
  want('N the shore behind it', Math.sin(isle.a) < 0 && isle.parts.line > 0.2 && isle.parts.face > 0.5, `${(isle.parts.line * 100).toFixed(0)} % of the picture's breadth`); }
{ const T: Solid[] = []; for (let k = 0; k < 60; k++) { const x = ((k * 7.3) % 18) - 9; if (Math.abs(x) > 1.1) T.push(lump(x, k * 1.2 - 6, 0.35 + (k % 4) * 0.15, -1.6 + (k % 5) * 0.2)); } const w = sea(true, (x, z) => -2.1 + 0.3 * Math.sin(x * 0.4 + z * 0.2), T), r = swimmer(-1.2), c = new Camera2(() => w); let p: any = null, cuts = 0, inside = 0, jump = 0, none = 0, top = -9, low = 9;
  for (let k = 0; k < 1500; k++) { r.pos.z += 0.5 * 0.05; r.pos.y = -1.2 + 0.2 * Math.sin(k * 0.02); r.head = 0.5 * Math.sin(k * 0.006); r.pos.x += Math.sin(r.head) * 0.02; const q = c.step(r, 0.05); if (!q) { none++; p = null; continue; } if (T.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < s.r && q.y < s.y1)) inside++; top = Math.max(top, q.y); low = Math.min(low, q.y - w.h(q.x, q.z)); if (p && c.stats.cuts === cuts) jump = Math.max(jump, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)); cuts = c.stats.cuts; p = q; }
  want('O through a reef: in no coral, off the surface and the floor, no jump but at a cut', !inside && none < 20 && top < 0.1 - 0.5 && low > 0.2 && jump < 0.12, `in one ${inside} frames, nowhere ${none}; ${(0.1 - top).toFixed(2)} m down at least, ${low.toFixed(2)} m over the floor; ${(jump / 0.05).toFixed(1)} m/s at most; ${c.stats.cuts} cuts, ${c.stats.glides} glides in 75 s`); }
{ const m = new Wet2(); let n = 0, was = m.step(0, 2, 0.05, 0, true), at: number[] = []; for (let t = 0; t < 90; t += 0.05) { const b = t < 20 ? 0.05 + (t > 8 && t < 8.8 ? 0.7 : 0) : t < 60 ? Math.min(1.7, (t - 20) * 0.4) : Math.max(0, 1.7 - (t - 60) * 0.4), u = m.step(b, 2, 0.05, 0.05, false); if (u !== was) { n++; at.push(t); was = u; } }
  want('P it dives and comes up: one cut each, none for a bob', n === 2 && at[0] > 21 && at[0] < 25 && at[1] > 63 && at[1] < 68 && new Wet2().step(1.5, 2, 0.05, 0, true) && !new Wet2().step(1.5, 0.9, 0.05, 0, true), `at ${at.map((t) => t.toFixed(1)).join(' and ')} s`); }
{ const pts: number[] = []; for (let u = 0; u < 0.4; u += 0.01) for (let v = -0.06; v <= 0.06; v += 0.01) pts.push(0.5, 0.2 + u, v); const cells = leafCells(pts), r = who(), free = best(r, world()), a = free.a, s = 3, eye = { x: 0, y: 1 + 0.95 * 0.9, z: 0 };   // (one blade, half its size out from the trunk, hung on the way to the best place)
  const X = Math.sin(a), Z = Math.cos(a), at = { x: X * 1.4 - X * 0.5 * s, z: Z * 1.4 - Z * 0.5 * s }, plant = { m: [X * s, 0, Z * s, 0, 0, s, 0, 0, -Z * s, 0, X * s, 0, at.x, 0.6, at.z, 1], x: at.x, y: 0.6, z: at.z }, w = world({ veil: (p, q) => leafVeil(cells, [plant], p, q) }), f = best(r, w);
  const from = (g: any) => leafVeil(cells, [plant], { x: Math.sin(g.a) * g.d, y: 1 + g.up, z: Math.cos(g.a) * g.d }, eye); want('Q a blade across its face: from another side', from(free) > 0.3 && from(f) < 0.1 && f.parts.face > 0.5 && leafVeil(cells, [], eye, plant) === 0, `${(from(free) * 100).toFixed(0)} % of the face hidden before, ${(from(f) * 100).toFixed(0)} % now; ${(turn(f.a, a) * deg).toFixed(0)}° round`); }
{ const beach = (x: number) => (x > 0 ? Math.max(-3, 0.9 - x * 0.12) : Math.min(2.4, 0.9 - x * 0.08)), wood: any[] = []; for (let k = 0; k < 14; k++) wood.push({ x: -7 - (k % 3), z: k * 2.2 - 15, y0: 1, y1: 8, r: 2 }); wood.push({ x: 1.5, z: 3, y0: 0.5, y1: 1.9, r: 0.9 }); const w = world({ h: beach, plants: () => [wood], over: (x) => (x < -5 ? 8 : -1e9) }), t = { x: 1, y: beach(1), z: 0, r: 0.9 };
  let e: any, q: any; const g = placing2(t, w, 0.9, [], null, undefined, true); while (!(e = g.next()).done); q = e.value; const d = q && Math.hypot(q.x - t.x, q.z - t.z), h = q && placing2(t, w, 0.9, [], null, undefined, true); let same: any; if (h) while (!(same = h.next()).done);
  want('R the raft: low and near, the sea behind it', !!q && d > 3.9 && d < 6.6 && q.y - t.y < 2.2 && beach(q.x) > 0.1 && q.lx - q.x > 0.4 * d && JSON.stringify(same.value) === JSON.stringify(q), q && `${d.toFixed(1)} m off, ${(q.y - t.y).toFixed(2)} m up`); }
want('no chance drawn by any of it', drawn === 0, drawn);
console.log(bad ? `FAIL (${bad})` : 'all ok'); process.exit(bad ? 1 : 0);
