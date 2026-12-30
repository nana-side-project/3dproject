// Rakko as it acts (docs/proposals/look-acting/DESIGN.md 2.3 and 4.4). Everything goes through its paws and up to its nose;
// the head decides, the seat arrives late. Sources of every sign: the snapshot, nothing else.
//
// Its body is drawn 1.2 times the size of its file (rig.ts). Places on the body (`on` a marker or joint) are in the file's
// units, places in the world and the body channels in metres.
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Ev, type Gesture, type Ground, type HandGoal, type Hands, type Host, type Rig, type Snap, type Tint, type V3, type Work } from './types';
import { BOTH, leavingOf, type JobProps } from './props';
import { people } from './state';
import { TIMING, GAIT, applyBase } from './plain';
import { nodeOf } from './rig';
import { TAU, clamp, euler, frameOf, hk, lerp, noise, sm, sm5, spring, wrap, type Spring } from './math';

/* ---------- its channels ---------- */
const OWN = [
  'up',                                                   // 0 on all fours .. 1 sitting up on its haunches (many joints at once: apply)
  'low',                                                  // forehand down and ahead, both paws free to reach the ground (0..1)
  'curl',                                                 // drawn into a ball
  'waistPitch', 'waistYaw', 'waistRoll', 'tailPitch', 'tailYaw', 'tail2Pitch', 'jaw', 'whisk', 'lidLow', 'breath', 'scarf',
  'thighL', 'spreadL', 'kneeL', 'footL', 'toesL', 'thighR', 'spreadR', 'kneeR', 'footR', 'toesR',   // the hind legs where they are not planted: afloat
  'pawL', 'elbowL', 'pawR', 'elbowR',                     // the arms where nothing asks for them: forward (+: back), elbow
] as const;
const I = Object.fromEntries(OWN.map((n, i) => [n, BASE.length + i])) as Record<typeof OWN[number], number>;
const B = CH, N = BASE.length + OWN.length;

/* ---------- what it holds: read by whoever draws things (props) ---------- */
export interface Held { kind: string; on: string; p: V3; q: { x: number; y: number; z: number; w: number }; size: number; open: number }   // on '' : in the world; size: 1 whole .. 0 eaten; open: a clam's halves (0..1)
const held: Held = { kind: '', on: '', p: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, size: 1, open: 0 };
/** Its own stone: under the left arm, on its chest while a clam is cracked. `out` 0..1 from the pouch to the chest. */
const stone = { shown: true, out: 0 };
export const rakkoHolds: { readonly held: Held; readonly stone: { shown: boolean; out: number } } = { get held() { return halves ? NOTHING : held; }, stone };
const NOTHING: Held = { ...held, kind: '' };
/** Half its width between the paws, how thick, how heavy (file's units; 0..1). */
const SIZE: Record<string, readonly [number, number, number]> = { shell: [0.050, 0.021, 0], wood: [0.095, 0.050, 0.8], stone: [0.100, 0.067, 0.8], seastone: [0.100, 0.067, 0.8], coconut: [0.092, 0.090, 0.2], drift: [0.070, 0.042, 0.15], piece: [0.095, 0.036, 0.7], urchin: [0.036, 0.024, 0], crab: [0.040, 0.016, 0], clam: [0.034, 0.018, 0] };
const sizeOf = (k: string) => SIZE[k] ?? SIZE.drift;
const HEAVY = (k: string) => sizeOf(k)[2] > 0.18;

/* ---------- its own small memory: angles that go round, the ground it stands on, last joints ---------- */
let rig: Rig | null = null, dt = 0.016, jump = true, head = 0, gx = 0, gy = 0, gz = 0, afloat = 0;
const roll: Spring = { x: 0, v: 0 }, spin: Spring = { x: 0, v: 0 }; let rollTo = 0, spinTo = 0, rollHalf = 0.17, spinHalf = 0.4;
const FLOATS = 0.205;
const wet = (s: Snap) => s.wet && s.depth > FLOATS;   // (as actor.ts has it: half its height. Between the two it walked with no ground under it, its head under water)
const seatOff: Spring = { x: 0, v: 0 }; let lastY = NaN;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _q0 = new THREE.Quaternion(), _e = new THREE.Euler();
const nodeAt = (n: string): THREE.Object3D | undefined => rig ? nodeOf(rig.marks[n] ?? rig.joints[n]) : undefined;
/** Where a place on the body was in the world at the last update. */
function worldOf(on: string, x: number, y: number, z: number, out: THREE.Vector3) { const n = nodeAt(on); out.set(x, y, z); if (n) n.localToWorld(out); else out.set(gx, gy + 0.4, gz); return out; }
const plateau = (x: number, a: number, b: number, c: number, d: number) => sm(a, b, x) * (1 - sm(c, d, x));

/* ---------- paws ---------- */
const PALM = { chest: [0, 0.35, 0.94, 0, -0.94, 0.35] as const, fur: [0, 0.8, 0.45, 0, 0.35, -0.94] as const, face: [0, 0.35, -0.94, 0, -0.94, -0.35] as const };
/** A paw to a place on the body. ax..: the way its toes point, ox..: out of the palm (in that place's own frame). */
function paw(h: Hands, i: 0 | 1, on: string, x: number, y: number, z: number, w = 1, claims = false, turn = 1, dir: readonly number[] = PALM.fur) {
  grips[i] = false; const o = h.goals[i] as HandGoal; o.w = w; o.turn = turn; o.on = on; o.p.x = x; o.p.y = y; o.p.z = z; o.along.x = dir[0] * (i ? -1 : 1); o.along.y = dir[1]; o.along.z = dir[2]; o.out.x = dir[3] * (i ? -1 : 1); o.out.y = dir[4]; o.out.z = dir[5]; o.claims = claims && w > 0.99;
}
/** Both paws laid on their own sides of what it holds. `gap`: still this far off it (m). Its middle and turn are in `held`. */
function clasp(h: Hands, w = 1, gap = 0, l = 1, r = 1) {
  const [hw, th, heavy] = sizeOf(held.kind), k = held.size < 1 ? lerp(0.45, 1, held.size) : 1, world = !held.on, wide = (heavy > 0.5 ? hw * (th > 0.06 ? 0.62 : 0.72) : hw * k + 0.004) * (world ? 1.2 : 1) + gap;
  for (let i = 0 as 0 | 1; i < 2; i = (i + 1) as 0 | 1) {
    const s = i ? -1 : 1, q = i ? r : l; if (q <= 0) { if (i) break; continue; } grips[i] = true; const o = h.goals[i] as HandGoal; o.w = w * q; o.turn = 1; o.on = held.on; o.claims = w * q > 0.99 && gap < 0.003;
    if (world) {
      const c = Math.cos(head), n = Math.sin(head), dn = heavy > 0.5 ? Math.min(th * 0.9, Math.max(0, held.p.y - gy - 0.022)) : 0; o.p.x = held.p.x + c * wide * s; o.p.y = held.p.y - dn; o.p.z = held.p.z - n * wide * s;
      // toes ahead and down over it, palm toward it
      o.along.x = n * 0.93; o.along.y = -0.36; o.along.z = c * 0.93; o.out.x = -c * s * 0.8; o.out.y = -0.6; o.out.z = n * s * 0.8;
    } else {
      // on the chest: a heavy one from below (away from the head), a small one from both sides
      o.p.x = held.p.x + wide * s; o.p.y = held.p.y - (heavy > 0.5 ? th * 0.82 : 0); o.p.z = held.p.z - (heavy > 0.5 ? th * 0.45 : Math.max(0, th - 0.03) * 0.6);
      o.along.x = heavy > 0.5 ? -0.25 * s : 0.1 * s; o.along.y = 0.25; o.along.z = 0.95; o.out.x = heavy > 0.5 ? -0.2 * s : -0.96 * s; o.out.y = heavy > 0.5 ? 0.95 : 0.1; o.out.z = -0.2;
    }
    if (i) break;
  }
}
/** A paw under what the other has already: k 0 on it .. 1 off it, down and back to itself. */
function letGo(h: Hands, i: 0 | 1, p: V3, q: { x: number; y: number; z: number; w: number }, k: number) {
  if (k >= 1) return; const [hw, th] = sizeOf('wood'), s = i ? -1 : 1, o = h.goals[i] as HandGoal, cs = Math.cos(head), n = Math.sin(head); void q; grips[i] = false;
  o.w = 1 - sm(0.35, 1, k); o.turn = 1; o.on = ''; o.p.x = p.x + cs * hw * 0.72 * 1.2 * s - n * (0.012 + 0.05 * k); o.p.y = p.y - th * 0.95 - 0.045 * k; o.p.z = p.z - n * hw * 0.72 * 1.2 * s - cs * (0.012 + 0.05 * k);
  o.along.x = n * 0.9; o.along.y = 0.1; o.along.z = cs * 0.9; o.out.x = n * 0.3; o.out.y = 0.95; o.out.z = cs * 0.3; o.claims = false;
}
const setHeld = (kind: string, on: string, x: number, y: number, z: number, pitch = 0, yaw = 0, rl = 0) => { held.kind = kind; held.on = on; held.p.x = x; held.p.y = y; held.p.z = z; const q = euler(pitch, yaw, rl); held.q.x = q.x; held.q.y = q.y; held.q.z = q.z; held.q.w = q.w; };
/** Where a thing rides before its chest: marker at_hug, its y toward the head, its z out of the chest. */
const HOLD = (k: string): readonly [number, number] => HEAVY(k) ? [k === 'stone' || k === 'seastone' ? -0.036 : sizeOf(k)[2] > 0.5 ? -0.048 : -0.02, sizeOf(k)[1] - 0.024] : k === 'shell' ? [-0.012, 0.022] : [0.0, Math.max(0, sizeOf(k)[1] - 0.022)];   // (at_hug lies .024 off the fur)
/** The thing on its way between where it lies (world) and its chest: e 0 there .. 1 here, over a small arc. */
const IN: readonly [number, number] = [0, 0];   // (a shell comes up close to the fur, where the paws reach, and is held out of it only then)
function between(kind: string, at: V3, lift: number, e: number, yaw: number) {
  const [oy, oz] = kind === 'shell' ? IN : HOLD(kind); worldOf('at_hug', 0, oy, oz, _a); const n = nodeAt('at_hug'); if (n) n.getWorldQuaternion(_q); else _q.identity(); _q.multiply(_r.setFromEuler(_e.set(-Math.PI / 2, 0, 0)));
  _q0.setFromAxisAngle(_b.set(0, 1, 0), yaw); _q0.slerp(_q, e); held.kind = kind; held.on = ''; held.p.x = lerp(at.x, _a.x, e); held.p.y = Math.max(at.y + lift, lerp(at.y + lift, _a.y, e) + 0.03 * Math.sin(Math.PI * e));   // (its chest may still be lower than the thing: never into the sand)
  held.p.z = lerp(at.z, _a.z, e); held.q.x = _q0.x; held.q.y = _q0.y; held.q.z = _q0.z; held.q.w = _q0.w;
}

