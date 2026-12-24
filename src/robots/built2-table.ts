// Look 2: which model stands for which piece of what the residents build (the hut, the house, the pier, the raft), in the
// order they put them up. The pieces' ropes meet the poles they go round only in this order (art/objects/*/object.json).
import type { Grip } from './built2-types';

export interface PieceModel { id: string; state: string; /** the file's shape stands where it belongs already: in the space of the whole, not of the piece */ whole?: true; /** turned about its own y (radians) */ turn?: number }
const run = (id: string, states: string[], n = states.length, more?: Partial<PieceModel>): PieceModel[] => Array.from({ length: n }, (_, i) => ({ id, state: states[i % states.length], ...more }));

export const HUT_MODELS: PieceModel[] = [
  ...run('koya-hashira', ['a', 'b'], 4), ...run('koya-keta', ['long', 'short'], 4), ...run('koya-yane', ['a', 'b'], 10), ...run('koya-kui', ['whole', 'b', 'c'], 6),
];
export const HOUSE_MODELS: PieceModel[] = [
  ...run('ie-hashira', ['whole', 'p1', 'p2', 'p3', 'p4', 'p5']), ...run('ie-keta', ['plate', 'plate_r', 'tie', 'tie_m', 'tie_f', 'ridge']), ...run('ie-sujikai', ['whole', 'b1', 'b2', 'b3']),
  ...run('ie-taruki', ['hip', 'hip_1', 'hip_2', 'hip_3', 'side', 'side_r', 'end', 'end_f']), ...run('ie-kaya', ['k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7']),
  ...run('ie-kabeshita', ['back', 'right', 'front', 'left']), ...run('ie-kabe', ['back', 'right', 'front', 'left']), ...run('ie-yuka', ['whole']), ...run('ie-dai', ['whole']),
];
/** The house's lattices, and the clay over each of them: once daubed, a wall's lattice is not drawn (it would show through as thin lines). */
export const LATTICE = 32, CLAY = 36;
export const PIER_MODELS = {
  bases: run('sanbashi-ishi', ['a', 'b'], 4).map((p, i) => ({ ...p, turn: i * 1.9 })),
  posts: run('sanbashi-hashira', ['whole'], 4), planks: run('sanbashi-ita', ['a', 'b'], 8),
};
export const RAFT_MODELS = run('ikada', ['log0', 'log1', 'log2', 'log3', 'log4', 'log5'], 6, { whole: true });

/** Where hands take hold of a piece, in its own space (docs/proposals/look-acting/DESIGN.md 5.5), as robots/acting/props.ts
 *  works them out from a box: a third and two thirds of its length. grip_l is the one toward +x (a resident looks along +z),
 *  or the lower one of an upright pole. p: on its skin; along: the way it runs; out: from the palm into it; r: half its thickness. */
const pole = (len: number, r: number): { grip_l: Grip; grip_r: Grip } => { const at = (s: number): Grip => ({ p: { x: 0, y: -s * len / 6, z: -r }, along: { x: 0, y: 1, z: 0 }, out: { x: 0, y: 0, z: 1 }, r, as: 'bar' }); return { grip_l: at(1), grip_r: at(-1) }; };
const board = (len: number, r: number): { grip_l: Grip; grip_r: Grip } => { const at = (s: number): Grip => ({ p: { x: s * len / 6, y: -r, z: 0 }, along: { x: s, y: 0, z: 0 }, out: { x: 0, y: 1, z: 0 }, r, as: 'under' }); return { grip_l: at(1), grip_r: at(-1) }; };
export const GRIPS: Record<string, { grip_l: Grip; grip_r: Grip }> = {
  'koya-hashira': pole(1.7, 0.055), 'koya-keta/long': pole(1.9, 0.045), 'koya-keta/short': pole(1.5, 0.045), 'koya-yane': board(2.1, 0.02), 'koya-kui': pole(0.7, 0.037),
  'ie-hashira': pole(2.5, 0.073), 'ie-keta/plate': pole(3.7, 0.063), 'ie-keta/plate_r': pole(3.7, 0.063), 'ie-keta/tie': pole(2.8, 0.058), 'ie-keta/tie_m': pole(2.8, 0.058), 'ie-keta/tie_f': pole(2.8, 0.058),
  'ie-sujikai': pole(1.2, 0.037), 'ie-taruki': pole(2.6163, 0.037), 'ie-taruki/hip': pole(3.2043, 0.037), 'ie-taruki/hip_1': pole(3.2043, 0.037), 'ie-taruki/hip_2': pole(3.2043, 0.037), 'ie-taruki/hip_3': pole(3.2043, 0.037),
  'sanbashi-hashira': pole(1, 0.075), 'sanbashi-ita': board(1.15, 0.03),
};
export const gripsOfModel = (p: PieceModel) => GRIPS[`${p.id}/${p.state}`] ?? GRIPS[p.id] ?? null;
export const BUILT_IDS = [...new Set([...HUT_MODELS, ...HOUSE_MODELS].map((p) => p.id))], PIER_IDS = [...new Set([...PIER_MODELS.bases, ...PIER_MODELS.posts, ...PIER_MODELS.planks].map((p) => p.id))], RAFT_IDS = ['ikada'];

/** Up to how many metres the near and the mid shape are drawn (art/objects/<id>/entry.json). */
export const UPTO: Record<string, { near: number; mid: number }> = {
  'ie-dai': { near: 8, mid: 25 },
  'ie-hashira': { near: 8, mid: 25 },
  'ie-kabe': { near: 8, mid: 25 },
  'ie-kabeshita': { near: 8, mid: 25 },
  'ie-kaya': { near: 14, mid: 45 },
  'ie-keta': { near: 8, mid: 25 },
  'ie-sujikai': { near: 8, mid: 25 },
  'ie-taruki': { near: 8, mid: 25 },
  'ie-yuka': { near: 8, mid: 25 },
  'koya-hashira': { near: 8, mid: 25 },
  'koya-keta': { near: 8, mid: 25 },
  'koya-kui': { near: 8, mid: 25 },
  'koya-yane': { near: 8, mid: 25 },
  'sanbashi-hashira': { near: 6, mid: 24 },
  'sanbashi-ita': { near: 6, mid: 24 },
  'sanbashi-ishi': { near: 6, mid: 24 },
  'ikada': { near: 6, mid: 24 },
};
