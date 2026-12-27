// What the sea leaves on the beach, look 2 only (render/look.ts): along the line of the last high tide, and more thinly along an
// older one above it, dried sea grass in mats and strands, a drift of broken shell and coral, bleached sticks; broken limestone
// where the ground is stony; and in the lee of each driftwood log and rock what has caught there. Decoration and nothing else, as
// ocean/ground-bits.ts, which draws the small things (these are more kinds of its own) and keeps them off all that is lived on.
//  - The line is a height above the sea, not a drawn path, so it follows every bay; it wanders and is broken, by the place alone.
//  - Nothing in the open is higher than a sole. What is higher lies close beside a log or a rock, which a walker goes round.
//  - Each comes from the place itself (a hash): no resident, no path and no save knows of any of it, no number of the island's is asked for.
import * as THREE from 'three';
import { many, MODELS2, type ManyOpts } from '../render/models2';
import { quietIds } from '../render/light2';
import { bitShapes, Shape, type Extra, type Kind } from './ground-bits';

type V = [number, number, number];
const rnd = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seed = (x: number, z: number, k: number) => Math.imul(Math.round(x * 20), 0x1f123bb5) ^ Math.imul(Math.round(z * 20), 0x5f356495) ^ Math.imul(k + 1, 0x2545f491);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tint = (c: V, r: () => number, k = 0.25): V => { const q = 1 - k / 2 + r() * k; return [c[0] * q, c[1] * q, c[2] * q]; }, of = <T>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
const PALE: V[] = [[0.96, 0.92, 0.84], [0.95, 0.87, 0.77], [0.92, 0.76, 0.67], [0.88, 0.82, 0.73]], WEED: V[] = [[0.40, 0.30, 0.19], [0.36, 0.27, 0.18], [0.50, 0.40, 0.25], [0.34, 0.31, 0.17], [0.60, 0.51, 0.36]], WOOD: V[] = [[0.70, 0.64, 0.56], [0.60, 0.53, 0.45], [0.78, 0.72, 0.63]], LIME: V[] = [[1.36, 1.28, 1.14], [1.22, 1.17, 1.08], [1.02, 1.0, 0.95], [0.86, 0.86, 0.84]];

