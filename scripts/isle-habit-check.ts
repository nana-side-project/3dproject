// The habit (src/actors/habit.ts) on the real land, in the newcomer's row, ten layings out of the same beach. While it builds the wind of a shower blows
// without rain; then three minutes of rain with it. Asked (trial.md): on nine of ten it lies under a roof that lets through less than a tenth of the
// rain. (The habit's slope and height were chosen on these ten: on twelve others, 11 to 22, four let through under a tenth, eight under a fifth and
// the worst half. So this tells when it gets worse, not how good it is.) Also: the book balances, and its log lived by another under another name gives the same world.
import { BODIES } from '../src/actors/bodies';
import { habit } from '../src/actors/habit';
import { played } from '../src/actors/log';
import { hold, makeWorld, opening, STEPS } from '../src/isle';
import type { V3 } from '../src/isle/types';
import { check, end, gap } from './isle-kit';
import { realLand } from './isle-land';

const { land } = await realLand(), X = -111, Z = -332, from = 4.2, wind = { rainMmH: 0, windMs: 5, gustMs: 9.8, from, sun: [0, 1, 0] as V3 }, rain = { ...wind, rainMmH: 5 }, DT = 1 / STEPS, spec = BODIES.newcomer, at: V3 = [X, land.h(X, Z), Z];
let dry = 0, same = true, book = ''; const told: string[] = [];
for (let seed = 1; seed <= 10; seed++) {
  const make = () => makeWorld(land, hold, { seed, opening: opening(land, X, Z, seed) }), w = make(), d = w.enter('a', spec, at), a = habit({ wind: () => from }); let t = 0; for (; t < STEPS * 7200 && !a.done; t++) { a.step(d, DT); w.step(wind); }
  const built = t; for (let k = 0; k < 180 * STEPS; k++) { a.step(d, DT); w.step(rain); } book ||= gap(w.isle);
  // thirty points of the lying body, each asked by itself: the isle's own number for a body goes by fifths, too rough for a tenth
  const b = w.isle.bodies.a, roof = Object.values(w.isle.pieces).filter((x) => x.at.on === 'work'), l: number[] = []; for (const i of [-0.7, 0, 0.7]) for (const j of [-0.42, -0.2, 0, 0.2, 0.42]) for (const y of [0.35, 0.95]) l.push(hold.felt([b.p[0] + Math.sin(b.head) * j * spec.long + Math.cos(b.head) * i * spec.r, b.p[1] + y * spec.low, b.p[2] + Math.cos(b.head) * j * spec.long - Math.sin(b.head) * i * spec.r], [0.01, 0.005, 0.01], roof, land, { ...rain, windMs: 3, gustMs: 5.9 }).rain);
  const share = l.reduce((p, c) => p + c, 0) / l.length; if (b.lies && a.made && share < 0.1) dry++; told.push(`${seed}: ${share.toFixed(2)} (${Math.round(built / STEPS / 60)} min, ${a.falls} down)`);
  if (seed === 1) { const u = make(), e = u.enter('zz', spec, at), p = played(w.log(), 'a'); while (u.isle.tick < w.isle.tick) { p.step(e, DT); u.step(u.isle.tick < built ? wind : rain); } same = u.save().replaceAll('"zz"', '"a"').replaceAll('hand:zz"', 'hand:a"') === w.save(); }
}
check('under a tenth of the rain on nine of ten', dry >= 9, `${dry}; share by seed ${told.join(', ')}`); check('the book balances', !book, book); check('its log lived by another: the same world', same); end();
