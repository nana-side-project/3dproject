// ?film=1: two trials in the life, in the film's own copy of the island only (live/film.ts FILM_TRIALS turns each off by
// itself). residents.ts calls them by one-line hooks; with the flag off `filmLife` is null and they do nothing.
//   reef   a reef that gave nothing is left alone for a while (rule C): the offers and the body's own choice go by the same
//          order — those not lately emptied, the nearest first; then the one left longest
//   after  a deed done, it stays a few seconds and looks at what came of it: a task of its own, which takes its time
// What they need by chance comes from a source of their own: the day differs by the time they take, not by other draws.
import { FILM_TRIALS } from '../live/film';
import { mulberry32 } from '../core/math';
import type { Resident, Task } from './residents';

type At = { id: string; x: number; z: number };
const REST_MS = 100 * 60e3, MISSES = 4;
/** After which deeds, and the matter they belong to (live/story.ts): those with something to see where it stands. */
const AFTER = new Set(['place', 'craft', 'pile', 'stack', 'harvest', 'plant', 'till', 'chop', 'house', 'lash', 'deck', 'post', 'base', 'fit', 'shelve', 'give', 'forage']);

export function makeFilmLife(on: { reef: boolean; after: boolean; reefFrom: number }) {
  // (kept beside the residents, never in the save)
  const emptied = new WeakMap<Resident, Record<string, number>>(), rnd = mulberry32(0x66696c6d), of = (r: Resident) => { let e = emptied.get(r); if (!e) emptied.set(r, e = {}); return e; };
  const order = <T extends At>(r: Resident, l: T[], now: number): T[] => {
    const e = of(r), out = (p: At) => now - (e[p.id] ?? -Infinity) < REST_MS, d = (p: At) => Math.hypot(p.x - r.pos.x, p.z - r.pos.z);
    return l.slice().sort((a, b) => Number(out(a)) - Number(out(b)) || (out(a) ? e[a.id] - e[b.id] : d(a) - d(b)));
  };
  return {
    /** Whether the reefs are gone by what they gave, now. */
    remembers: (now: number) => on.reef && now >= on.reefFrom,
    order,
    /** A spell of diving is over: what it was like there (kept from the first, though it goes by it only from `reefFrom`). */
    bout(r: Resident, b: { patch?: string; tries: number; got: number } | undefined, now: number) { if (!on.reef || !b?.patch) return; const e = of(r); if (b.tries - b.got >= MISSES) e[b.patch] = now; else delete e[b.patch]; },
    /** The task tk is done or has failed: how long it stays to look (s), and at what; null: it goes on. */
    after(r: Resident, tk: Task, fast: boolean): { dur: number; at: { x: number; y: number; z: number }; of: string; patch?: string } | null {
      if (!on.after || fast || r.task || r.talk || !AFTER.has(tk.kind)) return null;
      return { dur: 5 + 7 * rnd(), at: { x: tk.x + Math.sin(r.head) * 0.6, y: r.pos.y + 0.2, z: tk.z + Math.cos(r.head) * 0.6 }, of: tk.kind, patch: tk.data?.patch };
    },
  };
}
export const filmLife = FILM_TRIALS.reef || FILM_TRIALS.after ? makeFilmLife(FILM_TRIALS) : null;
