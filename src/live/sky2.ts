// ?film=1: the pictures of the island, the sea and the sky (shots.ts), and when they have something to show. Not by the
// clock: by the light. When one comes is the storyteller's, who has to have a join for it.
//
//  Four ways to stand, each looked for by what would be in the picture (`Eye`: the frame in squares — sky, sea, sand, crowns,
//  how far off each lies, where the sun is and whether it is open):
//    isle    from offshore, 25–75 m up: ALL of the island, sea before it, the horizon behind
//    ridge   just over the crowns, 8–20 m over the ground: wood below, the shore, the sea to the horizon
//    beach   at eye height on the sand: the trees at one side, the open sea at the other
//    low     a man's height over the sea, off the beach: the shore and its trees against the sky
//  A wish is `sky:<light>-<way>#n`: a new number, a new look (the light has moved on, and the last places are kept away from).
//  By day four frames are KEPT, one of each way, and come round again: the same places through the seasons.
import { smooth, turn, type World2 } from './cam2';
import { inLeaves } from './fleet';
import type { FilmWorld, Maker, Sky, Stand, V, Wish } from './shots';

export type Way = 'isle' | 'ridge' | 'beach' | 'low';
const TAU = Math.PI * 2, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), rad = Math.PI / 180;
const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** 1 between a and b, 0 at `by` outside of them. */
const within = (v: number, a: number, b: number, by: number) => clamp(1 - Math.max(a - v, v - b) / by, 0, 1);

/** The sun's height (its sine) between which the colour is: from some 25 min before it is down to the end of the afterglow. */
const COLOUR: [number, number] = [-0.156, 0.11];
/** s between two of them, by day and as the light goes; never to the same second. */
const DAY_S = 260, DUSK_S = 130, NIGHT_S = 420, WHOLE_S = 2700;
const HEAD = /^sky:(\w+)-(isle|ridge|beach|low)#/;
/** Which way it is, of a picture's id. */
export const wayOf = (id: string): Way | null => (HEAD.exec(id)?.[2] as Way | undefined) ?? null;

// ---------- what has been shown, and the frames kept ----------
interface Frame { way: Way; eye: V; yaw: number; fov: number; v: number }
let onAir = ''; const lately: { way: Way; eye: V; yaw: number }[] = [], found = new Map<string, Frame>();
const KEY = 'seaglass.filmFrames';
const kept = { epoch: -1, at: {} as Partial<Record<Way, Frame>> };
function frames(f: FilmWorld) {
  const e = f.epoch?.() ?? 0; if (kept.epoch === e) return kept.at; kept.epoch = e; kept.at = {};
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v?.epoch === e) kept.at = v.at ?? {}; } catch { /* none kept */ } return kept.at;
}
function keep(f: FilmWorld, r: Frame) { const at = frames(f); if (at[r.way]) return; at[r.way] = r; try { localStorage.setItem(KEY, JSON.stringify({ epoch: kept.epoch, at })); } catch { /* for this page only */ } }

