// LAB: the residents at their work on the real island with everything of look 2 on (the made models, the new bodies, the built
// things), from places of one's own; and beside each picture what is drawn of whom, and whether anything is drawn twice or not at all.
// Usage (a build served at PORT): node tools/lab/join-look.cjs SHOTS.json     env PORT 4174, OUT join, TAG now, SIZE 960x540, TIER high, TIME 12:00, WX clear, LOOK 2, EXTRA '&act=dot'
//   SHOTS: [{ name, do: 'js, once: res (residents), s (seaglass), by (each resident by id), g (ground at x, z), q (this shot) are at hand', warm: seconds, who: 'dot' or at: [x, z] or 'house', back, up, side (radians), h: how high the middle of the view is, tasks: hold }]
const fs = require('fs'), path = require('path'), zlib = require('zlib'); const { chromium } = require('playwright'); const E = process.env;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), OUT = E.OUT || 'join', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), here = path.join(__dirname, 'life-guard'), shots = JSON.parse(fs.readFileSync(process.argv[2])); fs.mkdirSync(OUT, { recursive: true });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), origin = `http://127.0.0.1:${E.PORT || 4174}`; start.sim += Number(E.LATER || 0) * 3600e3;
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(); p.setDefaultTimeout(900000);
  await p.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  let onWay = 0; const errs = new Set(); p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if ((['error', 'warning'].includes(m.type()) || /acting|model /.test(m.text())) && !/ERR_FAILED|Failed to load|GPU stall|GL Driver/.test(m.text())) errs.add(m.text().slice(0, 900)); });
  p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = false;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } }, t0 = Date.now(), said = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, s);
  await p.goto(`${origin}/?debug&lab&live&nopip&look=${E.LOOK ?? 2}&tier=${E.TIER || 'high'}&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
  await p.evaluate(() => { const s = window.seaglass; if (s.openSky) { const o = s.openSky, u = o.update; o.perFrame = 12; o.update = function (...a) { const q = __guard.paint; __guard.paint = true; try { return u.apply(this, a); } finally { __guard.paint = q; } }; } s.endOpening?.(); s.hold(true); __guard.paint = false; });
  const come = async () => { for (let k = 0; k < 600; k++) { const m = await p.evaluate(async () => { for (let k = 0; k < 4; k++) { __guard.step(50); await __guard.settle(); } const s = window.seaglass, m = s.models2(), A = s.cur.residents.acting; return !m.waiting && !m.files.some((f) => f.endsWith('...')) && (!A || A.settled); }); await new Promise((ok) => setTimeout(ok, 100)); if (k > 4 && m) return; } };
  await come(); said('the island: ' + JSON.stringify(await p.evaluate(() => { const s = window.seaglass, m = s.models2(); return { files: m.files.length, failed: m.files.filter((f) => /FAILED/.test(f)), acting: [...s.cur.residents.acting?.actors.keys() ?? []] }; })));
  for (const q of shots) {
    const r = await p.evaluate(async ({ q, W, H }) => {
      const s = window.seaglass, c = s.cur, res = c.residents, by = Object.fromEntries(res.list.map((r) => [r.id, r])), A = res.acting, g = (x, z) => Math.max(0, c.loc.f(x, z)); if (q.do) (0, eval)(`(s, res, by, g, q) => { ${q.do} }`)(s, res, by, g, q);
      let yaw = null; const aim = () => { let x, z, y; if (q.who) { const o = A?.actors.get(q.who), p = o ? o.ground : by[q.who].pos; x = p.x; z = p.z; y = p.y; yaw ??= by[q.who].head + (q.side ?? 0.7); } else { [x, z] = q.at ?? [61, -145]; y = g(x, z); yaw ??= q.side ?? 0.7; }
        const f = [x + Math.sin(yaw) * (q.back ?? 3), 0, z + Math.cos(yaw) * (q.back ?? 3)]; f[1] = Math.max(q.sea ? -99 : g(f[0], f[2]), q.sea ? y : 0) + (q.up ?? 1); const d = [x - f[0], y + (q.h ?? 0.5) - f[1], z - f[2]], l = Math.hypot(...d); s.aim(f, Math.atan2(-d[0], -d[2]), Math.asin(d[1] / l)); };
      const n = Math.round((q.warm ?? 4) * 20); aim(); for (let i = 0; i < 300 && c.grow?.(s.drone.pos); i++); for (let i = 0; i < n; i++) { aim(); s.advance(1, 0.05); if (i % 6 === 5) await __guard.step(50); }
      yaw = null; aim(); for (let i = 0; i < 24; i++) { aim(); s.advance(1, 0.05); if (i % 3 === 0) await __guard.step(50); } await __guard.settle(); aim();
      __guard.paint = true; const I = s.renderer.info; I.autoReset = false; I.reset(); s.advance(1, 0.02); const frame = [I.render.calls, Math.round(I.render.triangles)]; I.autoReset = true; const cv = document.createElement('canvas'), src = s.renderer.domElement; cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); __guard.paint = false;
      // what is in anybody's hands or at work now, and how it is drawn: a model (its peg is shown), a built piece, or a shape of its own
      const props = [], seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
      res.group?.traverse?.(() => {}); const act = s.scene.getObjectByName('acting'); act?.traverseVisible((o) => { if (!o.isMesh || /^actor|shadow/.test(o.material.name) || o.isSkinnedMesh || !seen(o)) return; const pegs = o.children.filter((k) => k.name === 'model'), up = pegs.filter((k) => k.visible).length; if ((o.geometry.drawRange.count === 0) || o.isInstancedMesh && !o.count) return; props.push(`${o.geometry.type.replace('Geometry', '')}:${up ? 'model' : o.userData.record === 'built' ? 'piece' : o.layers.mask & 1 ? 'OWN SHAPE' : 'NOT DRAWN'}`); });
      const who = res.list.map((r) => `${r.id} ${r.task?.kind ?? '-'}/${r.act}${r.holding ? ' holds ' + r.holding : ''}${A?.bodies.get(r.id) ? ' L' + A.bodies.get(r.id).level : ''}`);
      // (today's bodies and what they hold: none of it is to be drawn)
      const old = []; for (const r of res.list) for (const root of [r.model.root ?? r.model.group, r.held]) root?.traverse((o) => { if (o.isMesh && (o.layers.mask & 1) && seen(o)) old.push(r.id + ':' + o.name); });
      return { url: cv.toDataURL('image/png').split(',')[1], frame, who, props, old: old.slice(0, 6), pending: res.things2?.pending?.() };
    }, { q, W, H });
    fs.writeFileSync(`${OUT}/${TAG}-${q.name}.png`, Buffer.from(r.url, 'base64')); delete r.url; said(q.name + ' ' + JSON.stringify(r));
  }
  console.log('textures a shader, at most', await p.evaluate(() => { const r = window.seaglass.renderer, gl = r.getContext(), out = {}; for (const o of r.info.programs) { const g = o.program; if (!gl.isProgram(g)) continue; let n = 0; for (let k = gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS) - 1; k >= 0; k--) { const u = gl.getActiveUniform(g, k); if ([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY].includes(u.type)) n += u.size; } const k = o.name.split(' ')[0]; out[k] = Math.max(out[k] ?? 0, n); } return JSON.stringify(out); }));
  if (errs.size) console.log('SAID', [...errs].join('\n')); await b.close();
})();
