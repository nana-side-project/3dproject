// Dot as he acts (docs/proposals/look-acting/DESIGN.md 2.1, 3, 4.2): earnest, a little too quick, then corrects himself.
// He leans into work from the ankles, says "does it hold?" with his hands, and turns away when it does.
//
// A job is written as sums of its own clock: where the thing is, where the hands lie on it, how the body goes along. Nothing
// here tells the island anything or draws lots; what a job shows is what the snapshot says, never what comes of it.
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Deed, type Ev, type Gesture, type Ground, type HandGoal, type Id, type Hands, type Host, type Props, type Rig, type Shape, type Sign, type Snap, type Tint, type V3, type Work } from './types';
import type { Body, Limb } from './rig';
import { applyBase } from './plain';
import { BOTH as BOTH_HOLD, GIVEN, forkLength, passOn, type Thing } from './props';
import { built, deedOf, itemNear, passer, sea } from './deeds';
import { people } from './state';
import { litter } from './litter';
import { FILM } from '../../live/film';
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
  headM: new THREE.Matrix4(), n: 0, next: '', far: v3(), raft: null as V3 | null, shown: false, body: null as Body | null, settled: 0, hands: null as Hands | null, calm: 1, straight: false, hits: 0, dt: 0.016, jump: false, fork: 0.55, wasWalk: 0, item: -1, veiled: false, bulk: 1, load: 0, carried: 0, back: 0, push: 0, near: false,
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

/** who turns his head (gaze.ts, by way of the props) */
let GAZE: { look(at: V3, w: number, share?: number, key?: string): void } | null = null;
/** look at a point of his own frame: eyes, head, and the chest past 35 degrees */
function lookAt(c: Chan, x: number, y: number, z: number, k = 1) {
  if (GAZE) { toWorld(_z, x, y, z); GAZE.look(_z, 0.9 * k, lerp(0.72, 0.36, sm(0.3, 0.6, c[CH.bodyPitch] + c[CH.chestPitch])), 'job'); return; }   // (bent over his work already, he looks down with his eyes: else all that is seen of him is the top of his head)
  const yaw = Math.atan2(x, z), over = Math.sign(yaw) * Math.max(0, Math.abs(yaw) - 0.6), eye = 0.85 + c[CH.bodyY], pitch = -Math.atan2(y - eye, Math.max(0.12, Math.hypot(x, z - c[CH.bodyZ]))), p = clamp(Math.min(pitch, 0.66 + 0.2 * (c[CH.bodyPitch] + c[CH.chestPitch])) - c[CH.bodyPitch] - c[CH.chestPitch], -0.6, 0.85) * k, yw = clamp(yaw - over * 0.4 - c[CH.chestYaw] - c[CH.bodyYaw], -1.35, 1.35) * k;
  add(c, CH.chestYaw, over * 0.4 * k); add(c, CH.neckPitch, p * 0.3); add(c, CH.headPitch, p * 0.7); add(c, CH.neckYaw, yw * 0.2); add(c, CH.headYaw, yw * 0.8); c[CH.eyeY] = clamp(-p * 0.6, -1, 1); c[CH.eyeX] = clamp(yw * 0.6, -1, 1);
}
const lookW = (c: Chan, p: V3, k = 1) => { toRoot(_z, p); lookAt(c, _z.x, _z.y, _z.z, k); };

/** Down to a thing before his feet: bent at the hips with a straight back, seat behind the heels, face kept up */
const squat = (c: Chan, k: number, deep = 1) => { k *= mem.calm; hipAt(c, 0, -0.15 * k * deep, -0.1 * k); hips(c, 41 * k * lerp(0.75, 1, deep)); chest(c, 15 * k); };
/** On both knees, seat over the heels: d 0..1 down */
function kneel(c: Chan, d: number, fwd = 0) {
  d *= mem.calm;   if (d <= 0) return; hipAt(c, 0, -0.172 * sm(0.1, 1, d), 0.02 * d + fwd); hips(c, 6 * d); c[CH.feet] = Math.min(c[CH.feet], 1 - sm(0, 0.12, d));
  for (const s of BOTH) { const k = sm(s > 0 ? 0.05 : 0.35, s > 0 ? 0.55 : 0.9, d); sole(c, s, lerp(0.077, 0.085, k), 0.03 * 4 * k * (1 - k), lerp(0.008, -0.075, k), 4, 68 * k); }
}
/** On the ground, legs before him (up 0) or knees drawn up (up 1): d 0..1 down */
function sit(c: Chan, d: number, up = 0) {
  d *= mem.calm;   if (d <= 0) return; const k = sm(0, 0.8, d); hipAt(c, 0, -0.232 * k, -0.05 * k - 0.05 * 4 * k * (1 - k)); hips(c, 34 * 4 * k * (1 - k) * 0.8); c[CH.feet] = Math.min(c[CH.feet], 1 - sm(0, 0.1, d));
  for (const s of BOTH) { const q = sm(s > 0 ? 0.55 : 0.72, s > 0 ? 0.82 : 1, d); sole(c, s, lerp(0.077, lerp(0.12, 0.085, up), q), 0.025 * 4 * q * (1 - q), lerp(0.008, lerp(0.21, 0.13, up), q), lerp(4, lerp(14, 4, up), q)); }
}

/* ---------- things: one narrow door to whatever draws them (props.ts) ---------- */
interface Shown { at(on: string, p: V3, q: { x: number; y: number; z: number; w: number }): unknown; scaled?(s: number): Shown; mesh?: THREE.Object3D | null }
const _sq = new THREE.Quaternion(), _sp = v3(), _sq2 = new THREE.Quaternion(), HANDY = /^(hammer|mallet|axe|hoe|sickle|blade|plane|fork)$/, AT_Y = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), ON_Y = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
/** what stands for a shape the island's stock does not have */
const using: Record<string, string> = {};
interface Form { as: string; s: readonly [number, number, number]; len?: number; flat?: boolean }
/** (each with its long side along y; flat: the stock's own lies along x) */
const FORM: Record<string, Form> = {
  post: { as: 'post', s: [1, 1, 1], len: 1.7 }, beam: { as: 'piece', s: [1, 1, 1], len: 1.9 }, 'beam-short': { as: 'piece', s: [1, 0.79, 1], len: 1.5 }, board: { as: 'plank', s: [3.5, 0.8, 0.47], len: 2.1, flat: true }, stake: { as: 'piece', s: [0.82, 0.369, 0.82], len: 0.7 }, 'long-post': { as: 'long', s: [1.4, 0.95, 1.4], len: 2.5 }, cane: { as: 'long', s: [0.5, 0.5, 0.5], len: 1.3 },
  husk: { as: 'coconut', s: [1.15, 0.7, 0.9] }, fruit: { as: 'coconut', s: [0.45, 0.45, 0.45] }, peg: { as: 'piece', s: [0.39, 0.0895, 0.39], len: 0.17 }, seed: { as: 'shell', s: [0.22, 0.4, 0.22] }, clay: { as: 'stone', s: [0.5, 0.5, 0.5] }, tuft: { as: 'grass', s: [0.32, 0.42, 0.32] }, drift: { as: 'coconut', s: [1, 1, 1] },
};
const LIES = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2), STANDS = LIES.clone().invert();
/** Show a thing at a pose of his own frame, or on his chest. */
function show(props: Props, key: string, shape: string, o: Pose, size = 1, onBody = false): Shown | null {
  const P = props as unknown as { it?(k: string, s: string): Shown }; if (!P.it) return null; const F = FORM[shape]; let t = P.it(key, using[shape] ?? shape), q0 = o.q; if (!t.mesh && F && !using[shape]) t = P.it(key, using[shape] = F.as); t.scaled?.(size);
  if (t.mesh && !HANDY.test(shape)) { const f = using[shape] ? F : null; t.mesh.scale.set(f ? f.s[0] : 1, f ? f.s[1] : 1, f ? f.s[2] : 1); if (f?.flat) t.mesh.quaternion.copy(STANDS); else t.mesh.quaternion.identity(); }
  // (a tool of the plain kind has its handle along y and its edge toward z: turned to lie as those of dot-dogu.glb)
  if (HANDY.test(shape) && t.mesh && !('state' in t.mesh.userData)) { q0 = _sq2.copy(o.q).multiply(shape === 'axe' ? ON_Y : AT_Y); o = { p: o.p, q: q0 }; }
  if (onBody) { _sp.x = o.p.x; _sp.y = o.p.y - REST.chest; _sp.z = o.p.z; t.at('JChest', { ..._sp }, { x: o.q.x, y: o.q.y, z: o.q.z, w: o.q.w }); }
  else { toWorld(_sp, o.p.x, o.p.y, o.p.z); _sq.setFromAxisAngle(UP, mem.g.head).multiply(o.q); t.at('world', { ..._sp }, { x: _sq.x, y: _sq.y, z: _sq.z, w: _sq.w }); }
  return t;
}
const veil = (on: boolean) => { if (on && mem.item >= 0) (stage as unknown as { veil?(n: number): void } | null)?.veil?.(mem.item); };
interface Loose { bits?: { fly(n: number, p: V3, dir: V3, size: V3, color: number, floor: number, seed: number, spread?: number): void }; ropes?: { r: number; start(p: V3): any; to(p: V3, sag?: number): any }[] }
/** Loose stuff thrown from a point at each new contact. */
function chips(props: Props, s: Snap, hit: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, n: number, size: V3, color: number, spread = 0.8) {
  if (hit <= mem.hits) return; mem.hits = hit; const b = (props as unknown as Loose).bits; if (!b) return; b.fly(n, { ...toWorld(_p, x, y, z) }, { ...turnW(_y, dx, dy, dz) }, size, color, mem.g.y, s.spell * 31 + hit, spread);
}
/** A rope through points of his own frame, sagging between them. */
function rope(props: Props, i: number, pts: readonly (readonly [number, number, number, number?])[], r = 0.009) { const R = (props as unknown as Loose).ropes?.[i]; if (!R) return; R.r = r; pts.forEach((p, n) => { const w = { ...toWorld(_p, p[0], p[1], p[2]) }; if (n) R.to(w, p[3] ?? 0); else R.start(w); }); }

/** The tools of dot-dogu.glb: handle along +z; where the hands go on it, where the edge is, which side works. */
const TOOL: Readonly<Record<string, { l: number; r: number; edge: readonly [number, number]; side: 1 | -1; rad: number }>> = {
  hammer: { l: 0, r: 0, edge: [-0.05, 0.17], side: -1, rad: 0.013 }, mallet: { l: 0, r: 0, edge: [-0.024, 0.17], side: -1, rad: 0.013 }, axe: { l: 0.115, r: 0, edge: [0.09, 0.329], side: 1, rad: 0.013 },
  hoe: { l: -0.02, r: 0.17, edge: [-0.036, 0.6], side: -1, rad: 0.013 }, sickle: { l: 0.01, r: 0, edge: [-0.09, 0.215], side: -1, rad: 0.013 }, blade: { l: 0, r: 0, edge: [-0.01, 0.11], side: -1, rad: 0.012 },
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
  wood: ride('wood', 'arms', 0.6, 0.038, 0.13, 0, 0.435, 0.24), piece: ride('piece', 'shoulder', 0.8, 0.05, 0.13, 0.34, 0.70, 0.07, Math.PI / 2 - 0.40, 0, 0), plank: { ...ride('plank', 'under', 0.4, 0.025, 0.15, 0.262, 0.46, 0.05), at: { p: new THREE.Vector3(0.262, 0.46, 0.05), q: new THREE.Quaternion(0.5, -0.5, 0.5, 0.5) } },
  grass: ride('grass', 'hug', 0.3, 0.1, 0.1, 0.02, 0.50, 0.255, 0, 0, Math.PI / 2 - 0.12), stone: ride('stone', 'belly', 0.8, 0.12, 0.12, 0, 0.475, 0.275), shell: ride('shell', 'hand', 0, 0.03, 0, 0.2, 0.44, 0.25),
  coconut: ride('coconut', 'two', 0.2, 0.08, 0.08, 0, 0.47, 0.265), drift: ride('drift', 'two', 0.2, 0.06, 0.06, 0, 0.47, 0.265),
};
const HUTS = ['post', 'beam', 'beam-short', 'board', 'stake'] as const, HUT: Record<string, Ride> = {}; for (const f of HUTS) HUT[f] = { ...RIDE.piece, shape: f };
/** what the n-th part of the hut is */
const hutForm = (n: number) => n < 4 ? 'post' : n < 8 ? n % 2 ? 'beam-short' : 'beam' : n < 18 ? 'board' : 'stake';
const rideOf = (kind: string) => kind === 'piece' && mem.next === 'hut' ? HUT[hutForm(mem.n)] : RIDE[kind] ?? RIDE.coconut;
/** His hands on the thing he carries, wherever it is now (o: its pose in his frame, or on his chest). */
function clasp(c: Chan, h: Hands, R: Ride, o: Pose, w = 1, onBody = true, scoop = 0) {
  const X = _a.set(1, 0, 0).applyQuaternion(o.q); const { x, y, z } = o.p;
  // (scoop 1: from behind with the fingers under it, as a thing is taken from the ground; 0: it lies on palms and forearms)
  if (R.way === 'arms') for (const s of BOTH) { const k = s * (X.x >= 0 ? 1 : -1) * R.half, f = scoop * 1.1, ny = Math.cos(f), nz = Math.sin(f); palm(h, s, x + X.x * k, y + X.y * k - R.r * ny, z + X.z * k - R.r * nz, -s * lerp(0.5, 0.2, scoop), 0.12 * (1 - scoop) - nz * 0.85, 0.85 * ny, 0, ny, nz, w, true, onBody); elbow(c, s, 0.75, -0.6, -0.45, w); fingers(c, s, 'hook', w); }
  else if (R.way === 'belly') for (const s of BOTH) { palm(h, s, x + s * R.half * 0.72, y - R.r * 0.72, z + 0.02, -s * 0.45, 0, 0.9, -s * 0.72, 0.72, 0, w, true, onBody); elbow(c, s, 1, -0.35, -0.6, w); fingers(c, s, 'hook', w); }
  else if (R.way === 'two') for (const s of BOTH) { palm(h, s, x + s * R.r * 0.92, y - R.r * 0.35, z + 0.01, -s * 0.2, -0.15, 1, -s * 0.9, 0.42, 0, w, true, onBody); elbow(c, s, 0.9, -0.5, -0.6, w); fingers(c, s, 'hook', w); }
  else if (R.way === 'hug') { palm(h, 1, x + 0.05, y + R.r * 0.75, z + R.r * 0.66, -0.9, -0.1, 0.35, 0, -0.75, -0.66, w, true, onBody); palm(h, -1, x - 0.07, y - R.r * 0.97, z + 0.01, 0.75, -0.1, 0.6, 0, 1, -0.15, w, true, onBody); elbow(c, 1, 1, 0.05, 0.1, w); elbow(c, -1, 1, -0.5, -0.3, w); fingers(c, 1, 'flat', w); fingers(c, -1, 'hook', w); }
  else if (R.way === 'shoulder') { const Y = _b.set(0, 1, 0).applyQuaternion(o.q), e = Y.z < 0 ? -1 : 1; palm(h, 1, x + Y.x * e * 0.1, y - 0.047 + Y.y * e * 0.1, z + Y.z * e * 0.1, -0.35, 0.1, 0.9, 0, 1, -0.1, w, true, onBody); elbow(c, 1, 0.75, -0.9, 0.5, w); fingers(c, 1, 'hook', w); }
  else if (R.way === 'under') { palm(h, 1, x + 0.0, y - 0.18, z + 0.08, -0.35, -0.1, 0.9, 0, 1, 0, w, true, onBody); elbow(c, 1, 0.8, 0, -0.8, w); fingers(c, 1, 'hook', w); }
  else { palm(h, 1, x + 0.01, y + R.r * 0.9, z - 0.01, -0.2, -0.45, 0.85, -0.1, -0.85, -0.45, w, true, onBody); elbow(c, 1, 0.8, -0.5, -0.6, w); fingers(c, 1, 'pinch', w); }
}
/** Where a long piece rides, in his own frame: it goes with his chest, but his forearm keeps it level, a little up ahead, however he bows and sways
 *  (rigid on the chest its end went down through the bench he had it from). */
const bySide = (o: Pose, at: Pose = RIDE.piece.at) => {
  onChest(o, at); const y = _a.set(0, 1, 0).applyQuaternion(o.q); o.q.setFromAxisAngle(UP, 0.4 * Math.atan2(y.x, y.z)).multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), Math.PI / 2 - 0.12)); o.p.y = lerp(o.p.y, 0.6, 0.7); o.p.x = Math.max(o.p.x, 0.335); return o;
};
const _ci = new THREE.Matrix4();
/** What it weighs on him, 0..1: by its kind, and by how big this one is (items.ts gives each its size, .8 to 1.25). */
const massOf = (R: Ride) => clamp(R.heavy * (1 + 0.9 * (mem.bulk - 1)));
/** The body under a load: leaning against it, chest back, knees bent; each step sinks and the trunk goes over the foot that bears, late;
 *  now and then he hitches it up again. All of it by what the thing weighs. */
function burden(c: Chan, R: Ride, k = 1) {
  const w = massOf(R) * k, g = mem.g, turn = Math.PI * 2, over = Math.cos((g.phase - 0.11) * turn) * g.walk, late = Math.cos((g.phase - 0.18) * turn) * g.walk, sink = (0.5 + 0.5 * Math.cos((g.phase + 0.05) * turn * 2)) * g.walk;   // (written a fifth of a step ahead: the springs bring it that much later)
  const h = mem.carried % 3.4, dip = k >= 1 ? span(h, 2.5, 2.68, 2.7, 2.84) * w : 0, up = k >= 1 ? span(h, 2.72, 2.88, 2.94, 3.3) * w : 0;   // (the hitch)
  // (a long piece lies along his left side on hand and forearm, outside the head, which is wider than his shoulders: the chest leans away under it and the free arm hangs)
  if (R.way === 'shoulder' || R.way === 'under') { hips(c, 13 * w); chest(c, 10 * w, 0, -20 * w * (R.way === 'shoulder' ? 0.6 : 1)); head(c, -21 * w, 0, (R.way === 'shoulder' ? 5 : 9) * k * w + 1.5 * k); hipAt(c, -0.028 * w, 0, -0.012 * w); if (k > 0.5 && R.way === 'shoulder') free(c, -1, 4 + 9 * late, 0, 15, 20, sm(0.5, 1, k) * Math.min(1, 1.3 * w)); }
  else { lean(c, -15 * w); chest(c, -18 * w); head(c, 27 * w); }
  if (R.way === 'hug') head(c, 0, -14 * k, 12 * k);
  hipAt(c, 0.06 * over * w, (R.way === 'shoulder' ? -0.05 - 0.056 * sink : -0.04 - 0.07 * sink) * w, 0); hips(c, 0, 0, (R.way === 'shoulder' ? -5 : -9) * over * w); chest(c, 9 * sink * w, 0, -13 * late * w); head(c, -5 * sink * w, 0, 9 * late * w);
  hipAt(c, 0, -0.035 * dip + 0.03 * up, 0); chest(c, 7 * dip - 8 * up); head(c, -4 * dip + 5 * up);
}

/* ---------- the three moves everything begins and ends with ---------- */
/** PICK: looks, reaches, sets his grip; takes up the slack and it does not come yet; the legs bring it off the ground at the length of
 *  his arms, the back brings it up against him, and it settles. A light thing just comes. from: how it lies, in his frame. */
function pick(s: Snap, c: Chan, h: Hands, props: Props, kind: string, from: Pose, t: number, dur: number) {
  if (mem.item >= 0 && t < 0.3 * dur) mem.bulk = mem.host?.item(mem.item)?.s ?? 1; else if (mem.item < 0) mem.bulk = 1;
  const R = rideOf(kind), W = massOf(R), [a, b] = dot.timing.pick, d = lerp(0.42, 0.52, W), m = lerp(0.6, 0.72, W), e = lerp(0.78, 0.9, W), u = t / dur, low = from.p.y < 0.3;
  const q = clamp((u - d) / (m - d)), A = q ** lerp(1, 1.6, W) * q * (3 - 2 * q), B = sm5(m - 0.02, e, u), down = eager(clamp(u / b)), legs = down * (1 - 0.75 * A - 0.25 * B), back = down * (1 - 0.15 * A - 0.85 * B);
  const slack = W * span(u, b + 0.02, b + 0.07, d - 0.03, d + 0.02), pull = W * span(u, d - 0.05, d + 0.02, d + 0.07, m), heave = W * span(u, m - 0.02, m + 0.08, e - 0.08, e + 0.03), sinks = W * span(u, e - 0.07, e, e + 0.01, 1.02);
  if (low) { const k = mem.calm; hipAt(c, 0, -0.16 * legs * k, -0.125 * legs * k); hips(c, 40 * back * k); chest(c, 13 * back * k); const up = sm(b - 0.08, b + 0.08, u); head(c, (-12 - 12 * up) * back * k, 0, 7 * back * k); } else { lean(c, 5 * back); chest(c, 14 * back); }
  burden(c, R, B); hipAt(c, 0, 0.018 * slack - 0.03 * pull - 0.045 * sinks, -0.02 * pull); chest(c, -6 * slack + 6 * pull - 9 * heave + 5 * sinks); lean(c, -6 * heave); head(c, 5 * pull + 6 * heave - 4 * sinks);
  // (at the length of his arms before his knees, then up)
  onChest(P2, R.at); setPose(P4, lerp(from.p.x, P2.p.x, 0.6), low ? lerp(0.32, 0.15, W) : (from.p.y + P2.p.y) / 2 + 0.03, low ? Math.max(0.25, from.p.z - 0.03) : lerp(from.p.z, P2.p.z, 0.75)); mixPose(P3, from, P2, 0.3 * A + 0.7 * B); P3.p.copy(from.p).addScaledVector(_a.copy(P4.p).sub(from.p), A).addScaledVector(_a.copy(P2.p).sub(P4.p), B);
  const up = 0.5 * A + 0.5 * B; lookAt(c, P3.p.x, P3.p.y, P3.p.z, (1 - 0.75 * sm(e - 0.1, 1, u)) * (1 - (low ? 0.6 : 0) * sm(b - 0.06, b + 0.1, u)) * sm(-0.02, a, u + 0.02));   // (once he has it he looks up over it: bent and looking straight down he showed nobody his face)
  { const tries = Math.max(slack, pull, 0.8 * heave); if (tries > 0) { c[F.open] = Math.min(c[F.open], -0.42 * tries); c[F.wide] += 0.12 * tries; c[F.mouth] = Math.min(c[F.mouth], -0.35 * tries); } dotGlad(c, W * span(u, e - 0.06, e, 0.97, 1.04)); }
  const go = sm5(a * 0.35, b, u), near = sm(b - 0.03, b + 0.02, u), gap = 0.05 * (1 - near);
  // the hands come open from the outside, stop a finger's breadth off, close
  P4.q.copy(P3.q); P4.p.copy(P3.p); P4.p.y -= gap * 0.6; if (go > 0) { clasp(c, h, R, P4, go, false, low ? 1 - sm(0.4, 0.95, up) : 0); for (const x of BOTH) if (h.goals[hand(x)].w > 0) { const g = h.goals[hand(x)], k = 1 - near; turnW(_y, x * 0.035 * k, 0, 0); g.p.x += _y.x; g.p.z += _y.z; g.claims = near >= 1; fingers(c, x, 'open', k); } }
  if (u >= b) { veil(true); const T = show(props, 'held', R.shape, P3); if (A > 0) { loose(h, T, P3, true, true); settle(h, P3, from, 1 - sm(0.02, 0.6, A)); } }
}
/** The body goes along so that the hands on a thing at `now` can lie as far on it at `to`, k 0..1 of the way there. */
function settle(h: Hands, now: Pose, to: Pose, k: number) {
  const B = mem.body; freeThing.help = k; if (!B || k <= 0) return; _uq.setFromAxisAngle(UP, mem.g.head); _lq.copy(to.q).multiply(_eq.copy(now.q).invert());
  for (let i = 0; i < 2; i++) { const g = h.goals[i]; wristOf(freeThing.aim[i], g, B.arms[i]); freeThing.aim[i].sub(now.p).applyQuaternion(_lq).add(to.p); }
}
/** PUT: takes it on his legs, the back bends to its place, the legs let it down, slower the nearer; his hands stay on it till it lies, then off,
 *  and he straightens; the flat push that is his way of asking "does it hold?" */
function put(s: Snap, c: Chan, h: Hands, props: Props, kind: string, to: Pose, t: number, dur: number, ask = true) {
  const R = rideOf(kind), W = massOf(R), [a, , o, f] = dot.timing.put, b = lerp(0.52, 0.67, W), u = t / dur, low = to.p.y < 0.3, A = sm5(lerp(0.02, 0.06, W), lerp(0.36, 0.5, W), u), q = clamp((u - lerp(0.2, 0.27, W)) / (b - lerp(0.2, 0.27, W))), B = 1 - (1 - q) ** lerp(1, 1.5, W) * (1 - q * q * (3 - 2 * q)), go = 0.45 * A + 0.55 * B, back = sm(ask ? 0.95 : f - 0.03, ask ? 1.12 : 1, u);
  const legs = (0.2 * A + 0.8 * B) * (1 - back), bend = (0.75 * A + 0.25 * B) * (1 - back), brace = W * span(u, 0, 0.07, 0.1, 0.22), bears = W * span(u, 0.3, 0.42, b - 0.04, b + 0.04), eased = W * span(u, o, f, 0.95, 1.1);
  if (low) { const k = mem.calm * clamp(1.15 - to.p.y * 1.5); hipAt(c, 0, -0.15 * legs * k * (1 - 0.1 * W), (-0.085 * legs - 0.015 * bend) * k); hips(c, 41 * bend * k); chest(c, 15 * bend * k); } else { lean(c, 5 * bend); chest(c, 12 * bend); }
  burden(c, R, 1 - B); hipAt(c, 0, -0.03 * brace + 0.012 * eased, -0.01 * bears); chest(c, -6 * brace - 5 * bears - 4 * eased); hips(c, -4 * bears); head(c, 4 * bears);
  onChest(P2, R.at); setPose(P4, lerp(to.p.x, P2.p.x, 0.5), low ? lerp(0.32, 0.18, W) : (to.p.y + P2.p.y) / 2 + 0.05, lerp(to.p.z, P2.p.z, 0.5)); mixPose(P3, P2, to, go); P3.p.copy(P2.p).addScaledVector(_a.copy(P4.p).sub(P2.p), A).addScaledVector(_a.copy(to.p).sub(P4.p), B); const T = show(props, 'held', R.shape, P3);
  lookAt(c, to.p.x, to.p.y, to.p.z, sm(0, a, u) * (1 - 0.6 * back));
  const off = sm(o - 0.03, f, u); if (off >= 1) breathe(W); clasp(c, h, R, P3, 1, false, low ? sm(0.2, 0.85, go) : 0); if (B < 1) { loose(h, T, P3, true, true); settle(h, P3, to, sm(0.35, 0.92, go)); }
  for (const x of BOTH) { const g = h.goals[hand(x)]; if (g.w <= 0) continue; if (off > 0) { g.claims = false; turnW(_y, x * 0.06 * off, 0.02 * off, -0.03 * off); g.p.x += _y.x; g.p.y += _y.y; g.p.z += _y.z; fingers(c, x, 'open', off); } }
  if (off > 0) for (const x of BOTH) { const g = h.goals[hand(x)]; g.w *= 1 - sm(f, 0.98, u) * (ask && x > 0 ? 0 : 1); if (ask && x > 0 && g.w > 0) { const p = span(u, f - 0.02, f + 0.05, 0.95, 1.01); palm(h, 1, to.p.x + 0.04, to.p.y + R.r, to.p.z, -0.3, -0.1, 1, 0, -1, 0, p, p >= 0.999); fingers(c, 1, 'flat', p);  } }
}
/** The load is off him: a breath, as big as what he carried (state below draws it). Begun once for each load. */
const rid = { t: 9, w: 0, done: true };
const breathe = (w: number) => { if (rid.done) return; rid.done = true; rid.t = 0; rid.w = w; };