/* ---------- last of all: what is held goes over from one place to the next, shoulders give, paws lie in line with their arms ---------- */
const hold0 = { kind: '', on: '', p: new THREE.Vector3(), d: new THREE.Vector3(), t: 9 }, shrug = [0, 1].map(() => [0, 1, 2].map(() => ({ x: 0, v: 0 }) as Spring)), GIVE = 0.034, ARM = 0.128, OVER = 0.2;
const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _p = new THREE.Quaternion();
interface Was { p: THREE.Vector3; q: THREE.Quaternion; e: THREE.Vector3; d: THREE.Vector3; w: number; eff: number; off: boolean; g: number; pole: THREE.Vector3 | null; t: THREE.Vector3; ask: number; first: boolean }
const was: Was[] = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Vector3(), d: new THREE.Vector3(0, -1, 0), w: 0, eff: 0, off: false, g: 0, pole: null, t: new THREE.Vector3(), ask: 1, first: false }));
/** How a paw lies as a foot, in the body's own frame: from the file's pose. */
const sole: THREE.Quaternion[] = [];
function soles(r: Rig) { const root = (r as { root?: THREE.Object3D }).root; for (let i = 0; i < 2; i++) { const q = new THREE.Quaternion(); let o: THREE.Object3D | null = nodeAt(i ? 'at_paw_r' : 'at_paw_l')!; while (o && o !== root) { const j = r.marks[o.name] ?? r.joints[o.name], k = j?.rest.q; q.premultiply(k ? _q2.set(k.x, k.y, k.z, k.w) : o.quaternion); o = o.parent; } sole[i] = q; } }
interface Leg { up: THREE.Object3D; end: THREE.Object3D | null; pole: THREE.Vector3; bones: unknown }
/** Elbows stay behind and knees before, whichever way the limb points: the side is taken square to where it pointed last (a fixed one turns the limb over when it reaches along it). */
function sides(r: Rig) {
  const B = r as unknown as { root?: THREE.Object3D; legs?: Leg[] }; if (!B.root || !B.legs) return;
  for (let i = 0; i < 4; i++) { const L = B.legs[i], fore = i < 2, sn = i % 2 ? -1 : 1; if (!L?.end) continue; L.up.getWorldPosition(_t); L.end.getWorldPosition(_s).sub(_t).normalize().applyQuaternion(B.root.getWorldQuaternion(_r0).invert()); _w.set(fore ? 1 : -1, 0, 0.28 * sn).normalize(); L.pole.crossVectors(_w, _s).normalize(); L.pole.y -= 0.35; }
}
/** To which side of the line from shoulder to wrist the elbow stands now, as its chest sees it (nothing if the arm is straight). */
function elbowSide(r: Rig, i: number, chest: THREE.Object3D, out: THREE.Vector3) {
  const S = i ? 'R' : 'L'; nodeOf(r.joints['JArm' + S]).getWorldPosition(_t); chest.worldToLocal(_t); nodeOf(r.joints['JPaw' + S]).getWorldPosition(_s); chest.worldToLocal(_s).sub(_t).normalize(); nodeOf(r.joints['JElbow' + S]).getWorldPosition(_u); chest.worldToLocal(_u).sub(_t); _u.addScaledVector(_s, -_u.dot(_s)); if (_u.length() > 0.006) out.copy(_u).normalize(); else out.set(0, 0, 0); return out;
}
/** Before the joints are set anew: how each arm was shown last (its paw as the body's root sees it, its elbow's side as the chest does). */
function before(r: Rig) {
  const root = (r as { root?: THREE.Object3D }).root; if (!root) return; const chest = nodeOf(r.joints.JChest); if (!sole.length) soles(r); sides(r);
  for (let i = 0; i < 2; i++) {
    const S = i ? 'R' : 'L', m = nodeAt(i ? 'at_paw_r' : 'at_paw_l')!, W = was[i]; m.getWorldPosition(W.p); root.worldToLocal(W.p); m.getWorldQuaternion(W.q).premultiply(root.getWorldQuaternion(_r0).invert());
    elbowSide(r, i, chest, W.e); W.d.copy(_s);
  }
}
/** The side its elbow keeps to goes over from the one it had as a leg to the one it has as an arm, and back. */
function elbow(r: Rig, i: number, on: boolean, leaving: boolean) {
  const L = (r as unknown as { arms?: { pole: THREE.Vector3; bones: unknown; own?: THREE.Vector3 }[] }).arms?.[i], W = was[i]; if (!L) return;
  // (one hinge, whether it stands on the arm or holds with it: or the arm would twist about its own bones at the change)
  if (!L.own) { L.own = L.pole.clone(); L.bones = (r as unknown as { legs: { bones: unknown }[] }).legs[i].bones; } W.pole = L.own; const T = _t.copy(W.pole);
  if (leaving) {
    if (cFore < 0.5 && elbowSide(r, i, nodeOf(r.joints.JChest), _e2).lengthSq() > 0) _t.copy(_e2);
    else { _t.copy((r as unknown as { legs: Leg[] }).legs[i].pole); _t.y += 0.35; const root = (r as { root?: THREE.Object3D }).root!; _t.applyQuaternion(root.getWorldQuaternion(_r0)).applyQuaternion(nodeOf(r.joints.JChest).getWorldQuaternion(_r0).invert()); }
  }
  T.normalize(); if (jump) { L.pole.copy(T); return; } const E = _e3.copy(W.e.lengthSq() > 0 ? W.e : L.pole).addScaledVector(W.d, -W.d.dot(W.e.lengthSq() > 0 ? W.e : L.pole)); if (E.lengthSq() < 1e-4) { L.pole.copy(T); return; } E.normalize();
  // (always from where it really was, round the line of the arm: a side fixed in the chest lies along that line now and then, and there the arm would turn over)
  const d = W.d, k0 = T.dot(d); T.addScaledVector(d, -k0); const len = T.length(); L.pole.copy(E); if (len < 0.05) return; T.multiplyScalar(1 / len);
  const a = Math.acos(clamp(E.dot(T), -1, 1)); if (a < 1e-4) return; const k = a * Math.min(1 - Math.exp(-dt / 0.07), 12 * dt / a) * sm(0.05, 0.45, len); _s.crossVectors(E, T); L.pole.applyQuaternion(_q2.setFromAxisAngle(d, (_s.dot(d) >= 0 ? 1 : -1) * k));
}
const LET = 0.24, TOE = 0.075, _e2 = new THREE.Vector3(), _e3 = new THREE.Vector3(), _q3 = new THREE.Quaternion();
/** How the paw is turned where nothing asks for it: as a foot, or as the arm hangs. In the root's frame. */
const idle = (i: number, root: THREE.Object3D, out: THREE.Quaternion) => cFore >= 0.5 ? out.copy(sole[i]) : nodeAt(i ? 'at_paw_r' : 'at_paw_l')!.getWorldQuaternion(out).premultiply(root.getWorldQuaternion(_q3).invert());
function finish(r: Rig) {
  const H = hands, root = (r as { root?: THREE.Object3D }).root; if (!H || !root) return; root.updateMatrixWorld(true); const hn = held.on ? nodeAt(held.on) : null;
  if (held.kind) {
    // (from where it was, in the body's own frame, the difference dying out)
    _t.set(held.p.x, held.p.y, held.p.z); if (hn) hn.localToWorld(_t); _s.copy(_t); root.worldToLocal(_s); const h = hold0;
    if (h.kind !== held.kind || jump) h.t = 9; else if (h.on !== held.on || h.p.distanceTo(_s) > 0.03 + 0.8 * dt) { if (h.t < OVER) { const k = 1 - h.t / OVER; h.d.multiplyScalar(k * k * (3 - 2 * k)); } else h.d.set(0, 0, 0); h.d.add(h.p).sub(_s); h.t = 0; }
    h.kind = held.kind; h.on = held.on; h.p.copy(_s);
    if (h.t < OVER) { h.t += dt; const k = clamp(1 - h.t / OVER), e = k * k * (3 - 2 * k); _s.addScaledVector(h.d, e); root.localToWorld(_s); _u.copy(_s).sub(_t); if (hn) { hn.worldToLocal(_s); } const dx = _s.x - held.p.x, dy = _s.y - held.p.y, dz = _s.z - held.p.z; held.p.x = _s.x; held.p.y = _s.y; held.p.z = _s.z; for (let i = 0; i < 2; i++) if (grips[i]) { const o = H.goals[i]; o.p.x += dx; o.p.y += dy; o.p.z += dz; } }
  } else hold0.kind = '';
  const chest = nodeOf(r.joints.JChest), dry = afloat < 0.99; for (let i = 0; i < 2; i++) {
    const o = H.goals[i] as HandGoal, S = i ? 'R' : 'L', arm = nodeOf(r.joints['JArm' + S]), on = o.on ? nodeAt(o.on) : null, g = shrug[i], Z = was[i]; let gx1 = 0, gy1 = 0, gz1 = 0;
    // (a paw comes and goes in its own time, however suddenly it is asked for or let go: lent out, it blends from wherever the arm has it)
    const ask = o.w > 0; let leaving = false; if (jump) Z.w = ask ? 1 : 0; else Z.w = ask ? Math.min(Z.w + dt / LET, Math.max(Z.w - dt / LET, 1)) : Math.max(0, Z.w - dt / LET);
    if (ask) { elbow(r, i, true, o.w < 0.6 && o.w < Z.eff); if (Z.g <= 0) Z.first = true; Z.g = 1; Z.ask = o.w; o.w = Math.min(o.w, sm(0, 1, Z.w)); if (!jump) o.w = Math.max(o.w, Z.eff - dt / 0.16); }
    else if (Z.w > 0 && Z.g > 0 && !jump) { leaving = true; elbow(r, i, true, true); _t.copy(Z.t); root.localToWorld(_t); Z.w = Math.min(Z.w, 1); o.w = Math.min(sm(0, 1, Z.w) * Z.ask, Z.eff); o.on = ''; o.p.x = _t.x; o.p.y = _t.y; o.p.z = _t.z; o.claims = false; } else { Z.g = 0; Z.w = 0; }
    Z.eff = o.w; Z.off = leaving;
    if (leaving) { const a = turns[i].angleTo(idle(i, root, _q1)); if (a > 1e-4) turns[i].slerp(_q1, Math.min(1 - Math.exp(-dt / 0.035), 22 * dt / a)); o.turn = sm(0, 0.3, o.w) / Math.max(0.02, o.w); _q2.copy(turns[i]).premultiply(root.getWorldQuaternion(_r0)); _w.set(0, 1, 0).applyQuaternion(_q2); _v.set(0, 0, 1).applyQuaternion(_q2); o.along.x = _w.x; o.along.y = _w.y; o.along.z = _w.z; o.out.x = _v.x; o.out.y = _v.y; o.out.z = _v.z; } else
    if (o.w > 0) {
      _t.set(o.p.x, o.p.y, o.p.z); if (on) on.localToWorld(_t); _s.copy(_t); chest.worldToLocal(_s).sub(arm.position); const d = _s.length(), k = clamp((d - ARM) / GIVE) * GIVE * clamp(o.w); _s.normalize(); gx1 = _s.x * k; gy1 = _s.y * k; gz1 = _s.z * k;
      // toes no further from the line of the arm than a wrist bends; and turned there in its own time, not in one update
      arm.getWorldPosition(_u); _u.sub(_t).negate().normalize(); _w.set(o.along.x, o.along.y, o.along.z); _v.set(o.out.x, o.out.y, o.out.z); if (on) { on.getWorldQuaternion(_p); _w.applyQuaternion(_p); _v.applyQuaternion(_p); } _w.normalize(); const c = _w.dot(_u); if (c < 0.62) _w.addScaledVector(_u, -c).normalize().multiplyScalar(0.785).addScaledVector(_u, 0.62);
      // (toes that would go into the ground lie along it instead)
      { const h = clamp((_t.y - gy - 0.004) / TOE), n = Math.hypot(_w.x, _w.z); if (dry && h < 1 && -_w.y > h) { const k = Math.sqrt(1 - h * h); if (n > 0.05) { _w.x *= k / n; _w.z *= k / n; } else { _w.x = Math.sin(head) * k; _w.z = Math.cos(head) * k; } _w.y = -h; } }
      root.getWorldQuaternion(_r0).invert(); frameOf(_q1, _w, _v); _q1.premultiply(_r0); const T = turns[i], m = nodeAt(i ? 'at_paw_r' : 'at_paw_l')!, W = there[i]; if (o.w < 0.99 || W.on !== o.on) W.t = 0; else W.t += dt; W.on = o.on; if (jump) W.t = 9; if (W.t < 0.28) o.claims = false; if (o.w < 0.999) { if (!sole.length) soles(r); idle(i, root, _q2); _q2.slerp(_q1, sm(0, 0.6, o.w)); } else _q2.copy(_q1); void m; _p.copy(_r0).invert(); Z.t.copy(_t); root.worldToLocal(Z.t);
      if (Z.first) { T.copy(Z.q); Z.first = false; } if (jump) T.copy(_q2); else { const a = T.angleTo(_q2); if (a > 1e-4) T.slerp(_q2, Math.min(1 - Math.exp(-dt / 0.045), 13 * dt / a)); } o.turn = sm(0, 0.3, o.w) / Math.max(0.02, o.w); _p.copy(T).premultiply(_r0.invert()); if (on) _p.premultiply(on.getWorldQuaternion(_r0).invert());
      _w.set(0, 1, 0).applyQuaternion(_p); _v.set(0, 0, 1).applyQuaternion(_p); o.along.x = _w.x; o.along.y = _w.y; o.along.z = _w.z; o.out.x = _v.x; o.out.y = _v.y; o.out.z = _v.z;
    } else there[i].t = 0;
    if (jump) { g[0].x = gx1; g[1].x = gy1; g[2].x = gz1; } else { spring(g[0], gx1, 0.05, dt); spring(g[1], gy1, 0.05, dt); spring(g[2], gz1, 0.05, dt); } arm.position.x += g[0].x; arm.position.y += g[1].x; arm.position.z += g[2].x;
  }
}
const there = [{ on: '', t: 0 }, { on: '', t: 0 }], grips = [false, false], turns = [new THREE.Quaternion(), new THREE.Quaternion()], _v = new THREE.Vector3(), _r0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

/* ---------- held.ts draws what it holds and its own stone; an opened clam is drawn here, as two halves ---------- */
let things: JobProps | null = null, halves = false;
function drawn() {
  halves = false; const P = things; if (held.kind !== 'clam' || held.open < 0.05 || !P?.known?.('half')) return; halves = true; const w = held.on ? 1 / 1.2 : 1;
  for (const i of [0, 1]) { if (i && held.size < 0.5) break; _q.set(held.q.x, held.q.y, held.q.z, held.q.w); _a.set((i ? -0.034 : 0.034) * held.open * w, 0, 0).applyQuaternion(_q); P.it(i ? 'other' : 'held', 'half').scaled(1).at(held.on, { x: held.p.x + _a.x, y: held.p.y + _a.y, z: held.p.z + _a.z }, { x: _q.x, y: _q.y, z: _q.z, w: _q.w }); }
}

/* ---------- postures ---------- */
/** On its back, water at a third of the body: head up along its chest, feet out of the water. h: 0 head laid back .. 1 looking down its chest. */
function onBack(c: Chan, s: Snap, h = 0.7) {
  rollTo = Math.PI; c[I.tailPitch] += 0.6; c[B.bodyY] = -0.305; c[B.feet] = c[B.fore] = 0; c[I.up] = 0; c[I.low] = 0;
  const t = s.now, sway = 0.5 + s.rough; c[B.bodyRoll] += 0.13 * noise(t * 0.5, 3) * sway; c[B.bodyPitch] += -0.04 + 0.07 * noise(t * 0.55, 5) * sway; c[B.bodyY] += 0.03 * noise(t * 0.6, 9) * sway;
  { const over = sm(0.8, 2.7, Math.abs(wrap(roll.x))); h = lerp(-0.35, h, over); } c[B.neckPitch] += 0.05 + 0.33 * h; c[B.headPitch] += 0.05 + 0.50 * h;   // (its head goes round with it and comes up along its chest only then)
  c[B.chestPitch] += 0.12 * h; c[I.waistPitch] += 0.03; c[I.tailPitch] = -0.12 + 0.06 * noise(t * 0.5, 7); c[I.tailYaw] = 0.18 * noise(t * 0.45, 8);
  for (const [th, sp, kn, ft, to, q] of LEGS) { c[th] = 0.98 + 0.07 * noise(t * 0.6, q); c[sp] = 0.18; c[kn] = 0.18; c[ft] = 0.05 + 0.10 * noise(t * 0.7, q + 4); c[to] = 0.1; }
  rest2(c);
}
/** On its back where there is water to carry it; on the sand (fed or chilled there, it cleans its fur all the same) up on its haunches: laid back there it lay half in the ground. */
function settle(c: Chan, s: Snap, h: number) { if (wet(s)) onBack(c, s, h); else rise(c, 1); }
const LEGS = [[I.thighL, I.spreadL, I.kneeL, I.footL, I.toesL, 11], [I.thighR, I.spreadR, I.kneeR, I.footR, I.toesR, 17]] as const;
const rest2 = (c: Chan) => { c[I.pawL] = c[I.pawR] = 0.2; c[I.elbowL] = c[I.elbowR] = -0.7; };
/** Paws at rest on the fur of its chest. */
function restPaws(h: Hands, w = 1, spread = 0.052, y = 0.022, off = 0.020) { if (h.free(0)) paw(h, 0, 'at_chest', spread, y, off, w, false, 0.9); if (h.free(1)) paw(h, 1, 'at_chest', -spread, y - 0.004, off, w, false, 0.9); }
/** Belly down in the water: a wave from the chest to the tail, the hind feet together at the end of it. */
function swimming(c: Chan, s: Snap, k: number) {
  c[B.bodyY] = -0.27; c[B.feet] = c[B.fore] = 0; const a = s.stride * 4.6 + s.now * 1.3, A = 0.35 + 0.65 * k;
  c[B.bodyPitch] += 0.055 * A * Math.sin(a); c[I.waistPitch] += 0.13 * A * Math.sin(a - 0.9); c[B.chestPitch] += -0.09 * A * Math.sin(a - 0.2) - 0.05; c[B.neckPitch] += -0.10; c[B.headPitch] += -0.14 - 0.05 * A * Math.sin(a); c[I.tailPitch] = -0.06 + 0.32 * A * Math.sin(a - 2.0); c[I.tail2Pitch] = 0.25 * A * Math.sin(a - 2.6);
  const st = Math.sin(a - 1.6); for (const [th, sp, kn, ft, to] of LEGS) { c[th] = 1.15 + 0.34 * A * st; c[sp] = 0.05; c[kn] = 0.45 - 0.30 * A * st; c[ft] = 1.25 + 0.35 * A * Math.sin(a - 2.3); c[to] = 0.2 * A * Math.cos(a - 2.0); }
  c[B.bodyYaw] += clamp(s.turn * 0.12, -0.3, 0.3); c[B.bodyRoll] += clamp(-s.turn * 0.22, -0.45, 0.45); c[I.waistYaw] += clamp(s.turn * 0.16, -0.3, 0.3); c[I.tailYaw] = clamp(-s.turn * 0.25, -0.5, 0.5);
  if (s.rough > 0.25 && Math.floor(s.now / 9) % 2 === 0) { c[I.spreadR] += 0.35; c[I.thighR] -= 0.2; }   // (one hind foot steers)
  c[I.pawL] = c[I.pawR] = 1.05; c[I.elbowL] = c[I.elbowR] = -1.9;
}

