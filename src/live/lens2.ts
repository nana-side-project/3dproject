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
import { GOOD, WIDE, poseOf, skyShot, type Answer, type FilmWorld, type Go, type Lens, type Maker, type OnAir, type Shot, type Size, type Stand, type V } from './shots';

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
type What = 'sky' | 'sea' | 'land' | 'leaf' | 'thing' | 'body' | 'own';
/** One line of a picture: where in it (−1..1), what it meets, and how far off; of its own body, which part. */
export interface Ray { u: number; v: number; what: What; at: number; part?: string }
const COLS = [-0.94, -0.76, -0.58, -0.41, -0.24, -0.08, 0.08, 0.24, 0.41, 0.58, 0.76, 0.94], ROWS = [0.85, 0.45, 0.1, -0.25, -0.7];
const FAR: number[] = []; for (let t = 0.25; t < 260; t += t < 6 ? 0.35 : t < 24 ? 1 : t < 60 ? 3 : t < 120 ? 8 : 25) FAR.push(t);

/** What stands about a place, read once for one search. */
class About {
  near: Solid[] = []; bushes: Bush[] = []; others: Solid[] = []; readonly L: Land; own: Box[] = []; private lit: Ground;
  private wet: boolean;
  constructor(readonly f: FilmWorld, readonly W: World2, private c: V, readonly rad: number, readonly who?: string, readonly ghosts = true) {
    this.wet = !!f.who(who)?.wet;
    this.L = landAt(W, c.x, c.z, f.clockMs() / 1000); this.lit = { h: (x, z) => this.L.h(x, z), over: W.over ? (x, z) => this.L.over(x, z) : null };
    this.read(); this.see();
  }
  private read() {
    const { W, c, rad, f } = this; this.near = []; this.others = []; W.solids?.each(c.x, c.z, rad, (s) => { if (s.kind !== 'fire') this.near.push(s); }); this.bushes = W.water ? [] : this.L.about(c.x, c.z, rad);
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
    const q = { x: p.x, y, z: p.z }; if (!W.water && (inLeaves(this.lit, q.x, q.y, q.z) || inLeaves(this.lit, q.x, q.y + 0.4, q.z))) return null;
    // (a small plant at the lens is left out of a picture of a body, ocean/ghost.ts, but nothing thick; of a picture of a place none is)
    for (const b of this.bushes) if (y > b.y0 - room && y < b.y1 + room && Math.hypot(b.x - p.x, b.z - p.z) < b.r + (this.ghosts ? -0.1 : room)) return null;
    return q;
  }
  /** (wide: a picture of a place: its plants as they are drawn, which reach past their cylinders.)
   *  What lies between p and q: under 1 is in sight, a plant each a third; 9: not. spare: the last so many m not looked at. */
  hid(p: V, q: V, spare = 0.1, wide = 0): number {
    for (const s of this.near) if (through(p.x, p.y, p.z, q.x, q.y, q.z, s, spare)) return 9;
    for (const s of this.others) if (through(p.x, p.y, p.z, q.x, q.y, q.z, s, spare)) return 9;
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
type Lazy = V & { a: number; score: number; fov: number };

/** How each stood at a piece of work, for the next one there: the face is another way than on the way to it. */
const stood = new Map<string, number>(), spot = (r: any, k: { x: number; z: number }, kind: string) => `${r.id} ${kind} ${Math.round(k.x)} ${Math.round(k.z)}`;

/** One body: as it goes (cam2.ts's rig), or where it will stand and work, waited for. */
const figure: Maker = { sizes: ['figure'], *find(s, f) {
  const r = f.who(s.who); if (!r) return null; const A = s.ahead;
  if (!A) return { eye: { ...r.pos }, fov: 46, aim: () => null, score: f.sees(r.id) ? 0.6 : 0.31, ok: () => true, rig: true };
  const W = f.world(); if (!W) return null; yield;
  const key = spot(r, A, A.kind), y = W.h(A.x, A.z), here = () => { const q = f.who(r.id); return q && Math.hypot(q.pos.x - A.x, q.pos.z - A.z) < 0.6 && q.task?.arrived ? q : null; }, faces = () => { const e = here() && f.eye(r.id); return e ? Math.atan2(e.dir.x, e.dir.z) : null; };
  const head = faces() ?? A.head ?? stood.get(key) ?? Math.atan2(A.x - r.pos.x, A.z - r.pos.z), will = { id: r.id, sp: r.sp, pos: { x: A.x, y, z: A.z }, head, act: A.kind };
  const look = new Search(W, landAt(W, A.x, A.z, f.clockMs() / 1000), will, 0); while (!look.work(0.25)) yield;
  const up = headOf(will) * 0.55, at: V = { x: A.x, y: y + up, z: A.z }, T = new About(f, W, at, 9, r.id); let best: Stand | null = null, n = 0;
  for (const b of look.best) { const p = look.place(b); if (!p || same(f, s, p, at) || T.hid(p, { ...at, y: y + headOf(will) }) > 1) continue; if (n++ > 3) break;
    const to = aim(b, will, 0), c: Stand = { eye: p, fov: Math.min(b.fov, Math.max(20, lensFor(headOf(will) + 0.1, dist(p, at), 0.42))), at: [Math.sign(to.yaw) * 0.17, 0.1], score: 0, aim: () => at, ok: () => true }, V2 = yield* T.view(c, at, 60);
    // (what stands before the lens, and a wall or a trunk that is half of it)
    c.score = Math.min(1, 0.3 + b.score / 6) - 1.5 * share(V2, (q) => q.at < 0.6 * b.d && q.what !== 'own' && q.what !== 'land') - 0.8 * smooth(0.25, 0.55, share(V2, (q) => q.what === 'thing' && q.at < 6)) - (T.hid(p, { ...at, y: y + 0.12 }) > 1 ? 0.25 : 0); if (!best || c.score > best.score) best = c; }
  if (!best) return null; let age = 0, shut = 0, been = false; const p = best.eye, isHead = (k: Box) => HEADS.test(k.what);
  best.aim = () => { const q = f.who(r.id)?.pos; return q && far(q, will.pos) < 1.5 ? { x: q.x, y: q.y + up, z: q.z } : at; };
  best.ok = () => { const o = f.who(r.id)?.pos, away = o ? far(o, will.pos) : 99; been ||= away < 1.5; if (been && o && away > 1.5 && (away > 9 || apart(p, at, { x: o.x, y: at.y, z: o.z }) > Math.atan(Math.tan(best!.fov * Math.PI / 360) * 16 / 9) * 0.8)) return false; const h = faces();   // (it has been there and gone)
    age = h === null ? 0 : age + 0.5; if (h !== null && age > 4) { stood.set(key, h); if (stood.size > 80) stood.clear(); if (Math.cos(turn(h, way(p, at))) < -0.2) return false; } T.see();
    // (what it has set up before itself: a post, a board)
    const e = here() && f.eye(r.id); shut = e && T.self(p, e.at, isHead, 0.1) ? shut + 1 : 0; return shut < 4 && T.hid(p, { ...at, y: y + headOf(will) }) <= 1; };
  return best;
} };

/** The face, three quarters from before it and a little to a side; one that goes is gone along with. */
const face: Maker = { sizes: ['face'], *find(s, f) {
  const r = f.who(s.who), e = r && f.eye(r.id); if (!r || !e) return null; const W = worldOf(f, r, e.at.y); if (!W) return null;
  const H = HEAD[r.id] ?? 0.4, goes = going(r), up0 = e.up ?? { x: 0, y: 1, z: 0 }, back = !!r.wet && up0.y < 0.35; if (goes && !steady(r, e.dir)) return null; const flat = Math.hypot(e.dir.x, e.dir.z), to = flat > 0.3 ? Math.atan2(e.dir.x, e.dir.z) : r.head ?? 0, side = { x: Math.cos(to) * H * 0.3, z: -Math.sin(to) * H * 0.3 };
  const T = new About(f, W, e.at, 9, r.id), p0: V = { ...r.pos }, was = { ...e.at }, q = { x: e.at.x - e.dir.x * H * 0.3, y: e.at.y - e.dir.y * H * 0.3, z: e.at.z - e.dir.z * H * 0.3 }, isHead = (k: Box) => /^J(Head|Top|Eye|Dot|Neck|Antenna|Lid)/.test(k.what), C: Lazy[] = [];
  const facing = (p: V) => { const x = p.x - e.at.x, y = p.y - e.at.y, z = p.z - e.at.z; return Math.acos(clamp((x * e.dir.x + y * e.dir.y + z * e.dir.z) / (Math.hypot(x, y, z) || 1), -1, 1)) * 180 / Math.PI; };
  // (one on its way: the points it comes by next)
  const ahead: V[] = goes ? pathAhead(r, [1.2, 2.6]).map((k) => ({ x: k.x - r.pos.x, y: W.h(k.x, k.z) - r.pos.y, z: k.z - r.pos.z })) : [];
  // (one on its back in the sea: from over it, on the side of its feet, so that its crown is up in the picture, or from beside it as it lies)
  const feet = Math.atan2(-up0.x, -up0.z), W0: [number, number, number, number][] = []; if (back) for (const da of [0, 0.4, -0.4, 0.85, -0.85, 1.25, -1.25, 1.65, -1.65]) for (const d of [1.2, 1.55]) for (const el of [0.6, 0.9, 1.15, 1.4]) W0.push([feet + da, d * Math.cos(el), d * Math.sin(el), d]);
  else for (const da of goes ? [0.55, -0.55, 0.85, -0.85, 1.15, -1.15] : [0.3, -0.3, 0.55, -0.55, 0.8, -0.8, 0, 1.05, -1.05]) for (const d of [0.95, 1.2, 1.5]) for (const up of [0.03, -0.14, 0.2, -0.3, 0.42]) W0.push([to + da, d, up, d]);
  for (const [a, d, up] of W0) {
    yield; const wish = { x: e.at.x + Math.sin(a) * d, y: e.at.y + up, z: e.at.z + Math.cos(a) * d }, p = T.stand(wish, 0.18); if (!p || Math.abs(p.y - wish.y) > (W.water || r.wet ? 0.75 : 0.3) || same(f, s, p, e.at)) { no('no room'); continue; }
    const k = dist(p, e.at), on = facing(p); if (on > (back ? 48 : 62) || k > 1.85) { no('turned away'); continue; } const fov = lensFor(H, k, goes ? 0.5 : 0.6); if (fov > 38) { no('lens'); continue; }
    // (right way up: what is up for the head is up in the picture. One afloat on its back is so only from the side of its feet)
    const l = dist(p, q), n = { x: (q.x - p.x) / l, y: (q.y - p.y) / l, z: (q.z - p.z) / l }, cu = { x: -n.x * n.y, y: 1 - n.y * n.y, z: -n.z * n.y }, right = (up0.x * cu.x + up0.y * cu.y + up0.z * cu.z) / (Math.hypot(cu.x, cu.y, cu.z) || 1); if (right < 0.35) { no('upside down'); continue; }
    // (nor is what it has in hand, a beam it lifts, to be all but before its eyes)
    let h = 0, lost = 0; for (const m of [0, 1, -1]) { const g = { x: e.at.x + side.x * m, y: e.at.y, z: e.at.z + side.z * m }, v = T.hid(p, g, 0.12); if (v > 1 || T.self(p, g, isHead, 0.1) || [0.13, -0.13].some((o) => T.own.some((k) => k.what === 'thing' && hits(k, p, { ...g, y: g.y + o }, 0.1)))) lost++; else h = Math.max(h, v); } if (lost || (W.veil?.(p, e.at) ?? 0) > 0.2) { no('face hid'); continue; }
    if (ahead.some((v) => { const b = T.stand({ x: p.x + v.x, y: p.y + v.y, z: p.z + v.z }, 0.18); return !b || Math.abs(b.y - p.y - v.y) > 0.4 || T.hid(b, { x: e.at.x + v.x, y: e.at.y + v.y, z: e.at.z + v.z }) > 1; })) { no('way shut'); continue; }
    C.push({ ...p, a, fov, score: 0.42 + 0.3 * (on < 14 ? 0.75 : 1 - smooth(34, 62, on)) + 0.16 * light(f, a) - 0.25 * h - (back ? 0 : 0.3) * Math.abs(p.y - e.at.y - 0.02) - 0.4 * Math.max(0, e.at.y - p.y - 0.1) - 0.1 * smooth(1.1, 1.7, k) - (back ? 0.1 : 0.15) * (1 - smooth(0.35, 0.8, right)) });
  }
  let best: Stand | null = null;
  for (const c of few(C, 7)) {
    const eye = { x: c.x, y: c.y, z: c.z }, b: Stand = { eye, fov: c.fov, at: [room(eye, q, e.dir, 0.2), 0.06], score: c.score, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q), by = V2.filter((v) => Math.abs(v.u - b.at![0]) < 0.5 && v.v > -0.3 && v.what !== 'own');
    b.score += 0.16 * share(by, (v) => v.what === 'sky' || (v.what === 'sea' && v.at > 4)) - 0.45 * share(by, (v) => (v.what === 'thing' || v.what === 'leaf' || v.what === 'body') && v.at < 3.2) - 1.2 * share(V2, (v) => v.what !== 'own' && v.what !== 'leaf' && v.at < 0.75 * dist(eye, q)) - leafy(share(V2, (v) => v.what === 'leaf' && v.at < 0.75 * dist(eye, q))) - 0.3 * share(V2, (v) => v.what === 'thing' && v.at < 6);
    if (!best || b.score > best.score) best = b;
  }
  if (!best) return null; const B = best, a0 = way(B.eye, e.at), sit = r.wet || goes ? 1.1 : 0.55, wet = !!r.wet, sunk = !!W.water?.under; let shut = 0; const off = less(B.eye, p0);   // (it has gone on while it was looked for)
  if (goes) Object.assign(B.eye, plus(r.pos, off));
  const middle = () => { const n = f.eye(r.id); return n ? { x: n.at.x - n.dir.x * H * 0.3, y: n.at.y - n.dir.y * H * 0.3, z: n.at.z - n.dir.z * H * 0.3 } : null; }; B.aim = middle;
  if (goes) along(B, f, r, W, off);
  B.ok = () => { const n = f.eye(r.id), w = f.who(r.id); if (!n || !w || !!w.wet !== wet || (wet && ((f.sea(n.at.x, n.at.z) - n.at.y > 0.3) !== sunk || (!!n.up && n.up.y < 0.35) !== back))) return false; T.see(); if (goes) {   // (rolled over: it would be upside down)
    if (w.task?.arrived || w.talk || !w.task) return dist(n.at, B.eye) < 2 && Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), way(B.eye, n.at))) > 0.35; } else if (dist(n.at, was) > sit) return false;
    return (back ? (n.dir.x * (B.eye.x - n.at.x) + n.dir.y * (B.eye.y - n.at.y) + n.dir.z * (B.eye.z - n.at.z)) / dist(B.eye, n.at) > 0.5 : Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), goes ? way(B.eye, n.at) : a0)) > 0.3) && T.hid(B.eye, n.at, 0.12) <= 1 && (!goes || !!T.stand(B.eye, 0.1)) && (shut = T.self(B.eye, n.at, isHead, 0.1) ? shut + 1 : 0) < 2; };
  return B;
} };
const plus = (a: V, b: V): V => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), less = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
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
  const goes = going(r), e = f.eye(r.id); if (goes && !(e && steady(r, e.dir))) return null;
  /** The middle of the work: between the hands; with one raised (a hammer), by the lower, where it comes down; and what of a thing is near. */
  const middle = (): V | null => { const a = one('l'), b = one('r'); if (!a && !b) return null; const lo = !a || !b ? a ?? b! : a.y < b.y ? a : b, m = a && b ? lerp(mid(a, b), lo, smooth(0.08, 0.3, Math.abs(a.y - b.y)) * 0.8) : lo; const g = stuff().map((k) => k.c).filter((k) => dist(k, lo) < 0.45); return g.length ? lerp(m, g.reduce((x, y) => (dist(x, lo) < dist(y, lo) ? x : y)), 0.3) : m; };
  const m = middle(); if (!m) return null; const small = r.id === 'rakko' || r.id === 'kame', wide = small ? 0.4 : 0.52, was = { ...m }, C: (Lazy & { n: number })[] = [], back = !!r.wet && !!e?.up && e.up.y < 0.35, h0 = back ? Math.atan2(-e!.up!.x, -e!.up!.z) : f.boxes && T.own.length ? (e ? Math.atan2(e.dir.x, e.dir.z) : r.head ?? 0) : r.head ?? 0;
  const notHand = (k: Box) => /^J(Hand|Paw|Foot[FLR]|Foot$|Fore|ShinF|Elbow|Wrist)/.test(k.what) || (r.id === 'kame' && /Head|Eye/.test(k.what));
  const show = (p: V) => { let n = 0; for (const k of ['l', 'r'] as const) { const h = one(k); if (h && T.hid(p, h, 0.18) <= 0.7 && !T.self(p, h, notHand)) n++; } return n; };
  // (one on its way goes on while it is looked for: the places are kept by where it is, and it is read anew for each)
  const p0: V = { ...r.pos }, m0 = { ...m }, on = () => { if (goes) { T.see(); Object.assign(m, middle() ?? plus(m0, less(r.pos, p0))); } return goes ? less(r.pos, p0) : { x: 0, y: 0, z: 0 }; };
  for (const da of back ? [0, 0.4, -0.4, 0.9, -0.9] : goes ? [0.5, -0.5, 0.9, -0.9] : [0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 0.1, 1.75, -1.75]) for (const d of [0.8, 1.05, 1.35]) for (const up of back ? [0.7, 1, 1.25] : [0.3, 0.1, 0.55, 0.8, 1.05]) {
    yield; const sh = on(), a = h0 + da, wish = { x: m.x + Math.sin(a) * d * Math.cos(up), y: m.y + d * Math.sin(up), z: m.z + Math.cos(a) * d * Math.cos(up) }, p = T.stand(wish, 0.16); if (!p || Math.abs(p.y - wish.y) > (W.water || r.wet ? 0.6 : 0.2) || same(f, s, p, m)) { no('no room'); continue; }
    const n = show(p); if (!n || T.own.some((k) => k.what !== 'thing' && dist(k.c, p) < 0.45)) { no(n ? 'at its body' : 'hands hid'); continue; } const k = dist(p, m), fov = clamp(lensFor(wide, k, 1), 22, 40);
    C.push({ ...less(p, sh), a, fov, n, score: 0.2 + 0.2 * n + 0.14 * light(f, a) - (back ? 0 : 0.15) * Math.abs(up - 0.35) - 0.05 * Math.abs(da) });
  }
  // (hands are never still: the best few are asked again for a second or so, and those that see them all along are kept)
  const L = few(C, 9), M = { ...m }; let poses = 1; if (L.length) for (let k = 0; k < 4; k++) { for (let i = 0; i < 12; i++) yield 'wait'; const n = middle(); if (!n || (!goes && dist(n, m) > 0.6)) return null; if (goes) break; poses++; M.x += n.x; M.y += n.y; M.z += n.z; T.see(); for (const c of L) c.score += 0.08 * (show(c) - c.n) - (T.own.some((q) => q.what !== 'thing' && dist(q.c, c) < 0.4) ? 0.5 : 0); }
  if (!goes) { m.x = M.x / poses; m.y = M.y / poses; m.z = M.z / poses; } Object.assign(was, m);
  let best: Stand | null = null, off: V = p0;
  for (const c of L) {
    const eye = plus(c, on()), b: Stand = { eye, fov: c.fov, at: [0, 0.02], score: c.score, aim: () => m, ok: () => true }; let V2 = yield* T.view(b, m, 30); const heads = (l: readonly Ray[]) => share(l, (v) => HEADS.test(v.part ?? ''));
    // (its face looks in from above: the hands are held higher in the picture, and it is out of it)
    if (heads(V2) > 0.08 && r.id !== 'kame') { const h0 = heads(V2); b.at = [0, 0.38]; const V3 = yield* T.view(b, m, 30); if (heads(V3) < h0) V2 = V3; else b.at = [0, 0.02]; }
    // (its own belly or head is not to be the picture; nor the back of what it carries; the thing it works on belongs in it)
    const D = dist(eye, m), bulk = share(V2, (v) => BULK.test(v.part ?? '')), head = heads(V2), seen = stuff().some((k) => dist(k.c, m) < 0.6 && !T.self(eye, k.c, (q) => q === k || notHand(q), 0.05));
    b.score += (seen ? 0.12 : stuff().length ? -0.3 : small && !back ? -0.5 : -0.1) - 0.7 * smooth(0.3, 0.65, bulk) - 1.3 * smooth(0.06, 0.3, r.id === 'kame' ? 0 : head) - 1.4 * share(V2, (v) => v.what !== 'own' && v.what !== 'land' && v.what !== 'leaf' && v.at < 0.7 * D) - leafy(share(V2, (v) => v.what === 'leaf' && v.at < 0.7 * D)) - 0.6 * share(V2, (v) => v.what === 'land' && v.at < 0.45 * D);
    if (!best || b.score > best.score) { best = b; off = less(c, p0); }
  }
  if (!best) return null; const B = best; if (goes) Object.assign(B.eye, plus(r.pos, off)); let gone = 0, bare = 0; const held = stuff().some((k) => dist(k.c, m) < 0.6); B.aim = middle; if (goes) along(B, f, r, W, off);
  // (its head has come down over them, between them and the lens)
  const bowed = (n: V) => { const h = r.id !== 'kame' && !back ? f.eye(r.id) : null; return !!h && dist(B.eye, h.at) < dist(B.eye, n) + 0.1 && apart(B.eye, n, h.at) < 0.2; };
  B.ok = () => { const n = middle(); if (!n || (goes ? !!f.who(r.id)?.task?.arrived : dist(n, was) > 0.5)) return false; T.see(); gone = show(B.eye) && !bowed(n) ? 0 : gone + 1;
    // (what they had is laid down or set: the hands alone are no picture; and it is not seen from behind)
    bare = held && !stuff().some((k) => dist(k.c, n) < 0.7) ? bare + 1 : 0; const h = !back && f.eye(r.id); return gone < 3 && bare < 2 && (!h || Math.cos(turn(Math.atan2(h.dir.x, h.dir.z), way(B.eye, n))) > (goes ? 0.15 : -0.1)); }; return B;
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
  if (!g) return null; const q = g, L = dist(e.at, q); if (L < 0.25 || L > 90) return null; const thing = !!s.about || (!!r.task && far(q, r.task) < 1.6 && /pick|dig/.test(r.task.act ?? '')) || f.list().some((o) => o.id !== r.id && far(o.pos, q) < 1); yield;
  const l = far(q, e.at) || 1e-3, ux = l < 0.05 ? Math.sin(r.head ?? 0) : (q.x - e.at.x) / l, uz = l < 0.05 ? Math.cos(r.head ?? 0) : (q.z - e.at.z) / l, near = L < 2.5; let best: Stand | null = null;
  for (const k of [0.34, -0.34, 0.55, -0.55, 0.85, -0.85]) for (const up of near ? [0.12, 0.35, 0.55] : [0.08, 0.3, 0.6]) {
    yield; const p = T.stand({ x: e.at.x - uz * k + ux * (near ? 0.08 : 0.24), y: e.at.y + up, z: e.at.z + ux * k + uz * (near ? 0.08 : 0.24) }, 0.25, 0.4); if (!p || Math.abs(p.y - e.at.y - up) > 0.5 || T.hid(p, q, near ? 0.2 : 0.8) > 0.5) { no(p ? 'hid' : 'no room'); continue; }
    const D = dist(p, q), b: Stand = { eye: p, fov: near ? clamp(lensFor(0.9, D, 1), 26, 46) : D > 25 ? 22 : D > 10 ? 28 : 36, at: [0, near ? 0 : 0.05], score: 0, aim: () => q, ok: () => true }, V2 = yield* T.view(b, q); const own = share(V2, mine);
    // (bare ground is nothing to look at, but for the thing it is said to look at, is to pick up, or has in hand)
    if (own > 0.12) { no('itself in it'); continue; } if (share(V2, (v) => v.what === 'sky') > 0.93) { no('empty sky'); continue; } if (!thing && !V2.some((v) => /^thing/.test(v.part ?? '')) && share(V2.filter((v) => Math.abs(v.u) < 0.6 && v.v < 0.8), (v) => v.what === 'land') > 0.9) { no('bare ground'); continue; } b.score = 0.72 - 2 * own - 0.12 * Math.abs(k) - 0.1 * up - 1.3 * share(V2, (v) => v.what !== 'own' && v.what !== 'land' && v.at < Math.min(3, 0.55 * D)) - 0.5 * share(V2, (v) => v.what === 'land' && v.at < 0.3 * D && v.v > -0.5); if (!best || b.score > best.score) best = b;
  }
  // (one on its way would walk into it: it is gone along with)
  if (!best) return null; const B = best, p = B.eye, goes = going(r); if (goes && !steady(r, e.dir)) return null; if (goes) { const off = less(p, p0); Object.assign(p, plus(r.pos, off)); along(B, f, r, W, off, false); }
  B.ok = () => { T.see(); const w = Math.atan2(q.x - p.x, q.z - p.z); return dist(p, q) > 0.4 && T.hid(p, q, near ? 0.2 : 0.8) <= 0.5 && !T.own.some((k) => { const d = dist(k.c, p); return !(work && /^J(Hand|Fore)|^thing/.test(k.what)) && d < 4 && d > 0.05 && Math.cos(turn(Math.atan2(k.c.x - p.x, k.c.z - p.z), w)) > Math.cos(B.fov * Math.PI / 360 * 1.5); }); }; return B;
} };

