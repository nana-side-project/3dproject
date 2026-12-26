// raw .glb -> .glb with its geometry packed by meshopt (what src/render/model-file.ts can read in one go)
import fs from 'fs'; import { MeshoptEncoder as E } from 'meshoptimizer'; await E.ready
const [,, a, b] = process.argv, f = fs.readFileSync(a), jl = f.readUInt32LE(12), J = JSON.parse(f.subarray(20, 20 + jl)), bin = f.subarray(28 + jl)
const use = {}; J.accessors.forEach(x => { use[x.bufferView] = x }); const B = { 5121: 1, 5123: 2, 5122: 2, 5125: 4, 5126: 4 }
const out = []; let n = 0, fb = 0; const put = u => { const o = n; out.push(u); n += u.length; const p = -n & 3; if (p) { out.push(Buffer.alloc(p)); n += p } return o }
J.bufferViews.forEach((v, i) => { const src = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength), x = use[i]
  if (!x || !v.target) { v.byteOffset = put(src); return }
  const idx = v.target === 34963, st = idx ? B[x.componentType] : v.byteStride, mode = idx ? 'TRIANGLES' : 'ATTRIBUTES', e = E.encodeGltfBuffer(new Uint8Array(src), x.count, st, mode)
  v.extensions = { EXT_meshopt_compression: { buffer: 0, byteOffset: put(Buffer.from(e)), byteLength: e.length, byteStride: st, count: x.count, mode } }; v.buffer = 1; v.byteOffset = fb; fb += v.byteLength + (-v.byteLength & 3) })
J.buffers = [{ byteLength: n }, { byteLength: fb, extensions: { EXT_meshopt_compression: { fallback: true } } }]; (J.extensionsUsed ??= []).push('EXT_meshopt_compression'); (J.extensionsRequired ??= []).push('EXT_meshopt_compression')
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]); const h = Buffer.alloc(20), k = Buffer.alloc(8); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + n, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4E4F534A, 16); k.writeUInt32LE(n, 0); k.writeUInt32LE(0x004E4942, 4)
fs.writeFileSync(b, Buffer.concat([h, js, k, ...out]))
