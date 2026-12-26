// Look 2: the stone wall by the house as it is drawn. The island lays it stone by stone (residents.ts wallStone: three courses
// of eight, each in its place), and goes on doing so; today's shapes of those stones stay where they are and are only not
// drawn. Here every stone laid stands for its own stretch of a wall laid dry: a few faced stones on each side, close at the
// joints, chinks in between and rubble within, flat stones along the top. All of it is one shape for as many stones as lie
// there now. Where the rain-catcher stands in the wall's own line the wall is drawn low, with a hollow for its tubes.
// Drawing only: nothing here is read by the island, and nothing is drawn from the world's chance.
import * as THREE from 'three';
import { mulberry32 } from '../core/math';
import { derive, type Model, type Piece, type State } from '../render/models2';

export interface WallAt { /** the stones laid, in the order they were */ stones: { x: number; z: number }[]; /** the rain-catcher, if it stands */ catcher: { x: number; z: number } | null; ground: (x: number, z: number) => number }
const HIGH = 0.4, WIDE = 0.66, ALONG = [Math.SQRT1_2, -Math.SQRT1_2], OUT = [Math.SQRT1_2, Math.SQRT1_2], LOW = 0.62, ASIDE = 0.6;
/** half the wall's depth at a height: it leans in a little */
const deep = (y: number) => 0.3 - 0.075 * Math.min(1.2, Math.max(0, y)) / 1.2;

/** One block: middle and half sizes along the wall, up, and out; how its face stands (1 outward, -1 toward the house, 0: seen all round). */
interface Block { a: number; y: number; b: number; ha: number; hy: number; hb: number; face: 1 | -1 | 0; tone: number; warm: number; seed: number; open: number; tilt: number }

const n3 = (x: number, y: number, z: number, s: number) => Math.sin(x * 5.1 + s) * Math.cos(y * 6.3 + s * 1.7 + z * 2.1) + 0.5 * Math.sin(x * 11.7 - y * 9.1 + s * 2.3) * Math.cos(z * 10.3 + s);
/** The joints run a little crooked, the same for the stones on both sides of each. */
const bend = (a: number, y: number) => 0.022 * Math.sin(a * 4.3 + y * 2.0) + 0.016 * Math.sin(a * 9.1 - y * 5.0 + 1.3), slip = (a: number, y: number) => 0.024 * Math.sin(y * 8.5 + a * 1.7) + 0.014 * Math.sin(y * 17 - a * 3.1 + 0.7);

