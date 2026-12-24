// Hands: where each goes, how it gets there without a jump, and the arm that follows (DESIGN.md 1.4 layer 10, 3.1).
//
// A job never sets an arm. It says each update where a hand should be: on a thing's grip, at a point of the world, or at a
// place on the body; and how far it has come on its way there (u, 0..1, from the job's own clock). At u = 1 the hand is
// exactly there, whatever the springs did to the body: that is what makes a touch a touch. A hand nobody asks for this
// update goes back to the arm's own swing.
//
//   hands.begin(dt)                       at the start of an update
//   hands.to(L, onThing('log', grip), u)  from character.task / load / gesture / react (the last one to ask wins)
//   hands.solve(rig, props)               after the body's joints and the things are set (props.settle): two-bone, last
import * as THREE from 'three';
import type { Grip, Id, Rig, V3 } from './types';
import { restOf, twoBone, type LimbRest } from './math';

export type Side = 0 | 1;
/** The body's left (+x) and right (-x). */
export const L: Side = 0, R: Side = 1;
export type Shape = 'open' | 'flat' | 'round' | 'hook' | 'pinch';
export interface Target {
  key: string;                     // the same key: the same place, still going there or on it. Another: off on a new way
  on: string;                      // 'world', 'root' (the drawn body on the ground, turned with it), a joint or marker, or 'thing:' + its key
  p: V3; along: V3 | null; out: V3 | null;   // in that frame. along: the bar toward the thumb. out: from the thing toward the palm's back... the way the hand comes from
  shape: Shape; r: number;
  claim: boolean;                  // it touches (T1 measures it); false while it only hovers, waves or points
}
const V = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const SHAPE_OF: Record<Grip['as'], Shape> = { bar: 'round', edge: 'hook', under: 'flat', rim: 'hook', pinch: 'pinch' };
/** On a grip of a thing this resident's props hold. */
export const onThing = (thing: string, g: Grip, tag = ''): Target => ({ key: thing + tag, on: 'thing:' + thing, p: g.p, along: g.along, out: g.out, shape: SHAPE_OF[g.as], r: g.r, claim: true });
export const inWorld = (key: string, p: V3, shape: Shape = 'open', claim = false, out: V3 | null = null, along: V3 | null = null): Target => ({ key, on: 'world', p, along, out, shape, r: 0.02, claim });
export const onBody = (key: string, joint: string, p: V3, shape: Shape = 'open', claim = false, out: V3 | null = null, along: V3 | null = null): Target => ({ key, on: joint, p, along, out, shape, r: 0.02, claim });

/** The bones of each pair of hands: upper, lower, end, and the marker that touches. */
export const ARMS: Record<Id, [string, string, string, string][]> = {
  dot: [['JArmL', 'JForeL', 'JHandL', 'at_hand_l'], ['JArmR', 'JForeR', 'JHandR', 'at_hand_r']],
  lantern: [['JThighFL', 'JShinFL', 'JFootFL', 'at_foot_fl'], ['JThighFR', 'JShinFR', 'JFootFR', 'at_foot_fr']],
  rakko: [['JArmL', 'JElbowL', 'JPawL', 'at_paw_l'], ['JArmR', 'JElbowR', 'JPawR', 'at_paw_r']],
  kame: [['JFrontL', 'JWristL', 'at_flip_l', 'at_flip_l'], ['JFrontR', 'JWristR', 'at_flip_r', 'at_flip_r']],
};
const FADE: Record<Id, number> = { dot: 0.25, rakko: 0.22, lantern: 0.45, kame: 0.7 };
const jerk = (u: number) => { const x = u <= 0 ? 0 : u >= 1 ? 1 : u; return x * x * x * (x * (x * 6 - 15) + 10); };

export interface Hand {
  side: Side; want: Target | null; u: number; arc: number;
  now: Target | null; age: number; free: number;   // free: seconds since nobody asks for it
  from: THREE.Vector3; v0: THREE.Vector3; vel: THREE.Vector3; at: THREE.Vector3; goal: THREE.Vector3;   // from, v0 (as it set off), vel, at: in the root's frame; goal: in the world
  ok: boolean; miss: number;      // how far the marker ended from what was asked (0 while on its way)
  on: string;        // the thing it truly holds this update, '' if none: what T1 and T2 read
  shape: Shape; close: number; r: number;   // for the character's fingers
}
const _f = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

export interface Finder { find(name: string): THREE.Object3D | null }   // props: where a thing is ('thing:…')

