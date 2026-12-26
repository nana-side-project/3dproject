// Kamemaru from kamemaru.glb as a Robot of the game: { root, update(t, dt, pose), eye }. The cycles are the ones in
// creatures.ts (makeChibiTurtle 'kame'), joint for joint; what the new body needed changed is marked NEW.
import * as THREE from 'three'
const ease = (v, want, dt, rate) => v + (want - v) * Math.min(1, dt * rate)
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const hk = (key, n) => { const x = Math.sin(key * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
const talkBeat = (p, delay) => { const b = p.beat; if (!b) return { cue: 0, nod: 0 }; return { cue: b.role === 'speak' ? sm(0, .25, b.t) * (1 - sm(.45, .85, b.t)) : 0, nod: b.role === 'listen' ? sm(delay, delay + .22, b.t) * (1 - sm(delay + .32, delay + .7, b.t)) : 0 } }
const SHUT = 2.25     // rad the eyeball turns to bring the lid down
export function kameRobot(gltf, clone = false) {
  const root = new THREE.Group(), src = clone ? gltf.scene.clone(true) : gltf.scene, J = {}; root.add(src); src.traverse(o => { if (o.name[0] === 'J') J[o.name.slice(1)] = o })
  const up = new THREE.Vector3(0, 1, 0)
  // NEW: each eye is a ball in its socket; its upper back is the lid. Shutting turns it 0..1 about the eye's own side-to-side axis
  const lids = [J.EyeL, J.EyeR].map(j => ({ ball: j.children.find(o => o.isMesh), ax: new THREE.Vector3().crossVectors(up, j.position).normalize(), d: j.position.clone().normalize(), k: 0 }))
  const fx = J.FrontL.position.x, fy = J.FrontL.position.y, by = J.Body.position.y, fronts = [[J.FrontR, -1], [J.FrontL, 1]], backs = [[J.BackR, -1], [J.BackL, 1]]
  let swimK = 0, landK = 1, grazeK = 0, sleepK = 0, baskK = 0, upK = 0, blink = 3, bottomK = 0, topT = 0, restK = 0
  const gz0 = { yaw: 0, pitch: 0, w: 0 }
  return { root, J, eye: J.Eye, update(t, dt, p = { act: 'demo', walk: 1 }) {
    const act = p.act, wet = !!p.wet, walk = act === 'demo' ? .5 : Math.min(1, p.walk || 0), g14 = p.stride !== undefined ? p.stride * 2 * Math.PI : t * 1.4
    { let ty = 0, tp = 0; if (p.look) { const [x, y, z] = p.look, h = Math.hypot(x, z); ty = Math.max(-.9, Math.min(.9, Math.atan2(x, z))); tp = Math.max(-.4, Math.min(.6, Math.atan2(.2 - y, Math.max(h, .2)))) } const k = Math.min(1, dt * 2.5); gz0.yaw += (ty - gz0.yaw) * k; gz0.pitch += (tp - gz0.pitch) * k; gz0.w += ((p.look ? 1 : 0) - gz0.w) * Math.min(1, dt * 3) }
    const el = p.elapsed ?? t, gz = act === 'graze' && p.elapsed !== undefined ? (() => { let t0 = 0
      for (let i = 0; i < 400; i++) { const n = 2 + Math.floor(hk(p.key ?? 0, i) * 3), dur = 2.2 + n * .7, tc = el - t0
        if (tc < dur) { const yaw = (hk(p.key ?? 0, i + 90) - .5) * .7, prev = i ? (hk(p.key ?? 0, i + 89) - .5) * .7 : 0
          return { down: sm(.6, 1.2, tc) * (1 - sm(dur - 1, dur - .6, tc)), bite: tc > 1.2 && tc < 1.2 + n * .7 ? Math.pow(Math.max(0, Math.sin(((tc - 1.2) % .7) / .7 * Math.PI)), 3) : 0, yaw: prev + (yaw - prev) * sm(0, .6, tc), swallow: sm(dur - 1, dur - .7, tc) * (1 - sm(dur - .2, dur, tc)) } } t0 += dur }
      return { down: 1, bite: 0, yaw: 0, swallow: 0 } })() : null
    topT = act === 'breathe' && (p.bottom ?? 1) < .06 ? topT + dt : 0; const puff = sm(0, .35, topT) * (1 - sm(1.8, 2.4, topT))
    landK = ease(landK, wet ? 0 : 1, dt, 2); swimK = ease(swimK, wet && (act === 'swim' || act === 'walk') ? 1 : 0, dt, 1.5); grazeK = ease(grazeK, act === 'graze' ? 1 : 0, dt, 1.5); sleepK = ease(sleepK, act === 'sleep' ? 1 : 0, dt, 1); baskK = ease(baskK, act === 'bask' ? 1 : 0, dt, 1)
    restK = ease(restK, act === 'sit' && !wet ? 1 : 0, dt, .8); upK = ease(upK, act === 'breathe' || (wet && (act === 'float' || act === 'idle' || act === 'look' || act === 'sit')) ? 1 : 0, dt, 1.5)
    const beat = t * 1.6, stroke = Math.sin(beat), heave = Math.sin(g14) * walk * landK; bottomK = ease(bottomK, (p.bottom ?? 0) * (1 - swimK), dt, 2)
    // NEW: the flippers are a third longer and droop to their tips, so ashore they are laid down .15 -> .05 (they also leave the body lower) and on the bottom .30 -> .16
    // NEW: ashore they press down on the push (while the shell lifts) and swing forward clear of the sand; it was the other way about
    fronts.forEach(([f, s]) => f.rotation.set(swimK * Math.cos(beat) * .3, s * (landK * heave * .5 + sleepK * .5 + restK * .35), s * (-swimK * stroke * (stroke < 0 ? .44 : .6) + landK * (-.05 - heave * .2) - grazeK * .2 * (1 - bottomK) + baskK * .1 - bottomK * .16)))
    // NEW: on the upstroke the shoulder slides out and down from under the rim, so the flipper lifts beside the shell and not through it
    { const u = sm(0, .22, swimK * Math.max(0, -stroke) * .44); fronts.forEach(([f, s]) => { f.position.x = s * (fx + .045 * u); f.position.y = fy - .022 * u }) }
    backs.forEach(([f, s], i) => f.rotation.set(landK * Math.max(0, Math.sin(g14 + i * Math.PI)) * .3 * walk, s * Math.sin(t * .7 + i) * .15 * swimK, -s * bottomK * .3))
    // NEW: .12 -> .108, so the belly plates rest on the sand
    J.Body.position.y = by + landK * (.108 - restK * .02 + Math.max(0, heave) * .04) + (1 - landK) * swimK * stroke * .012
    J.Body.rotation.x = -Math.max(0, heave) * .06 + swimK * Math.sin(beat - 1) * .04 - upK * .3 + grazeK * .18
    const tug = grazeK * Math.pow(Math.max(0, Math.sin(t * 2.4)), 4), n = J.Neck.rotation
    n.x = -upK * .3 + grazeK * (gz ? .12 + .45 * gz.down + .18 * gz.bite - .12 * gz.swallow : .5 + tug * .2) + sleepK * .25 + baskK * .3 - landK * .15 * (1 - baskK) - puff * .3
    n.y = Math.sin(t * .3) * .35 * (1 - sleepK) * (1 - grazeK) + (gz ? gz.yaw * grazeK : 0); J.Head.rotation.z = Math.sin(t * .45) * .08 * (1 - sleepK)
    { const b = talkBeat(p, 1.3); n.x += -restK * .12 - b.cue * .1 + b.nod * .2 }
    { const w = gz0.w * (1 - sleepK) * (1 - grazeK * .7); n.y += (gz0.yaw - n.y) * w; n.x += gz0.pitch * .6 * w }
    J.Sprout.rotation.x = Math.sin(t * 1.3) * .15 * (wet ? 1 : .25) - swimK * .5      // NEW: it bends from its foot on the shell, not about the middle of its stem
    if ((blink -= dt) < 0) blink = 3 + Math.random() * 3
    const shut = sleepK > .5 || baskK > .5 || blink < .15 ? 1 : 0; for (const e of lids) { e.k = ease(e.k, shut, dt, shut && blink > .15 ? 6 : 22); e.ball.position.copy(e.d).multiplyScalar(-.003 * e.k); e.ball.quaternion.setFromAxisAngle(e.ax, e.k * SHUT) }
  } }
}
