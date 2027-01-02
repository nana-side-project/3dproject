// The deeds of the hands: take, drag, set, raise, press, let, put down (world-build.md 3, 5.1). Each asks first (`may`: nothing changes) and is
// done when its seconds are paid. What is in reach sticks to any hand; how far, how high and how heavy is the body's row.
import type { Act, ActorId, BodyState, Joint, Piece, Pose, V3 } from './types';
import { no, type Core, type Deed, type Felt } from './core';
import { HOLE, PRESS, SECONDS, SOFT } from './limits';
import { add, along, at3, endOf, gapOf, half, lying, mm, on, poseOf, unit, wayOf } from './turns';
import { kg, thick, thickAt } from './stuff';
import { leaned, pressed as pressedIn, touching } from './touch';

export type Of<D extends Act['do']> = Act extends infer A ? A extends { do: Act['do'] } ? D extends A['do'] ? A : never : never : never;
const body = (w: Core, who: ActorId) => w.isle.bodies[who], deg = (v: number) => v * 180 / Math.PI;
/** Ties that are still true when it lies so; those that are not would have to be undone. */
const tied = (w: Core, x: Piece, pose?: Pose) => w.jointsOf(x.id).some((j) => j.kind === 'tie' && (!pose || gapOf(on(pose, Math.max(-half(x), Math.min(half(x), (j.p[0] - pose.p[0]) * wayOf(pose)[0] + (j.p[1] - pose.p[1]) * wayOf(pose)[1] + (j.p[2] - pose.p[2]) * wayOf(pose)[2]))), j.p) > thick(x) / 2 + 0.05));
/** All it rested on and was held by is let go of; ties stay if asked. A post pulled leaves its hole open, with the sand beside it. */
export function loosen(w: Core, x: Piece, ties = false) {
  for (const j of w.jointsOf(x.id)) { if (j.kind === 'tie' && ties) continue; const h = j.kind === 'earth' ? w.hole(j.b) : null; if (h) h.loose = sandOf(h.deep, h.r); w.part(j); }
}
/** mg of sand out of a hole. */
export const sandOf = (deep: number, r: number) => Math.round(Math.PI * r * r * deep * HOLE.sand * 1e6);

/** What is carried goes along, lying across the body where it rides; afloat, at the water. */
export function carry(b: BodyState, x: Piece) { const [ax, ay, az] = b.spec.rideAt, s = Math.sin(b.head), c = Math.cos(b.head), t = b.head / 2; x.at.pose = poseOf({ p: [b.p[0] + ax * c + az * s, b.p[1] + ay, b.p[2] - ax * s + az * c], q: [0, Math.sin(t), 0, Math.cos(t)] }); }

/** Where it would be put down: ahead, across the way, on free ground; turned or farther if something lies there. */
function beside(w: Core, b: BodyState, x: Piece): Pose {
  const near = w.near(b.p, 2 + half(x), x.id), first = [0, 1, -1, 2, -2, 3];
  for (const wide of [0.1, 0.3, 0.45]) for (const side of first) for (const t of first) {
    const a = b.head + side * 0.4, d = b.spec.r + Math.min(wide, b.spec.out) + thick(x) / 2, px = b.p[0] + Math.sin(a) * d, pz = b.p[2] + Math.cos(a) * d, pose = lying(w.land, x, px, pz, a + t * 0.35);
    if (!w.through(x, pose, near)) return pose;
  }
  // (no free ground: it is let down on what lies there)
  const p = lying(w.land, x, b.p[0] + Math.sin(b.head) * (b.spec.r + 0.25), b.p[2] + Math.cos(b.head) * (b.spec.r + 0.25), b.head), f = w.hold.fall([{ ...x, at: { on: 'ground', pose: { p: add(p.p, [0, 1, 0], Math.min(0.6, b.spec.up)), q: p.q } } }], near, w.land)[x.id]; return f ? poseOf(f.pose) : p;
}
/** It lies at this pose, by itself: on the ground or afloat. */
export function layFree(w: Core, x: Piece, pose: Pose) {
  if (w.afloat(x, pose)) { const [px, , pz] = pose.p, u = wayOf(pose); x.at = { on: 'afloat', pose: poseOf(along([px, w.land.h(px, pz) + w.land.water(px, pz), pz], unit([u[0], 0, u[2] || (u[0] ? 0 : 1)]))) }; }
  else x.at = { on: 'ground', pose };
}
/** The same for what may have come to lie on other pieces: then it rests on them, and they carry it. */
export function layDown(w: Core, x: Piece, pose: Pose) {
  layFree(w, x, pose); if (x.at.on !== 'ground' || x.shape === 'cord' || x.shape === 'litter') return; const p = x.at.pose, off = (s: number) => { const q = on(p, s); return q[1] - w.land.h(q[0], q[2]) - thick(x) / 2; }; if (Math.max(off(-half(x)), off(half(x))) < 0.04) return;
  const t = w.hold.lay(x, p, w.near(p.p, half(x) + 0.5, x.id), [], w.land); if (!t || gapOf(t.pose.p, p.p) > 0.03 || !t.touches.some((c) => w.piece(c.with))) return; x.at = { on: 'work', pose: t.pose }; w.touch(x, t.touches);
}

