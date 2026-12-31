// Look 2 (render/look.ts): the little fish close about the lens. The island's own fish (src/eco/fish.ts) live where today's
// camera is looked for, in schools spread over the whole sea: a lens three metres from a resident mostly has none in its picture.
// These are for the picture alone, of two kinds the sea has already, in their own shapes and skins (render/life2.ts):
//  - green chromis over a branching coral, a few to a colony, each going round in its own small way and never far from it;
//  - a few loose schools of sergeants, each on its own round of some ten metres, over the coral heads and under the surface.
// Nobody meets, counts, eats or names them; they are no part of the life, and touch no chance: where one is comes from its
// place and the time (uTime), so a cut finds it where it would have been.
// None of them comes from nothing or goes before the lens (the owner's rule for all that lives):
//  - chromis have their coral. Past some forty metres they are down among its branches, and rise out of it as the lens comes nearer;
//    at dusk they go down into it, colony by colony, and stay there, whole, till the morning. Only one down in there is left out, from
//    afar. Which corals have any hangs on the place alone, never on how many others are about.
//  - sergeants are there out to where this water has taken nearly all of them (as eco/unseen.ts sightRange). By night they keep low over
//    the reef and go slowly.
//  - one right before the lens makes way for it.
import * as THREE from 'three';
import { U } from './common';
import { quietIds } from './light2';
import type { Life } from './life2';

const OUT = 36, HOME = 46;                       // (m from the lens: chromis nearer than the one are out, past the other all are down in their coral)
const SEEN = 20, LOST = 26;                      // (m: one down in its coral is drawn whole nearer than the one, not past the other)
const SQ = 6, MOST = 11;                         // (one coral with chromis to a square of so many metres; how many fish at most)
const CELL = 19, PER = 11;                       // (a round a square of so many metres, fish a school)
const FAR = 90;                                  // (m: no sergeant further off, however clear the water; they go over ten metres more)
const h2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LEN = 1.28;                                // (how long the shapes are at size 1: eco/fish.ts)

interface Kind { life: Life; mesh: THREE.InstancedMesh; swim: THREE.InstancedBufferAttribute; bend: THREE.InstancedBufferAttribute; free: number[]; per: number }
interface Coral { x: number; y: number; z: number; s: number; top: number; R: number; e: number; key: string }
interface Host { x: number; y: number; z: number; r: number; low: number; top: number; R: number; n: number; seed: number; from: number; seen: boolean }
interface Round { x: number; z: number; r: number; a: number; way: number; y: number[]; seed: number; from: number; seen: boolean; mid: number }

