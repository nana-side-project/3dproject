// Look 2: what a ray meets of the trees that are drawn as made models (render/models2.ts). The residents' photographs are
// framed by such rays (main.ts shotHit) and the frame is kept with their record, so it has to come out as it does without
// the models: a tree far off is met in today's coarser shape, though with the models all of a kind stand in one mesh; and
// the ball three.js puts round a mesh, worked out once, from what the mesh holds as it is first drawn, misses the same trees.
import * as THREE from 'three';
import { quietly } from '../render/model-file';
import { models2Views } from '../render/models2';

export class RayToday {
  private balls: (THREE.Sphere | null)[] = [null, null]; private fresh: (ArrayLike<number>[] | null)[] = [null, null]; private near = 0;
  constructor(private geo: THREE.BufferGeometry, private lo: THREE.BufferGeometry, private mat: THREE.Material, private shown: () => boolean) {
    models2Views.push(() => { for (const k of [0, 1]) { const l = this.fresh[k]; if (l) { this.fresh[k] = null; this.balls[k] = this.ball(k ? this.lo : this.geo, l); } } });
  }
  private ball(geo: THREE.BufferGeometry, l: ArrayLike<number>[]) {
    return quietly(() => { const q = new THREE.InstancedMesh(geo, this.mat, l.length); l.forEach((m, i) => (q.instanceMatrix.array as Float32Array).set(m, i * 16)); q.computeBoundingSphere(); q.dispose(); return q.boundingSphere; });
  }
  /** What today's near (0) or far (1) mesh would hold now; made: it would be a new mesh. */
  holds(k: 0 | 1, l: () => ArrayLike<number>[], made: boolean) { if (made || this.fresh[k]) this.fresh[k] = l(); }
  /** In the mesh that has them all, the first so many are the near ones. */
  split(near: number) { this.near = near; }
  /** The mesh that has them all, from now on. */
  on(m: THREE.InstancedMesh) {
    const hit = m.raycast, me = this;
    m.raycast = function (this: THREE.InstancedMesh, r: THREE.Raycaster, hits: THREE.Intersection[]) {
      if (!me.shown()) return hit.call(this, r, hits);
      const all = this.count, k = Math.min(me.near, all), geo = this.geometry, M = this.instanceMatrix, ball = this.boundingSphere;
      try {
        this.count = k; this.boundingSphere = me.balls[0]; if (k) hit.call(this, r, hits); if (k >= all) return;
        this.geometry = me.lo; this.boundingSphere = me.balls[1]; this.count = all - k; this.instanceMatrix = new THREE.InstancedBufferAttribute((M.array as Float32Array).subarray(k * 16, all * 16), 16); hit.call(this, r, hits);
      } finally { this.count = all; this.geometry = geo; this.instanceMatrix = M; this.boundingSphere = ball; }
    };
  }
}
