// LAB: the residents' island's reef in look 2 (src/render/reef2.ts) seen close: one colony or rock of each kind, from DIST m, with today's shape
// of it beside. Usage (a build at PORT): node tools/lab/reef2-close.cjs   (env ONLY thicket,brain..., DIST 2.2, OUT, TAG, TIME, SIZE, MODES new,today, EXTRA)
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const E = process.env, OUT = E.OUT || 'reef', [W, H] = (E.SIZE || '640x400').split('x').map(Number); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(300000); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 900)); });
  await p.goto(`http://localhost:${E.PORT || 4175}/?tier=${E.TIER || 'high'}&debug&lab&nopip&time=${E.TIME || '12:00'}&wx=clear&look=2${E.EXTRA || ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.seaglass?.cur?.fish); await p.evaluate(() => { const s = window.seaglass; s.endOpening?.(); s.hold(true); });
  await p.waitForFunction(() => window.seaglass.cur.reef2?.loaded);
  const states = await p.evaluate(() => { const by = window.__by = {}; for (const c of window.seaglass.cur.cells) { if (!c.r2) continue; window.seaglass.cur.reef2.has(c); for (const q of c.r2.parts ?? []) for (const i of q.ids) { const M = q.M, o = i * 16, s = q.size[i], w = [M[o + 12], M[o + 13], M[o + 14], s, q.kind.R]; (by[q.kind.spec.file + '.' + q.kind.spec.state] ??= []).push(w); } } return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])); });
  console.log(JSON.stringify(states));
  for (const k of Object.keys(states)) {
    if (E.ONLY && !E.ONLY.split(',').some((q) => k.includes(q))) continue;
    for (const mode of (E.MODES || 'new,today').split(',')) {
      const png = await p.evaluate(({ k, mode, D }) => {
        const s = window.seaglass, g = s.cur.loc.f, L = window.__by[k].filter((q) => q[1] < -1.6).sort((a, b) => Math.abs(a[3] - 1) - Math.abs(b[3] - 1)); let best = null;
        for (const q of L.slice(0, 60)) for (let a = 0; a < 6.28 && !best; a += 0.4) { const d = D * Math.max(0.35, q[3] * q[4]), x = q[0] + Math.cos(a) * d, z = q[2] + Math.sin(a) * d, y = q[1] + 0.45 * d; if (g(x, z) < y - 0.35 && y < -0.5) best = [x, y, z, q]; }
        if (!best) return null; const [x, y, z, q] = best, dx = q[0] - x, dy = q[1] + 0.3 * q[3] * q[4] - y, dz = q[2] - z;
        s.cur.reef2.on = mode === 'new'; s.aim([x, y, z], Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))); s.advance(2, 0.05);
        const src = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
      }, { k, mode, D: +(E.DIST || 2.2) });
      if (png) fs.writeFileSync(`${OUT}/${E.TAG || 'c'}-${k}-${mode}.jpg`, Buffer.from(png, 'base64')); else console.log('no place for', k);
    }
  }
  await b.close();
})().catch((e) => { console.log('stopped:', e.message.slice(0, 200)); process.exit(1); });
