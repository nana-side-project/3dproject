// What the acting is told of a resident each update: read from the island's own record, copied, never written back
// (DESIGN.md 1.3). One Snapper a resident; nothing is made anew in an update, only at a new job.
import type { Resident, Task } from '../residents';
import type { Cause, Frame, Host, Id, Line, Snap, V3, Weather } from './types';
import type { Land } from './land';

/** Jobs that may end at any moment, whatever their length says. */
const OPEN_END = /^(husk-beat|cord-work|sail-work|sail-rig|lab|sleep|fire|shelter|voyage)$/;
/** The facts of a job the characters' tables name. */
const FACTS = ['op', 'use', 'quick', 'rain', 'worn', 'kind', 'what', 'shown', 'to', 'deed', 'n'] as const;
const turnOf = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const NONE: Readonly<Record<string, string | number | boolean>> = Object.freeze({});

export function causeOf(why: string): Cause {
  return /^はじめて/.test(why) || why.includes('はじめて見る') ? 'new' : /うまくいかなかった|できなかった/.test(why) ? 'failed' : /頼|申し出|引き受け/.test(why) ? 'asked' : /話を聞い|によると/.test(why) ? 'heard'
    : /台風/.test(why) ? 'storm' : /終え|終わ|できた/.test(why) ? 'done' : 'none';
}

