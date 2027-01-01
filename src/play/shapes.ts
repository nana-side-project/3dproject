// The shapes of the trial's pieces as drawn: points, slopes, colours and where in the island's own pictures each lies (bark, drift wood, cut
// ends, dry pandanus, cord). Made from a piece's own numbers and its seed: its length and thickness are the isle's to the millimetre, only the
// small unevenness is ours. Plain arrays, no three.js; kept by what they were made of. Look only: nothing here is read by the isle.
import type { End, Piece } from '../isle/types';
import { mulberry32 } from '../core/math';

/** What it is drawn with (look.ts has the pictures). */
export type Mat = 'bark' | 'drift' | 'end' | 'pand' | 'husk' | 'shell' | 'rock' | 'sand';
/** One lump of a shape: p places, n slopes, c colour and how open it lies (r g b, open), t where in the picture, i corners. */
export interface Part { mat: Mat; p: number[]; n: number[]; c: number[]; t: number[]; i: number[] }
export type Form = Part[];
type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const part = (mat: Mat): Part => ({ mat, p: [], n: [], c: [], t: [], i: [] });
const put = (q: Part, p: V, n: V, c: readonly number[], u: number, v: number, open = 1) => { q.p.push(...p); q.n.push(...n); q.c.push(c[0], c[1], c[2], open); q.t.push(u, v); return q.p.length / 3 - 1; };
/** Slopes from the corners, for what is bent by hand. */
function smooth(q: Part) {
  const N = new Float64Array(q.p.length), at = (k: number): V => [q.p[k * 3], q.p[k * 3 + 1], q.p[k * 3 + 2]];
  for (let k = 0; k < q.i.length; k += 3) { const [a, b, c] = [q.i[k], q.i[k + 1], q.i[k + 2]], n = cross(sub(at(b), at(a)), sub(at(c), at(a))); for (const m of [a, b, c]) for (let j = 0; j < 3; j++) N[m * 3 + j] += n[j]; }
  for (let k = 0; k < N.length; k += 3) { const n = unit([N[k], N[k + 1], N[k + 2]]); q.n[k] = n[0]; q.n[k + 1] = n[1]; q.n[k + 2] = n[2]; }
}
/** How the picture lies on a round of each: [turns of it in a metre along, across; along is u]. */
const LIES: Partial<Record<Mat, [number, number, boolean]>> = { bark: [2.25, 1, false], drift: [3.4, 1, true], husk: [6, 1, false] };

/** A round thing along a line: `at` its middle, `r` how thick, at each of n + 1 places; sides round it. Open at both ends. */
function tube(q: Part, n: number, sides: number, at: (k: number) => V, r: (k: number, a: number) => number, col: (k: number, a: number) => readonly number[], open: (k: number, a: number) => number = () => 1, first: V = [0, 1, 0]) {
  const base = q.p.length / 3, [per, round, along] = LIES[q.mat] ?? [3, 1, true]; let s = 0, was: V | null = null, e1: V = first;
  for (let k = 0; k <= n; k++) {
    const c = at(k), d = unit(sub(at(Math.min(n, k + 1)), at(Math.max(0, k - 1)))); if (was) s += Math.hypot(...sub(c, was)); was = c;
    let w = add(e1, d, -(e1[0] * d[0] + e1[1] * d[1] + e1[2] * d[2])); if (Math.hypot(...w) < 1e-3) w = cross(d, [0, 0, 1]); e1 = unit(w); const e2 = cross(d, e1);
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, dir = add([e1[0] * Math.cos(a), e1[1] * Math.cos(a), e1[2] * Math.cos(a)], e2, Math.sin(a)), R = r(k, j % sides); put(q, add(c, dir, R), dir, col(k, j % sides), along ? s * per : j / sides * round, along ? j / sides * round : s * per, open(k, j % sides)); }
  }
  const m = sides + 1; for (let k = 0; k < n; k++) for (let j = 0; j < sides; j++) { const a = base + k * m + j; q.i.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  return base;
}

