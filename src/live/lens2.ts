// ?film=1: the lens (shots.ts says what it is asked and answers). The places are looked for by the makers: here the sizes with
// a body, a place or a thing in them; sky2.ts has the island's.
//  Every maker goes the same way: many places round what the picture is of, each first asked cheaply — does the lens stand
//  clear, is what matters in sight (the hand past the belly and the log, not only a point between the two) — and then, for
//  the best few, the picture itself, sixty lines through it: what is behind the head, what stands before the lens, whether
//  a small figure would be read against sand, sea or sky. None good enough: none, and the storyteller takes a larger size.
//  The cost: STEPS steps a frame at most, one step being one place asked (some fifteen sight lines) or five lines of a picture.
//  Its own file and not more ways to stand in cam2.ts's Search: that one looks for ONE size of ONE body round and round and
//  follows it, and the public look 2 lives by its weights. It is used here as it is, for a figure (now, or where it will be).
import { CLEAR, Land, Search, aim, smooth, through, turn, waterY, type Bush, type Shot2, type World2 } from './cam2';
import { enters, hits, type Box } from './drawn';
import { headOf, inLeaves, type Ground, type Solid } from './fleet';
import { GOOD, WIDE, poseOf, skyShot, type Answer, type FilmWorld, type Flier, type Go, type Lens, type Maker, type OnAir, type Shot, type Size, type Stand, type V } from './shots';

const TAU = Math.PI * 2, far = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z), dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: V, b: V, k: number): V => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }), mid = (a: V, b: V) => lerp(a, b, 0.5), way = (p: V, q: V) => Math.atan2(p.x - q.x, p.z - q.z);
/** The angle at q between two places (rad). */
const apart = (q: V, a: V, b: V) => { const la = dist(a, q) || 1, lb = dist(b, q) || 1; return Math.acos(clamp(((a.x - q.x) * (b.x - q.x) + (a.y - q.y) * (b.y - q.y) + (a.z - q.z) * (b.z - q.z)) / la / lb, -1, 1)); };

/** Steps of the searches a frame at most. */
export const STEPS = 12;
/** How high each one's head is, as it is drawn (m): the face is to be some three fifths of the picture. */
const HEAD: Record<string, number> = { dot: 0.42, lantern: 0.42, rakko: 0.3, kame: 0.28 };
/** The height the lens has to see at a head this high and this far for a share of the picture. */
const lensFor = (tall: number, d: number, share: number) => Math.atan(tall / share / 2 / d) * 360 / Math.PI;

/** 0..1: the light from beside or behind the lens. a: the way from the subject to the lens. */
const light = (f: FilmWorld, a: number) => { const s = f.sun(); return s.y < 0.02 ? 0.5 : 0.5 + 0.5 * Math.cos(turn(a, Math.atan2(s.x, s.z))); };

// ---------- what stands about ----------
const land = { of: null as World2['h'] | null, it: null as Land | null };
/** The ground and the plants, read once and kept (cam2.ts Land). */
function landAt(W: World2, x: number, z: number, now: number) { if (land.of !== W.h || !land.it?.has(x, z)) { land.of = W.h; land.it = new Land(W, x, z); } land.it.fresh(now); return land.it; }
/** Sight lines asked, and points looked at along them: for the lab (what a frame costs). */
export const cost = { lines: 0, points: 0 };
/** Why places were not taken, counted: for the lab. */
export const tried: Record<string, number> = {}; const no = (why: string) => { tried[why] = (tried[why] ?? 0) + 1; return true; };
/** Whether p is in the box, or nearer to it than `by`. */
const within = (k: Box, p: V, by: number) => { const d = less(p, k.c); return [k.x, k.y, k.z].every((n) => { const l = Math.hypot(n.x, n.y, n.z) || 1e-6; return Math.abs(d.x * n.x + d.y * n.y + d.z * n.z) / l < l + by; }); };
type What = 'sky' | 'sea' | 'land' | 'leaf' | 'thing' | 'body' | 'own';
/** One line of a picture: where in it (−1..1), what it meets, and how far off; of its own body, which part. */
export interface Ray { u: number; v: number; what: What; at: number; part?: string }
const COLS = [-0.94, -0.76, -0.58, -0.41, -0.24, -0.08, 0.08, 0.24, 0.41, 0.58, 0.76, 0.94], ROWS = [0.85, 0.45, 0.1, -0.25, -0.7];
const FAR: number[] = []; for (let t = 0.25; t < 260; t += t < 6 ? 0.35 : t < 24 ? 1 : t < 60 ? 3 : t < 120 ? 8 : 25) FAR.push(t);

