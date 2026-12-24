// The four in their plainest: the numbers of the design's sheet 2, a walk, a pick, a put and a carry, so that each
// character's own file has something true to begin from (dot.ts, lantern.ts, rakko.ts, kamemaru.ts copy or extend it), and
// the tests of the ground layers have someone to walk. No expression here.
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Gait, type Hands, type Id, type MakeParts, type Parts, type Props, type ReachSpec, type Rig, type Snap, type Timing, type HandGoal, type Work, type Tint, type V3 } from './types';
import { TOP, nodeOf, type Body } from './rig';
import { euler, lerp, sm, sm5, clamp } from './math';

export const TIMING: Record<Id, Timing> = {
  dot: { delay: 0.15, half: { head: 0.09, chest: 0.13, arms: 0.08, body: 0.11 }, over: 0.12, hold: 0.3, pick: [0.12, 0.35, 0.45, 0.8], put: [0.15, 0.55, 0.7, 0.85], deeds: [40, 90], answer: 'line' },
  lantern: { delay: 0.35, half: { head: 0.18, chest: 0.22, arms: 0.14, body: 0.18 }, over: 0, hold: 0.8, pick: [0.18, 0.42, 0.52, 0.84], put: [0.2, 0.58, 0.74, 0.9], deeds: [90, 180], answer: 'line' },
  rakko: { delay: 0.08, half: { head: 0.06, chest: 0.1, arms: 0.05, body: 0.1 }, over: 0.05, hold: 0.15, pick: [0.06, 0.28, 0.36, 0.74], put: [0.06, 0.45, 0.58, 0.72], deeds: [40, 90], answer: 'line' },
  kame: { delay: 0.9, half: { head: 0.45, chest: 0.6, arms: 0.3, body: 0.4 }, over: 0, hold: 1.5, pick: [0.2, 0.45, 0.55, 0.88], put: [0.15, 0.6, 0.75, 0.9], deeds: [180, 360], answer: 'exchange' },
};
export const GAIT: Record<Id, Gait> = {
  dot: { cycle: 0.6, loaded: 0.48, duty: 0.6, lift: 0.045, sway: 0.015, turnRate: 3, order: ['l', 'r'], pace: 0.6 },
  lantern: { cycle: 0.6, loaded: 0.5, duty: 0.54, lift: 0.06, sway: 0, turnRate: 1.6, order: ['fl+hr', 'fr+hl'], inset: 0.8, pace: 0.8 },
  rakko: { cycle: 0.26, loaded: 0.2, duty: 0.55, lift: 0.018, sway: 0, turnRate: 1.5, order: ['fl+hr', 'fr+hl'], pace: 0.35 },
  kame: { cycle: 0.46, loaded: 0.46, duty: 0.6, lift: 0.05, sway: 0, turnRate: 0.8, order: ['fl+fr', 'hl', 'hr'], heave: 0.05, inset: 0.62, pace: 0.22 },
};
export const REACH: Record<Id, ReachSpec> = {
  dot: { stand: { ground: 0.3, bench: 0.38, kneel: 0.4 }, up: 0.97, forward: 0.41, low: 0.18, hands: 2, ease: 0.06 },
  lantern: { stand: { ground: 0.45, shelf: 0.75 }, up: 1.09, forward: 0.61, low: 0, hands: 1, ease: 0.06 },
  rakko: { stand: { up: 0.45, four: 0.58, shelf: 0.5 }, up: 0.7, forward: 0.3, low: 0, hands: 2, ease: 0.06 },
  kame: { stand: { nose: 0.72, shelf: 0.75 }, up: 0.6, forward: 0.8, low: 0, hands: 1, ease: 0.06 },
};
const add = (j: { node: unknown; rest: { q: THREE.Quaternion | unknown } }, pitch: number, yaw: number, roll: number) => { const n = j.node as THREE.Object3D, r = j.rest.q as { x: number; y: number; z: number; w: number }; n.quaternion.set(r.x, r.y, r.z, r.w).multiply(euler(pitch, yaw, roll)); };
/** The shared channels onto the joints every body has under one name or another. A character's apply calls this, then sets its own. */
export function applyBase(c: Chan, rig: Rig) {
  const J = rig.joints, top = J[TOP[rig.id]], t = nodeOf(top), p = top.rest.p, sc = (rig as Body).scale ?? 1;
  t.position.set(p.x + c[CH.bodyX] / sc, p.y + c[CH.bodyY] / sc, p.z + c[CH.bodyZ] / sc); add(top, c[CH.bodyPitch], c[CH.bodyYaw], c[CH.bodyRoll]);
  const chest = J.JChest ?? J.JTop; if (chest) add(chest, c[CH.chestPitch], c[CH.chestYaw], c[CH.chestRoll]);
  if (J.JNeck) { add(J.JNeck, c[CH.neckPitch], c[CH.neckYaw], c[CH.neckRoll]); const n = nodeOf(J.JNeck), r = J.JNeck.rest.p; n.position.set(r.x, r.y, r.z + c[CH.neckSlide] / sc); }
  if (J.JHead) add(J.JHead, c[CH.headPitch], c[CH.headYaw], c[CH.headRoll]);
}

