// Today's octopus as its own shader lays it out (spread 1, walk 0, time 0, seed 0): in the file its arms and web have no place of their own.
import * as THREE from 'three'
import { octopusModel } from '../../../src/eco/octopus.ts'
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, V = (x, y, z) => new THREE.Vector3(x, y, z), R = s => .058 * Math.pow(1 - s, .85) + .004
function C(a, s) { const th = a * .785398 + .39, ph = a * 2.17, side = a % 2 * 2 - 1, ck = 2.2 * (.7 + .3 * Math.sin(ph)), ds = 1 / 24; let h = th; const p = V(0, 0, 0); for (let k = 0; k < 24; k++) { const u = (k + .5) * ds; if (u > s) break; h += (Math.sin(ph * 1.3 - u * 5) * .18 * u * 4 + side * ck * u * u * 1.6) * ds; const w = .98 * Math.min(ds, s - k * ds); p.x += Math.sin(h) * w; p.z += Math.cos(h) * w }
  p.y = -.06 * ss(0, .22, s) - .09 * s * s + .06 * ss(.55, 1, s) * (.6 + .4 * Math.sin(ph)); return p.add(V(Math.sin(th) * .0975, .07, .05 + Math.cos(th) * .0975)) }
const Y = V(0, 1, 0), T = (a, t) => C(a, Math.min(1, t + .02)).sub(C(a, Math.max(0, t - .02))).add(V(0, 0, 1e-5)).normalize()
function make() {
  const g = octopusModel().geometry.clone(), P = g.attributes.position, A = g.attributes
  for (let i = 0; i < P.count; i++) { const part = A.aPart.getX(i), a = A.aArm.getX(i), t = A.aT.getX(i), x = A.aCs.getX(i), y = A.aCs.getY(i); let p
    if (part === 1) { const tg = T(a, t), sd = V(0, 0, 0).crossVectors(Y, tg).normalize(), up = V(0, 0, 0).crossVectors(tg, sd).normalize(), r = R(t); p = C(a, t).addScaledVector(sd, x * 1.05 * r).addScaledVector(up, (y < 0 ? y * .55 : y * .92) * r) }
    else if (part === 3) { const b = (a + 1) % 8, S = q => V(0, 0, 0).crossVectors(Y, T(q, t)).normalize().multiplyScalar(R(t) * .6), q = Math.sin(x * Math.PI); p = C(a, t).add(S(a)).lerp(C(b, t).sub(S(b)), x); p.lerp(V(0, .06, .05), q * .35 * ss(0, .2, t)).add(V(0, .012 * q, 0)) } else continue
    P.setXYZ(i, p.x, p.y, p.z) }
  g.computeVertexNormals(); return g
}