/** What stands about a place, read once for one search. */
class About {
  /** Posts and beams of the house. */
  beams: Box[] = [];
  near: Solid[] = []; bushes: Bush[] = []; others: Solid[] = []; readonly L: Land; own: Box[] = []; private lit: Ground;
  private wet: boolean;
  constructor(readonly f: FilmWorld, readonly W: World2, private c: V, readonly rad: number, readonly who?: string, readonly ghosts = true) {
    this.wet = !!f.who(who)?.wet;
    this.L = landAt(W, c.x, c.z, f.clockMs() / 1000); this.lit = { h: (x, z) => this.L.h(x, z), over: W.over ? (x, z) => this.L.over(x, z) : null };
    this.read(); this.see();
  }
  private read() {
    const { W, c, rad, f } = this; this.near = []; this.others = []; W.solids?.each(c.x, c.z, rad, (s) => { if (s.kind !== 'fire') this.near.push(s); }); this.beams = W.water ? [] : (f.built?.() ?? []).filter((k) => far(k.c, c) < rad + 3); this.bushes = W.water ? [] : this.L.about(c.x, c.z, rad);
    for (const o of f.list()) if (o.id !== this.who && far(o.pos, c) < rad + 1) this.others.push({ x: o.pos.x, z: o.pos.z, r: o.id === 'kame' ? 0.5 : 0.34, y0: o.pos.y, y1: o.pos.y + headOf(o) + 0.15 });
  }
  /** Its body as it is drawn now; and once it has gone on, what stands about there. */
  see() { const r = this.f.who(this.who); if (r && this.rad < 20 && far(r.pos, this.c) > this.rad / 2) { this.c = { ...r.pos }; this.read(); } if (this.who && this.f.boxes) this.own = this.f.boxes(this.who); }
  /** Where the lens may be for a wish of p, at least `up` over the ground, past the sea's edge a little higher (null: nowhere near it). room: how far from leaves. */
  stand(p: V, up = 0.28, room = 0.3): V | null {
    const W = this.W; let y = p.y;
    if (W.water) { const k = waterY(W.water, Math.max(this.L.h(p.x, p.z), W.floor?.(p.x, p.z) ?? -1e9), p.x, p.z, y); if (k === null) return null; y = k; }
    else { let g = -1e9; for (const [i, j] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) g = Math.max(g, W.h(p.x + i, p.z + j)); const sea = this.f.sea(p.x, p.z); y = Math.max(y, g + up, g < sea + 0.3 ? sea + (this.wet ? 0.62 : 0.95) : -1e9); }
    for (const s of this.near) if (y > s.y0 - 0.25 && y < s.y1 + 0.25 && Math.hypot(s.x - p.x, s.z - p.z) < s.r + CLEAR) return null;
    for (const s of this.others) if (y < s.y1 + 0.3 && Math.hypot(s.x - p.x, s.z - p.z) < s.r + 0.55) return null;
    const q = { x: p.x, y, z: p.z }; if (this.beams.some((k) => within(k, q, 0.3))) return null; if (!W.water && (inLeaves(this.lit, q.x, q.y, q.z) || inLeaves(this.lit, q.x, q.y + 0.4, q.z))) return null;
    // (a small plant at the lens is left out of a picture of a body, ocean/ghost.ts, but nothing thick; of a picture of a place none is)
    for (const b of this.bushes) if (y > b.y0 - room && y < b.y1 + room && Math.hypot(b.x - p.x, b.z - p.z) < b.r + (this.ghosts ? -0.1 : room)) return null;
    return q;
  }
  /** (wide: a picture of a place: its plants as they are drawn, which reach past their cylinders.)
   *  What lies between p and q: under 1 is in sight, a plant each a third; 9: not. spare: the last so many m not looked at. */
  hid(p: V, q: V, spare = 0.1, wide = 0): number {
    for (const s of this.near) if (through(p.x, p.y, p.z, q.x, q.y, q.z, s, spare)) return 9;
    for (const s of this.others) if (through(p.x, p.y, p.z, q.x, q.y, q.z, s, spare)) return 9;
    if (this.beams.some((k) => hits(k, p, q, spare))) return 9;
    cost.lines++; const l = dist(p, q), h = this.W.floor ?? this.W.h; let leaf = 0; for (let t = 0.3; t < l - spare; t += l < 8 ? 0.3 : l < 40 ? 0.8 : 1.6) { cost.points++; const k = lerp(p, q, t / l); if (k.y < h(k.x, k.z) + 0.02) return 9; if (this.lit.over && inLeaves(this.lit, k.x, k.y, k.z)) leaf += 0.3; }
    let n = 0; for (const b of this.bushes) if (through(p.x, p.y, p.z, q.x, q.y, q.z, wide ? { ...b, r: b.r * 1.25 + wide, y1: b.y1 + 0.5 * (b.y1 - b.y0) + wide } : b, 0.05)) { if (!this.ghosts) return 9; n++; } return leaf > (this.ghosts ? 1.5 : 0.3) ? 9 : n / 3 + leaf / 4;
  }
  /** Whether its own body or what it holds is between. not: the boxes it is about; a thing right at the point does not hide it. */
  self(p: V, q: V, not: (k: Box) => boolean, spare = 0.04) { return this.own.some((k) => !not(k) && hits(k, p, q, k.what === 'thing' ? Math.max(spare, 0.09) : spare)); }
  /** The picture from s looking at q: what each of sixty lines through it meets, five a step. */
  *view(s: Stand, q: V, reach = 200): Generator<undefined, Ray[]> {
    const p = s.eye, o = poseOf(s, q), th = Math.tan(o.fov * Math.PI / 360), tw = th * 16 / 9, cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), out: Ray[] = [], W = this.W, top = W.water?.top(p.x, p.z);
    for (const u of COLS) { yield; for (const v of ROWS) {
      const X = u * tw, Y = v * th, f = cp - Y * sp, up = sp + Y * cp, l = Math.hypot(X, f, up), dx = (X * cy - f * sy) / l, dy = up / l, dz = (-X * sy - f * cy) / l; let what: What = 'sky', at = 1e3; cost.lines++;
      for (const t of FAR) {
        if (t > reach) break; cost.points++; const x = p.x + dx * t, y = p.y + dy * t, z = p.z + dz * t; if (y > 30) break;
        if (W.water?.under && y > top!) { what = 'sea'; at = t; break; }
        const g = this.L.h(x, z); if (y < g || (!W.water?.under && y < 0)) { what = g < -0.1 && !W.water?.under ? 'sea' : 'land'; at = t; break; }
        if (this.near.some((k) => y > k.y0 && y < k.y1 && (k.x - x) ** 2 + (k.z - z) ** 2 < k.r * k.r)) { what = 'thing'; at = t; break; }
        if (this.others.some((k) => y > k.y0 && y < k.y1 && (k.x - x) ** 2 + (k.z - z) ** 2 < k.r * k.r)) { what = 'body'; at = t; break; }
        if (!W.water && (this.L.bush(x, y, z, [], true) || (t > 1 && inLeaves(this.lit, x, y, z)))) { what = 'leaf'; at = t; break; }
      }
      if (this.beams.length) { const m = Math.min(at, 40), e = { x: p.x + dx * m, y: p.y + dy * m, z: p.z + dz * m }; let first = 1; for (const k of this.beams) { const n = enters(k, p, e); if (n >= 0 && n < first) first = n; } if (first < 1) { what = 'thing'; at = first * m; } }
      const e = { x: p.x + dx * Math.min(at, 6), y: p.y + dy * Math.min(at, 6), z: p.z + dz * Math.min(at, 6) }; let part: string | undefined; if (this.own.length && dist(p, this.own[0].c) < 5) { let first = 2; for (const k of this.own) { const n = enters(k, p, e); if (n >= 0 && n < first) { first = n; part = k.what; } } if (part) { what = 'own'; at = 0; } }
      out.push({ u, v, what, at, part });
    } }
    return out;
  }
}
const share = (l: readonly Ray[], is: (r: Ray) => boolean) => l.filter(is).length / Math.max(1, l.length);
/** Leaves before the lens: those in the way are drawn faint (ocean/ghost.ts), but not a whole picture of them. */
const leafy = (n: number) => 0.35 * n + 0.6 * smooth(0.45, 0.85, n);
/** The best few that are not all from one side. */
function few<T extends { a: number; score: number }>(l: T[], n: number, side = 0.3): T[] { l.sort((a, b) => b.score - a.score); const out: T[] = []; for (const c of l) if (out.length < n && out.filter((o) => Math.abs(turn(o.a, c.a)) < side).length < 2) out.push(c); return out; }
/** Too like the picture on the air: nearly its size, and from within 30° of it (a little more where a place is looked for: heads sway). */
const same = (f: FilmWorld, s: Shot, eye: V, q: V, by = 0.6) => { const A = f.airing?.(); return !!A && A.who === s.who && Math.abs(WIDE[A.size] - WIDE[s.size]) < 1.5 && apart(q, eye, A.eye) < by; };
/** Where in the picture it is held: with room on the side it looks to. d: the way it looks. */
const room = (eye: V, q: V, d: V, most: number) => { const x = q.x - eye.x, z = q.z - eye.z, l = Math.hypot(x, z) || 1, k = (d.x * -z + d.z * x) / l; return -most * clamp(k * 1.6, -1, 1); };
/** The world it is in: on land; in the sea, over the surface with it or under. */
function worldOf(f: FilmWorld, r: any, y: number): World2 | null { return !r.wet ? f.world() : f.world(f.sea(r.pos.x, r.pos.z) - y > 0.3); }
/** Where p is in the picture of b looking at q: −1..1 to the right and up, and how far off. */
function onto(b: Stand, q: V, p: V): [number, number, number] {
  const o = poseOf(b, q), th = Math.tan(o.fov * Math.PI / 360), x = p.x - b.eye.x, y = p.y - b.eye.y, z = p.z - b.eye.z, cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), f = -cp * sy * x + sp * y - cp * cy * z; if (f < 0.05) return [9, 9, f];
  return [(cy * x - sy * z) / f / th * 9 / 16, (sp * sy * x + cp * y + sp * cy * z) / f / th, f];
}
/** How much of a picture hanging leaves take, close to the lens: those of a palm or a screw pine, as they are drawn, past the cylinder each is kept as (0..1; `at`: over what it is of). */
function hung(W: World2, b: Stand, q: V, r: number): { at: number; all: number } {
  if (!W.veil) return { at: 0, all: 0 }; const D = dist(b.eye, q), o = poseOf(b, q), th = Math.tan(o.fov * Math.PI / 360) * D, x = Math.cos(o.yaw), z = -Math.sin(o.yaw), look = (u: number, v: number) => W.veil!(b.eye, { x: q.x + x * u, y: q.y + v, z: q.z + z * u });
  const at = Math.max(look(0, 0), look(0, r), look(r, 0), look(-r, 0)); let all = 0; for (const u of [-1.4, -0.7, 0, 0.7, 1.4]) for (const v of [-0.4, 0.5]) all += look(u * th, v * th); return { at, all: all / 10 };
}
/** Whether b is the one on the air now. */
const airs = (f: FilmWorld, b: Stand) => { const A = f.airing?.(); return !!A && dist(A.eye, b.eye) < 0.05; };
/** From the side it was seen from lately, at about that size: the next is better from another. */
const again = (f: FilmWorld, s: Shot, a: number) => Math.min(0.3, (f.past?.(s.who) ?? []).reduce((n, k) => n + (k.age < 90 && Math.abs(WIDE[k.size] - WIDE[s.size]) < 1 && Math.abs(turn(k.a, a)) < 0.55 ? 0.15 : 0), 0));
/** A way over wood that lies about (it steps over it, and through it, seen from near): not to be shown from close by. */
const overWood = (T: About, W: World2, way: readonly V[]) => way.some((k) => { const g = W.h(k.x, k.z); return T.near.some((q) => q.r < 0.7 && q.y1 > g + 0.1 && q.y1 < g + 0.7 && Math.hypot(q.x - k.x, q.z - k.z) < q.r); });
/** Where its body is drawn (at its work it leans, and stands half a step nearer than it is told to). */
const drawn = (f: FilmWorld, r: any): V => { const w = f.who(r.id)?.pos ?? r.pos, c = f.boxes?.(r.id).find((k) => /^J(Chest|Body)/.test(k.what))?.c; return c && far(c, w) < 1.2 ? { x: c.x, y: w.y, z: c.z } : { ...w }; };
type Lazy = V & { a: number; score: number; fov: number };

/** How each stood at a piece of work, for the next one there: the face is another way than on the way to it. */
const stood = new Map<string, number>(), spot = (r: any, k: { x: number; z: number }, kind: string) => `${r.id} ${kind} ${Math.round(k.x)} ${Math.round(k.z)}`;

/** How much of the picture's height it needs, whichever way it stands (m): the two low ones are longer than they are high. */
const girth = (r: any, tall: number) => (r.id === 'rakko' ? Math.max(tall, 0.85) : r.id === 'kame' ? Math.max(tall, 0.95) : tall);
/** How many posts and trunks stand before it a step to either side: it moves as it works. One that only stands beside it counts for little. */
const posts = (T: About, p: V, q: V, beside = 0.3) => { const a = way(p, q); return [0.35, -0.35, 0.7, -0.7].reduce((n, k) => n + (T.hid(p, { x: q.x + Math.cos(a) * k, y: q.y, z: q.z - Math.sin(a) * k }, 0.25) >= 9 ? (Math.abs(k) < 0.5 ? 1 : beside) : 0), 0); };
/** One at work or at rest, the whole of it, from a lens that stands still: the open side, over the bench and not through it, its head clear of
 *  posts, its chest and its hands in sight; another side than last time. */
