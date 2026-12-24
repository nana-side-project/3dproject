// The films. A film is a cast of scenes (scripts/fixtures/acting/shared.ts: the same the tests run), what stands around them,
// and how to look at it. Every scene of scripts/fixtures/acting/<resident>.ts can be filmed too, by its name.
import * as THREE from 'three';
import type { Id, Line } from '../../../../src/robots/acting/types';
import type { Scene } from '../../../../scripts/fixtures/acting/shared';
import { turned } from '../../../../src/robots/acting/props';
import { bench, cairn, fire, geo, house, hutParts, mats } from './world';

export interface Film {
  name: string; about: string; cast: Scene[]; dur?: number; start?: number; talk?: { at: number; line: Line }[];   // start: the film begins at this second
  look?: { x: number; y: number; z: number }; yaw?: number; high?: number; wide?: [number, number]; frames?: number[];
  /** Things that stand there; `after`: shown when the n-th resident's step `i` ends (what the island changes). */
  set?(g: THREE.Group): { after?: { who: number; step: number; show: THREE.Object3D }[]; hide?: { who: number; step: number; o: THREE.Object3D }[] } | void;
}
export const FILMS: Film[] = [];
const film = (f: Film) => FILMS.push(f), S = (id: Id, from: readonly [number, number, number], steps: Scene['steps'], more: Partial<Scene> = {}): Scene => ({ name: id, id, from, steps, ...more });
const q = (o: THREE.Object3D) => { const w = new THREE.Quaternion(); o.getWorldQuaternion(w); return { x: w.x, y: w.y, z: w.z, w: w.w }; }, pos = (o: THREE.Object3D) => { const w = new THREE.Vector3(); o.getWorldPosition(w); return { x: w.x, y: w.y, z: w.z }; };

const hut = () => { const parts = hutParts(), g = new THREE.Group(); g.add(...parts); g.updateMatrixWorld(true); return { parts, g }; };
{
  const { parts } = hut(), P = parts[6]; const slot = { at: pos(P), q: q(P) as any };
  film({ name: 'fork', about: 'Dot fits a beam of the hut with the folding fork (place, 7 s)', yaw: 0.9, look: { x: 0, y: 0.95, z: 1.1 }, frames: [2.5, 5.2, 5.9, 6.6, 7.3, 8.1, 8.8, 9.4, 9.9, 10.6, 11.3, 12.2],
    cast: [S('dot', [0.9, 4.6, Math.PI], [{ stand: 0.05, holds: 'piece' }, { go: [0, 1.6], job: 'place', act: 'hammer', dur: 7, holds: '', data: { place: 'hut', n: 6, what: 'piece' } }, { stand: 1.2 }, { go: [-3, 4.5] }], { slots: { hut: Array(7).fill(slot) }, next: { what: 'hut', n: 6, appears: 'now' } })],
    set(g) { const h = hut(); g.add(h.g); for (let k = 0; k < 6; k++) h.parts[k].visible = true; return { after: [{ who: 0, step: 1, show: h.parts[6] }] }; } });
}
film({ name: 'rope', about: 'Dot hoists a rafter of the house by a rope over the ridge (a job of 40 s)', yaw: 0.35, look: { x: 0.6, y: 1.6, z: 0 }, wide: [900, 520], frames: [22.5, 24, 25.4, 27, 28.4, 29.8, 31.2, 32.6, 34, 35.4, 37.4, 39.4],
  cast: [S('dot', [2.9, 0.4, -Math.PI / 2], [{ job: 'house', act: 'work', dur: 40, holds: '' }, { stand: 2 }])], set(g) { const H = house(); g.add(H.group); for (let k = 0; k < 16; k++) H.parts[k].visible = true; return { after: [{ who: 0, step: 0, show: H.parts[20] }] }; } });

