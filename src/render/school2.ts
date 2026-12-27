// Look 2 (render/look.ts): the little fish close about the lens. The island's own fish (src/eco/fish.ts) live where today's
// camera is looked for, in schools spread over the whole sea: a lens three metres from a resident mostly has none in its picture.
// These are for the picture alone, of two kinds the sea has already, in their own shapes and skins (render/life2.ts):
//  - green chromis over a branching coral, a few to a colony, each going round in its own small way and never far from it;
//  - a few loose schools of sergeants, each on its own round of some ten metres, over the coral heads and under the surface.
// Nobody meets, counts, eats or names them; they are no part of the life, and touch no chance: where one is comes from its
// place and the time (uTime), so a cut finds it where it would have been. By night there are none (they sleep among the branches).
import * as THREE from 'three';
import { U } from './common';
import { quietIds } from './light2';
import type { Life } from './life2';

const CAP = 160, NEAR = 15, GONE = 19;          // (m from the lens: whole nearer than the one, none past the other)
const CELL = 19, PER = 11;                       // (a round a square of so many metres, fish a school)
const h2 = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LEN = 1.28;                                // (how long the shapes are at size 1: eco/fish.ts)

interface Kind { life: Life; mesh: THREE.InstancedMesh; swim: THREE.InstancedBufferAttribute; bend: THREE.InstancedBufferAttribute; used: Int32Array }
interface Host { x: number; y: number; z: number; r: number; low: number; top: number; n: number; seed: number; from: number }
interface Round { x: number; z: number; r: number; a: number; way: number; y: number[]; seed: number; from: number }