/* ---------- the shapes ---------- */
// sea grass cast up and dried: ribbons lying over one another, curled, no two alike (unit: about 1 across)
function weed(n: number, s: number) {
  const S = new Shape(), r = rnd(s);
  for (let k = 0; k < n; k++) {
    const q = Math.sqrt(r()) * 0.42, b = r() * 6.283, w = 0.006 + r() * 0.010, L = 0.30 + r() * 0.55, high = 0.012 + 0.050 * r() * (1 - q * 1.6), c = tint([1, 1, 1], r, 0.7); let x = Math.cos(b) * q, z = Math.sin(b) * q, a = r() * 6.283, turn = (r() - 0.5) * 3.4, last = -1; const N = 6;
    for (let i = 0; i <= N; i++) {
      const t = i / N, y = 0.004 + high * Math.sin(Math.min(1, t * 1.15 + 0.08) * 3.0) * (0.7 + 0.6 * r()), e = w * (i === N ? 0.35 : 1), roll = (r() - 0.5) * 0.9, sx = -Math.sin(a) * e, sz = Math.cos(a) * e, d: V = [c[0] * (0.62 + 0.38 * sm(0, 0.05, y)), c[1] * (0.62 + 0.38 * sm(0, 0.05, y)), c[2] * (0.62 + 0.38 * sm(0, 0.05, y))];
      const A = S.v([x - sx, y - roll * e, z - sz], [sx * roll * 8, 1, sz * roll * 8], d, 0, 0), B = S.v([x + sx, y + roll * e, z + sz], [sx * roll * 8, 1, sz * roll * 8], d, 0, 0);
      if (last >= 0) S.tri(last, last + 1, A, last + 1, B, A); last = A; x += Math.cos(a) * L / N; z += Math.sin(a) * L / N; a += turn / N + (r() - 0.5) * 0.5;
    }
  }
  return S.geo();
}
// broken shell in a drift: chips of all sizes, a few small shells still whole, a worn finger of coral (unit: about 1 across)
function grit(s: number) {
  const S = new Shape(), r = rnd(s), put = (g: THREE.BufferGeometry, x: number, z: number, k: number, c: V) => {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), cc = g.getAttribute('aCol'), a = r() * 6.283, ca = Math.cos(a) * k, sa = Math.sin(a) * k, from = S.p.length / 3, up = r() < 0.3 ? -1 : 1;
    for (let i = 0; i < p.count; i++) S.v([x + p.getX(i) * ca - p.getZ(i) * sa * up, (up > 0 ? p.getY(i) : 0.4 - p.getY(i)) * k - 0.002, z + p.getX(i) * sa + p.getZ(i) * ca * up], [n.getX(i) * ca - n.getZ(i) * sa * up, n.getY(i) * k * up, n.getX(i) * sa + n.getZ(i) * ca * up], [cc.getX(i) * c[0], cc.getY(i) * c[1], cc.getZ(i) * c[2]], 0, 0);
    const ix = g.index!; for (let i = 0; i < ix.count; i += 3) S.tri(from + ix.getX(i), from + ix.getX(i + 1), from + ix.getX(i + 2));
  };
  const at = (w: number): [number, number] => { const q = r() * 6.283, d = w * (r() + r()) * 0.5; return [Math.cos(q) * d, Math.sin(q) * d * 0.6]; };
  for (let k = 0; k < 72; k++) {   // (a chip: a bent sliver, one edge up)
    const [x, z] = at(0.5), a = r() * 6.283, l = 0.012 + 0.032 * r() * r(), w = l * (0.5 + r() * 0.5), h = l * (0.25 + 0.4 * r()), c = tint(of([...PALE, [0.72, 0.62, 0.55], [0.82, 0.60, 0.56]], r), r, 0.3), ca = Math.cos(a), sa = Math.sin(a), P = (u: number, v: number, y: number): V => [x + u * ca - v * sa, y, z + u * sa + v * ca];
    const e = (r() - 0.5) * 0.5, m = S.v(P(e * l, 0, h), [e, 1, 0], c, 0, 0), q = [P(-l, -w * 0.4, 0), P(l * 0.1, -w, 0.001), P(l, w * 0.2, 0), P(-l * 0.2, w, 0.001)].map((p) => S.v(p, [(p[0] - x) * 20, 0.8, (p[2] - z) * 20], tint(c, r, 0.1), 0, 0)); for (let i = 0; i < 4; i++) S.tri(m, q[(i + 1) % 4], q[i]);
  }
  const sh = bitShapes.shell(), co = bitShapes.coral(); for (let k = 0; k < 4; k++) put(sh, ...at(0.4), 0.020 + r() * 0.022, of(PALE, r)); put(co, ...at(0.4), 0.045, PALE[0]);
  return S.geo();
}
// a stick stripped by the sea: bent, blunt at both ends (unit: 1 to either side)
function stick() {
  const S = new Shape(), c: V = [1, 1, 1]; bitShapes.tube(S, [[-1, 0.035, 0], [-0.96, 0.04, 0.005], [-0.4, 0.055, 0.10], [0.2, 0.045, -0.02], [0.72, 0.06, 0.06], [0.98, 0.055, 0.12], [1, 0.05, 0.13]], [0.014, 0.036, 0.042, 0.036, 0.028, 0.018, 0.006], c, 6);
  bitShapes.tube(S, [[0.12, 0.05, 0], [0.24, 0.08, 0.14], [0.30, 0.085, 0.20]], [0.026, 0.017, 0.008], c, 5); return S.geo();
}
// limestone broken off the bed: flat faces, edges the weather has only begun on
function shard(s: number, R = 13, L = 5, hard = 0.72) {
  const S = new Shape(), r = rnd(s), pl: [V, number][] = []; for (let k = 0; k < 9; k++) { const a = k * 2.4 + r(), y = [0.1, 0.9, 1.9][k % 3] * (0.7 + 0.6 * r()), l = Math.hypot(1, y); pl.push([[Math.cos(a) / l, y / l, Math.sin(a) / l], 0.55 + r() * 0.35]); }
  const at: V[] = [], g = (x: number, y: number, z: number): V => { let d = 1.1; for (const [n, o] of pl) { const q = n[0] * x + n[1] * y + n[2] * z; if (q > 0.05) d = Math.min(d, o / q); } d *= 0.96 + 0.08 * r(); return [x * d, y * d * 0.72, z * d * 0.86]; };
  at.push(g(0, 1, 0)); for (let l = 1; l <= L; l++) for (let k = 0; k < R; k++) { const a = (k + l * 0.5) / R * 6.283, e = l / L * 1.85; at.push(g(Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e))); }
  // (each face with points of its own: broken stone keeps its edges)
  const F = (a: number, b: number, c: number) => { const A = at[a], B = at[b], C = at[c], e: V = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f: V = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n: V = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; S.tri(...[A, B, C].map((p) => { const q = Math.hypot(...p) || 1, m: V = [n[0] / l * hard + p[0] / q * (1 - hard), n[1] / l * hard + p[1] / q * (1 - hard), n[2] / l * hard + p[2] / q * (1 - hard)], v = 0.60 * (0.72 + 0.30 * sm(-0.1, 0.35, p[1])) * (0.94 + 0.12 * r()); return S.v(p, m, [v, v * 0.965, v * 0.89], 0, 0); })); };
  for (let k = 0; k < R; k++) F(0, 1 + (k + 1) % R, 1 + k); for (let l = 0; l < L - 1; l++) for (let k = 0; k < R; k++) { const a = 1 + l * R + k, b = 1 + l * R + (k + 1) % R, c = a + R, d = b + R; F(a, b, c); F(b, d, c); }
  return S.geo();
}

