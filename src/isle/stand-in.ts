// STAND-INS, so that all may begin at once; gone when the true world and the true hold are there (index.ts says which is in force).
// The world: take, drop, set, let, walk. It asks reach, weight and free hands, and keeps log, book and save in the contract's form. Every other
// deed is answered 'not-a-deed'. Nothing stops a body but water too deep for it; nothing falls, leans, gets wet or is worked.
// The hold: EVERYTHING TOUCHES AND EVERYTHING HOLDS. So nothing that stands here proves anything.
import type { Act, ActorId, Answer, BodyState, Door, Drive, Happening, Hold, Isle, Joint, Land, LogRow, MakeWorld, Piece, Pose, SeenPiece, Shape, Sky, V3, View, Why, World } from './types';

const DT = 1 / 20, SEE = 35, mm = (v: number) => Math.round(v * 1000) / 1000, at3 = (p: V3): V3 => [mm(p[0]), mm(p[1]), mm(p[2])];
const poseOf = (p: Pose): Pose => ({ p: at3(p.p), q: [mm(p.q[0]), mm(p.q[1]), mm(p.q[2]), mm(p.q[3])] });
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const thick = (x: Piece) => (x.shape === 'rod' || x.shape === 'cord' ? Math.max(x.d0, x.d1) : x.d1);

/** The way of a rod, from its end 0 to its end 1: its own x, turned. */
const wayOf = ({ q: [x, y, z, w] }: Pose): V3 => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)];
/** The point of a piece nearest to a body standing at p, no higher than it need be. */
function nearest(x: Piece, p: V3): V3 {
  const c = x.at.pose.p, u = wayOf(x.at.pose), h = u[0] ** 2 + u[2] ** 2, half = x.shape === 'rod' || x.shape === 'bundle' ? x.len / 2 : 0;
  const t = h < 1e-6 ? (u[1] > 0 ? -half : half) : Math.max(-half, Math.min(half, ((p[0] - c[0]) * u[0] + (p[2] - c[2]) * u[2]) / h));
  return [c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t];
}

export const standInHold: Hold = {
  lay: (x, want, _near, _holes, land) => {
    const p = want.p, h = land.h(p[0], p[2]) + thick(x) / 2, pose = poseOf(p[1] < h ? { p: [p[0], h, p[2]], q: want.q } : want);
    return { pose, touches: [{ p: pose.p, n: [0, 1, 0], with: 'ground', kind: 'rest' }] };
  },
  settle: (_pieces, joints) => ({ use: Object.fromEntries(joints.map((j) => [j.id, 0])), gave: [], parted: [], free: [] }),
  fall: () => ({}),
  felt: () => ({ rain: 1, wind: 1, sun: 1, dry: Array<boolean>(64).fill(false) }),
};

