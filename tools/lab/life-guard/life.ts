// The life both checks live through (docs/ARCHITECTURE.md §7): an island that is already well on — house, pots, pier,
// field — taken up from a saved start, lived for some hours with every source of chance and time replaced, and written
// down closely enough that any change in what a resident does, in the world, or in the save shows, with the minute it
// began. Runs the same under node (fingerprint.ts) and in a browser (glb-page.ts). Never reads anyone's real save.
//
// The order matters: call seedWorld() before the app's modules are imported, as three.js and the modules draw chance
// while they load.

export interface Start { sim: number; store: [string, string][] }
export interface Phase { name: string; closedH: number; hours: number }
export interface Window { at: string; draws: number; stream: string; behaviour: string; world: string; where: string }
export interface LifePrint {
  phases: { name: string; built: { draws: number; stream: string; solids: string; placement: string }; windows: Window[]; save: string }[];
  /** Which things the run really touched — for a reader (and the coverage test) to see what the hashes stand for. */
  touched: { tasks: Record<string, Record<string, number>>; processes: Record<string, number>; state: Record<string, unknown> };
}

export const KEY = 'seaglass.residents.v1';
export const STEP_S = 0.5;
// (from where the save was made, an evening with the lamp burning and everyone at the fire; then closed over the night and
// opened again in the morning for a day's work — so loading a save, the hours lived unseen and both kinds of time are in it)
export const PHASES: Phase[] = [{ name: 'evening', closedH: 0, hours: 2.5 }, { name: 'day', closedH: 11.5, hours: 3 }];

/** 53-bit string hash (cyrb53): the same in node and in a browser, at once. */
export function hashOf(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0');
}

export interface SeededWorld { now(): number; set(ms: number): void; draws(): number; stream(): string }
/** Time and chance under the run's own hand: Date.now, performance.now and Math.random. */
export function seedWorld(sim: number, seed = 11): SeededWorld {
  let now = sim, a = seed, draws = 0, h = 2166136261;
  Date.now = () => now;
  Object.defineProperty(globalThis.performance, 'now', { value: () => now % 86400000, configurable: true });
  Math.random = () => {   // (mulberry32, as core/math.ts)
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const v = ((t ^ (t >>> 14)) >>> 0); draws++; h = Math.imul(h ^ v, 16777619) >>> 0;
    return v / 4294967296;
  };
  return { now: () => now, set: (ms) => { now = ms; }, draws: () => draws, stream: () => h.toString(16) };
}

/** A storage of the run's own, in place of the browser's. */
export function ownStorage(start: Start): Map<string, string> {
  const store = new Map<string, string>(start.store);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); } } });
  return store;
}

const num = (v: any) => (typeof v === 'number' ? v : v ?? null);
const taskOf = (t: any) => (t ? [t.kind, t.x, t.z, t.arrived ? 1 : 0, t.t, t.dur, t.opt ?? null] : null);
export const residentOf = (r: any) => [r.id, r.pos.x, r.pos.y, r.pos.z, r.head, r.act, taskOf(r.task), r.holding, num(r.hunger), num(r.sleepy), num(r.battery), r.wet, r.saying, r.walk, r.under, r.went ?? null, r.mo.stride, r.mo.key, r.mo.t, r.mo.look ? [r.mo.look.x, r.mo.look.y, r.mo.look.z] : null, r.stats];

export interface LifeModules {
  buildOcean: (loc: any) => any; loc: any; islandWeather: (ms: number) => any;
  Vector3: new (x?: number, y?: number, z?: number) => any; placementNext: () => number;
}
export interface LifeHooks {
  /** Between steps, now and then: a browser lets its network and pictures come in here. */
  breathe?: () => Promise<void>;
  /** After each step (n counts across the run). */
  step?: (n: number, O: any) => void;
  phases?: Phase[];
}