/* ---------- jobs ---------- */
type Act = (s: Snap, c: Chan, h: Hands, props: Props, w: Work, m: THREE.Vector3) => void;   // m: the thing's place in his own frame
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), _E = V(0, 0, 0), _A0 = V(0, 0, 0), _B0 = V(0, 0, 0), _H1 = V(0, 0, 0), _A1 = V(0, 0, 0), _B1 = V(0, 0, 0);
/** Tool out of the back pack and in again: has it, how far from pack to work (k), how far the hand is on its way to the pack. */
interface Kit { has: boolean; k: number; reach: number }
const kitOf = (s: Snap, t0: number, out = 2.1): Kit => { const t = s.t - t0, l = left(s), e = out - l; return e > 0 ? { has: e < 1.15, k: 1 - clamp(e / 0.95), reach: span(e, 0.45, 0.9, 1.2, 1.6) } : { has: t > 0.62, k: clamp((t - 0.75) / 0.95), reach: span(t, 0, 0.48, 0.8, 1.25) }; };
/** On the way between them: the hand up and out beside his head, the tool standing over his shoulder. */
let has: S1 = 1;   // (which hand a tool is in: the left one, as he draws it from the pack; at the bench the right one: craft)
const atOver = (o: Pose, name: string) => { onChest(P4, setPose(P4, 0.34 * has, 0.73, 0.0)); return byHand(o, name, V(P4.p.x, P4.p.y, P4.p.z), _A1.set(0.2 * has, 0.9, -0.42).normalize().clone(), V(0, 0.4, 0.9)); };
/** The pose in which a tool comes over his shoulder out of the pack. */
const atPack = (o: Pose, name: string) => { onChest(P4, setPose(P4, PACK[0] * has, PACK[1], PACK[2])); return TOOL[name] ? byHand(o, name, V(P4.p.x, P4.p.y, P4.p.z), _A1.set(0, -0.5, -0.85).normalize().clone(), V(0, 0.8, -0.5)) : (o.p.copy(P4.p), o.q.copy(euler(-1.2, 0, 0)), o); };
/** What is in his hands and free to move gives way to his arms: moved, with the hands on it, by what they fall short of it.
 *  Set by the acts, worked out in apply (there the shoulders are where they will be drawn). short: how far it was moved. */
const freeThing = { on: false, t: null as Shown | null, p: v3(), q: { x: 0, y: 0, z: 0, w: 1 }, hands: [false, false], tool: '', kind: '', short: 0, help: 0, aim: [new THREE.Vector3(), new THREE.Vector3()] };
/** where the wrist has to be for hand i as its goal stands, in the root's frame */
function wristOf(out: THREE.Vector3, g: HandGoal, L: Limb) { frameOf(_hq, _hy.set(g.along.x, g.along.y, g.along.z), _hz.set(g.out.x, g.out.y, g.out.z)); _hq.multiply(_q2.copy(L.markQ).invert()); _s1.copy(L.markP).multiplyScalar(-1).applyQuaternion(_hq); toRoot(out as unknown as V3, { x: g.p.x + _s1.x, y: g.p.y + _s1.y, z: g.p.z + _s1.z }); }
/** The body's own share of a blow: hips and chest are where the arms can lay the edge on its mark, k 0..1 of the way there. */
function strike(c: Chan, h: Hands, name: string, two: boolean, k: number) {
  const B = mem.body, t = TOOL[name]; freeThing.help = k; if (!B || k <= 0) return; const keep = h.goals.map((g) => ({ ...g, p: { ...g.p }, along: { ...g.along }, out: { ...g.out } })), was = c.slice(); byEdge(P2, name, _E, _A0, _B0); for (const g of h.goals) g.w = 0; hold(h, c, has, P2, name, t.l); if (two) hold(h, c, -has as S1, P2, name, t.r);
  for (let i = 0; i < 2; i++) wristOf(freeThing.aim[i], h.goals[i], B.arms[i]); h.goals.forEach((g, i) => Object.assign(g, keep[i])); c.set(was);
}
const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _sh = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hy = new THREE.Vector3(), _hz = new THREE.Vector3();
/** its turn as drawn: a stand-in lies otherwise in its file than the tool it stands for (show) */
const _dq = new THREE.Quaternion(), drawnTurn = () => { const f = freeThing; _dq.set(f.q.x, f.q.y, f.q.z, f.q.w); const m = f.t?.mesh; return m && f.kind && !('state' in m.userData) ? _dq.multiply(f.kind === 'axe' ? ON_Y : AT_Y) : _dq; };
function loose(h: Hands, t: Shown | null, o: Pose, l: boolean, r: boolean) { const f = freeThing; GOALS = h; f.on = true; f.tool = f.kind = ''; f.t = t; toWorld(f.p, o.p.x, o.p.y, o.p.z); _sq.setFromAxisAngle(UP, mem.g.head).multiply(o.q); f.q = { x: _sq.x, y: _sq.y, z: _sq.z, w: _sq.w }; f.hands[0] = l; f.hands[1] = r; }
function fit(body: Body) {
  const f = freeThing; if (!f.on || !GOALS) return; _sh.set(0, 0, 0);
  for (let k = 0; k < 6; k++) for (let i = 0; i < 2; i++) {
    const g = GOALS.goals[i], L = body.arms[i]; if (!f.hands[i] || g.w < 0.99 || g.on || !L.bones) continue;
    frameOf(_hq, _hy.set(g.along.x, g.along.y, g.along.z), _hz.set(g.out.x, g.out.y, g.out.z)); _hq.multiply(_q2.copy(L.markQ).invert()); _s1.copy(L.markP).multiplyScalar(-1).applyQuaternion(_hq); _s1.x += g.p.x + _sh.x; _s1.y += g.p.y + _sh.y; _s1.z += g.p.z + _sh.z;
    const c = Math.cos(mem.g.head), s = Math.sin(mem.g.head); _s2.copy(L.up.position).applyMatrix4(mem.chest); const x = mem.g.x + _s2.x * c + _s2.z * s, z = mem.g.z - _s2.x * s + _s2.z * c; _s2.set(x - _s1.x, mem.g.y + _s2.y - _s1.y, z - _s1.z);
    const d = _s2.length(), most = exact(L.bones) - 0.003; if (d > most) _sh.addScaledVector(_s2, (d - most) / d); else { const least = L.nearest / body.scale + 0.01; if (d < least && d > 1e-4) _sh.addScaledVector(_s2, (d - least) / d); }   // (nor nearer to his shoulder than they fold)
  }
  const by = _sh.length(); f.short += by; if (by < 1e-5) return; f.p.x += _sh.x; f.p.y += _sh.y; f.p.z += _sh.z; for (let i = 0; i < 2; i++) if (f.hands[i]) { const g = GOALS.goals[i], w = g.w; g.p.x += _sh.x * w; g.p.y += _sh.y * w; g.p.z += _sh.z * w; }
  f.t?.at('world', { x: f.p.x, y: f.p.y, z: f.p.z }, drawnTurn());
}
/** A hand asked for more than its wrist gives lies slantwise on the handle: turned about the place it holds, not off it. The arm is laid
 *  as the actor will lay it: elbow down and out, the forearm taking its share of the turn, the wrist the rest within its range. */
const _root = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _iq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _fr = new THREE.Quaternion(), _w = new THREE.Vector3(), _ax = new THREE.Vector3(), _pl = new THREE.Vector3(), _gp = new THREE.Vector3(), Z1 = new THREE.Vector3(0, 0, 1);
function wrists(body: Body) {
  const g0 = mem.g; _iq.setFromAxisAngle(UP, g0.head); _root.compose(_w.set(g0.x, g0.y, g0.z), _iq, _one).multiply(mem.chest); _inv.copy(_root).invert(); _iq.multiply(mem.chestQ).invert();
  for (let i = 0; i < 2; i++) {
    const L = body.arms[i], g = GOALS?.goals[i], lim = body.joints[L.end?.name ?? '']?.limit, fl = body.joints[L.lo?.name ?? '']?.limit?.max.y ?? 1.6; if (!g || g.w < 0.05 || !L.bones || !L.lo || !L.end || !lim) continue;
    frameOf(_wq, _hy.set(g.along.x, g.along.y, g.along.z), _hz.set(g.out.x, g.out.y, g.out.z)); _wq.multiply(_q2.copy(L.markQ).invert()); _gp.set(g.p.x, g.p.y, g.p.z); if (!g.on) { _gp.applyMatrix4(_inv); _wq.premultiply(_iq); }
    const uq0 = _uq.copy(L.up.quaternion), lq0 = _lq.copy(L.lo.quaternion); let changed = false;
    for (let k = 0; k < 8; k++) {
      _w.copy(L.markP).multiplyScalar(-1).applyQuaternion(_wq).add(_gp); _ax.copy(_w).sub(L.up.position); if (_ax.lengthSq() < 1e-8) break; _ax.normalize(); _pl.set(0.6 * (i ? -1 : 1), -0.8, 0).applyQuaternion(_q2.setFromUnitVectors(Z1, _ax)); twoBone(L.up, L.lo, L.bones, _w, _pl);
      _eq.copy(L.up.quaternion).multiply(L.lo.quaternion); _hq.copy(_eq).invert().multiply(_wq); let r = 2 * Math.atan2(_hq.y, _hq.w); if (r > Math.PI) r -= 2 * Math.PI; else if (r < -Math.PI) r += 2 * Math.PI; _fr.setFromAxisAngle(UP, clamp(r * 0.6, -fl, fl)); _eq.multiply(_fr); _hq.premultiply(_fr.invert());
      const m = _hq.w < 0 ? -1 : 1, n = Math.hypot(_hq.x, _hq.y, _hq.z); if (n < 1e-6) break; const a = 2 * Math.atan2(n, _hq.w * m) * m / n, vx = _hq.x * a, vy = _hq.y * a, vz = _hq.z * a, x = clamp(vx, lim.min.x + 0.02, lim.max.x - 0.02), y = clamp(vy, lim.min.y + 0.02, lim.max.y - 0.02), z = clamp(vz, lim.min.z + 0.02, lim.max.z - 0.02);
      if (Math.abs(x - vx) + Math.abs(y - vy) + Math.abs(z - vz) < 2e-3) break; changed = true; const t = Math.hypot(x, y, z) || 1e-6, q = Math.sin(t / 2) / t; _hq.set(x * q, y * q, z * q, Math.cos(t / 2)); _wq.copy(_eq).multiply(_hq);
    }
    L.up.quaternion.copy(uq0); L.lo.quaternion.copy(lq0); if (changed) { _wq.multiply(L.markQ); if (!g.on) _wq.premultiply(_eq.copy(_iq).invert()); _hy.copy(UP).applyQuaternion(_wq); _hz.copy(Z1).applyQuaternion(_wq); g.along.x = _hy.x; g.along.y = _hy.y; g.along.z = _hy.z; g.out.x = _hz.x; g.out.y = _hz.y; g.out.z = _hz.z; }
  }
}
/** A tool goes round his head, never through it: what of its length would be inside is moved out the nearest way, hands and all. */
const _hm = new THREE.Matrix4(), _hi = new THREE.Matrix4(), _pt = new THREE.Vector3(), _out = new THREE.Vector3(), _rq = new THREE.Quaternion(), HEADBOX = [0.258, 0.19, 0.172];
function round() {
  const f = freeThing, T = TOOL[f.tool]; if (!f.on || !T || !GOALS) return; const g0 = mem.g; _hm.compose(_pt.set(g0.x, g0.y, g0.z), _rq.setFromAxisAngle(UP, g0.head), _one).multiply(mem.headM); _hi.copy(_hm).invert(); _rq.set(f.q.x, f.q.y, f.q.z, f.q.w); const lo = f.tool === 'hoe' ? -0.3 : -0.08, hi = T.edge[1] + 0.02;
  for (let k = 0; k < 4; k++) {
    let deep = 1; for (let n = 0; n <= 24; n++) { _pt.set(0, 0, lo + (hi - lo) * n / 24).applyQuaternion(_rq); _pt.x += f.p.x; _pt.y += f.p.y; _pt.z += f.p.z; _pt.applyMatrix4(_hi); _pt.y -= 0.138; const v = Math.abs(_pt.x / HEADBOX[0]) ** 4 + Math.abs(_pt.y / HEADBOX[1]) ** 4 + Math.abs(_pt.z / HEADBOX[2]) ** 4; if (v < deep) { deep = v; _out.copy(_pt); } }
    if (deep > 0.995) return; _s1.set(_out.x / HEADBOX[0], _out.y / HEADBOX[1], _out.z / HEADBOX[2]); const x = _s1.x, y = _s1.y, z = _s1.z; _s1.set((x * x * x + 0.05 * x) / HEADBOX[0], (y * y * y + 0.05 * y) / HEADBOX[1], (z * z * z + 0.05 * z) / HEADBOX[2]).normalize();
    // how far along that way the surface is
    let a = 0, b = 0.4; for (let n = 0; n < 9; n++) { const m = (a + b) / 2; if (Math.abs((_out.x + _s1.x * m) / HEADBOX[0]) ** 4 + Math.abs((_out.y + _s1.y * m) / HEADBOX[1]) ** 4 + Math.abs((_out.z + _s1.z * m) / HEADBOX[2]) ** 4 < 1) a = m; else b = m; }
    _s1.multiplyScalar(b).transformDirection(_hm).multiplyScalar(b); f.p.x += _s1.x; f.p.y += _s1.y; f.p.z += _s1.z; for (let n = 0; n < 2; n++) if (f.hands[n]) { const g = GOALS.goals[n], w = g.w; if (!g.on) { g.p.x += _s1.x * w; g.p.y += _s1.y * w; g.p.z += _s1.z * w; } }
    f.t?.at('world', { x: f.p.x, y: f.p.y, z: f.p.z }, drawnTurn());
  }
}
const _eq = new THREE.Quaternion(), _uq = new THREE.Quaternion(), _lq = new THREE.Quaternion();
export const fitted = () => freeThing.short;
/** Something fixed and further off than his arms are long, or nearer to his shoulder than they fold: hips and chest go along by as much as is wanted. */
const _bm = new THREE.Matrix4(), _cm = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _to = [new THREE.Vector3(), new THREE.Vector3()], _g1 = new THREE.Vector3();
/** where a hand on something fixed will be by the time the body is there, from where it is */
const lead = [new THREE.Vector3(), new THREE.Vector3()];
function reachFor(c: Chan, h: Hands) {
  const B = mem.body; if (!B) return; const use = [false, false], ws = [0, 0];
  for (let i = 0; i < 2; i++) { const g = h.goals[i], L = B.arms[i], held = freeThing.on && freeThing.hands[i]; if (g.w < 0.5 || g.on || !L.bones || held && freeThing.help < 0.01) continue; use[i] = true; ws[i] = held ? freeThing.help : g.w; if (held) _to[i].copy(freeThing.aim[i]); else { wristOf(_to[i], g, L); _to[i].add(lead[i]); } }
  if (!use[0] && !use[1]) return;
  // (least effort: what of hips, waist, twist, knees really brings the shoulders nearer, each by how readily he gives it)
  const x0 = GIVE.map((g) => c[g[0]]), res = (i: number) => { const L = B.arms[i], d = _s2.copy(L.up.position).applyMatrix4(_bm).sub(_to[i]).length(), far = d - exact(L.bones!) + 0.03, near = d - L.nearest / B.scale - 0.02; return (far > 0 ? far : near < 0 ? near : 0) * ws[i]; };
  const at = () => { _bm.compose(_g1.set(c[CH.bodyX], REST.hip + c[CH.bodyY], c[CH.bodyZ]), _q.copy(euler(c[CH.bodyPitch], c[CH.bodyYaw], c[CH.bodyRoll])), _one); _cm.compose(_g1.set(0, REST.chest - REST.hip, 0), _q.copy(euler(c[CH.chestPitch], c[CH.chestYaw], c[CH.chestRoll])), _one); _bm.multiply(_cm); };
  for (let k = 0; k < 6; k++) {
    at(); const e0 = use[0] ? res(0) : 0, e1 = use[1] ? res(1) : 0; if (Math.abs(e0) < 1e-3 && Math.abs(e1) < 1e-3) break; let a = 1e-4, b = 0, d = 1e-4;
    GIVE.forEach((g, n) => { const v = c[g[0]], h1 = 0.004; c[g[0]] = v + h1; at(); _j0[n] = e0 ? (res(0) - e0) / h1 : 0; _j1[n] = e1 ? (res(1) - e1) / h1 : 0; c[g[0]] = v; a += g[1] * _j0[n] * _j0[n]; b += g[1] * _j0[n] * _j1[n]; d += g[1] * _j1[n] * _j1[n]; });
    const D1 = a * d - b * b, y0 = (d * e0 - b * e1) / D1, y1 = (a * e1 - b * e0) / D1; GIVE.forEach((g, n) => { c[g[0]] = x0[n] + clamp(c[g[0]] - x0[n] - g[1] * (_j0[n] * y0 + _j1[n] * y1), g[2], g[3]); });
  }
}
/** channel, how readily, least and most he gives of it (rad, m) */
const GIVE: readonly (readonly [number, number, number, number])[] = [[CH.bodyPitch, 0.5, -0.25, 0.55], [CH.chestPitch, 0.35, -0.2, 0.35], [CH.chestYaw, 0.45, -0.5, 0.5], [CH.bodyZ, 0.02, -0.05, 0.06], [CH.bodyY, 0.03, -0.1, 0.015]], _j0 = [0, 0, 0, 0, 0], _j1 = [0, 0, 0, 0, 0];
/** The body's part in it: the shoulder goes up and back for the pack, a tug, the chest opens as it comes out, and turns round with it to the front. */
function fetches(c: Chan, reach: number, k: number, out: boolean, by: S1 = has) {
  const tug = out ? span(k, -0.02, 0.05, 0.06, 0.2) : 0, open = out ? span(k, 0.02, 0.35, 0.42, 0.7) : 0, round_ = out ? span(k, 0.5, 0.74, 0.78, 1) : 0;
  chest(c, -6 * reach - 9 * open + 7 * round_, (15 * reach + 14 * open - 16 * round_) * by, (-9 * reach - 4 * open) * by); hips(c, 0, (5 * reach + 6 * open - 7 * round_) * by); head(c, 4 * reach, 14 * reach * by); hipAt(c, -0.015 * reach * by, -0.02 * tug - 0.012 * round_, 0);
}
/** Where his hand has a tool at the pack: beside it at the height of his shoulder, under the back of his head. */
const PACK = [0.215, 0.6, -0.165];
/** Hand over the shoulder to the pack, it closes, the tool comes up out of it (folded small in there: it opens as it comes), stands over his
 *  shoulder and swings round to the front; the left hand has it, the right one takes it there too if two. */
function wield(c: Chan, h: Hands, props: Props, name: string, work: Pose, kit: Kit, two: boolean) {
  if (kit.reach > 0 || kit.has && kit.k < 1) fetches(c, kit.reach, kit.k, kit.has);
  if (kit.reach > 0) { onChest(P4, setPose(P4, PACK[0] * has, PACK[1], PACK[2])); if (!kit.has) { palm(h, has, P4.p.x, P4.p.y, P4.p.z, -0.4 * has, 0.2, -0.9, 0, -1, -0.2, kit.reach); fingers(c, has, 'open', kit.reach); } elbow(c, has, 0.8, 0.9, 0.35, kit.reach); }
  if (!kit.has) return; const t = TOOL[name], k1 = sm5(0, 0.5, kit.k), k2 = sm5(0.38, 1, kit.k), size = lerp(0.4, 1, sm(0.02, 0.4, kit.k)); let o = work;
  if (kit.k < 1) { mixPose(P1, atPack(P2, name), atOver(P3_, name), k1, 0.05); o = mixPose(P1, P1, work, k2, 0.03); }
  const o2 = size < 1 ? (P5_.q.copy(o.q), P5_.p.copy(_hs.set(0, 0, t.l * (1 - size)).applyQuaternion(o.q)).add(o.p), P5_) : o, T = show(props, 'tool', name, o2, size); { const b = two && kit.k > 0.7; loose(h, T, o2, has > 0 || b, has < 0 || b); } freeThing.tool = size < 1 ? '' : name; freeThing.kind = name;
  hold(h, c, has, o, name, t.l); if (two && kit.k > 0.7) hold(h, c, -has as S1, o, name, t.r, sm(0.7, 0.98, kit.k));
}
const P3_ = pose(), P5_ = pose(), _hs = new THREE.Vector3();
/** Feet set apart for work, one step each: the right one by `front`, the left one by `back`, `wide` to each side. */
function braced(c: Chan, k: number, front: number, back: number, wide: number, toes = 0) {
  if (k <= 0) return; c[CH.feet] = Math.min(c[CH.feet], 1 - sm(0, 0.06, k));
  for (const s of BOTH) { const q = s < 0 ? sm(0.04, 0.5, k) : sm(0.5, 0.96, k); sole(c, s, lerp(0.077, wide, q), 0.03 * 4 * q * (1 - q), lerp(0.008, s < 0 ? front : back, q), lerp(4, 16, q), (s < 0 ? 12 : 26) * toes); }
}
/** Blows with a tool: the edge on the mark E with the handle along a0 at the touch; at the top the hand at H1, handle a1. */
function swing(o: Pose, name: string, st: Stroke, b1: THREE.Vector3, arc = 0.05) { byEdge(P2, name, _E, _A0, _B0); byHand(P3, name, _H1, _A1, b1); const k = st.up; o.q.copy(_q.copy(P2.q).slerp(P3.q, k)); o.p.lerpVectors(P2.p, P3.p, k); o.p.y += arc * 4 * k * (1 - k); return o; }
/** what the body is ahead of the tool, s: its springs bring it there that much later */
const AHEAD = 0.17;
/** how far a tool had to be moved off its mark at a blow, m (for the tests and the film page) */
export const blows: number[] = []; let struck = false;
const knock = (c: Chan, since: number, k = 1) => { if (since >= 0 && since < 0.03) struck = true; chest(c, 2.6 * jolt(since, 0.05) * k); head(c, -3.4 * jolt(since, 0.08) * k); hipAt(c, 0, -0.008 * jolt(since, 0.02) * k, 0); c[F.antX] += 0.25 * jolt(since, 0.1) * k; };
const WOOD = 0xcdb48c, BARK = 0x7a5c40, SOIL = 0x6b4d38, SAND = 0xd8c8a4, STRAW = 0xc9b06a, _T = pose();
const CHIP = v3(0.022, 0.004, 0.014), SHAVE = v3(0.035, 0.003, 0.012), CLOD = v3(0.024, 0.018, 0.022);

/** Axe on a trunk: feet set wide, hips and shoulders wind right round, the axe up beside his head, and the whole of him goes into the blow;
 *  the edge on the same mark each time, cut from above and below in turn. */
const chop: Act = (s, c, h, props, w, m) => {
  const k = kitOf(s, 0.5), quick = s.quick ? 0.85 : 1, S = (t: number) => strokes(t, 2.0, s.ends === 'world' ? 1e9 : s.dur - 2.4 * s.rate, 1.35 * quick, s.spell, [5, 9], 2.2), st = S(s.t), below = st.hit % 2 ? 1 : 0, work = sm(1.3, 2.1, s.t) * sm(1.2, 2.0, left(s)), r = 0.07, up = S(s.t + AHEAD).up, rest = st.rest * work, hot = 1 - rest;
  const y = 0.43; _E.set(m.x + r * 0.75 + st.off * 0.02, m.y + y, m.z - r * 0.55); _A0.set(-0.12, below ? 0.1 : -0.16, 0.98); _B0.set(-0.85, below ? 0.42 : -0.5, 0.1); _H1.set(0.25, below ? 0.5 : 0.64, 0.1); _A1.set(0.66, below ? 0.08 : 0.72, -0.62); swing(_T, 'axe', st, V(-0.1, 0.1, 1), 0);
  if (rest > 0) { byHand(P4, 'axe', V(0.18, 0.5, 0.14), V(0.1, -0.85, 0.4), V(0, 0.3, 1)); mixPose(_T, { p: _T.p.clone(), q: _T.q.clone() }, P4, rest); }
  braced(c, sm(0.9, 1.7, s.t) * sm(0.1, 0.9, left(s)), 0.05, -0.05, 0.115);
  hipAt(c, (lerp(-0.03, 0.035, up)) * work * hot, (-0.05 - 0.035 * (1 - up) * hot) * work, 0.02 * work + 0.05 * rest); hips(c, lerp(7, -2, up) * work * hot + 3 * rest, lerp(-6, 24, up) * work * hot); chest(c, (lerp(13, -8, up) * hot + 12 * rest) * work, lerp(-12 + 24 * rest, 36, up) * work, lerp(5, -9, up) * work * hot); head(c, lerp(-6, 5, up) * work * hot); knock(c, st.since);
  wield(c, h, props, 'axe', _T, k, rest < 0.3); if (rest <= 0) strike(c, h, 'axe', true, (1 - up) * work * sm(0.95, 1, k.k)); elbow(c, 1, 1, lerp(-0.5, 0.5, up), -0.5, work); elbow(c, -1, 0.8, lerp(-0.8, -0.2, up), -0.2, work);
  if (rest > 0) { palm(h, -1, m.x - 0.02, m.y + 0.56, m.z - r - 0.005, 0.1, 1, 0.1, 0, 0, 1, rest, rest >= 0.999); fingers(c, -1, 'flat', rest); lookAt(c, m.x, m.y + lerp(0.4, 2.2, sm(0.3, 0.9, rest)), m.z, 1); } else lookAt(c, _E.x, _E.y + 0.12, _E.z + 0.1, sm(0, 0.5, s.t));
  chips(props, s, st.hit, _E.x, _E.y, _E.z, 0.5, 0.9, -0.9, 3 + Math.floor(3 * hk(s.spell, st.hit)), CHIP, hk(s.spell, 7 + st.hit) < 0.4 ? BARK : WOOD);
};
/** Hoe: over the head, into the row, and the pull toward him; half a step back each bout is the work point's. */
const till: Act = (s, c, h, props, w, m) => {
  const k = kitOf(s, 0.5), S = (t: number) => { const q = strokes(t, 2.0, s.ends === 'world' ? 1e9 : s.dur - 2.6 * s.rate, 1.25, s.spell, [4, 7], 1.2); return q.hit && q.since < 0.55 ? { ...q, up: 0 } : q; }, st = S(s.t), up = 1 - clamp(1 - S(s.t + 0.13).up) ** 2.6, pull = st.hit ? sm(0.02, 0.4, st.since) * (1 - sm(0.42, 0.6, st.since)) : 0, x = m.x + 0.05 + 0.07 * Math.sin(st.bout * 1.9) + st.off * 0.03, work = sm(1.2, 2.0, s.t) * sm(1.0, 2.0, left(s));
  _E.set(x, m.y - 0.035, m.z + 0.03 - 0.2 * pull); _A0.set(0, -0.72, 0.69); _B0.set(0, -0.7, -0.72); _H1.set(0.03, 0.55, 0.3); _A1.set(0, 0.9, 0.45); swing(_T, 'hoe', st, V(0, 0.2, 1)); _T.p.z += 0.28 * st.up * (1 - st.up);   // (out and round, clear of his face)
  hipAt(c, 0, -0.05 * work * (1 - up), -0.06 * work * (1 - up * 0.8) - 0.03 * pull); hips(c, lerp(24, 0, up) * work); chest(c, lerp(16, -7, up) * work); knock(c, st.since);
  wield(c, h, props, 'hoe', _T, k, true); strike(c, h, 'hoe', true, (1 - up) * work * sm(0.95, 1, k.k)); for (const q of BOTH) elbow(c, q, 1, -0.5, -0.05, work); lookAt(c, x, lerp(m.y, 0.25, up), lerp(m.z, 0.6, up), sm(0, 0.4, s.t) * lerp(1, 0.7, up));   // (up before the handle and down after it: it never meets his face)
  chips(props, s, st.hit, _E.x, m.y + 0.02, _E.z, 0, 0.7, -1.1, 5, CLOD, SOIL, 0.6);
};
/** Hammer in the left hand, the right one holds: blows on a point; n of them if the job counts them. */
function hammer(c: Chan, h: Hands, props: Props, name: 'hammer' | 'mallet', st: Stroke, x: number, y: number, z: number, kit: Kit, high = 0.27) {
  const up = st.up; _E.set(x + st.off * 0.012, y, z); _A0.set(-0.42, -0.05, 0.9); _B0.set(0, -1, 0); _H1.set(x + 0.2, y + high, z - 0.12); _A1.set(-0.1, 0.92, -0.2); swing(_T, name, st, V(0, 0.2, 1));
  chest(c, lerp(4, -3, up), lerp(-3, 7, up), 0); knock(c, st.since, 0.7); wield(c, h, props, name, _T, kit, false); strike(c, h, name, false, (1 - up) * sm(0.95, 1, kit.k)); elbow(c, 1, 1, lerp(-0.4, 0.1, up), -0.4, kit.k);
}