const WORK = 1;   // s: take, set, let, drop (world-build.md 5.1)
export const makeStandIn: MakeWorld = (land: Land, hold: Hold, from) => {
  const isle: Isle = typeof from === 'string' ? JSON.parse(from) : { v: 1, seed: from.seed, tick: 0, next: 1, pieces: Object.fromEntries(from.opening.map((x) => [x.id, copy(x)])), joints: {}, holes: {}, bodies: {}, deeds: {}, due: [], taken: {}, book: { open: {}, in: [], out: [] } };
  if (typeof from !== 'string') for (const x of from.opening) { const b = isle.book.open; b[x.stuff] = (b[x.stuff] ?? 0) + x.mg; if (x.water) b.water = (b.water ?? 0) + x.water; }
  const log: LogRow[] = [], drives: Record<ActorId, Drive> = {}; let happened: Happening[] = [], sky = '';
  const no = (why: Why, by?: number): Answer => ({ ok: false, why, ...(by === undefined ? {} : { by: mm(by) }) });
  const kg = (x: Piece) => (x.mg + x.water) / 1e6;
  const tell = (what: Happening['what'], who: ActorId, ids: string[]) => happened.push({ tick: isle.tick, who, what, ids, p: isle.bodies[who].p });

  /** Whether `who` may do it now: changes nothing. */
  function may(who: ActorId, a: Act): Answer & { pose?: Pose; touches?: { p: V3; what: string }[] } {
    const b = isle.bodies[who], s = b.spec, mineOf = b.hold ? isle.pieces[b.hold] : null;
    const reach = (p: V3): Answer | null => { const d = Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) - s.r - s.out, h = p[1] - b.p[1] - s.up; return d > 0 || h > 0 ? no('out-of-reach', Math.max(d, h)) : null; };
    if (a.do === 'stop') return { ok: true, took: 0 };
    if (a.do === 'take') {
      const x = Object.hasOwn(isle.pieces, a.id) ? isle.pieces[a.id] : null; if (!x) return no('gone');
      if (x.at.by && x.at.by !== who) return no('others-hand'); if (b.hold && b.hold !== a.id) return no('hands-full'); if (x.at.on === 'held') return no('hands-full');
      return reach(nearest(x, b.p)) ?? (kg(x) > s.lift ? no('too-heavy', kg(x) - s.lift) : { ok: true, took: WORK, id: x.id });
    }
    if (a.do === 'drop') return mineOf ? { ok: true, took: WORK, id: mineOf.id } : no('hands-empty');
    if (a.do === 'let') return mineOf && mineOf.at.on === 'set' ? { ok: true, took: WORK, id: mineOf.id } : no('hands-empty');
    if (a.do === 'set') {
      if (!mineOf) return no('hands-empty');
      const l = hold.lay(mineOf, a.pose, Object.values(isle.pieces).filter((x) => x.id !== mineOf.id), Object.values(isle.holes), land); if (!l) return no('touches-nothing');
      return reach(nearest({ ...mineOf, at: { ...mineOf.at, pose: l.pose } }, b.p)) ?? { ok: true, took: WORK, id: mineOf.id, pose: l.pose, touches: l.touches.map((t) => ({ p: t.p, what: t.with })) };
    }
    return no('not-a-deed');
  }
  /** The work is done: what it changes. Asked again first, for the world may have gone on. */
  function done(who: ActorId, a: Act) {
    const ok = may(who, a), b = isle.bodies[who]; if (!ok.ok) return tell('stopped', who, []);
    const id = ok.id!, x = isle.pieces[id]; for (const j of Object.values(isle.joints)) if (j.a === id && (a.do !== 'let' || j.kind === 'hand')) delete isle.joints[j.id];
    if (a.do === 'take') { b.hold = id; x.at = { on: 'held', pose: x.at.pose, by: who }; delete x.fell; carry(b, x); }
    else if (a.do === 'drop') {   // (beside it: ahead of its own edge, lying across its way)
      const d = b.spec.r + 0.25, px = b.p[0] + Math.sin(b.head) * d, pz = b.p[2] + Math.cos(b.head) * d, t = b.head / 2;
      b.hold = null; x.at = { on: 'ground', pose: poseOf({ p: [px, land.h(px, pz) + thick(x) / 2, pz], q: [0, Math.sin(t), 0, Math.cos(t)] }) };
    } else if (a.do === 'set') {
      const p = (ok as { pose: Pose }).pose; x.at = { on: 'set', pose: p, by: who };
      const j = (kind: Joint['kind'], to: Joint['b'], at: V3, n: V3, more = {}) => { const jid = `j${isle.next++}`; isle.joints[jid] = { id: jid, kind, a: id, b: to, p: at3(at), n, tight: 1, ...more }; };
      for (const t of hold.lay(x, a.pose, Object.values(isle.pieces).filter((y) => y.id !== id), Object.values(isle.holes), land)!.touches) j(t.kind, t.with, t.p, t.n);
      j('hand', `hand:${who}`, p.p, [0, 1, 0], { lim: b.spec.lift });
    } else if (a.do === 'let') { b.hold = null; x.at = { on: 'work', pose: x.at.pose }; }
    tell('done', who, [id]);
  }
  /** What is carried goes along, lying across the body before it. */
  const carry = (b: BodyState, x: Piece) => { const [ax, ay, az] = b.spec.rideAt, s = Math.sin(b.head), c = Math.cos(b.head), t = b.head / 2; x.at.pose = poseOf({ p: [b.p[0] + ax * c + az * s, b.p[1] + ay, b.p[2] - ax * s + az * c], q: [0, Math.sin(t), 0, Math.cos(t)] }); };

  const view = (who: ActorId): View => {
    const b = isle.bodies[who], near = (p: V3) => Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) <= SEE, d = isle.deeds[who];
    const seen = (x: Piece): SeenPiece => { const w = kg(x), { id, stuff, shape, len, d0, d1, bend, ends, edge, cut, at } = x; return { id, stuff, shape, len, d0, d1, bend, ends, ...(edge ? { edge } : {}), ...(cut ? { cut } : {}), at, heft: w <= b.spec.lift / 2 ? 'light' : w <= b.spec.lift ? 'heavy' : w <= b.spec.drag ? 'drag' : 'no' }; };
    return { tick: isle.tick, me: { ...copy(b), doing: d ? { do: d.act.do, share: d.share } : null }, pieces: copy(Object.values(isle.pieces).filter((x) => near(x.at.pose.p)).map(seen)), heard: copy(happened.filter((h) => near(h.p))),
      joints: copy(Object.values(isle.joints).filter((j) => j.kind !== 'hand' && near(j.p)).map(({ id, kind, a, b: to, p, tight, gave }) => ({ id, kind, a, b: to, p, tight, ...(gave ? { gave } : {}) }))), holes: [],
      ground: (x, z) => ({ h: land.h(x, z), soft: land.soft(x, z), water: land.water(x, z) }) };
  };
  const world: World = {
    isle,
    enter(id, spec, p) {
      isle.bodies[id] ??= { spec: copy(spec), p: at3([p[0], land.h(p[0], p[2]), p[2]]), head: 0, hold: null, drags: null, lies: false, wet: false, felt: { rain: 1, wind: 1, sun: 1 } }; isle.deeds[id] ??= null;
      const door: Door = {
        ask(a) { log.push([isle.tick, id, copy(a)]); const r = may(id, a); if (!r.ok) return r; isle.deeds[id] = a.do === 'stop' ? null : { act: copy(a), share: 0 }; tell(a.do === 'stop' ? 'stopped' : 'began', id, r.id ? [r.id] : []); return { ok: true, took: r.took, ...(r.id ? { id: r.id } : {}) }; },
        drive(d) { const q = { go: mm(Math.round(d.go * 180 / Math.PI) * Math.PI / 180), pace: Math.round(Math.max(0, Math.min(1, d.pace)) * 20) / 20, keep: d.keep }, was = drives[id]; if (was && was.go === q.go && was.pace === q.pace && was.keep === q.keep) return; drives[id] = q; log.push([isle.tick, id, q]); },
        view: () => view(id),
        feel: (a) => may(id, a),
      };
      return door;
    },
    step(now: Sky) {
      const k = JSON.stringify(now); if (k !== sky) { sky = k; log.push([isle.tick, '', copy(now)]); }
      happened = []; isle.tick++;
      for (const id of Object.keys(isle.bodies).sort()) {
        const b = isle.bodies[id], d = drives[id], deed = isle.deeds[id], x = b.hold ? isle.pieces[b.hold] : null;
        if (!d) continue;
        if (d.pace > 0) {   // (walking off from work stops it; what is set stays in the hand, so it stays too)
          if (deed) { isle.deeds[id] = null; tell('stopped', id, []); }
          if (x?.at.on === 'set') continue;
          const v = b.spec.walk * d.pace * (x ? 1 - 0.5 * kg(x) / b.spec.lift : 1) * DT, nx = b.p[0] + Math.sin(d.go) * v, nz = b.p[2] + Math.cos(d.go) * v; b.head = d.go;
          if (b.spec.swim || land.water(nx, nz) < b.spec.tall * 0.4) b.p = [Math.round(nx * 1e4) / 1e4, mm(land.h(nx, nz)), Math.round(nz * 1e4) / 1e4];   // (a tenth of a millimetre: the slowest walks 11 mm a step)
          if (x) carry(b, x);
        } else if (deed && d.keep) { deed.share = mm(deed.share + DT / (WORK / b.spec.fine)); if (deed.share >= 0.999) { isle.deeds[id] = null; done(id, deed.act); } }
      }
      return happened;
    },
    save: () => JSON.stringify(isle),
    log: () => log,
  };
  return world;
};

