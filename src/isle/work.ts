// The deeds that take time: dig, tread in, snap, cut, point, tie, undo; and push, lie, up (world-build.md 5.1, 5.2). What is done so far sits on
// the thing (a hole's depth, a cut's share, a joint's tightness), so whoever walks off leaves it half done, and anyone may go on with it.
// A cut shares out whole milligrams: piece + offcut + chips = before.
import type { Act, ActorId, Answer, End, Hole, Joint, Piece, Pose, V3 } from './types';
import { no, type Core, type Deed } from './core';
import { layFree, litres, sandOf, type Of } from './hands';
import { HOLE, PIECES, SAW, SECONDS, SHORT, SNAP, SOFT, STRUCTURE, TIE } from './limits';
import { add, at3, between, endOf, half, lying, mm, on, poseOf, unit, wayOf } from './turns';
import { crook } from './shape';
import { touching } from './touch';
import { spin, turn } from './vec';
import { areaAt, kg, shares, thick, thickAt, volume } from './stuff';

const body = (w: Core, who: ActorId) => w.isle.bodies[who], fine = (v: number) => Math.round(v * 1e6) / 1e6;
const room = (w: Core, n: number) => Object.keys(w.isle.pieces).length + n <= PIECES;

/* ---------- sand ---------- */
const holeAt = (w: Core, p: V3, r: number): Hole | null => { let got: Hole | null = null, d = r; for (const h of Object.values(w.isle.holes)) { const e = Math.hypot(h.p[0] - p[0], h.p[2] - p[2]); if (e < d) { d = e; got = h; } } return got; };
const inHole = (w: Core, h: Hole) => Object.values(w.isle.joints).filter((j) => j.b === h.id);
const dig: Deed<Of<'dig'>> = {
  may(w, who, a) {
    const b = body(w, who), [x, , z] = a.at, h = w.land.h(x, z), d = w.far(b, [x, h, z]); if (!w.free(b)) return no('hands-full'); if (d > 0) return no('out-of-reach', d);
    if (w.land.water(x, z) > 0) return no('not-dry-land'); if (w.land.soft(x, z) < SOFT || w.land.blocks(x, z, HOLE.r, h - HOLE.most, h, 0)) return no('too-hard-here');
    const o = holeAt(w, a.at, HOLE.r), deep = Math.min(HOLE.most, a.deep); if (!o && holeAt(w, a.at, 2 * HOLE.r)) return no('no-room'); if (o && inHole(w, o).length) return no('no-room');
    const left = deep - (o?.deep ?? 0); return left < 1e-4 ? no(o ? 'full' : 'too-short') : { ok: true, took: mm(litres(left) / HOLE.litres / b.spec.dig), ...(o ? { id: o.id } : {}) };
  },
  work(w, who, a, part) {
    const deep = Math.min(HOLE.most, a.deep); let h = holeAt(w, a.at, HOLE.r); if (h && inHole(w, h).length) return true;
    if (!h) { const id = w.fresh('h'); h = w.isle.holes[id] = { id, p: at3([a.at[0], w.land.h(a.at[0], a.at[2]), a.at[2]]), r: HOLE.r, deep: 0, loose: 0 }; }
    h.deep = fine(h.deep + Math.max(0, deep - h.deep) * part); h.loose = sandOf(h.deep, h.r); return h.deep >= deep - 1e-6;
  },
};
const pack: Deed<Of<'pack'>> = {
  may(w, who, a) {
    const b = body(w, who), h = w.hole(a.hole); if (!h) return no('gone'); const d = w.far(b, h.p); if (!w.free(b)) return no('hands-full'); if (d > 0) return no('out-of-reach', d); if (!h.loose) return no('full');
    return { ok: true, took: mm(SECONDS.pack / b.spec.dig * h.loose / sandOf(h.deep, h.r)), id: h.id };
  },
  work(w, _who, a, part) {
    const h = w.hole(a.hole)!, all = sandOf(h.deep, h.r), l = inHole(w, h), t = fine(1 - h.loose / all * (1 - part)), end = t > 1 - 1e-5;
    h.loose = end ? 0 : Math.round(all * (1 - t)); for (const j of l) j.tight = end ? 1 : t; if (!end) return false;
    for (const j of l) w.stir(j.a); if (!l.length) delete w.isle.holes[h.id]; return true;   // (nothing stands in it: it is filled in)
  },
};

