// today's plot, copied from src/robots/residents.ts:411
import * as THREE from 'three'
export const plot = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 1.15), new THREE.MeshBasicMaterial()); m.position.y = 0.01; g.add(m); return g }
