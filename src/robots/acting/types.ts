// The contract of the acting layer, word for word from docs/proposals/look-acting/DESIGN.md 1.3.
// (S-a's file. This copy stands in until the contract push on look/acting-ground: on a merge theirs is the one to keep.)
import type { Act } from '../models';
import type { Frame } from '../lumau/frames';
import type { Resident } from '../residents';
import type { Outcome } from '../agent/types';
import type { Hands } from './hands';
import type { Props } from './props';
type Task = any;

export type Id = 'dot' | 'lantern' | 'rakko' | 'kame';
export type V3 = { x: number; y: number; z: number }; export type Quat = V3 & { w: number };   // plain, no three.js
export type Cause = 'new' | 'failed' | 'heard' | 'asked' | 'storm' | 'done' | 'none';

export interface Snap {               // one per resident, reused; world metres, seen seconds, radians
  id: Id; dt: number; now: number;    // now: the acting's own clock, a sum of dt; never performance.now()
  jump: boolean;                      // moved > 2 m or turned > 1.5 rad in one update (as R:4268), hidden to shown, `still`, a load: everything at its goal at once
  still: boolean; hidden: boolean;    // a photograph is being taken; not to be drawn
  x: number; y: number; z: number; head: number;
  deck: number;                       // height of a built floor under it above the ground, 0 if none
  goal: { x: number; z: number } | null;                                    // what move() really steers at (r.goal), not always the task's place
  speed: number; turn: number; rise: number; stride: number; togo: number;   // togo: metres of path left to where it will stop
  bendIn: number; bendBy: number;     // the next bend of the path: metres to it, and its angle
  act: Act; kind: string; t: number; dur: number; p: number; left: number; arrived: boolean; quick: boolean;
  rate: number;                       // how fast t runs (wearSlow, R:486; 1 unless act is 'work', R:3821)
  leftSeen: number;                   // left / rate: seconds a viewer still waits
  ends: 'time' | 'world';             // 'world': the job may end at any moment, `left` means nothing (3.1)
  tx: number; tz: number;             // the task's own place
  spell: number;                      // changes when act or task changes; `ponder` in a row counts as one
  work: Work | null;                  // the thing worked on, from Character.work(): grips, slot, tool, count
  sure: boolean;                      // the result of this job is still certain (1.7)
  holding: string; findKind: number;  // findKind: which sea find, when holding is 'drift'
  food: string;                       // what it eats, or brings up; '' until 80% of a dive (R:4263)
  data: Readonly<Record<string, string | number | boolean>>;   // the few task facts the tables name: op, use, quick, rain, worn, n; copied by name
  wet: boolean; depth: number; under: number;    // depth: water over the ground, metres
  look: V3 | null; why: string;
  charge: number; wear: number; stuck: boolean; hunger: number; sleepy: number; eatAt: number; sleepAt: number; // -1 where it has none
  lightK: number; asleepHours: boolean; night: number;
  storm: boolean; rain: number; windX: number; windZ: number; wind: number; roofed: boolean; rough: number; sunX: number; sunY: number; sunZ: number;
  thinking: number;                   // seconds since an answer is awaited; -1 if none
  thinkWhy: Cause;                    // kept from the moment before the question went out
  line: Line | null; hears: Line | null;
  meet: number;                       // bond stage 0..5 with the partner, -1 if none
  probe: number;
}
export interface Line { act: string; frame: Frame | null; age: number; dur: number; to: Id | null; at: V3 | null; who: Id; conv: number }   // at: the place the speaker SAID
export type EvKind =
  | 'done' | 'gone' | 'noway' | 'nowhere' | 'blocked' | 'timeout' | 'interrupted' | 'unavailable' | 'accepted' | 'refused'   // of a step
  | 'confirmed' | 'refuted' | 'not-yet' | 'steps-done' | 'failed'                                                            // of a try with a purpose
  | 'got' | 'laid' | 'handed' | 'received' | 'lost' | 'empty' | 'badnut' | 'snapped' | 'turnedback'
  | 'weak' | 'cold' | 'stuck' | 'fumble' | 'doze' | 'first'
  | 'felled' | 'fitted' | 'raised' | 'milestone' | 'note' | 'alarm' | 'hit' | 'miss' | 'swell'
  | 'stormcall' | 'wornclear' | 'roof' | 'woke' | 'ashore' | 'intowater';
export interface Ev { kind: EvKind; size: 0 | 1 | 2; age: number; at: V3 | null; who: Id | null; data?: string }   // size: 1.6
export interface Grip { p: V3; along: V3; out: V3; r: number; as: 'bar' | 'edge' | 'under' | 'rim' | 'pinch' }
export interface Work {
  thing: string; at: V3; q: Quat; grips: Grip[]; mark: V3 | null; count: number; tool: string | null;
  stand: number;                      // root to near grip while working (the stand-off, 1.5)
  cap: number;                        // how far the drawn body may be from the island's point
  appears: 'now' | 'fly';             // at the result the island's own mesh shows at once (groups), or flies for 1.4 s (single meshes)
}

