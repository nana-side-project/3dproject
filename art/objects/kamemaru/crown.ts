// How high his crown goes in each of his signs, over where it is at rest (the design asks for 20 cm), and how near the snout comes to the sand.
import * as THREE from 'three';
import { skeleton } from './skeleton';
import { rigOf } from '../../../src/robots/acting/rig';
import { Actor } from '../../../src/robots/acting/actor';
import { plainParts } from '../../../src/robots/acting/plain';
import { kame } from '../../../src/robots/acting/kamemaru';
import { World } from '../../../scripts/fixtures/acting/shared';
import { scenes } from '../../../scripts/fixtures/acting/kamemaru';
for (const sc of scenes) { if (sc.sea !== undefined && sc.name !== 'graze') continue; const w = new World(sc), b = rigOf(skeleton(), 'kame'), a = new Actor(kame, b, w.host, plainParts(kame, b, w.host)), p = new THREE.Vector3(); let hi = 0, lo = 9, bl = 9; while (!w.done) { w.step(1 / 60); a.update(w.snap); const s = w.snap; if (s.now < 1) continue; b.root.updateMatrixWorld(true); const g = w.host.ground(s.x, s.z); hi = Math.max(hi, b.root.getObjectByName('at_crown')!.getWorldPosition(p).y - g); b.root.getObjectByName('JHead')!.getWorldPosition(p); lo = Math.min(lo, p.y - w.host.ground(p.x, p.z)); b.root.getObjectByName('at_belly')!.getWorldPosition(p); bl = Math.min(bl, p.y - g); } console.log(`${sc.name.padEnd(14)} crown up to ${(100 * hi).toFixed(1)} cm (${(100 * hi - 37.8).toFixed(1)} over rest)  head's middle down to ${(100 * lo).toFixed(1)}  belly down to ${(100 * bl).toFixed(1)}`); }
