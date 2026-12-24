// The joints of a new body as its model file has them (places, turns, limits), without its skin: what the checks move, so that
// they judge the body that is drawn and not the figure of sticks. A body with no file yet falls back to the sticks.
import * as THREE from 'three';
import fs from 'node:fs';
import { stickBody } from '../../../src/robots/acting/rig';
import type { Id } from '../../../src/robots/acting/types';

const FILE: Record<Id, string> = { dot: 'dot', lantern: 'lantern', rakko: 'rakko', kame: 'kamemaru' }, read = new Map<Id, any>();
export function jointsOf(id: Id): THREE.Object3D {
  const f = new URL(`../../../public/models/${FILE[id]}.glb`, import.meta.url); if (process.env.STICKS || !fs.existsSync(f)) return stickBody(id);
  let j = read.get(id); if (!j) { const d = fs.readFileSync(f); read.set(id, j = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString())); }
  const make = (i: number): THREE.Object3D => {
    const n = j.nodes[i], o = new THREE.Object3D(); o.name = n.name ?? ''; o.userData = { ...n.extras };
    if (n.matrix) { o.matrix.fromArray(n.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); } if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale);
    for (const c of n.children ?? []) if (j.nodes[c].mesh === undefined || j.nodes[c].children) o.add(make(c)); return o;
  };
  const root = new THREE.Group(); for (const i of j.scenes[j.scene ?? 0].nodes) root.add(make(i)); return root;
}
