// The contract of the acting layer (docs/proposals/look-acting/DESIGN.md 1.3): what every part of it may count on.
// The island decides; acting only draws. Nothing here is ever written back to a resident, a task, a list or a save, and
// nothing draws from Math.random. Plain numbers, no three.js. Changed only by the shared part, with a line in
// docs/proposals/look-acting/notes/ground.md. Below the line "Added": what the first building of it needed besides.
import type { Act } from '../models';
import type { Frame } from '../lumau/frames';
import type { Outcome } from '../agent/types';
import type { Resident, Task } from '../residents';

export type { Act, Frame, Outcome };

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
export interface Gait { cycle: number; loaded: number; duty: number; lift: number; sway: number; turnRate: number; order: readonly string[]; heave?: number; inset?: number; pace?: number }   // order: which feet together, 'fl+hr'; heave: (added) metres the body runs ahead and behind within a step (Kamemaru .05); inset: how near the feet are drawn in while walking, a share of their way out from the hip; pace: its usual speed (m/s)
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
/** A hand was moved clear of the head after the reach, by this move of the world: what it alone holds goes along. far: how far (m), 0 for a hand nobody sent. True: the thing went along. */
  pushed?(side: 0 | 1, by: { elements: ArrayLike<number> }, far: number): boolean;
  apply(c: Chan, rig: Rig): void;     // channels to joints; the only place that sets nodes
  ground?(g: Ground, s: Snap, c: Chan): void;   // (added) after layers 1 and 2, before the task: the walk's own swing of arms, tail, chest
  half?(name: string): number;        // (added) the half-life of one of its own channels, if not by its name (actor.ts halfOf)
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
  /** Where its body is drawn (m, world; null: not drawn): at a piece of work up to .7 m from the island's own point for it. */ drawnAt(id: Id): { x: number; y: number; z: number } | null;
  /** Which way it shows its face (rad, world, as the island's head): its body's way as it is drawn, and a third of what its head is turned from that, for that may be a glance; null: not drawn. */ drawnFace(id: Id): number | null;
  drawnHead(id: Id, out: V3): boolean;                             // false: not drawn, use the old place
}

/* ---------- Added: what the design leaves open and the parts have to agree on ---------- */
// Signs. +x is the body's LEFT, +z ahead, y up. pitch + tips forward / looks down, yaw + turns to its left, roll + lifts its
// left side. Metres and radians, 0 = the pose of the file.
/** The channels every resident has, at these places in its list (a character's `channels` begins with them, its own after).
 *  The shared layers write only these. */
export const BASE = [
  'bodyX', 'bodyY', 'bodyZ', 'bodyPitch', 'bodyYaw', 'bodyRoll',      // hips (Kamemaru: the shell; Lantern: the leg cradle). bodyY 0 = standing as in the file
  'chestPitch', 'chestYaw', 'chestRoll',                               // Dot's and Rakko's chest; Lantern: the box (JTop)
  'neckPitch', 'neckYaw', 'neckRoll', 'neckSlide', 'headPitch', 'headYaw', 'headRoll',   // (Lantern has neither: left at 0, its look goes to the chest = box)
  'eyeX', 'eyeY', 'lids', 'light',                                     // where the eyes look (-1..1), lids 0 open 1 shut, brightness of ring / screen / antenna 0..1
  'feet', 'fore',                                                      // how far the feet are held where they are planted (1) or posed by the character's own channels (0); fore: the fore feet of the three with four
  'armL', 'armR',                                                      // lean of the shoulder's own help in a reach, 0..1 (1: chest and hips go along)
  'grip0', 'grip1',                                                    // fingers, petals, toes: 0 open .. 1 closed on what it holds
] as const;
export type BaseChan = typeof BASE[number];
export const CH = Object.fromEntries(BASE.map((n, i) => [n, i])) as Readonly<Record<BaseChan, number>>;

/** Hands: 0 the body's left (+x), 1 its right, 2 the snout (Kamemaru; Rakko's nose). Lantern's are its fore feet. */
export type Side = 0 | 1 | 2;
export type Shape = 'open' | 'flat' | 'pinch' | 'round' | 'hook';
/** Where a hand is to be at the end of this update. Read by the last layer (actor.ts, reach). */
export interface HandGoal {
  w: number;                          // 0: the arm as its channels pose it; 1: the hand's marker exactly at p
  turn: number;                       // the same for the hand's turn (along, out)
  on: string;                         // '' : p, along, out in the world; else the name of a joint or marker of the own body they are given in (a carry on 'at_chest')
  p: V3; along: V3; out: V3;          // along: y of the marker, along a held bar toward the thumb; out: z, out of the palm
  shape: Shape; close: number;        // fingers
  claims: boolean;                    // says it touches (tests T1 hold it to that); false while it is still on the way
}
export interface Hands {
  readonly goals: readonly [HandGoal, HandGoal, HandGoal];
  /** To a grip in the world, held `gap` metres off along the grip's `out`; w as in HandGoal. */
  reach(side: Side, g: Grip, gap: number, w: number): void;
  /** To a point of the own body (a marker of the rig), for carrying and for hands on the own fur. */
  body(side: Side, mark: string, off: V3 | null, w: number): void;
  off(side: Side): void;
  free(side: Side): boolean;
  clear(): void;                      // start of an update: all off
}
/** Held things, tools, stand-ins, loose bits. All drawing, all made at load. */
export interface Props {
  /** The thing it holds or works on, as it is drawn now: its pose in the world (null: nothing). Tests read it. */
  thing(id: Id): { p: V3; q: Quat; kind: string; by: 'hand' | 'world' | 'stand-in' | 'none' } | null;
  update(s: Snap, h: Hands): void;    // after the reach: what is held goes with the hands
  snap(id: Id): void;                 // a jump: everything at its place at once
}
/** What the jobs-and-talk part plugs into every actor (parts.ts). One of these a resident. */
export interface Parts {
  hands: Hands; props: Props;
  begin(s: Snap): Tint;               // first of all in an update: events aged, spells noticed; gives the slow body state
  gaze(s: Snap, c: Chan, tint: Tint): void;                       // layer 5
  talk(s: Snap, c: Chan, tint: Tint): void;                       // layer 7: one reaction or gesture at a time, by character.gesture / react
  rest(s: Snap, c: Chan, tint: Tint): void;                       // layer 3 when nothing is being done: small deeds, by character.rest
  event(e: Ev): void;
}
export type MakeParts = (ch: Character, rig: Rig, host: Host) => Parts;

/** The feet as they are planted now (feet.ts), for the character's own use: phase of the walk 0..1, how much it walks 0..1. */
export interface Walk { phase: number; k: number; feet: readonly { name: string; down: boolean; p: V3; load: number }[] }
/** What the first two layers have worked out, handed to a character before its task layer. */
export interface Ground { x: number; y: number; z: number; head: number; pitch: number; roll: number; walk: Walk; atWork: number; toWork: number }   // atWork: 0..1 it stands at the work point; toWork: metres left to it