export class School2 {
  /** LAB: off, none. */
  on = true; stats = { hosts: 0, rounds: 0, fish: 0, sight: 0, lookMs: 0 };
  private kinds: Record<string, Kind> = {}; private hosts = new Map<string, Host>(); private rounds = new Map<string, Round | null>();
  private cx = 1e9; private cz = 1e9; private cells = -1; private full = false; private far = 0;
  private went = 0; private was = -1; private f = new THREE.Frustum(); private m = new THREE.Matrix4(); private b = new THREE.Sphere();
  constructor(private oc: any) {
    for (const [id, per, most] of [['chromis', MOST, 240], ['sergeant', PER, 120]] as const) {   // (most: more than there are squares about the lens)
      const CAP = per * most;
      const s = oc.fish.find((f: any) => f.sp.id === id), by = s?.mesh?.userData.life2?.by; if (!by) continue;
      quietIds(() => {
        const g = new THREE.BufferGeometry(), swim = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3), bend = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1);
        g.setAttribute('aSwim', swim); g.setAttribute('aBend', bend);   // (no shape of its own: life2.ts draws it, or nothing does)
        const mesh = new THREE.InstancedMesh(g, by, CAP); mesh.instanceMatrix.array.fill(0); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.decor = true; mesh.name = 'school2'; oc.group.add(mesh);
        const life: Life = { old: mesh, by, file: 'sakana', state: id, nums: [['aSwim', 3], ['aBend', 1]], gill: true };
        oc.life2.add(life); this.kinds[id] = { life, mesh, swim, bend, free: Array.from({ length: most }, (_, i) => (most - 1 - i) * per), per };
      });
    }
  }
  private hide(k: Kind, q: { from: number; seen: boolean }) { if (q.seen) (k.mesh.instanceMatrix.array as Float32Array).fill(0, q.from * 16, (q.from + k.per) * 16); q.seen = false; }
  private free(k: Kind, q: { from: number; seen: boolean }) { this.hide(k, q); k.free.push(q.from); }
  /** The branching corals of a cell that could have fish: not those that have the surface on their back. */
  private corals = new Map<object, Coral[]>();
  private of(c: any): Coral[] {
    let l = this.corals.get(c); if (l) return l; this.corals.set(c, l = []);
    for (const p of c.r2.parts) for (const i of p.ids) { const o = i * 16, M = p.M, x = M[o + 12], y = M[o + 13], z = M[o + 14], s = p.size[i], e = h2(x, z); if (s >= 0.75 && e >= 0.35) l.push({ x, y, z, s, top: p.kind.top * s, R: p.kind.R * s, e, key: x.toFixed(2) + ',' + z.toFixed(2) }); }
    return l;
  }
  /** What stands in a cell of the others: its middle, how far from it any side of them is; then of each its place, its side, its top. */
  private rocks = new WeakMap<object, number[]>(); private about: number[][] = [];
  private others(c: any) {
    let l = this.rocks.get(c); if (l) return l; this.rocks.set(c, l = [0, 0, 0]);
    for (const p of c.r2.parts) for (const i of p.ids) { const o = i * 16, R = p.kind.R * p.size[i]; if (R > 0.2) l.push(p.M[o + 12], p.M[o + 14], R * 0.85, p.M[o + 13] + p.kind.top * p.size[i]); }
    let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (let i = 3; i < l.length; i += 4) { a = Math.min(a, l[i] - l[i + 2]); b = Math.max(b, l[i] + l[i + 2]); e = Math.min(e, l[i + 1] - l[i + 2]); f = Math.max(f, l[i + 1] + l[i + 2]); }
    l[0] = (a + b) / 2; l[1] = (e + f) / 2; l[2] = l.length > 3 ? Math.hypot(b - a, f - e) / 2 : -1e9; return l;
  }
  /** A ring round a branching coral that runs into no rock and no other colony: over those that stand a little higher than its fish
   *  would swim they swim higher, from taller ones they keep away. (How wide it is, how high they swim at least; no room: null.) */
  private ways = new Map<string, [number, number] | null>(); private waysOf = -1;
  private ring(key: string, x: number, y: number, z: number, r: number, sea: number): [number, number] | null {
    if (this.waysOf !== this.oc.cells.length) { this.ways.clear(); this.rocks = new WeakMap(); this.waysOf = this.oc.cells.length; }
    let w = this.ways.get(key); if (w !== undefined) return w; w = null; const by: [number, number][] = [];   // (how far off its side is, its top)
    for (const l of this.about) if (Math.hypot(l[0] - x, l[1] - z) < l[2] + r + 0.3) for (let i = 3; i < l.length; i += 4) { const d = Math.hypot(l[i] - x, l[i + 1] - z) - l[i + 2]; if (d < r + 0.3 && l[i + 3] > y) by.push([d, l[i + 3]]); }
    for (const k of [1, 0.65, 0.4]) { let top = y; for (const [d, h] of by) if (d < r * k + 0.3) top = Math.max(top, h); if (top < y + 0.7 && top < sea - 0.7) { w = [r * k, top]; break; } }   // (0.3: their own small ring, and half a fish)
    this.ways.set(key, w); return w;
  }
  /** How high it is there over the floor and what stands on it. */
  private bed(x: number, z: number) { const T = this.oc.T, h = T.drawn(x, z), o = T.obst?.get(x, z); return Number.isFinite(o) && o > h ? o : h; }
  // which corals and which rounds are near enough
  private look(x: number, z: number, far: number) {
    const t0 = performance.now(), C = this.kinds.chromis, S = this.kinds.sergeant, sea = U.uSeaH.value as number, seen = new Set<string>();
    if (C && this.oc.reef2?.loaded) {
      this.about = []; for (const c of this.oc.cells) if (c.r2 && c.r2.coral !== 'branch' && Math.hypot(c.x - x, c.z - z) < HOME + 70 && this.oc.reef2.has(c)) { const l = this.others(c); if (Math.hypot(l[0] - x, l[1] - z) < l[2] + HOME + SQ * 2) this.about.push(l); }
      const by = new Map<string, Coral[]>(); for (const c of this.oc.cells) if (c.r2?.coral === 'branch' && Math.hypot(c.x - x, c.z - z) < HOME + 60 && this.oc.reef2.has(c)) for (const q of this.of(c)) {
        if (Math.hypot((Math.floor(q.x / SQ) + 0.5) * SQ - x, (Math.floor(q.z / SQ) + 0.5) * SQ - z) > HOME + SQ) continue; const k = Math.floor(q.x / SQ) + ',' + Math.floor(q.z / SQ), l = by.get(k); if (l) l.push(q); else by.set(k, [q]);
      }
      for (const l of by.values()) for (const q of l.sort((a, b) => b.e - a.e).slice(0, 3)) {   // (the first of the square's that has room about it)
        if (sea - q.y - q.top < 0.5) continue; if (this.hosts.has(q.key)) { seen.add(q.key); break; }
        const w = this.ring(q.key, q.x, q.y + q.top * 0.75, q.z, Math.min(1.1, 0.45 + q.s * 0.35), sea); if (!w) continue; const from = C.free.pop(); if (from === undefined) break;
        seen.add(q.key); this.hosts.set(q.key, { x: q.x, y: q.y, z: q.z, r: w[0], low: w[1], top: q.top, R: q.R, n: 5 + Math.floor(h2(q.z, q.x) * (MOST - 4)), seed: q.e * 100, from, seen: false }); break;
      }
      for (const [k, q] of this.hosts) if (!seen.has(k)) { this.free(C, q); this.hosts.delete(k); }
    }
    if (S) {
      const at = new Set<string>(), R = far + 22, reach = Math.ceil(R / CELL);
      for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
        const a = Math.floor(x / CELL) + i, b = Math.floor(z / CELL) + j, key = a + ',' + b; if (Math.hypot((a + 0.5) * CELL - x, (b + 0.5) * CELL - z) > R) continue; at.add(key); if (this.rounds.has(key)) continue;
        const e = h2(a + 0.5, b - 0.5), X = (a + 0.3 + 0.4 * e) * CELL, Z = (b + 0.3 + 0.4 * h2(b, a)) * CELL, r = 4.5 + 3.5 * h2(a - 3, b), y: number[] = []; let ok = e > 0.25;
        for (let k = 0; ok && k < 24; k++) { const w = k / 24 * 2 * Math.PI; let top = -1e9; for (const d of [-0.8, 0, 0.8]) top = Math.max(top, this.bed(X + Math.cos(w) * (r + d), Z + Math.sin(w) * (r + d) * 0.8)); y.push(top); if (top > sea - 1.0) ok = false; }   // (room for them all the way round, or there is no school here)
        const from = ok ? S.free.pop() : undefined; this.rounds.set(key, from === undefined ? null : { x: X, z: Z, r, a: e * 6.283, way: e > 0.62 ? 1 : -1, seed: e * 57, from, seen: false, mid: (Math.min(...y) + Math.max(...y)) / 2,
          y: y.map((_, k) => { let s = 0; for (let d = -2; d <= 2; d++) s = Math.max(s, y[(k + d + 24) % 24] - sea + 60); return s + sea - 60; }) });
      }
      for (const [k, q] of this.rounds) if (!at.has(k)) { if (q) this.free(S, q); this.rounds.delete(k); }
    }
    this.stats.hosts = this.hosts.size; this.stats.rounds = [...this.rounds.values()].filter(Boolean).length; this.stats.lookMs = performance.now() - t0;
  }
  private set(k: Kind, i: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, seed: number, beat: number, bend: number) {
    const M = k.mesh.instanceMatrix.array as Float32Array, o = i * 16, l = Math.hypot(vx, vy, vz) || 1, fx = vx / l, fy = vy / l, fz = vz / l, h = Math.hypot(fx, fz) || 1e-4;
    // (its nose along +z of the shape, its back up)
    const ax = fz / h, az = -fx / h, ux = -fy * fx / h, uy = h, uz = -fy * fz / h;
    M[o] = ax * s; M[o + 1] = 0; M[o + 2] = az * s; M[o + 3] = 0; M[o + 4] = ux * s; M[o + 5] = uy * s; M[o + 6] = uz * s; M[o + 7] = 0; M[o + 8] = fx * s; M[o + 9] = fy * s; M[o + 10] = fz * s; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    k.swim.setXYZ(i, seed, beat, h2(seed, 7)); k.bend.setX(i, bend);
  }
  private see(x: number, y: number, z: number, r: number) { this.b.center.set(x, y, z); this.b.radius = r; return this.f.intersectsSphere(this.b); }
  /** Just before a camera draws the sea, before the animals' shapes are picked for it. */
  swim(cam: THREE.Camera) {
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], sea = U.uSeaH.value as number, on = this.on && !!this.oc.life2?.loaded && y < sea + FAR + 10;
    for (const k in this.kinds) this.kinds[k].mesh.visible = on; if (!on) return;
    // (how far a small fish can be made out in this water: past it a tenth of its contrast is left, and it is a pixel or two)
    const night = U.uNight.value as number, sight = Math.min(FAR, Math.log(10) / ((U.uFogDen.value as number) * (1 + 0.15 * night) * (1 + 2.2 * (U.uMurk.value as number)))); this.stats.sight = sight;
    const n = this.oc.cells.length; if (Math.hypot(x - this.cx, z - this.cz) > 1.5 || n !== this.cells || Math.abs(sight - this.far) > 5 || this.oc.reef2?.loaded && !this.full) { this.full = !!this.oc.reef2?.loaded; this.cx = x; this.cz = z; this.cells = n; this.far = sight; this.look(x, z, sight); }
    const t = U.uTime.value as number, low = sm(0.25, 0.7, night), C = this.kinds.chromis, S = this.kinds.sergeant; let fish = 0;
    this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    // (the way the schools have gone: less by night. Kept as a sum, so that slowing down moves nobody)
    if (this.was < 0) this.went = t; else this.went += (t - this.was) * (1 - 0.75 * low); this.was = t; const went = this.went;
    // (one that would be in the lens is a little aside of it)
    const way = (p: number[]) => { const dx = p[0] - x, dy = p[1] - y, dz = p[2] - z, d = Math.hypot(dx, dy, dz); if (d < 1.2) { const k = (d + 0.55 * (1 - sm(0, 1.2, d))) / Math.max(d, 1e-3); p[0] = x + dx * k; p[1] = Math.min(y + dy * k, sea - 0.1); p[2] = z + dz * k; } return d; }, P = [0, 0, 0];
    if (C) for (const q of this.hosts.values()) {
      const far = Math.hypot(q.x - x, q.y - y, q.z - z), dusk = 0.12 + 0.30 * h2(q.seed, 21), gone = night > dusk + 0.11 && far > LOST + 2 || far > HOME + 1;
      if (gone || !this.see(q.x, q.y + q.top, q.z, 2)) { this.hide(C, q); continue; } q.seen = true; fish += q.n;
      for (let i = 0; i < q.n; i++) {
      // (each on a small ring of its own that itself goes slowly about the colony: they hang there, turn, and dart a little)
        const s = q.seed + i * 3.7, r1 = q.r * (0.35 + 0.65 * h2(s, 1)), w1 = 0.10 + 0.10 * h2(s, 2), w2 = 0.5 + 0.5 * h2(s, 3), r2 = 0.10 + 0.13 * h2(s, 4), a = s * 2.4 + t * w1 * (h2(s, 5) > 0.5 ? 1 : -1), b = s + t * w2, sg = h2(s, 5) > 0.5 ? 1 : -1;
        const X = q.x + Math.cos(a) * r1 + Math.cos(b) * r2, Z = q.z + Math.sin(a) * r1 + Math.sin(b) * r2, lift = 0.10 + 0.42 * h2(s, 6), Y = Math.min(sea - 0.25, Math.max(q.low, q.y + q.top * (0.75 + 0.25 * h2(s, 9)), this.oc.T.drawn(X, Z)) + lift + Math.sin(t * 0.6 + s) * 0.05);
        const vx = -Math.sin(a) * r1 * w1 * sg - Math.sin(b) * r2 * w2, vz = Math.cos(a) * r1 * w1 * sg + Math.cos(b) * r2 * w2, vy = Math.cos(t * 0.6 + s) * 0.03 * 0.5;
        // (its own place down among the branches, where it hangs nearly still; up: how far out of it it is, by the distance and by the light)
        const d0 = OUT + 5 * h2(q.seed, 22) + 2 * h2(s, 23), n0 = dusk + 0.08 * h2(s, 24), up = (1 - sm(d0, d0 + 3, far)) * (1 - sm(n0, n0 + 0.025, night)), ha = i * 2.39996 + q.seed, hr = q.R * 0.42 * Math.sqrt((i + 0.4) / q.n), hd = s * 5.1;
        P[0] = q.x + Math.cos(ha) * hr + 0.012 * Math.sin(t * 0.5 + s); P[1] = q.y + q.top * (0.34 + 0.24 * h2(s, 25)) + 0.008 * Math.sin(t * 0.8 + s * 2); P[2] = q.z + Math.sin(ha) * hr;
        const side = Math.min(1, up * 1.6), rise = up; P[0] += (X - P[0]) * side; P[2] += (Z - P[2]) * side; P[1] += (Y - P[1]) * rise;
        const d = way(P), still = 0.12 * (1 - side);
        this.set(C, q.from + i, P[0], P[1], P[2], vx * side + Math.cos(hd) * still, vy * side + 0.02 * still, vz * side + Math.sin(hd) * still, (0.066 + 0.026 * h2(s, 8)) / LEN * Math.max(sm(0, 0.12, up), 1 - sm(SEEN, LOST, d)), s, 6 + 5 * h2(s, 10), 0.25);
      }
    }
    if (S) for (const q of this.rounds.values()) if (q) {
      if (Math.hypot(q.x - x, q.mid - y, q.z - z) - q.r - 2 > sight + 10 || !this.see(q.x, q.mid + 1, q.z, q.r + 4)) { this.hide(S, q); continue; } q.seen = true; fish += PER;
      for (let i = 0; i < PER; i++) {
        const s = q.seed + i * 5.3, w = 0.42 / q.r * q.way, back = (i % 4) * 0.36 + 0.3 * h2(s, 1), side = ((i * 7) % 5 - 2) * 0.24 + 0.12 * Math.sin(t * 0.5 + s), a = q.a + went * w - back / q.r * q.way + 0.03 * Math.sin(t * 0.37 + s), R = q.r + side;
        const X = q.x + Math.cos(a) * R, Z = q.z + Math.sin(a) * R * 0.8, k = ((a / (2 * Math.PI)) % 1 + 1) % 1 * 24, k0 = Math.floor(k) % 24, f = k - Math.floor(k), g = f * f * (3 - 2 * f), top = q.y[k0] * (1 - g) + q.y[(k0 + 1) % 24] * g, h = h2(s, 2);
        P[0] = X; P[1] = Math.min(sea - 0.3, top + (0.45 + 0.5 * h) * (1 - low) + (0.14 + 0.16 * h) * low + 0.08 * (1 - 0.7 * low) * Math.sin(t * 0.45 + s * 2)); P[2] = Z; const d = way(P);
        this.set(S, q.from + i, P[0], P[1], P[2], -Math.sin(a) * w * R, (q.y[(k0 + 1) % 24] - q.y[k0]) * w / (2 * Math.PI) * 24 * 0.5, Math.cos(a) * w * R * 0.8, (0.115 + 0.04 * h2(s, 8)) / LEN * (1 - sm(sight, sight + 10, d)), s, 5 + 2 * h2(s, 10), 0.10 * q.way);
      }
    }
    this.stats.fish = fish;
  }
}