/* ---------- small ways ---------- */
/** Up on its haunches, still, nose to it. */
function rise(c: Chan, k: number) { c[I.up] = Math.max(c[I.up], k); if (c[I.up] > 0.3) c[B.fore] = 0; }
/** One quick rub over a cheek, u 0..1: down past the eye and off, twice. */
function rubCheek(c: Chan, h: Hands, side: 0 | 1, u: number, times = 2) {
  const w = plateau(u, 0, 0.18, 0.82, 1), a = u * times * TAU, s = side ? -1 : 1; if (w <= 0) return;
  c[B.headYaw] += -0.20 * s * w; c[B.headRoll] += -0.22 * s * w; c[B.headPitch] += 0.16 * w; c[I.whisk] -= 0.6 * w; c[B.lids] = Math.max(c[B.lids], w * (0.3 + 0.3 * Math.sin(a)));
  paw(h, side, 'JHead', s * 0.106, -0.028 + 0.024 * Math.cos(a), 0.085 + 0.030 * Math.sin(a), sm(0, 0.18, u) * (1 - sm(0.82, 1, u)), u > 0.2 && u < 0.8, 1, [-0.3, 0.9, 0.3, -0.95, 0, -0.3]);
}
/** The shake, nose to tail, u 0..1 over .9 s. */
function shake(c: Chan, u: number) {
  const f = (d: number) => { const x = clamp((u - d) / 0.62); return Math.sin(x * TAU * 4.5) * Math.sin(Math.PI * x); };
  c[B.headRoll] += 0.45 * f(0); c[B.neckRoll] += 0.18 * f(0.03); c[B.chestRoll] += 0.22 * f(0.1); c[I.waistRoll] += 0.20 * f(0.2); c[B.bodyRoll] += 0.12 * f(0.28); c[I.tailYaw] += 0.9 * f(0.38); c[I.scarf] += 0.6 * f(0.05); c[B.lids] = Math.max(c[B.lids], plateau(u, 0, 0.1, 0.6, 0.75) * 0.9);
}
/** Nose along the ground, u 0..1 over a length of 40 cm, from side to side. */
function noseAlong(c: Chan, k: number, u: number) { c[I.low] += 0.50 * k; c[B.neckPitch] += 0.12 * k; c[B.headPitch] += (0.36 + 0.05 * Math.sin(u * 40)) * k; c[B.headYaw] += 0.42 * Math.sin((u - 0.5) * Math.PI) * k; c[B.chestYaw] += 0.16 * Math.sin((u - 0.5) * Math.PI) * k; c[I.whisk] += 0.7 * k; }

/* ---------- where it is told to look, if no one else sees to it ---------- */
const lookTo = (at: V3, c: Chan, w: number) => {
  const dx = at.x - gx, dz = at.z - gz, d = Math.hypot(dx, dz), y = wrap(Math.atan2(dx, dz) - head), up = c[I.up], eye = lerp(0.3, 0.85, up), p = -Math.atan2(at.y - gy - eye, Math.max(0.25, d - 0.35)), a = clamp(y, -1.5, 1.5);
  // (only what is still missing: the gaze may have turned it there already)
  const my = (a - c[B.chestYaw] - c[B.neckYaw] - c[B.headYaw]) * w, mp = (clamp(p, -0.5, 0.7) - c[B.neckPitch] - c[B.headPitch]) * w;
  c[B.headYaw] += clamp(my * 0.62, -0.85, 0.85); c[B.neckYaw] += clamp(my * 0.2, -0.3, 0.3); c[B.chestYaw] += clamp(my * 0.18, -0.3, 0.3); c[B.headPitch] += mp * 0.75; c[B.neckPitch] += mp * 0.25;
};

/* ---------- the jobs ---------- */
const TAKE = /^(gather|collect|find|fetch|take|woodtake|wallfetch|haul)$/, PUT = /^(pile|stow|store|shelve|stonedrop|woodstow|stack|base)$/;
const place: V3 = { x: 0, y: 0, z: 0 }; let own = false, work: Work | null = null, hostG: (x: number, z: number) => number = () => gy, hostW: (x: number, z: number) => number = () => -99;
const WHAT = (s: Snap): string => s.holding || (s.kind === 'gather' || s.kind === 'woodtake' ? 'wood' : s.kind === 'collect' ? 'shell' : s.kind === 'find' ? 'drift' : s.kind === 'seastone' ? 'stone' : typeof s.data.what === 'string' ? s.data.what as string : 'drift');

/** A load before its belly, by what it weighs: back from it, the belly pushed under it, chin over the top; each step sinks into the leg that bears
 *  and the whole of it tips over that side; now and then it hitches the thing up again. */
let borne = 0;
function weighs(c: Chan, hv: number, step: number) {
  borne = jump ? 0 : borne + step; const C = Math.cos(gaitA) * wk, sink = (0.5 + 0.5 * Math.cos(2 * gaitA)) * wk, x = borne % 3.1, dip = plateau(x, 2.4, 2.55, 2.57, 2.7) * hv, up = plateau(x, 2.6, 2.75, 2.8, 3.1) * hv;
  c[B.bodyPitch] -= 0.38 * hv; c[I.waistPitch] += 0.16 * hv; c[B.headPitch] += 0.20 * hv; c[B.neckPitch] += 0.06 * hv; c[B.bodyRoll] += 0.17 * C * hv; c[B.bodyX] += 0.016 * C * hv; c[B.chestRoll] -= 0.10 * C * hv; c[B.headRoll] -= 0.07 * C * hv;
  c[B.bodyY] -= (0.010 + 0.020 * sink) * hv + 0.02 * dip; c[B.chestPitch] += 0.10 * sink * hv + 0.16 * dip - 0.16 * up; c[B.bodyPitch] -= 0.06 * up;
}
let gaitA = 0, pondered = NaN;
function take(s: Snap, c: Chan, h: Hands) {
  // sniff · one paw touches · both close · up before its chest · to the nose, turned once · settled (sheet 4.4)
  const [a, b, g, l] = TIMING.rakko.pick, kind = WHAT(s), heavy = sizeOf(kind)[2], u = s.p, end = g + (l - g) * (1 + 0.4 * heavy), y = place.y + sizeOf(kind)[1] * 1.2;
  const e = sm5(g + (heavy > 0.5 ? 0.16 : 0.02) * heavy, lerp(g, end, heavy > 0.5 ? 0.94 : 0.62), u), late = heavy > 0.5 ? 0.26 : 0, down = 1 - sm(lerp(g, end, 0.4 + late), lerp(g, end, 0.8 + late), u), up = sm(lerp(g, end, 0.35 + late), end + late * (end - g), u);
  c[I.low] += down; c[I.up] += up; c[B.fore] = u < a * 1.5 ? 1 : 0;
  // (its eyes on the sand beyond the thing: that lies right under its chin, and the head would turn round after it)
  if (things) { _g1.x = place.x; _g1.y = place.y; _g1.z = place.z; things.look(_g1, Math.max(0.05, 1 - up), 0.6); }
  c[B.neckPitch] += 0.10 * down; c[B.headPitch] += 0.34 * down; c[B.headRoll] += 0.16 * plateau(u, 0, a, b * 0.7, b); c[I.whisk] += 0.8 * plateau(u, 0, a * 0.6, g, l);
  // rolled toward it with both paws, hips and knees up under it (a log)
  if (heavy > 0.5) {
    // (sets itself to it; the first pull does not bring it; the seat goes down and back, and it comes up with the whole of the back; settles)
    const pull = plateau(u, g, g + 0.05, g + 0.08, g + 0.14) * heavy, haul = plateau(u, g + 0.10, g + 0.18, end - 0.06, end + 0.06) * heavy, rests = plateau(u, end - 0.02, end + 0.04, end + 0.06, end + 0.18) * heavy;
    c[B.bodyZ] -= 0.022 * pull + 0.028 * haul; c[B.bodyPitch] += 0.10 * pull - 0.10 * haul; c[I.waistPitch] += 0.14 * haul; c[B.neckPitch] -= 0.10 * haul; c[B.headPitch] -= 0.14 * haul; c[B.bodyY] -= 0.020 * haul + 0.028 * rests; c[B.chestPitch] += 0.14 * rests;
    c[B.bodyPitch] += 0.10 * plateau(u, g, g + 0.05, g + 0.14, g + 0.26); c[B.chestPitch] += (0.16 + 0.22 * plateau(u, end - 0.04, end + 0.03, end + 0.05, end + 0.16)) * up; { const q = sm(end - 0.02, 0.96, u) * heavy; c[B.bodyPitch] -= 0.38 * q; c[I.waistPitch] += 0.16 * q; c[B.headPitch] += 0.20 * q; c[B.neckPitch] += 0.06 * q; c[B.bodyY] -= 0.010 * q; } borne = 0; }
  { const f = u >= g ? 1 : 0; if (f && !freed && u < g + 0.1) sand(heavy > 0.5 ? 9 : 4, place.x, place.z, 0, 0, 7); freed = f; }   // (it comes out of the sand)
  if (u >= g * 0.94) between(kind, place, sizeOf(kind)[1] * 1.2, e, head); else { held.kind = ''; held.on = ''; held.p.x = place.x; held.p.y = y; held.p.z = place.z; const q = euler(0, head, 0); held.q.x = q.x; held.q.y = q.y; held.q.z = q.z; held.q.w = q.w; }
  const L1 = sm5(a * 0.4, b * 0.62, u), R1 = sm5(b * 0.45, b, u), touch = 0.05 * (1 - Math.min(L1, 1));
  clasp(h, 1, 0, 0, 0); { const wl = L1, wr = R1; claspEach(h, wl, wr, touch * 0, 0.05 * (1 - R1)); }
  // up to its nose, once round, and put right between the paws
  const nose = plateau(u, l - 0.06, l + 0.05, 0.9, 0.99) * (heavy > 0.5 ? 0.35 : 1); c[B.headPitch] += 0.42 * nose; c[B.neckPitch] += 0.18 * nose; c[B.chestPitch] += 0.08 * nose;
  if (u > end - 0.08) { holdAt(kind, nose, heavy > 0.5 ? 0 : sm5(l, 0.93, u) * Math.PI); clasp(h); }
}
/** Each paw on its own way to what lies there: w 0..1. */
function claspEach(h: Hands, l: number, r: number, gl: number, gr: number) { if (l > 0) { clasp(h, l, gl, 1, 0); } if (r > 0) { const o = h.goals[0], w = o.w, cl = o.claims; clasp(h, r, gr, 0, 1); (o as HandGoal).w = w; (o as HandGoal).claims = cl; } }
/** What it holds, before its chest; nose 0..1: lifted toward it; yaw: turned over in the paws. */
function holdAt(kind: string, nose = 0, yaw = 0) { const [y, z] = HOLD(kind); setHeld(kind, 'at_hug', 0, y + 0.062 * nose, z - 0.004 * nose, -Math.PI / 2, 0, 0); if (yaw) { _q.set(held.q.x, held.q.y, held.q.z, held.q.w).multiply(_r.setFromEuler(_e.set(0, yaw, 0))); held.q.x = _q.x; held.q.y = _q.y; held.q.z = _q.z; held.q.w = _q.w; } }

function put(s: Snap, c: Chan, h: Hands) { own = true;
  // looks · lowers and touches · opens · pushed 3 cm into its true place with one paw · already off
  const [a, b, o, f] = TIMING.rakko.put, kind = s.holding || WHAT(s), u = s.p, th = sizeOf(kind)[1] * 1.2, e = sm5(lerp(a, b, 0.42), b, u), off = sm(o, f, u), sh = sizeOf(kind)[2] < 0.5 ? 1 - sm5(f + 0.02, f + 0.12, u) : 0;
  const down = sm(a, b * 0.7, u) * (1 - sm(f + 0.13, 1, u)); c[I.up] += HEAVY(kind) ? 1 - sm(a * 0.6, b * 0.62, u) : 0; c[I.low] += down; c[B.fore] = u > f + 0.16 || !HEAVY(kind) && u < a * 0.7 ? 1 : 0;   // (a small one, brought on three legs, is only let down)
 
  c[B.headPitch] += 0.34 * down + 0.3 * plateau(u, 0, a, a + 0.05, b); c[B.neckPitch] += 0.10 * down;
  { const hv = sizeOf(kind)[2] > 0.5 ? sizeOf(kind)[2] : 0, q = hv * (1 - sm(b * 0.45, b, u)), br = hv * plateau(u, f + 0.02, f + 0.12, f + 0.15, 1); c[B.bodyPitch] -= 0.38 * q; c[I.waistPitch] += 0.16 * q; c[B.headPitch] += 0.10 * q; c[B.bodyY] -= 0.010 * q; c[B.bodyZ] -= 0.02 * hv * plateau(u, a, b * 0.6, b, o);
    c[B.chestPitch] -= 0.20 * br; c[B.headPitch] -= 0.16 * br; c[I.breath] += 0.9 * br; }   // (against its weight to the last; then a breath)
  const p = _b.set(place.x - Math.sin(head) * 0.03 * sh, 0, place.z - Math.cos(head) * 0.03 * sh); PL.x = p.x; PL.y = place.y; PL.z = p.z;
  if (e < 1) { between(kind, PL, th, 1 - e, head); clasp(h, 1, 0, HEAVY(kind) ? 1 : sm(a * 0.7, b * 0.9, u), 1); }
  else {
    held.kind = kind; held.on = ''; held.p.x = PL.x; held.p.y = PL.y + th; held.p.z = PL.z; const q = euler(0, head, 0); held.q.x = q.x; held.q.y = q.y; held.q.z = q.z; held.q.w = q.w;
    if (u < o) clasp(h); else if (off < 1) { clasp(h, 1 - sm(0.3, 1, off), 0.05 * off); }
    if (sh > 0 || u < f + 0.2 && sizeOf(kind)[2] < 0.5) {   // (the nudge)
      const n = plateau(u, f - 0.05, f + 0.02, f + 0.12, f + 0.2); if (n > 0) { const g = h.goals[0] as HandGoal, d = sizeOf(kind)[0] * 1.2 + 0.012; g.w = n; g.turn = 1; g.on = ''; g.p.x = PL.x - Math.sin(head) * d; g.p.y = PL.y + th; g.p.z = PL.z - Math.cos(head) * d; g.along.x = Math.sin(head) * 0.85; g.along.y = -0.5; g.along.z = Math.cos(head) * 0.85; g.out.x = Math.sin(head); g.out.y = 0; g.out.z = Math.cos(head); g.claims = n > 0.99; }
    }
  }
  // done: lets go, and its head is already on its way elsewhere
  c[B.headYaw] += 0.7 * sm(0.9, 1, u) * (hk(s.spell, 1) < 0.5 ? 1 : -1); c[B.headPitch] -= 0.4 * sm(0.9, 1, u);
}
const PL: V3 = { x: 0, y: 0, z: 0 };

function give(s: Snap, c: Chan, h: Hands) {
  const u = s.p, k = sm5(0.08, 0.38, u); rise(c, 1); c[B.fore] = 0; const kind = s.holding || WHAT(s); if (s.data.shown) { /* (kept: only shown) */ }
  const [y, z] = HOLD(kind); setHeld(kind, 'at_hug', 0, y + 0.050 * k, z + 0.055 * k, -Math.PI / 2 + 0.3 * k); clasp(h); c[B.chestPitch] += 0.14 * k; c[B.bodyPitch] += 0.17 * k; c[B.neckPitch] -= 0.12 * k; c[B.headPitch] += 0.30 * plateau(u, 0.05, 0.2, 0.42, 0.55) - 0.10 * sm(0.45, 0.6, u); c[I.whisk] += 0.5 * k;
}

