// One resident as it is drawn: the layers in their order (docs/proposals/look-acting/DESIGN.md 1.4), the springs between
// what is wanted and what is shown, and last of all the reach of legs and arms, so that soles and hands stay true whatever
// came before. It reads a Snap and writes the joints of its own body; nothing else.
//
//   1 stance  2 feet  3 task or rest  4 load  (help of hips and chest in a reach)  5 gaze  6 face  7 talk, reaction  8 tint
//   9 springs  character.apply  10 legs, arms, held things
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Ev, type Ground, type HandGoal, type Host, type Limit, type Parts, type Snap, type Tint, type V3, type Work } from './types';
import type { Body, Limb } from './rig';
import { Fade, clamp, exact, frameOf, lerp, sm5, twoBone } from './math';
import { Planter } from './feet';
import { Stance } from './stance';

/** The seconds in which one act gives way to another. */
const BLEND: Record<string, number> = { dot: 0.25, rakko: 0.25, lantern: 0.45, kame: 0.9 };
/** How much of the ground's slope the body takes (the soles take all of it). */
const TILT: Record<string, number> = { dot: 0.4, lantern: 0.4, rakko: 0.8, kame: 1 };
/** Where a channel's quickness comes from, by its name. */
export function halfOf(ch: Character, name: string): number {
  const own = ch.half?.(name); if (own !== undefined) return own;
  const h = ch.timing.half;
  if (/^(head|neck|eye|lid|light|ring)/.test(name)) return h.head; if (/^chest/.test(name)) return h.chest;
  if (/^(arm|fore|hand|finger|grip|paw|petal|wrist|flip)/.test(name)) return h.arms; return h.body;
}
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0), PULL_BACK = 0.06, HIP_LEAN = 0.75, CHEST_LEAN = 0.55;