// ---------- when ----------
export function makeSky(f: FilmWorld): Sky {
  let n = 0, prev: Way | null = null, whole = 0, last = 0, began = 0, turnOf = 0; const cloud0 = { v: -1, rain: 0, at: 0, came: -1e12 };
  /** The ways to stand as the light goes, the best first. */
  const dusk = (y: number, down: boolean): Way[] => {
    const l: Way[] = down ? (y > 0.05 ? ['ridge', 'beach', 'isle'] : y > -0.02 ? ['isle', 'beach', 'low'] : y > -0.085 ? ['low', 'isle', 'beach'] : ['isle', 'ridge', 'beach'])
      : y < -0.05 ? ['isle', 'low', 'beach'] : y < 0.02 ? ['low', 'isle', 'beach'] : ['ridge', 'isle', 'beach'];
    return l;
  };
  const DAY: Way[] = ['ridge', 'isle', 'beach', 'low'];
  return {
    wishes() {
      const now = f.clockMs(), s = f.sun(), y = s.y, air = f.air?.() ?? { cloud: 0.3, rain: 0, moon: 0 }; if (!began || now < last) { began = now; last = now - DUSK_S * 1000; whole = now - WHOLE_S * 500; }
      const colour = y > COLOUR[0] && y < COLOUR[1], night = y <= COLOUR[0], down = s.x < 0;
      // (a front comes, or its rain is over: seen from high up, once)
      if (cloud0.v < 0) { cloud0.v = air.cloud; cloud0.rain = air.rain; } if ((air.rain > 0.05) !== (cloud0.rain > 0.05)) cloud0.came = now; cloud0.rain = air.rain;
      const front = now - cloud0.came < 240e3 && now - cloud0.came >= 0, since = (now - last) / 1000, gap = (colour ? DUSK_S : night ? NIGHT_S : DAY_S) * (0.8 + 0.45 * ((n * 0.618) % 1));
      if (since < (front ? 60 : gap)) return [];
      const owed = now - whole > (colour ? 700e3 : WHOLE_S * 1000), what = front ? (air.rain > 0.05 ? 'rain' : 'clear') : colour ? (down ? 'dusk' : 'dawn') : night ? (air.moon > 0.15 ? 'moon' : 'night') : 'day';
      let ways: Way[] = front ? ['ridge', 'isle'] : colour ? dusk(y, down) : night ? ['isle', 'ridge'] : [DAY[turnOf % 4], DAY[(turnOf + 1) % 4]];
      const was = prev; if (!owed && ways.length > 1) ways = [...ways.filter((w) => w !== was), ...ways.filter((w) => w === was)];
      if (owed && was !== 'isle') ways = ['isle', ...ways.filter((w) => w !== 'isle')];
      // (in real rain the whole island is a grey shape in a grey sea: seen from the shore and the crowns then)
      if (air.rain > 0.8) ways = [...new Set<Way>([...ways.filter((w) => w !== 'isle' && w !== 'low'), 'ridge', 'beach'])];
      // (under a sky all cloud the going down of the light is a quiet thing: seen, but no reason to leave anything)
      const w0 = colour ? 0.95 - 0.35 * smooth(0.7, 0.98, air.cloud) : front ? 0.8 : night ? 0.35 : 0.45, isle = colour ? f.isle?.() : null;
      return ways.slice(0, 2).map((w, i): Wish => ({ id: `sky:${what}-${w}#${n}`, size: w === 'isle' ? 'island' : 'place', weight: clamp(w0 + (owed && w === 'isle' ? 0.15 : 0) - 0.1 * i, 0, 1),
        about: isle ? { x: isle.x + s.x * 9000, y: 0, z: isle.z + s.z * 9000 } : undefined, min: w === 'isle' ? 14 : 10, max: colour ? 34 : w === 'isle' ? 28 : 20 }));
    },
    shown(id) {
      const w = wayOf(id); prev = w; last = f.clockMs(); onAir = id; n++; turnOf++; const r = found.get(id); if (w === 'isle') whole = last;
      if (r) { lately.push(r); if (lately.length > 5) lately.shift(); if (/^sky:day-/.test(id)) keep(f, r); } found.clear();
    },
  };
}

