// The stream's picture, look 2 only (docs/look-camera.md): where the camera on air stands, how high, how far and with which
// lens, chosen for the picture — does the face show (three quarters from the front best), how much of the picture is near
// leaves, what lies behind (sea, sky and the house, not a wall of bush), which side the light comes from — where today's
// (fleet.ts camFor) takes the first side that sees the resident.
//  - The picture alone. The fleet goes on exactly as before underneath: whom it follows, when it cuts, where the drone is,
//    what the sea and the birds keep about (main.ts). None of that reads anything from here, and nothing here draws chance.
//  - The fleet's rules are kept: head, middle and feet in sight past the ground and what cannot be gone through, 3 m of
//    crown at most, 0.4 m clear of the ground, no change of side while a line is being said.
//  - It stands still while the resident stands, whatever way its head turns; it goes along ahead of or beside one that walks.
//    A change near by is a slow glide; a wide one a cut (never a swing round the resident).
//  - The search is spread: a share of the ways it might stand each frame, a whole round in about a second and a half.
// Pure here (scripts/cam2-check.ts); main.ts puts the camera there.
import { headOf, midOf, inLeaves, LEAVES_MAX, type Ground, type Solid, type SolidsLike, type Who, type Pose } from './fleet';

export interface Bush { x: number; z: number; y0: number; y1: number; r: number }
export interface World2 extends Ground {
  solids?: SolidsLike | null;
  /** The plants that are left out when they stand in the way (ocean/ghost.ts), as upright cylinders: a new list when they change. */
  plants?: () => readonly (readonly Bush[])[];
  /** The way to the sun (or the moon by night), and how high. */
  sun?: { x: number; y: number; z: number };
  /** What lies low and wide where somebody works (the store of boards by the bench): no wall to the lens, but not to fill the foot of the picture. */
  low?: readonly { x: number; z: number; r: number; y1: number }[];
  /** All the residents: the others are good company in the picture, but not right before the lens. */
  company?: readonly Who[];
}
/** A way to stand: a: the way from the resident to the camera (rad, world); up: the lens over the resident's ground (m). */
export interface Stand { a: number; up: number; d: number; fov: number }
/** What a view is made of, each 0..1 or in metres. */
export interface Parts { face: number; sea: number; line: number; sky: number; near: number; wall: number; frame: number; light: number; bushes: number; leaves: number; home: number; /** (at its work) how much of the body the bench hides; how much of the picture's foot a heap of boards takes */ hid?: number; heap?: number }
export interface Found extends Stand { score: number; parts: Parts; /** The lens turned that much further, past a post at the edge (rad). */ slip?: number }

const TAU = Math.PI * 2;
export const turn = (to: number, from: number) => { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)); export const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/** The lenses and distances, for a robot; for the animals (low, longer than high) as near again as `SMALL`. */
const LENS: [number, number][] = [[3.5, 46], [4.6, 40], [5.4, 50]], SMALL = 0.8;
/** Seconds between two looks for a better place for the one filmed; and for each of the others in turn, so that a cut finds its way ready. */
const EACH = 1, ROUND = 2.5;
/** And the ones for a pair of hands at work: closer in the picture, what stands about left out; OVER from just across the bench, past what is heaped before it. */
const CLOSE: [number, number] = [3.5, 35], NEARER: [number, number] = [2.6, 44], OVER: [number, number] = [2.05, 50], TIGHT: [number, number] = [2.5, 50];
const UPS = [0.95, 1.45, 2.1], LOW = 0.72, WAYS = 24;   // (LOW: for one bent over its work, whose face looks down)
/** How far the face of the one filmed looks down as it is drawn (rad), if that is known. */
const tiltOf = (r: Who) => (r as { tilt?: number }).tilt ?? 0;
/** Nearer than this to something that cannot be gone through, the lens does not go (m, past its own size). */
export const CLEAR = 0.35;

// ---------- what stands about ----------
const G = 512, HALF = G / 2;
/** The ground, the crowns and the plants about the island, read once and kept (the crowns read again every few minutes: trees are felled). */
export class Land {
  private hs = new Float32Array(G * G).fill(NaN); private os = new Float32Array(G * G).fill(NaN); private at = -1e9; private x0: number; private z0: number;
  private cell = new Map<number, Bush[]>(); private lists: readonly (readonly Bush[])[] = [];
  constructor(private w: World2, x: number, z: number) { this.x0 = Math.round(x) - HALF; this.z0 = Math.round(z) - HALF; }
  has(x: number, z: number) { const i = x - this.x0, j = z - this.z0; return i > 90 && j > 90 && i < G - 90 && j < G - 90; }
  fresh(now: number) {
    if (now - this.at > 180) { this.at = now; this.os.fill(NaN); }
    const l = this.w.plants?.() ?? []; if (l.length === this.lists.length && l.every((q, i) => q === this.lists[i])) return;
    this.lists = l; this.cell.clear();
    for (const q of l) for (const p of q) for (let i = Math.floor((p.x - p.r) / 2); i <= Math.floor((p.x + p.r) / 2); i++) for (let j = Math.floor((p.z - p.r) / 2); j <= Math.floor((p.z + p.r) / 2); j++) { const k = i * 65536 + j; let c = this.cell.get(k); if (!c) this.cell.set(k, c = []); c.push(p); }
  }
  h(x: number, z: number) { const i = Math.round(x) - this.x0, j = Math.round(z) - this.z0; if (i < 0 || j < 0 || i >= G || j >= G) return this.w.h(x, z); const k = j * G + i, v = this.hs[k]; return v === v ? v : (this.hs[k] = this.w.h(i + this.x0, j + this.z0)); }
  over(x: number, z: number) { if (!this.w.over) return -1e9; const i = Math.round(x) - this.x0, j = Math.round(z) - this.z0; if (i < 0 || j < 0 || i >= G || j >= G) return -1e9; const k = j * G + i, v = this.os[k]; return v === v ? v : (this.os[k] = this.w.over(i + this.x0, j + this.z0)); }
  bush(x: number, y: number, z: number, not: readonly Bush[]): Bush | null { for (const p of this.cell.get(Math.floor(x / 2) * 65536 + Math.floor(z / 2)) ?? []) if (y > p.y0 && y < p.y1 && (p.x - x) ** 2 + (p.z - z) ** 2 < p.r * p.r * 0.8 && !not.includes(p)) return p; return null; }
  /** The plants within `rad` of a place. */
  about(x: number, z: number, rad: number) { const s = new Set<Bush>(); for (let i = Math.floor((x - rad) / 2); i <= Math.floor((x + rad) / 2); i++) for (let j = Math.floor((z - rad) / 2); j <= Math.floor((z + rad) / 2); j++) for (const p of this.cell.get(i * 65536 + j) ?? []) s.add(p); return [...s]; }
}

