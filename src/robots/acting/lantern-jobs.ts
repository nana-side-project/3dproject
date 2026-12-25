// What Lantern does with its feet (docs/proposals/look-acting/DESIGN.md 4.3). Short jobs: on three legs, the box moved back over them first, one fore
// foot with its petals open. Jobs of 20 s and more: sat down on the ring, with both fore feet. All of it is a function of the job's own clock,
// so it is right at any rate, after a gap and after a jump. Things it handles are asked for by name of the shared props (stage below).
import { driftShape } from './held';
import { FIND_R } from './kamemaru';
import * as THREE from 'three';
import { CH, type Chan, type Grip, type Hands, type Host, type Props, type Snap, type V3, type Work } from './types';
import { clamp, hk, lerp, sm, sm5, spring, type Spring } from './math';
import { propsOf, type JobProps, type Spot } from './props';
import { LC, bump, foot, footOut, local, me, tip, turnTo, world } from './lantern-self';
import { STAND } from './lantern-body';

const v = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
const PICK = [0.18, 0.36, 0.5, 0.82] as const, PUT = [0.2, 0.58, 0.74, 0.9] as const;
/** From the middle of a thing to its top and its underside, and how high it lies on the sand (items.ts), all at size 1. */
/** (what else it may be carrying lies on the tray: load) */
const FORM: Record<string, { up: number; down: number; lies: number }> = { stone: { up: 0.085, down: 0.056, lies: 0.05 }, coconut: { up: 0.1, down: 0.1, lies: 0.1 } };
const formOf = (k: string) => FORM[k] ?? FORM.stone;

/* ---------- things, by way of the shared props ---------- */
let stage: JobProps | null = null;
const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _r = new THREE.Quaternion(), _e = new THREE.Euler();
const spots: Record<string, Spot> = {};
/** On a marker, upright as at rest, its middle dy over the marker; turned by yaw. */
function on(mark: string, dy: number, yaw = 0): Spot {
  const s = spots[mark] ??= { on: mark, p: v(), q: { x: 0, y: 0, z: 0, w: 1 } }, r = me.rig?.marks[mark]?.rest.q; _q.set(r?.x ?? 0, r?.y ?? 0, r?.z ?? 0, r?.w ?? 1).invert(); _p.set(0, dy, 0).applyQuaternion(_q); s.p.x = _p.x; s.p.y = _p.y; s.p.z = _p.z;
  _q.multiply(_r.setFromEuler(_e.set(0, yaw, 0))); s.q.x = _q.x; s.q.y = _q.y; s.q.z = _q.z; s.q.w = _q.w; return s;
}
const Y = { x: 0, y: 0, z: 0, w: 1 };
const yawQ = (a: number, tilt = 0, roll = 0) => { _q.setFromEuler(_e.set(tilt, a, roll, 'YXZ')); _e.order = 'XYZ'; Y.x = _q.x; Y.y = _q.y; Y.z = _q.z; Y.w = _q.w; return Y; };
/** Thing `key` lying in the world. */
const lay = (key: string, shape: string, p: V3, yaw = 0, size = 1, tilt = 0, roll = 0) => { if (!stage) return; const o = keep(key, p, yawQ(yaw, tilt, roll)); stage.it(key, shape).lies(o.p, o.q, size); };
/** Thing `key` on a marker of its own body, its middle dy over it. */
const hang = (key: string, shape: string, mark: string, dy: number, yaw = 0, size = 1) => { if (!stage) return; const s = on(mark, dy, yaw), o = keep(key, s.p, s.q); stage.it(key, shape).scaled(size).at(mark, o.p, o.q); };
// (the props read the place later in the update: each thing has a record of its own)
const kept: Record<string, { p: V3; q: { x: number; y: number; z: number; w: number } }> = {};
function keep(key: string, p: V3, q: { x: number; y: number; z: number; w: number }) { const o = kept[key] ??= { p: v(), q: { x: 0, y: 0, z: 0, w: 1 } }; o.p.x = p.x; o.p.y = p.y; o.p.z = p.z; o.q.x = q.x; o.q.y = q.y; o.q.z = q.z; o.q.w = q.w; return o; }
/** Where the open tray is now, in the world. */
function trayAt(s: Snap, dy: number, out: V3): V3 {
  const n = me.rig?.marks.at_carry?.node as THREE.Object3D | undefined;
  if (n && !s.jump) { n.getWorldPosition(_p); out.x = _p.x; out.y = _p.y + dy; out.z = _p.z; return out; }
  world(0, 0, 0.48, out); out.y = me.g.y + 0.32 + dy; return out;
}

/* ---------- what it works on, and from where ---------- */
const SITS = /^(catcher|pit|tool|stackwood|assemble|wick|rest)$/;
const longLab = (s: Snap) => s.kind === 'lab' && (s.ends === 'world' || s.dur > 20);
/** It is sat down (or going down, or about to stay down). */
export function seats(s: Snap) {
  if (s.speed > 0.02) return false; if (s.kind === 'base' && s.arrived) return s.t > 2.1 && s.leftSeen > 0.5; if (s.kind === 'study-observe' || s.kind === 'study-rest') return s.arrived;
  return (SITS.test(s.kind) || longLab(s) || s.kind === 'think') && (s.arrived || s.kind === 'rest') && !(s.ends === 'time' && s.leftSeen < 1.1);
}
const grip = (p: V3): Grip => ({ p, along: v(0, 0, 1), out: v(0, -1, 0), r: 0.06, as: 'pinch' });
const work = (thing: string, at: V3, top: number, stand: number, cap: number, count = 0): Work => ({ thing, at, q: { x: 0, y: 0, z: 0, w: 1 }, grips: [grip(v(at.x, at.y + top, at.z))], mark: null, count, tool: null, stand, cap, appears: 'now' });
/** The stone's size as it lies (hers to draw veiled later), and what it works on. */
let size = 1, W: Work | null = null, turnOf = 0;
export function workOf(s: Snap, host: Host): Work | null {
  const g = host.ground(s.tx, s.tz), k = s.kind; W = null;
  if (k === 'fetch') { const it = typeof s.data.n === 'number' ? host.item(s.data.n) : null, f = formOf(s.data.kind === 'coconut' ? 'coconut' : 'stone'); size = it?.s ?? 1; turnOf = it?.ry ?? 0; W = work(s.data.kind === 'coconut' ? 'coconut' : 'stone', v(s.tx, g + f.lies * size, s.tz), f.up * size, 0.62, 0.35); }
  else if (k === 'stack') { const n = host.next('lantern')?.n ?? Number(s.data.n ?? 0), q = host.slot('cairn', n), x = q?.at.x ?? s.tx + 0.7, z = q?.at.z ?? s.tz, y = host.ground(x, z) + (n ? 0.1 + 0.22 * (n - 1) + 0.115 * (1.2 - 0.2 * n) : 0) + 0.056; W = work('cairn', v(x, y, z), 0.085, 0.6, 0.5, n); }
  else if (k === 'store' || k === 'lab' && !longLab(s) || k === 'shelve') { const q = host.slot('shelf', 0); W = q ? work('shelf', q.at, 0.1, 0.62, 1.9) : work('ground', v(s.tx, g + 0.1, s.tz), 0.1, 0.62, 0.35); }
  else if (k === 'pit') W = work('pit', v(s.tx, g, s.tz), 0, 0.56, 0.4);
  else if (/^(catcher|tool|stackwood|assemble|wick)$/.test(k) || k === 'lab') W = work(k, v(s.tx, g, s.tz), 0, 0.5, 0.35);
  return W;
}