function dive(s: Snap, c: Chan, h: Hands) {
  const k = s.p, t = s.now; rollTo = 0; c[B.bodyY] = -0.216; c[B.feet] = c[B.fore] = 0; swimming(c, s, 0.8); c[B.bodyY] = -0.216; rest2(c);
  // the arch: back, then seat, the feet leave the water last
  const tip = plateau(k, 0.003, 0.030, 0.072, 0.125), arch = plateau(k, 0.0, 0.016, 0.030, 0.06), rising = plateau(k, 0.845, 0.875, 0.925, 0.998), low = plateau(k, 0.845, 0.875, 0.90, 0.955), at = plateau(k, 0.14, 0.18, 0.82, 0.86);
  // (the island lets it down from the first moment: the seat stays up at the surface until it stands on its head)
  c[B.bodyY] += Math.min(0.42, s.under * s.depth) * (1 - sm(0.036, 0.062, k)); c[B.headPitch] += 0.62 * rising; c[B.bodyY] -= 0.32 * low * (1 - s.under);   // (it comes up to its chest, not to its hips; then the chest first, the back after it: level under water, all of it broke the surface at once)
  // (head down it is longer than the island's .18 m over the bottom: it stays clear of the sand till it has levelled out)
  { const over = 0.18 + Math.max(0, s.depth - 0.18) * (1 - s.under), need = 0.18 + 0.07 * at + 0.50 * Math.sin(1.45 * Math.max(tip, 0.6 * rising)); c[B.bodyY] += Math.max(0, need - over); }
  c[B.bodyPitch] += 1.30 * tip - 0.85 * rising + 0.12 * at; c[I.waistPitch] += 0.45 * arch; c[B.chestPitch] += 0.40 * arch; c[B.neckPitch] += 0.3 * arch + 0.10 * at; c[B.headPitch] += 0.2 * tip + 0.35 * at;
  c[I.pawL] = c[I.pawR] = 1.05; c[I.elbowL] = c[I.elbowR] = -1.9;
  if (at > 0) {   // along the bottom: one paw feels under a stone, the other holds on; every fifth second a look round
    const q = Math.floor(s.t / 5), x = s.t - q * 5, side = (q % 2) as 0 | 1, sn = side ? -1 : 1, look = plateau(x, 3.7, 4.0, 4.7, 5), feel = 1 - look;
    c[B.headYaw] += look * 0.85 * (hk(q, 5) < 0.5 ? 1 : -1) * at; c[B.headPitch] -= look * 0.5 * at; c[B.headYaw] += 0.22 * sn * feel * at; c[B.chestYaw] += 0.1 * sn * feel * at;
    const gr = 0.06 * Math.sin(x * 4.2) + 0.03 * Math.sin(x * 9.1);
    c[side ? I.pawR : I.pawL] = lerp(c[I.pawL], -1.25 + gr * 3, at); c[side ? I.elbowR : I.elbowL] = lerp(-1.9, 0.75 + 0.5 * Math.sin(x * 4.2 + 1), at); c[side ? I.pawL : I.pawR] = lerp(1.05, -0.55, at); c[side ? I.elbowL : I.elbowR] = lerp(-1.9, 0.1, at);
  }
  // the catch, only once the island has given it
  if (s.food && k > 0.8) { setHeld(s.food, 'at_hug', 0, 0.0, -0.012, -Math.PI / 2); clasp(h, sm(0.8, 0.83, k)); }
  else if (k > 0.8) { const g = plateau(k, 0.8, 0.82, 0.84, 0.86); c[B.headPitch] += 0.4 * g; for (const i of [0, 1] as const) paw(h, i, 'at_hug', i ? -0.04 : 0.04, 0.03, 0, g, false, 1, PALM.face); }
  void t;
}

/** What falls as it bites: spines, bits of shell, over the chest into the water. */
function crumbs(food: string, r: number, x: number) {
  const P = things, n = nodeOf(rig!.joints.JHead); if (!P || jump || x < 0.31 || x - dt / 2.6 >= 0.31 || afloat < 1) return; n.getWorldPosition(_s); _g1.x = _s.x; _g1.y = _s.y + 0.04; _g1.z = _s.z; _g2.x = -Math.sin(head) * 0.25; _g2.y = 0.55; _g2.z = -Math.cos(head) * 0.25;
  P.bits.fly(3, _g1, _g2, food === 'urchin' ? SPINE : SHELL, food === 'urchin' ? 0x4a2748 : 0xb98a6a, gy - 0.02, r * 7 + 3, 0.5, true);
}
const SPINE = { x: 0.003, y: 0.024, z: 0.003 }, SHELL = { x: 0.012, y: 0.004, z: 0.009 };

function eat(s: Snap, c: Chan, h: Hands) {
  const food = s.food || 'urchin', p = s.p, t = s.t; settle(c, s, 0.85); if (wet(s)) { c[B.neckPitch] += 0.21; c[B.headPitch] += 0.38; }   // (its head up along its chest, over what it eats: laid back, no one sees its face)
  const done = sm(0.955, 0.965, p); let nose = 0, yaw = 0, open = 0, size = 1, y = 0.012, z = -0.006, tip = 0, bite = 0;
  if (food === 'clam') {
    stone.out = plateau(p, 0.0, 0.03, 0.94, 0.985); const work = 1 - sm(0.58, 0.60, p); open = sm(0.60, 0.63, p);
    if (work > 0) {   // blows .32 s apart, three or four and a look: always both paws, always the same edge
      const R = 3.6, r = Math.floor(t / R), n = 3 + (hk(r, 4) < 0.5 ? 0 : 1), x = t - r * R, k = (x - 0.5) / 0.32, on = p > 0.05 && k > 0 && k < n; const f = k - Math.floor(k), hit = on ? (f < 0.55 ? sm(0, 0.55, f) : 1 - ((f - 0.55) / 0.45) ** 2) : 0, since = on ? f * 0.32 : k >= n ? (k - n) * 0.32 : 9;
      const look = x > 0.5 + n * 0.32 ? plateau(x, 0.5 + n * 0.32 + 0.1, 0.5 + n * 0.32 + 0.45, R - 0.45, R - 0.1) : 0; const up = Math.max(hit, look * 0.9); z = -0.004 + 0.026 * up; y = -0.040 + 0.135 * up; tip = -0.5 * hit; yaw = 0; c[B.headRoll] += 0.22 * look; c[B.headPitch] += 0.14 * look; c[B.chestPitch] += (since < 0.12 ? 0.05 * (1 - since / 0.12) : 0); bite = 0; nose = 0; c[I.whisk] += look;
    }
  }
  if (food !== 'clam' || p > 0.6) {
    const q0 = food === 'clam' ? 0.63 : 0.0, u = clamp((p - q0) / (0.95 - q0)), steps = 5, per = food === 'crab' ? 3.1 : 2.6, r = Math.floor(t / per), x = t / per - r;
    nose = plateau(x, 0.12, 0.30, 0.52, 0.66); bite = x < 0.36 ? plateau(x, 0.2, 0.28, 0.31, 0.36) : plateau(x, 0.36, 0.42, 0.85, 0.98) * (0.5 - 0.5 * Math.cos(t * 12.5)) * 0.8; crumbs(food, r, x); size = 1 - Math.floor(u * steps + 0.001) / steps * 0.8; size = Math.max(0.2, size);
    if (food === 'urchin') { yaw = (r + sm5(0.66, 0.98, x)) * 0.9; if (p < 0.1) { bite = Math.max(0, Math.sin(t * 14)); nose = 0.85 + 0.15 * Math.sin(t * 7); size = 1; c[B.headRoll] += 0.18 * Math.sin(t * 5); } }
    if (food === 'crab') { yaw = 0.4 * Math.sin(r * 2.1) + 0.0; c[B.headRoll] += (r % 2 ? 0.2 : -0.2) * nose; z += 0.012 * (1 - nose); }
    if (food === 'clam') { y = -0.02; c[B.headRoll] += 0.12 * Math.sin(r * 2.4) * nose; }
  }
  held.size = size; held.open = open; c[B.headPitch] += 0.05 * bite * (1 - nose); c[B.headRoll] += 0.05 * Math.sin(t * 6.25) * bite * (1 - nose);   // (one bite as it comes to its mouth, then it chews with the thing lowered: the jaw is seen)
  if (done < 1) { setHeld(food, 'at_hug', 0, y + 0.105 * nose, z + 0.07 * nose, -Math.PI / 2 + tip - 0.5 * nose, 0, 0); if (yaw) { _q.set(held.q.x, held.q.y, held.q.z, held.q.w).multiply(_r.setFromEuler(_e.set(0, yaw, 0))); held.q.x = _q.x; held.q.y = _q.y; held.q.z = _q.z; held.q.w = _q.w; } clasp(h);
    // one paw scoops, every third bite (the other keeps the thing)
    if (food !== 'crab' && Math.floor(t / 2.6) % 3 === 2 && nose > 0.2 && p > 0.1 && !(food === 'clam' && p < 0.63)) { /* both stay: the bite itself reads */ } }
  else { held.kind = ''; const x = clamp((p - 0.965) / 0.035); if (wet(s)) rollTo = Math.PI + TAU * sm5(0, 1, x); restPaws(h); }   // (a full roll: the crumbs are off its chest)
  c[B.neckPitch] += 0.02 * nose; c[B.headPitch] += 0.10 * nose; c[I.jaw] = bite * 0.8;   // (the food comes to it, not the chin down over the food: that hid both)
  c[I.breath] += 0;
}

// what it rubs in turn: joint, middle, half stroke along it, toes, palm; how the body bends to it
const RUBS: readonly { on: string; p: readonly [number, number, number]; d: readonly [number, number, number]; dir: readonly number[]; bend: (c: Chan, w: number) => void }[] = [
  { on: 'JHead', p: [0.094, -0.040, 0.080], d: [0, 0.022, 0.024], dir: [-0.3, 0.9, 0.3, -0.95, 0, -0.3], bend: (c, w) => { c[B.neckPitch] += 0.28 * w; c[B.headPitch] += 0.50 * w; c[I.whisk] -= 0.5 * w; } },
  { on: 'at_chest', p: [0.05, 0.02, 0.012], d: [0.01, 0.03, 0], dir: PALM.fur, bend: () => {} },
  { on: 'at_chest', p: [0.075, -0.05, -0.006], d: [0, 0.03, 0], dir: PALM.fur, bend: (c, w) => { c[B.headPitch] += 0.18 * w; c[B.chestPitch] += 0.1 * w; } },
  { on: 'at_belly', p: [0.05, 0.085, 0.0], d: [0.015, 0.03, 0], dir: [0, -0.6, 0.6, 0, 0.2, -0.97], bend: (c, w) => { c[I.waistPitch] += 0.36 * w; c[B.chestPitch] += 0.28 * w; c[B.neckPitch] += 0.42 * w; c[B.headPitch] += 0.95 * w; } },
];
function groom(s: Snap, c: Chan, h: Hands, hard = false) {
  const dry = !wet(s); settle(c, s, 0.75); let x = s.t, n = 0, len = 0; for (; n < 60; n++) { len = 6 + 6 * hk(s.spell, 20 + n); if (x < len) break; x -= len; } const R = RUBS[n % RUBS.length], w = plateau(x, 0, 0.35, len - 0.35, len);
  R.bend(c, dry ? w * 0.6 : w); const f1 = hard ? 13 : 7.1, f2 = hard ? 11 : 5.3; for (const i of [0, 1] as const) { const a = Math.sin(s.t * (i ? f2 : f1) + i), sn = i ? -1 : 1; paw(h, i, R.on, sn * (R.p[0] + R.d[0] * a), R.p[1] + R.d[1] * a, R.p[2] + R.d[2] * a, 1, w > 0.99, 1, R.dir); }
  if (n % 3 === 2 && !hard && !dry) rollTo = Math.PI + TAU * sm5(len - 2.2, len - 0.5, x) * (hk(n, 3) < 0.5 ? 1 : -1);
}
function shiver(s: Snap, c: Chan, h: Hands) {   // a turning ball
  groom(s, c, h, true); if (!wet(s)) { c[I.curl] = Math.max(c[I.curl], 0.35); c[B.bodyRoll] += 0.03 * Math.sin(s.now * 47) * plateau(s.t % 7, 3, 3.3, 5, 5.5); c[B.lids] = Math.max(c[B.lids], 0.4); return; } c[I.curl] += 1; const R = 7, r = Math.floor(s.t / R), x = s.t - r * R; rollTo = Math.PI + TAU * sm(0, 1, x / R); rollHalf = 0.3; for (const L of LEGS) c[L[3]] += 0.1; c[B.bodyRoll] += 0.03 * Math.sin(s.now * 47) * plateau(x, 3, 3.3, 5, 5.5); c[B.lids] = Math.max(c[B.lids], 0.4);
}
function asleep(s: Snap, c: Chan, h: Hands) {
  const doze = s.kind === 'doze', t = s.t, k = doze ? sm(3.4, 5, t) : sm(0.3, 2.6, t), nod = doze ? plateau(t, 0.4, 1.0, 1.1, 1.25) + plateau(t, 1.7, 2.5, 2.7, 2.85) : 0;
  if (wet(s)) {
    onBack(c, s, 0.6 * (1 - k)); c[B.headPitch] -= 0.25 * nod; c[B.neckPitch] += 0.22 * k; c[B.headPitch] += 0.62 * k; c[B.chestPitch] += 0.20 * k; for (const L of LEGS) { c[L[0]] += 0.14 * k; c[L[3]] -= 0.15 * k; c[L[4]] = 0.1 - 0.3 * k; c[L[1]] -= 0.12 * k; c[L[0]] += 0.62 * k; c[L[2]] += 0.35 * k; } c[I.waistPitch] += 0.14 * k; c[I.tailPitch] += 0.35 * k;
    // one paw, then the other, to its cheeks (its arms are too short to cover the eyes)
    const a = sm5(0.35, 0.8, k), b = sm5(0.55, 1, k); if (a < 1 || b < 1) restPaws(h); if (a > 0) paw(h, 0, 'JHead', 0.056, -0.060, 0.100, a, a > 0.99, 1, PAWEYE); if (b > 0) paw(h, 1, 'JHead', -0.056, -0.063, 0.100, b, b > 0.99, 1, PAWEYE);
  } else { curled(c, k); c[B.headPitch] -= 0.0; if (k > 0.3) { /* (on the sand: rolled up, paws under the chin) */ } }
  c[B.lids] = Math.max(c[B.lids], doze ? Math.max(nod, sm(3.0, 3.4, t)) : sm(0.6, 2.2, t)); c[I.lidLow] = c[B.lids] * 0.45; c[I.breath] += 0.4 * k;
}
const PAWEYE = [-0.55, 0.75, 0.35, 0, -0.25, -0.97] as const;
const curled = (c: Chan, k: number) => { c[I.low] += 0.55 * k; c[B.bodyY] -= 0.055 * k; c[I.waistYaw] += 0.42 * k; c[B.chestYaw] += 0.45 * k; c[B.neckYaw] += 0.35 * k; c[B.headYaw] += 0.45 * k; c[B.headPitch] += 0.25 * k; c[I.tailYaw] += 0.7 * k; };

