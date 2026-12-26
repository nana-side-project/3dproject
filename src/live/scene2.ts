// Several at once in look 2's picture (docs/look-camera.md): those round the fire, and those about the house. Where cam2.ts looks
// for the best way to film ONE, this looks for a place from which two or three show their faces: at the fire low and close,
// across the flames from the gap between two of them; about the house with whoever is there now at one third of the
// picture and the house at the other.
//  - Only the picture: nothing of it is read by the fleet, the programme or the residents, and no chance is drawn.
//  - The place is looked for before it is wanted (`ahead`), a little each frame, and held: a shot is there to rest on. It is
//    left only when what it was chosen for is gone (the faces turned away, someone before the lens) for some seconds.
// Pure here (scripts/cam2-check.ts); main.ts says who is there and puts the camera in its place.
import { CLEAR, Land, smooth, through, turn, type Bush, type Shot2, type World2 } from './cam2';
import { headOf, inLeaves, type Solid, type Who } from './fleet';

/** One of them, as drawn: `tilt`: how far its face looks down (rad); `eye`: where its face is (a turtle's is half a metre before its middle). */
export interface Face extends Who { tilt?: number; eye?: { x: number; y: number; z: number } | null }
const eyeOf = (r: Face) => r.eye ?? { x: r.pos.x, y: r.pos.y + headOf(r) * 0.9, z: r.pos.z };
export interface Ask {
  kind: 'fire' | 'house'; who: readonly Face[];
  /** The fire, or the house's middle on the ground. */ at: { x: number; y: number; z: number };
  /** The house: how wide from its middle and how tall. */ r?: number; tall?: number;
  /** Whom the programme follows: its face counts for more. */ lead?: string;
}
export interface Seen { id: string; a: number; u: number; v: number; px: number; ok: number }
export interface View2 extends Shot2 { out: Bush[]; score: number; faces: number; seen: Seen[]; parts: Record<string, number>; d: number }

const TAU = Math.PI * 2, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Its head's height across, for how large it is in the picture (m), and how wide its body stands in another's way. */
const HEAD = 0.42, BODY = 0.36;
/** The angle between the way a face looks and the way to the lens (deg). */
export function faceAngle(p: { x: number; y: number; z: number }, r: Face): number {
  const e = eyeOf(r), x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, l = Math.hypot(x, y, z) || 1, h = r.head ?? 0, t = r.tilt ?? 0;
  return Math.acos(clamp((x * Math.sin(h) * Math.cos(t) - y * Math.sin(t) + z * Math.cos(h) * Math.cos(t)) / l, -1, 1)) * 180 / Math.PI;
}
const FIRE = { d: [2.5, 3.0, 3.6, 4.4, 5.4], up: [0.6, 0.9, 1.3], fov: [40, 47, 54], ways: 36 };
const HOUSE = { d: [4.2, 5.8, 7.8, 10.5, 13.5], up: [1.1, 1.7, 2.6], fov: [38, 46], ways: 28 };
/** Whose face the picture is for, when all else is alike; and what a picture of the house must be worth, or its own wide one is better. */
const FIRST: Record<string, number> = { dot: 1.3 }, WORTH = 2.4;
const COLS = [-0.92, -0.72, -0.5, -0.28, -0.09, 0.09, 0.28, 0.5, 0.72, 0.92], ROWS = [0.85, 0.55, 0.25, -0.05, -0.55];
const FAR: number[] = []; for (let t = 0.5; t < 120; t += t < 8 ? 0.6 : t < 24 ? 1.4 : t < 60 ? 4 : 12) FAR.push(t);

