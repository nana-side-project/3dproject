// Planted feet and flippers (docs/proposals/look-acting/craft.md 5.1): a foot that is down keeps its place in the WORLD; a
// foot that is up goes from where it left to where its hip will want it. The clock of a walk is the ground covered, so the
// speed and the place stay the island's; only a step begun before a stop, or taken to set the feet right, runs on time.
import * as THREE from 'three';
import type { Gait, Walk } from './types';
import type { Body, Limb } from './rig';
import { exact, TAU, clamp, sm, sm5, spring, wrap, type Spring } from './math';

export class Foot {
  down = true; v = 0; timed = false; group = 0; armed = true; first = false;   // (armed: its turn to lift has not been used yet; first: the step it sets off with)
  readonly p = new THREE.Vector3(); readonly from = new THREE.Vector3(); readonly to = new THREE.Vector3();
  yaw = 0; yaw0 = 0; yaw1 = 0;                         // which way it points, when it left, when it lands
  readonly n = new THREE.Vector3(0, 1, 0); readonly n0 = new THREE.Vector3(0, 1, 0); readonly n1 = new THREE.Vector3(0, 1, 0);   // the ground's own tilt under it
  tip = 0;                                             // heel up (+) as it leaves, toe up (-) as it lands
  roll = 0; roll0 = 0;                                 // heel up while it still bears, about the ball of the foot; as it was when it left
  sx = 0; sz = 0;                                      // how far the back's own bend has carried its shoulder from where it is at rest (m, in the body's frame)
  load = 1; name: string;
  constructor(readonly limb: Limb) { this.name = limb.spec.name; }
}
type Ground = (x: number, z: number) => number;
const AIM = 0.05;   // (s)