/** Own channels of the plain ones: the arms as they swing. */
const OWN = ['armPitchL', 'armPitchR', 'foreBendL', 'foreBendR'] as const;
const I = { pl: BASE.length, pr: BASE.length + 1, bl: BASE.length + 2, br: BASE.length + 3 };
export function plainCharacter(id: Id): Character {
  const arms = id === 'dot';
  return {
    id, timing: TIMING[id], gait: GAIT[id], reach: REACH[id], limits: {}, channels: [...BASE, ...OWN], signs: [], deeds: [],
    work(s, host): Work | null {
      if (!/^(gather|collect|fetch|find|stow|pile|store|shelve)$/.test(s.kind) || id === 'kame' || id === 'rakko') return null;   // (these two need their own postures to reach anything)
      const y = host.ground(s.tx, s.tz), g = (dx: number, dz: number, side: number) => ({ p: { x: s.tx + dx, y: y + 0.05, z: s.tz + dz }, along: { x: side * Math.cos(s.head), y: 0, z: -side * Math.sin(s.head) },   // (palms up: each thumb to its own side)
        out: { x: 0, y: 1, z: 0 }, r: 0.05, as: 'under' as const });
      const c = Math.cos(s.head) * (id === 'dot' ? 0.11 : 0.04), z = -Math.sin(s.head) * (id === 'dot' ? 0.11 : 0.04);
      return { thing: s.kind, at: { x: s.tx, y, z: s.tz }, q: { x: 0, y: 0, z: 0, w: 1 }, grips: [g(c, z, 1), g(-c, -z, -1)], mark: null, count: 0, tool: null, stand: REACH[id].stand['ground'], cap: 0.35, appears: 'now' };
    },
    ground(g, s, c) {
      const w = g.walk, a = Math.PI * 2 * (w.phase - this.gait.duty / 2);
      if (arms) { const k = w.k * (s.holding ? 0 : 1) * 0.35; c[I.pl] += Math.cos(a) * k; c[I.pr] -= Math.cos(a) * k; c[I.bl] += -0.35 - 0.15 * w.k; c[I.br] += -0.35 - 0.15 * w.k; c[CH.chestYaw] -= Math.cos(a) * 0.1 * w.k; c[CH.chestPitch] += 0.05 * w.k; }
      if (id === 'rakko') { c[CH.bodyRoll] += Math.cos(a) * 0.1 * w.k; }
      if (id === 'kame') c[CH.bodyY] += 0.02 * w.k * (0.5 - 0.5 * Math.cos(Math.PI * 2 * w.phase));
    },
    task(s, c, h) {
      if (!s.arrived || !this.work) return; const w = cache.get(s.id); if (!w?.grips.length || s.ends === 'world') return;
      const put = /^(stow|pile|store|shelve)$/.test(s.kind), [a, b, d, e] = put ? this.timing.put : this.timing.pick, u = s.p; void a; void c;
      const n = this.reach.hands;
      for (let i = 0; i < n; i++) { const g = w.grips[i]; if (put) { if (u > e) continue; h.reach(i as 0 | 1, g, 0.1 * (1 - sm5(0, b, u)) + 0.08 * sm(d, e, u), sm(0, b * 0.6, u) * (1 - sm(d, e, u))); h.goals[i].claims = u >= b && u <= d; } else if (u < d + 0.02) h.reach(i as 0 | 1, g, 0.12 * (1 - sm5(a * 0.5, b, u)) + 0, sm(a * 0.3, b * 0.8, u)), h.goals[i].claims = u >= d; else if (e > d) { const k = sm5(d, e, u); lift(h.goals[i], g.p, i, id, k, s); } }
    },
    load(s, c, h) { if (id === 'kame' || id === 'rakko') return; if (s.arrived && /^(stow|pile|store|shelve|gather|collect|fetch)$/.test(s.kind) && s.p > 0 && s.p < 1) return; c[CH.chestPitch] -= id === 'dot' ? 0.1 : 0; for (let i = 0; i < REACH[id].hands; i++) h.body(i as 0 | 1, 'at_carry', { x: (i ? -1 : 1) * (id === 'dot' ? 0.11 : 0.04), y: 0, z: 0 }, 1); },
    face() {}, gesture() {}, react() {}, rest() {},
    apply(c, rig) {
      applyBase(c, rig); const J = rig.joints;
      if (arms) { add(J.JArmL, c[I.pl], 0, 0.08); add(J.JArmR, c[I.pr], 0, -0.08); add(J.JForeL, c[I.bl], 0, 0); add(J.JForeR, c[I.br], 0, 0); }
    },
  };
  function lift(o: HandGoal, p: V3, i: number, who: Id, k: number, s: Snap) {
    const cy = who === 'dot' ? 0.48 : who === 'rakko' ? 0.16 : 0.37, cz = who === 'dot' ? 0.26 : 0.36, w = wide(who) * (i ? -1 : 1), sn = Math.sin(s.head), cs = Math.cos(s.head); void w;
    o.w = 1; o.turn = 1; o.on = ''; o.claims = true; o.p.x = p.x - sn * (1 - 1) + 0; o.p.z = p.z; o.p.y = lerp(p.y, p.y - 0.05 + cy, k); { const q = i ? -1 : 1; o.along.x = cs * q; o.along.y = 0; o.along.z = -sn * q; } o.out.x = 0; o.out.y = 1; o.out.z = 0; void cz;
  }
}
const wide = (id: Id) => id === 'dot' ? 0.11 : 0.04;
const cache = new Map<Id, Work>();

