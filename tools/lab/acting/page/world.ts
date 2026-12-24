// What the film page's island is made of: light, ground, shapes. Its own plain materials, not the island's.
import * as THREE from 'three';
import { coconutGeo, driftwoodGeo, shellGeo, stoneGeo } from '../../../../src/robots/items';
import { makeHouseLook } from '../../../../src/robots/house';
import { plainTools, type Library } from '../../../../src/robots/acting/props';
import { THINGS, shape as small } from '../../../../src/robots/acting/lantern-things';
import type { Grip } from '../../../../src/robots/acting/types';

const M: Record<string, THREE.Material> = {}; const std = (n: string, color: number, r = 0.85, both = false) => M[n] ??= new THREE.MeshStandardMaterial({ color, roughness: r, side: both ? THREE.DoubleSide : THREE.FrontSide });
export const mats = { wood: std('wood', 0x8d7560), wood2: std('wood2', 0x6f5a48), drift: std('drift', 0xcfc3ad), shell: std('shell', 0xf2d9c4, 0.5), stone: std('stone', 0xa49a8c), coconut: std('coconut', 0x8a6640), grass: std('grass', 0xb0a055, 1), iron: std('iron', 0x59616a, 0.4), rope: std('rope', 0xb79a62), pad: std('pad', 0xc26a35), bit: std('bit', 0xffffff), sand: std('sand', 0xd9c9a6), leaf: std('leaf', 0x5b8a48) };
/** A ball of spines. */
const urchin = () => { const g = new THREE.IcosahedronGeometry(0.045, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.38 * (Math.abs(Math.sin(p.getX(i) * 400 + p.getY(i) * 170) * Math.cos(p.getZ(i) * 310))); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
const G: Record<string, THREE.BufferGeometry> = {};
export const geo = (k: string): THREE.BufferGeometry => G[k] ??= k === 'wood' ? driftwoodGeo() : k === 'stone' ? stoneGeo() : k === 'coconut' || k === 'drift0' ? coconutGeo() : k === 'drift1' ? new THREE.DodecahedronGeometry(0.1, 0) : k === 'drift2' ? new THREE.CylinderGeometry(0.035, 0.05, 0.3, 8) : k === 'drift3' || k === 'seabean' ? new THREE.SphereGeometry(0.08, 10, 6).scale(1, 0.45, 0.85) : k === 'urchin' ? urchin() : k === 'crab' ? new THREE.SphereGeometry(0.05, 10, 6).scale(1, 0.45, 0.75) : k === 'clam' ? new THREE.SphereGeometry(0.045, 10, 6).scale(1, 0.5, 0.85) : k === 'shell' ? shellGeo()
  : k === 'piece' ? new THREE.CylinderGeometry(0.045, 0.045, 1.9, 8) : k === 'post' ? new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8) : k === 'long' ? new THREE.CylinderGeometry(0.035, 0.0385, 2.62, 8) : k === 'plank' ? new THREE.BoxGeometry(0.6, 0.05, 0.36) : k === 'grass' ? new THREE.CylinderGeometry(0.14, 0.09, 0.9, 9) : new THREE.BoxGeometry(0.1, 0.1, 0.1);
export const matOf = (k: string) => k === 'drift0' ? mats.coconut : k === 'drift3' || k === 'seabean' ? std('bean', 0x4a2c1c) : k === 'urchin' ? std('urchin', 0x2b1f33) : k === 'crab' ? std('crab', 0xb4522e) : k === 'clam' ? std('clam', 0xb9ab96) : /^drift/.test(k) ? mats.drift : k === 'wood' ? mats.drift : (mats as any)[k] ?? (k === 'piece' || k === 'post' || k === 'long' || k === 'plank' ? mats.wood : mats.stone);
const SHAPES = ['drift0', 'drift1', 'drift2', 'drift3', 'urchin', 'crab', 'clam', 'wood', 'stone', 'coconut', 'shell', 'piece', 'post', 'long', 'plank', 'grass'];
const side = (y: number, s: number, z = 0): Grip => ({ p: { x: 0, y, z }, along: { x: 0, y: 1, z: 0 }, out: { x: 0, y: 0, z: s }, r: 0.045, as: 'bar' });
const GRIPS: Record<string, Grip[]> = { piece: [side(0.32, -1, -0.045), side(-0.32, -1, -0.045)], post: [side(-0.28, -1, -0.055), side(0.02, -1, -0.055)] };
export const lib: Library = { shape: (n) => SHAPES.includes(n) ? { geo: geo(n), mat: matOf(n), grips: GRIPS[n] } : THINGS[n] ? { ...small(n)!, grips: undefined } : null, tool: (n) => plainTools(mats.wood2, mats.iron, mats.pad)[n] ?? null };
export const NAMES = [...SHAPES, ...Object.keys(THINGS).filter((n) => n !== 'blade'), 'fork', 'axe', 'hoe', 'hammer', 'mallet', 'sickle', 'plane', 'blade'];

/** Dot's hut as far as piece n (residents.ts 334-353), round its own middle. */
export function hutParts(): THREE.Mesh[] {
  const out: THREE.Mesh[] = [], add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; o.visible = false; out.push(o); };
  for (const [x, z] of [[-0.9, -0.7], [0.9, -0.7], [0.9, 0.7], [-0.9, 0.7]]) add(geo('post'), mats.wood, x, 0.85, z);
  for (const [x, z, ry, l] of [[0, -0.7, 0, 1.9], [0.9, 0, Math.PI / 2, 1.5], [0, 0.7, 0, 1.9], [-0.9, 0, Math.PI / 2, 1.5]] as number[][]) add(new THREE.CylinderGeometry(0.045, 0.045, l, 8), mats.wood2, x, 1.66, z, 0, ry, Math.PI / 2);
  return out;
}
export const house = () => { const h = makeHouseLook({ wood: mats.wood, wood2: mats.wood2, mk: (hex, _s, both) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9, side: both ? THREE.DoubleSide : THREE.FrontSide }) }); h.group.traverse((o) => { o.castShadow = o.receiveShadow = true; }); return h; };

export function stage() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbfd6de); scene.fog = new THREE.Fog(0xbfd6de, 18, 60);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.6); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -7; c.right = c.top = 7; c.near = 1; c.far = 30; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.015; scene.add(sun, sun.target, new THREE.HemisphereLight(0xd6e8f2, 0xa9997c, 1.5));
  const g = new THREE.PlaneGeometry(120, 120, 1, 1); g.rotateX(-Math.PI / 2);
  // (a fine grain on the sand, so that a sliding foot shows)
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d')!; x.fillStyle = '#d6c6a4'; x.fillRect(0, 0, 512, 512); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '120,100,70' : '255,248,225'},${0.12 + rnd() * 0.2})`; const s = 1 + rnd() * 3; x.fillRect(rnd() * 512, rnd() * 512, s, s); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
  return { scene, sun, ground };
}
/** Dot's bench: a split trunk on four legs, its top .47 m high. */
export function bench() { const g = new THREE.Group(), add = (a: number, b: number, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mats.wood2); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); }; add(1.3, 0.06, 0.3, 0, 0.44, 0); for (const x of [-0.52, 0.52]) for (const z of [-0.1, 0.1]) add(0.06, 0.41, 0.06, x, 0.205, z); return g; }
