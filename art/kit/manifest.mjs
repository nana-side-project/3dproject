// public/models/manifest.json, gathered from art/objects/*/entry.json. Never edited by hand; --list only prints and checks.
// ("bank": false in object.json: a file read by its own code — the residents' bodies and what only they handle, src/robots/acting —, not by
// src/render/models2.ts: in the manifest with its size and "own": true only; its pictures are where that code's reports are)
// --manifest first takes the pictures out of files that still carry theirs (share.mjs), so models from elsewhere can come in as they are.
import fs from 'fs'; import path from 'path'; import { share, wrong } from './share.mjs'
const ART = path.join(import.meta.dirname, '..'), PUB = path.join(ART, '../public/models'), O = path.join(ART, 'objects'), out = {}; let bad = 0, sum = 0
if (process.argv[2] === '--manifest') share(undefined, true)
// The review stills and films are kept on the look branches only, not on main (some 240 MB): asked for where any are held.
const STILLS = fs.readdirSync(O).some(id => fs.existsSync(path.join(O, id, 'stills')))
for (const id of fs.readdirSync(O).sort()) { if (id.startsWith('_') || !fs.existsSync(path.join(O, id, 'object.json'))) continue; const f = path.join(O, id, 'entry.json'); if (!fs.existsSync(f)) { console.log(`-- ${id}: not made yet`); continue }
  if (JSON.parse(fs.readFileSync(path.join(O, id, 'object.json'))).bank === false) { const e = JSON.parse(fs.readFileSync(f)), g = path.join(PUB, id + '.glb'), n = fs.existsSync(g) ? fs.statSync(g).size : 0, ok = n === e.bytes; if (!ok) bad++; sum += n; out[id] = { file: e.file, bytes: e.bytes, own: true }; console.log(`${id.padEnd(22)} ${e.lane}  ${String(Math.round(n / 1e3)).padStart(5)} KB  read by its own code${ok ? '' : `\n   FAIL .glb is ${n} bytes, entry.json says ${e.bytes}: make it again`}`); continue }
  const e = JSON.parse(fs.readFileSync(f)), g = path.join(PUB, id + '.glb'), w = []; if (!fs.existsSync(g)) w.push('no .glb'); else if (fs.statSync(g).size !== e.bytes) w.push(`.glb is ${fs.statSync(g).size} bytes, entry.json says ${e.bytes}: make it again`)
  if (!e.sources?.length) w.push('no sources in object.json'); if (STILLS) for (const n of ['times', 'compare', 'levels']) if (!fs.existsSync(path.join(O, id, 'stills', n + '.jpg'))) w.push(`no stills/${n}.jpg`)
  bad += w.length; sum += e.bytes; out[id] = { file: e.file, bytes: e.bytes, materials: e.materials, states: e.states, upto: e.upto, anchors: e.anchors, sway: e.sway, sources: e.sources }
  console.log(`${id.padEnd(22)} ${e.lane}  ${String(Math.round(e.bytes / 1e3)).padStart(5)} KB  ${Object.entries(e.states).map(([s, l]) => s + ' ' + Object.values(l).map(x => x.triangles).join('/')).join('   ')}${w.length ? '\n   FAIL ' + w.join('\n   FAIL ') : ''}`) }
const w = wrong(), T = path.join(PUB, 'tex'), tex = fs.existsSync(T) ? fs.readdirSync(T).map(t => fs.statSync(path.join(T, t)).size) : []; for (const x of w) console.log('FAIL ' + x); bad += w.length
console.log(`${Object.keys(out).length} files, ${(sum / 1e6).toFixed(1)} MB, and ${tex.length} pictures kept once in tex/, ${(tex.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`)
if (process.argv[2] === '--manifest' && !bad) fs.writeFileSync(path.join(PUB, 'manifest.json'), JSON.stringify(out, null, 1) + '\n'), console.log('wrote public/models/manifest.json')
process.exit(bad ? 1 : 0)
