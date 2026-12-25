import './node-land'; import fs from 'node:fs';
Date.now = () => Date.parse('2026-11-12T08:00:00+09:00');
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: () => {} } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(Number(process.env.SEED ?? 1));
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build'); const { findPath } = await import('../src/robots/path'); const { tideTop } = await import('../src/time/sea-level'); const { tide } = await import('../src/time/astro');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const oc: any = buildOcean(loc), R = oc.residents, T = R.T, f = loc.f, hut = R.places().hut, pier = R.pierHost.at, land = R.pierHost.landing(), pool = R.huskSites().pool, bench = R.huskSites().work;
console.log('tideTop', tideTop(loc), 'hut', hut, 'pier', pier, 'landing', land, 'pool', pool);
{ let hi: [number, number][] = [], n = 0, o8 = 0, o6 = 0; for (let ms = Date.UTC(2026, 0, 1); ms < Date.UTC(2027, 0, 1); ms += 1.2e6) { const h = tide(ms, loc.lat, loc.lon, loc.tide.amp, loc.tide.lag, loc.tide.diurnal).h; n++; if (h > 0.8) o8++; if (h > 0.6) o6++; } console.log('share of year tide>0.8', o8 / n, '>0.6', o6 / n); }
{ const W: any = JSON.parse('null'); void W; }

