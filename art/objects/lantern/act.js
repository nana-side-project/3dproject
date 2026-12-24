// The real actor (src/robots/acting) on Lantern's real body, over scenes, in a plain light on sand with a line every 10 cm. Driven by film.mjs.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { Actor } from '../../../src/robots/acting/actor.ts'
import { rigOf } from '../../../src/robots/acting/rig.ts'
import { lantern, glow as light, deed } from '../../../src/robots/acting/lantern.ts'
import { chart, MARKS } from '../../../src/robots/acting/lantern-jobs.ts'
import { leg, LEGS } from '../../../src/robots/acting/lantern-body.ts'
import { plainParts } from '../../../src/robots/acting/plain.ts'
import { Props, plainTools } from '../../../src/robots/acting/props.ts'
import { stoneGeo, coconutGeo } from '../../../src/robots/items.ts'
import { World } from '../../../scripts/fixtures/acting/shared.ts'
import { scenes } from '../../../scripts/fixtures/acting/lantern.ts'
import { sharedScenes } from '../../../scripts/fixtures/acting/shared.ts'
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .05, 60)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; scene.background = new THREE.Color(0xbfd3d8); scene.add(new THREE.HemisphereLight(0xdcecff, 0xcbb890, 1.7))
const sun = new THREE.DirectionalLight(0xfff0d8, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .5, far: 12 }); sun.shadow.normalBias = .01; scene.add(sun, sun.target)
const file = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/lantern.glb')).scene, glow = { value: new THREE.Vector4(.8, 1, 1, 0) }; let warm = null
file.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const w = o.userData.material ?? o.name.split('__').pop()
  if (/mid|far|shadow/.test(o.name)) o.visible = false; if (w === 'warm') warm = o; if (w === 'glass') { o.material = new THREE.MeshStandardMaterial({ color: 0x9fc4cc, transparent: true, opacity: .12, roughness: .1 }); o.castShadow = false }
  if (w === 'glow') { o.castShadow = false; o.material = new THREE.MeshBasicMaterial({ color: 0x66ffee }); o.material.onBeforeCompile = s => { s.uniforms.uRing = glow; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 _ring; varying vec4 vR;\nvoid main() { vR=_ring;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uRing; varying vec4 vR;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vR.w<1.5?.06+1.25*uRing.x*uRing.x*mix(uRing.z,uRing.y,smoothstep(-.12,.12,vR.y)):1.5;') } } })
const M = (c, r = .9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide })
const cyl = (r, h, x = 0, z = 0) => { const g = new THREE.CylinderGeometry(r, r, h, 14); g.rotateX(x); g.rotateZ(z); return g }
const H = Math.PI / 2
const SHAPES = {
  stone: () => [stoneGeo(), M(0x9a958a)], coconut: () => [coconutGeo(), M(0x6b4a2c)], bamboo: () => [cyl(.03, .5, 0, H), M(0xb9ad62)], blade: () => [new THREE.BoxGeometry(.012, .03, .07), M(0x55595e, .4)], cord: () => [cyl(.02, .2, H), M(0xcdb98a)],
  jar: () => { const g = new THREE.LatheGeometry([[.0, 0], [.09, 0], [.13, .07], [.13, .15], [.08, .21], [.09, .24], [.08, .24], [.07, .2]].map(p => new THREE.Vector2(...p)), 20); return [g, M(0xa8623c)] },
  pot: () => { const g = new THREE.LatheGeometry([[.0, 0], [.08, 0], [.095, .06], [.09, .11], [.08, .11], [.08, .02], [0, .02]].map(p => new THREE.Vector2(...p)), 24); return [g, M(0x8d6a4c)] },
  wood: () => [cyl(.045, .5, H, .3), M(0x8a7358)], clay: () => { const g = new THREE.SphereGeometry(.11, 20, 12); g.scale(1, .5, 1); return [g, M(0x8d6a4c)] }, pole: () => [cyl(.014, .3), M(0xb9ad62)], leaf: () => { const g = new THREE.SphereGeometry(.17, 14, 6); g.scale(1, .06, .5); return [g, M(0x557a3a)] },
  'lantern-slate': () => [new THREE.BoxGeometry(.27, .012, .235), M(0x2b3035, .6)],
}
const lib = { shape: n => { const f = SHAPES[n]; if (!f) return null; const [geo, mat] = f(); return { geo, mat } }, tool: () => null }
const ink = M(0xf0ece4), slate = new THREE.Group()
MARKS.forEach(([x, z], i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.0055, 10, 6), ink); d.position.set(x, .007, z - .11); d.name = 's' + i; slate.add(d); if (i) { const [a, b] = MARKS[i - 1], l = Math.hypot(x - a, z - b), m = new THREE.Mesh(new THREE.BoxGeometry(.003, .002, l), ink); m.position.set((x + a) / 2, .007, (z + b) / 2 - .11); m.rotation.y = Math.atan2(x - a, z - b); m.name = 'l' + (i - 1); slate.add(m) } })
// The knee of a fore foot at work goes out to the side, clear of the face, and the foot may be turned: asked of actor.ts (notes/lantern.md); shown here as it would be.
{ const plain = Actor.prototype.solve, I = { fl: 0, fr: 1, hl: 2, hr: 3 }, p = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), k = [0, 0]
  if (!location.search.includes('plain')) Actor.prototype.solve = function (L, at, turn, end) { if (!L.yaw || !turn) return plain.call(this, L, at, turn, end); const i = I[L.spec.name], n = this.nodes4 ??= Object.fromEntries(Object.entries(this.body.joints).map(([a, b]) => [a, b.node]).concat(LEGS.map(l => ['JTurn' + l, this.body.root.getObjectByName('JTurn' + l)]))), top = this.body.top; top.updateMatrixWorld(true); top.worldToLocal(p.copy(at)); top.getWorldQuaternion(w).invert(); q.copy(w).multiply(turn)
    const hand = L.mark.name.startsWith('at_foot'), g = this.parts.hands.goals[i]; if (i < 2) k[i] = Math.min(1, g?.w ?? 0); const s = leg(n, i, p.x, p.y, p.z, i < 2 ? k[i] * .75 : 0, [q.x, q.y, q.z, q.w]); top.updateMatrixWorld(true); return s } }