/* ---------- take, drag, put down ---------- */
const take: Deed<Of<'take'>> = {
  may(w, who, a) {
    const b = body(w, who), s = b.spec, g = w.get(who, a.id); if ('ok' in g) return g; const { x } = g; if (w.held(b) && (b.hold !== x.id || x.at.on === 'held')) return no('hands-full');
    if (tied(w, x) || w.tying(x.id)) return no('tied'); if (kg(x) > s.lift) return no('too-heavy', kg(x) - s.lift); if (x.shape === 'rod' && thick(x) > s.girth) return no('too-wide', thick(x) - s.girth);
    let t = SECONDS.hand / s.fine; for (const j of w.jointsOf(x.id)) if (j.kind === 'earth' && j.a === x.id) t += j.tight * litres(j.deep ?? 0) / HOLE.litres / s.dig / 2;   // (out of trodden earth: half the digging)
    return { ok: true, took: mm(t), id: x.id };
  },
  done(w, who, a) { const b = body(w, who), x = w.piece(a.id)!; w.took(x); loosen(w, x); b.hold = x.id; x.at = { on: 'held', pose: x.at.pose, by: who }; delete x.fell; carry(b, x); },
};
export const litres = (deep: number, r: number = HOLE.r) => Math.PI * r * r * deep * 1000;

const drag: Deed<Of<'drag'>> = {
  may(w, who, a) {
    const b = body(w, who), g = w.get(who, a.id); if ('ok' in g) return g; const { x } = g, d = w.far(b, endOf(x, a.end)); if (w.held(b)) return no('hands-full'); if (!half(x)) return no('too-short');
    if (d > 0) return no('out-of-reach', d); if (tied(w, x) || w.jointsOf(x.id).some((j) => j.kind === 'earth' && j.a === x.id)) return no('tied');
    return kg(x) > b.spec.drag && !w.afloat(x) ? no('too-heavy', kg(x) - b.spec.drag) : { ok: true, took: mm(SECONDS.hand / b.spec.fine), id: x.id };
  },
  done(w, who, a) { const b = body(w, who), x = w.piece(a.id)!; w.took(x); loosen(w, x); b.drags = x.id; x.at = { on: 'held', pose: x.at.pose, by: who }; delete x.fell; const p = trail(w, b, x, a.end); if (p) x.at.pose = p; },
};
/** Which end the hand has: the nearer. */
export const gripOf = (b: BodyState, x: Piece): 0 | 1 => (Math.hypot(endOf(x, 0)[0] - b.p[0], endOf(x, 0)[2] - b.p[2]) <= Math.hypot(endOf(x, 1)[0] - b.p[0], endOf(x, 1)[2] - b.p[2]) ? 0 : 1);
/** How a dragged thing lies when the body stands at b.p: one end at its hand, the other where it trails. Null: it would go through rock or trunk. */
export function trail(w: Core, b: BodyState, x: Piece, end: 0 | 1): Pose | null {
  const tail = endOf(x, end ? 0 : 1), L = x.len, r = b.spec.r + 0.05, dx = tail[0] - b.p[0], dz = tail[2] - b.p[2], l = Math.hypot(dx, dz) || 1, hx = b.p[0] + dx / l * r, hz = b.p[2] + dz / l * r;
  const t = thick(x) / 2, flat = { h: (a: number, c: number) => w.land.h(a, c) + t + (w.afloat(x) ? w.land.water(a, c) - t : 0) }, lift = w.afloat(x) ? 0 : Math.min(b.spec.up * 0.4, L * 0.4), y = flat.h(hx, hz) + lift;
  const far: V3 = [hx + dx / l * L, 0, hz + dz / l * L], fy = flat.h(far[0], far[2]), u = unit([dx / l * L, fy - y, dz / l * L]), pose = along(add([hx, y, hz], u, L / 2), end ? [-u[0], -u[1], -u[2]] : u);
  return w.through(x, pose) ? null : poseOf(pose);
}
const drop: Deed<Of<'drop'>> = {
  may(w, who) { const b = body(w, who), x = w.held(b); return !x ? no('hands-empty') : tied(w, x) ? no('tied') : { ok: true, took: b.drags ? 0 : mm(SECONDS.hand / b.spec.fine), id: x.id }; },
  done(w, who) {
    const b = body(w, who), x = w.held(b)!, was = b.drags; loosen(w, x); b.hold = b.drags = null; if (!was) return layDown(w, x, beside(w, b, x));
    const u = wayOf(x.at.pose); layFree(w, x, lying(w.land, x, x.at.pose.p[0], x.at.pose.p[2], Math.atan2(-u[2], u[0])));
  },
};

