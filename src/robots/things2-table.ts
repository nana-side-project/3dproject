// Which model stands for which of today's shapes, and how it sits there: the beach's things, tools, food, fibre, rope and
// daily things in look 2 (robots/things2.ts draws them; docs/proposals/look-sample/reports/bank-items.md says why each
// turn and shift). Called from where today's shapes are made, one line there each. Nothing here is read by the island.
import * as THREE from 'three';
import { MODELS2 } from '../render/models2';
import { wallModel } from './drywall2';
import { shoreModels } from './shore-bench2';
import { mulberry32 } from '../core/math';
import { look2Gone, look2Own } from '../render/light2';
import { quietly } from '../render/model-file';
import { litter, shoreLitter } from './acting/litter';
import { isIn, Things2, type Fit, type Fits } from './things2';
type P3 = [number, number, number];
/** A place, a turn (radians, x y z) and a size, as a matrix. */
const M = (p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
const fit = (id: string, state: string, m?: THREE.Matrix4): Fit => ({ id, state, m });
/** The same, lit as the sea lights it: under water, or at times. */
const wet = (f: Fit): Fit => ({ ...f, water: true });
const meshes = (o: THREE.Object3D) => { const out: THREE.Object3D[] = []; o.traverse((c) => { if ((c as THREE.Mesh).isMesh) out.push(c); }); return out; };
/** The model as `want` in the frame of the parent, whatever turn and size today's shape has in it (its x and z kept). */
const undo = (o: THREE.Object3D, want: THREE.Matrix4) => new THREE.Matrix4().compose(o.position, o.quaternion, o.scale).invert().multiply(M([o.position.x, 0, o.position.z])).multiply(want);
const place = (x: number, z: number, k = 0) => { const s = Math.sin(Math.round(x * 20) * 12.9898 + Math.round(z * 20) * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };   // (0..1, the place's own)
const abcd = ['a', 'b', 'c', 'd'];

/** The drawing for a sea, under its group; none where nothing is drawn (the checks). */
export function makeThings2(root: THREE.Object3D): Things2 | null { return MODELS2 ? new Things2(root) : null; }

/** What lies about, by its shape: loose, in the hand, on the bench. */
export function dressItems(T: Things2, items: { geo: Record<'wood' | 'shell' | 'stone' | 'coconut', THREE.BufferGeometry>; meshes: Record<'wood' | 'shell' | 'stone' | 'coconut', THREE.InstancedMesh> }) {
  const is = { wood: fit('maruta', 'whole'), shell: fit('kai', 'top'), stone: fit('ishi', 'whole'), coconut: fit('coconut', 'whole') };
  for (const k of ['wood', 'shell', 'stone', 'coconut'] as const) { T.shape(items.geo[k], wet(is[k])); T.wearEach(items.meshes[k], { id: is[k].id, state: is[k].state }); }
}
/** The finds of the sea (residents.ts DRIFT): on the beach, in the hand, on the shelf. Today they hang a little over what
 *  they lie on, or stand in it, being all put at one height: lifted or let down to lie. */
const FINDS: Record<string, { f: Fit; beach: number; shelf: number }> = {
  coconut: { f: fit('coconut', 'find'), beach: 0.045, shelf: 0.034 }, pumice: { f: fit('hyochaku', 'pumice'), beach: 0.025, shelf: 0.006 },
  bone: { f: fit('hyochaku', 'bone'), beach: -0.018, shelf: -0.037 }, seabean: { f: fit('hyochaku', 'seabean'), beach: -0.027, shelf: -0.05 } };
export function dressFinds(T: Things2, finds: { id: string; geo: THREE.BufferGeometry }[], onBeach: THREE.Mesh, onShelf: THREE.Mesh[], shelf: THREE.Group) {
  const of = new Map<string, keyof typeof FINDS>(); for (const d of finds) if (FINDS[d.id]) { T.shape(d.geo, FINDS[d.id].f); of.set(d.geo.uuid, d.id); }
  T.wear(onBeach, () => { const k = of.get(onBeach.geometry.uuid); return k ? [{ ...FINDS[k].f, up: FINDS[k].beach }] : null; });
  finds.forEach((d, i) => { if (FINDS[d.id]) T.wear(onShelf[i], [{ ...FINDS[d.id].f, up: FINDS[d.id].shelf }]); });
  const own = new Set<THREE.Object3D>(onShelf); T.wear(shelf, [fit('tana', 'whole')], shelf.children.filter((c) => !own.has(c)));
}
/** The bench, the log on it, the shavings, what is in the hands. */
export function dressBench(T: Things2, bench: THREE.Group, log: THREE.Mesh, piece: THREE.Mesh, chips: THREE.InstancedMesh, held: THREE.Mesh[], flyer: THREE.Mesh, ground: (x: number, z: number) => number) {
  T.wear(bench, [fit('sagyodai', 'whole')], bench.children.filter((c) => c !== log && c !== piece));
  T.wearShape(log); T.wearShape(flyer); for (const h of held) T.wearShape(h);
  T.wearEach(chips, { id: 'ita', state: 'chip', shadow: false }); dressLitter(T, bench, ground);
}
/** Dot's bench by the raft: legs of driftwood as it washed up, cut in half, and a log split in two for the top, tied with rope over each pair
 *  of legs (shore-bench2.ts), each as its part stands (residents.ts drawShoreBench); and what comes off the wood there, less of it on so small a top. */
export function dressShoreBench(T: Things2, bench: THREE.Group, ground: ((x: number, z: number) => number) | null) {   // (ground null: its top alone, laid by at home)
  shoreModels(); const top = bench.children.filter((m) => m.userData.part === 2);
  bench.children.forEach((m, i) => {
    if (m.userData.part === 2) T.wear(m, [fit('shore-ita', 'board', M([0, -0.029, 0], [i % 2 ? Math.PI : 0, 0, i % 2 ? 0.012 : -0.01], [0.89 + 0.05 * (i % 2), 1, 0.66])),
      ...(ground && m === top[0] ? [-1, 1].map((q) => fit('shore-nawa', 'tie', M([q * 0.285, -0.029, 0.046], [0, q > 0 ? Math.PI : 0, 0]))) : [])]);
    else T.wear(m, [fit('maruta', 'whole', M([0, -0.012, 0], [(i % 2) * 0.2, i > 1 ? Math.PI : 0, 0], [1, 0.6, 0.95]))]);
  });
  if (ground) dressLitter(T, bench, ground, { of: shoreLitter, top: 0.437, x: 0.7, z: 0.5, bits: false, on: () => top.some((m) => m.visible) });
}
/** What comes off the wood, on the bench and at its foot: curls, a few ends of boards, pegs. As much of it as acting/litter.ts says, each
 *  piece in its own place; the strip along his side of the bench, where the work lies, is kept clear. Drawing only. */
function dressLitter(T: Things2, bench: THREE.Group, ground: (x: number, z: number) => number, at: { of: typeof litter; top: number; x: number; z: number; bits: boolean; on?: () => boolean } = { of: litter, top: 0.495, x: 1, z: 1, bits: true }) {   // (on: whether there is a top for any to lie on)
  const litter = at.of, r = mulberry32(5011), of = (a: number, b: number) => a + (b - a) * r(), TOP = at.top, on: THREE.Matrix4[] = [], foot: THREE.Matrix4[] = [];
  for (let i = 0; i < 26; i++) { const s = of(1.5, 2.5); on.push(M([of(-0.5, 0.3) * at.x, TOP + 0.0055 * s, of(-0.135, 0.045) * at.z], [of(-0.25, 0.25), of(0, 6.28), of(-0.2, 0.2)], s)); }
  for (let i = 0; i < 34; i++) { const s = of(1.5, 2.8), a = of(0, 6.28), d = 0.31 + 0.5 * r() * r() + 0.08 * r(); foot.push(M([Math.cos(a) * d * 1.25, 0.005 * s, Math.sin(a) * d], [of(-0.3, 0.3), of(0, 6.28), of(-0.25, 0.25)], s)); }
  const curls = [...on, ...foot].map((m, i) => ({ m, low: i >= on.length, at: r() })).sort((a, b) => a.at - b.at), bits = (m: THREE.Matrix4[], low = false) => m.map((q) => ({ m: q, low, at: 0 }));
  const board = (x: number, y: number, z: number, turn: number, long: number, wide: number, tip = 0) => M([x, y, z], [0, turn, tip], [long / 0.9, 0.42, wide / 0.14]), peg = (x: number, y: number, z: number, turn: number) => M([x, y, z], [0, turn, Math.PI / 2], [0.42, 0.243, 0.42]);
  const crowd = (all: { m: THREE.Matrix4; low: boolean; at: number }[], o: { id: string; state: string; shadow?: boolean }, lies = () => true) => {
    const src = quietly(() => { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), all.length); m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.layers.mask = 0; look2Gone.add(m); look2Own.add(m.material); return m; }), W = new THREE.Matrix4(), p = new THREE.Vector3(), was = new THREE.Matrix4(); let n0 = -1;
    T.root.add(src); T.wearEach(src, o); T.ticks.push(() => {
      src.visible = bench.visible && (bench.parent?.visible ?? true) && lies(); let n = 0; while (n < all.length && all[n].at <= 0.3 + 0.7 * litter.k) n++;
      if (n === n0 && was.equals(bench.matrixWorld)) return; if (!was.equals(bench.matrixWorld)) { was.copy(bench.matrixWorld); all.forEach((q, i) => { W.multiplyMatrices(was, q.m); if (q.low) { p.setFromMatrixPosition(W); W.elements[13] = ground(p.x, p.z) + q.m.elements[13]; } src.setMatrixAt(i, W); }); }
      n0 = src.count = n; src.instanceMatrix.needsUpdate = true;
    });
  };
  if (at.on) { crowd(curls.filter((q) => !q.low), { id: 'ita', state: 'chip', shadow: false }, at.on); crowd(curls.filter((q) => q.low), { id: 'ita', state: 'chip', shadow: false }); }
  else crowd(curls, { id: 'ita', state: 'chip', shadow: false });
  if (at.bits) crowd([...bits([board(0.4, TOP + 0.013, -0.075, 0.12, 0.23, 0.085), board(0.42, TOP + 0.038, -0.068, -0.3, 0.19, 0.08), board(0.21, TOP + 0.013, -0.09, 1.25, 0.09, 0.07)]), ...bits([board(0.56, 0.012, -0.22, 0.7, 0.24, 0.09), board(0.72, 0.012, 0.3, -0.5, 0.15, 0.08)], true)], { id: 'ita', state: 'board' });
  if (at.bits) crowd([...bits([peg(-0.42, TOP + 0.017, -0.09, 0.2), peg(-0.4, TOP + 0.017, -0.055, 0.05), peg(-0.41, TOP + 0.047, -0.073, 0.5), peg(0.05, TOP + 0.017, -0.1, 0.9)]), ...bits([peg(0.74, 0.013, 0.12, 1.1)], true)], { id: 'koya-kui', state: 'whole' });
  let t0 = performance.now(); T.ticks.push(() => { const t = performance.now(); litter.rest(Math.min(0.1, (t - t0) / 1000)); t0 = t; });
}
/** The bundle of thatch as it is carried. (A plank or a pole in the hand is a piece of the pier, the hut or the house on its way: drawn by whoever draws those.) */
export function dressCarried(T: Things2, grass: THREE.BufferGeometry) {
  T.shape(grass, fit('ashi', 'thatch'));
}
/** Shells and stones laid out one by one: Rakko's pile, Lantern's cairns. */
const CAIRN_Y = [0.075, 0.2235, 0.339, 0.4215];
export function dressPiles(T: Things2, pile: THREE.InstancedMesh, cairns: THREE.InstancedMesh) {
  T.wearEach(pile, { id: 'kai', state: 'pile' });
  // (flat stones cannot hang askew as today's do: each level, on the one under it, turned about the upright alone)
  T.wearMoved(cairns, { id: 'tsumi-ishi', state: (_, x, z) => abcd[Math.floor(place(x, z, 1) * 3)] }, (m) => {
    const e = m.elements, s = Math.hypot(e[0], e[1], e[2]), k = Math.max(0, Math.min(3, Math.round((1 - s) / 0.2))), g = e[13] - 0.1 - k * 0.22, r = place(e[12], e[14]);
    return M([e[12] + 0.004 * k * Math.cos(k * 2 + r * 6), g + CAIRN_Y[k], e[14] + 0.004 * k * Math.sin(k * 2 + r * 6)], [0, k * 2.1 + r * 6.28, 0], [s, s * 0.75, s]);
  });
}
/** The ring of stones at the fire, and its sticks (gone while a pot fire is heaped there). */
export function dressFire(T: Things2, pit: THREE.Group, heaped: () => boolean) {
  const stones = pit.children.slice(0, 9), sticks = pit.children.slice(9, 12), a = [fit('kamado', 'ring')], b = [fit('kamado', 'sticks')], none: Fits = [];
  T.wear(pit, a, stones); T.wear(pit, () => (heaped() && isIn('noyaki') ? none : b), sticks);
}
export function dressYard(T: Things2, bamboo: THREE.Group, clay: THREE.Mesh) {
  T.wear(bamboo, [fit('takezao', 'yard')], meshes(bamboo)); T.wear(clay, [fit('tsuchi', 'heap', M([0, 0, 0], [0, 0, 0], [1, 2.5, 1]))]);   // (already flat: not flattened again)
}
export function dressCatcher(T: Things2, g: THREE.Group) { T.wear(g, [fit('amauke', 'whole')], meshes(g)); }
/** A dug plot, tilled or sown (s: residents.ts PLOTS), and its four plants, each turned its own way, with their fruit when that is ripe. */
// (just sown: the seed is under the earth, which is heaped higher than the old slab was: nothing shows till it has grown a little)
const NONE: Fits = [];
export function dressPlot(T: Things2, pl: { g: THREE.Group; soil: THREE.Mesh; crops: THREE.Group[]; s: number }) {
  pl.crops.forEach((c, k) => { const turn = M([0, 0, 0], [0, 6.28 * place(pl.g.position.x, pl.g.position.z, k), 0]), green = [{ ...fit('sakumotsu', 'green', turn), up: 0.045 }], ripe = [{ ...fit('sakumotsu', 'ripe', turn), up: 0.045 }], fruit = c.getObjectByName('fruit'); T.wear(c, () => (fruit?.visible ? ripe : c.scale.x < 0.31 ? NONE : green), meshes(c)); });
// (the dug earth itself: ocean/ground-bits.ts soilLook, which heaps it on the sand as that lies there)
}
/** One of the things in the store, once it is put in its place there. */
const STORE: Record<string, () => Fits> = {
  green_pot: () => [fit('tsubo', 'green', M([0, 0, 0], [0, 0, 0], 0.9))], dry_pot: () => [fit('tsubo', 'dry', M([0, 0, 0], [0, 0.7, 0], 0.9))], fired_pot: () => [fit('tsubo', 'fired', M([0, 0, 0], [0, 1.9, 0], 0.9))],
  pot_sherds: () => [fit('tsubo', 'sherds')], coconut_oil: () => [fit('tsubo', 'oil')], coconut_milk: () => [fit('sekkai', 'milk')], wood_ash: () => [fit('sekkai', 'ash')], limestone: () => [fit('sekkai', 'stone')],
  raw_clay: () => [fit('tsuchi', 'lump')], bamboo: () => [fit('takezao', 'store')], reed: () => [fit('ashi', 'reed')], firewood: () => [fit('takigi', 'bundle')],
  coconut: () => [[-0.13, 0.093, 0, 0.4], [0.115, 0.093, 0.02, 2.2], [0.0, 0.262, 0.01, 1.2]].map(([x, y, z, r]) => fit('coconut', 'whole', M([x, y, z], [0, r + Math.PI / 2, 0]))),
};
export function dressStore(T: Things2, id: string, o: THREE.Object3D, ground: (x: number, z: number) => number) {
  const f = STORE[id]?.(); if (!f) return;
  // (the store's things are all put at one height, whatever the sand does under each: let down, or up, to lie on it)
  const p = o.parent!; p.updateWorldMatrix(true, false); const w = p.localToWorld(new THREE.Vector3(o.position.x, 0, o.position.z)), up = ground(w.x, w.z) - w.y;
  T.wear(o, f.map((x) => ({ ...x, m: undo(o, x.m ?? new THREE.Matrix4()), up })), meshes(o));
}
/** The woodpile, the pot fire, the pot on its three stones, the pot by the shelf (residents.ts makeCraft). */
export function dressCraft(T: Things2, c: { stack: THREE.Group; logs: THREE.Mesh[]; heap: THREE.Group; firePot: THREE.Mesh; glow: THREE.Object3D; boil: THREE.Group; steam: THREE.Object3D[]; idle: THREE.Object3D }) {
  const logs = new Set<THREE.Object3D>(c.logs), steam = new Set(c.steam);
  T.wear(c.stack, [fit('makigoya', 'whole')], c.stack.children.filter((m) => !logs.has(m)));
  c.logs.forEach((m, k) => T.wear(m, [fit('takigi', 'log', M([0, 0, 0], [0, k * 2.4, 0]))]));   // (each rolled its own way, about its length)
  T.wear(c.heap, [fit('noyaki', 'heap')], c.heap.children.filter((m) => m !== c.firePot && m !== c.glow));
  const dry = [fit('tsubo', 'dry')], fired = [fit('tsubo', 'fired')], u = (c.firePot.material as THREE.ShaderMaterial).uniforms;
  T.wear(c.firePot, () => ((u?.uCol?.value.r ?? 0) > 0.84 ? fired : dry));   // (as red as today's colour makes it by the fire's heat)
  T.wear(c.boil, [...[0, 1, 2].map((k) => fit('ishi', 'whole', M([Math.cos(k / 3 * 6.28) * 0.2, 0.045, Math.sin(k / 3 * 6.28) * 0.2], [0, -k / 3 * 6.28, 0], 0.7))), fit('tsubo', 'cook', M([0, 0.14, 0], [0, 0, 0], 1.1))], c.boil.children.filter((m) => !steam.has(m)));
  T.wear(c.idle, [fit('tsubo', 'cook')], meshes(c.idle));
}
/** A stone from the sea in a wall, a heap, a nest or a ledge (i: its number there). */
export function dressStone(T: Things2, m: THREE.Mesh, r: number) { T.wear(m, [wet(fit('ishigaki', abcd[Math.min(3, Math.floor(r * 4))]))]); }
/** The wall by the house: its stones together as one wall laid dry (drywall2.ts); catcher: the rain-catcher, which stands in its line. */
export function dressWall(T: Things2, stones: THREE.Mesh[], catcher: THREE.Object3D, ground: (x: number, z: number) => number) {
  const m = stones[0]; if (!m) return; m.updateMatrix(); const back = m.matrix.clone().invert(), of: (Fits | null)[] = [null, null];
  T.wear(m, () => { const k = catcher.visible ? 1 : 0; if (!of[k]) { const w = wallModel({ stones: stones.map((q) => ({ x: q.position.x, z: q.position.z })), catcher: k ? { x: catcher.position.x, z: catcher.position.z } : null, ground }); of[k] = [fit(w.id, 'whole', back.clone().multiply(new THREE.Matrix4().setPosition(w.at)))]; } return of[k]; }, stones);
}
export function dressBoard(T: Things2, m: THREE.Mesh) { T.wear(m, [fit('ita', 'board')]); }
export function dressLog(T: Things2, m: THREE.Mesh) { T.wear(m, [fit('maruta', 'whole')]); }
export function dressPit(T: Things2, g: THREE.Group, cm: number) { T.wear(g, [fit('nendo-ike', 'whole', M([0, 0, 0], [0, 0, 0], [cm / 50, 1, cm / 50]))], meshes(g)); }
/** The oil lamp's dish: on a stand of its own (it is put .75 over the ground, where no board is). */
export function dressLamp(T: Things2, g: THREE.Group, dish: THREE.Mesh) { T.wear(g, [fit('abura-zara', 'whole'), fit('abura-zara', 'stand', M([0, -0.75, 0]))], [dish]); }

