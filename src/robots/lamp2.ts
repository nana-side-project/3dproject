// Lantern's light on its walks by night, look 2 (render/look.ts): where the lamp is now, which way it shines, and what stands
// in its way there. The light itself is a sum in the shaders (render/fire2-light.ts cone2). The look only: today's four little
// lights (residents.ts uLights), which the crabs read, stay as they are.
import * as THREE from 'three';
import { C2_N, C2_R, F2U } from '../render/fire2-light';
import type { Solids } from './solids';

let among: Solids | null = null, last = -1e9; const at = new THREE.Vector3(), was = new THREE.Vector3(1e9, 0, 0);
type Post = { x: number; z: number; r: number; top: number; d: number }; let posts: Post[] = [];
/** What stands on the island (read only). */
export function lamp2Among(s: Solids) { among = s; posts = []; last = -1e9; }
/** Once a frame: the lamp hangs from `node`, looks along `head` (rad), k: how far it is lit. */
export function lamp2(node: THREE.Object3D, head: number, k: number) {
  const C = F2U.uF2C.value, D = F2U.uF2D.value; C.w = k > 0.02 ? k : 0; if (!C.w) return;
  node.getWorldPosition(at); const fx = Math.sin(head), fz = Math.cos(head), y = -0.20, l = Math.hypot(1, y);
  C.x = at.x + fx * 0.12; C.y = at.y; C.z = at.z + fz * 0.12; D.x = fx / l; D.y = y / l; D.z = fz / l;
  // (what stands round it: looked for anew as it goes; within reach and before it, the nearest first)
  const now = performance.now();
  if (among && (at.distanceTo(was) > 0.6 || now - last > 4000)) {
    was.copy(at); last = now; posts = [];
    // (a trunk's place on the list is as wide as a walker keeps from it: the wood itself is thinner)
    among.each(at.x, at.z, C2_R, (s) => { if (s.kind === 'fire' || s.y1 < at.y - 0.4 || s.y0 > at.y + 1.5) return; posts.push({ x: s.x, z: s.z, r: s.kind === 'trunk' ? Math.min(0.34, Math.max(0.10, 0.03 * (s.y1 - s.y0))) : Math.min(s.r, 0.6), top: s.y1, d: 0 }); });
  }
  let n = 0; const T = F2U.uF2T.value;
  for (const p of posts) { const x = p.x - C.x, z = p.z - C.z; p.d = Math.hypot(x, z); if (p.d < p.r + 0.05 || x * fx + z * fz < -p.r) p.d = 1e9; }
  posts.sort((a, b) => a.d - b.d); for (const p of posts) { if (n >= C2_N || p.d > C2_R) break; T[n++].set(p.x, p.z, p.r * Math.min(1, (C2_R - p.d) / 1.5), p.top); }   // (thinning out toward the end of its reach, so that none comes or goes at once)
  D.w = n;
}
