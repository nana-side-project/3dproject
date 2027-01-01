// One resident as it is drawn: the layers in their order (docs/proposals/look-acting/DESIGN.md 1.4), the springs between
// what is wanted and what is shown, and last of all the reach of legs and arms, so that soles and hands stay true whatever
// came before. It reads a Snap and writes the joints of its own body; nothing else.
//
//   1 stance  2 feet  3 task or rest  4 load  (help of hips and chest in a reach)  5 gaze  6 face  7 talk, reaction  8 tint
//   9 springs  character.apply  10 legs, arms, held things
import { swellAt, waterTopAt } from '../../ocean/air';
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Ev, type Ground, type HandGoal, type Host, type Limit, type Parts, type Snap, type Tint, type V3, type Work } from './types';
import type { Body, Limb } from './rig';
import { Fade, clamp, exact, frameOf, lerp, sm5, twoBone, wrap, sm } from './math';
import { Planter } from './feet';
import { Stance } from './stance';
import { keepOut } from './clear';
import { LEGS, leg as ownLeg, type NodeLike, type Q4 } from './lantern-body';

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
/** How fast a hand goes at the most (m/s; a goal that leaps is caught up with), and turns (rad/s). */
export const RAKKO_FLOATS = 0.205;   // (m of water under which it still walks)
const LEAP = 5, SPIN: Record<string, number> = { dot: 11, rakko: 11, lantern: 9, kame: 3 };
const UP = new THREE.Vector3(0, 1, 0), PULL_BACK = 0.06, HIP_LEAN = 0.75, CHEST_LEAN = 0.55;

