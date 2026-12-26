import re
P='WORK/'; s=open(P+'sunB/src/main.js').read(); L=open(P+'sunB/src/light.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:80]; s=s.replace(a,b)
L=L.replace('export const NE = 12','export const NE = 48').replace('if(dot(q,q)>2.2) return 1.','if(dot(q,q)>9.) return 1.')
L=L.replace('float dotOcc(vec3 p, vec3 n, int self){','float dotOcc(vec3 p, vec3 n, int self){ if(self>900) return 1.;')
open('src/light.js','w').write(L)
r("import { SEA,","import { makeLantern } from './lantern.js'\nimport { kameRobot } from './kame.js'\nimport { makeRakko } from './rakko.ts'\nimport { galleryKits } from 'REPO/src/robots/gallery-kit.ts'\nimport { SEA,")
r("function build(m0, mesh) {","""const lg = await new GLTFLoader().loadAsync('./assets/lantern.glb'), kg = await new GLTFLoader().loadAsync('./assets/kamemaru.glb'), rg = await new GLTFLoader().loadAsync('./assets/rakko.glb')
const ELL = meta.ell.map(e => ({ get o() { return joint[e.part] }, c: e.c, r: e.r, k: 1.12 }))
function build(m0, mesh) {""")
r("  let isDot = null; for (let o","""  if (nm === 'kame') { m.vertexColors = false; m.roughnessMap = m0.roughnessMap; m.metalness = 0; m.clearcoat = 1; m.clearcoatRoughness = .14; m.clearcoatMap = m0.clearcoatMap; m.normalScale.setScalar(1) }
  if (nm.startsWith('rakko_')) { const g = m0; m.map = g.map; m.normalMap = g.normalMap; m.roughness = g.roughness; m.side = g.side; if (g.normalScale) m.normalScale.copy(g.normalScale); m.ior = 1.45; m.specularIntensity = g.specularIntensity ?? 1
    if (g.sheen) { m.sheen = 1; m.sheenColor.copy(g.sheenColor); m.sheenRoughness = g.sheenRoughness } if (g.clearcoat) { m.clearcoat = g.clearcoat; m.clearcoatRoughness = g.clearcoatRoughness } }
  if (mesh.name === 'LampGlow') { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.userData.k = 1.9; return m }
  let isDot = null; for (let o""")
r("uSelf: { value: isDot ?","uSelf: { value: mesh.userData.self !== undefined ? mesh.userData.self : isDot ?")
r("[nm === 'sand' ||","[nm === 'kame' || nm.startsWith('rakko_') ? nm + !!m.map : '', nm === 'sand' ||")
r("JH.add(lamp, lamp.target);",r"""
// ---------- the cast: three new models and the three of today
const BOTS = {}, TW = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); TW.needsUpdate = true
const dress = (root, find) => root.traverse(o => { if (!o.isMesh) return; o.userData.self = find(o); const nm = o.material.name; if (o.geometry.attributes._ao && !(o.geometry.attributes._ao.array instanceof Float32Array)) o.geometry.attributes._ao.normalized = true
  const c = o.material.color?.clone(); o.material = build(o.material, o); if (nm.startsWith('rakko_')) o.material.color.copy(c); const b = o.material.isMeshBasicMaterial || nm === 'glass'; o.castShadow = !b; o.receiveShadow = !b; o.material.shadowSide = THREE.DoubleSide; if (nm === 'glass') o.renderOrder = 3 })
const near = (o, list) => { for (let p = o; p; p = p.parent) { const i = list.findIndex(e => e.o === p); if (i >= 0) return i } return -1 }
{ const g = lg.scene, B = g.userData.boxes, J = n => g.getObjectByName(n), base = ELL.length, l = [['JBody', 'Body'], ['JTop', 'Top'], ['JSlate', 'Slate'], ...['FL', 'FR', 'HL', 'HR'].flatMap(q => ['Thigh', 'Shin', 'Foot'].map(k => ['J' + k + q, k]))].map(([n, k]) => ({ o: J(n), c: B[k][0], r: B[k][1], k: 1.12 })); g.traverse(o => { if (o.isMesh) o.material = o.material.clone() })
  dress(g, o => { let i = near(o, l); if (/^Hip/.test(o.name)) i = l.findIndex(e => e.o.name === 'JThigh' + o.name.slice(3, 5)); return i < 0 ? 999 : base + i }); const line = new THREE.MeshBasicMaterial({ color: 0x9ff4ff }); line.userData.k = 1.5; const b = makeLantern(lg, line); b.line = line; BOTS.lantern = b; ELL.push(...l) }
{ const g = kg.scene, base = ELL.length, l = g.getObjectByName('Kamemaru').userData.ell.map(e => ({ o: g.getObjectByName('J' + e.part), c: e.c, r: e.r, k: 1.05 })); dress(g, o => { const i = l.findIndex(e => e.o === o.parent); return i < 0 ? 999 : base + i }); BOTS.kame = kameRobot(kg); ELL.push(...l) }
{ const g = rg.scene, base = ELL.length, l = [['torso', [0, -.01, -.13], [.17, .15, .25]], ['head', [0, .03, .07], [.115, .105, .115]], ['armL', [0, -.05, 0], [.032, .06, .034]], ['armR', [0, -.05, 0], [.032, .06, .034]], ['thighL', [0, 0, 0], [.068, .062, .088]], ['thighR', [0, 0, 0], [.068, .062, .088]], ['footL', [0, 0, -.09], [.045, .012, .10]], ['footR', [0, 0, -.09], [.045, .012, .10]], ['tail', [0, 0, -.13], [.05, .025, .15]], ['torso', [0, -.01, .15], [.12, .115, .13]], ['scarf', [0, 0, .235], [.13, .13, .035]], ['stone', [0, 0, 0], [.05, .026, .042]]].map(([n, c, r]) => ({ o: g.getObjectByName(n), c, r, k: 1.05, flat: true }))
  dress(g, o => { const i = near(o, l); return i < 0 ? 999 : base + i }); BOTS.rakko = makeRakko(g); BOTS.rakko.root.scale.setScalar(1.2); ELL.push(...l) }
window.__nell = ELL.length; if (ELL.length > NE) throw new Error('ell ' + ELL.length)
if (Q.has('old')) { const K = galleryKits(); for (const [k, f] of [['lantern', 'makeLantern'], ['kame', 'makeKame'], ['rakko', 'makeRakko']]) { const b = K[f](); if (k === 'rakko') b.root.scale.setScalar(1.2); BOTS['old_' + k] = b
  b.root.traverse(o => { if (!o.isMesh) return; const m0 = o.material, g = o.geometry = o.geometry.clone(), n = g.attributes.position.count, c = m0.color, F = (w, v) => new THREE.BufferAttribute(new Float32Array(n * w).map((_, i) => v[i % w]), w); if (m0.isMeshBasicMaterial) { o.castShadow = false; return }
    g.setAttribute('color', F(3, [c.r, c.g, c.b])); g.setAttribute('_ao', F(4, [.5, 1, .5, 1])); g.setAttribute('_pbr', F(4, [(m0.roughness ?? .8) / 1.25, 0, m0.clearcoat || 0, m0.map ? 1 : 0])); o.userData.self = 999; o.material = build({ name: 'dot', userData: {}, map: m0.map || TW, roughnessMap: TW, roughness: 1 }, o); o.castShadow = o.receiveShadow = true; o.material.shadowSide = THREE.DoubleSide }) } }
for (const b of Object.values(BOTS)) { b.root.visible = false; scene.add(b.root) }
JH.add(lamp, lamp.target);""")
r("tint: o => { for (let p = o; p; p = p.parent) if (p === N.Dot) return null;","tint: o => { for (let p = o; p; p = p.parent) if (p === N.Dot || Object.values(BOTS).some(b => b.root === p)) return null;")
r("18 / VIEWS[st.view][2] /","18 / (window.__lens || VIEWS[st.view][2]) /")
r("hid = meshes.filter(o => o.name.startsWith('Dot'))","hid = [...meshes.filter(o => o.name.startsWith('Dot')), ...Object.values(BOTS).map(b => b.root)].filter(o => o.visible)")
i=s.index("  meta.ell.forEach((e, i) => { M4"); j=s.index("\n",i)
s=s[:i]+r"""  ELL.forEach((e, i) => { let vis = !!e.o; for (let o = e.o; o; o = o.parent) vis &&= o.visible; if (!vis) { U.uEl.value[i].makeTranslation(0, 9e3, 0); return }
    M4.makeTranslation(...e.c).premultiply(e.flat ? new THREE.Matrix4().compose(e.o.getWorldPosition(new THREE.Vector3()), e.o.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1.2, 1.2, 1.2)) : e.o.matrixWorld); Mi.makeScale(...e.r.map(x => x * e.k)); U.uEl.value[i].copy(M4.multiply(Mi)).invert() }); for (let i = ELL.length; i < NE; i++) U.uEl.value[i].makeTranslation(0, 9e3, 0)"""+s[j:]
r("joint.Body.getWorldPosition(U.uDot.value).y += .12;","if (window.__mid) U.uDot.value.copy(V3(...window.__mid)); else joint.Body.getWorldPosition(U.uDot.value).y += .12;")
s=s.rstrip()+r"""
// jobs: { hour, dot:[x,y,yaw]|0, cast:{name:{at:[x,y],yaw,pose,dy,lift}}, p, a, lens, t, clear }
window.__job = j => { const k = 1 / S.ev; for (const n of ['Wood', 'End', 'Bark', 'StumpTop', 'Peg', 'Thin', 'drift', 'Husk', 'Flat']) if (N[n]) N[n].visible = !(j.clear ?? 1); N.Dot.visible = !!j.dot
  if (j.dot) { rootAt.set(j.dot[0], heightAt(j.dot[0], -j.dot[1]) + (j.dot[3] || 0), -j.dot[1]); rootQ.setFromAxisAngle(Y, j.dot[2] * Math.PI / 180) }
  window.__mid = j.mid || [j.a[0], j.a[1], .3]; window.__lens = j.lens || 40; camera.position.copy(V3(...j.p)); ctl.target.copy(V3(...j.a)); ctl.maxPolarAngle = 3; ctl.minDistance = .1; ctl.update(); resize(); if (j.hour) st.hour = j.hour; if (j.sky) st.sky = j.sky; applySky(); const t = j.t ?? 2
  for (const [n, b] of Object.entries(BOTS)) { const c = j.cast?.[n]; b.root.visible = !!c; if (!c) continue; const p = { act: 'idle', walk: 0, night: S.night > .4 ? 1 : 0, ...c.pose }; const [x, y] = c.at; let g = 0; for (const [u, v] of [[0, 0], [.25, 0], [-.25, 0], [0, .25], [0, -.25]]) g += heightAt(x + u, -y + v) / 5
    b.root.position.set(x, c.lift ?? g + (c.dy || 0), -y); b.root.rotation.y = (c.yaw || 0) * Math.PI / 180; const e = p.elapsed; for (let i = 240; i >= 0; i--) b.update(t - i * .05, .05, { ...p }); b.root.updateMatrixWorld(true) }
  { const q = Math.min(1, 2.4 / S.ev), b = BOTS.lantern, k = 1.7 * q; b.N.LightRing.material.color.copy(b.ringColor).multiplyScalar(k * 1.15); b.N.EyeDot.material.color.setScalar(k); b.N.LampGlow.material.color.setScalar(1.6 * q); b.line.color.set(0x9ff4ff).multiplyScalar(1.4 * q) }
  for (let i = 0; i < 3; i++) frame(t); const lab = {}; return renderer.domElement.toDataURL('image/png') }
window.__box = (n, pose, t = 2, steps = 240) => { const b = BOTS[n], P0 = b.root.position.clone(), r0 = b.root.rotation.y, v0 = b.root.visible; b.root.visible = true; b.root.position.set(0, 0, 0); b.root.rotation.y = 0; for (let i = steps; i >= 0; i--) b.update(t - i * .05, .05, { act: 'idle', walk: 0, ...pose }); b.root.updateMatrixWorld(true); const B = new THREE.Box3(); let tr = 0, d = 0; b.root.traverseVisible(o => { if (o.isMesh) { B.expandByObject(o, true); d++; tr += (o.geometry.index || o.geometry.attributes.position).count / 3 } }); b.root.position.copy(P0); b.root.rotation.y = r0; b.root.visible = v0; return { min: B.min.toArray().map(x => +x.toFixed(3)), max: B.max.toArray().map(x => +x.toFixed(3)), tris: tr, draws: d } }
Object.assign(window, { BOTS, ELL, THREE, heightAt })
"""
open('src/main.js','w').write(s)
