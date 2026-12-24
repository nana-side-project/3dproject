// Lantern as it acts (docs/proposals/look-acting/DESIGN.md 2.2, 2.5, 4.3). A careful measuring machine on four legs, with no head:
// it means things by its height, by where the box points, by one lifted foot and by the ring. It never moves two things at once: the
// dot goes first, then the ring, the box, a foot. It does not breathe, nod like a head, glow red, nor dim and hang at the same time.
// Read only: nothing of the island is written, and nothing here draws from Math.random. The jobs are in lantern-jobs.ts.
import { BASE, CH, type Chan, type Character, type Deed, type Ev, type Gesture, type Ground, type Hands, type Host, type Rig, type Snap, type Tint, type V3 } from './types';
import { bouncy, clamp, hk, lerp, sm, sm5, spring, wrap, type Spring } from './math';
import { GAIT, REACH, TIMING, applyBase } from './plain';
import * as B from './lantern-body';
import { LC, OWN, bump, footOut, lift, me, tip, turnTo } from './lantern-self';
import { deedOf } from './deeds';
import { job, load, seats, workOf } from './lantern-jobs';

/** From standing down to its seat ring on the sand. */
const B_SEAT = 0.2765;
const TAU = Math.PI * 2, DELAY = TIMING.lantern.delay, HOLD = TIMING.lantern.hold;
/** What the light shows now: the materials read it (notes/lantern.md). ring 0..1, its upper and lower half, the dial behind it, the lamp below. */
export const glow = { ring: 0.8, up: 1, low: 1, disc: 0, lamp: 0 };

/* ---------- how it stands: its own slow springs, exact at any rate ---------- */
const sit: Spring = { x: 0, v: 0 }, fold: Spring = { x: 0, v: 0 }, swing: Spring = { x: 0, v: 0 }, pace: Spring = { x: 0, v: 0 }; let stopped = 0;
function ground(g: Ground, s: Snap, c: Chan) {
  me.g = g; const asleep = s.act === 'sleep' && !s.speed, seated = !asleep && (seats(s) || s.act === 'sit' || s.act === 'think' && !s.speed), dt = Math.max(1e-4, s.dt);
  if (s.jump) { sit.x = seated ? 1 : 0; fold.x = asleep ? 1 : 0; swing.x = swing.v = sit.v = fold.v = pace.v = 0; pace.x = s.speed; stopped = 9; }
  spring(sit, seated ? 1 : 0, 0.55, dt); spring(fold, asleep ? 1 : 0, 0.9, dt); const v0 = pace.v; spring(pace, s.speed, 0.08, dt); stopped = s.speed > 0.05 ? 0 : stopped + dt;
  // (the handle hangs behind and swings on when it stops)
  bouncy(swing, clamp(-(pace.v + v0) * 0.09, -0.35, 0.35), 1.3, 0.16, dt);
  me.sit = clamp(sit.x); me.fold = clamp(fold.x); const w = g.walk, a = w.phase * TAU * 2;
  c[CH.light] = 0.8; c[LC.up] = c[LC.low] = 1; c[LC.handle] = swing.x; c[LC.lamp] = s.night > 0.4 && !asleep ? 1 : 0;
  // weight: it gives a little as each pair takes it, and hangs 3 cm lower with a load
  c[CH.bodyY] -= w.k * (0.012 + 0.006 * Math.cos(a)); c[CH.bodyPitch] += 0.025 * w.k; if (w.k > 0.05) c[CH.eyeY] -= 0.25 * w.k;
  const d = Math.max(me.sit, me.fold); c[CH.bodyY] -= B_SEAT * d; if (me.fold > 0) { c[CH.light] = lerp(c[CH.light], 0.08, me.fold); c[CH.bodyPitch] += 0; c[CH.eyeY] -= 0.8 * me.fold; tip(c, 0.27 * me.fold); }
  // it is worn: the box hangs toward the leg that lags, and is shaken straight when it has stopped
  if (s.wear > 0.3) { const k = clamp((s.wear - 0.3) / 0.5); c[CH.bodyRoll] -= 0.05 * k * w.k * (0.6 + 0.4 * Math.sin(w.phase * TAU)); c[CH.bodyRoll] += 0.03 * k * bump(stopped, 0.3, 0.9) * Math.sin(stopped * 30); }
}