/* ---------- the parts, at their plainest (parts.ts takes better ones in their place) ---------- */
const goalOf = (): HandGoal => ({ w: 0, turn: 1, on: '', p: { x: 0, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 }, out: { x: 0, y: -1, z: 0 }, shape: 'open', close: 0, claims: false });
export class PlainHands implements Hands {
  readonly goals: readonly [HandGoal, HandGoal, HandGoal] = [goalOf(), goalOf(), goalOf()];
  reach(side: 0 | 1 | 2, g: Work['grips'][number], gap: number, w: number) { const o = this.goals[side]; o.w = w; o.turn = 1; o.on = ''; o.p.x = g.p.x - g.out.x * gap; o.p.y = g.p.y + Math.abs(g.out.y) * gap; o.p.z = g.p.z - g.out.z * gap; o.along.x = g.along.x; o.along.y = g.along.y; o.along.z = g.along.z; o.out.x = g.out.x; o.out.y = g.out.y; o.out.z = g.out.z; o.claims = w > 0.99 && gap < 0.002; }
  body(side: 0 | 1 | 2, mark: string, off: V3 | null, w: number) { const o = this.goals[side]; o.w = w; o.turn = 1; o.on = mark; o.p.x = off?.x ?? 0; o.p.y = off?.y ?? 0; o.p.z = off?.z ?? 0; o.along.x = side === 1 ? -1 : 1; o.along.y = 0; o.along.z = 0; o.out.x = 0; o.out.y = 1; o.out.z = 0; o.claims = w > 0.99; }
  off(side: 0 | 1 | 2) { this.goals[side].w = 0; this.goals[side].claims = false; }
  free(side: 0 | 1 | 2) { return this.goals[side].w === 0; }
  clear() { this.off(0); this.off(1); this.off(2); }
}
export const plainParts: MakeParts = (ch): Parts => {
  const hands = new PlainHands(), tint: Tint = { slow: 0, low: 0, lids: 0, stiff: 0, light: 0 }, props: Props = { thing: () => null, update: () => {}, snap: () => {} }, work = ch.work.bind(ch);
  ch.work = (s, host) => { const w = work(s, host); if (w) cache.set(s.id, w); else cache.delete(s.id); return w; };
  return { hands, props, begin: () => tint, gaze: () => {}, talk: () => {}, rest: () => {}, event: () => {} };
};
export { clamp };
