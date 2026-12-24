// Look 2: the material of what the residents build, from the model files' own pictures and painted shade. It stands in until
// the common bank of models has one for all (render/models2.ts); built2.ts only knows the interface Bank2.
//   attributes: color (light, not display), uv, _ao (xyz the side the open sky is on, w how much of it is seen of the piece
//   itself), _nb (x how much light comes from the ground, yzw what its own neighbours throw on it, as roots)
// No branch round a picture and no early way out (ANGLE / D3D11). Make them inside quietly().
import * as THREE from 'three';
import { mat } from '../render/common';
import { AIRLIT } from '../render/airlit';
import { AIRLIT2, look2Mat } from '../render/light2';
import { OPEN2 } from '../render/open2';

const VS = /* glsl */ `attribute vec4 color; attribute vec4 _ao; attribute vec4 _nb;
varying vec3 vWp; varying vec3 vN; varying vec2 vUv; varying vec4 vCol; varying vec4 vAo; varying vec4 vNb;
#ifdef TRI
varying vec3 vLp; varying vec3 vLn; varying mat3 vR;
#endif
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; mat3 R = mat3(modelMatrix); vN = R * normal; vUv = uv; vCol = color;
  vAo = vec4(R * (_ao.xyz * 2.0 - 1.0), _ao.w); vNb = _nb;
  #ifdef TRI
  vLp = position; vLn = normal; vR = R;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w; }`;

const FS = AIRLIT + AIRLIT2 + OPEN2 + /* glsl */ `
varying vec3 vWp; varying vec3 vN; varying vec2 vUv; varying vec4 vCol; varying vec4 vAo; varying vec4 vNb;
uniform sampler2D uMap; uniform sampler2D uNor; uniform vec4 uSurf;   // (roughness, sheen, how strong the bumps, how many times the colours count)
#ifdef TRI
varying vec3 vLp; varying vec3 vLn; varying mat3 vR;
#endif
void main(){
  float side = gl_FrontFacing ? 1.0 : -1.0; vec3 n0 = normalize(vN) * side, n = n0;
  #ifdef TRI
  vec3 rq = vLp * TRI, rw = pow(abs(normalize(vLn)), vec3(4.0)); rw /= rw.x + rw.y + rw.z;
  vec3 tx = texture2D(uMap, rq.zy, -0.6).rgb * rw.x + texture2D(uMap, rq.xz, -0.6).rgb * rw.y + texture2D(uMap, rq.xy, -0.6).rgb * rw.z;
  vec2 a = texture2D(uNor, rq.zy, -0.6).xy * 2.0 - 1.0, b = texture2D(uNor, rq.xz, -0.6).xy * 2.0 - 1.0, c = texture2D(uNor, rq.xy, -0.6).xy * 2.0 - 1.0;
  n = normalize(n0 + vR * (vec3(0.0, a.y, a.x) * rw.x + vec3(b.x, 0.0, b.y) * rw.y + vec3(c.x, c.y, 0.0) * rw.z) * uSurf.z);
  #else
  vec3 tx = texture2D(uMap, vUv, -0.6).rgb;
  { vec3 q0 = dFdx(vWp), q1 = dFdy(vWp); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
    vec3 a = cross(q1, n0), b = cross(n0, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float dt = max(dot(T, T), dot(B, B)), k = dt == 0.0 ? 0.0 : inversesqrt(dt);
    vec3 m = texture2D(uNor, vUv, -0.6).xyz * 2.0 - 1.0; m.xy *= uSurf.z * side; n = normalize(T * (m.x * k) + B * (m.y * k) + n0 * m.z); }
  #endif
  vec3 A = tx * vCol.rgb * uSurf.w, nb = vNb.yzw * vNb.yzw;
  // what the piece hides of the sky by itself, and what everything about it hides (open2): the darker counts, once
  vec4 o = open2At(vWp + n0 * 0.25); float own = clamp((vAo.w + vNb.x) * clamp(1.0 + 0.8 * dot(n - n0, vAo.xyz), 0.4, 1.6), 0.0, 1.0), op = min(own, open2Face(o, n));
  float vis = l2Vis(vWp, n0, 0.0, 1.0); l2Amb = 0.0; vec3 col;
  if (vWp.y > 0.0) {
    col = airLit2(l2Enc(A), n, vWp, 0.0, vis, op); float am = l2Amb;
    // (and what stands beside it in the same light throws on it)
    vec3 bounce = A * nb * (l2Sky(vec3(0.0, 1.0, 0.0)) * 0.42 + uL2Sun * vis * 0.2) * min(1.0, o.w + 0.2);
    col = l2Enc(l2Lin(col) + bounce); col = fogIt(l2Sheen(col, n, vWp, uSurf.x, uSurf.y, vis, op), vWp); l2Amb = am;
  } else col = shade(l2Enc(A) * mix(0.7, 1.0, own), vWp, n, 0.5);
  gl_FragColor = vec4(col, l2Alpha());
}`;

/** m0: the material as three.js's loader read it (its pictures, roughness, extras). k: how many times the colours count. */
export function built2Material(m0: THREE.MeshStandardMaterial, k: number): THREE.ShaderMaterial {
  const x = m0.userData ?? {}, map = m0.map!, nor = m0.normalMap!; map.anisotropy = nor.anisotropy = 8;
  const m = mat(VS, FS, {
    uniforms: { uMap: { value: map }, uNor: { value: nor }, uSurf: { value: new THREE.Vector4(m0.roughness, x.spec ?? 1, m0.normalScale.x, k) } },
    defines: x.tri ? { TRI: (+x.tri).toFixed(3) } : {}, opts: { side: m0.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide } });
  m.name = 'built ' + m0.name; return look2Mat(m);
}
/** What a piece throws its shadow with: its coarse shape, seen by the shadow maps alone (its mesh on no layer of its own). */
export function built2Shadow(): THREE.ShaderMaterial {
  const m = mat('void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', 'void main(){ gl_FragColor = vec4(1.0); }', { opts: { side: THREE.DoubleSide } }); m.name = 'built shadow';
  return look2Mat(m, { shared: true });
}
