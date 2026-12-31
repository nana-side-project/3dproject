// Which look the island is drawn with. 1: the look as it has always been; 2: the "diorama" look, stage 1 (light and
// shadow on the land: render/light2.ts, render/land-shadow.ts). The look only: nothing in the world reads it.
//   ?look=2       the residents' island
//   ?look=2all    the natural world's land as well (not yet judged there)
//   ?look=1       the old look, whatever LOOK_DEFAULT is
//   ?skylast=0/1  (LAB) the sky and the deep water drawn first as ever, or last (below)
//   ?film=1       look 2 (live/film.ts)
// Headless scripts have no address bar: they take LOOK=2 from the environment (the 60 s fingerprint with it on).
import { FILM } from '../live/film';

export const LOOK_DEFAULT = '1';

const asked = (() => {
  if (typeof location !== 'undefined') return new URLSearchParams(location.search).get('look');
  return ((globalThis as any).process?.env?.LOOK as string | undefined) || null;
})();
const LOOK = FILM && asked !== '2all' ? '2' : asked === '1' || asked === '2' || asked === '2all' ? asked : LOOK_DEFAULT;

/** The new look is asked for somewhere (so its uniforms, its shadow maps and its finish are made at all). */
export const LOOK2 = LOOK !== '1';
/** The sky and the deep water drawn last of the solid things, only where nothing stands before them: both are worked out
 *  for every pixel they cover, and used to be painted over by the island. The picture is the same. With the new look only. */
export const SKY_LAST = (() => { const m = typeof location !== 'undefined' && /[?&]skylast=([01])\b/.exec(location.search); return m ? m[1] === '1' : LOOK2; })();
/** Whether this sea's land is drawn with it. (The residents and their things are only ever on the island: LOOK2.) */
export const look2For = (loc: { world?: string; land?: unknown }) => LOOK2 && !!loc.land && (loc.world === 'planet' || LOOK === '2all');