export class School2 {
  /** LAB: off, none. */
  on = true; stats = { hosts: 0, rounds: 0 };
  private kinds: Record<string, Kind> = {}; private hosts = new Map<string, Host>(); private rounds = new Map<string, Round | null>();
  private cx = 1e9; private cz = 1e9; private cells = -1; private full = false;
  constructor(private oc: any) {
    for (const id of ['chromis', 'sergeant']) {
      const s = oc.fish.find((f: any) => f.sp.id === id), by = s?.mesh?.userData.life2?.by; if (!by) continue;
      quietIds(() => {
        const g = new THREE.BufferGeometry(), swim = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3), bend = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1);
        g.setAttribute('aSwim', swim); g.setAttribute('aBend', bend);   // (no shape of its own: life2.ts draws it, or nothing does)
        const mesh = new THREE.InstancedMesh(g, by, CAP); mesh.instanceMatrix.array.fill(0); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.decor = true; mesh.name = 'school2'; oc.group.add(mesh);
        const life: Life = { old: mesh, by, file: 'sakana', state: id, nums: [['aSwim', 3], ['aBend', 1]], gill: true };
        oc.life2.add(life); this.kinds[id] = { life, mesh, swim, bend, used: new Int32Array(CAP) };
      });
    }
  }
  /** Room for n of a kind, side by side; -1: none left. */
  private room(k: Kind, n: number) { for (let i = 0, run = 0; i < CAP; i++) { run = k.used[i] ? 0 : run + 1; if (run === n) { k.used.fill(1, i - n + 1, i + 1); return i - n + 1; } } return -1; }
  private free(k: Kind | undefined, from: number, n: number) { if (!k || from < 0) return; k.used.fill(0, from, from + n); (k.mesh.instanceMatrix.array as Float32Array).fill(0, from * 16, (from + n) * 16); }
  /** A ring round a branching coral that runs into no rock and no other colony: over those that stand a little higher than its fish
   *  would swim they swim higher, from taller ones they keep away. (How wide it is, how high they swim at least; no room: null.) */
  private ways = new Map<string, [number, number] | null>(); private waysOf = -1;
  private ring(key: string, x: number, y: number, z: number, r: number, sea: number): [number, number] | null {
    if (this.waysOf !== this.oc.cells.length) { this.ways.clear(); this.waysOf = this.oc.cells.length; }
    let w = this.ways.get(key); if (w !== undefined) return w; w = null; const by: [number, number][] = [];   // (how far off its side is, its top)
    for (const c of this.oc.cells) if (c.r2 && c.r2.coral !== 'branch' && Math.hypot(c.x - x, c.z - z) < 70 && this.oc.reef2.has(c)) for (const p of c.r2.parts) for (const i of p.ids) {
      const o = i * 16, M = p.M, R = p.kind.R * p.size[i], d = Math.hypot(M[o + 12] - x, M[o + 14] - z) - R * 0.85, top = M[o + 13] + p.kind.top * p.size[i]; if (R > 0.2 && d < r + 0.3 && top > y) by.push([d, top]);
    }
    for (const k of [1, 0.65, 0.4]) { let top = y; for (const [d, h] of by) if (d < r * k + 0.3) top = Math.max(top, h); if (top < y + 0.7 && top < sea - 0.7) { w = [r * k, top]; break; } }   // (0.3: their own small ring, and half a fish)
    this.ways.set(key, w); return w;
  }
  /** How high it is there over the floor and what stands on it. */
  private bed(x: number, z: number) { const T = this.oc.T, h = T.drawn(x, z), o = T.obst?.get(x, z); return Number.isFinite(o) && o > h ? o : h; }
  // which corals and which rounds are near enough
  private look(x: number, z: number) {
    const C = this.kinds.chromis, S = this.kinds.sergeant, sea = U.uSeaH.value as number, seen = new Set<string>();
    if (C && this.oc.reef2?.loaded) for (const c of this.oc.cells) {
      if (c.r2?.coral !== 'branch' || Math.hypot(c.x - x, c.z - z) > GONE + 60 || !this.oc.reef2.has(c)) continue;
      for (const p of c.r2.parts) for (const i of p.ids) {
        const o = i * 16, M = p.M, X = M[o + 12], Y = M[o + 13], Z = M[o + 14], s = p.size[i]; if (s < 0.75 || Math.hypot(X - x, Z - z) > GONE + 3) continue;
        const key = X.toFixed(2) + ',' + Z.toFixed(2), e = h2(X, Z), top = p.kind.top * s; if (e < 0.35 || sea - Y - top < 0.5) continue;   // (not every colony, and none that has the surface on its back)
        seen.add(key); if (this.hosts.has(key)) continue; const w = this.ring(key, X, Y + top * 0.75, Z, Math.min(1.1, 0.45 + s * 0.35), sea); if (!w) continue; const n = 5 + Math.floor(e * 9), from = this.room(C, n); if (from < 0) continue;
        this.hosts.set(key, { x: X, y: Y, z: Z, r: w[0], low: w[1], top, n, seed: e * 100, from });
      }
    }
    for (const [k, q] of this.hosts) if (!seen.has(k)) { this.free(C, q.from, q.n); this.hosts.delete(k); }
    if (!S) return; const at = new Set<string>(), reach = Math.ceil(GONE / CELL);
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
      const a = Math.floor(x / CELL) + i, b = Math.floor(z / CELL) + j, key = a + ',' + b; at.add(key); if (this.rounds.has(key)) continue;
      const e = h2(a + 0.5, b - 0.5), X = (a + 0.3 + 0.4 * e) * CELL, Z = (b + 0.3 + 0.4 * h2(b, a)) * CELL, r = 4.5 + 3.5 * h2(a - 3, b), y: number[] = []; let ok = e > 0.25;
      for (let k = 0; ok && k < 24; k++) { const w = k / 24 * 2 * Math.PI; let top = -1e9; for (const d of [-0.8, 0, 0.8]) top = Math.max(top, this.bed(X + Math.cos(w) * (r + d), Z + Math.sin(w) * (r + d) * 0.8)); y.push(top); if (top > sea - 1.0) ok = false; }   // (room for them all the way round, or there is no school here)
      const from = ok ? this.room(S, PER) : -1; this.rounds.set(key, from < 0 ? null : { x: X, z: Z, r, a: e * 6.283, way: e > 0.62 ? 1 : -1, seed: e * 57, from,
        y: y.map((_, k) => { let s = 0; for (let d = -2; d <= 2; d++) s = Math.max(s, y[(k + d + 24) % 24] - sea + 60); return s + sea - 60; }) });
    }
    for (const [k, q] of this.rounds) if (!at.has(k)) { if (q) this.free(S, q.from, PER); this.rounds.delete(k); }
    this.stats = { hosts: this.hosts.size, rounds: [...this.rounds.values()].filter(Boolean).length };
  }
  private set(k: Kind, i: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, seed: number, beat: number, bend: number) {
    const M = k.mesh.instanceMatrix.array as Float32Array, o = i * 16, l = Math.hypot(vx, vy, vz) || 1, fx = vx / l, fy = vy / l, fz = vz / l, h = Math.hypot(fx, fz) || 1e-4;
    // (its nose along +z of the shape, its back up)
    const ax = fz / h, az = -fx / h, ux = -fy * fx / h, uy = h, uz = -fy * fz / h;
    M[o] = ax * s; M[o + 1] = 0; M[o + 2] = az * s; M[o + 3] = 0; M[o + 4] = ux * s; M[o + 5] = uy * s; M[o + 6] = uz * s; M[o + 7] = 0; M[o + 8] = fx * s; M[o + 9] = fy * s; M[o + 10] = fz * s; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    k.swim.setXYZ(i, seed, beat, h2(seed, 7)); k.bend.setX(i, bend);
  }
  /** Just before a camera draws the sea, before the animals' shapes are picked for it. */
  swim(cam: THREE.Camera) {
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], sea = U.uSeaH.value as number, on = this.on && !!this.oc.life2?.loaded && y < sea + 6 && y > -30 && (U.uNight.value as number) < 0.6;
    for (const k in this.kinds) this.kinds[k].mesh.visible = on; if (!on) return;
    const n = this.oc.cells.length; if (Math.hypot(x - this.cx, z - this.cz) > 1.5 || n !== this.cells || this.oc.reef2?.loaded && !this.full) { this.full = !!this.oc.reef2?.loaded; this.cx = x; this.cz = z; this.cells = n; this.look(x, z); }
    const t = U.uTime.value as number, fade = 1 - sm(0.3, 0.6, U.uNight.value as number);
    const C = this.kinds.chromis, S = this.kinds.sergeant;
    if (C) for (const q of this.hosts.values()) for (let i = 0; i < q.n; i++) {
      // (each on a small ring of its own that itself goes slowly about the colony: they hang there, turn, and dart a little)
      const s = q.seed + i * 3.7, r1 = q.r * (0.35 + 0.65 * h2(s, 1)), w1 = 0.10 + 0.10 * h2(s, 2), w2 = 0.5 + 0.5 * h2(s, 3), r2 = 0.10 + 0.13 * h2(s, 4), a = s * 2.4 + t * w1 * (h2(s, 5) > 0.5 ? 1 : -1), b = s + t * w2, sg = h2(s, 5) > 0.5 ? 1 : -1;
      const X = q.x + Math.cos(a) * r1 + Math.cos(b) * r2, Z = q.z + Math.sin(a) * r1 + Math.sin(b) * r2, lift = 0.10 + 0.42 * h2(s, 6), Y = Math.min(sea - 0.25, Math.max(q.low, q.y + q.top * (0.75 + 0.25 * h2(s, 9)), this.oc.T.drawn(X, Z)) + lift + Math.sin(t * 0.6 + s) * 0.05);
      const vx = -Math.sin(a) * r1 * w1 * sg - Math.sin(b) * r2 * w2, vz = Math.cos(a) * r1 * w1 * sg + Math.cos(b) * r2 * w2, vy = Math.cos(t * 0.6 + s) * 0.03 * 0.5, d = Math.hypot(X - x, Y - y, Z - z);
      this.set(C, q.from + i, X, Y, Z, vx, vy, vz, (0.066 + 0.026 * h2(s, 8)) / LEN * (1 - sm(NEAR, GONE, d)) * sm(0.25, 0.6, d) * fade, s, 6 + 5 * h2(s, 10), 0.25);
    }
    if (S) for (const q of this.rounds.values()) if (q) for (let i = 0; i < PER; i++) {
      const s = q.seed + i * 5.3, w = 0.42 / q.r * q.way, back = (i % 4) * 0.36 + 0.3 * h2(s, 1), side = ((i * 7) % 5 - 2) * 0.24 + 0.12 * Math.sin(t * 0.5 + s), a = q.a + t * w - back / q.r * q.way + 0.03 * Math.sin(t * 0.37 + s), R = q.r + side;
      const X = q.x + Math.cos(a) * R, Z = q.z + Math.sin(a) * R * 0.8, k = ((a / (2 * Math.PI)) % 1 + 1) % 1 * 24, k0 = Math.floor(k) % 24, f = k - Math.floor(k), g = f * f * (3 - 2 * f), top = q.y[k0] * (1 - g) + q.y[(k0 + 1) % 24] * g;
      const up = Math.min(sea - 0.3, top + 0.45 + 0.5 * h2(s, 2) + 0.08 * Math.sin(t * 0.45 + s * 2)), d = Math.hypot(X - x, up - y, Z - z);
      this.set(S, q.from + i, X, up, Z, -Math.sin(a) * w * R, (q.y[(k0 + 1) % 24] - q.y[k0]) * w / (2 * Math.PI) * 24 * 0.5, Math.cos(a) * w * R * 0.8, (0.115 + 0.04 * h2(s, 8)) / LEN * (1 - sm(NEAR, GONE, d)) * sm(0.3, 0.7, d) * fade, s, 5 + 2 * h2(s, 10), 0.10 * q.way);
    }
  }
}