function* standing(s: Shot, f: FilmWorld, r: any): Generator<undefined | 'wait', Stand | null> {
  const W = f.world(), e = f.eye(r.id); if (!W || !e || r.act === 'sleep') return null; const tall = headOf(r), y = r.pos.y, H = HEAD[r.id] ?? 0.4, p0 = drawn(f, r), q0 = { x: p0.x, y: y + tall * 0.55, z: p0.z }, T = new About(f, W, q0, 9, r.id), isHead = (k: Box) => HEADS.test(k.what) || /^JNeck/.test(k.what), C: Lazy[] = []; yield;
  const flat = Math.hypot(e.dir.x, e.dir.z), to = r.task?.arrived && Math.abs(turn(r.head ?? 0, Math.atan2(e.dir.x, e.dir.z))) < 1.2 ? r.head : flat > 0.3 ? Math.atan2(e.dir.x, e.dir.z) : r.head ?? 0, box = (re: RegExp) => T.own.find((k) => re.test(k.what))?.c, chest = box(/^J(Chest|Body)/) ?? q0, hip = box(/^J(Hip|Waist|Thigh)/) ?? { ...q0, y: y + tall * 0.3 };
  const clear = (p: V, k: V, most = 0.7) => T.hid(p, k, 0.15) <= most && !T.self(p, k, (b) => b.what !== 'thing', 0.12);
  const heads = (p: V, k: V) => { const a = way(p, k), x = Math.cos(a) * H * 0.55, z = -Math.sin(a) * H * 0.55; return [[0, 0], [1, 0], [-1, 0], [0, 0.35], [0, -0.35]].every(([u, v]) => { const g = { x: k.x + x * u, y: k.y + H * v, z: k.z + z * u }; return T.hid(p, g, 0.15) <= 0.7 && !T.self(p, g, isHead, 0.1); }); };
  // (drawn aside from where it is, in a movement: it comes back there, and no post before it then either)
  const back = { x: r.pos.x - p0.x, y: 0, z: r.pos.z - p0.z }, off = Math.hypot(back.x, back.z) > 0.12 ? back : null, busy = !/^(look|idle|stand)$/.test(r.act ?? '');
  for (const da of [0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 0.2, -0.2, 1.4, -1.4]) for (const d of [2.3, 3, 3.9, 5]) for (const up of [1.05, 1.4, 0.75, 1.8]) {
    yield; const a = to + da, k = Math.max(0.75, tall), wish = { x: p0.x + Math.sin(a) * d * k, y: y + up * k, z: p0.z + Math.cos(a) * d * k }, p = T.stand(wish, 0.3); if (!p || Math.abs(p.y - wish.y) > 0.4 || same(f, s, p, q0)) { no('no room'); continue; }
    // (one that only looks steps aside as it does)
    if (!busy && [0.3, -0.3, 0.6, -0.6].some((k) => T.hid(p, { x: p0.x + Math.cos(a) * k, y: e.at.y, z: p0.z - Math.sin(a) * k }, 0.15) >= 9)) { no('post beside'); continue; }
    if (!heads(p, e.at) || (off && (T.hid(p, plus(e.at, off), 0.15) > 0.7 || T.hid(p, plus(chest, off), 0.15) > 0.7))) { no('head hid'); continue; } const see = (clear(p, chest) ? 0.18 : -0.22) + (clear(p, hip) ? 0.1 : -0.05) + (['l', 'r'] as const).reduce((n, i) => { const h = f.hand(r.id, i); return n + (h && clear(p, h) ? 0.08 : 0); }, 0);
    C.push({ ...p, a, fov: clamp(lensFor(girth(r, tall) + 0.12, dist(p, q0), 0.62), 15, 46), score: 0.54 + see + 0.14 * light(f, a) - 0.4 * smooth(0.7, 1.3, Math.abs(da)) - 0.1 * smooth(0.45, 0.1, Math.abs(da)) - 0.1 * Math.abs(up - 1.2) - 0.03 * d - 0.26 * posts(T, p, chest, 0.8) - again(f, s, a) });
  }
  let best: Stand | null = null; for (const c of few(C, 6)) {
    const eye = { x: c.x, y: c.y, z: c.z }, b: Stand = { eye, fov: c.fov, at: [room(eye, q0, { x: Math.sin(to), y: 0, z: Math.cos(to) }, 0.16), 0], score: c.score, aim: () => q0, ok: () => true }, V2 = yield* T.view(b, q0, 60), D = dist(eye, q0), by = V2.filter((v) => Math.abs(v.u - b.at![0]) < 0.35 && v.v > 0 && v.what !== 'own');
    b.score += 0.12 * share(by, (v) => v.what === 'sky' || v.what === 'sea' || v.at > 12) - 2.4 * share(V2, (v) => v.what !== 'own' && v.what !== 'land' && v.what !== 'leaf' && v.at < 0.75 * D) - leafy(share(V2, (v) => v.what === 'leaf' && v.at < 0.75 * D)) - 0.4 * share(V2, (v) => v.what === 'land' && v.at < 0.4 * D) - 0.3 * share(by, (v) => (v.what === 'thing' || v.what === 'leaf') && v.at < D + 1.5);
    const L = hung(W, b, e.at, H * 0.5); if (L.at > 0.1) { no('leaves before it'); continue; } b.score -= 1.2 * L.all;
    if (!best || b.score > best.score) best = b;
  }
  if (!best) return null; const B = best; let shut = 0, out = 0; let q1 = q0, n1 = 0; B.aim = () => { if (n1++ % 6 === 0) { const q = drawn(f, r); q1 = { x: q.x, y: q.y + tall * 0.55, z: q.z }; } return q1; };
  B.ok = () => { const w = f.who(r.id), n = f.eye(r.id); if (!w || w.wet || !n || far(drawn(f, r), p0) > (airs(f, B) ? 0.9 : 0.4)) return false; T.see(); shut = T.hid(B.eye, n.at, 0.15) > 0.7 || T.self(B.eye, n.at, isHead, 0.1) ? shut + 1 : 0; const [u, v] = onto(B, B.aim()!, n.at); out = Math.abs(u) > 0.8 || v > 0.8 || v < -0.8 ? out + 1 : 0; return shut < 2 && out < 2 && Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), way(B.eye, n.at))) > -0.5; };
  return B;
}
/** One on its way, from a lens that stands beside it: it comes, goes by and is looked after. Not where it goes over wood that lies about. */
function* passing(s: Shot, f: FilmWorld, r: any): Generator<undefined | 'wait', Stand | null | 'none'> {
  const W = f.world(), e = f.eye(r.id); if (!W || !e || !steady(r, e.dir)) return null; const tall = headOf(r), P = pathAhead(r, [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5]).map((k) => ({ ...k, y: W.h(k.x, k.z) })), T = new About(f, W, { ...P[4], y: P[4].y + tall }, 16, r.id), C: (Lazy & { d: number })[] = []; yield;
  if (overWood(T, W, pathAhead(r, Array.from({ length: 24 }, (_, i) => i * 0.5)))) return 'none'; const c = P[3], h = Math.atan2(P[4].x - P[2].x, P[4].z - P[2].z), all = pathAhead(r, Array.from({ length: 50 }, (_, i) => i * 0.8)), near = (p: V) => Math.min(...all.map((k) => far(k, p))), head = (k: V) => ({ x: k.x, y: k.y + tall * 0.85, z: k.z }), low = (k: V) => ({ x: k.x, y: k.y + tall * 0.35, z: k.z });
  for (const da of [0.6, -0.6, 0.95, -0.95, 1.35, -1.35]) for (const d of [3.4, 4.6, 6.2]) for (const up of [0.75, 1.15, 0.45, 1.6]) {
    yield; const a = h + da, wish = { x: c.x + Math.sin(a) * d, y: c.y + up, z: c.z + Math.cos(a) * d }, p = T.stand(wish, 0.3, 0.6); if (!p || Math.abs(p.y - wish.y) > 0.6 || P.some((k) => far(k, p) < 2) || near(p) < 0.62 * d || same(f, s, p, c)) { no('no room'); continue; }
    const see = P.map((k) => T.hid(p, head(k), 0.15) <= 0.1 && T.hid(p, low(k), 0.15) <= 0.4); if (see.slice(0, 6).filter(Boolean).length < 6) { no('way hid'); continue; }
    C.push({ ...p, a, d, fov: clamp(Math.max(lensFor(girth(r, tall), Math.max(0.9 * d, 0.7 * far(p, P[0])), 0.5), lensFor(girth(r, tall), near(p), 0.8)), 13, 44), score: 0.5 + 0.03 * see.filter(Boolean).length + 0.16 * light(f, a) - 0.08 * Math.abs(up - 0.8) - 0.1 * Math.abs(Math.abs(da) - 0.8) - again(f, s, a) });
  }
  let best: Stand | null = null; for (const k of few(C, 5)) {
    const eye = { x: k.x, y: k.y, z: k.z }, q = { ...c, y: c.y + tall * 0.55 }, b: Stand = { eye, fov: k.fov, at: [0, -0.04], score: k.score, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q, 60);
    b.score -= 1.2 * share(V2, (v) => v.what !== 'land' && v.what !== 'sky' && v.what !== 'sea' && v.what !== 'own' && v.at < 0.7 * k.d) + 0.5 * share(V2, (v) => v.what === 'land' && v.at < 0.3 * k.d) + 1.2 * hung(W, b, q, 0.2).all; if ([P[0], c, P[5]].some((k) => (W.veil?.(eye, head(k)) ?? 0) > 0.1)) { no('leaves before it'); continue; } if (!best || b.score > best.score) best = b;
  }
  if (!best) return null; const B = best, start = { ...r.pos }; let lost = 0, on = 0; calm(B, f, r, tall * 0.55, 0.35); B.done = () => !!f.who(r.id) && going(f.who(r.id)) && ++on > 31;   // (a walk past is no longer than sixteen seconds)
  B.ok = () => { const w = f.who(r.id), n = w && f.eye(w.id), on = airs(f, B); if (!w || !n || w.wet || (!on && (!going(w) || far(w.pos, start) > 1.6))) return false; const D = far(w.pos, B.eye); T.see(); lost = T.hid(B.eye, n.at, 0.15) > 0.3 ? lost + 1 : 0; return lost < 2 && girth(r, tall) / (2 * D * Math.tan(B.fov * Math.PI / 360)) < 0.95 && (D < 1.35 * far(c, B.eye) || Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), way(B.eye, n.at))) > -0.3); };   // (looked after for a few steps, not till it is gone)
  return B;
}
/** Makes b one that stands and turns with r on its way: with neither its steps nor its turns in the picture, a little room before it. up: what of it is in the middle; on: how far before it (m). */
function calm(b: Stand, f: FilmWorld, r: any, up: number, on: number) {
  let p = { ...r.pos } as V, v = { x: 0, z: 0 }, last = { ...r.pos } as V;
  b.move = (dt) => { const n = f.who(r.id)?.pos ?? last; if (dt > 0) { const e = 1 - Math.exp(-dt / 0.8), k = 1 - Math.exp(-dt / 0.8); v.x += ((n.x - last.x) / dt - v.x) * e; v.z += ((n.z - last.z) / dt - v.z) * e; p = { x: p.x + v.x * dt + (n.x - p.x) * k, y: p.y + (n.y - p.y) * (1 - Math.exp(-dt / 1.1)), z: p.z + v.z * dt + (n.z - p.z) * k }; } last = { ...n }; return b.eye; };
  b.aim = () => { const l = Math.hypot(v.x, v.z), k = l > 0.05 ? on * Math.min(1, l / 0.3) / l : 0; return { x: p.x + v.x * k, y: p.y + up, z: p.z + v.z * k }; };
}
/** Where one on its way comes to a stand: half a metre short of where it goes (residents.ts: there is within 0.6 m), on the side it comes from. */
const short = (r: any, G: { x: number; z: number }) => { const P = (r.path?.pts ?? []) as [number, number][], Q = [[r.pos.x, r.pos.z], ...P].filter(([x, z]) => Math.hypot(x - G.x, z - G.z) > 0.57), [x, z] = Q[Q.length - 1] ?? [G.x, G.z], d = Math.hypot(G.x - x, G.z - z) || 1; return { x: G.x - ((G.x - x) / d) * Math.min(0.57, d), z: G.z - ((G.z - z) / d) * Math.min(0.57, d) }; };
/** One body: as it is and goes, or where it will stand and work, waited for. */
const figure: Maker = { sizes: ['figure'], *find(s, f) {
  const r = f.who(s.who); if (!r) return null; let A = s.ahead; const G = r.goal; if (A && G && !G.none && Math.hypot(G.tx - A.x, G.tz - A.z) < 0.3) A = { ...A, ...(r.task?.arrived ? { x: r.pos.x, z: r.pos.z } : short(r, G)) };   // (where it stands, or will stand)
  if (!A) {
    // (ashore the lens stands still: beside its way, or before it as it works or rests. cam2.ts's own goes along with one in the water, one asleep, and
    //  where no such place is to be had)
    if (!r.wet) { const b = yield* (going(r) ? passing : standing)(s, f, r); if (b === 'none') return null; if (b && b.score >= GOOD) return b; }
    // (the one that goes along: left at once when a tree or leaves are where it will be in a second, or come between)
    const W0 = r.wet ? null : f.world(), T0 = W0 && new About(f, W0, { ...r.pos, y: r.pos.y + headOf(r) * 0.6 }, 10, r.id); let last: V | null = null;
    const shut = () => { const e = f.airing?.()?.eye, k = f.who(r.id)?.pos; if (!T0 || !e || !k || !mine()) return false; T0.see(); const w = last && dist(last, e) < 3 ? last : e, to = { x: 3 * e.x - 2 * w.x, y: 3 * e.y - 2 * w.y, z: 3 * e.z - 2 * w.z }, q = { ...k, y: k.y + headOf(r) * 0.6 }; last = { ...e }; return [e, to].some((c) => !T0.stand(c, 0.1) || T0.hid(c, q, 0.3) > 1); };
    let n = 0, on = 0; const mine = () => { const O = f.airing?.(); return O?.size === 'figure' && O.who === r.id; }; return { eye: { ...r.pos }, fov: 46, aim: () => null, score: f.sees(r.id) ? 0.6 : 0.31, ok: () => (mine() ? !!r.wet || !going(f.who(r.id) ?? r) || ++on < 14 : !!r.wet || r.act === 'sleep' || ++n < 8), done: shut, rig: true };   // (one that walks is not gone along with for more than seven seconds)   // (ashore: looked for again after a while)
  }
  const W = f.world(); if (!W) return null; yield;
  const key = spot(r, A, A.kind), y = W.h(A.x, A.z), here = () => { const q = f.who(r.id); return q && Math.hypot(q.pos.x - A.x, q.pos.z - A.z) < 0.6 && q.task?.arrived ? q : null; }, faces = () => { const e = here() && f.eye(r.id); return e ? Math.atan2(e.dir.x, e.dir.z) : null; };
  const head = faces() ?? A.head ?? stood.get(key) ?? Math.atan2(A.x - r.pos.x, A.z - r.pos.z), will = { id: r.id, sp: r.sp, pos: { x: A.x, y, z: A.z }, head, act: A.kind };
  const look = new Search(W, landAt(W, A.x, A.z, f.clockMs() / 1000), will, 0); while (!look.work(0.25)) yield;
  const up = headOf(will) * 0.55, at: V = { x: A.x, y: y + up, z: A.z }, T = new About(f, W, at, 9, r.id); let best: Stand | null = null, n = 0;
  for (const b of look.best) { const p = look.place(b); if (!p || same(f, s, p, at) || T.hid(p, { ...at, y: y + headOf(will) }) > 1) continue; if (n++ > 9) break;
    const to = aim(b, will, 0), c: Stand = { eye: p, fov: Math.min(b.fov, Math.max(20, lensFor(headOf(will) + 0.1, dist(p, at), 0.42))), at: [Math.sign(to.yaw) * 0.17, 0.1], score: 0, aim: () => at, ok: () => true }, V2 = yield* T.view(c, at, 60);
    // (what stands before the lens, and a wall or a trunk that is half of it)
    c.score = Math.min(1, 0.42 + b.score / 6) - 1.5 * share(V2, (q) => q.at < 0.6 * b.d && q.what !== 'own' && q.what !== 'land') - 0.8 * smooth(0.25, 0.55, share(V2, (q) => q.what === 'thing' && q.at < 6)) - (T.hid(p, { ...at, y: y + 0.12 }) > 1 ? 0.25 : 0) - (T.hid(p, { ...at, y: y + headOf(will) * 0.62 }) > 1 ? 0.4 : 0) - 0.35 * smooth(0.5, 1.6, p.y - y - headOf(will)) - 0.2 * posts(T, p, { ...at, y: y + headOf(will) * 0.8 }) - again(f, s, way(p, at)); if (!best || c.score > best.score) best = c; }   // (not from high over it: what it does is under its hands and over its head)
  if (!best) return null; let age = 0, shut = 0, been = false; const p = best.eye, isHead = (k: Box) => HEADS.test(k.what);
  let q2: V | undefined, n2 = 0; best.aim = () => { if (n2++ % 6 === 0) q2 = f.who(r.id) && drawn(f, r); const q = q2; return q && far(q, will.pos) < 1.5 ? { x: q.x, y: q.y + up, z: q.z } : at; };
  best.ok = () => { const o = f.who(r.id)?.pos, away = o ? far(o, will.pos) : 99; been ||= away < 1.5; if (been && o && away > 1.5 && (away > 9 || apart(p, at, { x: o.x, y: at.y, z: o.z }) > Math.atan(Math.tan(best!.fov * Math.PI / 360) * 16 / 9) * 0.8)) return false; const h = faces();   // (it has been there and gone)
    age = h === null ? 0 : age + 0.5; if (h !== null && age > 4) { stood.set(key, h); if (stood.size > 80) stood.clear(); if (Math.cos(turn(h, way(p, at))) < -0.2) return false; } T.see();
    // (what it has set up before itself: a post, a board)
    const e = here() && f.eye(r.id); shut = e && (T.self(p, e.at, isHead, 0.1) || T.hid(p, e.at, 0.15) >= 9) ? shut + 1 : 0; return shut < 3 && T.hid(p, { ...at, y: y + headOf(will) }) <= 1; };
  return best;
} };