/** A long piece from across before him to his left side: lifted clear of the bench in both hands, then swung round him, its right end to the
 *  front and its left end past his side to the back, so that it never sweeps through him; the left hand keeps it. u 0..1. */
const K0 = pose(), K1 = pose(), K3 = pose();
function liftOn(o: Pose, from: Pose, u: number) {
  bySide(K3); K0.p.copy(from.p); K0.q.copy(from.q); const up = sm5(0, 0.34, u), turn = sm(0.2, 1, u); setPose(K1, 0.04, Math.max(from.p.y + 0.15, 0.64), 0.37); K1.q.copy(from.q);
  if (K1.q.dot(K3.q) < 0) K3.q.set(-K3.q.x, -K3.q.y, -K3.q.z, -K3.q.w); mixPose(o, K0, K1, up); if (turn <= 0) return o;
  const a = turn * Math.PI / 2; _a.set(0, 1, 0).applyQuaternion(K0.q); _b.set(0, 1, 0).applyQuaternion(K3.q);
  // (level all the way round: the shortest turn from the one to the other would throw its front end up across his face)
  { const h0 = Math.atan2(_a.z, -_a.x), h1 = Math.atan2(_b.z, -_b.x), hh = lerp(h0, h1, turn), e = lerp(Math.asin(clamp(_a.y, -1, 1)), Math.asin(clamp(_b.y, -1, 1)), turn); o.q.slerp(K3.q, turn); _c.set(0, 1, 0).applyQuaternion(o.q); _q.setFromUnitVectors(_c, _a.set(-Math.cos(hh) * Math.cos(e), Math.sin(e), Math.sin(hh) * Math.cos(e))); o.q.premultiply(_q); }
  o.p.set(lerp(lerp(from.p.x, 0.04, up), K3.p.x, Math.sin(a)) + 0.03 * Math.sin(turn * Math.PI), lerp(o.p.y, K3.p.y, turn), lerp(K3.p.z, o.p.z, Math.cos(a))); return o;
}
/** both hands under it; the right one stays as far as it reaches, the left one is where it will carry it */
function shoulderHands(c: Chan, h: Hands, o: Pose, u: number) {
  const y = _a.set(0, 1, 0).applyQuaternion(o.q).clone(), near = (tx: number, tz: number) => { const k = clamp((tx - o.p.x) * y.x + (tz - o.p.z) * y.z, -0.8, 0.8); return _c.copy(o.p).addScaledVector(y, k).clone(); };
  const t = sm(0.2, 1, u), a = near(lerp(0.17, K3.p.x, t), lerp(0.36, K3.p.z + 0.1, t)), b = near(lerp(-0.13, 0.02, t), 0.37), r = 0.047, e = sm(0, 0.12, u);
  palm(h, 1, a.x, a.y - r, a.z, -0.35, 0.1, 0.9, 0, 1, -0.1, e, e >= 1); elbow(c, 1, 0.75, -0.9, 0.3, u); fingers(c, 1, 'hook'); const w = 1 - sm(0.5, 0.78, u); if (w > 0) { palm(h, -1, b.x, b.y - r, b.z, 0.3, 0.1, 0.9, 0, 1, -0.1, e, w >= 0.999 && e >= 1); h.goals[1].w *= w; elbow(c, -1, 0.8, -0.6, -0.4); fingers(c, -1, 'hook'); }
}
const OVER = 0.14;   // (how much higher a log is carried over the bench)
/** At the bench: he stands up to it, the hammer in his right hand high beside his head, the left one holding a wedge or a peg upright on the
 *  wood. First the log is opened with wedges; he takes it up and looks along it; then pegs are set in the straight piece, one after another,
 *  and he looks again. All of it by the job's own clock: the parts are as long as the island's job leaves room for. */
interface Bout { i: number; n: number; f: number; t: number; up: number; ahead: number; since: number; hit: number }
const BLOWS = [1.3, 2.12, 2.98, 3.72], BLOW = [0.9, 1, 1, 0.92];
/** Where the hammer is, t seconds into one peg: 1 high, 0 on its head. It goes up without haste, stands a moment, and comes down fast. */
function blow(t: number): { up: number; since: number; hit: number } {
  let k = 0; while (k < BLOWS.length && t >= BLOWS[k]) k++; const a = k ? t - BLOWS[k - 1] : 9, since = a, back = k ? 0.8 * sm(0.05, 0.42, a) : 0.8; if (k === BLOWS.length) return { up: back, since, hit: k };
  const w = BLOWS[k] - t, top = BLOW[k]; if (w < 0.15) { const f = 1 - w / 0.15; return { up: top * (1 - f * f), since, hit: k }; } return { up: lerp(back, top, 1 - sm(0.24, 0.62, w)), since, hit: k };
}
const PEG = 0.17, STICKS = [0.13, 0.106, 0.082, 0.062, 0.046];   // (its length, and how far it stands out of the wood after so many blows)
const craft: Act = (...a) => { has = -1; try { bench(...a); } finally { has = 1; } };
const bench: Act = (s, c, h, props, w, m) => {
  const R = RIDE.wood, axis = _A0.set(1, 0, 0).applyQuaternion(_q.set(w.q.x, w.q.y, w.q.z, w.q.w).premultiply(_q2.setFromAxisAngle(UP, -mem.g.head))).clone(); if (axis.x < 0) axis.negate(); const yaw = Math.atan2(-axis.z, axis.x), bed = m.y, l = left(s), long = s.ends === 'world' || s.dur > 600;
  // (the work lies toward him, his side of the bench: he need not bend over it)
  const near = clamp(m.z - 0.285, 0, 0.12), X = (a: number, y: number, b = 0) => V(m.x + axis.x * a + axis.z * b * -1, bed + y, m.z - near + axis.z * a + axis.x * b);
  // the parts: wedges, a look, pegs, a look; over and over in a job without an end
  const t0 = 3.0, T = long ? 50 : Math.max(8, s.dur - t0 - 4.3), x0 = Math.max(0, s.t - t0), round_ = long ? Math.floor(x0 / T) : 0, x = long ? x0 - round_ * T : Math.min(x0, T - 1e-3), PART = [0.36, 0.14, 0.36, 0.14]; let ci = 0, cu = 0, ct = x, cl = 1; for (; ci < 4; ci++) { cl = PART[ci] * T; if (ct < cl || ci === 3) break; ct -= cl; } cu = clamp(ct / cl);
  const pegging = ci === 0 || ci === 2, made = FORM[rideOf('piece').shape] ?? FORM.beam, straight = ci > 1 || round_ > 0 || ci === 1 && cu > 0.5; mem.straight = straight;
  const grown = round_ ? 1 : ci > 1 ? 1 : ci === 1 ? lerp(0.6, 1, cu) : 0.6 * cu, half = lerp(0.038, made?.flat ? 0.03 : 0.045, grown), lay = { p: X(0, half), q: euler(0, yaw, 0).clone() };
  /* the log goes down on the bench, hands on it */
  const down = sm5(0.3, 1.5, s.t), away = long ? 0 : clamp(1 - l / 2.1); if (s.t < 1.5) { onChest(P2, R.at); P2.p.y += OVER; mixPose(P3, P2, lay, down, 0.04); show(props, 'held', 'wood', P3); clasp(c, h, R, P3, 1, false); chest(c, 6 * down); lookAt(c, m.x, bed, m.z, sm(0, 0.4, s.t)); return; }
  // the look: the hammer hung at his belt, the piece taken up in both hands, tilted to the eye, rolled half round (the first time), and put back
  const by = pegging ? 0 : span(cu, 0.02, 0.17, 0.84, 0.97), take = pegging ? 0 : span(cu, 0.13, 0.27, 0.74, 0.85), up_ = pegging ? 0 : span(cu, 0.24, 0.42, 0.62, 0.77), roll = ci === 1 ? sm(0.4, 0.62, cu) * Math.PI : 0, eye = up_ * wave(ct, 3.4);
  const log: Pose = { p: lay.p.clone(), q: lay.q.clone() }; if (up_ > 0) { log.p.y += 0.12 * up_; log.p.z += 0.035 * up_; log.q.premultiply(_q.setFromAxisAngle(_b.set(0, 0, 1), -(0.17 + 0.05 * eye) * up_)); } if (roll) log.q.multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), roll));
  /* the peg he is at */
  const N = pegging ? Math.max(1, Math.round(cl / 4.7)) : 1, each = cl / N, i = pegging ? Math.min(N - 1, Math.floor(ct / each)) : 0, pt = pegging ? (ct - i * each) * 4.7 / Math.max(4.2, each) : 0, B = blow(pt), Ahead = blow(pt + AHEAD);
  const place_ = (n: number) => 0.055 - 0.085 * (n % 4) + (ci === 0 ? 0.02 : 0), side = place_(i), top = half * 2, out = STICKS[Math.min(4, B.hit)] * (ci === 0 ? lerp(1, 0.25, sm(1, 4, B.hit)) : 1), set = pegging ? sm(0.42, 0.86, pt) : 0, kit = kitOf(s, 1.45, long ? -1 : 3.9), ready = sm(0.9, 1, kit.k), end = l < 4.4 && !long ? 0 : 1;
  const sway = pegging ? 1 : 0, on = ready * sway * end, up = lerp(0.8, B.up, on), upA = lerp(0.8, Ahead.up, on);
  // he stands upright; the shoulders wind up with the hammer and go along with the blow, the head stays with the work
  const firm = sm(1.6, 2.6, s.t) * sm(2.0, 3.2, l); braced(c, firm, 0.03, -0.03, 0.115); hipAt(c, -lerp(-0.012, 0.014, upA) * firm, (-0.016 - 0.014 * (1 - upA) * on) * firm, -0.012 * firm); hips(c, 2 * firm, -lerp(-3, 6, upA) * on); chest(c, lerp(6, -5, upA) * on + 2 * firm - 3 * up_, -lerp(-5, 13, upA) * on, -lerp(3, -5, upA) * on);
  head(c, -lerp(5, -4, upA) * on - 5 * firm * (1 - away), lerp(-3, 8, upA) * on, -(6 * on + 7 * eye - 9 * up_) * firm); knock(c, on > 0.5 && B.hit ? B.since : 9, 0.85);
  // the hammer: struck home on the peg's head; high it stands clear of his face, beside it
  const tip = X(side, top + out); _E.copy(tip); _A0.set(0.86, -0.1, 0.5); _B0.set(0, -1, 0); _H1.set(-0.45, 0.84, 0.02); _A1.set(-0.12, 0.97, 0.1); swing(_T, 'hammer', { up } as Stroke, V(0.75, 0.1, 0.65), 0.03);
  // (while he looks at the piece it hangs at his side, by its head, from the belt)
  const lies = setPose(pose(), -0.262, 0.27, 0.05); lies.q.setFromRotationMatrix(_m.makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)));
  if (by > 0) { const from = { p: _T.p.clone(), q: _T.q.clone() }; mixPose(_T, from, lies, by, 0.05); }
  if (by > 0.985) show(props, 'tool', 'hammer', _T); else { wield(c, h, props, 'hammer', _T, kit, false); if (pegging && kit.k >= 1) strike(c, h, 'hammer', false, (1 - up) * on); elbow(c, -1, 1, lerp(-0.45, 0.15, up), -0.35, kit.k); }
  if (s.t < 2.1) clasp(c, h, R, log, 1 - sm(1.6, 2.1, s.t), false);
  /* what is in the wood already, and the one in his left hand: out of his side pocket, stood on its mark, held till it stands by itself */
  const inWood = (n: number, o: number) => { const q = _b.set(place_(n), half + o - PEG / 2, 0).applyQuaternion(log.q).add(log.p); show(props, 'peg' + n % 4, 'peg', { p: q.clone(), q: log.q.clone() }); };
  if (pegging && away <= 0 && s.t > 2.2) {
    if (ci === 2) for (let n = Math.max(0, i - 3); n < i; n++) inWood(n, STICKS[4]);
    const heap = V(0.27, 0.5, 0.2), stand = X(side, top + out - PEG / 2), have = pt > 0.2, hx = lerp(heap.x, stand.x, set), hz = lerp(heap.z, stand.z, set), hy = lerp(heap.y, stand.y, set) + 0.08 * span(set, 0, 0.5, 0.5, 1), lie = 1 - set, letGo = sm(2.35, 2.75, pt), back = i < N - 1 ? sm(4.05, 4.65, pt) : 0;
    if (have) show(props, 'peg' + i % 4, 'peg', setPose(P3, hx, hy, hz, 0, 0, -lie * 1.3));
    // (while it stands by itself the hand lies on the wood and holds that)
    const gy = set >= 1 ? bed + top + Math.max(0.03, out * 0.42) : hy, wood = X(side + 0.13, top), at = V(lerp(lerp(hx + 0.02, wood.x, letGo), heap.x, back), lerp(lerp(gy, wood.y + 0.004, letGo), heap.y + 0.03, back) + 0.035 * span(letGo, 0, 0.5, 0.5, 1), lerp(lerp(hz - 0.012, wood.z, letGo), heap.z, back)), k = sm(2.1, 2.7, s.t), flat = letGo * (1 - back);
    if (flat < 0.5) grasp(h, 1, at.x, at.y, at.z, 0.12 * (1 - lie), lerp(1, 0.5, lie), 0.1 + 0.5 * lie, -0.86, 0, 0.5, k, have && set >= 1 && letGo < 0.02 && k >= 1); else palm(h, 1, at.x, at.y, at.z, -0.35, -0.1, 0.95, 0, -1, 0, k, flat > 0.98 && k >= 1);
    fingers(c, 1, flat > 0.5 ? 'hook' : have && back < 0.1 ? 'pinch' : 'open', k); elbow(c, 1, 1, -0.35, -0.45);
    if (on > 0.9 && B.hit) chips(props, s, 1000 * (1 + round_ * 4 + ci) + i * 4 + B.hit, stand.x, bed + top + 0.012, stand.z, -0.15, 0.75, 0.25, ci === 0 ? 4 : 2, SHAVE, 0xe6cfa2, 0.8);
  } else if (ci === 3 || ci === 2) for (let n = 0, all = Math.max(1, Math.round(PART[2] * T / 4.7)); n < Math.min(4, all); n++) if (away < 0.12) inWood(all > 4 ? all - 4 + n : n, STICKS[4] * (1 - away / 0.12));
  /* the wood itself: the crooked log, and once turned over the straight piece it has become; its whole length shows as he draws it off the bench */
  if (away <= 0 && FILM && made && !made.flat && !long) {
    // (?film=1: it is worked from one end to the other, a hand's breadth with every few blows, and no log becomes a beam before the eye: at the
    //  first look half of it is done, before the last one all of it)
    const each_ = (B.hit + (B.hit ? sm(0, 0.25, B.since) - 1 : 0)) / 4, k = pegging ? clamp((i + each_) / N) : 1, g = ci === 0 ? 0.5 * k : ci === 1 ? 0.5 : ci === 2 ? 0.5 + 0.5 * k : 1, len = lerp(0.84, 0.94, grown), q = log.q.clone(), e = _b.set(1, 0, 0).applyQuaternion(q).clone();
    if (ci > 1) q.multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), Math.PI));   // (as it was put back, turned over)
    if (g > 0.01) { const o = pose(); o.p.copy(log.p).addScaledVector(e, len * (1 - g) / 2); o.q.copy(q).multiply(LIES); show(props, 'held', rideOf('piece').shape, o)?.mesh?.scale.multiply(_b.set(half / 0.045, len * g / made.len!, half / 0.045)); }
    if (g < 0.99) { const o = pose(), l = Math.min(1, 1 - g + 0.03); o.p.copy(log.p).addScaledVector(e, -len * (1 - l) / 2); o.q.copy(q); show(props, g > 0.01 ? 'rough' : 'held', 'wood', o)?.mesh?.scale.set(len * l / 0.84, half / 0.038, half / 0.038); }
  } else if (away <= 0) { const len = lerp(0.84, 0.94, grown); if (straight && made && !made.flat) { const o = pose(); o.p.copy(log.p); o.q.copy(log.q).multiply(LIES); show(props, 'held', rideOf('piece').shape, o)?.mesh?.scale.multiply(_b.set(half / 0.045, len / made.len!, half / 0.045)); }
    else show(props, 'held', 'wood', log)?.mesh?.scale.set(len / 0.84, half / 0.038, made?.flat ? lerp(1, 2.2, grown) : half / 0.038); }
  if (take > 0) { const ax = _A1.set(1, 0, 0).applyQuaternion(log.q).clone(); for (const q of BOTH) { palm(h, q, log.p.x + ax.x * 0.17 * q, log.p.y + ax.y * 0.17 * q - half * 0.4, log.p.z + ax.z * 0.17 * q - half * 0.85, -q * 0.25, 0.1, 1, 0, 0.5, 0.86, take, take >= 1); fingers(c, q, 'hook', take); elbow(c, q, 0.9, -0.6, -0.4, take); } if (up_ > 0.3) eyes(c, 1 - 0.3 * up_); }
  else if (!pegging) { const p = X(0.16, top); palm(h, 1, p.x, p.y, p.z, -0.35, -0.1, 0.95, 0, -1, 0, 1 - away, false); fingers(c, 1, 'hook'); elbow(c, 1, 0.9, -0.2, -0.5); }
  // (the look: most of it with the eyes, so that the face is seen)
  { const q = up_ > 0.05 ? X(-0.14 * eye, 0.2) : pegging ? tip : X(0, 0.08); toWorld(_z, q.x, q.y, q.z); if (GAZE) GAZE.look(_z, 0.9, lerp(0.24, 0.3, up_), 'bench'); else lookAt(c, q.x, q.y, q.z, 0.5); }
  litter.work(long ? s.t : s.t, s.dt);
  if (away > 0) { const g = sm(0.15, 0.75, away), L = lerp(0.94 / (made?.len ?? 0.94), 1, g); liftOn(P3, { p: log.p.clone(), q: log.q.clone().multiply(_q.setFromAxisAngle(_b.set(0, 0, 1), Math.PI / 2)) }, away); show(props, 'held', rideOf('piece').shape, P3)?.mesh?.scale.multiply(_b.set(1, made?.flat ? 1 : L, 1)); shoulderHands(c, h, P3, away); burden(c, RIDE.piece, sm(0.3, 1, away)); chest(c, 0, 12 * span(away, 0.1, 0.4, 0.6, 1)); }
};

/* ---------- more ways to use a body ---------- */
/** On his knees and bent forward over a place before them (k 0..1). */
const kneelTo = (c: Chan, k: number, bend = 1) => { kneel(c, k, 0.02 * bend); hips(c, 20 * k * bend); chest(c, 13 * k * bend); head(c, -14 * k * bend); };   // (the chin up: the face is seen over the work)
/** A hand closed round a bar at a point: ax the bar toward the thumb, n where the palm looks. */
function grip(c: Chan, h: Hands, s: S1, x: number, y: number, z: number, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, w = 1, touch = true) { grasp(h, s, x, y, z, ax, ay, az, nx, ny, nz, w, touch); fingers(c, s, 'round', w); }
/** Flat palms on something before him, pushing (k 0..1 how far the arms are straight). */
function pushAt(c: Chan, h: Hands, x: number, y: number, z: number, wide: number, w: number, k: number) {
  for (const s of BOTH) { palm(h, s, x + s * wide, y, z, 0, 1, 0.1, 0, 0, 1, w, w >= 0.999); fingers(c, s, 'flat', w); elbow(c, s, 0.7, -0.7, -0.2, w); } lean(c, 8 * k * w); hips(c, 3 * k * w);
}
/** Fork: foot on the ground at (x, z), its cradle at o; both hands on it. out 0..1: 0 still in the pack. by: the hand that fetches it; join: how far the other one may be on it. */
const FORK = { shut: 0.55, open: 2 };
function forkTo(c: Chan, h: Hands, props: Props, fx: number, fz: number, top: THREE.Vector3, out: number, up = 1, w = 1, by: S1 = 1, join = 1) {
  const z = _d.set(top.x - fx, top.y - 0.01, top.z - fz), L = Math.max(FORK.shut, Math.min(FORK.open, z.length())); z.normalize(); const o = P2; o.p.copy(top).addScaledVector(z, -L);
  const x = _e.set(1, 0, 0).addScaledVector(z, -z.x).normalize(), y = _f.crossVectors(z, x); o.q.setFromRotationMatrix(_m.makeBasis(x, y, z)); onChest(P4, setPose(P4, PACK[0] * by, PACK[1], PACK[2], 2.3, 0, 0)); onChest(P3_, setPose(P3_, 0.33 * by, by > 0 ? 0.72 : 0.6, 0.0, -1.05, 0.2 * by, 0)); if (out < 1) { mixPose(P4, P4, P3_, sm5(0, 0.5, out), 0.05); mixPose(P4, P4, o, sm5(0.38, 1, out), 0.05); } else { P4.p.copy(o.p); P4.q.copy(o.q); }
  const T = show(props, 'tool', 'fork', P4, lerp(0.06, 1, sm(0, 0.35, out)));   /* (it draws out of the pack behind his shoulder in his hand, small at first as the other tools do, and goes in again so) */ if (out < 1) { loose(h, T, P4, by > 0, by < 0); freeThing.kind = 'fork'; } setFork(T?.mesh ?? null, lerp(FORK.shut, L, sm(0.6, 1, out))); const D2 = _d.set(0, 0, 1).applyQuaternion(P4.q).clone();
  const at = (y0: number) => { const k = lerp(0.03, Math.abs(D2.y) > 0.3 ? clamp((y0 - P4.p.y) / D2.y, 0.05, 1.2) : 0.12, sm(0.5, 1, out)); return _c.copy(P4.p).addScaledVector(D2, k).clone(); }, a = at(lerp(0.45, 0.63, up)), b = at(lerp(0.33, 0.47, up));
  const wa = by > 0 ? w : w * join * sm(0.7, 0.98, out), wb = by < 0 ? w : w * join * sm(0.7, 0.98, out);
  if (wa > 0) grip(c, h, 1, a.x + 0.008, a.y, a.z - 0.016, D2.x, D2.y, D2.z, -0.5, 0, 0.85, wa, out >= 1 ? wa >= 1 : by > 0 && out < 0.4); if (wb > 0) grip(c, h, -1, b.x - 0.008, b.y, b.z - 0.016, D2.x, D2.y, D2.z, 0.5, 0, 0.85, wb, by < 0 ? out >= 1 || out < 0.4 : false);
}
/** Slides the fork's rods so that its cradle stands `len` from its foot (dot-dogu: p1..p4 along +z; the plain one of props.ts has its own way). */
function setFork(o: THREE.Object3D | null, len: number) {
  if (!o) return; let mine = false; const k = clamp((len - FORK.shut) / (FORK.open - FORK.shut)); o.traverse((n) => { const m = /(?:^|_)p([1-4])/.exec(n.name); if (m) { mine = true; n.position.z = (n.userData.z0 ??= n.position.z) + k * (FORK.open - FORK.shut) * Math.min(3, +m[1] - 1) / 3; } }); if (!mine) forkLength(o, len);
}
/** Hand over hand down a rope that comes from (x, y, z): five uneven pulls and one slip; returns how much has come in, 0..1. */
const PULLS = [0, 0.18, 0.34, 0.5, 0.58, 0.8, 1];
function haulDown(s: Snap, c: Chan, h: Hands, props: Props, x: number, y: number, z: number, u: number, load: THREE.Vector3 | null, w = 1): number {
  const n = PULLS.length - 1, v = clamp(u) * n, i = Math.min(n - 1, Math.floor(v)), f = v - i, slip = i === 3 ? span(f, 0.55, 0.65, 0.7, 0.95) : 0, near: S1 = i % 2 ? -1 : 1, pull = sm(0.3, 0.85, f), a = lerp(PULLS[i], PULLS[i + 1], pull) - 0.035 * slip;
  const hx = x * 0.35, hz = Math.min(z * 0.7, 0.36), up = v3(hx, 0.66, hz), low = v3(hx, 0.40, hz - 0.03);
  for (const s1 of BOTH) { const pulls = s1 === near, k = pulls ? lerp(0, 1, pull) : 1, g = pulls ? k : f < 0.3 ? 1 : 1 - sm(0.75, 1, f) * 1; const yy = lerp(up.y, low.y, g) + (pulls ? 0.05 * slip : 0) - (s1 > 0 ? 0 : 0.0); grip(c, h, s1, hx + s1 * 0.008, yy, lerp(up.z, low.z, g) - 0.012, 0, 1, 0.05, -s1 * 0.5, 0, 0.85, w); elbow(c, s1, 0.8, -0.7, -0.4); }
  lean(c, (-9 * pull - 3) * w); hips(c, 4 * w); hipAt(c, 0.012 * near * w, -0.02 * pull * w - 0.015 * slip, 0); chest(c, 5 * (1 - pull) * w, 6 * near * (1 - pull) * w);
  const pts: [number, number, number, number?][] = [[hx + 0.05, 0.02, hz + 0.05], [hx, low.y - 0.05, hz, 0.02], [hx, up.y + 0.04, hz], [x, y, z, 0.01 + 0.03 * slip]]; if (load) pts.push([load.x, load.y, load.z]); rope(props, 0, pts); void s; return a;
}
/** Upright from his shoulder: a post or pole whose foot goes to (x, y, z), its length L. u 0..1 */
function stand(o: Pose, x: number, y: number, z: number, L: number, u: number) { bySide(P2); if (P2.q.x < 0) P2.q.set(-P2.q.x, -P2.q.y, -P2.q.z, -P2.q.w); setPose(P4, x, y + L / 2, z); mixPose(o, P2, P4, u, 0.05); const foot = _c.set(0, -L / 2, 0).applyQuaternion(o.q).add(o.p).y; if (foot < y) o.p.y += y - foot; return o; }
/** Both hands round an upright bar o at heights a (left) and b (right). */
function onPost(c: Chan, h: Hands, o: Pose, r: number, a: number, b: number, w = 1) { const y = _a.set(0, 1, 0).applyQuaternion(o.q).clone(); if (y.y < 0) y.negate(); for (const s of BOTH) { const k = Math.abs(y.y) > 0.35 ? ((s > 0 ? a : b) - o.p.y) / y.y : (s > 0 ? 0.1 : -0.25), p = _c.copy(o.p).addScaledVector(y, clamp(k, -0.7, 0.6)); grip(c, h, s, p.x + s * r * 0.75, p.y, p.z - r * 0.75, y.x, y.y, y.z, -s * 0.7, 0, 0.7, w); elbow(c, s, 0.8, -0.6, -0.4, w); } }

