// Dot's scenes: one for each row of his act table (docs/proposals/look-acting/DESIGN.md 4.2), and the states of his sheet.
import type { Scene } from './shared';
const q = (x: number, y: number, z: number) => { const c = [x, y, z].map((a) => Math.cos(a / 2)), s = [x, y, z].map((a) => Math.sin(a / 2)); return { x: s[0] * c[1] * c[2] + c[0] * s[1] * s[2], y: c[0] * s[1] * c[2] - s[0] * c[1] * s[2], z: c[0] * c[1] * s[2] + s[0] * s[1] * c[2], w: c[0] * c[1] * c[2] - s[0] * s[1] * s[2] }; };
const sc = (name: string, steps: Scene['steps'], more: Partial<Scene> = {}): Scene => ({ name, id: 'dot', from: [0, 0, 0], steps, ...more });
const bench = { bench: [{ at: { x: 0, y: 0.495, z: 3.0 } }] } as unknown as Scene['slots'];
const with_ = (decor: unknown[], more: Partial<Scene> = {}) => ({ ...more, decor }) as Partial<Scene>;   // (decor: only for pictures)
export const scenes: Scene[] = [
  sc('walk', [{ stand: 1 }, { go: [0, 4] }, { stand: 1.2 }, { go: [2.5, 3] }, { stand: 1 }]),
  sc('gather', [{ stand: 0.3 }, { go: [0, 2], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0 } }, { go: [1.5, 4] }, { stand: 1.2 }], { items: [{ x: 0, z: 2, ry: 0.35, kind: 'wood' }] }),
  sc('stow', [{ go: [0, 2.2], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0 } }, { go: [1.2, 4.2], job: 'stow', dur: 3, holds: '' }, { go: [2.5, 3] }], { items: [{ x: 0, z: 2.2, ry: -0.2, kind: 'wood' }] }),
  sc('craft', [{ go: [0, 1], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0 } }, { go: [0, 2.6], job: 'craft', act: 'work', dur: 26, holds: 'piece' }, { go: [2, 2.4] }, { stand: 0.5 }], { items: [{ x: 0, z: 1, ry: 0.1, kind: 'wood' }], slots: bench }),
  sc('chop', [{ go: [0, 2], job: 'chop', act: 'chop', dur: 18, holds: 'wood' }, { stand: 0.8 }], with_([{ at: [0, 1, 2], r: 0.07, h: 2 }])),
  sc('till', [{ go: [0, 2], job: 'till', act: 'work', dur: 16 }, { stand: 0.8 }]),
];
void q;
