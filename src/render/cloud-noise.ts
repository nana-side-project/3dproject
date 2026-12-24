// The noise look 2's clouds are cut from (render/clouds2.ts): 64 x 64 x 64 of billowing 3D noise that repeats, laid out as
// slices in one flat texture (some Windows GPUs reset when a shader samples both flat and 3D textures: render/common.ts).
// Each texel holds its own slice and the next one up, so one read of the flat texture, mixed, is a read of the volume:
// R, G the billows (slice z, z + 1), B, A the finer grain that frays their edges (the same).
// Made here, from hashes of its own: nothing is loaded, and the world's Math.random is not touched. Kept on the CPU as
// well, so what is drawn in the sky and what veils the moon (clouds2.ts cloudVeil) are the same cloud.
export const CN = 64, CN_COLS = 8, CN_PAD = CN + 2, CN_SIZE = CN_PAD * CN_COLS;   // (a texel's margin round each slice: it wraps)

const hash = (x: number, y: number, z: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 974634777);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
// distance to the nearest of one point in each cell of an f x f x f grid that repeats: 1 at a point, 0 far from any
function worley(f: number, seed: number) {
  const P = new Float32Array(f * f * f * 3);
  for (let z = 0; z < f; z++) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) { const k = (z * f * f + y * f + x) * 3; P[k] = hash(x, y, z, seed); P[k + 1] = hash(x, y, z, seed + 1); P[k + 2] = hash(x, y, z, seed + 2); }
  return (u: number, v: number, w: number) => {
    const X = u * f, Y = v * f, Z = w * f, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z), fx = X - ix, fy = Y - iy, fz = Z - iz; let m = 9;
    for (let c = -1; c <= 1; c++) { const kz = ((iz + c + f) % f) * f * f, dz0 = c - fz;
      for (let b = -1; b <= 1; b++) { const ky = kz + ((iy + b + f) % f) * f, dy0 = b - fy;
        for (let a = -1; a <= 1; a++) { const k = (ky + (ix + a + f) % f) * 3, dx = a - fx + P[k], dy = dy0 + P[k + 1], dz = dz0 + P[k + 2], d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } } }
    return 1 - Math.min(1, Math.sqrt(m));
  };
}
function value(f: number, seed: number) {
  const P = new Float32Array(f * f * f); for (let z = 0; z < f; z++) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) P[z * f * f + y * f + x] = hash(x, y, z, seed);
  const s = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (u: number, v: number, w: number) => {
    const X = u * f, Y = v * f, Z = w * f, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z), a = s(X - ix), b = s(Y - iy), c = s(Z - iz);
    const x0 = ix % f, x1 = (ix + 1) % f, y0 = (iy % f) * f, y1 = ((iy + 1) % f) * f, z0 = (iz % f) * f * f, z1 = ((iz + 1) % f) * f * f;
    const l = (p: number, q: number, t: number) => p + (q - p) * t;
    return l(l(l(P[z0 + y0 + x0], P[z0 + y0 + x1], a), l(P[z0 + y1 + x0], P[z0 + y1 + x1], a), b), l(l(P[z1 + y0 + x0], P[z1 + y0 + x1], a), l(P[z1 + y1 + x0], P[z1 + y1 + x1], a), b), c);
  };
}
// (each value replaced by its rank, 0..1: a threshold at 1 - c then leaves just the share c of the sky covered)
function level(v: Float32Array) {
  let lo = 1e9, hi = -1e9; for (const x of v) { if (x < lo) lo = x; if (x > hi) hi = x; }
  const B = 4096, H = new Float64Array(B + 1), k = (B - 1) / (hi - lo); for (const x of v) H[((x - lo) * k | 0) + 1]++;
  for (let i = 1; i <= B; i++) H[i] += H[i - 1];
  for (let i = 0; i < v.length; i++) { const q = (v[i] - lo) * k, j = Math.min(B - 1, q | 0); v[i] = (H[j] + (H[j + 1] - H[j]) * (q - j)) / v.length; }
}

