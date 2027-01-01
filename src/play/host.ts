// The page's side of the trial (?play=1 only; main.ts brings this file in by import() when the island is there). DAY 0: it makes the isle and lets
// its time run, and draws nothing. To come here: the figure and the pieces on the screen, the camera, keys, the isle's own save, the weather on call.
// Whatever makes three.js objects does it inside quietly() (core/quietly.ts): they draw their ids from the residents' chance.
import { makeWorld, hold, opening, STAND_IN, STEPS, MOST } from '../isle';
import type { Door, Sky, World } from '../isle/types';
import { BODIES, type Who } from '../actors/bodies';
import { SITE, GUEST, landOf } from './land';

export interface Host { world: World; door: Door; standIn: typeof STAND_IN; /** right after residents.update */ frame(dt: number): void }
export function makeHost(T: Parameters<typeof landOf>[0], sea: (x: number, z: number) => number, who: Who = 'newcomer'): Host {
  const land = landOf(T, sea), world = makeWorld(land, hold, { seed: 1, opening: opening(land, SITE.x, SITE.z) }), door = world.enter(GUEST, BODIES[who], [SITE.x, 0, SITE.z]);
  const sky: Sky = { rainMmH: 0, windMs: 0, gustMs: 0, from: 0, sun: [0, 1, 0] }; let owed = 0;
  return { world, door, standIn: STAND_IN, frame(dt) { owed += Math.min(dt, MOST); while (owed >= 1 / STEPS) { owed -= 1 / STEPS; world.step(sky); } } };
}
