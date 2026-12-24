// LAB: what a frame hands to the GPU, pass by pass (the shadows close by and far off, the picture, the sea's top, the
// finish), and the picture itself, from five set places on the island well on in its life: by the house, at the forest's
// edge, in the forest, on the beach, at the waterline. Time and chance are the check's (life-guard/app-clock.js), so two
// builds asked for the same things give the same picture to the pixel, or differ. Drawn in software: counts, no speeds.
// Usage (a build served at PORT): node tools/lab/stage1-look.cjs     (env PORT 4174, OUT look, TAG now, SIZE 640x360,
//   TIME 12:00, WX clear, TIER high, EXTRA the URL's more — &look=2 —, ONLY names (sky: from high up; under: under the water), PICTURES 0: counts alone;
//   ORDERS 1: each picture again, the moment held, with the sky and the deep water drawn first, and with everything handed
//   to the GPU whether seen or not (plants, reef, both); PAN 60: so many frames more, the view turning;
//   LATER 12 hours after the save; WHY 60: so many seconds more at each place, and each time the far shadows are drawn
//   anew, why, and which things came or went)
// Two folders of pictures against each other: node tools/lab/stage1-look.cjs diff A-dir/tag B-dir/tag
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('playwright');
const E = process.env, exe = E.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const DIFF = `async ([a, b]) => { const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
  const A = await px(a), B = await px(b); let n = 0, big = 0, max = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d) n++; if (d > 8) big++; if (d > max) max = d; } return { of: A.length / 4, differ: n, over8: big, max }; }`;
