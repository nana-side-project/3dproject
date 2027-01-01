// Headless check of the lens (?film=1: src/live/lens2.ts): the makers on a small stand-in shore, a body of boxes, no picture.
//   face      the eyes are to be read: from before it, near, right way up — also of one afloat on its back; past a wall
//   none      no good place (walled in): none, not a bad one; and the lens stands in no wall
//   hands     from where a hand is in sight, not from behind the belly; at rest with nothing in them: none
//   seen      from beside the eye, along the gaze, with nothing of the body in it
//   place     from 15 m and more, both ends of the body in sight past the bushes
//   on its way  a lens that stands: found, held and taken of one that walks; none of the hands, none from near where it goes over wood
//   at work     the head clear of posts, over the bench; the head whole
//   apart     two pictures of one body running are not alike
//   fliers    no picture is taken or kept that a bird is about to cross near the lens; one far behind, going away or small does not matter
//   cost      steps, sight lines and points a frame; and no draw of chance
// Usage: npx tsx scripts/lens-check.ts
import { BODIES, STEPS, cost, crossing, makeLens } from '../src/live/lens2';
import type { Box } from '../src/live/drawn';
import { poseOf, type FilmWorld, type Flier, type Shot, type Size, type V } from '../src/live/shots';

let fail = 0; const row = (ok: boolean, text: string) => { if (!ok) fail++; console.log(`${text} — ${ok ? 'PASS' : 'FAIL'}`); };
Math.random = () => { fail++; console.log('a draw of chance — FAIL'); return 0.5; };
// (the sea lies beyond z = 30; the beach slopes down to it)
const h = (_x: number, z: number) => (z > 20 ? 1 - (z - 20) * 0.1 : 1), sea = 0; let solids: any[] = [], bushes: any[] = [], t = 0, eyeAt: V, dir: V, up: V, boxes: Box[], handAt: { l: V; r: V };
const dot: any = { id: 'dot', act: 'work', pos: { x: 0, y: 1, z: 0 }, head: 0, sp: { speed: 0.5 }, mo: { look: null }, task: { kind: 'craft', act: 'work', x: 0, z: 0, arrived: true, t: 5, dur: 40 }, holding: null, wet: false };
const cube = (x: number, y: number, z: number, a: number, b: number, c: number, what: string): Box => ({ c: { x, y, z }, x: { x: a / 2, y: 0, z: 0 }, y: { x: 0, y: b / 2, z: 0 }, z: { x: 0, y: 0, z: c / 2 }, what });
/** It stands at x, z and looks along +z, its hands before its chest. */
const stand = (x = 0, z = 0) => { const y = h(x, z); dot.pos = { x, y, z }; eyeAt = { x, y: y + 0.8, z: z + 0.2 }; dir = { x: 0, y: 0, z: 1 }; up = { x: 0, y: 1, z: 0 }; handAt = { l: { x: x + 0.12, y: y + 0.45, z: z + 0.3 }, r: { x: x - 0.12, y: y + 0.45, z: z + 0.3 } }; boxes = [cube(x, y + 0.4, z, 0.28, 0.35, 0.25, 'JChest'), cube(x, y + 0.8, z, 0.46, 0.36, 0.36, 'JHead')]; };
const near = (w: any[], x: number, z: number, rad: number) => w.filter((s) => Math.hypot(s.x - x, s.z - z) < s.r + rad);
const W: any = { h, over: null, solids: { each: (x: number, z: number, rad: number, f: (s: any) => void) => near(solids, x, z, rad).forEach(f) }, plants: () => [bushes], sun: { x: 0.5, y: 0.7, z: 0.5 } };
const world: FilmWorld = { world: () => W, clockMs: () => t * 1000, list: () => [dot], who: (id) => (id === 'dot' ? dot : null), eye: () => ({ at: { ...eyeAt }, dir: { ...dir }, up: { ...up } }), hand: (_i, k) => ({ ...handAt[k] }), boxes: () => boxes, look: () => dot.mo.look, sees: () => true, sun: () => W.sun, sea: () => sea, drone: () => dot.pos, lens: () => lens.stand()?.eye ?? { x: 0, y: 0, z: 0 }, home: () => null, isle: () => ({ x: 0, z: 0, r: 100 }) };
let lens = makeLens(world, BODIES, () => false), most = { lines: 0, points: 0 }, frames = 0;
const ask = (size: Size, more: Partial<Shot> = {}, keep = false) => {
  if (!keep) lens = makeLens(world, BODIES, () => false); const s: Shot = { id: size, size, who: 'dot', min: 1, max: 9, until: 'time', ...more }; lens.want([s]);
  for (frames = 0; lens.answer(s.id).state === 'looking' && frames < 5000; frames++) { const a = { ...cost }; t += 1 / 60; lens.look(1 / 60, 1e9); most = { lines: Math.max(most.lines, cost.lines - a.lines), points: Math.max(most.points, cost.points - a.points) }; }
  return lens.answer(s.id).state === 'good' ? lens.held.get(s.id)!.stand! : null;
};
const D = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), on = (p: V) => Math.acos(((p.x - eyeAt.x) * dir.x + (p.y - eyeAt.y) * dir.y + (p.z - eyeAt.z) * dir.z) / D(p, eyeAt)) * 180 / Math.PI, deg = (a: number) => a.toFixed(0) + '°';

