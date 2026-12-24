// Dot as he acts (docs/proposals/look-acting/DESIGN.md 2.1, 3, 4.2): earnest, a little too quick, then corrects himself.
// He leans into work from the ankles, says "does it hold?" with his hands, and turns away when it does.
//
// A job is written as sums of its own clock: where the thing is, where the hands lie on it, how the body goes along. Nothing
// here tells the island anything or draws lots; what a job shows is what the snapshot says, never what comes of it.
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Deed, type Ev, type Gesture, type Ground, type HandGoal, type Hands, type Host, type Props, type Rig, type Shape, type Sign, type Snap, type Tint, type V3, type Work } from './types';
import type { Body, Limb } from './rig';
import { applyBase } from './plain';
import { clamp, euler, exact, frameOf, hk, lerp, noise, sm, sm5, twoBone, wrap } from './math';

/* ---------- channels ---------- */
const ARM = ['armP', 'armY', 'armR', 'foreB', 'wristP', 'wristR', 'fingerA', 'fingerB', 'fingerX', 'fingerY', 'fingerZ', 'armEx', 'armEy', 'armEz'] as const;
const LEG = ['legX', 'legY', 'legZ', 'legYaw', 'legHeel'] as const, FACE = ['eyeOpen', 'eyeWide', 'lidMouth', 'headAntX', 'headAntZ'] as const;
export const CHANNELS: readonly string[] = [...BASE, ...FACE, ...ARM.map((n) => n + 'L'), ...ARM.map((n) => n + 'R'), ...LEG.map((n) => n + 'L'), ...LEG.map((n) => n + 'R')];
const F0 = BASE.length, AL = F0 + FACE.length, AR = AL + ARM.length, LL = AR + ARM.length, LR = LL + LEG.length;
const F = { open: F0, wide: F0 + 1, mouth: F0 + 2, antX: F0 + 3, antZ: F0 + 4 }, D = Math.PI / 180;
/** His sides: 1 his left (+x, the tool's hand), -1 his right. */
type S1 = 1 | -1; const BOTH: readonly S1[] = [1, -1];
const arm = (s: S1) => (s > 0 ? AL : AR), leg = (s: S1) => (s > 0 ? LL : LR), hand = (s: S1): 0 | 1 => (s > 0 ? 0 : 1);

/* ---------- what he keeps from one update to the next: drawing only ---------- */
const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
const mem = {
  g: { x: 0, y: 0, z: 0, head: 0, walk: 0, phase: 0, at: 0, to: 0 }, work: null as Work | null, host: null as Host | null, spell: -1,
  chest: new THREE.Matrix4(), chestQ: new THREE.Quaternion(),     // his chest as it was drawn last, in the root's frame
  settled: 0, hits: 0, dt: 0.016, jump: false, fork: 0.55, wasWalk: 0, item: -1, veiled: false,
};
const REST = { hip: 0.34, chest: 0.376 };                         // joints over the ground, standing (dot.glb)

