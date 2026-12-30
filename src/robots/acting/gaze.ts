// Where it looks (DESIGN.md 1.4 layer 5): the eye first, the head after the character's own delay, the chest a third of the
// turn past 35 degrees. What is looked at is always something real: what the job names (props.look), who is spoken with, the
// place that is spoken of, what the island says it looks at, the way ahead.
import * as THREE from 'three';
import { CH, type Chan, type Character, type Host, type Id, type Rig, type Snap, type Tint, type V3 } from './types';
import type { Body } from './rig';
import type { JobProps } from './props';
import { eyesOf } from './state';
import { clamp, noise, sm } from './math';

interface Way { neck: number; head: number; chest: number; yaw: number; up: number; down: number }
/** How each spreads a look over its joints: shares of neck and head, of the chest; furthest turn, up and down of the head. */
const WAY: Record<Id, Way> = { dot: { neck: 0.3, head: 0.7, chest: 0.33, yaw: 1.15, up: 0.5, down: 0.7 }, lantern: { neck: 0, head: 0, chest: 1, yaw: 0.7, up: 0.3, down: 0.36 }, rakko: { neck: 0.4, head: 0.6, chest: 0.33, yaw: 1.3, up: 0.7, down: 0.7 }, kame: { neck: 0.55, head: 0.45, chest: 0, yaw: 1.5, up: 0.7, down: 0.5 } };
const _v = new THREE.Vector3(), _e = new THREE.Vector3();
export class Gaze {
  /** Said by talk, reactions and deeds: goes before the job's own look when stronger. */
  readonly want = { p: { x: 0, y: 0, z: 0 } as V3, w: 0, key: '' };
  /** What it looks at now, for others and for tests. */
  key = '';
  private yaw = 0; private pitch = 0; private hy = 0; private hp = 0; private wait = 0; private k = 0;
  constructor(readonly ch: Character, readonly rig: Rig, readonly host: Host, readonly props: JobProps) {}
  look(p: V3, w: number, key: string) { const q = this.want; if (w > q.w) { q.w = w; q.p.x = p.x; q.p.y = p.y; q.p.z = p.z; q.key = key; } }
  apply(s: Snap, c: Chan, tint: Tint) {
    const F = this.props.focus, q = this.want, W = WAY[s.id]; let to: V3 | null = null, w = 0, share = 1, key = '';
    const sleeping = s.act === 'sleep' || s.kind === 'sleep' || s.kind === 'nap' || s.kind === 'doze';
    if (sleeping) { this.k += (0 - this.k) * Math.min(1, s.dt * 2); this.key = ''; q.w = 0; return; }
    // (speaker: at the one spoken to, then the thing, then back. Listener: at the speaker)
    const line = s.line, hears = s.hears;
    if (line) { const u = line.age / Math.max(0.5, line.dur), there = line.at && u > 0.25 && u < 0.7, who = eyesOf(line.to); if (there) { to = line.at; key = 'said'; } else if (who) { to = who; key = line.to!; } w = 0.95; }
    else if (hears) { const u = hears.age / Math.max(0.5, hears.dur), who = eyesOf(hears.who); if (hears.at && u > 0.55 && u < 0.85) { to = hears.at; key = 'said'; } else if (who) { to = who; key = hears.who; } w = 0.95; }
    if (F.w > 0 && (F.w > w || !to)) { to = F.p; w = F.w; share = F.share; key = F.key || 'job'; }
    if (q.w > 0 && (q.w > w || !to)) { to = q.p; w = q.w; share = 1; key = q.key; }
    if (!to && s.look) { to = s.look; w = 0.8; key = 'look'; }
    // (on the way: the thing it goes to in the last second and a half; before that, the way itself, and into a bend)
    if (!to && s.speed > 0.02 && s.goal) { const near = s.togo < s.speed * 1.5 + 0.1; if (near) { _v.set(s.tx, this.host.ground(s.tx, s.tz), s.tz); w = 0.8; key = 'goal'; if (s.id === 'dot') _v.y = Math.max(_v.y, s.y + 0.85 - 0.42 * Math.max(0.3, s.togo)); /* (never straight down between the feet: from afar that is a hanging head) */ } else { const m = s.bendIn < s.speed ? s.bendIn + 1.5 : 3; const h = s.head + (s.bendIn < s.speed ? s.bendBy * 0.6 : 0) + 0.12 * noise(s.now * 0.35, 3 + s.id.length); _v.set(s.x + Math.sin(h) * m, s.y + this.rig.height * 0.55, s.z + Math.cos(h) * m); w = 0.5; key = 'way'; } to = _v; }
    this.k += ((to ? w : 0) - this.k) * (1 - Math.exp(-s.dt / 0.12)); if (s.jump) this.k = to ? w : 0;
    if (to) {
      const b = this.rig as Body; b.node('at_look').getWorldPosition(_e); const h = this.root(s), dx = to.x - _e.x, dy = to.y - _e.y, dz = to.z - _e.z, cs = Math.cos(h), sn = Math.sin(h), x = dx * cs - dz * sn, z = dx * sn + dz * cs, flat = Math.hypot(x, z), d = Math.hypot(flat, dy);
      // (right below the face there is no side to turn to, and the head's own turning moves the eye as much as the look: the nearer, the calmer it follows)
      const y = Math.atan2(x, Math.max(z, -2)) * sm(0.05, 0.22, flat), p = -Math.atan2(dy, Math.max(0.12, flat)), calm = 1 - Math.exp(-s.dt / (0.02 + 0.13 * (1 - sm(0.2, 0.8, d))));
      if (key !== this.key || Math.abs(y - this.yaw) > 0.35 || Math.abs(p - this.pitch) > 0.35) { if (key !== this.key) this.wait = this.ch.timing.delay * 0.7 * (1 + 0.5 * tint.slow); this.key = key; }
      this.yaw = y; this.pitch = p; if (s.jump) { this.wait = 0; this.hy = y; this.hp = p; } if (this.wait > 0) this.wait -= s.dt; else { this.hy += (y - this.hy) * calm; this.hp += (p - this.hp) * calm; }
    } else this.key = '';
    const k = this.k * share, y = clamp(this.hy, -2.2, 2.2), over = Math.sign(y) * Math.max(0, Math.abs(y) - 0.61), body = c[CH.bodyPitch] + c[CH.chestPitch];
    if (W.head > 0) {
      const chest = over * W.chest, hy = clamp(y - chest - c[CH.bodyYaw] - c[CH.chestYaw], -W.yaw, W.yaw), hp = clamp(this.hp - body, -W.up, W.down);
      c[CH.chestYaw] += chest * k; c[CH.neckYaw] += hy * W.neck * k; c[CH.headYaw] += hy * W.head * k; c[CH.neckPitch] += hp * W.neck * k; c[CH.headPitch] += hp * W.head * k;
    } else { c[CH.chestYaw] += clamp(y, -W.yaw, W.yaw) * k; c[CH.chestPitch] += clamp(this.hp - body, -W.up, W.down) * k * 0.8; }
    c[CH.eyeX] += clamp((this.yaw - (W.head > 0 ? this.hy : clamp(this.hy, -W.yaw, W.yaw))) * 1.4 + this.yaw * 0.25, -1, 1) * this.k; c[CH.eyeY] -= clamp((this.pitch - this.hp) * 1.4 + (this.hp - body) * 0.35, -1, 1) * this.k;   // (eyeY: + is up; a look down has a pitch above nought)
    // (nothing held: the look rests ahead and wanders a little)
    if (!to) { c[CH.headYaw] += 0.12 * noise(s.now * 0.16, 11 + s.id.length) * (1 - this.k); c[CH.eyeX] += 0.4 * noise(s.now * 0.4, 21 + s.id.length) * (1 - this.k); }
    c[CH.neckYaw] = clamp(c[CH.neckYaw], -1.2, 1.2); c[CH.headYaw] = clamp(c[CH.headYaw], -1.4, 1.4); q.w = 0;   // (said after this layer, by talk and reactions: it holds for the next update)
  }
  private root(s: Snap) { const q = (this.rig as Body).root.quaternion; return s.jump ? s.head : 2 * Math.atan2(q.y, q.w); }
}
