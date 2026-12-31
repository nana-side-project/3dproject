// LAB: what run.mts wrote, as the table the film's first stage is judged by (the redesign's section 6): for each file and for all of them.
// Usage: npx tsx tools/lab/film/table.mts a.json.gz b.json.gz ...     (LIST=1: the deeds taken up that were not kept)
import fs from 'node:fs'; import zlib from 'node:zlib';
// (as in the measure of today's camera: at rest, and what is no deed of its own)
const REST = new Set('sleep charge rest nap float idle study-rest study-pause bask groom look wander shelter ponder after review approach fire shiver doze'.split(' ')), BODY = new Set(['place', 'figure', 'face', 'hands']), OWN = new Set(['glance', 'talk', 'fish', 'shown', 'show', 'recheck', 'work', 'hands', 'fire']);
const add = (a: any, b: any) => { for (const [k, v] of Object.entries(b)) a[k] = Array.isArray(v) ? (a[k] ?? []).concat(v) : (a[k] ?? 0) + (v as number); return a; };
function count(f: any) {
  const n: any = { hours: f.hours, cuts: f.cuts.length, lens: [], taken: 0, late: 0, kept: 0, whole: 0, vain: 0, broken: 0, letgo: 0, waits: 0, deeds: 0, dWhole: 0, dAny: 0, land: 0, follow: 0, ahead: 0, pairs: 0, same: 0, close: 0, sec: 0, sky: 0, sea: 0, isle: 0, isleN: 0, turn: 0, turnSeen: 0, farTurn: 0, farSeen: 0, deedLand: 0, faceLand: 0, seenLand: 0, faceTurn: 0, faceSeen: 0, abab: 0, cold: 0, empty: 0, bouts: 0, lost: 0, bridges: f.stats.bridges, seenDeed: 0, afterFace: 0, afterN: 0 }, rows: any[] = f.rows, at = new Map(rows.map((r) => [r.t, r])), D = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const shots: any[] = []; let was = ''; for (const q of rows) { if (!q.s) continue; const k = `${q.s[0]} ${q.s[3] < (shots.at(-1)?.age ?? 0) ? q.t : ''}`; if (q.s[0] !== shots.at(-1)?.id || q.s[3] < shots.at(-1).age) { const p = q.s[2] && q.r[q.s[2]]; shots.push({ id: q.s[0], size: q.s[1], who: q.s[2], t: q.t, n: 0, d: p && q.e ? D(q.e, [p[5], p[6], p[7]]) : 0 }); } const s = shots.at(-1); s.n++; s.age = q.s[3]; was = k; }
  for (const s of shots) if (s.d && s.d < 1.05 && s.size === 'figure') s.d = 4.5;   // (cam2's own picture: its usual way off)
  n.lens = shots.map((s) => s.n); n.isleN = shots.filter((s) => s.size === 'island').length;
  shots.forEach((s, i) => { const p = shots[i - 1]; if (p && s.who && p.who === s.who && BODY.has(s.size) && BODY.has(p.size)) { n.pairs++; if (Math.abs(s.d - p.d) < 0.6) n.same++; } const k = (x: any) => `${x.size} ${x.who || x.id}`; if (i > 2 && k(s) === k(shots[i - 2]) && k(p) === k(shots[i - 3]) && k(s) !== k(p)) n.abab++; });
  let look: any = {}; for (const q of rows) {
    if (!q.s) continue; n.sec++; const [id, size, who, , lost] = q.s, r = q.r[who]; if (lost > 2) n.lost++; if (!id.includes('/')) n.sky++; if (size === 'island') n.isle++; if (q.sea) n.sea++; if (size === 'face' || size === 'hands') n.close++;
    if (r && BODY.has(size) && !r[8]) { n.land++; if (r[0] && !r[1]) { if (/\/(comes|arrives|target)/.test(id)) n.ahead++; else n.follow++; } }
    if (r && (size === 'face' || size === 'figure') && OWN.has(r[3]) && r[4] && look.who === who && look.id === id && (!look.at || D(look.at, r[4]) > 2.5)) { n.turn++; let ok = 0; for (let k = 1; k <= 8; k++) { const z = at.get(q.t + k); if (z?.s?.[1] === 'seen' && z.s[2] === who) ok = 1; } n.turnSeen += ok; if (r[3] !== 'hands' && r[3] !== 'work') { n.farTurn++; n.farSeen += ok; } if (size === 'face') { n.faceTurn++; n.faceSeen += ok; } }
    look = { who, id, at: r && r[3] !== 'way' ? r[4] : look.at };
  }
  const on = (who: string, a: number, b: number, sizes = BODY) => { let k = 0, m = 0; for (let t = Math.ceil(a); t <= b; t++) { const q = at.get(t); if (!q) continue; m++; if (q.s?.[2] === who && sizes.has(q.s[1])) k++; } return [k, m]; }, ALL = new Set([...BODY, 'seen']);
  for (const k of f.tasks) if (!REST.has(k.kind) && k.at !== null && k.end && !k.wet) { n.deeds++; const a = on(k.who, k.at - 3, k.at + 3)[0] >= 3, d = on(k.who, k.at, k.end)[0] >= Math.min(5, 0.6 * Math.max(1, k.end - k.at)), e = on(k.who, k.end - 2, k.end + 4)[0] >= 3; if (a && d && e) n.dWhole++; if (on(k.who, k.at, k.end)[0]) n.dAny++; }
  for (const d of f.deeds) {
    const s = (d.at - f.begin) / 1000; if (d.how === 'let go') { n.letgo++; continue; } if (d.how === 'vain') { n.vain++; n.waits++; if (process.env.LIST) console.log('  vain', s, d.who, d.kind, d.to); continue; }
    const k = f.tasks.find((x: any) => x.who === d.who && x.kind === d.kind && x.set <= s + 1 && (x.end ?? 1e9) >= s && Math.abs(x.x - d.x) < 3 && Math.abs(x.z - d.z) < 3); if (!k || k.at === null || !k.end) continue; if (d.late) { n.late++; continue; } n.waits++; n.taken++;
    const aft = f.tasks.find((x: any) => x.who === d.who && x.set >= k.end - 0.6 && x.set <= k.end + 1 && ['after', 'review'].includes(x.kind)), z = Math.min(aft?.end ?? k.end + 5, k.end + 13), [a, m] = on(d.who, Math.max(k.set, k.at - 15, s), z, ALL); if (a >= 0.95 * m) n.kept++; else { if (d.how === 'broken') n.broken++; if (process.env.LIST) console.log(`  not kept ${Math.round(k.at)} ${d.who} ${d.kind} ${a}/${m} ${d.how} ${d.by ?? ''}`); }
    const fa = on(d.who, k.end, z, new Set(['face']))[0] >= 2 ? 1 : 0, se = on(d.who, k.at - 15, z, new Set(['seen', 'hands']))[0] >= 3 ? 1 : 0; n.afterN++; n.afterFace += fa; n.seenDeed += se; if (!k.wet) { n.deedLand++; n.faceLand += fa; n.seenLand += se; }
  }
  n.cold = f.events.filter((e: any) => /体が冷えた/.test(e.x)).length; return n;
}
const pc = (a: number, b: number) => (b ? `${Math.round(100 * a / b)} %` : '-');
function print(name: string, n: any) {
  const l = n.lens.slice().sort((a: number, b: number) => a - b), q = (p: number) => l[Math.floor(p * (l.length - 1))]; console.log(`== ${name}: ${n.hours.toFixed(1)} h, ${n.cuts} cuts (${(n.cuts / n.hours).toFixed(0)} an hour); lengths 10/50/90 % ${q(0.1)}/${q(0.5)}/${q(0.9)} s, longest ${l.at(-1)}, under 4 s ${l.filter((x: number) => x < 4).length}, over 2 min ${l.filter((x: number) => x > 120).length}`);
  console.log(`taken-up deeds, 15 s before to the end of after ${n.kept} of ${n.taken} = ${pc(n.kept, n.taken)} (broken off ${n.broken}; let go in time ${n.letgo}; joined late ${n.late}); of them with what it looks at ${pc(n.seenDeed, n.afterN)}, with the face after ${pc(n.afterFace, n.afterN)}; ashore ${pc(n.seenLand, n.deedLand)} and ${pc(n.faceLand, n.deedLand)} of ${n.deedLand}`);
  console.log(`all land deeds whole ${n.dWhole} of ${n.deeds} = ${pc(n.dWhole, n.deeds)} (some of it ${pc(n.dAny, n.deeds)})`);
  console.log(`land pictures on the way ${pc(n.follow + n.ahead, n.land)}: gone along with ${pc(n.follow, n.land)}, waited for ahead ${pc(n.ahead, n.land)}`);
  console.log(`same-distance neighbours ${n.same} of ${n.pairs} = ${pc(n.same, n.pairs)}; face or hands ${pc(n.close, n.sec)} of the time`);
  console.log(`gaze turns followed by what is seen ${n.turnSeen} of ${n.turn} = ${pc(n.turnSeen, n.turn)}; of those away from its own hands ${n.farSeen} of ${n.farTurn} = ${pc(n.farSeen, n.farTurn)}; on a face ${n.faceSeen} of ${n.faceTurn} = ${pc(n.faceSeen, n.faceTurn)}`);
  console.log(`island, sea, sky ${pc(n.sky + n.sea, n.sec)} (sky2 ${pc(n.sky, n.sec)}, the sea as one sees it ${pc(n.sea, n.sec)}); the whole island ${n.isleN} times = ${(n.isleN / n.hours).toFixed(1)} an hour`);
  console.log(`same two pictures in turn ${n.abab}; waits in vain ${n.vain} of ${n.waits} = ${pc(n.vain, n.waits)}; picture lost over 2 s ${pc(n.lost, n.sec)}; through the sky ${(n.bridges / n.hours).toFixed(1)} an hour; Rakko cold ${n.cold}`);
}
const all: any = {}; for (const p of process.argv.slice(2)) { const f = JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString()), n = count(f); print(`${f.name} (${f.start}, ${new Date(f.begin + 9 * 3.6e6).toISOString().slice(5, 16)}, seed ${f.seed}, lens ${f.lens}, life ${f.hash})`, n); add(all, n); } if (process.argv.length > 3) print('all', all);
