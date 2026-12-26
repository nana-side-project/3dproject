// Kamemaru, the green turtle: how he moves, carries, breathes and answers (docs/proposals/look-acting/DESIGN.md 2.4, 4.5).
// One thing at a time, all the way to its end. The neck does the acting, how high and how long; the face stays as it is, only
// the lids move. Everything here is read from the Snap; what looks like chance is hk() of the spell or of the clock's slots.
//
// Frames: +x his left, +z ahead, y up. The neck's channels are given in the frame of the BODY, not of the joint before:
// headPitch, headYaw + neckYaw, headRoll + neckRoll are where the head truly points, however the neck is bent. neckPitch raises
// (-) or lowers (+) the neck and leaves the head level; neckUp, neckDown do the same as shares of what he can.
// Flippers: up (+), back (+), twist (+: the leading edge down); 0 = standing, blades flat on the sand.
import { built, deedOf, someone } from './deeds';
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Deed, type Ev, type Gesture, type Ground, type Hands, type Host, type Rig, type Snap, type Tint, type V3, type Work } from './types';
import { nodeOf, type Body } from './rig';
import { quietly } from '../../render/model-file';
import { TAU, bouncy, clamp, frameOf, hk, lerp, noise, sm, sm5, wrap, type Spring } from './math';

/* ---------- his own channels, after the shared ones ---------- */
const OWN = ['neckUp', 'neckDown', 'neckOut', 'throat', 'lead', 'heaveY', 'heavePitch',
  'flBackL', 'flBackR', 'flUpL', 'flUpR', 'flTwistL', 'flTwistR', 'wristUpL', 'wristUpR', 'tipUpL', 'tipUpR',
  'hindBackL', 'hindBackR', 'hindUpL', 'hindUpR', 'hindFanL', 'hindFanR', 'tail', 'tilt', 'sproutX', 'sproutZ', 'smile'] as const;
const K = Object.fromEntries(OWN.map((n, i) => [n, BASE.length + i])) as Readonly<Record<typeof OWN[number], number>>;
const N = CH.neckYaw, HP = CH.headPitch, HR = CH.headRoll;

/** A slow rise, a hold, a slow end: 0..1..0. */
const swell = (t: number, a: number, b: number, c: number, d: number) => sm(a, b, t) * (1 - sm(c, d, t));
/** One slow blink that begins at t0: 1.1 s. */
const blink = (t: number, t0: number) => swell(t, t0, t0 + 0.35, t0 + 0.6, t0 + 1.1);
/** Slots of `len` seconds, each with a seed of its own: which one, and how far into it (s). */
const slot = { n: 0, u: 0 };
const inSlot = (t: number, len: number) => { slot.n = Math.floor(t / len); slot.u = t - slot.n * len; return slot; };

/* ---------- the crawl ---------- */
// Green turtles go with both sides at once (their tracks show the flipper marks side by side, a loggerhead's by turns). The
// flippers press, the body heaves forward and drops; then it lies still while they reach ahead. The island moves him evenly, so
// the shell runs ahead of that point and falls back to it: `lead`. CYCLE is as long as his flippers can hold one place of sand.
const CYCLE = 0.34, AHEAD = 0.07, PUSH0 = 0.05, PUSH1 = 0.55;
const leadAt = (ph: number) => CYCLE * (sm(PUSH0, PUSH1, ph) - ph) - 0.2 * CYCLE - AHEAD;
/** The hind paddles press with them, over the middle of the push (they are too short for all of it), and swing ahead after: back (+) 0 .. */
const HIND = 0.128, hindAt = (ph: number) => { const x = CYCLE * sm(PUSH0, PUSH1, ph); return ph < PUSH1 ? Math.asin(clamp((x - CYCLE / 2) / HIND, -0.62, 0.62)) : lerp(0.67, -0.67, sm(PUSH1 + 0.03, 0.97, ph)); };
const hindUp = (ph: number) => { const x = Math.abs(CYCLE * sm(PUSH0, PUSH1, ph) - CYCLE / 2) - 0.62 * HIND; return ph < PUSH1 ? 0.16 * sm(0, 0.05, x) : 0.16 + 0.12 * swell(ph, PUSH1, 0.7, 0.8, 0.99); };

/* ---------- the swimming stroke: down 20%, in under him 19, back 19, up 28, rest 14 (survey-animals.md [13]) ---------- */
interface Key { at: number; up: number; back: number; twist: number }
const STROKE: readonly Key[] = [{ at: 0, up: 0.74, back: -0.3, twist: 0 }, { at: 0.2, up: -0.66, back: -0.05, twist: 0.42 }, { at: 0.39, up: -0.4, back: 0.5, twist: 0.12 }, { at: 0.58, up: 0.12, back: 0.9, twist: -0.12 }, { at: 0.86, up: 0.7, back: 0.05, twist: -0.42 }, { at: 1, up: 0.74, back: -0.3, twist: 0 }];
const st = { up: 0, back: 0, twist: 0 };
function stroke(ph: number, o = st) {
  ph -= Math.floor(ph); let i = 0; while (i < STROKE.length - 2 && ph >= STROKE[i + 1].at) i++;
  const a = STROKE[i], b = STROKE[i + 1], w = b.at - a.at, u = (ph - a.at) / w, z = STROKE[i === 0 ? STROKE.length - 2 : i - 1], y = STROKE[i === STROKE.length - 2 ? 1 : i + 2], wz = i === 0 ? 1 - z.at : a.at - z.at, wy = i === STROKE.length - 2 ? y.at : y.at - b.at;
  const h = (p0: number, p1: number, pz: number, py: number) => { const m0 = 0.5 * ((p1 - p0) / w + (p0 - pz) / wz) * w, m1 = 0.5 * ((py - p1) / wy + (p1 - p0) / w) * w, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * m1; };
  o.up = h(a.up, b.up, z.up, y.up); o.back = h(a.back, b.back, z.back, y.back); o.twist = h(a.twist, b.twist, z.twist, y.twist); return o;
}
/** Both fore-flippers alike; the far parts come after the near ones, bending against the water. */
const lag = { up: 0, back: 0, twist: 0 };
function beat(c: Chan, ph: number, size: number, mid: number) {
  stroke(ph); const up = mid + (st.up - 0.27) * size, back = st.back * size + 0.12 * (1 - size), tw = st.twist * size; stroke(ph - 0.075, lag); const bend = clamp((lag.up - st.up) * 0.75 * size, -0.45, 0.45);
  for (const s of [0, 1]) { c[K.flUpL + s] += up; c[K.flBackL + s] += back; c[K.flTwistL + s] += tw; c[K.wristUpL + s] += -0.3 + bend; c[K.tipUpL + s] += -0.12 + bend * 0.7; }
}
/** Held out like wings, steady: gliding, resting afloat. */
function wings(c: Chan, k: number, up: number, back: number) { for (const s of [0, 1]) { c[K.flUpL + s] += up * k; c[K.flBackL + s] += back * k; c[K.wristUpL + s] -= 0.3 * k; c[K.tipUpL + s] -= 0.12 * k; } }

/* ---------- what he keeps between updates: the drawing's own, never read by the island ---------- */
interface Mem { stroke: number; lead: number; amp: number; was: number; speed: number; afloat: number; gx: Spring; gz: Spring; v: number; deck: number; pitch: number; roll: number; head: number; pushed: number; run: number; feet: V3[]; up: V3[]; air: number[]; dry: boolean; side: number; dt: number }
const M: Mem = { stroke: 0, lead: 0, amp: 0, was: 0, speed: 0, afloat: 0, gx: { x: 0, v: 0 }, gz: { x: 0, v: 0 }, v: 0, deck: 0, pitch: 0, roll: 0, head: 0, pushed: 0, run: 0, feet: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], up: [{ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }], air: [0, 0], dry: true, side: 1, dt: 0.016 };
const resetMem = () => { M.stroke = M.lead = M.amp = M.was = M.speed = M.afloat = M.v = M.pitch = M.roll = M.run = 0; M.gx.x = M.gx.v = M.gz.x = M.gz.v = 0; lidTurn.held = -1; };

/* ---------- the breath of a dive (46 s: up 14, at the top 18, down 12; the island moves him, R:3846) ---------- */
export const UP = 14, TOP = 18, DOWN = 12, BREATH = UP + TOP + DOWN + 2;
/** Seconds into the breath (a little before it: negative), or -99 when none is near. */
export function breathOf(s: Snap): number {
  if (s.kind === 'breathe') return s.t;                                      // (a scene of its own)
  if (!s.wet || s.kind !== 'graze' && s.kind !== 'sleep') return -99;
  const per = s.kind === 'sleep' ? 2400 : 420, b = s.t % per - (per - BREATH); return b > -3 ? b : -99;
}
/** Ashore: one breath in every slot of 100 s, at no even time. 0..1 how far his head is up for it; `side` which way it leans. */
function shoreBreath(s: Snap, c: Chan, lying: boolean) {
  const q = inSlot(s.now + 40, lying ? 170 : 110), at = (lying ? 30 : 20) + hk(11, q.n) * (lying ? 110 : 60), t = q.u - at, side = hk(12, q.n) < 0.5 ? -1 : 1;
  if (t < 0 || t > 6.5) return 0; const k = swell(t, 0, 1.7, 3.1, 6.2);
  c[K.neckUp] += (lying ? 0.4 : 0.28) * k; c[K.neckDown] *= 1 - k; c[HP] -= 0.3 * k; c[HR] += 0.12 * side * k; c[N] += 0.18 * side * k; c[K.throat] += swell(t, 1.2, 1.8, 2.6, 3.8); return k;
}