/* ---------- places ---------- */
/** from the drawn root's frame (x to his left, z ahead, y over the ground he stands on) into the world, and back */
const toWorld = (o: V3, x: number, y: number, z: number) => { const g = mem.g, c = Math.cos(g.head), s = Math.sin(g.head); o.x = g.x + x * c + z * s; o.y = g.y + y; o.z = g.z - x * s + z * c; return o; };
const turnW = (o: V3, x: number, y: number, z: number) => { const c = Math.cos(mem.g.head), s = Math.sin(mem.g.head); o.x = x * c + z * s; o.y = y; o.z = -x * s + z * c; return o; };
const toRoot = (o: V3, p: V3) => { const g = mem.g, c = Math.cos(g.head), s = Math.sin(g.head), dx = p.x - g.x, dz = p.z - g.z; o.x = dx * c - dz * s; o.y = p.y - g.y; o.z = dx * s + dz * c; return o; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** A pose in his own frame: a thing's middle and its turn. */
interface Pose { p: THREE.Vector3; q: THREE.Quaternion }
const pose = (): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() });
const P1 = pose(), P2 = pose(), P3 = pose(), P4 = pose();
const setPose = (o: Pose, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { o.p.set(x, y, z); o.q.copy(euler(rx, ry, rz)); return o; };
const mixPose = (o: Pose, a: Pose, b: Pose, k: number, arc = 0) => { o.q.copy(_q.copy(a.q).slerp(b.q, k)); o.p.lerpVectors(a.p, b.p, k); o.p.y += arc * 4 * k * (1 - k); return o; };
/** where a place on his chest is now (written as if he stood at rest) */
const onChest = (o: Pose, a: Pose) => { o.p.copy(a.p); o.p.y -= REST.chest; o.p.applyMatrix4(mem.chest); o.q.copy(mem.chestQ).multiply(a.q); return o; };
const poseOfWorld = (o: Pose, at: V3, q: { x: number; y: number; z: number; w: number }) => { toRoot(o.p as unknown as V3, at); o.q.setFromAxisAngle(UP, -mem.g.head).multiply(_q.set(q.x, q.y, q.z, q.w)); return o; };

/* ---------- writing a body ---------- */
const add = (c: Chan, i: number, v: number) => { c[i] += v; };
/** hips, chest, head in degrees: p forward, y to his left, r left side up */
const hips = (c: Chan, p: number, y = 0, r = 0) => { add(c, CH.bodyPitch, p * D); add(c, CH.bodyYaw, y * D); add(c, CH.bodyRoll, r * D); };
const chest = (c: Chan, p: number, y = 0, r = 0) => { add(c, CH.chestPitch, p * D); add(c, CH.chestYaw, y * D); add(c, CH.chestRoll, r * D); };
const head = (c: Chan, p: number, y = 0, r = 0) => { add(c, CH.neckPitch, p * D * 0.35); add(c, CH.neckYaw, y * D * 0.25); add(c, CH.neckRoll, r * D * 0.3); add(c, CH.headPitch, p * D * 0.65); add(c, CH.headYaw, y * D * 0.75); add(c, CH.headRoll, r * D * 0.7); };
const hipAt = (c: Chan, x: number, y: number, z: number) => { add(c, CH.bodyX, x); add(c, CH.bodyY, y); add(c, CH.bodyZ, z); };
/** the whole of him from the ankles, hips carried along */
const lean = (c: Chan, p: number, side = 0) => { hipAt(c, REST.hip * Math.sin(side * D), 0, REST.hip * Math.sin(p * D)); hips(c, p, 0, -side); };
const eyes = (c: Chan, open: number, wide = 0) => { c[F.open] = open - 1; c[F.wide] = wide; };
/** a hanging arm: forward, turn, out to the side, elbow bent; degrees over the rest */
const free = (c: Chan, s: S1, fwd: number, turn: number, out: number, bend: number, k = 1) => { const a = arm(s); c[a] = lerp(c[a], -fwd * D, k); c[a + 1] = lerp(c[a + 1], s * turn * D, k); c[a + 2] = lerp(c[a + 2], s * out * D, k); c[a + 3] = lerp(c[a + 3], -bend * D, k); };
// finger curl, tip curl, thumb x y z
const SHAPES: Readonly<Record<Shape | 'rest', readonly number[]>> = { rest: [0.45, 0.35, 0, 0, 0.1], open: [0.05, 0, 0, 0, -0.55], flat: [0, -0.28, 0, 0, -0.25], round: [1.0, 0.75, 0, 0, 0.9], hook: [0.9, 0.6, 0, 0.3, 0.1], pinch: [0.75, 0.75, 0, 0.35, 0.75] };
const fingers = (c: Chan, s: S1, shape: Shape | 'rest', k = 1) => { const a = arm(s) + 6, p = SHAPES[shape]; for (let i = 0; i < 5; i++) c[a + i] = lerp(c[a + i], p[i], k); };
const elbow = (c: Chan, s: S1, x: number, y: number, z: number, k = 1) => { const a = arm(s) + 11; c[a] = lerp(c[a], s * x, k); c[a + 1] = lerp(c[a + 1], y, k); c[a + 2] = lerp(c[a + 2], z, k); };
/** a leg of its own posing (feet channel down): sole's place in the root's frame, toes out, heel up; degrees */
const sole = (c: Chan, s: S1, x: number, y: number, z: number, yaw = 4, heel = 0) => { const l = leg(s); c[l] = s * x; c[l + 1] = y; c[l + 2] = z; c[l + 3] = s * yaw * D; c[l + 4] = heel * D; };

const _p = v3(), _y = v3(), _z = v3();
/** The palm at (x,y,z), a held bar runs toward the thumb along (ax,ay,az), the palm faces (nx,ny,nz). All in his own frame; chest: a
 *  place that goes with his chest, written as if he stood. w: how far on its way there from where the hand was put before. */
let GOALS: Hands | null = null;
function grasp(h: Hands, s: S1, x: number, y: number, z: number, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, w = 1, touch = false, onBody = false) {
  GOALS = h; const g = h.goals[hand(s)]; if (w <= 0) return; const on = onBody ? 'JChest' : '';
  if (onBody) { _p.x = x; _p.y = y - REST.chest; _p.z = z; _y.x = ax; _y.y = ay; _y.z = az; _z.x = nx; _z.y = ny; _z.z = nz; } else { toWorld(_p, x, y, z); turnW(_y, ax, ay, az); turnW(_z, nx, ny, nz); }
  const k = g.w > 0 && g.on === on ? w : 1;
  g.p.x = lerp(g.p.x, _p.x, k); g.p.y = lerp(g.p.y, _p.y, k); g.p.z = lerp(g.p.z, _p.z, k); g.along.x = lerp(g.along.x, _y.x, k); g.along.y = lerp(g.along.y, _y.y, k); g.along.z = lerp(g.along.z, _y.z, k); g.out.x = lerp(g.out.x, _z.x, k); g.out.y = lerp(g.out.y, _z.y, k); g.out.z = lerp(g.out.z, _z.z, k);
  g.on = on; g.w = k < 1 ? Math.max(g.w, w) : w; g.turn = 1; g.claims = touch && w >= 0.999;
}
/** the same by where the fingers point (d) and the palm faces (n) */
const palm = (h: Hands, s: S1, x: number, y: number, z: number, dx: number, dy: number, dz: number, nx: number, ny: number, nz: number, w = 1, touch = false, onBody = false) =>
  grasp(h, s, x, y, z, s * (ny * dz - nz * dy), s * (nz * dx - nx * dz), s * (nx * dy - ny * dx), nx, ny, nz, w, touch, onBody);

/** look at a point of his own frame: eyes, head, and the chest past 35 degrees */
function lookAt(c: Chan, x: number, y: number, z: number, k = 1) {
  const yaw = Math.atan2(x, z), over = Math.sign(yaw) * Math.max(0, Math.abs(yaw) - 0.6), eye = 0.85 + c[CH.bodyY], pitch = -Math.atan2(y - eye, Math.max(0.12, Math.hypot(x, z - c[CH.bodyZ]))), p = clamp(Math.min(pitch, 0.66 + 0.2 * (c[CH.bodyPitch] + c[CH.chestPitch])) - c[CH.bodyPitch] - c[CH.chestPitch], -0.6, 0.85) * k, yw = clamp(yaw - over * 0.4 - c[CH.chestYaw] - c[CH.bodyYaw], -1.35, 1.35) * k;
  add(c, CH.chestYaw, over * 0.4 * k); add(c, CH.neckPitch, p * 0.3); add(c, CH.headPitch, p * 0.7); add(c, CH.neckYaw, yw * 0.2); add(c, CH.headYaw, yw * 0.8); c[CH.eyeY] = clamp(-p * 0.6, -1, 1); c[CH.eyeX] = clamp(yw * 0.6, -1, 1);
}
const lookW = (c: Chan, p: V3, k = 1) => { toRoot(_z, p); lookAt(c, _z.x, _z.y, _z.z, k); };

/** Down to a thing before his feet: bent at the hips with a straight back, seat behind the heels, face kept up */
const squat = (c: Chan, k: number, deep = 1) => { hipAt(c, 0, -0.15 * k * deep, -0.1 * k); hips(c, 41 * k * lerp(0.75, 1, deep)); chest(c, 15 * k); };
/** On both knees, seat over the heels: d 0..1 down */
function kneel(c: Chan, d: number, fwd = 0) {
  if (d <= 0) return; hipAt(c, 0, -0.172 * sm(0.1, 1, d), 0.02 * d + fwd); hips(c, 6 * d); c[CH.feet] = Math.min(c[CH.feet], 1 - sm(0, 0.12, d));
  for (const s of BOTH) { const k = sm(s > 0 ? 0.05 : 0.35, s > 0 ? 0.55 : 0.9, d); sole(c, s, lerp(0.077, 0.085, k), 0.03 * 4 * k * (1 - k), lerp(0.008, -0.075, k), 4, 68 * k); }
}
/** On the ground, legs before him (up 0) or knees drawn up (up 1): d 0..1 down */
function sit(c: Chan, d: number, up = 0) {
  if (d <= 0) return; const k = sm(0, 0.8, d); hipAt(c, 0, -0.232 * k, -0.05 * k - 0.05 * 4 * k * (1 - k)); hips(c, 34 * 4 * k * (1 - k) * 0.8); c[CH.feet] = Math.min(c[CH.feet], 1 - sm(0, 0.1, d));
  for (const s of BOTH) { const q = sm(s > 0 ? 0.55 : 0.72, s > 0 ? 0.82 : 1, d); sole(c, s, lerp(0.077, lerp(0.12, 0.085, up), q), 0.025 * 4 * q * (1 - q), lerp(0.008, lerp(0.21, 0.13, up), q), lerp(4, lerp(14, 4, up), q)); }
}

/* ---------- things: one narrow door to whatever draws them (props.ts) ---------- */
interface Shown { at(on: string, p: V3, q: { x: number; y: number; z: number; w: number }): unknown; scaled?(s: number): Shown; mesh?: THREE.Object3D | null }
const _sq = new THREE.Quaternion(), _sp = v3();
/** Show a thing at a pose of his own frame, or on his chest. */
function show(props: Props, key: string, shape: string, o: Pose, size = 1, onBody = false): Shown | null {
  const t = (props as unknown as { thing(k: string, s?: string): Shown | null }).thing(key, shape); if (!t || typeof t.at !== 'function') return null; t.scaled?.(size);
  if (onBody) { _sp.x = o.p.x; _sp.y = o.p.y - REST.chest; _sp.z = o.p.z; t.at('JChest', { ..._sp }, { x: o.q.x, y: o.q.y, z: o.q.z, w: o.q.w }); }
  else { toWorld(_sp, o.p.x, o.p.y, o.p.z); _sq.setFromAxisAngle(UP, mem.g.head).multiply(o.q); t.at('world', { ..._sp }, { x: _sq.x, y: _sq.y, z: _sq.z, w: _sq.w }); }
  return t;
}
const veil = (on: boolean) => { if (mem.item >= 0 && mem.veiled !== on) { mem.host?.veil(mem.item, on); mem.veiled = on; } };
interface Loose { bits?: { fly(n: number, p: V3, dir: V3, size: V3, color: number, floor: number, seed: number, spread?: number): void }; ropes?: { r: number; start(p: V3): any; to(p: V3, sag?: number): any }[] }
/** Loose stuff thrown from a point at each new contact. */
function chips(props: Props, s: Snap, hit: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, n: number, size: V3, color: number, spread = 0.8) {
  if (hit <= mem.hits) return; mem.hits = hit; const b = (props as unknown as Loose).bits; if (!b) return; b.fly(n, { ...toWorld(_p, x, y, z) }, { ...turnW(_y, dx, dy, dz) }, size, color, mem.g.y, s.spell * 31 + hit, spread);
}
/** A rope through points of his own frame, sagging between them. */
function rope(props: Props, i: number, pts: readonly (readonly [number, number, number, number?])[], r = 0.009) { const R = (props as unknown as Loose).ropes?.[i]; if (!R) return; R.r = r; pts.forEach((p, n) => { const w = { ...toWorld(_p, p[0], p[1], p[2]) }; if (n) R.to(w, p[3] ?? 0); else R.start(w); }); }

/** The tools of dot-dogu.glb: handle along +z; where the hands go on it, where the edge is, which side works. */
const TOOL: Readonly<Record<string, { l: number; r: number; edge: readonly [number, number]; side: 1 | -1; rad: number }>> = {
  hammer: { l: 0, r: 0, edge: [-0.05, 0.17], side: -1, rad: 0.013 }, mallet: { l: 0, r: 0, edge: [-0.024, 0.17], side: -1, rad: 0.013 }, axe: { l: 0.115, r: 0, edge: [0.09, 0.269], side: 1, rad: 0.013 },
  hoe: { l: -0.02, r: 0.13, edge: [-0.036, 0.45], side: -1, rad: 0.013 }, sickle: { l: 0.01, r: 0, edge: [-0.09, 0.215], side: -1, rad: 0.013 }, blade: { l: 0, r: 0, edge: [-0.01, 0.11], side: -1, rad: 0.012 },
};
/** A tool by where its edge is, which way the handle runs to its head (a) and which way the edge looks (b). */
function byEdge(o: Pose, name: string, e: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const t = TOOL[name], z = _d.copy(a).normalize(), y = _e.copy(b).addScaledVector(z, -b.dot(z)).normalize().multiplyScalar(t.side), x = _f.crossVectors(y, z); o.q.setFromRotationMatrix(_m.makeBasis(x, y, z));
  o.p.copy(e).addScaledVector(z, -t.edge[1]).addScaledVector(y, -t.edge[0]); return o;
}
/** A tool by where the hand has it. */
function byHand(o: Pose, name: string, h: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) { const t = TOOL[name], z = _d.copy(a).normalize(), y = _e.copy(b).addScaledVector(z, -b.dot(z)).normalize().multiplyScalar(t.side), x = _f.crossVectors(y, z); o.q.setFromRotationMatrix(_m.makeBasis(x, y, z)); o.p.copy(h); return o; }
/** A hand on a tool's handle: at, metres along it; the palm faces across his body (or n). */
function hold(h: Hands, c: Chan, s: S1, o: Pose, name: string, at: number, w = 1, nx = -s as number, ny = 0, nz = 0) {
  const z = _a.set(0, 0, 1).applyQuaternion(o.q), n = _b.set(nx, ny, nz); n.addScaledVector(z, -n.dot(z)); if (n.lengthSq() < 1e-4) n.set(0, 1, 0).addScaledVector(z, -z.y); n.normalize(); const p = _c.copy(o.p).addScaledVector(z, at).addScaledVector(n, -(TOOL[name]?.rad ?? 0.012));
  grasp(h, s, p.x, p.y, p.z, z.x, z.y, z.z, n.x, n.y, n.z, w, true); fingers(c, s, 'round', w);
}

/* ---------- clocks ---------- */
/** seconds a viewer still waits; endless for a job the world ends (no closing phase is ever begun) */
const left = (s: Snap) => (s.ends === 'world' ? Infinity : s.leftSeen);
/** the working part of a long job, in from the start and out before the end */
const busy = (s: Snap, a: number, b: number, out = 2.6, off = 2) => sm(a, b, s.t) * sm(off - 1.1, out, left(s));
export interface Stroke { up: number; hit: number; since: number; rest: number; size: number; off: number; bout: number }
/** Blows: wind-up, a stop at the top, the fall speeding up, stuck a moment, back. up 1 at the top, 0 on the mark. Bouts of 4 to 9
 *  with a rest between; sizes and times a little uneven; about one in twelve off its line. The last lands at `end`. */
export function strokes(t: number, t0: number, end: number, period: number, n: number, bouts: readonly [number, number] = [4, 9], pause = 1.5): Stroke {
  let from = t0, hit = 0, bout = 0, leftIn = bouts[0] + Math.floor(hk(n, 900) * (bouts[1] - bouts[0] + 1)), wait = 0;
  for (let i = 0; i < 3000; i++) {
    const P = period * (0.88 + 0.24 * hk(n, i)); let at = from + wait + P; if (at > end - 0.65 * period) at = end;
    const size = 0.8 + 0.4 * hk(n, 300 + i), off = hk(n, 500 + i) < 1 / 12 ? hk(n, 600 + i) * 2 - 1 : 0;
    if (t < at) {
      const a = t - from, w = at - t, tail = P * 0.72, since = hit ? a : 9, low = 0.3;
      if (hit && a < 0.1 * P) return { up: 0, hit, since, rest: 0, size, off, bout };
      const back = hit ? sm(0.1 * P, 0.32 * P, a) : 1; if (w > tail) return { up: low * back, hit, since, rest: wait ? sm(0.25, 0.6, a) * sm(tail, tail + 0.35, w) : 0, size, off, bout };
      const u = 1 - w / tail, top = low + (1 - low) * size; if (u < 0.65) return { up: lerp(low * back, top, sm(0, 0.65, u)), hit, since, rest: 0, size, off, bout };
      if (u < 0.77) return { up: top, hit, since, rest: 0, size, off, bout }; const f = (u - 0.77) / 0.23; return { up: top * (1 - f * f), hit, since, rest: 0, size, off, bout };
    }
    hit++; from = at; wait = 0; if (at >= end) return { up: low2(t - at), hit, since: t - at, rest: 0, size, off, bout };
    if (--leftIn <= 0) { bout++; leftIn = bouts[0] + Math.floor(hk(n, 900 + bout) * (bouts[1] - bouts[0] + 1)); wait = pause * (0.8 + 0.5 * hk(n, 700 + bout)); }
  }
  return { up: 0.3, hit, since: 9, rest: 0, size: 1, off: 0, bout };
}
const low2 = (t: number) => 0.3 * sm(0.12, 0.5, t);
/** the knock of a blow: 1 at once, gone in .25 s */
const jolt = (since: number, delay: number) => { const x = since - delay; return x < 0 || x > 0.3 ? 0 : Math.sin(Math.min(1, x / 0.24) * Math.PI) * Math.exp(-x * 9); };
/** a long job in parts of uneven length: which one now, how far in it, seconds in it */
function chapter(s: Snap, weights: readonly number[], t0: number, out: number): { i: number; u: number; t: number; len: number; side: S1 } {
  const T = s.ends === 'world' ? 55 : Math.max(1, s.dur - t0 - out); let x = clamp(s.t - t0, 0, 1e9), round = 0, sum = 0; if (s.ends === 'world') { round = Math.floor(x / T); x -= round * T; } else x = Math.min(x, T - 1e-3);
  for (let i = 0; i < weights.length; i++) sum += weights[i] * (0.75 + 0.5 * hk(s.spell, 40 + i));
  for (let i = 0; i < weights.length; i++) { const len = weights[i] * (0.75 + 0.5 * hk(s.spell, 40 + i)) / sum * T; if (x < len || i === weights.length - 1) return { i, u: clamp(x / len), t: x, len, side: hk(s.spell, 80 + i + 7 * round) < 0.5 ? -1 : 1 }; x -= len; }
  return { i: 0, u: 0, t: 0, len: 1, side: 1 };
}
/** up over a..b, held, down over c..d */
const span = (x: number, a: number, b: number, c: number, d: number) => sm(a, b, x) * (1 - sm(c, d, x));
/** 0 1 0 -1 ..., softly */
const wave = (t: number, period: number) => Math.sin(t / period * Math.PI * 2);
/** there with speed and a little too far, once, then right (his way): 0..1 */
const eager = (u: number) => { const x = clamp(u); return sm5(0, 0.72, x) * (1 + 0.1 * span(x, 0.45, 0.68, 0.74, 1)); };

/* ---------- carrying ---------- */
/** How each thing rides: its middle and turn as he stands, half the distance between his palms, its thickness, how heavy (0..1). */
interface Ride { shape: string; at: Pose; heavy: number; way: 'arms' | 'shoulder' | 'under' | 'hug' | 'belly' | 'hand' | 'two'; r: number; half: number }
const ride = (shape: string, way: Ride['way'], heavy: number, r: number, half: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Ride => ({ shape, way, heavy, r, half, at: setPose(pose(), x, y, z, rx, ry, rz) });
const RIDE: Readonly<Record<string, Ride>> = {
  wood: ride('wood', 'arms', 0.6, 0.038, 0.13, 0, 0.505, 0.225), piece: ride('piece', 'shoulder', 0.7, 0.05, 0.13, 0.262, 0.70, 0.06, Math.PI / 2 - 0.07, 0, 0), plank: ride('plank', 'under', 0.4, 0.02, 0.15, 0.255, 0.44, 0.06, Math.PI / 2 - 0.12, Math.PI / 2, 0),
  grass: ride('grass', 'hug', 0.3, 0.1, 0.1, 0.02, 0.50, 0.255, 0, 0, Math.PI / 2 - 0.12), stone: ride('stone', 'belly', 0.8, 0.12, 0.12, 0, 0.475, 0.275), shell: ride('shell', 'hand', 0, 0.03, 0, 0.2, 0.44, 0.25),
  coconut: ride('coconut', 'two', 0.2, 0.08, 0.08, 0, 0.47, 0.265), drift: ride('drift', 'two', 0.2, 0.06, 0.06, 0, 0.47, 0.265),
};
const rideOf = (kind: string) => RIDE[kind] ?? RIDE.coconut;
/** His hands on the thing he carries, wherever it is now (o: its pose in his frame, or on his chest). */
function clasp(c: Chan, h: Hands, R: Ride, o: Pose, w = 1, onBody = true, scoop = 0) {
  const X = _a.set(1, 0, 0).applyQuaternion(o.q); const { x, y, z } = o.p;
  // (scoop 1: from behind with the fingers under it, as a thing is taken from the ground; 0: it lies on palms and forearms)
  if (R.way === 'arms') for (const s of BOTH) { const k = s * (X.x >= 0 ? 1 : -1) * R.half, f = scoop * 1.1, ny = Math.cos(f), nz = Math.sin(f); palm(h, s, x + X.x * k, y + X.y * k - R.r * ny, z + X.z * k - R.r * nz, -s * lerp(0.5, 0.2, scoop), 0.12 * (1 - scoop) - nz * 0.85, 0.85 * ny, 0, ny, nz, w, true, onBody); elbow(c, s, 0.75, -0.6, -0.45, w); fingers(c, s, 'hook', w); }
  else if (R.way === 'belly') for (const s of BOTH) { palm(h, s, x + s * R.half * 0.72, y - R.r * 0.72, z + 0.02, -s * 0.45, 0, 0.9, -s * 0.72, 0.72, 0, w, true, onBody); elbow(c, s, 1, -0.35, -0.6, w); fingers(c, s, 'hook', w); }
  else if (R.way === 'two') for (const s of BOTH) { palm(h, s, x + s * R.r * 0.92, y - R.r * 0.35, z + 0.01, -s * 0.2, -0.15, 1, -s * 0.9, 0.42, 0, w, true, onBody); elbow(c, s, 0.9, -0.5, -0.6, w); fingers(c, s, 'hook', w); }
  else if (R.way === 'hug') { palm(h, 1, x + 0.02, y + 0.10, z + R.r * 0.98, -1, 0.1, 0.15, 0, 0, -1, w, true, onBody); palm(h, -1, x - 0.01, y - 0.09, z + R.r * 0.98, 1, 0, 0.15, 0, 0, -1, w, true, onBody); for (const s of BOTH) { elbow(c, s, 1, 0.05, 0.1, w); fingers(c, s, 'flat', w); } }
  else if (R.way === 'shoulder') { palm(h, 1, x - 0.0, y - 0.045 + 0.012, z + 0.13, -0.6, 0.5, -0.1, 0, 1, 0.15, w, true, onBody); elbow(c, 1, 0.75, -0.9, 0.5, w); fingers(c, 1, 'hook', w); }
  else if (R.way === 'under') { palm(h, 1, x + 0.02, y - 0.13, z + 0.03, -0.35, -0.1, 0.9, 0, 1, 0, w, true, onBody); elbow(c, 1, 0.8, 0, -0.8, w); fingers(c, 1, 'hook', w); }
  else { palm(h, 1, x + 0.01, y + R.r * 0.9, z - 0.01, -0.2, -0.45, 0.85, -0.1, -0.85, -0.45, w, true, onBody); elbow(c, 1, 0.8, -0.5, -0.6, w); fingers(c, 1, 'pinch', w); }
}
/** The body under a load: leaning against it, chest back, feet hurrying (the walk's own shorter steps), a sway that comes late. */
function burden(c: Chan, R: Ride, k = 1) {
  const w = R.heavy * k, g = mem.g, late = Math.cos((g.phase - 0.42) * Math.PI * 2) * g.walk; if (R.way === 'shoulder') { chest(c, 1 * k, 0, -5 * w); head(c, 0, 0, 7 * k); }
  else if (R.way === 'under') chest(c, 0, 0, -4 * w); else { lean(c, -6 * w); chest(c, -6 * w); head(c, 7 * w); }
  if (R.way === 'hug') head(c, 0, -14 * k, 12 * k); chest(c, 0, 0, 2.2 * late * w); hipAt(c, 0, -0.012 * w, 0);
}

/* ---------- the three moves everything begins and ends with ---------- */
/** PICK: looks, reaches, grips, lifts from where it lies to where he carries it. from: how it lies, in his frame. */
function pick(s: Snap, c: Chan, h: Hands, props: Props, kind: string, from: Pose, t: number, dur: number) {
  const R = rideOf(kind), [a, b, d] = dot.timing.pick, e = Math.min(0.92, dot.timing.pick[3] * (1 + 0.12 * R.heavy)), u = t / dur, low = from.p.y < 0.3, down = eager(clamp(u / b)) * (1 - sm(d + 0.03 * R.heavy, e, u)), up = sm5(d + 0.02, e, u), dip = R.heavy * span(u, e - 0.08, e, e, 1), pull = R.heavy * span(u, d - 0.04, d + 0.02, d + 0.06, d + 0.16);
  if (low) squat(c, down); else { lean(c, 5 * down); chest(c, 14 * down); }
  burden(c, R, up); hipAt(c, 0, -0.022 * dip - 0.008 * pull, 0); chest(c, 4 * pull);
  onChest(P2, R.at); mixPose(P3, from, P2, up, low ? 0.02 : 0.05);
  lookAt(c, P3.p.x, P3.p.y, P3.p.z, (1 - 0.75 * sm(e - 0.1, 1, u)) * sm(-0.02, a, u + 0.02));
  const go = sm5(a * 0.35, b, u), near = sm(b - 0.03, b + 0.02, u), gap = 0.05 * (1 - near);
  // the hands come open from the outside, stop a finger's breadth off, close
  P4.q.copy(P3.q); P4.p.copy(P3.p); P4.p.y -= gap * 0.6; if (go > 0) { clasp(c, h, R, P4, go, false, low ? 1 - sm(0.25, 0.9, up) : 0); for (const x of BOTH) if (h.goals[hand(x)].w > 0) { const g = h.goals[hand(x)], k = 1 - near; turnW(_y, x * 0.035 * k, 0, 0); g.p.x += _y.x; g.p.z += _y.z; g.claims = near >= 1; fingers(c, x, 'open', k); } }
  if (u >= b) { veil(true); const T = show(props, 'held', R.shape, P3); if (up > 0.02) loose(h, T, P3, true, true); }
}
/** PUT: looks at the place, lowers it there knees first, opens, hands off; the flat push that is his way of asking "does it hold?" */
function put(s: Snap, c: Chan, h: Hands, props: Props, kind: string, to: Pose, t: number, dur: number, ask = true) {
  const R = rideOf(kind), [a, b, o, f] = dot.timing.put, u = t / dur, low = to.p.y < 0.3, go = sm5(a * 0.7, b, u), back = sm(ask ? 0.95 : f - 0.03, ask ? 1.12 : 1, u), down = sm(a * 0.5, b, u) * (1 - back);
  if (low) squat(c, down * clamp(1.15 - to.p.y * 1.5)); else { lean(c, 5 * down); chest(c, 12 * down); }
  burden(c, R, 1 - go); onChest(P2, R.at); mixPose(P3, P2, to, go, 0.03); { const T = show(props, 'held', R.shape, P3); if (go < 0.98) loose(h, T, P3, true, true); }
  lookAt(c, to.p.x, to.p.y, to.p.z, sm(0, a, u) * (1 - 0.6 * back));
  const off = sm(o - 0.03, f, u); clasp(c, h, R, P3, 1, false, low ? sm(0.2, 0.85, go) : 0);
  for (const x of BOTH) { const g = h.goals[hand(x)]; if (g.w <= 0) continue; if (off > 0) { g.claims = false; turnW(_y, x * 0.06 * off, 0.02 * off, -0.03 * off); g.p.x += _y.x; g.p.y += _y.y; g.p.z += _y.z; fingers(c, x, 'open', off); } }
  if (off > 0) for (const x of BOTH) { const g = h.goals[hand(x)]; g.w *= 1 - sm(f, 0.98, u) * (ask && x > 0 ? 0 : 1); if (ask && x > 0 && g.w > 0) { const p = span(u, f - 0.02, f + 0.05, 0.95, 1.01); palm(h, 1, to.p.x + 0.04, to.p.y + R.r, to.p.z, -0.3, -0.1, 1, 0, -1, 0, p, p >= 0.999); fingers(c, 1, 'flat', p);  } }
}

/* ---------- jobs ---------- */
type Act = (s: Snap, c: Chan, h: Hands, props: Props, w: Work, m: THREE.Vector3) => void;   // m: the thing's place in his own frame
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), _E = V(0, 0, 0), _A0 = V(0, 0, 0), _B0 = V(0, 0, 0), _H1 = V(0, 0, 0), _A1 = V(0, 0, 0), _B1 = V(0, 0, 0);
/** Tool out of the back pack and in again: has it, how far from pack to work (k), how far the hand is on its way to the pack. */
interface Kit { has: boolean; k: number; reach: number }
const kitOf = (s: Snap, t0: number, out = 1.7): Kit => { const t = s.t - t0, l = left(s); return l < out ? { has: l > out - 0.75, k: sm5(out - 0.65, out, l), reach: span(out - l, 0, 0.6, 0.75, out - 0.25) } : { has: t > 0.45, k: sm5(0.5, 1.05, t), reach: span(t, 0, 0.42, 0.55, 1.05) }; };
/** The pose in which a tool comes over his shoulder out of the pack. */
const atPack = (o: Pose, name: string) => { onChest(P4, setPose(P4, 0.13, 0.74, -0.11)); return TOOL[name] ? byHand(o, name, V(P4.p.x, P4.p.y, P4.p.z), _A1.set(0, -0.5, -0.85).normalize().clone(), V(0, 0.8, -0.5)) : (o.p.copy(P4.p), o.q.copy(euler(-1.2, 0, 0)), o); };
/** What is in his hands and free to move gives way to his arms: moved, with the hands on it, by what they fall short of it.
 *  Set by the acts, worked out in apply (there the shoulders are where they will be drawn). short: how far it was moved. */
const freeThing = { on: false, t: null as Shown | null, p: v3(), q: { x: 0, y: 0, z: 0, w: 1 }, hands: [false, false], short: 0 };
const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _sh = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hy = new THREE.Vector3(), _hz = new THREE.Vector3();
function loose(h: Hands, t: Shown | null, o: Pose, l: boolean, r: boolean) { const f = freeThing; GOALS = h; f.on = true; f.t = t; toWorld(f.p, o.p.x, o.p.y, o.p.z); _sq.setFromAxisAngle(UP, mem.g.head).multiply(o.q); f.q = { x: _sq.x, y: _sq.y, z: _sq.z, w: _sq.w }; f.hands[0] = l; f.hands[1] = r; }
function fit(body: Body) {
  const f = freeThing; if (!f.on || !GOALS) return; _sh.set(0, 0, 0);
  for (let k = 0; k < 6; k++) for (let i = 0; i < 2; i++) {
    const g = GOALS.goals[i], L = body.arms[i]; if (!f.hands[i] || g.w < 0.99 || g.on || !L.bones) continue;
    frameOf(_hq, _hy.set(g.along.x, g.along.y, g.along.z), _hz.set(g.out.x, g.out.y, g.out.z)); _hq.multiply(_q2.copy(L.markQ).invert()); _s1.copy(L.markP).multiplyScalar(-1).applyQuaternion(_hq); _s1.x += g.p.x + _sh.x; _s1.y += g.p.y + _sh.y; _s1.z += g.p.z + _sh.z;
    const c = Math.cos(mem.g.head), s = Math.sin(mem.g.head); _s2.copy(L.up.position).applyMatrix4(mem.chest); const x = mem.g.x + _s2.x * c + _s2.z * s, z = mem.g.z - _s2.x * s + _s2.z * c; _s2.set(x - _s1.x, mem.g.y + _s2.y - _s1.y, z - _s1.z);
    const d = _s2.length(), most = exact(L.bones) - 0.003; if (d > most) _sh.addScaledVector(_s2, (d - most) / d);
  }
  const by = _sh.length(); f.short += by; if (by < 1e-5) return; f.p.x += _sh.x; f.p.y += _sh.y; f.p.z += _sh.z; for (let i = 0; i < 2; i++) if (f.hands[i]) { const g = GOALS.goals[i], w = g.w; g.p.x += _sh.x * w; g.p.y += _sh.y * w; g.p.z += _sh.z * w; }
  f.t?.at('world', { x: f.p.x, y: f.p.y, z: f.p.z }, f.q);
}
/** The elbow goes where the wrist is not overbent: of sixteen places round the line from shoulder to wrist the cheapest, near the
 *  one the act asked for and near where it was; eased. */
const bent = [{ v: new THREE.Vector3(), on: false, tw: 0 }, { v: new THREE.Vector3(), on: false, tw: 0 }], _root = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _iq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _w = new THREE.Vector3(), _ax = new THREE.Vector3(), _u1 = new THREE.Vector3(), _u2 = new THREE.Vector3(), _try = new THREE.Vector3(), _best = new THREE.Vector3(), _eu = new THREE.Euler();
function elbows(body: Body) {
  const g0 = mem.g; _iq.setFromAxisAngle(UP, g0.head); _root.compose(_w.set(g0.x, g0.y, g0.z), _iq, _u1.set(1, 1, 1)).multiply(mem.chest); _inv.copy(_root).invert(); _iq.multiply(mem.chestQ).invert();
  for (let i = 0; i < 2; i++) {
    const L = body.arms[i], g = GOALS?.goals[i], B = bent[i], lim = body.joints[L.end?.name ?? '']?.limit; if (!g || g.w < 0.05 || !L.bones || !L.lo || !L.end || !lim) { B.on = false; continue; }
    // the hand's turn and the wrist's place, in the chest's frame
    frameOf(_wq, _hy.set(g.along.x, g.along.y, g.along.z), _hz.set(g.out.x, g.out.y, g.out.z)); _wq.multiply(_q2.copy(L.markQ).invert()); _w.copy(L.markP).multiplyScalar(-1).applyQuaternion(_wq); _w.x += g.p.x; _w.y += g.p.y; _w.z += g.p.z; if (!g.on) { _w.applyMatrix4(_inv); _wq.premultiply(_iq); }
    _ax.copy(_w).sub(L.up.position).normalize(); const want = _u1.copy(L.pole).addScaledVector(_ax, -L.pole.dot(_ax)); if (want.lengthSq() < 1e-5) want.set(0, -1, 0).addScaledVector(_ax, _ax.y); want.normalize(); _u2.crossVectors(_ax, want);
    let low = 1e9; const uq0 = _uq.copy(L.up.quaternion), lq0 = _lq.copy(L.lo.quaternion);
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2; _try.copy(want).multiplyScalar(Math.cos(a)).addScaledVector(_u2, Math.sin(a)); twoBone(L.up, L.lo, L.bones, _w, _try);
      _eq.copy(L.up.quaternion).multiply(L.lo.quaternion).invert().multiply(_wq); const e = _eu.setFromQuaternion(_eq, 'YXZ'); let cost = 0.35 * (1 - Math.cos(a)) + (B.on ? 0.25 * (1 - _try.dot(B.v)) : 0); const away = _try.x * (i ? -1 : 1); if (away < -0.1) cost += 1.5 * -away;   // (not through his own chest)
      for (const x of ['x', 'y', 'z'] as const) { const o = Math.max(0, e[x] - lim.max[x] + 0.08, lim.min[x] - e[x] + 0.08), r = Math.abs(e[x]) / Math.max(0.3, lim.max[x]); cost += 6 * o + 0.12 * r * r; } if (cost < low) { low = cost; _best.copy(_try); }
    }
    if (!B.on || mem.jump) B.v.copy(_best); else { B.v.lerp(_best, 1 - Math.exp(-mem.dt / 0.07)); if (B.v.lengthSq() < 0.04) B.v.copy(_best); } B.on = true; L.pole.copy(B.v);
    // and a hand asked for more than its wrist gives lies slantwise on the handle: turned about the place it holds, not off it
    let changed = false; for (let k = 0; k < 5; k++) {
      const P = _u1.set(g.p.x, g.p.y, g.p.z); if (!g.on) P.applyMatrix4(_inv); _w.copy(L.markP).multiplyScalar(-1).applyQuaternion(_wq).add(P); twoBone(L.up, L.lo, L.bones, _w, L.pole); _eq.copy(L.up.quaternion).multiply(L.lo.quaternion); _hq.copy(_eq).invert().multiply(_wq);
      const e = _eu.setFromQuaternion(_hq, 'YXZ'); let over = 0; for (const x of ['x', 'y', 'z'] as const) { const v = clamp(e[x], lim.min[x] + 0.02, lim.max[x] - 0.02); over = Math.max(over, Math.abs(v - e[x])); e[x] = v; } if (over < 1e-3) break; changed = true; _hq.setFromEuler(e); _wq.copy(_eq).multiply(_hq);
    }
    L.up.quaternion.copy(uq0); L.lo.quaternion.copy(lq0); if (changed) { _wq.multiply(L.markQ); if (!g.on) _wq.premultiply(_eq.copy(_iq).invert()); _hy.set(0, 1, 0).applyQuaternion(_wq); _hz.set(0, 0, 1).applyQuaternion(_wq); g.along.x = _hy.x; g.along.y = _hy.y; g.along.z = _hy.z; g.out.x = _hz.x; g.out.y = _hz.y; g.out.z = _hz.z; }
  }
}
const _eq = new THREE.Quaternion(), _uq = new THREE.Quaternion(), _lq = new THREE.Quaternion();
export const fitted = () => freeThing.short;
/** Hand over the shoulder to the pack, then the tool between there and its work; the left hand has it, the right one too if two. */
function wield(c: Chan, h: Hands, props: Props, name: string, work: Pose, kit: Kit, two: boolean) {
  if (kit.reach > 0) { onChest(P4, setPose(P4, 0.13, 0.735, -0.1)); if (!kit.has) { palm(h, 1, P4.p.x, P4.p.y, P4.p.z, -0.4, 0.2, -0.9, 0, -1, -0.2, kit.reach); fingers(c, 1, 'hook', kit.reach); } elbow(c, 1, 0.8, 0.9, 0.35, kit.reach); chest(c, -3 * kit.reach, -10 * kit.reach); }
  if (!kit.has) return; const o = mixPose(P1, atPack(P2, name), work, kit.k, 0.05); const T = show(props, 'tool', name, o), t = TOOL[name]; loose(h, T, o, true, two && kit.k > 0.3);
  hold(h, c, 1, o, name, t.l); if (two && kit.k > 0.3) hold(h, c, -1, o, name, t.r, sm(0.35, 0.9, kit.k));
}
/** Blows with a tool: the edge on the mark E with the handle along a0 at the touch; at the top the hand at H1, handle a1. */
function swing(o: Pose, name: string, st: Stroke, b1: THREE.Vector3, arc = 0.05) { byEdge(P2, name, _E, _A0, _B0); byHand(P3, name, _H1, _A1, b1); const k = st.up; o.q.copy(_q.copy(P2.q).slerp(P3.q, k)); o.p.lerpVectors(P2.p, P3.p, k); o.p.y += arc * 4 * k * (1 - k); return o; }
/** what the body is ahead of the tool, s: its springs bring it there that much later */
const AHEAD = 0.17;
const knock = (c: Chan, since: number, k = 1) => { chest(c, 2.6 * jolt(since, 0.05) * k); head(c, -3.4 * jolt(since, 0.08) * k); hipAt(c, 0, -0.008 * jolt(since, 0.02) * k, 0); c[F.antX] += 0.25 * jolt(since, 0.1) * k; };
const WOOD = 0xcdb48c, BARK = 0x7a5c40, SOIL = 0x6b4d38, SAND = 0xd8c8a4, STRAW = 0xc9b06a, _T = pose();
const CHIP = v3(0.022, 0.004, 0.014), SHAVE = v3(0.035, 0.003, 0.012), CLOD = v3(0.024, 0.018, 0.022);