export class Actor {
  readonly goal: Chan; readonly shown: Chan; readonly vel: Chan; readonly stance: Stance; readonly planter: Planter; readonly ground: Ground;
  work: Work | null = null; tint: Tint = { slow: 0, low: 0, lids: 0, stiff: 0, light: 0 };
  /** How far each hand stayed from where it was to be, after the reach (m): 0, 1. For the tests and for parts that must not claim a touch. */
  readonly miss = [0, 0];
  private half: Float32Array; private prev: Chan; private fade: Fade; private spell = NaN; private asked = 0; private ready = false; private restLegs: { L: Limb; endQ: THREE.Quaternion; arm: number; fore: boolean }[]; private armOf: Limb[];
  private loaded = 0; private heave = 0; private assist: { a: number; b: number } | null = null;
  private handWas = [{ w: 0, on: '', d: V(), t: 9, last: V() }, { w: 0, on: '', d: V(), t: 9, last: V() }]; private topRest: V3;
  constructor(readonly ch: Character, readonly body: Body, readonly host: Host, readonly parts: Parts) {
    const n = ch.channels.length; BASE.forEach((b, i) => { if (ch.channels[i] !== b) throw Error(`${ch.id}: its channels must begin with BASE (${b} at ${i})`); });
    this.goal = new Float32Array(n); this.shown = new Float32Array(n); this.vel = new Float32Array(n); this.prev = new Float32Array(n); this.fade = new Fade(n); this.half = Float32Array.from(ch.channels, (c) => halfOf(ch, c));
    this.half[CH.feet] = this.half[CH.fore] = 0.07;
    this.stance = new Stance(ch.gait.turnRate, (ch.gait.pace ?? 0.5)); this.planter = new Planter(body, ch.gait);
    this.ground = { x: 0, y: 0, z: 0, head: 0, pitch: 0, roll: 0, walk: this.planter.walk, atWork: 0, toWork: 0 };
    this.armOf = body.arms; const inv = body.root.getWorldQuaternion(Q()).invert();
    this.restLegs = body.legs.map((L) => ({ L, endQ: L.end ? L.end.getWorldQuaternion(Q()).premultiply(inv) : Q(), arm: body.arms.findIndex((a) => a.up === L.up), fore: body.legs.length === 4 && L.spec.name[0] === 'f' }));
    const t = body.joints[body.top.name].rest.p; this.topRest = t;
    // (hips and chest go along in a reach where the arms hang from an upright back: Dot)
    if (ch.reach.low > 0 && body.legs.length === 2) { const j = body.joints.JChest.rest.p; this.assist = { a: j.y, b: body.arms[0].hip.y - t.y - j.y }; }
    this.fromRest();
  }
  private fromRest() { this.goal.fill(0); this.goal[CH.feet] = this.goal[CH.fore] = 1; }
  event(e: Ev) { this.parts.event(e); }
  /** One update. Returns nothing: the joints of `body` are set. */
  update(s: Snap) {
    const { ch, goal, shown, vel, parts, body, planter, stance } = this, h = parts.hands, dt = Math.max(1e-4, s.dt), n = goal.length;
    const jump = s.jump || !this.ready;
    this.tint = parts.begin(s);
    // what it works on: asked at each new spell, and now and then after (the next piece may be another)
    const fresh = s.spell !== this.spell; this.asked += dt;
    if (fresh || jump || this.asked > 0.5) { this.asked = 0; this.work = ch.work(s, this.host); }
    // 1, 2: where it stands, and its feet
    if (jump) { stance.reset(s); if (this.work) { stance.step({ ...s, dt: 1e-3, jump: false }, this.work, this.host); } planter.reset(stance.x, stance.z, stance.head, this.host.ground); this.ready = true; }
    const swims = s.wet && s.depth > 0.5 * body.height; this.loaded += ((s.holding ? 1 : 0) - this.loaded) * (1 - Math.exp(-dt / 0.2));
    stance.step(s, this.work, this.host);
    if (swims) { planter.reset(stance.x, stance.z, stance.head, this.host.ground); planter.y.x = s.y; }
    else planter.step(dt, stance.x, stance.z, stance.head, stance.vx, stance.vz, stance.turn, this.loaded, this.host.ground);
    const g = this.ground; g.x = stance.x; g.z = stance.z; g.head = stance.head; g.y = planter.y.x; g.pitch = planter.pitch.x; g.roll = planter.roll.x; g.atWork = stance.atWork; g.toWork = stance.toWork;
    // 3 .. 7: what is wanted
    this.fromRest(); h.clear(); if (swims) goal[CH.feet] = goal[CH.fore] = 0;
    goal[CH.bodyX] += planter.over() * ch.gait.sway; ch.ground?.(g, s, goal);
    const resting = !s.kind || s.kind === 'wander' || s.kind === 'look' || s.act === 'idle';
    if (resting) parts.rest(s, goal, this.tint); ch.task(s, goal, h, parts.props);
    if (s.holding) ch.load(s, goal, h);
    if (this.assist) this.help(h);
    parts.gaze(s, goal, this.tint); ch.face(s, goal, this.tint); parts.talk(s, goal, this.tint);
    goal[CH.lids] = Math.max(goal[CH.lids], this.tint.lids); goal[CH.light] *= 1 - this.tint.light;
    // 9: from what was wanted before to what is wanted now without a step, then each through its spring
    if (jump) { this.fade.clear(); shown.set(goal); vel.fill(0); }
    else if (fresh) this.fade.take(this.prev, null, goal, BLEND[ch.id] ?? 0.3);
    if (!jump) {
      this.fade.step(dt); const slow = 1 + 0.6 * this.tint.slow;
      for (let i = 0; i < n; i++) {
        const want = goal[i] + this.fade.d[i], y = 1.3862944 / (this.half[i] * slow), j0 = shown[i] - want, j1 = vel[i] + j0 * y, e = Math.exp(-y * dt);
        shown[i] = e * (j0 + j1 * dt) + want; vel[i] = e * (vel[i] - j1 * y * dt); this.prev[i] = want;
      }
    } else this.prev.set(goal);
    this.spell = s.spell;
    this.pose(s, jump);
    parts.props.update(s, h); if (jump) parts.props.snap(s.id);
  }
  /** Dot's hips and chest go along when his hands have far to go: the least of it that brings both within reach. */
  private help(h: Parts['hands']) {
    const A = this.assist!, st = this.stance, c = Math.cos(st.head), s = Math.sin(st.head), base = this.topRest.y + this.ground.y, L = this.body.arms[0], full = L.span * 0.93, low = this.ch.reach.low; let u = 0;
    for (let i = 0; i < 2; i++) {
      const g = h.goals[i]; if (g.w < 0.01 || g.on) continue;
      const m = this.body.arms[i].markP.length() * this.body.scale * 0.8, dx = g.p.x - st.x, dz = g.p.z - st.z, z = dx * s + dz * c, y = g.p.y + (g.p.y < base ? m * 0.6 : -m * 0.4), x = (dx * c - dz * s) - this.body.arms[i].hip.x;
      const short = (v: number) => { const a = HIP_LEAN * v, b = a + CHEST_LEAN * v, yy = base - low * v + A.a * Math.cos(a) + A.b * Math.cos(b), zz = A.a * Math.sin(a) + A.b * Math.sin(b) - PULL_BACK * v; return Math.hypot(yy - y, zz - (z - m * 0.5), x) - full; };
      let need = 0; if (short(0) > 0) { let a = 0, b = 1; if (short(1) > 0) need = 1; else { for (let k = 0; k < 12; k++) { const q = (a + b) / 2; if (short(q) > 0) a = q; else b = q; } need = b; } }
      u = Math.max(u, need * g.w);
    }
    const C = this.goal; C[CH.bodyY] -= low * u; C[CH.bodyZ] -= PULL_BACK * u; C[CH.bodyPitch] += HIP_LEAN * u; C[CH.chestPitch] += CHEST_LEAN * u;
  }
  private static a = V(); private static b = V(); private static c = V(); private static d = V(); private static q = Q(); private static r = Q(); private static s = Q(); private static t = Q(); private static m = new THREE.Matrix4();
  private pose(s: Snap, jump: boolean) {
    const { body, shown, planter, stance, ch } = this, root = body.root, A = Actor, top = body.top, sc = body.scale;
    // the body runs ahead and behind within a step (Kamemaru's heave), nothing on the whole
    const hv = ch.gait.heave ?? 0; this.heave = hv ? Math.sin((planter.phase - 0.05) * Math.PI * 2) * hv * planter.k : 0;
    root.position.set(stance.x + Math.sin(stance.head) * this.heave, planter.y.x, stance.z + Math.cos(stance.head) * this.heave); root.quaternion.setFromAxisAngle(UP, stance.head);
    ch.apply(shown, body);
    const on = clamp(shown[CH.feet]), tilt = TILT[ch.id] * on; A.q.setFromEuler(Actor.e.set(-planter.pitch.x * tilt, 0, planter.roll.x * tilt, 'YXZ')); top.quaternion.premultiply(A.q);
    top.position.y -= planter.dip(this.loaded) / sc * on;
    root.updateMatrixWorld(true);
    // lower by what the feet that bear need to be reached, from where the hips really are now
    if (on > 0.01) {
      let most = 0; for (const { L, fore } of this.restLegs) { const f = planter.feet.find((q) => q.limb === L)!; if (!L.bones || fore && shown[CH.fore] < 0.5) continue;
        const hip = L.up.getWorldPosition(A.a); this.footGoal(L, f, A.b, A.r); const r = exact(L.bones) * sc, h2 = (hip.x - A.b.x) ** 2 + (hip.z - A.b.z) ** 2, w = f.down ? 1 : Math.max(1 - sm5(0, 0.5, f.v), sm5(0.45, 0.95, f.v)); most = Math.max(most, Math.min(hip.y - A.b.y - Math.sqrt(Math.max(r * r * 0.12, r * r - h2)), 0.45 * L.hip.y) * w); }
      if (most > 0) { top.position.y -= most * on / sc; top.updateMatrixWorld(true); }
    }
    this.limbs(s, jump);
  }
  private static e = new THREE.Euler();
  /** Where the end joint of a leg has to be for its sole to lie at the foot's place, and how it is turned. */
  private footGoal(L: Limb, f: { p: V3; yaw: number; n: THREE.Vector3; tip: number }, at: THREE.Vector3, turn: THREE.Quaternion) {
    const R = this.restLegs.find((r) => r.L === L)!, A = Actor;
    A.s.setFromUnitVectors(UP, f.n); turn.setFromAxisAngle(UP, f.yaw).premultiply(A.s); if (f.tip) { A.t.setFromAxisAngle(A.d.set(1, 0, 0), f.tip); turn.multiply(A.t); } turn.multiply(R.endQ);
    if (L.end) at.copy(L.markP).multiplyScalar(-this.body.scale).applyQuaternion(turn); else at.set(0, 0, 0); at.x += f.p.x; at.y += f.p.y; at.z += f.p.z;
  }
  private limbs(s: Snap, jump: boolean) {
    const A = Actor, { shown, planter, body, parts } = this, goals = parts.hands.goals, armDone = [false, false];
    for (let i = 0; i < this.restLegs.length; i++) {
      const { L, arm, fore } = this.restLegs[i], f = planter.feet.find((q) => q.limb === L)!, w = clamp(shown[CH.feet]) * (fore ? clamp(shown[CH.fore]) : 1), g = arm >= 0 ? goals[arm] : null;
      if (w < 0.001 && !(g && g.w > 0)) { if (arm >= 0) { this.miss[arm] = 0; armDone[arm] = true; this.handWas[arm].w = 0; } continue; }
      if (w > 0.001) {
        this.footGoal(L, f, A.a, A.q);
        if (w < 0.999) { const tip = L.end ?? L.mark; A.a.lerp(tip.getWorldPosition(A.b), 1 - w); A.q.slerp(tip.getWorldQuaternion(A.r), 1 - w); }
        this.solve(L, A.a, L.end ? A.q : null, L.end, true);
      }
      if (arm >= 0) { this.hand(arm, this.armOf[arm], goals[arm], s, jump); armDone[arm] = true; }
    }
    for (let i = 0; i < 2; i++) if (!armDone[i]) this.hand(i, this.armOf[i], goals[i], s, jump);
  }
  // (the chain below up brought to its place: the joints' own world turns are made up here, not read back)
  private solve(L: Limb, at: THREE.Vector3, turn: THREE.Quaternion | null, end: THREE.Object3D | null, leg = false) {
    const A = Actor, par = L.up.parent!, t = A.c;
    if (L.yaw) { const yp = L.yaw.parent!; t.copy(at); yp.worldToLocal(t); const hx = L.home.x - L.hip.x, hz = L.home.z - L.hip.z, h = Math.hypot(hx, hz) || 1, ox = hx / h, oz = hz / h; let dx = t.x - L.yaw.position.x, dz = t.z - L.yaw.position.z; const out = dx * ox + dz * oz, in_ = 0.4 * h - out;
      // (a foot that passes under its own hip does not swing the leg about: the hip goes on pointing outward, the thigh leans)
      if (in_ > 0) { dx += ox * in_; dz += oz * in_; } const y = Math.atan2(dx, dz); L.yaw.quaternion.setFromAxisAngle(UP, y); L.yaw.updateMatrixWorld(true); }
    t.copy(at); par.worldToLocal(t); let short = 0;
    if (L.bones) {
      // (a knee points ahead and a little up in the body's own upright frame, however the hips are bent; an elbow goes with its chest)
      if (leg && !L.yaw) A.d.set(L.pole.x, L.pole.y + 0.35, L.pole.z).applyQuaternion(this.body.root.quaternion).applyQuaternion(par.getWorldQuaternion(A.s).invert()); else A.d.copy(L.pole);
      short = twoBone(L.up, L.lo!, L.bones, t, A.d);
    }
    else { t.sub(L.up.position).normalize(); const rest = A.d.copy(L.aim!.v).applyQuaternion(L.aim!.q).normalize(); L.up.quaternion.setFromUnitVectors(rest, t).multiply(L.aim!.q); }
    if (end && turn) {
      par.getWorldQuaternion(A.s).multiply(L.up.quaternion).multiply(L.lo!.quaternion).invert();
      if (L.yaw) { end.quaternion.copy(A.s).multiply(par.getWorldQuaternion(A.t)).multiply(L.restEnd); }   // (a round foot: turned with its leg, upright)
      else end.quaternion.copy(A.s).multiply(turn);
      this.within(end); 
    }
    L.up.updateMatrixWorld(true); return short;
  }
  private within(o: THREE.Object3D) {
    const l: Limit | null | undefined = this.body.joints[o.name]?.limit; if (!l) return; const e = Actor.e.setFromQuaternion(o.quaternion, 'YXZ'), x = clamp(e.x, l.min.x, l.max.x), y = clamp(e.y, l.min.y, l.max.y), z = clamp(e.z, l.min.z, l.max.z);
    if (x !== e.x || y !== e.y || z !== e.z) o.quaternion.setFromEuler(e.set(x, y, z, 'YXZ'));
  }
  private static g = V(); private static h = V(); private static y = V(); private static z = V(); private static u = Q(); private static v = Q();
  private hand(i: number, L: Limb, g: HandGoal, s: Snap, jump: boolean) {
    const A = Actor, W = this.handWas[i], w = clamp(g.w); this.miss[i] = 0;
    L.mark.getWorldPosition(A.g); L.mark.getWorldQuaternion(A.u);            // where the channels (or the planted foot) have it
    if (w > 0) {
      A.h.set(g.p.x, g.p.y, g.p.z); A.y.set(g.along.x, g.along.y, g.along.z); A.z.set(g.out.x, g.out.y, g.out.z);
      if (g.on) { const o = this.body.node(g.on); if (o) { o.localToWorld(A.h); o.getWorldQuaternion(A.v); A.y.applyQuaternion(A.v); A.z.applyQuaternion(A.v); } }
      frameOf(A.v, A.y, A.z); A.g.lerp(A.h, w); A.u.slerp(A.v, clamp(w * g.turn));
    }
    // given another thing to go to, or let go all at once: from where it was (in the body's own frame), the difference dying out
    const root = this.body.root; A.b.copy(A.g); root.worldToLocal(A.b);
    if (jump) W.t = 9; else if (g.on !== W.on && w > 0 && W.w > 0 || Math.abs(w - W.w) > 0.35) { W.d.copy(W.last).sub(A.b); W.t = 0; }
    W.w = w; W.on = g.on; const T = BLEND[this.ch.id] ?? 0.3;
    if (W.t < T) { W.t += s.dt; const k = 1 - clamp(W.t / T), e = k * k * k * (10 - 15 * k + 6 * k * k); A.b.addScaledVector(W.d, e); A.g.copy(A.b); root.localToWorld(A.g); }
    W.last.copy(A.b);
    if (w <= 0 && W.t >= T) return;
    // the end joint's place from the mark's; twice, as its limits may have turned it
    const sc = this.body.scale, end = L.end;
    if (end) {
      A.r.copy(A.v.copy(L.markQ).invert()).premultiply(A.u);                // the turn of the hand joint
      A.a.copy(L.markP).multiplyScalar(-sc).applyQuaternion(A.r).add(A.g);
      if (L.yaw) { A.a.copy(A.g); A.a.y += L.markP.length() * sc; }
      this.solve(L, A.a, A.r, end);
      L.mark.getWorldPosition(A.h); A.h.sub(A.g); if (A.h.lengthSq() > 1e-8) { A.a.sub(A.h); this.solve(L, A.a, A.r, end); }
    } else this.solve(L, A.g, null, null);
    this.miss[i] = L.mark.getWorldPosition(A.h).distanceTo(A.g);
  }
  /** This hand (a fore foot, a paw, a flipper) is off about something, or on its way back. */
  busy(i: number) { return this.parts.hands.goals[i].w > 0 || this.handWas[i].t < (BLEND[this.ch.id] ?? 0.3); }
  /** Where its eyes are drawn (labels). */
  head(out: V3) { const p = this.body.node('at_look').getWorldPosition(Actor.a); out.x = p.x; out.y = p.y; out.z = p.z; return out; }
}
export { lerp };
