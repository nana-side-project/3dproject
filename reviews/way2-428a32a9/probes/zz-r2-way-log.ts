import './node-land';
import * as THREE from 'three';
import { R } from './zz-rv-way-setup';
const G = R.pierHost.G; R.update(1, Date.now(), new THREE.Vector3(0, 50, 0));
for (const id of ['kame', 'dot', 'rakko', 'lantern']) { const r = R.list.find((q: any) => q.id === id); const bx = new THREE.Box3(), sz = new THREE.Vector3(); r.model.root.position.set(0,0,0); r.model.root.rotation.set(0,0,0); r.model.root.updateMatrixWorld(true); r.model.root.traverseVisible((o: any) => { if (o.isMesh && o !== r.beam && o !== r.held && o.material?.blending !== THREE.AdditiveBlending) bx.expandByObject(o, true); }); bx.getSize(sz); const b = { r: Math.max(0.15, (sz.x + sz.z) / 2 * 0.425), y0: 0, y1: sz.y, step: sz.y * (r.sp.living ? 0.25 : 0.33) };
  console.log(id, 'body r', b.r.toFixed(2), 'step', b.step.toFixed(3)); for (const x of [261.7, 262.3]) console.log(' x', x, Array.from({ length: 16 }, (_, k) => 35.4 - k * 0.1).map((z) => z.toFixed(1) + (R.solids.hit(x, z, b, G(x, z)) ? '#' : '.') + G(x, z).toFixed(2)).join(' ')); }
// how many driftwood logs have a thin band like this for Kame: walked straight across every log, both ways: blocked somewhere along but stood on it is free
process.exit(0);
