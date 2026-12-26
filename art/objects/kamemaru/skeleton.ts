// The joints and markers of kamemaru.glb without its skin, for sums in Node: the same tree, places, turns, limits.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
export function skeleton(file = new URL('../../../public/models/kamemaru.glb', import.meta.url)): THREE.Group {
  const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), root = new THREE.Group();
  const make = (i: number): THREE.Object3D => { const n = j.nodes[i], o = new THREE.Object3D(); o.name = n.name ?? ''; if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale && n.mesh === undefined) o.scale.fromArray(n.scale); o.userData = n.extras ?? {}; for (const c of n.children ?? []) o.add(make(c)); return o; };
  for (const i of j.scenes[j.scene ?? 0].nodes) root.add(make(i)); root.updateMatrixWorld(true); return root;
}