/** An elbow between two poses: its bend and its turn about the forearm each on their own, so that it stays a hinge. */
function hinge(q: THREE.Quaternion, was: THREE.Quaternion, k: number) {
  const a0 = 2 * Math.atan2(was.x, was.w), r0 = 2 * Math.atan2(was.y, was.w), a = (a0 + wrap(2 * Math.atan2(q.x, q.w) - a0) * k) / 2, r = (r0 + wrap(2 * Math.atan2(q.y, q.w) - r0) * k) / 2;
  q.set(Math.sin(a) * Math.cos(r), Math.cos(a) * Math.sin(r), Math.sin(a) * Math.sin(r), Math.cos(a) * Math.cos(r));
}
export class Actor {
  readonly goal: Chan; readonly shown: Chan; readonly vel: Chan; readonly stance: Stance; readonly planter: Planter; readonly ground: Ground;
  work: Work | null = null; tint: Tint = { slow: 0, low: 0, lids: 0, stiff: 0, light: 0 };
  /** How far each hand stayed from where it was to be, after the reach (m): 0, 1. For the tests and for parts that must not claim a touch. */
  readonly miss = [0, 0];
  private half: Float32Array; private prev: Chan; private fade: Fade; private spell = NaN; private asked = 0; private ready = false; private braced = 0; private restLegs: { L: Limb; endQ: THREE.Quaternion; arm: number; fore: boolean }[]; private armOf: Limb[];
  private loaded = 0; private heave = 0; private swam = false; private rootY = 0; private assist: { a: number; b: number } | null = null;
  private handWas = [0, 1].map(() => ({ w: 0, on: '', d: V(), t: 9, last: V(), goal: V(), turn: Q(), seen: false })); private topRest: V3;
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
    if (body.root.getObjectByName('JTurnFL')) { this.turns = {}; for (const [k, j] of Object.entries(body.joints)) this.turns[k] = j.node as unknown as NodeLike; for (const l of LEGS) this.turns['JTurn' + l] = body.root.getObjectByName('JTurn' + l)!; }
    this.fromRest();
  }
  // Lantern's legs, which can turn about their thighs (lantern-body.ts leg): a knee at work goes out to the side, clear of the
  // face, and a sole lies as it is told to. How much of a hand each fore foot is, eased, and how its foot was turned last.
  private turns: Record<string, NodeLike> | null = null; private fore = [0, 1].map(() => ({ k: 0, m: 0, n: 0, dt: 9, q: Q(), was: Q() })); private static sole: Q4 = [0, 0, 0, 1];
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
    if (this.turns) for (let i = 0; i < 2; i++) { const o = this.fore[i], to = Math.min(1, this.handWas[i].w), a = jump ? 1 : 1 - Math.exp(-dt / 0.07); o.m += (to - o.m) * a; o.k += (o.m - o.k) * a; o.was.copy(o.q); o.dt = jump ? 9 : dt; o.n = 0; }
    // 1, 2: where it stands, and its feet
    if (jump) { stance.reset(s); if (this.work) { stance.step({ ...s, dt: 1e-3, jump: true }, this.work, this.host); } planter.reset(stance.x, stance.z, stance.head, this.host.ground); this.ready = true; }
    const swims = s.wet && s.depth > (ch.id === 'kame' ? 0.5 : ch.id === 'rakko' ? RAKKO_FLOATS : 0.5 * body.height); this.loaded += ((s.holding ? 1 : 0) - this.loaded) * (1 - Math.exp(-dt / 0.2));
    stance.step(s, this.work, this.host);
    // (Rakko's feet are taken off the bottom, not away from it: as long as they bear anything they go on walking there, and where it comes to stand again they are set down anew)
    const lets = swims && ch.id === 'rakko' && !jump && shown[CH.feet] > 0.01;
    if (swims && !lets) { planter.reset(stance.x, stance.z, stance.head, this.host.ground); planter.y.x = s.y; }
    else if (!swims && this.swam && ch.id === 'rakko') planter.reset(stance.x, stance.z, stance.head, this.host.ground);
    else planter.step(dt, stance.x, stance.z, stance.head, stance.vx, stance.vz, stance.turn, this.loaded, this.host.ground);
    this.swam = swims; this.rootY = lets ? s.y : planter.y.x;
    const g = this.ground; g.x = stance.x; g.z = stance.z; g.head = stance.head; g.y = this.rootY; g.pitch = planter.pitch.x; g.roll = planter.roll.x; g.atWork = stance.atWork; g.toWork = stance.toWork;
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
    const ride = this.swam ? (swellAt(stance.x, stance.z) - waterTopAt(stance.x, stance.z)) * (1 - clamp(s.under)) * (1 - clamp((s.depth ? waterTopAt(stance.x, stance.z) - this.rootY - 0.3 : 0) / 0.8)) : 0;   // (afloat it rides the swell: near by, the still water's height had it now under, now over the drawn surface)
    root.position.set(stance.x + Math.sin(stance.head) * this.heave, this.rootY + ride, stance.z + Math.cos(stance.head) * this.heave); root.quaternion.setFromAxisAngle(UP, stance.head);
    ch.apply(shown, body);
    const on = clamp(shown[CH.feet]), tilt = TILT[ch.id] * on; A.q.setFromEuler(Actor.e.set(-planter.pitch.x * tilt, 0, planter.roll.x * tilt, 'YXZ')); top.quaternion.premultiply(A.q);
    top.position.y -= planter.dip(this.loaded) / sc * on;
    root.updateMatrixWorld(true);
    // lower by what the feet that bear need to be reached, from where the hips really are now
    if (on > 0.01) {
      let most = 0, least = 9; for (const { L, fore } of this.restLegs) { const f = planter.feet.find((q) => q.limb === L)!; if (!L.bones || fore && shown[CH.fore] < 0.5) continue;
        const hip = L.up.getWorldPosition(A.a); this.footGoal(L, f, A.b, A.r); const r = exact(L.bones) * sc, h2 = (hip.x - A.b.x) ** 2 + (hip.z - A.b.z) ** 2, w = f.down ? 1 : Math.max(1 - sm5(0, 0.5, f.v), sm5(0.45, 0.95, f.v)); most = Math.max(most, Math.min(hip.y - A.b.y - Math.sqrt(Math.max(r * r * 0.12, r * r - h2)), 0.45 * L.hip.y) * w);
        if (L.nearest) { const m = L.nearest * 1.02; least = Math.min(least, h2 < m * m ? hip.y - A.b.y - Math.sqrt(m * m - h2) : 9); } }
      // (and higher where a knee would have to fold further than it can: no foot is pushed into the ground)
      if (least < 0) { top.position.y -= least * on / sc; top.updateMatrixWorld(true); } else if (most > 0) { top.position.y -= most * on / sc; top.updateMatrixWorld(true); }
    }
    // (a soft back bends into a turn and takes the shoulders with it: the paws go where they are, Rakko)
    // (in a storm out in the open two of them stand wider: the feet go there by steps, as they go anywhere)
    if (ch.id === 'dot' || ch.id === 'lantern') { const to = s.storm && !s.roofed && !s.wet ? 1 : 0; this.braced = jump ? to : lerp(this.braced, to, 1 - Math.exp(-s.dt / 0.8)); for (const f of planter.feet) { const h = f.limb.home; f.sx = Math.sign(h.x) * (ch.id === 'dot' ? 0.03 : 0.045) * this.braced; f.sz = ch.id === 'dot' ? 0 : Math.sign(h.z) * 0.045 * this.braced; } }
    if (ch.id === 'rakko') { const k = jump ? 1 : 1 - Math.exp(-s.dt / 0.05), up = clamp(shown[CH.fore]) * on; for (const { L, fore } of this.restLegs) if (fore) { const f = planter.feet.find((q) => q.limb === L)!; root.worldToLocal(L.up.getWorldPosition(A.a)).multiplyScalar(sc); f.sx += (clamp(A.a.x - L.hip.x, -0.16, 0.16) * up - f.sx) * k; f.sz += (clamp(A.a.z - L.hip.z, -0.1, 0.1) * up - f.sz) * k; } }
    this.limbs(s, jump);
  }
  private static e = new THREE.Euler(); private static at = V(); private static keep = V();
  /** Where the end joint of a leg has to be for its sole to lie at the foot's place, and how it is turned. */
  private footGoal(L: Limb, f: { p: V3; yaw: number; n: THREE.Vector3; tip: number; roll: number }, at: THREE.Vector3, turn: THREE.Quaternion) {
    const R = this.restLegs.find((r) => r.L === L)!, A = Actor;
    A.s.setFromUnitVectors(UP, f.n); turn.setFromAxisAngle(UP, f.yaw).premultiply(A.s); const B = this.planter.ball; A.y.set(0, 0, 0);
    // (heel up: about the ball of the foot, which stays where it is)
    if (f.roll > 0) { A.y.set(0, B * Math.sin(f.roll), B * (1 - Math.cos(f.roll))).applyQuaternion(turn); }
    if (f.tip) { A.t.setFromAxisAngle(A.d.set(1, 0, 0), f.tip); turn.multiply(A.t); } turn.multiply(R.endQ);
    if (L.end) at.copy(L.markP).multiplyScalar(-this.body.scale).applyQuaternion(turn); else at.set(0, 0, 0); at.add(A.y); at.x += f.p.x; at.y += f.p.y; at.z += f.p.z;
  }
  private limbs(s: Snap, jump: boolean) {
    const A = Actor, { shown, planter, body, parts } = this, goals = parts.hands.goals, armDone = [false, false];
    for (let i = 0; i < this.restLegs.length; i++) {
      const { L, arm, fore } = this.restLegs[i], f = planter.feet.find((q) => q.limb === L)!, w = clamp(shown[CH.feet]) * (fore ? clamp(shown[CH.fore]) : 1), g = arm >= 0 ? goals[arm] : null;
      if (w < 0.001 && !(g && g.w > 0)) { if (arm >= 0) { this.miss[arm] = 0; armDone[arm] = true; this.handWas[arm].w = 0; } continue; }
      if (w > 0.001) {
        this.footGoal(L, f, A.a, A.q); A.at.copy(A.a);
        // (Rakko's limbs fold the other way afloat: its joints go over from the one to the other, not its paw, or an elbow would snap round at the end)
        const over = w < 0.999 && this.ch.id === 'rakko'; if (over) { this.held[0].copy(L.up.quaternion); this.held[1].copy(L.lo!.quaternion); if (L.end) this.held[2].copy(L.end.quaternion); }
        if (w < 0.999 && !over) { const tip = L.end ?? L.mark; A.a.lerp(tip.getWorldPosition(A.b), 1 - w); A.q.slerp(tip.getWorldQuaternion(A.r), 1 - w); }
        this.toe = clamp(wrap(f.yaw - this.stance.head), -0.7, 0.7) * 0.8 * w; this.solve(L, A.a, L.end ? A.q : null, L.end, true);
        if (over) { L.up.quaternion.slerp(this.held[0], 1 - w); L.lo!.quaternion.slerp(this.held[1], 1 - w); if (L.end) L.end.quaternion.slerp(this.held[2], 1 - w); L.up.updateMatrixWorld(true); }
        // (an ankle at the end of its range: the sole keeps its place and gives up its tilt)
        if (planter.heel && w > 0.999) { L.end!.getWorldQuaternion(A.r); if (A.r.angleTo(A.q) > 0.01) for (let k = 0; k < 5; k++) { L.end!.getWorldQuaternion(A.r); A.h.copy(L.markP).multiplyScalar(-body.scale).applyQuaternion(A.r); A.a.copy(L.markP).multiplyScalar(body.scale).applyQuaternion(A.q).add(A.keep.copy(A.at)).add(A.h); this.solve(L, A.a, A.q, L.end, true); } }
        if (planter.heel) { const j = body.joints[L.spec.name === 'l' ? 'JToeL' : 'JToeR']; if (j && w > 0.5) (j.node as THREE.Object3D).quaternion.set(j.rest.q.x, j.rest.q.y, j.rest.q.z, j.rest.q.w).multiply(A.t.setFromAxisAngle(A.d.set(1, 0, 0), -Math.min(0.9, f.roll) * w)); }   // (the toes stay flat)
      }
      if (arm >= 0) { this.hand(arm, this.armOf[arm], goals[arm], s, jump); armDone[arm] = true; }
    }
    for (let i = 0; i < 2; i++) if (!armDone[i]) this.hand(i, this.armOf[i], goals[i], s, jump);
    if (this.ch.id === 'dot') for (let i = 0; i < 2; i++) this.clear(i, this.armOf[i]);
  }
  /** His arms stay out of his own head. What the one hand holds goes along with it. */
  private clear(i: number, L: Limb) {
    const A = Actor; L.mark.updateWorldMatrix(true, false); A.m.copy(L.mark.matrixWorld); L.mark.getWorldPosition(A.g); if (!keepOut(this.body, i)) return;
    const far = this.parts.hands.goals[i].w > 0.99 ? L.mark.getWorldPosition(A.h).distanceTo(A.g) : 0; if (!this.ch.pushed?.(i as 0 | 1, A.m.invert().premultiply(L.mark.matrixWorld), far)) this.miss[i] += far;
  }
  // (the chain below up brought to its place: the joints' own world turns are made up here, not read back)
  private toe = 0; private heldOff = false;
  /** A hand turned about the length of its arm: the forearm turns with it, as far as it goes, and the wrist has only the rest. */
  private rolls = [0, 0]; private reach = [0, 0]; private held = [Q(), Q(), Q()];
  private wring(L: Limb, end: THREE.Object3D) {
    const A = Actor, i = L.hip.x > 0 ? 0 : 1, q = end.quaternion, lim = this.body.joints[L.lo!.name].limit?.max.y ?? 1.6; let r = 2 * Math.atan2(q.y, q.w); if (Math.hypot(q.y, q.w) < 1e-3) r = this.rolls[i];
    r = this.rolls[i] + wrap(r - this.rolls[i]); if (Math.abs(r) > 2 * lim) r = wrap(r); this.rolls[i] = r;     // (the turn nearest to the one it had, within what both can do)
    const fore = clamp(r * 0.6, -lim, lim); A.t.setFromAxisAngle(UP, fore); L.lo!.quaternion.multiply(A.t); q.premultiply(A.t.invert());
  }
  /** Dot's elbow: down and out with the hand before him, carried along as the hand goes elsewhere (behind him when the arm hangs,
   *  ahead and out when it is over his head). It has no side to choose but where the arm would point straight behind him. */
  private elbow(L: Limb, t: THREE.Vector3, out: THREE.Vector3) {
    const A = Actor, sx = L.hip.x > 0 ? 1 : -1; A.y.subVectors(t, L.up.position); if (A.y.lengthSq() < 1e-8) { out.copy(L.pole); return; } A.y.normalize();
    out.set(0.6 * sx, -0.8, 0).applyQuaternion(A.v.setFromUnitVectors(A.z.set(0, 0, 1), A.y));
  }
  private solve(L: Limb, at: THREE.Vector3, turn: THREE.Quaternion | null, end: THREE.Object3D | null, leg = false) {
    const A = Actor, par = L.up.parent!, t = A.c;
    if (this.turns && turn) {
      const i = LEGS.indexOf(L.spec.name.toUpperCase() as 'FL'), o = i < 2 ? this.fore[i] : null, top = this.body.top; top.updateMatrixWorld(true); top.worldToLocal(t.copy(at)); top.getWorldQuaternion(A.s).invert(); A.t.copy(A.s).multiply(turn);
      // (its foot turns to what it takes hold of, and back, over a third of a second)
      if (o) { if (!(o.n++ && this.parts.hands.goals[i].w <= 0) && o.k > 0.002 && o.dt < 1) A.t.copy(A.s.copy(o.was).slerp(A.t, 1 - Math.exp(-o.dt / (0.08 * Math.min(1, o.k * 4) + 1e-4)))); o.q.copy(A.t); }
      const Z = A.sole; Z[0] = A.t.x; Z[1] = A.t.y; Z[2] = A.t.z; Z[3] = A.t.w; const short = ownLeg(this.turns, i, t.x, t.y, t.z, o ? o.k * 0.75 : 0, Z); top.updateMatrixWorld(true); return short;
    }
    if (L.yaw) { const yp = L.yaw.parent!; t.copy(at); yp.worldToLocal(t); const hx = L.home.x - L.hip.x, hz = L.home.z - L.hip.z, h = Math.hypot(hx, hz) || 1, ox = hx / h, oz = hz / h; let dx = t.x - L.yaw.position.x, dz = t.z - L.yaw.position.z; const out = dx * ox + dz * oz, in_ = 0.4 * h - out;
      // (a foot that passes under its own hip does not swing the leg about: the hip goes on pointing outward, the thigh leans)
      if (in_ > 0) { dx += ox * in_; dz += oz * in_; } const y = Math.atan2(dx, dz); L.yaw.quaternion.setFromAxisAngle(UP, y); L.yaw.updateMatrixWorld(true); }
    t.copy(at); par.worldToLocal(t); let short = 0;
    // (a hand asked for nearer to its own shoulder than the arm folds: held off ahead of it, and the miss is told)
    if (!leg && L.nearest) { const n = L.nearest / this.body.scale, o = A.y.subVectors(t, L.up.position), d = o.length(); if (d < n) { this.heldOff = true; const k = (n - d) / n; o.x += k * 0.4 * n * (L.hip.x > 0 ? 1 : -1); o.y -= k * 0.5 * n; o.z += k * 1.4 * n; const m = o.length(); if (m < n) o.multiplyScalar(n / Math.max(m, 1e-6)); t.copy(L.up.position).add(o); } }
    if (L.bones) {
      // (a knee points where its toes do, and a little up, in the body's own upright frame, however the hips are bent; an elbow goes with its chest)
      if (this.ch.id === 'dot' && !leg) this.elbow(L, t, A.d);
      else if (L.yaw || this.ch.id === 'kame') A.d.copy(L.pole);
      else {
        // (the side a knee points to is carried along as the leg swings from hanging straight down: it has none to flip to)
        A.d.copy(L.pole).normalize(); if (leg) { if (this.ch.id === 'dot') A.d.set(A.d.x, A.d.y + 0.35, A.d.z); A.d.applyAxisAngle(UP, this.toe); par.getWorldQuaternion(A.s); A.t.copy(this.body.root.quaternion).invert().multiply(A.s); } else A.t.identity();
        A.y.subVectors(t, L.up.position).normalize().applyQuaternion(A.t); A.d.applyQuaternion(A.v.setFromUnitVectors(A.z.set(0, -1, 0), A.y)).applyQuaternion(A.t.invert());
      }
      short = twoBone(L.up, L.lo!, L.bones, t, A.d);
    }
    else { t.sub(L.up.position).normalize(); const rest = A.d.copy(L.aim!.v).applyQuaternion(L.aim!.q).normalize(); L.up.quaternion.setFromUnitVectors(rest, t).multiply(L.aim!.q); }
    if (end && turn) {
      par.getWorldQuaternion(A.s).multiply(L.up.quaternion).multiply(L.lo!.quaternion).invert();
      if (L.yaw) { end.quaternion.copy(A.s).multiply(par.getWorldQuaternion(A.t)).multiply(L.restEnd); }   // (a round foot: turned with its leg, upright)
      else end.quaternion.copy(A.s).multiply(turn);
      if (!leg && this.ch.id === 'dot') this.wring(L, end); this.within(end);
    }
    L.up.updateMatrixWorld(true); return short;
  }
  private within(o: THREE.Object3D) {
    const l: Limit | null | undefined = this.body.joints[o.name]?.limit; if (!l) return;
    // (as one turn about one axis: three angles in a row leap by half a turn once a wrist has passed 90 degrees)
    if (this.ch.id === 'dot') { const q = o.quaternion, m = q.w < 0 ? -1 : 1, n = Math.hypot(q.x, q.y, q.z); if (n < 1e-6) return; const a = 2 * Math.atan2(n, q.w * m) * m / n, vx = q.x * a, vy = q.y * a, vz = q.z * a;
      const x = clamp(vx, l.min.x, l.max.x), y = clamp(vy, l.min.y, l.max.y), z = clamp(vz, l.min.z, l.max.z); if (x === vx && y === vy && z === vz) return; const t = Math.hypot(x, y, z); if (t < 1e-6) { q.identity(); return; } const k = Math.sin(t / 2) / t; q.set(x * k, y * k, z * k, Math.cos(t / 2)); return; }
    const e = Actor.e.setFromQuaternion(o.quaternion, 'YXZ'), x = clamp(e.x, l.min.x, l.max.x), y = clamp(e.y, l.min.y, l.max.y), z = clamp(e.z, l.min.z, l.max.z);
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
    if (jump) W.t = 9; else if (g.on !== W.on && w > 0 && W.w > 0 || Math.abs(w - W.w) > 0.35 || W.seen && w > 0 && W.goal.distanceTo(A.b) > LEAP * s.dt + 0.01) { W.d.copy(W.last).sub(A.b); W.t = 0; }
    W.w = w; W.on = g.on; W.goal.copy(A.b); const T = BLEND[this.ch.id] ?? 0.3;
    if (W.t < T) { W.t += s.dt; const k = 1 - clamp(W.t / T), e = k * k * k * (10 - 15 * k + 6 * k * k); A.b.addScaledVector(W.d, e); A.g.copy(A.b); root.localToWorld(A.g); }
    W.last.copy(A.b);
    // (nor does a hand turn over faster than an arm can turn it, whatever is asked)
    root.getWorldQuaternion(A.v); A.r.copy(A.v).invert().multiply(A.u); if (W.seen && !jump) { const a = W.turn.angleTo(A.r), most = (SPIN[this.ch.id] ?? 9) * s.dt; if (a > most) { A.r.copy(W.turn.slerp(A.r, most / a)); A.u.copy(A.v).multiply(A.r); } } W.turn.copy(A.r); W.seen = w > 0 || W.t < T;
    // (the arm's own joints go over from how they were held to how they reach, or its elbow would swing round in the frame it sets off)
    const over = this.ch.id === 'dot' ? jump ? (w > 0 ? 1 : 0) : clamp(this.reach[i] + clamp((w > 0 ? sm(0, 0.4, w) : 0) - this.reach[i], -s.dt / 0.2, s.dt / 0.2)) : 1; this.reach[i] = w > 0 || over > 0 ? over : 0;
    if (w <= 0 && W.t >= T && (over >= 1 || over <= 0)) { this.reach[i] = 0; return; }
    if (over < 1) { this.held[0].copy(L.up.quaternion); this.held[1].copy(L.lo!.quaternion); this.held[2].copy(L.end!.quaternion); }
    // the end joint's place from the mark's; twice, as its limits may have turned it
    const sc = this.body.scale, end = L.end;
    if (end) {
      A.r.copy(A.v.copy(L.markQ).invert()).premultiply(A.u);                // the turn of the hand joint
      A.a.copy(L.markP).multiplyScalar(-sc).applyQuaternion(A.r).add(A.g);
      if (L.yaw) { A.a.copy(A.g); A.a.y += L.markP.length() * sc; }
      this.heldOff = false; this.solve(L, A.a, A.r, end);
      L.mark.getWorldPosition(A.h); A.h.sub(A.g); if (!this.heldOff && A.h.lengthSq() > 1e-8) { A.a.sub(A.h); this.solve(L, A.a, A.r, end); }
    } else this.solve(L, A.g, null, null);
    if (over < 1) { L.up.quaternion.slerp(this.held[0], 1 - over); hinge(L.lo!.quaternion, this.held[1], over); L.end!.quaternion.slerp(this.held[2], 1 - over); L.up.updateMatrixWorld(true); }
    this.miss[i] = L.mark.getWorldPosition(A.h).distanceTo(A.g);
  }
  /** This hand (a fore foot, a paw, a flipper) is off about something, or on its way back. */
  busy(i: number) { return this.parts.hands.goals[i].w > 0 || this.handWas[i].t < (BLEND[this.ch.id] ?? 0.3); }
  /** Where its eyes are drawn (labels). */
  head(out: V3) { const p = this.body.node('at_look').getWorldPosition(Actor.a); out.x = p.x; out.y = p.y; out.z = p.z; return out; }
}
export { lerp };
