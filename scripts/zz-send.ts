import * as M from './zz-map'; const { R, G } = M as any; import * as THREE from 'three';
let sim = Date.parse('2026-11-12T08:00:00+09:00') + 5000; Date.now = () => sim; const cam = new THREE.Vector3(0, 50, 0);
const DT = +(process.env.DT ?? 0.25);
function send(who: string, x: number, z: number, tx: number, tz: number, o: any = {}) {
  { const d = new Date(sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (who === 'lantern' ? 13 : 2) * 3.6e6; while (t < sim) t += 86400e3; sim = t; }
  const r = R.list.find((q: any) => q.id === who);
  for (const q of R.list) { q.talk = q.resume = undefined; q.battery = 1; q.hunger = q.sleepy = 0.1; if (q !== r) { q.pos.set(q.sp.home[0], G(...(q.sp.home as [number, number])), q.sp.home[1]); q.path = q.goal = undefined; q.task = { kind: 'wander', x: q.pos.x, z: q.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; } }
  r.pos.set(x, G(x, z), z); r.path = r.goal = r.went = undefined; r.blocked = r.under = r.head = 0; r.wet = G(x, z) < 0.05; r.holding = o.holding ?? ''; r.mo.noWay = []; r.mo.bad = []; r.mo.lastPlan = r.mo.search = undefined;
  const t: any = r.task = { kind: 'wander', x: tx, z: tz, act: 'look', dur: 50, t: 0, arrived: false, wet: !!o.wet };
  let s = 0, looking = 0;
  while (s < 1700 && r.task === t && !t.arrived) { s += DT; sim += DT * 1000; r.hunger = r.sleepy = 0.1; r.battery = 1; R.update(DT, sim, cam); if (r.went === 'looking') looking += DT; if (o.short && r.path) break; }
  r.holding = ''; return `${who} (${x},${z})->(${tx.toFixed(1)},${tz.toFixed(1)}): ${t.arrived ? 'there' : r.task !== t ? 'gave up ' + r.went : r.path ? 'way found' : 'on its way'} ${s.toFixed(0)}s looking ${looking.toFixed(1)} at ${r.pos.x.toFixed(1)},${r.pos.z.toFixed(1)}`;
}
const home = (id: string) => R.list.find((q: any) => q.id === id).sp.home;

const P = R.places().pit, seat = (i: number): [number, number] => { const a = i / 4 * 6.28 + 0.6; return [P.x + Math.cos(a) * 1.7, P.z + Math.sin(a) * 1.7]; };
const ids = R.list.map((r: any) => r.id); console.log('pit', P.x, P.z, ids);
console.log(send('rakko', -89.03358911877605, -186.6050022460731, -117 + 2.15, -289, { holding: 'shell' }));
for (const [dx, dz] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) console.log(send('kame', 360 + dx, 84 + dz, ...seat(ids.indexOf('kame'))));
for (const [dx, dz] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) { console.log(send('lantern', 202 + dx, -599 + dz, ...seat(ids.indexOf('lantern')))); console.log(send('lantern', 202 + dx, -599 + dz, ...(home('lantern') as [number, number]))); }
process.exit(0);
