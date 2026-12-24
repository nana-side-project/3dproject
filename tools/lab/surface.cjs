// LAB: the island's surface as one picture (look 2: sand, sea, sky and shade together), always from the same four places
// and in the same lights: the homestead, the beach out to sea, the edge of the forest, the air. One page load for each
// weather; the clock is then turned by hand. For setting builds side by side, and for the mean colours of a patch.
// Usage (a build served at PORT): node tools/lab/surface.cjs
//   env PORT 4174, OUT surface, TAG now, LOOK 2, TIER high, SIZE 960x540, AT 'noon,eve,moon,dark,rain' PLACES 'home,beach,edge,air'
//       STEPS 5 (frames before each picture), EXTRA '&…', REEF 0 to leave the corals out (quicker)
const { chromium } = require('playwright');
const fs = require('fs');
const MOMENTS = {   // (the island's local time; the moon is full on 2026-12-24 and new on the 9th)
  morning: ['2026-12-24T07:40', 'clear'], noon: ['2026-12-24T12:00', 'clear'], after: ['2026-12-24T15:30', 'clear'], eve: ['2026-12-24T17:40', 'clear'], dusk: ['2026-12-24T18:10', 'clear'],
  cloud: ['2026-12-24T12:00', 'cloudy'], rain: ['2026-12-24T12:00', 'rain'], raineve: ['2026-12-24T17:00', 'rain'], storm: ['2026-12-24T14:00', 'storm'],
  moon: ['2026-12-24T22:30', 'clear'], dark: ['2026-12-09T22:30', 'clear'],
};
(async () => {
  const E = process.env, OUT = E.OUT || 'surface', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), t0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ ...(E.CHROME ? { executablePath: E.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ats = (E.AT || 'noon,eve,moon,dark,rain').split(',');
  for (const sky of [...new Set(ats.map((m) => MOMENTS[m][1]))]) {
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(1800000); p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error' && /WebGL|Shader|GL_/.test(m.text())) console.log('GL', m.text().slice(0, 900)); });
  await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip&date=2026-12-24&time=12:00&wx=${sky}&look=${E.LOOK || '2'}${E.EXTRA || ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!(window.seaglass?.cur?.shore && window.seaglass.cur.residents), null, { timeout: 900000 });
  await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' });
  const poses = await p.evaluate(async (reef) => {
    const s = window.seaglass; s.endOpening?.(); s.hold(true); for (let i = 0; i < 300 && s.groundReady && s.groundReady() < 7; i++) await new Promise((r) => setTimeout(r, 100));
    if (!reef) for (const q of s.cur.cells) { q.mesh.removeFromParent(); q.hi?.removeFromParent(); q.far?.removeFromParent(); }
    const T = s.cur.T, g = (x, z) => s.cur.loc.f(x, z), can = (x, z) => T.landCover(x, z).can, out = {};
    const at = (x, z, h, tx, tz, th) => { const f = [x, Math.max(g(x, z), 0) + h, z], d = [tx - x, Math.max(g(tx, tz), 0) + th - f[1], tz - z], l = Math.hypot(...d); return { pos: f, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
    out.home = at(70, -136, 5, 60, -147, 0.6);
    let e = null; for (let r = 0; r < 420 && !e; r += 2) for (let a = 0; a < 6.28 && !e; a += 0.2) { const x = 61 + Math.cos(a) * r, z = -145 + Math.sin(a) * r, u = Math.cos(a) * 3, v = Math.sin(a) * 3; if (g(x, z) > 0.4 && can(x, z) > 0.35 && can(x, z) < 0.65 && can(x - u, z - v) < 0.15 && can(x + u, z + v) > 0.8) e = [x, z, a]; }
    { const [x, z, a] = e, u = Math.cos(a), v = Math.sin(a); out.edge = at(x - u * 6, z - v * 6, 1.6, x + u * 2, z + v * 2, 1.0); }
    // (the beach nearest home whose sea lies open: from the dry sand out over the lagoon, the horizon high in the picture)
    const line = (a) => { let r = 40; while (g(61 + Math.cos(a) * r, -145 + Math.sin(a) * r) > 0) r += 0.25; return [61 + Math.cos(a) * r, -145 + Math.sin(a) * r]; };
    let A = 2, bc = 1e9; for (let a = 0.8; a < 3.3; a += 0.05) { const w = line(a), dx = Math.cos(a), dz = Math.sin(a); let c = Math.abs(a - 2) * 6; for (let q = 1; q < 14; q += 2) for (let k = -24; k <= 24; k += 4) c += can(w[0] - dx * q - dz * k, w[1] - dz * q + dx * k) > 0.15 ? 1 : 0; if (c < bc) { bc = c; A = a; } }
    { const w = line(A), u = Math.cos(A), v = Math.sin(A); out.beach = at(w[0] - u * 8, w[1] - v * 8, 1.6, w[0] + u * 6 - v * 4, w[1] + v * 6 + u * 4, 0.35); }
    out.air = at(118, -78, 38, 52, -158, 0);
    return out;
  }, E.REEF !== '0');
  console.log('ready', sky, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  const utc = (l) => Date.parse(l + ':00Z') - 9 * 3600000;
  for (const m of ats.filter((m) => MOMENTS[m][1] === sky)) for (const name of (E.PLACES || 'home,beach,edge,air').split(',')) {
    const [local] = MOMENTS[m], t = Date.now();
    const r = await p.evaluate(async ({ q, ms, n, W, H }) => {
      const s = window.seaglass; s.clock.live = false; s.clock.speed = 0; s.clock.ms = ms; s.U.uTime.value += 60; s.setWx({}); if (s.openSky) s.openSky.perFrame = 64;
      s.aim(q.pos, q.yaw, q.pitch); for (let k = 0; k < 400 && s.cur.grow?.(s.drone.pos); k++); for (let k = 0; k < n; k++) { s.aim(q.pos, q.yaw, q.pitch); s.advance(1, 1.3); }
      const I = s.renderer.info, keep = I.autoReset; I.autoReset = false; I.reset(); s.advance(1, 0.02); const out = [I.render.calls, I.render.triangles]; I.autoReset = keep;
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(document.getElementById('scene'), 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data, rows = [0, 1, 2, 3, 4, 5].map((j) => { const a = [0, 0, 0]; let k = 0; for (let y = j * H / 6 | 0; y < ((j + 1) * H / 6 | 0); y += 2) for (let x = W * 0.25 | 0; x < W * 0.75; x += 2) { const i = (y * W + x) * 4; a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; k++; } return a.map((v) => Math.round(v / k)); });
      const G = s.groundStats?.(), B = s.sea2?.(); return { more: B ? `beach ${B.shown}/${B.chunks} ${B.shownTris}/${B.shoreTris} bits ${G?.bits?.drawnTris}/${G?.bits?.tris} shade ${G?.open?.draws}/${G?.open?.tris}` : '', url: c.toDataURL('image/png'), out, rows, wx: [s.U.uCloud.value, s.U.uRain.value, s.U.uMoonI.value, s.U.uAirSun.value.y].map((v) => +v.toFixed(2)) };
    }, { q: poses[name], ms: utc(local), n: +(E.STEPS || 5), W, H });
    fs.writeFileSync(`${OUT}/${TAG}-${m}-${name}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(m.padEnd(6), name.padEnd(6), 'draws', r.out[0], 'tris', r.out[1], 'cloud rain moon sun', r.wx.join(' '), r.more, 'rows', r.rows.map((v) => v.join('/')).join(' '), ((Date.now() - t) / 1000).toFixed(0) + 's');
  }
  await p.context().close();
  }
  await b.close();
})();
