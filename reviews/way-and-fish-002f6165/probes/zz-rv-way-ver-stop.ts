import { performance } from 'node:perf_hooks';
import { R, step, S0 } from './zz-rv-way-setup';
step(1);
const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G;
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; r.blocked = 0; };
const idle = (r: any) => { r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
const w0 = performance.now(), dt = 0.05, A = by('lantern'), W = by('dot');
// Dot walks some metres on after being asked for, then stands still. Does the asker get to it?
for (const as of [[52, -125], [80.2, -78.2]]) for (const walk of [0, 1, 2, 3, 3.8, 5, 7]) {
  if (performance.now() - w0 > 100e3) break;
  hour(17); reset(A, as[0], as[1]); reset(W, 72, -120);
  const t: any = A.task = { kind: 'ask', x: W.pos.x, z: W.pos.z, act: 'look', dur: 3, t: 0, arrived: false, data: { to: 'dot', what: 'wood' } };
  let k = 0, went = 0, look = 0, minD = 1e9, endT = 0, moved = 0; const sx = W.pos.x, sz = W.pos.z;
  for (; k * dt < 310 && A.task === t && !t.arrived; k++) {
    for (const r of R.list) if (r !== A && r !== W) idle(r);
    went = Math.hypot(W.pos.x - sx, W.pos.z - sz);
    if (went < walk) { if (W.task?.kind !== 'survey' || W.task.arrived) W.task = { kind: 'survey', x: 40, z: -140, act: 'look', dur: 5, t: 0, arrived: false }; } else { if (!endT) endT = k * dt; idle(W); }
    const x = A.pos.x, z = A.pos.z; step(dt); moved += Math.hypot(A.pos.x - x, A.pos.z - z);
    if (A.went === 'looking') look++; minD = Math.min(minD, Math.hypot(A.pos.x - W.pos.x, A.pos.z - W.pos.z));
  }
  console.log('from', as, 'dot walked', went.toFixed(1), 'stopped at', endT.toFixed(1), '|', t.arrived ? 'arrived' : A.task === t ? 'still on' : 'given up', (k * dt).toFixed(1) + 's', 'asker walked', moved.toFixed(1), 'nearest', minD.toFixed(2), 'at end', Math.hypot(A.pos.x - W.pos.x, A.pos.z - W.pos.z).toFixed(2), 'looking', (look * dt).toFixed(1));
}
process.exit(0);