export interface Timing { delay: number; half: { head: number; chest: number; arms: number; body: number }; over: number; hold: number;
  pick: [number, number, number, number]; put: [number, number, number, number];   // ends of look, reach, grip, lift / look, lower, open, off; shares of dur
  deeds: [number, number]; answer: 'line' | 'exchange' }
export interface Gait { cycle: number; loaded: number; duty: number; lift: number; sway: number; turnRate: number; order: readonly string[] }   // order: which feet together
export interface ReachSpec { stand: Record<string, number>; up: number; forward: number; low: number; hands: 1 | 2; ease: number }            // stand: by posture
export interface Limit { min: V3; max: V3 }
export interface Tint { slow: number; low: number; lids: number; stiff: number; light: number }   // each 0..1
export interface Gesture { name: string; main: number; dur: number; beats: number; at: V3 | null; carry: boolean }   // main: share at which the main stroke falls; carry: may go on over the next line
export type Chan = Float32Array;      // with a name-to-index table per character
export interface Joint { name: string; node: unknown; rest: { p: V3; q: Quat }; limit: Limit | null; pole: V3 | null }
export interface Rig { id: Id; joints: Readonly<Record<string, Joint>>; marks: Readonly<Record<string, Joint>>; soles: { name: string; len: number; wid: number }[]; height: number }
export interface Sign { row: string; marker: string; from: V3; to: V3; heldFor: number }   // what T10 measures

export interface Character {
  id: Id; timing: Timing; gait: Gait; reach: ReachSpec; limits: Record<string, Limit>;
  channels: readonly string[]; signs: readonly Sign[]; deeds: readonly Deed[];
  work(s: Snap, host: Host): Work | null;                   // what it works on, and from where; asked once a spell and when `next` changes
  task(s: Snap, c: Chan, h: Hands, props: Props): void;     // act table
  load(s: Snap, c: Chan, h: Hands): void;
  face(s: Snap, c: Chan, tint: Tint): void;
  gesture(g: Gesture, age: number, s: Snap, c: Chan, h: Hands): void;
  react(e: Ev, s: Snap, c: Chan, h: Hands): void;
  rest(s: Snap, c: Chan): void;
  apply(c: Chan, rig: Rig): void;     // channels to joints; the only place that sets nodes
}
export interface Deed { name: string; outline: boolean; dur: number; when(s: Snap, host: Host): V3 | true | null }   // the real cause and place, or null

export type Place = 'hut' | 'house' | 'base' | 'post' | 'plank' | 'wall' | 'pile' | 'cairn' | 'nest' | 'ledge' | 'raft' | 'shelf' | 'stack' | 'husk' | 'cord' | 'sail';
export interface Host {               // all read-only: numbers or copies. What is asked every frame fills a record kept by the caller (no garbage)
  ground(x: number, z: number): number; water(x: number, z: number): number; free(id: Id, x: number, z: number): boolean;
  ahead(id: Id, metres: number, out: V3): V3;                      // the point that far on along the island's own path (at its end: the stopping place)
  shown(id: Id): boolean;                                          // r.model.root.visible
  item(itemId: number): { x: number; z: number; ry: number; s: number; kind: string; by: string } | null;
  slot(what: Place, n: number): { at: V3; q: Quat; geo: string; shown: boolean } | null;    // STORED places only, else null (below)
  next(id: Id): { what: Place; n: number; appears: 'now' | 'fly' } | null;    // which piece this job is about; a repair of thatch: ROOF_N - lost (R:977-981)
  sure(id: Id): boolean;                                           // 1.7
  run(id: Id): { process: string; stage: string; share: number; lots: string[] } | null;
  weather(x: number, z: number, out: Weather): Weather; sun(out: V3): V3; thinking(id: Id): number; stage(a: Id, b: Id): number;
  veil(itemId: number, on: boolean): void;                         // drawing only (1.2, 11)
  shiver(tree: number, amount: number): void;                      // drawing only: turns a small tree's crown and puts it back
}
export interface Weather { rain: number; wind: number; dir: number; storm: boolean; rough: number }

export interface Acting {                                          // what residents.ts and main.ts see
  readonly ready: Readonly<Record<Id, boolean>>;
  update(dt: number, ms: number, eyes: readonly V3[]): void;
  before(r: Resident, tk: Task): void;                             // R:3869, ahead of done()
  ended(r: Resident, tk: Task | null | undefined, outcome: Outcome, detail?: string): void;    // first line of report()
  saw(r: Resident): void;                                          // after a.look()
  cause(r: Resident, why: string): void;                           // before a.next()
  line(r: Resident, f: Frame | { act: string } | undefined, at: [number, number] | undefined, conv: number): void;  // in say()
  mark(r: Resident, kind: EvKind, at?: V3, who?: Id, data?: string): void;
  drawnHead(id: Id, out: V3): boolean;                             // false: not drawn, use the old place
}
