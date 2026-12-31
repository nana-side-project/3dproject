// LAB: ?film=1, pictures of the island by hand or by its own makers (src/live/sky2.ts), many hours and weathers in one page. Each still
// with where the lens stood, the sun's height, and what the whole frame drew (triangles, draws).
// Usage (a build served at PORT): node tools/lab/film/isle.cjs jobs.json   env as film.cjs: PORT, OUT, SIZE, HOUR (to begin at), ONLY a,b, Q, STEPS (settling frames, 50)
//   a job: { n: name, hr: 17.8, wx: 'clear', eye: [x,y,z], at: [x,y,z], fov }  or  { n, hr, wx, ask: { size, about?, … } }  (?, pre: a script before it; keep: true: the lens stays from the job before)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { chromium } = require('playwright'), E = process.env, guard = path.join(__dirname, '../life-guard');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2])).filter((j) => !E.ONLY || E.ONLY.split(',').some((o) => j.n.startsWith(o))), OUT = E.OUT || path.join(__dirname, '../../../check-results/isle'), [W, H] = (E.SIZE || '960x540').split('x').map(Number), origin = `http://127.0.0.1:${E.PORT || 4174}`; fs.mkdirSync(OUT, { recursive: true });
  const start = E.NEW ? { sim: Date.parse('2026-10-13T08:00:00Z'), store: [] } : JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(guard, 'start.json.gz'))).toString()), errs = new Set(); let on = 0;
  const b = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(1200000);
  await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errs.add(m.text()));
  p.on('request', () => on++); p.on('requestfinished', () => on--); p.on('requestfailed', () => on--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(guard, 'app-clock.js') });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = on ? 0 : k + 1; if (on) await new Promise((ok) => setTimeout(ok, 20)); } }, hm = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
  await p.goto(`${origin}/?debug&film=1&tier=high&time=${hm(+(E.HOUR || jobs[0].hr))}&wx=${jobs[0].wx || 'clear'}${E.Q || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('no island: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
  await p.evaluate(() => { const s = window.seaglass, wrap = (o, n) => { const u = o[n]; o[n] = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; }; if (s.openSky) { s.openSky.perFrame = 12; wrap(s.openSky, 'update'); } if (s.sky2) wrap(s.sky2, 'frame');
    const R = s.renderer, own = R.render.bind(R); window.drew = { tris: 0, draws: 0 }; R.render = (sc, cam) => { const pt = __guard.paint, sky = s.sea2Mats?.()[0]?.uniforms.tSky.value; if (sky && R.getRenderTarget()?.texture === sky) __guard.paint = true; try { own(sc, cam); } finally { __guard.paint = pt; if (R.info.autoReset) { drew.tris += R.info.render.triangles; drew.draws += R.info.render.calls; } } };
    document.getElementById('live').style.display = 'none'; const L = s.film.lens; window.L = L; window.hand = null; const step = L.step.bind(L); window.find = L.find; L.want = () => {}; L.take = () => false; L.step = (dt) => window.hand; s.film.lens.on = () => (window.hand ? { shot: { size: 'island', id: 'lab' }, age: 9, lost: 0 } : null); s.clock.live = false; s.clock.speed = 1; window.WHO = 'dot'; });
  for (let k = 0, n = 0; k < 600 && n < 5; k++) { n = (await p.evaluate(async () => { const s = window.seaglass; for (let k = 0; k < 4; k++) await __guard.step(50); const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); })) ? n + 1 : 0; await quiet(); }
  let wx = jobs[0].wx || 'clear', hr = null;
  for (const j of jobs) try {
    const t0 = Date.now(), found = await p.evaluate(async ([j, first]) => {
      const s = window.seaglass, F = s.film.world; if (j.hr !== undefined) { const tz = s.cur.loc.tz * 36e5, day = Math.floor((s.clock.ms + tz) / 864e5) * 864e5; s.clock.ms = day - tz + j.hr * 36e5; } if (j.wx && !first) s.setWx(s.film.lab.wx(j.wx)); if (j.pre) (0, eval)(j.pre); if (!s.watch.r || s.fleet.bridge) { s.fleetCut(WHO); s.fleet.bridge = null; }
      for (let k = 0; k < 4; k++) await __guard.step(50); if (j.keep) return null;
      if (j.ask) { const g = s.film.lab.maker(j.ask.size).find({ id: 'lab', min: 1, max: 1, until: 'time', ...j.ask }, F); let n, c = 0; const t = performance.now(); while (!(n = g.next()).done) c++; if (!n.value) { window.hand = null; return 'none'; } window.hand = s.film.lab.poseOf(n.value, n.value.aim()); if (/^sky:/.test(j.ask.id ?? '')) s.film.sky.shown(j.ask.id); return { ms: Math.round(performance.now() - t), tries: c, score: +n.value.score.toFixed(2), why: n.value.why }; }
      const [x, y, z] = j.eye, [lx, ly, lz] = j.at, dx = lx - x, dy = ly - y, dz = lz - z; window.hand = { x, y: j.over ? s.cur.T.h(x, z) + y : y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fov: j.fov ?? 34 }; return null;
    }, [j, j === jobs[0]]);
    if (found === 'none') { console.log(j.n, 'none'); continue; }
    for (let k = 0; k < +(E.STEPS || 50) / 5; k++) { await p.evaluate(async () => { for (let i = 0; i < 5; i++) await __guard.step(50); }); await quiet(); }
    const m = await p.evaluate(async () => { const s = window.seaglass; __guard.paint = true; await __guard.step(50); drew.tris = drew.draws = 0; await __guard.step(50); __guard.paint = false; const c = s.camera, f = (v) => +v.toFixed(1); return { eye: c.position.toArray().map(f), yaw: +c.rotation.y.toFixed(3), fov: f(c.fov), over: f(c.position.y - s.cur.T.h(c.position.x, c.position.z)), sun: +s.film.world.sun().y.toFixed(3), Mtris: +(drew.tris / 1e6).toFixed(2), draws: drew.draws }; });
    await p.screenshot({ path: path.join(OUT, `${j.n}.jpg`), type: 'jpeg', quality: 88 }); console.log(j.n, JSON.stringify({ ...m, ...(found ?? {}), s: Math.round((Date.now() - t0) / 1000) }));
  } catch (e) { console.log(j.n, 'ERR', e.message.slice(0, 400)); }
  for (const e of await p.evaluate(() => __guard.errors)) errs.add(e); console.log(errs.size ? 'ERRORS: ' + [...errs].join(' | ').slice(0, 3000) : 'no errors'); await b.close(); process.exit(errs.size ? 1 : 0);
})().catch((e) => { console.log('stopped:', e.message.slice(0, 900)); process.exit(1); });
