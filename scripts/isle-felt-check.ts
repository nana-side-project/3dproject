// What keeps off rain and wind (world-build.md 5.4): a lean-to of ribs and leaves over a lying body, mouth to the east. The wind on its back: nearly
// nothing gets in, and the ground stays dry under it. The wind into its mouth: much does. And no label counts, only where the pieces are.
import { hold } from '../src/isle';
import type { Piece, Pose, V3 } from '../src/isle/types';
import { check, end, flat, rod, sky, turn } from './isle-kit';

const land = flat();
/** Two courses of leaves, half over each other, on a slope of 45 degrees rising to the east from (0, 0): 1.4 m to the north and south. */
function leanTo(stuff = 'pandan-leaf'): Piece[] {
  const s = Math.SQRT1_2, out: Piece[] = [], q: Pose['q'] = [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)];   // (its own x up the slope)
  for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) { const u = 0.25 + i * 0.3, p: V3 = [u * s, u * s + 0.03, -0.7 + k * 0.25]; out.push({ ...rod(`l${i}${k}`, [0, 0, 0], [0.6, 0, 0], 0.05), stuff, shape: 'bundle', d0: 0.5, d1: 0.04, mg: 1e6, at: { on: 'work', pose: { p, q } } }); }
  return out;
}
const up = turn([0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)], [1, 0, 0]); check('(the slope rises to the east)', up[0] > 0.7 && up[1] > 0.7);
const at: V3 = [0.7, 0, 0], size: V3 = [0.4, 0.25, 1.1], WEST = -Math.PI / 2, EAST = Math.PI / 2;   // (where the wind is from, as a heading: 0 is +z)
const f = (from: number, pieces = leanTo(), wind = 6) => hold.felt(at, size, pieces, land, sky(wind, from, 5)), dry = (r: ReturnType<typeof f>) => r.dry.filter(Boolean).length / 64;
const bare = f(WEST, []), back = f(WEST), mouth = f(EAST), still = f(WEST, leanTo(), 0);
const say = (r: ReturnType<typeof f>) => `rain ${r.rain}, wind ${r.wind}, dry ${(dry(r) * 100).toFixed(0)} %`;
check('in the open: all the rain, all the wind, nothing dry', bare.rain === 1 && bare.wind === 1 && dry(bare) === 0, say(bare));
check('wind on its back: hardly any rain, little wind, the ground dry', back.rain <= 0.2 && back.wind <= 0.4 && dry(back) >= 0.8, say(back));
check('wind into its mouth: much rain and wind', mouth.rain >= 0.4 && mouth.wind >= 0.6, say(mouth)); check('still air: dry under it', still.rain <= 0.2, say(still));
check('called a roof it is the same: where it is counts, not what it is called', JSON.stringify(f(WEST, leanTo().map((p) => ({ ...p, id: `zz${p.id}`, from: 'roof' })))) === JSON.stringify(back));
{ const few = leanTo().filter((_, i) => i % 3 === 0), g = f(WEST, few); check('a third of the leaves keeps off less', g.rain > back.rain && g.rain < 1, say(g)); }
check('64 points under it, each answer between 0 and 1', back.dry.length === 64 && [back, mouth, still].every((r) => [r.rain, r.wind, r.sun].every((v) => v >= 0 && v <= 1)));
end();