function post(s: Snap, c: Chan, h: Hands) { own = true;   // upright in the water, both arms round the post
  const t = s.t, stand = sm5(0.3, 3, t), hits = [3.4, 4.6, 5.8]; let push = 0; for (const x of hits) push = Math.max(push, t < x ? sm(x - 0.55, x - 0.1, t) * -0.5 : 1 - sm(x, x + 0.5, t)); const off = sm(6.5, 7.0, t);
  rise(c, 1); c[B.bodyY] = -0.42 + 0.05 * Math.max(0, -push) * 2 - 0.09 * Math.max(0, push); c[B.bodyZ] += 0.10; c[B.feet] = c[B.fore] = 0; rollTo = 0; for (const L of LEGS) { c[L[0]] = 0.5 + 0.25 * Math.sin(s.now * 5 + L[5]); c[L[2]] = 0.5; }
  c[B.chestPitch] += 0.15 * Math.max(0, push); c[B.headYaw] += 0.4 * (1 - off); c[B.headPitch] -= 0.25 * stand;
  const tall = place.y > gy - 0.3 ? 0 : 0.85; const tilt = (1 - stand) * 1.1;   // (its middle: given by the island's own list, or half its length over the bottom)
  held.kind = 'post'; held.on = ''; held.p.x = place.x; held.p.y = place.y + tall + 0.10 * (1 - stand); held.p.z = place.z; const q = euler(-tilt, head, 0); held.q.x = q.x; held.q.y = q.y; held.q.z = q.z; held.q.w = q.w;
  const w = sm(0, 0.4, t), y = gy + 0.10 - 0.05 * Math.max(0, push); for (const i of [0, 1] as const) { const o = h.goals[i] as HandGoal, sn = i ? -1 : 1, cs = Math.cos(head), n = Math.sin(head), top = off * (i ? 0 : 1), k = i ? w * (1 - off) : w; o.w = k; o.turn = 1; o.on = ''; o.p.x = place.x + cs * 0.05 * sn * (1 - top); o.p.y = y + 0.06 * i + 0.1 * top; o.p.z = place.z - n * 0.05 * sn * (1 - top); o.along.x = n; o.along.y = 0.3; o.along.z = cs; o.out.x = -cs * sn; o.out.y = 0; o.out.z = n * sn; o.claims = false; }
}
function sink(s: Snap, c: Chan, h: Hands) { own = true;   // a stone let down to the bottom: tips over it, seat and feet above water, up at 5 s with a look under
  const t = s.t, k = plateau(t, 0.8, 1.7, 4.4, 5.1); if (k < 0.02) { onBack(c, s); if (t < 1) { setHeld('stone', 'at_hug', 0, -0.03, 0, -Math.PI / 2); clasp(h); } else restPaws(h); return; }
  swimming(c, s, 0.3); rollTo = 0; c[B.bodyPitch] += 1.25 * k; c[B.bodyY] -= 0.02; c[B.headPitch] += 0.25 * k; for (const L of LEGS) { c[L[0]] = 1.3 + 0.2 * Math.sin(s.now * 6 + L[5]); }
  if (t < 3) { setHeld('stone', 'at_hug', 0, 0.04, 0.01, -Math.PI / 2); clasp(h); } else restPaws(h);   // (its paws stay at its chest on the way up)
}
function seastone(s: Snap, c: Chan, h: Hands) {
  if (s.leftSeen < 2) { onBack(c, s, 0.9); setHeld('stone', 'at_hug', 0, -0.03, 0, -Math.PI / 2); clasp(h); return; }
  const span = Math.max(4, (s.dur - 2) / 3), x = (s.t % span) / span, k = plateau(x, 0.12, 0.24, 0.72, 0.84); swimming(c, s, 0.35); c[B.bodyPitch] += 1.2 * k; c[B.headPitch] += 0.3 * k + (1 - k) * -0.1; c[B.headYaw] += 0.5 * Math.sin(s.now * 1.2) * k; for (const L of LEGS) c[L[0]] += 0.2 * k * Math.sin(s.now * 5 + L[5]);
}
function thinking(s: Snap, c: Chan, h: Hands) {
  if (wet(s)) { onBack(c, s, 0.65); spinTo = wrap(s.now * 0.45); spinHalf = 0.5; for (const L of LEGS) c[L[4]] += 0.25 * Math.sin(s.now * 1.1 + L[5]); }
  else {   // up, awake: the head on one side, eyes up and away, one paw rubs its chin, weight from one foot to the other
    // round and round: up and to one side · a look at its own paw · up to the other side, the paw tapping its chin meanwhile
    const T = 3.6, n = Math.floor(s.now / T), x = s.now / T - n, side = n % 2 ? 1 : -1, over = sm5(0, 0.22, x), dn = 0.35 * plateau(x, 0.60, 0.72, 0.86, 0.98), sd = lerp(-side, side, over), rub = Math.max(0, Math.sin(s.now * 9)) * plateau(x, 0.2, 0.26, 0.5, 0.58);
    // (leaned back on its tail, over to one side like a bent bow, nose up in the air: with the nose down it looked busy with something at its paws)
    rise(c, 1); c[I.curl] = Math.max(c[I.curl], 0.08); c[B.bodyPitch] -= 0.14; c[B.neckPitch] -= 0.10; c[B.bodyRoll] += 0.26 * sd; c[B.bodyX] += 0.012 * sd; c[B.bodyYaw] += 0.16 * sd; c[B.chestRoll] += 0.16 * sd; c[B.chestPitch] += 0.06 + 0.08 * dn; c[B.headRoll] += 0.44 * sd * (1 - 0.5 * dn); c[B.headPitch] += -0.80 + 0.6 * dn + 0.05 * rub; pondered = c[B.neckPitch] + c[B.headPitch]; c[B.headYaw] += 0.40 * sd * (1 - 0.9 * dn); c[B.eyeY] -= 0.5 * (1 - 2 * dn); c[I.whisk] += 0.4 + 0.6 * dn;
    if (!s.holding) { paw(h, 0, 'at_chin', 0.010, -0.020 - 0.004 * rub, 0.010 + 0.016 * rub, 1, false, 1, [-0.3, 0.55, 0.75, 0, 0.8, -0.6]); paw(h, 1, 'at_hug', 0.012, -0.01, 0.022, 1, false, 1, PALM.chest); } return;
  }
  c[B.headRoll] += 0.14; paw(h, 0, 'at_chest', 0.016, 0.012, 0.03, 1, false, 1, PALM.chest); paw(h, 1, 'at_chest', -0.016, 0.008, 0.03, 1, false, 1, PALM.chest);
}

/* ---------- small deeds (2.6) ---------- */
const FAR: V3 = { x: 0, y: 0, z: 0 };
const DEEDS: { name: string; dur: number; outline: boolean; when: (s: Snap, host: Host) => V3 | true | null; play: (u: number, s: Snap, c: Chan) => void }[] = [
  { name: 'cheek', dur: 1.7, outline: false, when: (s) => !s.holding || !HEAVY(s.holding) ? true : null, play: (u, _s, c) => { if (hands) rubCheek(c, hands, 0, u); } },
  { name: 'haunches', dur: 3.2, outline: true, when: (s) => !wet(s) && s.look ? s.look : null, play: (u, _s, c) => { rise(c, plateau(u, 0, 0.13, 0.84, 1)); c[I.whisk] += plateau(u, 0.1, 0.2, 0.8, 0.9); c[B.headPitch] -= 0.1 * plateau(u, 0.05, 0.15, 0.8, 1); } },
  { name: 'nose', dur: 2.8, outline: true, when: (s) => !wet(s) && !s.holding ? true : null, play: (u, _s, c) => noseAlong(c, plateau(u, 0, 0.18, 0.82, 1), u) },
  { name: 'stone', dur: 5.5, outline: true, when: (s) => wet(s) && !s.holding && !s.food ? true : null, play: (u, s, c) => { onBack(c, s, 0.3); stone.out = plateau(u, 0.02, 0.2, 0.8, 0.97); c[B.headRoll] += 0.18 * Math.sin(u * 9); } },
  { name: 'under', dur: 3.0, outline: true, when: (s) => wet(s) && s.rough < 0.3 && !s.holding ? true : null, play: (u, s, c) => { rollTo = 0; swimming(c, s, 0.15); const k = plateau(u, 0.12, 0.3, 0.75, 0.92); c[B.neckPitch] += 0.35 * k; c[B.headPitch] += 0.8 * k; c[B.headYaw] += 0.5 * Math.sin(u * 7) * k; } },
  { name: 'roll', dur: 2.2, outline: true, when: (s) => wet(s) && !s.holding && !s.food ? true : null, play: (u) => { rollTo += TAU * sm5(0.05, 0.9, u); } },
  { name: 'dig', dur: 2.6, outline: true, when: (s) => !wet(s) && !s.wet && !s.holding ? true : null, play: (u, _s, c) => { c[I.low] += 0.9 * plateau(u, 0, 0.15, 0.6, 0.75); digging(c, clamp(u / 0.6), 2); noseAlong(c, plateau(u, 0.55, 0.7, 0.9, 1), (u - 0.55) / 0.45); } },
  { name: 'stretch', dur: 3.4, outline: true, when: (s) => !wet(s) && !s.holding ? true : null, play: (u, _s, c) => { const k = plateau(u, 0, 0.35, 0.7, 1); c[I.low] += 0.9 * k; c[B.bodyPitch] += 0.05 * k; c[B.neckPitch] -= 0.25 * k; c[B.headPitch] -= 0.35 * k; c[I.waistPitch] -= 0.12 * k; c[I.tailPitch] -= 0.5 * k; c[B.lids] = Math.max(c[B.lids], 0.9 * k); } },
  { name: 'wave', dur: 3.5, outline: true, when: (s) => wet(s) && s.rough > 0.3 ? true : null, play: (u, _s, c) => { const k = plateau(u, 0, 0.3, 0.6, 1); c[B.headYaw] += 1.0 * (u < 0.5 ? 1 : -0.6) * k; c[B.headPitch] -= 0.2 * k; } },
];
let hands: Hands | null = null;
/** Sand drawn back under it, `n` strokes over u 0..1, one paw after the other. */
function digging(c: Chan, u: number, n: number) {
  if (!hands || u <= 0 || u >= 1) return; const x = u * n, i = (Math.floor(x) % 2) as 0 | 1, f = x - Math.floor(x), sn = i ? -1 : 1, cs = Math.cos(head), sh = Math.sin(head), d = lerp(0.40, 0.27, sm(0.3, 0.9, f)), up = 0.05 * (1 - sm(0.12, 0.28, f)) + 0.05 * sm(0.85, 1, f), o = hands.goals[i] as HandGoal; c[B.fore] = 0;
  const px = gx + sh * d + cs * 0.07 * sn, pz = gz + cs * d - sh * 0.07 * sn; o.w = plateau(f, 0, 0.2, 0.86, 1); o.turn = 1; o.on = ''; o.p.x = px; o.p.y = hostG(px, pz) + up + 0.004; o.p.z = pz; o.along.x = sh * 0.85; o.along.y = -0.5; o.along.z = cs * 0.85; o.out.x = -sh * 0.8; o.out.y = -0.6; o.out.z = -cs * 0.8; o.claims = false; c[B.chestRoll] += 0.08 * sn * o.w; c[B.headPitch] += 0.1 * o.w;
  // sand thrown back between its legs, once in each stroke
  const key = f > 0.42 ? Math.floor(x) + 1 : 0; if (key && key !== dug) sand(9, px, pz, -sh * 0.9 + cs * 0.25 * sn, -cs * 0.9 - sh * 0.25 * sn, key); dug = key;
}
let dug = 0, freed = 0; const GRAIN = { x: 0.016, y: 0.010, z: 0.016 }, _g1 = { x: 0, y: 0, z: 0 }, _g2 = { x: 0, y: 0, z: 0 };
function sand(n: number, x: number, z: number, dx: number, dz: number, seed: number) { const B_ = things?.bits; if (!B_ || jump || afloat > 0) return; const y = hostG(x, z); _g1.x = x; _g1.y = y + 0.01; _g1.z = z; _g2.x = dx; _g2.y = 1.0; _g2.z = dz; B_.fly(n, _g1, _g2, GRAIN, 0xd9c7a2, y, seed + Math.floor(alive), 0.6); }