/** Axe on a trunk: feet set, hips wind up, the edge on the same mark each time, cut from above and below in turn. */
const chop: Act = (s, c, h, props, w, m) => {
  const k = kitOf(s, 0.6, 0.55), quick = s.quick ? 0.85 : 1, S = (t: number) => strokes(t, 1.7, s.ends === 'world' ? 1e9 : s.dur - 0.6 * s.rate, 1.35 * quick, s.spell, [5, 9], 2.2), st = S(s.t),  below = st.hit % 2 ? 1 : 0, work = sm(0.8, 1.6, s.t), r = 0.07, up = S(s.t + AHEAD).up, rest = st.rest * work;
  const y = 0.36; _E.set(m.x + r * 0.75 + st.off * 0.02, m.y + y, m.z - r * 0.55); _A0.set(-0.12, below ? 0.1 : -0.16, 0.98); _B0.set(-0.85, below ? 0.42 : -0.5, 0.1); _H1.set(0.07, below ? 0.4 : 0.46, 0.2); _A1.set(0.9, below ? -0.05 : 0.55, -0.1); swing(_T, 'axe', st, V(-0.1, 0.1, 1), 0);
  if (rest > 0) { byHand(P4, 'axe', V(0.18, 0.5, 0.14), V(0.1, -0.85, 0.4), V(0, 0.3, 1)); mixPose(_T, { p: _T.p.clone(), q: _T.q.clone() }, P4, rest); }
  hipAt(c, 0.012 * up - 0.01, -0.05 * work, 0.02 * work + 0.05 * rest); hips(c, 7 * work, lerp(-3, 14, up) * work * (1 - rest)); chest(c, (lerp(9, 3, up) + 6 * rest) * work, lerp(-9 + 21 * rest, 28, up) * work, -4 * up * work); knock(c, st.since);
  wield(c, h, props, 'axe', _T, k, rest < 0.3); elbow(c, 1, 1, lerp(-0.5, 0.2, up), -0.5, work); elbow(c, -1, 0.8, -0.8, -0.2, work);
  if (rest > 0) { palm(h, -1, m.x - 0.02, m.y + 0.56, m.z - r - 0.005, 0.1, 1, 0.1, 0, 0, 1, rest, rest >= 0.999); fingers(c, -1, 'flat', rest); lookAt(c, m.x, m.y + lerp(0.4, 2.2, sm(0.3, 0.9, rest)), m.z, 1); } else lookAt(c, _E.x, _E.y, _E.z, sm(0, 0.5, s.t));
  chips(props, s, st.hit, _E.x, _E.y, _E.z, 0.5, 0.9, -0.9, 3 + Math.floor(3 * hk(s.spell, st.hit)), CHIP, hk(s.spell, 7 + st.hit) < 0.4 ? BARK : WOOD);
  const back = 1 - sm(0, 0.5, left(s)); if (back > 0) { lean(c, -5 * back); chest(c, -4 * back); }
};
/** Hoe: over the head, into the row, and the pull toward him; half a step back each bout is the work point's. */
const till: Act = (s, c, h, props, w, m) => {
  const k = kitOf(s, 0.5), S = (t: number) => { const q = strokes(t, 1.6, s.ends === 'world' ? 1e9 : s.dur - 2.6 * s.rate, 1.25, s.spell, [4, 7], 1.2); return q.hit && q.since < 0.55 ? { ...q, up: 0 } : q; }, st = S(s.t), up = S(s.t + AHEAD).up, pull = st.hit ? sm(0.02, 0.4, st.since) * (1 - sm(0.42, 0.6, st.since)) : 0, x = m.x + 0.16 * Math.sin(st.bout * 1.9) + st.off * 0.05, work = sm(0.7, 1.5, s.t) * sm(0.6, 1.6, left(s));
  _E.set(x, m.y - 0.035, m.z + 0.03 - 0.2 * pull); _A0.set(0, -0.72, 0.69); _B0.set(0, -0.7, -0.72); _H1.set(0.03, 0.55, 0.3); _A1.set(0, 0.9, 0.45); swing(_T, 'hoe', st, V(0, 0.2, 1));
  hipAt(c, 0, -0.05 * work * (1 - up), -0.06 * work * (1 - up * 0.8) - 0.03 * pull); hips(c, lerp(24, 0, up) * work); chest(c, lerp(16, -7, up) * work); knock(c, st.since);
  wield(c, h, props, 'hoe', _T, k, true); for (const q of BOTH) elbow(c, q, 0.9, -0.6, -0.4, work); lookAt(c, x, m.y, m.z, sm(0, 0.4, s.t) * lerp(1, 0.6, up));
  chips(props, s, st.hit, _E.x, m.y + 0.02, _E.z, 0, 0.7, -1.1, 5, CLOD, SOIL, 0.6);
};
/** Hammer in the left hand, the right one holds: blows on a point; n of them if the job counts them. */
function hammer(c: Chan, h: Hands, props: Props, name: 'hammer' | 'mallet', st: Stroke, x: number, y: number, z: number, kit: Kit, high = 0.27) {
  const up = st.up; _E.set(x + st.off * 0.012, y, z); _A0.set(-0.42, -0.05, 0.9); _B0.set(0, -1, 0); _H1.set(x + 0.13, y + high, z - 0.17); _A1.set(-0.1, 0.92, -0.2); swing(_T, name, st, V(0, 0.2, 1));
  chest(c, lerp(4, -3, up), lerp(-3, 7, up), 0); knock(c, st.since, 0.7); wield(c, h, props, name, _T, kit, false); elbow(c, 1, 1, lerp(-0.4, 0.1, up), -0.4, kit.k);
}

