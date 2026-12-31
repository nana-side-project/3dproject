// The ground about Dot's home, look 2 only (render/look.ts): what gathers there where people live. Decoration and nothing
// else: no resident, no path, no list of solids and no save knows of any of it, nothing of the island is asked for a random
// number, and it is not there with the look off.
//  - Things lie in groups, as on the sample's beach: a stone or two half sunk with grass at the foot, a bleached branch with
//    shells and leaves blown against it, a husk among leaves, a creeper, a drift of shells and coral bits. Between the
//    groups the sand is left open. Which group is where comes from the place itself (a hash), so it is the same every time.
//  - Nothing at all on the ways, the floors, the plots, by the fire (residents.ts keptOff, read only). What is higher than
//    a sole stands only close beside what a walker goes round anyway (a shrub, a trunk, a wall: robots/solids.ts), and
//    gives way when a thing of the island comes to lie there.
//  - Leaves, pebbles, shells, tufts, creepers go into the draws of ocean/ground-bits.ts; stones, branches, husks and low
//    plants are the kit's models (render/models2.ts many), the low plants in the draws of the forest's.
//  - The same knowledge is painted into a map for the ground's shader (render/ground2.ts yardMap): earth spilled about the
//    plots, ways worn into the sand, leaves under the shrubs, ash about the fire.
import * as THREE from 'three';
import { many, MODELS2, type ManyOpts } from '../render/models2';
import { quietIds } from '../render/light2';
import { hash } from '../core/math';
import { yardMap } from '../render/ground2';
import { shapeSoil, soilAt, soils, type Extra, type Shrub } from './ground-bits';

type V = [number, number, number];
export const YARD = 21;   // (m about the home)
interface World {
  f: (x: number, z: number) => number; can: (x: number, z: number) => number; sand: (x: number, z: number) => number;
  /** for a stretch of ground: how far from a place there to the nearest solid's edge, up to 1.2 m (negative: inside it) */ gaps: (x0: number, z0: number, r: number) => (x: number, z: number) => number;
  shrubs: (x0: number, z0: number, x1: number, z1: number) => Shrub[];
  /** the trees they have felled (each: its stump, and how far round it is cleared) */ felled: () => { x: number; z: number; r: number }[];
}
type Strip = number[];   // [from x, z, to x, z, how far to either side]
const rnd = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seed = (x: number, z: number, k: number) => Math.imul(Math.round(x * 20), 0x1f123bb5) ^ Math.imul(Math.round(z * 20), 0x5f356495) ^ Math.imul(k + 1, 0x2545f491);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DRY: V[] = [[0.62, 0.44, 0.21], [0.72, 0.52, 0.22], [0.44, 0.29, 0.16], [0.56, 0.36, 0.19], [0.66, 0.54, 0.32], [0.36, 0.25, 0.16], [0.70, 0.60, 0.22], [0.27, 0.36, 0.13]];
const PALE: V[] = [[0.96, 0.92, 0.84], [0.95, 0.87, 0.77], [0.93, 0.75, 0.66], [0.88, 0.81, 0.71], [0.95, 0.82, 0.76]], GREY: V[] = [[0.60, 0.56, 0.50], [0.70, 0.64, 0.55], [0.47, 0.42, 0.36], [0.62, 0.50, 0.40]];
const SOIL: V[] = [[0.355, 0.282, 0.212], [0.42, 0.338, 0.255], [0.30, 0.236, 0.177]];

type ModelKind = 'stone' | 'drift' | 'husk' | 'nut' | 'low';
const MODEL: Record<ModelKind, ManyOpts> = {
  stone: { id: 'iwa', state: (_i, x, z) => (hash(x * 2.7 + 3, z * 1.9) < 0.5 ? 'a' : 'c'), near: 3, mid: 11, end: 45 },
  drift: { id: 'ryuboku', state: 'whole', near: 3.5, mid: 12, end: 60 },
  husk: { id: 'yashi-gara', state: 'beaten-dry', near: 2.5, mid: 8, end: 24 },
  nut: { id: 'coconut', state: 'whole', near: 3, mid: 10, end: 30 },
  low: { id: 'shitakusa', state: (_i, x, z) => 'abc'[Math.min(2, Math.floor(hash(x * 6.1 + 2, z * 5.3) * 3))], plant: true, mid: 40, end: 40 },   // (as the forest's: ocean/forest.ts)
};
const MAX: Record<ModelKind, number> = { stone: 70, drift: 44, husk: 34, nut: 12, low: 300 };
interface Thing { kind: ModelKind; x: number; z: number; r: number; m: THREE.Matrix4; off: boolean }

