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
