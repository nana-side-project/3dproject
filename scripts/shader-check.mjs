// Browser check: every shader of a sea compiles. Loading a sea prepares every material in it (main.ts prepareShaders),
// so a shader that fails to compile shows on the console as a THREE.WebGLProgram error — this opens each sea in
// Chromium (software GL) and fails on any. Headless checks never compile GLSL; a redeclared variable in the land
// shader (2026-10-07) reached the site that way.
// Each sea opens twice: without the screen's finish (?nopost: the materials only) and with it (composite, bloom, AO —
// the finish the live stream draws with; 2026-10-17, the nature team: it had never been compiled by any check).
// And none reads more than sixteen textures in its fragment part: Windows (ANGLE/D3D11) and many others allow no more, while
// the software GL here allows 32 and says nothing (2026-12-24: look 2's ground had 21).
// Usage: node scripts/shader-check.mjs [--all] [--tier low|high|both|lite|medium|ultra] [--post off|on|both] [--look 1|2]
//   (default: the island, Kayama and the reef; both tiers; both)   EXTRA='&…': more of the page's address
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }

const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ALL = ['planet', 'pointlobos', 'gbr', 'miyako', 'maldives', 'pacific', 'kayama', 'redsea', 'galapagos', 'carnatic'];
const seas = args.includes('--all') ? ALL : ['planet', 'kayama', 'gbr'];
const tiers = { low: ['low'], high: ['high'], both: ['low', 'high'] }[arg('--tier', 'both')] ?? [arg('--tier')];
const look = arg('--look', '');   // (the look asked for: render/look.ts; none: the site's own)
const posts = { off: [false], on: [true], both: [false, true] }[arg('--post', 'both')];
const port = 5300 + Math.floor(Math.random() * 400);
// (its own process group: stopping npx alone left vite serving after the check)
const vite = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
const stop = () => { try { process.kill(-vite.pid, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop);
await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('vite did not start')), 60000); vite.stdout.on('data', (d) => { if (String(d).includes('Local')) { clearTimeout(t); ok(); } }); });

// (in the page: each program's fragment part linked again with a vertex part that only hands on what it takes in, so that what
// is counted is the fragment part's own; only those with more than sixteen in all need it)
const samplers = () => {
  const r = window.seaglass?.renderer; if (!r) return { n: 0, over: ['no renderer to count by'] };
  const gl = r.getContext(), S = new Set([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.SAMPLER_2D_ARRAY_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D]);
  const count = (p) => { const names = []; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); if (S.has(u.type)) for (let k = 0; k < u.size; k++) names.push(u.name); } return names; };
  let most = 0; const over = [];
  for (const { program: p } of r.info.programs) {
    let names = count(p);
    if (names.length > 16) {
      const fs = gl.getAttachedShaders(p)?.find((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER), src = fs && gl.getShaderSource(fs);
      if (src) {
        const outs = [...src.matchAll(/^\s*((?:flat\s+)?)(?:in|varying)\s+([^;]+);/gm)].map((m) => `${m[1]}out ${m[2]};`), seen = new Set(), one = [...src.matchAll(/(?:^|[;\n])\s*(flat\s+)?(?:varying|in)\s+((?:highp|mediump|lowp)\s+)?(float|int|uint|[iu]?vec[234]|mat[234])\s+([^;]+);/g)].flatMap((m) => m[4].split(',').map((v) => `${m[1] || ''}out ${m[3]} ${v.trim()};`)).filter((l) => !seen.has(l) && seen.add(l));
        const vs = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(vs, `#version 300 es\nprecision highp float; precision highp int;\n${(one.length ? one : outs).join('\n')}\nvoid main(){ gl_Position = vec4(0.0); }`); gl.compileShader(vs);
        const q = gl.createProgram(); gl.attachShader(q, vs); gl.attachShader(q, fs); gl.linkProgram(q); if (gl.getProgramParameter(q, gl.LINK_STATUS)) names = count(q); else names = names.concat('(not linked alone: ' + gl.getProgramInfoLog(q) + ')'); gl.deleteProgram(q); gl.deleteShader(vs);
      }
    }
    most = Math.max(most, names.length); if (names.length > 16) over.push(`${names.length} textures in one fragment shader: ${names.join(' ')}`);
  }
  return { n: most, over };
};
const exe = process.env.CHROMIUM || ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((f) => fs.existsSync(f)) || undefined;   // (none of them: playwright's own)
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const post of posts) for (const tier of tiers) for (const sea of seas) {
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await ctx.newPage(), errs = [];
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && /WebGLProgram|Shader Error|VALIDATE_STATUS|Program Info Log/.test(t)) errs.push(t.split('\n').filter((l) => /ERROR|Material Type|^> /.test(l.trim()) || /^>/.test(l)).slice(0, 8).join(' | ')); });
  p.on('pageerror', (e) => errs.push('page: ' + e.message));
  const t0 = Date.now();
  let loaded = true, most = 0;
  try {
    await p.goto(`http://127.0.0.1:${port}/?debug${post ? '' : '&nopost'}&nopip&tier=${tier}${look ? '&look=' + look : ''}${process.env.EXTRA ?? ''}#${sea}`, { timeout: 240000, waitUntil: 'commit' });
    await p.waitForFunction(() => !!window.seaglass?.cur?.loc, null, { timeout: 300000 });
    if (look && sea === 'planet') await p.waitForFunction(() => window.seaglass.cur.residents?.acting?.settled ?? true, null, { timeout: 400000 });
    await p.waitForTimeout(6000);   // (a few frames drawn: what is first drawn compiles then)
    const c = await p.evaluate(samplers); most = c.n; errs.push(...c.over);
  } catch (e) { loaded = false; errs.push('did not load: ' + e.message.split('\n')[0]); }
  const ok = loaded && !errs.length; if (!ok) bad++;
  console.log(`${sea} (${tier}${post ? ', finish' : ''}): ${ok ? 'ok' : 'FAIL'}, at most ${most} textures, ${((Date.now() - t0) / 1000).toFixed(0)} s${errs.length ? '\n  ' + [...new Set(errs)].slice(0, 5).join('\n  ') : ''}`);
  await ctx.close();
}
await b.close(); stop();
console.log(bad ? `FAIL (${bad})` : 'PASS');
process.exit(bad ? 1 : 0);