/* ---------- the character ---------- */
let since = 99, wasWet = false, dryAge = 99, wetAge = 99, lastDive = 99, lastSpell = -1;
export const rakko: Character = {
  id: 'rakko', timing: TIMING.rakko, gait: { ...GAIT.rakko, cycle: 0.22, loaded: 0.185, order: ['fl+hr', 'fr+hl'] }, reach: { stand: { four: 0.42, up: 0.45, shelf: 0.50 }, up: 0.7, forward: 0.3, low: 0, hands: 2, ease: 0.06 }, limits: {},
  channels: [...BASE, ...OWN],
  signs: [
    { row: 'notices', marker: 'at_look', from: { x: 0, y: 0.30, z: 0.58 }, to: { x: 0, y: 0.80, z: 0.14 }, heldFor: 0.8 },
    { row: 'did not work', marker: 'at_nose', from: { x: 0, y: 0.26, z: 0.60 }, to: { x: 0, y: 0.06, z: 0.56 }, heldFor: 0.6 },
    { row: 'sleepy', marker: 'at_look', from: { x: 0, y: 0.30, z: 0.58 }, to: { x: 0, y: 0.18, z: 0.56 }, heldFor: 0.3 },
  ],
  deeds: DEEDS.map((d) => ({ name: d.name, outline: d.outline, dur: d.dur, when: d.when })),
  half(n) {
    if (n === 'up') return 0.10; if (n === 'low') return 0.075; if (n === 'curl') return 0.3; if (/^waist/.test(n)) return 0.12; if (/^tail2/.test(n)) return 0.2; if (/^tail/.test(n)) return 0.15; if (/^(lids|whisk|jaw)$/.test(n)) return 0.025; if (n === 'lidLow') return 0.05; if (/^(thigh|spread|knee|foot|toes)[LR]$/.test(n)) return 0.07; if (/^(paw|elbow)[LR]$/.test(n)) return 0.05; if (n === 'bodyY') return 0.09; if (n === 'scarf') return 0.05; return undefined as unknown as number;
  },
  work(s, host): Work | null {
    hostG = host.ground; hostW = host.water; work = null;
    // (close to the one it gives to, so that both can have hold of the thing; and a few steps back before it lets itself down on four feet)
    if (!wet(s) && (s.kind === 'give' && s.holding || gave.t < 60 && s.speed < 0.02 && !s.kind && near1())) {
      const g = s.kind === 'give'; if (g) { gave.x1 = s.tx; gave.z1 = s.tz; } const at = { x: gave.x1, y: host.ground(gave.x1, gave.z1), z: gave.z1 };
      const back = !g && gave.t > BOTH + 0.75; return { thing: back ? 'gave' : 'give', at, q: { x: 0, y: 0, z: 0, w: 1 }, grips: [], mark: null, count: 0, tool: null, stand: back ? 0.94 : 0.52, cap: 0.35, appears: 'now' };
    }
    if (!(TAKE.test(s.kind) || PUT.test(s.kind) || s.kind === 'post') || wet(s) && s.kind !== 'post') { work = null; return null; }
    const nx = PUT.test(s.kind) ? host.next(s.id) : null, sl = nx ? host.slot(nx.what, nx.n) : null, x = sl?.at.x ?? s.tx, z = sl?.at.z ?? s.tz, y = sl?.at.y ?? host.ground(x, z); place.x = x; place.y = y; place.z = z;
    const c = Math.cos(s.head) * 0.04, n = -Math.sin(s.head) * 0.04, along = { x: Math.cos(s.head), y: 0, z: -Math.sin(s.head) }, out = { x: 0, y: -1, z: 0 };
    return work = { thing: s.kind, at: { x, y, z }, q: { x: 0, y: 0, z: 0, w: 1 }, grips: [{ p: { x: x + c, y: y + 0.02, z: z + n }, along, out, r: 0.03, as: 'edge' }, { p: { x: x - c, y: y + 0.02, z: z - n }, along, out, r: 0.03, as: 'edge' }], mark: null, count: 0, tool: null, stand: s.kind === 'post' ? 0.17 : this.reach.stand.four, cap: 0.35, appears: 'now' };
  },
  ground(g: Ground, s: Snap, c: Chan) {
    // its own angles and clocks first: every other layer reads them
    alive = s.now; dt = Math.max(1e-4, s.dt); jump = s.jump; head = g.head; gx = g.x; gy = g.y; gz = g.z; hands = null; own = false; grips[0] = grips[1] = false; held.kind = ''; held.size = 1; held.open = 0; stone.out = 0; rollTo = 0; spinTo = 0; rollHalf = 0.44; spinHalf = 0.35;
    if (s.spell !== lastSpell) { lastSpell = s.spell; since = 0; } else since += dt; const w = wet(s); if (w !== wasWet) { if (w) wetAge = 0; else dryAge = 0; wasWet = w; } wetAge += dt; dryAge += dt; if (jump) { wetAge = dryAge = 99; } if (s.kind === 'forage') lastDive = 0; else lastDive += dt; afloat = w ? 1 : clamp((s.wet ? s.depth : 0) / FLOATS);
    // (where it begins to swim its ground is the water's top at once; the body goes there from where it was, in half a second: apply() adds this past the springs, which would come too late for a step)
    const y = g.y; if (Number.isNaN(lastY) || jump) { seatOff.x = seatOff.v = 0; } else if (Math.abs(y - lastY) > 0.06) seatOff.x += lastY - y; lastY = y; spring(seatOff, 0, 0.12, dt);
    // (upright its steps are to be seen: each foot well off the sand)
    rakko.gait.lift = lerp(GAIT.rakko.lift, 0.042, upNow);
    // breath: 2.5% at 3 s, quick for 20 s after a dive
    const T = lerp(1.4, 3, sm(12, 22, lastDive)); breathe = (breathe + dt / T) % 1; c[I.breath] += 0.5 - 0.5 * Math.cos(breathe * TAU);
    if (w) { wk = 0; swimming(c, s, clamp(s.speed / 0.6)); return; }
    // the walk: the seat rolls 6 degrees and arrives late, the tail counters, the head stays quiet over it
    const k = wk = g.walk.k, a = gaitA = TAU * (g.walk.phase - this.gait.duty / 2), S = Math.sin(a), C = Math.cos(a);
    c[B.bodyRoll] += 0.105 * C * k; c[B.bodyYaw] += 0.07 * S * k; c[I.waistYaw] += -0.10 * S * k; c[I.waistRoll] += -0.05 * C * k; c[B.chestRoll] += -0.08 * C * k; c[B.chestYaw] += 0.035 * S * k; c[B.headRoll] += 0.02 * C * k; c[I.tailYaw] += -0.26 * Math.sin(a - 0.7) * k; c[I.tailPitch] += 0.10 + 0.05 * Math.cos(2 * a) * k; c[I.tail2Pitch] += 0.08;
    c[B.bodyY] += 0.006 * Math.cos(2 * a) * k; c[B.chestPitch] += 0.02 * Math.cos(2 * a + 0.8) * k; c[B.headPitch] += -0.03 * k;
    c[B.bodyYaw] += 0; /* (chest and waist do not lead a turn: the forepaws stand, and its arms are short) */ c[B.headYaw] += clamp(s.turn * 0.18, -0.45, 0.45) + (s.bendIn < 0.4 ? clamp(s.bendBy, -0.5, 0.5) * (1 - s.bendIn / 0.4) * 0.6 : 0);
    // in shallow water the seat begins to float while the paws still walk
    if (s.wet) { const u = sm(0.3, 0.95, afloat); c[B.bodyPitch] += 0.12 * afloat; c[B.chestPitch] -= 0.10 * u; c[B.neckPitch] -= 0.34 * u; c[B.headPitch] -= 0.2 * afloat - 0.12 * u; }
    if (dryAge < 0.9 + 0.25 && dryAge > 0.25) shake(c, (dryAge - 0.25) / 0.9);
  },
  task(s: Snap, c: Chan, h: Hands, props?: unknown) {
    hands = h; things = (props as JobProps) ?? null; const kind = s.kind, w = wet(s);
    if (s.thinking >= 0 && !s.speed || kind === 'ponder') thinking(s, c, h);
    if (!s.arrived) {
      if (!w && work && s.togo < 0.55 && s.speed > 0.02) { const k = 1 - s.togo / 0.55; c[B.headPitch] += 0.45 * k; c[B.neckPitch] += 0.1 * k; c[I.whisk] += 0.6 * k;   // (the look belongs to the walk: its nose is already going down to it)
        // (its eyes on the sand a little beyond the thing: right under its nose, each move of the head would change the way there, and the head would shake)
        if (things && !HEAVY(s.holding || '')) { _g1.x = s.tx; _g1.z = s.tz; _g1.y = hostG(_g1.x, _g1.z); things.look(_g1, 0.81, 1, 'goal'); } }
      return;
    }
    if (kind === 'forage') return dive(s, c, h); if (kind === 'eat' || s.act === 'eat') return eat(s, c, h); if (kind === 'groom') return groom(s, c, h); if (kind === 'shiver') return shiver(s, c, h);
    if (kind === 'sleep' || kind === 'nap' || kind === 'doze' || s.act === 'sleep') return asleep(s, c, h);
    if (kind === 'post') return post(s, c, h); if (kind === 'nest' || kind === 'ledge') return sink(s, c, h); if (kind === 'seastone') return seastone(s, c, h);
    if (kind === 'give' || kind === 'show') return give(s, c, h);
    if (!w && TAKE.test(kind)) return take(s, c, h); if (!w && PUT.test(kind)) return put(s, c, h);
    if (kind === 'fire' || s.act === 'sit') { if (!w) { rise(c, 1); restPaws(h); } return; }
    if (kind === 'photo') { if (!w) { rise(c, plateau(s.t, 0.1, 0.6, 2.4, 3)); } return; }
    if (w && (kind === 'float' || s.act === 'float' || s.act === 'idle' || s.act === 'look' || kind === 'shelter')) { onBack(c, s, s.storm ? 0.25 : 1.15); if (!s.storm) { const k = sm(0.8, 2.7, Math.abs(wrap(roll.x))); c[B.neckPitch] += 0.18 * k; c[B.headPitch] += 0.34 * k; } if (s.storm || s.rough > 0.5) { c[B.bodyPitch] += 0.10 * Math.sin(s.now * 0.9) * s.rough; } restPaws(h); }
  },
  load(s: Snap, c: Chan, h: Hands) {
    hands = h; if (own || held.kind || s.p > 0 && s.arrived && (PUT.test(s.kind) || TAKE.test(s.kind))) return; const kind = s.holding, w = wet(s), hv = sizeOf(kind)[2];
    if (w) { if (s.kind !== 'sleep') onBack(c, s, 0.75); setHeld(kind, 'at_hug', 0, hv > 0.5 ? -0.05 : -0.02, -0.02, -Math.PI / 2); clasp(h);
      if (s.speed > 0.05) { const a = s.stride * 6 + s.now * 2; for (const L of LEGS) { const f = Math.sin(a + (L[5] === 11 ? 0 : Math.PI)); c[L[0]] = 1.05 + 0.32 * f; c[L[2]] = 0.25 - 0.25 * f; c[L[3]] = 0.2 + 0.35 * Math.sin(a - 0.9 + (L[5] === 11 ? 0 : Math.PI)); } } return; }
    if (!HEAVY(kind) && s.speed > 0.02) {   // a small thing: in one paw against the chest, on three legs
      setHeld(kind, 'at_hug', -0.012, 0.012, -0.030, -Math.PI / 2, 0, 0); const o = h.goals[1] as HandGoal; clasp(h, 1, 0, 0, 1); o.p.x = -0.012 - sizeOf(kind)[0] * 0.2; o.p.z += sizeOf(kind)[1]; o.along.x = 0.55; o.along.y = 0.2; o.along.z = 0.8; o.out.x = 0; o.out.y = 0.2; o.out.z = -0.98; const k = walkK(c); c[B.chestPitch] -= 0.05; c[B.bodyPitch] -= 0.05; c[B.chestRoll] += 0.05 * k; c[B.headPitch] -= 0.04; return;
    }
    rise(c, 1); c[B.fore] = 0; holdAt(kind); clasp(h); c[B.chestPitch] += 0.10 + 0.06 * hv; c[B.headPitch] += s.speed > 0.02 ? 0.02 : 0.10; c[I.tailPitch] += 0;
    weighs(c, hv, s.dt);
  },
  face(s: Snap, c: Chan, tint: Tint) {
    // hungry: lower and quicker, nose out, no rest; sleepy: the head sinks 12 cm and catches itself
    const hungry = s.hunger >= 0 ? sm(0, 0.15, s.hunger - s.eatAt) : 0, tired = s.sleepy >= 0 && s.act !== 'sleep' ? sm(0, 0.15, s.sleepy - s.sleepAt) : 0, dry = !wet(s);
    if (hungry && dry && s.speed > 0.02) { c[I.low] += 0.35 * hungry; c[B.headPitch] += 0.18 * hungry; c[B.headYaw] += 0.22 * Math.sin(s.now * 1.7) * hungry; }
    if (tired && s.act !== 'eat') { const T = 5.5, x = (s.now + 1.3 * hk(3, Math.floor(s.now / T))) % T, k = (sm(0.8, 2.0, x) - sm(2.0, 2.3, x)) * tired; c[B.neckPitch] += 0.32 * k; c[B.headPitch] += 0.42 * k; c[I.low] += dry ? 0.25 * k * (1 - c[I.up]) : 0; c[B.lids] = Math.max(c[B.lids], (0.26 + 0.5 * k) * tired); }
    // (thinking, its face stays up whatever the look falls on: bent over that it looked downcast)
    if (!Number.isNaN(pondered)) { const over = c[B.neckPitch] + c[B.headPitch] - pondered - 0.06; if (over > 0) c[B.headPitch] -= over; pondered = NaN; }
    // a blink, every 3 to 6 s, sometimes twice
    const T = 4.3, n = Math.floor(s.now / T), x = s.now - n * T - 2.5 * hk(9, n), b = plateau(x, 0, 0.17, 0.27, 0.5) + (hk(10, n) < 0.2 ? plateau(x, 0.55, 0.72, 0.8, 1.03) : 0); if (s.act !== 'sleep') c[B.lids] = Math.max(c[B.lids], b); c[I.lidLow] = Math.max(c[I.lidLow], c[B.lids] * 0.45);
    if (s.kind === 'give' && s.arrived) { gave.t = 0; gave.x = s.x; gave.z = s.z; gave.head = head; } else if (gave.t < 60) { gave.t += dt;
      // (its paws stay at the thing until the other has it for good, open, and come home)
      const L = leavingOf('rakko'); if (dry && hands && L && !s.holding && gave.t < BOTH + 0.45) for (const i of [0, 1] as const) if (hands.free(i)) letGo(hands, i, L.p, L.q, sm(BOTH, BOTH + 0.4, gave.t));
      { const k = 1 - sm(BOTH, BOTH + 0.45, gave.t); if (dry && k > 0) { c[B.chestPitch] += 0.14 * k; c[B.bodyPitch] += 0.17 * k; } }
      if (dry && !s.jump && gave.t < 3.2) rise(c, (1 - sm(0.22, 0.36, Math.hypot(s.x - gave.x, s.z - gave.z))) * (1 - sm(0.9, 1.4, Math.abs(wrap(head - gave.head))))); }
    // (nor does it let itself down on whoever stands before it)
    if (dry && !s.jump && upNow > 0.5 && crowded('rakko')) rise(c, 1);
    c[I.whisk] += 0.12 * Math.sin(s.now * 2.3) * (0.5 + 0.5 * noise(s.now * 0.3, 4)); void tint;
    // (a paw let go turns flat first, then goes down)
    if (!s.jump && !wet(s) && Math.max(c[I.up], upNow) > 0.3) for (const Z of was) if (Z.off && Z.eff > 0.3) c[B.fore] = 0;
    if (hands && !wet(s)) { const u = Math.max(c[I.up], s.jump ? 0 : upNow); if (u > 0.3) { c[B.fore] = 0; restPaws(hands, 1); } } else if (hands) { const q = rollTo > 1 ? 1 : sm(0.5, 2.2, Math.abs(wrap(roll.x))); if (q > 0) restPaws(hands, q); }
  },
  gesture(g: Gesture, age: number, s: Snap, c: Chan, h: Hands) {
    hands = h; let u = clamp(age / g.dur); const m = g.main, left = s.line ? s.line.dur - s.line.age : 9, k = plateau(u, 0, m, 0.8, 1) * sm(0, 0.55, left), dry = !wet(s), full = !!s.holding, up = () => { if (dry) rise(c, k); };
    if (g.at) lookTo(g.at, c, k * 0.8);
    // the names of talk.ts, or the ones it says them by for Rakko; which way a result went, and why a no, stand in the line itself
    const f = s.line?.frame as { ok?: boolean; held?: boolean; why?: string } | null | undefined; let name = ALIAS[g.name] ?? g.name;
    if (name === 'ok' && (f?.ok === false || f?.held === false)) name = 'not'; if (g.name === 'handover') name = s.line?.act === 'received' ? 'take' : 'give';
    const why = name === 'no' ? WHY[f?.why ?? ''] : undefined; if (why) { const b = clamp((u - 0.5) / 0.5); if (b > 0) { if (dry) rise(c, sm(0, 0.55, left)); reason(why, plateau(b, 0, 0.3, 0.75, 1), b, s, c); return; } u = clamp(u * 2 * 0.8); if (u > 0.4 && dry) rise(c, 1); }
    const wide = name === 'not' || name === 'unknown' ? 1 : 0, out = (i: 0 | 1, q: number) => { q *= dry ? sm(0.35, 0.8, upNow) : 1; if (!full && q > 0) paw(h, i, 'at_hug', (0.075 + 0.045 * wide) * (i ? -1 : 1), 0.03 - 0.02 * wide, 0.045 + 0.02 * wide, q, false, 1, [0.2 + 0.25 * wide, 0.2, 0.96 - 0.1 * wide, 0, 0.9, 0.3]); };
    switch (name) {
      case 'greet': up(); c[B.headPitch] -= 0.14 * k; c[I.whisk] += 0.8 * k; break;
      case 'yes': { const x = Math.min(1, u / Math.max(0.2, m * 2)); if (x < 1) { const q = Math.max(0, Math.sin(x * TAU * 2 - 0.4)); c[B.headPitch] += 0.42 * q; c[B.neckPitch] += 0.1 * q; } break; }
      case 'ask': { if (dry) rise(c, 0.74 * k); const bob = Math.sin(u * TAU * 1.5 - 0.6) * k; c[B.bodyRoll] -= 0.06 * k; c[B.bodyPitch] += (0.20 + 0.06 * bob) * k; c[B.bodyZ] += 0.02 * k; c[B.chestPitch] += (0.02 + 0.06 * bob) * k; c[B.neckSlide] += 0.05 * k; c[B.headPitch] -= (0.44 + 0.05 * bob) * k; c[B.headRoll] += 0.40 * k; c[I.whisk] += 0.8 * k; c[I.lidLow] = 0;
        const q = k * (dry ? sm(0.35, 0.8, upNow) : 1); if (!full && q > 0) paw(h, 1, 'at_hug', -0.085, 0.075 + 0.030 * bob, 0.130, q, false, 1, [0.25, 0.25 + 0.25 * bob, 0.94, 0, 0.96, -0.25]); }   // (looks up at them, one paw well out, open, up and down)
        break;   // (leans to them, one paw well out)
      case 'no': { if (dry && why) rise(c, 0.66 * k); const z = hk(s.spell, 4) < 0.5 ? 1 : -1, q = Math.sin(clamp((u - 0.12) / 0.66) * TAU * 2.5) * plateau(u, 0.1, 0.18, 0.7, 0.8); const four = dry && !why && upNow < 0.3 ? 1 : 0; c[B.bodyPitch] -= 0.10 * k; c[B.bodyZ] -= 0.045 * k; c[B.bodyYaw] += (why ? 0.3 : four ? 0.14 : 0.70) * z * k - 0.10 * q * (1 - four); c[B.bodyRoll] -= 0.10 * z * k * (1 - 0.6 * four); c[B.chestYaw] += 0.20 * z * k; c[B.neckSlide] -= 0.03 * k; c[B.neckPitch] -= 0.22 * four * k; c[B.headPitch] += (0.12 - 0.1 * four) * k; c[B.headYaw] += -0.35 * z * k * (1 - four) + (0.85 + 0.1 * four) * q; c[B.neckYaw] += 0.2 * four * q; c[B.headRoll] -= 0.16 * q; c[I.tailYaw] -= 0.5 * q; if (!full && !four) for (const i of [0, 1] as const) paw(h, i, 'at_chest', i ? -0.026 : 0.026, 0.035, 0.008, k, false, 1); break; }   // (does not get up for it: draws back on its four feet, the head up and from side to side as far as it can)
      case 'hungry': case 'sleepy': case 'full-hands': case 'busy': case 'not-seen': up(); reason(name, k, u, s, c); break;
      case 'point': up(); if (!full && g.at) reachToward(h, g.at, k); break;
      case 'look-round': { up(); const q = Math.sin(u * TAU) * k; c[B.headYaw] += 0.75 * q; c[B.bodyYaw] += 0.22 * q; c[B.chestPitch] += 0.16 * Math.abs(q); c[B.headPitch] -= 0.10 * Math.abs(q); break; }   // (leans after its look)
      case 'parts': { const n = Math.max(1, Math.min(4, g.beats)), x = clamp((u - 0.05) / 0.8) * n, f = x - Math.floor(x), tap = u > 0.05 && u < 0.85 ? Math.sin(Math.PI * f) : 0, i = (Math.floor(x) % 2) as 0 | 1, on = plateau(u, 0, 0.08, 0.82, 0.95);   // one paw to the ground for each
        if (!full && dry && on > 0) { const a = head + (i ? -0.32 : 0.32), sn = i ? -1 : 1; const d = 0.40; paw(h, i, '', gx + Math.sin(a) * d, 0, gz + Math.cos(a) * d, on * sm(0, 0.12, f) * (1 - sm(0.85, 1, f)), false, 1); const o = h.goals[i]; o.p.y = hostG(o.p.x, o.p.z) + 0.025 + 0.07 * (f < 0.45 ? Math.sin(Math.PI * f / 0.45) : 0); o.along.x = Math.sin(a) * 0.95; o.along.y = -0.2; o.along.z = Math.cos(a) * 0.95; o.out.x = 0; o.out.y = -1; o.out.z = 0; void sn; }
        c[B.headPitch] += (0.10 + 0.10 * tap) * on; break; }
      case 'count': { up(); const n = Math.max(1, Math.min(4, g.beats)), x = clamp((u - 0.1) / 0.75) * n, f = x - Math.floor(x), tap = u > 0.1 && u < 0.85 ? Math.sin(Math.PI * f) : 0; if (!full) { paw(h, 0, 'at_hug', 0.03, 0.0, 0.0, k, false, 1, PALM.chest); paw(h, 1, 'at_hug', -0.005, 0.012, 0.018 + 0.062 * tap, k, false, 1, PALM.chest); } c[B.chestPitch] += (0.10 - 0.12 * tap) * k; c[B.headPitch] += (0.30 - 0.22 * tap) * k; c[B.bodyRoll] += 0.06 * (Math.floor(x) % 2 ? 1 : -1) * tap; break; }
      case 'ok': up(); if (!full) for (const i of [0, 1] as const) paw(h, i, 'at_hug', i ? -0.022 : 0.022, 0.02, 0.012, k, false, 1, PALM.chest); c[B.headPitch] += 0.18 * plateau(u, 0.1, 0.25, 0.4, 0.6); break;   // (paws closed on it)
      case 'not': case 'unknown': up(); out(0, k); out(1, k); c[B.headRoll] += name === 'unknown' ? 0.3 * k : 0; if (name === 'unknown') c[B.headYaw] += 0.4 * Math.sin(u * TAU) * k; else c[B.headPitch] += 0.25 * plateau(u, 0.1, 0.25, 0.45, 0.6); break;
      case 'give': up(); c[B.headPitch] += 0.2 * k; break;
      case 'take': up(); out(0, k); out(1, k); break;
      case 'relay': c[B.headYaw] += 0.5 * Math.sin(u * Math.PI) * (hk(s.spell, 3) < 0.5 ? 1 : -1); break;
      case 'still': break;
      case 'think': thinking(s, c, h); break;
      default: c[B.headPitch] += 0.08 * Math.max(0, Math.sin(age * 5.2)) * k; c[B.headYaw] += 0.08 * noise(age * 1.3, 6) * k;
    }
  },
  react(e: Ev, s: Snap, c: Chan, h: Hands) {
    hands = h; const a = e.age, dry = !wet(s), still = s.speed < 0.02;
    switch (e.kind) {
      case 'first': case 'accepted': case 'received': if (dry) tall(c, plateau(a, 0.02, 0.35, 1.6, 2.2), h); c[I.whisk] += plateau(a, 0, 0.2, 1.4, 1.8); break;
      case 'gone': case 'blocked': case 'failed': case 'nowhere': case 'noway': case 'miss':
        if (!dry) { c[B.headYaw] += 0.9 * Math.sin(clamp(a / 1.6) * TAU) * plateau(a, 0, 0.2, 1.4, 1.8); break; }
        if (e.kind === 'gone' || e.kind === 'failed') { const k = plateau(a, 0, 0.2, 0.95, 1.25); c[I.low] += 0.9 * k; if (still) digging(c, a / 1.0, 2); noseAlong(c, plateau(a, 0.95, 1.2, 2.0, 2.25), (a - 0.95) / 1.3); }
        { const t0 = e.kind === 'gone' || e.kind === 'failed' ? 2.2 : 0, k = plateau(a, t0, t0 + 0.3, t0 + 1.7, t0 + 2.1); if (still) rise(c, 0.75 * k); c[B.headYaw] += 0.85 * Math.sin(clamp((a - t0 - 0.2) / 1.6) * TAU) * k; } break;
      case 'empty': if (e.size > 0 && !dry) {   // upright in the water to its chest: one look at the open paws, and at once head up and round
        const k = plateau(a, 0, 0.45, 2.6, 3.1); if (k > 0) { rollTo = 0; rise(c, k); c[B.bodyY] = lerp(c[B.bodyY], -0.55, k); c[B.bodyZ] += 0.12 * k; for (const L of LEGS) { c[L[0]] = 0.4 + 0.3 * Math.sin(s.now * 5 + L[5]); c[L[2]] = 0.6; } const lk = plateau(a, 0.35, 0.55, 1.0, 1.25); c[B.headPitch] += 0.62 * lk - 0.12 * (1 - lk) * k; c[B.headYaw] += 0.9 * Math.sin(clamp((a - 1.2) / 1.5) * TAU) * k; for (const i of [0, 1] as const) paw(h, i, 'at_hug', i ? -0.04 : 0.04, 0.03, 0.02, k, false, 1, [0, 0.3, 0.95, 0, 0.95, -0.3]); } } break;
      case 'weak': if (!dry) { const k = plateau(a, 0.2, 0.9, 5, 6); rollTo = Math.PI; onBack(c, s, lerp(0.7, 0.42, k)); { const y = 0.5 + 0.5 * Math.sin(s.now * 1.5); c[B.headRoll] += (0.24 + 0.10 * y) * k; c[B.neckPitch] += (0.20 + 0.08 * y) * k; c[B.headPitch] += (0.34 + 0.10 * y) * k; c[B.chestPitch] += 0.05 * y * k; c[B.bodyRoll] += 0.09 * Math.sin(s.now * 1.1) * k; } c[I.breath] += 1.2 * k; c[B.lids] = Math.max(c[B.lids], 0.4 * k); for (const L of LEGS) { c[L[0]] -= (0.80 + 0.10 * Math.sin(s.now * 1.1 + L[5])) * k; c[L[1]] += 0.40 * k; c[L[2]] += 0.12 * k; c[L[3]] += 0.5 * k; } c[I.tailPitch] -= 0.2 * k; for (const i of [0, 1] as const) { const p = i ? I.pawR : I.pawL, el = i ? I.elbowR : I.elbowL; c[p] = lerp(c[p], -0.5, k); c[el] = lerp(c[el], 0.6, k); paw(h, i, 'JChest', i ? -0.17 : 0.17, -0.05, 0.10, k, false, 0.6, [0.7, 0, 0.7, 0, -1, 0]); } } break;
      case 'woke': if (!dry) { const k = plateau(a, 0, 0.5, 2.0, 2.4); onBack(c, s, 0.9); c[B.headYaw] += 0.7 * Math.sin(clamp((a - 0.5) / 1.4) * TAU) * k; if (a > 2.2) rollTo = Math.PI + TAU * sm5(2.2, 3.8, a); } else { rise(c, plateau(a, 0.2, 0.7, 2.2, 2.8)); c[B.headYaw] += 0.7 * Math.sin(clamp((a - 0.6) / 1.4) * TAU); } break;
      case 'done': case 'laid': case 'steps-done': case 'note': c[B.headPitch] -= 0.10 * plateau(a, 0, 0.12, 0.3, 0.6); break;   // (let go, and already off)
      case 'got': c[I.whisk] += plateau(a, 0, 0.1, 0.8, 1); break;
      case 'fumble': case 'lost': c[B.headPitch] += 0.5 * plateau(a, 0.05, 0.25, 0.9, 1.3); break;
      case 'alarm': case 'swell': case 'stormcall': if (dry) tall(c, plateau(a, 0, 0.35, 2.4, 3), h); c[I.whisk] += plateau(a, 0, 0.2, 2, 2.6); break;
      case 'ashore': if (a < 0.9) shake(c, a / 0.9); break;
      default: c[B.headPitch] -= 0.08 * plateau(a, 0, 0.15, 0.5, 0.9);
    }
  },
  rest(s: Snap, c: Chan) {
    // the carriage: breath, weight from one side to the other every 8 to 15 s, the head never quite still
    const t = s.now, n = Math.floor(t / 11), side = hk(21, n) < 0.5 ? -1 : 1, was = hk(21, n - 1) < 0.5 ? -1 : 1, sh = lerp(was, side, sm(0, 1.2, t - n * 11 - 3 * hk(22, n))); if (wet(s)) return;
    c[B.bodyX] += 0.012 * sh; c[B.bodyRoll] += 0.035 * sh; c[B.chestRoll] -= 0.03 * sh; c[B.headYaw] += 0.16 * noise(t * 0.22, 31); c[B.headPitch] += 0.07 * noise(t * 0.27, 32); c[B.headRoll] += 0.05 * noise(t * 0.2, 33); c[I.tailYaw] += 0.2 * noise(t * 0.3, 34);
    void FAR;
  },
  apply(c: Chan, r: Rig) {
    rig = r; if (!jump) { before(r); sunk = lerp(sunk, clamp((mine - nodeOf(J0(r)).position.y) * 1.2, 0, 0.12), 1 - Math.exp(-dt / 0.04)); } else sunk = 0; const C = work_, J = r.joints, set = (n: string, p: number, y: number, z: number) => { const j = J[n]; if (!j) return; const o = nodeOf(j), q = j.rest.q; o.quaternion.set(q.x, q.y, q.z, q.w).multiply(euler(p, y, z)); }, move = (n: string, x: number, y: number, z: number) => { const j = J[n]; if (!j) return; nodeOf(j).position.set(j.rest.p.x + x, j.rest.p.y + y, j.rest.p.z + z); }, scale = (n: string, x: number, y = x, z = x) => { const j = J[n]; if (j) nodeOf(j).scale.set(x, y, z); };
    C.set(c); cFore = c[B.fore]; const u = clamp(c[I.up], 0, 1.1) * (1 - sm(0, 0.55, c[B.fore])); upNow = u; const lo = clamp(c[I.low], 0, 1.2), cu = clamp(c[I.curl]), us = sm(0, 1, u);
    // up on its haunches: back over the hind feet, belly and seat settled, face kept level
    C[B.bodyPitch] -= 1.15 * u; C[B.bodyZ] -= 0.15 * us; C[B.bodyY] += 0.058 * u * (1 - u) + 0.012 * u; C[B.chestPitch] -= 0.10 * u; C[B.neckPitch] += 0.18 * u; C[B.headPitch] += 1.05 * u;
    // no post: standing, its weight goes a little from one foot to the other
    { const q = us * (1 - wk) * (1 - sm(0, 0.3, afloat)); C[B.bodyRoll] += 0.035 * q * noise(alive * 0.55, 21); C[B.bodyYaw] += 0.05 * q * noise(alive * 0.4, 22); C[B.chestPitch] += 0.02 * q * c[I.breath]; }
    // walking so it leans into its load, or its seat would drag on the sand at each long step
    { const q = LEAN * us * wk; C[B.bodyPitch] += q; C[B.headPitch] -= 0.7 * q; C[B.chestPitch] -= 0.2 * q; C[B.bodyY] -= LOW * us * wk; const S2 = Math.cos(gaitA) * us * wk; C[B.bodyRoll] += 0.075 * S2; C[B.chestRoll] -= 0.03 * S2; C[B.headRoll] -= 0.045 * S2; C[B.bodyY] += 0.007 * Math.cos(2 * gaitA) * us * wk; }   // (and lower, or each long step would let the whole of it drop)
    // forehand down and ahead
    C[B.bodyPitch] += 0.12 * lo; C[B.bodyZ] += 0.015 * lo; C[B.chestPitch] += 0.10 * lo; C[B.neckPitch] -= 0.16 * lo;
    // a ball
    C[B.bodyPitch] += 0.1 * cu; C[B.chestPitch] += 0.55 * cu; C[B.neckPitch] += 0.35 * cu; C[B.headPitch] += 0.25 * cu;
    applyBase(C, r); if (us > 1e-3) upright(C, J, us, c[I.waistPitch] - 0.04 * u + 0.55 * cu); const br = c[I.breath];
    set('JWaist', c[I.waistPitch] - 0.04 * u + 0.55 * cu, c[I.waistYaw], c[I.waistRoll]); { const n = J.JNeck?.rest.p; if (n) nodeOf(J.JNeck).position.set(n.x, n.y, n.z - 0.016 * us + C[B.neckSlide] / 1.2); }
    move('JChest', 0, 0, -0.030 * us); move('JHead', 0, -0.006 * us, -0.022 * us); scale('JChest', 1);
    move('JSeat', 0, -0.035 * us * (1 - wk), 0.012 * us + 0.045 * us * wk); scale('JSeat', 1 + 0.24 * us * (1 - 0.55 * wk)); move('JBelly', 0, -0.018 * us, -0.010 * us); scale('JBelly', 1 + 0.09 * us + 0.03 * br, 1 + 0.09 * us + 0.045 * br, 1 + 0.09 * us);
    set('JTail', c[I.tailPitch] + 1.2 * u + 0.5 * us * wk + 0.9 * cu, c[I.tailYaw], 0); set('JTail2', c[I.tail2Pitch] + 0.3 * cu, c[I.tailYaw] * 0.7, 0);
    set('JJaw', c[I.jaw] * 0.42, 0, 0); for (const k of [0, 1] as const) {
      const S = k ? 'R' : 'L', sn = k ? -1 : 1, li = clamp(c[B.lids]); set(`JWhisk${S}`, 0.05 * c[I.whisk], -0.28 * sn * c[I.whisk], 0.10 * sn * c[I.whisk]); set(`JLid${S}`, 1.555 * li - 0.34 * (1 - li), 0, 0); set(`JLow${S}`, -0.40 * sm(0.2, 1, c[I.lidLow] / 0.45), 0, 0);   // (the lower lid rises the last third, a little later: they meet, and neither goes over the other)
      // (and the eye goes back into the fur as it shuts: at full size the lids stood out of the face as two more eyes, brown ones)
      { const j = J[`JSock${S}`]; if (j) { const q = j.rest.q, d = -0.0155 * sm(0.35, 1, li); nodeOf(j).position.set(j.rest.p.x + 2 * (q.x * q.z + q.w * q.y) * d, j.rest.p.y + 2 * (q.y * q.z - q.w * q.x) * d, j.rest.p.z + (1 - 2 * (q.x * q.x + q.y * q.y)) * d); } }
      move(`JArm${S}`, 0, 0, -0.045 * us); const legs = LEGS[k]; set(`JThigh${S}`, c[legs[0]] - 0.75 * cu, 0, sn * c[legs[1]]); set(`JKnee${S}`, c[legs[2]] + 0.9 * cu, 0, 0); set(`JFoot${S}`, c[legs[3]], 0, 0); set(`JToes${S}`, c[legs[4]], 0, 0);
      const fr = lo * (1 - cFore) * (1 - us) * (1 - sm(0, 1, afloat));   // (a free paw with the forehand down lies ahead of it on the sand)
      set(`JArm${S}`, c[k ? I.pawR : I.pawL] - 0.75 * fr, 0, sn * 0.06); set(`JElbow${S}`, c[k ? I.elbowR : I.elbowL] - 0.5 * fr, 0, 0); set(`JPaw${S}`, 1.25 * fr, 0, 0); set(`JCurl${S}`, (hands && hands.goals[k].w > 0.3 ? 0.35 * hands.goals[k].w : 0), 0, 0);
    }
    // over onto its back and round: about the long middle of the body, never unwinding; turned about on the water
    if (jump) { roll.x = wrap(rollTo); roll.v = 0; spin.x = spinTo; spin.v = 0; } else { const g = roll.x + wrap(rollTo - roll.x); spring(roll, g, rollHalf, dt); if (Math.abs(roll.x) > TAU) roll.x -= TAU * Math.sign(roll.x); spring(spin, spin.x + wrap(spinTo - spin.x), spinHalf, dt); spin.x = wrap(spin.x); }
    { const lead = afloat > 0.5 ? clamp(roll.v * 0.13, -0.5, 0.5) : 0; if (lead) { const n = nodeOf(J.JChest); n.quaternion.multiply(_q.setFromAxisAngle(_a.set(0, 0, 1), lead * 0.6)); nodeOf(J.JHead).quaternion.multiply(_q.setFromAxisAngle(_a, lead)); } }   // (the head first, the chest after it, the seat last)
    const top = nodeOf(J.JHip); if (Math.abs(wrap(roll.x)) > 1e-5 || Math.abs(roll.v) > 1e-4) { const y0 = J.JHip.rest.p.y - 0.02 + C[B.bodyY] / 1.2; _q.setFromAxisAngle(_a.set(0, 0, 1), roll.x); top.position.y -= y0; top.position.applyQuaternion(_q); top.position.y += y0; top.quaternion.premultiply(_q); }
    if (Math.abs(seatOff.x) > 1e-5) top.position.y += seatOff.x / 1.2;
    if (Math.abs(spin.x) > 1e-5) { _q.setFromAxisAngle(_a.set(0, 1, 0), spin.x); top.position.applyQuaternion(_q); top.quaternion.premultiply(_q); }
    bed(r, us); hang(r, c); finish(r); drawn(); mine = nodeOf(J0(r)).position.y;
  },
};
/** Upright, its spine stands: chest, neck and head turn about the plumb line, not about their own up, which points backward then
 *  (else a look aside would tip the head over). Each takes its share: chest .30, neck .38, head the rest. */
