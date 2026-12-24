#!/usr/bin/env node
// Films of the four at work, fit to be shown: the real Actor on the real bodies, on the kit's beach (art/kit/stage), with the real models of the things.
//   art/setup.sh                                        once: it builds the beach (art/.cache/stage.glb)
//   node tools/lab/acting/show/show.mjs list
//   node tools/lab/acting/show/show.mjs dot-log --strip [--every .5] [--from 2 --upto 6] [--w 480]     pictures side by side
//   node tools/lab/acting/show/show.mjs all --film [--jobs 3]                                          mp4, 1280x720, 30 a second
//   node tools/lab/acting/show/show.mjs dot-log --numbers                                              feet that slide, hands that miss, joints that jump
// Models of things that are not on this branch come from look/objects (OBJECTS below), read out of git into art/.cache/objects.
import { build } from '../../../../node_modules/esbuild/lib/main.js'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { execFileSync, spawn } from 'child_process'; import { createRequire } from 'module'
const HERE = import.meta.dirname, REPO = path.resolve(HERE, '../../../..'), ART = path.join(REPO, 'art'), CACHE = path.join(ART, '.cache'), OUT = path.join(REPO, 'tools/lab/acting/out/show'), pw = createRequire(import.meta.url)(path.join(ART, 'node_modules/playwright-core'))
const OBJECTS = 'bf8d846b936e7e216676298752204a5aa6240264', THINGS = ['coconut', 'maruta', 'ishi', 'kai', 'tsumi-ishi', 'sagyodai', 'ryuboku', 'adan', 'kusatobera', 'umi-iwa', 'koya-keta', 'shitakusa']
const a = process.argv.slice(2), val = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1] }, flag = n => a.includes('--' + n), VALUES = ['every', 'from', 'upto', 'w', 'jobs', 'out', 'cols', 'crf', 'q'], words = a.filter((x, i) => !x.startsWith('--') && !(a[i - 1]?.startsWith('--') && VALUES.includes(a[i - 1].slice(2))))
const out = path.resolve(val('out', OUT)); fs.mkdirSync(out, { recursive: true })
if (!fs.existsSync(path.join(CACHE, 'stage.glb'))) { console.error('run art/setup.sh first: it builds the beach'); process.exit(1) }
const things = path.join(CACHE, 'objects'); fs.mkdirSync(things, { recursive: true })
for (const n of THINGS) { const f = path.join(things, n + '.glb'); if (!fs.existsSync(f)) fs.writeFileSync(f, execFileSync('git', ['show', `${OBJECTS}:public/models/${n}.glb`], { cwd: REPO, maxBuffer: 1 << 26 })) }

const cast = path.join(REPO, 'src/robots/acting'), page = path.join(CACHE, `show-${process.pid}.js`)
await build({ entryPoints: [path.join(HERE, 'page.js')], bundle: true, format: 'esm', target: 'es2022', outfile: page, logLevel: 'error', define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env': '{}' }, loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' }, plugins: [{ name: 'one-three', setup(b) {
  b.onResolve({ filter: /^three(\/|$)/ }, x => x.path === 'three' ? { path: path.join(REPO, 'node_modules/three/build/three.module.js') } : { path: path.join(REPO, 'node_modules/three', x.path.slice(6)) })
  b.onResolve({ filter: /^island-model-file$/ }, () => ({ path: path.join(REPO, 'src/render/model-file.ts') })) } }] })
const js = fs.readFileSync(page); fs.rmSync(page); void cast
const T = { '.json': 'application/json', '.webp': 'image/webp' }, srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/favicon.ico') { r.writeHead(204); return r.end() }
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="module" src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) }
  const own = path.join(REPO, 'public', u), f = u.startsWith('/cache/') ? path.join(CACHE, u.slice(7)) : u.startsWith('/things/') ? path.join(things, u.slice(8)) : own; if (u.includes('..') || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.setHeader('content-type', T[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r) })