/* ---------- a foot's way ---------- */
const A = v(), Bp = v(), C = v(), D = v(), G = v(), P1 = v(), P2 = v(), P3 = v(), DIR = v(), BIT = v();
const copy = (o: V3, a: V3) => { o.x = a.x; o.y = a.y; o.z = a.z; return o; }, set = (o: V3, x: number, y: number, z: number) => { o.x = x; o.y = y; o.z = z; return o; };
/** Where this fore foot stands when it stands. */
const home = (side: 0 | 1, out: V3) => world((side ? -1 : 1) * STAND, 0, STAND, out);
/** From a to b as e goes 0..1, over an arc. */
const way = (a: V3, b: V3, e: number, arc: number) => { const k = e * e * e * (e * (e * 6 - 15) + 10); G.x = lerp(a.x, b.x, k); G.y = lerp(a.y, b.y, k) + arc * Math.sin(Math.PI * k); G.z = lerp(a.z, b.z, k); return G; };
/** The same where e is eased already. */
const along = (a: V3, b: V3, e: number, arc: number) => { G.x = lerp(a.x, b.x, e); G.y = lerp(a.y, b.y, e) + arc * Math.sin(Math.PI * e); G.z = lerp(a.z, b.z, e); return G; };
const open = (c: Chan, side: 0 | 1, k: number) => { c[side ? LC.openR : LC.openL] = clamp(k); c[side ? CH.grip1 : CH.grip0] = 1 - clamp(k); };
/** Shut round the crown of a thing: the tips go down past the sole, as far as its curve asks. */
const HUG: Record<string, number> = { stone: -0.40, coconut: -0.45 };
const hug = (c: Chan, side: 0 | 1, kind: string, k: number) => { c[side ? LC.openR : LC.openL] = lerp(clamp(1 - k), HUG[kind] ?? -0.4, clamp(k)); c[side ? CH.grip1 : CH.grip0] = clamp(k); };
/** How much taller it stands for its tray to pass over the edge of the shelf. */
const overShelf = (dy: number) => W?.thing === 'shelf' ? clamp(W.at.y - me.g.y - 0.32 + dy, 0, 0.13) : 0;
/** The box moved back over the three feet that stay. */
const three = (c: Chan, side: 0 | 1, k: number) => { c[CH.bodyZ] -= 0.075 * k; c[CH.bodyX] += (side ? 1 : -1) * 0.055 * k; c[CH.bodyRoll] += (side ? 1 : -1) * 0.03 * k; };
/** Straight before it, at the height of its dial. */
const ahead = (out: V3) => { world(0, 0, 3, out); out.y = me.g.y + 0.55; return out; };
/** The dot and then the box on a place. */
function see(s: Snap, c: Chan, p: V3, dot: number, box: number) {
  const a = turnTo(s, p), l = local(p, D), pitch = clamp(Math.atan2(0.55 - l.y, Math.max(0.25, Math.hypot(l.x, l.z) - 0.2)), -0.3, 1); c[CH.eyeX] += clamp(a * 2.2, -1, 1) * dot * (1 - 0.6 * box); c[CH.eyeY] -= clamp(pitch * 1.6, -1, 1) * dot; c[CH.chestYaw] += clamp(a, -0.4, 0.4) * box; tip(c, clamp(pitch, -0.3, 0.3) * box);
}

