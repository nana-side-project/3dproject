// LAB: the residents' new bodies on the real island, in its own light: pictures, and what a frame hands to the GPU with
// and without them. For looking and counting only (the drawing here is software: no frame rate).
//   node --import tsx tools/lab/acting-isle.mts OUTDIR   env: IDS=kame,dot  TIMES=12:00,20:30  VIEWS=near,shade  TIER=high  SIZE=960x540  SCALE=1  COUNT=1 (counts, cost of the joints)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { serve, openBrowser, alone } from './life-guard/browser';
const E = process.env, out = process.argv[2] ?? 'check-results/acting', root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [W, H] = (E.SIZE ?? '960x540').split('x').map(Number), ids = (E.IDS ?? 'kame').split(','); fs.mkdirSync(out, { recursive: true });
const s = await serve(root, path.join(root, 'check-results/.vite-isle')), b = await openBrowser(); let bad = 0;
try { await Promise.all((E.TIMES ?? '12:00').split(',').map(async (time) => {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(E.SCALE ?? 1) }); await alone(ctx, s.base); const p = await ctx.newPage(); p.setDefaultTimeout(900000);
  p.on('pageerror', (e: any) => { bad++; console.log('ERR', e.message); }); p.on('console', (m: any) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) { bad++; console.log('CONSOLE', m.text().slice(0, 1500)); } });
  await p.addInitScript({ content: `{ const G = window.__gl = { calls: 0, tris: 0 }, P = WebGL2RenderingContext.prototype, w = (n, c, k) => { const o = P[n]; P[n] = function (...x) { G.calls++; if (x[0] === 4) G.tris += x[c] / 3 * (k ? x[k] : 1); return o.apply(this, x); }; }; w('drawElements', 1, 0); w('drawArrays', 2, 0); w('drawElementsInstanced', 1, 4); w('drawArraysInstanced', 2, 3); }` });
  await p.goto(`${s.base}/?look=2&tier=${E.TIER ?? 'high'}&debug&lab&nopip&time=${time}&wx=clear${E.EXTRA ?? ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!((window as any).seaglass?.cur?.residents), null, { timeout: 900000 });
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  const got = await p.evaluate(`(async () => { const { loadBody } = await import('/src/robots/acting/bodies.ts'); const s = window.seaglass; s.endOpening?.(); s.hold(true); const g = (x, z) => s.cur.loc.f(x, z), ids = ${JSON.stringify(ids)}, B = [];
    for (const id of ids) B.push(await loadBody(id, '/')); window.__B = B;
    const open = [${E.AT ?? '66,-136'}]; let n = 0; for (const b of B) { const x = open[0] + (n++ - (B.length - 1) / 2) * 1.5, z = open[1]; b.root.position.set(x, g(x, z), z); b.root.rotation.y = ${E.TURN ?? 0.5}; s.cur.group.add(b.root); b.root.updateMatrixWorld(true); }
    window.__open = open; const r = B.map((b) => ({ id: b.id, tris: b.tris, parts: b.parts.map((p) => p.length), joints: b.parts[0][0].skeleton.bones.length }));
    return r; })()`); console.log(time, JSON.stringify(got));
  for (const v of (E.VIEWS ?? 'near').split(',')) {
    const c = await p.evaluate(`(async () => { const s = window.seaglass, G = window.__gl, [x, z] = window.__open, g = (a, b) => s.cur.loc.f(a, b), y = g(x, z), V = { near: [1.5, 1.0, 2.1, .32], close: [.75, .62, 1.15, .3], low: [2.2, .55, 1.6, .35], side: [2.6, .9, -.6, .35], back: [-1.6, 1.2, -2.2, .3], far: [5, 2.5, 8, .4], wide: [9, 5, 14, .3] }['${v}'];
      const f = [x + V[0], Math.max(y, g(x + V[0], z + V[2])) + V[1], z + V[2]], d = [x - f[0], y + V[3] - f[1], z - f[2]], l = Math.hypot(...d); s.aim(f, Math.atan2(-d[0], -d[2]), Math.asin(d[1] / l)); s.advance(2, 0.05);
      const count = () => { G.calls = G.tris = 0; s.advance(1, 0); return { calls: G.calls, tris: Math.round(G.tris) }; }, on = count(); for (const b of window.__B) b.root.visible = false; const off = count(); for (const b of window.__B) b.root.visible = true; s.advance(1, 0);
      return { on, off, sun: +s.U.uAirSun.value.y.toFixed(2), night: +s.U.uNight.value.toFixed(2) }; })()`);
    const f = path.join(out, `${ids.join('-')}-${time.replace(':', '')}-${v}.png`); await p.screenshot({ path: f }); console.log(time, v, JSON.stringify(c), f);
  }
  if (E.COUNT) console.log(time, JSON.stringify(await p.evaluate(`(() => { const o = []; for (const b of window.__B) { const m = b.parts[0][0], bones = m.skeleton.bones, t0 = performance.now(); for (let k = 0; k < 3000; k++) { for (const j of bones) j.rotation.x += 1e-6; b.root.updateMatrixWorld(true); m.skeleton.update(); } o.push(b.id + ' joints and skeleton ' + ((performance.now() - t0) / 3).toFixed(1) + ' us'); } return o; })()`)));
  await ctx.close();
})); } finally { await b.close(); await s.close(); }
process.exit(bad ? 1 : 0);