/* ---------- wood ---------- */
/** The best edge this hand can get at, cm2 a second. */
function edge(w: Core, who: ActorId) { const b = body(w, who); let e = 0; for (const x of w.pieces()) if (x.edge && x.edge > e && (x.at.by === undefined || x.at.by === who) && w.farOf(b, x) <= 0) e = x.edge; return e; }
/** May it be worked at x? The hands may hold the thing itself, the edge, or something set. */
function workable(w: Core, who: ActorId, id: string, at: number): { x: Piece } | (Answer & { ok: false }) {
  const b = body(w, who), g = w.get(who, id); if ('ok' in g) return g; const h = w.held(b); if (!w.free(b, id) && !h?.edge) return no('hands-full'); if (b.drags) return no('hands-full');
  const { x } = g, d = w.far(b, on(x.at.pose, at)); return x.shape !== 'rod' ? no('too-thick') : d > 0 && x.at.on !== 'held' ? no('out-of-reach', d) : g;
}
const inside = (x: Piece, at: number) => Math.abs(at) <= x.len / 2 - SHORT;
/** x becomes two at `at`, with this much of it lost between them. The longer keeps its name; what is not in the hand stays where it was. */
function split(w: Core, who: ActorId, x: Piece, at: number, end: End, wide: number) {
  const A = x.len / 2, keep = at >= 0 ? 0 : 1, was = { ...x }, pose = x.at.pose, L0 = at + A - wide / 2, L1 = A - at - wide / 2, d = thickAt(x, at), v = [volume(L0, x.d0, d), volume(L1, d, x.d1), wide ? Math.max(volume(wide, d, d), volume(x.len, x.d0, x.d1) * SAW.share) : 0];
  const [m0, m1, chips] = shares(x.mg, v), [w0, w1, wc] = shares(x.water, v), root = x.id.startsWith('n') ? x.from : x.id, id = w.fresh('n'), from = root, half0 = { mg: m0, water: w0, len: mm(L0), d1: fine(d), bend: fine(x.bend * L0 / was.len), ends: [x.ends[0], end] as const }, half1 = { mg: m1, water: w1, len: mm(L1), d0: fine(d), bend: fine(x.bend * L1 / was.len), ends: [end, x.ends[1]] as const };
  // (each half runs from its old end to where its crook was there: a bent stick cut in two is two sticks at an angle)
  const z = crook(x, at), part = (e: number): Pose => { const a = e * A, t = Math.atan2(z, Math.abs(at - a)) * -e, m = (at + e * wide / 2 + a) / 2; return poseOf({ p: add(pose.p, turn(pose.q, [m, 0, z / 2])), q: spin(pose.q, turn(pose.q, [0, -t, 0])) }); }, q0 = part(-1), q1 = part(1); delete x.cut; delete x.fell; w.took(x);
  const other: Piece = { ...x, ...(keep ? half0 : half1), id, from, made: who, seed: x.seed + 1, at: { on: 'work', pose: keep ? q0 : q1 } };
  Object.assign(x, keep ? half1 : half0, { made: who }); x.at = { ...x.at, pose: keep ? q1 : q0 }; w.isle.pieces[id] = other;
  const u = wayOf(pose); for (const j of w.jointsOf(x.id)) { const s = (j.p[0] - pose.p[0]) * u[0] + (j.p[1] - pose.p[1]) * u[1] + (j.p[2] - pose.p[2]) * u[2]; if (j.kind !== 'hand' && (s > at) === (keep === 0)) { if (j.a === x.id) j.a = id; else j.b = id; } }
  w.stir(x.id, id); if (!w.jointsOf(id).length && (x.at.on === 'held' || was.at.on === 'ground' || was.at.on === 'afloat')) { const q = other.at.pose, v = wayOf(q); layFree(w, other, lying(w.land, other, q.p[0], q.p[2], Math.atan2(-v[2], v[0]))); w.stirred.delete(id); }
  if (chips + wc > 0) litter(w, x, chips, wc, on(pose, at)); return other;
}
/** Chips and ends of cord: one small heap on the ground, of the same stuff. */
function litter(w: Core, x: Piece, mg: number, water: number, p: V3) {
  const near = w.pieces().find((y) => y.shape === 'litter' && y.stuff === x.stuff && Math.hypot(y.at.pose.p[0] - p[0], y.at.pose.p[2] - p[2]) < 0.4); if (near) { near.mg += mg; near.water += water; return; }
  const id = w.fresh('n'); w.isle.pieces[id] = { id, stuff: x.stuff, shape: 'litter', mg, water, len: 0.15, d0: 0.12, d1: 0.01, bend: 0, ends: ['raw', 'raw'], seed: x.seed, from: x.id.startsWith('n') ? x.from : x.id, at: { on: 'ground', pose: { p: at3([p[0], w.land.h(p[0], p[2]) + 0.005, p[2]]), q: [0, 0, 0, 1] } } };
}
const snap: Deed<Of<'snap'>> = {
  may(w, who, a) { const g = workable(w, who, a.id, a.x); if ('ok' in g) return g; const d = thickAt(g.x, a.x); return !inside(g.x, a.x) ? no('too-short') : d > SNAP ? no('too-thick', d - SNAP) : !room(w, 2) ? no('full') : { ok: true, took: mm(SECONDS.snap / body(w, who).spec.fine), id: a.id }; },
  done(w, who, a) { const x = w.piece(a.id)!, p = on(x.at.pose, a.x); split(w, who, x, a.x, 'broken', 0); w.tell('snapped', [x.id], p, who); },
};
/** The share of a cut that is there already, if it was begun within 3 cm of there. */
const begun = (x: Piece, at: number) => (x.cut && Math.abs(x.cut.x - at) < 0.03 ? x.cut : null);
const cutting = (w: Core, who: ActorId, x: Piece, at: number, part: number): number => areaAt(x, at) * part / (edge(w, who) * body(w, who).spec.cut) * (1 - (begun(x, at)?.done ?? 0));
/** One more stroke: true when it is through. The edge must still be at hand. */
function stroke(w: Core, who: ActorId, x: Piece, at: number, part: number) { if (!begun(x, at)) x.cut = { x: mm(at), done: 0 }; x.cut!.done = fine(x.cut!.done + (1 - x.cut!.done) * part); return x.cut!.done >= 1 - 1e-5; }
const cut: Deed<Of<'cut'>> = {
  may(w, who, a) { const g = workable(w, who, a.id, a.x); return 'ok' in g ? g : !inside(g.x, a.x) ? no('too-short') : !edge(w, who) ? no('needs-edge') : !room(w, 2) ? no('full') : { ok: true, took: mm(cutting(w, who, g.x, a.x, 1)), id: a.id }; },
  work(w, who, a, part) { const x = w.piece(a.id)!; if (!stroke(w, who, x, a.x, part)) return false; split(w, who, x, x.cut!.x, 'cut', SAW.wide); return true; },
};
const tip = (x: Piece, end: 0 | 1) => (end ? 1 : -1) * (x.len / 2), POINTED = 0.5;
const point: Deed<Of<'point'>> = {
  may(w, who, a) {
    const p = w.piece(a.id), g = workable(w, who, a.id, p ? tip(p, a.end) : 0); if ('ok' in g) return g; if (g.x.ends[a.end] === 'point') return no('full'); if (w.jointsOf(a.id).some((j) => j.kind === 'earth' && j.a === a.id)) return no('tied');
    return !edge(w, who) ? no('needs-edge') : !room(w, 1) ? no('full') : { ok: true, took: mm(cutting(w, who, g.x, tip(g.x, a.end), POINTED)), id: a.id };
  },
  work(w, who, a, part) {
    const x = w.piece(a.id)!, s = tip(x, a.end); if (!stroke(w, who, x, s, part)) return false;
    // (a tip two thicknesses long: two thirds of that much wood go)
    const d = thickAt(x, s), [chips, mg] = shares(x.mg, [volume(Math.min(2 * d, x.len / 2), d, d) * 2 / 3, volume(x.len, x.d0, x.d1)]), [wc, water] = shares(x.water, [chips, mg]); x.mg = mg; x.water = water; x.made = who; delete x.cut; x.ends = a.end ? [x.ends[0], 'point'] : ['point', x.ends[1]];
    litter(w, x, chips, wc, endOf(x, a.end)); w.stir(x.id); return true;
  },
};