// ---------- what would be in the picture ----------
/** The ground and the crowns, read once in squares of 3 m and kept (the crowns read again every quarter of an hour: trees are felled, and grow): a few thousand frames are looked at. */
const CELL = 3, SIDE = 640; let grid: { h: Float32Array; o: Float32Array; x: number; z: number; at: number; of: unknown } | null = null;
function lay(W: World2, f: FilmWorld) {
  const I = f.isle(), now = f.clockMs(); if (!grid || grid.x !== I.x || grid.z !== I.z || grid.of !== W.h) grid = { h: new Float32Array(SIDE * SIDE).fill(NaN), o: new Float32Array(SIDE * SIDE).fill(NaN), x: I.x, z: I.z, at: now, of: W.h };
  else if (Math.abs(now - grid.at) > 9e5) { grid.at = now; grid.o.fill(NaN); }
}
const cellOf = (x: number, z: number) => { const i = Math.round((x - grid!.x) / CELL) + SIDE / 2, j = Math.round((z - grid!.z) / CELL) + SIDE / 2; return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; };
const hAt = (W: World2, x: number, z: number) => { const k = cellOf(x, z); if (k < 0) return W.h(x, z); const v = grid!.h[k]; return v === v ? v : (grid!.h[k] = W.h(x, z)); };
const oAt = (W: World2, x: number, z: number) => { if (!W.over) return -1e9; const k = cellOf(x, z); if (k < 0) return W.over(x, z); const v = grid!.o[k]; return v === v ? v : (grid!.o[k] = W.over(x, z)); };
const COLS = 17, ROWS = 11, REACH: number[] = []; for (let d = 1.5; d < 2600; d *= d < 60 ? 1.22 : 1.3) REACH.push(d);
type What = 0 | 1 | 2 | 3;   // sky, sea, sand or bare ground, crowns
/** The frame in squares, each with what fills it and how far off that is (the horizon at `v`: −1 at the foot, 1 at the head). */
class Eye {
  what = new Uint8Array(COLS * ROWS); far = new Float32Array(COLS * ROWS); near = 1e9; private see = new Uint8Array(COLS);
  look(W: World2, f: FilmWorld, e: V, yaw: number, fov: number, v: number) {
    const th = Math.tan(fov * rad / 2), pitch = -Math.atan(v * th), hs = f.sea(e.x, e.z); this.what.fill(0); this.far.fill(1e5); this.near = 1e9;
    for (let i = 0; i < COLS; i++) {
      const u = ((i + 0.5) / COLS * 2 - 1) * th * 16 / 9, a = yaw - Math.atan(u), sx = -Math.sin(a), sz = -Math.cos(a), k = Math.sqrt(1 + u * u); let row = 0;
      const tanOf = (j: number) => Math.tan(pitch + Math.atan(((j + 0.5) / ROWS * 2 - 1) * th)) / k;
      let need = tanOf(0), shut = false, water = 0;
      for (const d of REACH) {
        const x = e.x + sx * d, z = e.z + sz * d, g = d < 8 ? W.h(x, z) : hAt(W, x, z), o = g > 0.2 ? oAt(W, x, z) : -1e9, top = Math.max(g, o, hs), t = (top - e.y) / d, w: What = o > g + 0.6 && o > hs ? 3 : g > hs + 0.1 ? 2 : 1;
        if (w >= 2 && t > -0.004) shut = true; if (w === 1 && d > 300) water++;
        if (t > need && row < ROWS && w === 3) this.near = Math.min(this.near, d);
        while (row < ROWS && need <= t) { const c = row * COLS + i; this.what[c] = w; this.far[c] = d; row++; if (row < ROWS) need = tanOf(row); }
      }
      this.see[i] = +(!shut && water > 1);
      // (below the horizon and nothing met: the sea far out)
      while (row < ROWS && need < -0.0015) { const c = row * COLS + i; this.what[c] = 1; this.far[c] = 4000; row++; if (row < ROWS) need = tanOf(row); }
    }
    return this;
  }
  share(ok: (w: number, d: number, i: number, j: number) => boolean) { let n = 0; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (ok(this.what[j * COLS + i], this.far[j * COLS + i], i, j)) n++; return n / (COLS * ROWS); }
  /** Of the columns, how many see out over the sea to the horizon. */
  open() { let n = 0; for (let i = 0; i < COLS; i++) if (this.out(i)) n++; return n / COLS; }
  out(i: number) { return !!this.see[i]; }
}
/** Where on the picture's width a bearing lies (−1..1; beyond: out of it), the lens turned to `yaw`. */
const across = (yaw: number, to: number, fov: number) => { const d = turn(yaw, to); return Math.abs(d) > 1.4 ? 9 * Math.sign(d) : Math.tan(d) / (Math.tan(fov * rad / 2) * 16 / 9); };
const bearing = (x: number, z: number) => Math.atan2(-x, -z);   // (the lens's yaw toward (x, z))
/** The light for a lens turned to yaw: as it goes, the glow in the picture, by its third, open; by day from beside and a little behind. */
function lit(f: FilmWorld, yaw: number, fov: number, open: ((i: number) => boolean) | null) {
  // (by night the moon, if it is up: its path on the water; with none, any way is as good)
  const s0 = f.sun(), dark = s0.y < COLOUR[0], m = dark ? f.world()?.sun : null; if (dark && !(m && m.y > 0.05 && (f.air?.().moon ?? 0) > 0.03)) return 0.4;
  const s = m ?? s0, low = 1 - smooth(0.16, 0.36, m ? s.y * 0.6 : Math.abs(s.y)), u = across(yaw, bearing(s.x, s.z), fov);
  const third = within(Math.abs(u), 0.18, 0.5, 0.5), col = clamp(Math.floor((u + 1) / 2 * COLS), 0, COLS - 1), clear = !open || Math.abs(u) > 1 ? 1 : open(col) ? 1 : 0.35;
  const k = Math.abs(turn(yaw, bearing(-s.x, -s.z)));   // (0: the sun right behind the lens)
  return low * third * clear + (1 - low) * within(k, 0.5, 1.5, 1);
}
/** How new it is: not what was on the air lately, neither the place nor the way it looks. */
const fresh = (way: Way, e: V, yaw: number, by: number) => { let k = 1; lately.forEach((l, i) => { const w = 0.45 + 0.55 * (i + 1) / lately.length; if (l.way === way) k = Math.min(k, 1 - w * (1 - clamp(away(l.eye, e) / by, 0, 1)) * (1 - 0.4 * clamp(Math.abs(turn(l.yaw, yaw)) / 0.8, 0, 1))); }); return k; };
/** What is alive in it: those near enough to be seen, and home. */
function alive(f: FilmWorld, e: V, yaw: number, fov: number, reach: number) {
  let k = 0; const at = (p: { x: number; z: number }, r: number) => { const d = away(p, e), u = Math.abs(across(yaw, bearing(p.x - e.x, p.z - e.z), fov)); return d > 5 && u < 0.7 ? clamp(1 - d / r, 0, 1) : 0; };
  for (const r of f.list()) if (r?.pos && r.act !== 'sleep') k = Math.max(k, at(r.pos, reach)); const h = f.home(); return Math.min(1, 1.2 * k + (h ? (f.sun().y < -0.05 ? 1.3 : 0.6) * at(h, reach * 1.6) : 0));
}

