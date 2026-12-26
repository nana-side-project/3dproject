// Does a change in the app itself (src/main.ts, the drawing, the light, the post-processing) take draws of chance from the
// residents or change what they do? compare.ts builds the island without main.ts and cannot tell; here the app's real page
// is opened in a browser, dives to the island well on in its life (start.json.gz), and is gone through frame by frame, with
// time and chance under the check's hand (app-clock.js): on a base commit and on the code as it stands.
// Usage: NODE_PATH=… node --import tsx tools/lab/life-guard/app-check.ts [BASE]      (BASE: origin/main; TWICE: this code against itself)
//   SECONDS=30 of island life; LATER=12: opened so many hours after the save (which is an evening; 12: the morning); QUERY='live&tier=high' the page asked for; PORT, CHROME as in glb-check.ts
//   MS=50 the time from one frame to the next (20, a whole fraction of a second: with QUERY='live&tier=high&draw=30' every second one is drawn)
//   THEN='…' the page asked for the second time, when it is not to be the same (TWICE with QUERY='live&tier=high&draw=60' and
//   THEN='live&tier=high&draw=60&look=2': does the new look change the residents' days?)
//   LATE=25,9 (with TWICE) the first page is 9 frames slower to load, held at its 25th (while its shaders are prepared). Two looks may need a different number of frames to
//   load, as a slow machine and a fast one do; the timers begun with the page (the music's phrases, which draw chance) then
//   fall at another moment of the island's. With LATE at that difference (the frames printed) only the look differs.
//   BUILT=1 (with TWICE) the page as it is published, built and minified: what the minifier takes for idle (a bare
//   `Math.random();`) is gone there and here alone (src/render/model-file.ts spend).
//   Every frame goes through all the app's own work and three.js's; the picture is painted at the end only, 20 frames
//   (check-results/life-guard/app-now.png), so what the app paints once while it starts is missing from it: not a picture to
//   judge the look by. PAINT=all paints every frame (much slower).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { buildSync } from 'esbuild';
import { here, root, shaOf, withBase } from './base-tree';
import { serve, serveBuilt, openBrowser, alone } from './browser';

interface Mark { at: string; draws: number; stream: string; residents: string; where: string }
interface AppLife { marks: Mark[]; save: string; seen: string; errors: string[]; frames: number }
const out = path.join(root, 'check-results/life-guard'), seconds = Number(process.env.SECONDS ?? 30), asked = process.env.QUERY ?? 'live&tier=high', later = Number(process.env.LATER ?? 0), MS = Number(process.env.MS ?? 50);
const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(here, 'start.json.gz'))).toString()); start.sim += later * 3600e3;
fs.mkdirSync(out, { recursive: true });

