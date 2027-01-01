// What the trial's shapes (shapes.ts) are drawn with, and how they become meshes: the island's own stuffs as its models have them (bark of its
// firewood, drift wood, cut ends, dry pandanus, cord, shell, stone: render/models2.ts), so a piece here is the same wood as what lies about. Call inside quietly().
import * as THREE from 'three';
import { mat as plain, U } from '../render/common';
import { bank, models2Ready, MODELS2, type Model } from '../render/models2';
import { castStuff, stuffMat, type Stuff } from '../render/models2-mat';
import { mulberry32 } from '../core/math';
import { quietly } from '../core/quietly';
import type { Form, Mat, Part } from './shapes';

const FROM: Partial<Record<Mat, [string, string]>> = { drift: ['ryuboku', 'drift'], bark: ['takigi', 'bark'], end: ['takigi', 'end'], pand: ['adan-ha', 'pand'], husk: ['nawa', 'husk'], shell: ['kai', 'shell'], rock: ['ishi', 'rock'] };
const GREY: Record<Mat, [number, number, number]> = { bark: [0.26, 0.21, 0.16], drift: [0.46, 0.42, 0.36], end: [0.55, 0.42, 0.27], pand: [0.42, 0.33, 0.2], husk: [0.36, 0.28, 0.18], shell: [0.8, 0.77, 0.7], rock: [0.5, 0.48, 0.44], sand: [1, 1, 1] };
const SAND: Stuff = { name: 'isle-sand', map: null, nrm: null, rmap: null, emap: null, ns: 0, rough: 0.95, spec: 0.1, trans: 0, tri: 0, both: false, cut: 0, nb: false, sway: false, pbr: false };
/** Grains, as the dug sand has them: a small picture of our own, light and slope, laid on by metres. */
function grains(): { map: THREE.Texture; nrm: THREE.Texture } {
  const N = 128, r = mulberry32(0x73616e64), h = new Float32Array(N * N), a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4), at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)];
  for (const [cell, k] of [[32, 0.5], [8, 0.45], [3, 0.6], [1, 0.5]]) { const M = Math.ceil(N / cell), g = Float32Array.from({ length: M * M }, () => r() - 0.5), q = (x: number, y: number) => g[(y % M) * M + x % M]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * M, v = y / N * M, i = Math.floor(u), j = Math.floor(v), f = u - i, e = v - j; h[y * N + x] += k * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - e) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * e); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, l = Math.max(150, Math.min(255, 226 + 60 * at(x, y))); a[o] = l; a[o + 1] = l * 0.985; a[o + 2] = l * 0.96; a[o + 3] = 255; b[o] = 128 + 90 * (at(x - 1, y) - at(x + 1, y)); b[o + 1] = 128 + 90 * (at(x, y - 1) - at(x, y + 1)); b[o + 2] = 235; b[o + 3] = 255; }
  const t = (d: Uint8Array) => { const o = new THREE.DataTexture(d, N, N); o.wrapS = o.wrapT = THREE.RepeatWrapping; o.magFilter = THREE.LinearFilter; o.minFilter = THREE.LinearMipmapLinearFilter; o.generateMipmaps = true; o.needsUpdate = true; return o; }; return { map: t(a), nrm: t(b) };
}
/** Every material: as it is, and as a shade (pale: what touches nothing yet). */
export interface Bulk { of(m: Mat, pale?: boolean): THREE.Material; cast: THREE.Material | null; log: Model | null; real: boolean }
const ALL: Mat[] = ['bark', 'drift', 'end', 'pand', 'husk', 'shell', 'rock', 'sand'];

/** (without the made models: a flat colour in the page's old light) */
const flat = (m: Mat, pale: boolean) => plain('attribute vec4 color; varying vec3 vWp, vN, vC; void main(){ mat4 mm = modelMatrix;\n#ifdef USE_INSTANCING\n mm = mm * instanceMatrix;\n#endif\n vec4 w = mm * vec4(position, 1.0); vWp = w.xyz; vN = normalize(mat3(mm) * normal); vC = color.rgb * 4.0; gl_Position = projectionMatrix * viewMatrix * w; }',
  'uniform vec3 uTone; varying vec3 vWp, vN, vC; void main(){ gl_FragColor = vec4(shade(sqrt(vC * uTone), vWp, normalize(vN), 0.0), 1.0); }', { uniforms: { ...U, uTone: { value: new THREE.Vector3(...GREY[m]).multiplyScalar(pale ? 0.2 : 0.5) } }, opts: { side: THREE.DoubleSide } });