/* ---------- colours (what the picture's are multiplied by, as light) ---------- */
const TONE: Record<string, [Mat, V]> = { 'branch-wood': ['bark', [0.80, 0.74, 0.68]], 'drift-wood': ['drift', [1.02, 0.99, 0.95]] };
export const woodOf = (stuff: string): [Mat, V] => TONE[stuff] ?? (stuff.includes('drift') ? TONE['drift-wood'] : TONE['branch-wood']);
const PALE: V = [1.25, 1.12, 0.92], DARK: V = [0.34, 0.27, 0.20];
const mul = (a: readonly number[], k: number): V => [a[0] * k, a[1] * k, a[2] * k], mix = (a: readonly number[], b: readonly number[], k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** How far a rod's middle line is off the straight one between its ends, at t (0..1) along it, as a share of its length, toward its own z. */
export const bow = (bend: number, t: number) => bend * 4 * t * (1 - t);
/** How far before its end a fork parts (m); its prongs go 30 degrees to either side from there, their tips level with the end, 0.7 as thick (src/isle/shape.ts). */
export const crotch = (d: number, len: number) => Math.min(Math.max(0.1, Math.min(0.2, 3 * d)), len / 3);

type Rod = Pick<Piece, 'len' | 'd0' | 'd1' | 'bend' | 'ends' | 'seed' | 'stuff'> & { cut?: Piece['cut'] };
export function rod(x: Rod): Form {
  const r = mulberry32((x.seed * 7919 + 17) | 0), [mat, tone] = woodOf(x.stuff), q = part(mat), face = part('end'), L = x.len, big = Math.max(x.d0, x.d1);
  const sides = big > 0.09 ? 12 : big > 0.035 ? 10 : 7, line = (s: number): V => [s, 0, bow(x.bend, s / L + 0.5) * L], thick = (s: number) => (x.d0 + (x.d1 - x.d0) * (s / L + 0.5)) / 2;
  const own = mul(tone, 0.88 + 0.24 * r()), knots = Array.from({ length: Math.min(7, Math.round(L * 2.6)) }, () => ({ s: (r() - 0.5) * L * 0.86, a: r() * sides, k: 0.10 + 0.16 * r() })), turn = r() * 6.28;
  // (where its skin is asked for: even steps, and close together at a cut begun)
  const fork = [x.ends[0] === 'fork', x.ends[1] === 'fork'], cr = [crotch(x.d0, L), crotch(x.d1, L)], tip = (e: End, d: number) => (e === 'point' ? Math.min(0.16, d * 2.6) : 0);
  const from = -L / 2 + (fork[0] ? cr[0] : tip(x.ends[0], x.d0)), to = L / 2 - (fork[1] ? cr[1] : tip(x.ends[1], x.d1)), n = Math.max(3, Math.min(16, Math.round((to - from) / 0.15)));
  const at = Array.from({ length: n + 1 }, (_, k) => from + (to - from) * k / n); if (x.cut) { const w = 0.006 + 0.3 * big * x.cut.done; for (const d of [-w, -w * 0.25, w * 0.25, w]) at.push(Math.max(from, Math.min(to, x.cut.x + d))); at.sort((a, b) => a - b); }
  const near = (s: number, j: number) => { let g = 0; for (const o of knots) { const da = Math.abs(((j - o.a + sides * 1.5) % sides) - sides / 2), ds = Math.abs(s - o.s) / (big * 0.9 + 0.02); if (da < 1.5 && ds < 1) g = Math.max(g, o.k * (1 - ds) * (1 - da / 1.5)); } return g; };
  const notch = (s: number, j: number) => { if (!x.cut) return 1; const w = 0.006 + 0.3 * big * x.cut.done, d = Math.abs(s - x.cut.x); return d > w * 0.9 || Math.cos(j / sides * 6.283) < 1 - 2 * x.cut.done ? 1 : 0; };
  const R = (s: number, j: number) => { const b = thick(s) * (1 + 0.045 * Math.sin(j / sides * 12.57 + turn + s * 5) + near(s, j)); if (notch(s, j)) return b; const k = Math.cos(j / sides * 6.283); return Math.min(b, Math.max(0.2 * b, thick(s) * (1 - 2 * x.cut!.done) / Math.max(k, 0.2))); };
  tube(q, at.length - 1, sides, (k) => line(at[k]), (k, j) => R(at[k], j), (k, j) => (!notch(at[k], j) ? mul(PALE, 0.8) : mul(own, (1 - near(at[k], j) * 1.6) * (0.92 + 0.10 * Math.sin(at[k] * 9 + j * 1.3 + turn)))), (k, j) => (notch(at[k], j) ? 1 : 0.5));
  // what its ends are
  ([0, 1] as const).forEach((e) => {
    const out = e ? 1 : -1, d = e ? x.d1 : x.d0, s = e ? to : from, end = x.ends[e], rim = Array.from({ length: sides }, (_, j): V => { const a = j / sides * 6.283, rr = R(s, j), c = line(s); return [s, c[1] + Math.cos(a) * rr, c[2] + Math.sin(a) * rr]; });
    const wind = (p: Part, a: number, b: number, c: number) => (out > 0 ? p.i.push(a, c, b) : p.i.push(a, b, c));
    const cap = (p: Part, tipAt: (j: number) => V, mid: V, edge: readonly number[], heart: readonly number[], flat: boolean) => {
      const b0 = p.p.length / 3; for (let j = 0; j < sides; j++) { const v = tipAt(j), a = j / sides * 6.283; put(p, v, flat ? [out, 0, 0] : unit([out * 0.7, Math.cos(a), Math.sin(a)]), edge, 0.5 + 0.46 * Math.cos(a), 0.5 + 0.46 * Math.sin(a)); } const m = put(p, mid, [out, 0, 0], heart, 0.5, 0.5);
      for (let j = 0; j < sides; j++) { const a = b0 + j, b = b0 + (j + 1) % sides; wind(p, m, a, b); }
    };
    if (end === 'fork') { const c = line(s), zig = r() < 0.5 ? 1 : -1; for (const side of [1, -1]) { const w = d * 0.35, big2 = side === zig ? 1.06 : 0.94, B0: V = [s, c[1], c[2]], E0: V = [out * L / 2, c[1], c[2] + side * cr[e] * Math.tan(Math.PI / 6)]; const g = (k: number): V => { const t = k / 4 * 1.12 - 0.12, b = 0.10 * t * (1 - t) * cr[e]; return [B0[0] + (E0[0] - B0[0]) * t - out * b * 0.5, c[1] + 0.004 * Math.sin(t * 5 + turn), B0[2] + (E0[2] - B0[2]) * t + side * b]; };
        tube(q, 4, Math.max(6, sides - 3), g, (k) => w * big2 * (1.14 - 0.2 * k / 4), () => mul(own, 0.96)); const t4 = g(4), dir = unit(sub(t4, g(3))), b0 = face.p.length / 3, m6 = 6, e1 = unit(cross(dir, [0, 1, 0])), e2 = cross(dir, e1); for (let j = 0; j < m6; j++) { const a = j / m6 * 6.283; put(face, add(add(t4, e1, Math.cos(a) * w * 0.84), e2, Math.sin(a) * w * 0.84), dir, mul(PALE, 0.72), 0.5 + 0.3 * Math.cos(a), 0.5 + 0.3 * Math.sin(a)); } const m = put(face, add(t4, dir, 0.004), dir, mul(PALE, 0.8), 0.5, 0.5); for (let j = 0; j < m6; j++) face.i.push(m, b0 + j, b0 + (j + 1) % m6); }
      cap(q, (j) => rim[j], [s + out * 0.012, c[1], c[2]], own, mul(own, 0.7), false);
    } else if (end === 'point') { const c = line(out * L / 2), b0 = face.p.length / 3; for (let j = 0; j <= sides; j++) { const a = j / sides * 6.283, v = rim[j % sides]; put(face, v, unit([out * 0.35, Math.cos(a), Math.sin(a)]), mul(PALE, 0.82), 0.2 + 0.6 * j / sides, 0.2); } for (let j = 0; j < sides; j++) { const a = (j + 0.5) / sides * 6.283, m = put(face, [c[0], c[1] + Math.cos(a) * 0.003, c[2] + Math.sin(a) * 0.003], unit([out * 0.35, Math.cos(a), Math.sin(a)]), mul(PALE, 0.7), 0.5, 0.6); wind(face, m, b0 + j, b0 + j + 1); } }
    else if (end === 'broken') {   // (torn: a few long splinters, the rest in steps, its heart pale)
      const c = line(s), jag = Array.from({ length: sides }, () => d * (0.1 + 0.9 * r() * r())), b0 = q.p.length / 3; for (let j = 0; j < sides; j++) { const a = j / sides * 6.283, n: V = [0, Math.cos(a), Math.sin(a)]; put(q, rim[j], n, own, 0, j / sides); put(q, [rim[j][0] + out * (jag[j] - d * 0.45), c[1] + (rim[j][1] - c[1]) * 0.86, c[2] + (rim[j][2] - c[2]) * 0.86], n, mul(own, 0.9), 0.1, j / sides); }
      for (let j = 0; j < sides; j++) { const a = b0 + j * 2, b = b0 + (j + 1) % sides * 2; wind(q, a + 1, a, b + 1); wind(q, b + 1, a, b); }
      cap(face, (j) => [rim[j][0] + out * (jag[j] - d * 0.45), c[1] + (rim[j][1] - c[1]) * 0.85, c[2] + (rim[j][2] - c[2]) * 0.85], [s - out * d * 0.25, c[1], c[2]], mul(PALE, 0.72), mul(DARK, 1.5), false);
    } else if (end === 'root') { const c = line(s); cap(q, (j) => rim[j], [s + out * d * 0.2, c[1], c[2]], own, mul(own, 0.6), false); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + r(), l = d * (0.7 + r()); tube(q, 2, 6, (m) => [s + out * (l * 0.25 * m - 0.01), c[1] + Math.cos(a) * (d * 0.25 + l * 0.38 * m), c[2] + Math.sin(a) * (d * 0.25 + l * 0.38 * m)], (m) => d * (0.2 - 0.07 * m), () => mul(own, 0.86)); } }
    else if (end === 'cut') { cap(face, (j) => rim[j], [s, line(s)[1], line(s)[2]], mul(PALE, 0.92), PALE, true); }
    else { const c = line(s); cap(q, (j) => rim[j], [s + out * d * 0.22, c[1], c[2]], mul(own, 0.9), mul(own, 0.72), false); }
  });
  // (twigs long broken off: a stub or two)
  for (let k = 0; k < (x.stuff === 'branch-wood' || big > 0.05 ? 1 + Math.floor(r() * 2.4) : 0); k++) { const s = (r() - 0.5) * L * 0.7, a = r() * 6.283, c = line(s), R0 = thick(s), l = 0.016 + 0.03 * r(), lean = (r() - 0.5) * 1.4; if (x.cut && Math.abs(s - x.cut.x) < 0.06) continue;
    tube(q, 2, 5, (m) => [s + lean * l * m / 2, c[1] + Math.cos(a) * (R0 * 0.8 + l * m / 2), c[2] + Math.sin(a) * (R0 * 0.8 + l * m / 2)], (m) => R0 * (m < 2 ? 0.30 - 0.06 * m : 0.04), (m) => (m > 1 ? mul(PALE, 0.6) : mul(own, 0.9)), () => 1, [1, 0, 0]); }
  return [q, face].filter((p) => p.i.length);
}

