// The reef far off, seen from the air through the sea's own shimmer: lighter shapes of the same corals, and further still
// one plain mound for every colony and rock of a stretch, all drawn at once. Which is drawn when: ocean/reef-cull.ts.
//  - A colony's far shape stands on the same instance as the one near: the same place, size, colours.
//  - Never used under the water, nor for anything but drawing: what a coral's size and place are worked out from
//    (build.ts coralTop, substrate.ts) is the near shapes, untouched.
//  - Everything here is made with ids of its own (quiet), so the world's Math.random draws stay as they were.
import * as THREE from 'three';
import { mulberry32, smooth } from '../core/math';
import { Acc, pushGeo, accGeo, orientTo, sarcophytonGeo, poritesGeo, brainCoralGeoDetail, CORAL_GEO, CORAL_MAT } from './models';

const ids = mulberry32(0x72656566);
/** Run f with three.js's ids drawn from a stream of this file's own. */
export function quiet<T>(f: () => T): T { const keep = Math.random; Math.random = ids; try { return f(); } finally { Math.random = keep; } }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A twig: a three-sided spike, as broad to look at as the tube it stands for. */
const spike = (acc: any, base: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, t0: number, t1: number, sides = 3) => pushGeo(acc, new THREE.ConeGeometry(rad, len, sides, 1, true), orientTo(dir, base, len), (v: THREE.Vector3) => t0 + (t1 - t0) * (v.y / len + 0.5));
const lean = (dir: THREE.Vector3, rnd: () => number, a: number, b: number, up: number) => { const ax = V(rnd() - 0.5, 0, rnd() - 0.5).normalize(), d = dir.clone().applyAxisAngle(ax, a + rnd() * b); d.y += up; return d.normalize(); };

