// today's raft logs, copied from src/robots/residents.ts:802
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const log = (k) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.4, 7), M); m.rotation.z = Math.PI / 2; m.position.set(0, 0.08, -0.35 + k * 0.14); g.add(m); return g }
