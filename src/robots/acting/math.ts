// Springs, noise, dice of its own and the two-bone reach, from docs/proposals/look-acting/craft-test.mjs.
// (S-a's file. This copy stands in until the contract push on look/acting-ground: on a merge theirs is the one to keep.)
import * as THREE from 'three';
export const hk = (k: number, n: number) => { const x = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
export const noise = (x: number, s: number) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return (hk(s, i) + (hk(s, i + 1) - hk(s, i)) * u) * 2 - 1; };
export interface Spring { x: number; v: number }
export const spring = (s: Spring, goal: number, half: number, dt: number) => { const y = 2 * 0.6931472 / half, j0 = s.x - goal, j1 = s.v + j0 * y, e = Math.exp(-y * dt); s.x = e * (j0 + j1 * dt) + goal; s.v = e * (s.v - j1 * y * dt); return s.x; };
export const bouncy = (s: Spring, goal: number, f: number, z: number, dt: number) => { const w = 6.2831853 * f, wd = w * Math.sqrt(1 - z * z), a = s.x - goal, b = (s.v + z * w * a) / wd, e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), q = Math.sin(wd * dt), x = e * (a * c + b * q); s.v = -z * w * x + e * wd * (b * c - a * q); s.x = goal + x; return s.x; };
const B = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qf = new THREE.Quaternion(), m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
export const frameOf = (q: THREE.Quaternion, dir: THREE.Vector3, pole: THREE.Vector3) => { Y.copy(dir).normalize(); X.crossVectors(Y, pole).normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(m.makeBasis(X, Y, Z)); };
export interface LimbRest { a: THREE.Vector3; b: THREE.Vector3; qa: THREE.Quaternion; qb: THREE.Quaternion }
export const restOf = (a: THREE.Vector3, b: THREE.Vector3, pole: THREE.Vector3): LimbRest => ({ a, b, qa: frameOf(new THREE.Quaternion(), a, pole).clone().invert(), qb: frameOf(new THREE.Quaternion(), b, pole).clone().invert() });
/** Two bones to a target (both in the frame of up's parent). Returns by how much it falls short. */
export function twoBone(up: THREE.Object3D, lo: THREE.Object3D, rest: LimbRest, target: THREE.Vector3, pole: THREE.Vector3) {
  const la = rest.a.length(), lb = rest.b.length(); D.subVectors(target, up.position);
  const want = D.length(), full = la + lb, soft = 0.06 * full, h = full - soft;
  let d = want > h ? h + soft * (1 - Math.exp(-(want - h) / soft)) : want; d = Math.max(Math.abs(la - lb) + 1e-3, Math.min(full - 1e-3, d));
  D.normalize(); const x = (la * la - lb * lb + d * d) / (2 * d), r = Math.sqrt(Math.max(0, la * la - x * x));
  P.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
  M.copy(D).multiplyScalar(x).addScaledVector(P, r);
  frameOf(qf, M, P); q0.copy(qf).multiply(rest.qa); up.quaternion.copy(q0);
  B.copy(D).multiplyScalar(d).sub(M); frameOf(qf, B, P); q1.copy(qf).multiply(rest.qb); lo.quaternion.copy(q0).invert().multiply(q1);
  return want - d;
}
