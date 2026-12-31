// The forest's floor close to, look 2 only (render/look.ts): roots round the trunks, fallen boughs, twigs and bark, ferns and seedlings
// standing in groups, and ways worn between them. Decoration and nothing else: no resident, no path, no list of solids and no
// save knows of any of it, nothing of the island is asked for a random number, and it is not there with the look off.
//  - Where each lies comes from the place itself (a hash), or from the trunk it belongs to: the same every time.
//  - What is higher than a sole lies only between two trunks too close to pass between; a bough or a fern can be stepped over or through,
//    and stands neither on a way of theirs nor by their homes (clear: shore.ts, as for ocean/ground-bits.ts).
//  - The worn ways run between the places they live and gather at, round every trunk. They are painted, with the earth bared
//    about the trunks and the damp under the ferns, into a map for the ground's shader (render/ground2.ts woodsMap).
//  - Models only (render/models2.ts many): the ferns go into the draws of the forest's own.
import * as THREE from 'three';
import { many, type ManyOpts } from '../render/models2';
import { quietIds } from '../render/light2';
import { woodsMap, WSIDE } from '../render/ground2';
import { hash } from '../core/math';

interface Trunk { x: number; z: number; y: number; h: number; g?: number; m?: ArrayLike<number> }   // (g: twice the kind, ocean/forest.ts; m: how it is placed, m[0], m[2] its width)
const FOOT = [0.043, 0.051, 0.035, 0.13];   // (each kind's trunk at the ground, of its crown's width: measured in public/models/ki-*.glb)
interface World {
  f: (x: number, z: number) => number; can: (x: number, z: number) => number;
  /** nothing solid within r of here, and nobody's home or way */ clear: (x: number, z: number, y: number, r: number) => boolean;
  trunks: (x: number, z: number, r: number, f: (t: Trunk) => void) => void;
  /** the trees left out of the picture because they stand before the camera, and how far (0..1): ocean/ghost.ts */ faint: () => Iterable<{ x: number; z: number; g: number }>;
  /** goes up when a tree is felled */ felled: () => number;
}
const KINDS = ['ne-a', 'ne-b', 'eda', 'marota', 'kuzu', 'a', 'b', 'c'] as const; type Kind = (typeof KINDS)[number];
const BARK = new THREE.Color(0.76, 0.76, 0.74);   // (as dark as the trunks' feet in the shade: render/models2-mat.ts M_FOOT)
const opts = (k: Kind): ManyOpts => (k.length === 1 ? { id: 'shitakusa', state: k, plant: true, mid: 40, end: 40 } : { id: 'rinsho', state: k, tint: BARK, shadow: false, near: k === 'marota' ? 8 : 6.5, mid: 30, end: k[0] === 'n' ? 24 : 30 });   // (a, b, c: with the forest's own, ocean/forest.ts)
const C = 16, R = 53, MAP = 72;   // (m: a square's side; how far off they are laid out: as far as a fern is drawn through a lens of 40 degrees, 47, and the five the camera goes till they are laid out anew — nearer, and one stood there at once, whole; how far the camera may go from the map's middle)
/** Where they come and go: the house, the hut in the west, the shell heap, the two far shores, the grove where they fell (as render/open2.ts and the residents' own days have it). */
const HOUSE: P2 = [52, -152], WAYS: P2[][] = [[HOUSE, [-20, -196], [-117, -290]], [[-104, -300], [-88, -380], [-72, -430]], [HOUSE, [6, -260], [-36, -368], [-72, -428]], [[-36, -368], [20, -468], [66, -502]], [HOUSE, [150, -40], [333, 66]], [HOUSE, [220, -220], [405, -285]]];
type P2 = [number, number];
interface Cell { n: Record<Kind, number[]>; ver: number }

