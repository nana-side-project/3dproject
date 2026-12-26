// today's bench, src/robots/residents.ts:352-353, for old beside new only
import * as THREE from 'three'
const make = () => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.22, .26, .45, 9)), t = new THREE.Mesh(new THREE.BoxGeometry(1.1, .05, .3)); s.position.y = .22; t.position.y = .47; g.add(s, t); return g }
