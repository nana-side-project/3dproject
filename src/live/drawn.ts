// ?film=1: what is drawn of a resident, as a few boxes: its body by the blocks its rig was made from (robots/acting/rig.ts), and what it has in
// hand or works on. The lens asks them whether a hand can be seen past the belly, the log and the head (lens2.ts). Only read.
import * as THREE from 'three';
import { SPEC } from '../robots/acting/rig';
import type { V } from './shots';

/** A box: its middle, and from there to three of its faces. what: the joint it hangs on, or 'thing'. */
export interface Box { c: V; x: V; y: V; z: V; what: string }
const _p = new THREE.Vector3(), B = new THREE.Box3(), v = (p: THREE.Vector3): V => ({ x: p.x, y: p.y, z: p.z });
function box(m: THREE.Matrix4, at: readonly number[], size: readonly number[], what: string): Box {
  const e = m.elements, a = (i: number, h: number): V => ({ x: e[i] * h, y: e[i + 1] * h, z: e[i + 2] * h });
  return { c: v(_p.set(at[0], at[1], at[2]).applyMatrix4(m)), x: a(0, size[0] / 2), y: a(4, size[1] / 2), z: a(8, size[2] / 2), what };
}
/** What stands there built (posts, beams, boards as they are drawn; not cords and bindings), each a box. */
export function boxesIn(l: readonly THREE.Object3D[]): Box[] {
  const out: Box[] = []; for (const o of l) { let n: THREE.Object3D | null = o; while (n?.visible) n = n.parent; if (n) continue; o.updateWorldMatrix(true, true); o.traverse((q) => { const g = (q as THREE.Mesh).geometry; if (!q.visible || !g?.attributes?.position || (q as THREE.InstancedMesh).isInstancedMesh) return; if (!g.boundingBox) g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()), s = g.boundingBox!.getSize(new THREE.Vector3()), k = box(q.matrixWorld, c.toArray(), s.toArray(), 'built'), L = [k.x, k.y, k.z].map((e) => 2 * Math.hypot(e.x, e.y, e.z)).sort((a, b) => a - b); if (L[2] > 0.5 && L[1] > 0.04 && L[2] < 9 && !(L[0] > 1.2)) out.push(k); }); }
  return out;
}
/** A leg or an arm: from joint to joint, as thick as it is drawn, or nearly. */
function limb(a: V, b: V, w: number, what: string): Box {
  const d = { x: (b.x - a.x) / 2, y: (b.y - a.y) / 2, z: (b.z - a.z) / 2 }, l = Math.hypot(d.x, d.z), ex = l > 1e-4 ? { x: d.z / l * w, y: 0, z: -d.x / l * w } : { x: w, y: 0, z: 0 }, L = Math.hypot(l, d.y) || 1e-3;
  return { c: { x: a.x + d.x, y: a.y + d.y, z: a.z + d.z }, x: ex, y: d, z: { x: (d.y * ex.z - d.z * ex.y) / L, y: (d.z * ex.x - d.x * ex.z) / L, z: (d.x * ex.y - d.y * ex.x) / L }, what };
}
/** (actor: acting's own, robots/acting/actor.ts) */
export function boxesOf(id: string, actor: any): Box[] {
  const S = SPEC[id as keyof typeof SPEC], out: Box[] = [], J = actor?.body?.joints; if (!S || !J) return out;
  for (const b of S.blocks) { const n = J[b.on]?.node as THREE.Object3D | undefined; if (n) { n.updateWorldMatrix(true, false); out.push(box(n.matrixWorld, b.at, b.size, b.on)); } }
  const at = (n: string) => { const o = J[n]?.node as THREE.Object3D | undefined; return o ? v(o.getWorldPosition(_p)) : null; }, limbs = new Set<string>();
  for (const l of [...S.legs, ...S.arms]) { if (limbs.has(l.up)) continue; limbs.add(l.up); const a = at(l.up), b = l.lo ? at(l.lo) : null, c = l.end ? at(l.end) : null, w = id === 'dot' ? 0.05 : 0.06; if (a && b) out.push(limb(a, b, w, l.up)); if (b && c) out.push(limb(b, c, w, l.lo)); }
  actor.parts?.props?.each?.((t: any) => { const m = t.mesh as THREE.Object3D | null; if (!m || !t.node.visible) return; m.updateWorldMatrix(true, false);
    m.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g?.attributes?.position || (o !== m && !o.visible) || out.length > 40) return; if (!g.boundingBox) g.computeBoundingBox(); B.copy(g.boundingBox!); o.updateWorldMatrix(true, false); const c = B.getCenter(new THREE.Vector3()), s = B.getSize(new THREE.Vector3()); out.push(box(o.matrixWorld, c.toArray(), s.toArray(), 'thing')); }); });
  return out;
}
/** Whether the line a → b goes through it, but for its last `spare` m. */
export const hits = (k: Box, a: V, b: V, spare = 0) => enters(k, a, b, spare) >= 0;
/** How far along a → b (0..1) the line comes into it; −1: not at all. */
export function enters(k: Box, a: V, b: V, spare = 0): number {
  const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); let t0 = 0, t1 = 1 - spare / Math.max(L, spare + 1e-3);
  for (const n of [k.x, k.y, k.z]) {
    const q = n.x * n.x + n.y * n.y + n.z * n.z || 1e-9, o = ((a.x - k.c.x) * n.x + (a.y - k.c.y) * n.y + (a.z - k.c.z) * n.z) / q, d = ((b.x - a.x) * n.x + (b.y - a.y) * n.y + (b.z - a.z) * n.z) / q;
    if (Math.abs(d) < 1e-9) { if (Math.abs(o) > 1) return -1; continue; } const p = (-1 - o) / d, r = (1 - o) / d; t0 = Math.max(t0, Math.min(p, r)); t1 = Math.min(t1, Math.max(p, r)); if (t0 >= t1) return -1;
  }
  return t0;
}
