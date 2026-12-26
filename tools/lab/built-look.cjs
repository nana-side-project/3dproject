// LAB: the hut, the house, the pier and the raft in the island itself at any stage of building, with what is on the bench,
// in the hands and in flight. Today's shapes are shown or hidden by hand (their `visible` is held), so the two looks can be
// set side by side; the world itself is stopped. One page load for each weather.
// Usage (a build served at PORT): node tools/lab/built-look.cjs
//   env PORT 4174, OUT built, TAG now, LOOK 2, TIER high, SIZE 960x540, EXTRA '&…', STEPS 4 (frames before each picture)
//       SHOTS 'stage:place:moment,…'   stages: see STAGES; places: see below; moments: MOMENTS
const { chromium } = require('playwright');
const fs = require('fs');
const MOMENTS = { morning: ['2026-12-24T07:40', 'clear'], noon: ['2026-12-24T12:00', 'clear'], after: ['2026-12-24T15:30', 'clear'], eve: ['2026-12-24T17:40', 'clear'], rain: ['2026-12-24T12:00', 'rain'], raineve: ['2026-12-24T17:00', 'rain'], moon: ['2026-12-24T22:30', 'clear'], fire: ['2026-12-24T20:00', 'clear'], dark: ['2026-12-09T20:00', 'clear'] };
const S = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
// [hut pieces, house pieces, more]. House: posts 0-5, plates 6-11, braces 12-15, rafters 16-23, thatch 24-31, lattice 32-35, clay 36-39, bed 40, table 41
const STAGES = {
  none: [[], []], hut1: [S(0, 9), []], hut2: [S(0, 17), []], hut: [S(0, 24), []], posts: [S(0, 24), S(0, 6)], frame: [S(0, 24), S(0, 16)], rafters: [S(0, 24), S(0, 24)], thatching: [S(0, 24), S(0, 27)],
  roof: [S(0, 24), S(0, 32)], lattice: [S(0, 24), S(0, 36)], daubing: [S(0, 24), S(0, 38)], done: [S(0, 24), S(0, 42)], worn: [S(0, 24), S(0, 42).filter((k) => k !== 25 && k !== 30)],
  // [stones, posts, boards] of the pier; logs of the raft
  pier1: [[], [], { pier: [4, 2, 0] }], pier2: [[], [], { pier: [4, 4, 3] }], pier: [[], [], { pier: [4, 4, 8] }], raft2: [[], [], { raft: 2 }], raft: [[], [], { raft: 6 }],
  // (pieces on their way: a post on the bench, a brace in flight; in Dot's hands a rafter, a course of thatch, a hut beam, a wall's lattice, a board of the pier)
  work: [S(0, 24), S(0, 6), { bench: ['house', 6, 0.5], held: ['house', 18], flight: ['house', 12] }],
  hold1: [S(0, 24), S(0, 6), { held: ['house', 27] }], hold2: [S(0, 9), [], { held: ['hut', 5] }], hold3: [S(0, 24), S(0, 32), { held: ['house', 33] }], hold4: [[], [], { held: ['planks', 0] }],
};
(async () => {
  const E = process.env, OUT = E.OUT || 'built', TAG = E.TAG || 'now', [W, H] = (E.SIZE || '960x540').split('x').map(Number), t0 = Date.now(); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const shots = (E.SHOTS || 'done:front:noon').split(',').map((s) => s.split(':'));
  for (const sky of [...new Set(shots.map((s) => MOMENTS[s[2]][1]))]) {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(1800000);
    p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && /WebGL|Shader|GL_/.test(m.text()) || /^model /.test(m.text())) console.log('GL', m.text().slice(0, 1500)); });
    await p.goto(`http://localhost:${E.PORT || 4174}/?tier=${E.TIER || 'high'}&debug&lab&nopip&date=2026-12-24&time=12:00&wx=${sky}&look=${E.LOOK || '2'}${E.EXTRA || ''}#planet`, { waitUntil: 'commit' });
    await p.waitForFunction(() => !!(window.seaglass?.cur?.shore && window.seaglass.cur.residents), null, { timeout: 900000 });
    await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' });
    await p.evaluate(async () => {
      const s = window.seaglass, R = s.cur.residents; s.endOpening?.(); s.hold(true); for (let i = 0; i < 300 && s.groundReady && s.groundReady() < 7; i++) await new Promise((r) => setTimeout(r, 100));
      for (const q of s.cur.cells) { q.mesh.removeFromParent(); q.hi?.removeFromParent(); q.far?.removeFromParent(); }
      for (let i = 0; i < 1800 && R.built2 && !R.built2.settled; i++) await new Promise((r) => setTimeout(r, 100));
      const O = R.builtOld, on = window.__on = new Map(); const hold = (o) => { on.set(o, o.visible); Object.defineProperty(o, 'visible', { get: () => on.get(o), set() {}, configurable: true }); };
      for (const l of [O.hut, O.house, O.bases, O.posts, O.planks, O.raft, O.held, [O.flyer, O.bench]]) l.forEach(hold);
      // (the pale mark of the piece that comes next is where a piece shown by hand is)
      for (const g of [O.hut[0].parent, O.house[0].parent, O.planks[0].parent]) g.traverse((m) => { if (m.isMesh && m.material.transparent && !m.userData.built2 && !on.has(m)) { hold(m); on.set(m, false); } });
      window.__geo = (o, g) => { const n = g ?? o.geometry; Object.defineProperty(o, 'geometry', { get: () => n, set() {}, configurable: true }); };
    });
    console.log('ready', sky, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    for (const [stage, place, m] of shots.filter((s) => MOMENTS[s[2]][1] === sky)) {
      const t = Date.now(), r = await p.evaluate(async ({ st, place, ms, n, W, H, night }) => {
        const s = window.seaglass, R = s.cur.residents, O = R.builtOld, on = window.__on, [hut, house, more] = st, V = O.hut[0].position.constructor;
        O.hut.forEach((o, k) => on.set(o, hut.includes(k))); O.house.forEach((o, k) => on.set(o, house.includes(k)));
        const np = more?.pier ?? [0, 0, 0]; [O.bases, O.posts, O.planks].forEach((l, q) => l.forEach((o, k) => on.set(o, k < np[q])));
        const rg = O.raft[0].parent; O.raft.forEach((o, k) => on.set(o, k < (more?.raft ?? 0))); if (more?.raft) { const w = O.planks[0].position; rg.visible = true; rg.position.copy(w); rg.position.x += 3; rg.position.y = s.cur.loc.f(rg.position.x, rg.position.z); }
        const of = (w, k) => O[w][k], G = (o) => o.geometry ?? o.children.find((c) => c.geometry).geometry;
        { const q = more?.held, o = O.held[0], r = R.list[0]; r.holding = q ? (q[0] === 'planks' ? 'plank' : 'piece') : ''; on.set(o, !!q); if (q) window.__geo(o, G(of(q[0], q[1]))); } on.set(O.bench, !!more?.bench); on.set(O.flyer, !!more?.flight);
        const hg = O.house[0].parent, kg = O.hut[0].parent, P = {
          // (from, to in the house's own space, or the hut's)
          front: [hg, [3.4, 1.75, 6.0], [0, 1.2, 0]], side: [hg, [-6.2, 2.2, 3.4], [0, 1.2, 0]], back: [hg, [3.5, 2.0, -6.0], [0, 1.2, 0]], corner: [hg, [2.9, 1.75, 2.9], [1.2, 1.7, 1.0]], eave: [hg, [1.6, 1.5, 3.2], [0.6, 2.0, 0.9]], wall: [hg, [-2.6, 1.3, -2.8], [-0.8, 0.9, -1.0]],
          inside: [hg, [0.75, 1.45, 0.85], [-1.0, 0.7, -0.8]], inup: [hg, [0.5, 1.1, 0.7], [-0.8, 2.4, -0.6]], door: [hg, [0.0, 1.4, 2.6], [0, 1.0, -1]],
          stream: [hg, [9, 4.5, 15], [0, 1.2, 0]], far: [hg, [24, 12, 40], [0, 1, 0]], hut: [kg, [2.2, 1.7, 4.0], [0, 0.9, 0]], hutnear: [kg, [1.3, 1.6, 1.9], [0.4, 1.2, 0.2]], huts: [kg, [-3.6, 2.0, 3.6], [0, 0.9, 0]], hutin: [kg, [0.2, 0.9, 1.4], [0, 1.6, -0.6]],
        }[place];
        let from, to; const a = O.planks[0].position, z = O.planks[7].position, along = z.clone().sub(a).normalize(), at = (t, u, y) => new V(a.x + along.x * t - along.z * u, y, a.z + along.z * t + along.x * u);
        if (P) { from = P[0].localToWorld(new V(...P[1])); to = P[0].localToWorld(new V(...P[2])); }
        else if (place === 'pier') { from = at(-2.5, 3.2, 2.4); to = at(3.5, 0, 0.7); } else if (place === 'piernear') { from = at(-0.8, 1.6, 2.2); to = at(1.6, 0, 0.8); } else if (place === 'pierside') { from = at(6, 6, 1.6); to = at(5, 0, 0.5); }
        else if (place === 'raft') { to = rg.position.clone(); from = to.clone().add(new V(1.6, 1.3, 1.6)); }
        else { const o = place === 'bench' ? O.bench : place === 'flight' ? O.flyer : O.held[0]; if (place === 'bench') { const [w, k, z] = more.bench; window.__geo(o, G(of(w, k))); o.scale.set(0.55 * z, 0.55 * z, 0.55 * z); if (o.geometry.type === 'CylinderGeometry') o.rotation.set(0, 0, Math.PI / 2); } if (place === 'flight') { const [w, k] = more.flight; window.__geo(o, G(of(w, k))); o.position.copy(hg.localToWorld(new V(0, 2.2, 2.6))); } o.updateWorldMatrix(true, false); to = new V().setFromMatrixPosition(o.matrixWorld); from = to.clone().add(place === 'held' ? new V(-1.0, 0.55, -1.3) : new V(1.5, 0.7, 1.8)); }
        const d = to.clone().sub(from), q = { pos: from.toArray(), yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y / d.length()) };
        s.clock.live = false; s.clock.speed = 0; s.clock.ms = ms; s.U.uTime.value += 60; s.setWx({}); if (s.openSky) s.openSky.perFrame = 64;
        // (the evening's fire takes some seconds to burn up; indoors, Dot stands there with its light)
        if (night) { const d = R.list[0], w = hg.localToWorld(new V(0.55, 0, 0.1)); for (let k = 0; k < 40; k++) { if (place.startsWith('in')) { d.pos.x = w.x; d.pos.y = w.y; d.pos.z = w.z; } R.update(0.25, ms, s.drone.pos); } }
        // (the models of what is built are fetched when it is first shown: robots/built2.ts)
        s.advance(1, 0.02); for (let i = 0; i < 1800 && R.built2 && !R.built2.settled; i++) await new Promise((r) => setTimeout(r, 100));
        s.aim(q.pos, q.yaw, q.pitch); for (let k = 0; k < 400 && s.cur.grow?.(s.drone.pos); k++); for (let k = 0; k < n; k++) { s.aim(q.pos, q.yaw, q.pitch); s.advance(1, k === n - 1 ? 0.02 : 1.3); }
        const I = s.renderer.info, keep = I.autoReset; I.autoReset = false; I.reset(); s.advance(1, 0.02); const out = [I.render.calls, I.render.triangles]; I.autoReset = keep;
        const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(document.getElementById('scene'), 0, 0, W, H);
        return { url: c.toDataURL('image/png'), out, st: R.built2?.stats().filter((x) => x.pieces).map((x) => `${x.at} ${x.level} ${x.pieces}p ${x.draws}d ${x.tris}t`).join(' | ') };
      }, { st: STAGES[stage], place, ms: Date.parse(MOMENTS[m][0] + ':00Z') - 9 * 3600000, n: +(E.STEPS || 4), W, H, night: m === 'fire' || m === 'dark' });
      fs.writeFileSync(`${OUT}/${TAG}-${stage}-${place}-${m}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
      console.log(stage, place, m, 'draws', r.out[0], 'tris', r.out[1], r.st ?? '', ((Date.now() - t) / 1000).toFixed(0) + 's');
    }
    await p.context().close();
  }
  await b.close();
})();