export async function live(w: SeededWorld, store: Map<string, string>, M: LifeModules, hooks: LifeHooks = {}): Promise<LifePrint> {
  const out: LifePrint = { phases: [], touched: { tasks: {}, processes: {}, state: {} } };
  let n = 0;
  // A stand-in for the residents' minds that asks no one: of what the world offers and is ready, the kind of step it has
  // taken least (ties by the world's own order). It goes through as many kinds of work as the hours allow.
  const taken: Record<string, number> = {};
  const brain = async (i: any) => {
    const kinds = (i.options ?? []).filter((o: any) => o.ready !== false).map((o: any) => ({ o, k: `${i.who}:${o.id.split(':').slice(0, /^(site|voyage)/.test(o.id) ? 2 : 1).join(':')}` }));
    if (!kinds.length) return null;
    let best = kinds[0]; for (const c of kinds) if ((taken[c.k] ?? 0) < (taken[best.k] ?? 0)) best = c;
    taken[best.k] = (taken[best.k] ?? 0) + 1;
    return { goal: { text: '試し', why: '順に' }, plan: [best.o.id] };
  };
  for (const ph of hooks.phases ?? PHASES) {
    w.set(w.now() + ph.closedH * 3600e3);
    const O = M.buildOcean(M.loc), R = O.residents;
    R.setBrain(brain);
    let told = ''; R.onEvent = (kind: string, text: string, r: any) => { told += `${kind}|${text}|${r?.id};`; };
    // (every solid round the homestead and the beach: trunks, rocks, driftwood, and what has been built)
    const dot = R.list.find((r: any) => r.id === 'dot'), solidsNow = () => {
      const all: string[] = []; R.solids.each(dot.sp.home[0], dot.sp.home[1], 120, (s: any) => all.push(`${s.kind},${s.x},${s.z},${s.r},${s.y0},${s.y1}`)); return hashOf(all.sort().join(';'));
    };
    const built = { draws: w.draws(), stream: w.stream(), solids: solidsNow(), placement: hashOf(String(M.placementNext())) };
    const cam = new M.Vector3(), windows: Window[] = [];
    let trace = '';
    const steps = Math.round(ph.hours * 3600 / STEP_S), per = 60 / STEP_S;
    for (let k = 1; k <= steps; k++) {
      w.set(w.now() + STEP_S * 1000);
      if (k % per === 1) R.setWeather(M.islandWeather(w.now()));
      // (from above Dot: everyone near is posed, as on the stream — the models draw chance of their own as they move)
      cam.set(dot.pos.x, dot.pos.y + 20, dot.pos.z);
      R.update(STEP_S, w.now(), cam);
      await null; await null;   // (a mind's answer comes in between two steps, always the same two)
      for (const r of R.list) { trace += JSON.stringify(residentOf(r)); if (r.task) { const t = (out.touched.tasks[r.id] ??= {}); t[r.task.kind] = (t[r.task.kind] ?? 0) + 1; } }
      hooks.step?.(++n, O);
      if (hooks.breathe && k % 20 === 0) await hooks.breathe();
      if (k % per === 0) {
        const whole = k % (per * 5) === 0;
        windows.push({ at: new Date(w.now() + 9 * 3600e3).toISOString().slice(5, 16), draws: w.draws(), stream: w.stream(), behaviour: hashOf(trace + told),
          world: whole ? hashOf(JSON.stringify([R.village, R.lab, R.drift]) + solidsNow()) : '',
          where: R.list.map((r: any) => `${r.id} ${r.task?.kind ?? '-'} ${r.pos.x.toFixed(2)},${r.pos.z.toFixed(2)}${r.holding ? ' +' + r.holding : ''}`).join(' | ') });
        trace = ''; told = '';
      }
    }
    R.save();
    out.phases.push({ name: ph.name, built, windows, save: hashOf(store.get(KEY) ?? '') });
    for (const x of Object.values(R.lab.runs) as any[]) out.touched.processes[`${x.processId} ${x.status}`] = (out.touched.processes[`${x.processId} ${x.status}`] ?? 0) + 1;
    const v = R.village;
    out.touched.state = { hut: dot.stats.built, house: v.house.n, pier: v.pier, deck: v.deck, raft: v.raft.parts, plots: JSON.parse(store.get(KEY) ?? '{}').plots?.map((p: number[]) => p[0]), wall: v.wall?.n, clayPit: !!v.clayPit, catcher: !!v.catcher, fires: v.fires, equipment: Object.keys(R.lab.equipment), shelf: [...new Set((Object.values(R.lab.lots) as any[]).map((l) => l.materialId))].sort() };
  }
  return out;
}

/** Where two lives part: null when they are the same, otherwise what differs first, in words. */
export function parting(a: LifePrint, b: LifePrint, A = 'A', B = 'B'): string | null {
  for (let p = 0; p < Math.max(a.phases.length, b.phases.length); p++) {
    const x = a.phases[p], y = b.phases[p];
    if (!x || !y) return `phase ${p}: only in one of them`;
    const bd = (['draws', 'stream', 'solids', 'placement'] as const).filter((k) => x.built[k] !== y.built[k]);
    if (bd.length) return `${x.name}: already different when the island was built (${bd.join(', ')}): draws ${x.built.draws} / ${y.built.draws}, solids ${x.built.solids} / ${y.built.solids}`;
    for (let i = 0; i < Math.max(x.windows.length, y.windows.length); i++) {
      const u = x.windows[i], v = y.windows[i]; if (!u || !v) return `${x.name}: a different length`;
      const d = (['behaviour', 'draws', 'stream', 'world', 'where'] as const).filter((k) => u[k] !== v[k]);
      if (d.length) return `${x.name}, minute ${i + 1} (island clock ${u.at}): ${d.join(', ')} differ\n  ${A}: draws ${u.draws}; ${u.where}\n  ${B}: draws ${v.draws}; ${v.where}`;
    }
    if (x.save !== y.save) return `${x.name}: the lives are the same but the save differs`;
  }
  return null;
}
