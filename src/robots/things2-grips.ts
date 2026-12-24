// Look 2: where hands take hold of the residents' things (docs/proposals/look-acting/DESIGN.md 1.2, 1.7, 5.5) and which
// model stands for each kind of thing that is carried. In the space of the model as it is drawn, which is that of today's
// shape of it. Points are on the skin of the made models: tools/lab/grips.mjs measures how far off each is.
// The pieces of the hut, the house, the pier and the raft (a plank in the hand is one) have theirs with their own drawing.
import type { Fit } from './things2';
type V3 = { x: number; y: number; z: number };
/** As robots/acting/types.ts has it. p: on the thing's skin; along: the way it runs there; out: from the palm into the thing;
 *  r: half its thickness there (m). */
export interface Grip { p: V3; along: V3; out: V3; r: number; as: 'bar' | 'edge' | 'under' | 'rim' | 'pinch' }
/** grip_l: the hand on the side of +x (the resident looks along +z), or the lower one on an upright thing; grip_r: the other;
 *  none: a thing for one hand. at_work: what must land on the mark, of a tool. */
export interface Grips { grip_l: Grip; grip_r?: Grip; at_work?: V3 }
const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
/** Lying along x, held from below at two places. */
const lying = (x: number, yl: number, yr: number, zl: number, zr: number, r: number): Grips => ({ grip_l: { p: v(x, yl, zl), along: v(1, 0, 0), out: v(0, 1, 0), r, as: 'under' }, grip_r: { p: v(-x, yr, zr), along: v(-1, 0, 0), out: v(0, 1, 0), r, as: 'under' } });
/** Along y (a bundle, a log), held round from behind at two heights. */
const upright = (y: number, zl: number, zr: number, r: number): Grips => { const g = (s: number, z: number): Grip => ({ p: v(0, s * y, z), along: v(0, 1, 0), out: v(0, 0, 1), r, as: 'bar' }); return { grip_l: g(-1, zl), grip_r: g(1, zr) }; };
/** Between two hands, from its sides, a little from below. */
const sides = (xl: number, xr: number, y: number, r: number, as: Grip['as'] = 'under'): Grips => { const g = (s: number, x: number): Grip => ({ p: v(x, y, 0), along: v(0, 1, 0), out: v(-s, 0, 0), r, as }); return { grip_l: g(1, xl), grip_r: g(-1, xr) }; };
/** Between finger and thumb, from above. */
const pinch = (y: number, r: number): Grips => ({ grip_l: { p: v(0, y, 0), along: v(1, 0, 0), out: v(0, -1, 0), r, as: 'pinch' } });
/** A coil lying flat: by its cord on the near side (z), from above. */
const coil = (z: number, y: number, r: number): Grips => ({ grip_l: { p: v(0, y, z), along: v(1, 0, 0), out: v(0, -1, 0), r, as: 'pinch' } });
/** A tool: its handle along z, the head toward +z (today's tools have it so), held from the side away from the edge. */
const tool = (z1: number, z2: number | null, y: number, r: number, work: V3): Grips => { const g = (z: number): Grip => ({ p: v(0, y, z), along: v(0, 0, 1), out: v(0, 1, 0), r, as: 'bar' }); return { grip_l: g(z1), ...(z2 === null ? {} : { grip_r: g(z2) }), at_work: work }; };