export class Hands {
  readonly hand: [Hand, Hand];
  private rest: (LimbRest & { hand: THREE.Vector3; pole: THREE.Vector3 })[] | null = null;
  private dt = 0;
  /** By how much the hands could not reach what they claim, in the root's frame, gathered over the last moments: see lend() in jobs.ts. */
  readonly short = { x: 0, y: 0, z: 0 };
  constructor(readonly id: Id) { this.hand = [this.make(L), this.make(R)]; }
  private make(side: Side): Hand { return { side, want: null, u: 0, arc: 0, now: null, age: 0, free: 9, from: new THREE.Vector3(), v0: new THREE.Vector3(), vel: new THREE.Vector3(), at: new THREE.Vector3(), goal: new THREE.Vector3(), ok: false, miss: 0, on: '', shape: 'open', close: 0, r: 0.02 }; }
  begin(dt: number) { this.dt = dt; for (const h of this.hand) h.want = null; }
  /** Send a hand. u: how far along its way (0..1, on the job's clock); arc: metres its way bows upward. */
  to(side: Side, t: Target, u = 1, arc = 0) { const h = this.hand[side]; h.want = t; h.u = u; h.arc = arc; }
  /** Both hands to a thing's first two grips. The first grip is for the left hand. */
  both(thing: string, g: readonly Grip[], u = 1, arc = 0) { this.to(L, onThing(thing, g[0]), u, arc); this.to(R, onThing(thing, g[1]), u, arc); }
  /** Is this hand asked for by anyone so far this update? */
  busy(side: Side) { return this.hand[side].want !== null; }
  /** Everything at its goal at once (Snap.jump). */
  jump() { this.short.x = this.short.y = this.short.z = 0; for (const h of this.hand) { h.now = null; h.free = 9; h.ok = false; h.age = 9; } }

