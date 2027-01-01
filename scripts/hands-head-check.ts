// No hand, finger or forearm inside its owner's own head or face glass: measured with the real skins, in every scene of the
// acting (scripts/fixtures/acting), for all four. Nothing is drawn.
//   npx tsx --import ./scripts/node-assets.mjs scripts/hands-head-check.ts [resident] [part of a scene's name] [-v]
// The head: the convex hull of the head joint's own skin (glass and rim with it; antenna, ears, jaw and the like are joints of
// their own and left out). The limb: every point of the skin of the elbow's joint and all below it. How deep a point is: the way to
// the nearest face of the hull. Dot is held to DEEP; of the others what is found is counted in HAVE and may not grow (a
// paw brought to a furry mouth goes into the fur a little, and is meant to).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ConvexHull } from 'three/examples/jsm/math/ConvexHull.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Character, Id } from '../src/robots/acting/types';
import { IDS, rigOf, type Body } from '../src/robots/acting/rig';
import { jointsOf } from './fixtures/acting/joints';
import { Actor } from '../src/robots/acting/actor';
import { makeParts } from '../src/robots/acting/parts';
import { World, sharedScenes, type Scene } from './fixtures/acting/shared';
import { quietly } from '../src/render/model-file';
import { dot } from '../src/robots/acting/dot';
import { lantern } from '../src/robots/acting/lantern';
import { rakko } from '../src/robots/acting/rakko';
import { kame } from '../src/robots/acting/kamemaru';
import * as sDot from './fixtures/acting/dot';
import * as sLantern from './fixtures/acting/lantern';
import * as sRakko from './fixtures/acting/rakko';
import * as sKame from './fixtures/acting/kamemaru';

const CAST: Record<Id, Character> = { dot, lantern, rakko, kame }, OWN: Record<Id, Scene[]> = { dot: [...sDot.scenes, ...sDot.held], lantern: sLantern.scenes, rakko: sRakko.scenes, kame: sKame.scenes };
const args = process.argv.slice(2), loud = args.includes('-v'), who = args.find((a) => (IDS as readonly string[]).includes(a)) as Id | undefined, part = args.filter((a) => a !== who && a !== '-v')[0];
/** m: what counts as inside (the hull spans the hollow before the glass, and a fingertip may lie on the rim). */
const DEEP = 0.004;
/** What is in them today, by resident: the deepest (m) in any scene. */
const HAVE: Partial<Record<Id, number>> = { lantern: 0.009, rakko: 0.125, kame: 0 };
const FILE: Record<Id, string> = { dot: 'dot', lantern: 'lantern', rakko: 'rakko', kame: 'kamemaru' };

