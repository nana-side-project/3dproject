// LAB: ?film=1 recorded from the real page (page.cjs): the same piece always comes out the same, however it is cut up.
//   node tools/lab/film/record.cjs plan  <pieces.json> <id> [out]        nothing painted: a row for each frame (12 a second): pose, shot, thread, who does what
//   node tools/lab/film/record.cjs paint <pieces.json> <id> [out] [a-b]  frames a to b (all) to jpg; those there already are left; each held against the plan's row
//   node tools/lab/film/record.cjs still <pieces.json> <id> [out] [a-b]  the same, one every EVERY (2) s
//   node tools/lab/film/record.cjs look  <pieces.json> <id> [out]        plan and still in one run: the rows, and a picture every EVERY s
//   node tools/lab/film/record.cjs movie <out.mp4> <dir> [dir …]         the frames of one piece after another, the hour small for 4 s as each begins
//   node tools/lab/film/record.cjs days  <out dir> <seed> [seed …]       the life alone over a day (AT … TO, START), who begins what: to look for pieces in
// A piece: { id, start: new|mature, at (ISO, the new island's first moment), seed, from (ISO: the life alone until then), warm (s of frames
//   before the first: 20 or more, or the clouds may still be coming), secs, wx?, q? }. Several spans of one piece may be painted side by side: each runs the piece from its beginning.
// env: DIST (dist), SIZE 960x540, LEAD 0 (frames painted and not kept before a span), QUALITY 90, TEXT 1, FAST 0 (page.cjs), CHROMIUM
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), E = process.env, [, , what, ...a] = process.argv, size = (E.SIZE || '960x540').split('x').map(Number), FPS = 12;
const secs = (t0) => ((Date.now() - t0) / 1000).toFixed(0), n5 = (n) => String(n).padStart(5, '0'), jst = (iso) => (/(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : iso + '+09:00');
const piece = (file, id) => { const l = JSON.parse(fs.readFileSync(file, 'utf8')), P = (l.pieces ?? l).find((x) => x.id === id); if (!P) throw Error(`no piece ${id} in ${file}`); return P; };
async function begin(P, maps, sky = false, o = {}) {
  const { open } = require('./page.cjs'), g = await open({ dist: E.DIST, start: P.start, at: P.at && jst(P.at), seed: P.seed, wx: P.wx, q: P.q, size, text: E.TEXT !== '0', ...o });
  await g.p.evaluate((m) => { __guard.maps = m; }, maps); if (P.from) await g.p.evaluate((t) => __film.ahead(t), Date.parse(jst(P.from)));
  if (sky) await g.p.evaluate('__guard.maps = 2'); await g.p.evaluate(async (n) => { for (let k = 0; k < n; k++) await __film.frame(false); }, Math.round((P.warm ?? 0) * FPS)); return g;
}
const end = async (g) => { const e = await g.errors(); console.log(e.length ? 'ERRORS: ' + e.join(' | ').slice(0, 2000) : 'no errors'); await g.close(); process.exit(e.length ? 1 : 0); };

const todo = {
  look: (file, id, out) => todo.plan(file, id, out, Math.round((+E.EVERY || 2) * FPS)),
  async plan(file, id, out = path.join('check-results/film', id), every = 0) {
    const P = piece(file, id), t0 = Date.now(), N = Math.round(P.secs * FPS); fs.mkdirSync(out, { recursive: true }); const g = await begin(P, every ? 1 : 0, !!every); console.log(`begun ${secs(t0)} s`); const rows = [];
    for (let n = 0; every && n < N; n++) { rows.push(await g.p.evaluate((q) => __film.frame(q), n % every === 0)); if (n % every === 0) await g.p.screenshot({ path: path.join(out, `${n5(n)}.jpg`), type: 'jpeg', quality: +(E.QUALITY || 90) }); }
    for (let n = 0; !every && n < N; n += 60) rows.push(...await g.p.evaluate(async (m) => { const l = []; for (let k = 0; k < m; k++) l.push(await __film.frame(false)); return l; }, Math.min(60, N - n)));
    fs.writeFileSync(path.join(out, 'plan.jsonl'), rows.map((r, n) => JSON.stringify({ n, ...r })).join('\n') + '\n'); const life = await g.p.evaluate('__film.life()'), told = await g.p.evaluate('__film.told'); fs.writeFileSync(path.join(out, 'end.json'), JSON.stringify({ life, told: told.slice(-300) }, null, 1));
    rows.forEach((r, n) => { if (r.cut) console.log(`${(n / FPS).toFixed(1).padStart(6)} s ${r.clock.slice(11, 19)} ${r.size.padEnd(6)} ${r.of.padEnd(7)} ${r.thread} ${r.phase} | ${r.cut.why ?? ''} ${r.cut.join ?? ''}`); }); console.log(`${N} frames, ${secs(t0)} s`); await end(g);
  },
  async paint(file, id, out = path.join('check-results/film', id), span, every = 1) {
    const words = E.TEXT !== '0' && every === 1, WORDS = 3 * FPS;   // (stills: their words' shade may be a little off, for a third of the time)
    const P = piece(file, id), t0 = Date.now(), N = Math.round(P.secs * FPS), [a0, b0] = span ? span.split('-').map(Number) : [0, N], LEAD = +(E.LEAD ?? 0), SKY = 20 * FPS, name = (n) => path.join(out, `${n5(n)}.jpg`); fs.mkdirSync(out, { recursive: true });
    const want = []; for (let n = a0; n < Math.min(N, b0); n++) if (n % every === 0 && !fs.existsSync(name(n))) want.push(n); if (!want.length) return console.log('all there');
    const plan = fs.existsSync(path.join(out, 'plan.jsonl')) ? fs.readFileSync(path.join(out, 'plan.jsonl'), 'utf8').trim().split('\n') : null, off = []; const g = await begin(P, 1, want[0] <= SKY); console.log(`begun ${secs(t0)} s; ${want.length} to paint, from ${want[0]}`);
    const near = (n, m, d) => want.some((w) => w >= n && w - m <= d); await g.p.evaluate((w) => { __guard.words = w; }, words && want[0] <= WORDS); const todo = new Set(want), warm = new Set(want.flatMap((n) => Array.from({ length: LEAD }, (_, k) => n - 1 - k))), last = want.at(-1); let done = 0, t1 = 0;
    for (let n = 0; n <= last; n++) {
      if (!todo.has(n) && !warm.has(n)) { let m = n; while (m <= last && !todo.has(m) && !warm.has(m) && m - n < 60) m++; await g.p.evaluate(async ([k, sky, words]) => { __guard.maps = sky ? 2 : 1; __guard.words = words; while (k--) await __film.frame(false); }, [m - n, near(n, m, SKY), words && near(n, m, WORDS)]); n = m - 1; continue; }
      t1 ||= Date.now(); const row = JSON.stringify({ n, ...await g.p.evaluate(() => __film.frame(true)) }); if (plan && plan[n] !== row) off.push(n);
      if (todo.has(n)) { await g.p.screenshot({ path: name(n) + '.part', type: 'jpeg', quality: +(E.QUALITY || 90) }); fs.renameSync(name(n) + '.part', name(n)); if (++done % 20 === 0) console.log(`${done} of ${want.length}, ${((Date.now() - t1) / 1000 / done).toFixed(2)} s each`); }
    }
    console.log(`${done} painted in ${secs(t0)} s (${((Date.now() - t1) / 1000 / done).toFixed(2)} s each)${plan ? off.length ? `; NOT AS PLANNED from frame ${off[0]} (${off.length})` : '; all as planned' : ''}`); await end(g);
  },
  still: (file, id, out, span) => todo.paint(file, id, out ?? path.join('check-results/film', id), span, Math.round((+E.EVERY || 2) * FPS)),
  async movie(out, ...dirs) {
    const { chromium } = require((() => { try { return require.resolve('playwright', { paths: [__dirname] }); } catch { return E.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright'; } })());
    const b = await chromium.launch({ executablePath: E.CHROMIUM || undefined }), p = await (await b.newContext({ viewport: { width: size[0], height: size[1] } })).newPage(), parts = [], tmp = `${out}.parts`; fs.mkdirSync(tmp, { recursive: true });
    const font = path.join(__dirname, '../../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2'), face = fs.existsSync(font) ? `@font-face{font-family:M;src:url(data:font/woff2;base64,${fs.readFileSync(font).toString('base64')})}` : '';
    for (const [k, d] of dirs.entries()) {
      const at = JSON.parse(fs.readFileSync(path.join(d, 'plan.jsonl'), 'utf8').split('\n')[0]).clock.slice(11, 16), u = size[1] / 1080, png = path.join(tmp, `${k}.png`), mp4 = path.join(tmp, `${k}.mp4`), missing = [];
      const have = fs.readdirSync(d).filter((f) => /^\d{5}\.jpg$/.test(f)).sort(); have.forEach((f, n) => { if (+f.slice(0, 5) !== n) missing.push(n); }); if (missing.length) throw Error(`${d}: frame ${missing[0]} is missing`);
      await p.setContent(`<style>${face} body{margin:0;background:transparent} div{position:absolute;left:50%;bottom:${90 * u}px;transform:translateX(-50%);font:${34 * u}px M,monospace;letter-spacing:.12em;color:rgba(255,250,240,.95);text-shadow:0 0 ${8 * u}px rgba(0,0,0,.7),0 0 ${2 * u}px rgba(0,0,0,.6)}</style><div>${at}</div>`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: png, omitBackground: true });
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(d, '%05d.jpg'), '-loop', '1', '-framerate', String(FPS), '-t', '4', '-i', png, '-filter_complex', '[1]format=rgba,fade=in:st=0.3:d=0.6:alpha=1,fade=out:st=3.3:d=0.6:alpha=1[t];[0][t]overlay=eof_action=pass,format=yuv420p', '-c:v', 'libx264', '-crf', E.CRF || '18', '-preset', 'medium', '-r', String(FPS), mp4], { stdio: 'inherit' }); if (r.status) throw Error('ffmpeg'); parts.push(mp4); console.log(`${d}: ${have.length} frames, ${at}`);
    }
    await b.close(); fs.writeFileSync(path.join(tmp, 'l.txt'), parts.map((f) => `file '${path.resolve(f)}'`).join('\n')); const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'l.txt'), '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (r.status) throw Error('ffmpeg'); fs.rmSync(tmp, { recursive: true }); console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`); process.exit(0);
  },
  async days(out, ...seeds) {
    fs.mkdirSync(out, { recursive: true }); const to = Date.parse(jst(E.TO || '2026-10-18T19:00:00'));
    for (const seed of seeds.map(Number)) { const t0 = Date.now(), { open } = require('./page.cjs'), g = await open({ dist: E.DIST, start: E.START || 'new', at: jst(E.AT || '2026-10-18T08:00:00'), seed, size: [320, 180] }); const log = await g.p.evaluate((t) => __film.ahead(t, true), to); fs.writeFileSync(path.join(out, `${seed}.json`), JSON.stringify({ seed, log, told: await g.p.evaluate('__film.told') })); console.log(`seed ${seed}: ${log.length} rows, ${secs(t0)} s`); await g.close(); }
    process.exit(0);
  },
};
if (!todo[what]) { console.log('plan | paint | still | look | movie | days: see the head of this file'); process.exit(2); }
todo[what](...a).catch((e) => { console.log('stopped:', (e.stack || e.message).slice(0, 1500)); process.exit(1); });
