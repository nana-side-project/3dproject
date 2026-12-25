// What the four hold, work on and put down, drawn with the made models (robots/things2.ts, robots/built2.ts): the thing in
// the hand is the one that lay on the sand, and the one that is put up. The acting's own shapes stay as what is moved and
// measured; each has a model of the bank under it, and is not drawn itself while that is there. Only what no model is made
// for keeps its own shape (a dug hole, a hollowed pit, a fruit, seeds, one cut bamboo, the thin poles of a small still, a slate).
import * as THREE from 'three';
import type { Things2, Fits } from '../things2';
import type { Grip, Id } from './types';

/** Of the hut, the house and the pier: today's shape of a piece, by which its model is known (built2.ts byGeo). */
export interface Pieces { hut: readonly THREE.BufferGeometry[]; post: THREE.BufferGeometry; rafter: THREE.BufferGeometry; plank: THREE.BufferGeometry }
export interface Made { things: Things2; pieces: Pieces | null }
export interface Entry { geo: THREE.BufferGeometry; mat: THREE.Material; grips?: Grip[] }

const H = Math.PI / 2;
type P3 = readonly [number, number, number];
const M = (p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
const fit = (id: string, state: string, m?: THREE.Matrix4): Fits => [{ id, state, m }];

/** Which model a shape of the acting's own is, and how it sits in it. */
const IS: Readonly<Record<string, () => Fits>> = {
  seastone: () => fit('ishigaki', 'a', M([0, 0, 0], [0, 0, 0], 0.62)),
  tuft: () => fit('ashi', 'thatch', M([0, 0, 0], [0, 0, 0], [0.32, 0.42, 0.32])),
  husk: () => fit('yashi-gara', 'soaked-wet', M([0, -0.034, 0], [0, 0, 0], 1.15)),
  peg: () => fit('koya-kui', 'whole', M([0, 0, 0], [0, 0, 0], [0.42, 0.243, 0.42])),
  jar: () => fit('tsubo', 'oil'), pot: () => fit('tsubo', 'green', M([0, 0, 0], [0, 0, 0], [0.56, 0.42, 0.56])),
  cane: () => fit('hobashira', 'cut', M([0.018, 0, 0], [0, 0, H], 0.52)),
  cord: () => fit('dot-dogu', 'rope', M([0, 0, -0.1], [0, 0, 0], [1.6, 1.6, 0.2])),
  leaf: () => fit('adan-ha', 'fresh', M([-0.026, 0, 0], [0, 0, 0], [0.28, 0.5, 0.42])), leaf0: () => fit('adan-ha', 'fresh', M([-0.026, 0, 0], [0, 0, 0], [0.28, 0.5, 0.42])), leaf1: () => fit('adan-ha', 'fresh', M([0.026, 0, 0], [0, Math.PI, 0], [0.28, 0.5, 0.42])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`log${i}`, () => fit('takigi', 'log', M([0, 0, 0], [i * 1.3, 0, H], [0.58, 0.39, 0.58]))])),
};
/** The one lump of clay is a ball in Dot's hand, a flattened one before Lantern. */
const CLAY: Partial<Record<Id, () => Fits>> = { dot: () => fit('tsuchi', 'lump', M([0, -0.034, 0], [0, 0, 0], 0.32)), lantern: () => fit('tsuchi', 'lump', M([0, -0.055, 0], [0, 0, 0], 0.5)) };
/** What is a piece of something built: whose shape, and how that is turned and sized to lie as the acting's own does. */
const PIECE: Readonly<Record<string, (p: Pieces) => { geo: THREE.BufferGeometry; m?: THREE.Matrix4 }>> = {
  post: (p) => ({ geo: p.hut[0] }), piece: (p) => ({ geo: p.hut[4] }), beam: (p) => ({ geo: p.hut[4] }), 'beam-short': (p) => ({ geo: p.hut[5] }), stake: (p) => ({ geo: p.hut[18] }), 'piece-short': (p) => ({ geo: p.hut[19], m: M([0, 0, 0], [0, 0, H]) }),
  // (long along x and wide along z: long along y and wide along x)
  board: (p) => ({ geo: p.hut[8], m: new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)) }),
  'long-post': (p) => ({ geo: p.post }), long: (p) => ({ geo: p.rafter }), plank: (p) => ({ geo: p.plank, m: M([0, 0, 0], [0, 0, 0], [0.52, 0.7, 0.34]) }),
};
/** Meshes that borrow the geometry of a piece: for built2.ts, which draws the piece's model where they are. */
export const loose: THREE.Mesh[] = [];

/** The mesh of a shape by its name, dressed; or what it is put into, if its model lies another way. (Inside quietly.) */
export function madeMesh(name: string, g: Entry, id: Id, w: Made | null): THREE.Object3D {
  const own = () => new THREE.Mesh(g.geo, g.mat); if (!w) return own();
  const p = w.pieces && PIECE[name]?.(w.pieces); if (p) { const m = new THREE.Mesh(p.geo, g.mat); loose.push(m); if (!p.m) return m; const o = new THREE.Group(); p.m.decompose(m.position, m.quaternion, m.scale); o.add(m); return o; }
  const f = name === 'clay' ? CLAY[id] : IS[name]; if (f && !w.things.fitsOf(g.geo)?.length) { if (name === 'seastone') g.geo = g.geo.clone(); w.things.shape(g.geo, f()); }
  // (a stone out of the sea is another shape than one off the beach, though today they are one)
  else if (name === 'seastone') { g.geo = g.geo.clone(); w.things.shape(g.geo, IS.seastone()); }
  const m = own(); w.things.wearShape(m); return m;
}
