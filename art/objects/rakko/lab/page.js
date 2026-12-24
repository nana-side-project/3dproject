// Rakko on the kit's own stage (art/kit/stage/stage.js: the sample's beach and light), posed joint by joint or played by its driver.
import * as THREE from 'three'
import { loadModelFile } from 'island-model-file'
import '../../../kit/stage/stage.js'
import { U } from '../../../kit/stage/light.js'
import { build } from '../../../kit/stage/material.js'
import { makeRakko } from 'cast-rakko'
const V = (x, y, z) => new THREE.Vector3(x, y, z), kit = window.scene
// what of a body shades the rest: joint, middle from the joint at rest, half sizes (metres)
const k = 1.2, ELL = [['JHip', [0, -.02, -.02], [.18, .155, .16]], ['JWaist', [0, -.025, .06], [.17, .145, .16]], ['JChest', [0, -.03, .10], [.125, .115, .13]], ['JHead', [0, .03, .07], [.115, .105, .115]], ['JArmL', [.004, -.03, -.012], [.033, .05, .036]], ['JArmR', [-.004, -.03, -.012], [.033, .05, .036]], ['JElbowL', [0, -.03, .012], [.027, .05, .029]], ['JElbowR', [0, -.03, .012], [.027, .05, .029]], ['JThighL', [.014, -.015, -.033], [.068, .062, .088]], ['JThighR', [-.014, -.015, -.033], [.068, .062, .088]], ['JFootL', [.01, 0, .08], [.045, .012, .09]], ['JFootR', [-.01, 0, .08], [.045, .012, .09]]]
const OLD = [['torso', [0, -.01, -.13], [.17, .15, .25]], ['head', [0, .03, .07], [.115, .105, .115]], ['armL', [0, -.05, 0], [.032, .06, .034]], ['armR', [0, -.05, 0], [.032, .06, .034]], ['thighL', [0, 0, 0], [.068, .062, .088]], ['thighR', [0, 0, 0], [.068, .062, .088]], ['footL', [0, 0, -.09], [.045, .012, .10]], ['footR', [0, 0, -.09], [.045, .012, .10]], ['tail', [0, 0, -.13], [.05, .025, .15]], ['torso', [0, -.01, .15], [.12, .115, .13]], ['scarf', [0, 0, .235], [.13, .13, .035]], ['stone', [0, 0, 0], [.05, .026, .042]]]
export function coat(o, self) {
  const g = o.material, a = o.geometry.attributes, pbr = a._pbr; o.userData.colorScale = 1
  if (pbr) { o.geometry.deleteAttribute('_pbr') } const m = build(g, o); if (pbr) o.geometry.setAttribute('_pbr', pbr)
  m.ior = 1.45; m.side = g.side; m.alphaTest = g.alphaTest; m.specularIntensity = g.specularIntensity ?? 1
  if (g.sheen) { m.sheen = 1; m.sheenColor.copy(g.sheenColor); m.sheenRoughness = g.sheenRoughness }
  if (g.clearcoat) { m.clearcoat = g.clearcoat; m.clearcoatRoughness = g.clearcoatRoughness }
  const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.uniforms.uSelf = { value: self }
    if (pbr) { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 _pbr; varying vec4 vPb; void main() { vPb=_pbr;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec4 vPb; void main() {').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vPb.x;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=vPb.z; material.clearcoatRoughness=max(.05,vPb.z*.7);') } }
  const ck = m.customProgramCacheKey; m.customProgramCacheKey = () => ck() + 'coat' + !!pbr + m.name + self; m.shadowSide = THREE.DoubleSide; o.material = m; o.castShadow = o.receiveShadow = true; o.frustumCulled = false
}
const bodies = {}
window.addBody = async (name, url) => {
  const g = (await loadModelFile(url)).scene, J = {}, L = {}, M = {}; g.traverse(o => { J[o.name] ??= o; if (o.userData.lod && !o.isMesh) L[o.userData.lod] = o; if (o.isSkinnedMesh) M[o.name] = o })
  const rest = {}; for (const n in J) rest[n] = { p: J[n].position.clone(), q: J[n].quaternion.clone(), s: J[n].scale.clone() }
  for (const o of Object.values(M)) if (o.userData.material !== 'shadow') coat(o, -1); else { o.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); o.castShadow = true; o.frustumCulled = false }
  const root = new THREE.Group(); root.add(g); g.scale.setScalar(k); root.visible = false; kit.add(root); const pole = {}; for (const n in J) if (J[n].userData.pole) pole[n] = J[n].userData.pole; bodies[name] = { pole, root, J, rest, L, M, ell: ELL, k }; return Object.keys(L)
}
window.addOld = async url => { const g = (await loadModelFile(url)).scene; const bot = makeRakko(g); bot.root.traverse(o => { if (o.isMesh) coat(o, -1) }); bot.root.scale.setScalar(1.2); bot.root.visible = false; kit.add(bot.root); const J = {}; bot.root.traverse(o => { J[o.name] ??= o }); bodies.old = { root: bot.root, J, bot, ell: OLD, k: 1.2, old: 1 } }
const e = new THREE.Euler(), q = new THREE.Quaternion()
window.setPose = (b, P = {}) => { const { J, rest } = bodies[b]; for (const n in rest) if (n[0] === 'J') { J[n].position.copy(rest[n].p); J[n].quaternion.copy(rest[n].q); J[n].scale.copy(rest[n].s) }
  const both = {}; for (const [n, a] of Object.entries(P)) if (n.endsWith('*')) { const s = n.slice(0, -1); both[s + 'L'] = a; both[s + 'R'] = [a[0], -(a[1] ?? 0), -(a[2] ?? 0), -(a[3] ?? 0), a[4], a[5], a[6]] } else both[n] = a
  for (const [n, a] of Object.entries(both)) { if (!J[n]) throw Error('no joint ' + n); J[n].quaternion.multiply(q.setFromEuler(e.set(a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, 'YXZ'))); if (a.length > 3) J[n].position.add(V(a[3] ?? 0, a[4] ?? 0, a[5] ?? 0)); if (a[6]) J[n].scale.multiplyScalar(a[6]) } }