(async () => {
  const b = await chromium.launch({ executablePath: exe, args }); process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  if (process.argv[2] === 'diff') {
    const [A, B] = process.argv.slice(3), p = await b.newPage(), url = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
    for (const f of fs.readdirSync(path.dirname(A)).filter((f) => f.startsWith(path.basename(A) + '-') && f.endsWith('.png'))) { const o = path.join(path.dirname(B), path.basename(B) + f.slice(path.basename(A).length)); if (fs.existsSync(o)) console.log(f.slice(path.basename(A).length + 1, -4), JSON.stringify(await p.evaluate(eval(DIFF), [url(path.join(path.dirname(A), f)), url(o)]))); }
    await b.close(); return;
  }
  const OUT = E.OUT || 'look', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '640x360').split('x').map(Number), here = path.join(__dirname, 'life-guard'), MS = 50;
  fs.mkdirSync(OUT, { recursive: true });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()); start.sim += Number(E.LATER || 0) * 3600e3;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), origin = `http://127.0.0.1:${E.PORT || 4174}`;
  await ctx.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(1800000); let onWay = 0; const errs = new Set();
  p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errs.add(m.text().slice(0, 300)); });
  p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = ${E.PICTURES !== '0'};`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
  await p.addInitScript(() => {
    const G = window.__gl = { pass: 'other', by: {} }, P = WebGL2RenderingContext.prototype, w = (n, f) => { const o = P[n]; P[n] = function (...x) { const [mode, c, k] = f(x); if (c * k) { const q = G.by[G.pass] ??= [0, 0]; q[0]++; if (mode === 4) q[1] += c / 3 * k; } return o.apply(this, x); }; };
    w('drawElements', (x) => [x[0], x[1], 1]); w('drawArrays', (x) => [x[0], x[2], 1]); w('drawElementsInstanced', (x) => [x[0], x[1], x[4]]); w('drawArraysInstanced', (x) => [x[0], x[2], x[3]]);
  });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
  await p.goto(`${origin}/?debug&lab&live&nopip&tier=${E.TIER || 'high'}&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate(`__guard.step(${MS})`); await quiet(); }
  const places = await p.evaluate(() => {
    const s = window.seaglass; s.endOpening?.(); s.hold(true); __guard.paint = false;
    const c = s.cur, T = c.T, g = (x, z) => c.loc.f(x, z), out = {}, sh = c.shore, home = [61, -145], can = (x, z) => T.landCover(x, z).can, hy = g(home[0], home[1]);
    const look = (from, at) => { const d = [at[0] - from[0], at[1] - from[1], at[2] - from[2]], l = Math.hypot(...d); return { pos: from, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
    out.homestead = look([home[0] + 9, hy + 7.5, home[1] + 9], [home[0], hy + 0.5, home[1]]);   // (all as cull-look.cjs and reef-look.cjs find them)
    let best = null;
    for (let r = 6; r < 80 && !best; r += 2) for (let a = 0; a < 6.28 && !best; a += 0.1) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; if (can(x, z) > 0.7 && can(x - Math.cos(a) * 9, z - Math.sin(a) * 9) < 0.15 && g(x, z) > 0.5) best = [x, z, a]; }
    { const [x, z, a] = best, cx = x - Math.cos(a) * 9, cz = z - Math.sin(a) * 9; out.edge = look([cx, g(cx, cz) + 1.6, cz], [x, g(x, z) + 2.2, z]); }
    let inn = null;
    for (let r = 10; r < 120 && !inn; r += 3) for (let a = 0; a < 6.28 && !inn; a += 0.15) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; if (can(x, z) > 0.85 && [0, 1, 2, 3, 4, 5].every((k) => can(x + Math.cos(k * 1.05) * 10, z + Math.sin(k * 1.05) * 10) > 0.7) && !(T.solids?.hit?.(x, z, { r: 0.8, y0: 0, y1: 2, step: 0.1 }, g(x, z)))) inn = [x, z, a]; }
    { const [x, z, a] = inn; out.inside = look([x, g(x, z) + 1.7, z], [x + Math.cos(a) * 10, g(x, z) + 2.4, z + Math.sin(a) * 10]); }
    const d0 = sh.lists.drift.slice().sort((u, v) => (u.x - home[0]) ** 2 + (u.z - home[1]) ** 2 - (v.x - home[0]) ** 2 - (v.z - home[1]) ** 2)[0];
    { const sx = -Math.sin(d0.ry), sz = -Math.cos(d0.ry), cx = d0.x + sx * 3.5 + Math.cos(d0.ry) * 1.5, cz = d0.z + sz * 3.5 - Math.sin(d0.ry) * 1.5; out.beach = look([cx, g(cx, cz) + 1.4, cz], [d0.x, d0.y + 0.2, d0.z]); }
    { const N = sh.lists.naupaka; let q = null, n = 0, away = null;
      for (const c of N) { const k = N.filter((v) => Math.hypot(v.x - c.x, v.z - c.z) < 30).length; if (k <= n) continue;
        for (let a = 0; a < 6.28; a += 0.1) { let ok = true; for (let d = 6; d <= 126 && ok; d += 6) ok = can(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d) < 0.05 && g(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d) < 2.5; if (ok) { n = k; q = c; away = [Math.cos(a), Math.sin(a)]; break; } } }
      const x = q.x + away[0] * 60, z = q.z + away[1] * 60; out.waterline = { ...look([x, 0.02, z], [q.x, q.y + 0.6, q.z]), sea: 1 };
      const ux = q.x + away[0] * 126, uz = q.z + away[1] * 126, uy = Math.min(-0.8, g(ux, uz) + 1.5); out.under = look([ux, uy, uz], [ux + away[0] * 20, uy + 1.5, uz + away[1] * 20]); }
    out.sky = look([home[0] - 60, hy + 70, home[1] + 90], [home[0], hy, home[1]]);
    // whose pass a draw is
    const R = s.renderer, own = R.render.bind(R), G = window.__gl, L = s.landShadow;
    R.render = (scene, cam) => { const was = G.pass; G.pass = cam.isOrthographicCamera && L && L.cams?.includes(cam) ? (cam === L.cams[0] ? 'shadow near' : 'shadow far') : scene === s.scene ? 'picture' : scene.children.some((o) => o.material?.uniforms?.uDrop) ? 'sea top' : 'finish'; try { own(scene, cam); } finally { G.pass = was; } };
    window.__one = (keep) => { G.by = {}; s.advance(1, 0.05); const o = JSON.parse(JSON.stringify(G.by)); if (!keep) return o;
      const cv = document.createElement('canvas'), src = R.domElement; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); return [o, cv.toDataURL('image/png').split(',')[1]]; };
    return out;
  });
  // (look 2: the made models and the residents' new bodies come in after the island: until then today's shapes stand there)
  for (let k = 0, n = 0; k < 600 && n < 5; k++) n = (await p.evaluate(async () => { const s = window.seaglass, m = s.models2?.(), A = s.cur.residents.acting; if (!m?.files.length) return true; const q = __guard.paint; __guard.paint = false; s.advance(1, 0.05); for (let k = 0; k < 4; k++) { __guard.step(50); await __guard.settle(); } __guard.paint = q; return m.draws > 0 && !m.waiting && (!A || A.settled); })) ? n + 1 : 0;
  const rows = {}, add = (a, o, k = 1) => { for (const n in o) { const q = a[n] ??= [0, 0]; q[0] += o[n][0] * k; q[1] += o[n][1] * k; } return a; };
  const say = (o) => { const t = [0, 0]; for (const n in o) { t[0] += o[n][0]; t[1] += o[n][1]; } return ['shadow near', 'shadow far', 'picture', 'sea top', 'finish'].filter((n) => o[n]).map((n) => `${n} ${Math.round(o[n][0])}/${Math.round(o[n][1])}`).join('  ') + `  ALL ${Math.round(t[0])}/${Math.round(t[1])}`; };
  for (const name of (E.ONLY || 'homestead,edge,inside,beach,waterline').split(',')) {
    const q = places[name]; if (!q) { console.log('no place for', name); continue; }
    const first = await p.evaluate((q) => { const s = window.seaglass, c = s.cur, at = () => { const y = q.pos[1] + (q.sea ? s.swellAt(q.pos[0], q.pos[2]) : 0); s.aim([q.pos[0], y, q.pos[2]], q.yaw, q.pitch); }; at(); const o = window.__one(false); for (let k = 0; k < 400 && c.grow?.(s.drone.pos); k++); for (let k = 0; k < 60; k++) { at(); s.advance(1, 0.05); } at(); return o; }, q);
    const r = rows[name] = { cut: first };
    r.still = await p.evaluate(() => { const l = []; for (let k = 0; k < 20; k++) l.push(window.__one(false)); return l; }).then((l) => l.reduce((a, o) => add(a, o, 1 / l.length), {}));
    console.log(name.padEnd(10), 'still, a frame:', say(r.still), '\n           the first frame after a cut there:', say(first));
    if (E.PAN) { const l = await p.evaluate(({ q, n }) => { const s = window.seaglass, l = []; for (let k = 0; k < n; k++) { s.aim([q.pos[0], q.pos[1] + (q.sea ? s.swellAt(q.pos[0], q.pos[2]) : 0), q.pos[2]], q.yaw + k * 0.02, q.pitch); l.push(window.__one(false)); } s.aim([q.pos[0], q.pos[1] + (q.sea ? s.swellAt(q.pos[0], q.pos[2]) : 0), q.pos[2]], q.yaw, q.pitch); return l; }, { q, n: +E.PAN }); r.pan = l.reduce((a, o) => add(a, o, 1 / l.length), {}); console.log('           turning, a frame:', say(r.pan)); }
    if (E.WHY) console.log((await p.evaluate(({ q, n }) => {
      const s = window.seaglass, L = s.landShadow, G = window.__gl, out = []; let was = null, t = 0; if (!L?.known) return ['no far shadows kept'];
      const own = L.begin; L.begin = function (...x) { own.apply(this, x); const now = new Map(); this.standing(this.at, x[2], (k) => now.set(k.mesh, k.hash)); let d = '';
        if (was) { const name = (m) => { const path = []; for (let o = m; o; o = o.parent) path.push(o.name || Object.keys(o.userData)[0] || o.type[0]); return `${m.id}[${path.slice(0, 5).join('<')}] ${m.isInstancedMesh ? 'inst ' + m.count : 'r' + m.geometry.boundingSphere?.radius.toFixed(1)} at ${m.getWorldPosition(m.position.clone()).toArray().map((v) => v.toFixed(1))}`; };
          const c = []; for (const [m, h] of now) if (was.get(m) !== h) c.push((was.has(m) ? '~' : '+') + name(m)); for (const [m] of was) if (!now.has(m)) c.push('-' + name(m)); d = c.length + ': ' + c.slice(0, 6).join('  '); }
        was = now; out.push(`             ${t.toFixed(1)} s ${L.stats.far.why} ${d}`); };
      for (let k = 0; k < n * 20; k++) { t = k * 0.05; s.aim([q.pos[0], q.pos[1] + (q.sea ? s.swellAt(q.pos[0], q.pos[2]) : 0), q.pos[2]], q.yaw, q.pitch); s.advance(1, 0.05); }
      delete L.begin; return out;
    }, { q, n: +E.WHY })).join('\n'));
    if (E.PICTURES !== '0') {
      const shoot = (first) => p.evaluate((first) => { const s = window.seaglass; if (first !== null) s.scene.traverse((o) => { if (o.renderOrder === 90 || o.renderOrder === 91 || o.userData.was !== undefined) { o.userData.was ??= o.renderOrder; if (o.userData.was === 90) o.material.depthFunc = first ? 3 : 2; delete o.renderOrder; if (first) Object.defineProperty(o, 'renderOrder', { configurable: true, enumerable: true, get: () => (o.userData.was === 91 ? -1 : 0), set() {} }); else o.renderOrder = o.userData.was; } }); __guard.paint = true; let r; for (let k = 0; k < 2; k++) { const t = window.__one(true); r = t; } __guard.paint = false; return r[1]; }, first);
      if (E.ORDERS) {   // (the moment held: the same frame in either order)
        await p.evaluate(() => { const s = window.seaglass; window.__keepOne = window.__one; const G = window.__gl; const own = s.advance; window.__one = (keep) => { own(1, 0); if (!keep) return {}; const cv = document.createElement('canvas'), src = s.renderer.domElement; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); return [{}, cv.toDataURL('image/png').split(',')[1]]; }; });
        let last = await shoot(null); for (let k = 0; k < 30; k++) { const was = last; last = await shoot(null); if (was === last) break; }   // (the eye's own getting used to the light done)
        last = await shoot(false); const firstO = await shoot(true), again = await shoot(false); const whole = []; for (const which of ['plants', 'reef', 'both']) { const set = (on) => p.evaluate(([w, on]) => { const c = window.seaglass.cur; if (w !== 'reef') c.T.cull.on = on; if (w !== 'plants') c.reef.on = on; }, [which, on]); await set(false); whole.push([which, await shoot(null)]); await set(true); }
        const back = await shoot(null); await p.evaluate(() => { window.__one = window.__keepOne; });
        const u = (x) => 'data:image/png;base64,' + x; console.log('           the same moment twice', JSON.stringify(await p.evaluate(eval(DIFF), [u(last), u(again)])), 'sky first / last', JSON.stringify(await p.evaluate(eval(DIFF), [u(last), u(firstO)])));
        for (const [which, x] of [...whole, ['nothing (again)', back]]) console.log(`           not culled: ${which}`, JSON.stringify(await p.evaluate(eval(DIFF), [u(last), u(x)])));
      }
      fs.writeFileSync(`${OUT}/${TAG}-${name}.png`, Buffer.from(await shoot(null), 'base64'));
    }
  }
  console.log('sun', await p.evaluate(() => { const U = window.seaglass.U; return JSON.stringify({ sun: U.uAirSun.value.y.toFixed(3), moon: U.uAirMoon.value.y.toFixed(3), moonI: U.uMoonI.value.toFixed(2), far: window.seaglass.landShadow?.stats }); }));
  if (errs.size) console.log('ERRORS', [...errs].join(' | '));
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1)); await b.close();
})();
