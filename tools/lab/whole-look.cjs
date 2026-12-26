// LAB: everything of look 2 on the residents' island at once — ground, sea, sky, plants, house, things, reef, animals, the
// residents — from places all about it, at several times of the day, with what each frame takes: draws and triangles pass by
// pass, and which things take most. A saved island well on in its life; time and chance are the check's (life-guard/app-clock.js).
// Usage (a build served at PORT): node tools/lab/whole-look.cjs
//   env PORT 4174, OUT whole, TAG now, SIZE 960x540, TIER high, LOOK 2, EXTRA '&…', AT noon,eve,night,rain (see MOMENTS),
//       PLACES home,house-s,… (see `places` below; default: all), TOP 8: so many of the costliest things a picture; PICTURES 0: counts alone, SAY 1: where the places are, SINCE file: only those not taken since that file was written (after a page died),
//       MY 'name:x,y,z,tx,ty,tz;…': places of your own (y, ty over the ground, or the sea's own height with y < 0); DO: js run once (s at hand)
const fs = require('fs'), path = require('path'), zlib = require('zlib'); const { chromium } = require('playwright'); const E = process.env;
const MOMENTS = { noon: [12, 0, 'clear'], ten: [10, 0, 'clear'], after: [15, 30, 'clear'], eve: [17, 40, 'clear'], night: [22, 30, 'clear'], dawn: [6, 50, 'clear'], rain: [12, 0, 'rain'], raineve: [17, 0, 'rain'], storm: [14, 0, 'storm'], cloud: [12, 0, 'cloudy'] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), OUT = E.OUT || 'whole', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), here = path.join(__dirname, 'life-guard'); fs.mkdirSync(OUT, { recursive: true });
  process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), origin = `http://127.0.0.1:${E.PORT || 4174}`; start.sim += Number(E.LATER || 0) * 3600e3;
  const ats = (E.AT || 'noon,eve,night,rain').split(','), t0 = Date.now(), said = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, s);
  for (const sky of [...new Set(ats.map((m) => MOMENTS[m][2]))]) {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(1200000);
    await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
    let onWay = 0; const errs = new Set(); p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|Failed to load|GPU stall|GL Driver/.test(m.text())) errs.add(m.text().slice(0, 900)); });
    p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
    await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
    const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
    await p.goto(`${origin}/?debug&lab&live&nopip&look=${E.LOOK ?? 2}&tier=${E.TIER || 'high'}&time=12:00&wx=${sky}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
    for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
    await p.evaluate(() => { const s = window.seaglass, on = (o, n) => { const u = o[n]; o[n] = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; }; if (s.openSky) { s.openSky.perFrame = 12; on(s.openSky, 'update'); } if (s.sky2) on(s.sky2, 'frame'); s.endOpening?.(); s.hold(true); __guard.paint = false; });
    for (let k = 0, n = 0; k < 900 && n < 5 && E.LOOK !== '0'; k++) { n = (await p.evaluate(async () => { const s = window.seaglass; s.advance(1, 0.05); for (let k = 0; k < 4; k++) { __guard.step(50); await __guard.settle(); } const m = s.models2?.(), A = s.cur.residents.acting; return !m?.files.length || (!m.waiting && (!A || A.settled) && (!s.groundReady || s.groundReady() > 6)); })) ? n + 1 : 0; await new Promise((ok) => setTimeout(ok, 60)); }
    if (E.DO) said(JSON.stringify(await p.evaluate(`(async (s) => { ${E.DO} })(window.seaglass)`)));
    const places = await p.evaluate((mine) => {
      const s = window.seaglass, c = s.cur, T = c.T, g = (x, z) => c.loc.f(x, z), G = (x, z) => Math.max(0, g(x, z)), can = (x, z) => T.landCover(x, z).can, home = [61, -145], hy = g(...home), out = {};
      const look = (a, b, sea) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return { pos: a, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l), sea }; };
      out.home = look([home[0] + 9, hy + 5, home[1] + 9], [home[0], hy + 0.5, home[1]]);
      const O = c.residents.builtOld, hg = O?.house[0].parent, V = O?.house[0].position.constructor;
      const q = (n, from, to) => { if (!hg) return; hg.updateWorldMatrix(true, false); const a = hg.localToWorld(new V(...from)), b = hg.localToWorld(new V(...to)); a.y = Math.max(a.y, G(a.x, a.z) + 0.9); out[n] = look(a.toArray(), b.toArray()); };
      q('house-s', [3.4, 1.75, 6.0], [0, 1.2, 0]); q('house-w', [-6.2, 2.2, 3.4], [0, 1.2, 0]); q('house-n', [3.5, 2.0, -6.0], [0, 1.2, 0]); q('house-e', [7, 2.4, -0.5], [0, 1.0, 0]);
      // (in the thick of the nearest wood, then out of it toward home as far as open ground: there its edge)
      let best = null; for (let r = 14; r < 140 && !best; r += 2) for (let a = 0; a < 6.28 && !best; a += 0.08) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; let ok = can(x, z) > 0.7 && g(x, z) > 0.5; for (let k = 0; k < 8 && ok; k++) ok = can(x + Math.cos(k * 0.785) * 8, z + Math.sin(k * 0.785) * 8) > 0.6; if (ok) best = [x, z, a]; }
      { const [x, z, a] = best, u = -Math.cos(a), v = -Math.sin(a), L = c.solids, body = { r: 0.9, y0: 0, y1: 2.5, step: 0.1 }; let q = 0; while (q < 90 && (can(x + u * q, z + v * q) > 0.12 || can(x + u * (q + 5), z + v * (q + 5)) > 0.12)) q += 0.5; const ex = x + u * (q + 6), ez = z + v * (q + 6); out.edge = look([ex, G(ex, ez) + 1.7, ez], [x + u * q, G(x + u * q, z + v * q) + 1.6, z + v * q]);
        let b = [x, z]; for (let k = 0; k < 40; k++) { const w = k * 2.4, d = Math.sqrt(k) * 0.6, X = x + Math.cos(w) * d, Z = z + Math.sin(w) * d; if (!L?.hit?.(X, Z, body, G(X, Z))) { b = [X, Z]; break; } } out.inside = look([b[0], G(...b) + 1.6, b[1]], [b[0] + Math.cos(a + 0.5) * 8, G(b[0] + Math.cos(a + 0.5) * 8, b[1] + Math.sin(a + 0.5) * 8) + 1.3, b[1] + Math.sin(a + 0.5) * 8]); }
      const line = (a) => { let r = 20; while (g(home[0] + Math.cos(a) * r, home[1] + Math.sin(a) * r) > 0 && r < 300) r += 0.25; return [home[0] + Math.cos(a) * r, home[1] + Math.sin(a) * r]; };
      let A = 2, bc = 1e9; for (let a = 0.8; a < 3.3; a += 0.05) { const w = line(a), dx = Math.cos(a), dz = Math.sin(a); let n = Math.abs(a - 2) * 6; for (let q = 1; q < 14; q += 2) for (let k = -24; k <= 24; k += 4) n += can(w[0] - dx * q - dz * k, w[1] - dz * q + dx * k) > 0.15 ? 1 : 0; if (n < bc) { bc = n; A = a; } }
      const [wx, wz] = line(A), u = Math.cos(A), v = Math.sin(A);
      { const f = [wx - u * 8, 0, wz - v * 8]; f[1] = G(f[0], f[2]) + 1.6; out.beach = look(f, [wx + u * 6 - v * 4, 0.35, wz + v * 6 + u * 4]); const h = [wx + u * 5, 1.5, wz + v * 5]; out.shore = look(h, [wx - u * 20, G(wx - u * 20, wz - v * 20) + 1.5, wz - v * 20 + u * 6]); }
      // (the first place outward with 2 m of water, and one deep over the reef, near many corals)
      let d2 = 4; while (g(wx + u * d2, wz + v * d2) > -1.6 && d2 < 200) d2 += 1; out.waterline = look([wx + u * d2, 0.02, wz + v * d2], [wx + u * (d2 + 10), -0.4, wz + v * (d2 + 10)], true);
      const cells = c.cells.filter((k) => k.r2?.coral), near = []; for (const k of cells) { const M = k.mesh.instanceMatrix.array; for (let i = 0; i < k.mesh.count; i++) near.push([M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14]]); }
      const reefs = []; for (const [lo, hi] of [[-3.2, -1.8], [-8, -4]]) { let top = null, n0 = -1; for (let i = 0; i < near.length; i += 23) { const [x, y, z] = near[i]; if (y < lo || y > hi || Math.hypot(x - home[0], z - home[1]) > 260) continue; let n = 0; for (let j = 0; j < near.length; j += 3) if (Math.abs(near[j][0] - x) < 7 && Math.abs(near[j][2] - z) < 7) n++; if (n > n0) { n0 = n; top = near[i]; } } if (top) reefs.push(top); }
      reefs.forEach(([x, y, z], i) => { let bestA = 0, bh = 1e9; for (let a = 0; a < 6.28; a += 0.3) { const h = g(x + Math.cos(a) * 5, z + Math.sin(a) * 5); if (h < bh) { bh = h; bestA = a; } } const px = x + Math.cos(bestA) * 5, pz = z + Math.sin(bestA) * 5, py = Math.min(-0.7, Math.max(bh + 1.2, y + 1.3)); out['under' + (i + 1)] = look([px, py, pz], [x, y + 0.35, z]); });
      out.air = look([118, G(118, -78) + 38, -78], [52, 0, -158]);
      for (const m of (mine || '').split(';').filter(Boolean)) { const [n, r] = m.split(':'), [x, y, z, a, h, e] = r.split(',').map(Number); out[n] = look([x, y < 0 ? y : G(x, z) + y, z], [a, h < 0 ? h : G(a, e) + h, e], false); }
      // whose pass a draw is, and what it draws
      const R = s.renderer, own = R.render.bind(R), L = s.landShadow, C = window.__c = { pass: 'other', by: {}, what: new Map() };
      R.render = (sc, cam) => { const was = C.pass; C.pass = cam.isOrthographicCamera && L && L.cams?.includes(cam) ? (cam === L.cams[0] ? 'shade near' : 'shade far') : sc === s.scene ? 'picture' : s.openSky && sc === s.openSky.scene ? 'soft shade' : sc.children.some((o) => o.material?.uniforms?.uDrop) ? 'sea top' : 'other'; try { own(sc, cam); } finally { C.pass = was; } };
      const rb = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, geo, m, o, gr) { const i = R.info.render, a = i.calls, t = i.triangles; rb.call(R, cam, sc, geo, m, o, gr); const q = C.by[C.pass] ??= [0, 0]; q[0] += i.calls - a; q[1] += i.triangles - t; let at = o, n = ''; while (at && !n) { n = at.name || ''; at = at.parent; } const k = C.pass + ' | ' + (n || '?') + ' | ' + (m.name || Object.keys(o.userData)[0] || Object.keys(geo.attributes).join()), w = C.what.get(k) ?? [0, 0]; w[0] += i.calls - a; w[1] += i.triangles - t; C.what.set(k, w); };
      return out;
    }, E.MY);
    said(`${sky}: the island, places ${Object.keys(places)}`); if (E.SAY) console.log(JSON.stringify(places));
    for (const m of ats.filter((m) => MOMENTS[m][2] === sky)) for (const name of (E.PLACES || Object.keys(places).filter((k) => k !== 'air').join()).split(',')) {
      if (E.SINCE && fs.existsSync(`${OUT}/${TAG}-${m}-${name}.png`) && fs.statSync(`${OUT}/${TAG}-${m}-${name}.png`).mtimeMs > fs.statSync(E.SINCE).mtimeMs) continue;
      const q = places[name]; if (!q) { console.log('no place', name); continue; } const t = Date.now();
      const r = await p.evaluate(async ({ q, h, mi, W, H, top, pic }) => {
        const s = window.seaglass, c = s.cur, C = window.__c, tz = c.loc.tz * 3600000, day = Math.floor((s.clock.ms + tz) / 864e5) * 864e5, ms = day - tz + (h * 60 + mi) * 60000, turned = Math.abs(ms - s.clock.ms) > 6e5;
        s.clock.live = false; s.clock.speed = 0; s.clock.ms = ms; if (turned) s.U.uTime.value += 60; s.setWx({});
        const aim = () => s.aim([q.pos[0], q.pos[1] + (q.sea ? s.swellAt(q.pos[0], q.pos[2]) : 0), q.pos[2]], q.yaw, q.pitch); aim(); for (let k = 0; k < 400 && c.grow?.(s.drone.pos); k++);
        for (let k = 0; k < 90; k++) { aim(); s.advance(1, 0.05); if (k % 5 === 4) await __guard.step(50); } await __guard.settle(); aim();
        __guard.paint = !!pic; const I = s.renderer.info, keep = I.autoReset; I.autoReset = false; for (let k = 0; k < (pic ? 2 : 0); k++) { aim(); s.advance(1, 0.02); } C.by = {}; C.what.clear(); I.reset(); aim(); s.advance(1, 0.02); const all = [I.render.calls, Math.round(I.render.triangles)]; I.autoReset = keep;
        let url = ''; if (pic) { const cv = document.createElement('canvas'), src = s.renderer.domElement; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); url = cv.toDataURL('image/png').split(',')[1]; } __guard.paint = false;
        const l = [...C.what], best = (j) => l.sort((a, b) => b[1][j] - a[1][j]).slice(0, top).map(([k, v]) => `${v[0]}/${Math.round(v[1] / 100) / 10}k ${k}`);
        const e = s.camera.matrixWorld.elements, way = [e[12], e[13], e[14]].map((v) => +v.toFixed(2)), off = Math.hypot(way[0] - q.pos[0], way[1] - q.pos[1], way[2] - q.pos[2]);
        return { away: off > 1.5 ? `  THE CAMERA IS ELSEWHERE: ${way}, asked ${q.pos.map((v) => +v.toFixed(2))}` : '', url, all, by: Object.fromEntries(Object.entries(C.by).map(([k, v]) => [k, v[0] + '/' + Math.round(v[1] / 1000) + 'k'])), tris: best(1), draws: best(0), light: [s.U.uAirSun.value.y, s.U.uMoonI.value, s.U.uCloud.value, s.U.uRain.value].map((v) => +v.toFixed(2)), mem: { ...I.memory } };
      }, { q, h: MOMENTS[m][0], mi: MOMENTS[m][1], W, H, top: +(E.TOP || 0), pic: E.PICTURES !== '0' });
      if (r.url) fs.writeFileSync(`${OUT}/${TAG}-${m}-${name}.png`, Buffer.from(r.url, 'base64'));
      said(`${m} ${name}: ${r.all[0]} draws, ${(r.all[1] / 1e6).toFixed(2)} M  ${JSON.stringify(r.by)} sun moon cloud rain ${r.light} pictures ${r.mem.textures}  (${((Date.now() - t) / 1000).toFixed(0)} s)${r.away}`);
      if (E.TOP) console.log('   most triangles: ' + r.tris.join('\n                   ') + '\n   most draws:     ' + r.draws.join('\n                   '));
    }
    const g = await p.evaluate('__guard.errors.slice(0, 5)'); if (g.length) console.log('IN THE PAGE', g.join('\n')); if (errs.size) console.log('SAID', [...errs].join('\n').slice(0, 4000)); await p.context().close();
  }
  await b.close();
})().catch((e) => { console.log('stopped:', e.message.slice(0, 1200)); process.exit(1); });
