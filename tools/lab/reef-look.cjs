// LAB: the reef and the ground drawn only where a camera sees them (src/ocean/reef-cull.ts), measured: what a frame hands to
// the GPU (draw calls, triangles; how much of it is reef and ground) and whether the picture is the same, from set places at a
// held moment. In one page, the same frame: off (as it was), off2 (the same again: the moment is held), exact (only what no
// pixel shows left out), on (and the lighter shapes far off); front (only what is out of the picture left out); today (look 2: as on, with today's reef shapes); nofish (all but the fish);
// at110_200_0.05_0.07 (the lighter shapes from other distances).
// Usage (a build served at PORT): node tools/lab/reef-look.cjs   (env PORT 4174, OUT reef, TAG now, TIER high, SIZE 640x360,
// TIME 12:00, WX clear, EXTRA the URL's more — &sealevel=1.2 —, ONLY names, MODES off,off2,exact,on,front, SEA planet, LIST just the places, BREAK 1 what the rest is;
// RAND 5 KIND low|land|high|uw|wl|mix SEED 2: places by chance; FOV 22: another lens; TIMEV names: the time the skipping itself takes;
// CUTS 4: from place to place at once, turning, diving and coming up; each first frame saved: run it again with FIRST=off to compare)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const E = process.env, OUT = E.OUT || 'reef', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '640x360').split('x').map(Number), T0 = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: E.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  process.once('SIGTERM', async () => { await b.close(); process.exit(143); });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  p.setDefaultTimeout(1800000); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.addInitScript(() => {
    // (the page's chances and its clock the same every time)
    let a = 11; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pn = performance.now.bind(performance), dn = Date.now; let fr = 0, p0 = 0, d0 = 0; window.__now = pn; window.__freeze = () => { p0 = pn(); d0 = dn(); fr = 1; }; window.__tick = (ms) => { p0 += ms; d0 += ms; };
    performance.now = () => fr ? p0 : pn(); Date.now = () => fr ? d0 : dn();
    const G = window.__gl = { calls: 0, tris: 0 }, P = WebGL2RenderingContext.prototype;
    const w = (n, f) => { const o = P[n]; P[n] = function (...x) { const [mode, c, k] = f(x); if (c * k) { G.calls++; if (mode === 4) G.tris += c / 3 * k; } return o.apply(this, x); }; };
    // (the light in the water is gathered with a jitter that changes every frame, and eased over several: held still, so a held moment is one picture)
    const gu = P.getUniformLocation, u1 = P.uniform1f, kind = new WeakMap(); P.getUniformLocation = function (pr, n) { const l = gu.call(this, pr, n); if (l && (n === 'uFrame' || (n === 'uK' && gu.call(this, pr, 'tHist')))) kind.set(l, 1); return l; };
    P.uniform1f = function (l, v) { return u1.call(this, l, l && kind.get(l) ? 0 : v); };
    w('drawElements', (x) => [x[0], x[1], 1]); w('drawArrays', (x) => [x[0], x[2], 1]); w('drawElementsInstanced', (x) => [x[0], x[1], x[4]]); w('drawArraysInstanced', (x) => [x[0], x[2], x[3]]);
  });
  const sea = E.SEA || 'planet';
  await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip&time=${E.TIME || '12:00'}&wx=${E.WX || 'clear'}${E.EXTRA || ''}#${sea}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!(window.seaglass && window.seaglass.cur && window.seaglass.cur.fish), null, { timeout: 600000 });
  await p.evaluate(() => { window.seaglass.endOpening?.(); window.seaglass.hold(true); });
  await p.waitForFunction(() => { const c = window.seaglass.cur; return (!c.reef2 || c.reef2.loaded) && (!c.life2 || c.life2.loaded); }, null, { timeout: 300000 });   // (look 2: its own shapes all in)
  const poses = await p.evaluate(() => {
    const s = window.seaglass; s.endOpening?.(); s.hold(true); window.__freeze();
    const c = s.cur, T = c.T, g = (x, z) => c.loc.f(x, z), out = {};
    const look = (from, at) => { const d = [at[0] - from[0], at[1] - from[1], at[2] - from[2]], l = Math.hypot(...d); return { pos: from, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.asin(d[1] / l) }; };
    // under the water: over the reef, looking along it, down, up at the surface, and from the bottom of a slope
    const deep = (d, k0) => { for (let r = 20, k = 0; r < 700; r += 6) for (let a = 0; a < 6.28; a += 0.12) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = g(x, z); if (h < -d && h > -d - 1.5 && k++ === k0) return [x, h, z]; } };
    const uw = (d, k, up, yaw, pitch) => { const q = deep(d, k); return q && { pos: [q[0], q[1] + up, q[2]], yaw, pitch }; };
    out.under1 = uw(4, 3, 2.2, 0.4, -0.1); out.under2 = uw(8, 9, 3, 2.5, -0.35); out.under3 = uw(12, 20, 5, 4.4, 0.35); out.under4 = uw(3, 40, 1.2, 5.5, -0.05); out.under5 = uw(6, 60, 1.5, 1.2, 0.05);
    out.over = { pos: [0, Math.max(4, g(0, 0) + 3), 0], yaw: 0.6, pitch: -0.25 };
    if (!c.loc.residents) return out;
    const sh = c.shore, home = [61, -145], can = (x, z) => T.landCover(x, z).can, hy = g(home[0], home[1]);
    out.homestead = look([home[0] + 9, hy + 7.5, home[1] + 9], [home[0], hy + 0.5, home[1]]);   // (as tools/lab/cull-look.cjs finds them)
    let best = null;
    for (let r = 6; r < 80 && !best; r += 2) for (let a = 0; a < 6.28 && !best; a += 0.1) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; if (can(x, z) > 0.7 && can(x - Math.cos(a) * 9, z - Math.sin(a) * 9) < 0.15 && g(x, z) > 0.5) best = [x, z, a]; }
    if (best) { const [x, z, a] = best, cx = x - Math.cos(a) * 9, cz = z - Math.sin(a) * 9; out.edge = look([cx, g(cx, cz) + 1.6, cz], [x, g(x, z) + 2.2, z]); out.leaving = look([cx, g(cx, cz) + 1.6, cz], [cx - Math.cos(a) * 9, g(cx, cz) + 1.2, cz - Math.sin(a) * 9]); }
    const d0 = sh.lists.drift.slice().sort((u, v) => (u.x - home[0]) ** 2 + (u.z - home[1]) ** 2 - (v.x - home[0]) ** 2 - (v.z - home[1]) ** 2)[0];
    { const sx = -Math.sin(d0.ry), sz = -Math.cos(d0.ry), cx = d0.x + sx * 3.5 + Math.cos(d0.ry) * 1.5, cz = d0.z + sz * 3.5 - Math.sin(d0.ry) * 1.5; out.beach = look([cx, g(cx, cz) + 1.4, cz], [d0.x, d0.y + 0.2, d0.z]); }
    let inn = null;
    for (let r = 10; r < 120 && !inn; r += 3) for (let a = 0; a < 6.28 && !inn; a += 0.15) { const x = home[0] + Math.cos(a) * r, z = home[1] + Math.sin(a) * r; if (can(x, z) > 0.85 && [0, 1, 2, 3, 4, 5].every((k) => can(x + Math.cos(k * 1.05) * 10, z + Math.sin(k * 1.05) * 10) > 0.7) && !(T.solids?.hit?.(x, z, { r: 0.8, y0: 0, y1: 2, step: 0.1 }, g(x, z)))) inn = [x, z, a]; }
    if (inn) { const [x, z, a] = inn; for (let k = 0; k < 4; k++) out['inside' + (k || '')] = look([x, g(x, z) + 1.7, z], [x + Math.cos(a + k * 1.571) * 10, g(x, z) + 2.4, z + Math.sin(a + k * 1.571) * 10]); }
    // the shore, all round the island: where the sand meets the water, looking out, along, and back inland; low, and at a drone's height
    let k = 0;
    for (const a of [0.3, 1.35, 2.4, 3.45, 4.5, 5.55]) for (let r = 700; r > 0; r -= 2) { const x = home[0] - 60 + Math.cos(a) * r, z = home[1] + 60 + Math.sin(a) * r; if (g(x, z) > 0.9) {
      const y = g(x, z), cx = Math.cos(a), cz = Math.sin(a); k++;
      out['shoreOut' + k] = look([x, y + 1.5, z], [x + cx * 30, y - 1, z + cz * 30]); out['shoreAlong' + k] = look([x, y + 1.5, z], [x - cz * 30, y + 1, z + cx * 30]); out['shoreIn' + k] = look([x + cx * 25, 2.5, z + cz * 25], [x, y + 2, z]);
      out['shoreHigh' + k] = look([x + cx * 10, y + 14, z + cz * 10], [x + cx * 60, 0, z + cz * 60]); break; } }
    { const N = sh.lists.naupaka; let q = null, n = 0, away = null;   // (as cull-look.cjs: a run of shrubs from out at sea)
      for (const c of N) { const k = N.filter((v) => Math.hypot(v.x - c.x, v.z - c.z) < 30).length; if (k <= n) continue;
        for (let a = 0; a < 6.28; a += 0.1) { let ok = true; for (let d = 6; d <= 126 && ok; d += 6) ok = can(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d) < 0.05 && g(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d) < 2.5; if (ok) { n = k; q = c; away = [Math.cos(a), Math.sin(a)]; break; } } }
      const at = (d) => [q.x + away[0] * d, q.z + away[1] * d], sl = () => s.seaLevel ?? s.U.uSeaH.value;
      for (const [nm, d, dy, back] of [['waterline', 60, 0.02, 1], ['waterlineOut', 40, 0.02, -1], ['waterUp', 60, 0.33, 1], ['waterDown', 60, -0.33, -1]]) { const [x, z] = at(d); out[nm] = look([x, dy, z], back > 0 ? [q.x, q.y + 0.6, q.z] : [x + away[0] * 30, dy, z + away[1] * 30]); out[nm].sea = 1; } }
    out.sky = look([home[0] - 60, hy + 70, home[1] + 90], [home[0], hy, home[1]]);
    out.skyOut = look([home[0] - 60, hy + 45, home[1] + 90], [home[0] + 200, 0, home[1] - 300]);
    return out;
  });
  for (const k in poses) if (!poses[k]) delete poses[k];
  if (E.RAND) Object.assign(poses, await p.evaluate(({n,seed,kind}) => { const s=window.seaglass,c=s.cur,g=(x,z)=>c.loc.f(x,z),out={}; let a=seed; const R=()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;}; const L=Math.min(560, c.loc.land?.far ? 640 : 250);
    const sea=s.U.uSeaH.value;
    for(let k=0;k<n;){ const x=(R()*2-1)*L,z=(R()*2-1)*L,h=g(x,z); const K=kind==='mix'?['land','low','high','uw','wl'][k%5]:kind; let y,sf;
      if(K==='land'){ if(h<sea+0.6)continue; y=h+0.5+R()*3; } else if(K==='low'){ if(h>0||h<-12)continue; y=sea+1.2+R()*4; } else if(K==='high'){ if(h>0||h<-15)continue; y=sea+4+R()*14; } else if(K==='uw'){ if(h>sea-1.8)continue; y=Math.max(h+0.5,h+R()*(sea-0.6-h)); if(y>sea-0.6)continue; } else { if(h>-1.2||h<-9)continue; y=(R()*2-1)*0.45; sf=1; }
      out[K+seed+'_'+k]={pos:[x,y,z],yaw:R()*6.283,pitch:(R()*2-1)*(K==='uw'?1.2:K==='wl'?0.9:0.35)-(K==='high'?0.1:0),sea:sf}; k++; } return out; }, {n:+E.RAND,seed:+(E.SEED||1),kind:E.KIND||'mix'}));
  if (E.FOV) await p.evaluate((f)=>{const c=window.seaglass.camera; Object.defineProperty(c,'fov',{get:()=>f,set(){},configurable:true}); c.updateProjectionMatrix();}, +E.FOV);
  if (E.LIST) { console.log(JSON.stringify(poses)); await b.close(); return; }
  const go = (q, n) => p.evaluate(({ q, n }) => {
    const s = window.seaglass, c = s.cur; c.reef.on = true; const pos = q.pos.slice(); if (q.sea) pos[1] += s.swellAt(pos[0], pos[2]);
    s.aim(pos, q.yaw, q.pitch); for (let k = 0; k < n; k++) { window.__tick(50); s.advance(1, 0.05); if (q.sea) { pos[1] = q.pos[1] + s.swellAt(pos[0], pos[2]); s.aim(pos, q.yaw, q.pitch); } }
    if (n) for (let k = 0; k < 400 && c.grow?.(s.drone.pos); k++);   // (the reef about here all grown)
    if (c.shore && n) for (let k = 0; k < 400; k++) c.shore.update(s.camera.position, c.shore.forest.near);
    s.advance(1, 0);
  }, { q, n });
  const grab = (mode, frames, keep) => p.evaluate(async ({ mode, frames, keep }) => {
    const s = window.seaglass, c = s.cur, R = c.reef, G = window.__gl;
    R.on = !mode.startsWith('off'); if (c.reef2) c.reef2.on = mode !== 'today'; if (c.life2) c.life2.on = !['today', 'oldfish'].includes(mode); R.behind = mode !== 'front'; R.far = !['exact', 'front', 'nofish'].includes(mode); R.fish = mode !== 'nofish'; if (!window.__at) window.__at = R.at; R.at = mode.startsWith('at') ? mode.slice(2).split('_').map(Number) : window.__at;
    if (!window.__hooked) window.__hooked = new WeakSet(); const add = (o, k) => { if (window.__hooked.has(o)) return; window.__hooked.add(o); o.onBeforeRender = (_r, _s, _c, geo, _m, group) => { G[k + 'N']++; G[k] += (group ? group.count : geo.index ? geo.index.count : geo.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }; };
    for (const x of c.cells) { add(x.mesh, x.big ? 'rock' : x.small ? 'litter' : 'coral'); if (x.hi) add(x.hi, 'close'); if (x.far) add(x.far, 'far'); if (x.clump?.coral) add(x.clump.coral, 'far'); if (x.clump?.rock) add(x.clump.rock, 'far'); }
    for (const o of c.group.children) if (o.name === 'reef2') add(o, 'far');
    for (const o of c.group.children) if (o.isMesh && o.geometry.attributes.aReef && o.geometry.attributes.aAO) add(o, 'ground');
    if (window.__break) s.scene.traverse((o) => { if (o.isMesh && !window.__hooked.has(o)) { const was = o.onBeforeRender; window.__hooked.add(o); o.onBeforeRender = function (...x) { was.apply(this, x); const geo = x[3], n = geo.index ? geo.index.count : geo.attributes.position?.count ?? 0; let up = o, path = ''; while (up && up !== c.group && up !== s.scene) { path = (up.name || up.type) + '>' + path; up = up.parent; } const k = path + ' ' + n / 3 + ' ' + Object.keys(geo.attributes).filter((a) => !['position', 'normal', 'uv'].includes(a)).join(); const B = window.__by, t = n / 3 * (o.isInstancedMesh ? o.count : geo.isInstancedBufferGeometry ? geo.instanceCount : 1); (B[k] ??= [0, 0])[0]++; B[k][1] += t; }; } });
    window.__by = {};
    for (let k = 0; k < frames; k++) { window.__by = {}; for (const n of ['calls', 'tris', 'rock', 'litter', 'coral', 'close', 'far', 'ground', 'farN', 'rockN', 'litterN', 'coralN', 'closeN', 'groundN']) G[n] = 0; s.advance(1, 0); }
    const src = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
    (window.__pix ??= {})[keep] = x.getImageData(0, 0, cv.width, cv.height).data;
    const o = {}; for (const n in G) o[n] = Math.round(G[n]); return { ...o, by: window.__break ? Object.entries(window.__by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 28) : undefined, st: R.stats, y: +s.camera.position.y.toFixed(2), png: cv.toDataURL('image/png').split(',')[1] };
  }, { mode, frames, keep });
  const diff = (a, b) => p.evaluate(([a, b]) => { const A = window.__pix[a], B = window.__pix[b]; let n = 0, mx = 0, sum = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d) n++; mx = Math.max(mx, d); sum += d; } return { pixels: n, max: mx, mean: +(4 * sum / A.length).toFixed(5) }; }, [a, b]);
  const say = (r) => `${r.calls} draws ${(r.tris / 1e6).toFixed(2)}M (coral ${r.coralN}:${(r.coral / 1e6).toFixed(2)} close ${r.closeN}:${(r.close / 1e6).toFixed(2)} far ${r.farN}:${(r.far / 1e6).toFixed(2)} rock ${r.rockN}:${(r.rock / 1e6).toFixed(2)} litter ${r.litterN}:${(r.litter / 1e6).toFixed(2)} ground ${r.groundN}:${(r.ground / 1e6).toFixed(2)})`;
  if (E.BREAK) await p.evaluate(() => { window.__break = 1; });
  const rows = [], names = E.ONLY ? E.ONLY.split(',') : E.RAND ? Object.keys(poses).filter((k) => /_\d+$/.test(k)) : Object.keys(poses);
  if (E.TIMEV) { for (const name of E.TIMEV.split(',')) { await go(poses[name], 1); await grab('on',3,'x'); console.log(name, JSON.stringify(await p.evaluate(()=>{ const s=window.seaglass,R=s.cur.reef,o=R.view,P=s.cur.T.cull,v=P.view; let t=[],q=[]; R.view=(...a)=>{const t0=window.__now();o(...a);t.push(window.__now()-t0);}; P.view=function(...a){const t0=window.__now();v.apply(P,a);q.push(window.__now()-t0);};
      const yaw=s.drone.yaw,pos=[s.drone.pos.x,s.drone.pos.y,s.drone.pos.z]; const run=(mode,still)=>{ R.on=mode; t=[];q=[]; for(let k=0;k<12;k++){ if(!still) s.aim([pos[0]+0.05*k,pos[1],pos[2]],yaw+k*0.02,0); s.advance(1,0);} const m=(a)=>{a=a.slice().sort((x,y)=>x-y);return +a[a.length>>1].toFixed(2)}; return {reef:m(t),plants:m(q),perFrame:t.length/12}; }; run(true); const on=run(true),off=run(false),still=run(true,true); R.view=o;P.view=v;R.on=true; return {movingOn:on,off,still}; }))); } await b.close(); return; }
  if (E.CUTS) {   // (each place at once after the last: the first frame drawn there, with and without. A moment's step each, so the sea moves)
    await go(poses[names[0]], 20);
    for (let k = 0; k < +E.CUTS; k++) for (const name of names) {
      const q = { ...poses[name] }; if (!q.pos) continue; q.yaw += k * 1.1; q.pos = q.pos.slice(); if (q.sea) q.pos[1] += [0.6, 0.2, -0.2, -0.7][k % 4];   // (down through the surface and up)
      // (the first frame as it comes, the skipping on or, FIRST=off, off; then the program's own easings done with it off, and the skipping's first frame here)
      await go(q, 0); const first = await grab(E.FIRST || E.MODES || 'exact', 1, 'first'), off = await grab('off', 3, 'off'), on = await grab(E.MODES || 'exact', 1, 'on'), off2 = await grab('off', 1, 'off2'), r = { name: name + '/' + k, on: on.tris, off: off.tris, held: await diff('off', 'off2'), same: await diff('off', 'on') };
      fs.writeFileSync(`${OUT}/${TAG}-first-${name}-${k}.png`, Buffer.from(first.png, 'base64'));
      rows.push(r); if (r.same.pixels) { fs.writeFileSync(`${OUT}/${TAG}-cut-${name}-${k}-on.png`, Buffer.from(on.png, 'base64')); fs.writeFileSync(`${OUT}/${TAG}-cut-${name}-${k}-off.png`, Buffer.from(off.png, 'base64')); }
      console.log(r.name, 'first', (first.tris / 1e6).toFixed(2), JSON.stringify(await diff('first', 'off')), 'held', JSON.stringify(r.held), 'on/off', JSON.stringify(r.same), (r.off / 1e6).toFixed(2), '->', (r.on / 1e6).toFixed(2));
    }
  } else for (const name of names) {
    const q = poses[name]; if (!q) { console.log('no place for', name); continue; }
    await go(q, +(E.SETTLE || 6)); const r = { name };
    for (const m of (E.MODES || 'off,off2,exact,on').split(',')) { const g = await grab(m, 2, m); if (m !== 'off2') { fs.writeFileSync(`${OUT}/${TAG}-${name}-${m}.png`, Buffer.from(g.png, 'base64')); delete g.png; r[m] = g; console.log(name, 'y', g.y, m, say(g), JSON.stringify(g.st)); if (g.by) for (const [k, [n, t]] of g.by) console.log('     ', Math.round(t), n, k); delete g.by; } else r.held = await diff('off', 'off2'); if (m !== 'off' && m !== 'off2' && r.off) { r['same_' + m] = await diff('off', m); console.log('   picture', m, JSON.stringify(r['same_' + m]), 'held', JSON.stringify(r.held), `${Math.round((Date.now() - T0) / 1000)} s`); } }
    rows.push(r);
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await b.close();
})();