/* ---------- the jobs ---------- */
export function job(s: Snap, c: Chan, h: Hands, props: Props) {
  stage = propsOf(props); const k = s.kind, arrived = s.arrived && s.probe < 0;
  // the slate comes out from under the cradle for the drawing and the pauses in it, and slides back when neither goes on
  const studies = arrived && (k === 'study-draw' || k === 'study-pause'); if (s.jump) { desk.x = studies ? 1 : 0; desk.v = 0; } spring(desk, studies ? 1 : 0, 0.16, Math.max(1e-4, s.dt));
  if (desk.x > 0.01) { c[LC.tray] = clamp(desk.x * 1.02); if (desk.x > 0.5) hang('slate', 'lantern-slate', 'at_carry', 0.012); }
  if (s.probe >= 0 || arrived) stage.look(ahead(D), 0.9, 0, 'job');   // (at its work the box and the dot are the job's own; a talk still takes them)
  if (s.probe >= 0) probe(s, c, h);
  else if (!arrived) { if (s.togo < 1.4 && s.togo > 0 && W) stage.look(W.at, 0.8 * (1 - sm(0.3, 1.3, s.togo)), 0.7, 'goal'); }
  else if (k === 'fetch') fetch(s, c, h); else if (k === 'stack' || k === 'store' || k === 'shelve') put(s, c, h); else if (k === 'base') base(s, c, h);
  else if (k === 'tool') tool(s, c, h); else if (k === 'wick') wick(s, c, h); else if (k === 'assemble') assemble(s, c, h); else if (k === 'stackwood') stackwood(s, c, h); else if (k === 'catcher') catcher(s, c, h); else if (k === 'pit') pit(s, c, h);
  else if (k === 'lab') lab(s, c, h); else if (k === 'explore') explore(s, c); else if (k === 'think' || k === 'study-observe') stars(s, c); else if (studies) draw(s, c, h);
  homeward(s, h);
}
const desk: Spring = { x: 0, v: 0 }, last = [0, 1].map(() => ({ p: v(), w: 0, age: 9 }));
/** A foot whose job is over all at once (cut short, or ended by the world) goes home by a way of its own, out and over, clear of the hip. */
function homeward(s: Snap, h: Hands) {
  for (const i of [0, 1] as const) {
    const o = last[i], g = h.goals[i]; if (s.jump) o.age = 9;
    if (g.w > 0) { if (!g.on) { local(g.p, o.p); o.w = g.w; o.age = 0; } continue; }
    if (o.w < 0.5 || o.age > 0.7) { o.w = 0; continue; }
    o.age += s.dt; const e = sm5(0, 0.6, o.age), x = (i ? -1 : 1) * STAND; world(lerp(o.p.x, x, sm5(0, 0.42, o.age)) + (i ? -1 : 1) * 0.06 * Math.sin(Math.PI * e), 0, lerp(o.p.z, STAND, sm5(0.12, 0.6, o.age)) + Math.max(0, 0.6 - o.p.z) * me.sit * Math.sin(Math.PI * sm5(0, 0.5, o.age)), Bp); Bp.y += lerp(Math.max(0, o.p.y), 0, e) + 0.09 * Math.sin(Math.PI * e); foot(h, i, Bp, 1 - sm(0.8, 1, e));
  }
}
/** How much a thing weighs for him, 0..1: a stone by its real size (the cube of it), a coconut little. */
const massOf = (kind: string, z: number) => (kind === 'coconut' ? 0.22 : 0.92) * clamp(z * z * z, 0.4, 1.6);
let borne = 0;
/** The way it carries: the tray out and level, 3 cm lower, leaning a little back against the weight; it gives as each pair takes the load. */
export function load(s: Snap, c: Chan) {
  if (me.busy) return; const f = formOf(s.holding), w = me.g.walk; if (!s.arrived && s.togo < 1.2) c[CH.bodyY] += overShelf(0.05) * (1 - sm(0.25, 1.1, s.togo)); c[LC.tray] = 1; c[CH.bodyY] -= 0.03; c[CH.bodyPitch] -= 0.035;
  if (FORM[s.holding]) {   // back from it and low; at each pair's step the box sinks, and tips over the side that bears; now and then it is hitched back up
    const m = massOf(s.holding, size), a = w.phase * Math.PI * 2; borne = s.jump ? 0 : borne + s.dt; const x = borne % 3.7, dip = bump(x, 2.7, 2.95, 2.97, 3.15) * m, up = bump(x, 3.05, 3.2, 3.25, 3.65) * m;
    c[CH.bodyY] -= (0.045 + 0.022 * w.k * (0.5 - 0.5 * Math.cos(2 * a + 0.6))) * m + 0.03 * dip - 0.012 * up; c[CH.bodyZ] -= 0.035 * m; c[CH.bodyPitch] -= (0.075 + 0.05 * up) * m; c[CH.bodyRoll] += 0.085 * Math.sin(a) * w.k * m; c[CH.bodyX] += 0.02 * Math.sin(a) * w.k * m; c[LC.trayTip] += 0.04 * dip - 0.05 * up;
  } c[LC.trayTip] += 0.03 - 0.02 * w.k * Math.cos(w.phase * Math.PI * 4);
  if (FORM[s.holding]) hang('held', s.holding, 'at_carry', f.down * size, turnOf - me.g.head, size);
  else if (s.holding === 'wood') hang('held', 'wood', 'at_carry', 0.05, 0.12);   // (given to it, or brought for the pier: across the tray, between the fore legs)
  else if (s.holding === 'drift') hang('held', driftShape(s), 'at_carry', (FIND_R[Math.max(0, s.findKind)] ?? 0.09) * 0.8);
}
/** Trying the footing: weight back, one fore foot out and slowly down on the true ground, pressed; then the box comes over it, or draws away. */
function probe(s: Snap, c: Chan, h: Hands) {
  const p = s.probe, k = bump(p, 0.02, 0.24, 0.72, 0.98), out = sm5(0.14, 0.5, p) * (1 - sm5(0.78, 1, p)), up = bump(p, 0.12, 0.26, 0.36, 0.56) + bump(p, 0.78, 0.88, 0.9, 1), press = bump(p, 0.53, 0.6, 0.72, 0.8);
  me.busy = true; c[CH.bodyZ] -= 0.08 * k - 0.13 * press; c[CH.bodyX] += 0.045 * k; c[CH.eyeY] -= 0.9 * bump(p, 0, 0.1, 0.85, 1); c[CH.eyeX] -= 0.4 * k; tip(c, 0.3 * bump(p, 0.05, 0.25, 0.75, 0.98)); c[CH.chestYaw] -= 0.15 * k; c[CH.bodyPitch] += 0.09 * press; c[CH.bodyRoll] += 0.05 * press; c[CH.bodyY] -= 0.02 * k + 0.04 * press;
  // (from where it stands to the true ground ahead, whatever step lies between: straight, and lifted)
  home(1, A); world(-STAND - 0.05, 0, STAND + 0.17, Bp); G.x = lerp(A.x, Bp.x, out); G.z = lerp(A.z, Bp.z, out); G.y = lerp(A.y, Bp.y, out) + 0.085 * up + 0.05 * bump(out, 0, 0.5, 0.5, 1); foot(h, 1, G, sm(0.1, 0.16, p) * (1 - sm(0.97, 1, p)));
}
function fetch(s: Snap, c: Chan, h: Hands) {
  if (!W) return; me.busy = true; const u = s.p, [a, b, g, l] = PICK, kind = W.thing, f = formOf(kind), at = W.at, side: 0 | 1 = local(at, D).x > 0.03 ? 0 : 1, top = f.up * size;
  C.x = at.x; C.y = at.y + top; C.z = at.z; home(side, A); trayAt(s, (f.down + f.up) * size, Bp);
  see(s, c, at, sm(0, 0.06, u) * (1 - sm(0.6, 0.8, u)), 0.8 * sm(0.03, a, u) * (1 - sm(g, l, u)));
  three(c, side, sm5(0.02, a, u) * (1 - sm5(l + 0.02, 1, u))); c[LC.tray] = sm(0, 0.3, u);
  // the weight comes onto it as the stone leaves the ground, then onto the tray
  const lifts = sm5(g, g + 0.08, u), hang1 = bump(u, g - 0.03, g + 0.07, l - 0.06, l + 0.03), bite = bump(u, b, b + 0.05, g - 0.06, g); c[CH.bodyY] -= 0.03 * lifts + 0.035 * hang1 + 0.025 * bite; c[CH.bodyRoll] += (side ? -1 : 1) * -0.09 * hang1; c[CH.bodyPitch] += 0.05 * hang1 + 0.04 * bite; c[CH.bodyPitch] -= 0.035 * lifts; c[LC.trayTip] += 0.05 * bump(u, l - 0.02, l + 0.02, l + 0.03, l + 0.12) + 0.03 * sm(l - 0.02, l + 0.05, u);
  // (what it weighs: gripped, a first try that does not move it, the legs set wide and low; then the box goes back and up, and the stone comes after)
  const m = massOf(kind, size), tries = bump(u, b + 0.02, g - 0.05, g - 0.03, g), hauls = bump(u, g - 0.02, g + 0.1, l - 0.12, l + 0.02), takes = bump(u, l - 0.03, l + 0.035, l + 0.05, l + 0.17);
  c[CH.bodyZ] -= (0.05 * tries + 0.07 * hauls) * m; c[CH.bodyPitch] -= (0.05 * tries + 0.11 * hauls) * m; c[CH.bodyRoll] += (side ? 1 : -1) * 0.10 * hauls * m; c[CH.bodyY] -= (0.03 * tries + 0.03 * hauls + 0.075 * takes + 0.045 * sm(l, l + 0.05, u)) * m; c[CH.bodyPitch] += 0.10 * takes * m - 0.075 * sm(l + 0.05, 1, u) * m; c[CH.bodyZ] -= 0.035 * sm(l, 1, u) * m; borne = 0;
  // it goes down to the stone, the tray's lip tipped to it: a short way through the air; and stands up under the load
  const down = sm5(0.04, b, u) * (1 - sm5(l - 0.14, 1, u)); c[CH.bodyY] -= 0.15 * down; c[LC.trayTip] += 0.1 * bump(u, 0.2, b, l - 0.1, l + 0.04); c[CH.bodyZ] -= 0.03 * down;
  const w = sm5(0.06, 0.1, u) * (1 - sm(0.985, 1, u));
  // over it half open, waiting a moment; then down; shut; up and over onto the tray; open; home
  if (u < b) { const e = clamp((u - 0.1) / (b - 0.1)); foot(h, side, way(A, C, e, 0.2), w); open(c, side, 0.45 * sm(0.1, 0.2, u) + 0.55 * sm(0.24, 0.32, u)); }
  else if (u < g) { foot(h, side, C, w, true); hug(c, side, kind, sm(b, g - 0.01, u)); }
  else if (u < l) { const e = (u - g) / (l - g); way(C, Bp, sm(0.16 + 0.16 * m, 1, e), 0.07); G.y += 0.025 * sm(0, 0.25, e) * (1 - sm(0.7, 1, e)); foot(h, side, G, w, true); hug(c, side, kind, 1); }
  else { const e = (u - l) / (1 - l); foot(h, side, way(Bp, A, sm(0.12, 0.98, e), 0.08), w, false); if (e < 0.3) hug(c, side, kind, 1 - sm(0, 0.15, e)); else open(c, side, 1 - sm(0.4, 0.9, e)); }
  const yaw = turnOf - me.g.head; const it = Number(s.data.n ?? -1); if (it >= 0) me.host?.veil(it, u >= b);   // (from the touch on it is the copy that is drawn)
  if (u < b) { if (it < 0) lay('held', kind, at, turnOf, size); } else if (u < g) lay('held', kind, at, turnOf, size); else if (u < l) hang('held', kind, side ? 'at_foot_fr' : 'at_foot_fl', -top, yaw + (side ? 1 : -1) * Math.PI / 4, size); else hang('held', kind, 'at_carry', f.down * size, yaw, size);
}
function put(s: Snap, c: Chan, h: Hands) {
  if (!W) return; me.busy = true; const u = s.p, [a, b, o, q] = PUT, kind = s.kind === 'store' ? 'coconut' : FORM[s.holding] ? s.holding : 'stone', f = formOf(kind), nut = kind === 'coconut', side: 0 | 1 = local(W.at, D).x > 0.03 ? 0 : 1, top = f.up * size;
  C.x = W.at.x; C.y = W.at.y + (W.thing === 'cairn' ? (size - 1) * 0.056 : 0) + top; C.z = W.at.z; if (W.thing === 'shelf') C.y = W.at.y + (f.down + f.up) * size; home(side, A); trayAt(s, (f.down + f.up) * size, Bp);
  const high = clamp(C.y - me.g.y - 0.5, 0, 0.45); see(s, c, C, sm(0, 0.1, u), 0.8 * sm(0.14, 0.4, u) * (1 - sm(q, 1, u) * 0.4)); three(c, side, sm5(0, a, u) * (1 - sm5(o + 0.04, q + 0.04, u)));
  c[CH.bodyY] += (W.thing === 'shelf' ? 0 : 0.32 * high) * sm5(a, b, u) * (1 - sm5(q, 1, u)) - 0.03 * (1 - sm5(b, o, u)); c[LC.tray] = 1 - sm(a + 0.03, b - 0.12, u);
  // low down for a low place, tall before a shelf
  const deep = clamp(0.32 - (C.y - me.g.y)) * 0.5; c[CH.bodyY] -= deep * sm5(a, b, u) * (1 - sm5(o, 1, u)); c[CH.bodyY] += overShelf(0.05) * (1 - sm5(o, 1, u));
  const press = bump(u, b, b + 0.05, b + 0.08, o); c[CH.bodyZ] += 0.03 * press; c[CH.bodyPitch] += 0.03 * press - 0.03 * (1 - sm(b, o, u));
  { const m = massOf(kind, size), hi = sm(0.02, 0.2, high), on = 1 - sm(lerp(b - 0.04, a, hi), lerp(b + 0.06, b - 0.05, hi), u), low = (1 - hi) * bump(u, a, lerp(a, b, 0.4), b - 0.02, b + 0.08), eased = bump(u, o, o + 0.08, o + 0.12, o + 0.3);   // (against its weight all the way down; then the box comes up, lighter)
    c[CH.bodyPitch] -= (0.075 * on + 0.06 * low) * m; c[CH.bodyZ] -= (0.035 * on + 0.04 * low) * m; c[CH.bodyY] -= (0.045 * on + 0.03 * low - 0.04 * eased) * m; c[CH.bodyRoll] += (side ? 1 : -1) * 0.08 * low * m; }
  // it is only taken from a thing that will stay: a coconut keeps the petals round it to the end, when the island judges it
  const w = sm5(0.02, 0.06, u) * (nut ? 1 : 1 - sm(0.985, 1, u)), stay = nut ? 1.01 : o - 0.02;
  if (u < a - 0.05) { foot(h, side, way(A, Bp, clamp((u - 0.03) / (a - 0.08)), 0.1), w); open(c, side, sm(0.04, 0.12, u)); }
  else if (u < a) { foot(h, side, Bp, w, true); hug(c, side, kind, sm(a - 0.05, a - 0.005, u)); }
  else if (u < b) { foot(h, side, way(Bp, C, sm(0, 1, (u - a) / (b - a)), 0.12), w, true); hug(c, side, kind, 1); }
  else if (u < stay) { foot(h, side, C, w, true); hug(c, side, kind, 1); }
  else { const e = (u - stay) / (1 - stay); foot(h, side, way(C, A, sm(0.1, 0.72, e), 0.1), w); if (e < 0.25) hug(c, side, kind, 1 - sm(0, 0.12, e)); else open(c, side, 1 - sm(0.4, 0.7, e)); }
  // is it level? from the one side, and from the other
  if (!nut) { const m = bump(u, 0.78, 0.84, 0.87, 0.93) - bump(u, 0.88, 0.94, 0.97, 1); c[CH.chestRoll] += 0.14 * m; c[CH.bodyX] += 0.05 * m; }
  const yaw = turnOf - me.g.head, face = me.g.head + yaw; if (u < a) hang('held', kind, 'at_carry', f.down * size, yaw, size); else if (u < b) hang('held', kind, side ? 'at_foot_fr' : 'at_foot_fl', -top, yaw + (side ? 1 : -1) * Math.PI / 4, size); else { C.y -= top; lay('held', kind, C, face, size); }
}
/** The stone for the pier's foot: set on the sand, both fore feet on it, one long shove; it rolls. */
function base(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const t = s.t, f = formOf('stone'), top = f.up * size, z0 = 0.6, r = 0.056 * size; c[CH.eyeY] -= 0.6; home(1, A); trayAt(s, (f.down + f.up) * size, Bp); world(0, r + top, z0, C);
  const left = s.leftSeen, go = sm5(1.2, 0.8, left), roll = left < 1.0 ? (1.0 - left) ** 2 * 1.6 + (1.0 - left) * 0.7 : 0, push = 0.16 * go;
  c[LC.tray] = 1 - sm(0.8, 1.5, t); three(c, 1, sm5(0, 0.4, t) * (1 - sm5(1.9, 2.5, t))); tip(c, 0.24 * sm(0.3, 0.9, t));
  if (t < 2.5) {
    const w = sm5(0.05, 0.2, t) * (1 - sm(2.4, 2.5, t));
    if (t < 0.5) foot(h, 1, way(A, Bp, clamp((t - 0.05) / 0.4), 0.1), w); else if (t < 0.65) foot(h, 1, Bp, w, true); else if (t < 1.75) foot(h, 1, way(Bp, C, (t - 0.65) / 1.1, 0.12), w, true); else if (t < 2) foot(h, 1, C, w, true); else foot(h, 1, way(C, A, (t - 2) / 0.48, 0.08), w);
    open(c, 1, t < 0.5 ? sm(0.1, 0.3, t) : t < 2 ? 1 - 0.75 * sm(0.5, 0.62, t) : 0.25 + 0.75 * sm(1.95, 2.05, t) - sm(2.2, 2.45, t));
  } else {
    // sat down behind it: one foot, then the other, against its near side; the box draws back, and then all of it goes into the shove
    const back = sm(1.7, 1.25, left) * (1 - go); c[CH.bodyZ] += 0.05 * go * sm(0.5, 0.8, left) - 0.05 * back; c[CH.bodyPitch] += 0.1 * go * sm(0.3, 0.8, left) - 0.06 * back;
    for (const i of [0, 1] as const) { const d = 2.6 + i * 0.5; home(i, A); world((i ? -1 : 1) * 0.075, 0.095 * size, z0 - 0.07 + push, Bp); const off = sm5(0.75, 0.15, left); if (off > 0) { way(Bp, A, off, 0.06); foot(h, i, G, 1 - sm(0.12, 0, left)); } else { const e = clamp((t - d) / 0.7); foot(h, i, way(A, Bp, e, 0.1), sm5(d, d + 0.12, t), e >= 1); } open(c, i, 0.7 * sm(d, d + 0.4, t) * (1 - off)); }
  }
  if (t < 0.65) hang('held', 'stone', 'at_carry', f.down * size, turnOf - me.g.head, size); else if (t < 1.75) hang('held', 'stone', 'at_foot_fr', -top, turnOf - me.g.head + Math.PI / 4, size);
  else { const z = push + Math.max(0, roll); world(0, r, z0 + z, D); lay('held', 'stone', D, me.g.head, size, z / 0.09); see(s, c, D, sm(0, 1, z * 2), 0); }
}