/** Whether the line a → b (its last `spare` m left out) goes through the upright cylinder s. */
export function through(ax: number, ay: number, az: number, bx: number, by: number, bz: number, s: { x: number; z: number; r: number; y0: number; y1: number }, spare: number) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, ex = ax - s.x, ez = az - s.z, A = dx * dx + dz * dz, B = ex * dx + ez * dz, C = ex * ex + ez * ez - s.r * s.r, L = Math.sqrt(A + dy * dy), end = 1 - spare / Math.max(L, spare + 1e-3);
  let t0 = 0, t1 = end; if (A > 1e-9) { const D = B * B - A * C; if (D <= 0) return false; const q = Math.sqrt(D); t0 = Math.max(0, (-B - q) / A); t1 = Math.min(end, (-B + q) / A); } else if (C > 0) return false;
  if (t0 >= t1) return false;
  const u = ay + dy * t0, v = ay + dy * t1; return Math.max(u, v) > s.y0 && Math.min(u, v) < s.y1;
}

/** Whether a lens at p stands in the open and has q in sight: in no wall, trunk, bush or crown, and none of them between. */
export function openView(w: World2, p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }): boolean {
  let ok = true; const t = { x: q.x, y: q.y + 0.08, z: q.z }, s1 = Math.hypot(p.x - q.x, p.z - q.z) / 2 + 0.6;
  const no = (s: { x: number; z: number; r: number; y0: number; y1: number }, by: number) => { if ((Math.hypot(s.x - p.x, s.z - p.z) < s.r + by && p.y > s.y0 - 0.1 && p.y < s.y1 + 0.1) || through(p.x, p.y, p.z, t.x, t.y, t.z, s, 0.25)) ok = false; };
  w.solids?.each((p.x + q.x) / 2, (p.z + q.z) / 2, s1, (s) => no(s, 0.25));
  if (ok) for (const l of w.plants?.() ?? []) for (const b of l) if (Math.hypot(b.x - p.x, b.z - p.z) < b.r + 2 * s1) no(b, 0.1);
  return ok && !(w.over && inLeaves(w, p.x, p.y, p.z));
}

const COLS = [-0.92, -0.72, -0.52, -0.32, -0.12, 0.12, 0.32, 0.52, 0.72, 0.92], ROWS = [0.8, 0.45, 0.15, -0.12, -0.5];
const REACH: number[] = []; for (let t = 0.5; t < 150; t += t < 8 ? 0.5 : t < 24 ? 1.2 : t < 60 ? 3 : 8) REACH.push(t);

