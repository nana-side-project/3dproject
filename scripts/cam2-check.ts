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
//   J a low roof before the lens, a stone wall by the feet: the picture from another side, nothing of either across the resident
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/cam2-check.ts
import { Camera2, hearthSolids, HOLD, turn, wallSolids, type World2 } from '../src/live/cam2';
import { REST2, Stage2, type Ask } from '../src/live/scene2';
import type { Solid, Who } from '../src/live/fleet';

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
console.log(bad ? `FAIL (${bad})` : 'all ok'); process.exit(bad ? 1 : 0);