/* ---------- the thing he finds: from the sand over his head to the notch behind it ---------- */
// The thing is a ball of radius r for this. It lies in the notch between the back of his head and the slope of the shell, and
// comes there (and leaves again) rolling over the head: always on him, whatever the neck does. q: 0 at the snout, 1 in the notch.
const NOTCH = { y: 0.115, z: 0.45, ny: 0.8, nz: 0.6 }, HEAD_R = 0.134, FRONT = 1.75;
const ROUND: readonly (readonly [string, number])[] = [['JNeckB', 0.07], ['JNeckC', 0.068], ['JHead', HEAD_R - 0.004]];
/** How big around the thing is that he carries (m), by the island's list of what the sea brings (residents.ts DRIFT). */
export const FIND_R: readonly number[] = [0.12, 0.085, 0.05, 0.036];
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
let rolled = 0, turned = 0;   // (rad: how far it has rolled over his head, from the snout backward; pushed along before that, forward)
/** How it has turned by rolling, from how it lay: round the line across him. Before the turn it has of its own. */
export function rolls(out: THREE.Quaternion) { return out.setFromAxisAngle(_e2.set(Math.cos(M.head), 0, -Math.sin(M.head)), turned - rolled * (1 - held.lies)); }
const _e2 = new THREE.Vector3();
/** Its middle in the world, q of the way from the snout to the notch. The joints must be up to date. */
export function onHim(rig: Rig, q: number, r: number, out: THREE.Vector3) {
  const shell = nodeOf(rig.joints.JBody), top = nodeOf(rig.joints.JNeck), head = nodeOf(rig.joints.JHead).getWorldPosition(_a);
  // (in the notch: out of the shell, the neck and the head, whichever way they are just now)
  shell.localToWorld(out.set(0, NOTCH.y + NOTCH.ny * r, NOTCH.z + NOTCH.nz * r));
  // (and down by its weight until it lies on them: with the neck low a fixed place would leave it in the air)
  for (let k = 0; k < 16; k++) {
    if (k < 13) out.y -= 0.016;
    shell.worldToLocal(_b.copy(out)); _b.x *= 0.6; _b.y -= 0.03; const e = Math.sqrt((_b.x / (0.4 + r)) ** 2 + (_b.y / (0.262 + r)) ** 2 + (_b.z / (0.475 + r)) ** 2); if (e < 1 && e > 0.2) _b.multiplyScalar(1 / e); _b.y += 0.03; out.copy(shell.localToWorld(_b));
    for (const [n, R] of ROUND) { const o = top.getObjectByName(n); if (!o) continue; o.getWorldPosition(_p); _b.subVectors(out, _p); const d = _b.length(); if (d < R + r && d > 1e-5) out.addScaledVector(_b, (R + r - d) / d); }
  }
  if (q > 0.999) { shell.getWorldQuaternion(_q); _n.set(0, 0, 1).applyQuaternion(_q); _n.y = 0; _n.normalize(); _b.subVectors(out, head); rolled = (HEAD_R + r) / r * (FRONT - Math.atan2(_b.dot(_n), _b.y)); return out; }
  // (on its way: round the head from behind over the top to the snout, in the upright plane he looks along)
  _n.set(0, 0, 1).applyQuaternion(shell.getWorldQuaternion(_q)); _n.y = 0; _n.normalize(); _b.subVectors(out, head); const back = Math.atan2(_b.dot(_n), _b.y), far = _b.length(), th = lerp(FRONT, back, q), rho = lerp(HEAD_R + r, far, sm(0.35, 1, q)), side = _b.addScaledVector(_n, -_b.dot(_n)); side.y = 0; rolled = (HEAD_R + r) / r * (FRONT - th);
  out.copy(head).addScaledVector(_n, Math.sin(th) * rho).addScaledVector(side, sm(0.5, 1, q)); out.y += Math.cos(th) * rho; return out;
}
/** Shares of the way over `find` (6 s) and `shelve` (4 s), for the thing: where it is and how far. */
export interface Held { lies: number; q: number; push: number; put: number }
const held: Held = { lies: 0, q: 1, push: 0, put: 0 };
export function heldOf(s: Snap): Held | null {
  const u = s.p * 6, v = s.p * 4;
  if (s.kind === 'find' && s.arrived) { held.push = 0; held.lies = 1 - sm(3.1, 3.5, u); held.q = 0.36 * sm(3.15, 3.75, u) + 0.64 * sm5(3.5, 5, u) - 0.09 * Math.max(0, Math.sin((u - 4.9) / 0.55 * Math.PI)) * (u > 4.9 ? Math.max(0, 1 - (u - 4.9) / 1.1) : 0); held.put = 0; }
  else if (s.kind === 'shelve' && s.arrived) { held.push = 0; held.lies = 0; held.q = lerp(1, 0.12, sm5(1.1, 2.2, v)); held.put = sm(1.8, 2.3, v); held.push = sm(2.9, 3.3, v); }
  else if (s.holding) { held.lies = held.push = held.put = 0; held.q = 1 - 0.025 * clamp(M.amp) * (0.5 - 0.5 * Math.cos(M.run * 5.2)); } else return null;   // (it rocks in its hollow at each pull)
  return held;
}

const _lie = new THREE.Vector3();
/** The middle of the thing he finds, carries or shelves, in the world, for whoever draws it; false: nothing of his. After the joints are set. */
export function thingAt(rig: Rig, s: Snap, w: Work | null, host: Host, out: THREE.Vector3): boolean {
  const h = heldOf(s); if (!h) return false; const r = FIND_R[Math.max(0, s.findKind)] ?? 0.1; onHim(rig, h.q, r, out);
  const fx = Math.sin(M.head), fz = Math.cos(M.head), nose = nodeOf(rig.marks.at_nose).getWorldPosition(_n);
  if (s.t < 0.5) { M.pushed = 0; if (s.kind === 'find') turned = 0; } const was = M.pushed;
  if (h.lies > 0) { const hd = nodeOf(rig.joints.JHead).getWorldPosition(_p), ahead = (hd.x - s.tx) * fx + (hd.z - s.tz) * fz + Math.sqrt(Math.max(0, (HEAD_R + r) ** 2 - (hd.y - s.y - r) ** 2));   // (the snout, or the round of the head: it never goes into the thing)
    M.pushed = Math.max(M.pushed, clamp(Math.max(ahead, (nose.x - s.tx) * fx + (nose.z - s.tz) * fz + Math.sqrt(Math.max(0, r * r - (nose.y - s.y - r) ** 2))), 0, 0.3)); turned += (M.pushed - was) / r; const x = s.tx + fx * M.pushed, z = s.tz + fz * M.pushed; out.lerp(_lie.set(x, host.ground(x, z) + r, z), h.lies); }
  out.y = Math.max(out.y, host.ground(out.x, out.z) + r);
  // (on the board it stops at the near edge; the snout pushes it to its place)
  if (h.put > 0 && w) { const y = w.at.y + r, at = clamp((nose.x - w.at.x) * fx + (nose.z - w.at.z) * fz + Math.sqrt(Math.max(0, r * r - (nose.y - y) ** 2)), -0.08, 0); M.pushed = Math.max(h.put < 1 ? -0.08 : M.pushed, at); const k = lerp(h.put < 1 ? -0.08 : M.pushed, 0, h.push); out.lerp(_lie.set(w.at.x + fx * k, y, w.at.z + fz * k), h.put);
    // (over the near edge of the board it rolls, never through it)
    const e = -0.15 - ((out.x - w.at.x) * fx + (out.z - w.at.z) * fz); if (e < r) out.y = Math.max(out.y, w.at.y + (e < 0 ? r : Math.sqrt(r * r - e * e))); }
  return true;
}