export function bulkOf(then: (b: Bulk) => void) {
  const stuffs = new Map<Mat, Stuff>([['sand', MODELS2 ? { ...SAND, ...quietly(grains), ns: 0.9, tri: 2.6 } : SAND]]), made = new Map<string, THREE.Material>(); let log: Model | null = null;
  const done = () => {
    const b: Bulk = { real: MODELS2, log, cast: MODELS2 ? castStuff(false) : null, of(m, pale = false) { const k = m + (pale ? '~' : ''); let o = made.get(k); if (!o) { const s = stuffs.get(m); o = quietly(() => (s ? stuffMat(pale ? { ...s, name: `isle-${s.name}` } : s, pale ? { plant: true, key: 'isle', tint: new THREE.Color(0.42, 0.34, 0.28) } : {}) : flat(m, pale))); made.set(k, o); } return o; } };
    if (!MODELS2) return then(b);
    const g = quietly(() => geoOf({ mat: 'sand', p: [0, 0, 0, 0, 0, 0, 0, 0, 0], n: [0, 1, 0, 0, 1, 0, 0, 1, 0], c: Array(12).fill(1), t: Array(6).fill(0), i: [0, 1, 2] }));
    void models2Ready(ALL.map((m) => ({ geo: g, mat: b.of(m) }))).then(() => { g.dispose(); then(b); });
  };
  if (!MODELS2) return done();
  const want = [...new Set(Object.values(FROM).map((f) => f![0]))]; let left = want.length;
  for (const id of want) bank(id, (m) => {
    if (id === 'ryuboku') log = m;
    for (const s of Object.values(m.states)) for (const p of s.near) for (const k of ALL) { const f = FROM[k]; if (f && f[0] === id && p.stuff.name === f[1] && !stuffs.has(k)) stuffs.set(k, p.stuff); }
    if (!--left) done();
  }, true);
}

const B = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
/** Fills a geometry's arrays from a lump, as the made models have them: colour at a quarter, which way it is open and how much, how much ground it sees. */
export function geoOf(q: Part): THREE.BufferGeometry {
  const n = q.p.length / 3, g = new THREE.BufferGeometry(), c = new Float32Array(n * 4), ao = new Uint8Array(n * 4), nb = new Uint8Array(n * 4);
  for (let k = 0; k < n; k++) { const o = q.c[k * 4 + 3], ny = q.n[k * 3 + 1]; for (let j = 0; j < 3; j++) { c[k * 4 + j] = q.c[k * 4 + j] / 4; ao[k * 4 + j] = B(q.n[k * 3 + j] * 0.5 + 0.5); } c[k * 4 + 3] = 1; ao[k * 4 + 3] = B(0.25 + 0.7 * o); nb[k * 4] = B((0.5 - 0.5 * ny) * 0.9 * o); nb[k * 4 + 1] = 60; nb[k * 4 + 2] = 52; nb[k * 4 + 3] = 44; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.t), 2));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('_ao', new THREE.BufferAttribute(ao, 4, true)); g.setAttribute('_nb', new THREE.BufferAttribute(nb, 4, true)); g.setIndex(q.i); return g;
}
const noRay = () => {}, ID = new THREE.Matrix4();
/** One mesh as the island's shaders want it (one instance; its colour says: not seen through, all there). */
export function meshOf(geo: THREE.BufferGeometry, m: THREE.Material, faint = 0): THREE.InstancedMesh {
  const o = new THREE.InstancedMesh(geo, m, 1); o.setMatrixAt(0, ID); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array([faint, 1, 0]), 3); o.raycast = noRay; o.userData.decor = true; o.frustumCulled = false; return o;
}
/** Its shadow: drawn into the shadow map alone. */
export function casterOf(geo: THREE.BufferGeometry, cast: THREE.Material): THREE.Mesh { const o = new THREE.Mesh(geo, cast); o.raycast = noRay; o.layers.mask = 0; o.userData.decor = true; o.frustumCulled = false; return o; }

/** Puts a lump, moved by m, onto the end of another. */
export function pour(into: Part, q: Part, m: THREE.Matrix4) {
  const e = m.elements, b = into.p.length / 3, sx = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, sy = e[4] ** 2 + e[5] ** 2 + e[6] ** 2, sz = e[8] ** 2 + e[9] ** 2 + e[10] ** 2;
  for (let k = 0; k < q.p.length; k += 3) {
    const x = q.p[k], y = q.p[k + 1], z = q.p[k + 2], u = q.n[k] / sx, v = q.n[k + 1] / sy, w = q.n[k + 2] / sz; into.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    const a = e[0] * u + e[4] * v + e[8] * w, c = e[1] * u + e[5] * v + e[9] * w, d = e[2] * u + e[6] * v + e[10] * w, l = Math.hypot(a, c, d) || 1; into.n.push(a / l, c / l, d / l);
  }
  for (const v of q.c) into.c.push(v); for (const v of q.t) into.t.push(v); for (const v of q.i) into.i.push(v + b);
}
export const empty = (mat: Mat): Part => ({ mat, p: [], n: [], c: [], t: [], i: [] });
/** One outline of all lumps, for the shadow. */
export const outline = (f: Form): Part => { const o = empty('sand'); for (const q of f) pour(o, q, ID); return o; };