/* ---------- the state of its body and of the weather ---------- */
function face(s: Snap, c: Chan, tint: Tint) {
  const low = Math.max(tint.low, sm(0.32, 0.15, s.charge)), up = 1 - Math.max(me.sit, me.fold);
  c[CH.bodyY] -= 0.06 * low * up; c[CH.light] *= 1 - 0.38 * low;
  // charging: the panel square to the sun, as far as the seat of the box allows
  if (low > 0.1 && s.sunY > 0.15 && s.speed < 0.02 && s.night < 0.4 && me.fold < 0.01) { const a = wrap(Math.atan2(s.sunX, s.sunZ) - me.g.head), t = Math.min(0.34, Math.acos(clamp(s.sunY))) * low * (me.busy ? 0 : 1); // (it feels for the best angle as an instrument does: a little past it, back, and stays; the dot is on the sun)
    const n = s.now % 9, seek = 0.17 * (bump(n, 0.3, 1, 1.4, 2.2) - 0.7 * bump(n, 1.6, 2.4, 2.6, 3.4)) * low, f = Math.cos(a); c[CH.chestPitch] += f * t * (f > 0 ? 0.3 : 1) - 0.1 * low * Math.max(0, f); c[CH.chestRoll] -= Math.sin(a) * (t + seek); c[CH.chestYaw] += (clamp(a, -0.4, 0.4) * 0.6 + seek * 0.8) * low * (me.busy ? 0 : 1); c[CH.eyeX] += clamp(a, -1, 1) * 0.6 * low; c[CH.eyeY] += 0.8 * low; }
  // wind and storm: low, the box against it, a small give with each gust
  const down = Math.sin(s.now * 0.9 + 2) * Math.sin(s.now * 0.37); const gust = Math.max(s.storm ? 1 : 0, sm(7, 14, s.wind)); if (gust > 0.01 && !s.roofed) { const a = Math.atan2(s.windX, s.windZ) - me.g.head, n = Math.sin(s.now * 1.7) * Math.sin(s.now * 0.61 + 1); c[CH.bodyY] -= (0.16 + 0.05 * down) * gust * up; c[CH.bodyPitch] -= Math.cos(a) * (0.19 + 0.1 * n) * gust; c[CH.bodyRoll] += Math.sin(a) * (0.19 + 0.1 * n) * gust; c[CH.chestYaw] += clamp(wrap(a + Math.PI), -0.35, 0.35) * gust * (me.busy ? 0 : 1); c[LC.handle] += 0.25 * n * gust; }
  if (s.stuck) { c[CH.bodyY] -= 0.15 * up; c[LC.low] = 0; c[CH.bodyRoll] += 0.2; c[CH.bodyPitch] += 0.12; c[CH.eyeY] -= 0.4; }
  // waiting for an answer: only the ring goes round to full and back, slowly; the body keeps still
  if (s.thinking >= 0) { const k = sm(0.4, 1.2, s.thinking); c[LC.up] = lerp(c[LC.up], 0.62 + 0.38 * Math.sin(s.thinking * 2), k); c[LC.low] = lerp(c[LC.low], 0.62 - 0.38 * Math.sin(s.thinking * 2), k); }
  c[CH.light] = clamp(c[CH.light]);
}

/* ---------- when nothing is to be done ---------- */
/** Looks as an instrument does: goes to a place, stays there, goes to the next. */
function scan(s: Snap, c: Chan, w: number, wide = 1) {
  const p = 4.6, n = Math.floor(s.now / p), u = s.now / p - n, a = (k: number) => (hk(17, k) * 2 - 1) * 0.42 * wide, d = sm(0.02, 0.16, u), b = sm(0.12, 0.42, u), from = a(n - 1), to = a(n);
  c[CH.eyeX] += w * clamp((lerp(from, to, d) - lerp(from, to, b)) * 2.6, -1, 1); c[CH.chestYaw] += w * lerp(from, to, b); c[CH.eyeY] += w * (hk(23, n) - 0.6) * 0.5 * d;
}
/** Between jobs it looks about (a small deed goes before: the shared layer calls it). */
function rest(s: Snap, c: Chan) { if (deedOf('lantern') || s.act === 'sleep' || s.speed > 0.02 || s.look) return; scan(s, c, 1 - me.fold); }

