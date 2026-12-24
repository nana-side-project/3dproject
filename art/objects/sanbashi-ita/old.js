// today's deck board, copied from src/robots/residents.ts:719
import * as THREE from 'three'
export const plank = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 1.3), new THREE.MeshBasicMaterial())); return g }
