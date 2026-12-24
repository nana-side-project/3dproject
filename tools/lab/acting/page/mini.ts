// A small stand-in for the real actor (src/robots/acting/actor.ts, S-a), so the jobs can be filmed before it is here: the
// drawn place beside the island's, planted feet, springs on the channels, then things, then hands, in the order of DESIGN.md
// 1.4. It is only for filming; where the real Actor exists the page uses that.
import * as THREE from 'three';
import type { Chan, Id, Snap, V3 } from '../../../../src/robots/acting/types';
import { hk, restOf, spring, twoBone, type LimbRest, type Spring } from '../../../../src/robots/acting/math';
import { Hands } from '../../../../src/robots/acting/hands';
import type { Props } from '../../../../src/robots/acting/props';
import { CORE, lend, type Doer } from '../../../../src/robots/acting/jobs';
import { CH, stickApply, type StickBody } from './stick';

export interface Part { doer: Doer; play(s: Snap, c: Chan, h: Hands, p: Props): void; /** where the drawn feet should stand for this job, and which way (world) */ stand?(s: Snap): { x: number; z: number; head: number; cap: number } | null }
interface Foot { x: number; z: number; y: number; hx: number; hz: number; ph: number; fx: number; fz: number; tx: number; tz: number; up: number; thigh: string; shin: string; foot: string; rest: LimbRest; pole: THREE.Vector3; ank: number }
const LEGS: Record<Id, [string, string, string, number][]> = { dot: [['JThighL', 'JShinL', 'JFootL', 0], ['JThighR', 'JShinR', 'JFootR', 0.5]], lantern: [['JThighFL', 'JShinFL', 'JFootFL', 0], ['JThighFR', 'JShinFR', 'JFootFR', 0.5], ['JThighHL', 'JShinHL', 'JFootHL', 0.5], ['JThighHR', 'JShinHR', 'JFootHR', 0]], rakko: [['JThighL', 'JKneeL', 'JFootL', 0], ['JThighR', 'JKneeR', 'JFootR', 0.5]], kame: [] };
const CYCLE: Record<Id, number> = { dot: 0.6, lantern: 0.6, rakko: 0.26, kame: 0.46 }, LIFT: Record<Id, number> = { dot: 0.045, lantern: 0.05, rakko: 0.03, kame: 0 };
const TURN: Record<Id, number> = { dot: 2.6, lantern: 1.6, rakko: 3, kame: 0.7 };
const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion();
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));

