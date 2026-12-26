// LAB: the island's sea from land and air, at fixed places on the beach nearest Dot's home (found the same way every
// time), in the lights a day and a night bring. For the look-2 sea (render/sea2.ts): before and after, stills or a run
// of frames.
// Usage (a build served at PORT): node tools/lab/sea.cjs
//   PORT 4174, OUT sea, TAG now, TIER high, SIZE 1280x720, LOOK 2, Q '' (more of the address, e.g. '&sealevel=-0.6'),
//   SCENES morning,noon,...  POSES beach,along,edge,...  SEQ 0 (n: that many frames, STEP s apart, as TAG-…-000.jpg)
const { chromium } = require('playwright');
const fs = require('fs');
const E = process.env;
const SCENES = {
  morning: 'date=2026-06-15&time=07:20&wx=clear', late: 'date=2026-06-15&time=09:40&wx=clear', noon: 'date=2026-06-15&time=12:00&wx=clear',
  evening: 'date=2026-06-15&time=19:00&wx=clear', dusk: 'date=2026-06-15&time=19:40&wx=clear', overcast: 'date=2026-06-15&time=11:00&wx=cloudy',
  rain: 'date=2026-06-15&time=11:00&wx=rain', storm: 'date=2026-06-15&time=14:00&wx=storm',
  moonlit: 'date=2026-12-24&time=22:30&wx=clear', moonset: 'date=2026-12-24&time=04:40&wx=clear', moonless: 'date=2026-06-15&time=23:30&wx=clear', winter: 'date=2026-12-24&time=10:00&wx=clear',
};
(async () => {
  const OUT = E.OUT || 'sea', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '1280x720').split('x').map(Number);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ ...(E.CHROME ? { executablePath: E.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const sc of (E.SCENES || 'late').split(',')) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), p = await ctx.newPage();
    p.setDefaultTimeout(1800000); p.on('pageerror', (e) => console.log('ERR', e.message));
    p.on('console', (m) => { if (m.type() === 'error' && /WebGL|Shader|GL_/.test(m.text())) console.log('GL', m.text().slice(0, 900)); });
    const t0 = Date.now();
    await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip&look=${E.LOOK || '2'}&${SCENES[sc]}${E.Q || ''}#planet`, { waitUntil: 'commit' });
    await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.shore), null, { timeout: 600000 });
    await p.addStyleTag({ content: 'body > *:not(canvas){visibility:hidden!important}' });
    const poses = await p.evaluate(() => {
      const s = window.seaglass; s.endOpening?.(); s.hold(true);
      const f = (x, z) => s.cur.loc.f(x, z), look = (from, at) => { const d = at.map((v, i) => v - from[i]), l = Math.hypot(...d); return { pos: from, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
      // the waterline straight out from Dot's home toward the south-west, and the way the shore runs there
      const line = (a) => { let r = 40; while (f(61 + Math.cos(a) * r, -145 + Math.sin(a) * r) > 0) r += 0.25; return [61 + Math.cos(a) * r, -145 + Math.sin(a) * r]; };
      // (of the ways out, the one whose beach is the most open: the fewest trees behind it and along it)
      const T = s.cur.T, open = (a) => { const w = line(a), dx = Math.cos(a), dz = Math.sin(a); let c = 0; for (let b = 1; b < 14; b += 2) for (let q = -24; q <= 24; q += 4) c += T.landCover(w[0] - dx * b - dz * q, w[1] - dz * b + dx * q).can > 0.15 ? 1 : 0; return c; };
      let A = 2.2, bc = 1e9; for (let a = 0.8; a < 3.3; a += 0.05) { const c = open(a) + Math.abs(a - 2) * 6; if (c < bc) { bc = c; A = a; } }
      const w = line(A), u = line(A + 0.12), t0 = [u[0] - w[0], u[1] - w[1]], tl = Math.hypot(...t0), al = [t0[0] / tl, t0[1] / tl];
      let out = [-al[1], al[0]]; if (f(w[0] + out[0] * 6, w[1] + out[1] * 6) > f(w[0] - out[0] * 6, w[1] - out[1] * 6)) out = [-out[0], -out[1]];
      const at = (o, a, y, ground = true) => { const x = w[0] + out[0] * o + al[0] * a, z = w[1] + out[1] * o + al[1] * a; return [x, (ground ? Math.max(f(x, z), 0) : 0) + y, z]; };
      return {
        beach: look(at(-9, 0, 1.5), at(20, 6, 0, false)), along: look(at(-2.5, 0, 1.4), at(1.5, 16, 0, false)), edge: look(at(-2.2, 0, 1.3), at(0.9, 1.2, 0, false)),
        out: look(at(-4, 0, 1.6), at(200, 0, -4, false)), back: look(at(16, -4, 2.2, false), at(-4, 4, 0.6, false)), air: look(at(6, -34, 17, false), at(4, 14, 0, false)),
        high: look(at(60, -160, 110, false), at(0, 20, 0, false)), split: look(at(7, 0, 0.02, false), at(-4, 5, 0.5, false)), splitout: look(at(9, 0, 0.0, false), at(40, 8, 0.0, false)),
      };
    });
    console.log(sc, 'loaded', ((Date.now() - t0) / 1000).toFixed(0), 's');
    for (const name of (E.POSES || 'beach,along,edge,air').split(',')) {
      const q = poses[name]; if (!q) { console.log('no pose', name); continue; }
      const t1 = Date.now(), n = +(E.SEQ || 0);
      if (name.startsWith('split')) await p.evaluate((q) => { q.pos[1] = window.seaglass.swellAt?.(q.pos[0], q.pos[2]) ?? q.pos[1]; }, q);
      await p.evaluate((q) => { const s = window.seaglass; s.aim(q.pos, q.yaw, q.pitch); s.advance(+(window.__N || 2), 0.4); }, q);
      const shot = (file) => p.screenshot({ path: file, ...(file.endsWith('jpg') ? { quality: 88, type: 'jpeg' } : {}) });
      if (!n) await shot(`${OUT}/${TAG}-${sc}-${name}.png`);
      else for (let i = 0; i < n; i++) { await p.evaluate((st) => { const s = window.seaglass; s.sea2Mats()[0].uniforms.uTime.value += st; s.advance(1, 0.03); }, +(E.STEP || 0.2)); await shot(`${OUT}/${TAG}-${sc}-${name}-${String(i).padStart(3, '0')}.jpg`); }
      const info = await p.evaluate(() => window.seaglass.sea2?.() ?? null);
      console.log(' ', name, q.pos.map((v) => v.toFixed(1)).join(','), ((Date.now() - t1) / 1000).toFixed(0), 's', info ? JSON.stringify(info) : '');
    }
    await ctx.close();
  }
  await b.close();
})();
