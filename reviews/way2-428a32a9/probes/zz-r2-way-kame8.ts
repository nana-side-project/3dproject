import './node-land';
import { R, step, S0 } from './zz-rv-way-setup';
const { seaLevel } = await import('../src/time/sea-level').catch(() => import('../src/world/sea-level' as any)) as any; const { DOTWORLD } = await import('../src/data/locations');
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame'), DT = 0.05, T0 = performance.now(); let n = 0, stood = 0;
for (const hr of [0, 3, 6, 9]) { S0.sim = Date.parse('2026-11-13T11:18:00+09:00') + hr * 3.6e6; step(1); let sea = NaN; try { sea = seaLevel(S0.sim, DOTWORLD); } catch {} let k0 = 0, n0 = 0;
for (const [tx, tz, wet] of [[373, 93], [300, 30], [230, 10], [70, -160], [290, 40], [280, 35], [272, 40], [258, 103, 1], [320, 60, 1], [66, -148]] as any[]) for (const [x, z] of [[268, 42], [267, 42.5], [268.5, 43], [269, 44], [266, 41.5], [270, 43.3]]) {
  if (performance.now() - T0 > 100e3) break; n++; n0++; const r = K; r.pos.set(x, G(x, z), z); r.talk = r.resume = r.path = r.goal = r.went = undefined; r.blocked = 0; r.wet = false; r.hunger = 0.1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = K.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false, wet: !!wet };
  let s = 0, px = x, pz = z, last = 0, ch = 0, was: any, wetF = 0, w: any; for (; s < 90 && K.task === t && !t.arrived; s += DT) { step(DT); if (!was !== !K.path) ch++; was = K.path; if (w !== K.wet) wetF++; w = K.wet; if (Math.hypot(K.pos.x - px, K.pos.z - pz) > 1.5) { px = K.pos.x; pz = K.pos.z; last = s; } if (s - last > 40) break; if (Math.hypot(K.pos.x - x, K.pos.z - z) > 5) break; }
  if (s - last > 40 || (K.task !== t && s > 1)) { stood++; k0++; if (k0 < 9) console.log(`+${hr}h ${K.task !== t ? 'GAVE UP ' + K.went : 'STAND'} from ${x},${z} -> ${tx},${tz} wet ${wet ?? 0} at ${K.pos.x.toFixed(2)},${K.pos.z.toFixed(2)} g ${G(K.pos.x, K.pos.z).toFixed(2)} path on/off ${ch} wet flips ${wetF} went ${K.went} blk ${K.blocked.toFixed(1)} path ${JSON.stringify(K.path?.pts.slice(0, 2))}`); }
} console.log(`+${hr}h sea ${sea.toFixed(2)}: ${k0} of ${n0}`); }
process.exit(0);
