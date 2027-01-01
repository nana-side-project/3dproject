// LAB: the trial's page played with TRUE keys and a true mouse (the browser's own, not events made in the page), under the check's clock and chance, so that
// what was played can be played again. page.cjs beside it takes stills of made-up events; this one is for playing.
//   PLAY f.js    a scene: module.exports = async (hand) => { ... }, written with the hands below; what was pressed is kept in OUT/TAG-keys.json
//   KEYS f.json  such a recording, played again key by key; says whether the isle at the end is the same text as the recording's own END (f-end.json)
//   PORT2 n      neither: waits for scenes sent to it (curl --data-binary @scene.js 127.0.0.1:n: the body of an async function of hand), until hand.quit()
//   DIST dist   PORT 4396   OUT stills   TAG live   SIZE 960x540   EXTRA '&body=kame'   TIME 12:00   LOOK 2   SEED_STORE f.json (a store kept by hand.store())
// hand: key(code, secs)  down(code) up(code)  live(secs)  turn(dyaw, dpitch)  aim([x, y, z])  click(button)  wheel(px, shift)  shot(name)  shot(name, [x,y,z,tx,ty,tz])
//       view() what the View shows; isle() the whole; say(...) ; js('expression with s, w, d')
const fs = require('fs'), path = require('path'), zlib = require('zlib'), http = require('http'); const { chromium } = require('playwright'); const E = process.env, MS = 50;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
(async () => {
  const root = path.resolve(E.DIST || 'dist'), OUT = E.OUT || 'stills', TAG = E.TAG || 'live', [W, H] = (E.SIZE || '960x540').split('x').map(Number), here = path.join(__dirname, '../life-guard'); fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
  await new Promise((ok, no) => srv.on('error', no).listen(+(E.PORT || 4396), '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch({ executablePath: E.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now(), say = (...s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, ...s.map((v) => (typeof v === 'string' ? v : JSON.stringify(v)))); let bad = 0;
  process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  try {
    const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), given = start.store.slice(); if (E.SEED_STORE) start.store = JSON.parse(fs.readFileSync(E.SEED_STORE, 'utf8'));
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(1200000); await p.route((u) => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), (r) => r.abort());
    let onWay = 0; const errs = new Set(); p.on('pageerror', (e) => errs.add(e.message)); p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
    await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
    const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
    await p.goto(`${base}/?play=1&look=${E.LOOK || 2}&debug&lab&nopip&nointro&tier=${E.TIER || 'high'}&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
    for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && window.seaglass.play?.look && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate(`__guard.step(${MS})`); await quiet(); }
    await p.evaluate(() => { const s = window.seaglass, on = (o, n) => { const u = o[n]; o[n] = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; }; if (s.openSky) { s.openSky.perFrame = 12; on(s.openSky, 'update'); } if (s.sky2) on(s.sky2, 'frame'); s.endOpening?.(); });
    for (let k = 0, n = 0; k < 600 && n < 5; k++) { n = (await p.evaluate(async (ms) => { const s = window.seaglass; for (let k = 0; k < 4; k++) await __guard.step(ms); const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); }, MS)) ? n + 1 : 0; await quiet(); }
    // ---- the hands
    let f = 0, mx = W / 2, my = H / 2; const rows = [], put = async (r) => { rows.push({ f, ...r }); await give(r); }, K = p.keyboard, M = p.mouse;
    const give = async (r) => { if (r.k === 'down') await K.down(r.c); else if (r.k === 'up') await K.up(r.c); else if (r.k === 'move') { mx = r.x; my = r.y; await M.move(r.x, r.y); } else if (r.k === 'press') await M.down({ button: r.b }); else if (r.k === 'free') await M.up({ button: r.b }); else if (r.k === 'wheel') await M.wheel(0, r.d); else if (r.k === 'press-at') await p.click(r.q); };
    const frames = async (n) => { for (let left = n; left > 0;) { const k = Math.min(left, 20); await p.evaluate(async ([k, ms]) => { for (let i = 0; i < k; i++) await __guard.step(ms); }, [k, MS]); left -= k; f += k; } await quiet(); };
    const js = (e) => p.evaluate(`(async (s, w, d) => (${e}))(window.seaglass, window.seaglass.play.world.isle, window.seaglass.play.door)`);
    const shot = async (name, from) => {
      if (from) await p.evaluate((v) => { const s = window.seaglass, d = [v[3] - v[0], v[4] - v[1], v[5] - v[2]]; s.aim(v.slice(0, 3), Math.atan2(-d[0], -d[2]), Math.asin(d[1] / Math.hypot(...d))); }, from);
      await p.evaluate(async () => { __guard.paint = true; for (let k = 0; k < 3; k++) await __guard.step(0.001); const s = window.seaglass, src = s.renderer.domElement; s.hold(true); s.advance(1, 0.0001); const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); s.hold(false); __guard.paint = false; const i = new Image(); i.id = 'still'; i.src = c.toDataURL('image/png'); i.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:39;pointer-events:none'; await i.decode(); document.body.append(i); });
      await p.screenshot({ path: `${OUT}/${TAG}-${name}.png` }); await p.evaluate((o) => { document.getElementById('still').remove(); if (o) window.seaglass.aim(null); }, !!from); say(`still ${name}`);
    };
    const hand = {
      p, js, shot, say, live: (s) => frames(Math.max(1, Math.round(s * 1000 / MS))), frame: () => f, W, H,
      down: (c) => put({ k: 'down', c }), up: (c) => put({ k: 'up', c }), async key(c, s = 0.1) { await hand.down(c); await hand.live(s); await hand.up(c); await hand.live(0.05); },
      async move(x, y) { await put({ k: 'move', x: Math.round(x), y: Math.round(y) }); },
      /** With the pointer locked every move is a turn; it goes back to the middle when it runs out of the picture (that turn is undone by the next). */
      async turn(yaw, pitch = 0) { let dx = Math.round(-yaw / 0.0026), dy = Math.round(-pitch / 0.0026); while (dx || dy) { const sx = Math.max(-200, Math.min(200, dx)), sy = Math.max(-120, Math.min(120, dy)); await hand.move(mx + sx, my + sy); dx -= sx; dy -= sy; } await hand.live(0.05); },
      async click(b = 'left') { await put({ k: 'press', b }); await hand.live(0.1); await put({ k: 'free', b }); await hand.live(0.05); },
      async wheel(d, shift = false) { if (shift) await hand.down('ShiftLeft'); await put({ k: 'wheel', d }); await hand.live(0.05); if (shift) await hand.up('ShiftLeft'); },
      async button(q) { await put({ k: 'press-at', q }); await hand.live(0.1); },
      /** Turns till the middle of the picture is on that place, as one who sees it would. */
      async aim(at) { let e; for (let k = 0; k < 8; k++) { e = await p.evaluate((at) => { const r = window.seaglass.play.ray(0, 0), d = at.map((v, i) => v - r.from[i]), h = Math.atan2(d[0], d[2]) - Math.atan2(r.way[0], r.way[2]); return [Math.atan2(Math.sin(h), Math.cos(h)), Math.atan2(d[1], Math.hypot(d[0], d[2])) - Math.asin(r.way[1])]; }, at); if (Math.hypot(...e) < 0.004) break; await hand.turn(e[0], e[1]); await hand.live(0.05); } return e; },
      view: () => js('(() => { const v = d.view(), { ground, ...r } = v; return r; })()'), isle: () => js('w'),
      /** In short: what the hand is at. */
      now: () => js(`(() => { const v = d.view(), m = v.me, h = s.play.rider, r = (x) => x.map((q) => +q.toFixed(2)), x = v.pieces.find((q) => q.id === (m.hold ?? m.drags)); return { f: w.tick, p: r(m.p), head: +m.head.toFixed(2), yaw: +h.yaw.toFixed(2), pitch: +h.pitch.toFixed(2), lock: h.keys.locked, hold: x && { id: x.id, on: x.at.on, p: r(x.at.pose.p), len: x.len }, doing: m.doing, aim: h.show.aim, works: h.show.works.map((q) => q.name + (q.act ? '' : ':' + q.no)), chosen: h.show.chosen, offer: h.show.offer && { p: r(h.show.offer.pose.p), t: h.show.offer.touches }, word: h.show.word?.why, felt: m.felt }; })()`),
      store: () => p.evaluate(() => JSON.stringify(Object.getOwnPropertyNames(localStorage).map((k) => [k, localStorage[k]]))), rows, quit: () => { open = false; },
    }; let open = true;
    await M.move(mx, my); say(`there; ${await js('Object.keys(w.pieces).length')} pieces, tick ${await js('w.tick')}`);
    if (E.KEYS) { const r = JSON.parse(fs.readFileSync(E.KEYS, 'utf8')); for (const q of r.rows) { if (q.f > f) await frames(q.f - f); for (const s of (r.shots || []).filter((s) => s.f === f && !s.done)) { s.done = true; await shot(s.name); } await put(q); } if (r.end > f) await frames(r.end - f); const same = JSON.stringify(await hand.isle()) === r.isle; if (!same) bad++; say(same ? 'ok   played again from the keys alone: the same isle, letter by letter' : 'FAIL played again: another isle'); await shot('again'); }
    else if (E.PLAY) await require(path.resolve(E.PLAY))(hand);
    else { const S2 = http.createServer((q, a) => { let t = ''; q.on('data', (d) => (t += d)); q.on('end', async () => { let r; try { r = await new Function('hand', `with (hand) { return (async () => { ${t} })(); }`)(hand); } catch (e) { r = 'ERROR ' + e.message; } a.end((typeof r === 'string' ? r : JSON.stringify(r) ?? '') + '\n'); if (!open) S2.close(); }); }).listen(+(E.PORT2 || 4397), '127.0.0.1'); say('waits'); await new Promise((ok) => S2.on('close', ok)); }
    fs.writeFileSync(`${OUT}/${TAG}-keys.json`, JSON.stringify({ rows, end: f, isle: JSON.stringify(await hand.isle()) }));
    await p.evaluate(() => { window.seaglass.cur.residents.save(); window.dispatchEvent(new Event('pagehide')); });
    const now = new Map(JSON.parse(await hand.store())), other = given.filter(([k, v]) => now.get(k) !== v).map(([k]) => k), more = [...now.keys()].filter((k) => !k.startsWith('play:') && !given.some(([q]) => q === k)); if (other.length || more.length) bad++; say(other.length || more.length ? `FAIL the real island's save: ${[...other, ...more].join(', ')}` : `ok   the real island's ${given.length} keys are the same text`);
    for (const e of [...await p.evaluate('__guard.errors.slice(0, 5)'), ...errs]) { bad++; console.log('IN THE PAGE', e.slice(0, 900)); }
  } finally { await b.close(); srv.close(); srv.closeAllConnections?.(); }
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.log('stopped:', e.message.slice(0, 1500)); process.exit(1); });
