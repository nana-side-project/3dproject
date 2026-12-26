// today's rain catcher, copied from src/robots/residents.ts:558-561
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
export const catcher = () => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 8), M); m.position.set(-0.16 + k * 0.16, 0.35, 0); g.add(m) } const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 10, 1, true), M); f.rotation.x = Math.PI; f.position.set(0, 0.95, 0); g.add(f); return g }
