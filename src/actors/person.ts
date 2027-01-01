// A person's hands: what was pressed and where one looks (Input, plain numbers, one a step) turned into Act and Drive. No page in here, so a
// recorded list of Inputs lives the same again. It has what every asker has: the Door. What is easy here is only ease of hand: the thing nearest to
// the aim is meant, a hand is put where it reaches, a thing out of reach is walked up to, work once begun goes on. Whether a thing will hold is never said.
import type { Act, Actor, Answer, Door, PieceId, Pose, SeenPiece, V3, View, Why } from '../isle/types';
import { forkBy, HOLE_NEAR, look, offer, over as over_, stoodIn, within, type Hit, type Turn } from './aim';
import { between, endOf, gapXZ, nearOf, pieceOf, why } from './hand';

/** hand: take, or offer to the place. down: put it down beside me. let: hands off. ends: the other end. push. lie: lie down, get up. w1..w4: which work. */
export type Press = 'hand' | 'down' | 'let' | 'ends' | 'push' | 'lie' | 'w1' | 'w2' | 'w3' | 'w4';
export interface Input {
  walk: readonly [right: number, ahead: number];   // -1..1
  yaw: number; eye: V3; way: V3;                   // the heading one looks along; the ray of what one points at
  keep: boolean;                                   // the work key is down
  swing: number; tilt: number;                     // turned since the last step, rad
  press: readonly Press[];                         // since the last step
}
export const IDLE: Input = { walk: [0, 0], yaw: 0, eye: [0, 1, 0], way: [0, -1, 0], keep: false, swing: 0, tilt: 0, press: [] };
export type WorkName = 'dig' | 'pack' | 'press' | 'cut' | 'snap' | 'point' | 'tie' | 'undo' | 'raise';
export interface Work { name: WorkName; act: Act | null; /** why not now */ no?: Why }
/** What gave: sand round a foot, a foot on the ground, a thing off what bore it, a knot. Told after it has given, never before. */
export type Gave = 'sand-gave' | 'foot-slid' | 'came-off' | 'knot-gave';
/** What only the one at the keys is told: the click meant a fork and passed it; there is nothing to lay hands on; it is too far to walk to by a click; it is higher than the arms go, wherever one stands. */
export type Missed = 'beside-fork' | 'nothing-there' | 'far-off' | 'too-high';
/** What the place is where the thing in hand would go. far: it is walked up to first. */
export interface Place { what: 'fork' | 'hole' | 'on' | 'sand'; at: V3; far: boolean; high: boolean; id: PieceId | null }
/** What the page may show of the hand. */
export interface Show {
  offer: { id: PieceId; pose: Pose; touches: boolean } | null; aim: { id: PieceId; end: 0 | 1 | null; at: V3 } | null;
  works: readonly Work[]; chosen: number; /** why not; or, once something has come down, what gave */ word: { why: Why | Gave | Missed; at: V3; tick: number } | null; /** work is going on now (and not only begun) */ goesOn: boolean; grasp: { id: PieceId; end: 0 | 1 } | null;
  place: Place | null; /** where an empty hand points on the sand */ sand: V3 | null; /** what is being taken is pulled out of trodden earth */ pulls: boolean;
}

const HAND = new Set<Act['do']>(['take', 'drag', 'set', 'raise', 'let', 'drop', 'lie', 'up', 'push']), TAP = 10, DIG = 0.6, WALK = 10, STEP = 4, TURNS = Math.PI / 18;   // (WALK, STEP: m, how far a click sends one to take a thing, and to put one down. HAND: done to the end by themselves. TAP: steps a short press lasts at most. TURNS: a body with something in hand turns to where one looks, by so much at a time)
const mm = (v: number) => Math.round(v * 1000) / 1000, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const at3 = (p: V3): V3 => [mm(p[0]), mm(p[1]), mm(p[2])];

