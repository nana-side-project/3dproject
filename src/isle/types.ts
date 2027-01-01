// The contract between the isle and all who ask of it (ADR-to-be: one door, real pieces, no plans). No three.js, no DOM, no clock, no chance of
// the page's, nobody's name: the isle knows neither who asks nor why (scripts/isle-wall-check.ts). Changed only in a small change of its own.
// Not told by the types: 20 steps a second; a body's own frame is left +x, up +y, ahead +z (rideAt); head 0 looks along +z, as the
// residents' (x += sin(head), z += cos(head)). A rod, a cord: d0, d1 are how thick it is at either end. A flat thing or a stone (bundle, plate, stone,
// litter): len along its own x, d0 wide along z, d1 thick along y. The book counts a stuff's `mg` under its name and all `water` under 'water'.
// `from` of a wind is a heading too: 0 is a wind that comes from +z. A drive is not in the save: an actor gives it anew every step; the log keeps it only when it changes.
export type V3 = readonly [x: number, y: number, z: number];            // island metres, y up
export type Q4 = readonly [x: number, y: number, z: number, w: number];
export interface Pose { p: V3; q: Q4 }                                   // p: the piece's middle; a rod lies along its own x
export type PieceId = string; export type JointId = string; export type HoleId = string; export type ActorId = string;

/* ---------- matter ---------- */
export type Shape = 'rod' | 'bundle' | 'plate' | 'stone' | 'cord' | 'litter';
export type End = 'raw' | 'broken' | 'cut' | 'fork' | 'point' | 'root';
export interface Piece {
  id: PieceId; stuff: string; shape: Shape;       // stuff: a row of stuff.ts ('drift-wood', 'branch-wood', 'pandan-leaf'...)
  mg: number; water: number;                      // dry matter and water in it, whole milligrams
  len: number; d0: number; d1: number; bend: number;   // m; d0 at end 0 (x = -len/2), d1 at end 1; bend: crook as a share of len
  ends: readonly [End, End];
  cut?: { x: number; done: number };              // a cut begun: where along it, share through (0..1)
  edge?: number;                                  // cm2 of wood a second it cuts; none: it has no edge
  seed: number; from: string; made?: ActorId;     // its looks; what it was ('drift@-115.8,-324.3', by place and not by number; 'p12'); who last worked it (memory, never a permission)
  at: { on: 'ground' | 'work' | 'held' | 'set' | 'afloat'; pose: Pose; by?: ActorId };   // set: placed, but a hand is still on it
  fell?: { pose: Pose; tick: number; ticks: number };   // for the picture: where it fell from, when, how long
}
export interface Hole { id: HoleId; p: V3; r: number; deep: number; loose: number }   // loose: mg of sand lying beside it
export type JointKind = 'rest' | 'fork' | 'earth' | 'tie' | 'hand';                 // later: notch, peg, turn, moor
export interface Joint {
  id: JointId; kind: JointKind; a: PieceId; b: PieceId | HoleId | 'ground' | `fixed:${string}` | `hand:${ActorId}`;
  p: V3; n: V3;                                   // where they truly touch, and the way the contact pushes a
  tight: number; deep?: number; cord?: PieceId; gave?: boolean;    // tight 0..1: half tied holds half
  lim?: number;                                   // hand: the lift of the one who holds, kg (so that settle need not know bodies)
}
export interface Flow { tick: number; stuff: string; mg: number; why: 'laid' | 'sea' | 'tree' | 'rain' | 'old' | 'burnt' | 'eaten' | 'rot' | 'lost-at-sea' | 'dried' }
export interface Book { open: Record<string, number>; in: Flow[]; out: Flow[] }     // per stuff: in the pieces = open + in - out

/* ---------- bodies ---------- */
export interface BodySpec {                       // everything the world knows of a body
  r: number; tall: number; step: number; long: number; low: number;   // m: half its width, its height, what it steps over; lying down: its length and height
  walk: number; swim: number; breath: number;     // m/s, m/s (0: stays in its depth), s under water (trial: not used)
  up: number; out: number;                        // m: how high its hand gets; how far before its own edge
  lift: number; drag: number; girth: number;      // kg clear of the ground; heaviest piece it drags by one end; m, an armful
  fine: number; dig: number; cut: number;         // speed factors on the table's times (1 = the base)
  ride: 'arms' | 'chest' | 'nape' | 'tray'; rideAt: V3;   // where a load is carried, for the picture and for what it bumps
}
export interface BodyState { spec: BodySpec; p: V3; head: number; hold: PieceId | null; drags: PieceId | null; lies: boolean; wet: boolean; felt: Felt }
export interface Felt { rain: number; wind: number; sun: number }                   // the share of each that reaches it here, 0..1

/* ---------- asking ---------- */
export interface Drive { go: number; pace: number; keep: boolean }                  // heading (rad, by 1 degree), 0..1 by 0.05, go on with the work in hand
export type Act =
  | { do: 'take'; id: PieceId } | { do: 'drag'; id: PieceId; end: 0 | 1 }
  | { do: 'set'; pose: Pose; foot?: HoleId }      // offer what it holds to a place: the world slides it to the nearest true touch
  | { do: 'raise'; id: PieceId; end: 0 | 1; to: V3 }                                // lift one end of something lying (half the weight)
  | { do: 'press'; id: PieceId; end: 0 | 1 }      // push a thin end into soft ground, no hole
  | { do: 'lie' } | { do: 'up' }
  | { do: 'let' } | { do: 'drop' }                // hands off what is set; put down what is held, beside it
  | { do: 'dig'; at: V3; deep: number } | { do: 'pack'; hole: HoleId }
  | { do: 'snap' | 'cut'; id: PieceId; x: number } | { do: 'point'; id: PieceId; end: 0 | 1 }
  | { do: 'tie'; a: PieceId; b: PieceId } | { do: 'undo'; joint: JointId }
  | { do: 'push'; id: PieceId; way: V3 } | { do: 'stop' };