/** What it is doing, and whether it is on its way: a place found for the one is none for the other. */
const doing = (r: Who, go: number) => `${(r as { act?: string }).act ?? ''} ${go > 0.15}`;
/** Looks for the best ways to film one resident where it is: a few ways each time `work` is called, best first in `best`. */
export class Search {
  best: Found[] = []; done = false; readonly h: number; x: number; z: number; begun: number; /** What it was doing when the search began, and whether it stood. */ readonly for: string;
  private list: Found[] = []; private i = 0; private stage = 0; private near: Solid[] = []; private bushes: Bush[] = [];
  readonly g: number; readonly small: boolean;
  constructor(readonly w: World2, readonly land: Land, readonly r: Who, now: number, readonly v = { x: 0, z: 0 }, readonly keep: Stand | null = null) {
    this.x = r.pos.x; this.z = r.pos.z; this.h = r.head ?? 0; this.begun = now; this.for = doing(r, Math.hypot(v.x, v.z)); this.g = r.pos.y; this.small = !!r.sp?.living; land.fresh(now);
    w.solids?.each(this.x, this.z, 9, (s) => { this.near.push(s); }); this.bushes = land.about(this.x, this.z, 9);
    const k = this.small ? SMALL : 1;
    if (this.near.some((s) => s.kind === 'house' && Math.hypot(s.x - this.x, s.z - this.z) < s.r - 0.3 && this.g + 0.5 > s.y0 && this.g + 0.5 < s.y1)) { this.done = true; return; }   // (inside the house: nowhere)
    const tight = !this.small && this.near.filter((s) => s.kind !== 'trunk' && Math.hypot(s.x - this.x, s.z - this.z) < 3.4).length > 5;   // (between walls: no room for the usual distance)
    if (keep) this.list.push({ ...keep, score: 0, parts: null as unknown as Parts });
    for (let n = 0; n < WAYS; n++) for (const [d, fov] of this.busy() ? [CLOSE, NEARER, OVER, ...LENS] : tight ? [TIGHT, ...LENS] : LENS) for (const up of fov === OVER[1] && d === OVER[0] ? [1.2] : this.busy() ? [LOW, ...UPS] : UPS) this.list.push({ a: (r.head ?? 0) + (n / WAYS) * TAU, up: up * k, d: d * k, fov, score: 0, parts: null as unknown as Parts });
  }
  private busy() { return !this.small && (this.r as { act?: string }).act === 'work'; }
  /** The camera's place for a way to stand (null: it cannot be there). */
  place(s: Stand, ox = 0, oz = 0) {
    const x = this.x + ox + Math.sin(s.a) * s.d, z = this.z + oz + Math.cos(s.a) * s.d, gr = Math.max(this.land.h(x, z), 0), y = this.g + s.up;
    if (y < gr + 0.4) { if (gr + 0.4 > this.g + 3) return null; return { x, y: gr + 0.4, z }; } return { x, y, z };
  }
  /** Whether it stands clear and has head, middle and feet in sight; how much crown and how many plants lie between. Null: not. */
  sees(s: Stand, ox = 0, oz = 0): { leaves: number; bushes: Bush[] } | null {
    const p = this.place(s, ox, oz); if (!p) return null;
    for (const q of this.near) if (p.y > q.y0 - 0.2 && p.y < q.y1 + 0.2 && Math.hypot(q.x - p.x, q.z - p.z) < q.r + CLEAR) return null;
    const x = this.x + ox, z = this.z + oz, ups = [headOf(this.r), midOf(this.r), 0.15]; let leaves = 0; const hit: Bush[] = [];
    for (const u of ups) {
      const y = this.g + u;
      // (what it works at stands before its feet: no matter, from the front it is part of the picture)
      for (const q of this.near) if (!(q.kind === 'bench' && u < 0.6 && this.busy()) && through(p.x, p.y, p.z, x, y, z, q, 0.45)) return null;
      let lv = 0; for (let t = 0.25; t < s.d - 0.4; t += 0.5) { const k = t / s.d, X = p.x + (x - p.x) * k, Y = p.y + (y - p.y) * k, Z = p.z + (z - p.z) * k; if (Y < this.land.h(X, Z) - 0.1 && Y < this.w.h(X, Z) - 0.05) return null; if (this.w.over && inLeaves(this.lit, X, Y, Z)) lv += 0.5; }
      leaves = Math.max(leaves, lv);
    }
    if (leaves > LEAVES_MAX) return null;
    for (const q of this.bushes) if ((Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.2 && p.y > q.y0 - 1.2 && p.y < q.y1 + 1.2) || ups.some((u) => through(p.x, p.y, p.z, x, this.g + u, z, q, 0.1))) hit.push(q);
    return { leaves, bushes: hit };
  }
  private lit: Ground = { h: (x, z) => this.land.h(x, z), over: (x, z) => this.land.over(x, z) };
  /** The face and the light, and what is in the way: cheap. False: not a way to stand. */
  private first(c: Found): boolean {
    const s = this.sees(c); if (!s) return false;
    const go = Math.hypot(this.v.x, this.v.z);
    if (go > 0.15) for (const t of this.keep && c === this.list[0] ? [0.8] : [1.2, 2.6]) if (!this.sees(c, this.v.x * t, this.v.z * t)) return false;   // (one that walks: also where it will be)
    // (0: straight before its face. One bent over its work looks down: from low before it the face is seen, from the side or from above it is an edge)
    const side = turn(c.a, this.r.head ?? 0), tilt = tiltOf(this.r), el = Math.atan2(c.up - headOf(this.r), c.d), f = tilt > 0.12 ? Math.acos(clamp(Math.cos(tilt) * Math.cos(el) * Math.cos(side) - Math.sin(tilt) * Math.sin(el), -1, 1)) * 180 / Math.PI : Math.abs(side) * 180 / Math.PI;
    const face = this.small ? (f < 30 ? 0.75 + f / 120 : 1 - smooth(75, 150, f)) : (f < 25 ? 0.8 + f / 125 : this.busy() ? 1 - smooth(30, 86, f) : 1 - smooth(42, 104, f));   // (its hands at work the head sways by twenty degrees and more: a place with that much to spare)
    let light = 0.5; const sun = this.w.sun; if (sun && sun.y > 0.02) { const k = turn(c.a, Math.atan2(sun.x, sun.z)), b = Math.cos(k), low = 1 - smooth(0.2, 0.7, sun.y); light = 0.5 + (b > 0 ? 0.5 * Math.min(1, b * 1.6) * (1 - 0.35 * Math.max(0, b - 0.8) * 5) : 0.42 * b) * (0.45 + 0.55 * low); }   // (from beside or behind the lens; a little less straight along it, where nothing throws a shadow that shows)
    c.parts = { face, sea: 0, line: 0, sky: 0, near: 0, wall: 0, frame: 0, light, bushes: s.bushes.length, leaves: s.leaves, home: 0 };
    let with2 = 0; const p = this.place(c)!; for (const o of this.w.company ?? []) if (o.id !== this.r.id) {
      const x = o.pos.x - p.x, z = o.pos.z - p.z, d = Math.hypot(x, z), h = headOf(o); if (d > 14 || Math.abs(o.pos.y - this.g) > 2) continue; const w = turn(Math.atan2(x, z), c.a + Math.PI), half = Math.atan(Math.tan(c.fov * Math.PI / 360) * 16 / 9);
      if (d < 0.9 || (d < c.d - 0.2 && through(p.x, p.y, p.z, this.x, this.g + midOf(this.r), this.z, { x: o.pos.x, z: o.pos.z, r: 0.4, y0: this.g, y1: this.g + h }, 0.3))) with2 -= 1; else if (Math.abs(w) < half * 1.05) with2 += d < c.d * 0.7 ? -0.6 : d < 9 ? 0.12 : 0.05; }
    // (one that works with its hands at something before it: nearer, from a little higher, over the board's edge, and from its right, where the work lies open)
    const job = this.busy() ? (c.up < 0.8 ? -0.3 : c.up < 1.2 ? (tiltOf(this.r) > 0.3 ? 0 : -0.45) : c.up > 1.8 ? -0.5 : 0) + (c.d < 4 ? 0.2 : 0) + (c.fov === CLOSE[1] ? 0.3 : c.fov === NEARER[1] || c.fov === OVER[1] ? 0.2 : 0) + (turn(c.a, this.r.head ?? 0) < -0.2 ? 0.15 : 0) - 1.4 * (1 - smooth(0.55, 0.92, face)) : 0;   // (bent over its work the face is soon lost: no side view, if there is a better)
    // (and not over a roof: it fills the foot of the picture)
    const q0 = this.place(c)!, roof = this.near.some((q) => q.kind !== 'trunk' && q.r > 0.4 && q.y1 < q0.y && q.y1 > this.g + 0.6 && Math.hypot(q.x - q0.x, q.z - q0.z) < q.r + 2.2) ? 2 : 0;
    // (nor with a post right before the lens: a bar down the whole picture)
    const hw = Math.atan(Math.tan(c.fov * Math.PI / 360) * 16 / 9), mid = c.a + Math.PI + aim(c, this.r, 0).yaw; let bar = 0, close = 0, slip = 0; const tall = this.near.flatMap((q) => { if (!(q.r < 0.3 && q.y1 > q0.y - 0.35 * Math.hypot(q.x - q0.x, q.z - q0.z) && q.y0 < q0.y)) return []; const x = q.x - q0.x, z = q.z - q0.z, l = Math.hypot(x, z); return l < 1.3 * c.d && (l < 2 || q.y1 > q0.y) ? [{ l, off: turn(Math.atan2(x, z), mid), half: (q.r + 0.04) / Math.max(0.3, l) }] : []; });
    // (one that stands only in the outer edge of it: the lens a little further round, and it is out; whoever is filmed then stands nearer the third)
    const reach = (turned: number) => tall.filter((q) => Math.abs(q.off - turned) - q.half < hw * 1.02); let into = reach(0); if (go <= 0.15 && into.length) for (const k of [0.07, -0.07, 0.14, -0.14, 0.2, -0.2]) { const l = reach(k * hw); if (l.length < into.length) { into = l; slip = k * hw; } }
    for (const q of into) if (q.l < 2) close += 1; else bar += q.l < 0.6 * c.d ? 0.5 : 0.35; c.slip = slip;
    // (nor over a wall: its top is a road across the foot of the picture)
    let wall = 0; for (const q of this.near) if (q.kind === 'post' && q.r >= 0.3 && q.r < 0.4 && q.y1 > this.g + 0.4 && q.y1 < q0.y + 0.4) { const x = q.x - q0.x, z = q.z - q0.z; if (Math.hypot(x, z) < 0.95 * c.d && Math.abs(turn(Math.atan2(x, z), mid)) < hw * 1.1) wall += 0.18; }
    // (at its work: the body beside what it works at and not behind it, and no heap of boards across the foot of the picture)
    let hid = 0, heap = 0; if (this.busy()) {
      const sx = Math.cos(c.a) * 0.13, sz = -Math.sin(c.a) * 0.13; for (const u of [0.18, 0.4]) for (const k of [-1, 1]) if (this.near.some((q) => q.kind === 'bench' && through(q0.x, q0.y, q0.z, this.x + sx * k, this.g + u, this.z + sz * k, q, 0.1))) hid += 0.25;
      const half = c.fov * Math.PI / 360, foot = Math.atan2(q0.y - this.g - midOf(this.r), c.d) - aim(c, this.r, 0).pitch + half;
      for (const q of this.w.low ?? []) { const x = q.x - q0.x, z = q.z - q0.z, l = Math.max(0.3, Math.hypot(x, z)); if (l < c.d * 1.05 && Math.abs(turn(Math.atan2(x, z), mid)) < hw + q.r / l * 0.6 && Math.atan2(q0.y - q.y1, l + q.r) < foot) heap = Math.max(heap, smooth(0.15, 0.6, q.r / l / Math.tan(half) / 1.6)); }
    }
    c.parts.hid = hid; c.parts.heap = heap; c.score = job - 0.75 * hid - 1.1 * heap - roof - Math.min(1.4, bar) - Math.min(2, close) - Math.min(1.5, wall) + with2 - (c.d * Math.tan(c.fov * Math.PI / 360) > 2.2 * (this.small ? SMALL : 1) ? 0.65 : 0) + 1.9 * face - 1.5 * (1 - smooth(0.35, 0.8, face)) + 0.35 * light - 0.3 * Math.min(3, s.bushes.length) - 0.12 * s.leaves; (c as any).out = s.bushes; return true;
  }
  /** What the picture is made of: fifty lines through it. */
  private second(c: Found) {
    const p = this.place(c)!, out: Bush[] = (c as any).out, L = this.land, A = aim(c, this.r, 0), tx = this.x + 0, tz = this.z, dx = tx - p.x, dz = tz - p.z, yaw = Math.atan2(dx, dz) + A.yaw + (c.slip ?? 0), pitch = Math.atan2(this.g + midOf(this.r) - p.y, Math.hypot(dx, dz)) + A.pitch;
    const th = Math.tan(c.fov * Math.PI / 360), tw = th * 16 / 9, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), own = -Math.tan(A.yaw) / -tw;
    let sea = 0, sky = 0, near = 0, wall = 0, all = 0, behind = 0, home = 0; const side = [0, 0];
    for (const u of COLS) for (const v of ROWS) {
      const X = u * tw, Y = v * th, ry = sp + Y * cp, rz = cp - Y * sp, l = Math.sqrt(X * X + ry * ry + rz * rz), ux = (sy * rz - cy * X) / l, uy = ry / l, uz = (cy * rz + sy * X) / l;
      let what = 'sky', at = 150;
      for (const t of REACH) {
        const x = p.x + ux * t, y = p.y + uy * t, z = p.z + uz * t; if (y > 26) break;
        const g = L.h(x, z); if (y < Math.max(g, 0)) { what = g < -0.1 ? 'sea' : 'land'; at = t; break; }
        if (L.bush(x, y, z, out)) { what = 'leaf'; at = t; break; }
        if (t > 1.5 && this.w.over) { const o = L.over(x, z) - 0.5; if (o > -1e8 && y < o && o - g > 1.2 && y > g + 0.4 * (o - g)) { what = 'leaf'; at = t; break; } }
        if (t < 9) for (const s of this.near) if (y > s.y0 && y < s.y1 && (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r) { what = s.kind === 'trunk' ? 'leaf' : 'thing'; at = t; break; }
        if (what !== 'sky') break;
      }
      all++; const by = Math.abs(u - own) < 0.45 && v > -0.3; if (by) behind++;   // (by: about the resident's head and body)
      if (what === 'sea') sea++; else if (what === 'sky') { sky++; } else if (what === 'thing') { home++; if (at < Math.max(1.7, 0.62 * c.d)) near++; }
      else if (what === 'leaf') { if (at < 7) { near++; if (Math.abs(u) > 0.4) side[u < 0 ? 0 : 1]++; } if (by) wall += at < 6 ? 1 : at < 14 ? 0.75 : at < 30 ? 0.3 : 0.05; }
    }
    // (and along the horizon, a degree and a half under it: the sea is a thin line there from a resident's height, seen under the trees' crowns)
    let line = 0; for (const u of COLS) { const l = Math.hypot(1, u * tw), ux = (sy - cy * u * tw) / l, uz = (cy + sy * u * tw) / l; for (const t of REACH) { const x = p.x + ux * t, y = p.y - 0.026 * t, z = p.z + uz * t, g = L.h(x, z); if (y < Math.max(g, 0)) { if (g < -0.1) line++; break; } if (L.bush(x, y, z, out)) break; if (this.w.over) { const o = L.over(x, z) - 0.5; if (o > -1e8 && y < o && o - g > 1.2 && y > g + 0.4 * (o - g)) break; } } }
    const q = c.parts, n = near / all, S = [side[0] / 15, side[1] / 15]; q.sea = sea / all; q.sky = sky / all; q.near = n; q.wall = wall / Math.max(1, behind); q.home = home / all;
    q.frame = Math.min(1, Math.max(S[0], S[1]) * 1.6) * (1 - Math.min(1, Math.min(S[0], S[1]) * 3)) * (1 - smooth(0.28, 0.45, n));   // (one side dark with a tree, the other open)
    q.line = line / COLS.length; c.score += 1.1 * Math.min(1, Math.max(q.sea / 0.12, q.line * 0.7)) + 0.75 * Math.min(1, q.sky / 0.35) - 0.8 * q.wall - 2.2 * smooth(0.16, 0.5, n) + 0.35 * q.frame + 0.2 * Math.min(1, q.home / 0.15);
  }
  /** Goes on with the search for `ms` milliseconds at most; true once it is done. */
  work(ms: number, clock: () => number = () => performance.now()): boolean {
    const end = clock() + ms;
    while (!this.done) {
      if (this.stage === 0) {
        for (let k = 0; k < 4 && this.i < this.list.length; k++) { const c = this.list[this.i++]; if (this.first(c)) this.best.push(c); }
        if (this.i >= this.list.length) {   // (then the pictures of the likeliest, and of each way round that is open at all)
          const kept = this.keep && this.best[0] === this.list[0] ? this.best.shift()! : null; this.best.sort((a, b) => b.score - a.score);
          const pick: Found[] = kept ? [kept] : [], ways = new Map<number, number>();
          for (const c of this.best) { const w = Math.round(c.a / TAU * WAYS), n = ways.get(w) ?? 0; if (n < 2 && pick.length < 34) { ways.set(w, n + 1); pick.push(c); } }
          this.best = pick; this.stage = 1; this.i = 0;
        }
      } else {
        if (this.i < this.best.length) this.second(this.best[this.i++]);
        else { this.kept = this.keep ? this.best.find((c) => c.a === this.keep!.a && c.d === this.keep!.d && c.up === this.keep!.up) ?? null : null; this.best.sort((a, b) => b.score - a.score); this.done = true; }
      }
      if (clock() >= end) break;
    }
    return this.done;
  }
  /** The way it stands now, judged as the rest (null: it can no longer stand there). */
  kept: Found | null = null;
}

