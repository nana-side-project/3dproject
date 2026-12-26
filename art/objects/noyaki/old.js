// today's fuel heaped round the pot, copied from src/robots/residents.ts:847, :852, without pot and glow
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial()
export const heap = () => { const g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.06, 0.07, 1.0, 7); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, m = new THREE.Mesh(geo, M); m.position.set(Math.cos(a) * 0.22, 0.28, Math.sin(a) * 0.22); m.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); m.scale.set(1, 0.7, 1); g.add(m) } return g }