// ---------- the four ways ----------
const stand = (way: Way, id: string, f: FilmWorld, e: V, yaw: number, fov: number, v: number, score: number): Stand => {
  const L = 4000, q: V = { x: e.x - Math.sin(yaw) * L, y: e.y, z: e.z - Math.cos(yaw) * L }, s0 = { ...f.sun() }; found.set(id, { way, eye: { ...e }, yaw, fov, v }); if (found.size > 12) found.delete(found.keys().next().value!);
  // (the horizon at v. Off the air, looked for again once the light has turned a good way; on it, held)
  return { eye: e, fov, score, at: [0, v], aim: () => q, ok: () => onAir === id || /-day/.test(id) || (({ x, y, z }) => x * s0.x + y * s0.y + z * s0.z > 0.996)(f.sun()) };
};
/** The coast of the island, once: what has to be in the picture for it to be whole. */
let coast: V[] = [], coastOf = '';
function* outline(W: World2, f: FilmWorld): Generator<undefined, V[]> {
  const I = f.isle(), key = `${I.x} ${I.z} ${I.r}`; if (coastOf === key) return coast; const l: V[] = [], n = 48, st = I.r * 2.2 / n, in_ = (I.half ?? 1e9) - 4;
  const on = (i: number, j: number) => { const x = I.x + (i - n / 2) * st, z = I.z + (j - n / 2) * st; return Math.abs(x) < in_ && Math.abs(z) < in_ && W.h(x, z) > 0.35; };
  for (let i = 0; i <= n; i++) { yield; for (let j = 0; j <= n; j++) if (on(i, j) && !(on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1))) l.push({ x: I.x + (i - n / 2) * st, y: 0.5, z: I.z + (j - n / 2) * st }); }
  coast = l; coastOf = key; return l;
}

