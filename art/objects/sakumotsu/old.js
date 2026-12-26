// today's plant, copied from src/robots/residents.ts (PLOTS)
import * as THREE from 'three'
export const crop = (ripe) => { const g = new THREE.Group(), l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), new THREE.MeshBasicMaterial()); l.scale.set(1, 0.6, 1); l.position.y = 0.1; g.add(l); if (ripe) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial()); f.position.set(0.1, 0.06, 0.05); g.add(f) } return g }
