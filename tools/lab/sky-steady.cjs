// LAB: is look 2's sky steady? The clock runs at its own pace from a fixed place, a frame every DT seconds, and each frame is
// compared with the one before it, in the sky: a cloud sky changing hands must not show as a step or a flicker.
// Then, in the last frame, bands: how often neighbouring rows of the clear sky's average differ by more than one level.
// Usage (a build served at PORT): AT=2026-12-25T17:40 N=150 DT=0.1 WX=clear node tools/lab/sky-steady.cjs
//   TO='{"cloud":1,"rain":15}': the weather turns at frame 12 (AT is then what the page takes for the present: only then is there any but fair weather)
const { chromium } = require('playwright');
(async () => {
  const E = process.env, W = 640, H = 360, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(280000); p.on('pageerror', (e) => console.log('ERR', e.message));
  if (E.TO) await p.addInitScript((at) => { const off = Date.parse(at + ':00Z') - 9 * 3600000 - Date.now(), now = Date.now; Date.now = () => now() + off; }, E.AT || '2026-12-25T11:00');
  await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip${E.TO ? '' : '&date=2026-12-25&time=12:00'}${E.TO ? '' : `&wx=${E.WX || 'clear'}`}&look=${E.LOOK || 2}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.shore), null);
  const r = await p.evaluate(async ({ W, H, at, n, dt, to }) => {
    const s = window.seaglass; s.endOpening?.(); s.hold(true); for (const c of s.cur.group.children) if (!c.userData.horizon) c.visible = false;
    s.clock.live = false; s.clock.speed = 0; if (!to) s.clock.ms = Date.parse(at + ':00Z') - 9 * 3600000; s.U.uTime.value = 600; s.setWx({}); s.aim([-60, 14, -110], 1.6, 0.42); s.advance(3, 1.3);
    const src = document.getElementById('scene'), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    const top = Math.floor(H * 0.75); let last = null; const mean = [], diff = [], blk = [], bw = 16;
    for (let k = 0; k < n; k++) {
      if (to && k === 12) s.setWx(to);   // (TO: the weather turns)
      s.advance(1, dt); g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, top).data, L = new Float32Array(Math.floor(W / bw) * Math.floor(top / bw)); let m = 0;
      for (let y = 0; y < Math.floor(top / bw) * bw; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, l = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722; L[Math.floor(y / bw) * (W / bw) + Math.floor(x / bw)] += l / (bw * bw); m += l; }
      mean.push(m / (W * Math.floor(top / bw) * bw)); if (last) { let a = 0, q = 0; for (let i = 0; i < L.length; i++) { const e = Math.abs(L[i] - last[i]); a += e / L.length; q = Math.max(q, e); } diff.push(a); blk.push(q); } last = L;
    }
    // bands, in the last frame: a column strip 60 wide, averaged along each row (the grain gone), against a smooth fit over 9 rows
    const d = g.getImageData(0, 0, W, top).data, rows = []; for (let y = 0; y < Math.floor(top * 0.4); y++) { let l = 0; for (let x = 20; x < 80; x++) l += d[(y * W + x) * 4 + 2]; rows.push(l / 60); }
    let band = 0; for (let y = 4; y < rows.length - 4; y++) { let a = 0; for (let j = -4; j <= 4; j++) a += rows[y + j] / 9; band = Math.max(band, Math.abs(rows[y] - a)); }
    return { mean, diff, blk, band, cl: s.sky2 };
  }, { W, H, at: E.AT || '2026-12-25T17:40', n: +(E.N || 150), dt: +(E.DT || 0.1), to: E.TO ? JSON.parse(E.TO) : null });
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], max = (a) => Math.max(...a);
  let dm = 0; for (let i = 1; i < r.mean.length; i++) dm = Math.max(dm, Math.abs(r.mean[i] - r.mean[i - 1]));
  console.log(`${E.AT || '17:40'} ${E.WX || 'clear'} ${E.TIER || 'high'}: mean ${r.mean[0].toFixed(2)} → ${r.mean.at(-1).toFixed(2)}, biggest step of the mean ${dm.toFixed(3)}; blocks of 16: change a frame median ${med(r.diff).toFixed(3)}, worst frame ${max(r.diff).toFixed(3)}, worst block ${max(r.blk).toFixed(2)} (at frame ${r.blk.indexOf(max(r.blk))}); rows off a smooth fall by ${r.band.toFixed(2)} at most (of 255)`);
  console.log('  the most changed frames:', r.diff.map((v, i) => [v, i + 1]).sort((a, b) => b[0] - a[0]).slice(0, 10).map(([v, i]) => `${i}: ${v.toFixed(3)} (mean ${(r.mean[i] - r.mean[i - 1]).toFixed(3)})`).join(', '));
  await b.close();
})();
