// One shape at one level, every one of it a camera sees in a draw a part: what the new look's reef (reef2.ts) and sea
// animals (life2.ts) are drawn with. Filled just before a camera draws, sent to the GPU only when it holds something else than
// last time. It answers no ray, and its three.js ids come from a stream of their own (quietly).
import * as THREE from 'three';
import { quietly } from './model-file';

export interface Part { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial }
export class Pool {
  meshes: THREE.InstancedMesh[] = []; n = 0; cap = 0;
  /** Where they stand, and the numbers each has (one array an attribute, in the order given). */
  M = new Float32Array(0); X: Float32Array[];
  private h = 0; private was = -1; private wasN = -1;
  constructor(private parts: Part[], private attrs: [string, number][], private group: THREE.Object3D, private name: string) { this.X = attrs.map(() => new Float32Array(0)); this.room(16); }
  private room(need: number) {
    const cap = Math.max(16, 2 ** Math.ceil(Math.log2(need))), grown = (a: Float32Array, n: number) => { const b = new Float32Array(cap * n); b.set(a); return b; };
    quietly(() => {
      this.drop(); this.cap = cap; this.M = grown(this.M, 16); this.X = this.X.map((a, k) => grown(a, this.attrs[k][1]));
      const at = (a: Float32Array, n: number) => new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, im = at(this.M, 16), xs = this.X.map((a, k) => at(a, this.attrs[k][1]));
      this.meshes = this.parts.map(({ geo, mat }) => {
        const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
        g.setIndex(geo.index); this.attrs.forEach(([k], i) => g.setAttribute(k, xs[i]));
        const m = new THREE.InstancedMesh(g, mat, 0); m.instanceMatrix = im; m.frustumCulled = false; m.visible = false; m.raycast = () => {}; m.name = this.name; m.userData.decor = true;
        this.group.add(m); return m;
      });
    });
    this.was = this.wasN = -1;
  }
  begin() { this.n = 0; this.h = 17; }
  /** One more, at matrix i of S; its place in the arrays, for its numbers. mark: a number that is another when any of it is. */
  put(S: ArrayLike<number>, i: number, mark: number) {
    if (this.n >= this.cap) this.room(this.n + 1);
    const n = this.n++, M = this.M; for (let k = 0, o = i * 16, p = n * 16; k < 16; k++) M[p++] = S[o++];
    this.h = (Math.imul(this.h, 31) + mark) | 0; return n;
  }
  /** Shown to the camera about to draw. moving: they are never where they were. */
  end(shown: THREE.Object3D[], moving = false) {
    const fresh = moving || this.h !== this.was || this.n !== this.wasN; this.was = this.h; this.wasN = this.n;
    this.meshes.forEach((m, k) => {
      m.count = this.n; if (!this.n) return;
      m.visible = true; shown.push(m); if (!fresh || k) return;
      for (const [a, s] of [[m.instanceMatrix, 16], ...this.attrs.map(([q, z]) => [m.geometry.attributes[q], z])] as [THREE.InstancedBufferAttribute, number][]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * s); a.needsUpdate = true; }
    });
  }
  drop() {
    for (const m of this.meshes) { this.group.remove(m); const g = m.geometry; for (const k of Object.keys(g.attributes)) if (!(g.attributes[k] as any).isInstancedBufferAttribute) g.deleteAttribute(k); g.setIndex(null); g.dispose(); m.dispose(); }
    this.meshes = [];
  }
}

/* ---------- which level, and since when ---------- */
const SLACK = 0.06, FADE = 450;   // (as models2.ts: a good way past a border before it changes, and then a cross-fade of FADE ms)
/** The fixed screen one level gives way to the next through: `lv.x` how much of the new one is there, `lv.y` how much of the old has gone. */
export const SCREEN2 = `float scr = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  bool gone = scr >= lv.x || scr < lv.y;`;
class Levels { lv: Int8Array; was: Int8Array; t0: Float64Array; seen: Int32Array; constructor(n: number) { this.lv = new Int8Array(n).fill(-1); this.was = new Int8Array(n); this.t0 = new Float64Array(n).fill(-1e9); this.seen = new Int32Array(n).fill(-9); } }
/** A camera's memory of the levels it saw things at. After a cut the right level is there at once. */
export class Eye2 {
  private n = 0; private t = -1e9; private cut = true; private zoom = 1; private x = 1e9; private y = 0; private z = 0; private of = new WeakMap<object, Levels>();
  next(x: number, y: number, z: number, zoom: number) {
    const t = performance.now(); this.cut = t - this.t > 500 || t < this.t || Math.hypot(x - this.x, y - this.y, z - this.z) > 3 || Math.abs(Math.log(zoom / this.zoom)) > 0.15;
    this.n++; this.t = t; this.zoom = zoom; this.x = x; this.y = y; this.z = z;
  }
  levels(key: object, n: number) { let l = this.of.get(key); if (!l || l.lv.length < n) this.of.set(key, l = new Levels(n)); return l; }
  /** Thing i of L, d far (in the measure of `from`, where each level ends; past the last, nothing): put(level, in, out) once, or twice in a change. */
  each(L: Levels, i: number, d: number, from: number[], put: (l: number, into: number, out: number) => void) {
    const at = (x: number) => { let l = 0; while (l < from.length && x >= from[l]) l++; return l; }, now = L.lv[i], end = from.length;
    const want = now >= 0 && at(d * (1 - SLACK)) <= now && now <= at(d * (1 + SLACK)) ? now : at(d);
    if (this.cut || now < 0 || L.seen[i] !== this.n - 1) { L.lv[i] = want; L.t0[i] = -1e9; }
    else if (want !== now && this.t - L.t0[i] >= FADE) { L.was[i] = now; L.lv[i] = want; L.t0[i] = this.t; }
    L.seen[i] = this.n; const k = Math.min(1, (this.t - L.t0[i]) / FADE), l = L.lv[i];
    if (l < end) put(l, k, 0); if (k < 1 && L.was[i] < end) put(L.was[i], 1, k);
  }
}
const eyes = new WeakMap<object, WeakMap<THREE.Camera, Eye2>>();
/** Whose: the reef and the animals each keep their own. */
export function eye2(whose: object, cam: THREE.Camera) { let m = eyes.get(whose); if (!m) eyes.set(whose, m = new WeakMap()); let e = m.get(cam); if (!e) m.set(cam, e = new Eye2()); return e; }
