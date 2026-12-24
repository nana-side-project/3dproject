// The whole house and hut, put together from the pieces of this lane at the places the island's own code gives them
// (src/robots/house.ts is run; the hut's lines are copied in hut.js), and photographed on the kit's stage. The kit is not changed: a few lines are added to its page.
//   node assemble.mjs shots.json outdir [name,name]      shots.json: [{ "name", "house": 32, "lost": 0, "hut": 0, "old": false, "lod": "near", "skip": [..], "only": [..], "yaw": 0, "at": [0,-1.4], "cam": {...}, "time", "weather", "w", "h", "robot": [x,z] }]
// The place of piece i in its object: state number (i - first) modulo the number of states. See PIECES.
import { build } from 'esbuild'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { createRequire } from 'module'
const HERE = import.meta.dirname, ART = path.join(HERE, '../..'), KIT = path.join(ART, 'kit'), REPO = path.resolve(ART, '..'), CACHE = path.join(ART, '.cache'), req = createRequire(path.join(KIT, 'x.mjs')); const pw = req('playwright-core')
const [file, out, names] = process.argv.slice(2), shots = JSON.parse(fs.readFileSync(file, 'utf8')).filter(s => !names || names.split(',').includes(s.name)); fs.mkdirSync(out, { recursive: true })
export const PIECES = { house: [['ie-hashira', 0, 6], ['ie-keta', 6, 6], ['ie-sujikai', 12, 4], ['ie-taruki', 16, 8], ['ie-kaya', 24, 8], ['ie-kabeshita', 32, 4], ['ie-kabe', 36, 4], ['ie-yuka', 40, 1], ['ie-dai', 41, 1]], hut: [['koya-hashira', 0, 4], ['koya-keta', 4, 4], ['koya-yane', 8, 10], ['koya-kui', 18, 6]] }
const have = Object.values(PIECES).flat().map(p => p[0]).filter(i => fs.existsSync(path.join(REPO, 'public/models', i + '.glb')) && fs.existsSync(path.join(ART, 'objects', i, 'entry.json')))
const more = `
import { makeHouseLook } from ${JSON.stringify(path.join(REPO, 'src/robots/house.ts'))}; import { makeHut } from ${JSON.stringify(path.join(HERE, 'hut.js'))}
const PIECES = ${JSON.stringify(PIECES)}, HAVE = ${JSON.stringify(have)}, got = {}
for (const i of HAVE) { const f = await loadModelFile('/models/' + i + '.glb?' + Date.now()), g = got[i] = { states: f.scene.userData.states ?? [], lv: {} }; Object.assign(avg, f.scene.userData.avg)
  f.scene.traverse(o => { if (o.userData.lod && !o.isMesh) g.lv[o.userData.state + '/' + o.userData.lod] = o; if (o.isMesh) { if (o.userData.material === 'shadow') { o.geometry.computeVertexNormals(); o.material = cast; o.castShadow = true } else dress(o) } }) }
const plain = m => { let g = m.geometry; if (g.index) g = g.toNonIndexed(); else g = g.clone(); g.computeVertexNormals(); const n = g.attributes.position.count, c = m.material.color, col = new Float32Array(n * 3), ao = new Float32Array(n * 4); for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); ao.set([.5, 1, .5, 1], i * 4) } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('_ao', new THREE.BufferAttribute(ao, 4)); g.deleteAttribute('uv'); m.geometry = g; m.material = new THREE.MeshStandardMaterial({ name: 'old', roughness: .95, side: THREE.DoubleSide }); dress(m) }
const mk = c => new THREE.MeshBasicMaterial({ color: c }), today = { house: makeHouseLook({ wood: mk(0x8d7560), wood2: mk(0x6f5a48), mk }).parts, hut: makeHut() }
window.HOUSE = today
window.assemble = (key, kind, a, b, o) => { const root = new THREE.Group()
  for (const [id, first, n] of PIECES[kind]) for (let i = 0; i < n; i++) { const k = first + i; if (k < a || k >= b || o.skip?.includes(k) || (o.only && !o.only.includes(k))) continue; const t = today[kind][k], g = got[id]; t.updateMatrix()
    if (o.old || !g) { if (!o.old && o.strict !== false) continue; const c = t.clone(); c.visible = true; c.traverse(m => { m.visible = true; if (m.isMesh) plain(m) }); root.add(c); continue }
    const st = g.states[i % g.states.length], src = g.lv[st + '/' + (o.lod ?? 'near')] ?? g.lv[st + '/near'], c = src.clone(); c.visible = true; const h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(t.matrix); h.add(c)
    if (o.cast) { c.traverse(m => { m.castShadow = false }); const s = g.lv[st + '/shadow'].clone(); s.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material = new THREE.MeshBasicMaterial({ name: 'cast', transparent: true, opacity: 0, depthWrite: false, shadowSide: THREE.DoubleSide }) } }); h.add(s) }
    root.add(h) }
  root.traverse(m => { m.frustumCulled = false }); level[key] = root }
window.READY2 = true
`
const model = path.join(REPO, 'src/render/model-file.ts'), page = path.join(CACHE, `asm-${process.pid}.js`)
await build({ entryPoints: [path.join(KIT, 'stage/stage.js')], bundle: true, format: 'esm', target: 'es2022', outfile: page, logLevel: 'error', nodePaths: [path.join(ART, 'node_modules')], plugins: [{ name: 'island', setup(b) { b.onResolve({ filter: /^island-model-file$/ }, () => ({ path: fs.existsSync(model) ? model : path.join(KIT, 'stage/model-file.ts') })); b.onResolve({ filter: /^\.\.\/core\/math$/ }, () => ({ path: path.join(REPO, 'src/core/math.ts') })); b.onLoad({ filter: /stage\/stage\.js$/ }, a => ({ contents: fs.readFileSync(a.path, 'utf8') + more, loader: 'js', resolveDir: path.dirname(a.path) })) } }] })
const js = fs.readFileSync(page); fs.rmSync(page)
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="module" src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) }
  const f = u.startsWith('/cache/') ? path.join(CACHE, u.slice(7)) : path.join(REPO, 'public', u); if (u.includes('..') || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.setHeader('content-type', { '.json': 'application/json', '.webp': 'image/webp' }[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r) }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
const conf = path.join(CACHE, 'chrome'), exe = process.env.CHROME ?? (fs.existsSync(conf) ? fs.readFileSync(conf, 'utf8').trim() || undefined : undefined)
const br = await pw.chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), t0 = Date.now(); let bad = 0
try { const p = await br.newPage({ viewport: { width: 1200, height: 750 } }); p.setDefaultTimeout(240000); p.on('pageerror', e => { bad++; console.log('PAGE', e.message.slice(0, 900)) }); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) { bad++; console.log('PAGE', m.text().slice(0, 900)) } })
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.READY2, null, { timeout: 120000 })
  for (const s of shots) { const u = await p.evaluate(s => { const at = s.at ?? [0, -1.4], items = [], fr = s.house ?? 0
        if (fr) { const lost = s.lost ?? 0, sk = [...(s.skip ?? [])]; for (let i = 0; i < lost; i++) sk.push(31 - i); assemble('H' + s.name, 'house', 0, fr, { ...s, skip: sk }); items.push({ what: 'H' + s.name, at, yaw: s.yaw ?? 0, scale: 1 }) }
        if (s.hut) { assemble('K' + s.name, 'hut', 0, s.hut, s); items.push({ what: 'K' + s.name, at: s.hutAt ?? at, yaw: s.yaw ?? 0, scale: 1 }) }
        for (const q of s.props ?? []) items.push({ scale: 1, ...q }); if (s.note) console.log(1)
        const c = shoot({ items, cam: s.cam, time: s.time, weather: s.weather, w: s.w ?? 1500, h: s.h ?? 940 }); return c.toDataURL('image/jpeg', s.q ?? .9) }, s)
    fs.writeFileSync(path.join(out, s.name + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', s.name, bad ? 'ERRORS' : '') }
} finally { await br.close(); srv.close() }
if (bad) process.exit(1)
