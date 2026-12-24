// A turn, moment by moment: how far round he is, which flippers are down, where each blade lies seen from its shoulder, the bends.
//   npx tsx --import ./scripts/node-assets.mjs art/objects/kamemaru/turning.ts [part of a scene's name] [from] [to] [every s]
import * as THREE from 'three';
import { skeleton } from './skeleton';
import { rigOf } from '../../../src/robots/acting/rig';
import { Actor } from '../../../src/robots/acting/actor';
import { plainParts } from '../../../src/robots/acting/plain';
import { kame, missed, planted } from '../../../src/robots/acting/kamemaru';
import { World, sharedScenes } from '../../../scripts/fixtures/acting/shared';
import { scenes } from '../../../scripts/fixtures/acting/kamemaru';
const [name = 'turning', t0 = '0', t1 = '6', every = '0.1'] = process.argv.slice(2), sc = [...scenes, ...sharedScenes('kame')].find((q) => q.name === name || q.name.includes(name))!, w = new World(sc), b = rigOf(skeleton(), 'kame'), a = new Actor(kame, b, w.host, plainParts(kame, b, w.host)), S = new THREE.Vector3(), e = new THREE.Euler(); let next = +t0; console.log(sc.name);
while (!w.done && w.snap.now < +t1) {
  w.step(1 / 60); a.update(w.snap); const s = w.snap; if (s.now < next) continue; next += +every; b.root.updateMatrixWorld(true); const h = a.stance.head, c = Math.cos(h), q = Math.sin(h);
  const one = (i: number) => { const f = a.planter.feet[i], P = b.node(i ? 'at_sole_fr' : 'at_sole_fl').getWorldPosition(new THREE.Vector3()), t = i ? 'R' : 'L'; b.node('JFront' + t).getWorldPosition(S); const dx = P.x - S.x, dz = P.z - S.z, y = (n: string) => e.setFromQuaternion(b.node(n).quaternion, 'YXZ').y.toFixed(2); return `${planted[i] ? '_' : f.down ? '~' : '^'}${f.timed ? 't' : ' '} out ${((dx * c - dz * q) * (i ? -1 : 1)).toFixed(2)} fwd ${(dx * q + dz * c).toFixed(2)} sh ${y('JFront' + t)} wr ${y('JWrist' + t)} miss ${(missed[i] * 100).toFixed(1)}`; };
  console.log(`${s.now.toFixed(2)} ${s.arrived ? "at " + s.t.toFixed(2) : "going"} v ${s.speed.toFixed(2)} head ${(h - s.head).toFixed(2)} turn ${a.stance.turn.toFixed(2)} ph ${a.planter.phase.toFixed(2)} k ${a.planter.k.toFixed(2)} | ${one(0)} | ${one(1)}`);
}
