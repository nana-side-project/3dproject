// A work bench for the checks of touch and hold: pieces, joints and holes with no world about them. Hands set, press, tie and let go; the hold
// answers and things fall, as the world does it (world-build.md 5.3), but at once.
import { hold } from '../src/isle';
import { lies } from '../src/isle/fall';
import { pressed, touching } from '../src/isle/touch';
import type { Hole, Joint, Land, Piece, Pose, Sky, Touch } from '../src/isle/types';
import { sky } from './isle-kit';

export function bench(land: Land) {
  const pieces: Piece[] = [], holes: Hole[] = []; let joints: Joint[] = [], next = 1;
  const join = (x: Piece, t: Touch): Joint => ({ id: `j${String(next++).padStart(3, '0')}`, kind: t.kind, a: x.id, b: t.with, p: t.p, n: t.n, tight: t.kind === 'earth' ? 0 : 1, ...(t.kind === 'earth' ? { deep: holes.find((h) => h.id === t.with)?.deep ?? 0.15 } : {}) });
  const b = {
    pieces, holes, get joints() { return joints; },
    dig(x: number, z: number, deep: number, r = 0.09) { const h: Hole = { id: `h${holes.length}`, p: [x, land.h(x, z), z], r, deep, loose: 0 }; holes.push(h); return h; },
    /** Offers x to a place. What it touches, or null. */
    set(x: Piece, want: Pose): Touch[] | null { const l = hold.lay(x, want, pieces.filter((p) => p !== x), holes, land); if (!l) return null; joints = joints.filter((j) => j.a !== x.id); x.at = { on: 'work', pose: l.pose }; if (!pieces.includes(x)) pieces.push(x); for (const t of l.touches) joints.push(join(x, t)); return l.touches; },
    tread() { for (const j of joints) if (j.kind === 'earth') j.tight = 1; },
    press(x: Piece, end: 0 | 1) { const p = pressed(x, end, land); if (!p) return false; x.at = { on: 'work', pose: p.pose }; joints.push({ ...join(x, p.touch), tight: 0.6, deep: 0.15 }); return true; },
    tie(x: Piece, y: Piece) { const t = touching(x, y); if (!t) return false; joints.push({ ...join(x, t), kind: 'tie', tight: 1 }); return true; },
    /** Who would fall. */
    would(air: Sky = sky()) { return hold.settle(pieces, joints, air).free; },
    /** Hands off: what falls falls, until nothing more does. How many times. */
    letGo(air: Sky = sky()) { const gone: string[][] = []; for (let i = 0; i < 12; i++) { const s = hold.settle(pieces, joints, air); joints = joints.filter((j) => !s.parted.includes(j.id)); if (!s.free.length) return gone; gone.push(s.free); const free = pieces.filter((p) => s.free.includes(p.id)), to = hold.fall(free, pieces.filter((p) => !free.includes(p)), land); joints = joints.filter((j) => !s.free.includes(j.a) && !s.free.includes(j.b)); for (const x of free) x.at = { on: lies(x, land, to[x.id].pose) ? 'ground' : 'work', pose: to[x.id].pose }; for (const x of free) if (x.at.on !== 'ground') for (const t of hold.lay(x, x.at.pose, pieces.filter((p) => p !== x), [], land)?.touches ?? []) joints.push(join(x, t)); } gone.push(['again and again']); return gone; },
    /** The least gust at the work it does not stand, m/s, from one side (60: none under that). */
    gust(from: number, hit = (free: string[]) => free.length > 0) { let lo = 0, hi = 60; if (hit(b.would(sky(0, from)))) return 0; if (!hit(b.would(sky(60, from)))) return 60; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (hit(b.would(sky(m, from)))) hi = m; else lo = m; } return hi; },
  };
  return b;
}
