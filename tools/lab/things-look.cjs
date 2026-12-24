// LAB: the beach's things and daily things as look 2 draws them on the island (src/robots/things2.ts): the camera put on
// each model where one lies, near and as far as the stream sees it, today's drawing beside it, and what a frame costs.
// Usage (a build served at PORT): node tools/lab/things-look.cjs   (env PORT 4174, OUT things, ONLY names of shapes
//   ('kai/top,tana/whole'; none: one of each there is), FAR 9 metres, SIZE 640x360, TIME 12:00, WX clear, OLD 1: today's
//   beside it, EXTRA the URL's more, CRAFT fire|boil, TURN .6 and UP .55 from where (radians), HOLD dot:stone,rakko:shell to have them carry it, LIST 1: only the list, SCALE 1, SHOW axe,urchin: tools and food of the bodies to have out)
const fs = require('fs'), path = require('path'), zlib = require('zlib'); const { chromium } = require('playwright'); const E = process.env;
(async () => {
  const OUT = E.OUT || 'things', [W, H] = (E.SIZE || '640x360').split('x').map(Number), here = path.join(__dirname, 'life-guard'); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: E.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()), origin = `http://127.0.0.1:${E.PORT || 4174}`;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(E.SCALE || 1), reducedMotion: 'reduce' }); await ctx.route((u) => !u.href.startsWith(origin) && !/^(data|blob):/.test(u.href), (r) => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(1800000); let onWay = 0; const errs = new Set();
  p.on('pageerror', (e) => errs.add(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|Failed to load res|GPU stall|swiftshader/i.test(m.text())) errs.add(m.text().slice(0, 600)); });
  p.on('request', () => onWay++); p.on('requestfinished', () => onWay--); p.on('requestfailed', () => onWay--);
  await p.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = true;`); await p.addInitScript({ path: path.join(here, 'app-clock.js') });
  const quiet = async () => { for (let k = 0; k < 2;) { await p.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
  await p.goto(`${origin}/?debug&lab&live&nopip&look=2&tier=high&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'load' }); await quiet();
  for (let k = 0; !(await p.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))")); k++) { if (k > 2000) throw Error('the island was not reached: ' + [...errs].join(' | ')); await p.evaluate('__guard.step(50)'); await quiet(); }
  await p.evaluate(([craft, show]) => { const s = window.seaglass, R = s.cur.residents; s.endOpening?.(); s.hold(true); __guard.paint = false; if (craft) R.craftShow?.(craft === 'boil' ? { boil: true } : { fireC: 800 }); for (const n of show) s.scene.traverse((o) => { if (o.name === 'thing:' + n) Object.defineProperty(o, 'visible', { get: () => true, set() {} }); }); }, [E.CRAFT || '', (E.SHOW || '').split(',').filter(Boolean)]);
  const shoot = (q) => p.evaluate((q) => { const s = window.seaglass, T = s.cur.things; if (T) T.on = q.on; const hold = () => { for (const h of q.hold) { const [w, x] = h.split(':'), r = s.cur.residents.list.find((r) => r.id === w); r.holding = x; if (x === 'wood') r.mo.act = 'carry'; } }; for (let k = 1; k < (q.n ?? 3); k++) { hold(); s.aim(q.pos, q.yaw, q.pitch); s.advance(1, 0.02); } hold(); s.aim(q.pos, q.yaw, q.pitch); __guard.paint = true; s.advance(1, 0.02); __guard.paint = false; const st = s.models2(), c = document.createElement('canvas'), d = s.renderer.domElement; c.width = d.width; c.height = d.height; c.getContext('2d').drawImage(d, 0, 0); return [c.toDataURL('image/png').split(',')[1], st]; }, q);
  // the files in: each asked for by what is there
  const hold = (E.HOLD || '').split(',').filter(Boolean); if (hold.length) await p.evaluate((l) => { for (const h of l) { const [w, x] = h.split(':'); window.seaglass.cur.residents.list.find((r) => r.id === w).holding = x; } }, hold);
  let left = [], same = 0; for (let k = 0; k < 600 && same < 12; k++) { await p.evaluate('__guard.step(50)'); await quiet(); const now = await p.evaluate(() => [...(window.seaglass.advance(1, 0.02), []), ...window.seaglass.models2().files.filter((x) => x.endsWith('...')), ...(window.seaglass.cur.things?.pending() ?? [])]); same = now.length && (now.length !== left.length || now.some((x) => x.endsWith('...'))) ? 0 : now.length ? same + 1 : 99; left = now; }
  console.log('still waiting:', left.join(' ') || 'none');
  console.log('files', (await p.evaluate(() => window.seaglass.models2().files)).filter((x) => / /.test(x)).join(' ') || 'all in');
  let all = await p.evaluate(() => window.seaglass.cur.things?.places() ?? {}); if (E.PLACES) console.log(JSON.stringify(all)); if (E.AT) all = Object.fromEntries(E.AT.split(';').map((s) => s.split('=')).map(([n, c]) => [n, [c.split(',').map(Number)]])); console.log(Object.entries(all).map(([n, l]) => `${n} ${l.length}`).join(', '));
  if (!E.LIST) for (const name of (E.ONLY || Object.keys(all).join(',')).split(',')) {
    const [nm, k] = name.split('@'), at = all[nm]?.[+(k || 0)]; if (!at) { console.log('none of', name); continue; } const line = [], [id, state] = nm.split('/'), O = JSON.parse(fs.readFileSync(path.join(__dirname, `../../art/objects/${id}/object.json`))).states[state].frozen, lo = O.min.map((v) => v ?? -0.4), hi = O.max.map((v) => v ?? 0.4), k1 = at[3], r = Math.hypot(...lo.map((v, i) => (hi[i] - v) / 2)) * k1, [x, y, z] = [at[0], at[1] + (lo[1] + hi[1]) / 2 * k1, at[2]];
    for (const [tag, dist] of [['near', Math.max(0.35, r * 3.2)], ...(+E.FAR ? [['far', +E.FAR]] : [])]) for (const on of E.OLD ? [true, false] : [true]) {
      const a = +(E.TURN || 0.6), up = +(E.UP || (tag === 'near' ? 0.55 : 0.3)), d = [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)], pos = [x + d[0] * dist, y + d[1] * dist, z + d[2] * dist];
      const [png, st] = await shoot({ pos, yaw: a, pitch: -up, on, n: 4, hold }); fs.writeFileSync(`${OUT}/${name.replace(/[/@]/g, '-')}-${tag}${on ? '' : '-old'}.png`, Buffer.from(png, 'base64')); if (on) line.push(`${tag} ${st.draws}d ${Math.round(st.tris)}t`);
    }
    console.log(name.padEnd(20), line.join('   '));
  }
  if (errs.size) console.log('ERRORS\n', [...errs].slice(0, 6).join('\n ')); await b.close();
})();
