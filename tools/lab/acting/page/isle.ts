// A pretend island for the films: the ground, the frames being built, things lying about, and one or more residents who live
// by a short list of steps made to the island's own numbers (walks at its speed, stops .59 m short of the goal, tasks of the
// island's lengths, the result on the last frame). It fills the same Snap the island would.
import * as THREE from 'three';
import type { Act } from '../../../../src/robots/models';
import type { Id, Line, Snap, Work } from '../../../../src/robots/acting/types';

export const SPEED: Record<Id, number> = { dot: 0.6, lantern: 0.8, rakko: 0.35, kame: 0.22 };
export interface Step {
  kind: string; act: Act; dur: number; to?: [number, number];    // to: the task's place (the stop is .59 short of it)
  holds?: string;            // from this step on it holds this (when the step begins)
  gets?: string;             // it holds this once the step has ended ('' for nothing)
  data?: Record<string, string | number | boolean>; ends?: 'time' | 'world'; from?: number;   // from: begin at this second of the job (a long one shown by its end)
  end?: (isle: Isle) => void;    // what the island changes when it ends
  extra?: Partial<Snap>;
}
export class Life {
  s: Snap; i = -1; path = 0; private key = 1; done = false; step: Step | null = null; onEnd: ((st: Step) => void) | null = null;
  constructor(readonly id: Id, x: number, z: number, head: number, readonly steps: Step[], readonly isle: Isle, holding = '') { this.s = blank(id, x, z, head); this.s.holding = holding; this.s.y = isle.ground(x, z); this.next(); }
  private next() { const st = this.steps[++this.i]; this.step = st ?? null; const s = this.s; if (!st) { this.done = true; s.act = 'idle'; s.kind = 'wander'; s.t = 0; s.dur = 60; s.arrived = true; s.speed = 0; s.goal = null; s.spell = ++this.key; s.left = s.leftSeen = 60; s.data = {}; s.ends = 'time'; return; }
    s.kind = st.kind; s.dur = st.dur; s.t = st.from ?? 0; s.arrived = !st.to; s.act = st.to ? (s.holding ? 'carry' : 'walk') : st.act; s.spell = ++this.key; s.data = st.data ?? {}; s.ends = st.ends ?? 'time'; if (st.to) { s.tx = st.to[0]; s.tz = st.to[1]; s.goal = { x: st.to[0], z: st.to[1] }; } else s.goal = null; if (st.holds !== undefined) s.holding = st.holds; Object.assign(s, st.extra); }
  tick(dt: number) {
    const s = this.s, st = this.step; s.dt = dt; s.now += dt; s.jump = false; if (s.line) { s.line.age += dt; if (s.line.age > s.line.dur) s.line = null; } if (s.hears) { s.hears.age += dt; if (s.hears.age > s.hears.dur) s.hears = null; }
    if (!st) { s.t += dt; s.speed = 0; return; }
    if (!s.arrived) {
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), da = Math.atan2(Math.sin(want - s.head), Math.cos(want - s.head)), tr = this.id === 'kame' ? 0.8 : 2.2;
      s.turn = Math.sign(da) * Math.min(tr, Math.abs(da) * 4); s.head += s.turn * dt; s.togo = Math.max(0, d - 0.6);
      if (d < 0.6) { s.arrived = true; s.speed = 0; s.turn = 0; s.togo = 0; s.act = st.act; s.spell = ++this.key; }
      else { const v = SPEED[this.id] * (Math.abs(da) > 0.8 ? 0.35 : 1); s.speed = v; s.x += Math.sin(s.head) * v * dt; s.z += Math.cos(s.head) * v * dt; s.stride += v * dt; }
    } else { s.t += dt * s.rate; }
    s.y = this.isle.ground(s.x, s.z); s.p = Math.min(1, s.t / s.dur); s.left = Math.max(0, s.dur - s.t); s.leftSeen = s.left / s.rate;
    if (s.arrived && s.t >= s.dur - 1e-6) { if (st.gets !== undefined) s.holding = st.gets; st.end?.(this.isle); this.onEnd?.(st); this.next(); }
  }
  say(act: string, dur: number, to: Life | null, at?: [number, number], frame: any = null) { const l: Line = { act, frame, age: 0, dur, to: to?.id ?? null, at: at ? { x: at[0], y: this.isle.ground(at[0], at[1]), z: at[1] } : null, who: this.id, conv: 1 }; this.s.line = l; this.s.hears = null; for (const o of this.isle.lives) if (o !== this && Math.hypot(o.s.x - this.s.x, o.s.z - this.s.z) < 8) { o.s.hears = l; o.s.line = null; } }
}
export function blank(id: Id, x = 0, z = 0, head = 0): Snap {
  return { id, dt: 0, now: 0, jump: true, still: false, hidden: false, x, y: 0, z, head, deck: 0, goal: null, speed: 0, turn: 0, rise: 0, stride: 0, togo: 0, bendIn: 99, bendBy: 0, act: 'idle', kind: 'wander', t: 0, dur: 60, p: 0, left: 60, arrived: true, quick: false, rate: 1, leftSeen: 60, ends: 'time', tx: x, tz: z, spell: 1, work: null as Work | null, sure: true, holding: '', findKind: 0, food: '', data: {}, wet: false, depth: 0, under: 0, look: null, why: '', charge: 0.9, wear: 0, stuck: false, hunger: id === 'rakko' || id === 'kame' ? 0.2 : -1, sleepy: id === 'rakko' || id === 'kame' ? 0.2 : -1, eatAt: 0.5, sleepAt: 0.6, lightK: 0, asleepHours: false, night: 0, storm: false, rain: 0, windX: 0, windZ: 0, wind: 2, roofed: false, rough: 0, sunX: 0.4, sunY: 0.8, sunZ: 0.4, thinking: -1, thinkWhy: 'none', line: null, hears: null, meet: -1, probe: 0 };
}
export interface Lies { id: number; kind: string; x: number; z: number; ry: number; s: number; mesh: THREE.Mesh; veiled: boolean; gone: boolean }
export class Isle {
  lives: Life[] = []; items: Lies[] = []; group = new THREE.Group(); parts = new Map<string, THREE.Object3D>(); slope = 0; time = 0;
  constructor(readonly geo: (k: string) => THREE.BufferGeometry, readonly mat: (k: string) => THREE.Material) {}
  ground(_x: number, z: number) { return this.slope * z; }
  lay(kind: string, x: number, z: number, ry = 0, s = 1) { const m = new THREE.Mesh(this.geo(kind), this.mat(kind)); m.castShadow = m.receiveShadow = true; const it: Lies = { id: this.items.length + 1, kind, x, z, ry, s, mesh: m, veiled: false, gone: false }; m.position.set(x, this.ground(x, z) + LIFTS[kind] * s, z); m.rotation.y = ry; m.scale.setScalar(s); this.group.add(m); this.items.push(it); return it; }
  veil(id: number, on: boolean) { const it = this.items.find((i) => i.id === id); if (it) { it.veiled = on; it.mesh.visible = !on && !it.gone; } }
  take(id: number) { const it = this.items.find((i) => i.id === id); if (it) { it.gone = true; it.mesh.visible = false; } }
  tick(dt: number) { this.time += dt; for (const l of this.lives) l.tick(dt); }
}
export const LIFTS: Record<string, number> = { wood: 0.03, stone: 0.05, coconut: 0.1, shell: 0.005 };