/** Turned end for end if need be, so that its long side (y) runs to his right. */
const toRight = (o: Pose) => { if (_a.set(0, 1, 0).applyQuaternion(o.q).x > 0) o.q.multiply(HALF); return o; };
const HALF = new THREE.Quaternion(0, 0, 1, 0);
/** A pole from his shoulder to upright on (x, y, z): its foot goes down before him first, then it is walked up past his left side. */
function raise(o: Pose, x: number, y: number, z: number, L: number, u: number, free_ = 0) {
  bySide(P2); { const k = Math.max(free_, sm(0, 0.25, u)); P2.p.lerp(RIDE.piece.at.p, k); P2.q.slerp(RIDE.piece.at.q, k); } const short = L < 1, d0 = _a.set(0, 1, 0).applyQuaternion(P2.q).clone(), f0 = P2.p.clone().addScaledVector(d0, L / 2), a = lerp(-0.07, Math.PI / 2, sm5(0.12, 1, u)), k = sm5(0, 0.62, u), foot = _c.set(lerp(f0.x, lerp(L > 1 ? 0.3 : 0.24, x, sm(0.82, 1, u)), k), lerp(f0.y, y, short ? sm5(0.4, 1, u) : k), lerp(f0.z, z, k)), d = _b.set(0, Math.sin(a), -Math.cos(a));
  o.p.copy(foot).addScaledVector(d, L / 2); o.q.setFromUnitVectors(UP, d); return o;
}
/** A long pole up by the hand: lifted at its middle, its foot comes down ahead and is drawn in over the ground as it tilts, then drops into the hole (y below the ground). The hand stays at one height. */
function tilt(o: Pose, x: number, y: number, z: number, L: number, u: number) {
  const a = lerp(-0.05, Math.PI / 2, sm(0.05, 0.86, u)), fall = sm5(0.84, 1, u), hy = 0.64, fy = lerp(0.05, y, fall), s = Math.min(L / 2, (hy - fy) / Math.max(0.05, Math.sin(a))), hz = lerp(0.21, z, sm(0.2, 0.86, u)), d = _b.set(0, Math.sin(a), -Math.cos(a));
  o.p.set(lerp(0.3, x, sm(0.6, 0.9, u)), hy, hz).addScaledVector(d, L / 2 - s); o.q.setFromUnitVectors(UP, d); return o;
}
/** Both hands along a pole while it goes up: each where the pole passes nearest to where that hand likes to be. r: half its thickness. */
function along(c: Chan, h: Hands, o: Pose, L: number, r: number, u: number, ya: number, yb: number, w = 1, right = 1) {
  const y = _a.set(0, 1, 0).applyQuaternion(o.q).clone(), at = (tx: number, ty: number, tz: number) => o.p.clone().addScaledVector(y, clamp((tx - o.p.x) * y.x + (ty - o.p.y) * y.y + (tz - o.p.z) * y.z, -L / 2 + 0.05, L / 2 - 0.05));
  const a = at(lerp(RIDE.piece.at.p.x, 0.262, u), lerp(0.66, ya, u), lerp(0.17, 0.34, u)), b = at(0.1, yb, 0.34), n = _b.set(lerp(0, -0.55, u), lerp(1, 0, u), lerp(0.1, 0.8, u)); n.addScaledVector(y, -n.dot(y)).normalize(); palm(h, 1, a.x - n.x * r, a.y - n.y * r, a.z - n.z * r, lerp(-0.6, y.x, u), lerp(0.4, y.y, u), lerp(0.3, y.z, u), n.x, n.y, n.z, w, true); fingers(c, 1, u > 0.3 ? 'round' : 'hook'); elbow(c, 1, 0.85, -0.8, -0.1);
  const v = sm(0.88, 1, u) * right; if (v > 0) { n.set(0.6, 0, 0.8).addScaledVector(y, -0.6 * y.x - 0.8 * y.z).normalize(); palm(h, -1, b.x - n.x * r, b.y - n.y * r, b.z - n.z * r, y.x, y.y, y.z, n.x, n.y, n.z, v * w, v >= 0.999 && w >= 0.999); fingers(c, -1, 'round'); elbow(c, -1, 0.8, -0.8, -0.2); }
}
/** A piece onto the hut: posts by hand, beams and boards by the fork, stakes with the hammer. */
const place: Act = (s, c, h, props, w, m) => {
  const n = mem.n, t = s.t / s.dur * 7, shape = w.thing, F = FORM[shape], L = F?.len ?? 1.9; poseOfWorld(P1, w.at, w.q); if (F?.flat) P1.q.multiply(LIES); const slot = { p: P1.p.clone(), q: P1.q.clone() }; void m;
  if (n < 4) {
    // foot first, up, let fall three times and trodden, one push with both palms
    const u = sm(0.15, 2, t), ram = t > 2.2 && t < 5.9 ? (t - 2.2) / 1.2 : -1, i = Math.floor(ram), f = ram - i, up = ram < 0 || i > 2 ? 0 : f < 0.45 ? sm(0, 0.42, f) : f < 0.57 ? 1 - ((f - 0.45) / 0.12) ** 2 : 0, hit = ram >= 0 && i < 3 && f > 0.57 ? (f - 0.57) * 1.2 : 9, x = slot.p.x, z = slot.p.z, push = span(t, 6.0, 6.3, 6.5, 6.85), y0 = slot.p.y - L / 2;
    const o = raise(P3, x, y0 + 0.03 * (1 - sm(2.2, 5.4, t)), z, L, u); o.p.y += 0.075 * up; { const by = Math.sin(clamp((u - 0.55) / 0.45) * Math.PI); o.p.z += 0.03 * by; chest(c, -4 * by); }   /* (round before his face, not through it) */ show(props, 'held', shape, o); burden(c, RIDE.piece, 1 - u); const work = sm(1.4, 2, t) * sm(7, 6.4, t); hipAt(c, 0.01, (0.022 * up - 0.035 * (1 - up)) * work, -0.03 * work); hips(c, 1 * (1 - up) * work); chest(c, -2 * work, 10 * sm(1.2, 2, t)); knock(c, hit, 1.5);
    along(c, h, o, L, 0.055, u, 0.66, 0.44, 1 - sm(6, 6.2, t)); if (push > 0) { for (const q of BOTH) { palm(h, q, x - 0.01, q > 0 ? 0.68 : 0.54, z - 0.056, -q * 0.75, 0.65, 0.1, 0, 0, 1, push, push > 0.999); fingers(c, q, 'flat', push); elbow(c, q, 0.8, -0.6, -0.3); } lean(c, 7 * push); }
    if (hit < 0.05) chips(props, s, 40 + i, x, 0.02, z - 0.05, 0, 0.7, -0.5, 6, CLOD, SAND, 1);
    lookAt(c, x * 0.7, lerp(lerp(0.3, 0.72, sm(1, 2, t)), 1.45, span(t, 5.3, 5.7, 5.9, 6.2)), z + 0.15, sm(0, 0.3, t));
  } else if (n < 18) {
    // the fork out of the pack, the piece down into it, up, three shoves, the fork away, two pulls at the lashing, a look along it
    const out = clamp((t - 0.6) / 0.85), on = sm5(1.5, 2.3, t), up = sm(2.35, 3.45, t), sh = t > 3.5 && t < 4.8 ? Math.max(0, Math.sin((t - 3.5) / 1.3 * 3 * Math.PI)) ** 2 : 0, home = sm(3.5, 4.7, t), off = clamp((t - 4.85) / 0.75), x = slot.p.x, top = V(x, lerp(0.57, slot.p.y - 0.05, up), lerp(0.42, slot.p.z, up)); top.y -= 0.035 * (1 - home) - 0.014 * sh;
    bySide(P2); const from = { p: P2.p.clone(), q: P2.q.clone() }, mid = toRight({ p: V(top.x, top.y + 0.05, top.z), q: slot.q.clone() }), o = pose(); toRight(slot); if (from.q.dot(mid.q) < 0) from.q.set(-from.q.x, -from.q.y, -from.q.z, -from.q.w); mixPose(o, from, mid, on, 0.05); { const by = Math.sin(on * Math.PI); o.p.z += 0.16 * by; o.p.y -= 0.07 * by; }   /* (round before his face, under the screen, not through it) */ if (home > 0) o.p.lerp(slot.p, home); show(props, 'held', shape, o); burden(c, RIDE.piece, 1 - on);
    // (the right hand fetches the fork: the left one has the piece until it lies in the cradle, and only then comes to the fork too)
    const k = Math.min(out, 1 - off), has = t > 0.5 && t < 5.7, e = span(t, 0.0, 0.45, 0.65, 1.0) + span(t, 5.2, 5.6, 5.75, 6.0), lay = 1 - sm(2.25, 2.5, t); if (has) forkTo(c, h, props, x * 0.7, lerp(0.27, 0.23, up), top, k, up, 1, -1, 1 - lay);
    if (e > 0) { if (!has) { onChest(P4, setPose(P4, -PACK[0], PACK[1], PACK[2])); palm(h, -1, P4.p.x, P4.p.y, P4.p.z, 0.4, 0.2, -0.9, 0, -1, -0.2, e); fingers(c, -1, 'open', e); } elbow(c, -1, 0.8, 0.9, 0.35, e); } if (e > 0 || has && k < 1) fetches(c, e, k, has, -1);
    if (on <= 0) clasp(c, h, RIDE.piece, o, 1, false); else if (lay > 0) { const y = _a.set(0, 1, 0).applyQuaternion(o.q).clone(), q = _c.copy(o.p).addScaledVector(y, (y.z < 0 ? -1 : 1) * 0.1 * (1 - on) - (y.x > 0 ? -1 : 1) * 0.1 * on); palm(h, 1, q.x, q.y - 0.047, q.z, -0.35, 0.1, 0.9, 0, 1, -0.1, lay, lay >= 1); fingers(c, 1, 'hook', lay); elbow(c, 1, 0.75, -0.9, 0.3, lay); }
    // (gets under it, knees bent; the legs send it up, arms after them, right up on his toes at each shove)
    const under = span(t, 1.9, 2.4, 2.5, 3.0), lift = up * (1 - sm(0, 0.35, off)); braced(c, sm(1.7, 2.6, t) * (1 - sm(4.9, 5.6, t)), 0.06, -0.03, 0.105, 0.6 * under * (1 - lift) + 0.75 * lift + 0.25 * sh * lift);
    lean(c, (4 * sh + 2) * lift); hipAt(c, 0, -0.062 * under - 0.088 * lift * (1 - sh) * (1 - sm(4.5, 4.75, t)) + 0.012 * lift * sh - 0.012 * lift, -0.03 * lift); hips(c, 6 * under + 7 * lift * (1 - sh) * (1 - sm(4.5, 4.75, t))); chest(c, 6 * under - 9 * lift - 6 * sh); knock(c, sh > 0.9 ? 0.05 : 9, 0.4); for (const q of BOTH) if (lift > 0) elbow(c, q, 1, 0.35, -0.1, lift);
    const tie = span(t, 5.84, 5.97, 6.68, 6.82); if (tie > 0) { const p = 0.07 * Math.max(0, Math.sin((t - 6.1) / 0.45 * 2 * Math.PI)) * (t > 6.1 && t < 6.55 ? 1 : 0), X = x * 0.8, over = sm(5.95, 6.12, t) * (1 - sm(6.54, 6.68, t)), b = 0.06 * Math.sin(over * Math.PI);
      for (const q of BOTH) grip(c, h, q, X, 0.6 - p - (q < 0 ? 0.13 : 0), 0.34, 0, 1, 0.05, -q * 0.5, 0, 0.85, tie);
      // (the cord is paid out of his closed hands: its end goes up over the piece and hangs down behind it, two pulls, and it comes down into his hands again)
      if (over > 0.01) rope(props, 0, [[X, lerp(0.47, 0.30, over) - p, 0.33], [X, 0.47 - p, 0.34], [X, 0.6 - p, 0.34], [lerp(X, x, over), lerp(0.6 - p, slot.p.y, over) + b, lerp(0.34, slot.p.z, over) - b, 0.02 * over], [lerp(X, x, over) + 0.03 * over, lerp(0.6 - p, slot.p.y, over) + b - 0.17 * over, lerp(0.34, slot.p.z, over) - b + 0.07 * over, 0.02 * over]], 0.009 * Math.min(1, over * 5)); lean(c, -(3 + 45 * p) * tie); }
    lookAt(c, x + 0.6 * span(t, 6.55, 6.8, 9, 9.1), lerp(0.7, slot.p.y, Math.max(sm(2, 2.6, t), 0)), slot.p.z + 0.1, sm(0, 0.4, t));
  } else {
    // the stake stands in his right hand, six blows of the hammer; the hand is away before the third
    const u = sm(0.15, 1.35, t), x = slot.p.x, z = slot.p.z, kit = { has: t > 1.5 && t < 6.45, k: sm5(1.55, 2.1, t) * (1 - sm5(5.75, 6.3, t)), reach: Math.max(span(t, 1.15, 1.45, 1.55, 2.1), span(t, 5.85, 6.3, 6.45, 6.7)) }, per = 0.5, S = (v: number) => sixBlows(v, 2.7, per), st = S(t), deep = 0.02 * (6 - Math.min(6, st.hit)), let_ = sm(2.7 + 1.6 * per, 2.7 + 2.1 * per, t);
    const o = raise(P3, x, slot.p.y - L / 2 + deep, z, L, u); { const by = Math.sin(clamp((u - 0.12) / 0.8) * Math.PI); o.p.z += 0.1 * by; chest(c, -5 * by); } show(props, 'held', shape, o); const topY = o.p.y + L / 2; burden(c, RIDE.piece, 1 - u); hipAt(c, 0, -0.03 * u, 0); chest(c, -3 * u);   // (its top is as high as his face: he keeps back from it)
    along(c, h, o, L, 0.036, u, 0.5, 0.4, 1 - sm(1.1, 1.35, t)); { const y = _a.set(0, 1, 0).applyQuaternion(o.q); if (u > 0.3) { const v = sm(0.3, 0.7, u) * (1 - sm(5.7, 6, t)); grip(c, h, -1, x * u + o.p.x * (1 - u) - 0.022 - 0.07 * let_, 0.51 + 0.03 * let_, z - 0.028 - 0.06 * let_, y.x, y.y, y.z, 0.6, 0, 0.8, v, v >= 1 && let_ === 0); if (let_ > 0) fingers(c, -1, 'open', let_); } }
    if (t > 1.1) hammer(c, h, props, 'hammer', st, x, topY, z, kit, 0.2); if (st.hit) chips(props, s, 60 + st.hit, x, 0.02, z, 0, 0.5, -0.4, 2, CLOD, SAND, 0.7);
    const p = span(t, 6.05, 6.35, 6.6, 6.95); if (p > 0) { palm(h, -1, x - 0.005, topY - 0.06, z - 0.037, 0.3, 0.9, 0.2, 0, 0, 1, p, p >= 0.999); fingers(c, -1, 'flat', p); lean(c, 6 * p); } lookAt(c, x, topY, z + 0.05, sm(0, 0.4, t));
  }
};
/** six even blows from t0, one each `per`; the last at t0 + 6 per */
function sixBlows(t: number, t0: number, per: number, n = 6): Stroke { const v = (t - t0) / per, hit = clamp(Math.floor(v), 0, n), f = v - Math.floor(v), since = hit ? (v - hit) * per : 9; let up = 0; if (v < 0) up = 0.5 * sm(-1, 0, v) * 0.6; else if (hit >= n) up = 0.3 * sm(0.1, 0.6, (v - n)); else up = f < 0.1 && hit ? 0 : f < 0.62 ? sm(0.1, 0.62, f) : f < 0.76 ? 1 : 1 - ((f - 0.76) / 0.24) ** 2; return { up, hit, since, rest: 0, size: 1, off: 0, bout: 0 }; }

/** Steps back, head to one side, to the other, comes forward, pushes, turns away. */
const review: Act = (s, c, h, props, w, m) => {
  const u = s.p, a = span(u, 0.1, 0.18, 0.28, 0.35), b = span(u, 0.33, 0.4, 0.5, 0.56), near = m.z < 0.62 ? 1 : 0, p = span(u, 0.68, 0.76, 0.86, 0.94) * near; head(c, 0, 0, 25 * a - 25 * b); chest(c, 0, 0, 4 * a - 4 * b); eyes(c, 1 - 0.25 * Math.max(a, b)); void props; void w;
  lookAt(c, m.x, clamp(m.y, 0.1, 1.9), m.z, 1 - sm(0.93, 1, u)); head(c, 0, 24 * sm(0.93, 1, u) * (hk(s.spell, 3) < 0.5 ? 1 : -1), 0);
  // (does it hold? both palms against it, where it stands before him at the height of his chest. What is over his head or under his feet he cannot
  //  push: he brushes his hands off, low before him. Never up where his face is)
  if (p > 0) { if (m.y > 0.35 && m.y < 1.2 && m.z > 0.3) pushAt(c, h, m.x * 0.6, clamp(m.y, 0.45, 0.58), Math.min(m.z, 0.42), 0.07, p, 0.6 + 0.4 * Math.sin(sm(0.74, 0.86, u) * Math.PI));
    else { const a = wave(s.t, 0.62) * 0.032 * span(u, 0.72, 0.76, 0.84, 0.88); for (const q of BOTH) { palm(h, q, q * 0.016, 0.44 + q * a, 0.255, -q * 0.15, 0.35, 0.9, -q, 0, 0.05, p); fingers(c, q, 'flat', p); elbow(c, q, 1, -0.5, -0.2, p); } } }
};

/** Grass: the right hand gathers a tuft, the sickle draws through its foot, the tuft goes on the heap at his right; bound at the end. */
const cut: Act = (s, c, h, props, w, m) => {
  const l = left(s), k = kitOf(s, 0.4, 4.7), T = 2.3, v = Math.max(0, s.t - 2.2) / T, i = Math.floor(v), f = l < 4.2 ? 0 : v - i, bend = sm(0.4, 1.4, s.t) * (l < 1.9 ? sm(0.3, 1.9, l) : 1), side = (hk(s.spell, 200 + i) - 0.5) * 0.22, tx = 0.6 * side - 0.03, tz = 0.35 + 0.02 * wave(i, 5);
  const take = sm(0.05, 0.25, f) , draw = sm(0.32, 0.55, f), lay = sm(0.58, 0.8, f), back = sm(0.86, 1, f), hug = l < 4.2 ? 1 : 0; kneelTo(c, bend, 0.45); chest(c, 0, 14 * (draw - 0.5) * (1 - lay) - 10 * lay * (1 - back), 0);
  if (!hug) {
    const gx = lerp(lerp(tx, -0.3, lay), tx, back), gy = lerp(lerp(0.22, 0.13, lay) + 0.12 * span(f, 0.56, 0.68, 0.7, 0.82), 0.22, back), gz = lerp(lerp(tz, 0.2, lay), tz, back), held = f > 0.12 && f < 0.82; grip(c, h, -1, gx, gy, gz - 0.02, 0, 1, 0, 0.5, 0, 0.85, sm(0.9, 1.5, s.t), held && s.t > 2.2); fingers(c, -1, 'open', held ? 0 : 1);
    if (held) show(props, 'tuft', 'tuft', setPose(P3, gx, gy + 0.02, gz, 0, 0, -0.9 * lay)); const swing_ = lerp(0.24, -0.02, draw), e = _E.set(tx + swing_ + 0.02, 0.05 + 0.05 * (1 - draw), tz + 0.02 - 0.06 * draw); byEdge(_T, 'sickle', e, V(-0.35 - 0.4 * draw, -0.42, 0.72), V(-0.75, -0.05, -0.6)); if (lay > 0) _T.p.add(_c.set(0.12 * lay * (1 - back), 0.08 * lay * (1 - back), -0.04 * lay * (1 - back)));
    wield(c, h, props, 'sickle', _T, k, false); if (draw > 0.5 && f < 0.6) chips(props, s, i + 1, tx, 0.06, tz, -0.3, 0.5, -0.2, 3, v3(0.05, 0.003, 0.006), STRAW, 0.5); lookAt(c, lerp(tx, -0.25, lay * (1 - back)), 0.12, tz, bend);
    if (i > 0) show(props, 'heap', 'grass', setPose(P3, -0.3, 0.06 + 0.004 * Math.min(i, 12), 0.16, 0, 0.25, Math.PI / 2), clamp(0.35 + i * 0.03, 0.35, 0.8));
  } else {
    // (bound: both hands gather the heap, a turn of straw, up against the chest)
    const g = sm5(3.5, 2.7, l), up = sm5(1.5, 0.35, l); wield(c, h, props, 'sickle', _T, k, false); setPose(P3, lerp(-0.33, 0, g), lerp(0.12, 0.12, g), lerp(0.16, 0.34, g), 0, 0.25 * (1 - g), Math.PI / 2); onChest(P2, RIDE.grass.at); mixPose(P4, { p: P3.p.clone(), q: P3.q.clone() }, P2, up, 0.03); const T2 = show(props, 'heap', 'grass', P4, lerp(0.8, 1, up));
    const ww = sm(3.5, 3.0, l); if (l < 3.6) for (const q of BOTH) { const wr = wave(l, 0.7) * 0.03 * (1 - up) * span(l, 1.6, 1.9, 2.8, 3.1); const yy = lerp(0.1, 0.03, up), z0 = lerp(0, 0.1, up); palm(h, q, P4.p.x + q * 0.1 * lerp(1, 0.1, up), P4.p.y + (q > 0 ? 1 : -1) * 0.09 * up + (1 - up) * yy * 0.6 + wr, P4.p.z + z0 - 0.02 * (1 - up), -q * 0.9, -0.3 * (1 - up), 0.5, -q * 0.7 * (1 - up), -0.4 * (1 - up), -up, ww, false); fingers(c, q, 'flat', ww); elbow(c, q, 1, 0, 0, ww); } if (up > 0.02) loose(h, T2, P4, true, true); if (up > 0) burden(c, RIDE.grass, up); lookAt(c, 0, 0.2, 0.34, 1 - up);
  }
};
/** Four places in the soil: hole, seed, closed with a flat palm, one push. */
const plant: Act = (s, c, h, props, w, m) => {
  const T = Math.max(1, s.dur - 2.4) / 4, v = clamp((s.t - 1.3) / T, 0, 3.999), i = Math.floor(v), f = v - i, k = sm(0.2, 1.1, s.t) * sm(0, 1, left(s)), x = m.x + 0.17 - 0.07 * i, z = m.z - 0.05 + (i % 2 ? 0.04 : -0.02), g = m.y; kneelTo(c, k, 0.85);
  const poke = span(f, 0.12, 0.22, 0.26, 0.34), take = span(f, 0.32, 0.42, 0.46, 0.55), drop = span(f, 0.54, 0.62, 0.68, 0.74), pat = span(f, 0.76, 0.82, 0.9, 0.98), y = g + 0.1 - 0.105 * poke - 0.04 * drop - 0.1 * pat, bx = lerp(x, -0.09, take), by = lerp(y, g + 0.16, take), bz = lerp(z, z - 0.09, take), ww = sm(0.7, 1.4, s.t) * sm(0.2, 0.9, left(s));
  palm(h, 1, bx, by, bz, -0.1, lerp(-1, -0.1, pat), lerp(0.25, 1, pat), 0, -lerp(0.25, 1, pat), -lerp(0.9, 0, pat), ww, (poke > 0.98 || pat > 0.98) && ww >= 1); fingers(c, 1, pat > 0.4 ? 'flat' : 'pinch', ww); palm(h, -1, -0.12, g + 0.13, z - 0.1, 0.4, 0, 0.9, 0.1, 1, 0, ww, false); fingers(c, -1, 'round', ww * 0.7); if (f > 0.4 && f < 0.7) show(props, 'seed', 'seed', setPose(P3, bx, by - 0.012, bz + 0.01), 1);
  if (pat > 0.5) chips(props, s, i + 1, x, g + 0.02, z, 0, 0.3, 0, 3, v3(0.012, 0.008, 0.012), SOIL, 0.4); if (pat > 0) { chest(c, 4 * pat); } lookAt(c, x, g, z, k); void w;
};
/** Four fruits: the right hand under it, the left one twists it off, into the crook of the arm; all into the pack at the end. */
const harvest: Act = (s, c, h, props, w, m) => {
  const early = s.kind === 'harvest-early', T = (s.dur - 1.1) / 4, v = clamp(s.t / T, 0, 4), i = Math.min(3, Math.floor(v)), f = v >= 4 ? 1 : v - i, end = sm5(s.dur - 1.05, s.dur - 0.35, s.t), P = (n: number) => v3(m.x + [0.11, -0.09, 0.02, 0.14][n], m.y + [0.36, 0.3, 0.44, 0.24][n], m.z + [-0.05, -0.06, -0.09, 0.0][n]), p = P(i), nest = v3(-0.14, early ? 0.44 : 0.47, 0.19);
  const to = sm(0, early ? 0.25 : 0.32, f), tw = span(f, 0.36, 0.46, 0.5, 0.58), off = sm5(0.55, 0.85, f), x = lerp(p.x, nest.x + 0.05, off), y = lerp(p.y, nest.y + 0.05, off), z = lerp(p.z, nest.z, off) - 0.02 * tw, b = 1 - end; hips(c, 10 * b * sm(0, 0.5, s.t)); chest(c, 12 * b * sm(0, 0.5, s.t), 6 * wave(v, 4)); if (p.y < 0.32) hipAt(c, 0, -0.05 * (1 - off), 0); braced(c, sm(0.1, 0.9, s.t) * (1 - end), 0.11, -0.07, 0.115); hipAt(c, 0, -0.03 * b * sm(0, 0.5, s.t), -0.045 * b * sm(0, 0.5, s.t));
  palm(h, 1, x + 0.045, y, z - 0.01, -0.2, 0.3 - 0.5 * tw, 1, -0.95, 0, 0.1, (i ? 1 : to) * b, off < 0.02 && to > 0.99 || off > 0); fingers(c, 1, 'round', sm(0.25, 0.35, f)); elbow(c, 1, 0.9, -0.5, -0.4);
  if (early) palm(h, -1, nest.x, nest.y - 0.06, nest.z + 0.03, 0.9, 0.1, 0.4, 0, 1, 0, sm(0, 0.5, s.t) * b, i > 0); else { const u = to * (1 - off); palm(h, -1, lerp(nest.x, p.x - 0.02, u), lerp(nest.y - 0.05, p.y - 0.05, u), lerp(nest.z + 0.03, p.z, u), lerp(0.9, 0.3, u), 0.1, lerp(0.4, 1, u), 0, 1, 0, sm(0, 0.4, s.t) * b, u > 0.98); } fingers(c, -1, 'hook');
  if (f > 0.34) show(props, 'fruit' + i, 'fruit', setPose(P3, x, y, z)); for (let n = 0; n < i; n++) { setPose(P3, nest.x + (n % 2) * 0.06 - 0.02, nest.y + 0.02 + (n > 1 ? 0.05 : 0), nest.z + 0.01 * n); if (end > 0) { onChest(P2, setPose(P2, 0.05, 0.72, -0.12)); mixPose(P3, P3, P2, end, 0.12); if (end > 0.97) continue; } show(props, 'fruit' + n, 'fruit', P3); }
  if (end > 0) { const q = span(end, 0, 0.6, 0.85, 1); palm(h, 1, lerp(0.1, 0.13, end), lerp(0.5, 0.74, end), lerp(0.2, -0.08, end), -0.3, 0.6, -0.7, 0, -0.5, -0.8, q); chest(c, 0, 8 * end); } lookAt(c, p.x, p.y, p.z, (1 - 0.5 * off) * b); void w;
};
/** Rope at the bench, on his feet: the strands are caught round a peg in the plank at his right, he holds them taut before his chest, twists
 *  with the left hand and lays the turns with the right, draws the finished length up and through, and it goes down in a coil at his left. */
