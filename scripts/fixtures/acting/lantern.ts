// Lantern's own scenes (docs/proposals/look-acting/DESIGN.md 2.2, 2.5, 2.6, 4.3): every job, every sign. Names that begin with 'sign' are also
// the shapes of the confusion sheet (art/objects/lantern/film.mjs shapes), taken at the time after the @.
import type { EvKind, Id, V3 } from '../../../src/robots/acting/types';
import type { Scene, Step } from './shared';

const id = 'lantern' as const, tilt = 10 * Math.PI / 180;
const cairn = (n: number, x = 0, z = 3) => ({ slots: { cairn: Array.from({ length: 4 }, (_, k) => ({ at: { x, y: 0.1 + 0.22 * k, z } })) }, next: { what: 'cairn' as const, n, appears: 'now' as const }, built: n, solid: [{ x, z, r: 0.12 }] });
const shelf = { slots: { shelf: [{ at: { x: 0.1, y: 0.42, z: 4.2 } as V3 }] } };
const seat = (job: string, dur: number, data: Step['data'] = {}, ends: Step['ends'] = 'time'): Step => ({ go: [0, 1.6], job, act: job === 'pit' ? 'dig' as never : 'work' as never, dur, data, ends });
const stands = (name: string, steps: Step[], more: Partial<Scene> = {}): Scene => ({ name, id, from: [0, 0, 0], steps: [{ stand: 0.6 }, ...steps], ...more });
const ev = (kind: EvKind, at: V3 | null = null, size: 0 | 1 | 2 = 1): Step => ({ stand: 5, event: { at: 1.1, e: { kind, size, at, who: null } } });
const line = (act: string, at: V3 | null = null, to: Id | null = 'dot', dur = 3): Step => ({ stand: 4.5, line: { act, frame: null, age: 0, dur, to, at, who: id, conv: 1 } });
const left: V3 = { x: 1.6, y: 0, z: 1.4 }, right: V3 = { x: -1.5, y: 0, z: 1.8 };

