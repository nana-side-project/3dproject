// Pictures once: takes the pictures out of the .glb files, writes each under public/models/tex/, and leaves its name in the file.
//   node art/kit/share.mjs            every file of public/models, and then drops from tex/ what no file names any more
//   node art/kit/share.mjs adan dot   these only (art/make does it for the object it made)
//   node art/kit/share.mjs --check    changes nothing; says what is wrong and stops with 1
// Run again it changes nothing: files already so are left alone, so models made elsewhere, with everything inside, can be put
// into public/models/ (or merged in) as they are and this run after. art/make --manifest runs it first, by itself.
// A picture's name: the kit's own and the first eight of its SHA-256 (rope_n.png@1024 -> tex/rope_n-1024.1a2b3c4d.webp).
// Painted anew it has another name, so nobody is shown an old one out of a cache. The bytes are the ones the .glb held: the
// picture on the screen is the same. src/render/model-file.ts fetches them before it builds.
import crypto from 'crypto'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'
const ART = path.join(import.meta.dirname, '..'), PUB = path.join(ART, '../public/models'), TEX = path.join(PUB, 'tex')
const KIND = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/avif': 'avif' }
const read = f => { const b = fs.readFileSync(f), n = b.readUInt32LE(12); if (b.readUInt32LE(0) !== 0x46546C67) throw Error(f + ' is no .glb'); return { J: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n) } }
const nameOf = (im, p) => `tex/${(im.name || 'picture').replace(/\.(png|jpe?g|webp)(?=@|$)/i, '').replace(/[^\w-]+/g, '-')}.${crypto.createHash('sha256').update(p).digest('hex').slice(0, 8)}.${KIND[im.mimeType]}`
/** The file without its pictures; `out` is handed each (its name, its bytes). null: there were none in it. */
export function without(f, out) {
  const { J, bin } = read(f), gone = new Set(); if (!(J.images ?? []).some(m => m.bufferView !== undefined)) return null
  J.images = J.images.map(im => { if (im.bufferView === undefined) return im; const v = J.bufferViews[im.bufferView]; if (!KIND[im.mimeType] || v.buffer || v.extensions) throw Error(`${f}: picture ${im.name} is of a kind not known here`)
    const p = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), uri = nameOf(im, p); out(uri, p); gone.add(im.bufferView); const { bufferView, ...rest } = im; return { ...rest, uri } })
  // (what is left moves together, each piece on a multiple of four as before; the pieces are numbered anew)
  const at = [], parts = [], views = []; let n = 0; const put = (o, l) => { const p = n; parts.push(bin.subarray(o, o + l)); n += l; const e = -n & 3; if (e) { parts.push(Buffer.alloc(e)); n += e } return p }
  J.bufferViews.forEach((v, i) => { if (gone.has(i)) return; at[i] = views.length; const x = v.extensions?.EXT_meshopt_compression; if (x) { if (x.buffer) throw Error(f + ': packed elsewhere'); x.byteOffset = put(x.byteOffset ?? 0, x.byteLength) } else { if (v.buffer) throw Error(f + ': a second buffer'); v.byteOffset = put(v.byteOffset ?? 0, v.byteLength) } views.push(v) })
  for (const a of J.accessors) { if (a.sparse) throw Error(f + ': a sparse accessor'); if (a.bufferView !== undefined) { a.bufferView = at[a.bufferView]; if (a.bufferView === undefined) throw Error(f + ': a picture used as numbers') } }
  J.bufferViews = views; J.buffers[0].byteLength = n
  let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]); const h = Buffer.alloc(20), k = Buffer.alloc(8); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + n, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16); k.writeUInt32LE(n, 0); k.writeUInt32LE(0x004E4942, 4)
  return Buffer.concat([h, js, k, ...parts])
}
const all = () => fs.readdirSync(PUB).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort(), here = () => fs.existsSync(TEX) ? fs.readdirSync(TEX).map(f => 'tex/' + f) : []
/** The pictures a file names. */
export const named = id => (read(path.join(PUB, id + '.glb')).J.images ?? []).filter(m => m.uri !== undefined).map(m => m.uri)
/** What is not as it should be, in words. */
export function wrong() {
  const w = [], used = new Set(); for (const id of all()) { const J = read(path.join(PUB, id + '.glb')).J; for (const m of J.images ?? []) { if (m.bufferView !== undefined) w.push(`${id}: ${m.name} is still inside: node art/kit/share.mjs`); else { used.add(m.uri); if (!fs.existsSync(path.join(PUB, m.uri))) w.push(`${id}: ${m.uri} is not there`) } } }
  for (const t of here()) { if (!used.has(t)) w.push(`${t}: no file names it`); const p = fs.readFileSync(path.join(PUB, t)); if (t.split('.').at(-2) !== crypto.createHash('sha256').update(p).digest('hex').slice(0, 8)) w.push(`${t}: its bytes are not what its name says`) }
  return w
}
export function share(ids = all(), sweep = false) {
  let n = 0, was = 0, is = 0; fs.mkdirSync(TEX, { recursive: true })
  for (const id of ids) { const f = path.join(PUB, id + '.glb'), a = fs.statSync(f).size, b = without(f, (uri, p) => { const t = path.join(PUB, uri); if (!fs.existsSync(t)) fs.writeFileSync(t, p); else if (!fs.readFileSync(t).equals(p)) throw Error(`${uri}: another picture has this name`) }); if (!b) continue
    fs.writeFileSync(f, b); n++; was += a; is += b.length; const e = path.join(ART, 'objects', id, 'entry.json')   // (the size the manifest tells the page: the file's own, as it now is)
    if (fs.existsSync(e)) fs.writeFileSync(e, fs.readFileSync(e, 'utf8').replace(/^( "bytes": )\d+/m, `$1${b.length}`)) }
  if (sweep) { const used = new Set(all().flatMap(named)); for (const t of here()) if (!used.has(t)) { fs.rmSync(path.join(PUB, t)); console.log(t + ': no file names it any more; dropped') } }
  const T = here().map(t => fs.statSync(path.join(PUB, t)).size); if (n) console.log(`${n} files, ${(was / 1e6).toFixed(1)} -> ${(is / 1e6).toFixed(1)} MB; ${T.length} pictures in tex/, ${(T.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`)
  return n
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).filter(a => !a.startsWith('-'))
  if (process.argv.includes('--check')) { const w = wrong(); for (const x of w) console.log('FAIL ' + x); console.log(w.length ? `${w.length} things wrong` : 'every picture once, and named'); process.exit(w.length ? 1 : 0) }
  if (!share(ids.length ? ids : undefined, !ids.length)) console.log('nothing to do')
}