/** The face, three quarters from before it and a little to a side; one that goes is gone along with. */
const face: Maker = { sizes: ['face'], *find(s, f) {
  const r = f.who(s.who), e = r && f.eye(r.id); if (!r || !e) return null; const W = worldOf(f, r, e.at.y); if (!W) return null;
  if (going(r) && !r.wet) return yield* coming(s, f, r, e, W); const H = HEAD[r.id] ?? 0.4, goes = going(r), up0 = e.up ?? { x: 0, y: 1, z: 0 }, back = !!r.wet && up0.y < 0.35; if (goes && !steady(r, e.dir)) return null; const flat = Math.hypot(e.dir.x, e.dir.z), to = flat > 0.3 ? Math.atan2(e.dir.x, e.dir.z) : r.head ?? 0, side = { x: Math.cos(to) * H * 0.3, z: -Math.sin(to) * H * 0.3 };
  const T = new About(f, W, e.at, 9, r.id), p0: V = { ...r.pos }, was = { ...e.at }, q = { x: e.at.x - e.dir.x * H * 0.3, y: e.at.y - e.dir.y * H * 0.3, z: e.at.z - e.dir.z * H * 0.3 }, isHead = (k: Box) => /^J(Head|Top|Eye|Dot|Neck|Antenna|Lid)/.test(k.what), C: Lazy[] = [];
  const facing = (p: V) => { const x = p.x - e.at.x, y = p.y - e.at.y, z = p.z - e.at.z; return Math.acos(clamp((x * e.dir.x + y * e.dir.y + z * e.dir.z) / (Math.hypot(x, y, z) || 1), -1, 1)) * 180 / Math.PI; };
  // (one on its way: the points it comes by next)
  const ahead: V[] = goes ? pathAhead(r, [1.2, 2.6]).map((k) => ({ x: k.x - r.pos.x, y: W.h(k.x, k.z) - r.pos.y, z: k.z - r.pos.z })) : [];
  // (one on its back in the sea: from over it, on the side of its feet, so that its crown is up in the picture, or from beside it as it lies)
  const feet = Math.atan2(-up0.x, -up0.z), W0: [number, number, number, number][] = []; if (back) for (const da of [0, 0.4, -0.4, 0.85, -0.85, 1.25, -1.25, 1.65, -1.65]) for (const d of [1.2, 1.55]) for (const el of [0.6, 0.9, 1.15, 1.4]) W0.push([feet + da, d * Math.cos(el), d * Math.sin(el), d]);
  else for (const da of goes ? [0.55, -0.55, 0.85, -0.85, 1.15, -1.15] : [0.3, -0.3, 0.55, -0.55, 0.8, -0.8, 0, 1.05, -1.05]) for (const d of [1.3, 1.65, 2.1]) for (const up of [0.03, -0.14, 0.2, -0.3, 0.42]) W0.push([to + da, d, up, d]);
  for (const [a, d, up] of W0) {
    yield; const wish = { x: e.at.x + Math.sin(a) * d, y: e.at.y + up, z: e.at.z + Math.cos(a) * d }, p = T.stand(wish, 0.18); if (!p || Math.abs(p.y - wish.y) > (W.water || r.wet ? 0.75 : 0.3) || same(f, s, p, e.at)) { no('no room'); continue; }
    const k = dist(p, e.at), on = facing(p); if (on > (back ? 48 : 62) || k > 2.4) { no('turned away'); continue; } const fov = lensFor(H, k, 0.5); if (fov > 38) { no('lens'); continue; }
    // (right way up: what is up for the head is up in the picture. One afloat on its back is so only from the side of its feet)
    const l = dist(p, q), n = { x: (q.x - p.x) / l, y: (q.y - p.y) / l, z: (q.z - p.z) / l }, cu = { x: -n.x * n.y, y: 1 - n.y * n.y, z: -n.z * n.y }, right = (up0.x * cu.x + up0.y * cu.y + up0.z * cu.z) / (Math.hypot(cu.x, cu.y, cu.z) || 1); if (right < 0.35) { no('upside down'); continue; }
    // (nor is what it has in hand, a beam it lifts, to be all but before its eyes)
    let h = 0, lost = 0; for (const m of [0, 1, -1]) { const g = { x: e.at.x + side.x * m, y: e.at.y, z: e.at.z + side.z * m }, v = T.hid(p, g, 0.12); if (v > 1 || T.self(p, g, isHead, 0.1) || [0.13, -0.13].some((o) => T.own.some((k) => k.what === 'thing' && hits(k, p, { ...g, y: g.y + o }, 0.1)))) lost++; else h = Math.max(h, v); } if (lost || (W.veil?.(p, e.at) ?? 0) > 0.2) { no('face hid'); continue; }
    // (nor a post or a trunk beside its eyes: the head whole)
    if ([1.9, -1.9].some((m) => [0.2, -0.3].some((v) => T.hid(p, { x: e.at.x + side.x * m, y: e.at.y + v * H, z: e.at.z + side.z * m }, 0.12) >= 9))) { no('a post before it'); continue; }
    if (ahead.some((v) => { const b = T.stand({ x: p.x + v.x, y: p.y + v.y, z: p.z + v.z }, 0.18); return !b || Math.abs(b.y - p.y - v.y) > 0.4 || T.hid(b, { x: e.at.x + v.x, y: e.at.y + v.y, z: e.at.z + v.z }) > 1; })) { no('way shut'); continue; }
    C.push({ ...p, a, fov, score: 0.42 + 0.3 * (on < 14 ? 0.75 : 1 - smooth(34, 62, on)) + 0.16 * light(f, a) - 0.25 * h - (back ? 0 : 0.3) * Math.abs(p.y - e.at.y - 0.02) - 0.4 * Math.max(0, e.at.y - p.y - 0.1) - 0.1 * smooth(1.7, 2.3, k) - again(f, s, a) - (back ? 0.1 : 0.15) * (1 - smooth(0.35, 0.8, right)) });
  }
  let best: Stand | null = null;
  for (const c of few(C, 7)) {
    const eye = { x: c.x, y: c.y, z: c.z }, b: Stand = { eye, fov: c.fov, at: [room(eye, q, e.dir, 0.2), 0.06], score: c.score, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q), by = V2.filter((v) => Math.abs(v.u - b.at![0]) < 0.5 && v.v > -0.3 && v.what !== 'own');
    b.score += 0.16 * share(by, (v) => v.what === 'sky' || (v.what === 'sea' && v.at > 4)) - 0.45 * share(by, (v) => (v.what === 'thing' || v.what === 'leaf' || v.what === 'body') && v.at < 3.2) - 1.2 * share(V2, (v) => v.what !== 'own' && v.what !== 'leaf' && v.at < 0.75 * dist(eye, q)) - leafy(share(V2, (v) => v.what === 'leaf' && v.at < 0.75 * dist(eye, q))) - 0.3 * share(V2, (v) => v.what === 'thing' && v.at < 6);
    if (!W.water) { const L = hung(W, b, e.at, H * 0.45); if (L.at > 0.15) { no('leaves before it'); continue; } b.score -= 0.9 * L.all; }
    if (!best || b.score > best.score) best = b;
  }
  if (!best) return null; const B = best, a0 = way(B.eye, e.at), sit = r.wet || goes ? 1.1 : 0.55, wet = !!r.wet, sunk = !!W.water?.under; let shut = 0, out = 0; const off = less(B.eye, p0);   // (it has gone on while it was looked for)
  if (goes) Object.assign(B.eye, plus(r.pos, off));
  const middle = () => { const n = f.eye(r.id); return n ? { x: n.at.x - n.dir.x * H * 0.3, y: n.at.y - n.dir.y * H * 0.3, z: n.at.z - n.dir.z * H * 0.3 } : null; }; B.aim = middle;
  if (goes) along(B, f, r, W, off);
  B.ok = () => { const n = f.eye(r.id), w = f.who(r.id); if (!n || !w || !!w.wet !== wet || (wet && ((f.sea(n.at.x, n.at.z) - n.at.y > 0.3) !== sunk || (!!n.up && n.up.y < 0.35) !== back))) return false; T.see(); if (goes) {   // (rolled over: it would be upside down)
    if (w.task?.arrived || w.talk || !w.task) return dist(n.at, B.eye) < 2 && Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), way(B.eye, n.at))) > 0.35; } else if (dist(n.at, was) > (airs(f, B) && !wet && !going(w) ? 1.1 : sit)) return false;   // (it straightens up from its work to look at it: on the air still a face)
    // (it leans toward the lens, or up out of the picture: the head is to be whole in it, its eyes clear of the words at the top)
    if (!goes && !wet) { const [u, v, d] = onto(B, middle() ?? n.at, n.at), big = H / (2 * d * Math.tan(B.fov * Math.PI / 360)); out = big > 0.72 || v > 0.5 || v < -0.45 || Math.abs(u) > 0.6 ? out + 1 : 0; if (out > (big > 0.85 ? 0 : 1)) return false; }
    return (back ? (n.dir.x * (B.eye.x - n.at.x) + n.dir.y * (B.eye.y - n.at.y) + n.dir.z * (B.eye.z - n.at.z)) / dist(B.eye, n.at) > 0.5 : Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), goes ? way(B.eye, n.at) : a0)) > 0.3) && T.hid(B.eye, n.at, 0.12) <= 1 && (!goes || !!T.stand(B.eye, 0.1)) && (shut = T.self(B.eye, n.at, isHead, 0.1) ? shut + 1 : 0) < 2; };
  return B;
} };
const plus = (a: V, b: V): V => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), less = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
/** The face of one that walks toward the lens: it stands still by its way, some metres on, with a long lens. */
function* coming(s: Shot, f: FilmWorld, r: any, e: { at: V; dir: V }, W: World2): Generator<undefined | 'wait', Stand | null> {
  const H = HEAD[r.id] ?? 0.4, v = r.sp?.speed || 0.5, T = new About(f, W, e.at, 11, r.id); if (!steady(r, e.dir)) return null; const at = (m: number) => { const [k] = pathAhead(r, [m / v]); return { ...k, y: W.h(k.x, k.z) + e.at.y - r.pos.y }; }, C: Lazy[] = [], q = at(1.2), start = { ...r.pos }; yield;
  if (overWood(T, W, Array.from({ length: 12 }, (_, i) => at(i * 0.4)))) return null;
  for (const m of [6, 7, 5.2]) { const c = at(m), b = at(m - 1), h = Math.atan2(c.x - b.x, c.z - b.z); if (Math.cos(turn(h, Math.atan2(q.x - start.x, q.z - start.z))) < 0.9) continue;
    for (const o of [0.5, -0.5, 0.85, -0.85, 1.25, -1.25]) for (const up of [0, -0.16, 0.18]) {
      yield; const wish = { x: c.x + Math.cos(h) * o, y: c.y + up, z: c.z - Math.sin(h) * o }, p = T.stand(wish, 0.3, 0.6); if (!p || Math.abs(p.y - wish.y) > 0.3 || same(f, s, p, q)) { no('no room'); continue; } if ([0, 1.2, 2.4].some((k) => T.hid(p, at(k), 0.15) > 0.1)) { no('way hid'); continue; }
      C.push({ ...p, a: way(p, q), fov: lensFor(H, m - 2.3, 0.44), score: 0.62 + 0.2 * light(f, way(p, q)) - 0.2 * Math.abs(up) - 0.06 * Math.abs(o) - again(f, s, way(p, q)) });
    } }
  let best: Stand | null = null; for (const c of few(C, 4)) { const eye = { x: c.x, y: c.y, z: c.z }, b: Stand = { eye, fov: c.fov, at: [room(eye, q, e.dir, 0.12), 0.06], score: c.score, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q, 60); b.score -= 1.3 * share(V2, (k) => k.what !== 'own' && k.at < 2.6) + 0.4 * share(V2, (k) => (k.what === 'thing' || k.what === 'leaf') && k.at < 7) + 1.2 * hung(W, b, q, 0.15).all; if ([start, q].some((k) => (W.veil?.(eye, { ...k, y: q.y }) ?? 0) > 0.1)) { no('leaves before it'); continue; } if (!best || b.score > best.score) best = b; }
  if (!best) return null; const B = best, up = e.at.y - r.pos.y; let shut = 0; calm(B, f, r, up, 0);
  let on = 0; B.done = () => { const n = f.eye(r.id), soon = ++on > 7 ? 2 * v : 0; return !!n && H / (2 * Math.max(0.1, dist(n.at, B.eye) - soon) * Math.tan(B.fov * Math.PI / 360)) > 0.62; };   // (it has come as near as it may; once it has been looked at for four seconds, two seconds before that: so long the next picture takes)
  B.ok = () => { const w = f.who(r.id), n = w && f.eye(r.id); if (!n || w.wet || !going(w)) return false; const D = dist(n.at, B.eye); T.see(); shut = T.hid(B.eye, n.at, 0.15) > 0.4 || T.self(B.eye, n.at, (k) => k.what !== 'thing', 0.1) ? shut + 1 : 0; return shut < 2 && (airs(f, B) ? D > 1.9 && H / (2 * D * Math.tan(B.fov * Math.PI / 360)) < 0.74 : D > 4 && far(w.pos, start) < 1.8) && Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), way(B.eye, n.at))) > 0.45; };
  return B;
}
/** On its way: walking or swimming, and not stopped to talk. */
const going = (r: any) => !!r.task && !r.task.arrived && !r.talk;
/** Whether one on its way goes on so for the next few seconds: it has turned to where it goes, and is not all but there. */
function steady(r: any, dir: V): boolean {
  const [p] = pathAhead(r, [1]); let l = 0, x = r.pos.x, z = r.pos.z; for (const [a, b] of (r.path?.pts?.length ? r.path.pts : [[r.task.x, r.task.z]]) as [number, number][]) { l += Math.hypot(a - x, b - z); x = a; z = b; }
  return l > 3.5 * ((r.wet ? r.sp?.swimSpeed : r.sp?.speed) || 0.5) && Math.cos(turn(way(p, r.pos), Math.atan2(dir.x, dir.z))) > 0.8;
}
/** The points r comes by so many seconds on. */
function pathAhead(r: any, at: readonly number[]): V[] {
  const v = (r.wet ? r.sp?.swimSpeed : r.sp?.speed) || 0.5, P: [number, number][] = [[r.pos.x, r.pos.z], ...((r.path?.pts?.length ? r.path.pts : [[r.task.x, r.task.z]]) as [number, number][])], out: V[] = [];
  for (const t of at) { let m = v * t, i = 0; for (; i < P.length - 2; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l > m) break; m -= l; } const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(1, m / l); out.push({ x: a[0] + (b[0] - a[0]) * k, y: r.pos.y, z: a[1] + (b[1] - a[1]) * k }); }
  return out;
}
/** Makes b one that goes along with r at `off` from it: softly, with neither its steps nor its turns in the picture, and never into the ground. */
function along(b: Stand, f: FilmWorld, r: any, W: World2, off: V, its = true) {
  let p = { ...r.pos } as V, v = { x: 0, z: 0 }, last = { ...r.pos } as V, y = p.y; const aim0 = b.aim; let rel: V | null = null, round = 0; const [p1] = pathAhead(r, [1]), dir0 = Math.atan2(p1.x - r.pos.x, p1.z - r.pos.z);
  b.move = (dt) => {
    const n = f.who(r.id)?.pos ?? last; if (dt > 0) { const e = 1 - Math.exp(-dt / 0.8); v.x += ((n.x - last.x) / dt - v.x) * e; v.z += ((n.z - last.z) / dt - v.z) * e; const k = 1 - Math.exp(-dt / 0.9); p = { x: p.x + v.x * dt + (n.x - p.x) * k, y: 0, z: p.z + v.z * dt + (n.z - p.z) * k }; y += (n.y - y) * (1 - Math.exp(-dt / 0.7)); } last = { ...n };
    // (where its way bends the lens goes round with it, slowly)
    if (Math.hypot(v.x, v.z) > 0.12) round += clamp(turn(Math.atan2(v.x, v.z), dir0) - round, -1.2, 1.2) * (1 - Math.exp(-dt / 1.4)); const cr = Math.cos(round), sr = Math.sin(round);
    const x = p.x + off.x * cr + off.z * sr, z = p.z + off.z * cr - off.x * sr; b.eye.x = x; b.eye.z = z; const low = W.floor?.(x, z) ?? W.h(x, z); b.eye.y = W.water ? waterY(W.water, low, x, z, y + off.y) ?? b.eye.y : Math.max(y + off.y, W.h(x, z) + 0.18, r.wet ? f.sea(x, z) + 0.62 : -1e9);
    const h = aim0(); if (h) { const q = { x: h.x - n.x, y: h.y - n.y, z: h.z - n.z }; rel = rel ? lerp(rel, q, 1 - Math.exp(-dt / 0.8)) : q; } return b.eye;
  };
  if (its) b.aim = () => (rel ? { x: p.x + rel.x, y: y + rel.y, z: p.z + rel.z } : aim0());
}

