// Small things lying and growing on the island's ground, look 2 only (render/look.ts): shells, coral bits and pebbles on
// the sand, fallen leaves and twigs under the trees and blown out from them, tufts of grass, beach morning glory
// (グンバイヒルガオ) running over the upper beach. Decoration and nothing else: no resident, no path, no list of solids and
// no save knows of any of it, and it is not there with the look off.
//  - Where each lies comes from the place itself (a hash of its square metre), never from the island's random numbers, so
//    the same bits lie in the same places every time.
//  - Only what is near the camera exists: squares of ground are worked out as they come near (and kept), and gathered into
//    one instanced mesh a kind — eight draws. Each shrinks into the ground at a distance of its own, so none pops.
//  - Of what is gathered each camera draws the squares it sees (view: main.ts, just before it draws, as the plants:
//    ocean/plant-cull.ts). The shadows of the taller kinds are thrown by meshes of their own, which hold all of them and
//    which no camera draws: a tuft behind the camera still throws its shadow into the picture.
//  - Things taller than a leaf keep clear of what is solid, of the residents' homes and of their work; and nothing at all
//    lies on their floors, the dug plots, by the fire or on the ways between them (kept: residents.ts keptOff).
import * as THREE from 'three';
import { mat } from '../render/common';
import { AIRLIT } from '../render/airlit';
import { AIRLIT2, look2Mat, quietIds } from '../render/light2';
import { OPEN2 } from '../render/open2';
import { frustumOf, inView } from './plant-cull';
import { ground2Uniforms, SAND2 } from '../render/ground2';

