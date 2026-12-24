// Things whose way a character works out itself: Rakko and Kamemaru say each update where the thing is, on them or in the
// world, and here it is given a shape and drawn. Until the paws have it the island's own drawing is the thing.
import * as THREE from 'three';
import type { Snap, V3 } from './types';
import type { Body } from './rig';
import type { JobHands } from './hands';
import type { JobProps } from './props';
import { rakkoHolds } from './rakko';
import { FIND_R, heldOf, onHim } from './kamemaru';
import { clamp, sm5 } from './math';

const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);
/** What the sea brings, by its number (residents.ts DRIFT): the shapes 'drift0' .. 'drift3'. */
export const driftShape = (s: Snap) => 'drift' + Math.max(0, s.findKind);
const has = (p: JobProps, shape: string, other: string) => (p.grips(shape).length || p.known(shape) ? shape : other);

/** On the island these things are drawn by index.ts (Extra), in the island's own shapes and sizes; here only their place is kept,
 *  for the hand-over and the tests. The film page, which has no Extra, asks for them to be drawn. */
let drawn = false; export const drawHolds = (on: boolean) => { drawn = on; };
export class Holds {
  private gripped = -1; private turn = 0; private item = -1;
  constructor(readonly body: Body) {}
  /** After the reach, before the things are drawn. work: where the job has the thing or its place. */
  show(s: Snap, h: JobHands, p: JobProps, item: { x: number; z: number; ry: number } | null, n: number, work: V3 | null) {
    if (s.id === 'rakko') this.rakko(s, h, p, item, n); else if (s.id === 'kame') this.kame(s, p, item, n, work);
  }
  private rakko(s: Snap, h: JobHands, p: JobProps, item: { ry: number } | null, n: number) {
    const H = rakkoHolds.held, st = rakkoHolds.stone; if (st.out > 0.02) { _q.setFromAxisAngle(_a.set(1, 0, 0), -Math.PI / 2); const o = 1 - st.out; p.it('own', has(p, 'ownstone', 'stone')).unseen(!drawn).scaled(0.45).at('at_hug', { x: 0.05 * o, y: -0.055 - 0.05 * o, z: -0.005 - 0.02 * o }, _q); }
    if (!H.kind) { this.gripped = -1; return; }
    const lying = !s.holding && s.arrived && !!s.kind && !s.food && n >= 0; _q.set(H.q.x, H.q.y, H.q.z, H.q.w);
    if (lying) {
      if (this.gripped < 0) { if (!h.goals[0].claims && !h.goals[1].claims) return; this.gripped = s.t; const a = item ? item.ry - s.head : 0; this.turn = Math.atan2(Math.sin(2 * a), Math.cos(2 * a)) / 2; this.item = n; }
      if (drawn) p.veil(this.item);
    }
    if (this.gripped >= 0 && this.turn) { const k = 1 - sm5(0, 0.7, s.kind && s.t >= this.gripped ? s.t - this.gripped : 9); if (k > 0) _q.multiply(_r.setFromAxisAngle(_y, this.turn * k)); else this.turn = 0; }
    if (!lying) this.gripped = -1;
    const food = !!s.food && H.size < 1, t = p.it('held', H.kind === 'drift' ? has(p, driftShape(s), 'coconut') : has(p, H.kind, 'stone')).scaled(food ? 0.45 + 0.55 * H.size : 1); t.unseen(!drawn).by = 'hand'; t.at(H.on, H.p, _q);
  }
  private kame(s: Snap, p: JobProps, item: { x: number; z: number; ry: number } | null, n: number, work: V3 | null) {
    const H = heldOf(s); if (!H) return; if (H.lies >= 1 && H.push <= 0) return;
    const r = FIND_R[Math.max(0, s.findKind)] ?? 0.1, yaw = this.body.root.rotation.y || s.head; onHim(this.body, H.q, r, _p);
    if (H.lies > 0 && item) { const g = p.floor(item.x, item.z); _a.set(item.x + Math.sin(yaw) * 0.1 * H.push, g + r * 0.85, item.z + Math.cos(yaw) * 0.1 * H.push); _p.lerp(_a, clamp(H.lies)); }
    _p.y = Math.max(_p.y, p.floor(_p.x, _p.z) + r * 0.94);   // (never pressed down into the sand)
    if (H.put > 0 && work) _p.lerp(_a.set(work.x, work.y, work.z), H.put);
    if (drawn && !s.holding && n >= 0) p.veil(n);
    _q.setFromAxisAngle(_y, (item && !s.holding ? item.ry : s.head)); if (H.push && item) _q.premultiply(_r.setFromAxisAngle(_a.set(Math.cos(yaw), 0, -Math.sin(yaw)), H.push * 0.1 / r));
    const t = p.it('held', has(p, driftShape(s), 'coconut')); t.unseen(!drawn).by = 'hand'; t.scaled(1).lies(_p, _q, 1);
  }
}
