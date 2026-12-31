// LAB: ?film=1 as a viewer gets it, in stills: the real page, its clock in the tool's hand (life-guard/app-clock.js), nothing painted
// but the stills. One a while after each cut (AFTER s), and one every EVERY s. Prints each cut as the storyteller logs it, with where
// the lens stands, and any error of the page. The life goes on by itself from the kept island, set to the hour.
// Usage (a build served at PORT): node tools/lab/film/film.cjs [name]   env PORT 4174, OUT check-results/film, HOUR 12, SECS 120, EVERY 0,
//   AFTER 2, SIZE 960x540, WX clear, WARM 0 (minutes of life first), Q '&…', TEXT 1 (0: without the screen's words), PRE (script first)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { chromium } = require('playwright'), E = process.env, guard = path.join(__dirname, '../life-guard');
(async () => {
  const name = process.argv[2] ?? 'film', OUT = E.OUT || path.join(__dirname, '../../../check-results/film'), [W, H] = (E.SIZE || '960x540').split('x').map(Number), SECS = +(E.SECS || 120), EVERY = +(E.EVERY || 0), AFTER = +(E.AFTER || 2), hour = +(E.HOUR || 12), origin = `http://127.0.0.1:${E.PORT || 4174}`; fs.mkdirSync(OUT, { recursive: true });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(guard, 'start.json.gz'))).toString()), errs = new Set(); let on = 0;
  const b = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(1200000);
  await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errs.add(m.text().slice(0, 500)); });
  p.on('request', () => on++); p.on('requestfinished', () => on--); p.on('requestfailed', () => on--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(guard, 'app-clock.js') });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = on ? 0 : k + 1; if (on) await new Promise((ok) => setTimeout(ok, 20)); } }, hh = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round(hour % 1 * 60)).padStart(2, '0')}`;
  await p.goto(`${origin}/?debug&film=1&tier=high&time=${hh}&wx=${E.WX || 'clear'}${E.Q || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('no island: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
  // (the sky and what the sea mirrors are painted all along: they are made over many frames)
  await p.evaluate(() => { const s = window.seaglass, wrap = (o, n) => { const u = o[n]; o[n] = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; }; if (s.openSky) { s.openSky.perFrame = 4; wrap(s.openSky, 'update'); } if (s.sky2) wrap(s.sky2, 'frame');
    const R = s.renderer, own = R.render.bind(R); R.render = (sc, cam) => { const pt = __guard.paint, sky = s.sea2Mats?.()[0]?.uniforms.tSky.value; if (sky && R.getRenderTarget()?.texture === sky) __guard.paint = true; try { own(sc, cam); } finally { __guard.paint = pt; } }; });
  for (let k = 0, n = 0; k < 600 && n < 5; k++) { n = (await p.evaluate(async () => { const s = window.seaglass; for (let k = 0; k < 4; k++) await __guard.step(50); const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); })) ? n + 1 : 0; await quiet(); }
  if (E.TEXT === '0') await p.addStyleTag({ content: '#live { display: none; }' }); if (E.PRE) console.log(await p.evaluate(E.PRE)); // (advance runs the page's clock on alone: the frames' own is brought after it, or the next frame would go back)
  if (E.WARM) await p.evaluate(async (m) => { window.seaglass.advance(m * 120, 0.5); await __guard.step(m * 60000); }, +E.WARM);
  let cuts = await p.evaluate(() => window.seaglass.film.lens.stats.cuts), at = -1, next = EVERY || 1e9, n = 0; const still = async (t) => { const f = path.join(OUT, `${name}-${String(Math.round(t)).padStart(4, '0')}.jpg`); await p.evaluate(async () => { __guard.paint = true; for (let k = 0; k < 2; k++) await __guard.step(50); __guard.paint = false; }); await p.screenshot({ path: f, type: 'jpeg', quality: 86 }); n++;
    console.log(`  still ${path.basename(f)}`, await p.evaluate(() => { const s = window.seaglass, L = s.film.lens, c = s.camera; return JSON.stringify({ on: L.on()?.shot.id, age: +(L.on()?.age ?? 0).toFixed(1), eye: c.position.toArray().map((v) => +v.toFixed(1)), fov: +c.fov.toFixed(0), sky: !!s.watch.sky, ...L.stats }); })); };
  for (let t = 0; t < SECS; t += 0.5) {
    const c = await p.evaluate(async () => { for (let k = 0; k < 10; k++) await __guard.step(50); return { cuts: window.seaglass.film.lens.stats.cuts, last: window.seaglass.film.story?.()?.log.at(-1) }; });
    if (c.cuts !== cuts) { cuts = c.cuts; at = t + AFTER; console.log(`${t.toFixed(1)} s`, JSON.stringify(c.last)); }
    if ((at >= 0 && t >= at) || t >= next) { at = -1; if (t >= next) next += EVERY; await still(t); }
  }
  for (const e of await p.evaluate(() => __guard.errors)) errs.add(e); console.log(`${n} stills in ${OUT}; ${errs.size ? 'ERRORS: ' + [...errs].join(' | ').slice(0, 3000) : 'no errors'}`); await b.close(); process.exit(errs.size ? 1 : 0);
})().catch((e) => { console.log('stopped:', e.message.slice(0, 900)); process.exit(1); });
