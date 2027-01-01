// What a hand may know beforehand. `feel` gives the same answer, place and touches as `set` then does, and never a word of whether it will hold;
// every touch it tells of is a true one; the view holds only what eyes could tell.
import { mulberry32 } from '../src/core/math';
import { makeWorld, hold, opening } from '../src/isle';
import type { Act, Piece } from '../src/isle/types';
import { BODIES } from '../src/actors/bodies';
import { anyAct, between, check, end, flat, rod, sky, turn, wander } from './isle-kit';

const ONLY = new Set(['ok', 'took', 'id', 'why', 'by', 'pose', 'touches']), tells = new Set<string>(), land = flat();
let differs = '', sets = 0, n = 0;
for (let s = 1; s <= 4; s++) {
  const R = mulberry32(50 + s), w = makeWorld(land, hold, { seed: s, opening: opening(land, 0, 0) }), d = w.enter('a', BODIES.newcomer, [0, 0, 0]);
  for (let k = 0; k < 2500; k++) {
    const a: Act = anyAct(d, R), f = d.feel(a), before = d.view(), r = d.ask(a); n++;
    for (const key of Object.keys(f)) if (!ONLY.has(key)) tells.add(key); for (const t of f.touches ?? []) for (const key of Object.keys(t)) if (key !== 'p' && key !== 'what') tells.add(`touches.${key}`);
    const { pose, touches: _t, ...plain } = f; if (JSON.stringify(Object.entries(plain).sort()) !== JSON.stringify(Object.entries(r).sort())) differs ||= `${JSON.stringify(a)}: felt ${JSON.stringify(plain)}, asked ${JSON.stringify(r)}`;
    for (let t = 0; t < 41; t++) { d.drive({ go: 0, pace: 0, keep: true }); w.step(sky()); }
    if (a.do === 'set' && r.ok) { sets++; const x = d.view().pieces.find((p) => p.id === before.me.hold)!; if (JSON.stringify(x.at.pose) !== JSON.stringify(pose)) differs ||= `set lies at ${JSON.stringify(x.at.pose.p)}, felt ${JSON.stringify(pose?.p)}`; }
    if (R() < 0.2) for (let t = 0, go = wander(d, R); t < 30; t++) { d.drive({ go, pace: 1, keep: false }); w.step(sky()); }
  }
}
check(`of ${n} acts felt and then asked none differs, ${sets} set among them`, !differs && sets > 50, differs);
check('it tells of nothing but the answer, the place and what it touches', !tells.size, [...tells].join(', '));
{ // a true touch: on the thing's skin and on the other's, within 1 cm
  const low = rod('low', [-1, 0.05, 0.4], [1, 0.05, 0.4], 0.1, { at: { on: 'ground', pose: between([-1, 0.05, 0.4], [1, 0.05, 0.4]) } }), x = rod('x', [-0.5, 0.025, 0.15], [0.5, 0.025, 0.15], 0.05), w = makeWorld(land, hold, { seed: 1, opening: [low, x] }), d = w.enter('a', BODIES.newcomer, [0, 0, -0.1]);
  d.ask({ do: 'take', id: 'x' }); for (let t = 0; t < 41; t++) { d.drive({ go: 0, pace: 0, keep: true }); w.step(sky()); }
  const skin = (p: readonly number[], q: Piece, pose: Piece['at']['pose']) => { const u = turn(pose.q, [1, 0, 0]), v = [0, 1, 2].map((i) => p[i] - pose.p[i]), s = Math.max(-q.len / 2, Math.min(q.len / 2, v[0] * u[0] + v[1] * u[1] + v[2] * u[2])); return Math.abs(Math.hypot(...v.map((c, i) => c - u[i] * s)) - q.d0 / 2); };
  let untrue = '', got = 0; for (const y of [0.1, 0.13, 0.16, 0.2]) for (const z of [0.2, 0.35, 0.45]) { const f = d.feel({ do: 'set', pose: between([0, y, z - 0.4], [0, y - 0.05, z + 0.6]) }); if (!f.ok) continue; got++; for (const t of f.touches!) { const off = Math.max(skin(t.p, x, f.pose!), t.what === 'ground' ? Math.abs(t.p[1]) : skin(t.p, low, low.at.pose)); if (off > 0.01) untrue ||= `${t.what}, ${(off * 100).toFixed(1)} cm off`; } }
  check(`each touch told of is a true one (${got} places)`, got > 3 && !untrue, untrue);
  check('a place in the air is no place', !d.feel({ do: 'set', pose: between([-0.5, 0.8, 0.3], [0.5, 0.8, 0.3]) }).ok);
}
{ // the view
  const w = makeWorld(land, hold, { seed: 1, opening: opening(land, 0, 0) }), d = w.enter('a', BODIES.newcomer, [0, 0, 0]), v = d.view(), P = new Set(['id', 'stuff', 'shape', 'len', 'd0', 'd1', 'bend', 'ends', 'edge', 'cut', 'at', 'heft']), J = new Set(['id', 'kind', 'a', 'b', 'p', 'tight', 'gave']);
  const more = [...v.pieces.flatMap((p) => Object.keys(p).filter((k) => !P.has(k))), ...v.joints.flatMap((j) => Object.keys(j).filter((k) => !J.has(k)))]; check('the view tells no weight in numbers, no water, no use of a joint', !more.length, [...new Set(more)].join(', '));
  check('felt comes in fifths', Object.values(v.me.felt).every((f) => Math.abs(f * 5 - Math.round(f * 5)) < 1e-9)); (v as any).me.p = [99, 0, 99]; (v.pieces as any)[0].len = 99; check('to write on a view changes nothing', d.view().me.p[0] === 0 && d.view().pieces[0].len !== 99);
}
end();