const ropeAtBench: Act = (s, c, h, props, w, m) => {
  const T = 6, k = sm(0.2, 1.3, s.t) * sm(0, 1, left(s)), v = Math.max(0, s.t - 1.5) / T, i = Math.floor(v), f = v - i, near = clamp(m.z - 0.3, 0, 0.11), bed = m.y, z = m.z - near, on = sm(0.9, 2.2, s.t) * sm(0.2, 1.3, left(s)), ax_ = _A0.set(1, 0, 0).applyQuaternion(_q.set(w.q.x, w.q.y, w.q.z, w.q.w).premultiply(_q2.setFromAxisAngle(UP, -mem.g.head))).clone(); if (ax_.x < 0) ax_.negate(); const X = (a: number, y: number, b = 0) => V(m.x + ax_.x * a - ax_.z * b, bed + y, z + ax_.z * a + ax_.x * b);   // (along the bench, up from it, across it)
  const pull = sm5(0.7, 0.8, f) * (1 - sm5(0.88, 1, f)), roll = (1 - sm(0.66, 0.7, f)) * sm(0, 0.04, f), a = wave(s.t, 0.62) * roll * sm(2.2, 3, s.t), slide = sm(0.05, 0.66, f) * (1 - sm(0.86, 1, f)), look = span(f, 0.76, 0.8, 0.86, 0.94);
  braced(c, k, 0.04, -0.05, 0.11); hipAt(c, (0.012 + 0.03 * pull) * k, -0.014 * k, -0.02 * pull * k); hips(c, 2 * k, -4 * pull * k); chest(c, (3 - 7 * pull) * k, (3 * a - 13 * pull) * k, 5 * pull * k); head(c, 0, 0, 4 * a * k - 5 * look * k);
  const peg = X(-0.33, 0, 0.03), L = V(m.x + lerp(0.16, 0.25, pull), bed + lerp(0.14, 0.27, pull) + 0.012 * a, z - 0.09 - 0.03 * pull), Rr = V(lerp(m.x - 0.13, m.x + 0.0, slide), 0, 0), q = clamp((Rr.x - peg.x) / (L.x - peg.x)); Rr.y = lerp(peg.y + 0.085, L.y, q); Rr.z = lerp(peg.z, L.z, q);
  const dir = _s1.copy(L).sub(peg).normalize().clone(), turn = 0.95 * a;   // (the left hand turns about the rope)
  const n = V(0, -Math.cos(turn - 0.5), Math.sin(0.5 - turn)); n.addScaledVector(dir, -n.dot(dir)).normalize(); grip(c, h, 1, L.x, L.y - 0.004, L.z - 0.004, -dir.x, -dir.y, -dir.z, n.x, n.y, n.z, on, false); grip(c, h, -1, Rr.x, Rr.y, Rr.z, dir.x, dir.y, dir.z, 0, -0.85, 0.5, on, false); elbow(c, 1, 1, -0.1 + 0.3 * pull, -0.4, on); elbow(c, -1, 1, -0.3, -0.4, on);
  if (s.t > 0.9 && left(s) > 0.6) {
    show(props, 'peg0', 'peg', setPose(P3, peg.x, bed + 0.05, peg.z, 0, 0, 0)); const coil = X(0.36, 0.03, 0.07); show(props, 'coil', 'coil', setPose(P4, coil.x, coil.y, coil.z, Math.PI / 2, 0, 0), clamp(0.62 + 0.06 * i, 0.62, 1));
    if (on > 0.5) { rope(props, 0, [[peg.x, bed + 0.085, peg.z], [Rr.x, Rr.y, Rr.z, 0.004], [L.x, L.y, L.z, 0.002], [L.x + 0.07, bed + 0.12, L.z + 0.09, 0.03], [coil.x, coil.y + 0.02, coil.z, 0.02]], 0.0125); rope(props, 1, [[peg.x + 0.01, bed + 0.075, peg.z], ...[X(-0.4, 0.012, 0.06), X(-0.5, 0.01, 0.03)].map((q) => [q.x, q.y, q.z, 0.004] as const)], 0.006); }
  }
  const e = V(lerp(Rr.x, L.x, 0.5 + 0.5 * pull), lerp(Rr.y, L.y, 0.5), L.z); toWorld(_z, e.x, e.y, e.z); if (GAZE) GAZE.look(_z, 0.9 * k, 0.32, 'bench'); else lookAt(c, e.x, e.y, e.z, k);
};
/** Rope: seated, the strand under one foot, both palms roll it away; the finished end drawn up and round the elbow. */
const twist: Act = (s, c, h, props, w, m) => {
  if (w.thing === 'rope') return ropeAtBench(s, c, h, props, w, m);
  const thin = s.kind !== 'twist', k = sm(0.2, 1.6, s.t) * sm(0, 1.1, left(s)); sit(c, k, 0.75); hips(c, 7 * k); chest(c, 10 * k); const T = 5.6, v = Math.max(0, s.t - 2) / T, i = Math.floor(v), f = v - i, roll = f < 0.72 ? 1 : 0, dr = span(f, 0.74, 0.86, 0.9, 1), a = wave(s.t, s.quick ? 0.7 : 0.8) * roll * sm(1.6, 2.4, s.t), ww = sm(1, 1.8, s.t) * sm(0.2, 1, left(s)), x0 = 0.0, y0 = 0.33, z0 = 0.27;
  palm(h, 1, x0 + 0.012 + 0.17 * dr, y0 + 0.015 + 0.2 * dr, z0 + 0.035 * a - 0.02 * dr, -0.5, 0.25, 0.85, -1, 0.05, -0.2, ww, ww >= 1); palm(h, -1, x0 - 0.012, y0 - 0.015 * 0, z0 - 0.035 * a, 0.5, 0.25, 0.85, 1, 0.05, -0.2, ww, ww >= 1); for (const q of BOTH) { fingers(c, q, dr > 0.3 ? 'round' : 'flat', ww); elbow(c, q, 1, -0.4, -0.2, ww); } chest(c, 0, 3 * a - 10 * dr, 4 * dr);
  if (ww > 0.5) rope(props, 0, [[-0.095, 0.03, 0.3], [x0, y0 - 0.02, z0 + 0.01, 0.015], [x0 + 0.012 + 0.17 * dr, y0 + 0.01 + 0.2 * dr, z0], [0.19, 0.24, 0.12, 0.05]], thin ? 0.005 : 0.009); if (s.t > 2 && left(s) > 0.7) show(props, 'coil', 'coil', setPose(P3, 0.2, 0.14, 0.1, Math.PI / 2, 0, 0), clamp(0.5 + 0.05 * i, 0.5, 1));
  lookAt(c, x0 + 0.1 * dr, y0, z0, k); void m; void w;
};
/** The house, by the kind of piece: hole and post; plates and rafters by rope; thatch; lattice; daub; floor and table. */
const house: Act = (s, c, h, props, w, m) => {
  const n = mem.n, l = left(s), kind = w.thing.split(':')[0]; poseOfWorld(P1, w.at, w.q); const slot = { p: P1.p.clone(), q: P1.q.clone() };
  if (n < 6 && kind === 'long-post') {
    // 0-.6 the hoe digs, .6-.8 the post up and in, then stones and stamping
    const dig = 0.58 * s.dur, x = slot.p.x, z = Math.max(0.3, slot.p.z), L = 2.5;
    if (s.t < dig) { till({ ...s, dur: dig + 0.3, leftSeen: (dig + 0.3 - s.t) / s.rate, p: s.t / dig, ends: 'time' }, c, h, props, w, V(x, 0, z)); show(props, 'lying', 'long-post', setPose(P3, 0.34, 0.05, 0.25, Math.PI / 2, 0.05, 0)); return; }
    const t = s.t - dig, R = s.dur * 0.2, g = sm5(0.12, 0.42, t / R), low = span(t / R, 0, 0.12, 0.2, 0.45); squat(c, low); setPose(P2, 0.34, 0.05, 0.25, -Math.PI / 2, 0.05, 0); const lie = { p: P2.p.clone(), q: P2.q.clone() }; tilt(P4, x, -0.35, z, L, clamp((t / R - 0.3) / 0.7)); if (lie.q.dot(P4.q) < 0) lie.q.set(-lie.q.x, -lie.q.y, -lie.q.z, -lie.q.w); const o = mixPose(P3, lie, P4, g, 0.02); show(props, 'held', 'long-post', o); along(c, h, o, L, 0.048, sm(0.3, 1, t / R), 0.66, 0.46, sm(0, 0.12, t / R)); chest(c, -3 * g, 10 * g);
    const st = t - R; if (st > 0) { const b = st % 1.15, foot = b < 0.8 ? Math.sin(clamp(b / 0.5) * Math.PI) : 0, q: S1 = Math.floor(st / 1.15) % 2 ? -1 : 1; hipAt(c, -0.02 * q * foot, 0.012 * foot, 0); hips(c, 0, 0, 3 * q * foot); knock(c, b - 0.5, 1); c[CH.feet] = 0; for (const e of BOTH) sole(c, e, 0.085, e === q ? 0.06 * foot : 0, e === q ? 0.05 * foot : 0, 6, e === q ? 12 * foot : 0); if (b > 0.5 && b < 0.56) chips(props, s, 500 + Math.floor(st / 1.15), 0.08 * q, 0.02, 0.14, 0, 0.4, 0, 4, CLOD, SOIL, 0.6); }
    lookAt(c, x * 0.7, l < 2 ? 1.6 : 0.7, z + 0.15, 1); return;
  }
  if (kind === 'lattice') {
    const T = 7, v = Math.max(0, s.t - 0.6) / T, f = v % 1, x = slot.p.x - 0.12 + 0.26 * ((Math.floor(v) * 0.38) % 1), bend = sm(0.3, 0.55, f), tie = span(f, 0.6, 0.68, 0.88, 0.96), low = span(f, 0.02, 0.15, 0.22, 0.34), z = 0.36; squat(c, 0.45 * low, 0.5); setPose(P3, x, 0.42, z, 0.3 * (1 - sm(0.05, 0.3, f)) + 0.08 * bend, 0, 0.25 * wave(f, 1.2) * (1 - bend)); show(props, 'pole', 'cane', P3); const push = 0.05 * Math.sin(clamp((f - 0.1) / 0.18) * Math.PI);
    if (tie < 0.5) onPost(c, h, P3, 0.02, lerp(0.52, 0.6, bend) - push, lerp(0.36, 0.42, bend) - push, sm(0, 0.12, f)); else { const a = wave(f, 0.09) * 0.03; for (const q of BOTH) grip(c, h, q, x + q * (0.05 + a * 0.5), 0.55 + q * a, z - 0.02, 0, 1, 0, -q * 0.6, 0, 0.8); rope(props, 0, [[x + 0.06, 0.55 + a, z - 0.02], [x, 0.56, z + 0.015], [x - 0.06, 0.55 - a, z - 0.02, 0.02]], 0.005); }
    lookAt(c, x, lerp(0.1, 0.6, sm(0.2, 0.5, f)), z, 1); return;
  }
  if (kind === 'daub') {
    const T = 5.2, v = Math.max(0, s.t - 0.5) / T, i = Math.floor(v), f = v - i, scoop = span(f, 0.02, 0.12, 0.16, 0.28), thr = sm(0.26, 0.36, f), spr = sm(0.38, 0.5, f) * (1 - sm(0.94, 1, f)), wy = 0.40 + 0.18 * hk(s.spell, i), wx = slot.p.x + (hk(s.spell, 50 + i) - 0.5) * 0.22, z = 0.37, a = f * T * 2.6, r = 0.07; hipAt(c, 0, -0.12 * scoop, -0.06 * scoop); hips(c, 38 * scoop + 4 + 4 * spr); chest(c, 14 * scoop + 3 * spr, -16 * scoop); hipAt(c, 0, -0.03 * spr, 0.02 * spr);
    for (const q of BOTH) { const hx = lerp(-0.22 + q * 0.06, 0.02 + q * 0.06, sm(0.14, 0.3, f)), hy = lerp(0.1, 0.5, sm(0.14, 0.3, f)), hz = lerp(0.3, 0.24, sm(0.14, 0.3, f)), px = wx + q * 0.075 + r * Math.sin(a) * (q > 0 ? 1 : 0.8), py = wy + r * Math.cos(a), k = Math.max(thr, spr); palm(h, q, lerp(hx, px, k), lerp(hy, py, k), lerp(hz, z, k), -q * 0.3 * (1 - k), k * 0.9 - 0.2, 1 - k * 0.8, 0, 1 - k, k, sm(0, 0.12, v < 1 ? f : 1), spr > 0.99); fingers(c, q, k > 0.5 ? 'flat' : 'hook'); elbow(c, q, 0.9, -0.5, -0.3); }
    if (f > 0.13 && f < 0.36) show(props, 'clay', 'clay', setPose(P3, lerp(lerp(-0.22, 0.02, sm(0.14, 0.3, f)), wx, thr), lerp(lerp(0.13, 0.53, sm(0.14, 0.3, f)), wy, thr), lerp(lerp(0.3, 0.27, sm(0.14, 0.3, f)), z, thr))); if (f > 0.36) chips(props, s, i + 1, wx, wy, z, 0, 0, -0.5, 4, CLOD, SOIL, 0.6); show(props, 'heap2', 'clay', setPose(P3, -0.22, 0.04, 0.32), 2); chest(c, 0, 5 * Math.sin(a) * spr); lookAt(c, lerp(-0.22, wx, sm(0.2, 0.36, f)), lerp(0.08, wy, sm(0.2, 0.36, f)), z, 1); return;
  }
  if (kind === 'floor' || kind === 'desk') {
    const k = sm(0.1, 1.1, s.t) * sm(0, 0.9, l), T = 4.4, v = Math.max(0, s.t - 1.4) / T, i = Math.floor(v), f = v - i, x = -0.02, z = 0.36; kneelTo(c, k, kind === 'floor' ? 1 : 0.6);
    if (kind === 'floor') { const lay = sm5(0.02, 0.35, f), p = span(f, 0.42, 0.5, 0.56, 0.62) + span(f, 0.66, 0.74, 0.8, 0.88), zz = lerp(0.3, z - 0.03 + 0.05 * (i % 3), lay); setPose(P3, x, lerp(0.2, 0.035, lay), zz, 0, 0, Math.PI / 2); show(props, 'pole', 'cane', P3); for (const q of BOTH) { palm(h, q, x + q * 0.12, P3.p.y + 0.018, zz - 0.005, -q * 0.2, -0.1, 1, 0, -1, 0, k, k >= 1 && (lay < 1 || p > 0.9)); if (p < 0.9 && lay >= 1) h.goals[hand(q)].p.y += 0.04 * (1 - p); fingers(c, q, lay < 1 ? 'hook' : 'flat'); } chest(c, 6 * p); lookAt(c, x, 0.03, zz, k); }
    else { const st = strokes(s.t, 3.3, s.dur - 2.6 * s.rate, 0.8, s.spell, [4, 4], 2.4), kit = kitOf(s, 1.6); hammer(c, h, props, 'hammer', st, x + 0.12, 0.26, z, kit, 0.22); palm(h, -1, x - 0.16, 0.27, z - 0.05, 0.3, -0.1, 0.9, 0, -1, 0, k, k >= 1); fingers(c, -1, 'hook'); lookAt(c, x + 0.1, 0.26, z, k); const p = span(l, 0.4, 0.7, 1.1, 1.4); if (p > 0) for (const q of BOTH) palm(h, q, x + q * 0.12, 0.27, z - 0.05, -q * 0.2, -0.1, 1, 0, -1, 0, p, p >= 1); } return;
  }
  // plates, rafters, thatch: tied at the foot, up by the rope in uneven pulls, held at its place, two pulls to tighten
  const thatch = kind === 'grass', high = Math.max(1.5, slot.p.y), z = Math.max(0.42, slot.p.z), rounds = thatch ? 4 : 1, t0 = 1.2, T = (s.dur - t0 - 3) / rounds, v = clamp((s.t - t0) / T, 0, rounds - 1e-4), i = Math.floor(v), f = v - i, tied = sm(0.2, 0.26, f), shape = thatch ? 'grass' : 'long';
  const ground = setPose(P4, m.x * 0.4 + 0.02, thatch ? 0.12 : 0.05, 0.4, 0, 0, Math.PI / 2), from = { p: ground.p.clone(), q: ground.q.clone() }, goal: Pose = thatch ? { p: V(slot.p.x - 0.35 + 0.23 * i, high, z), q: slot.q.clone() } : slot; let rise = 0; if (from.q.dot(goal.q) < 0) from.q.set(-from.q.x, -from.q.y, -from.q.z, -from.q.w);
  if (tied < 1) { const k = sm(0, 0.05, f) * (1 - sm(0.2, 0.26, f)), a = wave(s.t, 0.9); kneelTo(c, k, 0.9); for (const q of BOTH) { grip(c, h, q, from.p.x + q * (0.06 + 0.02 * a), from.p.y + 0.06 + 0.035 * q * a, from.p.z - 0.05, 0, 0.3, 1, -q * 0.6, -0.6, 0, k, false); } rope(props, 0, [[from.p.x + 0.08, from.p.y + 0.06 + 0.035 * a, from.p.z - 0.05], [from.p.x, from.p.y + 0.02, from.p.z + 0.04], [from.p.x - 0.08, from.p.y + 0.06 - 0.035 * a, from.p.z - 0.05, 0.02]]); lookAt(c, from.p.x, from.p.y, from.p.z, k); if (f === 0) bySide(P2); }
  const e = clamp((f - 0.26) / 0.62), last = i === rounds - 1 && l < 3; if (tied > 0) { const hold2 = last ? 1 + 0.0 : e, tight = last ? span(l, 0.3, 0.6, 0.9, 1.2) + span(l, 1.5, 1.8, 2.1, 2.4) : 0; rise = PULLS[0]; const load = V(0, 0, 0), k = Math.min(1, hold2); const est = pullsAt(k); mixPose(P3, from, goal, 1, 0); P3.p.lerpVectors(from.p, goal.p, est); P3.p.z = lerp(from.p.z, goal.p.z, sm(0.6, 1, est)); P3.q.copy(from.q).slerp(goal.q, sm(0.5, 1, est)); load.copy(P3.p); load.y += 0.05; rise = haulDown(s, c, h, props, goal.p.x * 0.8, high + 0.12, z, k, load, tied); if (tight > 0) { lean(c, -5 * tight); for (const q of BOTH) h.goals[hand(q)].p.y -= 0.04 * tight; } lookAt(c, P3.p.x, Math.max(0.9, P3.p.y), z, 0.9); } else { P3.p.copy(from.p); P3.q.copy(from.q); if (s.t < 1.2 && !thatch) { bySide(P2); const q = sm5(0.1, 1.1, s.t); mixPose(P3, { p: P2.p.clone(), q: P2.q.clone() }, from, q, 0.05); squat(c, q * 0.9); for (const b of BOTH) grasp(h, b, P3.p.x + b * 0.12, P3.p.y - 0.04, P3.p.z, b, 0, 0, 0, 1, 0, 1 - sm(0.9, 1.15, s.t)); } }
  show(props, 'held', shape, P3, thatch ? 0.7 : 1); for (let q = 0; q < i; q++) show(props, 'done' + q, 'grass', { p: V(slot.p.x - 0.35 + 0.23 * q, high, z), q: slot.q.clone() }, 0.7); void rise;
};
const pullsAt = (u: number) => { const n = PULLS.length - 1, v = clamp(u) * n, i = Math.min(n - 1, Math.floor(v)), f = v - i; return lerp(PULLS[i], PULLS[i + 1], sm(0.3, 0.85, f)) - (i === 3 ? 0.035 * span(f, 0.55, 0.65, 0.7, 0.95) : 0); };
/** A stone onto the wall: set down, turned three times, shoved with both palms, a small one under it. */
const wall: Act = (s, c, h, props, w, m) => {
  const at = V(m.x, m.y, m.z), l = left(s), low = at.y < 0.35 ? 1 : 0, d = 3, y = at.y; if (s.t < d) { const o = { p: at, q: _q2.identity().clone() }; put(s, c, h, props, 'stone', o, s.t, d + 0.6, false); return; }
  const high = sm(0.55, 0.68, y);   // (a stone at the height of his chin is held and shoved from below it, not through his face)
  const t = s.t - d, C = chapter(s, [1, 0.6, 0.5, 0.8], d, 1.6), turns = C.i === 0 ? sm(0, 1, (C.u * 3) % 1) + Math.floor(C.u * 3) : 3, rock = C.i === 1 ? wave(C.t, 0.9) * 0.05 : C.i === 3 ? wave(C.t, 0.9) * 0.015 : 0, sh = C.i === 3 || l < 1.6 ? 1 : 0, shove = sh * Math.max(0, wave(s.t, 1.3)); if (low) squat(c, 0.8 * sm(0, 0.5, t) * sm(0.1, 0.8, l), 0.7); else { hips(c, 10); chest(c, 10); }
  setPose(P3, at.x, y, at.z + 0.012 * shove, rock, turns * 0.5, rock * 0.6); show(props, 'held', 'stone', P3); const a = C.i === 0 ? (sm(0, 1, (C.u * 3) % 1) - 0.5) * 0.09 : 0;
  if (C.i === 2 && l > 1.6) { const q = sm(0, 0.4, C.u), z = at.z - 0.12; palm(h, 1, at.x + 0.12, y + 0.02, at.z, 0, 0, 1, -1, 0.1, 0, 1, true); palm(h, -1, lerp(-0.25, at.x - 0.03, q), Math.max(0.05, y - 0.08), z, 0.2, -0.5, 0.8, 0.2, -0.3, 0.9, 1, false); fingers(c, -1, 'pinch'); show(props, 'chock', 'stone', setPose(P4, lerp(-0.25, at.x - 0.03, q), Math.max(0.03, y - 0.09), z + 0.03), 0.28); } else for (const q of BOTH) { palm(h, q, at.x + q * lerp(0.115, lerp(0.07, 0.1, high), sh), y + lerp(0.03, -0.11, high) + q * a * 0.2, at.z + q * a - lerp(0.11, 0.05, high) * sh + 0.012 * shove, -q * 0.1, 0.2 + 0.6 * sh, 1 - 0.6 * sh, -q * (1 - sh), 0, sh + 0.05, 1, true); fingers(c, q, 'flat'); }
  lean(c, 6 * shove); lookAt(c, at.x, y, at.z, 1); void w;
};
/** A plank of the pier: on his knees, slid forward over the post, four blows, pressed. */
const deck: Act = (s, c, h, props, w, m) => {
  const t = s.t / s.dur * 8, k = sm(0.1, 0.8, t) * (1 - sm(7.2, 8, t)), sl = sm(0.9, 2.9, t), y = Math.max(0.03, m.y + 0.03), z = lerp(0.34, Math.max(0.42, m.z), sl); kneelTo(c, k, 1); onChest(P2, RIDE.plank.at); setPose(P4, m.x, y, z, 0, 0, 0); mixPose(P3, P2, { p: P4.p.clone(), q: P4.q.clone() }, sm5(0.1, 0.85, t), 0.06); show(props, 'held', 'plank', P3);
  const st = sixBlows(t, 3.0, 0.9, 4), kit = { has: t > 2.55 && t < 7.4, k: sm5(2.6, 3.1, t) * (1 - sm5(6.8, 7.3, t)), reach: Math.max(span(t, 2.1, 2.5, 2.6, 3.1), span(t, 6.9, 7.3, 7.4, 7.8)) }, on = sm(0.3, 0.9, t);
  for (const q of BOTH) if (q < 0 || t < 2.1) { palm(h, q, m.x + q * 0.14, y + 0.028, z - 0.13, -q * 0.15, -0.1, 1, 0, -1, 0, on * (q > 0 ? 1 - sm(2, 2.3, t) : 1), on >= 1 && (q < 0 || t < 2)); fingers(c, q, 'hook'); } hammer(c, h, props, 'hammer', st, m.x + 0.12, y + 0.026, z + 0.02, kit, 0.24); chest(c, 0, 0, 0); const p = span(t, 7.0, 7.25, 7.5, 7.8); if (p > 0) { palm(h, -1, m.x, y + 0.028, z - 0.08, 0.1, -0.1, 1, 0, -1, 0, p); chest(c, 7 * p); } lookAt(c, m.x + 0.05, y, z, k); void w;
};
/** Raft: log against the last one, the rope under and over it, drawn tight with the whole back. */
const lash: Act = (s, c, h, props, w, m) => {
  const k = sm(0.2, 1.2, s.t) * sm(0, 1, left(s)), T = 3.6, v = Math.max(0, s.t - 1.8) / T, i = Math.floor(v), f = v - i, x = m.x + [0.1, 0.0, -0.08][i % 3], z = m.z, y = 0.09, un = span(f, 0.02, 0.18, 0.26, 0.38), ov = span(f, 0.34, 0.48, 0.52, 0.62), pull = span(f, 0.6, 0.76, 0.9, 0.99); kneelTo(c, k, 0.7 - 0.5 * pull); bySide(P2); setPose(P4, m.x, y, z, 0, 0, Math.PI / 2); if (P4.q.dot(P2.q) < 0) P4.q.set(-P4.q.x, -P4.q.y, -P4.q.z, -P4.q.w); mixPose(P3, P2, P4, s.kind === 'cord-lash' ? 1 : sm5(0.2, 1.4, s.t), 0.05); if (s.kind !== 'cord-lash') show(props, 'held', 'piece', P3);
  const ww = sm(1.1, 1.8, s.t), a = v3(x + 0.05 + 0.02 * un, lerp(lerp(0.17, 0.05, un), 0.36, pull), lerp(lerp(z - 0.1, z - 0.06, un), 0.16, pull)), b = v3(x - 0.05, lerp(lerp(0.17, 0.2, ov), 0.36, pull), lerp(lerp(z - 0.1, z + 0.02, ov), 0.16, pull)); if (s.t < 1.4) for (const q of BOTH) grasp(h, q, P3.p.x + q * 0.13, P3.p.y + 0.045, P3.p.z - 0.02, q, 0, 0, 0, -1, 0.2, sm(0.1, 0.5, s.t), false);
  grip(c, h, 1, a.x, a.y, a.z, 0.2, 0.6, 0.7, -0.7, -0.2, 0.4, ww, false); grip(c, h, -1, b.x, b.y, b.z, -0.2, 0.6, 0.7, 0.7, -0.2, 0.4, ww, false); hips(c, -16 * pull); chest(c, -8 * pull); if (ww > 0.6) rope(props, 0, [[a.x, a.y, a.z], [x + 0.02, 0.05, z - 0.05], [x + 0.01, 0.03, z + 0.05], [x - 0.01, 0.15, z + 0.03], [x - 0.02, 0.14, z - 0.04], [b.x, b.y, b.z]], s.kind === 'cord-lash' ? 0.006 : 0.01); lookAt(c, x, 0.12, z, k); void w;
};
/** The raft up the beach: rope over the left shoulder, body low, five heavy steps on the spot, a rest. */
const haul: Act = (s, c, h, props, w, m) => {
  const quick = s.quick || !!s.data.quick, D1 = 5, R = quick ? 1.2 : 2.2, v = Math.max(0, s.t - 1.4), f = v % (D1 + R), go = span(f, 0, 0.5, D1 - 0.3, D1 + 0.3) * sm(0.8, 1.6, s.t) * sm(0, 0.8, left(s)), step = f / 1, q: S1 = Math.floor(step) % 2 ? -1 : 1, g = step % 1, dig = Math.sin(clamp(g / 0.6) * Math.PI);
  hips(c, 27 * go + 6 * (1 - go)); chest(c, 8 * go + 6 * (1 - go), 7 * q * go * (g - 0.5)); hipAt(c, 0.012 * q * go, -0.055 * go, 0.05 * go); head(c, -12 * go); c[CH.feet] = Math.min(c[CH.feet], 1 - sm(0.8, 1.2, s.t) * sm(0, 0.5, left(s))); for (const z of BOTH) { const mine = z === q, zz = mine ? lerp(-0.17, 0.12, sm(0.05, 0.55, g)) - 0.0 : lerp(0.12, -0.17, sm(0.55, 1, g)); sole(c, z, 0.085, mine ? 0.03 * dig * go : 0, lerp(0.0 + 0.05 * z, zz, go), 6, mine ? 24 * (1 - sm(0, 0.6, g)) * go : 26 * sm(0.5, 1, g) * go); }
  // (over the shoulder, both fists before the chest; behind him it goes to the raft)
  const strain = go * (0.5 + 0.5 * dig); toRoot(mem.far, mem.raft ?? w.at); if (mem.far.z > -0.4) mem.far.z = -0.4 - 0.9; mem.far.y = 0.16; onChest(P2, setPose(P2, 0.1, 0.52, 0.18)); onChest(P3, setPose(P3, 0.03, 0.44, 0.19)); onChest(P4, setPose(P4, 0.15, 0.655, 0.02)); const ww = sm(0.3, 1.1, s.t); grip(c, h, 1, P2.p.x, P2.p.y, P2.p.z, 0.4, 0.75, -0.4, -0.6, 0, -0.7, ww); grip(c, h, -1, P3.p.x, P3.p.y, P3.p.z, 0.4, 0.75, -0.4, 0.5, 0, -0.8, ww); for (const z of BOTH) elbow(c, z, 1, -0.5, 0.1);
  if (ww > 0.3) rope(props, 0, [[P3.p.x - 0.03, P3.p.y - 0.12, P3.p.z], [P2.p.x, P2.p.y, P2.p.z], [P4.p.x, P4.p.y, P4.p.z], [0.13, 0.5, -0.24], [mem.far.x, mem.far.y, mem.far.z, 0.1 * (1 - strain)]]); if (g < 0.1 && go > 0.8) chips(props, s, Math.floor(s.t), 0.08 * q, 0.02, -0.15, 0, 0.6, -0.9, 5, v3(0.012, 0.008, 0.012), SAND, 0.7); if (quick && go < 0.3) head(c, 0, 50 * (1 - go)); void w;
};
/** Ropes over the roof: thrown, tied to a stake, pulled. */
const weigh: Act = (s, c, h, props, w, m) => {
  const T = 9, v = Math.max(0, s.t - 0.8) / T, f = v % 1, wind = sm(0.04, 0.14, f) * (1 - sm(0.17, 0.2, f)), fly_ = sm(0.17, 0.3, f), pull = sm(0.34, 0.4, f) * (1 - sm(0.66, 0.7, f)), tie = span(f, 0.7, 0.75, 0.93, 0.98), e = v3(m.x, Math.max(1.7, m.y), Math.max(0.55, m.z));
  if (f < 0.34) { hips(c, 2, 0); chest(c, -9 * wind + 6 * fly_, 22 * wind - 14 * fly_); lean(c, -4 * wind + 5 * span(f, 0.17, 0.2, 0.26, 0.32)); const x = lerp(lerp(0.3, 0.37, wind), 0.2, fly_), y = lerp(lerp(0.4, 0.6, wind), 0.76, fly_), z = lerp(lerp(0.12, -0.12, wind), 0.31, fly_); palm(h, 1, x, y, z, 0, 0.6, 0.6, 0, -0.5, 0.8, sm(0, 0.05, f), false); fingers(c, 1, fly_ > 0.1 ? 'open' : 'round'); grip(c, h, -1, -0.12, 0.42, 0.24, 0, 0.4, 1, 0.6, -0.4, 0, sm(0, 0.05, f)); const p = v3(lerp(x, e.x, fly_), fly_ ? lerp(y, e.y, fly_) + 0.5 * Math.sin(fly_ * Math.PI) : y, lerp(z, e.z + 0.3, fly_)); rope(props, 0, [[-0.12, 0.42, 0.24], [p.x, p.y, p.z, 0.12 * (1 - fly_)]]); if (fly_ < 0.05) show(props, 'coil', 'coil', setPose(P3, x, y - 0.06, z), 0.8); lookAt(c, e.x, e.y, e.z, 1); }
  else if (pull > 0.01 && f < 0.7) { haulDown(s, c, h, props, e.x, e.y, e.z, (f - 0.38) / 0.3, V(e.x, e.y + 0.2, e.z + 0.4), Math.max(pull, 0.05)); lookAt(c, e.x, e.y, e.z, 0.8); }
  else { kneelTo(c, tie, 0.9); const a = wave(s.t, 0.8) * 0.04; for (const q of BOTH) grip(c, h, q, 0.05 + q * (0.05 + Math.abs(a) * 0.5), 0.14 + q * a, 0.36, 0, 0.6, 0.7, -q * 0.7, -0.4, 0.2, tie, false); rope(props, 0, [[e.x, e.y, e.z], [0.07, 0.16 + a, 0.35, 0.02], [0.05, 0.06, 0.38], [0.0, 0.14 - a, 0.36, 0.02]]); lookAt(c, 0.05, 0.1, 0.38, tie); } void w;
};
/** Husks: the mallet in the left hand, the right one turns the husk; pulled apart between the bouts. */
const beat: Act = (s, c, h, props, w, m) => {
  const C = chapter(s, [1, 0.8, 1, 0.7], 1.4, 1), seat = C.i % 2 === 0, k = sm(0.1, 1.1, s.t), kit = { has: s.t > 1.2, k: sm5(1.25, 1.8, s.t), reach: span(s.t, 0.7, 1.15, 1.3, 1.8) }, st = strokes(s.t, 2, 1e9, 0.7, s.spell, [6, 9], 2.6), S2 = strokes(s.t + 0.1, 2, 1e9, 0.7, s.spell, [6, 9], 2.6), x = m.x, y = m.y + 0.06, z = m.z, r = st.rest; if (seat || C.t > 1) kneelTo(c, k, seat ? 0.85 : 1); else kneelTo(c, k, 0.85 + 0.15 * C.t); hipAt(c, 0, 0.02 * (seat ? 0 : 1), 0);
  const tn = Math.floor(st.hit / 3); if (r < 0.05) hammer(c, h, props, 'mallet', { ...st, up: st.up }, x + 0.03, y + 0.05, z, kit, 0.24); else { byHand(P4, 'mallet', V(0.24, 0.1, 0.26), V(0.2, -0.1, 1), V(0, -1, 0)); hammer(c, h, props, 'mallet', st, x + 0.03, y + 0.05, z, kit, 0.24); } void S2;
  const away = st.up < 0.3 ? 0.4 : 0, hx = x - 0.09 - 0.05 * away; if (r > 0) { const p = span(r, 0.3, 0.9, 1.1, 1.2); palm(h, -1, lerp(hx, x - 0.1 - 0.08 * wave(s.t, 1.4), r), y + 0.03 + 0.05 * r, z, 0.6, -0.3, 0.7, 0.4, -0.9, 0, 1, true); fingers(c, -1, 'pinch'); chest(c, 0, -8 * r); void p; } else { palm(h, -1, hx, y + 0.01, z - 0.02, 0.7, -0.1, 0.7, 0.5, -0.8, 0.1, k, k >= 1); fingers(c, -1, 'hook'); }
  if (!mem.shown) show(props, 'husk', 'husk', setPose(P3, x, y - 0.02, z, 0, tn * 0.8, 0)); chips(props, s, st.hit, x, y + 0.03, z, 0, 0.6, -0.4, 2, v3(0.035, 0.003, 0.004), 0x9a7440, 0.7); lookAt(c, x, y, z, k);
};
/** Over the water's edge: put under and held, or taken from under it and shaken. */
const underWater: Act = (s, c, h, props, w, m) => {
  const put_ = s.kind === 'husk-soak' || s.kind === 'reef', u = s.p, k = sm(0, 0.25, u) * (1 - sm(0.8, 1, u)), go = put_ ? sm5(0.12, 0.42, u) : 1 - sm5(0.45, 0.75, u), hold2 = put_ ? span(u, 0.45, 0.5, 0.68, 0.75) : 0, kind = s.kind === 'reef' ? 'stone' : 'husk'; squat(c, k); chest(c, 4 * hold2 * (0.5 + 0.5 * wave(s.t, 0.8))); const y = lerp(0.42, Math.max(0.05, m.y + 0.05), go), z = lerp(0.24, m.z, go), sh = !put_ ? 0.02 * wave(s.t, 0.25) * span(u, 0.72, 0.76, 0.86, 0.92) : 0, off = put_ ? sm(0.74, 0.82, u) : 0, on = put_ ? 1 : sm(0.1, 0.32, u); setPose(P3, m.x + sh, y, z, 0, !put_ ? 2 * sm(0.78, 0.95, u) : 0, 0); if (put_ || u > 0.36) show(props, 'held', kind, P3, 1);
  for (const q of BOTH) { palm(h, q, P3.p.x + q * 0.085, y + 0.03 * hold2, z, -q * 0.15, -0.55 * go, 0.9, -q * 0.9, -0.3 * hold2, 0.1, put_ ? 1 - off : on, off === 0 && on >= 1); fingers(c, q, 'hook'); elbow(c, q, 0.9, -0.5, -0.5); if (off > 0 && u < 0.98) { free(c, q, 12, 0, 45, 24, span(u, 0.8, 0.88, 0.94, 1)); fingers(c, q, 'open'); } } if (!put_ && u > 0.72 || off > 0.5) chips(props, s, Math.floor(s.t * 6), m.x, put_ ? 0.4 : 0.36, 0.26, 0, 0, 0, 2, v3(0.008, 0.012, 0.008), 0xbfe3ea, 0.35); lookAt(c, m.x, y, z, k); void w;
};
/** Spread out to dry: both arms wide, the edge drawn straight. */
const spread: Act = (s, c, h, props, w, m) => {
  const u = s.p, k = sm(0, 0.2, u) * (1 - sm(0.85, 1, u)), op = sm5(0.2, 0.55, u), tug = Math.max(0, wave(u, 0.2)) * span(u, 0.55, 0.6, 0.8, 0.85), x = lerp(0.07, 0.27, op) + 0.02 * tug; kneelTo(c, k, 1.05); for (const q of BOTH) { palm(h, q, m.x + q * x, m.y + 0.03, m.z - 0.03, q * 0.3, -0.35, 0.85, 0, -0.9, -0.3, sm(0.05, 0.2, u) * (1 - sm(0.82, 0.95, u)), u > 0.22 && u < 0.8); fingers(c, q, 'pinch'); } chest(c, 0, 4 * wave(u, 0.4) * op); if (!mem.shown) rope(props, 0, [[m.x - x, m.y + 0.02, m.z], [m.x, m.y + 0.015, m.z + 0.03, 0.01], [m.x + x, m.y + 0.02, m.z]], 0.012); lookAt(c, m.x + 0.12 * wave(u, 0.6), m.y, m.z, k); void w;
};
/** Fibre into cord, leaves into cloth: by what the island says is being done. */
const handwork: Act = (s, c, h, props, w, m) => {
  const op = String(s.data.op ?? ''); if (/mast|fell|pole/.test(op)) return chop(s, c, h, props, w, V(m.x, 0, Math.max(0.5, m.z))); if (/^(twist|yarn|spin|strand)/.test(op)) return twist(s, c, h, props, w, m); if (/cut|gather|leaf|leaves|harvest/.test(op)) return cut(s, c, h, props, w, m);
  const k = sm(0.1, 1.1, s.t); kneelTo(c, k, 0.8); const ww = sm(0.8, 1.5, s.t);
  if (/sieve|clean|comb|shake/.test(op)) { const a = wave(s.t, 0.5) * 0.045 * span((s.t % 4) / 4, 0, 0.1, 0.75, 0.9); for (const q of BOTH) { palm(h, q, m.x + q * 0.17 + a, 0.24, 0.32, -q * 0.3, 0, 0.9, -q * 0.6, 0.7, 0, ww, ww >= 1); fingers(c, q, 'hook'); } show(props, 'mat', 'plank', setPose(P3, m.x + a, lerp(0.03, 0.255, ww), 0.33), 0.62); if (Math.abs(a) > 0.03) chips(props, s, Math.floor(s.t * 5), m.x + a, 0.24, 0.33, 0, -0.1, 0, 2, v3(0.02, 0.002, 0.003), 0x9a7440, 0.4); chest(c, 0, a * 90); lookAt(c, m.x, 0.24, 0.33, k); }
  else if (/ply|cord|lay|braid/.test(op)) { const v = s.t / 1.1, f = v % 1, z: S1 = Math.floor(v) % 2 ? -1 : 1, x = Math.cos(Math.PI * sm(0, 1, f)) * z * 0.11; grip(c, h, 1, x, 0.27 + 0.045 * Math.sin(f * Math.PI) * z, 0.28, 0, 0.7, 0.7, -0.7, -0.5, 0, ww); grip(c, h, -1, -x, 0.27 - 0.045 * Math.sin(f * Math.PI) * z, 0.28, 0, 0.7, 0.7, 0.7, -0.5, 0, ww); rope(props, 0, [[x, 0.27, 0.28], [0, 0.2, 0.42], [-x, 0.27, 0.28]], 0.004); rope(props, 1, [[0, 0.2, 0.42], [0, 0.05, 0.5]], 0.007); lookAt(c, 0, 0.22, 0.38, k); }
  else if (/split|strip/.test(op)) { const f = (s.t / 2.2) % 1, d = sm(0.15, 0.65, f) * (1 - sm(0.8, 1, f)), x = lerp(0.02, 0.32, d); palm(h, -1, -0.06, 0.26, 0.29, 0.7, 0, 0.6, 0.3, -0.5, 0.6, ww, ww >= 1); fingers(c, -1, 'round'); grip(c, h, 1, x, 0.27 + 0.08 * d, 0.29 - 0.05 * d, -0.6, 0.3, 0.7, 0.7, 0, 0.7, ww); rope(props, 0, [[-0.34, 0.1, 0.36], [-0.06, 0.26, 0.31, 0.03], [x, 0.27 + 0.08 * d, 0.29 - 0.05 * d]], 0.007); chest(c, 0, 14 * d); lookAt(c, lerp(-0.05, 0.1, d), 0.26, 0.3, k); }
  else { // weaving: over and under with both hands, then the edge pulled tight
    const f = (s.t / 1.6) % 1, i = Math.floor(s.t / 1.6), x = m.x + 0.12 * Math.sin(i * 0.9), a = Math.sin(f * Math.PI * 2), t = i % 5 === 4 ? span(f, 0.2, 0.5, 0.7, 0.95) : 0, y = 0.035; for (const q of BOTH) { palm(h, q, x + q * (0.05 + 0.03 * a * q + 0.06 * t), y + 0.02 + 0.03 * Math.max(0, a * q), 0.38 - 0.07 * t, -q * 0.35, -0.5, 0.8, -q * 0.2, -0.9, -0.2, ww, a * q < 0.1); fingers(c, q, 'pinch'); } kneelTo(c, 0, 1); chest(c, 6 - 8 * t); rope(props, 0, [[x - 0.2, y, 0.4], [x - 0.05, y + 0.012, 0.38], [x + 0.05, y + 0.012, 0.38], [x + 0.2, y, 0.4]], 0.006); lookAt(c, x, y, 0.38, k); } void w;
};
/** Up to the eaves on the fork, or down. */
const hang: Act = (s, c, h, props, w, m) => {
  const u = s.p, up = s.kind.endsWith('unhang') ? 1 - sm5(0.3, 0.75, u) : sm5(0.2, 0.65, u), away = s.kind.endsWith('unhang') ? 0 : sm5(0.75, 0.95, u), y = Math.max(1.5, m.y), z = Math.max(0.42, m.z), T = V(m.x * up, lerp(0.86, y, up) - 0.03, lerp(0.34, z, up)); { const l = left(s) - 0.35, k = Math.min(clamp((s.t - 0.55) / 0.95), s.kind.endsWith('unhang') ? 1 : clamp(l / 0.95)), has = s.t > 0.5 && (s.kind.endsWith('unhang') || l > -0.05), e = span(s.t, 0, 0.42, 0.6, 1) + (s.kind.endsWith('unhang') ? 0 : 1 - sm(0.05, 0.4, l)) * sm(-0.35, -0.05, l); if (has) forkTo(c, h, props, 0.02, 0.27, T, k); if (e > 0 && !has) { onChest(P4, setPose(P4, PACK[0], PACK[1], PACK[2])); palm(h, 1, P4.p.x, P4.p.y, P4.p.z, -0.4, 0.2, -0.9, 0, -1, -0.2, e); } if (e > 0 || k < 1) fetches(c, e, k, has); } if (away < 1) show(props, 'coil', 'coil', setPose(P3, T.x, away > 0 ? y - 0.02 : T.y - 0.05, T.z, Math.PI / 2 * 0, 0, 0), 0.9); lookAt(c, T.x, T.y, T.z, 1); void w;
};
/** One hand on the raft's log; or a slow look along the horizon under a flat hand, in four holds. */
const horizon: Act = (s, c, h, props, w, m) => {
  const k = sm(0, 0.8, s.t) * sm(0, 0.8, left(s)), v = clamp(s.p * 4, 0, 3.999), i = Math.floor(v), a = (i + sm(0.75, 1, v - i) - 1.5) * 26; chest(c, -2 * k, a * 0.45 * k); head(c, 0, a * 0.5 * k); onHead(P3, 0.115, 0.245, 0.235); palm(h, 1, P3.p.x, P3.p.y, P3.p.z, -0.9, 0.12, 0.25, 0.1, -0.9, -0.25, k, false); fingers(c, 1, 'flat', k); elbow(c, 1, 1, 0.1, 0.1, k); eyes(c, 1 - 0.15 * k); void m; void w; void props; void h;
};
/** a place on his head as it was drawn last, written from the neck's top (x left, y up, z ahead) */
const onHead = (o: Pose, x: number, y: number, z: number) => { mem.near = true; o.p.set(x, y, z).applyMatrix4(mem.headM); return o; };
const voyage: Act = (s, c, h, props, w, m) => { const k = sm(0, 0.5, s.p); hipAt(c, 0, -0.06 * k, 0); hips(c, 16 * k); chest(c, 8 * k); palm(h, 1, 0.1, Math.max(0.14, m.y + 0.14), Math.min(0.42, m.z), 0, -0.4, 0.9, 0, -1, 0, k, false); fingers(c, 1, 'flat', k); lookAt(c, 0, 0.2, 0.5, k); void props; void w; };
/** Seated, back to the sun, hands on the ground behind him. */
const charge: Act = (s, c, h, props, w, m) => {
  const d = sm(0.2, 2.2, s.t), out = s.ends === 'world' ? 1 : sm(0, 1.6, left(s)), k = d * out; sit(c, k, 0); hips(c, -14 * k); chest(c, -4 * k); head(c, 12 * k); for (const q of BOTH) { const g = sm(0.45, 0.9, d) * sm(0.1, 0.6, out); palm(h, q, q * 0.21, 0.012, -0.17, q * 0.5, -0.2, -0.85, 0, -1, 0, g, g >= 0.999); fingers(c, q, 'flat', g); elbow(c, q, 0.5, 0, -1, g); } void m; void w; void props;
};
/** Sleep: seated, knees up, arms round them, head on the knees. */
const asleep: Act = (s, c, h, props, w, m) => {
  const d = s.kind === 'shelter' ? sm(0, 2.5, s.t) : sm(0, 2.6, s.t), lie = sm(0.55, 1, d); sit(c, d, 1); hips(c, 12 * lie); chest(c, 20 * lie); head(c, 34 * lie, 0, 5 * lie); for (const q of BOTH) { const g = sm(0.6, 0.95, d); palm(h, q, q * 0.015, 0.15 + 0.02 * q, 0.245, -q * 1, -0.1, 0.2, 0, 0, -1, g, false); fingers(c, q, 'hook', g); elbow(c, q, 1, -0.1, 0.3, g); } const shut = s.kind === 'shelter' && !s.asleepHours ? 0 : sm(1.6, 2.6, s.t); c[CH.lids] = Math.max(c[CH.lids], shut); if (shut > 0.5) c[CH.light] = 0.12 + 0.05 * Math.sin(s.now * 0.8); void m; void w; void props;
};
const shelter: Act = (s, c, h, props, w, m) => {
  if (s.data.worn) { const d = sm(0.2, 2.4, s.t); sit(c, d, 0.2); chest(c, 4 * d); for (const q of BOTH) { free(c, q, 18, 0, 6, 40, d); } const t = s.t % 24, z: S1 = Math.floor(s.t / 24) % 2 ? -1 : 1, b = span(t, 14, 15, 17, 18.5); free(c, z, 60 * 1, 0, 18, 8 + 40 * Math.max(0, wave(t, 1.6)) * b, b); head(c, 8 * b, 18 * z * b); return; }
  if (s.storm && !s.data.rain) return asleep(s, c, h, props, w, m);
  const a = noise(s.now / 7, 31); chest(c, 1, 8 * a); head(c, -6, 14 * a); for (const q of BOTH) free(c, q, 6, 0, 3, 18);
};
const fire: Act = (s, c, h, props, w, m) => { const d = sm(0.2, 2.2, s.t); sit(c, d, 0.35); hips(c, -3 * d); chest(c, 5 * d); for (const q of BOTH) { free(c, q, 30, -12, 4, 52, d); fingers(c, q, 'rest', d); } void h; void props; void w; void m; };
const photo: Act = (s, c, h, props, w, m) => { const k = span(s.p, 0.05, 0.3, 0.8, 0.98); onHead(P3, 0.2, 0.16, 0.14); palm(h, 1, P3.p.x, P3.p.y, P3.p.z, -0.25, 0.9, 0.3, -0.9, 0, 0.2, k, false); fingers(c, 1, 'pinch', k); elbow(c, 1, 1, -0.7, 0.2, k); chest(c, 3 * k); void props; void w; void m; };
/** Something found: picked up, turned over twice before the face, held still. */
const find: Act = (s, c, h, props, w, m) => {
  const kind = w.thing, from = poseOfWorld(pose(), w.at, w.q); if (s.t < 3.4) { pick(s, c, h, props, kind, from, s.t, 3.6); return; } const R = rideOf(kind), k = span(s.t, 3.4, 3.8, 5.6, 6), t = s.t - 3.5, turns = sm(0.1, 0.65, t) + sm(0.85, 1.4, t); burden(c, R, 1); onChest(P2, R.at); setPose(P4, 0, 0.60, 0.36, 0, 0, 0); mixPose(P3, { p: P2.p.clone(), q: P2.q.clone() }, P4, k); P3.q.multiply(_q.setFromAxisAngle(UP, turns * Math.PI)); const T = show(props, 'held', R.shape, P3); P2.p.copy(P3.p); P2.q.identity(); clasp(c, h, R, P2, 1, false); loose(h, T, P3, true, true); head(c, 0, 0, 9 * span(t, 0.2, 0.6, 1.1, 1.6)); eyes(c, 1, 0.5 * k); lookAt(c, P3.p.x, P3.p.y, P3.p.z, 1); void m;
};
/** Held out to somebody, both hands under it. */
const give: Act = (s, c, h, props, w, m) => {
  const R = rideOf(s.holding || w.thing), k = sm5(0.1, 0.55, s.p), at = setPose(P4, 0, 0.56, Math.min(0.46, Math.max(0.36, m.z * 0.5))); at.q.copy(R.at.q); if (R.way === 'shoulder') at.q.copy(euler(0, 0, Math.PI / 2)); onChest(P2, R.at); mixPose(P3, P2, at, k, 0.02); burden(c, R, 1 - 0.5 * k); lean(c, 6 * k); const T = show(props, 'held', R.shape, P3); clasp(c, h, { ...R, way: R.way === 'shoulder' ? 'arms' : R.way }, P3, 1, false, 0.2); loose(h, T, P3, true, true); const e = P3; if (typeof s.data.to === 'string') { toWorld(_sp, e.p.x, e.p.y, e.p.z); _sq.setFromAxisAngle(UP, mem.g.head).multiply(e.q); passOn(s.data.to as never, { from: 'dot', kind: s.holding, shape: R.shape, size: 1, p: { ..._sp }, q: { x: _sq.x, y: _sq.y, z: _sq.z, w: _sq.w }, left: left(s), ready: k }); } lookAt(c, 0, lerp(0.56, 0.9, sm(0.6, 0.8, s.p)), 0.6, 1);
};
/** a thing laid on a shelf of .55 m */
const shelve: Act = (s, c, h, props, w) => put(s, c, h, props, s.holding || w.thing, poseOfWorld(pose(), w.at, w.q), s.t, s.dur, true);
const clear_: Act = (s, c, h, props, w) => pick(s, c, h, props, w.thing, poseOfWorld(pose(), w.at, w.q), s.t, s.dur);

