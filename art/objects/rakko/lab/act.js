// Rakko played by the real actor on the kit's stage: window.act(scene, times, cam) → one picture for each time.
import * as THREE from 'three'
import './page.js'
import { World, sharedScenes } from '../../../../scripts/fixtures/acting/shared.ts'
import { scenes } from '../../../../scripts/fixtures/acting/rakko.ts'
import { rigOf } from '../../../../src/robots/acting/rig.ts'
import { Actor } from '../../../../src/robots/acting/actor.ts'
import { rakko } from '../../../../src/robots/acting/rakko.ts'
import { makeParts } from '../../../../src/robots/acting/parts.ts'
import { drawHolds } from '../../../../src/robots/acting/held.ts'
import { useStock } from '../../../../src/robots/acting/props.ts'
import { people } from '../../../../src/robots/acting/state.ts'
import { lib as island, NAMES } from '../../../../tools/lab/acting/page/world.ts'
import { loadModelFile } from 'island-model-file'
import { SEA } from '../../../kit/stage/water.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), kit = window.scene
const ISHI = {}, food = ['ownstone', 'urchin', 'crab', 'clam', 'half'], stuff = new THREE.MeshStandardMaterial({ color: 0xb8a080 })
export const stocked = loadModelFile('/public/models/rakko-tabemono.glb').then(g => { for (const n of food) g.scene.getObjectByName(n).traverse(o => { if (o.isMesh) ISHI[n] = { geo: o.geometry, mat: o.material } }); useStock({ lib: { shape: n => ISHI[n] ?? island.shape(n), tool: n => island.tool(n) }, names: [...NAMES, ...food], rope: stuff, bits: new THREE.MeshStandardMaterial({ color: 0xffffff }) }); drawHolds(true) })
let group = null
let A = null, W = null, B = null, OFF = V(0, 0, 0), now = ''
const all = [...scenes, ...sharedScenes('rakko')]
window.sceneNames = () => scenes.map(s => s.name)
function start(name, o) {
  const sc = all.find(s => s.name === name); if (!sc) throw Error('no scene ' + name)
  const b = bodies.new, wetS = sc.water !== undefined; setPose('new', {}); const g = b.root.children[0]; g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1)
  const [ox, oz] = o.at ?? (sc.name === 'shore' ? [.3, -3.2] : wetS ? [.3, -14] : [.1, -.6]); const beach = sc.name === 'shore'; OFF.set(ox, wetS && !beach ? SEA - sc.water : heightAt(ox, oz), oz); b.root.position.copy(OFF); b.root.rotation.y = 0; b.root.updateMatrixWorld(true)
  // the body where rigOf looks for it: at the world's origin; the stage's offset is put on afterwards
  kit.remove(b.root); b.root.position.set(0, 0, 0); B = rigOf(g, 'rakko'); kit.add(b.root); if (group) b.root.remove(group)
  const flat = !sc.ground && !sc.slope; W = new World(beach ? { ...sc, water: SEA - OFF.y, ground: (x, z) => heightAt(ox + x, oz + z) - OFF.y } : flat && !wetS ? { ...sc, ground: (x, z) => heightAt(ox + x, oz + z) - OFF.y } : sc); people.clear(); A?.parts.deeds.stop(W.snap); A = new Actor(rakko, B, W.host, makeParts(rakko, B, W.host)); group = A.parts.props.group; group.traverse(o => { o.frustumCulled = false; o.castShadow = o.receiveShadow = true }); b.root.add(group); now = name; W.shore = wetS && sc.name === 'shore'
}
function step(dt) {
  const s = W.snap; W.step(dt); if (W.shore) { const h = W.ground(s.x, s.z); s.depth = Math.max(0, W.sc.water - h); s.wet = h < W.sc.water + .05; s.y = s.wet ? W.sc.water : h }
  // (the island takes a dive down and up by itself: residents.ts, `under`)
  if (s.kind === 'forage' && s.arrived) { const q = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }; s.under = q(0, .12, s.p) * (1 - q(.86, 1, s.p)); s.y = W.sc.water + (W.ground(s.x, s.z) + .18 - W.sc.water) * s.under } else if (s.under) s.under = 0
  for (const e of W.events) A.event(e); A.update(s)
}
const tmp = V(0, 0, 0)
/** o: { scene, times: [s], cam: { p, a, f } from the body's start (x, up, z), follow, lod, w, h, time, trace } */
window.act = o => {
  const out = []; for (const n in bodies) bodies[n].root.visible = n === 'new'; const b = bodies.new; for (const l in b.L) b.L[l].visible = l === (o.lod ?? 'near'); start(o.scene, o)
  let t = 0; const dt = 1 / 60, tr = []; let miss = [0, 0, 0]
  for (const at of o.times) {
    while (t < at - 1e-6) { step(dt); t += dt; for (const i of [0, 1]) if (A.parts.hands.goals[i].claims && A.miss[i] > miss[0]) miss = [A.miss[i], t, i]; if (o.trace) tr.push([+t.toFixed(3), ...o.trace.map(n => { const p = B.node(n).getWorldPosition(tmp); return p.toArray().map(v => +v.toFixed(4)) })]) }
    b.root.updateMatrixWorld(true); const s = W.snap, low = lowest('new', /^JTail/)[0]; b.root.position.copy(OFF); b.root.updateMatrixWorld(true); shadeR(b)
    const c = o.cam, fx = o.follow === false ? 0 : s.x, fz = o.follow === false ? 0 : s.z, P = V(...c.p).add(OFF).add(V(fx, 0, fz)), Q = V(...c.a).add(OFF).add(V(fx, 0, fz)); P.y = Math.max(P.y, heightAt(P.x, P.z) + .05, SEA + .05)
    // the stage's cameras speak of z up and y away
    out.push([shoot({ items: [], time: o.time, weather: o.weather, cam: { p: [P.x, -P.z, P.y], a: [Q.x, -Q.z, Q.y], f: c.f ?? 50 }, w: o.w ?? 480, h: o.h ?? 400 }), `${t.toFixed(1)} s ${s.kind || '-'}${s.wet ? '' : ' low ' + ((low - W.ground(s.x, s.z)) * 100).toFixed(0) + lowest.who}`])
    b.root.position.set(0, 0, 0); b.root.updateMatrixWorld(true)
  }
  console.log(`> ${o.scene}: worst claimed touch ${(miss[0] * 100).toFixed(1)} cm at ${miss[1].toFixed(2)} s (paw ${miss[2]})`); if (o.trace) console.log('>T ' + JSON.stringify(tr)); return out
}

