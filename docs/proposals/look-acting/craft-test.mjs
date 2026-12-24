// Checks the snippets of craft.md and times them. Run: node craft-test.mjs   (about two seconds)
import { createRequire } from 'module'
const THREE = await import('REPO/node_modules/three/build/three.module.js')
const real = Math.random; let draws = 0; Math.random = () => { draws++; return real() }
const hk = (k, n) => { const x = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
const n1 = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return (hk(s, i) + (hk(s, i + 1) - hk(s, i)) * u) * 2 - 1 }
const spring = (s, goal, half, dt) => { const y = 2 * .6931472 / half, j0 = s.x - goal, j1 = s.v + j0 * y, e = Math.exp(-y * dt); s.x = e * (j0 + j1 * dt) + goal; s.v = e * (s.v - j1 * y * dt); return s.x }
const bouncy = (s, goal, f, z, dt) => { const w = 6.2831853 * f, wd = w * Math.sqrt(1 - z * z), a = s.x - goal, b = (s.v + z * w * a) / wd, e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), q = Math.sin(wd * dt), x = e * (a * c + b * q); s.v = -z * w * x + e * wd * (b * c - a * q); s.x = goal + x; return s.x }
// two bones as they really are in the files: any rest offsets, a pole, no trigonometric special cases
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qf = new THREE.Quaternion(), m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3()
const frame = (q, dir, pole) => { Y.copy(dir).normalize(); X.crossVectors(Y, pole).normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(m.makeBasis(X, Y, Z)) }
export function twoBone(up, lo, rest, target, pole) { // target, pole in the frame of up.parent; rest = { a, b, qa, qb }: bone vectors and their inverse rest frames
  const la = rest.a.length(), lb = rest.b.length(); D.subVectors(target, up.position)
  const want = D.length(), full = la + lb, soft = .06 * full, h = full - soft
  let d = want > h ? h + soft * (1 - Math.exp(-(want - h) / soft)) : want; d = Math.max(Math.abs(la - lb) + 1e-3, Math.min(full - 1e-3, d))
  D.normalize(); const x = (la * la - lb * lb + d * d) / (2 * d), r = Math.sqrt(Math.max(0, la * la - x * x))
  P.copy(pole).addScaledVector(D, -pole.dot(D)).normalize()
  M.copy(D).multiplyScalar(x).addScaledVector(P, r)         // the knee, from the hip
  frame(qf, M, P); q0.copy(qf).multiply(rest.qa); up.quaternion.copy(q0)
  B.copy(D).multiplyScalar(d).sub(M); frame(qf, B, P); q1.copy(qf).multiply(rest.qb); lo.quaternion.copy(q0).invert().multiply(q1)
  return want - d
}
const restOf = (a, b, pole) => ({ a, b, qa: frame(new THREE.Quaternion(), a, pole).clone().invert(), qb: frame(new THREE.Quaternion(), b, pole).clone().invert() })
// ---- the sample Dot's left leg: hip .074 0 0, thigh .011 -.092 .043, shin .003 -.108 .003
const hip = new THREE.Object3D(), th = new THREE.Object3D(), sh = new THREE.Object3D(), ft = new THREE.Object3D(); th.position.set(.074, 0, 0); sh.position.set(.011, -.092, .043); ft.position.set(.003, -.108, .003); hip.add(th); th.add(sh); sh.add(ft)
const rest = restOf(sh.position.clone(), ft.position.clone(), new THREE.Vector3(0, 0, 1)), pole = new THREE.Vector3(0, 0, 1), T = new THREE.Vector3(), W = new THREE.Vector3()
let worst = 0, over = 0; draws = 0
for (let i = 0; i < 2000; i++) { T.set(.074 + .05 * n1(i * .37, 1), -.165 + .02 * n1(i * .51, 2), .07 * n1(i * .29, 3)); const s = twoBone(th, sh, rest, T, pole); hip.updateMatrixWorld(true); ft.getWorldPosition(W); if (s < 1e-6) worst = Math.max(worst, W.distanceTo(T)); else over = Math.max(over, s) }
console.log('leg length', (rest.a.length() + rest.b.length()).toFixed(4), 'worst miss inside reach', worst.toExponential(1), 'm; worst softened', over.toFixed(4), 'm; draws', draws)
// ---- springs: the same after one second at 60, 30 and 7 steps
for (const n of [60, 30, 7]) { const a = { x: 0, v: 0 }, b = { x: 0, v: 0 }; let pk = 0; for (let i = 0; i < n; i++) { spring(a, 1, .1, .25 / n); } for (let i = 0; i < n; i++) { bouncy(b, 1, 2.2, .45, .5 / n); pk = Math.max(pk, b.x) } console.log(n, 'steps: spring', a.x.toFixed(6), 'bouncy', b.x.toFixed(6), 'peak', pk.toFixed(3)) }
// ---- how far a leg can sweep
for (const [n, L, hh] of [['dot', .208, .19], ['dot .97 straight', .208, .202 * .97]]) console.log(n, 'half sweep', Math.sqrt(L * L - hh * hh).toFixed(3))
// ---- cost
const N = 200000, time = (name, f) => { for (let i = 0; i < 20000; i++) f(i); const t = performance.now(); for (let i = 0; i < N; i++) f(i); console.log(name.padEnd(26), ((performance.now() - t) / N * 1000).toFixed(3), 'us') }
const s = { x: 0, v: 0 }; let sink = 0
time('spring', i => { sink += spring(s, i & 1, .1, .0167) }); time('bouncy', i => { sink += bouncy(s, i & 1, 2, .5, .0167) }); time('noise', i => { sink += n1(i * .01, 3) }); time('two-bone', i => { T.set(.074, -.165, .05 * Math.sin(i)); sink += twoBone(th, sh, rest, T, pole) })
const root = new THREE.Group(); let at = root; for (let i = 0; i < 30; i++) { const o = new THREE.Object3D(); (i % 5 ? at : root).add(o); at = o } time('matrices of 30 parts', i => { root.updateMatrixWorld(true) })
console.log('draws for one new Object3D', (() => { draws = 0; new THREE.Object3D(); return draws })(), 'Mesh+geometry+material', (() => { draws = 0; new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); return draws })(), 'vectors, quaternions', (() => { draws = 0; new THREE.Quaternion(); new THREE.Vector3(); return draws })(), sink > 1e99)
for (const f of [70, 50]) console.log('fov', f, [5, 10, 15, 20].map(d => d + 'm ' + (1080 / (2 * Math.tan(f * Math.PI / 360) * d)).toFixed(0) + 'px/m').join('  '))
// ---- over-long reach: how it eases to straight
for (const y of [-.18, -.195, -.205, -.215, -.24]) { const s = twoBone(th, sh, rest, T.set(.074, y, 0), pole); console.log('asked', (-y).toFixed(3), 'short by', s.toFixed(4), 'knee', (2 * Math.acos(Math.min(1, Math.abs(sh.quaternion.w))) * 57.3).toFixed(0) + ' deg from rest') }
// ---- slip of the bearing foot today, straight walk: Dot (models.ts:137,159). A leg bears while it swings back with its knee straight
{ const foot = p => { const a = Math.sin(p) * .35, b = Math.max(0, -Math.cos(p)) * .55; return -(.16 * Math.sin(a) + .14 * Math.sin(a + b)) }, back = foot(-Math.PI / 2) - foot(Math.PI / 2)
  console.log('Dot today: the bearing foot goes back', (back * 100).toFixed(1), 'cm while the body goes 45 cm: it slides', (45 - back * 100).toFixed(1), 'cm') }
