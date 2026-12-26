// The thing he finds and shelves, as numbers: where it is, how it moves, how far the snout is from it, whether it is inside him.
import * as THREE from 'three';
import { skeleton } from './skeleton';
import { rigOf } from '../../../src/robots/acting/rig';
import { Actor } from '../../../src/robots/acting/actor';
import { plainParts } from '../../../src/robots/acting/plain';
import { kame, thingAt, FIND_R } from '../../../src/robots/acting/kamemaru';
import { World } from '../../../scripts/fixtures/acting/shared';
import { scenes } from '../../../scripts/fixtures/acting/kamemaru';
for (const name of ['find', 'find bean', 'shelve']) {
  const sc = scenes.find((q) => q.name === name)!, w = new World(sc), b = rigOf(skeleton(), 'kame'), a = new Actor(kame, b, w.host, plainParts(kame, b, w.host)), o = new THREE.Vector3(), l = new THREE.Vector3(), n = new THREE.Vector3(), h = new THREE.Vector3(); if ((sc.steps[0].set as any)?.holding) (w as any).holding = 'drift';
  let next = 0, v0 = 0, worst = 0, at = 0; const r = FIND_R[(sc.steps.find((q) => q.set?.findKind !== undefined)!.set!).findKind!];
  while (!w.done) { w.step(1 / 60); a.update(w.snap); b.root.updateMatrixWorld(true); const s = w.snap; if (!thingAt(b, s, a.work, w.host, o)) { v0 = 0; l.set(0, 0, 0); continue; } const v = l.lengthSq() ? o.distanceTo(l) * 60 : 0, acc = Math.abs(v - v0) * 60; if (s.arrived && acc > worst) { worst = acc; at = s.t; } l.copy(o); v0 = v;
    if (s.arrived && s.t >= next) { next = s.t + 0.25; b.node('at_nose').getWorldPosition(n); b.node('JHead').getWorldPosition(h); console.log(`${name} ${s.t.toFixed(2)}  z ${o.z.toFixed(3)} y ${o.y.toFixed(3)}  ${v.toFixed(2)} m/s  snout ${(100 * (n.distanceTo(o) - r)).toFixed(1)} cm  head ${(100 * (h.distanceTo(o) - r - 0.128)).toFixed(1)} cm`); } }
  console.log(name, 'hardest knock', worst.toFixed(1), 'm/s2 at', at.toFixed(2), 's');
}
