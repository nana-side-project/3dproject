// ?film=1: two trials in the life, in the film's own copy of the island only (live/film.ts FILM_TRIALS turns each off by
// itself). residents.ts calls them by one-line hooks; with the flag off all of this is null and does nothing.
//   reef   a reef that gave nothing is left alone for a while (rule C): the offers and the body's own choice go by the same
//          order — those not lately emptied, the nearest first; then the one left longest
//   after  a deed done, or one that failed, it stays a few seconds and looks at what came of it: a task of its own, which takes
//          its time, on the air and off it
// What they need by chance comes from a source of their own: the day differs by the time they take, not by other draws.
// And with the flag, whatever trials are on, the life has its own chance (filmChance): it no longer goes by where the lens is.
import { FILM, FILM_TRIALS } from '../live/film';
import { mulberry32 } from '../core/math';
import type { Resident, Task } from './residents';

type At = { id: string; x: number; z: number };
type P3 = { x: number; y: number; z: number };
const REST_MS = 100 * 60e3, MISSES = 4;
/** Deeds with something to see where it stands, once done. */
const SEEN = new Set('place craft pile stack harvest harvest-early plant till chop house lash deck post base fit shelve give forage shorebench wall nest ledge reef stackwood topput pit replant twist cord-lash sail-rig'.split(' '));
/** What is no deed: nothing was tried, so nothing failed. */
const IDLE = new Set('after review admire ponder wander drift float rest look watch swim bask groom sleep doze nap shelter charge shiver fire approach show photo think explore'.split(' '));
/** Seen in its hands, not on the ground before it. */
const HANDS = new Set('craft fit forage twist'.split(' '));
/** The same failing again at the same place within this long: no second look. */
const AGAIN_MS = 10 * 60e3;

export function makeFilmLife(on: { reef: boolean; after: boolean; reefFrom: number }) {
  // (kept beside the residents, never in the save)
  const emptied = new WeakMap<Resident, Record<string, number>>(), failed = new WeakMap<Resident, { key: string; at: number }>(), rnds = new Map<string, () => number>(), rnd = (r: Resident) => { let f = rnds.get(r.id); if (!f) rnds.set(r.id, f = mulberry32(0x66696c6d ^ Math.imul(r.id.charCodeAt(0), 7919))); return f(); }, of = (r: Resident) => { let e = emptied.get(r); if (!e) emptied.set(r, e = {}); return e; };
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
    /** The task tk is done, or has failed (fail: how), and nothing else is begun: how long it stays to look (s), and at what —
     *  what the deed left (made), else its hands, else the place itself. Null: it goes on. gone: how far it had got (m). */
    after(r: Resident, tk: Task, fast: boolean, now: number, fail: string | null, made: P3 | null, gone = 9): { dur: number; at: P3; of: string; ok: boolean; patch?: string } | null {
      if (!on.after || fast || r.task || r.talk || r.stuck || IDLE.has(tk.kind) || fail === 'interrupted' || (!fail && !SEEN.has(tk.kind))) return null;
      if (fail) {   // (never set out: there is nothing to look at)
        const key = `${tk.kind} ${Math.round(tk.x / 3)} ${Math.round(tk.z / 3)}`, was = failed.get(r); failed.set(r, { key, at: now });
        if ((!tk.arrived && gone < 3) || (was?.key === key && now - was.at < AGAIN_MS)) return null;
      }
      const sx = Math.sin(r.head), sz = Math.cos(r.head), before = (d: number, y: number): P3 => ({ x: r.pos.x + sx * d, y: r.pos.y + y, z: r.pos.z + sz * d });
      const to = Math.hypot(tk.x - r.pos.x, tk.z - r.pos.z);
      const at = !fail && made ? made : tk.arrived && HANDS.has(tk.kind) ? before(0.35, r.wet ? 0.15 : 0.65) : to > 1 ? { x: tk.x, y: r.pos.y + 0.3, z: tk.z } : before(0.7, 0.15);
      return { dur: 5 + 7 * rnd(r), at, of: tk.kind, ok: !fail, patch: tk.data?.patch };
    },
  };
}
export const filmLife = FILM_TRIALS.reef || FILM_TRIALS.after ? makeFilmLife(FILM_TRIALS) : null;

/** The life's own chance: one source for each resident's own steps, one for what is between them, and one for what is only
 *  drawn of them (posed when near the drone). Fish, leaves and lenses draw from the page's as ever. So the same island from the
 *  same start lives the same day whatever is on the air — but for a fish near the drone that Kamemaru looks up at, which
 *  reaches the others only through him. */
export function makeFilmChance() {
  let of: Record<string, () => number> = {}, base = 0, page: (() => number) | null = null;
  const source = (who: string) => (of[who] ??= mulberry32([...who].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), base ^ 0x811c9dc5) >>> 0));
  const chance = {
    /** Begun from here (the recorder: a day of its own for each number). */
    seed(n: number) { base = Math.imul(n | 0, 0x9e3779b1); of = {}; },
    /** From now on, within the life's step: who draws ('': the island; 'drawn': the pose alone). */
    as(who: string) { if (page) Math.random = source(who); },
    /** f with the life's chance in place of the page's. */
    within<T>(f: () => T): T { if (page) return f(); page = Math.random; Math.random = source(''); try { return f(); } finally { Math.random = page; page = null; } },
  };
  chance.seed(1); return chance;
}
export const filmChance = FILM ? makeFilmChance() : null;