/** The skin as points, each with the joint that has most of it, in that joint's own frame. */
async function skinOf(id: Id): Promise<Map<string, THREE.Vector3[]>> {
  await MeshoptDecoder.ready; const d = readFileSync(new URL(`../public/models/${FILE[id]}.glb`, import.meta.url)), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n).toString()), bin = d.subarray(28 + n);
  const view = (i: number): { b: Uint8Array; stride: number } => { const v = j.bufferViews[i], m = v.extensions?.EXT_meshopt_compression; if (!m) return { b: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), stride: v.byteStride ?? 0 }; const o = new Uint8Array(m.count * m.byteStride); MeshoptDecoder.decodeGltfBuffer(o, m.count, m.byteStride, bin.subarray(m.byteOffset ?? 0, (m.byteOffset ?? 0) + m.byteLength), m.mode, m.filter); return { b: o, stride: m.byteStride }; };
  const read = (i: number): { a: Float64Array; w: number; n: number } => {
    const a = j.accessors[i], { b, stride } = view(a.bufferView), w = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 } as any)[a.type], dv = new DataView(b.buffer, b.byteOffset, b.byteLength), [size, get, max] = ({ 5120: [1, 'getInt8', 127], 5121: [1, 'getUint8', 255], 5122: [2, 'getInt16', 32767], 5123: [2, 'getUint16', 65535], 5125: [4, 'getUint32', 1], 5126: [4, 'getFloat32', 1] } as any)[a.componentType], o = new Float64Array(a.count * w);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) { const v = (dv as any)[get]((a.byteOffset ?? 0) + k * (stride || size * w) + c * size, true); o[k * w + c] = a.normalized ? Math.max(-1, v / max) : v; } return { a: o, w, n: a.count };
  };
  const out = new Map<string, THREE.Vector3[]>(), m = new THREE.Matrix4();
  for (const node of j.nodes) if (node.mesh !== undefined && /__near__/.test(node.name ?? '')) { const sk = j.skins[node.skin], inv = read(sk.inverseBindMatrices);
    for (const p of j.meshes[node.mesh].primitives) { const P = read(p.attributes.POSITION), J = read(p.attributes.JOINTS_0), W = read(p.attributes.WEIGHTS_0);
      for (let k = 0; k < P.n; k++) { let b = 0; for (let c = 1; c < 4; c++) if (W.a[k * 4 + c] > W.a[k * 4 + b]) b = c; const q = J.a[k * 4 + b], name = j.nodes[sk.joints[q]].name; m.fromArray(Array.from(inv.a.subarray(q * 16, q * 16 + 16))); const v = new THREE.Vector3(P.a[k * 3], P.a[k * 3 + 1], P.a[k * 3 + 2]).applyMatrix4(m); let l = out.get(name); if (!l) out.set(name, l = []); l.push(v); } } }
  return out;
}
/** Of many points only some: one in each little cube. */
const thin = (l: THREE.Vector3[], e: number) => { const s = new Map<string, THREE.Vector3>(); for (const v of l) { const k = [v.x, v.y, v.z].map((x) => Math.round(x / e)).join(); if (!s.has(k)) s.set(k, v); } return [...s.values()]; };

