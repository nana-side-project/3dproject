// The page the shown films are drawn in: the kit's beach, sea and light (art/kit/stage), the four real bodies, the real Actor (src/robots/acting)
// over scenes made for the camera (films.js). The film only says where things are and what the island orders; every movement is the acting's own.
import * as THREE from 'three'
import '../../../../art/kit/stage/stage.js'
import { U } from '../../../../art/kit/stage/light.js'
import { build, dress } from '../../../../art/kit/stage/material.js'
import { SEA } from '../../../../art/kit/stage/water.js'
import { loadModelFile, quietly } from '../../../../src/render/model-file.ts'
import { Actor } from '../../../../src/robots/acting/actor.ts'
import { rigOf, IDS } from '../../../../src/robots/acting/rig.ts'
import { makeParts } from '../../../../src/robots/acting/parts.ts'
import { wakeLook } from '../../../../src/robots/acting/wake.ts'
import { TOOL_GRIPS, gripsOf, plainTools, useStock } from '../../../../src/robots/acting/props.ts'
import { drawHolds } from '../../../../src/robots/acting/held.ts'
import { people } from '../../../../src/robots/acting/state.ts'
import { CH } from '../../../../src/robots/acting/types.ts'
import { dot, useStage } from '../../../../src/robots/acting/dot.ts'
import { lantern, glow } from '../../../../src/robots/acting/lantern.ts'
import { rakko } from '../../../../src/robots/acting/rakko.ts'
import { kame, rolls, thingAt } from '../../../../src/robots/acting/kamemaru.ts'
import { THINGS, shape as small } from '../../../../src/robots/acting/lantern-things.ts'
import { World } from '../../../../scripts/fixtures/acting/shared.ts'
import { FILMS } from './films.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), kit = window.scene, CAST = { dot, lantern, rakko, kame }, FILE = { dot: 'dot', lantern: 'lantern', rakko: 'rakko', kame: 'kamemaru' }
// (the stage sets its clock to 2 s at every picture; here the water moves)
let clock = 2; Object.defineProperty(U.time, 'value', { get: () => clock, set: () => {} })

/* ---------- the ground, smooth between the points of the stage's height picture ---------- */
const HB = [-14, -9, 28, 13], cell = (i, j) => window.hmap[(Math.min(207, Math.max(0, j)) * 448 + Math.min(447, Math.max(0, i))) * 4 + 3]
export function ground(x, z) { const a = (x - HB[0]) / HB[2] * 448 - .5, b = (z - HB[1]) / HB[3] * 208 - .5, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j; return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - w) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * w }

/* ---------- things: near shapes of the kit's model files, dressed in the kit's own look ---------- */
const things = {}
async function take(file, url = `/things/${file}.glb`) { const g = (await loadModelFile(url)).scene, away = []; g.traverse(o => { if (/__(mid|far|shadow|hull)(__|$)/.test(o.name) || o.userData.lod && o.userData.lod !== 'near') away.push(o) }); for (const o of away) o.removeFromParent()
  g.traverse(o => { if (o.isMesh) dress(o) }); g.updateMatrixWorld(true); for (const o of [...g.children]) { o.updateMatrix(); things[file + '/' + (o.userData.state ?? o.name.split('__')[0])] ??= new THREE.Group(); things[file + '/' + (o.userData.state ?? o.name.split('__')[0])].add(o) } }
