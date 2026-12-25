import { performance } from 'node:perf_hooks';
import { R, step, S0, mulberry32 } from './zz-rv-way-setup';
step(1);
const G = R.pierHost.G, w0 = performance.now(), rnd = mulberry32(5);
const reset = (r: any, x: number, z: number) => { r.pos.set(x, G(x, z), z); r.task = null; r.talk = r.resume = r.path = r.goal = r.went = undefined; r.holding = ''; r.wet = false; r.stuck = false; r.battery = 1; r.hunger = r.sleepy = 0; r.mo.noWay = []; r.mo.bad = []; r.mo.fails = 0; r.mo.lastPlan = r.mo.search = undefined; r.blocked = 0; };
const idle = (r: any) => { r.task = { kind: 'wander', x: r.pos.x, z: r.pos.z, act: 'idle', dur: 1e9, t: 0, arrived: true }; };
const hour = (h: number) => { const d = new Date(S0.sim + 9 * 3.6e6); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (h - 9) * 3.6e6; while (t < S0.sim) t += 86400e3; S0.sim = t; };
const go = (id: string, s: number[], T: number[], say: boolean) => {
  hour(9.5); const A = R.list.find((r: any) => r.id === id); reset(A, s[0], s[1]);
  const t: any = A.task = { kind: 'survey', x: T[0], z: T[1], act: 'look', dur: 5, t: 0, arrived: false }; let k = 0, look = 0, prev = '', tr: string[] = [];
  for (; k < 6000 && A.task === t && !t.arrived && Math.hypot(A.pos.x - s[0], A.pos.z - s[1]) < 25; k++) {
    for (const r of R.list) if (r !== A) idle(r); step(0.05); if (A.went === 'looking') look++;
    const now = `${A.went}/${A.path?.pts.length ?? '-'}/bad${A.mo.bad.length}`; if (now !== prev && tr.length < 14) tr.push(`${(k * 0.05).toFixed(1)}s ${now} @${A.pos.x.toFixed(1)},${A.pos.z.toFixed(1)} b${A.blocked.toFixed(1)}`); prev = now;
  }
  const res = t.arrived ? 'arrived' : A.task === t ? (k < 6000 ? 'got away' : 'STILL') : 'GIVEN UP ' + A.went;
  if (say) console.log(id, s, res, (k * .05).toFixed(1) + 's looking', (look * .05).toFixed(1), '\n   ', tr.join('\n    '));
  return [res, look] as const;
};
for (const id of ['dot', 'lantern', 'rakko', 'kame']) go(id, [-58.8, -165.6], [72, -120], true);
// other starts round about: of those that needed the long search, what came of it
const sum: any = {}; let n = 0;
while (performance.now() - w0 < 85e3) { const x = -140 + rnd() * 280, z = -260 + rnd() * 200; if (G(x, z) < 0.31 || R.solids.hit(x, z, { r: 0.45, h: 1, foot: 0, lift: 0.1 } as any, G(x, z))) continue; const id = ['dot', 'lantern'][n++ % 2]; const [res, look] = go(id, [x, z], [72, -120], false); const key = `${id} ${look ? 'long search' : 'plain'}: ${res}`; (sum[key] ??= []).push([+x.toFixed(1), +z.toFixed(1)]); }
for (const k in sum) console.log(k, sum[k].length, sum[k].length < 9 ? JSON.stringify(sum[k]) : '');
process.exit(0);
