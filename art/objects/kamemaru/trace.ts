// What the numbers of the crawl are, over one walk: by tenths of the stride how far the planted blades slide, stay short, how fast the joints turn, how high the belly is.
//   npx tsx --import ./scripts/node-assets.mjs art/objects/kamemaru/trace.ts [scene] [from] [to]
import * as THREE from 'three';
import { skeleton } from './skeleton';
import { rigOf } from '../../../src/robots/acting/rig';
import { Actor } from '../../../src/robots/acting/actor';
import { plainParts } from '../../../src/robots/acting/plain';
import { kame, missed } from '../../../src/robots/acting/kamemaru';
import { World } from '../../../scripts/fixtures/acting/shared';
import { scenes } from '../../../scripts/fixtures/acting/kamemaru';
const [name = 'crawl', t0 = '3', t1 = '9'] = process.argv.slice(2), sc = scenes.find((q) => q.name === name)!, w = new World(sc), b = rigOf(skeleton(), 'kame'), a = new Actor(kame, b, w.host, plainParts(kame, b, w.host)), J = Object.values(b.joints).map((j) => ({ n: j.node as THREE.Object3D, q: new THREE.Quaternion(), name: j.name }));
const rows = Array.from({ length: 10 }, () => ({ n: 0, slide: 0, short: 0, belly: 9, bellyHi: 0, speed: 0, back: 0, sp: {} as Record<string, number>, sole: 0 })), p = new THREE.Vector3(), held: (THREE.Vector3 | null)[] = [null, null], last = new THREE.Vector3(), top = b.node('JBody'), bel = b.node('at_belly'); const ang: Record<string, number[]> = {};
while (!w.done && w.snap.now < +t1) {
  w.step(1 / 60); a.update(w.snap); b.root.updateMatrixWorld(true); const s = w.snap, r = rows[Math.floor(a.planter.phase * 10) % 10], on = s.now > +t0;
  for (const i of [0, 1]) { const f = a.planter.feet[i]; b.node(i ? 'at_sole_fr' : 'at_sole_fl').getWorldPosition(p); if (f.down) { held[i] ??= p.clone(); if (on) { r.slide = Math.max(r.slide, Math.hypot(p.x - held[i]!.x, p.z - held[i]!.z)); r.short = Math.max(r.short, missed[i]); r.sole = Math.max(r.sole, Math.abs(p.y - w.host.ground(p.x, p.z))); } } else held[i] = null; }
  for (const j of J) { const v = j.n.quaternion.angleTo(j.q) * 60; j.q.copy(j.n.quaternion); if (on && v > 2.5) r.sp[j.name] = Math.max(r.sp[j.name] ?? 0, +v.toFixed(1)); const e = new THREE.Euler().setFromQuaternion(j.n.quaternion, 'YXZ'); if (on && /Front|Wrist|Tip|Back/.test(j.name)) { const g = ang[j.name] ??= [9, -9, 9, -9, 9, -9]; [e.x, e.y, e.z].forEach((v, k) => { g[2 * k] = Math.min(g[2 * k], +v.toFixed(2)); g[2 * k + 1] = Math.max(g[2 * k + 1], +v.toFixed(2)); }); } }
  top.getWorldPosition(p); if (on) { const v = p.distanceTo(last) * 60; r.n++; r.speed += v; bel.getWorldPosition(p); const h = p.y - w.host.ground(p.x, p.z); r.belly = Math.min(r.belly, h); r.bellyHi = Math.max(r.bellyHi, h); } top.getWorldPosition(last);
}
rows.forEach((r, i) => console.log(`${i / 10}  slide ${(r.slide * 100).toFixed(1)} cm  short ${(r.short * 100).toFixed(1)}  sole ${(r.sole * 100).toFixed(1)}  belly ${(r.belly * 100).toFixed(1)}..${(r.bellyHi * 100).toFixed(1)} cm  shell ${(r.speed / Math.max(1, r.n)).toFixed(2)} m/s  ${JSON.stringify(r.sp)}`)); console.log(JSON.stringify(ang));
