// LAB: own-save.ts in a real browser with its real limit, as small pages of their own (seconds, no island): the store is filled to the last
// letter with the trial's copy in it, and the real page saves all the same. CHROMIUM=... NODE_PATH=$(npm root -g) node tools/lab/isle/own-save.cjs
const http = require('http'), path = require('path'); const { chromium } = require('playwright'), root = path.join(__dirname, '../../..'), esbuild = require(path.join(root, 'node_modules/esbuild'));
(async () => {
  const js = esbuild.buildSync({ stdin: { contents: "import * as o from './src/play/own-save'; window.o = o;", resolveDir: root }, bundle: true, write: false, format: 'iife' }).outputFiles[0].text;
  const srv = http.createServer((q, a) => { a.writeHead(200, { 'content-type': 'text/html' }); a.end(`<!doctype html><meta charset=utf8><body><script>${js}</script>`); }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }); let bad = 0;
  const check = (w, ok, m = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', w, m); };
  try {
    const c = await b.newContext(), real = await c.newPage(); await real.goto(url);
    const size = await real.evaluate(() => { localStorage.setItem('seaglass.residents.v1', 'r'.repeat(430000)); let n = 0; for (let s = 1 << 22; s >= 1; s >>= 1) { try { localStorage.setItem('probe', 'x'.repeat(n + s)); n += s; } catch { /* too long */ } } localStorage.removeItem('probe'); return n; });
    check('how much this browser still takes beside a real save of 430,000 letters', size > 2 << 20, `${size} letters`);
    const t = await c.newPage(); await t.goto(url + '?play=1'); check('the trial begins', await t.evaluate(() => !!o.ownSave.begun && o.isleSave.write(JSON.stringify({ v: 1, a: 'i'.repeat(60000) }))));
    const keys = () => real.evaluate(() => Object.getOwnPropertyNames(localStorage).filter((k) => k.startsWith('play:')).length), fill = () => real.evaluate(() => { let n = 0, i = 0; for (let s = 1 << 22; s >= 1; s >>= 1) { try { Storage.prototype.setItem.call(sessionStorage, 'a', 'b'); const k = 'another.site' + i, f = document.createElement('iframe'); f.hidden = true; document.body.append(f); f.contentWindow.localStorage.setItem(k, 'x'.repeat(s)); f.remove(); n += s; i++; } catch { /* full */ } } return n; });   // (filled from a frame: its setItem is the browser's own)
    check('filled to the last letter', await fill() > 1 << 20, `the trial keeps ${await keys()} keys`);
    check('the trial is refused a longer text, keeps the last and says so', await t.evaluate(() => { const ok = o.isleSave.write(JSON.stringify({ v: 1, a: 'i'.repeat(90000) })); return !ok && o.ownSave.full && o.isleSave.read().length > 60000; }));
    const saved = () => real.evaluate(() => { const v = 'R'.repeat(520000); try { localStorage.setItem('seaglass.residents.v1', v); } catch { return false; } return localStorage.getItem('seaglass.residents.v1') === v; });
    check('the real island, open since before the trial, saves', await saved(), `and ${await keys()} keys of the trial are left`);
    await real.evaluate(() => { for (const k of Object.getOwnPropertyNames(localStorage)) if (k.startsWith('another')) localStorage.removeItem(k); }); await t.close(); const t2 = await c.newPage(); await t2.goto(url + '?play=1'); await t2.close(); await real.reload(); await fill();
    check('and so does one opened after it', await real.evaluate(() => { const v = 'Q'.repeat(620000); try { localStorage.setItem('seaglass.residents.v1', v); } catch { return false; } return localStorage.getItem('seaglass.residents.v1') === v; }), `${await keys()} keys of the trial are left`);
    await fill(); const t3 = await c.newPage(); let err = ''; t3.on('pageerror', (e) => { err = e.message; }); await t3.goto(url + '?play=1'); check('a full store: the trial does not begin and leaves nothing', /Too little room/.test(err) && await keys() === 0, err);
  } finally { await b.close(); srv.close(); srv.closeAllConnections?.(); }
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.log('stopped:', e.message); process.exit(1); });