/** The hands and what is in them: scored by the hand that is seen, not by the point between the two. */
const hands: Maker = { sizes: ['hands'], *find(s, f): Generator<undefined | 'wait', Stand | null> {
  const r = f.who(s.who); if (!r) return null; const one = (k: 'l' | 'r') => f.hand(r.id, k), l0 = one('l'), r0 = one('r'); if (!l0 && !r0) return null; const W = worldOf(f, r, (l0 ?? r0)!.y); if (!W) return null;
  // (at rest with nothing in them there is nothing to see)
  const work = !!r.task?.arrived && /work|dig|hammer|pick|eat|graze|tend|saw|cut/.test(r.act ?? ''), T = new About(f, W, l0 ?? r0!, 8, r.id), stuff = () => T.own.filter((k) => k.what === 'thing'); if (!work && !r.holding && !stuff().length) return null;
  const goes = going(r), e = f.eye(r.id); if (goes && !(r.wet && e && steady(r, e.dir))) return null;
  /** The middle of the work: between the hands; with one raised (a hammer), by the lower, where it comes down; and what of a thing is near. */
  const middle = (): V | null => { const a = one('l'), b = one('r'); if (!a && !b) return null; const lo = !a || !b ? a ?? b! : a.y < b.y ? a : b, m = a && b ? lerp(mid(a, b), lo, smooth(0.08, 0.3, Math.abs(a.y - b.y)) * 0.8) : lo; const g = stuff().map((k) => k.c).filter((k) => dist(k, lo) < 0.45); return g.length ? lerp(m, g.reduce((x, y) => (dist(x, lo) < dist(y, lo) ? x : y)), 0.3) : m; };
  const m = middle(); if (!m) return null; const small = r.id === 'rakko' || r.id === 'kame', wide = small ? 0.4 : 0.62, was = { ...m }, C: (Lazy & { n: number; l: number; r: number; c: number })[] = [], back = !!r.wet && !!e?.up && e.up.y < 0.35, h0 = back ? Math.atan2(-e!.up!.x, -e!.up!.z) : f.boxes && T.own.length ? (e ? Math.atan2(e.dir.x, e.dir.z) : r.head ?? 0) : r.head ?? 0;
  const notHand = (k: Box) => /^J(Hand|Paw|Foot[FLR]|Foot$|Fore|ShinF|Elbow|Wrist)/.test(k.what) || (r.id === 'kame' && /Head|Eye/.test(k.what));
  const show = (p: V) => { let n = 0; for (const k of ['l', 'r'] as const) { const h = one(k); if (h && T.hid(p, h, 0.18) <= 0.7 && !T.self(p, h, notHand)) n++; } return n; };
  /** How much of what is about the hands its own head covers. */
  const cover = (p: V, n: V) => { if (r.id === 'kame' || back) return 0; const a = way(p, n), x = Math.cos(a) * 0.17, z = -Math.sin(a) * 0.17, H = T.own.filter((k) => HEADS.test(k.what)); let c = 0; for (const u of [-1, 0, 1]) for (const v of [0, 0.06]) if (H.some((k) => hits(k, p, { x: n.x + x * u, y: n.y + v, z: n.z + z * u }))) c++; return c / 6; };
  /** Its head has come down over them, between them and the lens. */
  const bowed = (p: V, n: V) => { const h = r.id !== 'kame' && !back ? f.eye(r.id) : null; return !!h && dist(p, h.at) < dist(p, n) + 0.1 && apart(p, n, h.at) < 0.2; };
  // (one on its way goes on while it is looked for: the places are kept by where it is, and it is read anew for each)
  const p0: V = { ...r.pos }, m0 = { ...m }, on = () => { if (goes) { T.see(); Object.assign(m, middle() ?? plus(m0, less(r.pos, p0))); } return goes ? less(r.pos, p0) : { x: 0, y: 0, z: 0 }; };
  for (const da of back ? [0, 0.4, -0.4, 0.9, -0.9] : goes ? [0.5, -0.5, 0.9, -0.9] : [0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 0.1, 1.75, -1.75]) for (const d of [0.85, 1.1, 1.4, 1.7]) for (const up of back ? [0.7, 1, 1.25] : [0.55, 0.3, 0.75, 0.1, 1]) {
    yield; const sh = on(), a = h0 + da, wish = { x: m.x + Math.sin(a) * d * Math.cos(up), y: m.y + d * Math.sin(up), z: m.z + Math.cos(a) * d * Math.cos(up) }, p = T.stand(wish, 0.16); if (!p || Math.abs(p.y - wish.y) > (W.water || r.wet ? 0.6 : 0.2) || same(f, s, p, m)) { no('no room'); continue; }
    const n = show(p); if (!n || T.own.some((k) => k.what !== 'thing' && dist(k.c, p) < 0.45)) { no(n ? 'at its body' : 'hands hid'); continue; } const k = dist(p, m), fov = clamp(lensFor(wide, k, 1), 22, 40);
    C.push({ ...less(p, sh), a, fov, n, l: 0, r: 0, c: cover(p, m), score: (work ? 0.68 : 0.5) + 0.2 * n + 0.14 * light(f, a) - (back ? 0 : 0.2) * Math.abs(up - (work && !small ? 0.6 : 0.35)) - (work && !small ? 0.45 * (1 - smooth(0.45, 1.1, Math.abs(da))) : 0.05 * Math.abs(da)) - (goes ? 0 : again(f, s, a)) });   // (at work from the side of the hand: from before it its face fills the picture)
  }
  // (hands are never still: the best few are asked again for a second or so, and those that see them all along are kept)
  for (const c of C) c.score -= 0.5 * c.c; const L = few(C, 12), M = { ...m }, ys = { l: [] as number[], r: [] as number[] }; let poses = 1; if (L.length) for (let k = 0; k < (work ? 9 : 4); k++) { for (let i = 0; i < 7; i++) yield 'wait'; const n = middle(); if (!n || (!goes && dist(n, m) > 1)) return null; if (goes) break; poses++; M.x += n.x; M.y += n.y; M.z += n.z; T.see(); for (const i of ['l', 'r'] as const) { const h = one(i); if (h) ys[i].push(h.y); for (const c of L) if (h && T.hid(c, h, 0.18) <= 0.7 && !T.self(c, h, notHand)) c[i]++; } for (const c of L) c.c += Math.max(cover(c, work && !goes ? m : n), bowed(c, work && !goes ? m : n) ? 1 : 0); for (const c of L) c.score += (T.own.some((q) => q.what !== 'thing' && dist(q.c, c) < 0.4) ? -0.5 : 0); }
  // (the hand that goes up and down with the tool is the one to be seen, all along, and nothing of its head before it)
  if (poses > 1) { const span = (l: number[]) => (l.length ? Math.max(...l) - Math.min(...l) : 0), it = span(ys.l) > span(ys.r) ? 'l' as const : 'r' as const, n = poses - 1; for (const c of L) c.score += 0.05 * (c.l + c.r - 2 * n) / n - (work ? 0.4 : 0.3) * (1 - c[it] / n) - 0.7 * Math.max(0, c.c / poses - 0.12); }
  if (!goes) { m.x = M.x / poses; m.y = M.y / poses; m.z = M.z / poses; } Object.assign(was, m);
  let best: Stand | null = null, off: V = p0;
  for (const c of L) {
    const eye = plus(c, on()), b: Stand = { eye, fov: c.fov, at: [0, 0.02], score: c.score, aim: () => m, ok: () => true }; let V2 = yield* T.view(b, m, 30); const heads = (l: readonly Ray[]) => 0.35 * share(l, (v) => HEADS.test(v.part ?? '')) + 0.65 * share(l, (v) => v.v < 0.4 && HEADS.test(v.part ?? ''));   // (at the upper edge it may look in)
    // (its face looks in from above: the hands are held higher in the picture, and it is out of it)
    if (heads(V2) > 0.03 && r.id !== 'kame') { const h0 = heads(V2); b.at = [0, 0.38]; const V3 = yield* T.view(b, m, 30); if (heads(V3) < h0) V2 = V3; else b.at = [0, 0.02]; }
    // (its own belly or head is not to be the picture; nor the back of what it carries; the thing it works on belongs in it)
    const D = dist(eye, m), bulk = share(V2, (v) => BULK.test(v.part ?? '')), head = heads(V2), seen = stuff().some((k) => dist(k.c, m) < 0.6 && !T.self(eye, k.c, (q) => q === k || notHand(q), 0.05));
    b.score += (seen ? 0.12 : stuff().length ? -0.3 : small && !back ? -0.5 : -0.1) - 0.7 * smooth(0.3, 0.65, bulk) - 1.3 * smooth(0.06, 0.3, r.id === 'kame' ? 0 : head) - 1.4 * share(V2, (v) => v.what !== 'own' && v.what !== 'land' && v.what !== 'leaf' && v.at < 0.7 * D) - leafy(share(V2, (v) => v.what === 'leaf' && v.at < 0.7 * D)) - 0.6 * share(V2, (v) => v.what === 'land' && v.at < 0.45 * D);
    if (!best || b.score > best.score) { best = b; off = less(c, p0); }
  }
  if (!best) return null; const B = best; if (goes) Object.assign(B.eye, plus(r.pos, off)); let gone = 0, bare = 0; const held = stuff().some((k) => dist(k.c, m) < 0.6); B.aim = middle; if (goes) along(B, f, r, W, off);
  // (at work the hands go up and down and the lens stays: only where the work itself moves on does it go along)
  if (work && !goes) { const mean = { ...m }; B.aim = () => { const n = middle(); if (n && dist(n, m) < 1) Object.assign(mean, lerp(mean, n, 0.012)); return mean; }; }
  B.ok = () => { const n = middle(); if (!n || (goes ? !!f.who(r.id)?.task?.arrived : dist(n, was) > (work ? 0.95 : 0.5))) return false; T.see(); const c = work && !goes ? was : n; gone = show(B.eye) && !bowed(B.eye, c) && cover(B.eye, c) < 0.6 ? 0 : gone + 1;   // (at work: over the place where the work is, not where the hammer has got to)
    // (what they had is laid down or set: the hands alone are no picture; and it is not seen from behind)
    bare = held && !stuff().some((k) => dist(k.c, n) < 0.7) ? bare + 1 : 0; const h = !back && f.eye(r.id); return gone < (work ? 6 : 3) && bare < (work ? 5 : 2) && (!h || Math.cos(turn(Math.atan2(h.dir.x, h.dir.z), way(B.eye, n))) > (goes ? 0.15 : -0.1)); }; return B;
} };
const HEADS = /^J(Head|Top|Eye|Dot|Antenna)/, BULK = /^J(Body|Chest|Head|Top|Hip|Waist|Neck|Thigh|Tail|Arm)/;

