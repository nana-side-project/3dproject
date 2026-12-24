// Lantern's own reach in place of the shared one of actor.ts, as asked for in notes/lantern.md: the knee of a fore foot at work goes out to the side,
// clear of the face, and a sole lies as it is told to, on a slope as in the air. For the pictures and for check.ts, until the actor has it.
import * as THREE from 'three'
import { leg, LEGS } from '../../../src/robots/acting/lantern-body.ts'
import { me } from '../../../src/robots/acting/lantern-self.ts'
import { deed } from '../../../src/robots/acting/lantern.ts'
export function ownReach(Actor) {
  const plain = Actor.prototype.solve, update = Actor.prototype.update, I = { fl: 0, fr: 1, hl: 2, hr: 3 }, p = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), Q = [0, 0, 0, 1], out = [0, 0, 0, 0]
  // how much of a hand each fore foot is, eased: the knee swings out, and the foot turns, over a third of a second, also when it lets go all at once
  Actor.prototype.update = function (s) { const S = this.own ??= [0, 1].map(() => ({ k: 0, m: 0, q: new THREE.Quaternion(), was: new THREE.Quaternion(), dt: 0 })); S.forEach((o, i) => { const to = Math.min(1, this.parts.hands.goals[i].w); const a = s.jump ? 1 : 1 - Math.exp(-s.dt / .07); o.m += (to - o.m) * a; o.k += (o.m - o.k) * a; o.was.copy(o.q); o.dt = s.jump ? 9 : s.dt; o.n = 0 }); update.call(this, s) }
  Actor.prototype.solve = function (L, at, turn, end, ...more) {
    if (this.body.id !== 'lantern' || !turn || this.body.root.getObjectByName('JTurnFL') === undefined) return plain.call(this, L, at, turn, end, ...more)
    const n = this.nodes4 ??= Object.fromEntries(Object.entries(this.body.joints).map(([a, b]) => [a, b.node]).concat(LEGS.map(l => ['JTurn' + l, this.body.root.getObjectByName('JTurn' + l)]))), i = I[L.spec.name], top = this.body.top, o = i < 2 ? this.own[i] : null
    top.updateMatrixWorld(true); top.worldToLocal(p.copy(at)); top.getWorldQuaternion(w).invert(); q.copy(w).multiply(turn)
    if (o) { if (o.n++ && this.parts.hands.goals[i].w <= 0) ; else if (o.k > .002 && o.dt < 1) q.copy(w.copy(o.was).slerp(q, 1 - Math.exp(-o.dt / (.08 * Math.min(1, o.k * 4) + 1e-4)))); o.q.copy(q) }
    q.toArray(Q); out[i] = leg(n, i, p.x, p.y, p.z, o ? o.k * .75 : 0, Q); top.updateMatrixWorld(true); return out[i]
  }
}
/** Lantern, with the small deed a scene asks for in place of the ones it would pick. */
export const playing = ch => ({ ...ch, rest(s, c) { if (s.data.deed && me.hands) deed(s.data.deed, s.t, s.data.at ? { x: s.data.ax, y: 0, z: s.data.az } : null, s, c, me.hands); else ch.rest(s, c) } })
