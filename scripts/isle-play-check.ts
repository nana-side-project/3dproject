// The scripted player reaches the frame, through the door alone and by what it sees alone (trial.md 9): on the real land, at the place, in calm air,
// seeds 1-10; and it fails where it should. The script is an actor like any other: src/actors/script.ts
//   export function script(o?: { posts?: 1 | 2; holes?: boolean; pack?: boolean; top?: number }): Actor & { readonly done: boolean; readonly says: string }
// Env SEEDS=1 for the first alone.
import { makeWorld, hold, opening, STEPS } from '../src/isle';
import type { Actor, Isle } from '../src/isle/types';
import { BODIES, type Who } from '../src/actors/bodies';
import { SITE } from '../src/play/land';
import { check, end, flat, frame, gap, sky } from './isle-kit';
import { frameStands, traced } from './isle-frame';
import { realLand } from './isle-land';

{ // the measure itself, on frames made by hand
  const isleOf = (f: ReturnType<typeof frame>): Isle => ({ v: 1, seed: 1, tick: 0, next: 1, pieces: Object.fromEntries(f.pieces.map((p) => [p.id, p])), joints: Object.fromEntries(f.joints.map((j) => [j.id, j])), holes: { hole0: { id: 'hole0', p: [0, 0, 0], r: 0.09, deep: 0.35, loose: 0 }, hole1: { id: 'hole1', p: [0, 0, 1.4], r: 0.09, deep: 0.35, loose: 0 } }, bodies: {}, deeds: {}, due: [], taken: {}, book: { open: {}, in: [], out: [] } });
  const firm = { ...hold, settle: () => ({ use: {}, gave: [], parted: [], free: [] }) }, ask = (i: Isle, h = firm) => frameStands(i, flat(), h), good = isleOf(frame()); check('the measure knows a frame', ask(good) === '', ask(good));
  const no = (what: string, i: Isle, h = firm) => { const r = ask(i, h); check(`and none in: ${what}`, r !== '', r); }; no('one post', isleOf(frame({ one: true }))); no('untrodden earth', isleOf(frame({ tight: 0 }))); no('posts of half a metre', isleOf(frame({ h: 0.5 })));
  { const i = isleOf(frame()); i.joints.h = { ...i.joints.f0, id: 'h', kind: 'hand', b: 'hand:a' }; no('one still held', i); } { const i = isleOf(frame()); i.joints.g = { ...i.joints.f0, id: 'g', kind: 'rest', b: 'ground' }; no('a pole that rests on the ground too', i); }
  no('one that would fall', good, { ...firm, settle: () => ({ use: {}, gave: [], parted: [], free: ['beam'] }) });
}
const { land } = await realLand(), at = [SITE.x, land.h(SITE.x, SITE.z), SITE.z] as const;
check('the place is dry, soft and free', at[1] > 1 && land.soft(SITE.x, SITE.z) > 0.9 && land.water(SITE.x, SITE.z) === 0 && !land.blocks(SITE.x, SITE.z, 4, at[1], at[1] + 1, 0.3), `${at[1].toFixed(2)} m over the sea, soft ${land.soft(SITE.x, SITE.z).toFixed(2)}`);
const seeds = Array.from({ length: Number(process.env.SEEDS ?? 10) }, (_, i) => i + 1), stock = (seed: number) => opening(land, SITE.x, SITE.z, seed);
for (const s of seeds) {
  const l = stock(s), rods = l.filter((p) => p.shape === 'rod'), forks = rods.filter((p) => p.ends.includes('fork') && p.len >= 1.15 && p.len <= 1.35).length, poles = rods.filter((p) => !p.ends.includes('fork') && p.len > 1.6 && p.d0 <= 0.07).length, leaves = l.filter((p) => p.shape === 'bundle').length, edge = l.filter((p) => p.edge).length, cord = l.filter((p) => p.shape === 'cord').reduce((a, p) => a + p.len, 0), far = l.filter((p) => Math.hypot(p.at.pose.p[0] - SITE.x, p.at.pose.p[2] - SITE.z) > SITE.r).length;
  check(`seed ${s}: what was laid can make a frame and a roof`, forks >= 3 && poles >= 2 && leaves === 24 && edge === 2 && cord === 12 && rods.length >= 60 && !far, `${rods.length} rods, forks of 1.15-1.35 m ${forks}, straight over 1.6 m ${poles}, leaves ${leaves}, with an edge ${edge}, cord ${cord} m, too far ${far}`);
}

type Script = (o?: { posts?: 1 | 2; holes?: boolean; pack?: boolean; top?: number }) => Actor & { readonly done: boolean; readonly says: string };
// (looked for on the disk: once it is there, a fault in it must be seen and not be taken for its absence)
const { existsSync } = await import('node:fs'), file = new URL('../src/actors/script.ts', import.meta.url), script = existsSync(file) ? (await import(file.href)).script as Script : null;
check('there is a scripted player', !!script, script ? '' : 'src/actors/script.ts is still to be written');
if (script) {
  /** One go at it: 15 minutes at most, then a minute of waiting, a push by the script, ten seconds more (the script does those itself before `done`). */
  const go = (seed: number, who: Who = 'newcomer', o: Parameters<Script>[0] = {}) => {
    const laid = stock(seed), w = makeWorld(land, hold, { seed, opening: laid }), d = w.enter('a', BODIES[who], at), a = script(o); let off = '', t = 0;
    for (; t < STEPS * 1800 && !a.done; t++) { a.step(d, 1 / STEPS); w.step(sky()); off ||= gap(w.isle); } return { w, a, off, s: t / STEPS, laid, why: a.done ? frameStands(w.isle, land, hold, o.top ?? 0.7) : `not done after ${t / STEPS} s: ${a.says}` };
  };
  for (const s of seeds) { const r = go(s), from = traced(r.w.isle, r.laid); check(`seed ${s}: the frame stands`, !r.why && !r.off && !from && !r.w.isle.book.in.length && !r.w.isle.book.out.length, `${r.s.toFixed(0)} s. ${r.why || r.off || from || r.a.says}`); }
  for (const who of ['dot', 'rakko', 'kame', 'lantern'] as const) { const top = 0.8 * BODIES[who].up, r = go(1, who, { top }); check(`${who}'s numbers: a frame ${top.toFixed(2)} m high stands`, !r.why, `${r.s.toFixed(0)} s. ${r.why} (${r.a.says})`); }
  for (const [what, o] of [['no holes', { holes: false }], ['holes not trodden in', { pack: false }], ['one post only', { posts: 1 }]] as const) { const r = go(1, 'newcomer', o), b = r.w.log().length > 0 && Object.values(r.w.isle.pieces).some((p) => p.fell); check(`${what}: it comes down in still air`, !!r.why && b, r.why || 'it stands'); }
}
end();
