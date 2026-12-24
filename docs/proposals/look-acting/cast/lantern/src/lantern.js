// The new Lantern behind the island's own Robot interface: { root, update(t, dt, pose), light, hand, eye }.
// The cycles are those of src/robots/models.ts makeLantern(); what differs is marked "new:".
import * as THREE from 'three'
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const talkBeat = (p, delay) => { const b = p.beat; if (!b) return { cue: 0, nod: 0 }; return { cue: b.role === 'speak' ? sm(0, .25, b.t) * (1 - sm(.45, .85, b.t)) : 0, nod: b.role === 'listen' ? sm(delay, delay + .22, b.t) * (1 - sm(delay + .32, delay + .7, b.t)) : 0 } }
const LEGS = ['FL', 'FR', 'HL', 'HR'], MARKS = [[-.085, .065], [-.043, .117], [.018, .092], [.077, .159], [.035, .212], [-.056, .186]]
export function makeLantern(gltf, glowMat) {
  const N = {}, X = gltf.scene.userData, { A, B, ankle: H } = X; gltf.scene.traverse(o => { N[o.name] ??= o })
  const root = new THREE.Group(); root.add(N.Lantern)
  const body = N.JBody, top = N.JTop, slate = N.JSlate, ring = N.LightRing, dot = N.EyeDot, light = N.LampGlow, eye = N.Eye, hand = N.Hand, dotAt = dot.position.clone()
  const legs = LEGS.map((n, i) => { const hip = N['JHip' + n]; return { i, hip, th: N['JThigh' + n], sh: N['JShin' + n], ft: N['JFoot' + n], sx: Math.sign(hip.position.x), sz: Math.sign(hip.position.z) } })
  // the chart being drawn: marks, the line between them, the travelling point and the fine light from the eye
  const Y0 = .0072, mv = [], tv = [], mesh = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(v.length).fill(1), 3)); const m = new THREE.Mesh(g, glowMat); slate.add(m); return m }
  for (const [x, z] of MARKS) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28319, b = (k + 1) / 8 * 6.28319, r = .0040; mv.push(x, Y0 + .0008, z, x + Math.cos(b) * r, Y0 + .0008, z + Math.sin(b) * r, x + Math.cos(a) * r, Y0 + .0008, z + Math.sin(a) * r) }
  for (let i = 1; i < 6; i++) { const [ax, az] = MARKS[i - 1], [bx, bz] = MARKS[i], d = Math.hypot(bx - ax, bz - az), ox = -(bz - az) / d * .0009, oz = (bx - ax) / d * .0009; tv.push(ax + ox, Y0, az + oz, bx + ox, Y0, bz + oz, ax - ox, Y0, az - oz, ax - ox, Y0, az - oz, bx + ox, Y0, bz + oz, bx - ox, Y0, bz - oz) }
  const dots = mesh(mv), trace = mesh(tv), colored = g => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g }
  const cursor = new THREE.Mesh(colored(new THREE.SphereGeometry(.0048, 10, 6)), glowMat), ray = new THREE.Mesh(colored(new THREE.CylinderGeometry(.0008, .0013, 1, 6, 1, true)), glowMat); slate.add(cursor); body.add(ray)
  const from = new THREE.Vector3(), to = new THREE.Vector3(), dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
  const S = { sleep: 0, probe: 0, sit: 0, draw: 0, tray: 0 }, gz = { yaw: 0, pitch: 0, w: 0 }, STRIDE = .6, REACH = STRIDE / 4
  const reachTo = (l, x, y, z) => {   // (as before, but the ankle is aimed for and the foot kept level on the ground)
    const hx = l.hip.position.x, hz = l.hip.position.z, out = Math.hypot(x - hx, z - hz), up = y - l.hip.position.y, yaw = Math.atan2(x - hx, z - hz)
    const D = Math.min(A + B - 1e-3, Math.max(Math.abs(A - B) + 1e-3, Math.hypot(out, up))), b = Math.acos(Math.max(-1, Math.min(1, (D * D - A * A - B * B) / (2 * A * B)))), a = Math.atan2(-out, -up) - Math.atan2(B * Math.sin(b), A + B * Math.cos(b))
    l.hip.rotation.set(0, yaw, 0); l.th.rotation.set(a, 0, 0); l.sh.rotation.set(b, 0, 0); l.ft.rotation.set(-a - b - body.rotation.x, 0, 0); l.short = Math.hypot(out, up) - (A + B - 1e-3)
  }
  const robot = { root, light, eye, hand, legs, N, extra: [ray], ringColor: col, update(t, dt, p = { act: 'demo', walk: 1 }) {
    const walk = p.act === 'demo' ? 1 : p.walk, w = p.stride !== undefined ? p.stride / STRIDE * Math.PI * 2 : t * 3 * 1.6 / STRIDE * .4
    { let ty = 0, tp = 0; if (p.look) { const [x, y, z] = p.look; ty = Math.max(-.62, Math.min(.62, Math.atan2(x, z))); tp = Math.max(-.4, Math.min(.5, Math.atan2(.59 - y, Math.max(Math.hypot(x, z), .2)))) } const k = Math.min(1, dt * 3); gz.yaw += (ty - gz.yaw) * k; gz.pitch += (tp - gz.pitch) * k; gz.w += ((p.look ? 1 : 0) - gz.w) * Math.min(1, dt * 3) }
    S.sleep += ((p.act === 'sleep' ? 1 : 0) - S.sleep) * Math.min(1, dt * 1.5); S.sit += ((p.act === 'sit' ? 1 : 0) - S.sit) * Math.min(1, dt * 1.2)
    const pr = p.probe ?? -1; S.probe += ((pr >= 0 ? 1 : 0) - S.probe) * Math.min(1, dt * 4)
    // new: trying the footing, the whole cradle shifts back and down over the planted feet (the box alone used to slide on the hips)
    const back = -.05 * S.probe; body.position.set(0, -S.sleep * .22 - S.sit * (1 - S.sleep) * .17 - S.probe * .03, back)
    const out = pr >= 0 ? sm(.2, .45, pr) * (1 - sm(.8, 1, pr)) : 0, up = pr >= 0 ? sm(.2, .35, pr) * (1 - sm(.45, .7, pr)) : 0
    for (const l of legs) {
      const u = ((w / (Math.PI * 2) + [0, .5, .5, 0][l.i]) % 1 + 1) % 1; let f = u < .5 ? REACH * (1 - 4 * u) : -REACH + 2 * REACH * sm(.5, 1, u), lift = u < .5 ? 0 : Math.sin((u - .5) * 2 * Math.PI)
      f *= walk; lift *= Math.min(1, walk * 1.5); if (l.i === 1) { f = f * (1 - S.probe) + .17 * out; lift = lift * (1 - S.probe) + up }
      const ox = Math.sin(Math.atan2(l.sx, l.sz)), oz = Math.cos(Math.atan2(l.sx, l.sz)), sp = 1 + .15 * Math.max(S.sleep, S.sit)
      reachTo(l, l.hip.position.x + ox * X.out * sp, H - body.position.y + lift * .09, l.hip.position.z + oz * X.out * sp + f - back)
    }
    top.position.set(0, X.hip + Math.abs(Math.sin(w * 2)) * .008 * walk, 0)
    let rx = Math.sin(t * .6) * .04 * (1 - walk * .7) + (p.act === 'think' ? -.25 : 0) + S.probe * .2, ry = gz.yaw * gz.w * (1 - S.sleep); const tb = talkBeat(p, 1.1); rx += tb.cue * .07 + tb.nod * .1 + gz.pitch * .5 * gz.w * (1 - S.sleep)
    const think = Math.min(1, .5 + .5 * Math.sin(t * (p.act === 'think' ? 3.2 : 1.6)) + (tb.cue + tb.nod) * .6)
    col.setHSL(.5 - think * .05, .85, (.55 + .25 * think) * (1 - S.sleep * .75)); ring.scale.setScalar(.95 + .08 * think)
    dot.position.x = Math.sin(t * .7) * .05 * (1 - gz.w) + Math.max(-.06, Math.min(.06, gz.yaw * .12)) * gz.w; dot.position.y = dotAt.y
    const drawing = p.task === 'study-draw' && p.act === 'work' && walk < .03, holding = !drawing && hand.children.some(c => c.visible)
    S.draw = drawing ? S.draw + (1 - S.draw) * Math.min(1, dt * 2.5) : 0; S.tray = holding ? S.tray + (1 - S.tray) * Math.min(1, dt * 4) : 0
    // new: the slate is also the tray a stone or a coconut rides on (it used to float before the face)
    slate.visible = drawing || holding; dots.visible = trace.visible = cursor.visible = ray.visible = drawing
    if (holding) slate.rotation.x = -.8 * (1 - S.tray) - .06 * S.tray
    if (drawing) {
      const el = p.elapsed ?? t, cyc = ((el % 14) + 14) % 14, ph = Math.min(5, cyc / 1.9), i = Math.min(4, Math.floor(ph)), f = sm(.15, .85, ph - i), [ax, az] = MARKS[i], [bx, bz] = MARKS[i + 1]
      cursor.position.set(ax + (bx - ax) * f, .012, az + (bz - az) * f); dots.geometry.setDrawRange(0, Math.min(6, Math.floor(ph) + 1) * 24); trace.geometry.setDrawRange(0, Math.min(5, Math.floor(ph)) * 6)
      slate.rotation.x = -.8 * (1 - S.draw) + .14 * S.draw; rx += (.16 + .014 * Math.sin(el * 1.4)) * S.draw; ry += cursor.position.x * .32 * S.draw; dot.position.x += cursor.position.x * .16 * S.draw; dot.position.y -= .018 * S.draw
    }
    top.rotation.set(Math.max(-.30, Math.min(.27, rx)), ry, 0)   // new: held to what the ball under the box can turn
    if (drawing) { top.updateMatrix(); slate.updateMatrix(); from.set(dot.position.x, dot.position.y, .234).applyMatrix4(top.matrix); to.copy(cursor.position).applyMatrix4(slate.matrix); dir.subVectors(to, from); ray.position.copy(from).add(to).multiplyScalar(.5); ray.scale.set(1, dir.length(), 1); ray.quaternion.setFromUnitVectors(UP, dir.normalize()) }
    light.visible = (p.night ?? 0) > .4 && p.act !== 'sleep'
  } }
  return robot
}