for (const f of ['coconut', 'maruta', 'ishi', 'kai', 'tsumi-ishi', 'sagyodai', 'ryuboku', 'adan', 'kusatobera', 'umi-iwa', 'koya-keta', 'shitakusa']) await take(f)
await take('dot-dogu', '/models/dot-dogu.glb'); await take('rakko-tabemono', '/models/rakko-tabemono.glb')
for (const [k, o] of Object.entries(things)) window.set[k] = o   // (so that the stage can stand them: 'prop/<name>')
const thing = (n, turn, scale = 1) => { const g = new THREE.Group(), c = things[n].clone(true); if (turn) c.rotation.set(...turn); c.scale.setScalar(scale); g.add(c); return g }
const M = (color, roughness = .9) => { const m = new THREE.MeshStandardMaterial({ color, roughness }); m.shadowSide = THREE.DoubleSide; return m }
/** What a hand may hold, by the acting's own names. */
const HELD = { wood: () => thing('maruta/whole'), piece: () => thing('koya-keta/long'), stone: () => thing('ishi/whole'), coconut: () => thing('coconut/whole'), drift0: () => thing('coconut/find'), shell: () => thing('kai/top'), cairnstone: () => thing('tsumi-ishi/a'),
  ownstone: () => thing('rakko-tabemono/ownstone'), urchin: () => thing('rakko-tabemono/urchin'), crab: () => thing('rakko-tabemono/crab'), clam: () => thing('rakko-tabemono/clam'), half: () => thing('rakko-tabemono/half') }
const TOOLS = ['hammer', 'mallet', 'axe', 'hoe', 'sickle', 'plane', 'blade'], plain = quietly(() => plainTools(M(0x6f5a48), M(0x59616a, .4), M(0xc26a35)))
export const hold = more => Object.assign(HELD, more)
const made = {}
function stock() {
  const names = [...Object.keys(HELD), ...Object.keys(THINGS).filter(n => n !== 'blade'), ...TOOLS, 'fork']
  for (const n of Object.keys(HELD)) if (!TOOL_GRIPS[n]) { const b = new THREE.Box3().setFromObject(HELD[n]()), z = b.getSize(V()), c = b.getCenter(V()); TOOL_GRIPS[n] = gripsOf(new THREE.BoxGeometry(z.x, z.y, z.z).translate(c.x, c.y, c.z)) }
  const tool = n => { if (HELD[n]) return HELD[n](); const o = things['dot-dogu/' + n]; if (o && n !== 'fork') return o.children[0].clone(true); return plain[n]?.clone() ?? null }
  wakeLook.light = 2.4; wakeLook.lift = .03
  useStock({ lib: { shape: n => HELD[n] || TOOLS.includes(n) || n === 'fork' ? null : made[n] ??= { ...small(n), grips: undefined }, tool }, names, rope: M(0xb79a62), bits: new THREE.MeshBasicMaterial({ color: 0xe8dcc6 }) }); drawHolds(true)
}