/** numbers only: every scene to its end; the worst miss of a paw that says it touches, how deep the body goes under the sand, joints that jump */
window.numbers = names => {
  bodies.new.root.visible = true; for (const l in bodies.new.L) bodies.new.L[l].visible = l === 'far'
  for (const name of names?.length ? names : scenes.map(s => s.name)) {
    start(name, {}); const miss = [[0, 0, ''], [0, 0, '']], near = [[0, 0, ''], [0, 0, '']]; let low = [9, 0], n = 0, len = 0; for (const st of W.sc.steps) len += (st.dur ?? 0) + (st.stand ?? 0) + (st.go ? 40 : 0); const prev = {}, fast = [0, 0, '']
    while (!W.done && n / 60 < len) { step(1 / 60); n++; const s = W.snap, t = n / 60; for (const i of [0, 1]) { const g = A.parts.hands.goals[i], m = A.miss[i]; if (g.claims && m > miss[i][0]) miss[i] = [m, t, s.kind + ' ' + g.on]; else if (!g.claims && g.w > .98 && m > near[i][0]) near[i] = [m, t, s.kind + ' ' + g.on] }
      for (const j of ['JHip', 'JWaist', 'JChest', 'JNeck', 'JHead', 'JArmL', 'JArmR', 'JElbowL', 'JThighL', 'JKneeL', 'JThighR', 'JPawL', 'JPawR']) { const q = B.joints[j].node.quaternion, w = prev[j] ??= q.clone(), a = w.angleTo(q) * 60; if (n > 2 && a > fast[0]) { fast[0] = a; fast[1] = t; fast[2] = j + ' ' + s.kind } w.copy(q) }
      if (!s.wet && n % 12 === 0) { bodies.new.root.updateMatrixWorld(true); const y = lowest('new', /^JTail/)[0] - W.ground(s.x, s.z); if (y < low[0]) low = [y, t, lowest.who] } }
    const f = m => m[0] ? `${(m[0] * 100).toFixed(1)}@${m[1].toFixed(1)} ${m[2]}` : '-'; console.log('>N ' + name.padEnd(12) + ' touch L ' + f(miss[0]).padEnd(26) + ' R ' + f(miss[1]).padEnd(26) + ' toward L ' + f(near[0]).padEnd(24) + ' R ' + f(near[1]).padEnd(24) + (low[0] < 9 ? ` low ${(low[0] * 100).toFixed(1)}@${low[1].toFixed(1)} ${low[2]}` : '') + ` fast ${fast[0].toFixed(0)}@${fast[1].toFixed(1)} ${fast[2]}`)
  }
}
window.frames = (scene, t, marks, inJ) => { start(scene, {}); for (let i = 0; i < t * 60; i++) step(1 / 60); const base = inJ === 'root' ? B.root : B.node(inJ); if (!base) return console.log('> no ' + inJ); const inv = base.matrixWorld.clone().invert(); console.log('> ' + scene + ' in ' + inJ + ': ' + marks.filter(m => B.node(m) || console.log("> no " + m)).map(m => m + ' ' + B.node(m).getWorldPosition(tmp).applyMatrix4(inv).toArray().map(v => v.toFixed(3)).join(',')).join(' | ')) }
window.stocked = false; stocked.then(() => { window.stocked = true })