/** From offshore: so far that all of it is in the picture and no further, so high that it lies as an island on the sea. */
function* isle(id: string, W: World2, f: FilmWorld): Generator<undefined, Stand | null> {
  const C = yield* outline(W, f); if (C.length < 4) return null; const s = f.sun(), low = 1 - smooth(0.16, 0.36, Math.abs(s.y)), night = s.y < COLOUR[0], home = f.home(); let best: Stand | null = null;
  const cx = (Math.min(...C.map((c) => c.x)) + Math.max(...C.map((c) => c.x))) / 2, cz = (Math.min(...C.map((c) => c.z)) + Math.max(...C.map((c) => c.z))) / 2;
  for (const fov of [30, 38]) for (let n = 0; n < 32; n++) {
    yield; const a = n / 32 * TAU, hw = Math.tan(fov * rad / 2) * 16 / 9;
    // (nearer and nearer, till it fills four fifths of the width)
    let d = 2200, yaw = 0, near = 0; for (let lo = 250, hi = 2200, i = 0; i < 9; i++) {
      d = (lo + hi) / 2; const ex = cx + Math.sin(a) * d, ez = cz + Math.cos(a) * d, b0 = bearing(cx - ex, cz - ez); let l = 9, r = -9; near = 1e9;
      for (const c of C) { const t = turn(b0, bearing(c.x - ex, c.z - ez)); if (Math.abs(t) > 1.3) { l = -9; r = 9; } l = Math.min(l, t); r = Math.max(r, t); near = Math.min(near, away(c, { x: ex, z: ez })); }
      yaw = b0 - (l + r) / 2; if (near > 130 && Math.tan((r - l) / 2) / hw < 0.8) hi = d; else lo = d; if (i === 8) d = hi; }
    const ex = cx + Math.sin(a) * d, ez = cz + Math.cos(a) * d; if (d > 2000 || W.h(ex, ez) > -0.5) continue;
    for (const up of low > 0.5 ? [24, 36, 52] : [34, 50, 72]) {   // (low enough for its wood to stand up as a wood: from high over it, it was a green mat)
      yield; const e = { x: ex, y: up, z: ez }, th = Math.tan(fov * rad / 2), v = low * (1 - 0.6 * +night) > 0.5 ? 0.04 : 0.24;
      // (the near shore's foot above the picture's, the island a band and not a line)
      const foot = v - Math.tan(Math.atan(up / Math.max(near, 60))) / th, back = v - up / (d + (d - near)) / th, deep = back - foot; if (foot < -0.86) continue;
      const mine = home ? smooth(-0.2, 0.9, Math.cos(turn(a, Math.atan2(home.x - cx, home.z - cz)))) : 0, sun = lit(f, yaw, fov, null);
      const score = 0.3 + (0.34 + 0.1 * low) * sun * (night ? 0.7 : 1) + (0.12 + (night ? 0.5 : 0.12 * (1 - low))) * mine + 0.2 * within(deep, low > 0.5 ? 0.06 : 0.12, 0.3, 0.1) + 0.1 * within(foot, -0.62, -0.3, 0.3) - 0.00008 * d, k = score * (0.55 + 0.45 * fresh('isle', e, yaw, 700));
      if (!best || k > best.score) best = stand('isle', id, f, e, yaw, fov, v, k);
    }
  }
  return best;
}