// (the branching ones: the light shape's own growth, draw for draw, so every branch stands where it stood)
function stag() {
  const rnd = mulberry32(3), acc = Acc();
  const grow = (base: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const tip = depth >= 3; spike(acc, base, dir, len + (tip ? rad * 2.2 : 0), rad * 1.7, depth / 4, (depth + 1) / 4 + (tip ? 0.1 : 0));
    if (tip) return;
    const end = base.clone().addScaledVector(dir, len), kids = rnd() < 0.6 ? 2 : 1;
    for (let k = 0; k < kids; k++) grow(end, lean(dir, rnd, 0.35, 0.45, 0.35), len * 0.85, rad * 0.72, depth + 1);
  };
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + rnd() * 0.6, tilt = 0.25 + rnd() * 0.6; grow(V(), V(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize(), 0.3, 0.045, 0); }
  return accGeo(acc);
}
function thicket() {
  const rnd = mulberry32(17), acc = Acc();
  const grow = (base: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const tip = depth >= 2; spike(acc, base, dir, len + (tip ? rad * 2 : 0), rad * 1.75, depth / 3, (depth + 1) / 3);
    if (tip) return;
    const end = base.clone().addScaledVector(dir, len), cont = dir.clone().add(V((rnd() - 0.5) * 0.35, 0.12, (rnd() - 0.5) * 0.35)).normalize();
    grow(end, cont, len * 0.92, rad * 0.86 ** 1.9, depth + 1);
    if (rnd() < 0.85) grow(end, lean(dir, rnd, 0.5, 0.45, 0.2), len * 0.8, rad * 0.78 ** 1.9, depth + 1);
  };
  for (let i = 0; i < 13; i++) {
    const r = Math.sqrt((i + rnd()) / 13) * 0.62, a = i * 2.39996 + rnd() * 0.5, out = 0.25 + 0.5 * (r / 0.62) + rnd() * 0.2;
    grow(V(Math.cos(a) * r, 0, Math.sin(a) * r), V(Math.cos(a) * out, 1, Math.sin(a) * out).normalize(), 0.2, (0.032 + rnd() * 0.01) * 1.3, 0);
  }
  return accGeo(acc);
}
function corymbose() {
  const rnd = mulberry32(8), acc = Acc();
  pushGeo(acc, new THREE.SphereGeometry(0.5, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4().makeScale(1, 0.3, 1), (v: THREE.Vector3) => 0.3 + v.y);
  for (let i = 0; i < 45; i++) {
    const r = Math.sqrt(rnd()) * 0.47, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.15 * Math.sqrt(Math.max(0, 1 - (r / 0.5) ** 2)) - 0.01;
    const dir = V(x * 0.9 * r, 1, z * 0.9 * r).normalize(), len = (0.07 + rnd() * 0.08) * (1.25 - r), rad = 0.013 + rnd() * 0.008;
    spike(acc, V(x, y, z), dir, len, rad * 1.9, 0.45, 0.85);
  }
  return accGeo(acc);
}
function sinularia() {
  const rnd = mulberry32(21), acc = Acc();
  pushGeo(acc, new THREE.SphereGeometry(0.4, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4().makeScale(1, 0.35, 1), () => 0.3);
  for (let i = 0; i < 34; i++) {
    const r = Math.sqrt(rnd()) * 0.36, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.14 * Math.sqrt(Math.max(0, 1 - (r / 0.4) ** 2));
    const dir = V(x * 0.8 + (rnd() - 0.5) * 0.3, 1, z * 0.8 + (rnd() - 0.5) * 0.3).normalize(), len = 0.1 + rnd() * 0.2, rad = 0.035 + rnd() * 0.025;
    pushGeo(acc, new THREE.CylinderGeometry(rad * 0.8, rad, len, 4, 1, true), orientTo(dir, V(x, y, z), len), (v: THREE.Vector3) => 0.4 + 0.5 * (v.y / len + 0.5));
    spike(acc, V(x, y, z).addScaledVector(dir, len), dir, rad, rad * 0.8, 0.9, 1, 4);
  }
  return accGeo(acc);
}
function table() {
  const acc = Acc(), plate = new THREE.CylinderGeometry(1, 0.9, 0.09, 14, 1), p = plate.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + 0.06 * Math.sin(a * 5); p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, p.getY(i) + Math.sin(a * 7) * 0.025 * r - r * r * 0.05); }
  plate.computeVertexNormals();
  pushGeo(acc, plate, new THREE.Matrix4().makeTranslation(0, 0.5, 0), (v: THREE.Vector3) => Math.hypot(v.x, v.z));
  pushGeo(acc, new THREE.CylinderGeometry(0.1, 0.2, 0.5, 3, 1, true), new THREE.Matrix4().makeTranslation(0, 0.25, 0), () => 0);
  return accGeo(acc);
}
function clam() {
  const acc = Acc(), g = new THREE.SphereGeometry(0.5, 9, 5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x, y * 0.42 * (y > 0 ? 0.6 : 1), z * 0.57); }
  g.computeVertexNormals(); pushGeo(acc, g, new THREE.Matrix4().makeTranslation(0, 0.12, 0), (v: THREE.Vector3) => smooth(0.05, 0.16, v.y));
  return accGeo(acc);
}
/** The far shape at each index of CORAL_GEO that has one (the rest are few). */
export const CORAL_GEO_FAR: Record<string, (THREE.BufferGeometry | null)[]> = quiet(() => ({
  branch: [stag(), corymbose(), thicket()], table: [table()], brain: [brainCoralGeoDetail(13, 5), poritesGeo(13, 5)], mushroom: [sarcophytonGeo(16), sinularia(), null], clam: [clam()],
}));
/** A mound, one unit across from its middle and one high, for anything at all. */
const MOUND = quiet(() => { const acc = Acc(); pushGeo(acc, new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4(), (v: THREE.Vector3) => v.y); return accGeo(acc); });

