// Science probe: the walk between the raft and the bench by it, for the places that c5e26895 chose, by the world's own walkCost.
import './node-land';
import fs from 'node:fs';
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {}, removeItem() {} } });
(globalThis as any).__SH = Number(process.env.SH ?? 16);
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(1);
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build'); const { findPath } = await import('../src/robots/path');
const el = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: el, createElementNS: el, getElementById: () => null } });
const O: any = buildOcean(loc), R = O.residents, H = R.shoreHost, V = R.village;
const len = (a: number[], b: number[]) => { const p = findPath(a[0], a[1], b[0], b[1], R.walkCost); if (!p) return NaN; let L = 0, q: any = a; for (const w of p) { L += Math.hypot(w[0] - q[0], w[1] - q[1]); q = w; } return L; };
for (let i = 1; i <= 12; i++) { const d = JSON.parse(fs.readFileSync(`../out/bb-${i}.json`, 'utf8')); V.raft.x = d.raft.x; V.raft.z = d.raft.z; const p = H.place(); if (!p) { console.log(i, 'none'); continue; } const s = H.stand(p), r = [d.raft.x, d.raft.z];
  console.log(i, `raft ${r.map((q: number) => q.toFixed(0))} bench ${p.x},${p.z} ground ${O.T.h(p.x, p.z).toFixed(2)} straight ${Math.hypot(r[0] - s[0], r[1] - s[1]).toFixed(1)} walk to raft ${len(s, r).toFixed(0)} back ${len(r, s).toFixed(0)}`); }
// every place of the raft's own search (200 draws): how often a bench fits, and how long the walk is
const w: number[] = []; let n = 0, none = 0; for (let k = 0; k < 400; k++) { V.raft.x = V.raft.z = NaN; const at = H.raftAt(); if (!at) continue; n++; const p = H.place(); if (!p) { none++; continue; } w.push(len(H.stand(p), at)); }
w.sort((a, b) => a - b); console.log(`raft places ${n}, no bench ${none}, walk median ${w[w.length >> 1].toFixed(0)} p90 ${w[Math.floor(w.length * .9)].toFixed(0)} max ${w[w.length - 1].toFixed(0)}, over 40 m ${w.filter((q) => !(q <= 40)).length}/${w.length}`);
process.exit(0);