stand(); let s = ask('face'); row(!!s && on(s.eye) < 62 && D(s.eye, eyeAt) > 0.85 && D(s.eye, eyeAt) < 2.4 && s.fov <= 38, `face: ${s && `${D(s.eye, eyeAt).toFixed(2)} m, ${deg(on(s.eye))} off its gaze, lens ${s.fov.toFixed(0)}°`}`);
solids = [{ x: 0.5, z: 1.1, r: 0.35, y0: 0, y1: 4, kind: 'wall' }]; s = ask('face'); row(!!s && s.eye.x < 0.1, `face past a wall at its left: ${s && `x ${s.eye.x.toFixed(2)}`}`);
solids = Array.from({ length: 24 }, (_, i) => ({ x: Math.sin(i / 24 * 6.283) * 0.8, z: Math.cos(i / 24 * 6.283) * 0.8, r: 0.2, y0: 0, y1: 4, kind: 'wall' })); row(!ask('face') && !ask('hands') && !ask('place', { ahead: { x: 0, z: 0, head: 0, kind: 'work' } }), 'none: walled in'); solids = [];
dir = { x: 0, y: 0.8, z: 0.6 }; up = { x: 0, y: 0.6, z: -0.8 }; dot.wet = true; W.floor = h; s = ask('face'); row(!!s && s.eye.z > eyeAt.z, `face of one on its back: from the side of its feet ${s && (s.eye.z - eyeAt.z).toFixed(2)}`); dot.wet = false; delete W.floor;
stand(); s = ask('hands'); row(!!s && s.eye.z > 0 && D(s.eye, handAt.l) < 1.7, `hands: ${s && `${D(s.eye, handAt.l).toFixed(2)} m, before it ${s.eye.z.toFixed(2)}`}`);
dot.act = 'sit'; row(!ask('hands'), 'hands at rest with nothing in them: none'); dot.act = 'work';
dot.mo.look = { x: 0.5, y: 1, z: 7 }; s = ask('seen'); row(!!s && D(s.eye, eyeAt) < 1.2 && s.eye.z < 1 && Math.cos(poseOf(s, s.aim()!).yaw - Math.PI) > 0.9, `seen: ${s && D(s.eye, eyeAt).toFixed(2)} m from its eye`); dot.mo.look = null;
bushes = Array.from({ length: 40 }, (_, i) => ({ x: Math.sin(i * 2.4) * (6 + i % 7), z: Math.cos(i * 2.4) * (6 + i % 7), r: 0.7, y0: 1, y1: 2.6 })); const P: Shot['ahead'] = { x: 0, z: 0, head: 0, kind: 'work' }; dot.pos = { x: -12, y: 1, z: 0 }; dot.task.arrived = false; s = ask('place', { ahead: P });
const past = (b: any, p: V) => { const k = -(p.x * (b.x - p.x) + p.z * (b.z - p.z)) / (p.x * p.x + p.z * p.z), y = p.y + (1.3 - p.y) * k; return k > 0 && k < 1 && y < b.y1 && Math.hypot(p.x - p.x * k - b.x, p.z - p.z * k - b.z) < b.r; };
row(!!s && Math.hypot(s.eye.x, s.eye.z) > 14 && !bushes.some((b) => past(b, s!.eye)), `place: ${s && `${Math.hypot(s.eye.x, s.eye.z).toFixed(0)} m off, lens ${s.fov.toFixed(0)}°`}`); bushes = []; dot.task.arrived = true;
stand(); ask('face'); lens.take('face'); const a = lens.stand()!.eye; s = ask('hands', {}, true); const v = (p: V) => Math.atan2(p.x, p.z - 0.3); row(!!s && Math.abs(v(a) - v(s.eye)) > 0.3, `apart: face from ${deg(v(a) * 57.3)}, then hands from ${s && deg(v(s.eye) * 57.3)}`);
// (it walks along the shore, half a metre a second: found, held a second and taken; from then on the lens stands where it is. A face that comes
//  nearer asks for the next picture two seconds before it is too near, so only its first second and a half are free of that)
for (const size of ['face', 'figure', 'hands'] as const) {
  lens = makeLens(world, BODIES, () => false); Object.assign(dot, { act: 'carry', holding: 'wood' }); Object.assign(dot.task, { x: 0, z: 14, arrived: false }); let z = -14; const go = (n: number) => { for (let i = 0; i < n; i++) { stand(0, z += 0.5 / 30); boxes.push(cube(0, 1.45, z + 0.32, 0.5, 0.06, 0.06, 'thing')); t += 1 / 30; lens.look(1 / 30, 1e9); lens.step(1 / 30); } }; go(1);
  const q: Shot = { id: 'way' + size, size, who: 'dot', min: 1, max: 9, until: 'time' }; lens.want([q]); let n = 0; for (; lens.answer(q.id).state === 'looking' && n < 300; n++) go(1); if (size === 'hands') { row(lens.answer(q.id).state === 'none', 'hands of one that walks: none'); continue; }
  go(30); const ok = lens.answer(q.id).state === 'good' && lens.take(q.id), e = { ...(lens.stand()?.eye ?? eyeAt) }, d0 = D(e, eyeAt); go(45); const kept = lens.on()?.lost === 0; go(60); const e1 = lens.stand()?.eye ?? eyeAt, still = D(e, e1) < 1e-6 && kept && (size === 'face' || lens.on()?.lost === 0);
  row(ok && still && !lens.stand()?.rig && d0 < 9 && D(e1, eyeAt) < d0 && (size === 'figure' || e.z > eyeAt.z), `${size} of one that walks: held a second, ${d0.toFixed(1)} m off, three and a half seconds on ${D(e1, eyeAt).toFixed(1)} m, the lens where it was (${still})`);
} { const w = { x: 0, z: 2, r: 0.4, y0: 0.6, y1: 1.3, kind: 'wood' }; solids = [w]; stand(0, 0); lens = makeLens(world, BODIES, () => false); const s0 = ask('figure'); row(!s0, 'over wood that lies in its way: no picture of it from near'); solids = []; }
Object.assign(dot, { act: 'work', holding: null }); Object.assign(dot.task, { x: 0, z: 0, arrived: true });
// (at work: from a lens that stands, its face and chest clear of a post and of the bench before it; it leans into the lens: the face is no longer good)
stand(); solids = [{ x: 0.75, z: 1, r: 0.07, y0: 0, y1: 2.6, kind: 'post' }, { x: 0, z: 0.55, r: 0.25, y0: 0, y1: 1.5, kind: 'bench' }]; s = ask('figure'); { const e = s?.eye, px = e ? Math.abs((e.x - eyeAt.x) * (solids[0].z - eyeAt.z) - (e.z - eyeAt.z) * (solids[0].x - eyeAt.x)) / Math.hypot(e.x - eyeAt.x, e.z - eyeAt.z) : 0; row(!!s && !s.rig && px > 0.07 && e!.y > 1.5, `figure at work: a lens that stands, ${e && `${D(e, eyeAt).toFixed(1)} m off, ${(e.y - 1).toFixed(1)} up`}, the post ${px.toFixed(2)} m beside the line to its eyes`); } solids = [];
s = ask('face'); if (s) { const e = s.eye, k = 0.62; const fine = s.ok(); eyeAt = { x: eyeAt.x + (e.x - eyeAt.x) * k * 0.55, y: eyeAt.y + 0.02, z: eyeAt.z + (e.z - eyeAt.z) * k * 0.55 }; const a = s.ok(), b = s.ok(); row(fine && !(a && b), 'face: leaning into the lens it is no longer good'); }
stand(); { const q = ask('figure')!, o = poseOf(q, q.aim()!), f = { x: -Math.sin(o.yaw), z: -Math.cos(o.yaw) }, r = { x: -f.z, z: f.x }, k = D(q.eye, q.aim()!);
  const bird = (ahead: number, side: number, v: number, size = 0.76): Flier => ({ p: { x: q.eye.x + f.x * ahead + r.x * side, y: q.eye.y, z: q.eye.z + f.z * ahead + r.z * side }, v: { x: -r.x * v, y: 0, z: -r.z * v }, size }), by = (b: Flier, secs = 5) => !!crossing(q, q.aim()!, [b], secs, 'dot');
  row(by(bird(k * 0.5, 0, 0)) && by(bird(k * 0.5, 15, 4)) && !by(bird(k * 0.5, 15, -4)) && !by(bird(k * 0.5, 45, 4)) && !by(bird(k + 6, 0, 0)) && !by(bird(-3, 0, 0)) && !by(bird(k * 0.7, 0, 0, 0.05)), 'fliers: across and coming told from going away, far off, beyond it, behind the lens and small');
  let l: Flier[] = [bird(k * 0.5, 15, 4)]; world.fliers = () => l; const wait = lens.take('figure'), a1 = lens.answer('figure').state; l = []; const took = lens.take('figure'); lens.look(0.6); const l0 = lens.on()?.lost; l = [bird(k * 0.5, 8, 4)]; lens.look(0.6); row(!wait && a1 === 'looking' && took && l0 === 0 && lens.on()!.lost > 3, `fliers: not taken (${a1}) while one comes, taken once it is by; on the air let go as one comes`); delete world.fliers; }
row(most.lines <= STEPS * 24 && most.points < 6000, `cost: ${STEPS} steps a frame, at most ${most.lines} sight lines and ${most.points} points looked at`);
console.log(fail ? `${fail} FAIL` : 'PASS'); process.exit(fail ? 1 : 0);
