// LAB: the made models as they stand on the island (src/render/models2.ts). Pictures from set places or your own, with what
// was drawn; every shader's textures counted (sixteen at most on Windows). Drawn in software: looks and counts, no speeds.
// Usage (a build served at PORT): node tools/lab/models2-look.cjs     (env PORT 4174, OUT look, TAG now, SIZE 960x600,
//   TIME 10:00, WX clear, TIER high, EXTRA &models=0, ONLY names, WAIT seconds the models may take; ONLY=- : none of its own places; TOP=1: what the last place's draws and triangles are;
//   AT 'name:x,z,back,up,yaw[;...]': places of your own: looking at x, z on the ground from so many metres back and up)
const fs = require('fs'), path = require('path'), zlib = require('zlib'); const { chromium } = require('playwright'); const E = process.env;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), OUT = E.OUT || 'look', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x600').split('x').map(Number), here = path.join(__dirname, 'life-guard'); fs.mkdirSync(OUT, { recursive: true });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), origin = `http://127.0.0.1:${E.PORT || 4174}`;
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(600000);
  await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  let onWay = 0; const errs = new Set(); p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|Failed to load|GPU stall|GL Driver/.test(m.text())) errs.add(m.text().slice(0, 600)); });
  p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } }, t0 = Date.now(), said = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, s);
  await p.goto(`${origin}/?debug&lab&live&nopip&look=2&tier=${E.TIER || 'high'}&time=${E.TIME || '10:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
  await p.evaluate(() => { const s = window.seaglass; { const o = s.openSky, u = o.update; o.perFrame = 12; o.update = function (...a) { const p = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = p; } }; } s.endOpening?.(); s.hold(true); __guard.paint = false; });
  for (let k = 0; k < (+E.WAIT || 120) * 2 && !/models=0/.test(E.EXTRA || ''); k++) { const m = await p.evaluate(async () => { for (let k = 0; k < 6; k++) { __guard.step(50); await __guard.settle(); } const m = window.seaglass.models2(); return m; }); await new Promise((ok) => setTimeout(ok, 200)); if (k > 2 && !m.waiting && !m.files.some((f) => f.endsWith('...'))) { if (k % 5 === 4) break; } }
  said('the island, ' + JSON.stringify(await p.evaluate(() => { const m = window.seaglass.models2(); delete m.by; return m; })));
  const own = (E.AT || '').split(';').filter(Boolean).map((q) => { const [n, r] = q.split(':'); return [n, r.split(',').map(Number)]; });
  const places = await p.evaluate((own) => {
    const s = window.seaglass, c = s.cur, g = (x, z) => Math.max(0, c.loc.f(x, z)), sh = c.shore, home = [61, -145], out = {};
    const from = (x, z, back, up, yaw, hi = 0.4) => { const px = x + Math.sin(yaw) * back, pz = z + Math.cos(yaw) * back, py = g(px, pz) + up, d = [x - px, g(x, z) + hi - py, z - pz], l = Math.hypot(...d); return { pos: [px, py, pz], yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
    const close = (k) => sh.lists[k].slice().sort((u, v) => (u.x - home[0]) ** 2 + (u.z - home[1]) ** 2 - (v.x - home[0]) ** 2 - (v.z - home[1]) ** 2)[0];
    out.home = from(home[0], home[1], 11, 5, 0.8, 0.8); out.yard = from(home[0], home[1], 7, 1.7, 0.3, 0.9);
    for (const [n, k, b, u] of [['naupaka', 'naupaka', 3.4, 1.5], ['naupaka-mid', 'naupaka', 14, 2.5], ['rock', 'rock', 3, 1.4], ['pandanus', 'pandanus', 6, 2], ['heliotrope', 'heliotrope', 6, 2], ['drift', 'drift', 4, 1.6]]) { const q = close(k); if (q) out[n] = from(q.x, q.z, b, u, 0.8, 0.45 * q.s * (k === 'pandanus' ? 1.2 : 0.8)); }
    for (const [n, [x, z, b, u, y]] of own) out[n] = from(x, z, b, u, y);
    return out;
  }, own);
  for (const name of (E.ONLY || Object.keys(places).join()).split(',').concat(E.ONLY ? own.map((q) => q[0]) : [])) {
    const q = places[name]; if (!q) { if (name !== '-') console.log('no place', name); continue; }
    const r = await p.evaluate(async (q) => { const s = window.seaglass; s.aim(q.pos, q.yaw, q.pitch); for (let k = 0; k < 160; k++) { s.aim(q.pos, q.yaw, q.pitch); s.advance(1, 0.05); if (k % 4 === 3) await __guard.step(50); if (k > 60 && !s.models2().waiting) break; } for (let k = 0; k < 12; k++) { s.aim(q.pos, q.yaw, q.pitch); s.advance(1, 0.05); await __guard.settle(); } __guard.paint = true; s.renderer.info.autoReset = false; s.renderer.info.reset();
      const R = s.renderer, was = R.renderBufferDirect, by = window.__by = new Map(); R.renderBufferDirect = function (c, sc, g, m, o, gr) { const a = R.info.render.calls, b = R.info.render.triangles; was.call(R, c, sc, g, m, o, gr); let at = o, n = ''; while (at && !n) { n = at.name || at.userData.name || ''; at = at.parent; } const k = (c && c.isOrthographicCamera ? 'shade ' : '') + (/^m2 /.test(m.name) ? 'models' : (n || '?') + ' / ' + (m.name || m.type) + ' ' + (o.geometry.index ? o.geometry.index.count / 3 : 'loose ' + o.geometry.attributes.position.count / 3) + ' ' + o.geometry.type + ' {' + Object.keys(o.geometry.attributes).join() + '}'), v = by.get(k) || [0, 0]; v[0] += R.info.render.calls - a; v[1] += R.info.render.triangles - b; by.set(k, v); };
      s.openSky.perFrame = 1; s.advance(1, 0.05); s.openSky.perFrame = 12; R.renderBufferDirect = was; const i = s.renderer.info.render, st = { draws: i.calls, tris: Math.round(i.triangles) }; s.renderer.info.autoReset = true; const cv = document.createElement('canvas'), src = s.renderer.domElement; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); __guard.paint = false; const m = s.models2(); return [cv.toDataURL('image/png').split(',')[1], st, { draws: m.draws, tris: m.tris, by: m.by }, s.landShadow?.stats]; }, q);
    fs.writeFileSync(`${OUT}/${TAG}-${name}.png`, Buffer.from(r[0], 'base64')); said(`${name}: a frame ${r[1].draws} draws, ${r[1].tris} triangles; models ${r[2].draws}/${Math.round(r[2].tris)} ${JSON.stringify(r[2].by)}`);
  }
  console.log('textures a shader, at most', await p.evaluate(() => { const r = window.seaglass.renderer, gl = r.getContext(); let max = 0, at = ''; for (const o of r.info.programs) { const g = o.program; if (!gl.isProgram(g)) continue; let n = 0; for (let k = gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS) - 1; k >= 0; k--) { const u = gl.getActiveUniform(g, k); if ([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY].includes(u.type)) n += u.size; } if (/m2 /.test(o.name) || /tM2/.test(o.cacheKey ?? '')) { if (n > max) { max = n; at = o.name; } } } return max + ' ' + at; }));
  if (E.TOP) console.log(await p.evaluate(() => { const l = [...window.__by]; return [0, 1].map((j) => l.sort((a, b) => b[1][j] - a[1][j]).slice(0, 25).map(([k, v]) => v.join(' ') + '  ' + k).join('\n')).join('\n--\n'); }));
  console.log('at the end', JSON.stringify(await p.evaluate(() => { const m = window.seaglass.models2(); return [m.files.join(' '), m.waiting, m.crowds, __guard.errors.slice(0, 5)]; })));
  if (errs.size) console.log('ERRORS', [...errs].join('\n')); await b.close();
})();
