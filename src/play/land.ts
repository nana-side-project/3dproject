// What the isle is told of the island it lies on: the same for the page and for the checks (no DOM, nothing made). Read only.
import type { Isle, Land } from '../isle/types';
import type { Solids, SolidSource } from '../robots/solids';

/** Where the trial is (redesign/world/trial.md 2): the middle of the open sand, and how far about it the stock is laid. */
export const SITE = { x: -111, z: -332, r: 35 } as const;
/** Nobody's name: what the one who came is called in the isle, in the log and in the save. */
export const GUEST = 'guest';

const ISLES = -1;   // (what of the island's solids is the isle's own)
/** The isle's rods as upright rounds, for the residents who pass: they cannot walk through what stands there (robots/solids.ts). Little things and leaves they can. */
export function asSolids(isle: Isle, h: (x: number, z: number) => number): SolidSource {
  return (x, z, rad, out) => {
    for (const q of Object.values(isle.pieces)) {
      const c = q.at.pose.p, r = Math.max(q.d0, q.d1) / 2; if (q.shape !== 'rod' || q.at.on === 'held' || r < 0.015 || Math.hypot(c[0] - x, c[2] - z) > rad + q.len / 2 + r) continue;
      const [a, b, d, w] = q.at.pose.q, u = [1 - 2 * (b * b + d * d), 2 * (a * b + d * w), 2 * (a * d - b * w)], flat = Math.hypot(u[0], u[2]) * q.len, n = Math.max(1, Math.ceil(flat / Math.max(0.12, 2 * r)));
      for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * q.len, e = Math.abs(u[1]) * q.len / n / 2 + r, px = c[0] + u[0] * t, pz = c[2] + u[2] * t, y = c[1] + u[1] * t; out({ kind: 'post', log: ISLES, x: px, z: pz, r: Math.max(r, flat / n / 2), y0: y - e, y1: y + e, g: h(px, pz) }); }
    }
  };
}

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
      T.solids?.each(x, z, r, (s) => { if (s.log === ISLES || (s.kind === 'driftwood' && Math.hypot(s.x - SITE.x, s.z - SITE.z) < SITE.r + 3) || s.y1 <= y0 + step || s.y0 >= y1) return; const over = s.r + r - Math.hypot(s.x - x, s.z - z); if (over > worst) { worst = over; got = { x: s.x, z: s.z, r: s.r, y1: s.y1 }; } });
      return got;
    },
    // (the beach's logs as rods, by the model they are drawn with, ocean/shore.ts: its root plate at end 0; how thick it is, from its shape there)
    logs: (x: number, z: number, r: number) => (T.logs?.list ?? []).filter((l) => l.m && Math.hypot(l.x - x, l.z - z) < r).map((l) => ({ x: l.x, z: l.z, len: l.s, turn: l.ry, d0: 0.07 * l.s, d1: 0.04 * l.s })),
  };
}
