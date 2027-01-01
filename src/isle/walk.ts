// Walking, crawling, wading, swimming at the surface, with what is carried or dragged (world-build.md 4). A body is an upright round: it slides along
// what it meets, steps over what is low for it, and never goes through. The heading and the pace are wishes.
import type { BodyState, Drive, Piece, Pose, V3 } from './types';
import type { Core } from './core';
import { CRAWL, DT, SWIMS, WADES } from './limits';
import { carry, gripOf, trail } from './hands';
import { half } from './turns';
import { type Round, rounds } from './shape';
import { floats, kg } from './stuff';

/** The same upright rounds the island's own solids are made of (shape.ts): one wall for all. Kept while it lies so. */
const kept = new WeakMap<Pose, Round[]>();
function roundsOf(x: Piece) { let r = kept.get(x.at.pose); if (!r) kept.set(x.at.pose, r = rounds(x)); return r; }
const fine = (v: number) => Math.round(v * 1e4) / 1e4;   // (a tenth of a millimetre: the slowest walks 11 mm a step)
interface Hit { x: number; z: number; over: number }
/** What a body standing at (x, z) with its feet at y would be in, the worst of it: rock, trunk, old work, or a piece. */
export function inside(w: Core, b: BodyState, x: number, z: number, y: number): Hit | null {
  const s = b.spec, tall = b.lies ? s.low : s.tall, own = b.hold ?? b.drags; let worst = 0.002, got: Hit | null = null;
  const t = w.land.blocks(x, z, s.r, y, y + tall, s.step); if (t) { const over = t.r + s.r - Math.hypot(x - t.x, z - t.z); if (over > worst) { worst = over; got = { x: t.x, z: t.z, over }; } }
  for (const id in w.isle.pieces) {
    const p = w.isle.pieces[id], c = p.at.pose.p; if (id === own || p.at.on === 'held' || p.shape === 'cord' || p.shape === 'litter') continue; const A = half(p); if (Math.abs(c[0] - x) > A + s.r + 0.3 || Math.abs(c[2] - z) > A + s.r + 0.3) continue;
    for (const o of roundsOf(p)) { if (o.y1 <= y + s.step || o.y0 >= y + tall) continue; const over = o.r + s.r - Math.hypot(x - o.x, z - o.z); if (over > worst) { worst = over; got = { x: o.x, z: o.z, over }; } }
  }
  return got;
}
/** Where its feet are there: on the ground, or hanging in the water. Null: too deep for one that does not swim. */
function feet(w: Core, b: BodyState, x: number, z: number): number | null {
  const d = w.land.water(x, z), h = w.land.h(x, z), s = b.spec; if (d <= 0) return h; if (!s.swim) return d > WADES * s.tall ? null : h; return d > SWIMS * s.tall ? h + d - SWIMS * s.tall : h;
}
export const swims = (w: Core, b: BodyState, x = b.p[0], z = b.p[2]) => b.spec.swim > 0 && w.land.water(x, z) > SWIMS * b.spec.tall;
/** m/s with what it has. */
function pace(w: Core, b: BodyState) {
  const s = b.spec, wet = swims(w, b), d = w.land.water(b.p[0], b.p[2]), x = w.held(b), m = x && !(wet && floats(x)) ? kg(x) : 0; let v = wet ? s.swim : s.walk * (d > 0 && s.swim <= s.walk ? 1 - 0.4 * Math.min(1, d / (SWIMS * s.tall)) : 1); if (b.lies) v *= CRAWL;
  if (x && b.drags) return v * (w.afloat(x) ? Math.max(0.3, 1 - 0.6 * kg(x) / (8 * s.drag)) : 0.8 - 0.4 * Math.min(1, kg(x) / s.drag)); return v * (1 - 0.5 * Math.min(1, m / s.lift));
}
export function walk(w: Core, b: BodyState, d: Drive) {
  const s = b.spec, x = w.held(b), set = x?.at.on === 'set', v = pace(w, b) * d.pace * DT; b.head = d.go;
  let nx = b.p[0] + Math.sin(d.go) * v, nz = b.p[2] + Math.cos(d.go) * v, y = feet(w, b, nx, nz), hit: Hit | null = null; if (y === null) return stay();
  const in0 = inside(w, b, b.p[0], b.p[2], b.p[1]); if (in0) {
    // (something was set or has come to lie where it stands: it may go wherever that is less so, and if its way is no such way it is eased out)
    hit = inside(w, b, nx, nz, y); if (hit && hit.over >= in0.over) { const l = Math.hypot(b.p[0] - in0.x, b.p[2] - in0.z), a = l < 1e-3 ? d.go : Math.atan2(b.p[0] - in0.x, b.p[2] - in0.z); nx = b.p[0] + Math.sin(a) * v; nz = b.p[2] + Math.cos(a) * v; y = feet(w, b, nx, nz); if (y === null) return stay(); hit = inside(w, b, nx, nz, y); if (hit && hit.over >= in0.over) return stay(); }
  } else {
    for (let k = 0; k < 5; k++) { hit = inside(w, b, nx, nz, y); if (!hit || k === 4) break; const l = Math.hypot(nx - hit.x, nz - hit.z); if (l < 1e-6) break; nx += (nx - hit.x) / l * (hit.over + 1e-4); nz += (nz - hit.z) / l * (hit.over + 1e-4); y = feet(w, b, nx, nz); if (y === null) return stay(); }
    if (hit) return stay();
  }
  if (Math.hypot(nx - b.p[0], nz - b.p[2]) > 3 * v + 0.02 || (y - b.p[1] > s.step && !swims(w, b))) return stay();
  const was = b.p; b.p = [fine(nx), Math.round(y * 1000) / 1000, fine(nz)];
  if (set && w.farOf(b, x!) > Math.max(0, w.farOf({ ...b, p: was }, x!))) { b.p = was; return; }   // (a hand is on it: no farther than the arm)
  if (b.drags && x) { const p = trail(w, b, x, gripOf({ ...b, p: was }, x)); if (!p || (kg(x) > s.drag && !w.afloat(x, p))) { b.p = was; return; } x.at.pose = p; } else if (x && !set) carry(b, x);
  function stay() { if (x && !set && !b.drags) carry(b, x); }
}
/** Something has come down on it: it is set to the nearest free place. One who lies stays where it lies. */
export function clear(w: Core, b: BodyState) {
  if (b.lies || !inside(w, b, b.p[0], b.p[2], b.p[1])) return; const to = spot(w, b, b.p); if (!to) return; b.p = to; const x = w.held(b); if (x && x.at.on !== 'set' && !b.drags) carry(b, x);
}
/** The nearest place to p where this body can stand. */
export function spot(w: Core, b: BodyState, p: V3): V3 | null {
  for (let r = 0; r <= 3; r += 0.1) for (let k = 0, n = r ? 16 : 1; k < n; k++) { const x = p[0] + Math.sin(k / n * 2 * Math.PI) * r, z = p[2] + Math.cos(k / n * 2 * Math.PI) * r, y = feet(w, b, x, z); if (y !== null && !inside(w, b, x, z, y)) return [fine(x), Math.round(y * 1000) / 1000, fine(z)]; }
  return null;
}
