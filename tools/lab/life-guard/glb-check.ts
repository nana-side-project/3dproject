// Check in a real browser: loading a model file (.glb) the app's way (src/render/model-file.ts) changes nothing of what
// the residents do. The island well on in its life is lived five times from the same start: twice with no file, with one
// loaded three times in the middle of it, with one that must be refused, and — to show that this check can tell — with one loaded plainly, which must differ.
// Usage: NODE_PATH=… node --import tsx tools/lab/life-guard/glb-check.ts
//   GLB=path: a model file of your own (default: test-model.glb here); HOURS=0.5 of island life; PORT=4391 (the next free one if taken);
//   OUT=check-results/life-guard (a picture of the model as drawn, the lives as JSON); CHROME: the browser
import fs from 'node:fs';
import path from 'node:path';
import { parting } from './life';
import { here, root } from './base-tree';
import { serve, openBrowser, alone } from './browser';

const out = path.resolve(root, process.env.OUT ?? 'check-results/life-guard'), glb = path.resolve(process.env.GLB ?? path.join(here, 'test-model.glb')), hours = Number(process.env.HOURS ?? 0.5);
fs.mkdirSync(out, { recursive: true });
const send = (res: any, file: string) => { res.setHeader('content-type', 'application/octet-stream'); res.end(fs.readFileSync(file)); };
/** The test model with its pictures written in as data: addresses — one GLTFLoader reads, but not in one go. */
const unfit = () => {
  const b = fs.readFileSync(path.join(here, 'test-model.glb')), jl = b.readUInt32LE(12), json = JSON.parse(b.toString('utf8', 20, 20 + jl)), bin = b.subarray(20 + jl + 8);
  for (const m of json.images) { const v = json.bufferViews[m.bufferView], at = v.byteOffset ?? 0; m.uri = `data:${m.mimeType};base64,${bin.subarray(at, at + v.byteLength).toString('base64')}`; delete m.bufferView; delete m.mimeType; }
  let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const out = Buffer.concat([b.subarray(0, 20), text, b.subarray(20 + jl)]); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(text.length, 12); return out;
};
const { base, close } = await serve(root, path.join(out, '.vite'), (u, res) => {
  if (u === '/tools/lab/life-guard/start.bin') { send(res, path.join(here, 'start.json.gz')); return true; }
  if (u === '/model-under-test.glb') { setTimeout(() => send(res, glb), 40); return true; }   // (a reply that takes its time, as a network does)
  if (/^\/tex\/[\w.-]+$/.test(u)) { setTimeout(() => send(res, path.join(root, 'public/models', u)), 40); return true; }   // (the pictures a file of public/models names: GLB=public/models/ie-kaya.glb)
  if (u === '/unfit-model.glb') { setTimeout(() => res.end(unfit()), 40); return true; }
  return false;
});
const browser = await openBrowser();
let failed = 0; const say = (ok: boolean, s: string) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${s}`); };
try {
  const run = async (mode: string) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 320 } }), page = await ctx.newPage(), errors: string[] = [];
    await alone(ctx, base);
    page.on('pageerror', (e: any) => errors.push(e.message));
    await page.goto(`${base}/tools/lab/life-guard/glb-page.html?load=${mode}&hours=${hours}&glb=/${mode === 'refused' ? 'unfit-model' : 'model-under-test'}.glb`);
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
  const none = await run('none'), again = await run('none'), app = await run('app'), refused = await run('refused'), plain = await run('plain');
  say(!none.bad.length && !again.bad.length && !app.bad.length && !plain.bad.length, 'no errors in the pages');
  say([app, plain].every((r) => r.loads.length === 3 && r.loads.every((l: any) => l.meshes > 0)), 'the file really arrived and was built, three times in each');
  say(app.loads.some((l: any) => l.to > l.from), 'the residents lived on while a file was on its way');
  const c = parting(none.print, again.print, 'once', 'again');
  say(!c, c ? `two runs without the file are not the same: nothing below can be trusted\n${c}` : 'two runs without the file are the same');
  const p = parting(none.print, app.print, 'without the file', 'with it');
  say(!p, p ? `loading a model file changes the residents' lives:\n${p}` : "the residents' lives, the world and the save are the same with the file loaded as without");
  const f = parting(none.print, refused.print, 'without the file', 'refused');
  say(refused.bad.length === 3 && !refused.loads.length && !f, f ? `a file refused still changes the residents' lives:\n${f}` : 'a file that cannot be built in one go is refused three times, and nothing of it reaches the residents');
  const q = parting(none.print, plain.print, 'without', 'loaded plainly');
  say(!!q, q ? `and a plain load is caught: ${q.split('\n')[0]}` : 'a plain load, which draws from the world, was NOT caught: this check cannot be trusted');
} finally { await browser.close(); await close(); }
console.log(failed ? `FAIL (${failed})` : 'PASS'); process.exit(failed ? 1 : 0);
