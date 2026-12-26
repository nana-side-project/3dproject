// Do the four live the same life with their new bodies on? The app's own page is opened twice in the new look, without the
// new bodies (?look=2&act=none) and with them (?look=2), dives to the same island well on in its life, and is gone through frame by
// frame with time and chance under the check's hand (tools/lab/life-guard). Chance, residents and save have to be equal,
// and in the second run the new bodies have to have been there and moved (else nothing was tested).
// (The new look by itself makes a few things more than the old while the island is built, 16 draws of chance on 2026-12-24,
// before there were bodies: A='look=1' compares with the old look, where only what the residents do can be asked to be equal.)
// Needs a browser, like the others here, so it is run by hand and not in the nightly checks (scripts/check-manifest.mjs).
// Usage: NODE_PATH=$(npm root -g) npm run check:acting:life     env: SECONDS=20  LATER=0,12 (hours after the save: an evening, a morning)  MS=50  PAINT=all  EXTRA='&act=dot'
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { serve, openBrowser, alone } from './browser';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), guard = path.join(root, 'tools/lab/life-guard'), out = path.join(root, 'check-results/acting-life'), E = process.env, seconds = Number(E.SECONDS ?? 20), MS = Number(E.MS ?? 50); fs.mkdirSync(out, { recursive: true });
interface Mark { at: string; draws: number; stream: string; residents: string; where: string }
async function lived(base: string, look: string, later: number) {
  const start = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(guard, 'start.json.gz'))).toString()); start.sim += later * 3600e3; const browser = await openBrowser(), name = `${look}, +${later} h`;
  try {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); await alone(ctx, base); const page = await ctx.newPage(); page.setDefaultTimeout(600000); const errors: string[] = []; let onWay = 0;
    page.on('pageerror', (e: any) => errors.push(e.message)); page.on('console', (m: any) => { if (/^acting:/.test(m.text())) errors.push(m.text()); }); page.on('request', () => onWay++); page.on('requestfinished', () => onWay--); page.on('requestfailed', () => onWay--);
    await page.addInitScript(`window.__start = ${JSON.stringify(start)}; window.__paint = ${E.PAINT === 'all'};`); await page.addInitScript({ path: path.join(guard, 'app-clock.js') });
    const quiet = async () => { for (let k = 0; k < 2;) { await page.evaluate('__guard.settle()'); k = onWay ? 0 : k + 1; if (onWay) await new Promise((ok) => setTimeout(ok, 20)); } };
    await page.goto(`${base}/?live&tier=medium&${look}${E.EXTRA ?? ''}&debug#planet`, { waitUntil: 'load' }); await quiet(); const marks: Mark[] = []; let n = 0;
    while (!(await page.evaluate("!!(window.seaglass?.cur?.residents && document.body.classList.contains('mode-ocean'))"))) { if (++n > 2000) throw Error(`the island was not reached: ${errors.join(' | ')}`); await page.evaluate(`__guard.step(${MS})`); await quiet(); }
    marks.push({ at: `entered after ${n} frames`, residents: '', where: '', ...(await page.evaluate('__guard.chance()')) }); let shown = 0, moved = 0;
    for (let t = 1; t <= seconds; t++) {
      const q: any = await page.evaluate(`(async () => { const { residentOf, hashOf } = await import('/tools/lab/life-guard/life.ts'), R = window.seaglass.cur.residents; let trace = '', shown = 0, moved = 0;
        for (let k = 0; k < ${1000 / MS}; k++) { await __guard.step(${MS}); for (const r of R.list) trace += JSON.stringify(residentOf(r)); if (R.acting) for (const [id, a] of R.acting.actors) { const s = R.acting.snaps.get(id).s; if (R.acting.ready[id] && !s.hidden) { shown++; if (s.speed > 0.02 || s.arrived) moved++; } } }
        return { mark: { at: 'second ${t}', ...__guard.chance(), residents: hashOf(trace), where: R.list.map((r) => r.id + ' ' + (r.task?.kind ?? '-') + ' ' + r.pos.x.toFixed(2) + ',' + r.pos.z.toFixed(2)).join(' | ') }, shown, moved }; })()`);
      marks.push(q.mark); shown += q.shown; moved += q.moved; await quiet();
    }
    const save = await page.evaluate(`(async () => { const { hashOf, KEY } = await import('/tools/lab/life-guard/life.ts'); window.seaglass.cur.residents.save(); return hashOf(localStorage.getItem(KEY) ?? ''); })()`); errors.push(...(await page.evaluate('__guard.errors')));
    console.log(`${name}: entered after ${n} frames; ${marks.at(-1)!.draws} draws of chance; new bodies drawn in ${shown} updates, at work or walking in ${moved}`); return { marks, save, shown, errors: [...new Set(errors)] };
  } finally { await browser.close(); }
}
const s = await serve(root, path.join(out, '.vite')); let bad = 0;
try { for (const later of (E.LATER ?? '0,12').split(',').map(Number)) {
  const [a, b] = await Promise.all([lived(s.base, E.A ?? 'look=2&act=none', later), lived(s.base, E.B ?? 'look=2', later)]), i = a.marks.findIndex((m, k) => JSON.stringify(m) !== JSON.stringify(b.marks[k]));
  if (i >= 0) { bad++; const u = a.marks[i], v = b.marks[i]; console.log(`FAIL +${later} h: parted by "${u.at}" (${(['draws', 'stream', 'residents', 'where'] as const).filter((k) => u[k] !== v[k]).join(', ')})\n  without: ${u.draws}; ${u.where}\n  with:    ${v.draws}; ${v.where}`); }
  if (i >= 0) { const k = a.marks.findIndex((m, k) => m.residents !== b.marks[k].residents); console.log(k < 0 ? '  (what the residents did is the same all the same)' : `  (the residents part by "${a.marks[k].at}")\n    ${a.marks[k].where}\n    ${b.marks[k].where}`); }
  if (i < 0 && a.save !== b.save) { bad++; console.log(`FAIL +${later} h: the same lives, another save`); } else if (i < 0) console.log(`ok   +${later} h: ${seconds} s of the four's life, chance and save the same with the new bodies`);
  if (!b.shown) { bad++; console.log('FAIL no new body was in view: nothing was tested'); } const news = b.errors.filter((e) => !a.errors.includes(e)); if (news.length) { bad++; console.log('FAIL errors: ' + news.join(' | ').slice(0, 900)); }
} } finally { await s.close(); }
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
