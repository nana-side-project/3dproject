// The forest from afar, look 2 (render/look.ts): a round crown for every tree, where it stands (ocean/forest.ts), instead of
// one surface laid over them all.
//  - Each crown is tufts of leaves, a kite of two faces each, set shingle-wise over a dark lumpy dome on a stick of a trunk, as wide
//    and as high as its kind grows. Near the camera the made
//    tree stands there (render/models2.ts); as it falls behind, its dome grows inside its leaves, each at a distance of its
//    own, and is whole before they go. So there is no ring, and nothing jumps.
//  - Three shapes by distance, each shrinking into the next over a stretch: nothing is screened, no dots.
//  - What is between the crowns is the forest's own floor, in their shade (render/ground2.ts).
//  - The light on them is worked out from where on its crown a point lies — sunlit top, shaded side, dark where it runs in
//    among its neighbours — and no shadow map is read: past the maps' reach there is none anyway.
// The look only: the trees, their trunks and places are the forest's, only read; three.js's ids come from quietly().
import * as THREE from 'three';
import { mat } from '../render/common';
import { AIRLIT } from '../render/airlit';
import { AIRLIT2, look2Mat, look2Own } from '../render/light2';
import { G2_TWICE, ground2Uniforms } from '../render/ground2';
import { quietly } from '../render/model-file';
import { M2ZOOM } from '../render/models2-mat';
import { models2Views } from '../render/models2';
import { frustumOf, inView } from './plant-cull';
import { hash } from '../core/math';
import { FILM } from '../live/film';

export interface CrownTree { x: number; y: number; z: number; h: number; w: number; g: number }
/** Metres (through the 60-degree lens) from which a crown may begin to grow in its tree; to which the tree is drawn (forest.ts). */
export const CROWN = { from: 50, full: 66, end: 74 };
const STEP = [118, 235], OVER = 1.14;   // (from where the second and the third shape are used; over how much of the distance one gives way)
// how each kind's crown sits on it: its half width (of the tree's), its middle and its half height (of the tree's height); its green
const KIND = [[0.43, 0.70, 0.31], [0.60, 0.66, 0.30], [0.35, 0.74, 0.27], [0.64, 0.70, 0.27]];
const TINT = [[0.185, 0.30, 0.155], [0.255, 0.35, 0.18], [0.22, 0.335, 0.175], [0.175, 0.29, 0.155]];   // (so that in the linear light a crown far off is, mean and spread, what the made trees before it are)

