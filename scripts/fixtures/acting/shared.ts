// Scenes for the acting: a little island of numbers that moves a resident as the real one does (residents.ts move(), the
// loop that updates it: at most .05 s a step, arrived within .6 m, the task's clock slower for a worn robot) and hands out
// the same Snap, so that the real Actor can be run without the island, at any rate, on any ground. Runs in a page too
// (tools/lab/acting): nothing of Node here.
import type { Act, Ev, Host, Id, Line, Place, Snap, V3, Weather } from '../../../src/robots/acting/types';

/** One thing after another. `go`: walks there as the island does (then the job, if there is one); `job` without `go`: where it stands. */
export interface Step {
  go?: readonly [number, number]; job?: string; act?: Act; dur?: number; ends?: 'time' | 'world';
  holds?: string;                                                   // what it has in its hands from the end of this step on ('' : nothing)
  data?: Record<string, string | number | boolean>;
  set?: Partial<Pick<Snap, 'charge' | 'wear' | 'stuck' | 'hunger' | 'sleepy' | 'wet' | 'depth' | 'under' | 'rain' | 'wind' | 'windX' | 'windZ' | 'storm' | 'thinking' | 'thinkWhy' | 'food' | 'roofed' | 'rough' | 'probe' | 'sure' | 'lightK' | 'asleepHours' | 'night' | 'meet'>>;
  look?: V3 | null; line?: Line | null; hears?: Line | null;
  event?: { at: number; e: Omit<Ev, 'age'> };                       // at: seconds into the job (or the stand)
  stand?: number;                                                   // simply stands, s
  cut?: number;                                                     // the job ends at this many seconds, whatever dur says
}
export interface Scene {
  name: string; id: Id; from: readonly [number, number, number]; steps: readonly Step[];
  slope?: number; ground?: (x: number, z: number) => number; water?: number;   // slope: rad, rising toward +z
  items?: readonly { x: number; z: number; ry?: number; s?: number; kind: string }[];
  slots?: Partial<Record<Place, readonly { at: V3; q?: Snap['x'] extends number ? { x: number; y: number; z: number; w: number } : never; geo?: string }[]>>;
  next?: { what: Place; n: number; appears: 'now' | 'fly' };
  solid?: readonly { x: number; z: number; r: number }[];
  others?: Partial<Record<Id, readonly [number, number]>>;
  /** Tests this scene is not held to, each with its reason (DESIGN.md: a listed exemption). */
  skip?: Record<string, string>;
}
export const SPEED: Record<Id, number> = { dot: 0.6, lantern: 0.8, rakko: 0.35, kame: 0.22 }, SWIM: Record<Id, number> = { dot: 0.3, lantern: 0.3, rakko: 0.9, kame: 0.6 };
const STOP = 0.6, FOOT: Record<Id, number> = { dot: 0.12, lantern: 0.28, rakko: 0.15, kame: 0.3 }, R: Record<Id, number> = { dot: 0.2, lantern: 0.3, rakko: 0.2, kame: 0.45 };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function emptySnap(id: Id): Snap {
  return { id, dt: 0, now: 0, jump: true, still: false, hidden: false, x: 0, y: 0, z: 0, head: 0, deck: 0, goal: null, speed: 0, turn: 0, rise: 0, stride: 0, togo: 0, bendIn: 99, bendBy: 0,
    act: 'idle', kind: '', t: 0, dur: 1, p: 0, left: 0, arrived: false, quick: false, rate: 1, leftSeen: 0, ends: 'time', tx: 0, tz: 0, spell: 1, work: null, sure: true, holding: '', findKind: -1, food: '', data: {},
    wet: false, depth: 0, under: 0, look: null, why: '', charge: 0.8, wear: 0, stuck: false, hunger: -1, sleepy: -1, eatAt: 0.6, sleepAt: 0.7, lightK: 0, asleepHours: false, night: 0,
    storm: false, rain: 0, windX: 0, windZ: 0, wind: 2, roofed: false, rough: 0, sunX: 0.4, sunY: 0.8, sunZ: 0.3, thinking: -1, thinkWhy: 'none', line: null, hears: null, meet: -1, probe: -1 };
}

