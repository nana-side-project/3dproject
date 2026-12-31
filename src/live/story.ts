// ?film=1: the storyteller, in the place of director.ts (live.ts takes the one or the other; the same calls). It does not ask
// whose turn it is but what is going on: a THREAD is a matter somebody is in the middle of — something to be fetched, put
// on, eaten, told — with an answer coming. It takes one up, waits for its answer ahead of it, stays for what comes after,
// and between them looks up at the island. It asks the lens for pictures and takes them (shots.ts).
//  It only reads, and only what could be seen or is already so: never a result drawn ahead of its time (a dive's
//  `task.data.prey` is known as it begins), never Math.random.
// Simplest version: the threads from the task each one has; weights, beats and lengths are starting values.
import { awake, type DirectorCtx } from './director';
import { WIDE, type FilmWorld, type Lens, type Shot, type Sky, type V } from './shots';

export type Phase = 'notice' | 'weigh' | 'go' | 'try' | 'outcome' | 'after' | 'rest';
export interface Thread {
  id: string; who: string[];
  about: (V & { r: number }) | null;
  phase: Phase;
  /** s to the answer: the way left and the deed left. */ due: number;
  stake: number; tries: number; /** another way than last time */ changed: boolean;
  seen: { place: boolean; face: boolean; object: boolean; deed: boolean; outcome: boolean; after: boolean };
}
export interface StoryCtx extends DirectorCtx { film: { lens: Lens; sky: Sky; world: Pick<FilmWorld, 'clockMs' | 'look'> } }
/** Each cut, for the checks and the log. */
export interface Cut { at: number; thread: string; phase: Phase | 'sky'; size: string; who: string; due: number; join: string; why: string }

/** What a deed belongs to: the matter goes on from one to the next of a kind. And what hangs on it. */
const OF: Record<string, string> = {}; const put = (m: string, l: string) => { for (const k of l.split(' ')) OF[k] = m; };
put('work', 'gather craft place stow take woodstow chop till plant harvest house wall deck lash base post survey offer fit shorebench topget topput haul catcher store husk-beat husk-soak husk-takeout cord-work cord-lash sail-work sail-rig pit pottery lab fetch stack replant cut twist fuel');
put('food', 'forage eat graze harvest-early'); put('body', 'shiver doze shelter charge'); put('friend', 'ask give tell say answer show approach fire'); put('find', 'collect pile find shelve reef seastone ledge nest'); put('watch', 'watch swim explore think chart photo admire study-observe study-draw study-explore study-share');
const STAKE: Record<string, number> = { body: 0.9, friend: 0.8, work: 0.7, food: 0.55, find: 0.45, watch: 0.3, rest: 0.1 };
const LOCK_S = 15, AFTER_S = 6, NAME_S = 5, LINE_S = 10, FAR_S = 60;

/** The way left to where it is going (m). */
export function wayLeft(r: any): number {
  const k = r.task; if (!k || k.arrived) return 0; let x = r.pos.x, z = r.pos.z, m = 0;
  for (const [a, b] of r.path?.pts?.length ? r.path.pts : [[k.x, k.z]]) { m += Math.hypot(a - x, b - z); x = a; z = b; } return m;
}
/** The matter r is in the middle of, as it stands (null: asleep, or away at sea). */
export function threadOf(r: any): Omit<Thread, 'tries' | 'changed' | 'seen'> | null {
  if (!awake(r)) return null; const k = r.task, kind: string = k?.kind ?? '', after = kind === 'after', what = r.talk ? 'friend' : after ? k.data?.of ?? 'work' : OF[kind] ?? 'rest';
  const speed = Math.max(0.1, (r.wet && r.sp?.swimSpeed) || r.sp?.speed || 0.5), left = k ? (k.arrived ? Math.max(0, k.dur - k.t) : wayLeft(r) / speed + (k.dur < 600 ? k.dur : 0)) : 1e9;
  const phase: Phase = !k || what === 'rest' ? 'rest' : kind === 'ponder' ? 'weigh' : after ? 'after' : !k.arrived ? 'go' : left > 1.5 ? 'try' : 'outcome';
  return { id: `${OF[k?.data?.of] ?? what}:${r.id}${what === 'food' && k?.data?.patch ? `-${k.data.patch}` : ''}`, who: [r.id], about: k ? { x: k.x, y: r.pos.y, z: k.z, r: 1.5 } : null, phase, due: after ? 0 : left, stake: STAKE[what] ?? 0.1 };
}

