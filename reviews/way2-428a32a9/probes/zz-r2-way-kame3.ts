import './node-land';
import { R, step, S0 } from './zz-rv-way-setup';
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame');
S0.sim = Date.parse('2026-11-13T11:18:00+09:00'); step(1);
const B = { r: 0.01, y0: 0, y1: 2, step: 0 } as any, seen = new Map<any, number>();
for (let x = 256; x < 274; x += 0.1) for (let z = 28; z < 46; z += 0.1) { const h = R.solids.hit(x, z, { r: 0.6, y0: 0, y1: 2, step: 0.05 }, G(x, z)); if (h) seen.set(h, 1); }
for (const h of seen.keys()) console.log(h.kind, h.x.toFixed(2), h.z.toFixed(2), 'r', h.r.toFixed(2), 'y', h.y0.toFixed(2), h.y1.toFixed(2), 'd to stand A', Math.hypot(h.x - 261.72, h.z - 35.08).toFixed(2), 'B', Math.hypot(h.x - 262.658, h.z - 34.789).toFixed(2));
process.exit(0);
