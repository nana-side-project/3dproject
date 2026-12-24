// Does a head shake? Runs every fixture scene of a resident and counts the updates in which head or neck turns back on itself by more than a degree each way.
//   node --import tsx --import ./scripts/node-assets.mjs tools/lab/acting/shake-probe.ts dot|lantern|rakko|kame [scene]
import * as THREE from 'three';
import { rigOf } from '../../../src/robots/acting/rig';
import { jointsOf } from '../../../scripts/fixtures/acting/joints';
import { Actor } from '../../../src/robots/acting/actor';
import { makeParts } from '../../../src/robots/acting/parts';
import { quietly } from '../../../src/render/model-file';
import { World, type Scene } from '../../../scripts/fixtures/acting/shared';
const id = process.argv[2] ?? 'rakko', file = await import(`../../../scripts/fixtures/acting/${id === 'kame' ? 'kamemaru' : id}.ts`), mod = await import(`../../../src/robots/acting/${id === 'kame' ? 'kamemaru' : id}.ts`), ch = mod[id] ?? mod.kamemaru ?? Object.values(mod).find((v: any) => v?.id === id && v.apply);
const list = (file.scenes as Scene[]).filter((x) => !process.argv[3] || x.name === process.argv[3]), out: [number, string][] = []; let all = 0, end = Date.now() + 50000, ran = 0;
for (const sc of list) {
  if (Date.now() > end) break; ran++; const w = new World(sc), { body, actor } = quietly(() => { const body = rigOf(jointsOf(id as never), id as never); return { body, actor: new Actor(ch, body, w.host, makeParts(ch, body, w.host)) }; }), s = w.snap, J = ['JNeck', 'JHead'].map((n) => body.joints[n]?.node as THREE.Object3D).filter(Boolean), was = J.map(() => new THREE.Quaternion()), turn = J.map(() => new THREE.Vector3()); let n = 0, worst = 0, at = 0, f = 0;
  while (!w.done && s.now < 45) { w.step(1 / 60); if (w.done) break; actor.update(s); J.forEach((j, i) => { const d = was[i].clone().invert().multiply(j.quaternion), sg = d.w < 0 ? -1 : 1, v = new THREE.Vector3(d.x, d.y, d.z).multiplyScalar(2 * 57.3 * sg); if (f > 5 && v.length() > 1 && turn[i].length() > 1 && v.dot(turn[i]) < 0) { n++; if (v.length() > worst) { worst = v.length(); at = s.now; } } turn[i].copy(v); was[i].copy(j.quaternion); }); f++; }
  all += n; if (n) out.push([n, `${sc.name}: ${n} (${worst.toFixed(1)} deg @${at.toFixed(1)})`]);
}
console.log(id, `${ran}/${list.length} scenes,`, all, 'reversals;', out.sort((a, b) => b[0] - a[0]).slice(0, 8).map((x) => x[1]).join(' · '));