export function makeStory(ctx: StoryCtx) {
  const { lens, sky, world } = ctx.film, threads = new Map<string, Thread & { on: number; deed: any; place: string }>(), log: Cut[] = [];
  let t = 0, every = 0, lead = '', leadAt = 0, named = -1e9, wait = 0, came = 0, look0: V | null = null, joined = '', last = '', sky0: { id: string } | null = null;
  const none = () => ({ place: false, face: false, object: false, deed: false, outcome: false, after: false });
  function read(R: any) {
    const now = new Set<string>();
    for (const r of R.list) {
      const n = threadOf(r); if (!n) continue; now.add(n.id); const had = threads.get(n.id), place = r.task ? `${r.task.kind} ${Math.round(r.task.x)} ${Math.round(r.task.z)}` : '';
      const T = had ?? { ...n, tries: 0, changed: false, seen: none(), on: -1e9, deed: null, place: '' }; Object.assign(T, n);
      if (r.task && r.task !== T.deed && n.phase !== 'after') { if (T.deed) { T.tries = place === T.place ? T.tries + 1 : 0; T.changed = !!T.place && T.tries === 0 && place !== T.place; } T.deed = r.task; T.place = place; T.seen = none(); }
      threads.set(n.id, T);
    }
    for (const k of [...threads.keys()]) if (!now.has(k)) threads.delete(k);
  }
  const weight = (T: Thread & { on: number }) => { const d = T.due, near = T.phase === 'after' || T.phase === 'outcome' ? 1 : d < 10 ? 0.9 : d <= 90 ? 1 : d < 240 ? 0.6 : 0.35; return T.stake * near * 0.5 ** Math.min(2, T.tries) * (T.changed ? 2 : 1) * (T.id === lead ? 1.3 : 1 + Math.min(0.5, (t - T.on) / 1200)); };
  const locked = (T?: Thread) => !!T && T.phase !== 'rest' && (T.due < LOCK_S || T.phase === 'outcome' || T.phase === 'after' || t - came < AFTER_S);

  /** The pictures the lead may need next, the likeliest first. */
  function shots(T: Thread & { deed: any }, r: any): Shot[] {
    const k = r.task, id = (b: string, spell = '') => `${T.id}/${b}${spell}`, base = { who: r.id }, spot = k ? `@${Math.round(k.x)},${Math.round(k.z)}` : '', out: Shot[] = [];
    const ahead = k && !k.arrived ? { x: k.x, z: k.z, head: typeof k.data?.face === 'number' ? k.data.face as number : null, kind: k.act as string } : undefined;
    if (T.phase === 'go' && T.due < FAR_S && ahead) out.push({ ...base, id: id('comes', spot), size: 'place', ahead, min: 6, max: 40, until: 'enter' }, { ...base, id: id('arrives', spot), size: 'figure', ahead, min: 5, max: 40, until: 'outcome' });
    if (T.phase === 'try') out.push({ ...base, id: id('hands', spot), size: 'hands', min: 6, max: 15, until: 'outcome' });
    out.push({ ...base, id: id('face'), size: 'face', min: 4, max: 12, until: 'gaze' }, { ...base, id: id('seen'), size: 'seen', min: 4, max: 8, until: 'time' }, { ...base, id: id('goes'), size: 'figure', min: 6, max: T.phase === 'go' ? 25 : 40, until: 'outcome' });
    return out;
  }
  /** Which of them now, after what is on the air. */
  function choose(T: Thread, L: Shot[]): Shot | null {
    const on = lens.on()?.shot, good = (s?: Shot) => !!s && lens.answer(s.id).state === 'good', by = (b: string) => L.find((s) => s.id.split('/')[1].startsWith(b)), far = (s: Shot) => !on || on.who !== s.who || Math.abs(WIDE[on.size] - WIDE[s.size]) >= 1.5 || (on.size === 'face' && s.size === 'seen');
    const order = T.phase === 'after' || T.phase === 'outcome' ? ['face', 'goes'] : T.phase === 'go' && T.due < 35 && !on?.ahead ? ['comes', 'arrives', 'goes', 'face'] : on?.size === 'face' ? ['seen', 'arrives', 'goes', 'comes'] : on?.size === 'seen' ? ['face', 'arrives', 'goes'] : T.phase === 'go' ? (on?.ahead ? ['arrives', 'face', 'goes'] : ['goes', 'face']) : on?.size === 'hands' ? ['goes', 'face'] : ['hands', 'face', 'goes'];
    for (const b of order) { const s = by(b); if (s && s.id !== on?.id && s.id !== last && good(s) && far(s)) return s; } return good(by('goes')) && on?.id !== by('goes')!.id ? by('goes')! : null;
  }
  function cut(s: Shot, T: Thread | undefined, why: string, join = ''): boolean {
    last = lens.on()?.shot.id ?? ''; if (!lens.take(s.id)) return false; wait = 0; joined = join; look0 = s.who ? world.look(s.who) : null; look0 &&= { ...look0 };
    const c: Cut = { at: world.clockMs(), thread: s.size === 'island' ? s.id : T?.id ?? '', phase: s.size === 'island' ? 'sky' : T?.phase ?? 'rest', size: s.size, who: s.who ?? '', due: Math.round(T?.due ?? 0), join, why }; log.push(c); if (log.length > 5000) log.shift();
    ctx.cam?.(c.who || 'island', Math.round(100 * (T ? weight(T as any) : 0)), c.size, `${c.thread} ${c.phase}${join ? ` ${join}` : ''}: ${why}`); return true;
  }
  /** What has been on the air of T (as it is shown, not only as it is cut to). */
  function shown(T: Thread, s: Shot) { if (s.who !== T.who[0]) return; const S = T.seen; if (s.size === 'place') S.place = true; if (s.size === 'face') S.face = true; if (s.size === 'seen') S.object = true; if (T.phase === 'try') S.deed = true; if (T.phase === 'outcome') S.outcome = true; if (T.phase === 'after') S.after = true; }
  function direct(R: any) {
    read(R); const on = lens.on(); let T = threads.get(lead); if (T && on) shown(T, on.shot);
    if (T && (T.phase === 'outcome' || T.phase === 'after')) came = t;
    const best = [...threads.values()].sort((a, b) => weight(b) - weight(a))[0]; let why = '';
    if (best && best.id !== lead && !locked(T) && (!T || T.phase === 'rest' || weight(best) > 1.4 * weight(T)) && (!on || on.age >= on.shot.min || !T)) { why = T ? 'another matter' : 'taken up'; lead = best.id; T = best; leadAt = t; }
    if (!T) return; T.on = t; const r = R.list.find((q: any) => q.id === T!.who[0]), L = shots(T, r), sk = sky.wishes().map((w): Shot => ({ id: w.id, size: w.size, about: w.about, min: w.min, max: w.max, until: 'time' }));
    if (sky0 && on?.shot.id !== sky0.id) sky0 = null; lens.want([...L, ...sk]);
    // (a line being said is let finish)
    if (on && ctx.speaking() && on.shot.who && on.lost < 4 && (wait += 0.5) < LINE_S) return;
    // the island: only where nothing is about to be answered, or as the light goes and the matter rests
    const w = sky.wishes()[0]; if (w && sk[0] && on?.shot.size !== 'island' && !locked(T) && (T.phase === 'rest' || T.due > w.min + LOCK_S) && (!on || on.age >= on.shot.min) && lens.answer(w.id).state === 'good') { if (cut(sk[0], T, w.id, on ? 'between' : 'over')) { sky.shown(w.id); sky0 = { id: w.id }; return; } }
    if (!on) { const s = choose(T, L); if (s) begin(s, T, 'first'); return; }
    const S = on.shot, look = S.who ? world.look(S.who) : null, turned = !!look && (!look0 || Math.hypot(look.x - look0.x, look.y - look0.y, look.z - look0.z) > 2.5);
    const other = S.who !== r.id && S.size !== 'island', here = S.ahead && Math.hypot(r.pos.x - S.ahead.x, r.pos.z - S.ahead.z) < 2.5;
    why ||= on.lost > 2 ? 'lost' : other ? 'another matter' : on.age >= S.max ? 'its time' : on.age < S.min ? '' : S.until === 'gaze' && turned ? 'its gaze' : S.until === 'enter' && here ? 'come' : S.until === 'outcome' && (T.phase === 'after' || T.phase === 'outcome') && S.size !== 'face' ? 'the answer' : S.size === 'island' && T.due < LOCK_S ? 'an answer near' : '';
    if (!why || (on.age < S.min && on.lost <= 2)) return; const s = choose(T, L); if (s) begin(s, T, why);
  }
  function begin(s: Shot, T: Thread, why: string) { const was = lens.on()?.shot; if (cut(s, T, why, was?.size === 'island' ? 'over' : '') && leadAt > named) named = t; }
  return {
    tick(dt: number) { const R = ctx.residents(); if (!R) return; t += dt; if ((every -= dt) <= 0) { every = 0.5; direct(R); } },
    /** What the world tells: a first, a result (to be taken into the weights). */
    event(_kind: string, _text: string, _r: any, _meta?: { milestone?: string }) { /* nothing yet */ },
    trial(_r: any, _outcome: string, _text: string) { /* nothing yet */ },
    // (the timed sights are none here: the island comes by its light)
    sightOn: () => null as null | { id: never; key: string }, sightOver: (_key: string) => false, sightAired: (_key: string) => false,
    /** Whether the name is up: a few seconds as a matter is taken up, never on the island's own pictures. */
    nameOn: () => t - named < NAME_S && !!lens.on()?.shot.who,
    lead: () => threads.get(lead) ?? null, threads: () => [...threads.values()], log, joined: () => joined,
  };
}