/* ---------- sat down, both fore feet ---------- */
interface Bout { i: number; u: number; n: number; r: number; side: number }
const B: Bout = { i: 0, u: 0, n: 0, r: 0, side: 1 };
/** n strokes of `period` seconds, then a look at it for `pause`, from the one side and next time from the other. r: 0..1 in the pause, else 0. */
function bout(t: number, period: number, n: number, pause = 2.6): Bout {
  const T = n * period + pause, i = Math.max(0, Math.floor(t / T)), k = Math.max(0, t - i * T); B.i = i; B.side = i % 2 ? -1 : 1; B.n = Math.min(n - 1, Math.floor(k / period)); if (k < n * period) { B.u = (k / period) % 1; B.r = 0; } else { B.u = 0; B.r = (k - n * period) / pause; } return B;
}
/** The look in the pause: the dot, then the box round to that side, and the ring once full (it has seen what it wanted). */
function inspect(b: Bout, c: Chan) { const k = bump(b.r, 0.12, 0.36, 0.7, 0.95); c[CH.eyeX] += b.side * 0.8 * bump(b.r, 0.02, 0.12, 0.5, 0.9); c[CH.chestRoll] += b.side * 0.15 * k; c[CH.bodyX] += b.side * 0.05 * k; c[CH.chestYaw] -= b.side * 0.16 * k; c[CH.bodyPitch] += 0.06 * k; c[CH.light] = lerp(c[CH.light], 1, bump(b.r, 0.3, 0.45, 0.5, 0.8)); }
/** From standing to the first touch, and at the end home again: how far the feet are at their work. */
const atIt = (s: Snap, from = 1.1) => sm5(from, from + 1, s.t) * (s.ends === 'time' ? sm5(0.9, 1.9, s.leftSeen) : 1);
/** A foot at local x, y, z of the work, as far as it is at it. */
function hand(h: Hands, c: Chan, side: 0 | 1, x: number, y: number, z: number, k: number, touch: boolean, o = 0.3) { home(side, A); world(x, y, z, Bp); foot(h, side, along(A, Bp, k, 0.12), k > 0 ? sm5(0, 0.12, k) : 0, touch && k >= 1); open(c, side, o * k); }
const bow = (c: Chan, k: number, a = 0.26) => { tip(c, a * k); c[CH.eyeY] -= 2 * a * k; };

