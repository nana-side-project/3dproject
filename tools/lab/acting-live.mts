// LAB: one of the four on the real island with its new body (?look=2), followed for a while: a sheet of frames, what it was
// doing, and how far the drawn body stood from the island's own point. Looking and counting only: drawing here is software.
//   node --import tsx tools/lab/acting-live.mts OUTDIR   env: WHO=dot  TIME=10:00  WARM=5 (s before)  EVERY=0.5  N=12  COLS=4  AT=2.6 (m)  SIDE=0.7 (rad)  UP=0.9  SIZE=480x360
//   DO='js'  run in the page first: r (the resident), res (residents), s (seaglass) are at hand;  EXTRA='&act=dot'
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { serve, openBrowser, alone } from './life-guard/browser';
const E = process.env, out = process.argv[2] ?? 'check-results/acting-live', root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [W, H] = (E.SIZE ?? '480x360').split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const s = await serve(root, path.join(root, 'check-results/.vite-isle' + (E.TAG ?? ''))), b = await openBrowser(); let bad = 0;
try {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); await alone(ctx, s.base); const p = await ctx.newPage(); p.setDefaultTimeout(900000);
  p.on('pageerror', (e: any) => { bad++; console.log('ERR', e.message); }); p.on('console', (m: any) => { if (/acting:/.test(m.text()) || m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) { bad++; console.log('CONSOLE', m.text().slice(0, 600)); } });
  // (the software renderer paints only the last frames before a picture: all else goes on as ever)
  await p.addInitScript({ content: `window.__paint = false; for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer']) { const m = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (window.__paint) m.apply(this, a); }; }` });
  await p.goto(`${s.base}/?look=2&tier=${E.TIER ?? 'medium'}&debug&lab&nopip&time=${E.TIME ?? '10:00'}&wx=${E.WX ?? 'clear'}${E.EXTRA ?? ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!((window as any).seaglass?.cur?.residents?.acting?.settled), null, { timeout: 900000 });
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  const who = E.WHO ?? 'dot', shots: string[] = [], step = Number(E.EVERY ?? 0.5), N = Number(E.N ?? 12);
  const go = (sec: number, draw: boolean) => p.evaluate(`(() => { const s = window.seaglass, res = s.cur.residents, r = res.list.find((q) => q.id === '${who}'), A = res.acting, o = A.actors.get('${who}'), n = Math.max(1, Math.round(${sec} * 30));
    const aim = () => { const g = o ? o.ground : r.pos, x = g.x, z = g.z, y = o ? o.ground.y : r.pos.y, h = ${E.H ?? 0.55}, a = (window.__yaw ??= r.head + ${E.SIDE ?? 0.7}), f = [x + Math.sin(a) * ${E.AT ?? 2.6}, 0, z + Math.cos(a) * ${E.AT ?? 2.6}]; f[1] = Math.max(y, s.cur.loc.f(f[0], f[2])) + ${E.UP ?? 0.9}; const d = [x - f[0], y + h - f[1], z - f[2]], l = Math.hypot(...d); s.aim(f, Math.atan2(-d[0], -d[2]), Math.asin(d[1] / l)); };
    let off = 0; aim(); for (let i = 0; i < n; i++) { if (i >= n - 2) aim(); window.__paint = ${draw} && i >= n - 2; s.advance(1, 1 / 30); if (o) off = Math.max(off, Math.hypot(o.stance.x - r.pos.x, o.stance.z - r.pos.z)); }
    window.__paint = false; const S = A.snaps.get('${who}').s; return { task: S.kind, act: S.act, t: +S.t.toFixed(1), dur: S.dur > 1e8 ? 'open' : +S.dur.toFixed(1), hold: S.holding, off: +off.toFixed(2), togo: +S.togo.toFixed(1), hidden: S.hidden, miss: o ? o.miss.map((q) => +q.toFixed(3)) : null, count: A.count() }; })()`);
  console.log(await p.evaluate(`(() => { const s = window.seaglass; s.endOpening?.(); s.hold(true); return [...s.cur.residents.acting.actors.keys()].join(); })()`)); await go(0.2, false);
  // (THEN: a second thing to do, half the warming up later — once the island has answered the first)
  const act = async (what: string) => console.log('DO', await p.evaluate(`(() => { const s = window.seaglass, res = s.cur.residents, r = res.list.find((q) => q.id === '${who}'); ${what}; window.__yaw = undefined; return [r.pos.x, r.pos.z, r.task?.kind]; })()`));
  if (E.DO) await act(E.DO); await go(Number(E.WARM ?? 5) / 2, false); if (E.THEN) await act(E.THEN); await go(Number(E.WARM ?? 5) / 2, false); await p.evaluate('window.__yaw = undefined');
  for (let i = 0; i < N; i++) { const q = await go(step, true); const f = path.join(out, `${who}-${String(i).padStart(3, '0')}.png`); await p.screenshot({ path: f }); shots.push(f); console.log(i, JSON.stringify(q)); }
  console.log('time', Math.round(performance.now() / 1000));
  await ctx.close();
  const c2 = await b.newContext({ viewport: { width: W * Number(E.COLS ?? 4), height: H * Math.ceil(N / Number(E.COLS ?? 4)) } }), q = await c2.newPage();
  await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${E.COLS ?? 4},${W}px)">${shots.map((f) => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" width=${W} height=${H}>`).join('')}`); await q.screenshot({ path: path.join(out, `${who}-sheet.png`) }); for (const f of shots) fs.unlinkSync(f);
} finally { await b.close(); await s.close(); }
process.exit(bad ? 1 : 0);
