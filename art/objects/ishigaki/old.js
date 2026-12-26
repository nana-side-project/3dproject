// today's wall stone before the island stretches it, copied from src/robots/residents.ts:1084
import * as THREE from 'three'
export const stone = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24), new THREE.MeshBasicMaterial())); return g }
