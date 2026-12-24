// LAB: the island's plants packed to what a camera sees (src/ocean/plant-cull.ts), measured: what a frame hands to the GPU
// (draw calls, triangles) and whether the picture is the same, from set places at a held moment. In one page, ways of the
// same frame: off (everything drawn, as it was before; off2 the same again, to show the moment is held), on (packed), far
// (packed, and the shrubs thinning out with distance), whole (thinned the same but drawn from the whole shape: the change
// of shape must change nothing). A build from before the change is measured as 'base', its pictures kept.
// Usage (a build served at PORT): node tools/lab/cull-look.cjs   (env PORT 4174, OUT cull, TAG now, TIER high, SIZE 640x360,
// TIME 12:00, WX clear, ONLY 'homestead,edge,...', EXTRA the URL's more, MODES 'off,off2,on,far,whole', FRAMES 2, SETTLE 30 frames of
// 0.05 s, then STILL 3 with time stopped;
// DOLLY 20: back from the shrubs in that many steps of a metre, what changes from step to step with and without thinning)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const E = process.env, OUT = E.OUT || 'cull', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '640x360').split('x').map(Number);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: E.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(1800000); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.addInitScript(() => {
    // (the page's chances and its clock the same every time, so two builds draw the same moment)
    let a = 11; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pn = performance.now.bind(performance), dn = Date.now; window.__frozen = 0; let p0 = 0, d0 = 0; window.__freeze = () => { p0 = pn(); d0 = dn(); window.__frozen = 1; }; window.__tick = (ms) => { p0 += ms; d0 += ms; };
    performance.now = () => window.__frozen ? p0 : pn(); Date.now = () => window.__frozen ? d0 : dn();
    const G = window.__gl = { calls: 0, tris: 0 }, P = WebGL2RenderingContext.prototype;
    const w = (n, f) => { const o = P[n]; P[n] = function (...x) { const [mode, c, k] = f(x); if (c * k) { G.calls++; if (mode === 4) G.tris += c / 3 * k; } return o.apply(this, x); }; };
    w('drawElements', (x) => [x[0], x[1], 1]); w('drawArrays', (x) => [x[0], x[2], 1]); w('drawElementsInstanced', (x) => [x[0], x[1], x[4]]); w('drawArraysInstanced', (x) => [x[0], x[2], x[3]]);
  });
  await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#planet`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.shore), null, { timeout: 600000 });
  const poses = await p.evaluate(() => {
    const s = window.seaglass; s.endOpening?.(); s.hold(true); window.__freeze();
    const T = s.cur.T, sh = s.cur.shore, home = [61, -145], can = (x, z) => T.landCover(x, z).can, g = (x, z) => s.cur.loc.f(x, z);
    const look = (from, at) => { const d = [at[0] - from[0], at[1] - from[1], at[2] - from[2]], l = Math.hypot(...d); return { pos: from, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
    const out = {}, hy = g(home[0], home[1]);
    out.homestead = look([home[0] + 9, hy + 7.5, home[1] + 9], [home[0], hy + 0.5, home[1]]);   // (the first four as tools/lab/island.cjs finds them)
    let best = null;
    for (let r = 6; r < 80 && !best; r += 2) for (let a = 0; a < 6.28 && !best; a += 0.1) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; if (can(x, z) > 0.7 && can(x - Math.cos(a) * 9, z - Math.sin(a) * 9) < 0.15 && g(x, z) > 0.5) best = [x, z, a]; }
    if (best) { const [x, z, a] = best, cx = x - Math.cos(a) * 9, cz = z - Math.sin(a) * 9; out.edge = look([cx, g(cx, cz) + 1.6, cz], [x, g(x, z) + 2.2, z]); out.leaving = look([cx, g(cx, cz) + 1.6, cz], [cx - Math.cos(a) * 9, g(cx, cz) + 1.2, cz - Math.sin(a) * 9]); }
    const d0 = sh.lists.drift.slice().sort((u, v) => (u.x - home[0]) ** 2 + (u.z - home[1]) ** 2 - (v.x - home[0]) ** 2 - (v.z - home[1]) ** 2)[0];
    { const sx = -Math.sin(d0.ry), sz = -Math.cos(d0.ry), cx = d0.x + sx * 3.5 + Math.cos(d0.ry) * 1.5, cz = d0.z + sz * 3.5 - Math.sin(d0.ry) * 1.5; out.beach = look([cx, g(cx, cz) + 1.4, cz], [d0.x, d0.y + 0.2, d0.z]); }
    let inn = null;
    for (let r = 10; r < 120 && !inn; r += 3) for (let a = 0; a < 6.28 && !inn; a += 0.15) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; if (can(x, z) > 0.85 && [0, 1, 2, 3, 4, 5].every((k) => can(x + Math.cos(k * 1.05) * 10, z + Math.sin(k * 1.05) * 10) > 0.7) && !(T.solids?.hit?.(x, z, { r: 0.8, y0: 0, y1: 2, step: 0.1 }, g(x, z)))) inn = [x, z, a]; }
    if (inn) { const [x, z, a] = inn; out.inside = look([x, g(x, z) + 1.7, z], [x + Math.cos(a) * 10, g(x, z) + 2.4, z + Math.sin(a) * 10]); }
    // the shrubs, a run of them from out at sea: some near, most where they thin out
    { const N = sh.lists.naupaka; let q = null, n = 0, away = null;   // (over open ground and water all the way out)
      for (const c of N) { const k = N.filter((v) => Math.hypot(v.x - c.x, v.z - c.z) < 30).length; if (k <= n) continue;
        for (let a = 0; a < 6.28; a += 0.1) { let ok = true; for (let d = 6; d <= 126 && ok; d += 6) ok = can(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d) < 0.05 && g(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d) < 2.5; if (ok) { n = k; q = c; away = [Math.cos(a), Math.sin(a)]; break; } } }
      for (const d of [25, 50, 80, 120]) out['shrubs' + d] = look([q.x + away[0] * d, Math.max(q.y, 0) + 1.5 + d * 0.05, q.z + away[1] * d], [q.x, q.y + 0.6, q.z]);
      out.waterline = look([q.x + away[0] * 60, 0.02, q.z + away[1] * 60], [q.x, q.y + 0.6, q.z]);
      const u = q; window.__shrub = [u.x, u.y, u.z, away[0], away[1]]; }
    out.sky = look([home[0] - 60, hy + 70, home[1] + 90], [home[0], hy, home[1]]);
    return out;
  });
  const grab = (mode) => p.evaluate(async ({ mode, frames }) => {
    const s = window.seaglass, C = s.cur.T.cull, G = window.__gl;
    if (C) { C.on = mode !== 'off'; C.lod = mode === 'far' || mode === 'whole'; C.swap = mode !== 'whole'; }
    for (const o of s.cur.shore.canopy) o.onBeforeRender = () => { G.surf++; G.surfTris += o.geometry.index.count / 3; };
    for (let k = 0; k < frames; k++) { G.calls = G.tris = G.surf = G.surfTris = 0; s.advance(1, 0); }
    const src = document.querySelector('canvas#gl, canvas#c') || [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
    (window.__pix ??= {})[mode] = x.getImageData(0, 0, c.width, c.height).data;
    let plants = 0, plantCalls = 0, n = 0, shrub = 0; s.cur.group.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.aSway && o.instanceMatrix.count > 1) { const t = o.geometry.index.count / 3 * o.count; plants += t; n += o.count; if (o.count) plantCalls++; if (o.geometry.attributes.aRank) shrub += t; } });
    return { calls: G.calls, canopyCalls: G.surf, canopy: G.surfTris, otherCalls: G.calls - G.surf - plantCalls, others: Math.round(G.tris - G.surfTris - plants), tris: Math.round(G.tris), plants, shrub, n, plantCalls, png: c.toDataURL('image/png').split(',')[1] };
  }, { mode, frames: +(E.FRAMES || 2) });
  const diff = (a, b) => p.evaluate(([a, b]) => { const A = window.__pix[a], B = window.__pix[b]; let n = 0, mx = 0, sum = 0, big = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d) n++; if (d > 24) big++; mx = Math.max(mx, d); sum += d; } return { differ: +(400 * n / A.length).toFixed(3), over24: +(400 * big / A.length).toFixed(3), max: mx, mean: +(4 * sum / A.length).toFixed(4) }; }, [a, b]);
  const rows = [];
  if (E.DOLLY) {
    const q = poses.shrubs25, at = await p.evaluate(() => window.__shrub), seq = { on: [], far: [], cuts: [] };
    await p.evaluate((q) => { const s = window.seaglass; s.aim(q.pos, q.yaw, q.pitch); for (let k = 0; k < 6; k++) { window.__tick(50); s.advance(1, 0.05); } }, q);
    for (let k = 0; k <= +E.DOLLY; k++) {
      const d = +(E.FROM || 30) + k * +(E.STEP || 1), pos = [at[0] + at[3] * d, at[1] + 1.5 + d * 0.05, at[2] + at[4] * d], dy = at[1] + 0.6 - pos[1], yaw = Math.atan2(at[3], at[4]), pitch = Math.atan2(dy, d);
      await p.evaluate(({ pos, yaw, pitch }) => { const s = window.seaglass; s.aim(pos, yaw, pitch); s.advance(2, 0); }, { pos, yaw, pitch });
      for (const m of ['on', 'far', 'whole']) { const g = await grab(m); await p.evaluate((m) => { const P = window.__pix; P['was-' + m] = P['now-' + m]; P['now-' + m] = P[m]; }, m); if (m === 'far' && k % 10 === 0) fs.writeFileSync(`${OUT}/${TAG}-dolly-${d}.png`, Buffer.from(g.png, 'base64')); }
      if (k) for (const m of ['on', 'far']) seq[m].push(await diff('was-' + m, 'now-' + m));
      const sw = await diff('far', 'whole'); seq.cuts.push(sw.differ);
      if (k) console.log(d, JSON.stringify([seq.on.at(-1), seq.far.at(-1)]), 'shape changed:', sw.differ);
    }
    // several cameras by turns, as the picture-in-picture and the main view are drawn: each as it is on its own
    const turns = await p.evaluate(({ a, b }) => {
      const s = window.seaglass, C = s.cur.T.cull, src = [...document.querySelectorAll('canvas')].sort((x, y) => y.width * y.height - x.width * x.height)[0], c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d', { willReadFrequently: true });
      const shot = (q) => { s.closeShot(q[0], q[1]); x.drawImage(src, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const n = (A, B) => { let d = 0; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) d++; return d; };
      C.lod = false; C.on = false; for (let k = 0; k < 3; k++) { shot(a); shot(b); } const A = shot(a), B = shot(b), held = [n(A, shot(a)), n(B, shot(b))]; C.on = true; const p0 = C.stats.packs, out = []; for (let k = 0; k < 3; k++) out.push([n(A, shot(a)), n(B, shot(b))]); return { heldOff: held, differ: out, packs: C.stats.packs - p0, apart: n(A, B) };
    }, { a: [q.pos, [at[0], at[1], at[2]]], b: [[at[0] + 4, at[1] + 6, at[2] + 4], [61, 3, -145]] });
    console.log('two cameras by turns:', JSON.stringify(turns)); fs.writeFileSync(`${OUT}/${TAG}-dolly.json`, JSON.stringify({ seq, turns })); await b.close(); return;
  }
  for (const name of (E.ONLY || Object.keys(poses).join(',')).split(',')) {
    const q = poses[name]; if (!q) { console.log('no place for', name); continue; }
    await p.evaluate(({ q, n, w }) => { const s = window.seaglass, C = s.cur.T.cull; if (C) { C.on = true; C.lod = false; } s.aim(q.pos, q.yaw, q.pitch); for (let k = 0; k < n; k++) { window.__tick(50); s.advance(1, 0.05); } s.U.uTime.value = 1000; for (let k = 0; k < +w; k++) s.advance(1, 0); for (let k = 0; k < 400; k++) s.cur.shore.update(s.camera.position, s.cur.shore.forest.near); }   // (the forest's haze eases a little every frame, held or not: eased out)
   , { q, n: +(E.SETTLE || 30), w: +(E.STILL || 3) });
    const has = await p.evaluate(() => !!window.seaglass.cur.T.cull), r = { name };
    for (const m of has ? ['off', 'off2', 'on', 'far', 'whole'].filter((m) => (E.MODES || 'off,off2,on,far,whole').split(',').includes(m)) : ['base']) {
      const g = await grab(m === 'off2' ? 'off' : m); if (m === 'off2') { r.again = 1; continue; }
      fs.writeFileSync(`${OUT}/${TAG}-${name}-${m}.png`, Buffer.from(g.png, 'base64')); delete g.png; r[m] = g;
      if (m === 'off') await p.evaluate(() => { window.__pix.first = window.__pix.off; });
    }
    if (has) { r.again = await diff('first', 'off'); if (r.on) r.packed = await diff('off', 'on'); if (r.far) r.shrubs = await diff('on', 'far'); if (r.whole) r.swap = await diff('far', 'whole'); }
    rows.push(r); console.log(JSON.stringify(r));
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await b.close();
})();
