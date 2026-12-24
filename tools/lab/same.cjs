// LAB: is the picture of a sea the same in two builds? Both are opened with one seeded Math.random and a clock that is
// turned by hand, and the same frames (from the air, along the water, under it) are compared pixel by pixel.
// Usage (two builds served): A=4170 B=4174 LOOK=1 HASH=planet node tools/lab/same.cjs     (env WX clear, SIZE 640x360, OUT: pictures kept there)
//   A against A tells how much differs by itself. Prints, for each view, the share of pixels that differ and by how much.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const E = process.env, [W, H] = (E.SIZE || '640x360').split('x').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (port) => {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(500000); p.on('pageerror', (e) => console.log('ERR', port, e.message));
    await p.addInitScript(() => { let s = 7; window.__seed = (v) => { s = v; }; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const D = Date.now(); Date.now = () => 1798167600000; });
    await p.goto(`http://localhost:${port}/?tier=high&debug&lab&nopip&date=2026-12-25&time=12:00&wx=${E.WX || 'clear'}&look=${E.LOOK || '1'}#${E.HASH || 'planet'}`, { waitUntil: 'commit' });
    await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.loc), null);
    const r = await p.evaluate(async ({ W, H }) => {
      const s = window.seaglass; s.endOpening?.(); s.hold(true); const out = {}; const src = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
      for (const c of s.cur.group.children) if (c.isSkinnedMesh) c.visible = false;
      const f = s.cur.loc.f; let best = [0, 0]; for (let r = 0; r < 200; r += 10) { if (!f || f(r, 0) < -4) { best = [r, 0]; break; } }
      for (const [n, h, y, pitch] of [['noon air', 3, 25, -0.05], ['noon shore', 3, 2.5, 0.1], ['under', 3, -2.5, 0.1], ['evening air', 8.5, 25, 0.1], ['night air', 13, 25, 0.15]]) {
        window.__seed(99); s.clock.live = false; s.clock.speed = 0; s.clock.ms = Date.parse('2026-12-25T00:00:00Z') + h * 3600000; s.U.uTime.value = 600; s.setWx({});
        s.aim([best[0], y, best[1]], 1.2, pitch); s.advance(3, 1.3); s.U.uTime.value = 600; s.advance(1, 0.02);
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(src, 0, 0, W, H); out[n] = c.toDataURL('image/png');
      }
      return out;
    }, { W, H });
    await p.close(); return r;
  };
  const [x, y] = await Promise.all([open(E.A || 4170), open(E.B || 4174)]);
  const p = await b.newPage();
  for (const n in x) {
    const r = await p.evaluate(async ([u, v]) => { const d = await Promise.all([u, v].map(async (s) => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; })); let k = 0, m = 0, big = 0, sum = 0; for (let i = 0; i < d[0].length; i += 4) { const e = Math.max(Math.abs(d[0][i] - d[1][i]), Math.abs(d[0][i + 1] - d[1][i + 1]), Math.abs(d[0][i + 2] - d[1][i + 2])); if (e) k++; if (e > 8) big++; if (e > m) m = e; sum += d[0][i + 1]; } const N = d[0].length / 4; return [k / N, big / N, m, sum / N]; }, [x[n], y[n]]);
    console.log(`${E.HASH || 'planet'} look ${E.LOOK || '1'} ${n}: ${(r[0] * 100).toFixed(2)} % differ, ${(r[1] * 100).toFixed(2)} % by more than 8, most ${r[2]} (mean ${r[3].toFixed(0)})`);
    if (E.OUT) { fs.mkdirSync(E.OUT, { recursive: true }); for (const [t, q] of [['a', x], ['b', y]]) fs.writeFileSync(`${E.OUT}/${E.HASH || 'planet'}-${n.replace(' ', '')}-${t}.png`, Buffer.from(q[n].split(',')[1], 'base64')); }
  }
  await b.close();
})();