export const scenes: (Scene & { built?: number })[] = [
  { name: 'pick stone', id, from: [0, 0, 0], items: [{ x: 0, z: 2.4, ry: 0.7, s: 1.1, kind: 'stone' }], steps: [{ stand: 0.4 }, { go: [0, 2.4], job: 'fetch', dur: 3, holds: 'stone', data: { n: 0, kind: 'stone' } }, { go: [2, 5] }, { stand: 1.5 }] },
  { name: 'pick nut slope', id, from: [0, 0, 0], slope: tilt, items: [{ x: 0.3, z: 2.4, ry: 0.7, s: 1, kind: 'coconut' }], steps: [{ go: [0.3, 2.4], job: 'fetch', dur: 3, holds: 'coconut', data: { n: 0, kind: 'coconut' } }, { go: [2, 5] }, { stand: 1 }] },
  ...[0, 1, 3].map((n) => ({ name: `stack ${n}`, id, from: [0, 0, 0] as const, ...cairn(n), steps: [{ go: [0, 0.1] as const, stand: 0.1, holds: 'stone' }, { go: [-0.7, 3] as const, job: 'stack', dur: 5, holds: '' }, { stand: 1 }], skip: { T6: 'the cairn stands .7 m from the place the island sends it to' } })),
  { name: 'store', id, from: [0, 0, 0], ...shelf, steps: [{ stand: 0.1, holds: 'coconut' }, { go: [0.1, 3.4], job: 'store', dur: 3, holds: '' }, { stand: 1.5 }] },
  { name: 'base', id, from: [0, 0, 0], slope: -0.08, steps: [{ stand: 0.1, holds: 'stone' }, { go: [0, 1.6], job: 'base', dur: 6, holds: '' }, { stand: 1.5 }] },
  { name: 'tool', id, from: [0, 0, 0], steps: [seat('tool', 900), { stand: 1 }].map((s, i) => i ? s : { ...s, cut: 26 }) },
  { name: 'wick', id, from: [0, 0, 0], steps: [{ ...seat('wick', 700), cut: 26 }, { stand: 1 }] },
  { name: 'assemble', id, from: [0, 0, 0], steps: [seat('assemble', 60), { stand: 1 }] },
  { name: 'stackwood', id, from: [0, 0, 0], steps: [seat('stackwood', 100, { n: 5 }), { stand: 1 }] },
  { name: 'catcher', id, from: [0, 0, 0], steps: [seat('catcher', 20), { stand: 1 }] },
  { name: 'pit', id, from: [0, 0, 0], steps: [{ ...seat('pit', 300, { share: 0.5 }), cut: 26 }, { stand: 1 }] },
  { name: 'knead', id, from: [0, 0, 0], steps: [{ ...seat('lab', 1800, { op: 'knead' }, 'world'), cut: 24 }, { stand: 1.5 }] },
  { name: 'coil', id, from: [0, 0, 0], steps: [{ ...seat('lab', 1800, { op: 'coil', share: 0.4 }, 'world'), cut: 26 }, { stand: 1.5 }] },
  { name: 'soak', id, from: [0, 0, 0], steps: [{ ...seat('lab', 1800, { op: 'soak' }, 'world'), cut: 20 }, { stand: 1.5 }] },
  { name: 'watch', id, from: [0, 0, 0], steps: [{ ...seat('lab', 1800, { op: 'watch' }, 'world'), cut: 12, event: { at: 5, e: { kind: 'note', size: 0, at: null, who: null } } }, { stand: 1.5 }] },
  { name: 'gauge', id, from: [0, 0, 0], ...shelf, steps: [{ go: [0.1, 3.4], job: 'lab', dur: 12 }, { stand: 1 }] },
  { name: 'chart', id, from: [0, 0, 0], steps: [{ go: [0, 1.4], job: 'study-draw', dur: 40 }, { job: 'study-pause', act: 'look', dur: 8 }, { stand: 1.5 }] },
  { name: 'explore', id, from: [0, 0, 0], steps: [{ go: [0, 1.4], job: 'explore', act: 'look', dur: 32 }, { stand: 1 }] },
  { name: 'stars', id, from: [0, 0, 0], steps: [{ go: [0, 1.4], job: 'think', act: 'think', dur: 60, set: { night: 1 } }, { stand: 1.5 }] },
  { name: 'sleep', id, from: [0, 0, 0], steps: [{ go: [0, 1.4], job: 'sleep', act: 'sleep', dur: 10 }, { stand: 3, event: { at: 0, e: { kind: 'woke', size: 0, at: null, who: null } } }] },
  // the signs, each at the time when it is to be read
  stands('sign idle @3', [{ stand: 5 }]),
  stands('sign walk @2.2', [{ go: [0, 4] }]),
  stands('sign carry @2.2', [{ stand: 0.1, holds: 'stone' }, { go: [0, 4] }]),
  stands('sign looks closely @2.6', [{ go: [0, 0.75], job: 'fetch', dur: 9 }]),
  stands('sign probe @1.5', [{ stand: 3, set: { probe: 0.62 } }]),
  stands('sign milestone @2.6', [ev('milestone', null, 2)]), stands('sign gone @2.6', [ev('gone', { x: 0.5, y: 0, z: 0.9 }, 2)]), stands('sign alarm @2.6', [ev('alarm', left, 2)]),
  stands('sign stars @6', [{ job: 'think', act: 'think', dur: 60, cut: 9 }]), stands('sign asleep @6', [{ job: 'sleep', act: 'sleep', dur: 60, cut: 9 }]),
  stands('sign sits working @8', [{ job: 'tool', dur: 600, cut: 12 }]), stands('sign watches fire @7', [{ job: 'lab', dur: 9000, cut: 9, ends: 'world', data: { op: 'watch' } }]),
  stands('sign low charge @5', [{ stand: 9, set: { charge: 0.08, sunX: -0.7, sunY: 0.6, sunZ: 0.4 } }]), stands('sign storm @4', [{ stand: 9, set: { storm: true, windX: 8, windZ: 6, wind: 16 } }]), stands('sign stuck @4', [{ stand: 9, set: { stuck: true } }]),
  stands('sign asks @1.9', [line('ask-bring', left)]), stands('sign refuses @1.5', [line('refuse', left)]), stands('sign tells where @2', [line('tell-where', right)]), stands('sign greets first @2.3', [{ ...line('greet'), set: { meet: 0 } }]), stands('sign agrees @1.6', [line('agree-do')]), stands('sign does not know @2.3', [line('dont-know')]),
  stands('deed settle', [{ stand: 4, data: { deed: 'settle' } }]), stands('deed cairn', [{ stand: 8, data: { deed: 'cairn', at: true, ax: 1, az: 1.4 } }]),
  { name: 'probe', id, from: [0, 0, 0], ground: (_x, z) => 0.1 * Math.min(1, Math.max(0, (z - 0.42) / 0.05)), steps: [{ stand: 0.6 }, ...Array.from({ length: 96 }, (_, i): Step => ({ stand: 0.01, set: { probe: i / 96 } })), { stand: 1.5, set: { probe: -1 } }] },
  { name: 'after the walk', id, from: [0, 0, 0], steps: [{ go: [0, 2.4] }, { stand: 2 }, { go: [1, 4] }, { stand: 2 }] },
].map((s) => /after|pick stone|sign|deed|probe/.test(s.name) ? s : { ...s, steps: [{ stand: 0.4 }, ...s.steps] });