/* ---------- what has just happened ---------- */
const MISS = /^(gone|noway|nowhere|blocked|timeout|interrupted|unavailable|refused|refuted|not-yet|failed|lost|empty|snapped|turnedback|miss|fumble)$/, HIT = /^(confirmed|steps-done|milestone|hit|first|raised|roof)$/, DONE = /^(done|accepted|laid|fitted|got|note|felled)$/;
/** e.age: seconds since it happened. The shared layer turns the box to e.at for the first part and shows it for 3 s (an alarm 4.5). */
export function react(e: Ev, s: Snap, c: Chan, h: Hands) {
  const t = e.age - DELAY, T = /alarm|storm|swell/.test(e.kind) ? 4.2 : 2.3; if (t < 0 || me.fold > 0.3) return; const up = 1 - me.sit;
  if (MISS.test(e.kind)) {
    // set back: attention, not sorrow. The dot goes to the empty place, the foot is drawn back, the box tips toward it, the ring stays bright; then level, and on
    const k = sm5(0.15, 0.5, t) * (1 - sm5(T - 0.6, T, t)), side = e.at && turnTo(s, e.at) > 0 ? 0 : 1; if (!e.at) { c[CH.eyeY] -= 0.7 * sm(0, 0.2, t); tip(c, 0.24 * k); }
    c[CH.bodyPitch] += 0.05 * k; c[CH.light] = Math.max(c[CH.light], 0.9 * k);
    if (e.size && up > 0.5 && s.speed < 0.02 && h.free(side)) { const g = bump(t, 0.2, 0.6, T - 0.4, T); if (g > 0) { footOut(h, side, 0, -0.18, lift(bump(t, 0.2, 0.35, 0.45, 0.6) + bump(t, T - 0.4, T - 0.25, T - 0.15, T), 0.05), g); c[CH.bodyZ] -= 0.08 * g; c[CH.bodyX] += (side ? 1 : -1) * 0.03 * g; } }
  } else if (HIT.test(e.kind)) { const k = bump(t, 0.1, 0.45, 1.6, 2.3), l = bump(t, 0, 0.25, 1.8, 2.4); c[CH.light] = lerp(c[CH.light], 1, l); c[LC.disc] += l; c[CH.bodyY] += (0.06 + 0.03 * e.size) * k * (1 - me.sit * 0.5); }
  else if (DONE.test(e.kind)) { c[CH.light] = lerp(c[CH.light], 1, 0.8 * bump(t, 0, 0.2, 0.4, 0.8)); if (s.speed < 0.02) c[CH.bodyY] -= 0.025 * bump(t, 0.1, 0.35, 0.4, 0.8); }
  else if (e.kind === 'alarm' || e.kind === 'stormcall' || e.kind === 'swell') {
    // up at once; the shared look has the box on the place for the first part, and then it looks to the other side of it
    const k = bump(t, 0.05, 0.45, T - 0.6, T), a = e.at ? clamp(turnTo(s, e.at), -0.5, 0.5) || 0.4 : 0.4; c[CH.light] = lerp(c[CH.light], 1, k); c[LC.disc] += k; c[CH.bodyY] += 0.12 * k * up;
    if (!e.at) { c[CH.chestYaw] += a * k * (1 - sm(0.5 * T, 0.65 * T, t)); c[CH.eyeX] += k * (1 - sm(0.45 * T, 0.5 * T, t)); } c[CH.chestYaw] -= a * bump(t, 0.66 * T, 0.76 * T, T - 0.5, T); c[CH.eyeX] -= Math.sign(a) * bump(t, 0.62 * T, 0.67 * T, T - 0.5, T);
  } else if (e.kind === 'handed' || e.kind === 'received') c[CH.bodyY] -= 0.05 * bump(t, 0, 0.35, 0.4, 0.8);
  else if (e.kind === 'badnut') { c[CH.eyeX] += 0.8 * bump(t, 0, 0.2, 0.8, 1.2); c[CH.chestYaw] += 0.3 * bump(t, 0.2, 0.6, 0.9, 1.4); }
  else if (e.kind === 'woke') { c[CH.light] = lerp(0.08, c[CH.light], sm(0, 0.8, t)); c[CH.bodyY] -= 0.12 * up * (1 - sm(0.9, 2, t)); }
  else if (e.kind === 'ashore' || e.kind === 'wornclear' || e.kind === 'fumble') shake(t, c);
}
/** Drops or sand shaken off: a short tremble of the box, one side after the other. */
function shake(t: number, c: Chan) { for (let i = 0; i < 4; i++) { const u = t - i * 0.42; if (u > 0 && u < 0.36) { const k = Math.sin(u / 0.36 * Math.PI) * Math.sin(u * 52); c[CH.bodyRoll] += (i % 2 ? -1 : 1) * 0.03 * k; c[CH.bodyPitch] += (i < 2 ? 1 : -1) * 0.022 * k; } } }

