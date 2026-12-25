// Look 2: the hut, the house, the pier and the raft drawn with the new models (src/robots/built2.ts). Without a browser:
// the model files' shapes are read here, the island's own old shapes stand in their places.
//  - every piece of every stage is drawn within a hand's breadth of today's shape, and no piece twice;
//  - a wall's lattice is not drawn behind its clay, but today's stays "shown" (the door's logic reads it);
//  - courses of thatch blown off are gone, and back when laid again;
//  - nothing is taken from Math.random, no ray meets the new pieces, today's still do; old shapes are never changed;
//  - while a model is on its way or cannot be had, today's shape is drawn; another layer's mark is left alone;
//  - pieces on the bench, in the hands and in flight are drawn where today's are, one at a time.
process.env.LOOK = '2';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { makeBuilt2, type Bank2, type Built2, type FileMesh, type Level } from '../src/robots/built2';
import { makeHouseLook, HOUSE_N } from '../src/robots/house';
import { HOUSE_MODELS, HUT_MODELS } from '../src/robots/built2-table';

await MeshoptDecoder.ready;
const real = Math.random; let taken = 0, off = 0; const mine = <T>(f: () => T): T => { off++; try { return f(); } finally { off--; } };   // (what the check itself makes is not counted)
const SIZE: Record<string, number> = { VEC3: 3, VEC4: 4, VEC2: 2, SCALAR: 1 }, KIND: Record<number, any> = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function read(id: string) {
  const b = fs.readFileSync(`public/models/${id}.glb`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(20 + n + 8);
  const attr = (i: number) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], x = v.extensions?.EXT_meshopt_compression, K = KIND[a.componentType], s = SIZE[a.type]; let raw: Uint8Array, stride: number;
    if (x) { raw = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(raw, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter); stride = x.byteStride; } else { raw = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)); stride = v.byteStride ?? s * K.BYTES_PER_ELEMENT; }
    const all = new K(raw.buffer, a.byteOffset ?? 0), step = stride / K.BYTES_PER_ELEMENT, out = new K(a.count * s); for (let q = 0; q < a.count; q++) for (let c = 0; c < s; c++) out[q * s + c] = all[q * step + c];
    return new THREE.BufferAttribute(out, s, !!a.normalized); };
  const of: Record<string, FileMesh[]> = {};
  for (const g of j.nodes) if (g.extras?.lod) of[g.extras.state + '/' + g.extras.lod] = (g.mesh !== undefined ? [g] : (g.children ?? []).map((c: number) => j.nodes[c])).filter((q: any) => q.mesh !== undefined).map((q: any) => { const m = j.meshes[q.mesh], p = m.primitives[0], geo = new THREE.BufferGeometry(); for (const [k, i] of Object.entries(p.attributes)) geo.setAttribute(({ POSITION: 'position', NORMAL: 'normal', COLOR_0: 'color', TEXCOORD_0: 'uv' } as any)[k] ?? k.toLowerCase(), attr(i as number)); geo.setIndex(attr(p.indices)); return { name: q.extras?.material ?? 'shadow', geo, }; });
  const upto = JSON.parse(fs.readFileSync(`art/objects/${id}/entry.json`, 'utf8')).upto;
  return { get: (s: string, l: Level) => of[`${s}/${l}`] ?? null, upto };
}
const mats = new Map<string, THREE.Material>(), mat = (n: string) => { let m = mats.get(n); if (!m) mats.set(n, m = mine(() => new THREE.MeshBasicMaterial({ name: n }))); return m; };
const files = new Map<string, any>(), waiting: (() => void)[] = []; let hold = true; const broken = new Set<string>();
let clock = 0;
const bank: Bank2 = { load: (id, done) => { const go = () => { if (!files.has(id)) files.set(id, fs.existsSync(`public/models/${id}.glb`) ? mine(() => read(id)) : null); if (files.get(id) && !broken.has(id)) done(files.get(id)); }; if (hold) waiting.push(go); else go(); }, material: (n) => mat(n), shadow: () => mat('shadow'), now: () => clock };

