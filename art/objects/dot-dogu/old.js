// Dot's tools as src/robots/models.ts:128-133 draws them (rounded boxes as plain ones), for old beside new only
import * as THREE from 'three'
const mk = (len, [w, h, d], hz, hy = 0) => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, len, 6)); s.rotation.x = Math.PI / 2; s.position.z = len * .35; g.add(s); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(0, hy, len * .35 + hz); g.add(m); return g }
const hammer = () => mk(.2, [.05, .05, .1], .1), axe = () => mk(.34, [.02, .1, .08], .15, .04), hoe = () => mk(.5, [.12, .012, .07], .24, -.03)
