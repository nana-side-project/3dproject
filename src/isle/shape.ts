// The one form of a piece, for touching, for walking round it, for what it keeps off, and for the picture: what is drawn must be this, or ends float.
//   A rod: a round stick from x = -len/2 (d0 thick) to +len/2 (d1). Its two ends lie ON its own x; its crook bows out to its own +z, most in the
//   middle, by bend x len. So with no roll it lies flat on the sand.
//   A forked end: the stem stops fork().deep short of the end, and from there two prongs spread in its own x-z plane, 30 degrees to either
//   side, 0.7 as thick, their tips level with the end (so it too lies flat with no roll). When it stands, a pole laid in it goes along its own y
//   (more or less: 60 degrees aside still fits a thin one).
//   A flat thing, a stone: a box, len x d1 x d0. Cord lies as a coil (COIL).
import type { Piece, Pose, V3 } from './types';
import { add, clamp, turn } from './vec';

/** A straight bit of a stick: from a to b, ra and rb its half thickness there. s: how far along the piece a and b are, from its middle. prong: of a fork. */
export interface Bit { a: V3; b: V3; ra: number; rb: number; sa: number; sb: number; prong?: 0 | 1 }
export const COIL: V3 = [0.26, 0.05, 0.26], PRONG = 0.7, SPREAD = Math.PI / 6;
export const isRod = (x: Pick<Piece, 'shape'>) => x.shape === 'rod';
export const kg = (x: Piece) => (x.mg + x.water) / 1e6;
/** Half its thickness at s (m from its middle, along it). */
export const half = (x: Piece, s: number) => (x.d0 + (x.d1 - x.d0) * clamp(s / x.len + 0.5, 0, 1)) / 2;
/** How far its crook stands out at s. */
export const crook = (x: Piece, s: number) => { const t = clamp(s / x.len + 0.5, 0, 1); return 4 * t * (1 - t) * x.bend * x.len; };
/** A forked end: how deep the fork is, and half the thickness of its prongs; null if that end has none. */
export function fork(x: Piece, end: 0 | 1): { deep: number; r: number } | null {
  if (!isRod(x) || x.ends[end] !== 'fork') return null; const d = end ? x.d1 : x.d0;
  return { deep: Math.min(clamp(3 * d, 0.1, 0.2), x.len / 3), r: d * PRONG / 2 };
}
/** A rod's bits in its own frame. */
export function bits(x: Piece): Bit[] {
  const f0 = fork(x, 0), f1 = fork(x, 1), L = x.len / 2, from = -L + (f0?.deep ?? 0), to = L - (f1?.deep ?? 0), n = Math.abs(x.bend) * x.len < 0.004 ? 1 : 6, out: Bit[] = [];
  for (let i = 0; i < n; i++) { const sa = from + (to - from) * i / n, sb = from + (to - from) * (i + 1) / n; out.push({ a: [sa, 0, crook(x, sa)], b: [sb, 0, crook(x, sb)], ra: half(x, sa), rb: half(x, sb), sa, sb }); }
  for (const [f, s, e] of [[f0, from, -L], [f1, to, L]] as const) if (f) for (const k of [0, 1] as const) out.push({ a: [s, 0, crook(x, s)], b: [e, 0, crook(x, s) + (k ? 1 : -1) * f.deep * Math.tan(SPREAD)], ra: f.r, rb: f.r, sa: s, sb: e, prong: k });
  return out;
}
/** The same where the piece lies. */
export const placed = (local: readonly Bit[], pose: Pose): Bit[] => local.map((b) => ({ ...b, a: add(pose.p, turn(pose.q, b.a)), b: add(pose.p, turn(pose.q, b.b)) }));
/** The box of what is no rod: along its x, its y (up), its z. */
export const box = (x: Piece): V3 => (x.shape === 'cord' ? COIL : [x.len, x.d1, x.d0]);
export const endAt = (x: Piece, end: 0 | 1, pose: Pose = x.at.pose): V3 => add(pose.p, turn(pose.q, [(end ? 1 : -1) * x.len / 2, 0, 0]));
export const wayOf = (pose: Pose): V3 => turn(pose.q, [1, 0, 0]);

/** An upright round: how bodies, and the island's own solids, know what stands in the way. */
export interface Round { x: number; z: number; r: number; y0: number; y1: number }
/** A piece as a row of upright rounds, close enough that nothing slips between: for walking round it, and for the island's solids. */
export function rounds(x: Piece): Round[] {
  const pose = x.at.pose, out: Round[] = [];
  if (isRod(x)) {
    for (const b of placed(bits(x), pose)) {
      const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], dz = b.b[2] - b.a[2], flat = Math.hypot(dx, dz), L = Math.hypot(flat, dy) || 1, r = Math.max(b.ra, b.rb), n = Math.max(1, Math.ceil(flat / Math.max(0.12, 2 * r)));
      const lie = r * flat / L;   // (how far its skin stands over and under its middle line)
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, h = Math.abs(dy) / n / 2, y = b.a[1] + dy * t, rr = b.ra + (b.rb - b.ra) * t; out.push({ x: b.a[0] + dx * t, z: b.a[2] + dz * t, r: Math.max(rr, flat / n / 2), y0: y - h - lie, y1: y + h + lie }); }
    }
    return out;
  }
  const [lx, ly, lz] = box(x), u = turn(pose.q, [1, 0, 0]), v = turn(pose.q, [0, 1, 0]), w = turn(pose.q, [0, 0, 1]), cell = Math.max(0.1, Math.min(0.2, Math.min(lx, lz))), n = Math.ceil(lx / cell), m = Math.ceil(lz / cell);
  const tall = (Math.abs(v[1]) * ly + Math.abs(u[1]) * lx / n + Math.abs(w[1]) * lz / m) / 2, r = Math.hypot(lx / n, lz / m) / 2;
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const c = add(pose.p, turn(pose.q, [((i + 0.5) / n - 0.5) * lx, 0, ((k + 0.5) / m - 0.5) * lz])); out.push({ x: c[0], z: c[2], r, y0: c[1] - tall, y1: c[1] + tall }); }
  return out;
}
