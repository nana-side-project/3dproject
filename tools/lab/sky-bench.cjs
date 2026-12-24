// LAB: look 2's sky by itself, quickly (tools/lab/sky-bench.html, through vite's dev server; no island, no sea).
// Usage: node tools/lab/sky-bench.cjs out.png '[{"el":4,"az":240,"look":[250,12]}, …]'   (env COLS 2, W 960, H 540)
// Every field is described at draw() in the page. One sheet of all the pictures, each with its light's figures printed.
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2] || 'sky-bench.png', list = JSON.parse(process.argv[3] || '[{}]'), port = +(process.env.PORT || 5700 + Math.floor(Math.random() * 200)), root = path.join(__dirname, '../..');
  const v = spawn(path.join(root, 'node_modules/.bin/vite'), ['--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], detached: true });
  process.on('exit', () => { try { process.kill(-v.pid, 'SIGTERM'); } catch { /* gone */ } });
  await new Promise((ok) => v.stdout.on('data', (d) => String(d).includes('Local') && ok()));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.setDefaultTimeout(240000);
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text().slice(0, 1500)));
  await p.goto(`http://127.0.0.1:${port}/tools/lab/sky-bench.html?look=2`); await p.waitForFunction('window.ready'); await p.waitForTimeout(1200);
  const W = +(process.env.W || 960), H = +(process.env.H || 540), pics = [];
  for (const o of list) { const t = Date.now(), r = await p.evaluate((o) => window.draw(o), { w: W, h: H, ...o }); pics.push([r.png, o.name || JSON.stringify(o)]); console.log(o.name || JSON.stringify(o), 'up', r.up.map((x) => x.toFixed(4)).join(' '), 'sun', r.sun.map((x) => x.toFixed(3)).join(' '), 'expo', r.e.toFixed(2), Date.now() - t, 'ms'); }
  const cols = +(process.env.COLS || 2);
  await p.setViewportSize({ width: cols * W, height: Math.ceil(pics.length / cols) * H });
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px);font:14px sans-serif;color:#ff0">${pics.map(([u, n]) => `<div style="position:relative;height:${H}px"><img src="${u}"><b style="position:absolute;left:6px;top:4px;text-shadow:0 0 3px #000">${n.replace(/[{}"]/g, '')}</b></div>`).join('')}`);
  await p.waitForTimeout(300); await p.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', ...(out.endsWith('.jpg') ? { quality: 90 } : {}) });
  await b.close(); process.exit(0);
})();