function tool(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const k = atIt(s), b = bout(Math.max(0, s.t - 2.4), 2.4, 6), on = b.r > 0 || s.t < 2.4 ? 0 : 1, u = b.u, cut = sm(0.12, 0.62, u) - sm5(0.7, 1, u), up = on * (1 - sm(0, 0.1, u) + sm(0.62, 0.72, u)); bow(c, k);
  const y = 0.075, x = 0.0 - 0.24 * cut * on; hand(h, c, 0, 0.16, y + 0.03, 0.5, k, true, 0.35); hand(h, c, 1, x, y + 0.034 + 0.05 * up + (on ? 0 : 0.05), 0.5, k, up < 0.01 && !!on, 0.3);
  c[CH.eyeX] -= 0.35 * cut * on * k; c[CH.chestYaw] -= 0.1 * cut * on; c[CH.bodyRoll] += 0.018 * cut * on; c[CH.bodyX] -= 0.02 * cut * on; inspect(b, c);
  world(0, y, 0.5, D); lay('bamboo', 'bamboo', D, me.g.head, 1, b.i * 1.05 + 1.05 * sm5(0.3, 0.7, b.r), 0); if (k >= 0.6) hang('blade', 'blade', 'at_foot_fr', -0.012);
  if (on && u > 0.2 && u < 0.6 && stage && Math.floor((s.t - s.dt) * 7) !== Math.floor(s.t * 7)) { world(x - 0.02, y + 0.03, 0.5, D); world(-0.3, 0.2, 0.62, C); stage.bits.fly(1, D, set(DIR, C.x - D.x, 0.6, C.z - D.z), set(BIT, 0.05, 0.004, 0.012), 0xd8c98a, me.g.y, Math.floor(s.t * 7), 0.5); }
}
/** Fibre rolled between two feet: they pass each other, and pass back lifted apart. */
function wick(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const k = atIt(s), b = bout(Math.max(0, s.t - 2.4), 1.9, 8), q = b.r > 0 ? 0 : sm(0.05, 0.6, b.u) - sm5(0.66, 1, b.u), gap = b.r > 0 ? 0 : bump(b.u, 0.6, 0.7, 0.92, 1), y = 0.13; bow(c, k);
  hand(h, c, 0, 0.052 + 0.02 * gap, y, 0.46 + 0.07 * q, k, gap < 0.01, 0.1); hand(h, c, 1, -0.052 - 0.02 * gap, y, 0.53 - 0.07 * q, k, gap < 0.01, 0.1); inspect(b, c); c[CH.bodyYaw] += 0.02 * q;
  world(0, y - 0.03, 0.495, D); lay('cord', 'cord', D, me.g.head + b.n * 1.7 + 2.4 * q, 1);
}
/** Two pieces, one a foot, brought together and held; then laid down and looked at. */
function assemble(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const k = atIt(s), T = 21, i = Math.floor(Math.max(0, s.t - 2.4) / T), t = Math.max(0, s.t - 2.4) - i * T, last = s.dur - 2.4 - (i + 1) * T < 4, up = bump(t, 1.2, 3.2, 14, 16), join = sm5(3.6, 7, t) * (1 - (last ? 0 : sm5(16.4, 18.4, t))), press = bump(t, 7, 7.5, 11.5, 12.5); bow(c, k);
  const y = 0.12 + 0.12 * up, x = lerp(0.19, 0.075, join); hand(h, c, 0, x, y, 0.5, k, t < 16 && t > 0.6, 0.35); hand(h, c, 1, -x, y, 0.5, k, t < 16 && t > 0.6, 0.35);
  c[CH.bodyPitch] += 0.03 * press; c[CH.light] = lerp(c[CH.light], 1, bump(t, 8, 8.4, 9, 10.4)); B.r = clamp((t - 16.2) / 3.4); B.side = i % 2 ? -1 : 1; inspect(B, c); c[CH.chestRoll] += 0.1 * (bump(t, 12.2, 12.7, 13, 13.6) - bump(t, 13, 13.5, 13.9, 14.4));
  world(x - 0.02, y - 0.045, 0.5, D); lay('half', 'jar', D, me.g.head, 0.55, 0, -Math.PI / 2); world(-x + 0.02, y - 0.045, 0.5, D); lay('half2', 'jar', D, me.g.head, 0.55, 0, Math.PI / 2);
}
/** One log at a time from beside it onto the heap. */
function stackwood(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const k = atIt(s), n = Math.max(1, Number(s.data.n ?? Math.round((s.dur - 60) / 20))), T = (s.dur - 5) / n, i = Math.min(n - 1, Math.max(0, Math.floor((s.t - 2.4) / T))), t = clamp(s.t - 2.4 - i * T, 0, T), row = (j: number) => ({ x: 0.13 - (j % 3) * 0.1 - (j > 2 ? 0.05 : 0), y: 0.05 + Math.floor(j / 3) * 0.085 }), to = row(i);
  const a = T * 0.2, b = T * 0.32, d = T * 0.62, e = T * 0.7, f = T * 0.86; world(-0.36, 0.05 + 0.05, 0.44, C); world(to.x, to.y + 0.05, 0.52, D); const cx = copy(P1, C), dx = copy(P2, D); home(1, A); let p: V3 = A;
  const w = k, touch = t > a && t < e; if (t < a) p = way(i ? cx : A, cx, t / a, i ? 0.06 : 0.12); else if (t < b) p = cx; else if (t < d) p = way(cx, dx, (t - b) / (d - b), 0.12); else if (t < e) p = dx; else p = way(dx, cx, clamp((t - e) / (f - e)), 0.1);
  const q = copy(P3, p); foot(h, 1, q, w > 0 ? 1 : 0, touch && w >= 1); open(c, 1, touch ? 0.3 : 0.9); hand(h, c, 0, 0.24, 0.06, 0.5, k, false, 0.2); three(c, 1, 0.3 * k); bow(c, k);
  const see1 = t < b ? 1 - sm(b * 0.8, b, t) : 0; c[CH.eyeX] -= 0.8 * see1 * k; c[CH.chestYaw] -= 0.3 * see1 * k; c[CH.bodyRoll] -= 0.03 * bump(t, b - 0.3, b, d - 0.4, d);
  const down = 0.05; for (let j = 0; j < i; j++) { const r = row(j); world(r.x, r.y, 0.52, D); if (i - j < 6) lay('log' + j % 6, 'log' + j % 6, D, me.g.head + 0.12 * (hk(5, j) - 0.5)); }
  const held = t > b - 0.3 && t < e; if (held) hang('log' + i % 6, 'log' + i % 6, 'at_foot_fr', -down, Math.PI / 4); else { D.x = t < b ? cx.x : dx.x; D.y = (t < b ? cx.y : dx.y) - down; D.z = t < b ? cx.z : dx.z; lay('log' + i % 6, 'log' + i % 6, D, me.g.head); }
  if (t >= e) { B.r = clamp((t - e) / (T - e)); B.side = i % 2 ? 1 : -1; inspect(B, c); }
}
/** The rain catcher: four poles from the tray set upright, then leaves laid over them. */
function catcher(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const k = atIt(s, 0.7), T = 2.5, i = Math.min(5, Math.max(0, Math.floor((s.t - 1.7) / T))), t = clamp((s.t - 1.7 - i * T) / T), side = (i % 2) as 0 | 1, X = [0.17, -0.17, 0.17, -0.17, 0.08, -0.08], Z = [0.68, 0.68, 0.46, 0.46, 0.57, 0.57]; bow(c, k, 0.2);
  c[LC.tray] = sm(0.4, 1.4, s.t) * (1 - sm(16, 17, s.t)); trayAt(s, 0.05, C); const tr = copy(P1, C); world(X[i], i < 4 ? 0.3 : 0.36, Z[i], D); const to = copy(P2, D), e = t < 0.3 ? 0 : clamp((t - 0.36) / 0.36), done = s.t > 1.7 + 6 * T;
  home(side, A); const p = done ? A : t < 0.3 ? way(i < 2 ? A : tr, tr, t / 0.3, 0.05) : t < 0.8 ? way(tr, to, e, 0.12) : way(to, tr, (t - 0.8) / 0.2, 0.05), q = copy(P3, p); foot(h, side, q, k > 0 && !done ? sm(0, 0.1, s.t < 4.2 ? t : 1) : 0, t > 0.32 && t < 0.78 && k >= 1); open(c, side, t > 0.3 && t < 0.78 ? 0.2 : 0.8);
  c[CH.eyeX] += (side ? -0.5 : 0.5) * k; c[CH.chestYaw] += (side ? -1 : 1) * 0.1 * bump(t, 0.3, 0.5, 0.8, 1); c[CH.bodyY] -= 0.012 * bump(t, 0.7, 0.74, 0.76, 0.86);
  for (let j = 0; j < 6; j++) { if (j > i || j === i && t < 0.3) continue; const lies = j < i || t >= 0.78, shape = j < 4 ? 'pole' + j : 'leaf' + (j - 4); if (lies) { world(X[j], j < 4 ? 0.15 : 0.31, Z[j], D); lay('part' + j, shape, D, me.g.head + (j > 3 ? (j - 4.5) * 0.5 : 0)); } else hang('part' + j, shape, side ? 'at_foot_fr' : 'at_foot_fl', j < 4 ? -0.15 : -0.03); }
}
/** Digging: both feet down into the hole, drawn back full, thrown out to the sides; the hole is as deep as the island has it. */
function pit(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const share = clamp(Number(s.data.share ?? s.p)), big = 0.45 + 0.55 * share, deep = 0, k = atIt(s), b = bout(Math.max(0, s.t - 2.2), 2.2, 7), u = b.u, on = b.r > 0 ? 0 : 1, in1 = on * bump(u, 0.05, 0.34, 0.5, 0.72), pull = on * (sm5(0.34, 0.62, u) - sm5(0.86, 1, u)), out = on * bump(u, 0.6, 0.76, 0.8, 0.98); bow(c, k);
  for (const i of [0, 1] as const) { const x = (i ? -1 : 1) * (0.085 + 0.2 * out); hand(h, c, i, x, 0.09 + 0.05 * out - (0.09 + deep) * in1 + 0.012 * in1 + 0.1 * bump(u, 0.34, 0.5, 0.86, 1) * on * big, 0.62 - 0.13 * pull, k, u > 0.32 && u < 0.36 && !!on, 0.7 * (1 - in1 * 0.4)); }
  world(0, 0, 0.62, D); lay('hole', 'hole', D, me.g.head, big); lay('pit', 'pit', D, me.g.head, big * 0.98);
  c[CH.bodyPitch] += 0.07 * in1 * k; c[CH.bodyZ] += 0.02 * in1 - 0.03 * pull; c[CH.bodyY] += 0.012 * pull; inspect(b, c); c[LC.lamp] = Math.max(c[LC.lamp], b.r > 0 ? 1 : 0);
  if (on && k >= 1 && stage && (u - s.dt / 2.2) < 0.74 && u >= 0.74) for (const i of [1, -1]) { world(i * 0.26, 0.12, 0.5, D); world(i * 0.7, 0.4, 0.3, C); stage.bits.fly(5, D, set(DIR, C.x - D.x, 0.9, C.z - D.z), set(BIT, 0.035, 0.03, 0.035), 0xb9a688, me.g.y, b.i * 50 + b.n * 2 + (i > 0 ? 1 : 0), 0.7); }
}
/** Clay and fire: what the hand does is what the process says; watching it only leans in when something is noted (see react). */
function lab(s: Snap, c: Chan, h: Hands) {
  const op = String(s.data.op ?? '');
  if (!longLab(s)) {
    if (!W) return; me.busy = true; const u = s.p, k = bump(u, 0.12, 0.3, 0.5, 0.66), p = W.at, side: 0 | 1 = local(p, D).x > 0.03 ? 0 : 1; see(s, c, p, sm(0, 0.06, u), 0.7 * sm(0.05, 0.2, u)); three(c, side, sm5(0.04, 0.16, u) * (1 - sm5(0.6, 0.72, u))); home(side, A); C.x = p.x; C.y = p.y + 0.1; C.z = p.z;
    foot(h, side, way(A, C, k, 0.14), sm5(0.1, 0.16, u) * (1 - sm(0.64, 0.68, u)), k >= 1); open(c, side, 0.6 * k); const r = sm(0.7, 0.9, u) * 2 - 1, on = bump(u, 0.66, 0.7, 0.92, 0.98); c[CH.eyeX] -= r * on; c[CH.chestYaw] += -r * 0.14 * on; return;
  }
  const k = atIt(s), t = Math.max(0, s.t - 2.4);
  if (op === 'knead') {
    me.busy = true; const b = bout(t, 1.6, 8), on = b.r > 0 ? 0 : 1, d = on * bump(b.u, 0.02, 0.4, 0.5, 0.85), f = on * bump(b.u, 0.55, 0.75, 0.85, 1), turn = Math.floor(b.n / 2) * Math.PI / 2 + (b.n % 2 ? sm5(0.55, 0.95, b.u) * Math.PI / 2 * on : 0), y = 0.115 - 0.035 * d; bow(c, k);
    hand(h, c, 0, 0.062, y, 0.47 + 0.06 * d - 0.03 * f, k, f < 0.01, 0.55); hand(h, c, 1, -0.062, y, 0.47 + 0.06 * d - 0.03 * f, k, f < 0.01, 0.55); c[CH.bodyPitch] += 0.055 * d; c[CH.bodyY] -= 0.012 * d; c[CH.bodyZ] += 0.02 * d; inspect(b, c); world(0, 0.055 - 0.012 * d, 0.51, D); lay('clay', 'clay', D, me.g.head + turn, 1 + 0.06 * d);
  } else if (op === 'coil') {
    me.busy = true; const b = bout(t, 3.2, 6), on = b.r > 0 ? 0 : 1, share = clamp(Number(s.data.share ?? 0.4)), a = on * (sm(0.05, 0.75, b.u) - sm5(0.8, 1, b.u)), lifted = on * bump(b.u, 0.74, 0.82, 0.92, 1), y = 0.05 + 0.13 * share, r = 0.085; bow(c, k);
    const w = -0.5 + 1.1 * a; hand(h, c, 1, -Math.cos(w) * r, y + 0.05 + 0.04 * lifted, 0.52 - Math.sin(w) * r, k, lifted < 0.01, 0.4); const q = -0.4 + 1.1 * a; hand(h, c, 0, Math.cos(q) * 0.135, 0.06 + 0.03 * lifted, 0.52 + Math.sin(q) * 0.12, k, lifted < 0.01, 0.3); inspect(b, c); c[CH.eyeX] += 0.3 * (0.5 - a) * on;
    world(0, 0, 0.52, D); lay('pot', 'pot', D, me.g.head - (b.i * 6 + b.n + a) * 1.1, 1);
  } else if (op === 'soak') {
    me.busy = true; const T = 14, i = Math.floor(t / T), q = t - i * T, dip = bump(q, 1, 2.2, 3.4, 4.6), stir = Math.sin(q * 3) * dip; bow(c, k * (0.4 + 0.6 * sm(0, 1, q) * (1 - sm(6, 7, q)))); hand(h, c, 1, -0.05 + 0.03 * stir, 0.24 - 0.15 * dip, 0.52 + 0.02 * stir, k, false, 0.5 * (1 - dip)); B.r = clamp((q - 5) / 3); B.side = i % 2 ? -1 : 1; inspect(B, c); world(0, 0, 0.52, D); lay('jar', 'jar', D, me.g.head, 1);
  } else { bow(c, k, -0.05); if (s.look) see(s, c, s.look, 0.5 * k, 0.6 * k); }
}

