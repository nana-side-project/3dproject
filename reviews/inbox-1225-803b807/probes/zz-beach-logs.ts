import './node-land'; Date.now = () => Date.parse('2026-11-12T08:00:00+09:00');
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: () => {} } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(1);
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, T = R.T;
for (const P of [[43, -105], [73, -88]]) { const seen: any[] = []; T.solids.each(P[0], P[1], 25, (s: any) => { const d = Math.hypot(s.x - P[0], s.z - P[1]); if (d < 25 && (s.kind === 'driftwood' || s.kind === 'rock')) seen.push([s.kind, s.x.toFixed(1), s.z.toFixed(1), d.toFixed(1), 'top', (s.y1 - loc.f(s.x, s.z)).toFixed(2), 'g', loc.f(s.x, s.z).toFixed(2)].join(' ')); }); console.log(P, seen.slice(0, 40).join(' | ')); 
 const t: any[] = []; T.solids.each(P[0], P[1], 8, (s: any) => { const d = Math.hypot(s.x - P[0], s.z - P[1]); if (d < 8 && s.kind === 'trunk') t.push(`${s.x.toFixed(1)},${s.z.toFixed(1)} h${(s.y1 - s.y0).toFixed(1)} d${d.toFixed(1)}`); }); console.log(' trees', t.join(' | ')); }
const S = R.sailHost.sites(); console.log('sail', JSON.stringify(S)); console.log('eq', Object.keys(R.lab.equipment)); process.exit(0);
