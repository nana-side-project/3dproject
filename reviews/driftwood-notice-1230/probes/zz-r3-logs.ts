// how high a log now passed over stands above the ground right under the low side of the body, and above the ground under itself
import './node-land';
import * as THREE from 'three';
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(3);
const { loadLand } = await import('../src/ocean/land'), { DOTWORLD } = await import('../src/data/locations'), loc: any = DOTWORLD;
await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const o: any = buildOcean(loc), R = o.residents; const L = R.pierHost.G; const { solids } = await import('../src/robots/solids') as any;
const S = solids ?? (globalThis as any).solids; const list: any[] = []; (S ?? R.solids).each(0, 0, 3000, (s: any) => { if (s.kind === 'driftwood') list.push(s); });
const top = list.map((s) => +(s.y1 - s.g).toFixed(3)).sort((a, b) => a - b), q = (a: number[], p: number) => a[Math.floor((a.length - 1) * p)];
console.log(list.length, 'top over own ground', q(top, 0), q(top, .25), q(top, .5), q(top, .75), q(top, 1));
for (const [n, r, st] of [['kame', .49, .135], ['walker', .3, .12]] as any) { const p = list.filter((s) => s.y1 - s.g <= st); const low = p.map((s) => { let m = 9; for (let a = 0; a < 6.3; a += .4) m = Math.min(m, L(s.x + Math.cos(a) * (s.r + r), s.z + Math.sin(a) * (s.r + r))); return +(s.y1 - m).toFixed(3); }).sort((a, b) => a - b); console.log(n, 'passed', p.length, 'over the feet at the low side: med', q(low, .5), '90%', q(low, .9), 'max', q(low, 1), 'over .3 m:', low.filter((x) => x > .3).length, 'over .4:', low.filter((x) => x > .4).length); }
process.exit(0);
