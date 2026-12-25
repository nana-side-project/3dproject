// Headless check (the picture's finish and the residents' chance; science on #221, 12/25). three.js draws an id from
// Math.random for each thing it makes, and the residents draw theirs from the same: the finish's pictures made anew when
// the window changes size, or the tier, gave the residents other days (48 to 96 draws a time, the size the same or not).
//  1 a change of size or of tier, between every two tiers, draws nothing from Math.random
//  2 the glow's chain is the one kept, each picture half the one before it, as many as the tier asks for; and the scene's
//    picture as finely sampled as it asks
//  3 quietly: what it runs draws elsewhere, and Math.random is put back even when it throws
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/quiet-finish-check.ts
import { Post } from '../src/render/post';
import { TIERS, TIER_ORDER } from '../src/quality';
import { quietly } from '../src/core/quietly';

let bad = 0;
const want = (what: string, ok: boolean, got: unknown = '') => { if (!ok) bad++; console.log(`${what}: ${got} ${ok ? 'ok' : 'FAIL'}`); };
let n = 0; const real = Math.random, counted = () => { n++; return real(); }; Math.random = counted;
const draws = (f: () => void) => { const a = n; f(); return n - a; };

let sized = 0, tiered = 0, kept = true, shape = true, why = '';
for (const a of TIER_ORDER) for (const b of TIER_ORDER) {
  const p: any = new Post(TIERS[a]);
  sized += draws(() => p.setSize(1280, 720)) + draws(() => p.setSize(1280, 720)); const first = p.mips[0];
  sized += draws(() => p.setSize(901, 1600)); kept &&= p.mips[0] === first;
  tiered += draws(() => p.setTier(TIERS[b])) + draws(() => p.setSize(1000, 563));
  let w = 1000, h = 563; const right = p.mips.length === TIERS[b].bloom && p.main.width === 1000 && p.main.samples === Math.min(TIERS[b].msaa ?? 0, 4)
    && p.mips.every((m: any) => { w = Math.ceil(w / 2); h = Math.ceil(h / 2); return m.width === w && m.height === h; });
  if (!right) { shape = false; why += ` ${a}->${b}`; }
}
want('1 a change of size draws nothing', sized === 0, `${sized} draws`);
want('1 a change of tier draws nothing', tiered === 0, `${tiered} draws`);
want('2 the glow\'s chain kept through a change of size', kept);
want('2 each tier\'s pictures as it asks', shape, why);
let threw = false; const inside = draws(() => { try { quietly(() => { Math.random(); throw Error('x'); }); } catch { threw = true; } });
want('3 quietly: drawn elsewhere, put back though it throws', threw && inside === 0 && Math.random === counted, `${inside} draws`);
console.log(bad ? `\n${bad} FAILED` : '\nall ok');
process.exit(bad ? 1 : 0);