/** How the picture is held: the resident a little to the side it does not look to, and a little under the middle (rad).
 *  yaw turns the lens away from it, `side` 0: by its head. */
export function aim(s: Stand, r: Who, side: number): { yaw: number; pitch: number; side: number } {
  const f = turn(r.head ?? 0, s.a + Math.PI), to = side || (Math.abs(Math.sin(f)) < 0.15 ? 1 : Math.sin(f) > 0 ? 1 : -1), hw = Math.atan(Math.tan(s.fov * Math.PI / 360) * 16 / 9);
  return { yaw: to * hw * 0.17, pitch: s.fov * Math.PI / 180 * (r.sp?.living ? 0.05 : 0.07), side: to };
}

// ---------- the camera on air ----------
export interface Shot2 { x: number; y: number; z: number; yaw: number; pitch: number; fov: number }
export const HOLD = 14, GLIDE_S = 3.4, NARROW = 0.6, LINE_S = 8;   // (s a view is held before a better one is taken; s a glide takes; rad: wider, it cuts; s a line being said holds a change off, at most)
/** Follows one resident at a time. */
export class Camera2 {
  now: Found | null = null; who: Who | null = null; age = 0; side = 1; hidden = 0; worse = 0;
  /** For the checks: cuts within one resident's shot, glides, and why the last. */
  stats = { cuts: 0, glides: 0, why: '', ms: 0, most: 0, searches: 0 };
  private land: Land | null = null; private landOf: World2['h'] | null = null; private search: Search | null = null; private ready = new Map<string, { t: number; x: number; z: number; h: number; f: Found; for: string }>();
  private p = { x: 0, y: 0, z: 0 }; private v = { x: 0, z: 0 }; private last = { x: 0, z: 0 }; private from: Stand | null = null; private k = 1; private sideK = 1; private slipK = 0; private yaw = 0; private push = { x: 0, z: 0 }; private look = -9; private round = 0; private t = 0; private others = 0;
  constructor(private W: () => World2 | null) {}
  private on(w: World2, x: number, z: number) { if (!this.land || this.landOf !== w.h || !this.land.has(x, z)) { this.land = new Land(w, x, z); if (this.landOf !== w.h) this.far.clear(); this.landOf = w.h; } return this.land; }
  /** The best way to stand for r now, all of it worked out at once (a cut to one not looked for yet; the lab). */
  best(r: Who, all = false): Found | null | Found[] { const w = this.W(); if (!w) return null; const s = new Search(w, this.on(w, r.pos.x, r.pos.z), r, this.t); s.work(1e9); return all ? s.best : s.best[0] ?? null; }
  /** The best place found for r as it stands, faces and works now, of the last few seconds: what a cut to it would take. Null: none yet. */
  found(r: Who): Found | null { const h = this.ready.get(r.id); return h && this.t - h.t < 4 && h.for === doing(r, 0) && Math.hypot(h.x - r.pos.x, h.z - r.pos.z) < 0.5 && Math.abs(turn(h.h, r.head ?? 0)) < 0.4 ? h.f : null; }
  /** Cut to r: at once where it stands best, the way found meanwhile if there is one. */
  cut(r: Who) {
    const h = this.ready.get(r.id), f = h && this.t - h.t < 12 && Math.hypot(h.x - r.pos.x, h.z - r.pos.z) < 1.2 && Math.abs(turn(h.h, r.head ?? 0)) < 0.7 && ((r as { act?: string }).act !== 'work' || h.for === doing(r, 0)) ? h.f : this.best(r) as Found | null;
    this.who = r; this.search = null; this.p = { ...r.pos }; this.v = { x: 0, z: 0 }; this.last = { x: r.pos.x, z: r.pos.z }; this.take(f, true, 'cut'); this.stats.cuts--;
  }
  private take(f: Found | null, cut: boolean, why: string) {
    this.stats.why = why; this.age = 0; this.hidden = this.worse = 0; if (!f) { this.now = null; return; }
    if (cut || !this.now) { this.stats.cuts++; this.from = null; this.k = 1; this.round1 = 0; this.push = { x: 0, z: 0 }; } else { this.stats.glides++; this.from = this.stand(); this.k = 0; }
    this.now = { ...f }; this.side = aim(f, this.who!, 0).side; if (cut || !this.from) { this.sideK = this.side; this.slipK = f.slip ?? 0; this.off = turn(f.a, this.who!.head ?? 0); }   // (off: the side of its face kept from here on is the new one)
  }
  /** Where it stands this moment, a glide under way included. */
  private stand(): Stand {
    const n = this.now!; if (!this.from || this.k >= 1) return n; const k = this.k * this.k * (3 - 2 * this.k), f = this.from;
    return { a: f.a + turn(n.a, f.a) * k, up: f.up + (n.up - f.up) * k, d: f.d + (n.d - f.d) * k, fov: f.fov + (n.fov - f.fov) * k };
  }
  /** One frame on. others: the rest of the residents, looked round in turn so that a cut finds its way ready; talking: a
   *  line is being said. Null: nowhere to stand (today's camera is to be used). */
  step(r: Who, dt: number, others: readonly Who[] = [], talking = false, budget = 0.35): Shot2 | null {
    const w = this.W(); if (!w) return null; const t0 = performance.now(); this.t += dt; this.age += dt; this.said = talking ? this.said + dt : 0; talking &&= this.said < LINE_S;
    if (this.who !== r || Math.hypot(r.pos.x - this.p.x, r.pos.z - this.p.z) > 6) this.cut(r);
    const land = this.on(w, r.pos.x, r.pos.z), e = 1 - Math.exp(-dt / 0.35), P = this.p;
    if (dt > 0) { const u = Math.min(1, dt / 0.8); this.v.x += ((r.pos.x - this.last.x) / dt - this.v.x) * u; this.v.z += ((r.pos.z - this.last.z) / dt - this.v.z) * u; } this.last.x = r.pos.x; this.last.z = r.pos.z;
    P.x += (r.pos.x - P.x) * e; P.y += (r.pos.y - P.y) * e; P.z += (r.pos.z - P.z) * e;
    const go = Math.hypot(this.v.x, this.v.z);
    // the search: this one's, round and round (a second or so apart); between them the others' in turn
    if (!this.search) { const mine = this.t - this.look > EACH, o = mine ? r : this.t - this.round > ROUND ? others.filter((q) => q.id !== r.id)[this.others++ % Math.max(1, others.length - 1)] : undefined; if (o) { if (mine) this.look = this.t; else this.round = this.t; this.search = new Search(w, o === r ? land : this.landFor(w, o, land), o, this.t, o === r && go > 0.15 ? { ...this.v } : undefined, o === r && this.now ? { a: this.now.a, up: this.now.up, d: this.now.d, fov: this.now.fov } : null); } }
    if (this.search?.work(budget)) {
      const s = this.search; this.search = null; this.stats.searches++; const b = s.best[0];
      if (b) this.ready.set(s.r.id, { t: this.t, x: s.x, z: s.z, h: s.h, f: b, for: s.for }); else this.ready.delete(s.r.id);
      if (s.r === r) this.judge(s, b ?? null, go, talking, this.t - s.begun);
    }
    if (!this.now) { this.stats.ms = performance.now() - t0; return null; }
    if (this.k < 1) this.k = Math.min(1, this.k + dt / GLIDE_S);
    // (along with one that walks: round slowly to keep the same side of its face)
    if (go > 0.25 && this.k >= 1) { const want = (r.head ?? 0) + this.off, d = turn(want, this.now.a); const to = Math.abs(d) > 0.12 ? clamp(d * 0.7, -0.35, 0.35) : 0; this.round1 += (to - this.round1) * (1 - Math.exp(-dt / 0.7)); this.now.a += this.round1 * dt; } else { this.round1 *= Math.exp(-dt / 0.4); if (Math.abs(this.round1) < 1e-3) this.round1 = 0; this.now.a += this.round1 * dt; this.off = turn(this.now.a, r.head ?? 0); }
    const s = this.stand(); let x = P.x + Math.sin(s.a) * s.d, z = P.z + Math.cos(s.a) * s.d;
    // never in a trunk, a rock, a wall: pushed out, eased, and past all easing when it would be inside one
    let ox = 0, oz = 0; const y0 = P.y + s.up; w.solids?.each(x, z, 1.2, (q) => { if (go < 0.1 && this.k >= 1 && !this.push.x && !this.push.z) return; if (y0 < q.y0 - 0.2 || y0 > q.y1 + 0.2) return; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz) || 1e-3, o = (q.r + 0.75 - d) ** 2 / 0.9 * +(d < q.r + 0.75); if (o > 0) { ox += dx / d * o; oz += dz / d * o; } });
    const pe = 1 - Math.exp(-dt / 0.3); this.push.x += (ox - this.push.x) * pe; this.push.z += (oz - this.push.z) * pe; x += this.push.x; z += this.push.z;
    w.solids?.each(x, z, 0.5, (q) => { if (y0 < q.y0 - 0.1 || y0 > q.y1 + 0.1) return; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz) || 1e-3, o = q.r + 0.12 - d; if (o > 0) { x += dx / d * o; z += dz / d * o; } });
    const y = Math.max(P.y + s.up, w.h(x, z) + 0.4, 0.3), dx = P.x - x, dz = P.z - z, L = Math.hypot(dx, dz);
    this.sideK += (this.side - this.sideK) * (1 - Math.exp(-dt / 1.2)); this.slipK += ((go > 0.25 ? 0 : this.now.slip ?? 0) - this.slipK) * (1 - Math.exp(-dt / 1.6)); const A = aim(s, r, 1);
    this.stats.ms = performance.now() - t0; this.stats.most = Math.max(this.stats.most, this.stats.ms);
    return { x, y, z, yaw: Math.atan2(-dx, -dz) + A.yaw * this.sideK + this.slipK, pitch: Math.atan2(P.y + midOf(r) - y, L) + A.pitch, fov: s.fov };
  }
  private said = 0; private off = 0; private round1 = 0;   // (how it goes round with one that walks: the side of its face it keeps, and how fast it goes, rad/s)
  /** (one that is far off: a map of its own round it, kept) */
  private far = new Map<string, Land>();
  private landFor(w: World2, o: Who, land: Land) { if (land.has(o.pos.x, o.pos.z)) return land; let l = this.far.get(o.id); if (!l || this.landOf !== w.h || !l.has(o.pos.x, o.pos.z)) this.far.set(o.id, l = new Land(w, o.pos.x, o.pos.z)); return l; }
  private judge(s: Search, b: Found | null, go: number, talking: boolean, since: number) {
    if (!this.now) { if (b) this.take(b, true, 'first'); return; }
    if (this.k < 1) return;
    const k = s.kept, dt = since + EACH;
    if (!k) { this.hidden += dt; if (this.hidden > (this.age < 6 ? 4 : go > 0.25 ? 1.8 : 2.8) && b && !talking) this.change(b, 'hidden'); return; }
    this.hidden = 0; this.now.score = k.score; this.now.parts = k.parts; if (!b) return;
    const more = b.score - k.score, lost = k.parts.face < 0.25;
    // (seen from the side at its work: a view with its face is worth moving for. The head sways as it works and the figures with
    // it: a moment the other way takes a little off the wait, and does not begin it anew)
    const side = go < 0.25 && k.parts.face < 0.65 && b.parts.face > k.parts.face + 0.15;
    this.worse = more > (lost || side ? 0.5 : 1.1) ? this.worse + dt : Math.max(0, this.worse - dt);
    const off = lost && go > 0.25;   // (one that has turned about on its way: not followed by its back to the end)
    if (!talking && this.worse > (off ? 2.5 : 4.5) && this.age > (off ? HOLD * 0.5 : lost || side ? HOLD * 0.7 : HOLD * 1.4)) this.change(b, lost ? 'face' : 'better');
  }
  private change(b: Found, why: string) { this.take(b, Math.abs(turn(b.a, this.now!.a)) > NARROW || !this.clear(b), why); }
  /** Whether nothing stands on the way of a glide to b. */
  private clear(b: Stand) {
    const w = this.W(), n = this.now!, P = this.p, on = { x: P.x + this.v.x * GLIDE_S / 2, z: P.z + this.v.z * GLIDE_S / 2 }; let ok = true;
    for (let i = 1; i < 8 && ok; i++) { const k = i / 8, a = n.a + turn(b.a, n.a) * k, d = n.d + (b.d - n.d) * k, y = P.y + n.up + (b.up - n.up) * k; for (const q of [P, on]) { const x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; w?.solids?.each(x, z, 0.5, (s) => { if (y > s.y0 - 0.2 && y < s.y1 + 0.2 && Math.hypot(s.x - x, s.z - z) < s.r + 0.2) ok = false; }); } }
    return ok;
  }
}