/** By the model's name and state. */
export const GRIPS: Record<string, Grips> = {
  maruta: lying(0.2, -0.034, -0.043, 0.009, 0.027, 0.034), 'takigi/bundle': lying(0.15, 0.019, 0.019, 0, 0, 0.06), 'takigi/log': upright(0.16, -0.055, -0.042, 0.06), 'ita/board': lying(0.15, -0.03, -0.03, 0, 0, 0.03),
  'takezao/store': lying(0.27, 0.023, 0.025, -0.007, -0.009, 0.055), 'takezao/yard': lying(0.36, 0.012, 0.012, 0, 0, 0.06), 'ashi/reed': lying(0.2, 0.016, 0.015, 0, 0, 0.08), 'ashi/thatch': upright(0.15, -0.092, -0.105, 0.09),
  ishi: sides(0.124, -0.131, -0.01, 0.06), ishigaki: sides(0.195, -0.21, -0.03, 0.06), 'coconut/whole': sides(0.141, -0.147, -0.01, 0.06), 'coconut/find': sides(0.12, -0.118, -0.02, 0.06), 'hyochaku/pumice': sides(0.087, -0.093, -0.015, 0.06), 'hyochaku/seabean': sides(0.08, -0.08, 0, 0.05),
  'hyochaku/bone': upright(0.05, -0.042, -0.035, 0.03), 'sekkai/stone': sides(0.144, -0.165, 0.1, 0.06), 'sekkai/milk': sides(0.098, -0.098, 0.07, 0.05), 'tsuchi/lump': sides(0.215, -0.215, 0.03, 0.06),
  'tsubo/green': sides(0.168, -0.168, 0.11, 0.06), 'tsubo/dry': sides(0.168, -0.168, 0.11, 0.06), 'tsubo/fired': sides(0.168, -0.168, 0.11, 0.06), 'tsubo/cook': sides(0.168, -0.168, 0.11, 0.06), 'tsubo/oil': sides(0.074, -0.074, 0.05, 0.05), 'abura-zara/whole': sides(0.083, -0.083, 0.03, 0.02, 'rim'),
  kai: pinch(0.06, 0.03), uni: pinch(0.03, 0.036), 'kani-esa': pinch(0.014, 0.014), nimaigai: pinch(0.019, 0.02), 'rakko-ishi': sides(0.05, -0.05, 0, 0.026, 'pinch'),
  'nawa/rope': coil(0.118, 0.016, 0.01), 'nawa/smooth': coil(0.078, 0.009, 0.004), 'nawa/fuzzy': coil(0.076, 0.009, 0.006), 'yashi-seni/wet': lying(0.07, 0.002, 0.002, 0, 0, 0.012), 'yashi-seni/dry': lying(0.07, 0.006, 0.004, 0, 0, 0.025), 'yashi-gara': lying(0.05, 0.025, 0.024, 0, 0, 0.026),
  'adan-ha/fresh': lying(0.15, 0.007, 0.006, 0, 0, 0.016), 'adan-ha/drying': lying(0.15, 0.004, 0.005, 0, 0, 0.016), 'adan-ha/dry': lying(0.15, 0.010, 0.005, 0, 0, 0.016), 'adan-ha/strips': lying(0.15, 0.003, 0.004, 0, 0, 0.008),
  // (the axe's edge looks along +y, the hoe's blade along -y; the hammer strikes with its end)
  'dot-dogu/hammer': tool(0, 0.09, -0.01, 0.01, v(0, -0.05, 0.17)), 'dot-dogu/axe': tool(0, 0.16, -0.01, 0.01, v(0, 0.09, 0.329)), 'dot-dogu/hoe': tool(0, 0.24, 0.01, 0.01, v(0, -0.036, 0.6)),
};
export const gripsOfThing = (f: Fit): Grips | null => GRIPS[`${f.id}/${f.state}`] ?? GRIPS[f.id] ?? null;
/** What the residents carry (residents.ts ItemKind, r.holding), and what else a hand takes up in the plays: which model. The
 *  finds of the sea by their own names (DRIFT). piece, plank, post: not here (see above). */
export const HELD: Record<string, Fit> = {
  wood: { id: 'maruta', state: 'whole' }, stone: { id: 'ishi', state: 'whole' }, seastone: { id: 'ishigaki', state: 'a' }, shell: { id: 'kai', state: 'top' }, coconut: { id: 'coconut', state: 'whole' }, grass: { id: 'ashi', state: 'thatch' },
  'drift/coconut': { id: 'coconut', state: 'find' }, 'drift/pumice': { id: 'hyochaku', state: 'pumice' }, 'drift/bone': { id: 'hyochaku', state: 'bone' }, 'drift/seabean': { id: 'hyochaku', state: 'seabean' },
  bamboo: { id: 'takezao', state: 'store' }, jar: { id: 'tsubo', state: 'fired' }, pot: { id: 'tsubo', state: 'cook' }, greenpot: { id: 'tsubo', state: 'green' }, clay: { id: 'tsuchi', state: 'lump' }, cord: { id: 'nawa', state: 'rope' }, yarn: { id: 'nawa', state: 'smooth' }, fiber: { id: 'yashi-seni', state: 'dry' }, husk: { id: 'yashi-gara', state: 'beaten-dry' }, leaf: { id: 'adan-ha', state: 'fresh' }, strips: { id: 'adan-ha', state: 'strips' },
  board: { id: 'ita', state: 'board' }, firewood: { id: 'takigi', state: 'bundle' }, log: { id: 'takigi', state: 'log' }, lamp: { id: 'abura-zara', state: 'whole' }, urchin: { id: 'uni', state: 'whole' }, crab: { id: 'kani-esa', state: 'whole' }, clam: { id: 'nimaigai', state: 'whole' }, own: { id: 'rakko-ishi', state: 'whole' },
  hammer: { id: 'dot-dogu', state: 'hammer' }, axe: { id: 'dot-dogu', state: 'axe' }, hoe: { id: 'dot-dogu', state: 'hoe' },
};
