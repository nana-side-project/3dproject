// node lab/shot.mjs jobs.json out.jpg [width]   jobs: { bodies: { name: file }, old: true, rows: [[{ snapR options, words }]] }
import { build } from '../../../node_modules/esbuild/lib/main.js'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module'
const HERE = import.meta.dirname, ART = path.resolve(HERE, '../../..'), REPO = path.resolve(ART, '..'), CACHE = path.join(ART, '.cache'), pw = createRequire(import.meta.url)('../../../node_modules/playwright-core'), CAST = path.join(REPO, 'docs/proposals/look-acting/cast/rakko')
const page = path.join(CACHE, `lab-${process.pid}.js`), al = { 'island-model-file': path.join(REPO, 'src/render/model-file.ts'), 'cast-rakko': path.join(CAST, 'src/rakko.ts'), '../ref/models': path.join(CAST, 'models.ts') }
await build({ entryPoints: [path.join(HERE, process.env.PAGE ?? 'page.js')], bundle: true, format: 'esm', target: 'es2022', outfile: page, logLevel: 'error', nodePaths: [path.join(ART, 'node_modules')], plugins: [{ name: 'island', setup(b) { b.onResolve({ filter: /^(island-model-file|cast-rakko|\.\.\/ref\/models)$/ }, a => ({ path: al[a.path] })); b.onResolve({ filter: /^\.\.\/core\/math$/ }, () => ({ path: path.join(REPO, 'src/core/math.ts') })) } }] })
const js = fs.readFileSync(page); fs.rmSync(page); const T = { '.json': 'application/json', '.webp': 'image/webp' }
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="module" src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) }
  const f = u.startsWith('/cache/') ? path.join(CACHE, u.slice(7)) : path.join(REPO, u); if (u === '/favicon.ico') { r.writeHead(204); return r.end() } if (u.includes('..') || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.setHeader('content-type', T[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r) })
await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
export const br = await pw.chromium.launch({ executablePath: fs.readFileSync(path.join(CACHE, 'chrome'), 'utf8').trim() || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const p = await br.newPage({ viewport: { width: 1200, height: 750 } }); p.setDefaultTimeout(400000); let bad = 0; p.on('pageerror', e => { bad++; console.log('PAGE', e.message.slice(0, 900)) }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log('PAGE', m.text().slice(0, 1800)) } else if (m.text().startsWith('>')) console.log(m.text()) })
const job = JSON.parse(fs.readFileSync(process.argv[2])), out = process.argv[3], t0 = Date.now()
try {
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.labReady && window.ready, null, { timeout: 120000 })
  for (const [n, f] of Object.entries(job.bodies ?? {})) await p.evaluate(([n, f]) => addBody(n, f), [n, f])
  if (job.old) await p.evaluate(() => addOld('/docs/proposals/look-acting/cast/rakko/rakko.glb'))
  const u = await p.evaluate(([rows, w]) => { const R = rows.map(r => r.map(o => { const c = snapR(o); if (o.say) console.log('> ' + (o.words ?? '') + ' lowest/top ' + lowest(o.body).map(v => (v - heightAt(bodies[o.body].root.position.x, bodies[o.body].root.position.z)).toFixed(3))); return [c, o.words ?? ''] })); return sheet(R, w, .9) }, [job.rows, +(process.argv[4] ?? 1600)])
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); console.log(out, ((Date.now() - t0) / 1000).toFixed(1) + 's')
} finally { await br.close(); srv.close() } if (bad) process.exit(1)
