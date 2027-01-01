// Dot's big head and his own arms: no forearm, hand or finger goes into it or through its glass, whatever a job, a gesture or the
// way from one to the next asked for. Held to account by scripts/hands-head-check.ts, with the real skins.
import * as THREE from 'three';
import type { Body, Limb } from './rig';

/** The head in its joint's frame: a box with round corners (m), and how near the skin of an arm may come to it. */
const MID = [0, 0.149, 0.008], HALF = [0.262, 0.187, 0.153], ROUND = 0.06; export const AIR = 0.006;
/** Points along what may not go in, each with its thickness: in the frame of the forearm, the hand, the fingers, their tips, the thumb. */
const FORE: readonly (readonly number[])[] = [[0, -0.01, 0, 0.034], [0, -0.05, 0, 0.044], [0, -0.09, 0, 0.046], [0, -0.13, 0, 0.046], [0, -0.165, 0, 0.044]], HAND: readonly (readonly number[])[] = [[0, -0.005, 0, 0.027], [0, -0.035, 0, 0.027]];
const PARTS: readonly (readonly [string, readonly (readonly number[])[]])[] = [['JFingers', [[0, -0.01, 0.014, 0.014], [0, -0.01, -0.014, 0.014]]], ['JTips', [[-0.004, -0.02, 0.014, 0.014], [-0.004, -0.02, -0.014, 0.014], [-0.006, -0.044, 0.014, 0.014], [-0.006, -0.044, -0.014, 0.014]]], ['JThumb', [[-0.004, -0.012, 0.008, 0.014], [-0.004, -0.03, 0.03, 0.014]]]];
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _best = new THREE.Vector3(), _at = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion();

/** How far a ball at p (head's frame) with radius r is out of the head; n: the way out. */
function out(p: THREE.Vector3, r: number, n: THREE.Vector3): number {
  const x = p.x - MID[0], y = p.y - MID[1], z = p.z - MID[2], a = Math.abs(x) - HALF[0] + ROUND, b = Math.abs(y) - HALF[1] + ROUND, c = Math.abs(z) - HALF[2] + ROUND, m = Math.max(a, b, c);
  if (m <= 0) { n.set(a === m ? Math.sign(x) || 1 : 0, a !== m && b === m ? Math.sign(y) || -1 : 0, a !== m && b !== m ? Math.sign(z) || 1 : 0); return m - ROUND - r; }
  n.set(Math.max(a, 0) * (Math.sign(x) || 1), Math.max(b, 0) * (Math.sign(y) || 1), Math.max(c, 0) * (Math.sign(z) || 1)); const l = n.length(); n.divideScalar(l); return l - ROUND - r;
}
/** The point of an arm that is furthest in (as the joints' world places are now): how far (m, 0 none); where and which way out in _at and _best. */
function deepest(body: Body, L: Limb, side: string, inv: THREE.Matrix4): number {
  let most = 0; const sc = body.scale;
  const see = (o: THREE.Object3D, l: readonly (readonly number[])[]) => { _m.multiplyMatrices(inv, o.matrixWorld); for (const q of l) { _p.set(q[0], q[1], q[2]).applyMatrix4(_m); const d = (AIR - out(_p, q[3], _n)); if (d > most) { most = d; _best.copy(_n); _at.copy(_p); } } };
  see(L.lo!, FORE); see(L.end!, HAND); for (const [n, l] of PARTS) { const j = body.joints[n + side]; if (j) see(j.node as THREE.Object3D, l); } return most * sc;
}
const _inv = new THREE.Matrix4();
/** How deep his arms are in his head now (m). World places must be up to date. */
export function inHead(body: Body, i: number): number { _inv.copy((body.joints.JHead.node as THREE.Object3D).matrixWorld).invert(); return deepest(body, body.arms[i], i ? 'R' : 'L', _inv); }
/** The whole arm turned about its shoulder, by the least that brings it out. True if it had to be. */
export function keepOut(body: Body, i: number): boolean {
  const L = body.arms[i], H = body.joints.JHead.node as THREE.Object3D; if (!L.lo || !L.end) return false; _inv.copy(H.matrixWorld).invert(); let did = false;
  for (let k = 0; k < 14; k++) {
    const d = deepest(body, L, i ? 'R' : 'L', _inv); if (d < 2e-4) break; did = true;
    _at.applyMatrix4(H.matrixWorld); _best.transformDirection(H.matrixWorld); L.up.getWorldPosition(_s); _at.sub(_s); _n.crossVectors(_at, _best); const l = _n.length(); if (l < 0.03) { _n.crossVectors(_at, _s.set(0, 1, 0)); if (_n.lengthSq() < 1e-6) break; }
    _n.normalize(); _q.setFromAxisAngle(_n, Math.min(0.25, d / Math.max(0.06, l))); const par = L.up.parent!; par.getWorldQuaternion(_r); L.up.quaternion.premultiply(_r).premultiply(_q).premultiply(_r.invert()); L.up.updateMatrixWorld(true);
  }
  return did;
}