/** A way as far as q, if q is on it. */
function upTo(P: [number, number][], q: V): [number, number][] {
  for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = dx * dx + dz * dz || 1, k = clamp(((q.x - ax) * dx + (q.z - az) * dz) / l, 0, 1); if (Math.hypot(ax + dx * k - q.x, az + dz * k - q.z) < 0.5) return [...P.slice(0, i), [q.x, q.z]]; } return P;
}
/** The space it will enter: from a way off, so that a small figure comes into it and is read against sand, sea or sky. On open
 *  ground from further, with a long lens. */
const place: Maker = { sizes: ['place'], *find(s, f) {
  const W = f.world(), c = s.ahead ?? s.about; if (!W || !c) return null; const r = f.who(s.who), sea = f.sea(c.x, c.z), g = W.h(c.x, c.z), y = Math.max(g, r?.wet ? sea : g), small = r?.id === 'rakko' || r?.id === 'kame', tall = small ? 0.65 : 1.15, q = { x: c.x, y: y + tall * 0.55, z: c.z };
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

interface Held { shot: Shot; work: ReturnType<Maker['find']> | null; stand: Stand | null; asked: number }
export interface Lens2 extends Lens {
  /** Every frame, on the air or not: the searches go on. */ look(dt: number, budget?: number): void;
  /** Every frame it is on the air: the picture (null: the rig's, or none yet). */ step(dt: number): Shot2 | null;
  /** What it holds, for the lab. */ readonly held: ReadonlyMap<string, Held>; readonly cost: typeof cost; stand(): Stand | null;
}
/** How far the subject may stray from where it is held before the lens moves after it (share of the picture's height), and how fast it then turns (rad/s). */
const REST: Partial<Record<Size, number>> = { face: 0.07, hands: 0.1, figure: 0.06, place: 0.1 }, SLOW = 0.052;
export function makeLens(world: FilmWorld, makers: readonly Maker[], go: Go): Lens2 {
  const held = new Map<string, Held>(), stats = { cuts: 0, far: 0, searches: 0, none: 0 }; let t = 0, okT = 0, air: { shot: Shot; stand: Stand; age: number; lost: number; q: V | null; moves: boolean } | null = null;
  const f: FilmWorld = Object.create(world, { airing: { value: () => (air ? { size: air.shot.size, who: air.shot.who, eye: world.lens() } : null) } });
  const begin = (h: Held) => { const m = makers.find((q) => q.sizes.includes(h.shot.size) && (!q.mine || q.mine(h.shot))); h.work = m ? m.find(h.shot, f) : null; h.stand = null; h.asked = t; };
  /** Found while another picture was on the air, and now too like the one that is. */
  const like = (h: Held) => !!h.stand && !h.stand.rig && !!air && air.shot.id !== h.shot.id && (h.shot.size === 'place' || h.shot.size === 'figure' || h.shot.size === 'face' || h.shot.size === 'hands') && (() => { const q = h.stand!.aim(); return !!q && same(f, h.shot, h.stand!.eye, q, 0.52); })();
  return {
    stats, held, cost, stand: () => air?.stand ?? null, on: (): OnAir | null => air,
    want(shots) {
      // (held in the order asked: the likeliest is looked for first)
      const was = new Map(held); held.clear();
      for (const s of shots) { if (held.has(s.id)) continue; const h = was.get(s.id); if (h) { h.shot = s; held.set(s.id, h); } else { const n: Held = { shot: s, work: null, stand: null, asked: t }; held.set(s.id, n); begin(n); } }
    },
    answer(id): Answer { const h = held.get(id); return !h || h.work ? { state: 'looking' } : h.stand && h.stand.score >= GOOD ? { state: 'good', score: h.stand.score } : { state: 'none' }; },
    take(id) {
      const h = held.get(id), s = h?.stand; if (!h || h.work || !s || s.score < GOOD || !s.ok()) return false; if (like(h)) { begin(h); return false; }
      const was = air?.shot; air = { shot: h.shot, stand: s, age: 0, lost: 0, q: null, moves: false }; stats.cuts++;
      if (go(h.shot.who, s.eye) && !skyShot(h.shot) && !skyShot(was)) stats.far++; return true;
    },
    look(dt, budget = 0.5) {
      // (what is held of one on its way goes along with it, off the air as on it)
      t += dt; for (const h of held.values()) if (h.stand && h.stand !== air?.stand) h.stand.move?.(dt);
      if ((okT -= dt) < 0) { okT = 0.5; for (const h of held.values()) if (!h.work && h.stand !== air?.stand && (h.stand ? !h.stand.ok() || like(h) : t - h.asked > 3)) begin(h); if (air) air.lost = air.stand.ok() ? 0 : air.lost + 0.5; }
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