export class Snapper {
  readonly s: Snap; private px = NaN; private pz = 0; private py = 0; private ph = 0; private act = ''; private task: Task | null | undefined = undefined; private shut = true; private froze = false;
  /** The way left to walk, from where it stands: x, z, x, z ... */
  private way = new Float64Array(256); private ways = 0; private facts: Record<string, string | number | boolean> = {}; private roofT = 0;
  private lookAt: V3 = { x: 0, y: 0, z: 0 }; private goal = { x: 0, z: 0 }; private sun: V3 = { x: 0, y: 1, z: 0 }; private wx: Weather = { rain: 0, wind: 0, dir: 0, storm: false, rough: 0 };
  private said: Line = { act: '', frame: null, age: 0, dur: 4, to: null, at: null, who: 'dot', conv: 0 }; private saidAt: V3 = { x: 0, y: 0, z: 0 }; private words = '';
  cause: Cause = 'none';
  constructor(readonly r: Resident, readonly w: Land, readonly host: Host) {
    this.s = { id: r.id as Id, dt: 0, now: 0, jump: true, still: false, hidden: true, x: 0, y: 0, z: 0, head: 0, deck: 0, goal: null, speed: 0, turn: 0, rise: 0, stride: 0, togo: 0, bendIn: 99, bendBy: 0,
      act: 'idle', kind: '', t: 0, dur: 1, p: 0, left: 0, arrived: false, quick: false, rate: 1, leftSeen: 0, ends: 'time', tx: 0, tz: 0, spell: 1, work: null, sure: true, holding: '', findKind: -1, food: '', data: NONE,
      wet: false, depth: 0, under: 0, look: null, why: '', charge: -1, wear: -1, stuck: false, hunger: -1, sleepy: -1, eatAt: -1, sleepAt: -1, lightK: 0, asleepHours: false, night: 0,
      storm: false, rain: 0, windX: 0, windZ: 0, wind: 0, roofed: false, rough: 0, sunX: 0, sunY: 1, sunZ: 0, thinking: -1, thinkWhy: 'none', line: null, hears: null, meet: -1, probe: -1 };
  }
  /** Said aloud just now (the island's say()). */
  say(f: Frame | { act: string } | undefined, at: [number, number] | undefined, conv: number) {
    const L = this.said, r = this.r, full = f && Object.keys(f).length > 1 ? f as Frame : null, to = (f as { to?: string } | undefined)?.to; this.words = r.saying;
    L.act = f?.act ?? ''; L.frame = full; L.age = 0; L.dur = r.talk ? 2.4 + r.saying.length * 0.09 : Math.min(10, 4 + r.saying.length * 0.15); L.to = (to ?? (r.talk ? (r.talk.a === r ? r.talk.b : r.talk.a).id : null)) as Id | null;
    if (at) { this.saidAt.x = at[0]; this.saidAt.z = at[1]; this.saidAt.y = this.w.h(at[0], at[1]); L.at = this.saidAt; } else L.at = null; L.who = r.id as Id; L.conv = conv; this.s.line = L;
  }
  take(dt: number, now: number) {
    const { r, w, s } = this, tk = r.task, hidden = !w.drawn(r), still = w.still(), p = r.pos;
    s.dt = dt; s.now = now;
    const moved = Number.isNaN(this.px) ? 9 : Math.hypot(p.x - this.px, p.z - this.pz), turned = turnOf(r.head - this.ph), D = Math.max(dt, 1e-3);
    s.jump = moved > 2 || Math.abs(turned) > 1.5 || (this.shut && !hidden) || still !== this.froze; this.shut = hidden; this.froze = still; s.hidden = hidden; s.still = still;
    s.speed = s.jump ? 0 : moved / D; s.turn = s.jump ? 0 : turned / D; s.rise = s.jump ? 0 : (p.y - this.py) / D; if (!s.jump) s.stride += moved;
    this.px = s.x = p.x; this.py = s.y = p.y; this.pz = s.z = p.z; this.ph = s.head = r.head;
    const g = w.h(p.x, p.z), G = w.floor(p.x, p.z); s.deck = Math.max(0, G - g); s.wet = r.wet; s.depth = Math.max(0, w.water(p.x, p.z) - g); s.under = r.under;
    // what it is doing: a job, a walk to it, or a talk (its job then waits, and is not acted)
    const talks = !!r.talk, pause = r.mo.recheck > 0;
    if (r.act !== this.act || tk !== this.task) {
      const again = tk?.kind === 'ponder' && this.task?.kind === 'ponder' && r.act === this.act; if (!again) s.spell++;
      this.act = r.act; if (tk !== this.task) { this.task = tk; this.take_(tk); }
    }
    s.act = r.act; s.kind = tk && !talks ? tk.kind : ''; s.arrived = !!tk && !talks && tk.arrived && !pause; s.dur = tk ? tk.dur : 1; s.t = s.arrived ? tk!.t : 0; s.p = tk ? Math.min(1, s.t / Math.max(1e-6, s.dur)) : 0; s.left = Math.max(0, s.dur - s.t);
    s.rate = r.act === 'work' ? w.pace(r) : 1; s.leftSeen = s.left / s.rate; s.ends = tk && (tk.dur >= 1e8 || OPEN_END.test(tk.kind)) ? 'world' : 'time'; if (tk) { s.tx = tk.x; s.tz = tk.z; } s.quick = !!tk?.data?.quick;
    if (tk && (tk.kind === 'pit' || tk.kind === 'lab')) this.facts.share = w.share(r, s.p);
    s.sure = !tk || this.host.sure(s.id); s.holding = r.holding; s.findKind = r.holding === 'drift' || tk?.kind === 'find' || tk?.kind === 'shelve' ? w.findKind() : -1;
    s.food = s.kind === 'eat' && typeof tk!.data === 'string' ? tk!.data : s.kind === 'forage' && s.p > 0.8 ? tk!.data?.prey ?? '' : '';
    this.path(!!tk && !tk.arrived && !talks && !pause, tk);
    const look = r.mo.look; if (look) { this.lookAt.x = look.x; this.lookAt.y = look.y; this.lookAt.z = look.z; s.look = this.lookAt; } else s.look = null; s.why = r.mo.why; s.probe = r.mo.probe;
    const L = r.sp.living; s.charge = L ? -1 : r.battery; s.wear = L ? -1 : r.wear ?? 0; s.stuck = !!r.stuck; s.hunger = L ? r.hunger : -1; s.sleepy = L ? r.sleepy : -1; s.eatAt = r.body?.learn.eatAt ?? -1; s.sleepAt = r.body?.learn.sleepAt ?? -1;
    s.lightK = r.lightK ?? 0; s.night = w.night(); s.asleepHours = w.bedtime(r);
    const W = this.host.weather(p.x, p.z, this.wx); s.storm = W.storm; s.rain = W.rain; s.wind = W.wind; s.windX = Math.sin(W.dir); s.windZ = Math.cos(W.dir); s.rough = W.rough * w.sheltered(r);
    if ((this.roofT -= dt) <= 0 || s.jump) { this.roofT = 0.5; s.roofed = w.roofed(r); }
    const sun = this.host.sun(this.sun); s.sunX = sun.x; s.sunY = sun.y; s.sunZ = sun.z;
    s.thinking = w.thinking(r); s.thinkWhy = this.cause;
    if (s.line) { s.line.age += dt; if (r.saying !== this.words) s.line = null; }
    s.meet = r.talk ? w.stage(r.talk.a.id, r.talk.b.id) : -1;
  }
  /** What of a new job the characters may know. */
  private take_(tk: Task | null) {
    const d = tk?.data, f: Record<string, string | number | boolean> = this.facts = {}; if (!tk) { this.s.data = NONE; return; }
    if (d && typeof d === 'object' && !Array.isArray(d)) { for (const k of FACTS) { const v = d[k]; if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') f[k] = v; }
      if (this.w.isItem(d)) f.item = f.n = this.w.itemNumber(d.id); }
    else if (typeof d === 'string') f.what = d;
    if (tk.kind === 'forage') delete f.what;   // (what it will come up with is not known on the way down)
    this.w.facts(this.r, tk, f); this.s.data = f;
  }
  /* ---------- its way ---------- */
  private path(walks: boolean, tk: Task | null) {
    const { r, s, way } = this; let n = 0; const add = (x: number, z: number) => { if (n < 126) { const k = n * 2; if (n && Math.hypot(x - way[k - 2], z - way[k - 1]) < 0.02) return; way[k] = x; way[k + 1] = z; n++; } };
    s.goal = null; s.togo = 0; s.bendIn = 99; s.bendBy = 0; add(r.pos.x, r.pos.z); this.ways = 1; if (!walks || !tk) return;
    const g = r.goal, vk = (tk as { via?: string }).via, via = vk ? vk.split(',').map(Number) : null, tx = via ? via[0] : tk.x, tz = via ? via[1] : tk.z, ok = g && !g.none && Math.hypot(g.tx - tx, g.tz - tz) < 0.3, ex = ok ? g!.x : tx, ez = ok ? g!.z : tz;
    if (r.path) for (const q of r.path.pts) add(q[0], q[1]); add(ex, ez); if (via) add(tk.x, tk.z);
    this.ways = n; this.goal.x = ex; this.goal.z = ez; s.goal = this.goal;
    let len = 0, a0 = NaN; for (let i = 1; i < n; i++) { const dx = way[i * 2] - way[i * 2 - 2], dz = way[i * 2 + 1] - way[i * 2 - 1], a = Math.atan2(dx, dz); if (s.bendIn === 99 && i > 1) { const b = turnOf(a - a0); if (Math.abs(b) > 0.15) { s.bendIn = len; s.bendBy = b; } } a0 = a; len += Math.hypot(dx, dz); }
    s.togo = Math.max(0, len - 0.6);   // (it stops so far short: residents.ts, move)
  }
  ahead(m: number, out: V3): V3 {
    const way = this.way; let left = Math.min(m, this.s.togo), x = this.r.pos.x, z = this.r.pos.z;
    for (let i = 1; i < this.ways && left > 0; i++) { const dx = way[i * 2] - x, dz = way[i * 2 + 1] - z, l = Math.hypot(dx, dz); if (l < 1e-6) continue; const k = Math.min(1, left / l); x += dx * k; z += dz * k; left -= l; }
    out.x = x; out.z = z; out.y = this.w.floor(x, z); return out;
  }
}