const VS = /* glsl */ `
attribute vec4 aP; attribute vec4 aQ; attribute vec4 aK; uniform float uM2Zoom; uniform vec4 uCrownD; uniform vec3 uCrownK[4]; uniform vec3 uCrownC[4];
varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec4 vK; varying vec2 vQ; varying float vFar;   // (vK: how high on its crown, how deep between its lumps, what it is, a number of its own)
void main(){
  float d = distance(uCamPos, aP.xyz) * uM2Zoom, own = aQ.w;
  vec2 h = fract(sin(vec2(dot(aP.xz, vec2(12.71, 31.17)), dot(aP.xz, vec2(26.95, 18.33)))) * 437.585);   // (as models2-mat.ts M_PLANT: the same tree the same green, near and far)
  // (grown in its tree by a distance of its own; a shape gives way to the next by shrinking under it as that grows)
  float s = smoothstep(0.0, 1.0, (d - uCrownD.x * (uCrownD.w > 0.5 ? 1.0 + own * 0.18 : 1.0)) / uCrownD.y);
  if (uCrownD.z > 0.0) s *= 1.0 - 0.75 * smoothstep(0.35, 1.0, (d / uCrownD.z - 1.0) / ${(OVER - 1).toFixed(2)});
  if (uCrownD.w < 0.5) s = 0.25 + 0.75 * s;
  if (d < uCrownD.x || (uCrownD.z > 0.0 && d > uCrownD.z * ${OVER.toFixed(2)})) s = 0.0;
  { float cw = min(uCut.w, 9.0); s *= smoothstep(cw * 0.8, cw * 1.3 + 0.01, distance(aP.xz, uCut.xz)); }   // (opened over a resident watched from above)
  int k = int(aQ.z + 0.5); vec3 K = uCrownK[k];
  // (from afar one carpet, all of a height and a green: as they fall back some rise over the rest, some are low, and here and there one is
  //  a gap or a pale one. Grown over a hundred metres, so nothing is seen to change)
  float fr = smoothstep(72.0, 170.0, d), h3 = fract(own * 31.7 + h.x * 3.1), h4 = fract(own * 17.3 + h.y * 5.7), gap = fr * step(h4, 0.045);
  float H = aP.w * (1.0 + fr * (0.20 * (h3 - 0.45) + 0.24 * smoothstep(0.90, 0.97, h3)) - 0.45 * gap); s *= 1.0 - 0.45 * gap;
  float c = cos(aQ.y), sn = sin(aQ.y); mat2 r = mat2(c, sn, -sn, c); vec3 p = position, w;
  if (aK.y > 0.5) { float wd = 0.62 + 0.5 * fract(own * 7.3); w = vec3(r * p.xz * aP.w * wd + (vec2(own, fract(own * 13.7)) - 0.5) * p.y * abs(p.y) * 0.30 * aP.w, p.y * K.y * H).xzy; }   // (none as straight and as thick as the next, or a wood's edge is a fence)
  else { p.xz *= 1.0 + 0.10 * sin(aQ.y * 3.0 + p.zx * 2.4); w = vec3(r * p.xz * K.x * aQ.x * s, (K.y + p.y * K.z * s) * H).xzy; }
  w += aP.xyz;
  float ph = aP.x * 0.37 + aP.z * 0.23, wk = clamp(uWind.z / 10.0, 0.0, 1.8), up = clamp((w.y - aP.y) / 6.0, 0.0, 1.2);
  w.xz += up * (vec2(sin(uTime * 0.9 + ph), cos(uTime * 0.7 + ph * 1.7)) * 0.05 * (0.6 + 0.8 * wk) + uWind.xy * wk * wk * 0.10 * (0.75 + 0.25 * sin(uTime * 1.3 + ph)));
  vWp = w; vN = normalize(vec3(r * (normal.xz / (K.x * aQ.x)), normal.y / (K.z * aP.w)).xzy); vK = vec4(p.y, aK.x, aK.y, own); vQ = aK.zw * aQ.x / 6.0;
  vCol = uCrownC[k] * mix(vec3(0.80, 0.90, 0.93), vec3(1.12, 1.02, 0.88), h.x) * (0.86 + 0.24 * h.y);
  vCol *= mix(vec3(1.0), mix(vec3(0.70, 0.80, 0.92), vec3(1.22, 1.13, 0.82), h.y) * (0.84 + 0.32 * h3), fr); vCol = mix(vCol, vec3(0.34, 0.40, 0.29), 0.75 * fr * step(0.955, h4)); vFar = fr;
  gl_Position = s <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const FS = /* glsl */ `