/** A long piece from across before him onto his left shoulder: slid out to his left, swung round ahead, drawn back till it balances. u 0..1. */
const K0 = pose(), K1 = pose(), K2 = pose(), K3 = pose();
function liftOn(o: Pose, from: Pose, u: number) {
  onChest(K3, RIDE.piece.at); setPose(K1, 0.62, Math.max(from.p.y + 0.07, 0.62), 0.33, 0, 0, -Math.PI / 2); K2.p.copy(K3.p); K2.p.z += 0.55; K2.p.y += 0.03; K2.q.copy(K3.q); K0.p.copy(from.p); K0.q.copy(from.q); if (K0.q.dot(K1.q) < 0) K1.q.set(-K1.q.x, -K1.q.y, -K1.q.z, -K1.q.w);
  if (u < 0.35) return mixPose(o, K0, K1, sm5(0, 0.35, u)); if (u < 0.75) return mixPose(o, K1, K2, sm(0.35, 0.75, u)); return mixPose(o, K2, K3, sm5(0.75, 1, u));
}
/** the left hand under it by the shoulder, the right one steadying it until it lies there */
function shoulderHands(c: Chan, h: Hands, o: Pose, u: number) {
  const y = _a.set(0, 1, 0).applyQuaternion(o.q).clone(), near = (tx: number, tz: number) => { const k = clamp((tx - o.p.x) * y.x + (tz - o.p.z) * y.z, -0.8, 0.8); return _c.copy(o.p).addScaledVector(y, k).clone(); };
  const a = near(lerp(0.24, 0.262, u), lerp(0.3, 0.19, u)), b = near(-0.02, 0.32), r = 0.05, e = sm(0, 0.12, u);
  palm(h, 1, a.x, a.y - r, a.z, -0.6, 0.5, 0.3, 0, 1, 0.15, e, true); elbow(c, 1, 0.75, -0.9, 0.3, u); fingers(c, 1, 'hook'); const w = 1 - sm(0.55, 0.8, u); if (w > 0) { palm(h, -1, b.x, b.y - r * 0.8, b.z - 0.02, 0.6, 0.3, 0.7, 0, 0.9, 0.4, e, w >= 0.999); h.goals[1].w *= w; elbow(c, -1, 0.8, -0.6, -0.4); fingers(c, -1, 'hook'); }
}
/** Plane: sole on the wood all the way, the whole body goes along; the right hand keeps the log. */
const craft: Act = (s, c, h, props, w, m) => {
  const R = RIDE.wood, axis = _A0.set(1, 0, 0).applyQuaternion(_q.set(w.q.x, w.q.y, w.q.z, w.q.w).premultiply(_q2.setFromAxisAngle(UP, -mem.g.head))); if (axis.x < 0) axis.negate(); const yaw = Math.atan2(-axis.z, axis.x), bed = m.y, p = s.p, l = left(s);
  const half = lerp(0.038, 0.032, sm(0.05, 0.9, p)), lay = setPose(P1, m.x, bed + half, m.z, 0, yaw, 0), q = { p: lay.p.clone(), q: lay.q.clone() };
  // the log goes down on the bench, hands on it
  const down = sm5(0.3, 1.5, s.t), away = s.ends === 'world' ? 0 : clamp(1 - l / 2.1), CH1 = chapter(s, [1.1, 0.35, 1, 0.45, 0.4], 2.4, 3.9), look1 = CH1.i === 3 && !s.quick ? span(CH1.u, 0.05, 0.3, 0.75, 0.95) : 0, turn = CH1.i === 1 ? CH1.u : CH1.i > 1 ? 1 : 0, sweep = CH1.i === 4 || (s.quick && CH1.i === 3) ? span(CH1.t, 0.1, 0.6, CH1.len - 0.8, CH1.len - 0.2) : 0;
  onChest(P2, R.at); if (s.t < 1.5) { mixPose(P3, P2, q, down, 0.04); show(props, 'held', 'wood', P3); clasp(c, h, R, P3, 1, false); chest(c, 8 * down); lookAt(c, m.x, bed, m.z, sm(0, 0.4, s.t)); if (down >= 0.98) return; return; }
  const roll = turn * Math.PI * (CH1.i > 1 ? 1 : 1), log: Pose = { p: q.p, q: q.q.clone().multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), roll)) }; if (look1 > 0) { log.p = q.p.clone(); log.p.y += 0.16 * look1; log.q.multiply(_q.setFromAxisAngle(_b.set(0, 1, 0), -0.5 * look1)); }
  const planing = CH1.i === 0 || CH1.i === 2, per = s.quick ? 0.75 : 0.9, phase = CH1.t / per, f = phase % 1, fwd = f < 0.58 ? sm(0, 0.58, f) : 1 - sm5(0.6, 1, f), press = f < 0.58 ? 1 : 0, on = planing ? sm(0, 0.5, CH1.t) * sm(0, 0.5, CH1.len - CH1.t) : 0;
  const kit: Kit = { has: s.t > 1.95 && l > 2.7, k: sm5(2, 2.6, s.t) * sm5(2.8, 3.5, l), reach: Math.max(span(s.t, 1.5, 1.9, 2.05, 2.6), s.ends === 'world' ? 0 : span(3.5 - l, 0, 0.7, 0.85, 1.4)) };
  const o = _T, along = lerp(-0.04, 0.29, fwd) * 1, top = bed + half * 2 + (planing ? 0.03 * (1 - on) + (1 - press) * 0.006 : 0.05); o.p.set(m.x + axis.x * along, top, m.z + axis.z * along - (1 - on) * 0.05); o.q.setFromAxisAngle(UP, yaw + Math.PI / 2); if (press) o.q.multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), 0));
  const rest = 1 - on; if (rest > 0) o.p.lerp(_c.set(m.x + 0.3, bed + 0.001, m.z - 0.1), sm(0, 1, rest)), o.p.y += 0.06 * Math.sin(rest * Math.PI);   // (between strokes it lies on the bench by his left, under his hand)
  // hips over the forward foot at the end of a stroke, chest turning with it
  hipAt(c, 0.03 * (fwd - 0.4) * on, -0.012, 0.005); hips(c, 7, 5 * (fwd - 0.5) * on); chest(c, 9 + 3 * press * on, (lerp(-9, 13, fwd)) * on, 0);
  if (kit.reach > 0 || kit.has) { if (kit.reach > 0) { onChest(P4, setPose(P4, 0.13, 0.735, -0.1)); if (!kit.has) { palm(h, 1, P4.p.x, P4.p.y, P4.p.z, -0.4, 0.2, -0.9, 0, -1, -0.2, kit.reach); } elbow(c, 1, 0.8, 0.9, 0.35, kit.reach); }
    if (kit.has) { onChest(P4, setPose(P4, 0.13, 0.735, -0.11, -1.2, 0, 0)); mixPose(P3, P4, o, kit.k, 0.05); show(props, 'tool', 'plane', P3); const z = _a.set(0, 0, 1).applyQuaternion(P3.q), y = _b.set(0, 1, 0).applyQuaternion(P3.q), g = _c.copy(P3.p).addScaledVector(z, -0.05).addScaledVector(y, 0.052); palm(h, 1, g.x, g.y, g.z, z.x * 0.75 - 0.0, -0.15 + z.y, z.z + 0.6, -y.x, -y.y, -y.z, 1, true); fingers(c, 1, 'hook'); elbow(c, 1, 0.9, 0.1, -0.7, on); } }
  if (away <= 0) show(props, 'held', p < 0.93 ? 'wood' : 'piece-short', log)?.mesh?.scale.set(lerp(1, 1.12, p), lerp(1, 0.84, p), lerp(1, 0.84, p));
  const hx = m.x - axis.x * 0.27, hz = m.z - axis.z * 0.27; palm(h, -1, hx, bed + half * 2 + (look1 ? 0.16 * look1 : 0), hz, 0.15, -0.1, 1, 0, -1, 0, 1, look1 === 0); fingers(c, -1, 'hook'); elbow(c, -1, 0.9, 0.1, -0.6);
  if (turn > 0 && turn < 1) { const t2 = Math.sin(turn * Math.PI); chest(c, 0, 0, 0); h.goals[1].p.y += 0.015 * t2; }
  if (look1 > 0) { hipAt(c, 0, -0.03 * look1, -0.02 * look1); head(c, 0, 0, -9 * look1); eyes(c, 1 - 0.35 * look1); lookAt(c, m.x + 0.25, bed + 0.2, m.z, look1); } else lookAt(c, m.x + axis.x * along * 0.8 * on, bed + 0.05, m.z, 1);
  if (sweep > 0) { const q2 = wave(CH1.t, 1.1); palm(h, 1, m.x + 0.12 + 0.16 * q2, bed + half * 2 + 0.05, m.z - 0.02, -0.8, -0.15, 0.6, 0, -1, 0, sweep); fingers(c, 1, 'flat', sweep); if (CH1.t % 1.1 < 0.1) chips(props, s, 5000 + Math.floor(CH1.t / 1.1), m.x + 0.1, bed + 0.06, m.z, 0.9, 0.3, 0.2, 5, SHAVE, WOOD, 0.4); }
  if (planing && on > 0.9 && press && f > 0.12) chips(props, s, Math.floor(s.t / per) + 10, m.x + axis.x * along, top + 0.05, m.z + axis.z * along, 0.1, 0.8, -0.35, 2, SHAVE, 0xe6cfa2, 0.5);
  if (away > 0) { liftOn(P3, { p: log.p.clone(), q: log.q.clone().multiply(_q.setFromAxisAngle(_b.set(0, 0, 1), -Math.PI / 2)) }, away); show(props, 'held', 'piece', P3); shoulderHands(c, h, P3, away); chest(c, -8 * away, 16 * span(away, 0.1, 0.4, 0.6, 1)); }
};

