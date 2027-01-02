// LAB: the trial's page (?play=1&look=2) gone through frame by frame under the check's own clock and chance (life-guard/app-clock.js): plays
// recorded keys and takes stills, and says at the end whether the real island's save is still the same text.
// Usage: CHROMIUM=/opt/pw-browsers/chromium NODE_PATH=$(npm root -g) node tools/lab/isle/page.cjs
//   DIST dist (a build; it serves it itself, at PORT 4395)   OUT stills   TAG now   SIZE 960x540   TIER high   TIME 12:00   WX clear   EXTRA '&...'
//   SECS 5      island seconds to live once it is there        AT 0,2.5,5   stills at these seconds (default: the last)
//   KEYS f.json a recording (keys.js says how one is made)     VIEW x,y,z,tx,ty,tz   the camera held there, y and ty over the ground (else the page's own)
//   DO 'js'     run in the page once it is there, s = window.seaglass, a promise is waited for; what it gives back is printed
//   SHOTS f.js   several scenes in one run, after DO: module.exports = [{ name, do: 'js', secs, views: { name: 'js giving [x,y,z,tx,ty,tz] in the world' } }]; a
//               view that gives null is the page's own camera (look-shots.cjs has the trial's). In do and views: s as above, w the isle, g(x, z) the ground
//   SAVE 1      what the isle holds at the end, written to OUT/TAG-isle.json with the log
//   LOOK 1      today's look
//   PLAY 0      without the switch, for comparison
const fs = require('fs'), path = require('path'), zlib = require('zlib'), http = require('http'); const { chromium } = require('playwright'); const E = process.env;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
(async () => {
  const root = path.resolve(E.DIST || 'dist'), OUT = E.OUT || 'stills', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), here = path.join(__dirname, '../life-guard'), MS = 50; fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
  await new Promise((ok, no) => srv.on('error', no).listen(+(E.PORT || 4395), '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch({ executablePath: E.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now(), said = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, s); let bad = 0;
  process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  try {
    const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), keys = E.KEYS ? JSON.parse(fs.readFileSync(E.KEYS, 'utf8')) : [], secs = +(E.SECS || Math.max(5, ...keys.map((k) => k.t + 1))), at = (E.AT ? E.AT.split(',').map(Number) : [secs]);
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(1200000); await p.route((u) => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), (r) => r.abort());
    let onWay = 0; const errs = new Set(); p.on('pageerror', (e) => errs.add(e.message)); p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
    await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
    const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
    const real = () => p.evaluate(() => { const own = Object.getOwnPropertyNames(localStorage).filter((k) => !k.startsWith('play:')).sort(); return JSON.stringify(own.map((k) => [k, localStorage[k]])); });   // (by name and not by getItem, which the trial has turned to its copy)
    await p.goto(`${base}/?${E.PLAY === '0' ? '' : 'play=1&'}look=${E.LOOK || 2}&debug&lab&nopip&nointro&tier=${E.TIER || 'high'}&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
    const stop = await p.evaluate(() => document.getElementById('playStop')?.innerText); if (stop) { await p.screenshot({ path: `${OUT}/${TAG}-stop.png` }); said('not started: ' + stop.replace(/\n+/g, ' / ')); return; }
    const was = JSON.stringify(start.store.slice().sort((x, y) => (x[0] < y[0] ? -1 : 1)));
    for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate(`__guard.step(${MS})`); await quiet(); }
    // (what look 2 keeps over many frames is painted as it is made; then wait for models and ground to be there)
    await p.evaluate(() => { const s = window.seaglass, on = (o, n) => { const u = o[n]; o[n] = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; }; if (s.openSky) { s.openSky.perFrame = 12; on(s.openSky, 'update'); } if (s.sky2) on(s.sky2, 'frame'); s.endOpening?.(); });
    const view = E.VIEW?.split(',').map(Number), aim = () => p.evaluate((v) => { const s = window.seaglass, g = (x, z) => Math.max(0, s.cur.loc.f(x, z)), a = [v[0], g(v[0], v[2]) + v[1], v[2]], c = [v[3], g(v[3], v[5]) + v[4], v[5]], d = c.map((q, i) => q - a[i]), l = Math.hypot(...d); s.aim(a, Math.atan2(-d[0], -d[2]), Math.asin(d[1] / l)); }, view);
    if (view) await aim();
    for (let k = 0, n = 0; k < 600 && n < 5; k++) { n = (await p.evaluate(async (ms) => { const s = window.seaglass; for (let k = 0; k < 4; k++) { await __guard.step(ms); } const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); }, MS)) ? n + 1 : 0; await quiet(); }
    said(`the island is there; the isle: ${await p.evaluate(() => { const q = window.seaglass.play; return q ? `${Object.keys(q.world.isle.pieces).length} pieces, tick ${q.world.isle.tick}, stand-ins ${JSON.stringify(q.standIn)}` : 'none'; })}`);
    if (E.DO) said(JSON.stringify(await p.evaluate(`(async (s) => { ${E.DO} })(window.seaglass)`)));
    const shoot = async (name) => { if (view) await aim(); const url = await p.evaluate(async () => { __guard.paint = true; for (let k = 0; k < 3; k++) await __guard.step(1); const s = window.seaglass, src = s.renderer.domElement; s.hold(true); s.advance(1, 0.001); const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); s.hold(false); __guard.paint = false;   /* (read at once: the canvas is empty again after the frame) */ return c.toDataURL('image/png').split(',')[1]; }); fs.writeFileSync(`${OUT}/${TAG}-${name}.png`, Buffer.from(url, 'base64')); said(`still ${OUT}/${TAG}-${name}.png (the picture alone, without the page's words)`); };
    for (let k = 0; E.PLAY !== '0' && k < 2000 && !(await p.evaluate('!window.seaglass.play || !!window.seaglass.play.look')); k++) { await p.evaluate(`__guard.step(${MS})`); await quiet(); }   // (its wood and leaves are there)
    if (E.SHOTS) for (const q of require(path.resolve(E.SHOTS))) {
      if (E.ONLY && !E.ONLY.split(',').some((o) => q.name.startsWith(o))) continue; const run = (js) => p.evaluate(`(async (s, w, g) => { ${js} })(window.seaglass, window.seaglass.play.world.isle, (x, z) => window.seaglass.cur.T.h(x, z))`);
      if (q.do) { const r = await run(q.do); if (r !== undefined) said(JSON.stringify(r)); } for (let k = 0; k < Math.round((q.secs ?? 1) * 20); k++) await p.evaluate(`__guard.step(${MS})`); await quiet();
      for (const [n, js] of Object.entries(q.views)) { const v = await run(`return (${js})`); await p.evaluate((v) => { const s = window.seaglass; if (!v) return s.aim(null); const d = [v[3] - v[0], v[4] - v[1], v[5] - v[2]]; s.aim(v.slice(0, 3), Math.atan2(-d[0], -d[2]), Math.asin(d[1] / Math.hypot(...d))); }, v); await shoot(`${q.name}-${n}`); await p.evaluate(() => window.seaglass.aim(null)); }
    }
    const frames = Math.round(secs * 1000 / MS); let i = 0; keys.sort((x, y) => x.t - y.t);
    for (let f = 0; f <= frames; f++) {
      const t = f * MS / 1000; for (const a of at) if (Math.round(a * 1000 / MS) === f) await shoot(String(a).replace('.', '_')); if (f === frames) break;
      const now = []; while (i < keys.length && keys[i].t <= t + 1e-6) now.push(keys[i++]);
      await p.evaluate(async ({ now, ms }) => {
        for (const k of now) { const c = document.getElementById('scene'), o = { bubbles: true, cancelable: true, ...k }, x = { clientX: (k.x ?? 0.5) * innerWidth, clientY: (k.y ?? 0.5) * innerHeight };
          if (/^key/.test(k.type)) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(k.type, o)); else if (k.type === 'wheel') c.dispatchEvent(new WheelEvent('wheel', { ...o, ...x })); else if (/^pointer/.test(k.type)) c.dispatchEvent(new PointerEvent(k.type, { pointerId: 1, pointerType: 'mouse', isPrimary: true, ...o, ...x })); else c.dispatchEvent(new MouseEvent(k.type, { ...o, ...x })); }
        await __guard.step(ms);
      }, { now, ms: MS });
    }
    if (E.SAVE) { fs.writeFileSync(`${OUT}/${TAG}-isle.json`, await p.evaluate(() => { const w = window.seaglass.play.world; return JSON.stringify({ isle: JSON.parse(w.save()), log: w.log() }); })); said(`${OUT}/${TAG}-isle.json`); }
    await p.evaluate(() => { window.seaglass.cur.residents.save(); window.dispatchEvent(new Event('pagehide')); });
    if (E.PLAY !== '0') { const now = await real(), same = now === was; if (!same) { bad++; const A = new Map(JSON.parse(was)), B = new Map(JSON.parse(now)); console.log('   changed: ' + [...new Set([...A.keys(), ...B.keys()])].filter((k) => A.get(k) !== B.get(k)).join(', ')); } said(`${same ? 'ok  ' : 'FAIL'} the real island's ${JSON.parse(was).length} keys are the same text; the copy has ${await p.evaluate(() => Object.getOwnPropertyNames(localStorage).filter((k) => k.startsWith('play:')).length)}`); }
    const g = await p.evaluate('__guard.errors.slice(0, 5)'); for (const e of [...g, ...errs]) { bad++; console.log('IN THE PAGE', e.slice(0, 900)); }
  } finally { await b.close(); srv.close(); srv.closeAllConnections?.(); }
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.log('stopped:', e.message.slice(0, 1500)); process.exit(1); });