/** Looks for the best places for all of them, a few each time `work` is called. */
export class Scene2 {
  /** (house: those found that were not worth it, for the lab) */
  poor: View2[] = [];
  best: View2[] = []; done = false; kept: View2 | null = null;
  private near: Solid[] = []; private bushes: Bush[] = []; private i = 0; private n = 0; private stage = 0; private targets: { x: number; z: number }[]; private g: number;
  constructor(readonly w: World2, readonly land: Land, readonly ask: Ask, now: number, private keep: Shot2 | null = null) {
    land.fresh(now); const q = ask.at, W = ask.who, far = ask.kind === 'fire' ? 9 : 17; this.g = q.y;
    w.solids?.each(q.x, q.z, far, (s) => { this.near.push(s); }); this.bushes = land.about(q.x, q.z, far);
    // (about the fire itself; about the house: about all of them, and about each of two)
    const mid = { x: W.reduce((s, r) => s + r.pos.x, 0) / Math.max(1, W.length), z: W.reduce((s, r) => s + r.pos.z, 0) / Math.max(1, W.length) }, lead = W.find((r) => r.id === ask.lead), others = W.filter((r) => r !== lead);
    this.targets = ask.kind === 'fire' ? [{ x: q.x, z: q.z }] : [mid, ...(lead ? [lead] : []), ...others].slice(0, 3).map((r) => ('pos' in r ? { x: r.pos.x, z: r.pos.z } : r)).filter((p, i) => !i || W.length > 1);
    const L = ask.kind === 'fire' ? FIRE : HOUSE; this.all = [...W, ...(w.company ?? []).filter((o) => !W.some((r) => r.id === o.id))]; this.n = W.length ? this.targets.length * L.d.length * L.up.length * L.ways : 0; if (!W.length) this.done = true;
  }
  /** Everyone: those the picture is of where they are to be, the others where they are. */
  private all: readonly Who[] = [];
  /** The place tried as number i. */
  private at(i: number): { x: number; y: number; z: number } | null {
    const L = this.ask.kind === 'fire' ? FIRE : HOUSE, a = (i % L.ways) / L.ways * TAU; i = Math.floor(i / L.ways); const up = L.up[i % L.up.length]; i = Math.floor(i / L.up.length); const d = L.d[i % L.d.length], t = this.targets[Math.floor(i / L.d.length)];
    const x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d, g = Math.max(this.land.h(x, z), 0), y = Math.max(this.g + up, g + 0.45); return y > this.g + 4 ? null : { x, y, z };
  }
  /** Whether a lens may be there: clear of what stands, of leaves and of all of them. */
  private free(p: { x: number; y: number; z: number }) {
    for (const s of this.near) if (p.y > s.y0 - 0.2 && p.y < s.y1 + 0.2 && Math.hypot(s.x - p.x, s.z - p.z) < s.r + CLEAR) return false;
    // (a branch at the picture's edge frames it, one in the lens fills it: an arm's length and more from any leaf)
    if (this.w.over) for (const [i, j] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) if (inLeaves(this.w, p.x + i, p.y + 0.3, p.z + j) || inLeaves(this.w, p.x + i, p.y - 0.4, p.z + j)) return false;
    return !this.all.some((r) => Math.hypot(r.pos.x - p.x, r.pos.z - p.z) < 0.95);
  }
  /** What stands between the lens and a head: 0 nothing … 1 not to be seen. */
  private hid(p: { x: number; y: number; z: number }, r: Face): number {
    const { x, y, z } = eyeOf(r); for (const s of this.near) if (s.kind !== 'fire' && through(p.x, p.y, p.z, x, y, z, s, 0.5)) return 1;
    const l = Math.hypot(x - p.x, z - p.z); for (let t = 0.6; t < l - 0.5; t += 0.7) { const k = t / l, X = p.x + (x - p.x) * k, Z = p.z + (z - p.z) * k, Y = p.y + (y - p.y) * k; if (Y < this.land.h(X, Z) - 0.05) return 1; }
    for (const o of this.all) if (o.id !== r.id && through(p.x, p.y, p.z, x, y, z, { x: o.pos.x, z: o.pos.z, r: BODY, y0: o.pos.y, y1: o.pos.y + headOf(o) + 0.1 }, 0.3)) return 1;
    let k = 0; for (const o of this.ask.who) if (o.id !== r.id && through(p.x, p.y, p.z, x, r.pos.y + 0.25, z, { x: o.pos.x, z: o.pos.z, r: o.sp?.living ? 0.5 : 0.4, y0: o.pos.y, y1: o.pos.y + headOf(o) * 0.8 }, 0.3)) k += 0.3;   // (one before the other: only the head over a back)
    for (const b of this.bushes) if (through(p.x, p.y, p.z, x, y, z, b, 0.3)) k += 0.35;   // (left out of the picture: ocean/ghost.ts; not too many of them)
    const F = this.ask.at; if (this.ask.kind === 'fire' && through(p.x, p.y, p.z, x, y, z, { x: F.x, z: F.z, r: 0.2, y0: F.y, y1: F.y + 0.75 }, 0.3)) k += 0.45;   // (the flames right across it)
    return Math.min(1, k);
  }
  /** Everyone from there, and the picture turned so that they stand well in it, for each of the lenses. */
  private first(p: { x: number; y: number; z: number }, lenses: readonly number[], given?: Shot2) {
    const A = this.ask, house = A.kind === 'house', F = A.at;
    const all = A.who.map((r) => { const e = eyeOf(r), y = e.y, x = e.x - p.x, z = e.z - p.z, l = Math.hypot(x, z); return { r, e, yaw: Math.atan2(-x, -z), el: Math.atan2(y - p.y, l), l, a: faceAngle(p, r), hid: -1, y }; });
    const showing = all.filter((q) => q.a < 88 && q.l < (house ? 16 : 8)); if (!showing.length && !given) return;
    for (const q of all) q.hid = this.hid(p, q.r);
    const lean = (r: Face) => (r.id === A.lead ? 25 : 0) + (FIRST[r.id] ? 15 : 0);
    // (bushes at the lens are left out of the picture, as those before a face are: ocean/ghost.ts; the fewer the better)
    const out = this.bushes.filter((b) => (p.y > b.y0 - 1 && p.y < b.y1 + 1 && Math.hypot(b.x - p.x, b.z - p.z) < b.r + 1) || showing.some((q) => q.hid < 1 && q.a < 80 && through(p.x, p.y, p.z, q.e.x, q.e.y, q.e.z, b, 0.1))), less = 0.35 * Math.min(3, out.length);
    const best = showing.filter((q) => q.hid < 1).sort((a, b) => a.a - b.a + lean(b.r) - lean(a.r)); if (!best.length && !given) return;
    const fx = F.x - p.x, fz = F.z - p.z, fd = Math.hypot(fx, fz), fyaw = Math.atan2(-fx, -fz);
    if (house && fd < (A.r ?? 2) + 2.6) return;
    for (const fov of lenses) {
      const th = Math.tan(fov * Math.PI / 360), tw = th * 16 / 9, hw = Math.atan(tw); let yaw: number, pitch: number;
      if (given) { yaw = given.yaw; pitch = given.pitch; } else if (house) {
        // (the house at one third and they at the other; the one that shows best leads)
        const m = best[0].yaw + best.slice(1).reduce((s, q) => s + (Math.abs(turn(q.yaw, best[0].yaw)) < hw * 0.8 ? turn(q.yaw, best[0].yaw) * 0.5 : 0), 0) / Math.max(1, best.length); const apart = turn(fyaw, m); if (Math.abs(apart) > hw * 1.25) continue;
        yaw = m + apart * 0.5; pitch = Math.atan2(F.y + (A.tall ?? 4) * 0.34 - p.y, fd) * 0.5 + best[0].el * 0.5 + 0.03;
        // (its feet in the picture too, with some ground under them)
        pitch = Math.min(pitch, Math.atan2(best[0].r.pos.y - p.y, best[0].l) + Math.atan(th * 0.84));
      } else {
        // (all that show, and the fire, about the middle)
        let lo = turn(fyaw, best[0].yaw) * 0.8, hi = lo; for (const q of best) { const d = turn(q.yaw, best[0].yaw); if (Math.abs(d) < hw * 1.7) { lo = Math.min(lo, d); hi = Math.max(hi, d); } } yaw = best[0].yaw + (lo + hi) / 2;
        pitch = best.reduce((s, q) => s + q.el, 0) / best.length - fov * Math.PI / 180 * 0.07;
      }
      const cp = Math.cos(pitch), sp = Math.sin(pitch), put = (x: number, y: number, z: number) => { const X = x - p.x, Y = y - p.y, Z = z - p.z, a = X * Math.cos(yaw) - Z * Math.sin(yaw), f = -X * Math.sin(yaw) - Z * Math.cos(yaw), c = f * cp + Y * sp, u = Y * cp - f * sp; return c < 0.1 ? null : { u: a / c / tw, v: u / c / th, c }; };
      const seen: Seen[] = [], val: number[] = []; let bad = 0, big = 0;
      for (const q of all) {
        const s = put(q.e.x, q.y, q.e.z); if (!s || Math.abs(s.u) > 1.25 || Math.abs(s.v) > 1.3) { bad += s && s.c < 2.2 && Math.abs(s.u) < 1.1 ? 0.5 : 0; bad += house ? 0.12 : FIRST[q.r.id] ? 0.8 : 0.45; continue; }   // (round the fire all of them belong in it)
        const px = HEAD / s.c / th / 2, edge = Math.abs(s.u) + (q.r.id === 'kame' ? 0.4 : 0.28) / s.c / tw, inside = 1 - smooth(0.96, 1.14, edge), room = 1 - smooth(0.72, 0.92, s.v), k = (1 - smooth(45, 85, q.a)) * smooth(house ? 0.02 : 0.035, house ? 0.105 : 0.14, px) * inside * room * (1 - q.hid);
        seen.push({ id: q.r.id, a: Math.round(q.a), u: s.u, v: s.v, px, ok: k }); val.push(k * (FIRST[q.r.id] ?? 1) * (q.r.id === A.lead ? 1.35 : 1)); big = Math.max(big, px);
        if (!house && q.a > 60 && q.a < 115 && q.hid < 1 && inside > 0.3) bad -= 0.4 * (1 - smooth(95, 115, q.a)) * smooth(60, 75, q.a) * inside * room;   // (one from the side, turned in to the fire, frames it)
        const wide = q.r.id === 'kame' ? 1.8 : 1; if (q.a > 100) bad += (q.hid < 1 || wide > 1 ? 1 : 0.4) * wide * Math.min(0.9, px / 0.12) * (0.35 + 0.35 * smooth(100, 150, q.a)) * (1 - 0.5 * smooth(0.55, 1, Math.abs(s.u)));   // (a back, a turtle's the widest; one at the very edge leads the eye in)
        if (inside < 0.9 && Math.abs(s.u) < 1.12) bad += (house ? 0.35 : 0.5) * Math.min(1, px / 0.1);   // (cut by the picture's edge)
        if (px > 0.3) bad += 0.5; if (s.v < -0.62) bad += 0.5; if (house && q.hid < 1 && q.a < 88) { const f = put(q.r.pos.x, q.r.pos.y, q.r.pos.z); if (!f || f.v < -0.98) bad += 0.35; } if (px > 0.15 && q.a > 95) bad += 0.8;   // (a back right before the lens)
      }
      val.sort((a, b) => b - a); let score = val.reduce((s, v, i) => s + v * ([1.7, 1.3, 0.8, 0.5][i] ?? 0.3), 0) - bad; if (!given && val[0] < 0.15) continue;
      const part: Record<string, number> = { faces: score, bad };
      if (house) {
        // (the house: its top in the picture, no larger than half of it, behind them, not hidden by a trunk)
        const top = put(F.x, F.y + (A.tall ?? 4), F.z), low = put(F.x, F.y + 0.8, F.z); let h = -0.6; if (top && low) { const wide = (A.r ?? 2) / fd / tw; h = (1 - smooth(0.72, 1.05, Math.abs(top.u) + wide * 0.5)) * (1 - smooth(0.86, 1.05, top.v)) * smooth(0.1, 0.22, wide) * (1 - smooth(0.5, 0.75, wide)); h = h * 1.2 - 0.3; if (fd < best[0]?.l) h -= 0.25; }
        score += h; part.house = h; const u0 = seen.find((q) => q.id === best[0]?.r.id)?.u ?? 0; part.third = 0.35 * (1 - Math.min(1, Math.abs(Math.abs(u0) - 0.36) / 0.36)); score += part.third;
      } else { const f = put(F.x, F.y + 0.25, F.z), k = f && Math.abs(f.u) < 0.8 && f.v > -0.95 ? 0.6 * (1 - smooth(0.5, 0.8, Math.abs(f.u))) : -0.6; score += k; part.fire = k; }
      // (posts down the picture, a wall or a low roof across the foot of it)
      const reach = best[0]?.l ?? fd; let bar = 0, wall = 0; for (const s of this.near) if (s.kind !== 'trunk' && s.kind !== 'house' && s.kind !== 'fire') { const l = Math.hypot(s.x - p.x, s.z - p.z), y = this.g; if (l > Math.max(reach, 3) * 1.15) continue; const k = put(s.x, Math.min(s.y1, p.y), s.z); if (!k || Math.abs(k.u) > 1.08) continue; if (s.r < 0.3) bar += (s.y1 > y + 1 ? 0.45 : 0.16) * (l < 2.2 ? 2 : 1); else if (s.y1 < p.y + 0.3 && s.y1 > y + 0.5) wall += 0.16; else if (s.y1 >= p.y + 0.3) wall += 0.3; }
      part.bar = Math.min(1.6, bar) + Math.min(1.4, wall); score -= part.bar;
      score -= less; part.bushes = out.length; if (score < -1.5 && !given) continue;
      this.best.push({ x: p.x, y: p.y, z: p.z, yaw, pitch, fov, score, faces: seen.filter((q) => q.ok > 0.3).length, seen, parts: part, d: fd, out });
    }
  }
  /** What else is in it: sky to rest on, sea, a branch at one side or over the top, no bush before the lens. */
  private second(c: View2) {
    const th = Math.tan(c.fov * Math.PI / 360), tw = th * 16 / 9, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), L = this.land; let sky = 0, sea = 0, mid = 0, thing = 0, wood = 0; const side = [0, 0];
    for (const u of COLS) for (const v of ROWS) {
      const X = u * tw, Y = v * th, f = cp - Y * sp, up = sp + Y * cp, l = Math.hypot(X, f, up), ux = (X * cy - f * sy) / l, uy = up / l, uz = (-X * sy - f * cy) / l; let what = 'sky', at = 0;
      for (const t of FAR) {
        const x = c.x + ux * t, y = c.y + uy * t, z = c.z + uz * t; if (y > 26) break; const g = L.h(x, z); if (y < Math.max(0, g)) { what = g < -0.1 ? 'sea' : 'land'; break; }
        if (L.bush(x, y, z, c.out) || inLeaves(this.lit, x, y, z)) { what = 'leaf'; at = t; break; }
        if (t < 14 && this.near.some((s) => y > s.y0 && y < s.y1 && (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r)) { what = 'thing'; at = t; break; }
      }
      if (what === 'leaf' && at < 45) wood++; if (what === 'sky') sky++; else if (what === 'sea') sea++; else if (what === 'thing') { if (at < 2.4) thing++; } else if (what === 'leaf' && at < 7) { if (Math.abs(u) > 0.6 || (v > 0.5 && at > 2)) { if (v > -0.3) side[u < 0 ? 0 : 1]++; else if (at < 3) mid += 0.5; } else mid++; }
    }
    const S = [side[0] / 12, side[1] / 12], frame = Math.min(1, Math.max(S[0], S[1]) * 2) * (1 - Math.min(1, Math.min(S[0], S[1]) * 2.5)); let light = 0; const sun = this.w.sun;
    if (sun && sun.y > 0.02 && this.ask.kind === 'house') { const b = Math.cos(turn(c.yaw, Math.atan2(sun.x, sun.z))); light = 0.25 * (b > 0 ? Math.min(1, b * 1.6) : 0.5 * b); }   // (yaw looks along -z: the sun behind the lens is at the same way)
    // (by the fire no wall of wood behind them: dark, and the heaviest thing there is to draw)
    const fire = this.ask.kind === 'fire'; Object.assign(c.parts, { sky: sky / 50, sea: sea / 50, frame, mid: mid / 50, light, wood: wood / 50 }); c.score += (fire ? 1 : 0.6) * Math.min(1, sky / 50 / 0.26) - (fire ? 1.6 : 0.4) * wood / 50 + 0.6 * Math.min(1, sea / 50 / 0.06) + (this.ask.kind === 'house' ? 0.65 : 0.3) * frame + light - 3 * Math.min(0.5, mid / 50) - 2.5 * Math.min(0.5, thing / 50);
  }
  private lit = { h: (x: number, z: number) => this.land.h(x, z), over: (x: number, z: number) => this.land.over(x, z) };
  work(ms: number, clock: () => number = () => performance.now()): boolean {
    const end = clock() + ms, L = this.ask.kind === 'fire' ? FIRE : HOUSE;
    while (!this.done) {
      if (this.stage === 0) {
        if (this.keep && !this.i) { this.first(this.keep, [this.keep.fov], this.keep); this.kept = this.best.pop() ?? null; if (this.kept) this.second(this.kept); }
        for (let k = 0; k < 3 && this.i < this.n; k++) { const p = this.at(this.i++); if (p && this.free(p)) this.first(p, L.fov); }
        if (this.i >= this.n) { this.best.sort((a, b) => b.score - a.score); { const n = new Map<number, number>(), F = this.ask.at; this.best = this.best.filter((v) => { const w = Math.floor((Math.atan2(v.x - F.x, v.z - F.z) + Math.PI) / TAU * 12), k = n.get(w) ?? 0; n.set(w, k + 1); return k < 6; }).slice(0, 48); } this.stage = 1; this.i = 0; }
      } else if (this.i < this.best.length) this.second(this.best[this.i++]); else { this.best.sort((a, b) => b.score - a.score); if (this.ask.kind === 'house') { this.poor = this.best.filter((v) => v.score <= WORTH); this.best = this.best.filter((v) => v.score > WORTH); } this.done = true; }
      if (clock() >= end) break;
    }
    return this.done;
  }
}

