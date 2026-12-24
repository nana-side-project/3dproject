// LAB: the island's ground from close to, from a walker's height and from the air, always from the same places
// (render/ground2.ts, ocean/ground-bits.ts, render/open2.ts). Each picture also says what it took to draw.
// Usage (a build served at PORT): node tools/lab/ground.cjs   (env PORT 4174, OUT ground, TAG now, LOOK 2, TIER high,
//   SIZE 960x540, TIME 12:00, WX clear, ONLY 'close,walk,…', N frames before each picture 14, SEQ 'walk:12' twelve frames of a
//   slow move from there, EXTRA '&…' more for the address, REEF 1 to draw the sea's corals too — left out, or each picture takes three times as long; needed for true counts —, HUD 1 to leave the screen's own parts on)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const E = process.env, OUT = E.OUT || 'ground', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), t0 = Date.now(), N = +(E.N || 14);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: E.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(1800000); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (/^grass/.test(m.text())) console.log(m.text()); if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) console.log('CON', m.text().slice(0, 1500)); });
  await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&look=${E.LOOK || 2}&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.shore), null, { timeout: 600000 });
  if (!E.HUD) await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important } #hud, .hud, #ui, #caption, .panel, button, #lab, .lab { visibility: hidden !important }' });
  await p.evaluate(async () => { const s = window.seaglass; s.endOpening?.(); s.hold(true); for (let i = 0; i < 100 && s.groundReady && s.groundReady() < 7; i++) await new Promise((r) => setTimeout(r, 100)); });
  if (!E.REEF) await p.evaluate(() => { const c = window.seaglass.cur; for (const q of c.cells) { q.mesh.removeFromParent(); q.hi?.removeFromParent(); } });
  const poses = await p.evaluate(() => {
    const s = window.seaglass, T = s.cur.T, g = (x, z) => s.cur.loc.f(x, z), c = (x, z) => T.landCover(x, z), out = {};
    const at = (x, z, h, tx, tz, th) => { const f = [x, g(x, z) + h, z], d = [tx - x, g(tx, tz) + th - f[1], tz - z], l = Math.hypot(...d); return { pos: f, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
    const seek = (ok, x0, z0) => { for (let r = 0; r < 420; r += 2) for (let a = 0; a < 6.28; a += 0.2) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (g(x, z) > 0.4 && ok(x, z, a)) return [x, z, a]; } return null; };
    out.close = at(60, -139.5, 1.3, 61.6, -141, 0);              // the sand by the home, looking down at it
    out.home = at(70, -136, 7, 61, -145, 0.5);
    out.walk = at(66.5, -138, 1.6, 55, -152, 0.6);
    const e = seek((x, z, a) => { const q = c(x, z), o = c(x - Math.cos(a) * 3, z - Math.sin(a) * 3), i = c(x + Math.cos(a) * 3, z + Math.sin(a) * 3); return q.can > 0.35 && q.can < 0.65 && o.can < 0.15 && i.can > 0.8; }, 61, -145);
    if (e) { const [x, z, a] = e, u = Math.cos(a), v = Math.sin(a); out.edge = at(x - u * 3.6, z - v * 3.6, 1.5, x + u * 1.5, z + v * 1.5, 0.1); out.floor = at(x + u * 5, z + v * 5, 1.5, x + u * 9, z + v * 9, 0); }
    const bw = s.cur.shore.bits && s.cur.shore.bits.w; let gr = null, best = 0.2;   // (the grassiest place there is)
    if (bw) for (let x = -420; x < 420; x += 5) for (let z = -420; z < 420; z += 5) { if (g(x, z) < 1.4) continue; let w = 0; for (const [u, v] of [[0, 0], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) { const q = c(x + u, z + v); w += Math.max(0, 1 - q.sand * 1.6 - bw.rock(x + u, z + v) * 1.5) * Math.max(0, 1 - q.can * 1.8); } if (w > best) { best = w; gr = [x, z]; } }
    console.log('grass', best.toFixed(2), gr);
    if (gr) { const [x, z] = gr; out.turf = at(x - 2, z - 1.5, 1.4, x, z, 0); out.turfwide = at(x - 5, z - 4, 2.2, x, z, 0); }
    const bc = seek((x, z, a) => g(x, z) < 0.75 && g(x + Math.cos(a) * 8, z + Math.sin(a) * 8) < 0, 61, -145);
    if (bc) { const [x, z, a] = bc, u = Math.cos(a), v = Math.sin(a); out.beach = at(x - u * 7, z - v * 7, 1.6, x + v * 3, z - u * 3, 0.1); out.shore = at(x - u * 16, z - v * 16, 9, x, z, 0); }
    // (where a beach vine runs, and a dug plot, laid bare for the picture)
    if (bw) { const o = s.cur.shore.bits.meshes[7]; let v = null; for (let i = 0; i < 30 && !v; i++) for (let j = 0; j < 30 && !v; j++) { const q = s.cur.shore.bits.cell(o, 7, 8 + (i % 2 ? i : -i) / 2 | 0, -18 + (j % 2 ? j : -j) / 2 | 0); if (q.n) v = [q.m[12], q.m[14]]; } if (v) out.vine = at(v[0] + 2.4, v[1] + 1.6, 1.4, v[0], v[1], 0); }
    let soil = null; s.cur.group.traverse((o) => { if (o.userData.soil && !soil) soil = o; }); if (soil) { const v = soil.getWorldPosition(soil.position.clone()); out.soil = at(v.x + 1.6, v.z + 1.6, 1.3, v.x, v.z, 0); window.__soil = []; s.cur.group.traverse((o) => { if (o.userData.soil) window.__soil.push(o); }); }
    out.air = at(105, -95, 45, 55, -155, 0); out.high = at(150, 20, 150, 60, -140, 0);
    out.far = at(20, -40, 22, 160, -190, 8);
    return out;
  });
  console.log('ready', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  const shot = (q, n) => p.evaluate(([q, n]) => { const s = window.seaglass; s.aim(q.pos, q.yaw, q.pitch); if (window.__soil) for (const o of window.__soil) { for (let k = o; k; k = k.parent) if (q.soil) k.visible = true; } if (s.openSky) s.openSky.perFrame = n ? 64 : 1; s.advance(n, 0.1); const R = s.renderer, I = R.info; const keep = I.autoReset; I.autoReset = false; I.reset(); s.advance(1, 0.1); const r = [I.render.calls, I.render.triangles]; I.autoReset = keep; return [...r, s.landShadow ? { ...s.landShadow.stats } : null, s.groundStats ? s.groundStats() : null]; }, [q, n]);
  const seq = E.SEQ ? E.SEQ.split(':') : null;
  for (const name of seq ? [seq[0]] : (E.ONLY || Object.keys(poses).join()).split(',')) {
    const q = poses[name]; if (!q) { console.log('no place for', name); continue; }
    if (E.POSE) { const v = E.POSE.split(',').map(Number); Object.assign(q, { pos: v.slice(0, 3), yaw: v[3], pitch: v[4] }); }
    q.soil = name === 'soil'; const t = Date.now(), r = await shot(q, N);
    if (seq) { for (let i = 0; i < +seq[1]; i++) { await shot({ ...q, pos: [q.pos[0] + i * 0.012, q.pos[1], q.pos[2] + i * 0.007] }, 0); await p.screenshot({ path: `${OUT}/${TAG}-${name}-${String(i).padStart(2, '0')}.png` }); } }
    else await p.screenshot({ path: `${OUT}/${TAG}-${name}.png` });
    console.log(name.padEnd(9), 'draws', r[0], 'tris', r[1], 'shadow', JSON.stringify(r[2]), JSON.stringify(r[3]), q.pos.map((v) => v.toFixed(1)).join(','), q.yaw.toFixed(2), q.pitch.toFixed(2), ((Date.now() - t) / 1000).toFixed(1) + 's');
  }
  await b.close();
})();
