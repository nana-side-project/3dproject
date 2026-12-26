// LAB: the long watch (DESIGN.md 6.1 T15, 6.2): hours of the real island with the new bodies, without drawing, and what each of
// the four was seen to do: small deeds, reactions, lines, and how much of the time there was nothing but standing.
//   node --import tsx tools/lab/acting/long-watch.mts [hours, 1]     env: TIME=09:00  WX=clear  DT=0.1  OUT=file.json
// Fails when a deed was shown more than 6 times in an hour, a signature more than twice, or the same again within 4 minutes.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { serve, openBrowser, alone } from '../life-guard/browser';
const E = process.env, hours = Number(process.argv[2] ?? 1), dt = Number(E.DT ?? 0.1), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const s = await serve(root, path.join(root, 'check-results/.vite-watch' + (E.TAG ?? ''))), b = await openBrowser(); let bad = 0;
try {
  const ctx = await b.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1 }); await alone(ctx, s.base); const p = await ctx.newPage(); p.setDefaultTimeout(900000);
  p.on('pageerror', (e: any) => { bad++; console.log('ERR', e.message); }); p.on('console', (m: any) => { if (/acting:/.test(m.text())) { bad++; console.log(m.text().slice(0, 400)); } });
  // (an island well on in its life, as the life check begins with)
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'tools/lab/life-guard/start.json.gz'))).toString()), store = Array.isArray(start.store) ? start.store : Object.entries(start.store ?? {});
  await p.addInitScript({ content: `for (const [k, v] of ${JSON.stringify(store)}) localStorage.setItem(k, v);` });
  await p.addInitScript({ content: `for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer']) WebGL2RenderingContext.prototype[k] = function () {};` });
  await p.goto(`${s.base}/?look=2&tier=low&debug&lab&nopip&time=${E.TIME ?? '09:00'}&wx=${E.WX ?? 'clear'}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!((window as any).seaglass?.cur?.residents?.acting?.settled), null, { timeout: 900000 });
  await p.evaluate(`(() => { const s = window.seaglass; s.endOpening?.(); s.hold(true); const A = s.cur.residents.acting; window.__w = {}; window.__T = 0;
    // (only the residents are gone through, with the island's own time going on; the eye stays among them, or the far ones rest)
    const R = s.cur.residents, was = R.update.bind(R); let args = null; R.update = (...a) => { args = a; was(...a); }; s.advance(1, 0.05); const m0 = args[1]; s.advance(1, 0.05); const rate = (args[1] - m0) / 0.05; R.update = was; let ms = args[1]; const eye = args[2].clone();
    window.__go = (d) => { ms += rate * d; let n = 0; eye.set(0, 0, 0); for (const r of R.list) if (Math.abs(r.pos.x) < 400) { eye.add(r.pos); n++; } eye.multiplyScalar(1 / Math.max(1, n)); eye.y += 3; was(d, ms, eye, []); }; window.__rate = rate; window.__where = () => R.list.map((r) => r.id + ' ' + (r.task?.kind ?? '-') + ' ' + r.act + ' ' + r.pos.x.toFixed(0) + ',' + r.pos.z.toFixed(0) + (r.model.root.visible ? '' : ' far')).join(' | ');
    for (const r of R.list) Object.defineProperty(r.model.root, 'visible', { get: () => !(r.task?.kind === 'voyage' && r.task.data?.started), set() {} });
    for (const [id, a] of A.actors) { const P = a.parts; P.deeds.log = []; const W = __w[id] = { deeds: P.deeds.log, acts: [], lines: [], sec: {}, still: 0, stillest: 0, last: null, line: null, cur: null, n: 0 };
       } })()`);
  const t0 = performance.now(), chunk = 60, N = Math.round(hours * 3600 / chunk);
  for (let i = 0; i < N; i++) { if (E.WHERE) console.log(i * chunk, await p.evaluate('__where()'));
   await p.evaluate(`(() => { const s = window.seaglass, A = s.cur.residents.acting; for (let k = 0; k < ${Math.round(chunk / dt)}; k++) { __go(${dt}); __T += ${dt};
    for (const [id, a] of A.actors) { const W = __w[id], q = A.snaps.get(id).s, c = a.parts.react.now; if (c && c !== W.cur) W.acts.push({ kind: c.e.kind, size: c.e.size, at: __T }); W.cur = c; W.n += ${dt}; const k2 = q.hidden ? 'unseen' : q.line ? 'speaks' : q.act === 'sleep' ? 'asleep' : q.speed > 0.02 ? 'walks' : q.kind && q.arrived ? 'at ' + q.kind : 'stands'; W.sec[k2] = (W.sec[k2] ?? 0) + ${dt};
      if (k2 === 'stands' && !a.parts.deeds.on) { W.still += ${dt}; W.stillest = Math.max(W.stillest, W.still); } else W.still = 0; if (q.line && q.line.act !== W.line) W.lines.push(q.line.act); W.line = q.line ? q.line.act : null; } } })()`); }
  console.log('the island goes on by', await p.evaluate('__rate'), 'ms a second');
  const W: any = await p.evaluate('__w'), tally = (l: string[]) => Object.entries(l.reduce((o: any, k) => (o[k] = (o[k] ?? 0) + 1, o), {})).sort((a: any, b: any) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';
  for (const [id, w] of Object.entries(W) as [string, any][]) {
    console.log(`\n${id}: ${(w.n / 3600).toFixed(1)} h`); console.log('  time    ' + Object.entries(w.sec).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]: any) => `${k} ${(100 * v / w.n).toFixed(0)}%`).filter((x) => !/ 0%/.test(x)).join(', '));
    console.log('  deeds   ' + tally(w.deeds.map((d: any) => d.name))); console.log('  shown   ' + tally(w.acts.map((d: any) => `${d.kind}/${d.size}`))); console.log('  lines   ' + tally(w.lines)); console.log(`  longest stand without a deed: ${w.stillest.toFixed(0)} s`);
    const by = new Map<string, number[]>(); for (const d of w.deeds) (by.get(d.name) ?? by.set(d.name, []).get(d.name)!).push(d.at);
    for (const [name, at] of by) if (at.some((x, i) => i && x - at[i - 1] < 235)) { bad++; console.log(`  NG ${name}: again within 4 minutes`); }
    for (const [name, at] of by) for (let i = 0; i < at.length; i++) { const n = at.filter((x) => x >= at[i] && x < at[i] + 3600).length, most = name[0] === '*' ? 2 : 6; if (n > most) { bad++; console.log(`  NG ${name}: ${n} times in an hour`); break; } }
  }
  console.log(`\n${hours} h in ${((performance.now() - t0) / 1000).toFixed(0)} s; ${bad ? bad + ' faults' : 'no fault'}`); if (E.OUT) { for (const w of Object.values(W) as any[]) { delete w.cur; delete w.last; } fs.writeFileSync(E.OUT, JSON.stringify(W)); };
} finally { await b.close(); await s.close(); }
process.exit(bad ? 1 : 0);
