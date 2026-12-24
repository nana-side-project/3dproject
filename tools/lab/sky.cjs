// LAB: the island's sky at given moments (look 2's sky: src/render/sky2.ts), from fixed places on the shore that look out
// west (the sunset), east, north and south, from a little above the homestead, from the air, and straight up.
// One page load; the clock is then turned by hand to each moment. Everything on the screen but the picture is hidden.
// Usage (a build served at PORT): node tools/lab/sky.cjs
//   env PORT 4174, OUT sky-shots, TAG now, LOOK 2, TIER high, SIZE 1280x720, WX clear, HASH planet
//       AT 'west@2026-12-25T18:05,home@2026-12-25T12:00' (place@local time), or
//       SWEEP 'west@2026-12-25' STEP 10 (minutes): a whole day in small frames, with the mean brightness of each written to a
//       .csv (sky half, ground half, whole; the finished picture, 0–255) and the biggest jump between neighbours
//       KEEP 1: the sweep's frames kept as well
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const E = process.env, OUT = E.OUT || 'sky-shots', TAG = E.TAG || 'now', [W, H] = (E.SIZE || (E.SWEEP ? '320x180' : '1280x720')).split('x').map(Number);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(1800000); p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error' && /WebGL|Shader|GL_/.test(m.text())) console.log('GL', m.text().slice(0, 900)); });
  const t0 = Date.now();
  await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip&date=2026-12-25&time=12:00&wx=${E.WX || 'clear'}&look=${E.LOOK || '2'}#${E.HASH || 'planet'}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.shore), null, { timeout: 900000 });
  await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' });
  const poses = await p.evaluate(() => {
    const s = window.seaglass; s.endOpening?.(); s.hold(true);
    const g = (x, z) => s.cur.loc.f(x, z), home = [61, -145], out = {};
    const T = s.cur.T, tree = (x, z) => T.landCover(x, z).can;
    // the shore nearest home where the sea lies open that way: 3 m above the water's edge, at eye height
    for (const [name, dx, dz] of [['west', -1, 0], ['east', 1, 0], ['north', 0, -1], ['south', 0, 1]]) {
      let best = null, bd = 1e9;
      for (let x = -400; x <= 400; x += 8) for (let z = -400; z <= 400; z += 8) {
        if (g(x, z) < 0.6 || g(x, z) > 2 || tree(x, z) > 0.05) continue;
        let ok = true; for (let r = 14; r < 420 && ok; r += 10) for (const w of [-0.35, 0, 0.35]) if (g(x + (dx - dz * w) * r, z + (dz + dx * w) * r) > -0.1) ok = false;
        const d = Math.hypot(x - home[0], z - home[1]); if (ok && d < bd) { bd = d; best = [x, z]; }
      }
      if (best) out[name] = { pos: [best[0], g(best[0], best[1]) + 1.7, best[1]], yaw: Math.atan2(-dx, -dz), pitch: 0.13 };
    }
    const h = g(home[0], home[1]);
    { const d = [-9, -6.5, -9], l = Math.hypot(...d); out.home = { pos: [home[0] + 9, h + 7, home[1] + 9], yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; }
    out.eye = { pos: [home[0] + 9, h + 1.7, home[1] + 9], yaw: Math.atan2(9, 9), pitch: 0.1 };
    for (const [n, yaw] of [['airw', Math.PI / 2], ['airn', 0], ['aire', -Math.PI / 2], ['airs', Math.PI]]) out[n] = { pos: [0, 60, 0], yaw, pitch: -0.06 };
    out.up = { pos: out.north ? out.north.pos : [0, 60, 0], yaw: 0, pitch: 1.1 };
    return out;
  });
  console.log('loaded', ((Date.now() - t0) / 1000).toFixed(0), 's; places', Object.entries(poses).map(([k, v]) => `${k} ${v.pos.map((n) => n.toFixed(0))}`).join(' | '));
  if (E.BARE) await p.evaluate(() => { const g = window.seaglass.cur.group; for (const c of g.children) if (!c.userData.horizon) c.visible = false; });   // (BARE 1: the sky, the sea and the far islands only: quick)
  const extra = E.POSES ? JSON.parse(E.POSES) : {}; Object.assign(poses, extra);
  const shot = (q, ms, n) => p.evaluate(async ({ q, ms, n, W, H }) => {
    const s = window.seaglass; s.clock.live = false; s.clock.speed = 0; s.clock.ms = ms; s.U.uTime.value = 600; s.setWx({});
    s.aim(q.pos, q.yaw, q.pitch); s.advance(n, 1.3);   // (steps long enough for the eased exposure to arrive at once)
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const src = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    s.advance(1, 0.02); g.drawImage(src, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, m = [0, 0, 0]; for (let i = 0, k = 0; i < d.length; i += 4, k++) { const l = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722; m[2] += l; if (k < W * H / 2) m[0] += l; else m[1] += l; }
    return { url: c.toDataURL('image/png'), m: [m[0] * 2 / (W * H), m[1] * 2 / (W * H), m[2] / (W * H)], rgbTop: [...d.slice((W * 4 + W / 2) * 4 | 0, ((W * 4 + W / 2) * 4 | 0) + 3)] };
  }, { q, ms, n, W, H });
  const utc = (local) => Date.parse(local + ':00Z') - 9 * 3600000;
  if (E.SWEEP) {
    const [place, date] = E.SWEEP.split('@'), step = +(E.STEP || 10), rows = [], from = +(E.FROM || 0), to = +(E.TO || 24);
    await shot(poses[place], utc(`${date}T00:00`) + from * 3600000, 3);   // (once for nothing: the exposure and the clouds arrive)
    for (let k = from * 60; k <= to * 60; k += step) {
      const hh = String(Math.floor(k / 60) % 24).padStart(2, '0'), mm = String(Math.floor(k % 60)).padStart(2, '0');
      const r = await shot(poses[place], utc(`${date}T00:00`) + k * 60000, +(E.N || 2)); rows.push([k / 60, ...r.m]);
      if (E.KEEP) fs.writeFileSync(`${OUT}/${TAG}-${place}-${hh}${mm}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
    }
    fs.writeFileSync(`${OUT}/${TAG}-${place}.csv`, 'hour,sky,ground,all\n' + rows.map((r) => r.map((v) => v.toFixed(3)).join()).join('\n'));
    let j = [0, 0]; for (let i = 1; i < rows.length; i++) { const d = Math.abs(rows[i][3] - rows[i - 1][3]); if (d > j[0]) j = [d, rows[i][0]]; }
    console.log(`${rows.length} frames; biggest step ${j[0].toFixed(1)} of 255 at ${j[1].toFixed(2)} h`);
  } else for (const a of (E.AT || 'west@2026-12-25T12:00').split(',')) {
    const [place, local] = a.split('@'), t = Date.now(), r = await shot(poses[place], utc(local), +(E.N || 2));
    const f = `${OUT}/${TAG}-${place}-${local.slice(5).replace(/[T:-]/g, '')}${E.WX && E.WX !== 'clear' ? '-' + E.WX : ''}.png`; fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(f, 'sky', r.m[0].toFixed(1), 'ground', r.m[1].toFixed(1), ((Date.now() - t) / 1000).toFixed(0) + 's');
  }
  await b.close();
})();