const wood = new THREE.MeshBasicMaterial(), V = THREE.Vector3;
const cyl = (a: number, b: number, l: number, n = 7) => new THREE.CylinderGeometry(a, b, l, n), mesh = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, wood); m.position.set(x, y, z); return m; };
function island() {
  const group = new THREE.Group(), hut = new THREE.Group(), pier = new THREE.Group(), raft = new THREE.Group(), HUT: THREE.Mesh[] = []; group.add(hut, pier, raft); hut.position.set(64, 2, -147); hut.rotation.y = 0.4; raft.position.set(80, 0.3, -100);
  for (const [x, z] of [[-0.9, -0.7], [0.9, -0.7], [0.9, 0.7], [-0.9, 0.7]]) HUT.push(mesh(cyl(0.05, 0.06, 1.7), x, 0.85, z));
  for (const [x, z, ry, l] of [[0, -0.7, 0, 1.9], [0.9, 0, Math.PI / 2, 1.5], [0, 0.7, 0, 1.9], [-0.9, 0, Math.PI / 2, 1.5]]) { const m = mesh(cyl(0.045, 0.045, l, 6), x, 1.66, z); m.rotation.set(0, ry, Math.PI / 2); HUT.push(m); }
  for (let k = 0; k < 10; k++) { const m = mesh(new THREE.BoxGeometry(2.1, 0.04, 0.17), 0, 1.74 + Math.sin(k * 1.7) * 0.02, -0.72 + k * 0.16); m.rotation.z = (k % 3 - 1) * 0.03; HUT.push(m); }
  for (let k = 0; k < 6; k++) HUT.push(mesh(cyl(0.035, 0.04, 0.7, 6), -1.7 + k * 0.5, 0.3, 1.8));
  hut.add(...HUT);
  const house = makeHouseLook({ wood, wood2: wood, mk: () => new THREE.MeshBasicMaterial() }); house.group.position.set(56, 2.2, -152); house.group.rotation.y = 0.4; group.add(house.group);
  const bases = [0, 1, 2, 3].map((k) => mesh(new THREE.DodecahedronGeometry(0.26, 0), 0, -0.3 - k * 0.2, k * 2.8)), posts = [0, 1, 2, 3].map((k) => mesh(cyl(0.07, 0.08, 1.2 + k * 0.2), 0, 0.35 - k * 0.1, k * 2.8)), planks = Array.from({ length: 8 }, (_, k) => mesh(new THREE.BoxGeometry(1.15, 0.06, 1.3), 0, 0.98, 0.6 + k * 1.2)); pier.add(...bases, ...posts, ...planks);
  const raftLogs = Array.from({ length: 6 }, (_, k) => { const m = mesh(cyl(0.07, 0.08, 1.4), 0, 0.08, -0.35 + k * 0.14); m.rotation.z = Math.PI / 2; raft.add(m); return m; });
  for (const o of [...HUT, ...bases, ...posts, ...planks, ...raftLogs]) o.visible = false;
  const held = mesh(new THREE.BufferGeometry()), bench = mesh(new THREE.BufferGeometry()), flyer = mesh(new THREE.BufferGeometry()); for (const m of [held, bench, flyer]) { m.visible = false; group.add(m); }
  group.updateMatrixWorld(true);
  const loose = [{ mesh: held, what: 'held' as const }, { mesh: bench, what: 'bench' as const }, { mesh: flyer, what: 'flight' as const }];
  return { group, hut, HUT, house: house.group, parts: house.parts, pier, bases, posts, planks, raft, raftLogs, held, bench, flyer, loose: () => loose };
}
const I = island(); Math.random = () => { if (!off) taken++; return real(); };
let turn = 0; const seen = (b: Built2, e: { x: number; y: number; z: number }[]) => { b.update(); I.group.updateMatrixWorld(true); b.view(b, { n: ++turn, t: turn * 1000, at: new V(), zoom: 1, cut: true }, e[0]); };
const B = makeBuilt2(I, bank), eye = [{ x: 60, y: 3, z: -146 }];
const news = () => { const l: THREE.Mesh[] = []; I.group.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh && o.userData.built2) l.push(o as THREE.Mesh); }); return l; };
const drawn = (o: THREE.Object3D) => { let n = 0; o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !c.userData.built2 && c.layers.mask !== 0) n++; }); return n; };
seen(B, eye); assert.equal(waiting.length, 0, 'no file is asked for while nothing of theirs is shown');
I.HUT[0].visible = true; seen(B, eye); assert.equal(waiting.length, new Set(HUT_MODELS.map((m) => m.id)).size, 'then those of that thing alone'); assert.equal(news().length, 0, 'nothing new while the models are on their way'); assert.equal(drawn(I.HUT[0]), 1, "today's shape is drawn meanwhile"); assert(!B.settled);
hold = false; for (const g of waiting.splice(0)) g(); I.HUT[0].visible = false;