/** What it sees: from beside its eye, along its gaze; nothing of itself in it. */
const seen: Maker = { sizes: ['seen'], *find(s, f) {
  const r = f.who(s.who), e = r && f.eye(r.id); if (!r || !e) return null; const W = worldOf(f, r, e.at.y); if (!W) return null; const T = new About(f, W, e.at, 9, r.id, false), p0: V = { ...r.pos }; if (W.water?.under && f.sun().y < 0.08) return null;   // (the floor of the sea is black by then)
  // (what it is said to look at, if its face is turned to it; else what the drawn gaze falls on)
  let g: V | null = s.about ?? f.look(r.id); if (g) { const L = dist(e.at, g) || 1; if (((g.x - e.at.x) * e.dir.x + (g.y - e.at.y) * e.dir.y + (g.z - e.at.z) * e.dir.z) / L < (s.about ? 0.3 : 0.75)) g = null; else g = { x: g.x, y: g.y, z: g.z }; }
  // (at work: what it works on, by its hands; they may be in the picture)
  const work = !!r.task?.arrived && T.own.some((k) => k.what === 'thing'); if (work && !s.about) { let far0 = 1.3; for (const k of T.own) { const d = dist(k.c, e.at); if (k.what === 'thing' && d < far0 && ((k.c.x - e.at.x) * e.dir.x + (k.c.y - e.at.y) * e.dir.y + (k.c.z - e.at.z) * e.dir.z) / d > 0.15) { far0 = d; g = { ...k.c }; } } }
  const mine = (v: Ray) => v.what === 'own' && !(work && /^J(Hand|Fore)|^thing/.test(v.part ?? '')), floor = W.floor ?? W.h; if (!g) for (let t = 0.4; t < 60; t += t < 8 ? 0.2 : 1) { const p = { x: e.at.x + e.dir.x * t, y: e.at.y + e.dir.y * t, z: e.at.z + e.dir.z * t }; if (p.y < Math.max(floor(p.x, p.z), W.water?.under ? -1e9 : f.sea(p.x, p.z)) || T.near.some((k) => p.y > k.y0 && p.y < k.y1 && Math.hypot(k.x - p.x, k.z - p.z) < k.r)) { g = p; break; } }
  if (g && s.about && /work|hammer/.test(r.task?.act ?? '') && !r.wet) g = { ...g, y: Math.max(g.y, W.h(g.x, g.z) + 0.55) };   // (what is worked on lies at the height of its hands)
  if (!g) return null; const q = g, L = dist(e.at, q); if (L < 0.25 || L > 90) return null; const thing = !!s.about || (!!r.task && far(q, r.task) < 1.6 && /pick|dig/.test(r.task.act ?? '')) || f.list().some((o) => o.id !== r.id && far(o.pos, q) < 1); yield;
  const l = far(q, e.at) || 1e-3, ux = l < 0.05 ? Math.sin(r.head ?? 0) : (q.x - e.at.x) / l, uz = l < 0.05 ? Math.cos(r.head ?? 0) : (q.z - e.at.z) / l, near = L < 2.5, walks = going(r) && !r.wet, w3 = walks ? pathAhead(r, [Math.min(5, L * 0.6)])[0] : null, o0 = w3 ? { x: w3.x, y: W.h(w3.x, w3.z) + e.at.y - r.pos.y, z: w3.z } : e.at; let best: Stand | null = null;   // (one that walks: from where it will come by, and the lens stands)
  for (const k of [0.34, -0.34, 0.55, -0.55, 0.85, -0.85]) for (const up of near ? [0.12, 0.35, 0.55] : [0.08, 0.3, 0.6]) {
    yield; const p = T.stand({ x: o0.x - uz * k + ux * (near ? 0.08 : 0.24), y: o0.y + up, z: o0.z + ux * k + uz * (near ? 0.08 : 0.24) }, 0.25, 0.4); if (!p || Math.abs(p.y - o0.y - up) > 0.5 || T.hid(p, thing && !near ? { ...q, y: q.y + 0.1 } : q, near || thing ? 0.2 : 0.8) > 0.5) { no(p ? 'hid' : 'no room'); continue; }
    const D = dist(p, q), b: Stand = { eye: p, fov: near ? clamp(lensFor(0.9, D, 1), 26, 46) : thing ? clamp(lensFor(1.5, D, 1), 13, 40) : D > 25 ? 22 : D > 10 ? 28 : 36, at: [0, near ? 0 : 0.05], score: 0, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q); const own = share(V2, mine);
    // (bare ground is nothing to look at, but for the thing it is said to look at, is to pick up, or has in hand)
    if (own > 0.12) { no('itself in it'); continue; } if (thing && !near && W.h(q.x, q.z) > f.sea(q.x, q.z) && !V2.some((v) => Math.abs(v.u) < 0.1 && v.v > -0.3 && v.v < 0.2 && v.what !== 'sea' && v.what !== 'sky' && Math.abs(v.at - D) < 0.35 * D)) { no('behind the ground'); continue; } if (thing && !work && share(V2, (v) => (v.what === 'thing' || v.what === 'leaf') && v.at < 0.75 * D) > 0.12) { no('something before it'); continue; } if (share(V2, (v) => v.what === 'sky') > 0.93) { no('empty sky'); continue; } if (!thing && share(V2, (v) => v.what === 'sea') > 0.9) { no('bare water'); continue; } if (!thing && !V2.some((v) => /^thing/.test(v.part ?? '')) && share(V2.filter((v) => Math.abs(v.u) < 0.6 && v.v < 0.8), (v) => v.what === 'land') > 0.9) { no('bare ground'); continue; } b.score = 0.72 - 2 * own - 0.12 * Math.abs(k) - 0.1 * up - 1.3 * share(V2, (v) => v.what !== 'own' && v.what !== 'land' && v.at < Math.min(3, 0.55 * D)) - 0.5 * share(V2, (v) => v.what === 'land' && v.at < 0.3 * D && v.v > -0.5); if (!best || b.score > best.score) best = b;
  }
  // (one on its way would walk into it: it is gone along with)
  if (!best) return null; const B = best, p = B.eye, goes = going(r) && r.wet; if (goes && !steady(r, e.dir)) return null; if (goes) { const off = less(p, p0); Object.assign(p, plus(r.pos, off)); along(B, f, r, W, off, false); }
  B.ok = () => { T.see(); const w = Math.atan2(q.x - p.x, q.z - p.z); return dist(p, q) > 0.4 && T.hid(p, q, near ? 0.2 : 0.8) <= 0.5 && !T.own.some((k) => { const d = dist(k.c, p); return !(work && /^J(Hand|Fore)|^thing/.test(k.what)) && d < 4 && d > 0.05 && Math.cos(turn(Math.atan2(k.c.x - p.x, k.c.z - p.z), w)) > Math.cos(B.fov * Math.PI / 360 * 1.5); }); }; return B;
} };