/* ---------- where they lie ---------- */
/** How near a place is to where the last tide left its line, and to the older one above it (0..1): by its height, the line wandering and breaking off. */
function line(x: number, z: number, h: number, wide = 1): [number, number] {
  const a = Math.sin(x * 0.23 + 1.7 * Math.sin(z * 0.11)) * Math.sin(z * 0.19 + 1.3 * Math.sin(x * 0.13)), b = Math.sin(x * 0.9 + 1.1 * Math.sin(z * 0.7 + 1)) * Math.sin(z * 1.1 + Math.sin(x * 0.6)), some = sm(-0.55, 0.25, a + 0.35 * b);
  const g = (at: number, w: number) => Math.exp(-(((h - at) / (w * wide)) ** 2)); return [g(0.97 + 0.05 * a + 0.02 * b, 0.036) * some, g(1.24 + 0.07 * b - 0.05 * a, 0.05) * sm(-0.2, 0.5, b - 0.4 * a)];
}
const open = (G: { sand: number; can: number }) => sm(0.2, 0.6, G.sand) * (1 - sm(0.55, 0.95, G.can));
/** How stony the shore is at a place (0..1). */
const stony = (x: number, z: number, G: { h: number; rock: number }) => (G.h < 0.5 || G.h > 2.6 ? 0 : sm(0.03, 0.24, G.rock) * (0.5 + 0.5 * sm(-0.2, 0.6, Math.sin(x * 1.3 + Math.sin(z * 0.9)) * Math.sin(z * 1.1 + Math.sin(x * 0.8)))));
/** More kinds of small things for ground-bits.ts. */
export const TIDE_KINDS = (): Kind[] => [
  { name: 'weed', geo: () => weed(54, 5), cell: 4, R: 40, max: 1500, tries: 170, put: (x, z, r, G, o) => { if (G.h > 1.5) return; const [a, b] = line(x, z, G.h); if (r() < (a * 3.0 + b * 0.5) * open(G) * (1 - 0.6 * G.rock)) o(x, z, (0.18 + 0.34 * r() * r()) * (0.7 + 0.5 * a), tint(of(WEED, r), r, 0.4), 0.12, 0.0, 0.8 + r() * 0.7); } },
  { name: 'grit', geo: () => grit(9), cell: 4, R: 20, max: 520, tries: 110, put: (x, z, r, G, o) => { if (G.h > 1.6) return; const [a, b] = line(x + 3, z, G.h, 1.7); if (r() < (a * 0.6 + b * 0.25 + 0.30 * Math.exp(-(((G.h - 0.74 - 0.04 * Math.sin(x * 0.31 + Math.sin(z * 0.27))) / 0.03) ** 2))) * open(G)) o(x, z, 0.5 + 0.7 * r(), tint([1, 1, 1], r, 0.1), 0.06, 0.0, 0.7 + r() * 0.35); } },
  { name: 'stick', geo: stick, cell: 8, R: 34, max: 260, cast: 1, tries: 170, put: (x, z, r, G, o) => { if (G.h > 1.6) return; const [a, b] = line(x, z + 5, G.h, 1.5); if (r() < (a * 0.20 + b * 0.16) * open(G)) o(x, z, 0.07 + 0.24 * r() * r(), tint(of(WOOD, r), r, 0.25), 0.14, 0.03); } },
  // (stony ground: thick where it is stoniest, thinning out at its rim. Chips close by; slabs, worn low and half sunk, from further off)
  { name: 'shard', geo: () => shard(23, 8, 3), cell: 4, R: 17, max: 2400, cast: 1, tries: 230, put: (x, z, r, G, o) => { const k = stony(x, z, G); if (r() > k * 0.7) return; o(x, z, Math.min(0.13, 0.022 + 0.032 * -Math.log(1 - r() * 0.95)), tint(of(LIME, r), r, 0.22), 0.5, 0.16, 0.6 + r() * 0.4); } },
  { name: 'slab', geo: () => shard(47, 17, 7, 0.45), cell: 4, R: 42, max: 900, cast: 1, tries: 74, put: (x, z, r, G, o) => { const k = stony(x, z, G); if (r() > k * 0.75) return; o(x, z, 0.065 + 0.125 * r() * r() * k, tint(of(LIME, r), r, 0.24), 0.16, 0.12, 0.36); } },
  { name: 'clod', geo: () => shard(31, 9, 4), cell: 4, R: 24, max: 2200, tries: 0, put: () => {} },   // (earth on the beds: ocean/yard2.ts)
];

