import { performance } from 'node:perf_hooks';
import { R, step, S0 } from './zz-rv-way-setup';
step(1);
const by = (id: string) => R.list.find((r: any) => r.id === id), G = R.pierHost.G;
const rocks: any[] = []; R.solids.changing(() => rocks);
const ring = (x: number, z: number, rad: number) => { for (let a = 0; a < 6.28; a += 0.5 / rad) rocks.push({ kind: 'rock', x: x + Math.cos(a) * rad, z: z + Math.sin(a) * rad, r: 0.45, y0: -5, y1: 9 }); };
const starts: any = { dot: [80.2, -78.2], lantern: [87.32, -117.61], rakko: [2.62, -105.55], kame: [40, -140] }, T0 = [-91.51, -207.26]; ring(T0[0], T0[1], 3);
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.hunger = 0; r.sleepy = 0; r.mo.noWay = []; r.mo.lastPlan = r.mo.search = undefined; };
const pct = (a: number[], p: number) => a.length ? +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : 0;
for (const [label, ids, dt] of [['warm', ['dot'], 0.05], ['one', ['dot'], 1 / 60], ['four', ['dot', 'lantern', 'rakko', 'kame'], 1 / 60], ['four', ['dot', 'lantern', 'rakko', 'kame'], 0.05]] as [string, string[], number][]) {
  hour(17.2); const ans: any = {}, ms: number[] = []; for (const r of R.list) { const s = starts[r.id]; reset(r, s[0], s[1]); }
  let look = 0; const lookMs: number[] = [];
  for (let k = 0; k < 6000 && ids.some((i) => !ans[i]); k++) {
    for (const r of R.list) { r.saying = ''; if (ids.includes(r.id) && !ans[r.id]) { if (r.task?.kind !== 'survey') r.task = { kind: 'survey', x: T0[0], z: T0[1], act: 'look', dur: 5, t: 0, arrived: false }; } else r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; }
    const n = ids.filter((i) => by(i).went === 'looking').length; const t = performance.now(); step(dt); const q = performance.now() - t; ms.push(q); if (n) lookMs.push(q); look = Math.max(look, n);
    for (const i of ids) if (!ans[i] && by(i).went && by(i).went !== 'looking') ans[i] = `${by(i).went}@${k + 1}f/${((k + 1) * dt).toFixed(2)}s`;
  }
  console.log(label, 'dt', dt.toFixed(4), 'frame1', ms[0].toFixed(0), 'later: n', lookMs.length, 'p50', pct(lookMs, .5), 'p95', pct(lookMs, .95), 'max', pct(lookMs, 1), 'over33', lookMs.filter((x) => x > 33).length, 'atonce', look, JSON.stringify(ans));
}
process.exit(0);
