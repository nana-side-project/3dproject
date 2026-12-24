// Lantern acting, in pictures: node art/objects/lantern/film.mjs <scene> [--from 0] [--to 4] [--n 12] [--row 6] [--view side,front] [--black] [--wide 1500] [--hz 60] [--still] [--out name]
// or: film.mjs shapes [names...]   (every state as a black shape on one page) ; film.mjs list.   --still: the eye keeps where it was at the first picture
import { build } from 'esbuild'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module'
const HERE = import.meta.dirname, ART = path.resolve(HERE, '../..'), REPO = path.resolve(ART, '..'), CACHE = process.env.ART_CACHE ?? path.join(ART, '.cache'), pw = createRequire(path.join(ART, 'package.json'))('playwright-core'), page = path.join(CACHE, `act-${process.pid}.js`)
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[i + 1] }, what = a[0]
await build({ entryPoints: [path.join(HERE, 'act.js')], bundle: true, format: 'esm', target: 'es2022', outfile: page, logLevel: 'error', nodePaths: [path.join(REPO, 'node_modules')], define: { 'import.meta.env': '{}' }, loader: { '.png': 'empty', '.webp': 'empty', '.css': 'empty' } })
const js = fs.readFileSync(page); fs.rmSync(page)
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset="utf-8"><script type="module" src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) } if (/^\/models\/lantern(-slate)?\.glb$/.test(u)) return r.end(fs.readFileSync(path.join(REPO, 'public', u))); r.writeHead(u === '/favicon.ico' ? 204 : 404); r.end() })
await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
const br = await pw.chromium.launch({ executablePath: fs.readFileSync(path.join(CACHE, 'chrome'), 'utf8').trim() || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const VIEW = { side: [90, .55, 3.1, .38], left: [90, .55, 3.1, .38], right: [-90, .55, 3.1, .38], front: [0, .55, 3.1, .38], three: [35, .8, 3.2, .36], threer: [-35, .8, 3.2, .36], back: [205, .9, 3.2, .36], top: [20, 2.6, 2, .2], near: [30, .7, 1.9, .3, .4], nearr: [-40, .75, 1.9, .3, .4], pen: [-20, .85, .95, .33, .5], work: [55, .95, 2.2, .25, .4] }
try {
  const p = await br.newPage({ viewport: { width: 700, height: 500 } }); p.on('pageerror', e => console.log('PAGE', e.message.slice(0, 600))); p.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 600)) })
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await Promise.race([p.waitForFunction(() => window.actReady, null, { timeout: 60000 }), new Promise((_, no) => p.once('pageerror', e => no(Error(e.message))))])
  const dir = path.join(CACHE, 'stills/lantern'); fs.mkdirSync(dir, { recursive: true }); const save = (n, u) => { const o = opt('out', null) ? path.resolve(REPO, opt('out')) : path.join(dir, n + '.jpg'); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, Buffer.from(u.split(',')[1], 'base64')); console.log(path.relative(REPO, o), (fs.statSync(o).size / 1000).toFixed(0) + ' KB') }
  if (what === 'list') console.log((await p.evaluate(() => act.names())).join('\n'))
  else if (what === 'shapes') save('shapes', await p.evaluate(({ views, only }) => {
    const names = act.names().filter(n => n.startsWith('sign ')).filter(n => !only.length || only.some(o => n.includes(o))), cells = names.map(n => { act.start(n); const t = +(n.match(/@([\d.]+)/)?.[1] ?? 2); while (act.world.snap.now < t - 1e-6 && act.step(1 / 60)); return views.map(v => [shot(300, 250, v, { black: true }), n.slice(5)]) })
    const flat = cells.flat(), rows = []; for (let i = 0; i < flat.length; i += 6) rows.push(flat.slice(i, i + 6)); while (rows.at(-1).length < 6) rows.at(-1).push([Object.assign(document.createElement('canvas'), { width: 300, height: 250 }), '']); return sheet(rows, 1500) }, { views: [VIEW.three, VIEW.side], only: a.slice(1).filter(x => !x.startsWith('--')) }))
  else {
    const o = { scene: what, from: +opt('from', 0), to: +opt('to', 4), n: +opt('n', 12), row: +opt('row', 6), views: String(opt('view', 'side')).split(',').map(v => VIEW[v]), black: !!opt('black', false), wide: +opt('wide', 1500), hz: +opt('hz', 60), still: !!opt('still', false) }
    save(what.replace(/[^\w]+/g, '-') + (opt('from', 0) ? '-' + opt('from') : ''), await p.evaluate(o => {
      act.start(o.scene); const dt = 1 / o.hz, by = o.views.map(() => []); let t = 0, hold = null, on = true
      for (let i = 0; i < o.n; i++) { const T = o.from + (o.to - o.from) * i / Math.max(1, o.n - 1); while (on && t < T - 1e-6) { on = act.step(dt); t += dt } if (!t) act.step(dt); const st = act.actor.stance; if (o.still) hold ??= { x: st.x, z: st.z, head: st.head }; const s = act.world.snap; o.views.forEach((v, k) => by[k].push([shot(420, 340, v, { black: o.black, hold }), `${t.toFixed(2)} s  ${s.kind || s.act} ${s.arrived ? s.p.toFixed(2) : ''}`])) }
      const rows = []; for (let i = 0; i < o.n; i += o.row) for (const b of by) rows.push(b.slice(i, i + o.row)); return sheet(rows.filter(r => r.length), o.wide) }, o))
  }
} finally { await br.close(); srv.close() }
