// Rakko's walk upright and its way into the water and out, in numbers, without drawing.
//   node --import tsx --import ./scripts/node-assets.mjs tools/lab/acting/rakko-probe.ts [walk|shore|land] [-v] [--rate 60]
// Says the largest leaps (what a point does more in one update than in the one before, cm; what a joint turns, degrees), and how far soles slide.
import * as THREE from 'three';
import { rigOf } from '../../../src/robots/acting/rig';
import { jointsOf } from '../../../scripts/fixtures/acting/joints';
import { Actor } from '../../../src/robots/acting/actor';
import { makeParts } from '../../../src/robots/acting/parts';
import { rakko } from '../../../src/robots/acting/rakko';
import { quietly } from '../../../src/render/model-file';
import { World, type Scene } from '../../../scripts/fixtures/acting/shared';

const V = () => new THREE.Vector3(), cm = (x: number) => (x * 100).toFixed(1).padStart(6), a = process.argv, what = a[2]?.[0] === '-' ? 'walk' : a[2] ?? 'walk', loud = a.includes('-v'), rate = a.includes('--rate') ? +a[a.indexOf('--rate') + 1] : 60, SEA = 0.02;
const sand = (_x: number, z: number) => -Math.max(0, -z - 0.8) * 0.16;
const SC: Record<string, Scene> = {
  walk: { name: 'w', id: 'rakko', from: [0, 0, 0], steps: [{ stand: .3, holds: 'wood' }, { go: [0, 3] }, { stand: 1 }] },
  land: { name: 'l', id: 'rakko', from: [0, 0, 0], steps: [{ stand: .3 }, { go: [0, 3] }, { stand: 1 }] },
  shore: { name: 's', id: 'rakko', from: [0, 0, Math.PI], water: SEA, ground: sand, steps: [{ stand: .3 }, { go: [0, -6.2] }, { stand: 1 }, { go: [0, 0] }, { stand: 1.5 }] },
};
const w = new World(SC[what]), { body, actor } = quietly(() => { const body = rigOf(jointsOf('rakko'), 'rakko'); return { body, actor: new Actor(rakko, body, w.host, makeParts(rakko, body, w.host)) }; }), s = w.snap;
const pts: Record<string, THREE.Object3D> = { head: body.node('at_look')!, hips: body.node('JHip')!, pawL: body.node('at_paw_l')!, pawR: body.node('at_paw_r')! }, at: Record<string, THREE.Vector3[]> = {}, top: [number, string][] = [], turn: [number, string][] = [], slip: [number, string][] = [], Q: Record<string, THREE.Quaternion> = {}, sole = body.legs.map(() => null as THREE.Vector3 | null);
while (!w.done && s.now < 60) {
  w.step(1 / rate); if (what === 'shore') { const h = sand(0, s.z); s.depth = Math.max(0, SEA - h); s.wet = h < SEA + .05; s.y = s.wet ? SEA : h; s.under = 0; } if (w.done) break; actor.update(s); body.root.updateMatrixWorld(true); const T = s.now.toFixed(2);
  for (const n in pts) { const p = pts[n].getWorldPosition(V()), l = at[n] ??= []; l.push(p); if (l.length > 3) l.shift(); if (l.length === 3) { const e = Math.hypot(...(['x', 'y', 'z'] as const).map((k) => l[2][k] - 2 * l[1][k] + l[0][k])); top.push([e, `${n} ${cm(e)} cm @${T}`]); } }
  for (const [n, j] of Object.entries(body.joints)) { const q = (j.node as THREE.Object3D).quaternion, o = Q[n]; if (o) { const e = o.angleTo(q) * 57.3; if (e > 6) turn.push([e, `${n} ${e.toFixed(0)} deg @${T}`]); o.copy(q); } else Q[n] = q.clone(); }
  const feet = body.legs.map((L, i) => { const f = actor.planter.feet.find((q) => q.limb === L)!, p = L.mark.getWorldPosition(V()), on = f.down && actor.shown[20] > .99 && (i > 1 || actor.shown[21] > .99), o = sole[i]; if (on && o) { const e = Math.hypot(p.x - o.x, p.z - o.z); if (e > .002) slip.push([e, `${L.spec.name} ${cm(e)} cm @${T}`]); } sole[i] = on ? p : null; return `${on ? '_' : ' '}${cm(p.y - (what === 'shore' ? sand(p.x, p.z) : 0))}${cm(p.z - body.root.position.z)}`; });
  if (loud && Math.round(s.now * rate) % Math.round(rate / 20) === 0) console.log(T, 'v', s.speed.toFixed(2), 'dep', s.depth.toFixed(2), 'hip', cm(at.hips.at(-1)!.y), 'head', cm(at.head.at(-1)!.y), '| fl fr hl hr (over ground, ahead)', feet.join(' |'));
}
const say = (n: string, l: [number, string][], k = 6) => console.log(n.padEnd(8), l.sort((x, y) => y[0] - x[0]).slice(0, k).map((x) => x[1]).join(' · ') || '-'); for (const n in pts) say(n, top.filter((x) => x[1].startsWith(n)), 4); say('turns', turn, 10); say('slides', slip);
