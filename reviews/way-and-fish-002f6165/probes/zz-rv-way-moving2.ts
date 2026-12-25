import { performance } from 'node:perf_hooks';
import { R, step, S0 } from './zz-rv-way-setup';
step(1);
const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G;
const rocks: any[] = []; R.solids.changing(() => rocks);
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; r.blocked = 0; };
const P = [[72, -120], [52, -125]];
// asker, walker, asker's start, walled round the asker's start (radius) or not, seconds per frame
for (const [label, a, w, s, wall, dt] of [['natural spot, Lantern asks Dot', 'lantern', 'dot', [-58.8, -165.6], 0, 0.05], ['natural spot, 60 fps', 'lantern', 'dot', [-58.8, -165.6], 0, 1 / 60], ['Dot walled round, Lantern asks', 'lantern', 'dot', [-91.51, -207.26], 1, 0.05]] as any[]) {
  hour(17); const A = by(a), W = by(w); reset(A, s[0], s[1]); reset(W, P[0][0], P[0][1]); rocks.length = 0;
  if (wall) for (let q = 0; q < 6.28; q += 0.5 / 16) rocks.push({ kind: 'rock', x: 62 + Math.cos(q) * 16, z: -122.5 + Math.sin(q) * 16, r: 0.45, y0: -5, y1: 30 });
  const t: any = A.task = { kind: 'ask', x: W.pos.x, z: W.pos.z, act: 'look', dur: 3, t: 0, arrived: false, data: { to: w, what: 'wood' } };
  let begun = 0, was: any, long = 0, msAll = 0, worst = 0, k = 0, look = 0, leg = 1, walked = 0, longest = 0, run = 0; const w0 = performance.now();
  for (; k * dt < 310 && A.task === t && !t.arrived && performance.now() - w0 < 40e3; k++) {
    for (const r of R.list) if (r !== A && r !== W) r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true };
    if (W.task?.kind !== 'survey' || W.task.arrived) { leg = 1 - leg; W.task = { kind: 'survey', x: P[leg][0], z: P[leg][1], act: 'look', dur: 5, t: 0, arrived: false }; }
    const lx = W.pos.x, lz = W.pos.z, q = performance.now(); step(dt); const ms = performance.now() - q; walked += Math.hypot(W.pos.x - lx, W.pos.z - lz); msAll += ms; worst = Math.max(worst, ms); if (ms > 100) long++;
    const sr = A.mo.search; if (sr && sr !== was) begun++; was = sr; if (A.went === 'looking') { look++; run++; longest = Math.max(longest, run); } else run = 0;
  }
  console.log(label, 'dt', dt.toFixed(3), `world ${(k * dt).toFixed(1)} s (wall clock ${((performance.now() - w0) / 1000).toFixed(0)} s)`, 'task', A.task === t ? (t.arrived ? 'arrived' : 'still on') : 'given up', '| went', A.went, '| moved', Math.hypot(A.pos.x - s[0], A.pos.z - s[1]).toFixed(1), '| looking', (look * dt).toFixed(1), 's, longest', (longest * dt).toFixed(1) + 's', '| searches begun', begun, '| frames>100ms', long, 'worst', worst.toFixed(0), 'mean', (msAll / k).toFixed(1), '| walker walked', walked.toFixed(1));
}
process.exit(0);
