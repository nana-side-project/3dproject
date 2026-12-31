// Which model stands for which of today's shapes, and how it sits there: the beach's things, tools, food, fibre, rope and
// daily things in look 2 (robots/things2.ts draws them; docs/proposals/look-sample/reports/bank-items.md says why each
// turn and shift). Called from where today's shapes are made, one line there each. Nothing here is read by the island.
import * as THREE from 'three';
import { MODELS2 } from '../render/models2';
import { wallModel } from './drywall2';
import { mulberry32 } from '../core/math';
import { look2Gone, look2Own } from '../render/light2';
import { quietly } from '../render/model-file';
import { litter } from './acting/litter';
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
/** What comes off the wood, on the bench and at its foot: curls, a few ends of boards, pegs. As much of it as acting/litter.ts says, each
 *  piece in its own place; the strip along his side of the bench, where the work lies, is kept clear. Drawing only. */
function dressLitter(T: Things2, bench: THREE.Group, ground: (x: number, z: number) => number) {
  const r = mulberry32(5011), of = (a: number, b: number) => a + (b - a) * r(), TOP = 0.495, on: THREE.Matrix4[] = [], foot: THREE.Matrix4[] = [];
  for (let i = 0; i < 26; i++) { const s = of(1.5, 2.5); on.push(M([of(-0.5, 0.3), TOP + 0.0055 * s, of(-0.135, 0.045)], [of(-0.25, 0.25), of(0, 6.28), of(-0.2, 0.2)], s)); }
  for (let i = 0; i < 34; i++) { const s = of(1.5, 2.8), a = of(0, 6.28), d = 0.31 + 0.5 * r() * r() + 0.08 * r(); foot.push(M([Math.cos(a) * d * 1.25, 0.005 * s, Math.sin(a) * d], [of(-0.3, 0.3), of(0, 6.28), of(-0.25, 0.25)], s)); }
  const curls = [...on, ...foot].map((m, i) => ({ m, low: i >= on.length, at: r() })).sort((a, b) => a.at - b.at), bits = (m: THREE.Matrix4[], low = false) => m.map((q) => ({ m: q, low, at: 0 }));
  const board = (x: number, y: number, z: number, turn: number, long: number, wide: number, tip = 0) => M([x, y, z], [0, turn, tip], [long / 0.9, 0.42, wide / 0.14]), peg = (x: number, y: number, z: number, turn: number) => M([x, y, z], [0, turn, Math.PI / 2], [0.42, 0.243, 0.42]);
  const crowd = (all: { m: THREE.Matrix4; low: boolean; at: number }[], o: { id: string; state: string; shadow?: boolean }) => {
    const src = quietly(() => { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), all.length); m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.layers.mask = 0; look2Gone.add(m); look2Own.add(m.material); return m; }), W = new THREE.Matrix4(), p = new THREE.Vector3(), was = new THREE.Matrix4(); let n0 = -1;
    T.root.add(src); T.wearEach(src, o); T.ticks.push(() => {
      src.visible = bench.visible && (bench.parent?.visible ?? true); let n = 0; while (n < all.length && all[n].at <= 0.3 + 0.7 * litter.k) n++;
      if (n === n0 && was.equals(bench.matrixWorld)) return; if (!was.equals(bench.matrixWorld)) { was.copy(bench.matrixWorld); all.forEach((q, i) => { W.multiplyMatrices(was, q.m); if (q.low) { p.setFromMatrixPosition(W); W.elements[13] = ground(p.x, p.z) + q.m.elements[13]; } src.setMatrixAt(i, W); }); }
      n0 = src.count = n; src.instanceMatrix.needsUpdate = true;
    });
  };
  crowd(curls, { id: 'ita', state: 'chip', shadow: false });
  crowd([...bits([board(0.4, TOP + 0.013, -0.075, 0.12, 0.23, 0.085), board(0.42, TOP + 0.038, -0.068, -0.3, 0.19, 0.08), board(0.21, TOP + 0.013, -0.09, 1.25, 0.09, 0.07)]), ...bits([board(0.56, 0.012, -0.22, 0.7, 0.24, 0.09), board(0.72, 0.012, 0.3, -0.5, 0.15, 0.08)], true)], { id: 'ita', state: 'board' });
  crowd([...bits([peg(-0.42, TOP + 0.017, -0.09, 0.2), peg(-0.4, TOP + 0.017, -0.055, 0.05), peg(-0.41, TOP + 0.047, -0.073, 0.5), peg(0.05, TOP + 0.017, -0.1, 0.9)]), ...bits([peg(0.74, 0.013, 0.12, 1.1)], true)], { id: 'koya-kui', state: 'whole' });
  let t0 = performance.now(); T.ticks.push(() => { const t = performance.now(); litter.rest(Math.min(0.1, (t - t0) / 1000)); t0 = t; });
}
/** The bundle of thatch as it is carried. (A plank or a pole in the hand is a piece of the pier, the hut or the house on its way: drawn by whoever draws those.) */
export function dressCarried(T: Things2, grass: THREE.BufferGeometry) {
  T.shape(grass, fit('ashi', 'thatch'));
}
/** Shells and stones laid out one by one: Rakko's pile, Lantern's cairns. */
const CAIRN_Y = [0.075, 0.2235, 0.339, 0.4215];
export function dressPiles(T: Things2, pile: THREE.InstancedMesh, cairns: THREE.InstancedMesh, ground: (x: number, z: number) => number) {
  // (his treasure thrown together: a low heap about the place of the first, whelks among the valves, no two of a size, the last ones tumbled down its side)
  const at = new THREE.Vector3(), heap = (whelk: boolean) => (m: THREE.Matrix4, i: number) => {
    if (!i) at.setFromMatrixPosition(m); const r = place(i * 1.37, 3.1), r2 = place(i * 0.71, 8.3); if ((r < 0.34) !== whelk) return null;
    const n = pile.count, R = 0.046 * Math.sqrt(n) + 0.03, out = i % 9 === 8, d = out ? R * (1.05 + 0.5 * r2) : R * Math.sqrt((i % 40 + 0.5) / Math.min(n, 40)) * (i < 40 ? 1 : 0.62), a = i * 2.4 + r, x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d;
    const h = out ? 0 : 0.56 * R * Math.max(0, 1 - d / R) * (i < 40 ? 0.72 : 1), s = whelk ? 0.55 + 0.6 * r2 : 0.5 + 0.75 * r2, lean = 0.5 * Math.min(1, h * 12);
    return M([x, ground(x, z) + h + 0.004, z], [(r2 - 0.5) * 0.5 + Math.sin(a) * lean, r * 40, (r - 0.5) * 0.4 - Math.cos(a) * lean], [s, s * (whelk ? 1 : 0.7), s]);
  };
  T.wearMoved(pile, { id: 'kai', state: 'pile' }, heap(false)); T.wearMoved(pile, { id: 'kai', state: 'top' }, heap(true));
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
/** The field's crop, ハマササゲ (art/objects/hamasasage): the state from each growth on. A later one is the earlier with more leaves, runners
 *  and pods on it, all at their true size: today's sizing of the plants (residents.ts drawField) is not for it. The specification's own steps
 *  (.25 .5 .6 .75 1) come to all four plants at once; between them each has its own moment, so a plot does not change as one. */
const CROP: [number, string, number][] = [[0, 'sown', 0], [0.08, 'g12', 0.06], [0.25, 'g25', 0], [0.34, 'g37', 0.08], [0.5, 'g50', 0], [0.6, 'g60', 0], [0.75, 'g75', 0], [0.84, 'g88', 0.08], [1, 'g100', 0]];
/** A plot's four plants. growth: 0 to 1 while sown; withered: how far on it was when a storm took it (0: none did); ground: the sand's height. */
export function dressPlot(T: Things2, pl: { g: THREE.Group; soil: THREE.Mesh; crops: THREE.Group[]; s: number }, growth: () => number, withered: () => number, ground: (x: number, z: number) => number) {
  const G = pl.g.position, turn = pl.g.rotation.y, c = Math.cos(turn), s = Math.sin(turn), h = (x: number, z: number) => ground(G.x + x * c + z * s, G.z - x * s + z * c) - G.y;
  pl.crops.forEach((crop, k) => {
    // (as the sand slopes under it, and turned by quarters: it fills a square, and four of them the plot)
    const { x, z } = crop.position, d = 0.25, up = new THREE.Vector3(h(x - d, z) - h(x + d, z), 2 * d, h(x, z - d) - h(x, z + d)).normalize(), q = Math.floor(4 * place(G.x, G.z, k)), own = place(G.x, G.z, k + 9);
    const at = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)).multiply(M([0, 0, 0], [0, q * Math.PI / 2, 0]));
    const is = Object.fromEntries([...CROP.map((e) => e[1]), 'dry', 'dry-young'].map((n) => [n, [fit('hamasasage', n, at)]])), none: Fits = [], peg = quietly(() => new THREE.Object3D()); pl.g.add(peg); let of: THREE.BufferGeometry | null = null;
    T.wear(peg, () => {
      if (of !== pl.soil.geometry) { of = pl.soil.geometry; peg.position.set(x, pl.soil.position.y + earthAt(of, x, z), z); }   // (the earth is heaped anew once, when it is dug: ocean/ground-bits.ts shapeSoil)
      if (pl.s !== 2) { const w = pl.s === 1 ? withered() : 0; return w > 0.55 ? is.dry : w > 0.25 ? is['dry-young'] : none; }
      const g = growth(); let n = 'sown'; for (const [from, name, late] of CROP) if (g >= from + late * own) n = name; return is[n];
    }, meshes(crop));
  });
}
/** How high a plot's heaped earth lies at a place of its own: the mean of its points within 7 cm. */
function earthAt(g: THREE.BufferGeometry, x: number, z: number) { const p = g.getAttribute('position'); let n = 0, y = 0; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 0.07) { n++; y += p.getY(i); } return n ? y / n : 0.04; }
// (the dug earth itself: ocean/ground-bits.ts soilLook, which heaps it on the sand as that lies there)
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
