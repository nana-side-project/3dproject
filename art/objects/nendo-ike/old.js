// today's clay pit, copied from src/robots/residents.ts:2284-2286 at the planned 50 cm
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const pit = () => { const g = new THREE.Group(), r = 0.25; const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 6, 20), M); rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; g.add(rim); const w = new THREE.Mesh(new THREE.CircleGeometry(r - 0.03, 20), M); w.rotation.x = -Math.PI / 2; w.position.y = 0.01; g.add(w); return g }
