// Which look the island is drawn with. 1: the look as it has always been; 2: the "diorama" look, stage 1 (light and
// shadow on the land: render/light2.ts, render/land-shadow.ts). The look only: nothing in the world reads it.
//   ?look=2       the residents' island
//   ?look=2all    the natural world's land as well (not yet judged there)
//   ?look=1       the old look, whatever LOOK_DEFAULT is
// Headless scripts have no address bar: they take LOOK=2 from the environment (the 60 s fingerprint with it on).
export const LOOK_DEFAULT = '1';

const asked = (() => {
  if (typeof location !== 'undefined') return new URLSearchParams(location.search).get('look');
  return ((globalThis as any).process?.env?.LOOK as string | undefined) || null;
})();
const LOOK = asked === '1' || asked === '2' || asked === '2all' ? asked : LOOK_DEFAULT;

/** The new look is asked for somewhere (so its uniforms, its shadow maps and its finish are made at all). */
export const LOOK2 = LOOK !== '1';
/** Whether this sea's land is drawn with it. (The residents and their things are only ever on the island: LOOK2.) */
export const look2For = (loc: { world?: string; land?: unknown }) => LOOK2 && !!loc.land && (loc.world === 'planet' || LOOK === '2all');
