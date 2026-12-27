import * as M from './zz-map'; const { R, G } = M as any;
const T = R.T, S = R.solids;
const wk = (x: number, z: number) => T.water ? T.water(x, z) : '?';
function flood(id: string, x: number, z: number, rad: number, q = 0.15, bodyR?: number) {
  const r = R.list.find((o: any) => o.id === id), B = { ...R.body(r), ...(bodyR ? { r: bodyR } : {}) };
  const fin = (px: number, pz: number, edge: number) => { const g = G(px, pz); return r.sp.swims ? (g >= 0 && true) || ['sea', 'lagoon'].includes(wk(px, pz)) : g >= edge; };
  for (const edge of r.sp.swims ? [0] : [0.3, 0.2]) for (const solid of [true, false]) {
    const ok = (px: number, pz: number) => fin(px, pz, edge) && (!solid || !S.hit(px, pz, B, G(px, pz)));
    const n = Math.ceil(rad / q), seen = new Set<number>(), st = [[0, 0]]; seen.add(0); let out = 0, dirs: any = {}, minx = 0, maxx = 0, minz = 0, maxz = 0;
    while (st.length) { const [i, j] = st.pop()!; if (Math.abs(i) >= n || Math.abs(j) >= n) { out++; continue; }
      minx = Math.min(minx, i); maxx = Math.max(maxx, i); minz = Math.min(minz, j); maxz = Math.max(maxz, j);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) * 100003 + j + b; if (seen.has(k)) continue; if (ok(x + (i + a) * q, z + (j + b) * q)) { seen.add(k); st.push([i + a, j + b]); } } }
    console.log(id, x, z, 'G', G(x, z).toFixed(2), 'water', wk(x, z), 'edge', edge, 'solids', solid, 'cells', seen.size, 'area', (seen.size * q * q).toFixed(1), 'gets out', out > 0, 'box', [minx, maxx, minz, maxz].map((v) => (v * q).toFixed(1)).join(','));
  }
  const h = S.hit(x, z, B, G(x, z)); console.log('  inside', h && JSON.stringify(h));
  S.each(x, z, 2.5, (s: any) => { const d = Math.hypot(s.x - x, s.z - z); if (d < 2.5 + s.r) console.log('   near', s.kind, s.x.toFixed(2), s.z.toFixed(2), 'r', s.r.toFixed(2), 'd', d.toFixed(2), 'top over G', (s.y1 - (s.g ?? G(x, z))).toFixed(2)); });
}
function map(id: string, x: number, z: number, h: number, q: number, bodyR?: number) { const r = R.list.find((o: any) => o.id === id), B = { ...R.body(r), ...(bodyR ? { r: bodyR } : {}) };
  for (let pz = z - h; pz <= z + h; pz += q) { let s = ''; for (let px = x - h; px <= x + h; px += q) { const g = G(px, pz); s += Math.hypot(px - x, pz - z) < q * 0.6 ? '@' : S.hit(px, pz, B, g) ? '#' : g < 0 ? (['sea', 'lagoon'].includes(wk(px, pz)) ? '~' : 'o') : g < 0.2 ? '-' : g < 0.3 ? ',' : '.'; } console.log(s); } }
for (const [id, x, z] of [['rakko', -89.0336, -186.605], ['kame', 360, 84], ['lantern', 202, -599]] as any) { flood(id, x, z, 60); map(id, x, z, 14, 0.4); }
process.exit(0);
