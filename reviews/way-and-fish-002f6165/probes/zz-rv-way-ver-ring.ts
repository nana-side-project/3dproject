import { performance } from 'node:perf_hooks';
import { R, step, S0 } from './zz-rv-way-setup';
step(1);
const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G;
const rocks: any[] = []; R.solids.changing(() => rocks);
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; r.blocked = 0; };
const idle = (r: any) => { r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
S0.sim += 9 * 3.6e6 + 0; const A = by('lantern'), W = by('dot'), P = [[72, -120], [52, -125]];
for (let q = 0; q < 6.28; q += 0.5 / 16) rocks.push({ kind: 'rock', x: 62 + Math.cos(q) * 16, z: -122.5 + Math.sin(q) * 16, r: 0.45, y0: -5, y1: 30 });
for (const s of [[80.2, -78.2], [2.62, -105.55]]) for (const keep of [false, true]) {
  reset(A, s[0], s[1]); reset(W, 72, -120); let leg = 1, k = 0, begun = 0, was: any; const ms: number[] = [], q0 = performance.now();
  const t: any = A.task = { kind: 'ask', x: W.pos.x, z: W.pos.z, act: 'look', dur: 3, t: 0, arrived: false, data: { to: 'dot', what: 'wood' } };
  for (; k * 0.05 < 310 && A.task === t && !t.arrived && performance.now() - q0 < 22e3; k++) {
    for (const r of R.list) if (r !== A && r !== W) idle(r);
    if (W.task?.kind !== 'survey' || W.task.arrived) { leg = 1 - leg; W.task = { kind: 'survey', x: P[leg][0], z: P[leg][1], act: 'look', dur: 5, t: 0, arrived: false }; }
    const q = performance.now(); step(0.05); ms.push(performance.now() - q);
    const S = A.mo.search; if (S && S !== was) { begun++; if (keep) S.tx = NaN; } was = S;
  }
  console.log(s, 'keep', keep, A.task === t ? 'still on' : 'given up', 'went', A.went, 'world s', (k * .05).toFixed(1), 'wall s', ((performance.now() - q0) / 1000).toFixed(1), 'begun', begun, 'frames >150ms', ms.filter((x) => x > 150).length, 'worst', Math.max(...ms).toFixed(0), 'median of those', ms.filter((x) => x > 150).sort((a, b) => a - b)[Math.floor(ms.filter((x) => x > 150).length / 2)]?.toFixed(0));
}
process.exit(0);