/* ---------- where his blades lie ---------- */
// The shared part gives the clock of the stroke; when a blade is down and where it lies he works out himself. It is put where
// the arm can use it for the whole stroke, however he turns and goes meanwhile (in a turn he goes half sideways), it stays where
// it lies, and when the arm runs out before the stroke does it is lifted at once, not dragged. All in the shell's own frame:
// out to its side and forward of its shoulder.
interface Blade { x: number; y: number; z: number; o: number; f: number; v: number; down: boolean; used: boolean; ready: boolean }
const blade = (): Blade => ({ x: 0, y: 0, z: 0, o: 0, f: 0, v: 1, down: true, used: true, ready: false }), BLADES = [blade(), blade()], SHOULDER = { x: 0.28, z: 0.22 }, REST = { o: 0.22, f: -0.075 }, NEAR = 0.215, FAR = 0.255, DUTY = 0.6, WIDE = 0.37, _flat = { x: 0, y: 1, z: 0 };
/** Which fore-flippers bear on the sand now: left, right. */
export const planted = [true, true];
let turnWas = 0, headWas = 0, phWas = 0;
const within = (o: number, f: number, k: 0 | 1) => { const r = Math.hypot(o, f), q = r > FAR ? FAR / r : r < NEAR ? NEAR / r : 1; return (k ? f : o) * q; };
let leftTo = 0;   // (how far the shell will still creep up to a shelf while he stands)
function plant(g: Ground, s: Snap, dt: number) {
  leftTo = Math.max(0, g.toWork);
  if (s.jump) { headWas = g.head; turnWas = 0; } const d = Math.atan2(Math.sin(g.head - headWas), Math.cos(g.head - headWas)) / dt; headWas = g.head; turnWas += (d - turnWas) * (1 - Math.exp(-dt / 0.1));
  const cs = Math.cos(g.head), sn = Math.sin(g.head), ph = g.walk.phase, going = s.speed > 0.022, half = 0.5 * DUTY * CYCLE / Math.max(0.05, Math.min(Math.hypot(s.speed, turnWas * WIDE), 0.374)), th = s.head - g.head, shelf = s.kind === 'shelve' && s.arrived && s.t < 6, RO = shelf ? 0.17 : REST.o, RF = shelf ? clamp(leftTo * 0.75, 0, 0.13) : REST.f, new_ = ph < phWas; phWas = ph;
  for (const q of [0, 1]) {
    const m = q ? -1 : 1, F = g.walk.feet.find((i) => i.name === (q ? 'fr' : 'fl')) as { p: V3; to?: V3; n?: V3; down: boolean } | undefined; if (!F) continue; const at = F.down || !F.to ? F.p : F.to;
    const B = BLADES[q], a = M.feet[q], n = M.up[q], bx = m * SHOULDER.x, bz = SHOULDER.z + M.lead, sx = g.x + bx * cs + bz * sn, sz = g.z - bx * sn + bz * cs;
    if (!B.ready || s.jump) { B.ready = true; B.down = true; B.v = 1; B.used = ph >= DUTY; B.x = sx + m * REST.o * cs + REST.f * sn; B.z = sz - m * REST.o * sn + REST.f * cs; }
    if (new_ || ph < DUTY) B.used = false;
    if (B.down) {
      const dx = B.x - sx, dz = B.z - sz; B.o = (dx * cs - dz * sn) * m; B.f = dx * sn + dz * cs; const r = Math.hypot(B.o, B.f), other = BLADES[1 - q];
      // (going: at the end of the stroke, or when the arm runs out. Standing: when it lies badly, one after the other)
      if (going ? ph >= DUTY && !B.used || ph > 0.2 && (missed[q] > 0.001 || r < 0.178 || B.o < 0.12) : other.down && (s.arrived || Math.abs(turnWas) > 0.1) && (Math.hypot(B.o - RO, B.f - RF) > (shelf ? 0.03 : Math.abs(turnWas) > 0.1 ? 0.06 : 0.09) || missed[q] > 0.02) && !(shelf && s.t > 0.9)) { B.down = false; B.v = 0; if (ph >= DUTY) B.used = true; }
    }
    if (!B.down) {
      // where it will land, seen from the shell as it will lie then: so that half a stroke later it is right beside the shoulder
      let o = RO, f = RF, rate = dt / (shelf ? 0.35 : 0.5 - 0.14 * Math.min(1, Math.abs(turnWas) / 0.6));   // (at a shelf: in under the shoulders, to push himself up)
      if (!going && !shelf && Math.abs(turnWas) > 0.05) { const w = clamp(turnWas, -0.8, 0.8) * 0.35, X = SHOULDER.x + RO, Z = SHOULDER.z + RF, c1 = Math.cos(w), s1 = Math.sin(w) * m; o = Math.max(0.17, X * c1 + Z * s1 - SHOULDER.x); f = Z * c1 - X * s1 - SHOULDER.z; }   // (turning on the spot: set down ahead of the turn)
      if (going) {
        const vo = Math.sin(th) * s.speed * m, vf = Math.cos(th) * s.speed, w = turnWas * half, X = (SHOULDER.x + 0.205), Z = SHOULDER.z + 0.05, c1 = Math.cos(w), s1 = Math.sin(w) * m;
        o = X * c1 + Z * s1 + vo * half - SHOULDER.x; f = Z * c1 - X * s1 + vf * half - SHOULDER.z; o = Math.max(0.185, o); f = clamp(f, -0.1, 0.17); const o1 = within(o, f, 0); f = within(o, f, 1); o = o1;
        const left = ph >= DUTY ? 1 - ph : 1 - ph + 0; rate = Math.max(0, 1 - B.v) * Math.min(1, dt * Math.min(Math.hypot(s.speed, turnWas * WIDE), 0.374) / CYCLE / Math.max(1e-3, left)); if (new_) rate = 1;
      }
      const k = B.v >= 1 ? 1 : clamp((sm(0, 1, B.v + rate) - sm(0, 1, B.v)) / Math.max(1e-3, 1 - sm(0, 1, B.v))); B.v = Math.min(1, B.v + rate); if (B.v > 0.999) B.v = 1; B.o += (o - B.o) * (B.v >= 1 ? 1 : k); B.f += (f - B.f) * (B.v >= 1 ? 1 : k);
      const out = B.v < 1 ? swell(B.v, 0.05, 0.5, 0.5, 0.95) * 0.05 : 0, lx = m * (B.o + out); B.x = sx + lx * cs + B.f * sn; B.z = sz - lx * sn + B.f * cs; if (B.v >= 1) B.down = true;
    }
    const t = F.n ?? _flat; a.x = B.x; a.z = B.z; const y = at.y - (t.x * (B.x - at.x) + t.z * (B.z - at.z)) / Math.max(0.3, t.y); if (B.down && (B.v >= 1 || s.jump)) { if (B.v !== 2) { B.y = y; B.v = 2; } } a.y = B.down ? B.y : lerp(B.y, y, sm(0.1, 0.8, B.v)); if (F.n) { n.x = t.x; n.y = t.y; n.z = t.z; }
    const high = B.down ? 0 : swell(B.v, 0, 0.35, 0.5, 1); a.y += 0.055 * high; M.air[q] = high; planted[q] = B.down;
  }
}

/* ---------- the character ---------- */
const STEP = 0.72;
const relYaw = (s: Snap, p: V3 | null, most: number) => p ? clamp(wrap(Math.atan2(p.x - s.x, p.z - s.z) - s.head), -most, most) : 0;
const looksUp = (s: Snap, p: V3 | null, eye: number) => p ? clamp(-Math.atan2(p.y - s.y - eye, Math.max(0.3, Math.hypot(p.x - s.x, p.z - s.z))), -0.6, 0.6) : 0;

/** Standing, or lying in the shallows: the neck a little up, a glance now and then held long, weight pressed into one flipper. */
function stand(s: Snap, c: Chan) {
  c[K.neckUp] += 0.24 + 0.05 * noise(s.now / 7, 3); if (!s.look) { c[N] += 0.28 * lookAbout(s, 13, 21); }
  const w = noise(s.now / 11, 5); c[CH.bodyRoll] += 0.018 * w; c[CH.bodyYaw] += 0.02 * noise(s.now / 17, 6);
}
/** Where he looks when nothing calls: a new place every `len` s or so, gone to slowly, held: -1..1. */
function lookAbout(s: Snap, len: number, seed: number) { const q = inSlot(s.now + seed * 7, len), t0 = len * 0.35 * hk(seed, q.n), a = hk(seed + 1, q.n - 1) * 2 - 1, b = hk(seed + 1, q.n) * 2 - 1; return lerp(a, b, sm(t0, t0 + 2.2, q.u)); }

function lie(c: Chan, k: number) { c[K.neckDown] += k; c[K.neckOut] += 0.4 * k; }
const quietLegs = (c: Chan) => { c[CH.fore] = 0; };