/* ---------- which act a job is, and what it works on ---------- */
const ACTS: Record<string, Act> = {
  gather: (s, c, h, props, w) => pick(s, c, h, props, w.thing, poseOfWorld(P1, w.at, w.q), s.t, s.dur),
  stow: (s, c, h, props, w) => put(s, c, h, props, w.thing, poseOfWorld(P1, w.at, w.q), s.t, s.dur),
  craft, chop, till, place, review, cut, plant, replant: plant, harvest, 'harvest-early': harvest, twist, house, wall, deck, lash, 'cord-lash': lash, haul, weigh, fell: chop, fuel: chop,
  'husk-beat': beat, 'husk-soak': underWater, 'husk-takeout': underWater, reef: underWater, 'cord-dry': spread, 'sail-dry': spread, 'cord-work': handwork, 'sail-work': handwork, 'husk-clear': clear_, 'cord-clear': clear_, 'sail-clear': clear_, 'cord-takein': clear_, 'sail-takein': clear_, 'cord-hang': hang, 'cord-unhang': hang, 'sail-rig': house,
  take: clear_, woodtake: clear_, wallfetch: clear_, voyage, chart: horizon, survey: horizon, charge, sleep: asleep, nap: asleep, doze: asleep, shelter, fire, photo, find, give, shelve,
};
ACTS.woodstow = ACTS.stow;