// ---- the planter of craft.md: straight, then turning on the way, then on the spot
export class Foot { constructor(home, phase, o) { this.home = home; this.ph = phase; this.o = o; this.at = new THREE.Vector3(); this.from = new THREE.Vector3(); this.down = false; this.ok = false }
  step(cyc, root, dir, ground) { const u = ((cyc + this.ph) % 1 + 1) % 1, { duty, len, lift } = this.o, c = Math.cos(dir), s = Math.sin(dir), hx = root.x + this.home.x * c + this.home.z * s, hz = root.z - this.home.x * s + this.home.z * c
    if (!this.ok) { this.ok = true; this.down = true; this.at.set(hx, ground(hx, hz), hz) }
    if (u < duty) { if (!this.down) { this.down = true; this.at.set(this.tx, ground(this.tx, this.tz), this.tz) } this.lift = 0; return this.at }
    if (this.down) { this.down = false; this.from.copy(this.at) }
    const v = (u - duty) / (1 - duty), e = v * v * (3 - 2 * v), ahead = len * (1 - u) + len * duty / 2; this.tx = hx + s * ahead; this.tz = hz + c * ahead
    this.at.set(this.from.x + (this.tx - this.from.x) * e, 0, this.from.z + (this.tz - this.from.z) * e); const g = ground(this.at.x, this.at.z); this.at.y = Math.max(g, this.from.y + (g - this.from.y) * e) + lift * Math.sin(Math.PI * v); return this.at } }
{ const o = { duty: .55, len: .46, lift: .035 }, F = [new Foot({ x: .074, z: 0 }, 0, o), new Foot({ x: -.074, z: 0 }, .5, o)], P = { x: 0, z: 0 }; let dir = 0, st = 0, slip = 0, far = 0; const last = [null, null]
  for (let i = 0; i < 60 * 20; i++) { const dt = 1 / 60, turn = i > 400 && i < 900 ? .9 : 0, v = i < 700 ? .6 : 0; dir += turn * dt; P.x += Math.sin(dir) * v * dt; P.z += Math.cos(dir) * v * dt; st += v * dt + turn * dt * .12
    F.forEach((f, k) => { const was = f.down, a = f.step(st / o.len, P, dir, () => 0); if (was && f.down && last[k]) slip = Math.max(slip, Math.hypot(a.x - last[k].x, a.z - last[k].z)); last[k] = a.clone(); if (i > 60) { const hx = P.x + f.home.x * Math.cos(dir), hz = P.z - f.home.x * Math.sin(dir); far = Math.max(far, Math.hypot(a.x - hx, a.z - hz)) } }) }
  console.log('planter: most a bearing foot moved', slip.toExponential(1), 'm; furthest from its hip', far.toFixed(3), 'm') }