// ---------- the house, and the places' fixed cameras (fixed.ts) ----------
/** Dot's house as upright cylinders, to look past and stand clear of: its walls up to the eaves, its roof over them. (Nothing
 *  that walks needs it so: solids.ts has its walls as it is built.) half: half its width and depth; eave: how high they are. */
export function houseSolids(at: { x: number; y: number; z: number }, rot: number, half: [number, number], eave: number, roof: boolean): Solid[] {
  const out: Solid[] = [], c = Math.cos(rot), s = Math.sin(rot), put = (u: number, v: number, r: number, y0: number, y1: number) => out.push({ kind: 'house', x: at.x + u * c + v * s, z: at.z - u * s + v * c, r, y0: at.y + y0, y1: at.y + y1 });
  const r = Math.min(half[0], half[1]) / 2; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) put(u * (half[0] - r), v * (half[1] - r), r * 1.15, -0.3, eave);
  if (roof) { const w = Math.max(half[0], half[1]); put(0, 0, w + 0.55, eave - 0.5, eave + 0.6); put(0, 0, w * 0.6, eave + 0.6, eave + 1.4); }
  return out;
}
/** The wood store by the hut: four thin posts and a little roof (nobody walks through it, but solids.ts has none of it). */
export function stackSolids(at: { x: number; y: number; z: number }, rot: number): Solid[] {
  const c = Math.cos(rot), s = Math.sin(rot), p = (u: number, v: number, r: number, y0: number, y1: number): Solid => ({ kind: 'post', x: at.x + u * c + v * s, z: at.z - u * s + v * c, r, y0: at.y + y0, y1: at.y + y1 });
  return [p(-0.6, -0.4, 0.07, -0.1, 1.25), p(0.6, -0.4, 0.07, -0.1, 1.25), p(-0.6, 0.4, 0.07, -0.1, 1.25), p(0.6, 0.4, 0.07, -0.1, 1.25), p(-0.55, 0, 0.6, 1.1, 1.45), p(0, 0, 0.6, 1.1, 1.45), p(0.55, 0, 0.6, 1.1, 1.45), p(-0.35, 0, 0.3, 0, 0.45), p(0.35, 0, 0.3, 0, 0.45)];
}
/** The roof over the hearth, as far as it is up: its posts, and its boards once most of them lie (pieces: which of its shapes are
 *  there — residents.ts HUT: four posts, four beams, ten boards, then stakes). */