export function person(input: () => Input): Actor & { readonly show: Show } {
  const show: Show = { offer: null, aim: null, works: [], chosen: 0, word: null, goesOn: false, grasp: null, place: null, sand: null, pulls: false }, turn: Turn = { swing: 0, tilt: 0, end: 0 };
  let auto = false, latch = false, down = 0, liked: WorkName | null = null, go: { id: PieceId; act: Act; left: number; to?: V3; work?: WorkName; /** the nearest it has come, and for how many steps no nearer */ near?: number; still?: number } | null = null, held: PieceId | null = null, last = '', lastOffer: Show['offer'] = null, lastFoot: string | undefined, lastPlace: Place | null = null, seen: readonly Work[] = [], workAt = '', gaveAt = -999, gaveT = 0, gaveWhy: Gave | null = null, gaveP: V3 = [0, 0, 0], eyed: { way: V3; swing: number; tilt: number; end: 0 | 1 } | null = null;
  const say = (v: View, r: Answer, at: V3) => { const w = why(r) as Why; if (w) show.word = { why: w, at, tick: v.tick }; return r.ok; };

  /** Asks; what is a matter of the hand alone goes on by itself till it is done. */
  const ask = (door: Door, v: View, a: Act, at: V3) => { const r = door.ask(a), ok = say(v, r, at); if (ok) { show.word = null; auto = HAND.has(a.do); } return ok; };

  /** Puts what is in the hand there; a place a few steps off is walked up to first. */
  const putOr = (door: Door, v: View, a: Act, at: V3) => { const far = why(door.feel(a)) === 'out-of-reach' && gapXZ(at, v.me.p) < STEP && (a.do === 'raise' || v.pieces.find((q) => q.id === v.me.hold)?.at.on === 'held'); if (far) { go = { id: v.me.hold!, act: a, left: 200, to: at }; return false; } return ask(door, v, a, at); };

  /** The works that fit here, the likeliest first. */
  function works(door: Door, v: View, hit: Hit | null, mine: SeenPiece | null): Work[] {
    const l: Work[] = [], add = (name: WorkName, act: Act | null, tell: Why[] = []) => { if (!act) return; const r = door.feel(act), w = why(r) as Why; if (r.ok) l.push({ name, act }); else if (tell.includes(w)) l.push({ name, act: null, no: w }); };
    const low: 0 | 1 = mine && endOf(mine, 0)[1] <= endOf(mine, 1)[1] ? 0 : 1, set = mine?.at.on === 'set';
    if (mine && set) {
      const f = endOf(mine, low), hole = v.holes.find((h) => gapXZ(h.p, f) < h.r + 0.05); if (hole) add('pack', { do: 'pack', hole: hole.id });
      if (!hole && Math.abs(endOf(mine, 1)[1] - endOf(mine, 0)[1]) > mine.len * 0.45) add('press', { do: 'press', id: mine.id, end: low }, ['too-thick']);
      for (const o of touching(v, mine)) add('tie', { do: 'tie', a: mine.id, b: o }, l.length ? [] : ['needs-cord']); return l;
    }
    if (mine) return l;
    const x = hit?.id ? pieceOf(v, hit.id) : null;
    // (in the sand: where one points, walked up to if it is a few steps off. Beside a branch that lies there too, or the word for digging would go away as the aim passes it)
    const sand = (q: V3) => { const p = brought(v, q), h = [...v.holes].filter((o) => gapXZ(o.p, p) < 0.3 || gapXZ(o.p, q) < 0.3).sort((a, b) => gapXZ(a.p, q) - gapXZ(b.p, q))[0], dig: Act = { do: 'dig', at: h?.p ?? at3([p[0], v.ground(p[0], p[2]).h, p[2]]), deep: DIG };
      if (h) add('pack', { do: 'pack', hole: h.id }); if (v.ground(p[0], p[2]).water <= 0.02 && gapXZ(dig.at, v.me.p) < STEP && why(door.feel(dig)) === 'out-of-reach') l.push({ name: 'dig', act: dig }); else add('dig', dig, h ? [] : ['too-hard-here', 'not-dry-land']); };
    if (!x && hit) sand(hit.p);
    if (x?.shape === 'rod') {
      const tie = v.joints.filter((j) => j.kind === 'tie' && (j.a === x.id || j.b === x.id)).sort((a, b) => gapXZ(a.p, hit!.p) - gapXZ(b.p, hit!.p))[0]; if (tie) add('undo', { do: 'undo', joint: tie.id });
      const h = v.holes.find((q) => v.joints.some((j) => j.kind === 'earth' && j.a === x.id && j.b === q.id)); if (h) add('pack', { do: 'pack', hole: h.id });
      for (const o of touching(v, x, hit!.p)) if (!v.joints.some((j) => j.kind === 'tie' && ((j.a === x.id && j.b === o) || (j.b === x.id && j.a === o)))) add('tie', { do: 'tie', a: x.id, b: o }, ['needs-cord']);
      if (hit!.end !== null) { const e = hit!.end; add('raise', { do: 'raise', id: x.id, end: e, to: at3([endOf(x, e)[0], endOf(x, e)[1] + 0.05, endOf(x, e)[2]]) }); }
      const th = x.d0 + (x.d1 - x.d0) * (hit!.x / x.len + 0.5), c = x.cut && Math.abs(x.cut.x - hit!.x) < 0.15 ? x.cut.x : mm(clamp(hit!.x, -x.len / 2 + 0.05, x.len / 2 - 0.05));
      if (th <= 0.025) add('snap', { do: 'snap', id: x.id, x: c }); add('cut', { do: 'cut', id: x.id, x: c }, ['needs-edge']);
      if (hit!.end !== null && x.ends[hit!.end] !== 'point' && x.ends[hit!.end] !== 'fork') add('point', { do: 'point', id: x.id, end: hit!.end }, []);
      if (hit!.sand && x.at.on === 'ground') { if (l.length > 3) l.length = 3; sand(hit!.sand); }
    }
    return l.filter((w, k) => w.act || !l.slice(0, k).some((q) => q.name === w.name)).slice(0, 4);
  }

  return { show, step(door: Door) {
    const i = input(), v = door.view(), me = v.me, moving = Math.hypot(...i.walk) > 0.05, still = (keep: boolean) => { const at = Math.round(i.yaw / TURNS) * TURNS; door.drive({ go: mine && me.hold || keep ? at : me.head, pace: 0, keep }); };
    const mine = me.hold ?? me.drags ? pieceOf(v, (me.hold ?? me.drags)!) ?? null : null, pressed = (p: Press) => i.press.includes(p);
    if ((mine?.id ?? null) !== held) { held = mine?.id ?? null; liked = null; turn.swing = 0; turn.tilt = 0; turn.end = mine?.ends[0] === 'fork' ? 1 : 0; if (mine && show.grasp?.id !== mine.id) show.grasp = null; lastOffer = null; }
    turn.swing = Math.atan2(Math.sin(turn.swing + i.swing), Math.cos(turn.swing + i.swing)); turn.tilt = clamp(turn.tilt + i.tilt, 0, Math.PI * 0.75);
    if (pressed('ends')) turn.end = turn.end ? 0 : 1;
    if (show.word && v.tick - show.word.tick > (gaveAt === show.word.tick ? 100 : 50)) show.word = null;
    for (const h of v.heard) {   // (what gave is kept in mind, and told when something has come down by it)
      if (h.what === 'sagged' || h.what === 'slid' || h.what === 'parted') { const b = h.ids[1]; gaveWhy = v.holes.some((q) => q.id === b) ? 'sand-gave' : b === 'ground' ? 'foot-slid' : h.what === 'sagged' ? 'knot-gave' : 'came-off'; gaveP = h.p; gaveT = v.tick; }
      else if (h.what === 'fell' && v.tick - gaveAt > 60 && gapXZ(h.p, me.p) < 8) {
        const x = pieceOf(v, h.ids[0]), loose = v.holes.find((q) => q.loose > 0 && x?.shape === 'rod' && Math.min(gapXZ(endOf(x, 0), q.p), gapXZ(endOf(x, 1), q.p)) < q.r + 0.25), known = gaveWhy && v.tick - gaveT < 40;   // (it stood in sand nobody had trodden)
        if (known || loose) { gaveAt = v.tick; show.word = { why: known ? gaveWhy! : 'sand-gave', at: known ? gaveP : loose!.p, tick: v.tick }; }
      }
    }
    const seen0 = look(v, i.eye, i.way, mine && me.hold ? mine.id : null), hit = mine && me.hold ? over_(v, mine, i.eye, i.way, seen0) : seen0, over = hit?.id ? pieceOf(v, hit.id) ?? null : mine ? null : atFeet(v, hit); show.aim = over ? { id: over.id, end: hit!.id ? hit!.end : null, at: hit!.id ? hit!.p : nearOf(over, me.p) } : null;

    // a hand's own deed goes on by itself; walking off only breaks a long one
    if (me.doing && auto) { down = i.keep ? down + 1 : 0; show.goesOn = true; return still(true); } if (!me.doing) { auto = false; show.pulls = false; }

    // the work key: held, or tapped once to begin and once to stop
    const was = down; down = i.keep ? down + 1 : 0; const tapped = !i.keep && was > 0 && was <= TAP; if (moving || i.press.length) latch = false; if (tapped) latch = !latch && !!me.doing;
    if (!me.doing) latch = false; const working = i.keep || latch; show.goesOn = working && !!me.doing;
    if (me.doing && working && !moving) return still(true);

    // which works there are; the one liked before is kept while it fits
    const now = `${hit?.id ?? ''} ${hit ? at3(hit.p).map((q) => q.toFixed(1)).join() : ''} ${hit?.end} ${at3(me.p).map((q) => q.toFixed(1)).join()} ${mine?.id} ${mine?.at.on}`;
    if (now !== workAt || v.tick % 10 === 0 || i.keep && down === 1) { workAt = now; seen = works(door, v, hit, mine); } show.works = seen;
    for (let k = 0; k < 4; k++) if (pressed(`w${k + 1}` as Press) && seen[k]) liked = seen[k].name; show.chosen = Math.max(0, seen.findIndex((w) => w.name === liked));
    const begin = i.keep && down === 1, w = seen[show.chosen];
    if (begin && !moving) { const at = hit?.p ?? me.p; if (!w) show.word = { why: 'not-a-deed', at, tick: v.tick }; else if (!w.act) show.word = { why: w.no!, at, tick: v.tick }; else if (w.name === 'dig' && why(door.feel(w.act)) === 'out-of-reach') go = { id: '', act: w.act, left: 400, to: (w.act as Act & { do: 'dig' }).at, work: 'dig' }; else if (w.name === 'raise') { const a = w.act as Act & { do: 'raise' }; show.grasp = { id: a.id, end: a.end }; if (ask(door, v, a, at)) return still(true); } else if (ask(door, v, w.act, at)) { liked = w.name; return still(true); } }   // (what was begun stays the chosen work until something else is in the hand)

    // where the thing in hand would lie
    show.offer = null; show.place = null; if (mine?.at.on !== 'set') eyed = null; show.sand = !mine && hit ? (hit.id ? hit.sand ?? null : hit.p) : null;
    if (mine && me.hold && hit) {
      const g = show.grasp, key = `${v.tick % 20 === 0} ${now} ${at3(hit.p)} ${mm(i.yaw + turn.swing)} ${mm(turn.tilt)} ${turn.end} ${g?.end}`;
      if (key !== last) { last = key; lastOffer = null; lastPlace = null; const p = meant(v, hit);
        if (g) { const to = graspTo(v, mine, g.end, hit, turn.tilt), r = door.feel({ do: 'raise', id: mine.id, end: g.end, to }); lastOffer = { id: mine.id, pose: r.pose ?? raised(mine, g.end, to), touches: r.ok && !!r.touches?.some((t) => t.what !== 'ground') }; }
        else { const o = offer(v, mine, p, i.yaw, turn), r = door.feel({ do: 'set', pose: o.pose, ...(o.foot ? { foot: o.foot } : {}) }); lastFoot = o.foot; lastPlace = { what: o.foot ? 'hole' : p.id ? pieceOf(v, p.id)?.ends[p.end ?? 0] === 'fork' && p.end !== null && !mine.ends.includes('fork') && pieceOf(v, p.id)!.at.on === 'work' ? 'fork' : 'on' : 'sand', at: p.p, high: why(r) === 'out-of-reach' && tooHigh(v, p), far: why(r) === 'out-of-reach' && !tooHigh(v, p) && gapXZ(p.p, me.p) < STEP, id: p.id }; if (why(r) !== 'out-of-reach' || gapXZ(hit.p, me.p) < STEP) lastOffer = { id: mine.id, pose: r.ok && r.pose ? r.pose : o.pose, touches: r.ok }; } }
      // (just put there: no other place is meant till one looks elsewhere or turns it)
      if (mine.at.on === 'set') { eyed ??= { way: i.way, swing: turn.swing, tilt: turn.tilt, end: turn.end }; if (i.way[0] * eyed.way[0] + i.way[1] * eyed.way[1] + i.way[2] * eyed.way[2] < 0.997 || turn.swing !== eyed.swing || turn.tilt !== eyed.tilt || turn.end !== eyed.end) eyed.way = [0, 0, 0]; }
      if (mine.at.on !== 'set' || eyed!.way.every((q) => !q)) { show.offer = lastOffer; show.place = lastPlace; }
    }

    // what was pressed
    if ((pressed('let') || pressed('down')) && !mine) show.word = { why: 'hands-empty', at: me.p, tick: v.tick };
    if (pressed('push') && !over) show.word = { why: 'nothing-there', at: hit?.p ?? me.p, tick: v.tick };
    if (pressed('let') && mine) { const a: Act = door.feel({ do: 'let' }).ok ? { do: 'let' } : { do: 'drop' }; if (ask(door, v, a, mine.at.pose.p)) { show.grasp = null; return still(true); } }
    if (pressed('down') && mine && ask(door, v, { do: 'drop' }, mine.at.pose.p)) { show.grasp = null; return still(true); }
    if (pressed('lie') && ask(door, v, { do: me.lies ? 'up' : 'lie' }, me.p)) return still(true);
    if (pressed('push') && over && ask(door, v, { do: 'push', id: over.id, way: [mm(Math.sin(i.yaw)), 0, mm(Math.cos(i.yaw))] }, hit!.p)) return still(true);
    if (pressed('hand')) {
      go = null;
      if (mine && me.hold) {
        const g = show.grasp, by = !g && !turn.tilt && (!hit || !hit.id && gapXZ(hit.p, me.p) > me.spec.r + me.spec.out) ? forkBy(v, i.eye, i.way, mine, 0.45, 0.05) : null;
        if (by) show.word = { why: 'beside-fork', at: by.p, tick: v.tick };   // (a fork was nearly meant: it is not laid on the sand instead)
        else if (!hit) show.word = { why: 'touches-nothing', at: mine.at.pose.p, tick: v.tick };
        else if (g) { if (putOr(door, v, { do: 'raise', id: mine.id, end: g.end, to: graspTo(v, mine, g.end, hit, turn.tilt) }, hit.p)) return still(true); }
        else { const o = lastOffer ? { pose: lastOffer.pose, foot: lastFoot } : offer(v, mine, meant(v, hit), i.yaw, turn); if (gapXZ(hit.p, me.p) >= STEP && mine.at.on === 'held') show.word = { why: 'far-off', at: hit.p, tick: v.tick }; else if (tooHigh(v, hit)) show.word = { why: 'too-high', at: hit.p, tick: v.tick }; else if (putOr(door, v, { do: 'set', pose: o.pose, ...(o.foot ? { foot: o.foot } : {}) }, hit.p)) return still(true); }
      } else if (mine) { if (ask(door, v, { do: 'drop' }, mine.at.pose.p)) return still(true); }
      else if (over && hit) {
        const end = (hit.end ?? (gapXZ(endOf(over, 0), me.p) < gapXZ(endOf(over, 1), me.p) ? 0 : 1)) as 0 | 1, made = over.at.on === 'work' && hit.end !== null && v.joints.some((j) => j.a === over.id && j.b !== 'ground' && (j.kind === 'fork' || j.kind === 'rest')) && endOf(over, hit.end)[1] - v.ground(endOf(over, hit.end)[0], endOf(over, hit.end)[2]).h < 0.25;
        const a: Act = made ? { do: 'raise', id: over.id, end, to: at3([endOf(over, end)[0], endOf(over, end)[1] + 0.05, endOf(over, end)[2]]) } : over.heft === 'drag' ? { do: 'drag', id: over.id, end } : { do: 'take', id: over.id };
        const r = door.feel(a); if (made) show.grasp = { id: over.id, end };
        if (why(r) === 'out-of-reach' && gapXZ(nearOf(over, me.p), me.p) < WALK) go = { id: over.id, act: a, left: 300 + Math.ceil(WALK / me.spec.walk * 20) }; else if (ask(door, v, a, hit.p)) { show.pulls = a.do === 'take' && sunk(v, over.id); return still(true); } else show.grasp = null;
      } else show.word = { why: hit ? 'nothing-there' : 'far-off', at: hit?.p ?? [i.eye[0] + i.way[0] * 4, i.eye[1] + i.way[1] * 4, i.eye[2] + i.way[2] * 4], tick: v.tick };
    }

    // on one's feet
    if (moving) { go = null; const n = Math.min(1, Math.hypot(...i.walk)); return door.drive({ go: i.yaw - Math.atan2(i.walk[0], i.walk[1]), pace: n, keep: false }); }
    if (go) { const x = pieceOf(v, go.id), p = go.to ?? (x && nearOf(x, me.p)), d = p ? gapXZ(p, me.p) : 0; if (go.near === undefined || d < go.near - 0.02) { go.near = d; go.still = 0; } else go.still = (go.still ?? 0) + 1;
      if (!p || (!x && !go.work)) go = null; else if (why(door.feel(go.act)) === 'out-of-reach') {
        if (go.left-- <= 0 || go.still > 16) { go = null; show.word = { why: 'out-of-reach', at: p, tick: v.tick }; return still(false); }   // (something stands in the way: it is said, not tried for ever)
        return door.drive({ go: Math.atan2(p[0] - me.p[0], p[2] - me.p[2]), pace: clamp(gapXZ(p, me.p) / me.spec.walk, 0.2, 1), keep: false }); } else { const { act: a, to, work } = go; go = null; if (ask(door, v, a, to ?? nearOf(x!, me.p))) { show.pulls = a.do === 'take' && sunk(v, a.id); if (work) { liked = work; latch = !i.keep; } return still(true); } } }
    still(false);
  } };
}
/** A thing to lay something on that is out of reach from the ground beside it as well. */
const tooHigh = (v: View, h: Hit) => !!h.id && h.p[1] > Math.max(v.me.p[1], v.ground(h.p[0], h.p[2]).h) + v.me.spec.up + 0.03;
/** A post in the earth. */
export const sunk = (v: View, id: PieceId) => v.joints.some((j) => j.kind === 'earth' && j.a === id);
/** What lies by one's feet, where the body hides the aim: an empty hand that points at the sand there means it. */
const atFeet = (v: View, hit: Hit | null): SeenPiece | null => { if (!hit || gapXZ(hit.p, v.me.p) > 0.8) return null; const d = (x: SeenPiece) => gapXZ(nearOf(x, v.me.p), v.me.p); return v.pieces.filter((x) => x.at.on === 'ground' && x.shape !== 'litter' && d(x) < 0.45).sort((a, b) => d(a) - d(b))[0] ?? null; };
/** Ground a little beyond the hand is meant where the hand reaches; farther off it is meant where it is. */
const brought = (v: View, p: V3): V3 => { const q = within(v, p); return gapXZ(p, q) < 0.35 ? q : p; };
/** The place meant for what is in hand: a thing or a hole where it is, bare ground brought in. */
const meant = (v: View, hit: Hit): Hit => (hit.id || v.holes.some((h) => gapXZ(h.p, hit.p) < HOLE_NEAR && !stoodIn(v, h.id, v.me.hold ?? '')) ? hit : { ...hit, p: brought(v, hit.p) });
/** What a rod touches near a place: the pieces joined to it, and those that cross it there. */
function touching(v: View, x: SeenPiece, p?: V3): PieceId[] {
  const near = (q: V3) => !p || gapXZ(q, p) < 0.3 && Math.abs(q[1] - p[1]) < 0.3, l = v.joints.filter((j) => (j.a === x.id || j.b === x.id) && j.kind !== 'tie' && j.kind !== 'earth' && near(j.p)).map((j) => (j.a === x.id ? j.b : j.a)).filter((id) => pieceOf(v, id)?.shape === 'rod'); return [...new Set(l)];
}
/** Where the end in hand goes: onto the fork or the pole one points at, or over the place, as high as it is tilted. */
function graspTo(v: View, x: SeenPiece, end: 0 | 1, hit: Hit, tilt: number): V3 {
  const a = endOf(x, end ? 0 : 1), on = hit.id && hit.id !== x.id ? pieceOf(v, hit.id) ?? null : null, r = Math.max(x.d0, x.d1) / 2; let p: V3;
  if (on) { const top = on.ends.includes('fork') ? endOf(on, on.ends[1] === 'fork' ? 1 : 0) : [hit.p[0], hit.p[1] + Math.max(on.d0, on.d1) / 2 + r, hit.p[2]], d = Math.hypot(top[0] - a[0], top[1] - a[1], top[2] - a[2]) || 1, k = Math.min(x.len, d + Math.min(0.2, x.len / 5)) / d; p = [a[0] + (top[0] - a[0]) * k, a[1] + (top[1] - a[1]) * k, a[2] + (top[2] - a[2]) * k]; }
  else { const h = Math.atan2(hit.p[0] - a[0], hit.p[2] - a[2]), up = Math.min(1.4, tilt), c = Math.cos(up) * x.len, q: V3 = [a[0] + Math.sin(h) * c, 0, a[2] + Math.cos(h) * c]; p = [q[0], Math.max(v.ground(q[0], q[2]).h + r, a[1] + Math.sin(up) * x.len), q[2]]; }
  return at3(p);
}
/** A piece with one end moved and the other where it was. */
const raised = (x: SeenPiece, end: 0 | 1, to: V3): Pose => { const a = endOf(x, end ? 0 : 1), d: V3 = [to[0] - a[0], to[1] - a[1], to[2] - a[2]], k = x.len / (Math.hypot(...d) || 1), b: V3 = [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]; return end ? between(a, b) : between(b, a); };