${G2_TWICE}
varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec4 vK; varying vec2 vQ; varying float vFar;
void main(){
  vec3 V = normalize(uCamPos - vWp), n = normalize(vN); vec3 c;
  // (the picture of heaped leaves, on each tuft its own piece of it; its own slopes, so that nothing twinkles)
  vec2 q = vQ + vK.w * 37.0, qx = dFdx(q), qy = dFdy(q); vec4 t;
  t = textureGrad(tG2, vec3(q / 8.5, 5.0), qx / 8.5, qy / 8.5);
  float ed = max(dot(n, V), 0.0) - 0.34 * (1.0 - t.r) + 0.02, cover = abs(vK.z) > 0.5 ? 1.0 : clamp(ed / max(fwidth(ed), 1e-3) + 0.5, 0.0, 1.0);
  if (cover < mix(0.5, 0.02, uA2C)) discard;
  vec2 sl = (t.ba - 0.502) * 2.0;
  // the shade of the woods' clouds, as light2.ts l2Vis lays it on the ground and the trees close by
  vec2 cq = vWp.xz - uL2Dir.xz / max(uL2Dir.y, 0.25) * vWp.y; cq = cq * 0.021 - uS2W * uTime * 0.012;
  float veil = 1.0 - 0.62 * smoothstep(0.50, 0.72, vn2(cq) * 0.7 + vn2(cq * 2.3 + 9.0) * 0.3) * smoothstep(0.12, 0.4, uL2Dir.y) * (1.0 - uL2Dir.w) * uS2On;
  float top = smoothstep(-0.35, 0.75, vK.x), lump = vK.y;
  if (vK.z > 0.5) c = airLit2(vec3(0.42, 0.37, 0.30) * (0.45 + 0.75 * fract(vK.w * 5.1)), n, vWp, 0.0, 0.25 * veil, 0.35);
  else {
    float leafy = smoothstep(0.18, 0.62, t.r);
    n = normalize(n - vec3(sl.x, 0.0, sl.y) * 0.9 + vec3(0.0, 0.12, 0.0)); { float s = dot(n, V); n = normalize(n + V * max(0.30 - s, 0.0)); }   // (a tuft seen from its edge is still leaves with light on them, no bright rim)
    vec3 A = vCol * mix(vec3(1.0), vec3(1.14, 1.10, 0.88), smoothstep(0.6, 0.95, t.g) * 0.5) * (0.22 + 1.8 * t.r * t.r + 0.3 * t.r) * L2_LEAF; A += vec3(0.085, 0.10, 0.055) * smoothstep(0.62, 0.88, t.r) * smoothstep(0.35, 0.8, lump);
    float deep = mix(0.30, 1.0, lump) * mix(0.28, 1.0, top);
    float g = l2Gold();   // (the sun low: it comes through the upper leaves of each crown as through the made trees', and the hollows between stay cool and dark, or the forest is one brown lawn)
${FILM ? `    // (?film=1, the wood from offshore: under a low sun each crown stands in its neighbours' shade but for its head, and the light no longer
    //  comes through it — the whole of it glowed one bright green; and here and there a stretch stands higher, or is another green)
    float wl = vn2(vWp.xz * 0.017 + 3.0), hd = 1.0; { float tn = uL2Dir.y / max(length(uL2Dir.xz), 0.05); hd = mix(1.0, smoothstep(-0.32, 0.32, vK.x - 0.80 + 2.6 * tn + 0.7 * (wl - 0.5) + 0.35 * (fract(vK.w * 9.7) - 0.5)), vFar * (1.0 - uL2Dir.w)); }
    veil *= hd; A *= mix(vec3(1.0), mix(vec3(0.80, 0.90, 0.96), vec3(1.16, 1.07, 0.92), wl), vFar); deep *= mix(1.0, 0.72 + 0.28 * hd, vFar);
    c = airLit2(A * mix(vec3(1.0), mix(vec3(0.72, 0.86, 0.98), mix(vec3(0.96, 1.16, 0.94), vec3(1.30, 1.00, 0.72), vFar), smoothstep(0.15, 0.75, deep)), g), n, vWp, 0.5 + 1.5 * g * smoothstep(0.25, 0.8, deep) * (1.0 - vFar), veil * mix(0.30, 1.0, leafy) * smoothstep(0.10, 0.62, deep), deep * mix(0.55, 1.0, leafy));
` : `    c = airLit2(A * mix(vec3(1.0), mix(vec3(0.72, 0.86, 0.98), vec3(0.96, 1.16, 0.94), smoothstep(0.15, 0.75, deep)), g), n, vWp, 0.5 + 1.5 * g * smoothstep(0.25, 0.8, deep), veil * mix(0.30, 1.0, leafy) * smoothstep(0.10, 0.62, deep), deep * mix(0.55, 1.0, leafy));
`}    c = l2Sheen(c, n, vWp, 0.6, 0.14, veil * leafy * deep, deep);
    // (by moon and stars its green is half gone, as the made trees' before it is (models2-mat.ts); and what the moon lays on the upper
    //  leaves has the moon's own colour, not theirs: as much as there is moon, and none where the made trees still stand)
    if (uNight > 0.0) { vec3 q = l2Lin(c); q = mix(q, vec3(dot(q, vec3(0.3, 0.55, 0.15))), 0.4 * uNight); q += (uL2Moon * (0.065 * (0.3 + 0.7 * max(dot(n, uAirMoon), 0.0))) + uL2Fill * 0.045) * (vFar * smoothstep(0.35, 1.0, top) * lump * lump * leafy); c = l2Enc(q); }
  }
  gl_FragColor = vec4(fogIt(c, vWp), mix(1.0, cover, uA2C));
}`;

/** A dark lumpy core (radius under 1 about its middle, open below), tufts of leaves over it, and a trunk of three sides. aK: how far
 *  out of the hollows a point is; what it is (0 the core, 1 wood, -1 a tuft); where in the picture of heaped leaves it lies (m, for a crown 6 m wide). */
function crownGeo(cut: number, tufts: number, trunk: boolean) {
  const ico = new THREE.IcosahedronGeometry(1, cut), S = ico.attributes.position, P: number[] = [], N: number[] = [], K: number[] = [], I: number[] = [], at = new Map<string, number>(), T3 = THREE.Vector3;
  // (the lumps: boughs of the crown, laid round it by the golden angle, each a small dome of its own)
  const bough = Array.from({ length: 11 }, (_, i) => { const y = 1 - (i + 0.4) / 11 * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; return new T3(Math.cos(a) * r, y, Math.sin(a) * r); });
  const lump = (v: THREE.Vector3) => { let b = 0; for (const t of bough) { const d = v.distanceTo(t) / 0.72; if (d < 1) b = Math.max(b, Math.sqrt(1 - d * d)); } return b; };
  const v = new T3(), size = tufts ? 0.84 : 1, put = (i: number) => {
    v.fromBufferAttribute(S, i).normalize(); const key = v.toArray().map((q) => q.toFixed(3)).join(); let k = at.get(key); if (k !== undefined) return k;
    const b = lump(v), r = (0.80 + 0.22 * b) * size; k = P.length / 3; P.push(v.x * r, v.y * r, v.z * r); N.push(v.x, v.y, v.z); K.push(b * (tufts ? 0.45 : 1), 0, v.x * 3, v.z * 3); at.set(key, k); return k;
  };
  for (let i = 0; i < S.count; i += 3) { let y = 0; for (let j = 0; j < 3; j++) y += S.getY(i + j) / 3; if (y < -0.62) continue; I.push(put(i), put(i + 1), put(i + 2)); }
  const n = P.length / 3, G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals();
  const M = G.attributes.normal; for (let i = 0; i < n; i++) { v.fromBufferAttribute(M, i).multiplyScalar(0.7).add(new T3(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).multiplyScalar(0.3)).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; }
  for (let i = 0; i < tufts; i++) {
    const h = (q: number) => hash(i * 1.37 + 3, q * 5.3 + tufts), y = 1 - (i + 0.5) / tufts * 1.62, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + h(1) * 0.5, d = new T3(Math.cos(a) * q, y, Math.sin(a) * q), b = lump(d);
    const f = d.clone().add(new T3(h(2) - 0.5, h(3) - 0.35, h(4) - 0.5).multiplyScalar(1.15)).normalize(), u = new T3(h(5) - 0.5, h(6) - 0.5, h(7) - 0.5).cross(f).normalize(), w = f.clone().cross(u), c = d.clone().multiplyScalar(0.80 + 0.20 * b + 0.10 * h(8));
    const long = 1.55 * Math.sqrt(1 / tufts) * (0.95 + 0.7 * h(9)) * 2.05, wide = long * (0.55 + 0.25 * h(10)), nn = d.clone().multiplyScalar(0.45).add(f.clone().multiplyScalar(0.70)).normalize(), lit = 0.35 + 0.65 * b * (0.62 + 0.38 * h(11)), o = P.length / 3;
    // (a kite, its middle pushed out and its tip hanging)
    for (const [x, z, up] of [[-long * 0.5, 0, 0], [-long * 0.05, wide * 0.5, 0.03], [long * 0.62, 0, -0.10], [0, -wide * 0.5, 0.03]]) { const g = c.clone().addScaledVector(u, x).addScaledVector(w, z).addScaledVector(f, up); P.push(g.x, g.y, g.z); N.push(nn.x, nn.y, nn.z); K.push(lit * (x < -0.3 * long ? 0.72 : x > 0.3 * long ? 1.1 : 1), -1, x * 3 + h(12) * 6, z * 3 + h(13) * 6); }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  if (trunk) for (let j = 0; j < 3; j++) { const a = j * 2.0944, b = a + 2.0944; const o = P.length / 3; for (const [q, y, r] of [[a, -0.04, 0.040], [b, -0.04, 0.040], [b, 0.9, 0.022], [a, 0.9, 0.022]]) { P.push(Math.cos(q) * r, y, Math.sin(q) * r); N.push(Math.cos(q), 0, Math.sin(q)); K.push(0, 1, 0, 0); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g;
}

interface Cell { box: THREE.Box3; x: number; z: number; /** how high its leaves reach without a gap, about */ over: number; a: Float32Array; n: number; d: number }
let hooked = false; const all = new Set<WeakRef<Crowns2>>();   // (as long as their sea is kept)
/** The crowns under `group`. trees: all that stand now, given again by fill() when some are felled. */
export class Crowns2 {
  private meshes: THREE.Mesh[] = []; private arr: THREE.InstancedInterleavedBuffer[] = []; private cells: Cell[] = []; private from: number[]; private to: number[];
  private eye = new THREE.Vector3(1e9, 0, 0); private way = new THREE.Vector3(); private cam: THREE.Camera | null = null; private lens = 0; private stale = true; private f = new THREE.Frustum();
  /** LAB */ stats = { trees: 0, drawn: [0, 0, 0], packs: 0, hidden: 0 };
  constructor(private group: THREE.Group) {
    this.from = [CROWN.from, STEP[0], STEP[1]]; this.to = [STEP[0] * OVER, STEP[1] * OVER, 1e9];
    quietly(() => {
      [[1, 96, 1], [0, 40, 1], [0, 8, 0]].forEach(([cut, tufts, trunk], i) => {
        const g = crownGeo(cut, tufts, !!trunk), m = look2Mat(mat(VS, AIRLIT + AIRLIT2 + FS, { uniforms: { ...ground2Uniforms(), uM2Zoom: M2ZOOM, uCrownK: { value: KIND.map((k) => new THREE.Vector3(...k)) }, uCrownC: { value: TINT.map((k) => new THREE.Vector3(...k)) },
          uCrownD: { value: new THREE.Vector4(this.from[i], i ? this.from[i] * (OVER - 1) * 0.65 : CROWN.full - CROWN.from - 9, i < 2 ? STEP[i] : 0, i ? 0 : 1) } }, opts: { side: THREE.DoubleSide, alphaToCoverage: true, name: 'crown ' + i } }));
        look2Own.add(m); const o = new THREE.Mesh(g, m); o.name = 'crowns2'; o.visible = false; o.frustumCulled = false; o.matrixAutoUpdate = false; o.raycast = () => {}; o.userData.decor = true; group.add(o); this.meshes.push(o); this.room(i, 256);
      });
    });
    all.add(new WeakRef(this)); if (!hooked) models2Views.push((eye, zoom, cam) => { for (const r of all) { const c = r.deref(); if (!c) all.delete(r); else if (c.group.parent) c.view(eye, zoom, cam); } }); hooked = true;
  }
  private room(i: number, n: number) {
    quietly(() => { const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 8), 8, 1); b.setUsage(THREE.DynamicDrawUsage); const g = this.meshes[i].geometry as THREE.InstancedBufferGeometry; g.dispose(); g.setAttribute('aP', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aQ', new THREE.InterleavedBufferAttribute(b, 4, 4)); this.arr[i] = b; });
  }
  fill(trees: Iterable<CrownTree>) {
    const by = new Map<number, number[]>(), C = 40; let n = 0;
    for (const t of trees) { const k = Math.floor(t.x / C) * 4096 + Math.floor(t.z / C); let l = by.get(k); if (!l) by.set(k, l = []); l.push(t.x, t.y, t.z, t.h, t.w, hash(t.x * 3.1, t.z * 2.7) * 6.28, t.g >> 1, hash(t.x * 7.3 + 1, t.z * 1.9)); n++; }
    this.cells = [...by.values()].map((l) => { const box = new THREE.Box3(), a = new Float32Array(l), v = new THREE.Vector3(); for (let i = 0; i < l.length; i += 8) { const r = l[i + 4] * 0.7 + 1; box.expandByPoint(v.set(l[i] - r, l[i + 1], l[i + 2] - r)); box.expandByPoint(v.set(l[i] + r, l[i + 1] + l[i + 3] * 1.35 + 1, l[i + 2] + r)); } let over = 0; for (let i = 0; i < l.length; i += 8) over += (l[i + 1] + l[i + 3] * 0.8) * 8 / l.length; const c = box.getCenter(v); return { box, x: c.x, z: c.z, over, a, n: l.length / 8, d: 0 }; });
    this.stats.trees = n; this.stale = true;
  }
  /** What this camera sees, laid out again once it has gone a few metres or turned a few degrees since. */
  private view(eye: THREE.Vector3, zoom: number, cam: THREE.Camera) {
    const e = cam.matrixWorld.elements, dot = -(e[8] * this.way.x + e[9] * this.way.y + e[10] * this.way.z);
    if (!this.stale && cam === this.cam && this.lens === zoom && eye.distanceToSquared(this.eye) < 4 && dot > 0.9994) return;
    this.stale = false; this.cam = cam; this.lens = zoom; this.eye.copy(eye); this.way.set(-e[8], -e[9], -e[10]); this.stats.packs++;
    frustumOf(cam, this.f); for (const p of this.f.planes) p.constant += 3; const SL = 2.5, n = [0, 0, 0];
    // (what stands behind two whole squares of wood that rise higher before the eye is not to be seen, over them nor between their trunks: nearly all of
    //  it for who stands in the forest or on the shore. ONE, TWO: by degree round the eye, how high the highest and the next rise)
    ONE.fill(-1e9); TWO.fill(-1e9); for (const c of this.cells) c.d = Math.hypot(c.x - eye.x, c.z - eye.z); this.cells.sort((a, b) => a.d - b.d); this.stats.hidden = 0;
    // (and in the wood itself, tree by tree: what five crowns within 55 m stand before)
    DEEP.fill(-1e9); for (const c of this.cells) { if (c.d > 90) break; const A = c.a; for (let o = 0; o < A.length; o += 8) {
      const dx = A[o] - eye.x, dz = A[o + 2] - eye.z, d = Math.hypot(dx, dz); if (d < 8 || d > 55) continue; const up = (A[o + 1] + A[o + 3] * 0.8 - eye.y) / d, az = Math.atan2(dz, dx) * 57.2958 + 720, wide = A[o + 4] * 0.3 / d * 57.2958;
      for (let i = Math.ceil(az - wide); i <= az + wide; i++) { const k = (i % 360) * 5; if (up <= DEEP[k]) continue; let j = k; while (j < k + 4 && DEEP[j + 1] < up) { DEEP[j] = DEEP[j + 1]; j++; } DEEP[j] = up; }   // (the lowest of the five first)
    } }
    for (const c of this.cells) {
      if (c.d > 45) {
        const az = Math.atan2(c.z - eye.z, c.x - eye.x) * 57.2958 + 720, wide = Math.asin(Math.min(1, 30 / c.d)) * 57.2958 + 1, slim = Math.asin(15 / c.d) * 57.2958, up = (c.box.max.y + 1 - eye.y) / (c.d + (c.box.max.y > eye.y ? -28 : 28)), low = (c.over - eye.y) / (c.d + (c.over > eye.y ? 20 : -20));
        let seen = false; for (let i = Math.floor(az - wide); i <= az + wide && !seen; i++) seen = TWO[i % 360] < up;
        if (c.n > 75) for (let i = Math.ceil(az - slim); i <= az + slim; i++) { const k = i % 360; if (low > ONE[k]) { TWO[k] = ONE[k]; ONE[k] = low; } else if (low > TWO[k]) TWO[k] = low; }
        if (!seen) { this.stats.hidden++; continue; }
      }
      const near = Math.max(0, Math.hypot(Math.max(c.box.min.x - eye.x, 0, eye.x - c.box.max.x), Math.max(c.box.min.z - eye.z, 0, eye.z - c.box.max.z)));
      const wide = _b.copy(c.box).expandByScalar(near * 0.035); if (!inView(this.f, wide)) continue;
      for (let i = 0; i < c.n; i++) {
        const o = i * 8, A = c.a, d = Math.sqrt((A[o] - eye.x) ** 2 + (A[o + 1] - eye.y) ** 2 + (A[o + 2] - eye.z) ** 2);
        if (d > 45 && A[o + 1] + A[o + 3] > eye.y - 4) { const az = Math.atan2(A[o + 2] - eye.z, A[o] - eye.x) * 57.2958 + 720, up = (A[o + 1] + A[o + 3] * 1.35 - eye.y) / d, w = A[o + 4] * 0.6 / d * 57.2958; if (DEEP[(Math.floor(az) % 360) * 5] > up && DEEP[(Math.floor(az - w) % 360) * 5] > up && DEEP[(Math.floor(az + w) % 360) * 5] > up) continue; }
        for (let l = 0; l < 3; l++) if ((d + SL) * zoom > this.from[l] && (d - SL) * zoom < this.to[l]) {
          if (this.arr[l].count <= n[l]) { const old = this.arr[l].array; this.room(l, n[l] * 2); this.arr[l].array.set(old); }
          this.arr[l].array.set(A.subarray(o, o + 8), n[l]++ * 8);
        }
      }
    }
    this.meshes.forEach((m, l) => { const g = m.geometry as THREE.InstancedBufferGeometry, b = this.arr[l]; g.instanceCount = n[l]; m.visible = n[l] > 0; b.clearUpdateRanges(); b.addUpdateRange(0, n[l] * 8); b.needsUpdate = true; });
    this.stats.drawn = n;
  }
}
const _b = new THREE.Box3(), ONE = new Float32Array(360), TWO = new Float32Array(360), DEEP = new Float32Array(1800);