export class Yard2 {
  /** For ground-bits.ts: what more lies in each square, by its kind there. */
  extra = new Map<string, Extra[]>();
  private things: Thing[] = []; private meshes = new Map<ModelKind, THREE.InstancedMesh>();
  constructor(private group: THREE.Group, private w: World) {}
  /** They live here, and live, work and walk on `off`: everything laid out anew (the same in the same places). */
  lay(home: [number, number], off: Strip[]) {
    const t0 = performance.now(), [hx, hz] = home, w = { ...this.w, gap: this.w.gaps(hx, hz, YARD + 11) }; this.extra.clear(); this.things = [];
    const put = (k: string, x: number, z: number, s: number, tint: V, tilt = 0, sink = 0, sy = 1) => { let l = this.extra.get(k); if (!l) this.extra.set(k, l = []); l.push({ x, z, s, tint, tilt, sink, sy }); };
    const away = (x: number, z: number) => { let d = 9; for (const [ax, az, bx, bz, wide] of off) { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z) - wide); } return d; };   // (how far from any of it)
    const plots = soils.filter((m) => m.visible && m.parent).map((m) => { const p = m.parent!.position, a = m.parent!.rotation.y; return { x: p.x, z: p.z, c: Math.cos(a), s: Math.sin(a), m }; });
    const plotD = (x: number, z: number) => { let d = 9; for (const p of plots) { const dx = x - p.x, dz = z - p.z, u = Math.abs(dx * p.c - dz * p.s) - 0.56, v = Math.abs(dx * p.s + dz * p.c) - 0.56; d = Math.min(d, Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)); } return d; };
    const ok = (x: number, z: number, pad = 0.04) => w.f(x, z) > 0.95 && away(x, z) > pad;
    const tint = (c: V, r: () => number, k = 0.25): V => { const q = 1 - k / 2 + r() * k; return [c[0] * q, c[1] * q, c[2] * q]; }, of = <T>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
    // small things in a heap about a place, thinning outward (long: drawn out along `a`)
    const heap = (r: () => number, x: number, z: number, n: number, wide: number, f: (x: number, z: number) => void, a = 0, long = 1) => { for (let k = 0; k < n; k++) { const q = r() * 6.283, d = wide * (r() + r() * r()) * 0.7, u = Math.cos(q) * d * long, v = Math.sin(q) * d / Math.sqrt(long), px = x + u * Math.cos(a) - v * Math.sin(a), pz = z + u * Math.sin(a) + v * Math.cos(a); if (ok(px, pz) && w.gap(px, pz) > 0.02) f(px, pz); } };
    const leaves = (r: () => number, x: number, z: number, n: number, wide: number, a = 0, long = 1) => heap(r, x, z, n, wide, (px, pz) => { const big = r() < 0.14 ? 1.7 : 1; put('leaf', px, pz, (0.030 + r() * 0.036) * big, tint(of(DRY, r), r, 0.35), 0.45, -0.05, 0.4 + r()); }, a, long);
    const bits = (r: () => number, x: number, z: number, n: number, wide: number, a = 0, long = 1) => heap(r, x, z, n, wide, (px, pz) => {
      const q = r(); if (q < 0.16) put('shell', px, pz, 0.018 + r() * 0.028, tint(of(PALE, r), r, 0.12), 0.5, 0.12); else if (q < 0.27) put('coral', px, pz, 0.026 + r() * 0.044, tint(of(PALE, r), r, 0.14), 0.2, 0.3);
      else put('pebble', px, pz, 0.009 + 0.0135 * -Math.log(1 - r() * 0.965), tint(of(r() < 0.55 ? PALE : GREY, r), r), 0.25, 0.25, 0.6 + r() * 0.5); }, a, long);
    const thing = (kind: ModelKind, x: number, z: number, r: number, turn: number, lean: number, sink: number, sx: number, sy = sx, sz = sx) => {
      // (not into what stands there: a post, the shelf, a wall)
      if (kind === 'drift' ? [-0.52, -0.26, 0, 0.26, 0.52].some((k) => w.gap(x + Math.cos(turn) * k * sx, z - Math.sin(turn) * k * sx) < 0.09 * sx + 0.03) : kind !== 'low' && w.gap(x, z) < (kind === 'stone' ? 0.9 * sx : 0.13)) return;
      const e = 0.25, n = new THREE.Vector3(-(w.f(x + e, z) - w.f(x - e, z)) / (2 * e), 1, -(w.f(x, z + e) - w.f(x, z - e)) / (2 * e)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, turn, 0, 'YXZ')));
      this.things.push({ kind, x, z, r, off: false, m: new THREE.Matrix4().compose(new THREE.Vector3(x, w.f(x, z) - sink, z), q, new THREE.Vector3(sx, sy, sz)) });
    };
    const tuft = (r: () => number, x: number, z: number, s: number) => { if (ok(x, z, 0.1)) put(s < 0.21 && r() < 0.65 ? 'blades' : 'tuft', x, z, s, tint([1, 1, 1], r), 0.1, 0.02, 0.85 + r() * 0.35); };
    // small stones worn flat, no higher than a sole
    const cobbles = (r: () => number, x: number, z: number) => { const a = r() * 6.283; for (let k = 0, n = 2 + Math.floor(r() * 4); k < n; k++) { const s = (0.05 + r() * 0.065) * (k ? 0.8 : 1), q = k * 0.13, px = x + Math.cos(a + k * 0.8) * q, pz = z + Math.sin(a + k * 0.8) * q; if (ok(px, pz)) put('boulder', px, pz, s, tint(r() < 0.7 ? [1.36, 1.3, 1.2] : [1.0, 0.96, 0.9], r, 0.2), 0.3, 0.12, 0.75 + r() * 0.25); } };
    // a stone half sunk, a smaller one by it, grass where they meet the sand, what the wind has left in their lee
    const stones = (r: () => number, x: number, z: number) => {
      const s = 0.17 + r() * 0.17, a = r() * 6.283; thing('stone', x, z, s, r() * 6.283, (r() - 0.5) * 0.3, 0.02 + s * 0.12, s, s * (0.8 + r() * 0.35), s);
      if (r() < 0.75) { const q = s * (0.5 + r() * 0.25), d = s * 0.95 + q * 0.7; if (ok(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.12)) thing('stone', x + Math.cos(a) * d, z + Math.sin(a) * d, q, r() * 6.283, 0, 0.01 + q * 0.15, q, q * 0.9, q); }
      const b = a + 1.6 + r() * 1.5; for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) { const q = b + (k - 1) * 0.4, d = s * (0.98 + r() * 0.25); tuft(r, x + Math.cos(q) * d, z + Math.sin(q) * d, 0.15 + r() * 0.19); }
      leaves(r, x + Math.cos(b + 0.8) * s * 1.2, z + Math.sin(b + 0.8) * s * 1.2, 5 + Math.floor(r() * 6), 0.3); bits(r, x, z, 14, s * 2.6);
    };
    const branch = (r: () => number, x: number, z: number, a: number) => {
      const l = 0.95 + r() * 0.75; thing('drift', x, z, 0.3 * l, -a, 0, 0.018 + r() * 0.02, l, 0.75 + r() * 0.3, 0.8 + r() * 0.3);
      leaves(r, x - Math.sin(a) * 0.16, z + Math.cos(a) * 0.16, 9, 0.35, a, 2); bits(r, x + Math.sin(a) * 0.2, z - Math.cos(a) * 0.2, 20, 0.45, a, 1.8); if (r() < 0.6) tuft(r, x + Math.cos(a) * l * 0.42, z + Math.sin(a) * l * 0.42 + 0.06, 0.15 + r() * 0.1);
    };
    // the groups: one in most squares of a coarse, shaken grid
    const C = 1.2, N = Math.ceil(YARD / C), at: { x: number; z: number }[] = [];
    for (let j = -N; j <= N; j++) for (let i = -N; i <= N; i++) {
      const gi = Math.round(hx / C) + i, gj = Math.round(hz / C) + j, r = rnd(seed(gi, gj, 3)), x = (gi + r()) * C, z = (gj + r()) * C, dh = Math.hypot(x - hx, z - hz); if (dh > YARD) continue;
      const can = w.can(x, z), sand = w.sand(x, z), d = away(x, z); if (can > 0.45 || sand < 0.35 || d < 0.1 || !ok(x, z)) continue;
      const g = w.gap(x, z), q = r(), some = r() < 0.92 - 0.35 * sm(9, YARD, dh);
      if (!some) continue;
      if (g > 0.05 && g < 0.62 && d > 0.3) {   // (beside something a walker goes round)
        const p = at.some((o) => Math.hypot(o.x - x, o.z - z) < 1.5);
        if (!p && q < 0.42 && g > 0.2) { stones(r, x, z); at.push({ x, z }); } else if (!p && q < 0.68 && g > 0.2 && d > 0.5) { branch(r, x, z, r() * 6.283); at.push({ x, z }); }
        else if (q < 0.84) { leaves(r, x, z, 20, 0.6); if (r() < 0.6) thing(r() < 0.35 ? 'nut' : 'husk', x, z, 0.12, r() * 6.283, (r() - 0.5) * 0.5, 0.012 + r() * 0.02, 0.85 + r() * 0.35); bits(r, x, z, 6, 0.5); }
        else { for (let k = 0; k < 3; k++) tuft(r, x + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.4, 0.16 + r() * 0.2); leaves(r, x, z, 8, 0.5); }
      } else if (q < 0.24 && d > 1.2 && g > 0.6) { put('creeper', x, z, 0.6 + r() * 0.4, tint([1, 1, 1], r, 0.16)); leaves(r, x, z, 6, 0.8); }
      else if (q < 0.33 && d > 0.3) { cobbles(r, x, z); if (r() < 0.7) for (let k = 0; k < 2; k++) tuft(r, x + 0.14 + r() * 0.1, z + (r() - 0.5) * 0.3, 0.13 + r() * 0.16); leaves(r, x, z, 5, 0.4); }
      else if (q < 0.41 && d > 0.35) { const a = r() * 6.283, l = 0.42 + r() * 0.34; thing('drift', x, z, 0.2, -a, 0, 0.012, l, l * 0.55, l * 0.8); leaves(r, x, z, 5, 0.3, a, 2); bits(r, x, z, 9, 0.35, a, 2); }   // (a stick half in the sand)
      else if (q < 0.49 && d > 0.25) { thing('husk', x, z, 0.12, r() * 6.283, (r() - 0.5) * 0.4, 0.02 + r() * 0.02, 0.7 + r() * 0.35); leaves(r, x, z, 7, 0.4); bits(r, x, z, 8, 0.4); }   // (open sand: only what a foot steps over)
      else if (q < 0.62) bits(r, x, z, 30 + Math.floor(r() * 26), 0.75, r() * 6.283, 1.8);
      else if (q < 0.77) leaves(r, x, z, 11 + Math.floor(r() * 12), 0.75, r() * 6.283, 1.6);
      else if (d > 0.35) { for (let k = 0, n = 2 + Math.floor(r() * 4); k < n; k++) tuft(r, x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.7, 0.13 + r() * 0.2); bits(r, x, z, 10, 0.5); leaves(r, x, z, 5, 0.5); }
    }
    // at the foot of each shrub that stands apart, on its open sides
    for (const b of w.shrubs(hx - YARD, hz - YARD, hx + YARD, hz + YARD)) {
      const r = rnd(seed(b.x, b.z, 21)), a0 = r() * 6.283; let n = 0;
      for (let k = 0; k < 7 && n < 2; k++) { const a = a0 + k * 0.9, q = b.r + 0.22 + r() * 0.2, x = b.x + Math.cos(a) * q, z = b.z + Math.sin(a) * q; if (!ok(x, z, 0.3) || w.can(x, z) > 0.5 || w.gap(x, z) < 0.15 || at.some((o) => Math.hypot(o.x - x, o.z - z) < 1.1)) continue; at.push({ x, z }); n++; if (n === 1 ? r() < 0.6 : r() < 0.3) stones(r, x, z); else branch(r, x + Math.cos(a) * 0.15, z + Math.sin(a) * 0.15, a + 1.57 + (r() - 0.5) * 0.7); }
    }
    // along the ways: what feet push aside, in stretches
    for (const [ax, az, bx, bz, wide] of off) {
      const L = Math.hypot(bx - ax, bz - az); if (L < 1.6 || wide > 0.75) continue; const r = rnd(seed(ax, bz, 9)), a = Math.atan2(bz - az, bx - ax);
      for (let t = 0.3; t < L; t += 0.55) for (const s of [-1, 1]) if (r() < 0.6) { const q = wide + 0.10 + r() * 0.16, x = ax + Math.cos(a) * t - Math.sin(a) * q * s, z = az + Math.sin(a) * t + Math.cos(a) * q * s; if (r() < 0.62) bits(r, x, z, 11, 0.22, a, 2.4); else leaves(r, x, z, 5, 0.22, a, 2.4); }
    }
    // earth thrown out of the plots: crumbs, thinning outward (the plots' own, so on their rim too)
    for (const p of plots) { const r = rnd(seed(p.x, p.z, 11)); for (let k = 0; k < 95; k++) { const x = p.x + (r() - 0.5) * 2.5, z = p.z + (r() - 0.5) * 2.5, d = plotD(x, z); if (d > 0.0 && r() < Math.exp(-d * 4.2)) put('pebble', x, z, 0.009 + 0.018 * -Math.log(1 - r() * 0.95), tint(of(SOIL, r), r), 0.4, 0.25, 0.6 + r() * 0.5); } }
    // (and on the beds clods of several sizes, more of them down in the furrows; a few stones thrown out to the rim)
    shapeSoil(w.f); for (const p of plots) {
      const r = rnd(seed(p.x, p.z, 41)), y0 = p.m.parent!.position.y + p.m.position.y, world = (u: number, v: number): [number, number] => [p.x + u * p.c + v * p.s, p.z - u * p.s + v * p.c];
      for (let k = 0; k < 120; k++) { const u = (r() - 0.5) * 1.22, v = (r() - 0.5) * 1.22, s = 0.010 + 0.0125 * -Math.log(1 - r() * 0.95), h = soilAt(p.m, u, v), [x, z] = world(u, v); if (h > soilAt(p.m, u, v + 0.09) + 0.02 && r() < 0.55) continue; put('clod', x, z, Math.min(s, 0.045), tint(of(SOIL, r).map((c) => c * 1.4) as V, r, 0.3), 0.9, (w.f(x, z) - y0 - h) / Math.min(s, 0.045) + 0.35, 0.75 + r() * 0.35); }
      for (let k = 0; k < 7; k++) { const a = r() * 6.283, q = 0.80 + r() * 0.10, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), [x, z] = world(Math.cos(a) / m * q, Math.sin(a) / m * q); if (plotD(x, z) > 0.13) put('boulder', x, z, 0.035 + r() * 0.04, tint([1.1, 1.05, 0.96], r, 0.25), 0.4, 0.2, 0.8); }
    }
    // round what was felled: leaves, grass, shoots from the foot. And seedlings and low plants where the wood thins out
    for (const c of w.felled()) {
      if (Math.hypot(c.x - hx, c.z - hz) > YARD + 9) continue; const r = rnd(seed(c.x, c.z, 13)), a = r() * 6.283;
      for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) { const q = a + k * 1.9 + r(), d = 0.27 + r() * 0.12, x = c.x + Math.cos(q) * d, z = c.z + Math.sin(q) * d; if (ok(x, z, 0.35)) thing('low', x, z, 0.2, r() * 6.283, 0, 0.02, 0.28 + r() * 0.3); }
      for (let k = 0; k < 4; k++) if (r() < 0.6) { const q = r() * 6.283, d = 0.28 + r() * 0.5; tuft(r, c.x + Math.cos(q) * d, c.z + Math.sin(q) * d, 0.14 + r() * 0.2); }
      leaves(r, c.x, c.z, 16, 0.9); const x = c.x + (r() - 0.5) * 2.6, z = c.z + (r() - 0.5) * 2.6; if (ok(x, z, 0.35) && w.gap(x, z) > 0.25) thing('low', x, z, 0.3, r() * 6.283, 0, 0.02, 0.35 + r() * 0.4);
    }
    for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) {
      const gi = Math.round(hx / 2) + i, gj = Math.round(hz / 2) + j, r = rnd(seed(gi, gj, 17)), x = (gi + r()) * 2, z = (gj + r()) * 2, can = w.can(x, z); if (can < 0.12 || !ok(x, z, 0.4)) continue;
      const rim = sm(0.12, 0.3, can) * (1 - 0.65 * sm(0.55, 0.9, can)); leaves(r, x, z, Math.round(16 * rim), 1.1);
      if (r() < 0.8 * rim && w.gap(x, z) > 0.12) { thing('low', x, z, 0.3, r() * 6.283, 0, 0.02, 0.3 + r() * 0.5); if (r() < 0.5) tuft(r, x + 0.25, z + 0.1, 0.15 + r() * 0.2); }
    }
    // (the nearest, as many as there is room for)
    const n: Record<string, number> = {}; this.things = this.things.sort((a, b) => (a.x - hx) ** 2 + (a.z - hz) ** 2 - (b.x - hx) ** 2 - (b.z - hz) ** 2).filter((t) => (n[t.kind] = (n[t.kind] ?? 0) + 1) <= MAX[t.kind]);
    this.fill(); shapeSoil(w.f); this.ms[0] = performance.now() - t0;
    // the map for the ground's shader
    const sh = w.shrubs(hx - 24, hz - 24, hx + 24, hz + 24), ways = off.filter(([ax, az, bx, bz, r]) => Math.hypot(bx - ax, bz - az) > 1.6 && r < 0.75), pit = off.filter(([ax, az, bx, bz, r]) => ax === bx && az === bz && Math.abs(r - 0.8) < 1e-6);
    yardMap([hx, hz], (paint) => {
      for (const p of plots) paint(0, p.x, p.z, 1.9, (x, z) => { const dx = x - p.x, dz = z - p.z, u = Math.abs(dx * p.c - dz * p.s) - 0.56, v = Math.abs(dx * p.s + dz * p.c) - 0.56; return 1 - sm(-0.1, 0.68, Math.hypot(Math.max(u, 0), Math.max(v, 0))); });
      for (const [ax, az, bx, bz, r] of ways) { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); paint(1, (ax + bx) / 2, (az + bz) / 2, [Math.abs(dx) / 2 + r + 0.6, Math.abs(dz) / 2 + r + 0.6], (x, z) => { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (L * L))), wob = 0.16 * Math.sin(t * L * 1.3 + ax); return 1 - sm(0.12, r + 0.3, Math.hypot(ax + dx * t - x + wob * dz / L, az + dz * t - z - wob * dx / L)); }); }
      for (const s of sh) paint(2, s.x, s.z, s.r * 1.9, (x, z) => 0.8 * (1 - sm(s.r * 0.55, s.r * 1.75, Math.hypot(x - s.x, z - s.z))));
      for (const c of w.felled()) paint(2, c.x, c.z, 1.5, (x, z) => 0.5 * (1 - sm(0.3, 1.4, Math.hypot(x - c.x, z - c.z))));
      for (const [x0, z0] of pit) paint(3, x0, z0, 1.7, (x, z) => 1 - sm(0.35, 1.5, Math.hypot(x - x0, z - z0)));
    }); this.ms[1] = performance.now() - t0 - this.ms[0];
  }
  /** Where the island's own things lie now: what is in their place is not drawn. */
  mind(items: { x: number; z: number }[]) {
    let same = true; for (const t of this.things) if (t.kind !== 'low') { const o = items.some((i) => Math.abs(i.x - t.x) < 0.9 && Math.hypot(i.x - t.x, i.z - t.z) < 0.28 + t.r); if (o !== t.off) { t.off = o; same = false; } }
    if (!same) this.fill();
  }
  private fill() {
    if (!MODELS2) return;
    for (const k of Object.keys(MODEL) as ModelKind[]) {
      const l = this.things.filter((t) => t.kind === k && !t.off); let m = this.meshes.get(k);
      if (!m) {   // (today's side of it, never drawn: only the list of places)
        if (!l.length) continue;
        m = quietIds(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); return new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ visible: false }), MAX[k]); });
        m.name = 'yard ' + k; m.layers.mask = 0; m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.userData.decor = true; this.group.add(m); m.updateMatrixWorld(true); this.meshes.set(k, m); many(m, MODEL[k]);
      }
      l.forEach((t, i) => m!.setMatrixAt(i, t.m)); m.count = l.length; m.instanceMatrix.needsUpdate = true;
    }
  }
  /** LAB: how many of each; how long laying them out and painting the map took (ms) */ ms = [0, 0]; stats() { const n: Record<string, number> = { lay: this.ms[0], paint: this.ms[1] }; for (const t of this.things) if (!t.off) n[t.kind] = (n[t.kind] ?? 0) + 1; for (const [k, l] of this.extra) n[k] = l.length; return n; }
}