/** What the old bodies carry and eat, by name (models.ts, creatures.ts); a body the acting has taken over is left alone. */
export function dressBody(T: Things2, root: THREE.Object3D) {
  const is: Record<string, Fit> = { hammer: fit('dot-dogu', 'hammer'), axe: fit('dot-dogu', 'axe', M([0, 0, 0], [0, 0, Math.PI])), hoe: fit('dot-dogu', 'hoe'), urchin: wet(fit('uni', 'whole')), crab: wet(fit('kani-esa', 'whole')), clam: wet(fit('nimaigai', 'whole')),
    carry: fit('maruta', 'whole', M([0, 0, -0.02], [0, 0, 0], 0.82)) };
  root.traverse((o) => { const n = /^thing:(.+)$/.exec(o.name)?.[1]; if (!n) return; if (is[n]) T.wear(o, [is[n]], meshes(o));
    else if (n === 'rakko-stone') T.wear(o, [wet(fit('rakko-ishi', 'whole', new THREE.Matrix4().makeScale(1 / o.scale.x, 1 / o.scale.y, 1 / o.scale.z)))], meshes(o)); });   // (today's is a ball drawn out: its size is in its scale)
}

/** The work with husk, fibre, rope and leaf, and the sail's (coir-look.ts sets, by its own keys). */
const COIR: Record<string, [string, string]> = {
  'fiber-bundle/wet': ['yashi-seni', 'wet'], 'fiber-bundle/dry': ['yashi-seni', 'dry'], 'fiber-bundle/wet/hung': ['yashi-seni', 'wet-hung'], 'fiber-bundle/dry/hung': ['yashi-seni', 'dry-hung'],
  'wet-husk/wet': ['yashi-gara', 'soaked-wet'], 'wet-husk/dry': ['yashi-gara', 'soaked-dry'], 'partial-husk/wet': ['yashi-gara', 'beaten-wet'], 'partial-husk/dry': ['yashi-gara', 'beaten-dry'],
  'yarn/fuzzy': ['nawa', 'fuzzy'], 'yarn/smooth': ['nawa', 'smooth'], 'cord/smooth': ['nawa', 'rope'], 'cord/frayed': ['nawa', 'frayed'], 'cord/broken': ['nawa', 'broken'],
  'fixture/beat-board': ['tataki-dai', 'board'], 'fixture/drying-rack': ['tataki-dai', 'rack'],
  'pandanus-leaves/fresh': ['adan-ha', 'fresh'], 'pandanus-leaves/drying': ['adan-ha', 'drying'], 'pandanus-leaves/dry': ['adan-ha', 'dry'], 'pandanus-strips/dry': ['adan-ha', 'strips'], 'leaf-scrap/dry': ['adan-ha', 'scrap'],
  'sail-mat/weaving': ['ho', 'weaving'], 'sail-mat/done': ['ho', 'done'], 'sail-mat/torn': ['ho', 'torn'], 'bamboo-mast/cut': ['hobashira', 'cut'], 'bamboo-mast/broken': ['hobashira', 'broken'],
};
// (long flat things, laid level today and half under a sloping sand: half their length and half their width)
const FLAT: Record<string, [number, number]> = { 'sail-mat/weaving': [0.7, 0.8], 'sail-mat/torn': [0.62, 0.8], 'sail-mat/done': [0.62, 0.07], 'bamboo-mast/cut': [1.2, 0.04], 'bamboo-mast/broken': [1.2, 0.04],
  'pandanus-leaves/fresh': [0.55, 0.15], 'pandanus-leaves/drying': [0.55, 0.15], 'pandanus-leaves/dry': [0.55, 0.15], 'pandanus-strips/dry': [0.4, 0.08], 'leaf-scrap/dry': [0.2, 0.12] };
