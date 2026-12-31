// Prints in the sand, look 2 (render/look.ts): a shallow, soft hollow where each foot of a drawn body has stood, filling in again
// within a few minutes, at once where the sea runs over it and soon in the rain. The look only: read off the drawn feet
// (acting/index.ts), told to nobody. One draw of small flat patches, the oldest given up for the newest; nothing on leaves, floors
// or under water.
import * as THREE from 'three';
import { mat, U } from '../render/common';
import { quietly } from '../render/model-file';
import type { Body } from './acting/rig';
import type { Id } from './acting/types';

const N = 420, LIFE = 260;   // (how many at once; how long one lasts in still, dry sand, s)
/** Half length and half width of the hollow (m), and how deep it reads: a round foot of a machine, a paw, a flipper's scrape. */
const FOOT: Record<Id, readonly [number, number, number]> = { dot: [0.105, 0.066, 0.62], lantern: [0.052, 0.052, 0.66], rakko: [0.070, 0.056, 0.48], kame: [0.135, 0.055, 0.42] };
const VS = /* glsl */ `attribute vec2 aP; varying vec2 vQ; varying float vK; varying vec2 vS; varying vec3 vWp; void main(){ vQ = position.xz;
  vec4 w = instanceMatrix * vec4(position, 1.0); float t = (uTime - aP.x) / ${LIFE.toFixed(1)}; vWp = w.xyz;
  vK = aP.y * smoothstep(0.0, 0.0015, t) * (1.0 - smoothstep(0.25, 1.0, t)) * smoothstep(uSeaH + 0.05, uSeaH + 0.30, w.y) * (1.0 - smoothstep(20.0, 34.0, distance(w.xyz, uCamPos)));
  // (the sun's way across the hollow, in its own turn: the wall toward it lies in shade, the one beyond it catches the light)
  vec2 L = uAirSun.y > 0.0 ? uAirSun.xz : uAirMoon.xz; vec2 a = normalize(instanceMatrix[0].xz), b = normalize(instanceMatrix[2].xz); vS = vec2(dot(L, a), dot(L, b));
  gl_Position = projectionMatrix * viewMatrix * w; if (vK <= 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FS = /* glsl */ `varying vec2 vQ; varying float vK; varying vec2 vS; varying vec3 vWp; void main(){
  vec2 q = vQ * 1.28; q += (vec2(vn2(vWp.xz * 46.0), vn2(vWp.zx * 46.0 + 9.0)) - 0.5) * 0.22; float r = length(q);
  // (a hollow with a rim pushed up round it: its slope along the light, and the dark of its floor)
  float in_ = 1.0 - smoothstep(0.55, 0.98, r), wall = smoothstep(0.42, 0.86, r) * (1.0 - smoothstep(0.92, 1.06, r)), rim = smoothstep(0.92, 1.05, r) * (1.0 - smoothstep(1.06, 1.26, r)), s = dot(q / max(r, 1e-3), vS);
  float dark = in_ * 0.26 + wall * (0.20 + 0.55 * max(s, 0.0)) + rim * 0.30 * max(-s, 0.0); gl_FragColor = vec4(0.16, 0.12, 0.095, clamp(dark * vK, 0.0, 0.8) * mix(1.0, 0.45, uNight)); }`;

let mesh: THREE.InstancedMesh | null = null, born: THREE.InstancedBufferAttribute, next = 0, sandAt: ((x: number, z: number) => number) | null = null;
const last = new Map<THREE.Object3D, THREE.Vector3>(), p = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), y = new THREE.Quaternion(), s = new THREE.Vector3(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
/** For an island: the group it hangs in, and how sandy the ground is at a place (0..1). */
export function prints2On(group: THREE.Group, sand: (x: number, z: number) => number) {
  sandAt = sand; last.clear(); next = 0;
  quietly(() => {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); born = new THREE.InstancedBufferAttribute(new Float32Array(N * 2).fill(-1e6), 2); born.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', born);
    const k = mat(VS, FS, { uniforms: {} }); Object.assign(k, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); k.name = 'prints2';
    mesh = new THREE.InstancedMesh(g, k, N); mesh.name = 'prints2'; mesh.count = 0; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.decor = true; group.add(mesh);
  });
}
/** Each time a body has been drawn: a print where a foot has come down, a good part of a step from its last one. */
export function prints2(id: Id, body: Body, ground: (x: number, z: number) => number, head: number, still: boolean) {
  if (!mesh || !sandAt) return; const F = FOOT[id], now = U.uTime.value as number;
  for (const l of body.legs) {
    l.mark.getWorldPosition(p); const g = ground(p.x, p.z); if (p.y - g > 0.03) continue;
    const was = last.get(l.mark), d = was ? Math.hypot(p.x - was.x, p.z - was.z) : 9; if (!was) { last.set(l.mark, p.clone()); continue; }
    if (d < F[0] * 1.7) continue; was.copy(p); if (still || d > 1.5) continue;   // (set down somewhere else at a cut: no print of that)
    const k = Math.min(1, Math.max(0, (sandAt(p.x, p.z) - 0.35) / 0.4)); if (k <= 0 || g < 0.12) continue;
    const e = 0.08; n.set(ground(p.x - e, p.z) - ground(p.x + e, p.z), 2 * e, ground(p.x, p.z - e) - ground(p.x, p.z + e)); if (Math.max(Math.abs(n.x), Math.abs(n.z)) > e) continue; n.normalize();   // (a floor's edge, a step)
    q.setFromUnitVectors(UP, n).multiply(y.setFromAxisAngle(UP, head)); mesh.setMatrixAt(next, m.compose(s.set(p.x, g + 0.004, p.z), q, n.set(F[1] * 1.28, 1, F[0] * 1.28))); born.setXY(next, now, F[2] * k * (1 - 0.5 * Math.min(1, U.uRain.value as number)));
    for (const [a, w] of [[mesh.instanceMatrix, 16], [born, 2]] as const) { a.addUpdateRange(next * w, w); a.needsUpdate = true; }
    next = (next + 1) % N; mesh.count = Math.min(N, Math.max(mesh.count, next || N));
  }
}
