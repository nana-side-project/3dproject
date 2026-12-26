// today's pier post at unit length, copied from src/robots/residents.ts:718
import * as THREE from 'three'
export const post = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1, 7), new THREE.MeshBasicMaterial())); return g }
