// Rakko played by the real actor on the kit's stage: window.act(scene, times, cam) → one picture for each time.
import * as THREE from 'three'
import './page.js'
import { World, sharedScenes } from '../../../../scripts/fixtures/acting/shared.ts'
import { scenes } from '../../../../scripts/fixtures/acting/rakko.ts'
import { rigOf } from '../../../../src/robots/acting/rig.ts'
import { Actor } from '../../../../src/robots/acting/actor.ts'
import { rakko, rakkoHolds } from '../../../../src/robots/acting/rakko.ts'
import { plainParts } from '../../../../src/robots/acting/plain.ts'
import { SEA } from '../../../kit/stage/water.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z), kit = window.scene
// what the parts of others will do, at its plainest: a line's gesture, an event's reaction, a deed if the scene is named for one
const NAME = a => a === 'greet' ? 'greet' : /^(accept|agree|noted|will-go)/.test(a) ? 'nod' : /^(refuse|decline|object|forbid)/.test(a) ? 'refuse' : /^(tell-where|warn|found)/.test(a) ? 'tell-where' : a === 'ask-where' ? 'where' : /^ask/.test(a) ? 'ask' : /^(tell-result|tell-guess|helped)/.test(a) ? 'result' : a === 'dont-know' ? a : /^(order|assign|propose|plan|teach|lecture|counter)/.test(a) ? 'parts' : /^tell/.test(a) ? 'count' : a === 'hand-over' || a === 'received' ? 'handover' : 'beat'
const parts = (ch, deed) => { const P = plainParts(ch), evs = []; return { ...P, event: e => evs.push({ ...e, age: 0 }), talk: (s, c) => { for (const e of evs) { e.age += s.dt; if (e.age < 7) ch.react(e, s, c, P.hands) } if (s.line) { const l = s.line; if (l.age < l.dur) ch.gesture({ name: NAME(l.act), main: .3, dur: l.dur, at: l.at ?? null, beats: 3 }, l.age, s, c, P.hands) } }, deed } }
const mat = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), G = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; return o }
const T = {}, group = new THREE.Group(); group.name = 'things'
const rock = (a, b, c, col) => G(new THREE.IcosahedronGeometry(1, 2).scale(a, b, c), mat(col))
const thing = k => T[k] ??= (() => { let o; if (k === 'wood' || k === 'piece') o = G(new THREE.CylinderGeometry(.036, .036, .42, 14).rotateZ(Math.PI / 2), mat(0x8a7358)); else if (k === 'post') o = G(new THREE.CylinderGeometry(.045, .05, 2.0, 14).translate(0, .85, 0), mat(0x8a7358)); else if (k === 'shell') o = rock(.030, .016, .034, 0xe8d3b8); else if (k === 'urchin') o = rock(.036, .024, .036, 0x3a2a44); else if (k === 'crab') o = rock(.040, .014, .028, 0xa8492c); else if (k === 'clam') o = rock(.034, .016, .026, 0xc9b79a); else if (k === 'own') o = rock(.040, .017, .034, 0x77736c); else o = rock(.058, .042, .050, 0x8b8781); group.add(o); return o })()
let A = null, W = null, B = null, OFF = V(0, 0, 0), now = ''
const all = [...scenes, ...sharedScenes('rakko')]
window.sceneNames = () => scenes.map(s => s.name)
function start(name, o) {
  const sc = all.find(s => s.name === name); if (!sc) throw Error('no scene ' + name)
  const b = bodies.new, wetS = sc.water !== undefined; setPose('new', {}); const g = b.root.children[0]; g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1)
  const [ox, oz] = o.at ?? (sc.name === 'shore' ? [.3, -1.2] : wetS ? [.3, -14] : [.1, -.6]); OFF.set(ox, wetS ? SEA - sc.water : heightAt(ox, oz), oz); b.root.position.copy(OFF); b.root.rotation.y = 0; b.root.updateMatrixWorld(true)
  // the body where rigOf looks for it: at the world's origin; the stage's offset is put on afterwards
  kit.remove(b.root); b.root.position.set(0, 0, 0); B = rigOf(g, 'rakko'); kit.add(b.root); if (!group.parent) b.root.add(group)
  const flat = !sc.ground && !sc.slope; W = new World(flat && !wetS ? { ...sc, ground: (x, z) => heightAt(ox + x, oz + z) - OFF.y } : sc); A = new Actor(rakko, B, W.host, parts(rakko)); now = name; W.shore = wetS && sc.name === 'shore'
}
function step(dt) {
  const s = W.snap; W.step(dt); if (W.shore) { const h = W.ground(s.x, s.z); s.depth = Math.max(0, W.sc.water - h); s.wet = h < W.sc.water + .05; s.y = s.wet ? W.sc.water : h }
  for (const e of W.events) A.event(e); A.update(s)
}
function things() {
  for (const k in T) T[k].visible = false; const b = bodies.new; const put = (k, on, p, q, size) => { const o = thing(k); o.visible = true; const m = new THREE.Matrix4().compose(V(p.x, p.y, p.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), V(1, 1, 1).multiplyScalar(on ? 1 : 1.2)); if (on) m.premultiply(B.node(on).matrixWorld); o.matrixAutoUpdate = false; o.matrix.copy(m); const s = .45 + .55 * size; if (size < 1) o.matrix.scale(V(s, s, s)) }
  const h = rakkoHolds.held, st = rakkoHolds.stone; if (h.kind) put(h.kind, h.on, h.p, h.q, h.size); if (st.out > .02) { const n = V(.05 * (1 - st.out), -.055 - .05 * (1 - st.out), -.005 - .02 * (1 - st.out)); put('own', 'at_hug', n, new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), 1) }
}
const tmp = V(0, 0, 0)
/** o: { scene, times: [s], cam: { p, a, f } from the body's start (x, up, z), follow, lod, w, h, time, trace } */
window.act = o => {
  const out = []; for (const n in bodies) bodies[n].root.visible = n === 'new'; const b = bodies.new; for (const l in b.L) b.L[l].visible = l === (o.lod ?? 'near'); start(o.scene, o)
  let t = 0; const dt = 1 / 60, tr = []; let miss = [0, 0, 0]
  for (const at of o.times) {
    while (t < at - 1e-6) { step(dt); t += dt; for (const i of [0, 1]) if (A.parts.hands.goals[i].claims && A.miss[i] > miss[0]) miss = [A.miss[i], t, i]; if (o.trace) tr.push([+t.toFixed(3), ...o.trace.map(n => { const p = B.node(n).getWorldPosition(tmp); return p.toArray().map(v => +v.toFixed(4)) })]) }
    b.root.updateMatrixWorld(true); things(); const s = W.snap, low = lowest('new', /^JTail/)[0]; b.root.position.copy(OFF); b.root.updateMatrixWorld(true); shadeR(b)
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