/* ---------- what a line means (names: talk.ts) ---------- */
/** The stroke for a name: the shared talk says some by the act of the line, some by the stroke itself. */
function strokeOf(n: string) {
  if (/^(accept|agree|noted|will-go)/.test(n)) return 'yes'; if (/^(refuse|decline|object|forbid)/.test(n)) return 'no'; if (n === 'full') return 'full-hands'; if (/^ask-where/.test(n)) return 'look-round'; if (/^(ask|offer)/.test(n)) return 'ask';
  if (/ ok$|^helped/.test(n)) return 'ok'; if (/ not$/.test(n)) return 'not'; if (/^(tell-where|warn|found)/.test(n)) return 'point'; if (/^(order|assign|propose|plan|counter|lecture|teach)/.test(n)) return 'parts'; if (/^tell-(measure|progress|day|night)/.test(n)) return 'count';
  if (/^(dont-know|heard-wrong|correct)/.test(n)) return 'unknown'; if (n === 'hand-over') return 'give'; if (n === 'received') return 'take'; return n;
}
export function gesture(g: Gesture, age: number, s: Snap, c: Chan, h: Hands) {
  const n = strokeOf(g.name), D = Math.max(1.4, g.dur), m = clamp(g.main, 0.05, 0.4) * D, still = s.speed < 0.02 && me.fold < 0.3, up = 1 - me.sit, a = g.at ? clamp(turnTo(s, g.at), -0.5, 0.5) : 0, k = bump(age, Math.max(0.05, m - 0.45), m, m + HOLD, m + HOLD + 0.6);
  const dip = (at: number, d = 0.1) => { const q = d * bump(age, at - 0.4, at, at + 0.1, at + 0.65); c[CH.bodyY] -= q * (0.35 + 0.65 * up) * (still ? 1 : 0.4); c[LC.disc] += q * 3; };
  const beats = (d: number) => { for (let i = 0, b = clamp(g.beats, 1, 4); i < b; i++) dip(0.6 + i * Math.max(0.9, (D - 1) / b), d); };
  if (n === 'greet') { if (s.meet <= 0) { c[CH.bodyY] += 0.12 * up * bump(age, 0.1, 0.6, 1, 1.5); tip(c, 0.34 * bump(age, 1.1, 1.6, 2, 2.7)); c[CH.light] = lerp(c[CH.light], 1, bump(age, 0, 0.4, 1.5, 2.4)); } else dip(m, 0.06); }
  // the whole of it asks: up a little, over to one side, and the ring's upper half goes full
  else if (n === 'ask') { const w = a < 0 ? 1 : -1; c[CH.bodyRoll] += w * 0.13 * k; c[CH.chestRoll] += w * 0.18 * k; c[CH.bodyX] -= w * 0.03 * k; c[CH.bodyY] += 0.03 * up * k; c[LC.low] = lerp(c[LC.low], 0.25, k); }
  else if (n === 'look-round') { c[CH.chestYaw] += 0.42 * (bump(age, 0.2, 0.7, 1.1, 1.7) - bump(age, 1.1, 1.7, 2.1, 2.7)); c[CH.eyeX] += bump(age, 0, 0.25, 0.8, 1.2) - bump(age, 0.9, 1.2, 1.8, 2.3); }
  else if (n === 'yes') { dip(m, 0.17); c[CH.bodyPitch] += 0.12 * bump(age, m - 0.4, m, m + 0.1, m + 0.65); c[CH.light] = lerp(c[CH.light], 1, bump(age, m - 0.4, m, m + 0.3, m + 0.8)); }
  // no: the box is shaken, one side, the other, and the first again, on feet that stay; the dot does not leave the one who asked (that would be looking about)
  else if (n === 'no') { const w = a > 0 ? -1 : 1, q = bump(age, 0.1, 0.45, 0.5, 0.95) - bump(age, 0.5, 0.95, 1.0, 1.45) + 0.7 * bump(age, 1.0, 1.45, 1.5, 2); c[CH.eyeX] -= w * 0.9 * q; c[CH.chestYaw] += w * 0.36 * q; c[CH.bodyYaw] += w * 0.16 * q; c[CH.bodyZ] -= 0.05 * bump(age, 0.1, 0.6, 1.5, 2.2); }
  else if (n === 'full-hands') { if (s.holding) { c[LC.trayTip] -= 0.1 * k; c[CH.bodyY] += 0.05 * up * k; c[CH.eyeY] -= 0.8 * k; } }
  else if (n === 'sleepy' || n === 'hungry') { c[CH.light] *= 1 - 0.5 * k; c[CH.bodyY] -= 0.05 * up * k; }
  else if (n === 'busy' || n === 'not-seen') c[CH.eyeX] -= 0.8 * k;
  // where: (the shared look turns the box to it) the body leans over that way and one fore foot goes out toward it, off the ground
  else if (n === 'point') { if (g.at) { c[CH.bodyY] += 0.05 * up * k; c[CH.bodyZ] += 0.03 * k; c[CH.bodyYaw] += a * 0.4 * k; const side = a > 0 ? 0 : 1; if (still && up > 0.5 && k > 0 && !s.holding && h.free(side)) { c[CH.bodyX] -= (a > 0 ? 1 : -1) * 0.035 * k; c[CH.bodyZ] -= 0.09 * k; footOut(h, side, Math.abs(a) * 0.34, 0.2, 0.17 * k, k); } } }
  else if (n === 'parts') beats(0.045);
  else if (n === 'count') beats(0.035);
  else if (n === 'not') { const q = bump(age, m - 0.2, m + 0.2, m + 1, m + 1.6); if (still && up > 0.5 && q > 0 && h.free(1)) footOut(h, 1, 0, -0.13, lift(q * (1 - q) * 4, 0.05), q); }
  else if (n === 'ok') c[CH.bodyY] += 0.08 * up * k;
  else if (n === 'unknown') { c[CH.chestRoll] += 0.2 * k; c[CH.bodyRoll] += 0.1 * k; c[CH.bodyY] -= 0.04 * up * k; c[CH.chestYaw] += 0.4 * bump(age, m, m + 0.6, m + 1.1, m + 1.8); }
  else if (n === 'give' || n === 'take') { c[LC.tray] = Math.max(c[LC.tray], bump(age, 0, 0.6, D - 0.6, D)); dip(m + 0.3, 0.06); }
  else if (n === 'relay') { c[CH.bodyYaw] += a * 0.3 * k; dip(m, 0.03); }
  else if (n === 'beats') beats(0.022);
}

