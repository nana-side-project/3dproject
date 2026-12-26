// The small things only Lantern handles, as plain shapes made once at load: what the props library is given for it (the island's own stone, coconut,
// log and jar come from the island). Every piece of a set has its own name, since each name is one mesh. No drawing from Math.random.
import * as THREE from 'three';
import { hk } from './math';

const H = Math.PI / 2, cyl = (r: number, r2: number, h: number, x = 0, z = 0) => { const g = new THREE.CylinderGeometry(r, r2, h, 14, 3); if (x) g.rotateX(x); if (z) g.rotateZ(z); return g; };
const lathe = (p: number[][], n = 28) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** Unevenness of its own, fixed for a seed. */
const rough = (g: THREE.BufferGeometry, by: number, seed: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = 1 + by * (Math.sin(a * 3 + seed) + 0.6 * Math.sin(a * 7 + seed * 2) + 0.5 * Math.sin(p.getY(i) * 60 + a * 2)); p.setXYZ(i, p.getX(i) * r, p.getY(i) * (1 + by * Math.sin(a * 5 + seed)), p.getZ(i) * r); } g.computeVertexNormals(); return g; };
function leaf(seed: number) { const g = new THREE.PlaneGeometry(0.36, 0.17, 12, 6); g.rotateX(-H); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.18, w = p.getZ(i) / 0.085, k = Math.sqrt(Math.max(0, 1 - u * u * 0.98)); p.setZ(i, w * 0.085 * k); p.setY(i, 0.012 - 0.03 * u * u + 0.014 * w * w + 0.004 * Math.sin(u * 14 + seed)); } g.computeVertexNormals(); return g; }
/** A dug hole as it can be shown on sand that is not cut: a dark hollow within a bank of what was thrown up. Size 1 = the finished one. */
const hole = () => rough(lathe([[0.5, -0.01], [0.42, 0.028], [0.35, 0.07], [0.3, 0.085], [0.25, 0.05], [0.19, 0.012], [0.1, 0.006], [0.001, 0.006]], 36), 0.035, 2.1);
export interface Shape { geo: () => THREE.BufferGeometry; color: number; rough?: number; twoSided?: boolean }
export const THINGS: Readonly<Record<string, Shape>> = {
  bamboo: { geo: () => cyl(0.03, 0.028, 0.5, 0, H), color: 0xb9ad62 }, blade: { geo: () => new THREE.BoxGeometry(0.01, 0.028, 0.07), color: 0x55595e, rough: 0.4 },
  cord: { geo: () => rough(cyl(0.013, 0.013, 0.2, H), 0.06, 1), color: 0xcdb98a }, clay: { geo: () => { const g = new THREE.SphereGeometry(0.11, 24, 14); g.scale(1, 0.5, 1); return rough(g, 0.02, 3); }, color: 0x8d6a4c }, hole: { geo: hole, color: 0xbfa77c }, pit: { geo: () => rough(lathe([[0.26, 0.05], [0.235, 0.035], [0.19, 0.016], [0.1, 0.01], [0.001, 0.01]], 30), 0.03, 2.1), color: 0x5d4a34 },
  pot: { geo: () => lathe([[0.001, 0], [0.08, 0], [0.095, 0.06], [0.09, 0.11], [0.081, 0.113], [0.083, 0.06], [0.07, 0.015], [0.001, 0.012]]), color: 0x8d6a4c, twoSided: true },
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`pole${i}`, { geo: () => cyl(0.012, 0.014, 0.3 + 0.01 * hk(i, 3)), color: 0xb9ad62 }])), ...Object.fromEntries([0, 1].map((i) => [`leaf${i}`, { geo: () => leaf(i), color: 0x5d7d3e, twoSided: true }])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`log${i}`, { geo: () => rough(cyl(0.036 + 0.008 * hk(i, 1), 0.04 + 0.008 * hk(i, 2), 0.36 + 0.06 * hk(i, 4), 0, H), 0.05, i), color: [0x8a7358, 0x96816a, 0x7d6850][i % 3] }])),
};
/** Meshes for the props library, by name. Make them inside `quietly`. */
export function shape(name: string, made: (s: Shape) => THREE.Material = (s) => new THREE.MeshStandardMaterial({ color: s.color, roughness: s.rough ?? 0.95, side: s.twoSided ? THREE.DoubleSide : THREE.FrontSide })) { const s = THINGS[name]; return s ? { geo: s.geo(), mat: made(s) } : null; }