/** Fallen pandanus leaves tied in a flat bundle: long blades folded along the middle, lapped, no two the same brown. */
export function bundle(x: Pick<Piece, 'len' | 'd0' | 'd1' | 'seed'>): Form {
  const r = mulberry32((x.seed * 104729 + 5) | 0), q = part('pand'), N = 15, L = x.len;
  for (let k = 0; k < N; k++) {
    const low = k % 2, z = ((k + 0.5) / N - 0.5) * x.d0 * 0.94, w = x.d0 / N * (1.15 + 0.5 * r()), yaw = (r() - 0.5) * 0.22, l = L * (0.86 + 0.24 * r()), sh = (r() - 0.5) * L * 0.06, lift = (low ? 0.15 : 0.75) * x.d1 - x.d1 / 2, curl = (r() - 0.75) * 0.045, old = r(), col: V = mul(mix([1.28, 1.10, 1.50], [1.10, 1.02, 1.62], old), 0.55 + 0.5 * r()), b0 = q.p.length / 3, S = 4, side = r() < 0.5 ? 1 : -1;
    for (let s = 0; s <= S; s++) { const t = s / S, sx = side * ((t - 0.5) * l) + sh, zz = z + (t - 0.5) * l * yaw + 0.006 * Math.sin(t * 6 + k * 2.1), narrow = t > 0.5 ? 1 - Math.pow((t - 0.5) * 2, 2.4) * 0.9 : 1 - (0.5 - t) * 0.25, y = lift + curl * Math.pow(Math.abs(t - 0.5) * 2, 2) + 0.004 * Math.sin(t * 7 + k);
      for (const e of [-1, 0, 1]) put(q, [sx, y + (e ? 0.010 * narrow : 0), zz + e * w / 2 * narrow], [0, 1, 0], mul(col, e ? 1 : 0.72), 0.875 + e * 0.105, 0.05 + 0.9 * t, 0.75 + 0.25 * (e ? 1 : 0)); }
    for (let s = 0; s < S; s++) for (const e of [0, 1]) { const a = b0 + s * 3 + e; if (side > 0) q.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); else q.i.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  smooth(q); const h = part('husk'); for (const s of [-0.24, 0.2]) { const e = x.d0 / 2 * 0.96, y = x.d1 / 2 + 0.008, P: V[] = [[s * L, y, -e], [s * L + 0.01, y + 0.003, 0], [s * L - 0.006, y, e], [s * L, 0, e + 0.008], [s * L, -y + 0.01, e], [s * L, -y + 0.008, -e], [s * L, 0, -e - 0.008], [s * L, y, -e]]; tube(h, P.length - 1, 5, (k) => P[k], () => 0.0042, () => [0.7, 0.66, 0.6], () => 1, [1, 0, 0]); }
  return [q, h];
}
/** A piece of a broken clam: a shallow dish, one side of it snapped off and sharp. */
export function shard(x: Pick<Piece, 'len' | 'd0' | 'd1' | 'seed'>): Form {
  const r = mulberry32((x.seed * 31 + 3) | 0), q = part('shell'), R = 5, S = 12, rim = Array.from({ length: S + 1 }, (_, j) => { const a = j / S; return a < 0.62 ? 1 : 0.62 + 0.3 * r(); }); rim[S] = rim[0];
  for (const top of [1, 0]) { const b0 = q.p.length / 3; for (let k = 0; k <= R; k++) for (let j = 0; j <= S; j++) { const a = j / S * 6.283, t = k / R * rim[j], px = Math.cos(a) * t * x.len / 2, pz = Math.sin(a) * t * x.d0 / 2; put(q, [px, t * t * 0.022 - 0.011 + (top ? 0.0035 : 0) + 0.0012 * Math.cos(a * 14) * t, pz], [0, 1, 0], mul([1, 0.96, 0.9], top ? 1.02 : 0.8), 0.5 + 0.45 * Math.cos(a) * t, 0.5 + 0.45 * Math.sin(a) * t); }
    for (let k = 0; k < R; k++) for (let j = 0; j < S; j++) { const a = b0 + k * (S + 1) + j, b = a + S + 1; if (top) q.i.push(a, a + 1, b, a + 1, b + 1, b); else q.i.push(a, b, a + 1, a + 1, b, b + 1); } }
  smooth(q); return [q];
}
/** A flat beach stone; with an edge: one side struck thin. */
export function stone(x: Pick<Piece, 'len' | 'd0' | 'd1' | 'seed' | 'edge'>): Form {
  const r = mulberry32((x.seed * 977 + 1) | 0), q = part('rock'), a0 = [r() * 6, r() * 6, r() * 6], W = 14, H = 9;
  for (let k = 0; k <= H; k++) for (let j = 0; j <= W; j++) { const f = k / H * Math.PI, a = j / W * 6.283, v: V = [Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)], m = 1 + 0.07 * Math.sin(v[0] * 4 + a0[0]) * Math.sin(v[2] * 5 + a0[1]) + 0.05 * Math.sin(v[1] * 7 + a0[2]), thin = x.edge && v[0] > 0.25 ? 1 - (v[0] - 0.25) * 1.15 : 1, flat = Math.sign(v[1]) * Math.pow(Math.abs(v[1]), 0.7);
    put(q, [v[0] * m * x.len / 2, flat * m * thin * x.d1 / 2, v[2] * m * x.d0 / 2], v, mul([1.05, 1.02, 1], thin < 0.99 ? 1.25 : 0.95), j / W * 1.2, k / H * 0.6); }
  for (let k = 0; k < H; k++) for (let j = 0; j < W; j++) { const a = k * (W + 1) + j, b = a + W + 1; q.i.push(a, a + 1, b, a + 1, b + 1, b); } smooth(q); return [q];
}
/** What is left of a cord, coiled: fewer rounds as it gets shorter. */
export function coil(x: Pick<Piece, 'len' | 'd0' | 'seed'>): Form {
  const r = mulberry32((x.seed * 53 + 9) | 0), q = part('husk'), R = 0.108, turns = Math.max(0.6, x.len / (6.283 * R)), n = Math.round(Math.min(130, turns * 9)), w = Math.max(0.0042, x.d0 / 2), ph = r() * 6;
  tube(q, n, 5, (k) => { const t = k / n * turns, a = t * 6.283 + ph, lay = Math.floor(t / 4), c = (t % 4) - 1.5; return [Math.cos(a) * (R + c * w * 1.9 + 0.006 * Math.sin(a * 2.3 + lay)), (lay + 0.5) * w * 1.75 + 0.003 * Math.sin(a * 3.1 + lay * 2) - Math.ceil(turns / 4) * w * 0.87, Math.sin(a) * (R + c * w * 1.9) * 0.93]; }, () => w, (k) => mul([0.86, 0.80, 0.70], 0.9 + 0.2 * Math.sin(k * 1.7)), () => 0.85, [0, 1, 0]); return [q];
}
/** Chips and ends of cord and leaf: a light scatter. */
export function litter(x: Pick<Piece, 'len' | 'd0' | 'mg' | 'seed' | 'stuff'>): Form {
  const r = mulberry32((x.seed * 211 + 2) | 0), wood = x.stuff.includes('wood'), q = part(wood ? 'end' : x.stuff.includes('leaf') ? 'pand' : 'husk'), N = Math.max(4, Math.min(22, Math.round(Math.sqrt(x.mg / 1e6) * 60))), R = Math.max(0.10, Math.min(0.26, Math.max(x.len, x.d0) / 2));
  for (let k = 0; k < N; k++) { const a = r() * 6.283, d = R * Math.sqrt(r()), cx = Math.cos(a) * d, cz = Math.sin(a) * d, t = r() * 6.283, l = 0.012 + 0.022 * r(), w = 0.006 + 0.008 * r(), b0 = q.p.length / 3, up = 0.004 + 0.008 * r(), c = mul(PALE, 0.7 + 0.5 * r());
    for (let s = 0; s < 3; s++) for (const e of [-1, 1]) { const u = (s - 1) * l; put(q, [cx + Math.cos(t) * u - Math.sin(t) * e * w, (s === 1 ? up : 0.002), cz + Math.sin(t) * u + Math.cos(t) * e * w], [0, 1, 0], c, 0.8 + s * 0.05, 0.3 + e * 0.04); }
    for (let s = 0; s < 2; s++) { const a0 = b0 + s * 2; q.i.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); q.i.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); } }
  return [q];
}

