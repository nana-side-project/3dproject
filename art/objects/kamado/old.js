// today's fire pit, copied from src/robots/residents.ts:433-435
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export function ring() { const g = new THREE.Group(); for (let k = 0; k < 9; k++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), M); const a = k / 9 * 6.28; st.position.set(Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45); st.rotation.set(k, k * 2, 0); g.add(st); } return g; }
export function sticks() { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.6, 6), M); lg.rotation.set(1.2, k * 2.1, 0); lg.position.y = 0.12; g.add(lg); } return g; }
