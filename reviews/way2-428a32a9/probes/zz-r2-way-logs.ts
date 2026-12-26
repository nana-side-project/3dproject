import './node-land';
import { R } from './zz-rv-way-setup';
const G = R.pierHost.G, S: any = R.solids, all = [...new Set([...S.cells.values()].flat())].filter((o: any) => o.kind === 'driftwood') as any[];
const g = new Map(all.map((o) => [o, o.g]));
for (const fixed of [false, true]) { for (const o of all) o.g = fixed ? g.get(o) : undefined;
  for (const id of ['kame', 'rakko', 'lantern', 'dot']) { const b = R.BODYX[id]; let thin = 0, solid = 0, free = 0;
    for (const o of all) { const n = all.find((q) => q !== o && Math.hypot(q.x - o.x, q.z - o.z) < 0.35); if (!n) continue; const L = Math.hypot(n.x - o.x, n.z - o.z), nx = -(n.z - o.z) / L, nz = (n.x - o.x) / L; let c = 0; for (let t = -1; t <= 1; t += 0.05) { const x = o.x + nx * t, z = o.z + nz * t; let h = false; const fy = G(x, z), top = o.y1; if (!(top <= (o.g ?? fy) + b.step) && Math.hypot(x - o.x, z - o.z) < o.r + b.r) h = true; if (h) c += 0.05; } const w = 2 * (o.r + b.r); if (c < 0.03) free++; else if (c < w * 0.75) thin++; else solid++; }
    console.log(fixed ? 'by the ground at the log' : 'as it is', id, `sections of log: thin band ${thin}, solid right across ${solid}, stepped over ${free}`); } }
process.exit(0);
