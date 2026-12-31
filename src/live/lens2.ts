// ?film=1: the lens (shots.ts says what it is asked and answers). The places are looked for by the makers: here the sizes with
// a body, a place or a thing in them; sky2.ts has the island's. Simplest versions: a ring of places, the first test that
// they stand clear and have in sight what they are of, and a plain score.
//  Its own file and not more ways to stand in cam2.ts's Search: that one looks for ONE size of ONE body round and round and
//  follows it, and the public look 2 lives by its weights. It is used here as it is, for a figure (now, or where it will be).
import { Land, Search, aim, openView, turn, type Shot2, type World2 } from './cam2';
import { headOf } from './fleet';
import { GOOD, poseOf, skyShot, type Answer, type FilmWorld, type Go, type Lens, type Maker, type OnAir, type Shot, type Stand, type V } from './shots';

const TAU = Math.PI * 2, far = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z), dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** At least `up` over the ground and the sea there. */
const over = (W: World2, f: FilmWorld, p: V, up = 0.3): V => ({ ...p, y: Math.max(p.y, W.h(p.x, p.z) + up, f.sea(p.x, p.z) + 0.6) });
/** 0..1: the light from beside or behind the lens. a: the way from the subject to the lens. */
const light = (f: FilmWorld, a: number) => { const s = f.sun(); return s.y < 0.02 ? 0.5 : 0.5 + 0.5 * Math.cos(turn(a, Math.atan2(s.x, s.z))); };

/** One body: as it goes (cam2.ts's rig), or where it will stand and work, waited for. */
const figure: Maker = { sizes: ['figure'], *find(s, f) {
  const r = f.who(s.who); if (!r) return null; const A = s.ahead;
  if (!A) return { eye: { ...r.pos }, fov: 46, aim: () => null, score: f.sees(r.id) ? 0.6 : 0.31, ok: () => true, rig: true };
  const W = f.world(); if (!W) return null; yield;
  const y = W.h(A.x, A.z), will = { id: r.id, sp: r.sp, pos: { x: A.x, y, z: A.z }, head: A.head ?? Math.atan2(A.x - r.pos.x, A.z - r.pos.z), act: A.kind };
  const look = new Search(W, new Land(W, A.x, A.z), will, 0); while (!look.work(0.3)) yield;
  const b = look.best[0], p = b && look.place(b); if (!b || !p) return null; const to = aim(b, will, 0), up = headOf(will) * 0.55;
  return { eye: p, fov: b.fov, at: [Math.sign(to.yaw) * 0.17, 0.1], score: Math.min(1, 0.3 + b.score / 6), aim: () => { const q = f.who(r.id)?.pos; return q && far(q, will.pos) < 1.5 ? { x: q.x, y: q.y + up, z: q.z } : { x: A.x, y: y + up, z: A.z }; }, ok: () => openView(W, p, { x: A.x, y: y + headOf(will), z: A.z }) };
} };

/** The face, three quarters from before it. */
const face: Maker = { sizes: ['face'], *find(s, f) {
  const r = f.who(s.who), W = f.world(), e = r && f.eye(r.id); if (!r || !W || !e || r.wet) return null;
  const to = Math.atan2(e.dir.x, e.dir.z), was = { ...e.at }; let best: Stand | null = null;
  for (const da of [0.45, -0.45, 0.75, -0.75, 0.15, -0.15, 1, -1]) for (const [d, fov] of [[1.25, 34], [1.55, 32]]) for (const up of [0, 0.18, -0.12]) {
    yield; const a = to + da, p = over(W, f, { x: e.at.x + Math.sin(a) * d, y: e.at.y + up, z: e.at.z + Math.cos(a) * d }, 0.2);
    if (Math.abs(p.y - e.at.y) > 0.6 || !openView(W, p, e.at)) continue;
    const score = 0.5 + 0.3 * light(f, a) + 0.2 * (1 - Math.abs(Math.abs(da) - 0.45)) - Math.abs(up);
    if (!best || score > best.score) best = { eye: p, fov, score, at: [da > 0 ? 0.14 : -0.14, 0.1], aim: () => f.eye(r.id)?.at ?? null, ok: () => { const n = f.eye(r.id); return !!n && dist(n.at, was) < 0.6 && Math.cos(turn(Math.atan2(n.dir.x, n.dir.z), a)) > 0.2; } };
  }
  return best;
} };