/* ---------- looking ---------- */
/** Three looks: the ground near by, half way, far off; each time to another side. The dot first, the box after, the whole of it a little lower for the near one. */
function explore(s: Snap, c: Chan) {
  const T = 5.2, i = Math.floor(s.t / T), u = s.t / T - i, a = (n: number) => (n % 3 - 1) * 0.36 * (Math.floor(n / 3) % 2 ? -1 : 1), p = (n: number) => n < 0 ? 0 : [0.26, 0.1, -0.06][n % 3], y = (n: number) => n < 0 ? 0 : [-0.07, 0, 0.05][n % 3], d = sm(0.02, 0.14, u), b = sm5(0.1, 0.4, u), was = i ? a(i - 1) : 0;
  c[CH.eyeX] += clamp((lerp(was, a(i), d) - lerp(was, a(i), b)) * 3, -1, 1); c[CH.eyeY] -= lerp(p(i - 1), p(i), d) * 2.4; c[CH.chestYaw] += lerp(was, a(i), b); tip(c, lerp(p(i - 1), p(i), b)); c[CH.bodyY] += lerp(y(i - 1), y(i), b); c[CH.light] = lerp(c[CH.light], 1, 0.7 * bump(u, 0.6, 0.68, 0.72, 0.86));
}
/** The star watch: sat down, the box tipped back, a small step on every half minute or so; a found star shows on the ring once. */
function stars(s: Snap, c: Chan) {
  const k = sm(0.6, 2.4, s.t) * (s.ends === 'time' ? sm(0.3, 1.6, s.leftSeen) : 1), T = 26, i = Math.floor(s.t / T), u = s.t - i * T, at = (n: number) => n < 0 ? 0 : (hk(31, n) - 0.5) * 0.7, up = (n: number) => 0.27 + 0.05 * hk(37, n), e = sm5(0.3, 1.5, u), d = sm(0, 0.25, u);
  c[CH.eyeY] += (0.7 - 0.3 * bump(u, 9, 9.3, 12, 12.6)) * k; c[CH.eyeX] += (clamp((lerp(at(i - 1), at(i), d) - lerp(at(i - 1), at(i), e)) * 2.5, -1, 1) + 0.35 * bump(u, 9, 9.3, 12, 12.6)) * k; c[CH.chestYaw] += lerp(at(i - 1), at(i), e) * k; tip(c, -lerp(up(Math.max(0, i - 1)), up(i), e) * k);
  c[CH.light] = lerp(c[CH.light], 0.35, k); c[CH.light] = lerp(c[CH.light], 0.9, k * bump(u, 14, 14.5, 14.9, 16));
}
/** The star chart: six stars and the lines between them, on the slate it holds out before it. x to its left, z from its near edge (m). */
export const MARKS: readonly (readonly [number, number])[] = [[0.085, 0.045], [0.043, 0.09], [-0.018, 0.068], [-0.077, 0.128], [-0.035, 0.175], [0.056, 0.152]];
export const chart = { stars: 0, lines: 0 };
function draw(s: Snap, c: Chan, h: Hands) {
  me.busy = true; const k = sm(0.1, 0.9, s.t) * (s.ends === 'time' ? sm(0.2, 1, s.leftSeen) : 1), pause = s.kind === 'study-pause', t = Math.max(0, s.t - 1.7), T = 14, q = t % T, i = Math.min(5, Math.floor(q / 1.9)), u = Math.min(1, q / 1.9 - i), to = Math.min(5, i + 1), done = q > 5 * 1.9 + 0.6;
  // (between two sheets: the petal lifted, the foot home, the box up to the sky, and it stays so)
  if (pause) { const up = sm5(0.3, 1.5, s.t) * (s.ends === 'time' ? sm5(0, 1, s.leftSeen) : 1); tip(c, -0.26 * up); c[CH.eyeY] += 0.8 * up; c[CH.light] = lerp(c[CH.light], 0.5, up); return; }
  const e = done ? 1 : sm5(0.42, 0.95, u), a = MARKS[i], b = MARKS[to], back1 = sm5(10.4, 13.2, q), x = lerp(lerp(a[0], b[0], e), MARKS[0][0], back1), z = lerp(lerp(a[1], b[1], e), MARKS[0][1], back1), w = sm5(0.75, 1.9, s.t) * (s.ends === 'time' ? sm5(0.1, 1.95, s.leftSeen) : 1);
  // a point set, a line drawn from it to the next: the petal rests on the slate all the while it draws; between two charts it lifts and the box goes up to the sky
  const sky = bump(q, 10.3, 11, 12.6, 13.6), up = bump(q, 10, 10.5, 13.2, 14), tap = !done ? bump(u, 0.04, 0.12, 0.2, 0.28) : 0; trayAt(s, 0.024, C); const g = me.g, cs = Math.cos(g.head), sn = Math.sin(g.head), zz = z - 0.11; C.x += x * cs + zz * sn; C.z += -x * sn + zz * cs; C.y += 0.002 + 0.09 * up + 0.012 * tap; home(1, A); const p = copy(P1, C);
  // (one petal is the pen: the foot tipped forward on it, its middle back and up from the point by the petal's length)
  const pen = 0.85 * w, aim = g.head + 0.5, back = 0.05 * Math.cos(pen), rise = 0.05 * Math.sin(pen); p.x -= Math.sin(aim) * back * w; p.z -= Math.cos(aim) * back * w; p.y += rise * w; const o = foot(h, 1, along(A, p, w, 0.12), w > 0 ? sm5(0, 0.1, w) : 0, w >= 1 && up < 0.01 && tap < 0.05);
  o.along.x = Math.sin(aim) * Math.cos(pen); o.along.y = -Math.sin(pen); o.along.z = Math.cos(aim) * Math.cos(pen); o.out.x = -Math.sin(aim) * Math.sin(pen); o.out.y = -Math.cos(pen); o.out.z = -Math.cos(aim) * Math.sin(pen); open(c, 1, 0.12); three(c, 1, w); tip(c, (0.24 * (1 - sky) - 0.26 * sky) * k); c[CH.eyeX] += x * 5 * (1 - sky) * k; c[CH.eyeY] += (-0.9 * (1 - sky) + 0.8 * sky) * k; c[CH.chestYaw] += x * 0.9 * (1 - sky) * k;
  chart.stars = Math.min(6, i + (u > 0.2 ? 1 : 0)); chart.lines = Math.min(5, i + (u > 0.95 ? 1 : 0));
}
