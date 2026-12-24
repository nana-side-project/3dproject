// The store's firewood as it is today (src/robots/residents.ts:794)
import * as THREE from 'three'
const make = () => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6)); m.rotation.z = Math.PI / 2; m.position.set(0, 0.04 + Math.floor(k / 3) * 0.06, -0.08 + (k % 3) * 0.07); g.add(m) } return g }