export class Mini {
  readonly hands: Hands; readonly root: THREE.Group; x = 0; z = 0; head = 0; off = { x: 0, z: 0 }; private goal: Chan = new Float32Array(CORE.length); private shown: Chan = new Float32Array(CORE.length); private sp: Spring[] = CORE.map(() => ({ x: 0, v: 0 })); private feet: Foot[]; private cyc = 0; private first = true; private y: Spring = { x: 0, v: 0 };
  private vx = 0; private vz = 0; private walkK = 0; slip = 0;
  constructor(readonly body: StickBody, readonly props: Props, public part: Part, readonly ground: (x: number, z: number) => number) {
    this.root = body.root; this.hands = new Hands(body.rig.id); props.bind(body.rig, body.root, props.veil);
    this.root.updateMatrixWorld(true);
    this.feet = LEGS[body.rig.id].map(([thigh, shin, foot, ph]) => {
      const J = body.rig.joints, f = J[foot].node as THREE.Object3D, w = f.getWorldPosition(new THREE.Vector3()), s = J[shin].rest.p, k = J[foot].rest.p, lat = body.rig.id === 'lantern', pole = lat ? new THREE.Vector3(Math.sign(w.x) * 0.5, 1, Math.sign(w.z) * 0.3).normalize() : new THREE.Vector3(Math.sign(w.x) * 0.12, 0, 1).normalize();
      const sole = Object.values(body.rig.marks).find((m) => m.name.startsWith('at_sole') && (m.node as THREE.Object3D).parent === f)!; const ank = -sole.rest.p.y;
      return { x: 0, z: 0, y: 0, hx: w.x, hz: w.z - (body.rig.id === 'rakko' ? -0.02 : 0), ph, fx: 0, fz: 0, tx: 0, tz: 0, up: -1, thigh, shin, foot, rest: restOf(new THREE.Vector3(s.x, s.y, s.z), new THREE.Vector3(k.x, k.y, k.z), pole), pole, ank };
    });
  }
  private home(f: Foot, wide: number, stag: number, out: V3) { const s = Math.sign(f.hx), x = f.hx + s * wide * 0.5, z = f.hz + (this.feet.length === 2 ? s * stag * 0.5 : 0), c = Math.cos(this.head), n = Math.sin(this.head); out.x = this.x + x * c + z * n; out.z = this.z - x * n + z * c; return out; }
  update(s: Snap) {
    const dt = s.dt, id = this.body.rig.id, d = this.part.doer, c = this.goal;
    // 1 stance: the island's place plus an offset that grows on the way to the work point and is walked off after it
    const st = this.part.stand?.(s) ?? null, ox = this.x, oz = this.z, vMax = Math.max(0.12, (s.speed > 0.02 ? 0.2 : 0.9) * (s.speed || 0.5));
    let wx = 0, wz = 0, wh = s.head;
    if (st && (s.arrived || s.togo < 7)) { wx = st.x - s.x; wz = st.z - s.z; const l = Math.hypot(wx, wz); if (!s.arrived) { const k = Math.min(1, l) / (l || 1); const ahead = s.togo; void ahead; const hx = Math.sin(s.head), hz = Math.cos(s.head), al = Math.max(0, wx * hx + wz * hz); wx = hx * Math.min(al, st.cap) * k; wz = hz * Math.min(al, st.cap) * k; } else if (l > st.cap) { wx *= st.cap / l; wz *= st.cap / l; } if (s.arrived || s.togo < 0.8) wh = st.head; }
    const ex = wx - this.off.x, ez = wz - this.off.z, el = Math.hypot(ex, ez), sp = Math.min(vMax, el * 3.5); if (el > 1e-4) { this.off.x += ex / el * Math.min(el, sp * dt); this.off.z += ez / el * Math.min(el, sp * dt); }
    if (this.first || s.jump) { this.off.x = wx; this.off.z = wz; this.head = wh; }
    this.x = s.x + this.off.x; this.z = s.z + this.off.z; const dh = wrap(wh - this.head); this.head += Math.sign(dh) * Math.min(Math.abs(dh), Math.min(TURN[id], Math.abs(dh) * 5 + 0.05) * dt);
    if (!this.first && dt > 0) { this.vx = (this.x - ox) / dt; this.vz = (this.z - oz) / dt; }
    const v = Math.hypot(this.vx, this.vz), moving = v > 0.06; this.walkK += ((moving ? Math.min(1, v / 0.3) : 0) - this.walkK) * Math.min(1, dt * 7);
    const rough = this.ground(this.x, this.z); if (this.first || s.jump) { this.y.x = rough; this.y.v = 0; } else spring(this.y, rough, 0.08, dt);
    this.root.position.set(this.x, this.y.x, this.z); this.root.rotation.y = this.head; this.root.updateMatrixWorld(true);
    // 2-7 goals
    c.fill(0); this.hands.begin(dt); this.props.begin(dt); if (s.jump) this.hands.jump();
    const w = this.walkK, cy = this.cyc;
    if (id === 'dot') { c[CH.drop] += 0.012 + 0.012 * w; c[CH.armLZ] += 0.12; c[CH.armRZ] += 0.12; c[CH.foreL] += 0.25 + 0.3 * w; c[CH.foreR] += 0.25 + 0.3 * w; const sw = Math.sin(cy * 6.283); c[CH.armLX] += 0.4 * w * sw; c[CH.armRX] -= 0.4 * w * sw; c[CH.chestY] += 0.1 * w * sw; c[CH.bodyY] -= 0.05 * w * sw; c[CH.hipX] += -0.015 * w * Math.cos(cy * 6.283 - 0.6); c[CH.bodyX] += 0.05 * w; c[CH.drop] += 0.008 * w * Math.cos(cy * 12.566); }
    if (id === 'rakko') { const sw = Math.sin(cy * 6.283); c[CH.bodyZ] += 0.105 * w * sw; c[CH.chestZ] -= 0.12 * w * sw; c[CH.hipX] -= 0.015 * w * sw; c[CH.armLX] -= 0.5; c[CH.armRX] -= 0.5; c[CH.foreL] += 0.4; c[CH.foreR] += 0.4; }
    if (id === 'lantern') { c[CH.drop] += 0.02; }
    if (id === 'kame') { const h = w * Math.max(0, Math.sin(cy * 6.283)); c[CH.drop] -= 0.03 * h; c[CH.bodyX] -= 0.08 * h; c[CH.armLX] += 0.5 * w * Math.cos(cy * 6.283); c[CH.armRX] += 0.5 * w * Math.cos(cy * 6.283); c[CH.neckX] -= 0.15; }
    this.part.play(s, c, this.hands, this.props); lend(d, c, this.hands);
    if (id === 'dot') { const lean = (c[CH.bodyX] + c[CH.chestX]) * 0.85; c[CH.armLX] -= lean; c[CH.armRX] -= lean; }
    // 9 springs
    for (let i = 0; i < CORE.length; i++) { const n = CORE[i], h = /^(head|eye|neck)/.test(n) ? d.timing.half.head * (n[0] === 'e' ? 0.4 : 1) : /^chest/.test(n) ? d.timing.half.chest : /^(arm|fore)/.test(n) ? d.timing.half.arms : d.timing.half.body; if (this.first || s.jump) { this.sp[i].x = c[i]; this.sp[i].v = 0; } else spring(this.sp[i], c[i], h, dt); this.shown[i] = this.sp[i].x; }
    stickApply(id, this.shown, this.body.rig);
    // the feet
    const J = this.body.rig.joints, cyc = CYCLE[id], turnV = Math.abs(dh) > 0.02 ? 0.12 * Math.min(TURN[id], Math.abs(dh) * 5) : 0; this.cyc += (v * dt + turnV * dt) / cyc; const wide = this.shown[CH.wide], stag = this.shown[CH.stagger], hm = { x: 0, y: 0, z: 0 };
    const air = this.feet.filter((f) => f.up >= 0).length;
    for (const f of this.feet) {
      this.home(f, wide, stag, hm);
      if (this.first || s.jump) { f.x = hm.x; f.z = hm.z; f.y = this.ground(f.x, f.z); f.up = -1; }
      const duty = 0.56;
      if (moving) {
        const u = ((this.cyc + f.ph) % 1 + 1) % 1;
        if (u < duty) { if (f.up >= 0) { f.x = f.tx; f.z = f.tz; f.y = this.ground(f.x, f.z); f.up = -1; } }
        else { if (f.up < 0) { f.fx = f.x; f.fz = f.z; } f.up = (u - duty) / (1 - duty); const rem = cyc * (1 - u) + cyc * duty / 2, l = Math.min(0.22, rem); f.tx = hm.x + this.vx / v * l; f.tz = hm.z + this.vz / v * l; }
      } else {
        const e = Math.hypot(f.x - hm.x, f.z - hm.z);
        if (f.up < 0 && e > 0.035 && air === 0 && this.feet.every((o) => o === f || o.up < 0) && this.feet.every((o) => { const m = { x: 0, y: 0, z: 0 }; this.home(o, wide, stag, m); return Math.hypot(o.x - m.x, o.z - m.z) <= e + 1e-6; })) { f.fx = f.x; f.fz = f.z; f.up = 0; }
        if (f.up >= 0) { f.up += dt / 0.3; f.tx = hm.x; f.tz = hm.z; if (f.up >= 1) { f.x = f.tx; f.z = f.tz; f.y = this.ground(f.x, f.z); f.up = -1; } }
      }
      let px = f.x, pz = f.z, py = f.y, pit = 0; if (f.up >= 0) { const e = f.up * f.up * (3 - 2 * f.up); px = f.fx + (f.tx - f.fx) * e; pz = f.fz + (f.tz - f.fz) * e; f.x = px; f.z = pz; py = this.ground(px, pz) + LIFT[id] * Math.sin(Math.PI * f.up); pit = 0.35 * Math.sin(Math.PI * 2 * f.up) * (1 - f.up); f.x = px; f.z = pz; }
      if (this.hands.busy(0) && f.foot === 'JFootFL' && id === 'lantern') continue; if (this.hands.busy(1) && f.foot === 'JFootFR' && id === 'lantern') continue;
      const th = J[f.thigh].node as THREE.Object3D, sh = J[f.shin].node as THREE.Object3D, ft = J[f.foot].node as THREE.Object3D; a.set(px, py + f.ank, pz); th.parent!.updateWorldMatrix(true, false); th.parent!.worldToLocal(a); b.copy(f.pole); const over = twoBone(th, sh, f.rest, a, b); this.slip = Math.max(this.slip, over);
      // the sole flat on the ground, turned as the body stands
      sh.updateWorldMatrix(true, false); sh.getWorldQuaternion(q).invert(); ft.quaternion.setFromAxisAngle(b.set(0, 1, 0), this.head).premultiply(q); if (pit) ft.rotateX(pit);
    }
    this.root.updateMatrixWorld(true);
    this.props.settle(this.body.rig, this.root); this.hands.solve(this.body.rig, this.root, this.props); this.root.updateMatrixWorld(true); this.props.after(this.body.rig, this.root);
    this.first = false; void hk;
  }
}
