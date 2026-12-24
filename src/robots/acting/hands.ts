// Hands: where each goes, how it gets there without a jump (DESIGN.md 1.4 layer 10, 3.1). The arm itself is solved by the
// actor, last of all (actor.ts, hand()): this says where the hand's marker has to be.
//
// A job never sets an arm. It says each update where a hand should be: on a thing's grip, at a point of the world, or at a
// place on the body; and how far it has come on its way there (u, 0..1, from the job's own clock). At u = 1 the hand is
// exactly there, whatever the springs did to the body. A hand nobody asks for goes back to the arm's own swing.
//
//   const h = handsOf(h0), p = propsOf(p0)     in character.task / load / gesture / react: the same objects, with all they can do
//   h.to(L, onThing('held', grip), u, .04)     the last one to ask wins
import * as THREE from 'three';
import type { Grip, HandGoal, Hands, Rig, Shape, Side, V3 } from './types';
import { frameOf, sm5 } from './math';
import type { Body } from './rig';

/** The body's left (+x) and right (-x), and the snout. */
export const L = 0 as const, R = 1 as const, SNOUT = 2 as const;
export interface Target {
  key: string;                     // the same key: the same place, still going there or on it. Another: off on a new way
  on: string;                      // '' the world, 'root' (the drawn body on the ground, turned with it), a joint or marker
  p: V3; along: V3 | null; out: V3 | null;   // in that frame. along: the bar toward the thumb. out: where the palm looks (from below: up)
  shape: Shape; r: number;
  claim: boolean;                  // it touches (T1 measures it); false while it only hovers, waves or points
}
const SHAPE_OF: Record<Grip['as'], Shape> = { bar: 'round', edge: 'hook', under: 'flat', rim: 'hook', pinch: 'pinch' };
/** A grip of a thing the props hold. `thing:` is looked up by the props when the hand is sent. */
export const onThing = (thing: string, g: Grip, tag = ''): Target => ({ key: thing + tag, on: 'thing:' + thing, p: g.p, along: g.along, out: g.out, shape: SHAPE_OF[g.as], r: g.r, claim: true });
export const inWorld = (key: string, p: V3, shape: Shape = 'open', claim = false, out: V3 | null = null, along: V3 | null = null): Target => ({ key, on: '', p, along, out, shape, r: 0.02, claim });
export const onBody = (key: string, joint: string, p: V3, shape: Shape = 'open', claim = false, out: V3 | null = null, along: V3 | null = null): Target => ({ key, on: joint, p, along, out, shape, r: 0.02, claim });
/** Where a thing is in the frame it leads in: given by the props. */
export interface Places { frame(thing: string): { on: string; p: THREE.Vector3; q: THREE.Quaternion; s: number } | null }

const goal = (): HandGoal => ({ w: 0, turn: 1, on: '', p: { x: 0, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 }, out: { x: 0, y: 0, z: 1 }, shape: 'open', close: 0, claims: false });
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const _p = V(), _y = V(), _z = V(), _q = Q(), _q2 = Q(), _s = V(), _w = V(), set = (o: V3, v: V3) => { o.x = v.x; o.y = v.y; o.z = v.z; };
const FADE: Record<string, number> = { dot: 0.25, rakko: 0.22, lantern: 0.45, kame: 0.7 };
interface Way { key: string; age: number; from: THREE.Vector3; turn: THREE.Quaternion; asked: boolean; u: number; free: number; held: boolean; out: number }

