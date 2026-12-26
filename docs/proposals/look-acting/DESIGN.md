# Acting design for the four residents

For the people who build it. It says what to build, where, how it is driven, and how to prove it.
Read first, in this folder: `survey-robots.md`, `survey-animals.md`, `survey-state.md`, `survey-bodies.md`, `craft.md` (techniques, with running code in `craft-test.mjs`), `reach-check.mjs` (arithmetic behind 3.4), `workpoint-check.mjs` (arithmetic behind 1.5 and sheet 2).

Short names: **R** `src/robots/residents.ts`, **M** `src/robots/models.ts`, **C** `src/robots/creatures.ts`, **B** `src/robots/body.ts`, **H** `src/robots/house.ts`, **I** `src/robots/items.ts`, **A** `src/robots/agent/agent.ts`, **F** `src/robots/lumau/frames.ts`. Line numbers are of commit dd15c79 in `REPO`.
Marks: [calc] arithmetic; [judged] a starting value, to be tuned by eye; no mark: read in the code. **Nothing in this design has been seen in motion yet.** Second edition: corrected after an engineering reading and a viewer's reading; section 11 lists what changed.

## 0. The decisions

| # | Decision | Why |
|---|---|---|
| 1 | The island decides; acting only draws. It never writes to a resident, a task, an item list, a flag, a save or `Math.random` | the fixed limit of the job |
| 2 | Today's body stays alive but undrawn, as the **body of record**. It is still built, measured, posed and asked for `eye`, `hand`, `carry` | keeps body numbers, photographs, blink dice and every other draw exactly as they are (1.2) |
| 3 | The new body is a second one, the **actor**, shown only with look 2. `?look=1` is today's drawing, untouched | old drawing kept |
| 4 | One shared layer turns a read-only **snapshot** into joint angles; four character files give each its own way | four people can build at once |
| 5 | Phases of a job run on the task's own clock (`task.t`, `task.dur`), and begin **when the hands are in reach** | no time may be added |
| 6 | **Touch first, result after.** Hands are on the thing before the island changes it; the island's change lands on the last frame | today every result pops in after the act (R:3869, R:2780) |
| 7 | The drawn body stands at the **work point**, not on the thing and not where the island stops. It gets there by walking a little faster or slower than the island on the way, never by a second walk | the island stops up to .59 m short of a point that is itself .8 to 1.55 m from the work (1.5) |
| 8 | A **stand-in** of something the island does not have yet may lead the result by at most 3 s, only while the result is certain. A thing really held may be set to its place and worked on for the whole job | honest, no pops |
| 9 | Every expression names a value or event the world holds, for **that** resident. If it cannot, it is not built | ADR 0004:124-150; the job's limit |
| 10 | **Setback is attention, never sorrow**: stop, check the fact, look outward. The body never ends lower than it began | a sunk chest reads as sad, which nothing in the world holds |
| 11 | The outline acts, the face confirms. Each sign is measured **after the springs**, in pixels, from four sides | an eye is 5 px at 10 m; a slow neck keeps only 45% of a short nod (sheet 2) |
| 12 | One visible sign a state, one verb a resident. Nobody borrows another's gesture | four residents, not one in four costumes |
| 13 | The **names of joints and markers** in section 5 are the contract. Skinned or merged parts is a drawing choice behind them, settled by a gate in week one | bodies and drivers can be made in parallel |
| 14 | Work above Dot's reach: a **folding fork** up to 2.0 m, beyond that the **rope** the job really uses, over the frame. Rehearsed first of all jobs | his hands end at .97 m; the hut's beams are at 1.66, the house's ridge at 3.45 |
| 15 | Lantern's hands are its own front feet, which open; it sits on a ring to use both | keeps "no hands" on the outline |
| 16 | Rakko keeps no mouth and no cheeks; Kamemaru his straight face, no brows, no moving mouth; Lantern ring and dot | their features |

## 1. The shared acting layer

### 1.1 Where it sits

Base branch: `look/acting`, made from **`look/stage1`** with **`look/kit`** merged in. `stage1` already holds `look/light` (`LOOK2`, `look2Mat`), `look/fingerprint` (`quietly`, `loadModelFile`, the life checks), `look/culling` and `look/reef-skip`. Built from `look/light` instead, the merge with culling and reef-skip conflicts in `scripts/check-manifest.mjs`, `src/ocean/forest.ts` and `src/ocean/shore.ts`; `stage1` + `kit` merges clean (checked with `git merge-tree`).

```
src/robots/acting/
  types.ts      everything in section 1.3                        (the contract)
  snapshot.ts   snapshotOf(r, host, s): Snap                     fills a kept record, allocates nothing
  index.ts      makeActing(host): Acting                         loads bodies, owns the clock, the loop, the distance steps
  actor.ts      class Actor                                      one resident: layer order, springs, writes the joints
  material.ts   actorMaterial(kind), actorCaster(kind)           the one resident material, skinned, with its shadow twin (1.9)
  math.ts       spring, bouncy, Fade, noise, hk, twoBone, chain  (from craft-test.mjs)
  rig.ts        rigOf(gltf, id): Rig                             joints by name, rest pose, limits, poles, markers
  feet.ts       class Planter                                    planted feet and flippers, slope, wading
  stance.ts     class Stance                                     drawn place and heading beside the island's (1.5)
  hands.ts      class Hands                                      reach to grips, finger shapes, two-handed holds
  jobs.ts       clocks, strokes, chapters, the twelve blocks     look reach hold lift walk lower strike push press pour offer judge
  gaze.ts       class Gaze                                       eye, head, chest lead and follow; blinks
  talk.ts       gestureFor(line, id): Gesture                    meaning of a line to a gesture
  react.ts      class Reactions                                  short answers to events, one at a time, sized by the world
  state.ts      tintOf(snap): Tint                               slow body state
  deeds.ts      class Deeds                                      rest deeds, their causes and their memory (2.6)
  props.ts      class Props                                      held things, tools, stand-ins, loose bits
  dot.ts lantern.ts rakko.ts kamemaru.ts                         one Character each
scripts/acting-check.ts        machine tests (section 6)
tools/lab/life-guard/acting-life.ts   same life with and without acting
scripts/fixtures/acting/*.ts   scenes: one file for shared, one per resident
tools/lab/acting/film.cjs, page/   pictures and frame sequences
public/models/{dot,lantern,rakko,kamemaru,dot-dogu,rakko-ishi,…}.glb   results      (the kit's paths and names)
art/objects/<id>/              sources, one folder an object
```

The kit's rule "keep today's joint positions exactly" (`wt-kit/art/RULES.md`, Parts) gets **one written exemption** for the four residents: the numbers it protects are kept by the body of record, not by the actor.

### 1.2 The hook in residents.ts

Only the shared part edits R, I, `src/main.ts`, `src/render/land-shadow.ts`, `scripts/check-manifest.mjs`. All lines run only when `LOOK2`.

