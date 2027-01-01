// The world: the one place where an isle is changed. Whoever asks gets a Door and nothing else; it learns of him an id and a row of numbers
// (redesign/world/world-build.md 2, 3). Twenty steps a second: bodies walk or go on with the work in hand, what is finished is done, the nearer
// to the thing first, then the sky, then whether all still holds.
import type { Act, ActorId, BodySpec, Door, Drive, Happening, MakeWorld, Piece, SeenPiece, Sky, V3, View, World } from './types';
import { Core, no, type Deed, type Felt } from './core';
import { HANDS } from './hands';
import { WORK } from './work';
import { judge } from './judge';
import { DT, SEE } from './limits';
import { fresh, Log, read, write } from './save';
import { at3, copy, mm } from './turns';
import { kg } from './stuff';
import { spot, walk } from './walk';
import { weather } from './weather';

const DEEDS = { ...HANDS, ...WORK } as unknown as Record<string, Deed>;
const good = (...v: unknown[]) => v.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 1e5);
/** An act with a number missing or a turn that is none is no deed: nothing of the kind may get into the state. */
function sound(a: Act): boolean {
  if (!a || !Object.hasOwn(DEEDS, a.do)) return false; const end = (e: unknown) => e === 0 || e === 1;
  switch (a.do) {
    case 'set': return !!a.pose && good(...a.pose.p, ...a.pose.q) && a.pose.p.length === 3 && a.pose.q.length === 4 && Math.hypot(...a.pose.q) > 0.1; case 'raise': return end(a.end) && good(...a.to) && a.to.length === 3; case 'drag': case 'press': case 'point': return end(a.end);
    case 'dig': return good(a.deep, ...a.at) && a.at.length === 3 && a.deep > 0; case 'snap': case 'cut': return good(a.x); case 'push': return good(...a.way) && a.way.length === 3; default: return true;
  }
}
/** What an act is about, for who is the nearer. */
const about = (a: Act) => ('id' in a ? a.id : 'a' in a ? a.a : 'hole' in a ? a.hole : 'joint' in a ? a.joint : '');

