// A person's hands (src/actors/person.ts) reach the frame by what is pressed and pointed at alone, and nobody can tell from the world who did it:
//  1 the same Inputs again, the same world   2 the log under another name with an equal row, the same world: a person's, and the script's
//  3 opened in the middle and lived on, the same end   4 a tap begins work and a tap stops it, walking off leaves half a hole, a refusal changes nothing
import { readFileSync } from 'node:fs';
import { over } from '../src/actors/aim';
import { makeWorld, hold, opening, STEPS } from '../src/isle';
import type { Door, Land, Piece, SeenPiece, V3, View, World } from '../src/isle/types';
import { BODIES } from '../src/actors/bodies';
import { endOf } from '../src/actors/hand';
import { played } from '../src/actors/log';
import { IDLE, person, type Input } from '../src/actors/person';
import { script } from '../src/actors/script';
import { check, end, flat, gap, sky } from './isle-kit';
import { frameStands } from './isle-frame';

const land: Land = { ...flat(), h: (x) => 1 + x * 0.04 }, air = sky(), DT = 1 / STEPS;
const rod = (id: string, x: number, z: number, len: number, d: number, turn: number, more: Partial<Piece> = {}): Piece => ({ id, stuff: 'branch-wood', shape: 'rod', mg: Math.round(600 * Math.PI * d * d / 4 * len * 1e6), water: 0, len, d0: d, d1: d, bend: 0.01, ends: ['broken', 'broken'], seed: 1, from: id, at: { on: 'ground', pose: { p: [x, land.h(x, z) + d / 2, z], q: [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)] } }, ...more });
const laid = [rod('f1', 2, 0, 1.25, 0.055, 0.4, { ends: ['broken', 'fork'] }), rod('f2', 2.5, 1.2, 1.28, 0.05, 1.2, { ends: ['broken', 'fork'] }), rod('b', -2, 1, 1.75, 0.045, 0.2)], start = () => makeWorld(land, hold, { seed: 1, opening: laid });

/** Somebody at the keys: looks from behind and above, points, turns, presses. Every Input is kept. */
class Sitter {
  kept: Input[] = []; i: Input = IDLE; who = person(() => this.i); constructor(readonly w: World, readonly d: Door) {}
  get p() { return this.w.isle.bodies.a.p; }
  step(more: Partial<Input> = {}) { const e: V3 = [this.p[0], this.p[1] + 2.2, this.p[2] - 2.5]; this.i = { ...IDLE, eye: e, ...more }; this.kept.push(this.i); this.who.step(this.d, DT); this.w.step(air); }
  at(p: V3, more: Partial<Input> = {}): Partial<Input> { const e: V3 = [this.p[0], this.p[1] + 2.2, this.p[2] - 2.5]; return { eye: e, way: [p[0] - e[0], p[1] - e[1], p[2] - e[2]], ...more }; }
  look(p: V3, s: number, more: Partial<Input> = {}) { for (let k = 0; k < s * STEPS; k++) this.step(this.at(p, more)); }
  press(p: V3, what: Input['press'], s = 1.5) { this.step(this.at(p, { press: what })); this.look(p, s); }
  go(x: number, z: number) { for (let k = 0; k < 600; k++) { const dx = x - this.p[0], dz = z - this.p[2], l = Math.hypot(dx, dz); if (l < 0.06) return; this.step({ yaw: Math.atan2(dx, dz), walk: [0, Math.min(1, l * 2)] }); } }
}
const g = (x: number, z: number): V3 => [x, land.h(x, z), z], now = (w: World) => w.save();
const w = start(), me = new Sitter(w, w.enter('a', BODIES.newcomer, [0, 0, 0])); let half = { tick: 0, text: '' };
for (const [id, p] of [['f1', g(-0.7, 1)], ['f2', g(0.7, 1)]] as const) {
  me.go(p[0], p[2] - 0.5); me.look(p, 59, { keep: true }); me.look(p, 0.1); const x = w.isle.pieces[id].at.pose.p; me.go(x[0], x[2] - 0.45); me.press(x, ['hand']);
  me.go(p[0], p[2] - 0.5); for (let k = 0; k < 26; k++) me.step(me.at(p, { tilt: 0.06 })); me.press(p, ['hand']); me.look(p, 7, { keep: true }); if (id === 'f2') half = { tick: w.isle.tick, text: now(w) }; me.look(p, 9, { keep: true }); me.press(p, ['let']);
}
{ const x = w.isle.pieces.b.at.pose.p; me.go(x[0], x[2] - 0.45); me.press(x, ['hand']); me.go(-0.7, 0.5); const t = endOf(w.isle.pieces.f1, 1), f: V3 = [t[0], t[1] - 0.05, t[2]]; for (let k = 0; k < 24; k++) me.step(me.at(f, { swing: Math.PI / 48 })); for (let k = 0; k < 14; k++) me.step(me.at(f, { tilt: 0.04 })); me.press(f, ['hand']); me.press(f, ['let'], 62); }
const no = frameStands(w.isle, land, hold) || gap(w.isle); check('by keys and pointing alone: a frame stands', !no, no || `${(w.isle.tick / STEPS).toFixed(0)} s, ${me.kept.length} inputs`);

