// Plain people for the films until each has its own file filled in: the walk and the carrying numbers of plain.ts, the jobs by the
// blocks of jobs.ts, and gestures of the simplest sort. They show whether a block works, not how the character is.
import * as THREE from 'three';
import { BASE, CH, type Chan, type Character, type Ev, type Gesture, type Host, type Id, type Snap, type V3, type Work } from '../../../../src/robots/acting/types';
import { REACH, plainCharacter, applyBase } from '../../../../src/robots/acting/plain';
import { L, R, SNOUT, handsOf, inWorld, onBody, type JobHands } from '../../../../src/robots/acting/hands';
import { propsOf, spot, turned, type JobProps, type Spot } from '../../../../src/robots/acting/props';
import { carry, clamp, forkRaise, headOf, jerk, judge, local, offer, pick, plateau, put, receive, ropeRaise, shove, smooth, span, strike, workAt, type Carry, type Doer } from '../../../../src/robots/acting/jobs';
import { nodeOf } from '../../../../src/robots/acting/rig';
import { euler, hk } from '../../../../src/robots/acting/math';

const V = (x = 0, y = 0, z = 0): V3 => ({ x, y, z }), N: never[] = [];
const X = BASE.length, OWN = ['armLX', 'armRX', 'armLZ', 'armRZ', 'foreLX', 'foreRX', 'up', 'legs'] as const, I = { lx: X, rx: X + 1, lz: X + 2, rz: X + 3, lf: X + 4, rf: X + 5, up: X + 6 };
/** How each carries. */
export function doerOf(id: Id): Doer {
  const timing = plainCharacter(id).timing, sp = (on: string, p = V(), q = turned(0, 0, 0)): Spot => spot(on, p, q);
  const c = (s: Spot, hands: 0 | 1 | 2, shape: string, side: 0 | 1 | 2 = R, size = 1): Carry => ({ spot: s, grips: N, hands: hands as any, side, shape, size });
  if (id === 'dot') return { id, timing, carry: (k) => k === 'piece' ? { ...c(sp('at_shoulder', V(0.075, 0.03, 0.1), turned(Math.PI / 2 - 0.06, 0, 0)), 1, 'piece', L), grips: [{ p: V(0, 0.06, 0.045), along: V(0, -1, 0.3), out: V(0, 0.2, -1), r: 0.045, as: 'bar' }] } : k === 'shell' ? c(sp('at_carry', V(-0.1, -0.02, 0)), 1, 'shell') : k === 'grass' ? c(sp('at_chest', V(0, 0, 0.12)), 2, 'grass') : c(sp('at_carry'), 2, k === 'plank' ? 'plank' : k === 'stone' ? 'stone' : k === 'coconut' ? 'coconut' : 'wood') };
  if (id === 'lantern') return { id, timing, down: (ch, _y, _a, k) => { ch[CH.bodyY] -= 0.13 * k; ch[CH.chestPitch] += 0.18 * k; ch[CH.bodyPitch] += 0.1 * k; }, carry: (k) => c(sp('at_tray', V(0, 0, 0.09), turned(Math.PI / 2, 0, 0)), 0, k === 'coconut' ? 'coconut' : 'stone', R, 0.9) };
  if (id === 'rakko') return { id, timing, down: (ch, _y, _a, k) => { ch[I.up] *= 1 - 0.75 * k; }, carry: (k) => k === 'shell' ? c(sp('at_carry', V(0, 0.05, -0.02), turned(-1.2, 0, 0)), 2, 'shell') : c(sp('at_carry', V(0, 0.08, 0.02)), 2, k) };
  return { id, timing, down: (ch, _y, _a, k) => { ch[CH.neckPitch] += 0.55 * k; ch[CH.headPitch] += 0.25 * k; }, carry: (k) => c(sp('at_nape', V(0, 0.09, 0)), 0, k === 'drift' ? 'wood' : k, SNOUT, k === 'drift' ? 0.5 : 1) };
}
/** What a scene's job is about, told in its data: item (number in the island's list), what, x y z of the place, n. */
const at = (s: Snap, host: Host): Spot => { const n = s.data.item; if (n !== undefined) { const it = host.item(+n); if (it) return spot('', V(it.x, host.ground(it.x, it.z) + (LIFT[it.kind] ?? 0.05) * it.s, it.z), turned(0, it.ry, 0)); } const pl = s.data.place as string | undefined; if (pl) { const q = host.slot(pl as any, +(s.data.n ?? 0)); if (q) return spot('', q.at, q.q); } return spot('', V(s.tx, host.ground(s.tx, s.tz) + 0.05, s.tz)); };
export const LIFT: Record<string, number> = { wood: 0.03, stone: 0.05, coconut: 0.1, shell: 0.005, drift: 0.05 };
const PICK = /^(gather|collect|fetch|find|woodtake|take)$/, PUT = /^(stow|pile|stack|store|shelve)$/;

