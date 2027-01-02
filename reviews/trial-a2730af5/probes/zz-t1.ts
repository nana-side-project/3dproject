import { writeFileSync } from 'node:fs';
import { BODIES } from '../src/actors/bodies'; import { habit } from '../src/actors/habit'; import { hold, makeWorld, opening, STEPS } from '../src/isle'; import { LIMITS } from '../src/isle/hold'; import type { V3 } from '../src/isle/types'; import { realLand } from './isle-land';
const over = JSON.parse(process.env.LIM ?? '{}'), L: any = LIMITS; for (const k in over) if (typeof over[k] === 'object') Object.assign(L[k], over[k]); else L[k] = over[k];
const { land } = await realLand(), X = -111, Z = -332, from = 4.2, wind = { rainMmH: 0, windMs: 5, gustMs: Number(process.env.GU ?? 9.8), from, sun: [0, 1, 0] as V3 }, spec = BODIES.newcomer, at: V3 = [X, land.h(X, Z), Z];
for (const seed of process.env.SEEDS!.split(',').map(Number)) {
  const w = makeWorld(land, hold, { seed, opening: opening(land, X, Z, seed) }), d = w.enter('a', spec, at), a = habit({ wind: () => from }); let t = 0; for (; t < STEPS * 7200 && !a.done; t++) { a.step(d, 1 / STEPS); w.step(wind); } for (let k = 0; k < 40; k++) { a.step(d, 1 / STEPS); w.step(wind); }
  const P = Object.values(w.isle.pieces).filter((x) => x.at.on === 'work' && x.shape !== 'cord'), ids = new Set(P.map((x) => x.id)), J = Object.values(w.isle.joints).filter((j) => ids.has(j.a) || ids.has(j.b));
  console.log(process.env.TAG, seed, `made ${a.made} says ${a.says} ${Math.round(t / STEPS / 60)} min, ${a.falls} falls, rods ${P.filter((x) => x.shape === 'rod').length} leaves ${P.filter((x) => x.shape === 'bundle').length} holes ${J.filter((j) => j.kind === 'earth' && j.tight > .5).map((j) => j.deep).join('/')}`);
  writeFileSync(`../out/t1-${process.env.TAG}-${seed}.json`, JSON.stringify({ P, J, from })); }
process.exit(0);