function bask(s: Snap, c: Chan) {
  // contented: neck long on the sand, eyes shut, hind paddles fanned out wide
  quietLegs(c); const k = sm(0, 5, s.t); lie(c, 0.8 * k); c[K.neckOut] += 0.85 * k; c[HP] -= 0.16 * k; c[N] += 0.22 * k * (hk(31, Math.floor(s.t / 140)) < 0.5 ? 1 : -1) * sm(0, 3, s.t % 140);
  for (const q of [0, 1]) { c[K.hindBackL + q] -= 0.85 * k; c[K.hindFanL + q] -= 0.4 * k; c[K.flBackL + q] -= 0.72 * k; c[K.wristUpL + q] += 0.05 * k; } c[CH.lids] = Math.max(c[CH.lids], sm(4, 6.5, s.t)); c[K.smile] += k; shoreBreath(s, c, true);
}
function starving(s: Snap, c: Chan) {
  // no strength: the neck half out and low, now and then up a little and down again; eyes open; stopped in the middle of a stroke
  quietLegs(c); const k = sm(0, 3, s.t), q = inSlot(s.t, 15), t = q.u - 3 - 6 * hk(41, q.n), up = swell(t, 0, 1.4, 2.2, 4.2);
  c[K.neckDown] += 0.8 * k * (1 - up); c[K.neckUp] += 0.55 * up; c[K.neckOut] += 0.2 * k; c[K.flBackL] += 0.95 * k; c[K.flBackR] -= 0.15 * k; c[CH.bodyRoll] += 0.06 * k; c[HR] -= 0.1 * k * (1 - up); c[N] += 0.3 * k * (1 - 0.6 * up); c[K.hindBackL] += 0.35 * k; c[K.hindBackR] += 0.1 * k;
  const b = inSlot(s.t, 7); c[CH.lids] = Math.max(c[CH.lids], blink(b.u, 1 + 4 * hk(42, b.n)) * 0.95);
}
function asleep(s: Snap, c: Chan, bottom: number, afloat: number) {
  // first the lids, then the neck in three steps; the flippers along the shell; the head to one side
  quietLegs(c); const t = s.t, k = (sm(3, 5, t) + sm(6, 8, t) + sm(9, 11.5, t)) / 3, a = Math.floor(s.now / 900), side = hk(51, a) < 0.5 ? 1 : -1;
  c[CH.lids] = Math.max(c[CH.lids], sm(0.5, 3, t)); lie(c, k * (1 - 0.8 * afloat)); c[K.neckOut] -= 0.95 * k * (1 - afloat); c[N] += 0.78 * side * k; c[HR] += 0.12 * side * k;   // (drawn in close to the shell, laid to one side)
 
  for (const q of [0, 1]) { c[K.flBackL + q] += 0.92 * k; c[K.hindBackL + q] += 0.4 * k; } wings(c, afloat * k, 0.2, -0.5);
  if (!s.wet) shoreBreath(s, c, true); else void bottom;
}
function graze(s: Snap, c: Chan) {
  // a mouthful: looks to the next tuft, neck down, two to four tugs sideways, head up, swallows with a stretch of the neck
  quietLegs(c); const len = 7.6, q = inSlot(s.t, len), n = q.n, u = q.u, at = (hk(61, n) * 2 - 1) * 0.55, was = (hk(61, n - 1) * 2 - 1) * 0.55, tugs = 2 + Math.floor(hk(62, n) * 3), end = 2.5 + tugs * 0.62, down = swell(u, 0.9, 2.2, end, end + 1), t = u - 2.5, on = t > 0 && t < tugs * 0.62 ? 1 : 0;
  c[N] += lerp(was, at, sm(0, 1.3, u)); c[K.neckDown] += 0.62 * down; c[K.neckUp] += 0.32 * (1 - down); c[HP] += 0.75 * down; c[K.neckOut] += 0.1 * down; c[CH.bodyPitch] += 0.03 + 0.15 * down; c[CH.bodyY] += 0.012 + 0.055 * down;   // (tipped onto his front, the tail end light)
  if (on) { const w = Math.sin(Math.PI * (t / 0.62 % 1)), d = Math.floor(t / 0.62) % 2 ? 1 : -1; c[N] += 0.24 * w * d; c[HR] += 0.3 * w * d; c[K.neckOut] -= 0.9 * w; c[HP] -= 0.3 * w; c[CH.bodyPitch] -= 0.03 * w; }
  const sw = swell(u, end + 1, end + 1.6, end + 1.9, end + 2.9); c[K.throat] += sw; c[K.neckOut] += 0.35 * sw; c[HP] -= 0.12 * sw;
  // one flipper steadies him on the bottom, the other sweeps the sand a little
  const f = hk(63, Math.floor(n / 3)) < 0.5 ? 0 : 1; c[K.flBackL + f] -= 0.2; c[K.flUpL + 1 - f] += 0.1 * swell(u, 0.6, 1.6, 3, 4.5); c[K.flBackL + 1 - f] += 0.3 * swell(u, 0.6, 2, 3, 5.5);
  // every fifth or so he turns slowly to another part of the bed
  const m = Math.floor(n / 5), dir = (i: number) => (hk(64, i) * 2 - 1) * 0.35; c[CH.bodyYaw] += lerp(dir(m - 1), dir(m), sm(0, 6, s.t - m * 5 * len));
}
function rises(s: Snap, c: Chan, b: number) {
  // up 14 s: looks to the light, presses off, three strokes, a glide; 18 s at the top: two breaths and a look round; down 12 s: tips over, glides, settles
  quietLegs(c); const off = b - 1.4, going = b < UP ? sm(0.4, 3, b) * (1 - sm(UP - 2.5, UP, b)) : 0, down = swell(b, UP + TOP - 1, UP + TOP + 1.6, BREATH - 6, BREATH - 2.2);
  c[CH.bodyPitch] += -0.5 * going + 0.42 * down; c[HP] += -0.3 * going + 0.2 * down; c[K.neckUp] += 0.3 * swell(b, -2.5, -0.8, UP - 2, UP) + 0.15 * down;
  if (b > 0 && off < 0) { const u = b / 1.4; for (const q of [0, 1]) { c[K.flUpL + q] += 0.5 * sm(0.15, 0.9, u); c[K.flBackL + q] -= 0.3 * u; } }
  if (off >= 0 && off < 7.2) beat(c, off / 2.4, 0.95, 0.3); else if (off >= 7.2 && b < UP) wings(c, 1, 0.3, lerp(-0.2, 0.55, sm(7.2, 9, off)));
  const top = b - UP; if (top >= 0 && top < TOP) {
    scull(s, c, 1); const one = swell(top, 0.4, 1.5, 3.2, 4.8), two = swell(top, 10.8, 12, 13.6, 15.4);
    c[K.neckUp] += 0.55 * (one + two) + 0.12; c[HP] -= 0.3 * (one + two); c[HR] += 0.1 * (one - two); c[K.throat] += swell(top, 1.5, 2, 2.6, 3.6) + swell(top, 12, 12.5, 13.1, 14.2); c[N] += 0.55 * swell(top, 5, 6.2, 7, 8.2) - 0.55 * swell(top, 7.2, 8.6, 9.6, 11);
  } else if (top >= TOP) { const k = 1 - sm(BREATH - 5, BREATH - 1.2, b); wings(c, k, 0.36, 0.3); for (const q of [0, 1]) c[K.hindUpL + q] += 0.25 * k; }
}
/** Staying in one place in the water: small slow strokes by turns, hind paddles working under him. */
function scull(s: Snap, c: Chan, k: number) {
  const a = s.now / 6.4 * TAU; for (const q of [0, 1]) { const f = a + q * 2.4; c[K.flUpL + q] += (0.3 + 0.17 * Math.sin(f)) * k; c[K.flBackL + q] += (0.05 + 0.22 * Math.sin(f - 1.4)) * k; c[K.flTwistL + q] += 0.2 * Math.cos(f) * k; c[K.wristUpL + q] += (-0.3 - 0.14 * Math.cos(f)) * k; c[K.tipUpL + q] += (-0.12 - 0.12 * Math.cos(f - 0.6)) * k; c[K.hindUpL + q] += (0.35 + 0.18 * Math.sin(a * 1.6 + q * Math.PI)) * k; c[K.hindBackL + q] += 0.15 * Math.cos(a * 1.6 + q * Math.PI) * k; }
}
function swims(s: Snap, c: Chan) {
  quietLegs(c); const go = sm(0.06, 0.28, s.speed + Math.max(0, s.rise)), sink = sm(0.05, 0.2, -s.rise), size = go * (1 - 0.85 * sink) * (s.hunger > 0.8 ? 0.8 : 1);
  if (size > 0.02) beat(c, M.stroke, size, 0.27); wings(c, go * sink, 0.12, 0.15); scull(s, c, (1 - go) * (1 - sink));
  stroke(M.stroke - 0.06, lag); c[CH.bodyY] += -0.02 * lag.up * size; c[CH.bodyPitch] += clamp(-Math.atan2(s.rise, Math.max(0.25, s.speed)), -0.5, 0.45) * 0.75 + 0.05 * (lag.up - 0.25) * size;
  // he banks into a turn, the inner hind paddle down as a rudder
  c[CH.bodyRoll] -= clamp(s.turn * 0.75, -0.45, 0.45) * go; c[N] += clamp(s.turn * 0.5, -0.4, 0.4) * go; const t = clamp(s.turn * 0.8, -0.5, 0.5) * go; c[K.hindUpL] += 0.3 - t; c[K.hindUpR] += 0.3 + t; c[K.hindBackL] += 0.35 * go; c[K.hindBackR] += 0.35 * go;
  c[K.neckOut] += 0.9 * go; c[K.neckDown] += 0.16 * go; c[HP] -= 0.05 * go; c[K.neckUp] += 0.14 * (1 - go); if (go < 0.5 && !s.look) c[N] += 0.6 * lookAbout(s, 9, 71) * (1 - go);
}
/** In water too shallow to float him: on the sand still, but it bears less and less; the tips of the flippers push. */
function shallows(s: Snap, c: Chan, k: number) {
  c[CH.fore] *= 1 - k; const w = M.run / 0.55 % 1, f = sm(0.02, 0.1, s.speed), a = Math.cos(TAU * w), up = Math.max(0, Math.sin(TAU * w));
  for (const q of [0, 1]) { c[K.flBackL + q] += (0.2 - 0.62 * a * f) * k; c[K.flUpL + q] += 0.3 * up * f * k; c[K.tipUpL + q] -= 0.25 * k; c[K.hindBackL + q] -= 0.45 * a * f * k; c[K.hindUpL + q] += 0.2 * up * f * k; } c[CH.bodyY] += 0.03 * k * (0.5 - 0.5 * a) * f; c[CH.bodyPitch] -= 0.05 * k * (0.5 - 0.5 * a) * f; c[K.neckUp] += 0.35 * k;
}
function storm(s: Snap, c: Chan) {
  // afloat, he rides it: the shell goes with the water, flippers spread and sculling, the head up only for a breath
  quietLegs(c); const r = 0.4 + 0.6 * s.rough, a = s.now; c[CH.bodyPitch] += 0.17 * r * Math.sin(a * 1.05); c[CH.bodyRoll] += 0.2 * r * Math.sin(a * 0.83 + 1); scull(s, c, 1); for (const q of [0, 1]) c[K.flBackL + q] -= 0.22;
  const b = inSlot(a, 19), t = b.u - 6 - 6 * hk(81, b.n), k = swell(t, 0, 1.4, 3, 4.6); c[K.neckUp] += 0.06 + 0.72 * k; c[HP] -= 0.3 * k + 0.17 * r * Math.sin(a * 1.05) * 0.7; c[HR] -= 0.14 * r * Math.sin(a * 0.83 + 1); c[K.throat] += swell(t, 1.2, 1.8, 2.4, 3.4); c[CH.lids] = Math.max(c[CH.lids], 0.35 * (1 - k));
}
/** How heavy the thing he found is to him, 0..1, by its true size. */
const massOf = (s: Snap) => ((FIND_R[Math.max(0, s.findKind)] ?? 0.1) / 0.12) ** 1.5;
function find(s: Snap, c: Chan) {
  const mass = massOf(s), u = s.p * 6, look = 1 - sm(1.1, 1.8, u), touch = swell(u, 1.0, 1.75, 2.75, 3.4), up = swell(u, 3.0, 3.75, 4.3, 5.2);
  c[K.neckDown] += 0.62 * swell(u, 0.2, 1, 1.2, 1.9) + 0.92 * touch; c[HP] += 0.3 * look + 0.05 * touch; c[K.neckOut] += -0.3 * swell(u, 0.4, 1.2, 1.4, 1.9) + 1.0 * sm(1.7, 2.5, u) * (1 - sm(2.9, 3.5, u));
  // the snout under it, the neck up once, the head thrown slowly back: it rolls down behind
  c[HP] += 0.25 * swell(u, 2.5, 2.8, 2.9, 3.2) - 1.0 * up; c[K.neckUp] += 0.42 * up; c[CH.bodyPitch] -= 0.05 * up;
  // (its weight comes down on the neck: he gives under it, then takes it)
  const lands = swell(u, 4.35, 4.8, 4.9, 5.7); c[K.neckDown] += 0.42 * lands; c[K.neckUp] *= 1 - 0.8 * lands; c[CH.bodyPitch] += 0.08 * lands + 0.06 * swell(u, 2.2, 2.9, 3, 3.5); c[CH.bodyPitch] -= 0.05 * swell(u, 3.1, 3.7, 4.2, 4.8);
  // (by its weight: the flippers set and the front of him pressed down before it goes; the shell leans back under the throw; it lands, and all of him goes down with it and comes up slowly)
  { const sets = swell(u, 2.1, 2.6, 2.85, 3.2) * mass, heaves = swell(u, 3.0, 3.7, 4.2, 4.6) * mass, sinks = swell(u, 4.4, 4.8, 5.0, 5.9) * mass; c[CH.bodyY] -= 0.02 * sets + 0.028 * sinks; c[CH.bodyPitch] += 0.06 * sets - 0.12 * heaves + 0.07 * sinks; c[CH.bodyY] += 0.03 * heaves; c[K.neckDown] += 0.25 * sinks; }
  const sway = u > 4.6 ? Math.sin((u - 4.6) * 7.5) * Math.exp(-(u - 4.6) * 2.2) * sm(4.6, 4.8, u) : 0; c[CH.bodyRoll] += (0.03 + 0.06 * mass) * sway; c[HR] += 0.07 * sway;
  if (u > 4.9) { c[K.neckOut] += 1.15 * sm(4.8, 5.6, u); c[K.neckUp] += 0.04; c[HP] += 0.02; } c[CH.lids] = Math.max(c[CH.lids], blink(u, 4.9));
}
function shelve(s: Snap, c: Chan) {
  const v = s.p * 4, rear = swell(v, 0.4, 1.3, 3.3, 4.2), nod = swell(v, 0.7, 1.5, 2.2, 2.9), press = swell(v, 2.3, 3.0, 3.15, 3.7);
  // the fore-flippers push the front of him up, till the notch is higher than the board; the neck lies out before it like a bridge, he nods, it rolls
  // over his head onto the board; the snout gives it the last hand's width
  c[K.heaveY] *= 1 - rear; c[K.heavePitch] *= 1 - rear; c[CH.bodyPitch] -= 0.46 * rear; c[CH.bodyY] += 0.112 * rear; c[K.neckUp] += 0.12 * (1 - rear) + 0.75 * swell(v, 3.3, 3.9, 4, 4.7); c[K.neckDown] += 0.62 * nod; c[HP] += -0.1 * rear + 0.55 * nod - 0.1 * press; c[K.neckOut] += -0.5 * (1 - swell(v, 0.9, 1.6, 3.2, 3.6)) - 0.35 * swell(v, 0.9, 1.6, 2.4, 3) + 1.15 * press; c[CH.lids] = Math.max(c[CH.lids], blink(v, 3.3));
}

