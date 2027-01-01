// What the isle is told of the island it lies on: the same for the page and for the checks (no DOM, nothing made). Read only.
import type { Land } from '../isle/types';
import type { Solids } from '../robots/solids';

/** Where the trial is (redesign/world/trial.md 2): the middle of the open sand, and how far about it the stock is laid. */
export const SITE = { x: -111, z: -332, r: 35 } as const;
/** Nobody's name: what the one who came is called in the isle, in the log and in the save. */
export const GUEST = 'guest';

interface Ground { h(x: number, z: number): number; drawn?(x: number, z: number): number; landCover(x: number, z: number): { can: number; sand: number }; solids?: Solids; logs?: { list: readonly { x: number; z: number; s: number; ry: number; m?: unknown }[] } }
/** sea: how high the water stands at a place now (ocean/air.ts waterTopAt), m. */
export function landOf(T: Ground, sea: (x: number, z: number) => number): Land {
  // (the ground as it is drawn, flat between its points, where there is a picture: by the island's own curve things stood up to 13 cm over the sand near the water)
  const h = (x: number, z: number) => (T.drawn ? T.drawn(x, z) : T.h(x, z));
  return {
    h, soft: (x, z) => { const c = T.landCover(x, z); return Math.max(0, Math.min(1, c.sand * (1 - c.can))); },
    water: (x, z) => Math.max(0, sea(x, z) - h(x, z)),
    // (rocks, trunks, what was built. Not the driftwood near the place: that is the isle's own, as pieces; the logs beyond are the scenery's)
    blocks(x, z, r, y0, y1, step) {
      let got: ReturnType<Land['blocks']> = null, worst = 0;
      T.solids?.each(x, z, r, (s) => { if ((s.kind === 'driftwood' && Math.hypot(s.x - SITE.x, s.z - SITE.z) < SITE.r + 3) || s.y1 <= y0 + step || s.y0 >= y1) return; const over = s.r + r - Math.hypot(s.x - x, s.z - z); if (over > worst) { worst = over; got = { x: s.x, z: s.z, r: s.r, y1: s.y1 }; } });
      return got;
    },
    // (the beach's logs as rods, by the model they are drawn with, ocean/shore.ts: its root plate at end 0; how thick it is, from its shape there)
    logs: (x: number, z: number, r: number) => (T.logs?.list ?? []).filter((l) => l.m && Math.hypot(l.x - x, l.z - z) < r).map((l) => ({ x: l.x, z: l.z, len: l.s, turn: l.ry, d0: 0.07 * l.s, d1: 0.04 * l.s })),
  };
}