/** Seconds a scene is held at least; a poor one given up after; and how long a place found stays good while nobody has moved. */
export const REST2 = 24, LONG = 80, POOR = 6, AGAIN = 2.5, GOOD = 15;   // (LONG: after so long another side, if it is nearly as good)
/** The camera for several: one for the fire, one for the house. */
export class Stage2 {
  now: View2 | null = null; age = 0; poor = 0; stats = { cuts: 0, why: '', searches: 0, whole: 0 };
  private air = false; private wide = 0;
  private search: Scene2 | null = null; private look = -1e9; private t = 0; private found: { t: number; v: View2 | null; where: Map<string, { x: number; z: number }> } | null = null; private land: Land | null = null; private h: World2['h'] | null = null;
  constructor(private W: () => World2 | null) {}
  private where(a: Ask) { return new Map(a.who.map((r) => [r.id, { x: r.pos.x, z: r.pos.z }])); }
  /** Whether they still stand much as they did when it was looked for. */
  private still(w: Map<string, { x: number; z: number }>, a: Ask) { return w.size === a.who.length && a.who.every((r) => { const q = w.get(r.id); return q && Math.hypot(q.x - r.pos.x, q.z - r.pos.z) < 1.2; }); }
  private on(w: World2, a: Ask) { if (!this.land || this.h !== w.h || !this.land.has(a.at.x, a.at.z)) { this.land = new Land(w, a.at.x, a.at.z); this.h = w.h; } return this.land; }
  /** All of it at once (the lab, the checks, a cut nobody could foresee). */
  best(a: Ask, all = false): View2 | null | View2[] { const w = this.W(); if (!w) return null; const s = new Scene2(w, this.on(w, a), a, this.t); s.work(1e9); return all ? (s.best.length ? s.best : s.poor) : s.best[0] ?? null; }
  /** Off the air: goes on looking, so that the cut finds its place. */
  ahead(a: Ask, dt: number, ms = 0.25) {
    this.t += dt; this.now = null; this.air = false; const w = this.W(); if (w) this.seek(w, a, ms);
  }
  /** Off the air. */
  off() { this.now = null; this.air = false; }
  private seek(w: World2, a: Ask, ms: number) {
    if (!this.search && this.t - this.look > AGAIN * 2) { this.look = this.t; this.search = new Scene2(w, this.on(w, a), a, this.t); }
    if (this.search?.work(ms)) { this.found = { t: this.t, v: this.search.best[0] ?? null, where: this.where(this.search.ask) }; this.search = null; this.stats.searches++; }
  }
  /** On the air, one frame on. talking: a line is being said (no change then but for a scene gone altogether). Null: no picture of several. */
  step(a: Ask, dt: number, talking = false, ms = 0.35): View2 | null {
    this.t += dt; this.age += dt; const w = this.W(); if (!w) return null;
    if (!this.now) {
      // (at the cut: what was found before it, or, if they have moved since, all of it at once, that one time. No picture then:
      //  the wide one stands, and the search goes on a little a frame; what it finds waits until the wide one has had its time)
      const f = this.found, ok = f && this.t - f.t < GOOD && this.still(f.where, a), at = !this.air; this.air = true; if (at) { this.wide = 0; this.search = null; } this.wide += dt;
      const v = ok ? f.v : at ? this.best(a) as View2 | null : null; if (at && !ok) { this.found = { t: this.t, v, where: this.where(a) }; this.stats.whole++; }
      if (v?.faces && (at || this.wide > REST2 / 2) && (at || !talking)) { this.take(v, 'cut'); return this.now; }
      this.seek(w, a, ms); return null;
    }
    if (!this.search && this.t - this.look > AGAIN) { this.look = this.t; this.search = new Scene2(w, this.on(w, a), a, this.t, this.now); }
    if (this.search?.work(ms)) {
      const s = this.search, k = s.kept, b = s.best[0]; this.search = null; this.stats.searches++; if (!k) return this.now;
      this.now = { ...k }; const lost = !k.faces; this.poor = lost || (b && b.score > k.score + (b.faces > k.faces ? 0.9 : 1.4)) ? this.poor + AGAIN : 0;
      if (this.poor >= POOR && b?.faces && (this.age > REST2 || (lost && this.age > REST2 / 2)) && !(talking && !lost)) this.take(b, lost ? 'faces' : 'better');
      else if (this.age > LONG && !talking && s.ask.kind === 'fire') { const way = (v: Shot2) => Math.atan2(v.x - a.at.x, v.z - a.at.z), o = s.best.find((v) => Math.abs(turn(way(v), way(k))) > 0.9 && v.faces > 1 && v.score > k.score - 1.3); if (o) this.take(o, 'long'); }
      else if (lost && !b?.faces && this.poor > POOR * 2) { this.now = null; return null; }
    }
    return this.now;
  }
  private take(v: View2, why: string) { this.now = { ...v }; this.age = 0; this.poor = 0; this.stats.cuts++; this.stats.why = why; this.look = this.t; this.search = null; }
}
