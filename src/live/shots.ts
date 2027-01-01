// ?film=1: the words between the storyteller (story.ts), the lens (lens2.ts) and the pictures of island, sea and sky
// (sky2.ts). Types, and the few rules all three keep.
//
//  The storyteller ASKS: `want` — the pictures it may need next, the likeliest first, long before it needs them. Asking
//    again with the same id is the same ask. What is no longer asked for is let go (not the one on the air).
//  The lens ANSWERS, for each: 'looking', 'none' (no good place: ask for the next larger size, never take a bad close one),
//    or 'good', with how good. It searches off the air, a slice a frame, and HOLDS what it found: `Stand.ok` is asked twice
//    a second, and when it says no the place is looked for again.
//  A cut is TAKEN by the storyteller: `take(id)` — on the air from the next frame; false: no good place, nothing changed.
//    The lens never cuts by itself, except inside a `rig` picture (cam2.ts's own changes of side).
//  The DRONE goes along: a resident is drawn only within 160 m of it. A shot with a `who` brings it to that one; one with
//    none leaves it where it is, with the one last followed. The lens itself may stand anywhere: shore and plants are packed
//    round it.
//  A FAR cut (lens to lens over FAR_M) is straight too: the plants there are laid out in its own frame. Counted in `stats.far`, but not
//    those to and from the pictures of the island, the sea and the sky (`skyShot`).
//  Nothing here draws chance or is read by the life. The storyteller reads the residents as they are; never what is drawn
//    ahead of its time (`task.data.prey`), never Math.random.
import type { Shot2, World2 } from './cam2';
import { NEAR_M } from './fleet';
import type { Box } from './drawn';

export type V = { x: number; y: number; z: number };
export type Size = 'island' | 'place' | 'figure' | 'face' | 'hands' | 'seen';
/** How wide each is, in steps: two pictures running are at least a step and a half apart, or 30° (story.ts). */
export const WIDE: Record<Size, number> = { island: 5, place: 3.5, figure: 2, face: 0.5, hands: 0, seen: 1.5 };
/** The size to ask for when there is no good place. */
export const LARGER: Partial<Record<Size, Size>> = { hands: 'figure', face: 'figure', seen: 'figure', figure: 'place', place: 'island' };
/** Why an island, sea or sky picture comes now: without a join, none. */
export type Join = 'lookedUp' | 'hangsOn' | 'between' | 'over';

export interface Shot {
  /** One ask: `thread/beat`. */ id: string;
  size: Size;
  /** Whom it is of, and to whom the drone goes. */ who?: string;
  /** What it is of: the thing looked at, the place entered. */ about?: V | null;
  /** Waiting ahead: where `who` will stand, which way it will face there (null: not known), and what it will do. */
  ahead?: { x: number; z: number; head: number | null; kind: string };
  join?: Join;
  /** s on the air: at least, at most; and what ends it in between. */
  min: number; max: number; until: 'gaze' | 'enter' | 'leave' | 'outcome' | 'after' | 'time';
}

/** Whether it is one of sky2.ts's: the whole island, or a place of its own finding. */
export const skyShot = (s?: Pick<Shot, 'id' | 'size'> | null) => !!s && (s.size === 'island' || s.id.startsWith('sky:'));

/** A place found for a shot. */
export interface Stand {
  eye: V; fov: number;
  /** What the lens looks at, asked every frame (null: as it was). */ aim(): V | null;
  /** Where in the picture that lies: −1..1 to the right, −1..1 up. */ at?: [number, number];
  /** 0..1 and over; under GOOD it is none. */ score: number;
  /** Whether it is still good (asked twice a second, on the air and off). */ ok(): boolean;
  /** Whether it is over at once (on the air, asked as often): it has come too near. */ done?(): boolean;
  /** Going along with `who`: the picture is cam2.ts's own for it (on land, under the water, afloat, at the fire). */ rig?: true;
  /** One that goes along with a body on its way: where the lens is now (each frame, held or on the air, before `aim`). */ move?(dt: number): V;
}
export const GOOD = 0.3;
/** Looks for the places of some sizes: one step at a time, each `yield` a moment to stop ('wait': no more this frame). Null: none. */
export interface Maker { sizes: readonly Size[]; /** Only some of the asks of its sizes (sky2.ts: the wishes' own); none: all of them. */ mine?(s: Shot): boolean; find(s: Shot, w: FilmWorld): Generator<undefined | 'wait', Stand | null> }