let made: Uint8Array<ArrayBuffer> | null = null;
let work: Generator<void, Uint8Array<ArrayBuffer>> | null = null;
/** The flat texture's bytes (RGBA, CN_SIZE square); made once. */
export function cloudNoise() {
  if (!made) { work ??= make(); let r = work.next(); while (!r.done) r = work.next(); made = r.value; work = null; }
  return made;
}
/** The same, begun ahead a few milliseconds at a time, so that no frame has to wait for all of it. */
export function cloudNoiseSoon() {
  if (made) return; work ??= make(); const t0 = performance.now();
  while (performance.now() - t0 < 6) { const r = work.next(); if (r.done) { made = r.value; work = null; return; } }
  setTimeout(cloudNoiseSoon, 4);
}
function* make(): Generator<void, Uint8Array<ArrayBuffer>> {
  const n = CN, S = new Float32Array(n * n * n), D = new Float32Array(n * n * n);
  const p1 = value(3, 11), p2 = value(7, 23), p3 = value(13, 37), w1 = worley(4, 51), w2 = worley(8, 63), w3 = worley(15, 77), d1 = worley(6, 91), d2 = worley(13, 97), d3 = worley(26, 101);
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) { if (!(y & 7)) yield; for (let x = 0; x < n; x++, i++) {
    const u = (x + 0.5) / n, v = (y + 0.5) / n, w = (z + 0.5) / n;
    const bil = w1(u, v, w) * 0.6 + w2(u, v, w) * 0.27 + w3(u, v, w) * 0.13, per = p1(u, v, w) * 0.56 + p2(u, v, w) * 0.29 + p3(u, v, w) * 0.15;
    S[i] = per * 0.62 + bil * 0.6; D[i] = d1(u, v, w) * 0.5 + d2(u, v, w) * 0.32 + d3(u, v, w) * 0.18;
  } }
  yield; level(S); yield; level(D); yield;
  const out = new Uint8Array(CN_SIZE * CN_SIZE * 4), P = CN_PAD;
  for (let z = 0; z < n; z++) { const z1 = (z + 1) % n, ox = (z % CN_COLS) * P, oy = Math.floor(z / CN_COLS) * P;
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
      const xy = ((j - 1 + n) % n) * n + (i - 1 + n) % n, a = z * n * n + xy, b = z1 * n * n + xy, o = ((oy + j) * CN_SIZE + ox + i) * 4;
      out[o] = S[a] * 255 + 0.5; out[o + 1] = S[b] * 255 + 0.5; out[o + 2] = D[a] * 255 + 0.5; out[o + 3] = D[b] * 255 + 0.5;
    } }
  return out;
}
/** One read of the volume, as the shader's cn3 reads it: [billows, grain], 0..1. */
export function cn3(x: number, y: number, z: number, o: [number, number]) {
  const T = cloudNoise(), n = CN, fr = (v: number) => (v - Math.floor(v)) * n;
  const fz = fr(z), k = Math.min(n - 1, Math.floor(fz)), t = fz - k, X = fr(x) + 0.5, Y = fr(y) + 0.5, ix = Math.floor(X), iy = Math.floor(Y), a = X - ix, b = Y - iy;
  const ox = (k % CN_COLS) * CN_PAD + ix, oy = Math.floor(k / CN_COLS) * CN_PAD + iy, g = (dx: number, dy: number, c: number) => T[((oy + dy) * CN_SIZE + ox + dx) * 4 + c];
  const l = (c: number) => ((g(0, 0, c) * (1 - a) + g(1, 0, c) * a) * (1 - b) + (g(0, 1, c) * (1 - a) + g(1, 1, c) * a) * b) / 255;
  o[0] = l(0) + (l(1) - l(0)) * t; o[1] = l(2) + (l(3) - l(2)) * t; return o;
}
