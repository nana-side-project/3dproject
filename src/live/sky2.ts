// ?film=1: the pictures of the island, the sea and the sky (shots.ts), and when they have something to show. Not by the
// clock: by the light. When one comes is the storyteller's, who has to have a join for it. Simplest version: the whole
// island from offshore, sea before it and the horizon behind.
import { smooth, turn } from './cam2';
import type { FilmWorld, Maker, Sky, Stand, V, Wish } from './shots';

/** The whole island is owed once an hour at least; while the light goes down (or comes up), every few minutes. */
const OWED_S = 3000, AGAIN_S = 240;
/** The sun's height (its sine) between which the colour is: from some 25 min before it is down to the end of the afterglow. */
const COLOUR: [number, number] = [-0.16, 0.1];

export function makeSky(f: FilmWorld): Sky {
  const at: Record<string, number> = {}; let began = 0;
  return {
    wishes() {
      const now = f.clockMs(), y = f.sun().y, out: Wish[] = []; began ||= now; const since = (now - (at.isle ?? began)) / 1000, colour = y > COLOUR[0] && y < COLOUR[1];
      if (colour && (at.isle === undefined || since > AGAIN_S)) out.push({ id: 'sky:light', size: 'island', weight: 1, min: 18, max: 40 });
      else if (since > OWED_S) out.push({ id: 'sky:island', size: 'island', weight: Math.min(1, 0.4 + (since - OWED_S) / 1200), min: 14, max: 25 });
      return out;
    },
    shown() { at.isle = f.clockMs(); },
  };
}

/** From offshore: so far that all of it is in the picture, so high that it lies as an island on the sea, the horizon over it. */
const island: Maker = { sizes: ['island'], *find(_s, f) {
  const I = f.isle(), sun = f.sun(), low = 1 - smooth(0.12, 0.4, Math.abs(sun.y)), to = Math.atan2(sun.x, sun.z), W = f.world(), home = f.home(); if (!W) return null;
  const fov = 34, hw = Math.atan(Math.tan(fov * Math.PI / 360) * 16 / 9), d = I.r / Math.sin(hw) * 1.02, q: V = { x: I.x, y: 8, z: I.z }; let best: Stand | null = null;
  for (let n = 0; n < 24; n++) for (const up of [55, 85]) {
    yield; const a = n / 24 * Math.PI * 2, eye = { x: I.x + Math.sin(a) * d, y: up, z: I.z + Math.cos(a) * d }; if (W.h(eye.x, eye.z) > -0.5) continue;
    // (a low sun behind the island, a little to one side; a high one beside the lens. The side they live on)
    const k = Math.abs(turn(a, to)), mine = home ? Math.cos(turn(a, Math.atan2(home.x - I.x, home.z - I.z))) : 0;
    const score = 0.6 + 0.3 * low * (1 - Math.abs(k - 2.6) / 2.6) + 0.2 * (1 - low) * (1 - Math.abs(k - 1.1) / 2) + 0.15 * mine;
    if (!best || score > best.score) best = { eye, fov, score, at: [0, -0.12], aim: () => q, ok: () => true };
  }
  return best;
} };
export const SKY: readonly Maker[] = [island];