  private measure(rig: Rig) {
    const j = rig.joints;
    this.rest = ARMS[this.id].map(([, lo, end, mark], k) => {
      const A = j[lo].rest.p, B = end === mark ? rig.marks[mark].rest.p : j[end].rest.p, H = end === mark ? V() : rig.marks[mark].rest.p, s = k ? -1 : 1;
      const p = j[lo].pole ?? (this.id === 'dot' ? V(s * 0.55, -0.35, -1) : this.id === 'rakko' ? V(s * 1, -0.5, -0.3) : this.id === 'lantern' ? V(s * 0.8, 1, 0.2) : V(s, 0.2, 0.3)), pole = new THREE.Vector3(p.x, p.y, p.z).normalize();
      return { ...restOf(new THREE.Vector3(A.x, A.y, A.z), new THREE.Vector3(B.x, B.y, B.z), pole), hand: new THREE.Vector3(H.x, H.y, H.z), pole };
    });
  }
  /** Where a target is now, in the world. */
  private place(t: Target, rig: Rig, root: THREE.Object3D, things: Finder, out: THREE.Vector3): THREE.Object3D | null {
    out.set(t.p.x, t.p.y, t.p.z);
    if (t.on === 'world') return null;
    const n = t.on === 'root' ? root : t.on.startsWith('thing:') ? things.find(t.on) : (rig.joints[t.on] ?? rig.marks[t.on])?.node as THREE.Object3D;
    if (n) out.applyMatrix4(n.matrixWorld);
    return n ?? null;
  }
  /** Bring the arms to the hands. The body's joints and the things must stand where they will be drawn (matrices up to date). */
  solve(rig: Rig, root: THREE.Object3D, things: Finder) {
    if (!this.rest) this.measure(rig);
    const dt = this.dt, fade = FADE[this.id], sh = this.short, leak = Math.exp(-dt * 1.2); sh.x *= leak; sh.y *= leak; sh.z *= leak;
    for (const h of this.hand) {
      const [upN, loN, endN, markN] = ARMS[this.id][h.side], up = rig.joints[upN].node as THREE.Object3D, lo = rig.joints[loN].node as THREE.Object3D, end = (rig.joints[endN] ?? rig.marks[endN]).node as THREE.Object3D, mark = rig.marks[markN].node as THREE.Object3D, rest = this.rest![h.side];
      h.on = ''; h.miss = 0;
      // (where the arm's own swing would have it: the character has already set the arm's joints for this)
      mark.getWorldPosition(_a); const free = _f.copy(root.worldToLocal(_a));
      if (!h.ok) { h.ok = true; h.at.copy(free); h.vel.set(0, 0, 0); }
      const t = h.want;
      if (t) {
        if (!h.now || h.now.key !== t.key || h.now.on !== t.on) { h.from.copy(h.at); h.v0.copy(h.vel); h.age = 0; }
        else h.age += dt;
        h.now = t; h.free = 0;
        const n = this.place(t, rig, root, things, _b);
        // (on its way: from where it was, over a small arc, stopping a finger's breadth off, then closing. A job that asks
        // for the end at once still gets a short way)
        const u = Math.min(h.u, h.age > 1.2 * fade ? 1 : jerk(h.age / (1.2 * fade)) + (h.u < 1 ? 1 : 0)), e = jerk(u);
        if (t.out && u < 1) { _c.set(t.out.x, t.out.y, t.out.z); if (n) _c.transformDirection(n.matrixWorld); _b.addScaledVector(_c, 0.03 * (1 - jerk((u - 0.8) / 0.2)) * Math.min(1, u * 3)); }
        const goal = root.worldToLocal(_b);
        const d = Math.exp(-h.age * 14);
        _a.copy(h.from).lerp(goal, e).addScaledVector(h.v0, h.age * d * (1 - e)); _a.y += h.arc * Math.sin(Math.PI * e);
        h.shape = t.shape; h.r = t.r; h.close = u >= 1 ? Math.min(1, h.close + dt / 0.12) : Math.max(0, 1 - u * 2) * h.close;
        if (u >= 1 && t.claim) h.on = t.on === 'world' ? t.key : t.on.replace('thing:', '');
      } else {
        // let go: back to the arm's own swing
        if (h.free === 0) { h.from.copy(h.at); h.v0.copy(h.vel); }
        h.free += dt; h.now = null; h.close = Math.max(0, h.close - dt / 0.15);
        const w = jerk(h.free / (fade * 1.4));
        if (w >= 1) { this.track(h, free, dt); h.goal.copy(free); root.localToWorld(h.goal); continue; }
        _a.copy(h.from).lerp(free, w).addScaledVector(h.v0, h.free * Math.exp(-h.free * 14) * (1 - w));
      }
      // the hand's own turn: palm and thumb as the grip asks, else in line with the forearm
      h.goal.copy(_a); root.localToWorld(h.goal);
      const parent = up.parent!; _b.copy(h.goal); parent.worldToLocal(_b);
      const oriented = !!(t && t.along && t.out && endN !== markN);
      if (oriented) {
        const n = this.place(t!, rig, root, things, _c);
        _y.set(t!.along!.x, t!.along!.y, t!.along!.z); _z.set(-t!.out!.x, -t!.out!.y, -t!.out!.z); if (n) { _y.transformDirection(n.matrixWorld); _z.transformDirection(n.matrixWorld); }
        _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y).normalize(); _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
        parent.getWorldQuaternion(_q2).invert(); _q.premultiply(_q2);      // (in the frame of the arm's parent)
        const k = jerk(Math.min(1, h.u) * 1.3 - 0.3); _q2.identity().slerp(_q, k); _q.copy(_q2);
        const mq = rig.marks[markN].rest.q; _q2.set(mq.x, mq.y, mq.z, mq.w).invert(); _q.multiply(_q2);
        _c.copy(rest.hand).applyQuaternion(_q); _b.sub(_c); twoBone(up, lo, rest, _b, rest.pole);
        _q2.copy(up.quaternion).multiply(lo.quaternion).invert(); end.quaternion.copy(_q2.multiply(_q));
      } else {
        // (the hand is a straight end of the forearm here: found in three rounds)
        _y.copy(_b); if (endN !== markN) { const jr = rig.joints[endN].rest.q; end.quaternion.set(jr.x, jr.y, jr.z, jr.w); }
        for (let i = 0; i < 4; i++) { twoBone(up, lo, rest, _y, rest.pole); if (!rest.hand.lengthSq()) break; _q.copy(up.quaternion).multiply(lo.quaternion).multiply(end.quaternion); _c.copy(rest.hand).applyQuaternion(_q); _y.copy(_b).sub(_c); }
      }
      up.updateMatrixWorld(true);
      mark.getWorldPosition(_a); h.miss = _a.distanceTo(h.goal); root.worldToLocal(_a);
      if (t?.claim && h.u > 0.8 && h.miss > 0.004) { _c.copy(h.goal); root.worldToLocal(_c).sub(_a); const k = Math.min(1, dt * 14); sh.x += _c.x * k; sh.y += _c.y * k; sh.z += _c.z * k; } this.track(h, _a, dt);
    }
  }
  private track(h: Hand, at: THREE.Vector3, dt: number) { if (dt > 0) { _c.copy(at).sub(h.at).divideScalar(dt); if (_c.lengthSq() < 25) h.vel.copy(_c); else h.vel.set(0, 0, 0); } h.at.copy(at); }
}
