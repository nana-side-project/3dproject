// LAB: the frames the look is judged by: the residents at their work about the house, two to six metres off, as the stream takes
// them, at several times of the day; each with its draws and triangles. Life is held, the four are put to the work named.
// Usage (a build served at PORT): node tools/lab/frames.cjs   env PORT 4174, OUT frames, TAG now, SIZE 960x540, TIER high, LOOK 2, EXTRA '&…',
//   A shot with "live": "dot" is taken by the stream's own camera for that resident, one with "fixed": "house" by the place's, one with "scene": "fire" or "house" as look 2 takes several at once (src/live/scene2.ts); CAM today: as
//   with look off (src/live/fleet.ts, fixed.ts), else as look 2 takes them (src/live/cam2.ts). With EXTRA '&live' the picture is the live page's own camera's, whatever the shot asks.
//   AT noon,eve,night,rain,moon (MOMENTS), ONLY bench,fire,field,shore,house, SHOTS file.json (your own; see tools/lab/frames.json), TOP 8: what costs most, DO: js run once before (s, res)
const fs = require('fs'), path = require('path'), zlib = require('zlib'); const { chromium } = require('playwright'); const E = process.env;
const MOMENTS = { noon: [12, 0, 'clear'], dawn: [6, 50, 'clear'], half: [16, 30, 'clear'], ten: [9, 40, 'clear'], after: [15, 30, 'clear'], eve: [17, 40, 'clear'], dusk: [19, 50, 'clear'], night: [20, 10, 'clear'], late: [22, 30, 'clear'], moon: [21, 30, 'clear', 'full'], rain: [12, 0, 'rain'], raineve: [17, 0, 'rain'], cloud: [12, 0, 'cloudy'] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), OUT = E.OUT || 'frames', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), here = path.join(__dirname, 'life-guard'); fs.mkdirSync(OUT, { recursive: true });
  process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), origin = `http://127.0.0.1:${E.PORT || 4174}`, all = JSON.parse(fs.readFileSync(E.SHOTS || path.join(__dirname, 'frames.json')));
  const ats = (E.AT || 'noon,eve,night,rain').split(','), names = E.ONLY?.split(','), shots = all.filter((q) => !names || names.includes(q.name)), t0 = Date.now(), said = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, s);
  for (const sky of [...new Set(ats.map((m) => MOMENTS[m][2]))]) {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(1200000);
    await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
    let onWay = 0; const errs = new Set(); p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|Failed to load|GPU stall|GL Driver/.test(m.text())) errs.add(m.text().slice(0, 900)); });
    p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
    await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
    const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
    await p.goto(`${origin}/?debug&lab&nopip&look=${E.LOOK ?? 2}&tier=${E.TIER || 'high'}&time=12:00&wx=${sky}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
    for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
    await p.evaluate(() => { const s = window.seaglass, on = (o, n) => { const u = o[n]; o[n] = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; }; if (s.openSky) { s.openSky.perFrame = 12; on(s.openSky, 'update'); } if (s.sky2) on(s.sky2, 'frame'); s.endOpening?.(); s.hold(true); __guard.paint = false; });
    for (let k = 0, n = 0; k < 900 && n < 5 && E.LOOK !== '0'; k++) { n = (await p.evaluate(async () => { const s = window.seaglass; s.advance(1, 0.05); for (let k = 0; k < 4; k++) { __guard.step(50); await __guard.settle(); } const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); })) ? n + 1 : 0; await new Promise((ok) => setTimeout(ok, 60)); }
    await p.evaluate(() => {
      const s = window.seaglass, res = s.cur.residents, by = Object.fromEntries(res.list.map((r) => [r.id, r])), h = (x, z) => s.cur.loc.f(x, z), P = res.places(), mark = (w) => { for (const q of res.list) { const m = res.sense(q)?.marks.find((m) => w.test(m.label)); if (m) return m; } }, held = {};
      const T = window.__T = { P, h, by, mark, held, home: [61, -145],
        // one resident at a place, at a job, holding something; it stays at it
        put(id, x, z, kind, act, holds = '', face, data) { held[id] = { x, z, kind, act, holds, face, data, t: 2 }; const r = by[id]; r.pos.set(x, h(x, z), z); if (face !== undefined) r.head = face; r.holding = holds; r.task = { kind, x, z, act, dur: 1e4, t: 2, arrived: true, data }; r.act = act; r.talk = null; r.saying = ''; },
        keep(dt) { for (const id in held) { const w = held[id], r = by[id]; w.t += dt; r.pos.set(w.x, h(w.x, w.z), w.z); if (w.face !== undefined) r.head = w.face; r.battery = 0.9; if (r.sp?.living) { r.hunger = 0.1; r.sleepy = 0.1; } r.holding = w.holds; r.talk = null; r.saying = ''; r.act = w.act; if (r.task?.kind !== w.kind) r.task = { kind: w.kind, x: w.x, z: w.z, act: w.act, dur: 1e4, t: w.t, arrived: true, data: w.data }; r.task.arrived = true; } } };
      const R = s.renderer, own = R.render.bind(R), L = s.landShadow, C = window.__c = { pass: 'other', by: {}, what: new Map() };
      R.render = (sc, cam) => { const was = C.pass, pt = __guard.paint, sky = s.sea2Mats?.()[0]?.uniforms.tSky.value; if (sky && R.getRenderTarget()?.texture === sky) __guard.paint = true;   // (the sky the sea mirrors is drawn one frame in six: left unpainted it was black, and the evening sea with it)
        C.pass = cam.isOrthographicCamera && L && L.cams?.includes(cam) ? (cam === L.cams[0] ? 'shade near' : 'shade far') : sc === s.scene ? 'picture' : s.openSky && sc === s.openSky.scene ? 'soft shade' : 'other'; try { own(sc, cam); } finally { C.pass = was; __guard.paint = pt; } };
      const rb = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, geo, m, o, gr) { const i = R.info.render, a = i.calls, t = i.triangles; rb.call(R, cam, sc, geo, m, o, gr); const q = C.by[C.pass] ??= [0, 0]; q[0] += i.calls - a; q[1] += i.triangles - t; let at = o, n = ''; while (at && !n) { n = at.name || ''; at = at.parent; } const k = C.pass + ' | ' + (n || '?') + ' | ' + (m.name || Object.keys(o.userData)[0] || Object.keys(geo.attributes).join()), w = C.what.get(k) ?? [0, 0]; w[0] += i.calls - a; w[1] += i.triangles - t; C.what.set(k, w); };
    });
    said(`${sky}: the island`); if (E.DO) said(JSON.stringify(await p.evaluate(`(async (s, res, T) => { ${E.DO} })(window.seaglass, window.seaglass.cur.residents, window.__T)`)));
    for (const m of ats.filter((m) => MOMENTS[m][2] === sky)) for (const q of shots) {
      if (q.at && !q.at.includes(m)) continue;
      const r = await p.evaluate(async ({ q, h, mi, full, top, today }) => {
        const s = window.seaglass, c = s.cur, T = window.__T, C = window.__c, tz = c.loc.tz * 3600000, day = window.__day0 ??= Math.floor((s.clock.ms + tz) / 864e5) * 864e5; let ms = day - tz + (h * 60 + mi) * 60000;
        s.clock.live = false; s.clock.speed = 0; s.clock.ms = ms; s.setWx({}); if (full) s.clock.ms = Date.UTC(2026, 11, 24) - tz + (h * 60 + mi) * 60000; s.U.uTime.value += 60;
        for (const id in T.held) delete T.held[id]; (0, eval)(`(s, res, T, by, q) => { ${q.do} }`)(s, c.residents, T, T.by, q);
        s.watch.r = null; let pose = null, note = '';
        if (q.live && s.cam2Look && !today) { const r = T.by[q.live].pos; for (let k = 0; k < 60; k++) { T.keep(0.05); s.aim([r.x + 3, r.y + 2.5, r.z + 3], Math.PI / 4, -0.4, 60); s.advance(1, 0.05); } await __guard.settle(); }   // (in its stance first: the camera goes by the face as it is drawn)
        if (q.scene) for (let k = 0; k < 60; k++) { T.keep(0.05); s.aim([T.P.hut.x + 8, T.h(T.P.hut.x, T.P.hut.z) + 3, T.P.hut.z + 8], Math.PI / 4, -0.2, 60); s.advance(1, 0.05); }
        if (q.live || q.fixed || q.scene) {
          const L = window.__look ??= s.cam2Look(), P = T.P, at = (p, fov) => { const x = p.lx - p.x, y = p.ly - p.y, z = p.lz - p.z; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)), fov }; };
          if (q.live) { const w = T.by[q.live]; w.head = T.held[q.live].face ?? w.head; pose = today ? at(L.today(w), 70) : L.shot(w); s.watch.r = w; note = today ? 'off ' + L.today(w).off + ' ' + JSON.stringify(pose) : JSON.stringify(L.rig.now?.parts, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)) + ` score ${L.rig.now?.score.toFixed(2)} d ${L.rig.now?.d.toFixed(1)} up ${L.rig.now?.up.toFixed(1)}`; }
          else if (q.scene) { const l = L.scene(q.scene, true) ?? [], v = l[q.nth ?? 0]; if (!v) return { none: true }; pose = { ...v }; if (s.cam2) s.cam2.scene = { key: q.scene, who: Object.keys(T.held).map((id) => T.by[id]) }; const say = (v) => `${v.score.toFixed(2)} faces ${v.faces} d ${v.d.toFixed(1)} fov ${v.fov} [${v.seen.map((o) => `${o.id} ${o.a}° ${o.u.toFixed(2)},${o.v.toFixed(2)} ${o.px.toFixed(3)} ok${o.ok.toFixed(2)}`).join('; ')}] ${Object.entries(v.parts).map(([k, x]) => k + ' ' + x.toFixed(2)).join(' ')}`; note = l.slice(0, 1).map(say).join('') + ' of ' + l.length; }
          else { const t = { x: P.hut.x, y: T.h(P.hut.x, P.hut.z), z: P.hut.z }, o = L.fixed(t, 3.2), n = today ? null : L.place({ ...t }); pose = at(n ?? o, n?.fov ?? 70); note = JSON.stringify(n ?? o); }
          pose.fov ??= 70; q.from = [0, 0, 0]; q.to = [0, 0, 1]; q.fov = pose.fov;
        }
        const [x0, u0, z0] = q.from, [x1, u1, z1] = q.to, g = (x, z) => Math.max(0, T.h(x, z)), f = [x0, g(x0, z0) + u0, z0], d = [x1 - x0, g(x1, z1) + u1 - f[1], z1 - z0], l = Math.hypot(...d), yaw = pose ? pose.yaw : Math.atan2(-d[0], -d[2]), pitch = pose ? pose.pitch : Math.asin(d[1] / l); if (pose) f.splice(0, 3, pose.x, pose.y, pose.z);
        const aim = () => s.aim(f, yaw, pitch, q.fov); aim();
        // (the first frame after the cut, as it is drawn with what stands ready then)
        let first = null; { const I = s.renderer.info, was = I.autoReset; T.keep(0.02); __guard.paint = true; I.autoReset = false; C.by = {}; I.reset(); aim(); s.advance(1, 0.02); first = [I.render.calls, I.render.triangles, Object.entries(C.by).map(([k, v]) => k + ' ' + v[0] + '/' + Math.round(v[1] / 1000) + 'k').join(', ')]; I.autoReset = was; __guard.paint = false; aim(); }
        for (let k = 0; k < 400 && c.grow?.(s.drone.pos); k++);
        for (let k = 0; k < (q.warm ?? 130); k++) { T.keep(0.05); aim(); s.advance(1, 0.05); if (k % 5 === 4) await __guard.step(50); } await __guard.settle(); aim();
        __guard.paint = true; const I = s.renderer.info, was = I.autoReset; I.autoReset = false; for (let k = 0; k < 2; k++) { T.keep(0.02); aim(); s.advance(1, 0.02); } C.by = {}; C.what.clear(); I.reset(); aim(); s.advance(1, 0.02); const n = [I.render.calls, I.render.triangles]; I.autoReset = was;
        const cv = document.createElement('canvas'), src = s.renderer.domElement; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); __guard.paint = false; const A = [...C.what], best = (j) => A.sort((a, b) => b[1][j] - a[1][j]).slice(0, top).map(([k, v]) => `${v[0]}/${Math.round(v[1] / 100) / 10}k ${k}`);
        if (s.cam2) note += ' ON AIR ' + JSON.stringify({ key: s.cam2.key, shot: s.cam2.shot, stats: s.cam2.rig.stats, house: s.cam2.house.now && s.cam2.house.key, today: s.camToday().position.toArray() }, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)); const e = s.camera.matrixWorld.elements, off = Math.hypot(e[12] - f[0], e[13] - f[1], e[14] - f[2]);
        return { first, note, url: cv.toDataURL('image/png').split(',')[1], n, by: Object.fromEntries(Object.entries(C.by).map(([k, v]) => [k, v[0] + '/' + Math.round(v[1] / 1000) + 'k'])), tris: best(1), draws: best(0), off: +off.toFixed(2), light: [s.U.uAirSun.value.y, s.U.uMoonI.value, s.U.uCloud.value, s.U.uRain.value].map((v) => +v.toFixed(2)) };
      }, { q, h: MOMENTS[m][0], mi: MOMENTS[m][1], full: !!MOMENTS[m][3], top: +(E.TOP || 0), today: E.CAM === 'today' });
      if (r.none) { said(`${m} ${q.name}: no such picture`); continue; }
      fs.writeFileSync(`${OUT}/${TAG}-${m}-${q.name}.png`, Buffer.from(r.url, 'base64')); said(`${m} ${q.name}: ${r.n[0]} draws, ${(r.n[1] / 1e6).toFixed(2)} M ${JSON.stringify(r.by)} first after the cut: ${r.first[0]} draws, ${(r.first[1] / 1e6).toFixed(2)} M (${r.first[2]}) light ${r.light} ${r.note}${r.off > 1 ? ' THE CAMERA IS ELSEWHERE ' + r.off : ''}`);
      if (E.TOP) console.log('   ' + r.tris.join('\n   ') + '\n   -- draws\n   ' + r.draws.join('\n   '));
    }
    const g = await p.evaluate('__guard.errors.slice(0, 5)'); if (g.length) console.log('IN THE PAGE', g.join('\n')); if (errs.size) console.log('SAID', [...errs].join('\n').slice(0, 3000)); await p.context().close();
  }
  await b.close();
})().catch((e) => { console.log('stopped:', e.message.slice(0, 1500)); process.exit(1); });
