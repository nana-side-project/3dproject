// ?film=1: the storyteller, in the place of director.ts (live.ts takes the one or the other; the same calls). It does not ask
// whose turn it is but what is going on: a THREAD is a matter somebody is in the middle of — something to be fetched, put
// on, eaten, told — with an answer coming. It asks the lens for pictures and takes them (shots.ts). Twice a second:
//   what is going on   `read`: the matter of each one, how far its next deed is and how long that takes
//   what comes next    `plan`: the deeds of the next minutes that can be seen whole — of two that clash the weightier one.
//                      The first of them is the APPOINTMENT: whatever is shown till then is over in time for it
//   a deed             `passage`: waited for where it will be; the one who comes, what it goes to, the deed, the face that sees
//                      the result. LOCKED from 15 s before it to the end of what comes after: only a body in danger or a
//                      first of the island's breaks it. Nobody comes: 10 s, then where it is instead, and the matter is let go
//   in between         `fill`: the one who sets out; one at rest — its breath, what it sees, its face, what it has made;
//                      the island, the sea and the sky (sky2.ts), only with a join and to about a sixth of the time
//   round the fire     `company`: who speaks, who listens, the fire, all of them
//  Two threads at a time: a third is taken up as one of them has come to its end.
//  Cuts come from what happens (an entry, a gaze, an answer, one leaving, a line); the longest a picture may stay is only the
//  end of patience. Two pictures never take turns.
//  It only reads, and only what could be seen or is already so: never a result drawn ahead of its time (what a dive will
//  bring is known in the task as it begins), and it draws no chance.
import { awake, type DirectorCtx } from './director';
import { FAR_M, WIDE, type FilmWorld, type Join, type Lens, type Shot, type Sky, type V, type Wish } from './shots';

export type Phase = 'notice' | 'weigh' | 'go' | 'try' | 'outcome' | 'after' | 'rest';
export interface Thread {
  id: string; who: string[];
  about: (V & { r: number }) | null;
  phase: Phase;
  /** s to the answer: the way left and the deed left. */ due: number;
  /** s to the beginning of the deed. */ to: number;
  /** Something with an answer soon after it is begun: to be seen whole. */ deed: boolean;
  stake: number; tries: number; /** another way than last time, after it had failed */ changed: boolean;
  seen: { place: boolean; face: boolean; object: boolean; deed: boolean; outcome: boolean; after: boolean };
}
export interface StoryCtx extends DirectorCtx { film: { lens: Lens; sky: Sky; world: Pick<FilmWorld, 'clockMs' | 'look'> & Partial<Pick<FilmWorld, 'eye' | 'world'>> } }
/** Each cut, for the checks and the log. */
export interface Cut { at: number; thread: string; phase: Phase | 'sky'; size: string; who: string; due: number; join: string; why: string }
/** Each deed taken up, and how that ended: whole; in vain (nobody came); broken off, by what; let go for a weightier one before its time. */
export interface Deed { who: string; kind: string; x: number; z: number; at: number; to: number; late: boolean; end?: number; how?: 'whole' | 'vain' | 'broken' | 'let go'; by?: string }

/** What a deed belongs to: the matter goes on from one to the next of a kind. And what hangs on it. */
const OF: Record<string, string> = {}, put = (m: string, l: string) => { for (const k of l.split(' ')) OF[k] = m; };
put('food', 'forage eat graze harvest-early'); put('body', 'shiver doze'); put('friend', 'ask give tell say answer show approach'); put('find', 'collect pile find shelve reef seastone ledge nest'); put('watch', 'watch swim explore visit think chart photo admire survey study-observe study-draw study-explore study-share'); put('fire', 'fire');
put('rest', 'sleep charge rest nap float idle study-rest study-pause bask groom look wander shelter ponder');
/** What leaves something standing where it was done (a thing fetched leaves nothing to look at). */
const LEAVES = new Set('place pile stack stackwood plant replant till chop house lash deck post base fit shelve wall nest pit fire charcoal kiln topput cord-lash sail-rig'.split(' '));
const STAKE: Record<string, number> = { body: 0.9, friend: 0.7, work: 0.7, fire: 0.6, food: 0.55, find: 0.45, watch: 0.25, rest: 0.12 };
const LOCK_S = 15, AFTER_S = 6, NAME_S = 5, LINE_S = 10, LONG_S = 150, SOON_S = 240, VAIN_S = 10, END_S = 110;
/** A change over FAR_M, to another part of the island: not for a short while, nor again soon after the last. */
const HOP_S = 100, WHILE_S = 40, WHILE1_S = 30;
/** One at its work, the whole of it: so long and then another picture of it, unless something comes of it. */
const WORK_S = 13;
/** So long before it is locked (LOCK_S before the answer) the picture goes to where it will be: not much sooner than it comes into it. */
const SOON1_S = 10;
/** Two pictures do not take turns, unless the one on the air has been on for so long. */
const TURNS_S = 12;
/** The share of the time that is the island's, over the last half hour. */
const WORLD = 0.17, WORLD_TAU = 1800;
/** What hangs on what: the sky's and the sea's pictures (their names, sky2.ts) and the matters. */
const HANGS: [RegExp, RegExp][] = [[/tide|sea|wave|swell|low|beach/, /^(find|food)/], [/rain|clear|cloud|storm|wind/, /^(work|find)/], [/light|dusk|dawn|sun/, /^work/]];