await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
const launch = () => pw.chromium.launch({ executablePath: fs.readFileSync(path.join(CACHE, 'chrome'), 'utf8').trim() || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
let bad = 0
async function open(br) { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(400000); p.on('pageerror', e => { bad++; console.log('PAGE', e.message.slice(0, 1200)) }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log('PAGE', m.text().slice(0, 2500)) } else if (m.text().startsWith('>')) console.log(m.text()) }); await fresh(p); return p }
// (a character keeps something of itself between scenes: every film, and every part of one, begins on a new page)
async function fresh(p) { await p.goto(`http://127.0.0.1:${srv.address().port}/`); await Promise.race([p.waitForFunction(() => window.showReady, null, { timeout: 180000 }), new Promise((_, no) => p.once('pageerror', e => no(Error(e.message.slice(0, 500)))))]) }
const png = u => Buffer.from(u.split(',')[1], 'base64'), t0 = Date.now(), say = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...x)
const brs = []
try {
  const first = await launch(); brs.push(first); const p0 = await open(first), list = await p0.evaluate(() => show.list())
  if (!words.length || words[0] === 'list') { for (const f of list) console.log(f.name.padEnd(18), `${f.from}-${f.upto} s`.padEnd(12), f.about) }
  else {
    const todo = list.filter(f => words.includes('all') || words.some(w => w === f.name || w.endsWith('*') && f.name.startsWith(w.slice(0, -1)))); if (!todo.length) throw Error('no such film: ' + words)
    const jobs = +val('jobs', 3)
    if (flag('heights')) console.log(await p0.evaluate(() => show.heights([-3, -2, -1, 0, 1, 2, 3], [-8, -7, -6, -5, -4, -3, -2.5, -2, -1.5, -1, 0, 1, 2, 3])))
    if (flag('numbers')) for (const f of todo) { await fresh(p0); console.log(f.name, JSON.stringify(await p0.evaluate(n => show.numbers(n), f.name), null, 1)) }
    if (flag('strip')) { const q = [...todo], one = async p => { while (q.length) { const f = q.shift(), w = +val('w', 480), ev = +val('every', .5), a0 = +val('from', f.from), b0 = +val('upto', f.upto), ts = []; for (let t = a0; t < b0 + 1e-6; t += ev) ts.push(+t.toFixed(4)); await fresh(p); const u = await p.evaluate(([n, ts, w, c]) => show.strip(n, ts, w, Math.round(w * 9 / 16), c), [f.name, ts, w, +val('cols', 4)]); const o = path.join(out, f.name + '.jpg'); fs.writeFileSync(o, png(u)); say(o) } }
      const n = Math.min(jobs, todo.length); await Promise.all([one(p0), ...Array.from({ length: n - 1 }, async () => { const b = await launch(); brs.push(b); await one(await open(b)) })]) }
    if (flag('film')) {
      // (each film cut in parts of some seconds; every page plays it from its beginning and draws only its own part)
      const fps = 30, W = +val('w', 1280), H = Math.round(W * 9 / 32) * 2, parts = [], tmp = new Map()
      for (const f of todo) { const a0 = +val('from', f.from), b0 = +val('upto', f.upto), N = Math.round((b0 - a0) * fps), d = path.join(CACHE, `frames-${process.pid}-${f.name}`); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); const f1 = { ...f, a0, N, d, left: 0 }; tmp.set(f.name, f1); for (let k = 0; k < N; k += 120) { parts.push({ f: f1, k0: k, k1: Math.min(N, k + 120) }); f1.left++ } }
      // (a master for joining, and the film itself within --max MB: two passes over the frames)
      const ff = a => new Promise((ok, no) => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }).on('close', c => c ? no(Error('ffmpeg ' + c)) : ok()))
      const finish = async f => {
        const o = path.join(out, f.name + '.mp4'), m = path.join(out, 'master', f.name + '.mp4'), from = ['-framerate', String(fps), '-i', path.join(f.d, '%05d.jpg')], as = ['-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'], max = +val('max', 2.9), log = path.join(f.d, 'pass')
        fs.mkdirSync(path.dirname(m), { recursive: true }); await ff([...from, '-c:v', 'libx264', '-crf', '14', ...as, m]); await ff([...from, '-c:v', 'libx264', '-crf', val('crf', '20'), ...as, o])
        if (fs.statSync(o).size > max * 1e6) { const rate = ['-c:v', 'libx264', '-b:v', String(Math.floor(max * .97e6 * 8 * fps / f.N)), '-passlogfile', log]; await ff([...from, ...rate, '-pass', '1', ...as.slice(0, 4), '-f', 'null', '/dev/null']); await ff([...from, ...rate, '-pass', '2', ...as, o]) }
        fs.rmSync(f.d, { recursive: true, force: true }); say(o, (fs.statSync(o).size / 1e6).toFixed(2) + ' MB', (f.N / fps).toFixed(1) + ' s') }
      const work = async p => { while (parts.length) { const j = parts.shift(); await fresh(p); for (let k = j.k0; k < j.k1; k += 15) { const got = await p.evaluate(([n, ts, w, h, q]) => show.frames(n, ts, w, h, q), [j.f.name, Array.from({ length: Math.min(15, j.k1 - k) }, (_, i) => j.f.a0 + (k + i) / fps), W, H, .95]); got.forEach((u, i) => fs.writeFileSync(path.join(j.f.d, String(k + i).padStart(5, '0') + '.jpg'), png(u))) } if (!--j.f.left) await finish(j.f) } }
      await Promise.all([work(p0), ...Array.from({ length: Math.min(jobs, parts.length) - 1 }, async () => { const b = await launch(); brs.push(b); await work(await open(b)) })])
    }
  }
} finally { for (const b of brs) await b.close(); srv.close() }
if (bad) { console.log(`${bad} errors on the page`); process.exit(1) }
