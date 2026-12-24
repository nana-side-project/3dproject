// today's pots, copied from src/robots/residents.ts:783-785 (potGeo) and :786-791 (store looks); 1 = the pot's own size, the island scales it by .9 (store), 1.1 (in the fire)
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const pot = (s = 1) => { const m = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.09, 0.01], [0.15, 0.06], [0.17, 0.13], [0.16, 0.2], [0.13, 0.24], [0.14, 0.26], [0.12, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)), 14), M); m.scale.setScalar(s); return m }
export const sherds = () => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.015, 0.06), M); m.position.set(Math.cos(k * 1.3) * 0.1, 0.01, Math.sin(k * 1.3) * 0.1); m.rotation.y = k; g.add(m); } return g; }