interface T extends Thread {
  r: any; kind: string; /** the deed: a new one, a new key */ key: any; dur: number; site: string;
  /** when it was last on the air, came to its answer, was let go */ on: number; came: number; off: number; /** when a deed of it was last seen whole */ whole: number;
  /** which pictures of this visit, of this way, have been shown */ had: Set<string>; way: Set<string>;
  /** when each of its pictures was last shown; what it was at before */ ago: Record<string, number>; sites: string[];
  failed: boolean; took: Deed | null; danger: boolean;
  /** a place on its way, waited at till it has gone by */ mid: { x: number; z: number; n: number; near: boolean } | null;
}
/** The way left to where it is going (m). */
export function wayLeft(r: any): number {
  const k = r.task; if (!k || k.arrived) return 0; let x = r.pos.x, z = r.pos.z, m = 0;
  for (const [a, b] of r.path?.pts?.length ? r.path.pts : [[k.x, k.z]]) { m += Math.hypot(a - x, b - z); x = a; z = b; } return m;
}
/** Where it will be on its way `m` metres on; null: there before that, or all but there. */
export function wayPoint(r: any, m: number): { x: number; z: number } | null {
  const k = r.task; if (!k || k.arrived) return null; let x = r.pos.x, z = r.pos.z; const P: [number, number][] = r.path?.pts?.length ? r.path.pts : [[k.x, k.z]];
  for (const [a, b] of P) { const l = Math.hypot(a - x, b - z); if (l >= m && l > 0) return { x: x + (a - x) * m / l, z: z + (b - z) * m / l }; m -= l; x = a; z = b; } return null;
}
/** The matter r is in the middle of, as it stands (null: away at sea). goes: how fast on the whole of its way (m/s; 0: not known). */
export function threadOf(r: any, goes = 0): Omit<Thread, 'tries' | 'changed' | 'seen'> | null {
  const k = r.task, kind: string = k?.kind ?? '', up = awake(r); if (!up && kind === 'voyage') return null;
  const at = k ? { x: k.x, y: r.pos.y, z: k.z, r: 1.5 } : null, one = [r.id]; if (!up) return { id: `rest:${r.id}`, who: one, about: at, phase: 'rest', due: 1e9, to: 0, deed: false, stake: 0.05 };
  // (two talking: as long as there are lines left)
  if (r.talk) { const b = r.talk.a === r ? r.talk.b : r.talk.a, left = 4 * Math.max(1, (r.talk.lines?.length ?? 2) - (r.talk.i ?? 0)); return { id: `friend:${[r.id, b.id].sort().join('+')}`, who: [r.id, b.id], about: at, phase: 'try', due: left, to: 0, deed: true, stake: STAKE.friend }; }
  if (kind === 'fire' && k.arrived) return { id: 'fire:all', who: one, about: at, phase: 'rest', due: 1e9, to: 0, deed: false, stake: STAKE.fire };
  const after = kind === 'after' || kind === 'review', of = OF[after ? k.data?.of ?? 'place' : kind] ?? (k ? 'work' : 'rest'), speed = goes || Math.max(0.1, (r.wet && r.sp?.swimSpeed) || r.sp?.speed || 0.5);
  const to = k && !k.arrived ? wayLeft(r) / speed : 0, left = k ? Math.max(0, k.dur - (k.arrived ? k.t : 0)) : 1e9, long = !!k && k.dur > LONG_S, deed = !!k && !after && of !== 'rest' && kind !== 'eat' && !long;
  // (what is eaten is what came of the dive)
  const phase: Phase = after || (kind === 'eat' && k.t < 14) ? 'after' : of === 'rest' || of === 'body' || kind === 'eat' ? 'rest' : !k.arrived ? 'go' : long ? 'rest' : left > 1.5 ? 'try' : 'outcome';
  return { id: `${of}:${r.id}`, who: one, about: at, phase, due: to + left, to, deed, stake: STAKE[of] };
}

