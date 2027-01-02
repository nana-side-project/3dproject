// What lies on the beach at the first opening, once, from the seed (redesign/world/trial.md 2): the beach's own logs where they lie, 60 branches
// fallen at the edge of the wood and along the tide line, 24 bundles of fallen leaves, a broken shell and a stone with an edge, one coil of cord.
// After that nothing comes. A stock that has not wood enough for a frame is laid anew from the next number.
import type { End, Land, Piece, V3 } from './types';
import { between, chance } from './chance';
import { bow } from './core';
import { between as gap, lying, mm } from './turns';
import { STUFF, volume } from './stuff';

const FAR = 35, BRANCHES = 60, LEAVES = 24, KEEP = 1.2;   // m, pieces, pieces, m kept free about the middle
/** Places of a kind, tried in order: true of this spot. */
type Spot = (x: number, z: number) => boolean;
const round8 = (x: number, z: number, r: number, f: (x: number, z: number) => boolean) => { for (let k = 0; k < 8; k++) if (f(x + Math.sin(k * Math.PI / 4) * r, z + Math.cos(k * Math.PI / 4) * r)) return true; return false; };

function lay(land: Land, cx: number, cz: number, seed: number): Piece[] {
  const out: Piece[] = [], dry: Spot = (x, z) => land.water(x, z) <= 0 && !round8(x, z, 0.5, (a, b) => land.water(a, b) > 0), R = (id: string, what: string, n = 0) => chance(seed, id, what, n);
  const wood: Spot = (x, z) => land.soft(x, z) > 0.3 && round8(x, z, 3, (a, b) => land.water(a, b) <= 0 && land.soft(a, b) < 0.45), tide: Spot = (x, z) => round8(x, z, 3.5, (a, b) => land.water(a, b) > 0), any: Spot = () => true,
    strand: Spot = (x, z) => land.soft(x, z) > 0.8 && !round8(x, z, 3, (a, b) => land.water(a, b) > 0) && round8(x, z, 9, (a, b) => land.water(a, b) > 0);   // (dry sand above the surf: what lies there is seen)
  const put = (x: Piece, pose: Piece['at']['pose']) => { x.at = { on: 'ground', pose }; out.push(x); };
  /** The first free place of these kinds within r, and how it lies there. The farther from the middle the seldomer: what is carried is carried back. */
  const place = (x: Piece, kinds: Spot[], r: number, least = KEEP) => {
    for (const kind of [...kinds, any]) for (let n = 0; n < 1500; n++) {
      const a = R(x.id, 'way', n) * 2 * Math.PI, d = least + ((kind === any ? Math.min(r, 10) : r) - least) * Math.sqrt(R(x.id, 'far', n)), px = cx + Math.sin(a) * d, pz = cz + Math.cos(a) * d; if (R(x.id, 'keep', n) > 1.6 - d / 25 || !dry(px, pz) || !kind(px, pz)) continue;
      const pose = lying(land, x, px, pz, R(x.id, 'turn', n) * 2 * Math.PI), u = x.len / 2; if (land.blocks(px, pz, u, pose.p[1] - 0.2, pose.p[1] + 0.3, 0) || out.some((y) => y.shape !== 'cord' && Math.hypot(y.at.pose.p[0] - px, y.at.pose.p[2] - pz) < (y.len + x.len) / 2 + 0.1 && gap(x, y, pose).gap < 0.03 + bow(x) + bow(y))) continue; return put(x, pose);
    }
  };
  const rod = (id: string, stuff: string, from: string, len: number, d0: number, d1: number, ends: readonly [End, End], bend: number): Piece => ({ id, stuff, shape: 'rod', mg: Math.round(STUFF[stuff].kgM3 * volume(len, d0, d1) * 1e6), water: 0, len: mm(len), d0: mm(d0), d1: mm(d1), bend: mm(bend), ends, seed: Math.floor(R(id, 'looks') * 1e6), from, at: { on: 'ground', pose: { p: [0, 0, 0], q: [0, 0, 0, 1] } } });
  const flat = (id: string, stuff: string, shape: Piece['shape'], from: string, size: V3, mg: number, more: Partial<Piece> = {}): Piece => ({ ...rod(id, stuff, from, size[0], size[1], size[2], ['raw', 'raw'], 0), shape, mg: Math.round(mg), ...more });

  for (const [i, l] of [...(land.logs?.(cx, cz, FAR) ?? [])].sort((a, b) => a.x - b.x || a.z - b.z).entries()) { const x = rod(`p${i + 1}`, 'drift-wood', `drift@${l.x.toFixed(1)},${l.z.toFixed(1)}`, l.len, l.d0, l.d1, ['root', 'broken'], 0.02); put(x, lying(land, x, l.x, l.z, l.turn)); }
  let n = out.length; const next = () => `p${++n}`;
  // (what gives the hand its start lies nearest, and is laid first, so that it finds room)
  const cord = flat(next(), 'cord', 'cord', 'given', [12, 0.006, 0.006], STUFF.cord.kgM3 * volume(12, 0.006, 0.006) * 1e6); put(cord, { p: [mm(cx + 1.3), mm(land.h(cx + 1.3, cz + 0.9) + 0.003), mm(cz + 0.9)], q: [0, 0, 0, 1] });
  place(flat(next(), 'shell', 'plate', 'shore', [0.11, 0.08, 0.012], 130e3 + 60e3 * R('shell', 'size'), { edge: 0.5 }), [strand], 12, 3); place(flat(next(), 'stone', 'stone', 'shore', [0.15, 0.09, 0.05], 900e3 + 500e3 * R('stone', 'size'), { edge: 1 }), [strand], 14, 4);
  for (let k = 0; k < BRANCHES; k++) {
    const id = next(), fork = R(id, 'fork') < 1 / 6, len = fork ? between(1, 1.7, R(id, 'long')) : between(0.6, 2.5, R(id, 'long') ** 1.25), d0 = fork ? between(0.042, 0.066, R(id, 'thick')) : Math.max(0.02, Math.min(0.07, len * 0.021 * between(0.65, 1.5, R(id, 'thick')) + 0.006));
    place(rod(id, 'branch-wood', `branch${k + 1}`, len, d0, d0 * between(0.6, 0.85, R(id, 'thin')), ['broken', fork ? 'fork' : 'broken'], between(0, 0.06, R(id, 'crook') ** 2)), R(id, 'where') < 0.6 ? [wood, tide] : [tide, wood], 30);
  }
  for (let k = 0; k < LEAVES; k++) { const id = next(), m = between(0.85, 1.15, R(id, 'size')); place(flat(id, 'pandan-leaf', 'bundle', `leaves${k + 1}`, [0.6, 0.5, 0.04], 1e6 * m), [wood], 30, 4); }
  return out;
}
/** Three forks that a hand can lay a pole into, two poles long enough, and both edges. */
const enough = (l: readonly Piece[]) => l.filter((x) => x.ends[1] === 'fork' && x.len >= 1.15 && x.len <= 1.35).length >= 3 && l.filter((x) => x.stuff === 'branch-wood' && x.ends[1] !== 'fork' && x.len > 1.6 && x.d0 <= 0.07).length >= 2 && l.filter((x) => x.edge).length === 2;
export function opening(land: Land, x: number, z: number, seed = 1): Piece[] { for (let k = 0; ; k++) { const l = lay(land, x, z, seed + k * 1000); if (enough(l) || k > 40) return l; } }
