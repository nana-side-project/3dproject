// today's shelf by the hut, copied from src/robots/residents.ts:775-776
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const shelf = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.3), M); b.position.y = 0.55; g.add(b); for (const sx of [-0.4, 0.4]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), M); l.position.set(sx, 0.27, 0); g.add(l) } return g }
