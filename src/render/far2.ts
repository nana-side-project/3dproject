// ?film=1: the island's fires and lamps from far off (live/sky2.ts: the whole island from offshore). A flame is less than a
// pixel there and was simply not in the picture; so is the smoke, which near by is drawn for as high as one sits. One mesh of
// cards for all of it: a small warm point for each light that burns, never smaller than the eye would see a light by night,
// and over a fire a thin smoke that climbs over the crowns and leans away with the wind. Both come in with the distance:
// close by, the fire and the lamps are as they were (robots/fire2.ts). Only what burns is shown.
import * as THREE from 'three';
import { mat, U } from './common';
import { F2U } from './fire2-light';
import { look2Own } from './light2';

const PUFFS = 26, N = 6, FROM = 70, FULL = 170;   // (m from the lens)
const VS = /* glsl */ `
attribute vec4 aWhat;   // (0 light, 1 smoke; its number; two chances)
uniform vec4 uAt[${N}]; uniform vec3 uCol[${N}]; uniform vec4 uSmokeAt; uniform vec3 uSmokeC; uniform float uT; uniform float uPx;
varying vec2 vP; varying vec4 vC; varying float vS;
void main(){
  vP = position.xy; vS = aWhat.x; vec3 w; vC = vec4(0.0);
  if (aWhat.x < 0.5) {
    int i = int(aWhat.y + 0.5); vec4 A = uAt[i]; vec3 to = uCamPos - A.xyz; float d = max(length(to), 1.0); vec3 v = to / d, r = normalize(vec3(v.z, 0.0, -v.x)), u = cross(v, r);
    float s = max(0.9, d * uPx * (i == 0 ? 11.0 : i == 1 ? 6.0 : 4.0)); w = A.xyz + v * min(45.0, d * 0.1) + (r * position.x + u * position.y) * s;
    // (drawn before the crowns that stand between: a lamp among trees comes through their gaps, less of it and unsteady)
    vC = vec4(uCol[i], A.w * (0.78 + 0.22 * sin(uT * (1.1 + 0.3 * aWhat.z) + aWhat.w * 6.28) * sin(uT * 0.47 + aWhat.z * 5.0)) * smoothstep(${FROM}.0, ${FULL}.0, d));
  } else {
    float a = fract(uT * 0.017 + aWhat.y / ${PUFFS}.0), k = clamp(uWind.z / 7.0, 0.05, 1.0); vec2 wd = uWind.xy / max(length(uWind.xy), 1e-3);
    float y = 1.2 + 34.0 * (1.0 - exp(-a * 2.1)) * mix(1.0, 0.62, k), run = (6.0 + 46.0 * k) * a * a + 1.5 * sin(a * 7.0 + aWhat.z * 2.0 + uT * 0.11) * a;
    vec3 c = uSmokeAt.xyz + vec3(wd.x * run, y, wd.y * run) + vec3(cos(aWhat.z * 6.28), 0.0, sin(aWhat.z * 6.28)) * 1.5 * a; vec3 to = uCamPos - c; float d = max(length(to), 1.0); vec3 v = to / d, r = normalize(vec3(v.z, 0.0, -v.x)), u = cross(v, r);
    float an = aWhat.w * 6.28 + a * 2.0, s = mix(0.7, 6.5, sqrt(a)); vec2 q = mat2(cos(an), sin(an), -sin(an), cos(an)) * position.xy; w = c + (r * q.x + u * q.y) * s; vP = position.xy;
    vC = vec4(uSmokeC, uSmokeAt.w * smoothstep(0.0, 0.06, a) * pow(1.0 - a, 1.25) * 0.20 * smoothstep(${FROM}.0, ${FULL}.0, d));
  }
  gl_Position = vC.a > 0.001 ? projectionMatrix * viewMatrix * vec4(w, 1.0) : vec4(0.0, 0.0, 2.0, 1.0);
}`;
const FS = /* glsl */ `
varying vec2 vP; varying vec4 vC; varying float vS;
void main(){
  float r = length(vP), g = max(1.0 - r, 0.0), core = smoothstep(0.30, 0.08, r);
  vec4 lamp = vec4(vC.rgb * (core * 1.15 + g * g * g * 0.55) + vec3(0.35, 0.28, 0.16) * core, core * 0.85) * vC.a;
  vec4 smoke = vec4(vC.rgb, 1.0) * (vC.a * smoothstep(1.0, 0.1, r));
  vec4 c = vS < 0.5 ? lamp : smoke; if (c.a + c.r < 0.002) discard; gl_FragColor = c;
}`;

