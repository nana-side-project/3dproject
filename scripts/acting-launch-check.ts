// Fitting a piece by hand must not change WHEN it stands: the island's obstacles are built from what is shown (residents.ts
// `launch`, `solids.changing`), so a post shown 1.4 s early sends Dot another way. Lives the same minutes twice, with his new
// body said to be ready and not, and compares the posts near him and where he goes. (Found by an independent reading.)
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/acting-launch-check.ts
process.env.LOOK = '2';
const G = globalThis as any, store = new Map<string, string>(), T0 = Date.parse('2026-10-03T01:00:00Z'); let now = T0; Date.now = () => now;
Object.defineProperty(G, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
const warn = console.warn; console.warn = () => {};   // (no model files here: the bodies stay away, only the flag is set)
const { makeResidents } = await import('../src/robots/residents'), { Solids } = await import('../src/robots/solids'), { mulberry32 } = await import('../src/core/math');
Object.defineProperty(G, 'document', { value: { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }), getElementById: () => null } });
G.window = G;
function live(ready: boolean, seed: number, built: number) {
  store.clear(); now = T0; Math.random = mulberry32(seed);
  const f = () => 2, T: any = { ground: f, floor: f, top: f, landCover: () => ({ can: 0, sand: 1 }), vegH: () => 0, solids: new Solids() };
  const R: any = makeResidents({ id: 'kayama', lat: 24.37, lon: 124.03, f } as any, T, ['a'], ['b']); Math.random = mulberry32(seed * 7 + 1);
  const dot = R.list.find((r: any) => r.id === 'dot'); R.setBrain?.(null); dot.stats.built = built; dot.battery = 1;
  const step = () => { now += 50; R.update(0.05, now, dot.pos.clone().setY(5)); };
  step(); if (!R.acting) throw Error('the acting layer was not made'); R.acting.ready.dot = ready;
  dot.pos.set(dot.sp.home[0], 2, dot.sp.home[1]); dot.holding = 'piece'; dot.task = null;
  const way: string[] = []; let at = -1;
  for (let i = 0; i < 4800 && (at < 0 || i < at + 900); i++) { const b = dot.stats.built; step(); if (at < 0 && dot.stats.built > b) at = i; let posts = 0; T.solids.each(dot.pos.x, dot.pos.z, 6, (o: any) => { if (o.kind === 'post') posts++; }); way.push(`${dot.pos.x.toFixed(4)},${dot.pos.z.toFixed(4)},${dot.task?.kind},${posts}`); }
  return { way, at };
}
live(false, 9, 5);   // (the first island of a process is not like the ones after it)
let bad = 0, solid = 0;
for (const [seed, built] of [[1, 0], [6, 21], [8, 22]]) {
  const a = live(false, seed, built), b = live(true, seed, built), k = a.way.findIndex((x, i) => x !== b.way[i]); if (a.at >= 0 && a.way[a.at].split(',')[3] !== a.way[Math.min(a.way.length - 1, a.at + 40)].split(',')[3]) solid++;
  const ok = a.at >= 0 && k < 0; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'NG  '} piece ${built + 1}, seed ${seed}: ${a.at < 0 ? 'was never fitted' : k < 0 ? 'the same life with the new body' : `parts ${((k - a.at) / 20).toFixed(2)} s after it is fitted: ${a.way[k]} | ${b.way[k]}`}`);
}
if (!solid) { bad++; console.log('NG   no post became solid near him in any of these: the check saw nothing'); }
console.warn = warn; console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
