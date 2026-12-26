import './node-land';
import { R, step, S0, mulberry32 } from './zz-rv-way-setup';
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame'), DT = 0.05, rnd = mulberry32(+(process.env.S ?? 3));
S0.sim = Date.parse(process.env.AT ?? '2026-11-13T11:18:00+09:00'); step(1); const T0 = performance.now(); let n = 0, stood = 0, wall = 0;
for (let i=0;i<9;i++) console.log((40+i*0.5).toFixed(1), Array.from({length:12},(_,k)=>G(265.5+k*0.5,40+i*0.5).toFixed(2)).join(' '));
while (performance.now() - T0 < 80e3) { n++;
  let tx = 0, tz = 0; const wet = rnd() < 0.4; for (;;) { const far = rnd() < 0.5 ? 60 : 8; tx = 268 + (rnd() * 2 - 1) * far; tz = 42 + (rnd() * 2 - 1) * far; const g = G(tx, tz); if (wet ? g < 1.4 : g > 0.1 && g < 1.8) break; }
  const x = 268 + rnd() * 2.4 - 1.2, z = 42 + rnd() * 2.4 - 1.2; const r = K; r.pos.set(x, G(x, z), z); r.talk = r.resume = r.path = r.goal = r.went = undefined; r.blocked = 0; r.wet = rnd()<0.3; r.hunger = 0.1; r.sleepy = 0.1; r.head = rnd() * 6.28; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = K.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false, wet };
  let s = 0, ch = 0, was: any, w: any, wf = 0; for (; s < 90 && K.task === t && !t.arrived; s += DT) { step(DT); if (!was !== !K.path) ch++; was = K.path; if (w !== K.wet) wf++; w = K.wet; if (Math.hypot(K.pos.x - x, K.pos.z - z) > 3) break; }
  if (s >= 90) { stood++; const h: any = {}; R.solids.each(K.pos.x, K.pos.z, 2, (o: any) => { const d = Math.hypot(o.x - K.pos.x, o.z - K.pos.z) - o.r; h[o.kind] = +Math.min(h[o.kind] ?? 9, d).toFixed(2); }); if (stood < 25) console.log(`STAND ${x.toFixed(1)},${z.toFixed(1)} -> ${tx.toFixed(1)},${tz.toFixed(1)} g ${G(tx, tz).toFixed(2)} wetTask ${wet} at ${K.pos.x.toFixed(2)},${K.pos.z.toFixed(2)} g ${G(K.pos.x, K.pos.z).toFixed(3)} on/off ${ch} wet ${K.wet} flips ${wf} went ${K.went} blk ${K.blocked.toFixed(1)} goal ${K.goal && [K.goal.x.toFixed(1),K.goal.z.toFixed(1)]} path ${JSON.stringify(K.path?.pts.slice(0,2))} ${JSON.stringify(h)}`); }
}
console.log(stood, 'of', n); process.exit(0);