/** From here up (m over the ground) bending brings a hand no nearer. */
const HIGH = 0.5;
export class JobHands implements Hands {
  readonly goals: readonly [HandGoal, HandGoal, HandGoal] = [goal(), goal(), goal()];
  /** How far each marker stayed from what it claimed at the last update, in the drawn body's own frame (m). For lend(). */
  readonly short: V3 = { x: 0, y: 0, z: 0 };
  /** Set by the props: where things are. */
  places: Places | null = null;
  private way: Way[] = [0, 1, 2].map(() => ({ key: '', age: 9, from: V(), turn: Q(), asked: false, u: 0, free: 9, held: false, out: 0 }));
  private dt = 0; private root: THREE.Object3D; private mark: (THREE.Object3D | null)[]; private fade: number; private scale: number;
  constructor(readonly rig: Rig) {
    const b = rig as Body; this.root = b.root; this.scale = b.scale; this.mark = [b.arms[0]?.mark ?? null, b.arms[1]?.mark ?? null, (rig.marks.at_nose?.node as THREE.Object3D) ?? null]; this.fade = FADE[rig.id];
  }
  /** First of all in an update. */
  begin(dt: number, jump: boolean) {
    this.dt = dt; const s = this.short, k = Math.exp(-dt * 1.2); s.x *= k; s.y *= k; s.z *= k; if (jump) s.x = s.y = s.z = 0;
    this.way.forEach((w, i) => {
      const g = this.goals[i], m = this.mark[i]; if (jump) { w.key = ''; w.age = 9; w.free = 9; w.held = false; w.out = 0; }
      if (!jump && g.w > 0.99 && w.u > 0.8 && w.asked && m && i < 2) {
        _p.set(g.p.x, g.p.y, g.p.z); if (g.on) (this.rig as Body).node(g.on)?.localToWorld(_p); this.root.worldToLocal(_p).multiplyScalar(this.scale);
        m.getWorldPosition(_w); this.root.worldToLocal(_w).multiplyScalar(this.scale); _p.sub(_w); if (_p.length() > 0.004 && _p.length() < 0.5) { const e = Math.min(1, dt * 12); s.x += _p.x * e; s.y += _p.y * e; s.z += _p.z * e; }
      }
      if (!w.asked) { w.key = ''; w.free += dt; } else w.free = 0; w.asked = false; w.age += dt;
    });
  }
  /** Last of the layers: a hand let go does not drop its turn at once, it eases out of where it was (place and turn together). */
  letGo() {
    for (const i of [0, 1] as const) {
      const w = this.way[i], g = this.goals[i], m = this.mark[i], T = this.fade * 1.4; if (w.asked) { w.held = true; continue; } if (g.w > 0 || !m || !w.held) { w.held = false; continue; }
      if (w.out === 0) { m.getWorldPosition(w.from); this.root.worldToLocal(w.from); m.getWorldQuaternion(w.turn); w.turn.premultiply(this.root.getWorldQuaternion(_q).invert()); }
      w.out += this.dt; if (w.out >= T) { w.held = false; w.out = 0; continue; }
      g.w = 1 - sm5(0, 1, w.out / T); g.turn = 1; g.on = 'root'; set(g.p, w.from); set(g.along, _y.set(0, 1, 0).applyQuaternion(w.turn)); set(g.out, _z.set(0, 0, 1).applyQuaternion(w.turn)); g.shape = 'open'; g.close = 0; g.claims = false;
    }
  }
  clear() { for (const g of this.goals) { g.w = 0; g.claims = false; g.on = ''; g.turn = 1; g.close = 0; g.shape = 'open'; } }
  /** Send a hand. u: how far along its way (0..1, on the job's clock); arc: metres its way bows upward; gap: how far off the place it stops until the last fifth of the way. */
  to(side: Side, t: Target, u = 1, arc = 0, gap = 0.03) {
    const g = this.goals[side], w = this.way[side], m = this.mark[side]; let on = t.on; _p.set(t.p.x, t.p.y, t.p.z); const oriented = !!(t.along && t.out);
    if (oriented) { _y.set(t.along!.x, t.along!.y, t.along!.z); _z.set(t.out!.x, t.out!.y, t.out!.z); }
    if (on.startsWith('thing:')) { const f = this.places?.frame(on.slice(6)); if (!f) return; on = f.on; _p.multiplyScalar(f.s).applyQuaternion(f.q).add(f.p); if (oriented) { _y.applyQuaternion(f.q); _z.applyQuaternion(f.q); }
      // (from below: the palm up and the thumb out to its own side, however the thing lies)
      if (t.shape === 'flat' && oriented && side < 2) { this.root.getWorldQuaternion(_q); const n = on ? (this.rig as Body).node(on) : null; _y.set(side === 0 ? 1 : -1, 0, 0).applyQuaternion(_q); _z.set(0, 1, 0); if (n) { n.getWorldQuaternion(_q).invert(); _y.applyQuaternion(_q); _z.applyQuaternion(_q); } } }
    // (round a bar a palm lies as the forearm comes to it: turned about the bar until the wrist is straight)
    if (t.shape === 'round' && oriented && side < 2 && this.rig.id === 'dot') {
      const n = on ? (this.rig as Body).node(on) : null; if (n) { n.localToWorld(_p); n.getWorldQuaternion(_q); _y.applyQuaternion(_q); _z.applyQuaternion(_q); }
      (this.rig as Body).arms[side].up.getWorldPosition(_w); _w.subVectors(_p, _w).normalize(); _w.cross(_y).multiplyScalar(side === 0 ? 1 : -1); if (_w.length() > 0.2) _z.copy(_w).normalize();
      if (n) { n.worldToLocal(_p); _q.invert(); _y.applyQuaternion(_q); _z.applyQuaternion(_q); }
    }
    if (w.key !== t.key) { w.key = t.key; w.age = 0; if (m) { m.getWorldPosition(w.from); this.root.worldToLocal(w.from); m.getWorldQuaternion(w.turn); this.root.getWorldQuaternion(_q); w.turn.premultiply(_q.invert()); } }
    w.asked = true; w.u = u; w.out = 0;
    const e = sm5(0, 1, Math.min(u, w.age > this.fade ? 1 : u < 1 ? 1 : w.age / this.fade));
    g.w = 1; g.claims = false; g.shape = t.shape; g.close = e >= 1 ? Math.min(1, g.close + 1) : 0;
    if (e >= 1) { if (on === '') { _s.copy(_p); this.root.worldToLocal(_s); if (_s.y * this.scale >= HIGH) { on = 'root'; _p.copy(_s); if (oriented) { this.root.getWorldQuaternion(_q).invert(); _y.applyQuaternion(_q); _z.applyQuaternion(_q); } } } g.on = on; set(g.p, _p); g.turn = oriented ? 1 : 0; if (oriented) { set(g.along, _y); set(g.out, _z); } g.claims = t.claim; return; }
    // on its way: from where it was on the body, over a small arc, stopping a finger's breadth off, then closing
    const f = on ? (this.rig as Body).node(on) : null; if (f) { f.localToWorld(_p); f.getWorldQuaternion(_q); if (oriented) { _y.applyQuaternion(_q); _z.applyQuaternion(_q); } }
    if (t.out) _p.addScaledVector(_z, -gap * (1 - sm5(0.8, 1, u)) * Math.min(1, u * 3));
    this.root.worldToLocal(_p); _s.copy(w.from).lerp(_p, e); _s.y += arc / this.scale * Math.sin(Math.PI * e); const far = (on === '' || on === 'root') && _s.y * this.scale < HIGH;   // (something above him Dot stands up to: he does not bend)
    // (on its way a hand never asks for more than its arm has: it keeps a bent elbow and comes along the edge of its reach)
    if (!far && side < 2 && this.rig.id === 'dot') { const a = (this.rig as Body).arms[side], top = a.span * 0.94 / this.scale; a.up.getWorldPosition(_w); this.root.worldToLocal(_w); _s.sub(_w); const l = _s.length(); if (l > top) _s.multiplyScalar(1 + (top / l - 1) * (1 - sm5(0.75, 1, e))); _s.add(_w); }
    g.on = far ? '' : 'root'; if (far) this.root.localToWorld(_s); set(g.p, _s);   // (in the world, so that the hips and back come along from the start of the way)
    g.turn = oriented ? 1 : 1 - e;
    if (!oriented) { _q.copy(w.turn); if (far) _q.premultiply(this.root.getWorldQuaternion(_q2)); set(g.along, _y.set(0, 1, 0).applyQuaternion(_q)); set(g.out, _z.set(0, 0, 1).applyQuaternion(_q)); }   // (a turn it had is given up along the way, not at once)
    else { frameOf(_q2, _y, _z); this.root.getWorldQuaternion(_q); _q2.premultiply(_q.invert()); _q.copy(w.turn).slerp(_q2, sm5(0.1, 0.95, e)); if (far) _q.premultiply(this.root.getWorldQuaternion(_q2)); set(g.along, _y.set(0, 1, 0).applyQuaternion(_q)); set(g.out, _z.set(0, 0, 1).applyQuaternion(_q)); }
  }
  /** Both hands to two grips of a thing: the first for the left. */
  both(thing: string, g: readonly Grip[], u = 1, arc = 0) { this.to(L, onThing(thing, g[0]), u, arc); this.to(R, onThing(thing, g[1] ?? g[0]), u, arc); }
  /** Is this hand asked for by anyone so far in this update? */
  busy(side: Side) { return this.goals[side].w > 0; }
  /** Seconds this hand has been left to itself. */
  idle(side: Side) { return this.way[side].free; }