type Rnd = () => number;
const rnd = (a: number): Rnd => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cellSeed = (i: number, j: number, k: number) => Math.imul(i, 0x1f123bb5) ^ Math.imul(j, 0x5f356495) ^ Math.imul(k + 1, 0x2545f491);
type V = [number, number, number];
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- the shapes ---------- */
// (leaf: 0 a solid thing, 1 a leaf the light comes through; uv: along a leaf's middle and across it, for its veins)
export class Shape {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = []; s: number[] = []; i: number[] = [];
  v(p: V, n: V, c: V, leaf: number, sway: number, u = 0, w = 0) { this.p.push(...p); const l = Math.hypot(...n) || 1; this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...c); this.u.push(u, w); this.s.push(sway, leaf); return this.p.length / 3 - 1; }
  tri(...k: number[]) { this.i.push(...k); }
  geo() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('aCol', new F(this.c, 3)); g.setAttribute('aUv', new F(this.u, 2)); g.setAttribute('aSl', new F(this.s, 2)); g.setIndex(this.i); return g;
  }
  smooth(from = 0) {   // (normals from the faces, over what was added since `from`)
    const N = new Float64Array(this.p.length), P = this.p;
    for (let t = 0; t < this.i.length; t += 3) {
      const [a, b, c] = [this.i[t] * 3, this.i[t + 1] * 3, this.i[t + 2] * 3]; if (a / 3 < from) continue;
      const e: V = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], f: V = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += x[k];
    }
    for (let q = from * 3; q < P.length; q += 3) { const l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; for (let k = 0; k < 3; k++) this.n[q + k] = N[q + k] / l; }
  }
}
const mul = (c: V, k: number): V => [c[0] * k, c[1] * k, c[2] * k];
// a pebble or a worn bit of coral: a lump, flat beneath, half buried
function pebble() {
  const S = new Shape(), r = rnd(11), R = 7, L = 2;
  const top = S.v([0, 0.62, 0], [0, 1, 0], [1, 1, 1], 0, 0);
  for (let l = 1; l <= L; l++) for (let k = 0; k < R; k++) { const a = (k + l * 0.5) / R * 6.283, e = l / L, q = Math.sin(e * 1.75) * (0.88 + r() * 0.24), y = Math.cos(e * 1.75) * 0.62; S.v([Math.cos(a) * q, y, Math.sin(a) * q], [0, 1, 0], mul([1, 1, 1], 0.72 + 0.28 * Math.max(0, y) / 0.62 + r() * 0.05), 0, 0); }
  for (let k = 0; k < R; k++) S.tri(top, 1 + (k + 1) % R, 1 + k);
  for (let l = 0; l < L - 1; l++) for (let k = 0; k < R; k++) { const a = 1 + l * R + k, b = 1 + l * R + (k + 1) % R, c = a + R, d = b + R; S.tri(a, b, d, a, d, c); }
  S.smooth(); return S.geo();
}
// half a cockle, lying hollow side down: ribs fanned from the hinge
function shell() {
  const S = new Shape(), K = 9;
  const h = S.v([0, 0.10, -0.62], [0, 1, -0.6], [0.86, 0.80, 0.76], 0, 0);
  for (const [q, y] of [[0.5, 0.40], [0.86, 0.30], [1, 0.0]] as const) for (let k = 0; k < K; k++) {
    const a = -1.22 + 2.44 * k / (K - 1), rib = k % 2 ? 1 : 0.94, x = Math.sin(a) * q * rib, z = -0.62 + Math.cos(a) * q * 1.32 * rib;
    S.v([x, y * (1 - 0.45 * (Math.abs(a) / 1.22) ** 2) * (k % 2 ? 1.06 : 0.92), z], [0, 1, 0], mul([1, 0.97, 0.94], (k % 2 ? 1 : 0.84) * (q === 0.5 ? 0.95 : 1)), 0, 0);
  }
  for (let k = 0; k < K - 1; k++) { S.tri(h, 1 + k, 2 + k); for (let l = 0; l < 2; l++) { const a = 1 + l * K + k; S.tri(a, a + K, a + 1, a + 1, a + K, a + K + 1); } }
  S.smooth(); return S.geo();
}
function tube(S: Shape, P: V[], r: number[], c: V, seg = 5, sway: number[] = []) {
  const from = S.p.length / 3;
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
    const s: V = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [-d[2] / Math.hypot(d[0], d[2]), 0, d[0] / Math.hypot(d[0], d[2])], t: V = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    for (let k = 0; k < seg; k++) { const q = k / seg * 6.283, n: V = [s[0] * Math.cos(q) + t[0] * Math.sin(q), s[1] * Math.cos(q) + t[1] * Math.sin(q), s[2] * Math.cos(q) + t[2] * Math.sin(q)]; S.v([p[0] + n[0] * r[i], p[1] + n[1] * r[i], p[2] + n[2] * r[i]], n, c, 0, sway[i] ?? 0); }
    if (i) for (let k = 0; k < seg; k++) { const a0 = from + (i - 1) * seg + k, b0 = from + (i - 1) * seg + (k + 1) % seg; S.tri(a0, b0, b0 + seg, a0, b0 + seg, a0 + seg); }
  });
}
// a stone half sunk in the sand, worn round: two rings and a crown, its faces a little uneven
function stone() {
  const S = new Shape(), r = rnd(29), R = 11, L = 5;
  const top = S.v([0, 0.66, 0], [0, 1, 0], [0.56, 0.53, 0.485], 0, 0);
  for (let l = 1; l <= L; l++) for (let k = 0; k < R; k++) { const a = (k + l * 0.5) / R * 6.283, e = l / L * 1.95, w = 1 + 0.13 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 3 + l) + (r() - 0.5) * 0.07, q = Math.pow(Math.sin(e), 0.8) * w, y = (Math.cos(e) > 0 ? Math.pow(Math.cos(e), 0.85) : Math.cos(e)) * 0.66; S.v([Math.cos(a) * q, y + 0.05 * Math.sin(a * 2 + 2) * q, Math.sin(a) * q * 0.78], [0, 1, 0], mul([0.56, 0.53, 0.485], 0.8 + 0.24 * Math.max(0, y) / 0.66 + (r() - 0.5) * 0.1), 0, 0); }
  for (let k = 0; k < R; k++) S.tri(top, 1 + (k + 1) % R, 1 + k);
  for (let l = 0; l < L - 1; l++) for (let k = 0; k < R; k++) { const a = 1 + l * R + k, b = 1 + l * R + (k + 1) % R, c = a + R, d = b + R; if (l % 2 === 0) S.tri(a, b, c, b, d, c); else S.tri(a, b, c, b, d, c); }
  S.smooth(); return S.geo();
}
// a finger of staghorn coral, broken off and bleached
function coral() {
  const S = new Shape(), c: V = [0.97, 0.95, 0.90];
  tube(S, [[-1, 0.14, 0], [-0.4, 0.2, 0.08], [0.3, 0.2, 0.02], [1, 0.22, -0.14]], [0.17, 0.2, 0.17, 0.07], c, 6);
  tube(S, [[-0.3, 0.2, 0.06], [-0.02, 0.3, 0.42], [0.2, 0.26, 0.72]], [0.15, 0.13, 0.05], c, 5);
  tube(S, [[0.3, 0.2, 0], [0.5, 0.28, -0.34], [0.78, 0.2, -0.55]], [0.14, 0.11, 0.05], c, 5);
  return S.geo();
}
// a dry leaf of the beach forest, curled: eight facets a side of its midrib
function dryLeaf() {
  const S = new Shape(), N = 4;
  for (let i = 0; i <= N; i++) { const t = i / N, z = t * 2 - 1, w = 0.46 * Math.pow(Math.max(0, 1 - Math.abs(z) ** 2.3), 0.72) * (1 - 0.14 * z), y = 0.05 + 0.20 * z * z + 0.10 * z; for (const s of [-1, 0, 1]) S.v([s * w, y + (s ? 0.42 * w * (0.6 + 0.4 * z) : 0), z], [0, 1, 0], mul([1, 1, 1], s ? 1 : 1.12), 1, 0, z, s); }
  for (let i = 0; i < N; i++) for (const s of [0, 1]) { const a = i * 3 + s; S.tri(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  S.smooth();
  tube(S, [[0, 0.10, -1], [0.03, 0.02, -1.35]], [0.02, 0.012], [0.8, 0.7, 0.6], 3); return S.geo();
}
function twig() {
  const S = new Shape(), c: V = [1, 1, 1];
  tube(S, [[-1, 0.03, 0], [-0.35, 0.05, 0.07], [0.3, 0.04, -0.03], [1, 0.07, 0.10]], [0.028, 0.026, 0.02, 0.008], c, 4); tube(S, [[-0.3, 0.05, 0.06], [0.0, 0.10, 0.28], [0.22, 0.06, 0.46]], [0.018, 0.013, 0.005], c, 3); return S.geo();
}
// a tuft of beach grass: blades from one foot, arching out, dry ones among them (unit: its height)
function tuft(n: number, seg: number, seed: number, wide: number, thin: number) {
  const S = new Shape(), r = rnd(seed);
  for (let b = 0; b < n; b++) {
    const a = r() * 6.283, q = Math.pow(r(), 0.7) * 0.2 * wide, ln = 0.55 + r() * 0.55, out = (0.12 + r() * 0.62) * wide, ca = Math.cos(a), sa = Math.sin(a), dry = r() < 0.24, w = thin * (0.75 + r() * 0.5), tw = (r() - 0.5) * 1.6;
    const c0: V = [0.30, 0.37, 0.14], c1: V = dry ? [0.72, 0.66, 0.40] : r() < 0.5 ? [0.52, 0.62, 0.26] : [0.42, 0.55, 0.22], k = 0.85 + r() * 0.3; let last = -1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, e = Math.pow(t, 2.0) * out * ln, y = ln * t * (1 - 0.22 * t * t * (0.4 + out)) - 0.02, x = ca * (q + e), z = sa * (q + e), ww = w * (1 - Math.pow(t, 1.7)) + 0.0006, sx = -Math.sin(a + tw * t), sz = Math.cos(a + tw * t);
      const c = mul([c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t], k), nn: V = [ca * -0.5, 0.75, sa * -0.5];
      const A = S.v([x - sx * ww, y, z - sz * ww], [nn[0] - sx * 0.35, nn[1], nn[2] - sz * 0.35], c, 1, t * t, 0, 0);
      if (i < seg) { const B = S.v([x + sx * ww, y, z + sz * ww], [nn[0] + sx * 0.35, nn[1], nn[2] + sz * 0.35], c, 1, t * t, 0, 0); if (last >= 0) S.tri(last, A, B, last, B, last + 1); last = A; } else S.tri(last, A, last + 1);
    }
  }
  return S.geo();
}
// beach morning glory: runners along the sand, a leaf on a stalk every hand's breadth (two-lobed, like a goat's foot), and
// a few pink flowers (m: its true size, about 2.6 m from end to end)
function vine(seed: number, rows = 5) {
  const S = new Shape(), r = rnd(seed);
  const leaf = (at: V, yaw: number, L: number, col: V) => {
    const from = S.p.length / 3, tilt = 0.12 + r() * 0.35, ca = Math.cos(yaw), sa = Math.sin(yaw), rot = (x: number, y: number, z: number): V => { const Y = y * Math.cos(tilt) - z * Math.sin(tilt), Z = y * Math.sin(tilt) + z * Math.cos(tilt); return [at[0] + x * ca - Z * sa, at[1] + Y, at[2] + x * sa + Z * ca]; };
    const edge: [number, number][] = [[0.10, 0.02], [0.42, 0.22], [0.52, 0.56], [0.40, 0.88], [0.20, 0.98]];
    const mid = [0, 0.45, 0.84].map((z) => S.v(rot(0, 0, z * L), [0, 1, 0], mul(col, 1.18), 1, 0.3, z * 2 - 1, 0));
    for (const s of [-1, 1]) { const e = edge.map(([x, z]) => S.v(rot(s * x * L, x * L * 0.30, z * L), [0, 1, 0], col, 1, 0.3, z * 2 - 1, s)); const T = (a: number, b: number, c: number) => (s > 0 ? S.tri(a, c, b) : S.tri(a, b, c)); T(mid[0], e[0], e[1]); T(mid[0], e[1], mid[1]); T(mid[1], e[1], e[2]); T(mid[1], e[2], e[3]); T(mid[1], e[3], mid[2]); T(mid[2], e[3], e[4]); }
    S.smooth(from); for (let k = from; k < S.p.length / 3; k++) if (S.n[k * 3 + 1] < 0) for (let j = 0; j < 3; j++) S.n[k * 3 + j] *= -1;
  };
  for (let q = 0; q < rows; q++) {
    let x = -1.25 + r() * 0.5, z = (q - (rows - 1) / 2) * 0.27 + (r() - 0.5) * 0.2, a = (r() - 0.5) * 0.5; const P: V[] = [], n = 13;
    for (let i = 0; i < n; i++) { P.push([x, 0.012 + 0.018 * Math.abs(Math.sin(i * 1.7 + q)), z]); a += (r() - 0.5) * 0.5 - z * 0.12; x += Math.cos(a) * 0.19; z += Math.sin(a) * 0.19; }
    tube(S, P, P.map((_, i) => 0.0065 * (1 - 0.6 * i / n)), [0.50, 0.29, 0.17], 4);
    for (let i = 1; i < n; i++) for (const s of r() < 0.9 ? [-1, 1] : [r() < 0.5 ? -1 : 1]) {
      const p = P[i], h = 0.035 + r() * 0.07, an = Math.atan2(P[i][2] - P[i - 1][2], P[i][0] - P[i - 1][0]) + s * (0.7 + r() * 0.7), d = 0.03 + r() * 0.05, t: V = [p[0] + Math.cos(an) * d, h, p[2] + Math.sin(an) * d];
      const L = (0.078 + r() * 0.042) * (i > n - 3 ? 0.62 : 1), young = i > n - 3 || r() < 0.18, col: V = young ? [0.46, 0.60, 0.24] : r() < 0.07 ? [0.62, 0.56, 0.24] : [0.20 + r() * 0.06, 0.37 + r() * 0.08, 0.16];
      { const w = 0.0028, k0 = S.v([p[0] - w, p[1], p[2]], [0, 1, 0], [0.42, 0.42, 0.2], 1, 0), k1 = S.v([p[0] + w, p[1], p[2]], [0, 1, 0], [0.42, 0.42, 0.2], 1, 0), k2 = S.v(t, [0, 1, 0], [0.42, 0.46, 0.2], 1, 0.3); S.tri(k0, k2, k1); }
      leaf(t, an - Math.PI / 2, L, col);
    }
    if (r() < 0.85) for (let f = 0; f < 2; f++) {
      const p = P[3 + Math.floor(r() * 8)], c: V = [p[0] + (r() - 0.5) * 0.12, 0.085 + r() * 0.035, p[2] + (r() - 0.5) * 0.12], tx = (r() - 0.5) * 0.7, tz = (r() - 0.5) * 0.7, K = 10, R = 0.034 + r() * 0.008;
      const o = S.v([c[0], c[1] - 0.030, c[2]], [0, 1, 0], [0.62, 0.20, 0.42], 1, 0.4), ring: number[][] = [[], []];
      for (const [l, q2, y] of [[0, 0.4, 0], [1, 1, 0.012]] as const) for (let k = 0; k < K; k++) { const an = k / K * 6.283, rr = R * q2 * (k % 2 && l ? 0.93 : 1), dx = Math.cos(an) * rr, dz = Math.sin(an) * rr; ring[l].push(S.v([c[0] + dx, c[1] + y - dx * tx - dz * tz, c[2] + dz], [Math.cos(an) * -0.4 + tx, 1, Math.sin(an) * -0.4 + tz], l ? (k % 2 ? [0.90, 0.58, 0.78] : [0.93, 0.66, 0.84]) : [0.78, 0.34, 0.60], 1, 0.4)); }
      for (let k = 0; k < K; k++) { const m = (k + 1) % K; S.tri(o, ring[0][m], ring[0][k], ring[0][k], ring[0][m], ring[1][m], ring[0][k], ring[1][m], ring[1][k]); }
    }
  }
  return S.geo();
}

/** For the kinds that lie elsewhere (ocean/tide2.ts). */
export const bitShapes = { shell, coral, tube };

/* ---------- how they are drawn ---------- */
const bitMat = () => mat(
  `attribute vec3 aCol; attribute vec2 aUv; attribute vec2 aSl; attribute vec4 aI; varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec3 vUl;
   void main(){
     vec3 o = instanceMatrix[3].xyz; float d = distance(o, uCamPos), k = 1.0 - smoothstep(aI.w * 0.8, aI.w, d);   // (each gone into the ground by a distance of its own)
     vec4 w = instanceMatrix * vec4(position * k, 1.0);
     float ph = o.x * 0.9 + o.z * 0.7, wk = clamp(uWind.z / 10.0, 0.0, 1.8);
     w.xz += (vec2(sin(uTime * 1.7 + ph), cos(uTime * 1.4 + ph * 1.3)) * (0.012 + 0.03 * wk) + uWind.xy * wk * 0.05) * aSl.x * k;
     vWp = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vCol = aCol * aI.rgb; vUl = vec3(aUv, aSl.y);
     gl_Position = projectionMatrix * viewMatrix * w; }`,
  `${AIRLIT}${AIRLIT2}${OPEN2}
   varying vec3 vWp; varying vec3 vN; varying vec3 vCol; varying vec3 vUl;
   void main(){
     vec3 n = normalize(vN); float back = gl_FrontFacing ? 0.0 : 1.0, fw = fwidth(vUl.x) + fwidth(vUl.y), leaf = vUl.z; if (back > 0.5) n = -n;
     n = normalize(mix(n, n + vec3(0.0, 0.5, 0.0), leaf));
     // (a leaf's midrib and the veins from it, as far as a pixel can show them)
     float rib = (1.0 - smoothstep(0.0, 0.1, abs(vUl.y))) * step(1e-4, abs(vUl.x) + abs(vUl.y)), lat = smoothstep(0.7, 1.0, abs(fract(vUl.x * 5.0 - abs(vUl.y) * 1.3) - 0.5) * 2.0) * step(1e-4, abs(vUl.x) + abs(vUl.y));
     vec3 alb = vCol * (1.0 + (0.16 * rib + 0.1 * lat) * (1.0 - smoothstep(0.06, 0.25, fw)) * leaf);
     float vis = l2Vis(vWp, n, 0.012, 1.0); vec4 op = open2At(vWp + vec3(0.0, 0.05, 0.0));
     float wt = s2Wet() * smoothstep(0.25, 0.75, op.w); alb *= mix(vec3(1.0), vec3(0.62, 0.66, 0.60), wt * (1.0 - 0.3 * leaf));   // (rain: as the ground they lie on)
     vec3 c = airLit2(alb, n, vWp, 0.6 * leaf, vis, op.w * mix(0.8, 1.0, smoothstep(-0.4, 0.7, n.y))); float am = l2Amb;
     c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.72, 0.82, 0.80), 0.5 * uNight * leaf);   // (green is not seen by the moon: the same as in the leaves of the trees)
     c = l2Sheen(c, n, vWp, mix(0.6, 0.45, wt), mix(0.35, 0.14 - 0.09 * leaf, wt), vis, op.w); l2Amb = am;
     gl_FragColor = vec4(fogIt(c, vWp), l2Alpha()); }`, { opts: { side: THREE.DoubleSide } });

/* ---------- where they are ---------- */
export interface Kind { name: string; geo: () => THREE.BufferGeometry; cell: number; R: number; max: number; /** it throws a shadow: with this much of it (blades come one after another) */ cast?: number; put: (x: number, z: number, r: Rnd, G: Ground, out: Put) => void; tries: number;
  /** at the foot of a shrub: what gathers there. at(x, z): the ground there (null: not to lie there); R: how wide the shrub is */ foot?: (s: Shrub, r: Rnd, at: (x: number, z: number, clear?: number) => Ground | null, out: Put) => void }
export interface Shrub { x: number; z: number; r: number }
type Put = (x: number, z: number, s: number, tint: V, tilt?: number, sink?: number, sy?: number) => void;
interface Ground { h: number; can: number; sand: number; rock: number; edge: number; clear: (r: number) => boolean }
const PALE: V[] = [[0.96, 0.92, 0.84], [0.93, 0.86, 0.77], [0.92, 0.77, 0.68], [0.88, 0.83, 0.75], [0.80, 0.75, 0.67], [0.95, 0.83, 0.77]], GREY: V[] = [[0.60, 0.57, 0.52], [0.70, 0.65, 0.57], [0.50, 0.46, 0.41]];
const DRY: V[] = [[0.60, 0.43, 0.22], [0.70, 0.52, 0.24], [0.46, 0.31, 0.18], [0.54, 0.38, 0.23], [0.62, 0.50, 0.30], [0.38, 0.27, 0.18]], FRESH: V[] = [[0.24, 0.36, 0.13], [0.66, 0.58, 0.18]];
const pick = (a: V[], r: Rnd) => a[Math.floor(r() * a.length)], vary = (c: V, r: Rnd, k = 0.2): V => mul(c, 1 - k / 2 + r() * k);
const drift = (x: number, z: number) => { const a = Math.sin(x * 0.61 + 1.3 * Math.sin(z * 0.37)) * Math.sin(z * 0.53 + 1.1 * Math.sin(x * 0.29)); return 0.5 + 0.5 * a; };   // (0..1: bits lie in drifts)
const onSand = (G: Ground) => G.sand * (1 - G.can) * (1 - G.rock) * sm(0.95, 1.2, G.h);
// (round a shrub: at an angle and so far out of its middle, in its own widths)
const round = (s: Shrub, r: Rnd, a0: number, a1: number): [number, number] => { const a = r() * 6.283, q = s.r * (a0 + (a1 - a0) * r()); return [s.x + Math.cos(a) * q, s.z + Math.sin(a) * q]; };
const KINDS: Kind[] = [
  { name: 'pebble', geo: pebble, cell: 4, R: 13, max: 4200, tries: 90, put: (x, z, r, G, o) => { const s = 0.007 + 0.012 * -Math.log(1 - r() * 0.97); if (r() < onSand(G) * (0.10 + 0.75 * drift(x, z) ** 3)) o(x, z, s, vary(r() < 0.8 ? pick(PALE, r) : pick(GREY, r), r), 0.25, 0.25, 0.6 + r() * 0.5); } },
  { name: 'shell', geo: shell, cell: 4, R: 13, max: 1000, tries: 14, put: (x, z, r, G, o) => { if (r() < onSand(G) * (0.08 + 0.9 * drift(x + 40, z) ** 3)) o(x, z, 0.015 + r() * 0.022, vary(pick(PALE, r), r, 0.12), 0.5, 0.12); } },
  { name: 'coral', geo: coral, cell: 4, R: 15, max: 700, tries: 12, put: (x, z, r, G, o) => { if (r() < onSand(G) * (0.06 + 0.9 * drift(x, z + 70) ** 3)) o(x, z, 0.018 + r() * 0.036, vary(pick(PALE, r), r, 0.14), 0.2, 0.3); } },
  { name: 'leaf', geo: dryLeaf, cell: 4, R: 17, max: 3600, tries: 60, put: (x, z, r, G, o) => { const under = sm(0.25, 0.7, G.can); if (G.h > 0.95 && r() < (under * 0.62 + sm(0.02, 0.5, G.edge) * 0.13 + 0.004) * (1 - G.rock * 0.7)) o(x, z, 0.042 + r() * 0.036, vary(r() < 0.9 ? pick(DRY, r) : pick(FRESH, r), r, 0.35), 0.42, -0.05, 0.5 + r() * 0.9); },
    foot: (s, r, at, o) => { for (let k = 0; k < 22; k++) { const [x, z] = round(s, r, 0.35, 1.5); if (at(x, z)) o(x, z, 0.036 + r() * 0.032, vary(r() < 0.86 ? pick(DRY, r) : pick(FRESH, r), r, 0.35), 0.42, -0.05, 0.5 + r() * 0.9); } } },
  { name: 'twig', geo: twig, cell: 4, R: 17, max: 500, tries: 7, put: (x, z, r, G, o) => { if (G.h > 0.95 && r() < sm(0.2, 0.7, G.can) * 0.55 + sm(0.1, 0.5, G.edge) * 0.05) o(x, z, 0.10 + r() * 0.24, vary([0.40, 0.31, 0.23], r, 0.5), 0.15, 0.05); } },
  { name: 'tuft', geo: () => tuft(20, 3, 71, 1, 0.0185), cell: 8, R: 42, max: 760, cast: 0.35, tries: 12, put: (x, z, r, G, o) => { if (G.h > 1.25 && r() < G.sand * (1 - G.rock) * (1 - G.can * 0.8) * sm(0.05, 0.45, G.edge) * (0.25 + 0.75 * sm(0.4, 0.75, drift(x * 0.7, z * 0.7 + 9))) && G.clear(0.25)) { const s = 0.17 + r() * 0.21; o(x, z, s, vary([1, 1, 1], r, 0.25), 0.1, 0.02, 0.85 + r() * 0.3); } },
    foot: (s, r, at, o) => { for (let k = 0, n = 3 + Math.floor(r() * 5), a = r() * 6.283; k < n; k++) { a += r() < 0.6 ? 0.22 + r() * 0.2 : 1.2 + r() * 1.5; const q = s.r * (0.86 + 0.26 * r()), x = s.x + Math.cos(a) * q, z = s.z + Math.sin(a) * q; if (at(x, z, 0)) o(x, z, 0.20 + r() * 0.20, vary([1, 1, 1], r, 0.25), 0.1, 0.02, 0.85 + r() * 0.35); } } },
  { name: 'blades', geo: () => tuft(9, 2, 72, 1.5, 0.022), cell: 4, R: 16, max: 3000, tries: 90, put: (x, z, r, G, o) => { const w = Math.max(0, 1 - G.sand * 1.6 - G.rock * 1.5) * (1 - sm(0.2, 0.6, G.can)) * sm(0.9, 1.2, G.h); if (w > 0.05 && r() < w * (0.35 + 0.65 * drift(x * 2, z * 2))) o(x, z, 0.07 + r() * 0.10, vary([0.95, 1, 0.9], r, 0.3), 0.15, 0.02); } },
  { name: 'vine', geo: () => vine(5), cell: 8, R: 38, max: 170, cast: 0.4, tries: 3, put: (x, z, r, G, o) => { if (G.h > 1.15 && G.h < 4 && r() < G.sand * (1 - G.rock) * sm(0.5, 0.1, G.can) * sm(0.42, 0.75, drift(x * 0.45 + 20, z * 0.45)) * 0.9 && G.clear(1.1)) o(x, z, 0.85 + r() * 0.35, vary([1, 1, 1], r, 0.16), 0, 0, 1); },
    foot: (s, r, at, o) => { if (r() < 0.42) { const [x, z] = round(s, r, 1.35, 1.7), G = at(x, z, 0.75); if (G && G.h > 1.15 && G.sand > 0.6) o(x, z, 0.8 + r() * 0.3, vary([1, 1, 1], r, 0.16), 0, 0, 1); } } },
  { name: 'creeper', geo: () => vine(8, 2), cell: 8, R: 24, max: 60, cast: 1, tries: 0, put: () => {} },   // (two runners of the same: ocean/yard2.ts)
  { name: 'boulder', geo: stone, cell: 8, R: 46, max: 320, cast: 1, tries: 0, put: () => {},
    foot: (s, r, at, o) => { if (r() < 0.6) { const a = r() * 6.283, big = 0.13 + r() * 0.17; for (let k = 0, n = 1 + Math.floor(r() * 2.6); k < n; k++) { const b = a + k * 0.42, q = s.r * (0.95 + 0.1 * r()) + big * 0.4, x = s.x + Math.cos(b) * q, z = s.z + Math.sin(b) * q; if (at(x, z, 0.05)) o(x, z, big * (k ? 0.35 + r() * 0.3 : 1), vary(r() < 0.75 ? [1.12, 1.1, 1.06] : [0.86, 0.84, 0.82], r, 0.16), 0.3, 0.12, 0.8 + r() * 0.4); } } } },
];

/** One more thing in a square: where, how large, its colour, how it lies (ocean/yard2.ts). */
export interface Extra { x: number; z: number; s: number; tint: V; tilt: number; sink: number; sy: number }
export interface BitsWorld { /** more kinds than this file's own (tide2.ts) */ kinds?: Kind[]; extra?: (kind: string) => Extra[] | undefined; f: (x: number, z: number) => number; can: (x: number, z: number) => number; sand: (x: number, z: number) => number; rock: (x: number, z: number) => number;
  /** nothing solid within r of here, and nobody's home or work */ clear: (x: number, z: number, y: number, r: number) => boolean;
  /** the shrubs that stand apart on the sand, whose middle is in this square */ shrubs?: (x0: number, z0: number, x1: number, z1: number) => Shrub[];
  /** somewhere they live, work or walk: nothing at all lies there */ kept: (x: number, z: number) => boolean }
interface Cell { old?: boolean; n: number; m: Float32Array; i: Float32Array; x: number; z: number; y0: number; y1: number }
/** What is out about the viewer, square by square: from its place in `all` on, how many, the box about them. */
interface Lot { at: number; n: number; box: THREE.Box3 }

const keyOf = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768), MAKE = 28, AT_ONCE = 10;   // (new squares a frame; how near all of them after a cut, m)
/** Only the part in use goes to the GPU. */
function send(m: THREE.InstancedMesh, tint: THREE.InstancedBufferAttribute, n: number) {
  m.count = n; m.visible = n > 0;
  for (const [a, k] of [[m.instanceMatrix, 16], [tint, 4]] as const) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * k); a.needsUpdate = true; } }
}
export class GroundBits {
  private meshes: { k: Kind; mesh: THREE.InstancedMesh; tint: THREE.InstancedBufferAttribute; shade: THREE.InstancedMesh | null; cells: Map<number, Cell>; tris: number; all: Float32Array; tints: Float32Array; n: number; lots: Lot[]; was: string; wide: number }[] = [];
  private f = new THREE.Frustum();
  private at = new THREE.Vector3(1e9, 0, 0); private cleared = 0; private more = false; private todo: { d: number; o: number; i: number; j: number }[] = [];
  constructor(group: THREE.Group, private w: BitsWorld) {
    quietIds(() => {
      const plain = look2Mat(bitMat()), casts = look2Mat(bitMat(), {});
      for (const k of [...KINDS, ...(w.kinds ?? [])]) {
        const g = k.geo(), mesh = new THREE.InstancedMesh(g, plain, k.max), tint = new THREE.InstancedBufferAttribute(new Float32Array(k.max * 4), 4);
        g.setAttribute('aI', tint); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage);
        mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.decor = true; group.add(mesh);
        g.computeBoundingSphere(); const all = new Float32Array(k.max * 16), tints = new Float32Array(k.max * 4); let shade: THREE.InstancedMesh | null = null;
        if (k.cast) {   // (on no layer a camera looks at: only the shadows' own, render/land-shadow.ts)
          const q = new THREE.BufferGeometry(), t = new THREE.InstancedBufferAttribute(tints, 4); for (const a in g.attributes) if (a !== 'aI') q.setAttribute(a, g.attributes[a]); q.setIndex(k.cast < 1 ? Array.from(g.index!.array).slice(0, Math.round(g.index!.count / 3 * k.cast) * 3) : g.index); q.setAttribute('aI', t); t.setUsage(THREE.DynamicDrawUsage);
          shade = new THREE.InstancedMesh(q, casts, 1); shade.instanceMatrix = new THREE.InstancedBufferAttribute(all, 16); shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          shade.count = 0; shade.visible = false; shade.frustumCulled = false; shade.matrixAutoUpdate = false; shade.layers.disableAll(); shade.userData.decor = shade.userData.l2Near = true; group.add(shade);
        }
        this.meshes.push({ k, mesh, tint, shade, cells: new Map(), tris: g.index!.count / 3, all, tints, n: 0, lots: [], was: '', wide: g.boundingSphere!.center.length() + g.boundingSphere!.radius });
      }
    });
  }
  /** What is out now (LAB): of each kind how many, and the triangles they come to. */
  stats() { return { n: this.meshes.map((o) => o.n), tris: this.meshes.reduce((s, o) => s + o.n * o.tris, 0), drawn: this.meshes.map((o) => o.mesh.count), drawnTris: this.meshes.reduce((s, o) => s + o.mesh.count * o.tris, 0) }; }
  /** Just before a camera draws the sea: the squares it sees put into the meshes, when they are others than they hold.
   *  hides: what stands in front of a box, all of it (reef-cull.ts). */
  view(cam: THREE.Camera, hides?: (b: THREE.Box3) => boolean) {
    frustumOf(cam, this.f);
    for (const o of this.meshes) {
      let is = '';
      for (let q = 0; q < o.lots.length; q++) { const l = o.lots[q]; if (inView(this.f, l.box) && !hides?.(l.box)) is += q + ','; }
      if (is === o.was) continue; o.was = is;
      const M = o.mesh.instanceMatrix.array as Float32Array, I = o.tint.array as Float32Array; let n = 0;
      if (is) for (const q of is.slice(0, -1).split(',')) { const l = o.lots[+q]; M.set(o.all.subarray(l.at * 16, (l.at + l.n) * 16), n * 16); I.set(o.tints.subarray(l.at * 4, (l.at + l.n) * 4), n * 4); n += l.n; }
      send(o.mesh, o.tint, n);
    }
  }
  /** They have built, dug or moved: every square is looked over again, a few a frame. */
  anew() { for (const o of this.meshes) for (const c of o.cells.values()) c.old = true; this.more = true; }
  private cell(o: { k: Kind; cells: Map<number, Cell> }, ki: number, i: number, j: number): Cell {
    const key = keyOf(i, j);
    const C = o.k.cell, r = rnd(cellSeed(i, j, ki)), M: number[] = [], I: number[] = [], w = this.w;
    const cx = (i + 0.5) * C, cz = (j + 0.5) * C;
    if (w.f(cx, cz) > 0.2) {
      let edge = 0; for (let a = 0; a < 8; a++) edge += w.can(cx + Math.cos(a * 0.785) * 5, cz + Math.sin(a * 0.785) * 5) / 4;
      edge = Math.min(1, edge);
      const lay = (q: Rnd): Put => (px, pz, s, tint, tilt = 0, sink = 0, sy = 1) => {
        // (on the slope of the ground there, turned at random, tilted a little)
        const e = 0.3, gx = (w.f(px + e, pz) - w.f(px - e, pz)) / (2 * e), gz = (w.f(px, pz + e) - w.f(px, pz - e)) / (2 * e), tx = -gx + (q() - 0.5) * tilt, tz = -gz + (q() - 0.5) * tilt;
        const l = Math.hypot(tx, 1, tz), Y: V = [tx / l, 1 / l, tz / l], a = q() * 6.283; let X: V = [Math.cos(a), 0, Math.sin(a)]; const d = X[0] * Y[0] + X[2] * Y[2]; X = [X[0] - Y[0] * d, -Y[1] * d, X[2] - Y[2] * d]; const xl = Math.hypot(...X); X = mul(X, 1 / xl);
        const Z: V = [Y[1] * -X[2] + Y[2] * X[1], Y[2] * -X[0] + Y[0] * X[2], Y[0] * -X[1] + Y[1] * X[0]], sv = s * sy;
        M.push(X[0] * s, X[1] * s, X[2] * s, 0, Y[0] * sv, Y[1] * sv, Y[2] * sv, 0, Z[0] * s, Z[1] * s, Z[2] * s, 0, px, w.f(px, pz) - sink * s, pz, 1);
        I.push(...tint, o.k.R * (0.55 + 0.45 * q()));
      };
      if (o.k.foot && w.shrubs) for (const b of w.shrubs(i * C, j * C, (i + 1) * C, (j + 1) * C)) {
        const q = rnd(cellSeed(Math.round(b.x * 50), Math.round(b.z * 50), ki + 80));
        o.k.foot(b, q, (x, z, clear) => { const h = w.f(x, z); if (h < 0.7 || w.kept(x, z) || (clear !== undefined && !w.clear(x, z, h, clear))) return null; return { h, can: w.can(x, z), sand: w.sand(x, z), rock: w.rock(x, z), edge, clear: () => true }; }, lay(q));
      }
      const more = w.extra?.(o.k.name); if (more) { const x0 = i * C, z0 = j * C, q = rnd(cellSeed(i, j, ki + 120)), put = lay(q); for (const e of more) if (e.x >= x0 && e.x < x0 + C && e.z >= z0 && e.z < z0 + C) put(e.x, e.z, e.s, e.tint, e.tilt, e.sink, e.sy); }
      for (let t = 0; t < o.k.tries; t++) {
        const x = (i + r()) * C, z = (j + r()) * C, h = w.f(x, z), q = rnd(cellSeed(i * 131 + t, j, ki + 40));   // (its own numbers: how many one uses never shifts the next)
        if (h < 0.5 || w.kept(x, z)) continue;
        const G: Ground = { h, can: w.can(x, z), sand: w.sand(x, z), rock: w.rock(x, z), edge, clear: (rr) => w.clear(x, z, h, rr) };
        o.k.put(x, z, q, G, lay(q));
      }
    }
    let y0 = Infinity, y1 = -Infinity; for (let q = 13; q < M.length; q += 16) { y0 = Math.min(y0, M[q]); y1 = Math.max(y1, M[q]); }
    const c = { n: M.length / 16, m: new Float32Array(M), i: new Float32Array(I), x: cx, z: cz, y0, y1 }; o.cells.set(key, c); return c;
  }
  /** Each frame: what lies near the camera, gathered again when it has moved on. now: something was felled or built. */
  update(cam: THREE.Vector3, ms: number, near = 85) {
    // (what is solid changes as they fell and build: the ground is looked over afresh every two minutes, each square's old
    // things standing till its new ones are worked out)
    let again = this.more; if (ms - this.cleared > 120000) { this.cleared = ms; for (const o of this.meshes) if (o.k.cast) for (const c of o.cells.values()) c.old = true; again = true; }
    if ((cam.x - this.at.x) ** 2 + (cam.y - this.at.y) ** 2 + (cam.z - this.at.z) ** 2 < 1.2 * 1.2 && !again) return;
    const cut = (cam.x - this.at.x) ** 2 + (cam.z - this.at.z) ** 2 > 20 * 20; this.at.copy(cam);
    const wide = Math.min(1, Math.max(0.6, near / 85));   // (less far on the lower tiers, as the trees)
    const high = cam.y - Math.max(0, this.w.f(cam.x, cam.z));
    const each = (k: Kind, f: (i: number, j: number, d: number) => void) => {   // (the squares about the camera, and how far off each)
      const C = k.cell, R = k.R * wide + 1.3; if (high >= R) return;
      for (let j = Math.floor((cam.z - R) / C); j <= Math.floor((cam.z + R) / C); j++) for (let i = Math.floor((cam.x - R) / C); i <= Math.floor((cam.x + R) / C); i++) {
        const dx = Math.max(0, Math.abs((i + 0.5) * C - cam.x) - C / 2), dz = Math.max(0, Math.abs((j + 0.5) * C - cam.z) - C / 2), d = dx * dx + dz * dz; if (d <= R * R) f(i, j, d);
      }
    };
    // the squares not worked out yet, the nearest first (those only to be looked over again last): a few a frame, so that
    // none stalls; after a cut all those close by at once, or they would be seen to come
    const todo = this.todo; todo.length = 0;
    this.meshes.forEach((o, ki) => each(o.k, (i, j, d) => { const c = o.cells.get(keyOf(i, j)); if (!c || c.old) todo.push({ d: c ? d + 1e6 : d, o: ki, i, j }); }));
    todo.sort((a, b) => a.d - b.d); let made = 0;
    for (const q of todo) { if (made >= MAKE && !(cut && q.d < AT_ONCE * AT_ONCE)) break; this.cell(this.meshes[q.o], q.o, q.i, q.j); made++; }
    this.more = made < todo.length;
    this.meshes.forEach((o) => {
      const { k } = o, C = k.cell, M = o.all, I = o.tints; let n = 0; o.lots = []; o.was = '?';
      if (o.cells.size > 900) for (const [key, c] of o.cells) if (Math.hypot(c.x - cam.x, c.z - cam.z) > 90) o.cells.delete(key);
      each(k, (i, j) => {
        const c = o.cells.get(keyOf(i, j)), n0 = n; if (!c) return;
        for (let q = 0; q < c.n && n < k.max; q++) {
          const ex = c.m[q * 16 + 12] - cam.x, ey = c.m[q * 16 + 13] - cam.y, ez = c.m[q * 16 + 14] - cam.z, far = c.i[q * 4 + 3] * wide + 1.3; if (ex * ex + ey * ey + ez * ez > far * far) continue;
          for (let b = 0; b < 16; b++) M[n * 16 + b] = c.m[q * 16 + b]; for (let b = 0; b < 4; b++) I[n * 4 + b] = c.i[q * 4 + b]; I[n * 4 + 3] *= wide; n++;
        }
        if (n > n0) {   // (as far about as the largest of them reaches, and the wind leans it)
          let big = 0; for (let q = n0 * 16; q < n * 16; q += 16) big = Math.max(big, Math.hypot(M[q], M[q + 1], M[q + 2]), Math.hypot(M[q + 4], M[q + 5], M[q + 6]));
          const p = big * o.wide + 0.3; o.lots.push({ at: n0, n: n - n0, box: new THREE.Box3(new THREE.Vector3(c.x - C / 2 - p, c.y0 - p, c.z - C / 2 - p), new THREE.Vector3(c.x + C / 2 + p, c.y1 + p, c.z + C / 2 + p)) });
        }
      });
      o.n = n; if (o.shade) send(o.shade, o.shade.geometry.getAttribute('aI') as THREE.InstancedBufferAttribute, n);
    });
  }
}