// two bones to a place (docs/proposals/look-acting/craft-test.mjs), then the hand or foot turned as asked. Targets in the root's frame.
const _x = V(0, 0, 0), _y = V(0, 0, 0), _z = V(0, 0, 0), _m = new THREE.Matrix4(), frame = (d, p) => { _y.copy(d).normalize(); _x.crossVectors(_y, p).normalize(); _z.crossVectors(_x, _y); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(_x, _y, _z)) }
function reach(b, up, lo, end, target, Q, pole) { const { J, rest, root } = b; root.updateMatrixWorld(true); const par = J[up].parent, inv = par.matrixWorld.clone().invert(), T = target.clone().applyMatrix4(root.matrixWorld).applyMatrix4(inv), P = pole.clone(), a = rest[lo].p, c = rest[end].p, la = a.length(), lc = c.length(), D = T.sub(J[up].position), want = D.length(), d = Math.min(la + lc - 1e-3, Math.max(Math.abs(la - lc) + 1e-3, want)); D.normalize()
  const x = (la * la - lc * lc + d * d) / (2 * d), r = Math.sqrt(Math.max(0, la * la - x * x)); P.addScaledVector(D, -P.dot(D)).normalize(); const M = D.clone().multiplyScalar(x).addScaledVector(P, r), rp = V(...bodies.new.pole[lo]).normalize(), qa = frame(a, rp).invert(), qc = frame(c, rp).invert()
  J[up].quaternion.copy(frame(M, P)).multiply(qa); const q1 = frame(D.clone().multiplyScalar(d).sub(M), P).multiply(qc); J[lo].quaternion.copy(J[up].quaternion).invert().multiply(q1)
  root.updateMatrixWorld(true); const wq = J[lo].getWorldQuaternion(new THREE.Quaternion()), rq = root.getWorldQuaternion(new THREE.Quaternion()); J[end].quaternion.copy(wq.invert().multiply(rq).multiply(Q)); return want - d }
