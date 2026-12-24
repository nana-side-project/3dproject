// Strips and films of Kamemaru's acting, the real Actor on the real body. Drawing is in software: it shows how it looks, never how fast.
//   node art/objects/kamemaru/film.mjs out.jpg '[["crawl",[1,2,3],{"yaw":90}], …]' [width]     one row a scene: name, seconds (or [from,to,n]), view
//   node art/objects/kamemaru/film.mjs out.mp4 crawl '{"yaw":90,"dist":4}' [seconds] [from]
//   view: yaw (degrees round from his front to his left; "fix":true from the north), dist (m), high (degrees), fov, w, h, black
import { build } from 'esbuild'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { spawn } from 'child_process'; import { createRequire } from 'module'
const HERE = import.meta.dirname, ART = path.join(HERE, '../..'), REPO = path.resolve(ART, '..'), CACHE = process.env.ART_CACHE ?? path.join(ART, '.cache'), pw = createRequire(path.join(ART, 'package.json'))('playwright-core')
const [out, what, a3, a4, a5] = process.argv.slice(2), page = path.join(CACHE, `kamefilm-${process.pid}.js`)
await build({ entryPoints: [path.join(HERE, 'film.ts')], bundle: true, format: 'esm', target: 'es2022', outfile: page, logLevel: 'error', nodePaths: [path.join(REPO, 'node_modules')] })
const js = fs.readFileSync(page); fs.rmSync(page)
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="module" src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) } const f = path.join(REPO, 'public', u); if (u.includes('..') || !fs.existsSync(f)) { r.writeHead(404); return r.end() } fs.createReadStream(f).pipe(r) }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
const exe = fs.readFileSync(path.join(CACHE, 'chrome'), 'utf8').trim() || undefined, br = await pw.chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), t0 = Date.now(); let bad = 0
try {
  const p = await br.newPage({ viewport: { width: 1000, height: 700 } }); p.setDefaultTimeout(300000); p.on('pageerror', e => { bad++; console.log('PAGE', e.message.slice(0, 900)) }); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location()?.url)) { bad++; console.log('PAGE', m.text().slice(0, 900)) } })
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); { const t = Date.now(); while (!(await p.evaluate(() => !!window.filmReady))) { if (bad || Date.now() - t > 60000) throw Error('the page did not start'); await p.waitForTimeout(50) } }
  if (out.endsWith('.mp4')) {
    const v = JSON.parse(a3 ?? '{}'), secs = +(a4 ?? 12), from = +(a5 ?? 0), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', out], { stdio: ['pipe', 'inherit', 'inherit'] })
    await p.evaluate(([n, v]) => start(n, v), [what, v]); let k = 0; for (; k < secs * 30; k += 15) { const L = await p.evaluate(n => next(n), 15); for (const [i, u] of L.entries()) if ((k + i) / 30 >= from) ff.stdin.write(Buffer.from(u.split(',')[1], 'base64')); if (L.length < 15) break } ff.stdin.end(); await new Promise(ok => ff.on('close', ok))
  } else {
    const rows = JSON.parse(what).map(([n, at, v]) => [n, v?.span ? Array.from({ length: at[2] }, (_, i) => at[0] + (at[1] - at[0]) * i / (at[2] - 1)) : at, v ?? {}])
    const u = await p.evaluate(([rows, w]) => sheetOf(rows.map(([n, at, v]) => { window.DEED = v.deed ?? null; return strip(n, at, v) }), w), [rows, +(a3 ?? 1800)]); fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64'))
  }
  console.log(out, (Date.now() - t0) / 1000 + 's')
} finally { await br.close(); srv.close() } process.exit(bad ? 1 : 0)