const { treeGeo } = await import('../src/ocean/forest');
for (const k of [0, 1, 2, 3]) { const g = treeGeo(k, false, 3) as any, p = g.attributes.position; const rs: number[] = [], ys: number[] = []; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.3) { rs.push(Math.hypot(p.getX(i), p.getZ(i))); ys.push(p.getY(i)); } rs.sort((a, b) => a - b); ys.sort((a, b) => a - b); console.log('kind', k, 'crown r p50/p90/max per height', [0.5, 0.9, 0.999].map((q) => +rs[Math.floor(rs.length * q)].toFixed(2)), 'y p5/p50/p95', [0.05, 0.5, 0.95].map((q) => +ys[Math.floor(ys.length * q)].toFixed(2))); }
const astro: any = await import('../src/time/astro');
const BODY = { r: 1.0, y0: 0, y1: 1, step: 0.1 }, cover = (x: number, z: number) => T.landCover(x, z);
const beach = (x: number, z: number, h: number) => h > 0.35 && h < 1.4 && cover(x, z).sand > 0.5;
const shore = (x: number, z: number, h: number) => beach(x, z, h) && [0, 1.57, 3.14, 4.71].some((a) => f(x + Math.cos(a) * 9, z + Math.sin(a) * 9) < 0);
const home = [61, -145], rnd = mulberry32(12345), raftOk = (x: number, z: number) => { const h = f(x, z); return !(h > 0.2 && T.vegH(x, z) > 0.45) && shore(x, z, h) && !T.solids.hit(x, z, BODY, h); };
const rafts: number[][] = []; for (let n = 0; n < 200000 && rafts.length < 400; n++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 60, x = home[0] + Math.cos(a) * d, z = home[1] + Math.sin(a) * d; if (raftOk(x, z) && findPath(home[0], home[1], x, z, R.walkCost)) rafts.push([x, z]); }
const hits60 = (() => { let k = 0; const N = 40000; for (let n = 0; n < N; n++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 60; if (raftOk(home[0] + Math.cos(a) * d, home[1] + Math.sin(a) * d)) k++; } return k / N; })();
console.log('raft60: share ok', hits60, 'P(found in 40 tries)', 1 - (1 - hits60) ** 40, 'sample', rafts.length, 'x', Math.min(...rafts.map((r) => r[0])).toFixed(0), Math.max(...rafts.map((r) => r[0])).toFixed(0), 'z', Math.min(...rafts.map((r) => r[1])).toFixed(0), Math.max(...rafts.map((r) => r[1])).toFixed(0));
{ const W: [number, number][] = []; const w = (rad: number) => { const o: number[][] = []; for (let n = 0; n < 40000 && o.length < 200; n++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * rad, x = home[0] + Math.cos(a) * d, z = home[1] + Math.sin(a) * d; if (raftOk(x, z)) o.push([x, z]); } return o; }; for (const rad of [60, 110]) { const o = w(rad), b: Record<string, number> = {}; for (const [x, z] of o) { const k = Math.round(x / 15) * 15 + ',' + Math.round(z / 15) * 15; b[k] = (b[k] ?? 0) + 1; } console.log('rad', rad, o.length, JSON.stringify(Object.entries(b).sort((a, c) => c[1] - a[1]).slice(0, 12))); } void W; }
const pathLen = (a: number[], b: number[]) => { const p = findPath(a[0], a[1], b[0], b[1], R.walkCost, true); if (!p) return NaN; let L = 0, q = a; for (const c of p) { L += Math.hypot(c[0] - q[0], c[1] - q[1]); q = c; } return L; };
const benchP = [bench.x - 1.2, bench.z];
const tr: any[] = []; T.solids.each(64, -100, 230, (s: any) => { if (s.kind === 'trunk' && s.y1 - s.y0 > 4) tr.push(s); });
const CR = 0.38;   // crown radius per height (see kinds above)
const D = Math.PI / 180, sunAt = (doy: number, hr: number) => { const dec = 23.45 * D * Math.sin(2 * Math.PI * (284 + doy) / 365), la = 24.6 * D, H = (hr - 12.25) * 15 * D, alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(H)); return [alt, az]; };
const SUN = [80, 172, 266, 355].map((d) => [9, 10, 11, 12, 13, 14, 15, 16, 17].map((h) => sunAt(d, h)));
const shade = (x: number, z: number, g: number) => SUN.map((day) => { let k = 0; for (const [alt, az] of day) { let sh = false; for (const t of tr) { const h = t.y1 - t.y0 - (t.y1 - t.y0 > 0 ? 0.3 : 0), dx = t.x - x, dz = t.z - z; if (dx * dx + dz * dz > 900) continue; const cy = t.y0 + 0.3 + 0.65 * h - (g + 0.8); const ux = Math.cos(alt) * Math.sin(az), uz = -Math.cos(alt) * Math.cos(az), uy = Math.sin(alt); const rx = CR * h, ry = 0.33 * h; const a = (ux * ux + uz * uz) / rx / rx + uy * uy / ry / ry, b = -2 * ((ux * dx + uz * dz) / rx / rx + uy * cy / ry / ry), c = (dx * dx + dz * dz) / rx / rx + cy * cy / ry / ry - 0.8; if (b * b - 4 * a * c > 0 && -b > 0) { sh = true; break; } } if (sh) k++; } return k; });
const raftS = rafts.filter((_, i) => i % 40 === 0);
const rows: any[] = [];
for (let x = -60; x <= 200; x += 1) for (let z = -160; z <= -30; z += 1) {
  const g = f(x, z); if (g < 1.5) continue; const c = cover(x, z);
  const sl = Math.hypot(f(x + 1, z) - f(x - 1, z), f(x, z + 1) - f(x, z - 1)) / 2; if (sl > 0.12) continue;
  let clear = T.vegH(x, z, 0.6) <= 0.45; for (let a = 0; a < 6.28 && clear; a += 0.4) for (const q of [0.8, 1.6]) if (T.vegH(x + Math.cos(a) * q, z + Math.sin(a) * q, 0) > 0.45) { clear = false; break; }
  if (!clear || T.solids.hit(x, z, { r: 1.6, y0: 0, y1: 1, step: 0.1 }, g)) continue;
  let w0 = 99, w1 = 99; for (let r = 1; r < 40 && w0 === 99; r++) for (let a = 0; a < 6.28; a += 0.1) { const h = f(x + Math.cos(a) * r, z + Math.sin(a) * r); if (h < 1.11 && w1 === 99) w1 = r; if (h < 0) { w0 = r; break; } } if (w0 > 35) continue;
  const sh = shade(x, z, g); if (sh.reduce((a, b) => a + b) < 16) continue;
  // open to the sea: of rays every 10 deg toward the south half, how many meet no plant over 1.0 m within the ray to the water
  let open = 0; for (let a = 10; a <= 170; a += 10) { let ok = true, wet = false; for (let r = 1.5; r < 60; r += 0.75) { const u = x + Math.cos(a * D) * r, v = z + Math.sin(a * D) * r, h = f(u, v); if (h < 0) { wet = true; break; } if (T.vegH(u, v) + h > g + 1.2) { ok = false; break; } } if (ok && wet) open++; }
  const near = tr.map((t) => Math.hypot(t.x - x, t.z - z)).sort((a, b) => a - b)[0];
  rows.push({ x, z, g: +g.toFixed(2), sl: +sl.toFixed(3), can: +c.can.toFixed(2), sea: w0, hi: w1, shade: sh.join('/'), n: sh.reduce((a, b) => a + b), open, tree: +near.toFixed(1), raft: +(rafts.reduce((s, r) => s + Math.hypot(r[0] - x, r[1] - z), 0) / rafts.length).toFixed(0), pier: +Math.hypot(x - land[0], z - land[1]).toFixed(0), pool: +Math.hypot(x - pool.stand[0], z - pool.stand[1]).toFixed(0), hut: +Math.hypot(x - hut.x, z - hut.z).toFixed(0) });
}
console.log('sites', rows.length); rows.sort((a, b) => a.raft + a.pier / 2 - b.raft - b.pier / 2); for (const r of rows.filter((r) => r.open >= 5).slice(0, 14)) console.log(JSON.stringify(r)); console.log('most shaded'); for (const r of [...rows].filter((r) => r.open >= 5).sort((a, b) => b.n - a.n).slice(0, 8)) console.log(JSON.stringify(r));
fs.writeFileSync('../out/vbeach-sites-s3.json', JSON.stringify({ rows, rafts, benchP, land, pool }));
for (const s of rows.filter((r) => r.open >= 5).slice(0, 3)) { const p = [s.x, s.z]; const q = (a: number[], b: number[]) => pathLen(a, b).toFixed(0); console.log('paths', p, 'bench', q(benchP, p), 'pier', q(p, land), 'pool', q(p, pool.stand), 'rafts', raftS.map((r) => q(p, r) + '/' + q(benchP, r)).join(' ')); }
{ const ok = rows.filter((r) => r.open >= 5 && r.g >= 1.6), all = rows.filter((r) => r.open >= 5); console.log('N ok', ok.length, 'g range', Math.min(...ok.map((r) => r.g)), Math.max(...ok.map((r) => r.g)));
  const rs: number[][] = []; for (let n = 0; n < 60000 && rs.length < 300; n++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 110, x = home[0] + Math.cos(a) * d, z = home[1] + Math.sin(a) * d; if (raftOk(x, z)) rs.push([x, z]); }
  const ds = rs.map((r) => Math.min(...ok.map((s) => Math.hypot(s.x - r[0], s.z - r[1])))).sort((a, b) => a - b); console.log('nearest site to raft spots p10/50/90/max', [0.1, 0.5, 0.9, 0.999].map((q) => ds[Math.floor(ds.length * q)].toFixed(0)).join('/'), 'within 20 m', ds.filter((d) => d < 20).length / ds.length);
  for (const r of [[59, -84], [123, -70], [75, -81], [71, -80]]) { const s = [...ok].sort((a, b) => Math.hypot(a.x - r[0], a.z - r[1]) - Math.hypot(b.x - r[0], b.z - r[1]) || a.x - b.x || a.z - b.z)[0]; console.log('raft', r, 'nearest', JSON.stringify(s), 'd', Math.hypot(s.x - r[0], s.z - r[1]).toFixed(1), 'path', pathLen([s.x, s.z], r).toFixed(0), 'house bench->raft', pathLen(benchP, r).toFixed(0), 'house->site', pathLen(benchP, [s.x, s.z]).toFixed(0)); } void all; }
process.exit(0);