/** Cord about two pieces where they meet: rounds over the one and under the other, one way and then the other. In the joint's own axes: y from b
 *  to a, x along a. cross: the angle between them. tight: how much of it is done; gave: it hangs loose. */
export function lash(ra: number, rb: number, cross_: number, tight: number, gave: boolean): Form {
  const q = part('husk'), w = 0.0045, all = Math.max(1, Math.round(tight * 8)), c = Math.cos(cross_), s = Math.sin(cross_), H = ra + rb, big = Math.max(ra, rb), skew = Math.max(0.35, Math.abs(Math.sin(cross_)));
  for (let k = 0; k < all; k++) {
    const way = k % 2 ? 1 : -1, off = (Math.floor(k / 2) - (Math.ceil(all / 2) - 1) / 2) * w * 2.1, dx = unit([1 + way * c, 0, way * s + 1e-4]), across: V = [-dx[2], 0, dx[0]], wide = (big + w) * 1.12 / Math.max(0.5, skew), slack = gave ? 1.18 + 0.1 * (k % 3) : 1, n = 14;
    tube(q, n, 5, (m) => { const a = m / n * 6.283, cy = Math.cos(a), cz = Math.sin(a), e = 0.72, y = Math.sign(cy) * Math.pow(Math.abs(cy), e) * (H + w) * slack + (ra - rb) - (gave ? 0.012 * (1 - cy) : 0), z = Math.sign(cz) * Math.pow(Math.abs(cz), e) * wide * slack; return [across[0] * z + dx[0] * off, y, across[2] * z + dx[2] * off]; }, () => w, () => [0.84, 0.78, 0.68], () => 0.9, [dx[0], 0, dx[2]]);
  }
  return [q];
}

