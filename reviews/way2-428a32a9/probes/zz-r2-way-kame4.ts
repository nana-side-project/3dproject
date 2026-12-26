import './node-land';
import { R, step, S0, mulberry32 } from './zz-rv-way-setup';
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame'), DT = +(process.env.DT ?? 0.05), N = +(process.env.N ?? 40), LIM = 200, rnd = mulberry32(5), w0 = Date.now;
S0.sim = Date.parse(process.env.AT ?? '2026-11-13T11:18:00+09:00'); step(1); const T0 = performance.now(); let n = 0, stood = 0;
const S = process.env.FAR ? null : [[268, 42], [267.6, 42], [268.4, 41.9]];
while (n < N && performance.now() - T0 < 105e3) {
  let tx = 0, tz = 0; for (;;) { tx = 333 + (rnd() * 2 - 1) * 130; tz = 66 + (rnd() * 2 - 1) * 90; const g = G(tx, tz); if (g > 0.35 && g < 1.4) break; }
  let x = 0, z = 0; if (S) [x, z] = S[n % 3]; else for (;;) { x = 333 + (rnd() * 2 - 1) * 110; z = 66 + (rnd() * 2 - 1) * 70; const g = G(x, z); if (g > 0.3 && g < 1.4 && !R.solids.hit(x, z, { r: 0.6, y0: 0, y1: 1, step: 0.1 }, g)) break; }
  n++; const r = K; r.pos.set(x, G(x, z), z); r.talk = r.resume = r.path = r.goal = r.went = undefined; r.blocked = 0; r.wet = false; r.battery = 1; r.hunger = 0.1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = K.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false };
  let s = 0, px = x, pz = z, last = 0; for (; s < LIM && K.task === t && !t.arrived; s += DT) { step(DT); if (Math.hypot(K.pos.x - px, K.pos.z - pz) > 1.5) { px = K.pos.x; pz = K.pos.z; last = s; } if (s - last > 60) break; }
  if (s - last > 60) { stood++; const h: any[] = []; R.solids.each(K.pos.x, K.pos.z, 2, (o: any) => { const d = Math.hypot(o.x - K.pos.x, o.z - K.pos.z) - o.r; if (d < 0.75) h.push(`${o.kind}@${d.toFixed(2)}`); }); console.log(`STAND from ${x.toFixed(1)},${z.toFixed(1)} -> ${tx.toFixed(1)},${tz.toFixed(1)} (g ${G(tx, tz).toFixed(2)}) at ${K.pos.x.toFixed(2)},${K.pos.z.toFixed(2)} g ${G(K.pos.x, K.pos.z).toFixed(2)} went ${K.went} blk ${K.blocked.toFixed(1)} path ${JSON.stringify(K.path?.pts.slice(0, 2).map((p: any) => p.map((v: number) => +v.toFixed(1))))} near ${[...new Set(h)].slice(0, 5)}`); }
}
console.log(`${stood} of ${n} stood over a minute (${((performance.now() - T0) / 1000).toFixed(0)} s)`); process.exit(0);
