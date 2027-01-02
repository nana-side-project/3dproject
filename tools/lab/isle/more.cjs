// LAB: shorter scenes for live.cjs: PLAY=tools/lab/isle/more.cjs SCENE=...
//   beside    the other one is called, and builds while one fetches something oneself (MINS=5 of it)
//   body      with EXTRA='&body=kame' and so on: another body takes, carries, puts down, digs, sets a fork and treads the sand in
//   fingers   with TOUCH=1: the same beginning by fingers alone
const { player } = require('./house.cjs');
const SCENES = {
  async beside(h, p) {
    await h.click(); await h.live(0.3); await h.key('KeyM'); await h.live(0.2); await h.shot('menu'); await h.button('.pl-menu button:text-is("もう一人を呼ぶ")'); await h.live(1);
    const O = () => h.js('[w.bodies.beside.p, s.play.other, w.bodies.beside.hold, w.deeds.beside?.act.do]'); h.say(await O()); await p.go(await p.gr(-114, -328), 0.3); let was = '', n = 0;
    await p.take('p17'); h.say('mine', (await h.now()).hold);
    for (let k = 0; k < +(process.env.MINS || 5) * 60; k += 5) { await h.live(5); const [q, o, hold, does] = await O(); if (o.says !== was || does !== undefined && n < 2) { was = o.says; n++; h.say(was, q, hold, does); } const m = await p.me(); if (k % 60 === 30) await h.shot(`beside-${k}`, [q[0] + 2.2, q[1] + 1.3, q[2] + 2.4, q[0], q[1] + 0.5, q[2]]); if (k % 60 === 0) { const a = Math.atan2(q[0] - m[0], q[2] - m[2]) - m[3]; await h.turn(Math.atan2(Math.sin(a), Math.cos(a)), -0.25 - m[4]); await h.shot(`seen-${k}`); } }
  },
  async body(h, p) {
    const B = Object.keys(await h.js('w.bodies'))[0], W = await h.js('d.view().me.spec'), me = async () => (await h.now()); h.say(B, W.walk, W.r, W.out); await h.click(); await h.live(0.3); await h.shot('stands');
    const P = (await h.js('d.view().pieces')), m0 = (await me()).p, far = (x) => Math.hypot(x.at.pose.p[0] - m0[0], x.at.pose.p[2] - m0[2]), fork = P.filter((x) => x.ends?.includes('fork') && x.shape === 'rod' && x.len < 1.6).sort((a, b) => far(a) - far(b)); const id = (process.env.ID || fork[0].id);
    const q = await p.pos(id), near = W.r + W.out * 0.5, aimAt = async (g) => { await h.aim(g); await h.aim(g); await h.live(0.1); }; let n; for (const t of [0.5, 0.3, 0.7]) { const g = await p.along(id, t), m = (await me()).p, l = Math.hypot(m[0] - g[0], m[2] - g[2]); await p.go([g[0] + (m[0] - g[0]) / l * near, 0, g[2] + (m[2] - g[2]) / l * near], 0.15); await aimAt(g); await h.shot('points'); await h.click(); await h.live(1); await p.wait(); n = await me(); if (n.hold) break; h.say('not', n.aim, n.word); }
    h.say('has', n.hold, n.word); if (!n.hold) return; const c = n.p; await p.go(await p.gr(c[0] + 1.2, c[2] + 1), 0.3); await h.shot('carries'); await h.click('right'); await p.wait(); await h.live(1); h.say('put down', (await p.P(id)).at);
    const m = (await me()), yaw = m.yaw, g = await p.gr(m.p[0] - Math.sin(yaw) * (W.r + W.out * 0.7), m.p[2] - Math.cos(yaw) * (W.r + W.out * 0.7)); await aimAt(g); await h.down('Space'); let hole; for (let k = 0; k < 400; k++) { await h.live(0.5); hole = (await h.js('Object.values(w.holes)')).at(-1); if (hole?.deep >= 0.35) break; } await h.up('Space'); h.say('hole', hole?.deep); await h.shot('hole'); if (!hole) return;
    const f = (await p.P(id)), e = f.ends.indexOf('fork'), at = await p.along(id, 0.5); await p.beside(at, near); await aimAt(at); await h.click(); await h.live(1); await p.wait(); h.say('again', (await me()).hold, (await me()).word); await p.beside(hole.p, near); await aimAt(hole.p); await h.click(); await h.live(1.5); await p.wait(); n = await me(); h.say('set', n.hold, n.works, n.word); await h.shot('set'); await aimAt(hole.p); await p.space(); h.say('trodden', await p.joints()); await p.let_(2); h.say('stands', (await p.P(id)).at, e); await h.shot('post');
  },
  async fingers(h, p) {
    await h.live(0.3); const W = h.W, H = h.H, at = async (q) => h.where(q), tap = async (x, y) => h.finger(x, y); await tap(W * 0.7, H * 0.3); await h.live(0.3); await h.shot('screen'); h.say('touch', await h.js('s.play.rider.keys.touch'), await h.now());
    const look = async (g) => { for (let k = 0; k < 8; k++) { const m = await p.me(), a = Math.atan2(g[0] - m[0], g[2] - m[2]) - m[3], w = Math.atan2(Math.sin(a), Math.cos(a)), dp = -0.5 - m[4]; if (Math.abs(w) < 0.08 && Math.abs(dp) < 0.1) return; await h.finger(W * 0.7, H * 0.45, Math.max(-200, Math.min(200, -w / 0.0042 + Math.sign(-w) * 9)), Math.max(-120, Math.min(120, -dp / 0.0042)), 0.4); } };
    const walk = async (g, near) => { for (let k = 0; k < 12; k++) { const m = await p.me(), d = p.gap(m, g); if (d < near) return true; await look(g); await h.finger(W * 0.2, H * 0.72, 0, -60, 0.2, Math.min(5, Math.max(0.05, (d - near * 0.8) / 0.8 - 0.3))); } return false; };
    const id = process.env.ID || 'p33', g = await p.pos(id); h.say('walked', await walk(g, 0.95)); await look(g); await h.live(0.3); await h.shot('there'); let t = await at(g); h.say('it is at', t); await tap(...t); await h.live(1.2); await p.wait(); h.say('has', (await h.now()).hold, (await h.now()).word); await h.shot('has');
    const c = await p.me(); await walk(await p.gr(c[0] + 1.5, c[2] + 2), 0.4); await h.shot('carries'); t = await at('下ろす'); h.say('the button', t); await tap(...t); await p.wait(); await h.live(1); h.say('put down', (await p.P(id)).at);
    { const m = await p.me(); await walk(await p.gr(m[0] + 1.5, m[2] + 1), 0.4); }   // (a finger by the fork means the fork)
    const m = await p.me(), hole = await p.gr(m[0] - Math.sin(m[3]) * 0.5, m[2] - Math.cos(m[3]) * 0.5); await look(hole); await h.live(0.3); t = await at(hole); await tap(...t); await h.live(0.2); h.say('works', (await h.now()).works); t = await at('掘る'); h.say('the button', t, hole, await h.now()); await h.finger(...t, 0, 0, 0.1, 62); h.say('hole', await h.js('Object.values(w.holes).map(q=>q.deep)'), await h.now()); await h.shot('dug');
  },
};
module.exports = (h) => SCENES[process.env.SCENE](h, player(h));