interface Hit { deep: number; s: number; at: number; part: string; kind: string; side: number }
let failed = 0;
for (const id of IDS) {
  if (who && who !== id) continue; const skin = await skinOf(id), TOP = id === 'lantern' ? 'JTop' : 'JHead', hull = new ConvexHull().setFromPoints(thin(skin.get(TOP)!, 0.002)), planes = hull.faces.map((f) => ({ n: f.normal.clone(), c: f.constant }));
  const size = new THREE.Box3().setFromPoints(skin.get(TOP)!); console.log(`${id}: head ${size.getSize(new THREE.Vector3()).toArray().map((v) => (v * 100).toFixed(1)).join(' x ')} cm`);
  const deepOf = (p: THREE.Vector3) => { let d = 1e9; for (const f of planes) { const e = f.c - f.n.dot(p); if (e < d) { d = e; if (d <= 0) return 0; } } return d; };
  const outOf = (l: typeof planes, p: THREE.Vector3) => { let d = -1e9; for (const f of l) d = Math.max(d, f.n.dot(p) - f.c); return d; }, trunk = new ConvexHull().setFromPoints(thin(skin.get(id === 'dot' ? 'JChest' : TOP)!, 0.002)).faces.map((f) => ({ n: f.normal.clone(), c: f.constant }));
  const rows: [string, Hit][] = []; let scenes = 0, worst = 0;
  for (const sc of [...OWN[id], ...sharedScenes(id)]) {
    if (part && !sc.name.includes(part)) continue; scenes++;
    const w = new World(sc), { body, actor } = quietly(() => { const body = rigOf(jointsOf(id), id) as Body; return { body, actor: new Actor(CAST[id], body, w.host, makeParts(CAST[id], body, w.host)) }; });
    const head = body.joints[TOP].node as THREE.Object3D, limb = body.arms.map((a) => { const l: { o: THREE.Object3D; v: THREE.Vector3[] }[] = []; (a.lo ?? a.up).traverse((o) => { const v = skin.get(o.name); if (v) l.push({ o, v: thin(v, 0.008) }); }); return l; });
    const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), p = new THREE.Vector3(), by = new Map<string, Hit>(), dt = 1 / 30, O = new THREE.Vector3(); let t = 0; const R = size.getSize(new THREE.Vector3()).length() / 2 + 0.25, mid = size.getCenter(new THREE.Vector3());
    const LEN: Record<string, number> = { piece: 1.9, beam: 1.9, 'beam-short': 1.5, post: 1.7, board: 2.1 }, beam: Record<string, number[]> = { head: [0, 0, 0], body: [0, 0, 0], bench: [0, 0, 0] }, chestInv = new THREE.Matrix4(), slab = sc.slots?.bench?.[0]?.at, hit = (n: string, d: number) => { const b = beam[n]; if (d > DEEP) { now[n] = true; if (d > b[0]) { b[0] = d; b[1] = w.snap.now; } } }; let now: Record<string, boolean> = {};
    while (!w.done && t < 120) {
      w.step(dt); for (const e of w.events) actor.event(e); if (w.done) break; t += dt; actor.update(w.snap); body.root.updateMatrixWorld(true); inv.copy(head.matrixWorld).invert(); const S = body.scale;
      if (id === 'dot') { now = {}; chestInv.copy((body.joints.JChest.node as THREE.Object3D).matrixWorld).invert();   // (the long piece: against head, trunk with the pack on it, and the top of the bench)
        (actor.parts.props as any).each((th: any) => { const len = th.key === 'held' && LEN[th.kind]; if (!len) return; const half = w.snap.kind === 'craft' ? 0.47 + (len / 2 - 0.47) * Math.max(0, 1 - w.snap.left / 1.4) : len / 2; for (let k = -half; k <= half; k += 0.03) { p.set(0, k, 0).applyQuaternion(th.node.quaternion).add(th.node.position); O.copy(p); hit('head', -outOf(planes, p.applyMatrix4(inv)) + 0.045); p.copy(O); hit('body', -outOf(trunk, p.applyMatrix4(chestInv)) + 0.045); if (slab && !(w.snap.kind === 'craft' && w.snap.left > 1.7)) { const e = Math.max(Math.abs(O.x - slab.x) - 0.5, O.y - slab.y, Math.abs(O.z - slab.z) - 0.15); hit('bench', 0.045 - e); } } });
        for (const n in now) beam[n][2] += dt; }
      limb.forEach((l, side) => { let deep = 0, name = ''; for (const { o, v } of l) { m.multiplyMatrices(inv, o.matrixWorld); if (O.setFromMatrixPosition(m).distanceTo(mid) > R) continue; for (const q of v) { const d = deepOf(p.copy(q).applyMatrix4(m)) * S; if (d > deep) { deep = d; name = o.name; } } }
        if (deep > DEEP) { const k = w.snap.kind + '|' + side; let h = by.get(k); if (!h) by.set(k, h = { deep: 0, s: 0, at: 0, part: '', kind: w.snap.kind, side }); h.s += dt; if (deep > h.deep) { h.deep = deep; h.at = w.snap.now; h.part = name; } } });
    }
    if (beam.head[0] + beam.body[0] + beam.bench[0] > 0) { console.log(`  ${sc.name.padEnd(22)} the long piece he has: ${Object.entries(beam).map(([n, [d, at, s2]]) => `${n} ${(d * 100).toFixed(1)} cm at ${at.toFixed(2)} s (${s2.toFixed(2)} s)`).join(', ')}`); }
    for (const h of by.values()) { rows.push([sc.name, h]); worst = Math.max(worst, h.deep); }
  }
  rows.sort((a, b) => b[1].deep - a[1].deep); const most = id === 'dot' ? 0 : HAVE[id] ?? 0, bad = worst > most + 0.0005;
  for (const [n, h] of rows) console.log(`  ${bad && h.deep > most + 0.0005 ? 'NG' : '  '} ${n.padEnd(22)} ${(h.kind || '-').padEnd(13)} ${h.side ? 'right' : 'left '} ${h.part.padEnd(10)} ${(h.deep * 100).toFixed(1)} cm deep at ${h.at.toFixed(2)} s, ${h.s.toFixed(2)} s in all`);
  console.log(`  ${scenes} scenes, ${rows.length} with something more than ${DEEP * 1000} mm in the head, the deepest ${(worst * 100).toFixed(1)} cm${most ? ` (known: ${(most * 100).toFixed(1)})` : ''}`); if (bad) failed++; void loud;
}
console.log(failed ? 'FAIL' : 'ok'); process.exit(failed ? 1 : 0);