/* ---------- which act a job is, and what it works on ---------- */
const ACTS: Record<string, Act> = {
  gather: (s, c, h, props, w) => pick(s, c, h, props, w.thing, poseOfWorld(P1, w.at, w.q), s.t, s.dur),
  stow: (s, c, h, props, w) => put(s, c, h, props, w.thing, poseOfWorld(P1, w.at, w.q), s.t, s.dur),
  craft, chop, till,
};

/* ---------- the character ---------- */
const IDQ = { x: 0, y: 0, z: 0, w: 1 };
export const dot: Character = {
  id: 'dot',
  timing: { delay: 0.15, half: { head: 0.09, chest: 0.13, arms: 0.08, body: 0.11 }, over: 0.12, hold: 0.3, pick: [0.12, 0.35, 0.45, 0.8], put: [0.15, 0.55, 0.7, 0.85], deeds: [40, 90], answer: 'line' },
  gait: { cycle: 0.56, loaded: 0.48, duty: 0.6, lift: 0.045, sway: 0.015, turnRate: 3, order: ['l', 'r'], pace: 0.6 },
  reach: { stand: { ground: 0.3, bench: 0.38, kneel: 0.4 }, up: 0.97, forward: 0.41, low: 0, hands: 2, ease: 0.06 },   // low 0: his own poses bring the hips along
  limits: {}, channels: CHANNELS, signs: [] as Sign[], deeds: [] as Deed[],
  half(n) { return /^leg/.test(n) ? 0.05 : /^finger/.test(n) ? 0.05 : /^eye|^lid/.test(n) ? 0.04 : undefined as unknown as number; },
  work(s, host) {
    if (mem.spell !== s.spell) { mem.spell = s.spell; mem.hits = 0; mem.item = -1; mem.veiled = false; }
    mem.host = host; mem.work = workOf(s, host); return mem.work;
  },
  ground(g: Ground, s, c) {
    mem.dt = s.dt; mem.jump = s.jump; GOALS = null; const m = mem.g; m.x = g.x; m.y = g.y; m.z = g.z; m.head = g.head; m.walk = g.walk.k; m.phase = g.walk.phase; m.at = g.atWork; m.to = g.toWork;
    for (const q of BOTH) { c[arm(q) + 11] = q * 0.35; c[arm(q) + 12] = -0.35; c[arm(q) + 13] = -0.9; fingers(c, q, 'rest'); }
    const a = Math.PI * 2 * (m.phase - 0.3), k = m.walk, load = s.holding ? 1 : 0, sw = Math.cos(a), stiff = clamp((s.wear - 0.3) / 0.4), low = s.charge < 0.3 ? 1 : 0;
    // he leans into it, hips over the bearing foot, chest turning against them, arms from the shoulder with bent elbows
    hipAt(c, sw * 0.01 * k, 0.008 * Math.cos(2 * a + 0.6) * k, 0); hips(c, 3.5 * k, -4 * sw * k, 1.8 * sw * k); chest(c, 1.5 * k, 8 * sw * k, -2.2 * sw * k); head(c, -4 * k, -4 * sw * k, 0);
    const armK = k * (1 - load) * (1 - low);
    for (const q of BOTH) { const f = -q * sw * 24 * armK * (q < 0 && stiff > 0.7 ? 1.3 : 1); free(c, q, f + 2, 0, 5 + 2 * k, 12 + 20 * armK + 10 * Math.max(0, f / 24) * k); }
    // standing: the weight goes from one foot to the other every ten seconds or so
    const still = 1 - k, side = noise(s.now / 9, 11); hipAt(c, 0.011 * side * still, -0.002, 0); hips(c, 0, 0, 1.6 * side * still); chest(c, 0.6 * noise(s.now / 4, 12) * still, 0, -1.4 * side * still);
    c[F.antX] += 0.16 * Math.cos(2 * a) * k; c[F.antZ] += 0.1 * sw * k;
  },
  task(s, c, h, props) {
    const w = mem.work; mem.settled = s.arrived ? mem.settled + s.dt : 0; busyHands = false; freeThing.on = false; if (!w) return; const act = ACTS[s.kind]; if (!act) return;
    if (!s.arrived) { coming(s, c, h, w); return; }
    const m = _M.set(0, 0, 0); toRoot(m as unknown as V3, w.mark ?? w.at); busyHands = true; act(s, c, h, props, w, m.clone());
  },
  load(s, c, h) {
    if (busyHands) return; const R = rideOf(s.holding); burden(c, R); clasp(c, h, R, R.at); if (stage) show(stage, 'held', R.shape, R.at, 1, true);
  },
  face(s, c, tint: Tint) { c[CH.light] += 0; void tint; void s; },
  gesture(g: Gesture, age, s, c, h) { void g; void age; void s; void c; void h; },
  react(e: Ev, s, c, h) { void e; void s; void c; void h; },
  rest(s, c) { void s; void c; },
  apply(c, rig) { applyDot(c, rig); },
};
let busyHands = false, stage: Props | null = null; const _M = V(0, 0, 0);
/** The things are drawn by whoever holds this (the loads need it too, which the contract hands no props). */
export const useStage = (p: Props | null) => { stage = p; };
/** The last second and a half of the way: eyes on it, arms coming up, hands open. */
function coming(s: Snap, c: Chan, h: Hands, w: Work) {
  if (s.speed < 0.02) return; const u = 1 - clamp(s.togo / (s.speed * 1.5)); if (u <= 0) return; const p = toRoot(_z, w.mark ?? w.at); lookAt(c, p.x, p.y, p.z, sm(0, 0.5, u)); if (s.holding) return;
  for (const q of BOTH) { free(c, q, 24, 0, 8, 40, sm(0.35, 1, u) * 0.8); fingers(c, q, 'open', u); } void h;
}
function workOf(s: Snap, host: Host): Work | null {
  if (!ACTS[s.kind]) return null; const y = host.ground(s.tx, s.tz), R = (stand: number, cap: number, thing: string, at: V3, q: Work['q'] = IDQ, tool: string | null = null, appears: 'now' | 'fly' = 'now'): Work => ({ thing, at, q, grips: [{ p: at, along: v3(1), out: v3(0, 1), r: 0.05, as: 'under' }], mark: null, count: 0, tool, stand, cap, appears });
  const slot = (what: string, n = 0) => host.slot(what as never, n), it = typeof s.data.item === 'number' ? host.item(s.data.item) : null;
  switch (s.kind) {
    case 'gather': { const kind = it?.kind ?? 'wood', r = rideOf(kind).r; if (it) mem.item = s.data.item as number; const x = it?.x ?? s.tx, z = it?.z ?? s.tz, a = (it?.ry ?? 0) / 2; return R(0.3, 0.35, kind, v3(x, host.ground(x, z) + r, z), { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }); }
    case 'stow': { const q = slot('stack'); return R(0.3, 0.35, s.holding || 'wood', q?.at ?? v3(s.tx, y + 0.05, s.tz), q?.q ?? IDQ); }
    case 'craft': { const b = slot('bench'); return R(0.36, 0.75, 'wood', b?.at ?? v3(s.tx, y + 0.495, s.tz), b?.q ?? IDQ, 'plane'); }
    case 'chop': return R(0.51, 1.3, 'tree', v3(s.tx, y, s.tz), IDQ, 'axe');
    case 'till': return R(0.5, 1.3, 'plot', v3(s.tx, y, s.tz), IDQ, 'hoe');
  }
  return null;
}

