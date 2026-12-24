// What the look-2 sea (render/sea2.ts) knows of the shore, worked out once when the island is built, from the ground as
// it is drawn (the floor's own vertices: ocean/build.ts) — read only, nothing here is asked by the world:
//  - the ground's height, smooth: the drawn ground is flat triangles a metre and more across, so the line where the flat
//    water cuts it is a string of straight pieces with corners. The same heights taken through a cubic B-spline, twice as
//    fine, give one soft curve; the sea and the wet sand are shaded by it, whichever triangle they fall on.
//  - how far each point is from the mean shoreline (m, + out to sea) and which way out is: the small waves come in along it.
//  - the ripples: a tile of slopes, of foam's lace and of soft noise, made here (its own numbers: no draw of the world's).
import * as THREE from 'three';
import { quietIds } from './light2';

/** A square grid of heights: n × n, `cell` m apart, the middle at 0; row 0 the smallest z. */
export interface Grid { n: number; cell: number; h: Float32Array }
/** The heights of a floor made of a PlaneGeometry lying flat (its vertices run by rows of x, z growing). */
export function gridOf(g: THREE.BufferGeometry): Grid {
  const p = g.attributes.position, n = Math.round(Math.sqrt(p.count)), h = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) h[i] = p.getY(i);
  return { n, cell: p.getX(1) - p.getX(0), h };
}
/** Twice as fine, through the cubic B-spline of the values (2n − 1 a side). */
export function finer(g: Grid): Grid {
  const n = g.n, m = 2 * n - 1, pass = (a: Float32Array, rows: number, cols: number) => {   // (along each row, and turned over)
    const N = 2 * cols - 1, o = new Float32Array(rows * N);
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) {
      const k = i >> 1, r = j * cols, m = a[r + (k > 0 ? k - 1 : 0)], c = a[r + k], q = a[r + (k + 1 < cols ? k + 1 : cols - 1)];
      o[i * rows + j] = i & 1 ? (m + 23 * c + 23 * q + a[r + (k + 2 < cols ? k + 2 : cols - 1)]) / 48 : (m + 4 * c + q) / 6;
    }
    return o;
  };
  return { n: m, cell: g.cell / 2, h: pass(pass(g.h, n, n), m, n) };
}
/** How far each point is from the edge of the sea (m; + in the sea, − ashore), softened. sea(x, z, h): is it the sea's. */
export function shoreDist(g: Grid, sea: (x: number, z: number, h: number) => boolean): Grid {
  const { n, cell, h } = g, half = (n - 1) * cell / 2, wet = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) wet[j * n + i] = sea(i * cell - half, j * cell - half, h[j * n + i]) ? 1 : 0;
  // (exact squared distances to the nearest cell of the other kind, by rows and then columns: Felzenszwalb & Huttenlocher)
  const edt = (of: number) => {
    const BIG = 1e12, a = new Float64Array(n * n); for (let k = 0; k < a.length; k++) a[k] = wet[k] === of ? 0 : BIG;
    const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const line = (at: number, st: number) => {
      for (let q = 0; q < n; q++) f[q] = a[at + q * st];
      let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      for (let q = 1; q < n; q++) {
        let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        v[++k] = q; z[k] = s; z[k + 1] = Infinity;
      }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; a[at + q * st] = (q - v[k]) ** 2 + f[v[k]]; }
    };
    for (let i = 0; i < n; i++) line(i, n);
    for (let j = 0; j < n; j++) line(j * n, 1);
    return a;
  };
  const dl = edt(0), ds = edt(1); let d = new Float32Array(n * n);
  for (let k = 0; k < d.length; k++) d[k] = Math.max(-250, Math.min(250, (Math.sqrt(dl[k]) - Math.sqrt(ds[k]) + (wet[k] ? -0.5 : 0.5)) * cell));
  for (let r = 0; r < 4; r++) for (const st of [1, n]) {   // (softened: no stairs of the grid in the waves' fronts)
    const o = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, q = st === 1 ? i : j; o[k] = (d[q > 0 ? k - st : k] + 2 * d[k] + d[q < n - 1 ? k + st : k]) / 4; }
    d = o;
  }
  return { n, cell, h: d };
}
const half = THREE.DataUtils.toHalfFloat;
function tex(data: Uint16Array | Uint8Array, n: number, format: THREE.PixelFormat, type: THREE.TextureDataType) {
  const t = quietIds(() => new THREE.DataTexture(data, n, n, format, type)); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
/** box: [the first texel's middle, texels a metre, 1 / texels a side, how far it reaches from 0]. */
export interface SeaMap { near: THREE.DataTexture; far: THREE.DataTexture; boxN: THREE.Vector4; boxF: THREE.Vector4 }
export function* seaMap(nearG: Grid, farG: Grid, sea: (x: number, z: number, h: number) => boolean): Generator<void, SeaMap> {   // (a slice at a time)
  const a = finer(nearG); yield; const b = finer(farG); yield; const d = shoreDist(farG, sea); yield; const s = finer(d); yield;
  const N = new Uint16Array(a.n * a.n), F = new Uint16Array(b.n * b.n * 4);
  for (let k = 0; k < N.length; k++) N[k] = half(a.h[k]);
  for (let j = 0; j < b.n; j++) for (let i = 0; i < b.n; i++) {
    const k = j * b.n + i, i0 = Math.max(0, i - 2), i1 = Math.min(b.n - 1, i + 2), j0 = Math.max(0, j - 2), j1 = Math.min(b.n - 1, j + 2);
    const gx = (s.h[j * b.n + i1] - s.h[j * b.n + i0]) / ((i1 - i0) * b.cell), gz = (s.h[j1 * b.n + i] - s.h[j0 * b.n + i]) / ((j1 - j0) * b.cell);
    F[k * 4] = half(Math.max(-60, b.h[k])); F[k * 4 + 1] = half(s.h[k]); F[k * 4 + 2] = half(gx); F[k * 4 + 3] = half(gz);
  }
  const box = (g: Grid) => { const r = (g.n - 1) * g.cell / 2; return new THREE.Vector4(-r, 1 / g.cell, 1 / g.n, r); };
  return { near: tex(N, a.n, THREE.RedFormat, THREE.HalfFloatType), far: tex(F, b.n, THREE.RGBAFormat, THREE.HalfFloatType), boxN: box(a), boxF: box(b) };
}

/** The ripples' tile: r, g the slope (0.5: none), b the foam's lace (1 along its threads), a soft noise. */
export function* rippleTex(n = 256): Generator<void, THREE.DataTexture> {
  let s = 0x5ea2; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const TAU = Math.PI * 2, sx = new Float32Array(n * n), sy = new Float32Array(n * n), soft = new Float32Array(n * n), lace = new Float32Array(n * n);
  // waves of whole numbers of periods across the tile, more of them one way than the other, none longer than a third of it
  const sum = (count: number, k0: number, k1: number, aniso: number, fall: number, put: (i: number, c: number, sn: number, kx: number, ky: number, a: number) => void) => {
    for (let w = 0; w < count; w++) {
      const k = k0 * Math.pow(k1 / k0, (w + rnd()) / count), th = (rnd() + rnd() + rnd() - 1.5) * aniso + (rnd() < 0.5 ? Math.PI : 0), kx = Math.round(Math.sin(th) * k), ky = Math.round(Math.cos(th) * k), ph = rnd() * TAU;
      if (!kx && !ky) continue; const a = Math.pow(Math.hypot(kx, ky), -fall);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = TAU * (kx * x + ky * y) / n + ph; put(y * n + x, Math.cos(q), Math.sin(q), kx, ky, a); }
    }
  };
  sum(34, 3, 34, 1.5, 0.95, (i, c, _s, kx, ky, a) => { const k = Math.hypot(kx, ky); sx[i] += c * a * kx / k; sy[i] += c * a * ky / k; });
  yield; sum(26, 1, 14, 3.2, 1.0, (i, _c, sn, _x, _y, a) => { soft[i] += sn * a; });
  // the lace: the borders between scattered points' cells, large ones and small ones among them
  const cells = (g: number) => {
    const px: number[] = [], py: number[] = []; for (let k = 0; k < g * g; k++) { px.push(rnd()); py.push(rnd()); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * g + soft[y * n + x] * 0.12, v = y / n * g + sx[y * n + x] * 0.12, cx = Math.floor(u), cy = Math.floor(v); let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((cy + j + g) % g) * g + ((cx + i + g) % g), d = Math.hypot(cx + i + px[k] - u, cy + j + py[k] - v); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      lace[y * n + x] = Math.max(lace[y * n + x], Math.max(0, 1 - (d2 - d1) * (g > 12 ? 4.2 : 5.5)) * (g > 12 ? 0.75 : 1));
    }
  };
  yield; cells(9); yield; cells(19); yield;
  const rms = (a: Float32Array) => { let q = 0; for (const v of a) q += v * v; return Math.sqrt(q / a.length); }, ks = 0.17 / rms(new Float32Array([...sx, ...sy])), kf = 0.2 / rms(soft);
  const d = new Uint8Array(n * n * 4), b = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < n * n; i++) { d[i * 4] = b(0.5 + sx[i] * ks); d[i * 4 + 1] = b(0.5 + sy[i] * ks); d[i * 4 + 2] = b(lace[i]); d[i * 4 + 3] = b(0.5 + soft[i] * kf); }
  const t = tex(d, n, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t;
}
