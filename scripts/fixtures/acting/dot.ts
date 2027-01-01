// Dot's scenes: one for each row of his act table (docs/proposals/look-acting/DESIGN.md 4.2), and the states of his sheet.
import type { Scene, Step } from './shared';
import type { EvKind, Id, V3 } from '../../../src/robots/acting/types';
const q = (x: number, y: number, z: number) => { const c = [x, y, z].map((a) => Math.cos(a / 2)), s = [x, y, z].map((a) => Math.sin(a / 2)); return { x: s[0] * c[1] * c[2] + c[0] * s[1] * s[2], y: c[0] * s[1] * c[2] - s[0] * c[1] * s[2], z: c[0] * c[1] * s[2] + s[0] * s[1] * c[2], w: c[0] * c[1] * c[2] - s[0] * s[1] * s[2] }; };
const sc = (name: string, steps: Scene['steps'], more: Partial<Scene> = {}): Scene => ({ name, id: 'dot', from: [0, 0, 0], steps: steps[0].go ? [{ stand: 0.4 }, ...steps] : steps, ...more })   // (he stands a moment first: a scene that begins at full speed is no walk of the island's);
const bench = { bench: [{ at: { x: 0, y: 0.495, z: 3.0 } }] } as unknown as Scene['slots'];
const many = (n: number, s: unknown) => Array.from({ length: n }, () => s) as never;
const with_ = (decor: unknown[], more: Partial<Scene> = {}) => ({ ...more, decor }) as Partial<Scene>;   // (decor: only for pictures)
const OTHERS = { lantern: [0.9, 1.6], kame: [-2.2, 1.8] } as Scene['others'];
const said = (act: string, frame: Record<string, unknown> = {}, dur = 2.6): Step => ({ stand: dur + 1, line: { act, frame: { act, from: 'kame', did: [1, 2, 3], counts: [1, 2, 3], ...frame } as never, age: 0, dur, to: 'lantern', at: /where|found|warn/.test(act) && act !== 'ask-where' ? { x: -3, y: 0.3, z: 2.5 } : /result/.test(act) ? { x: 0.3, y: 0.2, z: 1 } : null, who: 'dot' as Id, conv: act.length } });
const happens = (kind: EvKind, size: 1 | 2, at: V3 | null): Step => ({ stand: 3.6, event: { at: 0.1, e: { kind, size, at, who: null } } });
export const scenes: Scene[] = [
  sc('walk', [{ stand: 1 }, { go: [0, 4] }, { stand: 1.2 }, { go: [2.5, 3] }, { stand: 1 }]),
  sc('gather', [{ stand: 0.3 }, { go: [0, 2], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0 } }, { go: [1.5, 4] }, { stand: 1.2 }], { items: [{ x: 0, z: 2, ry: 0.35, kind: 'wood' }] }),
  sc('stow', [{ go: [0, 2.2], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0 } }, { go: [1.2, 4.2], job: 'stow', dur: 3, holds: '' }, { go: [2.5, 3] }], { items: [{ x: 0, z: 2.2, ry: -0.2, kind: 'wood' }] }),
  sc('craft', [{ go: [0, 1], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0 } }, { go: [0, 2.6], job: 'craft', act: 'work', dur: 26, holds: 'piece' }, { go: [2, 2.4] }, { stand: 0.5 }], { items: [{ x: 0, z: 1, ry: 0.1, kind: 'wood' }], slots: bench }),
  sc('chop', [{ go: [0, 2], job: 'chop', act: 'chop', dur: 18, holds: 'wood' }, { stand: 0.8 }], with_([{ at: [0, 1, 2], r: 0.07, h: 2 }])),
  sc('till', [{ go: [0, 2], job: 'till', act: 'work', dur: 16 }, { stand: 0.8 }]),
  // the hut: a post, a beam, a board, a stake (its own pieces, set where the island has them; he stands .9 m out as there)
  sc('place-post', [{ stand: 0.01, holds: 'piece' }, { stand: 0.6 }, { go: [0, 2], job: 'place', act: 'hammer', dur: 7, holds: '', data: { n: 2 } }, { stand: 0.8 }], { slots: { hut: many(3, { at: { x: 0, y: 0.85, z: 2.3 } }) }, next: { what: 'hut', n: 2, appears: 'fly' } }),
  sc('place-beam', [{ stand: 0.01, holds: 'piece' }, { stand: 0.6 }, { go: [0, 2], job: 'place', act: 'hammer', dur: 7, holds: '', data: { n: 6 } }, { stand: 0.8 }], { slots: { hut: many(7, { at: { x: 0, y: 1.66, z: 2.3 }, q: q(0, 0, Math.PI / 2) as never }) }, next: { what: 'hut', n: 6, appears: 'fly' } }),
  sc('place-stake', [{ stand: 0.01, holds: 'piece' }, { stand: 0.6 }, { go: [0, 2], job: 'place', act: 'hammer', dur: 7, holds: '', data: { n: 20 } }, { stand: 0.8 }], { slots: { hut: many(21, { at: { x: 0, y: 0.3, z: 2.3 } }) }, next: { what: 'hut', n: 20, appears: 'fly' } }),
  sc('review', [{ go: [0, 2], job: 'review', act: 'look', dur: 12, look: { x: 0, y: 0.85, z: 2.9 } }, { stand: 0.8 }], with_([{ at: [0, 0.85, 2.9], r: 0.05, h: 1.7 }])),
  sc('cut', [{ go: [0, 2], job: 'cut', act: 'work', dur: 20, holds: 'grass' }, { go: [2, 3] }]),
  sc('plant', [{ go: [0, 2], job: 'plant', act: 'pick', dur: 12, data: { x: 0, z: 2.6 } }, { stand: 0.8 }]),
  sc('harvest', [{ go: [0, 2], job: 'harvest', act: 'pick', dur: 12, data: { x: 0, z: 2.6 } }, { stand: 0.8 }]),
  sc('harvest-early', [{ go: [0, 2], job: 'harvest-early', act: 'pick', dur: 7, data: { x: 0, z: 2.6 } }, { stand: 0.8 }]),
  sc('twist-bench', [{ go: [0, 2.6], job: 'twist', act: 'work', dur: 26 }, { stand: 0.5 }], { slots: bench }),
  sc('twist', [{ go: [0, 1], job: 'twist', act: 'work', dur: 20 }, { stand: 0.8 }]),
  sc('house-post', [{ go: [0, 2], job: 'house', act: 'dig', dur: 40 }, { stand: 0.8 }], { slots: { house: many(3, { at: { x: 0, y: 0.8, z: 2.6 } }) }, next: { what: 'house', n: 2, appears: 'fly' } }),
  sc('house-rafter', [{ go: [0, 2], job: 'house', act: 'work', dur: 30 }, { stand: 0.8 }], { slots: { house: many(19, { at: { x: 0, y: 2.3, z: 2.6 }, q: q(0.8, 0, 0) as never }) }, next: { what: 'house', n: 18, appears: 'fly' } }),
  sc('house-thatch', [{ go: [0, 2], job: 'house', act: 'work', dur: 40 }, { stand: 0.8 }], { slots: { house: many(27, { at: { x: 0, y: 2.0, z: 2.6 }, q: q(0.8, 0, 0) as never }) }, next: { what: 'house', n: 26, appears: 'fly' } }),
  sc('house-lattice', [{ go: [0, 2], job: 'house', act: 'work', dur: 30 }, { stand: 0.8 }], { slots: { house: many(34, { at: { x: 0, y: 0.8, z: 2.6 } }) }, next: { what: 'house', n: 33, appears: 'now' } }),
  sc('house-daub', [{ go: [0, 2], job: 'house', act: 'work', dur: 30 }, { stand: 0.8 }], with_([{ at: [0, 0.8, 2.6], r: 0, h: 0, box: [1.4, 1.6, 0.06], col: 0xb09468 }], { slots: { house: many(38, { at: { x: 0, y: 0.8, z: 2.6 } }) }, next: { what: 'house', n: 37, appears: 'now' } })),
  sc('house-floor', [{ go: [0, 2], job: 'house', act: 'work', dur: 24 }, { stand: 0.8 }], { slots: { house: many(41, { at: { x: 0, y: 0.05, z: 2.4 } }) }, next: { what: 'house', n: 40, appears: 'now' } }),
  sc('house-table', [{ go: [0, 2], job: 'house', act: 'hammer', dur: 18 }, { stand: 0.8 }], with_([{ at: [0, 0.23, 2.45], r: 0, h: 0, box: [0.7, 0.05, 0.4] }], { slots: { house: many(42, { at: { x: 0, y: 0.25, z: 2.4 } }) }, next: { what: 'house', n: 41, appears: 'now' } })),
  sc('wall', [{ stand: 0.01, holds: 'stone' }, { stand: 0.6 }, { go: [0, 2], job: 'wall', act: 'work', dur: 24, holds: '' }, { stand: 0.8 }], { slots: { wall: many(1, { at: { x: 0, y: 0.2, z: 2.4 } }) }, next: { what: 'wall', n: 0, appears: 'now' } }),
  sc('wall-high', [{ stand: 0.01, holds: 'stone' }, { stand: 0.6 }, { go: [0, 2], job: 'wall', act: 'work', dur: 24, holds: '' }, { stand: 0.8 }], with_([{ at: [0, 0.3, 2.45], r: 0, h: 0, box: [1.2, 0.6, 0.3], col: 0xa49a8c }], { slots: { wall: many(1, { at: { x: 0, y: 0.72, z: 2.4 } }) }, next: { what: 'wall', n: 0, appears: 'now' } })),
  sc('deck', [{ stand: 0.01, holds: 'plank' }, { stand: 0.6 }, { go: [0, 2], job: 'deck', act: 'hammer', dur: 8, holds: '' }, { stand: 0.8 }], { slots: { plank: many(1, { at: { x: 0, y: 0.0, z: 2.55 } }) }, next: { what: 'plank', n: 0, appears: 'fly' } }),
  sc('lash', [{ stand: 0.01, holds: 'piece' }, { stand: 0.6 }, { go: [0, 2], job: 'lash', act: 'work', dur: 16, holds: '' }, { stand: 0.8 }]),
  sc('haul', [{ go: [0, 2], job: 'haul', act: 'work', dur: 16 }, { stand: 0.8 }], with_([{ at: [0, 0.1, 0.2], r: 0, h: 0, box: [1.6, 0.2, 1.4] }], { slots: { raft: many(1, { at: { x: 0, y: 0.1, z: 0.4 } }) } })),
  sc('weigh', [{ go: [0, 2], job: 'weigh', act: 'work', dur: 28 }, { stand: 0.8 }]),
  sc('husk-beat', [{ go: [0, 2], job: 'husk-beat', act: 'work', dur: 26 }, { stand: 0.8 }]),
  sc('husk-soak', [{ stand: 0.5 }, { go: [0, 2], job: 'husk-soak', act: 'work', dur: 7 }, { stand: 0.8 }]),
  sc('husk-takeout', [{ go: [0, 2], job: 'husk-takeout', act: 'work', dur: 7 }, { stand: 0.8 }]),
  sc('cord-dry', [{ go: [0, 2], job: 'cord-dry', act: 'work', dur: 7 }, { stand: 0.8 }]),
  sc('cord-hang', [{ go: [0, 2], job: 'cord-hang', act: 'work', dur: 7 }, { stand: 0.8 }]),
  ...['sieve', 'yarn', 'cord', 'split', 'weave'].map((op) => sc('fibre-' + op, [{ go: [0, 2], job: 'cord-work', act: 'work', dur: 14, data: { op } }, { stand: 0.8 }])),
  sc('charge', [{ go: [0, 2], job: 'charge', act: 'work', dur: 14 }, { stand: 0.8 }]),
  sc('sleep', [{ go: [0, 2], job: 'sleep', act: 'sleep', dur: 12, ends: 'world', set: { night: 1, asleepHours: true } }, { stand: 1.2, set: { night: 0, asleepHours: false } }]),
  sc('worn', [{ go: [0, 2], job: 'shelter', act: 'work', dur: 22, ends: 'world', data: { worn: true }, set: { wear: 0.8 } }, { stand: 1, set: { wear: 0 } }]),
  sc('fire', [{ go: [0, 2], job: 'fire', act: 'look', dur: 12, ends: 'world' }, { stand: 0.8 }]),
  sc('photo', [{ go: [0, 2], job: 'photo', act: 'look', dur: 8, look: { x: 1, y: 1, z: 6 } }, { stand: 0.8 }]),
  sc('chart', [{ go: [0, 2], job: 'chart', act: 'look', dur: 14, look: { x: 0, y: 1, z: 20 } }, { stand: 0.8 }]),
  sc('find', [{ go: [0, 2], job: 'find', act: 'pick', dur: 8, holds: 'shell', data: { item: 0 } }, { go: [1.5, 3.5] }], { items: [{ x: 0, z: 2, ry: 0.4, kind: 'shell' }] }),
  sc('give', [{ stand: 0.01, holds: 'wood' }, { stand: 0.6 }, { go: [0, 2], job: 'give', act: 'give', dur: 2.5, holds: '', data: { to: 'kame' } }, { stand: 1 }]),
  // his sheet (2.1): lines, events, states, and the small deeds with their causes
  ...([['greet-first', 'greet', { meet: 0 }], ['greet', 'greet', { meet: 3 }], ['ask', 'ask-bring', {}], ['accept', 'accept-ask', {}], ['refuse', 'refuse', {}], ['tell-where', 'tell-where', {}], ['ask-where', 'ask-where', {}], ['propose', 'propose', {}], ['tell-progress', 'tell-progress', {}], ['result-ok', 'tell-result', { ok: true }], ['result-not', 'tell-result', { ok: false }], ['dont-know', 'dont-know', {}], ['relay', 'relay', {}], ['chat', 'tell-why', {}]] as const).map(([n, act, x]) =>
    sc('says-' + n, [{ stand: 0.8 }, { ...said(act, x as Record<string, unknown>), set: 'meet' in x ? { meet: x.meet } : {} }, { stand: 0.8 }], { others: OTHERS })),
  sc('says-full', [{ stand: 0.01, holds: 'wood' }, { stand: 0.6 }, said('greet'), said('refuse', { why: 'hands-full' }), { stand: 0.6 }], { others: OTHERS }),
  sc('hears', [{ stand: 0.8 }, { stand: 3.4, hears: { act: 'order', frame: null, age: 0, dur: 2.6, to: 'dot', at: null, who: 'lantern', conv: 4 } }, { stand: 0.8 }], { others: OTHERS }),
  ...(['confirmed', 'gone', 'refuted', 'first', 'felled', 'wornclear', 'stormcall', 'stuck'] as const).map((k) => sc('event-' + k, [{ stand: 2.6 }, happens(k, k === 'gone' || k === 'stuck' ? 1 : 2, k === 'first' ? { x: 1.4, y: 0.2, z: 1.6 } : k === 'wornclear' ? null : { x: 0.1, y: 0.1, z: 0.8 })])),
  sc('thinks', [{ stand: 1 }, { stand: 9, set: { thinking: 0, thinkWhy: 'new' }, look: { x: 0.8, y: 0.2, z: 1.5 } }, { stand: 1, set: { thinking: -1 } }]),
  sc('low-charge', [{ stand: 2.5, set: { charge: 0.08 } }, { go: [0, 2] }, { stand: 2.5 }]),
  sc('stuck', [{ stand: 1.5, set: { stuck: true, wear: 0.9 } }, { go: [0, 2] }, { stand: 2 }]),
  sc('storm', [{ stand: 7, set: { storm: true, wind: 16, windX: 0.9, windZ: -0.5, rain: 0.8 } }, { go: [0, 2] }, { stand: 3 }]),
  sc('wind', [{ stand: 6, set: { wind: 8, windX: -1, windZ: -0.4 } }]),
  sc('idle', [{ stand: 24 }], { others: OTHERS }),
  sc('deed-near', [{ stand: 7 }], { items: [{ x: 0.35, z: 0.95, ry: 0.4, kind: 'shell' }], slots: { hut: [{ at: { x: 0.1, y: 0.85, z: 0.42 } }], stack: many(4, { at: { x: 0.2, y: 0.1, z: 1.2 } }) } }),
];
/** More of what he does with his hands near his face, for hands-head-check.ts alone: the look at each kind of piece put up, from where the island
 *  has him stand (under a beam, before a post), and the piece made taken from the bench and looked at. */
const lookAt_ = (name: string, n: number, y: number, z: number): Scene => sc('review-' + name, [{ go: [0, 2], job: 'review', act: 'look', dur: 16.5, look: { x: 0.1, y, z }, data: { n } }, { stand: 0.8 }], { next: { what: 'hut', n, appears: 'fly' } });
export const held: Scene[] = [
  ...[1.3, 1.5, 1.7, 1.9, 2.1, 2.4].flatMap((z) => [lookAt_('beam-' + z, 6, 1.66, z), lookAt_('post-' + z, 2, 0.85, z), lookAt_('stake-' + z, 20, 0.3, z)]),
  sc('craft-beam', [{ stand: 0.01, holds: 'wood' }, { go: [0, 2.6], job: 'craft', act: 'work', dur: 20, holds: 'piece' }, { stand: 0.01, job: 'after', act: 'look', dur: 5.5 }, { go: [2, 2.4] }, { stand: 0.5 }], { slots: bench, next: { what: 'hut', n: 6, appears: 'fly' } }),
];
export { scenes as default };