function blocks(w: WallAt, a0: number, along: (x: number, z: number) => number): Block[] {
  const out: Block[] = [], ac = w.catcher ? along(w.catcher.x, w.catcher.z) : 1e9, low = (a: number) => Math.abs(a - ac) < ASIDE, laid = new Set<string>();
  const add = (a: number, y: number, ha: number, hy: number, face: 1 | -1, r: () => number) => {
    if (low(a) && y + hy * 0.4 > LOW) return; if (face > 0 && Math.abs(a - ac) < 0.29 + ha * 0.5) return;   // (the hollow the tubes stand in, open on the outer side)
    const d = deep(y), hb = d * (0.42 + 0.1 * r()); out.push({ a, y, b: face * (d - hb + (r() - 0.5) * 0.035), ha, hy, hb, face, tone: 0.8 + 0.34 * r(), warm: r(), seed: r() * 50, open: Math.min(1, 0.72 + y * 0.3), tilt: (r() - 0.5) * 0.06 });
  };
  // (the island's middle course is laid half a stone aside; drawn, both ends of the wall stand plumb, each closed by stones through its whole depth)
  const first = w.stones.slice(0, 8).map((q) => along(q.x, q.z)), A0 = Math.min(...first) - WIDE / 2, A1 = Math.max(...first) + WIDE / 2;
  w.stones.forEach((q, i) => {
    const c = Math.floor(i / 8), a = along(q.x, q.z) - a0 * 0, y = c * HIGH; laid.add(c + '/' + (i % 8));
    for (const f of [1, -1] as const) {
      const r = mulberry32(911 + i * 17 + (f > 0 ? 0 : 7)), cut = 0.36 + 0.28 * r(), k8 = i % 8, close = c % 2 ? 0.34 : 0.22; let L = a - WIDE / 2, R = a + WIDE / 2;
      if (k8 === 0) L = A0; if (k8 === 7) R = A1; const end = k8 === 0 ? L : k8 === 7 ? R - close : NaN;
      if (end === end) { const m = end + close / 2, two = c === 1; if (f > 0) for (let n = 0; n < (two ? 2 : 1); n++) { const hy = HIGH / (two ? 4 : 2), cy = y + hy * (2 * n + 1); if (!(low(m) && cy + hy * 0.4 > LOW)) out.push({ a: m, y: cy, b: 0, ha: close / 2, hy, hb: deep(cy) + 0.004 + 0.012 * r(), face: 0, tone: 0.86 + 0.26 * r(), warm: r(), seed: r() * 50, open: 0.8, tilt: 0 }); } if (k8 === 0) L += close; else R -= close; }
      const len = R - L, wa = len * cut, wb = len - wa, one = r();
      // (its stretch is cut in two along the wall, and one or both of them in two by height, never in line)
      const part = (x0: number, wide: number, two: boolean) => { const k = 0.4 + 0.2 * r(); if (two) { add(x0 + wide / 2, y + HIGH * k / 2, wide / 2, HIGH * k / 2, f, r); if (wide > 0.36 && r() < 0.5) { const m = 0.42 + 0.16 * r(); add(x0 + wide * m / 2, y + HIGH * (k + 1) / 2, wide * m / 2, HIGH * (1 - k) / 2, f, r); add(x0 + wide * (1 + m) / 2, y + HIGH * (k + 1) / 2, wide * (1 - m) / 2, HIGH * (1 - k) / 2, f, r); } else add(x0 + wide / 2, y + HIGH * (k + 1) / 2, wide / 2, HIGH * (1 - k) / 2, f, r); } else add(x0 + wide / 2, y + HIGH / 2, wide / 2, HIGH / 2, f, r); };
      part(L, wa, one > 0.45); part(L + wa, wb, one < 0.75);
      // chinks: a small stone knocked in at a joint
      for (let k = 0; k < 2; k++) { const ca = L + (k ? wa : 0) + (r() - 0.5) * 0.04, cy = y + 0.05 + 0.3 * r(), s = 0.03 + 0.022 * r(); if (low(ca) && cy > LOW || f > 0 && Math.abs(ca - ac) < 0.33) continue; out.push({ a: ca, y: cy, b: f * (deep(cy) - s * 0.9), ha: s * 1.15, hy: s * (0.7 + 0.4 * r()), hb: s, face: f, tone: 0.72 + 0.3 * r(), warm: r(), seed: r() * 50, open: 0.75, tilt: (r() - 0.5) * 0.5 }); }
    }
  });
  // flat stones along the top, wherever the third course lies, and over the low place
  const top = mulberry32(77), spans: [number, number, number][] = []; const as = w.stones.map((q, i) => [Math.floor(i / 8), along(q.x, q.z)] as const).filter(([c]) => c === 2).map(([, a]) => a);
  if (as.length) spans.push([Math.min(...as) - WIDE / 2, Math.max(...as) + WIDE / 2, HIGH * 3]);
  for (const [s, e, y] of spans) for (let a = s; a < e - 0.12;) { const wide = Math.min(e - a, 0.3 + 0.24 * top()), m = a + wide / 2, t = 0.045 + 0.018 * top(), was = low(m); a += wide; if (was) continue; const d = deep(y); out.push({ a: m, y: y + t * 0.7, b: (top() - 0.5) * 0.04, ha: wide / 2, hy: t, hb: d * (1 + 0.12 * top()), face: 0, tone: 0.95 + 0.2 * top(), warm: top(), seed: top() * 50, open: 1, tilt: (top() - 0.5) * 0.05 }); }
  if (w.catcher && w.stones.length > 8) for (let k = -2; k <= 2; k++) out.push({ a: ac + k * 0.235, y: LOW - 0.005, b: -deep(LOW) * 0.45, ha: 0.12, hy: 0.04 + 0.012 * top(), hb: deep(LOW) * 0.62, face: 0, tone: 0.9 + 0.2 * top(), warm: top(), seed: top() * 50, open: 0.8, tilt: (top() - 0.5) * 0.05 });
  return out;
}