export function doll(id: Id): Character {
  const base = plainCharacter(id), d = doerOf(id); let host: Host | null = null; const cache: { at: Spot | null } = { at: null };
  const upright = (s: Snap) => id === 'rakko' && (!!s.holding || s.arrived && !!s.kind || !!s.line || !!s.hears);
  const rest = (c: Chan) => { if (id === 'dot') { c[I.lf] -= 0.35; c[I.rf] -= 0.35; } };
  return { ...base, channels: [...BASE, ...OWN], deeds: [{ name: 'look round', outline: true, dur: 3, when: () => true }],
    work(s, h) {
      host = h; const w = cache.at = PICK.test(s.kind) || PUT.test(s.kind) || s.kind === 'craft' || s.kind === 'place' || s.kind === 'give' ? at(s, h) : null; if (!w) return s.kind === 'house' ? { thing: 'house', at: V(), q: turned(0, 0, 0), grips: [{ p: V(0, 1, 0), along: V(0, 1, 0), out: V(0, 0, 1), r: 0.02, as: 'bar' }], mark: null, count: 0, tool: null, stand: 2.75, cap: 1.3, appears: 'now' } : null;
      const kind = String(s.data.what ?? (s.holding || 'wood')), g = [{ p: V(), along: V(1, 0, 0), out: V(0, 1, 0), r: 0.05, as: 'under' as const }];
      const st = s.kind === 'place' ? 0.74 : s.kind === 'craft' ? 0.3 : s.kind === 'give' ? 0.74 : id === 'rakko' ? 0.5 : id === 'kame' ? 0.72 : REACH[id].stand.ground; return workAt(kind, g, w, 1, st, s.kind === 'place' ? 1.3 : s.kind === 'craft' ? 0.75 : 0.4);
    },
    task(s, c, h0, p0) {
      const h = handsOf(h0), p = propsOf(p0); rest(c); if (upright(s)) c[I.up] = 1;
      if (receive(d, s, c, h, p)) return; if (!s.arrived || !s.kind) return; const w = cache.at, kind = String(s.data.what ?? 'wood');
      if (s.kind === 'give') { offer(d, s, c, h, p, { to: s.data.to as Id, kind: s.holding || kind }); return; }
      if (PICK.test(s.kind) && w) { const it = s.data.item === undefined ? null : host!.item(+s.data.item); pick(d, s, c, h, p, { kind, shape: d.carry(kind, s).shape, lie: w, size: it?.s ?? 1, item: s.data.item === undefined ? undefined : +s.data.item }); }
      else if (PUT.test(s.kind) && w) { put(d, s, c, h, p, s.holding || kind, w); }
      else if (s.kind === 'place' && w) forkRaise(d, s, c, h, p, { shape: 'piece', size: 1, place: w, half: 0.045, tail: true }, host!.ground(s.x, s.z));
      else if (s.kind === 'house') { const len = Math.hypot(1.85, 1.85); ropeRaise(d, s, c, h, p, { shape: 'long', size: 1, a: V(-1.85, 1.6, 0), b: V(0, 3.45, 0), lie: { a: V(-1.75 - len * 0.98, 0.035, 0.1), b: V(-1.75, 0.04, 0) }, over: V(0, 3.5, 0.02) }, 0); }
      else if (s.kind === 'craft' && w) craft(s, c, h, p, w);
      else if (s.kind === 'chop' && s.data.y !== undefined) strike(d, s, c, h, p, { tool: 'axe', mark: V(s.tx, +s.data.y, s.tz), period: 1.35, hands: 2, tilt: 0.1, over: 1.9, bits: 0xc9a87a, end: 0.6 });
    },
    load(s, c, h) { carry(d, s, c, handsOf(h), PROPS.get(h)!); }, face(_s, c) { c[CH.light] = 1; }, rest() {},
    gesture(g, age, s, c, h) { plainGesture(id, g, age, s, c, handsOf(h)); }, react(e, _s, c) { plainReact(id, e, c); },
    apply(c, rig) {
      applyBase(c, rig); const J = rig.joints, add = (n: string, x: number, z: number) => { const j = J[n]; if (!j) return; const r = j.rest.q; nodeOf(j).quaternion.set(r.x, r.y, r.z, r.w).multiply(euler(x, 0, z)); };
      if (id === 'dot') { add('JArmL', c[I.lx], 0.08 + c[I.lz]); add('JArmR', c[I.rx], -0.08 - c[I.rz]); add('JForeL', c[I.lf], 0); add('JForeR', c[I.rf], 0); }
      if (id === 'rakko') { const u = c[I.up], e = (n: string, k: number) => nodeOf(J[n]).quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), k)); e('JHip', -0.95 * u); e('JChest', -0.15 * u); e('JHead', 0.95 * u); nodeOf(J.JHip).position.z += 0.13 * u; nodeOf(J.JHip).position.y -= 0.005 * u; }
    },
    ground(g, s, c) { base.ground?.call({ ...base, gait: base.gait }, g, s, c); if (id === 'rakko') c[CH.fore] = upright(s) ? 0 : 1; },
    half: (n) => n === 'up' ? 0.12 : undefined as any,
  };
  function craft(s: Snap, c: Chan, h: JobHands, p: JobProps, w: Spot) {
    // the log laid on the bench, planed, looked along, turned, planed, the piece taken up again
    const cr = d.carry('wood', s), T = s.dur, a1 = 3.4, b1 = T * 0.42, a2 = T * 0.62, b2 = T - 3.2, th = p.it('held', 'wood').scaled(1), x = Math.cos(headOf(p)), z = -Math.sin(headOf(p)), top = w.p.y + 0.035;
    const lay = span(s.t, 0.2, 1.8), up = span(s.t, T - 1.4, T - 0.1), tn = smooth(s.t, T * 0.45, T * 0.5) * 0.35 - smooth(s.t, T * 0.55, T * 0.59) * 0.35; if (up > 0) th.goes(w, cr.spot, up, 0.05); else if (lay < 1) th.goes(cr.spot, w, lay, 0.05); else th.at('', V(w.p.x, w.p.y + tn * 0.5, w.p.z), w.q);
    if (s.t < 2.1 || s.t > T - 1.9 || (s.t > T * 0.43 && s.t < T * 0.6)) h.both('held', th.grips, s.t < 2.1 ? 1 : s.t > T - 1.9 ? span(s.t, T - 1.9, T - 1.45) : span(s.t, T * 0.43, T * 0.45));
    const E = (k: number) => V(w.p.x + x * k, top, w.p.z + z * k), first = s.t < b1 + 1.2; if (s.t > 2.1 && s.t < T - 1.9 && !(s.t > b1 + 1.2 && s.t < a2 - 1.4)) shove(d, s, c, h, p, { tool: 'plane', a: E(0.02), b: E(-0.24), hold: E(0.22), period: 0.9, t0: first ? a1 : a2, t1: first ? b1 : b2, bits: 0xe6cfa0 });
    else if (s.t > 2.1 && s.t < T - 1.9) judge(c, p, E(0.4), E(-0.4), span(s.t, T * 0.46, T * 0.59)); else p.look(w.p, 0.9);
  }
}
const PROPS = new WeakMap<object, JobProps>();
export const bindProps = (h: object, p: JobProps) => { PROPS.set(h, p); };
void local; void clamp; void jerk; void hk;