export type Answer = { state: 'looking' } | { state: 'none' } | { state: 'good'; score: number };
export interface OnAir { shot: Shot; /** s on the air */ age: number; /** s since it was last good */ lost: number }
export interface Lens {
  want(shots: readonly Shot[]): void;
  answer(id: string): Answer;
  take(id: string): boolean;
  on(): OnAir | null;
  readonly stats: { cuts: number; far: number; searches: number; none: number };
}

/** One that flies or swims: where it is, its way (m/s), how large (m). who: a resident. */
export interface Flier { p: V; v: V; size: number; who?: string }

/** What the lens and the pictures of the island see of the world: main.ts has the one there is. Only read. */
export interface FilmWorld {
  /** For cam2.ts's searches (null: not on the island). under: with the reef, the lens in the water. */ world(under?: boolean): World2 | null;
  clockMs(): number;
  list(): readonly any[]; who(id?: string): any | null;
  /** As drawn: a face and the way it looks; a hand or paw. Null: not drawn. */
  eye(id: string): { at: V; dir: V; /** the head's own upward */ up?: V } | null; hand(id: string, side: 'l' | 'r'): V | null;
  /** As drawn, in boxes: its body, and what it has in hand or works on ('thing'). */ boxes?(id: string): Box[];
  /** The picture on the air now, and of whom (lens2.ts puts it here for the makers: the next is to be another picture). */ airing?(): { size: Size; who?: string; eye: V } | null;
  /** The parts of the house as they stand now, as boxes: posts and beams. */ built?(): Box[];
  /** Its last pictures, the newest last: how wide, and from which side (rad; lens2.ts keeps them): the next is to be from another. */ past?(who?: string): readonly { size: Size; a: number; age: number }[];
  /** What it looks at now (`mo.look`). */ look(id: string): V | null;
  /** Whether today's camera of it sees it (fleet.ts). */ sees(id: string): boolean;
  /** The sky as it is: cloud and rain 0..1, the moon's light there is. */ air?(): { cloud: number; rain: number; moon: number };
  /** The island's own number (a new island, a new one): for the frames kept of it. */ epoch?(): number;
  sun(): V; /** the still sea there */ sea(x: number, z: number): number;
  /** What flies and swims now, and the way each goes (lens2.ts crossing): only what is near enough to the lenses to matter. */ fliers?(): readonly Flier[];
  drone(): V; lens(): V;
  /** Where the people of the island live: the hut's place. */ home(): V | null;
  /** The island: its middle, and how far it reaches from there; half the width of what is surveyed (about 0, 0): past it there is only sea. */ isle(): { x: number; z: number; r: number; half?: number };
}
/** What the island, the sea and the sky have to show now (sky2.ts); the storyteller gives it its moment, a join. */
export interface Wish { id: string; size: Size; about?: V; /** 0..1 */ weight: number; min: number; max: number }
export interface Sky { wishes(): readonly Wish[]; /** one has been on the air */ shown(id: string): void }
/** Brings the drone to `who` (none: it stays) for a lens at `eye`. True: far from where the lens was. */
export type Go = (who: string | undefined, eye: V) => boolean;

export const FAR_M = NEAR_M;

/** The picture of a stand looking at q. */
export function poseOf(s: Stand, q: V): Shot2 {
  const dx = q.x - s.eye.x, dy = q.y - s.eye.y, dz = q.z - s.eye.z, th = Math.tan(s.fov * Math.PI / 360), [u, v] = s.at ?? [0, 0];
  return { ...s.eye, yaw: Math.atan2(-dx, -dz) + Math.atan(u * th * 16 / 9), pitch: Math.atan2(dy, Math.hypot(dx, dz)) - Math.atan(v * th), fov: s.fov };
}

/** A lens with a good place for everything `good` says (headless: a story told with no picture). */
export function blindLens(good: (s: Shot) => boolean = () => true): Lens & { step(dt: number): void } {
  let asks = new Map<string, Shot>(), now: OnAir | null = null; const stats = { cuts: 0, far: 0, searches: 0, none: 0 };
  return {
    stats, on: () => now, want(l) { asks = new Map(l.map((s) => [s.id, s])); }, step(dt) { if (now) now.age += dt; },
    answer(id) { const s = asks.get(id); return s ? (good(s) ? { state: 'good', score: 1 } : { state: 'none' }) : { state: 'looking' }; },
    take(id) { const s = asks.get(id); if (!s || !good(s)) return false; now = { shot: s, age: 0, lost: 0 }; stats.cuts++; return true; },
  };
}