/* ---------- what the owner sees first (6.2) ---------- */
const BENCH = { x: 2.2, z: 0.4 };
film({ name: 'dot-log', about: 'Dot fetches a log and planes it at the bench', yaw: 0.5, cast: [S('dot', [-1.6, 0.6, 1.3], [{ stand: 0.4 }, { go: [0.2, 0.2], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0, what: 'wood' } }, { go: [BENCH.x, BENCH.z], job: 'craft', act: 'work', dur: 24, holds: 'piece', data: { place: 'bench', n: 0, what: 'wood' } }, { go: [0.4, 2.4] }, { stand: 0.5 }], { items: [{ x: 0.2, z: 0.2, ry: 1.3, s: 1, kind: 'wood' }], slots: { bench: [{ at: { x: BENCH.x, y: 0.495, z: BENCH.z }, q: turned(0, Math.PI / 2, 0) as any }] } as any })] });
const HEAP = [[0, 0], [0.1, 0.05], [-0.09, 0.06], [0.02, -0.09], [0.03, 0.02]];
film({ name: 'rakko-shell', about: 'Rakko gathers a shell and lays it on its heap', yaw: 0.7, cast: [S('rakko', [-1.2, 0, 1.4], [{ stand: 0.3 }, { go: [0.2, 0.3], job: 'collect', dur: 3, holds: 'shell', data: { item: 0, what: 'shell' } }, { go: [1.7, 1.1], job: 'pile', dur: 3, holds: '', data: { place: 'pile', n: 0, what: 'shell' } }, { go: [0.6, 2.4] }, { stand: 0.5 }], { items: [{ x: 0.2, z: 0.3, ry: 0.4, s: 1, kind: 'shell' }], slots: { pile: [{ at: { x: 1.73, y: 0.045, z: 1.12 }, q: turned(0.1, 0.6, 0) as any }] } })],
  set(g) { HEAP.forEach(([x, z], i) => { const m = new THREE.Mesh(geo('shell'), mats.shell); m.position.set(1.7 + x, 0.012 + (i === 4 ? 0.02 : 0), 1.1 + z); m.rotation.y = i * 1.3; m.castShadow = true; g.add(m); }); } });
film({ name: 'lantern-cairn', about: 'Lantern fetches a stone and stacks it on its cairn', yaw: 0.8, cast: [S('lantern', [-1.8, 0, 1.4], [{ stand: 0.4 }, { go: [0, 0.3], job: 'fetch', dur: 3, holds: 'stone', data: { n: 0, kind: 'stone', item: 0 } }, { go: [1.5, 1], job: 'stack', dur: 5, holds: '', data: { place: 'cairn', n: 1 } }, { go: [3, 3] }, { stand: 1 }], { items: [{ x: 0, z: 0.3, ry: 0.4, s: 0.9, kind: 'stone' }], slots: { cairn: [0, 1, 2, 3].map((k) => ({ at: { x: 2.2, y: 0.1 + 0.22 * k, z: 1 } })) }, next: { what: 'cairn', n: 1, appears: 'now' }, solid: [{ x: 2.2, z: 1, r: 0.12 }] })],
  set(g) { g.add(cairn(1, 2.2, 0, 1)); } });
film({ name: 'kame-coconut', about: 'Kamemaru finds a coconut and carries it off', yaw: 0.8, cast: [S('kame', [-1.4, 0, 1.4], [{ stand: 0.4 }, { go: [0.4, 0.2], job: 'find', dur: 6, holds: 'coconut', data: { item: 0, what: 'coconut' } }, { go: [3, 1.6] }, { stand: 1 }], { items: [{ x: 0.4, z: 0.2, ry: 0.4, s: 1, kind: 'coconut' }] })] });
film({ name: 'give-log', about: 'Rakko hands Dot the log', yaw: 0.2, dur: 14, cast: [
  S('rakko', [-2.6, 0, Math.PI / 2], [{ stand: 0.05, holds: 'wood' }, { go: [0.42, 0], job: 'give', act: 'give', dur: 2.5, holds: '', data: { to: 'dot', what: 'wood' } }, { stand: 0.6 }, { go: [-2, 1.6] }], { others: { dot: [0.42, 0.001] } }),
  S('dot', [0.42, 0, -Math.PI / 2], [{ stand: 60 }, { stand: 1.6 }, { go: [1.8, 1.8] }])] });
film({ name: 'give-side', about: 'Rakko hands Dot the log, who stands side on', yaw: 0.2, dur: 14, cast: [
  S('rakko', [-2.6, 0, Math.PI / 2], [{ stand: 0.05, holds: 'wood' }, { go: [0.42, 0], job: 'give', act: 'give', dur: 2.5, holds: '', data: { to: 'dot', what: 'wood' } }, { stand: 0.6 }, { go: [-2, 1.6] }], { others: { dot: [0.42, 0.001] } }),
  S('dot', [0.42, 0, 0], [{ stand: 60 }, { stand: 1.6 }, { go: [1.8, 1.8] }])] });