/* ---------- the four in the kit's light ---------- */
const ring = { value: new THREE.Vector4(.8, 1, 1, 0) }, shine = { dot: { value: 1 } }
const bodies = {}
/** What of a body keeps the light from the sand and from the rest of it: an ellipsoid for each joint that carries much skin. */
function shades(id, g, meshes) {
  const box = {}, v = V(); for (const m of meshes) { const p = m.geometry.attributes.position, J = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight; for (let i = 0; i < p.count; i += 2) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; const b = J.getComponent(i, k), n = m.skeleton.bones[b]; v.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[b]); (box[n.name] ??= { n, b: new THREE.Box3() }).b.expandByPoint(v) } }
  return Object.values(box).filter(e => !/Eye|Mouth|Lid|Whisk|Leaf|Sprout|Antenna|Scarf|Glow|Dot$/.test(e.n.name)).map(e => { const h = e.b.getSize(V()).multiplyScalar(.5); return { n: e.n, c: e.b.getCenter(V()), h: h.multiplyScalar(1.0), s: h.x * h.y * h.z } }).sort((a, b) => b.s - a.s)
}
async function bodyOf(id) {
  const g = (await loadModelFile(`/models/${FILE[id]}.glb`)).scene, skin = [], away = []; g.traverse(o => { if (o.isMesh) (o.userData.lod === 'near' ? skin : away).push(o) }); for (const o of away) o.removeFromParent()
  for (const o of skin) {
    const g0 = o.material, nm = g0.name; o.geometry.deleteAttribute('_nb')   // (the kit's traced light turns only with a whole mesh; without it the body takes the light of a thing that moves)
    if (id === 'rakko') coat(o); else if (id === 'kame') { const m = build(g0, o); Object.assign(m, { vertexColors: false, roughnessMap: g0.roughnessMap, clearcoat: 1, clearcoatRoughness: .14, clearcoatMap: g0.clearcoatMap, shadowSide: THREE.DoubleSide }); o.material = m; o.castShadow = o.receiveShadow = true }
    else { dress(o); const m = o.material
      if (nm === 'glow' && o.geometry.attributes._ring) { m.onBeforeCompile = s => { s.uniforms.uRing = ring; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 _ring; varying vec4 vR;\nvoid main() { vR=_ring;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uRing; varying vec4 vR;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vR.w<1.5?uRing.x*mix(uRing.z,uRing.y,smoothstep(-.12,.12,vR.y))*1.95:1.7;') }; m.customProgramCacheKey = () => 'ring' }
      else if (id === 'dot' && (nm === 'face' || nm === 'warm')) m.userData.lit = nm === 'face' ? 1 : 1.2; else if (nm === 'glow') m.color.setScalar(1.7) }
    o.frustumCulled = false; o.material.shadowSide = THREE.DoubleSide
  }
  return bodies[id] = { id, g, skin, ell: shades(id, g, skin.filter(o => !/glass|glow|warm|face|solar/.test(o.name))) }
}
/** Rakko's fur, kelp and skin (after art/objects/rakko/lab/page.js). */
function coat(o) {
  const g = o.material, pbr = o.geometry.attributes._pbr; o.userData.colorScale = 1; if (pbr) o.geometry.deleteAttribute('_pbr'); const m = build(g, o); if (pbr) o.geometry.setAttribute('_pbr', pbr)
  m.ior = 1.45; m.side = g.side; m.alphaTest = g.alphaTest; m.specularIntensity = g.specularIntensity ?? 1; if (g.sheen) { m.sheen = 1; m.sheenColor.copy(g.sheenColor); m.sheenRoughness = g.sheenRoughness } if (g.clearcoat) { m.clearcoat = g.clearcoat; m.clearcoatRoughness = g.clearcoatRoughness }
  const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); if (!g.map) s.fragmentShader = s.fragmentShader.replace(/diffuseColor\s*\*=\s*texture2D\( map[^;]*;/g, ''); s.uniforms.uWet = wet
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uWet;\nvoid main() {').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,min(roughnessFactor,.34),uWet);').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.66,uWet);')
    if (pbr) { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 _pbr; varying vec4 vPb; void main() { vPb=_pbr;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec4 vPb; void main() {').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vPb.x;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=vPb.z; material.clearcoatRoughness=max(.05,vPb.z*.7);') } }
  const ck = m.customProgramCacheKey; m.customProgramCacheKey = () => ck() + 'coat' + !!pbr + m.name; o.material = m; o.castShadow = o.receiveShadow = true
}
const wet = { value: 0 }

/* ---------- a film: its little island, played ---------- */
let film = null, cast = [], group = null, T = 0, log = []
const LIFT = { wood: .045, stone: .058, coconut: .0925, shell: .008, drift0: .118 }
/** How deep a dive is at a share of it (the island moves it so: residents.ts, `under`). */
const under = p => { const e = (a, b) => { const x = Math.min(1, Math.max(0, (p - a) / (b - a))); return x * x * (3 - 2 * x) }; return e(0, .12) * (1 - e(.86, 1)) }
async function load(name) {
  film = FILMS.find(f => f.name === name); ways.clear(); if (!film) throw Error('no film ' + name)
  for (const c of cast) kit.remove(c.root, c.parts.props.group); if (group) kit.remove(group); cast = []; group = new THREE.Group(); kit.add(group); T = 0; log = []; people.clear(); stock()
  const E = { SEA, ground, thing, things, THREE, group, put: null }, made = film.set?.(E) ?? {}; film.after = made.after ?? []
  if (film.bench) { const b = thing('sagyodai/whole'); b.position.set(film.bench.x, ground(film.bench.x, film.bench.z), film.bench.z); b.rotation.y = film.bench.ry ?? 0; shadowed(b); group.add(b) }
  // (the stone that is laid stays as the one that was carried: the film's cairn has places that fit the stones, the island's steps are 22 cm)
  for (const [n, x, y, z, ry = 0, k = 1] of film.stand ?? []) { const o = thing(n, null, k); o.position.set(x, ground(x, z) + y, z); o.rotation.y = ry; shadowed(o); group.add(o) }
   for (const x of film.after) x.show.visible = false
  for (const sc0 of film.cast) {
    const id = sc0.id, b = bodies[id] ?? await bodyOf(id), sc = { ...sc0, ground: sc0.deep ? (x, z) => ground(x, z) - Math.max(0, sc0.deep - z) * .12 : ground }, world = new World(sc)
    const items = (sc.items ?? []).map(it => { const m = HELD[it.kind](), s = it.s ?? 1; m.position.set(it.x, ground(it.x, it.z) + (LIFT[it.kind] ?? .05) * s + (it.up ?? 0), it.z); m.rotation.y = it.ry ?? 0; m.scale.setScalar(s); shadowed(m); group.add(m); return m })
    const host = { ...world.host, water: (x, z) => sc.sea ?? sc.water ?? (ground(x, z) < SEA ? SEA : -9), veil: (n, on) => { if (items[n] && !items[n].userData.gone) items[n].visible = !on } }
    const one = quietly(() => { const body = rigOf(b.g, id), parts = makeParts(CAST[id], body, host); shadowed(parts.props.group); return { id, sc, world, body, parts, actor: new Actor(film.face ? { ...CAST[id], face(s, c, tint) { CAST[id].face(s, c, tint); film.face(T, c, n => CAST[id].channels.indexOf(n), CH) } } : CAST[id], body, host, parts), items, root: b.g, ell: b.ell } })
    cast.push(one); kit.add(one.root, one.parts.props.group)
  }
}
const shadowed = g => g.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !o.userData.flat) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false } })
function lastThing(c) { let o = null; c.parts.props.each(t => { if (t.key === 'held' && t.mesh) { o = new THREE.Group(); const m = t.mesh.clone(true); o.add(m); o.position.copy(t.node.position); o.quaternion.copy(t.node.quaternion); o.scale.copy(t.node.scale); shadowed(o) } }); return o }
function tick(dt) {
  for (const w of film.talk ?? []) { const on = T >= w.at && T < w.at + (w.line.dur ?? 3) + .8; for (const c of cast) { if (w.line.who === c.id) { c.world.snap.line = on ? w.line : null; if (on) w.line.age = T - w.at } else if (w.line.to === c.id) c.world.snap.hears = on ? w.line : null } }
  cast.forEach((c, i) => {
    const w = c.world, s = w.snap, i0 = w.i, was = s.holding, laid = !!was && lastThing(c)
    w.step(dt)
    if (c.sc.sea !== undefined) sea(c, dt); else if (c.sc.water !== undefined) { if (s.kind === 'forage' && s.arrived) { s.under = under(s.p); s.y = c.sc.water - s.under * s.depth } }
    if (s.thinking >= 0) s.thinking += dt; const st = w.sc.steps[w.i]; if (st?.eyes) { const o = people.get(st.eyes); if (o) s.look = { x: o.x, y: o.y, z: o.z } }
    for (const e of w.events) c.actor.event(e)
    if (w.i !== i0) {   // (what the island changes when a job ends: what was taken is gone from the ground, what was laid down stays)
      const st0 = w.sc.steps[i0]; if (s.holding && !was) { let b = -1, d = .9; c.items.forEach((m, n) => { const e = Math.hypot(m.position.x - (st0.go?.[0] ?? s.x), m.position.z - (st0.go?.[1] ?? s.z)); if (!m.userData.gone && e < d) { d = e; b = n } }); if (b >= 0) { c.items[b].userData.gone = true; c.items[b].visible = false } }
      const to = st0.data?.to, got = to && was && !s.holding ? cast.find(o => o.id === to) : null; if (got) { got.world.holding = got.world.snap.holding = was; got.world.t = 1e9; got.actor.event({ kind: 'received', size: 1, age: 0, at: { x: s.x, y: s.y, z: s.z }, who: c.id }) }
      const shown = film.after.filter(a => a.who === i && a.step === i0); for (const a of shown) a.show.visible = true
      if (was && !s.holding && laid && !shown.length && !to) group.add(laid)
    }
    if (c.id === 'dot') useStage(c.parts.props); if (!w.done || s.now > 0) c.actor.update(s)
    if (c.id === 'kame') pushed(c)
  })
}
/** What the turtle pushes and lifts is, until the job is done, the thing that lay there: at the place where the island itself draws it (index.ts, Extra). */
function pushed(c) { const s = c.world.snap, m = c.items[s.data?.item]; if (s.kind !== 'find' || !s.arrived || s.holding || !m || m.userData.gone) return; if (thingAt(c.body, s, c.actor.work, c.parts.props.host ?? c.world.host, tmp2)) { m.position.copy(tmp2); m.userData.q0 ??= m.quaternion.clone(); m.quaternion.copy(m.userData.q0).premultiply(rolls(tmpQ)); m.visible = true; c.parts.props.each(t => { if (t.key === 'held') t.node.visible = false }) } }
const tmp2 = V(), tmpQ = new THREE.Quaternion()
/** In and out of the real sea of the stage: how deep it is, and at which height the island holds a body there (residents.ts, placeY: Rakko on the water's top from its first touch on). */
function sea(c, dt) {
  const s = c.world.snap, W = c.sc.sea, h = c.world.ground(s.x, s.z), y0 = s.y; s.depth = Math.max(0, W - h); s.wet = h < W + .05; s.under = s.kind === 'forage' && s.arrived ? under(s.p) : 0
  s.y = !s.wet ? h : W + (h + .18 - W) * s.under; s.rise = T ? (s.y - y0) / dt : 0
}
const DT = 1 / 60, tmp = V(), pt = n => { n.getWorldPosition(tmp); return [tmp.x, tmp.y, tmp.z] }
function to(t) { while (T < t - 1e-6) { tick(DT); T += DT; clock = 2 + T; wet.value += (((cast.find(c => c.id === 'rakko')?.world.snap.wet || film.wet) ? 1 : 0) - wet.value) * (T < .05 ? 1 : 1 - Math.exp(-DT / 1.5)); if (measuring) record() } }

