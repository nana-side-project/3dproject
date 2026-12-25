import { performance } from 'node:perf_hooks';
import { R, step, S0 } from './zz-rv-way-setup';
step(1);
const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G;
const rocks: any[] = []; R.solids.changing(() => rocks);
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; r.blocked = 0; };
const idle = (r: any) => { r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
const w0 = performance.now(), A = by('lantern'), W = by('dot'), P = [[72, -120], [52, -125]];
// keep: the search under way is not dropped for a target that moves (its tx made NaN: never more than 0.25 off), the way found kept as one to where it was begun for.
// end: come to the end of a planned way with the target elsewhere: planned again
const go = (label: string, s: number[], dt: number, keep: boolean, end: boolean, walk: number, wall = false) => {
  if (performance.now() - w0 > 95e3) { console.log(label, 'not run (time)'); return; }
  hour(17); rocks.length = 0; reset(A, s[0], s[1]); reset(W, 72, -120);
  if (wall) for (let q = 0; q < 6.28; q += 0.5 / 16) rocks.push({ kind: 'rock', x: 62 + Math.cos(q) * 16, z: -122.5 + Math.sin(q) * 16, r: 0.45, y0: -5, y1: 30 });
  const t: any = A.task = { kind: 'ask', x: W.pos.x, z: W.pos.z, act: 'look', dur: 3, t: 0, arrived: false, data: { to: 'dot', what: 'wood' } };
  let k = 0, look = 0, begun = 0, was: any, leg = 1, went = 0, by0: any, q0 = performance.now();
  for (; k * dt < 310 && A.task === t && !t.arrived && performance.now() - q0 < 25e3; k++) {
    for (const r of R.list) if (r !== A && r !== W) idle(r);
    if (went < walk) { if (W.task?.kind !== 'survey' || W.task.arrived) { leg = 1 - leg; W.task = { kind: 'survey', x: P[leg][0], z: P[leg][1], act: 'look', dur: 5, t: 0, arrived: false }; } } else idle(W);
    const x = W.pos.x, z = W.pos.z; step(dt); went += Math.hypot(W.pos.x - x, W.pos.z - z);
    const S = A.mo.search; if (S && S !== was) { begun++; by0 = [S.tx, S.tz]; if (keep) S.tx = NaN; }
    if (keep && was && !S && A.path) { A.path.tx = by0[0]; A.path.tz = by0[1]; }
    was = S; if (A.went === 'looking') look++;
    if (end && A.path && A.path.pts.length === 1 && A.goal && Math.hypot(A.path.pts[0][0] - A.pos.x, A.path.pts[0][1] - A.pos.z) < 0.9 && Math.hypot(A.path.tx - A.goal.x, A.path.tz - A.goal.z) > 0.25) { A.path = undefined; A.mo.lastPlan = undefined; }
  }
  console.log(label, 'fps', Math.round(1 / dt), 'keep', keep, 'end', end, '|', t.arrived ? 'arrived' : A.task === t ? 'still on' : 'given up', (k * dt).toFixed(1) + 's', '| looking', (look * dt).toFixed(1), 'begun', begun, '| off at end', Math.hypot(A.pos.x - W.pos.x, A.pos.z - W.pos.z).toFixed(1), 'went', A.went);
};
const N = [-58.8, -165.6], B = [80.2, -78.2];
for (const walk of [2, 3, 3.8, 7]) go('stop after ' + walk, B, 0.05, false, true, walk);
for (const [k, e] of [[false, false], [true, false], [true, true]] as any[]) for (const dt of [0.05, 1 / 30, 1 / 60]) go('natural, walks 40 m', N, dt, k, e, 40);
go('natural, one always walking', N, 0.05, true, true, 1e9);
go('ring', [-91.51, -207.26], 0.05, true, true, 1e9, true);
process.exit(0);