/** The lines a block's side is divided by, for each level. */
const LINES: Record<'near' | 'mid' | 'far', number[]> = { near: [-1, -0.8, 0, 0.8, 1], mid: [-1, -0.74, 0.74, 1], far: [-1, 1] };
interface Out { p: number[]; n: number[]; c: number[]; o: number[]; g: number[]; i: number[] }
type Put = (a: number, y: number, b: number) => [number, number, number];
/** A block with worn edges, its faces nearly flat, in the wall's own bends. */
function stone(O: Out, q: Block, lines: number[], put: Put, tint: readonly number[], coarse: boolean) {
  const base = O.p.length / 3, at = new Map<string, number>(), P: number[][] = [], I: number[] = [], gap = coarse ? 0 : 0.0035, H = [q.ha - gap, q.hy - gap, q.hb], R = Math.min(0.045, 0.42 * Math.min(...H)), N = lines.length;
  const vert = (u: number, v: number, w: number) => {
    const k = u + ',' + v + ',' + w, had = at.get(k); if (had !== undefined) return had; const x = [u * H[0], v * H[1], w * H[2]];
    if (!coarse) { const m = x.map((e, j) => Math.max(-(H[j] - R), Math.min(H[j] - R, e))), d = x.map((e, j) => e - m[j]), l = Math.hypot(...d) || 1; for (let j = 0; j < 3; j++) x[j] = m[j] + d[j] / l * Math.min(l, R); }
    // (the face swells and is broken a little out of true; the sides that meet others stay)
    const out = q.face || 1, f = q.face ? Math.max(0, w * out) : Math.max(0, v); if (!coarse && f > 0) { const lump = 0.009 * n3(q.a + x[0], q.y + x[1], q.seed, q.seed) + 0.012 * (1 - u * u) * (1 - (q.face ? v * v : w * w)); if (q.face) x[2] += out * f * (lump + q.tilt * x[0] + q.tilt * 0.8 * x[1]); else x[1] += f * (lump * 0.8 + q.tilt * x[0]); }
    const a = q.a + x[0], y = q.y + x[1], i = P.length; at.set(k, i); P.push(put(a + slip(a, y), y + bend(a, y) * (y > 0.02 ? 1 : 0), q.b + x[2])); 
    const rim = Math.max(Math.abs(u), Math.abs(v)) > 0.9 ? 1 : 0, hid = q.face ? (w * q.face > 0.9 ? (rim ? 0.74 : 1) : w * q.face > 0.5 ? 0.5 : 0.3) : (v > 0.5 ? 1 : 0.62), t = q.tone * (0.62 + 0.38 * hid) * (1 + 0.05 * n3(a * 1.7, y * 1.9, 3, q.seed));
    O.c.push(tint[0] * t * (0.97 + 0.07 * q.warm), tint[1] * t * (0.99 + 0.02 * q.warm), tint[2] * t * (1.05 - 0.13 * q.warm), 1); O.g.push(q.open * (0.45 + 0.55 * hid)); return i;
  };
  // (the side that lies in the wall is never seen)
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { if (ax === 2 && q.face && s === -q.face) continue; for (let i = 0; i + 1 < N; i++) for (let j = 0; j + 1 < N; j++) { const g = (e: number, h: number) => { const c = [0, 0, 0]; c[ax] = s; c[(ax + 1) % 3] = lines[e]; c[(ax + 2) % 3] = lines[h]; return vert(c[0], c[1], c[2]); }, A = g(i, j), B = g(i + 1, j), C = g(i + 1, j + 1), D = g(i, j + 1); if (s > 0) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C); } }
  const nm = P.map(() => [0, 0, 0]);
  for (let t = 0; t < I.length; t += 3) { const [A, B, C] = [P[I[t]], P[I[t + 1]], P[I[t + 2]]], x = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], y = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], c = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (let k = 0; k < 3; k++) { const m = nm[I[t + k]]; m[0] += c[0]; m[1] += c[1]; m[2] += c[2]; } }
  P.forEach((p, i) => { const l = Math.hypot(...nm[i]) || 1; O.p.push(...p); O.n.push(nm[i][0] / l, nm[i][1] / l, nm[i][2] / l); }); for (const i of I) O.i.push(base + i);
}
const fresh = (): Out => ({ p: [], n: [], c: [], o: [], g: [], i: [] });
function geoOf(O: Out): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = O.p.length / 3, ao = new Uint8Array(n * 4), nb = new Uint8Array(n * 4), col = new Float32Array(O.c);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) ao[i * 4 + k] = Math.round((O.n[i * 3 + k] * 0.5 + 0.5) * 255); ao[i * 4 + 3] = Math.round(255 * Math.min(1, O.g[i])); nb.set([170, 128, 118, 100], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(O.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(O.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('_ao', new THREE.BufferAttribute(ao, 4, true)); g.setAttribute('_nb', new THREE.BufferAttribute(nb, 4, true));
  g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(O.i), 1) : new THREE.BufferAttribute(new Uint16Array(O.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

let made = 0;
/** The model of the wall as it stands, made of the rock of the island's own stones; its name, and where its middle is. */
export function wallModel(w: WallAt): { id: string; at: THREE.Vector3 } {
  const s0 = w.stones[0], ox = s0.x + ALONG[0] * WIDE * 3.5, oz = s0.z + ALONG[1] * WIDE * 3.5, along = (x: number, z: number) => (x - ox) * ALONG[0] + (z - oz) * ALONG[1], g0 = w.ground(ox, oz), id = `ishigaki#${++made}`;
  // (the wall's line is that of the stones: their mean distance out)
  const off = w.stones.reduce((t, q) => t + (q.x - ox) * OUT[0] + (q.z - oz) * OUT[1], 0) / w.stones.length, ys = Array.from({ length: 41 }, (_, k) => { const a = -4 + k * 0.2; return w.ground(ox + ALONG[0] * a + OUT[0] * off, oz + ALONG[1] * a + OUT[1] * off) - g0; });
  const under = (a: number) => { const u = Math.max(0, Math.min(39.999, (a + 4) / 0.2)), i = Math.floor(u); return ys[i] + (ys[i + 1] - ys[i]) * (u - i); };
  const put: Put = (a, y, b) => [ALONG[0] * a + OUT[0] * (b + off), under(a) + (y < 0.02 ? y - 0.1 : y), ALONG[1] * a + OUT[1] * (b + off)];
  derive(id, 'ishigaki', (m: Model): Model => {
    const src = Object.values(m.states)[0], stuff = src.near[0].stuff, B = blocks(w, 0, along), tint = [0, 0, 0]; let n = 0;
    for (const st of Object.values(m.states)) { const c = st.near[0].geo.getAttribute('color'); for (let i = 0; i < c.count; i += 7) { tint[0] += c.getX(i); tint[1] += c.getY(i); tint[2] += c.getZ(i); n++; } } for (let k = 0; k < 3; k++) tint[k] *= 1.08 / n;
    // what lies within, seen only as the dark of a joint
    const core = B.filter((q) => q.face === -1 && q.ha > 0.07).map((q): Block => { const thin = B.some((f) => f.face === 1 && Math.abs(f.a - q.a) < q.ha + f.ha && Math.abs(f.y - q.y) < q.hy + f.hy), d = deep(q.y); return { ...q, b: thin ? 0 : -d * 0.42, ha: q.ha + 0.012, hy: q.hy + 0.01, hb: thin ? d * 0.74 : d * 0.34, face: 0, tone: 0.3, open: 0.15, tilt: 0 }; });
    const level = (l: 'near' | 'mid' | 'far'): Piece[] => { const O = fresh(); for (const q of B) if (l !== 'far' || q.ha > 0.07) stone(O, q, LINES[l], put, tint, l === 'far'); for (const q of core) stone(O, q, LINES.far, put, tint, true); return [{ geo: geoOf(O), stuff }]; };
    const S = fresh(); for (const q of core) stone(S, { ...q, hb: q.hb * 1.3 }, LINES.far, put, tint, true); for (const q of B) if (!q.face) stone(S, q, LINES.far, put, tint, true);
    const whole: State = { near: level('near'), mid: level('mid'), far: level('far'), shadow: [{ geo: geoOf(S), stuff: src.shadow[0].stuff }] };
    return { id, states: { whole }, upto: { near: 9, mid: 26 }, sway: false, anchors: {} };
  });
  return { id, at: new THREE.Vector3(ox, g0, oz) };
}
