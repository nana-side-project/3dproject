// LAB: the real page at ?film=1 with time and chance in the tool's hand (life-guard/app-clock.js), for record.cjs. It serves the
// build itself. The same start, seed and address give the same life, the same cuts and the same pictures, frame by frame.
//  - The life has its own chance (robots/film-life.ts filmChance), begun from `seed`: another lens does not make another day.
//  - Hours are run ahead by the life alone, half a second at a time, the page's clock with it, one frame of the page a minute.
//  - From then on frames: two of the page's (1/24 s) to one of the film's (1/12 s): the page takes no step over 1/20 s.
//  - What the page fades in by CSS goes by the same clock (a real one, at three seconds a frame, would be over in the first).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), http = require('http'), guard = path.join(__dirname, '../life-guard'), ROOT = path.join(__dirname, '../../..');
const { chromium } = require((() => { try { return require.resolve('playwright', { paths: [ROOT] }); } catch { return process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright'; } })());
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', wasm: 'application/wasm', woff2: 'font/woff2', bin: 'application/octet-stream' };
function serve(dir) { return new Promise((ok) => { const s = http.createServer((q, a) => { const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream', 'content-length': fs.statSync(f).size }); fs.createReadStream(f).pipe(a); }); s.listen(0, '127.0.0.1', () => ok(s)); }); }

/** o: dist, start 'new'|'mature', at (ISO: the new island's first moment), seed, size [w, h], wx, q (more of the address), text (false: the picture alone). */
async function open(o) {
  const dir = path.resolve(o.dist || path.join(ROOT, 'dist')), server = await serve(dir), origin = `http://127.0.0.1:${server.address().port}`, at = Date.parse(o.at || '2026-10-18T08:00:00+09:00'), errs = new Set(); let on = 0;
  const start = o.start === 'mature' ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(guard, 'start.json.gz'))).toString()) : { sim: at, store: [['seaglass.islandEpoch', String(at)]] };
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb', '--disable-lcd-text', ...(o.args || [])] }), close = async () => { await b.close(); server.close(); };
  process.once('SIGTERM', async () => { await close(); process.exit(143); });
  const p = await (await b.newContext({ viewport: { width: o.size[0], height: o.size[1] }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(3600e3);
  await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errs.add(m.text().slice(0, 500)); });
  p.on('request', () => on++); p.on('requestfinished', () => on--); p.on('requestfailed', () => on--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(guard, 'app-clock.js') });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = on ? 0 : k + 1; if (on) await new Promise((ok) => setTimeout(ok, 20)); } };
  // (scale=1: the picture's size does not go down with the frame rate, which here is the tool's own)
  await p.goto(`${origin}/?debug&film=1&tier=high&scale=1${o.wx ? `&wx=${o.wx}` : ''}${o.q || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate('!!window.seaglass?.renderer')); k++) { if (k > 400) throw Error('no page: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); } await p.evaluate(mapsToo);
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('no island: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
  // (the life before the film's first frame is not to hang on where a lens stood then, or every change of lens or story would make another day: none of them
  //  is posed near one from the seed on (__far); Kamemaru, who stops for a fish he sees near the drone, sees none; and Rakko, who dives between the coral
  //  heads, finds them where they are only as they are drawn, near the drone: there are none for him)
  await p.evaluate(() => { const T = window.seaglass.cur.T, own = T.nearFish, top = T.top; T.nearFish = () => null; T.top = (x, z) => (window.__far ? -1e9 : top.call(T, x, z)); const R = window.seaglass.cur.residents, up = R.update, off = window.seaglass.drone.pos.clone().set(0, 9e4, 9e4); window.__far = false; R.update = (dt, ms, cam, eyes) => up.call(R, dt, ms, window.__far ? off : cam, window.__far ? [off] : eyes); window.__fish = () => { T.nearFish = own; T.top = top; R.update = up; window.__fish = null; }; });
  await p.evaluate(inPage, { seed: o.seed ?? 1, text: o.text !== false, fast: process.env.FAST === '1' });
  // (files, shaders and the ground come in over some frames: until all of it is there)
  for (let k = 0, n = 0; k < 600 && n < 5; k++) { n = (await p.evaluate(async () => { const s = window.seaglass; for (let k = 0; k < 4; k++) await __guard.step(50); const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); })) ? n + 1 : 0; await quiet(); }
  await p.evaluate(() => document.fonts.ready);
  // (however many frames that took, the piece is begun at the same moment of the island's: OPEN_S after the first)
  await p.evaluate(async ([to, seed]) => { const s = window.seaglass; window.__far = true; while (s.clock.ms < to - 1) await __guard.step(Math.min(50, to - s.clock.ms)); s.cur.residents.filmChance?.seed(seed); }, [start.sim + OPEN_S * 1000, o.seed ?? 1]); await quiet();
  return { p, errs, quiet, close, errors: async () => { for (const e of await p.evaluate(() => __guard.errors)) errs.add(e); return [...errs]; } };
}

/** Runs in the page before the island's first frame. Some of a picture is made over many frames, or once and kept until something
 *  changes, and has to be painted on frames that are not themselves. __guard.maps: 0 none of it (nothing is to be painted at all) ·
 *  1 what is kept: the shadows further off, how open the sky is over each place · 2 also the clouds and what the sea mirrors of
 *  the sky, made anew every few seconds. */
function mapsToo() {
  const s = window.seaglass, G = window.__guard, r3 = s.renderer, own = r3.render.bind(r3); G.maps = 2;
  const wrap = (o, n, from) => { const u = o[n]; o[n] = function (...a) { const q = G.paint; G.paint = q || G.maps >= from; try { return u.apply(this, a); } finally { G.paint = q; } }; };
  if (s.openSky) { s.openSky.perFrame = 4; wrap(s.openSky, 'update', 1); } if (s.sky2) wrap(s.sky2, 'frame', 2);
  r3.render = (sc, cam) => { const pt = G.paint, t = r3.getRenderTarget(); if (t && !pt && ((G.maps && t.width === 3 * t.height && t.viewport.x > 0) || (G.maps === 2 && s.sea2Mats?.()[0]?.uniforms.tSky.value === t.texture))) G.paint = true; try { own(sc, cam); } finally { G.paint = pt; } };
}
const OPEN_S = 120;   // (s of the island's between the page's first moment and the piece's own chance)
/** Runs in the page: window.__film. */
function inPage({ seed, text, fast }) {
  const s = window.seaglass, G = window.__guard, R = () => s.cur.residents;
  const r3 = s.renderer; R().filmChance?.seed(seed); if (!text) { const st = document.createElement('style'); st.textContent = '#live { display: none; }'; document.head.appendChild(st); }
  const jst = (ms) => new Date(ms + 9 * 3.6e6).toISOString().slice(0, 23), r2 = (v) => Math.round(v * 1000) / 1000;
  // --- the page's fades by the same clock
  const from = new WeakMap(); const fades = () => { const now = performance.now(); for (const a of document.getAnimations()) { if (!from.has(a)) { from.set(a, now); a.pause(); } const end = a.effect.getComputedTiming().endTime, t = now - from.get(a); if (t >= end) a.finish(); else a.currentTime = t; } };
  let nowMs = 0; const told = []; { const was = R().onEvent; R().onEvent = (kind, words, r, meta) => { told.push([jst(nowMs || s.clock.ms), kind, r?.id ?? '', words]); if (told.length > 4000) told.shift(); was(kind, words, r, meta); }; }
  const doing = (r) => ({ id: r.id, kind: r.task?.kind ?? '', at: r.task?.arrived ? 1 : 0, t: r.task ? r2(r.task.t) : 0, dur: r.task ? Math.min(1e6, r2(r.task.dur)) : 0, act: r.act, holds: r.holding, p: [r2(r.pos.x), r2(r.pos.y), r2(r.pos.z)], ...(r.saying ? { says: r.saying } : {}) });
  // (the words on the screen are lit by the picture behind them, looked at once a second: where it is looked at, it has to be painted)
  let lookedAt = -1e9; { const own = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) { if (c === r3.domElement) lookedAt = performance.now(); return own.call(this, c, ...a); }; }
  // (seven tenths of a painted frame are the ground's own shader. FAST=1: drawn after all else that is solid, so not worked out where
  //  something stands before it: a seventh sooner, and a few hundred of the 518,400 pixels off by a shade or so. All spans of a piece alike)
  if (fast) s.cur.group.traverse((o) => { if ([o.material].flat().some((m) => m?.defines && 'LAND_ONLY' in m.defines)) { o.renderOrder = 0.4; for (const m of [o.material].flat()) m.depthFunc = 2; } });
  let done = 0;
  const F = (window.__film = {
    told, jst, clock: () => s.clock.ms,
    /** The life alone, on to `ms`; watch(R): asked every half second, what it returns is kept. */
    async ahead(ms, log) { const cam = s.drone.pos; let out = []; let was = {}; while (s.clock.ms < ms - 1) { const n = Math.min(120, Math.round((ms - s.clock.ms) / 500)); if (n < 1) break; let t = s.clock.ms; for (let k = 0; k < n; k++) { nowMs = t += 500; R().update(0.5, t, cam); await null; await null; if (log) for (const r of R().list) { const key = [r.task?.kind, r.task?.arrived ? 1 : 0, r.holding, r.act === 'sleep'].join(); if (key !== was[r.id]) { was[r.id] = key; out.push([jst(t), r.id, r.task?.kind ?? '-', r.task?.arrived ? 1 : 0, r.holding || '', r2(r.pos.x), r2(r.pos.z), r.task?.data?.of ?? '', r.stats.built]); } } }
      nowMs = 0; G.pass(n * 500 - 1); if (!s.clock.live) s.clock.ms += n * 500 - 1; await G.step(1); await s.film.weather(); }   // (the page asks for the weather by its own seconds, which here are few)
      s.sky2?.reset(); return out; },   // (its weather eased by the page's own seconds, of which there were few: taken as it is now)
    /** One frame of the film: its second half painted if asked. Returns what is on it. */
    async frame(paint) {
      window.__fish?.();
      for (let k = 0; k < 2; k++) { G.paint = (!!paint && k === 1) || (G.words && performance.now() + 1000 / 24 - lookedAt >= 1000); await G.step(1000 / 24); G.paint = false; fades(); if (k === 0) await null; }
      const c = s.camera, L = s.film.lens, on = L.on(), st = s.film.story?.(), last = st?.log.at(-1), T = st?.lead?.(), cuts = L.stats.cuts, cut = cuts !== done; done = cuts;
      return { clock: jst(s.clock.ms), eye: c.position.toArray().map(r2), q: c.quaternion.toArray().map((v) => Math.round(v * 1e6) / 1e6), fov: r2(c.fov), shot: on?.shot.id ?? '', size: on?.shot.size ?? '', of: on?.shot.who ?? '', sky: !!s.fleet.bridge, thread: T?.id ?? '', phase: T?.phase ?? '', due: r2(Math.min(9999, T?.due ?? -1)), ...(cut ? { cut: last ?? 1 } : {}), who: R().list.map(doing) };
    },
    /** For telling two runs apart: the life as it stands. */
    life: () => JSON.stringify(R().list.map((r) => [doing(r), r.hunger, r.sleepy, r.battery, r.head, r.stats])),
  });
}
module.exports = { open, mapsToo };