export class Planter {
  readonly feet: Foot[]; readonly walk: Walk & { feet: Foot[] };
  phase = 0; k = 0; private kk: Spring = { x: 0, v: 0 };
  y: Spring = { x: 0, v: 0 }; pitch: Spring = { x: 0, v: 0 }; roll: Spring = { x: 0, v: 0 };   // height of the ground it stands on, its slope ahead (up: +) and to the left (up: +), eased
  private gPitch = 0; private gRoll = 0; private slopeT = 0; private groups: number; private vx = 0; private vz = 0; private vt = 0; private idle = 0; private wide: number;   // (wide: how far out its feet stand)
  /** Two feet with toes (Dot): how far the heel comes up behind (rad), the ball of the foot ahead of the middle of its sole and the
   *  ankle over it (m), what that adds to the reach behind, and the longest step its legs make without a crouch. */
  private four: Foot[] | null = null; private led: boolean;   // (led: Dot and Lantern; the animals' feet are as quick as they are)
  readonly heel: number = 0; readonly ball: number = 0; private gain = 0; private longest = 9;
  constructor(readonly body: Body, readonly gait: Gait) {
    this.led = body.id === 'dot' || body.id === 'lantern'; this.feet = body.legs.map((l) => new Foot(l)); this.groups = gait.order.length; this.wide = this.feet.reduce((m, f) => m + Math.hypot(f.limb.home.x, f.limb.home.z), 0) / this.feet.length;
    gait.order.forEach((g, i) => g.split('+').forEach((n) => { const f = this.feet.find((q) => q.name === n); if (f) f.group = i; else throw Error(`${body.id} has no foot ${n}`); }));
    this.walk = { phase: 0, k: 0, feet: this.feet };
    if (this.feet.length === 4 && body.id !== 'kame') this.four = ['fl', 'fr', 'hl', 'hr'].map((n) => this.feet.find((f) => f.name === n)!);
    const L = this.feet[0].limb, toe = body.joints.JToeL; if (this.feet.length === 2 && L.bones && L.end && toe) {
      const up = Math.abs(L.markP.y) * body.scale, back = toe.rest.p.z * body.scale; this.heel = 0.6; this.ball = back - L.markP.z * body.scale; this.gain = up * Math.sin(this.heel) + back * (1 - Math.cos(this.heel));
      const r = exact(L.bones) * body.scale * 0.98, h = L.hip.y - this.ankleOf(L) - 0.1 * L.hip.y; this.longest = 2 * (Math.sqrt(Math.max(0, r * r - h * h)) + 0.45 * this.gain - 0.008) / gait.duty;
    }
  }
  private stride(loaded: number) { const G = this.gait, k = Math.min(1, this.longest / G.cycle); return (G.cycle + (G.loaded - G.cycle) * loaded) * k; }
  private home(f: Foot, x: number, z: number, head: number, out: THREE.Vector3) {
    const h = f.limb.home, hip = f.limb.hip, q = 1 + ((this.gait.inset ?? 1) - 1) * this.kk.x, hx = hip.x + (h.x - hip.x) * q, c = Math.cos(head), s = Math.sin(head);
    const X = hx + f.sx, Z = h.z + f.sz; return out.set(x + X * c + Z * s, 0, z - X * s + Z * c);
  }
  /** Everything at its place at once. */
  reset(x: number, z: number, head: number, ground: Ground) {
    this.kk.x = this.kk.v = 0; this.k = 0; this.idle = 9; this.vx = this.vz = this.vt = 0; let y = 0;
    for (const f of this.feet) { this.home(f, x, z, head, f.p); f.p.y = ground(f.p.x, f.p.z); f.down = true; f.v = 0; f.yaw = f.yaw1 = head; f.tip = f.roll = f.roll0 = 0; f.load = 1; this.normal(f.p.x, f.p.z, ground, f.n); f.n1.copy(f.n); y += f.p.y; }
    this.y.x = y / this.feet.length; this.y.v = 0; this.slope(x, z, head, ground); this.pitch.x = this.gPitch; this.roll.x = this.gRoll; this.pitch.v = this.roll.v = 0;
  }
  private normal(x: number, z: number, g: Ground, out: THREE.Vector3) { const e = 0.05; return out.set(g(x - e, z) - g(x + e, z), 2 * e, g(x, z - e) - g(x, z + e)).normalize(); }
  private slope(x: number, z: number, head: number, g: Ground) {
    const e = 0.22, s = Math.sin(head) * e, c = Math.cos(head) * e;
    this.gPitch = clamp(Math.atan2(g(x + s, z + c) - g(x - s, z - c), 2 * e), -0.6, 0.6); this.gRoll = clamp(Math.atan2(g(x + c, z - s) - g(x - c, z + s), 2 * e), -0.6, 0.6);
  }
  private lift(f: Foot, timed: boolean) { f.down = false; f.v = 0; f.timed = timed; f.from.copy(f.p); f.to.copy(f.p); f.yaw0 = f.yaw; f.n0.copy(f.n); f.roll0 = f.roll; }
  private static T = new THREE.Vector3();
  /** One update: the root as it is drawn now (x, z, head), how fast it goes (vx, vz m/s, turn rad/s). */
  step(dt: number, x: number, z: number, head: number, vx: number, vz: number, turn: number, loaded: number, ground: Ground) {
    const G = this.gait, soft = 1 - Math.exp(-dt / 0.05); this.vx += (vx - this.vx) * soft; this.vz += (vz - this.vz) * soft; this.vt += (turn - this.vt) * soft;
    const speed = Math.hypot(vx, vz), eased = Math.hypot(this.vx, this.vz), pace = G.pace ?? 0.5, len = this.stride(loaded), duty = G.duty, up = 1 - duty;
    const going = speed > 0.1 * pace, was = this.k;
    spring(this.kk, going ? clamp(speed / (0.5 * pace)) : 0, 0.12, dt); this.k = clamp(this.kk.x);
    const swing = Math.abs(this.vt) * this.wide, T = clamp(0.8 * G.cycle * up / Math.max(pace, 1.2 * swing), 0.13, 0.9), F = this.feet;   // (swing: how fast its feet are carried round in a turn; the quicker, the shorter its steps take)
    // setting off: the clock is put where the group that stands furthest back lifts at once
    if (going && this.idle > 0.12) {
      let g = 0, far = -1e9; for (const f of F) { const h = this.home(f, x, z, head, Planter.T), b = (h.x - f.p.x) * vx + (h.z - f.p.z) * vz; if (f.down && b > far + 1e-4) { far = b; g = f.group; } }
      this.phase = Math.max(duty, duty / 2 + 1 / this.groups - 0.1) - g / this.groups + 1; for (const f of F) { f.armed = true; f.first = f.group === g; }   // (they stand under the hips, not half a step ahead: the first step is a short one)
    }
    this.idle = going ? 0 : this.idle + dt;
    const goes = Math.min(Math.hypot(speed, swing), 1.7 * pace), dp = going ? goes * dt / len : 0;   // (goes: how fast its steps use up the ground, in a turn too)
    this.phase = (this.phase + dp) % 1;
    const dir = eased > 1e-3 ? 1 / eased : 0, dx = this.vx * dir, dz = this.vz * dir;
    const busy = (g: number) => F.some((f) => f.group !== g && !f.down);
    // (of the groups that stand too far from where their hips want them, the furthest goes first, when none is up)
    let worst = -1, by = 1; if ((!going || this.groups > 1) && F.every((f) => f.down)) for (const f of F) {
      const h = this.home(f, x, z, head, Planter.T), off = Math.hypot(h.x - f.p.x, h.z - f.p.z), q = Math.max(off / (going ? len * duty * 0.5 + 0.35 * f.limb.span * 0.5 : Math.max(0.02, f.limb.span * 0.07)), going ? 0 : Math.abs(wrap(head - f.yaw)) / 0.3); if (q > by) { by = q; worst = f.group; }
    }
    let skip = 0; const lead = F.find((f) => f.first)?.group ?? -1;   // (the first step lands near, and the next follows it at once: the foot left behind is not dragged out)
    for (const f of F) {
      const u = (this.phase + f.group / this.groups) % 1;
      if (u < duty) f.armed = true;
      if (f.down) {
        if (going && u >= duty && dp > 0 && f.armed) {
          if (this.groups > 2 || !busy(f.group)) { this.lift(f, false); f.armed = false; }
        } else if (f.group === worst) {
          // not where its hip wants it: a step of its own, one group at a time (turning on the spot, after a stop, a hard bend)
          for (const q of F) if (q.group === f.group && q.down) this.lift(q, true); worst = -1;
        }
      }
      if (!f.down) {
        // (on the ground covered while it walks on; on time when it has stopped, or for a step of its own; never in less than .4 of a step's time, and slow while it goes slowly)
        const rate = Math.min(dt / ((0.75 - 0.35 * clamp(speed / (0.6 * pace))) * T), Math.max(f.timed || !going || speed < 0.35 * pace ? dt / T : 0, f.timed ? dp / up : u >= duty ? (1 - f.v) * dp / Math.max(dp, 1 - u) : dp > 0 ? 1 : 0)); const v0 = f.v; f.v = Math.min(1, f.v + rate);
        const left = (1 - f.v) * (f.timed || !going ? T : up * len / Math.max(goes, 0.05)), mid = going ? clamp(speed / pace) * duty * (f.first ? 0.32 : 0.5) * len - this.gain * 0.45 * this.k : 0, h1 = head + clamp(this.vt * (left + (f.timed || !going ? 0.5 * T : 0)), -0.9, 0.9), bend = going && !f.timed ? clamp(this.vt * mid / Math.max(speed, 0.05), -0.6, 0.6) : 0;
        const go = going ? eased * left : 0, h = this.home(f, x + dx * go, z + dz * go, h1 + bend * 0.5, Planter.T); h.x += dx * mid * Math.cos(bend * 0.5) + dz * mid * Math.sin(bend * 0.5); h.z += dz * mid * Math.cos(bend * 0.5) - dx * mid * Math.sin(bend * 0.5);
        if (f.v < 0.85) {
          // (the island stops a resident from one update to the next: the place it steps to is led there over a few, or the foot would fly back)
          if (this.led && v0 > 0 && f.v < 1) { const k = 1 - Math.exp(-dt / AIM); h.x = f.to.x + (h.x - f.to.x) * k; h.z = f.to.z + (h.z - f.to.z) * k; }
          // (wanted elsewhere now, for a stop or a bend: it goes on from where it is, the rest of its way bent to there)
          if (v0 > 0 && f.v < 1) { const e0 = sm(0, 1, v0), k = 1 / Math.max(0.05, 1 - e0); f.from.x = (f.p.x - h.x * e0) * k; f.from.z = (f.p.z - h.z * e0) * k; }
          f.to.x = h.x; f.to.z = h.z; f.yaw1 = h1 + bend * 0.5; f.to.y = ground(f.to.x, f.to.z);
        }
        const e = sm(0, 1, f.v), a = sm(0, 0.35, f.v) * (1 - sm(0.55, 1, f.v)); f.p.set(f.from.x + (f.to.x - f.from.x) * e, 0, f.from.z + (f.to.z - f.from.z) * e);
        const far = Math.min(0.6 * G.cycle, Math.hypot(f.to.x - f.from.x, f.to.z - f.from.z)), high = G.lift * clamp(0.35 + far / (0.6 * G.cycle), 0.35, 1), flat = f.from.y + (f.to.y - f.from.y) * e;
        f.p.y = Math.max(flat, f.v > 0.1 && f.v < 0.9 ? ground(f.p.x, f.p.z) : flat) + high * 1.15 * sm5(0, 0.5, f.v) * (1 - sm5(0.35, 1, f.v));
        f.yaw = f.yaw0 + wrap(f.yaw1 - f.yaw0) * e; if (f.v < 0.85) this.normal(f.to.x, f.to.z, ground, f.n1); f.n.copy(f.n0).lerp(f.n1, e).normalize();
        f.load = 0;
        // (the heel that came up behind goes on up a little and then under it; the toes a little up before it lands)
        if (this.heel) { f.tip = f.roll0 * (1 + 0.5 * sm(0, 0.2, f.v)) * (1 - sm(0.15, 0.6, f.v)) - 0.22 * clamp(far / (0.5 * len)) * sm(0.35, 0.65, f.v) * (1 - sm(0.75, 1, f.v)); f.roll = Math.max(0, f.tip); }
        else f.tip = (a * 0.45 * (1 - f.v * 1.6)) * clamp(far / (0.5 * G.cycle));
        if (f.v >= 1) { if (f.first && going && f.group === lead) skip = Math.max(0, duty - 0.5) * 0.8; f.first = false; f.down = true; f.p.copy(f.to); f.yaw = f.yaw1; f.tip = f.roll = 0; f.n.copy(f.n1); this.slopeT = 0; }
      } else {
        f.load = Math.min(1, f.load + dt / 0.08);
        // the heel comes up as the body leaves the foot behind, by how far behind it is
        if (this.heel) { const c = Math.cos(f.yaw), q = Math.sin(f.yaw), h = this.home(f, x, z, head, Planter.T), b = (h.x - f.p.x) * q + (h.z - f.p.z) * c, half = 0.5 * len * duty; f.roll = this.heel * sm(0.3 * half, 1.1 * half, b) * this.k; f.tip = f.roll; }
      }
      // (a stump of one bone, Kamemaru's hind flippers, reaches no further than it is long: it is drawn along)
      if (!f.limb.bones) { const L = f.limb, c = Math.cos(head), s = Math.sin(head), hx = x + L.hip.x * c + L.hip.z * s, hz = z - L.hip.x * s + L.hip.z * c, d = Math.hypot(f.p.x - hx, f.p.z - hz), m = L.span * 0.86; if (d > m) { f.p.x = hx + (f.p.x - hx) * m / d; f.p.z = hz + (f.p.z - hz) * m / d; if (f.down) f.p.y = ground(f.p.x, f.p.z); } }
    }
    if (this.groups === 2) this.phase = (this.phase + skip) % 1;
    // the ground it stands on: between its feet, eased; its slope looked at again at each footfall
    let y = 0; for (const f of F) y += f.down ? f.p.y : f.from.y + (f.to.y - f.from.y) * sm(0, 1, f.v); spring(this.y, y / F.length, 0.06, dt);
    if ((this.slopeT -= dt) <= 0) { this.slopeT = 0.25; this.slope(x, z, head, ground); }
    // (on four feet: the slope between them, as they stand and as they swing, so that a step up lifts the shoulders with the paws)
    if (this.four) { const [a, b, c, d] = this.four, h = (f: Foot) => f.down ? f.p.y : f.from.y + (f.to.y - f.from.y) * sm(0, 1, f.v); this.gPitch = clamp(Math.atan2((h(a) + h(b) - h(c) - h(d)) / 2, a.limb.home.z - c.limb.home.z), -0.6, 0.6); this.gRoll = clamp(Math.atan2((h(a) + h(c) - h(b) - h(d)) / 2, a.limb.home.x - b.limb.home.x), -0.6, 0.6); }
    spring(this.pitch, this.gPitch, this.four ? 0.07 : 0.15, dt); spring(this.roll, this.gRoll, this.four ? 0.07 : 0.15, dt);
    this.walk.phase = this.phase; this.walk.k = this.k; void was;
  }
  /** How far the hips give while it walks (so that the legs reach at both ends of a step) and how far they lean over the bearing foot. */
  dip(loaded: number) {
    const G = this.gait, L = this.feet[0].limb; if (!L.bones || !L.end) return 0;
    const half = this.stride(loaded) * G.duty * 0.5 + 0.008 - 0.45 * this.gain, r = exact(L.bones) * this.body.scale * 0.98, q = G.inset ?? 1, hx = L.yaw ? (L.home.x - L.hip.x) * q : 0, hz = L.yaw ? Math.abs(L.home.z - L.hip.z) : 0;
    return Math.max(0, L.hip.y - this.ankleOf(L) + half * Math.abs(Math.tan(this.pitch.x)) * 0.8 - Math.sqrt(Math.max(0.0025, r * r - (half + hz) ** 2 - hx * hx))) * this.k;
  }
  private ankles = new Map<Limb, number>();
  private ankleOf(L: Limb) { let v = this.ankles.get(L); if (v === undefined) { v = L.home.y + (L.end ? Math.abs(L.markP.y) * this.body.scale : 0); this.ankles.set(L, v); } return v; }
  /** Metres the body must come down (from standing) for every foot that bears to be reached, its hips at (x, z), head. */
  need(x: number, z: number, head: number, rootY: number) {
    let most = -1; const c = Math.cos(head), s = Math.sin(head);
    for (const f of this.feet) {
      const L = f.limb; if (!f.down || !L.bones) continue;
      const hx = x + L.hip.x * c + L.hip.z * s, hz = z - L.hip.x * s + L.hip.z * c, ex = L.markP.x * this.body.scale, ez = L.markP.z * this.body.scale, fc = Math.cos(f.yaw), fs = Math.sin(f.yaw);
      const px = L.end && !L.yaw ? f.p.x - ex * fc - ez * fs : f.p.x, pz = L.end && !L.yaw ? f.p.z + ex * fs - ez * fc : f.p.z;
      const r = exact(L.bones) * this.body.scale, h2 = (hx - px) ** 2 + (hz - pz) ** 2, up = Math.sqrt(Math.max(0.0004, r * r - h2));
      most = Math.max(most, rootY + L.hip.y - (f.p.y + this.ankleOf(L) + up));
    }
    return most;
  }
  /** -1 .. 1: over its right, over its left foot (two feet; four go straight). */
  over() { return this.groups === 2 && this.feet.length === 2 ? Math.cos(TAU * (this.phase - this.gait.duty / 2)) * this.k * (this.feet[0].group === 0 ? 1 : -1) : 0; }
}