/* ---------- its small deeds, each with a true cause ---------- */
const near = (s: Snap, p: V3 | null | undefined, d: number) => p && Math.hypot(p.x - s.x, p.z - s.z) < d ? p : null;
let wasRain = 0;
const deeds: Deed[] = [
  { name: 'shelf', outline: true, dur: 6, when: (s, H) => near(s, H.slot('shelf', 0)?.at, 4) },
  { name: 'sun', outline: false, dur: 8, when: (s) => s.charge < 0.6 && s.sunY > 0.3 && s.rain < 0.1 && s.night < 0.3 ? true : null },
  { name: 'cairn', outline: true, dur: 7, when: (s, H) => near(s, H.slot('cairn', 0)?.at, 6) },
  { name: 'drops', outline: false, dur: 2.4, when: (s) => { const r = wasRain; wasRain = Math.max(s.rain, wasRain * 0.995); return r > 0.2 && s.rain < 0.05 && s.roofed ? true : null; } },
  { name: 'settle', outline: false, dur: 3.2, when: () => stopped > 1 && stopped < 4 ? true : null },
  { name: 'lag', outline: false, dur: 3, when: (s) => s.wear > 0.35 && stopped > 1 ? true : null },
];
/** The deed `name`, `age` seconds in; at: its cause. (The shared layer picks which and when.) */
export function deed(name: string, age: number, at: V3 | null, s: Snap, c: Chan, h: Hands) {
  const a = at ? clamp(turnTo(s, at), -0.5, 0.5) : 0, D = deeds.find((d) => d.name === name)?.dur ?? 5, k = bump(age, 0.3, 1, D - 1, D);
  if (name === 'shelf') { const u = sm(1.2, D - 1.4, age) * 2 - 1; c[CH.eyeX] += u * k; c[CH.chestYaw] += clamp(a + u * 0.22, -0.5, 0.5) * k; c[CH.bodyY] += 0.04 * k; }
  else if (name === 'cairn') { c[CH.chestYaw] += a * k; tip(c, 0.1 * k); c[CH.chestRoll] += 0.16 * (bump(age, 1.4, 2, 2.8, 3.4) - bump(age, 3.6, 4.2, 5, 5.6)); c[CH.bodyX] += 0.05 * (bump(age, 1.4, 2, 2.8, 3.4) - bump(age, 3.6, 4.2, 5, 5.6)); }
  else if (name === 'sun') { const y = wrap(Math.atan2(s.sunX, s.sunZ) - me.g.head), t = Math.min(0.32, Math.acos(clamp(s.sunY))) * k; c[CH.chestPitch] += Math.cos(y) * t; c[CH.chestRoll] -= Math.sin(y) * t; }
  else if (name === 'drops') shake(age - 0.2, c);
  else if (name === 'settle' || name === 'lag') for (let i = 0; i < 2; i++) { const u = age - 0.3 - i * 1.3, w = bump(u, 0, 0.35, 0.6, 1.0); if (w > 0 && h.free(i as 0 | 1)) { footOut(h, i as 0 | 1, 0, 0, 0.05 * w + (name === 'lag' ? 0.03 : 0), w); c[CH.bodyX] += (i ? 1 : -1) * 0.03 * w; } }
}