/* ---------- his sheet (DESIGN.md 2.1): what the slow state, a line, an event and an idle minute look like on him ---------- */
/** what the drawing remembers of the last while: how he sat, the rain, the last job, tenths of charge */
const self = { sat: 0, up: 1, lie: 0, was: 0, wetAt: -999, dryAt: -999, kind: '', jobT: 0, longAt: -999, arm: 1 as S1, tenth: -1, pulse: 9, fast: 1, blink: 3, blinkN: 0, blinkT: 9, deed: -1 };
/** down and up again once: from rest at 0, there from a to b, back at c */
const once = (t: number, a: number, b: number, d: number) => sm(0, a, t) * (1 - sm(b, d, t));
const nod = (c: Chan, k: number, big = 1) => { head(c, 24 * k * big); chest(c, 9 * k * big); hipAt(c, 0, -0.006 * k, 0); };
/** a hand in the air, fingers toward d, palm toward n; places as on a standing body, going with the chest */
function air(c: Chan, s: S1, x: number, y: number, z: number, dx: number, dy: number, dz: number, nx: number, ny: number, nz: number, w: number, shape: Shape | 'rest' = 'open') { const h = mem.hands; if (!h || w <= 0) return; palm(h, s, s * x, y, z, s * dx, dy, dz, s * nx, ny, nz, w, false, true); fingers(c, s, shape, w); }
/** both hands taken: by a thing, by the job, or by both */
const full = (s: Snap) => !!s.holding || busyHands;
/** how far round to a place, from where he faces; positive to his left */
const bear = (p: V3 | null | undefined) => { if (!p) return 0; toRoot(_z, p); return Math.atan2(_z.x, _z.z); };
const free1 = (p: number, z: S1 = -1): S1 => (Math.abs(p) > 0.25 ? (p > 0 ? 1 : -1) : z);

/** The slow state, and what lingers: under every other sign. */
function state(s: Snap, c: Chan) {
  // what he carries, how long he has had it, and the breath when it is off him: chest up and back, shoulders down again
  if (s.jump) { rid.t = 9; rid.done = true; mem.carried = mem.load = 0; if (!s.holding) mem.bulk = 1; }
  if (s.holding) { if (rid.done) { rid.done = false; mem.carried = 0; } mem.load = massOf(rideOf(s.holding)); if (!busyHands) mem.carried += s.dt; } else { if (!rid.done) breathe(mem.load); if (!busyHands) mem.load *= Math.exp(-s.dt / 0.3); }
  rid.t += s.dt; if (rid.t < 1.9 && !s.holding) { const i = span(rid.t, 0, 0.55, 0.65, 1.15) * rid.w, o = span(rid.t, 0.8, 1.2, 1.25, 1.85) * rid.w; chest(c, -11 * i + 3 * o); hipAt(c, 0, 0.014 * i - 0.016 * o, -0.012 * i); head(c, -3 * i); if (!busyHands) for (const q of BOTH) free(c, q, -6, 0, 20, 14, i); }
  // getting up from where he sat, whatever ended it: head, arms, then up
  const sits = /^(sleep|nap|doze|charge|fire|shelter|chart|horizon|survey)$/.test(s.kind) && s.arrived;
  if (sits && c[CH.feet] < 0.5) { self.sat = 1; self.up = 0; self.lie = clamp(c[CH.lids]); self.was = /^(sleep|nap|doze)$/.test(s.kind) ? 1 : 0; }
  else if (self.sat > 0) {
    const T = self.was ? 2.5 : 1.3; if (s.speed > 0.02) self.fast = 3; else if (self.up === 0) self.fast = 1; self.up += s.dt * self.fast / T; if (s.jump) self.up = 1; const u = self.up;
    if (u >= 1) self.sat = 0; else {
      const b = self.was ? 0.45 : 0.1; sit(c, 1 - sm(b, 1, u), self.was ? 1 : 0.2); if (self.was) { const q = 1 - sm(0, 0.28, u), r = 1 - sm(0.2, 0.5, u); hips(c, 12 * r); chest(c, 20 * r); head(c, 34 * q); c[CH.lids] = Math.max(c[CH.lids], 1 - sm(0.12, 0.2, u)); }
      for (const q of BOTH) { const k = sm(b - 0.1, b + 0.1, u) * (1 - sm(0.8, 0.95, u)); free(c, q, 34, 0, 10, 26, k); }
    }
  }
  const idle = !busyHands && !s.holding, stand = (1 - mem.g.walk) * (self.sat ? 0 : 1);
  // low charge: he reads his own gauge, a hand flat beside it, then looks up for the sun and turns the panel on his back to it; level all the while
  const low = s.charge >= 0 ? sm(0.31, 0.27, s.charge) : 0; if (low > 0 && idle && stand > 0 && !sits) {
    const k = low * stand, u = (s.now + 1.5) % 6.4, read = span(u, 0.2, 0.6, 1.7, 2.1) * k, sun = span(u, 2.1, 2.6, 5.4, 6) * k, l = Math.hypot(s.sunX, s.sunZ); c[CH.light] *= 1 - 0.55 * k;
    head(c, 17 * read); chest(c, 3 * read); if (mem.hands) { onChest(P3, setPose(P3, -0.035, 0.47, 0.155)); palm(mem.hands, -1, P3.p.x, P3.p.y, P3.p.z, 0.9, 0.25, 0.2, 0, 0, -1, span(u, 0, 0.5, 1.9, 2.4) * k); fingers(c, -1, 'flat', read); elbow(c, -1, 1, -0.2, 0.1, read); }
    if (l > 0.05) { turnBack(_z, s.sunX / l, s.sunZ / l); const a = Math.atan2(_z.x, _z.z), b = Math.atan2(-_z.x, -_z.z); head(c, -15 * sun, clamp(a, -1.1, 1.1) / D * 0.8 * sun); chest(c, 8 * k, clamp(b, -0.6, 0.6) / D * 0.55 * k * (1 - 0.6 * sun)); } else chest(c, 6 * k);
    hipAt(c, 0, -0.012 * k, 0);
  }
  // the wind: leaned into it, face to it; in a gust, for less than a second, an arm before the screen
  const blow = sm(9, 13, s.wind) * (s.roofed ? 0 : 1); if (s.wind > 3) {
    const l = Math.hypot(s.windX, s.windZ) || 1; turnBack(_z, s.windX / l, s.windZ / l); const wx = _z.x, wz = _z.z, k = clamp(s.wind / 14); c[F.antX] += wz * 0.5 * k * (1 + 0.25 * noise(s.now * 3, 41)); c[F.antZ] -= wx * 0.5 * k * (1 + 0.25 * noise(s.now * 3, 42));
    if (blow > 0 && !sits && !busyHands) {
      lean(c, -wz * 11 * blow, 0); hipAt(c, -wx * REST.hip * Math.sin(11 * D) * blow, -0.02 * blow, 0); hips(c, 0, 0, wx * 11 * blow); const y = clamp(Math.atan2(-wx, -wz), -1.1, 1.1) / D; if (!s.line && !s.hears) { chest(c, 0, y * 0.3 * blow * stand); head(c, 3 * blow, y * 0.6 * blow * stand); }
      const g = s.now % 11, gust = blow * once(g, 0.2, 0.6, 0.95); if (idle && gust > 0) { const q = free1(-y * D, -1); air(c, q, 0.04, 0.74, 0.29, -0.8, 0.45, 0, 0, -0.1, 1, gust, 'flat'); elbow(c, q, 1, -0.2, 0.2, gust); }
    }
  }
  // worn: one knee and one elbow catch now and then
  if (s.wear > 0.3 || s.stuck) { const k = s.stuck ? 1 : sm(0.28, 0.6, s.wear); if (s.stuck) { hipAt(c, 0, -0.045, -0.01); hips(c, 10); } const t = s.now % 5.3, hitch = jolt(t, 0) * k; hipAt(c, -0.008 * hitch, -0.02 * hitch, 0); hips(c, 0, 0, -4 * hitch); if (idle) c[arm(-1) + 3] -= 0.35 * hitch; }
}
/** the wind's direction in his own frame */
const turnBack = (o: V3, x: number, z: number) => { const a = Math.cos(mem.g.head), b = Math.sin(mem.g.head); o.x = x * a - z * b; o.y = 0; o.z = x * b + z * a; return o; };

function faceOf(s: Snap, c: Chan) {
  // a blink every few seconds, his own light on the antenna every four
  self.blink -= s.dt; self.blinkT += s.dt; if (self.blink <= 0) { self.blink = 2.8 + 4 * hk(++self.blinkN, 3); self.blinkT = 0; } const shut = self.blinkT < 0.13 ? 1 : 0;
  const asleep_ = c[CH.lids] > 0.6; if (!asleep_) { c[F.open] = Math.min(c[F.open], -0.92 * shut); c[CH.light] *= 0.82 + 0.18 * Math.sin(s.now * Math.PI / 2); }
  if (s.kind === 'review' && s.arrived) c[F.open] = Math.min(c[F.open], -0.25);
  // a pulse at each tenth of charge gained
  const t = Math.floor(s.charge * 10 + 1e-6); if (self.tenth >= 0 && t > self.tenth && !s.jump) self.pulse = 0; self.tenth = t; self.pulse += s.dt; if (self.pulse < 1.2) c[CH.light] = Math.max(c[CH.light], 1.6 * once(self.pulse, 0.15, 0.4, 1.2));
  if (s.rain > 0.2 && !s.roofed) self.wetAt = s.now; else if (self.wetAt > self.dryAt && s.now - self.wetAt > 1) self.dryAt = s.now;
  if (s.arrived && s.act === 'work') { self.jobT = self.kind === s.kind ? self.jobT + s.dt : 0; self.kind = s.kind; if (self.jobT > 40) self.longAt = s.now; }
}

/** Something is well: his eyes a little narrower, the mouth wider, his light up. Small, and only for a moment. */
export const dotGlad = (c: Chan, k: number) => { if (k <= 0) return; c[F.open] = Math.min(c[F.open], -0.38 * k); c[F.mouth] = Math.max(c[F.mouth], 0.7 * k); c[CH.light] = Math.max(c[CH.light], 1 + 0.45 * k); };

function gestureOf(g: Gesture, age: number, s: Snap, c: Chan, h: Hands) {
  mem.hands = h; const u = age / g.dur, on = sm(0, 0.22, age) * (1 - sm(g.dur - 0.35, g.dur, age)), no = full(s), l = s.line ?? s.hears, conv = l?.conv ?? 0, z: S1 = hk(conv, 3) < 0.5 ? 1 : -1, sits = c[CH.feet] < 0.5, lone = !no && !sits;
  const to = l?.to ? people.get(l.to) : null, at = g.at, b = at ? bear(at) : 0;
  switch (g.name) {
    case 'greet': {
      const far = to ? Math.hypot(to.x - s.x, to.z - s.z) > 6 : false, q = free1(to ? bear(to) : 0); if (no) { chest(c, -7 * on); hipAt(c, 0, 0.012 * on, 0); head(c, -5 * on); return; }
      if (s.meet === 0) { const k = once(age, 0.35, Math.min(g.dur, 2.2) - 0.4, Math.min(g.dur, 2.2)), w = Math.sin(clamp((age - 0.35) / 1.4) * Math.PI * 6); dotGlad(c, k); air(c, q, 0.52 + 0.085 * w, 0.8 - 0.02 * w * w, 0.04, 0.3 + 0.5 * w, 0.95, 0, 0, 0, 1, k, 'open'); elbow(c, q, 1, -0.5, -0.1, k); chest(c, -2 * k, 0, -q * 5 * k); head(c, -3 * k, 0, q * 5 * k); return; }
      const k = once(age, 0.25, 1.0, 1.4); air(c, q, 0.33, (far ? 0.82 : 0.67), 0.15, 0.15, 1, 0.05, 0, 0, 1, k, 'open'); elbow(c, q, 0.8, -0.8, -0.3, k); head(c, -4 * k); return;
    }
    case 'ask': head(c, 0, 0, z * 20 * on); if (lone) { const k = once(age, 0.3, Math.min(g.dur, 2) - 0.4, Math.min(g.dur, 2)); air(c, -z as S1, 0.34, 0.5, 0.2, 0.5, 0.1, 0.8, 0.1, 1, 0.1, k, 'open'); } return;
    case 'yes': nod(c, once(age, 0.2, 0.42, Math.max(0.7, Math.min(0.9, g.dur)))); return;
    case 'no': { const t = clamp(age / Math.min(1.7, g.dur)); head(c, 0, z * 34 * Math.sin(t * Math.PI * 4) * (t < 1 ? 1 : 0)); chest(c, -2 * on, 0); return; }
    case 'full-hands': chest(c, -9 * on); hipAt(c, 0, 0.012 * on, 0); head(c, 6 * on); return;
    case 'not-seen': case 'look-round': { const t = clamp(age / Math.min(g.dur, 2.6)); const y = Math.sin(t * Math.PI * 2) * 46 * z; head(c, -4 * on, y * 0.8); chest(c, 0, y * 0.35); return; }
    case 'busy': { const w = mem.work; if (w) head(c, 16 * on, clamp(bear(w.at), -1, 1) / D * on); return; }
    case 'point': {
      if (!at) return; const a = clamp(b, -2, 2), q = free1(a), k = once(age, 0.3, Math.max(1.3, g.dur * 0.6), Math.max(1.7, g.dur * 0.6 + 0.5)), turn = Math.sign(a) * Math.max(0, Math.abs(a) - 0.7); chest(c, 0, turn / D * 0.6 * k); if (!lone) { head(c, -6 * k, clamp(a, -1, 1) / D * 0.5 * k); chest(c, -3 * k, a / D * 0.12 * k); return; }
      toRoot(_z, at); const r = Math.hypot(_z.x, _z.z), dy = clamp((_z.y - 0.6) / Math.max(1, r), -0.5, 0.6), e = a - turn * 0.6, x = Math.sin(e) * q, zz = Math.cos(e); air(c, q, 0.183 + x * 0.35, 0.592 + dy * 0.35, zz * 0.35, x, dy, zz, 0, -1, 0, k, 'flat'); elbow(c, q, 0.6, -0.8, -0.2, k); return;
    }
    case 'parts': case 'count': case 'beats': {
      // a stroke for each thing named, falling even over the line; the first within its first four tenths
      const n = Math.max(1, g.beats), T = Math.min(0.85, (g.dur - 0.3) / n), i = Math.min(n - 1, Math.floor(age / T)), t = age / T - i, down = t < 0.45 ? sm(0, 0.45, t) : 1 - 0.55 * sm(0.55, 1, t), k = on * (1 - sm(n * T + 0.2, n * T + 0.6, age)), small = g.name === 'beats' ? 0.4 : 1;
      head(c, 6 * down * k * small); if (!lone) { chest(c, 3 * down * k * small); return; } const f = l?.frame as { parts?: { who: Id }[] } | null, who = g.name === 'parts' ? f?.parts?.[i]?.who : undefined, p = who && who !== s.id ? people.get(who) : null, a = p ? clamp(bear(p), -0.9, 0.9) : 0, q: S1 = p ? free1(a, z) : z;
      if (g.name === 'count') air(c, q, 0.13 + 0.05 * i, 0.55 - 0.07 * down, 0.27, 0, 0.25, 1, -1, 0, 0, k, 'flat'); else if (g.name === 'parts') air(c, q, 0.2 + Math.abs(Math.sin(a)) * 0.12, 0.62 - 0.15 * down, 0.26, Math.sin(a) * q, 0.5 - 0.6 * down, 1, -1, 0, 0, k, 'flat'); else air(c, q, 0.21, 0.45 - 0.035 * down, 0.2, -0.1, 0.2, 1, -0.7, 0.6, 0, k, 'open'); return;
    }
    case 'ok': nod(c, once(age - 0.5, 0.2, 0.5, 0.9)); return;
    case 'not': { const k = once(age, 0.4, Math.min(1.5, g.dur - 0.4), Math.min(2, g.dur)); head(c, 6 * k, -z * 8 * k); if (lone) air(c, z, 0.2 + 0.07 * sm(0.4, 1.1, age), 0.45, 0.28, 0.2, 0, 1, 0, -1, 0, k, 'flat'); return; }
    case 'unknown': { const k = once(age, 0.3, Math.min(1.5, g.dur - 0.4), Math.min(2, g.dur)); head(c, 0, 0, z * 14 * k); chest(c, -3 * k); if (lone) for (const q of BOTH) air(c, q, 0.42, 0.5, 0.13, 0.8, 0.1, 0.55, 0, 1, 0.1, k, 'open'); return; }
    case 'give': case 'take': if (s.holding || busyHands) { chest(c, 6 * on); return; } { const k = once(age, 0.35, 1.2, 1.7); chest(c, 5 * k); for (const q of BOTH) air(c, q, 0.11, 0.47, 0.3, -0.05, 0.1, 1, -0.25, 1, 0, k, 'open'); } return;
    case 'relay': { const f = l?.frame as { from?: Id } | null, p = f?.from ? people.get(f.from) : null; if (p) head(c, 0, clamp(bear(p), -1.2, 1.2) / D * 0.8 * once(age, 0.3, 0.9, 1.4)); return; }
    case 'think': {
      // head a little down and tilted, never so far that his face is lost (looking at what lies near would bow him: that reads as sorrow), one hand to the screen's lower edge, its elbow out; side and hand change with the glances
      const q: S1 = hk(s.spell, 5 + g.beats) < 0.5 ? 1 : -1, k = sm(0, 0.35, age); head(c, 0, -q * 7 * k, q * 8 * k); chest(c, 2 * k); { const p = c[CH.neckPitch] + c[CH.headPitch], to = Math.min(p + 10 * D, 13 * D); c[CH.neckPitch] *= 1 - k; c[CH.headPitch] += (to - c[CH.headPitch]) * k; } c[F.open] = Math.min(c[F.open], -0.32 * k); c[CH.eyeX] = 0.7 * Math.sin(age * 0.9) * k; c[CH.eyeY] = -0.4 * k;
      if (lone) { onHead(P3, q * 0.055, -0.05, 0.15); palm(h, q, P3.p.x, P3.p.y, P3.p.z, -q * 0.55, 0.8, 0.1, 0, 0.35, -1, k); fingers(c, q, 'hook', k); elbow(c, q, 1, 0.05, 0.25, k); free(c, -q as S1, 4, 0, 4, 14, k); } return;
    }
  }
}

function reactOf(e: Ev, s: Snap, c: Chan, h: Hands) {
  mem.hands = h; const t = e.age, D_ = e.kind === 'felled' ? 3 : e.kind === 'woke' ? 2.5 : [0.7, 1.6, 2.3][e.size], z: S1 = hk(s.spell, 9) < 0.5 ? 1 : -1, lone = !full(s) && c[CH.feet] > 0.5, end = 1 - sm(D_ - 0.2, D_, t);
  switch (e.kind) {
    // (borne out by the world: he straightens to see the whole of it, shows it with an open hand, and nods twice from the hips, his light up. A piece
    // merely in its place gets none of this: he is already turning to the next)
    case 'confirmed': {
      const tall = once(t, 0.3, D_ - 0.45, D_), out = once(t - 0.12, 0.35, D_ - 0.75, D_ - 0.3), n = D_ > 2 ? 0.55 : 0.42, u = (t - 0.5) / n, bow = u > 0 && u < 2 ? Math.sin((u % 1) * Math.PI) ** 2 * (u < 1 ? 1 : 0.75) : 0, a = clamp(bear(e.at), -1.1, 1.1), q = e.at ? free1(a, z) : z;
      chest(c, -9 * tall + 13 * bow, a / D * 0.45 * tall); hips(c, 9 * bow); hipAt(c, 0, 0.012 * tall - 0.02 * bow, -0.012 * tall); head(c, -5 * tall + 15 * bow); c[CH.light] = Math.max(c[CH.light], 1.9 * tall); c[F.antX] += 0.7 * Math.exp(-Math.max(0, t - 0.3) * 5) * Math.sin(Math.max(0, t - 0.3) * 24);
      if (lone) { air(c, q, 0.24 + 0.22 * Math.abs(Math.sin(a)), 0.6 - 0.05 * bow, 0.36 * Math.cos(a), Math.sin(a) * q + 0.25, 0.1, 1, 0, 1, 0.1, out, 'open'); elbow(c, q, 0.8, -0.7, -0.2, out); } return;
    }
    case 'fitted': c[F.antX] += 0.4 * Math.exp(-t * 5) * Math.sin(t * 24); return;
    case 'milestone': case 'raised': { const k = sm(0, 0.3, t) * (1 - sm(0.9, 1.25, t)) * end; nod(c, k * (e.size === 2 ? 1.05 : 0.6) * (e.at ? 0.85 : 1)); c[F.antX] += 0.7 * Math.exp(-Math.max(0, t - 0.3) * 5) * Math.sin(Math.max(0, t - 0.3) * 24); return; }
    case 'gone': case 'blocked': case 'failed': case 'refuted': case 'noway': case 'nowhere': case 'refused': case 'badnut': case 'lost': case 'snapped': case 'turnedback': case 'timeout': case 'unavailable': case 'empty': {
      // a check, tall; then down on his knees' spring to look closer, back straight and face up so that it is seen, an open hand passing over the place, one way
      // and the other; up again, a long look to each side, the hand still open: where, then? (bowed over it he was read as let down: it is a search, not a sorrow)
      const st = once(t, 0.12, 0.26, 0.5), look = once(t - 0.2, 0.28, D_ * 0.46, D_ * 0.64), out = sm(D_ * 0.5, D_ * 0.66, t) * end, a = clamp(bear(e.at), -0.8, 0.8), q = e.at ? free1(a, z) : z, w = Math.sin(clamp((t - 0.36) / (D_ * 0.42)) * Math.PI * 2), all = Math.max(look, out), no = e.size === 0 || e.kind === 'gone' || e.kind === 'nowhere' || e.kind === 'empty' ? 0 : Math.sin(clamp((t - D_ * 0.5) / (D_ * 0.42)) * Math.PI * 4) * sm(D_ * 0.46, D_ * 0.54, t);   // (a try that did not hold: the head goes from side to side, plainly: not so)
      c[F.wide] = Math.max(once(t, 0.05, 0.3, 0.45), 0.6 * all); { const p = c[CH.neckPitch] + c[CH.headPitch], to = Math.min(p, -4 * D); c[CH.neckPitch] *= 1 - all; c[CH.headPitch] += (to - c[CH.headPitch]) * all; }
      const still = e.size === 0 || e.kind === 'gone' || e.kind === 'nowhere' || e.kind === 'empty', side = still ? Math.cos(clamp((t - D_ * 0.6) / (D_ * 0.34)) * Math.PI) : 0; chest(c, -8 * st + 4 * look - 5 * out, a / D * 0.35 * Math.max(look, still ? 0 : out) + 9 * w * look + 10 * out * z * side - 9 * no); hipAt(c, 0.02 * w * look, 0.012 * st - 0.075 * look + 0.01 * out, -0.03 * look); hips(c, 11 * look); head(c, 0, 10 * w * look + z * 36 * side * out + 50 * no, 9 * w * look); c[F.antX] += 0.15 * look;
      if (lone) { const v = Math.max(look, 0.999 * once(t - D_ * 0.4, 0.2, D_ * 0.42, D_ * 0.58)), up = sm(D_ * 0.46, D_ * 0.64, t); air(c, q, lerp(0.22 + Math.sin(a) * q * 0.2 + 0.13 * w * q, 0.34, up), lerp(0.4, 0.5, up), lerp(0.36, 0.2, up), lerp(0.1, 0.8, up), lerp(-0.2, 0.1, up), lerp(1, 0.4, up), 0, lerp(-1, 1, up), 0.1, v, 'open'); elbow(c, q, 0.9, -0.4, -0.3, v); free(c, -q as S1, 6, 0, 26, 40, look); } return;
    }
    case 'first': { const a = clamp(bear(e.at), -1.2, 1.2), k = sm(0.5, 0.8, t) * end; c[F.wide] = 1 * end; hips(c, 9 * k); chest(c, 9 * k, a / D * 0.4 * k); head(c, -9 * k); hipAt(c, 0, 0.008 * k, 0.02 * k); for (const q of BOTH) if (lone) free(c, q, -34, 0, 12, 14, k); return; }   // (all of him toward it, arms kept back)
    case 'felled': { const k = once(t, 0.4, 2.3, 3); chest(c, -8 * k); hipAt(c, 0, 0, -0.025 * k); head(c, -6 * k); return; }
    case 'wornclear': { const k = once(t, 0.45, D_ - 0.5, D_); chest(c, -9 * k); head(c, -8 * k); if (lone) for (const q of BOTH) { air(c, q, 0.55, 0.66, -0.06, 1, 0.15, -0.1, 0, 0, 1, k, 'open'); } return; }
    case 'stormcall': { const k = once(t, 0.3, D_ - 0.4, D_); head(c, -18 * k); chest(c, -6 * k); return; }
    case 'weak': case 'cold': case 'stuck': case 'fumble': case 'doze': { const k = once(t, 0.12, D_ * 0.5, D_); hipAt(c, 0.01 * z * k, -0.045 * k, 0); hips(c, 8 * k, 0, 5 * z * k); return; }
    case 'steps-done': case 'not-yet': head(c, 10 * once(t, 0.2, D_ - 0.3, D_)); return;
  }
}

