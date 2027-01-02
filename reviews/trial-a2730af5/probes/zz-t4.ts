import { readFileSync } from 'node:fs'; import { hold, makeWorld, STEPS } from '../src/isle'; import { realLand } from './isle-land';
const { land } = await realLand(), from = 4.2, kept = readFileSync(`../out/t3-${process.env.SEED}.save`, 'utf8');
for (const gust of [15, 23.3, 30, 43.3]) { const row: string[] = []; for (let k = 0; k < 16; k++) { const u = makeWorld(land, hold, kept), n0 = Object.values(u.isle.pieces).filter((x: any) => x.at.on === 'work' && x.shape !== 'cord').length; const was: any = Object.fromEntries(Object.values(u.isle.pieces).filter((x: any) => x.at.on === 'work' && x.shape !== 'cord').map((x: any) => [x.id, [x.shape, x.at.pose.p[1]]]));
  for (let i = 0; i < 12 * STEPS; i++) u.step({ rainMmH: 0, windMs: gust / 2, gustMs: Math.min(gust, 8 + i / 4), from: from + k * Math.PI / 8, sun: [0, 1, 0] } as any);
  let l = 0, r = 0; for (const id in was) { const x: any = u.isle.pieces[id]; if (x.at.on !== 'work' || Math.abs(x.at.pose.p[1] - was[id][1]) > 0.1) was[id][0] === 'bundle' ? l++ : r++; } row.push(l || r ? `${l}+${r}` : '.'); void n0; } console.log(process.env.TAG, process.env.SEED, gust, row.join(' ')); }
process.exit(0);