/* ---------- to a place ---------- */
/** Standing forks that bear nothing yet and would not take x as they stand: the hand that lays it there turns them to it. (By the fork as handle that is little work even in trodden earth: about 2 N m for
 *  a post 5 cm thick and half a metre deep.) The post is turned about its own length, no more: how deep and how tight it stands is as before. */
function turnedTo(x: Piece, want: Pose, near: readonly Piece[], w: Core): Piece[] {
  const u = wayOf(want), l = Math.hypot(u[0], u[2]), out: Piece[] = []; if (x.shape !== 'rod' || x.ends.includes('fork') || l < 0.7) return out;
  for (const o of near) for (const e of [0, 1] as const) {
    const k = wayOf(o.at.pose), m = endOf(o, e), s = (m[0] - want.p[0]) * u[0] + (m[1] - want.p[1]) * u[1] + (m[2] - want.p[2]) * u[2]; if (o.shape !== 'rod' || o.ends[e] !== 'fork' || o.at.on !== 'work' || k[1] * (e ? 1 : -1) < 0.9 || Math.abs(s) > half(x) + 0.05 || gapOf(on(want, s), m) > 0.2 || w.jointsOf(o.id).some((j) => j.kind !== 'earth' && j.a !== x.id)) continue;
    const q = o.at.pose.q, c: V3 = [2 * (q[0] * q[2] + q[1] * q[3]), 0, 1 - 2 * (q[0] * q[0] + q[1] * q[1])], a = Math.atan2(c[0], c[2]) - Math.atan2(u[0], u[2]) - Math.PI / 2, off = Math.atan2(Math.sin(2 * a), Math.cos(2 * a)) / 2; if (Math.abs(off) < 0.5) continue;
    const t = -off * Math.sign(k[1]) / 2, S = Math.sin(t), C = Math.cos(t); out.push({ ...o, at: { on: 'work', pose: poseOf({ p: o.at.pose.p, q: [q[3] * S + q[0] * C, q[1] * C + q[2] * S, q[2] * C - q[1] * S, q[3] * C - q[0] * S] }) } });
  }
  return out;
}
const withThose = (near: readonly Piece[], those: readonly Piece[]) => near.map((o) => those.find((q) => q.id === o.id) ?? o);
/** Offers x to a place: where it truly touches, and whether this body can bring it there. */
function offer(w: Core, who: ActorId, x: Piece, want: Pose, foot?: string): Felt {
  const b = body(w, who), h = foot === undefined ? null : w.hole(foot); if (foot !== undefined) { if (!h) return no('gone'); const d = w.far(b, h.p); if (d > 0) return no('out-of-reach', d); if (x.shape !== 'rod') return no('no-room'); if (thick(x) > 2 * h.r) return no('too-wide', thick(x) - 2 * h.r); }
  const by = w.near(want.p, half(x) + 0.5, x.id), near = withThose(by, turnedTo(x, want, by, w)), l = w.hold.lay(x, poseOf(want), near, h ? [h] : Object.values(w.isle.holes), w.land); if (!l) return no('touches-nothing');
  const pose = l.pose, d = w.farOf(b, x, pose); if (d > 0) return no('out-of-reach', d);
  for (const t of l.touches) if (w.piece(t.with)) { const up = t.p[1] - b.p[1] - w.high(b); if (up > 0) return no('out-of-reach', up); }   // (where one thing is laid on another the hand must get to)
  if (w.through(x, pose)) return no('no-room'); if (tied(w, x, pose)) return no('tied'); if (w.full([x.id, ...l.touches.map((t) => t.with)])) return no('full');
  return { ok: true, took: mm((x.shape === 'bundle' ? SECONDS.leaves : SECONDS.hand) / b.spec.fine), id: x.id, pose, touches: l.touches.map((t) => ({ p: at3(t.p), what: t.with })) };
}
/** It is there now, and the hand still on it. */
function place(w: Core, who: ActorId, x: Piece, want: Pose, foot?: string) {
  const b = body(w, who), h = foot === undefined ? null : w.hole(foot), by = w.near(want.p, half(x) + 0.5, x.id); for (const t of turnedTo(x, want, by, w)) w.piece(t.id)!.at = t.at;
  const l = w.hold.lay(x, poseOf(want), w.near(want.p, half(x) + 0.5, x.id), h ? [h] : Object.values(w.isle.holes), w.land)!;
  w.took(x); loosen(w, x, true); b.hold = x.id; b.drags = null; x.at = { on: 'set', pose: l.pose, by: who }; delete x.fell; w.touch(x, l.touches);
  w.join({ kind: 'hand', a: x.id, b: `hand:${who}`, p: w.spot(x, b), n: [0, 1, 0], tight: 1, lim: b.spec.lift });
}
const set: Deed<Of<'set'>> = {
  may(w, who, a) { const b = body(w, who), x = b.hold ? w.piece(b.hold) : null; return x ? offer(w, who, x, a.pose, a.foot) : no('hands-empty'); },
  done(w, who, a) { place(w, who, w.piece(body(w, who).hold!)!, a.pose, a.foot); },
};
/** One end goes to `to`, the other stays where it is. */
function lifted(x: Piece, end: 0 | 1, to: V3): Pose { const foot = endOf(x, end ? 0 : 1), u = unit(add(to, foot, -1)); return along(add(foot, u, x.len / 2), end ? u : [-u[0], -u[1], -u[2]]); }
const raise: Deed<Of<'raise'>> = {
  may(w, who, a) {
    const b = body(w, who), g = w.get(who, a.id); if ('ok' in g) return g; const { x } = g; if (w.held(b) && !(b.hold === x.id && x.at.on === 'set')) return no('hands-full'); if (!half(x)) return no('too-short');
    const d = Math.max(w.far(b, endOf(x, a.end)), w.far(b, a.to)); if (d > 0) return no('out-of-reach', d); if (kg(x) / 2 > b.spec.lift) return no('too-heavy', kg(x) / 2 - b.spec.lift);
    if (w.jointsOf(x.id).some((j) => j.kind === 'earth' && j.a === x.id)) return no('tied'); return offer(w, who, x, lifted(x, a.end, a.to));
  },
  done(w, who, a) { const x = w.piece(a.id)!; place(w, who, x, lifted(x, a.end, a.to)); },
};
/** Whether what bears it stands on both sides of its middle. */
function borne(x: Piece, l: readonly Joint[]) { if (x.shape !== 'rod') return true; const u = wayOf(x.at.pose), p = x.at.pose.p, s = l.filter((j) => j.kind === 'rest').map((j) => (j.p[0] - p[0]) * u[0] + (j.p[1] - p[1]) * u[1] + (j.p[2] - p[2]) * u[2]); return s.some((v) => v > x.len * 0.05) && s.some((v) => v < -x.len * 0.05); }
const letGo: Deed<Of<'let'>> = {
  may(w, who) { const b = body(w, who), x = b.hold ? w.piece(b.hold) : null; return x && x.at.on === 'set' ? { ok: true, took: mm(SECONDS.hand / b.spec.fine), id: x.id } : no('hands-empty'); },
  done(w, who) {
    const b = body(w, who), x = w.piece(b.hold!)!, l = w.jointsOf(x.id); b.hold = null; for (const j of l) if (j.kind === 'hand') w.part(j);
    // (what only lies on the ground is a thing lying about again. It lies if the ground bears it on both sides of its middle, or flat; a stick with one end up in the air is held by nothing, and comes down)
    if (l.every((j) => j.kind === 'hand' || (j.kind === 'rest' && j.b === 'ground')) && (w.afloat(x) || Math.abs(deg(Math.asin(wayOf(x.at.pose)[1]))) < 25 && borne(x, l))) { const pose = x.at.pose; loosen(w, x); layFree(w, x, pose); w.stirred.delete(x.id); } else x.at = { on: 'work', pose: x.at.pose };
  },
};

