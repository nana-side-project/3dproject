// The slow state of a body (DESIGN.md 2, "Tint"), and who is where, for all four. Nothing here is a feeling: low charge,
// wear, hunger and sleepiness are numbers the island holds. A level 0..1, eased over 30 s, so that nobody droops at once.
import type { Id, Rig, Snap, Tint, V3 } from './types';
import type { Body } from './rig';
import { clamp, sm } from './math';
import * as THREE from 'three';

/** Where each one's eyes are now, as drawn: kept for the others' looks. */
export interface Person { x: number; y: number; z: number; feet: V3; at: number; holding: string; act: string; arrived: boolean; wet: boolean; speed: number; head: number; laid: number }
export const people = new Map<Id, Person>();
const _v = new THREE.Vector3();
export class State {
  readonly tint: Tint = { slow: 0, low: 0, lids: 0, stiff: 0, light: 0 }; private ready = false; readonly me: Person = { x: 0, y: 0, z: 0, feet: { x: 0, y: 0, z: 0 }, at: 0, holding: '', act: '', arrived: false, wet: false, speed: 0, head: 0, laid: -99 };
  constructor(readonly rig: Rig) {}
  /** 0..1: how low the charge, how worn, how far past its own mark of hunger and of sleep. */
  static levels(s: Snap) { return { low: s.charge < 0.1 ? 1 : 0.6 * sm(0.34, 0.26, s.charge), worn: s.stuck ? 1 : 0.5 * sm(0.28, 0.34, s.wear) + 0.4 * sm(0.55, 0.65, s.wear), hungry: s.hunger < 0 ? 0 : sm(s.eatAt, s.eatAt + 0.25, s.hunger), sleepy: s.sleepy < 0 ? 0 : sm(s.sleepAt, s.sleepAt + 0.2, s.sleepy) }; }
  begin(s: Snap) {
    const l = State.levels(s), t = this.tint, k = s.jump || !this.ready ? 1 : 1 - Math.exp(-s.dt / 10), to = (n: keyof Tint, v: number) => { t[n] += (v - t[n]) * k; }; this.ready = true;
    to('slow', clamp(Math.max(l.low * 0.6, l.worn * 0.8, l.hungry * (s.id === 'rakko' ? 0 : 0.5), l.sleepy))); to('low', Math.max(l.low, s.id === 'rakko' ? l.hungry * 0.6 : 0)); to('lids', 0.5 * l.sleepy); to('stiff', l.worn); to('light', s.act === 'sleep' ? 0.9 : l.low * 0.65);
    const m = this.me, at = (this.rig as Body).node('at_look'); at.getWorldPosition(_v); m.x = _v.x; m.y = _v.y; m.z = _v.z; m.feet.x = s.x; m.feet.y = s.y; m.feet.z = s.z; m.at = s.now; m.act = s.act; m.arrived = s.arrived; m.wet = s.wet; m.speed = s.speed; m.head = s.head; m.holding = s.holding; people.set(s.id, m); return t;
  }
}
/** The eyes of another, or null when it is not drawn. */
export const eyesOf = (id: Id | null): Person | null => id ? people.get(id) ?? null : null;