export function hearthSolids(at: { x: number; y: number; z: number }, rot: number, there: readonly boolean[]): Solid[] {
  const c = Math.cos(rot), s = Math.sin(rot), p = (u: number, v: number, r: number, y0: number, y1: number, kind: Solid['kind'] = 'post'): Solid => ({ kind, x: at.x + u * c + v * s, z: at.z - u * s + v * c, r, y0: at.y + y0, y1: at.y + y1 }), out: Solid[] = [];
  [[-0.9, -0.7], [0.9, -0.7], [0.9, 0.7], [-0.9, 0.7]].forEach(([u, v], k) => { if (there[k]) out.push(p(u, v, 0.08, -0.1, 1.72)); });
  if (there.slice(8, 18).filter(Boolean).length > 4) for (const u of [-0.7, 0, 0.7]) for (const v of [-0.42, 0.42]) out.push(p(u, v, 0.45, 1.62, 1.82));
  return out;
}
/** A dry stone wall, by where its stones lie (solids.ts knows its line, lower and thinner than it looks). */
export function wallSolids(stones: readonly { x: number; y: number; z: number }[]): Solid[] {
  const out: Solid[] = []; for (const q of stones) { const o = out.find((s) => Math.hypot(s.x - q.x, s.z - q.z) < 0.2); if (o) { o.y0 = Math.min(o.y0, q.y - 0.3); o.y1 = Math.max(o.y1, q.y + 0.24); } else out.push({ kind: 'post', x: q.x, z: q.z, r: 0.34, y0: q.y - 0.3, y1: q.y + 0.24 }); } return out;
}
/** Where someone works for minutes on end within that picture, and which way the face looks then: seen from the front, or not at all. */
export interface Work2 { x: number; z: number; head: number }
/** Another pose and lens for a place's camera (with look 2, the house's: 06): so far off that the whole of `t` (r wide, tall high)
 *  is in the picture and `aims` with it, low enough that the sky stands over the roof or high enough that the sea shows past the
 *  trees; what lies behind and before it weighed as for a resident. */
