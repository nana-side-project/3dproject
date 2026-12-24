// public/models/manifest.json, gathered from art/objects/*/entry.json. Never edited by hand; --list only prints and checks.
// ("bank": false in object.json: a file read by its own code — the residents' bodies and what only they handle, src/robots/acting —, not by
// src/render/models2.ts: named here, and not in the manifest; its pictures are where that code's reports are)
import fs from 'fs'; import path from 'path'
const ART = path.join(import.meta.dirname, '..'), PUB = path.join(ART, '../public/models'), O = path.join(ART, 'objects'), out = {}; let bad = 0, sum = 0; const pics = new Map()
for (const id of fs.readdirSync(O).sort()) { if (id.startsWith('_') || !fs.existsSync(path.join(O, id, 'object.json'))) continue; const f = path.join(O, id, 'entry.json'); if (!fs.existsSync(f)) { console.log(`-- ${id}: not made yet`); continue }
  if (JSON.parse(fs.readFileSync(path.join(O, id, 'object.json'))).bank === false) { console.log(`${id.padEnd(22)} read by its own code`); continue }
  const e = JSON.parse(fs.readFileSync(f)), g = path.join(PUB, id + '.glb'), w = []; if (!fs.existsSync(g)) w.push('no .glb'); else if (fs.statSync(g).size !== e.bytes) w.push(`.glb is ${fs.statSync(g).size} bytes, entry.json says ${e.bytes}: make it again`)
  if (!e.sources?.length) w.push('no sources in object.json'); for (const n of ['times', 'compare', 'levels']) if (!fs.existsSync(path.join(O, id, 'stills', n + '.jpg'))) w.push(`no stills/${n}.jpg`)
  bad += w.length; sum += e.bytes; for (const [k, p] of Object.entries(e.pictures ?? {})) pics.set(k + '@' + p.px, p.bytes); out[id] = { file: e.file, bytes: e.bytes, materials: e.materials, states: e.states, upto: e.upto, anchors: e.anchors, sway: e.sway, sources: e.sources }
  console.log(`${id.padEnd(22)} ${e.lane}  ${String(Math.round(e.bytes / 1e3)).padStart(5)} KB  ${Object.entries(e.states).map(([s, l]) => s + ' ' + Object.values(l).map(x => x.triangles).join('/')).join('   ')}${w.length ? '\n   FAIL ' + w.join('\n   FAIL ') : ''}`) }
const all = Object.values(out).reduce((a, e) => a + e.bytes, 0), once = [...pics.values()].reduce((a, b) => a + b, 0), every = Object.keys(out).reduce((a, id) => a + JSON.parse(fs.readFileSync(path.join(O, id, 'entry.json'))).pictureBytes, 0)
console.log(`${Object.keys(out).length} objects, ${(sum / 1e6).toFixed(1)} MB (${((all - every + once) / 1e6).toFixed(1)} MB if each picture were kept once)`)
if (process.argv[2] === '--manifest' && !bad) fs.writeFileSync(path.join(PUB, 'manifest.json'), JSON.stringify(out, null, 1) + '\n'), console.log('wrote public/models/manifest.json')
process.exit(bad ? 1 : 0)
