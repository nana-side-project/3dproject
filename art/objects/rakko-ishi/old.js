// src/robots/creatures.ts:155-157, for old beside new only
import * as THREE from 'three'
const ell = (a, b, c, n = 12) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, n, Math.max(6, n / 2))); m.scale.set(a, b, c); return m }
const make = () => { const g = new THREE.Group(); g.add(ell(.05, .026, .042, 16)); return g }
