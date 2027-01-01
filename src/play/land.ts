// What the isle is told of the island it lies on: the same for the page and for the checks (no DOM, nothing made). Read only.
import type { Land } from '../isle/types';
import type { Solids } from '../robots/solids';

/** Where the trial is (redesign/world/trial.md 2): the middle of the open sand, and how far about it the stock is laid. */
export const SITE = { x: -111, z: -332, r: 35 } as const;
/** Nobody's name: what the one who came is called in the isle, in the log and in the save. */
export const GUEST = 'guest';

interface Ground { h(x: number, z: number): number; landCover(x: number, z: number): { can: number; sand: number }; solids?: Solids }
/** sea: how high the water stands at a place now (ocean/air.ts waterTopAt), m. */
export function landOf(T: Ground, sea: (x: number, z: number) => number): Land {
  return {
    h: T.h, soft: (x, z) => { const c = T.landCover(x, z); return Math.max(0, Math.min(1, c.sand * (1 - c.can))); },
    water: (x, z) => Math.max(0, sea(x, z) - T.h(x, z)),
    // (rocks, trunks, what was built. Not the driftwood: near the place it is laid as pieces. TO DO: the logs beyond SITE.r)
    blocks(x, z, r, y0, y1, step) {
      let got: ReturnType<Land['blocks']> = null, worst = 0;
      T.solids?.each(x, z, r, (s) => { if (s.kind === 'driftwood' || s.y1 <= y0 + step || s.y0 >= y1) return; const over = s.r + r - Math.hypot(s.x - x, s.z - z); if (over > worst) { worst = over; got = { x: s.x, z: s.z, r: s.r, y1: s.y1 }; } });
      return got;
    },
  };
}
