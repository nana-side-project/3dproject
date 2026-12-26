// today's bamboo, copied from src/robots/residents.ts:459-461 (by the house) and STORE_LOOK.bamboo
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const yard = () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6), M); m.rotation.z = Math.PI / 2; m.position.set(0, 0.04 + Math.floor(k / 3) * 0.07, -0.08 + (k % 3) * 0.08); g.add(m) } return g }
export const store = () => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), M); m.rotation.z = Math.PI / 2; m.position.set(0, 0.04 + (k % 2) * 0.06, -0.08 + k * 0.05); g.add(m) } return g }