const MODEL: Record<'log' | 'nut' | 'husk' | 'whelk' | 'valve', ManyOpts> = {
  log: { id: 'ryuboku', state: 'whole', near: 3.5, mid: 12, end: 60 }, nut: { id: 'coconut', state: 'find', near: 3, mid: 10, end: 34 }, husk: { id: 'yashi-gara', state: 'beaten-dry', near: 2.5, mid: 8, end: 26 },
  whelk: { id: 'kai', state: 'top', near: 1.6, mid: 6, end: 20 }, valve: { id: 'kai', state: 'pile', near: 1.6, mid: 6, end: 20 },
};
interface Spot { x: number; z: number; s: number; ry: number }
interface World { f: (x: number, z: number) => number; sand: (x: number, z: number) => number; can: (x: number, z: number) => number; kept: (x: number, z: number, r: number) => boolean }
/** What has caught beside the driftwood and the rocks of the shore. Laid out once the residents' ground is known, and again when that changes. */
export class Tide2 {
  extra = new Map<string, Extra[]>(); private meshes = new Map<keyof typeof MODEL, THREE.InstancedMesh>(); n = 0;
  constructor(private group: THREE.Group, private w: World, private logs: Spot[], private rocks: Spot[]) {}
  lay() {
    const w = this.w, at = new Map<keyof typeof MODEL, THREE.Matrix4[]>(); this.extra.clear();
    const put = (k: string, x: number, z: number, s: number, c: V, tilt = 0.1, sink = 0, sy = 1) => { if (w.f(x, z) < 0.8 || w.kept(x, z, 0.05)) return; let l = this.extra.get(k); if (!l) this.extra.set(k, l = []); l.push({ x, z, s, tint: c, tilt, sink, sy }); };
    const thing = (k: keyof typeof MODEL, x: number, z: number, s: V, turn: number, lean: number, up: number) => {
      if (w.f(x, z) < 0.86 || w.kept(x, z, 0.25)) return; const e = 0.2, n = new THREE.Vector3(-(w.f(x + e, z) - w.f(x - e, z)) / (2 * e), 1, -(w.f(x, z + e) - w.f(x, z - e)) / (2 * e)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, turn, 0, 'YXZ')));
      let l = at.get(k); if (!l) at.set(k, l = []); l.push(new THREE.Matrix4().compose(new THREE.Vector3(x, w.f(x, z) + up, z), q, new THREE.Vector3(...s)));
    };
    // shells washed together: a small heap, the largest at the foot of it, chips all about
    const shells = (r: () => number, x: number, z: number, n: number) => { put('grit', x, z, 0.75, [1, 1, 1]); for (let k = 0; k < n; k++) { const d = 0.055 * Math.sqrt(k), a = k * 2.4 + r(), h = 0.035 * Math.max(0, 1 - d / (0.055 * Math.sqrt(n) + 1e-3)), s = 0.55 + r() * 0.75; thing(r() < 0.4 ? 'whelk' : 'valve', x + Math.cos(a) * d, z + Math.sin(a) * d, [s, s * (0.8 + r() * 0.3), s], r() * 6.283, (r() - 0.5) * 0.9, h - 0.002); } };
    for (const p of this.logs) {
      if (w.f(p.x, p.z) < 0.7 || w.sand(p.x, p.z) < 0.35) continue; const r = rnd(seed(p.x, p.z, 31)), ux = Math.cos(p.ry), uz = -Math.sin(p.ry);
      // (its lower side is where the water pushed things against it)
      const nx = -uz, nz = ux, side = w.f(p.x + nx, p.z + nz) < w.f(p.x - nx, p.z - nz) ? 1 : -1, by = (t: number, d: number): [number, number] => [p.x + ux * p.s * t + nx * side * d, p.z + uz * p.s * t + nz * side * d], off = 0.07 * p.s;
      for (let k = 0, n = Math.round(5 + p.s * 4); k < n; k++) { const t = -0.5 + r(), d = off * 0.6 + 0.34 * r() * r(); put('weed', ...by(t, d), 0.22 + r() * 0.26, tint(of(WEED, r), r, 0.4), 0.14, 0, 0.9 + r() * 0.8); }
      for (let k = 0; k < 3; k++) put('grit', ...by(-0.45 + r() * 0.9, off + 0.12 + 0.3 * r()), 0.55 + r() * 0.4, [1, 1, 1], 0.05);
      for (let k = 0, n = 2 + Math.floor(r() * 4); k < n; k++) put('stick', ...by(-0.4 + r() * 0.8, off + 0.05 + 0.25 * r()), 0.14 + r() * 0.24, tint(of(WOOD, r), r, 0.2), 0.12, 0.03);
      if (r() < 0.55) shells(r, ...by(-0.3 + r() * 0.6, off + 0.14), 5 + Math.floor(r() * 8));
      const q = r(); if (q < 0.42) { const s = 0.62 + r() * 0.5, [x, z] = by(-0.2 + r() * 0.4, off + 0.10); thing('log', x, z, [s, s * 0.62, s * 0.8], p.ry + (r() - 0.5) * 0.7, 0, 0.0); }
      if (q > 0.30 && q < 0.72) { const [x, z] = by(-0.42 + r() * 0.84, off + 0.10); thing(r() < 0.5 ? 'nut' : 'husk', x, z, [0.8, 0.8, 0.8], r() * 6.283, (r() - 0.5) * 0.6, r() < 0.5 ? 0.05 : 0.03); }
    }
    for (const p of this.rocks) {   // (broken stone at a rock's foot, weed in its lee where the tide comes)
      const h = w.f(p.x, p.z); if (h < 0.55 || h > 2.2 || w.can(p.x, p.z) > 0.6) continue; const r = rnd(seed(p.x, p.z, 33)), R = 0.92 * p.s;
      for (let k = 0, n = 7 + Math.floor(r() * 9); k < n; k++) { const a = r() * 6.283, d = R * (0.92 + 0.65 * r() * r()), s = (0.04 + 0.10 * r() * r()) * (0.7 + 0.5 * p.s); put('shard', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, s, tint(of(LIME, r), r, 0.2), 0.5, 0.15, 0.75); }
      if (h < 1.35) for (let k = 0; k < 6; k++) { const a = r() * 6.283; put('weed', p.x + Math.cos(a) * R * 1.02, p.z + Math.sin(a) * R * 1.02, 0.2 + r() * 0.2, tint(of(WEED, r), r, 0.4), 0.14); }
      if (h < 1.6 && r() < 0.5) { const a = r() * 6.283; shells(r, p.x + Math.cos(a) * (R + 0.12), p.z + Math.sin(a) * (R + 0.12), 4 + Math.floor(r() * 6)); }
    }
    this.n = 0; if (!MODELS2) return;
    for (const k of Object.keys(MODEL) as (keyof typeof MODEL)[]) {
      const l = at.get(k) ?? []; this.n += l.length; let m = this.meshes.get(k); if (!l.length && !m) continue;
      if (!m || m.instanceMatrix.count < l.length) {   // (never drawn: only the list of places, render/models2.ts many)
        if (m) { m.count = 0; m.instanceMatrix.needsUpdate = true; } const n = Math.ceil(l.length * 1.15) + 8;
        m = quietIds(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); return new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ visible: false }), n); });
        m.name = 'tide ' + k; m.layers.mask = 0; m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.userData.decor = true; this.group.add(m); m.updateMatrixWorld(true); this.meshes.set(k, m); many(m, MODEL[k]);
      }
      l.forEach((q, i) => m!.setMatrixAt(i, q)); m.count = l.length; m.instanceMatrix.needsUpdate = true;
    }
  }
}
