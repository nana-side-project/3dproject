import './node-land';
import { R, step, S0 } from './zz-rv-way-setup';
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame'); console.log('home', K.sp.home, 'deps', Object.keys(R).filter((k) => /sea|tide|Host/.test(k)).join());
const DT = +(process.env.DT ?? 0.05), LIM = +(process.env.LIM ?? 240);
S0.sim = Date.parse(process.env.AT ?? '2026-11-13T11:18:00+09:00'); step(1);
console.log('ground2', [258,259,260,261,262,263,264,265].map((x) => x + ':' + [30,31,32,33,34,35,36,37].map((z) => G(x, z).toFixed(2)).join(' ')).join('\n'));console.log('ground', [262,264,266,268,270,272,274].map((x) => x + ':' + [36,38,40,42,44,46,48].map((z) => G(x, z).toFixed(2)).join(' ')).join('\n'));
const hist: any = {};
for (const [tx, tz, wet] of [[230, 10, 0]] as any[]) for (const [x, z] of [[268, 42]]) {
  K.pos.set(x, G(x, z), z); K.talk = K.resume = K.path = K.goal = K.went = undefined; K.blocked = 0; K.wet = false; K.battery = 1; K.hunger = 0.1; K.sleepy = 0.1; K.mo.noWay = []; K.mo.lastPlan = K.mo.search = undefined;
  globalThis.TK = 0 as any; const t: any = K.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false, wet: !!wet };
  let s = 0, px = x, pz = z, paths = 0, was: any, last = 0, longest = 0, lp = [x, z]; const tr: string[] = [];
  for (; s < LIM && K.task === t && !t.arrived; s += DT) { step(DT); if (!!K.path !== !!was) paths++; was = K.path; if (Math.hypot(K.pos.x - px, K.pos.z - pz) > 1.5) { px = K.pos.x; pz = K.pos.z; last = s; lp = [px, pz]; } longest = Math.max(longest, s - last); if (process.env.TR && s > +process.env.TR && tr.length < 45 && (Math.round(s/DT)%20===0 || (globalThis as any).PP !== K.path) && (((globalThis as any).PP = K.path), true)) tr.push(`${s.toFixed(2)} ${K.pos.x.toFixed(3)},${K.pos.z.toFixed(3)} g ${G(K.pos.x, K.pos.z).toFixed(3)} wet ${K.wet} path ${K.path?.pts.length} ${K.path?.pts.slice(0,3).map((p: any) => p.map((v: number) => v.toFixed(1)).join('/')).join(' ')} age ${K.path?.age?.toFixed(1)}} head ${K.head.toFixed(2)} went ${K.went} blk ${K.blocked.toFixed(1)}`); }
  console.log(`(${x},${z}) -> (${tx},${tz}) g ${G(tx, tz).toFixed(2)} wet ${wet}: ${K.task !== t ? 'given up ' + K.went : t.arrived ? 'arrived' : 'on'} ${s.toFixed(0)} s; stood longest ${longest.toFixed(0)} s, at ${K.pos.x.toFixed(1)},${K.pos.z.toFixed(1)} g ${G(K.pos.x, K.pos.z).toFixed(2)}; path on/off ${paths}`); if (tr.length && longest > 60) { console.log(tr.join('\n')); process.exit(); }
}
process.exit(0);
