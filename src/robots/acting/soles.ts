// The dark where a foot, a paw or a belly meets the ground: the shadow maps are too coarse for what lies under a shoe, and
// without it a body seems to float. One draw for each resident: a soft spot under every sole, and one under the trunk, each as
// strong as the thing is near the ground. Lies on the slope; nothing in the water.
import * as THREE from 'three';
import { mat } from '../../render/common';
import type { Body } from './rig';
import type { Host, Id, Snap } from './types';
import { clamp } from './math';

/** Half length, half width of the spot under a sole; the same under the trunk; how high the trunk hangs when it throws none (m). */
const SIZE: Record<Id, readonly [number, number, number, number, number]> = { dot: [0.18, 0.13, 0.26, 0.24, 0.42], lantern: [0.12, 0.12, 0.3, 0.3, 0.5], rakko: [0.14, 0.11, 0.4, 0.2, 0.34], kame: [0.13, 0.07, 0.46, 0.4, 0.3] };
const VS = /* glsl */ `attribute float dark; varying vec2 vQ; varying float vD; void main(){ vQ = position.xz; vD = dark; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
const FS = /* glsl */ `varying vec2 vQ; varying float vD; void main(){ float r = clamp(1.0 - dot(vQ, vQ), 0.0, 1.0); gl_FragColor = vec4(0.03, 0.035, 0.05, r * r * vD); }`;
const _h = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _y = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

export class Soles {
  readonly mesh: THREE.InstancedMesh; private dark: THREE.InstancedBufferAttribute;
  /** (inside quietly) */
  constructor(readonly id: Id, readonly body: Body) {
    const n = body.legs.length + 1, geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.dark = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.dark.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('dark', this.dark);
    // (laid over the sand, the finish's own share of the picture, in the alpha, left alone)
    const m = mat(VS, FS, { uniforms: {}, defines: {} }); Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    m.name = 'soles'; this.mesh = new THREE.InstancedMesh(geo, m, n); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 1; this.mesh.raycast = () => {};
  }
  draw(s: Snap, host: Host, head: number) {
    const near = !s.wet && !s.hidden; this.mesh.visible = near; if (!near) return; const Z = SIZE[this.id], L = this.body.legs, D = this.dark.array as Float32Array; let i = 0;
    // (a flipper lies flat along the ground, and its mark is at the very tip: a spot there stuck out past it like soot. It lies under
    // the blade instead, along it, and fainter: something so thin and so low shuts out little of the sky)
    if (this.id === 'kame') for (const l of L) {
      l.mark.getWorldPosition(_p); l.up.getWorldPosition(_h); const dx = _p.x - _h.x, dz = _p.z - _h.z, far = Math.hypot(dx, dz), y = _p.y; _p.set(_h.x + dx * 0.55, y, _h.z + dz * 0.55);
      this.put(i++, host, far > 1e-3 ? Math.atan2(dx, dz) : head, Math.min(Z[0], far * 0.42), Z[1], 0.45, 0.1, D);
    } else for (const l of L) { l.mark.getWorldPosition(_p); this.put(i++, host, head, Z[0], Z[1], 0.7, 0.1, D); }
    this.body.node(this.id === 'rakko' ? 'JWaist' : 'JBody').getWorldPosition(_p); this.put(i, host, head, Z[2], Z[3], 0.42, Z[4], D);
    this.mesh.instanceMatrix.needsUpdate = true; this.dark.needsUpdate = true;
  }
  private put(i: number, host: Host, head: number, long: number, wide: number, dark: number, high: number, D: Float32Array) {
    const x = _p.x, z = _p.z, y = host.ground(x, z), e = 0.06, k = clamp(1 - (_p.y - y) / high); D[i] = dark * k * (2 - k);
    _n.set(host.ground(x - e, z) - host.ground(x + e, z), 2 * e, host.ground(x, z - e) - host.ground(x, z + e)); if (Math.max(Math.abs(_n.x), Math.abs(_n.z)) > 2 * e) _n.copy(UP); _n.normalize();   // (the edge of a step is no slope)
    _q.setFromUnitVectors(UP, _n).multiply(_y.setFromAxisAngle(UP, head));
    this.mesh.setMatrixAt(i, _m.compose(_s.set(x, y + 0.006, z), _q, _n.set(wide, 1, long)));
  }
}

/** The light a lamp throws through the air: a haze thickest down its middle, thinning out along its way and gone before it meets
 *  the ground (the sand is lit by the lamp itself), so that no edge of the cone is ever seen. */
export function beamMat(color: number) {
  const m = mat(/* glsl */ `varying vec3 vWp; varying vec3 vL; varying float vT; varying mat3 vM; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; vL = position; vM = mat3(modelMatrix); vT = uv.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    /* glsl */ `varying vec3 vWp; varying vec3 vL; varying float vT; varying mat3 vM; uniform vec3 uBeamC; uniform float uBeamK; uniform float uBeamY;
void main(){
  // (which way the cone faces, from the place on it and not from its points: at the tip those jumped from side to side, and the haze had rays and a hard edge. And none where it leaves the lamp: it lay over its own face)
  float rho = max(length(vL.xz), 1e-4); vec3 n = normalize(vM * vec3(vL.x / rho, rho / max(-vL.y, 1e-3), vL.z / rho));
  float e = max(0.0, abs(dot(n, normalize(cameraPosition - vWp))) - 0.16) / 0.84; gl_FragColor = vec4(uBeamC * uBeamK * 1.3 * e * e * vT * vT * (1.0 - smoothstep(0.72, 0.98, vT)) * smoothstep(0.02, 0.3, vWp.y - uBeamY) * smoothstep(0.5, 2.2, distance(cameraPosition, vWp)), 0.0); }   // (none right before the lens: it lay as a pale stain over a corner of the picture)`, { uniforms: { uBeamC: { value: new THREE.Color(color) }, uBeamK: { value: 0 }, uBeamY: { value: 0 } } });
  Object.assign(m, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.name = 'beam'; return m;
}