/** A way as far as q, if q is on it. */
function upTo(P: [number, number][], q: V): [number, number][] {
  for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = dx * dx + dz * dz || 1, k = clamp(((q.x - ax) * dx + (q.z - az) * dz) / l, 0, 1); if (Math.hypot(ax + dx * k - q.x, az + dz * k - q.z) < 0.5) return [...P.slice(0, i), [q.x, q.z]]; } return P;
}
/** The space it will enter: from a way off, so that a small figure comes into it and is read against sand, sea or sky. On open
 *  ground from further, with a long lens. */
const place: Maker = { sizes: ['place'], *find(s, f) {
  const W = f.world(), c = s.ahead ?? s.about; if (!W || !c) return null; const r = f.who(s.who); if (r?.wet && !s.ahead && f.sea(r.pos.x, r.pos.z) - (f.eye(r.id)?.at.y ?? r.pos.y) > 0.3) return null;   // (it is down there: bare water)
  const sea = f.sea(c.x, c.z), g = W.h(c.x, c.z), y = Math.max(g, r?.wet ? sea : g), small = r?.id === 'rakko' || r?.id === 'kame', tall = small ? 0.65 : 1.15, q = { x: c.x, y: y + tall * 0.55, z: c.z };
  // (where it comes in from: a few metres back along its way)
  const P: [number, number][] = r?.path?.pts?.length && s.ahead ? upTo([[r.pos.x, r.pos.z], ...r.path.pts], q) : r ? [[r.pos.x, r.pos.z], [q.x, q.z]] : []; let m = 5, by: V | null = null; for (let i = P.length - 1; i > 0 && !by; i--) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (l >= m) { const k = m / l, x = P[i][0] + (P[i - 1][0] - P[i][0]) * k, z = P[i][1] + (P[i - 1][1] - P[i][1]) * k; by = { x, y: W.h(x, z) + tall * 0.55, z }; } m -= l; }
  const from = by ? way(by, q) : null, C: (Lazy & { d: number })[] = [], T = new About(f, W, q, 42, r?.id, false); yield;
  // (the two low ones a good deal larger in it, and from no further than a lens reaches: they were a dot on a beach)
  for (const [d, part] of [[10.5, 0.16], [13, 0.145], [16, 0.13], [22, 0.12], [30, 0.1], [40, 0.09], [58, 0.075], [80, 0.065]]) for (let n = 0; n < 24; n++) for (const up of d > 35 ? [1.6, 4] : d < 15 ? [0.9, 1.7, 2.8] : [1.3, 2.6, 4.5]) {
    yield; const a = (n + (d % 4) / 4) / 24 * TAU, wish = { x: q.x + Math.sin(a) * d, y: y + up, z: q.z + Math.cos(a) * d }, p = T.stand(wish, 1, 1.1); if (!p || p.y > y + 8 + d * 0.06) { no('no room'); continue; }
    if (d > 41 && !open(f, W, p)) { no('under trees'); continue; } if (T.hid(p, { ...q, y: y + tall }, 0.6, 0.45) > 0.5 || T.hid(p, { ...q, y: y + 0.2 }, 0.6, 0.45) > 0.5) { no('hid'); continue; }
    // (and a little to each side of it: it is not to stand at the edge of a bush)
    if ([0.8, -0.8].some((e) => T.hid(p, { x: q.x + Math.cos(a) * e, y: q.y, z: q.z - Math.sin(a) * e }, 0.6, 0.1) > 0.5)) { no('hid'); continue; } if ((W.veil?.(p, q) ?? 0) > 0.2) { no('leaves about it'); continue; } const comes = by ? T.hid(p, by, 0.3) <= 0.5 : true, want = lensFor(tall, d, part * (small && r ? 1.6 : 1)), fov = clamp(want, 11, 44); if ((small && want < 9.5) || same(f, s, p, q)) continue;
    const side = from === null ? 0.5 : 1 - Math.abs(Math.abs(turn(a, from)) - 1.2) / 2; C.push({ ...p, a, d, fov, score: 0.25 + 0.2 * side + 0.16 * light(f, a) + (comes ? 0.1 : -0.12) - 0.012 * (p.y - y) - (d < 15 ? 0.12 : 0) });
  }
  let best: Stand | null = null;
  for (const c of few(C, 10, 0.4)) {
    // (it comes in over the wider half)
    const eye = { x: c.x, y: c.y, z: c.z }, b: Stand = { eye, fov: c.fov, at: [by ? clamp(-3 * room(eye, q, { x: -(by.x - q.x) / 5, y: 0, z: -(by.z - q.z) / 5 }, 0.09), -0.27, 0.27) : 0, -0.12], score: c.score, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q), u0 = b.at![0], by2 = V2.filter((v) => Math.abs(v.u - u0) < 0.3 && Math.abs(v.v + 0.1) < 0.3);
    if (share(by2, (v) => (v.what === 'leaf' || v.what === 'thing') && v.at < 0.9 * c.d) > 0.17) { no('leaves about it'); continue; }
    const clean = share(V2, (v) => v.what !== 'land' && v.what !== 'sky' && v.what !== 'sea' && v.at < 0.6 * c.d), wall = share(V2, (v) => v.what === 'thing' && v.at < 1.1 * c.d), sky = share(V2, (v) => v.what === 'sky'), water = share(V2, (v) => v.what === 'sea');
    b.score += 0.3 * share(by2, (v) => v.what === 'land' || v.what === 'sea' || v.what === 'sky') + 0.1 * smooth(0, 0.12, water) + 0.08 * smooth(0.03, 0.2, sky) - 1.6 * clean - 0.8 * wall - (share(V2, (v) => v.what === 'land' && v.at < 0.25 * c.d) * 0.4);
    if (!best || b.score > best.score) best = b;
  }
  if (!best) return null; const B = best;
  // (the lens rests on the place; when it is there and goes on from it, it is followed as far as it is in sight)
  B.aim = () => { const w = r && f.who(r.id)?.pos, b = w && { x: w.x, y: w.y + tall * 0.55, z: w.z }; return b && far(b, q) < 6 ? b : q; };
  // (of one who is there, not of one to come: gone from it, it is an empty place)
  B.ok = () => { const w = !s.ahead && r && f.who(r.id)?.pos; return !(w && far(w, q) > 6) && T.hid(B.eye, q, 0.6, 0.3) <= 0.5; }; return B;
} };
/** Whether p is out in the open: no crown right over or beside the lens. */
const open = (_f: FilmWorld, W: World2, p: V) => !W.over || [0, 1, 2, 3].every((k) => { const x = p.x + Math.sin(k * Math.PI / 2) * 3, z = p.z + Math.cos(k * Math.PI / 2) * 3; return W.over!(x, z) - 0.5 < W.h(x, z) + 1.5; });
export const BODIES: readonly Maker[] = [figure, face, hands, seen, place];

