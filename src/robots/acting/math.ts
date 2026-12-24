// The sums of the acting layer (docs/proposals/look-acting/craft-test.mjs, craft.md 5): springs that come out the same at
// any rate, a fading difference, smooth chance of its own, and limbs of two bones. Nothing here makes an object while
// running, and nothing draws from Math.random.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a || 1e-9)); return t * t * (3 - 2 * t); };
/** The same with no jerk at its ends (what hands and feet travel by). */
export const sm5 = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a || 1e-9)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A number 0..1 fixed for (seed, n): as models.ts:21. */
export const hk = (seed: number, n: number) => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
/** Smooth noise -1..1 along x. */
export const noise = (x: number, seed: number) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return (hk(seed, i) + (hk(seed, i + 1) - hk(seed, i)) * u) * 2 - 1; };

export interface Spring { x: number; v: number }
/** An even spring (no overshoot), exact: half: seconds to about half the way. */
export const spring = (s: Spring, goal: number, half: number, dt: number) => {
  const y = 2 * 0.6931472 / half, j0 = s.x - goal, j1 = s.v + j0 * y, e = Math.exp(-y * dt);
  s.x = e * (j0 + j1 * dt) + goal; s.v = e * (s.v - j1 * y * dt); return s.x;
};
/** A bouncy one, exact: f swings a second, z damping below 1 (.45 goes 20% too far, once). */
export const bouncy = (s: Spring, goal: number, f: number, z: number, dt: number) => {
  const w = TAU * f, wd = w * Math.sqrt(1 - z * z), a = s.x - goal, b = (s.v + z * w * a) / wd, e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), q = Math.sin(wd * dt), x = e * (a * c + b * q);
  s.v = -z * w * x + e * wd * (b * c - a * q); s.x = goal + x; return s.x;
};

/** A list of even springs in two arrays (one a channel), and the difference that fades when an act changes. */
export class Fade {
  readonly d: Float32Array; readonly v: Float32Array; private y = 20;
  constructor(readonly n: number) { this.d = new Float32Array(n); this.v = new Float32Array(n); }
  /** Goals jump from `was` (moving at `vel`) to `now`: keep the difference, to die out within about `secs`. */
  take(was: ArrayLike<number>, vel: ArrayLike<number> | null, now: ArrayLike<number>, secs: number) {
    this.y = 6.6 / Math.max(0.02, secs);   // (99% gone after secs)
    for (let i = 0; i < this.n; i++) { this.d[i] = was[i] - now[i]; this.v[i] = vel ? vel[i] : 0; }
  }
  step(dt: number) { const y = this.y, e = Math.exp(-y * dt); for (let i = 0; i < this.n; i++) { const j0 = this.d[i], j1 = this.v[i] + j0 * y; this.d[i] = e * (j0 + j1 * dt); this.v[i] = e * (this.v[i] - j1 * y * dt); } }
  clear() { this.d.fill(0); this.v.fill(0); }
}

/* ---------- limbs ---------- */
const D = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qf = new THREE.Quaternion(), m4 = new THREE.Matrix4();
/** The turn whose y runs along dir and whose z leans to `side`. */
export const frameOf = (q: THREE.Quaternion, dir: THREE.Vector3, side: THREE.Vector3) => {
  Y.copy(dir).normalize(); X.crossVectors(Y, side);
  if (X.lengthSq() < 1e-10) X.set(1, 0, 0).addScaledVector(Y, -Y.x); if (X.lengthSq() < 1e-10) X.set(0, 0, 1);
  X.normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
};
/** Two bones at rest: their vectors (hip to knee, knee to ankle), and the inverse of the turns they lie in. */
export interface Bones { a: THREE.Vector3; b: THREE.Vector3; qa: THREE.Quaternion; qb: THREE.Quaternion; la: number; lb: number }
/** poleA, poleB: where the joint between them points, each in the frame of its own bone as it lies at rest. */
export const bonesOf = (a: THREE.Vector3, b: THREE.Vector3, poleA: THREE.Vector3, poleB = poleA): Bones => ({ a: a.clone(), b: b.clone(), qa: frameOf(new THREE.Quaternion(), a, poleA).invert(), qb: frameOf(new THREE.Quaternion(), b, poleB).invert(), la: a.length(), lb: b.length() });
const H = new THREE.Vector3();
const about = (q: THREE.Quaternion, dir: THREE.Vector3) => { Y.copy(dir).normalize(); Z.crossVectors(H, Y); q.setFromRotationMatrix(m4.makeBasis(H, Y, Z)); };
export const SOFT = 0.06;
/** Turns `up` and `lo` so that the end of the second bone is at `target`, the joint between them toward `pole`; both in the
 *  frame of up's parent. The pole is fixed on the body, never taken from the last pose. The last 6% of the reach is eased.
 *  Returns how far short it stays (m). `rest`: the rest turns of the two joints. */
export function twoBone(up: THREE.Object3D, lo: THREE.Object3D, R: Bones, target: THREE.Vector3, pole: THREE.Vector3): number {
  const { la, lb } = R; D.subVectors(target, up.position);
  const want = D.length(), full = la + lb, soft = SOFT * full, h = full - soft;
  let d = want > h ? h + soft * (1 - Math.exp(-(want - h) / soft)) : want; d = Math.max(Math.abs(la - lb) + 1e-3, Math.min(full - 1e-4, d));
  if (want < 1e-6) D.set(0, -1, 0); else D.multiplyScalar(1 / want);
  const x = (la * la - lb * lb + d * d) / (2 * d), r = Math.sqrt(Math.max(0, la * la - x * x));
  P.copy(pole).addScaledVector(D, -pole.dot(D)); if (P.lengthSq() < 1e-8) P.set(0, 0, 1).addScaledVector(D, -D.z); P.normalize();
  M.copy(D).multiplyScalar(x).addScaledVector(P, r);
  // (both bones turned about the one hinge, D x P: a thigh that swings above level does not roll over)
  H.crossVectors(D, P); about(qf, M); q0.copy(qf).multiply(R.qa); up.quaternion.copy(q0);
  B.copy(D).multiplyScalar(d).sub(M); about(qf, B); q1.copy(qf).multiply(R.qb); lo.quaternion.copy(q0).invert().multiply(q1);
  return Math.max(0, want - d);
}
/** The longest reach that is met exactly (beyond it the end is eased short). */
export const exact = (R: Bones) => (R.la + R.lb) * (1 - SOFT);
/** A chain of joints each turned a share of the way (a soft spine, a long neck): shares add to 1. */
export function chain(js: readonly THREE.Object3D[], rest: readonly THREE.Quaternion[], shares: readonly number[], pitch: number, yaw: number, roll: number) {
  for (let i = 0; i < js.length; i++) js[i].quaternion.copy(rest[i]).multiply(euler(pitch * shares[i], yaw * shares[i], roll * shares[i]));
}
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion();
/** Yaw, then pitch, then roll, as one turn (a shared one: copy or multiply it at once). */
export const euler = (pitch: number, yaw: number, roll: number) => _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));
