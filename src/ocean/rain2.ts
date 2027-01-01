// Rain past the lens on the residents' island, look 2 (render/look.ts): streaks as a camera sees them — soft across,
// longer the harder they are blown, as pale as the sky behind them and not brighter —, one draw for all. Drawn after the
// sea (topScene), so what falls between the eye and the water is in front of it. How much rain it is, which way the wind
// takes it and how it falls are as before (uRain, uWind, uCurrent: ocean/air.ts rain); the far rain is the air's own
// grey (render/sky2.ts s2Haze). Nothing here draws from the world's Math.random.
import * as THREE from 'three';
import { mat } from '../render/common';

export const DROPS2 = 4200;
/** What was made, for one who keeps a place dry (?play=1: play/dry.ts). */
export const rain2Made: THREE.Mesh[] = [];
export function makeRain2() {
  const p = new Float32Array(DROPS2 * 12), e = new Float32Array(DROPS2 * 8), ix = new Uint16Array(DROPS2 * 6); let s = 0x7261696e;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < DROPS2; i++) {
    const x = rnd(), y = rnd(), z = rnd(), v = i * 4;
    for (let k = 0; k < 4; k++) { p.set([x, y, z], (v + k) * 3); e.set([k & 1 ? 1 : -1, k >> 1], (v + k) * 2); }
    ix.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.Mesh(g, mat(
    `attribute vec2 aE; uniform float uPxA; varying vec2 vE; varying float vA; varying vec3 vD;
     void main(){
       float B = 24.0, own = hash2(position.xz * 57.0), size = 0.6 + 0.8 * hash2(position.zy * 91.0);
       vec3 fall = vec3(uCurrent.x * 1.5 + uWind.x * uWind.z * 0.7, -7.5 - 2.5 * size, uCurrent.y * 1.5 + uWind.y * uWind.z * 0.7);
       vec3 wp = uCamPos + mod(position * B + fall * uTime - uCamPos + B * 0.5, B) - B * 0.5;
       vec3 v = wp - uCamPos; float d = length(v); vec3 along = normalize(fall), side = normalize(cross(along, v / max(d, 1e-3)) + 1e-5);
       float w = 0.0016 * size, wide = max(w, d * uPxA * 0.75);   // (never thinner than a pixel and a half: fainter instead, or it would flicker)
       vA = step(own, uS2Air.y) * (0.30 + 0.70 * w / wide) * smoothstep(0.6, 2.2, d) * (1.0 - smoothstep(7.5, 12.0, d));
       wp += side * aE.x * wide - along * aE.y * (0.16 + 0.018 * length(fall)) * size;
       vE = aE; vD = v; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
       if (vA < 0.004 || wp.y < uSeaH) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
     }`,
    `varying vec2 vE; varying float vA; varying vec3 vD;
     void main(){
       // (a drop holds the sky upside down: it is as bright as the sky a little over it, whatever is behind)
       vec3 d = normalize(vD); vec3 c = skyAir(normalize(vec3(d.x, abs(d.y) * 0.4 + 0.35, d.z)), -1.0) * (1.10 + uFlash * 0.8) + lamp(vec3(0.5), uCamPos + vD, vec3(0.0, 1.0, 0.0)) * 0.5;
       float a = vA * (1.0 - vE.x * vE.x) * smoothstep(0.0, 0.25, vE.y) * (1.0 - smoothstep(0.55, 1.0, vE.y)) * 0.72;
       gl_FragColor = vec4(c, a);
     }`,
    { uniforms: { uPxA: { value: 0.001 } }, opts: { transparent: true, depthWrite: false, side: THREE.DoubleSide } }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 5; rain2Made.push(m); return m;
}
