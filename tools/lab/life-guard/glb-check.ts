// Check in a real browser: loading a model file (.glb) the app's way (src/render/model-file.ts) changes nothing of what
// the residents do. The island well on in its life is lived four times from the same start: twice with no file, with one
// loaded three times in the middle of it, and — to show that this check can tell — with one loaded plainly, which must differ.
// Usage: NODE_PATH=… node --import tsx tools/lab/life-guard/glb-check.ts
//   GLB=path: a model file of your own (default: test-model.glb here); HOURS=0.5 of island life; PORT=4391 (the next free one if taken);
//   OUT=check-results/life-guard (a picture of the model as drawn, the lives as JSON); CHROME: the browser
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { parting } from './life';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const out = path.resolve(root, process.env.OUT ?? 'check-results/life-guard'), glb = path.resolve(process.env.GLB ?? path.join(here, 'test-model.glb')), hours = Number(process.env.HOURS ?? 0.5);
const threeParts = () => { const got = new Set(['three']); for (const f of fs.readdirSync(path.join(root, 'src'), { recursive: true }) as string[]) if (f.endsWith('.ts')) for (const m of fs.readFileSync(path.join(root, 'src', f), 'utf8').matchAll(/['"](three(?:\/[^'"]+)?)['"]/g)) got.add(m[1]); return [...got].sort(); };
fs.mkdirSync(out, { recursive: true });
const send = (res: any, file: string) => { res.setHeader('content-type', 'application/octet-stream'); res.end(fs.readFileSync(file)); };
const server = await createServer({
  root, configFile: false, logLevel: 'error', cacheDir: path.join(out, '.vite'), define: { __BUILD__: '"check"' },
  // (every part of three.js the app names, bundled together before the first page: found one by one, the first page would
  // get three.js twice over, and draw its ids twice)
  optimizeDeps: { noDiscovery: true, include: threeParts() },
  server: { port: Number(process.env.PORT ?? 4391), strictPort: false, host: '127.0.0.1', hmr: false, watch: null, fs: { allow: [root, fs.realpathSync(path.join(root, 'node_modules'))] } },
  plugins: [{ name: 'files', configureServer(s: any) { s.middlewares.use((q: any, res: any, next: any) => {
    const u = q.url.split('?')[0];
    if (u === '/tools/lab/life-guard/start.bin') return send(res, path.join(here, 'start.json.gz'));
    if (u === '/model-under-test.glb') return void setTimeout(() => send(res, glb), 40);   // (a reply that takes its time, as a network does)
    next(); }); } }],
});
await server.listen();
const base = `http://127.0.0.1:${(server.httpServer!.address() as any).port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0; const say = (ok: boolean, s: string) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${s}`); };
try {
  const run = async (mode: string) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 320 } }), page = await ctx.newPage(), errors: string[] = [];
    await ctx.route('**/*', (r: any) => (new URL(r.request().url()).origin === base || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));   // (no one outside is asked anything)
    page.on('pageerror', (e: any) => errors.push(e.message));
    await page.goto(`${base}/tools/lab/life-guard/glb-page.html?load=${mode}&hours=${hours}&glb=/model-under-test.glb`);
    await page.waitForFunction(() => !!(window as any).__life, null, { timeout: 900000, polling: 500 });
    const r = await page.evaluate(() => (window as any).__life); if (r.error) throw Error(r.error);
    r.bad.push(...errors);
    if (mode !== 'none') await page.screenshot({ path: path.join(out, `model-${mode}.png`) });
    fs.writeFileSync(path.join(out, `life-${mode}.json`), JSON.stringify(r, null, 1));
    await ctx.close();
    const last = r.print.phases[0].windows.at(-1);
    console.log(`${mode}: ${hours} h lived in ${r.seconds.toFixed(0)} s, ${last.draws} draws; loads ${JSON.stringify(r.loads)}${r.bad.length ? ' ERRORS ' + r.bad.join(' | ') : ''}`);
    return r;
  };
  const none = await run('none'), again = await run('none'), app = await run('app'), plain = await run('plain');
  say(!none.bad.length && !again.bad.length && !app.bad.length && !plain.bad.length, 'no errors in the pages');
  say([app, plain].every((r) => r.loads.length === 3 && r.loads.every((l: any) => l.meshes > 0)), 'the file really arrived and was built, three times in each');
  say(app.loads.some((l: any) => l.to > l.from), 'the residents lived on while a file was on its way');
  const c = parting(none.print, again.print, 'once', 'again');
  say(!c, c ? `two runs without the file are not the same: nothing below can be trusted\n${c}` : 'two runs without the file are the same');
  const p = parting(none.print, app.print, 'without the file', 'with it');
  say(!p, p ? `loading a model file changes the residents' lives:\n${p}` : "the residents' lives, the world and the save are the same with the file loaded as without");
  const q = parting(none.print, plain.print, 'without', 'loaded plainly');
  say(!!q, q ? `and a plain load is caught: ${q.split('\n')[0]}` : 'a plain load, which draws from the world, was NOT caught: this check cannot be trusted');
} finally { await browser.close(); await server.close(); }
console.log(failed ? `FAIL (${failed})` : 'PASS'); process.exit(failed ? 1 : 0);