{ const u = start(), d = u.enter('a', BODIES.newcomer, [0, 0, 0]); let k = 0; const p = person(() => me.kept[k]); for (; k < me.kept.length; k++) { p.step(d, DT); u.step(air); } check('1 the same inputs again: the same world, letter by letter', now(u) === now(w)); }
/** Lives a log anew as somebody else. */
const as = (from: World, by: string, to: string, make: () => World, at: V3) => { const u = make(), d = u.enter(to, BODIES.newcomer, at), p = played(from.log(), by); while (u.isle.tick < from.isle.tick) { p.step(d, DT); u.step(air); } return now(u).replaceAll(`"${to}"`, `"${by}"`).replaceAll(`hand:${to}"`, `hand:${by}"`); };
check('2 a person\'s log lived by another with an equal row: the same world but for the name', as(w, 'a', 'zz', start, [0, 0, 0]) === now(w));
{ const make = () => makeWorld(land, hold, { seed: 3, opening: opening(land, 0, 0, 3) }), u = make(), d = u.enter('a', BODIES.newcomer, [0, 0, 0]), s = script(); for (let t = 0; t < STEPS * 1500 && !s.done; t++) { s.step(d, DT); u.step(air); } const f = frameStands(u.isle, land, hold); check('2 and the script\'s, played by another', s.done && !f && as(u, 'a', 'zz', make, [0, 0, 0]) === now(u), f); }
{ const u = makeWorld(land, hold, half.text), d = u.enter('a', BODIES.newcomer, [9, 0, 9]), p = played(w.log(), 'a', half.tick); while (u.isle.tick < w.isle.tick) { p.step(d, DT); u.step(air); } const same = now(u) === now(w); check('3 opened again in the middle of treading in, and lived on: the same end', same); }

{ const u = start(), q = new Sitter(u, u.enter('a', BODIES.newcomer, [0, 0, 0])), p = g(0, 0.5), deep = () => Object.values(u.isle.holes)[0]?.deep ?? 0; q.look(p, 0.1); q.look(p, 0.1, { keep: true }); q.look(p, 10); const a = deep(); q.look(p, 0.1, { keep: true }); q.look(p, 3); const b = deep(); q.look(p, 2); check('4 half a hole: to dig on is still the chosen work', q.who.show.works[q.who.show.chosen]?.name === 'dig', q.who.show.works.map((w) => w.name).join()); check('4 a tap begins to dig, a tap stops', a > 0.05 && deep() === b && b < a + 0.01, `${a.toFixed(3)} m, then ${b.toFixed(3)}`);
  q.look(p, 5, { keep: true }); for (let k = 0; k < 20; k++) q.step({ yaw: Math.PI, walk: [0, 1] }); const c = deep(); q.look(g(0, -3), 3); check('4 walking off leaves the hole as deep as it was dug', c > b + 0.02 && c < 0.3 && deep() === c, `${c.toFixed(3)} m`);
  const x = u.isle.pieces.f1.at.pose.p; q.go(x[0], x[2] - 0.45); q.look(x, 0.2); const was = now(u).replace(/"tick":\d+/, ''); q.step(q.at(x, { keep: true })); check('4 no edge at hand: it says so, and nothing is changed', q.who.show.word?.why === 'needs-edge' && now(u).replace(/"tick":\d+/, '') === was, q.who.show.word?.why ?? 'nothing said'); }
// 5 leaves pointed into the gap between two ribs go over both; pointed past the last rib they go to the sand as anything would
{ const f = JSON.parse(readFileSync(new URL('./fixtures/isle/leaf-slides.json', import.meta.url), 'utf8')) as { pieces: Piece[] }, v = { pieces: f.pieces.filter((x) => x.shape === 'rod') } as unknown as View, leaf = f.pieces.find((x) => x.shape === 'bundle') as unknown as SeenPiece, eye: V3 = [-116.8, 3, -324], to = (x: number): V3 => [x - eye[0], 1.6 - eye[1], -326.6 - eye[2]];
  const mid = over(v, leaf, eye, to(-116.8), null), past = over(v, leaf, eye, to(-118.1), null); check('5 leaves between two ribs: offered there, half way between', !!mid?.id && Math.abs(mid.p[0] + 116.8) < 0.06, mid ? `${mid.id} ${mid.p.map((q) => q.toFixed(2)).join()}` : 'nothing'); check('5 beside them all: not drawn to them', past === null); }
end();
