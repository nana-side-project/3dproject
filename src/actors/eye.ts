// What one that builds by itself looks for: a free place, the piece that fits best among those lying about, where to stand for a deed. Only from the
// View and from Door.feel. Whether a thing will hold it does not know: the eye must not ask the hold, and nobody would tell it.
import type { Door, SeenPiece, V3, View } from '../isle/types';
import { free, light } from './build';
import { endOf, gapXZ, nearOf } from './hand';
import { stops } from './path';

/** The free pieces, those that `worth` rates lowest first; Infinity: not at all. A metre of way counts as 1. */
export function best(v: View, worth: (x: SeenPiece) => number, not: ReadonlySet<string> = new Set()): SeenPiece | null {
  let got: SeenPiece | null = null, low = Infinity; for (const x of v.pieces) { if (not.has(x.id) || !light(x) || !free(v, x)) continue; const w = worth(x); if (w === Infinity) continue; const c = w + gapXZ(nearOf(x, v.me.p), v.me.p); if (c < low - 1e-9 || (c < low + 1e-9 && got && x.id < got.id)) { low = c; got = x; } } return got;
}
/** A flat free place near `from` for something `long` along `way` and `wide` across it, the nearest first; pieces lying there are counted, for they would have to go. */
export function place(v: View, from: V3, way: V3, long: number, wide: number, least = 0, most = 6): { at: V3; lies: string[] } | null {
  let got: { at: V3; lies: string[]; c: number } | null = null; const across: V3 = [-way[2], 0, way[0]];
  for (let r = least; r <= most; r += 0.5) for (let k = 0, n = r ? 12 : 1; k < n; k++) {
    const a = k / n * 2 * Math.PI, c: V3 = [from[0] + Math.sin(a) * r, 0, from[2] + Math.cos(a) * r], lies: string[] = []; let bad = false, lo = Infinity, hi = -Infinity;
    for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) { const g = v.ground(c[0] + way[0] * long * i + across[0] * wide * j, c[2] + way[2] * long * i + across[2] * wide * j); if (g.soft < 0.6 || g.water > 0) bad = true; lo = Math.min(lo, g.h); hi = Math.max(hi, g.h); } if (bad || hi - lo > 0.35) continue;
    for (const x of v.pieces) { if (x.shape === 'litter' || x.at.on === 'held') continue; const p = endOf(x, 0), q = endOf(x, 1); for (let i = 0; i <= 8; i++) { const dx = p[0] + (q[0] - p[0]) * i / 8 - c[0], dz = p[2] + (q[2] - p[2]) * i / 8 - c[2]; if (Math.abs(dx * way[0] + dz * way[2]) < long / 2 && Math.abs(dx * across[0] + dz * across[2]) < wide / 2) { lies.push(x.id); if (x.heft === 'drag' || x.heft === 'no' || x.at.on === 'work') bad = true; break; } } }
    for (const h of v.holes) if (gapXZ(h.p, c) < long / 2 + 0.3) bad = true; if (bad) continue; const cost = r + lies.length * 1.2; if (!got || cost < got.c - 1e-9) got = { at: [c[0], v.ground(c[0], c[2]).h, c[2]], lies, c: cost };
  }
  return got;
}
/** Where one could stand for a deed at p, the likeliest first: along `ways` from it and a little aside of them, wherever the body finds room. */
export function standBy(door: Door, p: V3, ways: readonly V3[], but?: string): V3[] {
  const v = door.view(), s = v.me.spec, list = stops(v, but, 8), out: { c: V3; d: number }[] = [];
  ways.forEach((w, i) => { const a = Math.atan2(w[0], w[2]); for (const b of [0, 0.5, -0.5]) for (let d = s.r + 0.05; d <= s.r + s.out + 0.25; d += 0.1) { const c: V3 = [p[0] + Math.sin(a + b) * d, 0, p[2] + Math.cos(a + b) * d]; if (v.ground(c[0], c[2]).water < 0.1 && list.every(([x, z, q]) => Math.hypot(x - c[0], z - c[2]) > q + s.r + 0.03)) { out.push({ c, d: Math.abs(d - s.r - 0.1) + Math.abs(b) * 0.3 + i * 0.12 }); break; } } });
  return out.sort((a, b) => a.d - b.d).map((o) => o.c);
}
