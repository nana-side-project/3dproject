// ?film=1 (headless: FILM=1): the island watched as a documentary — the picture follows a matter (what is wanted, tried, what
// came of it), not a timetable of who. It implies the live screen and look 2. Without it nothing here does anything.
// Imported before all else (main.ts), and it imports nothing.
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const env = (k: string): string | null => (globalThis as any).process?.env?.[k] || null;
const asked = (page: string, k: string) => (Q ? Q.get(page) : env(k));

export const FILM = asked('film', 'FILM') === '1';

/** The two trials in the life of the film's own copy of the island (robots/film-life.ts): both, unless told otherwise.
 *  ?filmlife=0 | reef | after | reef,after   (FILM_LIFE);  ?reeffrom=ISO: the reefs remembered from then on (REEF_FROM). */
export const FILM_TRIALS = (() => {
  const l = (asked('filmlife', 'FILM_LIFE') ?? 'reef,after').split(','), t = Date.parse(asked('reeffrom', 'REEF_FROM') ?? '');
  return { reef: FILM && l.includes('reef'), after: FILM && l.includes('after'), reefFrom: Number.isFinite(t) ? t : -Infinity };
})();

// The film's island is a copy: begun from what this browser has kept, and all it writes is kept apart ('film:' before the
// key), so that the usual page finds its island, its calendar and all else as it left them. (Not what is spent on AI: that is one
// purse, whichever page spends it.)
if (FILM && typeof Storage !== 'undefined' && typeof localStorage !== 'undefined') {
  const S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem, GONE = '\u0000gone', mine = (s: Storage, k: string) => s === localStorage && /^seaglass\.(?!ai)/.test(String(k));
  S.getItem = function (k) { if (!mine(this, k)) return get.call(this, k); const v = get.call(this, `film:${k}`); return v === GONE ? null : v ?? get.call(this, k); };
  S.setItem = function (k, v) { set.call(this, mine(this, k) ? `film:${k}` : k, v); };
  S.removeItem = function (k) { if (mine(this, k)) set.call(this, `film:${k}`, GONE); else del.call(this, k); };
}
