// 1 following a walker for 300 s: plans, short-search frames, frame ms; 2 the same errand chosen again after 'no way' by S.over; 3 fixed unreachable target with r.goal off tk: marked?
import { performance } from 'node:perf_hooks'; import './node-land';
import { R, step, S0 } from './zz-rv-way-setup';
step(1); const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G, N = R.noWayHost, rocks: any[] = []; R.solids.changing(() => rocks);
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.battery = 1; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; r.blocked = 0; };
const stand = (r: any) => { r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
const ring = (x: number, z: number, rad: number) => { for (let q = 0; q < 6.28; q += 0.5 / rad) rocks.push({ kind: 'rock', x: x + Math.cos(q) * rad, z: z + Math.sin(q) * rad, r: 0.45, y0: -5, y1: 30 }); };
const A = by('lantern'), W = by('dot');
{ hour(17); reset(A, 80.2, -78.2); reset(W, 72, -120); const t: any = A.task = { kind: 'ask', x: 72, z: -120, act: 'look', dur: 3, t: 0, arrived: false, data: { to: 'dot', what: 'wood' } };
  let plans = 0, was: any, ms: number[] = [], base: number[] = [], a = 0, k = 0;
  for (; k < 6000 && A.task === t && !t.arrived; k++) { for (const r of R.list) if (r !== A && r !== W) stand(r); stand(W); const d = Math.hypot(W.pos.x - A.pos.x, W.pos.z - A.pos.z);   // (the walked-to: kept 3 m ahead on a round of the open ground)
    if (d < 3.2) { a += 0.3 * 0.05 / 14; } a += 0.4 * 0.05 / 14; const x = 62 + Math.cos(a) * 14, z = -122 + Math.sin(a) * 14; W.pos.set(x, G(x, z), z);
    const q = performance.now(); step(0.05); const e = performance.now() - q; const lp = A.mo.lastPlan?.t; if (lp && lp !== was) { plans++; ms.push(e); } else base.push(e); was = lp; }
  const md = (v: number[]) => [...v].sort((p, q) => p - q), m = md(ms), b = md(base); console.log(`1 follow: ${(k * 0.05).toFixed(0)} s, ${A.task === t ? (t.arrived ? 'arrived' : 'on') : 'ended ' + A.went}, plans ${plans}, frame with a plan median ${m[m.length >> 1]?.toFixed(1)} p95 ${m[Math.floor(m.length * 0.95)]?.toFixed(1)} max ${m.at(-1)?.toFixed(1)} ms; without median ${b[b.length >> 1].toFixed(1)}`); }
{ hour(17); reset(A, 80.2, -78.2); reset(W, 72, -120); rocks.length = 0; ring(62, -122.5, 16); let looks = 0, stoodLook = 0, tries = 0, t: any, was: any, longFrames = 0, refused = 0; const P = [[72, -120], [52, -125]]; let leg = 0; const ends: string[] = []; const T0 = performance.now();
  let k = 0; for (; k < 6000 && performance.now() - T0 < 60e3; k++) { for (const r of R.list) if (r !== A && r !== W) stand(r); if (W.task?.kind !== 'survey' || W.task.arrived) { leg = 1 - leg; W.task = { kind: 'survey', x: P[leg][0], z: P[leg][1], act: 'look', dur: 5, t: 0, arrived: false }; }
    if (A.task !== t || !t) { if (t) ends.push(`${(k * 0.05).toFixed(1)}:${A.went}`); tries++; t = A.task = { kind: 'ask', x: W.pos.x, z: W.pos.z, act: 'look', dur: 3, t: 0, arrived: false, data: { to: 'dot', what: 'wood' } }; }
    const q = performance.now(); step(0.05); if (performance.now() - q > 100) longFrames++; const S = A.mo.search; if (S && S !== was) looks++; was = S; if (A.went === 'looking') stoodLook++; }
  console.log(`2 same errand put again at once, Dot walking inside the ring, ${(k * 0.05).toFixed(0)} s: tries ${tries}, long searches ${looks}, looking ${(stoodLook * 0.05).toFixed(0)} s, frames>100ms ${longFrames}, marks ${A.mo.noWay.length}, first ends ${ends.slice(0, 8)}`); }
for (const [lab, dx] of [['target on open ground', 0], ['target in a rock (goal beside it)', 1]] as any[]) { hour(10); reset(W, 72, -120); rocks.length = 0; const x = -91.5, z = -205; ring(x, z, 5); if (dx) rocks.push({ kind: 'rock', x, z, r: 1.3, y0: -5, y1: 30 }); let nA = 0, wentN = 0;
  for (let q = 0; q < 4; q++) { const t: any = W.task = { kind: 'survey', x, z, act: 'look', dur: 5, t: 0, arrived: false }; for (let k = 0; k < 1500 && W.task === t; k++) { for (const r of R.list) if (r !== W) stand(r); step(0.05); } wentN += W.went === 'no way' ? 1 : 0; W.task = null; }
  const m = N.at(W, x, z); console.log(`3 ${lab}: no way ${wentN} of 4, mark at the target n ${m?.n}, set aside ${N.setAside(W, x, z)}; marks ${JSON.stringify(W.mo.noWay.map((w: any) => [+w.x.toFixed(1), +w.z.toFixed(1), w.n]))} goal ${W.goal ? [W.goal.x.toFixed(1), W.goal.z.toFixed(1)] : ''}`); }
process.exit(0);
