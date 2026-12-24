// Rakko's own scenes: each posture, job and sign once (DESIGN.md 2.3, 4.4). Run by scripts/acting-check.ts with the stick body and by art/objects/rakko/lab/act.mjs with the real one.
import type { Scene, Step } from './shared';
import type { Line } from '../../../src/robots/acting/types';

const id = 'rakko' as const, at0 = [0, 0, 0] as const, SEA = { wet: true, depth: 2 } as const, DRY = { wet: false, depth: 0 } as const, BODY = { hunger: 0.2, sleepy: 0.2 } as const;
const line = (act: string, x: Partial<Line> = {}): Line => ({ text: '', to: 'dot', act, age: 0, dur: 3, ...x } as unknown as Line);
const sea = (name: string, ...steps: Step[]): Scene => ({ name, id, from: at0, water: 0, ground: () => (name === 'post' ? -0.9 : -2), steps: steps.map((s, i) => i ? s : { ...s, set: { ...SEA, ...BODY, ...s.set } }) });
const land = (name: string, ...steps: Step[]): Scene => ({ name, id, from: at0, steps: steps.map((s, i) => i ? s : { ...s, set: { ...DRY, ...BODY, ...s.set } }) });
const ev = (kind: string, at = 0.8, size = 1): Step['event'] => ({ at, e: { kind, size } as never });

export const scenes: Scene[] = [
  land('walk', { stand: 1 }, { go: [0, 3.2] }, { stand: 1.5 }),
  { name: 'shore', id, from: at0, water: 0.02, ground: (_x, z) => -Math.max(0, -z - 0.8) * 0.16, steps: [{ set: { ...DRY, ...BODY }, stand: 0.3 }, { go: [0, -6.2] }, { stand: 1 }, { go: [0, 0] }, { stand: 2 }], skip: { T3: 'afloat on the way', T4: 'afloat on the way', T7: 'the shake' } },
  sea('swim', { stand: 1 }, { go: [0, 7] }, { stand: 1.5 }),
  sea('swim loaded', { stand: 1 }, { go: [0, 6], job: 'gather', dur: 3, holds: 'wood' }, { go: [0, 13] }, { stand: 1 }),
  land('collect', { stand: 0.4 }, { go: [0, 1.6], job: 'collect', dur: 3, holds: 'shell' }, { go: [0.6, 4.4], job: 'pile', act: 'pick', dur: 3, holds: '' }, { stand: 1.5 }),
  land('gather', { stand: 0.4 }, { go: [0, 1.6], job: 'gather', dur: 3.5, holds: 'wood' }, { go: [0.4, 4.2] }, { stand: 1.5 }),
  land('give', { stand: 0.3, holds: 'shell' }, { job: 'give', act: 'pick', dur: 2.5, holds: '', look: { x: 0, y: 0.6, z: 0.9 } }, { stand: 1.5 }),
  land('stone', { stand: 0.3, holds: 'stone' }, { go: [0, 2.4] }, { stand: 1 }),
  sea('dive', { stand: 1 }, { job: 'forage', act: 'swim', dur: 45, set: { food: 'urchin' } }, { job: 'eat', act: 'eat', dur: 6, set: { food: 'urchin' } }),
  sea('eat urchin', { job: 'eat', act: 'eat', dur: 40, set: { food: 'urchin' } }, { stand: 1.5, set: { food: '' } }),
  sea('eat crab', { job: 'eat', act: 'eat', dur: 40, set: { food: 'crab' } }, { stand: 1.5, set: { food: '' } }),
  sea('eat clam', { job: 'eat', act: 'eat', dur: 40, set: { food: 'clam' } }, { stand: 1.5, set: { food: '' } }),
  sea('groom', { job: 'groom', act: 'groom', dur: 40 }), sea('shiver', { job: 'shiver', act: 'groom', dur: 30 }), sea('float', { job: 'float', act: 'float', dur: 12 }),
  sea('sleep', { stand: 0.5 }, { job: 'sleep', act: 'sleep', dur: 8, set: { sleepy: 0.9 } }, { stand: 4.5, event: ev('woke', 0.05), set: { sleepy: 0.1 } }),
  sea('doze', { stand: 0.5 }, { job: 'doze', act: 'sleep', dur: 7, set: { sleepy: 0.95 } }), sea('ponder', { job: 'ponder', act: 'float', dur: 10 }),
  sea('post', { stand: 0.3, holds: 'wood' }, { job: 'post', act: 'work', dur: 8, holds: '' }, { stand: 1 }), sea('nest', { stand: 0.3, holds: 'stone' }, { job: 'nest', act: 'work', dur: 6, holds: '' }, { stand: 1 }),
  sea('empty', { stand: 4, event: ev('empty', 0.5) }), sea('weak', { stand: 6, event: ev('weak', 0.3) }), sea('rough', { stand: 8, set: { rough: 0.9, storm: true, wind: 12 } }),
  land('notices', { stand: 3.5, event: ev('first', 0.6), look: { x: 0.6, y: 0.5, z: 4 } }), land('gone', { go: [0, 1.4], job: 'collect', dur: 3 }, { stand: 5, event: ev('gone', 0.05) }),
  land('hungry', { stand: 0.5, set: { hunger: 0.8 } }, { go: [0, 2.6] }), land('sleepy', { stand: 7, set: { sleepy: 0.9 } }), land('thinking', { stand: 4, set: { thinking: 1 } }),
  land('greet', { stand: 4, line: line('greet') }), land('refuse', { stand: 4, line: line('refuse') }), land('ask', { stand: 4, line: line('ask-help') }), land('where', { stand: 4, line: line('tell-where', { at: { x: 3, y: 0, z: 2 } } as never) }), land('result', { stand: 4, line: line('tell-result') }), land('accept', { stand: 4, line: line('accept-help') }),
  ...['hungry', 'sleepy', 'not-seen'].map((why) => land('no ' + why, { stand: 4, line: line('refuse', { frame: { why } } as never) })), land('not', { stand: 4, line: line('tell-result', { frame: { ok: false } } as never) }),
  land('parts', { stand: 5, line: line('assign', { dur: 4, frame: { parts: [1, 2, 3] } } as never) }), land('count', { stand: 5, line: line('tell-day', { dur: 4, frame: { did: [1, 2, 3] } } as never) }), land('unknown', { stand: 4, line: line('dont-know') }), land('round', { stand: 4, line: line('ask-where') }),
];