/* ---------- the sand where it is dug: metres, about the hole's middle, y over the ground there ---------- */
const SAND: V = [0.66, 0.475, 0.325];
/** How deep a hole still stands open (m): what sand lies beside it came out of it, and goes back as it is trodden in. Less than OPEN is no hole to be seen. */
export const openOf = (h: { r: number; deep: number; loose: number }) => Math.min(h.deep, h.loose / 1.6e9 / (Math.PI * h.r * h.r)), OPEN = 0.012;
/** open: 1 as dug .. 0 trodden full. post: how thick what stands in it is. ground: how high the sand lies at a place beside it. */
export function pit(r: number, deep: number, heap: number, ground: (x: number, z: number) => number, seed: number): Form {
  const q = part('sand'), S = 26, rnd = mulberry32(seed | 0), ph = [rnd() * 6, rnd() * 6, rnd() * 6], dmp: V = mul(SAND, 0.62);
  const rows: [number, (a: number) => number, V, number][] = [];   // (how far out, how high, its colour, how open)
  if (deep <= OPEN) rows.push([0.001, () => 0.004, mix(dmp, SAND, 0.5), 1], [r * 0.9, () => 0.005, mix(dmp, SAND, 0.6), 1]); else rows.push([0.001, () => -deep, mul(dmp, 0.8), 0.12], [r * 0.82, () => -deep, mul(dmp, 0.8), 0.15], [r * 0.95, () => -deep * 0.55, dmp, 0.4], [r * 1.0, () => -0.012, mix(dmp, SAND, 0.4), 0.8]);
  const H = Math.sqrt(Math.max(0, heap)), up = (a: number) => H * (1 + 0.38 * Math.sin(a + ph[0]) + 0.16 * Math.sin(a * 3 + ph[1]) + 0.07 * Math.sin(a * 7 + ph[2]));
  rows.push([r * 1.10 + H * 0.1, (a) => 0.006 + up(a) * 0.55, mix(dmp, SAND, 0.55), 1], [r * 1.15 + H * 0.9, (a) => up(a) * 0.98, mix(dmp, SAND, 0.75), 1], [r * 1.2 + H * 1.9, (a) => up(a) * 0.5, SAND, 1], [r * 1.25 + H * 3.1, () => -0.008, mul(SAND, 1.0), 1]);
  for (const [d, h, c, o] of rows) for (let j = 0; j <= S; j++) { const a = (j % S) / S * 6.283, w = d * (1 + (d > r ? 0.10 * Math.sin(a * 2 + ph[1]) : 0)), px = Math.cos(a) * w, pz = Math.sin(a) * w; put(q, [px, ground(px, pz) + h(a) + (d > r ? 0.004 * Math.sin(j * 5.3 + d * 90) : 0), pz], [0, 1, 0], mul(c, 0.95 + 0.1 * Math.sin(j * 9.7 + d * 31)), px * 4, pz * 4, o); }
  for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < S; j++) { const a = k * (S + 1) + j, b = a + S + 1; q.i.push(a, a + 1, b, a + 1, b + 1, b); } smooth(q); return [q];
}

