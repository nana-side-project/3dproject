// The kit's stage (the sample's beach and light) with Lantern's joints free to move, for this folder's own pictures. Driven by stills.mjs.
import '../../kit/stage/stage.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { dress } from '../../kit/stage/material.js'
import { U } from '../../kit/stage/light.js'
import * as K from '../../../src/robots/acting/lantern-body.ts'
/** The skinned meshes taken apart again, one loose mesh a joint: the kit's reference material turns the traced light only with a mesh. */
export function apart(meshes, joints) {
  for (const m of meshes) {
    const g = m.geometry, J = g.attributes.skinIndex, by = {}, ix = g.index.array
    for (let i = 0; i < ix.length; i += 3) (by[J.getX(ix[i])] ??= []).push(ix[i], ix[i + 1], ix[i + 2])
    for (const [j, list] of Object.entries(by)) {
      const b = m.skeleton.bones[j], inv = m.skeleton.boneInverses[j], h = new THREE.BufferGeometry(), map = new Map(), idx = list.map(k => { if (!map.has(k)) map.set(k, map.size); return map.get(k) }), keys = [...map.keys()], n3 = new THREE.Matrix3().getNormalMatrix(inv), v = new THREE.Vector3()
      for (const [k, a] of Object.entries(g.attributes)) if (!k.startsWith('skin')) { const s = a.itemSize, o = new Float32Array(keys.length * s); keys.forEach((q, i) => { for (let e = 0; e < s; e++) o[i * s + e] = a.getComponent(q, e) })
        if (k === 'position') for (let i = 0; i < keys.length; i++) v.fromArray(o, i * 3).applyMatrix4(inv).toArray(o, i * 3)
        if (k === 'normal') for (let i = 0; i < keys.length; i++) v.fromArray(o, i * s).applyMatrix3(n3).normalize().toArray(o, i * s)
        if (k === '_ao') for (let i = 0; i < keys.length; i++) { v.set(o[i * 4] * 2 - 1, o[i * 4 + 1] * 2 - 1, o[i * 4 + 2] * 2 - 1).applyMatrix3(n3); o[i * 4] = v.x * .5 + .5; o[i * 4 + 1] = v.y * .5 + .5; o[i * 4 + 2] = v.z * .5 + .5 }
        h.setAttribute(k, new THREE.BufferAttribute(o, s)) }
      h.setIndex(idx); const w = new THREE.Mesh(h, m.material); w.name = m.name + '@' + b.name; w.castShadow = m.castShadow; w.receiveShadow = m.receiveShadow; w.renderOrder = m.renderOrder; w.userData = { ...m.userData }; joints[b.name].add(w)
    }
  }
}
const near = level['whole/near'], meshes = []; near.traverse(o => { if (o.isSkinnedMesh) meshes.push(o) }); let top = near; while (top.parent) top = top.parent
const N = {}; top.traverse(o => { N[o.name] ??= o }); const bodyRoot = N.JBody, loose = N.JBody.clone(true), L = {}; loose.traverse(o => { L[o.name] ??= o })
const glow = { v: { value: new THREE.Vector4(.8, 1, 1, 0) }, col: { value: new THREE.Color(.45, 1, .95) }, lit: { value: 1 } }
for (const m of meshes) if (m.material.isMeshBasicMaterial) m.material.onBeforeCompile = s => { s.uniforms.uRing = glow.v; s.uniforms.uLitK = glow.lit; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 _ring; varying vec4 vR;\nvoid main() { vR=_ring;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uRing; uniform float uLitK; varying vec4 vR;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uLitK*(vR.w<1.5?uRing.x*mix(uRing.z,uRing.y,smoothstep(-.12,.12,vR.y))*1.95:1.7);') }
// the glow of the dial behind the ring: 1 less the alpha of its colour
for (const m of meshes) if (m.material.name === 'dot') { const f = m.material.onBeforeCompile; m.material.onBeforeCompile = (s, r) => { f(s, r); s.uniforms.uRing = glow.v; s.uniforms.uLitK = glow.lit; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uRing; uniform float uLitK;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(1.-vColor.a)*uRing.w*uLitK*vec3(.10,.42,.46);') } }
apart(meshes, L)
const things = {}
/** A pose under a name, to be asked for as `pose/<name>`: channels by name over the standing ones; hold: a prop of the stage on the tray or in a front foot */
window.pose = (name, ch = {}, hold) => {
  const c = K.rest(new Float32Array(K.CH.length)); for (const [k, x] of Object.entries(ch)) { if (!(k in K.at)) throw Error('no channel ' + k); c[K.at[k]] = x }
  const g = new THREE.Group(), b = loose.clone(true), J = {}; b.traverse(o => { J[o.name] ??= o }); g.add(b); K.apply(c, J)
  const lamp = c[K.at.lamp]; glow.v.value.set(c[K.at.ring], c[K.at.up], c[K.at.low], c[K.at.disc])
  b.traverse(o => { if (o.isMesh && /__warm/.test(o.name)) o.visible = lamp > 0 })
  for (const h of [hold ?? []].flat()) { const s = h.stone ? stone(h.stone) : set[h.prop].clone(); const w = new THREE.Group(); w.add(s); s.position.y = h.up ?? 0; w.scale.setScalar(h.k ?? 1); w.rotation.y = h.yaw ?? 0; const at = J[h.at]; if (h.root) { w.position.set(...h.root); g.add(w) } else { const z = new THREE.Group(); z.rotation.x = h.at.startsWith('at_foot') ? Math.PI / 2 * -1 : Math.PI / 2; if (h.off) w.position.set(...h.off); z.add(w); at.add(z) } }
  level['pose/' + name] = g; g.updateMatrixWorld(true); const at = {}; for (const k of Object.keys(J)) if (/^at_|^J(Shin|Foot)/.test(k)) at[k] = new THREE.Vector3().setFromMatrixPosition(J[k].matrixWorld).toArray().map(x => +x.toFixed(4)); return { short: K.legs.map(l => +l.short.toFixed(4)), legs: K.legs.map(l => [l.yaw, l.pitch, l.turn, l.knee].map(x => +x.toFixed(2))), at }
}
/** a stone of the island's own size */
function stone([x, y, z], seed = 5.2) {
  const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position, v = new THREE.Vector3(), n = p.count, r = v => 1 + .07 * Math.sin(v.x * 2.3 + seed) * Math.cos(v.z * 1.9 - seed) + .05 * Math.sin(v.y * 3.1 + seed * 2 + v.x) + .012 * Math.sin(v.x * 9 + seed) * Math.sin(v.z * 8 + v.y * 7)
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize(); v.multiplyScalar(r(v)).multiply(new THREE.Vector3(x / 2, y / 2, z / 2)); p.setXYZ(i, v.x, v.y, v.z) }
  g.computeVertexNormals(); const N = g.attributes.normal, ao = new Float32Array(n * 4), nb = new Float32Array(n * 4); for (let i = 0; i < n; i++) { ao.set([.5 + N.getX(i) * .3, .5 + .5 * Math.max(.3, N.getY(i)), .5 + N.getZ(i) * .3, .5 + .5 * N.getY(i)], i * 4); nb[i * 4] = .5 - .5 * N.getY(i) }
  g.setAttribute('_ao', new THREE.BufferAttribute(ao, 4)); g.setAttribute('_nb', new THREE.BufferAttribute(nb, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(.6), 3))
  let rock; set.Rock.traverse(o => { if (o.isMesh) rock ??= o }); const m = new THREE.Mesh(g, rock.material); m.castShadow = m.receiveShadow = true; m.userData = { ...rock.userData }; return m
}
// the approved shape, to stand beside
const old = await fetch('/approved.glb')   // (left out where only what the game needs is kept: art/RULES.md. Then the sheet 'approved' alone is wanting)
if (old.ok) { const buf = await old.arrayBuffer(), g = await new GLTFLoader().parseAsync(buf, ''), s = g.scene; s.traverse(o => { if (o.isMesh) { if (o.name === 'LampGlow') { o.visible = false; return } dress(o); if (o.material.isMeshBasicMaterial) o.material.color.setScalar(1.7) } if (o.name === 'JSlate') o.visible = false }); level['approved'] = s }
window.glow = glow; window.THREE = THREE; window.labReady = true
