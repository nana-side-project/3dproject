// today's reeds and thatch bundle, copied from src/robots/residents.ts:791, :463
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const reed = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 7), M); m.rotation.z = Math.PI / 2; m.position.y = 0.09; g.add(m); return g }
export const thatch = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.9, 8), M)); return g }
