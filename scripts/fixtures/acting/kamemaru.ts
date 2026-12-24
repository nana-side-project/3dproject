// Scenes for Kamemaru: one for each of his acts (docs/proposals/look-acting/DESIGN.md 4.5) and each sign of sheet 2.4.
// `sea` (used by the film page of art/objects/kamemaru): the height of the water; depth, wet and his height then come out
// as the island has them (residents.ts placeKame), so that an edge is truly crossed.
import type { Scene, Step } from './shared';
export interface KameScene extends Scene { sea?: number; about: string; black?: string }
const s = (name: string, about: string, steps: readonly Step[], more: Partial<KameScene> = {}): KameScene => ({ name, id: 'kame', from: [0, 0, 0], about, steps, ...more });
const deep = { wet: true, depth: 3, under: 0 } as const, down = { wet: true, depth: 3, under: 1 } as const;
export const scenes: KameScene[] = [
  s('crawl', 'crawls, bends, stops, crawls on', [{ stand: 1.5 }, { go: [0, 3.2] }, { stand: 3 }, { go: [1.6, 5] }, { stand: 2 }], { black: 'crawling along' }),
  s('crawl up', 'the same up a slope of ten degrees', [{ stand: 1 }, { go: [0, 3.5] }, { stand: 2 }], { slope: 0.175 }),
  s('swim', 'swims, turns, dives, comes up', [{ go: [0, 5], set: deep }, { go: [3, 6], set: deep }, { go: [4, 0], set: deep }], { water: 0, ground: () => -3, black: 'swimming' }),
  s('treads', 'stays in one place in the water, looking for fish', [{ job: 'swim', act: 'swim', dur: 14, set: deep }], { water: 0, ground: () => -3 }),
  s('into the water', 'crawls down the beach until the sea takes him', [{ stand: 1 }, { go: [0, 9] }], { sea: 0, from: [0, -3, 0], ground: (_x, z) => 0.22 - 0.16 * Math.max(-3, Math.min(9, z)) - 0.1 }),
  s('ashore', 'out of the water, and a breath', [{ go: [0, -4.5] }, { stand: 6, event: { at: 0.1, e: { kind: 'ashore', size: 1, at: null, who: null } } }], { sea: 0, from: [0, 5, Math.PI], ground: (_x, z) => 0.12 - 0.16 * Math.max(-6, Math.min(9, z)) }),
  s('breathe', 'up from the grass, two breaths, down again', [{ job: 'breathe', act: 'breathe', dur: 48, set: down }], { water: 0, ground: () => -3, sea: 0 }),
  s('graze', 'mouthfuls of sea grass', [{ job: 'graze', act: 'graze', dur: 4000, cut: 40, ends: 'world', set: down }], { water: 0, ground: () => -3, black: 'eating off the ground' }),
  s('bask', 'warm on the sand', [{ job: 'bask', act: 'bask', dur: 400, cut: 60 }], { black: 'sunning himself, content' }),
  s('hungry', 'too hungry to move', [{ job: 'rest', act: 'bask', dur: 6000, cut: 60, set: { hunger: 0.97, stuck: true } }], { black: 'stopped, no strength' }),
  s('asleep', 'falls asleep', [{ stand: 1 }, { job: 'sleep', act: 'sleep', dur: 1800, cut: 60, set: { asleepHours: true, sleepy: 0.8 } }], { black: 'asleep' }),
  s('sleepy', 'sleepy, still up', [{ stand: 40, set: { sleepy: 0.85, sleepAt: 0.7 } }], { black: 'sleepy' }),
  s('watch', 'looks at the sea', [{ job: 'watch', act: 'look', dur: 400, cut: 60 }], { black: 'looking far out' }),
  s('survey', 'walks his eyes along the line of the pier', [{ job: 'survey', act: 'look', dur: 80, cut: 40 }]),
  s('inspect', 'keeps an eye on the work', [{ job: 'inspect', act: 'look', dur: 200, cut: 40 }]),
  s('find', 'a coconut on the beach', [{ stand: 0.5 }, { go: [0, 1.6], job: 'find', act: 'pick', dur: 6, holds: 'drift', set: { findKind: 0 } }, { go: [2, 4] }, { stand: 2 }], { items: [{ x: 0, z: 1.6, kind: 'coconut' }], black: 'picking something up with his nose' }),
  s('find bean', 'a sea bean', [{ go: [0, 1.4], job: 'find', act: 'pick', dur: 6, holds: 'drift', set: { findKind: 3 } }, { go: [0, 4] }, { stand: 1 }], { items: [{ x: 0, z: 1.4, kind: 'seabean' }] }),
  s('shelve', 'onto the shelf', [{ go: [0, 6], job: 'shelve', act: 'work', dur: 4, holds: '', set: { findKind: 0, holding: 'drift' } as never }, { stand: 3 }], { slots: { shelf: [{ at: { x: 0, y: 0.575, z: 7.7 }, geo: 'coconut' }] }, black: 'putting something up on a shelf' }),
  s('shelve short', 'onto the shelf after a way too short to come close', [{ go: [0, 2], job: 'shelve', act: 'work', dur: 4, holds: '', set: { findKind: 0, holding: 'drift' } as never }, { stand: 3 }], { slots: { shelf: [{ at: { x: 0, y: 0.575, z: 3.7 }, geo: 'coconut' }] } }),
  s('greets', 'someone comes near, for the first time', [{ stand: 1 }, { stand: 7, look: { x: 2.5, y: 0.9, z: 3 }, set: { meet: 0 }, line: { act: 'greet', frame: null, age: 0, dur: 3, to: 'dot', at: { x: 2.5, y: 0.9, z: 3 }, who: 'kame', conv: 1 } }], { black: 'looking at someone' }),
  s('agrees', 'the deep nod', [{ stand: 1, look: { x: 0.6, y: 0.9, z: 3 } }, { stand: 6, look: { x: 0.6, y: 0.9, z: 3 }, line: { act: 'accept-help', frame: null, age: 0, dur: 3, to: 'dot', at: null, who: 'kame', conv: 1 } }], { black: 'nodding' }),
  s('refuses', 'the neck to one side and back', [{ stand: 1, look: { x: 0, y: 0.9, z: 3 } }, { stand: 6, look: { x: 0, y: 0.9, z: 3 }, line: { act: 'refuse', frame: null, age: 0, dur: 3, to: 'dot', at: null, who: 'kame', conv: 1 } }]),
  s('worked', 'something is done', [{ stand: 1 }, { stand: 9, event: { at: 0.2, e: { kind: 'laid', size: 1, at: { x: 0.05, y: 0.05, z: 0.8 }, who: null } } }]),
  s('did not', 'a try that failed', [{ stand: 1 }, { stand: 8, event: { at: 0.2, e: { kind: 'gone', size: 1, at: { x: 1, y: 0, z: 1.4 }, who: null } } }]),
  s('swell', 'long waves come in', [{ stand: 1 }, { stand: 11, event: { at: 0.2, e: { kind: 'swell', size: 2, at: { x: -6, y: 0, z: 9 }, who: null } } }]),
  s('storm', 'rides it out afloat', [{ job: 'shelter', act: 'sleep', dur: 1e9, cut: 40, set: { ...deep, storm: true, rough: 0.8, wind: 18, windX: 14, windZ: 8 } }], { water: 0, ground: () => -3, black: 'afloat in big waves' }),
  s('fish', 'a fish goes by', [{ job: 'graze', act: 'look', dur: 300, cut: 12, ends: 'world', look: { x: 3, y: -2, z: 2 }, set: down }], { water: 0, ground: () => -3 }),
];