// (a box of what is drawn, in the space of the thing, against today's; the ropes and the thatch stand a little out of it)
const worst: Record<string, number> = {}; const M = new THREE.Matrix4();
const boxOf = (l: THREE.Mesh[], root: THREE.Object3D) => { const b = new THREE.Box3(), v = new V(); M.copy(root.matrixWorld).invert(); for (const m of l) { m.updateWorldMatrix(true, false); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(M)); } return b; };
const oldMeshes = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !c.userData.built2) l.push(c as THREE.Mesh); }); return l; };
const group = (n: string) => news().filter((m) => { let o: THREE.Object3D | null = m; while (o && !o.name) o = o.parent; return o?.name === 'built2-' + n; }), solid = (l: THREE.Mesh[]) => l.filter((m) => m.layers.mask !== 0);
const tol: Record<string, number> = { hut: 0.16, house: 0.2, pier: 0.12, raft: 0.05 };
for (const [name, root, old] of [['hut', I.hut, I.HUT], ['house', I.house, I.parts], ['pier', I.pier, [...I.bases, ...I.posts, ...I.planks]], ['raft', I.raft, I.raftLogs]] as [string, THREE.Object3D, THREE.Object3D[]][]) {
  if (old.length && name !== 'hut' && name !== 'house' && !fs.existsSync(`public/models/${name === 'pier' ? 'sanbashi-ita' : 'ikada'}.glb`)) { console.log(`${name}: its models are not here yet`); continue; }
  for (let k = 0; k < old.length; k++) {   // (one alone, then as many as are up at that stage)
    for (const o of old) o.visible = false; old[k].visible = true; seen(B, [root.getWorldPosition(new V())]);
    // (a log's rope reaches over the log before it: not measured)
    const l = solid(group(name)); assert(l.length, `${name} ${k} alone is drawn`); assert.equal(drawn(old[k]), 0, `${name} ${k}: today's is not drawn as well`);
    const a = boxOf(name === 'raft' ? l.filter((m) => m.material !== mat('rope')) : l, root), b = boxOf(oldMeshes(old[k]), root), off = Math.max(...(['x', 'y', 'z'] as const).flatMap((q) => [Math.abs(a.min[q] - b.min[q]), Math.abs(a.max[q] - b.max[q])]));
    worst[name] = Math.max(worst[name] ?? 0, off); assert(off < tol[name], `${name} ${k}: ${off.toFixed(3)} m off today's box`);
    clock += 3; seen(B, [root.getWorldPosition(new V())]); const sh = group(name).filter((m) => m.layers.mask === 0); assert(sh.length === 1, `${name} ${k}: one shape casts its shadow`);
  }
  for (let n = 0; n <= old.length; n++) { old.forEach((o, k) => (o.visible = k < n)); seen(B, [root.getWorldPosition(new V())]); const s = B.stats().find((q) => q.at === name)!; const lat = name === 'house' ? Math.max(0, Math.min(4, n - 36)) : 0; assert.equal(s.pieces, n - lat, `${name} at stage ${n}`); }
}
for (const name of ['house', 'hut', 'pier', 'raft']) for (const [l, d] of [['near', 0], ['mid', 18], ['far', 70]] as [string, number][]) {
  const o = I.group.getObjectByName('built2-' + name)!, w = o.getWorldPosition(new V()); seen(B, [{ x: w.x + d, y: w.y + 1, z: w.z }]); const s = B.stats().find((q) => q.at === name)!; assert.equal(s.level, l, name);
  console.log(`the whole ${name}, ${l}: ${s.pieces} pieces in ${s.draws} draws, ${s.tris} triangles, shadow ${s.shadowTris} in one`); assert(s.draws <= 7);
}
seen(B, eye);
// the lattice, the lost courses
assert(I.parts[32].visible, "the lattice's old shape stays shown: the door's logic reads it"); assert.equal(B.stats().find((q) => q.at === 'house')!.pieces, HOUSE_N - 4);
for (const k of [30, 31]) I.parts[k].visible = false; seen(B, eye); assert.equal(B.stats().find((q) => q.at === 'house')!.pieces, HOUSE_N - 6); for (const k of [30, 31]) I.parts[k].visible = true; seen(B, eye); assert.equal(B.stats().find((q) => q.at === 'house')!.pieces, HOUSE_N - 4);
// the shadow of what stands stays until the one with the new piece has stood long enough for the far shadows (land-shadow.ts)
{ clock += 3; seen(B, eye); const sh = () => group('house').filter((m) => m.layers.mask === 0), was = sh(); assert.equal(was.length, 1);
  for (const q of [31, 30]) { I.parts[q].visible = false; clock += 1; seen(B, eye); assert(sh().length === 2 && sh().includes(was[0])); } clock += 3; seen(B, eye); assert(sh().length === 1 && sh()[0] !== was[0]); for (const q of [30, 31]) I.parts[q].visible = true; seen(B, eye); clock += 3; seen(B, eye); }
