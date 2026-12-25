import { performance } from 'node:perf_hooks';
import { R, step, S0 } from './zz-rv-way-setup';
step(1);
const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G, dot = by('dot'), lan = by('lantern');
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; };
const P = [[72, -120], [52, -125]];
for (const [label, still, dt] of [['lantern standing', true, 0.05], ['lantern walking', false, 0.05]] as [string, boolean, number][]) {
  hour(17); reset(dot, -58.8, -165.6); reset(lan, P[0][0], P[0][1]);
  const t: any = dot.task = { kind: 'ask', x: lan.pos.x, z: lan.pos.z, act: 'look', dur: 3, t: 0, arrived: false, data: { to: 'lantern', what: 'wood' } };
  let begun = 0, was: any, long = 0, msAll = 0, worst = 0, k = 0, look = 0, leg = 1, walked = 0; const w0 = performance.now();
  let longest = 0, run = 0;
  for (; k < 7000 && dot.task === t && !t.arrived && performance.now() - w0 < 50e3; k++) {
    for (const r of R.list) if (r !== dot && (r !== lan || still)) r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true };
    if (!still && (lan.task?.kind !== 'survey' || lan.task.arrived)) { leg = 1 - leg; lan.task = { kind: 'survey', x: P[leg][0], z: P[leg][1], act: 'look', dur: 5, t: 0, arrived: false }; }
    const lx = lan.pos.x, lz = lan.pos.z, q = performance.now(); step(dt); const ms = performance.now() - q; walked += Math.hypot(lan.pos.x - lx, lan.pos.z - lz); msAll += ms; worst = Math.max(worst, ms); if (ms > 100) long++;
    const s = dot.mo.search; if (s && s !== was) begun++; was = s; if (dot.went === 'looking') { look++; run++; longest = Math.max(longest, run); } else run = 0;
  }
  console.log(label, 'dt', dt, `world ${(k * dt).toFixed(1)} s`, 'task', dot.task === t ? (t.arrived ? 'arrived' : 'still on') : 'given up', 'went', dot.went, 'moved', Math.hypot(dot.pos.x + 58.8, dot.pos.z + 165.6).toFixed(1), 'looking frames', look, 'longest', (longest * dt).toFixed(1) + 's', 'searches begun', begun, 'frames>100ms', long, 'worst', worst.toFixed(0), 'mean', (msAll / k).toFixed(1), 'lantern walked', walked.toFixed(1));
}
process.exit(0);
