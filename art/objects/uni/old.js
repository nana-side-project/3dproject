// src/robots/creatures.ts:54-57, for old beside new only
import * as THREE from 'three'
const make = () => { const u = new THREE.IcosahedronGeometry(.032, 2), p = u.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(i % 3 === 0 ? 1.55 : 1); p.setXYZ(i, v.x, v.y * .8, v.z) } u.computeVertexNormals(); return new THREE.Mesh(u) }
