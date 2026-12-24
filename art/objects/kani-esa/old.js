// src/robots/creatures.ts:58-64, for old beside new only
import * as THREE from 'three'
const ell = (a, b, c, n = 12) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, n, Math.max(6, n / 2))); m.scale.set(a, b, c); return m }
const make = () => { const c = new THREE.Group(); c.add(ell(.04, .016, .032, 16)); for (const s of [-1, 1]) { const w = ell(.016, .01, .022, 10); w.position.set(s * .038, 0, .03); c.add(w); for (let k = 0; k < 3; k++) { const l = ell(.022, .004, .004, 6); l.position.set(s * .05, -.004, -.012 + k * .012); l.rotation.y = s * (.2 - k * .25); c.add(l) } } return c }