// what the residents' new bodies take and give back (robots/acting/record.ts) is drawn here again afterwards
{ I.bench.geometry = I.HUT[0].geometry; I.bench.visible = true; I.bench.scale.setScalar(0.55); seen(B, eye); const n = group('loose').length; assert(n); I.bench.userData.record = true; seen(B, eye); assert.equal(group('loose').length, 0, 'theirs while they hold it');
  I.bench.layers.mask = 1; delete I.bench.userData.record; seen(B, eye); assert.equal(group('loose').length, n); assert.equal(I.bench.layers.mask, 0); I.bench.visible = false; seen(B, eye); }
// a piece for a hand is as long as today's
const none = mine(() => new THREE.Object3D()); for (const o of [...I.posts, ...I.HUT.slice(0, 4)]) { const g = B.piece(o.geometry)!, a = boxOf(g.children as THREE.Mesh[], none).getSize(new V()).y, b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position as THREE.BufferAttribute).getSize(new V()).y; assert(Math.abs(a - b) < 0.05, `piece ${a} ${b}`); }
// rays: today's shapes answer as before, the new ones never
{ const ray = new THREE.Raycaster(new V(56, 9, -152), new V(0, -1, 0)), hits: THREE.Intersection[] = []; const walk = (o: THREE.Object3D) => { if (!o.visible) return; o.raycast(ray, hits); o.children.forEach(walk); }; walk(I.group); assert(hits.length > 0 && hits.every((q) => !q.object.userData.built2)); }
// on the bench, in the hands, in flight
for (const [m, what] of [[I.held, 'held'], [I.bench, 'bench'], [I.flyer, 'flight']] as [THREE.Mesh, string][]) for (const old of [...I.HUT, ...I.parts.filter((p) => (p as THREE.Mesh).isMesh) as THREE.Mesh[]]) {
  m.geometry = old.geometry; m.visible = true; m.position.set(60, 2.5, -146); m.rotation.set(0.1, 0.3, old.geometry.type === 'CylinderGeometry' ? Math.PI / 2 : 0); m.scale.setScalar(what === 'held' ? 0.6 : what === 'bench' ? 0.55 : 1); seen(B, eye);
  const l = solid(group('loose')); assert(l.length && l.length <= 4 && l.every((q) => q.material !== mat('rope'))); assert.equal(m.layers.mask, 0);
  if (old.geometry.type !== 'BufferGeometry') { const c = boxOf(l, I.group).getCenter(new V()); assert(c.distanceTo(m.position) < 0.12, `${what}: drawn where today's is (${c.distanceTo(m.position).toFixed(2)} m)`); }
  m.visible = false; seen(B, eye); assert.equal(group('loose').length, 0);
}
{ const g = mine(() => new THREE.SphereGeometry(0.1)); I.held.geometry = g; I.held.visible = true; seen(B, eye); assert.equal(I.held.layers.mask, 1, 'a thing that is no piece is drawn as today'); I.held.geometry = I.HUT[0].geometry; I.held.userData.record = true; I.held.layers.mask = 0; seen(B, eye); assert.equal(group('loose').length, 0, "another layer's is left alone"); }
for (const o of [...I.HUT, ...I.parts.filter((p) => (p as THREE.Mesh).isMesh) as THREE.Mesh[]]) { assert(B.piece(o.geometry)); const g = B.grips(o.geometry); assert(g || o.geometry.type === 'BufferGeometry', 'a pole or a board has its grips'); }
// a model that cannot be had
broken.add('ie-keta'); const J = mine(island), C = makeBuilt2(J, bank); J.parts.forEach((p) => (p.visible = true)); seen(C, eye); assert.equal(drawn(J.parts[6]), 1); assert.equal(drawn(J.parts[0]), 1, 'a thing changes over as a whole, or not at all');
assert.equal(taken, 0, `${taken} draws from the world's chance`);
assert.equal(HUT_MODELS.length, 24); assert.equal(HOUSE_MODELS.length, HOUSE_N);
console.log('largest distance between the boxes of a piece and of its old shape (m):', Object.entries(worst).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(', '));
console.log('built2: ok');