/** Whether a lens may be at p: over the ground and the sea about it (a slope beside it is a wall across half the picture; under the sand one sees the sea through the ground), in no crown, bush or wall. */
function free(W: World2, f: FilmWorld, p: V, up: number): boolean {
  if (p.y < f.sea(p.x, p.z) + 0.75) return false;
  for (const r of [0, 1.2, 3]) for (let k = 0; k < (r ? 8 : 1); k++) if (p.y < W.h(p.x + Math.cos(k * TAU / 8) * r, p.z + Math.sin(k * TAU / 8) * r) + (r > 2 ? Math.min(up, 0.7) : up)) return false;
  if (W.over && inLeaves(W, p.x, p.y, p.z)) return false; let ok = true;
  W.solids?.each(p.x, p.z, 1.4, (s) => { if (Math.hypot(s.x - p.x, s.z - p.z) < s.r + 0.9 && p.y > s.y0 - 0.3 && p.y < s.y1 + 0.5) ok = false; }); return ok;
}
/** The plants right before the lens: how much of the width they take (the crowns are in `Eye`; these stand low). */
function before(W: World2, p: V, yaw: number, fov: number, reach = 9) {
  let k = 0; const hw = Math.tan(fov * rad / 2) * 16 / 9; for (const l of W.plants?.() ?? []) for (const b of l) { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz); if (d > reach + b.r || b.y1 < p.y - d * 0.35) continue; if (d < b.r + 0.7) return 9; const u = across(yaw, bearing(dx, dz), fov), w = b.r / d / hw; if (Math.abs(u) < 1 + w) k += w; }
  // (a boulder or a wall in the middle of it)
  W.solids?.each(p.x, p.z, reach, (s) => { const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz); if ((s as { kind?: string }).kind === 'trunk' || s.r < 0.4 || d > reach || s.y1 < p.y - d * 0.3) return; const u = across(yaw, bearing(dx, dz), fov); if (Math.abs(u) < 0.7) k += 0.5 * s.r / d / hw; }); return k;
}
/** The places about, cut into `yield`s: where a stand may be tried. */
function* round(W: World2, f: FilmWorld, ok: (x: number, z: number, h: number) => boolean, want: number, from: V | null, reach: number): Generator<undefined, V[]> {
  const I = f.isle(), c = from ?? { x: I.x, y: 0, z: I.z }, l: V[] = []; let k = 0;
  for (let i = 1; i < 5200 && l.length < want; i++) { if (!(++k % 24)) yield; const r = Math.sqrt(i / 5200) * reach, a = i * 2.39996, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, h = hAt(W, x, z); if (ok(x, z, h) && l.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > (reach / 26) ** 2)) l.push({ x, y: W.h(x, z), z }); }
  return l;
}
const E = new Eye();