/** The simplest gestures: enough to see when they fall and to whom. */
export function plainGesture(id: Id, g: Gesture, age: number, s: Snap, c: Chan, h: JobHands) {
  const u = age / g.dur, k = plateau(u, 0, 0.2, 0.75, 1), nod = (n: number, a: number) => { const x = clamp(u * n); return a * Math.sin(Math.PI * (x < 1 || n === 1 ? (u * n) % 1 : 0)) * (u < 1 ? 1 : 0); }, f = !s.holding;
  const headP = id === 'lantern' ? CH.chestPitch : CH.headPitch, headY = id === 'lantern' ? CH.chestYaw : CH.headYaw, headR = id === 'lantern' ? CH.chestRoll : CH.headRoll, hand = (p: V3, w = k) => { if (id === 'dot' && f) h.to(R, onBody('gest:' + g.name, 'root', p, 'open'), w); if (id === 'rakko' && f) h.to(R, onBody('gest:' + g.name, 'root', V(p.x * 0.5, p.y * 0.42, p.z * 0.6), 'open'), w); };
  switch (g.name) {
    case 'greet': if (id === 'dot') hand(V(-0.44 - 0.05 * Math.sin(age * 9), 0.98, 0.1)); else if (id === 'lantern') { c[CH.bodyY] += 0.1 * k; c[headP] += 0.25 * plateau(u, 0.35, 0.5, 0.6, 0.8); } else if (id === 'kame') { c[CH.neckPitch] -= 0.6 * k; } else c[CH.headPitch] -= 0.2 * k; break;
    case 'yes': if (id === 'lantern') c[CH.bodyY] -= 0.08 * Math.sin(Math.PI * clamp(u)); else if (id === 'kame') { c[CH.neckPitch] += 0.55 * Math.sin(Math.PI * clamp(u)); } else c[headP] += (id === 'dot' ? 0.42 : 0.3) * Math.max(0, nod(id === 'rakko' ? 2 : 1, 1)); if (id === 'dot') c[CH.chestPitch] += 0.12 * Math.sin(Math.PI * clamp(u)); break;
    case 'no': c[headY] += 0.45 * Math.sin(u * Math.PI * 4) * k; break;
    case 'point': { const p = g.at; if (p && (id === 'dot' || id === 'rakko') && f) { const dx = p.x - s.x, dz = p.z - s.z, a = Math.atan2(dx, dz) - s.head; hand(V(Math.sin(a) * 0.46, 0.86, Math.cos(a) * 0.42)); } else if (p && id === 'lantern') c[CH.chestPitch] -= 0.15 * k; else c[CH.neckPitch] -= 0.4 * k; break; }
    case 'ask': c[headR] += 0.35 * k; hand(V(-0.32, 0.62, 0.26)); break;
    case 'parts': case 'count': case 'beats': { const b = Math.max(1, g.beats), x = (u * b) % 1, dn = Math.sin(Math.PI * clamp(x * 1.6)); if (g.name === 'beats') { c[headP] += 0.08 * dn; break; } hand(V(-0.2, 0.68 - 0.1 * dn, 0.32), 1); c[headP] += 0.1 * dn; if (id === 'lantern') c[CH.bodyY] -= 0.05 * dn; break; }
    case 'unknown': if (id === 'dot' && f) { h.to(L, onBody('g', 'root', V(0.36, 0.56, 0.14), 'open'), k); h.to(R, onBody('g', 'root', V(-0.36, 0.56, 0.14), 'open'), k); } c[headR] += 0.3 * k; break;
    case 'think': if (id === 'dot') { h.to(g.beats % 4 < 2 ? R : L, onBody('chin', 'at_look', V(g.beats % 4 < 2 ? -0.07 : 0.07, -0.13, 0.03), 'pinch'), clamp(age / 0.5)); c[CH.headPitch] += 0.3 * clamp(age / 0.4); c[CH.headRoll] += 0.12 * clamp(age / 0.4); } else if (id === 'rakko') c[CH.bodyYaw] += 0.3 * Math.sin(age * 0.4); break;
    case 'ok': c[headP] += 0.3 * Math.sin(Math.PI * clamp(u)); break;
    case 'not': c[headY] += 0.5 * k; break;
  }
}
export function plainReact(id: Id, e: Ev, c: Chan) {
  const t = e.age, headY = id === 'lantern' ? CH.chestYaw : CH.headYaw, headP = id === 'lantern' ? CH.chestPitch : CH.headPitch;
  if (e.kind === 'confirmed' || e.kind === 'milestone') { const k = plateau(t, 0, 0.3, 0.9, 1.4); c[headP] += 0.44 * k; c[CH.chestPitch] += 0.17 * k; return; }
  if (e.size > 0) { const a = plateau(t, 0.4, 0.55, 0.65, 0.8); c[headY] += 0.6 * (smooth(t, 0.5, 0.65) - 2 * smooth(t, 0.8, 1) + smooth(t, 1.1, 1.3)); c[headP] -= 0.2 * a; }
}
void inWorld; void judge; void strike;