/** A few pieces about (x, z) to try things on: not the stock (stock.ts lays that, from the seed). */
export function standInOpening(land: Land, x: number, z: number, seed = 1): Piece[] {
  const rows: [string, Shape, number, number, number, number, number, Partial<Piece>?][] = [   // stuff, shape, long, thick, east, south, turned
    ['branch-wood', 'rod', 1.25, 0.06, 1.2, 0.6, 0.3, { ends: ['broken', 'fork'] }], ['branch-wood', 'rod', 1.3, 0.055, 2.1, -1.4, 1.2, { ends: ['broken', 'fork'] }], ['branch-wood', 'rod', 1.7, 0.05, -1.6, 1.8, 2.2], ['branch-wood', 'rod', 0.9, 0.03, -2.4, -0.8, 0.7],
    ['drift-wood', 'rod', 2.4, 0.1, -3.4, 2.6, 1.5], ['drift-wood', 'rod', 4, 0.168, 3.8, 3.2, 0.2], ['shell', 'plate', 0.09, 0.012, 0.6, -1.1, 0, { edge: 0.5 }], ['cord', 'cord', 12, 0.006, -0.9, -1.3, 0]];
  const dense: Record<string, number> = { shell: 2700, cord: 400 };   // kg/m3; wood 600
  return rows.map(([stuff, shape, len, d, ex, sz, turn, more], i): Piece => {
    const px = x + ex, pz = z + sz; return { id: `p${i + 1}`, stuff, shape, mg: Math.round((dense[stuff] ?? 600) * (shape === 'plate' ? len * 0.07 * d : Math.PI * d * d / 4 * len) * 1e6), water: 0, len, d0: shape === 'plate' ? 0.07 : d, d1: d, bend: 0, ends: ['raw', 'broken'], seed: seed * 100 + i, from: `stand-in@${i}`,
      at: { on: 'ground', pose: poseOf({ p: [px, land.h(px, pz) + d / 2, pz], q: [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)] }) }, ...more };
  });
}