/** On the sand at eye height: the sea to the horizon, the wood's edge at one side, sand before it. */
function* beach(id: string, W: World2, f: FilmWorld): Generator<undefined, Stand | null> {
  const s = f.sun(), low = 1 - smooth(0.16, 0.36, Math.abs(s.y)), home = f.home(); let best: Stand | null = null;
  const at = yield* round(W, f, (x, z, h) => h > f.sea(x, z) + 0.35 && h < f.sea(x, z) + 1.9 && (!W.over || W.over(x, z) < h), 70, home, 420);
  for (const p of at) for (const up of [1.05, 1.6]) {
    const e = { x: p.x, y: p.y + up, z: p.z }; if (!free(W, f, e, 0.75)) continue; const v = low > 0.5 ? -0.16 : -0.02, fov = 46;
    for (let n = 0; n < 20; n++) {
      yield; const yaw = n / 20 * TAU; E.look(W, f, e, yaw, fov, v); if (E.near < 3.5) continue; const open = E.open(); if (open < 0.25) continue;
      const left = E.share((w, d, i) => w === 3 && i < COLS / 2) * 2, right = E.share((w, d, i) => w === 3 && i > COLS / 2) * 2, trees = (left + right) / 2, sand = E.share((w) => w === 2), sea = E.share((w) => w === 1), b = before(W, e, yaw, fov); if (b > 0.7 || trees < 0.05) continue;
      const comp = 0.22 * within(open, 0.42, 0.8, 0.3) + 0.24 * within(trees, 0.09, 0.3, 0.12) * clamp(Math.abs(left - right) / Math.max(left + right, 0.05), 0, 1) + 0.14 * within(sand, 0.08, 0.3, 0.12) + 0.1 * within(sea, 0.1, 0.32, 0.14);
      const score = 0.16 + comp + 0.24 * lit(f, yaw, fov, (i) => E.out(i)) + 0.14 * alive(f, e, yaw, fov, 45) - 0.35 * b, k = score * (0.6 + 0.4 * fresh('beach', e, yaw, 90)); if (!best || k > best.score) best = stand('beach', id, f, e, yaw, fov, v, k);
    }
  }
  return best;
}

/** How a house stands in the picture: whole, and off its middle: 1; cut by its edge: −1; not there: 0. */
function housed(f: FilmWorld, e: V, yaw: number, fov: number, v: number) {
  const h = f.home(); if (!h) return 0; const d = away(h, e), th = Math.tan(fov * rad / 2), u = across(yaw, bearing(h.x - e.x, h.z - e.z), fov), at = v + (h.y + 1.5 - e.y) / d / th, w = 4.5 / d / th; if (d > 160 || Math.abs(u) > 1 + w || at < -1 - w * 1.8) return 0;
  return Math.abs(u) > 0.96 - w || at < -0.94 + w * 1.4 ? -1 : within(d, 25, 75, 60) * within(Math.abs(u), 0.15, 0.62, 0.4);
}
/** Just over the crowns: the wood below, the shore it comes down to, and the sea. */
function* ridge(id: string, W: World2, f: FilmWorld): Generator<undefined, Stand | null> {
  const s = f.sun(), low = 1 - smooth(0.16, 0.36, Math.abs(s.y)), home = f.home(), dim = s.y < -0.05; let best: Stand | null = null;
  const at = yield* round(W, f, (x, z, h) => h > 1.2, 90, home, 420);
  for (const p of at) for (const up of [8.5, 12, 17]) {
    const e = { x: p.x, y: p.y + up, z: p.z }; let top = -1e9; for (const r of [0, 4, 9]) for (let k = 0; k < (r ? 8 : 1); k++) top = Math.max(top, oAt(W, p.x + Math.cos(k * TAU / 8) * r, p.z + Math.sin(k * TAU / 8) * r)); if (e.y < top + 1.4) continue;
    const v = low > 0.5 ? 0.02 : 0.26;
    for (const fov of [32, 42]) for (let n = 0; n < 16; n++) {
      yield; const yaw = n / 16 * TAU, house = housed(f, e, yaw, fov, v); if (house < 0) continue; E.look(W, f, e, yaw, fov, v); const open = E.open(); if (open < 0.4) continue;
      const wood = E.share((w) => w === 3), close = E.share((w, d) => w === 3 && d < 45), bare = E.share((w, d) => w === 2 && d < 140), sand = E.share((w) => w === 2), sea = E.share((w) => w === 1); let left = 0, right = 0; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (E.what[j * COLS + i] >= 2) i < COLS / 2 ? left++ : right++;
      // (the shore runs away from the lens, slantwise through the picture: more land at one side than at the other. Crowns below, and not the open ground between them: that looks like a table with little trees on it)
      const slant = within(Math.abs(left - right) / Math.max(left + right, 1), 0.2, 0.8, 0.25);
      const comp = 0.14 * within(open, 0.6, 1, 0.3) + 0.24 * within(wood, 0.22, 0.42, 0.16) + 0.08 * within(close, 0.05, 0.2, 0.1) + 0.06 * within(sand, 0.015, 0.1, 0.05) + 0.12 * within(sea, 0.12, 0.34, 0.14) + 0.12 * slant - 0.9 * Math.max(0, bare - (house ? 0.12 : 0.06));
      const score = 0.12 + comp + 0.22 * lit(f, yaw, fov, (i) => E.out(i)) + 0.08 * alive(f, e, yaw, fov, 90) + (dim ? 0.3 : 0.16) * house, k = score * (0.6 + 0.4 * fresh('ridge', e, yaw, 120)); if (!best || k > best.score) best = stand('ridge', id, f, e, yaw, fov, v, k);
    }
  }
  return best;
}

