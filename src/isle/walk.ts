// Walking, crawling, wading, swimming at the surface, with what is carried or dragged (world-build.md 4). A body is an upright round: it slides along
// what it meets, steps over what is low for it, and never goes through. The heading and the pace are wishes.
import type { BodyState, Drive, V3 } from './types';
import type { Core } from './core';
import { CRAWL, DT, SWIMS, WADES } from './limits';
import { carry, gripOf, trail } from './hands';
import { half, wayOf } from './turns';
import { floats, kg } from './stuff';

const fine = (v: number) => Math.round(v * 1e4) / 1e4;   // (a tenth of a millimetre: the slowest walks 11 mm a step)
interface Hit { x: number; z: number; over: number }
/** What a body standing at (x, z) with its feet at y would be in, the worst of it: rock, trunk, old work, or a piece. */
export function inside(w: Core, b: BodyState, x: number, z: number, y: number): Hit | null {
  const s = b.spec, tall = b.lies ? s.low : s.tall, own = b.hold ?? b.drags; let worst = 0.002, got: Hit | null = null;
  const t = w.land.blocks(x, z, s.r, y, y + tall, s.step); if (t) { const over = t.r + s.r - Math.hypot(x - t.x, z - t.z); if (over > worst) { worst = over; got = { x: t.x, z: t.z, over }; } }
  for (const id in w.isle.pieces) {
    const p = w.isle.pieces[id], c = p.at.pose.p; if (id === own || p.at.on === 'held' || p.shape === 'cord' || p.shape === 'litter') continue; const A = half(p); if (Math.abs(c[0] - x) > A + s.r + 0.2 || Math.abs(c[2] - z) > A + s.r + 0.2) continue;
    const rod = p.shape === 'rod', r = (rod ? Math.max(p.d0, p.d1) : p.d1) / 2; if (c[1] + A + r < y + s.step) continue;
    // (only the stretch of it between what is stepped over and the crown of the head)
    const u = wayOf(p.at.pose); let lo = -A, hi = A; const a = y + s.step - r - c[1], e = y + tall + r - c[1];
    if (Math.abs(u[1]) < 1e-3) { if (a > 0 || e < 0) continue; } else { const s0 = a / u[1], s1 = e / u[1]; lo = Math.max(lo, Math.min(s0, s1)); hi = Math.min(hi, Math.max(s0, s1)); if (lo >= hi) continue; }
    const h = u[0] ** 2 + u[2] ** 2, m = Math.max(lo, Math.min(hi, h < 1e-6 ? (lo + hi) / 2 : ((x - c[0]) * u[0] + (z - c[2]) * u[2]) / h)), px = c[0] + u[0] * m, pz = c[2] + u[2] * m, over = r + s.r - Math.hypot(x - px, z - pz);
    if (over > worst) { worst = over; got = { x: px, z: pz, over }; }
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
  let nx = b.p[0] + Math.sin(d.go) * v, nz = b.p[2] + Math.cos(d.go) * v, y = feet(w, b, nx, nz), hit: Hit | null = null; if (y === null) return settle();
  for (let k = 0; k < 5; k++) { hit = inside(w, b, nx, nz, y); if (!hit) break; if (k === 4) break; const l = Math.hypot(nx - hit.x, nz - hit.z); if (l < 1e-6) break; nx += (nx - hit.x) / l * (hit.over + 1e-4); nz += (nz - hit.z) / l * (hit.over + 1e-4); y = feet(w, b, nx, nz); if (y === null) return settle(); }
  // (shut in, or something has come to lie where it stands: it may go wherever that is less so)
  if (hit) { const was = inside(w, b, b.p[0], b.p[2], b.p[1]); if (!was || hit.over >= was.over) return settle(); }
  if (Math.hypot(nx - b.p[0], nz - b.p[2]) > 3 * v + 0.02 || (y - b.p[1] > s.step && !swims(w, b))) return settle();
  const was = b.p; b.p = [fine(nx), Math.round(y * 1000) / 1000, fine(nz)];
  if (set && w.farOf(b, x!) > Math.max(0, w.farOf({ ...b, p: was }, x!))) { b.p = was; return; }   // (a hand is on it: no farther than the arm)
  if (b.drags && x) { const p = trail(w, b, x, gripOf({ ...b, p: was }, x)); if (!p || (kg(x) > s.drag && !w.afloat(x, p))) { b.p = was; return; } x.at.pose = p; } else if (x && !set) carry(b, x);
  function settle() { if (x && !set && !b.drags) carry(b, x); }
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