/* ---------- the picture ---------- */
const ss = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u) }, M4 = new THREE.Matrix4(), Mi = new THREE.Matrix4()
/** A film is one shot or several: { from, upto (seconds of the played scene), cam, track }. Film time runs through them one after the other. */
const shotsOf = f => f.shots ?? [{ from: f.from ?? 0, upto: f.upto, cam: f.cam, track: f.track }], lengthOf = f => shotsOf(f).reduce((s, x) => s + x.upto - x.from, 0)
let shot = null
function sceneTime(t) { let a = 0; const S = shotsOf(film); for (const x of S) { const n = x.upto - x.from; if (t < a + n - 1e-6 || x === S.at(-1)) { shot = x; return x.from + t - a } a += n } }
/** Where the resident a shot goes along with is, from the island's own moves alone, made even over `sm` seconds to both sides. */
const ways = new Map()
function way(t, tr) {
  const key = film.name + tr.who; let W = ways.get(key)
  if (!W) { const w = new World({ ...film.cast[tr.who ?? 0], ground }); W = [[w.snap.x, w.snap.z]]; for (let i = 0; i < 60 * (shotsOf(film).at(-1).upto + 4); i++) { w.step(1 / 60); W.push([w.snap.x, w.snap.z]) } ways.set(key, W) }
  const sm = (tr.sm ?? 1.2) * 60, k = tr.k ?? 1; let x = 0, z = 0, n = 0; for (let j = -sm; j <= sm; j += 3) { const g = Math.exp(-((j / sm * 2) ** 2)), q = W[Math.min(W.length - 1, Math.max(0, Math.round(t * 60 + j)))]; x += q[0] * g; z += q[1] * g; n += g } return [x / n * k, z / n * k]
}
/** cam: [{ t, p: [x, y, z], a: [x, y, z], f }], y above the sand at the film's middle; slow between the moments, still otherwise. track: { who, sm, k }: all of it goes along with that resident */
function camera(t) { const c = still(t); if (shot.track) { const [x, z] = way(t, shot.track); c.p[0] += x; c.a[0] += x; c.p[2] += z; c.a[2] += z } return c }
function still(t) { const K = shot.cam; let i = 0; while (i < K.length - 1 && t >= K[i + 1].t) i++; const a = K[i], b = K[i + 1] ?? a, u = a === b ? 0 : ss((t - a.t) / (b.t - a.t)), mix = (p, q) => p.map((x, k) => x + (q[k] - x) * u); return { p: mix(a.p, b.p).slice(), a: mix(a.a, b.a).slice(), f: (a.f ?? 50) + ((b.f ?? 50) - (a.f ?? 50)) * u } }
function draw(w, h) {
  const per = Math.floor(12 / cast.length); U.uEl.value.forEach(m => m.makeScale(1, 1, 1).setPosition(0, 900, 0)); const mid = V()
  cast.forEach((c, k) => { c.root.updateMatrixWorld(true); mid.add(c.root.position); c.ell.slice(0, per).forEach((e, i) => { M4.copy(e.n.matrixWorld).multiply(Mi.makeTranslation(e.c.x, e.c.y, e.c.z)).multiply(Mi.makeScale(e.h.x, e.h.y, e.h.z)); U.uEl.value[k * per + i].copy(M4).invert() }) }); U.uDot.value.copy(mid.divideScalar(cast.length)); U.uDot.value.y += .2
  ring.value.set(glow.ring, glow.up, glow.low, glow.disc); const d = cast.find(c => c.id === 'dot'); if (d) for (const o of bodies.dot.skin) if (o.material.userData.lit) o.material.emissiveIntensity = o.material.userData.lit * Math.max(.35, Math.min(1, .55 + .45 * (d.world.snap.lightK ?? 0) + d.actor.shown[CH.light]))
  const c = camera(T), y0 = film.y0 ?? 0; return window.shoot({ items: film.items ?? [], time: film.time ?? 9.67, weather: film.weather ?? 'hare', cam: { p: [c.p[0], -c.p[2], c.p[1] + y0], a: [c.a[0], -c.a[2], c.a[1] + y0], f: c.f }, w, h })
}