export type Placed2 = Pose & { fov: number; score: number; parts?: Record<string, number> };
export function placeFixed2(...q: Parameters<typeof placing2>): Placed2 | null { const g = placing2(...q); for (;;) { const s = g.next(); if (s.done) return s.value; } }
/** The same, one pose tried at a time. */
export function* placing2(t: { x: number; y: number; z: number; r: number }, w: World2, tall: number, aims: readonly { x: number; z: number }[] = [], work: Work2 | null = null, all?: Placed2[]): Generator<undefined, Placed2 | null> {
  const land = new Land(w, t.x, t.z); land.fresh(0); let best: Placed2 | null = null;
  const near: Solid[] = []; w.solids?.each(t.x, t.z, 22, (s) => { near.push(s); }); const own = (s: Solid) => s.kind === 'house', rest = near.filter((s) => !own(s));
  const n = aims.length, cx = (t.x * 1.6 + aims.reduce((s, q) => s + q.x, 0)) / (1.6 + n), cz = (t.z * 1.6 + aims.reduce((s, q) => s + q.z, 0)) / (1.6 + n), lit: Ground = { h: (i, j) => land.h(i, j), over: (i, j) => land.over(i, j) };
  for (const [d, fov] of [[10, 50], [12, 46], [14.5, 42], [17, 40]] as const) for (let k = 0; k < 36; k++) for (const up of [1.8, 2.8, 4.2, 5.6, 6.6]) {
    const a = k / 36 * TAU, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = Math.max(t.y + up, w.h(x, z) + 1.4);
    if (w.over && inLeaves(w, x, y, z)) continue;
    if (near.some((s) => y > s.y0 - 0.3 && y < s.y1 + 0.3 && Math.hypot(s.x - x, s.z - z) < s.r + 0.8)) continue;
    const ly = t.y + tall * 0.42, dx = cx - x, dz = cz - z, yaw = Math.atan2(dx, dz), pitch = Math.atan2(ly - y, d), th = Math.tan(fov * Math.PI / 360), tw = th * 16 / 9, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const across = (q: { x: number; z: number }) => { const e = q.x - x, g = q.z - z; return Math.abs((-cy * e + sy * g) / Math.max(0.5, sy * e + cy * g)) / tw; }, to = Math.hypot(t.x - x, t.z - z);
    if (to < t.r + 3 || across(t) + t.r / to / tw > 0.96 || (ly + tall * 0.6 - y) / to - Math.tan(pitch) > th * 0.96 || aims.some((q) => across(q) > 0.92)) continue;
    let hid = 0, bushy = 0; const about = land.about(x, z, 17);
    for (const [u, v] of [[0, tall * 0.95], [0, tall * 0.45], [-t.r * 0.8, tall * 0.4], [t.r * 0.8, tall * 0.4]]) { const X = t.x - cy * u, Z = t.z + sy * u, Y = t.y + v; if (rest.some((s) => s.kind === 'trunk' && through(x, y, z, X, Y, Z, s, t.r))) hid += 0.6; for (const s of about) if (through(x, y, z, X, Y, Z, s, t.r)) bushy += 0.35; }
    for (const q of aims) { const Y = w.h(q.x, q.z) + 0.6; if (near.some((s) => (own(s) || s.kind === 'trunk') && through(x, y, z, q.x, Y, q.z, s, 0.6))) hid += 1.2; for (const s of about) if (through(x, y, z, q.x, Y, q.z, s, 0.4)) bushy += 0.4; }
    let sea = 0, sky = 0, close = 0, n50 = 0; const side = [0, 0];
    for (const u of COLS) for (const v of ROWS) {
      const X = u * tw, Y = v * th, ry = sp + Y * cp, rz = cp - Y * sp, l = Math.sqrt(X * X + ry * ry + rz * rz), ux = (sy * rz - cy * X) / l, uy = ry / l, uz = (cy * rz + sy * X) / l; let what = 'sky', at = 0;
      for (const q of REACH) { const X1 = x + ux * q, Y1 = y + uy * q, Z1 = z + uz * q; if (Y1 > 26) break; const g = land.h(X1, Z1); if (Y1 < Math.max(0, g)) { what = g < -0.1 ? 'sea' : 'land'; break; } if (land.bush(X1, Y1, Z1, []) || inLeaves(lit, X1, Y1, Z1)) { what = 'leaf'; at = q; break; } if (q < 20 && near.some((s) => Y1 > s.y0 && Y1 < s.y1 && (s.x - X1) ** 2 + (s.z - Z1) ** 2 < s.r * s.r)) { what = 'thing'; break; } }
      n50++; if (what === 'sea') sea++; else if (what === 'sky') sky++; else if (what === 'leaf') { if (at < 8) close++; if (at < 12 && v > -0.2 && Math.abs(u) > 0.4) side[u < 0 ? 0 : 1]++; }
    }
    // (whoever works there: the face, large enough to be read; or not in the picture; not the back)
    let face = 0; if (work && across(work) < 1.05) { const dw = Math.hypot(work.x - x, work.z - z), ahead = sy * (work.x - x) + cy * (work.z - z), f = Math.abs(turn(Math.atan2(x - work.x, z - work.z), work.head)) * 180 / Math.PI, Y = w.h(work.x, work.z) + 0.85;
      if (ahead > 1) { const clear = across(work) < 0.88 && !near.some((s) => through(x, y, z, work.x, Y, work.z, s, 0.5)) && !about.some((s) => through(x, y, z, work.x, Y, work.z, s, 0.4)); face = f < 80 ? (clear ? 0.8 * (1 - smooth(48, 80, f)) * (1 - 0.6 * smooth(6, 14, dw)) : 0) : -0.9 * smooth(80, 110, f) * (1 - smooth(7, 17, dw)); } }
    // (thin posts standing before all the rest, and a tree at one side with the other open)
    let bars = 0; for (const s of rest) if (s.r < 0.3 && s.kind !== 'trunk') { const e = Math.hypot(s.x - x, s.z - z); if (e < 0.6 * to && across(s) < 1 && sy * (s.x - x) + cy * (s.z - z) > 0) bars += 0.12; }
    const S = [side[0] / 12, side[1] / 12], frame = Math.min(1, Math.max(S[0], S[1]) * 1.5) * (1 - Math.min(1, Math.min(S[0], S[1]) * 3));
    const score = 1.4 * Math.min(1, sea / n50 / 0.1) + 1.2 * Math.min(1, sky / n50 / 0.28) - 2 * smooth(0.1, 0.4, close / n50) - hid - Math.min(2, bushy) - 0.18 * Math.max(0, up - 2.8) - 0.02 * d + face + 0.6 * frame - Math.min(0.8, bars);
    yield;
    const got: Placed2 = { parts: all && { sea: sea / n50, sky: sky / n50, close: close / n50, hid, bushy, face, frame, bars }, x, y, z, ang: a, off: 0, el: 0, dist: d, lx: cx, ly, lz: cz, fov, score }; all?.push(got);
    if (!best || score > best.score + 1e-9) best = got;
  }
  return best;
}
