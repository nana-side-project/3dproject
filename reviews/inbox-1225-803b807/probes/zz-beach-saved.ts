import './node-land'; import fs from 'node:fs';
Date.now = () => Date.parse('2026-11-12T08:00:00+09:00');
const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: () => {} } });
const { mulberry32 } = await import('../src/core/math'); Math.random = mulberry32(1);
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
const { buildOcean } = await import('../src/ocean/build'); const { findPath } = await import('../src/robots/path');
const fakeEl = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeEl, createElementNS: fakeEl, getElementById: () => null } });
const R: any = buildOcean(loc).residents, f = loc.f; const S = JSON.parse(fs.readFileSync('../out/beach-sites2.json', 'utf8')), land = R.pierHost.landing(), pier = R.pierHost.at;
const memo = new Map<string, number>(); const L = (a: number[], b: number[]) => { const k = [...a, ...b].map((v) => v.toFixed(0)).join(); let v = memo.get(k); if (v === undefined) { const p = findPath(a[0], a[1], b[0], b[1], R.walkCost, true); v = Math.hypot(a[0] - b[0], a[1] - b[1]); if (p) { v = 0; let q = a; for (const c of p) { v += Math.hypot(c[0] - q[0], c[1] - q[1]); q = c; } } memo.set(k, v); } return v; };
const q = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? [s[Math.floor(s.length * .1)], s[s.length >> 1], s[Math.floor(s.length * .9)]].map((v) => +v.toFixed(1)).join('/') : '-'; };
for (const file of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), ev = d.ev, raft = [d.raft.x, d.raft.z], hasRaft = Number.isFinite(d.raft.x) && d.raft.x !== null;
  const sites = S.rows.filter((r: any) => r.open >= 5 && r.n >= 16).map((r: any) => ({ ...r, s: hasRaft ? Math.hypot(r.x - raft[0], r.z - raft[1]) + r.pier / 2 : r.pier })).sort((a: any, b: any) => a.s - b.s), site = sites[0], P = [site.x, site.z], B = S.benchP;
  const g = ev.filter((e: any) => e.k === 'gather' && e.to === 'wood');
  const item = g.map((e: any) => e.it ?? [e.x, e.z, e.g, e.can]), forest = (i: any[]) => !(i[2] < 1.1);   // (driftwood lies below 1.1 m; logs of a felled tree above)
  console.log(`\n== ${file.split('/').pop()} h ${d.hours} raft ${hasRaft ? raft.map((v: number) => v.toFixed(0)) : '-'} site ${JSON.stringify(site)}`);
  const drift = item.filter((i: any) => !forest(i)), logs = item.filter(forest);
  console.log(`gather ${g.length}: driftwood ${drift.length}, inland/log ${logs.length} | driftwood ground m ${q(drift.map((i: any) => i[2]))} | dist bench ${q(drift.map((i: any) => Math.hypot(i[0] - B[0], i[1] - B[1])))} pier ${q(drift.map((i: any) => Math.hypot(i[0] - pier.x, i[1] - pier.z)))} raft ${hasRaft ? q(drift.map((i: any) => Math.hypot(i[0] - raft[0], i[1] - raft[1]))) : '-'} site ${q(drift.map((i: any) => Math.hypot(i[0] - P[0], i[1] - P[1])))} | logs bench ${q(logs.map((i: any) => Math.hypot(i[0] - B[0], i[1] - B[1])))}`);
  const c = ev.filter((e: any) => e.k === 'craft'); console.log(`wood in hand to shaped: metres ${q(c.map((e: any) => e.m))} seconds moving ${q(c.map((e: any) => e.mv))} (all ${q(c.map((e: any) => e.sec))})`);
  const T: Record<string, any> = {}; let w: any = null, piece: any = null, stowed: any[] = [];
  const add = (dest: string, wi: any, D: number[]) => { const t = (T[dest] ??= { n: 0, now: 0, beach: 0, drift: 0, mixed: 0 }); t.n++; if (!wi) return; const a = L(wi, B) + L(B, D), b = L(wi, P) + L(P, D); t.now += a; t.beach += b; t.mixed += Math.min(a, b); if (!forest(wi)) t.drift++; };
  for (const e of ev) {
    if (e.to === 'wood') w = e.it ?? (e.k === 'gather' ? [e.x, e.z, e.g] : null);
    if (e.k === 'craft') { piece = w; w = null; }
    if (e.from === 'piece' || e.from === 'plank') { const D = [e.x, e.z]; if (e.k === 'stow') { stowed.push(piece); T.stow = { n: (T.stow?.n ?? 0) + 1 }; } else add(e.k, piece, e.k === 'deck' ? land : e.k === 'lash' ? raft : D); piece = null; }
    if (e.k === 'take' && e.to === 'piece') piece = stowed.shift() ?? null;
    if (e.from === 'wood' && e.k !== 'craft') T['wood:' + e.k] = { n: (T['wood:' + e.k]?.n ?? 0) + 1 };
  }
  for (const [k, t] of Object.entries(T) as any) console.log(`  ${k}: n ${t.n}${t.now !== undefined ? ` from driftwood ${t.drift} | in-hand walk now ${t.now.toFixed(0)} m, by the beach bench ${t.beach.toFixed(0)} m, whichever is shorter ${t.mixed.toFixed(0)} m` : ''}`);
  let tot = 0, sv = 0; for (const t of Object.values(T) as any) if (t.now) { tot += t.now; sv += t.now - t.mixed; } const walk = Object.entries(d.bud).reduce((s, [, v]: any) => s + v[1], 0);
  console.log(`  total in-hand ${tot.toFixed(0)} m; best saving ${sv.toFixed(0)} m = ${(sv / 0.6 / 60).toFixed(0)} min over ${d.hours} h; Dot walked ${walk.toFixed(0)} m in all: ${(sv / walk * 100).toFixed(1)} %`);
  const ks: Record<string, number> = {}; for (const [k, v] of Object.entries(d.bud) as any) ks[k.split('|')[0]] = (ks[k.split('|')[0]] ?? 0) + v[0] / 3600; { const l = ev.filter((e: any) => e.k === 'lash'), r = l.slice(6), pd = d.st.find((x: any) => x[2] === 'done')?.[0]; let now2 = 0, bb = 0, mx = 0, dr = 0; let ww: any = null, pp: any = null; const st: any[] = []; let i = 0;
    for (const e of ev) { if (e.to === 'wood') ww = e.it ?? [e.x, e.z, e.g]; if (e.k === 'craft') { pp = ww; ww = null; } if (e.k === 'stow') { st.push(pp); pp = null; } if (e.k === 'take') pp = st.shift() ?? null; if (e.k === 'lash') { if (i++ >= 6 && pp) { const a = L(pp, B) + L(B, raft), b = L(pp, P) + L(P, raft); now2 += a; bb += b; mx += Math.min(a, b); if (!forest(pp)) dr++; } pp = null; } }
    console.log(`  REPAIRS after the first six: ${r.length} at h ${r.map((e: any) => e.t.toFixed(0)).join(',')} (pier done h ${pd}); driftwood ${dr}; in-hand now ${now2.toFixed(0)} beach ${bb.toFixed(0)} shorter ${mx.toFixed(0)}; raft losses ${d.storms.map((x: any) => (x.lost.find((y: string) => /筏/.test(y)) ?? '-').replace('筏の部材', '')).join(' ')}`); }
  console.log('  hours by task', Object.entries(ks).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
  let last = ''; console.log('  state [h,hut,pier,bases,posts,deck,raft,house,spare,wood]', d.st.filter((s: any) => { const k = s.slice(2, 7).join() + s[8]; const y = k !== last; last = k; return y; }).map((s: any) => `${s[0]}:${s[1]},${s[2]},${s[3]}/${s[4]}/${s[5]},r${s[6]},h${s[8]},s${s[9]}`).join(' ').slice(0, 1800));
}
process.exit(0);
