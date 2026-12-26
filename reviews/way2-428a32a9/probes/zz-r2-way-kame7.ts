import './node-land';
import { R, step, S0, mulberry32 } from './zz-rv-way-setup';
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame'), DT = 0.05, rnd = mulberry32(7);
S0.sim = Date.parse('2026-11-13T11:18:00+09:00'); step(1); const T0 = performance.now(); let n = 0, stood = 0; const reg = R.solids;
const tg: any[] = [[62, -150], [66, -148], [70, -160], [61, -152], [72, -120], [90, -100], [150, -60], [200, -40], [208, 2], [230, 10], [250, 25], [262, 33], [280, 35], [420, 110], [240, -80], [300, -50], [272, 40], [270.5, 41.5], [274, 42]];
for (const [tx, tz] of tg) for (const [x, z] of [[268, 42], [267.3, 41.8], [265, 40], [263, 38.5], [269, 42.5]]) {
  if (performance.now() - T0 > 95e3) break; n++; const r = K; r.pos.set(x, G(x, z), z); r.talk = r.resume = r.path = r.goal = r.went = undefined; r.blocked = 0; r.wet = false; r.hunger = 0.1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = K.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false };
  let s = 0, px = x, pz = z, last = 0, ch = 0, was: any; for (; s < 130 && K.task === t && !t.arrived; s += DT) { step(DT); if (was !== K.path) ch++; was = K.path; if (Math.hypot(K.pos.x - px, K.pos.z - pz) > 1.5) { px = K.pos.x; pz = K.pos.z; last = s; } if (s - last > 60) break; if (Math.hypot(K.pos.x - x, K.pos.z - z) > 25) break; }
  if (s - last > 60 || K.task !== t) { stood++; const h = new Map<string, number>(); reg.each(K.pos.x, K.pos.z, 2, (o: any) => { const d = Math.hypot(o.x - K.pos.x, o.z - K.pos.z) - o.r; if (d < 0.75) h.set(o.kind, Math.min(h.get(o.kind) ?? 9, d)); }); console.log(`${K.task !== t ? 'GAVE UP ' + K.went : 'STAND'} from ${x},${z} -> ${tx},${tz} (g ${G(tx, tz).toFixed(2)}) at ${K.pos.x.toFixed(2)},${K.pos.z.toFixed(2)} g ${G(K.pos.x, K.pos.z).toFixed(2)} changes ${ch} path ${JSON.stringify(K.path?.pts.slice(0, 2).map((p: any) => p.map((v: number) => +v.toFixed(1))))} near ${JSON.stringify([...h])}`); }
}
console.log(stood, 'of', n); process.exit(0);
