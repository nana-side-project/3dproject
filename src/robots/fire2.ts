// The fire, look 2 (render/look.ts): how it is drawn, and what it tells the light of itself (render/fire2-light.ts).
//  - The flames, their glow in the air, the smoke, the steam of a pot and the sparks: ONE mesh of cards turned to the camera,
//    one draw, no picture. The flames are seven tongues round the middle of the ring, each with its own place, height and
//    sway, that leap, let go of their tips and sink back; melted together low down, torn apart by the rising air higher up, and
//    coloured in layers from the edge in to a pale core.
//  - The embers: a low heap of coals between the logs, one draw, glowing in the cracks and dying down over the night.
//  - The oil lamp's flame and glow: the same cards, one draw.
// All of it is a function of the island's clock (uTime) and of what the island says of its fire (fireK, what burns there, the
// hour, the rain): nothing is drawn from Math.random, nothing is kept that the island reads. Today's cones, balls and sparks
// go on as they were, only not drawn.
import * as THREE from 'three';
import { mat, U } from '../render/common';
import { AIRLIT2, look2Mat, look2Movers, look2Own, quietIds, skyE } from '../render/light2';
import { AIRLIT } from '../render/airlit';
import { F2U, F2_N } from '../render/fire2-light';
import type { Solids } from './solids';

/** The island's clock, begun again every half hour: a phone's sines go rough at large numbers. */
const FT = { value: 0 };
const TONGUES = 7, SPARKS = 22, SMOKE = 9;
const h1 = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 7.7) * 43758.5453; return s - Math.floor(s); };

const CARDS_VS = /* glsl */ `
attribute vec4 aWhat;   // (0 glow, 1 smoke, 2 flames, 3 spark; its number; two of its own chances)
uniform vec4 uBurn;     // how high the flames stand (m), how wide apart the tongues, how strong they burn, how much smoke
uniform vec4 uMore;     // how far the flames come before the middle (m), how much they lean (x, z), how much of the smoke is steam
uniform float uGlowR; uniform vec3 uSmokeCol; uniform float uFt;
varying vec2 vP; varying vec4 vK; varying vec3 vC; varying vec4 vWhat; varying vec2 vSide;
void main(){
  vec3 o = modelMatrix[3].xyz, to = uCamPos - o; float flat_ = max(length(to.xz), 1e-3);
  vec3 fw = vec3(to.x, 0.0, to.z) / flat_, right = vec3(fw.z, 0.0, -fw.x), up = vec3(0.0, 1.0, 0.0), w; float t = uFt; vWhat = aWhat;
  vP = position.xy; vK = vec4(0.0); vC = vec3(0.0); vSide = vec2(right.x, right.z);
  vec3 cr = normalize(cross(up, uCamPos - o)), cu = normalize(cross(uCamPos - o, cr));
  if (aWhat.x < 0.5) {   // the glow in the air about the flames
    w = o + vec3(0.0, uBurn.x * 0.42, 0.0) + (cr * position.x + cu * position.y) * uGlowR; vK.x = uBurn.z;
  } else if (aWhat.x < 1.5) {   // a puff of smoke, or of steam: up, wider and thinner, away with the wind
    float a = fract(t * (0.085 + 0.03 * aWhat.z) + aWhat.y / ${SMOKE}.0), y = uBurn.x * 0.75 + a * (2.1 + 0.8 * aWhat.w), wk = clamp(uWind.z / 8.0, 0.0, 1.0);
    vec2 wd = uWind.xy / max(length(uWind.xy), 1e-3);
    vec3 c = o + vec3(wd.x * wk * a * a * 2.4, y, wd.y * wk * a * a * 2.4) + vec3(sin(y * 2.3 + t * 0.5 + aWhat.w * 6.3), 0.0, cos(y * 1.9 + t * 0.43 + aWhat.z * 6.3)) * (0.04 + 0.2 * a);
    float s = mix(0.13, 0.62, sqrt(a)); vec2 q = position.xy; float an = aWhat.z * 6.28 + a * 1.3; q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q;
    w = c + (cr * q.x + cu * q.y) * s;
    vK = vec4(smoothstep(0.0, 0.16, a) * pow(1.0 - a, 1.6) * uBurn.w, a, aWhat.z, uBurn.z);
    vC = uSmokeCol * mix(1.0, 1.9, uMore.w) + vec3(0.9, 0.36, 0.1) * uBurn.z * 0.55 * exp(-a * 4.5);
  } else if (aWhat.x < 2.5) {   // the flames: one upright card through the middle, wide and high enough for all the tongues
    vP = vec2(position.x * (uBurn.y + 0.34), position.y * uBurn.x * 1.5 - 0.06); float back = clamp((uCamPos.y - o.y) / flat_, 0.0, 1.2);
    w = o + right * vP.x + up * vP.y + fw * uMore.x; vK = vec4(fw.x, fw.z, back, 0.0); vSide.x = right.x; vSide.y = right.z;
  } else {   // a spark: thrown up now and then, drawn out along its way
    float per = 1.5 + 2.4 * aWhat.z, n = floor(t / per + aWhat.w), a = fract(t / per + aWhat.w), life = a * per / (1.1 + 1.1 * aWhat.w);
    vec3 r = fract(sin(vec3(n * 12.99 + aWhat.y * 7.7, n * 78.23 + aWhat.y * 3.1, n * 37.72 + aWhat.y * 9.3)) * 437.585);
    float on = step(r.z, 0.62) * step(life, 1.0) * smoothstep(0.25, 0.6, uBurn.z), s = a * per;
    vec2 dir = vec2(cos(r.x * 6.28), sin(r.x * 6.28)) * (0.10 + 0.22 * r.y);
    vec3 c = o + vec3(dir.x * s, uBurn.x * 0.35 + s * (0.85 + 0.6 * r.z) - s * s * 0.12, dir.y * s) + vec3(sin(s * 7.0 + r.x * 6.0), 0.0, cos(s * 6.0 + r.y * 6.0)) * 0.045 * s + vec3(uWind.x, 0.0, uWind.y) * 0.02 * s * s;
    float px = max(0.0045 + 0.004 * aWhat.z, 0.0011 * distance(uCamPos, c)); w = c + (cr * position.x + cu * position.y * (1.2 + 1.3 * (1.0 - life))) * px * on * (1.0 - 0.45 * life); vK = vec4(on * (1.0 - life * life), life, 0.0, 0.0);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const CARDS_FS = /* glsl */ `
