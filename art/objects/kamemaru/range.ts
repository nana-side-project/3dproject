// How far each of his joints really turns over his scenes, beside its limits, and where it is worst.
//   npx tsx --import ./scripts/node-assets.mjs art/objects/kamemaru/range.ts [JFront|JWrist|…]
import * as THREE from 'three';
import { skeleton } from './skeleton';
import { rigOf } from '../../../src/robots/acting/rig';
import { Actor } from '../../../src/robots/acting/actor';
import { plainParts } from '../../../src/robots/acting/plain';
import { kame } from '../../../src/robots/acting/kamemaru';
import { World, sharedScenes } from '../../../scripts/fixtures/acting/shared';
import { scenes } from '../../../scripts/fixtures/acting/kamemaru';
const want = process.argv[2] ?? '', X = ['x', 'y', 'z'] as const, R = new Map<string, { lo: number[]; hi: number[]; at: string[]; min: any; max: any }>(), e = new THREE.Euler();
for (const sc of [...sharedScenes('kame').filter((_, i) => i % 3 === 0), ...scenes]) {
  const w = new World(sc), b = rigOf(skeleton(), 'kame'), a = new Actor(kame, b, w.host, plainParts(kame, b, w.host)); let k = 0;
  while (!w.done) { w.step(1 / 60); a.update(w.snap); if (k++ % 3) continue; for (const j of Object.values(b.joints)) { const n = j.node as THREE.Object3D, name = j.name, l = j.limit; if (!l || !name.includes(want)) continue; e.setFromQuaternion(n.quaternion, 'YXZ'); let r = R.get(name); if (!r) R.set(name, r = { lo: [9, 9, 9], hi: [-9, -9, -9], at: ['', '', '', '', '', ''], min: l.min, max: l.max }); X.forEach((x, i) => { if (e[x] < r!.lo[i]) { r!.lo[i] = e[x]; r!.at[i] = `${sc.name} ${w.snap.now.toFixed(1)}`; } if (e[x] > r!.hi[i]) { r!.hi[i] = e[x]; r!.at[i + 3] = `${sc.name} ${w.snap.now.toFixed(1)}`; } }); } }
}
for (const [n, r] of R) X.forEach((x, i) => { const lo = r.lo[i] < r.min[x] - 0.02, hi = r.hi[i] > r.max[x] + 0.02; if (want || lo || hi) console.log(`${n}.${x}  ${r.lo[i].toFixed(2)} .. ${r.hi[i].toFixed(2)}  limits ${r.min[x].toFixed(2)} .. ${r.max[x].toFixed(2)}${lo ? '  LOW at ' + r.at[i] : ''}${hi ? '  HIGH at ' + r.at[i + 3] : ''}`); });