/** The same place, tilted as the sand lies under it; what is not on the sand (aboard the raft, stood up) as it was. */
function lay(m: THREE.Matrix4, [hx, hz]: [number, number], ground: (x: number, z: number) => number) {
  const e = m.elements, s = Math.hypot(e[0], e[1], e[2]); if (e[5] / s < 0.99 || Math.abs(e[13] - ground(e[12], e[14])) > 0.12) return m;
  // (the plane nearest the heights at five by five points under it, then up till little of the sand comes through)
  const at: [number, number, number][] = []; let a = 0, b = 0, c = 0, uu = 0, ww = 0;
  for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const u = i / 2 * hx, w = k / 2 * hz, h = ground(e[12] + e[0] * u + e[8] * w, e[14] + e[2] * u + e[10] * w) - e[13]; at.push([u, w, h]); a += h / 25; b += h * u; c += h * w; uu += u * u; ww += w * w; }
  b /= uu; c /= ww; let over = 0; for (const [u, w, h] of at) over = Math.max(over, h - (a + b * u + c * w));
  const X = new THREE.Vector3(e[0], b, e[2]).normalize(), Z = new THREE.Vector3(e[8], c, e[10]).normalize(), Y = new THREE.Vector3().crossVectors(Z, X).normalize(); Z.crossVectors(X, Y);
  return new THREE.Matrix4().makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(e[12], e[13] + a + Math.min(over, 0.05) * 0.8, e[14]);
}
export function dressCoir(T: Things2, look: { sets: Record<string, THREE.InstancedMesh[]>; tick: () => void }, ground: (x: number, z: number) => number) {
  T.ticks.push(look.tick);   // (its own hook hangs on one of its meshes being drawn)
  for (const k in COIR) {
    const ms = look.sets[k], [id, state] = COIR[k]; if (!ms?.length) continue;
    const flat = FLAT[k];
    if (k !== 'sail-mat/done') { if (flat) T.wearMoved(ms[0], { id, state }, (m) => lay(m, flat, ground), ms.slice(1)); else T.wearEach(ms[0], { id, state }, ms.slice(1)); continue; }
    // (the finished mat stood up against the mast is another shape: furled round it, its length already upright)
    const up = (m: THREE.Matrix4) => Math.abs(m.elements[1]) > 0.9, turn = M([0, 0, 0], [0, 0, -Math.PI / 2]);
    T.wearMoved(ms[0], { id, state }, (m) => (up(m) ? null : lay(m, flat, ground))); T.wearMoved(ms[0], { id, state: 'furled' }, (m) => (up(m) ? m.multiply(turn) : null));
  }
}