/* ---------- cord ---------- */
const cordOf = (w: Core, who: ActorId) => { const b = body(w, who); return w.pieces().filter((x) => x.shape === 'cord' && !w.tying(x.id) && x.len >= TIE.least && (x.at.by === undefined || x.at.by === who) && w.farOf(b, x) <= 0).sort((p, q) => q.len - p.len)[0] ?? null; };
const tieOf = (w: Core, a: string, b: string) => w.jointsOf(a).find((j) => j.kind === 'tie' && (j.a === b || j.b === b));
/** Where the two truly meet, or are a cord's thickness or two apart. */
const cross = (a: Piece, b: Piece): { p: V3; n: V3 } | null => { const t = touching(a, b, TIE.gap); if (t) return t; const c = between(a, b); return c.gap < 0 ? { p: c.b, n: c.n } : null; };
const tie: Deed<Of<'tie'>> = {
  stands: (w, a) => !!tieOf(w, a.a, a.b),
  may(w, who, a) {
    const b = body(w, who), g = w.piece(a.a), h = w.piece(a.b); if (!g || !h) return no('gone'); const x = w.held(b); if (x && x.at.on !== 'set' && x.shape !== 'cord') return no('hands-full');
    if (g === h || !half(g) || !half(h)) return no('touches-nothing'); if (g.at.on === 'held' || h.at.on === 'held') return no((g.at.on === 'held' ? g : h).at.by === who ? 'hands-full' : 'others-hand');
    const t = tieOf(w, a.a, a.b), p = t?.p ?? cross(g, h)?.p; if (!p) return no('touches-nothing'); const d = w.far(b, p); if (d > 0) return no('out-of-reach', d); if (t && t.tight >= 1) return no('full'); if (!t && !cordOf(w, who)) return no('needs-cord');
    if (!t && (!room(w, 1) || w.structure(g.id).length + w.structure(h.id).length > STRUCTURE)) return no('full'); return { ok: true, took: mm(SECONDS.tieMetre * TIE.cord / b.spec.fine * (1 - (t?.tight ?? 0))), id: a.a };
  },
  work(w, who, a, part) {
    let t = tieOf(w, a.a, a.b); if (!t) {
      const g = w.piece(a.a)!, h = w.piece(a.b)!, c = cross(g, h), coil = cordOf(w, who); if (!coil || !c) return true;   // (gone in between: nothing is tied)
      w.ground(g); w.ground(h); const at = { on: 'work' as const, pose: poseOf({ p: c.p, q: g.at.pose.q }) }; let cord = coil;
      if (coil.len - TIE.cord > 0.01) { const [mg, rest] = shares(coil.mg, [TIE.cord, coil.len - TIE.cord]), id = w.fresh('n'); coil.mg = rest; coil.len = mm(coil.len - TIE.cord); cord = w.isle.pieces[id] = { ...coil, id, mg, len: TIE.cord, from: coil.id.startsWith('n') ? coil.from : coil.id, made: who, at }; }
      else { const b = body(w, who); if (b.hold === coil.id) b.hold = null; coil.at = at; }
      // (they may have come to touch by chance: then they rest on each other besides)
      const rest = w.jointsOf(a.a).some((j) => j.a === a.b || j.b === a.b) ? null : touching(g, h, 0.01); if (rest) w.join({ kind: rest.kind, a: a.a, b: a.b, p: rest.p, n: rest.n, tight: 1 });
      t = w.join({ kind: 'tie', a: a.a, b: a.b, p: c.p, n: c.n, tight: 0, cord: cord.id });
      for (const x of [g, h]) if (x.at.on === 'ground') x.at = { on: 'work', pose: x.at.pose };
    }
    t.tight = fine(t.tight + (1 - t.tight) * part); if (t.tight < 1 - 1e-5) return false; t.tight = 1; w.stir(a.a, a.b); return true;
  },
};
const undo: Deed<Of<'undo'>> = {
  may(w, who, a) {
    const b = body(w, who), j = Object.hasOwn(w.isle.joints, a.joint) ? w.isle.joints[a.joint] : null; if (!j || (j.kind !== 'tie' && !(j.kind === 'earth' && w.hole(j.b)))) return no('gone'); if (!w.free(b)) return no('hands-full'); const d = w.far(b, j.p); if (d > 0) return no('out-of-reach', d);
    return { ok: true, took: mm((j.kind === 'tie' ? SECONDS.tieMetre * TIE.cord / b.spec.fine : SECONDS.pack / b.spec.dig) / 2 * j.tight), id: a.joint };
  },
  work(w, who, a, part) {
    const j: Joint | undefined = w.isle.joints[a.joint]; if (!j) return true; const was = Math.ceil(j.tight * 4); j.tight = fine(j.tight * (1 - part)); if (Math.ceil(j.tight * 4) !== was) w.stir(j.a, j.b);   // (asked anew at each quarter)
    if (j.kind === 'earth') { const h = w.hole(j.b)!; if (j.tight < 1e-5) j.tight = 0; h.loose = Math.round(sandOf(h.deep, h.r) * (1 - j.tight)); return !j.tight; }
    if (j.tight > 1e-5) return false; const c = j.cord ? w.piece(j.cord) : null; w.part(j); if (c) unwind(w, who, c, j.p); return true;
  },
};
/** Cord that was round something: a tenth is spoilt, the rest goes back to a coil at hand, or lies there. */
function unwind(w: Core, who: ActorId, c: Piece, p: V3) {
  const [bad, good] = shares(c.mg, [TIE.lost, 1 - TIE.lost]); c.mg = good; c.len = mm(c.len * (1 - TIE.lost)); if (bad) litter(w, c, bad, 0, p);
  const b = body(w, who), coil = w.pieces().find((x) => x.shape === 'cord' && x.id !== c.id && x.stuff === c.stuff && !w.tying(x.id) && (x.at.by === undefined || x.at.by === who) && w.farOf(b, x) <= 0);
  if (coil) { coil.mg += c.mg; coil.len = mm(coil.len + c.len); delete w.isle.pieces[c.id]; }
}