/** The little island, one resident on it. step(dt) moves it on; `snap` is then what the acting is given. */
export class World {
  readonly snap: Snap; readonly host: Host; i = 0; done = false; events: Ev[] = [];
  private t = 0; private walking = true; private fired = false; private lastAct = ''; private holding = '';
  constructor(readonly sc: Scene) {
    const s = this.snap = emptySnap(sc.id), g = this.ground; [s.x, s.z, s.head] = sc.from; s.y = g(s.x, s.z); void 0;
    const it = sc.items ?? [], zero = { x: 0, y: 0, z: 0, w: 1 };
    this.host = {
      ground: g, water: () => sc.water ?? -9,
      free: (_, x, z) => !(sc.solid ?? []).some((q) => Math.hypot(q.x - x, q.z - z) < q.r + R[sc.id]) && !Object.values(sc.others ?? {}).some((o) => Math.hypot(o![0] - x, o![1] - z) < 0.35),
      ahead: (_, m, out) => { const d = this.aim(), k = Math.min(m, s.togo), l = d ? Math.hypot(d[0] - s.x, d[1] - s.z) : 0; if (!d || l < 1e-6) { out.x = s.x; out.z = s.z; } else { out.x = s.x + (d[0] - s.x) / l * k; out.z = s.z + (d[1] - s.z) / l * k; } out.y = g(out.x, out.z); return out; },
      shown: () => true, item: (n) => it[n] ? { x: it[n].x, z: it[n].z, ry: it[n].ry ?? 0, s: it[n].s ?? 1, kind: it[n].kind, by: '' } : null,
      slot: (w, n) => { const q = sc.slots?.[w]?.[n]; return q ? { at: q.at, q: (q.q as any) ?? zero, geo: q.geo ?? w, shown: false } : null; },
      next: () => sc.next ?? null, sure: () => s.sure, run: () => null, weather: (_x, _z, o: Weather) => { o.rain = s.rain; o.wind = s.wind; o.dir = 0; o.storm = s.storm; o.rough = s.rough; return o; }, sun: (o) => { o.x = s.sunX; o.y = s.sunY; o.z = s.sunZ; return o; },
      thinking: () => s.thinking, stage: () => s.meet, veil: () => {}, shiver: () => {},
    };
    this.enter();
  }
  readonly ground = (x: number, z: number) => this.sc.ground ? this.sc.ground(x, z) : Math.tan(this.sc.slope ?? 0) * z;
  private aim() { const st = this.sc.steps[this.i]; return this.walking && st?.go ? st.go : null; }
  private enter() {
    const st = this.sc.steps[this.i], s = this.snap; if (!st) { this.done = true; return; }
    this.t = 0; this.fired = false; this.walking = !!st.go; Object.assign(s, st.set ?? {}); s.look = st.look ?? null; s.line = st.line ? { ...st.line } : null; s.hears = st.hears ? { ...st.hears } : null;
    s.kind = st.job ?? (st.go ? 'wander' : ''); s.dur = st.dur ?? 1; s.t = 0; s.data = st.data ?? {}; s.ends = st.ends ?? 'time'; s.arrived = false; s.goal = st.go ? { x: st.go[0], z: st.go[1] } : null; if (st.go) { s.tx = st.go[0]; s.tz = st.go[1]; } else { s.tx = s.x; s.tz = s.z; }
  }
  private at(act: Act) { const key = act + '|' + this.i; if (key !== this.lastAct) { this.lastAct = key; this.snap.spell++; } this.snap.act = act; }
  step(dt: number) {
    const s = this.snap, st = this.sc.steps[this.i], x = s.x, z = s.z, head = s.head, y = s.y; s.jump = s.now === 0; s.dt = dt; s.now += dt; this.events.length = 0; if (!st) return;
    s.rate = s.wear > 0.3 && s.act === 'work' ? 1 - 0.5 * s.wear : 1; const speed = s.wet && s.depth > 0.5 ? SWIM[s.id] : SPEED[s.id];
    for (const l of [s.line, s.hears]) if (l) l.age += dt;
    const go = this.aim();
    if (go) {
      const d = Math.hypot(go[0] - s.x, go[1] - s.z);
      if (d < STOP) { this.walking = false; }
      else {
        const dh = wrap(Math.atan2(go[0] - s.x, go[1] - s.z) - s.head); s.head += Math.max(-1, Math.min(1, dh * 3)) * Math.min(dt * 2.2, 1); if (Math.abs(dh) < 0.02) s.head += dh * 0.5;
        const k = Math.max(0, Math.cos(dh)) * speed * dt; s.x += Math.sin(s.head) * k; s.z += Math.cos(s.head) * k; this.at(this.holding ? 'carry' : s.wet && s.depth > 0.5 ? 'swim' : 'walk');
      }
    }
    if (!this.walking) {
      const act = st.act ?? (st.job ? 'pick' : 'idle'); this.at(act); s.arrived = !!st.job; this.t += dt * s.rate; s.t = this.t;
      if (st.event && !this.fired && this.t >= st.event.at) { this.fired = true; this.events.push({ ...st.event.e, age: 0 }); }
      const dur = st.job ? Math.min(s.dur, st.cut ?? 1e9) : st.stand ?? 0;
      if (this.t >= dur) { if (st.holds !== undefined) this.holding = s.holding = st.holds; this.i++; this.enter(); }
    }
    s.p = Math.min(1, s.t / s.dur); s.left = Math.max(0, s.dur - s.t); s.leftSeen = s.left / s.rate;
    const a = this.aim(); s.togo = a ? Math.max(0, Math.hypot(a[0] - s.x, a[1] - s.z) - STOP + 0.005) : 0;
    s.y = s.wet && s.depth > 0.5 ? (this.sc.water ?? 0) - s.under * s.depth : this.ground(s.x, s.z);
    const m = Math.hypot(s.x - x, s.z - z); s.turn = wrap(s.head - head) / dt; s.speed = m / dt; s.stride += m + Math.abs(wrap(s.head - head)) * FOOT[s.id]; s.rise = (s.y - y) / dt;
  }
}

