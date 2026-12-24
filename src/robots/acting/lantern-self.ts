// Lantern's own small words, shared by its signs (lantern.ts) and its jobs (lantern-jobs.ts): its channels, places seen from its body, a foot sent
// out, the box tipped. One Lantern lives on the island, so what it knows of itself is kept here once.
import { BASE, CH, type Chan, type Ground, type HandGoal, type Hands, type Host, type Rig, type Snap, type V3 } from './types';
import { clamp, sm5, wrap } from './math';
import { STAND, type NodeLike } from './lantern-body';

/** Its own channels, after the shared ones. */
export const OWN = ['tray', 'trayTip', 'trayRoll', 'openL', 'openR', 'up', 'low', 'disc', 'lamp', 'handle'] as const;
export const LC = Object.fromEntries(OWN.map((n, i) => [n, BASE.length + i])) as Readonly<Record<typeof OWN[number], number>>;
const NODES = ['JTop', 'JDot', 'JHandleBack', 'JTray', 'JLeafA', 'JLeafB', 'JLeafC', 'JToeAFL', 'JToeBFL', 'JToeCFL', 'JToeAFR', 'JToeBFR', 'JToeCFR'];
const kept = new WeakMap<Rig, Record<string, NodeLike>>();
export const me = {
  g: { x: 0, y: 0, z: 0, head: 0, pitch: 0, roll: 0, walk: { phase: 0, k: 0, feet: [] }, atWork: 0, toWork: 0 } as Ground, host: null as Host | null, hands: null as Hands | null, rig: null as Rig | null, sit: 0, fold: 0, busy: false,
  nodes(rig: Rig) { let n = kept.get(rig); if (!n) { n = {}; for (const k of NODES) { const o = (rig as unknown as { root?: { getObjectByName(n: string): NodeLike | undefined } }).root?.getObjectByName(k) ?? rig.joints[k]?.node as NodeLike; if (o) n[k] = o; } kept.set(rig, n); } return n; },
};
/** 0, up from a to b, down from c to d. Without c, d: up and at once down again, over a .. b. */
export const bump = (t: number, a: number, b: number, c = b, d = b) => c === b && d === b ? (t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI) ** 2) : sm5(a, b, t) * (1 - sm5(c, d, t));
export const lift = (k: number, h: number) => h * clamp(k);
/** Its place x to its left, z ahead (m), as it is in the world; y: over the ground there. */
export function world(x: number, y: number, z: number, out: V3): V3 { const g = me.g, c = Math.cos(g.head), s = Math.sin(g.head); out.x = g.x + x * c + z * s; out.z = g.z - x * s + z * c; out.y = (me.host ? me.host.ground(out.x, out.z) : g.y) + y; return out; }
/** A place of the world seen from its body: x to its left, z ahead. */
export function local(p: V3, out: V3): V3 { const g = me.g, c = Math.cos(g.head), s = Math.sin(g.head), dx = p.x - g.x, dz = p.z - g.z; out.x = dx * c - dz * s; out.z = dx * s + dz * c; out.y = p.y - g.y; return out; }
/** How far the box has to turn to face p (+ to its left). */
export const turnTo = (s: Snap, p: V3) => wrap(Math.atan2(p.x - (s.jump ? s.x : me.g.x), p.z - (s.jump ? s.z : me.g.z)) - (s.jump ? s.head : me.g.head));
/** The box bowed (+) or tipped back: first on its own seat, then with the whole cradle. */
export function tip(c: Chan, a: number) { const own = clamp(a, -0.24, 0.24); c[CH.chestPitch] += own; c[CH.bodyPitch] += a - own; }
const P: V3 = { x: 0, y: 0, z: 0 };
/** A fore foot sent to p (its sole there), as far as w. claims: it touches something it holds. */
export function foot(h: Hands, side: 0 | 1, p: V3, w: number, claims = false): HandGoal {
  const o = h.goals[side], g = me.g, a = g.head + (side ? -1 : 1) * Math.PI / 4; o.w = clamp(w); o.turn = 1; o.on = ''; o.p.x = p.x; o.p.y = p.y; o.p.z = p.z;
  o.along.x = Math.sin(a); o.along.y = 0; o.along.z = Math.cos(a); o.out.x = 0; o.out.y = -1; o.out.z = 0; o.claims = claims && o.w > 0.999; return o;
}
/** The same, given from where that foot stands: x further out, z further ahead, y up. */
export const footOut = (h: Hands, side: 0 | 1, x: number, z: number, y: number, w: number) => foot(h, side, world((side ? -1 : 1) * (STAND + x), y, STAND + z, P), w);