export type Why = 'gone' | 'out-of-reach' | 'hands-full' | 'hands-empty' | 'too-heavy' | 'too-wide' | 'touches-nothing' | 'no-room'
  | 'too-hard-here' | 'needs-edge' | 'needs-cord' | 'too-thick' | 'too-short' | 'others-hand' | 'not-dry-land' | 'full' | 'tied' | 'not-a-deed';   // tied: a cord holds it; undo that first
export type Answer = { ok: true; took: number; id?: string } | { ok: false; why: Why; by?: number };   // took: seconds of work it will need (0: done); by: how much too far or too heavy
export type Happening = { tick: number; who?: ActorId; what: 'began' | 'stopped' | 'done' | 'swayed' | 'sagged' | 'slid' | 'parted' | 'snapped' | 'fell' | 'wetted'; ids: string[]; p: V3; much?: number };

/* ---------- what an asker may see, and the door ---------- */
export type SeenPiece = Readonly<Pick<Piece, 'id' | 'stuff' | 'shape' | 'len' | 'd0' | 'd1' | 'bend' | 'ends' | 'edge' | 'cut' | 'at'>> & { heft: 'light' | 'heavy' | 'drag' | 'no' };
export type SeenJoint = Readonly<Pick<Joint, 'id' | 'kind' | 'a' | 'b' | 'p' | 'tight' | 'gave'>>;    // never how near its limit it is
export interface View { tick: number; me: Readonly<Omit<BodyState, 'spec'>> & { spec: Readonly<BodySpec>; doing: { do: Act['do']; share: number } | null };
  pieces: readonly SeenPiece[]; joints: readonly SeenJoint[]; holes: readonly Readonly<Hole>[]; heard: readonly Happening[];
  ground(x: number, z: number): { h: number; soft: number; water: number } }
export interface Door {                           // the only thing an asker is given
  ask(a: Act): Answer; drive(d: Drive): void; view(): View;
  feel(a: Act): (Answer & { pose?: Pose; touches?: { p: V3; what: string }[] });   // the same checks, nothing changed. Never whether it will hold
}
export interface Actor { step(door: Door, dt: number): void }                       // habit, AI, a person's keys, a script, a played-back log

/* ---------- the world ---------- */
export interface Land {                           // given by the host; the same for page and check
  h(x: number, z: number): number; soft(x: number, z: number): number; water(x: number, z: number): number;   // soft 0..1: sand one can dig; water: m over the ground
  blocks(x: number, z: number, r: number, y0: number, y1: number, step: number): { x: number; z: number; r: number; y1: number } | null;   // trunks, rocks, old work (never the isle's own)
  logs?(x: number, z: number, r: number): readonly { x: number; z: number; len: number; turn: number; d0: number; d1: number }[];   // the beach's own logs, for the stock: turn about the upright, d0 the thicker end (at -x), d1 the other
}
export interface Sky { rainMmH: number; windMs: number; gustMs: number; from: number; sun: V3 }                 // from: where the wind comes from, rad
export interface Isle { v: 1; seed: number; tick: number; next: number; pieces: Record<PieceId, Piece>; joints: Record<JointId, Joint>; holes: Record<HoleId, Hole>;
  bodies: Record<ActorId, BodyState>; deeds: Record<ActorId, { act: Act; share: number } | null>; due: { tick: number; ids: PieceId[]; gave: JointId[]; parted: JointId[]; free: PieceId[]; again: boolean }[]; taken: Record<string, 1>; book: Book }
export type LogRow = readonly [tick: number, who: ActorId, what: Act | Drive | Sky];   // who '': the sky, when it changed

/* ---------- pure parts behind the door (pieces and numbers in, numbers out) ---------- */
export interface Touch { p: V3; n: V3; with: PieceId | HoleId | 'ground' | `fixed:${string}`; kind: 'rest' | 'fork' | 'earth' }
export interface Hold {
  lay(x: Piece, want: Pose, near: readonly Piece[], holes: readonly Hole[], land: Land): { pose: Pose; touches: Touch[] } | null;   // null: no true touch within 0.10 m
  settle(pieces: readonly Piece[], joints: readonly Joint[], load: Sky): { use: Record<JointId, number>; gave: JointId[]; parted: JointId[]; free: PieceId[] };
  fall(free: readonly Piece[], rest: readonly Piece[], land: Land): Record<PieceId, { pose: Pose; ticks: number }>;
  felt(at: V3, size: V3, pieces: readonly Piece[], land: Land, sky: Sky): Felt & { dry: boolean[] };   // dry: 8 x 8 points of the ground under the body
}
export interface World { readonly isle: Readonly<Isle>; enter(id: ActorId, spec: BodySpec, p: V3): Door; step(sky: Sky): readonly Happening[]; save(): string; log(): readonly LogRow[] }
export interface MakeWorld { (land: Land, hold: Hold, from: string | { seed: number; opening: Piece[] }): World }