/* ---------- channels to joints ---------- */
function apply(c: Chan, rig: Rig) {
  me.rig = rig; const n = me.nodes(rig); applyBase(c, rig);
  B.box(n, c[CH.chestPitch], c[CH.chestYaw], c[CH.chestRoll]); B.dotAt(n, c[CH.eyeX] * 0.055, c[CH.eyeY] * 0.05);
  n.JHandleBack?.quaternion.set(Math.sin(c[LC.handle] / 2), 0, 0, Math.cos(c[LC.handle] / 2)); B.trayAt(n, c[LC.tray], c[LC.trayTip], c[LC.trayRoll]);
  B.petals(n, 'FL', c[LC.openL]); B.petals(n, 'FR', c[LC.openR]);
  glow.ring = clamp(c[CH.light]); glow.up = clamp(c[LC.up]); glow.low = clamp(c[LC.low]); glow.disc = clamp(c[LC.disc]); glow.lamp = clamp(c[LC.lamp]);
}
const HALF: Record<string, number> = { eyeX: 0.06, eyeY: 0.06, handle: 0.02, tray: 0.1, trayTip: 0.12, trayRoll: 0.12, openL: 0.06, openR: 0.06, up: 0.08, low: 0.08, disc: 0.08, lamp: 0.2, light: 0.1 };

export const lantern: Character = {
  id: 'lantern', timing: TIMING.lantern, gait: GAIT.lantern, reach: { ...REACH.lantern, stand: { ground: 0.62, seat: 0.5, shelf: 0.75 } }, limits: {}, channels: [...BASE, ...OWN], deeds,
  signs: [
    { row: 'milestone', marker: 'at_look', from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.12, z: 0 }, heldFor: HOLD }, { row: 'gone', marker: 'at_sole_fr', from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: -0.15 }, heldFor: HOLD },
    { row: 'alarm', marker: 'at_look', from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.12, z: 0 }, heldFor: 1.5 }, { row: 'accept', marker: 'at_look', from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: -0.08, z: 0 }, heldFor: 0.1 }, { row: 'low charge', marker: 'at_look', from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: -0.06, z: 0 }, heldFor: 2 },
  ],
  work(s: Snap, host: Host) { me.host = host; return workOf(s, host); },
  ground, task(s, c, h, props) { me.busy = false; job(s, c, h, props); }, load, face, gesture, react, rest, apply,
  half: (name) => HALF[name] as number,
};