export const DEEDS: readonly Deed[] = [
  { name: 'breath', outline: false, dur: 6.5, when: (s) => !s.wet || null },
  { name: 'to-sea', outline: true, dur: 11, when: (s, h) => { const o = seaNear(s, h); return o; } },
  { name: 'measures', outline: false, dur: 9, when: (s) => someone(s, 5) },
  { name: 'flat-sand', outline: false, dur: 7, when: (s) => !s.wet && s.speed < 0.02 && s.t > 4 || null },
  { name: 'wave-under', outline: true, dur: 6, when: (s) => s.wet && s.depth > 0.08 && s.depth < 0.5 || null },
  { name: 'rain', outline: true, dur: 8, when: (s) => s.rain > 0.05 && s.rain < 0.5 && !s.roofed && !s.wet || null },
  { name: 'pier', outline: true, dur: 12, when: (s, h) => built(s, h, 'post', 30, 25) },
];
const sea: V3 = { x: 0, y: 0, z: 0 };
/** The nearest water he can see from where he is: eight ways, to 24 m. */
function seaNear(s: Snap, h: Host): V3 | null { let best = 1e9; for (let i = 0; i < 8; i++) { const a = s.head + (i - 3.5) * 0.4; for (let d = 6; d <= 24; d += 6) { const x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; if (h.water(x, z) - h.ground(x, z) > 0.3 && d < best) { best = d; sea.x = x; sea.z = z; sea.y = h.water(x, z); } } } return best < 1e9 ? sea : null; }
/** A small deed, t seconds into it. */
export function deed(name: string, t: number, at: V3 | null, s: Snap, c: Chan) {
  if (name === 'breath') { const k = swell(t, 0, 1.7, 3.1, 6.2); c[K.neckUp] += 0.35 * k; c[HP] -= 0.3 * k; c[HR] += 0.12 * k; c[K.throat] += swell(t, 1.2, 1.8, 2.6, 3.8); }
  else if (name === 'to-sea' || name === 'pier') { const k = swell(t, 0, 2.4, 8, 10.8); c[K.neckUp] += 0.85 * k; c[N] += relYaw(s, at, 1.0) * k; c[CH.lids] = Math.max(c[CH.lids], blink(t, 6.6)); }
  else if (name === 'measures') { const k = swell(t, 0, 1.4, 7.4, 8.8), y = relYaw(s, at, 1.0); c[N] += y * k; c[K.neckUp] += lerp(0.1, 0.9, sm(1.6, 6, t)) * k; c[HP] += lerp(0.3, -0.12, sm(1.6, 6, t)) * k; c[CH.lids] = Math.max(c[CH.lids], blink(t, 6.9)); }
  else if (name === 'flat-sand') { const k = swell(t, 0.4, 1.2, 5.6, 6.8); c[CH.fore] *= 1 - k; c[K.flBackL] += k * (0.38 * Math.sin((t - 1.2) * TAU / 2.2) * swell(t, 1, 1.6, 5, 5.8)); c[K.flUpL] += k * 0.12 * Math.max(0, Math.cos((t - 1.2) * TAU / 2.2)); c[N] += 0.4 * k; c[K.neckDown] += 0.35 * k; }
  else if (name === 'wave-under') { const k = swell(t, 0, 1.6, 2.6, 5.4); c[CH.bodyY] += 0.07 * k; c[CH.bodyPitch] += -0.13 * swell(t, 0, 1, 1.6, 2.8) + 0.1 * swell(t, 1.8, 3, 3.6, 5); c[K.neckUp] += 0.3 * k; c[CH.fore] *= 1 - k; }
  else if (name === 'rain') { const k = swell(t, 0, 2, 5.6, 7.8); c[K.neckUp] += 0.7 * k; c[HP] -= 0.55 * k; c[CH.lids] = Math.max(c[CH.lids], blink(t, 2.4), blink(t, 4.4)); }
}

