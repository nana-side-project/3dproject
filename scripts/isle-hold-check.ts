// What holds and what falls: pieces and joints in, numbers out (world-build.md 5.3). Known cases, each from a sum made before (craft-trial/hold.mjs,
// judge-trial/frame.mjs, check-trial/lean.mjs); how they should order; and that neither the numbering nor the place on the island matters.
import { readFileSync } from 'node:fs';
import { hold } from '../src/isle';
import type { Joint, Piece } from '../src/isle/types';
import { into, leanTo, bench } from './isle-bench';
import { onFace } from '../src/isle/hold';
import { slump } from '../src/isle/fall';
import { between, check, end, endOf, flat, frame, joint, rod, sky } from './isle-kit';

const DIRS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * Math.PI / 4);
/** Who falls in this wind, from the worst side. */
const falls = (f: { pieces: Piece[]; joints: Joint[] }, wind = 0) => { const s = new Set<string>(); for (const a of wind ? DIRS : [0]) for (const id of hold.settle(f.pieces, f.joints, sky(wind, a)).free) s.add(id); return [...s].sort(); };
/** The least wind it falls in, m/s (80: none). */
const limit = (f: { pieces: Piece[]; joints: Joint[] }) => { let lo = 0, hi = 80; if (falls(f, 0).length) return 0; if (!falls(f, 80).length) return 80; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (falls(f, m).length) hi = m; else lo = m; } return hi; };
const says = (l: string[]) => (l.length ? `falls: ${l.join(', ')}` : 'stands');

{ const p = rod('log', [-1, 0.05, 0], [1, 0.05, 0], 0.1), f = { pieces: [p], joints: [joint('a', 'rest', 'log', 'ground', [-0.9, 0, 0]), joint('b', 'rest', 'log', 'ground', [0.9, 0, 0])] }; check('a log lying on the sand lies, in 10 m/s too', !falls(f).length && !falls(f, 10).length, says(falls(f, 10))); }
check('what touches nothing falls', falls({ pieces: [rod('a', [0, 1, 0], [1, 1, 0], 0.05)], joints: [] }).join() === 'a');
{ const f = { pieces: [rod('stick', [0, 0, 0], [0, 1.3, 0], 0.06)], joints: [joint('a', 'rest', 'stick', 'ground', [0, 0, 0])] }; check('a stick of 1.3 m stood on its end falls in still air', falls(f).join() === 'stick', says(falls(f))); }
{ const f = { pieces: [rod('stone', [-0.1, 0.075, 0], [0.1, 0.075, 0], 0.15, { stuff: 'stone', shape: 'stone', d0: 0.2, d1: 0.15, mg: 14e6 })], joints: [joint('a', 'rest', 'stone', 'ground', [0, 0, 0])] }; check('a stone stands', !falls(f).length, says(falls(f))); }
{ const f = frame({ tight: 0 }); check('posts in holes that were not trodden in: down in still air', falls(f).length > 0, says(falls(f))); }
{ const f = frame({ one: true }); check('a pole on one post: the pole falls in still air', falls(f).includes('beam'), says(falls(f))); }
{ const f = frame(); check('two forked posts 35 cm deep and a pole: stand in still air, and in 8 m/s from eight sides', !falls(f).length && !falls(f, 8).length, says(falls(f, 8))); }
{ const l = [0.15, 0.2, 0.35].map((deep) => limit(frame({ deep }))); check('deeper holds more', l[0] > 0 && l[0] < l[1] && l[1] < l[2], `falls at ${l.map((v) => v.toFixed(0)).join(', ')} m/s for 15, 20, 35 cm (the sums said about 11, 16, 33)`); check('and no frame of sticks stands in everything', l[2] < 60, `${l[2].toFixed(0)} m/s`); }
{ const a = frame({ deep: 0.2 }), b = frame({ deep: 0.2, order: (l) => [...l].reverse() }), other = (s: string) => `z${9 - s.length}${s}`; const c = { pieces: a.pieces.map((p) => ({ ...p, id: other(p.id) })), joints: a.joints.map((j) => ({ ...j, id: `q${j.id}`, a: other(j.a), b: a.pieces.some((p) => p.id === j.b) ? other(j.b) : j.b })) };
  const l = [a, b, c].map(limit); check('the order and the names of the pieces do not matter', l[0] > 0 && l[0] < 80 && l.every((v) => Math.abs(v - l[0]) < 1e-6), l.map((v) => v.toFixed(2)).join(', ')); }
{ const a = frame({ deep: 0.2 }), far = (v: readonly number[]) => [v[0] - 111, v[1] + 1.6, v[2] - 332] as const, b = { pieces: a.pieces.map((p) => ({ ...p, at: { ...p.at, pose: { ...p.at.pose, p: far(p.at.pose.p) } } })), joints: a.joints.map((j) => ({ ...j, p: far(j.p) })) }, l = [limit(a), limit(b)]; check('nor where on the island it is', l[0] > 0 && l[0] < 80 && Math.abs(l[0] - l[1]) < 0.5, l.map((v) => v.toFixed(2)).join(', ')); }
{ const f = frame(), before = JSON.stringify(f); hold.settle(f.pieces, f.joints, sky(8)); check('asking changes nothing', JSON.stringify(f) === before); }