/* ---------- the ground layers' own scenes, for all four ---------- */
const JOB: Record<Id, { take: string; put: string; dur: number; what: string }> = { dot: { take: 'gather', put: 'stow', dur: 3.5, what: 'wood' }, lantern: { take: 'fetch', put: 'store', dur: 3, what: 'stone' }, rakko: { take: 'collect', put: 'pile', dur: 3, what: 'shell' }, kame: { take: 'find', put: 'shelve', dur: 6, what: 'drift' } };
export function sharedScenes(id: Id): Scene[] {
  const J = JOB[id], out: Scene[] = [];
  for (const slope of [0, 10 * Math.PI / 180]) for (const [way, d] of [['1 m', 1.2], ['2.5 m', 3.1], ['6 m', 6.6]] as const) for (const [side, a] of [['ahead', 0], ['across', 1.6], ['back', 3]] as const) {
    if (way !== '2.5 m' && side === 'across') continue;
    out.push({ name: `fetch ${way} ${side}${slope ? ' slope' : ''}`, id, from: [0, 0, a], slope, steps: [{ stand: 0.5 }, { go: [0, d], job: J.take, dur: J.dur, holds: J.what }, { go: [2.5, d + 2.5], job: J.put, dur: J.dur, holds: '' }, { go: [0, 0] }, { stand: 1.5 }] });
  }
  out.push({ name: 'turning about', id, from: [0, 0, 0], steps: [{ stand: 1 }, { go: [2, 1] }, { go: [-1.5, 1.6] }, { stand: 1 }, { go: [0.5, -1.5] }, { go: [0.2, 1.5] }, { stand: 2 }] });
  out.push({ name: 'a step up', id, from: [0, 0, 0], ground: (_x, z) => 0.12 * Math.min(1, Math.max(0, (z - 1.5) / 0.06)), steps: [{ stand: 0.5 }, { go: [0, 4] }, { stand: 1 }, { go: [0, 0] }, { stand: 1 }], skip: { T4: 'the edge itself is no place for a sole: the foot goes over it' } });
  out.push({ name: 'worn', id, from: [0, 0, 0], steps: [{ go: [0, 2.5], job: J.take, dur: J.dur, holds: J.what, set: { wear: 0.7 } }, { go: [2, 4] }, { stand: 1 }] });
  return out;
}