/* ---------- the small things he does of himself, each for a real cause ---------- */
const near = (s: Snap, p: V3 | null, r: number, view = 1.2): V3 | null => { if (!p) return null; const x = p.x - s.x, z = p.z - s.z, a = Math.atan2(x, z) - s.head; return Math.hypot(x, z) < r && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < view ? p : null; };
const DEEDS: Deed[] = [
  { name: 'gap', outline: false, dur: 4, when: (s, H) => { const q = H.next('dot'), p = q && H.slot(q.what, q.n); return p ? near(s, p.at, 7) : null; } },
  { name: '*logs', outline: true, dur: 4.5, when: (s, H) => near(s, built(s, H, 'stack', 4, 2.2), 2.2, 1) },
  { name: '*shake', outline: true, dur: 3.2, when: (s, H) => near(s, built(s, H, 'hut', 4, 0.62) ?? built(s, H, 'house', 6, 0.62) ?? built(s, H, 'post', 4, 0.62), 0.62, 0.8) },
  { name: '*wipe', outline: true, dur: 2.6, when: (s) => (s.now - self.dryAt < 90 && self.dryAt > 0 && s.now - self.wetAt < 120 ? true : null) },
  { name: '*stretch', outline: true, dur: 3.4, when: (s) => (s.now - self.longAt < 60 ? true : null) },
  { name: 'elbow', outline: false, dur: 3, when: (s) => (s.wear > 0.3 ? true : null) },
  { name: 'horizon', outline: false, dur: 5, when: (s, H) => near(s, sea(s, H, 14), 30, 1.5) },
  { name: 'passer', outline: false, dur: 5, when: (s) => passer(s, 14) },
  { name: '*wind', outline: true, dur: 3.6, when: (s) => (s.wind > 6 && s.wind < 14 && !s.roofed ? true : null) },
  { name: 'low', outline: true, dur: 3.6, when: (s, H) => near(s, itemNear(s, H, 'stone shell wood coconut drift', 2), 2, 0.9) },
];
/** (which logs he points along: turned on so each beat goes to another place) */
function deedOfHis(s: Snap, c: Chan) {
  const d = deedOf('dot'); if (!d || !d.name || d.t === self.deed) return; self.deed = d.t; const t = d.t, k = once(t, 0.35, d.dur - 0.6, d.dur), z = d.side, h = mem.hands; const see = (p: V3 | null, w = 1) => { if (p) { if (GAZE) GAZE.look(p, 0.9 * w, 0.95, 'deed'); else lookW(c, p, w); } };
  switch (d.name) {
    case 'gap': see(d.at, k); chest(c, -4 * k); return;
    case 'low': { see(d.at, k); hips(c, 16 * k); chest(c, 10 * k); hipAt(c, 0, -0.03 * k, -0.03 * k); for (const q of BOTH) { free(c, q, 26, -6, 6, 20, k); fingers(c, q, 'flat', k); } return; }
    case 'horizon': see(d.at, k); hipAt(c, 0, 0.012 * k, 0.01 * k); chest(c, -5 * k); head(c, -4 * k); return;
    case 'passer': { const p = d.at && passer(s, 16); see(p ?? d.at, k); if (d.at) chest(c, 0, clamp(bear(p ?? d.at), -0.8, 0.8) / D * 0.3 * k); return; }
    case 'elbow': { const w = k * (0.5 - 0.5 * Math.cos(t * Math.PI * 1.6)); free(c, -1, 30 * k, 0, 6, 14 + 70 * w, k); head(c, 14 * k, -24 * k); return; }
    case '*logs': { if (!d.at) return; const n = Math.min(3, Math.floor(t / 1)), a = clamp(bear(d.at), -0.8, 0.8) + (n - 1.5) * 0.16, q = z, dip = Math.sin(clamp(t % 1 / 0.6) * Math.PI); see(d.at, k); if (h) { mem.hands = h; air(c, q, 0.183 + Math.sin(a) * q * 0.3, 0.47 - 0.05 * dip, 0.3 * Math.cos(a), Math.sin(a) * q, -0.35, 1, 0, -1, 0, k, 'flat'); } head(c, 5 * dip * k); return; }
    case '*shake': { if (!d.at) return; see(d.at, k * 0.7); toRoot(_z, d.at); const x = _z.x, zz = _z.z, f = 0.012 * Math.sin(t * 11) * span(t, 0.9, 1.1, 2, 2.3); hipAt(c, 0, 0, 0.03 * k + f); hips(c, 5 * k); if (h) { palm(h, 1, x + 0.045, 0.62, zz - 0.045 + f, -0.1, 1, 0.25, -0.5, 0, 1, k); palm(h, -1, x - 0.045, 0.5, zz - 0.045 + f, 0.1, 1, 0.25, 0.5, 0, 1, k); } return; }
    case '*wipe': { const q = z, m = sm(0.5, 1.7, t), x = lerp(0.14, -0.13, m); head(c, 10 * k); if (h) { onHead(P3, q * (x - 0.02), 0.13 + 0.02 * Math.sin(m * Math.PI), 0.225); palm(h, q, P3.p.x, P3.p.y, P3.p.z, -q, 0.25, 0, 0, 0.1, -1, k); fingers(c, q, 'flat', k); elbow(c, q, 1, 0.1, 0.3, k); } c[F.open] = Math.min(c[F.open], -0.8 * k); return; }
    case '*stretch': { const q = 1 as S1; air(c, q, 0.28, 0.93, 0.02, 0.1, 1, 0, 0, 0, 1, k, 'open'); chest(c, -4 * k, 0, -9 * k); head(c, 0, 0, 5 * k); fingers(c, q, t % 1.2 < 0.5 ? 'round' : 'open', k); return; }
    case '*wind': { const l = Math.hypot(s.windX, s.windZ) || 1; turnBack(_z, -s.windX / l, -s.windZ / l); const a = clamp(Math.atan2(_z.x, _z.z), -1.7, 1.7), q = free1(a, z); air(c, q, 0.183 + Math.sin(a) * q * 0.3, 0.78, 0.3 * Math.cos(a) * (Math.cos(a) > 0 ? 1 : 0.3), 0.1, 1, 0, Math.sin(a) * q, 0, Math.cos(a), k, 'open'); head(c, -4 * k, a / D * 0.6 * k); return; }
  }
}
const SIGNS: Sign[] = ([
  ['work', 'at_look', 0, -0.05, 0.1, 0.6], ['review', 'at_look', 0.07, 0, 0, 0.6], ['confirmed', 'at_look', 0, -0.08, 0.05, 0.6], ['gone', 'at_hand_l', 0, 0.2, 0.2, 0.4], ['thinking', 'at_hand_l', -0.13, 0.42, 0.14, 1], ['first', 'at_look', 0.08, 0, 0.03, 1], ['low charge', 'at_look', 0, -0.05, 0.08, 2],
  ['wornclear', 'at_hand_l', 0.33, 0.4, 0, 0.6], ['storm', 'at_look', 0, 0, -0.14, 2], ['asleep', 'at_look', 0, -0.4, 0.2, 5], ['greet first', 'at_hand_r', -0.22, 0.6, 0, 1], ['greet', 'at_hand_r', -0.12, 0.43, 0.13, 0.7],
] as const).map(([row, marker, x, y, z, heldFor]) => ({ row, marker, from: { x: 0, y: 0, z: 0 }, to: { x, y, z }, heldFor }));

/* ---------- the character ---------- */
const IDQ = { x: 0, y: 0, z: 0, w: 1 };
export const dot: Character = {
  id: 'dot',
  timing: { delay: 0.15, half: { head: 0.09, chest: 0.13, arms: 0.08, body: 0.11 }, over: 0.12, hold: 0.3, pick: [0.12, 0.35, 0.45, 0.8], put: [0.15, 0.55, 0.7, 0.85], deeds: [40, 90], answer: 'line' },
  gait: { cycle: 0.56, get loaded() { return lerp(0.52, 0.4, mem.load); }, duty: 0.6, lift: 0.045, sway: 0.015, turnRate: 3, order: ['l', 'r'], pace: 0.6 },
  reach: { stand: { ground: 0.3, bench: 0.38, kneel: 0.4 }, up: 0.97, forward: 0.41, low: 0, hands: 2, ease: 0.06 },   // low 0: his own poses bring the hips along
  limits: {}, channels: CHANNELS, signs: SIGNS, deeds: DEEDS,
  half(n) { return /^leg/.test(n) ? 0.05 : /^finger/.test(n) ? 0.05 : /^eye|^lid/.test(n) ? 0.04 : undefined as unknown as number; },
  work(s, host) {
    if (mem.spell !== s.spell) { mem.spell = s.spell; mem.hits = 0; mem.item = -1; mem.veiled = false; }
    mem.host = host; { const q = host.next('dot'); mem.next = q?.what ?? ''; mem.n = q?.n ?? (typeof s.data.n === 'number' ? s.data.n : 0); } mem.work = workOf(s, host); return mem.work;
  },
  ground(g: Ground, s, c) {
    mem.dt = s.dt; mem.jump = s.jump; GOALS = null;
    // (a hand on something fixed had to be kept out of his face at the last update: he takes his head back a little, chin up, until it need not be)
    { const to = mem.near ? 0 : Math.min(1, mem.push / 0.03); mem.back = s.jump ? 0 : clamp(mem.back + s.dt * (to > 0 ? 2.2 * to : -0.35), 0, 0.62); mem.push = 0; mem.near = false; } const m = mem.g; m.x = g.x; m.y = g.y; m.z = g.z; m.head = g.head; m.walk = g.walk.k; m.phase = g.walk.phase; m.at = g.atWork; m.to = g.toWork;
    // (nobody goes down while his feet are still on their way: 0 .. 1, he stands)
    { const y = s.arrived && m.to > 0.07 ? 0 : 1; mem.calm = s.jump ? 1 : mem.calm + (y - mem.calm) * (1 - Math.exp(-s.dt / (y ? 0.12 : 0.05))); }
    for (const q of BOTH) { c[arm(q) + 11] = q * 0.35; c[arm(q) + 12] = -0.35; c[arm(q) + 13] = -0.9; fingers(c, q, 'rest'); }
    const a = Math.PI * 2 * (m.phase - 0.3), k = m.walk, load = s.holding ? 1 : 0, sw = Math.cos(a), stiff = clamp((s.wear - 0.3) / 0.4), low = s.charge >= 0 && s.charge < 0.3 ? 0.55 : 0;
    // he leans into it, hips over the bearing foot, chest turning against them, arms from the shoulder with bent elbows
    hipAt(c, sw * 0.01 * k, 0.008 * Math.cos(2 * a + 0.6) * k, 0); hips(c, 7 * k, -3 * sw * k, 2 * sw * k); chest(c, 2 * k, 13 * sw * k, -2.5 * sw * k); head(c, -9 * k, -7 * sw * k, 0);
    const armK = k * (1 - load) * (1 - low);
    for (const q of BOTH) { const f = -q * sw * 33 * armK * (q < 0 && stiff > 0.7 ? 1.3 : 1); free(c, q, f + 2, 0, 5 + 2 * k, 14 + 42 * armK + 12 * Math.max(0, f / 33) * k); }
    // standing: the weight goes from one foot to the other every ten seconds or so
    const still = 1 - k, side = noise(s.now / 9, 11); hipAt(c, 0.011 * side * still, -0.002, 0); hips(c, 0, 0, 1.6 * side * still); chest(c, 0.6 * noise(s.now / 4, 12) * still, 0, -1.4 * side * still);
    c[F.antX] += 0.16 * Math.cos(2 * a) * k; c[F.antZ] += 0.1 * sw * k;
  },
  task(s, c, h, props) {
    mem.hands = h; const w = mem.work; mem.settled = s.arrived ? mem.settled + s.dt : 0; busyHands = false; freeThing.on = false; freeThing.help = 0; lead[0].set(0, 0, 0); lead[1].set(0, 0, 0); stage = props; GAZE = typeof (props as any).look === 'function' ? props as any : null; if (!w) return; const act = ACTS[s.kind]; if (!act) return;
    if (!s.arrived) { coming(s, c, h, w); return; }
    const m = _M.set(0, 0, 0); toRoot(m as unknown as V3, w.mark ?? w.at); busyHands = true; act(s, c, h, props, w, m.clone()); reachFor(c, h); arrive(h);
  },
  load(s, c, h) {
    if (busyHands) return; const R = rideOf(s.holding), over = OVER * (s.kind === 'craft' && !s.arrived && s.speed > 0.02 ? 1 - sm(0.35, 1.0, s.togo) : 0); let at = over > 0 ? setPose(P4, 0, 0, 0) : R.at; if (at !== R.at) { at.p.copy(R.at.p); at.q.copy(R.at.q); at.p.y += over; }
    if (R.way === 'shoulder') { bySide(P2, at); at = setPose(P4, 0, 0, 0); at.p.copy(P2.p).applyMatrix4(_ci.copy(mem.chest).invert()); at.p.y += REST.chest; at.q.copy(mem.chestQ).invert().multiply(P2.q); }   // (up over the edge of the bench as he comes to it)
    const T = stage ? show(stage, 'held', R.shape, at, 1, true) as unknown as Thing | null : null, g = T ? T.given : 9, k = sm(BOTH_HOLD, GIVEN, g);
    burden(c, R, k); if (T && k < 1) { lean(c, 4 * (1 - k));  }
    // (out of another's hands: his own stay on it all the way from there to where he carries it)
    if (T && k < 1 && T.f.on === 'root') { P4.p.copy(T.f.p); P4.q.copy(T.f.q); clasp(c, h, R, P4, 1, false); } else clasp(c, h, R, at); arrive(h);
  },
  face(s, c, tint: Tint) { state(s, c); overBench(s, c); faceOf(s, c); void tint; },
  gesture: gestureOf, react: reactOf, rest: deedOfHis,
  apply(c, rig) { applyDot(c, rig); },
  pushed(i, by, far) { mem.push = Math.max(mem.push, far); const f = freeThing; if (!f.on || !f.hands[i] || f.hands[1 - i]) return false; _hm.fromArray(by.elements as number[]); _pt.set(f.p.x, f.p.y, f.p.z).applyMatrix4(_hm); f.p.x = _pt.x; f.p.y = _pt.y; f.p.z = _pt.z; _rq.setFromRotationMatrix(_hm).multiply(_eq.set(f.q.x, f.q.y, f.q.z, f.q.w)); f.q.x = _rq.x; f.q.y = _rq.y; f.q.z = _rq.z; f.q.w = _rq.w; f.t?.at('world', f.p, drawnTurn()); return true; },
};
/** A hand says it touches once it has had the time to come there (the springs, and a hand moves at 5 m/s at most). */
const heldOn = ['', ''], heldT = [0, 0];
function arrive(h: Hands) { for (let i = 0; i < 2; i++) { const g = h.goals[i], k = g.claims ? 'x' + g.on : ''; if (k !== heldOn[i]) { heldOn[i] = k; heldT[i] = 0; } heldT[i] += mem.dt; if (g.claims && heldT[i] < 0.32) g.claims = false; } }
let busyHands = false, stage: Props | null = null; const _M = V(0, 0, 0);
/** The things are drawn by whoever holds this (the loads need it too, which the contract hands no props). */
export const useStage = (p: Props | null) => { stage = p; };
/** The last second and a half of the way: eyes on it, arms coming up, hands open. */
function coming(s: Snap, c: Chan, h: Hands, w: Work) {
  if (s.speed < 0.02) return; { const e = span(s.now % 4.2, 0, 0.3, 1.5, 2), q = toRoot(_z, w.at); if (q.z > 0.5) lookAt(c, q.x, Math.max(0.72, q.y), q.z, e * 0.8); }   // (he has it in his eye all the way)
  const u = 1 - clamp(s.togo / (s.speed * 1.5)); if (u <= 0) return; const p = toRoot(_z, w.mark ?? w.at); lookAt(c, p.x, p.y, p.z, sm(0, 0.5, u)); if (s.holding) return;
  for (const q of BOTH) { free(c, q, 24, 0, 8, 40, sm(0.35, 1, u) * 0.8); fingers(c, q, 'open', u); } void h;
}
/** At the bench his chin stays over what lies on it, and his face can be seen: the further he leans to his work, the more he
 *  lifts his head against it, and looks down with his eyes. (CHIN: from the head joint, up and ahead) */
const CHIN = { y: -0.03, z: 0.15 }, CLEAR = 0.095; let lifted = 0;
function overBench(s: Snap, c: Chan) {
  const w = mem.work, on = s.arrived && busyHands && !!w && (s.kind === 'craft' || s.kind === 'twist'); lifted = s.jump ? (on ? 1 : 0) : lifted + ((on ? 1 : 0) - lifted) * (1 - Math.exp(-s.dt / 0.25)); if (lifted < 0.002 || !w) return;
  const hip = c[CH.bodyPitch], back = hip + c[CH.chestPitch], nk = back + c[CH.neckPitch], face = nk + c[CH.headPitch], joint = REST.hip + c[CH.bodyY] + (REST.chest - REST.hip) * Math.cos(hip) + 0.264 * Math.cos(back) + 0.064 * Math.cos(nk);
  // (how far down the face may point for the chin to clear the work: soft, so that nothing stops short)
  const over = joint - (w.at.y - s.y + CLEAR), most = clamp(Math.asin(clamp((over + CHIN.y) / CHIN.z, -0.6, 0.9)), -0.12, 0.5), d = face - most, cut = d > 0.12 ? d : d < -0.12 ? 0 : (d + 0.12) ** 2 / 0.48, give = Math.min(cut, 0.6) * lifted;
  c[CH.neckPitch] -= give * 0.35; c[CH.headPitch] -= give * 0.65; c[CH.eyeY] = clamp(c[CH.eyeY] - give * 1.6, -1, 1);
}
function workOf(s: Snap, host: Host): Work | null {
  if (!ACTS[s.kind]) return null; const y = host.ground(s.tx, s.tz), R = (stand: number, cap: number, thing: string, at: V3, q: Work['q'] = IDQ, tool: string | null = null, appears: 'now' | 'fly' = 'now', side = 0): Work => ({ thing, at, q, grips: [{ p: side ? aside(s, at, side) : at, along: v3(1), out: v3(0, 1), r: 0.05, as: 'under' }], mark: null, count: 0, tool, stand, cap, appears });
  const slot = (what: string, n = 0) => host.slot(what as never, n), it = typeof s.data.item === 'number' ? host.item(s.data.item) : null;
  switch (s.kind) {
    case 'gather': case 'find': { const kind = it?.kind ?? (s.kind === 'find' ? 'drift' : 'wood'), r = rideOf(kind).r; if (it) mem.item = s.data.item as number; const x = it?.x ?? s.tx, z = it?.z ?? s.tz, a = (it?.ry ?? 0) / 2; return R(0.3, 0.35, kind, v3(x, host.ground(x, z) + r, z), { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }); }
    case 'stow': case 'woodstow': { const q = slot('stack'); return R(0.3, 0.9, s.holding || 'wood', q?.at ?? v3(s.tx, y + 0.05, s.tz), q?.q ?? IDQ); }
    case 'take': case 'woodtake': { const q = slot('stack'); return R(0.3, 0.9, 'wood', q?.at ?? v3(s.tx, y + 0.05, s.tz), q?.q ?? IDQ); }
    case 'wallfetch': { const q = slot('pile'); return R(0.3, 0.9, 'stone', q?.at ?? v3(s.tx, y + 0.11, s.tz)); }
    case 'husk-clear': case 'cord-clear': case 'sail-clear': case 'cord-takein': case 'sail-takein': { const q = slot(s.kind.split('-')[0]); return R(0.32, 0.9, s.kind[0] === 'h' ? 'husk' : 'grass', q?.at ?? v3(s.tx, y + 0.08, s.tz)); }
    case 'twist': { const b = slot('bench'); return b ? R(0.36, 1.0, 'rope', b.at, b.q ?? IDQ) : here(s, y); }
    case 'craft': { const b = slot('bench'); return R(0.36, 1.0, 'wood', b?.at ?? v3(s.tx, y + 0.495, s.tz), b?.q ?? IDQ, 'hammer'); }
    case 'chop': case 'fell': case 'fuel': { const x = typeof s.data.x === 'number' ? s.data.x : s.tx, z = typeof s.data.z === 'number' ? s.data.z : s.tz; return R(0.57, 1.3, 'tree', v3(x, host.ground(x, z), z), IDQ, 'axe'); }
    case 'till': case 'plant': case 'replant': case 'harvest': case 'harvest-early': { const x = typeof s.data.x === 'number' ? s.data.x : s.tx, z = typeof s.data.z === 'number' ? s.data.z : s.tz, d = s.kind === 'till' ? 0.5 : s.kind[0] === 'h' ? 0.4 : 0.38; return R(d, 1.3, 'plot', v3(x, host.ground(x, z), z), IDQ, s.kind === 'till' ? 'hoe' : null); }
    case 'place': { const q = slot('hut', mem.n), n = mem.n; const at = q?.at ?? v3(s.tx, y + (n < 4 ? 0.85 : n < 18 ? 1.66 : 0.3), s.tz); return R(n < 4 ? 0.335 : n < 18 ? 0.52 : 0.36, 1.3, hutForm(n), at, q?.q ?? IDQ, n < 4 ? null : n < 18 ? 'fork' : 'hammer', 'fly', n < 4 ? 0.1 : n < 18 ? 0.09 : 0.08); }
    case 'review': { const q = s.look ?? v3(s.tx, y + 0.8, s.tz); return R(s.p > 0.6 ? 0.42 : 1.05, 1.2, s.p > 0.6 ? 'made:near' : 'made', q); }
    case 'house': case 'sail-rig': { const n = mem.n, q = slot(s.kind === 'house' ? 'house' : 'sail', n), k = s.kind === 'sail-rig' ? 'long' : n < 6 ? 'long-post' : n < THATCH ? 'long' : n < THATCH + 8 ? 'grass' : n < THATCH + 12 ? 'lattice' : n < THATCH + 16 ? 'daub' : n < THATCH + 17 ? 'floor' : 'desk', low = n < 6 || n >= THATCH + 8; const at = q?.at ?? v3(s.tx, y + (low ? 0.6 : 2.0), s.tz); const up = n < 6 && s.arrived && s.t > 0.58 * s.dur; return R(low ? (n < 6 ? up ? 0.365 : 0.46 : 0.38) : 0.62, 1.1, up ? k + ':up' : k, at, q?.q ?? IDQ, n < 6 ? 'hoe' : null, n >= THATCH + 8 ? 'now' : 'fly', up ? 0.1 : 0); }
    case 'wall': { const q = slot('wall', mem.n); return R(q && q.at.y - s.y > 0.45 ? 0.42 : 0.32, 1.0, 'stone', q?.at ?? v3(s.tx, y + 0.12, s.tz)); }
    case 'deck': { const q = slot('plank', mem.n); return R(0.4, 0.8, 'plank', q?.at ?? v3(s.tx, y, s.tz), q?.q ?? IDQ, 'hammer', 'fly'); }
    case 'lash': case 'cord-lash': { const q = slot('raft'); return R(0.34, 0.9, 'piece', q?.at ?? v3(s.tx, y + 0.08, s.tz), IDQ); }
    case 'haul': { const q = slot('raft'), at = q?.at ?? v3(s.tx, y, s.tz), d = Math.hypot(s.x - at.x, s.z - at.z) || 1; mem.raft = { ...at }; return R(0.5, 0.6, 'raft', v3(at.x + (s.x - at.x) / d * 2, y, at.z + (s.z - at.z) / d * 2), IDQ, 'rope'); }
    case 'husk-beat': { const q = slot('husk'); mem.shown = !!q; return R(0.4, 0.9, 'husk', q?.at ?? v3(s.tx, y, s.tz), IDQ, 'mallet'); }
    case 'husk-soak': case 'husk-takeout': case 'reef': { return R(0.34, 0.5, 'husk', v3(s.tx, y, s.tz)); }
    case 'cord-dry': case 'cord-work': case 'cord-hang': case 'cord-unhang': { const q = slot('cord'); mem.shown = !!q; const up = s.kind.endsWith('hang'); return R(up ? 0.5 : 0.38, 0.9, 'cord', q?.at ?? v3(s.tx, y + (up ? 1.9 : 0), s.tz)); }
    case 'sail-dry': case 'sail-work': { const q = slot('sail'); mem.shown = !!q; return R(0.38, 0.9, 'sail', q?.at ?? v3(s.tx, y, s.tz)); }
    case 'shelve': { const q = slot('shelf', mem.n); return R(0.36, 1.5, s.holding || 'drift', q?.at ?? v3(s.tx, y + 0.55, s.tz), q?.q ?? IDQ); }
    case 'weigh': return R(0.6, 0.8, 'roof', v3(s.tx, y + 2, s.tz), IDQ, 'rope'); case 'voyage': return R(0.4, 0.6, 'raft', slot('raft')?.at ?? v3(s.tx, y, s.tz));
    case 'give': return R(0.8, 0.5, s.holding || 'wood', v3(s.tx, y + 0.5, s.tz));
    // (back to the sun: turned toward the point opposite it)
    case 'charge': { const d = Math.hypot(s.sunX, s.sunZ); return d < 0.05 ? here(s, y) : R(0.4, 0.25, 'sun', v3(s.x - s.sunX / d * 0.4, y, s.z - s.sunZ / d * 0.4)); }
  }
  return here(s, y);
}
/** the point he faces to have the thing `side` metres to his left */
const aside = (s: Snap, at: V3, side: number) => { const x = at.x - s.x, z = at.z - s.z, d = Math.hypot(x, z) || 1; return v3(at.x - z / d * side, at.y, at.z + x / d * side); };
/** nothing to stand at: where he is, as he faces */
const here = (s: Snap, y: number): Work => ({ thing: '', at: v3(s.x + Math.sin(s.head) * 0.5, y, s.z + Math.cos(s.head) * 0.5), q: IDQ, grips: [], mark: null, count: 0, tool: null, stand: 0.5, cap: 0.02, appears: 'now' });
const THATCH = 24;

/* ---------- channels to joints ---------- */
const turnJ = (rig: Rig, n: string, x: number, y: number, z: number) => { const j = rig.joints[n], o = j.node as THREE.Object3D, r = j.rest.q; o.quaternion.set(r.x, r.y, r.z, r.w).multiply(euler(x, y, z)); };
const _t = V(0, 0, 0), _t2 = V(0, 0, 0), _pole = V(0, 0, 0), _bq = new THREE.Quaternion(), _fq = new THREE.Quaternion();
const HELD: [string, number, 'x' | 'y' | 'z'][] = [['JChest', CH.chestPitch, 'x'], ['JChest', CH.chestYaw, 'y'], ['JChest', CH.chestRoll, 'z'], ['JNeck', CH.neckPitch, 'x'], ['JNeck', CH.neckYaw, 'y'], ['JNeck', CH.neckRoll, 'z'], ['JHead', CH.headPitch, 'x'], ['JHead', CH.headYaw, 'y'], ['JHead', CH.headRoll, 'z']];
function applyDot(c: Chan, rig: Rig) {
  const body = rig as Body, J = rig.joints;
  // (a spring may run past what a joint gives: held at its end)
  for (const [n, a, k] of HELD) { const l = J[n]?.limit; if (l) c[a] = clamp(c[a], l.min[k] + 0.005, l.max[k] - 0.005); } c[F.antX] = clamp(c[F.antX], -0.5, 0.5); c[F.antZ] = clamp(c[F.antZ], -0.5, 0.5); for (const s of BOTH) c[arm(s) + 7] = Math.max(c[arm(s) + 7], -0.09);
  { const p = c[CH.headPitch], n = c[CH.neckPitch], l = J.JHead.limit!.min.x + 0.005; c[CH.headPitch] = Math.max(l, p - 0.65 * mem.back); c[CH.neckPitch] = Math.max(J.JNeck.limit!.min.x + 0.005, n - 0.35 * mem.back); applyBase(c, rig); c[CH.headPitch] = p; c[CH.neckPitch] = n; }
  const B = J.JBody.node as THREE.Object3D, C = J.JChest.node as THREE.Object3D; B.updateMatrix(); C.updateMatrix(); mem.chest.multiplyMatrices(B.matrix, C.matrix); mem.chestQ.copy(B.quaternion).multiply(C.quaternion); mem.body = body;
  { const N = J.JNeck.node as THREE.Object3D, H = J.JHead.node as THREE.Object3D; N.updateMatrix(); H.updateMatrix(); mem.headM.multiplyMatrices(mem.chest, N.matrix).multiply(H.matrix); }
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
  freeThing.short = 0; for (let k = 0; k < 4; k++) { fit(body); round(); } wrists(body); fit(body); round(); fit(body); if (struck) { struck = false; if (freeThing.on) { blows.push(freeThing.short); if (blows.length > 400) blows.shift(); } }
}
/** The sole at its place in the root's frame, turned about the ball of the foot as the heel comes up. */
function legOwn(c: Chan, s: S1, body: Body, B: THREE.Object3D) {
  const L = body.legs.find((q) => q.spec.name === (s > 0 ? 'l' : 'r')) as Limb | undefined; if (!L?.bones || !L.end || !L.lo) return; const l = leg(s), yaw = c[l + 3], heel = c[l + 4], ball = 0.06, sp = L.markP;
  _fq.copy(euler(0, yaw, 0)); _t.set(-sp.x, 0, ball - sp.z).applyQuaternion(_fq); _t.x += c[l]; _t.y += c[l + 1]; _t.z += c[l + 2]; _fq.copy(euler(heel, yaw, 0)); _t2.set(0, sp.y, ball).applyQuaternion(_fq); _t.sub(_t2);
  _bq.copy(B.quaternion).invert(); _t.sub(B.position).applyQuaternion(_bq); _pole.set(Math.sin(yaw) * 0.9, c[l + 4] > 0.6 ? 0 : 0.5, 1).applyQuaternion(_bq); twoBone(L.up, L.lo, L.bones, _t, _pole);
  L.end.quaternion.copy(_q.copy(L.up.quaternion).multiply(L.lo.quaternion)).invert().multiply(_bq).multiply(_fq).multiply(_q2.copy(L.restUp).multiply(L.restLo).multiply(L.restEnd));
}