  /* the plain ones of the contract: no way of their own, w and gap are the caller's */
  reach(side: Side, gr: Grip, gap: number, w: number) { const g = this.goals[side]; g.w = w; g.turn = 1; g.on = ''; g.p.x = gr.p.x - gr.out.x * gap; g.p.y = gr.p.y - gr.out.y * gap; g.p.z = gr.p.z - gr.out.z * gap; set(g.along, gr.along); set(g.out, gr.out); g.shape = SHAPE_OF[gr.as]; g.close = gap < 0.01 ? 1 : 0; g.claims = w > 0.99 && gap < 0.004; }
  body(side: Side, mark: string, off: V3 | null, w: number) { const g = this.goals[side]; g.w = w; g.turn = 1; g.on = mark; g.p.x = off?.x ?? 0; g.p.y = off?.y ?? 0; g.p.z = off?.z ?? 0; g.along.x = 1; g.along.y = g.along.z = 0; g.out.x = g.out.z = 0; g.out.y = 1; g.shape = 'flat'; g.close = 0; g.claims = w > 0.99; }
  off(side: Side) { const g = this.goals[side]; g.w = 0; g.claims = false; }
  free(side: Side) { return this.goals[side].w === 0; }
}
/** The hands a character is given, with all they can do (parts.ts always makes these). */
export const handsOf = (h: Hands) => h as JobHands;