/* ---------- a thin end into soft ground ---------- */
/** Where a thing in the hand would be stood to be pressed in: upright, before the body, on that end. */
function stood(w: Core, b: BodyState, x: Piece, end: 0 | 1): Pose { const d = b.spec.r + 0.2, px = b.p[0] + Math.sin(b.head) * d, pz = b.p[2] + Math.cos(b.head) * d; return along([px, w.land.h(px, pz) + x.len / 2, pz], [0, end ? -1 : 1, 0]); }
const pressed = (w: Core, x: Piece): Joint | undefined => w.jointsOf(x.id).find((j) => j.kind === 'earth' && j.a === x.id);
const press: Deed<Of<'press'>> = {
  making: (w, a) => { const x = w.piece(a.id); return x ? pressed(w, x) : undefined; },
  may(w, who, a) {
    const b = body(w, who), g = w.get(who, a.id); if ('ok' in g) return g; const { x } = g; if (!w.free(b, x.id) || b.drags) return no('hands-full'); if (x.shape !== 'rod') return no('too-thick');
    const d = thickAt(x, a.end ? x.len / 2 : -x.len / 2), pose = x.at.on === 'held' ? stood(w, b, x, a.end) : x.at.pose, p = endOf(x, a.end, pose), j = pressed(w, x), u = wayOf(pose); if (d > PRESS.thick) return no('too-thick', d - PRESS.thick); if (x.len < 3 * PRESS.deep) return no('too-short');
    if (w.land.water(p[0], p[2]) > 0) return no('not-dry-land'); if (w.land.soft(p[0], p[2]) < SOFT || w.land.blocks(p[0], p[2], 0.03, p[1] - 0.1, p[1] + 0.1, 0)) return no('too-hard-here'); if (Math.abs(u[1]) < 0.5) return no('no-room'); if (p[1] - w.land.h(p[0], p[2]) > 0.06 || (a.end ? u[1] > 0 : u[1] < 0)) return no('touches-nothing');
    if (x.at.on === 'held' && w.through(x, pose, w.near(pose.p, 1, x.id))) return no('no-room');
    if (j && (w.hole(j.b) || (j.deep ?? 0) >= PRESS.deep)) return no('full'); const r = w.farOf(b, x, pose); return r > 0 ? no('out-of-reach', r) : { ok: true, took: mm(SECONDS.press / b.spec.fine * (1 - (j?.deep ?? 0) / PRESS.deep)), id: x.id, pose };
  },
  work(w, who, a, part) {
    const b = body(w, who), x = w.piece(a.id)!; if (x.at.on === 'held') { const pose = poseOf(stood(w, b, x, a.end)); x.at = { on: 'set', pose, by: who }; w.join({ kind: 'hand', a: x.id, b: `hand:${who}`, p: w.spot(x, b), n: [0, 1, 0], tight: 1, lim: b.spec.lift }); }
    // (so deep along its own way: a slanting rib goes in aslant)
    let j = pressed(w, x); if (!j) { const t = pressedIn(x, a.end, w.land); if (!t) return true; for (const o of w.jointsOf(x.id)) if (o.a === x.id && o.b === 'ground') w.part(o); j = w.join({ kind: 'earth', a: x.id, b: 'ground', p: t.touch.p, n: t.touch.n, tight: PRESS.tight, deep: 0 }); }
    const was = j.deep ?? 0, deep = was + (PRESS.deep - was) * part, u = wayOf(x.at.pose), down: V3 = a.end ? u : [-u[0], -u[1], -u[2]], e = endOf(x, a.end), in0 = (e[0] - j.p[0]) * down[0] + (e[1] - j.p[1]) * down[1] + (e[2] - j.p[2]) * down[2]; j.deep = Math.round(deep * 1e5) / 1e5;
    x.at.pose = { p: at3(add(x.at.pose.p, down, j.deep - in0)), q: x.at.pose.q };
    if (deep < PRESS.deep - 1e-6) return false;
    // (it has gone down its own way: it leans back on what it crossed; where that has been passed, or is out of reach of that, it crosses it no more)
    j.deep = PRESS.deep; w.stir(x.id); let lies = false;
    for (const o of w.jointsOf(x.id)) {
      const y = o.a === x.id && (o.kind === 'rest' || o.kind === 'fork') ? w.piece(o.b) : null; if (!y) continue; const l = !lies && o.kind === 'rest' ? leaned(x, j.p, y) : null, t = l?.touch ?? touching(x, y); if (!t) { w.part(o); continue; }
      if (l) { lies = true; x.at.pose = l.pose; const v = wayOf(l.pose); j.n = a.end ? [-v[0], -v[1], -v[2]] : v; } o.p = at3(t.p); o.n = t.n;
    }
    return true;
  },
};
export const HANDS = { take, drag, drop, set, raise, let: letGo, press };