/* where it falls to */
{ const land = flat({ h: 1.6 }), p = rod('p', [0, 2.4, 0], [1.2, 2.9, 0], 0.05), got = hold.fall([p], [], land).p; const q = got && { ...p, at: { ...p.at, pose: got.pose } }, off = q ? [0, 1].map((e) => endOf(q, e as 0 | 1)[1] - 1.6 - 0.025) : [];
  check('what falls comes to lie on the sand, with both ends', !!got && got.ticks > 0 && got.ticks < 60 && off.every((v) => Math.abs(v) < 0.02), got ? off.map((v) => v.toFixed(3)).join(', ') : 'nothing is said of it'); }

/* where it is laid */
{ const land = flat(), low = rod('low', [-1, 0.05, 0], [1, 0.05, 0], 0.1), x = rod('x', [0, 0, 0], [1, 0, 0], 0.05, { at: { on: 'held', pose: between([0, 0, 0], [1, 0, 0]) } });
  const at = (y: number) => hold.lay(x, between([0, y, -0.5], [0, y, 0.5]), [low], [], land);
  const ok = at(0.18), on = ok?.touches.find((t) => t.with === 'low'); check('laid 5 cm over a log it goes down to it', !!ok && !!on && Math.abs(on.p[1] - 0.1) < 0.011, ok ? `touches ${ok.touches.map((t) => t.with).join(', ')} at ${ok.touches.map((t) => t.p[1].toFixed(3)).join(', ')}` : 'no place');
  check('half a metre up in the air there is no place', at(0.7) === null); }
/* a whole lean-to, set by a hand that misses by 2 cm; on a sloping, rippled beach */
{ const G = (o: Parameters<typeof leanTo>[0]) => { const l = leanTo({ err: 0.02, ...o }); return { l, still: l.b.would(), back: l.b.gust(Math.PI / 2), mouth: l.b.gust(-Math.PI / 2) }; }, say = (g: ReturnType<typeof G>) => `${g.still.length ? `falls in still air: ${g.still.join(', ')}` : 'stands'}; first goes at ${g.back.toFixed(0)} m/s on its back, ${g.mouth.toFixed(0)} into its mouth`;
  const pressed = G({ press: true, h: 0.7, run: 1.3, tilt: 0.42 }), bare = G({ press: true, rows: 0 }), tied = G({ press: true, rows: 0, tie: true }), steep = G({ press: true, h: 0.95, run: 0.6 });
  check('ribs pressed into the sand, leaves on them: stands, and a wind into its mouth takes it sooner than one on its back', !pressed.still.length && pressed.mouth > 2 && pressed.mouth < pressed.back, say(pressed));
  check('what goes first in it are leaves: the frame stays', (() => { const f = pressed.l.b.would(sky(pressed.mouth + 0.5, -Math.PI / 2)); return f.length > 0 && f.every((id) => id[0] === 'l'); })()); check('ribs tied to the pole hold more', tied.mouth > bare.mouth + 2, `${say(bare)}. Tied: ${say(tied)}`);
  check('on a slope of 57 degrees leaves do not stay', steep.still.some((id) => id[0] === 'l'), say(steep));
  const off = G({ press: true, rows: 0 }).l; off.b.pieces.splice(off.b.pieces.indexOf(off.posts[1]), 1); check('one post taken away: the pole comes down', off.b.would().includes('pole')); }