export class Woods2 {
  private at = new THREE.Vector3(1e9, 0, 0); private cells = new Map<string, Cell>(); private meshes = new Map<Kind, THREE.InstancedMesh>(); private ways: Map<number, number[][]> | null = null; private map: P2 | null = null; private ver = -1;
  /** LAB */ stats = { n: {} as Record<string, number>, ms: 0, mapMs: 0 };
  constructor(private group: THREE.Group, private w: World) {}
  // the ways: a wandering line from place to place, bent round each trunk in turn; kept by squares of 16 m
  private lines() {
    const by = new Map<number, number[][]>();
    WAYS.forEach((W, k) => {
      const P: P2[] = [];
      for (let i = 0; i + 1 < W.length; i++) { const [a, b] = [W[i], W[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4), nx = -(b[1] - a[1]) / (n * 2.4), nz = (b[0] - a[0]) / (n * 2.4); for (let j = 0; j < n; j++) { const t = j / n, s = Math.sin(t * Math.PI), q = s * (7 * Math.sin(t * 9 + k * 2.1 + i) + 3 * Math.sin(t * 23 + k)); P.push([a[0] + (b[0] - a[0]) * t + nx * q, a[1] + (b[1] - a[1]) * t + nz * q]); } } P.push(W[W.length - 1]);
      for (let r = 0; r < 10; r++) {
        for (let i = 1; i < P.length - 1; i++) { const p = P[i], a = P[i - 1], b = P[i + 1]; p[0] += ((a[0] + b[0]) / 2 - p[0]) * 0.35; p[1] += ((a[1] + b[1]) / 2 - p[1]) * 0.35; }
        for (const p of P) if (this.w.can(p[0], p[1]) > 0.3) this.w.trunks(p[0], p[1], 0.75, (t) => { const dx = p[0] - t.x, dz = p[1] - t.z, d = Math.hypot(dx, dz) || 1e-3, q = Math.max(0, 1.25 - d) / d; p[0] += dx * q; p[1] += dz * q; });
      }
      for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], s = [a[0], a[1], b[0], b[1]]; for (const c of new Set([key(a[0] - 4, a[1] - 4), key(a[0] + 4, a[1] - 4), key(a[0] - 4, a[1] + 4), key(a[0] + 4, a[1] + 4), key(b[0], b[1])])) { let l = by.get(c); if (!l) by.set(c, l = []); l.push(s); } }
    });
    return by;
  }
  /** The ferns and seedlings within r of a place, drawn now or not, as upright cylinders: for the camera of a place (main.ts cam2Put). */
  low(x: number, z: number, r: number) {
    const out: { x: number; z: number; y0: number; y1: number; r: number }[] = [];
    for (let j = Math.floor((z - r) / C); j <= (z + r) / C; j++) for (let i = Math.floor((x - r) / C); i <= (x + r) / C; i++) { const c = this.cell(i, j); for (const k of ['a', 'b', 'c'] as Kind[]) for (let o = 0, a = c.n[k]; o < a.length; o += 16) if (Math.hypot(a[o + 12] - x, a[o + 14] - z) < r) out.push({ x: a[o + 12], z: a[o + 14], y0: a[o + 13], y1: a[o + 13] + Math.hypot(a[o + 4], a[o + 5], a[o + 6]), r: 0.5 * Math.hypot(a[o], a[o + 1], a[o + 2]) }); }
    return out;
  }
  /** How far a place is from the middle of the nearest way (m; 4: that or more). */
  private way(x: number, z: number) { this.ways ??= this.lines(); let d = 4; for (const s of this.ways.get(key(x, z)) ?? []) d = Math.min(d, toLine(s, x, z)); return d; }
  private cell(ci: number, cj: number): Cell {
    const k = ci + ',' + cj, had = this.cells.get(k), ver = this.w.felled(); if (had && had.ver === ver) return had;
    const n = Object.fromEntries(KINDS.map((q) => [q, [] as number[]])) as Cell['n'], w = this.w, x0 = ci * C, z0 = cj * C;
    const lay = (kind: Kind, x: number, z: number, turn: number, wide: number, high: number, sink = 0, up = 1, r = 0.4) => {   // (on the slope that lies under it)
      const y = w.f(x, z); _n.set(-(w.f(x + r, z) - w.f(x - r, z)) / (2 * r) * up, 1, -(w.f(x, z + r) - w.f(x, z - r)) / (2 * r) * up).normalize();
      _q.setFromUnitVectors(UP, _n).multiply(_q2.setFromAxisAngle(UP, turn)); _m.compose(_p.set(x, y - sink, z), _q, _s.set(wide, high, wide)).toArray(n[kind], n[kind].length);
    };
    if (w.can(x0 + C / 2, z0 + C / 2) > 0.1 || w.can(x0, z0) > 0.3 || w.can(x0 + C, z0 + C) > 0.3 || w.can(x0 + C, z0) > 0.3 || w.can(x0, z0 + C) > 0.3) {
      const T: Trunk[] = []; w.trunks(x0 + C / 2, z0 + C / 2, C * 0.72 + 2, (t) => T.push(t));
      for (const t of T) {
        if (t.x < x0 || t.x >= x0 + C || t.z < z0 || t.z >= z0 + C) continue; const h = hash(t.x * 3.7, t.z * 5.9), g = hash(t.z * 2.3, t.x * 8.1);
        { const foot = FOOT[(t.g ?? 0) >> 1] * (t.m ? Math.hypot(t.m[0], t.m[2]) : t.h * 0.8), hau = (t.g ?? 0) >> 1 === 1, s = Math.min(1.25, Math.max(0.45, foot / 0.165)) * (0.88 + 0.24 * hash(t.x, t.z * 4.4));   // (as wide as its trunk: they leave it at a tenth of a metre from the middle; nearly flat under the hau: its trunks part and lean at the ground, and knees stood free beside them)
          // (they lie on a plane: where the ground falls away under it, as over a beach's edge, all of them lower; where it falls away too far, none)
          const y0 = w.f(t.x, t.z), sx = (w.f(t.x + 1, t.z) - w.f(t.x - 1, t.z)) / 2, sz = (w.f(t.x, t.z + 1) - w.f(t.x, t.z - 1)) / 2; let gap = 0; for (let k = 0; k < 8; k++) { const a = k * 0.7854, X = Math.cos(a) * 1.25 * s, Z = Math.sin(a) * 1.25 * s; gap = Math.max(gap, y0 + sx * X + sz * Z - w.f(t.x + X, t.z + Z)); }
          if (gap < 0.16) lay(h < 0.5 ? 'ne-a' : 'ne-b', t.x, t.z, g * 6.28, s, s * (hau ? 0.24 + 0.12 * g : 0.46 + 0.28 * g), 0.012 + 0.6 * gap, 1, 1); }
        if (h > 0.62) { const a = g * 6.28 + 2, d = 0.9 + 0.5 * h; const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (this.way(x, z) > 0.9 && w.clear(x, z, w.f(x, z), 0)) lay('kuzu', x, z, a, 0.65 + 0.4 * g, 0.7); }
        // (a length of dead trunk, where another tree stands so close that nobody passes between)
        for (const o of T) { const d = Math.hypot(o.x - t.x, o.z - t.z); if (d > 1.1 && d < 1.95 && (o.x > t.x || (o.x === t.x && o.z > t.z)) && h > 0.25) { lay('marota', (o.x + t.x) / 2, (o.z + t.z) / 2, -Math.atan2(o.z - t.z, o.x - t.x), Math.min(1, d / 1.7), 0.9 + 0.4 * g, 0.02, 1, 0.6); break; } }
      }
      // boughs, three to a square at most
      for (let i = 0; i < 4; i++) { const a = hash(x0 + i * 7.7, z0 * 1.3), b = hash(z0 - i * 3.1, x0 * 1.9 + 5), x = x0 + a * C, z = z0 + b * C, u = hash(x * 3.3, z * 6.1); if (u < 0.72 && w.can(x, z) > 0.55 && this.way(x, z) > 1.5 && w.clear(x, z, w.f(x, z), 0.35)) lay('eda', x, z, u * 40, 0.65 + 0.75 * b, 0.7 + 0.5 * a, 0.012); }
      // ferns and seedlings: groups some metres across, thick in the middle, each mostly of one kind; between them the floor lies bare
      for (let i = 0; i < 4; i++) {
        const cx = x0 + ((i & 1) + hash(x0 + i, z0 * 2.1)) * C / 2, cz = z0 + ((i >> 1) + hash(z0 + i, x0 * 1.7)) * C / 2, u = hash(cx * 2.9, cz * 4.7); if (u > 0.66) continue;
        const rad = 1.1 + 2.3 * hash(cz, cx * 3.1), of = 'aaabc'[Math.floor(u / 0.66 * 4.99)] as Kind, m = Math.round(rad * rad * 1.9 + 3);
        for (let j = 0; j < m; j++) {
          const a = j * 2.39996 + u * 9, q = Math.sqrt((j + 0.5) / m), x = cx + Math.cos(a) * q * rad + (hash(cx + j, cz) - 0.5) * 0.5, z = cz + Math.sin(a) * q * rad * 0.8 + (hash(cz, cx + j) - 0.5) * 0.5, v = hash(x * 5.1, z * 3.9);
          if (w.can(x, z) < 0.5 || w.f(x, z) < 0.6 || v < q * 0.45 || this.way(x, z) < 0.75 + 0.3 * v || !w.clear(x, z, w.f(x, z), 0)) continue;
          const h = (0.95 - 0.5 * q) * (0.55 + 0.6 * v); lay(v > 0.86 ? 'b' : of, x, z, v * 90, h * (of === 'c' ? 1.35 : 1.7), h * (of === 'c' ? 1.25 : 1.05), 0.01, 0.5);
        }
      }
    }
    const c = { n, ver }; this.cells.set(k, c); return c;
  }
  // a tree left out because it stands before the camera (ocean/ghost.ts) takes its roots with it: they sink, and rise again with it
  private sunk = new Map<string, number>();
  private sink(anew: boolean) {
    const now = new Map<string, number>(); for (const t of this.w.faint()) if (t.g > 0) now.set(at2(t.x, t.z), t.g);
    if (!anew && now.size === this.sunk.size && [...now].every(([k, g]) => this.sunk.get(k) === g)) return; const was = this.sunk; this.sunk = now;
    if (now.size || (was.size && !anew)) for (const k of ['ne-a', 'ne-b'] as Kind[]) {
      const m = this.meshes.get(k); if (!m) continue; const a = m.instanceMatrix.array as Float32Array; let hit = false;
      for (let i = 0; i < m.count * 16; i += 16) { const q = at2(a[i + 12], a[i + 14]), g = now.get(q) ?? 0, o = anew ? 0 : was.get(q) ?? 0; if (g !== o) { a[i + 13] += (o - g) * 0.9; hit = true; } }
      if (hit) m.instanceMatrix.needsUpdate = true;
    }
  }
  /** Each frame: laid out again when the camera has gone some metres. */
  update(cam: THREE.Vector3, near: number) { this.sink(this.lay(cam, near)); }
  private lay(cam: THREE.Vector3, near: number): boolean {
    const v = this.w.felled(); if (v === this.ver && (cam.x - this.at.x) ** 2 + (cam.z - this.at.z) ** 2 < 25 && Math.abs(cam.y - this.at.y) < 8) return false;
    const t0 = performance.now(), first = !this.meshes.size, high = cam.y - Math.max(0, this.w.f(cam.x, cam.z)); this.at.copy(cam); const felled = v !== this.ver; this.ver = v;
    const r = R * Math.min(1, near / 85), on: Cell[] = []; if (high < 30) for (let j = Math.floor((cam.z - r) / C); j <= (cam.z + r) / C; j++) for (let i = Math.floor((cam.x - r) / C); i <= (cam.x + r) / C; i++) if (Math.hypot(Math.max(i * C - cam.x, 0, cam.x - (i + 1) * C), Math.max(j * C - cam.z, 0, cam.z - (j + 1) * C)) < r) on.push(this.cell(i, j));
    if (this.cells.size > 900) this.cells.clear();
    if (first && !on.some((c) => KINDS.some((k) => c.n[k].length))) return false;   // (none of it is sent for before there is any)
    for (const k of KINDS) {
      let n = 0; for (const c of on) n += c.n[k].length / 16; let m = this.meshes.get(k);
      if (!m) { m = quietIds(() => { const q = new THREE.InstancedMesh(NONE, new THREE.MeshBasicMaterial(), 256); q.frustumCulled = false; q.matrixAutoUpdate = false; q.raycast = () => {}; q.userData.decor = true; q.name = 'woods2'; this.group.add(q); return q; }); this.meshes.set(k, m); many(m, opts(k)); }
      if (m.instanceMatrix.count < n) { const old = m.instanceMatrix.version; m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(n * 1.4) * 16), 16); m.instanceMatrix.version = old; }
      let o = 0; for (const c of on) { (m.instanceMatrix.array as Float32Array).set(c.n[k], o); o += c.n[k].length; } m.count = n; m.instanceMatrix.needsUpdate = true; this.stats.n[k] = n;
    }
    this.stats.ms = performance.now() - t0;
    if (high < 30 && (felled || !this.map || Math.hypot(cam.x - this.map[0], cam.z - this.map[1]) > MAP)) this.paint(cam.x, cam.z);
    return true;
  }
  // the map for the ground: 0 the ways, 1 bare about the trunks, 2 damp and dark under the ferns
  private paint(x: number, z: number) {
    const t0 = performance.now(), h = WSIDE / 2 - 2; this.ways ??= this.lines(); const segs = new Set<number[]>(); for (let j = z - h; j < z + h + C; j += C) for (let i = x - h; i < x + h + C; i += C) for (const s of this.ways.get(key(i, j)) ?? []) segs.add(s);
    this.map = [x, z]; woodsMap(this.map, (put) => {
      for (const s of segs) put(0, (s[0] + s[2]) / 2, (s[1] + s[3]) / 2, 3.2, (a, b) => 1 - toLine(s, a, b) / 2);
      this.w.trunks(x, z, h, (t) => { const r = 1.0 + 0.16 * t.h; put(1, t.x, t.z, r, (a, b) => 1 - Math.hypot(a - t.x, b - t.z) / r); });
      for (const c of this.cells.values()) for (const k of ['a', 'b', 'c'] as Kind[]) for (let i = 0; i < c.n[k].length; i += 16) { const u = c.n[k][i + 12], v = c.n[k][i + 14]; put(2, u, v, 0.9, (a, b) => 1 - Math.hypot(a - u, b - v) / 0.9); }
    });
    this.stats.mapMs = performance.now() - t0;
  }
}
const key = (x: number, z: number) => Math.floor(x / C) * 4096 + Math.floor(z / C);
const at2 = (x: number, z: number) => Math.round(x * 50) + ',' + Math.round(z * 50);
const toLine = (s: number[], x: number, z: number) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z); };
const NONE = quietIds(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setIndex([0, 0, 0]); return g; });
const UP = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
