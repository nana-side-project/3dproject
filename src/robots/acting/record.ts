// The old drawing of a resident, kept as its body of record once the new one is drawn: posed and moved as ever (its eyes are
// where its own view is taken from), on no camera's layer, and passed over by the shadow maps (render/land-shadow.ts).
import type * as THREE from 'three';

export function emptyRecord() {
  const kept = new Map<THREE.Object3D, number>(); let roots: THREE.Object3D[] = [];
  const add = () => { for (const r of roots) r.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Line).isLine && !(o as THREE.Sprite).isSprite) return; if (!kept.has(o)) kept.set(o, 1); o.layers.mask = 0; o.userData.record = true; }); };
  let n = 0;
  return {
    take(o: THREE.Object3D[]) { roots = o; add(); },
    /** Now and then: anything hung on it since. */
    keep() { if (++n % 120 === 0) add(); },
    /** The old drawing back as it was. */
    give() { for (const [o, mask] of kept) { o.layers.mask = mask; delete o.userData.record; } kept.clear(); roots = []; },
  };
}
