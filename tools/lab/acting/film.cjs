#!/usr/bin/env node
// Strips and films of the residents' acting: docs/proposals/look-acting/FILM.md
//   node tools/lab/acting/film.cjs list
//   node tools/lab/acting/film.cjs sheet <dot|lantern|rakko|kame> [--n 7] [--out dir]
//   node tools/lab/acting/film.cjs <film…> [--strip] [--film] [--shade] [--trace] [--at 10] [--side 0] [--stick] [--doll] [--grey] [--blind] [--out dir]
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process'), os = require('os');
const root = path.resolve(__dirname, '../../..'), a = process.argv.slice(2), flag = (n) => a.includes('--' + n), val = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const words = []; for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { if (['at', 'side', 'out', 'zoom', 'crop', 'slope', 'hz', 'fps', 'from', 'upto', 'n', 'frames', 'jobs', 'why'].includes(a[i].slice(2))) i++; } else words.push(a[i]); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

/** The characters and the scenes their makers keep for the tests (scripts/fixtures/acting/<resident>.ts), whichever are there. */
const castPlugin = { name: 'cast', setup(b) {
  b.onResolve({ filter: /^virtual:cast$/ }, () => ({ path: 'cast', namespace: 'cast' }));
  b.onLoad({ filter: /.*/, namespace: 'cast' }, () => { const ids = { dot: 'dot', lantern: 'lantern', rakko: 'rakko', kame: 'kamemaru' }, have = Object.entries(ids).filter(([, f]) => fs.existsSync(path.join(root, 'scripts/fixtures/acting', f + '.ts')));
    return { resolveDir: root, contents: Object.entries(ids).map(([id, f]) => `import { ${id} } from './src/robots/acting/${f}';`).join('') + have.map(([id, f]) => `import * as s_${id} from './scripts/fixtures/acting/${f}';`).join('') + `export const CAST = { ${Object.keys(ids).join(', ')} }; export const OWN_SCENES = { ${have.map(([id]) => `${id}: [...s_${id}.scenes, ...(s_${id}.held ?? [])]`).join(', ')} };` }; });
} };
async function serve() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'acting-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
  await require('esbuild').build({ entryPoints: [path.join(__dirname, 'page/main.ts')], bundle: true, plugins: [castPlugin], format: 'esm', outfile: path.join(tmp, 'film.js'), define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env': '{}' }, logLevel: 'error', loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' }, sourcemap: 'inline' });
  fs.copyFileSync(path.join(__dirname, 'page/index.html'), path.join(tmp, 'index.html'));
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), n = u === '/' ? '/index.html' : u, f = [path.join(tmp, n), path.join(root, 'public', n)].find((x) => (x.startsWith(tmp) || x.startsWith(path.join(root, 'public'))) && fs.existsSync(x) && fs.statSync(x).isFile()); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${s.address().port}/`, stop: () => s.close() };
}
const png = (u) => Buffer.from(u.split(',')[1], 'base64');

async function open(browser, url, bad) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } }); page.on('pageerror', (e) => bad.push(String(e.stack || e))); page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push(m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.film, null, { timeout: 30000 }); return page;
}
/** All the states of one resident as black shapes, mixed and numbered, from two sides; what each is, in a file beside it. */
async function sheet(browser, url, id, out) {
  const bad = [], rows = (await (async () => { const p = await open(browser, url, bad), r = await p.evaluate((i) => window.film.sheets[i], id); await p.close(); return r; })()); if (!rows) throw Error('sheet of whom? dot lantern rakko kame');
  let seed = +val('n', 7) * 7919 + 1; const mix = rows.map((r) => ({ r, k: (seed = seed * 16807 % 2147483647) })).sort((a, b) => a.k - b.k).map((x) => x.r), urls = Array(mix.length * 2), q = mix.map((_, i) => i);
  const run = async () => { const p = await open(browser, url, bad); while (q.length) { const i = q.shift(), [film, t] = mix[i]; for (const [k, side] of [[0, 0], [1, 1.2]]) { await p.evaluate((v) => window.film.load(v), { film, at: 15, zoom: 5, w: 120, h: 90, shade: true, side, slope: 0, stick: flag('stick'), doll: false, grey: false, why: false, hz: 60 }); urls[i * 2 + k] = await p.evaluate((t) => { window.film.to(t); return window.film.shot(); }, t); } } await p.close(); };
  await Promise.all([run(), run(), run()]); const p = await open(browser, url, bad), u = await p.evaluate(([u, n]) => window.film.strip(u, 6, n, ''), [urls, urls.map((_, i) => i % 2 ? '' : String(1 + i / 2))]); await p.close();
  fs.writeFileSync(path.join(out, `sheet-${id}.jpg`), png(u)); fs.writeFileSync(path.join(out, `sheet-${id}-key.txt`), mix.map((r, i) => `${i + 1}  ${r[2]}  (${r[0]} ${r[1]} s)`).join('\n') + '\n'); if (bad.length) { console.error(bad.slice(0, 4).join('\n')); process.exitCode = 1; }
}
async function one(browser, url, scene, out) {
  const bad = [], page = await open(browser, url, bad);
  const at = +val('at', 10), [w, h] = val('crop', '0x0').split('x').map(Number), o = { film: scene, at, zoom: +val('zoom', 2), w, h, shade: false, side: +val('side', 0) * Math.PI / 180, slope: Math.tan(+val('slope', 0) * Math.PI / 180), stick: flag('stick'), doll: flag('doll'), grey: flag('grey'), why: !!val('why'), hz: +val('hz', 60) };
  const load = (x) => page.evaluate((v) => window.film.load(v), { ...o, ...x }), said = {}, name = (k, e) => path.join(out, `${scene.replace(/[^\w-]+/g, '-')}${k ? '-' + k : ''}.${e}`);
  const any = flag('strip') || flag('film') || flag('shade') || flag('trace');
  const times = (i) => { if (val('frames')) return val('frames').split(',').map(Number); const n = +val('n', 12), a0 = +val('from', i.start), b0 = +val('upto', i.dur); return i.frames && !val('from') && !val('upto') ? i.frames : Array.from({ length: n }, (_, k) => a0 + (b0 - a0) * (k + 0.5) / n); };
  const strip = async (k, x) => { const i = await load(x), ts = times(i), u = []; for (const t of ts) { await page.evaluate((t) => window.film.to(t), t); u.push(await page.evaluate(() => window.film.shot())); } const s = await page.evaluate(([u, n, t]) => window.film.strip(u, 4, n, t), [u, ts.map((t) => t.toFixed(1) + ' s'), x.shade || flag('blind') ? '' : `${i.about} — seen from ${x.at ?? at} m, 70° lens`]); fs.writeFileSync(name(k, 'jpg'), png(s)); return i; };
  try {
    if (flag('strip') || !any) { for (const m of val('at') ? [at] : [5, 12]) { const z = m <= 6 ? 0.75 : 2; await strip(`strip-${m}m`, { at: m, zoom: +val('zoom', z), ...(w ? {} : m <= 6 ? { w: 1000, h: 640 } : {}) }); } }
    if (flag('shade') || !any) await strip('shade-15m', { at: 15, zoom: 3, shade: true, ...(w ? {} : { w: 220, h: 160 }) });
    if (flag('film') || !any) {
      const i = await load({}), fps = +val('fps', 30), t0 = +val('from', i.start), t1 = +val('upto', i.dur), f = name(val('side') ? 'side' + val('side') : '', 'mp4'), N = Math.round((t1 - t0) * fps), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'frames-')), parts = Math.min(+val('jobs', 3), Math.ceil(N / 60)); said.bodies = i.bodies;
      // (cut in parts, each drawn by a page of its own from the same beginning; the first page goes through to the end for the numbers)
      const draw = async (pg, k0, k1) => { for (let k = k0; k < k1; k += 10) { const got = await pg.evaluate(([a, b, fps, t0]) => { const o = []; for (let k = a; k < b; k++) { window.film.to(t0 + k / fps); o.push(window.film.shot(0.95)); } return o; }, [k, Math.min(k1, k + 10), fps, t0]); got.forEach((u, j) => fs.writeFileSync(path.join(tmp, String(k + j).padStart(5, '0') + '.jpg'), png(u))); } };
      try {
        const cut = (n) => Math.round(N * n / parts), others = Array.from({ length: parts - 1 }, async (_, n) => { const pg = await open(browser, url, bad); await pg.evaluate((v) => window.film.load(v), o); await draw(pg, cut(n), cut(n + 1)); await pg.close(); });
        await Promise.all([draw(page, cut(parts - 1), N), ...others]);
        await new Promise((ok, no) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(tmp, '%05d.jpg'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f], { stdio: 'inherit' }).on('close', (c) => c ? no(Error('ffmpeg ' + c)) : ok()));
      } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
      said.film = path.relative(root, f);
    }
    if (flag('trace') || !any) { if (!flag('film') && any) { const i = await load({ zoom: 0.1 }); await page.evaluate((t) => window.film.to(t), i.dur); } fs.writeFileSync(name('trace', 'png'), png(await page.evaluate(() => window.film.trace()))); }
    if (flag('film') || flag('trace') || !any) { if (val('why')) said.why = await page.evaluate((ts) => ts.map((t) => window.film.ask(t)), val('why').split(',').map(Number)); said.numbers = await page.evaluate(() => window.film.report()); fs.writeFileSync(name('numbers', 'json'), JSON.stringify(said.numbers, null, 1)); }
  } finally { await page.close(); }
  if (bad.length) { said.errors = bad.slice(0, 4); process.exitCode = 1; }
  return { scene, ...said };
}
(async () => {
  const { chromium } = require('playwright'), s = await serve(), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await browser.newPage(); p.on('pageerror', (e) => { console.error(String(e.stack || e)); process.exitCode = 1; }); await p.goto(s.url); await p.waitForFunction(() => window.film, null, { timeout: 20000 }); const list = await p.evaluate(() => window.film.list()); await p.close();
    if (words[0] === 'list' || !words.length) { for (const x of list) console.log(x.name.padEnd(30), x.about); return; }
    if (words[0] === 'sheet') { const out = path.resolve(val('out', path.join(root, 'tools/lab/acting/out'))); fs.mkdirSync(out, { recursive: true }); for (const id of words.slice(1)) await sheet(browser, s.url, id, out); return; }
    const names = words, out = path.resolve(val('out', path.join(root, 'tools/lab/acting/out'))); fs.mkdirSync(out, { recursive: true });
    const todo = list.filter((x) => names.some((n) => n === 'all' || n === x.name || n.endsWith('*') && x.name.startsWith(n.slice(0, -1)))); if (!todo.length) throw Error(`no such film: ${names.join(' ')} (film.cjs list)`);
    const q = todo.map((x) => x.name), run = async () => { while (q.length) { const n = q.shift(); try { console.log(JSON.stringify(await one(browser, s.url, n, out), null, 1)); } catch (e) { console.error(n, e.stack || e); process.exitCode = 1; } } };
    await Promise.all(Array.from({ length: Math.min(flag('film') ? 1 : +val('jobs', 3), q.length) }, run));
  } finally { await browser.close(); s.stop(); }
})().catch((e) => { console.error(e.stack || e); process.exit(1); });