const uq1 = new THREE.Quaternion(), uq2 = new THREE.Quaternion(), X_ = new THREE.Vector3(1, 0, 0), Y_ = new THREE.Vector3(0, 1, 0);
function upright(C: Chan, J: Rig['joints'], us: number, waist: number) {
  const all = C[B.chestYaw] + C[B.neckYaw] + C[B.headYaw], share = [clamp(all * 0.22, -0.30, 0.30), clamp(all * 0.30, -0.38, 0.38), 0]; share[2] = clamp(all - share[0] - share[1], -0.75, 0.75);
  let P = C[B.bodyPitch] + waist; const add = [C[B.chestPitch], C[B.neckPitch], C[B.headPitch]], own = [C[B.chestYaw], C[B.neckYaw], C[B.headYaw]], r = [C[B.chestRoll], C[B.neckRoll], C[B.headRoll]];
  for (let i = 0; i < 3; i++) {
    const j = J[UP[i]]; if (!j) return; const o = nodeOf(j), q = j.rest.q, k = P * us; P += add[i];
    uq1.setFromAxisAngle(X_, -k); uq2.setFromAxisAngle(Y_, lerp(own[i], share[i], us)); uq1.multiply(uq2); uq2.setFromAxisAngle(X_, k); uq1.multiply(uq2);
    o.quaternion.set(q.x, q.y, q.z, q.w).multiply(uq1).multiply(euler(add[i], 0, r[i]));
  }
}
const UP = ['JChest', 'JNeck', 'JHead'] as const;
const LEAN = 0.15, LOW = 0.075; let wk = 0, alive = 0;   // how much it walks
const gave = { t: 9, x: 0, z: 0, head: 0, x1: 0, z1: 0 };
/** Somebody stands where its head and forepaws would come if it went down on four feet now (m from its hips, before it). */
const FOUR = 0.72;
/** The one it gave to still stands where it was: it stays that much further off, on four feet too, until it goes or has something to do. */
function near1() { const p = people.get('dot'); return !!p && Math.hypot(p.feet.x - gave.x1, p.feet.z - gave.z1) < 0.5; }
function crowded(id: string) { for (const [k, p] of people) { if (k === id) continue; const x = p.feet.x - gx, z = p.feet.z - gz, d = Math.hypot(x, z); if (d < FOUR && Math.abs(wrap(Math.atan2(x, z) - head)) < 0.9) return true; } return false; }
const work_ = new Float32Array(N); let breathe = 0, upNow = 0, cFore = 1;
const walkK = (_c: Chan) => 1;
/** Which way the water lies, if it is near: how far the head turns there. */
function sea(s: Snap, k: number) { for (let i = 0; i < 12; i++) { const a = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.35, x = s.x + Math.sin(s.head + a) * 14, z = s.z + Math.cos(s.head + a) * 14; if (hostW(x, z) > hostG(x, z) + 0.1) return clamp(a, -1.1, 1.1) * k; } return 0; }
const ALIAS: Record<string, string> = { nod: 'yes', refuse: 'no', where: 'look-round', result: 'ok', 'dont-know': 'unknown' };
const WHY: Record<string, string> = { hungry: 'hungry', sleepy: 'sleepy', 'hands-full': 'full-hands', 'not-seen': 'not-seen', 'busy-shells': 'busy' };
/** As tall as it gets: straight, the neck out of the scarf, both paws hanging before the belly. */
function tall(c: Chan, k: number, h: Hands) { rise(c, k); c[B.headYaw] += 0.10 * Math.sin(breathe * TAU) * k; c[B.bodyRoll] += 0.03 * Math.sin(breathe * TAU) * k; c[B.bodyPitch] -= 0.20 * k; c[B.chestPitch] -= 0.10 * k; c[B.neckSlide] += 0.045 * k; c[B.headPitch] += (0.20 - 0.07 * Math.max(0, Math.sin(breathe * TAU * 7)) * sm(0.2, 0.5, Math.sin(breathe * TAU * 1.5 + 1))) * k; if (k > 0.3) for (const i of [0, 1] as const) if (h.free(i)) paw(h, i, 'at_hug', i ? -0.045 : 0.045, -0.07, 0.03, sm(0.3, 0.8, k), false, 1, [0, -0.6, 0.8, 0, -0.8, -0.6]); }
/** Why not: to the water · one long blink · the thing lifted · a look round · back to the work. */
function reason(name: string, k: number, u: number, s: Snap, c: Chan) {
  if (name === 'hungry') c[B.headYaw] += sea(s, k);
  else if (name === 'sleepy') { c[B.lids] = Math.max(c[B.lids], plateau(u, 0.1, 0.3, 0.6, 0.85)); c[B.neckPitch] += 0.2 * k; }
  else if (name === 'full-hands') { c[B.chestPitch] -= 0.14 * k; c[B.headPitch] += 0.2 * k; }
  else if (name === 'not-seen') c[B.headYaw] += 0.8 * Math.sin(u * TAU) * k;
  else c[B.headPitch] += 0.35 * k;
}
/** One paw stretched toward a place, as far as it goes. */
function reachToward(h: Hands, at: V3, k: number) {
  const side = (wrap(Math.atan2(at.x - gx, at.z - gz) - head) >= 0 ? 0 : 1) as 0 | 1, y = clamp(wrap(Math.atan2(at.x - gx, at.z - gz) - head), -1.2, 1.2); paw(h, side, 'at_hug', (side ? -0.055 : 0.055) + 0.06 * Math.sin(y), 0.045, 0.045, k, false, 1, [side ? -Math.sin(y) : Math.sin(y), 0.25, 0.9, 0, -0.95, 0.25]);
}
/** Its underside lies on the sand, never in it: what would go in lifts the forehand about the hips. Each: joint, how thick below it (m). */
let sunk = 0, mine = 0; const J0 = (r: Rig) => r.joints.JHip;   // (how far the body was let down after all this, for its feet to reach the ground)
const BELOW = [['JNeck', 0.178], ['JHead', 0.115], ['JChest', 0.165]] as const;
function bed(r: Rig, us: number) {
  const root = (r as { root?: THREE.Object3D }).root; if (!root || afloat > 0.99 || us > 0.9) return; root.updateMatrixWorld(true); const top = nodeOf(r.joints.JHip); top.getWorldPosition(_s); let most = 0;
  for (const [n, d] of BELOW) { nodeOf(r.joints[n]).getWorldPosition(_t); const in_ = d + sunk - (_t.y - gy), far = Math.hypot(_t.x - _s.x, _t.z - _s.z); if (in_ > -0.03 && far > 0.1) most = Math.max(most, (in_ > 0.03 ? in_ : (in_ + 0.03) ** 2 / 0.12) / far); }
  if (most > 0) top.quaternion.premultiply(_q.setFromAxisAngle(_a.set(1, 0, 0), -most * (1 - us) * (1 - afloat)));
}
/** The loose ends of its kelp hang by their weight, wherever down is, and stream behind it in the water. */
const down = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), OUT = new THREE.Vector3(0.62, -0.75, 0.22).normalize(), m4 = new THREE.Matrix4(), ends = [{ x: 0, v: 0 }, { x: 0, v: 0 }] as Spring[];
function hang(r: Rig, c: Chan) {
  const top = nodeOf(r.joints.JHip); _q.identity(); for (const n of ['JNeck', 'JChest', 'JWaist']) { if (r.joints[n]) _q.premultiply(nodeOf(r.joints[n]).quaternion); } _q.premultiply(top.quaternion).invert(); down.set(0, -1, 0).applyQuaternion(_q);
  for (let i = 0; i < 2; i++) {
    const j = r.joints[i ? 'JScarf2' : 'JScarf1']; if (!j) continue; Z.copy(down).multiplyScalar(1 + 0.9 * clamp(down.y)); Z.z -= afloat * 0.5 + (i ? 0.35 : 0.55); const d = Z.dot(OUT), sw = spring(ends[i], c[I.scarf] + 0.25 * noise(breathe * 0.7 + i, 40), 0.12 + 0.05 * i, dt); Z.addScaledVector(OUT, Math.max(0, 0.16 + i * 0.12 - d)); Z.x += (i ? 0.25 : 0) + sw * 0.35; Z.normalize(); if (afloat < 0.99) { // (on the ground they lie on it)
      nodeOf(j).getWorldPosition(_t); const most = clamp((_t.y - gy - 0.02) / 0.17, -0.2, 1), dn = Z.dot(down); if (dn > most) { Z.addScaledVector(down, -dn); if (Z.lengthSq() < 0.02) Z.set(0.3 - 0.6 * i, 0, -1).addScaledVector(down, -Z.dot(down)); Z.normalize().multiplyScalar(Math.sqrt(1 - most * most)).addScaledVector(down, most); } } Z.negate(); X.crossVectors(OUT, Z).normalize(); Y.crossVectors(Z, X); const o = nodeOf(j).quaternion.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); if (!jump && tied[i].w < 2) { _r.copy(o); o.copy(tied[i]).rotateTowards(_r, 24 * dt); } tied[i].copy(o);   // (wet kelp does not whip)
  }
}
const tied = [0, 1].map(() => new THREE.Quaternion(0, 0, 0, 9));
/** For the parts that play deeds: one of its own by name, u 0..1. */
/** How far it sits up as drawn: 0 on all fours, long upon the ground .. 1 upright. */
export const rakkoUp = () => Math.min(1, Math.max(0, upNow));
export function rakkoDeed(name: string, u: number, s: Snap, c: Chan, h: Hands) { hands = h; DEEDS.find((d) => d.name === name)?.play(u, s, c); }