uniform float uFt; uniform vec4 uBurn; uniform vec4 uMore; uniform vec4 uTg[${TONGUES}];   // (each tongue: where it stands in the ring x, z, how high, how wide)
varying vec2 vP; varying vec4 vK; varying vec3 vC; varying vec4 vWhat; varying vec2 vSide;
float melt(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
void main(){
  vec3 c = vec3(0.0); float a = 0.0;   // (c: added; a: how much of what is behind it is covered)
  if (vWhat.x < 0.5) {
    float r = length(vP), g = max(1.0 - r, 0.0); g = g * g * (0.35 + 0.65 * g);
    c = vec3(1.0, 0.36, 0.09) * g * 0.30 * vK.x;
  } else if (vWhat.x < 1.5) {
    float r = length(vP), n = vn2(vP * 1.7 + vec2(vWhat.y * 5.3, -uFt * 0.25)) * 0.65 + vn2(vP * 4.1 + vWhat.y * 3.1 + uFt * 0.12) * 0.35;
    a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9) * vK.x * mix(0.17, 0.24, uMore.w); c = vC * a;
  } else if (vWhat.x < 2.5) {
    float t = uFt, f = -1.0, H = uBurn.x;
    // (hot air shakes what it carries: ripples running up through all the tongues, the finer the faster)
    float sc = 0.64 / max(H, 0.16), ru = vn2(vec2(vP.x * 8.0, vP.y * 5.0 - t * 2.5) * vec2(sc, 1.0)) - 0.5, rv = vn2(vec2(vP.x * 19.0 + 7.0 + ru * 1.4, vP.y * 9.5 - t * 4.6) * vec2(sc, 1.0)) - 0.5, rw = vn2(vec2(vP.x * 44.0 + rv * 2.0, vP.y * 17.0 - t * 7.3) * vec2(sc, 1.0)) - 0.5;
    float big = min(1.0, H * 1.7), lick = -1.0;
    for (int i = 0; i < ${TONGUES}; i++) {
      vec4 T = uTg[i]; float fi = float(i), bx = dot(T.xy, vSide), bz = dot(T.xy, vK.xy), y0 = -bz * vK.z * 0.8;   // (seen from above, those in front stand lower in the picture)
      // (each leaps up, lets go of its tip and sinks back, in a time of its own)
      float per = 0.95 + 0.17 * fi, a0 = fract(t / per + fi * 0.37), leap = smoothstep(0.0, 0.42, a0) * (1.0 - smoothstep(0.5, 1.0, a0));
      float beat = 0.72 + 0.10 * sin(t * (2.3 + 0.37 * fi) + fi * 2.1) + 0.40 * leap * big;
      float h = T.z * H * beat, v = (vP.y - y0) / h;
      float sway = big * (sin(t * (1.6 + 0.23 * fi) - v * 2.9 + fi * 1.7) * 0.040 + sin(t * 3.7 - v * 5.6 + fi * 4.1) * 0.020) * v * 1.7 + dot(uMore.yz, vSide) * v * v + big * (ru * 0.105 * clamp(v, 0.0, 1.3) + rv * 0.040 * clamp(v, 0.0, 1.2));
      float q = clamp(v, 0.0, 1.0), wd = T.w * (0.62 + 1.25 * q * (1.0 - q) * (1.45 - q)) * pow(1.0 - q, 0.62) + 0.004;   // (a drop: full below its middle, drawn out to a tip)
      float e = 1.0 - abs(vP.x - bx * (1.0 - 0.45 * q) - sway) / wd; e = min(e, (1.0 - v) * 5.0); e = min(e, (v + 0.10) * 5.0);
      f = melt(f, e, mix(0.30, 0.50, clamp(1.0 - v, 0.0, 1.0)));
      // (the tip it lets go of: a rag of flame that rises, thins and is gone)
      float b = smoothstep(0.50, 0.62, a0) * (1.0 - smoothstep(0.80, 1.0, a0)) * step(0.55, T.z) * big, lv = T.z * H * (1.02 + 0.42 * (a0 - 0.5) * 2.0); vec2 g = vec2((vP.x - bx * 0.55 - sway) / (T.w * 0.36), (vP.y - y0 - lv) / (T.z * H * 0.12));
      lick = max(lick, (1.0 - length(vec2(g.x * (1.0 + 0.5 * g.y), g.y)) + ru * 0.7 + rv * 0.5) * b);
    }
    // (torn at the edges, more the higher: where the air runs in between, the tongues part)
    float v = clamp(vP.y / H, 0.0, 1.5), up_ = smoothstep(0.06, 0.9, v) * big; f += (ru * 0.62 + rv * 0.62 + rw * 0.30 - 0.05) * up_; f = max(f, lick * 0.62);
    // in layers, from the edge in: red, a deep orange, amber, straw, and a pale core low in the middle where it burns hottest
    float d = f + (rv * 0.30 + rw * 0.16) * (0.3 + 0.7 * v) * big - 0.10 * v;
    float l0 = smoothstep(0.0, 0.15 + 0.12 * v, f), l1 = smoothstep(0.08, 0.34, d - 0.06 * v), l2 = smoothstep(0.30, 0.62, d - 0.20 * v), l3 = smoothstep(0.56, 0.98, d - 0.42 * v);
    c = mix(vec3(0.86, 0.13, 0.020), vec3(1.06, 0.36, 0.045), l1); c = mix(c, vec3(1.24, 0.62, 0.12), l2); c = mix(c, vec3(1.42, 1.06, 0.55), l3);
    c *= 1.0 + 0.5 * (ru + rv) * l1 * (1.0 - 0.7 * l3) * big;   // (brighter and darker strands in it)
    float foot = smoothstep(-0.05, 0.13, vP.y);   // (clear at the foot, where the wood only gasses, a little blue there: the coals show through)
    a = l0 * mix(0.42, 0.94, l1) * mix(0.30, 1.0, foot) * mix(1.0, 0.62, smoothstep(0.5, 1.15, v));
    c = c * a * mix(0.75, 1.0, foot) + vec3(0.05, 0.10, 0.30) * l0 * (1.0 - l2) * (1.0 - smoothstep(0.01, 0.10, vP.y)) * 0.5; float lit = smoothstep(0.02, 0.22, uBurn.z); a *= lit; c *= lit;
    a *= 0.86;
  } else {
    float r = length(vP); a = 0.0; c = mix(vec3(1.9, 1.15, 0.46), vec3(1.05, 0.26, 0.04), smoothstep(0.0, 0.7, vK.y)) * smoothstep(1.0, 0.1, r) * vK.x;
  }
  if (a + c.r + c.g < 0.002) discard;
  gl_FragColor = vec4(c, a);
}`;
/** What burns at a place: its cards (glow, smoke, flames, sparks), in the order they lie over one another. */
function cards(smoke: number, sparks: number) {
  const p: number[] = [], w: number[] = [], ix: number[] = [];
  const quad = (kind: number, n: number, y0: number, y1: number) => { const b = p.length / 3, r = [h1(n, kind), h1(n, kind + 5)]; p.push(-1, y0, 0, 1, y0, 0, 1, y1, 0, -1, y1, 0); for (let k = 0; k < 4; k++) w.push(kind, n, r[0], r[1]); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  quad(0, 0, -1, 1); for (let k = 0; k < smoke; k++) quad(1, k, -1, 1); quad(2, 0, 0, 1); for (let k = 0; k < sparks; k++) quad(3, k, -1, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aWhat', new THREE.Float32BufferAttribute(w, 4)); g.setIndex(ix); return g;
}
function burner(name: string, smoke: number, sparks: number, ring: number) {
  const u = { uFt: FT, uBurn: { value: new THREE.Vector4(0.5, 0.13, 0, 0) }, uMore: { value: new THREE.Vector4() }, uGlowR: { value: 1 }, uSmokeCol: { value: new THREE.Vector3() }, uTg: { value: Array.from({ length: TONGUES }, (_, k) => { const a = k * 2.399963 + 0.4, r = k ? ring * (0.55 + 0.45 * h1(k, 2)) : 0; return new THREE.Vector4(Math.cos(a) * r, Math.sin(a) * r, k ? 0.42 + 0.34 * h1(k, 3) : 1, k ? 0.060 + 0.030 * h1(k, 4) : 0.105); }) } };
  const m = mat(CARDS_VS, CARDS_FS, { uniforms: u, opts: { name, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } });
  m.userData.overSea = true; look2Own.add(m);   // (seen through, and stands over the water: render/sea2.ts)
  const mesh = new THREE.Mesh(cards(smoke, sparks), m); mesh.name = name; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; mesh.raycast = () => {}; mesh.userData.decor = true;
  return { mesh, u };
}

/* ---------- the embers ---------- */
/** A low heap of coals and broken black wood, each lump with a chance of its own (aC). */
function coals() {
  const p: number[] = [], n: number[] = [], c: number[] = [], one = new THREE.IcosahedronGeometry(1, 1), a = one.attributes.position, v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < 40; k++) {
    const an = k * 2.399963, r = 0.235 * Math.sqrt((k + 0.4) / 40), s = 0.024 + 0.024 * h1(k, 1), y = 0.012 + 0.052 * (1 - r / 0.25) + 0.02 * h1(k, 2), long = 1 + 1.1 * h1(k, 6) * h1(k, 7);
    q.setFromEuler(e.set(h1(k, 3) * 3, h1(k, 4) * 6.28, h1(k, 5) * 0.7));
    const pts: THREE.Vector3[] = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const b = 1 + 0.26 * Math.sin(v.x * 3.1 + k) * Math.cos(v.y * 2.7 + k * 1.7) + 0.14 * Math.sin(v.z * 5.3 + k * 2.3); pts.push(new THREE.Vector3(v.x * long, v.y * 0.72, v.z).multiplyScalar(s * b).applyQuaternion(q).add(new THREE.Vector3(Math.cos(an) * r, y, Math.sin(an) * r))); }
    for (let i = 0; i < pts.length; i += 3) { const f = pts[i + 1].clone().sub(pts[i]).cross(pts[i + 2].clone().sub(pts[i])).normalize(); for (let j = 0; j < 3; j++) { const o = pts[i + j]; p.push(o.x, o.y, o.z); n.push(f.x, f.y, f.z); c.push(h1(k, 8)); } }
  }
  one.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 1)); return g;
}
const COAL_FS = /* glsl */ `
uniform float uHeat; uniform float uAsh; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying float vC;
void main(){
  vec3 n = normalize(vN); vec3 q = vL * 26.0 + vC * 17.0;
  float m = vn2(q.xz + q.y * 0.7) * 0.6 + vn2(q.xz * 2.3 - q.y * 1.3 + 4.0) * 0.4;
  float breath = 0.5 + 0.5 * sin(uTime * (0.55 + vC) + vC * 20.0) * sin(uTime * 0.31 + vC * 7.0), low = 1.0 - smoothstep(0.02, 0.10, vL.y), mid = 1.0 - smoothstep(0.10, 0.25, length(vL.xz));
  float heat = clamp(uHeat * (0.45 + 0.55 * mid + 0.3 * low) + (breath - 0.5) * 0.3 * uHeat, 0.0, 1.2), crack = smoothstep(0.86 - 0.42 * heat, 1.22 - 0.42 * heat, m + 0.22 * low + 0.12 * (vC - 0.5));
  vec3 alb = mix(vec3(0.15, 0.135, 0.13), vec3(0.62, 0.59, 0.56), clamp(uAsh * smoothstep(0.35, 0.75, m + n.y * 0.35 - 0.1), 0.0, 1.0));
  vec3 lit = l2Lin(airLit2(alb, n, vWp, 0.0, 1.0, 0.6)) * (1.0 - 0.65 * smoothstep(0.0, 0.5, uHeat));   // (the flames stand over them: not lit as if from a way off)
  vec3 glow = mix(vec3(0.5, 0.03, 0.002), vec3(1.35, 0.27, 0.025), smoothstep(0.2, 1.0, crack * heat)) * (crack + 0.05 * heat) * heat;
  gl_FragColor = vec4(fogIt(l2Enc(lit + glow), vWp), 1.0);
}`;

/** What the island says of its fire, once a frame. */
export interface FireNow {
  k: number;        // residents.ts fireK: eased in and out (0 out, 1 burning, up to 2 heaped round a pot)
  craft: number;    // how much of it is for something being made (craftTick)
  hour: number;     // the island's hour, for how far the evening's fire has burnt
  evening: boolean; // the evening's fire is lit
  boil: boolean; heap: boolean;   // a pot stands on three stones over it; the fire is heaped round a pot
  lamp: THREE.Object3D | null;    // the oil lamp, when it burns
  who: Iterable<{ id: string; x: number; y: number; z: number; r: number; h: number }>;   // who stands about (feet, half width, height)
}
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The island's fire place in look 2 (pit: at its middle on the ground), or null when drawn as ever. */
export function makeFire2(group: THREE.Group, pit: THREE.Vector3, solids: Solids) {
  return quietIds(() => {
    const root = new THREE.Group(); root.name = 'fire2'; root.position.copy(pit); root.userData.decor = true; group.add(root);
    const fire = burner('fire2 flames', SMOKE, SPARKS, 0.13), lamp = burner('fire2 lamp', 0, 0, 0.0); root.add(fire.mesh); fire.mesh.position.y = 0.075; group.add(lamp.mesh);
    const heat = { value: 0 }, ash = { value: 0 }, coalM = look2Mat(mat(`attribute float aC; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying float vC; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; vN = normal; vL = position; vC = aC; gl_Position = projectionMatrix * viewMatrix * w; }`, AIRLIT + AIRLIT2 + COAL_FS, { uniforms: { uHeat: heat, uAsh: ash }, opts: { name: 'fire2 coals' } })); look2Own.add(coalM);
    const bed = new THREE.Mesh(coals(), coalM); bed.name = 'fire2 coals'; bed.position.y = 0.012; bed.raycast = () => {}; bed.userData.decor = true; root.add(bed);
    // the oil lamp's: one small tongue
    { const T = lamp.u.uTg.value; T.forEach((t, k) => (k ? t.set(0, 0, 0.6, 0.012) : t.set(0, 0, 1, 0.021))); lamp.u.uBurn.value.set(0.095, -0.27, 0, 0); lamp.u.uGlowR.value = 0.42; }
    let ember = 0, wet = 0, last = -1, lookT = 0; const near: { x: number; y: number; z: number; r: number; hy: number }[] = [], p = new THREE.Vector3(), box = new THREE.Box3();
    /** What stands near and high enough to throw a shadow away from the fire: the four that take most of its light. */
    const about = () => {
      const all: (typeof near[number] & { q: number })[] = [];
      solids.each(pit.x, pit.z, 8, (s) => { const d = Math.hypot(s.x - pit.x, s.z - pit.z); if (s.kind === 'fire' || d < 0.7 || d > 8 || s.y1 < pit.y + 0.25) return; const r = s.kind === 'trunk' ? Math.min(s.r, 0.22) : s.r, y1 = Math.min(s.y1, pit.y + 2.6), y0 = Math.max(s.y0, pit.y - 0.3); all.push({ x: s.x, z: s.z, r, y: (y0 + y1) / 2, hy: (y1 - y0) / 2 * 1.15, q: Math.sqrt(r * 0.2) / d }); });
      // (and the pots and heaps set down there, by what they measure; only looked at)
      const look = (o: THREE.Object3D, deep: number) => {
        if (!o.visible || o === root || o.userData.decor || look2Movers.has(o) || (o as THREE.InstancedMesh).isInstancedMesh) return; o.getWorldPosition(p); const here = Math.hypot(p.x - pit.x, p.z - pit.z) < 5, bag = o.children.length > 0 && !(o as THREE.Mesh).isMesh;
        if (!here && !(bag && deep)) return;
        if (here) {
          box.setFromObject(o); const r = (box.max.x - box.min.x + box.max.z - box.min.z) / 4, h = box.max.y - box.min.y, x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2, d = Math.hypot(x - pit.x, z - pit.z);
          if (r < 0.7) { if (r > 0.05 && h > 0.1 && h < 2.6 && d > r + 0.55 && box.min.y < pit.y + 0.8) all.push({ x, z, r: r * 0.92, y: (box.min.y + box.max.y) / 2, hy: h * 0.55, q: Math.sqrt(r * 0.2) / d }); return; }
        }
        if (bag && deep) for (const c of o.children) look(c, deep - 1);
      };
      for (const o of group.children) look(o, 2);
      all.sort((a, b) => b.q - a.q); near.length = 0; near.push(...all.slice(0, F2_N - 4));
    };
    return {
      /** What of today's is not drawn any more (its numbers go on). */
      hide(...old: (THREE.Object3D | null | undefined)[]) { for (const o of old) o?.layers.disableAll(); },
      update(now: FireNow) {
        const t = U.uTime.value as number, dt = last < 0 ? 1e9 : Math.min(Math.max(t - last, 0), 30); last = t; FT.value = t % 1800;
        // the evening's fire by its hour: small when just lit, high while they talk, burning down before it is left; then only
        // embers, dimmer until the small hours. What is made over it burns as the making asks
        const H = now.hour, burnt = now.evening ? 0.5 + 0.5 * sm(19.4, 19.62, H) - 0.42 * sm(20.55, 21.1, H) : 0.45, k = Math.min(1, now.k), body = Math.max(now.craft > 0 ? Math.min(1, 0.55 + 0.45 * now.craft) : 0, burnt);
        const old = H >= 21.1 || H < 4 ? Math.exp(-(((H - 21.1 + 24) % 24)) * 0.75) * 0.8 : 0;
        ember += (Math.max(k * (now.evening ? 0.75 + 0.25 * sm(19.4, 19.9, H) : 0.9), old) - ember) * (dt > 1e8 ? 1 : 1 - Math.exp(-dt * (k > ember ? 0.25 : 0.012)));
        const rain = Math.min(1, U.uRain.value as number * 1.3); wet += (rain - wet) * (dt > 1e8 ? 1 : 1 - Math.exp(-dt * 0.4));
        const strong = k * body * (1 - 0.38 * wet), big = Math.max(1, Math.min(1.7, now.k));
        // the flicker: slow leaning, quicker beats, and once in a while a small sinking — all by the clock
        const beat = 1 + 0.085 * Math.sin(t * 1.35 + 0.8 * Math.sin(t * 0.43)) + 0.065 * Math.sin(t * 3.1 + 1.1 * Math.sin(t * 0.9)) + 0.05 * Math.sin(t * 5.9 + 1.3 * Math.sin(t * 0.7)) + 0.025 * Math.sin(t * 11.3 + 2 * Math.sin(t * 1.9)) - 0.13 * sm(0.72, 1, Math.sin(t * 0.61) * Math.sin(t * 0.37 + 1) + 0.25 * Math.sin(t * 1.7));
        const wind = U.uWind.value as THREE.Vector3, wk = Math.min(1, wind.z / 10) / Math.max(1e-3, Math.hypot(wind.x, wind.y)), wx = wind.x * wk, wz = wind.y * wk;
        const f = fire.u, high = (now.heap ? 0.82 : now.boil ? 0.40 : 0.64) * (0.35 + 0.65 * strong) * (1 + (big - 1) * 0.4);
        f.uBurn.value.set(high * (0.97 + 0.5 * (beat - 1)), now.heap ? 0.34 : now.boil ? 0.30 : 0.17, strong * beat, Math.min(1.3, 0.55 * k + 0.7 * wet * Math.max(k, ember) + (now.heap ? 0.35 : 0) + 0.16 * ember * (1 - k)));
        const wide = now.heap ? 2.1 : now.boil ? 1.8 : 1; f.uTg.value.forEach((T, i) => { const a = i * 2.399963 + 0.4, r = (i ? 0.15 * (0.55 + 0.45 * h1(i, 2)) : 0) * wide; T.x = Math.cos(a) * r; T.y = Math.sin(a) * r; T.z = i ? 0.46 + 0.42 * h1(i, 3) + (wide > 1 ? 0.2 : 0) : wide > 1 ? 0.7 : 1; });
        f.uMore.value.set(now.heap ? 0.3 : now.boil ? 0.22 : 0, wx * 0.16 + 0.03 * Math.sin(t * 0.9), wz * 0.16 + 0.03 * Math.cos(t * 0.77), now.boil && !now.heap ? 1 : 0.35 * wet);
        f.uGlowR.value = 0.55 + 0.75 * high; const e = skyE(0, 1, 0), g = (e.x * 0.3 + e.y * 0.55 + e.z * 0.15) * 0.55 + 0.012, enc = (x: number) => Math.pow(x, 1 / 2.2); f.uSmokeCol.value.set(enc(g * 0.97), enc(g), enc(g * 1.05));
        fire.mesh.visible = k > 0.02 || ember > 0.06; heat.value = ember * (1 - 0.35 * wet) * (0.93 + 0.5 * (beat - 1)); ash.value = 0.35 + 0.65 * (1 - k); bed.visible = !now.heap;
        // the light it throws: from the middle of the flames, which wander a little
        const L = F2U.uF2.value; L.set(pit.x + 0.055 * Math.sin(t * 2.1 + Math.sin(t * 0.8)) + wx * 0.05, pit.y + 0.16 + 0.42 * high + 0.035 * Math.sin(t * 3.3 + Math.sin(t * 1.1)), pit.z + 0.055 * Math.cos(t * 1.7) + wz * 0.05, (strong * beat * (now.heap ? 1.25 : now.boil ? 0.85 : 1) + 0.055 * ember) * (0.75 + 0.25 * big));
        let n = 0; const O = F2U.uF2O.value, P = F2U.uF2P.value, put = (x: number, y: number, z: number, r: number, hy: number, a: number) => { O[n].set(x, y, z, r); P[n++].set(r / hy, a); };
        if (L.w > 0.01) {
          if ((lookT -= Math.min(dt, 9)) <= 0) { lookT = 3; about(); }
          for (const w of now.who) if (n < 4 && Math.hypot(w.x - pit.x, w.z - pit.z) < 14) put(w.x, w.y + w.h * 0.5, w.z, w.r, w.h * 0.55, w.id === 'lantern' ? 0.8 : 0.94);
          for (const s of near) if (n < F2_N) put(s.x, s.y, s.z, s.r, s.hy, 0.85);
        }
        F2U.uF2S.value.set(0.10 + (now.heap ? 0.12 : 0), n, pit.y, 0);
        // the oil lamp
        const lit = !!now.lamp; lamp.mesh.visible = lit;
        if (lit) { now.lamp!.getWorldPosition(p); lamp.mesh.position.copy(p); const b = 1 + 0.05 * Math.sin(t * 3.1) + 0.04 * Math.sin(t * 7.7 + Math.sin(t * 1.3)); lamp.u.uBurn.value.z = b; lamp.u.uMore.value.set(0, 0.002 * Math.sin(t), 0.002 * Math.cos(t * 1.3), 0); F2U.uF2L.value.set(p.x, p.y + 0.03, p.z, b); } else F2U.uF2L.value.w = 0;
      },
    };
  });
}
export type Fire2 = ReturnType<typeof makeFire2>;
