// The hand-over in numbers, without drawing: Rakko and Dot on the joints of their bodies, as the island has them stand (.59 m apart).
//   node --import tsx --import ./scripts/node-assets.mjs tools/lab/acting/give-probe.ts [-v]
// Says how far each hand is from the log, and the furthest the log goes in a sixtieth of a second and in a second.
import * as THREE from 'three';
import { rigOf } from '../../../src/robots/acting/rig';
import { jointsOf } from '../../../scripts/fixtures/acting/joints';
import { Actor } from '../../../src/robots/acting/actor';
import { makeParts } from '../../../src/robots/acting/parts';
import { rakko } from '../../../src/robots/acting/rakko';
import { quietly } from '../../../src/render/model-file';
import type { Host, Id } from '../../../src/robots/acting/types';
import { World } from '../../../scripts/fixtures/acting/shared';
import { people } from '../../../src/robots/acting/state';
import { dot, useStage } from '../../../src/robots/acting/dot';

const CAST = { rakko, dot } as Record<string, typeof dot>, makeActor = (id: Id, host: Host) => quietly(() => { const body = rigOf(jointsOf(id), id); return { body, actor: new Actor(CAST[id], body, host, makeParts(CAST[id], body, host)) }; });
const V = () => new THREE.Vector3(), cm = (x: number) => (x * 100).toFixed(1).padStart(6), loud = process.argv.includes('-v');
const giver = new World({ name: 'give', id: 'rakko', from: [-1.7, 0, Math.PI / 2], others: { dot: [.42, .001] }, steps: [{ stand: .05, holds: 'wood' }, { go: [.42, 0], job: 'give', act: 'give', dur: 2.5, holds: '', data: { to: 'dot', what: 'wood' } }, { stand: 9 }] });
const taker = new World({ name: 'take', id: 'dot', from: [.42, 0, -Math.PI / 2], steps: [{ stand: 60 }, { stand: 9 }] });
const cast = [giver, taker].map((w) => ({ w, ...makeActor(w.snap.id, w.host) })), DT = 1 / 60; let last: THREE.Vector3 | null = null, lv = V(), t0 = -1, worst = 0, fast = 0, lone = 0;
for (let k = 0; k < 60 * 13; k++) {
  for (const c of cast) { const s = c.w.snap, had = s.holding; c.w.step(DT); const o = people.get(c === cast[0] ? 'dot' : 'rakko'); if (o && c.w.i !== 1 && !s.kind) s.look = { x: o.x, y: o.y, z: o.z };
    if (c === cast[0] && had && !s.holding && k > 9) { const d = taker as unknown as { holding: string; t: number }; d.holding = taker.snap.holding = had; d.t = 1e9; cast[1].actor.event({ kind: 'received', size: 1, age: 0, at: { x: s.x, y: s.y, z: s.z }, who: 'rakko' }); t0 = s.now; }
    if (c.w.snap.id === 'dot') useStage(c.actor.parts.props as never); c.actor.update(s); }
  const now = giver.snap.now, th = cast.map((c) => { let p: THREE.Object3D | null = null; (c.actor.parts.props as any).each((t: any) => { if (t.key === 'held') p = t.node; }); return p as THREE.Object3D | null; }), n = (giver.snap.holding ? th[0] : th[1]) ?? th[0]; if (!n || !(giver.snap.kind === 'give' && giver.snap.arrived || t0 >= 0 && now - t0 < 2.5)) continue;
  const p = V().copy(n.position); if (last) { const v = V().subVectors(p, last); if (lv.lengthSq()) { const e = V().subVectors(v, lv).length(); if (loud && e > .006) console.log('   leaps', cm(e), 'at', t0 < 0 ? 'left ' + giver.snap.left.toFixed(2) : 'since ' + (now - t0).toFixed(2)); worst = Math.max(worst, e); } fast = Math.max(fast, v.length() * 60); lv.copy(v); } last = p.clone();
  // (how far each hand is from the log: a rod of 85 cm along its own x, 6 cm thick)
  if (loud && giver.snap.left > 2.38 && t0 < 0) { const b = cast[0].body, q = (n: string) => b.node(n)!.getWorldPosition(V()).toArray().map(cm).join(''); console.log('     hug', q('at_hug'), 'chest', q('JChest')); }
  const gap = cast.map((c) => c.body.arms.map((a) => { const h = a.mark.getWorldPosition(V()); n.worldToLocal(h); h.x = Math.max(0, Math.abs(h.x) - .42); return h.length() - .05; })), near = gap.map((g) => Math.min(...g)); if (Math.min(...near) > .02) lone++;
  if (loud && (k % 4 === 0 || giver.snap.left > 2.35 && t0 < 0)) console.log((t0 < 0 ? 'left ' + giver.snap.left.toFixed(2) : 'since ' + (now - t0).toFixed(2)).padEnd(11), 'log', cm(p.x), cm(p.y), cm(p.z), '| rakko', gap[0].map(cm).join(''), '| dot', gap[1].map(cm).join(''), '| roots', cast.map((c) => cm(c.body.root.position.x)).join(''), '| heads', cast.map((c) => { const q = c.body.node('at_look')!.getWorldPosition(V()); return cm(q.x) + cm(q.y); }).join(' '));
}
console.log(`furthest step more than the one before: ${cm(worst)} cm; fastest ${fast.toFixed(2)} m/s; updates in which no hand is at the log: ${lone}`);
