// today's woodshed, copied from src/robots/residents.ts:842-846, without its logs
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const shed = () => { const g = new THREE.Group(); for (const [x, z] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.25, 6), M); p.position.set(x, 0.62, z); g.add(p) } const r = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.1), M); r.position.y = 1.27; r.rotation.z = 0.12; g.add(r); return g }