export const kame: Character = {
  id: 'kame',
  timing: { delay: 0.9, half: { head: 0.45, chest: 0.6, arms: 0.3, body: 0.4 }, over: 0, hold: 1.5, pick: [0.2, 0.45, 0.55, 0.88], put: [0.15, 0.6, 0.75, 0.9], deeds: [180, 360], answer: 'exchange' },
  // (no heave of the shared kind: it swings to and fro evenly. His own is in `lead`)
  gait: { cycle: CYCLE, loaded: CYCLE, duty: 0.6, lift: 0.055, sway: 0, turnRate: 0.7, order: ['fl+fr+hl+hr'], inset: 0.9, pace: 0.22 },
  reach: { stand: { nose: STEP, shelf: 0.81 }, up: 0.6, forward: 0.8, low: 0, hands: 1, ease: 0.06 },
  limits: {}, channels: [...BASE, ...OWN], deeds: DEEDS,
  signs: [
    { row: 'Looks at you', marker: 'at_crown', from: { x: 0, y: 0.378, z: 0.585 }, to: { x: 0, y: 0.56, z: 0.46 }, heldFor: 2 },
    { row: 'Watches the sea', marker: 'at_crown', from: { x: 0, y: 0.378, z: 0.585 }, to: { x: 0, y: 0.6, z: 0.44 }, heldFor: 15 },
    { row: 'Asleep', marker: 'at_nose', from: { x: 0, y: 0.221, z: 0.75 }, to: { x: 0.2, y: 0.08, z: 0.74 }, heldFor: 60 },
  ],
  half(name) { if (/^(lead|heave|tilt)/.test(name)) return 0.025; if (/^sprout/.test(name)) return 0.02; if (/^(fl|wrist|tip|hind)/.test(name)) return 0.16; if (name === 'lids' || name === 'smile' || name === 'throat') return 0.12; return undefined; },

  work(s: Snap, host: Host): Work | null {
    if (s.kind !== 'find' && s.kind !== 'shelve') return null;
    const y = host.ground(s.tx, s.tz), shelf = s.kind === 'shelve', sl = shelf ? host.slot('shelf', Math.max(0, s.findKind)) : null, at = sl?.at ?? { x: s.tx, y: y + (shelf ? 0.55 : 0.1), z: s.tz };
    return { thing: s.kind, at, q: sl?.q ?? { x: 0, y: 0, z: 0, w: 1 }, grips: [{ p: at, along: { x: Math.cos(s.head), y: 0, z: -Math.sin(s.head) }, out: { x: 0, y: 1, z: 0 }, r: FIND_R[s.findKind] ?? 0.1, as: 'under' }], mark: null, count: 0, tool: null, stand: shelf ? 0.81 : STEP + (FIND_R[s.findKind] ?? 0.1), cap: shelf ? 1.9 : 0.35, appears: 'now' };
  },

  ground(g: Ground, s: Snap, c: Chan) {
    if (s.jump) resetMem(); const dt = M.dt = Math.max(1e-4, s.dt), w = g.walk, afloat = s.wet ? sm(0.3, 0.75, s.depth) : 0, bottom = s.wet ? s.under : 0;
    M.dry = !s.wet; M.run = (M.run + s.speed * dt) % 550; M.afloat = afloat * (1 - bottom); M.pitch = g.pitch; M.roll = g.roll; M.head = g.head;
    // the stroke goes with the way he makes: quicker with speed and going up; its clock stands still while he does
    if (s.wet) M.stroke = (M.stroke + dt * lerp(0.17, 0.3, clamp((s.speed + 1.2 * Math.max(0, s.rise)) / 0.85))) % 100;
    // (the shared part plants the feet; how a flipper goes to its place is his own: apply() below. So `feet` is never asked for)
    c[CH.feet] = 0; plant(g, s, dt);
    if (bottom > 0.8) c[CH.bodyY] -= 0.075 * sm(0.8, 1, bottom);   // (the island keeps him that much over the sand he lies on)
    c[K.tilt] = s.wet ? Math.max(1 - afloat, bottom) : 1;
    // the heave. Its size grows and goes with the ground covered, so that the shell is never drawn going back
    const ds = s.speed * dt; if (!s.wet || afloat < 0.5) { const goal = s.togo > 0.001 ? clamp(s.togo / 0.4) : s.speed > 0.02 ? 1 : M.amp; M.amp = s.togo > 0.001 && goal < M.amp ? goal : Math.min(Math.max(goal, M.amp), M.amp + ds / 0.4); if (s.arrived && s.speed < 0.02) M.amp *= Math.exp(-dt / 0.5); } else M.amp = Math.max(0, M.amp - ds / 0.4);
    const ph = w.phase, L = leadAt(ph) * M.amp, up = swell(ph, 0.02, 0.2, 0.42, 0.58) * w.k; M.v = dt > 0 ? (L - M.lead) / dt : 0; if (s.jump) M.v = 0; M.lead = L;
    c[K.lead] = L; c[K.heaveY] = L * Math.tan(g.pitch) + 0.024 * up; c[K.heavePitch] = -0.055 * up + 0.03 * swell(ph, 0.5, 0.6, 0.62, 0.8) * w.k;
    // the head does not go with the shell all the way: it stays behind the heave, nods as he drops, reaches with the flippers
    if (w.k > 0.01) { const reach = swell(ph, 0.6, 0.85, 0.97, 1) + (ph < 0.15 ? 1 - sm(0, 0.15, ph) : 0); c[K.neckOut] += (0.55 * reach - 0.25 * up) * w.k; c[K.neckUp] += (s.hunger > 0.8 ? 0.06 : 0.3) * w.k; c[HP] += (0.1 * swell(ph, 0.5, 0.64, 0.7, 0.95) + 0.05) * w.k; c[N] += clamp(s.turn * 0.6, -0.45, 0.45) * w.k; if (s.bendIn < 0.9) c[N] += clamp(s.bendBy, -0.6, 0.6) * 0.5 * (1 - s.bendIn / 0.9) * w.k;
      for (const q of [0, 1]) { c[K.hindBackL + q] += hindAt(ph) * w.k * M.amp; c[K.hindUpL + q] += hindUp(ph) * w.k * M.amp; } c[K.tail] += 0.12 * Math.sin(TAU * ph) * w.k; }
    // the sprout: the wind leans it, and it goes on when he stops
    const ch = Math.cos(g.head), sh = Math.sin(g.head), wx = s.windX * ch - s.windZ * sh, wz = s.windX * sh + s.windZ * ch, W = Math.hypot(wx, wz), lean = s.wet && afloat > 0.6 && s.under > 0.2 ? 0 : clamp(W / 14, 0, 0.55) * (1 + 0.25 * noise(s.now * 1.3, 91)), v = s.speed + M.v, acc = clamp((v - M.speed) / dt, -3, 3); M.speed = v;
    const drag = s.wet && afloat > 0.6 && s.depth > 1 ? clamp(s.speed * 0.6, 0, 0.4) : 0; bouncy(M.gx, W > 0.01 ? wx / W * lean : 0, 1.25, 0.16, dt); bouncy(M.gz, (W > 0.01 ? wz / W * lean : 0) - drag - (s.jump ? 0 : acc * 0.09), 1.25, 0.16, dt); c[K.sproutX] = clamp(M.gx.x, -0.6, 0.6); c[K.sproutZ] = clamp(M.gz.x, -0.6, 0.6);
  },

  task(s: Snap, c: Chan, h: Hands) {
    const deep = s.wet ? sm(0.3, 0.6, s.depth) : 0, b = breathOf(s), k = s.kind, here = s.arrived || s.speed < 0.02;
    if (s.wet && deep < 1 && s.under < 0.5) shallows(s, c, sm(0.08, 0.34, s.depth) * (1 - deep));
    if (s.storm && s.wet && deep > 0.5) return storm(s, c);
    if (b > -3 && (deep > 0.5 || k === 'breathe')) { if (b < 0) { const w = sm(-3, 0, b); graze(s, c); c[K.neckDown] *= 1 - w; } rises(s, c, b); return; }
    if ((s.act === 'sleep' || k === 'nap') && here) return asleep(s, c, s.under, deep * (1 - s.under));
    if (k === 'graze' && here && s.under > 0.5) { if (s.act === 'look') { quietLegs(c); c[K.neckUp] += 0.5; if (!s.look) c[N] += 0.4 * lookAbout(s, 6, 75); } else graze(s, c); return; }
    if (deep > 0.5) return swims(s, c);
    if (!here) return;                                                       // (the crawl is all in ground())
    if (k === 'rest' && s.id === 'kame' && (s.stuck || s.hunger > 0.9 || s.act === 'bask')) return starving(s, c);
    if (s.act === 'bask') return bask(s, c);
    if (k === 'find' && s.arrived) { find(s, c); h.body(2, 'at_nose', null, s.p > 0.3 && s.p < 0.6 ? 1 : 0); return; }
    if (k === 'shelve' && s.arrived) return shelve(s, c);
    if (k === 'survey' && s.arrived) {
      // along the line of the pier: each place where a pile will stand, four seconds; one flipper presses the sand
      const q = inSlot(s.t, 4.4), n = 6, i = q.n % (2 * n - 2), j = i < n ? i : 2 * n - 2 - i, was = (q.n + 2 * n - 3) % (2 * n - 2), jw = was < n ? was : 2 * n - 2 - was, y = (m: number) => lerp(-0.62, 0.62, m / (n - 1));
      c[K.neckUp] += 0.62; c[N] += lerp(y(jw), y(j), sm(0, 1.3, q.u)); c[HP] += 0.1; const p = swell(q.u, 2, 2.6, 3, 3.8); c[CH.fore] *= 1; c[CH.bodyRoll] -= 0.03 * p; c[K.tipUpL] += 0.2 * p; shoreBreath(s, c, false); return;
    }
    if ((k === 'watch' || k === 'inspect') && s.arrived) {
      // the long look: the neck as high as it goes, a new direction every 15 to 40 s
      const q = inSlot(s.t, 24), t0 = 12 * hk(24, q.n), a = hk(25, q.n - 1) * 2 - 1, d = hk(25, q.n) * 2 - 1; c[K.neckUp] += 0.88 + 0.12 * noise(s.now / 23, 7); c[N] += 0.13 * noise(s.now / 5, 8); c[HR] += 0.05 * noise(s.now / 9, 9); if (!s.look) c[N] += 0.62 * lerp(a, d, sm(t0, t0 + 3, q.u)); if (k === 'inspect') c[HP] += 0.08; shoreBreath(s, c, false); return;
    }
    stand(s, c); if (s.act === 'sit') { c[K.neckUp] += 0.14; for (const q of [0, 1]) c[K.flBackL + q] += 0; }
    shoreBreath(s, c, false);
  },

  load(s: Snap, c: Chan) {
    // the thing lies in the notch behind his head: the neck low and long before it, the shell kept level, nothing quick
    if ((s.kind === 'find' || s.kind === 'shelve') && s.arrived) return;
    c[K.neckUp] = Math.min(c[K.neckUp], 0.12) + 0.06; c[K.neckOut] += s.kind === 'shelve' ? lerp(-0.5, 1.1, sm(0.1, 1, s.togo)) : 1.1; c[CH.bodyPitch] -= 0.03; c[K.heavePitch] *= 0.45; c[K.heaveY] *= 0.8; c[HP] -= 0.05; c[N] *= 0.6;
    // by its weight: the neck pressed lower under it, the front of the shell down, tipping to the side at every heave, head nodding after
    const m = massOf(s) * (s.kind === 'shelve' ? sm(0.3, 1.2, s.togo) : 1), k = M.amp * m, up = Math.max(0, c[K.heaveY]) / 0.024; c[K.neckDown] += 0.24 * m; c[CH.bodyPitch] += 0.045 * m; c[CH.bodyRoll] += 0.05 * Math.sin(M.run * 5.2) * k; c[HP] += 0.07 * Math.min(1, up) * k; c[HP] -= 0.1 * m;
  },

  face(s: Snap, c: Chan, tint: Tint) {
    // a slow blink every 9 to 20 s; in pairs now and then
    const D = deedOf(s.id); if (D) deed(D.name, D.t, D.at, s, c);
    const q = inSlot(s.now, 14), t0 = 1 + 9 * hk(1, q.n); c[CH.lids] = Math.max(c[CH.lids], blink(q.u, t0), hk(2, q.n) < 0.2 ? blink(q.u, t0 + 1.5) : 0);
    // sleepy: the neck sinks by steps, is raised once, sinks again; the lids half down
    if (s.sleepy >= 0 && s.sleepy > s.sleepAt && s.act !== 'sleep' && s.act !== 'bask' && s.kind !== 'rest') { const k = sm(s.sleepAt, s.sleepAt + 0.08, s.sleepy), w = inSlot(s.now, 26), u = w.u, sink = (sm(2, 3.4, u) + sm(7, 8.4, u) + sm(12, 13.4, u)) / 3 * (1 - sm(17, 18.6, u)); if (s.speed < 0.05) { c[K.neckDown] += 0.92 * sink * k; c[K.neckUp] *= 1 - sink * k; } c[CH.lids] = Math.max(c[CH.lids], (0.45 + 0.2 * sink) * k); }
    c[K.throat] += 0.12 * (0.5 + 0.5 * Math.sin(s.now * TAU / 3.1)) * (s.wet && s.under > 0.2 ? 0 : 1); c[K.neckDown] = clamp(c[K.neckDown]); void tint;
  },

  gesture(g: Gesture, age: number, s: Snap, c: Chan) {
    const n = g.name, d = Math.max(2.4, g.dur);
    if (DEEDS.some((q) => q.name === n)) return deed(n, age, g.at, s, c);
    if (n === 'think' || n === 'still' || n === 'beats' && g.beats > 90) return;   // (he does not show that he thinks)
    if (/^yes$|nod|accept|agree|noted|will-go|deep/.test(n)) { nod(age, c); return; }
    if (/^no$|refuse|decline|object|forbid|swing|shake/.test(n)) { const t = age - 0.1; refuses(t, c); return; }
    const hold = swell(age, 0, 1.3, Math.max(2.6, d - 0.6), Math.max(3.8, d + 0.8));
    if (/greet/.test(n)) { c[K.neckUp] += (s.meet === 0 ? 0.95 : 0.8) * hold; c[CH.lids] = Math.max(c[CH.lids], blink(age, 1.9)); return; }
    if (n === 'sleepy') { c[CH.lids] = Math.max(c[CH.lids], swell(age, 0, 0.9, 1.6, 2.6)); c[K.neckDown] += 0.4 * swell(age, 0, 1, 1.6, 2.8); return; }
    if (n === 'hungry' || n === 'full-hands' || n === 'busy') { c[K.neckUp] += 0.3 * hold; return; }   // (the look goes to the water, the load, the work: gaze)
    if (/ask|unknown|not-seen|dont-know|heard-wrong|correct|look-round/.test(n)) { c[K.neckUp] += 0.7 * hold; if (/dont|wrong|correct|round|unknown|not-seen/.test(n)) { c[N] += 0.6 * swell(age, 0.8, 1.8, 2, 3) - 0.6 * swell(age, 2.2, 3.2, 3.4, 4.6); c[CH.lids] = Math.max(c[CH.lids], blink(age, 3.8)); } return; }
    if (/give|take|hand-over|received|push/.test(n)) { c[K.neckOut] += 0.9 * swell(age, 0.2, 1.2, 1.6, 2.8); c[K.neckDown] += 0.4 * swell(age, 0.2, 1.2, 1.6, 2.8); return; }
    // a place, a thing, a result: the whole neck there, long
    c[K.neckUp] += (g.at ? 0.78 : 0.42) * hold; if (/^ok$|^not$|result|status|helped/.test(n)) c[CH.lids] = Math.max(c[CH.lids], blink(age, d * 0.55));
  },
  react(e: Ev, s: Snap, c: Chan) {
    // (react.ts shows it 2, 2.8 or 4 s by its size, and turns the look to its place for the first part: t runs 0..4 over it)
    const t = e.age * 4 / [2, 2.8, 4][e.size], shut = (at: number) => { c[CH.lids] = Math.max(c[CH.lids], blink(e.age, at * [0.5, 0.7, 1][e.size])); };
    if (/^(accepted|noted)$/.test(e.kind)) return nod(e.age, c);
    if (e.kind === 'refused') { refuses(t, c); return; }
    // it worked: down to the thing, held; then up, long, and one slow blink. An ordinary finish: a small lift, a blink, on he goes
    if (/^(got|laid|done|handed|received|fitted|raised|confirmed|note|milestone|first|steps-done|helped)$/.test(e.kind)) { if (e.size < 1) { c[K.neckUp] += 0.18 * swell(t, 0.3, 1.8, 2.4, 4); shut(1.6); return; } const a = swell(t, 0, 0.8, 1.5, 2.2), b = swell(t, 1.7, 2.4, 3.7, 4.6); c[K.neckDown] += 0.7 * a; c[HP] += 0.2 * a; c[K.neckUp] *= 1 - a; c[K.neckOut] += 0.7 * a; c[K.neckUp] += 0.85 * b; { const f = [0.5, 0.7, 1][e.size]; c[CH.lids] = Math.max(c[CH.lids], swell(e.age, 2.5 * f, 2.9 * f, 3.6 * f, 4.1 * f)); c[K.smile] += sm(2 * f, 2.5 * f, e.age); } return; }
    // it did not: he looks at the place without a move, neck long toward it; the neck up; he goes
    if (/^(gone|noway|nowhere|blocked|timeout|unavailable|refuted|failed|not-yet|empty|lost|badnut|fumble|snapped|turnedback|miss|stuck|weak|cold)$/.test(e.kind)) { const a = swell(t, 0, 0.7, 2.4, 3.1), b = swell(t, 2.5, 3.2, 3.6, 4.4); c[K.neckOut] += 0.6 * a - 0.6 * b; c[K.neckDown] += 0.2 * a + 0.3 * b; c[N] -= 0.6 * b * (relYaw(s, e.at, 1) < 0 ? -1 : 1); return; }
    if (e.kind === 'swell' || e.kind === 'stormcall' || e.kind === 'alarm') { c[K.neckUp] += swell(t, 0, 1, 3.6, 4.4); return; }
    if (e.kind === 'ashore') { const k = swell(t, 0.2, 1.2, 2.4, 4); c[K.neckUp] += 0.5 * k; c[HP] -= 0.3 * k; c[K.throat] += swell(t, 0.8, 1.2, 1.9, 2.9); return; }
    if (e.kind === 'woke') { const k = 1 - sm(0.8, 2.4, e.age); c[K.neckDown] = Math.max(c[K.neckDown], 0.9 * k); c[K.neckUp] *= 1 - k; c[CH.lids] = Math.max(c[CH.lids], 1 - sm(0.2, 1.5, e.age)); return; }
    if (/^(hit|felled)$/.test(e.kind)) c[K.neckUp] += 0.5 * swell(t, 0, 0.5, 2.5, 4);
  },
  rest() {},

  apply(c: Chan, rig: Rig) {
    const J = rig.joints, P = partsOf(rig), top = nodeOf(J.JBody), r = J.JBody.rest.p, sc = (rig as Body).scale ?? 1;
    top.position.set(r.x + c[CH.bodyX] / sc, r.y + (c[CH.bodyY] + c[K.heaveY]) / sc, r.z + (c[CH.bodyZ] + c[K.lead]) / sc);
    // (a raised neck is not the neck alone: the fore-flippers press, and the front of the shell comes up with it)
    const high = sm(0.2, 1, c[K.neckUp] - c[CH.neckPitch] / 1.1) * (1 - sm(0.04, 0.2, -c[CH.bodyPitch])), ash = clamp(c[K.tilt]), firm = clamp(c[CH.fore]) * (1 - 0.8 * clamp(M.amp)); top.position.y += ((0.012 + 0.03 * firm) * high * (1 - 0.8 * clamp(M.amp)) - 0.034 - 0.014 * clamp(M.amp)) * ash / sc;   // (on his way he slides on his belly, a little in the sand: held up, he seemed to float)
    turn(top, c[CH.bodyPitch] + c[K.heavePitch] - (0.045 * (1 - 0.6 * clamp(M.amp)) + 0.085 * firm) * high * ash, c[CH.bodyYaw], c[CH.bodyRoll]);
    // the ground's slope (actor.ts turns only those whose feet it plants)
    const k = clamp(c[K.tilt]); if (k > 0.001) { _q.setFromEuler(_e.set(-M.pitch * k, 0, M.roll * k)); top.quaternion.premultiply(_q); }
    neck(c, P);
    // (his cheek lies on the sand, never in it: the neck goes down only as far as that)
    if (M.dry && P.neck[3]) { const low = c[K.neckDown], floor = (rig as Body).root.position.y + (HEAD_R - 0.012) * sc; for (let i = 0; i < 4; i++) { const y = P.neck[3].getWorldPosition(_n).y - floor; if (y >= 0) break; c[K.neckDown] = Math.min(c[K.neckDown], 1) + y / 0.4; neck(c, P); } c[K.neckDown] = low; }
    lidsAt(clamp(c[CH.lids]), clamp(c[K.smile]), M.dt);
    for (const s of [0, 1]) {
      const m = s ? -1 : 1, S = P.side[s]; turn(S.fl, clamp(c[K.flTwistL + s], -0.85, 0.85), clamp(c[K.flBackL + s], -1.1, 0.94) * m, clamp(c[K.flUpL + s], -0.72, 0.74) * m);
      S.fl.position.copy(S.bone.at); turn(S.wrist, 0, 0, clamp(c[K.wristUpL + s], -0.85, 0.85) * m); turn(S.tip, 0, 0, clamp(c[K.tipUpL + s], -0.65, 0.65) * m);
      turn(S.hind, 0, clamp(c[K.hindBackL + s], -0.88, 0.88) * m, clamp(c[K.hindUpL + s], -0.58, 0.58) * m); turn(S.hindTip, 0, clamp(c[K.hindFanL + s], -0.48, 0.48) * m, 0);
      if (S.lid && S.low) { S.lid.quaternion.copy(S.lidQ).multiply(_q.setFromAxisAngle(Zax, S === P.side[0] ? -lidTurn.kind : lidTurn.kind)).multiply(_q.setFromAxisAngle(X, lidTurn.up)); S.low.quaternion.copy(S.lowQ).multiply(_q.setFromAxisAngle(X, lidTurn.low)); if (S.rim && S.eye) { _n.set(0, 0, 1).applyQuaternion(S.lidQ); S.rim.position.copy(_n).multiplyScalar(0.0093 * lidTurn.sink - 0.0062 * lidTurn.rim); S.eye.position.copy(S.eyeP).addScaledVector(_n, -0.0093 * lidTurn.sink); } }   // (the eye goes in a little as it shuts, and its rim with it: the lids lie flat in the face, with no ring round them)
    }
    const w = clamp(c[CH.fore]); if (w > 0.001) press(rig as Body, P, top, w, c);
    if (P.throat) P.throat.position.copy(P.throatP).add(_n.set(0, -0.018 * clamp(c[K.throat]), 0));
    turn(P.tail, 0, clamp(c[K.tail], -0.5, 0.5), 0);
    turn(P.sprout, c[K.sproutZ] * 0.55, 0, -c[K.sproutX] * 0.55); if (P.stem) turn(P.stem, c[K.sproutZ] * 0.6, 0, -c[K.sproutX] * 0.6); if (P.leaf[0]) { turn(P.leaf[0], 0, 0, c[K.sproutX] * 0.5 + Math.abs(c[K.sproutZ]) * 0.25); turn(P.leaf[1], 0, 0, c[K.sproutX] * 0.5 - Math.abs(c[K.sproutZ]) * 0.25); }
  },
};
/** The deep nod: up a little first, then down the depth of his head, held at the bottom with the eyes shut, and up. 3 s. */
/** No: the neck low and long, right over to one side, across to the other, and back. */
function refuses(t: number, c: Chan) { const k = swell(t, 0, 0.7, 2.7, 3.6); c[K.neckOut] += 0.55 * k; c[K.neckUp] *= 1 - 0.7 * k; c[K.neckDown] += 0.12 * k; c[N] += 0.95 * swell(t, 0, 0.9, 1, 1.75) - 0.95 * swell(t, 1.15, 2, 2.15, 3.1); c[CH.bodyRoll] += 0.03 * (swell(t, 0, 0.9, 1, 1.75) - swell(t, 1.15, 2, 2.15, 3.1)); }
function nod(t: number, c: Chan) { const a = swell(t, 0, 0.5, 0.6, 1.0), b = swell(t, 0.6, 1.0, 2.3, 3.0); c[K.neckUp] += 0.55 * a + 0.35 * swell(t, 2.6, 3.4, 3.6, 4.6); c[K.neckUp] *= 1 - 0.9 * b; c[K.neckDown] += 0.95 * b; c[HP] += 0.3 * b; c[CH.bodyPitch] += 0.045 * b; c[CH.bodyY] += 0.015 * b; c[CH.lids] = Math.max(c[CH.lids], swell(t, 1.3, 1.7, 2.1, 2.7)); }

