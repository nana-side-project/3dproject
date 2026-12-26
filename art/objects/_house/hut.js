// The hut's 24 pieces, where the island puts them: copied from src/robots/residents.ts (HUT), for pictures and measuring only.
import * as THREE from 'three'
export function makeHut() {
  const wood = new THREE.MeshBasicMaterial({ color: 0x8d7560 }), wood2 = new THREE.MeshBasicMaterial({ color: 0x6f5a48 }), HUT = []
  const post = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 7), wood); m.position.set(x, 0.85, z); return m }
  for (const [x, z] of [[-0.9, -0.7], [0.9, -0.7], [0.9, 0.7], [-0.9, 0.7]]) HUT.push(post(x, z))
  for (const [x, z, ry, l] of [[0, -0.7, 0, 1.9], [0.9, 0, Math.PI / 2, 1.5], [0, 0.7, 0, 1.9], [-0.9, 0, Math.PI / 2, 1.5]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, l, 6), wood2); m.rotation.set(0, ry, Math.PI / 2); m.position.set(x, 1.66, z); HUT.push(m)
  }
  for (let k = 0; k < 10; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.17), k % 2 ? wood : wood2)
    m.position.set(0, 1.74 + Math.sin(k * 1.7) * 0.02, -0.72 + k * 0.16); m.rotation.z = (k % 3 - 1) * 0.03; HUT.push(m)
  }
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.7, 6), wood); m.position.set(-1.7 + k * 0.5, 0.3, 1.8); HUT.push(m) }
  return HUT
}