/* wind along the ridge: it draws the roof up, it does not hold it down (it once did: whole huts stood in 26 m/s at the work) */
{ const s = Array.from({ length: 201 }, (_, i) => i / 100 - 1), jump = Math.max(...s.slice(1).map((v, i) => Math.abs(onFace(v) - onFace(s[i])))); check('a face is pushed from in front, drawn up from behind and along it, and never by a jump', onFace(1) > 0.5 && onFace(0) < -0.3 && onFace(0.17) < 0 && onFace(-0.17) < 0 && onFace(-1) < -0.5 && jump < 0.05, `front ${onFace(1).toFixed(2)}, along ${onFace(0).toFixed(2)}, behind ${onFace(-1).toFixed(2)}, jump ${jump.toFixed(3)}`);
  const l = leanTo({ err: 0.02, press: true, h: 0.7, run: 1.3, tilt: 0.42 }), at = [0, Math.PI].map((a) => l.b.gust(a)), gone = [0, Math.PI].map((a) => l.b.would(sky(26, a)).filter((id) => id[0] === 'l').length); check('a storm along the ridge takes leaves', at.every((v) => v < 26) && gone.every((n) => n > 0), `first goes at ${at.map((v) => v.toFixed(0)).join(' and ')} m/s; in 26 m/s ${gone.join(' and ')} leaves`); }
/* and when it comes down */
for (const [what, o, w] of [['leaves off a steep roof', { press: true, h: 0.95, run: 0.6 }, 0], ['a shallow one in a blow of 14 m/s', { press: true, deep: 0.15 }, 14], ['resting ribs in 20 m/s', {}, 20]] as const) {
  const l = leanTo({ err: 0.02, ...o }), n = l.b.pieces.length, t = l.b.letGo(sky(w, -Math.PI / 2)), deep = into(l.b.pieces);
  check(`${what}: it falls, and comes to rest in a few goes`, t.length > 0 && t.length < 7 && t[t.length - 1][0] !== 'again and again' && !l.b.would(sky(w, -Math.PI / 2)).length, t.map((g) => g.length).join(', then ')); check('   nothing is lost and no stick lies in another', l.b.pieces.length === n && deep.by < 0.015, `${(deep.by * 100).toFixed(1)} cm ${deep.who}`);
}
{ const land = flat(), log = rod('log', [-1, 0.06, 0], [1, 0.06, 0], 0.12, { at: { on: 'ground', pose: between([-1, 0.06, 0], [1, 0.06, 0]) } }), b = bench(land); b.pieces.push(log); const x = rod('x', [0, 0, 0], [1, 0, 0], 0.05); b.set(x, between([0, 0.14, -0.5], [0, 0.14, 0.5])); b.letGo(); const on = x.at.pose, got = slump([{ ...x, at: { on: 'ground', pose: on } }], [], land).x; check('the log under a stick is taken: the stick comes down', !!got && got.pose.p[1] < on.p[1] && Math.abs(got.pose.p[1] - 0.025) < 0.02, got ? `${on.p[1]} to ${got.pose.p[1]}` : 'it stays in the air'); }
/* leaves that slide off take nothing with them that stands: a lean-to as it was once built by hand, a bundle on it that lies on the edge of one rib (it once brought all down, in some winds, with no joint giving way) */
{ const f = JSON.parse(readFileSync(new URL('./fixtures/isle/leaf-slides.json', import.meta.url), 'utf8')) as { pieces: Piece[]; joints: Joint[] }, went = new Set<string>(); for (const v of [1, 2, 3, 4, 5]) for (const a of DIRS) for (const id of hold.settle(f.pieces, f.joints, sky(v, a)).free) went.add(id);
  check('a bundle that slides off a rib brings down no stick, in 1 to 5 m/s from eight sides', went.has('p76') && f.pieces.every((x) => x.shape === 'bundle' || !went.has(x.id)), [...went].join(', ')); }
end();