/* ---------- the field's dug soil ---------- */
let soilM: THREE.ShaderMaterial | null = null;
/** The plots' slabs, dug or not (seen: dug). */
export const soils: THREE.Mesh[] = [];
/** A dug plot drawn as earth heaped into rows, crumbling away into the sand round it, in place of its flat brown slab (the
 *  slab's own mesh, its place and when it is seen are as they were: robots/residents.ts PLOTS). */
export function soilLook(mesh: THREE.Mesh) {
  quietIds(() => {
    if (!soilM) {
      soilM = look2Mat(mat(`attribute float aE; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying vec2 vR; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vL = vec3(position.xz, aE); vR = normalize(modelMatrix[0].xz); gl_Position = projectionMatrix * viewMatrix * w; }`,
        `${AIRLIT}${AIRLIT2}${OPEN2} uniform highp sampler2DArray tG2; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying vec2 vR;
         // (crumbs: round lumps of all sizes lying in one another; x how high, yz their slope, w a tone of its own. Two scales, the finer gone where a pixel is wider)
         vec4 crumb(vec2 p){ vec2 i = floor(p), o = vec2(0.0); float h = 0.0, id = 0.5; for (int k = 0; k < 9; k++) { vec2 g = i + vec2(float(k % 3) - 1.0, float(k / 3) - 1.0), c = g + 0.5 + 0.42 * (vec2(hash2(g), hash2(g + 17.3)) * 2.0 - 1.0) - p; float r = 0.66 + 0.40 * hash2(g + 5.1), q = r * (1.0 - dot(c, c) / (r * r)); if (q > h) { h = q; o = c / r; id = hash2(g + 41.7); } } return vec4(h, o, id); }
         void main(){ vec2 q = vL.xy + vWp.xz * 0.13; vec4 t = texture(tG2, vec3(q / 1.2, 6.0)), k = texture(tG2, vec3(q / 0.8 + 0.6, 1.0)); float px = max(length(dFdx(q)), length(dFdy(q)));
           vec2 w = vec2(vn2(q * 9.0), vn2(q.yx * 9.0 + 4.0)) * 1.4; float w1 = 1.0 - smoothstep(0.012, 0.030, px), w2 = 1.0 - smoothstep(0.004, 0.011, px); vec4 a = w1 > 0.0 ? crumb(q * 27.0 + w) : vec4(0.55, 0.0, 0.0, 0.5), b = w2 > 0.0 ? crumb(q * 83.0 + w * 3.0) : vec4(0.55, 0.0, 0.0, 0.5);
           vec2 s = (t.ba - 0.502) * 0.7 + (k.ba - 0.502) * 0.6 + a.yz * 0.55 * w1 + b.yz * 0.36 * w2; s = vec2(s.x * vR.x - s.y * vR.y, s.x * vR.y + s.y * vR.x);
           vec3 n = normalize(normalize(vN) - vec3(s.x, 0.0, s.y)); float up = clamp(vN.y, 0.0, 1.0), lump = mix(0.90, mix(0.72, 1.04, clamp(a.x * 1.15 - 0.05, 0.0, 1.0)) * (0.84 + 0.30 * a.w), w1) * mix(0.96, mix(0.88, 1.02, clamp(b.x * 1.15 - 0.05, 0.0, 1.0)) * (0.76 + 0.44 * b.w), w2);
           vec3 alb = (0.82 + 0.10 * (k.r - 0.5) + 0.32 * (t.r - 0.5)) * lump * mix(vec3(0.50, 0.385, 0.29), vec3(0.66, 0.52, 0.40), clamp(0.18 + t.g * 0.45 + (vL.z - 0.05) * 0.8, 0.0, 1.0)) * mix(0.72, 1.04, smoothstep(0.72, 0.99, up));
           float e = vL.z + (a.x - 0.4) * 0.07 * w1 + (t.g - 0.4) * 0.05; alb = mix(mix(${SAND2}, alb, 0.72), alb, smoothstep(-0.03, 0.06, e)) * mix(vec3(1.0), vec3(0.84, 0.845, 0.86), s2Wet());
           float vis = l2Vis(vWp, n, 0.0, 1.0); vec4 op = open2Ground(vWp); float oc = op.w * open2Bodies(vWp, n); vec3 c = airLit2(alb, n, vWp, 0.0, vis, oc); float am = l2Amb, wt = s2Wet(); c = l2Sheen(c, n, vWp, 0.45, wt * 0.4, vis, oc); l2Amb = am; gl_FragColor = vec4(fogIt(c, vWp), l2Alpha()); }`, { uniforms: ground2Uniforms() }));
    }
    mesh.geometry = heaped(mesh, null); mesh.material = soilM!; mesh.userData.soil = true; soils.push(mesh);
  });
}
// one plot's earth (each its own: no two crumble alike), laid on the sand as it slopes there; aE: how far in from its edge
function heaped(mesh: THREE.Mesh, f: ((x: number, z: number) => number) | null) {
  const N = 44, W = 1.56, g = new THREE.PlaneGeometry(W, W, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, E = new Float32Array(p.count), G = mesh.parent?.position, a = mesh.parent?.rotation.y ?? 0, c = Math.cos(a), s = Math.sin(a), k = (G?.x ?? 0) * 3.1 + (G?.z ?? 0) * 5.7, y0 = (G?.y ?? 0) + mesh.position.y;
  const no = (x: number, z: number, q: number) => Math.sin(x * q + 1.7 * Math.sin(z * q * 0.7 + k) + k) * Math.sin(z * q * 1.1 + 1.3 * Math.sin(x * q * 0.8 - k) + k * 1.7);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rim = 0.075 * no(x, z, 5) + 0.05 * no(x, z, 12) + 0.028 * no(x, z, 29), cor = Math.hypot(Math.max(0, Math.abs(x) - 0.42), Math.max(0, Math.abs(z) - 0.42)), e = 0.195 - cor + rim;
    const wx = (G?.x ?? 0) + x * c + z * s, wz = (G?.z ?? 0) - x * s + z * c, ground = f ? f(wx, wz) - y0 : -0.01, rows = Math.cos((z + 0.05 * no(x, z, 3.1) + 0.03 * no(x, z, 9)) / 0.36 * 6.2832 + k), up = 0.55 + 0.6 * no(x, z, 4.3) + 0.35 * no(x, z, 11);
    E[i] = e; p.setY(i, ground + 0.07 * sm(-0.045, 0.15, e) - 0.035 * (1 - sm(-0.09, -0.02, e)) + (0.040 * (Math.pow(0.5 + 0.5 * rows, 0.8) * 2 - 1) * (0.86 + 0.14 * up) + 0.006 * no(x, z, 17) + 0.004 * no(x, z, 41)) * sm(-0.02, 0.14, e));   // (ridges drawn with a hoe, clear furrows between them; what else is uneven lies on them in crumbs and clods)
  }
  g.setAttribute('aE', new THREE.BufferAttribute(E, 1)); g.computeVertexNormals(); return g;
}
/** How high a plot's earth stands over the sand at a place of its own (its x, z in the plot's axes). */
export function soilAt(mesh: THREE.Mesh, x: number, z: number): number {
  const p = mesh.geometry.getAttribute('position') as THREE.BufferAttribute, N = Math.round(Math.sqrt(p.count)) - 1, W = p.getX(N) - p.getX(0), i = Math.min(N, Math.max(0, Math.round((x - p.getX(0)) / W * N))), j = Math.min(N, Math.max(0, Math.round((z - p.getZ(0)) / W * N))); return p.getY(j * (N + 1) + i);
}
/** The dug plots' earth laid on the sand as it is drawn (once each). */
export function shapeSoil(f: (x: number, z: number) => number) {
  for (const m of soils) if (m.visible && m.parent && !m.userData.laid) quietIds(() => { m.userData.laid = true; m.geometry.dispose(); m.geometry = heaped(m, f); });
}