/* ---------- the lumps the figures are made of (one metre, to be sized and turned) ---------- */
/** A rounded block filling -1/2..1/2: k 1 a ball, toward 0 a box. */
export function block(mat: Mat, k: number, tone: readonly number[], seed = 1, W = 14, H = 10): Form {
  const q = part(mat), r = mulberry32(seed), ph = [r() * 6, r() * 6], f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), k);
  for (let i = 0; i <= H; i++) for (let j = 0; j <= W; j++) { const b = i / H * Math.PI, a = j / W * 6.283, v: V = [f(Math.sin(b)) * f(Math.cos(a)), f(Math.cos(b)), f(Math.sin(b)) * f(Math.sin(a))], m = 1 + 0.012 * Math.sin(v[0] * 7 + v[1] * 5 + ph[0]); put(q, [v[0] * m / 2, v[1] * m / 2, v[2] * m / 2], v, mul(tone, 0.95 + 0.07 * Math.sin(v[1] * 9 + a * 2 + ph[1])), mat === 'bark' ? j / W : i / H * 0.9 + ph[0], mat === 'bark' ? i / H * 0.5 : j / W); }
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + W + 1; q.i.push(a, a + 1, b, a + 1, b + 1, b); } smooth(q);
  // (the seam and the poles of a round thing smoothed by hand)
  for (let i = 0; i <= H; i++) { const a = i * (W + 1) * 3, b = (i * (W + 1) + W) * 3; for (let j = 0; j < 3; j++) q.n[a + j] = q.n[b + j] = (q.n[a + j] + q.n[b + j]) / 2; }
  for (let j = 0; j <= W; j++) { q.n.splice(j * 3, 3, 0, 1, 0); q.n.splice((H * (W + 1) + j) * 3, 3, 0, -1, 0); } return [q];
}
/** A limb along y from 0 to 1, a metre thick at its thickest: a length of branch with a crook in it. */
export function limb(mat: Mat, a: number, mid: number, b: number, tone: readonly number[], crook = 0, seed = 1, sides = 9): Form {
  const q = part(mat), r = mulberry32(seed), ph = r() * 6, R = [0.25, 0.72, 0.96, 1, 1, 0.98, 1, 1, 0.96, 0.72, 0.25], Y = [0, 0.012, 0.045, 0.12, 0.3, 0.5, 0.7, 0.88, 0.955, 0.988, 1], n = R.length - 1, w = (y: number) => (y < 0.5 ? a + (mid - a) * y * 2 : mid + (b - mid) * (y * 2 - 1)) / 2;
  tube(q, n, sides, (k) => [0, Y[k], crook * Math.sin(Y[k] * Math.PI)], (k, j) => R[k] * w(Y[k]) * (1 + 0.05 * Math.sin(j * 2.1 + Y[k] * 8 + ph)), (k, j) => mul(tone, 0.92 + 0.1 * Math.sin(Y[k] * 11 + j + ph)), () => 1, [0, 0, 1]); return [q];
}
/** A short round peg along y from 0 to 1, a metre thick: fingers. */
export function peg(mat: Mat, tone: readonly number[], seed = 1): Form { const q = part(mat), R = [0.2, 0.44, 0.5, 0.48, 0.42, 0.18], Y = [-0.06, 0.02, 0.2, 0.75, 0.97, 1.07]; tube(q, 5, 7, (k) => [0, Y[k], 0], (k, j) => R[k] * (1 + 0.05 * Math.sin(j * 2 + seed)), (k) => mul(tone, 0.94 + 0.05 * Math.sin(k * 2 + seed)), () => 1, [0, 0, 1]); return [q]; }
/** A few rounds of cord about y (one metre across its middle). */
export function wrap(rounds: number, h: number, seed = 1): Form { const q = part('husk'), w = h / rounds / 2; for (let k = 0; k < rounds; k++) tube(q, 14, 5, (m) => { const a = m / 14 * 6.283; return [Math.cos(a) * 0.5, (k + 0.5 - rounds / 2) * w * 2 + 0.3 * w * Math.sin(a + k * 2 + seed), Math.sin(a) * 0.5]; }, () => w * 1.12, () => [0.80, 0.74, 0.64], () => 0.9, [0, 1, 0]); return [q]; }

/** The shape of a piece, by what it is. */
export function formOf(x: Piece): Form { return x.shape === 'rod' ? rod(x) : x.shape === 'bundle' ? bundle(x) : x.shape === 'plate' ? shard(x) : x.shape === 'stone' ? stone(x) : x.shape === 'cord' ? coil(x) : litter(x); }
/** What a shape is made of, as a word: the same word, the same shape. */
export const formKey = (x: Piece) => `${x.shape}|${x.stuff}|${x.seed}|${x.len}|${x.d0}|${x.d1}|${x.bend}|${x.ends}|${x.cut ? `${x.cut.x},${Math.round(x.cut.done * 12)}` : ''}|${x.edge ?? ''}|${x.shape === 'litter' ? x.mg : ''}`;