/** ik: { footL: [x, y, z of the sole's middle, yaw, pitch, roll], pawL: [x, y, z of the palm, yaw, pitch, roll, pole x y z] } in the root's frame, metres. foot*, paw* mirror */
window.setIK = (n, I = {}) => { const b = bodies[n], { J, rest } = b, both = {}, out = {}; for (const [k, a] of Object.entries(I)) if (k.endsWith('*')) { const s = k.slice(0, -1), m = a.slice(); m[0] = -m[0]; m[3] = -(m[3] ?? 0); m[5] = -(m[5] ?? 0); if (a.length > 6) m[6] = -m[6]; both[s + 'L'] = a; both[s + 'R'] = m } else both[k] = a
  for (const [k, a] of Object.entries(both)) { const s = k.at(-1), foot = k.startsWith('foot'), mk = J[(foot ? 'at_sole_h' : 'at_paw_') + s.toLowerCase()], Q = new THREE.Quaternion().setFromEuler(e.set(a[4] ?? 0, a[3] ?? 0, a[5] ?? 0, 'YXZ')), T = V(a[0], a[1], a[2]).sub(mk.position.clone().multiplyScalar(1.2).applyQuaternion(Q)), names = foot ? ['JThigh', 'JKnee', 'JFoot'] : ['JArm', 'JElbow', 'JPaw'], sx = s === 'L' ? 1 : -1
    out[k] = +reach(b, ...names.map(q => q + s), T, Q, a.length > 6 ? V(a[6], a[7], a[8]) : V(...b.pole[names[1] + s])).toFixed(3) } return out }
const M4 = new THREE.Matrix4(), Mi = new THREE.Matrix4()
function shade(b) { b.root.updateMatrixWorld(true); U.uDot.value.setFromMatrixPosition(b.root.matrixWorld); U.uDot.value.y += .15
  b.ell.forEach((el, i) => { const n = b.J[el[0]]; Mi.makeScale(...el[2].map(v => v * 1.05 * (n.visible ? 1 : .001))); M4.copy(n.matrixWorld); if (b.old) M4.compose(n.getWorldPosition(V(0, 0, 0)), n.getWorldQuaternion(q), V(1.2, 1.2, 1.2)); M4.multiply(new THREE.Matrix4().makeTranslation(...el[1])); U.uEl.value[i].copy(M4.multiply(Mi)).invert() }) }
/** lowest corner of a body, as posed (metres, world) */
window.lowest = (n, skip) => { const b = bodies[n]; b.root.updateMatrixWorld(true); const v = V(0, 0, 0); let y = 9, top = -9, who = ''; b.root.traverseVisible(o => { if (o.isMesh && o.userData.material !== 'shadow') { const p = o.geometry.attributes.position, sk = o.geometry.attributes.skinIndex, no = skip && sk ? o.skeleton.bones.map(n => skip.test(n.name)) : null; for (let i = 0; i < p.count; i += 3) { if (no && no[sk.getX(i)]) continue; v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < y) { y = v.y; who = sk ? o.skeleton.bones[sk.getX(i)].name : o.name } top = Math.max(top, v.y) } } }); lowest.who = who; return [y, top] }
/** one picture of one body. o: { body, pose, lod, at: [x, back], yaw, up, sit: put its lowest corner this deep in the sand, old: a pose of the approved driver, cam, w, h, time, water } */
window.snapR = o => {
  for (const n in bodies) bodies[n].root.visible = n === o.body; const b = bodies[o.body], [x, y] = o.at ?? [.1, -.75]
  if (b.old) for (let i = 160; i >= 0; i--) b.bot.update((o.t ?? 3) - i * .05, .05, { walk: 0, wet: false, ...o.old }); else { setPose(o.body, o.pose); b.root.position.set(0, 0, 0); b.root.rotation.y = 0; if (o.sit !== undefined) b.J.JBody.position.y -= (lowest(o.body, /^JTail|^JFoot|^JToes|^JThigh|^JKnee|^JArm|^JElbow|^JPaw/)[0] + o.sit) / k; if (o.ik) { const s = setIK(o.body, o.ik); if (o.say) console.log('> short ' + JSON.stringify(s) + ' hip ' + b.J.JHip.getWorldPosition(V(0,0,0)).toArray().map(v => v.toFixed(3))) } for (const l in b.L) b.L[l].visible = l === (o.lod ?? Object.keys(b.L)[0]) }
  b.root.position.set(x, 0, -y); b.root.rotation.y = (o.yaw ?? 25) * Math.PI / 180; const g = o.water !== undefined ? o.water : heightAt(x, -y); b.root.position.y = g + (o.up ?? 0)
  shade(b); return shoot({ items: o.items ?? [{ what: 'prop/Rock', at: [1.5, -.2] }], time: o.time, weather: o.weather, cam: o.cam, w: o.w ?? 800, h: o.h ?? 600 })
}
window.shadeR = shade; window.poses = {}; window.bodies = bodies; window.labReady = true