/** How long ahead a way is followed (s): before a place is taken, and on the air (sooner than it takes to fly in, later than it takes to cut). */
const SOON = 5, NEXT = 2.5;
/** Whether one that flies or swims will come between the lens and what it is of within `secs`, near enough to fill more than a little of the
 *  picture. It is followed straight on as it goes now; what it may turn aside meanwhile is allowed for. Nothing of it is known but where it is
 *  and how fast it goes. */
export function crossing(b: Stand, q: V, l: readonly Flier[], secs: number, who?: string): Flier | null {
  const o = poseOf(b, q), th = Math.tan(o.fov * Math.PI / 360), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), D = dist(b.eye, q);
  for (const k of l) {
    if (who && k.who === who) continue; const v = Math.hypot(k.v.x, k.v.y, k.v.z), near = Math.min(D, k.size / (2 * th * BIG)); if (dist(k.p, b.eye) > near * 1.5 + v * secs + k.size) continue;   // (past `near` it is small in the picture)
    for (let t = 0; t <= secs; t += 0.2) {
      const x = k.p.x + k.v.x * t - b.eye.x, y = k.p.y + k.v.y * t - b.eye.y, z = k.p.z + k.v.z * t - b.eye.z, f = -cp * sy * x + sp * y - cp * cy * z, stray = k.size / 2 + 0.12 * v * t; if (f > near * 0.95 || f < -stray) continue;
      const d = Math.max(f, 0.05); if (Math.abs(cy * x - sy * z) < d * th * 16 / 9 + stray && Math.abs(sp * sy * x + cp * y + sp * cy * z) < d * th + stray) return k;
    }
  }
  return null;
}
/** The share of the picture's height from which one that passes spoils it. */
const BIG = 0.22;

interface Held { shot: Shot; work: ReturnType<Maker['find']> | null; stand: Stand | null; asked: number; /** something is about to pass before it */ barred?: boolean }
export interface Lens2 extends Lens {
  /** Every frame, on the air or not: the searches go on. */ look(dt: number, budget?: number): void;
  /** Every frame it is on the air: the picture (null: the rig's, or none yet). */ step(dt: number): Shot2 | null;
  /** What it holds, for the lab. */ readonly held: ReadonlyMap<string, Held>; readonly cost: typeof cost; stand(): Stand | null;
}
/** How far the subject may stray from where it is held before the lens moves after it (share of the picture's height), and how fast it then turns (rad/s). */
const REST: Partial<Record<Size, number>> = { face: 0.07, hands: 0.1, figure: 0.06, place: 0.1 }, SLOW = 0.052;
export function makeLens(world: FilmWorld, makers: readonly Maker[], go: Go): Lens2 {
  const held = new Map<string, Held>(), stats = { cuts: 0, far: 0, searches: 0, none: 0, barred: 0, left: 0 }; let t = 0, okT = 0, air: { shot: Shot; stand: Stand; age: number; lost: number; q: V | null; moves: boolean } | null = null;
  const were: { who?: string; size: Size; a: number; t: number }[] = [];
  const f: FilmWorld = Object.create(world, { past: { value: (who?: string) => were.filter((k) => k.who === who).map((k) => ({ size: k.size, a: k.a, age: t - k.t })) }, airing: { value: () => (air ? { size: air.shot.size, who: air.shot.who, eye: air.stand.rig ? world.lens() : air.stand.eye } : null) } });
  const begin = (h: Held) => { const m = makers.find((q) => q.sizes.includes(h.shot.size) && (!q.mine || q.mine(h.shot))); h.work = m ? m.find(h.shot, f) : null; h.stand = null; h.asked = t; };
  /** Found while another picture was on the air, and now too like the one that is. */
  const like = (h: Held) => !!h.stand && !h.stand.rig && !!air && air.shot.id !== h.shot.id && (h.shot.size === 'place' || h.shot.size === 'figure' || h.shot.size === 'face' || h.shot.size === 'hands') && (() => { const q = h.stand!.aim(); return !!q && same(f, h.shot, h.stand!.eye, q, 0.52); })();
  /** Something that flies or swims is about to pass before s. */
  const passes = (h: Shot, s: Stand, secs: number) => { const l = s.rig ? null : world.fliers?.(), q = l?.length ? s.aim() : null; return !!q && !!crossing(s, q, l!, secs, h.who); };
  return {
    stats, held, cost, stand: () => air?.stand ?? null, on: (): OnAir | null => air,
    want(shots) {
      // (held in the order asked: the likeliest is looked for first)
      const was = new Map(held); held.clear();
      for (const s of shots) { if (held.has(s.id)) continue; const h = was.get(s.id); if (h) { h.shot = s; held.set(s.id, h); } else { const n: Held = { shot: s, work: null, stand: null, asked: t }; held.set(s.id, n); begin(n); } }
    },
    answer(id): Answer { const h = held.get(id); return !h || h.work || h.barred ? { state: 'looking' } : h.stand && h.stand.score >= GOOD ? { state: 'good', score: h.stand.score } : { state: 'none' }; },
    take(id) {
      const h = held.get(id), s = h?.stand; if (!h || h.work || !s || s.score < GOOD || !s.ok()) return false; if (like(h)) { begin(h); return false; } if (h.barred = passes(h.shot, s, SOON)) { stats.barred++; return false; }
      const was = air?.shot; air = { shot: h.shot, stand: s, age: 0, lost: 0, q: null, moves: false }; stats.cuts++; const q = s.aim(); if (q) were.push({ who: h.shot.who, size: h.shot.size, a: way(s.eye, q), t }); if (were.length > 12) were.shift();
      if (go(h.shot.who, s.eye) && !skyShot(h.shot) && !skyShot(was)) stats.far++; return true;
    },
    look(dt, budget = 0.5) {
      // (what is held of one on its way goes along with it, off the air as on it; a place that was too poor is looked for again, as where there was none)
      t += dt; for (const h of held.values()) if (h.stand && h.stand !== air?.stand) h.stand.move?.(dt);
      if ((okT -= dt) < 0) { okT = 0.5; for (const h of held.values()) if (!h.work && h.stand !== air?.stand && (h.stand && h.stand.score >= GOOD ? !h.stand.ok() || like(h) : t - h.asked > 3)) begin(h); for (const h of held.values()) h.barred = !h.work && !!h.stand && h.stand !== air?.stand && passes(h.shot, h.stand, SOON);
        // (on the air: what comes is seen coming, and the picture is let go for another before it is there)
        if (air) { const by = passes(air.shot, air.stand, NEXT); if (by) stats.left++; air.lost = by || air.stand.done?.() ? Math.max(air.lost, 4) : air.stand.ok() ? 0 : air.lost + 0.5; } }
      const end = performance.now() + budget; let n = STEPS;
      for (const h of held.values()) while (h.work) { const s = h.work.next(); if (!s.done && s.value) break; if (s.done) { h.work = null; h.stand = s.value; h.asked = t; stats.searches++; if (!s.value || s.value.score < GOOD) stats.none++; } if (--n <= 0 || performance.now() >= end) return; }
    },
    step(dt) {
      if (!air) return null; air.age += dt; const S = air.stand; if (S.rig) return null; S.move?.(dt); const q = S.aim() ?? air.q; if (!q) return null; if (!air.q || S.move) { air.q = q; return poseOf(S, q); }
      // (at rest while what it is of stays about where it is held; then after it, softly and slowly, until it is there again; faster only for one about to leave the picture)
      const D = dist(S.eye, q) || 1, tall = 2 * D * Math.tan(S.fov * Math.PI / 360), off = dist(q, air.q) / tall, rest = REST[air.shot.size] ?? 0.05; air.moves = off > (air.moves ? rest * 0.25 : rest);
      if (air.moves) { const most = (SLOW + 0.5 * smooth(0.14, 0.42, off)) * D * dt, e = Math.min(off * tall * (1 - Math.exp(-dt / 0.9)), most) / (off * tall); air.q = lerp(air.q, q, e); } return poseOf(S, air.q);
    },
  };
}
