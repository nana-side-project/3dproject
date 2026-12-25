// The photographer's stage of the kit with the skinned turtle on it. window.kame: its joints by name; window.pose({ JNeck: { r: [x, y, z], p: [dx, dy, dz] } }) turns them from the pose in the file.
import * as THREE from 'three'
import '../../kit/stage/stage.js'
import { build } from '../../kit/stage/material.js'
import { loadModelFile } from 'island-model-file'
const g = await loadModelFile('/models/kamemaru.glb'), J = {}, rest = {}, holder = new THREE.Group(), e = new THREE.Euler(), q = new THREE.Quaternion(); holder.add(g.scene)
{ const away = []; g.scene.traverse(o => { if (o.isMesh && (o.userData.lod ?? 'near') !== (window.LOD ?? 'near')) away.push(o) }); for (const o of away) o.removeFromParent() }   // (one level at a time: LOD=mid node stills.mjs ...)
g.scene.traverse(o => { if (o.isBone || /^(J|at_)/.test(o.name)) { J[o.name] = o; rest[o.name] = { p: o.position.clone(), q: o.quaternion.clone() } }
  if (o.isMesh) { const m0 = o.material, m = build(m0, o); Object.assign(m, { vertexColors: false, roughnessMap: m0.roughnessMap, clearcoat: 1, clearcoatRoughness: .14, clearcoatMap: m0.clearcoatMap, shadowSide: THREE.DoubleSide }); m.map.anisotropy = 8; o.material = m; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; holder.body = o } })
holder.clone = () => holder; level['kame'] = holder
window.pose = P => { for (const k in rest) { const o = J[k], r = rest[k], w = P?.[k]; o.position.copy(r.p); o.quaternion.copy(r.q); if (w?.p) o.position.add(new THREE.Vector3(...w.p)); if (w?.r) o.quaternion.multiply(q.setFromEuler(e.set(...w.r, 'YXZ'))) } holder.updateMatrixWorld(true) }
window.kame = { J, holder, THREE }; pose({})
// a ball or a bone to hold, for the stills of carrying
window.thing = (o, at, r) => { o ??= new THREE.Mesh(new THREE.SphereGeometry(.12, 32, 24)); return o }
// all one flat dark shape, for judging outlines
const flat = new THREE.MeshBasicMaterial({ color: 0x101010 }); let kept = null
window.black = on => { const b = holder.body; if (on) { kept ??= b.material; b.material = flat } else if (kept) { b.material = kept; kept = null } }
window.kameReady = true