/** The hands and what is in them. */
const hands: Maker = { sizes: ['hands'], *find(s, f) {
  const r = f.who(s.who), W = f.world(); if (!r || !W || r.wet) return null;
  const mid = (): V | null => { const a = f.hand(r.id, 'l'), b = f.hand(r.id, 'r'); return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 } : a ?? b; }, m = mid(); if (!m) return null;
  const was = { ...m }; let best: Stand | null = null;
  for (const da of [0.6, -0.6, 1, -1, 1.4, -1.4]) for (const [d, up] of [[1, 0.35], [1.2, 0.55], [1.1, 0.15]]) {
    yield; const a = (r.head ?? 0) + da, p = over(W, f, { x: m.x + Math.sin(a) * d, y: m.y + up, z: m.z + Math.cos(a) * d }, 0.25);
    // (a hand in sight: past the log and the bench, not only the point between the two)
    const seen = (['l', 'r'] as const).filter((k) => { const h = f.hand(r.id, k); return h && openView(W, p, h); }).length; if (!seen) continue;
    const score = 0.3 + 0.2 * seen + 0.2 * light(f, a); if (!best || score > best.score) best = { eye: p, fov: 34, score, aim: mid, ok: () => { const n = mid(); return !!n && dist(n, was) < 0.7; } };
  }
  return best;
} };

/** What it sees: from beside its eye, along its gaze. */
const seen: Maker = { sizes: ['seen'], *find(s, f) {
  const r = f.who(s.who), W = f.world(), e = r && f.eye(r.id), g = s.about ?? (r && f.look(r.id)); if (!r || !W || !e || !g || r.wet) return null;
  const q = { x: g.x, y: g.y, z: g.z }, L = dist(e.at, q); if (L < 1.5) return null; yield;
  const ux = (q.x - e.at.x) / L, uz = (q.z - e.at.z) / L;
  for (const k of [0.45, -0.45, 0.8, -0.8]) { yield; const p = over(W, f, { x: e.at.x + uz * k - ux * 0.2, y: e.at.y + 0.12, z: e.at.z - ux * k - uz * 0.2 });
    if (openView(W, p, q)) return { eye: p, fov: L > 12 ? 30 : 40, score: 0.7, aim: () => q, ok: () => true }; }
  return null;
} };

/** The space it will enter: from a way off, so that it comes toward us. */
const place: Maker = { sizes: ['place'], *find(s, f) {
  const W = f.world(), c = s.ahead ?? s.about; if (!W || !c) return null; const r = f.who(s.who), y = Math.max(W.h(c.x, c.z), f.sea(c.x, c.z)), q = { x: c.x, y: y + 0.7, z: c.z };
  const from = r && far(r.pos, q) > 3 ? Math.atan2(r.pos.x - q.x, r.pos.z - q.z) : null; let best: Stand | null = null;
  for (const [d, fov] of [[16, 42], [22, 31], [30, 23]]) for (let n = 0; n < 24; n++) for (const up of [1.1, 2.4, 4.5]) {
    yield; const a = n / 24 * TAU, p = over(W, f, { x: q.x + Math.sin(a) * d, y: y + up, z: q.z + Math.cos(a) * d }, 0.8); if (p.y > y + 9 || !openView(W, p, q) || !openView(W, p, { ...q, y: y + 0.25 })) continue;
    // (from beside its way, a little before it; low; the open sea behind)
    const side = from === null ? 0.5 : 1 - Math.abs(Math.abs(turn(a, from)) - 1.2) / 2, back = W.h(q.x - Math.sin(a) * 25, q.z - Math.cos(a) * 25) < 0 ? 0.15 : 0;
    const score = 0.3 + 0.3 * side + 0.2 * light(f, a) + back - 0.03 * up; if (!best || score > best.score) best = { eye: p, fov, score, aim: () => { const w = r && f.who(r.id)?.pos; const b = w && { x: w.x, y: w.y + 0.7, z: w.z }; return b && far(b, q) < 5 && openView(W, p, b) ? b : q; }, ok: () => openView(W, p, q) };
  }
  return best;
} };
export const BODIES: readonly Maker[] = [figure, face, hands, seen, place];

