// today's pier stone, copied from src/robots/residents.ts:717
import * as THREE from 'three'
export const base = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), new THREE.MeshBasicMaterial())); return g }