// how a colony's two colours come out over the whole of it (coralMaterial), and how much of its box it fills to look at
const TONE: Record<string, [number, number, number][]> = {   // [of its first colour, of its second, how full]
  branch: [[0.75, 0.24, 0.7], [0.68, 0.3, 0.92], [0.72, 0.27, 0.86]], table: [[0.8, 0.14, 0.95]], brain: [[0.7, 0.26, 0.98], [1, 0, 0.98]],
  fan: [[0.8, 0.15, 0.8], [0.8, 0.15, 0.8]], mushroom: [[0.9, 0.1, 0.9], [0.6, 0.4, 0.95], [0.8, 0.2, 0.7]], anemone: [[0.8, 0.2, 0.9]], clam: [[0.36, 0.57, 0.9]], eel: [[1, 0, 0]],
};
/** A stretch of reef's cells of one block, and the mounds that stand for them all: its corals in one draw, its rocks in one. */
export interface Clump { cells: any[]; coral: THREE.InstancedMesh | null; rock: THREE.InstancedMesh | null }
const _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _c = new THREE.Vector3(), _h = new THREE.Vector3();
const kindOf = (g: THREE.BufferGeometry) => { for (const k in CORAL_GEO as any) { const v = (CORAL_GEO as any)[k].findIndex((q: THREE.BufferGeometry) => q.attributes.position === g.attributes.position); if (v >= 0) return { k, v }; } return null; };
/** Give these cells (all newly made) their clumps: one a square of `size` m. The new meshes, not shown, for the group. */
export function clumps(cells: any[], size = 80): THREE.InstancedMesh[] {
  return quiet(() => {
    const by = new Map<string, Clump>(), made: THREE.InstancedMesh[] = [];
    for (const c of cells) { if (c.small) continue; const k = Math.floor(c.x / size) + ',' + Math.floor(c.z / size); let q = by.get(k); if (!q) by.set(k, q = { cells: [], coral: null, rock: null }); q.cells.push(c); c.clump = q; }
    const mounds = (list: any[], material: THREE.Material, coral: boolean) => {
      const n = list.reduce((a, c) => a + c.mesh.count, 0); if (!n) return null;
      const g = new THREE.BufferGeometry(); for (const a in MOUND.attributes) g.setAttribute(a, MOUND.attributes[a]); g.setIndex(MOUND.index);
      const m = new THREE.InstancedMesh(g, material, n), col = coral ? new Float32Array(n * 3) : null; let i = 0;
      for (const c of list) {
        const shape = c.mesh.geometry as THREE.BufferGeometry; if (!shape.boundingBox) shape.computeBoundingBox();
        const b = shape.boundingBox!, kv = coral ? kindOf(shape)! : null, [p, q, full] = kv ? TONE[kv.k][kv.v] : [0, 0, 0.9], A = shape.attributes.aCol?.array, B = shape.attributes.aCol2?.array;
        b.getCenter(_c); b.getSize(_h); const flat = kv?.k === 'table' ? 0.4 : 0; _n.makeScale(_h.x / 2 * full, (_h.y - flat) * (0.5 + full / 2), _h.z / 2 * full).setPosition(_c.x, b.min.y + flat, _c.z);
        for (let k = 0; k < c.mesh.count; k++, i++) {
          c.mesh.getMatrixAt(k, _m); m.setMatrixAt(i, _m.multiply(_n));
          if (col) for (let e = 0; e < 3; e++) col[i * 3 + e] = p * A![k * 3 + e] + q * B![k * 3 + e];
        }
      }
      if (col) { g.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3)); g.setAttribute('aCol2', g.attributes.aCol); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1)); }
      m.frustumCulled = false; m.visible = false; made.push(m); return m;
    };
    for (const q of by.values()) {
      const rocks = q.cells.filter((c) => c.big), corals = q.cells.filter((c) => !c.big);
      q.coral = mounds(corals, (CORAL_MAT as any).brain, true); if (rocks.length) q.rock = mounds(rocks, rocks[0].mesh.material, false);
    }
    return made;
  });
}