/** Off the beach, a man's height over the water: the shore and its trees, dark against the glow or lit from the side. */
function* low(id: string, W: World2, f: FilmWorld): Generator<undefined, Stand | null> {
  const s = f.sun(), low = 1 - smooth(0.16, 0.36, Math.abs(s.y)), home = f.home(); let best: Stand | null = null;
  const at = yield* round(W, f, (x, z, h) => h < f.sea(x, z) - 0.7 && [0, 1, 2, 3, 4, 5, 6, 7].some((k) => W.h(x + Math.cos(k * TAU / 8) * 60, z + Math.sin(k * TAU / 8) * 60) > 0.6), 70, home, 520);
  for (const p of at) {
    const y = f.sea(p.x, p.z), e = { x: p.x, y: y + 1.7, z: p.z }; if (!free(W, f, e, 1.2)) continue; const v = low > 0.5 ? -0.2 : -0.08;
    for (const fov of [34, 44]) for (let n = 0; n < 20; n++) {
      yield; const yaw = n / 20 * TAU; E.look(W, f, e, yaw, fov, v); const open = E.open(), trees = E.share((w) => w === 3); if (trees < 0.03) continue;
      let left = 0, right = 0; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (E.what[j * COLS + i] === 3) i < COLS / 2 ? left++ : right++;
      const comp = 0.22 * within(open, 0.25, 0.6, 0.25) + 0.24 * within(trees, 0.07, 0.24, 0.08) + 0.12 * clamp(Math.abs(left - right) / Math.max(left + right, 1), 0, 1) + 0.06 * within(E.near, 25, 90, 25);
      const score = 0.16 + comp + 0.26 * lit(f, yaw, fov, (i) => E.out(i)) + 0.12 * alive(f, e, yaw, fov, 80), k = score * (0.6 + 0.4 * fresh('low', e, yaw, 120)); if (!best || k > best.score) best = stand('low', id, f, e, yaw, fov, v, k);
    }
  }
  return best;
}
const WORTH = 0.5;
const WAYS: Record<Way, (id: string, W: World2, f: FilmWorld) => Generator<undefined, Stand | null>> = { isle, ridge, beach, low };

export const SKY: readonly Maker[] = [{ sizes: ['island', 'place'], mine: (s) => s.size === 'island' || s.id.startsWith('sky:'), *find(s, f) {
  const W = f.world(), way = wayOf(s.id) ?? 'isle'; if (!W) return null; lay(W, f);
  // (by day, one of the four kept: where it was, whatever has grown since — but not in a crown)
  const k = /^sky:day-/.test(s.id) ? frames(f)[way] : null; if (k && (way === 'isle' || free(W, f, k.eye, 0.5))) { yield; return stand(way, s.id, f, { ...k.eye }, k.yaw, k.fov, k.v, 0.7); }
  // (none at all rather than one nobody would stop for)
  const b = yield* WAYS[way](s.id, W, f); return b && b.score > WORTH ? b : null;
} }];
