#!/usr/bin/env node
// Strips and films of the residents' acting: docs/proposals/look-acting/FILM.md
//   node tools/lab/acting/film.cjs list
//   node tools/lab/acting/film.cjs <resident|-> <scene…|all> [--strip] [--film] [--shade] [--trace] [--at 10] [--side 0] [--out dir]
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process'), os = require('os');
const root = path.resolve(__dirname, '../../..'), a = process.argv.slice(2), flag = (n) => a.includes('--' + n), val = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const words = []; for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { if (['at', 'side', 'out', 'zoom', 'crop', 'slope', 'hz', 'fps', 'from', 'upto', 'n', 'frames', 'jobs'].includes(a[i].slice(2))) i++; } else words.push(a[i]); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

async function serve() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'acting-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
  await require('esbuild').build({ entryPoints: [path.join(__dirname, 'page/main.ts')], bundle: true, format: 'esm', outfile: path.join(tmp, 'film.js'), define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env': '{}' }, logLevel: 'error', loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' }, sourcemap: 'inline' });
  fs.copyFileSync(path.join(__dirname, 'page/index.html'), path.join(tmp, 'index.html'));
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), n = u === '/' ? '/index.html' : u, f = [path.join(tmp, n), path.join(root, 'public', n)].find((x) => (x.startsWith(tmp) || x.startsWith(path.join(root, 'public'))) && fs.existsSync(x) && fs.statSync(x).isFile()); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${s.address().port}/`, stop: () => s.close() };
}
const png = (u) => Buffer.from(u.split(',')[1], 'base64');

async function one(browser, url, scene, out) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } }), bad = []; page.on('pageerror', (e) => bad.push(String(e.stack || e))); page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push(m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.film);
  const at = +val('at', 10), [w, h] = val('crop', '0x0').split('x').map(Number), o = { scene, at, zoom: +val('zoom', 2), w, h, shade: false, side: +val('side', 0) * Math.PI / 180, slope: Math.tan(+val('slope', 0) * Math.PI / 180), only: '', hz: +val('hz', 60) };
  const load = (x) => page.evaluate((v) => window.film.load(v), { ...o, ...x }), said = {}, name = (k, e) => path.join(out, `${scene}${k ? '-' + k : ''}.${e}`);
  const any = flag('strip') || flag('film') || flag('shade') || flag('trace');
  const times = (i) => { if (val('frames')) return val('frames').split(',').map(Number); const n = +val('n', 12), a0 = +val('from', 0), b0 = +val('upto', i.dur); return i.frames && !val('from') && !val('upto') ? i.frames : Array.from({ length: n }, (_, k) => a0 + (b0 - a0) * (k + 0.5) / n); };
  const strip = async (k, x) => { const i = await load(x), ts = times(i), u = []; for (const t of ts) { await page.evaluate((t) => window.film.to(t), t); u.push(await page.evaluate(() => window.film.shot())); } const s = await page.evaluate(([u, n, t]) => window.film.strip(u, 4, n, t), [u, ts.map((t) => t.toFixed(1) + ' s'), x.shade ? '' : `${i.about} — seen from ${x.at ?? at} m, 70° lens`]); fs.writeFileSync(name(k, 'jpg'), png(s)); return i; };
  try {
    if (flag('strip') || !any) { for (const m of val('at') ? [at] : [5, 12]) { const z = m <= 6 ? 0.75 : 2; await strip(`strip-${m}m`, { at: m, zoom: +val('zoom', z), ...(w ? {} : m <= 6 ? { w: 1000, h: 640 } : {}) }); } }
    if (flag('shade') || !any) await strip('shade-15m', { at: 15, zoom: 3, shade: true, ...(w ? {} : { w: 220, h: 160 }) });
    if (flag('film') || !any) {
      const i = await load({}), fps = +val('fps', 30), t0 = +val('from', 0), t1 = +val('upto', i.dur), f = name(val('side') ? 'side' + val('side') : '', 'mp4');
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise((ok, no) => ff.on('close', (c) => c ? no(Error('ffmpeg ' + c)) : ok()));
      const N = Math.round((t1 - t0) * fps), B = 10;
      for (let k = 0; k < N; k += B) { const got = await page.evaluate(([k0, k1, fps, t0]) => { const o = []; for (let k = k0; k < k1; k++) { window.film.to(t0 + k / fps); o.push(window.film.shot(0.95)); } return o; }, [k, Math.min(N, k + B), fps, t0]); for (const u of got) if (!ff.stdin.write(png(u))) await new Promise((ok) => ff.stdin.once('drain', ok)); }
      ff.stdin.end(); await end; said.film = path.relative(root, f);
    }
    if (flag('trace') || !any) { if (!flag('film') && any) { const i = await load({ zoom: 0.1 }); await page.evaluate((t) => window.film.to(t), i.dur); } fs.writeFileSync(name('trace', 'png'), png(await page.evaluate(() => window.film.trace()))); }
    if (flag('film') || flag('trace') || !any) { said.numbers = await page.evaluate(() => window.film.report()); fs.writeFileSync(name('numbers', 'json'), JSON.stringify(said.numbers, null, 1)); }
  } finally { await page.close(); }
  if (bad.length) { said.errors = bad.slice(0, 4); process.exitCode = 1; }
  return { scene, ...said };
}
(async () => {
  const { chromium } = require('playwright'), s = await serve(), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await browser.newPage(); p.on('pageerror', (e) => { console.error(String(e.stack || e)); process.exitCode = 1; }); await p.goto(s.url); await p.waitForFunction(() => window.film, null, { timeout: 20000 }); const list = await p.evaluate(() => window.film.list()); await p.close();
    if (words[0] === 'list' || !words.length) { for (const x of list) console.log(x.name.padEnd(22), x.who.padEnd(8), x.about); return; }
    const [who, ...names] = words, out = path.resolve(val('out', path.join(root, 'tools/lab/acting/out'))); fs.mkdirSync(out, { recursive: true });
    const todo = list.filter((x) => (who === '-' || x.who === who) && (names.includes('all') || !names.length || names.includes(x.name))); if (!todo.length) throw Error(`no such scene for ${who}: ${names.join(' ')} (film.cjs list)`);
    const q = todo.map((x) => x.name), run = async () => { while (q.length) { const n = q.shift(); try { console.log(JSON.stringify(await one(browser, s.url, n, out), null, 1)); } catch (e) { console.error(n, e.stack || e); process.exitCode = 1; } } };
    await Promise.all(Array.from({ length: Math.min(+val('jobs', 3), q.length) }, run));
  } finally { await browser.close(); s.stop(); }
})().catch((e) => { console.error(e.stack || e); process.exit(1); });