export function makeStory(ctx: StoryCtx) {
  const { lens, sky, world } = ctx.film, all = new Map<string, T>(), now = new Map<string, T>(), log: Cut[] = [], deeds: Deed[] = [];
  let planned: T | null = null, t = 0, every = 0, lead: T | null = null, pair: string[] = [], leadAt = 0, named = -1e9, named0 = -1e9, came: { id: string; at: number } | null = null, joined = '', list: any[] = [];
  let line = '', lineAt = -1e9, look0: V | null = null, spell = 0, spells: Record<string, { at: V; n: number; t: number }> = {}, wAir = 0.7 * WORLD, first: { id: string; at: number } | null = null, wait: { T: T; key: any; by: number } | null = null, made: Record<string, { x: number; y: number; z: number; at: number }> = {}, keys: string[] = [], ring = 0, hop = -1e9, stood: V | null = null;
  const none = () => ({ place: false, face: false, object: false, deed: false, outcome: false, after: false }), dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

  /* ---- what is going on ---- */
  /** How fast it comes nearer on the whole of its way (m/s; 0: not known): some of it in the water and some of it on land, which one that swims well does at a third of that. */
  const paces: Record<string, { k: any; at: number; v: number }> = {};
  function pace(r: any): number {
    const k = r.task, h = world.world?.()?.h, a = r.sp?.speed || 0.5, b = r.sp?.swimSpeed || a; if (!k || k.arrived || r.talk || !h || b === a) { delete paces[r.id]; return 0; } const was = paces[r.id]; if (was?.k === k && t - was.at < 4) return was.v;
    let x = r.pos.x, z = r.pos.z, m = 0, s = 0; for (const [u, w] of (r.path?.pts?.length ? r.path.pts : [[k.x, k.z]]) as [number, number][]) { const l = Math.hypot(u - x, w - z), n = Math.max(1, Math.ceil(l / 3)); for (let i = 0; i < n; i++) { const c = (i + 0.5) / n; s += l / n / (h(x + (u - x) * c, z + (w - z) * c) > -0.15 ? a : b); } m += l; x = u; z = w; }
    const v = s > 0 ? m / s : 0; paces[r.id] = { k, at: t, v }; return v;
  }
  function read(R: any) {
    list = R.list; const live = new Set<string>();
    for (const r of list) {
      const k = r.task, had = now.get(r.id);
      // (a moment's thought between two things is part of neither: as it was)
      if (k?.kind === 'ponder' && had && !r.talk) { if (had.deed) end(had, r); had.phase = t - had.came < AFTER_S ? 'after' : 'rest'; had.deed = false; had.due = 1e9; had.key = null; live.add(had.id); continue; }
      const n = threadOf(r, pace(r)); if (!n) { if (had) end(had, r); now.delete(r.id); continue; }
      // (a deed just done: what came of it is its own still, for a breath, whatever it turns to)
      if (had && n.id !== had.id && n.phase !== 'after' && had.kind !== 'talk' && !r.talk && !(n.deed && n.to < 4) && OF[k?.kind] !== 'body') { if (had.deed) end(had, r); if (t - had.came < AFTER_S) { had.phase = 'after'; had.deed = false; had.due = AFTER_S - (t - had.came); live.add(had.id); continue; } }
      const key = r.talk ?? (k?.kind === 'approach' ? `approach ${k.data}` : n.id === 'fire:all' ? 'fire' : k), old = all.get(n.id); if (had && (had.id !== n.id || had.key !== key)) end(had, r);
      const q: T = old ?? { ...n, r, kind: '', key: null, dur: 0, site: '', tries: 0, changed: false, seen: none(), on: -1e9, came: -1e9, off: -1e9, whole: -1e9, had: new Set(), way: new Set(), ago: {}, sites: [], failed: false, took: null, danger: false, mid: null };
      if (n.id === 'fire:all' && live.has(n.id)) { if (!q.who.includes(r.id)) q.who.push(r.id); now.set(r.id, q); continue; }
      if (n.phase !== 'after' && key !== q.key) {   // (something new: the same again, or, after it had failed, another way)
        const site = k ? `${k.kind} ${k.data?.patch ?? ''}` : '', near = !!q.about && !!n.about && Math.hypot(q.about.x - n.about.x, q.about.z - n.about.z) < 12, chain = n.id[0] !== 'w' && q.sites.includes(site) && t - q.came < 200 && !!q.about && !!n.about && Math.hypot(q.about.x - n.about.x, q.about.z - n.about.z) < 40, again = site === q.site && near && t - q.came < 200 || chain;
        q.tries = again ? q.tries + 1 : 0; q.changed = !again && q.failed && !!q.site; q.site = site; if (site) q.sites = [site, ...q.sites].slice(0, 3); q.seen = none(); q.way.clear();
        if (n.deed || n.phase !== 'rest') q.took = null;
      }
      Object.assign(q, n, { r, kind: r.talk ? 'talk' : k?.kind ?? '', key, dur: k?.dur ?? 0, danger: OF[k?.kind] === 'body' && k.t < 40 });
      if (q.phase === 'rest' && t - q.came < AFTER_S && !k) q.phase = 'after';
      all.set(n.id, q); now.set(r.id, q); live.add(n.id);
    }
    for (const [id, q] of all) if (!live.has(id) && t - q.on > 900 && t - q.came > 900) all.delete(id);
  }
  /** What it was at is over: done, or not. */
  function end(q: T, r: any) {
    if (q.deed && q.to < 0.6 && q.key) {
      q.came = t; q.failed = !!q.key.failed || (q.kind === 'forage' && r.task?.kind !== 'eat' && r.task?.data?.of !== 'forage');
      if (!r.wet && q.about && LEAVES.has(q.kind)) made[r.id] = { x: q.about.x, y: q.about.y, z: q.about.z, at: t };
    }
    q.deed = false;
  }
  /** The picture has lost what it is of: not left for that before it has had its four seconds, if it can be borne. */
  const gone = (on: ReturnType<Lens['on']>) => !!on && on.lost > (on.age >= 4 ? 1.5 : 3.5);
  const active = (q: T | null): q is T => !!q && q.who.some((w) => now.get(w) === q), after = (q: T) => q.phase === 'after' || t - q.came < AFTER_S;
  /** The same again and again (a dive after a dive): looked in on, no more. */
  const stale = (q: T) => q.tries > 1 && q.tries % 4 !== 0 && !q.took;
  const locked = (q: T | null): boolean => active(q) && !(stale(q) && q.deed) && ((q.deed && q.to < LOCK_S) || (after(q) && t - q.on < 3)) && !(q.off > t - 60);
  /** What is at stake, the nearness of its answer, how often it has been the same, how long ago it was last on. */
  const weight = (q: T): number => bare(q) * (q === lead ? 1.25 : t - q.on < (q.phase === 'rest' ? 300 : 90) ? (q.phase === 'rest' ? 0.3 : 0.6) : 1 + Math.min(1, (t - q.on) / 900));
  /** The same, whoever has been on the air lately. */
  const bare = (q: T): number => {
    const d = q.due, stake = q.phase === 'rest' && !q.danger && q.id !== 'fire:all' ? 0.06 + 0.5 * q.stake : q.stake, near = q.phase === 'rest' ? (q.kind && !q.r.task?.arrived ? 0.35 : 0.8) : after(q) || (d >= 10 && d <= 90) ? 1 : d < 10 ? 0.9 : d < SOON_S ? 0.6 : 0.12;
    return stake * near * 0.5 ** Math.min(3, q.tries) * (q.changed ? 2 : 1) * (first?.id === q.r.id ? 3 : 1);
  };

  /* ---- what comes next ---- */
  const done = (id: string) => { const q = all.get(id); return !q || !active(q) || q.off > t - 60 || q.phase === 'rest' || q.to > 90; };
  const may = (q: T) => pair.includes(q.id) || pair.length < 2 || pair.some(done);
  /** What it weighs against another deed at the same time: one taken up already, and the matter that has just been followed to an answer, which now goes on, before a new one. */
  const goesOn = (q: T) => bare(q) * (q.took ? 1.5 : 1) * (t - q.whole < 240 ? 1.8 : 1);
  /** The deeds to come that can be seen whole: of two that clash the weightier one, two threads at most. The first of them. */
  function plan(): T | null {
    const l = [...new Set(now.values())].filter((q) => q.deed && q.phase === 'go' && q.to < SOON_S && q.off < t - 60 && !stale(q) && may(q) && (q.kind !== 'tell' && q.kind !== 'approach' || q.to < 45)).sort((a, b) => goesOn(b) - goesOn(a)), keep: T[] = [];
    // (one matter put in while another is on its way: seen whole once, and then the first goes on)
    const first = (q: T) => l.some((a) => a !== q && t - a.whole < 240 && a.whole < q.whole && !q.danger);
    for (const q of l) { if (first(q) && !(q === lead && q.to < LOCK_S)) continue; const a = q.to - LOCK_S, b = q.due + AFTER_S; if (keep.every((p) => b < p.to - LOCK_S + 4 || a > p.due + AFTER_S - 4)) keep.push(q); else if (q.took && !q.took.how) close(q, 'let go', keep[0].id); }
    return keep.sort((a, b) => a.to - b.to)[0] ?? null;
  }
  function close(q: T, how: Deed['how'], by = '') { if (q.took && !q.took.how) { if (how === 'whole') q.whole = t; q.took.how = how; q.took.by = by; q.took.end = world.clockMs(); } }
  function take(q: T) { if (q.took || !q.deed || q.kind === 'talk') return; q.took = { who: q.r.id, kind: q.kind, x: q.about?.x ?? 0, z: q.about?.z ?? 0, at: world.clockMs(), to: Math.round(q.to), late: q.to < 1 }; deeds.push(q.took); if (deeds.length > 2000) deeds.shift(); }
  function turnTo(q: T) {
    if (q === lead) return; if (lead?.took && !lead.took.how && locked(lead)) close(lead, 'broken', q.id);
    if (!pair.includes(q.id)) { if (pair.length > 1) pair.splice(Math.max(0, pair.findIndex(done) < 0 ? pair.indexOf(lead?.id ?? '') : pair.findIndex(done)), 1); pair.push(q.id); }
    if (!lead || lead.r.id !== q.r.id || t - leadAt > 120) leadAt = t; lead = q; q.had.clear();
  }

  /* ---- the pictures ---- */
  const spot = (q: T) => `@${Math.round(q.about?.x ?? 0)},${Math.round(q.about?.z ?? 0)}`;
  interface Spell { at: V; n: number; t: number }
  const glances: Record<string, Spell & { till: number }> = {};
  /** What r looks at now: a thing (its `look`), or as far as its eyes go. A new one, a new picture. */
  function gaze(r: any): Spell | null {
    // (a glance is over in three or four seconds: what it was at is worth its picture a little longer)
    const w = r.mo?.why, own = w === 'way' || r.act === 'sleep' ? null : world.look(r.id), was = glances[r.id]; if (own && w !== 'hands' && w !== 'work' && (!was || dist(was.at, own) > 2.5 || t - was.till > 60)) glances[r.id] = { at: { ...own }, n: ++spell, t, till: t }; const q = glances[r.id];
    if (q) { if (own && dist(q.at, own) <= 2.5) q.till = t; if (t - q.t < 7 && t - q.till < 4 && r.act !== 'sleep') return q; }
    let g = w === 'way' || r.act === 'sleep' ? null : world.look(r.id), e = g || w === 'way' || r.act === 'sleep' ? null : world.eye?.(r.id); if (e) g = { x: e.at.x + e.dir.x * 45, y: Math.max(0.4, e.at.y + e.dir.y * 45), z: e.at.z + e.dir.z * 45 };
    if (!g) return null; const s = spells[r.id]; if (s && dist(s.at, g) < (e ? 12 : 2.5)) return s; return (spells[r.id] = { at: { ...g }, n: ++spell, t });
  }
  /** The one r looks at, or (no g) who is close by it: its face is what r sees. */
  const beside = (r: any, g?: V | null) => list.filter((o) => o !== r && awake(o) && Math.hypot(o.pos.x - (g ?? r.pos).x, o.pos.z - (g ?? r.pos).z) < (g ? 0.9 : 4)).sort((a, b) => Math.hypot(a.pos.x - r.pos.x, a.pos.z - r.pos.z) - Math.hypot(b.pos.x - r.pos.x, b.pos.z - r.pos.z))[0] ?? null;
  /** The pictures there are of q and its r. */
  function views(q: T, r = q.r) {
    const id = (b: string) => `${q.id}/${b}${q.who.length > 1 ? `:${r.id}` : ''}`, base = { who: r.id as string }, k = r.task, g = gaze(r), rest = q.phase === 'rest', p = q.about, slow = r.id === 'kame' ? 1.4 : r.id === 'rakko' ? 0.8 : 1, m = made[r.id], o = (g && beside(r, g.at)) || (r.talk ? null : beside(r));
    const ahead = k && p && !r.talk ? { x: k.x, z: k.z, head: typeof k.data?.face === 'number' ? k.data.face as number : null, kind: k.act as string } : undefined, full = q.deed && q.due < 100;
    return {
      comes: ahead && !k.arrived && q.deed && q.to < 150 ? { ...base, id: id('comes') + spot(q), size: 'place', ahead, min: 5, max: 40, until: 'enter' } as Shot : null,
      // (somewhere on its way: it comes into the picture, and goes out of it)
      passes: q.mid && k && !k.arrived && q.phase === 'go' && !r.wet ? { ...base, id: id('passes') + `#${q.mid.n}`, size: 'place', ahead: { x: q.mid.x, z: q.mid.z, head: null, kind: 'walk' }, min: 6, max: 40, until: 'leave' } as Shot : null,
      arrives: ahead && q.deed ? { ...base, id: id('arrives') + spot(q), size: 'figure', ahead, min: 5, max: Math.max(40, Math.min(END_S, q.due + 12)), until: 'outcome' } as Shot : null,
      // (what it goes to; what it has come of. What was found is picked up: nothing of it lies there)
      target: p && !r.talk && (q.deed || after(q)) && !(after(q) && q.id.startsWith('find:')) ? { ...base, id: id('target') + spot(q), size: 'seen', about: after(q) && (k?.data?.of || (k?.kind === 'review' && k.data)) ? { x: k.data.x, y: k.data.y, z: k.data.z } : { x: p.x, y: p.y + 0.2, z: p.z }, min: 4, max: 8, until: 'time' } as Shot : null,
      peer: o ? { who: o.id, id: id(`peer:${o.id}`), size: 'face', min: 4, max: 9, until: 'time' } as Shot : null,
      sees: g ? { ...base, id: id(`sees#${g.n}`), size: 'seen', about: g.at, min: rest ? 6 : 4, max: rest ? 22 * slow : 8, until: 'time' } as Shot : null,
      face: { ...base, id: id('face'), size: 'face', min: rest ? 6 : 4, max: rest ? 20 * slow : 12, until: 'gaze' } as Shot,
      hands: k?.arrived && (r.holding || ['work', 'hammer', 'pick', 'eat'].includes(r.act)) ? { ...base, id: id('hands'), size: 'hands', min: 6, max: 15, until: 'outcome' } as Shot : null,
      goes: { ...base, id: id('goes'), size: 'figure', min: rest ? 10 : 6, max: rest ? (k && !k.arrived ? 22 : 50 * slow) : q.phase === 'go' ? 22 : full ? END_S : 45, until: rest ? 'gaze' : 'outcome' } as Shot,
      // (small, in the space it is in: a head between two rocks, a sleeper and its trees)
      wide: (q.phase === 'go' || (k && !k.arrived)) && !r.wet ? null : { ...base, id: id('wide') + `@${Math.round(r.pos.x / 8)},${Math.round(r.pos.z / 8)}`, size: 'place', about: { x: r.pos.x, y: r.pos.y, z: r.pos.z }, min: 8, max: rest ? 32 * slow : 26, until: 'leave' } as Shot,
      made: m && t - m.at < 3600 && Math.hypot(m.x - r.pos.x, m.z - r.pos.z) < 120 ? { id: id('made') + `@${Math.round(m.x)},${Math.round(m.z)}`, size: 'place', about: { x: m.x, y: m.y, z: m.z }, min: 8, max: 22, until: 'time' } as Shot : null,
    };
  }
  /** What r looks at: another's face, or the thing. */
  const looks = (q: T, r: any) => { const v = views(q, r), g = gaze(r); return g && beside(r, g.at) ? [v.peer] : [v.sees]; };
  type View = keyof ReturnType<typeof views>;
  /** One of sky2.ts's (a `thread/beat` is this file's own). */
  const ofSky = (s?: Shot | null) => !!s && !s.id.includes('/');
  const kindOf = (s: Shot) => `${s.size} ${s.who ?? s.id}`, beat = (s?: Shot) => (s?.id.split('/')[1] ?? '').split(/[@#:]/)[0];
  /** Whether s may follow what is on the air: another width (or another thing, another one), and never the third turn of two. */
  function follows(s: Shot, hard = false): boolean {
    const on = lens.on()?.shot, k = kindOf(s), n = keys.length; if (!on) return true; if (s.id === on.id) return false;
    // (it has gone out of the picture that was waiting for it: what follows it is no second one of the same)
    if (s.who === on.who && gone(lens.on()) && (on.ahead || lens.on()!.lost > 3)) return true;
    if (k !== keys[n - 1] && keys[n - 2] === k && keys[n - 3] === keys[n - 1] && lens.on()!.age < TURNS_S && !gone(lens.on())) return false;   // (but one that is no picture any more is left for whatever there is)
    if (hard) return k !== keys[n - 1]; return on.who !== s.who || on.size === 'seen' && s.size !== 'seen' || s.size === 'seen' && on.size !== 'seen' || Math.abs(WIDE[on.size] - WIDE[s.size]) >= 1.5;
  }
  /** Whether nobody would be in it for a good while yet: a place waited at is empty for some seconds, not for a quarter of a minute. */
  const early = (s: Shot, q: T) => { if (!s.ahead || q.phase !== 'go') return false; const b = beat(s), r = q.r; return b === 'arrives' ? q.to > 9 : b === 'comes' ? q.to > 24 : b === 'passes' ? Math.hypot(r.pos.x - s.ahead.x, r.pos.z - s.ahead.z) > 11 * ((r.wet ? r.sp?.swimSpeed : r.sp?.speed) || 0.5) : false; };
  /** The first of them that can be taken. */
  function cut(l: (Shot | null | undefined | false)[], q: T, why: string, join: Join | '' = '', hard = false): boolean {
    for (const s of l) {
      if (!s || early(s, q) || !follows(s, hard) || lens.answer(s.id).state !== 'good' || !lens.take(s.id)) continue;
      keys.push(kindOf(s)); if (keys.length > 8) keys.shift(); joined = join; look0 = s.who ? spells[s.who]?.at ?? null : null;
      const p = s.ahead ?? list.find((x) => x.id === s.who)?.pos ?? s.about; if (p && !ofSky(s)) { if (stood && Math.hypot(p.x - stood.x, p.z - stood.z) > FAR_M) hop = t; stood = { x: p.x, y: 0, z: p.z }; }
      const island = ofSky(s), c: Cut = { at: world.clockMs(), thread: island ? s.id : q.id, phase: island ? 'sky' : q.phase, size: s.size, who: s.who ?? '', due: Math.round(Math.min(q.due, 1e5)), join, why }; log.push(c); if (log.length > 5000) log.shift();
      ctx.cam?.(c.who || 'island', Math.round(100 * weight(q)), c.size, `${c.thread} ${beat(s)} ${c.phase}${join ? ` ${join}` : ''}: ${why}`);
      if (!island) { q.on = t; if (beat(s) === 'sees' && q.had.has('face') && !q.had.has('again')) { q.had.delete('face'); q.had.add('again'); } q.had.add(beat(s)); q.ago[beat(s)] = t; if (q.phase === 'go') q.way.add(beat(s)); if (q.deed && (q.to < LOCK_S || (s.ahead && beat(s) !== 'passes'))) take(q);  if (s.ahead && q.phase === 'go' && beat(s) !== 'passes') wait = { T: q, key: q.key, by: t + q.to + VAIN_S }; }
      return true;
    }
    return false;
  }
  /** What of q has been on the air (as it is shown, not only as it is cut to). */
  function shown(q: T, s: Shot) {
    const S = q.seen; if (!s.who || !q.who.includes(s.who)) return; q.on = t;
    if (s.size === 'place') S.place = true; if (s.size === 'face') S.face = true; if (s.size === 'seen' || s.size === 'hands') S.object = true;
    if (after(q)) S.after = true; else if (q.phase === 'try') S.deed = true; if (q.phase === 'outcome') S.outcome = true;
  }

  /* ---- a deed, from the coming to what comes after ---- */
  function passage(q: T, why = '') {
    const on = lens.on(), r = q.r, v = views(q), S = on?.shot, mine = !!S?.who && q.who.includes(S.who), b = mine ? beat(S) : '', age = on?.age ?? 99, lost = gone(on), ripe = !on || lost || age >= S!.min, go = (l: View[], w: string, hard = false) => cut(l.map((n) => v[n]), q, w, S?.size === 'island' ? 'over' : '', hard);
    if (!mine) { if (ripe || (q.to < 8 && age >= 4)) go(q.phase !== 'go' ? (after(q) ? ['face', 'goes'] : ['goes', 'arrives', 'face']) : q.to > 20 ? ['face', 'comes', 'goes'] : q.to > 13 ? ['comes', 'arrives', 'goes'] : q.to > 8 ? ['target', 'arrives', 'comes', 'goes'] : ['arrives', 'goes'], why || (q === lead && leadAt < t ? 'its answer near' : 'taken up')); return; }
    if (q.kind === 'talk') { talk(q, ripe); return; }
    if (after(q)) {
      // (it has turned away and sets out: the picture goes with its first steps, and stays on no empty place)
      const since0 = (n: string) => (q.ago[n] ?? -1e9) < q.came - 0.6, off = r.task && !r.task.arrived && !r.talk; if (off && S!.ahead && age >= 2 && Math.hypot(r.pos.x - S!.ahead.x, r.pos.z - S!.ahead.z) > 0.5) { fill(planned, 1e3); return; }
      if (off && !S!.ahead && S!.size === 'figure' && age >= 4 && !since0('face')) { fill(planned, 1e3); return; }
      // (the answer is let be seen; then the face that sees it, and what it sees; and last it and what it has made, in one picture)
      const left = q.phase === 'after' ? q.due : AFTER_S - (t - q.came);
      const big = r.task?.data?.of || r.task?.kind === 'review', gone1 = !big && r.task?.kind === 'after' && !!r.task.data && !r.task.data.of, since = (n: string) => (q.ago[n] ?? -1e9) < q.came - 0.6;   // (not shown yet, since it was done)
      if (lost && left > 2.5) { go(gone1 ? ['face', 'goes'] : ['face', 'goes', 'target'], 'lost'); return; }
      if (b === 'face') { if (age >= 4 && left > 4 && big && (since('target') ? go(['target', 'wide'], 'what came of it') : age >= 5 && go(['wide', 'goes'], 'it and its work'))) return; return; }
      if (b === 'target') { if (age >= 4 && left > 4) go(!since('face') ? ['wide', 'goes', 'face'] : age > S!.max ? ['face', 'goes', 'wide'] : ['face', 'goes'], since('face') ? 'its face' : 'it and its work'); return; }
      if (b === 'wide') return; if (b === 'goes' && !since('face')) return;
      if (age >= 2 && left > 3 && !go(['face'], 'the answer') && age > 5 && left > 4 && (b === 'goes' || b === 'arrives') && since('target') && !gone1) go(['target'], 'what came of it'); return;
    }
    if (age >= 95 && (S!.size === 'figure' || S!.size === 'place') && (q.due > 8 || age > 112) && go(S!.size === 'figure' ? ['face', 'sees', 'wide'] : ['arrives', 'goes', 'face', 'sees'], 'seen enough')) return;
    if (q.phase === 'go') {
      if (lost) { go(q.to > 25 ? ['goes', 'face', 'comes'] : q.to > 10 ? ['comes', 'arrives', 'goes'] : ['arrives', 'goes', 'face'], 'lost', true); return; }
      if (b === 'comes') { if (q.to > 20 && age >= S!.max && go(['goes', 'face', 'sees'], 'on its way')) return; if (ripe && q.to < 15 && q.to > 10 && !q.way.has('face') && go(['face'], 'come')) return; if (q.to < 11 && ripe) { if (q.dur < 18 && q.to > 5.5 && go(['target'], 'come')) return; if (q.to < 8) go(['arrives'], 'come'); } return; }
      if (b === 'target') { if (ripe) go(['arrives', 'goes'], 'come'); return; }
      if (b === 'face' && ripe && q.to < 11 && q.to > 5.5 && q.dur < 18 && go(['target', 'arrives'], 'come')) return;
      if ((b === 'arrives' && v.arrives?.id === S!.id) || !ripe) return;
      if (q.to > 14) { if (q.to < 60) go(['comes', 'arrives'], 'ahead of it'); } else go(q.to > 8 ? ['target', 'arrives', 'comes'] : ['arrives'], 'come'); return;
    }
    // (at it: with time enough its face, the thing, the hands; for the answer the whole of it)
    const L = q.due; if (lost) { go(['goes', 'arrives', 'face', 'hands'], 'lost', true); return; } if (!ripe) return;
    if (L < 8) { if (S!.size === 'face' || S!.size === 'seen') go(['arrives', 'goes', 'hands'], 'for the answer'); return; }
    // (the face is kept for the answer from some while before it. The whole of it, its hands, its face, what it has under them; each the one not seen the longest, and the whole from another side when it comes round to it)
    const turned = moved(r), ago = (n: View) => q.ago[n] ?? -1, turns = (l: View[]) => l.filter((n) => n !== 'face' || L > 14).sort((a, b) => ago(a) - ago(b)); if (turned && age >= 4 && L > 12 && (S!.size === 'figure' || S!.size === 'face') && go(['sees'], 'its gaze')) return;
    const most = S!.size === 'figure' || S!.size === 'place' ? (v.hands && ago('hands') < 0 && lens.answer(v.hands.id).state === 'good' ? 5 : q.had.has('hands') && age < WORK_S ? WORK_S : 8) : S!.size === 'hands' ? S!.max - 3 : S!.size === 'face' ? 6 : 4; if (age < most && L > 11) return;
    if (L < 15) { if (S!.size !== 'figure' || (age > 6 && L > 10)) go(S!.size === 'figure' ? [L > 13 && 'hands', L > 10 && keys[keys.length - 2] !== `seen ${r.id}` && 'target', L > 8 && age >= WORK_S - 1 && 'face'].filter(Boolean) as View[] : S!.size === 'hands' ? ['goes', 'arrives', 'face'] : ['hands', 'goes', 'arrives'], L < 11 ? 'for the answer' : 'at it'); return; }
    if (S!.size === 'hands') { go(turns(['face', 'goes']), 'at it'); return; } if (S!.size === 'face') { go(turns(['hands', 'target', 'goes']), 'at it'); return; }
    if (S!.size === 'seen') { go(turns(['hands', 'goes', 'arrives']), 'at it'); return; }
    if (v.hands && age < WORK_S + 3 && turns(['hands', 'face'])[0] === 'hands' && lens.answer(v.hands.id).state === 'looking') return; go(turns(['hands', 'face', 'target']), 'at it');   // (hands move: they take a few seconds to find a place for)
  }
  /** Two talking: the one who speaks, the one who hears it. */
  function talk(q: T, ripe: boolean) {
    const S = lens.on()!.shot; if (!ripe) return; const sp = list.find((x) => q.who.includes(x.id) && x.saying) ?? q.r, o = list.find((x) => q.who.includes(x.id) && x !== sp) ?? q.r;
    if (t - lineAt < 1 || lens.on()!.age >= Math.min(S.max, 20) || lens.on()!.lost > 1.5) cut(S.size === 'face' ? [views(q, o).goes, views(q, S.who === sp.id ? o : sp).face] : [views(q, S.who === sp.id ? o : sp).face, views(q, sp).face, views(q, o).goes], q, 'a line');
  }
  /** Whether what is looked at has changed since the cut. */
  const moved = (r: any) => { const g = gaze(r); return !!g && (!look0 || dist(g.at, look0) > 2.5) && t - g.t < 6 && r.mo?.why !== 'hands' && r.mo?.why !== 'work'; };

  /* ---- in between ---- */
  /** The place on its way to wait at: twenty seconds on, never all but where it goes; another once it has gone by. */
  function midway(q: T, S?: Shot) {
    const r = q.r, v = Math.max(0.1, r.sp?.speed || 0.5); if (q.phase !== 'go' || r.wet) { q.mid = null; return; } const m = q.mid, d = m ? Math.hypot(r.pos.x - m.x, r.pos.z - m.z) : 0, on = beat(S) === 'passes' && S!.who === r.id; if (m && d < 2.5) m.near = true;
    if (m && (on ? !(m.near && d > 9) : !m.near && d > 6 * v)) return; const p = q.to > 34 ? wayPoint(r, 20 * v) : null; q.mid = p && { ...p, n: ++spell, near: false };
  }
  /** Why an island picture may come now. */
  function join(w: Wish, L: T | null, P: T | null): Join | '' {
    const S = lens.on()?.shot, r = S?.who && list.find((x) => x.id === S.who), e = r ? world.eye?.(r.id) : null, h = r && !(r.mo?.why === 'way') ? (e ? Math.atan2(e.dir.x, e.dir.z) : r.head) : null;
    if (w.about && r && h !== null && h !== undefined && Math.cos(Math.atan2(w.about.x - r.pos.x, w.about.z - r.pos.z) - h) > 0.8) return 'lookedUp';
    if (L && HANGS.some(([a, b]) => a.test(w.id) && b.test(L.id)) && L.phase !== 'rest') return 'hangsOn';
    if (L && (t - L.came < 60 || L.had.size > 2)) return 'over'; return P && P !== L ? 'between' : L && L.phase === 'rest' && L.had.size ? 'over' : L?.phase === 'go' ? 'between' : '';
  }
  function fill(P: T | null, gap: number) {
    const on = lens.on(), S = on?.shot, age = on?.age ?? 0, lost = gone(on), W = sky.wishes(), one = S?.who ? list.find((x) => x.id === S.who) : null, glance = !!one && gaze(one) === glances[one.id] && moved(one) && age >= 4 && (S!.size === 'face' || S!.size === 'figure'); if (on && !lost && !glance && age < S!.min) return;
    const soon0 = gap < SOON1_S + 16 && gap >= SOON1_S, L = active(lead) ? lead : null, r = L?.r, own = !!L && !!S?.who && L.who.includes(S.who), away = own && !!S!.ahead && Math.hypot(r.pos.x - S!.ahead!.x, r.pos.z - S!.ahead!.z) > (L!.deed || t - L!.came > 8 ? 3 : 0.5) && (!L!.deed || (beat(S) !== 'passes' && !!L!.about && Math.hypot(L!.about.x - S!.ahead!.x, L!.about.z - S!.ahead!.z) > 3));
    if (S && ofSky(S) && P && soon0 && !lost && age < S.max + 34) return;   // (soon the next one's: nobody else for a few seconds before it)
    if (L?.id === 'fire:all' && gap > 20) { company(L, W); return; }
    const near = gap < 6, soon = gap < SOON1_S, turned = glance || own && moved(r) && (S!.size === 'face' || S!.size === 'figure') && age >= 6, over = !!L && !L.deed && t - L.came > AFTER_S && t - L.came < 30 && own && !L.had.has('made');
    // (waited for on its way: till it has come by and gone on)
    const by = own && beat(S) === 'passes'; if (by && !lost && !soon && L!.phase === 'go' && L!.mid && !(L!.mid.near && Math.hypot(r.pos.x - L!.mid.x, r.pos.z - L!.mid.z) > 6) && age < S!.max) return;
    const back = !!P && !!L && P !== L && own && !L.danger && P.phase === 'go' && t - leadAt >= WHILE1_S && !(L.deed && L.to < 12), why = lost ? 'lost' : by ? 'it has gone by' : !on ? 'first' : near ? 'before an answer' : away ? 'it has gone' : turned ? 'its gaze' : over ? 'it is over' : age >= S!.max ? 'seen enough' : !L ? 'nothing more of it' : L.phase === 'go' && L.way.has('goes') && S!.size === 'figure' && age > 14 ? 'on its way' : back ? 'back to it' : ''; if (!why) return;
    // (it has just done with something: what it turns to next is worth a moment)
    if (!lost && (!P || P.r === one) && lead && one && lead.who.includes(one.id) && t - lead.came < 13 && age < 14 && !away && awake(one) && (!one.task || ['ponder', 'after'].includes(one.task.kind) || (OF[one.task.kind] !== 'rest' && !one.task.arrived && !now.get(one.id)?.had.size))) { const c = now.get(one.id); if (c && c !== L && c.phase === 'go') { turnTo(c); if (age >= 6) cut([views(c).goes], c, 'it sets out'); } return; }
    if (glance && now.get(one.id) && gap > 7 && cut(looks(now.get(one.id)!, one), now.get(one.id)!, 'its gaze')) return;
    // (soon the next one's: there, and wait)
    if (soon && P) { turnTo(P); passage(P, 'before an answer'); return; }
    // (a look at another while it is on its way: a short one)
    if (back) { const was = lead, at = leadAt; turnTo(P!); const v = views(P!); if (cut([v.passes, v.goes, v.face], P!, 'back to it')) return; lead = was; leadAt = at; }
    const x = L ?? null; if (turned && x && cut(looks(x, r), x, why)) return;
    // the island
    const due = wAir < WORLD || !on, w = W.find((w) => (due || w.weight >= 0.9) && w.min + 2 < gap && lens.answer(w.id).state === 'good'), j = w && x ? join(w, x, P) : '';
    if (w && x && j && !ofSky(S) && cut([wish(w, gap)], x, w.id, j)) { sky.shown(w.id); return; }
    if (x && over && gap > 14) { const m = views(x).made; if (m && cut([m], x, why, 'over')) return; }
    // the one it is with, as far as there is something of it left to see
    if (x && gap > 8) {
      const v = views(x), old = (l: View[]) => (x.phase === 'rest' ? l.slice().sort((a, b) => (x.ago[a] ?? -1) - (x.ago[b] ?? -1)) : l), fresh = (l: View[]) => old(l).filter((n) => !x.had.has(n) || (n === 'sees' && v.sees && v.sees.id !== S?.id && turned)).map((n) => v[n]);
      if (x.phase === 'go' ? (!x.way.has('goes') ? cut([v.goes], x, own ? 'it sets out' : 'where it is') : own && cut(by ? [v.face] : [P === x && v.passes], x, by ? why : 'on its way')) : cut(fresh(S?.size === 'figure' ? ['face', 'sees', 'hands', 'wide', 'made'] : S?.size === 'seen' ? ['face', 'hands', 'goes', 'wide'] : S?.size === 'face' ? ['sees', 'wide', 'made', 'goes'] : ['goes', 'sees', 'face']), x, why)) return;
    }
    const L0 = [...new Set(now.values())].filter((q) => q !== x && (may(q) || (age > 90 && q.phase === 'rest'))), distant = (q: T) => !!stood && !ofSky(S) && Math.hypot(q.r.pos.x - stood.x, q.r.pos.z - stood.z) > FAR_M, near0 = (q: T) => !distant(q) || (gap > WHILE_S && t - hop > (q.phase === 'rest' ? 2.4 : 1) * (x?.phase === 'go' && x.to > 60 ? 0.6 : 1) * HOP_S);
    // (all quiet, and each of them seen not long ago, or too far for a short while: no round of them, it stays, and looks at it from the beginning)
    if (x && S && !lost && (x.phase === 'rest' || distant(P && P !== x ? P : x) || gap < WHILE_S) && !L0.some((q) => near0(q) && (q.phase !== 'rest' || t - q.on > 300))) {
      if ((S.size === 'figure' || S.size === 'place') && age < END_S && x.phase === 'rest') return; const v = views(x), l = (['face', 'sees', 'wide', 'goes', 'hands', 'made'] as const).slice().sort((a, b) => (x.ago[a] ?? -1) - (x.ago[b] ?? -1)); if (age > S.max && cut(l.map((n) => v[n]), x, why)) return; if (age < END_S) return;
    }
    // another matter; none better, the same one from the beginning
    const l = L0.filter((q) => (near0(q) || age > END_S || !x) && q.off < t - 60 && !(q.deed && q.phase !== 'go' && q.due < 20) && !(q.phase === 'go' && q.way.has('goes'))).sort((a, b) => weight(b) - weight(a));
    for (const q of l.slice(0, 5)) { const v = views(q), was = lead, begin = q.phase === 'rest' ? (['goes', 'wide', 'face'] as const).slice().sort((a, b) => (q.ago[a] ?? -1) - (q.ago[b] ?? -1)).map((n) => v[n]) : [v.goes, v.comes, v.face]; if (!begin.some((s) => s && follows(s) && lens.answer(s.id).state === 'good')) continue; turnTo(q); if (cut(begin, q, 'another matter', S?.size === 'island' ? 'between' : '')) return; lead = was; }
    // (the sea has been seen long enough, and nobody else is due: back to the one it was with)
    if (x && S && ofSky(S) && age >= S.max) { const v = views(x); if (cut([v.goes, v.face, v.sees, v.wide], x, 'back from the sea')) return; }
    if (x && (!S || age >= S.max * 1.3 || lost || by || age > END_S)) { x.had.clear(); const v = views(x); cut([v.goes, v.sees, v.comes, v.face, v.made, W[0] && wish(W[0], gap)], x, why, '', true); }
  }
  const wish = (w: Wish, gap: number): Shot => ({ id: w.id, size: w.size, about: w.about, min: w.min, max: Math.max(w.min, Math.min(w.max < 30 && active(lead) && lead!.deed ? Math.min(w.max, 18) : w.max * (wAir < 0.85 * WORLD ? 1.9 : 1), gap - 1)), until: 'time' });   // (by day, with somebody's matter under way, a look up and no more)
  /** Round the fire: a line, those who hear it, what they look into, all of them. */
  function company(q: T, W: readonly Wish[]) {
    const on = lens.on(), S = on?.shot, age = on?.age ?? 0, here = list.filter((x) => q.who.includes(x.id)), sp = here.find((x) => x.saying && t - lineAt < 14), lost = gone(on), fresh = !!sp && t - lineAt < 2;
    const long = S?.size === 'figure' ? 95 : beat(S) === 'wide' ? 60 : S?.max ?? 0, me = S?.who && list.find((x) => x.id === S.who), turned = !!me && S!.size !== 'seen' && age > 8 && moved(me), other = here.length !== ring && age > 6; if (on && !lost && !(fresh && S!.who !== sp.id) && !turned && !other && age < long) return; ring = here.length; if (turned && cut([views(q, me).sees], q, 'its gaze')) return; const w = wAir < WORLD && !sp && W.find((x) => lens.answer(x.id).state === 'good');
    if (w && cut([wish(w, 1e3)], q, w.id, 'over')) { sky.shown(w.id); return; }
    // (one speaks: its face, then one who hears it; the ring in between. Nobody does: whatever has not been seen the longest — a face, what it looks into, the fire
    // in the dark, a hand, all of them, from another's side — and never two of a size running)
    const ago = (b: string) => q.ago[b] ?? -1e9, v = (x: any) => views(q, x), tell = (l: (Shot | null | undefined)[], why: string) => { const n = log.length; if (!cut(l, q, why)) return false; const s = lens.on()!.shot; if (log.length > n) q.ago[`${s.size} ${s.who ?? ''}`] = q.ago[`${S?.size}>${s.size}`] = t; return true; };
    const by = here.slice().sort((a, b) => ago(`face ${a.id}`) - ago(`face ${b.id}`)), o = by.filter((x) => x !== sp);
    if (sp && tell(S?.who !== sp.id || S?.size !== 'face' ? [v(sp).face, v(sp).goes] : [o[0] && v(o[0]).face, v(sp).goes], 'a line')) return;
    const all = here.flatMap((x) => { const n = v(x); return [n.face, n.sees, n.goes, n.hands, x === here[0] ? n.wide : null]; }).filter((s): s is NonNullable<typeof s> => !!s && s.size !== S?.size);
    const last = (s: Shot) => Math.max(ago(`${s.size} ${s.who}`), ago(`${S?.size}>${s.size}`)); tell(all.sort((a, b) => last(a) - last(b)), lost ? 'lost' : 'quiet');
  }

  function direct(R: any) {
    read(R); const on = lens.on(), S = on?.shot; if (lead && on) shown(lead, S!); for (const q of now.values()) if (q !== lead && S?.who === q.r.id) q.on = t;
    wAir += ((ofSky(S) ? 1 : 0) - wAir) * 0.5 / WORLD_TAU;
    const sp = list.find((x) => x.saying), l = sp ? `${sp.id}|${sp.saying}` : ''; if (l !== line) { line = l; if (l) lineAt = t; }
    // a deed taken up is over once what comes after it is
    for (const q of all.values()) if (q.took && !q.took.how && (!q.deed || q.kind !== q.took.kind) && !(active(q) && after(q))) { const came = t - q.came < 40; close(q, came ? 'whole' : 'vain'); }
    const P = planned = plan(), W = sky.wishes(); for (const q of new Set([lead, P])) if (active(q)) midway(q, S); if (first && t - first.at > 40) first = null;
    // the pictures it may need next: of the one it is with, of the next one, of those that could be taken up
    const ask: Shot[] = [], add = (q: T | null | undefined, names?: View[], r?: any) => { if (!q) return; const v = views(q, r); for (const n of names ?? (Object.keys(v) as View[])) if (v[n] && !ask.some((s) => s.id === v[n]!.id)) ask.push(v[n]!); };
    if (P && P !== lead && t - leadAt > WHILE1_S - 14) add(P, ['passes', 'goes', 'face']);   // (it is to be gone back to: looked for before all else)
    if (active(lead)) { if (lead.who.length > 1) for (const id of lead.who) add(lead, ['face', 'goes', 'sees', 'hands', 'wide'], list.find((x) => x.id === id)); else add(lead); } if (P && P !== lead && P.to < 60) add(P); // (of the others the three likeliest: the lens has so many steps a frame, and what is asked for in vain is waited for by the rest)
    for (const q of [...new Set(now.values())].filter((q) => q !== lead && q !== P).sort((a, b) => weight(b) - weight(a)).slice(0, 3)) add(q, q.phase === 'rest' ? ['goes', 'wide', 'face'] : q.phase === 'go' ? ['goes'] : ['goes', 'face']);
    for (const w of W.slice(0, 2)) ask.push(wish(w, 1e3)); if (S && !ask.some((s) => s.id === S.id)) ask.push(S);
    // (a glance is short: what it is at is looked for before all else not yet found)
    const eyes = S?.who ? list.find((x) => x.id === S.who) : null, g = eyes && now.get(eyes.id) ? gaze(eyes) : null, it = g && g === glances[eyes.id] && t - g.t < 6 ? looks(now.get(eyes.id)!, eyes)[0] : null;
    if (it && !ask.some((s) => s.id === it.id)) ask.push(it); lens.want(it && lens.answer(it.id).state === 'looking' ? ask.filter((s) => s.id === it.id || s.id === S!.id || lens.answer(s.id).state === 'good') : ask);
    // (a line is let finish: ten seconds at most, and not one that stands since long)
    if (on && ctx.speaking() && t - lineAt < LINE_S && S!.who && on.lost < 4 && S!.who === sp?.id) return;
    // only these break into a deed: a body in danger, a first of the island's
    const cry = [...now.values()].find((q) => q !== lead && ((q.danger && !q.had.has('goes')) || (first && first.id === q.r.id && t - first.at < 12)));
    if (cry && (!lead?.danger || !active(lead))) { turnTo(cry); const v = views(cry); if (cut([v.face, v.goes], cry, cry.danger ? 'in danger' : 'a first')) return; }
    // nobody comes
    if (wait) {
      const q = wait.T, gone = q.key !== wait.key || !q.deed; if (S?.ahead && q === lead && on.age >= 4 && ((gone && q.phase !== 'after' && t - q.came > 1) || (t > wait.by && q.phase === 'go' && q.to > 5))) {
        close(q, 'vain'); q.off = t; wait = null; const c = now.get(q.r.id) ?? q, v = views(c); turnTo(c); pair = pair.filter((id) => id !== q.id || id === c.id); if (cut([v.goes, v.face], c, 'nobody came', '', true)) return;
      } else if (!S?.ahead || q !== lead || q.to < 0.1) wait = null;
    }
    // (the same again, and nothing else to be had of it: not over two minutes for its sake)
    if (lead && locked(lead)) { if (lead.deed) take(lead); passage(lead); if (!lead.tries || !on || lens.on()!.age < 114) return; close(lead, 'broken', 'time'); }
    const gap = P ? P.to - LOCK_S : 1e3; if (P && P === lead && S?.who === P.r.id && S?.ahead && beat(S) !== 'passes') { passage(P); return; }
    if (P && gap < 3) { turnTo(P); passage(P); return; } fill(P, gap);
  }
  return {
    tick(dt: number) { const R = ctx.residents(); if (!R) return; t += dt; if ((every -= dt) <= 0) { every = 0.5; direct(R); } },
    /** What the world tells: a first of the island's breaks into anything. (Results are seen, not told.) */
    event(_kind: string, _text: string, r: any, meta?: { milestone?: string }) { if (meta?.milestone && r?.id) first = { id: r.id, at: t }; },
    /** A try of its own mind's has come out: its words are up once more, for a moment (live.ts). */
    trial(r: any, outcome: string, text: string) { if (text && r?.id && outcome !== 'start') came = { id: r.id, at: t }; },
    // (the timed sights are none here: the island comes by its light)
    sightOn: () => null as null | { id: never; key: string }, sightOver: (_key: string) => false, sightAired: (_key: string) => false,
    /** Whether the name is up: a few seconds as a matter is taken up, and as a try of its own comes out; only on a picture of the
     *  whole of it, never over a face, hands or what it looks at, nor on the island's own pictures. */
    nameOn(): boolean {
      const s = lens.on()?.shot, may = !!s?.who && !ofSky(s) && (s.size === 'figure' || s.size === 'place'); if (!may || !lead?.who.includes(s!.who!)) return false;
      const w = list.find((x) => x.id === s!.who), c = s!.ahead ?? (s!.size === 'place' ? s!.about : null); if (!w || (c && Math.hypot(w.pos.x - c.x, w.pos.z - c.z) > (s!.size === 'figure' ? 1.6 : 4))) return false;   // (not over a place it has yet to come to)
      if (leadAt > named0 && t - leadAt < 40) { named = t; named0 = leadAt; } if (came && came.id === s!.who && t - came.at < 12) { named = t; came = null; } return t - named < NAME_S;
    },
    lead: (): Thread | null => lead, threads: (): Thread[] => [...all.values()], log, deeds, joined: () => joined, pair: () => [...pair],
  };
}
