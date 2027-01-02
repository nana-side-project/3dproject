// What a hand may know beforehand. `feel` gives the same answer, place and touches as `set` then does, and never a word of whether it will hold;
// every touch it tells of is a true one; the view holds only what eyes could tell.
import { mulberry32 } from '../src/core/math';
import { makeWorld, hold, opening } from '../src/isle';
import type { Act, Piece } from '../src/isle/types';
import { BODIES } from '../src/actors/bodies';
import { beach, bench, into, leanTo } from './isle-bench';
import { spin } from '../src/isle/vec';
import { anyAct, between, check, end, endOf, flat, rod, sky, turn, wander } from './isle-kit';

const ONLY = new Set(['ok', 'took', 'id', 'why', 'by', 'pose', 'touches']), tells = new Set<string>(), land = flat();
let differs = '', sets = 0, n = 0;
for (let s = 1; s <= 10; s++) {
  const R = mulberry32(50 + s), w = makeWorld(land, hold, { seed: s, opening: opening(land, 0, 0) }), d = w.enter('a', BODIES.newcomer, [0, 0, 0]);
  for (let k = 0; k < 2500; k++) {
    const a: Act = anyAct(d, R), f = d.feel(a), before = d.view(), r = d.ask(a); n++;
    for (const key of Object.keys(f)) if (!ONLY.has(key)) tells.add(key); for (const t of f.touches ?? []) for (const key of Object.keys(t)) if (key !== 'p' && key !== 'what') tells.add(`touches.${key}`);
    const { pose, touches: _t, ...plain } = f; if (JSON.stringify(Object.entries(plain).sort()) !== JSON.stringify(Object.entries(r).sort())) differs ||= `${JSON.stringify(a)}: felt ${JSON.stringify(plain)}, asked ${JSON.stringify(r)}`;
    for (let t = 0, till = Math.max(41, (r.ok ? r.took : 0) * 20 + 21); t < till; t++) { d.drive({ go: 0, pace: 0, keep: true }); w.step(sky()); if (!d.view().me.doing && t > 40) break; }   // (a post goes into its hole in six seconds: so long as the answer says, it is waited for)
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
/* a rough hand: every end it offers is up to `err` off in each of three ways (two ends, so up to 1.7 x err each), 100 goes at each */
{ const R = mulberry32(5), e = (k: number) => (R() * 2 - 1) * k, want = { 'lies on the sand at two places': [100, 99, 98], 'a post in its hole': [100, 99, 90], 'a pole from a fork to the sand': [99, 98, 88], 'a pole in two forks': [99, 98, 88], 'a rib from the pole to the sand': [98, 97, 65] } as Record<string, number[]>;
  [0.01, 0.03, 0.06].forEach((err, level) => {
    const hit: Record<string, number> = {}, yes = (k: string, v: boolean | undefined) => { hit[k] = (hit[k] ?? 0) + +!!v; };
    for (let i = 0; i < 100; i++) {
      const b = bench(beach), held = (id: string, len: number, d: number, bend: number, ends: Piece['ends'] = ['broken', 'broken']) => rod(id, [0, 0, 0], [len, 0, 0], d, { bend, ends, at: { on: 'held', pose: between([0, 0, 0], [1, 0, 0]) } }), h = beach.h;
      { const L = 1 + R() * 1.5, a = R() * 6.28, x = 3 + Math.cos(a) * L, z = Math.sin(a) * L; yes('lies on the sand at two places', (b.set(held('lie', L, 0.06, R() * 0.05), between([3, h(3, 0) + 0.04 + e(err), 0], [x, h(x, z) + 0.04 + e(err), z]))?.length ?? 0) >= 2); }
      const tips = [0, 1.4].map((z, k) => { b.dig(0, z, 0.35); const p = held(`p${k}`, 1.25, 0.06, R() * 0.03, ['broken', 'fork']), y = h(0, z), w = between([e(err), y + e(err), z + e(err)], [e(err), y + 1.25, z + e(err)]); yes('a post in its hole', b.set(p, { p: w.p, q: spin(w.q, [0, Math.PI / 2 + (k ? R() * 6 : e(0.4)), 0]) })?.some((t) => t.kind === 'earth')); return endOf(p, 1); }); b.tread();
      const pole = held('pole', 1.75, 0.05, R() * 0.04), a: readonly [number, number, number] = [tips[0][0] + e(err), tips[0][1] - 0.06 + e(err), -0.17 + e(err)], turned = 0.15 + R() * 0.2, run = 1.27, gx = a[0] + Math.sin(turned) * run, gz = a[2] + Math.cos(turned) * run;
      { const t = b.set(pole, between(a, [gx, h(gx, gz) + 0.03 + e(err), gz])); yes('a pole from a fork to the sand', t?.some((v) => v.kind === 'fork') && t.some((v) => v.with === 'ground')); }
      yes('a pole in two forks', b.set(pole, between(a, [tips[1][0] + e(err), tips[1][1] - 0.06 + e(err), 1.57 + e(err)]))?.filter((v) => v.kind === 'fork').length === 2);
      const z = 0.3 + R() * 0.8, t = b.set(held('rib', 1.4, 0.03, R() * 0.05), between([1 + e(err), h(1, z) + 0.02 + e(err), z + e(err)], [-0.08 + e(err), h(0, z) + 0.98 + e(err), z + e(err)])); yes('a rib from the pole to the sand', t?.some((v) => v.with === 'pole') && t.some((v) => v.with === 'ground'));
      if (into(b.pieces).by > 0.011) yes('IN ONE ANOTHER', true);
    }
    for (const [k, l] of Object.entries(want)) { const n = hit[k] / (k === 'a post in its hole' ? 2 : 1); check(`${(err * 100).toFixed(0)} cm off: ${k}`, n >= l[level], `${n} of 100`); } check(`${(err * 100).toFixed(0)} cm off: none goes into another by more than a centimetre`, !hit['IN ONE ANOTHER'], `${hit['IN ONE ANOTHER'] ?? 0}`);
  });
  { const l = leanTo({ press: true, err: 0.02 }); check('a whole lean-to set so: every piece found what it was offered to', !l.few.length, l.few.join('; ')); }
  { // a place anywhere about a frame: what it says is always true, and asked again there it stays
    const l = leanTo({ press: true, rows: 0 }).b; let n = 0, none = 0, air = 0, deep = 0, under = 0, other = 0;
    for (let i = 0; i < 1500; i++) { const L = 0.6 + R() * 1.9, x = rod('x', [0, 0, 0], [L, 0, 0], 0.02 + R() * 0.05, { bend: R() * 0.05, ends: ['broken', R() < 0.3 ? 'fork' : 'broken'] }), a = R() * 6.28, up = (R() - 0.5) * 2.4, px = -0.3 + R() * 1.8, pz = -0.5 + R() * 2.4, py = R() < 0.5 ? beach.h(px, pz) : 1.6 + R() * 1.2, g = hold.lay(x, between([px, py, pz], [px + Math.cos(a) * Math.cos(up) * L, py + Math.sin(up) * L, pz + Math.sin(a) * Math.cos(up) * L]), l.pieces, [], beach); n++; if (!g) { none++; continue; }
      const y = { ...x, at: { ...x.at, pose: g.pose } }; if (!g.touches.length) air++; if (([0, 1] as const).some((e) => { const p = endOf(y, e); return p[1] < beach.h(p[0], p[2]) - 0.01; })) under++; const was = into(l.pieces).by; if (into([...l.pieces, y]).by > Math.max(was, 0.011)) deep++; const again = hold.lay(x, g.pose, l.pieces, [], beach); if (!again || Math.hypot(...again.pose.p.map((v, k) => v - g.pose.p[k])) > 0.05) other++; }
    check('anywhere about a frame: never without a touch, never in the ground, never in another stick', !air && !under && !deep, `${n} places, ${none} none near; no touch ${air}, in the ground ${under}, in another ${deep}`); check('and asked again there it stays within 5 cm', other < (n - none) * 0.03, `${other} do not`); }
}
end();