interface Held { shot: Shot; work: ReturnType<Maker['find']> | null; stand: Stand | null; asked: number }
export interface Lens2 extends Lens {
  /** Every frame, on the air or not: the searches go on. */ look(dt: number, budget?: number): void;
  /** Every frame it is on the air: the picture (null: the rig's, or none yet). */ step(dt: number): Shot2 | null;
  /** What it holds, for the lab. */ readonly held: ReadonlyMap<string, Held>; stand(): Stand | null;
}
export function makeLens(f: FilmWorld, makers: readonly Maker[], go: Go): Lens2 {
  const held = new Map<string, Held>(), stats = { cuts: 0, bridges: 0, searches: 0, none: 0 }; let t = 0, okT = 0, air: { shot: Shot; stand: Stand; age: number; lost: number; q: V | null } | null = null;
  const begin = (h: Held) => { const m = makers.find((q) => q.sizes.includes(h.shot.size) && (!q.mine || q.mine(h.shot))); h.work = m ? m.find(h.shot, f) : null; h.stand = null; h.asked = t; };
  return {
    stats, held, stand: () => air?.stand ?? null, on: (): OnAir | null => air,
    want(shots) {
      for (const s of shots) { const h = held.get(s.id); if (h) h.shot = s; else { const n: Held = { shot: s, work: null, stand: null, asked: t }; held.set(s.id, n); begin(n); } }
      for (const id of [...held.keys()]) if (!shots.some((s) => s.id === id)) held.delete(id);
    },
    answer(id): Answer { const h = held.get(id); return !h || h.work ? { state: 'looking' } : h.stand && h.stand.score >= GOOD ? { state: 'good', score: h.stand.score } : { state: 'none' }; },
    take(id) {
      const h = held.get(id), s = h?.stand; if (!h || h.work || !s || s.score < GOOD || !s.ok()) return false;
      const was = air?.shot; air = { shot: h.shot, stand: s, age: 0, lost: 0, q: null }; stats.cuts++;
      if (go(h.shot.who, s.eye, skyShot(h.shot) || skyShot(was))) stats.bridges++; return true;
    },
    look(dt, budget = 0.5) {
      t += dt; if ((okT -= dt) < 0) { okT = 0.5; for (const h of held.values()) if (!h.work && (h.stand ? !h.stand.ok() : t - h.asked > 3)) begin(h); if (air) air.lost = air.stand.ok() ? 0 : air.lost + 0.5; }
      const end = performance.now() + budget;
      for (const h of held.values()) while (h.work) { const n = h.work.next(); if (n.done) { h.work = null; h.stand = n.value; h.asked = t; stats.searches++; if (!n.value || n.value.score < GOOD) stats.none++; break; } if (performance.now() >= end) return; }
    },
    step(dt) {
      if (!air) return null; air.age += dt; const S = air.stand; if (S.rig) return null; const q = S.aim() ?? air.q; if (!q) return null;
      // (the head follows, softly; at a cut it is where it belongs)
      const e = air.q ? 1 - Math.exp(-dt / 0.6) : 1, a = air.q ?? q; air.q = { x: a.x + (q.x - a.x) * e, y: a.y + (q.y - a.y) * e, z: a.z + (q.z - a.z) * e }; return poseOf(S, air.q);
    },
  };
}