/* ---------- numbers: what slides, misses, jumps ---------- */
let measuring = false
function record() { log.push(cast.map(c => { const g = c.parts.hands.goals, th = {}; c.parts.props.each(t => { if (!t.ghost) th[t.key + ':' + t.kind] = t.node.position.toArray() }); const q = {}; for (const [n, j] of Object.entries(c.body.joints)) q[n] = j.node.quaternion.toArray(); return { t: T, kind: c.world.snap.kind, th, q, head: pt(c.body.node('at_look')), hands: c.body.arms.map((a, k) => ({ on: g[k].claims, miss: c.actor.miss[k], p: pt(a.mark) })), soles: c.body.legs.map((l, k) => { const f = c.actor.planter.feet.find(f => f.limb === l); return { p: pt(l.mark), y: pt(l.mark)[1] - ground(tmp.x, tmp.z), down: !!f?.down && c.actor.shown[20] > .99 } }) } })) }
window.show = {
  heights: (xs, zs) => zs.map(z => [z, ...xs.map(x => +ground(x, z).toFixed(2))].join(' ')).join('\n'),
  list: () => FILMS.map(f => ({ name: f.name, about: f.about, from: 0, upto: lengthOf(f) })),
  cam(name, c, n) { const f = FILMS.find(x => x.name === name), o = f.shots ? f.shots[n] : f; o.cam = [{ t: 0, ...c }] },
  async strip(name, times, w, h, cols) { await load(name); const rows = []; let row = []; for (const t of times) { to(sceneTime(t)); row.push([draw(w, h), `${t.toFixed(2)} s (${T.toFixed(2)})  ${cast.map(c => c.world.snap.kind || (c.world.snap.speed > .02 ? 'walk' : '-')).join(' | ')}`]); if (row.length === cols) { rows.push(row); row = [] } } if (row.length) { while (row.length < cols) row.push([Object.assign(document.createElement('canvas'), { width: w, height: h }), '']); rows.push(row) } return window.sheet(rows, w * cols, .86) },
  async frames(name, times, w, h, q) { if (film?.name !== name || sceneTime(times[0]) < T - 1e-6) await load(name); const o = []; for (const t of times) { to(sceneTime(t)); o.push(draw(w, h).toDataURL('image/jpeg', q)) } return o },
  /** Picture by picture, what a point does: the head's place and how far each joint turned since the last sixtieth. */
  async trace(name, a, b, who = 0) { measuring = true; await load(name); to(b); measuring = false; const L = log.map(r => r[who]), o = []; for (let k = 1; k < L.length; k++) if (L[k].t >= a) o.push(`${L[k].t.toFixed(3)} ${L[k].head.map(x => x.toFixed(4)).join(' ')} | ${Object.keys(L[k].q).map(n => [n, 114.6 * Math.acos(Math.min(1, Math.abs(L[k].q[n].reduce((s, x, e) => s + x * L[k - 1].q[n][e], 0))))]).filter(x => x[1] > 3).sort((x, y) => y[1] - x[1]).slice(0, 7).map(x => x[0] + ' ' + x[1].toFixed(0)).join(', ')}`); return o.join('\n') },
  async numbers(name) { measuring = true; await load(name); to(shotsOf(film).at(-1).upto); measuring = false
    return cast.map((c, i) => { const L = log.map(r => r[i]), out = { id: c.id }, top = (n, k) => n.sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]), miss = [], slip = [], turn = [], jump = [], deep = []
      for (let k = 2; k < L.length; k++) { const a = L[k - 1], b = L[k], z = L[k - 2]; if (!shotsOf(film).some(x => b.t >= x.from && b.t <= x.upto)) continue; b.hands.forEach((h, j) => { if (h.on && h.miss > .01) miss.push([h.miss, `${'LR'[j]} ${(h.miss * 100).toFixed(1)}cm @${b.t.toFixed(2)} ${b.kind}`]) }); b.soles.forEach((f, j) => { if (f.down && a.soles[j].down) { const e = Math.hypot(f.p[0] - a.soles[j].p[0], f.p[2] - a.soles[j].p[2]); if (e > .003) slip.push([e, `${j} ${(e * 1000).toFixed(0)}mm @${b.t.toFixed(2)}`]) } if (f.y < -.02) deep.push([-f.y, `${j} ${(f.y * 100).toFixed(1)}cm @${b.t.toFixed(2)}`]) })
        for (const n in b.q) { const w = 2 * Math.acos(Math.min(1, Math.abs(b.q[n].reduce((s, x, e) => s + x * a.q[n][e], 0)))); if (w > .25) turn.push([w, `${n} ${(w * 57.3).toFixed(0)}deg/frame @${b.t.toFixed(2)} ${b.kind}`]) }
        for (const n in b.th) if (a.th[n] && z.th[n]) { const e = Math.hypot(...b.th[n].map((x, e) => x - 2 * a.th[n][e] + z.th[n][e])); if (e > .012) jump.push([e, `${n} ${(e * 100).toFixed(1)}cm @${b.t.toFixed(2)}`]) } else if (!a.th[n]) jump.push([0, `${n} comes @${b.t.toFixed(2)}`])
        { const e = Math.hypot(...b.head.map((x, e) => x - 2 * a.head[e] + z.head[e])); if (e > .008) jump.push([e, `head ${(e * 100).toFixed(1)}cm @${b.t.toFixed(2)}`]) } }
      return { ...out, miss: top(miss, 5), slip: top(slip, 5), turn: top(turn, 8), jump: top(jump, 8), deep: top(deep, 3) } }) }
}
window.showReady = true