/* ---------- channels to joints ---------- */
const turnJ = (rig: Rig, n: string, x: number, y: number, z: number) => { const j = rig.joints[n], o = j.node as THREE.Object3D, r = j.rest.q; o.quaternion.set(r.x, r.y, r.z, r.w).multiply(euler(x, y, z)); };
const _t = V(0, 0, 0), _t2 = V(0, 0, 0), _pole = V(0, 0, 0), _bq = new THREE.Quaternion(), _fq = new THREE.Quaternion();
function applyDot(c: Chan, rig: Rig) {
  const body = rig as Body, J = rig.joints; applyBase(c, rig);
  const B = J.JBody.node as THREE.Object3D, C = J.JChest.node as THREE.Object3D; B.updateMatrix(); C.updateMatrix(); mem.chest.multiplyMatrices(B.matrix, C.matrix); mem.chestQ.copy(B.quaternion).multiply(C.quaternion);
  turnJ(rig, 'JAntenna', c[F.antX], 0, c[F.antZ]);
  const open = clamp(1 + c[F.open], 0.06, 1.2) * (1 - 0.94 * clamp(c[CH.lids])), wide = c[F.wide];
  for (const S of ['L', 'R']) {
    const e = J['JEye' + S], o = e.node as THREE.Object3D, l = J['JLid' + S]?.node as THREE.Object3D | undefined; o.position.set(e.rest.p.x + 0.022 * c[CH.eyeX], e.rest.p.y + 0.016 * c[CH.eyeY], e.rest.p.z); o.scale.set(1 + 0.22 * wide, open * (1 + 0.14 * wide), 1); if (l) l.scale.y = 0.001;
  }
  (J.JMouth.node as THREE.Object3D).scale.set(1, 1 + c[F.mouth], 1);
  for (const s of BOTH) {
    const a = arm(s), S = s > 0 ? 'L' : 'R', L = body.arms.find((q) => q.spec.name === S.toLowerCase());
    turnJ(rig, 'JArm' + S, c[a], c[a + 1], c[a + 2]); turnJ(rig, 'JFore' + S, c[a + 3], 0, 0); turnJ(rig, 'JHand' + S, c[a + 4], 0, c[a + 5]);
    if (J['JFingers' + S]) { turnJ(rig, 'JFingers' + S, 0, 0, -s * c[a + 6]); turnJ(rig, 'JTips' + S, 0, 0, -s * c[a + 7]); turnJ(rig, 'JThumb' + S, c[a + 8], s * c[a + 9], -s * c[a + 10]); }
    if (L) { L.pole.set(c[a + 11], c[a + 12], c[a + 13]); if (L.pole.lengthSq() < 1e-4) L.pole.set(s * 0.35, -0.35, -0.9); }
    // knees point ahead whatever the hips do (a pole that bowed with them would come to lie along the leg in a squat, and the knee flip)
    const K = body.legs.find((q) => q.spec.name === S.toLowerCase()); if (K) K.pole.set(s * (0.12 + 0.35 * clamp(-c[CH.bodyY] / 0.15)), 0.35, 1).normalize().applyQuaternion(_bq.copy(B.quaternion).invert());
    // a leg of its own posing, where the feet are not planted
    if (c[CH.feet] < 0.999) legOwn(c, s, body, B);
    if (J['JToe' + S]) turnJ(rig, 'JToe' + S, c[CH.feet] < 0.5 ? -clamp(c[leg(s) + 4], 0, 0.9) : 0, 0, 0);
  }
  freeThing.short = 0; fit(body); elbows(body); fit(body);
}
/** The sole at its place in the root's frame, turned about the ball of the foot as the heel comes up. */
function legOwn(c: Chan, s: S1, body: Body, B: THREE.Object3D) {
  const L = body.legs.find((q) => q.spec.name === (s > 0 ? 'l' : 'r')) as Limb | undefined; if (!L?.bones || !L.end || !L.lo) return; const l = leg(s), yaw = c[l + 3], heel = c[l + 4], ball = 0.06, sp = L.markP;
  _fq.copy(euler(0, yaw, 0)); _t.set(-sp.x, 0, ball - sp.z).applyQuaternion(_fq); _t.x += c[l]; _t.y += c[l + 1]; _t.z += c[l + 2]; _fq.copy(euler(heel, yaw, 0)); _t2.set(0, sp.y, ball).applyQuaternion(_fq); _t.sub(_t2);
  _bq.copy(B.quaternion).invert(); _t.sub(B.position).applyQuaternion(_bq); _pole.set(Math.sin(yaw) * 0.9, c[l + 4] > 0.6 ? 0 : 0.5, 1).applyQuaternion(_bq); twoBone(L.up, L.lo, L.bones, _t, _pole);
  L.end.quaternion.copy(_q.copy(L.up.quaternion).multiply(L.lo.quaternion)).invert().multiply(_bq).multiply(_fq).multiply(_q2.copy(L.restUp).multiply(L.restLo).multiply(L.restEnd));
}
