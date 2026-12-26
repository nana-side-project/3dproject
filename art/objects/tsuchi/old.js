// today's clay, copied from src/robots/residents.ts:459-462 (yardClay; its origin is the ball's middle) and STORE_LOOK.raw_clay
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const heap = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 6), M); m.scale.y = 0.4; g.add(m); return g }
export const lump = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 9, 6), M); m.scale.y = 0.55; m.position.y = 0.1; g.add(m); return g }