const FIRE = { x: 0, y: 0.3, z: 0 }, RING: [Id, number, number][] = ([['dot', 80, 1.35], ['rakko', 145, 1.3], ['kame', 212, 1.55], ['lantern', 282, 1.5]] as [Id, number, number][]).map(([id, a, r]) => [id, r * Math.sin(0.4 + a * Math.PI / 180), r * Math.cos(0.4 + a * Math.PI / 180)] as [Id, number, number]);
const said = (who: Id, to: Id, act: string, frame: any = null, at: any = null) => ({ act, frame, age: 0, dur: 3.2, to, at, who, conv: 1 }), LINES = [said('lantern', 'dot', 'tell-day', { did: [1, 2] }), said('dot', 'rakko', 'ask-help'), said('rakko', 'dot', 'accept-help'), said('kame', 'lantern', 'tell-guess-status', { held: true })];
film({ name: 'evening', about: 'the four at the evening circle: Lantern tells its day, Dot asks Rakko, Rakko agrees, Kamemaru says a guess held', yaw: 0.4, cast: RING.map(([id, x, z]) => S(id, [x, z, Math.atan2(-x, -z)], [{ job: 'fire', act: 'sit', dur: 400, cut: 23, set: { night: 0.5 }, look: FIRE }])), talk: LINES.map((l, i) => ({ at: 4.5 + i * 4, line: { ...l, text: '' } as unknown as Line })), set(g) { g.add(fire()); } });
film({ name: 'empty-paws', about: 'Rakko comes up with empty paws, looks about, and dives again', yaw: 0.7, high: 1.3, start: 34, look: { x: 0.2, y: 0, z: 0.3 }, cast: [S('rakko', [0, 0, 0.6], [{ stand: 1.5, set: { wet: true, depth: 2, hunger: 0.4, sleepy: 0.2 } }, { job: 'forage', act: 'swim', dur: 45 }, { stand: 6, event: { at: 0.1, e: { kind: 'empty', size: 1, at: null, who: null } } }, { job: 'forage', act: 'swim', dur: 45, cut: 6 }], { water: 0, ground: () => -2 })] });
{
  const { parts } = hut(), slot = (k: number) => ({ at: pos(parts[k]), q: q(parts[k]) as any });
  const beam = (name: string, about: string, after: Scene['steps'][number]) => film({ name, about, yaw: -2.42, look: { x: 0, y: 0.95, z: 1.6 }, cast: [S('dot', [0.9, 3.2, Math.PI], [{ stand: 0.05, holds: 'piece' }, { go: [0, 1.6], job: 'place', act: 'hammer', dur: 7, holds: '', data: { place: 'hut', n: 6, what: 'piece' } }, after, { go: [-2.4, 3.6] }], { slots: { hut: [0, 1, 2, 3, 4, 5, 6].map(slot) }, next: { what: 'hut', n: 6, appears: 'now' } })], set(g) { const h = hut(); g.add(h.g); for (let k = 0; k < 6; k++) h.parts[k].visible = true; return { after: [{ who: 0, step: 1, show: h.parts[6] }] }; } });
  const B = pos(parts[6]);
  beam('beam-ordinary', 'Dot finishes an ordinary beam and just goes on', { stand: 0.8, event: { at: 0.05, e: { kind: 'laid', size: 0, at: B, who: null } } });
  beam('beam-confirmed', 'Dot fits the beam that shows his guess was right', { stand: 2.4, event: { at: 0.05, e: { kind: 'confirmed', size: 2, at: B, who: null } } });
}
film({ name: 'think-new', about: 'Dot stops to think at something new: a coconut on the sand', yaw: 0.7, cast: [S('dot', [-2, 0, 1.4], [{ go: [0, 0.3] }, { stand: 1.2, look: { x: 1, y: 0.1, z: 0.8 }, event: { at: 0.05, e: { kind: 'first', size: 1, at: { x: 1, y: 0.1, z: 0.8 }, who: null } } }, { stand: 7, look: { x: 1, y: 0.1, z: 0.8 }, set: { thinking: 0, thinkWhy: 'new' } as any }, { go: [1, 0.8], set: { thinking: -1 } }, { stand: 0.8 }], { items: [{ x: 1, z: 0.8, kind: 'coconut' }] })] });
film({ name: 'think-failed', about: 'Dot stops to think after a failure: the log he came for is gone', yaw: 0.7, cast: [S('dot', [-2, 0, 1.4], [{ go: [0.2, 0.3] }, { stand: 1.6, event: { at: 0.05, e: { kind: 'gone', size: 1, at: { x: 0.7, y: 0.02, z: 0.6 }, who: null } } }, { stand: 7, look: { x: 0.7, y: 0.02, z: 0.6 }, set: { thinking: 0, thinkWhy: 'failed' } as any }, { go: [-0.6, 2.4], set: { thinking: -1 } }])], set(g) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.75, 3, 10), new THREE.MeshStandardMaterial({ color: 0x8f7a58, roughness: 1 })); m.rotation.set(0, 0.6, Math.PI / 2, 'YXZ'); m.scale.set(1, 1, 1); m.position.set(0.7, -0.062, 0.6); g.add(m);   /* (the damp hollow where the log lay) */ } });

export const FROM_TESTS = (name: string, scenes: Scene[]) => { for (const s of scenes) film({ name: `${name}:${s.name.replace(/\s+/g, '-')}`, about: `${s.id}: ${s.name}`, cast: [s] }); };