const all = [...sharedScenes('lantern'), ...scenes]
/** Parts with nothing but hands, things, and the scene's own calls: the event, the line, the deed (each held to the same delay as on the island). */
const parts = (ch, body, host) => {
  const P = plainParts(ch, body, host), props = new Props('lantern', lib, Object.keys(SHAPES), M(0xcdb98a), M(0xb9a688), 14); props.bind(body, body.root); stageGroup.add(props.group); let ev = null
  props.meshes.get('lantern-slate').add(slate)
  return { ...P, props: Object.assign(props, { update(s, h) { props.settle(body, body.root); props.after(body, body.root) }, snap() { for (const t of props.pool) t.age = 9 }, start: 1 }), begin(s) { props.begin(s.dt); if (ev) ev.age += s.dt; return P.begin(s) }, event(e) { ev = { ...e } },
    gaze(s, c) { const L = s.line?.to === null || !s.look ? s.look : s.look; if (L && !s.arrived) { const a = Math.atan2(L.x - s.x, L.z - s.z) - s.head; c[7] += Math.max(-.4, Math.min(.4, Math.atan2(Math.sin(a), Math.cos(a)))) } },
    talk(s, c) { if (s.line) ch.gesture({ name: s.line.act, main: .3, dur: s.line.dur, beats: 3, at: s.line.at, carry: false }, s.line.age, s, c, P.hands); if (ev) ch.react(ev, s, c, P.hands); if (s.data.deed) deed(s.data.deed, s.t, s.data.at ? { x: s.data.ax, y: 0, z: s.data.az } : null, s, c, P.hands) },
    rest(s, c) { ch.rest(s, c) } }
}
let stageGroup, W, A, name = ''
const start = n => { const sc = all.find(q => q.name === n); if (!sc) throw Error('no scene ' + n + '; there are: ' + all.map(q => q.name).join(' | ')); name = n; stageGroup = new THREE.Group(); if (sc.night) { sun.intensity = .35 } const root = clone(file); W = new World(sc); const body = rigOf(root, 'lantern'); A = new Actor(lantern, body, W.host, parts(lantern, body, W.host)); stageGroup.add(root)
  for (const it of sc.items ?? []) { const m = new THREE.Mesh(...SHAPES[it.kind]()); m.position.set(it.x, W.ground(it.x, it.z) + .05 * (it.s ?? 1), it.z); m.scale.setScalar(it.s ?? 1); m.rotation.y = it.ry ?? 0; m.castShadow = true; stageGroup.add(m); m.name = 'item' + (sc.items.indexOf(it)) }
  W.host.veil = (i, on) => { const m = stageGroup.getObjectByName('item' + i); if (m) m.visible = !on }
  for (const w of Object.keys(sc.slots ?? {})) for (const [n, q] of sc.slots[w].entries()) if (w === 'cairn' && n < (sc.built ?? 0)) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.16, 0), M(0x9a958a)); const k = 1 - n * .2; m.scale.set(k, k * .75, k); m.rotation.set(n, n * 2.1, 0); m.position.set(q.at.x, W.ground(q.at.x, q.at.z) + .1 + .22 * n, q.at.z); m.castShadow = true; stageGroup.add(m) } else if (w === 'shelf' && !n) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .03, .35), M(0x9a7a52)); m.position.set(q.at.x, q.at.y - .015, q.at.z); m.castShadow = true; stageGroup.add(m) }
  for (const o of [...scene.children]) if (o.isGroup) scene.remove(o); scene.add(stageGroup)
  { const n = 90, S = 9, g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-H); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) + sc.from[0]); p.setZ(i, p.getZ(i) + sc.from[1] + 1.5); p.setY(i, W.ground(p.getX(i), p.getZ(i))) } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd9c9a4, roughness: 1 })); m.receiveShadow = true; m.name = 'sand'
    m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW;\nvoid main() { vW=position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vW;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 q=abs(fract(vW.xz*10.+.5)-.5)/fwidth(vW.xz*10.); vec2 r=abs(fract(vW.xz+.5)-.5)/fwidth(vW.xz); diffuseColor.rgb*=1.-.16*clamp(1.2-min(q.x,q.y),0.,1.)-.3*clamp(1.4-min(r.x,r.y),0.,1.);') }; stageGroup.add(m) } return sc.steps.length }
const step = dt => { W.step(dt); for (const e of W.events) A.event(e); if (!W.done) A.update(W.snap); glow.value.set(light.ring, light.up, light.low, light.disc); if (warm) {} for (const c of slate.children) c.visible = +c.name.slice(1) < (c.name[0] === 's' ? chart.stars : chart.lines); return !W.done }
/** One picture. view: [turn round it from its front (degrees, + from its left), height of the eye, distance, height looked at]; black: only its shape */
window.shot = (w, h, view, { black = false, hold = null } = {}) => {
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); const st = A.stance, at = hold ?? { x: st.x, z: st.z, head: st.head }, a = at.head + view[0] * Math.PI / 180, y = W.ground(at.x, at.z), ahead = view[4] ?? .15, cx = at.x + Math.sin(at.head) * ahead, cz = at.z + Math.cos(at.head) * ahead
  camera.position.set(cx + Math.sin(a) * view[2], y + view[1], cz + Math.cos(a) * view[2]); camera.lookAt(cx, y + view[3], cz); sun.position.set(cx + 2.4, y + 5, cz + 2.2); sun.target.position.set(cx, y, cz); sun.target.updateMatrixWorld()
  const sand = stageGroup.getObjectByName('sand'); if (black) { scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0x111111 }); sand.visible = false; const b = scene.background; scene.background = new THREE.Color(0xf4f2ec); renderer.render(scene, camera); scene.background = b; sand.visible = true; scene.overrideMaterial = null } else renderer.render(scene, camera)
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c
}
window.sheet = (rows, width, q = .84) => { const gap = 4, bar = 18, hs = rows.map(r => (width - gap * (r.length - 1)) / r.reduce((a, [c]) => a + c.width / c.height, 0)), C = document.createElement('canvas'); C.width = width; C.height = Math.round(hs.reduce((a, h) => a + h + bar + gap, 0)); const x = C.getContext('2d'); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, C.width, C.height); x.font = '12px sans-serif'; x.textBaseline = 'middle'; x.imageSmoothingQuality = 'high'; let y = 0; rows.forEach((r, i) => { let l = 0; for (const [c, t] of r) { const w = c.width / c.height * hs[i]; x.drawImage(c, l, y, w, hs[i]); x.fillStyle = '#33312c'; x.fillText(t, l + 4, y + hs[i] + bar / 2, w - 6); l += w + gap } y += hs[i] + bar + gap }); return C.toDataURL('image/jpeg', q) }
window.act = { start, step, get world() { return W }, get actor() { return A }, names: () => all.map(q => q.name) }
window.actReady = true
