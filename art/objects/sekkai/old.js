// today's limestone, ash and coconut milk, copied from src/robots/residents.ts:786, :788, :792
import * as THREE from 'three'
const M = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
export const stone = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18), M); m.position.y = 0.12; g.add(m); return g }
export const ash = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 5), M); m.scale.y = 0.3; m.position.y = 0.02; g.add(m); return g }
export const milk = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M); m.position.y = 0.1; const w = new THREE.Mesh(new THREE.CircleGeometry(0.095, 12), M); w.rotation.x = -Math.PI / 2; w.position.y = 0.095; const g = new THREE.Group(); g.add(m, w); return g }