/* ---------- channels to joints ---------- */
// The two lids of each eye. The upper comes down about two thirds of the way; the lower rises the rest, a little after it and
// slower, both when they shut and when they open. Pleased, they meet higher up: the lower lid's part is the larger then.
// What stays between them when shut, a millimetre, is the eye itself: the fine dark line.
const LID = { up: 1.62, low: 1.065, smile: 0.3, after: 0.07 }, lidTurn = { up: 0, low: 0, held: 0, rim: 0, sink: 0, kind: 0 };
function lidsAt(u: number, smile: number, dt: number) {
  const k = clamp(u / 0.94), more = LID.smile * smile; if (lidTurn.held < 0) lidTurn.held = k; lidTurn.held += (k - lidTurn.held) * (1 - Math.exp(-dt / LID.after));
  lidTurn.up = (LID.up - more) * k; lidTurn.low = -(LID.low + more) * sm(0.25, 1, lidTurn.held); lidTurn.rim = sm(0.05, 0.5, k); lidTurn.sink = sm(0.15, 0.8, k);
  // (half shut, the lid's edge ran down toward the nose, a frown: it is turned to hang to the outside; level again where the lids meet)
  lidTurn.kind = 0.46 * sm(0.04, 0.35, k) * (1 - sm(0.68, 0.96, k));
}
const X = new THREE.Vector3(1, 0, 0), Zax = new THREE.Vector3(0, 0, 1);
const turn = (o: THREE.Object3D, x: number, y: number, z: number) => { o.quaternion.setFromEuler(_e.set(x, y, z)); };
interface SideOf { fl: THREE.Object3D; wrist: THREE.Object3D; tip: THREE.Object3D; hind: THREE.Object3D; hindTip: THREE.Object3D; bone: { at: THREE.Vector3; la: number; lb: number; qa: THREE.Quaternion; qb: THREE.Quaternion; slope: number }; lid: THREE.Object3D | null; lidQ: THREE.Quaternion; low: THREE.Object3D | null; lowQ: THREE.Quaternion; rim: THREE.Object3D | null; eye: THREE.Object3D | null; eyeP: THREE.Vector3 }
interface PartsOf { neck: (THREE.Object3D | null)[]; at: THREE.Vector3[]; side: SideOf[]; throat: THREE.Object3D | null; throatP: THREE.Vector3; tail: THREE.Object3D; sprout: THREE.Object3D; stem: THREE.Object3D | null; leaf: (THREE.Object3D | null)[] }
const seen = new WeakMap<object, PartsOf>();
/** The joints this file moves, those of the body beside those of the contract (a stick body has not all of them: stand-ins). */
function partsOf(rig: Rig): PartsOf {
  let p = seen.get(rig); if (p) return p;
  const top = nodeOf(rig.joints.JBody), get = (n: string) => top.getObjectByName(n) ?? null, none = quietly(() => new THREE.Object3D()), or = (n: string) => get(n) ?? none;
  const chain = [get('JNeck'), get('JNeckB'), get('JNeckC'), get('JHead')];
  p = { neck: chain, at: chain.map((o) => o ? o.position.clone() : new THREE.Vector3()), throat: get('JThroat'), throatP: get('JThroat')?.position.clone() ?? new THREE.Vector3(), tail: or('JTail'), sprout: or('JSprout'), stem: get('JStem'), leaf: [get('JLeafL'), get('JLeafR')],
    side: ['L', 'R'].map((S) => { const lid = get(`JLid${S}`), low = get(`JLow${S}`), at = or(`JFront${S}`).position.clone(), a = or(`JWrist${S}`).position.clone(), b = nodeOf(rig.marks[`at_sole_f${S.toLowerCase()}`]).position.clone(), up = new THREE.Vector3(0, 1, 0); return { bone: { at, la: a.length(), lb: b.length(), qa: frameOf(new THREE.Quaternion(), a, up).invert(), qb: frameOf(new THREE.Quaternion(), b, up).invert(), slope: -Math.asin(b.y / b.length()) }, fl: or(`JFront${S}`), wrist: or(`JWrist${S}`), tip: or(`JTip${S}`), hind: or(`JBack${S}`), hindTip: or(`JTipBack${S}`), lid, lidQ: lid?.quaternion.clone() ?? new THREE.Quaternion(), low, lowQ: low?.quaternion.clone() ?? new THREE.Quaternion(), rim: get(`JRim${S}`), eye: get(`JEye${S}`), eyeP: get(`JEye${S}`)?.position.clone() ?? new THREE.Vector3() }; }) };
  seen.set(rig, p); return p;
}
// A flipper to its place on the sand. It is one long blade: it lies flat whichever way it reaches, bends within its own plane at
// the wrist (which goes ahead), and the shoulder gives the last three centimetres. The far part follows the sand;
// where the arm is too short (he pushes himself up at the shelf) he stands on the ends of them.
const D = new THREE.Vector3(), F = new THREE.Vector3(), U = new THREE.Vector3(), E = new THREE.Vector3(), B = new THREE.Vector3(), Z = new THREE.Vector3(), W1 = new THREE.Quaternion(), W2 = new THREE.Quaternion(), GIVE = 0.07;
/** How far each blade stayed from its place at the last update (m). For the check. */
export const missed = [0, 0];
function press(rig: Body, P: PartsOf, top: THREE.Object3D, w: number, c: Chan) {
  top.updateWorldMatrix(true, false); _inv.copy(rig.root.quaternion).multiply(top.quaternion).invert();
  for (const s of [0, 1]) {
    const S = P.side[s], m = s ? -1 : 1, f = M.feet[s], n = M.up[s], g = S.bone; U.set(n.x, n.y, n.z).applyQuaternion(_inv); F.copy(g.at); D.set(f.x, f.y, f.z); top.worldToLocal(D); D.sub(F); let d = D.length(); const full = g.la + g.lb, over = d - full * 0.985;
    if (over > 0) { const k = Math.min(GIVE, over); F.addScaledVector(D, k / d); D.multiplyScalar((d - k) / d); d -= k; } missed[s] = Math.max(0, d - full * 0.9995); d = Math.min(d, full * 0.9995); D.normalize();
    const x = (g.la * g.la - g.lb * g.lb + d * d) / (2 * d), r = Math.sqrt(Math.max(0, g.la * g.la - x * x));
    Z.crossVectors(D, U).multiplyScalar(m).normalize().addScaledVector(U, 0.12).addScaledVector(D, -0.12 * D.dot(U)).normalize();
    E.copy(D).multiplyScalar(x).addScaledVector(Z, r); frameOf(W1, E, U).multiply(g.qa); B.copy(D).multiplyScalar(d).sub(E); frameOf(W2, B, U).multiply(g.qb); const slope = -Math.asin(clamp(B.dot(U) / g.lb, -1, 1));
    S.fl.quaternion.slerp(W1, w); S.fl.position.copy(g.at).lerp(F, w); _q.copy(W1).invert().multiply(W2); S.wrist.quaternion.slerp(_q, w);
    turn(S.tip, 0, 0, m * clamp(c[K.tipUpL + s] + w * (slope - g.slope) * (1 - M.air[s]) * (1 - clamp(missed[s] / 0.03)) - w * 0.3 * M.air[s], -0.65, 0.65));
  }
}
// how the neck bends: the pitch of each of its three parts against the body when it is all the way up and all the way down, the
// share of a turn each has taken, and how far each slides (y, z) as it goes up
const RAISE = [-0.34, -0.62, -0.26], LOWER = [0.3, 0.74, 0.7], SHARE = [0.4, 0.75, 1], SLIDE = [[0, 0.05], [0.03, 0.03], [0.055, 0.01], [0.09, 0.0]] as const, OUT = [0.05, 0.035, 0.015, 0], BOW = [-0.34, 0.04, 0.32];
const _w = [new THREE.Quaternion(), new THREE.Quaternion()], _inv = new THREE.Quaternion();
function neck(c: Chan, P: PartsOf) {
  const u = clamp(c[K.neckUp] + Math.max(0, -c[CH.neckPitch]) / 1.1, 0, 1), d = clamp(c[K.neckDown] + Math.max(0, c[CH.neckPitch]) / 0.8), out = clamp(c[K.neckOut] + c[CH.neckSlide] / 0.1, -0.5, 1.15), yaw = clamp(c[CH.neckYaw], -1.25, 1.25), three = !!P.neck[1];
  M.side += ((Math.abs(yaw) > 0.08 ? Math.sign(yaw) : M.side < 0 ? -1 : 1) - M.side) * (1 - Math.exp(-M.dt / 0.8)); const bend = u * M.side, thin = three ? 1 - 0.1 * u : 1;   // (up, it is a neck and no post: a slow bow to one side and back, and a little slimmer half way)
  let was = _w[0].identity(), now = _w[1];
  for (let i = 0; i < 4; i++) {
    const o = P.neck[i]; if (!o) continue; const j = three ? i : i === 0 ? 1 : 3;
    if (j < 3) now.setFromEuler(_e.set(RAISE[j] * u + LOWER[j] * d, yaw * SHARE[j], clamp(c[CH.neckRoll] * SHARE[j] + BOW[j] * bend, -0.29, 0.29)));
    else now.setFromEuler(_e.set(clamp(c[HP] + c[CH.neckPitch] + 0.12 * d, -1.05, 1), clamp(yaw + c[CH.headYaw], -1.5, 1.5), clamp(c[CH.neckRoll] + c[HR], -0.45, 0.45)));
    o.quaternion.copy(_inv.copy(was).invert()).multiply(now);
    if (three && i === 1) o.scale.setScalar(thin); else if (three && i === 3) o.scale.setScalar(1 / thin);
    const S = SLIDE[j]; o.position.copy(P.at[i]); o.position.y += S[0] * u; o.position.z += S[1] * u + OUT[j] * out; const t = was; was = now; now = t;
  }
}
void _a; void _b; void _q2;
