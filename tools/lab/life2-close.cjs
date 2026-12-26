// LAB: the residents' island's sea animals in look 2 (src/render/life2.ts) seen close from the side, one of each kind, with today's shape of the
// same one at the same moment beside. Usage (a build at PORT): node tools/lab/life2-close.cjs   (env ONLY chromis,moray..., DIST body lengths 1.5, OUT,
// TAG, TIME, SIZE, MODES new,today, MANTA 1 a manta called by)
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const E = process.env, OUT = E.OUT || 'life', [W, H] = (E.SIZE || '640x400').split('x').map(Number); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(300000); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 1500)); });
  await p.goto(`http://localhost:${E.PORT || 4175}/?tier=${E.TIER || 'high'}&debug&lab&nopip&time=${E.TIME || '12:00'}&wx=clear&look=2${E.EXTRA || ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.seaglass?.cur?.fish); await p.evaluate(() => { const s = window.seaglass; s.endOpening?.(); s.hold(true); });
  await p.waitForFunction(() => window.seaglass.cur.life2?.loaded && window.seaglass.cur.reef2?.loaded);
  await p.evaluate(() => { const s = window.seaglass, g = s.cur.loc.f; for (let r = 20; r < 700; r += 6) for (let a = 0; a < 6.28; a += 0.12) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = g(x, z); if (h < -4 && h > -6) { s.aim([x, h + 2, z], 0.4, -0.1); s.advance(4, 0.05); return; } } });   // (all of them in their places)
  if (E.MANTA) console.log('manta', await p.evaluate(() => { const s = window.seaglass, g = s.cur.loc.f, p = s.drone.pos; for (let r = 60; r < 900; r += 40) for (let a = 0; a < 6.28; a += 0.3) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (g(x, z) > -9) continue; p.set(x, -5, z); for (const [fx, fz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (s.cur.rare.start('mantapass', { ...s.cur.eco.env, night: 0 }, p, fx, fz)) { s.aim([x, -5, z], 0, 0); s.advance(1, 0.05); return `at ${x | 0}, ${z | 0}`; } } return 'none came'; }));
  const states = await p.evaluate(() => { const L = window.seaglass.cur.life2; return [...new Set([...L.all].map((l) => l.file + '.' + l.state))].map((s) => s + (([...L.made.keys()].some((l) => l.file + '.' + l.state === s)) ? '' : ' (not made)')); });
  console.log(states.join(', '));
  for (const k of states) {
    if (E.ONLY && !E.ONLY.split(',').some((q) => k.includes(q))) continue;
    for (const mode of (E.MODES || 'new,today').split(',')) {
      const png = await p.evaluate(({ k, mode, D, W, H }) => {
        const s = window.seaglass, g = s.cur.loc.f, life = s.cur.life2, l = [...life.all].find((q) => q.file + '.' + q.state === k), len = (M, o) => Math.hypot(M[o + 8], M[o + 9], M[o + 10]);
        const at = () => { let best = null; const n = l.old.isInstancedMesh ? l.old.count : 1, M = l.old.isInstancedMesh ? l.old.instanceMatrix.array : l.old.matrixWorld.elements;
          for (let i = 0; i < n && !best; i++) { const o = i * 16, r = len(M, o), nxs = r; if (l.pick && !l.pick(i)) continue; if (r < 1e-5 || (l.tint === 'crab' && i > 3)) continue; const hole = k.endsWith('.hole'), snake = k.startsWith('utsubo') && !hole, S = k.startsWith('kani') ? nxs * 0.12 : l.tint === 'crab' ? r * 0.12 * (k.startsWith('yashi') ? 2.5 : 1) : hole ? Math.hypot(M[o], M[o + 1], M[o + 2]) * 2 : r, X = M[o] / S, d = Math.max(l.air ? 0.35 : 0.45, S * D);
            for (const [a, c] of hole ? [[0, 1]] : [[1, 0.15], [-1, 0.15], [0.8, 0.8], [-0.8, 0.8]]) { const f = snake ? -0.25 : 0, q = [M[o + 12] + M[o + 8] * f, M[o + 13] + M[o + 9] * f, M[o + 14] + M[o + 10] * f], nx = Math.hypot(M[o], M[o + 1], M[o + 2]), nz = Math.hypot(M[o + 8], M[o + 9], M[o + 10]), pos = [0, 1, 2].map((j) => q[j] + d * (a * M[o + j] / nx + c * M[o + 8 + j] / nz) + (j === 1 ? d * 0.25 : 0)); if (g(pos[0], pos[2]) < pos[1] - (l.air ? 0.02 : 0.2) && (pos[1] < -0.3) !== !!l.air) { best = { q, pos, S, d }; break; } } }
          return best; };
        let v = window.__v?.k === k ? window.__v.v : at(); if (!v) return null; life.on = mode === 'new'; const go = () => { const dx = v.q[0] - v.pos[0], dy = v.q[1] - v.pos[1], dz = v.q[2] - v.pos[2]; s.aim(v.pos, Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))); const c = s.camera, z = Math.min(1, (v.S * 2.2) / (1.15 * v.d) / (W / H)); c.setViewOffset(W, H, W * (1 - z) / 2, H * (1 - z) / 2, W * z, H * z); s.advance(1, 0.0005); c.clearViewOffset(); };
        if (window.__v?.k !== k) { go(); v = at() ?? v; window.__v = { k, v }; } go();
        const src = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
      }, { k, mode, D: +(E.DIST || 1.5), W, H });
      if (png) fs.writeFileSync(`${OUT}/${E.TAG || 'f'}-${k}-${mode}.jpg`, Buffer.from(png, 'base64')); else console.log('no place for', k);
    }
  }
  await b.close();
})().catch((e) => { console.log('stopped:', e.message.slice(0, 200)); process.exit(1); });