1. **When.** `let acting: Acting | null = null` near the top; it is filled just before `return res` (R:4864), after `load()`, the replay of the hours away, `firstLoad` and the first `placeY` (R:4847-4863). Every tap is `acting?.…` and also passes nothing while `fast` (replay) is set. So no event of the absence is ever acted.
2. `asRecord(o)`: for every mesh under `o`, `layers.mask = 0; userData.record = true`. **Leave `visible` alone**: paths, door logic, bubbles and measuring read it (R:1307-1341, R:1009, R:4315, R:4335). Call it, *once that resident's actor is ready*, on `r.model.root` (with `r.held`, `r.beam`, Dot's own log) and once for `flyer`, `benchLog`, `benchPiece`, `chipsM` (R:328-366). If a body fails to load, its old drawing stays and a warning is logged.
3. `land-shadow.ts` 109-119 puts every visible caster on layers 6 and 7. Add `if (m.userData.record) return;` first, or hidden bodies cast shadows.
4. **Update** after the per-resident loop has closed (after R:4289, not inside it: the loop says `continue` for a resident far from the camera, R:4248): `acting?.update(dt, ms, eyes)`. `eyes` is the list of cameras drawn this frame (main, small window) from `main.ts`; today only `drone.pos` is passed.
5. **Endings, one tap.** The first line of `report()` (R:2739), *before* its guard: `acting?.ended(r, tk, outcome, detail)`. Every ending of every resident passes there (R:1610, 1618, 1623, 3656, 3664, 3689, 3696, 3709-3731, 3748-3755, 3795, 3824-3836, 3869, 4217); only the guard after it drops those without a mind. One more at the gathering's own ending (R:3668-3672), which calls no `report`. Acting counts a task object once (`WeakSet`).
6. **Before the result.** At R:3869, ahead of `done(r, tk)`: `acting?.before(r, tk)` keeps `holding` and the count the job changes. The next `ended` compares. This is needed because sixteen cases of `done()` end without doing anything and without `failed`: R:2886-2890, 2997, 3000, 3001, 3003, 3015, 3019, 3028, 3036, 3096, 3106, 3113, 3121. Result shown = what really changed. **Never set `failed`**: minds and rewards read it.
7. **First sight.** Directly after `a.look(observe(r))` at R:4213 and R:2728: `acting?.saw(r)`, which compares `struck` with last time. (R:4217 reads and clears it in the same step, so polling once a frame misses it.)
8. **Why it stops to think.** In `agentTask` just before `a.next` (R:2729): `acting?.cause(r, a.why)`. `A:99` empties `why` as the question goes out. No edit in `agent.ts`.
9. **Lines.** Both line types (`Line`, and the entry of `fireQueue`, R:515) get optional `f?: Frame` and `at?: [number, number]`, the place **said** (from the option's own `ob`, never from the item list). `say()` (R:4351) takes them as last arguments and there, only there, calls `acting?.line(r, f, at, conv)`. They must not enter `talks.push` (R:4353): that is saved. Fill `f` in `say_` (R:4380), `remark` (R:4358), R:4227, `startTalk` (R:3535-3541, spoken at R:3579), and in the ones written without a frame: R:2791, 4433, 4437, 4655, 4657, 4658, 4695, 4708, 4709 (`f` may then be a bare `{ act }`).
10. **The rest**: `acting?.mark(r, kind, at?, who?, data?)` at `troubled()` R:1596; tree falls R:2881; `launch` R:359; Lantern's gauge guess R:590-674 and its noted observations R:2650-2665; swell R:4586-4602; cord snapped (`endVoyage`, where the diary says 切れた); storm R:4120.
11. **`items.veil(id, on)`** in `items.ts`, drawing only: the instance of that id (index kept from the last draw) is scaled to zero at once, and `draw()` respects the veil. It changes neither list nor claim. With no veil the output is identical. Why: `take()` splices the list and the redraw comes a tick later, so a lent matrix would jump to a neighbour for one frame. The actor draws its own copy (same geometry, material, matrix) from the **touch** on, so there is one swap, at an identical pose, and none at `take()`.
12. **Not to be shot or clicked.** Every actor and prop mesh gets `raycast = () => {}`: `shotHit` (`main.ts` 4129-4138) walks visible things, and its answer is saved with a photograph. `res.hide` (own-view photographs) and `still` reach the snapshot: hidden bodies are hidden, `still` counts as a jump. The photo tool waits for `acting.ready`.
13. `headAt` (`main.ts` 4042-4050), bubbles (R:4311-4325) and number pops (R:4328-4338) ask `res.drawnHead(id)`, else a label stands up to a metre beside its speaker. It is read for screen placement only.

The body of record goes on receiving the same `pose` at R:4277, so the two draws of a glance and the one of a blink (M:191-193, C:628) still happen, with the same timers. The bench shavings too go on drawing their numbers (R:4753-4757), unseen. The own-view camera and `sense()` keep the eye of record (R:4158-4165, `main.ts` 3820): steady, and no saved number changes. Its beam is undrawn with it, so the actor carries its **own beam** at `at_light`, fed by `r.lightK` (R:4232-4242), and Kamemaru's soft shade on the bottom (R:4258-4260) follows the drawn place. The ghost of the next hut piece (R:4760-4763) is hidden while a stand-in is up.

### 1.3 Contract (copy into `types.ts` first)

```ts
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
```

**Places that are only computed.** `nestAt` (R:1050), `raftAt` (R:803), `kameBed` (R:1063), `stonePile` (R:1049) *search for and store* a place the first time they are asked. Asking one from the acting would change the world. The host reads the stored value only (`village.nest.at`, `village.kameBed`, `raftDrawnAt()`, `pileSpot`, `village.sailHost?.sites`, and the husk's and cord's stored sites) and answers null before it exists. It never calls `drawWall`, `drawNest`, `drawSpare`, `drawStore` or `stoneMesh`. The shared worker takes the place arithmetic out of those drawings into pure functions (`nestStone(i)`, `ledgeStone(i)`, `spareLog(i)`, …) that both the drawing and the host use. `wallStone`, `slotWorld`, `roofCover` write nothing, but `slotWorld` returns a shared vector: copy it.

**No hidden fact.** `data.prey`, `data.weak` (R:1656), a bad coconut (R:3030), `run.status`, lab numbers, cord strength and unread weather are **not fields**: `snapshotOf` gives `food` only after `k > .8`, as R:4263 does. Guarded by T9.

`Cause` comes from the opening words of `a.why`: はじめて見るもの → `new`; うまくいかなかった → `failed`; 話を聞いた → `heard`; 頼まれごと, 引き受け…, 申し出た → `asked`; 台風… → `storm`; 手順を終えた…, 目的が終わった → `done`; anything else → `none`.

### 1.4 Order of layers, every update

| | Layer | Writes | Rule |
|---|---|---|---|
| 1 | **Stance** (`stance.ts`) | drawn place and heading | 1.5 |
| 2 | **Ground** (`feet.ts`) | foot goals, hip height, sway, body tilt | planted feet; 40% of the slope to the body, all of it to the soles |
| 3 | **Task** (`character.task`) | spine, tool, hand goals | act tables, section 4 |
| 4 | **Load** | arms replaced, lean, knees, sway | whenever `holding` is set, whatever the act, also in a talk |
| 5 | **Gaze** | eye, head, chest | eye first, head after the character's delay, chest a third of the turn past 35 degrees. Share left to it: blow .4, asleep 0 |
| 6 | **Face** | lids, screen eyes, ring | from tint, gaze, thinking |
| 7 | **Talk, reaction** | head, chest, one free hand | one at a time (1.6); with full hands the head and the load do it |
| 8 | **Tint** | scales of timing, height, lids | changes over 30 s or more |
| 9 | **Springs, breath, trailing parts** | everything above passes its spring | even springs; `bouncy` only where the character overshoots |
| 10 | **Reach** | legs and arms by two-bone, last | so hands and soles stay true whatever came before |

Layers write to one flat `Float32Array` of channels (about 40), never to nodes. `apply` sets nodes once. **Blending between acts**: on a change of `spell`, `Fade` stores the difference between the shown value and the new goal (and its speed) and lets it die out over .25 s (Dot, Rakko), .45 s (Lantern), .9 s (Kamemaru); rolls of the whole body (Rakko) .8 s. Goals switch at once, the picture never does. Hands on a grip fade in *grip space*, so a held thing does not swim.

Knees and elbows bend toward poles fixed on the body, never from the last pose. The last 6% of a reach is eased (craft 5.1). A goal out of reach moves the body first: step, then hips, then lean, then arm.

### 1.5 Drawn place: the work point

**The trouble.** `move()` counts as arrived within .6 m of its goal (R:3250) and never turns the resident to the work (R:3816-3820). And the goal is not the thing: a hut post is .9 m from its stand, a wall stone 1.24 m to its middle, a plot .8, the shelf's edge 1.55. The island's body can stop with 1.1 m between his hands and the post, 1.7 between him and the shelf.

**The work point** is where the feet must stand: from the near grip, back along the way he comes by the stand-off, on ground that is free (`host.free`), dry enough, and with the thing outside the feet. Stand-offs [judged, from the bodies' own reach]: Dot .30 for things on the ground, .38 at bench height, .40 kneeling; Lantern .45, .75 to a shelf; Rakko .45 upright, .58 on all fours, .50 to a shelf; Kamemaru .72 from root to nose, .75 to a shelf.

**Arriving together.** The island's stopping place is known in advance: `host.ahead` gives it (just under .6 m before `r.goal` along the path). So on the last stretch the drawn body walks **along the island's own path up to 20% faster** (or slower, when the thing would lie under its feet: Kamemaru's find) and stands at the work point when the island stops. One walk, one stop. .2 m is gained in a metre of path. What is not made up (a short way) is finished by real steps after the stop, at its own pace, while look and reach are already going on.

| Job [calc, `workpoint-check.mjs`] | Who | Worst offset from the island's point | Way it takes at 20% | Cap in `Work.cap` |
|---|---|---|---|---|
| loose log, shell, stone, coconut | Dot, Rakko, Lantern | .29, .14, .14 m | .7 to 1.4 m | .35 |
| find | Kamemaru | -.13 (stays behind) | .7 m | .35 |
| bench | Dot | .66 | 3.3 m | .75 |
| hut post, house post, wall stone, plot, pier post | Dot, Rakko | 1.11, 1.01, 1.01, .99, .99 | 5 to 5.5 m | 1.3 |
| shelf | Lantern, Kamemaru, Rakko, Dot | 1.39, 1.39, 1.64, 1.74 | 7 to 8.7 m | 1.9 |

"Worst": he came from the side away from the thing. Ways are usually longer than that. The tight one is Kamemaru at the shelf: after only 2.5 m of way .89 m would be left, 4 s of his crawl in a job of 4 s; he then reaches with the neck and, if it is still too far, plays the job as `look` and a push of the nose with no touch claimed (listed exemption, T1).

Rules:

- `offset` never passes `cap`; the drawn body never enters a solid, water deeper than its act allows, or another resident; the lead is dropped when `host.free` says no along the line.
- **Heading** eases to the grip at the character's turning rate during the last .8 m; feet step round with it.
- **Working steps** along a wall, a row, a bench: inside the same cap.
- **Going back.** When the island walks on, the offset is walked off at no more than 35% of the pace, heading follows within .6 s. On `jump` both are zero at once.
- **Nothing is written back.** `r.pos`, `r.head`, what they see, camera aim and saves use the island's place. Only labels follow the drawn head (1.2, 13).
- **A low thing at the water's edge** can be up to 2.0 m from where a walker is allowed (R:3240-3244): fork, or a kneel and a long arm; else listed as exempt.
- **Kamemaru's heave**: shell leads and trails by 5 cm within a stroke, zero on average.
- **Height**: the drawn root follows the feet; a step in the ground (pier deck, R:742-746; `deck`) is caught up in .2 s, feet first. Wading robots stand on the bottom at their own depth instead of `waterTop - .2` (R:3454-3461).

This is the one place where the picture leaves the island's point. It is needed for touch, bounded, and tested (T6). If it is refused, tools and leaning cover about .35 m, and bench, slot, wall, plot and shelf lose contact on most arrivals.

### 1.6 Events, lines, one sign at a time

Events are kept with their age, dropped after 6 s, or at once if older than 2 s when the resident comes into view.

| `EvKind` | Comes from | Meaning allowed |
|---|---|---|
| `done`, `gone`, `noway`, `nowhere`, `blocked`, `timeout`, `interrupted`, `unavailable`, `accepted`, `refused` | `ended` (all four residents) | outcome of the last step. `done` with nothing changed (`before`) is `gone` |
| `confirmed`, `refuted`, `not-yet`, `steps-done`, `failed` | `r.tried`, R:2771 (Dot and Rakko only) | result of a try. `steps-done` is **not** success: nothing was checked (A:171-181) |
| `got`, `laid`, `handed`, `received`, `lost` | `before` against after; R:2972; R:1618. `holding` is polled only to know which thing to draw | the thing changed hands |
| `empty` | `ended` of `forage` with no `data.prey` | a dive that caught nothing |
| `badnut` | `store` ending without the count rising (R:3029-3031) | the coconut was no good. Only now |
| `snapped`, `turnedback` | cord given way; `ended` of `voyage` with its `detail` (R:3731, 3748). Do not call `voyageJudge` | |
| `weak`, `cold`, `stuck`, `fumble`, `doze` | `troubled()` R:1596 | body trouble, as it happens |
| `first` | `saw` | something of a new kind (Dot, Rakko only) |
| `felled`, `fitted`, `raised`, `milestone` | R:2881, R:3080, `launch` R:359, `milestones.ts` | a tree starts to fall; a piece is in; first of its kind on the island |
| `note`, `alarm`, `hit`, `miss` | Lantern's notes and gauge guess | when its own diary line exists |
| `swell` | R:4586-4602 | Kamemaru noticed a long swell |
| `stormcall`, `wornclear`, `roof`, `woke`, `ashore`, `intowater` | R:4120, `wearLv`, `roofCover`, `interrupted` of a sleep task, `wet` | |

**Order** when several apply: held up or storm; sleep; speaking or listening; outcome; first sight; thinking; rest deeds. Tint lies under all of them.

**Size comes from the world, not from dice.**

| `size` | When | Shown |
|---|---|---|
| 2 | `confirmed`, `refuted`, `first`, `milestone`, `alarm`, `swell`, the last piece of a hut, house, raft or cairn | the full reaction, 1.2 to 2.0 s |
| 1 | any step that failed; `empty`, `lost`, `badnut`, `snapped`; `steps-done` (a look at the thing, no nod) | .6 to 1.0 s |
| 0 | an ordinary `done` | nothing beyond the job's own last touch (2, "Finished") |

Reactions use only head, chest and a free hand when the island is already walking the resident on. `done` and `confirmed` never look alike.

### 1.7 Things: what really lies there, stand-ins, tools

- **Lying things** (log, shell, stone, coconut): copied with `ry` and `s` at the start of the job; from the touch on the copy is drawn and the original veiled. After a reload with a thing in hand its size is not known: 1. A dropped thing gets a new size and turn from the island (I); the copy is let go on that frame.
- **One thing, one size, from hand to place**: today's .6, .8 and .55 shrinking (R:4282-4286, R:4752) is not copied. The island itself turns a .85 m log into a 1.7 m post, and a .9 m board into a 3.7 m plate; that change is drawn once only, at the bench (while planing) or at the stack (in the last .5 s of the pull), never in the air. Sea stones: the island draws .26 m held, .53 on the heap, .67 in the wall (R:1092-1098). Rakko carries .38; Dot carries the wall's own size from the heap on; the rest happens as the stone settles, behind the hands.
- **Long pieces** (over 1.1 m): shoulder carry, along the way he walks. Over 2.1 m: front end on the shoulder, tail on the ground, trailing.
- **Stand-ins** copy a mesh the island is about to show. Only while `sure`: the job still runs, what it needs is still held or claimed, the place is still free, nothing has interrupted. How they end depends on `appears`. `fly` (single meshes: posts, plates, ties, braces, rafters, thatch): stays until `fly.m.visible`, 1.4 s after the end (R:357-363, R:4775-4783). `now` (ridge, lattice, daub, floor, desk are Groups, H:72-130): dropped in the same frame. The 12% bump (R:4785-4789) on the real mesh: under look 2 draw it at scale 1.
- Two kinds: the **held thing** itself (post, plank, stone, log to lash: the island still counts it as held) may stand at its place from the moment it is raised; a **new thing** (lattice, tool, coils bound into a rope, a course of thatch) appears only in the last 3 s.
- **Cut short**: it goes back along its own path in .3 to .6 s, to the hand if held, else to the heap or ground.
- **Long jobs** must not show progress the island does not hold. They show **loose material** (chips, clods, coils, bundles, a wet patch on the clay) and posture; the finished state only in the last 3 s. Exceptions, where progress is really kept: `village.pitDug` (R:3841), a run's `elapsedMs / durationMs`, `data[2]` stones in a cairn, the stage of a lot in the ledger.
- **Pack rule.** Tools and small stuff the world does not track come out of and go back to a place on the body (`at_stow`): Dot's back pack, Lantern's folded tray, Rakko's pouch. Kamemaru has none. A tool dropped on the ground is never drawn. If the fork fails its trial (3.4), it leans at the site.
- **Loose bits**: one instanced mesh of 64 for chips, clods, sand, crumbs, drips; seeded by `hk`; they never outlive 2 s.

### 1.8 Chance, first frames, distance, cost

- **Chance**: `hk(seed, n)` (as M:21) and `noise(x, seed)`; seed = resident number, then `spell`, then a counter. No state shared with anyone.
- **three.js draws `Math.random` for ids**, not only in constructors we call: a skeleton makes a texture the first time it is rendered (`Skeleton.computeBoneTexture`, called from `WebGLRenderer`), a mesh with morph targets likewise (`WebGLMorphtargets`), a first shadow pass clones materials. That would move the world's dice. So: everything is made inside `quietly()` at load; **`skeleton.computeBoneTexture()` is called there for every body and every level**; **no morph targets anywhere**; every material, caster and picture is made there and drawn once off screen, main pass and shadow pass, inside `quietly`. Nothing of three.js is made in `update`.
- **Distance** to the nearest drawn camera, 10% hysteresis. It never makes a gesture larger or smaller.

| Distance | Runs | Triangles |
|---|---|---|
| under 5 m, and only the one being watched | everything | 25,000 |
| to 35 m | no fingers, whiskers, bits beyond 12 m | 8,000 |
| 35 to 90 m | every second update; feet, load, task, head | 2,000 |
| 90 to 160 m | every fourth update, whole-body pose only | 2,000 |
| beyond 160 m | nothing (as R:4246) | - |
| shadow | same joints | 800, near 2,000 |

- **Cost.** The joint arithmetic is about 12 us each on this machine [measured in Node]. That is **not** the whole: matrices of about 60 nodes a body, the skeleton upload, and the old bodies that still run are on top. The limit for all four in the page is set after one real body has been measured there (S-a, step 2); until then the test only fails above .10 ms for the arithmetic of four.
- **Drawing**: at most 24 draws for four bodies and 8 for things held, shadow the same again; the whole picture has 400 including shadow (`light-weight/PLAN.md`). Loose parts (about 100 draws for four) do not fit.

### 1.9 One material for all residents: the first gate

The island's resident material (`rmat`, R:80-86) knows no skinning, no pictures, no fur. The shared worker writes **one** in `material.ts` through `look2Mat`: skinned; colour, normal and roughness pictures; cut-out for fur; the island's light, night and wet handling. And its **shadow twin**: own key (`shared: false`, because `land-shadow.ts` 77-84 names a shared caster only by the length of its shader), skinned, cut-out for fur; a fixed bounding ball of 1.5 body heights for both the shadow's and the camera's culling, since `boundingSphere` does not follow a skeleton.

Proved on **one** body, Kamemaru's (one material, 38,220 triangles today), by day, at night and in shadow, with the life check equal, before anything else is built on it. If it fails: rigid parts merged by joint group into at most 8 meshes a body, sockets hidden under fur collars, scarf, shell edge and covers; joint names stay, nothing else in this design changes.

## 2. The four characters

Timing is the first character trait: the same reach done with these numbers must tell who it is, even as four plain boxes [all judged].

| `Timing` | Dot | Lantern | Rakko | Kamemaru |
|---|---|---|---|---|
| In a word | earnest, a little too quick, then corrects himself | careful, looks before it steps | nimble, hands never still | unhurried, one thing at a time |
| Delay before answering | .15 s | .35 | .08 | .9 |
| Half-life: head / chest / arms | .09 / .13 / .08 | .18 / .22 / .14 | .06 / .10 / .05 | .45 / .6 / .3 |
| What the head's spring leaves of a down-and-up of .7 / 1.4 / 3 s [calc] | 92 / 98 / 100% | 78 / 92 / 98 | 96 / 99 / 100 | **45 / 71 / 90** |
| So a nod lasts at least | .7 s | 1.4 | .4 | 3 |
| Overshoot | 12%, once | none | 5%, fast | none |
| Hold at the end of a move | .3 s | .8 | .15 | 1.5 |
| Path of a hand or head | straight, then a small correction | level arc | small round loop | one long arc |
| `pick`: end of look, reach, grip, lift | .12 .35 .45 .80 | .18 .42 .52 .84 | .06 .28 .36 .74 | .20 .45 .55 .88 |
| `put`: end of look, lower, open, off | .15 .55 .70 .85 | .20 .58 .74 .90 | .06 .45 .58 .72 | .15 .60 .75 .90 |
| Visible rest deed every | 40 to 90 s | 90 to 180 s | 40 to 90 s | 3 to 6 min |
| Answers in a talk | each line | each line | each line | once an **exchange**; the gesture may lie across the next line |
| Breath | none; antenna light every 4 s | none | chest 2.5%, 3 s; 1.4 s for 20 s after a dive | ashore one visible breath each 60 to 240 s |
| Must not | widen the mouth as a smile; tremble; let the chest sink | nod like a head; glow red; dim and tilt together | mouth, cheeks, begging paws; hug itself | brows, smile, quick blink, softened face, a pat |

**How a sign is judged.** At 10 m one metre is 77 px, at 20 m 39 [calc]. Every row below gives its main sign and the size it must have **after the springs**. T10 measures it in projected pixels from front, side, back and three-quarter: at least 9 px at 10 m from three of the four, held .6 s. "Near" is for close shots and may fail at a distance.

**One verb each.** The same three moments come many times an hour, so they are where the four must differ:

| | Dot | Lantern | Rakko | Kamemaru |
|---|---|---|---|---|
| Checks a thing | with his **hands**: does it hold? pushes it, shakes a post | by **going round**: takes another place to look from | with **nose and paws**: turns it, sniffs | with **time**: looks, long |
| Finished | one flat push, turns away to the next thing | sets the lifted foot down exactly, box level | lets go and is already off | long look, one slow blink |
| It is not there | lifts whatever lies nearest and looks under it | walks a quarter circle, ring on the empty spot | digs two strokes, nose along the ground | the same long look, then simply goes |

Pats belong to nobody but Dot, and only as the flat push. Paw-turning belongs to Rakko.

**Setback, for all.** Stop; look at the fact; look outward for what is next. The last pose is at least as high as the first and faces the next thing. No sunk chest, no hanging head, no empty hands stared at.

**Thinking, for Dot and Rakko.** Three beats: (1) the *cause* is looked at first, held 1 s: `new` the thing, `heard` or `asked` the person, `failed` the place, `storm` the sky, `done` the thing made, `none` nothing. (2) The thinking pose, one glance back at the cause every 4 to 7 s, side and hand changed by `hk`. (3) The answer: head up first, then the turn toward the goal.

**A signature is a way of doing, not a trick**: path, order, pauses. The visible ones are capped (2.6). ADR 0004's addendum of 2026-10-04 took catchphrases out of the residents; a repeated gag is one.

**Tint, shared** (`state.ts`): `charge < .3` and `< .1`, `wear > .3 / .6`, `stuck`, `hunger > eatAt`, `sleepy > sleepAt` give a 0..1 level, eased over 30 s. It lengthens holds (up to x1.6) and thins rest deeds. Each has **one silhouette of its own** below; no two states of a resident share one.

### 2.1 Dot (1.18 m; screen face, two hands)

**In motion.** He leans into work from the ankles and starts a hair too soon: hand out, tiny correction, grip. Heavy things pull him about, and his feet hurry to stay under them. When he stops, he stops completely.
Walk: cycle .60 m on the longer legs, about 2 steps a second; hips sway 1.5 cm over the bearing foot, chest turns 6 degrees against the hips, arms swing from the shoulder with bent elbows. Loaded: cycle .48, sway 2.5 cm, no arm swing.

| Expression | Real source | Main sign, size after springs | Near |
|---|---|---|---|
| Attends to work | `arrived`, `work` | chest bent to the thing 20 degrees, head in line with the hands | eyes travel along it |
| Checks | `review` (R:2858) | steps back, head 25 degrees to one side, then the other; then a push with both arms straight | eyes narrow by a quarter |
| Confirmed, last piece | `confirmed`, `milestone` | nod: head 25 degrees and chest 10, .3 s down, .6 held, back to the thing | antenna whips once |
| Did not work | `gone`, `blocked`, `failed`, `refuted` | hands stop in the air .6 s; head to the place; then up and left-right 40 degrees, one step or turn onward | eyes wide .3 s |
| Thinking | `thinking >= 0`, `ponder` | head 30 degrees down, **one hand up at the screen's lower edge, elbow out 25 cm** (seen from all sides); other arm still | eyes thin and slow (VOICE.md 5) |
| Struck by something new | `first` | head snaps round, body half a second later, 1.5 s still, a half step in if the path allows | eyes round |
| Low charge | `charge < .3` | arms stop swinging, hands on the thighs when he stands, **head level**; shorter steps look | eyes and antenna light at 60% |
| Charging | `charge` | sits, back panel turned square to the sun, hands behind him | antenna light one pulse at each tenth gained |
| Worn, stuck | `wear > .3`, `.6`, `stuck` | a hitch at one knee and one elbow; over .6 one arm swings from the shoulder only; stuck: creeps with bent knees | drip off the elbow in rain |
| Freed again | `wornclear` | one long stretch, arms out **sideways** and back, 1.6 m from hand to hand | |
| Wind, storm | `wind > 10`, `storm` | leans to windward 12 degrees, stance 15 cm wider, **face to windward**; an arm before the screen only in a gust, under a second | antenna bent by the wind |
| Asleep, waking | `sleep`; `woke` | seated, knees up, head on the knees; waking: head, arms, then up, 2.5 s | screen: two flat lines, then on |

Greeting: the full wave (arm out **45 degrees sideways**, teal cuff against the background, not before the screen) only when he learns who someone is (`meet = 0`). After that always the same short raise of a hand to shoulder height. It does not cool with each stage. Farther than 6 m: arm higher; hands full: the load is lifted a hand's breadth. Today he waves always (R:3584).
Never shown: joy, pride, loneliness, longing for the sea, a reason for his goals.

### 2.2 Lantern (.83 m; box, ring face with a dot, four legs, no hands to see)

**In motion.** It never moves two things at once. First the dot goes there, then the ring settles, then the box turns, then a foot. It tests before it trusts, puts each thing down as if it could spill. Low and level when it carries, tall when it looks far.
Walk: today's diagonal pairs, cycle .60 m, feet locked to the world in turns and on slopes. Loaded: box 3 cm lower, cycle .5, tray level against the slope.

The ring's band is 1.5 cm: 1.2 px at 10 m. **No sign may rest on its width.** The ring speaks by the whole disc's brightness (22 cm, 17 px) or by half of it dark. Everything else is said with **leg height and the box**, and every row has a sign that also reads from behind: height, tilt, the swinging handle at the back.

| Expression | Real source | Main sign, size after springs | Near |
|---|---|---|---|
| Idle, awake | no job | ring steady at 80%. **No constant breathing** (it reads as thought all day, M:323) | dot wanders between real things |
| Looks closely | working, `note`, reading a scale | box 12 cm down on its legs and bowed 20 degrees | dot still for .8 s |
| Watches a process | `lab` while a run stays; new observation | sits by it; at each observation bows 15 degrees and comes back | ring once up to full |
| Tries the ground | `probe` | weight back 8 cm, one fore foot out and down; will do: box comes forward over it; will not: foot back to its place, box turns away 30 degrees | light on the foothold |
| Last piece, a hit | `milestone`, `hit` | rises 12 cm on all four, holds .8 s, comes level | ring full once |
| Did not work, a miss | `gone`, `blocked`, `miss` | one front foot drawn back 15 cm, box tilted 15 degrees toward the place, .8 s; then level again and a step to another viewpoint. **Ring stays bright** | dot on the place |
| Its own alarm | `alarm` | tall (+12 cm), box to the gauge, then to the sea, each held 1.5 s | ring full white, never red |
| Star watch | `think`, `study-*` | sits, box tipped back 15 degrees, turns by one small step every 20 to 40 s | dot from star to star; dims when cloud covers |
| Low charge | `charge < .3` | walks with the box 6 cm lower; panel turned to the sun at each stop | ring at 50%, dot slower |
| Worn, stuck | `wear` | one leg lags. When it stops: that leg is shaken once, at most every few minutes. Stuck: folded low, half the ring dark | |
| Wind, storm | `wind > 10`, `storm` | feet 6 cm wider, box 8 cm lower, narrow side to the wind | |
| Asleep, waking | `sleep`; `woke` | folded down on its seat; waking: light, then legs | light at 8% |

Greeting: `meet = 0` rises 12 cm, box dips 15 degrees to the other; afterwards one short dip.
Ways of its own: lifts one fore foot and holds it still, half open, before touching anything new; looks at a finished thing from a second place.
Never shown: thinking (it has no mind of that kind, R:2193); fear of a storm; anything in a pot before its own note says so; a bad coconut before the island has judged it.

### 2.3 Rakko (about .93 m upright; long soft body, small paws, big seat)

**In motion.** Everything goes through the paws and to the nose. Small, fast, round movements in a body that follows like a sack: the head decides, the seat arrives late. Quick and smooth in the water, clumsy and undeterred on land.
Walk: cycle .26 m, feet planted, seat rolls 6 degrees, tail counters. Carrying: upright waddle, cycle .20, or three-legged with a small thing.
Swim: empty: belly down, body wave, hind feet together. With a thing: on its back, thing on the chest, **head up, feet paddling**. Turning over takes .8 s.
**Anything it holds is shown clear of the fur**: a paw's width off the chest, below the scarf, elbows out, the back rounded over it, the head dipped. Held against the chest it is a dark thing on dark fur. To get up it moves hips and knees first; where the head points decides what the whole body says.

| Expression | Real source | Main sign, size after springs | Near |
|---|---|---|---|
| Notices | `first`, someone within 14 m | up on its haunches from all fours in .4 s (32 to 71 px at 10 m), still, nose forward | whiskers forward |
| Handles | any thing in the paws | as above; the thing turned over and up to the nose | toes work |
| Eats | `eat` | on its back, feet out of the water, small quick bites | crumbs on the chest |
| Hungry | `hunger > eatAt` | walks lower and quicker, nose along the water's edge, no rest deeds | |
| Came up empty | `empty` | upright in the water to the chest; **one** quick look at the open paws and at once head up and round. In a run of dives only a glance while it swims on; the full version after the last (four empty dives end a bout, R:2892-2903) | |
| Tired by a weak dive | `weak`, **after** it came up | long and low in the water, arms out to the sides, head back | chest quick |
| Chilled | `shiver` | **a turning ball**: curled tight, rolling slowly round, bursts of rubbing | |
| Sleepy | `sleepy > sleepAt` | head sinks 12 cm and catches itself, .3 / 1.2 s | lids half down |
| Asleep, dozing off, waking | `sleep`, `nap`, `doze`; `woke` | on its back, **paws over the eyes, toes up, still**; `doze`: head drops twice first; waking: paws off, head up, one look round, a roll | |
| Thinking | `thinking >= 0`, `ponder` | afloat: on its back, **paws together, the whole body turning slowly**; ashore: sits, paws together, body turning a little | |
| Did not work | `gone`, `blocked`, `failed` | digs two strokes in the empty place, nose along the ground 40 cm, head up, both ways | |
| Rough sea, storm | `rough`, `storm` | lies low, **turns nose-on to each wave**, eyes open unless it is its hours of sleep | |

Greeting: `meet = 0` up on its haunches, nose toward the other, 1.5 s; afterwards nose up once.
Ways of its own: its stone comes out from under the left arm and goes back there (today it lies on the sand, C:266); a full roll to clean the chest after a meal; coming ashore, a shake from nose to tail.
Never shown: a mouth, taste, fear, begging, hugging itself, flat ears; the catch before 80% of the dive; the weak dive before its end.

### 2.4 Kamemaru (shell .5 m high, long neck, straight face)

**In motion.** One thing at a time, all the way to its end. The neck does the acting: how high, how long. He looks at someone for longer than anyone would, and that is the joke and the warmth. The face never changes; only the lids.
Crawl: cycle .46 m, both fore-flippers together, heave .9 s, rest 1.2 s; hind flippers in turn. Swim: beat 4.2 s at cruising, faster with speed; banks into turns; glides going down.
His head on a level neck disappears in front of the shell from behind and against it from the side. **Every neck sign is a raise by pitch, head 20 cm up, clear of the shell's line**, not a push outward.

| Expression | Real source | Main sign, size after springs | Near |
|---|---|---|---|
| Looks at you | talk, someone near | neck raised, head turned on it, held 2 s (4 s at a first meeting) | one slow blink |
| Heard, agrees | listening | one deep nod of 3 s, head down 20 cm and up again, once an exchange; may lie across the next line | lids close at the bottom |
| Refuses, was refused | `refuse`, `refused` | neck swings slowly to one side and back, once, 2.5 s | |
| Found, done | `got`, `laid`, `done` | neck down to the thing, holds, then up long, one slow blink | |
| Did not work | `gone`, `noway` | looks at the place 2.5 s, neck up, goes. No sinking neck | |
| Watches the sea | `watch`, `inspect`, `swell` | neck at its highest toward the sea; at `swell` 6 s without moving | |
| Basking | `bask` | **hind flippers fanned wide, neck long on the sand**, eyes shut | rarely a breath |
| Too hungry to move | `rest` | **neck half out, raised a little every 10 to 20 s, eyes open, fore-flippers folded back in mid-stroke** (today drawn basking, C:611) | slow blinks |
| Asleep | `sleep`, `nap` | **chin down, head to one side, flippers laid along the shell** | lids shut |
| Sleepy | `sleepy > sleepAt` | neck sinks in steps of 6 cm and is raised once | half lids |
| Breath | `breathe`, or ashore by `hk` | head up and slightly aside, down | throat |
| Storm | `storm` (he is **afloat** then, R:3690, R:3842-3848) | rides the swells: shell tilts with the water, fore-flippers spread and sculling, head up only for a breath | sprout streams |
| Fish going by | `r.seen` | only the neck follows | |

The sprout is ruled by wind and stops only.
Greeting: `meet = 0` neck raised, 4 s; afterwards neck raised, 1 s.
Never shown: a smile, thinking, sensing a storm (he saw waves), sand thrown on the shell against heat, a pat.

### 2.5 What a line means, and its gesture (`talk.ts`)

A gesture starts at the line's first word, its main stroke falls in the first 40% (Kamemaru: anywhere in the exchange), small beats go on to its end. Speaker looks at `to`, then at the thing, then at `to`. Listeners look at the speaker and answer with their own nod at today's delays (M:26-29). A line without a frame or act gets light beats only.

| Meaning (`Frame.act`) | Dot | Lantern | Rakko | Kamemaru |
|---|---|---|---|---|
| `greet` | wave out to the side | rises, dips | up on its haunches | neck up, held |
| `ask-*` | head tilts 20 degrees, palm half out to the side | box tips 15 degrees toward `to` | head to one side, one paw out | neck up and still |
| `accept-*`, `agree-*`, `noted`, `will-go` | firm nod | one slow dip on its legs, 8 cm | nose down and up twice | the deep nod |
| `refuse`, `decline-help`, `object-proposal`, `forbid` | head side to side twice, then the reason | box turns away 25 degrees and back | paws drawn in, nose side to side | neck swing |
| reason: hungry / sleepy / hands full / not seen / busy | - / - / lifts the load / looks round / looks at the work | - / - / tray raised / looks round / at the work | to the water / long blink / lifts the thing / looks round / to the work | same with the neck |
| `tell-where`, `warn`, `found` | arm out toward **the place he said** (`Line.at`), held 1 s | box and light turn there | rises, nose and one paw there | whole neck there |
| `ask-where`, or no place said | a stop, a look round; no pointing | same | same | same |
| `order`, `assign*`, `propose`, `plan`, `counter`, `lecture`, `teach` | one hand's chop for each part; points at each named one | dips once for each part, box to each | one paw to the ground for each | looks at each in turn |
| `tell-measure`, `tell-progress`, `tell-day`, `tell-night` | even hand beats, as many as things named (at most 4) | dips, one a number (at most 4) | taps on its other paw | one long look at the thing counted |
| `tell-result`, `tell-guess-status`, `helped` | looks at the thing; ok: nod; not: a hand laid flat on the empty air | ok: rises; not: foot drawn back | shows the paws: closed or open | long look, blink |
| `dont-know`, `heard-wrong`, `correct` | both palms open at his sides, head aside | box tips, a quarter turn looking | paws open, nose round | neck up, one look round, blink |
| `hand-over`, `received` | gives or takes with both hands (3.5) | tray out, dips | paws out | pushes with the nose |
| `relay` | glances to the one quoted if in sight | box to them | head turn | neck turn |
| `tell-body`, `tell-why`, `tell-guess`, `stars-recorded`, the rest | light beats only | nothing but the look | small paw move | neck up for the line |

The place pointed at is the one **said**, even if it is wrong or gone: `Line.at` is never corrected from the list of things. Hands full: the arm part goes to chin, chest and load. Mid-blow or at the water's edge: head only. Never a warmer gesture than the words.

**The evening circle.** For each line only one or two answer visibly: the one spoken to, or the one it concerns (its thing, its name). The others are still, or look at the thing or person named. No two begin within .4 s of each other. Anything else looks like a row of nodding dolls.

### 2.6 Two hours without seeing it twice (`deeds.ts`)

The stream runs for hours; what kills it is the second showing. Three layers:

1. **Always**: noise in the carriage, weight shifted every 8 to 15 s, gaze to what is really there.
2. **Small deeds**: a visible one at the intervals of the timing table, from the list. **Memory across tasks**: no outline deed again within 10 minutes, no signature within 30. Each has a real cause and a real place; without them it is not offered. If none is offered, nothing is done.
3. **Long jobs in chapters** (3.1).

| | Deeds: `when` |
|---|---|
| Dot | looks up at the gap where the next piece goes (`host.next`, in sight) · points along his logs, one beat each up to four (stack beside him) · shakes a post he stands beside, to feel it hold (`post`, `hut` slot shown, within .9 m) · wipes the screen with a forearm (just out of rain) · stretches the arm that did the work (last job over 40 s) · bends an elbow that catches (`wear > .3`) · on tiptoe toward the horizon (sea in view, beach) · follows someone passing with head and chest (within 14 m, in his view) · hand into the wind (`wind > 6`) · bends to look at something low (thing within 2 m) · moves a stone aside with a foot (stone item near: look only, foot beside it) |
| Lantern | looks along the shelf, left to right (shelf within 4 m) · turns its panel square to the sun (charge rising) · looks at one thing from a second place, two steps (its cairn, catcher, pit) · bows to the water level in the catcher (`village.catcher`) · turns its light on the way ahead (`lightK` rising) · shakes drops off, legs in turn (just out of rain) · settles its feet one by one (sand, after a stop) · follows a passer-by with the box · rises to look over what is in front (tree or hut within 3 m) · lifts the lagging leg (`wear`) · handle swings as it stops |
| Rakko | one cheek with one paw (after handling) · nose along the ground to a shell that lies there (item within 2 m) · up on its haunches for a look (someone within 14 m) · takes its stone out, turns it, puts it back (afloat, idle) · looks under water (afloat, calm) · one roll (afloat, 60 s after food) · steers with one hind foot (`rough`) · scratches its flank with a hind foot (ashore) · two strokes in the sand, sniffs (ashore, beach) · stretches long, toes spread (after `woke` or a long job) · lets a wave lift it and looks after it (`rough > .3`) |
| Kamemaru | one long breath (ashore) · neck up toward the sea (sea in view) · slow look at one who is near, from feet to face (within 5 m) · one flipper pushes sand flat under itself (settling) · turns by one stroke to the sun (basking) · watches a fish (`seen`) · lets a wave run under him (water's edge) · looks up into the rain (`rain` starting) · long look along the pier (pier in sight) · turns his head to the other side (asleep, once) · blinks at whoever has just finished something near him (`laid` of another in view) |

## 3. How a job is played

### 3.1 The phases and their clock

`t` is `task.t`; it runs slower for a worn robot in acts of kind `work` (R:3821), so **what is timed in seen seconds uses `leftSeen`** (`left / rate`): last strokes, stand-ins, putting a tool away. After an interruption by talk `t` goes on where it was; the 1.6 s `recheck` (R:3682-3684) is the look that leads back.

**The look belongs to the walk.** From 1.5 s before arriving (`togo`) the gaze is on the thing, arms come up, hands open. A job of 3 s then has its whole length for the hands. A phase begins when its hands are in reach; what comes late shortens the hold at the end, never the wind-up and never the contact.

**PICK(dur)**, jobs of 2.5 to 8 s that take something: look, reach (hips down and back first, hands open 3 cm off), grip (hands close, thing still), lift (thing leaves the ground **now**: copy drawn, original veiled, needs `sure`; weight comes onto the feet, a dip, then up), settle at its carrying place. **PUT(dur)**: look at the place, lower (knees first) and touch, open, hands off, the resident's own "finished". Shares of `dur` differ by resident: table in 2.

**WORK(dur)**, jobs of 20 s and more, `ends: 'time'`: 0 to 1 s looks the place over; to 2 s tool or stuff out of `at_stow`; **chapters**; last stroke at `leftSeen = 2.6`, finished thing under the hands by `.3`, tool put away.

**Chapters.** Set up · work · change side or posture · look it over · clear away. Three to six for a job of a minute, more for longer ones, lengths from `hk(spell, n)`. Inside a chapter **bouts** of 4 to 9 strokes. Stroke size ±20%, period ±12%, and about one stroke in twelve lands off its line and is set right (a motion, not a mistake with a cost). Chapters show posture and place, **never progress**.

**`ends: 'world'`.** Some jobs are ended by a check, not by their clock: worksite jobs offered with 900 s that end when the hands have done enough (R:2065-2081, R:3822-3840), `lab` (R:2662, R:2713), `graze` (R:3647, R:3850), husk and cord steps; for the husk's and cord's own spells reaching `dur` is even the *interrupted* case (R:3135, 3145, 3152, 3153). There `left` means nothing: **no closing phase is ever begun**. The stage of the lot in the ledger and the run's share are all that is shown; the ending is played after the event, over whatever comes next.

**Strokes** (`strokes(t0, t1, period, n)`): wind-up 45%, stop at the top 8%, fall 17% (speeding up), contact, stuck 10%, back 20%. The first blow lands one period after the work begins, the last at `leftSeen = 2.6` (`chop`, `fell`: `.6`). Contact sets the tool's head on the mark to 1 cm, a jolt runs up the arm (.05 s), chest (.08), head (.12), and loose bits fly.

**Weight**, from one number per thing (shell 0, coconut .2, grass .3, plank .4, log .6, hut piece .7, stone .8, long house piece 1): time to lift +40% at 1, dip of the hips 0 to 4 cm, lean against it 0 to 14 degrees, sway, grip width. The island's speed never changes.

### 3.2 Carrying, for every act

`load` runs whenever `holding` is set: walking, standing, talking, waiting, sitting. Putting a thing down for a talk is not allowed (the island says it is held).

| Thing | Dot | Lantern | Rakko ashore / afloat | Kamemaru |
|---|---|---|---|---|
| wood | across both forearms, palms up, against the chest | - | both arms round it, clear of the chest, upright waddle / across the chest, both forearms over it | - |
| piece | up to 1.1 m as the log; to 2.1 on the shoulder, one hand on it; longer, tail trailing | - | - | - |
| plank | flat under one arm, other hand on its edge | - | - | - |
| grass | hugged upright, head to the side of it | - | - | - |
| stone | on the belly, leaning back | on the tray, between two pads | low before the belly, a stop of .6 s every 3 to 5 steps, inside the pace / on the chest | - |
| shell | in one half-closed hand | - | in one paw held clear, three-legged / in the pouch, paws free | - |
| coconut, find | two hands | on the tray | two paws | in the notch between nape and shell edge (`at_nape`) |

**Lantern's tray.** In the present still (`cast/lantern/out/carrying-stone.png`) the stone covers the lower third of the ring and one side of it. The tray goes 8 to 10 cm further forward and lower if the front legs allow; while something lies on it the ring's signs stay in its upper half. To be shown in one still from a camera .5 m high before anything is animated.

### 3.3 The twelve blocks (`jobs.ts`)

`look`, `reach`, `hold`, `lift`, `walk` (with a thing), `lower`, `strike`, `push` (plane, saw, rub, drag), `press` (tie, twist, knead, thatch), `pour` (scoop, sow, spread), `offer` (hold out, receive), `judge`. Each is a function of `(snap, character, grip, u)` that writes channels, with the character's timing. The tables below only combine them.

### 3.4 Work above his head

Dot's palms reach .97 m up; squatting with the back bent he reaches a thing on the ground up to .41 m before him, a bench top .46 to .49 (`reach-check.mjs`, for the legs of section 5). For anything higher:

- **Fork**: a light rod in four sliding parts, .55 m closed, 2.0 open, with a wide padded fork. Out of the back pack, opened by a pull of both hands (.5 s), closed by a push.
- **Rope pull**, when the fork would have to be longer: the house's steps really use 2 to 4 m of rope each (H:16-24). Over the nearest standing post or beam; hand over hand, five **uneven** pulls leaning back, one slip of a hand's breadth caught with the foot.

Needed fork length [calc]: hut beams and boards 1.3 m; house plates 1.76 and 1.94; all else on the house's frame 2.1 to 4.3 m, because the island makes him stand on side `k % 4` whatever side the piece is on (R:969-977). So: **hut 4-17 and house 6-7 fork; house 8-23 rope; thatch courses 0-2 (edge 1.60 to 2.06 m) fork, 3-7 rope.** Stakes and post feet: by hand and hammer.

**These two are filmed first of all jobs**, with stick bodies, at 10 m. If a rod growing out of a pack reads as conjuring, the fork is a plain two-metre one that **leans at the building site** and is taken and put back. If the rope reads as nothing, the piece is walked up on its end against the frame instead.

### 3.5 Two bodies

`props.pair(giver, receiver, thing)`: the receiver's hands get their goals from the giver's thing. The island changes the owner in one moment (R:3756, R:2972). It does **not** wait for the receiver: he may be walking, working, asleep or have full hands. So:

- receiver standing, awake, hands empty and in reach: his hands are on it by `leftSeen = .4`, both hold until the change, the giver's open in the .3 s after; both look at the thing, then at each other;
- otherwise: the giver holds it out; the receiver turns and **takes it in the .6 s after the change**, the thing kept in the giver's paws until then; if he is out of reach it is laid at his feet and he picks it up with his next step.

## 4. Act tables

Columns: phases and what drives them; **contacts** as body marker to point on the thing, "must be seen to touch". Every row also has the load, gaze and tint layers, the work point (1.5), and the resident's own "finished" and "not there" (2). **(world)** marks a job that ends by the island's own check: no closing phase (3.1). A job not listed plays `look` toward its place. If `sure` turns false, hands open and withdraw in .4 s and the reaction to the event follows. A machine test compares every `task('…')` in the code with these tables, so a new job on the island shows up as a failing test (T13).

### 4.1 All four

| Act (task) | Phases and drive | Contacts / must touch | Way in, way out |
|---|---|---|---|
| Standing, `wander`, `look`, `visit`, `study-pause`, after a job | rest deeds with their memory (2.6); weight shift every 8 to 15 s; look at what is real: someone near, the drift find, sea, its last work | soles | any |
| Setting off, stopping, turning | `speed`, `togo`, `bendIn`: chest leans 3 degrees into the start, looks into a bend 1 s before, last step shortened | soles do not slide | |
| Held up (`r.blocked > 1.5`) | looks at what blocks, one way, the other; half a step in place | soles | outcome `blocked` |
| `approach`, meeting (R:3593-3611) | at 14 m head up; slows the arms; the last steps finish facing | soles | talk |
| Talk, `ask`, `say`, `tell`, `answer` | 2.5 | feet step round with the body | recheck, then the job |
| `fire` circle, both times of day (R:506-511) | sits once, own way; speaker watched; per line one or two answer, the rest stay still (2.5); rest deeds every 20 to 60 s; looks to the fire only when lit (R:440), and to an empty seat when someone real is missing. No hands held to the flame, no swaying together | seat on the ground, not in it | stands up when the task ends: hands first, then legs |
| `photo` 3 s (R:2042) | faces it, whole body still 1.2 s at `t = 1`; Dot lifts one finger to the screen's edge, Lantern narrows its ring, Rakko rises, Kamemaru stretches | - | |
| `shelter` by cause (`data.rain`, `data.worn`, else typhoon) | rain: stands under the roof looking out, shakes off once at `roof`; worn: sits, stretches as `wear` falls; typhoon: each its own storm row (sheet 2), eyes open unless `asleepHours`; the two animals are afloat | soles, belly, or water line | |
| `sleep`, `nap`, `doze` | first 3 s settle, waking is played **after** `woke`, over whatever comes next; a new spell of the same sleep plays nothing | body on ground, bed or water | |
| `find` 6 s (R:1711, R:1733) | PICK stretched: look 1.2 s, reach, lift; from 3.5 s turned over twice before the face, held still 1 s | hands to grips of the find | carry to the shelf |
| `shelve` 4 s (R:2489) | PUT onto the board at .55 m, next free place (R:775). The island's body stops up to 1.9 m from the board, so all the lead of 1.5 is needed | thing's underside to the board | its own "finished" |

### 4.2 Dot

Hands: `at_hand_l`, `at_hand_r`; grips from the kit (`grip`, and `grip_l`, `grip_r` once added).

| Act (task; code) | Phases and drive | Contacts / must touch | Tool, loose stuff, stand-in | Way out |
|---|---|---|---|---|
| `gather` 3.5 s, `woodtake`, `take`, `wallfetch` 4, `cord-takein`, `sail-takein` 3-5 | PICK; half-squat with a straight back; from a stack: by one end, then along | palms under the thing at a third and two thirds of its length; feet either side of it | copy from the touch, original veiled; from stacks a stand-in at `leftSeen < 1` | carry; `gone`: lifts what lies nearest, looks under it |
| `stow`, `woodstow` 3 | PUT onto the next place of the stack. `woodstow` leads straight on to a tree (`data.then`, R:3070-3072): no "finished", head already up toward the tree | thing to stack | stand-in stays until the stack is redrawn | the tree |
| `craft` 45-75, bench (R:1000) | log laid on the bench in the first 2 s (hands stay on it); WORK with `push`: plane, left hand holding the log's end, right on the plane, stroke .35 m, period .9; chapters: one side, turn it, look along it with one eye end, other side, sweep the bench with a forearm; hurried (`quick`): no looking along. The shape follows what the island is making: hut piece (only while `next < HUT.length`, R:4747), pier plank, raft part, house piece | plane's sole on the wood all the way; hand on wood | plane from the pack; shavings at each stroke; log thins and piece lengthens with `p` as today (one log, not two). `appears: now` | lifts it to its carry at `leftSeen < 1` |
| `place` hut 0-3 posts 7 s | .6-2.2 stands the post up in its place, foot first; 2.2-6.2 three rams with the whole body and foot stamps; 6.2-7 pushes it once with both arms straight | both hands on the post, foot of the post in the ground | stand-in from the start of the raise to `fly.m.visible` | turns away |
| `place` hut 4-17 beams, boards | .6-2.2 fork open, piece on it, up; 2.2-4.8 pushed home with three short pushes; 4.8-6.2 fork down, tie-off by a rope end pulled twice; 6.2-7 look up along it | fork under the middle; piece lies on post heads or beams | fork; stand-in | fork closed into the pack |
| `place` hut 18-23 stakes | stakes held in the left hand, hammer from 2.2, 6 blows, last at 5.8 | hammer head on stake top; left hand lets go before the third blow | hammer; stake goes down 2 cm a blow, home on the last | |
| `review` 8-18 (R:2858) | two steps back inside his cap; head one side, the other; comes forward, pushes it, turns away. A nod only for the last piece | soles | | next |
| `chop` 40-70, `fell`, `fuel` 60-90+ | WORK with `strike`, axe in both hands, feet wide, two alternate angles, period 1.35; a palm on the trunk between bouts and a look up the trunk; last blow at `leftSeen = .6`, then a step's lean back | axe edge on the trunk at .35 m high, same mark each time | axe; bark chips; crown shivers after each blow (small trees only; drawing), leaves fall. **No notch**: the island holds no half-cut tree | `felled`: head follows it down whatever he does next (3 s) |
| `cut` grass 60-100 | WORK: left hand gathers a tuft, right draws the sickle, tuft laid aside; a half step on every third | sickle at the foot of real grass blades; tuft in the fist | sickle; laid tufts (loose) are bound in the last 3 seen seconds into the bundle | hugs the bundle |
| `till` 60-110 | WORK with `strike`, hoe, period 1.25, then a pull of .25 m toward him; one half step back each bout | hoe blade 4 cm into the ground at the row | hoe; clods along the row | wipes the blade with a hand |
| `plant` 20-35 | four places (R:414): pinch, hole with a finger, drop, close with a flat palm, one push | finger and palm to the soil | seed (pinch), from the pack | |
| `harvest`, `harvest-early` 8 | four places, 1.7 s each: one hand under the fruit, the other twists; into the crook of the arm; early: faster, no pause. If another took them meanwhile the job ends with nothing (`gone`) | hand round each fruit | the fruit he has twisted off is his copy, the plant's own is veiled; all four into the pack in .6 s; cut short: `Fade` back | |
| `twist` rope 60-90 | WORK with `press`: sits, strands under one foot, both palms roll them away, period .8, then draws the finished end up and round the elbow | palms together on the strand; foot on its end | strand, coil growing (loose) | coil into the pack |
| `house` posts 60-90 `dig` | 0-60% hoe digs the hole at the post's place; 60-80% post stood up from the shoulder, foot slides in; to `leftSeen 3` stones and stamping round it; then look up along it | hoe to ground; both hands to the post; soles stamp | stand-in post only for the last 3 s in place; before that it lies beside the hole, one hand's reach | |
| `house` 6-7 plates; 8-23 rest of the frame, 30-50 | 0-15% lays the piece at the foot; WORK `press`: ties the rope to its end; 60% on: raise by fork or rope pull (3.4), held at its place in the last 3 s, two pulls to tighten. The ridge is a Group: `appears: now` | hands on rope or fork; piece on the frame | rope from the pack; stand-in; if cut short it is let down again | looks up along it |
| `house` thatch 0-7, 50-80, and repairs of what a typhoon took (`next` gives `ROOF_N - lost`) | bundle parted in four; each goes up by fork or rope to the eave line and is beaten with the flat of the fork; bundles lie there loose; last 3 s: a pull of the rope, the course settles by 5 cm into its place | fork under bundle; bundle on the course below | four bundles; the ring itself only as a stand-in in place, **never flying** | steps back, looks along the eave |
| `house` lattice 30-50, `appears: now` | WORK: a pole pushed in at the foot, bent, tied; moves along the wall 2 steps | both hands on the pole; pole in the ground | two or three loose poles; the lattice in the last 3 s | |
| `house` daub 90-140, `appears: now` | WORK `press`: scoop from the heap with both hands, thrown on, spread with the flat palm in arcs, .2 to 1.3 m high | palms flat on the lattice, moving on it | clay lumps, wet patches (loose); hands clay-coloured until the end | wipes palms on each other |
| `house` floor, desk, `appears: now` | on his knees: poles laid side by side and pressed; desk: raised by its edge, four blows at the legs | palms, hammer | stand-in last 3 s | presses on it with both hands |
| `wall` 40-70 (R:1148) | carries the stone to its place, PUT on `wallStone(i)`; WORK: turns it three times, shoves with both palms, tries its rocking, a small stone under it; course 3 from tiptoe | belly and palms on the stone; stone on stone | stand-in to the end | one flat push, turns away |
| `deck` 8 (R:1726) | on the last plank: kneels, slides the plank forward over the post (0-3 s), 4 blows (3.6-6.6), presses with a foot | palms on the plank's edge, hammer on its end; plank on the post | hammer; stand-in | |
| `lash` 30-50, `cord-lash` 40 | WORK `press`: log rolled against the last one, rope under, over, pull with a foot against the log | rope in both hands, foot on the log; log on log | rope; stand-in log from the start of the job (it is still in his hands by the island's count) at its place (raft drawn 1.2 m aside, R:817) | |
| `haul` 40-70 | WORK `push`: rope over the shoulder, body at 35 degrees, five steps on the spot of work then a rest; `quick` or a storm coming (R:4110): shorter rests, looks over his shoulder at the sea | rope to the raft's front log and round his hand; feet digging in | rope; sand; the raft strains 5 cm forward and back; the real move is one jump at the end (R:2888): in the last 1.2 s the raft is drawn sliding 1 m, the rest is the island's cut | looks back at it |
| `weigh` 40-70 | throws the rope over the roof (once each bout), ties it to a stake, pulls | rope in hands; rope on the eave | rope (loose, coiled back at the end) | |
| `husk-beat` up to 900 **(world)** | `strike` one-handed, period .7, husk turned by the other hand after each third blow; between bouts pulls the fibres apart and lays them aside; chapters by posture: sits, kneels, other hand | mallet on the husk on the board; other hand on its end, away on the blow | mallet; the husk is the one drawn there, at the lot's own stage (`worksite-looks.ts`) | after the event: stretches the hand |
| `husk-soak` 4 | PUT at the water's edge, arms to the elbow in the water, pushed under and held; needs the 1.8 m (R:1385): with the fork if he cannot | fork or palms on the husk | fork | drips |
| `husk-takeout` 4 | PICK from under the water, lets it run off, turns it to look at both sides | the same | fork | wet hands off to the sides |
| `cord-dry`, `sail-dry` 3-5 | PUT spread out, both arms wide, edge pulled straight | palms at two edges | the leaves or fibre as drawn there | |
| `cord-work` by `data.op` **(world)** | sieve: both hands shake a mat, .5 s; twist: as `twist`, thinner, on the thigh; ply: two strands from left and right hand crossed over a peg | palms on the strands | strands, coil | |
| `husk-clear`, `cord-clear`, `sail-clear` 3-5 | PICK of what lies there, all in one armful, into the pack or onto the heap | palms under the armful | the things drawn there | wipes the place once with a palm |
| `cord-hang`, `cord-unhang`, pot 3-5 | fork lifts the cord to the eave; pot on a crooked arm | fork under the cord or the pot's rim | fork | at `snapped`: stands with an end in each hand, looks up at the hook |
| `sail-work` by op **(world)** | cut leaves: sickle and pull; split: a leaf drawn over a blade held in the fist, long one-arm pull; weave: kneels, over and under with both hands, pulls the edge tight; mast: as `chop`, thin | hands on the leaves as drawn there; never past the island's own stage | sickle, blade | |
| `sail-rig` | as house frame, rope pull | hands on the rope | rope | |
| `voyage` out | the island judges at the raft. Go: the body is gone at once (R:3740-3745), so nothing is added. Not today: looks at the reason given in the report's own words (wind, dark, own charge, sea), then the raft, one hand on it | hand on the raft log | | |
| back home, `done` or `turnedback` | first 3 s ashore: legs find the ground (wide sway once), looks back at the raft, load on the back if any | soles | | |
| `chart` 40 (also offered as `survey`) | hand over the screen, slow sweep of the horizon in four holds; a find is shown only when the island counts it | - | | arm out to where it lies |
| `reef` 8, `replant` 20 | wades to his depth; PUT under water; shoots: as `plant`, wet | hands under the surface | shoots | drips |
| `charge` 600-1400 | sits, panel to the sun; turns a little after the sun; light grows with `charge` | seat, both palms on the ground | | gets up hands first |
| `ponder` | the three beats of thinking (2) from the first `ponder` frame while `thinking >= 0`; under 1.2 s only the hands stop | | | answer: head up, then the turn to the way |
| `ask`, `answer`, `tell`, `say`, `inspect`, `watch` with no row of its own | 2.5, toward the person or place | | | |

### 4.3 Lantern

Hands: `at_foot_fl`, `at_foot_fr` (petals open), tray `at_tray`. Jobs of 20 s and more: sits on its ring and uses both front feet; short ones: one foot, box moved back over the other three first.

| Act (task; code) | Phases and drive | Contacts / must touch | Tool, loose stuff, stand-in | Way out |
|---|---|---|---|---|
| Walk, `probe` | feet locked to the world; probe as today (M:398-409), foot on the **true** height; verdict seen (2.2) | sole on the ground | | |
| `fetch` stone, coconut, 3 s | PICK with one foot: petals open over it, close, foot turns up, onto the tray, which slid out at 0-.3. A coconut is taken exactly like a stone: **no tapping, no listening**, since a test would hint at what it cannot know | three petals round the thing; thing on tray pads | copy from the touch, original veiled | tray level, walks |
| `stack` 5 a stone | PUT from the tray onto stone `data[2]` (place R:3171); presses; dot checks level from two sides | petals on the stone; stone on stone | stand-in | after the 4th (last piece): a quarter circle, looks from the second place |
| `base` 6 (R:1724, from the shore; its place is 3 to 10 m out) | sets the stone on the sand before it (PUT to 2.6 s), both front feet on it, box low; one long shove at `leftSeen = 1.2`; the stone rolls down the beach along the true bottom line into the water and reaches its place as the island's own flight ends (1.4 s after the end) | petals on the stone until it rolls; stone on the ground all the way | stand-in rolling; ring on the water where it goes under | follows it with the box |
| `store` 3 (R:1797) | PUT on the shelf, but the petals **stay closed round a coconut until the island has judged it** (R:3029-3031). Good: petals open, thing stays. `badnut`: turned aside and laid on the ground beside the shelf, foot drawn back, box to the next thing | petals; underside on the board | stand-in | |
| `catcher` 20 | sits: four poles set, leaves laid from the tray | petals on each pole and leaf | loose poles, leaves; whole in the last 3 s | light under it |
| `pit` in spells, `pitDug` | sits at the edge: `pour` scoop with both feet, throws behind, period 2.2; hole **grows with `village.pitDug`** (kept progress, R:3841) | petals into the ground at the hole's floor | clods; hole mesh scaled by the true share | looks into the hole |
| `tool` 900-2400 | sits: bamboo held in one foot, other foot draws a blade along it | petals on the bamboo | shavings; tool in the last 3 s | turns it once under the dot, lays it on the shelf |
| `stackwood` 60+20n | one log at a time from the ground to the pile, count from `n`, about one each 20 s | petals round the log; log on pile | stand-ins only for the last log; before that, logs of the heap itself (loose) | |
| `assemble` 60-120, `wick` 600-900 | sits: holds one piece in each foot, brings them together, holds 4 s; wick: rolls fibre between two feet | petals; joint faces | parts as in the ledger | |
| `lab` hand work **(world)**: soak, knead, coil (`process-catalog.ts:142, 252-269`) | sits at the shelf where the island has it. Knead: both feet press, fold, quarter turn, period 1.6. Coil: one foot turns the base, other lays the roll, with the run's true share. Soak: pours, waits, touches. Chapters: turns its seat, leans to look from the side, scrapes a petal clean | petals on the clay, always one touching | clay lump = the reserved lot, true size; the vessel grows only by the run's own share | after the event |
| `lab` watching **(world)**: pot fire, oil, charcoal, tar | sits facing the fire place (drawn heading), leans in at each noted observation only | | | |
| `lab` 12 s: gauge, lamp, drying | PUT, one foot; then the dot reads it from left to right | petal tip on the gauge or lamp | | |
| Reading the gauge from afar (R:2629) | nothing invented: if the gauge is in sight, box and dot turn to it at `note`; if not, only a pulse | | | |
| `study-*` | as today (M:423-441), the slate unfolds from under the cradle in .8 s; one petal draws. `study-pause`: petal lifted, box up to the sky, stays so | petal tip on the slate | slate | folds |
| `explore` 30-90 | three looks: near ground, middle, far; feet turn it, box last | soles | | |
| `think` 400-1000 | star watch (2.2) | seat ring | | rises |
| `rest`, `sleep` | folds onto its ring | ring on ground | | unfolds |

### 4.4 Rakko

Paws: `at_paw_l`, `at_paw_r`; chest `at_hug`; on its back `at_belly`; pouch `at_pouch`; nose `at_nose`.

| Act (task; code) | Phases and drive | Contacts / must touch | Loose stuff, stand-in | Way out |
|---|---|---|---|---|
| Water's edge | `depth` in body heights: under .3 wades; to 1 half afloat, forepaws walk, seat floats; over 1 swims. Coming out: shake .9 s | paws on the bottom | drips, ring on the water | |
| `swim`, on the way | empty: belly down; loaded: on its back (3.2) | water line at a third of the body | | |
| `collect` 3 s | PICK: sniff, one paw touches, both close, held clear of the chest, to the nose, turned once | both paws on the shell; nose to 2 cm | copy from the touch, original veiled | shell in one paw, three-legged |
| `gather` log 3.5 s | PICK: rolls it to itself with both paws, hips and knees up under it, back rounded over it, comes up with both arms round | forearms under it | copy from the touch | waddle |
| `give` 2.5 | up on the haunches, holds it out, 3.5 | paws under; Dot's palms beside them only if he can take it | | lets go, is off |
| `pile` 3 | PUT on `pileAt(n)`: lays, lets go, nudges with one paw (the nudge moves it 3 cm into its true place), is off | shell on the heap; one paw | stand-in to the end | |
| `show` 5.5, `admire` | as today (C:184, C:228); parts also used by `give`. `admire` is never made: do not build | | | |
| `forage` 35-75 (x .6 when weak, R:1656), `k`, `under` | arch and tip (to 12%): back, then seat, feet leave the water last; bottom: one paw probes under a stone while the other holds on; every 5 s looks round; 80% on: comes with the food **if the island gives it**, else paws empty, one glance at them while it swims on; up from 86% | paw on the bottom, on stones | bubbles, sand puff | food to the chest, or `empty` |
| `eat` urchin 50-100 | on its back: bites it open at 10%, scoops with one paw, turns it; food shrinks in 5 steps; full roll at the end | food in both paws; paw to the nose | crumbs | grooming |
| `eat` crab 70-130 | legs first, held away from the face, one by one; then the shell | same | legs go one by one | |
| `eat` clam 60-120 | own stone out of the pouch onto the chest; clam in **both** paws; 4 to 7 blows, .32 s apart, .12 m high, bouts of three or four with a look between; look; from 60% open; eats; stone back into the pouch | clam's edge on the stone; both paws on the clam | stone; bits | roll |
| `groom` 60-200 | cheeks, forearms, chest, belly, feet, tail in turn, 6 to 12 s each, one full turn over between; paws of two different rhythms | paws on the fur they rub, always | wet fur smooth | |
| `shiver` 600-1200 | 2.3 chilled: chapters of rolling, rubbing chest, sides, feet | paws on fur | | |
| `float` 300-600 | on its back, rides the swell (`rough`), paws and feet in the air, one hind foot steers; every 20 to 40 s a deed | water line | | |
| `post` 8 (R:1725) | upright in the water: both arms round the post, stands it up 0-3 s, pushes it down with its whole weight three times (3.4, 4.6, 5.8), lets go and holds its top with one paw | forearms and chest on the post; post's foot on its base stone | stand-in to the end of `launch` | circles it once if time |
| `nest`, `ledge` 6 (R:1145-1146), `lash` with Rakko's own log | stone from the chest into the paws, tips over: seat and feet above water, comes up at 5 s, one look under | paws on the stone until it is under | stand-in goes down | |
| `seastone` 30-50, `under` 0 (R:1143) | the island keeps it at the surface: tail-up search, head under, three dips; at `leftSeen < 2` up, the stone held on its chest | paws on the stone | water rings | |
| `stonedrop` 3 | PUT on the heap, with a small push of the belly | belly and paws | stand-in | shakes one paw |
| `sleep`, `nap`, `doze` | 2.3; paws one after the other | paws on the eyes | | |
| `ponder` | 2.3 | | | |

### 4.5 Kamemaru

Flippers: `at_flip_l`, `at_flip_r`; nose `at_nose`; shell `at_pack`.

| Act (task; code) | Phases and drive | Contacts / must touch | Loose stuff | Way out |
|---|---|---|---|---|
| Crawl | heave and rest (2.4); shell follows the slope | flipper blades flat on the sand while they push; belly 0 to 2 cm above ground | sand, a shallow drag line for 3 s | |
| Swim | beat from `speed` and `rise`: down 20%, sweep 19, back 19, up 28, rest 14; banks by `turn`; standing on the spot (`swim` arrived, R:1780): slow treading, head looks for fish, no full strokes | | | |
| Water's edge | by `depth`: flipper tips push until it floats | tips on the sand | | |
| `graze` 2400-4200 **(world)** | bout: next patch looked at, neck down, 2 to 4 tugs sideways, head up, swallows with a stretch of the neck; one flipper steadies on the bottom; every fifth bout a slow turn of the drawn heading | beak at the foot of a real blade; flipper on the sand | torn blade tips | |
| Fish (`r.seen`) | only the neck follows | | | |
| `breathe` 46 s | up 14 s: flippers press off, 3 strokes, glide; top 18 s: head out, first breath at 1.5 s, looks round, second at 12 s; down 12 s: tips over, glides, flippers out, settles | sand under the belly at the end | sand cloud | goes on grazing |
| `sleep` at the bottom, on land | neck laid down in three steps; a breath each 60 to 240 s only ashore | belly, chin on the ground | | first the lids, 3 s later the neck |
| `bask`, `rest` | 2.4, two different pictures | belly, chin | | |
| `find` 6 s | 0-1.4 looks; to 2.6 snout touches and nudges it a hand's width; to 5 the **snout goes under it, the neck rises once**, it rolls down the nape and **settles in the notch between nape and shell edge**. Not over the crown: 25 cm of coconut over a smooth ball reads as balancing | thing on snout, nape, shell edge all the way (1 cm) | copy from the touch | long look back at it |
| Carrying | `at_nape`; body kept level | thing on the shell | | |
| `shelve` 4 | front flippers push the front up 12 cm; **neck raised beside the board, it rolls forward off the nape** along the neck and snout onto the board at .55 m; the last hand's width is a push of the snout. Both `find` and this are proved in one still each before `at_crown` or any rolling is built. If the board is out of reach (1.5): look and push, no touch claimed | nape, snout to thing, thing to board | stand-in | neck down, one slow blink |
| `survey` 60-120 (R:1722) | walks its eyes along the pier line: neck at each true pile place (`PILE_T`) in turn, 4 s each, one flipper presses the sand | flipper | | |
| `inspect` 120-300, `watch` 300-600 | long neck, changes of direction every 15 to 40 s, a deed when its cause is there | | | |
| Talk, circle | 2.4, 2.5 | | | |

## 5. What to add to the bodies now

**State of the files on 24 December** (headers read): none has a skin; none has any joint or marker named here except today's old ones. Lantern 50,722 triangles and 5 materials, Rakko 50,375 and 6, Kamemaru 38,220 and 1.

General, for all four:

- **Left and right**: +x is the body's **left**, in every file (the old model calls that side its right hand, M:129: go by the axis, not by the comment). Lantern's file has `FL` at -x: **rename before anything is animated**. Dot's tool stays in the +x hand.
- **Joints, skin and lower levels are made in the same pass.** Reducing a finished 50,000-triangle mesh first and cutting it into joints later means doing both twice. One named owner for all levels of all four (7).
- All joints and markers are in the `.glb`; drivers make nothing. Exact names below; a missing one fails the loading test. No morph targets.
- Neutral pose in the file: standing, arms hanging, no tool in any mesh. Rest pose = all channels zero.
- Per joint, in the file's `extras`: `limit` (min, max for x, y, z), `pole` for knees and elbows. Nothing of a limb typed in code.
- Same joints in all levels (25,000 / 8,000 / 2,000 / 800 for shadow); fingers, petals, lids, whiskers drop out at 8,000.
- Body numbers no longer depend on these bodies (the body of record is measured, 1.2). Still keep the sizes of `wt-kit/art/RULES.md`, or feet and labels part from the island's place.
- **Markers on all four** (empty nodes; y along a held bar toward the thumb, z out of the palm; under the kit's own naming `at_…`): `at_look` (between the eyes), `at_carry`, `at_chest`, `at_stow`, `at_light`, and one `at_sole_*` a foot at the middle of its sole with `len` and `wid`.

### 5.1 Dot (new export from `docs/proposals/look-b-diorama/blender/dot.py`)

| Priority | Joints |
|---|---|
| A | `JBody` (hips) > `JChest` (at the belt: bend -.2 to .6, twist .5, side .2) > `JNeck` > `JHead`; `JArmL/R` > `JForeL/R` > `JHandL/R` (three axes) > `JFingersL/R`, `JTipsL/R`, `JThumbL/R` |
| A | **longer legs**: `JThighL/R` at y .36, thigh + shin .32, `JShinL/R`, `JFootL/R` ankle .075, `JToeL/R`; torso and head give the 7 cm back so he stays 1.177 |
| A | markers `at_hand_l/r`, `at_shoulder` (shoulder carry), `at_stow` in the pack, `at_forearm_l/r`, `at_chin` (thinking hand) |
| A | screen: two eye joints `JEyeL/R` (scale and slide) with a lid plate each, or numbers in the material; **not morphs**. `JMouth` on its own joint, width fixed while waving |
| B | `JAntenna` (spring, two angles) |
| Hand shapes | open, flat, pinch, round (12 to 30 mm), hook: five sets of angles in `dot.ts` |
| Tools | `dot-dogu` of the kit (hammer, axe, hoe); plus **plane, sickle, mallet, blade, fork (4 parts), rope** in the same object, each with `grip_l`, `grip_r`, `at_work` (the edge) |

### 5.2 Lantern

| Priority | Joints |
|---|---|
| A | `JBody` > `JTop` (box: x -.35 to .30, y ±.5, z **±.28**, today ±.15; check in a still that the ball seat clears); `JHip/JThigh/JShin/JFoot` + `FL FR HL HR` (after the rename), ankle x and z; `JToeA/B/C` on the two front feet (the hind feet keep the same shape, closed) |
| A | seat ring (radius .12) under the lamp cage, marker `at_seat`; `JTray` sliding out from under the cradle, **8 to 10 cm further than in the present still and lower**, marker `at_tray` with two pads; `at_foot_fl/fr`: middle of the open petals |
| A | ring by part: `ringAngle`, `ringHeight` per vertex and four numbers in the material (brightness, upper half, lower half, disc). No width |
| B | `JHandleBack` swinging: its sign from behind; `JDot` moves ±.06 both ways |

Check first, in one still: a front foot folded in over the tray clears the ring; leg height can change by ±12 cm with the soles flat.

### 5.3 Rakko (its maker is at work now: hand this over before the file is closed)

| Priority | Joints |
|---|---|
| A | one soft body: `JHip` > `JWaist` > `JChest` > `JNeck` > `JHead`; `JThighL/R` > `JKneeL/R` > `JFootL/R`; `JArmL/R` > `JElbowL/R` > `JPawL/R` > `JCurlL/R` (toes as one); arm 15% longer inside the fur. Present so far: `pawL`, `pawR` only |
| A | markers `at_paw_l/r`, `at_hug` **a paw's width clear of the chest, below the scarf**, `at_belly`, `at_pouch`, `at_nose`; own stone (`rakko-ishi`) with its rest place in the pouch |
| B | `JLidL/R` from the present fold down, small lower lids; `JTail`, `JTail2`; scarf ends `JScarf1/2` |
| C | `JWhiskL/R`, a `wet` number for the coat |

### 5.4 Kamemaru (same: before the file is closed)

| Priority | Joints |
|---|---|
| A | `JNeck` with a slide `z` -.04 to +.10 **and pitch enough to raise the head 20 cm over the shell's line**; `JHead` with its own x, y, z; `JFrontL/R` > `JWristL/R` (half way along the flipper), shoulder skin following the arm; `JBackL/R` with a fan of 50 degrees |
| A | markers `at_nose`, `at_nape` (the notch), `at_flip_l/r` at the blade, `at_belly`, `at_chin` |
| B | lids exist (0 to 1); `JSprout` spring, `JLeafL/R` |
| C | `JTail`, `JTipBackL/R`; `at_crown`, `at_pack` only if the still of the nape fails |

No slit in the mouth.

### 5.5 Things (for the kit's makers)

`grip_l`, `grip_r`, `r`, `as` (bar, edge, under, rim, pinch) on everything that is carried or worked on: `maruta`, `ita`, `koya-*`, `ie-*`, `sanbashi-ita`, `ishi`, `coconut`, `hyochaku`, `takigi`, `tsubo`, `abura-zara`, `takezao`, `nawa`. Until they come, `props.ts` computes grips from the bounding box: a third and two thirds of the long side. So nobody waits.

## 6. Tests

### 6.1 By machine: `npx tsx --import ./scripts/node-assets.mjs scripts/acting-check.ts [resident] [scene]`

It loads the real joints from the `.glb`, runs the real `Actor` at 60, 30 and 20 steps a second, and with updates left out at random (the island's step is at most .05 s, `main.ts` 3758; far residents update every second or fourth time), over **scenes**, without drawing. A scene is a list of snapshots over time made to the island's own numbers. **One scene for every row of section 4**, on level ground and on a 10 degree slope, with ways of 1, 2.5 and 6 m, coming from the far side, from the near side and across; and one with the resident worn.

| | Test | Passes when |
|---|---|---|
| T1 | **Hand to thing** in grip, lift, carry, use | marker to grip at most 1.0 cm for 95% of frames, 2.0 worst; both hands where the table says two. On a blow, tool edge to the mark 1.5 cm. A listed exemption (shelf after a short way, low thing at the water's edge, receiver not ready) must show **no** contact claimed, not a wrong one |
| T2 | **Touch comes first** | before the thing first moves, the hand has been on it .1 s; no thing moves without a hand, tool, rope or gravity on it; on the frame of the island's change, thing to its true place 1 cm and 2 degrees; one image of a thing at a time, never none, never two |
| T3 | **Feet** | a foot that is down moves at most 5 mm (worst 10) in the world; at least one foot down for walkers |
| T4 | **Ground** | soles -1.0 to +1.0 cm while down; no part lower than 1.5 cm in the ground (bellies and seats 2.5); no hand inside the thing by more than 1.5 cm |
| T5 | **Joint limits** | none broken; knees and elbows never flip sides (pole angle changes under 40 degrees in a frame) |
| T6 | **Work point** | offset within `Work.cap`; the drawn pace between 80 and 120% of the island's while it walks; one stop, not two; thing outside the feet (stand-off ±5 cm); never inside a solid, in too deep water or in another resident; back to 0 within 3 m of walking for ordinary jobs; snapshots frozen and unchanged |
| T7 | **No pops** | no joint faster than 14 rad/s (Kamemaru 3); second difference of every marker relative to the root at most 2.5 cm at 60 steps, except 2 frames at a declared blow. Every ordered pair of acts, cut at random moments and at each phase; coming back into view; an ending of a **(world)** job at any moment |
| T8 | **No draws, no garbage** | in the arithmetic: `Math.random` throws during `update`, three.js constructors 0, heap growth over 100,000 updates under 1 MB, four under .10 ms. In the page: count of draws equal over the **first drawn frame, first shadow pass and first change of level** of each body |
| T9 | **Nothing told early** | each scene twice with only the hidden fact changed (prey or none, weak or not, bad or good coconut, job about to fail), at equal `dur`: all channels equal until the island tells it |
| T10 | **Reads** | each `Sign` measured after the springs: 9 px at 10 m from at least three of front, side, back, three-quarter; held .6 s |
| T11 | **Balance** | standing still, the middle of the body lies over the feet (within 2 cm) unless leaning on something |
| T12 | **Same at any rate** | poses at 60, 30, 20 and with gaps differ by at most 1.5 cm at the end of each phase |
| T13 | **Truth and cover** | every expression and event names a source; the source **can fire for that resident** (a scene fires it); every `task('…')` in the code has a row; no unknown name |
| T14 | **Files** | all joints, markers, limits of section 5 there; +x left in all; triangles in budget |
| T15 | **Repetition** | one hour of one resident from a recorded life, run without drawing: no outline deed twice in 10 minutes, no signature twice in 30, no deed over 6 an hour |

`tools/lab/life-guard/acting-life.ts` (`npm run check:acting:life`): the same seed and hours in the real app with `?look=1` and `?look=2`, **a body in the camera's view**: number and order of `Math.random` calls, saves, photographs' eye and subject, diaries, positions every second: **all equal**. It must run under the page clock of `tools/lab/life-guard/app-check.ts` (Kamemaru's wave reads `performance.now()`, R:3472; under a free clock even two runs of the old drawing differ). That tool marks its state before its last 20 painted frames unless `PAINT=all`: one run with `PAINT=all` is part of the gate. Then `check:look`, `check:look:app`, `check:look:browser` and `scripts/model-size-check.ts` as they are.

### 6.2 For eyes: `node tools/lab/acting/film.cjs <resident> <scene> [--at 5|12|15] [--shade]`

Makes, on the builder's own machine, one page a scene: a **strip** of 12 frames from the phase table at 5 m and 12 m, the stream's 70 degree lens, 1080p, cropped; the same as a **black shape** at 15 m, the thing hidden; a **film** at 30 pictures a second, 6 to 20 s, from the island's own path, not a bare stand; a **trace** of each hand, foot and thing, contact spans marked.

**Before anything is animated: the confusion sheet.** All states of one resident as black shapes on one page (standing pose only). Someone who has read none of this names each. Pairs that are mixed up are redrawn. A day's work; it saves the rest.

Judging, by someone who did not build it, sound off, not told the act:

| Question | Passes |
|---|---|
| From the black strip: what is it doing? | right in 4 of 5 acts |
| From the film at 12 m: what does it hold, is it heavy or light? | right in 4 of 5 |
| Which of the four is it, bodies replaced by boxes, same reach? | right for all four |
| **What does it feel?** | any answer of sad, scared, proud or lonely is a fault |
| **Did it work or not?** (a job that failed, an ordinary finish, a confirmed try, mixed) | right in 4 of 5; ordinary and confirmed told apart |
| **Why has it stopped?** (thinking after something new, and after a failure) | names what it looked at |
| **The long watch**: one resident for an hour at four times the pace, a tally of whatever is noticed twice | no deed over 6 an hour, no signature over 2 |
| Freeze anywhere: would it fall over? | no |

Films the owner should see first, each about 20 s at 10 m: Dot fetches a log, planes it, fits it with the fork · Rakko gathers a shell and lays it on its heap · Lantern stacks a cairn · Kamemaru finds a coconut and carries it off · Rakko hands Dot the log · the four at the evening circle · **Rakko comes up with empty paws · Dot finishes an ordinary beam and just goes on · Dot stops to think, once at something new, once after a failure.**

## 7. Split of the work

Six workers, each on a machine of its own, from branch `look/acting`. The shared part is two jobs: one alone would hold up the other five.

| Part | Owns (only they edit) | Delivers, in order |
|---|---|---|
| **S-a Ground** | `src/robots/acting/{types,snapshot,index,actor,material,math,rig,feet,stance}.ts`; the lines in `residents.ts`, `items.ts`, `main.ts`, `land-shadow.ts`; `scripts/check-manifest.mjs`; `scripts/acting-check.ts`, `scripts/acting-life-check.ts`, `scripts/fixtures/acting/shared.ts` | 1 **contract push**: `types.ts` as in 1.3, `math.ts`, `Actor` with layers 1, 2, 9, 10, stick bodies with the names of section 5, scene runner with T1-T8 · 2 **gate**: Kamemaru's body in the island's own material, skinned, day, night, shadow; cost measured in the page; answer to all: skin or merged parts · 3 body of record, taps, places split from drawings; life check **equal** · 4 work point on real paths |
| **S-b Jobs and talk** | `acting/{hands,jobs,gaze,talk,react,state,deeds,props}.ts`, `tools/lab/acting/` | 1 fork and rope, filmed with stick bodies (3.4) · 2 confusion-sheet page and film tool · 3 hands, clocks, chapters, props with `veil` · 4 talk, events, deeds · 5 `pair` with D and R · 6 the long watch |
| **D Dot** | `acting/dot.ts`, `scripts/fixtures/acting/dot.ts`, `art/objects/{dot,dot-dogu}`, `public/models/{dot,dot-dogu}.glb` | 1 body and tools with all levels · 2 confusion sheet · 3 walk, load · 4 the three-part test: gather, craft, place · 5 rest of 4.2 · 6 sheet 2.1 |
| **L Lantern** | the same for `lantern`, `lantern-slate` | 1 rename, petals, seat, tray, ring halves, tilt; stills of tray and foot · 2 confusion sheet · 3 lock of the feet, probe on true ground · 4 fetch, stack · 5 lab, pit, pottery · 6 sheet 2.2 |
| **R Rakko** | the same for `rakko`, `rakko-ishi`; after its present maker has closed the file | 1 spine, knees, elbows, lids, pouch · 2 confusion sheet · 3 walk, water's edge, swim, roll · 4 collect, pile, gather, carry, give · 5 dive, meals, post, nest · 6 sheet 2.3 |
| **K Kamemaru** | the same for `kamemaru` (`acting/kamemaru.ts`); after its present maker has closed the file | 1 neck, wrist, nape; **first of all bodies to S-a for the gate**; still of the nape · 2 confusion sheet · 3 crawl, swim, edge, breath · 4 find, carry, shelve · 5 rest of 4.5, sheet 2.4 |

All lower levels of all four bodies: **R's worker** is the named owner (fur is the hardest case), the other makers hand over their full bodies with joints.

Rules: nobody edits another's file; a wish to the shared part goes as a scene that fails, with one line of why. Shared numbers change only by S-a or S-b, with a note. A character may use a block of its own in its own file. A part is done when its scenes pass T1 to T15, its films are judged, and the life check is equal with it switched on. Merge order: contract, gate, S-a 3, then any order; each character has its own switch `?act=dot,rakko`; without its file or switch the old drawing shows.

If time runs short, cut from the bottom: sails and cords by op, lattice, daub, tool making. Never cut: feet, load, gaze, touch, thinking, water's edge, the difference between "worked" and "did not".

## 8. Doubts, and how each is settled

| Doubt | Settled by |
|---|---|
| Skinning in the island's material, with pictures, fur and shadow; its cost on the streaming PC | S-a 2, the gate; else merged parts |
| A drawn body up to 1.3 m (shelf 1.9) from the island's point: camera aim, neighbours, Lantern's width before the shelf | S-a 4, film of `gather`, `craft`, `place`, `shelve` from the stream's own camera. If odd: cap .60, and post, wall and shelf jobs lose touch on far-side arrivals |
| 20% faster over the last metres: seen as a hurry? | same films; 12% over a longer way is the fallback |
| Fork and rope read as work, not as conjuring | S-b 1, before any other job |
| Rakko upright with a log at .35 m/s: 1.75 steps of each foot a second | R 4 film. Else drags the log under one arm |
| Lantern on three feet while one works: the balance line is .035 m clear; box tilt .28 and tray clear of ring and legs | L 1 stills, T11; else it sits for every job over 2.5 s |
| Kamemaru's find up the nape, and off again to a board at .55 m | K 1 stills, T1 on `shelve`; fallback in the table |
| Dot trailing a 3.7 m plate between trees | film; the tail may cross a trunk. Accepted: the island counts him .38 m wide at most |
| Rope over the frame where no post stands yet | house step 6 uses the fork; from 8 on two plates stand |
| Whether the deeds of 2.6 are enough for an evening's stream | T15 and the long watch |
| All angles, times, cycles, distances here | [judged]; each character's maker tunes them inside the tests |

## 9. For the island's side, not to be acted round

Reported, not changed here. Each would alter positions, timing or lives and needs the owner's word: some jobs whose `done()` changes nothing are still reported as `done` (R:2886-3121, list in 1.2, 6); Rakko's `seastone`, `nest`, `ledge` never go under (R:3843); Kamemaru's sleep breath never comes (2400 s against tasks of 1800); in a typhoon he shelters at the surface (R:3844); arrived in `swim` he stays on the spot (R:3816); worker stands on side `k % 4` of the house, whatever side the piece is on (R:974); the raft jumps 45% of the way when hauled (R:816); lives already depend a little on where the camera is (R:4246 with M:191). `admire` is dead code (R:3433).

## 10. Only the owner can answer; until then the default holds

1. **Fork and rope for high work.** They are drawn tools the island does not count. Default: yes.
2. **Lantern's feet as hands** (instead of two thin arms). Default: yes.
3. **How far feeling may go.** ADR 0004 allows body, attention, purpose and result, not joy, sadness or fondness. Everything here keeps to it. Default: unchanged.

## 11. What the second edition corrected

| Was wrong | Now |
|---|---|
| Events tapped behind `report`'s guard: Lantern and Kamemaru would have had none | one tap ahead of the guard, for all four (1.2, 5) |
| "Never past the stand point, at most .60 m": hands would have missed posts, walls, plots and shelf by up to 1.7 m | the work point, arriving together (1.5) |
| Host functions that search for and store a place when first asked | stored places only (1.3) |
| Skeleton and morph pictures drawing chance on the first drawn frame | made at load inside `quietly`; no morphs (1.8) |
| Lending a matrix to an instance: a jump at `take()` | `veil` and an own copy (1.2, 11) |
| Jobs that end by a check given a closing phase that never plays or plays early | `ends: 'world'` (3.1) |
| Base branch, paths, triangle steps, 7-step test, cost figure | 1.1, 1.8, 6.1 |
| Signs too small or eaten by the springs; Lantern's ring width; Kamemaru's neck in front of his shell | sizes after springs, leg height, raised neck (2) |
| Sunk chest, hanging arms, dim and tilted ring: sadness nobody holds | setback is attention (2) |
| Dice for the size of a reaction; four residents patting things | the world's own weight of the event; one verb each (1.6, 2) |
| A tap on the coconut that hints at a test | gone; petals stay closed until the island has judged (4.3) |
| No plan against repetition | 2.6, T15, the long watch |
