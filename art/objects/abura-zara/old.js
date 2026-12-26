// today's lamp dish, copied from src/robots/residents.ts:2438 (drawLamp), without flame and halo
import * as THREE from 'three'
export const dish = () => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.04, 14), new THREE.MeshBasicMaterial()); d.position.y = 0.02; g.add(d); return g }