const lifeJs = buildSync({ entryPoints: [path.join(here, 'life.ts')], bundle: true, write: false, format: 'iife', globalName: '__life', logLevel: 'error' }).outputFiles[0].text + '\nwindow.__life = __life;';
async function lived(tree: string, name: string, query = asked, late = '0,0'): Promise<AppLife> {
  const t0 = performance.now(), s = process.env.BUILT ? await serveBuilt(tree, path.join(out, 'built')) : await serve(tree, path.join(out, `.vite-${name}`)), browser = await openBrowser();
  try {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); await alone(ctx, s.base);
    const page = await ctx.newPage(); page.setDefaultTimeout(600000); const errors: string[] = []; let onWay = 0;
    page.on('pageerror', (e: any) => errors.push(e.message)); page.on('request', () => onWay++); page.on('requestfinished', () => onWay--); page.on('requestfailed', () => onWay--);
    await page.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = ${process.env.PAINT === 'all'};`); await page.addInitScript({ path: path.join(here, 'app-clock.js') }); await page.addInitScript(lifeJs);
    const quiet = async () => { for (let k = 0; k < 2;) { await page.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
    await page.goto(`${s.base}/?${query}&debug#planet`, { waitUntil: 'load' }); await quiet();
    const marks: Mark[] = [], mark = async (at: string) => marks.push({ at, residents: '', where: '', ...(await page.evaluate('__guard.chance()')) });
    await mark('the page is loaded');
    let frames = 0; const [from, held] = late.split(',').map(Number), there = () => page.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))");
    while (!(await there())) { if (++frames > 2000) throw Error(`the island was not reached: ${errors.join(' | ')}`); if (held && frames === from) await page.evaluate(`__guard.late = ${held}`); await page.evaluate(`__guard.step(${MS})`); await quiet(); }
    await mark('the island is built and entered');
    const per = 1000 / MS;
    for (let t = 1; t <= seconds; t++) marks.push(await page.evaluate(`(async () => {
      const { residentOf, hashOf } = window.__life, R = window.seaglass.cur.residents; let trace = '';
      for (let k = 0; k < ${per}; k++) { await __guard.step(${MS}); for (const r of R.list) trace += JSON.stringify(residentOf(r)); }
      return { at: 'second ${t} on the island', ...__guard.chance(), residents: hashOf(trace), where: R.list.map((r) => r.id + ' ' + (r.task?.kind ?? '-') + ' ' + r.pos.x.toFixed(2) + ',' + r.pos.z.toFixed(2)).join(' | ') };
    })()`));
    const save = await page.evaluate(`(async () => { const { hashOf, KEY } = window.__life; window.seaglass.cur.residents.save(); return hashOf(localStorage.getItem(KEY) ?? ''); })()`);
    const seen = await page.evaluate(`JSON.stringify(Object.keys(localStorage).filter((k) => /^seaglass\\.(seen|log\\.)/.test(k)).sort().map((k) => [k, localStorage.getItem(k)]))`);
    await page.evaluate(`(async () => { __guard.paint = true; for (let k = 0; k < 20; k++) await __guard.step(${MS}); })()`);
    errors.push(...(await page.evaluate('__guard.errors')));
    const r = { marks, save, seen, errors: [...new Set(errors)], frames: frames + seconds * per };
    console.log(`${name}: ${r.frames} frames of the app in ${((performance.now() - t0) / 1000).toFixed(0)} s, ${marks.at(-1)!.draws} draws${errors.length ? `; errors: ${r.errors.join(' | ').slice(0, 600)}` : ''}`);
    await page.screenshot({ path: path.join(out, `app-${name}.png`), timeout: 60000 }).catch((e: any) => console.log(`(no picture: ${e.message.split('\n')[0]})`));
    return r;
  } finally { await browser.close(); await s.close(); }
}
const twice = process.argv[2] === 'TWICE'; let a: AppLife;
if (twice) a = await lived(root, 'before', asked, process.env.LATE);
else {
  const sha = shaOf(process.argv[2]), measure = createHash('sha256').update(`${seconds} ${asked} ${later}${MS === 50 ? '' : ' ' + MS}`);
  for (const f of ['app-check.ts', 'app-clock.js', 'browser.ts', 'life.ts', 'start.json.gz']) measure.update(fs.readFileSync(path.join(here, f)));
  const kept = path.join(out, `app-${sha.slice(0, 12)}-${measure.digest('hex').slice(0, 8)}.json`);
  if (!fs.existsSync(kept)) { console.log(`opening the app of ${sha.slice(0, 9)} (kept for next time) …`); const r = await withBase(sha, (tree) => lived(tree, 'before')); fs.writeFileSync(kept, JSON.stringify(r, null, 1)); }
  a = JSON.parse(fs.readFileSync(kept, 'utf8'));
}
const b = await lived(root, 'now', process.env.THEN ?? asked); fs.writeFileSync(path.join(out, 'app-now.json'), JSON.stringify(b, null, 1));
const i = a.marks.findIndex((m, k) => JSON.stringify(m) !== JSON.stringify(b.marks[k])), news = b.errors.filter((e) => !a.errors.includes(e));
let bad = 0;
if (i >= 0) { const u = a.marks[i], v = b.marks[i]; bad++; console.log(`FAIL parted by "${u.at}" (${(['draws', 'stream', 'residents', 'where'] as const).filter((k) => u[k] !== v?.[k]).join(', ')} differ)\n  before: draws ${u.draws}; ${u.where}\n  now:    draws ${v?.draws}; ${v?.where}`); }
else if (a.save !== b.save) { bad++; console.log('FAIL the lives are the same but the save differs'); }
else if (a.seen !== b.seen) { bad++; console.log(`FAIL the lives are the same but what was seen, or the day's log, differs\n  before: ${a.seen.slice(0, 900)}\n  now:    ${b.seen.slice(0, 900)}`); }
else console.log(`ok   the app's page, the dive and ${seconds} s on the island: chance, residents, save, sightings and log (${b.seen.length} letters) the same`);
if (news.length) { bad++; console.log(`FAIL new errors in the page: ${news.join(' | ')}`); }
console.log(bad ? 'FAIL: this change in the app reaches the residents (new things of three.js: make them inside quietly, src/render/model-file.ts)' : 'PASS'); process.exit(bad ? 1 : 0);