export const makeWorld: MakeWorld = (land, hold, from) => {
  const isle = typeof from === 'string' ? read(from) : fresh(from.seed, from.opening), w = new Core(isle, land, hold), log = new Log(), drives: Record<ActorId, Drive> = {}; let air = '';
  const may = (who: ActorId, a: Act): Felt => (a?.do === 'stop' ? { ok: true, took: 0 } : sound(a) ? DEEDS[a.do].may(w, who, a) : no('not-a-deed'));
  const stop = (who: ActorId) => { const d = isle.deeds[who]; if (!d) return; isle.deeds[who] = null; const j = DEEDS[d.act.do].making?.(w, d.act); if (j) w.stir(j.a, j.b);   // (left half made it has to hold as it is)
    w.tell('stopped', [], isle.bodies[who].p, who); };
  const finish = (who: ActorId, a: Act, ids: string[]) => { isle.deeds[who] = null; w.tell('done', ids.filter(Boolean), isle.bodies[who].p, who); };
  /** The thing itself is changed by each step of work: a hole deeper, a cut farther. Before each, whether it still may be. */
  function goOn(who: ActorId) {
    const d = isle.deeds[who]!, deed = DEEDS[d.act.do]; if (!deed) return stop(who);
    if (!deed.work) { const took = (d as { took?: number }).took ?? 1; d.share = Math.round(Math.min(1, d.share + (took > 0 ? DT / took : 1)) * 1e6) / 1e6; return; }
    if (d.share > 0 && deed.making && !deed.making(w, d.act)) return stop(who); const now = deed.may(w, who, d.act); if (!now.ok) return stop(who); const part = Math.min(1, DT / Math.max(DT, now.took));
    const id = now.id ?? about(d.act), end = deed.work(w, who, d.act, part); d.share = Math.round((d.share + (1 - d.share) * part) * 1e6) / 1e6; if (end) finish(who, d.act, [id]);
  }
  function near(who: ActorId, a: Act) { const x = w.piece(about(a)), b = isle.bodies[who]; return x ? w.farOf(b, x) : 0; }

  const seen = (b: BodySpec, x: Piece): SeenPiece => { const m = kg(x), { id, stuff, shape, len, d0, d1, bend, ends, edge, cut, at } = x; return { id, stuff, shape, len, d0, d1, bend, ends, ...(edge ? { edge } : {}), ...(cut ? { cut } : {}), at, heft: m <= b.lift / 2 ? 'light' : m <= b.lift ? 'heavy' : m <= b.drag ? 'drag' : 'no' }; };
  const ground: View['ground'] = (x, z) => ({ h: land.h(x, z), soft: land.soft(x, z), water: land.water(x, z) });
  function view(who: ActorId): View {
    const b = isle.bodies[who], d = isle.deeds[who], eye = (p: V3) => Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) <= SEE;
    return { tick: isle.tick, me: { ...copy(b), doing: d ? { do: d.act.do, share: d.share } : null }, pieces: copy(w.pieces().filter((x) => eye(x.at.pose.p)).map((x) => seen(b.spec, x))), heard: copy(w.happened.filter((h) => eye(h.p))),
      joints: copy(Object.values(isle.joints).filter((j) => j.kind !== 'hand' && eye(j.p)).map(({ id, kind, a, b: to, p, tight, gave }) => ({ id, kind, a, b: to, p, tight, ...(gave ? { gave } : {}) }))), holes: copy(Object.values(isle.holes).filter((h) => eye(h.p))), ground };
  }
  function doorOf(who: ActorId): Door {
    return {
      ask(a) {
        const act = copy(a), r = may(who, act); log.add([isle.tick, who, act]); if (!r.ok) return r; if (act.do === 'stop') { stop(who); return { ok: true, took: 0 }; }
        stop(who); isle.deeds[who] = { act, share: 0, ...(DEEDS[act.do].work ? {} : { took: r.took }) } as { act: Act; share: number }; w.tell('began', r.id ? [r.id] : [], isle.bodies[who].p, who); return { ok: true, took: r.took, ...(r.id ? { id: r.id } : {}) };
      },
      drive(d) {
        if (!good(d.go, d.pace)) return; const q: Drive = { go: mm(Math.round(d.go * 180 / Math.PI) * Math.PI / 180), pace: Math.round(Math.max(0, Math.min(1, d.pace)) * 20) / 20, keep: !!d.keep }, was = drives[who];
        if (was && was.go === q.go && was.pace === q.pace && was.keep === q.keep) return; drives[who] = q; log.add([isle.tick, who, q]);
      },
      view: () => view(who), feel: (a) => may(who, copy(a)),
    };
  }
  const world: World = {
    isle,
    enter(id, spec, p) {
      const b = isle.bodies[id]; if (!b) { const n = isle.bodies[id] = { spec: copy(spec), p: at3([p[0], land.h(p[0], p[2]), p[2]]), head: 0, hold: null, drags: null, lies: false, wet: false, felt: { rain: 1, wind: 1, sun: 1 } }; n.p = spot(w, n, n.p) ?? n.p; isle.deeds[id] = null; }
      else if (!b.hold && !b.drags && !isle.deeds[id]) b.spec = copy(spec);   // (the same one may come back in another body, with empty hands)
      return doorOf(id);
    },
    step(now: Sky) {
      const k = JSON.stringify(now); if (k !== air) { air = k; w.sky = copy(now); log.add([isle.tick, '', w.sky]); } w.happened = []; isle.tick++;
      const ready: [far: number, who: ActorId][] = [];
      for (const id of Object.keys(isle.bodies).sort()) {
        const b = isle.bodies[id], d = drives[id]; if (!d) continue;
        if (d.pace > 0) { stop(id); walk(w, b, d); } else if (isle.deeds[id] && d.keep) { goOn(id); const l = isle.deeds[id]; if (l && !DEEDS[l.act.do].work && l.share >= 1 - 1e-5) ready.push([near(id, l.act), id]); }
      }
      for (const [, id] of ready.sort((p, q) => p[0] - q[0] || (p[1] < q[1] ? -1 : 1))) { const a = isle.deeds[id]!.act, r = DEEDS[a.do].may(w, id, a); if (!r.ok) { stop(id); continue; } DEEDS[a.do].done!(w, id, a, r); finish(id, a, r.id ? [r.id] : []); }
      weather(w); judge(w, new Set(Object.values(isle.deeds).flatMap((d) => (d && DEEDS[d.act.do].making?.(w, d.act)?.id) || []))); return w.happened;
    },
    save: () => write(isle), log: () => log.rows,
  };
  return world;
};
