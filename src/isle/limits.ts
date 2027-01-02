// Every number of the isle that is ours and not nature's, and the seconds of work (redesign/world/world-build.md 5). All are starting numbers:
// tries, until science speaks. A body's own numbers are in its row, never here.

export const STEPS = 20, DT = 1 / STEPS;
/** m: how far anyone sees. Steps: how late the answer comes, half a second. */
export const SEE = 35, LATE = 10;
/** The most pieces on the isle, and in one structure: ours, not nature's. Rows of the log that are kept. */
export const PIECES = 600, STRUCTURE = 150, ROWS = 60000;

/** Seconds of work at factor 1. */
export const SECONDS = { hand: 1, leaves: 6, snap: 3, pack: 15, press: 8, lie: 1, push: 1, tieMetre: 8 } as const;
export const SNAP = 0.025;                 // m: the thickest that breaks by hand
export const PRESS = { thick: 0.04, deep: 0.15, tight: 0.6 } as const;
export const HOLE = { r: 0.09, most: 0.6, litres: 9 / 60, sand: 1600 } as const;   // m, m, litres a second, kg/m3
export const SOFT = 0.5;                   // softer than this can be dug
export const TIE = { cord: 1.5, least: 1.2, lost: 0.1, gap: 0.03 } as const;       // m a crossing; the shortest that still ties; the share spoilt by undoing; m between what may be tied
export const SAW = { wide: 0.005, share: 0.01 } as const;                          // what a cut turns to chips: its own width, or this share, whichever is more
export const SHORT = 0.1;                  // m: nothing is cut shorter

/** The hour's gust and its mean wind (10 m up in the record) as they are at the work, 1.5 m up on an open beach: science's sum, gust 0.75-0.85,
 *  mean 0.65-0.75 (in woods or behind dunes the gust is 0.5-0.6: not told apart yet). */
export const AT_WORK = { gust: 0.8, wind: 0.7 } as const;
/** Wind counts in steps of 2 m/s and sixteenths of a turn; there is always a breath of it. */
export const WIND = { step: 2, least: 2, turns: 16 } as const;
/** The sky's time runs this much faster than the hands' (as everywhere on the island): only wetting and drying use it. */
export const SKY_FAST = 13;
/** kg of water an m2 gives off in an hour of the sky, in still shade, and for each m/s of wind. */
export const DRY = { still: 0.1, wind: 0.05 } as const;

/** Afloat where the water at its middle is deeper than this share of its thickness. A body swims where it is deeper than this share of it. */
export const AFLOAT = 0.6, SWIMS = 0.7, WADES = 0.4;
/** Crawling: this share of the walk. */
export const CRAWL = 0.35;