/* ---------- push, lie, up ---------- */
const push: Deed<Of<'push'>> = {
  may(w, who, a) { const b = body(w, who), g = w.get(who, a.id); if ('ok' in g) return g; if (!w.free(b)) return no('hands-full'); const { x } = g; return Math.hypot(a.way[0], a.way[2]) < 1e-6 ? no('no-room') : x.at.on !== 'work' && kg(x) > b.spec.drag && !w.afloat(x) ? no('too-heavy', kg(x) - b.spec.drag) : { ok: true, took: mm(SECONDS.push / b.spec.fine), id: x.id }; },
  done(w, who, a) {
    const x = w.piece(a.id)!, u = unit([a.way[0], 0, a.way[2]]), l = w.jointsOf(x.id); w.took(x); if (x.at.on === 'work' || l.length) { w.pushed = { id: x.id, way: u, kg: body(w, who).spec.lift }; return; }
    const p = add(x.at.pose.p, u, 0.15), v = wayOf(x.at.pose), pose = lying(w.land, x, p[0], p[2], Math.atan2(-v[2], v[0])); if (!w.through(x, pose, w.near(p, half(x) + 0.5, x.id))) layFree(w, x, pose);   // (what lies by itself is shoved a little way)
  },
};
const lie: Deed<Of<'lie'>> = { may(w, who) { const b = body(w, who); return b.lies ? no('full') : w.held(b) ? no('hands-full') : w.land.water(b.p[0], b.p[2]) > b.spec.low / 2 ? no('not-dry-land') : { ok: true, took: SECONDS.lie }; }, done(w, who) { body(w, who).lies = true; } };
/** Something is over it that it would hit in rising. */
const over = (w: Core, who: ActorId) => { const b = body(w, who), r = b.spec.r * 0.7; return w.near(b.p, b.spec.r + 0.5).some((x) => { for (let s = -half(x); s <= half(x); s += 0.1) { const p = on(x.at.pose, s); if (Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) < r && p[1] > b.p[1] + b.spec.low && p[1] - thick(x) / 2 < b.p[1] + b.spec.tall) return true; if (!half(x)) break; } return false; }); };
const up: Deed<Of<'up'>> = { may(w, who) { return !body(w, who).lies ? no('full') : over(w, who) ? no('no-room') : { ok: true, took: SECONDS.lie }; }, done(w, who) { body(w, who).lies = false; } };

export const WORK = { dig, pack, snap, cut, point, tie, undo, push, lie, up };
