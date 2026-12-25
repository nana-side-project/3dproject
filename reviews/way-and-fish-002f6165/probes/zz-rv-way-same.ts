import { performance } from 'node:perf_hooks';
import { R, step, mulberry32 } from './zz-rv-way-setup';
import * as A from '../src/robots/path';
const M: any = await import('../../main/src/robots/path' as any);
step(1);
const G = R.pierHost.G, rnd = mulberry32(99);
const at = () => { for (;;) { const x = -600 + rnd() * 1200, z = -600 + rnd() * 1200; if (G(x, z) > 0.2) return [x, z]; } };
const memo = (r: number, edge: boolean) => { const m = new Map<string, number>(); return (x: number, z: number) => { const k = x + ',' + z; let c = m.get(k); if (c === undefined) { const g = G(x, z); c = edge && g < 0.3 ? (g < 0.2 ? Infinity : 6) : R.walkCost(x, z); if (isFinite(c!) && R.solids.hit(x, z, { r, h: 1, foot: 0, lift: 0.1 } as any, g)) c = Infinity; m.set(k, c!); } return c!; }; };
let n = 0, none = 0, diff = 0, wideOnly = 0, tA = 0, tM = 0, gridOnly = 0, nU = 0; const ex: any[] = [], t0 = performance.now(), buck = [0, 0, 0, 0];
while (performance.now() - t0 < 95e3) {
  const [x, z] = at(); let [tx, tz] = at(); if (rnd() < 0.5) { const a = rnd() * 6.28, d = 3 + rnd() * 80; tx = x + Math.cos(a) * d; tz = z + Math.sin(a) * d; if (G(tx, tz) < 0.2) continue; }
  const r = 0.25 + rnd() * 0.5, d = Math.hypot(tx - x, tz - z); buck[d < 20 ? 0 : d < 160 ? 1 : d < 640 ? 2 : 3]++;
  const run = (c: any, w: boolean) => { let t = performance.now(); const m = M.findPath(x, z, tx, tz, c, w); tM += performance.now() - t; t = performance.now(); const a = A.findPath(x, z, tx, tz, c, w); tA += performance.now() - t; n++; if (!a) none++; if (JSON.stringify(a) !== JSON.stringify(m)) { diff++; } return a; };
  const u = run(memo(r, false), false) ?? run(memo(r, true), false); nU++;
  if (!u) { const w = d > 20 ? run(memo(r, true), true) : null; if (w) { wideOnly++; if (ex.length < 12) ex.push([x, z, tx, tz].map((v) => +v.toFixed(2)).concat(+d.toFixed(0))); } else if (d < 640) { const s = A.searchAll(x, z, tx, tz, A.otherGrids(memo(r, true))); s.step(Infinity); if (s.way) gridOnly++; } }
}
console.log({ pairs: nU, buck, searches: n, none, diff, wideOnly, gridOnly, msMain: Math.round(tM), msNew: Math.round(tA) }); console.log(JSON.stringify(ex)); process.exit(0);