export interface Far2 { mesh: THREE.Mesh; update(camera: THREE.PerspectiveCamera, high: number): void }
export function makeFar2(group: THREE.Object3D): Far2 {
  const p: number[] = [], w: number[] = [], ix: number[] = [], h = (i: number, k: number) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); };
  const quad = (kind: number, n: number) => { const b = p.length / 3; p.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0); for (let i = 0; i < 4; i++) w.push(kind, n, h(n, 1), h(n, 2)); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let i = 0; i < PUFFS; i++) quad(1, i); for (let i = 0; i < N; i++) quad(0, i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aWhat', new THREE.Float32BufferAttribute(w, 4)); g.setIndex(ix);
  const at = Array.from({ length: N }, () => new THREE.Vector4()), col = Array.from({ length: N }, () => new THREE.Vector3()), smokeAt = new THREE.Vector4(), smokeC = new THREE.Vector3(), uT = { value: 0 }, uPx = { value: 0.001 };
  const m = mat(VS, FS, { uniforms: { uAt: { value: at }, uCol: { value: col }, uSmokeAt: { value: smokeAt }, uSmokeC: { value: smokeC }, uT, uPx }, opts: { name: 'far2', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } });
  m.userData.overSea = true; look2Own.add(m); const mesh = new THREE.Mesh(g, m); mesh.name = 'far2'; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.raycast = () => {}; mesh.userData.decor = true; mesh.visible = false; group.add(mesh);
  let burn = 0, last = -1;
  return { mesh, update(camera, high) {
    const F = F2U.uF2.value, L = F2U.uF2L.value, night = U.uNight.value as number, dark = Math.min(1, 0.12 + 1.4 * night), t = U.uTime.value as number, dt = last < 0 ? 1e9 : Math.min(30, Math.max(0, t - last)); last = t; uT.value = t % 3600;
    at[0].set(F.x, F.y + 0.2, F.z, Math.min(1, F.w * 1.4) * dark); col[0].set(1.0, 0.45, 0.13); at[1].set(L.x, L.y, L.z, Math.min(1, L.w) * dark); col[1].set(1.0, 0.62, 0.26);
    const l = U.uLights.value as THREE.Vector4[], c = U.uLightC.value as THREE.Vector3[]; for (let i = 0; i < N - 2; i++) if (l[i]) { at[i + 2].set(l[i].x, l[i].y + 0.8, l[i].z, Math.min(1, l[i].w) * 0.75 * dark); col[i + 2].copy(c[i]); }
    // (it takes minutes for a fire's smoke to stand over the trees, and to be gone)
    burn += (Math.min(1, F.w * 1.6) - burn) * (dt > 1e8 ? 1 : 1 - Math.exp(-dt / 40)); smokeAt.set(F.x, F.y, F.z, burn * (1 - 0.72 * night));
    // (the sky's grey by day, warm on its sun's side as the light goes, and hardly seen by night)
    const y = (U.uAirSun.value as THREE.Vector3).y, k = Math.max(0, Math.min(1, (y + 0.12) / 0.3)), q = 0.9 * k * (1 - k); smokeC.set(0.10 + 0.50 * k + 0.9 * q, 0.11 + 0.52 * k + 0.5 * q, 0.14 + 0.54 * k + 0.2 * q);
    uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(high, 1) * Math.max(1, high / 720);
    const e = camera.position; mesh.visible = (burn > 0.02 || at.some((a) => a.w > 0.01)) && [at[0], ...at].some((a) => Math.hypot(a.x - e.x, a.z - e.z) > FROM && Math.hypot(a.x - e.x, a.z - e.z) < 4000 || burn > 0.02);
  } };
}
