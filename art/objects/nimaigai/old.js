// src/robots/creatures.ts:65-67, for old beside new only
import * as THREE from 'three'
const ell = (a, b, c, n = 12) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, n, Math.max(6, n / 2))); m.scale.set(a, b, c); return m }
const make = () => { const c = new THREE.Group(); for (const s of [-1, 1]) { const h = ell(.034, .012, .028, 16); h.position.y = s * .008; c.add(h) } return c }
